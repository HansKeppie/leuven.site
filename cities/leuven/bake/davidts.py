"""White semi-detached houses on Jan Davidtsstraat.

blender -b --factory-startup --python cities/leuven/bake/davidts.py

x runs south along the wall from the old pin, y up, z to the street.
"""

import sys
from itertools import pairwise
from math import atan2, ceil, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(292)
white = "f9f8ef"
shell = "e6e5df"
soffit = "ebe8d9"
sash = "d8dfe0"
ink = "2d3034"
charcoal = "36373b"
coal = "272833"
steel = "69696d"
zinc = "92999b"
slate = "636567"
lead = "4f5056"
brown = "6d5445"
oak = "463734"
tile = "4b4c52"
grass = "7f8e57"
gravel = "76716b"
left, join, right = -12.74, -4.34, 4.16
eave = 6.575
floor = 2.485
back = -13.924
bigLeft, bigRight = -11.184, 2.589
sizes = ["9c927d", "a89984", "b1a393", "867a71", "898372", "a79378", "918672", "b2aa95"]


def finish(name):
    save("Davidts_" + name)


def face(points, c):
    add(points, [tuple(range(len(points)))], c)


def slab(a, b, lo, hi, d, t, c):
    box((a + b) * 0.5, (lo + hi) * 0.5, d, b - a, hi - lo, t, c)


def poly(points, r, c, n=8):
    for a, b in pairwise(points):
        rod(a, b, r, c, n)


# The openings in both white halves use an outer brick surround,
# narrow reveal and opaque panes. Keep the two upper bays aligned.
openings = [
    (-9.839, 2.271, floor, 4.677),
    (-6.31, 2.668, 3.126, 4.704),
    (-2.302, 2.817, 3.125, 4.721),
    (1.276, 2.081, floor, 4.733),
]
upper = [(-9.754, 1.885), (-6.336, 1.851), (-2.182, 1.94), (1.067, 1.932)]
for lo, hi, bays in [(floor, 5.344, openings), (5.344, 7.595, [(x, w, 6.064, 7.412) for x, w in upper])]:
    start = left if lo < 5 else bigLeft
    for x, w, l, h in bays:
        a, b = x - w / 2, x + w / 2
        slab(start, a, lo, hi, -0.137, 0.272, shell)
        if l > lo:
            slab(a, b, lo, l, -0.137, 0.272, shell)
        slab(a, b, h, hi, -0.137, 0.272, shell)
        start = b
    slab(start, right if lo < 5 else bigRight, lo, hi, -0.137, 0.272, shell)
slab(bigLeft, bigRight, 7.595, 8.327, -0.143, 0.276, shell)
slab(left, right, -0.863, floor, -0.153, 0.304, shell)
slab(left, right, -0.833, 6.566, back + 0.081, 0.259, shell)
slab(bigLeft, bigRight, 6.566, 8.327, back + 0.074, 0.271, shell)
for x in [left + 0.11, right - 0.11]:
    box(x, 2.921, back * 0.5, 0.221, 7.32, -back, shell)
for end, mid in [(left, bigLeft), (right, bigRight)]:
    slab(min(end, mid), max(end, mid), 5.344, 6.566, -0.137, 0.272, shell)
    for d in [0, back]:
        face([(end, 6.566, d), (mid, 6.566, d), (mid, 8.349, d), (end, 6.815, d)], shell)
finish("Walls")


def jambs(x, w, lo, hi, b=0.171):
    for u in [x - (w - b) / 2, x + (w - b) / 2]:
        box(u, (lo + hi) * 0.5, -0.047, b, hi - lo, 0.149, brown)
        for i in range(1, round((hi - lo) / 0.183)):
            box(u, lo + i * 0.183, 0.031, b - 0.002, 0.009, 0.012, "b3a18a")
    box(x, hi - b * 0.5, -0.038, w, b, 0.159, brown)
    for i in range(1, round(w / 0.111)):
        box(x - w / 2 + i * 0.111, hi - b / 2, 0.045, 0.009, b - 0.005, 0.01, "b29e88")


