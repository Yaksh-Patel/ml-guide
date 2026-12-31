# ML Atlas

Read `STATUS.md` first. v2 is finished (2026-12-15); `docs/PLAN-v2.md` and
`docs/ui-critique-v2.md` are the record, not a to-do list.
**Always use as many parallel agents as the work splits into** (independent chunks together,
agents spawning nested agents, one owner per file; PLAN-v2 *Waves → How a wave runs* has the recipe). End every session by
giving the owner the exact prompt for the next one, and put it in STATUS.md too.

Static site (no build step), GitHub Pages. 58 topics + 6 Algorithm Maps in 12 groups, one
fragment each in `topics/`, router in `assets/js/app.js`, the **only** topic manifest in
`assets/js/topics.js`, the whole design system in `assets/style.css` (tokens at the top).
Architecture is in `docs/ARCHITECTURE.md`, the design rules in `docs/DESIGN.md`, invariants, tools
and traps in `docs/MAINTAINING.md`, and adding content in `docs/CONTRIBUTING.md`. Read the relevant
one before touching that area.

## Rules that bite
- Topic root stays `<section class="section" id="sec-<id>">`, matching `topics.js`.
- Topic numbers and file names follow `topics.js` order: after moving or inserting a topic run
  `python3 tools/renumber.py --apply`. Ids never change; tools find topics by id
  (`tools/topicmap.py`).
- No `<style>` blocks in topic files; style lives in `style.css`.
- Every class the JS adds needs a CSS rule (`tools/check_css_hooks.py`).
- Topic content: `.sec-desc` is one sentence (≤ 30 words); Related 3–4 links, map first; folds
  follow the rule in deep.js. After content edits run `python3 tools/reading_times.py --apply`.
- The active reading path lives in `assets/js/paths.js` (`ml-guide-path`); don't add another key.
- Rewrite *around* diagrams, code and tables, never retype them; check with `tools/assets.py`.
- Diagrams use the legacy hexes; style.css §8 maps them to theme tokens.
- `.mjs` tools and their npm deps live in `/tmp/domtest`, never a `package.json` in the repo.
- Commit each chunk locally; push once per wave when it is green (each push runs CI + a Pages
  deploy). Agents commit only inside their own worktree; the lead merges their diffs and commits on main.

## Verify
```bash
python3 tools/check_topics.py --all && python3 tools/audit_markup.py --all && python3 tools/check_css_hooks.py
python3 tools/assets.py 13a1cf4 --all   # any count going down = a lost diagram/code/table
python3 tools/run_runners.py
python3 tools/figures/build.py --verify
cd /tmp/domtest && node smoke.mjs <repo> && node kxstrict.mjs <repo> && node kxinline.mjs <repo>
node layout_check.mjs <repo> && node layout_check.mjs <repo> --sidebar collapsed --widths 820,1024,1200,1280
node interact.mjs <repo> && node interact.mjs <repo> 390 && node deepcheck.mjs <repo> --pages calc,backprop,xgb
node figure_lint.mjs <repo> && node flowshot.mjs <repo> && node idle.mjs <repo>   # copy tools/*.mjs into /tmp/domtest first
node a11y.mjs <repo>   # axe, ~2 min; /tmp/domtest needs axe-core (npm i axe-core)
python3 -m http.server 8000   # preview; topics need HTTP, not file://
```
