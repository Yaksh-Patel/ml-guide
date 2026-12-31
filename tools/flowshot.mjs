// flowshot.mjs: real-browser checks for the Algorithm Maps (flow.js flowcharts).
//
// A map is HTML boxes plus one SVG layer of arrows that flow.js draws from the
// boxes' measured positions (docs/DESIGN.md → Algorithm maps). Neither jsdom nor
// layout_check can see whether two boxes land on each other or an arrow runs
// through a box, so this drives the installed Chrome via puppeteer-core and
// measures each map as drawn, at its starting zoom.
//
//   node flowshot.mjs <repo> [--pages id,id] [--widths 1440,1024,820,390]
//                            [--sidebar open|collapsed] [--shots DIR]
//
// Assertions (every map × width; one theme: geometry does not depend on it):
//   F1  no two boxes (.fl-node, .fl-gate, .fl-note) overlap
//   F2  no box's content overflows it sideways (scrollWidth > clientWidth)
//   F3  no display formula (.katex-display) reaches past its .fl-f box's padding
//       edge: measured as drawn (its glyph boxes), since past it the formula is
//       clipped or the box scrolls
//   F4  no edge label sits on a box or on a loop / zone / lane name pill
//   F5  no edge runs through a box other than its own two ends: points every 3px
//       along the drawn line, less EDGE_END px at each end (where it leaves and
//       enters its own boxes), more than BOX_INSET px inside a box. Name pills are
//       not obstacles here: by design an arrow crossing a container's top runs
//       behind its name (style.css, .fl-loop-h)
//   F6  every declared edge is drawn (data-e on .fl-edges > i ↔ data-e on .fe), and
//       flow.js logged no "flow: missing node / rail" warning
//   F7  the map starts fitted to its frame: no wider than the view (phones start
//       fitted to the width, docs/DESIGN.md → Algorithm maps)
//   JS  no page errors
//
// Default widths: 1440 (desktop, sidebar open, article 880px); 1024 (the article is
// narrower than most maps' natural width, so they lay out at it); 820 (sidebar open,
// a ~500px frame: maps lay out at data-min / 600px at full desktop type size, the
// tightest case for formulas) and 390 (phone: the same 600px, scaled down to fit,
// display maths a size smaller).
//
// Install outside the repo, like the other .mjs tools:
//   cd /tmp/domtest && npm i puppeteer-core && cp <repo>/tools/flowshot.mjs .

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const EDGE_END = 6;   // px of each end of a line not tested (it touches its own boxes there)
const BOX_INSET = 2;  // a point must be this far inside a box to count as through it
const TOL = 1;        // sub-pixel rounding

// ---- args -------------------------------------------------------------------
const argv = process.argv.slice(2);
const ROOT = path.resolve(argv.find(a => !a.startsWith('--')) || '.');
const opt = (name, dflt) => {
  const i = argv.indexOf('--' + name);
  return i >= 0 ? argv[i + 1] : dflt;
};
const PAGES = opt('pages', 'kmeansflow,rfflow,xgbflow,nnflow,transformerflow,ragflow').split(',');
const WIDTHS = opt('widths', '1440,1024,820,390').split(',').map(Number);
const SIDEBAR = opt('sidebar', 'open');
const SHOTS = opt('shots', null);
if (!['open', 'collapsed'].includes(SIDEBAR)) { console.error(`--sidebar must be open or collapsed, not ${SIDEBAR}`); process.exit(2); }
if (!fs.existsSync(path.join(ROOT, 'index.html'))) { console.error(`not the repo root (no index.html): ${ROOT}`); process.exit(2); }
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// ---- static server over the repo ----------------------------------------------
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json',
  '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(ROOT, path.normalize(rel));
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

// ---- browser -------------------------------------------------------------------------
const CHROME = process.env.CHROME_PATH || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
].find(p => fs.existsSync(p));
if (!CHROME) { console.error('no Chrome found; set CHROME_PATH'); process.exit(2); }
const browser = await puppeteer.launch({
  executablePath: CHROME, headless: true,
  args: ['--no-sandbox', '--hide-scrollbars', '--font-render-hinting=none'],
});

