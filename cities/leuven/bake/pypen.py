"""Hoeve Pypen, Sint-Benedictusstraat 1 in July 2021.

blender -b --factory-startup --python cities/leuven/bake/pypen.py
"""

import sys
from itertools import pairwise
from math import ceil, cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(336)
brick, clay, blush = "b57a60", "ac6249", "c18464"
zinc, iron, tin, lead = "989993", "584f4a", "bac1c1", "414449"
dark, night, ivory, umber = "342925", "151519", "e8e4d9", "775341"
ochre, green, straw = "c99439", "2a583e", "efd450"
wood = ("a88565", "b99a73", "bd9466", "a16f4a", "cda580")
left, right, side, shed, doors = -15.462, 27.26, -3.375, 7.094, -1.765
garage = 0.422
eaves = 5.063


def finish(kind):
    # The GRB edges turn slightly from the tile's marker.
    move(0, 0, 0, 0, 0.0165)
    save("Pypen_" + kind)


def face(pts, c):
    add(pts, [list(range(len(pts)))], c)


def wall(a, b, low, top, d, c, t=0.196):
    box((a + b) * 0.5, (low + top) * 0.5, d - t * 0.5, b - a, top - low, t, c)


def edge(a, b, back, top, d, c):
    face([(a, -0.54, d), (b, -0.54, back), (b, top, back), (a, top, d)], c)


def pitch(a, b, ya, yb, front, back, c):
    face([(a, ya, front), (b, yb, front), (b, yb, back), (a, ya, back)], c)


# Local terrain mesh heights in mm at two-metre intervals from (-18,-2).
# The concrete yard drops nearly half a metre towards the orchard.
# fmt: off
levels = (
    (-117,-101,-86,-71,-55,-40,-25,-9,-7,-24,-55,-87,-118,-153,-190,-226,-263,-300,-336,-373,-410,-446,-434,-420),
    (-96,-81,-66,-50,-35,-20,-4,11,22,-5,-39,-76,-112,-149,-186,-222,-259,-296,-332,-369,-406,-420,-405,-391),
    (-76,-61,-46,-30,-15,0,16,27,32,2,-35,-72,-108,-145,-182,-218,-255,-291,-328,-365,-401,-391,-376,-362),
    (-56,-41,-26,-10,2,10,17,25,25,6,-31,-68,-104,-141,-177,-214,-251,-287,-324,-361,-376,-362,-347,-333),
    (-36,-23,-16,-8,-1,7,15,20,17,10,-27,-63,-100,-137,-173,-210,-247,-283,-320,-357,-347,-333,-319,-304),
    (-33,-26,-18,-11,-3,4,12,12,10,7,-23,-59,-96,-133,-169,-206,-243,-279,-316,-332,-318,-304,-290,-275),
    (-36,-28,-21,-13,-6,2,7,5,2,0,-19,-55,-92,-129,-165,-202,-239,-275,-312,-303,-289,-275,-261,-246),
    (-39,-31,-23,-16,-8,-1,0,-3,-5,-8,-15,-51,-88,-125,-161,-198,-235,-271,-288,-274,-260,-246,-232,-217),
)
# fmt: on


def level(x, d):
    a, b = min(22.999, max(0, (x + 18) / 2)), min(6.999, max(0, (d + 2) / 2))
    i, j = int(a), int(b)

    def row(k):
        return levels[k][i] * (1 - a + i) + levels[k][i + 1] * (a - i)

    return (row(j) * (1 - b + j) + row(j + 1) * (b - j)) * 0.001


def paving(a, b, start, end, col, lift=0.022):
    n, m = ceil((b - a) / 1.21), ceil((end - start) / 1.21)
    for i in range(n):
        for j in range(m):
            points = []
            for q, v in [(0, 0), (0, 1), (1, 1), (1, 0)]:
                x = a + (b - a) * (q + i) / n
                d = start + (end - start) * (v + j) / m
                points.append((x, level(x, d) + lift, d))
            add(points, [(0, 1, 2), (2, 3, 0)], col)


