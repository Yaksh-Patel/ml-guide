/* ==========================================================
   app.js — router, generated navigation, search, progress.

   Everything structural is derived from topics.js, so adding a
   topic never means editing markup in more than one place.
   ========================================================== */

import { GROUPS, TOPICS, BY_ID, ORDER, TOTAL, N_TOPICS, N_MAPS, HOME, PATHS } from './topics.js';
import { renderMath, highlight, looksLikeMath, loadCodeMirror, loadPyodide_, prefetch, edgeFade } from './lazy.js';
import { initFrame, paintFrame } from './frame.js';   // topic page frame (chunk 8)
import { initDeep, revealHit } from './deep.js';       // folded derivations (chunk 9)
import { getActivePath, setActivePath, pathStep, firstUnreadOnPath } from './paths.js'; // active reading path (wave 4, H1)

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

/* `origin` is the element that asked (end-of-topic button, top-bar pill), so the
   group-complete confetti starts there. Celebration in celebrate(). */
function setRead(id, done, origin = null) {
  const p = getProgress();
  const was = !!p[id];
  if (done) p[id] = Date.now(); else delete p[id];
  store.set(PROGRESS_KEY, JSON.stringify(p));
  paintProgress();
  if (done && !was) celebrate(id, origin);
  else if (!done && was) announce('Marked unread');
}

/* One polite live region for status messages (marked read, copied). */
function announce(msg) {
  let r = $('#live-status');
  if (!r) {
    document.body.insertAdjacentHTML('beforeend', '<div id="live-status" class="sr-only" aria-live="polite"></div>');
    r = $('#live-status');
  }
  r.textContent = '';
  setTimeout(() => { r.textContent = msg; }, 30);
}

/* Restart a one-shot CSS animation class on an element. */
function replay(el, cls) {
  if (!el) return;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
}

/* Marking a topic read (owner default 4): the tick draws, the sidebar dot pops
   in, the "n / 55 read" count bumps; when that completes a group, its icon
   pulses once and ~18 pieces of confetti in the group colour fall for 900 ms.
   Nothing here runs under reduced motion; the announcement always does. */
function celebrate(id, origin) {
  const t = BY_ID[id];
  if (!t) return;
  const g = GROUPS.find(x => x.id === t.group);
  const p = getProgress();
  const groupDone = g && g.topics.every(x => p[x.id]);
  const allDone = ORDER.every(x => p[x]);
  announce(allDone ? `Marked read. All ${TOTAL} pages read.`
    : groupDone ? `Marked read. ${g.label} complete.` : 'Marked read');
  if (!MOTION) return;
  replay($(`.sb-item[data-topic-id="${id}"] .read-dot`), 'dot-pop');
  replay($('#progress-label'), 'count-bump');
  replay($('#tb-read-btn'), 'tick-draw');
  const end = $(`#sec-${id} > .topic-end`);
  if (end) replay($('.te-done', end), 'tick-draw');
  if (groupDone) {
    replay($(`.sb-gl[data-grp-id="${g.id}"] .grp-icon`), 'grp-pulse');
    confetti(origin?.isConnected ? origin : end?.offsetParent ? $('.te-primary', end) : $('#tb-read-btn'), g.id);
  }
}

function confetti(from, groupId) {
  const box = from?.getBoundingClientRect?.();
  if (!box || !box.width) return;
  const host = document.createElement('div');
  host.className = 'confetti';
  host.setAttribute('aria-hidden', 'true');
  host.dataset.group = groupId;   // --grp (style.css §1)
  host.style.left = (box.left + box.width / 2) + 'px';
  host.style.top = (box.top + box.height / 2) + 'px';
  for (let i = 0; i < 18; i++) {
    const a = (-90 + (i / 17 - .5) * 150) * Math.PI / 180, v = 70 + Math.random() * 70;
    const s = document.createElement('i');
    s.style.setProperty('--dx', (Math.cos(a) * v).toFixed(0) + 'px');
    s.style.setProperty('--dy', (Math.sin(a) * v).toFixed(0) + 'px');
    s.style.setProperty('--r', ((Math.random() - .5) * 540).toFixed(0) + 'deg');
    s.style.animationDelay = (Math.random() * 90).toFixed(0) + 'ms';
    if (i % 3 === 1) s.className = 'c2';
    if (i % 3 === 2) s.className = 'c3';
    host.appendChild(s);
  }
  document.body.appendChild(host);
  setTimeout(() => host.remove(), 1200);
}

/* Reset is two steps on the page, not a system dialog (critique H19): the
   first press arms the Reset button ("Yes, clear 15 read marks", data-armed)
   and puts a Cancel beside it; a second press clears. It disarms on Cancel,
   Escape, focus leaving both, or after 8 s. The markup needs only one
   button[data-act="reset"] (00-home.html); Cancel reuses its class.
   The active reading path is kept: it is a choice of what to read next, not
   progress, and with the marks gone the Continue tile simply starts that path
   again from its first topic. */
let resetTimer = 0;
function resetProgress(btn = $('#sec-home [data-act="reset"]')) {
  if (!btn) return;   // only from the button: nothing clears without the second press
  const cancelOf = () => btn.nextElementSibling?.matches('[data-act="reset-cancel"]') ? btn.nextElementSibling : null;
  const disarm = () => {
    clearTimeout(resetTimer);
    if (!btn.dataset.armed) return;
    btn.textContent = btn.dataset.label || 'Reset progress';
    delete btn.dataset.armed;
    cancelOf()?.remove();
  };
  if (!btn.dataset.armed) {
    const n = ORDER.filter(id => getProgress()[id]).length;
    if (!n) { announce('Nothing to clear: no page is marked read'); return; }
    const marks = `${n} read mark${n === 1 ? '' : 's'}`;
    btn.dataset.label = btn.textContent.trim();
    btn.dataset.armed = '1';
    btn.textContent = `Yes, clear ${marks}`;
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = btn.className;
    cancel.dataset.act = 'reset-cancel';
    cancel.textContent = 'Cancel';
    btn.after(cancel);
    cancel.addEventListener('click', () => { disarm(); btn.focus(); });
    if (!btn.dataset.wired) {   // once per button: Escape and focus leaving disarm
      btn.dataset.wired = '1';
      btn.addEventListener('keydown', e => { if (e.key === 'Escape' && btn.dataset.armed) { e.stopPropagation(); resetProgress.disarm?.(); } });
      btn.addEventListener('focusout', e => { if (btn.dataset.armed && e.relatedTarget && e.relatedTarget !== cancelOf()) resetProgress.disarm?.(); });
    }
    cancel.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); disarm(); btn.focus(); } });
    cancel.addEventListener('focusout', e => { if (e.relatedTarget && e.relatedTarget !== btn) disarm(); });
    resetProgress.disarm = disarm;
    resetTimer = setTimeout(disarm, 8000);
    announce(`Clear ${marks}? Press again to confirm, or Cancel.`);
    return;
  }
  disarm();
  store.set(PROGRESS_KEY, '{}');
  paintProgress();
  announce('Reading progress cleared');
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
  const hp  = $('#home-pct');            if (hp) hp.textContent = pct + '%';   // sidebar; lost in 23f1c29
  const hpl = $('.home-pct-label');      if (hpl) hpl.textContent = pct + '%';
  const hpi = $('#home-progress-count'); if (hpi) hpi.textContent = `${done} of ${TOTAL} pages`;
  const arc = $('#home-ring-arc');       // r = 21, so the circumference is 2π·21
  if (arc) {
    arc.style.strokeDashoffset = String(2 * Math.PI * 21 * (1 - done / TOTAL));
    // a zero-length arc with round caps still paints a dot: hide it at 0%
    arc.style.visibility = done ? '' : 'hidden';
  }

  // home: tiles, paths, chips, grid, map and the Progress tab
  paintHome(p, done);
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
  if (current && BY_ID[current]) paintFrame(document.getElementById('sec-' + current), isRead);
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
/* PLAN-v2 *Home page*: a compact header, three tiles (Continue, Your progress,
   Reading paths), then one thing at a time in a tab strip: Paths · Map ·
   All topics · Progress. Everything is generated from topics.js (GROUPS,
   PATHS); 00-home.html holds the frame and the mount points. */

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

const CHECK = '<svg aria-hidden="true"><use href="#i-check"/></svg>';
const fmtMins = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
/* "20 topics + 5 maps": a path's size, maps counted apart (Algorithm Map pages are
   not topics). One wording for the path card and the Reading paths tile. */
const pathSize = ts => {
  const nMaps = ts.filter(t => t.group === 'maps').length;
  return `${ts.length - nMaps} topics${nMaps ? ` + ${nMaps} map${nMaps > 1 ? 's' : ''}` : ''}`;
};
const pathTopics = pa => pa.topics.map(id => BY_ID[id]).filter(Boolean);
/* n read, of, and the first unread topic (null when the path is done). */
function pathStats(pa, p) {
  const ts = pathTopics(pa);
  return { n: ts.filter(t => p[t.id]).length, of: ts.length, next: ts.find(t => !p[t.id]) || null, first: ts[0] };
}
/* A topic's short name for a narrow row (H12), the full title for screen
   readers; the row's `title` carries it for the pointer. */
const shortName = t => t.short && t.short !== t.title
  ? `<span aria-hidden="true">${escapeHtml(t.short)}</span><span class="sr-only">${escapeHtml(t.title)}</span>`
  : escapeHtml(t.title);
/* The Follow button: its words carry the state (no aria-pressed, whose name
   must not change), with the path's name for screen readers. */
const followHtml = (pa, on) => on
  ? `${CHECK}<span class="hpf-l"><span class="hpf-on">Following</span><span class="hpf-stop" aria-hidden="true">Stop following</span></span><span class="sr-only"> ${escapeHtml(pa.title)}. Press to stop following</span>`
  : `<span class="hpf-l"><span class="hpf-on">Follow this path</span></span><span class="sr-only">: ${escapeHtml(pa.title)}</span>`;

