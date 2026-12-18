// a11y.mjs: automated accessibility scan of ML Atlas (axe-core in the installed Chrome).
//
// A screen-reader proxy, not a substitute for one: axe finds missing names and labels,
// ARIA misuse, contrast below WCAG AA, landmark and heading problems. It cannot tell
// whether a name is *good* or whether the reading order makes sense.
//
//   node a11y.mjs <repo> [--pages id,id] [--widths 1440,390] [--themes light,dark]
//                        [--jobs 4] [--closed] [--no-states] [--json FILE]
//
// Pages (default): home on each of its four tabs (home, home/map, home/all,
// home/progress) and every entry of assets/js/topics.js (58 topics + the 6 maps),
// at 1440 and 390, each in the light and the dark theme. On topic pages every
// <details> (folds, Check yourself answers, map legends) is opened first, so what is
// inside is scanned too; --closed scans them as loaded.
// States (default, skipped by --no-states or --pages): the search palette open, the
// Reset two-step armed, the phone drawer open, an Algorithm Map in full screen.
//
// Rules: WCAG 2.0 / 2.1 / 2.2 A + AA plus axe best practices (landmarks, heading
// order, region). Every violation is printed, grouped by rule, with its pages and
// selectors. Exit 1 if any violation of impact serious or critical is left after
// ALLOW and KNOWN below, if a page fails to load twice (one retry), or (full runs) if an ALLOW / KNOWN entry
// matched nothing (stale: delete it). Moderate / minor are reported, not failed.
// Exit 2: setup problem (no Chrome, no axe-core, not the repo).
//
// Install outside the repo, like the other .mjs tools:
//   cd /tmp/domtest && npm i puppeteer-core axe-core && cp <repo>/tools/a11y.mjs .

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';

// ---- ALLOW: false positives only ------------------------------------------------------
// rule: axe rule id; target / html: regexes over the node's selector / outer HTML (both
// given must match); why: the reason it is not a real barrier. Keep each one checkable.
const ALLOW = [
  { rule: 'scrollable-region-focusable', target: /\.cm-scroller$/,
    why: 'CodeMirror scroller: its .cm-content is contenteditable, so Tab reaches it and the caret '
       + 'keys scroll it; axe does not count contenteditable as focusable content.' },
];

// ---- KNOWN: real problems whose fix is in a file outside this change ------------------
// Reported as "known", not failed, so CI stays useful while the owner fixes it. Each entry
// names the file and the fix; when the fix lands the entry matches nothing and the run
// fails as stale until it is deleted (a list that can only grow is not a check).
const KNOWN = [
  // empty: v2.1's two entries (link underlines, the map % button name) were fixed by L1.
];

// ---- args -----------------------------------------------------------------------------
const argv = process.argv.slice(2);
const VALUED = new Set(['--pages', '--widths', '--themes', '--jobs', '--json']);
const positional = argv.filter((a, i) => !a.startsWith('--') && !VALUED.has(argv[i - 1]));
const ROOT = path.resolve(positional[0] || '.');
const opt = (name, dflt) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : dflt; };
const WIDTHS = opt('widths', '1440,390').split(',').map(Number);
const THEMES = opt('themes', 'light,dark').split(',');
const JOBS = +opt('jobs', 4);
const OPEN_DETAILS = !argv.includes('--closed');
const JSON_OUT = opt('json', null);
const PARTIAL = !!opt('pages', null);
if (!fs.existsSync(path.join(ROOT, 'index.html'))) { console.error(`not the repo root (no index.html): ${ROOT}`); process.exit(2); }

const require = createRequire(import.meta.url);
let AXE_SRC;
try { AXE_SRC = fs.readFileSync(path.join(path.dirname(require.resolve('axe-core')), 'axe.min.js'), 'utf8'); }
catch { console.error('axe-core not found: npm i axe-core next to this script'); process.exit(2); }

const { TOPICS } = await import(pathToFileURL(path.join(ROOT, 'assets/js/topics.js')).href);
const PAGES = PARTIAL ? opt('pages').split(',') : ['home', 'home/map', 'home/all', 'home/progress', ...TOPICS.map(t => t.id)];
const MAP_ID = TOPICS.find(t => t.group === 'maps')?.id;

