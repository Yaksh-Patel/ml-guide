# Maintaining the content

Rules that must hold, the CI checks, the tools, the interactive runners, known traps, and deploying. [Back to the README](../README.md).

The 55 topics were rewritten over 20 batches; the working notes lived in
`REVAMP-PLAN.md`, now deleted. What follows is the part worth keeping — the
invariants, the tooling, and the traps that cost real time to find.

## Invariants

- Root element stays `<section class="section" id="sec-<id>">`, one per file, and the
  id must match `topics.js` — the router looks the section up by it.
- `div`/`section` balanced and `$$` paired. `tools/check_topics.py` verifies both with
  a real HTML parser, not a line count.
- No page-level `<style>` blocks in topic files. `assets/style.css` owns styling.
- Diagram colours use the legacy palette hexes (`#5ba4fb`, `#22d3a0`, `#f5a623`,
  `#f06767`, `#b97cf8`, `#4e5a7a`, `#1a1f2e`, `#2e3a58`…), which section 8 of
  `style.css` remaps onto the live tokens. `tools/svgkit.py` draws in that vocabulary.
- Topic metadata lives **only** in `assets/js/topics.js`.
- `{{` and `{%` are fine now that `.nojekyll` exists, but keep them inside
  `<pre>`/`<textarea>` — there is a dbt snippet in Data Engineering for ML (`pipelines`).

## CI

`.github/workflows/validate.yml` runs every check below on push and on pull request, as five
parallel jobs (static Python checks, layout with the sidebar open, layout collapsed, a11y, and
the other browser checks), so the slowest job (layout, ~5 min) bounds the run. The node jobs
share their setup steps by YAML anchor (`*node`, `*nodecheck`). Each job's log is visible only
to a signed-in user. A page-load timeout is not "runner load" until proven: the a11y timeout
on xgbflow@390 (v2.1, v2.2) was a real redraw loop on the maps under reduced motion (the
reduced-motion rule gave every element a .01ms transition), and a retry could not fix it
(v2.3.1; `tools/idle.mjs` now checks for it; `--cpu 8` imitates the runner locally).
**Each tool exits non-zero on failure**, and that was verified the only way it can be —
by deliberately introducing each class of break and confirming the build goes red:
an unclosed `<div>`, a malformed `.bl` label, a deleted diagram, a `→` inside
`\text{}`, a bad inline formula, and a renamed section id. Before this existed all six
of those passed silently, because four of the tools printed their findings and still
exited 0.

If you add a tool, give it an exit code and prove it fails. A green check that cannot
go red is worse than no check.

## Tools

