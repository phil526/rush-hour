# Paint out the tick-shaped side marks on the trainers (they looked like a real brand's mark).
import sys
import numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
a = np.array(im).astype(np.int32)
boxes = [(946, 1284, 976, 1312), (1132, 1280, 1157, 1306), (1667, 1284, 1695, 1313)]
for x0, y0, x1, y1 in boxes:
    reg = a[y0:y1, x0:x1]
    r, g, b = reg[..., 0], reg[..., 1], reg[..., 2]
    purple = (g < r * 0.8) & (b > g * 1.15)
    # grow the mask by 2 pixels to take the soft edge with it
    m = purple.copy()
    for _ in range(2):
        p = np.pad(m, 1)
        m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    keep = reg[~m]
    fill = np.median(keep, axis=0) if len(keep) else np.array([232, 218, 208])
    # fill each masked pixel from the nearest unmasked pixel on its row where there is one, else the median
    out = reg.copy()
    for yy in range(reg.shape[0]):
        row = m[yy]
        if not row.any(): continue
        xs = np.where(~row)[0]
        for xx in np.where(row)[0]:
            out[yy, xx] = reg[yy, xs[np.argmin(np.abs(xs - xx))]] * 0.5 + fill * 0.5 if len(xs) else fill
    a[y0:y1, x0:x1] = out
res = Image.fromarray(a.astype(np.uint8))
# soften just the patched boxes
for x0, y0, x1, y1 in boxes:
    patch = res.crop((x0 - 2, y0 - 2, x1 + 2, y1 + 2)).filter(ImageFilter.GaussianBlur(1.2))
    res.paste(patch, (x0 - 2, y0 - 2))
res.save(dst)
