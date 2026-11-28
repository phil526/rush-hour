"""Rush Hour: the red double-decker bus, built from art/sheets/rushhour_sheet_04_bus.jpg.

Run:  .venv/bin/python tools/blender/make_bus.py [--render]
Makes assets/blender/ldn_vehicle_bus_doubledecker.blend and assets/models/ldn_vehicle_bus_doubledecker.glb.
Size 10.5 x 2.5 x 4.4 m (the game's collision box). Front faces +Y. The door is on the left (-X), as in London.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from ldn_common import reset_scene, save_and_export, ROOT  # noqa: E402
import ldn_kit as k  # noqa: E402

L, W, H = 10.5, 2.5, 4.4
F, R, S = L / 2, -L / 2, W / 2


def build():
    reset_scene()
    red = k.mat('BusRed', 0xE0191E, 0.32)
    red2 = k.mat('BusRedDark', 0xB01218, 0.4)
    black = k.mat('Trim', 0x17181C, 0.5)
    skirt = k.mat('Skirt', 0x26282D, 0.6)
    glass = k.mat('Glass', 0x2F5F96, 0.12)
    shine = k.mat('GlassShine', 0x6FA3D6, 0.1)
    tyre = k.mat('Tyre', 0x141519, 0.85)
    lamp = k.mat('Headlamp', 0xFFE9A8, 0.2, emission=1.5)
    amber = k.mat('Amber', 0xFFA51E, 0.3, emission=0.6)
    tail = k.mat('TailLamp', 0xF0261E, 0.3, emission=0.6)
    white = k.mat('White', 0xF2F0EA, 0.4)
    yellow = k.mat('BlindYellow', 0xF7D21E, 0.4, emission=0.8)
    chrome = k.mat('Chrome', 0xC9CED6, 0.25, 0.6)
    plate = k.mat('PlateYellow', 0xF2CC1F, 0.5)
    seat = k.mat('Seat', 0x254C86, 0.7)
    parts = []
    add = parts.append

    # body: a tall box with a rounded roof line and soft edges
    add(k.profile('body', k.rect_yz(R, F, 0.5, H, 0.3, 4), W, red, bev=0.1, seg=3))
    add(k.box('skirt', (W + 0.02, L + 0.02, 0.3), (0, 0, 0.41), skirt, 0.04))
    add(k.box('deckband', (W + 0.03, L + 0.03, 0.09), (0, 0, 2.52), red2, 0.02))
    add(k.box('roofpanel', (W - 0.5, L - 0.9, 0.05), (0, 0, H + 0.005), red2, 0.02))

    def window(nm, facing, a, b, d, r=0.07):
        """Black frame, blue pane and a paler streak of reflection."""
        add(k.face(nm + '_f', facing, (a[0] - 0.05, a[1] + 0.05), (b[0] - 0.05, b[1] + 0.05), d, black, r + 0.03))
        add(k.face(nm, facing, a, b, d + 0.008, glass, r))
        w, h = a[1] - a[0], b[1] - b[0]
        if w > 0.5 and h > 0.4:
            u = a[0] + w * 0.56
            pts = [(u, b[0] + h * 0.12), (u + w * 0.16, b[0] + h * 0.12), (u + w * 0.34, b[1] - h * 0.12), (u + w * 0.18, b[1] - h * 0.12)]
            dd = d + 0.014
            p3 = [((dd if facing == '+X' else -dd), x, z) if facing in ('+X', '-X') else (x, (dd if facing == '+Y' else -dd), z) for x, z in pts]
            add(k.poly(nm + '_s', p3, shine, k.AXES[facing]))

    side = S + 0.012
    for facing in ('+X', '-X'):
        # upper deck: six panes
        edges = [4.5, 3.02, 1.52, 0.02, -1.48, -2.98, -4.6]
        for i in range(6):
            window(f'up{facing}{i}', facing, (edges[i + 1] + 0.07, edges[i] - 0.07), (3.26, 3.98), side)
        # lower deck
        if facing == '+X':
            window('cab' + facing, facing, (3.45, 4.6), (1.5, 2.32), side)
            low = [3.2, 1.75, 0.3, -1.15, -2.6, -4.05]
        else:
            # the doors, at the front on the pavement side
            add(k.face('door_f', facing, (3.25, 4.6), (0.42, 2.36), side, black, 0.06))
            for j, (y0, y1) in enumerate(((3.31, 3.9), (3.95, 4.54))):
                add(k.face(f'door{j}', facing, (y0, y1), (0.52, 2.3), side + 0.008, glass, 0.04))
                add(k.face(f'rail{j}', facing, (y0 + 0.08, y0 + 0.13) if j else (y1 - 0.13, y1 - 0.08), (0.9, 1.7), side + 0.016, yellow, 0.02))
            low = [3.05, 1.65, 0.25, -1.15, -2.6, -4.05]
        for i in range(len(low) - 1):
            window(f'low{facing}{i}', facing, (low[i + 1] + 0.07, low[i] - 0.07), (1.5, 2.32), side)
        # engine vent near the back, and a filler cap
        add(k.face('vent' + facing, facing, (-4.9, -4.25), (0.75, 1.3), side, black, 0.04))
        for i in range(4):
            add(k.face(f'ventbar{facing}{i}', facing, (-4.84, -4.31), (0.82 + i * 0.12, 0.87 + i * 0.12), side + 0.008, skirt))
        # wheel arches
        for y in (2.55, -3.0):
            add(k.cyl('arch' + facing, 0.68, 0.06, ((S - 0.01) * (1 if facing == '+X' else -1), y, 0.56), black, 'X', verts=22))
    for y in (2.55, -3.0):
        for sx in (-1, 1):
            add(k.wheel('wheel', 0.53, 0.34, (sx * (S - 0.13), y, 0.53), tyre, red, chrome))

    # front
    fr = F + 0.012
    window('screen_up', '+Y', (-1.1, 1.1), (3.24, 3.98), fr, 0.1)
    window('screen_low', '+Y', (-1.12, 1.12), (1.4, 2.34), fr, 0.1)
    add(k.face('blind', '+Y', (-0.78, 0.78), (2.6, 3.06), fr, black, 0.05))
    add(k.label('route', '24', 0.4, '+Y', (0, 2.83), fr + 0.008, yellow))
    add(k.face('grille', '+Y', (-0.5, 0.5), (0.62, 1.12), fr, black, 0.05))
    for i in range(5):
        add(k.face(f'slat{i}', '+Y', (-0.44, 0.44), (0.67 + i * 0.09, 0.71 + i * 0.09), fr + 0.008, red))
    for sx in (-1, 1):
        add(k.disc('lamp_rim', '+Y', (sx * 0.89, 0.9), 0.23, fr, chrome, 16))
        add(k.ball('lamp', (0.19, 0.07, 0.19), (sx * 0.89, fr, 0.9), lamp, 14, 6))
        add(k.disc('indicator', '+Y', (sx * 0.89, 1.26), 0.075, fr, amber, 10))
        # mirrors on stalks
        add(k.tube('stalk', (sx * (S - 0.05), F - 0.25, 2.5), (sx * (S + 0.2), F + 0.08, 2.42), 0.02, black, 6))
        add(k.box('mirror', (0.07, 0.14, 0.36), (sx * (S + 0.22), F + 0.1, 2.3), black, 0.02))
    add(k.box('bumper_f', (W - 0.1, 0.16, 0.24), (0, F + 0.03, 0.4), black, 0.05))
    add(k.face('plate_f', '+Y', (-0.26, 0.26), (0.36, 0.48), F + 0.118, white, 0.01))
    for sx in (-1, 1):   # wipers
        add(k.tube('wiper', (sx * 0.25, fr + 0.02, 1.44), (sx * 0.7, fr + 0.02, 1.8), 0.012, black, 4))

    # rear
    rr = F + 0.012
    window('rear_up', '-Y', (-1.05, 1.05), (3.26, 3.98), rr, 0.1)
    window('rear_low', '-Y', (-0.95, 0.95), (1.62, 2.3), rr, 0.1)
    add(k.face('blind_r', '-Y', (-0.5, 0.5), (2.64, 3.06), rr, black, 0.05))
    add(k.label('route_r', '24', 0.36, '-Y', (0, 2.85), rr + 0.008, yellow))
    add(k.face('engine', '-Y', (-0.8, 0.8), (0.72, 1.4), rr, red2, 0.05))
    for i in range(4):
        add(k.face(f'slot{i}', '-Y', (-0.6, 0.6), (0.84 + i * 0.13, 0.89 + i * 0.13), rr + 0.008, black))
    for sx in (-1, 1):
        for i, m in enumerate((tail, amber, white)):
            add(k.face(f'tail{i}', '-Y', (sx * 1.0 - 0.09, sx * 1.0 + 0.09), (0.78 + i * 0.2, 0.94 + i * 0.2), rr, m, 0.03, thickness=0.02))
    add(k.box('bumper_r', (W - 0.1, 0.16, 0.24), (0, R - 0.03, 0.4), black, 0.05))
    add(k.face('plate_r', '-Y', (-0.26, 0.26), (0.36, 0.48), F + 0.118, plate, 0.01))

    # a hint of seats behind the glass would be lost at game size; left out on purpose
    _ = seat
    bus = k.join('LDN_Vehicle_Bus_DoubleDecker', parts)
    return bus


if __name__ == '__main__':
    bus = build()
    print('triangles', k.tris(bus), 'size', tuple(round(v, 2) for v in bus.dimensions))
    save_and_export('ldn_vehicle_bus_doubledecker', [bus])
    if '--render' in sys.argv:
        out = os.path.join(ROOT, 'art', 'renders')
        k.render(os.path.join(out, 'bus_front.png'), [bus], view=(-38, 14))
        k.render(os.path.join(out, 'bus_rear.png'), [bus], view=(142, 14))