for a, b in pairwise([-16.319, -12.226, -8.029, side, 0.237, 4.534, 8.269, 11.919, 15.57, 19.108]):
    start = 7.04 if a < side else -1.823 if a < 4.534 else 0.402
    lines = [start] + ([3.51] if start < 1 else []) + [7.818]
    for f, t in pairwise(lines):
        paving(a, b, f, t, rng.choice(("b0aaa0", "b3ada4", "aca79f", "a59f95")))
        paving(a, b, t - 0.013, t + 0.013, "736f60", 0.027)
    paving(a, a + 0.025, start, 7.817, "786f62", 0.029)
# Earthen strip under the orchard inside the fence.
paving(19.224, 27.086, 2.685, 7.096, "5a6043")
for i in range(6):
    x = 19.521 + i * 1.253
    paving(x, x + 0.658, 2.806, 7.069, "655345", 0.032)
finish("Forecourt")

# The south shed has a whitewashed centre between two later red-brick
# extensions. Leave the loft, the four lights and the dark bay open.
roofline = [(left, 2.436), (-11.49, 3.821), (-9.236, 5.458), (-6.991, 3.821), (side, 2.436)]
wall(left, -11.49, -0.277, 2.436, shed, brick)
wall(-11.49, -6.991, -0.277, 2.436, shed, blush)
wall(side - 0.24, side, -0.277, 2.436, shed, brick)
wall(-6.991, side - 0.24, 2.195, 2.436, shed, clay)
for (a, y), (b, h) in pairwise(roofline):
    if a == left:
        face([(a, y, shed), (b, y, shed), (b, h, shed)], brick)
    elif b == side:
        face([(a, 2.436, shed), (b, h, shed), (a, y, shed)], blush)
    else:
        ridge = -9.236
        x = ridge + (-0.46 if a < ridge else 0.46)
        peak = 5.458 - abs(x - ridge) * 0.726
        corner = a if a < ridge else b
        wall(min(corner, x), max(x, corner), 2.436, 3.821, shed, blush)
        face([(corner, 3.821, shed), (x, 3.821, shed), (x, peak, shed)], brick)
        face([(x, 4.583, shed), (ridge, 4.583, shed), (ridge, 5.458, shed), (x, peak, shed)], blush)
wall(-9.696, -8.776, 2.435, 3.477, shed, brick)
edge(left, left, doors, 2.436, shed, brick)
edge(side, side, doors, 2.436, shed, blush)
wall(left, side, -0.26, 2.454, doors + 0.063, clay, 0.324)
# A shallow end block contains the small door and slatted vent.
# Tall hall behind, then the return to the loading bay.
wall(-14.04, -2.059, -0.54, eaves, doors, brick)
wall(2.073, 11.913, -0.54, eaves, doors, blush)
wall(-2.059, 2.073, 3.529, eaves, doors, brick)
edge(-14.04, -14.04, -17.421, eaves, doors, brick)
wall(-14.04, 11.913, -0.55, eaves, -17.168, clay, 0.247)
edge(4.534, 4.534, doors, 2.81, garage, clay)
wall(4.534, 11.917, -0.507, 2.81, garage, brick)
box(8.213, 2.834, -0.66, 7.446, 0.087, 2.327, iron)
finish("Brick")

# A worn coat of lime stops below the two iron wall ties.
wall(-11.495, -6.986, 0.183, 2.72, shed + 0.007, "d9c9ad", 0.009)
wall(-11.476, -7.252, 2.721, 3.138, shed + 0.007, "dcc5a6", 0.009)
wall(-11.377, -10.491, 3.138, 3.628, shed + 0.007, "d9c3aa", 0.009)
finish("Lime")
for i in range(46):
    for j in range(22):
        x, y = -11.405 + (j + 0.5 * (i % 2)) * 0.194, 0.068 + i * 0.075
        weather = min(0.89, 0.99 - abs(y - 1.715) * 0.59 + 0.105 * cos(x * 7))
        if rng.random() < weather:
            continue
        w = rng.uniform(0.069, 0.183)
        face(
            [
                (x - w / 2, y, shed + 0.013),
                (x + w / 2, y, shed + 0.013),
                (x + w / 2, y + 0.061, shed + 0.013),
                (x - w / 2, y + 0.061, shed + 0.013),
            ],
            rng.choice((brick, blush, "9d6448", "bc7451", "c59872")),
        )
