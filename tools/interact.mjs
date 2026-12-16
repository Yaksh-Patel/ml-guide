// interact.mjs <repo> : real-browser interaction check of the home tabs and the breadcrumb
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(process.argv[2]);
const WIDTH = +(process.argv[3] || 1440);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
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
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message));
page.on('dialog', d => d.accept());
await page.setViewport({ width: WIDTH, height: 900, isMobile: WIDTH < 800, hasTouch: WIDTH < 800 });
const results = [];
const ok = (name, cond, got) => { results.push({ name, ok: !!cond, got }); };
const wait = ms => new Promise(r => setTimeout(r, ms));
const state = () => page.evaluate(() => ({
  hash: location.hash,
  page: document.querySelector('.section.active')?.id,
  tab: document.querySelector('#sec-home [role="tab"][aria-selected="true"]')?.dataset.tab,
  panels: [...document.querySelectorAll('#sec-home .tab-panel')].filter(p => !p.hidden).map(p => p.dataset.tab).join(),
  groups: [...document.querySelectorAll('#home-grid-mount .home-grp')].filter(g => !g.hidden).map(g => g.dataset.group).join(),
  focus: document.activeElement?.id || document.activeElement?.className,
  ink: (() => { const s = document.querySelector('#sec-home .tabstrip'); const t = document.querySelector('#sec-home [role="tab"][aria-selected="true"]');
    return s && t ? Math.abs(parseFloat(s.style.getPropertyValue('--ink-x')) - t.offsetLeft) < 1 && s.dataset.ink : null; })(),
  scrollY: Math.round(scrollY),
  histLen: history.length,
}));

// Click a home tab only once it is really clickable (v2.2 T: a 390 px run once threw on #tab-progress).
// Waits until the tab is attached, displayed, has a non-zero box, its centre is on screen and not
// covered (elementFromPoint lands on it), and its box and scrollY are unchanged for two frames (so a
// smooth scroll or a sliding entrance has settled). If it is off screen or covered it is scrolled into
// view with behavior 'instant'. It never clicks or switches tabs while waiting, and adds nothing after
// the click, so the H9 motion checks still measure ~20 ms after the click.
const clickTab = async (sel, timeout = 5000) => {
  try {
    await page.waitForFunction(sel => {
      const st = (window.__clickTab ||= {});
      const fail = why => { st[sel] = { why, prev: null }; return false; };
      const el = document.querySelector(sel);
      if (!el || !el.isConnected) return fail('not attached');
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || !el.getClientRects().length) return fail('not visible');
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return fail(`zero-size box ${r.width}x${r.height}`);
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const scrollIn = why => { el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); return fail(why); };
      if (cx < 0 || cy < 0 || cx >= innerWidth || cy >= innerHeight) return scrollIn(`centre off screen (${Math.round(cx)},${Math.round(cy)})`);
      const hit = document.elementFromPoint(cx, cy);
      if (!hit || !(hit === el || el.contains(hit))) {
        return scrollIn(`covered by ${hit ? hit.tagName.toLowerCase() + (hit.id ? '#' + hit.id : '') + (typeof hit.className === 'string' && hit.className ? '.' + hit.className.trim().split(/\s+/).join('.') : '') : 'nothing'}`);
      }
      const key = [r.left, r.top, r.width, r.height, scrollX, scrollY].map(Math.round).join();
      const steady = st[sel]?.prev === key;
      st[sel] = { why: 'box still moving', prev: key };
      return steady;
    }, { polling: 'raf', timeout }, sel);
  } catch (e) {
    const why = await page.evaluate(sel => window.__clickTab?.[sel]?.why, sel).catch(() => null);
    throw new Error(`clickTab(${sel}): not clickable within ${timeout} ms (last: ${why || e.message})`);
  }
  await page.click(sel);
};

