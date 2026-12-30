# STATUS — ML Atlas

Read this first each session, update it last. v2 is finished; its plan
([docs/PLAN-v2.md](docs/PLAN-v2.md)) and critique ([docs/ui-critique-v2.md](docs/ui-critique-v2.md))
are the record.

## Now
- 2026-12-30: 37 Attention's √dₖ "Rule of thumb" said the divisor does not change as heads are added; now
  says that at a fixed width more heads means a smaller dₖ and divisor (matches its Check yourself).
  No repeats elsewhere in the repo. Full verify list green. `ds-docs-rag` keeps its frozen copy of the
  old text on purpose (test in progress).
- 2026-12-29: one "Worked example" link each from 42, 44, 45 and 64 to the LLM app series on the personal site (numbers come from
  `ds-docs-rag/results`). Python checks, smoke and layout at 390 and 1440 passed. No other change.
- 2026-12-22: **v2.5 done, waiting on the owner's read:** seven content gaps closed. 02 two
  expected-value puzzles (stopping rule, value of information); 03 partial pooling; 11 test setup and
  segment effects; 12 interaction coefficients and uneven variance; 58 cleaning a messy table (pandas).
  Six new runners (26 topics have one). `smoke.mjs` caps Check-yourself at 5, so each topic lost one
  older question whose point is still on the page. Full verify list green, axe clean. Plan:
  [docs/PLAN-v2.5.md](docs/PLAN-v2.5.md). `/tmp/domtest` is wiped by reboots: copy `tools/*.mjs` to any
  temp folder with jsdom, katex, puppeteer-core and axe-core.
- 2026-12-18: **v2.4 = Wave A (small fixes), local verify green.** The 11 empty header
  corners are `<td class="tbl-corner">` (looks like a `<th>`, counted as one by wrapTables), 50's
  maths header has sr-only words, so axe reports **no** rule with violations site-wide (was 48
  empty-table-header warnings). The editor is named through `EditorView.contentAttributes`
  (no MutationObserver). Home bar says "Reading paths" on the Paths tab. 37's `.tbl-fit` table
  fits at 360. a11y.mjs makes its browser context inside the try. assets.py counts tables only.
  Wave B (unsourced-claims sweep) is backlog, by the owner's choice.
- 2026-12-17: v2.3.2 fixed the map redraw loop (reduced motion now turns transitions off, not
  .01ms); CI at 75d87e6 was green in all five jobs.
- Owner's standing rule: as many parallel agents as possible, nested agents, one push per wave.
- Policy (v2.1): an unsourced company or performance claim is cited or softened, never left as fact.

## Next session prompt
> ML Atlas v2.6. Repo: ml-guide-main. Read STATUS.md. v2.5 is live; apply any notes I have on the new
> cards in topics 02, 03, 11, 12 and 58. Suggest nothing from the backlog unless I ask. If a CI step is
> red, ask me to paste its tail. Run the CLAUDE.md verify list, commit per batch, push once, and give
> me the next prompt.

## Local, not pushed
- nothing (v2.4 pushed)

## Open items (none blocks anything)
- **Still only proxies:** WebKit (Playwright, iPhone 13 profile, local only: scripts in
  `/tmp/domtest-l2/pw/`) for iOS Safari, axe for screen readers. Real devices are the owner's.

## Backlog (owner's choice, v2.4: offer, don't start unasked)
- **Wave B, unsourced-claims sweep:** 51's Airbnb, Meta and Walmart/Target bullets; pages not
  touched in v2.1 were never checked against cite-or-soften. A wave of its own: one content
  agent per group, each runs every card it touches, then `reading_times.py --apply`.

## Notes (how this repo is worked)
- **Merge recipe:** in each agent worktree `git add -A && git diff --cached --binary <base> >
  patch && git reset`, then `git apply --3way --index patch` in main, one commit per batch.
  Agents editing different blocks / functions of style.css and app.js merged with two small
  conflicts in wave 4 (adjacent hunks; kept both sides). Relay cross-batch findings to running
  agents with SendMessage.