# The dark loft is deep enough to see the side reveal from the bend.
box(-9.236, 4.045, 6.34, 1.052, 1.196, 0.102, night)
for x in (-9.714, -8.758):
    box(x, 4.026, 6.726, 0.039, 1.109, 0.738, umber)
for y in (3.449, 4.616):
    box(-9.236, y, 6.751, 1.191, 0.094, 0.934, iron if y < 4 else dark)
for x, h in [(-9.282, 0.197), (-9.115, 0.308), (-8.98, 0.239)]:
    box(x, 3.496 + h / 2, 6.553, 0.121, h, 0.078, umber, -0.113)
for x in [-11.318, -7.255]:
    box(x, 2.739, shed + 0.051, 0.073, 0.47, 0.049, dark)
    box(x, 2.753, shed + 0.069, 0.122, 0.042, 0.034, iron)
box(-9.309, 2.727, shed + 0.027, 4.039, 0.094, 0.037, umber)
for x in (-10.107, -8.382, -9.244):
    t = 3.993 if x != -9.244 else 4.977
    for i in range(2):
        s = (-1) ** i
        rod((x + s * 0.108, t, shed + 0.049), (x + s * 0.069, t + 0.186, shed + 0.047), 0.021, dark)
        rod((x + s * 0.069, t + 0.186, shed + 0.047), (x, t + 0.204, shed + 0.047), 0.019, dark)
    rod((x, t + 0.204, shed + 0.047), (x, t + 0.296, shed + 0.047), 0.019, dark)
for x in (-9.808, -9.336, -8.864, -8.392):
    box(x, 2.172, 7.138, 0.511, 0.471, 0.037, "83776a")
    box(x, 2.172, 7.161, 0.432, 0.398, 0.028, night if x != -9.336 else "8e9286")
box(-9.108, 1.921, shed + 0.049, 2.053, 0.052, 0.155, iron)
for i in range(6):
    p = (-10.648, 0.109, shed + 0.038)
    for j in range(16):
        t = (
            p[0] + rng.uniform(-0.172, 0.163),
            p[1] + rng.uniform(0.116, 0.238),
            p[2] + rng.uniform(-0.003, 0.003),
        )
        rod(p, t, 0.014 - j * 0.00052, "62513b", 5)
        if j > 1 and j % 2 == 0:
            rod(t, (t[0] + rng.uniform(-0.319, 0.311), t[1] + 0.26, t[2]), 0.007, "6b5539", 4)
        p = t
finish("Loft")

# Tiled centre roof with corrugated lean-tos and two glazed strips.
for (a, h), (b, k) in pairwise(roofline[1:4]):
    pitch(a, b, h, k, shed + 0.09, doors, "aa6142")
    for j in range(1, 10):
        r = j / 10
        x = a + (b - a) * r
        rod(
            (x, h + (k - h) * r, shed + 0.087),
            (x, h + (k - h) * r, doors),
            0.044,
            rng.choice(("ab5e40", "a65f45", "bc7047")),
            6,
        )
finish("Tile")
for (a, h), (b, k) in (roofline[:2], roofline[-2:]):
    pitch(a, b, h, k, shed + 0.09, doors, "83817d")
    for j in range(61):
        z = shed + 0.089 - j * 0.148
        rod((a, h, z), (b, k, z), 0.035, rng.choice(("827d76", "75777a", "8a8580")), 5)
    if a > -10:
        for z in [1.64, 4.365]:
            pitch(a + 0.069, b - 0.073, h + 0.014, k + 0.086, z + 0.621, z - 0.621, "d3d5c7")
            for j in range(8):
                t = z + 0.53 - j * 0.148
                rod((a + 0.069, h + 0.014, t), (b - 0.073, k + 0.086, t), 0.022, ivory, 5)
for (a, h), (b, k) in pairwise(roofline):
    rod((a, h, shed + 0.084), (b, k, shed + 0.084), 0.051, iron)
rod((-9.236, 5.476, doors), (-9.236, 5.476, shed + 0.16), 0.097, "924b34")
for x in (left - 0.04, side + 0.04):
    rod((x, 2.415, doors), (x, 2.415, shed + 0.059), 0.069, zinc)
    for i in range(10):
        rod((x, 2.415, doors + i * 0.929), (x, 2.415, doors + i * 0.929 + 0.043), 0.077, iron)
