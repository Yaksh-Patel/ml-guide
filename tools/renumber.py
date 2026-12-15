#!/usr/bin/env python3
"""Renumber every topic from its position in topics.js.

    python3 tools/renumber.py            # dry run: print what would change
    python3 tools/renumber.py --apply    # do it

Order in topics.js is the reading order. After moving or inserting entries
there, this makes everything else follow:
  * `num` of each entry = its position (01, 02, ...; Algorithm Maps continue
    after the last topic),
  * the file is `git mv`-ed to  topics/<num>-<slug>.html  (slug unchanged) and
    its `file:` field rewritten,
  * prose cross-references of the form  "<num> <Title>"  (e.g. "Derived in 14
    Support Vector Machines") in topics/*.html get the new number. Only a
    number that matched that title's OLD number is touched, so "at 48 layers"
    is never rewritten.

Ids never change, so URLs, progress, the figure modules (TARGET is an id) and
assets.py (matches the baseline by id) are unaffected. A new entry may carry
any placeholder num and a file name with any number prefix: both get fixed.
"""
import html, pathlib, re, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from topicmap import ROOT, TOPICS_JS, manifest  # noqa: E402

apply = '--apply' in sys.argv
src = TOPICS_JS.read_text()
topics = manifest(src)

moves, renum = [], []
for i, t in enumerate(topics, 1):
    num = f'{i:02d}'
    old = t['file']
    slug = re.sub(r'^\d+-', '', pathlib.Path(old).name)
    new = f'topics/{num}-{slug}'
    if t['num'] != num:
        renum.append((t, num))
    if old != new:
        moves.append((t, old, new))
    t['new_num'], t['new_file'] = num, new

# ---- prose cross-references "<old num> <Title>" ----
names = []
for t in topics:
    for label in {t['title'], t['short']}:
        label = label.replace("\\'", "'")
        for form in {label, html.escape(label, quote=False)}:
            names.append((form, t))
names.sort(key=lambda x: -len(x[0]))   # longest title first
SEP = r'(?:\s|&nbsp;| )+'
xref_edits = {}
for p in sorted((ROOT / 'topics').glob('*.html')):
    s = p.read_text()
    s2 = s
    for form, t in names:
        if t['num'] == t['new_num']:
            continue
        s2 = re.sub(r'\b%s(%s)%s' % (t['num'], SEP, re.escape(form)),
                    lambda m, t=t, form=form: t['new_num'] + m.group(1) + form, s2)
    if s2 != s:
        xref_edits[p] = s2

for t, num in renum:
    print(f"num   {t['id']:<14} {t['num']} -> {num}")
for t, old, new in moves:
    print(f"mv    {old} -> {new}")
for p, s2 in xref_edits.items():
    print(f"xref  {p.relative_to(ROOT)}")
if not (renum or moves or xref_edits):
    print('already numbered in order; nothing to do')

if not apply:
    if renum or moves or xref_edits:
        print('\n(dry run; pass --apply to do it)')
    sys.exit(0)

for p, s2 in xref_edits.items():
    p.write_text(s2)
for t, old, new in moves:
    subprocess.run(['git', 'mv', old, new], cwd=ROOT, check=True)
out = src
for t in topics:
    pat = re.compile(r"(\{ id: '%s', num: ')\d+(')" % re.escape(t['id']))
    out, n = pat.subn(lambda m: m.group(1) + t['new_num'] + m.group(2), out)
    assert n == 1, t['id']
    out = out.replace(f"file: '{t['file']}'", f"file: '{t['new_file']}'")
TOPICS_JS.write_text(out)
print(f'\napplied: {len(renum)} renumbered, {len(moves)} files moved, {len(xref_edits)} files with xrefs')