def pane(x, w, lo, hi, panes, small=False):
    height = hi - lo
    tint = rng.choice(["647384", "72828f", "697685", "586b78"])
    box(x, lo + height / 2, -0.134, w, height, 0.096, tint)
    for i in range(panes):
        px = x + w * ((i + 0.5) / panes - 0.5)
        box(
            px,
            lo + height / 2,
            -0.076,
            w / panes - 0.037,
            height - 0.085,
            0.027,
            rng.choice(["727d8a", "87939d", "687684", "617485"]),
        )
        if small:
            box(px, lo + height / 2, -0.038, 0.017, height - 0.101, 0.022, white)
            for s in [0.335, 0.671]:
                box(px, lo + s * height, -0.036, w / panes - 0.03, 0.021, 0.022, sash)
    for j in range(panes + 1):
        box(x + (w - 0.055) * (j / panes - 0.5), lo + height / 2, -0.042, 0.057, height, 0.048, sash)
    for y in [lo + 0.029, hi - 0.028]:
        box(x, y, -0.041, w, 0.062, 0.054, white)


for x, w, l, h in openings:
    jambs(x, w, l, h, 0.194)
for x, w in upper:
    jambs(x, w, 6.064, 7.412, 0.153)
finish("Surround")
for x, w, l, h in [openings[1], openings[2]]:
    pane(x, w - 0.346, l + 0.087, h - 0.176, 3, x < join)
    box(x, l + 0.031, 0.021, w + 0.088, 0.111, 0.272, slate)
for x, w in upper:
    pane(x, w - 0.281, 6.143, 7.273, 3, x < join)
    box(x, 6.071, 0.029, w + 0.083, 0.096, 0.257, slate)
# A partly lowered roller blind on number 70.
for i in range(12):
    box(-2.302, 4.484 - i * 0.073, -0.003, 2.419, 0.071, 0.061, "eeeae1" if i < 11 else steel)
for x, w, h, y in [(-9.754, 1.885, 1.187, 6.688), (-6.336, 1.851, 1.187, 6.688), (-6.31, 2.668, 1.415, 3.863)]:
    for s in [-1, 1]:
        t = x + s * (w / 2 + 0.189)
        box(t, y, 0.052, 0.429, h, 0.083, ink)
        for j in range(8):
            box(t, y - h * 0.352 + j * h * 0.097, 0.106, 0.346, 0.042, 0.038, lead)
finish("Windows")

for x, w, l, h in [openings[0], openings[3]]:
    for u in [x - w / 2 + 0.082, x + w / 2 - 0.082]:
        box(u, l + 1.077, -0.213, 0.15, 2.156, 0.472, brown)
    box(x, h - 0.087, -0.231, w, 0.178, 0.501, brown)
    box(x, l + 0.986, -0.486, w - 0.192, 2.038, 0.131, coal)
    for j in range(11):
        box(x - 0.443 + j * 0.089, l + 1.027, -0.402, 0.084, 1.984, 0.051, oak if x < join else "393337")
    for s in [-1, 1]:
        box(x + s * 0.551, l + 1.015, -0.377, 0.075, 2.043, 0.088, ink)
        box(x + s * 0.673, l + 1.02, -0.381, 0.161, 1.898, 0.061, "555b63")
    box(x - 0.337, l + 0.987, -0.342, 0.048, 0.253, 0.044, steel)
    rod((x - 0.343, l + 1.029, -0.298), (x - 0.184, l + 1.058, -0.298), 0.014, zinc)
    box(x, l + 0.038, -0.079, w - 0.174, 0.073, 0.684, steel)
    for u in [x - w * 0.412, x + w * 0.412]:
        box(u, l + 1.58, 0.098, 0.091, 0.187, 0.173, lead)
        box(u, l + 1.58, 0.191, 0.062, 0.084, 0.013, "d6c6a9")
finish("Entrance")

# Projecting porch on the north house, with two triangular braces.
box(-9.863, 4.822, 0.801, 3.111, 0.128, 1.641, ink)
for x in [-11.039, -8.712]:
    rod((x, 3.984, 0.091), (x, 4.763, 1.181), 0.067, oak)
    box(x, 4.401, 0.144, 0.123, 0.858, 0.131, oak)
    box(x, 4.735, 0.778, 0.131, 0.126, 1.482, oak)
for x in [-10.161, -9.613]:
    turned(x, 4.481, 0.844, [(0, 0.063), (0.073, 0.128), (0.232, 0.096), (0.299, 0.021)], "c1ae88", 7)
finish("Porch")

# Slate hip over both halves. The southern dormer and porch use
# smaller hipped roofs, each with a separate dark gutter.
l, r = left - 0.369, right + 0.369
y1, y2, y3 = 6.559, 8.354, 11.871
d1, d2, dr = 0.299, back - 0.287, -3.566
a = (-7.61, y3, dr)
b = (-0.865, y3, dr)
for d in [d1, d2]:
    face([(bigLeft, y2, d), (bigRight, y2, d), b, a], tile)
    for x, end, tip in [(l, bigLeft, a), (r, bigRight, b)]:
        face([(x, y1, d), (end, y2, d), tip], tile)
