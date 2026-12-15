# UI critique v2 (wave 4, chunk 13)

Two Fable 5.2 critiques of the finished v2 site, written 2026-12-15 against `def9e3d`:
**Part 1** the new home across its four tabs, **Part 2** the topic page frame and folds (rf, calc,
attention, plus a 58-topic sweep). Both looked at 1440 and 390, dark and light, sidebar open and
collapsed. Screenshots and measurement scripts stayed in the session scratchpad (paths below are
not in the repo). The previous critique is [ui-critique.md](ui-critique.md) (2026-12-13).

## How the batches were run

The two critics' shell batches (HS, TS) were merged into one owner, **S**. The End of topic +
pager CSS that Part 2 gave to TA went to S too (Part 1's HS also claimed it), and TD (Open
sections) ran with TB. Groundwork `9b29047`: `assets/js/paths.js` (the active-path contract for
H1, key `ml-guide-path`) and the H3 one-liner.

| Fixer | Issues | Owns |
|---|---|---|
| HA | H2, H6, H18, tile parts of H1 / H5 / H19 | home header + tiles (markup, CSS, `paintContinue`, tile blocks of `buildHome` / `paintHome`) |
| HB | H4, H12, path parts of H1 / H5 / H19 | Paths panel, `PATHS` in topics.js |
| HC | H7, H10, H11, H13, parts of H5 / H14 / H19 | Map, All topics, Progress panels, footer |
| HD | H8 (tab functions), H9 | tab strip, home routing, §7b |
| S | H3, H8 (`go()`), H14 tokens, H15–H17, H1 end-of-topic, T7 pager / button, T16, T17, T3 `.te-home` | tokens, sidebar, top bar, end of topic + pager, breadcrumb, `buildToc`, `index.html`, smoke.mjs |
| TA | T1 (CSS), T3, T5, T6, T7 (Related list), T8, T15 | `frame.js`, style.css 5b |
| TB | T2, T3 (fold pill), T4 (rule), T9, T10, T11 (CSS), T15, T19 | `deep.js`, style.css 5c + Open sections |
| TC | T1 (descriptions), T4 rulings, T7 (Related cap), T11–T14, T18 | `topics/*.html` (not home) |

**Owner decisions** were taken at each critic's recommended default (all ten in Part 1 §4, all
seven in Part 2 §5): revertable; listed in STATUS.

---

# Part 1 · Home page critique (v2 wave 3, chunk 10)

Written 2026-12-15 against HEAD `def9e3d`, from 145 headless-Chrome screenshots of a local static
server plus the source (`topics/00-home.html`, `assets/js/app.js` home functions, `assets/style.css`
1630–2192, `assets/js/topics.js` `PATHS`). Read-only pass: nothing here is built.

Everything is under `/private/tmp/claude-501/s/815629232426/scratchpad/critique-home/`:

- `shots/<tab>-<width>-<theme>-sb<open|closed>-<seed>-<fold|full>.png`: the matrix. Four tabs ×
  1440 / 390 × dark / light × sidebar open / collapsed, seed `mid` (15 pages read in 7 groups, last
  opened = Gradient Boosting); plus `fresh` (nothing read), `pathdone` (Statistics and Production
  paths complete) and 1280 / 1024 / 768 for Paths, Map, All.
- `shots/st-*.png`: states (hover, focus, mid-switch, deep links, all 64 read, reduced motion,
  drawer, phone folds, the `#rf` breadcrumb and end block, 1920, 1440×720).
- `metrics.json`, `states.json`: the measurements quoted below (`getBoundingClientRect`, computed
  styles, contrast against the resolved background). Scripts: `lib.mjs`, `matrix.mjs`,
  `states.mjs`, `fresh.mjs`.

Note on the `-full` shots: a deep link to a tab scrolls the page (H8), so the sticky top bar and
sidebar are painted mid-image in those captures. That is a capture artefact, not a layout bug.

### 1. Overall impression

The rebuild did what the plan asked at 1440. The page went from 5,678 px to 1,510–2,233 px, the
first screen holds header, tiles and the strip (strip at y = 562 of 900), all three tiles are the
same height (351 × 244), no panel passes 1.5 screens, the tab strip is a correct WAI-ARIA tablist
(arrows, Home / End, roving tabindex, URL replaced not pushed, Back from a topic returns to the
same tab and filter), reduced motion stops every animation (0 running), and both themes hold up.
It looks like the same product as the topic pages.

Three things keep it from being good:

1. **Reading paths are a home-page decoration, not a way to read.** The page promises that a path
   "remembers where you are", but the moment you open a topic the path is gone: the end-of-topic
   button and `j` / `k` follow the global order. The Continue tile ignores paths too, so the first
   screen can show two different "next" topics.
2. **The phone got the desktop layout stacked, not a phone layout.** Three tiles stack to 685 px,
   the strip lands at y = 1025 on an 844 px screen, the Reading paths tile is followed 190 px later
   by a panel that repeats it row for row, and most rows are 26–36 px tall.
3. **The same facts are repeated instead of one of them being made useful.** Per-group progress
   appears six times, "58 topics · 6 maps" three times in the first 250 px, the Continue topic
   three times, and the Progress tab adds nothing the tile and sidebar do not already say.

There is also one plain regression: the sidebar percentage is stuck at 0 % on every page (H3).

### 2. Issues, ranked

Effort: S = an hour or two, M = half a day, L = a day or more.

#### H1 · Paths cannot be followed once you leave home (product gap)

- **What.** `paintTopicEnd()` builds "Mark read and continue: <next>" from `ORDER[i + 1]`, and the
  pager and `j` / `k` do the same. A reader on *Interview sprint* who finishes Confusion Matrix is
  sent to Calibration (not on the path) instead of Linear & Logistic Regression. The only way to
  follow a path is to return home after every topic.
- **Competing answers.** In `paths-1440-dark-sbopen-mid-fold.png` the Continue tile says Gradient
  Boosting while the first two path cards say "Continue this path · Confusion Matrix & ROC". With
  the map preview that is seven "continue" suggestions on one page (tile, preview, five cards) and
  no notion of which path the reader is on.
- **Why it matters.** Paths are the default tab and a third of the first screen. As built, they
  are a second table of contents with progress bars.
- **Fix.** One active path, stored as `ml-guide-path` (a path id or absent).
  - Home side: set it when the reader uses `.hpath-go` or a `.hpath-item`; mark the active card and
    tile row (`.hpath-active`, `.tpath-active`, with CSS rules for both); `paintContinue()` prefers
    the active path's first unread topic and its kicker says "Continue · Interview sprint"; a
    "Leave path" link on the active card clears it.
  - Shell side: `paintTopicEnd()` and `paintPager()` offer "Next on Interview sprint: <topic>" when
    the current topic is on the active path, and fall back to today's behaviour otherwise.
- **Effort.** L in total (home M, shell M). Scope call: see section 4.
- **Touches.** HB: `buildHome` paths block, `paintHome` path block, `pathStats`, Paths panel CSS.
  HA: `paintContinue`, Three tiles CSS. HS: `paintTopicEnd`, `paintPager`, `initKeys`.

#### H2 · Phone: the first screen is tiles, and the default tab starts at 1071 px

- **Measured at 390 × 844** (`paths-390-dark-sbopen-mid-full.png`, `metrics.json`): hero 217 px,
  tiles 215 + 206 + 240 px (685 px with gaps), strip at y = 1025, panel at y = 1071. The plan's
  "first screen shows header, tiles and the tab strip" is missed by 181 px, and the page is
  2,875 px tall.
- **Literal duplicate.** The Reading paths tile (five names, n / m, a bar each, 240 px) is followed
  by the Paths panel, whose folded cards show the same five names, counts and bars.
