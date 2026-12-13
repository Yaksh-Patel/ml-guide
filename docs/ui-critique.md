# UI critique

Written 2026-12-13 from screenshots of the **live site** (https://yaksh-patel.github.io/ml-guide/),
dark and light, at 1440×900, 1280×800 (light) and 390×844, plus the source (`assets/style.css`,
`assets/js/app.js`, `assets/codemirror-init.js`, `index.html`, `topics/00-home.html`, topics 01,
17, 40, 51, 54). Pages looked at: home, linalg, prob, biasvar, confusion, dtree, boosting, backprop,
transformers, rag, creditrisk, causal, mlops, coding, compare. Three screenshot sets, all under
`/private/tmp/claude-501/s/636787723425/scratchpad/`:

- `shots/ml/`: the original 120 (`<theme>-<width>-<page>-<fold|full>.png`). The `-fold` shots are
  good. The `-full` shots are **blank below the first screen** (scroll-reveal never fired for
  them), and the `math` shots are the home page (`#math` is a group id, so the router fell back).
- `shots/ml2/`: 55 full pages re-captured with reduced motion on, so every block is visible
  (`shoot2.cjs`).
- `shots/ml3/`: 82 state shots: search open, mid-scroll, marked read, sidebar collapsed, seeded
  progress, drawer, "On this page" menu, figure viewer, runner, 768 / 1024 / 1100 / 1728 / 1920
  (`shoot3.cjs`). Measurements quoted below come from the `metrics` step of that script.
- `crops-ml/`: crops and contact sheets made from the above.

Read-only pass: nothing here is built yet.

## Overall impression

The foundations are good. The tokens are disciplined and both themes are real themes; the open
numbered sections, hairline tables and unboxed display maths make a long technical page calm to
read; group colour is used with restraint; the figures share one language; the home hero, the
theme switch and the sliding rail marker show taste. Prose at 16 px / 1.72 on a 720 px measure
is right. What is missing is **room and rhythm for everything that is not prose**, a sense of
**where you are and that you finished** on pages 9,000 to 14,500 px tall, and care for the
**phone**, where tables and figures break down.

**The single biggest problem: wide content never gets wide.** The layout is designed around a
720 px text column with a 1080 px tier for figures, tables, grids and editors. At 1440 the
sidebar (272), padding (76), gap (56) and rail (224) leave an article column of **812 px**, so
a "wide" block is 46 px wider than the text on each side, which reads as misalignment, not as a
breakout. At 1280 the column is **652 px**: narrower than the prose cap, three-up cards are
208 px wide, figures render at 74 % of their design size and the code block scrolls sideways. The
1080 px tier only exists from about 1710 px, or with the sidebar hidden. On a phone the same
content is worse: comparison tables turn into sideways-scrolling strips with rows a full screen
tall. Fix the width budget first; most of the other reading issues get easier after it.

## Ranked issues

Effort: S = an hour or two, M = half a day, L = a day or more. "A11y risk" is the risk the change
poses to contrast, keyboard and screen-reader behaviour (several items reduce an existing risk;
that is said where true). `style.css §n` is the numbered section in the file's header.

1. **Layout · the wide tier does not exist at laptop widths.** Measured on boosting: article
   column 812 px at 1440 and 652 px at 1280 (`#topic-container`); `.g3` cards 261 px and 208 px
   (about 16 characters a line, `crops-ml/c-boost-1280-g3.png`); figure SVG 602 px for a
   560-unit canvas at 1280 (1.07 px/unit against the 1.45 design scale); `pre` 652 px with
   668 px of content. With the sidebar collapsed the same page gets the full 1080
   (`shots/ml3/dark-1440-boosting-sb-collapsed.png`), and at 1920 it looks as designed
   (`shots/ml3/dark-1920-boosting-y3000.png`). **Change:** (a) trim the chrome in `style.css §1`
   and `§3`: `--sb-w` 272 → 248, `.main` side padding 38 → 32, `--toc-gap` 56 → 40, `--toc-w`
   224 → 208 (628 → 560 px of chrome; article 880 at 1440). (b) Show the rail by available
   room, not by viewport alone: rail from 1440 with the sidebar open and from 1200 with it
   collapsed (`body.sb-is-collapsed`), the existing "On this page" menu in between. At 1280
   that gives a 968 px article: 720 px text plus a real wide tier. The rail keeps its own grid
   track, so the no-overlap rule and `layout_check.mjs` A2 hold; `TOC_MIN_W` (A4) and the README
   Layout table change. (c) Size grids by their container, not the viewport: `#topic-container
   { container-type: inline-size }`, `.g3 { grid-template-columns: repeat(auto-fit,
   minmax(280px, 1fr)) }` with a lone last card spanning the row, `.g2` the same with 380 px
   (`§5`, replacing the 860 px media query in `§9`). Effort M. A11y risk low (the rail's links
   stay reachable through the menu; check the Tab order at 1280).

2. **Phone · tables break.** Two failure modes. Tables that still fit are crushed until cells
   wrap to one or two words: the hyperparameter table's "What it does" column is about 100 px,
   eight lines a cell; `[−0.375, +0.125, −0.625, +0.875]` takes four lines
   (`crops-ml/c390-boost.png`). Tables that cannot fit scroll sideways, but the browser has
   already squeezed the prose column, so each row is 200 to 400 px tall and the visible part is
   two short cells and black space: on the cheatsheet a whole 844 px screen shows two rows
   (`crops-ml/c390-compare.png`, `crops-ml/dark-390-compare-m0.png`). The first column scrolls
   away with the rest, so you lose which row you are on. **Change:** in `enhance()` (`app.js`)
   wrap each `.tbl` in a `.tbl-wrap` scroller and let the table be a real table again
   (`display: table`); in `style.css §5`: `.tbl td, .tbl th { min-width: 9ch }`, cells with more
   than about 60 characters get `.tbl-long { min-width: 26ch }` (set by JS from text length),
   first column `position: sticky; left: 0; background: var(--bg)` with a 1 px right rule while
   scrolled (`.xs-l`). On ≤ 560 px drop the table font to 13.5 px and padding to `8px 10px`.
   Move `scrollHints()` to the wrapper. Every new class needs its rule
   (`check_css_hooks.py`). Effort M. A11y risk low (give the scroller `tabindex="0"`,
   `role="region"` and a label so it can be scrolled by keyboard).

3. **Layout · three left edges on one page.** Text is centred in the article column, wide
   blocks fill it, and tables are `width: fit-content` and centred, so a table's left edge
   depends on how wide it happens to be. Boosting at 1440 has tables starting at x = 356, 356,
   342 and 310, figures and grids at 310, text at 356, and the top-bar breadcrumb at 310
   (`shots/ml3/dark-1440-boosting-y3300.png`: the table header hangs 14 px left of its own
   heading; `crops-ml/c-boost-fig.png`). **Change:** one left axis. In `style.css §3` change
   the prose rule from `margin-inline: auto !important` to `margin-inline: 0 auto !important`,
   and give tables `margin-left: 0`: title, lede, section numbers, text, tables, code and
   callouts start on the container's left edge (which is also the breadcrumb's), and wide
   blocks grow to the right only. Display maths stays centred inside the 720 px measure. The
   container itself stays centred in its track, so very wide screens keep their balance. If
   centred text is preferred, the minimum fix is the table rule alone. Effort S. A11y risk
   none. Reverses "text is centred in the article" in the README: owner's call.