for x, tip in [(l, a), (r, b)]:
    face([(x, y1, d1), (x, y1, d2), tip], tile)
# Canopy and south-facing dormer.
face([(-11.433, 4.888, 1.644), (-8.279, 4.888, 1.644), (-8.943, 5.392, 0.241), (-10.68, 5.392, 0.241)], tile)
for x, t in [(-11.433, -10.68), (-8.279, -8.943)]:
    face([(x, 4.888, 1.644), (t, 5.392, 0.241), (x, 4.888, -0.034)], tile)
face([(4.444, 8.171, -4.011), (4.444, 8.171, -7.037), (1.734, 8.636, -7.037), (1.734, 8.636, -4.011)], tile)
finish("Tile")
for d in [d1, d2]:
    poly([(l, y1, d), (bigLeft, y2, d), (bigRight, y2, d), (r, y1, d)], 0.068, ink)
    poly(
        [
            (l, y1 - 0.082, d - 0.027),
            (bigLeft, y2 - 0.08, d - 0.027),
            (bigRight, y2 - 0.08, d - 0.027),
            (r, y1 - 0.082, d - 0.027),
        ],
        0.062,
        white,
    )
    for x, end, tip in [(l, bigLeft, a), (r, bigRight, b)]:
        poly([(end, y2, d), tip], 0.034, "595e61")
for x in [l, r]:
    box(x, 6.488, -6.944, 0.196, 0.137, 14.528, steel)
    box(x + (0.169 if x < 0 else -0.169), 6.411, -6.937, 0.407, 0.104, 14.313, shell)
    for d in [-12.906, -0.34]:
        u = x + (0.271 if x < 0 else -0.271)
        poly([(u, -0.109, d), (u, 6.183, d), (x, 6.442, d)], 0.052, ink)
rod(a, b, 0.096, lead)
box(-1.272, 11.941, -3.658, 0.169, 0.368, 0.176, zinc)


# The skylight rests on the roof slope. Vertical panel seams are
# clipped to the diagonal hip at the right corner.
def roofHeight(d):
    return y2 + (y3 - y2) * (d1 - d) / (d1 - dr)


def skylight(x, w, d, t, offset, c):
    face(
        [
            (u, roofHeight(z) + offset, z)
            for u, z in [(x - w / 2, d), (x + w / 2, d), (x + w / 2, d - t), (x - w / 2, d - t)]
        ],
        c,
    )


skylight(-0.779, 1.018, -0.619, 1.091, 0.059, zinc)
skylight(-0.779, 0.886, -0.714, 0.901, 0.077, "93a3b2")
for i in range(24):
    x = join + i * 0.283
    stop = max(dr, d1 - (d1 - dr) * (bigRight - x) / (bigRight - b[0]))
    rod((x, roofHeight(d1) + 0.016, d1), (x, roofHeight(stop) + 0.016, stop), 0.012, ink, 5)
finish("Roof")

# Side walls viewed from Veeweidestraat and the north approach.
# Flush plaster behind shallow side reveals keeps these panes opaque.
for wall, s in [(right, 1), (left, -1)]:
    i = len(vertices)
    for x, w, lo, hi, n in [
        (1.112, 0.731, 3.717, 4.573, 1),
        (5.473, 2.088, 3.423, 4.624, 3),
        (5.511, 2.075, 6.386, 7.857, 3),
    ]:
        jambs(s * x, w, lo, hi, 0.132)
        pane(s * x, w - 0.246, lo + 0.058, hi - 0.128, n, s < 0)
        box(s * x, lo, 0.007, w + 0.066, 0.102, 0.164, slate)
    move(i, wall + s * 0.157, 0, 0, s * pi / 2)
    box(wall - s * 1.082, 7.329, -5.529, 2.218, 1.714, 2.787, shell)
    box(wall + s * 0.193, 8.093, -5.524, 0.438, 0.137, 3.022, steel)
    if s < 0:
        face(
            [(-13.018, 8.171, -4.011), (-13.018, 8.171, -7.037), (-10.34, 8.636, -7.037), (-10.34, 8.636, -4.011)],
            tile,
        )
        continue
    i = len(vertices)
    box(9.926, 3.523, 0.279, 2.277, 2.883, 0.674, shell)
    box(9.926, 3.961, 0.623, 2.027, 1.377, 0.108, ink)
    box(9.926, 3.931, 0.688, 1.942, 1.328, 0.038, "586776")
    for x in [8.948, 9.713, 10.919]:
        box(x, 3.931, 0.743, 0.087, 1.375, 0.083, white)
    for y in [3.238, 4.655]:
        box(9.926, y, 0.711, 2.251, 0.108, 0.181, sash)
    for x, rim, t in [(8.799, 8.322, 8.976), (11.057, 11.551, 10.875)]:
        face([(x, 2.087, 0.61), (rim, 2.087, 0.001), (rim, 4.914, 0.001), (x, 4.914, 0.61)], sash)
        face([(x, 3.32, 0.642), (rim, 3.32, 0.038), (rim, 4.651, 0.038), (x, 4.651, 0.642)], "586776")
        face([(x, 4.922, 0.734), (rim, 4.922, 0.006), (t, 5.336, 0.006)], tile)
    face([(8.799, 4.922, 0.734), (11.057, 4.922, 0.734), (10.875, 5.336, 0.006), (8.976, 5.336, 0.006)], tile)
    move(i, wall, 0, 0, pi / 2)
