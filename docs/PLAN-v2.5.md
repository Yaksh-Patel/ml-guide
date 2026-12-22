# Plan v2.5: statistics and experiment gaps

> Drafted 2026-12-22 from a coverage check of the topic pages. **Approved and built 2026-12-22.** All edits go into existing cards or one new card on an existing topic; no new topics.
> Examples, numbers and wording are our own; no company names and no source notes.

## Already covered well (leave alone)
Multicollinearity and VIF (12) · ridge vs lasso (13) · overfitting and learning curves (06) ·
bagging vs boosting, label noise (21, 23) · learned missing-value directions (22) · odds ratios (12) ·
threshold from error costs (25) · p-values, Bonferroni, Benjamini–Hochberg (03, 11) · power, peeking,
sample ratio, novelty, SUTVA, CUPED (11) · difference-in-differences and pre-trends (51).

## To improve

| # | Topic | Today | Add |
|---|---|---|---|
| 1 | 12 linear-logistic | Uneven error variance is one table row: the symptom, no fix | What to do: log the target, weighted least squares, robust standard errors, or separate models. When each fits; one runnable example where the naive interval is wrong |
| 2 | 12 linear-logistic | Interactions are named, never read | How to read the coefficient on x·group: the *difference* in effect, not the effect. A worked table with both groups' slopes |
| 3 | 11 ab-testing | "Decide segments before you look" only | Segment effects done properly: test the interaction; "significant in A, not in B" isn't a difference; correct for the number of segments |
| 4 | 11 ab-testing | Guardrails and randomisation unit get a passing mention | A short card on setup: unit of assignment, keeping people in one arm, primary / secondary / guardrail metrics chosen up front |
| 5 | 03 statistics | Bayesian intervals get one sentence | Partial pooling: groups with little data shrink toward the average. Link it to smoothed target encoding (24), which has the same form |
| 6 | 02 probability | Expectation is a formula and dice | Two worked puzzles of our own: a stopping rule that doesn't move the ratio, and a game whose value changes as information arrives |
| 7 | 58 python-sql-dsa | pandas patterns, no cleaning | A cleaning card: duplicates, wrong types, inconsistent labels, missing values, outliers, and row-count checks after every merge |

## How to run it
Four agents, one owner per file: A = 12, B = 11, C = 02 + 03, D = 58. All in the main checkout (files are disjoint); agents never touch git.
Each runs every card it touches. Lead merges, then `reading_times.py --apply`, the full CLAUDE.md
verify list, one commit per batch, one push.
**Done when:** all seven are in, the verify list is green, and no diagram, code or table count drops.