function buildHome() {
  const sec = $('#sec-home');
  if (!sec || sec.dataset.built) return;
  sec.dataset.built = '1';

  const art = $('#home-hero-art');
  if (art) {
    art.innerHTML = heroNetwork();
    // its 34 loops pause while the header is off screen (or hidden on phones): .hn-paused
    if ('IntersectionObserver' in window)
      new IntersectionObserver(([en]) => art.classList.toggle('hn-paused', !en.isIntersecting)).observe(art);
  }
  const nt = $('#home-n-topics'); if (nt) nt.textContent = String(N_TOPICS);
  const nm = $('#home-n-maps');   if (nm) nm.textContent = String(N_MAPS);

  // Tile: one thin bar per group (height = share read), in reading order. Each bar
  // opens All topics at its group; hover or focus names it in the line above.
  const bars = $('#home-grp-bars');
  if (bars) {
    bars.innerHTML = GROUPS.map((g, i) => `
    <li><a class="tpb" href="#home/all/${g.id}" data-group="${g.id}" style="--i:${i}"><span class="tpb-fill"></span></a></li>`).join('');
    const sub = $('#home-groups-done');
    const name = e => { const b = e.target.closest?.('.tpb'); if (b && sub) { sub.textContent = b.getAttribute('aria-label'); sub.classList.add('tprog-sub-grp'); } };
    const back = () => { if (sub) { sub.textContent = sub.dataset.def || ''; sub.classList.remove('tprog-sub-grp'); } };
    bars.addEventListener('pointerover', name);
    bars.addEventListener('focusin', name);
    bars.addEventListener('pointerleave', back);
    bars.addEventListener('focusout', e => { if (!e.relatedTarget?.closest?.('.tpb')) back(); });
  }

  // Tile: each path's name and n / m; opens the Paths tab at that path. The path
  // being followed (paths.js) is marked; a change there repaints the tiles at once.
  const plist = $('#home-path-list');
  if (plist) plist.innerHTML = PATHS.map(pa => `
    <li><a class="tpath" href="#home/paths/${pa.id}" data-path="${pa.id}">
      <span class="tpath-name">${escapeHtml(pa.title)}</span>
      <span class="tpath-n"></span>
      <span class="tpath-bar" aria-hidden="true"><span class="tpath-fill"></span></span>
    </a></li>`).join('');
  window.addEventListener('ml-path-change', () => {
    paintProgress();
    if (MOTION) replayFor($('#home-continue'), 'hc-swap', 700);   // the new next topic slides in
  });

  // Paths tab: one card per path, its topics as a numbered route. Folded, a
  // card shows PATH_WINDOW stops around the reader (packPaths); "Show all"
  // opens it, and so does arriving by #home/paths/<id> (setHomeTab). Phones
  // fold a card to its header (style.css). Follow sets the active path (paths.js).
  const paths = $('#home-paths-mount');
  if (paths) paths.innerHTML = PATHS.map((pa, k) => {
    const ts = pathTopics(pa);
    const mins = ts.reduce((s, t) => s + (t.time || 0), 0);
    const size = `${pathSize(ts)} · ${fmtMins(mins)}`;
    return `
    <article class="hpath${ts.length <= PATH_WINDOW ? ' hpath-short' : ''}" id="path-${pa.id}" data-path="${pa.id}" style="--i:${k}" aria-labelledby="path-${pa.id}-h">
      <div class="hpath-head">
        <h3 class="hpath-name" id="path-${pa.id}-h">${escapeHtml(pa.title)}</h3>
        <p class="hpath-blurb">${escapeHtml(pa.blurb || '')}</p>
        <div class="hpath-meta"><span class="hpath-count"></span><span>${size}</span></div>
        <span class="hpath-bar" aria-hidden="true"><span class="hpath-fill"></span></span>
      </div>
      <ol class="hpath-list" id="path-${pa.id}-list">${ts.map((t, i) => `
        <li><a class="hpath-item" href="#${t.id}" data-topic-id="${t.id}" data-group="${t.group}" style="--i:${i}"${t.short && t.short !== t.title ? ` title="${escapeHtml(t.title)}"` : ''}>
          <span class="hpi-n">${i + 1}</span><span class="hpi-t">${shortName(t)}</span>
          <span class="hpi-m">${t.time} min</span><span class="sr-only hpi-sr"></span>
        </a></li>`).join('')}
      </ol>
      <div class="hpath-ctl">
        <button class="hpath-toggle" type="button" aria-expanded="false" aria-controls="path-${pa.id}-list"><span class="sr-only">${escapeHtml(pa.title)}: </span><span class="hpath-toggle-l">Show all ${ts.length}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <button class="hpath-follow" type="button" data-path="${pa.id}" data-on="false">${followHtml(pa, false)}</button>
      </div>
      <a class="hpath-go" href="#${ts[0]?.id || 'home'}"></a>
    </article>`;
  }).join('');
  if (paths) {
    paths.addEventListener('click', e => {
      const f = e.target.closest('.hpath-follow');
      if (f) {
        const pa = PATHS.find(x => x.id === f.dataset.path);
        const on = getActivePath()?.id === pa.id;
        setActivePath(on ? null : pa.id);   // fires ml-path-change -> paintProgress -> paintPathFollow
        announce(on ? `Stopped following ${pa.title}. Continue goes back to book order.`
                    : `Following ${pa.title}. Continue and the button at the end of each topic now go along it.`);
        return;
      }
      const b = e.target.closest('.hpath-toggle');
      if (b) setPathOpen(b.closest('.hpath'), b.getAttribute('aria-expanded') !== 'true');
    });
    // ml-path-change repaints through paintProgress -> paintHome -> paintPathFollow (tile listener above)
    paintPathFollow();
  }

  // All topics tab: the group filter, then every group (a compact index when
  // "All" is chosen, one group's cards otherwise; applyFilter). One row of
  // chips: a group chip shows its icon and count, and its name only when
  // pressed (style.css; the name stays for screen readers and in `title`).
  const filter = $('#home-filter');
  if (filter) {
    filter.innerHTML =
      `<button class="hf-chip" type="button" data-filter="all" aria-pressed="true"><span class="hf-name hf-all">All</span><span class="hf-n">${TOTAL}</span></button>` +
      GROUPS.map(g => `<button class="hf-chip" type="button" data-filter="${g.id}" data-group="${g.id}" aria-pressed="false" title="${escapeHtml(g.label)}">${ico(g.icon)}<span class="hf-name">${escapeHtml(g.label)}</span><span class="hf-n"></span></button>`).join('');
    edgeFade(filter);   // fade the edge with more chips behind it (.xs-l / .xs-r)
  }

  const grid = $('#home-grid-mount');
  if (grid) {
    grid.innerHTML = GROUPS.map(g => `
      <div class="home-grp" data-group="${g.id}">
        <div class="grp-label">
          ${ico(g.icon)}<a class="hg-name" href="#home/all/${g.id}">${g.label}</a>
          <span class="hg-count"></span>
          <span class="hg-bar" aria-hidden="true"><span class="hg-fill"></span></span>
          <button class="hg-toggle" type="button" aria-expanded="false" aria-controls="hg-${g.id}" aria-label="${g.label}: show topics">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
          </button>
        </div>
        <div class="home-grid" id="hg-${g.id}">
          ${g.topics.map((t, i) => `
            <a class="ht" href="#${t.id}" data-topic-id="${t.id}" style="--i:${i}">
              <div class="ht-header">
                <span class="hn">${t.num}</span>
                <span class="htime">${t.time} min</span>
                <span class="ht-check" title="Read">${CHECK}</span>
              </div>
              <div class="hname">${t.title}</div>
              ${t.blurb ? `<div class="hsub">${t.blurb}</div>` : ''}
              ${t.prereqs.length
                ? `<div class="hpre">After ${t.prereqs.map(p => BY_ID[p]?.short || p).join(', ')}</div>`
                : ''}
            </a>`).join('')}
        </div>
      </div>`).join('');
    // Phones (style.css §7): in the index each group folds to its header and
    // bar; the toggle only exists there.
    grid.addEventListener('click', e => {
      const b = e.target.closest('.hg-toggle');
      if (b) setHomeGroupOpen(b.closest('.home-grp'), b.getAttribute('aria-expanded') !== 'true');
    });
    applyFilter(null);
  }

  // Map tab: one line per group, one stop per topic, filled when read
  const map = $('#topic-map-mount');
  if (map) {
    map.innerHTML = GROUPS.map(g => `
      <div class="tmap-row" data-group="${g.id}">
        <div class="tmap-label">${ico(g.icon)}<span class="tmap-name">${g.label}</span><span class="tmap-count"></span></div>
        <div class="tmap-nodes">
          ${g.topics.map(t =>
            `<a class="tmap-node" href="#${t.id}" data-topic-id="${t.id}" aria-label="${t.num} ${escapeHtml(t.title)}" style="--i:${ORDER.indexOf(t.id)}"><span>${t.num}</span></a>`
          ).join('')}
        </div>
      </div>`).join('');
    initMapPreview(map);
  }

  // Progress tab: a row per group: its name, the next unread topic (the row's
  // link, paintHome), a bar, n / m and the minutes left in the group.
  const prog = $('#home-prog-mount');
  if (prog) prog.innerHTML = GROUPS.map((g, i) => `
    <li class="hprog-row" data-group="${g.id}" style="--i:${i}">
      <span class="hprog-name">${ico(g.icon)}<span class="hprog-label">${escapeHtml(g.label)}</span></span>
      <a class="hprog-next" href="#home/all/${g.id}"></a>
      <span class="hprog-bar" aria-hidden="true"><span class="hprog-fill"></span></span>
      <span class="hprog-n"></span>
      <span class="hprog-left"></span>
    </li>`).join('');

  initHomeTabs(sec);
}

/* Home tab strip: Paths · Map · All topics · Progress, the WAI-ARIA tabs
   pattern (arrow keys, Home / End, roving tabindex, automatic activation)
   with a sliding underline (SQL Atlas's tabstrip: --ink-x / --ink-w on the
   strip, data-ink "on" once placed and "slide" a frame later, so the first
   placement does not animate).

   State lives in the URL: #home (Paths), #home/paths/<path id>, #home/map,
   #home/all, #home/all/<group id>, #home/progress. Switching a tab, a filter
   or following a link inside home REPLACES the history entry (tabs are views
   of one page, as in SQL Atlas, so Back leaves home instead of stepping
   through tabs); arriving from another page (breadcrumb, a typed URL) pushes
   like any navigation, and reload or Back lands on the same tab. */
const HOME_TABS = ['paths', 'map', 'all', 'progress'];
let homeView = { tab: 'paths', sub: null };
let homeAllSub = null;   // the last group chosen under All topics, kept for the tab

function parseHomeRoute(name) {
  const [tab, sub = null, ...rest] = (name || '').split('/');
  if (!name) return { tab: 'paths', sub: null, bad: false };
  if (!HOME_TABS.includes(tab)) return { tab: 'paths', sub: null, bad: true };
  const okSub = !sub
    || (tab === 'paths' && PATHS.some(p => p.id === sub))
    || (tab === 'all' && GROUPS.some(g => g.id === sub));
  return { tab, sub: okSub ? sub : null, bad: !okSub || rest.length > 0 };
}
const homeHash = ({ tab, sub }) => tab === 'paths' && !sub ? 'home' : `home/${tab}${sub ? '/' + sub : ''}`;