- **Worktree agents start from origin/main**, not the lead's local HEAD: commit the groundwork
  first and tell every agent to check `git log -1` and `git merge --ff-only main`. Worktrees land
  in `.claude/worktrees/` (`.claude/` is in `.git/info/exclude`); remove them after merging.
- Give every agent its own copy of the .mjs tools (`/tmp/domtest-<name>/` with a symlink to
  `/tmp/domtest/node_modules`); never change `/tmp/domtest` mid-wave.
- `deepcheck.mjs` flaked on calc@390 until wave 4: `html { scroll-behavior: smooth }` made its
  `scrollTo` still be moving when it clicked. Scroll with `behavior: 'instant'` in tests.
- jsdom has no requestAnimationFrame: smoke.mjs stubs it (before, `enhance()` threw at its rAF
  line and everything after it was silently untested).
- Static code cards need sklearn / xgboost / torch: a venv at
  `/private/tmp/claude-501/s/021988327112/scratchpad/venv` had them (scratch: may be gone; recreate
  with `pip install numpy scipy scikit-learn xgboost pandas pydantic mlflow-skinny` + CPU torch).
  statsmodels, hnswlib, faiss-cpu, rank_bm25, transformers, imblearn, econml, dowhy, sklift were
  side-installed with `pip --target`. Extract a card with `html.unescape` on its `<pre><code>`.
- v2.1: that venv (still there 2026-12-16) now also has statsmodels, dowhy, econml,
  transformers, torchvision; scikit-uplift was put in
  `/private/tmp/claude-501/s/123962952271/scratchpad/pylib` (`--target`). `/tmp/domtest` now has
  axe-core (a11y.mjs).
- smoke.mjs runs app.js under jsdom: a bare `getComputedStyle` throws there and enhance()
  swallows it, so frame checks fail silently. New app.js code calls `window.getComputedStyle`.
- An agent blocked by the permission check from a file it doesn't own reports a patch; the lead
  applies it only with the owner's OK (v2.1: the A9 rail fix).
- New topics: add the entry to topics.js at its place, then `python3 tools/renumber.py --apply`.
  Figure modules (`f_<id>_<n>.py`) and assets.py work by id. content-audit.md uses the **old**
  numbers (PLAN-v2 → *Old → new numbers*).
- The xgb figure (f_xgb_0) says "a split whose gain does not pay γ is never made": true for the
  default `hist`; the prose gives the `exact` caveat.

## Log
- 2026-12-18 — **v2.4 (Wave A).** Two worktree agents + lead. *Tables* (c171261): 11 corner
  `<th></th>` → `<td class="tbl-corner">` (08, 13, 15, 16, 23, 35, 36, 37, 41 ×2, 61), style.css
  gives it the `th` look and skips it in row hover (header rows pixel-identical, 1440/390,
  light/dark, hovered); 50's `|U| × |V|` header gets sr-only "users × items" + aria-hidden KaTeX
  (axe reads no text from `<math>`); 37's `.tbl-fit` table: 6px gutters at ≤ 380px, 342 → 318 px
  min-content, fits at 360. *Editor + bar* (99c8a62): codemirror-init.js names `.cm-content` via
  `EditorView.contentAttributes` (name copied from the textarea, one sr-only hint per runner,
  reused on remount), app.js's MutationObserver gone, textarea still named without CodeMirror;
  `homeBarTitle()` reads the tab panel's heading ("Reading paths", "Reading paths · <path>");
  wrapTables counts `.tbl-corner` as a header cell (without it, 15/16/37/41 lost `.tbl-num`).
  *Lead* (658f6eb, 746a0e8): a11y.mjs makes the browser context inside the try (simulated
  timeout: retried, scanned); table region names skip aria-hidden text; assets.py counted the
  substring `class="tbl` (so `tbl-corner` added tables), now `class="tbl"` / `class="tbl …"`;
  README. Baseline a11y before: 48 empty-table-header warnings, 0 serious. Verify: structure,
  markup, CSS hooks 77 / 0 dead, assets no drops, runners 22 / 0 failed, build --verify, smoke
  57/57, kxstrict 192, kxinline 371, layout both modes, interact 37/37 + 36/36, deepcheck,
  figure_lint 70 clean, flowshot, idle 72/72, a11y 0 rules with violations, 0 page errors.
