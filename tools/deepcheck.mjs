// deepcheck.mjs: chunk 9 checks for details.deep folds, in a real browser.
//   node deepcheck.mjs <repo> [--pages calc,backprop] [--widths 390,1440] [--shots DIR]
//   [--search "calc|16,777,216|1" ...]   (topic|query|expect-open-count; repeatable)
// Per page × width × theme: every fold sits inside a top-level .card, starts
// closed, summary label swaps Show/Hide on click, once open nothing inside
// overflows the page or the rail, KaTeX inside rendered (no raw $$), wide
// maths inside gets its edge fade. Close at the end (wave 4 T10): a fold whose
// body is over 400 px has a visible "Hide …" button.deep-close and no other
// fold does; clicking it (mouse, then Enter) closes the fold, keeps the text
// after the fold where it was on screen, leaves the summary on screen and
// focused; once more under reduced motion at the first width. Print: on
// beforeprint + print media every fold is open with its controls hidden, and
// afterprint closes them again. Then search tests through the palette.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const argv = process.argv.slice(2);
const ROOT = path.resolve(argv.find(a => !a.startsWith('--') && !argv[argv.indexOf(a) - 1]?.startsWith('--')) || '.');
const opt = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : d; };
const optAll = n => argv.flatMap((a, i) => a === '--' + n ? [argv[i + 1]] : []);
const PAGES = opt('pages', 'calc').split(',');
const WIDTHS = opt('widths', '390,1440').split(',').map(Number);
const SHOTS = opt('shots', null);
const SEARCHES = optAll('search');
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png' };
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
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fails = [];
let folds = 0;

async function load(page, id) {
  await page.goto(BASE + '#' + id, { waitUntil: 'networkidle2', timeout: 30000 }).catch(() => {});
  await page.waitForSelector(`#sec-${id}.active`, { timeout: 15000 });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await sleep(1800);   // maths, reveal safety net
}

/* Open fold i (if closed), put its close button 80% down the screen, press it
   (mouse click or focus + Enter), and report where things ended up. */
async function closeAtEnd(page, id, i, how) {
  await page.evaluate((id, i) => { const d = document.querySelectorAll(`#sec-${id} details.deep`)[i]; d.open = true; }, id, i);
  await sleep(500);
  await page.evaluate((id, i) => {
    const b = document.querySelectorAll(`#sec-${id} details.deep`)[i].querySelector(':scope > .deep-close');
    window.scrollTo({ top: b.getBoundingClientRect().top + scrollY - 0.8 * innerHeight, behavior: 'instant' });
  }, id, i);
  await sleep(250);
  const nb = await page.evaluate((id, i) => { const d = document.querySelectorAll(`#sec-${id} details.deep`)[i]; const nx = d.nextElementSibling || d.closest('.card').nextElementSibling; return nx ? nx.getBoundingClientRect().top : null; }, id, i);
  if (how === 'key') {
    await page.evaluate((id, i) => document.querySelectorAll(`#sec-${id} details.deep`)[i].querySelector(':scope > .deep-close').focus(), id, i);
    await page.keyboard.press('Enter');
  } else {
    const [x, y] = await page.evaluate((id, i) => { const r = document.querySelectorAll(`#sec-${id} details.deep`)[i].querySelector(':scope > .deep-close').getBoundingClientRect(); return [r.left + Math.min(40, r.width / 2), r.top + r.height / 2]; }, id, i);
    await page.mouse.click(x, y);
  }
  await sleep(700);
  return page.evaluate((id, i, nb) => {
    const d = document.querySelectorAll(`#sec-${id} details.deep`)[i];
    const s = d.querySelector(':scope > summary');
    const nx = d.nextElementSibling || d.closest('.card').nextElementSibling;
    const r = s.getBoundingClientRect();
    return { open: d.open, label: s.textContent.trim(), drift: nx && nb !== null ? Math.round(nx.getBoundingClientRect().top - nb) : 0, sTop: Math.round(r.top), sBot: Math.round(r.bottom), focus: document.activeElement === s, atTop: scrollY < 1 };
  }, id, i, nb);
}

