# STATUS — ML Atlas v2

Read this first each session, update it last. Plan: [docs/PLAN-v2.md](docs/PLAN-v2.md);
the content audit it works from: [docs/content-audit.md](docs/content-audit.md).

## Now
- 2026-12-15: owner said go with the plan's defaults for all seven decisions.
- Chunks 1 and 2 done and pushed (wave 1).
- Owner's standing rule: as many parallel agents as possible, independent chunks together,
  nested agents. The plan runs in **waves** (PLAN-v2 → Waves); one push per wave.
- Next: **wave 2 = chunks 3, 4, 5, 6, 7, 11, 12** (the five dedupe clusters + four new maps).

## Next session prompt
> ML Atlas v2, wave 2 (chunks 3, 4, 5, 6, 7, 11, 12). Repo: ml-guide-main.
> Read STATUS.md, then in docs/PLAN-v2.md the Waves section, the Old → new numbers table and
> chunks 3–7, 11, 12. Do the groundwork yourself first: stub entries and files for abtest,
> Explainability and nnreg in topics.js, run tools/renumber.py --apply, commit that, and write
> the file-ownership table. Then spawn one agent per chunk in parallel, each in its own
> worktree, nested agents allowed. Merge, run the full verify list plus layout_check in both
> sidebar modes, commit one commit per chunk, move the assets.py CI baseline after chunk 7,
> then push wave 2. Update STATUS.md and give me the prompt for wave 3.

## Local, not pushed
- nothing (wave 1 pushed)

## Notes for later chunks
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
- Pre-existing mismatch for chunk 10 (home): sidebar header says "55 topics" while the
  progress counter and end-of-topic block say 57 (they count the two maps). Make them agree
  when wave 2 adds topics (58 + maps).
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