await page.goto(BASE + '#attention', { waitUntil: 'networkidle2' });
await page.waitForSelector('#sec-attention.active');
await wait(400);
// breadcrumb from a topic
const crumb = await page.evaluate(() => [...document.querySelectorAll('#tb-crumb a')].map(a => [a.textContent.trim(), a.getAttribute('href')]));
ok('breadcrumb has ML Atlas and group links', crumb.length === 2 && crumb[0][1] === '#home' && crumb[1][1] === '#home/all/dl', crumb);
const PHONE = WIDTH <= 768;
const teHome = await page.evaluate(() => { const a = document.querySelector('#sec-attention .te-home'); return a && getComputedStyle(a).display !== 'none'; });
ok(PHONE ? 'phones: Home link shown at the end of a topic, crumbs hidden' : 'desktop: end-of-topic Home link hidden, crumbs shown',
  PHONE ? teHome && !(await page.$eval('#tb-crumb', e => e.offsetWidth)) : !teHome && (await page.$eval('#tb-crumb', e => e.offsetWidth)) > 0, teHome);
if (PHONE) await page.$eval('#tb-crumb a.tb-grp', a => a.click()); else await page.click('#tb-crumb a.tb-grp');
await page.waitForSelector('#sec-home.active');
await wait(700);
let s = await state();
ok('crumb group -> All topics filtered (#home/all/dl), tab focused', s.tab === 'all' && s.groups === 'dl' && s.hash === '#home/all/dl' && s.focus === 'tab-all', s);
const h0 = s.histLen;
// tab clicks
await clickTab('#tab-map'); await wait(250); s = await state();
ok('click Map: map tab + URL replaced (no new entry), underline placed', s.tab === 'map' && s.panels === 'map' && s.hash === '#home/map' && s.histLen === h0 && s.ink === 'slide', s);
await clickTab('#tab-all'); await wait(250); s = await state();
ok('click All topics again keeps the last group', s.tab === 'all' && s.hash === '#home/all/dl' && s.groups === 'dl', s);
await page.click('.hf-chip[data-filter="all"]'); await wait(250); s = await state();
ok('chip All: index of every group', s.hash === '#home/all' && s.groups.split(',').length === 12, s);
// keys
await page.focus('#tab-all');
await page.keyboard.press('ArrowRight'); await wait(200); s = await state();
ok('ArrowRight -> Progress, focus follows', s.tab === 'progress' && s.focus === 'tab-progress' && s.hash === '#home/progress' && s.page === 'sec-home', s);
await page.keyboard.press('ArrowRight'); await wait(200); s = await state();
ok('ArrowRight wraps -> Paths (#home)', s.tab === 'paths' && s.hash === '#home', s);
await page.keyboard.press('End'); await wait(200); s = await state();
ok('End -> Progress', s.tab === 'progress', s);
await page.keyboard.press('Home'); await wait(200); s = await state();
ok('Home -> Paths', s.tab === 'paths', s);
await page.keyboard.press('ArrowLeft'); await wait(200); s = await state();
ok('ArrowLeft wraps -> Progress; still on home', s.tab === 'progress' && s.page === 'sec-home' && s.histLen === h0, s);
// Tab moves into the panel (roving tabindex: one stop on the strip)
await page.keyboard.press('Tab'); await wait(100);
const tabbed = await page.evaluate(() => document.activeElement?.id);
ok('Tab from the strip goes to the panel', tabbed === 'panel-progress', tabbed);
// Back / Forward
await page.goBack(); await wait(600); s = await state();
ok('Back from home (tabs replaced) returns to the topic', s.page === 'sec-attention' && s.hash === '#attention', s);
await page.goForward(); await wait(700); s = await state();
ok('Forward returns to home on the last tab', s.page === 'sec-home' && s.tab === 'progress' && s.hash === '#home/progress', s);
// open a topic from All topics/trees, then Back lands on the filtered tab
await page.evaluate(() => { location.hash = '#home/all/trees'; }); await wait(700); s = await state();
ok('typed #home/all/trees selects it', s.tab === 'all' && s.groups === 'trees', s);
await page.click('#hg-trees a.ht[data-topic-id="rf"]'); await page.waitForSelector('#sec-rf.active'); await wait(400);
await page.goBack(); await wait(700); s = await state();
ok('Back from a topic opened in All topics/trees returns to it', s.page === 'sec-home' && s.tab === 'all' && s.groups === 'trees' && s.hash === '#home/all/trees', s);
// reload on #home/all/trees
await page.reload({ waitUntil: 'networkidle2' }); await page.waitForSelector('#sec-home.active'); await wait(700); s = await state();
ok('reload on #home/all/trees keeps tab and filter', s.tab === 'all' && s.groups === 'trees' && s.hash === '#home/all/trees', s);
// fresh load of a path route scrolls to the card
await page.goto(BASE + '#home/paths/production', { waitUntil: 'networkidle2' }); await page.reload({ waitUntil: 'networkidle2' }); await wait(900);
s = await state();
ok('#home/paths/production on reload: Paths tab', s.tab === 'paths' && s.hash === '#home/paths/production', s);
// tile link inside home -> path card on screen, URL replaced  (desktop only: the Reading paths tile is hidden on phones, critique v2 H2)
if (!PHONE) {
await page.goto(BASE + '#home', { waitUntil: 'networkidle2' }); await page.reload({ waitUntil: 'networkidle2' }); await wait(1500);
await page.evaluate(() => window.scrollTo(0, 0)); await wait(300);
const h1 = (await state()).histLen;
await page.click('.tpath[data-path="production"]'); await wait(1200); s = await state();
const card = await page.evaluate(() => { const r = document.querySelector('#path-production').getBoundingClientRect(); return { top: Math.round(r.top), focus: document.activeElement?.id }; });
ok('Reading paths tile -> Paths at that path, on screen, focused, URL replaced',
  s.hash === '#home/paths/production' && s.histLen === h1 && card.top >= 0 && card.top < 300 && card.focus === 'path-production-h', { s, card });
}
// unknown tab
await page.evaluate(() => { location.hash = '#home/nope'; }); await wait(600); s = await state();
ok('unknown tab -> Paths, URL fixed to #home', s.tab === 'paths' && s.hash === '#home', s);
// Paths panel (wave 4 HB): Follow toggle, 5-stop window, Show all, link opens fully
await page.evaluate(() => { localStorage.removeItem('ml-guide-path'); localStorage.setItem('ml-guide-progress-v2', JSON.stringify({ biasvar: 1, crossval: 1, metrics: 1 })); window.updateProgressUI(); });
await wait(200);
const win = await page.evaluate(() => {
  const c = document.querySelector('#path-interview'); const vis = el => el.getClientRects().length > 0;
  return { open: c.classList.contains('hpath-open'), shown: [...c.querySelectorAll('.hpath-item')].filter(vis).map(a => a.dataset.topicId).join(),
    next: c.querySelector('.hpi-next')?.dataset.topicId, label: c.querySelector('.hpath-toggle-l')?.textContent };
});
ok(PHONE ? 'phones: a path card folds to its header' : 'path card shows 5 stops from the last read (metrics, confusion, linlog, reg, dtree), Show all 25',
  PHONE ? win.shown === '' : win.shown === 'metrics,confusion,linlog,reg,dtree' && win.next === 'confusion' && win.label === 'Show all 25', win);
