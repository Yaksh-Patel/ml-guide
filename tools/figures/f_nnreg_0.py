"""deep-net normalisation: which slice of a (batch × features) activation
matrix BatchNorm and LayerNorm take their mean and variance over.

Both panels are the same 4 × 6 grid: rows are the samples in a batch,
columns are features. BatchNorm's statistics come from one column (one
feature, across every sample in the batch), so a row's output depends on the
other rows and the layer needs running averages at inference. LayerNorm's
come from one row (one sample, across its features), so a single row is
enough and training and inference compute the same thing. This is what the
topic's code card prints: the BN output for a fixed row changes with the
batch in train mode, the LN output does not.

History: new in v2 (chunk 5), drawn for the new nnreg topic.
"""
from figkit import Fig, AMBER, BLUE, RED, GREEN, INK, FAINT, MUTED, SURF, BORD, LABEL, SMALL, TINY

TARGET = ('nnreg', 0)

ROWS, COLS = 4, 6
CW, CH = 28, 22          # cell size
GY = 58                  # grid top


def grid(f, gx, hl_col=None, hl_row=None, col=AMBER):
    for r in range(ROWS):
        for c in range(COLS):
            on = (c == hl_col) or (r == hl_row)
            f.rect(gx + c * CW + 1, GY + r * CH + 1, CW - 2, CH - 2,
                   fill=col if on else SURF, stroke=col if on else BORD, r=2,
                   opacity=0.55 if on else None)
    if hl_col is not None:     # outline the slice the statistics come from
        f.rect(gx + hl_col * CW - 1, GY - 3, CW + 2, ROWS * CH + 6, fill='none', stroke=col, r=4, width=2)
    if hl_row is not None:
        f.rect(gx - 3, GY + hl_row * CH - 1, COLS * CW + 6, CH + 2, fill='none', stroke=col, r=4, width=2)


def draw():
    f = Fig(560, 262, 'nr')
    W = COLS * CW
    panels = [(66, 'BatchNorm', AMBER, dict(hl_col=2),
               ['mean and variance of one feature,', 'taken down the batch'],
               RED, ['needs the other rows: train ≠ eval,', 'unusable at batch size 1']),
              (346, 'LayerNorm', BLUE, dict(hl_row=1),
               ['mean and variance of one sample,', 'taken across its features'],
               GREEN, ['one row is enough: train = eval,', 'any batch size, any length'])]
    for gx, name, col, hl, how, ccol, cons in panels:
        grid(f, gx, col=col, **hl)
        cx = gx + W / 2
        f.label(name, [(cx, 24, 'middle')], col, LABEL, weight=600)
        f.label('features →', [(cx, 46, 'middle')], FAINT, SMALL)
        f.label('batch ↓', [(gx - 8, GY + ROWS * CH / 2 + 3, 'end')], FAINT, SMALL)
        y = GY + ROWS * CH + 22
        for i, s in enumerate(how):
            f.label(s, [(cx, y + i * 13, 'middle')], MUTED, SMALL)
        for i, s in enumerate(cons):
            f.label(s, [(cx, y + 36 + i * 13, 'middle')], ccol, SMALL, weight=600)

    f.label('Same formula, (x − μ) / σ, then γ and β: only the slice that supplies μ and σ differs.',
            [(280, 250, 'middle')], INK, SMALL)
    return f
