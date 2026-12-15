# ML Atlas v2: structure, dedupe, page frame, home, maps

> **Finished 2026-12-15** (four waves, all 13 chunks). This file is the record of how v2 was
> planned and run. Since the plan: a sixth reading path (*Maths refresher*) and the Algorithm
> Maps were added to the paths, paths can be followed (`assets/js/paths.js`), and chunk 13's
> critique and fixes are in [ui-critique-v2.md](ui-critique-v2.md).

Drafted 2026-12-15. Inputs: the owner's picks from the layout suggestions (1 even out the groups,
2 move misplaced topics, 3 link the maps from their topics, 4 reading paths, 5 prerequisites on
topic pages, 7 one frame for every page, 8 fold long derivations, 10 more maps), his asks (merge
repeated content; a home page that is not one long scroll, with tabs in the spirit of SQL Atlas's
plans / progress), and the five-agent content audit in [content-audit.md](content-audit.md).

**Working rules**
- **One wave per session** (see *Waves* below): the chunks in a wave run at the same time, by
  parallel agents. "Go ahead with the next chunk" means the next wave. Opus 5.5.
  Read `STATUS.md` first, update it last, and end the session with the prompt for the next one.
- **Always as many parallel agents as the work splits into** (owner's standing rule,
  2026-12-15). Details in *Waves → How a wave runs*.
- **Push once per wave** (wave 1 also carries chunk 1): commit each chunk locally, push when the
  wave is green (each push runs CI and a Pages deploy). STATUS says which commits are local.
- Re-check every claimed fix an agent reports against the prose before committing.
- Topic **ids never change**: URLs (`#xgb`), reading progress and the credit-scorecard sandbox's
  links all use ids, so renumbering and renaming files is safe. A new topic gets a new id.
- Every chunk ends green on the CLAUDE.md verify list plus `layout_check` (both sidebar modes).
  `tools/assets.py` will show counts moving between topics in the dedupe chunks: a figure or
  table that moves is fine, one that disappears must be listed as a deliberate removal in the
  commit message. After chunk 7, move the CI baseline (`cdf20c9`) to the post-dedupe commit.

---

## Target structure (12 groups, 58 topics + maps)

| # | Group | Topics, in order | Change |
|---|---|---|---|
| 1 | **Maths & Statistics** | Linear Algebra · Probability · Statistics & Inference · Calculus & Optimization | 02's t / CLT / Wilson move into 03 |
| 2 | **Evaluation & Experimentation** | ML Paradigms · Bias-Variance · Cross-Validation · Evaluation Metrics · Confusion Matrix & ROC · Calibration · **A/B Testing & Experimentation** (new) | 10 split (explainability moves to group 6); A/B half of 48 joins here |
| 3 | **Classical Models** | Linear & Logistic · Regularization · SVM · Naive Bayes · kNN · Dimensionality Reduction · Clustering | Regularization moves next to the model that needs it; unsupervised pair joins (12 bridges to it) |
| 4 | **Trees & Ensembles** | Decision Trees · Random Forest · Gradient Boosting · **XGBoost, LightGBM & CatBoost** · Ensemble Methods | 25 moves here from Data & Model Engineering; 17's library cards merge into 18 |
| 5 | **Data, Tuning & Interpretation** | Feature Engineering · Imbalanced Datasets · Hyperparameter Tuning · **Explainability** (new) | Explainability = 10's half + 16's importance + 49's method rows |
| 6 | **Neural Network Foundations** | Perceptron & MLP · Activations · Loss Functions · Backpropagation · Weight Initialization · Optimizers · **Normalisation & Regularisation for Deep Nets** (new) | new topic from 23's neural half, 29's normalisation, part of 31 |
| 7 | **Deep Learning Architectures** | CNNs · RNNs & LSTMs · **Attention** · Transformers · Transfer & Distillation | 34 becomes attention only |
| 8 | **Language Models & the LLM Era** | Tokenization & Embeddings · BERT & Encoders · **LLMs: Scaling, Alignment & Use** · Vector Databases · RAG · Agentic AI · Multimodal | two groups merged; Vector DBs before RAG (its prerequisite) |
| 9 | **Applied Domains** | Time Series · Credit Risk · GNNs · **Bipartite Graphs & Recommendation** · **Causal Inference & Uplift** | 48 keeps its causal half |
| 10 | **Production & Governance** | Data Engineering · MLOps · ML System Design · Responsible AI | 49 joins production (it argues fairness belongs in the pipeline) |
| 11 | **Reference** | Model Cheatsheet · TF, Keras & PyTorch · Python, SQL & DSA | 53 is interview drill, not production |
| 12 | **Algorithm Maps** | XGBoost · Random Forest · + four new maps (chunk 11–12) | stays a group: a different format, and it grows to 6 |

