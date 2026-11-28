"""Rush Hour: the coin and the four power-up tokens, from art/sheets/rushhour_sheet_02_bmx_powerups.jpg
(tokens) and _07_obstacles.jpg (the bicycle coin).

Run:  .venv/bin/python tools/blender/make_pickups.py [--render]
Makes ONE kit: assets/blender/ldn_kit_pickups.blend and assets/models/ldn_kit_pickups.glb with
LDN_Pickup_Coin, _Rush, _Magnet, _Shield and _Double. Each is a disc standing upright with its two
faces towards +Y and -Y (the rider), origin at its centre, so the game can spin it about the vertical.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from ldn_common import reset_scene, save_and_export, ROOT  # noqa: E402
import ldn_kit as k  # noqa: E402

M = {}


def mat(name, colour, rough=0.35, **kw):
    if name not in M:
        M[name] = k.mat(name, colour, rough, **kw)
    return M[name]


def both(parts, fn):
    """Put the same raised detail on both faces."""
    for facing in ('-Y', '+Y'):
        fn(facing, -1 if facing == '-Y' else 1)


def coin():
    """The coin (0.11.0): a chunky polished gold piece, as on sheet 07. A raised, rounded rim round a sunken,
    very slightly domed field, and a bicycle standing out of each face in ridged relief. The shapes are cut so
    that light slides over them as the coin spins: the game draws it with a polished-gold matcap made by
    make_matcap.py, which needs soft curves on the rim and flat facets on the bicycle."""
    import bmesh
    import bpy
    from mathutils import Vector
    gold = mat('CoinGold', 0xF7B81E, 0.18, metallic=1.0)
    deep = mat('CoinGoldDeep', 0xE08A0A, 0.3, metallic=1.0)
    pale = mat('CoinGoldPale', 0xFFE27A, 0.15, metallic=1.0)
    seg = 24
    # half the coin's outline from the middle of a face out to the edge: (radius, height above the mid plane, material)
    # the field is a very shallow dome, not a flat plate: a flat plate would be one flat colour under the matcap
    outline = [(0.0, 0.036, 1), (0.17, 0.032, 1), (0.285, 0.024, 1), (0.305, 0.03, 0), (0.325, 0.046, 0), (0.348, 0.052, 0), (0.385, 0.042, 0), (0.4, 0.018, 0), (0.4, 0.0, 0)]
    bm = bmesh.new()
    rings = {}
    for s in (1, -1):
        for i, (r, h, _) in enumerate(outline):
            if r == 0:
                rings[(s, i)] = [bm.verts.new((0, s * h, 0))]
            elif h == 0 and s == -1:
                rings[(s, i)] = rings[(1, i)]
            else:
                rings[(s, i)] = [bm.verts.new((r * math.cos(a), s * h, r * math.sin(a))) for a in (2 * math.pi * k_ / seg for k_ in range(seg))]
        for i in range(len(outline) - 1):
            a, b, m = rings[(s, i)], rings[(s, i + 1)], outline[i][2]
            for k_ in range(seg):
                n = (k_ + 1) % seg
                vs = [a[0], b[k_], b[n]] if len(a) == 1 else [a[k_], b[k_], b[n], a[n]]
                f = bm.faces.new(vs if s == 1 else vs[::-1])
                f.material_index = m
                f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    # the bicycle: every tube and both wheels are ridges, a sloping facet each side of a sharp crest, so each one
    # catches a different light. They start below the field (so nothing floats) and stop at the height of the rim.
    base, crest = 0.02, 0.052
    relief = []

    def face(s, pts):
        """A facet of the relief on face `s`, from (x, z, height) corners, turned to look out of the coin."""
        f = bm.faces.new([bm.verts.new((x, s * h, z)) for x, z, h in pts])
        f.normal_update()
        if f.normal.y * s < 0:
            f.normal_flip()
        f.material_index = 2
        f.smooth = False
        relief.append(f)

    def tube(s, p, q, w=0.021):
        p, q = Vector(p), Vector(q)
        d = (q - p).normalized()
        n = Vector((-d.y, d.x))
        a1, a2, b1, b2, tp, tq = p - n * w, p + n * w, q - n * w, q + n * w, p - d * w, q + d * w
        P, Q = (p.x, p.y, crest), (q.x, q.y, crest)
        low = lambda v: (v.x, v.y, base)
        face(s, [low(a1), low(b1), Q, P])
        face(s, [low(b2), low(a2), P, Q])
        for u, v, top in ((a2, tp, P), (tp, a1, P), (b1, tq, Q), (tq, b2, Q)):
            face(s, [low(u), low(v), top])

    def wheel(s, c, r, w=0.023, n=14):
        for k_ in range(n):
            a0, a1 = 2 * math.pi * k_ / n, 2 * math.pi * (k_ + 1) / n
            at = lambda rad, a, h: (c[0] + rad * math.cos(a), c[1] + rad * math.sin(a), h)
            face(s, [at(r - w, a0, base), at(r - w, a1, base), at(r, a1, crest), at(r, a0, crest)])
            face(s, [at(r, a0, crest), at(r, a1, crest), at(r + w, a1, base), at(r + w, a0, base)])

    back, front, crank, seat, head = (-0.14, -0.062), (0.14, -0.062), (-0.015, -0.062), (-0.06, 0.088), (0.094, 0.088)
    for s in (1, -1):
        wheel(s, back, 0.1)
        wheel(s, front, 0.1)
        for p, q in ((back, crank), (back, seat), (crank, seat), (seat, head), (crank, head), (head, front),
                     (seat, (-0.07, 0.13)), ((-0.112, 0.136), (-0.036, 0.136)),          # seat post and saddle
                     (head, (0.084, 0.13)), ((0.058, 0.142), (0.136, 0.126))):             # stem and handlebar
            tube(s, p, q)
    me = bpy.data.meshes.new('LDN_Pickup_Coin')
    bm.to_mesh(me)
    bm.free()
    for m in (gold, deep, pale):
        me.materials.append(m)
    me.set_sharp_from_angle(angle=math.radians(40))      # the rim stays round; the step down to the field is a crisp line
    obj = bpy.data.objects.new('LDN_Pickup_Coin', me)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def token(parts, colour, name):
    base = mat(name + 'Token', colour, 0.3)
    lightc = lighter(colour, 0.35)
    parts.append(k.cyl('disc', 0.47, 0.05, (0, 0, 0), mat(name + 'TokenDeep', lighter(colour, -0.25), 0.35), 'Y', verts=22))
    parts.append(k.torus('rim', 0.455, 0.065, (0, 0, 0), base, 'Y', 22, 6))
    for facing in ('-Y', '+Y'):
        parts.append(k.disc('field', facing, (0, 0), 0.4, 0.027, mat(name + 'TokenLight', lightc, 0.3), 18))


def lighter(c, f):
    ch = [(c >> 16) & 255, (c >> 8) & 255, c & 255]
    ch = [int(v + (255 - v) * f) if f > 0 else int(v * (1 + f)) for v in ch]
    return (ch[0] << 16) | (ch[1] << 8) | ch[2]


def top_half(obj, z):
    """Keep only what is above height z, and close the cut."""
    import bmesh
    bm = bmesh.new(); bm.from_mesh(obj.data)
    cut = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z - obj.location.z), plane_no=(0, 0, -1), clear_outer=True)
    edges = [e for e in cut['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
    bmesh.ops.edgeloop_fill(bm, edges=edges)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data); bm.free()
    return obj


def turned(name, parts, angle, scale=1.0):
    """Join icon parts, lean them over about the token's axis (Y) and size them."""
    import bpy
    o = k.join(name, parts, (0, 0, 0))
    o.rotation_euler = (0, angle, 0)
    o.scale = (scale, scale, scale)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return o