// States: a page, the widths it applies to, and what to do once it has loaded. Each
// is scanned like a page, under the name "<page>+<state>".
const STATES = PARTIAL || argv.includes('--no-states') ? [] : [
  { name: 'palette', page: 'home', widths: WIDTHS, act: async tab => {
    await tab.click('#search-trigger, #tb-search-btn').catch(() => tab.keyboard.press('/'));
    await tab.waitForSelector('#palette:not([hidden])', { timeout: 5000 });
    await tab.type('#palette-input', 'gradient');
  } },
  { name: 'reset-armed', page: 'home/progress', widths: WIDTHS, before: () => {
    localStorage.setItem('ml-guide-progress-v2', JSON.stringify({ linalg: 1, prob: 1, stats: 1 }));
  }, act: async tab => {
    await tab.$eval('#sec-home [data-act="reset"]', b => b.click());
    await tab.waitForSelector('#sec-home [data-act="reset"][data-armed]', { timeout: 5000 });
  } },
  { name: 'drawer', page: 'calc', widths: WIDTHS.filter(w => w < 800), act: async tab => {
    await tab.click('#tb-menu');
    await tab.waitForFunction(() => document.querySelector('#tb-menu')?.getAttribute('aria-expanded') === 'true', { timeout: 5000 });
  } },
  { name: 'fullscreen', page: MAP_ID, widths: WIDTHS, act: async tab => {
    await tab.waitForSelector('.flow-maxbtn', { timeout: 10000 });
    await tab.$eval('.flow-maxbtn', b => b.click());
    await tab.waitForFunction(() => document.querySelector('.flow-maxbtn')?.getAttribute('aria-label') === 'Exit full screen', { timeout: 5000 });
  } },
];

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

// ---- one unit: load a page (and put it in a state) once, scan it in each theme --------
async function scan(tab, { id, page, width, state }) {
  const errors = [];
  const onErr = e => errors.push(e.message);
  tab.on('pageerror', onErr);
  try {
    await tab.setViewport({ width, height: 900, isMobile: width < 800, hasTouch: width < 800 });
    if (state?.before) await tab.evaluateOnNewDocument(state.before);
    await tab.goto(BASE + '#' + page, { waitUntil: 'networkidle2', timeout: 60000 });
    await tab.waitForSelector(`#${page.startsWith('home') ? 'sec-home' : 'sec-' + page}.active`, { timeout: 30000 });
    await wait(600);
    await tab.addScriptTag({ content: AXE_SRC });   // per document: a navigation drops it
    // Final states only: no colour transitions half way (contrast) and no entrance motion.
    await tab.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation-duration: 0s !important; animation-delay: 0s !important; }' });
    if (OPEN_DETAILS && !page.startsWith('home') && !state) {
      await tab.evaluate(() => document.querySelectorAll('#topic-container details').forEach(d => { d.open = true; }));
      await wait(300);
    }
    if (state) { await state.act(tab); await wait(300); }
    const out = [];
    for (const theme of THEMES) {
      await tab.evaluate(th => { document.documentElement.setAttribute('data-theme', th); }, theme);
      await wait(150);
      const res = await tab.evaluate(async () => {
        const r = await window.axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
          resultTypes: ['violations'],
        });
        return r.violations.map(v => ({
          rule: v.id, impact: v.impact, help: v.help,
          nodes: v.nodes.map(n => ({ target: n.target.join(' '), summary: (n.failureSummary || '').split('\n').slice(1, 2).join(' ').trim(), html: n.html.slice(0, 200) })),
        }));
      });
      out.push({ theme, violations: res });
    }
    return { id, width, results: out, errors };
  } finally { tab.off('pageerror', onErr); }
}

const units = WIDTHS.flatMap(w => PAGES.map(p => ({ id: p, page: p, width: w })))
  .concat(STATES.flatMap(s => s.widths.map(w => ({ id: `${s.page}+${s.name}`, page: s.page, width: w, state: s }))));
const results = [];
let next = 0;
await Promise.all(Array.from({ length: Math.min(JOBS, units.length) }, async () => {
  while (next < units.length) {
    const u = units[next++];
    // A unit whose load or tab setup throws gets one retry in a fresh context; a second
    // failure is still an error. Violations are never retried. Added in v2.2 for
    // xgbflow@390's 60 s navigation timeout, thought to be runner load; it failed twice in
    // the next run because the page never went network-idle at all: under reduced motion
    // the maps redrew for ever (style.css gave every element a .01ms transition; fixed in
    // v2.3.1, guarded by idle.mjs). A timeout that repeats is a page bug: look before
    // raising the limit.
    // The context is made inside the try: a Chrome that stops answering then fails this
    // unit (retry, then an ERROR line) instead of crashing the whole run.
    let res, first;
    for (let attempt = 1; attempt <= 2 && !res; attempt++) {
      let ctx = null;
      try {
        ctx = await browser.createBrowserContext();   // a fresh visitor: no storage carried over
        const tab = await ctx.newPage();
        await tab.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
        tab.on('dialog', d => d.dismiss());
        res = await scan(tab, u);
        if (first) res.retried = first;
      } catch (e) {
        const msg = e.message.split('\n')[0];
        if (attempt === 2) res = { id: u.id, width: u.width, results: [], errors: [`scan failed twice: ${first} | ${msg}`] };
        else first = msg;
      } finally { await ctx?.close().catch(() => {}); }
    }
    results.push(res);
  }
}));
await browser.close();
server.close();

