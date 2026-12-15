# ML Atlas content audit: overlaps, errors, placement (2026-12-15)

Five read-only agents each read one cluster of topics in full and listed every concept taught in
more than one place. This file is the working list for the v2 dedupe chunks in
[PLAN-v2.md](PLAN-v2.md). Topic numbers are the **pre-v2** numbers (before the regroup in chunk 2); PLAN-v2 → *Old → new numbers* maps them.

**Actions.** MERGE: move the content to the canonical home and delete the other copy.
TRIM+LINK: cut the other copy to one or two sentences plus a link. KEEP: a different angle that
stays, with a cross-link. Sizes: S < 2k characters of text, M 2–6k, L > 6k.

**Rules for whoever applies this:** the canonical home's version must end up at least as good as
the best copy (take the better numbers, figure or wording from the copy being cut). Never delete
a figure, runner or table without moving it or listing it as a deliberate removal (CLAUDE.md:
`tools/assets.py`). Where two copies use different numbers for the same example, keep one set.

---

## 1. Errors and contradictions (fix first: chunk 1)

| # | Where | Problem | Fix |
|---|---|---|---|
| E1 | 39 "Agent memory types" vs 42 "Four types of agent memory" | Contradict: 39 puts semantic memory in SQL/graph DBs and procedural memory in tool definitions; 42 says semantic = RAG knowledge base, procedural = fine-tuned weights / few-shot examples | Reconcile in 42 (the CoALA-style definitions), delete from 39 |
| E2 | 38 "Fine-Tuning BERT" table | Recommends cosine of [CLS] embeddings for semantic similarity, against 37's and 38's own warnings | Replace with mean pooling / a sentence-embedding model |
| E3 | 34 LSTM card | Says the LSTM "fixes vanishing gradients"; 33 says outright it does not | Match 33 (it eases, does not solve) |
| E4 | 03 vs 48 | CUPED variance reduction: 30–50% in 03, 30–80% in 48 | One sourced range |
| E5 | 09 vs 45 | KS bands disagree (09: < 20 weak, 30–50 normal; 45: > 20 acceptable, > 40 good) | One set of bands, say whose convention |
| E6 | 54 vs 45/51 | 54 says retrain when PSI > 0.1; 45 and 51 say 0.10–0.25 = investigate | Match 45 |
| E7 | 53 "PyTorch essential patterns" | `nn.Sigmoid` + `BCELoss`, which 28 and 55 call out as the unstable pattern | Section is deleted in the dedupe (→ 55); fix now regardless |
| E8 | 51 code | Alerts on `p < alpha`, contradicting its own "alert on effect size" advice | Alert on effect size / PSI band |
| E9 | 51 page title | "Deployment & Monitoring (MLOps)" vs topics.js "MLOps & Deployment" | One title |
| E10 | 44 blurb | Promises ARIMA and Prophet; there is no ARIMA section | Fix the blurb (or add a short ARIMA card) |
| E11 | 18 code | Early-stops on the test set, then reports that score (contradicts 17's three-split rule); its "PR-AUC" line prints `roc_auc_score` | Validation split for early stopping; `average_precision_score` |
| E12 | 24 code | Grid-searches the forest's `n_estimators` and `max_depth`, which its own table says not to tune | Tune `max_features` / `min_samples_leaf` |
| E13 | 10 code | Fits the calibrator on training data (`cv='prefit'` on Xtr), which its mistakes list warns against | Fit on a held-out calibration split |
| E14 | 16 | Gives d/3 for regression, never says sklearn's regressor default is 1.0 (57 does) | Add the sentence |
| E15 | 18 | "A split that does not pay γ is never made": true for `hist` (default), not `exact` (grows, then a separate prune pass) | Say which method |
| E16 | topics.js | 02's prereq is `linalg` (nothing needs it); 25's are `dtree, rf` (needs boosting) | `[]`; `['rf','boosting']` |

---

## 2. Maths, statistics, evaluation (01–10, 22 metrics, 48 A/B, 54)

| # | Concept | Copies | Canonical home → action | Size |
|---|---|---|---|---|
| M1 | ROC-AUC flatters rare positives | 08 "Threshold-free" (10k/100), 09 "Why AUC flatters…" (100k/100), 22 "Why ROC-AUC flatters you" (1M/1k), 52 fraud worked example, + interview cards and mistakes of all | **09** (worked example + explorer). 08 keeps its ROC-vs-PR table, drops the example. 22 → 2 sentences + "PR-AUC baseline = prevalence". 52 keeps only the tiered decline / step-up / allow response | M |
| M2 | Ranking ≠ calibration (AUC unchanged by monotone rescaling) | 08 mistakes + interview, 09, 10 "Calibration: is the number honest" | **10**. 09 keeps one sentence; 08 → link | S |
| M3 | Resampling / class weights break calibration | 10, 11, 16, 17, 18, 22, 28, 45, 54 (~7–9 times) | **22** owns the mechanism (it shifts the base rate), **10** the fix (recalibrate). Everywhere else one line + link | M |
| M4 | Expected loss = P × exposure, so calibration matters | 02, 08, 10 (0.05 vs 0.12), 45 (3% vs 6%) | **45** (PD × LGD × EAD table). 10 → one sentence + link | S |
| M5 | Focal loss | 22 (0.9→1%, 0.5→25%, 0.1→81%), 28 (same 1%, RetinaNet), 54 | **22**. 28 keeps formula, code and the RetinaNet bullet; 54 trimmed | S |
| M6 | Multi-class averaging | 08 mistakes, 09 "Multi-class…" | **09** | S |
| M7 | Metric blind-spot tables | 08 "what each number is blind to", 22 "Metrics, and what each is blind to" | **08** (move MCC there). 22 keeps imbalance-specific verdicts | S |
| M8 | Threshold ≠ 0.5; fixed review capacity | 08, 09, 22 "The threshold is derivable" | **22**. 08 and 09 one-liners | S |
| M9 | Stratified CV / SMOTE before the split | 07 splitter table, 22, 54 checklist | **07** owns splitters, **22** the SMOTE leak | S |
| M10 | p-value definition | 02, 03 "stated correctly once", 48 "Key concepts" | **03**. 48's key-concepts block → link | S |
| M11 | Power, peeking, multiple testing, CUPED | 03 (concepts, mistakes, at scale), 48 (quantified) | **A/B topic** (split from 48, see §7) owns the quantified material; 03 keeps definitions and links forward. Fix E4 | M |
| M12 | Welch t | 03, 48 | **03** | S |
| M13 | Student's t, CLT, Wilson, 1.96 at n = 5 | 02 full section, 03 repeats cut-offs; 03's CLT card is only a figure | **03**: move 02's t section, CLT and "classic misuses" into 03 around the CLT figure. 02 keeps a t row in its distributions table | M |
| M14 | Bias-variance diagnosis | 06, 25 diagnostic paragraph, 54 cheatsheets | **06**. 25 keeps its ensemble-type → error-term mapping. 54 keeps tables, prose → links; fix its "Train high" label and "Always the best fix" cell | S |
| M15 | Why L1 zeroes | 01 norms, 11, 23, 54 | **23**. 01 one sentence; 11 two sentences; 54 cut | M |
| M16 | Chain rule / training practice in 04 | 04 zero_grad, LR, gradient-norm logging, clipping, 0.25¹⁰ | 04 keeps pure maths (chain rule, Jacobian, VJP vs forward mode). Training practice → **29**. 0.25¹⁰ → **27** | M |
| M17 | KKT ↔ SVM; ridge λI; ρσ² across 02/16/25 | | KEEP, cross-link | – |
| M18 | Explainability | 10 SHAP/LIME/importance, 49 methods table | **Explainability topic** (split from 10, §7). 49 keeps explainability ≠ fairness, recourse, IG | S |

Also: **08/09 rescope** rather than merge. 08 = choosing a metric (regression, ranking, metric →
decision). 09 = all classification threshold mechanics (matrix, ROC/PR, KS, multi-class).

---

## 3. Classical ML, trees, ensembles, tuning (11–25, 54, 56–57)

| # | Concept | Copies | Canonical home → action | Size |
|---|---|---|---|---|
| C1 | XGBoost / LightGBM / CatBoost | 17's three library cards; 18 level-wise bullet, missing values, LightGBM mistake | **MERGE** into 18, renamed "XGBoost, LightGBM & CatBoost"; one-line pointer in 17 | M |
| C2 | Bagging vs boosting | 16 "Which knobs" + 2 interview items, 17 intro + "Against Random Forest" table + mistake + interview, 25 table, 06 fixes | **25** table. TRIM+LINK 16, 17. Keep 17's label-noise callout and 16's "deep trees are correct here" | M |
| C3 | Why GBMs own tabular data | 17, 18 "Where it runs", 54 intro + interview | "Why" in **54**, use cases in **17**. Trim 18 to its displacement bullet | M |
| C4 | Monotone constraints | 17, 18, 45, 54 | **18** | S |
| C5 | Feature importance | 10 "three kinds", 16 "three options" (same warnings), 15 high-cardinality mechanism | 15 owns the mechanism; **Explainability topic** the comparison. MERGE 16's correlated-feature callout there; TRIM+LINK 16 | M |
| C6 | Standardise before you regularise; C = 1/λ | 3× in 11, 2× in 23, 21, 14 derivation | Cut repeats in 11 and 23; keep 14's derivation, link from 11 | S |
| C7 | κ(XᵀX) = κ(X)² | 11, 20 (near verbatim), 01 | **01** | S |
| C8 | Early stopping | 17 "the trap", 23 (≈ L2), 24, 54 | KEEP 17 and 23 (different angles), cross-link | S |
| C9 | Tuning tables | 16 knobs, 17 order, 24 "What to tune" | Detail stays in 16/17; **24** becomes a cross-model index with links | S |
| C10 | Best-of-n optimism | 07 nested CV, 24 "number you report", 17 callout | **07** defines, **24** has the numbers | S |
| C11 | Fitting steps before the split (leak) | 07, 21 feature-selection demo, 53 0.892-AUC run, 22 SMOTE, one-liners in 12/17/20/24, 54 | **07**: move 53's measured run there. TRIM+LINK 21's demo | M |
| C12 | "A depth-2 tree is a leak detector" | 15, 21, 11 | **21** | S |
| C13 | Target-encoding leak | 21, 17 CatBoost card, 07, 15 | **21** | S |
| C14 | Trees can't extrapolate | 15 "Piecewise constant", mistakes in 16/17/18, 21, 54 | **15**. Keep 54's eight-model demo; cut its "Two rows carry warnings" paragraph | S |
| C15 | ANN search | 12 "Where KNN actually runs" + mistake + interview, 41 | **41**. 12 → ~3 sentences as a bridge | M |
| C16 | Neural-net half of 23 (dropout, AdamW vs L2, label smoothing) | 23 vs 28, 29, 30 | Moves to the new **deep-net regularisation topic** (§7) | L |
| C17 | Unscaled income (12, 20, 21); 15 vs 57 Gini; 18 vs 56 gain; 25 vs 57 soft vote; ρσ² 16/25/57 | | KEEP (different angles) | – |

---

## 4. Neural networks and deep learning (26–36, 04, 55)

| # | Concept | Copies | Canonical home → action | Size |
|---|---|---|---|---|
| D1 | RNN / LSTM re-taught in 34 | 34 "Vanilla RNN", "LSTM" vs 33 | **33**. 34 → two sentences + link (fixes E3) | M |
| D2 | Transformer vs RNN | 33 "Why transformers won", 34 head-to-head, 35 "Why Transformers Beat RNNs" | **33** (FLOPs vs parallelism, inference cost). Delete 34's and 35's tables | M |
| D3 | Transformer block | 34 "encoder block — complete forward pass", 35 "The block, and where its parameters go" | **35** | M |
| D4 | Positional encoding | 34, 35 "from sinusoids to rotation" | **35**; 34 one sentence | S |
| D5 | Variants (encoder / decoder / enc-dec) | 34 "Three transformer variants", 35 "Transformer Variants", 38 attention masks | **35**: merge 34's pretraining-task column in; 38 links | S |
| D6 | Modern block changes (RoPE, GQA, RMSNorm, SwiGLU, Flash) | 34 "Modern improvements", 35 "What changed since 2017", 39 "Architecture of a modern LLM", 27 SwiGLU | **35**. Cut 34; 39 → pointer; 27's SwiGLU paragraph stays (activation angle) | M |
| D7 | KV cache, GQA, FlashAttention | 35 mechanism + 7B arithmetic, 51 70B budget + vLLM, 34 mistakes/interview/company bullets, 39 table | **35** owns the mechanism, **51** serving (KEEP both, cross-link). Remove from 34 (move LLaMA-3 GQA and Mistral SWA bullets to 35). Drop 39's table; 51's GQA paragraph → one line | M |
| D8 | Chain rule | 04 "is backpropagation", 29 "as a data structure" | **04** maths, **29** backprop-as-reuse. Trim 04's "depth is dangerous" paragraph | S |
| D9 | Sigmoid 0.25¹⁰ | 04, 27 "Why sigmoid lost" | **27** | S |
| D10 | Vanishing gradients | 29 canonical; 27, 31, 32, 33 angles | KEEP the angles, link to 29. Cut 29's residual bullet (restates 32) | S |
| D11 | LR, batch size, schedules, warmup | 29 two thin tables + mistake, 30 "Learning Rate Scheduling", 04 bullets | **30**: one "step size and batch size" card. Cut 04 bullets | M |
| D12 | Normalisation | 29 "Normalisation, and a correction…", 31, 32 mistakes, 23 dropout × BN, 34, 35 | **Deep-net regularisation & normalisation topic** (§7); everything else links | L |
| D13 | Training loop and PyTorch silent bugs | 29 loop (non-runnable hybrid), 55 core patterns + four silent bugs (repeated 4× inside 55), 53 PyTorch section (E7), zero_grad / eval reminders in 04, 23, 29, 32 | **29** conceptual loop, **55** runnable code and the bugs. Cut 53's section → 55. Collapse 55's Gotchas + Mistakes into its Worked section | M |
| D14 | Loss scaling, Adam as diagonal curvature | 04 twice + 29 | Cut 04's copies | S |
| D15 | Manual 2-layer backprop code | 26 "In code", 29 "▶ Run it: manual backprop" | **29**. 26 code → forward pass, parameter count, linear-collapse check | S |
| D16 | Loss-curve reading, "overfit ten samples" | 26 canonical; 29 mistakes; 28 + 29 word-for-word bullet | **26**; cut the copies | S |
| D17 | Output activation by task; pass logits | 26, 27, 28, 54; double-softmax in 27, 28, 55 | **27** activation → loss table; **28** logits; 55 keeps the float32 arithmetic | S |
| D18 | Focal loss | see M5 | **22** | S |
| D19 | Label smoothing (23, 28); AdamW (23, 30 ×3); forget-gate bias (31 ×2, 33 ×4); clipping (29, 30) | | Cross-link; AdamW → regularisation topic; forget gate → 33; clipping → 29 | S |
| D20 | Inside 31 | Derivation then Xavier and He cards restating it | MERGE the cards into the derivation | S |

**33 / 34 / 35 split.** Keep three topics. 34 becomes **"Attention"** (seq2seq bottleneck,
Bahdanau, scaled dot-product and Q/K/V, √dₖ, self / cross / masked, multi-head, why drop
recurrence in two sentences, heatmap, code, two papers). 35 keeps block and parameters, position,
the merged variants table, the quadratic and Flash, KV cache / GQA / prefill-decode, what changed
since 2017, built and served. 33 unchanged, canonical for Transformer vs RNN. 34's family tree:
keep 1986–2017 rows only, or cut.

**Fold candidates** (chunk 9): 29's "Concrete 2-layer gradient computation" (or merge with the
runner, which duplicates it); 34's seq2seq and Bahdanau equation blocks, family tree and papers
table (√dₖ table stays visible); 04's worked softmax Jacobian, VJP vs forward mode, Hessian
eigenvalue table and worked example, convex-set table / Jensen / operations table / "no network is
convex", Lagrange and KKT worked examples and the dual derivation (ML-applications table stays
visible). Note 29 is 65k of HTML but ~18k of text: moving sections out (D11, D12) is what shortens it.