4. **Progress · finishing a topic is a non-event.** Reading 55 topics is the product's one
   long-term goal, and its control is a 95 × 25 px pill in the top bar (31 × 25 px and
   icon-only on a phone). The end of a 9,000 px page is two small pager cards and nothing else
   (`shots/ml3/light-1440-boosting-bottom.png`); marking read changes the pill's tint and adds
   a 5 px dot in the sidebar (`...-bottom-read.png`). **Change:** an end-of-topic block,
   built in `paintPager()` above the pager: "17 of 55 · Classical ML Algorithms 7 / 10" at
   left, a primary button **Mark read and continue → XGBoost Deep Dive** in `--grp`, and a
   quiet "Mark read" text button; once read it becomes "Read ✓" with "Next: …" as the primary.
   Pager cards gain number, group icon and minutes. On marking read (`setRead()`): the tick
   draws (stroke-dashoffset, 300 ms), the sidebar dot pops in (scale 0 → 1, 320 ms,
   `cubic-bezier(.34,1.56,.64,1)`), "16 / 55 read" counts to 17, and the group's bar fills
   (already .4 s). When a group completes: its icon pulses once and about 18 confetti pieces in
   `--grp` fall for 900 ms; at 55 / 55 a full-width moment on home. All off under reduced
   motion. Effort M. A11y risk low (announce "Marked read" in a polite live region; confetti
   `aria-hidden`).