def rush():
    """Orange token: a rocket on a flame."""
    p = []
    token(p, 0xFF7A1A, 'Rush')
    white, red, blue = mat('RocketWhite', 0xF4F2EC), mat('RocketRed', 0xE0261E), mat('RocketBlue', 0x2B8FE0)
    r = [k.ball('body', (0.115, 0.1, 0.2), (0, 0, 0.03), white, 12, 8),
         k.cyl('nose', 0.085, 0.14, (0, 0, 0.22), red, r2=0.01, verts=10),
         k.ball('flame', (0.075, 0.07, 0.15), (0, 0, -0.23), mat('Flame', 0xFFD23A, 0.3, emission=1.0), 8, 5),
         k.ball('flame_in', (0.045, 0.075, 0.09), (0, 0, -0.2), mat('FlameHot', 0xFF7A1A, 0.3, emission=1.0), 6, 4)]
    for sy in (-1, 1):
        r.append(k.ball('window', (0.05, 0.03, 0.05), (0, sy * 0.085, 0.07), blue, 8, 4))
    for sx in (-1, 1):
        r.append(k.box('fin', (0.11, 0.05, 0.14), (sx * 0.12, 0, -0.1), red, 0.015, rot=(0, sx * 0.5, 0)))
    p.append(turned('rocket', r, -0.6, 1.55))
    return k.join('LDN_Pickup_Rush', p)


