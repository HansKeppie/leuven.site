"""Vilvoordsebaan 40A, Winksele.

blender -b --factory-startup --python cities/leuven/bake/fietsen_bram.py
"""

import sys
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from display_bicycle import bicycle, ring

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(345)
chalk, silver, iron, graphite = "fdfbf4", "d2d3d4", "515863", "252933"
brick, plaster, trim, steel = "ede6da", "f4f2ee", "ece9e6", "818790"
slate, blue, cyan, navy = "34343b", "1480ad", "228aca", "182853"
rose, turmeric, oak, lime = "c74543", "e3a04d", "bf956f", "bed25c"
glass = "7798b2"
# Measured plan. The last two segments of the west side turn towards
# the road sign and then away again. All dimensions in metres.
outline = [(-4.46, 0), (4.83, 0), (8.38, -10.4), (9.21, -10.79), (6.21, -17.16), (-4.32, -17.25)]
side = atan2(10.4, 3.55)
back = atan2(6.37, -3)
entrance = -2.812
angle = atan2(-2.154, 4.984)
width = hypot(4.984, 2.154)
height, soffit = 5.413, 4.704


def ground(x, z):
    return 0.041 + 0.0195 * max(-2, x) + 0.0124 * min(x + 2, 0) + 0.00527 * z


def slab(pts, y, h, col):
    n = len(pts)
    polys = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    polys.extend((i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n))
    add([(x, v, d) for v in (y, y + h) for x, d in pts], polys, col)


def frame(x, y, d, w, h, col, t=0.055, depth=0.07):
    for k in (-1, 1):
        box(x + k * (w - t) / 2, y, d, t, h, depth, col)
        box(x, y + k * (h - t) / 2, d, w - 2 * t, t, depth, col)


def slab_side(i):
    move(i, 4.83, 0, 0, side)


def pane(i):
    move(i, -1.104, 0, -2.238, angle)


# Brick returns and end wall. The tall front windows slope back
# to the entrance fin. Both ends of the side window have reveals.
for index, (p, q) in enumerate(pairwise(outline + [outline[0]])):
    u, d = p
    a, b = q
    length = hypot(a - u, b - d)
    i = len(vertices)
    spans = [(0, length)]
    if index == 0:
        spans = [(0, 0.614), (8.34, length)]
    if index == 1:
        spans = [(0, 6.014), (10.875, length)]
    for x0, x1 in spans:
        box((x0 + x1) / 2, 2.515, -0.096, x1 - x0 + 0.021, 5.784, 0.212, brick)
    move(i, u, 0, d, atan2(d - b, a - u))
save("FietsenBram_Lime")

slab(outline, height - 0.134, 0.146, "858789")
slab(outline, height - 0.022, 0.087, "a9adb2")
for p, q in pairwise(outline + [outline[0]]):
    rod((p[0], height + 0.034, p[1]), (q[0], height + 0.034, q[1]), 0.031, silver, 7)
# Insulated white panels and the deep, shaded ceiling over the entrance.
slab(outline, soffit + 0.008, 0.338, plaster)
box(0.022, 5.054, -0.088, 7.736, 0.701, 0.161, plaster)
box(0.022, 4.707, -0.127, 7.756, 0.032, 0.237, "a5a6a4")
for x in (-3.81, -2.589, -1.388, -0.18, 1.027, 2.235, 3.449):
    box(x, 4.705, -1.209, 0.013, 0.015, 2.294, silver)
box(-1.334, 2.273, -1.161, 0.461, 4.881, 2.325, trim)
box(-1.334, 0.046, -1.176, 0.47, 0.326, 2.363, iron)
box(-3.763, 2.339, -1.219, 0.194, 4.714, 2.326, "dddcd9")
i = len(vertices)
box(8.443, 5.056, -0.092, 4.887, 0.705, 0.179, plaster)
box(8.443, 4.699, -0.378, 4.867, 0.03, 0.751, silver)
for x in (6.012, 10.869):
    box(x, 2.328, -0.478, 0.167, 4.758, 0.966, trim)
