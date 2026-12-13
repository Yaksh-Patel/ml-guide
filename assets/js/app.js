/* ==========================================================
   app.js — router, generated navigation, search, progress.

   Everything structural is derived from topics.js, so adding a
   topic never means editing markup in more than one place.
   ========================================================== */

import { GROUPS, TOPICS, BY_ID, ORDER, TOTAL, HOME } from './topics.js';
import { renderMath, highlight, looksLikeMath, loadCodeMirror, loadPyodide_, prefetch } from './lazy.js';

const PROGRESS_KEY = 'ml-guide-progress-v2';   // same key as before: progress carries over
const THEME_KEY    = 'ml-guide-theme';
const SIDEBAR_KEY  = 'ml-guide-sb';
const GROUP_KEY    = id => 'ml-grp-' + id;
const LAST_KEY     = 'ml-guide-last';            // last topic opened, for home "Continue reading"

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* Motion (PLAN D7) is an enhancement only: content is visible by default, and
   none of it runs under prefers-reduced-motion or without IntersectionObserver. */
const MOTION = typeof window.matchMedia === 'function'
  && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  && 'IntersectionObserver' in window;

/* A sprite icon (index.html). `id` is a <symbol> id such as a group's `icon`. */
const ico = (id, cls = '') => `<svg class="ico${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#${id}"/></svg>`;

const store = {
  get(k, fallback = null) { try { return localStorage.getItem(k) ?? fallback; } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  json(k, fallback) { try { return JSON.parse(localStorage.getItem(k) || '') ?? fallback; } catch { return fallback; } },
};

/* ═══════════════ PROGRESS ═══════════════ */

const getProgress = () => store.json(PROGRESS_KEY, {}) || {};
const isRead = id => !!getProgress()[id];

function setRead(id, done) {
  const p = getProgress();
  if (done) p[id] = Date.now(); else delete p[id];
  store.set(PROGRESS_KEY, JSON.stringify(p));
  paintProgress();
}

function resetProgress() {
  if (!confirm('Clear reading progress for all topics?')) return;
  store.set(PROGRESS_KEY, '{}');
  paintProgress();
}

function paintProgress() {
  const p = getProgress();
  const done = ORDER.filter(id => p[id]).length;
  const pct = Math.round((done / TOTAL) * 100);

  $$('.sb-item[data-topic-id]').forEach(el => el.classList.toggle('sb-read', !!p[el.dataset.topicId]));
  $$('.ht[data-topic-id]').forEach(el => el.classList.toggle('ht-read', !!p[el.dataset.topicId]));
  $$('.tmap-node[data-topic-id]').forEach(el => el.classList.toggle('tmap-read', !!p[el.dataset.topicId]));

  const bar = $('#progress-bar-fill');   if (bar) bar.style.width = pct + '%';
  const lab = $('#progress-label');      if (lab) lab.textContent = `${done} / ${TOTAL} read`;
  const hp  = $('#home-pct');            if (hp) hp.textContent = pct + '%';
  const hpl = $('.home-pct-label');      if (hpl) hpl.textContent = pct + '%';
  const hpi = $('#home-progress-count'); if (hpi) hpi.textContent = `${done} of ${TOTAL} topics`;
  const arc = $('#home-ring-arc');       // r = 21, so the circumference is 2π·21
  if (arc) {
    arc.style.strokeDashoffset = String(2 * Math.PI * 21 * (1 - done / TOTAL));
    // a zero-length arc with round caps still paints a dot: hide it at 0%
    arc.style.visibility = done ? '' : 'hidden';
  }

  // per-group progress on home: grid headers and map rows
  GROUPS.forEach(g => {
    const n = g.topics.filter(t => p[t.id]).length, of = g.topics.length;
    const hg = $(`.home-grp[data-group="${g.id}"]`);
    if (hg) {
      $('.hg-count', hg).textContent = `${n} / ${of} read`;
      $('.hg-fill', hg).style.width = (n / of * 100) + '%';
    }
    const row = $(`.tmap-row[data-group="${g.id}"] .tmap-count`);
    if (row) row.textContent = `${n}/${of}`;
  });
  paintContinue(p);

  // per-group progress in the sidebar: a mono "4/6" (group colour when complete),
  // plus the same count spelled out for screen readers
  GROUPS.forEach(g => {
    const gl = $(`.sb-gl[data-grp-id="${g.id}"]`);
    if (!gl) return;
    const n = g.topics.filter(t => p[t.id]).length, of = g.topics.length;
    $('.grp-count', gl).textContent = `${n} of ${of} read`;
    $('.grp-num', gl).textContent = `${n}/${of}`;
    gl.classList.toggle('grp-done', n === of);
    gl.title = `${g.label}: ${n} of ${of} read`;
  });

  updateReadButton(current);
}

/* ═══════════════ SIDEBAR (generated) ═══════════════ */

function buildSidebar() {
  const mount = $('#sb-groups');
  if (!mount) return;
  mount.innerHTML = GROUPS.map(g => `
    <div class="sb-grp" data-grp="${g.id}" data-group="${g.id}">
      <button class="sb-gl" data-grp-id="${g.id}" aria-expanded="true">
        ${ico(g.icon, 'grp-icon')}
        <span class="grp-name">${g.label}</span>
        <span class="grp-count sr-only"></span>
        <span class="grp-end" aria-hidden="true"><span class="grp-num"></span><svg class="grp-arrow" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></span>
      </button>
      <div class="sb-items"><div class="sb-items-in">
        ${g.topics.map(t => `
          <a class="sb-item" href="#${t.id}" data-topic-id="${t.id}">
            <span class="n">${t.num}</span>
            <span class="sb-label">${t.short}</span>
            <span class="read-dot" aria-hidden="true"></span>
          </a>`).join('')}
      </div></div>
    </div>`).join('');

  // open the group of the topic in the URL now, not after it loads (no jump)
  paintGroups(BY_ID[location.hash.slice(1)]?.group ?? null);

  mount.addEventListener('click', e => {
    const gl = e.target.closest('.sb-gl');
    if (gl) {
      const grp = gl.closest('.sb-grp');
      const collapsed = grp.classList.toggle('grp-collapsed');
      gl.setAttribute('aria-expanded', String(!collapsed));
      store.set(GROUP_KEY(gl.dataset.grpId), collapsed ? '1' : '0');
      paintFoldBtn();
    }
  });

  // hover prefetch: warm the fragment before the click lands
  mount.addEventListener('pointerover', e => {
    const item = e.target.closest('.sb-item');
    if (item) prefetch(BY_ID[item.dataset.topicId]?.file);
  }, { passive: true });
}

/* Which groups are open. A group the reader toggled by hand keeps that state
   (GROUP_KEY: '1' collapsed, '0' open). Every other group is collapsed unless it
   holds the current topic. The current topic's group is always opened on
   arrival, so the active entry is never hidden; that is not stored. */
function paintGroups(currentGroup) {
  $$('.sb-grp').forEach(grp => {
    const saved = store.get(GROUP_KEY(grp.dataset.grp));
    const isCur = grp.dataset.grp === currentGroup;
    const collapsed = isCur ? false : saved !== null ? saved === '1' : true;
    grp.classList.toggle('grp-collapsed', collapsed);
    grp.classList.toggle('grp-current', isCur);
    $('.sb-gl', grp)?.setAttribute('aria-expanded', String(!collapsed));
  });
  paintFoldBtn();
}

function setAllGroups(collapsed) {
  $$('.sb-grp').forEach(grp => {
    grp.classList.toggle('grp-collapsed', collapsed);
    $('.sb-gl', grp)?.setAttribute('aria-expanded', String(!collapsed));
    store.set(GROUP_KEY(grp.dataset.grp), collapsed ? '1' : '0');
  });
  paintFoldBtn();
}

/* One expand / collapse toggle: expands everything while any group is
   closed, otherwise collapses everything. Icon and label follow. */
const anyGroupClosed = () => $$('.sb-grp').some(g => g.classList.contains('grp-collapsed'));
function paintFoldBtn() {
  const btn = $('#sb-fold-all');
  if (!btn) return;
  const expand = anyGroupClosed();
  const label = expand ? 'Expand all groups' : 'Collapse all groups';
  btn.setAttribute('aria-label', label);
  btn.title = label;
  $('use', btn)?.setAttribute('href', expand ? '#i-expand' : '#i-collapse');
}

/* ═══════════════ HOME (generated from the manifest) ═══════════════ */

/* Hero art: a small feed-forward network whose edges carry signals left to
   right. Plain SVG; style.css §7 animates .hn-sig and .hn-glow and stops
   both under prefers-reduced-motion. Seeded, so it is the same every visit. */
function heroNetwork() {
  const layers = [3, 5, 5, 2], W = 400, H = 300, xs = [44, 152, 260, 360];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const nodes = layers.map((n, li) => Array.from({ length: n }, (_, i) =>
    ({ x: xs[li], y: H / 2 + (i - (n - 1) / 2) * (li === 0 || li === 3 ? 70 : 52) })));
  let edges = '', sigs = '';
  for (let li = 0; li < layers.length - 1; li++) {
    for (const a of nodes[li]) for (const b of nodes[li + 1]) {
      const d = `M${a.x} ${a.y}L${b.x} ${b.y}`;
      edges += `<path class="hn-edge" d="${d}"/>`;
      if (rnd() < .42) {
        const delay = (li * .7 + rnd() * 2.2).toFixed(2);
        sigs += `<path class="hn-sig hn-c${Math.floor(rnd() * 3)}" d="${d}" pathLength="100" style="animation-delay:${delay}s"/>`;
      }
    }
  }
  const dots = nodes.map((col, li) => col.map(n => {
    const r = li === layers.length - 1 ? 10 : 8;
    const delay = (li * .7 + .5 + rnd() * .6).toFixed(2);
    return `<g${li === layers.length - 1 ? ' class="hn-out"' : ''}>
      <circle class="hn-ring" cx="${n.x}" cy="${n.y}" r="${r}"/>
      <circle class="hn-glow" cx="${n.x}" cy="${n.y}" r="${r - 3.5}" style="animation-delay:${delay}s"/></g>`;
  }).join('')).join('');
  return `<svg class="hero-net" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
    <g>${edges}</g><g>${sigs}</g><g>${dots}</g></svg>`;
}

function buildHome() {
  const art = $('#home-hero-art');
  if (art && !art.dataset.built) { art.dataset.built = '1'; art.innerHTML = heroNetwork(); }

  const grid = $('#home-grid-mount');
  if (grid && !grid.dataset.built) {
    grid.dataset.built = '1';
    grid.innerHTML = GROUPS.map(g => `
      <div class="home-grp" data-group="${g.id}">
        <div class="grp-label">
          ${ico(g.icon)}<span class="hg-name">${g.label}</span>
          <span class="hg-count"></span>
          <span class="hg-bar" aria-hidden="true"><span class="hg-fill"></span></span>
        </div>
        <div class="home-grid">
          ${g.topics.map((t, i) => `
            <a class="ht" href="#${t.id}" data-topic-id="${t.id}" style="--i:${i}">
              <div class="ht-header">
                <span class="hn">${t.num}</span>
                <span class="htime">${t.time} min</span>
                <span class="ht-check" title="Read"><svg aria-hidden="true"><use href="#i-check"/></svg></span>
              </div>
              <div class="hname">${t.title}</div>
              ${t.blurb ? `<div class="hsub">${t.blurb}</div>` : ''}
              ${t.prereqs.length
                ? `<div class="hpre">After ${t.prereqs.map(p => BY_ID[p]?.short || p).join(', ')}</div>`
                : ''}
            </a>`).join('')}
        </div>
      </div>`).join('');
  }

  // Learning path: one line per group, one stop per topic, filled when read.
  const map = $('#topic-map-mount');
  if (map && !map.dataset.built) {
    map.dataset.built = '1';
    map.innerHTML = GROUPS.map(g => `
      <div class="tmap-row" data-group="${g.id}">
        <div class="tmap-label">${ico(g.icon)}<span class="tmap-name">${g.label}</span><span class="tmap-count"></span></div>
        <div class="tmap-nodes">
          ${g.topics.map(t =>
            `<a class="tmap-node" href="#${t.id}" data-topic-id="${t.id}" data-title="${t.title}" aria-label="${t.num} ${t.title}" style="--i:${ORDER.indexOf(t.id)}"><span>${t.num}</span></a>`
          ).join('')}
        </div>
      </div>`).join('');
  }
}

/* Home "Continue reading": the last topic opened if it is unread, else the
   next unread topic after it, else the first unread topic. */
function paintContinue(p = getProgress()) {
  const link = $('#home-continue-link');
  if (!link) return;
  const saved = store.get(LAST_KEY);
  const last = BY_ID[saved] ? saved : null;
  const unreadAfter = from => {
    const i = ORDER.indexOf(from);
    for (let k = 1; k <= TOTAL; k++) { const id = ORDER[(i + k) % TOTAL]; if (!p[id]) return id; }
    return null;
  };
  let id, kicker;
  if (last && !p[last]) { id = last; kicker = 'Continue reading'; }
  else if (last)        { id = unreadAfter(last); kicker = 'Up next'; }
  else                  { id = ORDER.find(x => !p[x]); kicker = 'Start here'; }
  if (!id) { id = last || ORDER[0]; kicker = `All ${TOTAL} read · revisit`; }
  const t = BY_ID[id];
  $('#home-continue-kicker').textContent = kicker;
  link.href = '#' + id;
  link.dataset.group = t.group;
  link.innerHTML = `<span class="hc-num">${t.num}</span>${t.title}`;
  const btn = $('#home-continue-btn'); if (btn) btn.href = '#' + id;
}

/* ═══════════════ MOTION ═══════════════ */

/* Blocks below the fold fade and rise once as they enter the viewport.
   Only blocks that start below the fold get .rv, so the first screen never
   waits; .rv hides nothing until JS has added it (style.css §2). */
let revealIO = null;
function reveal(section) {
  if (!MOTION || !section) return;
  revealIO ??= new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('rv-in');
    revealIO.unobserve(en.target);
  }), { rootMargin: '0px 0px -6% 0px' });
  const sel = section.id === 'sec-home'
    ? ':scope > :is(.home-continue, .topic-map, .home-h), :scope > #home-grid-mount > .home-grp'
    : ':scope > :not(script, style, .pager)';
  const fold = window.innerHeight;
  $$(sel, section).forEach(el => {
    if (el.classList.contains('rv-in') || el.getBoundingClientRect().top < fold) return;
    el.classList.add('rv');
    revealIO.observe(el);
  });
}