5. **Home · the same 55 topics three times, and 10,900 px on a phone.** At 1440 the first
   screen shows the sidebar's 11 groups, then the learning path's 55 numbered dots, then 55
   cards (`shots/ml2/light-1440-home-full.png`). The path card uses about two thirds of its width,
   and a stop is only a number until you hover it
   (`shots/ml3/light-1440-home-seeded-map-hover.png`). On a phone the cards stack one per row
   and the page is 10,899 px (`crops-ml/dark-390-home-m0.png`). On a first visit the strip says
   "Start here" and its button says "Continue"; the keyboard hints are a run-on line with 9 px
   keys; the page ends with a stray "Next → Linear Algebra" pager and no footer.
   **Change:** (a) learning path: use the empty right third (about 350 px) as a preview panel for the hovered
   or focused stop (default: the Continue topic): number, title, blurb, minutes, "after …",
   Open →; the next unread stop gets a soft pulse once. (b) Grid on ≤ 560 px: compact rows
   (number, title, minutes, tick; hide `.hsub` and `.hpre`), groups collapsed to their header
   and bar except the one you are in: about 2,500 px. (c) Button label "Start" until something
   is read; hints move to a small "Keys" popover, leaving "stored in this browser only · Reset".
   (d) No pager on home; add a footer (author, source, companion sandbox). Files:
   `topics/00-home.html`, `buildHome()` / `paintContinue()` / `paintPager()`, `style.css §7`.
   Effort M. A11y risk low (the preview must not be the only way to read a stop's name: keep
   `aria-label`). Footer links are the owner's call.

6. **Colour and type · the quiet tier fails contrast and is too small.** `--text3` is 2.8:1 on
   the light page (2.98 on white) and 4.16:1 on the dark page (3.84 on cards). It carries real
   content: rail links (11.5 px), sidebar numbers (9 px), breadcrumb (9.5 px), reading
   time, "after …" prerequisites, pager direction, palette metadata, the home hints and code
   comments (`crops-ml/c-rag-top-light.png`: the rail is barely there in light). Callout labels
   are 10 px in a semantic colour (light green 3.83:1, amber 4.36:1). **Change:** `style.css
   §1`: light `--text3: #5f7079` (4.83 on page, 5.15 on white), dark `--text3: #7d8d96` (5.07
   or better on every surface); darken light `--text2` one step (about `#4a5a62`) so three
   tiers remain. Floor of 11 px for anything meant to be read: the 9 / 9.5 / 10 px mono labels
   go to 10.5 to 11 px with tracking eased from .08–.14em to .06em; `.kbd` to 10.5 px.
   Effort S. A11y: this is the fix.

7. **Rail · a list of sentences, with captions mixed in.** Entries are whole headings at
   11.5 px in a 224 px column, so most wrap to two lines; figure captions are listed as peers
   of sections ("Boosting: fitting the leftovers, round after round", "Interactive — Forward
   Pass → Loss → Backward Pass (step through)", "▶ Run it: manual backprop":
   `crops-ml/folds1440-4.png`); sections are numbered 01 to 09 on the page but not in the rail;
   nothing shows what you have passed. **Change** in `buildToc()`: prefix each section with
   its two-digit number in mono `--text3`; render `.anim-wrap` entries as indented children
   with a small figure glyph (class `toc-fig`), not as sections; entries above the active one
   take `--text2` (class `toc-past`); 12.5 px text; a one-line header "17 · 10 min" above the
   list. The dropdown gets the same list. Effort S. A11y risk none.

8. **Phone · figures are unreadable inline.** A 560-unit figure renders 332 px wide: 0.59 px
   per unit, so 10-unit labels are under 6 px (`shots/ml3/dark-390-boosting-y4000.png`). The
   expand button is a 32 px target in the corner; interactive figures have no expand at all, so
   the bias-variance explorer's curve labels cannot be read on a phone
   (`shots/ml3/dark-390-biasvar-interactive.png`). The viewer opens at 644 px wide showing the
   left half, with two thirds of the screen empty (`shots/ml3/dark-390-fig-viewer.png`).
   **Change:** `style.css §9` at ≤ 560 px: figures go full-bleed (`margin-inline: -16px;
   border-inline: 0; border-radius: 0; padding-inline: 6px`: about +14 % size); the whole
   drawing is the tap target (`cursor: zoom-in`; keep the button for keyboard). Interactive
   figures get `.fig-scroll`: the SVG keeps `min-width: 520px` inside an `overflow-x: auto`
   box with the edge fade, controls stay put. Viewer (`openFigure()`): open fitted to the
   screen's longer side with a "rotate" affordance, centre it vertically, double-tap toggles
   fit / 1.45×. Effort M. A11y risk low (viewer already traps Escape; add focus trap).