// ---- measurement, runs inside the page -------------------------------------------------
function measure({ EDGE_END, BOX_INSET, TOL }) {
  const out = { F1: [], F2: [], F3: [], F4: [], F5: [], F6: [], F7: [] };
  const flow = document.querySelector('.section.active .flow');
  if (!flow) { out.F6.push('no .flow on the page'); return out; }
  const c = flow.querySelector('.flow-canvas'), view = flow.querySelector('.flow-view');
  const cr = c.getBoundingClientRect(), k = cr.width / c.offsetWidth;
  const name = n => n.id ? '#' + n.id : `${n.className.split(' ')[0]} "${n.textContent.trim().replace(/\s+/g, ' ').slice(0, 32)}"`;
  const rect = n => { const r = n.getBoundingClientRect(); return { n, x1: r.left, y1: r.top, x2: r.right, y2: r.bottom }; };
  const hit = (a, b, m = TOL) => a.x1 < b.x2 - m && b.x1 < a.x2 - m && a.y1 < b.y2 - m && b.y1 < a.y2 - m;
  const boxes = [...c.querySelectorAll('.fl-node, .fl-gate, .fl-note')].map(rect);
  const pills = [...c.querySelectorAll('.fl-loop-h, .fl-zone-h, .fl-lane-h')].map(rect);

  // F1 boxes overlapping
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++)
      if (hit(boxes[i], boxes[j])) out.F1.push(`${name(boxes[i].n)} overlaps ${name(boxes[j].n)}`);

  // F2 content wider than its box; F3 display maths wider than its formula box
  c.querySelectorAll('.fl-node, .fl-gate, .fl-note').forEach(n => {
    if (n.scrollWidth > n.clientWidth + TOL) out.F2.push(`${name(n)}: content ${n.scrollWidth}px in ${n.clientWidth}px`);
  });
  // Measured as drawn (the union of the formula's glyph boxes, in canvas px), not by
  // scrollWidth: KaTeX's struts and negative margins make that miss a clipped "− γ".
  c.querySelectorAll('.fl-f .katex-display').forEach(kd => {
    const f = kd.closest('.fl-f'), cs = getComputedStyle(f), fr = f.getBoundingClientRect();
    const left = fr.left + (parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft)) * k;
    const right = fr.right - (parseFloat(cs.borderRightWidth) + parseFloat(cs.paddingRight)) * k;
    const range = document.createRange();
    range.selectNodeContents(kd.querySelector('.katex-html') || kd);   // not the hidden MathML copy
    const g = range.getBoundingClientRect();
    const over = Math.max(left - g.left, g.right - right) / k;
    if (over > TOL) out.F3.push(`formula in ${name(f.closest('.fl-node, .fl-gate') || f)} is ${Math.round((g.width) / k)}px in ${Math.round((right - left) / k)}px`);
  });

  // F4 labels on boxes or name pills
  c.querySelectorAll('.fe-label').forEach(l => {
    const L = rect(l), on = [...boxes, ...pills].find(b => hit(L, b));
    if (on) out.F4.push(`label "${l.textContent}" on ${name(on.n)}`);
  });

  // F5 edges through boxes, F6 declared vs drawn
  const declared = [...flow.querySelectorAll('.fl-edges > i[data-e]')].map(i => i.dataset.e.trim().split(/\s+/).slice(0, 2).join(' '));
  const drawn = [...c.querySelectorAll('.flow-edges .fe')];
  const drawnSet = drawn.map(g => g.dataset.e);
  declared.forEach(d => { if (!drawnSet.includes(d)) out.F6.push(`edge "${d}" declared but not drawn`); });
  drawn.forEach(g => {
    const [from, to] = (g.dataset.e || '').split(' ');
    const p = g.querySelector('.fe-line'), len = p.getTotalLength();
    for (let s = EDGE_END; s < len - EDGE_END; s += 3) {
      const pt = p.getPointAtLength(s), x = cr.left + pt.x * k, y = cr.top + pt.y * k;
      const b = boxes.find(b => b.n.id !== from && b.n.id !== to &&
        x > b.x1 + BOX_INSET && x < b.x2 - BOX_INSET && y > b.y1 + BOX_INSET && y < b.y2 - BOX_INSET);
      if (b) { out.F5.push(`edge ${from} → ${to} runs through ${name(b.n)}`); break; }
    }
  });

  // F7 starts fitted to its frame
  const sizer = flow.querySelector('.flow-sizer');
  if (sizer.getBoundingClientRect().width > view.clientWidth + TOL)
    out.F7.push(`map is ${Math.round(sizer.getBoundingClientRect().width)}px in a ${view.clientWidth}px frame at ${Math.round(k * 100)}%`);
  return out;
}