- **Tablet.** At 1024 the strip is at y = 811 and at 768 it is at y = 782, because the paths tile
  takes its own row (712 × 244 for five short lines, `paths-1024-dark-sbopen-mid-fold.png`).
- **Fix** (Three tiles block, `@container article (max-width: 540px)`):
  - `.tile-paths { display: none }`. The panel below is the same list, and each folded card
    already has its "Continue this path" link.
  - `.tile-prog` becomes one row: ring 40 px, "15 of 64 pages read", the By group link at the
    right. Hide `.tprog-bars` and `.tprog-sub`.
  - `.home-hero-sub`: drop the trailing clause on phones (wrap "each written as … learning it" in
    a span hidden at ≤ 540 px), which takes the sub from four lines to two.
  - Expected: hero ≈ 165, Continue 215, progress ≈ 72, strip at ≈ 520.
  - At 541–820 px, give `.tpaths` two columns so the full-row paths tile is ≈ 150 px, not 244.
- **Effort.** S–M.
- **Touches.** HA: `00-home.html` lines 3–51, Header and Three tiles blocks.

#### H3 · Regression: the sidebar percentage is stuck at "0%"

- **What.** `index.html:148` has `<span id="home-pct">0%</span>`. Commit `23f1c29` deleted the line
  in `paintProgress()` that updated it (`const hp = $('#home-pct'); …`). Every state reads "0%",
  including all 64 read: "64 / 64 READ … 0%" in `st-alldone-1440-dark-fold.png`, and `sbPct: "0%"`
  for every entry in `states.json`.
- **Why it matters.** It is on every page of the site, beside a correct count.
- **Fix.** Restore the line in `paintProgress()`, and add a smoke check that `#home-pct` matches
  the ring label.
- **Effort.** S.
- **Touches.** HS: `paintProgress`, `tools/smoke.mjs`.

#### H4 · The Paths panel is a 75-row wall

- **Measured.** 1,267 px at 1440 (1.41 screens, 83 px under the limit), 1,731 px at 1024 (1.92
  screens) and at 768 (2.05 screens). Five cards and 75 numbered rows for 50 distinct topics:
  Interview sprint and Classical ML share 13 topics (`paths-1440-dark-sbopen-mid-full.png`).
- **Row size.** Rows are 311 × 28 px, the smallest link rows on the site.
- **Order.** `packPaths()` masonry puts card 5 (Production) under card 1 and card 4 (Statistics)
  under card 3, so visual order is 1-5 / 2 / 3-4 while Tab order is 1-2-3-4-5. Card heights are
  753 / 837 / 725 / 361 / 389, so column 2 ends 300 px above the others.
- **Colour.** The numbered circles take each topic's group colour, so Interview sprint is a
  five-colour column with no legend. Filled circle and trailing tick both mean "read", and the
  tick column reserves 16 px on every row.
- **Why it matters.** "One thing at a time" was the point of the tabs. This panel is every path's
  every stop at once, and the next stop is marked only by a 4 px halo.
- **Fix.**
  - Show a window, not the list: each card shows the last read stop, the next unread (larger, in
    the group colour) and the three after it, then "Show all 20". The phone `.hpath-toggle`
    already does the fold, so move it out of the 560 px media query and fold on a `.hpath-brief`
    class that hides `li` outside the window.
  - A card opened by its tile row or by `#home/paths/<id>` shows the whole list.
  - Delete `packPaths()` and `.hp-masonry`. Cards become about 300 px tall in a plain 3 + 2 grid,
    reading order matches DOM order, and the panel is about 700 px at 1440 and about 1,000 px at
    1024.
  - Remove `.hpi-tick` (the filled circle already says read) and give the minutes column the room.
  - Row height: `.hpath-item { padding: 6px 6px 6px 0 }`, giving 36 px.
- **Effort.** M. Default state is an owner call (section 4).
- **Touches.** HB: `buildHome` paths block, `packPaths`, `setPathOpen`, `paintHome` path block,
  Paths panel CSS, `.hpath*` rules in the phone block.

#### H5 · Tap targets under 44 px at 390

Measured (`metrics.json` `small`, `states.json` `phoneRows` / `chips390` / `map390`):

| Element | Size (px) | Count | Batch |
|---|---|---|---|
| `.tmap-node` (map stop) | 26 × 26, 31 px pitch | 64 | HC |
| `.hpath-item` (path row, open card) | 328 × 28 | 75 | HB |
| `.hpath-toggle` ("Show the 20 topics") | 134 × 30 | 5 | HB |
| `.hpath-go` ("Continue this path") | 328 × 33 | 5 | HB |
| `.ht` (All topics row, open group) | 358 × 33 | up to 64 | HC |
| `.hf-chip` (filter chip) | 31 tall | 13 | HC |
| `.hprog-name` (Progress row link) | 230 × 24 | 12 | HC |
| `.hprog-reset` | 117 × 38 | 1 | HC |
| `.tpath` (tile path row) | 324 × 36 | 5 | HA |
| `.tile-more` ("By group") | 70 × 22 | 1 | HA |
| `.hc-go` (Continue button) | 108 × 41 | 1 | HA |

- **Detail.** The phone rule sets `.ht { padding: 11px 2px }`, but `.hg-index .ht` (7 px) is more
  specific and wins, so the open group in the index has 33 px rows (`all-390-dark-sbopen-mid-fold.png`).
- **Fix** (all inside the 560 px phone block or the tile block):
  - `.hg-index .ht { padding: 12px 2px }`.
  - `.hpath-item { padding: 9px 6px 9px 0 }`.
  - `.hpath-toggle { padding: 12px 0 }`, `.hpath-go { padding: 14px 0 12px }`.
  - `.hf-chip { padding: 11px 14px }`.
  - `.hprog-row { padding: 0 }` with `.hprog-name { padding: 12px 0 }`.
  - `.tpath { padding: 10px 0 }`.
  - `.tile-more { padding: 11px 0; margin-bottom: -11px }`.
  - `.hc-go { padding: 12px 16px 12px 20px }`.
  - Map stops: see H10.
- **Effort.** S.
- **Touches.** HA, HB and HC, each in its own block.

#### H6 · A first-time visitor gets two empty dashboards

- **What.** With nothing read (`paths-1440-light-sbopen-fresh-fold.png`) the Progress tile says
  "0%", "0 of 64 pages read", "0 of 12 groups complete", and the paths tile lists five rows of
  "0 / 20" with empty bars. Two thirds of the tile row is zeros, and nothing says what a path is
  or which to pick.
- **Light theme.** The twelve empty bars are full-height pastel blocks (`.tpb` background =
  `color-mix(--grp 12%, --bg4)`), which read as twelve *full* bars at 0 %.