9. **Code · static blocks lack basics, and the live editor is plainer than the static one.**
   Static blocks have no language label and no copy button (there is no clipboard code in the
   repo); long lines clip with no fade (`pre` is not in `scrollHints()`); 13 px at
   line-height 1.85 is loose, a 30-line listing is 720 px tall
   (`shots/ml3/light-1440-boosting-bottom.png`); comments are `--text3` italic. Runner: on the
   live site CodeMirror mounts but shows **no syntax colour and no line-number gutter** (0
   token spans, 0 `.cm-gutters`; `shots/ml3/dark-1440-runner-idle.png`), so the runnable
   listing is the least readable code on the page; successful output is all green on a green
   tint, which makes numbers hard to scan (`...-runner-done.png`). **Change:** `enhance()`:
   add a `.code-bar` (language at left, Copy at right, "Copied" for 1.2 s) to every
   `pre[class*=language-]`; `prism-theme.css`: line-height 1.6, 12 px on ≤ 560 px; add `pre`
   to `scrollHints()`. `codemirror-init.js`: add `syntaxHighlighting(HighlightStyle.define(…))`
   mapped to the same tokens as Prism, and pin the esm.sh imports to one shared
   `@codemirror/state` so the gutter extension takes effect. `style.css §6`: `.code-output.ok`
   in `--text` with a 2 px green left rule and a muted "ran in 0.4 s" line; errors keep red.
   Effort M. A11y risk low (Copy needs a label and a live "Copied").

10. **Tables on desktop · numeric and prose columns fight.** In the cheatsheet's results
    table four numeric columns hold two-line cells ("0.843 (1.000)", "0.52 / 0.55") while the
    explanation column is about 270 px and runs to nine lines a row
    (`crops-ml/c-compare-table.png`). Numbers are proportional and left-aligned, so decimals do
    not line up. **Change:** `.tbl { font-variant-numeric: tabular-nums }`; numeric columns
    (detected in `enhance()`: every body cell matches a number pattern) get `.tbl-num`:
    right-aligned, `white-space: nowrap`; first column `nowrap` up to 18ch. With item 1 these
    tables reach 880 to 968 px. Effort S. A11y risk none.

11. **Search · snippets are mangled, and results stop at the topic.** The index stores
    lower-cased `textContent`, so snippets read "…he reason gpus exist l1 / l2 normlasso and
    ridge; gradient clipping by norm covariance matrixpca, mahalanobis…": no capitals, and
    table cells fused into one word (`shots/ml3/dark-1440-palette-query.png`). A hit opens the
    topic at the top, not at the match, on pages up to 14,500 px. The empty state "Up next" is
    always the first eight unread topics, whatever you are reading
    (`...-palette-empty.png`). The palette appears and disappears with no transition, does not
    trap focus despite `aria-modal`, and on a phone its footer is two wrapped rows of keyboard
    hints (`shots/ml3/dark-390-palette-query.png`). **Change** in `buildIndex()` / `search()`:
    index per section (`.card-title` and its card) keeping the original text for display and a
    lower-cased copy for matching, with a space between block and cell elements; a result shows
    "Topic › Section" and jumps to the section. Empty state: "Continue" (last topic), then the
    next three unread after it, then recent searches. `style.css §4`: box scales .98 → 1 and
    fades over 160 ms, backdrop 120 ms; hide `.palette-foot` under `(pointer: coarse)`. Trap
    Tab inside and return focus to the opener. Effort M. A11y: reduces risk.

