#!/usr/bin/env python3
"""Validate local HTML references and the static Vercel deployment contract."""

import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
REQUIRED_PAGES = {
    "index.html",
    "404.html",
    "about-the-oba.html",
    "eruwa-history.html",
    "palace-council.html",
    "community.html",
    "news-events.html",
    "contact.html",
}
REQUIRED_HEADERS = {
    "content-security-policy",
    "referrer-policy",
    "strict-transport-security",
    "x-content-type-options",
    "x-frame-options",
    "permissions-policy",
}


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = set()
        self.references = []
        self.images_without_alt = []
        self.interactive = []
        self.interactive_without_name = []
        self.skip_link = False
        self.mains = 0
        self.nav_without_name = 0
        self.title = False
        self.language = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "html":
            self.language = bool(attrs.get("lang"))
        if tag == "title":
            self.title = True
        if tag == "main":
            self.mains += 1
        if tag == "nav" and not (attrs.get("aria-label") or attrs.get("aria-labelledby")):
            self.nav_without_name += 1

        element_id = attrs.get("id")
        if element_id:
            if element_id in self.ids:
                self.interactive_without_name.append(f"duplicate id #{element_id}")
            self.ids.add(element_id)

        for attribute in ("href", "src"):
            value = attrs.get(attribute)
            if value:
                self.references.append((tag, attribute, value))
        if tag == "img":
            if "alt" not in attrs:
                self.images_without_alt.append(attrs.get("src", "<unknown image>"))
            elif attrs.get("alt"):
                for item in self.interactive:
                    item["text"].append(attrs["alt"])

        if tag == "a" and "skip-link" in attrs.get("class", "").split():
            self.skip_link = True

        if tag in {"a", "button"}:
            self.interactive.append({
                "tag": tag,
                "name": attrs.get("aria-label") or attrs.get("title") or "",
                "text": [],
                "href": attrs.get("href", ""),
            })

    def handle_data(self, data):
        for item in self.interactive:
            item["text"].append(data.strip())

    def handle_endtag(self, tag):
        if tag in {"a", "button"}:
            for index in range(len(self.interactive) - 1, -1, -1):
                if self.interactive[index]["tag"] == tag:
                    item = self.interactive.pop(index)
                    if not (item["name"] or " ".join(item["text"]).strip()):
                        self.interactive_without_name.append(
                            f"unnamed {tag} {item['href']}".strip()
                        )
                    break


def fail(message):
    print(f"ERROR: {message}", file=sys.stderr)
    return False


def local_reference(page, value):
    parts = urlsplit(value)
    if parts.scheme or parts.netloc:
        return None, None
    path = unquote(parts.path)
    target = ROOT / (page.parent / path if path and not path.startswith("/") else path.lstrip("/"))
    target = target.resolve()
    if not target.is_relative_to(ROOT):
        return target, parts.fragment
    if path.endswith("/"):
        target /= "index.html"
    elif not path:
        target = (ROOT / page).resolve()
    return target, parts.fragment


def check_html():
    okay = True
    pages = sorted(
        p for p in ROOT.rglob("*.html")
        if "out" not in p.relative_to(ROOT).parts
    )
    existing = {p.relative_to(ROOT).as_posix() for p in pages}
    for required in sorted(REQUIRED_PAGES):
        if required not in existing:
            okay &= fail(f"required page is missing: {required}")

    parsed = {}
    for page in pages:
        relative = page.relative_to(ROOT).as_posix()
        parser = PageParser()
        try:
            parser.feed(page.read_text(encoding="utf-8"))
        except (OSError, UnicodeError) as error:
            okay &= fail(f"could not read {relative}: {error}")
            continue
        parsed[relative] = parser
        checks = [("a document language", parser.language), ("a title", parser.title)]
        if relative != "admin/index.html":
            checks.extend((
                ("exactly one main landmark", parser.mains == 1),
                ("a skip link", parser.skip_link),
            ))
        for description, condition in checks:
            if not condition:
                okay &= fail(f"{relative} must have {description}")
        if parser.nav_without_name:
            okay &= fail(f"{relative} has an unlabeled navigation landmark")
        for image in parser.images_without_alt:
            okay &= fail(f"{relative} has an image missing alt: {image}")
        for item in parser.interactive_without_name:
            okay &= fail(f"{relative} has {item}")

    for relative, parser in parsed.items():
        page = Path(relative)
        for tag, attribute, value in parser.references:
            target, fragment = local_reference(page, value)
            if target is None:
                continue
            if not target.is_relative_to(ROOT):
                okay &= fail(f"{relative} {attribute} escapes the site root: {value}")
                continue
            if not target.exists():
                okay &= fail(f"{relative} has a missing {attribute} target: {value}")
                continue
            if fragment and target.suffix == ".html":
                target_parser = parsed.get(target.relative_to(ROOT).as_posix())
                if target_parser and fragment not in target_parser.ids:
                    okay &= fail(
                        f"{relative} links to missing #{fragment} in {target.relative_to(ROOT)}"
                    )

    return okay


