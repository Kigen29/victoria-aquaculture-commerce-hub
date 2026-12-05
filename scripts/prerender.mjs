// Prerenders the built single-page app into static HTML, one file per public page.
//
// Why: the app renders in the browser, so the HTML every crawler first receives is the same
// empty shell for every URL: one title, one description, no headings, no text. This loads
// each page in headless Chromium after `vite build`, waits for it to finish rendering, and
// writes what it rendered to dist/<path>.html (served at /<path> by Vercel's cleanUrls).
// The app still boots in the browser as before and takes over the page.
//
// Pages are found by crawling: it starts from "/", the sitemap and `extra`, and follows
// internal links. Paths matching `exclude` are never rendered.
//
// Output:
//   dist/<path>.html  a prerendered page
//   dist/app.html     the untouched shell, for routes that are not prerendered (vercel.json
//                     rewrites known app routes to it)
//   dist/404.html     the rendered not-found page, served with a real 404 status
//
// If Chromium cannot start, or a page fails, the build still succeeds: those routes fall
// back to the shell, exactly as before this script existed. Set PRERENDER=0 to skip it.
//
// Settings live under "prerender" in package.json:
//   { "exclude": ["^/admin"], "extra": ["/some-page"], "notFoundTitle": "Page Not Found" }

import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";

const DIST = "dist";
const config = JSON.parse(readFileSync("package.json", "utf8")).prerender ?? {};
const exclude = (config.exclude ?? []).map((r) => new RegExp(r));
const notFoundTitle = config.notFoundTitle ?? "Page Not Found";
const MAX_PAGES = config.maxPages ?? 300;
const CONCURRENCY = 4;
// Rendering is done when these are gone (skeletons and spinners) ...
const BUSY = config.busySelector ?? ".animate-pulse, .animate-spin, [aria-busy='true']";
// ... and, if the app manages its head with react-helmet-async, its tags are in place.
const READY = config.readySelector ?? "head [data-rh]";

const shell = readFileSync(join(DIST, "index.html"), "utf8");
writeFileSync(join(DIST, "app.html"), shell);
if (!existsSync(join(DIST, "404.html"))) writeFileSync(join(DIST, "404.html"), shell);

if (process.env.PRERENDER === "0") {
  console.log("prerender: skipped (PRERENDER=0)");
  process.exit(0);
}

const TYPES = {
  ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain",
  ".mp4": "video/mp4", ".webm": "video/webm",
};

// Serves dist like the host would, except that every page request gets the original shell,
// never a file this script has already written.
const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  const file = normalize(join(DIST, path));
  const ext = extname(file).toLowerCase();
  if (ext && ext !== ".html" && file.startsWith(normalize(DIST)) && existsSync(file) && statSync(file).isFile()) {
    res.writeHead(200, { "content-type": TYPES[ext] ?? "application/octet-stream" });
    res.end(readFileSync(file));
    return;
  }
  res.writeHead(200, { "content-type": "text/html" });
  res.end(shell);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const origin = `http://127.0.0.1:${server.address().port}`;

async function launch() {
  const { default: puppeteer } = await import("puppeteer-core");
  const local = [
    process.env.PRERENDER_CHROME,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find((p) => p && existsSync(p));
  // Pages render in parallel tabs; without these flags Chromium throttles the ones in the
  // background, and timers or animation frames (which react-helmet-async waits on) stall.
  const unthrottled = ["--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"];
  if (local) return puppeteer.launch({ executablePath: local, headless: true, args: ["--no-sandbox", ...unthrottled] });
  const { default: chromium } = await import("@sparticuz/chromium");
  return puppeteer.launch({ executablePath: await chromium.executablePath(), headless: true, args: [...chromium.args, ...unthrottled] });
}

let browser;
try {
  browser = await launch();
} catch (err) {
  console.warn(`prerender: could not start Chromium (${err.message}); every route falls back to the app shell`);
  server.close();
  process.exit(0);
}

function seeds() {
  const list = ["/", ...(config.extra ?? [])];
  const sitemap = join(DIST, "sitemap.xml");
  if (existsSync(sitemap)) {
    for (const m of readFileSync(sitemap, "utf8").matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
      try { list.push(new URL(m[1]).pathname); } catch { /* not a URL */ }
    }
  }
  return list;
}

const clean = (p) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
const skip = (p) => exclude.some((r) => r.test(p)) || extname(p) !== "";

// Tags the app manages (react-helmet-async marks them data-rh) replace the shell's copies.
// Shell tags the page did not set (og:site_name, og:type, ...) are kept.
function compose({ title, head, body }, path) {
  let html = shell.replace(/<title>[\s\S]*?<\/title>\s*/i, "");
  html = html.replace(/<meta\s+(name|property)="([^"]+)"[^>]*>\s*/gi, (tag, attr, key) =>
    head.includes(`${attr}="${key}"`) ? "" : tag,
  );
  if (head.includes('rel="canonical"')) html = html.replace(/<link\s+rel="canonical"[^>]*>\s*/gi, "");
  const esc = title.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  html = html.replace("</head>", `  <title>${esc}</title>
    ${head}
  </head>`);
  return html.replace(/<div id="root"><\/div>/, `<div id="root" data-prerendered="${path}">${body}</div>`);
}

