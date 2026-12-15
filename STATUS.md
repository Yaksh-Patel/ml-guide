# STATUS — ML Atlas v2

Read this first each session, update it last. Plan: [docs/PLAN-v2.md](docs/PLAN-v2.md);
the content audit it works from: [docs/content-audit.md](docs/content-audit.md).

## Now
- 2026-12-15: owner said go with the plan's defaults for all seven decisions.
- Waves 1, 2 and 3 done and pushed (chunks 1–12). **58 topics + 6 maps**, every topic in the
  new frame (Read first · In 30 seconds · … · Check yourself · Related), long derivations
  folded, tabbed home with reading paths.
- Owner's standing rule: as many parallel agents as possible, independent chunks together,
  nested agents. One push per wave.
- Next: **wave 4 = chunk 13** (final pass: Fable 5.2 critique, fixes, docs).
- Reading times rescaled 2026-12-15 (owner: "rescale all the reading times, keep the totals"):
  `tools/reading_times.py` sets every `time` from the words (÷ 216 wpm, allowances for formulas
  and figures); 723 → 924 min over 64 pages. Re-run it after content edits.

## Next session prompt
> ML Atlas v2, wave 4 (chunk 13, final pass). Repo: ml-guide-main.
> Read STATUS.md, then in docs/PLAN-v2.md chunk 13 and *Waves → How a wave runs*. Then spawn
> in parallel:
> two Fable 5.2 critics (one for the new home across its four tabs, one for three topic pages
> showing the frame and folds, e.g. rf, calc, attention; both at 1440 and 390, both themes,
> both sidebar modes), each writing numbered issues grouped into batches with disjoint files
> into docs/ui-critique-v2.md; and one Opus agent for the content issues listed in STATUS
> "Notes for later" (run every card it touches). Then one Opus fixer per critique batch, each
> in its own worktree, nested agents allowed. Merge, run the full verify list plus layout_check
> in both sidebar modes, figure_lint and build.py --verify, commit one commit per batch, push
> wave 4. Update README and CLAUDE.md (v2 finished: drop "v2 in progress"), STATUS, and give
> me the prompt for whatever comes next.

## Local, not pushed
- the reading-times commit (goes out with the wave 4 push)

## Notes for later chunks
- **Wave 2 merge recipe that worked:** in each agent worktree `git add -A && git diff --cached
  --binary <base> > patch && git reset`, then `git apply --index patch` in main and commit.
  Files were disjoint, so no conflicts. A shared tool in `/tmp/domtest` (smoke.mjs) changed
  mid-wave and broke the other agents' runs; next time give agents a per-chunk copy.
- **Topics without a figure** after the dedupe: `explain` (new) and `llm` (its ReAct figure
  moved to agents). README says every topic carries one; chunk 6 suggested a decoding figure
  for llm (temperature reshaping six logits + the top-p cut, numbers in its runner), chunk 4
  impurity vs permutation bars for a random row id in explain.
