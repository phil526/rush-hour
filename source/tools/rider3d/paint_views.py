"""Step 1 of repainting: flat (orthographic) pictures of the generated model
with its texture, used to decide where the new face, cap colour and flag go.

Usage: python3 tools/rider3d/paint_views.py <raw.glb> <out dir>
Writes head-front.png (x: -0.2..0.2, y: 1.1..1.5) and back.png (whole back), plus posmap.npz
(for each texel of the texture: the 3D point and normal it covers).
"""
import io
import sys

import numpy as np
from PIL import Image

from meshio import load_mesh, raster


def texture_of(js, blob):
    v = js['bufferViews'][js['images'][0]['bufferView']]
    s = v.get('byteOffset', 0)
    return Image.open(io.BytesIO(blob[s:s + v['byteLength']])).convert('RGB')


def ortho(pos, uv, tri, tex, x0, x1, y0, y1, px, back=False):
    """Front (or back) orthographic view of the box x0..x1, y0..y1 at `px` pixels per metre."""
    w, h = int((x1 - x0) * px), int((y1 - y0) * px)
    sx = -1 if back else 1
    xy = np.stack([(sx * pos[:, 0] - x0) * px, (y1 - pos[:, 1]) * px], axis=1)
    depth = pos[:, 2] * (-1 if back else 1)
    attr, mask, zbuf = raster(xy[tri], uv[tri], w, h, depth[tri])
    th, tw = tex.shape[:2]
    u = np.clip((attr[..., 0] * tw).astype(int), 0, tw - 1)
    v = np.clip((attr[..., 1] * th).astype(int), 0, th - 1)
    img = tex[v, u]
    img[~mask] = (223, 227, 234)
    return img.astype(np.uint8), zbuf


def main():
    src, out = sys.argv[1], sys.argv[2]
    pos, nrm, uv, tri, js, blob = load_mesh(src)
    tex = np.asarray(texture_of(js, blob))
    print('verts', len(pos), 'tris', len(tri), 'uv range', uv.min(0), uv.max(0), 'tex', tex.shape)
    img, _ = ortho(pos, uv, tri, tex, -0.2, 0.2, 1.1, 1.5, 2000)
    Image.fromarray(img).save(f'{out}/head-front.png')
    img, _ = ortho(pos, uv, tri, tex, -0.3, 0.3, 0.7, 1.5, 1000, back=True)
    Image.fromarray(img).save(f'{out}/back.png')
    # texel -> 3D point and normal
    th, tw = tex.shape[:2]
    uvpx = np.stack([uv[:, 0] * tw, uv[:, 1] * th], axis=1)
    attr, mask, _ = raster(uvpx[tri], np.concatenate([pos, nrm], axis=1)[tri], tw, th)
    np.savez_compressed(f'{out}/posmap.npz', attr=attr.astype(np.float32), mask=mask)
    print('texels covered', mask.mean())


if __name__ == '__main__':
    main()