12. **Phone · top bar targets are small and search is buried.** Measured at 390: menu
    33 × 27 px, mark-read 31 × 25, theme 37 × 23; sidebar rows are 27 px. The tick is the only
    sign of "mark read" and looks the same unread and read apart from tint. Search exists only
    inside the drawer. The bar repeats the title that sits 26 px below it
    (`shots/ml/dark-390-boosting-fold.png`). **Change** (`style.css §9`, ≤ 768 px): bar 56 px,
    buttons 40 × 40 with 18 px icons; replace the Home icon with Search (home moves to the
    logo, item 16); under `(pointer: coarse)` sidebar rows get 9 px vertical padding (36 px) and
    group headers 44 px. Read state: filled tick on `--grp`. Effort S. A11y: reduces risk.

13. **Semantics · no headings, one tab title, no focus handling.** A topic page has zero
    heading elements (`.sec-title` and `.card-title` are `div`s; measured), so there is no
    heading navigation for screen readers and no outline for reader mode. `document.title`
    never changes: every topic is "ML Atlas — a field guide…" in tabs, history and bookmarks.
    Navigation does not move focus. On ≤ 768 px the closed drawer is only translated off
    screen, so its 70-odd links stay in the Tab order. An unknown hash silently shows home (the
    `math` screenshots). **Change** in `app.js`: in `enhance()` set `role="heading"` with
    `aria-level` 1 on `.sec-title`, 2 on top-level `.card-title` and part headings, 3 inside
    `.g2` / `.g3`; in `go()` set `document.title = t.title + ' · ML Atlas'` and focus the title
    (`tabindex="-1"`, no ring on programmatic focus); toggle `inert` on the closed drawer;
    unknown id renders a short "No topic called …" with a search button. Effort S. A11y: this
    is the largest accessibility gain available.

14. **Bug · arrow and letter shortcuts ignore modifiers.** `initKeys()` checks modifiers only
    for ⌘K. Alt+← (browser Back on Windows and Linux) and ⌘+← / → also call `go()` for the
    previous or next topic, so one keypress navigates twice; ⌘+M and ⌘+H fire "mark read" and
    "home" on the way to the OS. **Change:** after the palette branch,
    `if (e.altKey || e.ctrlKey || e.metaKey) return;`. Effort S. A11y: reduces risk.

15. **History · Back loses your place, and sections cannot be linked.** `go()` always scrolls
    to the top, including on `popstate`, so following a cross-link from the middle of a
    12,000 px page and pressing Back returns you to its title. Rail jumps do not touch the URL,
    so a section cannot be shared or bookmarked. **Change:** keep `scrollY` per topic in
    `sessionStorage` when leaving and restore it on `popstate`; rail clicks
    `history.replaceState` to `#boosting/05`, and `go()` accepts the suffix and scrolls to that
    section after load. Effort M. A11y risk none. The URL shape is the owner's call.

16. **Sidebar · small things that add up.** The per-group progress hairline sits under each
    name and reads as an underlined link, and at 100 % as a selected tab
    (`shots/ml/light-1440-home-fold.png`, `shots/ml3/dark-1440-home-seeded.png`). Expand-all
    and collapse-all are two near-identical three-line glyphs next to the search box. The logo
    is not a link. Groups open and close with `display: none`. With the sidebar hidden, the
    floating expand button covers the breadcrumb's icon
    (`shots/ml3/dark-1440-boosting-sb-collapsed.png`). **Change:** replace the hairline with a
    right-aligned mono count ("4/6", 10.5 px, `--grp` when complete) that swaps to the chevron
    on hover and focus; one expand / collapse toggle; `.sb-hdr` becomes `<a href="#home">`;
    animate `.sb-items` with `grid-template-rows: 0fr → 1fr` over 220 ms;
    `body.sb-is-collapsed .topbar { padding-left: 44px }`. Files: `index.html`,
    `buildSidebar()`, `style.css §3`. Effort S–M. A11y risk low (keep `aria-expanded`; the
    count needs the existing sr-only text).

17. **Top bar · repeats the title, then runs out of room.** At scroll 0 the bar says
    "Classical ML Algorithms › Gradient Boosting" 50 px above an h1 that says the same. At
    1024 the title truncates to "Gradient…" because five pills share the row
    (`shots/ml3/dark-1024-boosting-fold.png`). The reading-time tag is styled like a button.
    **Change:** once the h1 has scrolled out, the bar's title becomes "Gradient Boosting ›
    05 Early stopping, and the trap inside it" from the existing scroll-spy (cross-fade
    160 ms); drop the Home pill on desktop (logo link, `h` key); reading time as plain mono
    text beside the title. Files: `paintTopbar()`, `buildToc()`, `style.css §3`. Effort S–M.
    A11y risk low (do not announce the changing title: `aria-hidden` on the section part).