slab_side(i)
save("FietsenBram_Soffit")

# The door sits back behind the beam, to the left of the tall fin.
frame(-2.614, 2.369, -2.242, 2.125, 4.669, silver, 0.063, 0.09)
box(-2.618, 2.229, -2.232, 2.131, 0.089, 0.089, silver)
frame(entrance, 1.119, -2.191, 1.264, 2.146, plaster, 0.062, 0.07)
box(-2.15, 1.138, -2.221, 0.073, 2.178, 0.091, silver)
box(entrance, 0.098, -2.13, 1.234, 0.073, 0.096, steel)
for y in (0.826, 1.482):
    rod((-2.325, y, -2.187), (-2.325, y, -2.041), 0.018, steel)
rod((-2.325, 0.788, -2.042), (-2.325, 1.523, -2.042), 0.021, silver)
for y in (0.24, 1.75):
    box(-3.4, y, -2.151, 0.024, 0.123, 0.022, iron)
box(entrance, 0.064, -2.707, 1.373, 0.017, 0.917, graphite)
# Post box with a recessed slot on the eastern pier.
box(-4.141, 1.155, 0.059, 0.441, 0.603, 0.116, iron)
box(-4.141, 1.322, 0.123, 0.387, 0.067, 0.022, slate)
box(-4.14, 1.325, 0.132, 0.328, 0.018, 0.014, graphite)
box(-4.137, 0.947, 0.118, 0.317, 0.019, 0.013, silver)
save("FietsenBram_Door")

i = len(vertices)
frame(width / 2, 2.419, 0, width, 4.553, silver, 0.061, 0.149)
box(width / 2, 0.08, -0.031, width, 0.234, 0.177, iron)
for j in range(1, 4):
    box(j * width / 4, 2.418, -0.027, 0.029, 4.492, 0.056, graphite)
pane(i)
i = len(vertices)
frame(8.446, 2.405, -0.816, 4.801, 4.579, silver, 0.071, 0.121)
for x in (7.653, 9.247):
    box(x, 2.427, -0.816, 0.081, 4.555, 0.121, trim)
box(8.446, 0.087, -0.773, 4.818, 0.221, 0.199, steel)
slab_side(i)
save("FietsenBram_Frames")
box(-2.613, 2.377, -2.248, 2.082, 4.601, 0.012, glass)
i = len(vertices)
box(width / 2, 2.407, -0.026, width - 0.062, 4.488, 0.012, "7796ac")
pane(i)
i = len(vertices)
box(8.433, 2.409, -0.842, 4.733, 4.537, 0.01, "88a4b9")
slab_side(i)
save("FietsenBram_Screen")

# Display space backed by the mezzanine and service room.
slab(
    [
        (-4.356, -2.321),
        (-1.078, -2.321),
        (3.926, -0.089),
        (4.714, -0.102),
        (7.191, -7.449),
        (7.62, -10.416),
        (4.997, -16.974),
        (-4.178, -17.079),
    ],
    -0.178,
    0.234,
    "a69989",
)
box(1.759, 2.228, -11.387, 11.924, 5.212, 0.191, "55504e")
box(-2.716, 2.323, -8.166, 2.983, 4.649, 0.148, "8c7c72")
box(-0.177, 2.474, -7.653, 7.822, 0.222, 4.378, "b5b4ac")
for x in (-3.873, -1.499, 0.954, 3.675):
    box(x, 3.033, -5.511, 0.058, 1.046, 0.066, iron)
for y in (2.901, 3.192, 3.532):
    rod((-3.881, y, -5.511), (3.69, y, -5.511), 0.018, iron)
box(-1.059, 0.507, -6.576, 3.618, 0.904, 0.943, "674c3d")
box(-1.059, 1.018, -6.571, 3.677, 0.136, 1.029, oak)
box(-1.059, 0.634, -6.089, 3.508, 0.319, 0.037, "dad6c7")
# Panniers on the counter and under the mezzanine. Extend the
# rear wall to meet the platform immediately behind the west glass.
for x in (-3.937, 0.753, 3.566):
    box(x, 1.203, -5.677, 0.129, 2.369, 0.149, iron)
