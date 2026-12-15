"""decoding: temperature reshapes the next-token distribution, then top-p
cuts its tail.

Every number is computed here, the same way as the topic's code card
(runner-llm): its six logits [3.2, 2.9, 2.1, 1.0, 0.4, -0.8], its
temperatures 0.2 / 0.7 / 1.0 / 1.5, and its top_p(): sort by probability,
keep the smallest prefix whose cumulative mass reaches p = 0.9 (numpy's
searchsorted, side='left', is bisect_left here), renormalise. The top row's
P(top) and "keeps k" match the prose table; the bottom row's renormalised
values are the runner's `top_p(0.9) [0.482 0.357 0.161 0 0 0]`. The tokens
are illustrative (the code card has none): the next word after
"The cat sat on the".

Top row: one small panel per temperature (static, so the comparison is
always on screen); bars cut by top-p 0.9 are red. The T = 1.0 panel is
framed in amber: the bottom row is that panel up close.

Motion (one 12s clock), bottom row only: the cumulative-mass strip fills
token by token until it passes the amber p = 0.9 mark; the rest of the
strip and the cut tokens' bars turn red; the kept bars grow to their
renormalised heights. Hold, then reset. Reduced motion shows the 9s frame:
the cut made and the kept bars renormalised.
"""
import math
from bisect import bisect_left
from figkit import (Fig, Anim, BLUE, AMBER, RED, INK, MUTED, FAINT, SURF,
                    LABEL, SMALL, TINY)

TARGET = ('llm', 0)

LOGITS = [3.2, 2.9, 2.1, 1.0, 0.4, -0.8]          # runner-llm
TEMPS = [0.2, 0.7, 1.0, 1.5]                      # runner-llm
P = 0.9                                           # runner-llm's top_p default
TOKENS = ['mat', 'floor', 'sofa', 'bed', 'roof', 'moon']
ZOOM_T = 1.0
EASE = '.45 0 .25 1'


def softmax(z, T):
    m = max(z)
    e = [math.exp((v - m) / T) for v in z]
    s = sum(e)
    return [v / s for v in e]


def top_p(probs, p=P):
    """runner-llm's top_p: (renormalised probs, kept indices, cumulative masses)."""
    idx = sorted(range(len(probs)), key=lambda i: -probs[i])
    cum, c = [], 0.0
    for i in idx:
        c += probs[i]
        cum.append(c)
    keep = idx[:bisect_left(cum, p) + 1]
    tot = sum(probs[i] for i in keep)
    return [probs[i] / tot if i in keep else 0.0 for i in range(len(probs))], keep, cum


def group(f, start, anim):
    """Wrap everything drawn since parts[start] in one animated <g>."""
    f.parts[start:] = [f'<g>{anim}' + ''.join(f.parts[start:]) + '</g>']


def anim_text(f, anim, *a, **kw):
    """f.text() with an <animate> child (its opacity over the clock)."""
    f.text(*a, **kw)
    f.parts[-1] = f.parts[-1].replace('</text>', anim + '</text>')


def display(A, pairs):
    """Discrete display switches, so a faded-out label also leaves the layout
    (the two values on a kept bar sit 2-7 units apart and must never both
    count as shown, e.g. to figure_lint at the still frame)."""
    return (f'<animate attributeName="display" dur="{A.T}s" repeatCount="indefinite" calcMode="discrete" '
            f'values="{";".join(v for _, v in pairs)}" keyTimes="{A.kt([t for t, _ in pairs])}"/>')


def fmt(v):
    return f'{v:.3f}'


def num(v):
    return f'{v:.1f}'.replace('-', '−')