/* Home on arrival: the ring fills and its number counts up, and read stops
   on the learning path fill in reading order (style.css §7, .tmap-anim). */
function homeEntrance() {
  if (!MOTION) return;
  const p = getProgress();
  const done = ORDER.filter(id => p[id]).length, pct = Math.round(done / TOTAL * 100);
  const C = 2 * Math.PI * 21;
  const arc = $('#home-ring-arc');
  if (arc) {
    arc.style.transition = 'none';
    arc.style.strokeDashoffset = String(C);
    arc.getBoundingClientRect();
    arc.style.transition = '';
    arc.style.strokeDashoffset = String(C * (1 - done / TOTAL));
  }
  const label = $('.home-pct-label');
  if (label && pct > 0) {
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / 800), e = 1 - Math.pow(1 - k, 3);
      label.textContent = Math.round(pct * e) + '%';
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const map = $('#topic-map-mount');
  if (map) { map.classList.remove('tmap-anim'); void map.offsetWidth; map.classList.add('tmap-anim'); }
}

/* ═══════════════ SEARCH ═══════════════ */
/* The old build only indexed topics you had already opened, so search
   was empty on a fresh visit. The index is now built from every topic,
   fetched in parallel — but not until you actually search, or the
   browser goes idle.

   Each topic is indexed per section: the intro, then one entry per
   top-level card (with the blocks that follow it) and per top-level
   figure. An entry keeps the original text for display and a lower-cased
   copy for matching, and remembers where it sits ({ kind, n }: the n-th
   top-level .card or .anim-wrap), so a hit opens the topic at the section. */