---

## 5. NLP and the LLM era (37–43, 35, 36, 51 serving, 52 retrieval)

| # | Concept | Copies | Canonical home → action | Size |
|---|---|---|---|---|
| L1 | ReAct | 39 section + loop figure, 42 "ReAct: the core agentic pattern" | **42**; 39 keeps its prompting-table row + link | S |
| L2 | Multi-agent patterns | 39, 42 "Multi-agent orchestration" | **42**: merge 39's critic–generator pattern in | S |
| L3 | Agent memory | 39, 42 (contradict, E1) | **42** | S |
| L4 | RAG pipeline | 39 "RAG pipeline design", 40 "The RAG pipeline", 41 "Embedding pipeline design" | **40**. Delete from 39; 41 keeps metadata storage, index choice, filters | M |
| L5 | Chunking | 40 two cards ("costed out", "most underrated"), 41 "Chunk & store", 37 mistake | **40**: merge its two cards into one; 41 and 37 link | S |
| L6 | Hybrid search / RRF | 40 twice (formula box + "Fusing two rankings"), 52 "Retrieval layer details", 39 row | **40**: one RRF block; move 52's "errors are uncorrelated" framing in. 52 one bullet + "retrieval recall caps the system" | M |
| L7 | Bi-encoder vs cross-encoder | 37, 38 mistake, 40 "Reranking", 52 two-tower | Concept **38**, reranking **40**, KEEP 52's precomputability paragraph | S |
| L8 | [CLS] as a sentence embedding | 37 "Sentence embeddings: why [CLS] disappoints", 38 (E2) | MOVE 37's section into **38** (38 explains NSP and [CLS]; 37 currently relies on BERT before the reader meets it) | S |
| L9 | Embedding storage, Matryoshka | 37 paragraph, 41 "Memory, in absolute terms", "Vector compression" | **41** | S |
| L10 | "Same model, L2-normalise" | 37, 40 (checklist + mistakes), 41 (tip, pipeline, mistakes) | **41** | S |
| L11 | ANN search | 12, 41, 52 | **41** (see C15) | S |
| L12 | "Fine-tune for behaviour, RAG for facts" | 36 ×2, 39 ×2, 40 ×3 | **40** "RAG vs fine-tuning decision" | S |
| L13 | 512 characters ≠ 512 tokens; 512-position wall | 37, 38, 35 mistake | Characters → **37**, positional wall → **38**; drop 35's | S |
| L14 | Context-window management | 39 table, 42 callout, 40 lost-in-the-middle, 35 mistake | Hybrid / multi-hop → 40; agent sliding window → 42; 39 keeps truncation, map-reduce, lost in the middle | S |
| L15 | RAGAS | 39 benchmark row, 40 section | **40** | S |
| L16 | Contrastive / in-batch negatives | 43 CLIP batch, 52 two-tower logQ, 28 InfoNCE | KEEP all three, cross-link | S |
| L17 | Inside 39 / 41 | 39: two Chinchilla cards; DPO paragraph repeats the DPO card. 41: "What approximate buys" restated in interview | MERGE / cut | S |