finish("Dormers")

# Two sets of steps descend to the raised gardens at the ends.
slab(-11.22, 2.61, 2.307, floor, 1, 2.083, slate)
slab(-11.22, 2.61, 2.423, floor, 2.021, 0.17, sash)
for x, s in [(-11.22, -1), (2.61, 1)]:
    for j in range(5):
        h = floor - 0.158 * j
        u = x + s * (j + 0.5) * 0.331
        box(u, h / 2, 0.974, 0.333, h, 1.996, "a29c8f")
        box(u, h - 0.022, 0.979, 0.358, 0.062, 2.04, "c6bfb3")
    for y in [2.609, 3.293]:
        poly([(x, y, 1.981), (x, y, 0.155)], 0.024, ink)
        poly([(x, y, 1.981), (x + s * 1.667, y - 0.79, 1.981)], 0.024, ink)
    for j in range(11):
        for u, h, d in [(x, 0, 0.257 + j * 0.156), (x + s * (j + 0.5) * 0.1514, -0.79 * (j + 0.5) / 11, 1.981)]:
            rod((u, 2.559 + h, d), (u, 3.292 + h, d), 0.014, ink, 5)
for y in [2.608, 3.298]:
    rod((-11.24, y, 1.981), (2.629, y, 1.981), 0.025, ink)
for j in range(85):
    u = -11.22 + 13.83 * j / 84
    post = j % 6 == 0
    rod((u, 2.465 if post else 2.612, 1.981), (u, 3.289, 1.981), 0.027 if post else 0.014, ink, 6)
turned(-11.134, 2.482, 1.822, [(0, 0.113), (0.28, 0.089), (0.381, 0.033), (1.386, 0.025), (1.523, 0.079)], ink, 7)
turned(-11.134, 3.997, 1.822, [(0, 0.074), (0.268, 0.164)], "c0b9a2", 6)
turned(-11.134, 4.257, 1.822, [(0, 0.203), (0.122, 0.032), (0.188, 0.014)], ink, 6)
finish("Terrace")

# Walnut garage fronts sit behind the stone piers and a thin lintel.
slab(-11.21, 2.607, 2.137, 2.308, 1, 2.007, "817d76")
for a, b in [(-7.926, -4.921), (-3.731, -0.711)]:
    slab(a, b, -0.222, 2.144, 0.899, 1.877, "30282b")
    for j in range(30):
        u = a + (b - a) * (j + 0.5) / 30
        box(u, 1.02, 1.853, 0.096, 2.155, 0.048, rng.choice(["443634", "443637", "473836", "3d3230"]))
    for x in [a + 0.044, b - 0.044]:
        box(x, 1.009, 1.921, 0.091, 2.179, 0.176, ink)
    box((a + b) / 2, 2.076, 1.914, b - a, 0.095, 0.134, ink)
    box((a + b) / 2, 0.787, 1.93, 0.222, 0.036, 0.101, steel)
finish("Garages")


def level(x, d):
    # Bilinear interpolation of terrain samples in millimetres.
    a, b = min(19.999, max(0, (x + 20) / 2)), min(14.999, max(0, (d + 16) / 2))
    u, v = int(a), int(b)

    def row(j):
        return levels[j][u] * (1 - a + u) + levels[j][u + 1] * (a - u)

    return (row(v) * (1 - b + v) + row(v + 1) * (b - v)) * 0.001