box(2.401, 1.211, -6.271, 2.358, 2.379, 0.211, "5e7750")
for j in range(3):
    y = 0.271 + j * 0.668
    box(2.413, y, -6.011, 2.326, 0.052, 0.406, oak)
    for k in range(5):
        x = 1.526 + k * 0.436
        c = ("be643e", "3f6771", "282838", "a5896e", "ab383a")[(j + k) % 5]
        box(x, y + 0.216, -6.012, 0.353, 0.381, 0.259, c)
        box(x, y + 0.369, -6.012, 0.373, 0.106, 0.289, graphite)
        for t in (-1, 1):
            box(x + t * 0.083, y + 0.306, -5.864, 0.04, 0.138, 0.016, slate)
        box(x, y + 0.164, -5.871, 0.142, 0.047, 0.027, silver)
for x in (-2.336, -1.929, -1.481, -1.096):
    box(x, 1.205, -6.559, 0.346, 0.24, 0.224, rng.choice(("306f6d", "bc5f53", "324153")))
    box(x, 1.322, -6.559, 0.363, 0.063, 0.236, slate)
    box(x, 1.196, -6.442, 0.141, 0.057, 0.012, trim)
box(0.115, 1.199, -6.563, 0.047, 0.237, 0.047, iron)
box(0.115, 1.391, -6.563, 0.419, 0.246, 0.038, iron)
i = len(vertices)
box(1.667, 0.102, -1.024, 2.136, 0.1, 0.599, iron)
box(3.622, 0.327, -0.583, 2.611, 0.493, 0.827, oak)
for j in range(4):
    box(3.625, 0.139 + j * 0.102, -0.164, 2.615, 0.011, 0.015, "885f45")
for x in (0.418, 1.282, 2.456, 4.198):
    rod((x, 0.056, -0.576), (x, 1.062, -0.576), 0.02, iron)
    box(x, 1.046, -0.557, 0.296, 0.037, 0.257, steel)
pane(i)
i = len(vertices)
for x, h in ((6.698, 1.154), (7.732, 1.154), (8.794, 0.976), (9.828, 0.976)):
    box(x, h / 2 + 0.099, -1.338, 0.448, h, 0.651, "d2e7d8")
    box(x, h + 0.115, -1.338, 0.521, 0.034, 0.673, silver)
    box(x, 0.339, -1.486, 1.021, 0.445, 0.933, "e3f3e7")
slab_side(i)
save("FietsenBram_Plinths")
for d in (-3.063, -4.636, -7.315, -8.906):
    for u in (-2.14, 0.744, 3.472):
        box(u, 4.668, d, 1.896, 0.013, 0.058, "fff7d9")
save("FietsenBram_Led")


# Brush-stroke initials and the two lines of blue italic lettering.
def italic(word, x, y, z, w, h, col=blue):
    i = len(vertices)
    sign(word, 0, 0, 0, w, h, col)
    for k in range(i, len(vertices)):
        a, b, v = vertices[k]
        vertices[k] = (a + v * 0.235, b, v)
    move(i, x, y, z)


