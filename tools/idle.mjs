// idle.mjs: a loaded page must go quiet. Real Chrome via puppeteer-core.
//
// After load and a settling pause, the page's main-thread task time and layout count
// are sampled over a window; a page still working there is in a loop. Found in v2.3:
// style.css's reduced-motion rule set transition-duration: .01ms on every element, which
// turns the default transition-property (all) into a transition on elements that never
// had one. A map redraw (flow.js: sizer height, arrow layer, label x / y, formula font
// size) then animated, each step resized a node, the ResizeObserver redrew again, and
// the maps never went idle under reduced motion: a phone kept a core busy, and
// a11y.mjs's xgbflow@390 load (which waits for network idle) timed out on every CI run.
// Two flow.js fixes aimed at the symptom passed here and failed on the slower runner;
// --cpu 8 --settle 15000 reproduced the runner, and the CSS was the cause.
//
//   node idle.mjs <repo> [--pages id,id] [--widths 360,390,600,820,1024,1440]
//                        [--settle 3000] [--window 2000] [--jobs 4] [--cpu 1]
//
// Pages (default): the six Algorithm Maps, the pages with a ResizeObserver redraw
// loop. Each page × width is loaded twice in a fresh context, with and without
// prefers-reduced-motion (the loop above showed only with it). Phone widths (< 800)
// load with isMobile + touch, like a11y.mjs. --cpu N throttles Chrome's CPU N× to
// imitate the CI runner; pair it with a longer --settle, since a slow page also takes
// longer to finish its first draw (a slow settle is not a loop).
// Fails (exit 1) when, inside the window, tasks take more than MAX_BUSY of it or
// layout runs more than MAX_LAYOUTS times; exit 2: setup problem.
// A failing page is watched for one more second and the report names what keeps
// changing: the elements every ResizeObserver on the page is told resized (with their
// last sizes), the attributes being rewritten, and document.fonts events. CI step logs
// need a sign-in, so the log has to explain the loop without a second run.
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
const VALUED = new Set(['--pages', '--widths', '--settle', '--window', '--jobs', '--cpu']);
const ROOT = path.resolve(argv.find((a, i) => !a.startsWith('--') && !VALUED.has(argv[i - 1])) || '.');
const opt = (name, dflt) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : dflt; };
const PAGES = opt('pages', 'kmeansflow,rfflow,xgbflow,nnflow,transformerflow,ragflow').split(',');
const WIDTHS = opt('widths', '360,390,600,820,1024,1440').split(',').map(Number);
const SETTLE = +opt('settle', 3000), WINDOW = +opt('window', 2000), JOBS = +opt('jobs', 4);
const CPU = +opt('cpu', 1);   // Chrome CPU throttling: >1 imitates a slower machine (the CI runner) on a fast one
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

// ---- the trace: installed before the page's own scripts, records only once switched on -
const TRACE = () => {
  const desc = el => {
    if (!(el instanceof Element)) return String(el);
    const id = el.closest('[id]')?.id, cls = (el.getAttribute('class') || '').split(' ')[0];
    return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}${el.id ? '#' + el.id : id ? ' in #' + id : ''}`;
  };
  const ro = new Map(), attrs = new Map(), fonts = [];
  const bump = (m, k, v) => { const e = m.get(k) || { n: 0, v: new Set() }; e.n++; if (e.v.size < 4) e.v.add(v); m.set(k, e); };
  const T = window.__idle = { on: false,
    report: () => ({
      ro: [...ro].sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([k, e]) => `${k} ×${e.n} (${[...e.v].join(', ')})`),
      attrs: [...attrs].sort((a, b) => b[1].n - a[1].n).slice(0, 8).map(([k, e]) => `${k} ×${e.n} (${[...e.v].join(' | ')})`),
      fonts: fonts.slice(0, 6), status: document.fonts?.status,
    }) };
  const RO = window.ResizeObserver;
  window.ResizeObserver = class extends RO {
    constructor(cb) {
      super((entries, o) => {
        if (T.on) for (const e of entries) bump(ro, desc(e.target), `${e.contentRect.width.toFixed(1)}×${e.contentRect.height.toFixed(1)}`);
        return cb(entries, o);
      });
    }
  };
  new MutationObserver(ms => {
    if (!T.on) return;
    for (const m of ms) if (m.type === 'attributes' && !m.target.closest?.('svg')) bump(attrs, `${desc(m.target)} [${m.attributeName}]`, String(m.target.getAttribute(m.attributeName)).slice(0, 40));
  }).observe(document, { attributes: true, subtree: true });
  document.fonts?.addEventListener?.('loadingdone', e => { if (T.on) fonts.push(`loadingdone ${e.fontfaces.map(f => f.family).join('/')}`); });
  document.fonts?.addEventListener?.('loading', e => { if (T.on) fonts.push(`loading ${e.fontfaces.map(f => f.family).join('/')}`); });
};

// ---- one load -------------------------------------------------------------------------
async function one({ page, width, reduce }) {
  const name = `${page}@${width}${reduce ? ' reduced-motion' : ''}`;
  let ctx = null;
  try {
    ctx = await browser.createBrowserContext();
    const tab = await ctx.newPage();
    const errors = [];
    tab.on('pageerror', e => errors.push(e.message));
    await tab.evaluateOnNewDocument(TRACE);
    if (CPU > 1) await (await tab.createCDPSession()).send('Emulation.setCPUThrottlingRate', { rate: CPU });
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
    let trace = null;
    if (fail.length) {
      await tab.evaluate(() => { window.__idle.on = true; });
      await wait(1000);
      trace = await tab.evaluate(() => window.__idle.report());
    }
    return { name, fail, trace };
  } catch (e) {
    return { name, fail: [`load failed: ${e.message.split('\n')[0]}`] };
  } finally { await ctx?.close().catch(() => {}); }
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
for (const r of bad) {
  console.log(`FAIL ${r.name}: ${r.fail.join('; ')}`);
  const t = r.trace;
  if (!t) continue;
  console.log(`  over 1 s more, fonts ${t.status}${t.fonts.length ? ': ' + t.fonts.join('; ') : ''}`);
  for (const l of t.ro) console.log(`  resized   ${l}`);
  for (const l of t.attrs) console.log(`  attribute ${l}`);
  if (!t.ro.length && !t.attrs.length) console.log('  no ResizeObserver entries or attribute changes: the work is elsewhere (a timer or rAF loop)');
}
console.log(`idle: ${results.length} loads (${PAGES.length} pages × ${WIDTHS.length} widths × motion on/off), ${bad.length} not idle, ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(bad.length ? 1 : 0);
