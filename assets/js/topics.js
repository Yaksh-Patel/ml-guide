/* ==========================================================
   topics.js — SINGLE SOURCE OF TRUTH for the guide's contents.

   Add a topic here and it appears everywhere: sidebar, home grid,
   learning-path map, search index, prev/next order, progress
   total, breadcrumbs. Nothing else needs editing.

   Order in this file IS the reading order and the numbering.
   After moving or inserting an entry, run
   `python3 tools/renumber.py --apply`: it sets `num` from the
   position and renames the file to match. Ids never change.

   Group `icon` is a <symbol> id in the sprite at the top of
   index.html (1.5px line icons, 24px viewBox). Add the symbol
   with the group.

   id       stable slug; the URL hash, and the topic file's root
            section must be  id="sec-<id>"
   num      display number
   title    full title (breadcrumb, map tooltip, home card)
   blurb    one line shown on the home card
   short    shorter label for the sidebar
   file     path to the topic HTML fragment
   time     read time in minutes: words ÷ 216 wpm, set by
            `python3 tools/reading_times.py --apply` (re-run after edits)
   prereqs  topic ids worth reading first
   ========================================================== */

export const GROUPS = [
  {
    id: 'math', icon: 'i-g-math', label: 'Maths & Statistics',
    topics: [
      { id: 'linalg', num: '01', title: 'Linear Algebra', blurb: 'Vectors, matrices, eigenvalues, SVD', short: 'Linear Algebra',
        file: 'topics/01-linear-algebra.html', time: 20, prereqs: [] },
      { id: 'prob', num: '02', title: 'Probability Theory', blurb: 'Bayes, distributions, expectation', short: 'Probability Theory',
        file: 'topics/02-probability.html', time: 10, prereqs: [] },
      { id: 'stats', num: '03', title: 'Statistics & Inference', blurb: 'CLT, Student\'s t, p-values, CI, tests', short: 'Statistics & Inference',
        file: 'topics/03-statistics.html', time: 15, prereqs: ['prob'] },
      { id: 'calc', num: '04', title: 'Calculus & Optimization', blurb: 'Gradients, chain rule, convexity', short: 'Calculus & Optimization',
        file: 'topics/04-calculus.html', time: 22, prereqs: ['linalg'] },
    ],
  },
  {
    id: 'eval', icon: 'i-g-eval', label: 'Evaluation & Experimentation',
    topics: [
      { id: 'mlconcepts', num: '05', title: 'ML Paradigms', blurb: 'Supervised, unsupervised, semi-, RL', short: 'ML Paradigms',
        file: 'topics/05-ml-paradigms.html', time: 9, prereqs: ['stats'] },
      { id: 'biasvar', num: '06', title: 'Bias-Variance Tradeoff', blurb: 'Overfitting, underfitting tradeoff', short: 'Bias-Variance Tradeoff',
        file: 'topics/06-bias-variance.html', time: 10, prereqs: ['mlconcepts'] },
      { id: 'crossval', num: '07', title: 'Cross-Validation', blurb: 'k-fold, stratified, time-series split', short: 'Cross-Validation',
        file: 'topics/07-cross-validation.html', time: 12, prereqs: ['biasvar'] },
      { id: 'metrics', num: '08', title: 'Evaluation Metrics', blurb: 'Choosing a metric: regression, classification, ranking', short: 'Evaluation Metrics',
        file: 'topics/08-eval-metrics.html', time: 10, prereqs: ['mlconcepts'] },
      { id: 'confusion', num: '09', title: 'Confusion Matrix & ROC', blurb: 'Thresholds, ROC vs PR, KS, multi-class', short: 'Confusion Matrix & ROC',
        file: 'topics/09-confusion-roc.html', time: 9, prereqs: ['metrics'] },
      { id: 'calibration', num: '10', title: 'Calibration', blurb: 'Reliability diagrams, Brier score, Platt, isotonic', short: 'Calibration',
        file: 'topics/10-calibration.html', time: 10, prereqs: ['confusion'] },
      { id: 'abtest', num: '11', title: 'A/B Testing & Experimentation', blurb: 'Power, peeking, SRM, CUPED, multiple testing', short: 'A/B Testing & Experimentation',
        file: 'topics/11-ab-testing.html', time: 17, prereqs: ['stats'] },
    ],
  },
  {
    id: 'classical', icon: 'i-g-classical', label: 'Classical Models',
    topics: [
      { id: 'linlog', num: '12', title: 'Linear & Logistic Regression', blurb: 'OLS, sigmoid, assumptions', short: 'Linear & Logistic Regression',
        file: 'topics/12-linear-logistic.html', time: 13, prereqs: ['calc', 'stats'] },
      { id: 'reg', num: '13', title: 'Regularization', blurb: 'L1, L2, elastic net, early stopping', short: 'Regularization',
        file: 'topics/13-regularization.html', time: 10, prereqs: ['linlog', 'calc'] },
      { id: 'svm', num: '14', title: 'Support Vector Machines', blurb: 'Margin, kernel trick, soft margin', short: 'Support Vector Machines',
        file: 'topics/14-svm.html', time: 15, prereqs: ['calc', 'linlog'] },
      { id: 'naivebayes', num: '15', title: 'Naive Bayes', blurb: 'Conditional independence, Laplace', short: 'Naive Bayes',
        file: 'topics/15-naive-bayes.html', time: 13, prereqs: ['prob'] },
      { id: 'knn', num: '16', title: 'k-Nearest Neighbors', blurb: 'Lazy learning, distance metrics', short: 'k-Nearest Neighbors',
        file: 'topics/16-knn.html', time: 12, prereqs: ['mlconcepts'] },
      { id: 'dimred', num: '17', title: 'Dimensionality Reduction', blurb: 'PCA, t-SNE, UMAP', short: 'Dimensionality Reduction',
        file: 'topics/17-dimensionality-reduction.html', time: 13, prereqs: ['linalg', 'prob'] },
      { id: 'clustering', num: '18', title: 'Clustering', blurb: 'K-Means, DBSCAN, hierarchical', short: 'Clustering',
        file: 'topics/18-clustering.html', time: 14, prereqs: ['linalg', 'metrics'] },
    ],
  },
  {
    id: 'trees', icon: 'i-g-trees', label: 'Trees & Ensembles',
    topics: [
      { id: 'dtree', num: '19', title: 'Decision Trees', blurb: 'Gini, entropy, pruning', short: 'Decision Trees',
        file: 'topics/19-decision-trees.html', time: 14, prereqs: ['mlconcepts'] },
      { id: 'rf', num: '20', title: 'Random Forest', blurb: 'Bagging, OOB, random feature subsets', short: 'Random Forest',
        file: 'topics/20-random-forest.html', time: 11, prereqs: ['dtree'] },
      { id: 'boosting', num: '21', title: 'Gradient Boosting', blurb: 'Residual fitting, shrinkage, early stopping', short: 'Gradient Boosting',
        file: 'topics/21-gradient-boosting.html', time: 12, prereqs: ['dtree', 'calc'] },
      { id: 'xgb', num: '22', title: 'XGBoost, LightGBM & CatBoost', blurb: 'Second-order objective, split gain, the three libraries', short: 'XGBoost, LightGBM & CatBoost',
        file: 'topics/22-xgboost.html', time: 14, prereqs: ['boosting'] },
      { id: 'ensemble', num: '23', title: 'Ensemble Methods', blurb: 'Bagging, boosting, stacking, blending', short: 'Ensemble Methods',
        file: 'topics/23-ensemble-methods.html', time: 13, prereqs: ['rf', 'boosting'] },
    ],
  },
  {
    id: 'data', icon: 'i-g-data', label: 'Data, Tuning & Interpretation',
    topics: [
      { id: 'featureeng', num: '24', title: 'Feature Engineering', blurb: 'Encoding, scaling, interactions', short: 'Feature Engineering',
        file: 'topics/24-feature-engineering.html', time: 15, prereqs: ['mlconcepts'] },
      { id: 'imbalanced', num: '25', title: 'Imbalanced Datasets', blurb: 'SMOTE, class weights, threshold', short: 'Imbalanced Datasets',
        file: 'topics/25-imbalanced.html', time: 15, prereqs: ['metrics', 'featureeng'] },
      { id: 'hyperparam', num: '26', title: 'Hyperparameter Tuning', blurb: 'Grid, random, Bayesian, Optuna', short: 'Hyperparameter Tuning',
        file: 'topics/26-hyperparameter-tuning.html', time: 16, prereqs: ['biasvar', 'crossval'] },
      { id: 'explain', num: '27', title: 'Explainability', blurb: 'Feature importance, SHAP, LIME, partial dependence', short: 'Explainability',
        file: 'topics/27-explainability.html', time: 11, prereqs: ['linlog', 'rf', 'calibration'] },
    ],
  },
  {
    id: 'nn', icon: 'i-g-nn', label: 'Neural Network Foundations',
    topics: [
      { id: 'nn_basics', num: '28', title: 'Perceptron & MLP', blurb: 'Layers, forward pass, universal approx.', short: 'Perceptron & MLP',
        file: 'topics/28-mlp.html', time: 13, prereqs: ['calc', 'linalg'] },
      { id: 'activations', num: '29', title: 'Activation Functions', blurb: 'ReLU, sigmoid, GELU, softmax', short: 'Activation Functions',
        file: 'topics/29-activations.html', time: 13, prereqs: ['nn_basics'] },
      { id: 'loss', num: '30', title: 'Loss Functions', blurb: 'BCE, MSE, focal loss, KL divergence', short: 'Loss Functions',
        file: 'topics/30-loss-functions.html', time: 17, prereqs: ['nn_basics', 'prob'] },
      { id: 'backprop', num: '31', title: 'Backpropagation & Training Loop', blurb: 'Chain rule, GD steps, zero_grad, clip', short: 'Backpropagation & Training Loop',
        file: 'topics/31-backpropagation.html', time: 16, prereqs: ['nn_basics', 'calc'] },
      { id: 'weightinit', num: '32', title: 'Weight Initialization', blurb: 'Xavier, He, orthogonal init', short: 'Weight Initialization',
        file: 'topics/32-weight-init.html', time: 11, prereqs: ['nn_basics', 'calc'] },
      { id: 'optim', num: '33', title: 'Optimizers', blurb: 'SGD, Adam, AdamW, LR schedules, batch size', short: 'Optimizers',
        file: 'topics/33-optimizers.html', time: 15, prereqs: ['backprop'] },
      { id: 'nnreg', num: '34', title: 'Normalization & Regularization for Deep Nets', blurb: 'BatchNorm, LayerNorm, dropout, AdamW, label smoothing', short: 'Deep-Net Norm & Regularization',
        file: 'topics/34-deep-net-regularization.html', time: 18, prereqs: ['backprop', 'optim', 'weightinit', 'reg'] },
    ],
  },
  {
    id: 'dl', icon: 'i-g-dl', label: 'Deep Learning Architectures',
    topics: [
      { id: 'cnn', num: '35', title: 'CNNs', blurb: 'Convolution, pooling, ResNet, EfficientNet', short: 'CNNs',
        file: 'topics/35-cnns.html', time: 14, prereqs: ['nn_basics', 'backprop'] },
      { id: 'rnn', num: '36', title: 'RNNs & LSTMs', blurb: 'Sequence modelling, gates, BPTT', short: 'RNNs & LSTMs',
        file: 'topics/36-rnns-lstms.html', time: 14, prereqs: ['nn_basics', 'backprop'] },
      { id: 'attention', num: '37', title: 'Attention', blurb: 'Seq2seq, Q/K/V, scaled dot-product, multi-head', short: 'Attention',
        file: 'topics/37-attention.html', time: 12, prereqs: ['rnn', 'linalg'] },
      { id: 'transformers', num: '38', title: 'Transformers', blurb: 'Block, position, KV cache, what changed since 2017', short: 'Transformers',
        file: 'topics/38-transformers.html', time: 15, prereqs: ['attention'] },
      { id: 'transfer', num: '39', title: 'Transfer & Distillation', blurb: 'Fine-tuning, LoRA, teacher-student', short: 'Transfer & Distillation',
        file: 'topics/39-transfer-distillation.html', time: 14, prereqs: ['cnn', 'transformers'] },
    ],
  },
  {
    id: 'lm', icon: 'i-g-lm', label: 'Language Models & the LLM Era',
    topics: [
      { id: 'tokenization', num: '40', title: 'Tokenization & Embeddings', blurb: 'BPE, WordPiece, Word2Vec, FastText', short: 'Tokenization & Embeddings',
        file: 'topics/40-tokenization-embeddings.html', time: 11, prereqs: ['prob'] },
      { id: 'bert', num: '41', title: 'BERT & Encoder Models', blurb: 'MLM, NSP, [CLS] vs mean pooling, bi/cross-encoders', short: 'BERT & Encoder Models',
        file: 'topics/41-bert.html', time: 13, prereqs: ['transformers', 'tokenization'] },
      { id: 'llm', num: '42', title: 'LLMs: Scaling, Alignment & Use', blurb: 'Scaling laws, SLMs, RLHF, DPO, decoding, prompting', short: 'LLMs: Scaling, Alignment & Use',
        file: 'topics/42-llms.html', time: 19, prereqs: ['bert', 'optim'] },
      { id: 'vectordb', num: '43', title: 'Vector Databases', blurb: 'FAISS, HNSW, ANN search, quantization, filtered search', short: 'Vector Databases',
        file: 'topics/43-vector-databases.html', time: 17, prereqs: ['linalg', 'tokenization'] },
      { id: 'rag', num: '44', title: 'RAG & Retrieval', blurb: 'Chunking, hybrid search, reranking, RAGAS eval', short: 'RAG & Retrieval',
        file: 'topics/44-rag.html', time: 18, prereqs: ['llm', 'vectordb'] },
      { id: 'agents', num: '45', title: 'Agentic AI', blurb: 'ReAct, tool calling, multi-agent, memory, guardrails', short: 'Agentic AI',
        file: 'topics/45-agentic-ai.html', time: 18, prereqs: ['llm', 'rag'] },
      { id: 'multimodal', num: '46', title: 'Multimodal Models', blurb: 'CLIP, LLaVA, vision-language, image-text embeddings', short: 'Multimodal Models',
        file: 'topics/46-multimodal.html', time: 15, prereqs: ['cnn', 'bert'] },
    ],
  },
  {
    id: 'domains', icon: 'i-g-domains', label: 'Applied Domains',
    topics: [
      { id: 'timeseries', num: '47', title: 'Time Series Modeling', blurb: 'Baselines, leakage, stationarity, lag features', short: 'Time Series Modeling',
        file: 'topics/47-time-series.html', time: 12, prereqs: ['stats', 'rnn'] },
      { id: 'creditrisk', num: '48', title: 'Credit Risk & Scorecards', blurb: 'PD, LGD, scorecard, WOE/IV', short: 'Credit Risk & Scorecards',
        file: 'topics/48-credit-risk.html', time: 15, prereqs: ['linlog', 'xgb', 'metrics'] },
      { id: 'gnns', num: '49', title: 'Graph Neural Networks', blurb: 'Message passing, GraphSAGE, GCN, link prediction', short: 'Graph Neural Networks',
        file: 'topics/49-gnns.html', time: 25, prereqs: ['nn_basics', 'linalg'] },
      { id: 'bipartite', num: '50', title: 'Bipartite Graphs & Recommendation', blurb: 'Matrix factorization, collaborative filtering, cold start, matching', short: 'Bipartite Graphs & Recommendation',
        file: 'topics/50-bipartite-graphs.html', time: 20, prereqs: ['linalg'] },
      { id: 'causal', num: '51', title: 'Causal Inference & Uplift', blurb: 'Potential outcomes, DiD, IV, RDD, uplift, DoWhy', short: 'Causal Inference & Uplift',
        file: 'topics/51-causal-inference.html', time: 18, prereqs: ['abtest', 'prob'] },
    ],
  },
  {
    id: 'prod', icon: 'i-g-prod', label: 'Production & Governance',
    topics: [
      { id: 'pipelines', num: '52', title: 'Data Engineering for ML', blurb: 'dbt, Spark, feature pipelines, Delta Lake', short: 'Data Engineering for ML',
        file: 'topics/52-data-engineering.html', time: 23, prereqs: ['featureeng'] },
      { id: 'mlops', num: '53', title: 'MLOps & Deployment', blurb: 'CI/CD, drift, serving, feature stores, ML stack', short: 'MLOps & Deployment',
        file: 'topics/53-mlops.html', time: 24, prereqs: ['nn_basics', 'featureeng'] },
      { id: 'systemdesign', num: '54', title: 'ML System Design', blurb: 'Recsys, fraud, search, latency', short: 'ML System Design',
        file: 'topics/54-system-design.html', time: 18, prereqs: ['mlops', 'metrics'] },
      { id: 'responsibleai', num: '55', title: 'Responsible AI & Fairness', blurb: 'Bias metrics, demographic parity, model cards, governance', short: 'Responsible AI & Fairness',
        file: 'topics/55-responsible-ai.html', time: 24, prereqs: ['metrics', 'mlconcepts'] },
    ],
  },
  {
    id: 'ref', icon: 'i-g-ref', label: 'Reference',
    topics: [
      { id: 'compare', num: '56', title: 'Model Cheatsheet', blurb: 'Algorithm comparison, when to use what', short: 'Model Cheatsheet',
        file: 'topics/56-model-cheatsheet.html', time: 22, prereqs: [] },
      { id: 'frameworks', num: '57', title: 'TF, Keras & PyTorch', blurb: 'Framework comparison, training APIs', short: 'TF, Keras & PyTorch',
        file: 'topics/57-tf-keras-pytorch.html', time: 15, prereqs: ['backprop'] },
      { id: 'coding', num: '58', title: 'Python, SQL & DSA', blurb: 'Pandas, SQL joins, sliding windows', short: 'Python, SQL & DSA',
        file: 'topics/58-python-sql-dsa.html', time: 12, prereqs: [] },
    ],
  },
  {
    id: 'maps', icon: 'i-g-maps', label: 'Algorithm Maps',
    topics: [
      { id: 'kmeansflow', num: '59', title: 'k-Means, Step by Step', blurb: 'Flowchart: initialise, assign, update, converge, choose k', short: 'k-Means Map',
        file: 'topics/59-kmeans-flow.html', time: 7, prereqs: ['clustering'] },
      { id: 'rfflow', num: '60', title: 'Random Forest, Step by Step', blurb: 'Flowchart: bootstrap, random features, greedy splits, the vote', short: 'Random Forest Map',
        file: 'topics/60-random-forest-flow.html', time: 7, prereqs: ['rf'] },
      { id: 'xgbflow', num: '61', title: 'XGBoost, Step by Step', blurb: 'Flowchart: gradients, split gain, leaf weights, the boosting loop', short: 'XGBoost Map',
        file: 'topics/61-xgboost-flow.html', time: 6, prereqs: ['xgb'] },
      { id: 'nnflow', num: '62', title: 'Training a Neural Net, Step by Step', blurb: 'Flowchart: forward pass, loss, backprop, optimizer step, the epoch loop', short: 'Training Loop Map',
        file: 'topics/62-nn-training-flow.html', time: 6, prereqs: ['backprop', 'optim'] },
      { id: 'transformerflow', num: '63', title: 'Transformer Forward Pass, Step by Step', blurb: 'Flowchart: tokens, embeddings, N blocks, logits, sampling', short: 'Transformer Map',
        file: 'topics/63-transformer-flow.html', time: 9, prereqs: ['transformers'] },
      { id: 'ragflow', num: '64', title: 'RAG Pipeline, Step by Step', blurb: 'Flowchart: ingest, chunk, embed, index, retrieve, rerank, generate, evaluate', short: 'RAG Map',
        file: 'topics/64-rag-flow.html', time: 9, prereqs: ['rag'] },
    ],
  },
];