finish("Roof")

# The left leaf folds back against the wall. A ladder, slats and
# packing crates fill the shadowed opening behind the timber doors.
box(-5.279, 1.067, 5.501, 3.56, 2.384, 0.045, night)
box(-5.279, 0.005, 6.277, 3.514, 0.089, 1.722, "55483c")
box(-6.989, 1.114, 6.31, 0.088, 2.332, 1.57, "4b382d")
box(-5.248, 2.184, 6.343, 3.519, 0.132, 1.69, umber)
for x, palette, z in [
    (-7.73, ("a6826a", "99755d", "8a6855"), 7.321),
    (-4.393, ("493a37", "453234", "514041"), 7.168),
]:
    for i in range(16):
        box(x - 0.705 + i * 0.094, 1.118, z, 0.091, rng.uniform(2.067, 2.131), 0.054, rng.choice(palette))
    for j in (0, 1):
        for i in range(5):
            rod(
                (x - 0.692 + i * 0.347, 0.246 + 1.733 * j, z + 0.026),
                (x - 0.692 + i * 0.347, 0.246 + 1.733 * j, z + 0.033),
                0.013,
                iron,
            )
box(-5.258, 2.192, 7.162, 3.455, 0.067, 0.083, dark)
for x in (-6.905, -6.438):
    box(x, 1.053, 6.815, 0.066, 2.081, 0.089, "78624e", 0.128)
for j in range(6):
    box(-6.544 - j * 0.04, 0.217 + j * 0.314, 6.815, 0.447, 0.045, 0.06, "92764f", 0.128)
box(-4.952, 1.412, 7.207, 0.336, 0.181, 0.022, ivory)
for j, c in enumerate((ochre, dark, dark)):
    box(-4.952, 1.464 - j * 0.047, 7.224, 0.286 if j != 2 else 0.2, 0.019, 0.012, c)
finish("Timber")

# The white sign faces across the yard. Only the top line, fruit,
# days and opening schedule are clear in the July 2021 photograph.
box(0, 1.379, 0.019, 2.823, 1.263, 0.038, "efeff0")
for x in (-1.287, 0, 1.287):
    for y in (0.844, 1.882):
        rod((x, y, 0.039), (x, y, 0.059), 0.017, iron)
for x, y, w, h, c in [
    (-0.274, 1.311, 0.439, 0.534, "f7e891"),
    (-0.212, 1.298, 0.403, 0.537, "f7dc50"),
    (-0.153, 1.294, 0.317, 0.522, "f6cf32"),
    (-0.108, 1.357, 0.107, 0.232, "ffe670"),
]:
    oval(x, y, 0.044, w / 2, h / 2, 0.006 + (x + 0.274) * 0.12, c)
rod((-0.171, 1.54, 0.063), (-0.143, 1.667, 0.062), 0.01, "bdad67")
oval(-0.247, 1.625, 0.064, 0.109, 0.024, 0.014, "dae496")
for j in range(5):
    box(1.019, 1.549 - j * 0.077, 0.051, 0.23, 0.015, 0.013, zinc)
for i in range(2):
    box(0.895 + i * 0.25, 1.408, 0.049, 0.008, 0.423, 0.013, zinc)
for i in range(2):
    box(1.02, 1.204 + i * 0.402, 0.049, 0.254, 0.008, 0.013, zinc)
move(0, side, 0, 4.397, pi / 2)
# House number by the dark letterbox.
box(side + 0.105, 1.216, 6.364, 0.216, 0.354, 0.463, "352e30")
box(side + 0.119, 1.426, 6.364, 0.269, 0.069, 0.507, iron)
box(side + 0.22, 1.323, 6.364, 0.021, 0.051, 0.316, dark)
box(side + 0.22, 1.192, 6.364, 0.021, 0.114, 0.137, zinc)
finish("Board")
sign("WAT DE BOOM MAAKT, DAT SMAAKT.", 0, 1.875, 0.061, 2.319, 0.093, green)
for i, word in enumerate(["INFO", "DINSDAG", "WOENSDAG", "DONDERDAG", "VRIJDAG", "ZATERDAG"]):
    w = [0.142, 0.232, 0.307, 0.341, 0.203, 0.302][i]
    sign(word, 0.411 + w / 2, 1.615 - i * 0.074, 0.061, w, 0.043, dark)
