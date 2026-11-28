"""Rush Hour: the hero's BMX, from art/sheets/rushhour_sheet_02_bmx_powerups.jpg.

Run:  .venv/bin/python tools/blender/make_bmx.py [--render]
Makes assets/blender/ldn_vehicle_bmx.blend and assets/models/ldn_vehicle_bmx.glb with FOUR parts the
game moves itself (src/render/CyclistView.ts): frame, steer (fork and bars), wheel (used twice) and
crank (with pedals). The hard points are the game's: rear axle (0, -0.47, 0.26), front axle
(0, 0.5, 0.26), bottom bracket (0, -0.08, 0.29), grips at height 1.05, saddle at 0.77. Front is +Y.
Origins: frame and steer on the steering axis at ground level, wheel at its axle, crank at the bracket.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from ldn_common import reset_scene, save_and_export, ROOT  # noqa: E402
import ldn_kit as k  # noqa: E402

REAR = (0, -0.47, 0.26)
FRONT = (0, 0.5, 0.26)
BB = (0, -0.08, 0.29)
HEAD = (0, 0.38, 0)


def build(assembled=False):
    reset_scene()
    red = k.mat('BmxRed', 0xE0201E, 0.25)
    black = k.mat('BmxBlack', 0x17181C, 0.55)
    tyre = k.mat('Tyre', 0x141519, 0.9)
    tan = k.mat('TyreWall', 0xC9A46A, 0.8)
    yellow = k.mat('BmxYellow', 0xF7C81E, 0.3)
    silver = k.mat('BmxSilver', 0xB9BCC4, 0.25, 0.6)

    # ---- frame
    f = []
    seat = (0, -0.25, 0.66)
    f.append(k.tube('top', seat, (0, 0.35, 0.78), 0.03, red, 8))
    f.append(k.tube('down', (0, 0.38, 0.63), BB, 0.036, red, 8))
    f.append(k.tube('seat', seat, BB, 0.03, red, 8))
    f.append(k.tube('head', (0, 0.4, 0.6), (0, 0.36, 0.82), 0.04, red, 8))
    for sx in (-0.055, 0.055):
        f.append(k.tube('chainstay', (sx, BB[1], BB[2]), (sx, REAR[1], REAR[2]), 0.02, red, 6))
        f.append(k.tube('seatstay', (sx, -0.25, 0.64), (sx, REAR[1], REAR[2]), 0.018, red, 6))
        f.append(k.ball('dropout', 0.03, (sx, REAR[1], REAR[2]), red, 6, 4))
    f.append(k.ball('seat_joint', 0.036, seat, red, 8, 5))
    f.append(k.cyl('bb_shell', 0.042, 0.11, BB, red, 'X', verts=8))
    f.append(k.tube('post', seat, (0, -0.27, 0.745), 0.018, silver, 6))
    f.append(k.pill('saddle', (0.15, 0.3, 0.07), (0, -0.29, 0.775), black, 1))
    f.append(k.cyl('chainring', 0.085, 0.014, (0.062, BB[1], BB[2]), silver, 'X', verts=12))
    f.append(k.cyl('sprocket', 0.04, 0.014, (0.062, REAR[1], REAR[2]), silver, 'X', verts=8))
    for z0, z1 in ((0.085, 0.04), (-0.085, -0.04)):
        f.append(k.tube('chain', (0.062, BB[1], BB[2] + z0), (0.062, REAR[1], REAR[2] + z1), 0.008, black, 4))
    frame = k.join('LDN_Vehicle_BMX_frame', f, HEAD)

    # ---- cranks and pedals
    c = []
    for s in (-1, 1):
        c.append(k.box('arm', (0.022, 0.15, 0.032), (s * 0.08, BB[1] - s * 0.075, BB[2]), silver, 0.006))
        c.append(k.box('pedal', (0.12, 0.085, 0.03), (s * 0.15, BB[1] - s * 0.15, BB[2]), black, 0.008))
    c.append(k.cyl('axle', 0.018, 0.18, BB, silver, 'X', verts=6))
    crank = k.join('LDN_Vehicle_BMX_crank', c, BB)

    # ---- fork, stem and bars
    s_ = []
    for sx in (-0.06, 0.06):
        s_.append(k.tube('fork', (sx, 0.4, 0.6), (sx, FRONT[1], FRONT[2]), 0.022, red, 6))
        s_.append(k.ball('fork_end', 0.03, (sx, FRONT[1], FRONT[2]), red, 6, 4))
    s_.append(k.tube('crown', (-0.075, 0.4, 0.6), (0.075, 0.4, 0.6), 0.026, red, 6))
    s_.append(k.box('stem', (0.07, 0.1, 0.09), (0, 0.375, 0.87), silver, 0.012))
    for sx in (-1, 1):
        s_.append(k.tube('riser', (sx * 0.06, 0.38, 0.9), (sx * 0.16, 0.36, 1.05), 0.018, black, 6))
        s_.append(k.tube('bar', (sx * 0.16, 0.36, 1.05), (sx * 0.25, 0.345, 1.05), 0.018, black, 6))
        s_.append(k.tube('grip', (sx * 0.24, 0.345, 1.05), (sx * 0.37, 0.335, 1.05), 0.026, yellow, 8))
        s_.append(k.ball('joint', 0.02, (sx * 0.16, 0.36, 1.05), black, 6, 4))
    s_.append(k.tube('clamp_bar', (-0.07, 0.38, 0.9), (0.07, 0.38, 0.9), 0.02, black, 6))
    s_.append(k.tube('crossbar', (-0.135, 0.365, 1.0), (0.135, 0.365, 1.0), 0.013, black, 5))
    s_.append(k.tube('pad', (-0.1, 0.365, 1.0), (0.1, 0.365, 1.0), 0.028, red, 8))
    steer = k.join('LDN_Vehicle_BMX_steer', s_, HEAD)

    # ---- a wheel (the game uses it twice): fat tyre, yellow five-spoke mag, stunt pegs
    w = []
    w.append(k.torus('tyre', 0.212, 0.053, (0, 0, 0), tyre, 'X', 20, 6))
    for sx in (-1, 1):
        w.append(k.torus('wall', 0.178, 0.014, (sx * 0.036, 0, 0), tan, 'X', 16, 4))
    w.append(k.torus('rim', 0.158, 0.024, (0, 0, 0), yellow, 'X', 16, 5))
    for i in range(5):
        a = math.radians(i * 72 + 18)
        w.append(k.box('spoke', (0.036, 0.145, 0.04), (0, 0.082 * math.cos(a), 0.082 * math.sin(a)), yellow, 0.008, rot=(a, 0, 0)))
    w.append(k.cyl('hub', 0.045, 0.1, (0, 0, 0), yellow, 'X', verts=8))
    w.append(k.cyl('pegs', 0.024, 0.3, (0, 0, 0), black, 'X', verts=7))
    wheel = k.join('LDN_Vehicle_BMX_wheel', w, (0, 0, 0))

    objs = [frame, steer, crank, wheel]
    if assembled:          # for the picture only: two wheels in place
        import bpy
        wheel.location = REAR
        front = wheel.copy(); front.data = wheel.data.copy(); front.location = FRONT
        bpy.context.scene.collection.objects.link(front)
        objs.append(front)
    return objs


if __name__ == '__main__':
    objs = build()
    total, _ = k.report(objs)
    for o in objs:
        print(f'{o.name}: {k.tris(o)} triangles')
    print('BMX total with two wheels:', total + k.tris(objs[3]))
    save_and_export('ldn_vehicle_bmx', objs)
    if '--render' in sys.argv:
        objs = build(assembled=True)
        out = os.path.join(ROOT, 'art', 'renders')
        k.render(os.path.join(out, 'bmx_side.png'), objs, view=(-90, 4), size=(700, 500), margin=0.8)
        k.render(os.path.join(out, 'bmx_front.png'), objs, view=(-35, 16), size=(700, 500), margin=0.8)