18. **Motion · present on arrival, absent on interaction.** What exists is good: section fade
    (.32 s), block reveal (.3 s, 12 px), sliding rail marker, theme circle (480 ms), home ring
    and staggered cards, SMIL figures. What is instant: palette, drawer overlay, "On this page"
    menu, sidebar groups, mark read, copy, tab-like state changes. Figures loop forever beside
    the text you are trying to read (209 `repeatCount="indefinite"` across 10 topics), with no
    way to pause. And the reveal hides every below-fold block until an observer fires: the
    original full-page screenshots are blank because of it, which is what any full-page
    capture, archive or preview service will see. **Change:** (a) overlay fade 200 ms and
    drawer already slides; dropdown panel rises 6 px and fades 140 ms; (b) per-figure pause /
    replay button (`.fig-ctl`, calls `pauseAnimations()` / `setCurrentTime(0)`), and start a
    figure when 40 % of it is visible (observer `threshold: .4`) so the process plays where it
    can be seen; (c) reveal: add a 1.5 s safety timeout that adds `.rv-in` to everything, and
    skip `.rv` when the page was opened with a section hash; (d) numbers that change count
    (sidebar total, group counts). Feedback 120–180 ms, entries 200–320 ms, celebration up to
    1 s once. Effort M. A11y risk low (all inside the existing reduced-motion guard; the pause
    button satisfies WCAG 2.2.2 for the looping figures, which is a gap today).

19. **Consistency · two generations of page structure.** Newer topics (linalg, boosting) are
    numbered open sections throughout. Older ones (rag, mlops) open with boxed `.g2` cards,
    put tables inside 380 px cards, and stack a mono kicker ("THE RAG PIPELINE") directly on a
    mono section number ("01"), two labels in the same face, size and colour
    (`crops-ml/c-rag-top-light.png`, `crops-ml/light-1440-mlops-m0.png`). Equal-height cards
    leave holes: 280 px of empty card beside "RAG vs fine-tuning". On a phone a table inside a
    card has about 300 px. Seventy emoji (✅ ⚠️ ❌ ▶) across 23 topics sit beside CSS-drawn line
    icons. **Change** (CSS only, `style.css §5`): part headings become a real level: Space
    Grotesk 13 px, 600, `--text2`, no uppercase, rule above kept; `.g2` / `.g3`
    `align-items: start`; a `.g2` whose card holds a `.tbl` becomes one column under a 900 px
    container; tables inside cards drop their side padding to 8 px. The emoji are content and
    out of scope here; flagged for the owner. Effort S. A11y risk none.

20. **Dark theme · panels have no depth.** `--surface` on `--bg` is 1.08:1 and the border
    1.4:1, so figure panels, cards and the runner are outlines on black
    (`crops-ml/c-boost-fig.png`); a figure's 22 px padding plus caption makes a large,
    nearly invisible box. **Change:** keep the tokens; add
    `box-shadow: inset 0 1px 0 rgba(255,255,255,.04)` to `.anim-wrap`, `.code-runner`, `.ht`,
    `.home-continue`, `.topic-map` in dark, and a faint `--grp` radial (6 %) behind
    `.anim-wrap`'s top edge; merge the in-figure takeaway line and the caption visually by
    left-aligning the caption under the drawing at 13.5 px `--text2`. Effort S. A11y risk
    none.

21. **Type · twenty sizes, half of them half-pixels.** `style.css` sets 9, 9.5, 10, 10.5, 11,
    11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 17, 20, 22, 28 and 36 px. Body is 16 in
    a section, 15 in a callout, 14.5 in a table or a `.g2` card, so one paragraph of
    explanation changes size three times down a page. **Change:** a scale in `§1` (11 / 12 /
    13 / 14 / 16 / 18 / 22 / 28 / 36 as `--fs-*`) with roles: 16 body and callouts, 14 tables
    and cards-in-grids, 13 captions and UI, 12 metadata, 11 mono labels; lede 18; section
    heading 22; title 28 (36 from 1440). Sweep the file once. Effort M. A11y risk none (no
    size goes down except 14.5 → 14 in tables).

