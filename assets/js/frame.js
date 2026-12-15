/* ==========================================================
   frame.js — the topic page frame (PLAN-v2 *Topic page frame*,
   wave 3 chunk 8). One frame on every topic page:

     .sec-title / .sec-desc        (topic file, unchanged)
     nav.read-first                generated here from topics.js prereqs
     div.tldr  "In 30 seconds"     topic file markup (3–4 bullets)
     …the sections…
     div.card.check "Check yourself"  topic file markup; answers are
                                   native <details class="qa-a">, so the
                                   reveal needs no JS and search indexes it
     aside.related "Related"       topic file markup; link text and the
                                   number / group colour are filled here
     .topic-end / .pager           app.js, unchanged

   Markup contract (chunk 8 writes it into every topic file):

   <div class="tldr"><div class="tldr-h">In 30 seconds</div>
   <ul><li>…</li><li>…</li><li>…</li></ul></div>

   <div class="card check"><div class="card-title">Check yourself</div>
   <ol class="qa">
     <li><div class="qa-q">Question?</div>
       <details class="qa-a"><summary>Show answer</summary>
       <div class="qa-body">Answer.</div></details></li>
   </ol></div>

   <aside class="related" aria-labelledby="rel-<id>"><div class="rel-h" id="rel-<id>">Related</div>
   <ul class="rel-list">
     <li><a class="rel-link" href="#xgb"></a><span class="rel-why">why go there</span></li>
   </ul></aside>

   Called by app.js: initFrame() once when a topic's HTML lands
   (enhance), paintFrame() whenever read state changes.
   ========================================================== */

import { BY_ID } from './topics.js';   // eslint-disable-line no-unused-vars (chunk 8 uses it)

/* topic: the BY_ID entry. isRead: id -> bool (app.js owns progress). */
export function initFrame(section, topic, { isRead } = {}) {
  readFirst(section, topic, isRead);
  related(section, topic);
  checks(section);
}

/* Re-mark read state (the ticks on Read-first chips and Related links). */
export function paintFrame(section, isRead) {
  if (!section) return;
  // chunk 8: toggle .rf-read / .rel-read on the chips and links
}

/* Read-first chips: nav.read-first > span.rf-label + a.rf-chip[data-group]
   per prereq, inserted after .sec-desc. Nothing when prereqs is empty. */
function readFirst(section, topic, isRead) {
  // chunk 8
}

/* Related: fill each empty a.rel-link with "<num> Title" from BY_ID, set
   data-group (colour), mark map pages (.rel-map). */
function related(section, topic) {
  // chunk 8
}

/* Check yourself: native <details>; anything extra (e.g. "Show all") here. */
function checks(section) {
  // chunk 8
}
