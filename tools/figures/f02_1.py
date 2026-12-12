"""02 probability: Student's t (ν = 4, i.e. n = 5) against the standard normal.

Both curves are true densities on one scale, computed here (t from its
closed form via lgamma). The amber shading is the t mass beyond ±1.96,
which is 12.2% rather than the 5% a normal would promise; the amber dashed
lines are the t's own 95% cut-offs at ±2.776. Those numbers match the
critical-value table and the "about 88% coverage" claim in the topic's
Student's t card (1 − 0.1216 = 0.8784).
"""
import math
from figkit import Fig, BLUE, AMBER, FAINT, MUTED, LABEL, SMALL

TARGET = ('02-probability', 1)

NU = 4
T_CRIT = 2.776      # t_{0.975, 4}
Z_CRIT = 1.96


def normal_pdf(x):
    return math.exp(-0.5 * x * x) / math.sqrt(2 * math.pi)


def t_pdf(x, nu=NU):
    c = math.exp(math.lgamma((nu + 1) / 2) - math.lgamma(nu / 2)) / math.sqrt(nu * math.pi)
    return c * (1 + x * x / nu) ** (-(nu + 1) / 2)


def draw():
    f = Fig(560, 262, 'tdist')
    p = f.plot_area(40, 40, 512, 200, (-5, 5), (0, 0.42))

    # shaded t tails beyond ±1.96: the mass a z-interval silently gives away
    for sgn in (1, -1):
        xs = [Z_CRIT + (5 - Z_CRIT) * i / 60 for i in range(61)]
        top = [(p.X(sgn * x), p.Y(t_pdf(x))) for x in xs]
        poly = top + [(p.X(sgn * 5), p.Y(0)), (p.X(sgn * Z_CRIT), p.Y(0))]
        d = 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in poly) + ' z'
        f.raw(f'<path d="{d}" fill="{AMBER}" opacity="0.22" stroke="none"/>', poly + [poly[0]])

    p.axes(xlabel='standardised mean →', ylabel='density')

    # critical values: normal at ±1.96, t(4) at ±2.776
    for v, col in ((Z_CRIT, BLUE), (T_CRIT, AMBER)):
        for sgn in (1, -1):
            x = p.X(sgn * v)
            f.line(x, p.Y(0), x, p.Y(0.13), col, 1.2, dash='3 4')

    n = p.curve(normal_pdf, BLUE, n=200)
    t = p.curve(t_pdf, AMBER, width=2.6, n=200)

    # labels last
    for v, col, s in ((Z_CRIT, BLUE, '1.96'), (T_CRIT, AMBER, '2.78')):
        f.label(s, [(p.X(v), p.Y(0) + 15, 'middle')], col, SMALL, mono=True)
        f.label('−' + s, [(p.X(-v), p.Y(0) + 15, 'middle')], col, SMALL, mono=True)
    f.along(n, 'normal', [0.57, 0.6, 0.54], fill=BLUE, size=LABEL, weight=600)
    f.label('t, ν = 4  (n = 5)', [(p.X(-1.75), p.Y(0.15), 'end'), (p.X(-1.9), p.Y(0.12), 'end')],
            AMBER, LABEL, weight=600)
    f.label('12.2% of t beyond ±1.96', [(p.X(3.6), p.Y(0.16), 'middle'),
                                         (p.X(3.8), p.Y(0.19), 'middle')], AMBER, SMALL)
    f.label('n = 5: the 95% cut-off moves from ±1.96 out to ±2.78',
            [((p.x0 + p.x1) / 2, 252, 'middle')], AMBER, SMALL, mono=True)
    return f