const index = new Map();       // topic id -> [{ title, at, text, low }]
let indexing = null;
const RECENT_KEY = 'ml-guide-recent';   // last few searches that led somewhere
// Block and cell elements get a space on each side, so "cell</td><td>cell" does not fuse.
const BLOCK_SEL = 'p,div,li,td,th,tr,br,pre,dt,dd,h1,h2,h3,h4,h5,h6,table,ul,ol,blockquote,figcaption';

function indexSections(section) {
  section.querySelectorAll(BLOCK_SEL).forEach(el => { el.before(' '); el.after(' '); });
  const segs = [];
  let seg = { title: '', at: null, parts: [] };
  let nCard = 0, nFig = 0;
  for (const el of section.children) {
    if (el.matches('.card') || el.matches('.anim-wrap')) {
      if (seg.parts.length) segs.push(seg);
      const card = el.matches('.card');
      const t = $(card ? ':scope > .card-title' : ':scope > .anim-title', el);
      seg = { title: clean(t?.textContent || ''), at: card ? { kind: 'card', n: nCard++ } : { kind: 'fig', n: nFig++ }, parts: [] };
    }
    // the section's own title is matched separately; leave it out of the snippet text
    const own = $(':scope > .card-title, :scope > .anim-title', el);
    seg.parts.push((el.textContent || '').replace(own?.textContent || '', ''));
  }
  if (seg.parts.length) segs.push(seg);
  return segs.map(sg => {
    // display maths is LaTeX source: no use in a snippet
    const text = clean(sg.parts.join(' ').replace(/\$\$[\s\S]*?\$\$/g, ' '));
    return { title: sg.title, at: sg.at, text, low: text.toLowerCase() };
  });
}
const clean = s => s.replace(/\s+/g, ' ').trim();
const tidyTitle = s => s.replace(/^[▶►▸]\s*/, '');

function buildIndex() {
  if (indexing) return indexing;
  indexing = (async () => {
    const results = await Promise.allSettled(TOPICS.map(async t => {
      const res = await fetch(t.file);
      if (!res.ok) throw new Error(String(res.status));
      const tmp = document.createElement('div');
      tmp.innerHTML = await res.text();
      tmp.querySelectorAll('script,svg,style,textarea').forEach(n => n.remove());
      const section = tmp.querySelector('.section') || tmp;
      index.set(t.id, indexSections(section));
    }));
    return results.filter(r => r.status === 'fulfilled').length;
  })();
  return indexing;
}

function snippetAt(text, at, len) {
  let s = Math.max(0, at - 50), e = Math.min(text.length, at + len + 90);
  if (s > 0) { const sp = text.indexOf(' ', s); if (sp > -1 && sp < at) s = sp + 1; }
  if (e < text.length) { const sp = text.lastIndexOf(' ', e); if (sp > at + len) e = sp; }
  return (s > 0 ? '…' : '') + text.slice(s, e).trim() + (e < text.length ? '…' : '');
}

/* Up to two results per topic: the topic itself when its title matches,
   then its best sections (a section title match beats a body match; ties
   keep page order). Topics are ranked by their best result. */
function search(q) {
  const ql = q.trim().toLowerCase();
  if (ql.length < 2) return [];
  const groups = [];
  for (const t of TOPICS) {
    const inTitle = (t.title + ' ' + t.short + ' ' + t.groupLabel).toLowerCase().includes(ql);
    const hits = [];
    for (const sg of index.get(t.id) || []) {
      const inSec = !!sg.title && sg.title.toLowerCase().includes(ql);
      const at = sg.low.indexOf(ql);
      if (inSec || at >= 0) hits.push({ sg, at, score: (inSec ? 50 : 0) + (at >= 0 ? 10 : 0) });
    }
    hits.sort((a, b) => b.score - a.score);
    const res = [];
    if (inTitle) res.push({ t, sec: null, snippet: '', score: 100 });
    for (const h of hits) {
      if (res.length >= 2) break;
      const snippet = h.at >= 0 ? snippetAt(h.sg.text, h.at, ql.length) : '';
      const top = res.find(r => !r.sec);
      if (!h.sg.at) {                        // a hit in the intro is the topic itself
        if (top) { top.snippet ||= snippet; continue; }
        res.push({ t, sec: null, snippet, score: h.score });
      } else res.push({ t, sec: h.sg, snippet, score: h.score });
    }
    if (res.length) groups.push({ best: Math.max(...res.map(r => r.score)), res });
  }
  return groups.sort((a, b) => b.best - a.best).flatMap(g => g.res).slice(0, 12);
}

const recentSearches = () => { const r = store.json(RECENT_KEY, []); return Array.isArray(r) ? r : []; };
function rememberSearch(q) {
  const v = q.trim();
  if (v.length < 2) return;
  store.set(RECENT_KEY, JSON.stringify([v, ...recentSearches().filter(x => x.toLowerCase() !== v.toLowerCase())].slice(0, 5)));
}

/* Empty palette: "Continue" (the last topic, unless it is the one open),
   the next three unread after where you are, then recent searches. */
function paletteSuggestions() {
  const p = getProgress();
  const out = [];
  const last = BY_ID[store.get(LAST_KEY)] ? store.get(LAST_KEY) : null;
  if (last && last !== current) out.push({ group: 'Continue', t: BY_ID[last] });
  const from = BY_ID[current] ? current : last;
  const start = from ? ORDER.indexOf(from) : -1;
  let n = 0;
  for (let k = 1; k <= TOTAL && n < 3; k++) {
    const id = ORDER[(start + k) % TOTAL];
    if (p[id] || id === current || id === last) continue;
    out.push({ group: 'Up next', t: BY_ID[id] }); n++;
  }
  recentSearches().slice(0, 3).forEach(query => out.push({ group: 'Recent searches', query }));
  return out;
}

let paletteOpen = false;
let paletteSel = 0;
let paletteResults = [];
let paletteOpener = null;
let paletteTimer = 0;

function openPalette(seed = '') {
  const p = $('#palette');
  clearTimeout(paletteTimer);
  p.classList.remove('pal-closing');
  if (!paletteOpen) paletteOpener = document.activeElement;
  paletteOpen = true;
  p.hidden = false;
  document.body.classList.add('palette-open');
  const input = $('#palette-input');
  input.value = seed;
  input.focus();
  renderPalette(seed);
  buildIndex().then(() => { if (paletteOpen) renderPalette($('#palette-input').value); });
}

/* Fades out over 120 ms (style.css §4). Focus goes back to whatever opened
   it, unless a result was chosen: then go() moves focus to the new page. */
function closePalette(restoreFocus = true) {
  if (!paletteOpen) return;
  paletteOpen = false;
  const p = $('#palette');
  document.body.classList.remove('palette-open');
  const hide = () => { p.hidden = true; p.classList.remove('pal-closing'); };
  if (MOTION) { p.classList.add('pal-closing'); paletteTimer = setTimeout(hide, 120); } else hide();
  if (restoreFocus && paletteOpener?.isConnected) paletteOpener.focus?.({ preventScroll: true });
  paletteOpener = null;
}

function choosePalette(r) {
  if (!r) return;
  const input = $('#palette-input');
  if (r.query) { input.value = r.query; input.focus(); renderPalette(r.query); return; }
  rememberSearch(input.value);
  closePalette(false);
  go(r.t.id, { at: r.sec?.at || null });
}

