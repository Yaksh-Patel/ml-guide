# ML Atlas

v2 in progress: read `STATUS.md` first, then the current wave in `docs/PLAN-v2.md`.
**Always use as many parallel agents as the work splits into** (independent chunks together,
agents spawning nested agents; *Waves → How a wave runs* in the plan). End every session by
giving the owner the exact prompt for the next one, and put it in STATUS.md too.

Static site (no build step), GitHub Pages. 58 topics + 6 Algorithm Maps in 12 groups, one
fragment each in `topics/`, router in `assets/js/app.js`, the **only** topic manifest in
`assets/js/topics.js`, the whole design system in `assets/style.css` (tokens at the top).
README has the full architecture, invariants, tools and traps. Read the relevant README
section before touching that area.

## Rules that bite
- Topic root stays `<section class="section" id="sec-<id>">`, matching `topics.js`.
- Topic numbers and file names follow `topics.js` order: after moving or inserting a topic run
  `python3 tools/renumber.py --apply`. Ids never change; tools find topics by id
  (`tools/topicmap.py`).
- No `<style>` blocks in topic files; style lives in `style.css`.
- Every class the JS adds needs a CSS rule (`tools/check_css_hooks.py`).
- Rewrite *around* diagrams, code and tables, never retype them; check with `tools/assets.py`.
- Diagrams use the legacy hexes; style.css §8 maps them to theme tokens.
- `.mjs` tools and their npm deps live in `/tmp/domtest`, never a `package.json` in the repo.
- Commit each chunk locally; push once per wave when it is green (each push runs CI + a Pages
  deploy). Agents never commit; the lead merges their worktrees and commits.

## Verify
```bash
python3 tools/check_topics.py --all && python3 tools/audit_markup.py --all && python3 tools/check_css_hooks.py
python3 tools/assets.py 13a1cf4 --all   # any count going down = a lost diagram/code/table
python3 tools/run_runners.py
cd /tmp/domtest && node smoke.mjs <repo> && node kxstrict.mjs <repo> && node kxinline.mjs <repo>
python3 -m http.server 8000   # preview; topics need HTTP, not file://
```
