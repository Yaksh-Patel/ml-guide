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
const { GROUPS, TOPICS, TOTAL, PATHS, BY_ID } = await import(path.join(ROOT, 'assets/js/topics.js'));
globalThis.window = window;
globalThis.document = window.document;
globalThis.localStorage = window.localStorage;
globalThis.location = window.location;
globalThis.history = window.history;
globalThis.IntersectionObserver = class { observe(){} disconnect(){} unobserve(){} };
globalThis.requestIdleCallback = undefined;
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
// Reset: confirmed, progress cleared, announced
window.localStorage.setItem('ml-guide-progress-v2', JSON.stringify({ linalg: 1, prob: 1 }));
window.updateProgressUI();
const beforeReset = d.querySelector('#home-progress-count')?.textContent;
globalThis.confirm = () => true;
d.querySelector('#sec-home [data-act="reset"]').click();
globalThis.confirm = () => false;
await new Promise(res => setTimeout(res, 80));
home.reset = { before: beforeReset, after: d.querySelector('#home-progress-count')?.textContent,
  stored: window.localStorage.getItem('ml-guide-progress-v2'), said: d.querySelector('#live-status')?.textContent };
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
console.log('  te-home        :', d.querySelector('#sec-attention .topic-end a.te-home')?.getAttribute('href'));

// snapshot NOW -- navigating away below deactivates this section
const snap = {
  attentionActive: d.querySelector('#sec-attention')?.classList.contains('active'),
  homeInactive:    !d.querySelector('#sec-home')?.classList.contains('active'),
  pagerLinks:      q('#sec-attention .pager-link'),
  tocEntries:      q('#toc a[data-toc]'),
  crumbHome:       crumbHome?.getAttribute('href'),
  crumbGrp:        crumbGrp?.getAttribute('href'),
  teHome:          d.querySelector('#sec-attention .topic-end a.te-home')?.getAttribute('href'),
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
check('Reset clears progress and announces it',
  /^2 of/.test(home.reset.before || '') && /^0 of/.test(home.reset.after || '') && home.reset.stored === '{}' && /cleared/i.test(home.reset.said || ''), home.reset);
check('breadcrumb: ML Atlas -> #home, group -> #home/all/<group>; Home link at the end',
  snap.crumbHome === '#home' && snap.crumbGrp === '#home/all/' + BY_ID.attention.group && snap.teHome === '#home', [snap.crumbHome, snap.crumbGrp, snap.teHome]);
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