| Path | Does |
|---|---|
| `tools/check_topics.py` | structural validation. `--all` or named topics |
| `tools/assets.py` | asset accounting vs a baseline commit, matching each topic by its section id (not its file name); a table is a `class="tbl"` or `class="tbl …"` (cell classes like `tbl-corner` do not count); `blocks()`, `codecard()` |
| `tools/check_css_hooks.py` | every class the JS adds must be matched by a CSS rule — catches dead class hooks, which no smoke test can see |
| `tools/audit_markup.py` | full tag balance, `.bl` labels, depth-matched boxes, `$` in prose |
| `tools/kxstrict.mjs` | renders every `$$` block under KaTeX `strict:'error'` |
| `tools/kxinline.mjs` | same for inline `$…$`, per text node — the display check misses these |
| `tools/svgkit.py` | the original SVG vocabulary (figures drawn before the figure revamp) |
| `tools/figkit.py` | v2 drawing kit: 560 canvas, three text sizes, direct labels, colour markers; `Fig.check()` rejects overlapping or off-canvas text |
| `tools/figures/` | one module per redrawn figure, `f_<topic id>_<n>.py`: `TARGET = ('<topic id>', n)`, `draw()`. `build.py` finds the topic's file by id and swaps the figure into its Nth `.anim-wrap`, keeping wrapper and caption. `--check` writes nothing |
| `tools/figure_lint.mjs` | real-browser figure check: labels cut off by the viewBox, labels printed over each other, render scale per figure. Text over lines is not detected; look at the figure |
| `tools/reading_times.py` | sets every `time` in `topics.js` from the page's words (÷ 216 wpm; formulas and figures get an allowance); dry run unless `--apply` |
| `tools/renumber.py` | sets every topic's `num` and file name from its position in `topics.js` and fixes `<num> <Title>` prose cross-references; dry run unless `--apply` |
| `tools/topicmap.py` | reads `topics.js` from Python: `manifest()`, `file_for(id)`, `id_of(file)`. Tools look topics up by id here, never by a hard-coded file name |
| `tools/run_runners.py` | executes the code inside every `.code-runner` and fails if any errors |
| `tools/smoke.mjs` | jsdom smoke test: boots the app, renders home, navigates, then asserts 57 invariants — sidebar/home/map counts against the manifest, the app globals, pager and TOC, that **every** topic in `topics.js` resolves to a file with a matching `id="sec-<id>"`, the home tabs, URL state, paths and breadcrumb, the topic frame on every page (tldr, Check yourself, Related; Related only on maps), Read-first chips against prereqs, that folds sit inside a top-level card, the sidebar percentage, the two-step Reset, Related in the rail, and the end-of-topic button with and without an active path |
| `tools/interact.mjs` | real-browser home check (`node interact.mjs <repo> [width]`, CI runs 1440 and 390): tabs and URL state, Back / Forward, path windows and Follow, the breadcrumb, two-step Reset, deep links that must not scroll, once-per-visit tab motion |
| `tools/deepcheck.mjs` | real-browser fold check (`--pages calc,backprop,xgb`): folds start closed, label swaps, nothing overflows once open, the close-at-end button (≤ 3 px drift, focus back on the summary), search hits open the right fold, print opens them all |
| `tools/flowshot.mjs` | real-browser Algorithm Map check, six maps × 1440 / 1024 / 820 / 390: F1 boxes overlap, F2 content overflows its box, F3 a display formula wider than its box (from drawn glyphs; flow.js shrinks to 80% first), F4 an edge label on a box, F5 an edge through a box that is not its end, F6 every declared edge drawn, F7 the map starts fitted |
| `tools/idle.mjs` | real-browser "goes quiet" check: the six maps × 360 / 390 / 600 / 820 / 1024 / 1440, each with and without reduced motion; after load + 3 s, main-thread tasks over a 2 s window must stay under 5% and layout run ≤ 2 times. Catches ResizeObserver redraw loops (v2.3.1: the reduced-motion rule turned every map redraw into transitions). `--cpu N` throttles Chrome to imitate the slower CI runner (use a longer `--settle` with it). A failing page is traced for 1 s more and the log names what keeps resizing and which attributes are rewritten, since CI logs need a sign-in. ~2 min |
| `tools/a11y.mjs` | axe-core (WCAG 2.0–2.2 A/AA + best practice) over home's four tabs, all 64 pages and four states (palette, Reset armed, drawer, full-screen map) at 1440 / 390, light and dark; fails on serious / critical. `ALLOW` holds commented false positives, `KNOWN` real problems pending in another file; both fail when an entry goes stale. A page whose load or tab setup throws (the browser context included) gets one retry in a fresh context (printed as `retried`); a second failure fails. ~3 min |
| `tools/layout_check.mjs` | real-browser layout check (puppeteer-core + installed Chrome; serves the repo itself). 22 pages (home's four tabs, one topic per group plus Explainability, the six maps) × 8 widths (390–2560, incl. 768 / 820 / 1024) × 2 themes, folds opened: no sideways scroll, nothing under the "on this page" rail, prose width, rail/dropdown by breakpoint, and A5: the home tab and panel match the route, the tab strip is on the first screen from 1280, no panel over 1.5 screens from 1440; A6 the topic top bar is one row and the title keeps ≥ 120 px. A rail pass (`--heights 700,800,900`, `--rail-pages`) on the longest rails: A7 rail on screen, A8 its contents reachable, A9 the highlighted entry in view. `--expect-fail` marks known gaps, and an entry that starts passing everywhere fails the run. `--shots DIR` saves screenshots |
| `tools/readme_groups.py` | draws the README's picture of the twelve groups (`.github/readme/groups-*.svg`) from `topics.js`, `index.html` and `style.css`; needs fonttools and two font files. Run it after a topic or group is added, moved or renamed. Not in CI |
| `tools/readme_shots.mjs` | takes the README's screenshots (`.github/readme/*.png`) from the site in this repo, light and dark. Not in CI |

The `.mjs` tools need jsdom, katex and puppeteer-core, which are not vendored:

```bash
mkdir -p /tmp/domtest && cd /tmp/domtest && npm init -y >/dev/null && npm i jsdom katex puppeteer-core@24.10.0 axe-core --silent
cp <repo>/tools/{smoke,kxstrict,kxinline,layout_check,interact,deepcheck,figure_lint,flowshot,idle,a11y}.mjs .
node smoke.mjs <repo>      # expect: 57/57 checks passed
node kxstrict.mjs <repo>   # 195 display formulas: 0 failures, 0 strict warnings
node kxinline.mjs <repo>   # 377 inline formulas: 0 failures, 0 strict warnings
node layout_check.mjs <repo>   # ~5 min; same flags as CI
```

Install those deps **outside** the repo, as above. A `package.json` at the repo root
breaks module resolution for `tools/*.mjs`; `.gitignore` covers it, but the simplest
fix is not to create one there.

Also **run the code cards**. Every worked number in the prose should be one a reader
can reproduce, so extract a topic's `language-python` block and execute it in a
throwaway venv. This repeatedly caught numbers that no validator would see — a
printed vector computed a different way from the prose, a sample-size table using a
different formula than its own code card.

## Interactive runners

26 topics carry a live editor rather than a static block: every example whose imports stay
within numpy and the standard library. Adding more is a `data-packages` change — Pyodide
ships scipy, pandas and scikit-learn as native wheels, so `data-packages="pandas"` on the
runner is all a pandas example needs.

The editor's accessible name is the textarea's ("Python code, editable", set by
`initRunners()` in app.js, so it survives without CodeMirror); `codemirror-init.js` puts it
and an sr-only "Escape, then Tab" hint (`<runner id>-hint`) on `.cm-content` through
`EditorView.contentAttributes`, so the editor is named from its first paint.

`tools/run_runners.py` executes all of them in CI. That check exists because a runner
promises "press Run and it works" and nothing else in the toolchain ever opens one — which
is how Linear Algebra shipped an assertion that had never been executed, comparing a
covariance spectrum against the SVD of **uncentred** data. It runs under CPython + numpy
rather than Pyodide, so it is a tight proxy, not a guarantee; keep runners to numpy and the
stdlib and it stays tight.

## Traps that cost real time

- **A class hook with no CSS rule fails silently.** `codemirror-init.js` set
  `cm-active-runner` to hide the raw `<textarea>` once the editor mounted, and no rule ever
  matched it — so every runnable block showed its code twice, both copies editable, and only
  the CodeMirror copy was the one `runCode()` read. jsdom applies no stylesheets, so no smoke
  test could see it. `tools/check_css_hooks.py` now covers it. Note the textarea must stay
  visible when CodeMirror does *not* mount, because `runCode()` falls back to reading it.

- **Asset retention.** Rewrite prose *around* diagrams, code cards and tables; never
  retype them. Use `blocks()` from `tools/assets.py`, never a hand-rolled regex —
  wrappers carry `style` attributes (`06-bias-variance`), a widget's `<script>` can sit
  *outside* its wrapper div (`09-confusion-roc`), and `code-runner\b` also matches
  `code-runner-header`, which silently duplicated a header. Then check with
  `python3 tools/assets.py 13a1cf4 <topics…>` — **any count going down is a lost asset,
  not a simplification.** Do not "fix" `counts()`: it deliberately counts raw string
  occurrences, so `runner=2` for a single widget is correct.
- **`check_topics.py` only tracks `div` and `section`.** A stray `</tt>`, an unclosed
  `<th>`, a malformed `.bl` label — none of it is caught, because the parser watches
  only the two tags the router depends on. Run `tools/audit_markup.py` alongside it,
  never instead of it. Note a `.bl` label that swallows its closing tag still leaves
  the divs *balanced*, so `check_topics.py` reports ok.
- **Unsupported Unicode inside `\text{}`.** KaTeX's text mode rejects `×`, `→`, `←`,
  `÷`, `≤`, `≥` and friends. Close the text group and emit `\times` / `\rightarrow` in
  maths mode. Em and en dashes are fine. Check with `strict:'error'`, not the default,
  which only warns.
- **Dollar amounts in prose rendering as maths.** KaTeX matches `$…$` within a *single
  text node*, so two `$` in one sentence render as inline maths. Wrap each amount in its
  own element so each `$` sits in its own text node. Scan with an HTMLParser pass over
  text nodes — a line-based grep both misses these and false-positives on multi-line
  `$$` blocks.
- **Maths rendered as raw LaTeX.** `looksLikeMath` in `lazy.js` used to require both `$`
  on one line; display maths spans newlines. Fixed — don't reintroduce it.
- **Content overlapping the "on this page" rail.** Grid/flex children default to
  `min-width: auto`, so a wide KaTeX block pushes its column past the container. Fixed
  with `min-width: 0` on card/grid containers plus `overflow-x: auto` on `.katex-display`.
  Since the visual revamp the rail also has its own grid track (`.content-shell`), so
  content cannot reach it at all; `layout_check.mjs` A2 asserts it.

## Deploying

- **Push once per batch.** GitHub Pages cancels an in-progress build when a new one
  starts; three rapid pushes once cancelled each other and a whole commit never
  deployed. It looked like CDN lag, but the build had been cancelled.
- **`.nojekyll` is required and present.** This is a plain static site; the default
  Jekyll build was pure overhead and slow enough for pushes to collide.
- **Fragments are CDN-cached for 600s.** A topic can serve old content for ten minutes
  after a successful deploy. To verify content immediately check
  `raw.githubusercontent.com`, not the Pages URL.
- Check a build with
  `curl -s "https://api.github.com/repos/Yaksh-Patel/ml-guide/actions/runs?per_page=3"`
  and parse with `json.load(f, strict=False)` — the payload contains control characters
  that strict JSON rejects.