Group sizes go from 2–10 to 3–7. Numbers follow the new order (01–58, maps after); file names
are renamed to match.

### Old → new numbers (chunk 2)

content-audit.md and the chunk rows above use the **old** numbers (pre chunk 2). Topic ids are
the stable name; `tools/renumber.py` derives numbers and file names from the order in
`topics.js` (run it after inserting the wave 2 stubs: abtest, Explainability, `nnreg`).

| old | new | id | topic | old | new | id | topic |
|---|---|---|---|---|---|---|---|
| 01 | 01 | `linalg` | Linear Algebra | 30 | 31 | `optim` | Optimizers |
| 02 | 02 | `prob` | Probability Theory | 31 | 30 | `weightinit` | Weight Initialization |
| 03 | 03 | `stats` | Statistics & Inference | 32 | 32 | `cnn` | CNNs |
| 04 | 04 | `calc` | Calculus & Optimization | 33 | 33 | `rnn` | RNNs & LSTMs |
| 05 | 05 | `mlconcepts` | ML Paradigms | 34 | 34 | `attention` | Attention & Architecture |
| 06 | 06 | `biasvar` | Bias-Variance Tradeoff | 35 | 35 | `transformers` | Transformers |
| 07 | 07 | `crossval` | Cross-Validation | 36 | 36 | `transfer` | Transfer & Distillation |
| 08 | 08 | `metrics` | Evaluation Metrics | 37 | 37 | `tokenization` | Tokenization & Embeddings |
| 09 | 09 | `confusion` | Confusion Matrix & ROC | 38 | 38 | `bert` | BERT & Encoder Models |
| 10 | 10 | `calibration` | Calibration & Explainability | 39 | 39 | `llm` | LLMs, SLMs & RLHF |
| 11 | 11 | `linlog` | Linear & Logistic Regression | 40 | 41 | `rag` | RAG & Retrieval |
| 12 | 15 | `knn` | k-Nearest Neighbors | 41 | 40 | `vectordb` | Vector Databases |
| 13 | 14 | `naivebayes` | Naive Bayes | 42 | 42 | `agents` | Agentic AI |
| 14 | 13 | `svm` | Support Vector Machines | 43 | 43 | `multimodal` | Multimodal Models |
| 15 | 18 | `dtree` | Decision Trees | 44 | 44 | `timeseries` | Time Series Modeling |
| 16 | 19 | `rf` | Random Forest | 45 | 45 | `creditrisk` | Credit Risk & Scorecards |
| 17 | 20 | `boosting` | Gradient Boosting | 46 | 46 | `gnns` | Graph Neural Networks |
| 18 | 21 | `xgb` | XGBoost Deep Dive | 47 | 47 | `bipartite` | Bipartite Graphs in ML |
| 19 | 17 | `clustering` | Clustering | 48 | 48 | `causal` | Causal Inference & A/B Testing |
| 20 | 16 | `dimred` | Dimensionality Reduction | 49 | 52 | `responsibleai` | Responsible AI & Fairness |
| 21 | 23 | `featureeng` | Feature Engineering | 50 | 49 | `pipelines` | Data Engineering for ML |
| 22 | 24 | `imbalanced` | Imbalanced Datasets | 51 | 50 | `mlops` | MLOps & Deployment |
| 23 | 12 | `reg` | Regularization | 52 | 51 | `systemdesign` | ML System Design |
| 24 | 25 | `hyperparam` | Hyperparameter Tuning | 53 | 55 | `coding` | Python, SQL & DSA |
| 25 | 22 | `ensemble` | Ensemble Methods | 54 | 53 | `compare` | Model Cheatsheet |
| 26 | 26 | `nn_basics` | Perceptron & MLP | 55 | 54 | `frameworks` | TF, Keras & PyTorch |
| 27 | 27 | `activations` | Activation Functions | 56 | 56 | `xgbflow` | XGBoost, Step by Step |
| 28 | 28 | `loss` | Loss Functions | 57 | 57 | `rfflow` | Random Forest, Step by Step |
| 29 | 29 | `backprop` | Backpropagation & Training Loop | | | | |