move(0, side, 0, 4.397, pi / 2)
sign("1", side + 0.236, 1.192, 6.364, 0.042, 0.083, dark, pi / 2)
finish("Letters")

# Double doors under a concrete lintel. The cards sit on the right
# leaf, with several pairs of yellow circles below the notice board.
for x in (-1.019, 1.033):
    box(x, 1.733, doors - 0.096, 2.047, 3.588, 0.082, "babcc6")
    for j in range(27):
        box(x - 0.977 + j * 0.075, 1.764, doors - 0.053, 0.016, 3.477, 0.011, "b3b4be")
    box(x - 1.011, 1.758, doors - 0.043, 0.039, 3.51, 0.026, "a8a7ae")
for x in (-2.088, 2.101):
    box(x, 1.756, doors + 0.037, 0.123, 3.599, 0.131, "b38a62")
box(0.007, 3.571, doors + 0.023, 4.095, 0.185, 0.092, iron)
box(0.007, 3.632, doors + 0.065, 4.122, 0.094, 0.069, tin)
box(0.084, 1.061, doors + 0.025, 0.031, 0.331, 0.079, lead)
box(0.035, 1.137, doors + 0.076, 0.152, 0.036, 0.047, iron)
box(0.346, 1.661, doors - 0.02, 0.553, 0.512, 0.045, "876348")
for i, c in enumerate(("91b7e7", ivory)):
    box(0.223 + 0.243 * i, 1.518, doors + 0.011, 0.201, 0.19, 0.012, c)
    for k in range(3):
        box(0.223 + 0.243 * i, 1.573 - k * 0.051, doors + 0.022, 0.148, 0.014, 0.006, "7692a7")
for x, y, c in [
    (0.454, 0.733, "d69850"),
    (0.759, 0.731, ochre),
    (0.476, 1.14, "d7883f"),
    (1.303, 1.128, "df9740"),
]:
    for s in (-1, 1):
        oval(x + s * 0.059, y, doors - 0.023, 0.072, 0.126, 0.017, "f2d879", 10)
        oval(x + s * 0.049, y + 0.004, doors - 0.001, 0.025, 0.089, 0.009, c, 8)
    rod((x, y + 0.065, doors), (x - 0.019, y + 0.141, doors), 0.009, green)
face([(0.091, 1.067, doors + 0.007), (0.315, 1.067, doors + 0.007), (0.203, 1.268, doors + 0.007)], lead)
face([(0.122, 1.086, doors + 0.009), (0.284, 1.086, doors + 0.009), (0.203, 1.227, doors + 0.009)], straw)
rod((0.203, 1.132, doors + 0.011), (0.203, 1.191, doors + 0.011), 0.009, dark, 5)
# Separate return door and a weathered turquoise door on the low wing.
for u, z, c, a in [(9.768, garage, "6c9493", 0), (4.534, -0.777, "87978b", -pi / 2)]:
    first = len(vertices)
    bottom = level(u, z)
    box(0, 0.962 + bottom, 0.028, 1.026, 2.11, 0.056, "584f46")
    box(0, 0.952 + bottom, 0.057, 0.917, 2.048, 0.022, c)
    for j in range(6):
        box(-0.371 + j * 0.151, 1.008 + bottom, 0.069, 0.008, 1.916, 0.011, "667f79")
    box(0, 2.044 + bottom, 0.044, 1.159, 0.076, 0.152, "867366")
    box(-0.351, 0.887 + bottom, 0.117, 0.121, 0.023, 0.082, tin)
    box(-0.074, 1.682 + bottom, 0.093, 0.256, 0.298, 0.012, ivory)
    for j in range(4):
        box(-0.081, 1.793 + bottom - j * 0.057, 0.106, 0.176, 0.025, 0.011, zinc)
    move(first, u, 0, z, a)
finish("Doors")

