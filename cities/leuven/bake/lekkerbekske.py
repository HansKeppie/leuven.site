"""Weygenstraat 10B, Bertem in July 2022.

blender -b --factory-startup --python cities/leuven/bake/lekkerbekske.py
"""

import sys
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(256)
tau = 2 * pi
lime, chalk, putty = "efeceb", "f7f5ef", "cbc9c4"
iron, zinc, glass = "28282d", "49484c", "35414b"
slate, lead, grey = "504e55", "5d5c61", "85847f"
sill, top, gutter = 0.486, 2.691, 3.587
# X towards the north, Z towards the service lane at the back.
# The two door frames follow perpendicular walls of GRB 7015700.
doors = [(2.488, -13.169, pi - 0.02116), (3.937, -5.36, pi / 2 - 0.01372)]
corner = (4.044, -13.136)
turret = (-6.225, -13.365)
perimeter = [
    (-3.517, -13.296),
    corner,
    (3.863, 0.025),
    (-9.588, -0.023),
    (-9.58, -2.089),
    (-10.141, -2.102),
    (-10.147, -3.833),
    (-16.799, -3.913),
    (-16.786, -4.82),
    (-17.469, -5.2),
    (-17.975, -6.141),
    (-17.894, -7.09),
    (-17.416, -7.825),
    (-16.737, -8.278),
    (-16.57, -20.109),
    (-6.529, -19.956),
    (-6.178, -16.063),
]


def finish(kind):
    save("Lekkerbekske_" + kind)


def face(p, colour):
    add(p, [list(range(len(p)))], colour)


