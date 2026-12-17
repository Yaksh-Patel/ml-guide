/* ==========================================================
   flow.js — flowcharts built from HTML (the "Algorithm Maps" group).

   A topic writes its flowchart as plain HTML: nodes (.fl-node,
   .fl-gate …) in stacks, loops, zones, branches and lanes, plus a
   hidden list of edges (<div class="fl-edges" hidden><i data-e="a b">).
   This module, loaded only by a topic that has a .flow (app.js
   enhance()), does two things:

   1. Draws every arrow in one SVG layer over the nodes, from the
      nodes' measured boxes. A ResizeObserver redraws on any change
      (a resize, browser zoom, KaTeX or a web font arriving), so an
      arrow can never come loose from its box.
   2. Zoom: −, %, +, Fit (whole chart on screen) and Full screen.
      The canvas is laid out once at its natural width and scaled
      with a transform, so text is re-rendered, never stretched.
      ⌘/Ctrl + wheel (a trackpad pinch) zooms around the pointer;
      with a mouse, dragging the background pans.

   Routes (data-route on an edge): v (default: bottom → top, with
   an elbow), side (from a gate's left/right point, across, down),
   rail (out to a loop's gutter, along it, into the target's side).
   README → Algorithm maps has the markup contract.
   ========================================================== */

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';

const MIN_W = 600;            // natural layout width unless the flow sets data-min
const Z_MIN = 0.2, Z_MAX = 2.5, Z_STEP = 1.25;
const TURN = 18;              // an elbow turns this far from the node it is nearest
const HEAD = 8, HEAD_W = 7;   // arrowhead length and width
const RADIUS = 7;             // rounded corners on elbows
const FIT_MIN = 0.8;          // a display formula may be set down to this fraction of its size to fit its box

const ICONS = {
  out:  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
  in:   '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  fit:  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><rect x="9" y="9" width="6" height="6" rx="1"/></svg>',
  max:  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>',
  min:  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5"/></svg>',
};

export function initFlows(root) {
  $$('.flow', root).forEach(el => { if (!el.dataset.flowReady) new Flow(el); });
}

class Flow {
  constructor(el) {
    this.el = el;
    el.dataset.flowReady = '1';
    this.k = 1;
    this.mode = 'fitw';          // fitw: 100%, or fit the width if narrower | manual | fitall
    this.minW = +el.dataset.min || MIN_W;
    this.edges = $$('.fl-edges > i[data-e]', el).map(i => ({
      from: i.dataset.e.split(/\s+/)[0], to: i.dataset.e.split(/\s+/)[1],
      route: i.dataset.route || 'v', side: i.dataset.side || '', rail: i.dataset.rail || '',
      label: i.dataset.label || '', tone: i.dataset.tone || '', dash: !!i.dataset.dash, turn: i.dataset.turn || '',
    }));
    this.build();
    this.observe();
  }

