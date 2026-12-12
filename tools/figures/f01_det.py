"""01 determinant: what a matrix does to the unit square, drawn to scale.

Left: A = [[2, 1], [1, 2]] (the same A as the eigenvector card) sends the unit
square to the parallelogram with corners (0,0), (2,1), (3,3), (1,2). Its area
is |2*2 - 1*1| = 3 = det A. Right: S = [[1, 2], [2, 4]] has a second column
that is twice the first, so both columns land on the line y = 2x and the whole
square collapses onto the segment from (0,0) to (3,6): area 0 = det S, rank 1.
S[2, -1] = [0, 0], so the direction [2, -1] is what gets lost (the null space).

Both panels use the same scale, so the two images can be compared by eye.
Numbers checked with numpy: det A = 3, det S = 0, eig S = {0, 5}, rank S = 1.
"""
from figkit import Fig, BLUE, AMBER, MUTED, FAINT, INK, LABEL, SMALL

TARGET = ('01-linear-algebra', 0)

U = 30                      # px per unit, both panels
O1 = (70, 262)              # left panel origin
O2 = (330, 262)             # right panel origin


def P(o, x, y):
    return o[0] + U * x, o[1] - U * y


def axes(f, o, xmax, ymax):
    f.line(o[0] - 0.4 * U, o[1], o[0] + xmax * U, o[1], FAINT, 1)
    f.line(o[0], o[1] + 0.4 * U, o[0], o[1] - ymax * U, FAINT, 1)


def square(f, o):
    pts = [P(o, 0, 0), P(o, 1, 0), P(o, 1, 1), P(o, 0, 1), P(o, 0, 0)]
    f.path(pts, MUTED, 1.4, dash='4 3')


def draw():
    f = Fig(560, 300, 'det')

    # ---- left: det A = 3 ---------------------------------------------------------
    axes(f, O1, 3.8, 3.8)
    para = [P(O1, 0, 0), P(O1, 2, 1), P(O1, 3, 3), P(O1, 1, 2), P(O1, 0, 0)]
    f.path(para, BLUE, 1.8, fill=BLUE, extra=' fill-opacity="0.14"')
    square(f, O1)

    # ---- right: det S = 0 --------------------------------------------------------
    axes(f, O2, 3.8, 6.6)
    square(f, O2)
    f.line(*P(O2, 0, 0), *P(O2, 3, 6), AMBER, 3.2)
    for (x, y) in ((1, 2), (2, 4)):
        cx, cy = P(O2, x, y)
        f.circle(cx, cy, 3.2, fill=AMBER)

    # ---- labels ------------------------------------------------------------------
    f.text(30, 22, 'A = [[2, 1], [1, 2]]', INK, LABEL, weight=600, mono=True)
    f.text(30, 38, 'det A = 2·2 − 1·1 = 3', BLUE, LABEL, weight=600)
    f.text(30, 54, 'the square becomes a parallelogram', MUTED, SMALL)
    tx, ty = P(O1, 3, 3)
    f.label('area 3', [(tx + 10, ty + 12, 'start')], BLUE, LABEL, weight=600)
    sx, sy = P(O1, 1, 0)
    f.label('unit square, area 1', [(sx + 6, sy + 16, 'start'), (sx, sy + 16, 'middle')], MUTED, SMALL)

    f.text(300, 22, 'S = [[1, 2], [2, 4]]', INK, LABEL, weight=600, mono=True)
    f.text(300, 38, 'det S = 1·4 − 2·2 = 0', AMBER, LABEL, weight=600)
    f.text(300, 54, 'column 2 = 2 × column 1', MUTED, SMALL)
    for (x, y), s in (((1, 2), 'S·e₁ = [1, 2]'), ((2, 4), 'S·e₂ = [2, 4]')):
        cx, cy = P(O2, x, y)
        f.label(s, [(cx + 10, cy + 4, 'start'), (cx + 12, cy + 10, 'start')], AMBER, SMALL)
    ex, ey = P(O2, 3, 6)
    f.label('the whole square', [(ex + 10, ey + 4, 'start')], AMBER, SMALL, weight=600)
    f.label('lands on this line:', [(ex + 10, ey + 18, 'start')], AMBER, SMALL, weight=600)
    f.label('area 0, rank 1', [(ex + 10, ey + 32, 'start')], AMBER, SMALL, weight=600)
    qx, qy = P(O2, 1, 0)
    f.label('unit square', [(qx + 6, qy + 16, 'start'), (qx, qy + 16, 'middle')], MUTED, SMALL)

    f.label('|det| = how much area scales; det = 0 means a dimension is flattened away',
            [(280, 294, 'middle')], MUTED, SMALL)
    return f
