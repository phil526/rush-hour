"""Repaint parts of the generated rider's texture so that he matches the
ChatGPT character sheet more closely. Nothing here costs credits.

The generator worked from very small pictures (each turnaround figure is about
80 pixels wide on the sheet), so the clothes came out well but:

  * the face came out frowning, with small red eyes;
  * the front of the cap came out orange, with a smudge for a badge;
  * the Union flag on the backpack came out as red and green blocks.

This script paints those three things again, straight onto the texture, by
drawing them flat (as seen from the front or the back) and projecting the
drawing onto the model.

Usage: python3 tools/rider3d/paint.py <raw.glb> <work dir> <out texture.png>
(run paint_views.py first: it writes <work dir>/posmap.npz)
"""
import colorsys
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from meshio import load_mesh, raster
from paint_views import ortho, texture_of

SS = 4                    # the drawings are made 4x too big and shrunk, for smooth edges
PX = 2000                 # head drawing: pixels per metre
HX0, HX1, HY0, HY1 = -0.2, 0.2, 1.1, 1.5       # the head box, metres
BPX = 1000                # back drawing: pixels per metre
BX0, BX1, BY0, BY1 = -0.3, 0.3, 0.7, 1.5
PACK_Z = -0.13            # everything behind this (metres) between the shoulders and the hem is backpack

SKIN_LINE = (120, 52, 40)
BROW = (30, 19, 13)
EYE_WHITE = (250, 246, 238)
IRIS_DARK, IRIS = (34, 20, 13), (84, 50, 26)
CAP_RED = (208, 38, 44)