// ---- run -----------------------------------------------------------------------------
const results = [];
let cases = 0;
const t0 = Date.now();
for (const width of WIDTHS) {
  const page = await browser.newPage();
  const pageErrors = [], warnings = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('console', m => { if (/^flow:/.test(m.text())) warnings.push(m.text()); });
  await page.setViewport({ width, height: 900, isMobile: width < 800, hasTouch: width < 800, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(collapsed => {
    try { localStorage.setItem('ml-guide-theme', 'dark'); localStorage.setItem('ml-guide-sb', collapsed ? '1' : '0'); } catch {}
  }, SIDEBAR === 'collapsed');
  for (const id of PAGES) {
    const caseName = `${id} @${width}${SIDEBAR === 'collapsed' ? ' sb-' : ''}`;
    cases++;
    warnings.length = 0;
    await page.goto(BASE + '#' + id, { waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {});
    const ok = await page.waitForSelector(`#sec-${id}.active .flow-canvas`, { timeout: 15000 }).then(() => true, () => false);
    if (!ok) { results.push({ a: 'F6', caseName, msg: 'map never built (.flow-canvas missing)' }); continue; }
    await page.evaluate(() => document.fonts && document.fonts.ready);
    // flow.js redraws on every resize (KaTeX, fonts): wait until the arrows stop moving
    await page.waitForFunction(() => {
      const d = [...document.querySelectorAll('.section.active .flow-edges .fe-line')].map(p => p.getAttribute('d')).join('|');
      const same = d && d === window.__fsLast;
      window.__fsLast = d;
      return same;
    }, { timeout: 5000, polling: 250 }).catch(() => {});
    const out = await page.evaluate(measure, { EDGE_END, BOX_INSET, TOL });
    for (const [a, msgs] of Object.entries(out)) msgs.forEach(msg => results.push({ a, caseName, msg }));
    [...new Set(warnings)].forEach(msg => results.push({ a: 'F6', caseName, msg }));

    if (SHOTS) {
      const H = await page.evaluate(() => document.querySelector('.section.active .flow').offsetHeight);
      await page.setViewport({ width, height: Math.min(8000, H + 200), isMobile: width < 800, hasTouch: width < 800, deviceScaleFactor: 1 });
      await new Promise(r => setTimeout(r, 500));
      const el = await page.$('.section.active .flow');
      await el.screenshot({ path: path.join(SHOTS, `${id}-${width}${SIDEBAR === 'collapsed' ? '-sbc' : ''}.png`) });
      await page.setViewport({ width, height: 900, isMobile: width < 800, hasTouch: width < 800, deviceScaleFactor: 1 });
    }
  }
  if (pageErrors.length) results.push({ a: 'JS', caseName: `@${width}`, msg: [...new Set(pageErrors)].join(' | ') });
  await page.close();
}
await browser.close();
server.close();

// ---- report --------------------------------------------------------------------------
let fail = false;
for (const a of ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'JS']) {
  const rows = results.filter(r => r.a === a);
  if (!rows.length) { if (a !== 'JS') console.log(`ok    ${a}`); continue; }
  fail = true;
  console.log(`\nFAIL  ${a}: ${rows.length}`);
  rows.slice(0, 15).forEach(r => console.log(`   ${r.caseName.padEnd(22)} ${r.msg}`));
  if (rows.length > 15) console.log(`   … ${rows.length - 15} more`);
}
console.log(`\n${cases} cases (${PAGES.length} maps × ${WIDTHS.length} widths, sidebar ${SIDEBAR}, ${((Date.now() - t0) / 1000).toFixed(0)}s)` +
  (SHOTS ? `, screenshots in ${SHOTS}` : ''));
console.log(fail ? 'flowshot: FAILED' : 'flowshot: passed');
process.exit(fail ? 1 : 0);