levels = (
    (
        -354,
        -338,
        -329,
        -320,
        -311,
        -302,
        -293,
        -284,
        -275,
        -266,
        -257,
        -247,
        -238,
        -229,
        -218,
        -189,
        -160,
        -134,
        -109,
        -84,
        -59,
    ),
    (
        -291,
        -282,
        -273,
        -264,
        -255,
        -246,
        -237,
        -228,
        -219,
        -210,
        -201,
        -192,
        -183,
        -174,
        -162,
        -133,
        -107,
        -83,
        -58,
        -33,
        -8,
    ),
    (
        -235,
        -226,
        -217,
        -208,
        -199,
        -190,
        -181,
        -172,
        -163,
        -154,
        -145,
        -136,
        -127,
        -118,
        -107,
        -81,
        -56,
        -31,
        -6,
        19,
        44,
    ),
    (-198, -190, -182, -174, -166, -157, -149, -141, -133, -125, -117, -108, -100, -92, -60, -35, -10, 15, 40, 65, 89),
    (-190, -182, -174, -166, -158, -150, -141, -133, -125, -117, -109, -101, -92, -60, -16, 9, 34, 58, 83, 108, 133),
    (-182, -174, -166, -158, -150, -142, -134, -125, -117, -109, -101, -93, -61, -17, 28, 52, 77, 102, 127, 152, 176),
    (-175, -166, -158, -150, -142, -134, -126, -118, -109, -101, -93, -63, -18, 27, 71, 96, 121, 146, 170, 195, 220),
    (-167, -159, -150, -142, -134, -126, -118, -110, -102, -93, -65, -20, 25, 70, 115, 139, 164, 189, 214, 239, 264),
    (-159, -151, -143, -134, -126, -118, -110, -102, -94, -66, -22, 23, 68, 113, 158, 183, 208, 233, 257, 282, 307),
    (-151, -143, -135, -127, -118, -110, -102, -94, -68, -23, 22, 66, 111, 156, 201, 227, 251, 276, 301, 326, 351),
    (-143, -135, -127, -119, -111, -102, -94, -70, -25, 20, 65, 110, 154, 199, 244, 270, 295, 320, 345, 369, 394),
    (-135, -127, -119, -111, -103, -95, -71, -27, 18, 63, 108, 153, 198, 242, 287, 314, 338, 363, 388, 413, 438),
    (-127, -119, -111, -103, -95, -73, -28, 17, 61, 106, 151, 196, 241, 286, 330, 357, 382, 407, 432, 456, 481),
    (-120, -111, -103, -95, -75, -30, 15, 60, 105, 149, 194, 239, 284, 329, 374, 401, 426, 450, 475, 500, 521),
    (-112, -104, -95, -76, -31, 13, 58, 103, 148, 193, 237, 282, 327, 372, 417, 444, 469, 494, 519, 540, 560),
    (-104, -96, -78, -33, 12, 57, 101, 146, 191, 236, 281, 325, 370, 415, 460, 488, 513, 537, 559, 579, 600),
)


# Curved driveway edges, the two stone retaining walls and the
# private lawns slope down to the public pavement.
north = [
    (-15.865, -2.475),
    (-15.853, 9.18),
    (-15.04, 9.207),
    (-12.726, 9.282),
    (-10.772, 9.346),
    (-9.708, 9.014),
    (-9.047, 8.448),
    (-8.698, 7.573),
    (-8.572, 6.513),
    (-8.593, 1.912),
]
south = [
    (0.603, 1.965),
    (0.551, 6.048),
    (0.763, 7.528),
    (1.216, 8.561),
    (1.989, 9.214),
    (3.118, 9.545),
    (4.252, 9.603),
    (6.566, 9.722),
    (8.822, 9.837),
    (11.052, 9.921),
    (12.891, 9.976),
    (13.597, 9.523),
    (12.873, 6.449),
    (11.873, 1.965),
    (8.316, -13.768),
]


def bank(x, d):
    return 1.701 - (0.164 if x < -7 else 0.112) * max(0, d - 2)


