import { JSDOM, VirtualConsole } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.argv[2];
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push('jsdomError: ' + (e.message || e)));
vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));

const dom = new JSDOM(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), {
  runScripts: 'dangerously',
  url: 'http://localhost/ml-guide/',
  virtualConsole: vc,
  pretendToBeVisual: true,
});
const { window } = dom;

// serve local files for fetch(); block anything remote (fonts/CDNs)
window.fetch = async (url) => {
  const u = String(url);
  if (/^https?:/.test(u)) return { ok: false, status: 0, text: async () => '' };
  const p = path.join(ROOT, u.replace(/^\.?\//, '').split('?')[0]);
  if (!fs.existsSync(p)) return { ok: false, status: 404, text: async () => '' };
  return { ok: true, status: 200, text: async () => fs.readFileSync(p, 'utf8') };
};
window.requestIdleCallback = undefined;   // don't kick off the all-topics index

// hand-run the module graph: jsdom does not execute type="module"
const { GROUPS, TOPICS, TOTAL, PATHS, BY_ID, ORDER } = await import(path.join(ROOT, 'assets/js/topics.js'));
globalThis.window = window;
globalThis.document = window.document;
globalThis.localStorage = window.localStorage;
globalThis.location = window.location;
globalThis.history = window.history;
globalThis.IntersectionObserver = class { observe(){} disconnect(){} unobserve(){} };
globalThis.requestIdleCallback = undefined;
// jsdom has no requestAnimationFrame unless pretendToBeVisual; without it enhance()
// threw before the topic frame ran, so the frame was never exercised here
globalThis.requestAnimationFrame = window.requestAnimationFrame = cb => setTimeout(() => cb(Date.now()), 16);
globalThis.cancelAnimationFrame = window.cancelAnimationFrame = id => clearTimeout(id);
globalThis.confirm = () => false;
const mm = (q) => ({ matches: false, media: q, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){} });
window.matchMedia = window.matchMedia || mm;
globalThis.matchMedia = mm;
globalThis.fetch = window.fetch;
// jsdom implements neither of these
window.Element.prototype.scrollIntoView = function () {};
window.scrollTo = () => {};

await import(path.join(ROOT, 'assets/js/app.js'));
await new Promise(r => setTimeout(r, 700));

const d = window.document;
const q = s => d.querySelectorAll(s).length;
const txt = s => (d.querySelector(s)?.textContent || '').trim();

console.log('manifest      :', TOTAL, 'topics /', GROUPS.length, 'groups');
console.log('sidebar groups:', q('.sb-grp'));
console.log('sidebar items :', q('.sb-item'), '(expect', TOTAL + ')');
console.log('home cards    :', q('.ht'), '(expect', TOTAL + ')');
console.log('topic-map     :', q('.tmap-node'), 'nodes /', q('.tmap-row'), 'rows');
console.log('home rendered :', q('#sec-home') ? 'yes' : 'NO');
console.log('home active   :', d.querySelector('#sec-home')?.classList.contains('active') ? 'yes' : 'NO');
console.log('topbar title  :', JSON.stringify(txt('#tb-title')));
console.log('progress label:', JSON.stringify(txt('#progress-label')));
console.log('grp counts    :', [...d.querySelectorAll('.grp-count')].map(e => e.textContent).join(' '));
console.log('globals       :', ['nav','runCode','resetCode','resetProgress','updateProgressUI']
  .map(k => typeof window[k] === 'function' ? k : k + '=MISSING').join(' '));

// ---- home: tiles, paths, tabs and their URL state (PLAN-v2 *Home page*) ----
const sel = () => d.querySelector('#sec-home [role="tab"][aria-selected="true"]')?.dataset.tab;
const shown = () => [...d.querySelectorAll('#sec-home .tab-panel')].filter(p => !p.hidden).map(p => p.dataset.tab).join(',');
const visGroups = () => [...d.querySelectorAll('#home-grid-mount .home-grp')].filter(g => !g.hidden).map(g => g.dataset.group);
const pressed = () => [...d.querySelectorAll('#home-filter .hf-chip[aria-pressed="true"]')].map(c => c.dataset.filter).join(',');
const home = { default: { tab: sel(), panels: shown(), hash: window.location.hash } };
const pathCards = [...d.querySelectorAll('#home-paths-mount .hpath')].map(c => ({
  id: c.dataset.path, items: [...c.querySelectorAll('.hpath-item')].map(a => a.dataset.topicId) }));
const route = async r => { await window.nav(r); await new Promise(res => setTimeout(res, 120));
  return { tab: sel(), panels: shown(), hash: window.location.hash, groups: visGroups(), pressed: pressed(),
           index: d.querySelector('#home-grid-mount')?.classList.contains('hg-index'),
           active: d.querySelector('#sec-home')?.classList.contains('active') }; };
home.map = await route('home/map');
home.allTrees = await route('home/all/trees');
home.all = await route('home/all');
home.progress = await route('home/progress');
home.path = await route('home/paths/stats');
home.bogus = await route('home/bogus');
home.badGroup = await route('home/all/nope');
// arrow keys on the tab strip: automatic activation, URL replaced, no topic paging
await route('home');
const tabKey = key => {
  const t = d.querySelector('#sec-home [role="tab"][aria-selected="true"]');
  t.dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  return { tab: sel(), hash: window.location.hash, focus: d.activeElement?.dataset?.tab, home: d.querySelector('#sec-home')?.classList.contains('active') };
};
const histLen = window.history.length;
home.keys = { right: tabKey('ArrowRight'), end: tabKey('End'), wrap: tabKey('ArrowRight'), left: tabKey('ArrowLeft'), first: tabKey('Home') };
await new Promise(res => setTimeout(res, 120));
home.keys.stillHome = d.querySelector('#sec-home')?.classList.contains('active');
home.keys.noPush = window.history.length === histLen;
// a filter chip switches the group in place
d.querySelector('#sec-home [role="tab"][data-tab="all"]').click();
d.querySelector('#home-filter .hf-chip[data-filter="nn"]').click();
home.chip = { tab: sel(), hash: window.location.hash, groups: visGroups(), pressed: pressed() };
// the home top bar names the open tab and drops the counts (H15); a chip updates it
// (through a MutationObserver: its callback is a microtask, so let it run)
await new Promise(res => setTimeout(res, 0));
home.bar = { title: txt('#tb-title'), crumb: txt('#tb-crumb'), time: txt('#tb-time') };
// the sidebar percentage is the read share (H3: it was stuck at 0%)
const pctOf = () => ({ pct: txt('#home-pct'), label: txt('#progress-label') });
window.localStorage.setItem('ml-guide-progress-v2', JSON.stringify(Object.fromEntries(ORDER.slice(0, 13).map(id => [id, 1]))));
window.updateProgressUI();
home.pct13 = pctOf();
// Reset (H19): two steps on the page, no system dialog. The first press arms
// it (nothing cleared, a Cancel appears), Cancel disarms, press twice clears.
window.localStorage.setItem('ml-guide-progress-v2', JSON.stringify({ linalg: 1, prob: 1 }));
window.updateProgressUI();
const beforeReset = d.querySelector('#home-progress-count')?.textContent;
const resetBtn = () => d.querySelector('#sec-home [data-act="reset"]');
const cancelBtn = () => d.querySelector('#sec-home [data-act="reset-cancel"]');
globalThis.confirm = () => { throw new Error('confirm() called'); };
resetBtn().click();
home.resetArmed = { label: resetBtn().textContent, cancel: !!cancelBtn(), stored: window.localStorage.getItem('ml-guide-progress-v2') };
cancelBtn().click();
home.resetCancel = { label: resetBtn().textContent, cancel: !!cancelBtn(), stored: window.localStorage.getItem('ml-guide-progress-v2') };
resetBtn().click(); resetBtn().click();
globalThis.confirm = () => false;
await new Promise(res => setTimeout(res, 80));
home.reset = { before: beforeReset, after: d.querySelector('#home-progress-count')?.textContent,
  stored: window.localStorage.getItem('ml-guide-progress-v2'), said: d.querySelector('#live-status')?.textContent,
  label: resetBtn().textContent, cancel: !!cancelBtn(), pct: pctOf() };
await route('home/map');
home.barMap = { title: txt('#tb-title'), crumb: txt('#tb-crumb'), time: txt('#tb-time') };
await route('home');
console.log('home tabs     :', JSON.stringify(home));

// navigate to a real topic
await window.nav('attention');
await new Promise(r => setTimeout(r, 500));
console.log('\nafter nav("attention"):');
console.log('  section loaded :', d.querySelector('#sec-attention') ? 'yes' : 'NO');
console.log('  is active      :', d.querySelector('#sec-attention')?.classList.contains('active') ? 'yes' : 'NO');
console.log('  home inactive  :', !d.querySelector('#sec-home')?.classList.contains('active') ? 'yes' : 'NO');
console.log('  topbar         :', JSON.stringify(txt('#tb-title')), '/', JSON.stringify(txt('#tb-crumb')));
console.log('  sidebar active :', txt('.sb-item.active'));
console.log('  pager links    :', q('#sec-attention .pager-link'), JSON.stringify([...d.querySelectorAll('#sec-attention .pager-name')].map(e=>e.textContent)));
console.log('  toc entries    :', q('#toc a[data-toc]'));
console.log('  read btn       :', txt('#tb-read-btn'), '/ hidden =', d.querySelector('#tb-read-btn')?.hidden);
console.log('  hash           :', window.location.hash);
const crumbHome = d.querySelector('#tb-crumb a.tb-home');
const crumbGrp = d.querySelector('#tb-crumb a.tb-grp');
console.log('  breadcrumb     :', crumbHome?.getAttribute('href'), '/', crumbGrp?.getAttribute('href'), JSON.stringify(crumbGrp?.textContent));
const homeRow = [...d.querySelectorAll('#sec-attention .pager .pager-home a.te-home')].map(a => a.getAttribute('href'));
console.log('  pager Home row :', homeRow.join(' '));
const tocLast = [...d.querySelectorAll('#toc a[data-toc]')].pop();
const ddLast = [...d.querySelectorAll('#toc-dd a[data-toc]')].pop();

// snapshot NOW -- navigating away below deactivates this section
const snap = {
  attentionActive: d.querySelector('#sec-attention')?.classList.contains('active'),
  homeInactive:    !d.querySelector('#sec-home')?.classList.contains('active'),
  pagerLinks:      q('#sec-attention .pager-link'),
  tocEntries:      q('#toc a[data-toc]'),
  crumbHome:       crumbHome?.getAttribute('href'),
  crumbGrp:        crumbGrp?.getAttribute('href'),
  homeRow,
  tocRel:          { rail: tocLast?.textContent.trim(), railCls: tocLast?.className, dd: ddLast?.textContent.trim(),
                     target: tocLast && d.getElementById(tocLast.dataset.toc)?.matches('#sec-attention > aside.related') },
};

// the breadcrumb's group opens All topics filtered to it (a pushed navigation)
crumbGrp?.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
await new Promise(r => setTimeout(r, 300));
snap.crumbClick = { home: d.querySelector('#sec-home')?.classList.contains('active'), tab: sel(),
  hash: window.location.hash, groups: visGroups() };
console.log('  crumb click    :', JSON.stringify(snap.crumbClick));

// the previously-unreachable topic
await window.nav('bipartite');
await new Promise(r => setTimeout(r, 400));
console.log('\nafter nav("bipartite"):  loaded =', d.querySelector('#sec-bipartite') ? 'yes' : 'NO',
            '| title =', JSON.stringify(txt('#tb-title')));

console.log('\nerrors:', errors.length ? errors : 'none');

// ---- assertions: this is what makes the smoke test a gate, not a report ----
const checks = [];
const check = (name, cond, got) => checks.push({ name, ok: !!cond, got });

check('sidebar items === manifest total', q('.sb-item') === TOTAL, q('.sb-item'));
check('home cards === manifest total',    q('.ht')      === TOTAL, q('.ht'));
check('topic-map nodes === manifest total', q('.tmap-node') === TOTAL, q('.tmap-node'));
check('sidebar groups === manifest groups', q('.sb-grp') === GROUPS.length, q('.sb-grp'));
check('home section rendered', d.querySelector('#sec-home'));
check('app globals present',
  ['nav','runCode','resetCode','resetProgress','updateProgressUI']
    .every(k => typeof window[k] === 'function'));
check('nav("attention") loaded + active', snap.attentionActive, snap.attentionActive);
check('home deactivated after nav', snap.homeInactive, snap.homeInactive);
check('pager rendered', snap.pagerLinks === 2, snap.pagerLinks);
check('toc populated', snap.tocEntries > 0, snap.tocEntries);
check('nav("bipartite") loaded', d.querySelector('#sec-bipartite'));
check('no console/jsdom errors', errors.length === 0, errors.length);

// home (chunk 10): paths, tiles, tabs, URL state, breadcrumb
const badPathIds = PATHS.flatMap(p => p.topics.filter(id => !BY_ID[id]).map(id => `${p.id}:${id}`));
check('every PATHS id resolves in BY_ID', badPathIds.length === 0, badPathIds);
check('Paths panel: one card per path, its topics in order',
  pathCards.length === PATHS.length && PATHS.every((p, i) => pathCards[i]?.id === p.id && pathCards[i].items.join() === p.topics.join()),
  pathCards.map(c => `${c.id}:${c.items.length}`));
check('tiles: a row per path, a bar per group', q('.tpath') === PATHS.length && q('.tpb') === GROUPS.length, [q('.tpath'), q('.tpb')]);
check('All topics: a chip per group plus All; Progress: a row per group',
  q('#home-filter .hf-chip') === GROUPS.length + 1 && q('.hprog-row') === GROUPS.length, [q('#home-filter .hf-chip'), q('.hprog-row')]);
check('#home selects Paths, one panel shown', home.default.tab === 'paths' && home.default.panels === 'paths', home.default);
check('#home/map selects Map', home.map.tab === 'map' && home.map.panels === 'map' && home.map.hash === '#home/map', home.map);
check('#home/all/trees: All topics, trees only, chip pressed',
  home.allTrees.tab === 'all' && home.allTrees.groups.join() === 'trees' && home.allTrees.pressed === 'trees' && !home.allTrees.index && home.allTrees.hash === '#home/all/trees', home.allTrees);
check('#home/all: every group as the index', home.all.tab === 'all' && home.all.groups.length === GROUPS.length && home.all.index && home.all.pressed === 'all', home.all);
check('#home/progress selects Progress', home.progress.tab === 'progress' && home.progress.panels === 'progress', home.progress);
check('#home/paths/<id> selects Paths, keeps the path in the URL', home.path.tab === 'paths' && home.path.hash === '#home/paths/stats', home.path);
check('unknown tab falls back to Paths and fixes the URL', home.bogus.tab === 'paths' && home.bogus.hash === '#home' && home.bogus.active, home.bogus);
check('unknown group falls back to the index', home.badGroup.tab === 'all' && home.badGroup.index && home.badGroup.hash === '#home/all', home.badGroup);
check('tab strip keys: → End → (wraps) ← Home, focus follows, URL replaced',
  home.keys.right.tab === 'map' && home.keys.end.tab === 'progress' && home.keys.wrap.tab === 'paths' && home.keys.left.tab === 'progress'
  && home.keys.first.tab === 'paths' && home.keys.right.hash === '#home/map' && home.keys.end.focus === 'progress'
  && home.keys.stillHome && home.keys.noPush, home.keys);
check('filter chip switches the group in place', home.chip.tab === 'all' && home.chip.groups.join() === 'nn' && home.chip.hash === '#home/all/nn', home.chip);
check('sidebar % === the read share (13 read)',
  home.pct13.pct === Math.round(13 / TOTAL * 100) + '%' && home.pct13.label === `13 / ${TOTAL} read`, home.pct13);
check('Reset: first press arms (nothing cleared, Cancel shown), Cancel disarms',
  /clear 2 read marks/i.test(home.resetArmed.label) && home.resetArmed.cancel && JSON.parse(home.resetArmed.stored).prob
  && /reset progress/i.test(home.resetCancel.label) && !home.resetCancel.cancel && JSON.parse(home.resetCancel.stored).prob,
  [home.resetArmed, home.resetCancel]);
check('Reset: second press clears progress, announces it, disarms; sidebar 0%',
  /^2 of/.test(home.reset.before || '') && /^0 of/.test(home.reset.after || '') && home.reset.stored === '{}' && /cleared/i.test(home.reset.said || '')
  && /reset progress/i.test(home.reset.label) && !home.reset.cancel && home.reset.pct.pct === '0%', home.reset);
check('home top bar: "Home › <tab>", no counts, follows a chip and a route',
  home.bar.crumb === 'Home' && home.bar.title === 'All topics · Neural Network Foundations' && home.bar.time === ''
  && home.barMap.title === 'Map' && home.barMap.time === '', [home.bar, home.barMap]);
check('breadcrumb: ML Atlas -> #home, group -> #home/all/<group>; pager ends in Home + All topics in the group',
  snap.crumbHome === '#home' && snap.crumbGrp === '#home/all/' + BY_ID.attention.group
  && snap.homeRow.join() === '#home,#home/all/' + BY_ID.attention.group, [snap.crumbHome, snap.crumbGrp, snap.homeRow]);
check('On this page ends with Related (rail and menu), pointing at aside.related',
  snap.tocRel.rail === 'Related' && snap.tocRel.dd === 'Related' && /toc-rel/.test(snap.tocRel.railCls || '') && snap.tocRel.target, snap.tocRel);
check('breadcrumb group opens All topics filtered to it',
  snap.crumbClick.home && snap.crumbClick.tab === 'all' && snap.crumbClick.groups.join() === BY_ID.attention.group
  && snap.crumbClick.hash === '#home/all/' + BY_ID.attention.group, snap.crumbClick);

// every topic in the manifest must have a file whose section id matches it --
// the invariant the router depends on, checked for all of them, not just two
const manifestProblems = [];
for (const t of TOPICS) {
  const f = path.join(ROOT, t.file);
  if (!fs.existsSync(f)) { manifestProblems.push(`${t.id}: missing ${t.file}`); continue; }
  const src = fs.readFileSync(f, 'utf8');
  if (!new RegExp(`id="sec-${t.id}"`).test(src))
    manifestProblems.push(`${t.id}: ${t.file} has no id="sec-${t.id}"`);
}
check('every manifest topic resolves to a matching section id',
      manifestProblems.length === 0, manifestProblems.slice(0, 5));

// ---- topic page frame (frame.js) and folded derivations (deep.js) ----
// Static: every topic file carries In 30 seconds, Check yourself and Related in
// their places; maps carry Related only; folds sit inside a top-level card.
const frameProblems = [], foldProblems = [];
for (const t of TOPICS) {
  const doc = new window.DOMParser().parseFromString(fs.readFileSync(path.join(ROOT, t.file), 'utf8'), 'text/html');
  const sec = doc.getElementById('sec-' + t.id);
  if (!sec) continue;                       // reported by the manifest check above
  const kids = [...sec.children].filter(el => el.tagName !== 'SCRIPT');
  const rel = sec.querySelector(':scope > aside.related');
  const links = rel ? [...rel.querySelectorAll('a.rel-link')] : [];
  const bad = msg => frameProblems.push(`${t.id}: ${msg}`);
  if (!rel) bad('no aside.related');
  else {
    if (kids[kids.length - 1] !== rel) bad('aside.related is not the last block');
    if (links.length < 3 || links.length > 4) bad(`${links.length} Related links (want 3-4)`);
    for (const a of links) {
      const id = (a.getAttribute('href') || '').slice(1);
      if (!BY_ID[id] || id === t.id) bad(`Related link to "${id}"`);
    }
  }
  if (t.group === 'maps') {
    if (sec.querySelector('.tldr, .card.check')) bad('a map page has a tldr or Check yourself');
  } else {
    const tl = sec.querySelector(':scope > .tldr');
    if (!tl || tl.previousElementSibling !== sec.querySelector(':scope > .sec-desc')) bad('no .tldr right after .sec-desc');
    else if (tl.querySelectorAll('li').length < 3 || tl.querySelectorAll('li').length > 4) bad('tldr wants 3-4 bullets');
    const ck = sec.querySelector(':scope > .card.check');
    const qs = ck ? [...ck.querySelectorAll('.qa > li')] : [];
    if (!ck) bad('no Check yourself card');
    else {
      if (rel && rel.previousElementSibling !== ck) bad('Check yourself is not right before Related');
      if (qs.length < 3 || qs.length > 5) bad(`${qs.length} questions (want 3-5)`);
      if (qs.some(li => !li.querySelector('details.qa-a > summary') || !li.querySelector('.qa-body'))) bad('a question without its reveal');
    }
  }
  if (/see it as a flowchart/i.test(sec.textContent)) bad('a "see it as a flowchart" callout survived (Related carries the map)');
  for (const f of sec.querySelectorAll('details.deep')) {
    if (!f.querySelector(':scope > .deep-body')) foldProblems.push(`${t.id}: fold without .deep-body`);
    if (!f.closest('section > .card')) foldProblems.push(`${t.id}: fold outside a top-level card`);
    if (f.querySelector('.anim-wrap, .code-runner')) foldProblems.push(`${t.id}: figure or runner inside a fold`);
  }
}
check('frame: tldr / Check yourself / Related on every topic, Related only on maps',
      frameProblems.length === 0, frameProblems.slice(0, 5));
check('folds: inside a top-level card, with a body, no figures or runners',
      foldProblems.length === 0, foldProblems.slice(0, 5));

// Dynamic: Read-first chips follow prereqs, Related links get filled, read state repaints.
window.localStorage.removeItem('ml-guide-progress-v2');
await window.nav('explain');
await new Promise(r => setTimeout(r, 400));
{
  const sec = d.getElementById('sec-explain');
  const chips = [...sec.querySelectorAll('.read-first .rf-chip:not(.rf-map)')].map(a => a.getAttribute('href').slice(1));
  check('Read-first chips === prereqs, in order', chips.join() === BY_ID.explain.prereqs.join(), chips);
  const first = BY_ID.explain.prereqs[0];
  window.localStorage.setItem('ml-guide-progress-v2', JSON.stringify({ [first]: Date.now() }));
  window.updateProgressUI();
  check('marking a prereq read ticks its chip',
        sec.querySelector(`.rf-chip[href="#${first}"]`)?.classList.contains('rf-read'), first);
  window.localStorage.removeItem('ml-guide-progress-v2');
  window.updateProgressUI();
  const rl = [...sec.querySelectorAll('a.rel-link')];
  check('Related links filled with a title and a group colour',
        rl.length > 0 && rl.every(a => a.textContent.trim() && a.dataset.group), rl.map(a => a.textContent.trim()));
  const all = sec.querySelector('button.qa-all');
  all?.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
  check('Show all opens every answer',
        !!all && [...sec.querySelectorAll('details.qa-a')].every(x => x.open), !!all);
}
await window.nav('rf');
await new Promise(r => setTimeout(r, 400));
check('a map in Related is marked .rel-map', !!d.querySelector('#sec-rf a.rel-link.rel-map[href="#rfflow"]'));
check('a topic whose Related links a map gets a "See it as a map" chip after its prereq chips',
      (() => { const c = [...d.querySelectorAll('#sec-rf .read-first .rf-chip')]; const m = c[c.length - 1];
               return c.length === BY_ID.rf.prereqs.length + 1 && m?.classList.contains('rf-map') && m.getAttribute('href') === '#rfflow' && m.dataset.group === 'maps'; })());
check('a map page gets no map chip', (await (async () => {
  await window.nav('rfflow'); await new Promise(r => setTimeout(r, 300));
  return !!d.querySelector('#sec-rfflow .read-first') && !d.querySelector('#sec-rfflow .rf-map');
})()));
check('topics with no prereqs get no Read-first row', (await (async () => {
  await window.nav('linalg'); await new Promise(r => setTimeout(r, 300));
  return !d.querySelector('#sec-linalg .read-first');
})()));

// ---- the end-of-topic button follows the active reading path (H1, paths.js) ----
// Pager and j / k keep the book order. Interview sprint: ... confusion, linlog ...
{
  const P = PATHS.find(p => p.id === 'interview');
  const at = P.topics.indexOf('confusion'), pNext = P.topics[at + 1], bookNext = ORDER[ORDER.indexOf('confusion') + 1];
  const endOf = id => { const b = d.querySelector(`#sec-${id} .te-primary`); return { text: (b?.textContent || '').replace(/\s+/g, ' ').trim(), href: b?.getAttribute('href'), act: b?.dataset.act }; };
  window.localStorage.removeItem('ml-guide-progress-v2');
  window.localStorage.removeItem('ml-guide-path');
  await window.nav('confusion'); await new Promise(r => setTimeout(r, 300));
  const off = endOf('confusion');
  window.localStorage.setItem('ml-guide-path', 'interview');
  await window.nav('home'); await new Promise(r => setTimeout(r, 100));
  await window.nav('confusion'); await new Promise(r => setTimeout(r, 300));
  const on = endOf('confusion');
  const pagerNext = d.querySelector('#sec-confusion .pager-link.next')?.getAttribute('href');
  const keyJ = async () => { d.body.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'j', bubbles: true, cancelable: true })); await new Promise(r => setTimeout(r, 300)); return window.location.hash; };
  const jTo = await keyJ();
  await window.nav('confusion'); await new Promise(r => setTimeout(r, 300));
  d.querySelector('#sec-confusion .te-primary[data-act="read-next"]')?.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
  await new Promise(r => setTimeout(r, 400));
  const clicked = { hash: window.location.hash, read: !!JSON.parse(window.localStorage.getItem('ml-guide-progress-v2') || '{}').confusion };
  const last = P.topics[P.topics.length - 1];
  await window.nav(last); await new Promise(r => setTimeout(r, 300));
  const lastUnread = endOf(last);
  d.querySelector(`#sec-${last} .te-primary[data-act="read-next"]`)?.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
  await new Promise(r => setTimeout(r, 400));
  const lastClicked = window.location.hash;
  await window.nav(last); await new Promise(r => setTimeout(r, 300));
  const lastRead = endOf(last);
  window.localStorage.removeItem('ml-guide-path');
  window.localStorage.removeItem('ml-guide-progress-v2');
  const got = { off, on, pagerNext, jTo, clicked, lastUnread, lastClicked, lastRead };
  check('end-of-topic button: book order off the path',
    off.act === 'read-next' && off.text.includes(BY_ID[bookNext].title) && !/Interview/.test(off.text), got.off);
  check('end-of-topic button follows the active path and names it; pager and j keep book order',
    on.act === 'read-next' && on.text.includes('Next on ' + P.title + ':') && on.text.includes(BY_ID[pNext].title)
    && pagerNext === '#' + bookNext && jTo === '#' + bookNext && clicked.hash === '#' + pNext && clicked.read, got);
  check("at the path's end the button says so and links the path card",
    /Finish Interview sprint/.test(lastUnread.text) && lastClicked === '#home/paths/' + P.id
    && lastRead.href === '#home/paths/' + P.id && /Interview sprint/.test(lastRead.text), [lastUnread, lastClicked, lastRead]);
}