  build() {
    const el = this.el;
    const title = this.title = el.getAttribute('aria-label') || 'Flowchart';
    const body = [...el.children].filter(c => !c.classList.contains('fl-edges'));
    el.insertAdjacentHTML('afterbegin',
      `<div class="flow-bar">
        <span class="flow-hint">Scroll or drag to move · ⌘/Ctrl + scroll to zoom</span>
        <button type="button" class="flow-btn" data-z="out" aria-label="Zoom out" title="Zoom out">${ICONS.out}</button>
        <button type="button" class="flow-btn flow-pct" data-z="reset" aria-label="100%, reset zoom to 100%" title="Reset to 100%">100%</button>
        <button type="button" class="flow-btn" data-z="in" aria-label="Zoom in" title="Zoom in">${ICONS.in}</button>
        <button type="button" class="flow-btn" data-z="fit" aria-label="Fit the whole chart on screen" title="Fit to screen">${ICONS.fit}</button>
        <button type="button" class="flow-btn flow-maxbtn" data-z="max" aria-label="Full screen" title="Full screen">${ICONS.max}</button>
      </div>
      <div class="flow-view" tabindex="0" role="region"><div class="flow-sizer"><div class="flow-canvas"></div></div></div>`);
    this.bar = $('.flow-bar', el);
    this.view = $('.flow-view', el);
    this.view.setAttribute('aria-label', title + ' (scrollable)');
    this.sizer = $('.flow-sizer', el);
    this.canvas = $('.flow-canvas', el);
    body.forEach(c => this.canvas.appendChild(c));
    this.svg = document.createElementNS(NS, 'svg');
    this.svg.setAttribute('class', 'flow-edges');
    this.svg.setAttribute('aria-hidden', 'true');
    this.canvas.appendChild(this.svg);

    this.bar.addEventListener('click', e => {
      const b = e.target.closest('[data-z]');
      if (b) this.command(b.dataset.z);
    });
    this.view.addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // ← / → scroll a chart wider than its frame instead of changing topic (app.js initKeys)
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && this.view.scrollWidth > this.view.clientWidth) e.stopPropagation();
      if (e.key === '+' || e.key === '=') { e.preventDefault(); this.command('in'); }
      else if (e.key === '-') { e.preventDefault(); this.command('out'); }
      else if (e.key === '0') { e.preventDefault(); this.command('reset'); }
    });
    this.view.addEventListener('wheel', e => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      this.zoomAt(this.k * Math.exp(-e.deltaY * 0.0025), e.clientX, e.clientY);
    }, { passive: false });
    this.initPan();
    // Full screen owns the keyboard: Esc leaves, and the site's single-key
    // shortcuts (next topic, home, search…) wait until it is closed.
    this.onKey = e => {
      if (e.key === 'Escape') { e.stopPropagation(); this.toggleMax(false); }
      else if (!e.metaKey && !e.ctrlKey && !e.altKey && /^(ArrowLeft|ArrowRight|[jkhm/?])$/.test(e.key)) e.stopPropagation();
    };
    this.onHash = () => this.toggleMax(false);
  }

  observe() {
    this.queued = false;
    const ro = new ResizeObserver(() => this.schedule());
    ro.observe(this.view);
    ro.observe(this.canvas);
    $$('.fl-node, .fl-gate, .fl-note, .fl-loop, .fl-zone, .fl-lane', this.canvas).forEach(n => ro.observe(n));
    // A font batch that lands changes every formula's width: fit them again (fitMaths).
    this.fontGen = 0;
    const refont = () => { this.fontGen++; this.schedule(); };
    document.fonts?.ready.then(refont);
    document.fonts?.addEventListener?.('loadingdone', refont);
    this.schedule();
  }

  schedule() {
    if (this.queued) return;
    this.queued = true;
    requestAnimationFrame(() => { this.queued = false; this.layout(); });
  }

  /* ---- zoom ---------------------------------------------------- */
  command(z) {
    if (z === 'in') this.setK(this.k * Z_STEP, 'manual');
    else if (z === 'out') this.setK(this.k / Z_STEP, 'manual');
    else if (z === 'reset') this.setK(1, 'manual');
    else if (z === 'fit') {
      this.mode = 'fitall';
      this.layout();
      if (!this.el.classList.contains('flow-max')) this.el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    } else if (z === 'max') this.toggleMax();
  }

  setK(k, mode) {
    this.mode = mode;
    this.k = Math.min(Z_MAX, Math.max(Z_MIN, k));
    this.layout();
  }

  /* Zoom keeping the point under the pointer where it is. */
  zoomAt(k, cx, cy) {
    const s = this.sizer.getBoundingClientRect();
    const px = (cx - s.left) / this.k, py = (cy - s.top) / this.k;
    this.setK(k, 'manual');
    const s2 = this.sizer.getBoundingClientRect();
    this.view.scrollLeft += (s2.left + px * this.k) - cx;
    if (this.el.classList.contains('flow-max')) this.view.scrollTop += (s2.top + py * this.k) - cy;
  }

  /* Full screen moves the chart to <body> and back: #topic-container is a
     size container, which would trap a position: fixed child inside it. */
  toggleMax(on = !this.el.classList.contains('flow-max')) {
    if (on === this.el.classList.contains('flow-max')) return;
    if (on) {
      this.home = document.createComment('flow');
      this.el.replaceWith(this.home);
      this.el.dataset.group = document.querySelector('.main')?.dataset.group || '';
      document.body.appendChild(this.el);
    } else if (this.home) {
      this.home.replaceWith(this.el);
      this.home = null;
    }
    this.el.classList.toggle('flow-max', on);
    document.body.classList.toggle('flow-open', on);
    // Moved to <body>, the chart is outside every landmark: while full screen it is a
    // modal dialog named after the map (it owns the keyboard, see onKey).
    if (on) {
      this.el.setAttribute('role', 'dialog');
      this.el.setAttribute('aria-modal', 'true');
      if (!this.el.hasAttribute('aria-label')) { this.el.setAttribute('aria-label', this.title); this.addedLabel = true; }
    } else {
      this.el.removeAttribute('role');
      this.el.removeAttribute('aria-modal');
      if (this.addedLabel) { this.el.removeAttribute('aria-label'); this.addedLabel = false; }
    }
    const b = $('.flow-maxbtn', this.bar);
    b.innerHTML = on ? ICONS.min : ICONS.max;
    b.setAttribute('aria-label', on ? 'Exit full screen' : 'Full screen');
    b.title = on ? 'Exit full screen (Esc)' : 'Full screen';
    if (on) { document.addEventListener('keydown', this.onKey, true); window.addEventListener('hashchange', this.onHash); }
    else { document.removeEventListener('keydown', this.onKey, true); window.removeEventListener('hashchange', this.onHash); }
    this.mode = 'fitw';
    this.layout();
    (on ? this.view : b).focus({ preventScroll: true });
    if (!on) this.el.scrollIntoView({ block: 'start' });
  }

  initPan() {
    let drag = null;
    this.view.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (e.target.closest('.fl-node, .fl-gate, .fl-note, .fl-loop-h, .fl-zone-h, .fl-lane-h')) return;   // text stays selectable
      const v = this.view;
      if (v.scrollWidth <= v.clientWidth && v.scrollHeight <= v.clientHeight) return;
      drag = { x: e.clientX, y: e.clientY, l: v.scrollLeft, t: v.scrollTop };
      v.setPointerCapture(e.pointerId);
      v.classList.add('flow-panning');
    });
    this.view.addEventListener('pointermove', e => {
      if (!drag) return;
      this.view.scrollLeft = drag.l - (e.clientX - drag.x);
      this.view.scrollTop = drag.t - (e.clientY - drag.y);
    });
    const end = () => { drag = null; this.view.classList.remove('flow-panning'); };
    this.view.addEventListener('pointerup', end);
    this.view.addEventListener('pointercancel', end);
  }

  /* ---- layout -------------------------------------------------- */
  layout() {
    const vw = this.view.clientWidth;
    if (!vw) return;                         // the topic is not on screen
    const W = Math.max(this.minW, Math.floor(vw));
    if (this.canvas.style.width !== W + 'px') this.canvas.style.width = W + 'px';
    this.fitMaths();
    const H = this.canvas.offsetHeight;

    if (this.mode === 'fitw') this.k = Math.min(1, vw / W);
    else if (this.mode === 'fitall') {
      const max = this.el.classList.contains('flow-max');
      const avail = max ? this.view.clientHeight : window.innerHeight - this.bar.offsetHeight - 96;
      this.k = Math.max(Z_MIN, Math.min(1, vw / W, avail / H));
    }
    const k = this.k;
    this.canvas.style.transform = k === 1 ? '' : `scale(${k})`;
    this.sizer.style.width = W * k + 'px';
    this.sizer.style.height = H * k + 'px';
    this.view.classList.toggle('flow-wide', W * k > vw + 1);
    // The visible % is part of the button's name (WCAG 2.5.3, label in name)
    const pct = $('.flow-pct', this.bar), p = Math.round(k * 100) + '%';
    pct.textContent = p;
    pct.setAttribute('aria-label', `${p}, reset zoom to 100%`);
    this.draw();
  }

  /* A display formula wider than its .fl-f box is set smaller (down to FIT_MIN), so
     it is not clipped. Seen at 820px with the sidebar open, where the chart lays out
     at its 600px minimum: XGBoost's gain formula lost "− γ" (tools/flowshot.mjs F3).
     Past FIT_MIN the box scrolls, as before.
     "Fits" is the .katex-display's own test, scrollWidth ≤ clientWidth + 1: the one
     app.js keyScroll() uses to make a scrolling formula a tab stop. Layout pixels, so
     the zoom transform does not enter.
     Each formula is fitted once per frame: the view's width, full screen or not, and
     the fonts loaded so far. Not on every layout(), and not keyed by anything inside
     the map: KaTeX's overflow at the natural size is not steady (one formula read 330
     then 335 px, same size, same font), so refitting on every pass gave a different
     answer each time, the new size resized a node, the ResizeObserver ran layout()
     again, and the page never went idle (xgbflow at 360–600 and nnflow at 600 / 820
     under reduced motion: a redraw every frame or every second; a11y.mjs's xgbflow@390
     load never settled). Keyed first by the formula box's own width, the loop came back
     on the CI runner's Linux fonts (xgbflow@600), so the key is now only what the map
     itself cannot change. tools/idle.mjs checks it. */
  fitMaths() {
    const frame = `${this.view.clientWidth} ${this.el.classList.contains('flow-max')} ${this.fontGen}`;
    this.fitted ??= new WeakMap();
    $$('.fl-f .katex-display > .katex', this.canvas).forEach(kx => {
      const kd = kx.parentElement;
      if (!kd.clientWidth || this.fitted.get(kx) === frame) return;
      this.fitted.set(kx, frame);
      kx.style.fontSize = '';
      if (kd.scrollWidth <= kd.clientWidth + 1) return;
      const base = parseFloat(getComputedStyle(kx).fontSize);
      // A few steps: part of the overflow (padding, struts) does not scale exactly.
      for (let f = 1, i = 0; i < 4 && f > FIT_MIN && kd.scrollWidth > kd.clientWidth + 1; i++) {
        f = Math.max(FIT_MIN, f * (kd.clientWidth / kd.scrollWidth) * 0.99);
        kx.style.fontSize = base * f + 'px';
      }
    });
  }

  /* A box in canvas units, whatever the current scale. */
  box(el) {
    const c = this.canvas.getBoundingClientRect(), r = el.getBoundingClientRect(), k = this.k;
    const x1 = (r.left - c.left) / k, y1 = (r.top - c.top) / k, x2 = (r.right - c.left) / k, y2 = (r.bottom - c.top) / k;
    return { x1, y1, x2, y2, cx: (x1 + x2) / 2, cy: (y1 + y2) / 2 };
  }

  draw() {
    const svg = this.svg;
    svg.textContent = '';
    const W = this.canvas.offsetWidth, H = this.canvas.offsetHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);

    // fan-outs turn near their source, fan-ins near their target
    const outs = {}, ins = {};
    this.edges.forEach(e => { if (e.route === 'v') { outs[e.from] = (outs[e.from] || 0) + 1; ins[e.to] = (ins[e.to] || 0) + 1; } });

    // boxes a label must not sit on: every node and every container name
    this.obstacles = $$('.fl-node, .fl-gate, .fl-note, .fl-loop-h, .fl-zone-h, .fl-lane-h', this.canvas).map(n => this.box(n));
    const labels = [];
    for (const e of this.edges) {
      const A = document.getElementById(e.from), B = document.getElementById(e.to);
      if (!A || !B || !this.canvas.contains(A) || !this.canvas.contains(B)) { console.warn('flow: missing node', e.from, e.to); continue; }
      const a = this.box(A), b = this.box(B);
      let pts;
      if (e.route === 'rail') pts = this.railPts(e, a, b);
      else if (e.route === 'side') pts = this.sidePts(e, a, b);
      else pts = this.vPts(e, a, b, outs[e.from] > 1, ins[e.to] > 1);
      if (!pts) continue;
      // data-e names the edge for tools/flowshot.mjs ("from to", as declared)
      const g = el('g', { class: 'fe' + (e.dash ? ' fe-dash' : ''), 'data-tone': e.tone || null, 'data-e': `${e.from} ${e.to}` });
      g.appendChild(el('path', { class: 'fe-line', d: rounded(shorten(pts, HEAD - 1)) }));
      g.appendChild(el('path', { class: 'fe-head', d: head(pts) }));
      svg.appendChild(g);
      if (e.label) labels.push({ e, pts, g });
    }
    // labels last, so no line is drawn over one
    labels.forEach(({ e, pts, g }) => this.label(e, pts, g));
  }

  vPts(e, a, b, fanOut, fanIn) {
    const x0 = a.cx, y0 = a.y2, x1 = b.cx, y1 = b.y1;
    if (Math.abs(x0 - x1) < 1.5) return [[x1, y0], [x1, y1]];
    const room = Math.max(0, y1 - y0);
    const turn = e.turn || (fanOut ? 'a' : fanIn ? 'b' : 'mid');
    const t = Math.min(TURN, room / 2);
    const ym = turn === 'a' ? y0 + t : turn === 'b' ? y1 - t : (y0 + y1) / 2;
    return [[x0, y0], [x0, ym], [x1, ym], [x1, y1]];
  }

  sidePts(e, a, b) {
    const s = e.side || (b.cx < a.cx ? 'l' : 'r');
    const x0 = s === 'l' ? a.x1 : a.x2, y0 = a.cy;
    const outward = s === 'l' ? b.cx < x0 - 4 : b.cx > x0 + 4;
    if (outward) return [[x0, y0], [b.cx, y0], [b.cx, b.y1]];
    // the target sits under the node: step out, then down into its top if
    // that point is over it, else down to just above it and across
    const xo = x0 + (s === 'l' ? -TURN : TURN);
    if (xo > b.x1 + 12 && xo < b.x2 - 12) return [[x0, y0], [xo, y0], [xo, b.y1]];
    const ym = b.y1 - Math.min(TURN, (b.y1 - a.y2) / 2);
    return [[x0, y0], [xo, y0], [xo, ym], [b.cx, ym], [b.cx, b.y1]];
  }

  railPts(e, a, b) {
    const loop = document.getElementById(e.rail);
    if (!loop) { console.warn('flow: missing rail', e.rail); return null; }
    const s = e.side || 'r';
    const L = this.box(loop);
    const cs = getComputedStyle(loop);
    const gut = parseFloat(s === 'r' ? cs.paddingRight : cs.paddingLeft) || 40;
    const gx = s === 'r' ? L.x2 - gut / 2 : L.x1 + gut / 2;
    const x0 = s === 'r' ? a.x2 : a.x1, x1 = s === 'r' ? b.x2 : b.x1;
    return [[x0, a.cy], [gx, a.cy], [gx, b.cy], [x1, b.cy]];
  }

  /* A label sits on its arrow, at the first spot clear of every box,
     searching outwards from the middle of the arrow's longest run (on a
     rail: the gutter run, with the text turned to read upwards). Placed
     last, so no line is drawn over a label. */
  label(e, pts, g) {
    const grp = el('g', { class: 'fe-label' });
    const rect = el('rect', { rx: 4 });
    const text = el('text', { 'text-anchor': 'middle', dy: '0.35em' });
    text.textContent = e.label;
    grp.append(rect, text);
    g.appendChild(grp);
    const w = text.getComputedTextLength() + 12, h = 18;
    Object.entries({ x: -w / 2, y: -h / 2, width: w, height: h }).forEach(([k, v]) => rect.setAttribute(k, v));

    const segs = [];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (len > 0.5) segs.push({ x0, y0, x1, y1, len, vert: Math.abs(x1 - x0) < 1 });
    }
    const turnRail = s => e.route === 'rail' && s.vert;
    const pref = segs.reduce((a, s) => ((e.route === 'rail' ? (s.vert ? 1 : 0) : 1) * s.len > (e.route === 'rail' ? (a.vert ? 1 : 0) : 1) * a.len ? s : a), segs[0]);
    const px = (pref.x0 + pref.x1) / 2, py = (pref.y0 + pref.y1) / 2;
    const cands = [];
    segs.forEach(s => {
      const n = Math.max(1, Math.floor(s.len / 4));
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = s.x0 + (s.x1 - s.x0) * t, y = s.y0 + (s.y1 - s.y0) * t;
        cands.push({ x, y, turned: turnRail(s), d: Math.hypot(x - px, y - py) });
      }
    });
    cands.sort((a, b) => a.d - b.d);
    const clear = c => {
      const hw = (c.turned ? h : w) / 2 + 2, hh = (c.turned ? w : h) / 2 + 2;
      return this.obstacles.every(o => c.x + hw <= o.x1 || c.x - hw >= o.x2 || c.y + hh <= o.y1 || c.y - hh >= o.y2);
    };
    const at = cands.find(clear) || cands[0] || { x: px, y: py, turned: turnRail(pref) };
    grp.setAttribute('transform', `translate(${at.x} ${at.y})${at.turned ? ' rotate(-90)' : ''}`);
  }
}