# Louvred opening, conduit and downpipe.
wall(6.009, 7.53, 0.214, 2.236, 0.473, night, 0.063)
for y in (0.312, 0.438, 0.564, 0.69, 0.816, 0.942, 1.47, 1.596, 1.722, 1.848, 1.974, 2.10):
    box(6.771, y, 0.509, 1.554, 0.121, 0.055, rng.choice(("706256", "74665b", "7c6e5f")))
for i in range(3):
    rod((6.354 + i * 0.388, 1.004, 0.475), (6.354 + i * 0.388, 1.409, 0.475), 0.019, lead)
for x in (4.6, 11.816):
    rod((x, 2.871, doors), (x, 2.871, 0.496), 0.049, iron)
rod((4.6, 2.871, 0.491), (11.816, 2.871, 0.491), 0.051, iron)
rod((4.616, 2.844, doors + 0.07), (4.616, eaves, doors + 0.07), 0.054, iron)
rod((11.82, 2.841, 0.471), (11.82, eaves, 0.471), 0.056, tin)
rod((6.729, 2.753, 0.476), (9.949, 2.753, 0.476), 0.022, iron)
rod((9.949, 2.753, 0.476), (9.949, 2.052, 0.476), 0.021, iron)
finish("Trim")

# North store. Partly raised shutter in a brown precast wall.
wall(11.914, 12.531, -0.63, 5.08, garage, "926952")
wall(17.039, right, -0.63, 5.08, garage, "986f55")
wall(12.531, 17.039, 3.949, 5.08, garage, "926952")
edge(right, right, -17.073, 5.081, garage, "946c50")
edge(11.914, 11.914, doors, 5.081, garage, "89624d")
wall(11.913, right, -0.554, 5.081, -16.899, "906d53")
for y in [0.324, 1.221, 2.118, 3.015, 3.912, 4.809]:
    box(12.213, y, 0.436, 0.587, 0.029, 0.016, "734e3d")
    box(22.148, y, 0.436, 10.204, 0.029, 0.016, "734e3d")
box(14.785, 1.491, -4.664, 5.308, 4.69, 0.176, night)
for x in (12.505, 17.07):
    box(x, 1.861, -2.116, 0.112, 4.469, 5.08, "5a473b")
for x in (12.498, 17.067):
    box(x, 1.822, 0.452, 0.117, 4.364, 0.099, iron)
box(14.779, 3.146, 0.21, 4.47, 1.691, 0.117, "9c9b9b")
for y in (2.31, 2.842, 3.374, 3.906):
    box(14.779, y, 0.265, 4.476, 0.046, 0.054, iron)
    for j in range(4):
        box(14.779, y + 0.119 + j * 0.111, 0.269, 4.453, 0.011, 0.033, zinc)
box(16.516, 2.436, 0.285, 0.229, 0.05, 0.034, lead)
rod((11.844, 4.146, 0.495), (17.921, 4.146, 0.495), 0.064, tin)
rod((17.921, -0.284, 0.493), (17.921, 4.146, 0.493), 0.064, tin)
for i in range(8):
    rod((17.921, 0.104 + i * 0.548, 0.493), (17.921, 0.142 + i * 0.548, 0.493), 0.069, zinc)
box(14.795, 3.983, -1.803, 4.713, 0.122, 4.285, "4d3932")
box(14.795, -0.251, -1.816, 4.633, 0.072, 4.403, "61574c")
finish("Store")

# Corrugated hall and separate rows of photovoltaic panels tilt
# towards the south. Their backs are visible from the fruit yard.
box(-1.073, 5.049, -9.491, 26.289, 0.125, 15.894, "666561")
box(19.619, 5.059, -8.351, 15.592, 0.127, 17.833, "625c55")
box(1.802, 4.389, doors + 0.041, 15.103, 1.241, 0.094, "aa9f90")
for x in range(148):
    a = -5.641 + x * 0.101
    face(
        [
            (a, 3.8, doors + 0.096),
            (a + 0.039, 3.8, doors + 0.096),
            (a + 0.039, 4.994, doors + 0.096),
            (a, 4.994, doors + 0.096),
        ],
        "968b7d",
    )
for a, b, d in [(-14.18, 11.837, doors + 0.169), (11.844, 27.443, 0.561)]:
    rod((a, 5.048, d), (b, 5.048, d), 0.09, iron)
    for j in range(round((b - a) / 0.136)):
        x = a + 0.069 + j * 0.136
        face([(x - 0.036, 5.104, d + 0.051), (x + 0.036, 5.104, d + 0.051), (x, 5.163, d + 0.051)], zinc)