def edge(a, b, y, h, width, colour):
    i = len(vertices)
    box(0, y, 0, hypot(a[0] - b[0], a[1] - b[1]), h, width, colour)
    move(i, (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, atan2(a[1] - b[1], b[0] - a[0]))


def wall(a, b, y, h, colour, d=0, thickness=0.16):
    box((a + b) / 2, (y + h) / 2, d - thickness / 2, b - a, h - y, thickness, colour)


def frame(x, y, w, h, z, t, colour):
    for s in (-1, 1):
        box(x + s * (w - t) / 2, y, z, t, h, 0.092, colour)
        box(x, y + s * (h - t) / 2, z, w - 2 * t, t, 0.092, colour)


def arc(x, y, z, w, h, t, col, start=0, fraction=1, n=48):
    pts = [
        (x + (w - j) * cos(a), y + (h - j) * sin(a), z)
        for i in range(n + 1)
        for a in [start + fraction * tau * i / n]
        for j in (0, t)
    ]
    add(pts, [(i, i + 2, i + 3, i + 1) for i in range(0, 2 * n, 2)], col)


# White brickwork with the two tall doorways cut right through.
for (x, z, yaw), left, right in zip(doors, [-1.557, -5.386], [6.012, 7.777]):
    i = len(vertices)
    for l, r in [(left, -0.531), (0.531, right)]:
        wall(l, r, 0.371, gutter, lime)
    wall(-0.531, 0.531, top, gutter, lime)
    wall(-0.531, 0.531, 0.37, sill, lime)
    move(i, x, 0, z, yaw)
for a, b in pairwise(perimeter[2:]):
    edge(a, b, (gutter + 0.37) / 2, gutter - 0.37, 0.138, lime)
finish("Lime")

for a, b in pairwise(perimeter):
    edge(a, b, -0.07, 0.901, 0.164, "514c4c")
    edge(a, b, 0.371, 0.032, 0.178, "393638")
    count = round(hypot(a[0] - b[0], a[1] - b[1]) / 0.236)
    for j in range(count):
        u, v = (j + 0.5) / count, (j + 0.97) / count
        p, q = [(a[0] * (1 - k) + b[0] * k, a[1] * (1 - k) + b[1] * k) for k in (u, v)]
        edge(p, q, gutter - 0.139, 0.142, 0.236, putty)
    edge(a, b, gutter - 0.036, 0.086, 0.28, lime)
finish("Plinth")

# A cone rises above the joint between roof ridges. Its supporting
# drum meets the small curved entrance between the two wings.
tx, tz = turret
turned(
    tx,
    -0.48,
    tz,
    [(0, 2.781), (0.868, 2.781), (0.881, 2.715), (7.346, 2.715), (7.477, 2.764), (7.561, 2.892)],
    "e7e5df",
    64,
)
turned(tx, -0.47, tz, [(0, 2.796), (0.847, 2.796)], zinc, 48)
turned(tx, 7.054, tz, [(0, 2.857), (0.078, 3.097), (0.146, 3.142)], iron, 64)
turned(
    tx,
    11.124,
    tz,
    [(0, 0.14), (0.188, 0.081), (0.207, 0.038), (0.278, 0.061), (0.348, 0.026), (0.617, 0.006)],
    iron,
)
i = len(vertices)
# Brown double doors, fan arch and glazed side panels.
for s in [-1, 1]:
    box(s * 0.548, 1.484, 2.702, 1.092, 2.174, 0.186, "4c3b35")
    frame(s * 0.54, 1.462, 0.91, 1.881, 2.801, 0.063, "604939")
    box(s * 1.085, 1.53, 2.606, 0.189, 2.161, 0.213, putty)
    box(s * 0.139, 1.395, 2.862, 0.041, 0.265, 0.049, iron)
    box(s * 0.51, 1.622, 2.862, 0.086, 0.043, 0.049, iron)
box(0, 2.651, 2.751, 2.004, 0.218, 0.072, "544239")
arc(0, 2.509, 2.835, 1.168, 0.382, 0.151, putty, 0, 0.5)
box(0, 0.241, 2.824, 3.082, 0.373, 0.679, "968b81")
box(0, 0.189, 3.364, 3.186, 0.157, 0.411, "a99c8b")
frame(0, 4.838, 1.357, 1.492, 2.681, 0.097, putty)
box(0, 4.838, 2.68, 1.162, 1.323, 0.076, glass)
for x in [-0.551, -0.28, 0, 0.28, 0.551]:
    box(x, 4.838, 2.731, 0.064 if not x else 0.028, 1.333, 0.05, chalk)
for j in range(5):
    box(0, 4.177 + 0.322 * j, 2.738, 1.131, 0.031, 0.05, chalk)
arc(0, 5.495, 2.743, 0.681, 0.201, 0.088, putty, 0, 0.5)
box(0, 4.072, 2.748, 1.456, 0.074, 0.179, grey)
move(i, tx, 0, tz, 2.351)
finish("Tower")


# Two intersecting hip roofs. One ridge runs along the west wing,
# the other crosses the shop almost perpendicular to it.
def hip(a, b, c, d, p, q, low, high, col):
    rim = [(x, low, z) for x, z in (a, b, c, d)]
    u, v = (p[0], high, p[1]), (q[0], high, q[1])
    add(rim + [u, v], [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], col)
    rod(u, v, 0.066, lead)
    for j, k in enumerate([u, v, v, u]):
        rod(rim[j], k, 0.048, lead)


hip(
    (-11.91, -13.787),
    (4.442, -13.508),
    (4.264, 0.41),
    (-11.98, 0.343),
    (-9.636, -6.774),
    (-2.294, -6.658),
    gutter,
    7.287,
    slate,
)
hip(
    (-6.051, -20.347),
    (-5.677, -3.427),
    (-17.224, -3.508),
    (-16.988, -20.526),
    (-11.574, -14.776),
    (-11.534, -8.713),
    gutter,
    7.041,
    "54525a",
)
turned(tx, 7.196, tz, [(0, 3.143), (0.467, 2.664), (2.721, 1.018), (3.626, 0.411), (4.027, 0.08)], slate, 64)
# Dormers above the entrances and the south roof. Each roof has a
# separate lip so the tiny hipped cheeks read from the pavement.
dormers = [(0.271, -12.222, pi), (-10.55, -17.378, pi / 2), (-1.307, -0.954, 0)]
for x, d, a in dormers:
    i = len(vertices)
    hip(
        (-0.997, 0.16),
        (0.997, 0.16),
        (0.997, -2.974),
        (-0.997, -2.974),
        (-0.483, -0.667),
        (0.483, -0.667),
        5.583,
        6.219,
        "48464e",
    )
    move(i, x, 0, d, a)
finish("Tile")

for x, d, a in dormers:
    i = len(vertices)
    box(0, 4.888, -1.32, 1.516, 1.411, 2.64, "56565a")
    box(0, 4.911, 0.021, 1.366, 1.363, 0.083, chalk)
    frame(0, 4.906, 1.012, 1.196, 0.118, 0.086, putty)
    box(0, 4.906, 0.118, 0.834, 1.031, 0.049, glass)
    box(0, 4.916, 0.166, 0.049, 1.042, 0.052, chalk)
    for y in (4.726, 5.082):
        box(0, y, 0.168, 0.855, 0.031, 0.036, chalk)
    box(0, 4.275, 0.128, 1.176, 0.089, 0.193, "bfbdbb")
    move(i, x, 0, d, a)
for x, z, h in [(-7.829, -7.983, 7.895), (-11.825, -14.639, 8.981)]:
    box(x, h - 1.885, z, 0.866, 3.772, 0.802, putty)
    box(x, h, z, 0.941, 0.134, 0.909, lime)
    for j in range(3):
        box(x, h - 0.217 - j * 0.081, z, 0.889, 0.051, 0.845, chalk)
    box(x, h + 0.085, z, 1.021, 0.053, 0.962, lead)
    turned(x, h + 0.097, z, [(0, 0.124), (0.132, 0.124), (0.163, 0.246), (0.211, 0.046)], iron)
for x, d in [(4.081, -13.053), (-3.331, -13.394), (-6.486, -19.868), (3.941, -0.13), (-9.57, 0.091)]:
    rod((x, -0.197, d), (x, gutter, d), 0.057, iron)
    for h in (0.373, 1.937, 3.271):
        box(x, h, d, 0.147, 0.034, 0.173, zinc)
# The west wing of the house has a paired window and a lower plinth.
i = len(vertices)
frame(0, 1.841, 1.911, 1.472, 0.121, 0.094, putty)
for s in (-1, 1):
    box(s * 0.456, 1.841, 0.132, 0.871, 1.289, 0.069, glass)
    box(s * 0.456, 1.841, 0.193, 0.031, 1.289, 0.043, chalk)
for h in (1.634, 2.067):
    box(0, h, 0.197, 1.83, 0.042, 0.044, chalk)
box(0, 1.841, 0.203, 0.064, 1.276, 0.041, chalk)
box(0, 1.086, 0.18, 2.109, 0.081, 0.234, grey)
move(i, -6.363, 0, -17.823, pi / 2 - 0.09)
# The oval window sits just before the tower.
i = len(vertices)
oval(0, 1.951, 0.018, 0.362, 0.472, 0.039, glass, 26)
arc(0, 1.951, 0.073, 0.401, 0.548, 0.069, putty)
arc(0, 1.951, 0.082, 0.336, 0.489, 0.036, "a39b8d")
arc(0, 1.951, 0.086, 0.301, 0.453, 0.024, chalk)
for j in (-1, 0, 1):
    box(j * 0.139, 1.951, 0.073, 0.023, 0.751 if j else 0.865, 0.038, chalk)
box(0, 1.951, 0.076, 0.596, 0.025, 0.049, chalk)
move(i, -2.265, 0, -13.27, pi - 0.02116)
finish("Joinery")

# Both black-framed shop doors have pale projecting slabs, cylindrical
# handles and a box lamp on each side. The glass sits inside the reveal.
for x, z, yaw in doors:
    i = len(vertices)
    frame(0, (sill + top) / 2, 1.064, top - sill, -0.061, 0.063, iron)
    box(0, 1.582, -0.231, 1.191, 2.432, 0.091, "1c1a21")
    for s in (-1, 1):
        box(s * 0.49, 1.582, -0.12, 0.081, 2.212, 0.194, iron)
        box(s * 0.901, 2.154, 0.074, 0.169, 0.121, 0.151, iron)
        box(s * 0.901, 2.098, 0.071, 0.128, 0.019, 0.119, "f1e4c4")
    box(0.612, 2.596, 0.056, 0.081, 0.081, 0.119, iron)
    rod((0.386, 1.103, 0.042), (0.386, 1.952, 0.042), 0.018, "bbb8b1", 12)
    for h in (1.171, 1.896):
        rod((0.386, h, -0.08), (0.386, h, 0.042), 0.014, zinc)
    # A glimpse of the low counter and dark trays, behind the reflections.
    box(0, 0.776, -0.157, 0.886, 0.561, 0.043, "54525a")
    box(0, 1.063, -0.14, 0.87, 0.033, 0.021, "c4c0af")
    for k in range(2):
        y = 1.074 + 0.226 * k
        box(0, y, -0.149, 0.875, 0.026, 0.058, "ad9c90")
        for m in range(4):
            u = -0.317 + 0.21 * m
            box(u, y + 0.026, -0.131, 0.2, 0.039, 0.053, "403636")
            box(u + 0.031, y + 0.041, -0.101, 0.048, 0.021, 0.003, "c4baae")
            for n in range(4):
                oval(
                    u - 0.059 + 0.038 * n,
                    y + 0.033 + n * 0.003,
                    -0.138,
                    0.031,
                    0.028,
                    0.021,
                    ["986e63", "965348", "a57d62", "974a3e"][(m + k) % 4],
                    6,
                )
    for k in range(7):
        box(-0.288 + k * 0.096, 1.479, -0.134, 0.081, 0.083, 0.021, ["78493f", "603e38"][k % 2])
    box(0, 1.434, -0.139, 0.796, 0.028, 0.042, zinc)
    box(-0.229, 0.673, -0.093, 0.217, 0.181, 0.011, "9fbbbd")
    box(0.215, 0.674, -0.093, 0.283, 0.186, 0.011, "d2d3cb")
    for k in range(5):
        box(0.22, 0.719 - k * 0.018, -0.084, 0.201, 0.006, 0.009, "606368")
    # Two freestanding steps and a slim black handrail.
    box(0, 0.427, 0.27, 1.966, 0.129, 0.874, "cfcbc6")
    box(0, 0.258, 0.79, 1.966, 0.132, 1.027, "c1bdb7")
    box(0, 0.183, 0.371, 1.74, 0.434, 0.711, "818080")
    box(0, 0.119, 0.934, 1.731, 0.186, 0.461, "93928f")
    for d, h in [(0.117, 1.306), (1.142, 0.986)]:
        rod((0.936, 0.267, d), (0.936, h, d), 0.018, iron)
    rod((0.936, 1.331, 0.046), (0.936, 0.953, 1.216), 0.026, iron)
    move(i, x, 0, z, yaw)
finish("Doors")

for x, z, yaw in doors:
    i = len(vertices)
    face([(-0.466, 0.514, -0.069), (0.466, 0.514, -0.069), (0.466, 2.65, -0.069), (-0.466, 2.65, -0.069)], "6e7885")
    move(i, x, 0, z, yaw)
finish("Screen")

# Separate double-sided sign perpendicular to the entrance drive.
# The two outward-facing cattle heads are drawn from a small outline.
board = (15.172, 0.215, -19.956)
i = len(vertices)
box(0, 1.096, 0, 1.007, 2.184, 0.135, "1e2025")
for s in (-1, 1):
    box(0, 1.096, s * 0.064, 0.967, 2.132, 0.012, "292b31")
    box(s * 0.481, 1.082, 0, 0.013, 2.153, 0.153, "393c40")
move(i, *board, pi - 0.317)
finish("Board")

for a in (pi - 0.317, -0.317):
    i = len(vertices)
    sign("'T LEKKERBEKSKE", 0, 1.593, 0.078, 0.887, 0.081, chalk)
    sign("EST. 2000", 0, 1.421, 0.078, 0.193, 0.037, chalk)
    sign("www.tlekkerbekske.be", 0, 1.132, 0.078, 0.798, 0.062, chalk)
    # Keep the second line of small type indistinct.
    for j in range(12):
        if j in (3, 6, 9):
            continue
        x = 0.047 * (j - 5.5)
        arc(x, 0.997, 0.078, 0.016, 0.027, 0.008, putty, j, 0.64 + 0.11 * (j % 4), 9)
    for start, length in [(0.071, 0.359), (0.547, 0.139), (0.814, 0.139)]:
        arc(0, 1.759, 0.078, 0.298, 0.298, 0.006, chalk, start * tau, length, 24)
    for s in (-1, 1):
        head = [
            (0.006, 0.013),
            (0.106, 0.116),
            (0.16, 0.107),
            (0.247, 0.177),
            (0.229, 0.128),
            (0.194, 0.095),
            (0.249, 0.077),
            (0.194, 0.061),
            (0.254, -0.004),
            (0.233, -0.041),
            (0.173, -0.024),
            (0.137, 0.006),
            (0.095, -0.054),
            (0.043, -0.041),
        ]
        face([(s * u, h + 1.768, 0.082) for u, h in head], chalk)
        oval(0.178 * s, 1.806, 0.084, 0.012, 0.007, 0.005, iron, 8)
        rod((-0.162 * s, 1.699, 0.079), (0.111 * s, 1.934, 0.079), 0.007, "afb3b6", 6)
    move(i, *board, a)
finish("Letters")

# Terrain samples in millimetres from the same fitted display anchor.
# X from -6 to 18 at 4 m intervals, Z from -29 to 3 every 2 m.
levels = [
    [8, 67, 144, 221, 298, 373, 413],
    [13, 68, 123, 178, 244, 316, 369],
    [18, 73, 128, 183, 238, 283, 328],
    [23, 78, 133, 188, 236, 271, 316],
    [28, 83, 138, 193, 222, 259, 304],
    [33, 88, 143, 180, 209, 246, 292],
    [38, 93, 137, 166, 195, 234, 280],
    [44, 94, 123, 152, 182, 222, 267],
    [49, 80, 109, 139, 168, 210, 255],
    [37, 66, 96, 125, 155, 198, 243],
    [23, 53, 82, 112, 141, 186, 231],
    [10, 39, 69, 98, 129, 174, 219],
    [-4, 26, 55, 85, 117, 162, 207],
    [-17, 12, 42, 71, 105, 150, 195],
    [-31, -1, 28, 58, 93, 138, 142],
    [-44, -15, 15, 44, 81, 106, 74],
    [-67, -29, 1, 31, 68, 38, 6],
]


def ground(x, d):
    u = min(5.999, max(0, (x + 6) / 4))
    v = min(15.999, max(0, (d + 29) / 2))
    i, j = int(u), int(v)
    a, b = [row[i] * (1 - u + i) + row[i + 1] * (u - i) for row in levels[j : j + 2]]
    return ((1 - v + j) * a + (v - j) * b) * 0.001


def patch(pts, h, col):
    face([(x, ground(x, d) + h, d) for x, d in pts], col)


def paving(a, b, d, z, h, col):
    patch([(a, d), (a, z), (b, z), (b, d)], h, col)


# Gravel court below the two doors. Leave the service road clear.
for j in range(10):
    for k in range(10):
        u, d = -4.01 + k * 1.98, -20.246 + j * 1.911
        if d > -13 and u < 2:
            continue
        paving(u, u + 1.98, d, d + 1.911, 0.033, "a8a39f")
for j in range(6):
    for k in range(4):
        x, d = -3.985 + 2.186 * k, -20.246 - j * 1.214
        paving(x, x + 2.186, d - 1.214, d, 0.031, "a8a39f")
finish("FineGravel")

# Paved apron, a circular paved inset and a dark rim.
cx, cz = 9.784, -23.129
for k in range(43):
    x = 4.77 + k * 0.257
    end = -28.49 + k * 0.078
    for j in range(36):
        d = -20.249 - 0.24 * j
        if d <= end:
            break
        paving(x, x + 0.257, max(end, d - 0.24), d, 0.04, rng.choice(["c0b9ab", "c6bfaf", "bab4a9", "d6cdbb"]))
    patch([(x, end), (x + 0.257, end + 0.078), (x + 0.257, end + 0.247), (x, end + 0.169)], 0.051, slate)


def at(angle, r):
    return cx + r * cos(angle), cz + r * sin(angle)


for k in range(12):
    a, b = 0.201 * k, 0.201 * (k + 1)
    n = 8 + 5 * k
    for j in range(n):
        l, r = tau * (j + 0.137 * k) / n, tau * (j + 1 + 0.137 * k) / n
        patch([at(l, a), at(l, b), at(r, b), at(r, a)], 0.064, rng.choice(["d0bfa4", "ddcdb2", "cdbda3", "c3b9a2"]))
for j in range(72):
    a, b = tau * j / 72, tau * (j + 1) / 72
    patch([at(a, 2.4), at(a, 2.613), at(b, 2.613), at(b, 2.4)], 0.078, rng.choice([zinc, slate, "565459"]))
finish("Footway")

# The box shrubs sit between the sill and handrail. Use the actual
# ground at each of the four pot bases.
pots = []
for x, d, yaw in doors:
    for s in (-1, 1):
        a, b = x + s * 1.183 * cos(yaw) + 0.515 * sin(yaw), d - s * 1.183 * sin(yaw) + 0.515 * cos(yaw)
        y = ground(a, b) + 0.025
        i = len(vertices)
        loft(
            [
                (0, h, 0, w, w)
                for h, w in ((0, 0.292), (0.616, 0.416), (0.643, 0.401), (0.641, 0.352), (0.59, 0.341))
            ],
            iron,
            4,
        )
        move(i, a, y, b, yaw + pi / 4)
        pots.append((a, y + 0.758, b))
# On the side drive a shallow slab slopes down past the steps.
for d in (-4.968, -4.308):
    face([(4.383, 0.458, d), (4.383, 0.193, d), (7.096, 0.116, d), (7.096, 0.145, d)], grey)
face([(4.383, 0.459, -4.968), (4.383, 0.459, -4.308), (7.096, 0.145, -4.308), (7.096, 0.145, -4.968)], putty)
# A low rack alongside the inner entrance.
for j in range(6):
    d = -1.633 - j * 0.432
    rod((4.008, 0.107, d), (4.686, 0.107, d), 0.015, lead)
    for dz in (-0.047, 0.047):
        rod((4.034, 0.108, d + dz), (4.351, 0.432, d + dz), 0.014, zinc)
        rod((4.351, 0.432, d + dz), (4.667, 0.108, d + dz), 0.014, zinc)
# Mailboxes at the other end of the apron.
box(4.723, 0.677, -26.983, 0.465, 0.697, 0.27, grey)
for s in (-1, 1):
    box(4.723 + s * 0.252, 0.664, -26.983, 0.043, 1.119, 0.088, zinc)
for j in range(3):
    box(4.723, 0.481 + j * 0.216, -27.131, 0.421, 0.188, 0.039, putty)
    box(4.723, 0.518 + j * 0.216, -27.153, 0.343, 0.018, 0.032, iron)
finish("Planters")

leaves = ["515f35", "495637", "495e37", "596244", "4b5c3a", "46512e"]
for x, y, d in pots:
    oval(x, y, d, 0.251, 0.221, 0.257, "434829")
    for j in range(54):
        h = j / 53 - 0.5
        a, r = 2.4 * j, 0.216 * (1 - (h * 1.77) ** 2) ** 0.5
        oval(x + cos(a) * r, y + h * 0.413, d + sin(a) * r, 0.061, 0.071, 0.067, rng.choice(leaves), 5)
# The hedge follows the side lane. Four clipped crowns overhang it.
for j in range(22):
    x, z = 15.482, -18.794 + 0.746 * j
    box(x, ground(x, z) + 0.489, z, 0.91, 1.15, 0.788, "4a5229")
    for k in range(16):
        oval(
            x + rng.uniform(-0.4, 0.4),
            ground(x, z) + rng.uniform(0.35, 1.065),
            z + rng.uniform(-0.309, 0.309),
            0.193,
            0.241,
            0.179,
            rng.choice(leaves),
            4,
        )
for d in (-17.101, -13.492, -9.327, -5.534):
    x, y = 15.497, ground(15.497, d)
    turned(x, y, d, [(0.933, 0.085), (2.113, 0.06), (2.429, 0.051)], "554539", 8)
    for j in range(11):
        a = j * tau / 11
        rod((x, y + 1.854, d), (x + 0.694 * cos(a), y + 2.762, d + 0.694 * sin(a)), 0.036, "5b4938", 6)
    for j in range(76):
        a, r = 2.4 * j, (j / 76) ** 0.5 * 1.106
        oval(
            x + r * cos(a),
            y + 3.014 - 0.621 * r * r + rng.uniform(-0.141, 0.028),
            d + r * sin(a),
            0.326,
            0.472,
            0.343,
            rng.choice(["667548", "677443", "7c8f49", "576137", "53633a"]),
            5,
        )
# The short southern hedge ends at the letter boxes by the drive.
for j in range(11):
    x = 4.036 - 0.682 * j
    z = -27.148 - 0.478 * j
    y = ground(x, z)
    box(x, y + 0.652, z, 1.166, 1.414, 1.073, "536032", 0)
    for k in range(12):
        oval(
            x + rng.uniform(-0.576, 0.576),
            y + rng.uniform(0.39, 1.621),
            z + rng.uniform(-0.5, 0.5),
            0.251,
            0.316,
            0.23,
            rng.choice(leaves),
            5,
        )
    for k in range(32):
        h = rng.uniform(0.377, 0.997)
        dx, dz = x - 0.13 + rng.uniform(-0.35, 0.41), z + 0.513
        face(
            [
                (dx, y, dz),
                (dx + 0.157, y, dz),
                (dx + rng.uniform(-0.42, 0.476), y + h, dz + rng.uniform(0.293, 0.9)),
            ],
            rng.choice(leaves),
        )
for j in range(128):
    a, r = 2.4 * j, (j / 128) ** 0.5 * 2.319
    oval(
        0.871 + r * cos(a),
        4.583 - r * 0.905 + rng.uniform(-0.661, 0.622),
        -28.966 + r * sin(a),
        0.435,
        0.509,
        0.466,
        rng.choice(["65494d", "392d30", "4e3439", "58483d"]),
        5,
    )
turned(0.871, 0, -28.966, [(0.144, 0.198), (2.101, 0.149), (3.825, 0.082)], "544138")
finish("Topiary")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Lekkerbekske.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