def check_css_assets():
    okay = True
    for stylesheet in ROOT.rglob("*.css"):
        if "out" in stylesheet.relative_to(ROOT).parts:
            continue
        content = stylesheet.read_text(encoding="utf-8")
        for match in re.finditer(r"url\(\s*(['\"]?)(.*?)\1\s*\)", content, re.IGNORECASE):
            value = match.group(2).strip()
            if not value or value.startswith("#") or value.startswith("data:"):
                continue
            target, _ = local_reference(stylesheet.relative_to(ROOT), value)
            if target is not None and (not target.is_relative_to(ROOT) or not target.exists()):
                okay &= fail(f"{stylesheet.relative_to(ROOT)} has a missing CSS asset: {value}")
    return okay


def check_publications():
    okay = True
    data_path = ROOT / "content/publications.json"
    try:
        data = json.loads(data_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        return fail(f"publication data is invalid JSON: {error}")
    if not isinstance(data, dict) or not isinstance(data.get("items"), list):
        return fail("publication data must contain an items array")

    for index, item in enumerate(data["items"]):
        if not isinstance(item, dict):
            okay &= fail(f"publication item {index} must be an object")
            continue
        for field in ("image", "link", "attachment"):
            value = item.get(field)
            if not isinstance(value, str) or not value:
                continue
            target, _ = local_reference(Path("index.html"), value)
            if target is not None and (not target.is_relative_to(ROOT) or not target.exists()):
                okay &= fail(f"publication item {index} has a missing {field}: {value}")
    return okay


def check_vercel():
    okay = True
    path = ROOT / "vercel.json"
    try:
        config = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        return fail(f"vercel.json is invalid JSON: {error}")
    if not isinstance(config, dict):
        return fail("vercel.json must contain a JSON object")

    if config.get("outputDirectory") != "." or config.get("buildCommand") is not None:
        okay &= fail("vercel.json must preserve static root hosting")
    if not (ROOT / "404.html").is_file():
        okay &= fail("Vercel's branded 404.html is missing")

    rewrites = config.get("rewrites", [])
    if not isinstance(rewrites, list):
        okay &= fail("Vercel rewrites must be an array")
        rewrites = []
    for rule in rewrites:
        if not isinstance(rule, dict):
            okay &= fail("each Vercel rewrite must be an object")
            continue
        if rule.get("destination") == "/404.html":
            okay &= fail("Vercel must use native 404 handling, not rewrite paths to 404.html")

    headers = {}
    header_rules = config.get("headers", [])
    if not isinstance(header_rules, list):
        okay &= fail("Vercel headers must be an array")
        header_rules = []
    for rule in header_rules:
        if not isinstance(rule, dict) or not isinstance(rule.get("source"), str) or not isinstance(rule.get("headers"), list):
            okay &= fail("each Vercel headers rule needs a source and headers array")
            continue
        for item in rule["headers"]:
            if not isinstance(item, dict) or not isinstance(item.get("key"), str) or not isinstance(item.get("value"), str):
                okay &= fail("Vercel header entries need string keys and values")
                continue
            headers[item["key"].lower()] = item["value"]

    missing = REQUIRED_HEADERS - headers.keys()
    if missing:
        okay &= fail(f"required security headers are missing: {', '.join(sorted(missing))}")
    if headers.get("x-content-type-options", "").lower() != "nosniff":
        okay &= fail("X-Content-Type-Options must be nosniff")
    if headers.get("x-frame-options", "").upper() != "DENY":
        okay &= fail("X-Frame-Options must be DENY")
    if "max-age=" not in headers.get("strict-transport-security", "").lower():
        okay &= fail("Strict-Transport-Security must include max-age")
    csp = headers.get("content-security-policy", "")
    for directive in ("default-src", "script-src", "style-src", "font-src", "frame-ancestors", "object-src"):
        if not re.search(rf"(?:^|;)\s*{directive}\s+", csp):
            okay &= fail(f"Content-Security-Policy is missing {directive}")
    if "https://unpkg.com" not in csp:
        okay &= fail("Content-Security-Policy must allow the Decap CMS script host")
    if "frame-ancestors 'none'" not in csp:
        okay &= fail("Content-Security-Policy must disallow framing")
    return okay


if __name__ == "__main__":
    if all((check_html(), check_css_assets(), check_publications(), check_vercel())):
        print("Static HTML, links/assets, and Vercel configuration checks passed.")
    else:
        sys.exit(1)
