/* ==========================================================
   deep.js — folded derivations (PLAN-v2 chunk 9).

   Markup contract (chunk 9 writes it into topic files):

   <details class="deep"><summary>Show the derivation</summary>
   <div class="deep-body"> …the folded steps: formulas, tables, prose… </div>
   </details>

   Rules: a fold sits INSIDE a top-level .card, never around one (search
   and the TOC count top-level cards). The result the steps lead to stays
   visible above the fold. Native <details>, so it works without JS, by
   keyboard, and Chrome's find-in-page opens it. The summary is plain text
   that starts with "Show" (JS swaps it to "Hide" while open); no maths or
   markup in it. Keep figures and code runners out of folds: they are sized
   when the topic lands, and a closed fold has no size.

   Called by app.js: initDeep() once when a topic's HTML lands;
   revealHit() when a search hit opens a topic at a section.

   Events: a fold that opens dispatches `deep:open` (bubbles, detail = the
   <details>) from the fold, for anything else that measures on open.
   ========================================================== */

/* Per-topic setup: the Show/Hide label, and things measured while the fold
   was closed (a closed fold's content has no box, so app.js's edge fades
   on wide maths and tables saw nothing to scroll). */
export function initDeep(section) {
  if (!section || section.dataset.deep) return;
  section.dataset.deep = '1';
  section.querySelectorAll('details.deep').forEach(syncLabel);
  // toggle does not bubble; listen in the capture phase, once per section
  section.addEventListener('toggle', e => {
    const d = e.target;
    if (!(d instanceof HTMLDetailsElement) || !d.matches('details.deep')) return;
    syncLabel(d);
    if (!d.open) return;
    requestAnimationFrame(() => edgeHints(d));
    d.dispatchEvent(new CustomEvent('deep:open', { bubbles: true, detail: d }));
  }, true);
}

/* "Show the derivation" <-> "Hide the derivation". The authored label is
   kept in data-show; labels that do not start with "Show" stay as written. */
function syncLabel(d) {
  const s = d.querySelector(':scope > summary');
  if (!s) return;
  if (!s.dataset.show) s.dataset.show = s.textContent.trim();
  const show = s.dataset.show;
  const label = d.open && /^Show\b/.test(show) ? show.replace(/^Show\b/, 'Hide') : show;
  if (s.textContent !== label) s.textContent = label;
}

/* The same measure as app.js scrollHints(): fade the edge with more behind
   it (style.css .xs-l / .xs-r). The scroll listener that keeps it current
   was attached by scrollHints() when the topic landed; only the first paint,
   done while the fold was closed, is stale. */
function edgeHints(root) {
  root.querySelectorAll('.katex-display, .tbl-wrap, .tbl:not(.tbl-wrap > .tbl), .fig-scroll').forEach(el => {
    const over = el.scrollWidth > el.clientWidth + 1;
    el.classList.toggle('xs-l', over && el.scrollLeft > 1);
    el.classList.toggle('xs-r', over && el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  });
}

/* Leaf-ish text blocks, used to find where in a section the query sits. */
const TEXT_SEL = '.card-title, .anim-title, .bl, p, li, td, th, dt, dd, pre, h3, h4, h5, figcaption, summary, '
  + '.card-body, .qa-q, .formula, .math-formula, .formula-block, .katex-display';
const norm = s => (s || '').replace(/\s+/g, ' ').trim().toLowerCase();

/* target: the card or figure a search hit points at. q: the query typed.
   Opens every closed <details> (folds, Check-yourself answers) in the hit's
   section whose text contains q (case-insensitive, whitespace-normalised;
   failing that, any query word of 4+ characters). The section is the
   target plus the blocks after it up to the next top-level card or figure,
   the same span the search index gives a section. Returns the first block
   holding the match if that block was inside a fold just opened, so the
   page lands on the hit, or null when the first match was already visible
   (the target stays the scroll destination). Either way the destination
   is held in place while the page settles (hold()). */
export function revealHit(target, q) {
  const ql = norm(q);
  if (!target || ql.length < 2) return null;
  const span = [target];
  if (target.parentElement?.matches('.section')) {
    for (let el = target.nextElementSibling; el && !el.matches('.card, .anim-wrap'); el = el.nextElementSibling) span.push(el);
  }
  const closed = span.flatMap(el => [...(el.matches('details') ? [el] : []), ...el.querySelectorAll('details')])
    .filter(d => !d.open);

  const words = ql.split(' ').filter(w => w.length >= 4);
  const phrase = t => norm(t).includes(ql);
  const anyWord = t => { const n = norm(t); return words.some(w => n.includes(w)); };
  const hasPhrase = span.some(el => phrase(el.textContent));
  const has = hasPhrase ? phrase : words.length ? anyWord : null;
  if (!has) return null;

  // Where the first match sits, in page order: the innermost text block holding it.
  let first = null;
  for (const el of span) {
    const blocks = [...(el.matches(TEXT_SEL) ? [el] : []), ...el.querySelectorAll(TEXT_SEL)];
    first = blocks.find(b => has(b.textContent) && ![...b.querySelectorAll(TEXT_SEL)].some(c => has(c.textContent)));
    if (first) break;
  }

  const opened = closed.filter(d => has(d.textContent));
  opened.forEach(d => { d.open = true; });
  let dest = null;
  if (opened.length && first && opened.some(d => d.contains(first))) {
    // a match in a summary label: land on the fold itself
    dest = first.closest('summary') ? first.closest('details') : first;
  } else if (opened.length && !first) dest = opened[0];
  hold(dest || target);
  return dest;
}

/* app.js scrolls to the hit at once, but the page is still settling: maths
   renders (on a first visit), the section's entrance transform runs, and
   Chrome's scroll anchoring adjusts for the maths above. A hit deep inside
   a fold could end up under the top bar. For a moment, keep the element
   where app.js put it (72px from the top, as go() does) whenever the section
   changes size, and once more after the entrance animations; the first
   wheel, touch, key or click hands the page back to the reader. */
const TOP = 72;
function hold(el) {
  const section = el?.closest('.section');
  if (!section || typeof ResizeObserver === 'undefined') return;
  let raf = 0, done = false;
  const align = () => {
    raf = 0;
    if (done || !el.isConnected) return;
    const dy = el.getBoundingClientRect().top - TOP;
    if (Math.abs(dy) > 2) window.scrollTo({ top: Math.max(0, window.scrollY + dy), behavior: 'instant' });
  };
  const soon = () => { if (!raf) raf = requestAnimationFrame(align); };
  const ro = new ResizeObserver(soon);
  const stop = () => {
    if (done) return;
    done = true;
    ro.disconnect();
    if (raf) cancelAnimationFrame(raf);
    clearTimeout(t1); clearTimeout(t2);
    USER.forEach(ev => window.removeEventListener(ev, stop, true));
  };
  const USER = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
  USER.forEach(ev => window.addEventListener(ev, stop, { capture: true, passive: true }));
  ro.observe(section);
  const t1 = setTimeout(soon, 400);    // after .section.active fadein and .rv-in (≈ .3s)
  const t2 = setTimeout(() => { align(); stop(); }, 2500);
}

/* Print: a closed fold prints nothing, so open every fold for the print and
   close the ones that were closed afterwards. */
let printed = [];
if (typeof window !== 'undefined') {
  window.addEventListener('beforeprint', () => {
    printed = [...document.querySelectorAll('details.deep:not([open])')];
    printed.forEach(d => { d.open = true; });
  });
  window.addEventListener('afterprint', () => {
    printed.forEach(d => { d.open = false; });
    printed = [];
  });
}
