/* ==========================================================
   lazy.js — on-demand loaders for the heavy third-party deps.

   Why this file exists: the previous build loaded KaTeX, four
   Prism scripts, CodeMirror and *Pyodide* on every page view.
   Pyodide alone pulls a multi-megabyte WASM runtime plus numpy
   and scikit-learn via micropip — and only 2 of 55 topics have
   a code runner. Everything here is fetched the first time it
   is actually needed, once, and cached in a promise.
   ========================================================== */

const KATEX_VER   = '0.16.10';
const PRISM_VER   = '1.29.0';
const PYODIDE_VER = 'v0.25.1';

const cache = new Map();

/* Load a script/stylesheet once; repeat calls return the same promise. */
function once(key, fn) {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key);
}

const LOAD_TIMEOUT = 20000;

function loadScript(src, { module = false } = {}) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    if (module) s.type = 'module';
    // A hung CDN must not leave this promise pending for the whole session.
    const timer = setTimeout(() => reject(new Error('Timed out loading ' + src)), LOAD_TIMEOUT);
    s.onload = () => { clearTimeout(timer); resolve(); };
    s.onerror = () => { clearTimeout(timer); reject(new Error('Failed to load ' + src)); };
    document.head.appendChild(s);
  });
}

function loadCSS(href) {
  return new Promise((resolve) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = href;
    l.onload = l.onerror = resolve;   // never block rendering on a stylesheet
    setTimeout(resolve, LOAD_TIMEOUT);
    document.head.appendChild(l);
  });
}

/* ---- KaTeX --------------------------------------------------------- */
const MATH_DELIMS = [
  { left: '$$', right: '$$', display: true },
  { left: '$',  right: '$',  display: false },
];

/* Cheap pre-check: only pull KaTeX if the fragment plausibly contains maths.
   Display maths ($$…$$) routinely spans many lines — \begin{aligned} blocks
   always do — so newlines must be allowed. An earlier version of this check
   required both delimiters on one line, which silently left every topic whose
   maths was display-only rendering as raw LaTeX. */
export function looksLikeMath(html) {
  return /\$\$[\s\S]{1,20000}?\$\$/.test(html)   // display:  $$ … $$
      || /\$[^\n$]{1,300}\$/.test(html);           // inline:   $x$
}

const loadKatex = () => once('katex', async () => {
  await Promise.all([
    loadCSS(`https://cdn.jsdelivr.net/npm/katex@${KATEX_VER}/dist/katex.min.css`),
    loadScript(`https://cdn.jsdelivr.net/npm/katex@${KATEX_VER}/dist/katex.min.js`),
  ]);
  await loadScript(`https://cdn.jsdelivr.net/npm/katex@${KATEX_VER}/dist/contrib/auto-render.min.js`);
});

export async function renderMath(el) {
  if (!el) return;
  try {
    await loadKatex();
    if (window.renderMathInElement) {
      window.renderMathInElement(el, { delimiters: MATH_DELIMS, throwOnError: false });
    }
  } catch (e) { /* math just stays as source text */ }
}

/* ---- Prism --------------------------------------------------------- */
const loadPrism = () => once('prism', async () => {
  await loadCSS('assets/prism-theme.css');
  await loadScript(`https://cdn.jsdelivr.net/npm/prismjs@${PRISM_VER}/prism.min.js`);
  window.Prism = window.Prism || {};
  window.Prism.manual = true;
  await Promise.all([
    loadScript(`https://cdn.jsdelivr.net/npm/prismjs@${PRISM_VER}/components/prism-python.min.js`),
    loadScript(`https://cdn.jsdelivr.net/npm/prismjs@${PRISM_VER}/components/prism-sql.min.js`),
  ]);
});

/* Static code blocks (item 9): a bar with the language and a Copy button, and
   the edge fade when a long line scrolls. Added before Prism loads, so a slow
   or blocked CDN still leaves a labelled, copyable block. A block inside
   .formula-block already has a language tag: Copy joins that tag instead. */
const LANG_NAMES = { python: 'Python', sql: 'SQL', bash: 'Shell', js: 'JavaScript', javascript: 'JavaScript' };
const COPY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>';