def draw():
    f = Fig(560, 384, 'dec')
    A = Anim(12.0)
    f.still = 9.0

    # ---- top row: one panel per temperature -------------------------------------
    f.text(14, 14, f'p = softmax(z / T),  z = [{", ".join(num(v) for v in LOGITS)}]:  '
           'low T sharpens, high T flattens', MUTED, SMALL)
    PW, PG, X0 = 124, 12, 14
    BW, BS, base, H = 14, 20, 110, 64
    for k, T in enumerate(TEMPS):
        px = X0 + k * (PW + PG)
        probs = softmax(LOGITS, T)
        _, keep, _ = top_p(probs)
        zoom = T == ZOOM_T
        if zoom:
            f.rect(px - 2, 22, PW + 4, 107, fill='none', stroke=AMBER, r=6, width=1.2, opacity=0.7)
        bx0 = px + (PW - (5 * BS + BW)) / 2
        f.text(px + 8, 36, f'T = {num(T)}', AMBER if zoom else INK, LABEL, weight=600)
        f.line(bx0 - 4, base, bx0 + 5 * BS + BW + 4, base, FAINT, 1)
        for i, p in enumerate(probs):
            h = max(1.5, p * H)
            col = BLUE if i in keep else RED
            f.rect(bx0 + i * BS, base - h, BW, h, fill=col, stroke=col, r=2, width=1,
                   opacity=0.85 if i in keep else 0.55)
        f.text(bx0 + BW / 2, base - probs[0] * H - 5, fmt(probs[0]), BLUE, TINY, 'middle')
        f.text(px + PW / 2, base + 11, f'top-p {num(P)} keeps {len(keep)}', MUTED, TINY, 'middle')

    # ---- bottom row: T = 1.0 up close, then the top-p cut ---------------------------
    probs = softmax(LOGITS, ZOOM_T)
    renorm, keep, cum = top_p(probs)
    order = sorted(range(6), key=lambda i: -probs[i])
    assert order == list(range(6)), 'logits are listed in descending order'
    nk = len(keep)

    f.text(14, 156, f'T = {num(ZOOM_T)} up close: the next token after "The cat sat on the …", '
           f'then the top-p {num(P)} cut', AMBER, SMALL, weight=600)
    CX0, STEP, W, HB, b2 = 110, 62, 34, 170, 280
    f.line(CX0 - 8, b2, CX0 + 5 * STEP + W + 8, b2, FAINT, 1)
    # phase times
    seg0, segdt = 0.6, 0.8                        # strip segment i grows from seg0 + i*segdt
    t_cut = seg0 + nk * segdt + 0.2               # remainder + cut bars turn red
    t_lbl0, t_grow0, t_grow1 = t_cut + 1.2, t_cut + 1.5, t_cut + 2.5
    t_back0, t_back1 = 10.8, 11.6
    for i in range(6):
        x = CX0 + i * STEP
        h0 = probs[i] * HB
        f.text(x + W / 2, b2 + 13, TOKENS[i], INK, SMALL, 'middle')
        if i in keep:
            h1 = renorm[i] * HB
            hv = [(0, h0), (t_grow0, h0), (t_grow1, h1), (t_back0, h1), (t_back1, h0), (12, h0)]
            f.raw(f'<rect x="{x:.1f}" y="{b2 - h1:.1f}" width="{W}" height="{h1:.1f}" rx="2" '
                  f'fill="{BLUE}" stroke="{BLUE}" stroke-width="1" opacity=".85">'
                  f'{A.attr("height", [(s, f"{v:.1f}") for s, v in hv], spline=True)}'
                  f'{A.attr("y", [(s, f"{b2 - v:.1f}") for s, v in hv], spline=True)}</rect>',
                  [(x, b2 - h1), (x + W, b2 - h1), (x + W, b2), (x, b2), (x, b2 - h1)])
            # T = 1 value, then the renormalised one
            anim_text(f, A.attr('opacity', [(0, 1), (t_lbl0, 1), (t_lbl0 + 0.3, 0), (t_back1, 0),
                                            (t_back1 + 0.3, 1), (12, 1)])
                      + display(A, [(0, 'inline'), (t_lbl0 + 0.3, 'none'), (t_back1, 'inline')]),
                      x + W / 2, b2 - h0 - 5, fmt(probs[i]), BLUE, TINY, 'middle', check=False)
            anim_text(f, A.attr('opacity', [(0, 0), (t_grow1, 0), (t_grow1 + 0.3, 1), (t_back0, 1),
                                            (t_back0 + 0.3, 0), (12, 0)])
                      + display(A, [(0, 'none'), (t_grow1, 'inline'), (t_back0 + 0.3, 'none')]),
                      x + W / 2, b2 - h1 - 5, fmt(renorm[i]), BLUE, SMALL, 'middle', weight=600)
        else:
            # blue at first, then it fades out as a red copy fades in at the cut
            # (style.css section 8 restyles the legacy hexes by attribute, so an
            # animated fill would not show)
            blue = [(0, .85), (t_cut, .85), (t_cut + 0.5, 0), (t_back0, 0), (t_back1, .85), (12, .85)]
            red = [(0, 0), (t_cut, 0), (t_cut + 0.5, .55), (t_back0, .55), (t_back1, 0), (12, 0)]
            for col, op in ((BLUE, blue), (RED, red)):
                f.raw(f'<rect x="{x:.1f}" y="{b2 - h0:.1f}" width="{W}" height="{h0:.1f}" rx="2" '
                      f'fill="{col}" stroke="{col}" stroke-width="1">{A.attr("opacity", op)}</rect>',
                      [(x, b2 - h0), (x + W, b2 - h0), (x + W, b2), (x, b2), (x, b2 - h0)])
            f.text(x + W / 2, b2 - h0 - 5, fmt(probs[i]), MUTED, TINY, 'middle')
    # labels for the two groups
    xd = CX0 + nk * STEP + (6 - nk - 1) * STEP / 2 + W / 2
    g0 = len(f.parts)
    f.text(xd, b2 - 34, f'cut: outside the top-p {num(P)} set', RED, SMALL, 'middle', weight=600)
    group(f, g0, A.attr("opacity", [(0, 0), (t_cut, 0), (t_cut + 0.5, 1), (t_back0, 1), (t_back0 + 0.4, 0), (12, 0)]))
    tot = sum(probs[i] for i in keep)
    g0 = len(f.parts)
    f.text(CX0 + nk * STEP - 10, b2 - HB * renorm[0] + 6,
           f'kept {nk}, renormalised: each ÷ {fmt(tot)}', BLUE, SMALL, weight=600)
    group(f, g0, A.attr("opacity", [(0, 0), (t_grow1, 0), (t_grow1 + 0.3, 1), (t_back0, 1), (t_back0 + 0.3, 0), (12, 0)]))

    # ---- cumulative-mass strip -------------------------------------------------------
    SX0, SW, sy, sh = CX0, 5 * STEP + W, 316, 14
    f.text(SX0 - 8, sy + sh - 3, 'cumulative', MUTED, SMALL, 'end')
    f.rect(SX0, sy, SW, sh, fill='none', stroke=FAINT, r=2, width=1)
    prev = 0.0
    for j, i in enumerate(order):
        x, w = SX0 + prev * SW, probs[i] * SW
        prev = cum[j]
        if j < nk:
            s = seg0 + j * segdt
            wv = [(0, 0), (s, 0), (s + 0.6, w), (t_back0, w), (t_back1, 0), (12, 0)]
            f.raw(f'<rect x="{x:.1f}" y="{sy}" width="{w:.1f}" height="{sh}" fill="{BLUE}" '
                  f'stroke="{SURF}" stroke-width="1" opacity=".85">'
                  f'{A.attr("width", [(t, f"{v:.1f}") for t, v in wv], spline=True)}</rect>')
            g0 = len(f.parts)
            ex = SX0 + cum[j] * SW
            f.line(ex, sy + sh, ex, sy + sh + 4, MUTED, 1)
            if j == nk - 1:
                f.text(ex + 2, sy + sh + 14, f'{fmt(cum[j])} ≥ {num(P)}: stop', AMBER, SMALL, 'middle', weight=600)
            else:
                f.text(ex, sy + sh + 14, fmt(cum[j]), MUTED, SMALL, 'middle')
            group(f, g0, A.attr("opacity", [(0, 0), (s + 0.5, 0), (s + 0.7, 1), (t_back0, 1), (t_back0 + 0.4, 0), (12, 0)]))
    # the remainder, cut
    rx = SX0 + cum[nk - 1] * SW
    g0 = len(f.parts)
    f.rect(rx, sy, SX0 + SW - rx, sh, fill=RED, stroke=RED, r=1, width=1, opacity=0.6)
    f.text(SX0 + SW + 6, sy + sh - 3, f'{fmt(1 - tot)} cut', RED, SMALL, weight=600)
    group(f, g0, A.attr("opacity", [(0, 0), (t_cut, 0), (t_cut + 0.5, 1), (t_back0, 1), (t_back0 + 0.4, 0), (12, 0)]))
    # the p mark
    mx = SX0 + P * SW
    f.line(mx, sy - 5, mx, sy + sh + 5, AMBER, 1.6)
    f.label(f'p = {num(P)}', [(mx - 6, sy - 6, 'end'), (mx + 6, sy - 6, 'start')], AMBER, SMALL, weight=600)

    f.text(280, 374, f'the kept set adapts: top-p {num(P)} keeps '
           + ', '.join(f'{len(top_p(softmax(LOGITS, T))[1])}' for T in TEMPS)
           + f' of 6 tokens at T = {" / ".join(num(T) for T in TEMPS)}', MUTED, LABEL, 'middle')
    return f

