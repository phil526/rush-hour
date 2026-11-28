"""Rush Hour: trees and street furniture, from art/sheets/rushhour_sheet_11_street_furniture_trees.jpg.

Run:  .venv/bin/python tools/blender/make_street.py [--render]
Makes ONE kit: assets/blender/ldn_kit_street.blend and assets/models/ldn_kit_street.glb, with every
prop as its own object (LDN_Prop_<Name>) standing in a row. Each prop's origin is on the ground at
the centre of its footprint and its front faces +Y; the game copies the ones it wants into each
street segment and ignores where they stand in the row.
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


def black(): return mat('Iron', 0x1B1C20, 0.45)
def gold(): return mat('Gold', 0xE0B030, 0.3, metallic=0.5)
def red(): return mat('PostRed', 0xD9191E, 0.3)
def red2(): return mat('PostRedDark', 0xA81218, 0.4)
def steel(): return mat('Steel', 0xA9AEB8, 0.3, metallic=0.6)


def clump(name, r, at, tones, detail, seed, squash=0.85):
    """One ball of leaves: lumpy, and painted darker underneath and lighter on top."""
    o = k.ico(name, (r, r, r * squash), at, None, detail)
    k.lumpy(o, r * 0.09, seed)
    k.set_material_by_normal(o, tones, cuts=(-0.2, 0.45))
    return o


def grate(parts, size):
    parts.append(k.box('grate', (size, size, 0.03), (0, 0, 0.015), mat('Grate', 0x2A2B30, 0.6)))
    parts.append(k.cyl('soil', size * 0.3, 0.035, (0, 0, 0.018), mat('Soil', 0x4A3626, 0.9), verts=10))
    for i in range(-2, 3):
        if i:
            parts.append(k.box('slot', (size * 0.86, 0.035, 0.034), (0, i * size * 0.17, 0.016), mat('GrateSlot', 0x121316, 0.8)))


def tree_plane():
    """London plane in autumn: pale mottled trunk, a big canopy of orange, gold and green."""
    p = []
    bark = mat('PlaneBark', 0xD8CBA4, 0.8)
    patch = mat('PlaneBarkPatch', 0xA08A5E, 0.85)
    grate(p, 1.5)
    p.append(k.cyl('trunk', 0.27, 2.9, (0, 0, 1.45), bark, r2=0.19, verts=9))
    rnd = random.Random(7)
    for i in range(9):
        a, z = rnd.uniform(0, 6.28), rnd.uniform(0.3, 2.6)
        r = 0.27 - (0.08 * z / 2.9) + 0.004
        p.append(k.ball('patch', (0.1, 0.1, 0.17), (r * math.cos(a) * 0.82, r * math.sin(a) * 0.82, z), patch, 6, 4))
    for i, (dx, dy, top) in enumerate(((0.95, 0.15, 4.1), (-0.85, 0.45, 4.2), (-0.1, -0.9, 4.0))):
        p.append(k.tube('branch', (0, 0, 2.75), (dx, dy, top), 0.15, bark, 6, 0.08))
    orange = [mat('LeafOrangeDark', 0xC25A14, 0.8), mat('LeafOrange', 0xF2861E, 0.8), mat('LeafOrangeLight', 0xF9A63A, 0.8)]
    golden = [mat('LeafGoldDark', 0xC8901A, 0.8), mat('LeafGold', 0xF2BE2E, 0.8), mat('LeafGoldLight', 0xF9D75A, 0.8)]
    rust = [mat('LeafRustDark', 0xA83A16, 0.8), mat('LeafRust', 0xE2552A, 0.8), mat('LeafRustLight', 0xF27A3A, 0.8)]
    green = [mat('LeafOliveDark', 0x6E8A26, 0.8), mat('LeafOlive', 0x9CBA3A, 0.8), mat('LeafOliveLight', 0xBAD25A, 0.8)]
    p.append(clump('c0', 1.75, (0, 0, 4.75), orange, 3, 1))
    p.append(clump('c1', 1.3, (1.25, 0.3, 4.2), golden, 3, 2))
    p.append(clump('c2', 1.25, (-1.2, 0.5, 4.3), rust, 2, 3))
    p.append(clump('c3', 1.15, (-0.2, -1.2, 4.2), green, 2, 4))
    p.append(clump('c4', 1.1, (0.4, 1.0, 5.3), golden, 2, 5))
    p.append(clump('c5', 1.0, (-0.6, -0.4, 5.7), orange, 2, 6))
    return k.join('LDN_Prop_Tree_Plane', p)


def tree_round():
    p = []
    bark = mat('Bark', 0x6B4A2E, 0.85)
    grate(p, 1.2)
    p.append(k.cyl('trunk', 0.17, 2.4, (0, 0, 1.2), bark, r2=0.11, verts=8))
    for dx, dy, top in ((0.6, 0.1, 3.0), (-0.55, 0.3, 3.1), (0.0, -0.6, 3.0)):
        p.append(k.tube('branch', (0, 0, 2.2), (dx, dy, top), 0.09, bark, 5, 0.05))
    green = [mat('LeafGreenDark', 0x3A7A24, 0.8), mat('LeafGreen', 0x57A62E, 0.8), mat('LeafGreenLight', 0x86CC3E, 0.8)]
    lime = [mat('LeafLimeDark', 0x4E8A22, 0.8), mat('LeafLime', 0x74B832, 0.8), mat('LeafLimeLight', 0xA2DC4A, 0.8)]
    p.append(clump('c0', 1.35, (0, 0, 3.7), green, 3, 11))
    p.append(clump('c1', 1.0, (0.85, 0.2, 3.3), lime, 2, 12))
    p.append(clump('c2', 0.95, (-0.8, 0.3, 3.4), green, 2, 13))
    p.append(clump('c3', 0.9, (0.0, -0.8, 3.3), lime, 2, 14))
    p.append(clump('c4', 0.8, (0.1, 0.5, 4.4), lime, 2, 15))
    return k.join('LDN_Prop_Tree_Round', p)


def tree_young():
    p = []
    bark = mat('Bark', 0x6B4A2E, 0.85)
    stake = mat('Stake', 0xC98A3A, 0.8)
    p.append(k.box('bed', (1.0, 1.0, 0.03), (0, 0, 0.015), mat('Grate', 0x2A2B30, 0.6)))
    p.append(k.cyl('trunk', 0.06, 2.3, (0, 0, 1.15), bark, r2=0.04, verts=6))
    for sx in (-1, 1):
        p.append(k.cyl('stake', 0.06, 1.25, (sx * 0.3, 0, 0.625), stake, verts=7))
    p.append(k.box('tie', (0.68, 0.05, 0.1), (0, 0, 1.0), black()))
    for dx, dy, top in ((0.4, 0.1, 2.5), (-0.4, 0.2, 2.6), (0.0, -0.35, 2.4)):
        p.append(k.tube('branch', (0, 0, 1.7), (dx, dy, top), 0.035, bark, 4, 0.02))
    crimson = [mat('LeafRedDark', 0x9A1420, 0.8), mat('LeafRed', 0xD8262C, 0.8), mat('LeafRedLight', 0xF2522E, 0.8)]
    flame = [mat('LeafRustDark', 0xA83A16, 0.8), mat('LeafRust', 0xE2552A, 0.8), mat('LeafRustLight', 0xF27A3A, 0.8)]
    p.append(clump('c0', 0.72, (0, 0, 3.0), crimson, 2, 21, 1.05))
    p.append(clump('c1', 0.5, (0.45, 0.1, 2.55), flame, 2, 22))
    p.append(clump('c2', 0.5, (-0.45, 0.2, 2.65), crimson, 2, 23))
    p.append(clump('c3', 0.42, (0.05, -0.2, 3.6), flame, 2, 24, 1.1))
    return k.join('LDN_Prop_Tree_Young', p)


def lamp():
    p = []
    b = black()
    p.append(k.cyl('foot', 0.24, 0.12, (0, 0, 0.06), b, r2=0.2, verts=10))
    p.append(k.cyl('base', 0.17, 0.85, (0, 0, 0.52), b, r2=0.11, verts=10))
    p.append(k.cyl('base_ring', 0.19, 0.06, (0, 0, 0.3), b, verts=10))
    p.append(k.cyl('collar', 0.125, 0.09, (0, 0, 1.0), gold(), verts=10))
    p.append(k.cyl('post', 0.075, 4.25, (0, 0, 3.15), b, r2=0.055, verts=8))
    p.append(k.cyl('neck_ring', 0.09, 0.06, (0, 0, 4.4), b, verts=8))
    p.append(k.cyl('cup', 0.1, 0.2, (0, 0, 5.38), b, r2=0.17, verts=6))
    glow = mat('LanternGlow', 0xFFE9A8, 0.3, emission=2.0)
    p.append(k.cyl('glass', 0.15, 0.52, (0, 0, 5.74), glow, r2=0.25, verts=6, smooth=False))
    for i in range(6):
        a = math.radians(i * 60)
        p.append(k.tube('bar', (0.155 * math.cos(a), 0.155 * math.sin(a), 5.48), (0.255 * math.cos(a), 0.255 * math.sin(a), 6.0), 0.014, b, 4))
    p.append(k.cyl('roof', 0.31, 0.26, (0, 0, 6.13), b, r2=0.05, verts=6, smooth=False))
    p.append(k.cyl('finial_stem', 0.025, 0.14, (0, 0, 6.32), b, verts=5))
    p.append(k.ball('finial', 0.05, (0, 0, 6.42), gold(), 8, 5))
    return k.join('LDN_Prop_Lamp', p)


def phone_box():
    p = []
    r, r2 = red(), red2()
    glass = mat('BoxGlass', 0x1F3550, 0.15)
    w, h = 0.95, 2.2
    p.append(k.box('plinth', (w + 0.1, w + 0.1, 0.12), (0, 0, 0.06), mat('Plinth', 0x26272B, 0.7)))
    p.append(k.box('body', (w, w, h), (0, 0, 0.12 + h / 2), r, 0.02))
    p.append(k.box('head', (w + 0.07, w + 0.07, 0.3), (0, 0, h + 0.2), r, 0.03))
    p.append(k.ball('dome', (0.56, 0.56, 0.2), (0, 0, h + 0.33), r, 12, 6))
    for facing in ('+Y', '-Y', '+X', '-X'):
        p.append(k.face('sign' + facing, facing, (-0.36, 0.36), (h + 0.12, h + 0.27), (w + 0.07) / 2 + 0.006, mat('SignCream', 0xF4EEDA, 0.5), 0.02))
        p.append(k.disc('crown' + facing, facing, (0, h + 0.39), 0.06, 0.51, gold(), 8, squash=0.75))
        d = w / 2 + 0.006
        p.append(k.face('glazing' + facing, facing, (-0.35, 0.35), (0.42, 2.02), d, glass))
        for i in range(1, 7):
            z = 0.42 + i * 1.6 / 7
            p.append(k.face(f'hbar{i}', facing, (-0.35, 0.35), (z - 0.016, z + 0.016), d + 0.008, r))
        for x in (-0.19, 0.19):
            p.append(k.face('vbar', facing, (x - 0.016, x + 0.016), (0.42, 2.02), d + 0.008, r))
    p.append(k.box('handle', (0.03, 0.04, 0.22), (0.4, w / 2 + 0.03, 1.2), steel()))
    _ = r2
    return k.join('LDN_Prop_PhoneBox', p)


def pillar_box():
    p = []
    r = red()
    p.append(k.cyl('base', 0.27, 0.36, (0, 0, 0.18), black(), verts=14))
    p.append(k.cyl('body', 0.245, 0.98, (0, 0, 0.85), r, verts=14))
    p.append(k.cyl('cap_rim', 0.3, 0.14, (0, 0, 1.39), r, verts=14, bev=0.02))
    p.append(k.ball('cap', (0.285, 0.285, 0.12), (0, 0, 1.45), r, 14, 5))
    p.append(k.face('slot', '+Y', (-0.13, 0.13), (1.17, 1.24), 0.247, black(), 0.01))
    p.append(k.box('hood', (0.3, 0.05, 0.03), (0, 0.24, 1.265), r))
    p.append(k.face('plate', '+Y', (-0.07, 0.07), (0.9, 1.1), 0.247, mat('SignCream', 0xF4EEDA, 0.5), 0.01))
    p.append(k.disc('crest', '+Y', (0, 0.68), 0.06, 0.249, gold(), 8))
    return k.join('LDN_Prop_PillarBox', p)


def bollard():
    p = []
    b = black()
    p.append(k.cyl('foot', 0.16, 0.1, (0, 0, 0.05), b, r2=0.13, verts=10))
    p.append(k.cyl('shaft', 0.12, 0.62, (0, 0, 0.4), b, r2=0.09, verts=10))
    p.append(k.cyl('band', 0.105, 0.05, (0, 0, 0.72), gold(), verts=10))
    p.append(k.cyl('neck', 0.075, 0.08, (0, 0, 0.78), b, verts=10))
    p.append(k.ball('knob', 0.095, (0, 0, 0.88), b, 10, 6))
    return k.join('LDN_Prop_Bollard', p)


def bin_():
    p = []
    b = mat('BinBlack', 0x1D1F24, 0.5)
    p.append(k.cyl('body', 0.3, 0.86, (0, 0, 0.45), b, r2=0.33, verts=12))
    p.append(k.cyl('band', 0.325, 0.07, (0, 0, 0.6), gold(), verts=12))
    p.append(k.cyl('rim', 0.35, 0.06, (0, 0, 0.9), b, verts=12))
    p.append(k.ball('lid', (0.33, 0.33, 0.2), (0, 0, 0.92), b, 12, 5))
    for facing in ('+Y', '-Y', '+X', '-X'):
        p.append(k.face('mouth' + facing, facing, (-0.13, 0.13), (0.75, 0.86), 0.322, mat('BinHole', 0x08090B, 0.9), 0.03))
    return k.join('LDN_Prop_Bin', p)


def bench():
    """Front (the way a sitter faces) is +Y."""
    p = []
    wood = mat('BenchWood', 0xB9722E, 0.7)
    b = black()
    for i in range(4):
        p.append(k.box('seat', (1.8, 0.1, 0.045), (0, -0.16 + i * 0.125, 0.46), wood, 0.012))
    for i in range(3):
        p.append(k.box('back', (1.8, 0.045, 0.11), (0, -0.27 - i * 0.03, 0.6 + i * 0.15), wood, 0.012, rot=(-0.2, 0, 0)))
    for sx in (-1, 1):
        x = sx * 0.86
        p.append(k.box('leg_f', (0.06, 0.07, 0.46), (x, 0.2, 0.23), b, 0.015))
        p.append(k.box('leg_b', (0.06, 0.07, 1.0), (x, -0.3, 0.5), b, 0.015, rot=(-0.13, 0, 0)))
        p.append(k.box('rail', (0.06, 0.56, 0.06), (x, -0.04, 0.42), b, 0.015))
        p.append(k.box('arm', (0.07, 0.5, 0.05), (x, -0.02, 0.68), b, 0.02))
        p.append(k.box('arm_post', (0.06, 0.06, 0.24), (x, 0.2, 0.56), b))
    return k.join('LDN_Prop_Bench', p)


def bus_stop():
    """Shelter, open towards +Y, with the stop pole at its left end."""
    p = []
    frame = mat('ShelterFrame', 0x24262B, 0.45)
    glass = mat('ShelterGlass', 0x9CCBEA, 0.1)
    r = red()
    W, D, H = 3.0, 1.3, 2.35
    for x in (-W / 2, 0, W / 2):
        p.append(k.box('post', (0.07, 0.07, H), (x, -D / 2 + 0.05, H / 2), frame))
    for x in (-W / 2, W / 2):
        p.append(k.box('post_f', (0.07, 0.07, H), (x, D / 2 - 0.3, H / 2), frame))
        p.append(k.box('end_glass', (0.03, D - 0.45, 1.5), (x, -0.1, 1.25), glass))
    p.append(k.box('back_glass', (W - 0.1, 0.03, 1.5), (0, -D / 2 + 0.05, 1.25), glass))
    p.append(k.box('back_rail', (W, 0.05, 0.06), (0, -D / 2 + 0.05, 0.48), frame))
    p.append(k.box('roof', (W + 0.3, D + 0.15, 0.07), (0, 0.02, H + 0.03), frame))
    p.append(k.box('roof_edge', (W + 0.36, D + 0.21, 0.13), (0, 0.02, H + 0.11), r, 0.04))
    p.append(k.box('seat', (W * 0.55, 0.3, 0.07), (0, -D / 2 + 0.28, 0.52), r, 0.02))
    for x in (-0.6, 0.6):
        p.append(k.box('seat_leg', (0.05, 0.05, 0.5), (x, -D / 2 + 0.28, 0.25), frame))
    p.append(k.face('advert', '+X', (-0.45, 0.25), (0.6, 1.9), W / 2 + 0.02, mat('SignCream', 0xF4EEDA, 0.5), 0.03))
    # the stop flag: a plain red disc on a white plate (no real operator's logo)
    px = -W / 2 - 0.75
    p.append(k.cyl('pole', 0.05, 2.9, (px, 0.3, 1.45), steel(), verts=8))
    p.append(k.cyl('pole_base', 0.09, 0.5, (px, 0.3, 0.25), frame, verts=8))
    p.append(k.cyl('pole_band', 0.058, 0.1, (px, 0.3, 1.05), r, verts=8))
    p.append(k.box('flag', (0.5, 0.05, 0.5), (px + 0.28, 0.3, 2.62), mat('White', 0xF4F2EC, 0.4), 0.03))
    for facing in ('+Y', '-Y'):
        d = (0.3 + 0.03) if facing == '+Y' else -(0.3 - 0.03)
        p.append(k.disc('flag_disc' + facing, facing, (px + 0.28, 2.62), 0.19, d, r, 14))
        p.append(k.disc('flag_dot' + facing, facing, (px + 0.28, 2.62), 0.09, d + 0.004, mat('White', 0xF4F2EC, 0.4), 12))
    p.append(k.ball('pole_cap', 0.07, (px, 0.3, 2.93), r, 8, 5))
    return k.join('LDN_Prop_BusStop', p)


def bike(parts, x, colour, name):
    """A parked bike seen side-on along Y (length about 1.6 m), leaning on a hoop at x."""
    tyre = mat('Tyre', 0x141519, 0.85)
    c = mat('Bike' + name, colour, 0.35)
    for y in (-0.52, 0.52):
        parts.append(k.torus('tyre', 0.29, 0.035, (x, y, 0.325), tyre, 'X', 14, 4))
        parts.append(k.cyl('hub', 0.04, 0.06, (x, y, 0.325), steel(), 'X', verts=6))
    A, B, Cc, Dd, E = (x, -0.52, 0.325), (x, -0.12, 0.3), (x, -0.2, 0.78), (x, 0.36, 0.8), (x, 0.52, 0.325)
    for a, b in ((A, B), (B, Cc), (A, Cc), (Cc, Dd), (B, Dd), (Dd, E)):
        parts.append(k.tube('frame', a, b, 0.024, c, 5))
    parts.append(k.box('saddle', (0.09, 0.24, 0.05), (x, -0.24, 0.86), tyre, 0.015))
    parts.append(k.tube('stem', Dd, (x, 0.33, 0.98), 0.018, steel(), 4))
    parts.append(k.tube('bars', (x - 0.24, 0.33, 0.98), (x + 0.24, 0.33, 0.98), 0.018, tyre, 5))


def bike_rack():
    """Three steel hoops in a row along X, with bikes locked to them pointing along Y."""
    p = []
    for i, x in enumerate((-0.8, 0.0, 0.8)):
        for y in (-0.3, 0.3):
            p.append(k.cyl('hoop_leg', 0.03, 0.72, (x, y, 0.36), steel(), verts=6))
        pts = [(x, 0.3 * math.cos(math.radians(a)), 0.72 + 0.12 * math.sin(math.radians(a))) for a in range(0, 181, 45)]
        for a, b in zip(pts, pts[1:]):
            p.append(k.tube('hoop_top', a, b, 0.03, steel(), 6))
    bike(p, -0.7, 0xD9262C, 'Red')
    bike(p, 0.1, 0x2B6FD0, 'Blue')
    bike(p, 0.9, 0xF2C21E, 'Yellow')
    return k.join('LDN_Prop_BikeRack', p)


def traffic_light():
    p = []
    b = black()
    p.append(k.cyl('foot', 0.14, 0.5, (0, 0, 0.25), b, r2=0.1, verts=8))
    p.append(k.cyl('pole', 0.06, 2.4, (0, 0, 1.6), b, verts=8))
    p.append(k.box('head', (0.36, 0.26, 0.95), (0, 0, 3.15), b, 0.05))
    for i, (nm, col) in enumerate((('Green', 0x3ED24A), ('AmberLamp', 0xFFA51E), ('RedLamp', 0xF0261E))):
        z = 2.86 + i * 0.29
        p.append(k.ball('lamp' + nm, (0.1, 0.05, 0.1), (0, 0.13, z), mat('Light' + nm, col, 0.3, emission=1.5), 10, 5))
        p.append(k.box('visor' + nm, (0.24, 0.12, 0.025), (0, 0.18, z + 0.115), b))
    return k.join('LDN_Prop_TrafficLight', p)


def belisha():
    """The striped pole of a zebra-crossing beacon. The flashing globe is added by the game."""
    p = []
    b = black()
    white = mat('White', 0xF4F2EC, 0.4)
    p.append(k.cyl('foot', 0.15, 0.45, (0, 0, 0.225), b, r2=0.1, verts=10))
    for i in range(6):
        p.append(k.cyl(f'stripe{i}', 0.058, 0.4, (0, 0, 0.65 + i * 0.4), white if i % 2 == 0 else b, verts=8))
    p.append(k.cyl('collar', 0.085, 0.07, (0, 0, 2.88), b, verts=8))
    return k.join('LDN_Prop_Belisha', p)


def planter():
    p = []
    p.append(k.box('tub', (0.6, 1.5, 0.5), (0, 0, 0.25), mat('PlanterGrey', 0x2A2C31, 0.6), 0.04))
    p.append(k.box('soil', (0.5, 1.4, 0.04), (0, 0, 0.5), mat('Soil', 0x4A3626, 0.9)))
    green = [mat('LeafGreenDark', 0x3A7A24, 0.8), mat('LeafGreen', 0x57A62E, 0.8), mat('LeafGreenLight', 0x86CC3E, 0.8)]
    rnd = random.Random(3)
    for i, y in enumerate((-0.48, 0.0, 0.48)):
        p.append(clump('bush', 0.3, (0, y, 0.62), green, 2, 30 + i, 0.7))
    for i, col in enumerate((0xFF5FA8, 0xFFD23A, 0xE53935, 0xFF8A3A, 0xF4F1EA, 0xFF5FA8, 0xFFD23A, 0xE53935)):
        p.append(k.ball('flower', 0.075, (rnd.uniform(-0.18, 0.18), -0.62 + i * 0.18, 0.82 + rnd.uniform(-0.04, 0.05)), mat(f'Flower{col:06X}', col, 0.6), 6, 4))
    return k.join('LDN_Prop_Planter', p)


MAKERS = [tree_plane, tree_round, tree_young, lamp, phone_box, pillar_box, bollard, bin_, bench, bus_stop, bike_rack, traffic_light, belisha, planter]


def build():
    reset_scene()
    M.clear()
    objs = []
    x = 0.0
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
    save_and_export('ldn_kit_street', objs)
    if '--render' in sys.argv:
        out = os.path.join(ROOT, 'art', 'renders')
        k.render(os.path.join(out, 'street_kit_trees.png'), objs[:4], view=(-20, 10), size=(1100, 620), margin=0.62)
        k.render(os.path.join(out, 'street_kit_props.png'), objs[4:], view=(-20, 14), size=(1400, 520), margin=0.5)
