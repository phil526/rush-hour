"""Rush Hour: black cab, delivery van and hatchback, from art/sheets/rushhour_sheet_05_taxi.jpg and _06_van_hatchback.jpg.

Run:  .venv/bin/python tools/blender/make_cars.py [taxi|van|car] [--render]
Each body is a soft "cage" (rings of points rounded by subdivision) with the windows
painted straight onto it, then lamps, bumpers, wheels and trim are sat on its surface.
Front faces +Y. The game recolours LDN_MAT_CarPaint and LDN_MAT_VanStripe for variety.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from ldn_common import reset_scene, save_and_export, ROOT  # noqa: E402
import ldn_kit as k  # noqa: E402


def ring(y, z0, zb, xw, zt, xr):
    """One slice of a car body: floor edge, sill, belt (widest), roof edge and crown, on both sides."""
    drop = min(0.07, max(0.015, (zt - zb) * 0.22))
    half = [(xw * 0.8, z0), (xw * 0.985, z0 + 0.2), (xw, zb), (xr, zt - drop), (xr * 0.42, zt)]
    return [(x, y, z) for x, z in half] + [(-x, y, z) for x, z in reversed(half)]


def shell(name, stations, gaps, mats, size, **kw):
    """stations: (y, z0, zb, xw, zt, xr). gaps: one 5-letter word per space between stations
    (sill, door, window, roof side, roof middle): b body, g glass, d dark trim, s stripe."""
    order = 'bgds'

    def pick(i, j):
        if i < 0 or i >= len(gaps):
            return 0
        if j == 9:
            return 2
        return order.index(gaps[i][j if j <= 4 else 8 - j])

    kw.setdefault('firm', 0.3)
    body = k.cage(name, [ring(*s) for s in stations], mats, pick, **kw)
    L, W, z0, H = size
    return k.fit(body, (-W / 2, -L / 2, z0), (W / 2, L / 2, H))


def common():
    return dict(
        glass=k.mat('Glass', 0x27507F, 0.12), shine=k.mat('GlassShine', 0x6FA3D6, 0.1), trim=k.mat('Trim', 0x17181C, 0.5),
        tyre=k.mat('Tyre', 0x141519, 0.85), lamp=k.mat('Headlamp', 0xFFE9A8, 0.2, emission=1.5), amber=k.mat('Amber', 0xFFA51E, 0.3, emission=0.6),
        tail=k.mat('TailLamp', 0xF0261E, 0.3, emission=0.6), white=k.mat('White', 0xF2F0EA, 0.4), chrome=k.mat('Chrome', 0xC9CED6, 0.22, 0.7),
        plate=k.mat('PlateYellow', 0xF2CC1F, 0.5), grey=k.mat('DarkGrey', 0x33363D, 0.6), hub=k.mat('Hub', 0xB9BCC4, 0.3, 0.5))


def side_x(body, y, z):
    """How far out the body's flank is at (y, z) (the nearest height that has a flank, if the roof curves away)."""
    for i in range(12):
        try:
            return k.hit(body, (5, y, z - i * 0.03), (-1, 0, 0))[0].x
        except RuntimeError:
            pass
    raise RuntimeError(f'no flank at y {y} z {z}')


def flank(body, y, z):
    """The point on the body's right flank at (y, z), or just below if the roof has curved away there."""
    for i in range(14):
        try:
            return k.hit(body, (5, y, z - i * 0.025), (-1, 0, 0))[0]
        except RuntimeError:
            pass
    raise RuntimeError(f'no flank at y {y} z {z}')


def wheels(parts, body, m, ys, r, w, hub, cap, arch=True):
    for y in ys:
        x = side_x(body, y, r + 0.12)
        for sx in (-1, 1):
            if arch:
                parts.append(k.cyl('arch', r + 0.09, 0.08, (sx * (x - 0.035), y, r), m['trim'], 'X', verts=20))
            parts.append(k.wheel('wheel', r, w, (sx * (x - w / 2 + 0.035), y, r), m['tyre'], hub, cap))


def on_side(parts, body, nm, y, z, size, material, bev=0.012):
    """A small block sat on both flanks (door handles, side repeaters)."""
    x = side_x(body, y, z)
    for sx in (-1, 1):
        parts.append(k.box(nm, size, (sx * x, y, z), material, bev))