---

## Home page

Today: 5,678 px at 1440 and 3,326 px on a phone; every topic appears three times (sidebar, the
learning-path dots, the card grid).

**New layout** (SQL Atlas's pattern: a short top, summary tiles, then one thing at a time):

1. **Compact header** — "ML Atlas" title line, one-sentence sub, the animated network kept but
   smaller (he likes the motion). About half today's height.
2. **Three tiles in a row** (stack on phones):
   - *Continue* — the next topic, its group, minutes, Start / Continue button.
   - *Your progress* — the ring, n / 58 read, one thin bar per group.
   - *Reading paths* — each path's name and n / m read; clicking opens the Paths tab.
3. **Tab strip** with a sliding underline (SQL Atlas `tabstrip`), state in the URL (`#home/paths`):
   - **Paths** (default) — four or five ordered reading paths, each a card with its topics as a
     numbered list and a progress bar.
   - **Map** — today's learning-path map and preview panel, unchanged.
   - **All topics** — the card grid, with a group filter row instead of twelve stacked groups
     (phones keep the compact rows).
   - **Progress** — per-group completion, "stored in this browser only", Reset, and the Keys sheet.
4. **The Atlas series** and the footer, as now.

Target: no tab panel longer than about 1.5 screens at 1440; first screen shows header, tiles and
the tab strip.

**Reading paths** (draft, a `PATHS` array in `topics.js`, ids only):
- *Interview sprint* (~20): bias-variance, CV, metrics, confusion/ROC, linear & logistic,
  regularization, trees, RF, boosting, XGBoost, imbalanced, feature engineering, MLP, backprop,
  attention, transformers, LLMs, RAG, A/B testing, system design.
- *Classical ML, start to finish*: groups 2–5.
- *Deep learning to LLMs*: groups 6–8.
- *Statistics & experimentation*: probability, statistics, A/B testing, causal inference,
  calibration, cross-validation.
- *Production ML*: feature engineering, data engineering, MLOps, system design, responsible AI,
  credit risk.

**Getting home from a topic** (open decision, see the end). Since 2026-12-13 the top-bar Home
pill is gone: home is the logo at the top of the sidebar and the `h` key; on phones Search took
the Home slot, so home is two taps (open the drawer, tap the logo). Recommendation: keep that,
and make the breadcrumb a real path — **ML Atlas › Group** — where "ML Atlas" links home and the
group opens All topics filtered to it; phones get a "Home" link in the end-of-topic block.

---

## Topic page frame (every page)

Top, after the title and description:
- **Read first** — chips for the topic's prerequisites, generated from `topics.js` (no content).
- **In 30 seconds** — three or four bullets: what it is, the one formula or idea, when to use it,
  the trap.

Body: the sections, de-duplicated (chunks 3–7), with long derivations folded (chunk 9).

Bottom, before the existing end-of-topic block:
- **Check yourself** — three to five questions, each answer behind a reveal. This replaces the
  restated numbers in "Mistakes" / "In an interview" (the audit found most topics restate their
  worked numbers three or four times).
- **Related** — links to the canonical homes this topic points at, plus its Algorithm Map if any.

---

## Chunks

Risk first: wrong content before structure, structure before the dedupe (it decides where things
land), the dedupe before the frame (summaries are written on final content), then home and maps.

| # | Chunk | Does | Size | Push batch |
|---|---|---|---|---|
| 1 | **Fix errors** | content-audit §1, E1–E16: contradictions, code bugs, wrong blurb/title, prerequisites. Run the touched code cards | M | A |
| 2 | **Regroup and reorder** | `topics.js` to the 12 groups (labels, icons, colours, order), file renames to the new numbers, `num` fields, group colours in style.css §1, new group icons, home/README/CLAUDE counts, "topic N" references in prose, layout_check page list. No content moves yet; new topics are not created yet | M | A |
| 3 | **Dedupe: maths, stats, evaluation** | §2 (M1–M18), 02 → 03 move, 08 / 09 rescope, **split 48** into A/B Testing (new `abtest`) and Causal Inference & Uplift, **split 10** (Calibration stays; Explainability created as a stub that chunk 4 fills) | L | B |
| 4 | **Dedupe: classical, trees, ensembles** | §3 (C1–C17): 17's cards → 18, bagging-vs-boosting → 25, importance → Explainability, leak demo → 07, 23 classical half stays | L | B |
| 5 | **Dedupe: neural nets and architectures** | §4 (D1–D20): 34 → Attention, 35 owns the block / position / variants / KV, **new `nnreg`** topic from 23 + 29 + 31, LR tables → 30, 26 / 29 / 53 / 55 code dedupe | L | C |
| 6 | **Dedupe: language models** | §5 (L1–L17): 39 rewritten to its new outline, ReAct / memory / multi-agent → 42, RAG pipeline → 40, chunking, RRF, [CLS] → 38 | L | C |
| 7 | **Dedupe: domains, production, reference** | §6 (P1–P21): 46 / 47, 52 trims, PSI / drift, feature store, 54 tables-plus-links, within-topic restating in 45 / 50 / 52 / 55. Move the assets.py CI baseline | M | C |
| 8 | **Topic page frame** | Read-first chips (JS, from prereqs), "In 30 seconds" and "Check yourself" components (CSS + a reveal), "Related" block; then content for all 58 topics by parallel agents, one group each | L | D |
| 9 | **Fold long derivations** | a `details.deep` "Show the derivation" component (keyboard, search still indexes it, opens when a search hit lands inside); apply to the fold candidates in content-audit §4 and any found in chunks 3–7 | M | D |
| 10 | **Home page** | header, tiles, tab strip with URL state, Paths (`PATHS` in topics.js), Map, All topics with group filter, Progress; breadcrumb path (once decided); layout_check and smoke updated for the tabs | L | E |
| 11 | **Maps linked + two new maps** | "See it as a flowchart" callout in Random Forest and XGBoost; new maps: *Training a neural net* (forward → loss → backprop → optimizer step, epoch loop) and *k-means* (init → assign → update → converge gate, k selection) | M | E |
| 12 | **Two more maps** | *Transformer forward pass* (tokens → embeddings + position → N × [attention → add & norm → FFN → add & norm] → logits → sampling) and *RAG pipeline* (ingest → chunk → embed → index; query → retrieve → rerank → generate → evaluate). Small "map" links from their topics | M | F |
| 13 | **Final pass** | Fable 5.2 critique of the new home and three topic pages, fixes, README / CLAUDE.md updated, full verify | M | F |

The Push batch column is superseded by the waves below (one push per wave). The owner can ask
to see any chunk live sooner.

### Waves (which chunks run together)

| Wave | Chunks | Why together / why not earlier | Push |
|---|---|---|---|
| 1 | 2 | Renames every topic file and rewrites `topics.js`; everything after depends on the new paths, so it runs alone (split internally) | chunks 1 + 2 |
| 2 | 3, 4, 5, 6, 7, 11, 12 | The five dedupe clusters are mostly disjoint files; the four map pages are new files | wave 2 |
| 3 | 8, 9, 10 | Frame and folds need the deduped content; home needs the final topic list. Different parts of each file, mergeable | wave 3 |
| 4 | 13 | Critique of the finished site, then parallel fixes | wave 4 |

**How a wave runs**
- **Lead (the main session)** does the shared groundwork first, alone: in wave 1 the `git mv`
  renames and the `topics.js` regroup; in wave 2 the stub entries for the new topics (`abtest`,
  Explainability, `nnreg`) and the file-ownership table below; in wave 3 the empty
  component CSS/JS hooks the three chunks share.
- **One agent per chunk**, all spawned in one message, each in its own git worktree under the
  scratchpad (`isolation: "worktree"`). Agents do **not** commit; the lead squash-merges each
  worktree, resolves conflicts, re-verifies and commits one commit per chunk.
- **Nested agents:** each chunk agent splits its own work further (one sub-agent per topic or
  per group of topics, disjoint files, same worktree) and spawns them in parallel. Use
  general-purpose agents, not forks (a fork cannot delegate). If a chunk agent finds it cannot
  spawn agents, it does the work itself and says so; the lead then splits that chunk into more
  top-level agents next time instead.
- **One owner per file per wave.** A move between topics is two edits from the same
  content-audit row: the destination's owner adds the content (taking the best copy), the
  source's owner trims to a sentence plus a link. Nobody edits a file they do not own; anything
  needed in someone else's file goes in the agent's report for the lead to apply.
- Map pages (11, 12) create their own files only; the lead adds the "See it as a flowchart"
  links into the topic pages after the merge.
- Every brief gives the agent: the chunk's rows from this plan, the audit rows, the files it
  owns, the CLAUDE.md rules, and "run every code card you touch and check the prose's numbers".
- Within chunk 2 (wave 1) the split is: prose "topic N" references (one agent per group),
  style.css colours + group icons, README / CLAUDE.md / home counts + layout_check page list.

### Wave 2 file ownership

Lead groundwork (commit "v2 wave 2 groundwork"): stubs and `topics.js` entries for `abtest`,
`explain`, `nnreg` and the four new maps (`kmeansflow`, `nnflow`, `transformerflow`, `ragflow`),
new titles for the split / renamed topics (`calibration`, `xgb`, `attention`, `llm`, `bipartite`,
`causal`), slugs renamed (`10-calibration`, `37-attention`, `42-llms`), then `renumber.py`:
**58 topics + 6 maps**, numbers below are the post-groundwork ones.

A topic's figure modules (`tools/figures/f_<id>_<n>.py`) belong to that topic's owner; a figure
that moves to another topic is re-targeted (rename the module) by the destination's owner, after
the source's owner has said which one it is. Audit rows quote **old** numbers (see the table above).

| Chunk | Owns (current file) | Notes |
|---|---|---|
| **3** maths, stats, eval | 01-linear-algebra, 02-probability, 03-statistics, 06-bias-variance, 08-eval-metrics, 09-confusion-roc, 10-calibration, **11-ab-testing** (new), 25-imbalanced, 51-causal-inference | §2 M1–M18 except the 04 / 05 / 07 / 54 parts; also C7's 01 part (01 is canonical for κ(XᵀX)) |
| **4** classical, trees | 07-cross-validation, 12-linear-logistic, 13-regularization, 14-svm, 15-naive-bayes, 16-knn, 17-dimensionality-reduction, 18-clustering, 19-decision-trees, 20-random-forest, 21-gradient-boosting, 22-xgboost, 23-ensemble-methods, 24-feature-engineering, 26-hyperparameter-tuning, **27-explainability** (new) | §3 C1–C17; also M9 / C10 / C11's 07 parts and the destination side of M18 (10's SHAP / LIME / importance) and P6 (55's method rows) into Explainability |
| **5** neural nets | 04-calculus, 28-mlp, 29-activations, 30-loss-functions, 31-backpropagation, 32-weight-init, 33-optimizers, **34-deep-net-regularization** (new), 35-cnns, 36-rnns-lstms, 37-attention, 38-transformers, 57-tf-keras-pytorch, 58-python-sql-dsa | §4 D1–D20; M16 (04 → 31 / 29); M5's 30 part; L13 / L14's transformers part; destination side of C16 (13's neural half) into nnreg; D13 / P17–P19 in 58 / 57 |
| **6** language models | 39-transfer-distillation, 40-tokenization-embeddings, 41-bert, 42-llms, 43-vector-databases, 44-rag, 45-agentic-ai, 46-multimodal | §5 L1–L17; destination side of L6 (54's RRF framing) and C15 / L11 (16's ANN material) |
| **7** domains, prod, ref | 05-ml-paradigms, 47-time-series, 48-credit-risk, 49-gnns, 50-bipartite-graphs, 52-data-engineering, 53-mlops, 54-system-design, 55-responsible-ai, 56-model-cheatsheet | §6 P1–P21; every row's old-54 (cheatsheet), old-45 (credit) and old-52 (system design) part: M1, M3, M4, M5, M14, M15, C3, C4, C14, D17, L6, L7 |
| **11** maps | 59-kmeans-flow, 62-nn-training-flow | new files only |
| **12** maps | 63-transformer-flow, 64-rag-flow | new files only |
| **Lead** | `assets/js/topics.js`, `index.html`, `assets/style.css`, `assets/js/*`, `tools/*` (not figure modules), README, CLAUDE.md, STATUS, docs/, 00-home, 60-random-forest-flow, 61-xgboost-flow | reading times, titles, prereqs and counts after the merge; the "See it as a flowchart" links from topics to maps; CSS / JS an agent reports needing |

A move is two edits: the destination's owner copies the content from the base commit (best
copy wins), the source's owner trims it to a sentence plus a link. Both read the same base,
so neither waits for the other.

### Wave 3 file ownership

Lead groundwork (commit "v2 wave 3 groundwork"): `assets/js/frame.js` (chunk 8) and
`assets/js/deep.js` (chunk 9) as stubs with their markup contracts in the header comment;
app.js wired to them (`initFrame` / `initDeep` from `enhance()`, `paintFrame` from
`paintProgress()`, `revealHit` when a search hit opens a section, the query passed in `at.q`);
a `setHomeTab()` stub and the `#home/<tab>` route in `go()`; empty CSS hooks in style.css
**§5b** (frame), **§5c** (folds) and **§7b** (home tabs); `PATHS` in topics.js (five paths,
ids only, with abtest / explain / nnreg). Wave 3 edits **different parts of the same topic
files**, so the lead merges with `git apply --3way` and resolves any touching hunks by hand.

| Chunk | Owns | Must not touch |
|---|---|---|
| **8** frame | `assets/js/frame.js`, style.css §5b. In every topic file 01–58: the new `.tldr` right after `.sec-desc`; the new **Check yourself** card and `aside.related` after the last card; the "see it as a flowchart" `.box tip` callouts (deleted, Related absorbs them); trims of restated numbers in "Mistakes" / "In an interview" boxes and cards. Map pages 59–64: `aside.related` only. Split: one sub-agent per group (maps = Related only) | the chunk 9 cards listed below (it may still add the frame at the top and bottom of those files); app.js; smoke / layout_check (it lists the checks it wants in its report) |
| **9** folds | `assets/js/deep.js`, style.css §5c, and inside these cards only (current titles): **04** The Jacobian…; Second-order information…; Reading the Hessian…; Convex sets…; Lagrange multipliers…; Inequality constraints: KKT… (audit §4; the ML-applications table stays visible) · **31** Concrete 2-layer gradient computation (fold, or merge with the runner it duplicates) · **37** The Seq2Seq bottleneck; The solution: attention mechanism (Bahdanau); Key papers (the √dₖ table stays visible) · candidates from the wave 3 scan, fold only where the result is stated visibly and the steps are optional: **01** Rank and invertibility · **11** Where that formula comes from · **14** The dual · **15** Where the assumption comes from · **21** It is gradient descent, but the parameter is the function · **22** The split score is not a heuristic; Second order, and why it buys a closed form · **30** Why average cross-entropy beats…; The deeper reason: MSE… · **32** Deriving the variance, then He's factor of 2 · **49** GCN — the two −½ exponents · **55** The impossibility theorem. Split: one sub-agent per file or pair of files | everything outside those cards; app.js (search changes go in its report) |
| **10** home | `topics/00-home.html`, `assets/js/app.js` (home code, breadcrumb, end-of-topic Home link on phones; keep the groundwork wiring), style.css §7, §7b and the home rules in §9, `index.html` (top-bar breadcrumb markup if needed), `tools/smoke.mjs`, `tools/layout_check.mjs` | topics.js (paths and reading times are the lead's: rescaling times is the owner's call, not done silently), topic files 01–64 |
| **Lead** | topics.js, README, CLAUDE.md, STATUS, docs/, the other tools, figure modules; the checks chunks 8 / 9 ask for in smoke / layout_check after the merge | |

---

## Decisions for the owner (defaults in bold; the chunks follow the default unless told otherwise)

1. **Group names** as in the table above.
2. **Home navigation:** **keep the logo + `h`, breadcrumb becomes "ML Atlas › Group" with both
   parts as links, and a Home link in the end-of-topic block on phones**; or bring the top-bar
   Home button back.
3. **Home tabs:** **Paths · Map · All topics · Progress**, Paths first.
4. **Reading paths:** the five drafted above.
5. **Splits:** 48 → A/B + Causal, 10 → Calibration + Explainability, new deep-net normalisation &
   regularisation topic: **yes to all three**.
6. **46 / 47 stay two topics** (merged they would be ~75k).
7. **Algorithm Maps stay their own group** rather than folding into Reference.