box(1.454, 4.923, doors + 0.29, 0.35, 0.163, 0.247, lead)
box(1.454, 4.842, doors + 0.357, 0.274, 0.021, 0.149, ivory)
finish("Metal")
for row in range(12):
    x = -13.196 + row * 3.411
    z = 0.009 if x >= 12 else -2.202
    for j in range(5):
        d = z - j * 2.694
        box(x, 5.605, d - 1.235, 1.931, 0.077, 2.465, "888f93", 0.421)
        box(x - 0.022, 5.646, d - 1.235, 1.862, 0.033, 2.388, "2c3a4f", 0.421)
        for k in range(3):
            f = d - 0.613 - k * 0.631
            pitch(x - 0.884, x + 0.81, 5.296, 6.055, f + 0.012, f - 0.012, "778091")
        if j:
            continue
        for t in (d - 0.021, d - 2.423):
            rod((x - 0.851, 5.117, t), (x + 0.735, 5.117, t), 0.033, zinc, 5)
            rod((x + 0.725, 5.111, t), (x + 0.725, 5.923, t), 0.031, tin, 5)
            rod((x - 0.847, 5.189, t), (x + 0.856, 5.971, t), 0.033, tin, 5)
finish("Panels")


# Wooden bins by the roller door and a small stack inside the old shed.
def bin_at(x, y, d, n, w):
    for i in range(n):
        low = y + i * 0.573
        # Keep the timber on all visible sides, with flat slats on
        # the bins behind the fence. Solid corner posts carry the load.
        for f in (-1, 1):
            box(x, low + 0.058, d + f * 0.364 * w, w, 0.105, 0.087, umber)
            if x < 18 or i == n - 1:
                for q in (-1, 1):
                    box(x + q * (w / 2 - 0.063), low + 0.338, d + f * 0.364 * w, 0.066, 0.452, 0.065, "95734e")
            for j in range(4):
                t = low + 0.117 + j * 0.111
                z = d + f * 0.418 * w
                a = x + f * 0.498 * w
                face(
                    [
                        (x - w / 2, t, z),
                        (x + w / 2, t, z),
                        (x + w / 2, t + 0.101, z),
                        (x - w / 2, t + 0.101, z),
                    ],
                    rng.choice(wood),
                )
                face(
                    [
                        (a, t, d - 0.415 * w),
                        (a, t, d + 0.415 * w),
                        (a, t + 0.101, d + 0.415 * w),
                        (a, t + 0.101, d - 0.415 * w),
                    ],
                    rng.choice(wood),
                )
    pitch(x - w / 2, x + w / 2, low + 0.111, low + 0.111, d + 0.418 * w, d - 0.418 * w, umber)


for i in range(4):
    for j in range(2):
        x, z = 19.797 + i * 1.1, 1.097 + j * 1.021
        bin_at(x, level(x, z) + 0.018, z, 4 + (i % 3) - 2 * j, 1.079)
for x, z, n in [
    (13.118, -0.487, 3),
    (15.298, -2.879, 4),
    (16.337, -0.295, 2),
    (-5.644, 6.122, 1),
    (-4.627, 6.142, 3),
]:
    bin_at(x, 0.057 if x < 0 else -0.216, z, n, 0.948)
finish("Crates")
for x, y, d in [(16.337, 0.902, -0.295), (-5.644, 0.604, 6.122), (19.797, level(19.797, 2.118) + 1.135, 2.118)]:
    pitch(x - 0.431, x + 0.431, y - 0.056, y - 0.056, d + 0.351, d - 0.351, "774b22")
    for i in range(7):
        for j in range(6):
            a = x - 0.357 + i * 0.118 + rng.uniform(-0.011, 0.011)
            t = d - 0.285 + j * 0.114
            h = y + rng.uniform(-0.029, 0.026)
            c = rng.choice(("994121", "bb4334", "a5ad43", "b3bb4e", "d09342"))
            loft(
                [
                    (a, h - 0.061, t, 0.029, 0.029),
                    (a, h + 0.012, t, 0.068, 0.066),
                    (a, h + 0.057, t, 0.037, 0.036),
                ],
                c,
                6,
            )