def mark(x, y, z, light=False):
    col = chalk if light else navy
    col2 = chalk if light else cyan
    i = len(vertices)
    for pts in [
        [(0.007, -0.117), (-0.006, 0.038), (0.019, 0.174)],
        [(-0.037, 0.139), (0.073, 0.178), (0.133, 0.175), (0.196, 0.203)],
        [(-0.039, 0.012), (0.124, 0.057), (0.148, 0.06)],
        [(0.188, -0.148), (0.194, 0.107)],
        [
            (0.156, 0.081),
            (0.253, 0.126),
            (0.36, 0.161),
            (0.376, 0.144),
            (0.308, 0.085),
            (0.198, 0.016),
            (0.292, 0.067),
            (0.403, 0.074),
            (0.441, 0.046),
            (0.416, -0.004),
            (0.301, -0.09),
            (0.184, -0.151),
        ],
    ]:
        for (u, v), (a, b) in pairwise(pts):
            rod((u, v, 0), (a, b, 0), 0.018, col, 6)
            rod((u - 0.013, v - 0.012, 0), (a + 0.013, b - 0.012, 0), 0.006, col, 5)
    ring(0.674, 0, 0, 0.384, 0.004, rose, 2.573, 3.682, 9)
    ring(0.674, 0, 0, 0.384, 0.004, rose, -0.557, 0.584, 9)
    italic("Fietsen", 1.046, 0.087, 0.018, 1.072, 0.147, col2)
    for dx in (0, 0.009, 0.018):
        italic("Bram", 0.997 + dx, -0.119, 0.017 + dx * 0.142, 0.968, 0.166, col2)
    move(i, x, y, z)


mark(-3.655, 5.119, 0.018)
italic("VERKOOP & HERSTELLING VAN ALLE MERKEN", -2.891, 4.817, 0.023, 1.809, 0.065, navy)
sign("40A", -4.143, 1.125, 0.142, 0.235, 0.086, chalk)
# Sign on a low stand beside the demonstration bikes.
x, d = 1.322, 2.946
for k in (-1, 1):
    rod((x + k * 0.131, ground(x, d) - 0.055, d), (x + k * 0.126, 1.278, d), 0.012, steel)
box(x, 1.016, d, 0.334, 0.489, 0.037, navy)
frame(x, 1.016, d + 0.019, 0.325, 0.483, chalk, 0.011, 0.012)
sign("P", x, 1.071, d + 0.033, 0.147, 0.236, chalk)
sign("FIETSEN", x, 0.868, d + 0.035, 0.246, 0.049, chalk)
save("FietsenBram_Letters")


