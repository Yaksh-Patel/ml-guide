"""54 model cheatsheet: predicted default rate as DTI moves past the training range.

Partial dependence on debt-to-income for the bake-off in "Eight models, one
problem": each fitted model (the "fixed" variant of each, from the topic's
code card) predicts all 4,000 test rows with DTI overwritten to one value,
and the curve is the mean prediction, on a 0.025 grid from 0 to 0.9. Training
DTI was uniform on [0, 0.45]; the new cohort sits on [0.45, 0.9]. "truth" is
the same average of the generating probability.

The numbers below were computed with scikit-learn 1.6.1 (seed 0) by running
the code card's make_loans/fixed models and this loop:

    for v in GRID: A = Xt.copy(); A[:, 3] = v; curve.append(m.predict_proba(A)[:, 1].mean())

They are pasted here because the figure build runs without scikit-learn.
At DTI 0.9: truth 0.657, logistic 0.652, MLP 0.524, random forest 0.180,
hist GBM 0.146; the trees are flat from 0.45 on, the prose's point.
"""
from figkit import Fig, BLUE, GREEN, AMBER, RED, PURPLE, FAINT, MUTED, BORD, LABEL, SMALL

TARGET = ('54-model-cheatsheet', 0)

GRID = [i * 0.025 for i in range(37)]
CURVES = {
    'truth': [0.047, 0.05, 0.053, 0.057, 0.061, 0.065, 0.07, 0.075, 0.081, 0.087, 0.094, 0.102, 0.111, 0.12, 0.131, 0.142, 0.155, 0.169, 0.184, 0.201, 0.219, 0.239, 0.26, 0.283, 0.307, 0.332, 0.359, 0.387, 0.415, 0.445, 0.475, 0.506, 0.537, 0.567, 0.598, 0.628, 0.657],
    'logistic': [0.046, 0.049, 0.053, 0.056, 0.06, 0.064, 0.069, 0.074, 0.079, 0.085, 0.092, 0.099, 0.108, 0.117, 0.127, 0.138, 0.151, 0.165, 0.18, 0.196, 0.215, 0.234, 0.255, 0.278, 0.302, 0.327, 0.354, 0.382, 0.411, 0.44, 0.471, 0.501, 0.532, 0.563, 0.593, 0.623, 0.652],
    'hist GBM': [0.053, 0.053, 0.055, 0.055, 0.058, 0.059, 0.06, 0.075, 0.075, 0.08, 0.084, 0.096, 0.108, 0.111, 0.113, 0.13, 0.14, 0.147, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146, 0.146],
    'random forest': [0.074, 0.071, 0.071, 0.071, 0.072, 0.072, 0.072, 0.079, 0.082, 0.085, 0.091, 0.098, 0.113, 0.117, 0.123, 0.131, 0.143, 0.157, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18, 0.18],
    'MLP': [0.045, 0.047, 0.05, 0.054, 0.057, 0.061, 0.065, 0.07, 0.075, 0.081, 0.087, 0.095, 0.103, 0.112, 0.121, 0.132, 0.145, 0.158, 0.172, 0.187, 0.204, 0.221, 0.239, 0.258, 0.278, 0.298, 0.318, 0.339, 0.36, 0.381, 0.402, 0.423, 0.444, 0.465, 0.485, 0.505, 0.524],
}
X0, Y0, X1, Y1 = 62, 30, 466, 200
EDGE = 0.45


def draw():
    f = Fig(560, 262, 'xtrap')
    p = f.plot_area(X0, Y0, X1, Y1, (0, 0.9), (0, 0.7))
    # the new-cohort region, beyond anything the models saw
    f.rect(p.X(EDGE), Y0 - 6, p.X(0.9) - p.X(EDGE), Y1 - Y0 + 6, fill=BORD, stroke='none',
           r=0, opacity=0.35)
    p.axes()
    for v in (0.2, 0.4, 0.6):
        f.text(X0 - 8, p.Y(v) + 3, f'{v:.1f}', FAINT, SMALL, anchor='end')
    for v in (0, 0.45, 0.9):
        f.text(p.X(v), Y1 + 14, f'{v:g}', FAINT, SMALL, anchor='middle')

    pts = {k: [(p.X(x), p.Y(y)) for x, y in zip(GRID, ys)] for k, ys in CURVES.items()}
    f.path(pts['truth'], GREEN, 7, opacity=0.3)
    f.path(pts['MLP'], PURPLE, 2)
    f.path(pts['random forest'], AMBER, 2)
    f.path(pts['hist GBM'], RED, 2.2)
    f.path(pts['logistic'], BLUE, 2)

    end = lambda k: pts[k][-1]
    lx, ly = end('logistic')
    f.label('logistic', [(lx + 8, ly + 3, 'start')], BLUE, LABEL, weight=600)
    tx, ty = pts['truth'][26]                       # DTI 0.65
    f.label('true rate', [(tx - 10, ty - 8, 'end'), (tx - 14, ty - 12, 'end')], GREEN, SMALL)
    f.label('MLP', [(end('MLP')[0] + 8, end('MLP')[1] + 3, 'start')], PURPLE, LABEL, weight=600)
    rx, ry = end('random forest')
    f.label('random forest', [(rx + 8, ry - 1, 'start'), (rx + 8, ry - 5, 'start')],
            AMBER, LABEL, weight=600)
    gx, gy = end('hist GBM')
    f.label('hist GBM', [(gx + 8, gy + 8, 'start'), (gx + 8, gy + 11, 'start')],
            RED, LABEL, weight=600)
    f.label('training data', [(p.X(EDGE / 2), Y0 + 12, 'middle')], MUTED, SMALL)
    f.label('new cohort', [(p.X(0.675), Y0 + 12, 'middle'), (p.X(0.675), Y1 - 8, 'middle')], MUTED, SMALL)
    f.label('debt-to-income →', [(X1 + 12, Y1 + 28, 'end')], FAINT, SMALL)
    f.label('predicted default rate', [(X0 + 8, Y0 - 12, 'start')], FAINT, SMALL)
    f.label('past the last training value, every tree model predicts a constant',
            [(280, 254, 'middle')], MUTED, SMALL)
    return f
