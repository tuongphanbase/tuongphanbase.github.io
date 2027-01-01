# Chuẩn hoá ô chữ: xám, nét đen nền trắng, giãn tương phản, cắt sát nét, đệm vuông, 48x48.
import numpy as np
from PIL import Image
S = 48
def otsu(g):
    h = np.bincount(g.ravel(), minlength=256).astype(np.float64); tot = g.size
    s = (np.arange(256) * h).sum(); sb = wb = 0; best = 0; th = 127
    for t in range(256):
        wb += h[t]
        if not wb: continue
        wf = tot - wb
        if not wf: break
        sb += t * h[t]; mb = sb / wb; mf = (s - sb) / wf
        bt = wb * wf * (mb - mf) ** 2
        if bt > best: best = bt; th = t
    return th
def norm(rgb):
    a = np.asarray(rgb, dtype=np.float32)
    g = (a[..., 0] * 299 + a[..., 1] * 587 + a[..., 2] * 114) / 1000
    gi = g.astype(np.uint8); th = otsu(gi)
    if (gi <= th).sum() > gi.size / 2: g = 255 - g; gi = 255 - gi; th = 255 - th  # nét sáng trên nền tối
    ink = gi <= th
    fg = g[ink].mean() if ink.any() else 0.0
    bg = g[~ink].mean() if (~ink).any() else 255.0
    g = np.clip((g - fg) / max(1.0, bg - fg), 0, 1) * 255
    ys, xs = np.nonzero(ink)
    if len(ys):
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        g = g[y0:y1, x0:x1]
    h, w = g.shape; side = max(h, w) + 4
    sq = np.full((side, side), 255, np.float32)
    sq[(side - h) // 2:(side - h) // 2 + h, (side - w) // 2:(side - w) // 2 + w] = g
    return np.asarray(Image.fromarray(sq.astype(np.uint8)).resize((S, S), Image.BILINEAR), dtype=np.uint8)