def pillars(parts, body, a, b, r, material):
    """Body-coloured bars across the glass, from (y, z) to (y, z) on both flanks (windscreen pillars)."""
    pa, pb = flank(body, *a), flank(body, *b)
    for sx in (-1, 1):
        parts.append(k.tube('pillar', (sx * (pa.x - r * 0.5), pa.y, pa.z), (sx * (pb.x - r * 0.5), pb.y, pb.z), r, material, 6))


def mirrors(parts, body, y, z, material, size=(0.1, 0.07, 0.15)):
    x = side_x(body, y, z)
    for sx in (-1, 1):
        parts.append(k.tube('mstalk', (sx * (x - 0.02), y, z), (sx * (x + 0.1), y + 0.02, z + 0.02), 0.022, material, 5))
        parts.append(k.pill('mirror', (size[0], size[1], size[2]), (sx * (x + 0.13), y + 0.03, z + 0.05), material, 1))


# ------------------------------------------------------------------ black cab

def taxi():
    reset_scene()
    m = common()
    black = k.mat('TaxiBlack', 0x15161A, 0.18)
    sign = k.mat('TaxiSign', 0xFFB000, 0.3, emission=1.2)
    L, W, H = 4.5, 1.85, 1.88
    st = [
        (2.25, 0.36, 0.82, 0.80, 0.96, 0.56),
        (2.12, 0.30, 0.88, 0.90, 1.02, 0.60),
        (1.55, 0.27, 0.98, 0.93, 1.10, 0.60),
        (1.02, 0.27, 1.12, 0.94, 1.20, 0.70),
        (0.60, 0.27, 1.17, 0.94, 1.86, 0.72),
        (-0.10, 0.27, 1.17, 0.94, 1.88, 0.73),
        (-0.22, 0.27, 1.17, 0.94, 1.88, 0.73),
        (-0.97, 0.27, 1.17, 0.94, 1.88, 0.73),
        (-1.09, 0.27, 1.17, 0.94, 1.88, 0.73),
        (-1.58, 0.27, 1.17, 0.94, 1.86, 0.72),
        (-1.98, 0.28, 1.15, 0.93, 1.34, 0.74),
        (-2.16, 0.30, 1.04, 0.92, 1.14, 0.70),
        (-2.25, 0.36, 0.98, 0.86, 1.08, 0.64),
    ]
    gaps = ['bbbbb', 'bbbbb', 'bbbbb', 'bbbgg', 'bbgbb', 'bbbbb', 'bbgbb', 'bbbbb', 'bbgbb', 'bbbgg', 'bbbbb', 'bbbbb']
    body = shell('body', st, gaps, [black, m['glass'], m['trim']], (L, W, 0.27, H))
    parts = [body]
    add = parts.append
    wheels(parts, body, m, (1.38, -1.40), 0.36, 0.24, m['trim'], m['chrome'])
    for sx in (-1, 1):   # chrome hubcaps
        for y in (1.38, -1.40):
            x = side_x(body, y, 0.48)
            add(k.ball('hubcap', (0.05, 0.19, 0.19), (sx * (x + 0.035), y, 0.36), m['chrome'], 10, 4))
    # upright chrome grille
    fy = k.hit(body, (0, 5, 0.8), (0, -1, 0))[0].y
    add(k.box('grille', (0.6, 0.1, 0.56), (0, fy + 0.0, 0.82), m['chrome'], 0.04))
    for i in range(-3, 4):
        add(k.box('gbar', (0.03, 0.02, 0.44), (i * 0.075, fy + 0.055, 0.81), m['grey']))
    add(k.pill('grille_top', (0.66, 0.14, 0.09), (0, fy, 1.11), m['chrome'], 1))
    for sx in (-1, 1):
        add(k.stud('lamp', body, (sx * 0.66, 5, 0.9), (0, -1, 0), (0.15, 0.1, 0.15), m['lamp'], 0.2))
        add(k.stud('lamp_rim', body, (sx * 0.66, 5, 0.9), (0, -1, 0), (0.18, 0.07, 0.18), m['chrome'], 0.5))
        add(k.stud('ind', body, (sx * 0.66, 5, 0.62), (0, -1, 0), (0.06, 0.05, 0.06), m['amber'], 0.2))
        add(k.stud('tail', body, (sx * 0.74, -5, 0.98), (0, 1, 0), (0.075, 0.06, 0.13), m['tail'], 0.6))
        add(k.stud('tail_a', body, (sx * 0.74, -5, 1.2), (0, 1, 0), (0.065, 0.05, 0.075), m['amber'], 0.6))
    for y, nm in ((L / 2 + 0.02, 'f'), (-L / 2 - 0.02, 'r')):
        add(k.box('bumper_' + nm, (W + 0.04, 0.13, 0.12), (0, y, 0.43), m['chrome'], 0.045, 3))
        for sx in (-1, 1):
            add(k.pill('rider_' + nm, (0.08, 0.1, 0.26), (sx * 0.5, y + (0.03 if nm == 'f' else -0.03), 0.47), m['chrome'], 1))
    add(k.face('plate_f', '+Y', (-0.26, 0.26), (0.38, 0.5), L / 2 + 0.09, m['white'], 0.01))
    ry = k.hit(body, (0, -5, 0.75), (0, 1, 0))[0].y
    add(k.face('plate_r', '-Y', (-0.27, 0.27), (0.68, 0.82), -ry + 0.012, m['plate'], 0.01))
    add(k.box('boot_handle', (0.5, 0.05, 0.05), (0, ry - 0.0, 0.93), m['chrome'], 0.015))
    # roof sign
    add(k.pill('sign', (0.56, 0.2, 0.17), (0, 0.42, H + 0.06), sign, 2))
    add(k.label('sign_text', 'TAXI', 0.105, '+Y', (0, H + 0.06), 0.42 + 0.094, m['trim']))
    add(k.label('sign_text_r', 'TAXI', 0.105, '-Y', (0, H + 0.06), -0.42 + 0.094, m['trim']))
    for y in (0.28, -0.55):
        on_side(parts, body, 'handle', y - 0.22, 1.02, (0.035, 0.16, 0.04), m['chrome'])
    on_side(parts, body, 'repeater', 1.2, 0.95, (0.03, 0.08, 0.045), m['amber'])
    mirrors(parts, body, 0.72, 1.2, black)
    return k.join('LDN_Vehicle_Taxi_Black', parts)