finish("Fruit")

# Small orchard behind stock fencing. Slotted concrete post at the
# end of the forecourt, beside the low wire fence.
for a, b in [((19.13, 1.711), (19.13, 7.143)), ((19.13, 7.143), (27.079, 7.143))]:
    for j in range(4):
        t = j / 3
        x = a[0] + (b[0] - a[0]) * t
        d = a[1] + (b[1] - a[1]) * t
        if j or d < 6:
            box(x, level(x, d) + 0.579, d, 0.129, 1.286, 0.124, rng.choice(wood))
    for j in range(8):
        y = 0.092 + 0.143 * j
        rod((a[0], level(*a) + y, a[1]), (b[0], level(*b) + y, b[1]), 0.008, lead, 4)
rod((19.108, 0.911, 7.112), (20.332, -0.266, 7.135), 0.059, umber)
box(18.784, 0.312, 7.414, 0.334, 1.364, 0.217, "918a7a")
for s in (-1, 1):
    box(18.784 + s * 0.143, 4.259, 7.414, 0.054, 6.627, 0.205, "9c9688")
for i in range(12):
    y = 1.006 + i * 0.591
    box(18.784, y, 7.414, 0.26, 0.136, 0.201, "928c82")
    for s in (-1, 1):
        box(18.784 + s * 0.096, y + 0.079, 7.414, 0.088, 0.081, 0.202, "918b81", s * 0.57)
rod((18.784, 7.579, 7.414), (18.784, 7.814, 7.414), 0.052, tin)
rod((18.784, 7.814, 7.414), (18.784, 8.018, 8.638), 0.041, tin)
box(18.784, 8.015, 8.656, 0.308, 0.112, 0.581, lead)
box(18.784, 7.952, 8.656, 0.279, 0.069, 0.514, ivory)
finish("Fence")


def bush(x, h, d, w, colour):
    loft(
        [
            (x, h + w * k, d, w * f, 0.81 * w * f)
            for k, f in [(-0.836, 0.452), (-0.38, 0.898), (0.195, 0.982), (0.773, 0.517)]
        ],
        colour,
        7,
    )
    for i in range(17):
        a, b = rng.uniform(-pi, pi), rng.uniform(-1.421, 1.421)
        q = x + 0.93 * w * cos(a) * cos(b)
        r = d + 0.817 * w * sin(a) * cos(b)
        y = h + 0.866 * w * sin(b)
        o = w * rng.uniform(0.134, 0.239)
        c = rng.choice((colour, colour, "77823e", "667731", "595d29"))
        face([(q - o, y - o * 0.76, r), (q + o, y - o, r + o), (q, y + o, r + o * 0.263)], c)
        face([(q, y + o, r + o * 0.263), (q + o, y - o, r + o), (q + o * 0.98, y - o * 0.841, r - o)], c)


for x, d in [(11.719, 0.911), (-15.796, 6.675), (-3.021, -1.496)]:
    for j in range(4):
        w = 0.384 if x > -10 and x < 0 else 0.498
        bush(
            x + rng.uniform(-0.233, 0.25),
            level(x, d) + w * 0.84 + j * 0.129,
            d + rng.uniform(-0.175, 0.212),
            w,
            "687339",
        )
for j in range(5):
    bush(side + 0.063, 0.44 + j * 0.363, -1.396, 0.316, "495d30")
for i in range(6):
    x = 19.832 + i * 1.253
    for j in range(2):
        d = 4.293 + j * 1.827
        y = level(x, d)
        rod((x, y - 0.171, d), (x, y + 2.403, d), 0.059, umber)
        for k in range(5):
            a = 2.41 * k + 0.615 * i
            q, r = x + 0.404 * cos(a), d + 0.4 * sin(a)
            h = y + 1.186 + k * 0.338 + rng.uniform(-0.177, 0.234)
            rod((x, h - 0.493, d), (q, h, r), 0.028, umber, 6)
            bush(q, h, r, rng.uniform(0.536, 0.755), rng.choice(("4f642f", "758040", "50642d", "5a773a")))
finish("Privet")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Pypen.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
