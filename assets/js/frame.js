/* ==========================================================
   frame.js — the topic page frame (PLAN-v2 *Topic page frame*,
   wave 3 chunk 8). One frame on every topic page:

     .sec-title / .sec-desc        (topic file, unchanged)
     nav.read-first                generated here from topics.js prereqs
     div.tldr  "In 30 seconds"     topic file markup (3–4 bullets)
     …the sections…
     div.card.check "Check yourself"  topic file markup; answers are
                                   native <details class="qa-a">, so the
                                   reveal needs no JS, works by keyboard,
                                   and find-in-page / search reach it
     aside.related "Related"       topic file markup; link text and the
                                   number / group colour are filled here
     .topic-end / .pager           app.js, unchanged

   Algorithm Map pages (59–64) carry aside.related only.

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

   What this file adds (all of it an enhancement; the page reads fine
   without JS, minus the chips and the link titles):
   - Read first: nav.read-first[aria-label] > span.rf-label +
     a.rf-chip[data-group] > span.rf-num + span.rf-t + svg.rf-tick,
     one chip per prereq, in prereq order. Then, when the Related list
     links an Algorithm Map (group "maps") and this page is not a map
     itself, one a.rf-chip.rf-map[data-group="maps"] > svg.ico + span.rf-t
     "See it as a map" + svg.rf-tick, to the first such map (wave 4, T6).
     No prereqs: the nav holds only the map chip and no label. No prereqs
     and no map: no nav. On phones the row is one line that scrolls (5b).
   - Related: each EMPTY a.rel-link gets span.rel-num + span.rel-t from
     BY_ID (titles never go stale), plus span.rel-kind "map" and .rel-map
     on Algorithm Map pages. The link and its li get data-group (--grp).
     A link to an unknown id is left alone and logged.
   - Read state (paintFrame): .rf-read / .rel-read and an aria-label that
     says "read".
   - Check yourself: the summary text flips Show / Hide answer, and a
     button.qa-all after the list opens or closes every answer.
   - .tldr-h and .rel-h become level-2 headings (the Check yourself title
     already is one: markHeadings() in app.js, which also puts it in the
     "on this page" list).

   Called by app.js: initFrame() once when a topic's HTML lands
   (enhance), paintFrame() whenever read state changes.
   ========================================================== */

import { BY_ID } from './topics.js';

const TICK = '<svg class="ico rf-tick" aria-hidden="true"><use href="#i-check"/></svg>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/* Names start with the visible text, word for word (WCAG 2.5.3 label in name; the
   spans are joined by a space, which flex layout does not draw): a Related link to
   a map shows a "map" pill, so its name says "map"; a chip names the short title it shows. */
const label = (t, read, chip = false) => `${t.num} ${chip ? t.short || t.title : t.title}` +
  `${t.group === 'maps' ? (chip ? ' (Algorithm Map)' : ' map') : ''}${read ? ', read' : ''}`;
