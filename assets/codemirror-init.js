/* =============================================================
   codemirror-init.js  —  CodeMirror 6 IDE editor for ML Guide
   Loaded on demand by assets/js/lazy.js — only the 2 topics with a
   code runner ever pay for it.
   No build step, no npm — pure CDN via esm.sh
   ============================================================= */

/* One copy of each package, or nothing works. esm.sh resolves a package's own
   dependencies to the newest matching version, so the old mix of pins loaded
   two @codemirror/state builds: the editor mounted, but every extension built
   against the other copy (line numbers, the gutter, highlighting) was silently
   dropped, which is why the live runner had no gutter and no colour.
   Each URL below pins its dependencies with ?deps= to exactly the set it would
   be given by the packages that import it, so they all share one module per
   package. Bump versions together, and keep each ?deps= to that package's own
   (transitive) dependencies: a different list is a different URL, so a second
   copy again. */
const V = {
  state: '@codemirror/state@6.7.6', view: '@codemirror/view@6.44.3',
  language: '@codemirror/language@6.13.1', autocomplete: '@codemirror/autocomplete@6.20.4',
  commands: '@codemirror/commands@6.11.2', python: '@codemirror/lang-python@6.2.1',
  common: '@lezer/common@1.5.7', highlight: '@lezer/highlight@1.2.5',
};
const esm = (pkg, ...deps) => `https://esm.sh/${pkg}${deps.length ? '?deps=' + deps.join(',') : ''}`;
const ALL = [V.autocomplete, V.language, V.state, V.view, V.common, V.highlight];

const [
  { EditorState },
  { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter },
  { defaultKeymap, history, historyKeymap, indentWithTab },
  { python },
  { bracketMatching, indentOnInput, syntaxHighlighting, HighlightStyle },
  { autocompletion, closeBrackets },
  { tags: t },
] = await Promise.all([
  import(esm(V.state)),
  import(esm(V.view, V.state)),
  import(esm(V.commands, ...ALL)),
  import(esm(V.python, ...ALL)),
  import(esm(V.language, V.state, V.view, V.common, V.highlight)),
  import(esm(V.autocomplete, V.language, V.state, V.view, V.common, V.highlight)),
  import(esm(V.highlight, V.common)),
]);

/* The same token colours as the static blocks (prism-theme.css), from the
   theme tokens, so both themes follow without a second style. */
const atlasHighlight = HighlightStyle.define([
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--text3)', fontStyle: 'italic' },
  { tag: [t.string, t.special(t.string), t.regexp], color: 'var(--amber)' },
  { tag: [t.number, t.bool, t.null, t.atom], color: 'var(--cyan)' },
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword, t.operatorKeyword, t.self], color: 'var(--purple)', fontWeight: '500' },
  { tag: [t.function(t.definition(t.variableName)), t.definition(t.className), t.className], color: 'var(--blue)', fontWeight: '500' },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.standard(t.variableName)], color: 'var(--accent)' },
  { tag: [t.operator, t.compareOperator, t.arithmeticOperator, t.logicOperator, t.bitwiseOperator, t.updateOperator], color: 'var(--red)' },
  { tag: [t.punctuation, t.paren, t.squareBracket, t.brace, t.separator, t.derefOperator], color: 'var(--text2)' },
  { tag: [t.meta, t.annotation], color: 'var(--green)' },
  { tag: [t.namespace], color: 'var(--text2)' },
]);

// Map runnerId → EditorView instance so app.js can read/write them
window.__cmEditors = {};