function renderPalette(q) {
  const list = $('#palette-list');
  const hint = $('#palette-hint');
  const searching = q.trim().length >= 2;
  paletteResults = searching ? search(q) : paletteSuggestions();
  paletteSel = 0;

  hint.textContent = searching ? `${paletteResults.length} result${paletteResults.length === 1 ? '' : 's'}` : '';

  if (!paletteResults.length) {
    list.innerHTML = searching ? `<div class="pal-empty">Nothing matches “${escapeHtml(q)}”.</div>` : '';
    $('#palette-input').removeAttribute('aria-activedescendant');
    return;
  }

  let lastGroup = null;
  list.innerHTML = paletteResults.map((r, i) => {
    const head = r.group && r.group !== lastGroup ? `<div class="pal-group" role="presentation">${r.group}</div>` : '';
    lastGroup = r.group;
    const attrs = `class="pal-item${i === 0 ? ' sel' : ''}" id="pal-opt-${i}" data-i="${i}" role="option" aria-selected="${i === 0}"`;
    if (r.query) return `${head}<a ${attrs} href="#" data-query="1">
      <span class="pal-num">${ico('i-search', 'pal-ico')}</span>
      <span class="pal-body"><span class="pal-q">${escapeHtml(r.query)}</span></span></a>`;
    const sec = r.sec ? `<span class="pal-sep" aria-hidden="true">›</span><span class="pal-sec">${mark(tidyTitle(r.sec.title), q)}</span>` : '';
    return `${head}<a ${attrs} href="#${r.t.id}">
      <span class="pal-num">${r.t.num}</span>
      <span class="pal-body">
        <span class="pal-title">${mark(r.t.title, q)}${sec}</span>
        <span class="pal-meta">${ico(r.t.groupIcon)} ${r.t.groupLabel} · ${r.t.time} min${isRead(r.t.id) ? ' · read' : ''}</span>
        ${r.snippet ? `<span class="pal-snippet">${mark(r.snippet, q)}</span>` : ''}
      </span>
    </a>`;
  }).join('');
  $('#palette-input').setAttribute('aria-activedescendant', 'pal-opt-0');
}

function movePalette(delta) {
  if (!paletteResults.length) return;
  paletteSel = (paletteSel + delta + paletteResults.length) % paletteResults.length;
  $$('.pal-item').forEach((el, i) => { el.classList.toggle('sel', i === paletteSel); el.setAttribute('aria-selected', String(i === paletteSel)); });
  $$('.pal-item')[paletteSel]?.scrollIntoView({ block: 'nearest' });
  $('#palette-input').setAttribute('aria-activedescendant', 'pal-opt-' + paletteSel);
}

/* aria-modal promises focus stays inside: Tab cycles input → results → input. */
function trapPaletteTab(e) {
  const f = [$('#palette-input'), ...$$('#palette-list .pal-item')].filter(Boolean);
  const i = f.indexOf(document.activeElement);
  e.preventDefault();
  f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
}

const escapeHtml = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function mark(text, q) {
  const safe = escapeHtml(text);
  const ql = q.trim();
  if (ql.length < 2) return safe;
  return safe.replace(new RegExp(escapeHtml(ql).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => `<mark>${m}</mark>`);
}

/* ═══════════════ TOC (per topic, from card titles) ═══════════════ */

let tocObserver = null;
let tocEntries = [];           // [{ id, fig, n, label }] for the current topic, in page order
let titleObserver = null;      // is the page title (h1) still on screen? drives the top bar

function buildToc(section) {
  const rail = $('#toc');
  const dd = $('#toc-dd');
  if (!rail) return;
  if (tocObserver) { tocObserver.disconnect(); tocObserver = null; }
  if (dd) dd.open = false;
  tocEntries = [];

  const titles = $$(':scope > .card > .card-title, :scope > .g2 > .card > .card-title, :scope > .anim-wrap > .anim-title', section);
  if (titles.length < 4) {
    rail.hidden = true; rail.innerHTML = '';
    if (dd) { dd.hidden = true; $('.toc-dd-panel', dd).innerHTML = ''; }
    return;
  }

  // Sections carry the same two-digit number as the page (the CSS counter
  // counts top-level cards); figures and cards inside a .g2 are children.
  const cards = $$(':scope > .card', section);
  tocEntries = titles.map((el, i) => {
    const host = el.closest('.card, .anim-wrap');
    if (!host.id) host.id = 'x-' + section.id + '-' + i;
    const fig = host.classList.contains('anim-wrap');
    const k = fig ? -1 : cards.indexOf(host);
    return { id: host.id, fig, n: k >= 0 ? String(k + 1).padStart(2, '0') : '', label: tidyTitle(el.textContent.trim()) };
  });

  // One list of links, rendered twice: the rail and the top-bar dropdown.
  // CSS decides which one is visible.
  const linksHtml = tocEntries.map(e => {
    const cls = e.fig ? 'toc-fig' : e.n ? 'toc-sec' : 'toc-sub';
    const lead = e.fig ? ico('i-fig', 'toc-fig-ico') : e.n ? `<span class="toc-n">${e.n}</span>` : '';
    return `<a class="${cls}" href="#${e.id}" data-toc="${e.id}">${lead}<span class="toc-t">${escapeHtml(e.label)}</span></a>`;
  }).join('');

  const t = BY_ID[section.id.slice(4)];
  rail.hidden = false;
  rail.innerHTML = `
    <div class="toc-label"><span>On this page</span>${t ? `<span class="toc-meta">${t.num} · ${t.time} min</span>` : ''}</div>
    <nav class="toc-list${MOTION ? ' has-marker' : ''}">${linksHtml}${MOTION ? '<span class="toc-marker" aria-hidden="true"></span>' : ''}</nav>`;
  // The active marker slides between entries instead of jumping.
  const marker = $('.toc-marker', rail);
  const moveMarker = id => {
    const a = $(`a[data-toc="${id}"]`, rail);
    if (!marker || !a) return;
    marker.style.transform = `translateY(${a.offsetTop}px)`;
    marker.style.height = a.offsetHeight + 'px';
    marker.classList.add('on');
  };
  if (dd) { dd.hidden = false; $('.toc-dd-panel', dd).innerHTML = linksHtml; }

  // scroll-spy, shared by both lists: the active entry, the ones behind it
  // (.toc-past), and the section name in the top bar
  const allLinks = [...$$('a[data-toc]', rail), ...(dd ? $$('a[data-toc]', dd) : [])];
  const order = new Map(tocEntries.map((e, i) => [e.id, i]));
  tocObserver = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const at = order.get(en.target.id);
      allLinks.forEach(a => {
        const i = order.get(a.dataset.toc);
        a.classList.toggle('active', i === at);
        a.classList.toggle('toc-past', i < at);
      });
      moveMarker(en.target.id);
      paintTopbarSection(at);
    });
  }, { rootMargin: '-72px 0px -70% 0px' });
  tocEntries.forEach(e => tocObserver.observe(document.getElementById(e.id)));
}

function jumpToc(e) {
  const a = e.target.closest('a[data-toc]');
  if (!a) return;
  e.preventDefault();
  const dd = $('#toc-dd');
  if (dd) dd.open = false;
  document.getElementById(a.dataset.toc)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function initToc() {
  $('#toc')?.addEventListener('click', jumpToc);
  const dd = $('#toc-dd');
  if (!dd) return;
  dd.addEventListener('click', jumpToc);
  // close on outside click and on Escape, like any menu
  document.addEventListener('click', e => { if (dd.open && !dd.contains(e.target)) dd.open = false; });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && dd.open) { dd.open = false; dd.querySelector('summary')?.focus(); }
  });
}

/* Top bar, once the page title has scrolled away: "Topic › 05 Section" in
   place of "Group › Topic" (the section part is aria-hidden: it changes as you
   scroll and must not be announced). The nearest numbered section at or
   before the active rail entry, so a figure shows the section it sits in. */
let tbSection = -1;
function paintTopbarSection(at) {
  let k = at;
  while (k >= 0 && !tocEntries[k]?.n) k--;
  tbSection = k;
  const el = $('#tb-sec');
  if (!el) return;
  const e = tocEntries[k];
  const html = e ? `<span class="tb-sec-sep">›</span><span class="tb-sec-n">${e.n}</span><span class="tb-sec-t">${escapeHtml(e.label)}</span>` : '';
  if (el.innerHTML !== html) {
    el.innerHTML = html;
    if (MOTION && html) { el.classList.remove('tb-fade'); void el.offsetWidth; el.classList.add('tb-fade'); }
  }
  syncTopbarMode();
}

