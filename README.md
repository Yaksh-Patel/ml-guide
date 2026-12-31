<p align="center">
  <img src="assets/favicon.svg" width="64" height="64" alt="ML Atlas mark: three inputs meeting at a node.">
</p>

<h1 align="center">ML Atlas</h1>

<p align="center">
  A field guide to machine learning and data science.<br>
  58 topics and 6 algorithm maps, from maths and statistics to language models and production.
</p>

<p align="center">
  <a href="https://yaksh-patel.github.io/ml-guide/"><b>Open the site</b></a> ·
  <a href="docs/CONTRIBUTING.md">Add or edit a topic</a> ·
  <a href="#how-it-is-built">How it is built</a>
</p>

<p align="center">
  <a href="https://github.com/Yaksh-Patel/ml-guide/actions/workflows/validate.yml"><img src="https://github.com/Yaksh-Patel/ml-guide/actions/workflows/validate.yml/badge.svg?branch=main" alt="Status of the validate workflow, which checks every topic on each push."></a>
</p>

<p align="center">
  <a href="https://yaksh-patel.github.io/ml-guide/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/readme/home-dark.png">
      <source media="(prefers-color-scheme: light)" srcset=".github/readme/home-light.png">
      <img src=".github/readme/home-light.png" width="720" alt="The ML Atlas home page. The sidebar lists twelve groups of topics, each with its own icon and colour. The page offers a first topic, Linear Algebra, a progress tile and six reading paths.">
    </picture>
  </a>
</p>

ML Atlas covers maths and statistics, evaluation, classical models, trees, neural networks, deep learning,
language models, applied domains and production. Six **algorithm maps** are step-by-step flowcharts of k-means,
random forest, XGBoost, neural network training, the transformer and RAG. You can read in book order or follow one
of six reading paths. The pages you mark as read are remembered in your browser and never sent anywhere.

## What a topic looks like

Every topic opens with a 30-second summary, has at least one diagram and a worked code example, and ends with
check-yourself questions and related topics. The pictures show, in order:

1. a diagram in Bias-Variance Tradeoff
2. part of the XGBoost map
3. Python code run in the browser (26 topics have an editor like this)
4. search across every page

<p align="center">
  <a href="https://yaksh-patel.github.io/ml-guide/#biasvar"><picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/topic-dark.png">
    <source media="(prefers-color-scheme: light)" srcset=".github/readme/topic-light.png">
    <img src=".github/readme/topic-light.png" width="400" alt="A diagram in the Bias-Variance Tradeoff topic. As model complexity grows, bias falls and variance rises, and total error is lowest at a sweet spot in between.">
  </picture></a>
  <a href="https://yaksh-patel.github.io/ml-guide/#xgbflow"><picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/map-dark.png">
    <source media="(prefers-color-scheme: light)" srcset=".github/readme/map-light.png">
    <img src=".github/readme/map-light.png" width="400" alt="Part of the XGBoost map. A decision box asks whether the best gain is above 0 and the depth is below max_depth. No leads to making the node a leaf, yes to splitting it.">
  </picture></a>
  <a href="https://yaksh-patel.github.io/ml-guide/#linalg"><picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/runner-dark.png">
    <source media="(prefers-color-scheme: light)" srcset=".github/readme/runner-light.png">
    <img src=".github/readme/runner-light.png" width="400" alt="The code editor in the Linear Algebra topic after pressing Run. The NumPy code is above and its printed results, such as eigenvalues and rank, are below.">
  </picture></a>
  <a href="https://yaksh-patel.github.io/ml-guide/"><picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/search-dark.png">
    <source media="(prefers-color-scheme: light)" srcset=".github/readme/search-light.png">
    <img src=".github/readme/search-light.png" width="400" alt="Search open with the words early stopping. It shows 12 results, each naming the topic and the section, with the words highlighted.">
  </picture></a>
</p>

## The twelve groups

In reading order, left to right and top to bottom:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/groups-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset=".github/readme/groups-light.svg">
    <img src=".github/readme/groups-light.svg" width="640" alt="Twelve groups in reading order: Maths and Statistics, 4 topics; Evaluation and Experimentation, 7; Classical Models, 7; Trees and Ensembles, 5; Data, Tuning and Interpretation, 4; Neural Network Foundations, 7; Deep Learning Architectures, 5; Language Models and the LLM Era, 7; Applied Domains, 5; Production and Governance, 4; Reference, 3; Algorithm Maps, 6 maps.">
  </picture>
</p>

## Open it

**Live:** https://yaksh-patel.github.io/ml-guide/

### Running locally

Any static server works; the topic fetches need HTTP, not `file://`.

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## How it is built

Static site, no build step, hosted on GitHub Pages. Each topic is one HTML file in `topics/`, loaded when you open
it. One list, `assets/js/topics.js`, sets the order, the numbers, the sidebar, the home page and the search. The
[architecture page](docs/ARCHITECTURE.md) has the rest.

## Adding or editing a topic

1. To edit, open the topic's file in `topics/`.
2. To add or move one, write the file, change its entry in `assets/js/topics.js`, then run `tools/renumber.py`.
3. Run the checks before you push. The [full steps](docs/CONTRIBUTING.md) and the
   [list of checks](docs/MAINTAINING.md#tools) are in `docs/`.

## Read more

| Page | What is in it |
|---|---|
| [Adding or editing a topic](docs/CONTRIBUTING.md) | Reading order and numbering, editing a topic, adding or moving one |
| [Architecture](docs/ARCHITECTURE.md) | Files, loading, search, keyboard keys, routing, [progress storage](docs/ARCHITECTURE.md#progress-storage) |
| [Design system](docs/DESIGN.md) | [Layout](docs/DESIGN.md#layout), group colours and icons, motion, component classes, [diagrams](docs/DESIGN.md#diagrams), [algorithm maps](docs/DESIGN.md#algorithm-maps-flowcharts) |
| [Maintaining the content](docs/MAINTAINING.md) | Invariants, CI, [tools](docs/MAINTAINING.md#tools), interactive runners, traps that cost real time, deploying |

**Companion:** [Credit Scorecard Sandbox](https://yaksh-patel.github.io/credit-scorecard-sandbox/)
— an interactive build-and-operate scorecard covering the ground in Credit Risk & Scorecards,
ML System Design and Responsible AI & Fairness.
Those topics link into the relevant panel; the sandbox links back to the theory.

<p align="center">
  <sub>Also by me:
  <a href="https://yaksh-patel.github.io/sql-atlas/">SQL Atlas</a> ·
  <a href="https://yaksh-patel.github.io/case-atlas/">Case Atlas</a> ·
  <a href="https://yaksh-patel.github.io">yaksh-patel.github.io</a></sub>
</p>