for (const theme of ['light', 'dark']) for (const width of WIDTHS) {
  const page = await browser.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.setViewport({ width, height: 900, isMobile: width < 800, hasTouch: width < 800 });
  await page.evaluateOnNewDocument(t => { try { localStorage.setItem('ml-guide-theme', t); localStorage.setItem('ml-guide-sb', '0'); } catch {} }, theme);
  for (const id of PAGES) {
    const C = `${id}@${width} ${theme}`;
    await load(page, id);
    const info = await page.evaluate(id => {
      const sec = document.getElementById('sec-' + id);
      const ds = [...sec.querySelectorAll('details.deep')];
      return ds.map(d => ({
        inCard: d.parentElement?.matches('.section > .card') || d.closest('.section > .card') !== null,
        topLevelCard: !!d.closest('.section > .card'),
        aroundCard: !!d.querySelector('.card') && d.querySelector('.card').parentElement?.matches('.section'),
        open: d.open, body: !!d.querySelector(':scope > .deep-body'), label: d.querySelector(':scope > summary')?.textContent.trim(),
        figs: d.querySelectorAll('.anim-wrap, .code-runner').length,
      }));
    }, id);
    folds += info.length;
    info.forEach((f, i) => {
      if (!f.topLevelCard) fails.push(`${C} fold ${i} not inside a top-level card`);
      if (f.open) fails.push(`${C} fold ${i} starts open`);
      if (!f.body) fails.push(`${C} fold ${i} has no .deep-body`);
      if (!/^Show\b/.test(f.label || '')) fails.push(`${C} fold ${i} label "${f.label}" does not start with Show`);
      if (f.figs) fails.push(`${C} fold ${i} holds ${f.figs} figure/runner(s)`);
    });
    if (!info.length) { fails.push(`${C} no folds`); continue; }
    // closed: hidden content has no box
    const hiddenOk = await page.evaluate(id => [...document.querySelectorAll(`#sec-${id} details.deep`)].every(d => d.getBoundingClientRect().height - d.querySelector('summary').getBoundingClientRect().height < 2), id);
    if (!hiddenOk) fails.push(`${C} a closed fold's body has height`);
    // screenshot first fold closed
    // instant: html has scroll-behavior: smooth, and a smooth scroll from the top
    // of a long topic takes ~1 s at 390, so a click 250 ms later landed on
    // whatever was passing under the pointer (the calc@390 flake)
    await page.evaluate(id => { const s = document.querySelector(`#sec-${id} details.deep > summary`); window.scrollTo({ top: s.getBoundingClientRect().top + scrollY - 260, behavior: 'instant' }); }, id);
    await sleep(250);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${id}-${width}-${theme}-closed.png`) });
    // click first summary
    await page.click(`#sec-${id} details.deep > summary`);
    await sleep(500);
    // h: the fold's own height past its summary (the body's rect keeps its laid-out
    // height while the fold is closed, so it cannot tell open from closed)
    const after = await page.evaluate(id => { const d = document.querySelector(`#sec-${id} details.deep`); return { open: d.open, label: d.querySelector('summary').textContent.trim(), h: d.getBoundingClientRect().height - d.querySelector('summary').getBoundingClientRect().height }; }, id);
    if (!after.open || !/^Hide\b/.test(after.label) || after.h < 10) fails.push(`${C} click: open=${after.open} label="${after.label}" h=${after.h}`);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${id}-${width}-${theme}-open.png`) });
    // keyboard: focus second summary (if any), press Enter
    if (info.length > 1) {
      await page.evaluate(id => document.querySelectorAll(`#sec-${id} details.deep > summary`)[1].focus(), id);
      await page.keyboard.press('Enter');
      await sleep(400);
      const k = await page.evaluate(id => document.querySelectorAll(`#sec-${id} details.deep`)[1].open, id);
      if (!k) fails.push(`${C} Enter on a focused summary did not open it`);
    }
    // open all; measure
    await page.evaluate(id => document.querySelectorAll(`#sec-${id} details.deep`).forEach(d => { d.open = true; }), id);
    await sleep(600);
    const m = await page.evaluate((id, width) => {
      const out = [];
      const sw = document.documentElement.scrollWidth;
      if (sw > width + 1) out.push(`page ${sw}px wide`);
      const toc = document.getElementById('toc');
      const tocL = toc && !toc.hidden && getComputedStyle(toc).display !== 'none' ? toc.getBoundingClientRect().left : Infinity;
      const visRight = el => { let r = el.getBoundingClientRect().right; for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') r = Math.min(r, a.getBoundingClientRect().right); return r; };
      document.querySelectorAll(`#sec-${id} .deep-body *`).forEach(el => {
        const r = el.getBoundingClientRect();
        if (!r.width) return;
        if (visRight(el) > Math.min(width, tocL - 24) + 1) out.push(`${el.tagName}.${el.className} right ${Math.round(visRight(el))}`);
      });
      document.querySelectorAll(`#sec-${id} .deep-body .card-body, #sec-${id} .deep-body p`).forEach(el => { if (el.getBoundingClientRect().width > 721) out.push(`prose ${Math.round(el.getBoundingClientRect().width)}px`); });
      const raw = [...document.querySelectorAll(`#sec-${id} .deep-body`)].filter(b => /\$\$/.test(b.innerText));
      if (raw.length) out.push(`raw $$ in ${raw.length} fold(s)`);
      const fades = [...document.querySelectorAll(`#sec-${id} .deep-body .katex-display`)].filter(k => k.scrollWidth > k.clientWidth + 1 && !k.classList.contains('xs-r') && !k.classList.contains('xs-l')).length;
      if (fades) out.push(`${fades} overflowing maths without an edge fade`);
      return out;
    }, id, width);
    m.slice(0, 8).forEach(x => fails.push(`${C} open: ${x}`));
    // close at the end (T10): which folds carry the button
    const cl = await page.evaluate(id => [...document.querySelectorAll(`#sec-${id} details.deep`)].map(d => {
      const b = d.querySelector(':scope > .deep-close');
      return { h: d.querySelector('.deep-body').getBoundingClientRect().height, btn: !!b && !b.hidden && b.getBoundingClientRect().height > 0, label: b?.textContent || '' };
    }), id);
    cl.forEach((f, i) => {
      if (f.h > 400 && !f.btn) fails.push(`${C} fold ${i} body ${Math.round(f.h)}px has no close-at-end button`);
      if (f.h <= 400 && f.btn) fails.push(`${C} fold ${i} body ${Math.round(f.h)}px has a close-at-end button`);
      if (f.btn && !/^Hide\b/.test(f.label)) fails.push(`${C} fold ${i} close button label "${f.label}"`);
    });
    const ci = cl.findIndex(f => f.btn);
    const tries = [['mouse', false]];
    if (theme === 'light' && width === WIDTHS[0]) tries.push(['key', false], ['mouse', true]);
    if (ci >= 0) for (const [how, reduce] of tries) {
      if (reduce) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      const r = await closeAtEnd(page, id, ci, how);
      if (reduce) await page.emulateMediaFeatures([]);
      const tag = `${C} close-at-end (${how}${reduce ? ', reduced motion' : ''})`;
      if (r.open) fails.push(`${tag}: fold still open`);
      // a fold near the top of the page cannot be pinned: the page is clamped at scrollY 0
      if (Math.abs(r.drift) > 3 && !r.atTop) fails.push(`${tag}: text after the fold moved ${r.drift}px`);
      if (r.sTop < 0 || r.sBot > 900) fails.push(`${tag}: summary off screen at y=${r.sTop}`);
      if (!r.focus) fails.push(`${tag}: focus not on the summary`);
      if (!/^Show\b/.test(r.label)) fails.push(`${tag}: label "${r.label}" after closing`);
      if (SHOTS && how === 'mouse' && !reduce) await page.screenshot({ path: path.join(SHOTS, `${id}-${width}-${theme}-closed-from-end.png`) });
    }
    // print: beforeprint opens every fold, controls hidden; afterprint restores
    await page.evaluate(id => document.querySelectorAll(`#sec-${id} details.deep`).forEach(d => { d.open = false; }), id);
    await sleep(400);
    await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    await page.emulateMediaType('print');
    await sleep(200);
    const pr = await page.evaluate(id => [...document.querySelectorAll(`#sec-${id} details.deep`)].map(d => ({
      open: d.open, body: d.querySelector('.deep-body').getBoundingClientRect().height,
      ctl: [...d.querySelectorAll(':scope > summary, :scope > .deep-close')].filter(c => getComputedStyle(c).display !== 'none').length,
    })), id);
    pr.forEach((f, i) => {
      if (!f.open || f.body < 10) fails.push(`${C} print: fold ${i} not open (open=${f.open}, body ${Math.round(f.body)}px)`);
      if (f.ctl) fails.push(`${C} print: fold ${i} prints ${f.ctl} control(s)`);
    });
    await page.emulateMediaType(null);
    await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await sleep(100);
    const reopened = await page.evaluate(id => [...document.querySelectorAll(`#sec-${id} details.deep`)].filter(d => d.open).length, id);
    if (reopened) fails.push(`${C} afterprint left ${reopened} fold(s) open`);
    if (SHOTS && process.argv.includes('--each') && ((width >= 1200 && theme === 'light') || (width < 800 && theme === 'dark'))) {
      const hs = await page.$$(`#sec-${id} details.deep`);
      for (let i = 0; i < hs.length; i++) await hs[i].screenshot({ path: path.join(SHOTS, `${id}-${width}-${theme}-fold${i}.png`) }).catch(() => {});
    }
  }
  if (errs.length) fails.push(`@${width} ${theme} JS: ${[...new Set(errs)].join(' | ')}`);
  await page.close();
}

