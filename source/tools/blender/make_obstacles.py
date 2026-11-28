"""Rush Hour: the road obstacles, from art/sheets/rushhour_sheet_07_obstacles.jpg.

Run:  .venv/bin/python tools/blender/make_obstacles.py [--render]
Makes ONE kit: assets/blender/ldn_kit_obstacles.blend and assets/models/ldn_kit_obstacles.glb, every
obstacle its own object (LDN_Obstacle_<Name>) with its origin on the road at the centre of its footprint.
Footprints match the game's collision boxes (src/world/obstacleDefs.ts). The rider arrives from -Y
(the game's +Z), so the side that warns him faces -Y. The puddle stays a game effect (it is a mirror).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(__file__))
from ldn_common import reset_scene, save_and_export, ROOT  # noqa: E402
import ldn_kit as k  # noqa: E402

M = {}


def mat(name, colour, rough=0.6, **kw):
    if name not in M:
        M[name] = k.mat(name, colour, rough, **kw)
    return M[name]


def wood(): return mat('Wood', 0xC98A3A, 0.75)
def wood_d(): return mat('WoodDark', 0x9A6426, 0.8)
def wood_l(): return mat('WoodLight', 0xE0AE62, 0.75)
def white(): return mat('White', 0xF4F2EC, 0.5)
def red(): return mat('SignRed', 0xE0261E, 0.45)
def orange(): return mat('ConeOrange', 0xF2671B, 0.45)
def dark(): return mat('Iron', 0x26282D, 0.6)
def steel(): return mat('Steel', 0x9299A4, 0.35, metallic=0.5)
def yellow(): return mat('HazardYellow', 0xF2B81E, 0.5)
def rubble(): return mat('Rubble', 0x8A8378, 0.9)
def stone(): return mat('Stone', 0x9A9CA2, 0.85)
def dirt(): return mat('Dirt', 0x6E4F36, 0.95)
def hole(): return mat('Hole', 0x0B0C10, 1.0)


def striped(parts, name, w, h, at, facing, n=5, base=None, stripe=None, thick=0.05):
    """A warning plank: white with red slanted bands on both faces. Lies across X (facing '+Y') or along Y ('+X')."""
    x, y, z = at
    across = facing == '+Y'
    parts.append(k.box(name, (w, thick, h) if across else (thick, w, h), at, base or white(), 0.01))
    step, slant = w / n, h * 0.6
    for i in range(0, n, 2):
        a0, a1 = -w / 2 + i * step, -w / 2 + (i + 1) * step
        lo0, lo1 = max(-w / 2, a0 - slant / 2), min(w / 2, a1 - slant / 2)
        hi0, hi1 = max(-w / 2, a0 + slant / 2), min(w / 2, a1 + slant / 2)
        quad = [(lo0, -h / 2), (lo1, -h / 2), (hi1, h / 2), (hi0, h / 2)]
        for side in (1, -1):
            o = side * (thick / 2 + 0.004)
            pts = [(x + u, y + o, z + v) if across else (x + o, y + u, z + v) for u, v in quad]
            parts.append(k.poly(name + '_s', pts, stripe or red(), (0, side, 0) if across else (side, 0, 0)))


def cone():
    p = []
    p.append(k.cyl('base', 0.24, 0.05, (0, 0, 0.025), dark(), verts=6, smooth=False))
    p.append(k.cyl('body', 0.165, 0.64, (0, 0, 0.37), orange(), r2=0.05, verts=12))
    p.append(k.cyl('band', 0.128, 0.17, (0, 0, 0.42), white(), r2=0.094, verts=12))
    p.append(k.ball('tip', (0.05, 0.05, 0.03), (0, 0, 0.69), orange(), 8, 4))
    return k.join('LDN_Obstacle_Cone', p)


def barrier():
    p = []
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.append(k.box('leg', (0.1, 0.07, 1.0), (sx * 0.95, sy * 0.19, 0.47), wood(), 0.012, rot=(sy * 0.33, 0, 0)))
        p.append(k.box('brace', (0.08, 0.36, 0.06), (sx * 0.95, 0, 0.28), wood_d()))
    striped(p, 'plank', 2.3, 0.36, (0, 0, 0.75), '+Y', 6)
    striped(p, 'plank_low', 2.1, 0.2, (0, 0, 0.36), '+Y', 6)
    for sx in (-1, 1):
        for z in (0.75, 0.36):
            p.append(k.cyl('bolt', 0.025, 0.08, (sx * 0.95, 0, z), steel(), 'Y', verts=6))
    return k.join('LDN_Obstacle_Barrier', p)


def branch():
    p = []
    bark = mat('Bark', 0x6B4A2E, 0.85)
    p.append(k.tube('log', (-1.15, 0.1, 0.15), (0.2, -0.02, 0.2), 0.14, bark, 8, 0.11))
    p.append(k.tube('log2', (0.2, -0.02, 0.2), (1.1, -0.12, 0.34), 0.11, bark, 7, 0.05))
    p.append(k.cyl('cut', 0.125, 0.02, (-1.16, 0.1, 0.15), mat('WoodLight', 0xE0AE62, 0.75), 'X', verts=8))
    twigs = [((0.1, 0.0, 0.24), (0.75, 0.32, 0.5)), ((-0.5, 0.05, 0.2), (-0.9, -0.3, 0.46)), ((0.55, -0.06, 0.28), (0.95, -0.42, 0.52)), ((-0.1, 0.02, 0.22), (0.2, 0.3, 0.62))]
    for a, b in twigs:
        p.append(k.tube('twig', a, b, 0.05, bark, 5, 0.02))
    rnd = random.Random(4)
    cols = [mat('LeafOrange', 0xF2861E, 0.8), mat('LeafGold', 0xF2BE2E, 0.8), mat('LeafRust', 0xE2552A, 0.8), mat('LeafOlive', 0x9CBA3A, 0.8)]
    spots = [b for _a, b in twigs] + [(1.12, -0.12, 0.36), (0.5, 0.2, 0.42), (-0.7, -0.14, 0.34), (0.8, -0.3, 0.46), (0.0, 0.2, 0.5), (0.6, 0.4, 0.1), (-0.3, -0.45, 0.02), (0.9, 0.1, 0.02)]
    for i, (x, y, z) in enumerate(spots):
        r, a = rnd.uniform(0.14, 0.2), rnd.uniform(0, 6.28)
        tilt = rnd.uniform(-0.5, 0.5) if z > 0.05 else 0
        pts = []
        for j, rr in enumerate((r, r * 0.45, r * 0.9, r * 0.45, r * 0.75, r * 0.45, r * 0.9, r * 0.45)):
            ang = a + j * math.pi / 4
            pts.append((x + rr * math.cos(ang), y + rr * math.sin(ang), z + 0.02 + tilt * rr * math.cos(ang)))
        p.append(k.poly('leaf', pts, cols[i % 4], (0, 0, 1)))
    return k.join('LDN_Obstacle_Branch', p)


def crate(p, at, s, turn):
    x, y, z = at
    h = s * 0.82
    parts = [k.box('crate', (s, s, h), (x, y, z + h / 2), wood())]
    for dz in (0.06, h - 0.06):
        parts.append(k.box('band', (s + 0.04, s + 0.04, 0.09), (x, y, z + dz), wood_d()))
    for sx, sy in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
        parts.append(k.box('post', (0.08, 0.08, h), (x + sx * s / 2, y + sy * s / 2, z + h / 2), wood_d()))
    d = math.hypot(s, h - 0.18) * 0.93
    ang = math.atan2(h - 0.18, s)
    for facing in ('+Y', '-Y', '+X', '-X'):
        o = s / 2 + 0.008
        for sgn in (1, -1):
            if facing in ('+Y', '-Y'):
                parts.append(k.box('x', (d, 0.016, 0.07), (x, y + (o if facing == '+Y' else -o), z + h / 2), wood_l(), rot=(0, sgn * ang, 0)))
            else:
                parts.append(k.box('x', (0.016, d, 0.07), (x + (o if facing == '+X' else -o), y, z + h / 2), wood_l(), rot=(sgn * ang, 0, 0)))
    c = k.join('crate', parts, (x, y, z))
    c.rotation_euler = (0, 0, turn)
    k._apply(c)
    p.append(c)


def crates():
    p = []
    crate(p, (-0.5, 0.0, 0), 0.66, 0.1)
    crate(p, (0.42, -0.05, 0), 0.66, -0.2)
    crate(p, (-0.05, 0.0, 0.545), 0.56, 0.35)
    return k.join('LDN_Obstacle_Crates', p)


def drain():
    p = []
    p.append(k.box('frame', (1.9, 1.5, 0.07), (0, 0, 0.035), stone(), 0.02))
    p.append(k.box('pit', (1.5, 1.1, 0.02), (0, 0, 0.066), hole()))
    p.append(k.box('water', (1.1, 0.5, 0.01), (0.05, -0.1, 0.07), mat('Water', 0x3D6F9A, 0.2)))
    for i in range(-3, 4):
        p.append(k.box('bar', (0.09, 1.1, 0.035), (i * 0.21, 0, 0.078), dark(), 0.008))
    for y in (-0.6, 0.6):
        p.append(k.box('rim', (1.62, 0.09, 0.03), (0, y, 0.08), steel()))
    for x in (-0.8, 0.8):
        p.append(k.box('rim', (0.09, 1.28, 0.03), (x, 0, 0.08), steel()))
    return k.join('LDN_Obstacle_Drain', p)


def manhole():
    p = []
    p.append(k.cyl('ring', 0.7, 0.05, (0, 0, 0.025), stone(), verts=18))
    p.append(k.cyl('lip', 0.6, 0.02, (0, 0, 0.052), steel(), verts=18))
    p.append(k.cyl('shaft', 0.54, 0.02, (0, 0, 0.058), hole(), verts=18))
    cover = [k.cyl('cover', 0.6, 0.08, (0, 0, 0), mat('CastIron', 0x62656D, 0.6), verts=18),
             k.cyl('cover_ring', 0.5, 0.1, (0, 0, 0), mat('CastIronDark', 0x4A4D55, 0.6), verts=16),
             k.cyl('cover_mid', 0.36, 0.115, (0, 0, 0), mat('CastIron', 0x62656D, 0.6), verts=12)]
    for i in range(-2, 3):
        cover.append(k.box('tread', (0.6 if i else 0.66, 0.04, 0.125), (0, i * 0.12, 0), mat('CastIronDark', 0x4A4D55, 0.6)))
    c = k.join('cover', cover, (0, 0, 0))
    c.rotation_euler = (0.35, 0.2, 0.3)
    c.location = (0.42, 0.38, 0.21)
    bpy_apply_all(c)
    p.append(c)
    return k.join('LDN_Obstacle_Manhole', p)


def bpy_apply_all(obj):
    import bpy
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def pothole():
    p = []
    for r, x, y, z, v in ((0.8, 0, 0, 0.012, 9), (0.55, 0.35, -0.25, 0.014, 8), (0.5, -0.38, 0.2, 0.016, 7)):
        p.append(k.cyl('pit', r, 0.02, (x, y, z), hole(), verts=v, smooth=False))
    p.append(k.cyl('mud', 0.42, 0.02, (0.02, -0.02, 0.022), dirt(), verts=8, smooth=False))
    rnd = random.Random(9)
    for i in range(10):
        a = i * 0.66 + 0.3
        s = rnd.uniform(0.12, 0.22)
        p.append(k.box('chunk', (s, s * 0.8, 0.09), (math.cos(a) * rnd.uniform(0.6, 0.9), math.sin(a) * rnd.uniform(0.45, 0.68), 0.045), stone(), 0.015, rot=(rnd.uniform(-0.2, 0.2), rnd.uniform(-0.2, 0.2), a)))
    for i in range(7):
        a = i * 0.9 + 0.5
        p.append(k.box('crack', (0.5, 0.03, 0.012), (math.cos(a) * 1.0, math.sin(a) * 0.75, 0.008), hole(), rot=(0, 0, a + rnd.uniform(-0.3, 0.3))))
    return k.join('LDN_Obstacle_Pothole', p)


def scaffold():
    p = []
    net = mat('Netting', 0x2FA7B0, 0.8)
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * 1.2, sy * 0.5
            p.append(k.cyl('standard', 0.05, 3.0, (x, y, 1.5), steel(), verts=7))
            p.append(k.box('plate', (0.24, 0.24, 0.05), (x, y, 0.025), yellow()))
            for z in (1.26, 2.9):
                p.append(k.box('coupler', (0.15, 0.15, 0.13), (x, y, z), yellow(), 0.02))
    for z in (1.26, 2.9):
        for y in (-0.5, 0.5):
            p.append(k.tube('ledger', (-1.28, y, z), (1.28, y, z), 0.043, steel(), 6))
        for x in (-1.2, 1.2):
            p.append(k.tube('transom', (x, -0.58, z), (x, 0.58, z), 0.043, steel(), 6))
    for x in (-1.2, 1.2):
        p.append(k.tube('brace', (x, -0.5, 0.15), (x, 0.5, 1.2), 0.035, steel(), 5))
    p.append(k.tube('brace_back', (-1.2, 0.5, 0.15), (1.2, 0.5, 1.2), 0.035, steel(), 5))
    p.append(k.box('deck', (2.5, 1.2, 0.09), (0, 0, 1.36), wood(), 0.01))
    for i in range(1, 5):
        p.append(k.box('board_gap', (2.5, 0.015, 0.01), (0, -0.6 + i * 0.24, 1.408), wood_d()))
    for i in range(8):
        p.append(k.box('hazard', (2.5 / 8, 0.05, 0.16), (-1.25 + (i + 0.5) * 2.5 / 8, -0.62, 1.28), yellow() if i % 2 == 0 else dark()))
    for y in (-0.5, 0.5):
        p.append(k.box('net', (2.3, 0.03, 1.36), (0, y, 2.14), net))
        for i in range(1, 6):
            p.append(k.box('net_line', (2.3, 0.034, 0.02), (0, y, 1.46 + i * 0.227), mat('NettingDark', 0x1F7F8A, 0.8)))
    return k.join('LDN_Obstacle_Scaffold', p)


def skip():
    p = []
    y0, y1 = 0.14, 1.36
    body = k.profile('body', [(-1.2, y0), (1.2, y0), (1.7, y1), (-1.7, y1)], 1.9, yellow(), taper=lambda z: (0.72 + 0.23 * (z - y0) / (y1 - y0)) / 0.95, bev=0.03, seg=1)
    p.append(body)
    p.append(k.box('rim', (1.98, 3.5, 0.09), (0, 0, y1), mat('HazardYellowDark', 0xD9A01A, 0.5), 0.02))
    p.append(k.box('fill', (1.8, 3.3, 0.06), (0, 0, y1 + 0.04), rubble()))
    rnd = random.Random(11)
    for i in range(3):
        o = k.ico('heap', (rnd.uniform(0.5, 0.7), rnd.uniform(0.6, 0.9), 0.3), (rnd.uniform(-0.25, 0.25), -1.0 + i * 1.0, y1 + 0.08), rubble() if i != 1 else dirt(), 2)
        k.lumpy(o, 0.05, i)
        p.append(o)
    for i in range(12):
        s = rnd.uniform(0.2, 0.36)
        col = mat('Brick', 0xB5563A, 0.85) if i % 4 == 0 else stone() if i % 2 else rubble()
        p.append(k.box('block', (s, s * 0.75, s * 0.6), (rnd.uniform(-0.6, 0.6), rnd.uniform(-1.3, 1.3), y1 + rnd.uniform(0.22, 0.42)), col, 0.02, rot=(rnd.uniform(-0.5, 0.5), rnd.uniform(-0.5, 0.5), rnd.uniform(0, 3))))
    for sx in (-1, 1):
        for y in (-0.9, 0.9):
            p.append(k.box('lug', (0.08, 0.14, 0.5), (sx * 0.93, y, 1.0), dark(), 0.015))
    for y in (-0.8, 0.8):
        p.append(k.box('foot', (1.44, 0.14, 0.14), (0, y, 0.07), dark()))
    for sx in (-1, 1):
        for i in range(3):
            p.append(k.box('rib', (0.03, 0.06, 1.1), (sx * 0.87, -0.9 + i * 0.9, 0.78), mat('HazardYellowDark', 0xD9A01A, 0.5), rot=(0, sx * -0.19, 0)))
    return k.join('LDN_Obstacle_Skip', p)


def roadworks():
    p = []
    hw, hl = 1.08, 1.7
    lamp = mat('WarningLamp', 0xFFC93A, 0.3, emission=1.5)
    for y in (-hl, hl):
        striped(p, 'panel', hw * 2, 0.36, (0, y, 0.95), '+Y', 6, base=white(), stripe=red())
        p.append(k.box('rail', (hw * 2, 0.06, 0.1), (0, y, 0.5), orange()))
        p.append(k.box('rail_low', (hw * 2, 0.06, 0.1), (0, y, 0.22), orange()))
    for x in (-hw, hw):
        striped(p, 'panel_side', hl * 2, 0.36, (x, 0, 0.95), '+X', 9, base=white(), stripe=red())
        p.append(k.box('rail', (0.06, hl * 2, 0.1), (x, 0, 0.5), orange()))
        p.append(k.box('rail_low', (0.06, hl * 2, 0.1), (x, 0, 0.22), orange()))
    for x in (-hw, hw):
        for y in (-hl, hl):
            p.append(k.box('post', (0.11, 0.11, 1.2), (x, y, 0.6), orange(), 0.02))
            p.append(k.box('foot', (0.4, 0.3, 0.07), (x, y, 0.035), dark(), 0.02))
            p.append(k.cyl('lamp_neck', 0.04, 0.1, (x, y, 1.25), dark(), verts=6))
            p.append(k.cyl('lamp', 0.13, 0.07, (x, y, 1.42), lamp, 'Y', verts=12))
            p.append(k.torus('lamp_rim', 0.13, 0.02, (x, y, 1.42), dark(), 'Y', 12, 4))
    p.append(k.cyl('pit', 0.9, 0.02, (0, 0, 0.012), hole(), verts=10, smooth=False))
    o = k.ico('mound', (0.62, 0.6, 0.34), (0.25, 0.5, 0.06), dirt(), 2)
    k.lumpy(o, 0.05, 2)
    p.append(o)
    p.append(k.tube('shovel', (-0.4, -0.5, 0.05), (-0.2, -0.2, 1.3), 0.028, wood(), 6))
    p.append(k.box('shovel_blade', (0.26, 0.04, 0.34), (-0.43, -0.54, 0.16), steel(), 0.015, rot=(0.25, 0, -0.6)))
    p.append(k.torus('shovel_grip', 0.06, 0.018, (-0.19, -0.185, 1.36), wood(), 'Y', 8, 4))
    for i in range(4):
        p.append(k.box('stone', (0.16, 0.13, 0.1), (-0.6 + i * 0.35, -0.75 - (i % 2) * 0.15, 0.05), stone(), 0.02, rot=(0, 0, i)))
    return k.join('LDN_Obstacle_Roadworks', p)


def stall():
    p = []
    awn = mat('Awning', 0xE0261E, 0.6)
    post = wood_d()
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.append(k.box('post', (0.08, 0.08, 2.3), (sx * 1.05, sy * 1.15, 1.15), post))
    n = 8
    w = 2.7 / n
    for i in range(n):
        y = -1.35 + (i + 0.5) * w
        c = awn if i % 2 == 0 else white()
        for sx in (-1, 1):   # a pitched roof: two slopes meeting at a ridge along Y
            p.append(k.box('roof', (1.34, w, 0.05), (sx * 0.62, y, 2.5), c, rot=(0, sx * 0.3, 0)))
            p.append(k.box('valance', (0.05, w, 0.26), (sx * 1.25, y, 2.2), c, 0.02))
    p.append(k.box('ridge', (0.08, 2.72, 0.06), (0, 0, 2.7), post))
    p.append(k.box('counter', (1.9, 2.1, 0.8), (0, 0, 0.4), wood()))
    for i in range(-4, 5):
        p.append(k.box('plank_gap', (0.012, 2.11, 0.74), (i * 0.21, 0, 0.4), wood_d()))
        p.append(k.box('plank_gap2', (1.91, 0.012, 0.74), (0, i * 0.23, 0.4), wood_d()))
    p.append(k.box('top', (2.02, 2.22, 0.08), (0, 0, 0.84), wood_l(), 0.015))
    fruit = [0xE53935, 0xF2B632, 0x6FB53A, 0xF28A1B, 0x8A3FA0, 0xF2B632]
    rnd = random.Random(5)
    for i in range(6):
        y, x = -0.72 + (i % 3) * 0.72, (-0.47 if i < 3 else 0.47)
        p.append(k.box('tray', (0.74, 0.62, 0.14), (x, y, 0.95), wood_l()))
        col = mat(f'Fruit{fruit[i]:06X}', fruit[i], 0.5)
        for j in range(7):
            p.append(k.ball('fruit', 0.1, (x + (j % 3 - 1) * 0.2 + rnd.uniform(-0.03, 0.03), y + (j // 3 - 1) * 0.17 + 0.05, 1.06 + (0.07 if j == 6 else 0)), col, 7, 4))
    crate_b = mat('CrateBlue', 0x2F5FB0, 0.6)
    p.append(k.box('crate', (0.6, 0.5, 0.4), (0.6, -1.32, 0.2), crate_b, 0.02))
    for j in range(5):
        p.append(k.ball('orange', 0.1, (0.42 + (j % 3) * 0.18, -1.4 + (j // 3) * 0.17, 0.44), mat('FruitF28A1B', 0xF28A1B, 0.5), 7, 4))
    return k.join('LDN_Obstacle_Stall', p)


def ramp():
    p = []
    hw, hl, h = 1.15, 1.6, 0.95
    p.append(k.profile('wedge', [(-hl, 0.0), (hl, 0.0), (hl, h)], hw * 2, wood()))
    slope = math.atan2(h, hl * 2)

    def on(x, t, lift=0.012):
        return (x, -hl + t * hl * 2 - math.sin(slope) * lift, t * h + math.cos(slope) * lift)

    for i in range(1, 7):
        t = i / 7
        p.append(k.poly('gap', [on(-hw, t - 0.006), on(hw, t - 0.006), on(hw, t + 0.006), on(-hw, t + 0.006)], wood_d(), (0, 0, 1)))
    for t in (0.3, 0.55, 0.8):
        for sx in (-1, 1):
            pts = [on(0, t + 0.085, 0.02), on(sx * 0.62, t - 0.045, 0.02), on(sx * 0.62, t - 0.125, 0.02), on(0, t + 0.005, 0.02)]
            p.append(k.poly('chevron', pts, white(), (0, 0, 1)))
    for sx in (-1, 1):
        p.append(k.box('side', (0.06, 3.36, 0.1), (sx * (hw + 0.01), 0, h / 2 + 0.03), wood_d(), rot=(slope, 0, 0)))
        p.append(k.box('prop', (0.09, 0.09, h), (sx * (hw - 0.1), hl - 0.06, h / 2), wood_d()))
        p.append(k.box('strut', (0.08, 1.0, 0.08), (sx * (hw + 0.012), hl - 0.55, 0.3), wood_d(), rot=(-0.6, 0, 0)))
    p.append(k.box('lip', (hw * 2 + 0.06, 0.12, 0.04), (0, -hl, 0.02), steel()))
    return k.join('LDN_Obstacle_Ramp', p)


MAKERS = [cone, barrier, branch, crates, drain, manhole, pothole, scaffold, skip, roadworks, stall, ramp]


def build():
    reset_scene()
    M.clear()
    objs, x = [], 0.0
    for fn in MAKERS:
        o = fn()
        w = o.dimensions.x
        x += w / 2
        o.location.x = x
        x += w / 2 + 0.8
        objs.append(o)
    return objs


if __name__ == '__main__':
    objs = build()
    for o in objs:
        print(f'{o.name}: {k.tris(o)} triangles, {o.dimensions.x:.2f} x {o.dimensions.y:.2f} x {o.dimensions.z:.2f} m')
    save_and_export('ldn_kit_obstacles', objs)
    if '--render' in sys.argv:
        out = os.path.join(ROOT, 'art', 'renders')
        k.render(os.path.join(out, 'obstacles_a.png'), objs[:7], view=(155, 22), size=(1400, 520), margin=0.5)
        k.render(os.path.join(out, 'obstacles_b.png'), objs[7:], view=(155, 18), size=(1400, 620), margin=0.6)
