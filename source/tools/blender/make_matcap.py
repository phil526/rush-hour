"""Rush Hour: the polished-gold look of the coin.

Run:  .venv/bin/python tools/blender/make_matcap.py

A game cannot afford real reflections on two hundred coins at once, so the shine is photographed once, here, and
reused: a polished gold ball is rendered in a small photo studio (a big soft light above, a strip light at each
side, a warm floor), and the picture of that ball becomes a "matcap": the game looks up each point of the coin
on the ball by the way the surface faces the camera. As the coin spins, the studio's highlights slide across it.

Writes  assets/textures/ldn_matcap_gold.jpg   the ball, 256 pixels square, used by the game
        art/renders/coin.png                  the Blender coin in the same studio, to look at
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(__file__))
from ldn_common import reset_scene, ROOT  # noqa: E402
import make_pickups  # noqa: E402

GOLD = (1.0, 0.7, 0.16)


def emitter(name, size, at, aim, colour, power):
    """A flat panel of light that shows up in reflections."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=at)
    o = bpy.context.active_object
    o.name = name
    o.scale = (size[0], size[1], 1)
    o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs[0].default_value = (*colour, 1)
    em.inputs[1].default_value = power
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(em.outputs[0], out.inputs[0])
    o.data.materials.append(m)
    return o


def studio():
    """Lights and a warm world for a gold object at the origin, seen from -Y."""
    emitter('SoftBox', (5.5, 4.5), (-1.5, -2.5, 5.0), (0, 0, 0), (1.0, 0.97, 0.9), 9.0)      # big and soft, above and in front
    emitter('StripLeft', (0.9, 6.0), (-5.5, -1.0, 0.5), (0, 0, 0), (1.0, 0.9, 0.7), 14.0)    # a hard bright edge on the left
    emitter('StripRight', (0.6, 5.0), (5.5, 0.5, 1.5), (0, 0, 0), (1.0, 0.95, 0.85), 7.0)
    emitter('Kicker', (2.5, 1.2), (2.5, -4.5, -3.5), (0, 0, 0), (1.0, 0.6, 0.25), 3.0)       # a warm glow from below
    world = bpy.data.worlds.new('MatcapWorld')
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes['Background']
    # dark amber below, lighter above: the gold has something to reflect everywhere, so no part of it goes black
    coord = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    mapr = nt.nodes.new('ShaderNodeMapRange')
    mapr.inputs[1].default_value, mapr.inputs[2].default_value = -1, 1
    ramp.color_ramp.elements[0].color = (0.2, 0.085, 0.02, 1)
    ramp.color_ramp.elements[1].color = (0.95, 0.82, 0.62, 1)
    nt.links.new(coord.outputs['Generated'], sep.inputs[0])
    nt.links.new(sep.outputs['Z'], mapr.inputs[0])
    nt.links.new(mapr.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 1.0
    bpy.context.scene.world = world


def gold_material(roughness=0.16):
    m = bpy.data.materials.new('MatcapGold')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*GOLD, 1)
    b.inputs['Metallic'].default_value = 1.0
    b.inputs['Roughness'].default_value = roughness
    return m


def camera(ortho, at, scale_or_lens):
    cd = bpy.data.cameras.new('Cam')
    cam = bpy.data.objects.new('Cam', cd)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = at
    cam.rotation_euler = (-Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    if ortho:
        cd.type = 'ORTHO'
        cd.ortho_scale = scale_or_lens
    else:
        cd.lens = scale_or_lens
    bpy.context.scene.camera = cam


def render(path, size, samples):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 4
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.view_settings.view_transform = 'Standard'
    sc.render.filepath = path
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.render.render(write_still=True)


def matcap():
    reset_scene()
    studio()
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=1)
    ball = bpy.context.active_object
    for p in ball.data.polygons:
        p.use_smooth = True
    ball.data.materials.append(gold_material())
    camera(True, (0, -8, 0), 2.0)                       # straight on, the ball exactly filling the picture
    png = os.path.join(ROOT, 'shots', 'matcap_gold.png')
    render(png, (256, 256), 256)
    # the corners of the picture are outside the ball: fill them with the colour at the ball's edge, so that a
    # surface seen exactly edge-on never picks up the background
    from PIL import Image
    im = Image.open(png).convert('RGB')
    px = im.load()
    c = 127.5
    for y in range(256):
        for x in range(256):
            dx, dy = x - c, y - c
            d = math.hypot(dx, dy)
            if d > 124:
                k = 124 / d
                px[x, y] = px[round(c + dx * k), round(c + dy * k)]
    # the game darkens what it draws a little (its tone mapping), so the picture is lifted here: brighter in the
    # middle, with the highlights left where they are
    im = im.point(lambda v: round(255 * (v / 255) ** 0.78))
    out = os.path.join(ROOT, 'assets', 'textures', 'ldn_matcap_gold.jpg')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im.save(out, quality=90)
    print('matcap ->', os.path.relpath(out, ROOT), os.path.getsize(out), 'bytes')


def beauty():
    reset_scene()
    make_pickups.M.clear()
    studio()
    gold = gold_material(0.16)
    satin = gold_material(0.34)
    satin.name = 'MatcapGoldSatin'
    for i, turn in enumerate((-28, 0, 62)):
        coin = make_pickups.coin()
        coin.data.materials[0] = gold
        coin.data.materials[1] = satin
        coin.data.materials[2] = gold
        coin.location = ((i - 1) * 1.0, 0, 0)
        coin.rotation_euler = (0, 0, math.radians(turn))
    camera(False, (0.3, -7.0, 0.5), 85)
    render(os.path.join(ROOT, 'art', 'renders', 'coin.png'), (1200, 520), 192)
    print('coin picture -> art/renders/coin.png')


if __name__ == '__main__':
    matcap()
    if '--matcap-only' not in sys.argv:
        beauty()