22. **States · loading and failure are silent.** `go()` awaits the fetch before anything
    changes, so on a slow connection a sidebar click does nothing visible until the topic
    arrives; a failed fetch shows "Not available yet", which is untrue for a network error.
    **Change:** mark the clicked sidebar row active at once and run the `#read-progress` bar as
    an indeterminate sweep until the section is in; failure state says "Could not load this
    topic" with a Retry button. Files: `go()` / `loadTopic()`, `style.css §3`. Effort S. A11y
    risk low (`aria-busy` on `#topic-container`).

## Direction: what "very good" looks like here

**Layout.** One left axis from the breadcrumb down: title, lede, section numbers, text, tables
and code start on it; figures, grids, runners and wide tables extend right into a tier that is
actually there (880 px at 1440, 968 at 1280, 1080 from about 1600). The rail keeps its own
track and appears only when the article still has that tier; below that it is the menu. Chrome
is thinner (248 px sidebar, 208 px rail) because the content is the product. Grids respond to
their container, so a three-up never drops below 280 px a card.

**Type.** Space Grotesk for the title, section headings, part headings and big numbers; IBM
Plex Sans for reading; JetBrains Mono for code, numbers-as-labels and a few 11 px kickers. One
scale, nine sizes, no half pixels, nothing under 11 px. Body is 16 px everywhere a sentence is
explaining something, including callouts. Tables use tabular figures and right-align numbers.

**Spacing.** The section rhythm is already right (56 + rule + 44). Keep it and make the
in-between blocks follow one rule: 16 px between paragraphs, 24 around tables and callouts,
32 around figures and code, 64 before a part heading. On phones the page gutter stays 16 px and
figures and tables may go edge to edge.

**Colour.** Tokens stay; the quiet tier gets readable (4.5:1 at least). Group colour keeps its
current jobs (numbers, rail marker, captions, Run) and gains two: the end-of-topic button and
the celebration. Semantic colours stay in callouts and figures. Dark surfaces get an inner top
highlight so panels read as panels; light stays flat with its 1 px borders.

**Motion.** Three tiers on the existing easing plus one spring for arrivals. Feedback (hover,
press, copy, menu) 120–180 ms. Entry (section, palette, drawer, group open) 200–320 ms.
Celebration (topic read, group complete, all 55) up to 1 s, once, never blocking. Process
motion belongs in the figures: they start when they are properly in view, loop, and can be
paused and replayed. Numbers that change count; bars and rings draw. Nothing depends on motion
to be visible.

**Reading experience.** A topic opens with title, a one-line meta row (number, group, minutes,
read state) and the lede. The rail is numbered like the page and shows what is behind you; the
top bar names the section you are in. Maths is centred in the measure and fades at the edge
when it must scroll. Tables keep their first column in view and never crush a sentence into a
100 px column. Code has a label, a copy button and the same colours whether static or runnable;
output is neutral text with a status line. Figures sit on the same axis with a left-aligned
caption, readable on a phone without opening anything where possible, one tap to full screen
where not. The page ends with a clear finish: mark read, a small celebration, and the next topic
by name. Back brings you to where you were.

## Quick wins (S effort, high value)

1. Modifier guard on the keyboard shortcuts (item 14; a real bug).
2. `document.title` per topic, heading roles, `inert` on the closed drawer (item 13).
3. `--text3` in both themes and the 11 px floor (item 6).
4. One left axis, or at least left-aligned tables (item 3).
5. Rail: section numbers, figures indented, passed entries, 12.5 px (item 7).
6. Top-bar padding when the sidebar is hidden; logo as the home link; one expand / collapse
   toggle (item 16, the S parts).
7. Tabular figures and right-aligned numeric columns (item 10).
8. Phone top bar: 40 px targets, Search in place of Home (item 12).
9. Copy button and language label on code; `pre` in the edge-fade; line-height 1.6 (item 9, the
   static half).
10. Dark panel highlight and left-aligned captions (item 20).
11. Hide the palette's keyboard footer on touch; 160 ms open transition (item 11, the S parts).
12. "Start" on a first visit; no pager on home (item 5 c and d, without the footer).
13. Reveal safety timeout (item 18 c).

## Implementation batches

`style.css` is one file, so batches are split by its numbered sections and by function in
`app.js`. Batch E touches tokens that everything reads: land its token half first and its sweep
last.

