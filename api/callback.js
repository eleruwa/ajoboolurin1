const crypto = require("node:crypto");

const CALLBACK_URL = "https://www.eleruwa.com.ng/api/callback";
const ALLOWED_ORIGIN = "https://www.eleruwa.com.ng";
const COOKIE_NAME = "palace_oauth_state";
const REPO = "eleruwa/ajoboolurin1";

function send(res, status, body, headers = {}) {
  res.statusCode = status;
  for (const [key, value] of Object.entries(headers)) res.setHeader(key, value);
  res.end(body);
}

function readCookie(req, name) {
  const raw = req.headers.cookie || "";
  const entry = raw.split(";").map((part) => part.trim()).find((part) => part.startsWith(name + "="));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : "";
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function popupPage(message, isError = false) {
  const serialized = JSON.stringify(message).replace(/</g, "\\u003c");
  const errorText = isError ? "Authentication could not be completed. Close this window and contact the Palace website administrator." : "Authentication complete. This window will close automatically.";
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Palace Editorial Desk</title><body style="font:16px system-ui,sans-serif;padding:2rem;color:#172235"><h1>Palace Editorial Desk</h1><p>${errorText}</p><script>
  (function () {
    var payload = ${serialized};
    var target = ${JSON.stringify(ALLOWED_ORIGIN)};
    function receive(event) {
      if (event.origin !== target || !window.opener) return;
      window.opener.postMessage("authorization:github:success:" + JSON.stringify(payload), target);
      window.removeEventListener("message", receive, false);
      window.close();
    }
    if (window.opener) {
      window.addEventListener("message", receive, false);
      window.opener.postMessage("authorizing:github", target);
      setTimeout(function () {
        if (window.opener) {
          window.opener.postMessage("authorization:github:success:" + JSON.stringify(payload), target);
          window.close();
        }
      }, 1200);
    }
  })();
  </script></body></html>`;
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return send(res, 405, "Method not allowed");
  }

  const clearCookie = `${COOKIE_NAME}=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
  const noStore = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate, private",
    Pragma: "no-cache",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "Set-Cookie": clearCookie,
  };

  try {
    const { code, state, error } = req.query || {};
    const cookieState = readCookie(req, COOKIE_NAME);
    if (error) return send(res, 401, popupPage({ message: "GitHub authorization was cancelled." }, true), noStore);
    if (typeof code !== "string" || !code || typeof state !== "string" || !safeEqual(state, cookieState)) {
      return send(res, 400, popupPage({ message: "Invalid or expired authentication session." }, true), noStore);
    }

    const clientId = process.env.OAUTH_GITHUB_CLIENT_ID;
    const clientSecret = process.env.OAUTH_GITHUB_CLIENT_SECRET;
    const allowedUsers = (process.env.GITHUB_ALLOWED_USERS || "")
      .split(",").map((name) => name.trim().toLowerCase()).filter(Boolean);
    if (!clientId || !clientSecret || allowedUsers.length === 0) {
      return send(res, 503, popupPage({ message: "Authentication is not configured." }, true), noStore);
    }

    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: CALLBACK_URL,
      }),
    });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.access_token || tokenData.error) {
      return send(res, 401, popupPage({ message: "GitHub token exchange failed." }, true), noStore);
    }

    const userResponse = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "Eleruwa-Palace-Editorial-Desk",
      },
    });
    if (!userResponse.ok) {
      return send(res, 401, popupPage({ message: "Could not verify the GitHub account." }, true), noStore);
    }
    const user = await userResponse.json();
    const login = String(user.login || "").toLowerCase();
    if (!allowedUsers.includes(login)) {
      return send(res, 403, popupPage({ message: "This GitHub account is not authorised for the Palace Editorial Desk." }, true), noStore);
    }

    const repoResponse = await fetch(`https://api.github.com/repos/${REPO}`, {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "Eleruwa-Palace-Editorial-Desk",
      },
    });
    if (!repoResponse.ok) {
      return send(res, 403, popupPage({ message: "The GitHub account cannot access the Palace website repository." }, true), noStore);
    }
    const repository = await repoResponse.json();
    const permissions = repository.permissions || {};
    if (!(permissions.push || permissions.maintain || permissions.admin)) {
      return send(res, 403, popupPage({ message: "This GitHub account needs write access to the Palace website repository." }, true), noStore);
    }

    return send(res, 200, popupPage({ token: tokenData.access_token, provider: "github" }), noStore);
  } catch (error) {
    return send(res, 500, popupPage({ message: "A server error interrupted authentication." }, true), noStore);
  }
};