# Original graphic prints in the two grommet frames. On one a
# mountain bike on a switchback, on the other a bright city bike.
def print_panel(width, light=False):
    w = width / 2
    sky = "a9d8e6" if light else "4c6575"
    box(0, 2.109, 0.083, width + 0.045, 2.633, 0.057, sky)
    for k in (-1, 1):
        rod((k * w, 0.781, 0.104), (k * w, 3.449, 0.104), 0.026, silver)
        y = 2.112 + k * 1.308
        rod((-w - 0.032, y, 0.109), (w + 0.032, y, 0.109), 0.031, silver)
        for j in range(13):
            box((j - 6) * (width - 0.244) / 12, y, 0.131, 0.035, 0.143, 0.044, graphite)
        for j in range(6):
            box(k * w, 0.986 + j * 0.441, 0.128, 0.123, 0.029, 0.044, slate)
    # Layered distant hills, field and fragments of the path.
    for layer, (col, h) in enumerate(
        zip(
            ("91bed1", "84b4c8", "79a3ae", "89b8a6") if light else ("77939f", "405663", "223c43", "162d33"),
            (2.69, 2.387, 1.898, 1.438),
        )
    ):
        points = []
        for j in range(16):
            u = (j / 15 - 0.5) * (width - 0.058)
            points += [
                (u, 0.834, 0.119 + layer * 0.004),
                (u, h + 0.206 * sin(u * 3.23 + layer) + rng.uniform(-0.13, 0.159), 0.119 + layer * 0.004),
            ]
        add(points, [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(15)], col)
    add(
        [
            (-w + 0.039, 1.46, 0.136),
            (-1.19, 1.55, 0.136),
            (0.533, 1.37, 0.136),
            (w - 0.039, 1.97, 0.136),
            (w - 0.039, 1.86, 0.136),
            (0.515, 1.25, 0.136),
            (-1.29, 1.461, 0.136),
            (-w + 0.039, 1.34, 0.136),
        ],
        [(0, 1, 6, 7), (1, 2, 5, 6), (2, 3, 4, 5)],
        "e1d6b3" if light else "887e69",
    )
    for x in (-0.62, 0.62):
        ring(x, 1.744, 0.152, 0.391, 0.042, graphite)
        ring(x, 1.744, 0.154, 0.352, 0.011, "acbec4")
        for j in range(10):
            t = j * pi / 5
            rod((x, 1.744, 0.143), (x + 0.357 * cos(t), 1.744 + 0.357 * sin(t), 0.143), 0.006, silver, 5)
    for a, b in (
        ((-0.62, 1.743), (-0.143, 1.703)),
        ((-0.143, 1.703), (-0.305, 2.236)),
        ((-0.305, 2.236), (-0.62, 1.743)),
        ((-0.143, 1.703), (0.424, 2.219)),
        ((-0.305, 2.236), (0.424, 2.219)),
        ((0.424, 2.219), (0.62, 1.743)),
        ((0.375, 2.308), (0.481, 2.343)),
    ):
        rod((*a, 0.167), (*b, 0.167), 0.029, rose if light else "e35651", 6)
    for a, b in (
        ((-0.094, 1.559), (-0.011, 1.953)),
        ((-0.011, 1.953), (-0.306, 2.304)),
        ((-0.313, 2.314), (0.034, 2.611)),
        ((0.034, 2.611), (0.415, 2.331)),
    ):
        rod((*a, 0.223), (*b, 0.223), 0.055, navy if light else "a6cfdf", 7)
    oval(0.098, 2.724, 0.217, 0.105, 0.115, 0.041, "b68867", 7)
    oval(0.101, 2.771, 0.221, 0.139, 0.093, 0.047, rose, 7)
    mark(-1.012 if light else -0.78, 3.084, 0.144, True)
    italic("www.fietsenbram.be", 0, 1.011, 0.157, 1.617, 0.121, chalk)
    italic("NORTA" if light else "SCOTT", w - 0.548, 1.019, 0.156, 0.656, 0.11, navy if light else chalk)
    for k in (-1, 1):
        x = k * w * 0.768
        rod((x, 0.588, -0.053), (x, 0.733, 0.477), 0.027, steel)
        box(x, 0.763, 0.462, 0.249, 0.079, 0.103, slate)


i = len(vertices)
print_panel(4.619)
move(i, 3.091, 0, 0.021)
slab_side(i)
i = len(vertices)
print_panel(4.738, True)
move(i, 9.21 - 1.446, 0, -10.79 - 3.071, back)
save("FietsenBram_Prints")


# Two feather flags. Extruded piping follows each swept leading
# edge, with the taller banner carrying a red circular roundel.
def banner(x, d, h, w, col, label, bearing):
    y = ground(x, d)
    i = len(vertices)
    turned(0, y - 0.067, 0, [(0, 0.131), (0.098, 0.149), (0.169, 0.04)], steel, 8)
    rod((0, y, 0), (0, h - 0.387, 0), 0.014, graphite)
    edge = [
        (0, h - 0.387, 0),
        (w * 0.074, h - 0.221, 0),
        (w * 0.229, h - 0.111, 0),
        (w * 0.577, h - 0.014, 0),
        (w, h, 0),
    ]
    for a, b in pairwise(edge):
        rod(a, b, 0.012, graphite)
    add([(0, 0.718, 0), *edge, (w, 0.608, 0)], [(0, 1, 2, 3, 4, 5, 6)], col)
    for k in (-1, 1):
        t = len(vertices)
        rod((0, h - 0.656, 0.004), (0, h - 0.656, 0.009), w * 0.432, rose if label == "JOOLS" else chalk, 22)
        ring(0, h - 0.656, 0.013, w * 0.428, 0.012, chalk if label == "JOOLS" else blue, count=18)
        italic(label, 0, h - 0.637, 0.022, w * 0.738, 0.116, blue if label == "NORTA" else chalk)
        if label == "JOOLS":
            sign("SINCE", 0, 2.417, 0.019, 0.442, 0.095, chalk)
            sign("2015", 0, 2.271, 0.019, 0.379, 0.103, chalk)
        else:
            t2 = len(vertices)
            italic(label, 0, 1.47, 0.019, 1.192, 0.251, chalk)
            for j in range(t2, len(vertices)):
                a, b, c = vertices[j]
                vertices[j] = (1.47 - c, b, 1.47 + a)
        move(t, w / 2, 0, 0, 0 if k == 1 else pi)
    move(i, x, 0, d, bearing)


