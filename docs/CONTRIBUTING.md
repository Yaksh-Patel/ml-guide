# Adding or editing a topic

How topics are ordered and numbered, and how to edit, add or move one. [Back to the README](../README.md).

## Reading order and numbering

Reading order and numbering are defined by the order of `assets/js/topics.js`. The twelve
groups run Maths & Statistics → Evaluation & Experimentation → Classical Models → Trees &
Ensembles → Data, Tuning & Interpretation → Neural Network Foundations → Deep Learning
Architectures → Language Models & the LLM Era → Applied Domains → Production & Governance →
Reference → Algorithm Maps. A topic's number and file name (`NN-slug.html`) follow its
position; `tools/renumber.py` keeps them in step. Topic **ids** never change (URLs, reading
progress and the sandbox's links use them).

## To edit content

Open the topic's file in `topics/`. Each one is a standalone HTML fragment whose root is

```html
<section class="section" id="sec-<id>"> … </section>
```

The `sec-<id>` must match the topic's `id` in the manifest — the router looks the section
up by that. Use the [component classes](DESIGN.md#component-classes-for-topic-content); don't add page-level `<style>` blocks.
Card titles are sentence case ("Why soft labels are better"); keep capitals for names,
acronyms and products.

Reading times in `topics.js` are computed, not guessed: after a sizeable edit (or a new topic)
run `python3 tools/reading_times.py` (dry run) and `--apply`. It counts the page's words at
216 wpm, with an allowance for each formula and figure; home's path totals add these up.

## To add or move a topic

1. Write `topics/NN-slug.html` with `<section class="section" id="sec-<id>">` (any number
   prefix will do).
2. Add one entry to **`assets/js/topics.js`** — the single source of truth — at its place in
   the reading order (or move an existing entry there):

```js
{ id: 'myid', num: '99', title: 'Full Title', blurb: 'One line for the home card',
  short: 'Sidebar Label', file: 'topics/99-slug.html', time: 12,
  prereqs: ['linalg'] },
```

3. Run `python3 tools/renumber.py` (dry run), then `--apply`. It sets every `num` from its
   position (maps continue after the last topic), `git mv`s each file to `<num>-<slug>.html`
   and rewrites its `file:`, and fixes prose cross-references of the form `<num> <Title>`
   ("Derived in 13 Support Vector Machines"). A new topic gets a new id; existing ids never
   change.

That's it. The sidebar, home grid, learning-path map, search index, prev/next order,
progress total and breadcrumbs are all derived from that array. **Nothing else needs
editing** — the previous version required the same topic to be declared in four separate
places (sidebar markup, `TOPIC_FILES`, `TOPIC_META`, `TOPIC_NAMES`) plus twice more in the
home page, and one topic had already fallen out of sync and become unreachable.