// ---- the Power Explorer widget in A/B Testing (`abtest`) ----
// Its <script> only runs because app.js re-creates injected scripts; if that
// path ever breaks, the readouts stay empty and this catches it.
await window.nav('abtest');
await new Promise(r => setTimeout(r, 500));
const pw = id => (d.getElementById(id)?.textContent || '').trim();
console.log('\npower explorer:', 'SE', pw('pw-se'), '| line', pw('pw-crit'),
            '| power', pw('pw-power'), '| n80', pw('pw-n80'));

check('power widget svg rendered', !!d.getElementById('pw-svg'));
check('widget script ran (readouts populated)', pw('pw-se') !== '' && pw('pw-power') !== '');
check('widget SE matches the prose table', pw('pw-se') === '0.00456', pw('pw-se'));
check('widget power matches the prose table', pw('pw-power') === '59.2%', pw('pw-power'));
check('widget n-for-80% matches the prose', pw('pw-n80') === '8,159', pw('pw-n80'));
check('curves drawn', (d.getElementById('pw-null')?.getAttribute('d') || '').length > 100);
check('shaded regions drawn',
  (d.getElementById('pw-alt-fill')?.getAttribute('d') || '').length > 100);

{ // more users must raise power; a noisier metric must lower it
  const before = parseFloat(pw('pw-power'));
  const nEl = d.getElementById('pw-n');
  nEl.value = '10000'; nEl.dispatchEvent(new window.Event('input'));
  check('more users raises power', parseFloat(pw('pw-power')) > before,
        before + ' -> ' + pw('pw-power'));
  nEl.value = '5000'; nEl.dispatchEvent(new window.Event('input'));
  const sEl = d.getElementById('pw-s');
  sEl.value = '150'; sEl.dispatchEvent(new window.Event('input'));
  check('noisier metric lowers power', parseFloat(pw('pw-power')) < before,
        before + ' -> ' + pw('pw-power'));
  sEl.value = '100'; sEl.dispatchEvent(new window.Event('input'));
  const aEl = d.getElementById('pw-a');
  aEl.value = '2'; aEl.dispatchEvent(new window.Event('input'));
  check('raising alpha raises power and moves the line, not SE',
        parseFloat(pw('pw-power')) > before && pw('pw-se') === '0.00456',
        pw('pw-power') + ' / SE ' + pw('pw-se'));
}

console.log('\n---- checks ----');
for (const c of checks)
  console.log(`  ${c.ok ? 'PASS' : 'FAIL'}  ${c.name}${c.ok ? '' : '   got: ' + JSON.stringify(c.got)}`);
const failed = checks.filter(c => !c.ok).length;
console.log(`\n${checks.length - failed}/${checks.length} checks passed`);
process.exit(failed ? 1 : 0);