def magnet():
    """Blue token: a red horseshoe magnet with white tips."""
    p = []
    token(p, 0x1E78E0, 'Magnet')
    red, white = mat('MagnetRed', 0xE0261E), mat('MagnetWhite', 0xF4F2EC)
    m = []
    R, r = 0.19, 0.085
    pts = [(R * math.cos(math.radians(a)), 0, -0.02 + R * math.sin(math.radians(a))) for a in range(180, 361, 30)]
    for a, b in zip(pts, pts[1:]):
        m.append(k.tube('bend', a, b, r, red, 8))
        m.append(k.ball('joint', r, b, red, 8, 4))
    for sx in (-1, 1):
        m.append(k.tube('leg', (sx * R, 0, -0.02), (sx * R, 0, 0.12), r, red, 8))
        m.append(k.tube('tip', (sx * R, 0, 0.12), (sx * R, 0, 0.24), r * 1.02, white, 8))
    p.append(turned('magnet', m, 0.5))
    return k.join('LDN_Pickup_Magnet', p)


def shield():
    """Green token: a white cycle helmet."""
    p = []
    token(p, 0x3DB83A, 'Shield')
    white, dark = mat('HelmetWhite', 0xF4F2EC), mat('HelmetDark', 0x2A2C31, 0.5)
    h = [top_half(k.ball('shell', (0.3, 0.2, 0.26), (0, 0, -0.08), white, 14, 8), -0.1)]
    h.append(k.box('band', (0.6, 0.4, 0.04), (0, 0, -0.1), dark, 0.015))
    for sy in (-1, 1):
        for i in range(-1, 2):
            h.append(k.box('vent', (0.05, 0.03, 0.17), (i * 0.12, sy * 0.17, 0.03), dark, rot=(0, i * 0.35, 0)))
        h.append(k.tube('strap', (0.14, sy * 0.15, -0.1), (0.03, sy * 0.12, -0.27), 0.014, dark, 4))
        h.append(k.tube('strap2', (-0.12, sy * 0.15, -0.1), (0.03, sy * 0.12, -0.27), 0.014, dark, 4))
    h.append(k.box('peak', (0.12, 0.32, 0.04), (-0.32, 0, -0.08), white, 0.012))
    p.append(turned('helmet', h, 0.12))
    return k.join('LDN_Pickup_Shield', p)


def double():
    """Purple token: a gold x2."""
    p = []
    token(p, 0x8A3FD8, 'Double')
    gold = mat('CoinGold', 0xF7B81E, 0.3, metallic=0.4)
    for facing in ('-Y', '+Y'):
        p.append(k.label('x2', 'x2', 0.5, facing, (0, -0.02), 0.035, gold, depth=0.035))
    return k.join('LDN_Pickup_Double', p)


MAKERS = [coin, rush, magnet, shield, double]


def build():
    reset_scene()
    M.clear()
    objs = []
    for i, fn in enumerate(MAKERS):
        o = fn()
        o.location = (i * 1.3, 0, 0.6)
        objs.append(o)
    return objs


if __name__ == '__main__':
    objs = build()
    for o in objs:
        print(f'{o.name}: {k.tris(o)} triangles, {o.dimensions.x:.2f} x {o.dimensions.y:.2f} x {o.dimensions.z:.2f} m')
    save_and_export('ldn_kit_pickups', objs)
    if '--render' in sys.argv:
        k.render(os.path.join(ROOT, 'art', 'renders', 'pickups.png'), objs, view=(165, 6), size=(1200, 360), margin=0.36)
