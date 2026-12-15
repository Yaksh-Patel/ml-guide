# STATUS — ML Atlas v2

Read this first each session, update it last. Plan: [docs/PLAN-v2.md](docs/PLAN-v2.md);
the content audit it works from: [docs/content-audit.md](docs/content-audit.md).

## Now
- 2026-12-15: owner said go with the plan's defaults for all seven decisions.
- Chunk 1 (fix errors) done and committed locally.
- 2026-12-15: owner's standing rule: as many parallel agents as possible, independent chunks
  together, nested agents. The plan now runs in **waves** (PLAN-v2 → Waves); one push per wave.
- Next: **wave 1 = chunk 2 (regroup and reorder)**, then push chunks 1 + 2.

## Next session prompt
> ML Atlas v2, wave 1 (chunk 2: regroup and reorder). Repo: ml-guide-main.
> Read STATUS.md, then the Waves section and chunk 2 in docs/PLAN-v2.md.
> Do the git mv renames and the topics.js regroup yourself first, then spawn the chunk 2
> agents in parallel as the plan splits it, each in its own worktree, nested agents allowed.
> Merge, run the full verify list plus layout_check in both sidebar modes, commit, then push
> chunks 1 + 2. Update STATUS.md and give me the prompt for wave 2.

## Local, not pushed
- fecca26 plan + audit docs
- chunk 1 commit "v2 chunk 1: fix the content errors" (E1–E16)

## Notes for later chunks
- Static code cards (not runners) need sklearn / xgboost / torch / mlflow to run. A scratch venv
  with those worked: `python3 -m venv <scratch>/venv && pip install numpy scipy scikit-learn
  xgboost pandas pydantic mlflow-skinny` plus `torch --index-url https://download.pytorch.org/whl/cpu`.
  Extract a card with `html.unescape` on the `<pre><code>` body. Not in CI.
- 39's memory table is now a one-paragraph pointer to 42 (E1). `assets.py HEAD` shows
  39 tbl 9 → 8; that removal is deliberate and named in the commit. Against the CI baseline
  (cdf20c9) nothing is lost.
- Chunk 6 rewrites 39 anyway: the pointer card can go when multi-agent moves to 42.
- The 18 figure still says "a split whose gain does not pay γ is never made"; true for the
  default `hist`, and the prose now gives the `exact` caveat. Left the figure alone.

## Log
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