- 2026-12-18 — 75d87e6's CI checked: validate run 50062923710 all five jobs green (Idle and
  a11y included), Pages deploy green. v2.3.2 fix confirmed on the runner. STATUS only.
- 2026-12-17 — **v2.3.2 (root cause).** b25d493's CI: a11y green again, Idle red on
  `rfflow@390`, `xgbflow@360`, `xgbflow@600` (all reduced motion); rfflow's trace showed no
  resizes and no attribute changes. `idle.mjs --cpu 8 --settle 15000` reproduced exactly that
  set locally. A CPU profile showed xgbflow still in flow.js draw() and rfflow in no JS at all;
  Chrome's Animation domain showed CSS transitions on `.flow-sizer` / `.flow-edges` height and
  the edge labels' x / y / transform, none of which have a transition in style.css: the
  reduced-motion rule's `transition-duration: .01ms` on `*` created them. Fix: `transition:
  none !important` under reduced motion (no script waits for transitionend; keyframe
  animations keep .01ms for app.js's animationend). Proof: the **pre-v2.3 flow.js** with only
  the CSS fix is idle on xgbflow / nnflow / rfflow × 360–820 at 1× and at 8× CPU; flow.js
  reverted to 05af7fb's. idle.mjs gained `--cpu N`. Verify: all green: structure, markup, CSS hooks 77, assets
  no drops, runners 22, build --verify, smoke 57, kxstrict 192, kxinline 371, layout_check
  352 + 24 rail / 176 + 24 rail, interact 37 / 36, deepcheck ok, figure_lint 70 clean,
  flowshot 24, idle 72 at 1× and 72 at `--cpu 8 --settle 15000`, a11y 0 serious/critical,
  0 page errors, no retries.
- 2026-12-17 — **v2.3.1** (its flow.js change and v2.3's were reverted in v2.3.2: symptom fixes). eecc339's CI: a11y green (the flow.js loop was its cause), the new
  Idle step red on `xgbflow@600 reduced-motion: busy 101% of 2000 ms; 48 layouts`; not
  reproducible on the Mac at any width 360–1000. v2.3 keyed each formula's fit by its own box
  width, which the map's layout feeds back into on other font metrics. Now keyed by the frame:
  view width, full screen, and a font generation bumped on `document.fonts` loadingdone / ready.
  idle.mjs: failing pages are traced 1 s more (ResizeObserver targets with sizes, rewritten
  attributes, font events), proven on the old flow.js (names the `#nn-step` / `#xg-search`
  formula font-size churn); a context that cannot be created is a failure, not a crash.
  /tmp/domtest's puppeteer-core lost its package.json to the /tmp cleanup: tools now run from
  /tmp/domtest-v23 with its own node_modules. Verify: all green: structure, markup, CSS hooks 77,
  assets no drops, runners 22, build --verify, smoke 57, kxstrict 192, kxinline 371,
  layout_check 352 + 24 rail / 176 + 24 rail, interact 37 / 36, deepcheck ok, figure_lint 70
  clean, flowshot 24, idle 72 (+ 132 in a 360–1000 sweep), a11y 0 serious/critical, 0 page
  errors. The first local a11y run crashed without its error captured (run straight after both
  layout checks); the rerun was clean. Likely the same local Chrome hang as idle's 6-job sweep
  (`Target.createBrowserContext timed out`); a11y.mjs creates its context outside the try too.