/* ---- Reading paths (home page Paths tab, PLAN-v2 *Home page*) ----
   Ordered lists of topic ids only: titles, numbers, times and read state come
   from GROUPS, so a path never goes stale. A topic may sit in several paths.
   Each Algorithm Map sits right after its topic in every path that has that
   topic (wave 4, decision 9). A reader can follow one path (paths.js): the
   Continue tile and the end-of-topic button then go along it.
   id       stable slug (the home tab may link to #home/paths/<id>; 'ml-guide-path' stores it)
   title    path name
   blurb    one line under the name                                      */
export const PATHS = [
  { id: 'interview', title: 'Interview sprint', blurb: 'The twenty topics interviews keep coming back to, in a sensible order, with their algorithm maps',
    topics: ['biasvar', 'crossval', 'metrics', 'confusion', 'linlog', 'reg', 'dtree', 'rf', 'rfflow', 'boosting', 'xgb', 'xgbflow',
             'imbalanced', 'featureeng', 'nn_basics', 'backprop', 'nnflow', 'attention', 'transformers', 'transformerflow',
             'llm', 'rag', 'ragflow', 'abtest', 'systemdesign'] },
  { id: 'classical', title: 'Classical ML, start to finish', blurb: 'Evaluation, the classical models, trees and ensembles, then data and interpretation',
    topics: ['mlconcepts', 'biasvar', 'crossval', 'metrics', 'confusion', 'calibration', 'abtest',
             'linlog', 'reg', 'svm', 'naivebayes', 'knn', 'dimred', 'clustering', 'kmeansflow',
             'dtree', 'rf', 'rfflow', 'boosting', 'xgb', 'xgbflow', 'ensemble',
             'featureeng', 'imbalanced', 'hyperparam', 'explain'] },
  { id: 'deep', title: 'Deep learning to LLMs', blurb: 'From one neuron to transformers, the language-model stack, then graphs and recommendation',
    topics: ['nn_basics', 'activations', 'loss', 'backprop', 'nnflow', 'weightinit', 'optim', 'nnreg',
             'cnn', 'rnn', 'attention', 'transformers', 'transformerflow', 'transfer',
             'tokenization', 'bert', 'llm', 'vectordb', 'rag', 'ragflow', 'agents', 'multimodal',
             'gnns', 'bipartite'] },
  { id: 'maths', title: 'Maths refresher', blurb: 'Vectors and matrices, gradients, probability and inference: the maths the rest leans on',
    topics: ['linalg', 'calc', 'prob', 'stats'] },
  { id: 'stats', title: 'Statistics & experimentation', blurb: 'Probability to inference, honest validation, then experiments and causal effects',
    topics: ['prob', 'stats', 'crossval', 'calibration', 'abtest', 'causal'] },
  { id: 'production', title: 'Production ML', blurb: 'Features, time series and pipelines, deployment and design, then explaining and governing the model',
    topics: ['featureeng', 'timeseries', 'pipelines', 'mlops', 'systemdesign', 'explain', 'responsibleai', 'creditrisk'] },
];

/* ---- Derived lookups: built once, never hand-maintained ---- */
export const TOPICS = GROUPS.flatMap(g =>
  g.topics.map(t => ({ ...t, group: g.id, groupLabel: g.label, groupIcon: g.icon }))
);

export const BY_ID = Object.fromEntries(TOPICS.map(t => [t.id, t]));
export const ORDER = TOPICS.map(t => t.id);
export const TOTAL = TOPICS.length;                       // every page, maps included (progress counts all)
export const N_MAPS = TOPICS.filter(t => t.group === 'maps').length;
export const N_TOPICS = TOTAL - N_MAPS;

// A path that names an unknown id is a bug: say so loudly in the console.
PATHS.forEach(p => p.topics.forEach(id => { if (!BY_ID[id]) console.error(`topics.js: path "${p.id}" lists unknown topic "${id}"`); }));

export const HOME = { id: 'home', file: 'topics/00-home.html', title: 'Home', short: 'Home' };
