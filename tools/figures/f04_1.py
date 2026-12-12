"""04 Lagrange multipliers: the best reachable contour just touches the constraint.

The worked example in the prose: minimise f = x² + 2y² subject to x + y = 3.
Contours f = 2, 6, 12 are true ellipses (semi-axes √c and √(c/2)) on an
equal-aspect plot, so gradients really are perpendicular to them. The f = 6
contour touches the line at (2, 1), where ∇f = (4, 4) and ∇g = (1, 1) point
the same way and ∇f is exactly 4× longer: λ = 4. The f = 12 contour crosses
the line at (2 ± √2, 1 ∓ √2), i.e. (3.414, −0.414) and (0.586, 2.414); at
the first crossing ∇f = (6.83, −1.66) is not parallel to ∇g, so sliding along
the line still lowers f. The f = 2 contour misses the line: that level is
unreachable.

Arrow lengths: ∇f and ∇g at the optimum use the same units per gradient unit,
so the 4:1 ratio on screen is the multiplier. The crossing arrow is shown as a
direction only (same length as ∇g) to keep it on canvas.

Static figure: no motion, nothing to freeze.
"""
import math
from figkit import Fig, BLUE, GREEN, AMBER, RED, FAINT, MUTED, INK, LABEL, SMALL

TARGET = ('04-calculus', 1)

S = 46                       # px per unit, both axes (equal aspect)
OX, OY = 196, 172            # canvas position of the origin
GU = 0.36                    # data units of arrow per unit of gradient


def P(x, y):
    return OX + S * x, OY - S * y


def ellipse(c, n=180):
    a, b = math.sqrt(c), math.sqrt(c / 2)
    return [P(a * math.cos(2 * math.pi * k / n), b * math.sin(2 * math.pi * k / n)) for k in range(n + 1)]


def draw():
    f = Fig(560, 330, 'lagr')

    # axes through the origin, faint
    f.line(*P(-3.9, 0), *P(3.6, 0), FAINT, 1)
    f.line(*P(0, -2.9), *P(0, 3.3), FAINT, 1)

    # contours of f
    cont = {}
    for c, op in ((2, 0.55), (6, 1.0), (12, 0.55)):
        cont[c] = ellipse(c)
        f.path(cont[c], BLUE, 2.2 if c == 6 else 1.4, opacity=op)

    # the constraint x + y = 3
    line = [P(-0.2, 3.2), P(4.6, -1.6)]
    f.path(line, GREEN, 2.4)

    # optimum (2, 1): ∇f = (4, 4), ∇g = (1, 1)
    x0, y0 = 2.0, 1.0
    gf = (2 * x0, 4 * y0)
    f.arrow(*P(x0, y0), *P(x0 + GU * gf[0], y0 + GU * gf[1]), BLUE, 2.0, gap=4)
    f.arrow(*P(x0, y0), *P(x0 + GU * 1, y0 + GU * 1), AMBER, 2.8, gap=4)
    f.circle(*P(x0, y0), 4, fill=AMBER)

    # a crossing of f = 12 with the line: y = 1 − √2, x = 2 + √2, i.e. (3.414, −0.414)
    x1, y1 = 2 + math.sqrt(2), 1 - math.sqrt(2)
    g1 = (2 * x1, 4 * y1)
    n1 = math.hypot(*g1)
    L = GU * math.hypot(1, 1)            # same on-screen length as ∇g
    f.arrow(*P(x1, y1), *P(x1 + L * g1[0] / n1, y1 + L * g1[1] / n1), RED, 2.0, gap=4)
    f.circle(*P(x1, y1), 4, fill=RED)

    # labels
    f.label('x + y = 3', [(*P(0.2, 3.05), 'start'), (*P(0.35, 2.95), 'start')], GREEN, LABEL, weight=600)
    f.label('f = 2', [(*P(-0.75, 0.42), 'middle'), (*P(-0.7, -0.55), 'middle')], MUTED, SMALL)
    f.along(cont[6], 'f = 6', [0.36, 0.40, 0.33, 0.58], fill=BLUE, size=LABEL, weight=600)
    f.along(cont[12], 'f = 12', [0.38, 0.42, 0.34, 0.60], fill=MUTED, size=SMALL)
    # both gradient labels sit past the ∇f tip, outside the crowded band
    # between the f = 6 and f = 12 contours; colour ties each to its arrow
    ex, ey = P(x0 + GU * gf[0], y0 + GU * gf[1])
    f.label('∇f = (4, 4)', [(ex + 8, ey - 2, 'start')], BLUE, SMALL, mono=True)
    f.label('∇g = (1, 1)', [(ex + 8, ey + 11, 'start')], AMBER, SMALL, mono=True)
    f.label('both at the tangent point (2, 1)', [(ex + 8, ey + 24, 'start')], AMBER, SMALL)
    cx, cy = P(x1, y1)
    f.label('crossing: ∇f not parallel,', [(cx + 14, cy - 21, 'start')],
            RED, SMALL)
    f.label('slide along the line to go lower', [(cx + 14, cy - 9, 'start')],
            RED, SMALL)
    f.label('Optimum where a contour touches the constraint: ∇f = λ∇g, here λ = 4',
            [(280, 322, 'middle')], INK, SMALL)
    return f