/* ---- geometry helpers ------------------------------------------- */
function el(tag, attrs) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) n.setAttribute(k, v);
  return n;
}

/* Pull the last point back by d, so the line ends inside the arrowhead. */
function shorten(pts, d) {
  const p = pts.map(q => q.slice());
  const [x0, y0] = p[p.length - 2], [x1, y1] = p[p.length - 1];
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const k = Math.min(d, len) / len;
  p[p.length - 1] = [x1 - (x1 - x0) * k, y1 - (y1 - y0) * k];
  return p;
}

function head(pts) {
  const [x0, y0] = pts[pts.length - 2], [x1, y1] = pts[pts.length - 1];
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const ux = (x1 - x0) / len, uy = (y1 - y0) / len;
  const bx = x1 - ux * HEAD, by = y1 - uy * HEAD, w = HEAD_W / 2;
  return `M${x1},${y1} L${bx - uy * w},${by + ux * w} L${bx + uy * w},${by - ux * w} Z`;
}

/* Orthogonal polyline with rounded elbows. */
function rounded(pts) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1], [x, y] = pts[i], [nx, ny] = pts[i + 1];
    const l1 = Math.hypot(x - px, y - py), l2 = Math.hypot(nx - x, ny - y);
    const r = Math.min(RADIUS, l1 / 2, l2 / 2);
    if (r < 0.5) { d += ` L${x},${y}`; continue; }
    const ax = x - (x - px) / l1 * r, ay = y - (y - py) / l1 * r;
    const bx = x + (nx - x) / l2 * r, by = y + (ny - y) / l2 * r;
    d += ` L${ax},${ay} Q${x},${y} ${bx},${by}`;
  }
  const [lx, ly] = pts[pts.length - 1];
  return d + ` L${lx},${ly}`;
}
