"""explainability: impurity (MDI) importance against held-out permutation
importance for the same forest, with a random row id among the features.

The numbers are the output of the topic's own "In code" card (minus the SHAP
lines): five real features and row_id = a permutation of 0..n-1, n = 4000,
numpy default_rng(0), 70/30 train_test_split(random_state=0),
RandomForestClassifier(200, random_state=0), permutation_importance on the
test rows with n_repeats=20, random_state=0 (default scoring: accuracy).
Computed with scikit-learn 1.6.1, numpy 2.0.2 (test accuracy 0.669):

    feature   impurity  permutation
    x_cont      0.4121      +0.0459
    row_id      0.3529      +0.0063
    cat5        0.1042      +0.0414
    flag_a      0.0528      +0.0418
    flag_b      0.0483      +0.0359
    flag_c      0.0296      +0.0141

They are hard-coded because build.py runs under CI's plain python3, which has
no scikit-learn. The prose quotes the same run: row_id takes 0.353 of the
impurity total, second of six, and +0.006 on held-out permutation, last.

Both panels list the features in the same order (impurity, descending), and
each has its own scale: impurity shares sum to 1, permutation values are
accuracy drops. The row id is amber, the thing to look at.

Motion (one 9s clock): the impurity bars grow in, then the permutation bars,
hold, fade, repeat. Reduced motion shows the 6s frame: everything drawn.
"""
from figkit import Fig, Anim, BLUE, AMBER, INK, MUTED, FAINT, LABEL, SMALL, TINY

TARGET = ('explain', 0)

ROWS = [('x_cont', 0.4121, 0.0459),
        ('row_id', 0.3529, 0.0063),
        ('cat5', 0.1042, 0.0414),
        ('flag_a', 0.0528, 0.0418),
        ('flag_b', 0.0483, 0.0359),
        ('flag_c', 0.0296, 0.0141)]

T = 9.0
FADE = 8.2
STILL = 6.0
Y0, PITCH, BH = 62, 26, 14          # first bar top, row pitch, bar height
BAR_W = 168                          # canvas units for each panel's full scale


def panel(f, A, x0, vmax, col_idx, t0, fmt, ticks):
    """Bars for one panel, growing from x0 between t0 and t0 + ~1.4s."""
    n = len(ROWS)
    y_end = Y0 + (n - 1) * PITCH + BH
    for i, row in enumerate(ROWS):
        name, v = row[0], row[col_idx]
        w = BAR_W * v / vmax
        y = Y0 + i * PITCH
        col = AMBER if name == 'row_id' else BLUE
        ts, te = t0 + 0.08 * i, t0 + 0.08 * i + 1.0
        grow = A.attr('width', [(0, 0), (ts, 0), (te, f'{w:.1f}'), (FADE, f'{w:.1f}'),
                                (FADE + 0.5, 0), (T, 0)], spline=True)
        f.raw(f'<rect x="{x0:.1f}" y="{y:.1f}" width="{w:.1f}" height="{BH}" rx="2" fill="{col}" '
              f'opacity="{1 if name == "row_id" else 0.8}">{grow}</rect>',
              pts=[(x0, y), (x0 + w, y), (x0 + w, y + BH), (x0, y + BH), (x0, y)])
        show = A.attr('opacity', [(0, 0), (te - 0.2, 0), (te + 0.2, 1), (FADE, 1),
                                  (FADE + 0.3, 0), (T, 0)])
        f.raw(f'<g>{show}')
        f.text(x0 + w + 5, y + BH / 2 + SMALL * 0.33, fmt(v), AMBER if name == 'row_id' else INK,
               SMALL, mono=True, weight=600 if name == 'row_id' else None)
        f.raw('</g>')
    # baseline and a scale under it
    f.line(x0, Y0 - 6, x0, y_end + 6, FAINT, 1)
    ya = y_end + 14
    f.line(x0, ya, x0 + BAR_W, ya, FAINT, 1)
    for tv in ticks:
        tx = x0 + BAR_W * tv / vmax
        f.line(tx, ya, tx, ya + 4, FAINT, 1)
        f.text(tx, ya + 14, f'{tv:g}', FAINT, TINY, 'middle', mono=True)


def draw():
    f = Fig(560, 262, 'xi')
    A = Anim(T)
    f.still = STILL

    LX, RX = 74, 330                       # bar origins of the two panels
    for i, (name, _, _) in enumerate(ROWS):
        y = Y0 + i * PITCH + BH / 2 + LABEL * 0.33
        hot = name == 'row_id'
        f.text(LX - 8, y, name, AMBER if hot else MUTED, LABEL if hot else SMALL, 'end', mono=True,
               weight=600 if hot else None)

    panel(f, A, LX, 0.45, 1, 0.4, lambda v: f'{v:.3f}', (0, 0.2, 0.4))
    panel(f, A, RX, 0.05, 2, 2.2, lambda v: f'+{v:.3f}', (0, 0.02, 0.04))

    f.text(LX, 22, 'Impurity (MDI), train', BLUE, LABEL, weight=600)
    f.text(LX, 38, 'share of total impurity decrease', MUTED, SMALL)
    f.text(RX, 22, 'Permutation, test', BLUE, LABEL, weight=600)
    f.text(RX, 38, 'accuracy drop when the column is shuffled', MUTED, SMALL)

    f.label('row_id is 2nd of six on impurity and last on held-out permutation: its splits only fit training noise',
            [(280, 252, 'middle')], MUTED, SMALL)
    return f