- **sec-title vs topics.js title** differ for 10 topics (pages use the long form: "Support
  Vector Machines (SVM)", "Optimization Algorithms"…). Consistent pattern, left alone.
- 58-python-sql-dsa timings (~60 / 1,240 / 6,700 ms) were measured under load 52; ordering
  holds, re-time on an idle machine.
- Not in the scratch venv: statsmodels, hnswlib, faiss-cpu, rank_bm25, transformers, tiktoken
  (agents side-installed with `pip --target` into the scratchpad). 47's statsmodels card,
  51's DoWhy/sklift fragments and 41's transformers card were not run.
- `/tmp/domtest/flowshot.mjs` (from chunk 11): checks a map page for node overlaps, labels on
  nodes, edges crossing nodes and KaTeX overflow; `node flowshot.mjs <repo> <id> <outdir>
  <widths>`. layout_check does not test arrows. Worth adopting into tools/ in chunk 13.
- **Content issues seen in wave 3, not fixed** (for chunk 13's content agent): 19's last
  Mistakes bullet ("stump on imbalanced data") is muddled; 23 says ensembles flatten at "five to
  seven" members in one card and "five to ten" in another; 39: Mistral "built on the LLaMA
  ecosystem", the GPT-4o LoRA claim, "forgetting impossible by design" look wrong; 43's
  brute-force threshold is "<1M" in one table and "<500K" in another; 44 uses recall@5 in one
  card and recall@50 in another; 50's Hall example does not show a Hall violation; 51's uplift
  profits are a few pounds off the arithmetic; 57's eval() table says single-request serving
  gives wrong answers while its runner says BatchNorm errors at batch size 1. Code cards in 11,
  25 (SMOTE row), 43, 44 not run (statsmodels, imblearn, hnswlib, rank_bm25 missing).
- **Fold candidates outside chunk 9's cards** (not folded): 37 "From RNN to transformer, one
  fix at a time" (6-column table, very wide at 390); 31 "The complete training loop"
  (zero_grad table) and "Vanishing and exploding…" (50-layer table); 55 "We removed the
  protected attribute…" worked box; 14 "C and γ do different jobs" γ table; 01 degree-9 example
  (borderline). Judgement calls to look at in the critique: 31's visible five-sentence summary
  above its folded derivation, and 37's folded Bahdanau equations.
- **Wave 3 test scripts** (outside the repo, in /tmp/domtest): `interact.mjs` (home tabs,
  history, breadcrumb, Reset: 23 checks), `deepcheck.mjs` (folds: label swap, keyboard, search
  hit opens the right fold, print), `frameshot.mjs` (frame screenshots). Worth adopting into
  tools/ + CI in chunk 13. The frame/fold structure is already asserted in smoke.mjs.
- **jsdom has no requestAnimationFrame**: smoke.mjs stubs it. Before that, `enhance()` threw
  at its rAF line and nothing after it (the frame) ran in smoke, silently.
- **Wave 3 merge**: chunks 8 and 9 edited different cards of the same topic files; patches made
  against the groundwork commit applied with `git apply --3way --index` on top of each other with
  no conflicts. Relaying cross-chunk asks to the still-running chunk 10 (app.js owner) worked.
- **Worktree agents start from the wrong commit.** In wave 1 both `isolation: "worktree"`
  agents got a worktree at 9e92bac (origin/main), not the lead's local HEAD. Commit the
  groundwork first and tell every agent: "run `git log -1`; if it is not <lead HEAD>, run
  `git merge --ff-only main` (or `git reset --hard <sha>` on your own branch) before editing".
  Worktrees land in `.claude/worktrees/` inside the repo; `.claude/` is in `.git/info/exclude`.
  Remove them after merging (`git worktree remove`, `git branch -D worktree-agent-…`).
- Numbers: content-audit.md uses the **old** numbers; PLAN-v2 → *Old → new numbers* maps them.
  Brief agents by topic id and current file name, not by audit number alone.
- New topics: add the entry to topics.js at its place (any `num`, any number prefix on the
  file), then `python3 tools/renumber.py --apply`. Figure modules (`f_<id>_<n>.py`) and
  assets.py work by id, so they survive renumbering. audit_markup.py / run_runners.py still take
  file stems as arguments (fine with `--all`).
- Static code cards (not runners) need sklearn / xgboost / torch / mlflow to run. A scratch venv
  with those worked: `python3 -m venv <scratch>/venv && pip install numpy scipy scikit-learn
  xgboost pandas pydantic mlflow-skinny` plus `torch --index-url https://download.pytorch.org/whl/cpu`.
  Extract a card with `html.unescape` on the `<pre><code>` body. Not in CI.
- The xgb figure (22, f_xgb_0) still says "a split whose gain does not pay γ is never made"; true for the
  default `hist`, and the prose now gives the `exact` caveat. Left the figure alone.

## Log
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
