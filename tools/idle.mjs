// idle.mjs: a loaded page must go quiet. Real Chrome via puppeteer-core.
//
// After load and a settling pause, the page's main-thread task time and layout count
// are sampled over a window; a page still working there is in a loop. Found in v2.3:
// flow.js refitted a map's formulas on every layout(), KaTeX's width at the natural
// size was not steady, so each pass resized a node, the ResizeObserver ran layout()
// again, and xgbflow (360–600) and nnflow (600 / 820) never went idle under reduced
// motion: a phone kept a core busy, and a11y.mjs's xgbflow@390 load (which waits for
// the network to go idle) timed out on every CI run.
//
//   node idle.mjs <repo> [--pages id,id] [--widths 360,390,600,820,1024,1440]
//                        [--settle 3000] [--window 2000] [--jobs 4]
//
// Pages (default): the six Algorithm Maps, the pages with a ResizeObserver redraw
// loop. Each page × width is loaded twice in a fresh context, with and without
// prefers-reduced-motion (the loop above showed only with it). Phone widths (< 800)
// load with isMobile + touch, like a11y.mjs.
// Fails (exit 1) when, inside the window, tasks take more than MAX_BUSY of it or
// layout runs more than MAX_LAYOUTS times; exit 2: setup problem.
//
// Install outside the repo, like the other .mjs tools:
//   cd /tmp/domtest && npm i puppeteer-core && cp <repo>/tools/idle.mjs .

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const MAX_BUSY = 0.05;   // share of the window spent in tasks (a settled map measures ~0)
const MAX_LAYOUTS = 2;   // a caret blink or a late font may lay out once or twice

// ---- args -----------------------------------------------------------------------------
const argv = process.argv.slice(2);
const VALUED = new Set(['--pages', '--widths', '--settle', '--window', '--jobs']);
const ROOT = path.resolve(argv.find((a, i) => !a.startsWith('--') && !VALUED.has(argv[i - 1])) || '.');
const opt = (name, dflt) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : dflt; };
const PAGES = opt('pages', 'kmeansflow,rfflow,xgbflow,nnflow,transformerflow,ragflow').split(',');
const WIDTHS = opt('widths', '360,390,600,820,1024,1440').split(',').map(Number);
const SETTLE = +opt('settle', 3000), WINDOW = +opt('window', 2000), JOBS = +opt('jobs', 4);
if (!fs.existsSync(path.join(ROOT, 'index.html'))) { console.error(`not the repo root (no index.html): ${ROOT}`); process.exit(2); }

// ---- static server over the repo ------------------------------------------------------
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(ROOT, path.normalize(rel));
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

const CHROME = process.env.CHROME_PATH || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
].find(p => fs.existsSync(p));
if (!CHROME) { console.error('no Chrome found; set CHROME_PATH'); process.exit(2); }
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--hide-scrollbars'] });
const wait = ms => new Promise(r => setTimeout(r, ms));
const t0 = Date.now();

// ---- one load -------------------------------------------------------------------------
async function one({ page, width, reduce }) {
  const name = `${page}@${width}${reduce ? ' reduced-motion' : ''}`;
  const ctx = await browser.createBrowserContext();
  try {
    const tab = await ctx.newPage();
    const errors = [];
    tab.on('pageerror', e => errors.push(e.message));
    if (reduce) await tab.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    await tab.setViewport({ width, height: 900, isMobile: width < 800, hasTouch: width < 800 });
    // 'load', not networkidle: a page in a loop may never reach network idle, and
    // that is the thing to report, not a navigation timeout.
    await tab.goto(BASE + '#' + page, { waitUntil: 'load', timeout: 60000 });
    await tab.waitForSelector(`#sec-${page}.active`, { timeout: 30000 });
    await wait(SETTLE);
    const a = await tab.metrics();
    await wait(WINDOW);
    const b = await tab.metrics();
    const busy = (b.TaskDuration - a.TaskDuration) / (WINDOW / 1000), layouts = b.LayoutCount - a.LayoutCount;
    const fail = [];
    if (busy > MAX_BUSY) fail.push(`busy ${(busy * 100).toFixed(0)}% of ${WINDOW} ms`);
    if (layouts > MAX_LAYOUTS) fail.push(`${layouts} layouts`);
    if (errors.length) fail.push(`page error: ${errors[0]}`);
    return { name, fail };
  } catch (e) {
    return { name, fail: [`load failed: ${e.message.split('\n')[0]}`] };
  } finally { await ctx.close().catch(() => {}); }
}

const units = PAGES.flatMap(page => WIDTHS.flatMap(width => [false, true].map(reduce => ({ page, width, reduce }))));
const results = [];
let next = 0;
await Promise.all(Array.from({ length: Math.min(JOBS, units.length) }, async () => {
  while (next < units.length) results.push(await one(units[next++]));
}));
await browser.close();
server.close();

const bad = results.filter(r => r.fail.length);
for (const r of bad) console.log(`FAIL ${r.name}: ${r.fail.join('; ')}`);
console.log(`idle: ${results.length} loads (${PAGES.length} pages × ${WIDTHS.length} widths × motion on/off), ${bad.length} not idle, ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(bad.length ? 1 : 0);