async function render(path, wait = 15000) {
  const page = await browser.newPage();
  try {
    await page.setViewport({ width: 1280, height: 900 });
    // Analytics and the like would count the build as a visit
    await page.setRequestInterception(true);
    page.on("request", (r) => (/google-analytics|googletagmanager|va\.vercel-scripts|\/_vercel\/|gpteng\.co|clarity\.ms|facebook\.net/.test(r.url()) ? r.abort() : r.continue()));
    await page.goto(origin + path, { waitUntil: "networkidle0", timeout: 45000 });
    const ready = await page
      .waitForFunction(
        (busy, ready) => !document.querySelector(busy) && (!ready || document.querySelector(ready)),
        { timeout: wait, polling: 100 },
        BUSY,
        READY,
      )
      .then(() => true, () => false);
    await new Promise((r) => setTimeout(r, 900)); // let entrance animations settle
    return await page.evaluate(() => {
      const root = document.getElementById("root");
      const head = [...document.head.querySelectorAll("[data-rh]")].map((el) => el.outerHTML).join("\n    ");
      const links = [...document.querySelectorAll("a[href]")]
        .map((a) => new URL(a.getAttribute("href"), location.href))
        .filter((u) => u.origin === location.origin)
        .map((u) => u.pathname);
      return { title: document.title, head, body: root ? root.innerHTML : "", links, finalPath: location.pathname };
    }).then((r) => ({ ...r, ready }));
  } finally {
    await page.close();
  }
}

function write(path, html) {
  const decoded = decodeURIComponent(path);
  const file = decoded === "/" ? join(DIST, "index.html") : join(DIST, `${decoded.slice(1)}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

const seen = new Set();
const queue = [];
const enqueue = (p) => {
  const c = clean(p);
  if (!seen.has(c) && !skip(c) && seen.size < MAX_PAGES) { seen.add(c); queue.push(c); }
};
seeds().forEach(enqueue);

let written = 0;
const failed = [];
const slow = [];
// A page that has not settled is not written: a half-loaded page (skeletons, default title)
// is worse than the shell. Slow pages get a second, unhurried try once the rest are done.
async function attempt(path, retry) {
  try {
    const r = await render(path, retry ? 40000 : 15000);
    r.links.forEach(enqueue);
    if (!r.ready) { retry ? failed.push(`${path} (still loading after 40s)`) : slow.push(path); return; }
    if (r.title.includes(notFoundTitle)) { failed.push(`${path} (renders not-found)`); return; }
    if (clean(r.finalPath) !== path) { enqueue(r.finalPath); return; } // client redirect
    if (!r.body.trim()) { failed.push(`${path} (rendered nothing)`); return; }
    write(path, compose(r, path));
    written++;
  } catch (err) {
    retry ? failed.push(`${path} (${err.message.split(/\r?\n/)[0]})`) : slow.push(path);
  }
}
async function worker() {
  while (queue.length) await attempt(queue.shift(), false);
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
for (const path of slow) await attempt(path, true);
while (queue.length) await attempt(queue.shift(), false); // links found by the retries

try {
  const r = await render("/__prerender-not-found__");
  if (r.body.trim()) writeFileSync(join(DIST, "404.html"), compose(r, "/404"));
} catch (err) {
  console.warn(`prerender: 404 page not rendered (${err.message})`);
}

await browser.close();
server.close();
console.log(`prerender: wrote ${written} page(s)`);
if (failed.length) console.warn(`prerender: skipped ${failed.length}:\n  ${failed.join("\n  ")}`);