- **Fix.**
  - `paintHome`: when `done === 0`, set `.home-tiles[data-fresh]`.
  - Progress tile when fresh: replace ring and bars with three lines ("Read a page · press `m` or
    the button at its end · it shows up here, kept in this browser only").
  - Paths tile when fresh: `.tpath-n` shows "20 topics · 4 h 37" instead of "0 / 20", with the lead
    line "New here? Start with Classical ML."
  - Bars track: `.tpb { background: var(--bg4) }` with a 2 px `--grp` foot, so empty reads empty
    in both themes.
  - Never print "0 of 12 groups complete": show `.tprog-sub` only when `complete > 0`, otherwise
    "about 15 h of reading" (the real total from the `time` fields).
- **Effort.** S–M.
- **Touches.** HA: `00-home.html` tiles, `paintHome` tile block, Three tiles CSS.

#### H7 · Per-group progress is shown six times; the Progress tab adds nothing

- **Where "n of m in group g" appears:** sidebar counts, the tile's twelve bars, map row counts,
  filter chips, All-topics group headers, Progress rows. The Progress tab
  (`progress-1440-dark-sbopen-pathdone-full.png`) is the sidebar with wider bars.
- **Tile bars.** Twelve unlabeled 22 × 34 px blocks. The group name exists only as a `title` on a
  non-focusable `<li>`, so touch and keyboard users cannot tell which bar is which.
- **Keys card.** It sits on the Progress tab, which it has nothing to do with, and
  `(hover: none)` hides it, leaving one lonely card on tablets.
- **Phone.** The bar column is 56 px wide (`grid-template-columns: 1fr 56px 40px`), so 1 / 5 is an
  11 px sliver (`progress-390-light-sbopen-mid-fold.png`).
- **Fix.**
  - Make the Progress tab the place for what nothing else shows: time read and left overall
    ("3 h 10 read · 12 h left"), minutes left per group at the right of each row, and each row's
    next unread topic as the link ("next: Gradient Boosting") instead of an unmarked group name.
  - Rename `.hprog-sum` to a proper lead line.
  - Move Keys to the footer as a compact inline row and drop the card.
  - Tile bars: make each `.tpb` an `<a href="#home/all/<group>">` with `aria-label`, and show the
    hovered or focused group's name and count in `.tprog-sub`.
  - Phone: `.hprog-row { grid-template-columns: minmax(0, 1fr) 40px }` with the bar on a second
    grid row at full width.
- **Effort.** M.
- **Touches.** HC: `00-home.html` lines 92–115, Progress panel CSS, `buildHome` progress block,
  `paintHome` `.hprog` lines. HA: tile bars. Keys in the footer: HC (Footer block).

#### H8 · Deep links and in-page links scroll when they should not

- **Measured** (`states.json`): at 1440 × 900 any `#home/<tab>` load, including a plain reload,
  lands at `scrollY = 498` with the strip at y = 64, so header and tiles are gone
  (`map-1440-dark-sbopen-mid-fold.png`).
- **Cause.** `showHomeView()` scrolls when `top > innerHeight * .6`. The strip sits at 562, so it
  scrolls on a 900 px window (limit 540) but not on a 1000 px one. Same URL, different page.
- **Also.** The tile's "By group" link scrolls 490 px to reveal a strip that was already on screen
  (`st-bygroup-click-1440-dark.png`). A bad URL (`#home/nope`) is corrected to `#home` but still
  scrolled to 498 (`st-deeplink-bad-1440-dark-fold.png`).
- **Fix** in `showHomeView()`:
  - Scroll only when the strip is not visible: `top < 56 || top > innerHeight - 140`.
  - Never scroll when `homeView.bad` was corrected.
  - Never scroll on first load without a `sub`; keep the scroll for `#home/paths/<id>` and
    `#home/all/<group>` arriving from a topic.
- **Effort.** S.
- **Touches.** HD: `showHomeView`, `setHomeTab`, the home branch of `go()` at about line 1709
  (coordinate with HS).

#### H9 · Every tab switch replays up to 1.7 s of entrance choreography

- **Inferred from the CSS, not seen in stills** (§7b `.tab-in`, `.tmap-anim`):
  - Paths: cards rise at 60 + 70·k ms, then 75 rows slide in at 160 + 22·i ms, last row settled at
    about 1.0 s.
  - Map: read stops fill at 200 + 16·i ms, up to 1.66 s for stop 64, then the next stop pulses
    from 1.1 s to 2.2 s.
  - Progress: rows at 40 + 30·i ms, settled at 0.72 s.
- **Seen.** `st-midswitch-110ms-1440-dark.png`: 110 ms after the click the first three Progress
  rows are partly faded in and the rest are absent.
- **Why it matters.** `setHomeTab()` replays this on *every* switch, and arrow keys activate tabs
  automatically, so holding → runs four choreographies. An arrival flourish is right for this
  site; a tab switch should feel instant from the second time on.
- **Fix.** In `setHomeTab()`, play the long version once per panel per visit
  (`panel.dataset.seen`); after that add `.tab-in-quick` (opacity and 6 px rise, 160 ms, no child
  stagger; needs its CSS rule). Cap the row stagger at index 8
  (`animation-delay: calc(160ms + min(var(--i), 8) * 22ms)`). Keep the map fill for
  `homeEntrance()` only.
- **Effort.** S.
- **Touches.** HD: `setHomeTab`, `replayFor`, §7b CSS.

#### H10 · Map: a number grid on phones, dead space on desktop, a third copy of Continue

- **Phone** (`map-390-light-sbopen-mid-fold.png`): no preview panel (it needs an 880 px
  container) and the title tooltip is hover-only, so the map is 64 numbered circles with no topic
  names. A tap navigates straight away (verified: tap on 10 → `#calibration`). Stops are 26 px
  with 5 px gaps.
- **Desktop** (`st-map-hover-1440-dark.png`): the stops column is 536 px wide, the preview starts
  at x = 1015, and rows end between x = 709 and 869, leaving a 146–306 px void. The preview is
  vertically centred on the whole map, so hovering row 1 or row 12 puts the eye about 250 px away.
- **Duplicate.** The preview's default state repeats the Continue tile word for word (title,
  blurb, minutes, prerequisites), 400 px below it.
- **Fix.**
  - Phone: show `.tmap-preview` below the map at every width (pinned with `position: sticky;
    bottom: 12px` inside `.topic-map`). On `(hover: none)` the first tap on a stop selects it
    (`aria-current`, paints the preview) and the preview's Open link navigates. Stops 34 px with
    `gap: 10px 8px`: the 7-stop rows then need 286 px of the 302 px available and the 4–6 stop
    rows stay on one line.
  - Desktop: `.tmap-body { grid-template-columns: max-content minmax(260px, 1fr); gap: 40px }`
    and `align-self: start` with `position: sticky; top: 88px`, so the preview sits beside the
    stops.
  - Default state: show the legend instead of the Continue topic (hollow = unread, filled = read,
    halo = next, hover a stop to preview).
- **Effort.** M.
- **Touches.** HC: Map panel and Learning path preview CSS, `paintPreview`, `initMapPreview`,
  `00-home.html` lines 70–83.

#### H11 · All topics: the chip row duplicates the headers and is a 2,648 px scroller on phones

- **Desktop** (`all-1440-light-sbopen-mid-full.png`): 13 chips wrap to three ragged rows (107 px,
  y = 632–739), directly above twelve group headers with the same names and counts, and 60 px to
  the right of a sidebar that lists them a third time.
- **Phone** (`all-390-dark-sbopen-mid-fold.png`): the strip's `scrollWidth` is 2,648 px in a
  390 px viewport (6.8 screens, chips 133–258 px wide). There is no edge fade
  (`mask-image: none`), the scrollbar is hidden, and the accordion beneath already lists every
  group.
- **Fix.**
  - Phone: unselected chips show icon and count only (the name in a `.sr-only` span plus `title`);
    the selected chip shows its name. That takes the strip to about 850 px. Add `mask-image:
    linear-gradient(90deg, #000 calc(100% - 32px), transparent)` and scroll the pressed chip into
    view in `applyFilter()`.
  - Desktop: one row. Chips `flex: none` in an `overflow-x: auto` row with the same fade, or
    (preferred) hide the chip names below a 1,200 px container and keep them above it.
- **Effort.** S–M.
- **Touches.** HC: All topics panel CSS, phone block, `applyFilter`, `buildHome` filter block.

#### H12 · Path rows truncate real titles

