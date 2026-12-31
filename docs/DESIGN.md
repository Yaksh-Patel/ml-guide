# Design system

Layout, colours, icons, motion, the classes used in topic files, diagrams and algorithm maps. [Back to the README](../README.md).

Tokens are defined twice at the top of `style.css` — `:root, [data-theme="dark"]` and
`[data-theme="light"]`. **Change a colour there, never in a rule.** The theme is resolved
by an inline script in `<head>` before first paint, so there's no flash of the wrong
palette.

The palette matches [yaksh-patel.github.io](https://yaksh-patel.github.io): cool ink
neutrals, a signal-teal accent, Space Grotesk for display, IBM Plex Sans for body,
JetBrains Mono for metadata only.

## Layout

| Token | Value | What |
|---|---|---|
| `--prose-w` | 720px | text column; text is centred in the article, tables start on its left edge and grow right |
| `--wide-w` | 1080px | article column cap; figures, grids, runners and wide tables break out to it |
| `--sb-w` | 248px | sidebar |
| `--main-pad` | 32px | `.main` side padding (16px up to 768px) |
| `--toc-w` | 208px | "on this page" rail, its own grid track at the far right |
| `--toc-gap` | 40px | between article and rail |
| `--fs-*` | 11 / 12 / 13 / 14 / 16 / 18 / 22 / 28 / 36 | type scale: `label` `meta` `caption` `small` `body` (`h3`) `lede` `h2` `title` `title-lg`; nothing readable under 11px |

| Viewport | Sidebar open | Sidebar collapsed |
|---|---|---|
| ≥ 1440px | rail; article 880px at 1440 | rail |
| 1200–1439px | **On this page** menu; article 968px at 1280 | rail |
| 769–1199px | menu | menu |
| ≤ 768px | sidebar is a drawer; menu | (same) |

`.content-shell` is a grid: the article, plus the rail track when a topic has 4+ headings and
the article would still have a wide tier beside it (table above). Otherwise the rail becomes
the top bar's **On this page** menu. Up to 768px the sidebar is a drawer opened from the top
bar's menu button; up to 560px the top-bar buttons are icon-only and figures go edge to edge.
From 769 to 1023px with the sidebar open, the top bar also goes icon-only (On this page,
Mark read; the reading time hides) so the topic title keeps room. The rail is sticky with
`margin-bottom: -96px`, so on short screens it is never pushed under the top bar; a rail
taller than the screen scrolls inside itself.
Nothing in the article can reach the rail, and `tools/layout_check.mjs` asserts it (run it
with `--sidebar collapsed` too). `#topic-container` is a size container (`article`): `.g2` /
`.g3` take as many columns as fit at 380 / 280px a card (at most 2 / 3), a lone last card
spans the row, and a `.g2` holding a table goes one column under 900px.

Tables are wrapped in a `.tbl-wrap` scroller by `enhance()` (a focusable, labelled region):
cells keep a 9ch minimum (26ch for long cells, `.tbl-long`), the first column stays in view
while scrolling, numeric columns (`.tbl-num`) are right-aligned with tabular figures.
A header row's empty top-left cell is `<td class="tbl-corner"></td>`, never an empty `<th>`
(axe empty-table-header): style.css makes it look like the header cells, and `wrapTables()`
counts it as a header cell. A `<th>` whose only content is maths needs words for screen
readers: `<span class="sr-only">…</span>` plus the KaTeX in `<span aria-hidden="true">`
(axe reads no text from `<math>`; the region name skips the hidden part). `.tbl-fit` tables
narrow their cell gutters to 6px at ≤ 380px so they fit at 360.

A top-level `.card` is an **open section**: no box, a number from a CSS counter, a hairline
above. A `.card-title` directly in the section (not in a card) is a **part heading** that
groups the sections after it (mono uppercase with a trailing hairline, neutral colour).

## Group colour and icons

Each group has a colour. Any element with `data-group="<group id>"` gets `--grp`, `--grp-bg`
and `--grp-bd` (style.css §1). app.js sets it on `.main` for the current topic, on each sidebar
group and on each home group, so section numbers, the rail marker, captions, progress bars and
the Run button all follow the topic's group. Callout colours stay semantic.

| Colour | Groups |
|---|---|
| blue | Maths & Statistics |
| amber | Evaluation & Experimentation, Applied Domains |
| green | Classical Models, Trees & Ensembles |
| cyan | Data, Tuning & Interpretation; Production & Governance |
| purple | Neural Network Foundations, Deep Learning Architectures |
| accent (teal) | Language Models & the LLM Era, Algorithm Maps, home |
| neutral (`--text2`) | Reference |

Neighbours in the sidebar never share a colour except the two related pairs (green, purple).
Red is kept for callouts. Long group names wrap to a balanced second line in the sidebar
(two lines at most) instead of an ellipsis.

Group icons are `<symbol>`s in the sprite at the top of `index.html` (24px viewBox, 1.5px
line). A group's `icon:` in `topics.js` is the symbol id, `i-g-<group id>`; add the symbol with
the group. Classical Models is axes with a fitted line, Trees & Ensembles a branching node,
Evaluation a gauge, Data/Tuning three sliders, Language Models a chat bubble with a sparkle.
No emoji in the shell.

## Motion

All of it is an enhancement: content is visible without JS, and none of it runs under
`prefers-reduced-motion` or without IntersectionObserver (`MOTION` in app.js).
- Blocks that start below the fold get `.rv`, then `.rv-in` as they scroll in (fade and
  rise 12px, once). `backwards` fill only, so hover transforms still work afterwards.
- The rail's `.toc-marker` slides to the active entry.
- The theme switch grows the new theme as a circle from the toggle (a view transition,
  `toggleTheme()`), with `.theme-switching` turning colour transitions off while it runs;
  the sun and moon cross-fade with a turn. Instant without `startViewTransition`.
- Home: the tiles rise in turn, the progress ring counts up and the group bars grow; the tab
  underline slides to the chosen tab; a panel rises in with its cards staggered (and the map's
  read stops fill in order) the first time it shows in a visit, then quickly (160 ms) after;
  a path card opened from its tile flashes once, the next stop on a path breathes three times;
  following a path slides the new topic into the Continue tile; the hero network animates
  and pauses off screen (still frame under reduced motion).
- Topic frame: the tldr's edge draws in and its bullets stagger; Check-yourself answers and
  derivation folds open smoothly (`::details-content` height) where supported, and snap open
  elsewhere or under reduced motion. Closing a long fold from its end button keeps the text
  after it still while the fold shrinks, so the summary slides back into view. Read-first
  chips stagger in; on phones they are one scrolling row with edge fades.
- Maths, tables and phone figures that scroll sideways fade the edge with more behind it
  (`.xs-l`/`.xs-r`, `scrollHints()`); a table's sticky first column takes a rule instead of
  the left fade.

## Component classes for topic content

| Class | Use |
|---|---|
| `.card` + `.cb .cg .ca .cr .cp .cc` | a top-level card renders as an open section (numbered heading, rule above, no box); inside `.g2`/`.g3` it is a light card and the colour class becomes its top edge |
| `.card-title` `.card-body` | inside a card. A `.card-title` directly in the section is a part heading |
| `.box` + `.story .ideal .mem .warn .info .tip` | callout; label goes in `.bl`, with no emoji (CSS draws the icon). `.mem` renders as a pull-quote |
| `.g2` `.g3` | two / three column grids, sized by the article container (one column when narrow) |
| `.bul` `.num` | styled `ul` / `ol` |
| `.tbl` | table: no box, hairline rows, starts on the text's left edge, as wide as its content (never narrower than the text column, never past the article); scrolls sideways in its `.tbl-wrap` when it must |
| `.formula` `.math-formula` `.formula-block` | maths and pseudo-code blocks |
| `.tag` + `.tb .tg .ta .tr .tp .tc` | inline pills |
| `.cgrid` `.ch` `.cg-cc` `.ctp .ctn .cfp .cfn` | confusion-matrix grid |
| `.anim-wrap` `.anim-title` | figure panel for an inline SVG diagram; the title shows as a caption below it |
| `.code-runner` | interactive Python block; `data-packages="numpy,pandas"` declares what Pyodide must load |
| `.sec-desc` | under the page title: **one** hook sentence, at most 30 words; anything it would list belongs in the tldr |
| `.tldr` > `.tldr-h` + `ul` | "In 30 seconds", right after `.sec-desc`: 3–4 one-line bullets (what it is, the one idea, when to use it, the trap). Inline maths is fine; avoid inline `\frac` |
| `.card.check` > `ol.qa` > `li` > `.qa-q` + `details.qa-a` > `summary` + `.qa-body` | "Check yourself", the last top-level card: 3–5 understanding questions, each answer behind a native reveal. frame.js flips the summary text and adds a Show all button |
| `aside.related` > `.rel-h` + `ul.rel-list` > `li` > `a.rel-link` (empty) + `.rel-why` | "Related", the last block: 3–4 links (smoke enforces it) to canonical homes, the topic's Algorithm Map first. frame.js fills "num Title" and the group colour; `.rel-why` is a short, specific reason |
| `nav.read-first` / `.rf-chip` | generated by frame.js from `prereqs`, plus a dashed "See it as a map" chip (`.rf-map`) when Related links an Algorithm Map; never written by hand. Related is also listed in the rail and the phone menu |
| `details.deep` > `summary` + `.deep-body` | folded optional steps (a derivation, a worked example) inside a top-level card, never around one; the result stays visible above it. The summary is plain text starting "Show …" (deep.js swaps it to "Hide …"). No figures or runners inside. A search hit inside opens it; it prints open. **Fold rule** (contract in deep.js): fold only worked steps, never a definition or a result; nothing under ~250 px open at 1440; at most two per card and about four per topic; labels ≤ 34 characters after "Show". A body over 400 px gets a "Hide …" button at its end (`closeAtEnd`) |

Every topic carries a diagram and a worked code example. The diagrams share one
visual language (L-shaped axes, mono micro-labels, the same six semantic hues),
so they read as one guide rather than 70 unrelated illustrations. Draw new ones
with the legacy palette hexes — section 8 of `style.css` maps those onto the
live tokens, so a diagram follows both themes for free.

## Diagrams

Every `.anim-wrap` figure but one (A/B Testing's power explorer, script-built) is drawn by a module in `tools/figures/` with the kit in
`tools/figkit.py`, and swapped into its topic by `python3 tools/figures/build.py <module>`
(only the `<svg>` changes; wrapper and caption stay). **Edit the module, never the SVG in the
topic file**: CI runs `build.py --verify`, which fails when the two differ. A module is
`f_<topic id>_<n>.py` with `TARGET = ('<topic id>', n)` (the n-th `.anim-wrap`, from 0); it
names the topic by id, never by number, so renumbering cannot break it.

- Canvas 560 wide (up to 640). app.js renders at most 1.45 px per unit, so every figure's text
  comes out the same size; labels are 10 / 9 / 8.5 units.
- Draw geometry first, then labels with `Fig.label()` / `Fig.along()`: they take the first spot
  clear of every label, line and edge. `Fig.check()` fails a figure whose text touches any of
  them; `tools/figure_lint.mjs` checks the rendered page (clipped or overlapping labels).
- Direct labels, no legend boxes; at most one takeaway line inside the figure.
- Arrows: one fixed-size head (`markerUnits="userSpaceOnUse"`), stopping short of the target.
- Colours: red = error / bad, green = correct / total, blue = primary series, amber = the thing
  to look at, purple = secondary.
- **Correctness first.** The 2026 figure revamp found many figures contradicting their own
  prose or code (wrong signs, hand-drawn curves with impossible numbers, mislabelled axes);
  what was wrong and why is recorded as "History:" in each module's docstring. Check a new
  figure against the text and code it sits next to, and when a number can be computed, compute
  it (several modules run the topic's own code).
- **Motion** is SMIL on one shared clock (`figkit.Anim`) with one easing. Set `Fig.still` to a
  time whose frame shows the whole picture: under `prefers-reduced-motion` app.js freezes the
  figure there, and it pauses animated figures while they are off screen.
- **Interactive figures** draw their static frame with a module and keep only the moving parts
  in their script; controls and readouts use `.fx-controls`, `.fx-chip`, `.fx-read`, `.fx-note`.
- Each SVG's `<defs>` ids are prefixed per figure at load time, because loaded topics stay in
  the page and duplicate ids (37 topics once shared `#ah`) make arrowheads vanish.
- **Phones:** a figure drawn below 85% of its design size gets an expand button that opens it
  full-screen, pannable and pinch-zoomable; the real SVG moves there and back.

## Algorithm maps (flowcharts)

The *Algorithm Maps* group holds one big flowchart per page. A map is **HTML, not an SVG
figure**: every box is a real element (selectable text, KaTeX maths), and
`assets/js/flow.js` draws all the arrows in one SVG layer from the boxes' measured
positions. A ResizeObserver redraws whenever anything moves (resize, browser zoom, maths
or fonts arriving), so an arrow cannot come loose from its box at any zoom.

- **Zoom:** the bar above each map has −, %, +, Fit (whole chart on screen) and Full
  screen (Esc leaves). The canvas is laid out at its natural width (at least 600px, or
  `data-min` on the `.flow`) and scaled with a transform, so text is re-rendered, never
  stretched. Narrower than that (phones), it starts fitted to the width. ⌘/Ctrl + wheel and
  trackpad pinch zoom around the pointer; dragging the background pans with a mouse.
- **Markup:** `.fl-stack` (vertical, arrows go in its gaps), `.fl-loop` + `.fl-loop-h`
  (loop with side gutters for loop-back rails; loops nest), `.fl-zone` + `.fl-zone-h`
  (a band that groups steps), `.fl-branches` (two columns under a gate), `.fl-row` of
  `.fl-lane` / `.fl-lane-main` (parallel lanes). Boxes: `.fl-node`, `.fl-node.fl-term`
  (start/end), `.fl-node.fl-mini`, `.fl-gate` (decision hexagon), `.fl-note` (inside a stack it
  is a callout in the right half, beside the arrow, not a step); inside them
  `.fl-k` kicker, `.fl-t` title, `.fl-b` body, `.fl-f` formula, `.fl-ex` worked numbers,
  `.fl-tag` pill. `data-tone` = blue / green / amber / purple / red / cyan on any of them.
- **Edges** are declared, never drawn: `<div class="fl-edges" hidden><i data-e="from to"
  data-route="v|side|rail" data-rail="loop-id" data-side="l|r" data-label="Yes"
  data-tone="amber" data-dash="1"></i></div>`. `v` goes bottom → top with an elbow (fan-outs
  turn near the source, fan-ins near the target); `side` leaves a gate's point; `rail` runs
  in a loop's gutter and enters the target's side (one rail per gutter per loop).
  Ids are page-unique (prefix them: `xg-`, `rf-`).

## A note on diagram colours

The inline SVGs across the topic files carry hardcoded hexes from the original dark
palette. Section 8 of `style.css` maps those 16 values onto the current design tokens, so
the diagrams now follow **both** themes — previously they were dark-only with a light-mode
patch. New diagrams can keep using the same hexes and they will be remapped too.