**39 after the moves** — rename "LLMs: Scaling, Alignment & Use": intro (pretrain → SFT →
alignment); scaling (one Chinchilla card + SLMs); alignment (RLHF, KL, DPO, ORPO, table,
Constitutional AI); decoding (temperature, top-p, determinism, promoted from mistakes and code);
prompt patterns; long context in practice; hallucination; evaluating LLMs; where next (links);
mistakes / companies / interview / code.

**Order:** merge the two groups; swap RAG and Vector DBs (40 lists 41 as a prerequisite but comes
first): Tokenization → BERT → LLMs → Vector DBs → RAG → Agents → Multimodal.

---

## 6. Domains, production, reference (44–55, 05)

| # | Concept | Copies | Canonical home → action | Size |
|---|---|---|---|---|
| P1 | Bipartite special case, MF formula (word for word), Hopcroft-Karp table | 46 "The bipartite special case", 47 | **47**; 46 → 2-line pointer | M |
| P2 | LightGCN / PinSage | 46, 47 (verbatim PinSage bullet) | 46 keeps the architecture; 47 keeps MF → propagation, NGCF, projection warning | S |
| P3 | Cold start | 47, 52 case study 3 | **47** | S |
| P4 | Fraud base-rate example | 52 worked + "Class imbalance strategy", 22, 09, 08 | see M1; 52 keeps the tiered response | M |
| P5 | Calibration / expected loss in credit | 10, 45, 22, 54 | see M3, M4 | M |
| P6 | Explainability | 49, 10 | see M18 | M |
| P7 | Proxies, KS, monotone | 49 ↔ 45; 45 ↔ 09; 45 ↔ 18 | KEEP, cross-link | S |
| P8 | PSI and drift | 45 (formula, bands, repeated 4×), 51 drift taxonomy + worked alarm, 50, 54 | **45** PSI formula and bands; **51** taxonomy and "label delay makes performance a lagging indicator". Fix E6 | M |
| P9 | Leakage / point-in-time | 21, 44, 45, 50 "Point-in-time correct joins", 51 feature store | **21** concept, **50** mechanism; 44, 45 KEEP domain forms; 51 trims to "when a feature store is worth it" | M |
| P10 | Training–serving skew example (Spark NULL vs Python 0.0) | 50, 51 interviews, 52 code comment | **50** | S |
| P11 | Stream only what freshness requires | 50, 52 | **50** | S |
| P12 | Data stack vs MLOps stack tables | 50, 51 | One table in **51** | S |
| P13 | Capacity maths (≈ 457 replicas) | 51, 52 ×3 | **52** | S |
| P14 | Tail at scale | 51, 52 | **51** | S |
| P15 | Retrieval layer | 52 vs 40/41 | see L6 | S |
| P16 | A/B basics, and 48 repeating itself (pitfalls, tip box, collider) | 48, 03 | see M10, M11; cut 48's internal repeats | S |
| P17 | 0.892-AUC leak on noise | 53, 07, 21 | **07** (see C11) | M |
| P18 | 53 PyTorch section | 53, 55, 29 | Delete → 55 (see D13) | S |
| P19 | Four silent bugs | 55, 29, 28 | 55 keeps a four-row gotcha list; numbers into 29 / 28 | M |
| P20 | 54 re-teaches its sources | loss → 28, bias-variance → 06, regularisation → 23, checklist → 21/22 | Keep tables, cut prose, link each row. "Eight models, one problem" stays (unique, best on the page) | M |
| P21 | 05 paradigms | self-supervised / RL / ranking overlap 38, 39, 43, 52, 08 | KEEP at overview level, add links | S |