def rubble(x, d, u, z, h, k, base, stone=True):
    # Stagger the sandstone bed joints. Where the ground slopes away
    # scale each course to the local wall height.
    w = hypot(u - x, z - d)
    start = len(vertices)
    height = lambda f: h + f * (k - h)
    face([(0, base, -0.052), (w, base, -0.052), (w, k, -0.052), (0, h, -0.052)], "665f57" if stone else "bdb8ae")
    if stone:
        n = max(1, round(((h + k) / 2 - base) / 0.204))
        for j in range(n):
            l = 0
            while l < w - 0.003:
                r = min(w, l + rng.uniform(0.19, 0.429))
                top = height((l + r) * 0.5 / w)
                lo = base + (top - base) * j / n
                slab(l, r - 0.006, lo, lo + (top - base) / n - 0.009, -0.026, 0.092, rng.choice(sizes))
                l = r
    face([(0, h, -0.082), (w, k, -0.082), (w, k, 0.087), (0, h, 0.087)], slate)
    face([(0, h - 0.049, 0.087), (w, k - 0.049, 0.087), (w, k, 0.087), (0, h, 0.087)], "99948b")
    move(start, x, 0, d, atan2(d - z, u - x))


for l, r in [(-11.22, -7.926), (-4.921, -3.731), (-0.711, 2.61)]:
    slab(l, r, -0.184, 2.312, 0.969, 1.962, "685f58")
    rubble(l, 2, r, 2, 2.304, 2.304, -0.128)
for edge in [north, south]:
    for (x, d), (u, z) in pairwise(edge):
        if x in [-15.04, 4.252]:
            for a, b in [(x, d), (u, z)]:
                face([(a, 0, b), (a, 0, 8.503), (a, bank(a, 8.503), 8.503), (a, bank(a, b), b)], slate)
            continue
        rubble(
            x, d, u, z, bank(x, d) + 0.083, bank(u, z) + 0.083, min(level(x, d), level(u, z)) - 0.106, abs(d - z) < 6
        )
for x, d in [(-15.114, 9.081), (-12.652, 9.151), (4.181, 9.456), (6.638, 9.553)]:
    y = bank(x, d)
    box(x, y + 0.094, d, 0.376, 0.326, 0.398, "96866e")
    box(x, y + 0.286, d, 0.445, 0.069, 0.459, slate)
finish("Stone")

# Define the two front slopes separately from the level side gardens.
# Split the lawns into strips around each stairway so none of the
# sloping faces extend across the lower treads.
for x, d, front in [
    (-15.412, 5.121, [(-15.853, 1.912), *north[1:3], (-15.04, 1.912)]),
    (-10.839, 5.121, [(-12.726, 1.912), *north[3:]]),
    (2.711, 5.321, [*south[:7], (4.252, 1.965)]),
    (9.813, 5.246, [(6.566, 1.965), *south[7:-1]]),
]:
    for (a, b), (u, z) in pairwise([*front, front[0]]):
        face([(x, bank(x, d), d), (a, bank(a, b), b), (u, bank(u, z), z)], grass)
for u in [-13.883, 5.409]:
    face(
        [
            (x, bank(x, d), d)
            for x, d in [(u - 1.157, 1.912), (u - 1.157, 8.571), (u + 1.157, 8.571), (u + 1.157, 1.912)]
        ],
        grass,
    )
face([(-15.865, 1.701, 1.912), (-15.865, 1.701, -2.475), (-12.61, 1.701, -2.475), (-12.61, 1.701, 1.912)], grass)
face([(4.116, 1.701, 1.965), (11.873, 1.701, 1.965), (8.316, 1.701, -13.768), (4.116, 1.701, -13.768)], grass)
finish("Lawns_Privet")
for u in [-13.883, 5.409]:
    for j in range(13):
        top = 2.06 + j * 0.499

        face(
            [
                (x, bank(u, d) + 0.019, d)
                for x, d in [(u - 0.623, top), (u + 0.623, top), (u + 0.623, top + 0.496), (u - 0.623, top + 0.496)]
            ],
            "b9b8ba",
        )
    box(u, 1.698, 1.098, 2.434, 0.086, 2.01, "b1afb2")
    for j in range(4):
        h = bank(u, 8.549) + 0.022 - (0.179 if u < 0 else 0.172) * j
        box(u, h - 0.189, 8.684 + j * 0.276, 2.318, 0.379, 0.275, "b0aa9f")
        box(u, h - 0.015, 8.684 + j * 0.276, 2.328, 0.052, 0.282, "cecbca")
# Omit identifying plaques, numbers and letterbox details.
box(7.067, 1.159, 9.218, 0.536, 0.716, 0.454, ink)
box(7.067, 1.537, 9.218, 0.593, 0.054, 0.473, lead)
for j in range(3):
    i = len(vertices)
    box(0, 0.656 + j * 0.145, 0.218 - j * 0.349, 1.496, 0.259, 0.412, slate)
    box(0, 0.768 + j * 0.145, 0.219 - j * 0.349, 1.531, 0.067, 0.407, "b2abb2")
    move(i, 12.544, 0, 9.636, 0.608)
