#!/usr/bin/env python3
"""Reading times for topics.js, from the words on each page.

    python3 tools/reading_times.py            # dry run: old -> new per page
    python3 tools/reading_times.py --apply    # write the new `time` values into topics.js

time = round(words / WPM) minutes, at least MIN_MINUTES. Words are the page's visible
text: prose, tables, callouts, folded derivations, Check-yourself answers and code
(code cards and runners), but not SVG figures or <script>. LaTeX source is not words:
a display formula ($$…$$) counts as DISPLAY_WORDS, an inline one ($…$) as INLINE_WORDS,
a rough allowance for the time it takes to read one. Each figure (.anim-wrap) adds
FIGURE_WORDS (20 seconds at WPM).

The times before 2026-12-15 were hand estimates at roughly half of this scale, so the
home page's path totals understated real reading time. Re-run this after a content change.
"""
import pathlib, re, sys
from html.parser import HTMLParser

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from topicmap import ROOT, TOPICS_JS, manifest  # noqa: E402

WPM = 216
MIN_MINUTES = 2
DISPLAY_WORDS = 10
INLINE_WORDS = 2
FIGURE_WORDS = 72      # 20 s at 216 wpm
SKIP = {'svg', 'script', 'style'}


class Text(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in SKIP:
            self.skip += 1
        self.parts.append(' ')

    def handle_endtag(self, tag):
        if tag in SKIP and self.skip:
            self.skip -= 1
        self.parts.append(' ')

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)


def words(src):
    n_fig = len(re.findall(r'class="anim-wrap[ "]', src))
    p = Text()
    p.feed(src)
    text = ''.join(p.parts)
    n_display = len(re.findall(r'\$\$.*?\$\$', text, re.S))
    text = re.sub(r'\$\$.*?\$\$', ' ', text, flags=re.S)
    n_inline = len(re.findall(r'(?<![\\$])\$(?!\s)[^$\n]+?(?<!\s)\$', text))
    text = re.sub(r'(?<![\\$])\$(?!\s)[^$\n]+?(?<!\s)\$', ' ', text)
    n = len(re.findall(r"[A-Za-z0-9][\w'’.\-]*", text))
    return n + DISPLAY_WORDS * n_display + INLINE_WORDS * n_inline + FIGURE_WORDS * n_fig


def minutes(n):
    return max(MIN_MINUTES, round(n / WPM))


def main():
    apply = '--apply' in sys.argv
    src = TOPICS_JS.read_text()
    rows = []
    for t in manifest(src):
        n = words((ROOT / t['file']).read_text())
        m = re.search(r"file: '" + re.escape(t['file']) + r"', time: (\d+)", src)
        if not m:
            sys.exit(f"no `file: '{t['file']}', time: N` in topics.js")
        old, new = int(m.group(1)), minutes(n)
        rows.append((t['num'], t['id'], n, old, new))
        if apply:
            src = src.replace(m.group(0), m.group(0)[: -len(m.group(1))] + str(new))
    for num, tid, n, old, new in rows:
        print(f'{num} {tid:16} {n:6} words  {old:3} -> {new:3} min')
    tot_old = sum(r[3] for r in rows)
    tot_new = sum(r[4] for r in rows)
    print(f'total {tot_old} -> {tot_new} min across {len(rows)} pages')
    if apply:
        TOPICS_JS.write_text(src)
        print('topics.js updated')


if __name__ == '__main__':
    main()