banner(1.539, 4.266, 3.97, 0.885, "483b48", "JOOLS", -0.591)
banner(2.264, 5.842, 3.323, 0.648, "2378b2", "NORTA", -0.519)
save("FietsenBram_Flags")

# The front window has a suspended white frame and helmets over
# the stepped timber case. One bike stands under the actual canopy.
i = len(vertices)
for u, h, d, c, step in ((1.893, 0.154, -1.035, "315a65", True), (3.533, 0.601, -0.618, "213445", False)):
    bicycle(u, h, c, step, d)
pane(i)
i = len(vertices)
bicycle(0, 0, "333138", True, 0)
move(i, 0.458, ground(0.458, -0.516), -0.516, 0.277)
i = len(vertices)
bicycle(0, 0, "8aabb7", False, 0)
move(i, -1.742, ground(-1.742, -0.439), -0.437, pi / 2)
i = len(vertices)
for u, h, d, c, step in ((7.215, 1.292, -1.385, "577a45", True), (9.311, 1.114, -1.424, "2b4d60", False)):
    bicycle(u, h, c, step, d)
slab_side(i)
bicycle(-1.136, 2.597, "496876", False, -6.292)
bicycle(1.717, 2.597, "b15c4e", True, -6.431)
save("FietsenBram_Cycles")
i = len(vertices)
for x, c in ((0.418, "9bd84b"), (1.282, "f3f1e7"), (2.456, "c8c8ca"), (4.198, lime)):
    oval(x, 1.113, -0.564, 0.145, 0.114, 0.108, c, 9)
    for k in (-1, 0, 1):
        oval(x + k * 0.058, 1.166, -0.491, 0.016, 0.051, 0.025, graphite, 6)
    oval(x, 1.069, -0.555, 0.151, 0.034, 0.12, graphite, 9)
    rod((x - 0.099, 1.048, -0.486), (x, 0.898, -0.48), 0.006, iron)
    rod((x + 0.099, 1.048, -0.486), (x, 0.898, -0.48), 0.006, iron)
# The bare white frame hangs clear of the display cases on two wires.
for x in (2.349, 3.211):
    rod((x, 4.658, -0.868), (x, 2.303, -0.868), 0.005, silver)
for p, q in (
    ((2.301, 1.855), (2.391, 2.344)),
    ((2.301, 1.855), (2.991, 1.786)),
    ((2.391, 2.344), (3.177, 2.339)),
    ((2.391, 2.344), (2.991, 1.786)),
    ((2.991, 1.786), (3.176, 2.433)),
    ((2.991, 1.786), (3.557, 1.836)),
    ((3.176, 2.374), (3.557, 1.836)),
):
    rod((*p, -0.868), (*q, -0.868), 0.028, chalk)
pane(i)
save("FietsenBram_Helmets")


# Soft gravel beneath the sloping glass and the side window.
# Parked vehicles are transient, so the pavers remain walkable.
def patch(pts, t, col):
    add([(x, ground(x, d) + t, d) for x, d in pts], [(0, 1, 2, 3)], col)


patch([(-1.124, -2.262), (-1.124, 0.446), (4.798, 0.521), (3.783, -0.064)], 0.002, iron)
patch([(-3.792, -2.288), (-3.792, 0.286), (-1.512, 0.286), (-1.512, -2.288)], 0.002, steel)
for j in range(5):
    for k in range(4):
        x = -3.784 + 0.563 * k
        d = -2.244 + 0.497 * j
        patch([(x, d), (x, d + 0.488), (x + 0.553, d + 0.488), (x + 0.553, d)], 0.014, "a2a19f")