finish("Gardens")

# Blue and white wayside niche behind the three steps at the corner.
i = len(vertices)
box(0, 1.556, 0, 0.605, 1.408, 0.429, "6993b9")
box(0, 1.749, 0.221, 0.481, 0.922, 0.036, "f0e2d4")
box(0, 1.712, 0.237, 0.384, 0.892, 0.029, "536575")
turned(0, 1.324, 0.286, [(0, 0.149), (0.297, 0.091), (0.523, 0.096)], "c1ae92", 7)
oval(0, 1.938, 0.284, 0.079, 0.124, 0.068, white, 8)
face([(-0.302, 2.238, 0.217), (0.302, 2.238, 0.217), (0, 2.564, 0.217)], "98b8d2")
for s in [-1, 1]:
    face([(0, 2.569, 0.343), (s * 0.392, 2.171, 0.343), (s * 0.392, 2.171, -0.269), (0, 2.569, -0.269)], "6489a3")
    rod((0, 2.569, 0.343), (s * 0.392, 2.171, 0.343), 0.029, white)
box(0, 2.257, 0.244, 0.648, 0.069, 0.061, white)
move(i, 11.712, 0, 8.819, 0.608)
finish("Niche")

# Trimmed hedges to the north, rougher shrubs on the corner.
foliage = ["778654", "556543", "74784d", "647442", "4d6138", "494c36", "5a6e40"]


# Scatter several little sprays around the trimmed silhouettes.
def leaves(x, y, d, w, h, n):
    for j in range(n):
        a = j * 2 * pi / n
        q = x + cos(a) * w
        z = d + sin(a) * w
        v = y + rng.uniform(-h, h)
        r = rng.uniform(0.064, 0.112)
        face(
            [(q - r, v - 0.046, z - 0.032), (q + r * 0.54, v + r, z), (q + r * 0.82, v, z + 0.062)],
            rng.choice(foliage),
        )


for a, b, c, d in [
    (-12.126, 8.621, -11.843, 4.511),
    (-11.843, 4.511, -10.851, 3.713),
    (-10.851, 3.713, -9.084, 3.921),
    (-9.084, 3.921, -9.131, 8.023),
    (-9.131, 8.023, -10.149, 8.743),
    (-15.263, 7.611, -15.193, 0.335),
]:
    w = hypot(a - c, b - d)
    n = ceil(w / 0.673)
    for j in range(n):
        x = a + (c - a) * (j + 0.5) / n
        z = b + (d - b) * (j + 0.5) / n
        i = len(vertices)
        box(0, bank(x, z) + 0.219, 0, w / n + 0.054, 0.543, 0.642, foliage[1])
        for side in [-0.212, 0.16]:
            oval(0, bank(x, z) + 0.39, side, 0.421, 0.247, 0.257, rng.choice(foliage[:4]), 7)
        leaves(0, bank(x, z) + 0.46, 0, 0.395, 0.168, 19)
        move(i, x, 0, z, atan2(b - d, c - a))
for x, d in [(-9.085, 4.512), (-10.451, 3.934), (-11.629, 4.357), (4.665, 0.116)]:
    turned(x, bank(x, d), d, [(0, 0.42), (0.568, 0.352), (1.322, 0.086), (1.503, 0.028)], "777e3b", 9)
    for k in range(6):
        leaves(x, bank(x, d) + 0.197 + k * 0.217, d, 0.392 - k * 0.061, 0.141, 21 - k * 2)

for a, b, u, z, h in [
    (7.88, 9.03, 10.543, 8.781, 0.653),
    (11.824, 7.876, 8.32, -12.771, 0.243),
    (12.888, 8.084, 13.119, 8.853, 0.463),
    (-15.76, 1.558, -15.21, 6.664, 0.549),
]:
    n = ceil(hypot(a - u, b - z) * 2)
    for j in range(n):
        x = a + (u - a) * j / n
        d = b + (z - b) * j / n
        v = bank(x, d) + h * 0.55
        r = rng.uniform(0.541, 1.016) * h * 1.41
        oval(x, v, d, 0.414, r, 0.477, rng.choice(foliage), 7)
        leaves(x, v + r * 0.47, d, 0.339, r * 0.415, 23)
        leaves(x, v + r, d, 0.116, 0.07, 17)