# ------------------------------------------------------------------ hatchback

def hatchback():
    reset_scene()
    m = common()
    paint = k.mat('CarPaint', 0x1E5FC4, 0.2)
    L, W, H = 3.95, 1.8, 1.6
    st = [
        (1.975, 0.34, 0.66, 0.78, 0.76, 0.56),
        (1.83, 0.27, 0.72, 0.85, 0.80, 0.60),
        (1.38, 0.26, 0.90, 0.90, 0.98, 0.66),
        (0.98, 0.26, 1.05, 0.90, 1.12, 0.70),
        (0.50, 0.26, 1.09, 0.90, 1.53, 0.68),
        (-0.28, 0.26, 1.09, 0.90, 1.56, 0.69),
        (-0.38, 0.26, 1.09, 0.90, 1.56, 0.69),
        (-1.30, 0.26, 1.09, 0.90, 1.55, 0.68),
        (-1.74, 0.27, 1.08, 0.89, 1.14, 0.72),
        (-1.90, 0.30, 0.98, 0.86, 1.04, 0.66),
        (-1.975, 0.34, 0.92, 0.82, 1.0, 0.62),
    ]
    gaps = ['bbbbb', 'bbbbb', 'bbbbb', 'bbggg', 'bbgbb', 'bbbbb', 'bbgbb', 'bbbgg', 'bbbbb', 'bbbbb']
    body = shell('body', st, gaps, [paint, m['glass'], m['trim']], (L, W, 0.26, H))
    parts = [body]
    add = parts.append
    wheels(parts, body, m, (1.2, -1.3), 0.35, 0.22, m['hub'], m['grey'])
    pillars(parts, body, (0.96, 1.1), (0.52, 1.47), 0.045, paint)
    for sx in (-1, 1):
        add(k.stud('lamp', body, (sx * 0.6, 5, 0.74), (0, -1, 0), (0.17, 0.12, 0.1), m['lamp'], 0.62))
        add(k.stud('fog', body, (sx * 0.62, 5, 0.42), (0, -1, 0), (0.065, 0.05, 0.065), m['lamp'], 0.3))
        add(k.stud('tail', body, (sx * 0.68, -5, 0.95), (0, 1, 0), (0.12, 0.09, 0.14), m['tail'], 0.62))
    fy = k.hit(body, (0, 5, 0.6), (0, -1, 0))[0].y
    add(k.face('grille', '+Y', (-0.36, 0.36), (0.6, 0.68), fy + 0.01, m['trim'], 0.03))
    fy2 = k.hit(body, (0, 5, 0.42), (0, -1, 0))[0].y
    add(k.face('intake', '+Y', (-0.42, 0.42), (0.34, 0.5), fy2 + 0.012, m['trim'], 0.05))
    add(k.disc('badge', '+Y', (0, 0.74), 0.045, k.hit(body, (0, 5, 0.74), (0, -1, 0))[0].y + 0.01, m['chrome'], 10, squash=0.6))
    ry = k.hit(body, (0, -5, 0.62), (0, 1, 0))[0].y
    add(k.face('plate_r', '-Y', (-0.26, 0.26), (0.58, 0.7), -ry + 0.012, m['plate'], 0.01))
    for sx in (-1, 1):
        add(k.face('reflector', '-Y', (sx * 0.6 - 0.09, sx * 0.6 + 0.09), (0.4, 0.45), -k.hit(body, (sx * 0.6, -5, 0.42), (0, 1, 0))[0].y + 0.01, m['tail'], 0.01))
    for y in (0.1, -0.75):
        on_side(parts, body, 'handle', y - 0.25, 0.98, (0.03, 0.15, 0.04), paint)
    on_side(parts, body, 'repeater', 1.25, 0.86, (0.03, 0.08, 0.04), m['amber'])
    mirrors(parts, body, 0.62, 1.1, paint, (0.12, 0.08, 0.13))
    add(k.tube('aerial', (0, -0.9, H - 0.02), (0, -1.12, H + 0.22), 0.012, m['trim'], 4))
    return k.join('LDN_Vehicle_Car_Hatchback', parts)


