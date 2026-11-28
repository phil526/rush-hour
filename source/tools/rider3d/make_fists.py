"""Close a generated character's open hands into fists.

The image-to-3D service opens the hands when it is asked for a standard A-pose (the taxi driver was made that way),
and its skeleton has no finger bones, so the game cannot close them. This script does it once, on the mesh itself:
everything past the knuckles is rolled round towards the palm, like a mitten closing. Run it on the output of
prep_glb.py, before pack_glb.py.

Usage: python3 tools/rider3d/make_fists.py <in.glb> <out.glb> [knuckle=0.4] [curl degrees=235]
"""
import struct
import sys

import numpy as np

from inspect_glb import read_glb
from pack_glb import read

src, dst = sys.argv[1], sys.argv[2]
KNUCKLE = float(sys.argv[3]) if len(sys.argv) > 3 else 0.4
CURL = np.radians(float(sys.argv[4]) if len(sys.argv) > 4 else 235)

js, blob = read_glb(src)
blob = bytearray(blob)
prim = js['meshes'][0]['primitives'][0]
at = prim['attributes']
pos, nor = read(js, blob, at['POSITION']).astype(np.float64), read(js, blob, at['NORMAL']).astype(np.float64)
joints, weights = read(js, blob, at['JOINTS_0']), read(js, blob, at['WEIGHTS_0']).astype(np.float64)
skin = js['skins'][0]
ibm = read(js, blob, skin['inverseBindMatrices']).astype(np.float64)
names = [js['nodes'][j].get('name', '') for j in skin['joints']]


def joint_at(name):
    k = names.index(name)
    return k, np.linalg.inv(ibm[k].reshape(4, 4).T)[:3, 3]


def rodrigues(v, axis, angle):
    c, s = np.cos(angle)[:, None], np.sin(angle)[:, None]
    return v * c + np.cross(axis, v) * s + axis * (v @ axis)[:, None] * (1 - c)


for side in ('Left', 'Right'):
    hand_i, hand = joint_at(side + 'Hand')
    _, fore = joint_at(side + 'ForeArm')
    along = (hand - fore) / np.linalg.norm(hand - fore)
    w = np.where(joints == hand_i, weights, 0).sum(axis=1)            # how much of each corner belongs to the hand
    sel = w > 0.5
    t = (pos - hand) @ along
    length = t[sel].max()
    middle = pos[sel & (t > length * 0.3)].mean(axis=0)               # the middle of the hand's own flesh
    # the palm faces the body when the arms hang in an A-pose
    palm = np.array([-np.sign(hand[0]), 0.0, 0.0])
    palm -= along * (palm @ along)
    palm /= np.linalg.norm(palm)
    across = np.cross(along, palm)
    t0 = length * KNUCKLE
    reach = length - t0
    radius = reach / CURL                                             # the roll keeps the fingers' length
    centre_line = hand + along * t0 + palm * ((middle - hand) @ palm) + across * ((middle - hand) @ across)
    axis_point = centre_line + palm * radius
    move = sel & (t > t0)
    s = np.clip((t[move] - t0) / reach, 0, 1)
    angle = s * CURL
    # take each corner back to the knuckle line, then swing it round the roll's axis
    flat = pos[move] - along * (t[move] - t0)[:, None]
    # the sign of the swing: fingertips must move towards the palm
    sign = 1.0 if np.cross(across, -palm) @ along > 0 else -1.0
    new = axis_point + rodrigues(flat - axis_point, across, sign * angle)
    blend = np.clip((w[move] - 0.5) / 0.3, 0, 1)[:, None]
    pos[move] = pos[move] * (1 - blend) + new * blend
    nor[move] = rodrigues(nor[move], across, sign * angle * blend[:, 0])
    print(f'{side} hand: {int(sel.sum())} corners, {int(move.sum())} rolled, hand length {length:.3f}')


def write(i, data):
    a = js['accessors'][i]
    v = js['bufferViews'][a['bufferView']]
    start = v.get('byteOffset', 0) + a.get('byteOffset', 0)
    raw = data.astype(np.float32).tobytes()
    assert not v.get('byteStride') or v['byteStride'] == 12
    blob[start:start + len(raw)] = raw
    if 'min' in a:
        a['min'], a['max'] = data.min(axis=0).tolist(), data.max(axis=0).tolist()


write(at['POSITION'], pos)
write(at['NORMAL'], nor / np.linalg.norm(nor, axis=1, keepdims=True))
import json  # noqa: E402
text = json.dumps(js, separators=(',', ':')).encode()
while len(text) % 4:
    text += b' '
with open(dst, 'wb') as f:
    f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(text) + 8 + len(blob)))
    f.write(struct.pack('<I4s', len(text), b'JSON'))
    f.write(text)
    f.write(struct.pack('<I4s', len(blob), b'BIN\x00'))
    f.write(blob)
print('wrote', dst)