let titleGone = false;
function syncTopbarMode() {
  const bar = $('.topbar');
  if (!bar) return;
  const on = titleGone && tbSection >= 0;
  if (bar.classList.contains('tb-scrolled') === on) return;
  bar.classList.toggle('tb-scrolled', on);
  const left = $('.tb-left', bar);
  if (MOTION && left) { left.classList.remove('tb-fade'); void left.offsetWidth; left.classList.add('tb-fade'); }
}

function watchTitle(section) {
  if (titleObserver) { titleObserver.disconnect(); titleObserver = null; }
  titleGone = false; tbSection = -1;
  const el = $('#tb-sec'); if (el) el.innerHTML = '';
  syncTopbarMode();
  const h = section && $(':scope > .sec-title', section);
  if (!h || !('IntersectionObserver' in window)) return;
  titleObserver = new IntersectionObserver(([en]) => {
    // gone = left through the top (under the bar), not below the fold
    titleGone = !en.isIntersecting && en.boundingClientRect.top < 60;
    syncTopbarMode();
  }, { rootMargin: '-60px 0px 0px 0px' });
  titleObserver.observe(h);
}

/* ═══════════════ ROUTER ═══════════════ */

const loaded = new Set();
let current = null;

async function loadTopic(id) {
  if (loaded.has(id)) return;
  const meta = id === 'home' ? HOME : BY_ID[id];
  const container = $('#topic-container');
  try {
    const res = await fetch(meta.file);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const html = await res.text();
    if (loaded.has(id)) return;   // a second go() for the same topic got here first
    container.insertAdjacentHTML('beforeend', html);
    loaded.add(id);

    const section = document.getElementById('sec-' + id);
    if (!section) return;

    // insertAdjacentHTML never executes <script>; the interactive
    // diagrams in a handful of topics need theirs to run.
    $$('script', section).forEach(old => {
      const s = document.createElement('script');
      [...old.attributes].forEach(a => s.setAttribute(a.name, a.value));
      s.textContent = old.textContent;
      old.replaceWith(s);
    });

    if (id === 'home') buildHome();
    markHeadings(section);

    // Progressive enhancement, deliberately NOT awaited: the topic must be
    // readable the moment its HTML lands. Waiting on KaTeX or Prism here
    // would put a third-party CDN in front of the content.
    enhance(section, html);
  } catch (err) {
    // A network error or a missing file: say so, and offer a retry
    // (the delegated [data-retry] handler in initChrome drops this section and reloads).
    if (loaded.has(id)) return;
    container.insertAdjacentHTML('beforeend', `
      <section class="section" id="sec-${id}" data-failed="1">
        <div class="sec-title">${escapeHtml(meta?.title || id)}</div>
        <div class="sec-desc">Could not load this topic. Check the connection and try again.</div>
        <div class="route-actions"><button class="route-btn" type="button" data-retry="${id}">Retry</button></div>
      </section>`);
    loaded.add(id);
    markHeadings(document.getElementById('sec-' + id));
  }
}

/* Headings for assistive tech and reader mode. The topic files use divs, so
   roles are added here rather than rewriting 55 files: the page title is
   level 1, sections and part headings level 2, cards in a .g2/.g3 level 3. */
function markHeadings(section) {
  if (!section) return;
  const set = (sel, level) => $$(sel, section).forEach(el => {
    el.setAttribute('role', 'heading');
    el.setAttribute('aria-level', String(level));
  });
  set(':scope > .sec-title, .home-hero-title', 1);
  set(':scope > .card > .card-title, :scope > .card-title', 2);
  set(':scope > :is(.g2, .g3) .card-title, :scope > .card :is(.g2, .g3) .card-title', 3);
}

/* An unknown hash (an old link, a typo, a group id such as #math) gets a
   page that says so instead of silently showing home. */
function showNotFound(id) {
  const container = $('#topic-container');
  let s = $('#sec-notfound');
  if (!s) {
    container.insertAdjacentHTML('beforeend', '<section class="section" id="sec-notfound"></section>');
    s = $('#sec-notfound');
  }
  const g = GROUPS.find(x => x.id === id);
  const name = escapeHtml(decodeURIComponent(id).slice(0, 60));
  s.innerHTML = g
    ? `<div class="sec-title">${escapeHtml(g.label)}</div>
       <div class="sec-desc">This is a group of ${g.topics.length} topics, not a topic. Pick one:</div>
       <ul class="route-list">${g.topics.map(t => `<li><a href="#${t.id}"><span class="route-n">${t.num}</span>${escapeHtml(t.title)}</a></li>`).join('')}</ul>`
    : `<div class="sec-title">No topic called “${name}”</div>
       <div class="sec-desc">The link may be old or mistyped. Search for it, or start from the home page.</div>
       <div class="route-actions">
         <button class="route-btn" type="button" data-search="${name}">${ico('i-search')}Search for “${name}”</button>
         <a class="route-link" href="#home">Go to the home page</a>
       </div>`;
  markHeadings(s);
  return s;
}

/* While a topic is fetched the reading-progress line sweeps (style.css §3),
   so a click on a slow connection visibly did something. */
let loadTimer = 0;
function setLoading(on) {
  clearTimeout(loadTimer);
  $('#read-progress')?.classList.toggle('rp-loading', on);
  $('#topic-container')?.setAttribute('aria-busy', String(on));
}

/* Back keeps your place: the scroll position of each topic is saved in
   sessionStorage when you leave it and restored on popstate (Back / Forward),
   and on a reload. A plain link or a key always opens a topic at the top. */
const SCROLL_KEY = 'ml-guide-scroll';
const scrollMap = () => { try { return JSON.parse(sessionStorage.getItem(SCROLL_KEY) || '{}') || {}; } catch { return {}; } };
function saveScroll(id) {
  if (!id) return;
  try { const m = scrollMap(); m[id] = Math.round(window.scrollY); sessionStorage.setItem(SCROLL_KEY, JSON.stringify(m)); } catch {}
}
function restoreScroll(y) {
  // the page can still be growing (maths, figures): retry for a few frames
  // until the position sticks, and stop at once if the reader scrolls
  let tries = 0, last = -1;
  const step = () => {
    if (last >= 0 && Math.abs(window.scrollY - last) > 2) return;   // the reader took over
    window.scrollTo({ top: y, behavior: 'instant' });
    last = window.scrollY;
    if (Math.abs(last - y) > 2 && ++tries < 30) requestAnimationFrame(step);
  };
  step();
}
/* A search hit: the n-th top-level card or figure, below the sticky bar. */
function sectionTarget(section, at) {
  if (!section || !at) return null;
  return $$(at.kind === 'fig' ? ':scope > .anim-wrap' : ':scope > .card', section)[at.n] || null;
}

/* Syntax highlighting, maths and editors are applied after the topic is
   already on screen. Each is independently lazy and independently failable. */
function enhance(section, html) {
  wrapTables(section);
  normaliseFigures(section);
  highlight(section).catch(() => {});
  if (looksLikeMath(html)) renderMath(section).then(() => scrollHints(section)).catch(() => {});
  scrollHints(section);
  requestAnimationFrame(() => markSmallFigures(section));
  if (section.querySelector('.code-runner')) initRunners(section);
}

/* Tables (UI critique items 2 and 10). Each .tbl goes into a .tbl-wrap that
   does the sideways scrolling, so the table itself can be a real table with
   readable cell minimums and a sticky first column (style.css §5). The
   wrapper is a labelled, focusable region so it can be scrolled by keyboard.
   Cells over ~60 characters get .tbl-long (a wider minimum); a column whose
   body cells are all numbers gets .tbl-num (right-aligned, no wrap); a table
   whose first column is all short labels gets .tbl-k1 (first column on one
   line). Tables with colspan/rowspan skip the column analysis. */