/* Select a tab from a route ('all/trees', 'map', null for the default). An
   unknown tab falls back to Paths and the URL is corrected. Returns the hash.
   arrive: go() is bringing the reader to home (a new visit); a tab, chip or
   in-home link passes false (selectHomeRoute).

   Motion (owner decision 4): each panel's entrance choreography plays once
   per visit; after that a switch is a quick 160 ms rise (.tab-in-quick). On
   arrival homeEntrance() plays the open panel's, so every panel starts the
   visit unseen except that one. */
function setHomeTab(name, { arrive = true } = {}) {
  const r = parseHomeRoute(name);
  const prev = homeView;
  homeView = r;
  const hash = homeHash(r);
  if (r.bad) history.replaceState({ id: hash }, '', '#' + hash);
  const sec = $('#sec-home');
  if (!sec) return hash;
  const panel = $(`#panel-${r.tab}`, sec);
  if (arrive) {
    $$('.tab-panel', sec).forEach(pn => { delete pn.dataset.seen; });
    if (panel) panel.dataset.seen = '1';
  } else if (MOTION && panel && (prev.tab !== r.tab || (r.tab === 'all' && prev.sub !== r.sub))) {
    panelIn(panel);   // before it is unhidden, so a stale class cannot restart
  }
  $$('[role="tab"]', sec).forEach(t => {
    const on = t.dataset.tab === r.tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  $$('.tab-panel', sec).forEach(pn => { pn.hidden = pn.dataset.tab !== r.tab; });
  if (r.tab === 'all') { homeAllSub = r.sub; applyFilter(r.sub); }
  if (r.tab === 'paths') {
    if (r.sub) setPathOpen($('#path-' + r.sub), true);
    packPaths();
  }
  placeInk();
  return hash;
}

/* A panel being shown inside a visit. CSS animations restart whenever an
   element goes from display:none to shown, so a class left on a panel (or
   the map's .tmap-anim, which homeEntrance() leaves on) would replay the
   whole choreography: take them off for a panel already seen. */
function panelIn(panel) {
  const map = panel.dataset.tab === 'map' ? $('#topic-map-mount') : null;
  if (!panel.dataset.seen) {
    panel.dataset.seen = '1';
    replayFor(panel, 'tab-in');
    if (map) replayFor(map, 'tmap-anim', 2400);   // read stops fill, then the next stop pulses (ends 2.2 s)
  } else {
    panel.classList.remove('tab-in');
    map?.classList.remove('tmap-anim');
    replayFor(panel, 'tab-in-quick', 220);
  }
}

/* A tab, chip or in-home link was used: select, then replace the URL. */
function selectHomeRoute(route) {
  const hash = setHomeTab(route, { arrive: false });
  if (location.hash.slice(1) !== hash) history.replaceState({ id: hash }, '', '#' + hash);
}
const routeForTab = tab => tab === 'all' && homeAllSub ? `all/${homeAllSub}` : tab === 'paths' ? null : tab;

/* Bring the chosen view on screen. With focus, focus follows (the path
   card's name, else the selected tab). Scrolls only when it has to, so the
   same URL gives the same page at any window height:
   - a path card (#home/paths/<id>): unless it is wholly on screen; it flashes;
   - a group under All topics (#home/all/<id>) reached from elsewhere: the
     strip goes to the top, so the group's cards are what you see;
   - otherwise the strip, only when it is not on screen (above the bar, or
     too low to show any of its panel), and never on first load (via
     'load') or for a corrected bad URL: the header and tiles stay.
   via: 'load' (boot), 'link' (go() from another page), 'home' (a link
   inside home, openHomeRoute). go() passes only focus, and the boot is its
   one call without focus, hence the default. */
function showHomeView({ focus = false, via = focus ? 'link' : 'load' } = {}) {
  const sec = $('#sec-home');
  if (!sec) return false;
  const card = homeView.tab === 'paths' && homeView.sub ? $('#path-' + homeView.sub) : null;
  const target = card || $('.home-tabs', sec);
  if (!target) return false;
  const { top, bottom } = target.getBoundingClientRect();
  const vh = window.innerHeight;
  const move = card ? top < 56 || bottom > vh
    : homeView.bad ? false
    : homeView.sub && via !== 'home' ? top < 56 || top > 120
    : via === 'load' ? false
    : top < 56 || top > vh - 140;
  if (move) {
    window.scrollTo({ top: Math.max(0, top + window.scrollY - 72), behavior: MOTION ? 'smooth' : 'instant' });
  }
  if (card && MOTION) replayFor(card, 'hpath-hit', 1500);
  if (focus) {
    const el = card ? $('.hpath-name', card) : $('[role="tab"][aria-selected="true"]', sec);
    if (el) { if (card) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); }
  }
  return true;
}
function openHomeRoute(route) {
  selectHomeRoute(route);
  showHomeView({ focus: true, via: 'home' });
}

/* The underline: offset and width of the selected tab, as CSS variables. */
function placeInk(strip = $('#sec-home .tabstrip')) {
  const on = strip && $('[role="tab"][aria-selected="true"]', strip);
  if (!on || !on.offsetWidth) return;
  strip.style.setProperty('--ink-x', on.offsetLeft + 'px');
  strip.style.setProperty('--ink-w', on.offsetWidth + 'px');
  if (!strip.dataset.ink) {
    strip.dataset.ink = 'on';
    requestAnimationFrame(() => requestAnimationFrame(() => { strip.dataset.ink = 'slide'; }));
  }
  // a strip wider than the screen scrolls the tab into view sideways only
  // (scrollIntoView would also scroll the page to an off-screen strip)
  if (strip.scrollWidth > strip.clientWidth) {
    const l = on.offsetLeft, r = l + on.offsetWidth, x = strip.scrollLeft, w = strip.clientWidth;
    const to = l < x ? l - 8 : r > x + w ? r - w + 8 : null;
    if (to !== null) strip.scrollTo({ left: to, behavior: MOTION ? 'smooth' : 'instant' });
  }
}

function initHomeTabs(sec) {
  const strip = $('.tabstrip', sec);
  if (strip) {
    strip.addEventListener('click', e => {
      const t = e.target.closest('[role="tab"]');
      if (t) selectHomeRoute(routeForTab(t.dataset.tab));
    });
    strip.addEventListener('keydown', e => {
      const tabs = $$('[role="tab"]', strip);
      const i = tabs.indexOf(e.target.closest('[role="tab"]'));
      if (i < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
      const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (k === undefined) return;
      e.preventDefault();   // initKeys leaves a handled key alone (← / → also page topics)
      const t = tabs[(k + tabs.length) % tabs.length];
      t.focus();   // first: its own scroll-into-view would cut placeInk's smooth sideways scroll short
      selectHomeRoute(routeForTab(t.dataset.tab));
    });
    // a resize, the web font arriving or a label change all move the underline
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => placeInk(strip));
      ro.observe(strip);
      $$('[role="tab"]', strip).forEach(t => ro.observe(t));
    }
    // a font swap can move a tab without resizing the one observed first
    document.fonts?.ready.then(() => placeInk(strip));
    document.fonts?.addEventListener?.('loadingdone', () => placeInk(strip));
  }
  $('#home-filter')?.addEventListener('click', e => {
    const c = e.target.closest('.hf-chip');
    if (c) selectHomeRoute(c.dataset.filter === 'all' ? 'all' : 'all/' + c.dataset.filter);
  });
  sec.addEventListener('click', e => { if (e.target.closest('[data-act="reset"]')) resetProgress(); });
}

/* All topics: null = every group as a compact index; a group id = that
   group's cards. The chips say which is showing (aria-pressed); the pressed
   chip is scrolled into the row's view (sideways only: the page never moves). */
function applyFilter(sub) {
  const grid = $('#home-grid-mount');
  if (!grid) return;
  grid.classList.toggle('hg-index', !sub);
  $$('.home-grp', grid).forEach(g => { g.hidden = !!sub && g.dataset.group !== sub; });
  const row = $('#home-filter');
  $$('.hf-chip', row || undefined).forEach(c => c.setAttribute('aria-pressed', String(c.dataset.filter === (sub || 'all'))));
  const on = row && $('.hf-chip[aria-pressed="true"]', row);
  if (on && row.scrollWidth > row.clientWidth) {
    // after the pressed chip has grown to show its name
    requestAnimationFrame(() => {
      const l = on.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft, r = l + on.offsetWidth, pad = 48;
      const x = l - pad < row.scrollLeft ? l - pad : r + pad > row.scrollLeft + row.clientWidth ? r + pad - row.clientWidth : row.scrollLeft;
      row.scrollTo({ left: Math.max(0, x), behavior: MOTION ? 'smooth' : 'instant' });
    });
  }
}

/* Paths: a folded card shows a window of PATH_WINDOW stops, the last one read
   before the reader's next stop, the next stop and the ones after it (H4,
   decision 2); stops outside it get .hpi-out and hide until the card opens.
   --i restarts at the window so the tab's row stagger starts at once. The
   cards sit in a plain grid, so visual and Tab order are both PATHS order.
   Also called by setHomeTab() when the Paths tab shows. */
const PATH_WINDOW = 5;
function packPaths(p = getProgress()) {
  $$('#home-paths-mount .hpath').forEach(card => {
    const items = $$('.hpath-item', card);
    const next = items.findIndex(a => !p[a.dataset.topicId]);
    const start = Math.max(0, Math.min(next < 0 ? 0 : next - 1, items.length - PATH_WINDOW));
    const open = card.classList.contains('hpath-open');
    items.forEach((a, i) => {
      a.parentElement.classList.toggle('hpi-out', i < start || i >= start + PATH_WINDOW);
      a.style.setProperty('--i', String(open ? i : Math.max(0, i - start)));
    });
  });
}
function setPathOpen(card, open) {
  if (!card) return;
  card.classList.toggle('hpath-open', open);
  const b = $('.hpath-toggle', card);
  if (b) {
    b.setAttribute('aria-expanded', String(open));
    const l = $('.hpath-toggle-l', b);
    if (l) l.textContent = open ? 'Show less' : `Show all ${$$('.hpath-item', card).length}`;
  }
  packPaths();
}
/* The followed path's card is marked and its button says Following. */
function paintPathFollow() {
  const id = getActivePath()?.id || null;
  PATHS.forEach(pa => {
    const card = $(`#home-paths-mount .hpath[data-path="${pa.id}"]`);
    if (!card) return;
    const on = pa.id === id;
    card.classList.toggle('hpath-active', on);
    const b = $('.hpath-follow', card);
    if (b && b.dataset.on !== String(on)) { b.dataset.on = String(on); b.innerHTML = followHtml(pa, on); }
  });
}

/* Like replay(), but on a timer: the class drives staggered animations on
   children, whose animationend events would otherwise end it early. */