await page.$eval('#path-interview .hpath-toggle', b => b.click()); await wait(200);
const all = await page.evaluate(() => { const c = document.querySelector('#path-interview'); return { n: [...c.querySelectorAll('.hpath-item')].filter(a => a.getClientRects().length).length, exp: c.querySelector('.hpath-toggle').getAttribute('aria-expanded'), label: c.querySelector('.hpath-toggle-l').textContent }; });
ok('Show all opens every stop', all.n === 25 && all.exp === 'true' && all.label === 'Show less', all);
await page.$eval('#path-interview .hpath-toggle', b => b.click()); await wait(100);
await page.focus('#path-classical .hpath-follow'); await page.keyboard.press('Enter'); await wait(200);
const fol = await page.evaluate(() => ({ stored: localStorage.getItem('ml-guide-path'), active: [...document.querySelectorAll('.hpath-active')].map(c => c.dataset.path).join(),
  text: document.querySelector('#path-classical .hpath-follow').textContent.replace(/\s+/g, ' ').trim(), focus: document.activeElement?.className,
  other: document.querySelector('#path-interview .hpath-follow').textContent.replace(/\s+/g, ' ').trim(), live: document.querySelector('#live-status')?.textContent }));
ok('Follow this path: stores the path, marks the card, says Following, keeps focus, announces',
  fol.stored === 'classical' && fol.active === 'classical' && /^Following/.test(fol.text) && fol.focus === 'hpath-follow' && /^Follow this path/.test(fol.other) && /Following Classical/.test(fol.live || ''), fol);
