const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');

const modules = process.env.A11Y_NODE_MODULES;
if (!modules) throw new Error('A11Y_NODE_MODULES must point to the installed test modules.');

const { chromium } = require(path.join(modules, 'playwright'));
const axePath = require.resolve(path.join(modules, 'axe-core'));
const baseUrl = 'http://127.0.0.1:4173';
const siteRoot = process.cwd();
const pages = [
  '/',
  '/about-the-oba.html',
  '/eruwa-history.html',
  '/palace-council.html',
  '/community.html',
  '/news-events.html',
  '/contact.html',
  '/404.html'
];

function luminance(color) {
  const [red, green, blue] = color.match(/\d+/g).map(Number).map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(first, second) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

function createSiteServer() {
  const contentTypes = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.txt': 'text/plain; charset=utf-8'
  };
  return http.createServer(async (request, response) => {
    let requestedPath;
    try {
      requestedPath = decodeURIComponent(new URL(request.url, baseUrl).pathname);
    } catch {
      response.writeHead(400).end();
      return;
    }

    let filePath = path.resolve(siteRoot, `.${requestedPath}`);
    if (filePath !== siteRoot && !filePath.startsWith(`${siteRoot}${path.sep}`)) {
      response.writeHead(403).end();
      return;
    }

    let status = 200;
    let body;
    try {
      const stat = await fs.stat(filePath);
      if (stat.isDirectory()) filePath = path.join(filePath, 'index.html');
      body = await fs.readFile(filePath);
    } catch (error) {
      if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') {
        response.writeHead(500).end();
        return;
      }
      status = 404;
      filePath = path.join(siteRoot, '404.html');
      body = await fs.readFile(filePath);
    }
    response.writeHead(status, {
      'Content-Type': contentTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream'
    });
    response.end(body);
  });
}

async function run() {
  const server = createSiteServer();
  let browser;
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(4173, '127.0.0.1', resolve);
    });
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const failures = [];

    for (const route of pages) {
      const response = await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
      if (!response || (route === '/404.html' ? response.status() !== 200 : !response.ok())) {
        failures.push(`${route}: unexpected HTTP status ${response && response.status()}`);
        continue;
      }
      await page.addScriptTag({ path: axePath });
      const results = await page.evaluate(async () => axe.run(document, {
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']
        }
      }));
      for (const violation of results.violations) {
        failures.push(`${route}: ${violation.id} (${violation.impact}) ${violation.help}`);
        for (const node of violation.nodes) {
          failures.push(`  ${node.target.join(', ')}: ${node.failureSummary || 'no details'}`);
        }
      }
    }

    const missingRoute = await page.goto(`${baseUrl}/missing/deep/page`, { waitUntil: 'networkidle' });
    if (!missingRoute || missingRoute.status() !== 404) {
      failures.push(`Unknown route must return HTTP 404 (received ${missingRoute && missingRoute.status()}).`);
    }
    if (!(await page.getByRole('heading', { name: 'This page could not be found' }).count())) {
      failures.push('Unknown route did not render the branded 404 page.');
    }
    const stylesheetResponse = await page.request.get(`${baseUrl}/assets/css/style.css`);
    if (!stylesheetResponse.ok()) failures.push('Stylesheet did not load at the root on the branded 404 page.');
    const imageResponse = await page.request.get(`${baseUrl}/eleruwapalaceemblem.jpg`);
    if (!imageResponse.ok()) failures.push('Palace emblem did not load at the root on the branded 404 page.');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const scrollBehavior = await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
    if (scrollBehavior !== 'auto') failures.push(`Reduced-motion scroll behavior should be auto, received ${scrollBehavior}.`);

    await page.keyboard.press('Tab');
    const skipLink = page.locator('.skip-link');
    if (!(await skipLink.evaluate((element) => element === document.activeElement))) {
      failures.push('The first keyboard stop must be the visible skip link.');
    }
    const skipFocus = await skipLink.evaluate((element) => {
      const style = getComputedStyle(element);
      return { color: style.outlineColor, width: parseFloat(style.outlineWidth), style: style.outlineStyle, background: style.backgroundColor };
    });
    if (skipFocus.color !== 'rgb(36, 59, 103)' ||
        skipFocus.style !== 'solid' ||
        skipFocus.width < 3 ||
        contrastRatio(skipFocus.color, skipFocus.background) < 3) {
      failures.push(`Light-surface focus must have a visible 3:1 focus ring (received ${JSON.stringify(skipFocus)}).`);
    }
    await page.keyboard.press('Enter');
    if ((await page.evaluate(() => document.activeElement.id)) !== 'main-content') {
      failures.push('Activating the skip link must move focus to main content.');
    }

    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const toggle = page.locator('#navToggle');
    if (!(await toggle.evaluate((element) => element === document.activeElement))) {
      failures.push('Sequential keyboard focus must reach the mobile navigation toggle.');
    }
    await page.keyboard.press('Enter');
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
      failures.push('Keyboard activation did not open the mobile navigation.');
    }
    const darkFocus = await toggle.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        color: style.outlineColor,
        width: parseFloat(style.outlineWidth),
        style: style.outlineStyle,
        background: getComputedStyle(element.closest('.site-header')).backgroundColor
      };
    });
    if (darkFocus.color !== 'rgb(216, 183, 114)' ||
        darkFocus.style !== 'solid' ||
        darkFocus.width < 3 ||
        contrastRatio(darkFocus.color, darkFocus.background) < 3) {
      failures.push(`Dark-surface focus must have a visible 3:1 focus ring (received ${JSON.stringify(darkFocus)}).`);
    }
    await page.keyboard.press('Tab');
    if (!(await page.locator('#siteNav a:focus').count())) {
      failures.push('Keyboard focus could not move into the open navigation.');
    }
    await page.keyboard.press('Escape');
    if ((await toggle.getAttribute('aria-expanded')) !== 'false' ||
        !(await toggle.evaluate((element) => element === document.activeElement))) {
      failures.push('Escape must close the navigation and return focus to its toggle.');
    }

    if (failures.length) {
      console.error(failures.join('\n'));
      process.exitCode = 1;
    } else {
      console.log(`axe WCAG 2.1 AA, skip-link, mobile menu, reduced-motion, and 404 checks passed (${pages.length} pages).`);
    }
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