- **Measured.** At 1280, 15 of 75 `.hpi-t` are ellipsised (9 distinct titles, including "Linear &
  Logistic Regression" and "A/B Testing & Experimentation") and 3 of 5 `.hpath-go-t` targets are
  cut. At 1440 the same happens to "XGBoost, LightGBM & CatBo…", "Backpropagation & Training L…",
  "LLMs: Scaling, Alignment & U…" and "Normalization & Regularizati…"
  (`paths-1440-dark-sbopen-mid-full.png`).
- **Fix.** `topics.js` already has a `short` per topic (for example "Deep-Net Norm &
  Regularization"). Use `t.short` in `.hpi-t` and `.hpath-go-t` with the full title in `title` and
  the `aria-label`. Dropping the tick column (H4) returns another 26 px.
- **Effort.** S.
- **Touches.** HB: `buildHome` paths block, `paintHome` path block.

#### H13 · Three names for two things; the Map panel is styled unlike its siblings

- **Names.** Tab "Paths", tile "Reading paths", card link "Continue this path", and then the Map
  tab's visible heading is "Learning path" (singular) for something that is not one of the five
  paths.
- **Styling.** Map is the only panel with a visible `h2` and the only one in a bordered card
  (`.topic-map`, 26 px padding). The other three have `sr-only` headings and sit on the page
  background, so switching tabs changes the chrome as well as the content.
- **Fix.** Make the Map heading `sr-only` and call it "Map"; turn the one-liner into a
  `.panel-lead` like Paths has; remove `.topic-map`'s background, border and padding (keep
  `container-type`). Give All topics and Progress a `.panel-lead` too, so every panel opens the
  same way.
- **Effort.** S.
- **Touches.** HC: `00-home.html` lines 70–95, Section headings and Map panel CSS.

#### H14 · Light theme: group-coloured 11 px numerals fail contrast

- **Measured** (`metrics.json` `contrast`): trees green at 11 px is 3.83 : 1 for `.hpi-n`,
  `.tmap-node.tmap-read span` and `.ht .hn`; unread map stops 4.08 : 1; `.hpath-go-t` for the prod
  group 4.35 : 1 at 13 px. Dark theme: `.tp-meta` 4.36 : 1 at 12 px on the preview's tinted
  background. `.as-desc` is 4.54 : 1, a pass with no margin.
- **Fix.** The token fix is the right one (light `--green` and the prod colour to ≥ 4.6 : 1 on
  white and on their own `-bg` tint, in `style.css` §1), and it belongs to the shell batch. Home
  side: `.tp-meta { color: var(--text2) }`.
- **Effort.** S.
- **Touches.** HS: tokens. HC: `.tp-meta`.

#### H15 · On home the top bar repeats the sidebar and the hero, with a scroll line that means nothing

- **What.** The first 250 px at 1440 read "ML Atlas · 58 TOPICS · 6 MAPS" (sidebar), "ML ATLAS ›
  Home · 58 topics · 6 maps" (top bar) and "ML Atlas … 58 topics … 6 … maps" (hero)
  (`paths-1440-dark-sbopen-mid-fold.png`). The reading-progress line under the top bar also runs
  on home (`st-map-hover-1440-dark.png`), where scroll depth says nothing.
- **Fix.** `paintTopbar('home')`: the crumb reads "Home" and the title slot shows the active tab
  ("Home › Map"), updated from `setHomeTab()`, so the bar is useful once the strip scrolls away.
  Drop the counts from `#tb-time` on home. Hide `#read-progress` when `current === 'home'`.
- **Effort.** S.
- **Touches.** HS: `paintTopbar`, `initScrollProgress`, Main + topbar CSS. One call from
  `setHomeTab` (HD) once it exists.

#### H16 · Breadcrumb links are 18 px tall, and the group becomes a 14 px icon below 1200

- **Measured on `#rf`** (`states.json`): `.tb-home` 60 × 18 px and `.tb-grp` 148 × 18 px, 11 px
  mono uppercase in `--text3`, with a colour change as the only hover cue
  (`st-rf-top-1440-dark.png`). At 1100 the group link is a bare 14 × 14 px icon
  (`st-rf-top-1100-dark.png`).
- **Works.** The group link lands on `#home/all/trees` with the strip in view and focus on the
  selected tab.
- **Fix.** `.tb-crumb a { padding: 8px 4px; margin: -8px -4px }` (34 px hit area), underline on
  hover and focus. Keep the label down to 1024 with `max-width: 14ch` and an ellipsis; icon-only
  under that, with at least 28 × 28 px of padding.
- **Effort.** S.
- **Touches.** HS: breadcrumb rules at `style.css` 2168–2185, `paintTopbar`.

#### H17 · The phone Home link is a 55 × 22 px caption inside the end card

- **What.** `st-rf-end-390-dark.png`: "⌂ Home" is the first line of `.te-meta`, above "20 of 64",
  where it reads as a label. It is the phone's only one-tap way home and it sits at the very end
  of a long page.
- **Fix.** Move it out of `.te-meta` into a third pager row after Previous / Next: a full-width,
  44 px, quiet row "All topics · Home" linking to `#home/all/<group>` and `#home`.
- **Effort.** S.
- **Touches.** HS: `paintTopicEnd` or `paintPager`, End of topic CSS, `.te-home` rules at
  2186–2192.

#### H18 · Continue tile: two links to one place, and an arbitrary end state

- **Two links.** `.hc-title` (26 px tall) and `.hc-go` go to the same href, as adjacent tab stops.
  With 16 sidebar stops and the theme button, the strip is the 26th Tab stop (`states.json`
  `tabOrder`).
- **All read** (`st-alldone-1440-dark-fold.png`): "ALL 64 READ · REVISIT — 20 Random Forest": the
  last page opened, offered for no reason, with no acknowledgement of finishing.
- **Fix.** The title becomes plain text and the button the only link, with `.hc-go::after
  { content: ""; position: absolute; inset: 0 }` so the whole tile is the target (add tile hover
  and `:focus-within` styles). When all are read: kicker "All 64 read", title "Next: practise",
  button to SQL Atlas (step 02 of the series), with "or revisit any topic" linking to
  `#home/all`.
- **Effort.** S.
- **Touches.** HA: `00-home.html` lines 19–25, `paintContinue`, Three tiles CSS.

#### H19 · Small things

- **Path bar gradient.** `.hpath-fill` is the only gradient bar (`accent → blue`); the tile, group
  and progress bars are solid. Make it solid `--accent`. HB.
- **Hero network.** 34 infinite animations keep running when the hero is off screen (`anims: 34`
  at scrollY 1285). Pause with an IntersectionObserver that sets `animation-play-state` through a
  class on `#home-hero-art` (add the CSS rule). HA.
- **Reset.** `resetProgress()` uses the native `confirm()`, the only system dialog on the site.
  Replace with an inline two-step button ("Reset progress" → "Clear 15 read marks? Yes / Cancel").
  HC for the markup and CSS; the function is in the shell part of `app.js` (HS).
- **Footer.** One 13 px line. If Keys moves here (H7) it earns its border. HC.

### 3. Implementation batches

Ownership is by file region. `buildHome()` and `paintHome()` are each touched by HA, HB and HC in
separate hunks (one block per tile or panel): fixers must stay inside their own block and not
reformat neighbouring lines, and the lead should expect three clean hunks per function.

#### HA · Header and tiles (H2, H6, H18, H5 tile rows, H1 home half for the tile, H19 network)

- `topics/00-home.html` lines 3–51 (`.home-hero`, `.home-tiles`).
- `style.css`: "Header" (1630–1681) and "Three tiles" (1682–1783).
- `app.js`: `heroNetwork`, `paintContinue`, `homeEntrance`; in `buildHome` the `#home-grp-bars`
  and `#home-path-list` blocks; in `paintHome` the `.tpb` lines, `#home-groups-done` and the
  `.tpath` block.

#### HB · Paths panel (H4, H12, H5 path rows, H1 home half for cards, H19 gradient)

- `style.css`: "Paths panel" (1789–1845) and the `.hpath*` rules inside the phone block
  (2074–2123).
- `app.js`: `pathStats`, `packPaths`, `setPathOpen`; in `buildHome` the `#home-paths-mount`
  block; in `paintHome` the `.hpath-item` loop and the card half of the `PATHS.forEach`.
- `assets/js/topics.js` `PATHS`.
- `topics/00-home.html` lines 63–68 (`#panel-paths`).

#### HC · Map, All topics, Progress, footer (H7, H10, H11, H13, H5 rows, chips and stops, H14 `.tp-meta`, H19 Reset markup and footer)

- `topics/00-home.html` lines 70–115 and 139–141.
- `style.css`: "Section headings" through "Footer" except Paths (1784–1788, 1846–2073) and the
  non-`.hpath` rules of the phone block (2074–2123).
- `app.js`: `applyFilter`, `setHomeGroupOpen`, `paintPreview`, `initMapPreview`; in `buildHome`
  the filter, grid, map and progress blocks; in `paintHome` the `GROUPS.forEach` lines for `.hg`,
  `.tmap`, `.hf` and `.hprog`, and `#home-prog-sum`.

#### HD · Tab strip, routing, tab motion (H8, H9)

- `topics/00-home.html` lines 53–61.
- `style.css` §7b lines 2125–2166 (`.home-tabs` to the `.tab-in` rules).
- `app.js`: `parseHomeRoute`, `homeHash`, `setHomeTab`, `selectHomeRoute`, `routeForTab`,
  `showHomeView`, `openHomeRoute`, `placeInk`, `initHomeTabs`, `replayFor`.

#### HS · Shared shell (H3, H14 tokens, H15, H16, H17, H1 shell half, H19 `resetProgress`)

- `index.html` (`#home-pct`).
- `style.css` §1 tokens (light group colours), Sidebar, Main + topbar, End of topic, breadcrumb
  and `.te-home` rules at 2168–2192.
- `app.js`: `paintProgress`, `resetProgress`, `paintTopbar`, `paintTopicEnd`, `paintPager`,
  `initScrollProgress`, `initKeys`, the home branch of `go()`.
- `tools/smoke.mjs` (sidebar percentage check).

Order: HS's H3 is a one-liner and should land first. HA–HD are independent of one another. H1's
two halves share one contract (the `ml-guide-path` key holding a `PATHS` id): agree that before
HA, HB and HS start, or ship the home half first and the shell half one wave later.

### 4. Needs the owner's decision

1. **Active path (H1).** Do paths become a real mode (the end-of-topic button and Continue follow
   the chosen path), or stay as five curated lists? *Recommended: real mode, shipped in two steps,
   home half first.* If not, change the panel lead: "remembers where you are" overstates what it
   does.
2. **Path cards collapsed by default on desktop (H4).** A 5-stop window with "Show all", or the
   full lists as now (which pass the 1.5-screen rule by 83 px)? *Recommended: window, with the
   card arrived at by link fully open.*
3. **Reading paths tile on phones (H2).** Hide it because the panel below repeats it, or keep all
   three tiles? *Recommended: hide it and shrink Progress to one row.*
4. **Tab-switch motion (H9).** Full choreography every switch (now), or once per panel per visit
   and quick after. *Recommended: once, then 160 ms.* The arrival animation stays.
5. **Progress tab (H7).** Give it time read / time left and next-unread links, or remove the tab
   and keep three (the tile and sidebar already cover it; Reset and the storage note would move to
   the footer). *Recommended: keep it and add time.*
6. **Keys sheet location (H7).** Footer row, or stay on Progress. *Recommended: footer.*
7. **Map on phones (H10).** Tap selects and a second tap opens (with a preview card), or keep
   tap-to-open with unlabeled numbers. *Recommended: select then open, touch only.*
8. **Home top bar (H15).** Show the active tab in the bar, or leave it. *Recommended: show it and
   drop the duplicate counts.*
9. **Fourteen pages are on no path:** linalg, calc, timeseries, gnns, bipartite, the three
   Reference pages and the six Algorithm Maps. Add a "Maths refresher" path (linalg, calc, prob,
   stats) and append each algorithm map after its topic, or accept the gap. *Recommended: add the
   maths path and append the maps.*
10. **All-read state (H18).** Point to SQL Atlas as the next step, or stay with "Revisit".
    *Recommended: point onward.*

### 5. Not captured

- **Motion.** No animation was watched in motion. Durations and staggers in H9 come from the CSS;
  the only motion evidence is two stills at 110 ms and 230 ms after a tab click. The ring count-up,
  the `tpb-grow` bars, the `hpath-hit` flash and the `tmap-pulse` were not seen mid-flight.
- **Real devices.** 390 is Chrome's mobile emulation: no iOS Safari, no real touch scrolling of
  the chip strip, no notch or safe-area behaviour, no momentum on the sticky bar.
- **Sidebar at 390 in the matrix.** The drawer was opened once (`st-drawer-390-dark.png`); the
  390 shots carry an `sbopen` label but the drawer is closed in them. Sidebar collapsed at 1440
  changes nothing in the home column (the article stays 1,080 px wide and centred), so those 16
  shots differ only in the rail.
- **Reset.** The `confirm()` dialog was not triggered (it blocks headless), and the page after a
  reset was not captured.
- **Hover on touch, forced colours, 200 % zoom, screen-reader output** (only roles and attributes
  were read in the source).
- **Widths.** 768, 1024, 1280 were shot for Paths, Map and All in dark only; 1920 and 1440 × 720
  for Paths and Map only. Nothing between 390 and 768.
- **Truncation at 1440.** The screenshot shows four ellipsised titles; a separate measurement run
  at 1440 counted three. Row width is within a pixel or two of several titles there, so the count
  depends on font-load timing. The 1280 figure (15 of 75) was measured once.
- **Light-theme states.** Hover, focus and mid-switch were captured in dark only.
- **The fresh-visitor shots from the first `matrix.mjs` run** were taken with a leftover "last
  opened" key. The ten `*-fresh-*` files now in `shots/` are the corrected re-run (`fresh.mjs`);
  the four stale `st-fresh-*` files from `states.mjs` were deleted.

---

# Part 2 · Topic page critique: frame (chunk 8) and folds (chunk 9)

Written 2026-12-15 against HEAD `def9e3d`, from headless-Chrome screenshots of a local static
server. Read-only pass; nothing here is built.

- Matrix: `#rf`, `#calc`, `#attention` × 1440 / 390 × dark / light × sidebar open / collapsed.
  24 first-screen shots and 24 full-page shots, reduced motion emulated:
  `shots/<id>-<width>-<theme>-sb<O|C>-<top|full>.png`.
- States: `shots/<id>-<width>-<theme>-<state>.png` (fold closed/open, three folds in one card,
  Check yourself closed / one open / all open, Related hover and keyboard focus, rail mid-scroll,
  390 "On this page" menu, read state, end of page, focus rings).
- Other spots: `shots/bp-*.png` (31), `shots/rai-removed-*.png` (55), `shots/svm-gamma-*.png` (14),
  `shots/rfflow-*.png` (the map page). Contact sheets: `shots/c-*.png`, `shots/sheet-*.png`.
- Numbers: `metrics.json` (matrix), `states.json` (states), `sweep.json` (all 58 topics + 6 maps
  at 390 and 1440, light theme: frame heights, first-section offset, every fold's hidden height,
  fold-label contrast). Scripts: `/tmp/domtest-topic/{shoot,states,sweep}.mjs`.

### 1. Overall impression

The frame is well made and consistent. In 30 seconds is the best addition to the site: the group
colour edge, the bullets and the type are right in both themes, and on desktop the frame costs
about 430 px before the first section, which is fair. Check yourself reads cleanly, the native
`<details>` choice pays off (keyboard, no JS), Related cards take the target page's colour and the
focus ring survives `overflow: hidden`. Nothing overflows the page at 390 and nothing touches the
rail in any of the 12 desktop shots.

Three things are wrong. **On a phone the frame took the whole first screen**: on all 58 topics the
first section starts below the 844 px fold. **Folds were applied by availability, not by a rule**:
22 folds in 10 topics, 9 of them in calc, and some hide 140 px of the topic's defining equations
behind a 32 px pill. **The small controls are small**: every new control is 28–32 px tall and the
fold label fails contrast in light theme in four groups. The rest is polish.

One premise in the brief did not hold: `#rf` has no "See it as a flowchart" link at HEAD. The
string is in no topic file and no JS file. The only route from Random Forest to its map is the
first Related card, 7,574 px down (T6).

### 2. Issues, ranked

Effort: S = an hour or two, M = half a day, L = a day or more.

#### T1. Phone: the first section starts below the fold on every topic (High)

- Measured at 390×844, all 58 topics (`sweep.json`): first section offset min 850, median 967,
  worst 1,293 (`#causal`), 52 of 58 past 900. `#rf` 926, `#attention` 1,006, `#calc` 820 for the
  end of the panel and 2,033 for the first numbered section (two boxed intro cards sit between).
  The stack: title 32, description median 238 (max 501), chips 30–106, In 30 seconds median 463
  (414–514), then a 52 px gap. Shots: `attention-390-light-sbO-top.png`,
  `calc-390-dark-sbO-top.png`, `sheet-rf-390-dark-sbO-full.png`.
- The description and the panel say the same thing twice: description median 66 words (15 topics
  over 80, max 143), panel median 88 words. On `#attention` the description lists Bahdanau, scaled
  dot-product, √dₖ, self/cross/masked and multi-head; the panel then lists them again.
- Why it matters: a phone reader sees two summaries and no content. The frame was meant to shorten
  the route into a topic and on a phone it lengthened it by a screen.
- Fix, two parts.
  1. Content sweep (TC, all 58 topic files, scripted list + hand edit): cut `.sec-desc` to one
     hook sentence of at most 30 words. Whatever the description enumerated is already in the
     panel. Saves about 120–250 px at 390 and 30–110 px at 1440.
  2. CSS (TA, block 5b, `@media (max-width: 560px)`): `.tldr li { font-size: 15px; line-height:
     1.5 }`, `.tldr ul { gap: 7px; margin-top: 10px }`, `.tldr { margin-top: 16px; padding: 14px
     14px 14px 13px }`, `.read-first { margin-top: 14px }`, and
     `#topic-container > .section:not(#sec-home) > .tldr + :is(.card, .card-title) { margin-top:
     36px }`. About 60–80 px.
  Target: first section heading at or above 760 px at 390 on the median topic.
- Effort: CSS S; sweep M–L. Files: `assets/style.css` 5b; `topics/*.html` (58).

#### T2. Fold label fails contrast in light theme (High, a11y)

- `details.deep > summary` uses the raw `var(--grp)`. Measured on the page background, light
  theme: classical 3.83:1, trees 3.83:1, production 4.09:1, applied domains 4.36:1, maths 4.65:1,
  nn / dl 5.96:1 (`sweep.json` `deepCR`). The text is 14 px / 500, so it needs 4.5:1. Affected
  now: `#svm`, `#xgb`, `#responsibleai`, `#gnns`. Dark theme is fine (7.76:1).
- The Check-yourself pill beside it already uses `--grp-ink` (6.56:1 in light). Two pills that
  look alike use two different inks.
- Fix: in 5c, `details.deep > summary { color: var(--grp-ink, var(--accent)); }`. `--grp-ink` is
  already defined on the section in 5b.
- Effort S. Files: `assets/style.css` 5c.

#### T3. Tap targets are 22–32 px (High on phone)

- Measured at 390 (`metrics.json` `tap`): Read-first chip 30 px tall; "Show answer" 123×28; fold
  pill 32 (51 when it wraps); "Show all answers" 105×30; phone Home link 55×22. Chips sit 8 px
  apart.
- Fix: keep the visuals, extend the hit area.
  - 5b: `.rf-chip { min-height: 36px }` at `max-width: 768px`; `details.qa-a > summary { position:
    relative }` plus `details.qa-a > summary::after { content: ''; position: absolute; inset: -9px
    -6px }`; `.qa-all { padding: 10px 2px }`.
  - 5c: the same `::after` inset on `details.deep > summary` (`inset: -7px -6px`).
  - ~2186: `.te-home { min-height: 44px; padding: 0 8px 0 0 }`.
- Effort S. Files: `assets/style.css` 5b, 5c, End of topic (~2186).

#### T4. Folds were applied without a size rule; several hide less than they cost (High)

- All 22 folds, hidden height at 1440 / 390 (`sweep.json`): attention encoder-decoder 143 / 133,
  calc "dual of the worked example" 158 / 293, calc "active or slack" 185 / 320, xgb "one leaf,
  three penalties" 186 / 188, attention alignment 191 / 174, calc "no network's loss" 212 / 375,
  weightinit 224 / 265, gnns 225 / 298, calc λ 247 / 510; the rest 266–727. The pill plus its
  margins costs about 62 px, so the smallest folds save 80–130 px and add a click.
- `#attention` "The core idea" closed is two paragraphs and a pill
  (`attention-390-dark-bahdanau-closed.png`): the three equations that define the topic are the
  hidden part. "Key papers" closed is one sentence and a pill (`c-1440-folds.png`, last panel).
- `#calc` has 9 pills (`calc-1440-dark-3folds-closed.png`): three in "Convex sets", two in "KKT",
  two in "The Jacobian". The page becomes a list of buttons.
- Fix: adopt a rule and write it into the `deep.js` contract comment.
  1. Never fold a definition or a result; fold only the worked steps that lead to it.
  2. Do not fold under about 250 px at 1440.
  3. At most two folds per card and about four per topic; merge neighbours.
  Applied (TC, hand edits in `topics/04`, `22`, `37`): unfold both attention equation blocks and
  the papers table; unfold xgb "one leaf, three penalties"; in calc merge the two KKT folds into
  one ("Show the worked example and its dual", 343 px) and unfold "why no network's loss is
  convex". Calc goes from 9 to 7; attention from 3 to 0.
- Effort M (content). Files: `topics/04-calculus.html`, `topics/22-xgboost.html`,
  `topics/37-attention.html`; one comment in `assets/js/deep.js` (TB).

#### T5. Read-first chips wrap to two or three rows on 30 of 54 topics at 390 (Medium)

- `.read-first` height at 390: 30 px on 24 topics, 68 on 28, 106 on 2 (`#nnreg` with four chips,
  `#creditrisk` with three). The "READ FIRST" label takes about 86 px of the 358 px row, so two
  chips of 130 px fit only when both titles are short. At 1440 only `#nnreg` wraps.
- Why it matters: the row height changes from topic to topic and feeds T1.
- Fix (5b, `max-width: 560px`): one row that scrolls. `.read-first { flex-wrap: nowrap;
  overflow-x: auto; scrollbar-width: none; margin-inline: -16px; padding-inline: 16px;
  scroll-snap-type: x proximity }`, `.rf-chip { flex: none }`, `.rf-label { letter-spacing: .04em;
  margin-right: 0 }`, and a right-edge fade with `mask-image` on the nav.
- Effort S. Files: `assets/style.css` 5b.

#### T6. The Algorithm Map is reachable only from the bottom of the page (Medium)

- `#rf`: the only link to `#rfflow` is the first Related card at y = 7,574 of 8,255 at 1440 and
  10,308 of 11,535 at 390. The map page itself links back four times and its Read-first chip is
  Random Forest (`rfflow-1440-dark-top.png`), so the pair is one-directional in practice.
- Fix (TA, `frame.js`, no content edit): in `readFirst()`, when the section's Related list has an
  `a.rel-link[href]` whose topic is in group `maps`, append one more chip after the prerequisite
  chips: `a.rf-chip.rf-map[data-group="maps"]` with the `#i-…` map icon, text "See it as a map".
  When a topic has no prerequisites, still render the nav with only that chip and no label. CSS in
  5b: `.rf-chip.rf-map { border-style: dashed; margin-left: auto }` (no `margin-left` under 560).
  `tools/check_css_hooks.py` needs the new class to have its rule.
- Effort S. Files: `assets/js/frame.js`, `assets/style.css` 5b. Six topics get the chip.

#### T7. The end of the page is nine look-alike boxes (Medium)

- 1440 (`calc-1440-light-bottom.png`): six Related cards, the end-of-topic card and two pager
  cards share one border, radius, surface and padding; Related runs straight into the end card.
  The next topic is named twice (button, pager) and sometimes a third time in Related.
- 390 (`rf-390-dark-related.png`, `rf-390-light-bottom.png`): Related median 529 px (max 670),
  end card 225, pager 206; with Check yourself (median 1,172) the tail is about 2,100 px, two and
  a half screens after the last content. The primary button wraps to two lines ("Mark read and
  continue" / "Gradient Boosting").
- Fix.
  - 5b, `max-width: 560px`: Related becomes a plain list. `.rel-list { gap: 0 }`, `.rel-list > li
    { border: 0; border-bottom: 1px solid var(--border); border-radius: 0; background: none;
    box-shadow: none; padding: 12px 0 12px 14px }`. About 100 px shorter and no longer a twin of
    the pager.
  - Pager: keep it two-up on phones. The rule that stacks it is `.pager { grid-template-columns:
    1fr; }` at style.css:2260, in block 9 (Responsive), so that one line belongs to TS; let
    `.pager-name` wrap. Saves about 100 px.
  - Button: one line under 560. The label comes from `paintTopicEnd()` (TS): shorten it there to
    "Mark read · Gradient Boosting →" on phones, or in CSS (~625) set `.te-primary { flex-wrap:
    nowrap; font-size: 13.5px }` and let the topic name ellipsise.
  - Content rule for the sweep (TC): at most four Related links, map first. 47 topics have five
    or six (26 with five, 21 with six).
- Effort S (CSS) + S (scripted trim, needs an eye on which two to drop). Files: `assets/style.css`
  5b and End of topic; `topics/*.html`.

#### T8. "Show all answers" is centred under a left-aligned list (Low)

- `calc-1440-light-check-one-open.png`, `calc-390-light-check-one-open.png`: the button is
  `display: block` with a button's default centred text, so it floats mid-card under five
  left-aligned panels.
- Fix (5b): `.qa-all { display: inline-block; margin-left: 2px; text-align: left }`.
- Effort S.

#### T9. An open fold on a phone indents twice (Medium)

- `calc-390-dark-fold-open.png`: the fold's 2 px rule and 14 px padding, then a `.box` with its
  own padding. Text starts about 51 px from the screen edge, a column of roughly 305 px out of
  358, and the fold's blue rule next to a box label reads as two nested callouts.
- Fix (5c, `max-width: 560px`): `.deep-body { padding-left: 12px }`, `.deep-body > .box {
  padding-inline: 0; border-left: 0; background: none }` (the label stays).
- Effort S.

#### T10. A long open fold has no way to close at its end (Medium)

- Nine folds open to 500–800 px at 390 (`sweep.json`). After reading one, "Hide …" is a screen
  above.
- Fix (TB, `deep.js` `initDeep()`): on first open, append `button.deep-close` ("Hide") to
  `.deep-body` when the body is taller than 400 px; on click set `open = false` and
  `summary.scrollIntoView({ block: 'center' })` then focus the summary. CSS in 5c, styled like
  `.qa-all`; hide it in print.
- Effort S. Files: `assets/js/deep.js`, `assets/style.css` 5c.

#### T11. Fold labels are too long: six of 22 wrap into two-line pills at 390 (Low)

- 51 px pills at 390: linalg "nearly singular, and the ridge fix", calc "examples of convex sets,
  and Jensen's inequality", svm, xgb "one leaf, three penalties", weightinit, gnns
  (`calc-390-light-3folds-closed.png`). A 999 px radius on two lines looks like a lozenge.
- Fix (TC): labels of at most 34 characters after "Show" ("Show convex sets and Jensen's
  inequality", "Show a three-point dual by hand"). Safety net in 5c: `details.deep > summary {
  border-radius: 16px; text-wrap: balance }`.
- Effort S.

#### T12. Text left stranded around a fold (Low, content)

- `#calc` "Convex sets": after the pill "Show the operations that preserve convexity" comes the
  line "Applied to the models in the list above:" 15 px below it
  (`calc-1440-dark-3folds-closed.png`). With the table folded, "applied" has lost its subject and
  the line reads as the pill's caption.
- Fix (TC): "Which of the usual objectives are convex:". The scripted check for the sweep: flag
  any block directly after `details.deep` that starts with "Applied", "This", "That", "Here", "So".
- Effort S.

#### T13. Three wide tables hide their point on a phone (Medium, content)

- `#attention` "From RNN to transformer": 702 px of table in a 358 px scroller, 369 px tall; Key
  Innovation, Limitation solved and New limitation are off-screen
  (`attention-390-dark-fixtable.png`).
- `#responsibleai` "We removed the protected attribute": 585 in 358; the disparate-impact column,
  which is the argument, is the one off-screen (`rai-removed-390-dark.png`).
- `#backprop` zero_grad table: 585 in 358, two rows, a row of numbers laid out sideways
  (`bp-loop-390-dark.png`).
- Fix (TC): attention, merge Era and Year into the Architecture cell (4 columns); responsibleai,
  put the ratio column second and shorten the first header; backprop, turn the table on its side
  (k as rows, two columns). Check with `tools/assets.py` that table counts do not drop.
- Effort M. Files: `topics/31`, `37`, `55`.

#### T14. Annotations inside display maths are clipped at 390 (Low, content)

- `attention-390-dark-bahdanau-open.png`: "(alignment score — how relevant is …)" is `\text{}`
  inside the equation, so the explanation is what scrolls out of view.
- Fix (TC, when unfolding per T4): keep the three equations bare and move the three glosses to a
  three-item list under them.
- Effort S.

#### T15. Two focus-ring colours on one page (Low)

- Tab order from the title is right: chip, then body controls, folds, answers, "Show all", Related
  (`states.json` `rf-taborder-*`). Chips, fold pills and body links take the global teal ring;
  `details.qa-a > summary` and the Related card take `var(--grp)`. On a purple page both show
  (`attention-390-dark-fold-focus.png` against `rf-1440-light-related-focus.png`).
- Fix: use the group colour for all four frame controls. 5b: `.rf-chip:focus-visible {
  outline-color: var(--grp) }`; 5c: `details.deep > summary:focus-visible { outline-color:
  var(--grp, var(--accent)) }`.
- Effort S.

#### T16. Related is not in "On this page" (Low, shell)

- The rail and the 390 menu end at "Check yourself" (`rf-390-dark-tocdd-open.png`); while Related
  is on screen the rail still marks Check yourself (`rf-1440-dark-rail-at-related.png`). On a
  phone there is no jump to Related or to the map link inside it.
- Fix (TS, `buildToc()` in `app.js`): add one unnumbered entry "Related" for `aside.related`
  (class `toc-sub`-like, no number), observed like the others.
- Effort S.

#### T17. The phone Home link reads as a label (Low, shell + CSS)

- `rf-390-light-bottom.png`: "Home" is the first line of the end card, above "20 of 64" and the
  group line, 55×22. It looks like a breadcrumb fragment, not an action.
- Fix (TS, `paintTopicEnd()` in `app.js`): move `a.te-home` into `.te-actions` after the quiet
  "Mark read" link, text "All topics". CSS at ~2186 follows (TA): drop `align-self` and
  `margin-bottom`.
- Effort S.

#### T18. Map page: a 130-word paragraph stands before the map (Low)

- `rfflow-1440-dark-top.png`: "How to read this map" pushes the map's toolbar to about y = 810 of
  900; at 390 the map is two screens down. Map pages have no In 30 seconds panel.
- Fix (content, six map files): keep two sentences visible and put the legend in a `details.deep`
  ("Show how to read this map"). This is the fold used as intended.
- Effort S. Files: `topics/59`–`64`.

#### T19. Part headings are weaker than the frame's labels (Low, pre-existing)

- `attention-1440-light-sbC-top.png`: "The problem: sequence modelling before attention" is small
  grey text directly under a panel whose mono label and coloured edge are stronger. With the panel
  above it the part heading now looks like a caption.
- Fix (Open sections block): part heading to `var(--fs-small)` mono uppercase in `--text2` with a
  hairline to the right, the same construction as `.rel-h`.
- Effort S. Files: `assets/style.css` Open sections (~833).

### Animations: seen and inferred

- Seen: the panel's bullets stagger in (`motion-calc-arrive-120.png`, fourth bullet mid-fade at
  120 ms). The fold height animates: 32 → 301 → 397 → 452 → 466 px sampled every 60 ms, and the
  reverse on close, with no scroll jump (`states.json` `motion-fold`).
- Inferred from the CSS, not captured as frames: the panel's top edge drawing (`tldr-edge`), chip
  and Related hover lift, the answer's `block-size` transition and `qa-in`, chevron rotation. All
  sit inside `prefers-reduced-motion: no-preference`. No change asked for.

### 3. Implementation batches

Files and blocks are disjoint between batches.

| Batch | Issues | Owns |
|---|---|---|
| **TA frame** | T1 (CSS part), T3 (5b + te-home), T5, T6, T7 (CSS), T8, T15 (chip), T17 (CSS) | `assets/js/frame.js`; `assets/style.css` block 5b (1297–1493) and End of topic + pager (604–694, ~2186) |
| **TB folds** | T2, T3 (fold pill), T4 (contract comment), T9, T10, T11 (CSS net), T15 (fold) | `assets/js/deep.js`; `assets/style.css` block 5c (1495–1543) |
| **TC content** | T1 (descriptions, 58 files), T4 (04, 22, 37), T7 (Related cap), T11 (6 labels), T12, T13 (31, 37, 55), T14, T18 (59–64), fold rulings in section 4 | `topics/*.html` except `00-home.html`. Scripted: list descriptions over 30 words, Related lists over four, fold labels over 34 characters, blocks after a fold starting with a dangling word. Edits by hand from those lists. |
| **TD sections** | T19 | `assets/style.css` Open sections block (~833–919) only |
| **TS (shared shell)** | T16, T17 (markup), T7 (pager stacking rule, button label) | `assets/js/app.js` `buildToc()`, `paintTopicEnd()`; `assets/style.css` block 9, line 2260 |

Order: TA, TB, TD and TS are independent. TC should land after TB's contract comment so the
fold rule is the one it applies. T17 needs TS and TA together; if TS lands alone the link still
works with the old CSS.

Checks after each: `tools/check_css_hooks.py` (T6, T10 add classes), `tools/layout_check.mjs` open
and `--sidebar collapsed`, `tools/assets.py 13a1cf4 --all` after TC, `deepcheck.mjs` after TB/TC.

### 4. Fold rulings

| Spot | Ruling | Why |
|---|---|---|
| 31 backprop: five-sentence summary above the fold | Keep a visible result, change its form | Five sentences describing equations in words are harder than the equations. Two sentences plus the four result lines (δ₂ = ŷ − y, ∂L/∂W₂ = δ₂hᵀ, δ₁ = (W₂ᵀδ₂) ⊙ 1[z > 0], ∂L/∂W₁ = δ₁xᵀ) as one display block; the 727 px step-by-step stays folded. |
| 37 attention: Bahdanau alignment equations | Unfold | 191 px (174 at 390) and they are the definition of the topic. |
| 37 attention: encoder-decoder equations | Unfold | 143 px; the fold saves about 80 px. |
| 37 attention: Key papers table | Unfold | Closed, the card is one sentence and a pill; reference links should be scannable. |
| 37 "From RNN to transformer" six-column table | Leave unfolded, cut to four columns | The table is the whole section; folding leaves a heading over a button. The problem is width (702 in 358), fixed by T13. |
| 31 "The complete training loop" zero_grad table | Leave unfolded, turn it on its side | 71–78 px tall; a fold would be as tall as what it hides. |
| 31 "Vanishing and exploding" 50-layer table | Leave unfolded | It fits at 390 (358 in 358), 254 px, and it is the argument of the card. |
| 55 "We removed the protected attribute" worked box | Leave unfolded, reorder the table | It is the evidence for the claim in the title; 55 already folds COMPAS. Fix the off-screen ratio column (T13). |
| 14 "C and γ" γ table | Leave unfolded | Fits at 390, 186 px (245 at 390), two rows that carry the point. |
| 04 calc, 22 xgb | Merge and unfold per T4 | Nine pills in one topic; four folds hide under 250 px. |

### 5. Needs the owner's decision

1. **Cut every description to one sentence (T1).** It rewrites the opening of 58 topics.
   Recommended: yes; the panel now does the summarising. If no, do the CSS part only and accept a
   first section at about 900 px on phones.
2. **Cap Related at four (T7).** Recommended: yes, map first, then the three most direct.
3. **Map chip in the Read-first row (T6).** Recommended: yes, generated by `frame.js`. The
   alternative is an authored link in the six topic bodies.
4. **Fold rule (T4): no fold under about 250 px, never a definition, two per card.** Recommended
   as written; it removes 6 of 22 folds.
5. **One-row scrolling chips on phones (T5).** Recommended. The alternative is to accept two rows
   on half the topics.
6. **Fold the "How to read this map" legend on map pages (T18).** Recommended: yes.
7. **"Related" in the rail and menu (T16).** Recommended: yes, unnumbered.

### 6. Not captured

- Search hits opening a fold and print opening folds: not re-run; `deepcheck.mjs` covers them.
- Widths between 390 and 1440 (768, 1024, 1280), and the rail at viewport heights under 900 (calc's
  rail is 720 px tall at 900; whether it scrolls at 768 was not checked).
- Real touch devices, iOS Safari (`::details-content` and `interpolate-size` snap there), screen
  readers.
- Hover and focus states were captured for Related and the chip only; the answer reveal, chip
  hover and edge-draw animations were read from the CSS, not filmed.
- `shots/motion-calc-full-noreduce.png` (full page without reduced motion) was taken and not
  inspected.
- Topics other than the three in the matrix were measured (`sweep.json`) but only 14, 31, 55 and
  the `#rfflow` map were looked at as pictures.
- The first two boxed cards on `#calc` (a `.g2` before the numbered sections) were noted and not
  critiqued; they predate wave 3.