// search: topic|query|expected number of folds/answers opened (0 = none)
for (const s of SEARCHES) {
  const [id, q, want] = s.split('|');
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await load(page, 'home');
  await page.keyboard.press('/');
  await page.waitForSelector('#palette-input');
  await page.type('#palette-input', q);
  await sleep(1500);
  // pick the result for the topic: items carry no id, so match its title from topics.js order via text
  const titles = await page.evaluate(() => [...document.querySelectorAll('#palette-list .pal-item')].map(el => el.textContent.replace(/\s+/g, ' ').trim()));
  const tTitle = await page.evaluate(async id => (await import('./assets/js/topics.js')).BY_ID[id].title, id);
  const idx = titles.findIndex(t => t.includes(tTitle) && t.includes('›'));
  if (idx < 0) { fails.push(`search "${q}": no section hit in ${tTitle} (${titles.slice(0, 4).join(' / ')})`); await page.close(); continue; }
  // keyboard, not a mouse click: a click also reaches app.js's delegated link handler, which
  // starts a second go(id) without the section (a pre-existing bug, reported)
  for (let k = 0; k < idx; k++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForSelector(`#sec-${id}.active`, { timeout: 15000 });
  await sleep(800);
  const r = await page.evaluate((id, q) => {
    const sec = document.getElementById('sec-' + id);
    const open = [...sec.querySelectorAll('details')].filter(d => d.open);
    const n = s => s.replace(/\s+/g, ' ').toLowerCase();
    const hitEl = open.flatMap(d => [...d.querySelectorAll('p, .card-body, td, li, .formula, .bl')]).find(el => n(el.textContent).includes(n(q)));
    const top = hitEl ? Math.round(hitEl.getBoundingClientRect().top) : null;
    return { opened: open.length, top, labels: open.map(d => d.querySelector('summary')?.textContent.trim()) };
  }, id, q);
  const ok = Number(want) === r.opened && (r.opened === 0 || (r.top !== null && r.top >= 0 && r.top < 900));
  console.log(`${ok ? 'ok  ' : 'FAIL'} search "${q}" -> ${id}: opened ${r.opened} [${r.labels.join('; ')}], hit at y=${r.top}`);
  if (!ok) fails.push(`search "${q}": opened ${r.opened} (want ${want}), hit y=${r.top}`);
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `search-${id}-${q.replace(/\W+/g, '_').slice(0, 20)}.png`) });
  await page.close();
}

await browser.close();
server.close();
console.log(`${folds} fold checks over ${PAGES.length} page(s) × ${WIDTHS.length} widths × 2 themes`);
if (fails.length) { console.log('FAIL\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('ok');