function codeBars(root) {
  root.querySelectorAll('pre[class*="language-"]').forEach(pre => {
    if (pre.dataset.bar) return;
    pre.dataset.bar = '1';
    const lang = (pre.className.match(/language-(\w+)/) || [])[1] || '';
    const name = LANG_NAMES[lang] || lang.toUpperCase();
    const copy = `<button class="code-copy" type="button" aria-label="Copy ${name} code" title="Copy">${COPY_ICON}<span class="code-copy-lbl" aria-live="polite">Copy</span></button>`;
    const tag = pre.parentElement?.classList.contains('formula-block') && pre.parentElement.querySelector(':scope > .formula-lang-tag');
    if (tag) {
      tag.classList.add('has-copy');
      tag.insertAdjacentHTML('beforeend', copy);
    } else {
      const box = document.createElement('div');
      box.className = 'code-block';
      box.innerHTML = `<div class="code-bar"><span class="code-lang">${name}</span>${copy}</div>`;
      pre.replaceWith(box);
      box.appendChild(pre);
    }
    edgeFade(pre);
  });
}

async function copyCode(btn) {
  const pre = btn.closest('.code-block, .formula-block')?.querySelector('pre');
  const text = pre ? pre.textContent : '';
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; }
  catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
  }
  const lbl = btn.querySelector('.code-copy-lbl');
  btn.classList.toggle('copied', ok);
  if (lbl) lbl.textContent = ok ? 'Copied' : 'Copy failed';
  clearTimeout(btn._copyT);
  btn._copyT = setTimeout(() => { btn.classList.remove('copied'); if (lbl) lbl.textContent = 'Copy'; }, 1200);
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('.code-copy');
  if (b) copyCode(b);
});

/* Fade the edge of a sideways scroller that has more behind it (.xs-l / .xs-r,
   style.css §5). Shared by code blocks here and app.js's .fig-scroll; a
   ResizeObserver re-measures on resize, font load and first display. */
export function edgeFade(el) {
  if (!el || el.dataset.xs) return;
  el.dataset.xs = '1';
  const paint = () => {
    const over = el.scrollWidth > el.clientWidth + 1;
    el.classList.toggle('xs-l', over && el.scrollLeft > 1);
    el.classList.toggle('xs-r', over && el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  };
  el.addEventListener('scroll', paint, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(paint).observe(el);
  paint();
}

export async function highlight(el) {
  if (!el || !el.querySelector('[class*="language-"]')) return;
  codeBars(el);
  try {
    await loadPrism();
    if (window.Prism?.highlightAllUnder) window.Prism.highlightAllUnder(el);
  } catch (e) { /* code stays unhighlighted */ }
}

/* ---- CodeMirror ---------------------------------------------------- */
export function loadCodeMirror() {
  return once('cm', () => loadScript('assets/codemirror-init.js', { module: true }));
}

/* ---- Pyodide ------------------------------------------------------- */
/* Reports progress so a multi-megabyte download isn't a frozen button.
   Packages are loaded ON DEMAND, from the runner's data-packages attribute.
   This used to install scikit-learn on every run — several seconds, via
   micropip — even though no runner imported it. Most runners need only numpy. */
const pyPackages = new Set();

function bootPyodide(onStatus) {
  return once('pyodide', async () => {
    onStatus('Loading Python runtime…');
    await loadScript(`https://cdn.jsdelivr.net/pyodide/${PYODIDE_VER}/full/pyodide.js`);

    onStatus('Starting interpreter…');
    return window.loadPyodide({
      indexURL: `https://cdn.jsdelivr.net/pyodide/${PYODIDE_VER}/full/`,
    });
  });
}

export async function loadPyodide_(onStatus = () => {}, packages = ['numpy']) {
  const py = await bootPyodide(onStatus);

  const missing = packages.filter(p => p && !pyPackages.has(p));
  if (missing.length) {
    onStatus(`Loading ${missing.join(', ')}…`);
    try {
      // Pyodide ships numpy, scipy, pandas and scikit-learn as native wheels
      await py.loadPackage(missing);
    } catch {
      // anything not in the distribution falls back to micropip
      await py.loadPackage(['micropip']);
      await py.runPythonAsync(
        `import micropip\nawait micropip.install(${JSON.stringify(missing)})`);
    }
    missing.forEach(p => pyPackages.add(p));
  }
  return py;
}

/* ---- Prefetch ------------------------------------------------------ */
/* Warm the HTTP cache for a topic fragment without parsing it. */
const prefetched = new Set();
export function prefetch(url) {
  if (!url || prefetched.has(url)) return;
  prefetched.add(url);
  const l = document.createElement('link');
  l.rel = 'prefetch';
  l.href = url;
  l.as = 'fetch';
  document.head.appendChild(l);
}