- **A. Reading column and content blocks** (items 1, 2, 3, 10, 19, 20; the CSS half of 8).
  `style.css §3` "Content column + TOC rail" only, `§5`, the content rules in `§9`; `app.js`
  `enhance()`, `scrollHints()`; `tools/layout_check.mjs` constants (`TOC_MIN_W`, and re-run
  A1–A4); README "Layout" table.
- **B. Shell: sidebar, top bar, rail, search, routing** (items 7, 11, 12, 13, 14, 15, 16, 17,
  22). `index.html`; `app.js` `buildSidebar()`, `paintGroups()`, `buildToc()`,
  `paintTopbar()`, `buildIndex()` / `search()` / palette functions, `initKeys()`, `go()` /
  `loadTopic()`; `style.css §3` sidebar, topbar and toc blocks, `§4`, the shell rules in `§9`;
  `tools/smoke.mjs` if it asserts sidebar markup.
- **C. Home and completion** (items 4, 5). `topics/00-home.html`; `app.js` `buildHome()`,
  `paintContinue()`, `homeEntrance()`, `paintPager()`, `setRead()`, `updateReadButton()`;
  `style.css §7` and the pager block at the end of `§3`.
- **D. Code, runners and figure behaviour** (item 9; the JS half of 8; 18 a and b).
  `assets/codemirror-init.js`, `assets/prism-theme.css`, `style.css §6` and the `.fig-*` /
  `.fx-*` rules in `§5`; `app.js` `runCode()`, `initRunners()`, `normaliseFigures()`,
  `markSmallFigures()`, `openFigure()`; `lazy.js` `highlight()` for the code bar.
- **E. Tokens, type scale, motion polish** (items 6, 21; 18 c and d). `style.css §1` and `§2`
  first (colour tokens, `--fs-*`), then one sweep replacing literal sizes after A–D have
  merged; `app.js` `reveal()`.

Overlaps to watch: A and D both touch `§5` (A: tables, grids, open sections; D: `.anim-wrap`
behaviour classes). B and C both touch the end of `§3` (pager) and `go()` (B: title, focus,
scroll restore; C: nothing in `go()` if the end-of-topic block is built in `paintPager()`).
Every batch adds classes from JS: each needs its CSS rule for `check_css_hooks.py`.

**Needs the owner's decision**

1. Rail from 1440 (1200 with the sidebar hidden) in place of 1280, and the thinner chrome
   tokens (item 1). The no-overlap rule is untouched; the breakpoint in the contract moves.
2. Left-aligned text in place of centred (item 3).
3. Home: keep both the learning path and the full grid, and what the footer links to (item 5).
4. How much celebration: tick and count only, or confetti on a completed group (item 4).
5. Section URLs: `#boosting/05` or another shape (item 15).
6. Figures: loop with a pause button, or play once and hold with replay (item 18 b).
7. Emoji in tables and headings (23 topics): a content edit, outside this pass (item 19).
8. The page title of topic 51 reads "Deployment & Monitoring (MLOps)" while the manifest,
   sidebar and top bar say "MLOps & Deployment": content, noted only.

## Not captured

- Motion itself. Stills only: durations and behaviour in items 4, 11, 16 and 18 come from
  reading `style.css` and `app.js`. The theme-switch circle, the rail marker sliding and SMIL
  figures in motion were not watched.
- The runner's loading state (the shot at 1.5 s still shows "▶ Run"), a runner error, and the
  runner on a phone after Run. The missing gutter and colours were confirmed on the live site
  in headless Chrome only; worth one look in a normal browser before fixing.
- Real devices: touch scrolling of tables and the figure viewer, pinch zoom, iOS Safari's
  sticky bar and backdrop blur, the on-screen keyboard over the palette. 390 px was emulated.
- Keyboard and screen-reader walks. Item 13 is from the DOM (heading count, title, Tab order
  by inspection), not from a session with VoiceOver.
- 40 of the 55 topics. The 15 seen cover every group and both page generations, but an
  outlier (a very wide formula, an unusual widget) could be in the rest.
- 768, 1024, 1100, 1728 and 1920 px were captured in dark for boosting and home only; light at
  1280 for five pages.
- Hover and focus states beyond the home map stop and one home card; the "On this page" menu's
  active state on a phone; print.
- The 390 px full-page shot of mlops (23,815 px) repeats its top after about 16,000 px: a
  Chrome capture limit, not a site bug.
- Firefox and Safari.