def inpaint(img, mask, sigma):
    """Fill the masked area of an RGB float image from its surroundings (normalised blur)."""
    w = 1.0 - mask
    num = np.stack([np.asarray(Image.fromarray((img[..., c] * w).astype(np.uint8)).filter(ImageFilter.GaussianBlur(sigma)), dtype=np.float64) for c in range(3)], axis=-1)
    den = np.asarray(Image.fromarray((w * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(sigma)), dtype=np.float64) / 255
    return num / np.maximum(den, 1e-3)[..., None]


def soft(mask_img, radius):
    return np.asarray(mask_img.filter(ImageFilter.GaussianBlur(radius)), dtype=np.float64) / 255


def face_decal(head):
    """RGBA drawing of the new face and cap badge, the same size as the flat head picture."""
    h, w = head.shape[:2]
    base = head.astype(np.float64)

    # 1. wipe the old eyes and frowning brows: fill that band of the face from the skin round it
    band = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(band)
    d.rounded_rectangle((280, 242, 520, 338), radius=40, fill=255)
    wipe = soft(band, 6)
    hard = np.asarray(band.filter(ImageFilter.MaxFilter(9)), dtype=np.float64) / 255
    # take colour only from lit skin: not from hair, the shadow under the cap, or the background
    r_, g_, b_ = base[..., 0], base[..., 1], base[..., 2]
    not_skin = ~((r_ > 150) & (r_ > g_ * 1.25) & (g_ > b_ * 1.1) & (g_ > 80) & (b_ < 170))
    skin = inpaint(base, np.maximum(hard, not_skin.astype(np.float64)), 30)
    # and the smudged cap badge: fill it with cap red
    badge_zone = Image.new('L', (w, h), 0)
    ImageDraw.Draw(badge_zone).ellipse((316, 84, 484, 172), fill=255)
    wipe_badge = soft(badge_zone, 5)

    rgb = base * (1 - wipe[..., None]) + skin * wipe[..., None]
    shade = np.clip(base.mean(axis=2, keepdims=True) / 150, 0.75, 1.05)
    rgb = rgb * (1 - wipe_badge[..., None]) + np.array(CAP_RED) * shade * wipe_badge[..., None]
    alpha = np.maximum(wipe, wipe_badge)

    # 2. the new features, drawn large and shrunk
    art = Image.new('RGBA', (w * SS, h * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(art)
    S = SS

    def ell(cx, cy, rx, ry, fill):
        d.ellipse(((cx - rx) * S, (cy - ry) * S, (cx + rx) * S, (cy + ry) * S), fill=fill)

    def stroke(points, widths, fill):
        """A tapering line through the points (quadratic curve through three, or a polyline)."""
        if len(points) == 3:
            (x0, y0), (x1, y1), (x2, y2) = points
            cx, cy = 2 * x1 - (x0 + x2) / 2, 2 * y1 - (y0 + y2) / 2      # control point so the curve passes through the middle one
            pts = [((1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x2, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y2) for t in np.linspace(0, 1, 60)]
        else:
            pts = points
        for i, (x, y) in enumerate(pts):
            t = i / (len(pts) - 1)
            r = (widths[0] * (1 - t) + widths[1] * t) / 2
            if len(widths) == 3:                                          # thick in the middle
                r = (widths[0] * (1 - t) ** 2 + widths[1] * 2 * t * (1 - t) + widths[2] * t * t) / 2
            ell(x, y, r, r, fill)

    mid = 399.5
    for side in (-1, 1):                       # -1 = the eye on the left of the picture
        ex, ey = mid + side * 69, 308
        mx = (lambda x: x) if side < 0 else (lambda x: 2 * mid - x)      # x is given for the picture-left eye and mirrored for the other
        # white of the eye, a little almond shaped
        ell(ex, ey, 33, 26, EYE_WHITE + (255,))
        # soft shadow under the upper lid
        ell(ex, ey - 17, 30, 9, (190, 170, 160, 110))
        # iris, pupil, glints: looking very slightly inwards
        ix = ex - side * 2
        ell(ix, ey + 1, 22.5, 22.5, IRIS_DARK + (255,))
        ell(ix, ey + 2, 18.5, 18.5, IRIS + (255,))
        ell(ix, ey + 8, 12, 9, (120, 74, 36, 255))                        # lighter lower iris, as painted eyes have
        ell(ix, ey + 1, 10.5, 10.5, (12, 8, 8, 255))
        ell(ix + 8, ey - 9, 6.5, 6.5, (255, 255, 255, 255))
        ell(ix - 8, ey + 10, 2.8, 2.8, (255, 255, 255, 230))
        # upper lash line and a faint lower lid
        stroke([(mx(296), ey - 4), (mx(330), ey - 29), (mx(365), ey - 6)], (5, 9, 6), BROW + (255,))
        stroke([(mx(302), ey + 13), (mx(331), ey + 27), (mx(360), ey + 14)], (2, 2.6, 2), (140, 78, 56, 170))
        # eyebrow: thick near the nose, arched, tapering to the temple
        stroke([(mx(375), 267), (mx(338), 249), (mx(287), 266)], (16, 14, 6), BROW + (255,))
    # a closed, lopsided smile over the old mouth (his left corner, on the right of the picture, sits higher)
    stroke([(352, 409), (398, 428), (450, 403)], (3.5, 5.5, 3.5), SKIN_LINE + (255,))
    stroke([(346, 404), (352, 410)], (3, 4), SKIN_LINE + (220,))
    stroke([(450, 403), (456, 396)], (4, 3), SKIN_LINE + (220,))
    # cap badge: a dark oval patch with a cream edge and a small roundel, as on the sheet
    ell(400, 128, 47, 28, (238, 224, 190, 255))
    ell(400, 128, 42, 23.5, (28, 26, 34, 255))
    ell(400, 128, 13, 13, (238, 224, 190, 255))
    ell(400, 128, 8.5, 8.5, (200, 36, 42, 255))

    art = art.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))
    a = np.asarray(art, dtype=np.float64)
    fa = a[..., 3:4] / 255
    rgb = rgb * (1 - fa) + a[..., :3] * fa
    alpha = np.maximum(alpha, fa[..., 0])

    # a little warmth in the cheeks
    blush = Image.new('L', (w, h), 0)
    bd = ImageDraw.Draw(blush)
    bd.ellipse((278, 345, 338, 385), fill=60)
    bd.ellipse((462, 345, 522, 385), fill=60)
    b = soft(blush, 12)
    rgb = rgb * (1 - b[..., None]) + np.array((214, 96, 78)) * b[..., None]
    alpha = np.maximum(alpha, b * 4).clip(0, 1)
    return np.concatenate([rgb, alpha[..., None] * 255], axis=-1)


def union_flag(w, h):
    s = 4
    im = Image.new('RGB', (w * s, h * s), (26, 42, 108))
    d = ImageDraw.Draw(im)
    W, H = w * s, h * s
    d.line((0, 0, W, H), fill=(245, 243, 238), width=int(H * 0.2)); d.line((0, H, W, 0), fill=(245, 243, 238), width=int(H * 0.2))
    d.line((0, 0, W, H), fill=(204, 32, 44), width=int(H * 0.07)); d.line((0, H, W, 0), fill=(204, 32, 44), width=int(H * 0.07))
    d.rectangle((W / 2 - H * 0.17, 0, W / 2 + H * 0.17, H), fill=(245, 243, 238)); d.rectangle((0, H / 2 - H * 0.17, W, H / 2 + H * 0.17), fill=(245, 243, 238))
    d.rectangle((W / 2 - H * 0.1, 0, W / 2 + H * 0.1, H), fill=(204, 32, 44)); d.rectangle((0, H / 2 - H * 0.1, W, H / 2 + H * 0.1), fill=(204, 32, 44))
    return im.resize((w, h), Image.LANCZOS)


def back_decal(back):
    """RGBA drawing for the back view: a navy backpack with the Union flag on it."""
    h, w = back.shape[:2]
    base = back.astype(np.float64)
    zone = Image.new('L', (w, h), 0)
    ImageDraw.Draw(zone).rounded_rectangle((176, 372, 424, 650), radius=46, fill=255)
    a = soft(zone, 7)
    lum = base.mean(axis=2, keepdims=True)
    lum = np.asarray(Image.fromarray(lum[..., 0].astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)), dtype=np.float64)[..., None]
    shade = np.clip(0.72 + (lum - 90) / 420, 0.6, 1.1)
    rows = np.linspace(1.08, 0.82, h)[:, None, None]                 # a little darker lower down
    navy = np.array((34, 52, 104)) * shade * rows
    rgb = base * (1 - a[..., None]) + navy * a[..., None]
    art = Image.fromarray(rgb.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(art)
    # the flag patch on the upper half, with a pale stitched border
    fw, fh = 150, 92
    fx, fy = (w - fw) // 2, 400
    d.rounded_rectangle((fx - 5, fy - 5, fx + fw + 5, fy + fh + 5), radius=6, fill=(226, 224, 216))
    art.paste(union_flag(fw, fh), (fx, fy))
    # lower pocket: a seam and a zip
    d.rounded_rectangle((208, 528, 392, 632), radius=18, outline=(18, 28, 62), width=4)
    d.line((218, 548, 382, 548), fill=(170, 176, 188), width=4)
    d.rectangle((372, 542, 384, 566), fill=(196, 200, 208))
    out = np.asarray(art.filter(ImageFilter.GaussianBlur(0.5)), dtype=np.float64)
    return np.concatenate([out, a[..., None] * 255], axis=-1)


def project(tex, P, N, M, decal, x0, y1, px, zbuf, back=False, tol=0.012, facing=0.12):
    """Blend a flat drawing onto the texels that the drawing's view can see."""
    h, w = decal.shape[:2]
    sx = -1.0 if back else 1.0
    u = (sx * P[..., 0] - x0) * px
    v = (y1 - P[..., 1]) * px
    depth = P[..., 2] * sx
    ok = M & (u >= 0) & (u < w - 1) & (v >= 0) & (v < h - 1) & (N[..., 2] * sx > facing)
    ui, vi = np.clip(u.astype(int), 0, w - 1), np.clip(v.astype(int), 0, h - 1)
    ok &= depth >= zbuf[vi, ui] - tol
    # bilinear sample of the drawing
    fu, fv = (u - ui)[..., None], (v - vi)[..., None]
    u1, v1 = np.clip(ui + 1, 0, w - 1), np.clip(vi + 1, 0, h - 1)
    s = (decal[vi, ui] * (1 - fu) * (1 - fv) + decal[vi, u1] * fu * (1 - fv) + decal[v1, ui] * (1 - fu) * fv + decal[v1, u1] * fu * fv)
    a = (s[..., 3:4] / 255) * ok[..., None]
    # fade out on surfaces that turn away from the view, so there is no hard edge
    a *= np.clip((N[..., 2:3] * sx - facing) / 0.25, 0, 1)
    return tex * (1 - a) + s[..., :3] * a, a[..., 0]


def recolour_cap(tex, P, M, forehead_z):
    """The front of the cap came out orange: make it the same red as the rest."""
    r, g, b = tex[..., 0] / 255, tex[..., 1] / 255, tex[..., 2] / 255
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    hue = np.degrees(np.arctan2(np.sqrt(3) * (g - b), 2 * r - g - b)) % 360
    forehead = (np.abs(P[..., 0]) < 0.1) & (P[..., 1] < 1.41) & (P[..., 2] < forehead_z + 0.012) & (P[..., 2] > 0)
    orange = M & (P[..., 1] > 1.392) & (hue > 9) & (hue < 48) & (sat > 0.55) & (mx > 0.45) & ~forehead
    amount = np.clip((hue - 9) / 8, 0, 1) * orange                   # ease in, so red stays untouched
    target = np.array(colorsys.hsv_to_rgb(358 / 360, 0.82, 1.0))
    val = (mx * 0.86)[..., None]
    new = target * val * 255
    a = amount[..., None]
    return tex * (1 - a) + new * a, orange


def dilate(tex, covered, changed, rounds=6):
    """Spread colours a few texels beyond the edges of the painted areas, so no old colour shows at seams."""
    tex = tex.copy()
    known = covered.copy()
    near = np.asarray(Image.fromarray((changed * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * rounds + 3)), dtype=np.uint8) > 0
    for _ in range(rounds):
        acc = np.zeros_like(tex)
        cnt = np.zeros(known.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            k = np.roll(known, (dy, dx), axis=(0, 1))
            acc += np.roll(tex, (dy, dx), axis=(0, 1)) * k[..., None]
            cnt += k
        grow = (~known) & (cnt > 0) & near
        tex[grow] = acc[grow] / cnt[grow][..., None]
        known |= grow
    return tex


def main():
    src, work, out = sys.argv[1], sys.argv[2], sys.argv[3]
    pos, nrm, uv, tri, js, blob = load_mesh(src)
    tex0 = np.asarray(texture_of(js, blob), dtype=np.float64)
    pm = np.load(f'{work}/posmap.npz')
    P, N, M = pm['attr'][..., :3].astype(np.float64), pm['attr'][..., 3:].astype(np.float64), pm['mask']

    _, z0 = ortho(pos, uv, tri, tex0.astype(np.uint8), HX0, HX1, HY0, HY1, PX)
    forehead_z = float(z0[235, 400])                       # the skin just under the cap's peak
    print('forehead z', round(forehead_z, 4))
    tex, cap = recolour_cap(tex0, P, M, forehead_z)
    texu8 = tex.clip(0, 255).astype(np.uint8)

    head, zf = ortho(pos, uv, tri, texu8, HX0, HX1, HY0, HY1, PX)
    decal = face_decal(head)
    Image.fromarray(decal.clip(0, 255).astype(np.uint8)).save(f'{work}/face-decal.png')
    tex, a1 = project(tex, P, N, M, decal, HX0, HY1, PX, zf)

    back, zb = ortho(pos, uv, tri, texu8, BX0, BX1, BY0, BY1, BPX, back=True)
    bdecal = back_decal(back)
    tex, a2 = project(tex, P, N, M, bdecal, BX0, BY1, BPX, zb, back=True, facing=0.05)

    # the sides of the backpack kept some of the generator's green, yellow and red blocks: make them navy too
    r, g, b = tex[..., 0], tex[..., 1], tex[..., 2]
    mxc, mnc = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    hue = np.degrees(np.arctan2(np.sqrt(3) * (g - b), 2 * r - g - b)) % 360
    sat = (mxc - mnc) / np.maximum(mxc, 1)
    pack = M & (np.abs(P[..., 0]) < 0.17) & (P[..., 1] > 0.84) & (P[..., 1] < 1.19) & (P[..., 2] < PACK_Z) & (a2 < 0.5)
    odd = pack & (sat > 0.3) & (((hue > 40) & (hue < 195)) | (((hue < 20) | (hue > 300)) & (P[..., 2] < PACK_Z - 0.03)))
    shade = np.clip(0.75 + (mxc - 110) / 500, 0.6, 1.05)[..., None]
    tex = np.where(odd[..., None], np.array((34, 52, 104)) * shade, tex)
    print('backpack side texels made navy', int(odd.sum()))
    changed = cap | (a1 > 0.01) | (a2 > 0.01) | odd
    tex = dilate(tex, M, changed)
    final = tex.clip(0, 255).astype(np.uint8)
    Image.fromarray(final).save(out)
    print('texels changed: cap', int(cap.sum()), 'face', int((a1 > 0.01).sum()), 'backpack', int((a2 > 0.01).sum()))

    # pictures of the result, flat and unlit
    img, _ = ortho(pos, uv, tri, final, HX0, HX1, HY0, HY1, PX)
    Image.fromarray(img).save(f'{work}/head-front-painted.png')
    img, _ = ortho(pos, uv, tri, final, BX0, BX1, BY0, BY1, BPX, back=True)
    Image.fromarray(img).save(f'{work}/back-painted.png')


if __name__ == '__main__':
    main()