box(entrance, 0.028, -2.169, 1.988, 0.102, 0.148, silver)
for a, b in ((-8.74, -4.478), (-4.478, -1.666), (-1.666, 0.473)):
    patch([(a, 0), (a, 7.672), (b, 7.672), (b, 0)], 0, "696966")
patch([(-8.74, -8.746), (-8.74, 0), (-4.463, 0), (-4.463, -8.746)], 0, "7f7e78")
for i in range(-23, 21):
    for j in range(25 if i >= 0 else 11):
        u, d = -8.735 + 0.368 * j, 0.365 * i
        for t in (0, 0.184):
            pts = [(0.003 + t, 0.002), (0.003 + t, 0.362), (0.179 + t, 0.362), (0.179 + t, 0.002)]
            if (i + j) % 2:
                pts = [(b, a) for a, b in pts]
            patch(
                [(u + a, d + b) for a, b in pts],
                0.005,
                rng.choice(("a3a29b", "a5a39d", "9c9b96", "aeadac", "a5a39b")),
            )
# Drain channel and a slope into the doorway.
for j in range(11):
    x = -8.332 + j * 0.799
    box(x, ground(x, 7.664) - 0.02, 7.664, 0.798, 0.06, 0.101, steel, 0.016)
for i in range(14):
    d = -0.039 + 0.55 * i
    box(0.49, ground(0.49, d) - 0.01, d, 0.085, 0.052, 0.534, "6e6f69")
save("FietsenBram_Paving")

# Grass follows the site from the public footpath to the drainage
# channel. Fade out along the western corner of the paved apron.
for a, b in ((0.533, 2.7), (2.7, 5.431), (5.431, 8.483), (8.483, 10.681)):
    for d, e in ((0.412, 3.673), (3.673, 7.621)):
        patch([(a, d), (a, e), (b, e), (b, d)], 0.003, "788150")
for j in range(6):
    d = 0.472 - 1.955 * j
    a = max(4.732, 4.813 - 0.341 * d)
    patch([(a, d), (a + 0.661, d - 1.956), (11.624, d - 1.956), (11.624, d)], 0.006, "707e46")
for j in range(676):
    d = rng.uniform(-10.716, 7.621)
    x = rng.uniform(0.599, 10.633) if d > 0.48 else rng.uniform(4.936 - 0.34 * d, 11.599)
    y = ground(x, d) + 0.006
    w = rng.uniform(0.016, 0.074)
    add(
        [
            (x - w, y, d),
            (x, y + w, d + 0.027),
            (x + w * 0.36, y, d - 0.014),
            (x + w * 0.371, y + w * 1.059, d + 0.031),
            (x + w * 0.87, y, d + 0.023),
        ],
        [(0, 1, 2), (2, 3, 4)],
        rng.choice(("829048", "8e994d", "647838", "818744", "a9a058")),
    )
save("FietsenBram_Privet")


# Four bollards protecting the front, six along the side display.
def bollard(u, d):
    y = ground(u, d)
    box(u, y + 0.366, d, 0.134, 0.829, 0.139, "888c94")
    box(u, y + 0.771, d, 0.137, 0.041, 0.142, "a6abb0")


for x in (-0.939, 0.328, 3.287, 4.594):
    bollard(x, 0.414)
for i in range(6):
    t = 6.126 + i * 0.952
    bollard(4.83 + t * cos(side) + 0.069, -t * sin(side) + 0.016)
# Low wheel stop in the gravel.
box(1.867, 0.136, 0.248, 1.06, 0.161, 0.175, steel, 0.0195)
for u in (1.446, 2.336):
    box(u, 0.211, 0.245, 0.057, 0.018, 0.189, silver)
save("FietsenBram_Posts")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/FietsenBram.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