for x, d in [(6.461, -1.244), (6.772, -11.713)]:
    for j in range(6):
        a = j * pi / 3
        u = x + 0.866 * cos(a)
        z = d + 0.866 * sin(a)
        h = rng.uniform(2.995, 4.156)
        rod((x, 1.684, d), (u, h, z), 0.045, oak, 6)
        oval(u, h, z, 0.48, 0.768, 0.546, rng.choice(foliage[:4]), 7)
        for k in range(5):
            leaves(u, h - 0.48 + k * 0.28, z, 0.498, 0.215, 24)

finish("Privet")


def paving(x0, x1, d0, d1, c, h=0.026, slope=0):
    n, m = ceil((x1 - x0) / 1.452), ceil((d1 - d0) / 1.361)
    for i in range(n):
        for j in range(m):
            points = []
            for a, b in [(0, 0), (0, 1), (1, 1), (1, 0)]:
                x = x0 + (x1 - x0) * (i + a) / n
                d = d0 + (d1 - d0) * (j + b) / m + slope * x
                points.append((x, level(x, d) + h, d))
            add(points, [(0, 1, 2), (2, 3, 0)], c)


# Follow the grade down to the garage doors. Leave the garage apron
# and pavement unobstructed so the whole street can be walked.
paving(-9.93, 2.135, 1.865, 9.646, "aca08e")
paving(-14.351, 9.261, 9.2, 9.72, "aa9e89", 0.024, 0.028)
for j in range(21):
    d = 2.192 + j * 0.348
    paving(-8.818, 0.946, d, d + 0.012, "786d60", 0.035)
    for i in range(15):
        u = -8.636 + i * 0.629 + 0.31 * (j % 2)
        paving(u, u + 0.011, d, d + 0.348, "807364", 0.034)
finish("Forecourt")
paving(-17.469, 9.024, 9.483, 11.614, "b6afa4", 0.035, 0.027)
paving(-17.469, 9.024, 11.614, 11.787, "c3bdb3", 0.049, 0.027)
for j in range(15):
    x = -16.938 + j * 1.78
    paving(x, x + 0.016, 9.503, 11.639, "8e8377", 0.039, 0.027)
for u in [-5.204, -4.536]:
    paving(u, u + 0.255, 9.795, 10.156, "766d62", 0.051)
    for j in range(5):
        x = u + 0.011 + j * 0.049
        paving(x, x + 0.027, 9.817, 10.147, "544e4a", 0.059)
paving(3.255, 3.66, 10.131, 10.433, "6186ac", 0.044)
# WGO kerb line through the corner.
outline = [
    (9.024, 12.031),
    (10.44, 12.04),
    (11.98, 12.04),
    (13.02, 11.85),
    (13.91, 11.26),
    (14.36, 10.27),
    (14.46, 9.21),
    (13.2, 3.14),
    (9.698, -13.225),
]
inner = [
    (9.024, 9.727),
    (10.44, 9.752),
    (11.98, 9.846),
    (12.935, 9.892),
    (13.393, 9.597),
    (13.521, 9.412),
    (13.464, 9.217),
    (12.09, 3.14),
    (8.253, -13.225),
]
for (a, b), (u, z) in pairwise(list(zip(inner, outline))):
    n = ceil(hypot(z[0] - b[0], z[1] - b[1]) / 1.512)

    def blend(p, q, f):
        return [v + (w - v) * f for v, w in zip(p, q)]

    for j in range(n):
        for f, g, h, col in [(0, 0.931, 0.035, "b6afa4"), (0.931, 1, 0.049, "c3bdb3")]:
            points = []
            for v, t in [(j, f), (j, g), (j + 1, g), (j + 1, f)]:
                x, d = blend(blend(a, u, v / n), blend(b, z, v / n), t)
                points.append((x, level(x, d) + h, d))
            add(points, [(0, 1, 2), (2, 3, 0)], col)
finish("Footway")

# The direction plate is edge-on from the street.
box(2.267, 0.994, 9.747, 0.071, 1.907, 0.074, zinc)
box(2.267, 1.914, 9.747, 0.061, 0.116, 0.563, "bbb8b1")
u, d = -17.09, 9.81
turned(u, level(u, d), d, [(0, 0.125), (7.736, 0.079)], "8b8276", 8)
rod((-12.91, 6.16, 0.201), (-12.91, 6.722, 0.201), 0.038, steel)
for j in range(3):
    y = 7.232 + j * 0.172
    box(u, y, d, 0.543, 0.089, 0.092, steel)
    poly(
        [(u, y, d), (-15.936, y - 0.515, 7.045), (-14.343, y - 0.931, 3.718), (-12.91, 6.382 + j * 0.109, 0.201)],
        0.013,
        coal,
        5,
    )
finish("Street")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Davidts.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