- 2026-12-16 — **v2.3 (one bug; diagnosis superseded by v2.3.2).** Owner's pasted log for 05af7fb: every axe scan clean,
  `ERROR xgbflow@390: scan failed twice: Navigation timeout`. Reproduced locally: with
  `prefers-reduced-motion: reduce` xgbflow at 360–600 and nnflow at 600 / 820 never went idle
  (100% main thread; nnflow@820 1,333 layouts in 2 s), so `networkidle2` never came. Cause
  (CPU profile + ResizeObserver / MutationObserver traces): flow.js `fitMaths()` reset and
  refitted every formula on every `layout()`; KaTeX's width at the natural size is not steady
  (the gain formula read 330 then 335 px, same font size), so each pass picked a different
  size, the node resized, the ResizeObserver ran `layout()` again. A first fix (fit by
  `scrollWidth`, the test keyScroll uses) alone did not stop it. **Fix:** each formula is fitted
  once per box width (+ font-load state), and the fit test is now scrollWidth (agrees with
  keyScroll's tab stop). New `tools/idle.mjs` (six maps × 360–1440 × motion on/off, fails on
  > 5% busy or > 2 layouts in a 2 s window) in CI's browser job: fails 5/72 on the old flow.js,
  0/72 on the fix. xgbflow@390 reduced motion now reaches network idle in 4.7 s. README CI
  note and a11y.mjs comment no longer blame runner load. Verify: all green: structure, markup, CSS hooks 77,
  assets no drops, runners 22, build --verify, smoke 57, kxstrict 192, kxinline 371,
  layout_check 352 + 24 rail / 176 + 24 rail, interact 37 / 36, deepcheck ok, figure_lint 70
  clean, flowshot 24, idle 72, a11y 0 serious/critical and 0 page errors (46 allowlisted).
- 2026-12-16 — **v2.2 (CI).** Cause of the red d5ede88 run found from the owner's pasted log
  (only a11y failed: `ERROR xgbflow@390: scan failed: Navigation timeout of 60000 ms exceeded`,
  0 serious/critical). **Lead** (aca8679): a11y.mjs gives a unit whose load or tab setup throws
  one retry in a fresh context (printed `retried`); a second failure still fails; both paths
  proven with simulated timeouts. **CI** (6ebf3b1): validate.yml split into five parallel jobs
  (static, layout, layout-collapsed, a11y, browser), every old `run:` byte-identical, actions on
  v7 (node24, verified against the releases API), tools on Node 22. **T** (62b92fd):
  interact.mjs `clickTab()` waits until a tab is visible, uncovered and steady before clicking
  (all 8 tab clicks; 390 passed 6/6 runs). README CI section + a11y row updated. Verify: all green: structure, markup, CSS hooks 77, assets no drops,
  runners 22, build --verify, smoke 57, kxstrict 192, kxinline 371, layout_check 352 + 24 rail /
  176 + 24 rail, interact 37 / 36, deepcheck 36, figure_lint 70 clean, flowshot 24, a11y 0
  serious/critical (0 page errors, 46 allowlisted).
- 2026-12-16 — **v2.1 (one wave).** Owner kept all wave 4 defaults and the A–K resolutions.
  **P** (59630e4): Production ML gains timeseries, Deep learning to LLMs ends with gnns +
  bipartite; 37's table gets `tbl-fit` (468 → 358 px at 390); naming already consistent.
  **C1** (f537e07): 39 QLoRA claim cited, lab alignment methods as published, DistilBERT from
  Sanh et al., teacher-size mistake per Mirzadeh et al.; 41 `corrupt()` skips special tokens,
  seeded, called (80/10/10 printed), company bullets sourced or generic. **C2** (21a22dc): 47
  series weekly-seasonal so `shift(7)` is seasonal naive, MASE per Hyndman & Koehler (0.972),
  M-competition/N-BEATS/IFRS 9 vs Basel fixed; 50 Related linalg, cold start matches the
  bias-free objective; 51 collider is a live runner (−0.003 / −0.703, runners 22). **L2**
  (6d80349): `tools/a11y.mjs` (axe, 64 pages + home tabs + 4 states, 1440/390, both themes)
  and fixes (contrast tokens, labels, figure names, scrollers as tab stops, editor hint);
  WebKit clean. **L1** (dfc3644): layout_check widths 390–2560 incl. 768/820/1024, A6 top bar,
  rail pass A7–A9 at heights 700/800/900; `tools/flowshot.mjs` F1–F7 adopted; top bar
  icon-only at 769–1023 open, rail never under the top bar, rfflow note as callout, formulas
  shrink to fit, text links underlined, tables `border-collapse: separate`. The A9 fix (rail
  scrolls to keep the active entry in view) is in app.js, which L1 did not own: applied by the
  lead with the owner's OK. **Lead** (32c1f67): CI steps for a11y + flowshot, collapsed layout
  at 820/1024/1200/1280, figkit emits `role="group"` for figures with controls, reading times
  910 → 916 min, 58 re-timed idle (0.07 / 57 / 1,230 ms: ~800× and ~16,000×; list 6,719 ms vs
  set 0.07 ms). Verify: all green incl. layout_check 352 + 24 rail / 176 + 24 rail, a11y 0
  serious/critical, flowshot 24, smoke 57, interact 37/36, runners 22, kxstrict 192, kxinline 371.