function mountEditor(runner) {
  const textarea = runner.querySelector('.code-input');
  if (!textarea) return;

  const runnerId = runner.id;
  const initialCode = textarea.value;

  // Store original for reset
  textarea.setAttribute('data-original', initialCode);

  const view = new EditorView({
    state: EditorState.create({
      doc: initialCode,
      extensions: [
        // Language
        python(),
        // Editing comfort
        history(),
        closeBrackets(),
        bracketMatching(),
        indentOnInput(),
        autocompletion({ activateOnTyping: false }),
        // Keymaps
        keymap.of([
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        // Gutter & line highlighting
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        syntaxHighlighting(atlasHighlight),
        // Colours from the theme tokens, so a theme switch needs no reconfigure.
        // An EditorView.theme outranks CodeMirror's base theme; plain CSS would not.
        EditorView.theme({
          '&': { height: 'auto', color: 'var(--text)', backgroundColor: 'transparent' },
          '&.cm-focused': { outline: 'none' },
          '.cm-scroller': { fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: '13px', lineHeight: '1.6' },
          '.cm-content': { padding: '12px 14px 12px 4px', caretColor: 'var(--text)' },
          '.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--text)' },
          '.cm-gutters': { minWidth: '40px', backgroundColor: 'var(--surface2)', color: 'var(--text3)', borderRight: '1px solid var(--border)' },
          '.cm-lineNumbers .cm-gutterElement': { padding: '0 10px 0 6px', minWidth: '30px', textAlign: 'right' },
          '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--grp) 7%, transparent)' },
          '.cm-activeLineGutter': { backgroundColor: 'color-mix(in srgb, var(--grp) 10%, transparent)', color: 'var(--text2)' },
          '&:not(.cm-focused) .cm-activeLine, &:not(.cm-focused) .cm-activeLineGutter': { backgroundColor: 'transparent', color: 'inherit' },
          '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection': { backgroundColor: 'var(--accent-bd) !important' },
          '&.cm-focused .cm-matchingBracket': { backgroundColor: 'var(--grp-bg)', outline: '1px solid var(--grp-bd)' },
          '.cm-tooltip': { backgroundColor: 'var(--surface)', border: '1px solid var(--border2)', color: 'var(--text)' },
        }),
        // Update listener — keep textarea in sync so existing runCode() still works as fallback
        EditorView.updateListener.of(update => {
          if (update.docChanged) {
            textarea.value = view.state.doc.toString();
          }
        }),
      ],
    }),
    parent: runner, // mount inside the runner div, after the textarea
  });

  // Register globally so app.js can read/write the editor
  window.__cmEditors[runnerId] = view;

  // Hide the raw textarea, show CM
  runner.classList.add('cm-active-runner');

  // Insert CM editor before the output pre, after the textarea
  const output = runner.querySelector('.code-output');
  if (output) runner.insertBefore(view.dom, output);
}

// Mount on all runners already in DOM, and watch for lazily-loaded runners
function mountAll() {
  document.querySelectorAll('.code-runner').forEach(runner => {
    if (!window.__cmEditors[runner.id]) mountAll_one(runner);
  });
}

function mountAll_one(runner) {
  if (!runner.id || window.__cmEditors[runner.id]) return;
  mountEditor(runner);
}

// Initial mount. This module is now loaded lazily (on first sight of a
// .code-runner), by which point DOMContentLoaded has long since fired —
// so run immediately unless the document really is still parsing.
function whenReady(fn) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
  else fn();
}
whenReady(mountAll);

// Watch for topic HTML injected dynamically by the router
const observer = new MutationObserver(mutations => {
  mutations.forEach(m => {
    m.addedNodes.forEach(node => {
      if (node.nodeType !== 1) return;
      // The added node might be a section containing runners, or a runner itself
      node.querySelectorAll && node.querySelectorAll('.code-runner').forEach(r => {
        if (!window.__cmEditors[r.id]) mountEditor(r);
      });
      if (node.classList && node.classList.contains('code-runner') && !window.__cmEditors[node.id]) {
        mountEditor(node);
      }
    });
  });
});

whenReady(() => {
  const container = document.getElementById('topic-container');
  if (container) observer.observe(container, { childList: true, subtree: true });
});

// Re-sync theme when toggleTheme() fires (CM reads CSS classes, so just force a redraw)
// Helper app.js calls after a theme switch
window.__cmSyncTheme = () => {
  Object.values(window.__cmEditors).forEach(view => view.requestMeasure());
};
