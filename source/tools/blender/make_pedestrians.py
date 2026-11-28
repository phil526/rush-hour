"""Rush Hour: the eight zebra-crossing pedestrians, from art/sheets/rushhour_sheet_13_pedestrians.jpg.

Run:  .venv/bin/python tools/blender/make_pedestrians.py [name ...] [--render]
Each person is saved as assets/blender/ldn_pedestrian_<name>.blend and exported to
assets/models/ldn_pedestrian_<name>.glb with FIVE parts the game animates itself:
  body (torso, head and what they wear), leg_l, leg_r, arm_l, arm_r.
Each part's origin is its joint (hip or shoulder), so the game only has to turn it.
Built about 1.9 units tall, feet on the ground, facing +Y; the game scales each
person to their own height. arm_l (x < 0) carries things, arm_r shakes a fist.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from ldn_common import reset_scene, save_and_export, ROOT  # noqa: E402
import ldn_kit as k  # noqa: E402

HZ = 1.47                       # centre of the head
HR = (0.25, 0.235, 0.26)        # head radii
HIP = (0.11, 0.0, 0.66)
SHOULDER = (0.3, 0.0, 1.13)
HAND = (0.335, 0.015, 0.66)

PEOPLE = {
    'commuter': dict(skin=0x8A5A3C, hair=0x1A1412, top=0x2B3A67, sleeve=0x2B3A67, legs=0x26335C, shoes=0x4A2C1E, beard=True),
    'shopper': dict(skin=0xA9714B, hair=0x1A1412, top=0xE0A32E, sleeve=0xE0A32E, legs=0x3F6DB0, shoes=0xF2F0EA),
    'tourist': dict(skin=0xE8B48F, hair=0x7A4A28, top=0x1F3F8F, sleeve=0x1F3F8F, legs=0xB59B6A, shoes=0x55585E, beard=True, shorts=True, tee=True),
    'jogger': dict(skin=0x9A6544, hair=0x1A1412, top=0xA4E82E, sleeve=0xA4E82E, legs=0x1D1F24, shoes=0x1D1F24),
    'granny': dict(skin=0xB98263, hair=0xB9BCC4, top=0xB58AD0, sleeve=0xB58AD0, legs=0x9A6A50, shoes=0x1D1F24),
    'builder': dict(skin=0xE8B48F, hair=0x6B4226, top=0xF58220, sleeve=0x25272C, legs=0xB5935A, shoes=0xD9A441, beard=True),
    'student': dict(skin=0x7A4A2E, hair=0x16110F, top=0x1E8E8A, sleeve=0x1E8E8A, legs=0x25272C, shoes=0xF2F0EA),
    'chef': dict(skin=0x9A6544, hair=0x16110F, top=0xF4F2EC, sleeve=0xF4F2EC, legs=0x2A2E3A, shoes=0x17181C, beard=True),
}


def face_y(x, z):
    """The front surface of the head at (x, height z)."""
    t = 1 - (x / HR[0]) ** 2 - ((z - HZ) / HR[2]) ** 2
    return HR[1] * math.sqrt(max(t, 0.02))


def person(key):
    reset_scene()
    P = PEOPLE[key]
    M = {}

    def mat(name, colour, rough=0.65, **kw):
        if name not in M:
            M[name] = k.mat(name, colour, rough, **kw)
        return M[name]

    skin = mat('Skin', P['skin'])
    skin2 = mat('SkinShade', darker(P['skin'], 0.82))
    hair = mat('Hair', P['hair'], 0.8)
    top = mat('Top', P['top'])
    sleeve = mat('Sleeve', P['sleeve']) if P['sleeve'] != P['top'] else top
    legs = mat('Legs', P['legs'])
    shoes = mat('Shoes', P['shoes'], 0.5)
    white = mat('White', 0xF4F2EC)
    dark = mat('Dark', 0x17181C, 0.5)
    body, arm_l, arm_r, leg_l, leg_r = [], [], [], [], []
    arms = {-1: arm_l, 1: arm_r}
    legs_ = {-1: leg_l, 1: leg_r}

    # ---- torso, hips, neck, head
    torso = k.box('torso', (0.47, 0.3, 0.6), (0, 0, 0.93), top, 0.11, 3)
    body.append(torso)
    body.append(k.box('hips', (0.42, 0.27, 0.2), (0, 0, 0.68), legs, 0.08, 2))
    body.append(k.cyl('neck', 0.07, 0.12, (0, 0, 1.25), skin2, verts=10))
    body.append(k.ball('head', HR, (0, 0, HZ), skin, 16, 10))

    def chest(x, z):
        return k.hit(torso, (x, 5, z), (0, -1, 0))[0].y

    def back(x, z):
        return k.hit(torso, (x, -5, z), (0, 1, 0))[0].y

    # ---- face: friendly, readable from far away
    for sx in (-1, 1):
        ex, ez = sx * 0.09, HZ + 0.025
        if key != 'tourist':
            body.append(k.ball('eye', (0.046, 0.022, 0.054), (ex, face_y(ex, ez) - 0.004, ez), white, 10, 6))
            body.append(k.ball('pupil', (0.026, 0.014, 0.032), (ex, face_y(ex, ez) + 0.012, ez - 0.004), dark, 8, 5))
            body.append(k.box('brow', (0.085, 0.02, 0.022), (ex, face_y(ex, ez + 0.085) + 0.002, ez + 0.085), hair, rot=(0.2, sx * 0.12, 0)))
        body.append(k.ball('ear', (0.035, 0.035, 0.058), (sx * 0.243, -0.01, HZ - 0.02), skin, 8, 5))
    body.append(k.ball('nose', (0.03, 0.03, 0.028), (0, face_y(0, HZ - 0.045) + 0.008, HZ - 0.045), skin2, 8, 5))
    if P.get('beard'):
        body.append(k.ball('beard', (0.215, 0.2, 0.135), (0, 0.045, HZ - 0.13), hair, 14, 7))
        body.append(k.ball('mouth', (0.06, 0.02, 0.022), (0, 0.235, HZ - 0.115), mat('Mouth', 0xF4F2EC), 8, 4))
    else:
        mz = HZ - 0.115
        body.append(k.ball('mouth', (0.062, 0.016, 0.026), (0, face_y(0, mz) - 0.002, mz), mat('Mouth', 0x5A1A16), 8, 4))
        body.append(k.ball('teeth', (0.044, 0.014, 0.011), (0, face_y(0, mz) + 0.004, mz + 0.01), white, 8, 4))

    # ---- legs (origin at the hip) and shoes
    for sx in (-1, 1):
        L = legs_[sx]
        x = sx * HIP[0]
        if P.get('shorts'):
            L.append(k.capsule('thigh', (x, 0, HIP[2]), (x, 0, 0.42), 0.105, legs, 0.1))
            L.append(k.capsule('shin', (x, 0, 0.42), (x, 0, 0.16), 0.072, skin, 0.066))
            L.append(k.cyl('sock', 0.075, 0.1, (x, 0, 0.17), white, verts=10))
        elif key == 'granny':
            L.append(k.capsule('shin', (x, 0, HIP[2]), (x, 0, 0.12), 0.075, legs, 0.062))
        else:
            L.append(k.capsule('leg', (x, 0, HIP[2]), (x, 0, 0.13), 0.098, legs, 0.08))
        big = key == 'builder'
        L.append(k.pill('shoe', (0.155 if not big else 0.175, 0.28 if not big else 0.31, 0.12 if not big else 0.15), (x, 0.05, 0.062 if not big else 0.076), shoes, 1))
        if big:
            L.append(k.cyl('boot', 0.088, 0.14, (x, 0, 0.2), shoes, verts=10))
            L.append(k.ball('kneepad', (0.085, 0.05, 0.085), (x, 0.075, 0.42), dark, 8, 5))
        if key in ('jogger', 'student'):
            L.append(k.box('sole', (0.135, 0.25, 0.03), (x, 0.05, 0.016), mat('Sole', 0xA4E82E if key == 'jogger' else 0x2E9B5A)))
        if key == 'jogger':
            L.append(k.box('stripe', (0.012, 0.03, 0.44), (x + sx * 0.094, 0, 0.4), top))
        if key == 'student':
            L.append(k.box('pocket', (0.03, 0.12, 0.13), (x + sx * 0.088, 0, 0.4), mat('Pocket', 0x30333A)))
        if key == 'shopper':
            L.append(k.cyl('cuff', 0.09, 0.05, (x, 0, 0.17), mat('Cuff', 0x8FB2E0), verts=10))

    # ---- arms (origin at the shoulder), hanging a little away from the body
    for sx in (-1, 1):
        A = arms[sx]
        s, h = (sx * SHOULDER[0], 0, SHOULDER[2]), (sx * 0.332, 0.012, 0.74)
        if P.get('tee'):
            mid = (sx * 0.312, 0.005, 0.97)
            A.append(k.capsule('sleeve', s, mid, 0.085, sleeve, 0.08))
            A.append(k.capsule('forearm', mid, h, 0.066, skin, 0.06))
        else:
            A.append(k.capsule('arm', s, h, 0.08, sleeve, 0.066))
        A.append(k.ball('hand', (0.074, 0.08, 0.088), (sx * HAND[0], HAND[1], HAND[2]), skin, 10, 6))
        A.append(k.ball('thumb', (0.028, 0.035, 0.04), (sx * (HAND[0] - 0.05), HAND[1] + 0.05, HAND[2] + 0.02), skin, 6, 4))

    hx = -HAND[0]      # the carrying hand

    # ---- each person's hair, hat, clothes and what they carry
    if key == 'commuter':
        body.append(k.lumpy(k.ico('hair', (0.262, 0.25, 0.2), (0, -0.03, HZ + 0.13), hair, 2), 0.012, 1))
        cy = chest(0, 1.1)
        body.append(k.poly('shirt', [(-0.085, cy + 0.004, 1.215), (0.085, cy + 0.004, 1.215), (0, cy + 0.006, 0.98)], white, (0, 1, 0)))
        body.append(k.box('tie', (0.05, 0.016, 0.2), (0, cy + 0.012, 1.08), mat('Tie', 0xD0262C)))
        body.append(k.box('knot', (0.06, 0.02, 0.05), (0, cy + 0.014, 1.19), mat('Tie', 0xD0262C)))
        for sx in (-1, 1):
            body.append(k.poly('lapel', [(sx * 0.085, cy + 0.008, 1.215), (sx * 0.15, cy + 0.006, 1.16), (sx * 0.02, cy + 0.01, 0.96)], mat('Lapel', 0x202C52), (0, 1, 0)))
        arm_l.append(k.box('briefcase', (0.085, 0.36, 0.26), (hx, 0.02, 0.45), dark, 0.02))
        arm_l.append(k.box('clasp', (0.09, 0.07, 0.05), (hx, 0.02, 0.5), mat('Gold', 0xE0B030, 0.3, metallic=0.6)))
        arm_l.append(k.torus('handle', 0.05, 0.012, (hx, 0.02, 0.59), dark, 'X', 10, 4))
    elif key == 'shopper':
        body.append(k.ball('hair', (0.262, 0.252, 0.22), (0, -0.035, HZ + 0.1), hair, 14, 8))
        body.append(k.lumpy(k.ico('bun', 0.125, (0, -0.06, HZ + 0.36), hair, 2), 0.012, 2))
        gold = mat('Gold', 0xE0B030, 0.3, metallic=0.6)
        for sx in (-1, 1):
            body.append(k.torus('earring', 0.032, 0.008, (sx * 0.25, 0.0, HZ - 0.11), gold, 'X', 10, 4))
        body.append(k.cyl('coat_skirt', 0.25, 0.3, (0, 0, 0.56), top, r2=0.3, verts=14))
        body[-1].scale = (1, 0.7, 1); k._apply(body[-1])
        cy = chest(0, 1.1)
        body.append(k.poly('blouse', [(-0.08, cy + 0.004, 1.215), (0.08, cy + 0.004, 1.215), (0.05, cy + 0.006, 0.8), (-0.05, cy + 0.006, 0.8)], mat('Cream', 0xF2E6CC), (0, 1, 0)))
        bag = mat('Leather', 0x7A4426)
        body.append(k.pill('handbag', (0.09, 0.2, 0.16), (0.27, 0.0, 0.74), bag, 1))
        body.append(k.tube('strap', (0.2, 0.06, 1.2), (0.27, 0.02, 0.8), 0.012, bag, 5))
        body.append(k.tube('strap2', (0.2, -0.06, 1.2), (0.27, -0.02, 0.8), 0.012, bag, 5))
        for dy, col, nm in ((0.1, 0x2E8B4A, 'Green'), (-0.1, 0xE0302E, 'Red')):
            arm_l.append(k.box('bag' + nm, (0.09, 0.19, 0.26), (hx - 0.01, dy + 0.02, 0.42), mat('Bag' + nm, col), 0.012))
            arm_l.append(k.torus('bag_handle' + nm, 0.055, 0.008, (hx - 0.01, dy + 0.02, 0.57), white, 'X', 10, 4))
    elif key == 'tourist':
        hat = mat('Hat', 0xD9C08A)
        body.append(k.ball('hair', (0.255, 0.245, 0.2), (0, -0.04, HZ + 0.06), hair, 12, 6))
        body.append(k.cyl('brim', 0.33, 0.1, (0, 0.0, HZ + 0.14), hat, r2=0.225, verts=16))
        body.append(k.ball('crown', (0.23, 0.225, 0.15), (0, 0, HZ + 0.19), hat, 14, 6))
        body.append(k.cyl('hatband', 0.232, 0.04, (0, 0, HZ + 0.2), mat('HatBand', 0x8A6A3A), verts=16))
        gz = HZ + 0.02
        body.append(k.box('shades', (0.3, 0.03, 0.075), (0, face_y(0.08, gz) + 0.01, gz), dark, 0.012))
        body.append(k.box('shades_arm', (0.5, 0.2, 0.02), (0, 0.11, gz + 0.01), dark))
        # a simple Union flag on the chest: white and red bars on blue
        red = mat('FlagRed', 0xD0262C)
        cy = chest(0, 1.0)
        body.append(k.box('flag_w1', (0.36, 0.008, 0.1), (0, cy + 0.0, 1.0), white))
        body.append(k.box('flag_w2', (0.1, 0.008, 0.34), (0, cy + 0.0, 1.0), white))
        body.append(k.box('flag_r1', (0.37, 0.012, 0.05), (0, cy + 0.0, 1.0), red))
        body.append(k.box('flag_r2', (0.05, 0.016, 0.35), (0, cy + 0.0, 1.0), red))
        body.append(k.box('camera', (0.16, 0.09, 0.11), (0, cy + 0.06, 0.86), dark, 0.012))
        body.append(k.cyl('lens', 0.042, 0.08, (0, cy + 0.13, 0.86), mat('Lens', 0x3A3F4B, 0.3), 'Y', verts=10))
        for sx in (-1, 1):
            body.append(k.tube('cam_strap', (sx * 0.12, cy - 0.02, 1.21), (sx * 0.06, cy + 0.04, 0.9), 0.011, dark, 5))
            body.append(k.box('pack_strap', (0.05, 0.02, 0.4), (sx * 0.17, cy + 0.002, 1.02), dark))
        body.append(k.pill('backpack', (0.34, 0.2, 0.42), (0, back(0, 0.95) - 0.08, 0.98), mat('Pack', 0x25272C), 1))
        arm_l.append(k.torus('watch', 0.064, 0.014, (-0.326, 0.01, 0.78), dark, 'Z', 10, 4))
    elif key == 'jogger':
        body.append(k.ball('hair', (0.26, 0.25, 0.22), (0, -0.035, HZ + 0.09), hair, 14, 8))
        body.append(k.lumpy(k.ico('puff', (0.17, 0.17, 0.18), (0, -0.2, HZ + 0.27), hair, 2), 0.02, 3))
        body.append(k.torus('headband', 0.25, 0.028, (0, -0.02, HZ + 0.16), mat('Pink', 0xF0408A), 'Z', 16, 5, (1, 0.96, 1.3)))
        phones = mat('Phones', 0xF4F2EC, 0.4)
        for sx in (-1, 1):
            body.append(k.ball('cup', (0.045, 0.075, 0.085), (sx * 0.262, -0.01, HZ - 0.01), phones, 10, 5))
        pts = [(0.27 * math.cos(math.radians(a)), -0.01, HZ + 0.285 * math.sin(math.radians(a))) for a in range(0, 181, 30)]
        for a, b in zip(pts, pts[1:]):
            body.append(k.tube('phones_band', a, b, 0.016, phones, 5))
        cy = chest(0, 1.0)
        body.append(k.box('zip', (0.018, 0.01, 0.42), (0, cy + 0.002, 1.0), mat('Zip', 0x6FA020)))
        arm_l.append(k.cyl('armband', 0.086, 0.09, (-0.31, 0.003, 1.0), dark, verts=10))
        arm_l.append(k.box('phone', (0.02, 0.07, 0.12), (-0.395, 0.003, 1.0), mat('Lens', 0x3A3F4B, 0.3), 0.006))
    elif key == 'granny':
        body.append(k.ball('hair', (0.262, 0.255, 0.23), (0, -0.04, HZ + 0.09), hair, 14, 8))
        body.append(k.lumpy(k.ico('bun', 0.115, (0, -0.16, HZ + 0.3), hair, 2), 0.01, 4))
        frame = mat('Glasses', 0x6B2A3A, 0.4)
        gz = HZ + 0.025
        for sx in (-1, 1):
            body.append(k.torus('glasses', 0.058, 0.009, (sx * 0.09, face_y(0.09, gz) + 0.022, gz), frame, 'Y', 12, 4))
        body.append(k.box('bridge', (0.07, 0.012, 0.012), (0, face_y(0, gz) + 0.015, gz + 0.01), frame))
        cy = chest(0, 1.0)
        blouse = mat('Blouse', 0xF7EFE6)
        body.append(k.poly('blouse', [(-0.07, cy + 0.004, 1.215), (0.07, cy + 0.004, 1.215), (0.06, cy + 0.006, 0.7), (-0.06, cy + 0.006, 0.7)], blouse, (0, 1, 0)))
        pink = mat('Flower', 0xE86A9A)
        for i, (fx, fz) in enumerate(((-0.03, 1.12), (0.03, 1.0), (-0.025, 0.88), (0.03, 0.78))):
            body.append(k.ball('flower', (0.018, 0.008, 0.018), (fx, cy + 0.008, fz), pink, 6, 3))
        skirt = mat('Skirt', 0x6B3A78)
        body.append(k.cyl('skirt', 0.25, 0.5, (0, 0, 0.47), skirt, r2=0.33, verts=16))
        body[-1].scale = (1, 0.78, 1); k._apply(body[-1])
        bag = mat('Leather', 0x7A4426)
        body.append(k.pill('handbag', (0.09, 0.22, 0.18), (0.275, 0.0, 0.72), bag, 1))
        body.append(k.tube('strap', (-0.18, 0.1, 1.2), (0.26, 0.05, 0.78), 0.012, bag, 5))
        wood = mat('Stick', 0x7A4426)
        arm_l.append(k.tube('stick', (hx, 0.06, 0.7), (hx, 0.1, 0.0), 0.02, wood, 6))
        arm_l.append(k.tube('stick_handle', (hx, -0.04, 0.71), (hx, 0.09, 0.71), 0.022, wood, 6))
    elif key == 'builder':
        hat = mat('HardHat', 0xF7C81E, 0.35)
        body.append(k.ball('hair', (0.255, 0.245, 0.2), (0, -0.04, HZ + 0.05), hair, 12, 6))
        body.append(k.ball('hardhat', (0.275, 0.28, 0.2), (0, 0.0, HZ + 0.14), hat, 16, 8))
        body.append(k.cyl('hat_brim', 0.3, 0.03, (0, 0.05, HZ + 0.12), hat, verts=16))
        body[-1].scale = (1, 1.12, 1); k._apply(body[-1])
        body.append(k.box('hat_ridge', (0.05, 0.34, 0.04), (0, 0, HZ + 0.318), hat, 0.015))
        silver = mat('Reflective', 0xD8DCE2, 0.3)
        for z in (0.8, 1.0):
            body.append(k.box('band', (0.478, 0.308, 0.05), (0, 0, z), silver, 0.11, 3))
        cy = chest(0.11, 1.1)
        for sx in (-1, 1):
            body.append(k.box('brace', (0.05, 0.03, 0.2), (sx * 0.12, cy - 0.002, 1.1), silver))
        body.append(k.ball('hood', (0.17, 0.1, 0.09), (0, -0.11, 1.24), sleeve, 10, 5))
        body.append(k.poly('hoodie', [(-0.075, chest(0, 1.18) + 0.006, 1.2), (0.075, chest(0, 1.18) + 0.006, 1.2), (0, chest(0, 1.06) + 0.008, 1.06)], sleeve, (0, 1, 0)))
        body.append(k.box('belt', (0.43, 0.275, 0.05), (0, 0, 0.7), dark, 0.02))
        body.append(k.box('pouch', (0.1, 0.05, 0.12), (0.15, 0.14, 0.66), mat('Pouch', 0x3A3023), 0.01))
    elif key == 'student':
        beanie = mat('Beanie', 0x1F2A44)
        body.append(k.ball('beanie', (0.268, 0.258, 0.22), (0, -0.02, HZ + 0.12), beanie, 14, 8))
        body.append(k.torus('beanie_cuff', 0.245, 0.04, (0, -0.02, HZ + 0.115), beanie, 'Z', 16, 5, (1, 0.97, 1.2)))
        for i in range(9):
            a = math.radians(-30 + i * 30)
            body.append(k.capsule('twist', (0.235 * math.cos(a), -0.235 * math.sin(a) - 0.0, HZ + 0.1), (0.25 * math.cos(a), -0.25 * math.sin(a), HZ - 0.1), 0.036, hair, 0.03, 6))
        phones = mat('Phones', 0x30333A, 0.4)
        body.append(k.torus('phones', 0.135, 0.028, (0, 0.01, 1.235), phones, 'Z', 14, 5, (1, 0.9, 1)))
        for sx in (-1, 1):
            body.append(k.ball('cup', (0.05, 0.06, 0.06), (sx * 0.11, 0.1, 1.21), phones, 8, 5))
        body.append(k.ball('hood', (0.19, 0.11, 0.1), (0, -0.12, 1.22), top, 10, 5))
        cy = chest(0, 0.8)
        body.append(k.box('pouch', (0.26, 0.02, 0.12), (0, cy + 0.0, 0.78), mat('TopShade', darker(P['top'], 0.85)), 0.008))
        pack = mat('Pack', 0x1F2A44)
        body.append(k.pill('backpack', (0.36, 0.2, 0.44), (0, back(0, 0.95) - 0.08, 0.98), pack, 1))
        for sx in (-1, 1):
            body.append(k.box('pack_strap', (0.05, 0.02, 0.36), (sx * 0.17, chest(0.17, 1.05) + 0.002, 1.04), pack))
    elif key == 'chef':
        body.append(k.ball('hair', (0.256, 0.246, 0.2), (0, -0.04, HZ + 0.06), hair, 12, 6))
        body.append(k.cyl('hat_band', 0.2, 0.2, (0, -0.01, HZ + 0.3), white, verts=16))
        body.append(k.lumpy(k.ico('hat_top', (0.27, 0.27, 0.15), (0, -0.01, HZ + 0.45), white, 2), 0.012, 5))
        grey = mat('Button', 0x4A4D55)
        cy = chest(0.06, 1.05)
        for i in range(3):
            for sx in (-1, 1):
                body.append(k.ball('button', 0.017, (sx * 0.06, cy + 0.004, 1.14 - i * 0.09), grey, 6, 3))
        body.append(k.poly('collar', [(-0.09, chest(0, 1.2) + 0.004, 1.22), (0.09, chest(0, 1.2) + 0.004, 1.22), (0, cy + 0.006, 1.14)], mat('Neckerchief', 0xD0262C), (0, 1, 0)))
        blue = mat('ApronBlue', 0x3550B0)
        ay = 0.165
        body.append(k.box('apron', (0.42, 0.02, 0.4), (0, ay, 0.66), blue))
        n = 6
        for i in range(n):
            for j in range(n):
                if (i + j) % 2 == 0:
                    x0, z0 = -0.21 + i * 0.07, 0.46 + j * 0.4 / n
                    body.append(k.face('check', '+Y', (x0, x0 + 0.07), (z0, z0 + 0.4 / n), ay + 0.012, white))
        body.append(k.box('apron_tie', (0.475, 0.305, 0.04), (0, 0, 0.86), white, 0.02))

    name = 'LDN_Pedestrian_' + key.capitalize()
    out = [k.join(name + '_body', body, (0, 0, 0))]
    for sx, tag in ((-1, 'l'), (1, 'r')):
        out.append(k.join(f'{name}_leg_{tag}', legs_[sx], (sx * HIP[0], HIP[1], HIP[2])))
        out.append(k.join(f'{name}_arm_{tag}', arms[sx], (sx * SHOULDER[0], SHOULDER[1], SHOULDER[2])))
    return out


def darker(colour, f):
    return (int((colour >> 16 & 255) * f) << 16) | (int((colour >> 8 & 255) * f) << 8) | int((colour & 255) * f)


if __name__ == '__main__':
    todo = [a for a in sys.argv[1:] if a in PEOPLE] or list(PEOPLE)
    for key in todo:
        objs = person(key)
        total, dims = k.report(objs)
        print(key, 'triangles', total, 'size', dims)
        save_and_export('ldn_pedestrian_' + key, objs)
        if '--render' in sys.argv:
            out = os.path.join(ROOT, 'art', 'renders')
            k.render(os.path.join(out, f'ped_{key}_front.png'), objs, view=(-22, 8), size=(360, 600), margin=1.02)
            k.render(os.path.join(out, f'ped_{key}_side.png'), objs, view=(-90, 4), size=(360, 600), margin=1.02)
