# STATUS — ML Atlas v2

Read this first each session, update it last. Plan: [docs/PLAN-v2.md](docs/PLAN-v2.md);
the content audit it works from: [docs/content-audit.md](docs/content-audit.md).

## Now
- 2026-12-15: owner said go with the plan's defaults for all seven decisions.
- Waves 1 and 2 done and pushed (chunks 1–7, 11, 12). **58 topics + 6 maps.**
- Owner's standing rule: as many parallel agents as possible, independent chunks together,
  nested agents. The plan runs in **waves** (PLAN-v2 → Waves); one push per wave.
- Next: **wave 3 = chunks 8, 9, 10** (topic page frame, derivation folds, home page).

## Next session prompt
> ML Atlas v2, wave 3 (chunks 8, 9, 10). Repo: ml-guide-main.
> Read STATUS.md, then in docs/PLAN-v2.md the Waves section, *Home page*, *Topic page frame*,
> and chunks 8, 9, 10. Do the groundwork yourself first: the shared, empty component hooks
> (CSS classes and JS stubs for Read-first chips, In 30 seconds, Check yourself + reveal,
> Related, `details.deep`, and the home tab strip), the `PATHS` array in topics.js (ids only,
> using the new topics: abtest, explain, nnreg), commit that, and write the wave 3
> file-ownership table (chunk 8 content splits by group, chunk 9 by fold candidate, chunk 10
> owns 00-home / app.js home code). Then spawn one agent per chunk in parallel, each in its
> own worktree, nested agents allowed (chunk 8: one sub-agent per group, 12 groups). Merge,
> run the full verify list plus layout_check in both sidebar modes and figure_lint, commit
> one commit per chunk, push wave 3. Update STATUS.md and give me the prompt for wave 4.

## Local, not pushed
- nothing (wave 2 pushed)

## Notes for later chunks
- **Wave 2 merge recipe that worked:** in each agent worktree `git add -A && git diff --cached
  --binary <base> > patch && git reset`, then `git apply --index patch` in main and commit.
  Files were disjoint, so no conflicts. A shared tool in `/tmp/domtest` (smoke.mjs) changed
  mid-wave and broke the other agents' runs; next time give agents a per-chunk copy.
- **Map links** are `.box tip` "see it as a flowchart" callouts at the end of each topic's
  first card (12 topics). Chunk 8's *Related*
  block should absorb them (then delete the callouts).
- **Topics without a figure** after the dedupe: `explain` (new) and `llm` (its ReAct figure
  moved to agents). README says every topic carries one; chunk 6 suggested a decoding figure
  for llm (temperature reshaping six logits + the top-p cut, numbers in its runner), chunk 4
  impurity vs permutation bars for a random row id in explain.
- **Reading times are on the old scale**, which chunk 7 measured at roughly half of words ÷
  216 wpm (gnns: 5,100 words listed as 11 min). Rescaling all of them is a home-page decision
  (chunk 10) to raise with the owner, not to do silently.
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
- Possible chunk 8 trims: 43's interview restates its cards ("recall is a measurement",
  memory numbers).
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