const NUM_UNIT = String.raw`(?:%|x|×|k|K|M|B|ms|s)?`;
const NUM_ONE = String.raw`[~≈<>≤≥±+\-−$€£]*\d[\d.,]*(?:e[+\-−]?\d+)?` + NUM_UNIT;
const NUM_CELL = new RegExp(String.raw`^\(?` + NUM_ONE + String.raw`(?:[\/()–\-−±,·]+` + NUM_ONE + String.raw`)*\)?$`);
const EMPTY_CELL = /^(?:|[-−–—]|n\/a)$/i;
function wrapTables(section) {
  $$('table.tbl', section).forEach((tbl, n) => {
    if (tbl.parentElement?.classList.contains('tbl-wrap')) return;
    // Four tables already sit in a bare <div style="overflow-x:auto">: that
    // div becomes the wrapper, so there is one scroller, not two.
    const p = tbl.parentElement;
    const legacy = p && !p.className && p.children.length === 1 && p.style.overflowX === 'auto';
    const wrap = legacy ? p : document.createElement('div');
    wrap.classList.add('tbl-wrap');
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    const head = [...(tbl.rows[0]?.cells || [])].map(c => c.textContent.trim()).filter(Boolean);
    wrap.setAttribute('aria-label', head.length
      ? 'Table: ' + head.slice(0, 3).join(', ') + (head.length > 3 ? '…' : '')
      : 'Table ' + (n + 1));
    if (!legacy) { tbl.before(wrap); wrap.appendChild(tbl); }

    const rows = [...tbl.rows];
    const cols = Math.max(0, ...rows.map(r => r.cells.length));
    if (cols > 3) tbl.style.setProperty('--cols', cols);   // phones: room per column (style.css §9)
    rows.forEach(r => [...r.cells].forEach(c => { if (c.textContent.trim().length > 60) c.classList.add('tbl-long'); }));
    // Many columns, or several with paragraphs in them: a wide block, like a figure.
    if (cols >= 5 || (cols >= 4 && tbl.querySelector('.tbl-long'))) wrap.classList.add('tbl-wide');
    if (tbl.querySelector('[colspan], [rowspan]')) return;
    const body = rows.filter(r => !r.closest('thead') && ![...r.cells].every(c => c.tagName === 'TH'));
    if (!body.length) return;
    const text = c => (c?.textContent || '').trim().replace(/\s+/g, '');
    for (let i = 1; i < cols; i++) {
      const vals = body.map(r => r.cells[i]);
      if (vals.some(c => !c)) continue;
      const t = vals.map(text);
      if (t.some(v => NUM_CELL.test(v)) && t.every(v => NUM_CELL.test(v) || EMPTY_CELL.test(v))) {
        rows.forEach(r => r.cells[i]?.classList.add('tbl-num'));
      }
    }
    if (body.every(r => (r.cells[0]?.textContent || '').trim().length <= 18)) tbl.classList.add('tbl-k1');
  });
}

/* Diagrams. Two fixes applied when a topic loads:
   1. One text scale: each figure renders at most FIG_SCALE px per viewBox unit,
      so labels come out the same size in every figure (they used to range
      from 1.1x to 1.9x, with whatever width the column happened to give).
   2. SMIL motion: a figure with data-still="<seconds>" is frozen on that
      frame under prefers-reduced-motion (the still must show everything);
      otherwise animated figures run only while on screen.
   3. Own ids: 37 topics call their arrowhead marker "ah". Loaded topics stay
      in the page (hidden), and url(#ah) resolves to the FIRST #ah in the
      document, inside a hidden topic, so arrowheads vanished after a few
      topics. Each SVG's <defs> ids get a per-figure prefix, and that SVG's
      own references are rewritten to match. */
const FIG_SCALE = 1.45;
let figIO = null;
const REF_ATTRS = ['marker-end', 'marker-start', 'marker-mid', 'fill', 'stroke', 'clip-path', 'mask', 'filter', 'href', 'xlink:href'];
function normaliseFigures(section) {
  if (!section || section.dataset.figs) return;
  section.dataset.figs = '1';
  $$('svg', section).forEach((svg, n) => {
    const vb = svg.viewBox?.baseVal;
    if (vb?.width && svg.parentElement?.classList.contains('anim-wrap')) svg.style.maxWidth = (vb.width * FIG_SCALE) + 'px';
    if (svg.querySelector('animate, animateMotion, animateTransform') && svg.pauseAnimations) {
      if (!MOTION && svg.dataset.still) { svg.pauseAnimations(); svg.setCurrentTime(+svg.dataset.still); }
      else if (MOTION) { figIO ??= new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.unpauseAnimations() : e.target.pauseAnimations())); figIO.observe(svg); }
    }
    const defs = $$('defs [id]', svg);
    if (!defs.length) return;
    const map = {};
    defs.forEach(el => { map[el.id] = `${section.id}-f${n}-${el.id}`; el.id = map[el.id]; });
    $$('*', svg).forEach(el => REF_ATTRS.forEach(a => {
      const v = el.getAttribute(a);
      if (v && v.includes('#')) el.setAttribute(a, v.replace(/#([\w-]+)/g, (m, id) => map[id] ? '#' + map[id] : m));
    }));
  });
}

/* Small screens: figures drawn well below their design size get an expand
   button. The viewer MOVES the svg (animations keep running, ids stay
   unique) and puts it back on close. Figures with their own controls are
   left alone: their controls would stay behind on the page. */
const FIG_SMALL = 0.85;
function markSmallFigures(root) {
  $$('.anim-wrap', root).forEach(wrap => {
    const svg = $(':scope > svg', wrap);
    const vb = svg?.viewBox?.baseVal;
    if (!vb?.width || wrap.querySelector('input, button:not(.fig-expand), select')) return;
    const small = svg.getBoundingClientRect().width < vb.width * FIG_SMALL;
    wrap.classList.toggle('fig-small', small);
    if (small && !$('.fig-expand', wrap)) {
      wrap.insertAdjacentHTML('afterbegin', '<button class="fig-expand" type="button" aria-label="Expand figure" title="Expand"><svg><use href="#i-maximize"/></svg></button>');
    }
  });
}
let figHome = null;
function openFigure(wrap) {
  const svg = $(':scope > svg', wrap), vb = svg.viewBox.baseVal;
  let v = $('#fig-viewer');
  if (!v) {
    document.body.insertAdjacentHTML('beforeend', '<div class="fig-viewer" id="fig-viewer" hidden role="dialog" aria-modal="true">'
      + '<div class="fig-viewer-bar"><span></span><button type="button" aria-label="Close figure"><svg><use href="#i-close"/></svg></button></div>'
      + '<div class="fig-viewer-body"></div><div class="fig-viewer-hint">Scroll to pan · pinch to zoom · turn the phone for more room</div></div>');
    v = $('#fig-viewer');
    $('button', v).addEventListener('click', closeFigure);
  }
  figHome = { svg, wrap, next: svg.nextSibling };
  $('span', v).textContent = $('.anim-title', wrap)?.textContent || 'Figure';
  svg.style.width = (vb.width * 1.15) + 'px';
  $('.fig-viewer-body', v).appendChild(svg);
  v.hidden = false;
  document.body.classList.add('fig-open');
  $('button', v).focus();
}
function closeFigure() {
  const v = $('#fig-viewer');
  if (!v || v.hidden || !figHome) return;
  const { svg, wrap, next } = figHome;
  svg.style.width = '';
  wrap.insertBefore(svg, next);
  v.hidden = true;
  document.body.classList.remove('fig-open');
  $('.fig-expand', wrap)?.focus();
  figHome = null;
}
document.addEventListener('click', e => {
  const b = e.target.closest('.fig-expand');
  if (b) openFigure(b.closest('.anim-wrap'));
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeFigure(); });

/* Maths, tables and phone figures that are wider than the column scroll
   sideways. Fade the edge that has more content behind it, so the scroll is
   discoverable (style.css .xs-l / .xs-r). A wrapped table is measured on its
   .tbl-wrap (the scroller), a bare .tbl only when it has none. Re-measured
   on resize. */