await page.keyboard.press('Enter'); await wait(200);
const unf = await page.evaluate(() => ({ stored: localStorage.getItem('ml-guide-path'), active: document.querySelectorAll('.hpath-active').length, text: document.querySelector('#path-classical .hpath-follow').textContent.trim() }));
ok('Following again stops following', unf.stored === null && unf.active === 0 && /^Follow this path/.test(unf.text), unf);
await page.goto(BASE + '#home/paths/deep', { waitUntil: 'networkidle2' }); await page.reload({ waitUntil: 'networkidle2' }); await wait(900);
const dl = await page.evaluate(() => { const c = document.querySelector('#path-deep'); const items = [...c.querySelectorAll('.hpath-item')]; return { open: c.classList.contains('hpath-open'), n: items.filter(a => a.getClientRects().length).length, all: items.length }; });
ok('#home/paths/deep opens that card fully', dl.open && dl.all > 5 && dl.n === dl.all, dl);
// Reset
await page.evaluate(() => { localStorage.setItem('ml-guide-progress-v2', JSON.stringify({ linalg: 1, prob: 1, stats: 1 })); window.updateProgressUI(); });
// the previous step scrolled to a path card, which leaves the strip under the sticky top bar
await page.$eval('#tab-progress', t => t.scrollIntoView({ block: 'center' })); await wait(200);
await clickTab('#tab-progress'); await wait(200);
const before = await page.$eval('#home-progress-count', e => e.textContent);
await page.click('#panel-progress [data-act="reset"]'); await wait(200);
const armed = await page.evaluate(() => ({ label: document.querySelector('#panel-progress [data-act="reset"]').textContent, cancel: !!document.querySelector('#panel-progress [data-act="reset-cancel"]'), stored: localStorage.getItem('ml-guide-progress-v2'), focus: document.activeElement?.dataset?.act }));
ok('Reset, first press: armed in place (no dialog), Cancel shown, nothing cleared', /clear 3 read marks/i.test(armed.label) && armed.cancel && JSON.parse(armed.stored).stats === 1, armed);
await page.click('#panel-progress [data-act="reset"]'); await wait(300);
const after = await page.evaluate(() => ({ count: document.querySelector('#home-progress-count').textContent, live: document.querySelector('#live-status')?.textContent, stored: localStorage.getItem('ml-guide-progress-v2'), sum: document.querySelector('#home-prog-sum').textContent, cancel: !!document.querySelector('#panel-progress [data-act="reset-cancel"]') }));
ok('Reset, second press: clears progress, repaints and announces', before.startsWith('3 of') && after.count.startsWith('0 of') && after.stored === '{}' && /cleared/i.test(after.live || '') && !after.cancel, { before, after });
// logo / h from a topic -> #home
await page.goto(BASE + '#linalg', { waitUntil: 'networkidle2' }); await page.waitForSelector('#sec-linalg.active'); await wait(300);
await page.click(PHONE ? '#sec-linalg .te-home' : '#tb-crumb a.tb-home'); await page.waitForSelector('#sec-home.active'); await wait(400); s = await state();
ok((PHONE ? 'end-of-topic Home' : 'crumb ML Atlas') + ' -> #home (Paths) at the top', s.hash === '#home' && s.tab === 'paths' && s.scrollY === 0, s);
// H8: a deep link / reload / bad URL to a tab does not scroll the header away; in-page links scroll only to an off-screen strip
const stripTop = () => page.evaluate(() => Math.round(document.querySelector('#sec-home .tabstrip').getBoundingClientRect().top));
for (const hash of ['#home/map', '#home/nope']) {
  await page.goto(BASE + hash, { waitUntil: 'networkidle2' }); await page.reload({ waitUntil: 'networkidle2' }); await wait(900);
  await page.goto('about:blank'); await page.goto(BASE + hash, { waitUntil: 'networkidle2' }); await wait(900); s = await state();
  ok(`fresh load of ${hash} stays at the top (no scroll)`, s.scrollY === 0 && s.hash === (hash === '#home/nope' ? '#home' : hash), s);
}
await page.evaluate(() => window.scrollTo(0, 0)); await wait(200);
await page.$eval('.tile-more[href="#home/progress"]', a => a.click()); await wait(900); s = await state();
const st = await stripTop();
ok(PHONE ? 'tile "By group": off-screen strip is brought on screen' : 'tile "By group": strip already on screen, no scroll',
  s.tab === 'progress' && (PHONE ? st >= 56 && st <= 900 - 140 : s.scrollY === 0), { s, st });
