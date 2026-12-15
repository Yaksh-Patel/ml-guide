/* ==========================================================
   deep.js — folded derivations (PLAN-v2 chunk 9).

   Markup contract (chunk 9 writes it into topic files):

   <details class="deep"><summary>Show the derivation</summary>
   <div class="deep-body"> …the folded steps: formulas, tables, prose… </div>
   </details>

   Rules: a fold sits INSIDE a top-level .card, never around one (search
   and the TOC count top-level cards). The result the steps lead to stays
   visible above the fold. Native <details>, so it works without JS, by
   keyboard, and Chrome's find-in-page opens it.

   Called by app.js: initDeep() once when a topic's HTML lands;
   revealHit() when a search hit opens a topic at a section.
   ========================================================== */

/* Per-topic setup (e.g. remember open folds, re-render maths/figures when
   a fold opens). */
export function initDeep(section) {
  // chunk 9
}

/* target: the card or figure a search hit points at. q: the query typed.
   Open any closed <details> (folds and Check-yourself answers) inside
   target whose text contains q, and return the element to scroll to
   (or null to keep the target). */
export function revealHit(target, q) {
  // chunk 9
  return null;
}