function scrollHints(root) {
  if (!root) return;
  $$('.katex-display, .tbl-wrap, .tbl:not(.tbl-wrap > .tbl), .fig-scroll', root).forEach(el => {
    const paint = () => {
      const over = el.scrollWidth > el.clientWidth + 1;
      el.classList.toggle('xs-l', over && el.scrollLeft > 1);
      el.classList.toggle('xs-r', over && el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    };
    paint();
    if (!el.dataset.xs) { el.dataset.xs = '1'; el.addEventListener('scroll', paint, { passive: true }); }
  });
}
let xsTimer = 0;
window.addEventListener('resize', () => {
  clearTimeout(xsTimer);
  xsTimer = setTimeout(() => { scrollHints($('.section.active')); markSmallFigures($('.section.active')); }, 150);
});

const HOME_TITLE = document.title;
let navSeq = 0;

/* push: add a history entry. restore: put back the saved scroll position
   (popstate, reload). at: a search hit to open at ({ kind, n }). focus: move
   focus to the page title, so keyboard and screen-reader users start there
   (off on first load, where the browser owns focus). */
async function go(id, { push = true, scroll = true, restore = false, at = null, focus = true } = {}) {
  const known = id === 'home' || !!BY_ID[id];
  if (current && current !== id) saveScroll(current);
  current = id;
  const seq = ++navSeq;

  // Feedback before the fetch: the row is marked at once, and if the topic
  // is not cached the progress line starts sweeping after a beat.
  $$('.sb-item').forEach(i => i.classList.toggle('active', i.dataset.topicId === id));
  setLoading(false);
  if (known && !loaded.has(id)) loadTimer = setTimeout(() => setLoading(true), 120);

  let section;
  if (known) { await loadTopic(id); section = document.getElementById('sec-' + id); }
  else section = showNotFound(id);
  if (seq !== navSeq) return;   // a newer navigation took over while this one loaded
  setLoading(false);

  $$('.section.active').forEach(s => s.classList.remove('active'));
  section?.classList.add('active');

  const t = BY_ID[id];
  paintGroups(t ? t.group : null);
  if (t) store.set(LAST_KEY, id);
  const row = $(`.sb-item[data-topic-id="${id}"]`);
  // wait out the group's open transition (style.css §3) before measuring
  if (row) setTimeout(() => row.scrollIntoView({ block: 'nearest' }), MOTION ? 240 : 0);

  paintTopbar(id);
  document.title = t ? `${t.title} · ML Atlas` : known ? HOME_TITLE : 'Not found · ML Atlas';
  if (section) { buildToc(section); if (known && !section.dataset.failed) paintPager(id, section); }
  watchTitle(section);

  if (push && location.hash.slice(1) !== id) history.pushState({ id }, '', '#' + id);
  const target = sectionTarget(section, at);
  if (target) window.scrollTo({ top: Math.max(0, target.getBoundingClientRect().top + window.scrollY - 72), behavior: 'instant' });
  else if (restore) restoreScroll(scrollMap()[id] || 0);
  else if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });

  if (focus && section) {
    const h = target ? $(':scope > .card-title, :scope > .anim-title', target) : $('.sec-title, .home-hero-title', section);
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  $('#sidebar')?.classList.remove('open');
  syncDrawer();
  paintProgress();
  reveal(section);
  if (id === 'home') homeEntrance();

  // warm the next topic while the reader is busy with this one
  const next = ORDER[ORDER.indexOf(id) + 1];
  if (next) prefetch(BY_ID[next].file);
}

/* "Group › Topic · 10 min" at the top; paintTopbarSection() swaps in the
   section once the title has scrolled away. Home is the logo and `h`. */
function paintTopbar(id) {
  const t = BY_ID[id];
  $('.main')?.setAttribute('data-group', t ? t.group : 'home');   // drives --grp (style.css §1)
  $('#tb-crumb').innerHTML = t ? `${ico(t.groupIcon)}${t.groupLabel}` : id === 'home' ? 'Start here' : 'ML Atlas';
  $('#tb-title').textContent = t ? t.title : id === 'home' ? 'Home' : GROUPS.find(g => g.id === id)?.label || 'Not found';
  $('#tb-time').textContent  = t ? `${t.time} min` : id === 'home' ? `${TOTAL} topics` : '';
}

function paintPager(id, section) {
  let pager = $('.pager', section);
  if (!pager) {
    pager = document.createElement('nav');
    pager.className = 'pager';
    section.appendChild(pager);
  }
  const i = ORDER.indexOf(id);
  const prev = i > 0 ? BY_ID[ORDER[i - 1]] : null;
  const next = i >= 0 && i < ORDER.length - 1 ? BY_ID[ORDER[i + 1]] : (i < 0 ? BY_ID[ORDER[0]] : null);
  pager.innerHTML = `
    ${prev ? `<a class="pager-link prev" href="#${prev.id}"><span class="pager-dir">← Previous</span><span class="pager-name">${escapeHtml(prev.title)}</span></a>` : '<span></span>'}
    ${next ? `<a class="pager-link next" href="#${next.id}"><span class="pager-dir">Next →</span><span class="pager-name">${escapeHtml(next.title)}</span></a>` : '<span></span>'}`;
}

function updateReadButton(id) {
  const btn = $('#tb-read-btn');
  if (!btn) return;
  const valid = id && id !== 'home' && BY_ID[id];
  btn.hidden = !valid;
  if (!valid) return;
  const read = isRead(id);
  btn.innerHTML = `<svg><use href="#i-check"/></svg><span class="tb-lbl">${read ? 'Read' : 'Mark read'}</span>`;
  btn.title = read ? 'Read. Click to mark unread (m)' : 'Mark this topic read (m)';
  btn.classList.toggle('tb-read-done', read);
  btn.onclick = () => setRead(id, !isRead(id));
}

/* ═══════════════ CODE RUNNERS ═══════════════ */

function initRunners(section) {
  $$('.code-input', section).forEach(ta => {
    if (!ta.hasAttribute('data-original')) ta.setAttribute('data-original', ta.value);
  });
  loadCodeMirror().catch(() => {});
}

async function runCode(runnerId) {
  const runner = document.getElementById(runnerId);
  if (!runner) return;
  const out = runner.querySelector('.code-output');
  const btn = runner.querySelector('.run-btn');
  const ta  = runner.querySelector('.code-input');
  const cm  = window.__cmEditors?.[runnerId];
  const code = cm ? cm.state.doc.toString() : ta.value;

  const label = btn.textContent;
  btn.disabled = true;
  out.textContent = '';
  out.className = 'code-output';

  try {
    const pkgs = (runner.dataset.packages ?? 'numpy')
      .split(',').map(x => x.trim()).filter(Boolean);
    const py = await loadPyodide_(msg => { btn.textContent = msg; }, pkgs);
    btn.textContent = 'Running…';
    py.runPython('import sys, io\nsys.stdout = io.StringIO()\nsys.stderr = sys.stdout');
    let err = null;
    try { await py.runPythonAsync(code); } catch (e) { err = e.message || String(e); }
    const stdout = py.runPython('sys.stdout.getvalue()');
    out.textContent = err ? `${stdout}\n${err}` : (stdout || 'Ran successfully (no output)');
    out.classList.add(err ? 'err' : 'ok');
  } catch {
    out.textContent = 'Python runtime unavailable — try this in Jupyter or Colab.';
    out.classList.add('err');
  } finally {
    btn.disabled = false;
    btn.textContent = label;
  }
}

function resetCode(runnerId) {
  const runner = document.getElementById(runnerId);
  if (!runner) return;
  const ta = runner.querySelector('.code-input');
  const original = ta?.getAttribute('data-original') || '';
  const cm = window.__cmEditors?.[runnerId];
  if (cm) cm.dispatch({ changes: { from: 0, to: cm.state.doc.length, insert: original } });
  else if (ta) ta.value = original;
  const out = runner.querySelector('.code-output');
  if (out) { out.textContent = ''; out.className = 'code-output'; }
}

/* ═══════════════ THEME / CHROME ═══════════════ */

/* The toggle's sun and moon swap by CSS from data-theme (style.css §3), so this only
   sets the attribute and the label. */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const label = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  $('#theme-toggle')?.setAttribute('aria-label', label);
  $('#theme-toggle')?.setAttribute('title', label);
  window.__cmSyncTheme?.();
  if (window.Prism?.highlightAll) window.Prism.highlightAll();
}

/* The new theme grows as a circle from the toggle (a view transition clipping the new
   snapshot). Instant under reduced motion or without startViewTransition. While it runs,
   .theme-switching turns off the colour transitions, which would otherwise fade the
   colours a second time inside the circle. Same feel as SQL Atlas. */