const replayTimers = new WeakMap();
function replayFor(el, cls, ms = 1400) {
  if (!el) return;
  clearTimeout(replayTimers.get(el));
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  replayTimers.set(el, setTimeout(() => el.classList.remove(cls), ms));
}

function setHomeGroupOpen(grp, open) {
  if (!grp) return;
  grp.classList.toggle('hg-open', open);
  const b = $('.hg-toggle', grp);
  if (b) {
    b.setAttribute('aria-expanded', String(open));
    b.setAttribute('aria-label', `${$('.hg-name', grp)?.textContent}: ${open ? 'hide' : 'show'} topics`);
  }
}

/* Read state on home: tiles, path cards, filter chips, grid, map, progress tab. */
function paintHome(p, done) {
  if (!$('#sec-home')) return;
  $$('.hpath-item[data-topic-id]').forEach(el => {
    const r = !!p[el.dataset.topicId];
    el.classList.toggle('hpi-read', r);
    const sr = $('.hpi-sr', el); if (sr) sr.textContent = r ? ', read' : '';
  });

  let complete = 0;
  GROUPS.forEach(g => {
    const n = g.topics.filter(t => p[t.id]).length, of = g.topics.length, pct = n / of * 100;
    const say = `${g.label}: ${n} of ${of} read`;
    if (n === of) complete++;
    const hg = $(`.home-grp[data-group="${g.id}"]`);
    if (hg) {
      $('.hg-count', hg).textContent = `${n} / ${of} read`;
      $('.hg-fill', hg).style.width = pct + '%';
    }
    const row = $(`.tmap-row[data-group="${g.id}"] .tmap-count`);
    if (row) row.textContent = `${n}/${of}`;
    const chip = $(`.hf-chip[data-filter="${g.id}"] .hf-n`);
    if (chip) chip.textContent = `${n}/${of}`;
    const bar = $(`.tpb[data-group="${g.id}"]`);
    if (bar) {
      bar.setAttribute('aria-label', say);
      bar.classList.toggle('tpb-done', n === of);
      $('.tpb-fill', bar).style.height = pct + '%';
    }
    const pr = $(`.hprog-row[data-group="${g.id}"]`);
    if (pr) {
      // the row's link is the group's next unread topic; a finished group links to its topics
      const next = g.topics.find(t => !p[t.id]);
      const left = g.topics.reduce((m, t) => m + (p[t.id] ? 0 : t.time || 0), 0);
      pr.classList.toggle('hprog-done', n === of);
      $('.hprog-fill', pr).style.width = pct + '%';
      $('.hprog-n', pr).innerHTML = `${n} / ${of}<span class="sr-only"> read</span>`;
      $('.hprog-left', pr).textContent = next ? `${fmtMins(left)} left` : 'Done';
      const a = $('.hprog-next', pr);
      a.href = next ? '#' + next.id : `#home/all/${g.id}`;
      a.innerHTML = next
        ? `<span class="hprog-next-k">${n ? 'Next' : 'Start'}</span> <span class="hprog-next-t">${escapeHtml(next.title)}</span>`
        : `<span class="hprog-next-k">All read</span> <span class="hprog-next-t">See the ${of} topics</span>`;
    }
  });
  // Progress lead: time read and left (topics.js `time`), never a row of zeros
  const sum = $('#home-prog-sum');
  if (sum) {
    const mins = ORDER.reduce((a, id) => { const m = BY_ID[id]?.time || 0; a[p[id] ? 0 : 1] += m; return a; }, [0, 0]);
    sum.innerHTML = done === 0
      ? `About <strong>${fmtMins(mins[1])}</strong> of reading in ${TOTAL} pages. Nothing is marked read yet: press <span class="kbd">m</span> on a page, or use the button at its end.`
      : done === TOTAL
        ? `All ${TOTAL} pages read: <strong>${fmtMins(mins[0])}</strong> of reading. Next in the series: <a href="https://yaksh-patel.github.io/sql-atlas/">SQL Atlas</a>, to practise.`
        : `<strong>${fmtMins(mins[0])}</strong> read · <strong>${fmtMins(mins[1])}</strong> left · ${done} of ${TOTAL} pages${complete ? ` · ${complete} of ${GROUPS.length} groups complete` : ''}`;
  }
  // Tiles: nothing read yet swaps both dashboards for a welcome (data-fresh). Never
  // "0 of 12 groups complete": the reading time left until a group is finished.
  const tiles = $('#sec-home .home-tiles');
  if (tiles) tiles.toggleAttribute('data-fresh', done === 0);
  const minsAll = ORDER.reduce((s, id) => s + (BY_ID[id].time || 0), 0);
  const minsLeft = ORDER.reduce((s, id) => s + (p[id] ? 0 : BY_ID[id].time || 0), 0);
  const aboutH = m => m >= 90 ? `about ${Math.round(m / 60)} h` : fmtMins(m);
  const ft = $('#home-fresh-total');
  if (ft) ft.textContent = `${TOTAL} pages · ${aboutH(minsAll)} of reading`;
  const gd = $('#home-groups-done');
  if (gd) {
    gd.dataset.def = done === TOTAL ? `All ${GROUPS.length} groups complete`
      : `${complete ? `${complete} of ${GROUPS.length} groups complete · ` : ''}${aboutH(minsLeft)} left`;
    if (!gd.classList.contains('tprog-sub-grp')) gd.textContent = gd.dataset.def;
  }

  const active = getActivePath()?.id || null;
  PATHS.forEach(pa => {
    const s = pathStats(pa, p);
    const pct = s.of ? s.n / s.of * 100 : 0;
    const tile = $(`.tpath[data-path="${pa.id}"]`);
    if (tile) {
      tile.classList.toggle('tpath-done', s.n === s.of);
      tile.classList.toggle('tpath-active', pa.id === active);
      if (pa.id === active) tile.setAttribute('aria-current', 'true'); else tile.removeAttribute('aria-current');
      // fresh: what the path is (size and time), not "0 / 20"
      const ts = pathTopics(pa);
      const mins = ts.reduce((m, t) => m + (t.time || 0), 0);
      $('.tpath-n', tile).innerHTML = done === 0
        ? `${pathSize(ts)} · ${mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} h ${String(mins % 60).padStart(2, '0')}`}`
        : `${pa.id === active ? '<span class="tpath-tag">Following</span>' : ''}${s.n} / ${s.of}<span class="sr-only"> read</span>`;
      $('.tpath-fill', tile).style.width = pct + '%';
    }
    const card = $(`.hpath[data-path="${pa.id}"]`);
    if (!card) return;
    card.classList.toggle('hpath-done', s.n === s.of);
    $('.hpath-count', card).textContent = `${s.n} / ${s.of} read`;
    $('.hpath-fill', card).style.width = pct + '%';
    $$('.hpath-item.hpi-next', card).forEach(el => el.classList.remove('hpi-next'));
    if (s.next) $(`.hpath-item[data-topic-id="${s.next.id}"]`, card)?.classList.add('hpi-next');
    const goEl = $('.hpath-go', card);
    const t = s.next || s.first;
    if (goEl && t) {
      goEl.href = '#' + t.id;
      goEl.dataset.group = t.group;
      if (t.short && t.short !== t.title) goEl.title = t.title; else goEl.removeAttribute('title');
      goEl.innerHTML = `<span class="hpath-go-k">${s.next ? (s.n ? `Continue · stop ${pa.topics.indexOf(s.next.id) + 1} of ${s.of}` : 'Start this path') : 'Path complete · revisit'}</span>
        <span class="hpath-go-t">${shortName(t)}</span><svg aria-hidden="true"><use href="#i-chev-right"/></svg>`;
    }
  });
  packPaths(p);
  paintPathFollow();
}

/* Map preview: the card beside the stops (below them when the map is narrow)
   names the stop under the pointer or keyboard focus. By default it is a
   legend, not a third copy of the Continue tile. It repeats what each stop's
   aria-label says, so it is aria-hidden and out of the tab order, except
   after a first tap on a touch screen (initMapPreview), when it is the way in.
   `isDefault` paints the legend (paintContinue calls it with the Continue id). */
let continueId = null;
let mapSel = null;   // the stop a first tap selected (touch only)
const HOVERLESS = typeof window.matchMedia === 'function' && window.matchMedia('(hover: none)').matches;
function paintPreview(id, isDefault = false) {
  const box = $('#tmap-preview');
  if (!box) return;
  if (isDefault && mapSel) { id = mapSel.dataset.topicId; isDefault = false; }   // a repaint keeps a tapped stop
  const t = BY_ID[id];
  const chosen = !isDefault && t && mapSel?.dataset.topicId === id;
  // Same card already showing: leave it (re-rendering under a tap would eat the click)
  const prog = getProgress();
  const key = isDefault || !t ? `legend:${continueId}:${!!prog[continueId]}` : `${id}:${chosen}:${!!prog[id]}`;
  if (box.dataset.shown === key) return;
  box.dataset.shown = key;
  box.classList.toggle('tp-legend', isDefault || !t);
  box.classList.toggle('tp-chosen', !!chosen);
  if (chosen) { box.removeAttribute('aria-hidden'); box.tabIndex = 0; }
  else { box.setAttribute('aria-hidden', 'true'); box.tabIndex = -1; }
  if (isDefault || !t) {
    delete box.dataset.group;   // the accent (home)
    box.removeAttribute('href');
    box.classList.remove('tp-read');
    const next = BY_ID[continueId];
    box.innerHTML = `
      <span class="tp-kicker">Reading the map</span>
      <span class="tp-keys">
        <span class="tp-key"><i class="tp-dot" aria-hidden="true"></i>Not read yet</span>
        <span class="tp-key"><i class="tp-dot tp-dot-read" aria-hidden="true"></i>Read</span>
        ${next && !prog[next.id] ? `<span class="tp-key"><i class="tp-dot tp-dot-next" aria-hidden="true"></i>Up next: ${escapeHtml(next.short || next.title)}</span>` : ''}
      </span>
      <span class="tp-hint">${HOVERLESS ? 'Tap a stop to see it here; tap it again to open it.' : 'Point at a stop to see it here.'}</span>`;
    return;
  }
  const read = !!prog[id];
  box.dataset.group = t.group;
  box.href = '#' + id;
  box.classList.toggle('tp-read', read);
  const pre = t.prereqs.length ? ` · after ${t.prereqs.map(x => escapeHtml(BY_ID[x]?.short || x)).join(', ')}` : '';
  box.innerHTML = `
    <span class="tp-kicker">${read ? 'Read' : id === continueId ? 'Up next' : 'Not read yet'}</span>
    <span class="tp-num">${t.num}<span class="tp-grp">${ico(t.groupIcon)}${escapeHtml(t.groupLabel)}</span></span>
    <span class="tp-title">${escapeHtml(t.title)}</span>
    ${t.blurb ? `<span class="tp-blurb">${escapeHtml(t.blurb)}</span>` : ''}
    <span class="tp-meta">${t.time} min${pre}</span>
    <span class="tp-open">${chosen ? 'Open, or tap the stop again' : 'Open'} <svg aria-hidden="true"><use href="#i-chev-right"/></svg></span>`;
}
/* Mouse and keyboard: a stop is a link, the card follows the pointer / focus.
   Touch (owner decision 7): the first tap on a stop selects it (aria-current)
   and fills the card, which pins to the bottom of the screen; a second tap on
   the same stop, or a tap on the card, opens it. */
function initMapPreview(map) {
  const box = $('#tmap-preview');
  if (!box) return;
  const rest = () => mapSel ? paintPreview(mapSel.dataset.topicId) : paintPreview(continueId, true);
  const show = e => {
    if (e.pointerType === 'touch') return;   // touch selects on click instead
    const n = e.target.closest?.('.tmap-node');
    if (n) paintPreview(n.dataset.topicId);
  };
  const select = n => {
    if (mapSel) mapSel.removeAttribute('aria-current');
    mapSel = n;
    if (n) n.setAttribute('aria-current', 'true');
    rest();
  };
  let touchDown = false;
  map.addEventListener('pointerdown', e => { touchDown = e.pointerType === 'touch'; });
  map.addEventListener('click', e => {
    const n = e.target.closest('.tmap-node');
    const touch = touchDown;
    touchDown = false;
    if (!n || !touch || n === mapSel) return;   // mouse, keys, or the second tap: follow the link
    e.preventDefault();
    select(n);
  });
  map.addEventListener('pointerover', show);
  map.addEventListener('focusin', show);
  map.parentElement.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') rest(); });
  map.addEventListener('focusout', e => { if (!e.relatedTarget?.closest?.('.tmap-node')) rest(); });
  // leaving the tab or opening a topic clears the choice
  window.addEventListener('hashchange', () => { if (mapSel) select(null); });
}

/* Home "Continue reading". On an active path (paths.js): its first unread topic,
   with "Path · n / m" (read on that path) as the kicker. Otherwise, or
   once that path is finished: the last topic opened if it is unread, else the next
   unread topic after it, else the first unread topic. All read: onward to SQL Atlas,
   the next site in the series. The title is text; the button is the tile's only
   link and covers the whole tile (style.css, .hc-go::after). */
const SQL_ATLAS = 'https://yaksh-patel.github.io/sql-atlas/';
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
  const all = ORDER.every(x => p[x]);
  const ap = getActivePath();
  const apNext = firstUnreadOnPath(p);
  let id, kicker, lbl = 'Continue';
  if (apNext) {
    const n = ap.topics.filter(x => p[x]).length;   // n / m read, as on the path's card and tile row
    id = apNext; kicker = `${ap.title} · ${n} / ${ap.topics.length}`;
    if (!n) lbl = 'Start';
  }
  else if (last && !p[last]) { id = last; kicker = 'Continue reading'; }
  else if (last)        { id = unreadAfter(last); kicker = 'Up next'; }
  else                  { id = ORDER.find(x => !p[x]); kicker = 'Start here'; lbl = 'Start'; }
  if (ap && !apNext && !all) kicker = `${ap.title} done · up next`;
  if (!id) id = last || ORDER[0];   // all read: the map's preview still needs a topic
  const t = BY_ID[id];
  const kick = $('#home-continue-kicker');
  const tile = $('#home-continue');
  const meta = $('#home-continue-meta');
  const blurb = $('#home-continue-blurb');
  const btn = $('#home-continue-btn');
  const alt = $('#home-continue-alt');
  if (tile) tile.classList.toggle('hc-all', all);
  if (tile) tile.classList.toggle('hc-path', !!apNext);
  if (all) {
    kick.textContent = `All ${TOTAL} read`;
    link.textContent = 'Next: practise';
    if (tile) tile.dataset.group = 'home';
    if (meta) meta.innerHTML = `<span class="tile-step">02</span><span>SQL Atlas</span><span class="tile-dot" aria-hidden="true">·</span><span>the next in the Atlas series</span>`;
    if (blurb) blurb.textContent = 'SQL problems graded in your browser: the practice half of what you just read.';
    if (btn) {
      btn.href = SQL_ATLAS;
      btn.innerHTML = `<span class="hc-go-lbl">Go to SQL Atlas</span> <svg aria-hidden="true"><use href="#i-chev-right"/></svg>`;
    }
  } else {
    kick.textContent = kicker;
    link.innerHTML = `<span class="hc-num">${t.num}</span>${escapeHtml(t.title)}`;
    if (tile) tile.dataset.group = t.group;   // the tile takes the topic's group colour
    if (meta) meta.innerHTML = `${ico(t.groupIcon)}<span>${escapeHtml(t.groupLabel)}</span><span class="tile-dot" aria-hidden="true">·</span><span>${t.time} min</span>`;
    if (blurb) blurb.innerHTML = `${escapeHtml(t.blurb || '')}${t.prereqs.length
      ? `<span class="tile-after">After ${t.prereqs.map(x => escapeHtml(BY_ID[x]?.short || x)).join(', ')}</span>` : ''}`;
    if (btn) {
      btn.href = '#' + id;
      // "Start" until the reader has begun (the book or this path); "Continue" after.
      btn.innerHTML = `<span class="hc-go-lbl">${lbl}</span><span class="sr-only">: ${escapeHtml(t.title)}</span> <svg aria-hidden="true"><use href="#i-chev-right"/></svg>`;
    }
  }
  if (alt) alt.hidden = !all;

  // The next stop on the learning path is marked (it pulses once on arrival),
  // and is what the map's preview panel shows by default.
  continueId = id;
  $$('.tmap-node.tmap-next').forEach(n => n.classList.remove('tmap-next'));
  if (!all) $(`.tmap-node[data-topic-id="${id}"]`)?.classList.add('tmap-next');
  paintPreview(id, true);

  // Phones: open the grid group you are in, once; after that the reader decides.
  const grid = $('#home-grid-mount');
  if (grid && !grid.dataset.opened) {
    grid.dataset.opened = '1';
    setHomeGroupOpen($(`.home-grp[data-group="${t.group}"]`, grid), true);
  }
}

/* ═══════════════ MOTION ═══════════════ */

/* Blocks below the fold fade and rise once as they enter the viewport.
   Only blocks that start below the fold get .rv, so the first screen never
   waits; .rv hides nothing until JS has added it (style.css §2). */
/* Safety net (item 18c): nothing may depend on the observer to become visible.
   After REVEAL_SAFETY ms every block still waiting is shown, so a full-page
   capture, an archive or a preview service sees the whole page. A page that
   is not at the top when this runs (scroll restored on Back) skips the
   reveal altogether. */
let revealIO = null;
const REVEAL_SAFETY = 1500;
function reveal(section) {
  if (!MOTION || !section) return;
  revealIO ??= new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('rv-in');
    revealIO.unobserve(en.target);
  }), { rootMargin: '0px 0px -6% 0px' });
  const showAll = () => $$('.rv:not(.rv-in)', section).forEach(el => { el.classList.add('rv-in'); revealIO.unobserve(el); });
  if (window.scrollY > 0) return showAll();
  const sel = section.id === 'sec-home'
    ? ':scope > :is(.home-tiles, .home-tabs, .atlas-series, .home-foot)'
    : ':scope > :not(script, style, .pager)';
  const fold = window.innerHeight;
  $$(sel, section).forEach(el => {
    if (el.classList.contains('rv-in') || el.getBoundingClientRect().top < fold) return;
    el.classList.add('rv');
    revealIO.observe(el);
  });
  setTimeout(showAll, REVEAL_SAFETY);
}

/* Home on arrival: the tiles rise in turn, the ring fills and its number
   counts up, the group bars grow, the open panel's cards stagger in, and
   read stops on the learning path fill in reading order (style.css §7,
   .tiles-in, .tab-in, .tmap-anim). */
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
  replayFor($('#sec-home .home-tiles'), 'tiles-in', 1600);
  replayFor($('#sec-home .tab-panel:not([hidden])'), 'tab-in');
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
      // fold labels ("Show the derivation") are chrome, not content (deep.js)
      tmp.querySelectorAll('script,svg,style,textarea,details.deep > summary').forEach(n => n.remove());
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
  go(r.t.id, { at: r.sec?.at ? { ...r.sec.at, q: input.value } : null });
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
  // Related closes the list, unnumbered (owner decision 7): on a phone the
  // menu is the only quick way down to it and the map link it carries.
  const rel = $(':scope > aside.related', section);
  if (rel) {
    if (!rel.id) rel.id = 'x-' + section.id + '-rel';
    tocEntries.push({ id: rel.id, fig: false, n: '', rel: true, label: tidyTitle($('.rel-h', rel)?.textContent.trim() || 'Related') });
  }

  // One list of links, rendered twice: the rail and the top-bar dropdown.
  // CSS decides which one is visible.
  const linksHtml = tocEntries.map(e => {
    const cls = e.rel ? 'toc-sec toc-rel' : e.fig ? 'toc-fig' : e.n ? 'toc-sec' : 'toc-sub';
    const lead = e.fig ? ico('i-fig', 'toc-fig-ico') : e.n || e.rel ? `<span class="toc-n">${e.n}</span>` : '';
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
  // On a short screen a long rail scrolls inside itself: keep the highlighted entry in
  // view, with a little of its neighbours (layout_check.mjs A9). Scrolls the rail only.
  const keepInRail = id => {
    const a = $(`a[data-toc="${id}"]`, rail);
    if (!a || !rail.offsetParent || rail.scrollHeight <= rail.clientHeight) return;
    const r = rail.getBoundingClientRect(), q = a.getBoundingClientRect(), pad = 40;
    const d = q.top < r.top + pad ? q.top - r.top - pad : q.bottom > r.bottom - pad ? q.bottom - r.bottom + pad : 0;
    if (d) rail.scrollBy({ top: d, behavior: MOTION ? 'smooth' : 'instant' });
  };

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
      keepInRail(en.target.id);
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
  // Algorithm maps: arrows and zoom for HTML flowcharts (flow.js, loaded only here)
  if (section.querySelector('.flow')) import('./flow.js').then(m => m.initFlows(section)).catch(() => {});
  // Topic page frame and folded derivations (frame.js, deep.js): topics only, not home
  const topic = BY_ID[section.id.slice(4)];
  if (topic) { initFrame(section, topic, { isRead }); initDeep(section); }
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
  const names = new Set($$('.tbl-wrap[aria-label]', section).map(w => w.getAttribute('aria-label')));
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
    let name = head.length ? 'Table: ' + head.slice(0, 3).join(', ') + (head.length > 3 ? '…' : '') : 'Table ' + (n + 1);
    // two tables with the same headers: regions need distinct names (axe landmark-unique)
    if (names.has(name)) name += ` (${n + 1})`;
    names.add(name);
    wrap.setAttribute('aria-label', name);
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

/* Diagrams. Fixes applied when a topic loads:
   1. One text scale: each figure renders at most FIG_SCALE px per viewBox unit,
      so labels come out the same size in every figure (they used to range
      from 1.1x to 1.9x, with whatever width the column happened to give).
   2. SMIL motion: a figure with data-still="<seconds>" is frozen on that
      frame under prefers-reduced-motion (the still must show everything).
      Otherwise an animated figure starts from its first frame once 40% of it
      is in view, pauses off screen, and gets pause / replay buttons
      (.fig-ctl; WCAG 2.2.2: anything that loops needs a way to stop it).
   3. Own ids: 37 topics call their arrowhead marker "ah". Loaded topics stay
      in the page (hidden), and url(#ah) resolves to the FIRST #ah in the
      document, inside a hidden topic, so arrowheads vanished after a few
      topics. Each SVG's <defs> ids get a per-figure prefix, and that SVG's
      own references are rewritten to match.
   4. Interactive figures (their own inputs or buttons) get their drawing
      wrapped in .fig-scroll: on a phone it keeps a readable minimum width
      and scrolls sideways while the controls stay put (style.css §5). */
const FIG_SCALE = 1.45;
let figIO = null;
const REF_ATTRS = ['marker-end', 'marker-start', 'marker-mid', 'fill', 'stroke', 'clip-path', 'mask', 'filter', 'href', 'xlink:href'];
const isInteractive = wrap => !!wrap.querySelector('input, select, button:not(.fig-tool)');
const FIG_ICONS = {
  pause:  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>',
  play:   '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" class="fill"/></svg>',
  replay: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6"/><path d="M4 4v4.6h4.6"/></svg>',
};
function figTools(wrap) {
  let tools = $(':scope > .fig-tools', wrap);
  if (!tools) {
    tools = document.createElement('div');
    tools.className = 'fig-tools';
    wrap.appendChild(tools);   // last, so `.anim-wrap svg` still finds the drawing first
  }
  return tools;
}
function playFigure(svg) {
  if (!svg.dataset.started) { svg.dataset.started = '1'; svg.setCurrentTime(0); }
  if (!svg.dataset.userPaused) svg.unpauseAnimations();
}
/* 5. Names (v2.1, tools/a11y.mjs): a drawing with role="img" (tools/figkit.py writes it)
      is named by its figure's title (.anim-title) via aria-labelledby, so a screen
      reader says what the image shows. A drawing with its own focusable controls
      (clickable tokens in a role="button") is a group, not an image: an image's
      content is presentational, which would hide those controls. */
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
function nameFigure(svg, wrap, id) {
  if (svg.getAttribute('role') !== 'img') return;
  if (svg.querySelector(FOCUSABLE)) svg.setAttribute('role', 'group');
  if (svg.hasAttribute('aria-label') || svg.hasAttribute('aria-labelledby') || $(':scope > title', svg)) return;
  const title = wrap && $(':scope > .anim-title', wrap);
  if (title) { title.id ||= id; svg.setAttribute('aria-labelledby', title.id); }
  else svg.setAttribute('aria-label', 'Figure');
}
function normaliseFigures(section) {
  if (!section || section.dataset.figs) return;
  section.dataset.figs = '1';
  $$('svg', section).forEach((svg, n) => {
    const vb = svg.viewBox?.baseVal;
    const wrap = svg.parentElement?.classList.contains('anim-wrap') ? svg.parentElement : null;
    if (vb?.width && wrap) svg.style.maxWidth = (vb.width * FIG_SCALE) + 'px';
    nameFigure(svg, wrap, `${section.id}-fig${n}`);
    if (svg.querySelector('animate, animateMotion, animateTransform') && svg.pauseAnimations) {
      if (!MOTION && svg.dataset.still) { svg.pauseAnimations(); svg.setCurrentTime(+svg.dataset.still); }
      else {
        if (wrap) figTools(wrap).insertAdjacentHTML('afterbegin',
          `<button class="fig-tool fig-ctl" type="button" data-fig="replay" aria-label="Replay animation" title="Replay">${FIG_ICONS.replay}</button>`
          + `<button class="fig-tool fig-ctl" type="button" data-fig="pause" aria-label="Pause animation" title="Pause">${FIG_ICONS.pause}</button>`);
        if (MOTION) {
          figIO ??= new IntersectionObserver(es => es.forEach(e => {
            if (e.intersectionRatio >= .4) playFigure(e.target);
            else if (!e.isIntersecting) e.target.pauseAnimations();
          }), { threshold: [0, .4] });
          svg.pauseAnimations();
          figIO.observe(svg);
        }
      }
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
  $$('.anim-wrap', section).forEach(wrap => {
    const svg = $(':scope > svg', wrap);
    if (!svg || !isInteractive(wrap)) return;
    const box = document.createElement('div');
    box.className = 'fig-scroll';
    svg.replaceWith(box);
    box.appendChild(svg);
    edgeFade(box);
  });
}

function figControl(btn) {
  const svg = $(':scope > svg, :scope > .fig-scroll > svg', btn.closest('.anim-wrap'))
    || (figHome?.wrap === btn.closest('.anim-wrap') ? figHome.svg : null);
  if (!svg?.pauseAnimations) return;
  const pauseBtn = $('.fig-ctl[data-fig="pause"]', btn.parentElement);
  const setPaused = paused => {
    if (paused) { svg.dataset.userPaused = '1'; svg.pauseAnimations(); }
    else { delete svg.dataset.userPaused; svg.dataset.started = '1'; svg.unpauseAnimations(); }
    if (!pauseBtn) return;
    pauseBtn.innerHTML = paused ? FIG_ICONS.play : FIG_ICONS.pause;
    pauseBtn.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    pauseBtn.title = paused ? 'Play' : 'Pause';
    pauseBtn.classList.toggle('is-paused', paused);
  };
  if (btn.dataset.fig === 'replay') { svg.setCurrentTime(0); setPaused(false); }
  else setPaused(!svg.dataset.userPaused);
}

/* Small screens: figures drawn well below their design size get an expand
   button, and the whole drawing becomes a tap target. The viewer MOVES the
   svg (animations keep running, ids stay unique) and puts it back on close.
   Figures with their own controls are left alone: their controls would stay
   behind on the page (they scroll sideways in .fig-scroll instead). */
const FIG_SMALL = 0.85;
function markSmallFigures(root) {
  $$('.anim-wrap', root).forEach(wrap => {
    const svg = $(':scope > svg', wrap);
    const vb = svg?.viewBox?.baseVal;
    if (!vb?.width || isInteractive(wrap)) return;
    const small = svg.getBoundingClientRect().width < vb.width * FIG_SMALL;
    wrap.classList.toggle('fig-small', small);
    if (small && !$('.fig-expand', wrap)) {
      figTools(wrap).insertAdjacentHTML('beforeend', '<button class="fig-tool fig-expand" type="button" aria-label="Expand figure" title="Expand"><svg aria-hidden="true"><use href="#i-maximize"/></svg></button>');
    }
  });
}

/* The viewer (item 8): the figure opens fitted to the screen. On a portrait
   phone it is turned a quarter so the drawing uses the long side (the rotate
   button turns it back); double-tap toggles fit and 1.45x; Tab stays inside. */
let figHome = null, figView = null, figTap = null;
function openFigure(wrap) {
  const svg = $(':scope > svg', wrap);
  if (!svg) return;
  const vb = svg.viewBox.baseVal;
  let v = $('#fig-viewer');
  if (!v) {
    document.body.insertAdjacentHTML('beforeend', '<div class="fig-viewer" id="fig-viewer" hidden role="dialog" aria-modal="true" aria-labelledby="fig-viewer-title">'
      + '<div class="fig-viewer-bar"><span id="fig-viewer-title"></span>'
      + '<button type="button" class="fv-rotate" aria-label="Rotate figure" title="Rotate"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v4.5h-4.5"/></svg></button>'
      + '<button type="button" class="fv-close" aria-label="Close figure"><svg aria-hidden="true"><use href="#i-close"/></svg></button></div>'
      + '<div class="fig-viewer-body"><div class="fig-stage"></div></div>'
      + '<div class="fig-viewer-hint">Double-tap to zoom · drag to pan · pinch for more</div></div>');
    v = $('#fig-viewer');
    $('.fv-close', v).addEventListener('click', closeFigure);
    $('.fv-rotate', v).addEventListener('click', () => { figView.rot = !figView.rot; figView.zoom = 1; layoutFigure(); });
    const body = $('.fig-viewer-body', v);
    body.addEventListener('pointerdown', e => { figTap = { ...(figTap || {}), type: e.pointerType }; });
    body.addEventListener('pointerup', e => {
      if (e.pointerType === 'mouse') return;
      const last = figTap?.up;
      if (last && e.timeStamp - last.t < 320 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 30) {
        figTap.up = null; zoomFigure(e);
      } else figTap = { ...(figTap || {}), up: { t: e.timeStamp, x: e.clientX, y: e.clientY } };
    });
    body.addEventListener('dblclick', e => { if (figTap?.type === 'mouse') zoomFigure(e); });
    v.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      const f = $$('button', v).filter(b => !b.hidden);
      const i = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
    });
    // Turning the phone re-fits from scratch; any other resize (the URL bar) keeps the state.
    window.addEventListener('resize', () => {
      if (!figView) return;
      const portrait = innerHeight > innerWidth;
      if (portrait !== figView.portrait) Object.assign(figView, { rot: null, zoom: 1, portrait });
      layoutFigure();
    });
  }
  figHome = { svg, wrap, next: svg.nextSibling, style: svg.getAttribute('style') };
  figView = { rot: null, zoom: 1, w: vb.width, h: vb.height, portrait: innerHeight > innerWidth };
  $('#fig-viewer-title').textContent = $('.anim-title', wrap)?.textContent || 'Figure';
  $('.fig-stage', v).appendChild(svg);
  v.hidden = false;
  document.body.classList.add('fig-open');
  layoutFigure();
  $('.fv-close', v).focus();
}
function layoutFigure() {
  const v = $('#fig-viewer');
  if (!v || v.hidden || !figHome) return;
  const body = $('.fig-viewer-body', v), stage = $('.fig-stage', v), svg = figHome.svg;
  const cs = getComputedStyle(body);
  const W = body.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const H = body.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const { w, h } = figView;
  const fitN = Math.min(W / w, H / h), fitR = Math.min(H / w, W / h);
  if (figView.rot === null) figView.rot = fitR > fitN * 1.15;
  $('.fv-rotate', v).hidden = !(H > W || figView.rot);
  const k = (figView.rot ? fitR : fitN) * figView.zoom;
  const sw = w * k, sh = h * k;
  svg.style.width = sw + 'px';
  svg.style.height = sh + 'px';
  svg.style.transform = figView.rot ? `translateX(${sh}px) rotate(90deg)` : '';
  stage.style.width = (figView.rot ? sh : sw) + 'px';
  stage.style.height = (figView.rot ? sw : sh) + 'px';
  v.classList.toggle('fv-zoomed', figView.zoom > 1);
}
function zoomFigure(e) {
  const v = $('#fig-viewer'), body = $('.fig-viewer-body', v), stage = $('.fig-stage', v);
  const r = stage.getBoundingClientRect(), b = body.getBoundingClientRect();
  const rx = (e.clientX - r.left) / r.width, ry = (e.clientY - r.top) / r.height;
  figView.zoom = figView.zoom > 1 ? 1 : 1.45;
  layoutFigure();
  // keep the tapped point under the finger
  body.scrollLeft = stage.offsetLeft + rx * stage.offsetWidth - (e.clientX - b.left);
  body.scrollTop = stage.offsetTop + ry * stage.offsetHeight - (e.clientY - b.top);
}
function closeFigure() {
  const v = $('#fig-viewer');
  if (!v || v.hidden || !figHome) return;
  const { svg, wrap, next, style } = figHome;
  if (style === null) svg.removeAttribute('style'); else svg.setAttribute('style', style);
  wrap.insertBefore(svg, next);
  v.hidden = true;
  document.body.classList.remove('fig-open');
  ($('.fig-expand', wrap) || wrap).focus?.();
  figHome = null; figView = null;
}
document.addEventListener('click', e => {
  const ctl = e.target.closest('.fig-ctl');
  if (ctl) return figControl(ctl);
  const b = e.target.closest('.fig-expand');
  if (b) return openFigure(b.closest('.anim-wrap'));
  const drawing = e.target.closest('.anim-wrap.fig-small > svg');
  if (drawing && !e.target.closest('a')) openFigure(drawing.parentElement);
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
  keyScrollers(root);
}

/* A block that scrolls sideways must be reachable by keyboard (WCAG 2.1.1; axe
   scrollable-region-focusable), or its hidden end can only be seen with a mouse.
   While it overflows and holds nothing focusable, it is a tab stop: a named group
   ("Formula, scrolls sideways") that the arrow keys scroll. When it fits again the
   stop goes. Tables have their own (wrapTables: always a labelled region).
   Measured when the block gets a box (a ResizeObserver: the topic is shown, a fold
   or an answer opens, the window resizes) and again when web fonts land (KaTeX and
   the mono font change the width of what is inside). */
const SCROLL_KINDS = [['.katex-display, .formula, .math-formula, .formula-block', 'Formula'], ['.fig-scroll', 'Figure'], ['pre', 'Code']];
function keyScroll(el) {
  const ox = window.getComputedStyle(el).overflowX;   // window.: smoke.mjs runs this module in Node
  const over = (ox === 'auto' || ox === 'scroll') && el.scrollWidth > el.clientWidth + 1;
  if (over && !el.hasAttribute('tabindex') && !el.querySelector(FOCUSABLE)) {
    const add = { tabindex: '0', role: 'group', 'aria-label': `${el.dataset.kbdKind}, scrolls sideways` };
    const mine = Object.keys(add).filter(a => !el.hasAttribute(a));
    mine.forEach(a => el.setAttribute(a, add[a]));
    el.dataset.kbd = mine.join(' ');   // only what this added goes again
  } else if (!over && el.dataset.kbd) {
    el.dataset.kbd.split(' ').forEach(a => el.removeAttribute(a));
    delete el.dataset.kbd;
  }
}
let kbdRO = null;
function keyScrollers(root) {
  if (!root) return;
  kbdRO ??= 'ResizeObserver' in window ? new ResizeObserver(es => es.forEach(e => keyScroll(e.target))) : null;
  SCROLL_KINDS.forEach(([sel, kind]) => $$(sel, root).forEach(el => {
    if (el.closest('.tbl-wrap, .code-runner')) return;
    if (!el.dataset.kbdKind) { el.dataset.kbdKind = kind; kbdRO?.observe(el); }
    keyScroll(el);
  }));
}
document.fonts?.addEventListener?.('loadingdone', () => keyScrollers($('.section.active')));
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
  // Home tabs live in the URL as #home/<tab> (chunk 10); the page itself is 'home'.
  let homeTab = null;
  if (id.startsWith('home/')) { homeTab = id.slice(5) || null; id = 'home'; }
  const route = homeTab ? `home/${homeTab}` : id;
  const known = id === 'home' || !!BY_ID[id];
  const from = current;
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

  paintTopbar(id, route);
  document.title = t ? `${t.title} · ML Atlas` : known ? HOME_TITLE : 'Not found · ML Atlas';
  if (section) { buildToc(section); if (known && !section.dataset.failed) paintPager(id, section); }
  watchTitle(section);

  if (push && location.hash.slice(1) !== route) history.pushState({ id: route }, '', '#' + route);
  if (id === 'home') setHomeTab(homeTab);
  const target = sectionTarget(section, at);
  // a hit inside a folded derivation or a Check-yourself answer opens it (deep.js)
  const dest = (target && revealHit(target, at?.q)) || target;
  if (dest) window.scrollTo({ top: Math.max(0, dest.getBoundingClientRect().top + window.scrollY - 72), behavior: 'instant' });
  else if (restore) restoreScroll(scrollMap()[id] || 0);
  else if (scroll) window.scrollTo({ top: 0, behavior: 'instant' });
  // A link to a home view brings it on screen and focuses its tab (critique
  // H8): arriving from a topic (the breadcrumb's group, a pager Home row), or
  // a deep link to a path card or a group on first load. Never for plain
  // #home, a tab-only URL loaded fresh or reloaded (#home/map stays at the
  // top, with the header and tiles), or a route that had to be corrected.
  const hr = id === 'home' && homeTab ? parseHomeRoute(homeTab) : null;
  const homeShown = !!hr && !hr.bad && !restore && (hr.sub || (from && from !== 'home')) && showHomeView({ focus });

  if (focus && section && !homeShown) {
    const h = target ? $(':scope > .card-title, :scope > .anim-title', target) : $('.sec-title, .home-hero-title', section);
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }

  $('#sidebar')?.classList.remove('open');
  syncDrawer();
  paintProgress();
  reveal(section);
  if (id === 'home') homeEntrance();
  paintScroll();   // home has no reading line; a topic starts from its own scroll

  // warm the next topic while the reader is busy with this one (the active
  // path's next when this topic is on it, as the end-of-topic button goes there)
  const step = t ? pathStep(id) : null;
  const next = step ? step.nextId : ORDER[ORDER.indexOf(id) + 1];
  if (next && BY_ID[next]) prefetch(BY_ID[next].file);
}

/* "ML Atlas › Group › Topic · 10 min" at the top (PLAN-v2 decision 2): both
   crumbs are links, ML Atlas to home and the group to All topics filtered to
   it (#home/all/<group>). paintTopbarSection() swaps in the section once the
   title has scrolled away. Phones hide the crumbs (style.css §9); there the
   pager ends in a Home row. Home is also the logo and `h`.
   On home the bar names the open tab, "Home › Map" (owner decision 8), read
   from the URL (#home/<tab>[/<sub>]) with parseHomeRoute, and drops the
   counts the sidebar and hero already show. `hash` defaults to the URL; go()
   passes the route because it paints before the URL changes. */
const HOME_TAB_LABEL = { paths: 'Paths', map: 'Map', all: 'All topics', progress: 'Progress' };
function homeBarTitle(hash) {
  const r = parseHomeRoute(hash.startsWith('home/') ? hash.slice(5) : '');
  const tab = $(`#sec-home [role="tab"][data-tab="${r.tab}"]`)?.textContent.trim() || HOME_TAB_LABEL[r.tab] || 'Paths';
  const sub = r.tab === 'all' && r.sub ? GROUPS.find(g => g.id === r.sub)?.label
            : r.tab === 'paths' && r.sub ? PATHS.find(p => p.id === r.sub)?.title : null;
  return sub ? `${tab} · ${sub}` : tab;
}
function paintTopbar(id, hash = location.hash.slice(1)) {
  const t = BY_ID[id];
  $('.main')?.setAttribute('data-group', t ? t.group : 'home');   // drives --grp (style.css §1)
  const home = '<a class="tb-home" href="#home" title="Home (h)">ML Atlas</a>';
  $('#tb-crumb').innerHTML = t
    ? `${home}<span class="tb-crumb-sep" aria-hidden="true">›</span><a class="tb-grp" href="#home/all/${t.group}" title="All topics in ${escapeHtml(t.groupLabel)}">${ico(t.groupIcon)}<span class="tb-grp-l">${escapeHtml(t.groupLabel)}</span></a>`
    : id === 'home' ? 'Home' : home;
  $('#tb-title').textContent = t ? t.title : id === 'home' ? homeBarTitle(hash) : GROUPS.find(g => g.id === id)?.label || 'Not found';
  $('#tb-time').textContent  = t ? `${t.time} min` : '';
  if (id === 'home') watchHomeTabs();
}
/* A tab or chip switch inside home replaces the URL without a navigation, so
   the bar follows the tabs' aria-selected and the chips' aria-pressed instead.
   The observer's callback is a microtask: it runs after selectHomeRoute() has
   replaced the URL, so the bar reads the new route. */
let homeTabsMO = null;
function watchHomeTabs() {
  const sec = $('#sec-home');
  if (homeTabsMO || !sec || !('MutationObserver' in window)) return;
  homeTabsMO = new window.MutationObserver(() => {
    if (current !== 'home') return;
    const title = homeBarTitle(location.hash.slice(1)), el = $('#tb-title');
    if (el && el.textContent !== title) el.textContent = title;
  });
  homeTabsMO.observe(sec, { subtree: true, attributes: true, attributeFilter: ['aria-selected', 'aria-pressed'] });
}

/* The end of a topic (item 4): where you are, a clear way to finish, then the
   pager. Home has neither. The end block is repainted by updateReadButton()
   whenever read state changes.
   The primary button follows the active reading path (paths.js, owner
   decision 1): on the path it goes to the path's next topic and names the
   path ("Next on Interview sprint: Random Forest"); at the path's last topic
   it says so and links the path card (#home/paths/<id>). Off the path, and
   always for the pager and j / k, the book order. */
const TICK = '<svg class="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" pathLength="1"/></svg>';
function paintPager(id, section) {
  if (id === 'home' || !BY_ID[id]) {
    $$(':scope > .pager, :scope > .topic-end', section).forEach(n => n.remove());
    return;
  }
  let end = $(':scope > .topic-end', section);
  let pager = $(':scope > .pager', section);
  if (!pager) {
    pager = document.createElement('nav');
    pager.className = 'pager';
    pager.setAttribute('aria-label', 'Previous and next topic');
    section.appendChild(pager);
  }
  if (!end) {
    end = document.createElement('div');
    end.className = 'topic-end';
    end.setAttribute('role', 'group');
    end.setAttribute('aria-label', 'Finish this topic');
    section.insertBefore(end, pager);
    end.addEventListener('click', onTopicEnd);
  }
  paintTopicEnd(id, end);

  const t = BY_ID[id];
  const i = ORDER.indexOf(id);
  const prev = i > 0 ? BY_ID[ORDER[i - 1]] : null;
  const next = i < ORDER.length - 1 ? BY_ID[ORDER[i + 1]] : null;
  const card = (t, dir) => `
    <a class="pager-link ${dir}" href="#${t.id}" data-group="${t.group}">
      <span class="pager-dir">${dir === 'prev' ? '← Previous' : 'Next →'}</span>
      <span class="pager-name">${escapeHtml(t.title)}</span>
      <span class="pager-meta">${ico(t.groupIcon)}<span class="pager-num">${t.num}</span> · ${t.time} min</span>
    </a>`;
  // Phones hide the breadcrumb (style.css §9), so the pager ends in a quiet
  // row with both of its links: Home, and All topics filtered to this group.
  pager.innerHTML = `${prev ? card(prev, 'prev') : '<span></span>'}${next ? card(next, 'next') : '<span></span>'}
    <div class="pager-home">
      <a class="te-home" href="#home">${ico('i-home')}Home</a>
      <a class="te-home te-home-grp" href="#home/all/${t.group}">${ico(t.groupIcon)}<span class="te-home-t">All topics in ${escapeHtml(t.groupLabel)}</span></a>
    </div>`;
}

/* Where the primary button goes: { to, label, path, end }. `to` is a topic id,
   or a home route at a path's end; null on the last page of the book. */
function topicEndTarget(id) {
  const step = pathStep(id);
  if (step && step.nextId && BY_ID[step.nextId]) return { to: step.nextId, path: step.path, step };
  if (step) return { to: 'home/paths/' + step.path.id, path: step.path, step, end: true };
  const next = ORDER[ORDER.indexOf(id) + 1];
  return { to: next || null };
}

function paintTopicEnd(id, end = $(`#sec-${id} > .topic-end`)) {
  const t = BY_ID[id];
  if (!end || !t) return;
  const g = GROUPS.find(x => x.id === t.group);
  const read = isRead(id);
  const refocus = end.contains(document.activeElement);
  const tgt = topicEndTarget(id);
  const next = tgt.to && !tgt.end ? BY_ID[tgt.to] : null;
  const arrow = '<svg class="te-arrow" aria-hidden="true"><use href="#i-chev-right"/></svg>';
  // "Next: X", or "Next on <path>: X"; phones drop the path name (.te-via-p),
  // the meta line above still names it
  const via = tgt.path ? `<span class="te-via">Next<span class="te-via-p"> on ${escapeHtml(tgt.path.title)}</span>:</span> ` : '';
  const nextName = next ? `<span class="te-next">${via}${escapeHtml(next.title)}</span>` : '';
  let pathLine = '', pathDone = '';
  if (tgt.path) {
    const prog = getProgress();
    const left = tgt.path.topics.filter(x => !prog[x]).length;   // read state only: this one is read
    pathLine = `<span class="te-path">${ico('i-route')}${escapeHtml(tgt.path.title)} <span class="te-frac">${tgt.step.index + 1} / ${tgt.step.of}</span></span>`;
    pathDone = left ? `End of ${escapeHtml(tgt.path.title)}<span class="te-via-p"> · ${left} unread</span>` : `${escapeHtml(tgt.path.title)} done`;
  }
  end.dataset.group = t.group;
  end.classList.toggle('te-read', read);
  let actions;
  if (read) {
    actions = `<span class="te-done">${TICK}Read</span>
      ${next ? `<a class="te-primary" href="#${next.id}">${via ? '' : 'Next: '}${nextName}${arrow}</a>`
        : tgt.end ? `<a class="te-primary" href="#${tgt.to}"><span class="te-next">${pathDone}</span>${arrow}</a>`
        : `<a class="te-primary" href="#home/all">All topics${arrow}</a>`}
      <button class="te-quiet" type="button" data-act="unread">Mark unread</button>`;
  } else if (next || tgt.end) {
    // with a path the verb is short: the label names the path instead
    const verb = `<span class="te-verb">Mark read${tgt.path ? '' : '<span class="te-verb-x"> and continue</span>'}</span>`;
    const what = next ? nextName : `<span class="te-next">Finish ${escapeHtml(tgt.path.title)}</span>`;
    actions = `<button class="te-primary" type="button" data-act="read-next">${verb}<span class="sr-only">:</span> ${what}${arrow}</button>
      <button class="te-quiet" type="button" data-act="read">Mark read</button>`;
  } else {
    actions = `<button class="te-primary" type="button" data-act="read">Mark read ${arrow}</button>`;
  }
  end.innerHTML = `
    <div class="te-meta">
      <span class="te-pos">${t.num} of ${TOTAL}</span>
      <span class="te-grp">${ico(t.groupIcon)}${escapeHtml(t.groupLabel)} <span class="te-frac">${g.topics.findIndex(x => x.id === id) + 1} / ${g.topics.length}</span></span>
      ${pathLine}
    </div>
    <div class="te-actions">${actions}</div>`;
  if (refocus) $('.te-primary', end)?.focus({ preventScroll: true });
}

function onTopicEnd(e) {
  const b = e.target.closest('button[data-act]');
  if (!b || !current || !BY_ID[current]) return;
  const act = b.dataset.act, id = current;
  if (act === 'unread') return setRead(id, false);
  // where to go is decided before the mark: reading this topic can finish its path
  const to = act === 'read-next' ? topicEndTarget(id).to : null;
  setRead(id, true, b);
  if (to) go(to);
}

function updateReadButton(id) {
  const btn = $('#tb-read-btn');
  if (id && id !== 'home' && BY_ID[id]) paintTopicEnd(id);
  if (!btn) return;
  const valid = id && id !== 'home' && BY_ID[id];
  btn.hidden = !valid;
  if (!valid) return;
  const read = isRead(id);
  btn.innerHTML = `${TICK}<span class="tb-lbl">${read ? 'Read' : 'Mark read'}</span>`;
  btn.title = read ? 'Read. Click to mark unread (m)' : 'Mark this topic read (m)';
  btn.classList.toggle('tb-read-done', read);
  btn.onclick = () => setRead(id, !isRead(id), btn);
}

/* ═══════════════ CODE RUNNERS ═══════════════ */

/* The editor needs a name (axe aria-input-field-name): the textarea, and CodeMirror's
   contenteditable once it mounts. assets/codemirror-init.js mounts after its own
   top-level await, later than its script's load event, so watch for the editors.
   In the editor Tab indents; Esc then Tab leaves it (CodeMirror's escape hatch,
   WCAG 2.1.2). Nothing on screen says so, so the editor's description does. */
const EDITOR_NAME = 'Python code, editable';
const EDITOR_HINT = 'Tab indents. To leave the editor, press Escape, then Tab.';
function initRunners(section) {
  $$('.code-input', section).forEach(ta => {
    if (!ta.hasAttribute('data-original')) ta.setAttribute('data-original', ta.value);
    if (!ta.hasAttribute('aria-label')) ta.setAttribute('aria-label', EDITOR_NAME);
  });
  const name = () => {
    $$('.code-runner .cm-content:not([aria-label])', section).forEach(c => {
      const runner = c.closest('.code-runner');
      const hint = document.createElement('span');
      hint.className = 'sr-only';
      hint.id = `${runner.id || section.id + '-runner'}-hint`;
      hint.textContent = EDITOR_HINT;
      runner.appendChild(hint);
      c.setAttribute('aria-label', EDITOR_NAME);
      c.setAttribute('aria-describedby', hint.id);
    });
    return $$('.code-runner', section).every(r => $('.cm-content', r));
  };
  if (!name()) {
    const mo = new MutationObserver(() => { if (name()) mo.disconnect(); });
    mo.observe(section, { childList: true, subtree: true });
    setTimeout(() => mo.disconnect(), 60000);   // no CodeMirror (offline): the textarea stays, named
  }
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
    const t0 = performance.now();
    try { await py.runPythonAsync(code); } catch (e) { err = e.message || String(e); }
    const secs = (performance.now() - t0) / 1000;
    const stdout = py.runPython('sys.stdout.getvalue()');
    // Output is neutral text; a muted status line says how it went (style.css §6).
    out.textContent = err ? `${stdout}\n${err}` : stdout.replace(/\n+$/, '');
    const status = document.createElement('span');
    status.className = 'code-status';
    status.textContent = err ? 'Stopped with an error' : `Ran in ${secs < 0.1 ? '<0.1' : secs.toFixed(1)} s${stdout ? '' : ' · no output'}`;
    out.appendChild(status);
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

/* Thin scroll-progress line under the topbar. Topics only: on home scroll
   depth says nothing (critique H15), so the line stays empty there; the
   loading sweep (setLoading) still shows, it overrides the transform. */
let paintScroll = () => {};
function initScrollProgress() {
  const bar = $('#read-progress');
  if (!bar) return;
  const paint = paintScroll = () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const on = current && current !== 'home' && h > 0;
    bar.style.transform = `scaleX(${on ? Math.min(1, window.scrollY / h) : 0})`;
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
    if (typing || e.defaultPrevented) return;   // e.g. ← / → already moved a home tab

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
    // defaultPrevented: someone already handled it (a palette result navigates
    // with its section; a second go() here would win and land at the top)
    if (!a || a.dataset.toc || e.defaultPrevented) return;
    const id = a.getAttribute('href').slice(1);
    if (id !== 'home' && !id.startsWith('home/') && !BY_ID[id]) return;
    e.preventDefault();
    // inside home, a link to another tab or path switches in place (replace)
    if (id.startsWith('home/') && current === 'home' && $('#sec-home.active')) openHomeRoute(id.slice(5));
    else go(id);
  });
}

// A fold that opens (deep.js dispatches a bubbling deep:open) may hold wide
// maths or a small figure: give them their scroll fades and zoom hints.
document.addEventListener('deep:open', e => { scrollHints(e.target); markSmallFigures(e.target); });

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