// ---- report ---------------------------------------------------------------------------
const matches = (e, rule, n) => e.rule === rule && (!e.target || e.target.test(n.target)) && (!e.html || e.html.test(n.html));
const used = { ALLOW: new Set(), KNOWN: new Set() };
const listed = (list, name, rule, n) => {
  const i = list.findIndex(e => matches(e, rule, n));
  if (i >= 0) used[name].add(i);
  return i >= 0;
};
const byRule = new Map();   // rule -> { impact, help, nodes: Map(target -> { pages: Set, summary }) }
let allowed = 0;
const known = new Map();     // KNOWN index -> occurrences
for (const r of results) for (const { theme, violations } of r.results) for (const v of violations) {
  for (const n of v.nodes) {
    if (listed(ALLOW, 'ALLOW', v.rule, n)) { allowed++; continue; }
    const k = KNOWN.findIndex(e => matches(e, v.rule, n));
    if (k >= 0) { used.KNOWN.add(k); known.set(k, (known.get(k) || 0) + 1); continue; }
    if (!byRule.has(v.rule)) byRule.set(v.rule, { impact: v.impact, help: v.help, nodes: new Map() });
    const g = byRule.get(v.rule);
    if (!g.nodes.has(n.target)) g.nodes.set(n.target, { pages: new Set(), summary: n.summary });
    g.nodes.get(n.target).pages.add(`${r.id}@${r.width}/${theme}`);
  }
}
const RANK = { critical: 0, serious: 1, moderate: 2, minor: 3 };
const rules = [...byRule.entries()].sort((a, b) => RANK[a[1].impact] - RANK[b[1].impact] || a[0].localeCompare(b[0]));
const scans = results.reduce((s, r) => s + r.results.length, 0);
console.log(`a11y: ${results.length} loads, ${scans} axe scans (${PAGES.length} pages + ${STATES.length} states x ${WIDTHS.join('/')} x ${THEMES.join('/')}), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
let failing = 0;
for (const [rule, g] of rules) {
  const count = [...g.nodes.values()].reduce((s, n) => s + n.pages.size, 0);
  const fails = g.impact === 'critical' || g.impact === 'serious';
  if (fails) failing += count;
  console.log(`\n${fails ? 'FAIL' : 'warn'} [${g.impact}] ${rule}: ${g.help} (${g.nodes.size} selectors, ${count} occurrences)`);
  for (const [target, n] of [...g.nodes.entries()].slice(0, 25)) {
    const pages = [...n.pages];
    console.log(`  ${target}\n    ${n.summary}\n    on ${pages.slice(0, 6).join(', ')}${pages.length > 6 ? ` … +${pages.length - 6}` : ''}`);
  }
  if (g.nodes.size > 25) console.log(`  … ${g.nodes.size - 25} more selectors`);
}
for (const [k, c] of known) console.log(`\nknown: ${KNOWN[k].rule} ${KNOWN[k].target || KNOWN[k].html || ''} (${c} occurrences): ${KNOWN[k].why}`);
for (const r of results.filter(r => r.retried)) console.log(`\nretried ${r.id}@${r.width} (first load failed: ${r.retried}); second load scanned`);
const pageErrors = results.filter(r => r.errors.length);
for (const r of pageErrors) console.log(`\nERROR ${r.id}@${r.width}: ${r.errors.join(' | ')}`);
const stale = PARTIAL ? [] : [['ALLOW', ALLOW], ['KNOWN', KNOWN]].flatMap(([name, list]) =>
  list.map((e, i) => [name, e, i]).filter(([, , i]) => !used[name].has(i)));
for (const [name, e] of stale) console.log(`\nstale ${name} entry (matched nothing; delete it): ${e.rule} ${e.target || e.html || ''}`);
if (allowed) console.log(`\nallowlisted: ${allowed} occurrences`);
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(results, null, 1));
const ok = !failing && !pageErrors.length && !stale.length;
console.log(`\n${ok ? 'ok' : 'FAILED'}: ${failing} serious/critical occurrences, ${rules.length} rules with violations, ${pageErrors.length} page errors`);
process.exit(ok ? 0 : 1);
