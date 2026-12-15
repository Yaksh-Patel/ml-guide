# STATUS — ML Atlas

Read this first each session, update it last. v2 is finished; its plan
([docs/PLAN-v2.md](docs/PLAN-v2.md)) and critique ([docs/ui-critique-v2.md](docs/ui-critique-v2.md))
are the record.

## Now
- 2026-12-15: **v2 finished.** Wave 4 (chunk 13) pushed: two Fable 5.2 critiques (home: H1–H19;
  topic pages: T1–T19) in docs/ui-critique-v2.md, a content agent for the wave 3 notes, eight
  Opus fixers in worktrees, one commit per batch. 58 topics + 6 maps, six reading paths.
- Owner's standing rule: as many parallel agents as possible, nested agents, one push per wave.
- **Owner decisions taken at the critics' recommended defaults (all revertable, say which to undo):**
  home — paths are a real reading mode (Follow this path; Continue tile and end-of-topic button
  follow it, pager and j/k keep book order); path cards show a 5-stop window with Show all;
  Reading paths tile hidden on phones; tab motion once per panel per visit, then 160 ms; Progress
  tab kept, with time read / left and next-unread links; Keys sheet in the footer; Map on touch is
  tap to select, tap again to open; home top bar shows the tab; new *Maths refresher* path and the
  maps placed after their topics in paths; all-read points onward to SQL Atlas.
  topic pages — every description cut to one sentence (≤ 30 words); Related capped at four, map
  first; a "See it as a map" chip in Read first (13 topics); the fold rule (deep.js) applied:
  attention 3 → 0 folds, calc 9 → 7, xgb 1 unfolded; map pages fold "how to read this map";
  one-row scrolling chips on phones; Related listed in the rail and phone menu.
  lead — Reset is a two-step in place (no dialog) and keeps the active path.

## Next session prompt
> ML Atlas v2.1 follow-ups. Repo: ml-guide-main. Read STATUS.md ("Open items"). First ask me
> which of the wave 4 defaults (STATUS "Owner decisions") I want undone and what I saw on the live
> site; then plan the fixes plus the open items as one wave of parallel agents (one owner per
> file, worktrees, nested agents; the content ones run every card they touch). Merge, run the
> full CLAUDE.md verify list, commit one commit per batch, push once, update STATUS and give me
> the next prompt.

## Local, not pushed
- nothing (wave 4 pushed)

## Open items (from wave 4; none blocks anything)
- **Content judgement calls the content agent left alone:** 39 "65B+ models on a single 48GB
  GPU", the bullet implying Anthropic and OpenAI both use RLHF/DPO, "the go-to enterprise
  fine-tuning product", the unsourced "often 90%+" distillation figure; 47 calls `shift(7)`
  seasonal naive on a series whose season is yearly; 41's `corrupt()` would mask special tokens
  and is not fully seeded (never called); 51's collider example (r = −0.001 / −0.688) has no card
  behind it.
- **37 "From RNN to transformer" table** still scrolls at 390 after the cut to four columns:
  468 px is the CSS floor `.tbl-wrap > .tbl { min-width: calc(var(--cols)*15ch) }` (style.css
  block 9), not the content. The sticky first column keeps the row label in view.
- **Pages on no reading path:** timeseries, gnns, bipartite, the three Reference pages.
- **Naming:** the tab says "Paths", the tile and heading "Reading paths" (critique H13, left).
- **Not captured by the critics:** real devices / iOS Safari, screen readers, widths between 390
  and 1440 for topic pages, the rail at heights under 900.
- 50's Related: linalg was dropped before coding by the trim rule, though coding's reason is the
  weaker one; swap if the SVD link matters more.
- 58-python-sql-dsa timings (~60 / 1,240 / 6,700 ms) were measured under load; re-time idle.
- `/tmp/domtest/flowshot.mjs` (map pages: node overlaps, edges through nodes, KaTeX overflow)
  was not adopted into tools/; interact.mjs and deepcheck.mjs were (both in CI).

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
- New topics: add the entry to topics.js at its place, then `python3 tools/renumber.py --apply`.
  Figure modules (`f_<id>_<n>.py`) and assets.py work by id. content-audit.md uses the **old**
  numbers (PLAN-v2 → *Old → new numbers*).
- The xgb figure (f_xgb_0) says "a split whose gain does not pay γ is never made": true for the
  default `hist`; the prose gives the `exact` caveat.

## Log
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