let themeVT = null;
function toggleTheme() {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  const commit = () => { store.set(THEME_KEY, next); applyTheme(next); };
  const btn = $('#theme-toggle');
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !document.startViewTransition || !btn) return commit();

  const box = btn.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const root = document.documentElement;
  root.classList.add('theme-switching');
  const vt = themeVT = document.startViewTransition(commit);
  vt.ready
    .then(() => root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 480, easing: 'cubic-bezier(.22, .61, .36, 1)', pseudoElement: '::view-transition-new(root)' }))
    .catch(() => {});   // a skipped transition still commits the change
  const done = () => { if (themeVT === vt) { themeVT = null; root.classList.remove('theme-switching'); } };
  vt.finished.then(done, done);
}

const DRAWER_MQ = window.matchMedia?.('(max-width: 768px)');
const isDrawer = () => !!DRAWER_MQ?.matches;

/* A sidebar you cannot see must not be in the Tab order: the closed drawer
   (≤ 768px) is only translated off screen and the hidden desktop sidebar is
   0px wide, so both get `inert`. Called after anything that opens or closes it. */
function syncDrawer() {
  const sb = $('#sidebar');
  if (!sb) return;
  const open = sb.classList.contains('open');
  sb.toggleAttribute('inert', isDrawer() ? !open : sb.classList.contains('sb-collapsed'));
  $('#tb-menu')?.setAttribute('aria-expanded', String(isDrawer() && open));
}
DRAWER_MQ?.addEventListener?.('change', syncDrawer);

function toggleSidebar() {
  // In the phone/tablet drawer, "hide" closes the drawer; it must not collapse the desktop sidebar.
  if (isDrawer()) { closeDrawer(); return; }
  const collapsed = $('#sidebar').classList.toggle('sb-collapsed');
  document.body.classList.toggle('sb-is-collapsed', collapsed);
  store.set(SIDEBAR_KEY, collapsed ? '1' : '0');
  syncDrawer();
  // keep focus on the control that brings it back
  $(collapsed ? '#sb-expand-btn' : '#sb-toggle')?.focus({ preventScroll: true });
}

/* The drawer takes focus when it opens (the current topic, else search) and
   gives it back to the menu button when it closes. */
function toggleMobileSidebar() {
  const sb = $('#sidebar');
  if (sb.classList.contains('open')) { closeDrawer(); return; }
  sb.classList.add('open');
  syncDrawer();
  ($('.sb-item.active', sb) || $('#search-trigger'))?.focus({ preventScroll: true });
}
function closeDrawer() {
  const sb = $('#sidebar');
  if (!sb?.classList.contains('open')) return;
  sb.classList.remove('open');
  syncDrawer();
  $('#tb-menu')?.focus({ preventScroll: true });
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#sidebar')?.classList.contains('open')) closeDrawer();
});

/* Thin scroll-progress line under the topbar. */
function initScrollProgress() {
  const bar = $('#read-progress');
  if (!bar) return;
  const paint = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? Math.min(1, window.scrollY / h) : 0})`;
  };
  paint();
  window.addEventListener('scroll', paint, { passive: true });
  window.addEventListener('resize', paint);
}

/* ═══════════════ BOOT ═══════════════ */

function initKeys() {
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault(); paletteOpen ? closePalette() : openPalette();
      return;
    }
    if (paletteOpen) {
      if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
      else if (e.key === 'Tab') trapPaletteTab(e);
      else if (e.key === 'ArrowDown') { e.preventDefault(); movePalette(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); movePalette(-1); }
      else if (e.key === 'Enter') {
        // Enter on a focused result (after Tab) opens that one, else the selection
        e.preventDefault();
        const f = document.activeElement?.closest?.('.pal-item');
        choosePalette(paletteResults[f ? +f.dataset.i : paletteSel]);
      }
      return;
    }
    // Alt+← is the browser's Back, ⌘← / ⌘→ and ⌘M / ⌘H belong to the OS:
    // a shortcut with a modifier is never ours (⌘K is handled above).
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (typing) return;

    const i = ORDER.indexOf(current);
    if (e.key === '/') { e.preventDefault(); openPalette(); }
    else if (e.key === 'ArrowRight' || e.key === 'j') { if (i < ORDER.length - 1) go(ORDER[i + 1]); }
    else if (e.key === 'ArrowLeft' || e.key === 'k') { if (i > 0) go(ORDER[i - 1]); }
    else if (e.key === 'h') go('home');
    else if (e.key === 'm' && current && current !== 'home') setRead(current, !isRead(current));
    else if (e.key === '?') openPalette('');
  });
}

function initChrome() {
  $('#sb-fold-all')?.addEventListener('click', () => setAllGroups(!anyGroupClosed()));
  $('#sb-toggle')?.addEventListener('click', toggleSidebar);
  $('#sb-expand-btn')?.addEventListener('click', toggleSidebar);
  $('#theme-toggle')?.addEventListener('click', toggleTheme);
  $('#tb-menu')?.addEventListener('click', toggleMobileSidebar);
  $('.mob-overlay')?.addEventListener('click', closeDrawer);
  $('#search-trigger')?.addEventListener('click', () => openPalette());
  $('#tb-search-btn')?.addEventListener('click', () => openPalette());
  $('#palette-backdrop')?.addEventListener('click', closePalette);

  const input = $('#palette-input');
  input?.addEventListener('input', () => renderPalette(input.value));
  $('#palette-list')?.addEventListener('click', e => {
    const a = e.target.closest('.pal-item');
    if (!a) return;
    e.preventDefault();
    choosePalette(paletteResults[+a.dataset.i]);
  });

  if (store.get(SIDEBAR_KEY) === '1') {
    $('#sidebar').classList.add('sb-collapsed');
    document.body.classList.add('sb-is-collapsed');
  }
  syncDrawer();

  // router states: Retry on a failed load, Search on the not-found page
  document.addEventListener('click', e => {
    const retry = e.target.closest('[data-retry]');
    if (retry) {
      const id = retry.dataset.retry;
      document.getElementById('sec-' + id)?.remove();
      loaded.delete(id);
      go(id, { push: false });
      return;
    }
    const s = e.target.closest('[data-search]');
    if (s) openPalette(s.dataset.search);
  });

  // one delegated handler for every in-app link, sidebar/home/map/pager alike
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.dataset.toc) return;
    const id = a.getAttribute('href').slice(1);
    if (id !== 'home' && !BY_ID[id]) return;
    e.preventDefault();
    go(id);
  });
}

window.addEventListener('popstate', e => {
  const id = e.state?.id || location.hash.slice(1) || 'home';
  go(id, { push: false, restore: true });
});
// The router restores scroll itself (go(), restoreScroll); the browser's
// own attempt fires before the topic is loaded and lands in the wrong place.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.addEventListener('pagehide', () => saveScroll(current));

function boot() {
  buildSidebar();
  initChrome();
  initKeys();
  initToc();
  initScrollProgress();
  applyTheme(document.documentElement.getAttribute('data-theme') || 'dark');
  const navType = performance.getEntriesByType?.('navigation')?.[0]?.type;
  go(location.hash.slice(1) || 'home', { push: false, focus: false, restore: navType === 'reload' || navType === 'back_forward' });

  // Build the search index when the browser is idle, so the first
  // Ctrl+K is instant without costing anything on first paint.
  const idle = window.requestIdleCallback || (fn => setTimeout(fn, 4000));
  idle(() => buildIndex());
}

document.readyState === 'loading'
  ? document.addEventListener('DOMContentLoaded', boot)
  : boot();

/* Legacy globals: topic HTML calls nav(...) in 114 places, plus a few
   diagrams call runCode/resetCode/updateProgressUI. Keep them working. */
window.nav = (id) => go(id);
window.runCode = runCode;
window.resetCode = resetCode;
window.resetProgress = resetProgress;
window.updateProgressUI = paintProgress;
window.toggleTheme = toggleTheme;
window.toggleSidebar = toggleSidebar;
window.toggleMobileSidebar = toggleMobileSidebar;