// H9: a panel's choreography plays once per visit, then a quick 160 ms rise
const motion = () => page.evaluate(() => {
  const pn = document.querySelector('#sec-home .tab-panel:not([hidden])');
  const as = document.getAnimations().filter(a => pn.contains(a.effect?.target) && a.playState === 'running'
    && a.animationName !== 'hpi-halo');   // the next stop's halo is decoration, not the entrance
  return { tab: pn.dataset.tab, cls: pn.className, n: as.length, end: Math.round(Math.max(0, ...as.map(a => a.effect.getComputedTiming().endTime))),
    tmap: document.querySelector('#topic-map-mount').classList.contains('tmap-anim') };
});
await page.goto(BASE + '#linalg', { waitUntil: 'networkidle2' }); await page.waitForSelector('#sec-linalg.active'); await wait(300);
await page.evaluate(() => window.nav('home/map')); await page.waitForSelector('#sec-home.active'); await wait(2600);
await clickTab('#tab-progress'); await wait(20); const m1 = await motion();
await wait(1500);
await clickTab('#tab-map'); await wait(20); const m2 = await motion();
await clickTab('#tab-progress'); await wait(20); const m3 = await motion();
ok('first switch to a panel in a visit plays its entrance', m1.tab === 'progress' && m1.cls.split(" ").includes("tab-in") && m1.end > 300, m1);
ok('arrived on Map: back to it is quick, no fill replay', m2.tab === 'map' && /tab-in-quick/.test(m2.cls) && !m2.tmap && m2.end <= 250, m2);
ok('second switch to a panel in a visit is quick (<= 250 ms)', m3.tab === 'progress' && /tab-in-quick/.test(m3.cls) && !m3.cls.split(" ").includes("tab-in") && m3.end <= 250, m3);
await clickTab('#tab-paths'); await wait(20); const m4 = await motion();
ok('Paths first time in this visit: entrance, settled within 0.9 s', m4.tab === 'paths' && m4.cls.split(" ").includes("tab-in") && m4.end <= 900, m4);
await page.goto(BASE + '#linalg', { waitUntil: 'networkidle2' }); await page.waitForSelector('#sec-linalg.active'); await wait(300);
await page.evaluate(() => window.nav('home')); await page.waitForSelector('#sec-home.active'); await wait(1600);
await clickTab('#tab-progress'); await wait(20); const m5 = await motion();
ok('a new visit plays each panel\'s entrance again', m5.cls.split(" ").includes("tab-in") && m5.end > 300, m5);
ok('no page errors', errs.length === 0, errs);

for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.ok ? '' : '   got: ' + JSON.stringify(r.got)}`);
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} interaction checks passed @${WIDTH}`);
await browser.close(); server.close();
process.exit(failed ? 1 : 0);