**46 / 47:** keep two. 47 → "Bipartite Graphs & Recommendation", sole home of matrix
factorisation, collaborative filtering and cold start; 46 pure GNN.

**Within-topic repetition** is everywhere: most topics restate their worked numbers three or four
times (body, Mistakes, In an interview, figure caption). Worst: 45 (PSI), 50 (point in time), 52
(fraud, capacity), 55 (silent bugs), 48. The page frame (chunk 8) replaces the restating with
"Check yourself" questions.

---

## 7. Splits and new topics

| New / changed topic | Made from |
|---|---|
| **A/B Testing & Experimentation** (new id `abtest`) | 48's A/B half: power, peeking, multiple testing, SRM, CUPED, variance reduction, SUTVA, + 03's concept links |
| **Causal Inference & Uplift** (id `causal`, renamed) | the rest of 48: potential outcomes, DiD / IV / RDD, colliders, uplift, Qini, DoWhy |
| **Calibration** (id `calibration`, renamed) | 10's calibration half |
| **Explainability** (new id `explain`) | 10's SHAP / LIME / importance + 16's importance section + 49's method rows |
| **Regularization** (id `reg`, classical) | 23's L1 / L2 / elastic net / prior / early stopping |
| **Training Deep Nets: Normalisation & Regularisation** (new id `nnreg`) | 23's neural half (dropout, AdamW vs L2, label smoothing), 29's normalisation section, 31's "matters less than it used to" |
| **XGBoost, LightGBM & CatBoost** (id `xgb`, renamed) | 18 + 17's library cards |
| **Attention** (id `attention`, renamed) | 34 minus RNN / transformer material |
| **LLMs: Scaling, Alignment & Use** (id `llm`, renamed) | 39 minus RAG / agent / serving material |
| **Bipartite Graphs & Recommendation** (id `bipartite`, renamed) | 47 + 46's bipartite section |
