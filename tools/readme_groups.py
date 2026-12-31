#!/usr/bin/env python3
"""Draw the README's picture of the twelve groups: .github/readme/groups-{light,dark}.svg

    python3 tools/readme_groups.py --display SpaceGrotesk-600.ttf --body IBMPlexSans-500.ttf

Nothing is typed by hand: names, order, numbers and counts come from assets/js/topics.js,
icons from the sprite in index.html, colours from assets/style.css (tokens and the
data-group rules). Text becomes outlines, because an SVG shown through <img> cannot load
a web font. Needs fonttools and the two font files (both are on Google Fonts); run it from
a throwaway venv, and again after adding, moving or renaming a topic or group.
.github/ is left out of the GitHub Pages site, so the picture is not published with it.
"""
import argparse
import pathlib
import re

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
W, GAP, TILE_W, TILE_H = 640, 12, 314, 106
SIZE = 22                    # px; about 11 px on a phone, where the picture is ~324 px wide


def groups():
    src = (ROOT / 'assets/js/topics.js').read_text().split('export const PATHS')[0]
    heads = list(re.finditer(r"id: '(\w+)', icon: '([\w-]+)', label: '([^']+)'", src))
    for h, nxt in zip(heads, heads[1:] + [None]):
        nums = re.findall(r"num: '(\d+)'", src[h.end():nxt.start() if nxt else len(src)])
        yield h[1], h[2], h[3], nums


def tokens(theme):
    """Custom properties of one theme block in style.css."""
    css = (ROOT / 'assets/style.css').read_text()
    start = ':root, [data-theme="dark"] {' if theme == 'dark' else '\n[data-theme="light"] {'
    return dict(re.findall(r'--([\w-]+):\s*(#\w{6}|rgba\([^)]*\))', css.split(start)[1].split('\n}')[0]))


def group_colour(gid):
    css = (ROOT / 'assets/style.css').read_text()
    m = re.search(r'^[^\n{]*\[data-group="%s"\][^\n{]*\{ --grp: var\(--(\w+)\);' % gid, css, re.M)
    return m[1] if m else 'accent'


def icon(sym):
    html = (ROOT / 'index.html').read_text()
    return re.search(r'<symbol id="%s"[^>]*>(.*?)</symbol>' % sym, html, re.S)[1].strip()


class Face:
    def __init__(self, path):
        f = TTFont(path)
        self.glyphs, self.cmap, self.k = f.getGlyphSet(), f.getBestCmap(), SIZE / f['head'].unitsPerEm

    def width(self, s):
        return sum(self.glyphs[self.cmap[ord(c)]].width for c in s) * self.k

    def draw(self, s, x, y, fill):
        pen = SVGPathPen(self.glyphs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
        for c in s:
            g = self.glyphs[self.cmap[ord(c)]]
            g.draw(TransformPen(pen, (self.k, 0, 0, -self.k, x, y)))
            x += g.width * self.k
        return f'<path fill="{fill}" d="{pen.getCommands()}"/>'


def wrap(face, s, room):
    if face.width(s) <= room:
        return [s]
    words = s.split()
    cuts = [(' '.join(words[:i]), ' '.join(words[i:])) for i in range(1, len(words))]
    best = min(cuts, key=lambda c: max(map(face.width, c)))
    assert max(map(face.width, best)) <= room, s
    return list(best)


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--display', required=True)
    ap.add_argument('--body', required=True)
    a = ap.parse_args()
    display, body, gs = Face(a.display), Face(a.body), list(groups())
    rows = (len(gs) + 1) // 2
    H = rows * TILE_H + (rows - 1) * GAP
    for theme in ('light', 'dark'):
        t, out = tokens(theme), []
        for i, (gid, ic, label, nums) in enumerate(gs):
            x, y = (i % 2) * (TILE_W + GAP), (i // 2) * (TILE_H + GAP)
            col = t[group_colour(gid)]
            out.append(f'<rect x="{x + 1}" y="{y + 1}" width="{TILE_W - 2}" height="{TILE_H - 2}" rx="10" '
                       f'fill="{col}" fill-opacity=".1" stroke="{col}" stroke-opacity=".45" stroke-width="1.5"/>')
            out.append(f'<g transform="translate({x + 14} {y + 16}) scale(1.25)" color="{col}" fill="none" '
                       f'stroke="{col}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">{icon(ic)}</g>')
            lines = wrap(display, label, TILE_W - 58 - 10)
            top = y + (31 if len(lines) == 2 else 44)
            for n, line in enumerate(lines):
                out.append(display.draw(line, x + 56, top + n * 26, t['text']))
            kind = 'maps' if gid == 'maps' else 'topics'
            out.append(body.draw(f'{nums[0]}–{nums[-1]} · {len(nums)} {kind}', x + 56,
                                 top + (len(lines) - 1) * 26 + 30, col if gid != 'ref' else t['text2']))
        f = ROOT / '.github/readme' / f'groups-{theme}.svg'
        f.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
                     + '\n'.join(out) + '</svg>\n')
        print(f.relative_to(ROOT), f'{W}x{H}', f'{f.stat().st_size // 1024} KB')
    print('; '.join(f'{label} {len(n)}' for _, _, label, n in gs))


if __name__ == '__main__':
    main()