const hrefId = a => (a.getAttribute('href') || '').replace(/^#/, '');
const MAP_T = 'See it as a map';
const chipLabel = (a, t, read) => a.classList.contains('rf-map') ? `${MAP_T}: ${label(t, read)}`
  : a.classList.contains('rf-chip') ? label(t, read, true) : label(t, read);

/* topic: the BY_ID entry. isRead: id -> bool (app.js owns progress). */
export function initFrame(section, topic, { isRead } = {}) {
  if (!section || !topic) return;
  headings(section);
  readFirst(section, topic);
  related(section, topic);
  checks(section);
  paintFrame(section, isRead);
}

/* Re-mark read state: the ticks on Read-first chips and Related links. */
export function paintFrame(section, isRead) {
  if (!section || typeof isRead !== 'function') return;
  section.querySelectorAll(':scope > .read-first a.rf-chip, :scope > .related a.rel-link').forEach(a => {
    const t = BY_ID[hrefId(a)];
    if (!t) return;
    const read = !!isRead(t.id);
    a.classList.toggle(a.classList.contains('rf-chip') ? 'rf-read' : 'rel-read', read);
    if (a.dataset.filled) a.setAttribute('aria-label', chipLabel(a, t, read));
  });
}

function headings(section) {
  section.querySelectorAll(':scope > .tldr > .tldr-h, :scope > .related > .rel-h').forEach(h => {
    h.setAttribute('role', 'heading');
    h.setAttribute('aria-level', '2');
  });
}

/* Read-first chips, inserted after .sec-desc (or after the title if a
   page has no description), plus the generated map chip. Nothing when
   there are no prereqs and no map to point at. */
function readFirst(section, topic) {
  if (section.querySelector(':scope > .read-first')) return;   // a re-run (retry) keeps the first
  const pre = (topic.prereqs || []).map(id => BY_ID[id]).filter(Boolean);
  const map = topic.group === 'maps' ? null : relatedMap(section);
  if (!pre.length && !map) return;
  const anchor = section.querySelector(':scope > .sec-desc') || section.querySelector(':scope > .sec-title');
  if (!anchor) return;
  const nav = document.createElement('nav');
  nav.className = 'read-first';
  nav.setAttribute('aria-label', pre.length ? 'Read first' : 'Algorithm Map');
  nav.innerHTML = (pre.length ? '<span class="rf-label" aria-hidden="true">Read first</span>' : '') + pre.map(t =>
    `<a class="rf-chip" data-filled="1" data-group="${t.group}" href="#${t.id}" aria-label="${esc(label(t, false, true))}">` +
    `<span class="rf-num">${t.num}</span> <span class="rf-t">${esc(t.short || t.title)}</span>${TICK}</a>`).join('') +
    (map ? `<a class="rf-chip rf-map" data-filled="1" data-group="maps" href="#${map.id}" aria-label="${esc(`${MAP_T}: ${label(map, false)}`)}">` +
      `<svg class="ico" aria-hidden="true"><use href="#i-g-maps"/></svg><span class="rf-t">${MAP_T}</span>${TICK}</a>` : '');
  anchor.after(nav);
}

/* The first Algorithm Map the Related list links (Related puts it first). */
function relatedMap(section) {
  for (const a of section.querySelectorAll(':scope > .related a.rel-link[href]')) {
    const t = BY_ID[hrefId(a)];
    if (t && t.group === 'maps') return t;
  }
  return null;
}

/* Related: fill each empty a.rel-link with "<num> Title" from BY_ID, set
   data-group (colour) on it and its row, mark map pages (.rel-map). */
function related(section, topic) {
  section.querySelectorAll(':scope > .related a.rel-link').forEach(a => {
    const id = hrefId(a);
    const t = BY_ID[id];
    if (!t) { console.warn(`frame.js: ${topic.id} links Related to unknown topic "${id}"`); return; }
    a.dataset.group = t.group;
    a.closest('li')?.setAttribute('data-group', t.group);
    if (t.group === 'maps') a.classList.add('rel-map');
    if (a.textContent.trim()) return;   // authored text wins
    a.dataset.filled = '1';
    a.setAttribute('aria-label', label(t, false));
    a.innerHTML = `<span class="rel-num">${t.num}</span> <span class="rel-t">${esc(t.title)}</span>` +
      (t.group === 'maps' ? ' <span class="rel-kind">map</span>' : '') +
      TICK.replace('rf-tick', 'rel-tick');
  });
}

/* Check yourself: the summary says what a click will do, and one button
   per card (2+ questions) opens or closes every answer. */
function checks(section) {
  section.querySelectorAll(':scope > .card.check').forEach(card => {
    const all = [...card.querySelectorAll('details.qa-a')];
    const list = card.querySelector(':scope > .qa');
    let btn = card.querySelector(':scope > .qa-all');
    if (!btn && list && all.length > 1) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'qa-all';
      btn.addEventListener('click', () => {
        const open = !all.every(d => d.open);
        all.forEach(d => { d.open = open; });
      });
      list.after(btn);
    }
    const sync = () => {
      all.forEach(d => {
        const t = d.querySelector(':scope > summary > .qa-sum-t');
        if (t) t.textContent = d.open ? 'Hide answer' : 'Show answer';
      });
      if (!btn) return;
      const open = all.every(d => d.open);
      btn.textContent = open ? 'Hide all answers' : 'Show all answers';
      btn.setAttribute('aria-expanded', String(open));
    };
    all.forEach(d => {
      const s = d.querySelector(':scope > summary');
      if (s && !s.querySelector('.qa-sum-t')) s.innerHTML = '<span class="qa-sum-t"></span>';
      d.addEventListener('toggle', sync);
    });
    sync();
  });
}