- 2026-12-15 — **Wave 4 (chunk 13), v2 finished.** Groundwork 9b29047: `assets/js/paths.js`
  (active-path contract, `ml-guide-path`) and the sidebar % regression (H3, lost in 23f1c29).
  Content agent (e2d5b3f): the wave 3 notes fixed (19, 23, 39, 43, 44, 50 Hall example, 51 uplift
  arithmetic, 57 eval()), cards in 11, 25, 41, 43, 44, 47, 51 run for the first time (51's
  CausalForestDML card crashed: fixed), figures for explain (impurity vs permutation with a row
  id) and llm (temperature + top-p on the runner's logits); lead refit the vectordb recall curve
  to the measured run (c03bac5). Fixers: HB paths (5-stop window, Follow, Maths refresher path),
  TA frame (phone first screen ~100 px higher, one-row chips, map chip), S shell (end-of-topic
  follows the path, breadcrumb targets, light group tokens to 4.6:1, deep links no longer jump to
  y 498, Related in the rail, two-step Reset), HD tabs (motion once per visit, no scroll on deep
  links), HA tiles (phone tab strip y 1025 → 618, fresh visitor, Continue follows the path), TB
  folds (contrast, close-at-end button, fold rule, part headings), TC content (64 one-sentence
  descriptions, Related 3–4, fold rulings, map legends folded), HC Map / All / Progress. Lead:
  conflicts in 39/57 (descriptions) and app.js/style.css (adjacent hunks), interact.mjs +
  deepcheck.mjs adopted into tools/ and CI, reading times 924 → 910 min, README / CLAUDE.md /
  PLAN-v2 updated. Verify: smoke 57, interact 37 @1440 / 36 @390, deepcheck ok, layout_check 264
  + 88, figure_lint 70 clean, kxstrict 192, kxinline 359, runners 21, assets no drops.
- 2026-12-15 — Reading times rescaled by the new `tools/reading_times.py` (words ÷ 216 wpm, a
  display formula = 10 words, inline = 2, a figure = 20 s): 723 → 924 min. Biggest moves: gnns
  11 → 25, mlops 12 → 25, responsibleai 10 → 25, pipelines 11 → 23; maps went down (xgbflow
  10 → 6) because a flowchart has few words. Path totals on home keep showing, now on this scale.
- 2026-12-15 — Wave 3 (chunks 8, 9, 10). Groundwork d248d87: frame.js / deep.js stubs with
  markup contracts, app.js wiring, CSS hooks §5b / §5c / §7b, `PATHS` (five paths), ownership
  table. Three worktree agents (chunk 8 with 11 group sub-agents, chunk 9 with 7). **Chunk 9**
  (c26bc55): `details.deep` folds in 04, 31, 37, 01, 14, 22, 30, 32, 49, 55 (declined 11, 15, 21
  and two cards, with reasons); search hits open folds and answers and hold the scroll; folds
  print open. **Chunk 8** (694d30e): Read-first chips, In 30 seconds, Check yourself (3–5
  questions with reveals), Related (map first) on all 58 topics, Related on the maps; the 12 map
  callouts gone; Mistakes / Interview restatements moved into questions; eight number fixes
  (08 RMSE 5.07, 15 parameter count, 22 NaN default branch, 46 5.1x, 55 94.3%…). **Chunk 10**
  (23f1c29): compact header, three tiles, Paths / Map / All topics / Progress tabs with URL
  state, breadcrumb "ML Atlas › Group", phone Home link; fixed palette mouse clicks losing the
  section; sidebar subtitle overflow. Lead pass: smoke 48 checks (frame + folds, proven to fail),
  layout_check 22 pages + A5, README. Full verify green; layout_check 264 + 88 cases; figure_lint
  68 clean.
- 2026-12-15 — Wave 2 (chunks 3–7, 11, 12) pushed. Groundwork 381bac0: stubs + topics.js
  entries for abtest, explain, nnreg and four maps, renamed titles, renumber to 58 + 6, file
  ownership table in PLAN-v2. Seven agents in worktrees (each with 1–5 nested sub-agents),
  merged one commit per chunk. New topics: A/B Testing (from 48, incl. the Power Explorer;
  smoke.mjs now tests it on abtest), Explainability, Normalization & Regularization for Deep
  Nets. Renamed/rescoped: Calibration, XGBoost/LightGBM/CatBoost, Attention, LLMs: Scaling,
  Alignment & Use, Bipartite Graphs & Recommendation, Causal Inference & Uplift. New maps:
  k-means, NN training, transformer forward pass, RAG pipeline. About 20 code cards fixed so
  prose matches output (e.g. 06 variance 1.7e9, 24 target-encoding leak that did not leak,
  43 HNSW recall 0.00, 42 RLHF beta, 05/08/21 crashes on sklearn 1.6), factual fixes
  (Chinchilla vs Gopher, Llama-3 94x, BCELoss clamp, PyTorch label smoothing, LSTM forget
  bias, sklearn n_init='auto', Weaviate fusion default). Lead pass: map links, times, blurbs,
  counts (58 topics · 6 maps; progress n / 64), layout_check covers all six maps. assets.py
  CI baseline moved cdf20c9 → 13a1cf4 (b8df64a lists the four deliberate drops). Full verify
  green; layout_check 216 cases × 2 sidebar modes; figure_lint 68 figures clean.
- 2026-12-15 — Chunk 2 (wave 1): 12 groups in topics.js (ids math, eval, classical, trees,
  data, nn, dl, lm, domains, prod, ref, maps), topics renumbered 01–57 and files `git mv`-ed by
  the new `tools/renumber.py` (also fixes "<num> <Title>" cross-references; one: 04 → "13
  Support Vector Machines"). New `tools/topicmap.py`; figure modules renamed `f_<id>_<n>.py`
  with id TARGETs; assets.py matches the baseline by section id (before, every renamed file
  would have shown as "new" and been skipped). Agents: colours + icons (style.css, index.html:
  new classical / eval / data / lm icons, long group names wrap to two lines), docs + checks
  (README, CLAUDE.md, tool comments, layout_check now 14 pages: home + one per group + maps).
  No prose depended on the old order (checked: no "earlier/later" cross-references, no
  prerequisite now after its topic). Full verify list green, layout_check 168 + 56 cases.
- 2026-12-15 — Chunk 1: fixed E1–E16. Code cards re-run in a venv; the printed numbers now
  match the prose: 10 (calibration on a held-out split; AUC 0.926 → 0.925, Brier 0.0367 →
  0.0358; the old card made AUC worse), 18 (early stop on validation, PR-AUC via
  `average_precision_score`: 0.750 vs ROC-AUC 0.952), 24 (tunes `max_features` /
  `min_samples_leaf`; grid and random tie, and the comment now says why instead of claiming
  random wins), 51 (PSI 0.164, investigate band, drives the alert; KS 0.164 and the means
  0.286 / 0.349 still match the worked table), 53 (BCEWithLogitsLoss; trains). Full verify
  list green, plus layout_check in both sidebar modes and figure_lint.
- 2026-12-15 — Algorithm Maps (56, 57, flow.js) pushed as 9e92bac. Five-agent overlap audit
  (docs/content-audit.md) and PLAN-v2 written.