# ------------------------------------------------------------------ delivery van

def van():
    reset_scene()
    m = common()
    white = k.mat('VanWhite', 0xF0F0EC, 0.3)
    stripe = k.mat('VanStripe', 0xE0191E, 0.35)
    L, W, H = 5.2, 2.05, 2.36
    st = [
        (2.60, 0.36, 0.80, 0.92, 0.94, 0.74),
        (2.50, 0.30, 0.82, 0.99, 0.98, 0.80),
        (1.86, 0.30, 1.26, 1.02, 1.34, 0.86),
        (1.00, 0.30, 1.34, 1.02, 2.30, 0.90),
        (0.62, 0.30, 1.34, 1.02, 2.36, 0.92),
        (0.50, 0.30, 1.34, 1.02, 2.36, 0.92),
        (-1.00, 0.30, 1.34, 1.02, 2.36, 0.92),
        (-2.46, 0.30, 1.34, 1.02, 2.36, 0.92),
        (-2.58, 0.32, 1.34, 1.00, 2.33, 0.90),
        (-2.60, 0.40, 1.30, 0.94, 2.24, 0.82),
    ]
    gaps = ['dbbbb', 'dbbbb', 'dbggg', 'dbgbb', 'dbbbb', 'dbbbb', 'dbbbb', 'dbbbb', 'bbbbb']
    body = shell('body', st, gaps, [white, m['glass'], m['grey'], stripe], (L, W, 0.3, H),
                 ring_crease={7: 0.7, 8: 0.8, 9: 0.8}, line_crease={3: 0.55, 6: 0.55})
    parts = [body]
    add = parts.append
    wheels(parts, body, m, (1.7, -1.6), 0.4, 0.26, m['hub'], m['chrome'])
    pillars(parts, body, (1.84, 1.34), (1.02, 2.2), 0.05, white)
    # the red stripe along the load box, and the back doors
    xs = side_x(body, -0.8, 1.1)
    for facing in ('+X', '-X'):
        add(k.face('stripe' + facing, facing, (-2.5, 0.42), (1.04, 1.16), xs + 0.008, stripe))
        add(k.face('slider' + facing, facing, (-0.64, -0.62), (0.56, 2.1), xs + 0.006, m['hub']))
    ry = k.hit(body, (0, -5, 1.2), (0, 1, 0))[0].y
    add(k.face('doorline', '-Y', (-0.012, 0.012), (0.5, 2.18), -ry + 0.008, m['hub']))
    add(k.face('stripe_r', '-Y', (-0.8, 0.8), (1.04, 1.16), -ry + 0.009, stripe))
    add(k.box('door_handle_r', (0.2, 0.04, 0.06), (0.14, ry - 0.01, 1.1), m['trim'], 0.012))
    add(k.box('stop_lamp', (0.34, 0.04, 0.06), (0, ry + 0.02, 2.2), m['tail'], 0.015))
    for sx in (-1, 1):
        add(k.box('tail', (0.13, 0.05, 0.5), (sx * 0.92, ry + 0.005, 1.08), m['tail'], 0.02))
        add(k.box('tail_a', (0.11, 0.055, 0.14), (sx * 0.92, ry + 0.005, 1.14), m['amber'], 0.02))
        add(k.stud('lamp', body, (sx * 0.74, 5, 0.98), (0, -1, 0), (0.2, 0.1, 0.13), m['lamp'], 0.2))
        add(k.stud('fog', body, (sx * 0.74, 5, 0.56), (0, -1, 0), (0.08, 0.05, 0.05), m['amber'], 0.3))
    fy = k.hit(body, (0, 5, 0.95), (0, -1, 0))[0].y
    add(k.face('grille', '+Y', (-0.5, 0.5), (0.86, 1.1), fy + 0.012, m['trim'], 0.04))
    for i in range(3):
        add(k.face(f'gbar{i}', '+Y', (-0.45, 0.45), (0.9 + i * 0.065, 0.925 + i * 0.065), fy + 0.02, m['grey']))
    add(k.box('bumper_f', (W - 0.04, 0.2, 0.34), (0, L / 2 - 0.04, 0.5), m['grey'], 0.06, 3))
    add(k.box('bumper_r', (W - 0.04, 0.14, 0.2), (0, -L / 2 + 0.0, 0.45), m['grey'], 0.05, 3))
    add(k.face('plate_f', '+Y', (-0.26, 0.26), (0.4, 0.52), L / 2 + 0.065, m['white'], 0.01))
    add(k.face('plate_r', '-Y', (-0.26, 0.26), (0.62, 0.74), -ry + 0.012, m['plate'], 0.01))
    on_side(parts, body, 'handle', 0.74, 1.1, (0.035, 0.16, 0.05), m['trim'])
    xd = side_x(body, 0.55, 1.0)
    for facing in ('+X', '-X'):
        add(k.face('cabline' + facing, facing, (0.55, 0.57), (0.56, 2.1), xd + 0.006, m['hub']))
    mirrors(parts, body, 1.6, 1.42, m['trim'], (0.14, 0.09, 0.3))
    return k.join('LDN_Vehicle_Van_Delivery', parts)


MAKERS = {'taxi': (taxi, 'ldn_vehicle_taxi_black'), 'car': (hatchback, 'ldn_vehicle_car_hatchback'), 'van': (van, 'ldn_vehicle_van_delivery')}

if __name__ == '__main__':
    todo = [a for a in sys.argv[1:] if a in MAKERS] or list(MAKERS)
    for key in todo:
        fn, name = MAKERS[key]
        obj = fn()
        print(key, 'triangles', k.tris(obj), 'size', tuple(round(v, 2) for v in obj.dimensions))
        save_and_export(name, [obj])
        if '--render' in sys.argv:
            out = os.path.join(ROOT, 'art', 'renders')
            for nm, view in (('front', (-38, 14)), ('side', (-90, 4)), ('rear', (142, 14))):
                k.render(os.path.join(out, f'{key}_{nm}.png'), [obj], view=view, size=(600, 420))
