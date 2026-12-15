"""De Smederij, Warotstraat 4 in Winksele.

blender -b --factory-startup --python cities/leuven/bake/smederij.py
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

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(347)
chalk, silver, iron, graphite = "fffef4", "c0c4c6", "52565a", "202129"
brick, toast, trim, steel = "82504b", "886159", "ded7c9", "777f89"
slate, blue, teal, navy = "696c79", "36529c", "49686c", "232635"
rust, lemon, oak, ash = "752d26", "ffd245", "c09c7d", "dfc3a0"
glass, shadow, black = "7194a1", "3e3739", "16151a"
left, joint, right = -4.46, 0.9, 6.85
centre = (joint + right) / 2
door = 5.57


def wall(x0, x1, bottom, top, col, z=0, thickness=0.26):
    box((x0 + x1) / 2, (bottom + top) / 2, z - thickness / 2, x1 - x0, top - bottom, thickness, col)


def plane(points, col):
    add(points, [tuple(range(len(points)))], col)


def frame(u, y, z, w, h, bar, d, col):
    for s in (-1, 1):
        box(u + s * (w - bar) / 2, y, z, bar, h, d, col)
        box(u, y + s * (h - bar) / 2, z, w - 2 * bar, bar, d, col)


# Two frontages sharing the original game block. Recess the panes
# inside the brick and run the complete inner wall behind the rooms.
low = [
    (-3.969, -3.141, 0.135, 2.695),
    (-1.928, -0.474, 0.874, 2.695),
    (0.983, 4.217, 0.439, 2.611),
    (4.669, 6.118, 0.169, 2.982),
]
high = [(-3.922, -3.107), (-1.955, -1.403), (-1.137, -0.585)]
for a, b, holes, top, colour in [(left, joint, low[:2], 3.844, brick), (joint, right, low[2:], 4.536, toast)]:
    prev = a
    for x0, x1, y0, y1 in holes:
        wall(prev, x0, -0.54, top, colour)
        wall(x0, x1, -0.54, y0, colour)
        wall(x0, x1, y1, top, colour)
        prev = x1
    wall(prev, b, -0.54, top, colour)
prev = left
for a, b in high:
    wall(prev, a, 3.844, 6.396, brick)
    wall(a, b, 5.478, 6.396, brick)
    prev = b
wall(prev, joint, 3.844, 6.396, brick)
# Eleven risers either side of the cap. The highest brick is
# slightly wider than the first tread under it.
step = (centre - joint) / 10.5
for i in range(1, 11):
    wall(joint + i * step, right - i * step, 4.536 + 0.268 * (i - 1), 4.536 + 0.268 * i, toast, 0, 0.329)
start = len(vertices)
for a, b, h1, h2 in [
    (0, 2.141, -0.55, 4.31),
    (2.141, 3.474, 2.247, 4.31),
    (2.141, 3.474, -0.55, 0.912),
    (3.474, 6.123, -0.55, 4.31),
    (6.123, 7.284, 2.247, 4.31),
    (6.123, 7.284, -0.55, 0.138),
    (7.284, 9.296, -0.55, 4.31),
]:
    wall(a, b, h1, h2, toast)
move(start, right, 0, -0.26, pi / 2)
save("Smederij_Brick")

# Blue stone base, window stools, checked diamonds over iron lintels.
for a, b in [(left, -3.969), (-3.141, 0.933), (4.265, 4.669), (6.118, right)]:
    wall(a, b, -0.124, 0.514, steel, 0.033, 0.061)
    wall(a, b, 0.514, 0.543, silver, 0.039, 0.08)
wall(0.933, 4.265, -0.123, 0.352, "91918e", 0.043, 0.08)
for a, b, y, _ in low:
    wall(a - 0.046, b + 0.046, y - 0.084, y, steel, 0.064, 0.352)
for a, b in high:
    wall(a - 0.112, b + 0.112, 3.759, 3.844, "87837e", 0.084, 0.364)
for a, b, y in [
    (*high[0], 5.478),
    (high[1][0], high[2][1], 5.478),
    (-3.969, -3.141, 2.695),
    (-1.928, -0.474, 2.695),
]:
    wall(a - 0.107, b + 0.107, y, y + 0.087, rust, 0.022, 0.088)
    for i in range(round((b - a + 0.2) / 0.124)):
        box(a - 0.079 + 0.124 * i, y + 0.15, 0.011, 0.061, 0.084, 0.029, chalk)
wall(0.821, 6.396, 2.982, 3.122, rust, 0.022, 0.098)
for y in [2.993, 3.112]:
    wall(0.799, 6.415, y - 0.013, y + 0.013, "963e38", 0.054, 0.098)
for i in range(11):
    for k in [-1, 1] if i < 10 else [0]:
        box(centre + k * step * (10 - i), 4.565 + 0.268 * i, -0.126, step + 0.074, 0.061, 0.438, "a5a095")
for x, y in [(centre, 6.191), (2.994, 3.219)]:
    box(x, y, 0.021, 0.043, 0.464, 0.051, shadow)
    for k in (-1, 1):
        box(x, y + k * 0.134, 0.064, 0.206, 0.039, 0.041, shadow)
save("Smederij_Stone")

# Stone-dark slate wall with fine standing seams. The front roof ridge
# and the old forge's ridge run at right angles to one another.
box(left + 0.098, 2.927, -4.99, 0.196, 6.998, 9.466, slate)
for x in [left, joint]:
    plane([(x, 6.373, 0), (x, 9.23, -4.93), (x, 6.373, -9.736)], slate)
for i in range(56):
    u = -14.4 + i * 0.375
    v = min(6.39, (-u - 0.045) * 1.381)
    lo = max(0, (-9.704 - u) * 1.381)
    if v > lo:
        rod((left - 0.003, lo, u + lo / 1.381), (left - 0.003, v, u + v / 1.381), 0.008, navy, 4)
for x in (left + 0.05, joint - 0.05):
    box(x, 3.219, -0.022, 0.126, 6.458, 0.149, "9ca1aa")
box(-1.78, 6.408, 0.101, 5.514, 0.173, 0.372, "82796d")
box(-1.78, 6.531, 0.248, 5.556, 0.096, 0.105, "b1aca1")
rod((0.863, 6.426, 0.078), (0.863, 4.574, 0.078), 0.05, steel)
rod((0.863, 4.574, 0.078), (1.107, 4.532, 0.078), 0.054, steel)
for d in (-0.404, -4.638, -9.42):
    box(right + 0.045, 2.864, d, 0.06, 0.561, 0.044, shadow)
    box(right + 0.072, 2.864, d, 0.023, 0.04, 0.173, shadow)
box(right + 0.039, 4.198, -4.89, 0.201, 0.177, 9.239, "965945")
box(right + 0.181, 4.313, -4.892, 0.151, 0.117, 9.232, slate)
# Modest continuation to the common back wall beyond the cross roofs.
box(1.195, 1.688, -14.359, 11.31, 4.477, 9.682, "36333b")
for i in range(14):
    y = 0.05 + 0.281 * i
    for x in (left, right):
        box(x, y, -14.34, 0.028, 0.268, 9.668, slate)
box(1.195, 3.996, -14.339, 11.454, 0.161, 9.887, iron)
plane(
    [
        (joint, 4.223, -9.583),
        (centre, 6.743, -9.583),
        (right, 4.223, -9.583),
        (right, 3.873, -9.583),
        (joint, 3.873, -9.583),
    ],
    slate,
)
box(-1.781, 5.123, -9.554, 5.361, 2.526, 0.189, slate)
box(0.797, 5.131, -4.923, 0.196, 2.511, 9.33, slate)
save("Smederij_Slate")
for d in [0.249, -9.787]:
    plane(
        [(left - 0.055, 6.548, d), (joint, 6.548, d), (joint, 9.23, -4.93), (left - 0.055, 9.23, -4.93)],
        "555867",
    )
rod((left - 0.04, 9.231, -4.93), (joint, 9.231, -4.93), 0.087, steel)
for x in [joint - 0.054, right + 0.214]:
    plane([(x, 4.373, -0.201), (x, 4.373, -9.755), (centre, 6.983, -9.755), (centre, 6.983, -0.201)], "534e54")
rod((centre, 6.99, -9.755), (centre, 6.99, -0.249), 0.093, steel)
save("Smederij_Tile")

# Glazing in deep timber reveals. The diamond pattern echoes the
# slate courses on the west wall.
for a, b, y, t in low:
    frame((a + b) / 2, (y + t) / 2, -0.154, b - a, t - y, 0.056, 0.104, ash if a > 0 else oak)
for a, b in high:
    frame((a + b) / 2, 4.661, -0.15, b - a, 1.634, 0.054, 0.107, oak)
box(-4.263, 0.954, 0.071, 0.307, 0.428, 0.14, graphite)
box(-4.263, 1.083, 0.148, 0.217, 0.024, 0.021, black)
sign("4", -4.263, 0.917, 0.148, 0.039, 0.058, silver)
box(5.3935, 2.185, -0.11, 1.402, 0.102, 0.107, ash)
box(5.073, 1.168, -0.112, 0.089, 2.023, 0.117, ash)
frame(door, 1.181, -0.096, 0.921, 1.99, 0.052, 0.095, "d4b28b")
rod((5.208, 0.767, -0.001), (5.208, 1.337, -0.001), 0.016, steel)
for y in (0.831, 1.276):
    rod((5.208, y, -0.101), (5.208, y, 0), 0.021, iron)
for i in range(3):
    for j in range(13):
        box(4.767 + 0.097 * i, 0.347 + 0.133 * j, -0.132, 0.032, 0.032, 0.009, trim, pi / 4)
box(-3.519, 1.426, -0.13, 0.669, 1.627, 0.02, "aea9a8")
box(-3.519, 0.741, -0.037, 0.526, 0.023, 0.091, iron)
sign("S M E D E R I J", -3.519, 1.923, -0.114, 0.563, 0.095, black)
sign("EETBAR", -3.519, 1.774, -0.114, 0.254, 0.039, iron)
for side, angle, openings in [
    (
        left,
        -pi / 2,
        [
            (-3.362, 4.61, 0.969, 1.714),
            (-3.362, 6.937, 0.969, 1.714),
            (-8.308, 4.61, 0.98, 1.714),
            (-7.317, 1.154, 1.822, 2.241),
        ],
    ),
    (right, pi / 2, [(2.808, 1.576, 1.333, 1.335), (6.703, 1.193, 1.161, 2.109)]),
]:
    start = len(vertices)
    for u, y, w, h in openings:
        frame(u, y, -0.006, w, h, 0.064, 0.148, oak)
        if y < 1.3:
            box(u - 0.181, y, 0.012, 0.062, h - 0.062, 0.105, ash)
        if side == right:
            box(u, y + h / 2 + 0.065, 0.041, w + 0.236, 0.109, 0.126, rust)
            box(u, y - h / 2 - 0.033, 0.062, w + 0.231, 0.067, 0.265, silver)
    if side == right:
        frame(12.893, 2.834, 0.077, 5.024, 1.413, 0.054, 0.097, silver)
        for i in range(7):
            box(11.009 + 0.627 * i, 2.834, 0.076, 0.044, 1.391, 0.099, silver)
        rod((6.206, 2.982, 0.06), (6.206, 2.982, -0.057), 0.187, ash, 18)
        rod((6.206, 2.982, 0.077), (6.206, 2.982, 0.06), 0.128, navy, 18)
    move(start, side, 0, 0 if side == left else -0.26, angle)
save("Smederij_Door")

for a, b in high:
    box((a + b) / 2, 4.661, -0.17, b - a - 0.093, 1.553, 0.014, glass)
for side, angle, panes in [
    (
        left,
        -pi / 2,
        [
            (-3.362, 4.61, 0.94, 1.678),
            (-3.362, 6.937, 0.94, 1.678),
            (-8.308, 4.61, 0.948, 1.678),
            (-7.317, 1.154, 1.775, 2.203),
        ],
    ),
    (
        right,
        pi / 2,
        [(2.808, 1.576, 1.276, 1.263), (6.703, 1.193, 1.128, 2.017), (12.893, 2.834, 4.931, 1.331)],
    ),
]:
    start = len(vertices)
    for u, y, w, h in panes:
        box(u, y, 0.046 if u > 10 else 0.017, w, h, 0.009, glass)
    move(start, side, 0, 0 if side == left else -0.26, angle)
save("Smederij_Glass")
for a, b, y, t in low:
    plane(
        [
            (a + 0.05, y + 0.047, -0.155),
            (b - 0.05, y + 0.047, -0.155),
            (b - 0.05, t - 0.047, -0.155),
            (a + 0.05, t - 0.047, -0.155),
        ],
        glass,
    )
save("Smederij_Screen")


# Hand-built thick strokes reproduce the irregular jumps over the
# sill and the beam. The i stops at the window, the J has a flat foot.
def stroke(points, thickness, col, z=0.081):
    for (a, b), (x, y) in pairwise(points):
        box((a + x) / 2, (b + y) / 2, z, hypot(x - a, y - b) + 0.02, thickness, 0.041, col, atan2(y - b, x - a))


def arc(x, y, r, a, b, n=8):
    return [(x + cos(t) * r, y + sin(t) * r) for t in (a + (b - a) * i / n for i in range(n + 1))]


def letter(x, b, h, w, draw, colour=black):
    start = len(vertices)
    draw(colour)
    for i in range(start, len(vertices)):
        a, d, y = vertices[i]
        vertices[i] = (x + (a - 0.26) * w / 0.52, d, b + y * h / 1.17)


def e(c):
    box(0.074, 0.583, 0.081, 0.151, 1.167, 0.041, c)
    for y, w in [(0.077, 0.517), (0.613, 0.456), (1.095, 0.523)]:
        box(w / 2, y, 0.081, w, 0.151, 0.041, c)


letter(
    -2.445,
    2.478,
    1.179,
    0.522,
    lambda c: stroke(
        arc(0.266, 0.897, 0.196, 0.087, pi * 1.314, 14) + arc(0.246, 0.31, 0.214, 0.312 * pi, -pi + 0.12, 14),
        0.146,
        c,
    ),
)
letter(
    -1.323,
    2.894,
    1.103,
    0.711,
    lambda c: stroke([(0.066, 0), (0.066, 1.109), (0.26, 0.554), (0.453, 1.109), (0.453, 0)], 0.136, c),
)
letter(-0.152, 2.173, 1.221, 0.526, e)
letter(
    0.826,
    2.557,
    1.21,
    0.537,
    lambda c: stroke(
        [(0.074, 0.061), (0.074, 1.099)]
        + arc(0.235, 0.889, 0.21, pi / 2, 0)
        + arc(0.235, 0.276, 0.21, 0, -pi / 2)
        + [(0.055, 0.066)],
        0.146,
        c,
    ),
    chalk,
)
letter(1.862, 2.687, 1.204, 0.548, e, chalk)
letter(
    2.829,
    2.538,
    1.179,
    0.612,
    lambda c: (
        stroke(
            [(0.077, 0.005), (0.077, 1.099)] + arc(0.201, 0.838, 0.261, pi / 2, -pi / 2, 13) + [(0.073, 0.577)],
            0.146,
            c,
        ),
        stroke([(0.23, 0.582), (0.461, 0.019)], 0.142, c),
    ),
)
box(3.681, 2.978, 0.08, 0.157, 0.746, 0.046, black)
letter(
    4.382,
    2.554,
    1.159,
    0.516,
    lambda c: stroke([(0.448, 1.172)] + arc(0.238, 0.282, 0.21, 0, -0.839 * pi, 10), 0.154, c),
)
save("Smederij_Letters")

# Wrought wall anchor in front of the R.
for side in [-1, 1]:
    for s in [-1, 1]:
        chain = [(2.991, 3.126, 0.133)] + [
            (2.991 + side * (0.157 + 0.06 * cos(a)), 3.126 + s * (0.197 + 0.071 * sin(a)), 0.154)
            for a in [-pi / 2 - i * 0.386 for i in range(15)]
        ]
        for a, b in pairwise(chain):
            rod(a, b, 0.014, "a34732", 5)
rod((2.991, 2.809, 0.148), (2.991, 3.447, 0.148), 0.023, "943f32")
save("Smederij_Anchor")


# White botanical line work on the big window and two hanging baskets.
def sprig(x, y, length, lean):
    u = x + lean
    rod((x, y, -0.132), (u, y + length, -0.132), 0.0051, trim, 4)
    for i in range(6):
        j = 0.21 + 0.13 * i
        k = 0.036 * (-1) ** i
        box(
            x + j * lean + k * 0.665,
            y + length * j + 0.028,
            -0.135,
            0.069,
            0.023,
            0.004,
            chalk,
            atan2(0.043, k),
        )
    box(u, y + length + 0.016, -0.132, 0.016, 0.044, 0.006, chalk, 0.155)


for x in [1.223, 1.861, 2.977, 3.376, 3.776]:
    box(x, 0.628, -0.14, 0.229, 0.014, 0.006, trim)
    box(x, 0.812, -0.14, 0.296, 0.014, 0.006, trim)
    for s in (-1, 1):
        box(x + s * 0.132, 0.719, -0.14, 0.011, 0.197, 0.005, trim, -s * 0.162)
    for k in [-1, 0, 1]:
        sprig(x + k * 0.063, 0.813, rng.uniform(0.163, 0.472), k * 0.069)
for x, y in [(1.342, 1.889), (3.693, 2.049)]:
    for s in [-1, 1]:
        rod((x, 2.571, -0.137), (x + s * 0.149, y, -0.137), 0.005, trim, 4)
    for i in [-2, -1, 0, 1, 2]:
        sprig(x + i * 0.042, y, rng.uniform(0.082, 0.137), i * 0.041)
    for a, b in pairwise(arc(x, y, 0.129, pi, 2 * pi)):
        rod((*a, -0.137), (*b, -0.137), 0.007, trim, 4)
sign("DE", -0.826, 2.302, -0.125, 0.236, 0.134, chalk)
sign("SMEDERIJ", -1.164, 2.052, -0.125, 1.004, 0.172, chalk)
# One paper card each in the glazed entrance and left door.
for x, y, w, h in [(-3.519, 1.536, 0.502, 0.338), (5.64, 1.383, 0.293, 0.407), (1.286, 1.384, 0.378, 0.543)]:
    box(x, y, -0.101, w, h, 0.008, trim)
    box(x, y + 0.287 * h, -0.092, 0.86 * w, 0.316 * h, 0.006, lemon if x > 4 else teal)
    for i in range(4):
        box(x, y - i * h * 0.098, -0.092, rng.uniform(0.449, 0.767) * w, 0.012, 0.007, iron)
save("Smederij_Print")

# Double-sided projecting signs. Side entrances have distinct legends.
for x, y, d, w, h, ang, line1, line2 in [
    (-4.362, 3.11, 0.351, 0.621, 0.604, pi / 2, "", ""),
    (left - 0.421, 2.792, -6.508, 0.837, 0.607, 0, "EETBAR", "WERKPLEK"),
    (right + 0.511, 2.823, -7.171, 1.036, 0.5, 0, "BROUWERIJ", "ATELIER"),
]:
    start = len(vertices)
    box(0, 0, 0, w, h, 0.136, teal)
    for a in (0, pi):
        face = len(vertices)
        if line1:
            sign(line1, 0, 0.063, 0.071, w * 0.782, h * 0.166, chalk)
            sign(line2, 0, -0.074, 0.071, w * 0.737, h * 0.166, chalk)
        else:
            box(0, 0, 0.075, 0.293, 0.061, 0.01, chalk)
            k = 1 if a == 0 else -1
            plane([(0.071 * k, 0.121, 0.081), (0.204 * k, 0, 0.081), (0.071 * k, -0.121, 0.081)], chalk)
        move(face, 0, 0, 0, a)
    move(start, x, y, d, ang)
# Menu board beside the left entrance. Both faces pitched inwards.
for a in (-pi / 2, pi / 2):
    start = len(vertices)
    box(0, 0.61, 0, 0.718, 0.884, 0.041, "292d34")
    for s in [-1, 1]:
        box(0.337 * s, 0.52, 0, 0.048, 1.074, 0.061, black)
    for y in (0.212, 1.053):
        box(0, y, 0, 0.629, 0.04, 0.064, black)
    sign("Tuin", -0.073, 0.914, 0.025, 0.286, 0.094, chalk)
    sign("Terras", 0.042, 0.787, 0.025, 0.384, 0.093, chalk)
    sign("EETBAR", 0, 0.514, 0.025, 0.389, 0.072, chalk)
    sign("WELKOM", 0, 0.347, 0.025, 0.444, 0.078, chalk)
    k = 1 if a > 0 else -1
    box(0, 0.652, 0.023, 0.326, 0.012, 0.006, trim)
    for s in (-1, 1):
        box(0.119 * k, 0.652 + 0.026 * s, 0.023, 0.114, 0.011, 0.006, trim, -k * s * 0.491)
    for j in range(start, len(vertices)):
        x, d, y = vertices[j]
        vertices[j] = (x, d + 0.215 * (y - 1.073), y)
    move(start, -4.388, 0.033, 1.091, a)
# Timber-framed notice board inside the passage.
box(left - 0.107, 0.427, -4.672, 0.133, 1.093, 0.736, oak)
box(left - 0.179, 0.427, -4.672, 0.017, 0.951, 0.605, trim)
for i in range(4):
    box(left - 0.191, 0.786 - 0.217 * i, -4.672, 0.013, 0.126, 0.42, teal if i == 0 else steel)
save("Smederij_Signs")


# West entrance path, falling away from the footway at 2.4%.
# The two gravel margins meet a dark strip leading to the side door.
def path(x, d, h=0):
    return (x, 0.014 - 0.002 * (x - left) + 0.024 * d + h, d)


for a, b, col in [(-7.05, -6.745, "626270"), (-6.745, -5.701, "343440"), (-5.701, left, "626270")]:
    plane([path(a, 1.3), path(b, 1.3), path(b, -8.493), path(a, -8.493)], col)
    if a == -6.745:
        plane(
            [
                path(b, -6.731, 0.004),
                path(left, -6.731, 0.004),
                path(left, -7.924, 0.004),
                path(b, -7.924, 0.004),
            ],
            col,
        )
    else:
        for i in range(207):
            x, d = rng.uniform(a, b), rng.uniform(-8.447, 1.246)
            dot = rng.uniform(0.011, 0.034)
            plane(
                [path(x - dot, d, 0.002), path(x, d + dot, 0.002), path(x + 0.75 * dot, d - 0.91 * dot, 0.002)],
                rng.choice(["52525f", "85898e"]),
            )
save("Smederij_Footway")

# A short slope returns to the height of the mapped pavement.
for x in [4.996, 5.673, 5.956]:
    box(x, 0.075, -0.063, 0.273, 0.176, 0.261, steel)
for i in range(2):
    a, b = [(0, 1.023), (1.023, 1.164)][i]
    y0, y1 = 0.169 - 0.138 * a, 0.169 - 0.138 * b
    for lower in (0, 0.021):
        plane(
            [
                (x, y - lower, d)
                for x, y, d in [
                    (door - 0.474, y0, a),
                    (door - 0.474, y1, b),
                    (door + 0.474, y1, b),
                    (door + 0.474, y0, a),
                ]
            ],
            steel if lower else (silver if i == 0 else lemon),
        )
    for k in (-1, 1):
        x = door + k * 0.474
        plane([(x, y0, a), (x, y0 - 0.026, a), (x, y1 - 0.026, b), (x, y1, b)], iron)
for i in range(22):
    d = 0.021 + i * 0.047
    box(door, 0.171 - 0.138 * d, d, 0.936, 0.003, 0.013, "85888b")
save("Smederij_Ramp")
# Galvanised wheel stands, alternating high and low front loops.
for i in range(4):
    x = -0.076 + i * 1.407
    y = 0.056 - 0.003 * x
    for d in (0.161, 0.722):
        box(x, y, d, 1.332, 0.042, 0.044, steel)
    for j in range(3):
        h = 0.089 if (i + j) % 2 == 0 else 0.161
        for k in [-1, 1]:
            u = x + (j - 1) * 0.426 + 0.046 * k
            chain = [(0.161, y)] + arc(0.357, y + h - 0.064, 0.213, pi, 0.148, 11) + [(0.722, y)]
            for (a, b), (c, d) in pairwise(chain):
                rod((u, b, a), (u, d, c), 0.012, silver, 6)
    for u in (x - 0.607, x + 0.607):
        box(u, y - 0.042, 0.437, 0.056, 0.069, 0.594, steel)
save("Smederij_Racks")

# Suggested dining area behind the glazing. Keep the line of sight
# along the right hand doorway open to the back wall.
wall(left + 0.184, right - 0.19, 0.063, 0.151, "855d42", -0.149, 5.91)
wall(left + 0.184, right - 0.19, 2.978, 3.126, "463739", -0.161, 6.072)
wall(left + 0.184, right - 0.19, 0, 3.227, "845148", -5.938, 0.192)
wall(-2.898, -2.729, 0, 3.021, "6e493d", -0.217, 4.402)
wall(0.21, 6.58, 4.12, 4.372, iron, -0.316, 9.233)
for x in [-1.214, 1.773, 3.182]:
    box(x, 0.934, -4.862, 1.354, 0.468, 0.092, oak)
    for y in [1.223, 1.738, 2.249]:
        box(x, y, -4.857, 1.449, 0.067, 0.264, oak)
        for i in range(6):
            turned(
                x - 0.527 + 0.182 * i,
                y + 0.033,
                -4.796,
                [(0, 0.048), (0.174, 0.048), (0.218, 0.024), (0.293, 0.024)],
                rng.choice(["4c211b", "486044", "6a2f21"]),
                7,
            )
            turned(
                x - 0.527 + 0.182 * i,
                y + 0.097,
                -4.796,
                [(0, 0.049), (0.081, 0.049)],
                rng.choice([ash, trim, lemon]),
                7,
            )
    for d in (-1.71, -3.489):
        box(x, 0.861, d, 1.126, 0.074, 0.826, oak)
        for s in (-1, 1):
            box(x, 0.611, d + s * 0.591, 0.407, 0.064, 0.441, "805036")
            for h in (-1, 1):
                box(x + h * 0.446, 0.484, d + s * 0.319, 0.056, 0.684, 0.062, "7d512d")
                box(x + h * 0.159, 0.389, d + s * 0.598, 0.045, 0.434, 0.064, "64452b")
            box(x, 0.881, d + s * 0.811, 0.415, 0.342, 0.051, "995437")
        turned(x, 0.903, d, [(0, 0.072), (0.129, 0.092)], "bb6648", 8)
        for j in range(5):
            oval(x + 0.052 * sin(j), 1.046, d + 0.053 * cos(j), 0.037, 0.09, 0.047, "657442", 5)
    box(x, 2.672, -1.839, 0.017, 0.716, 0.017, black)
    turned(x, 2.234, -1.839, [(0.021, 0.236), (0.066, 0.216), (0.173, 0.084), (0.238, 0.052)], "b9794d", 14)
save("Smederij_Room")
for x in [-1.214, 1.773, 3.182]:
    oval(x, 2.253, -1.839, 0.174, 0.059, 0.174, "ffdfa5")
save("Smederij_Led")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Smederij.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
