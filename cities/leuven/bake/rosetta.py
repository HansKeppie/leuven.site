"""Rosetta, Jozef II-straat 1, July 2023.

blender -b --factory-startup --python cities/leuven/bake/rosetta.py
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
rng = Random(295)
chalk, milk, ivory, shade = "fff8e9", "f2f1e9", "eadfca", "c7bcac"
black, iron, zinc, glass = "242529", "46474b", "777a78", "718087"
walnut, coffee, oak, bronze = "7e4f37", "583827", "b77b51", "af8863"
green, lemon, amber = "405439", "e2ca70", "ffdc93"
# In plan, the survey window faces +Z. Work from left to right on
# each street, keeping the 1.92 m diagonal as an independent elevation.
outline = [(-5.501, -6.77), (-5.83, -1.38), (-4.48, -0.01), (9.03, -1.33), (8.565, -6.28)]


def wall(j):
    x, z = outline[j]
    dx, dz = outline[j + 1][0] - x, outline[j + 1][1] - z
    return (x, 0, z, atan2(-dz, dx)), hypot(dx, dz)


(side, A), (corner, B), (front, C) = map(wall, range(3))
door = (-5.56, 0, -1.11, -2.169)


def slab(y, h, c):
    points = [(x, level, z) for level in (y, y + h) for x, z in outline]
    add(
        points,
        [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)] + [(k, (k + 1) % 5, (k + 1) % 5 + 5, k + 5) for k in range(5)],
        c,
    )


def rect(x, y, z, w, h, c=black, t=0.058, depth=0.085):
    for k in (-1, 1):
        box(x + k * (w - t) / 2, y, z, t, h, depth, c)
        box(x, y + k * (h - t) / 2, z, w - 2 * t, t, depth, c)


def screen(x, y, z, w, h):
    add(
        [(x + w * a / 2, y + h * b / 2, z) for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]],
        [(0, 1, 2, 3)],
        "90a6ae",
    )


# The top floor skips the fourth window on Jozef II-straat. Use real
# reveals and a separate sill below each light. A short parapet conceals
# the roof behind the front walls.
levels = [
    (side, [(1.576, 0.773), (3.531, 0.773)], A),
    (corner, [(B / 2, 0.972)], B),
    (front, [(x, 0.765) for x in [1.587, 3.537, 5.48, 7.368, 9.232, 11.025, 12.81]], C),
]
slab(-0.284, 0.39, "a99683")
slab(2.777, 0.179, "877769")
slab(2.956, 0.315, milk)
slab(8.433, 0.821, milk)
slab(9.254, 0.088, iron)
for origin, lights, w in levels:
    start = len(vertices)
    for i, y in enumerate([4.446, 7.257]):
        prev = 0
        for j, (x, width) in enumerate(lights):
            if i == 1 and origin == front and j == 3:
                continue
            left = x - width / 2
            box((prev + left) / 2, y, -0.101, left - prev, 2.357, 0.208, milk)
            rect(x, y, -0.129, width, 2.351, black, 0.059, 0.089)
            box(x, y - 1.153, -0.014, width + 0.072, 0.055, 0.279, iron)
            if (i == 1 and origin == corner) or (origin == front and (i, j) in [(0, 2), (0, 5), (1, 4)]):
                for k in range(9 if origin == corner else 5):
                    box(x, y + 0.972 - k * 0.111, -0.106, width - 0.113, 0.047, 0.01, "adb0a9")
            prev = x + width / 2
        box((w + prev) / 2, y, -0.101, w - prev, 2.357, 0.208, milk)
    box(w / 2, 5.852, -0.096, w, 0.476, 0.208, milk)
    box(w / 2, 2.863, -0.021, w, 0.222, 0.187, milk)
    box(w / 2, 9.303, 0.005, w, 0.082, 0.084, iron)
    move(start, *origin)
# Tie both party walls to the existing stepped roofs. The low dark
# structure is set back from the white render, as in the junction view.
for a, b in [(outline[3], outline[4]), (outline[4], outline[0])]:
    start = len(vertices)
    x, z = b[0] - a[0], b[1] - a[1]
    w = hypot(x, z)
    box(w / 2, 4.489, -0.08, w, 9.531, 0.16, ivory)
    move(start, a[0], 0, a[1], atan2(-z, x))
box(-0.087, 9.879, -3.992, 9.321, 1.187, 4.381, "574d44")
box(-0.087, 10.48, -3.992, 9.469, 0.087, 4.445, "403e3b")
for i in range(12):
    box(-0.087, 9.366 + i * 0.093, -1.795, 9.321, 0.027, 0.039, "736558")
box(-0.11, 9.713, -1.751, 7.463, 0.221, 0.018, "32353b")
# Black drain at the party wall on Maria-Theresiastraat.
start = len(vertices)
rod((0.086, -0.136, 0.069), (0.086, 8.468, 0.069), 0.05, iron)
for y in (1.019, 3.459, 6.712, 8.438):
    box(0.086, y, 0.057, 0.137, 0.039, 0.127, "5b5753")
move(start, *side)
save("Rosetta_Render")

for origin, lights, w in levels:
    start = len(vertices)
    for i, y in enumerate([4.446, 7.257]):
        for j, (x, width) in enumerate(lights):
            if i == 1 and origin == front and j == 3:
                continue
            box(
                x,
                y,
                -0.132,
                width - 0.093,
                2.254,
                0.017,
                ["7e8580", "666c75", "9a9f9e", "727c82"][(j + 2 * i) % 4],
            )
    move(start, *origin)
save("Rosetta_Glass")

# Fine horizontal timber courses wrap around the jambs. Two larger
# terrace openings are separated by a pier carrying an outside light.
for origin, segments in [
    (side, [(0, 1.428), (4.709, A)]),
    (corner, [(0, 0.404), (B - 0.405, B)]),
    (front, [(0, 0.53), (3.548, 4.174), (7.188, 9.23), (10.631, 11.287), (13.354, C)]),
]:
    start = len(vertices)
    for a, b in segments:
        box((a + b) / 2, 1.277, -0.128, b - a, 3.051, 0.15, coffee)
        for k in range(44):
            box(
                (a + b) / 2,
                -0.18 + k * 0.068,
                -0.025,
                b - a,
                0.059,
                0.088,
                rng.choice(["9b6041", "9c6245", "a96d4c", "ac7456"]),
            )
    move(start, *origin)
start = len(vertices)
box(3.065, 0.063, -0.055, 3.31, 0.706, 0.227, "89624c")
for i in range(8):
    box(3.065, -0.095 + i * 0.067, 0.037, 3.294, 0.058, 0.099, "915e44")
box(3.065, 0.448, 0.007, 3.385, 0.081, 0.345, iron)
rect(3.069, 1.603, -0.067, 3.281, 2.314)
box(0.572, 2.511, 0.031, 0.329, 0.196, 0.035, zinc)
for i in range(5):
    box(0.572, 2.444 + i * 0.032, 0.054, 0.299, 0.012, 0.014, black)
for x in [1.576, 3.531]:
    for s in [-1, 1]:
        box(x + s * 0.372, 3.789, 0.04, 0.027, 0.794, 0.043, iron)
    box(x, 4.153, 0.049, 0.784, 0.031, 0.046, zinc)
move(start, *side)
start = len(vertices)
for x in [2.039, 5.681]:
    rect(x, 1.407, -0.039, 3.02, 2.683, t=0.082)
    box(x, 0.064, 0.021, 3.04, 0.178, 0.217, iron)
    box(x, -0.073, -0.026, 3.04, 0.281, 0.169, "776861")
rect(9.93, 1.326, -0.031, 1.401, 2.83, t=0.085)
box(9.935, 1.329, -0.148, 1.338, 2.802, 0.026, "565a5c")
box(9.756, 1.152, -0.112, 0.064, 2.359, 0.085, black)
box(9.93, 2.364, -0.112, 1.365, 0.068, 0.084, black)
box(10.49, 1.035, -0.086, 0.034, 0.681, 0.083, "acaaa4")
box(12.32, 1.242, -0.081, 2.111, 3.019, 0.219, "413c39")
for i in range(22):
    box(12.321, -0.139 + i * 0.133, 0.029, 2.067, 0.126, 0.041, "4c4340")
for x in [3.821, 7.498]:
    box(x, 2.216, 0.056, 0.204, 0.28, 0.134, bronze)
    box(x, 2.356, 0.105, 0.24, 0.051, 0.23, iron)
    box(x, 2.077, 0.105, 0.24, 0.051, 0.23, iron)
move(start, *front)
save("Rosetta_Timber")

# Door swings out from the left jamb, with the right edge carrying the pull.
rect(0.555, 1.364, -0.008, 1.11, 2.525, t=0.065, depth=0.076)
box(0.555, 0.224, -0.004, 1.059, 0.165, 0.075, black)
for y in [0.349, 1.265, 2.451]:
    rod((0.022, y - 0.069, 0), (0.022, y + 0.069, 0), 0.022, zinc, 6)
rod((0.979, 0.806, 0.117), (0.979, 1.391, 0.117), 0.022, bronze)
for y in [0.834, 1.36]:
    rod((0.979, y, 0.039), (0.979, y, 0.117), 0.021, bronze)
move(0, *door)
start = len(vertices)
rect(B / 2, 1.422, -0.043, 1.183, 2.671, t=0.066)
box(B / 2, 0.088, -0.018, 1.287, 0.073, 0.267, iron)
box(B - 0.184, 1.833, 0.029, 0.16, 0.201, 0.026, black)
sign("1", B - 0.184, 1.833, 0.047, 0.048, 0.118)
move(start, *corner)
save("Rosetta_Door")

screen(0.555, 1.405, -0.013, 1.026, 2.311)
move(0, *door)
start = len(vertices)
screen(3.069, 1.603, -0.064, 3.198, 2.231)
for x in [1.576, 3.531]:
    screen(x, 3.791, 0.03, 0.742, 0.714)
move(start, *side)
start = len(vertices)
for x in [2.039, 5.681]:
    screen(x, 1.405, -0.041, 2.966, 2.628)
move(start, *front)
save("Rosetta_Screen")


# Window paint. Draw the uneven strokes of the handwritten greeting
# independently of the more regular lettering below.
def greeting():
    letters = [
        [[(0, 0), (0.09, 1)], [(0.61, 0.96), (0.54, 0)], [(0, 0.43), (0.63, 0.49)]],
        [[(0.619, 0.926), (0.116, 1), (0.03, 0.051), (0.62, 0)], [(0.057, 0.513), (0.541, 0.51)]],
        [[(0.132, 1), (0.055, 0.007), (0.621, 0.025)]],
        [[(0.132, 0.98), (0.018, 0.021), (0.626, 0.011)]],
        [
            [
                (0.41, 1),
                (0.18, 0.947),
                (0.045, 0.618),
                (0.057, 0.212),
                (0.21, 0.02),
                (0.472, 0.039),
                (0.655, 0.322),
                (0.669, 0.687),
                (0.581, 0.938),
                (0.41, 1),
            ]
        ],
        [[(0.31, 0.993), (0.24, 0.283)], [(0.207, 0.042), (0.212, 0)]],
        [[(0.201, 0.95), (0.08, 0.27)], [(0.061, 0.026), (0.067, 0)]],
    ]
    for i, strokes in enumerate(letters):
        for line in strokes:
            pts = [
                (
                    0.173 + i * 0.117 + 0.125 * x - (0.053 if i == 6 else 0),
                    1.969 + 0.181 * y + 0.019 * sin(i),
                    0.027,
                )
                for x, y in line
            ]
            for a, b in pairwise(pts):
                rod(a, b, 0.0075, chalk, 5)


greeting()
sign("ROSETTA", 0.561, 1.783, 0.018, 0.794, 0.121, black)
sign("ROSETTA", 0.553, 1.796, 0.031, 0.794, 0.121, chalk)
for i, word in enumerate(["COFFEE", "BAKERY", "STREET FOOD"]):
    sign(word, 0.553, 1.513 - i * 0.129, 0.031, [0.382, 0.391, 0.643][i], 0.063, chalk)
for h in [1.641, 1.105]:
    box(0.553, h, 0.028, 0.383, 0.009, 0.006, ivory)
move(0, *door)
start = len(vertices)
sign("ROSETTA", 3.832, 1.913, -0.035, 1.081, 0.169, coffee)
sign("ROSETTA", 3.819, 1.929, -0.019, 1.081, 0.169, chalk)
sign("TAKE AWAY", 3.829, 1.677, -0.035, 0.835, 0.102, coffee)
sign("TAKE AWAY", 3.819, 1.688, -0.019, 0.835, 0.102, chalk)
for x in [3.237, 4.401]:
    box(x, 1.688, -0.016, 0.183, 0.01, 0.004, chalk)
move(start, *side)
start = len(vertices)
for x in [2.039, 5.681]:
    pts = [(x + 0.537 * cos(k * pi / 17), 1.943 + 0.289 * sin(k * pi / 17), 0.014) for k in range(35)]
    for a, b in pairwise(pts):
        rod(a, b, 0.008, chalk, 5)
    sign("ROSETTA", x + 0.008, 1.945, 0.005, 0.755, 0.104, coffee)
    sign("ROSETTA", x, 1.957, 0.018, 0.755, 0.104, chalk)
for x, word in [(2.039, "COFFEE  /  BAKERY"), (5.681, "STREET FOOD")]:
    sign(word, x, 1.442, 0.018, 1.052, 0.084, ivory)
move(start, *front)
save("Rosetta_Letters")


# Original café interior. The west counter faces Maria-Theresiastraat
# and can also be seen through the open door and both terrace windows.
def cup(x, y, z, c=milk):
    turned(x, y, z, [(0, 0.096), (0.015, 0.102), (0.021, 0.069)], c, 12)
    turned(x, y, z, [(0.019, 0.046), (0.044, 0.058), (0.109, 0.063), (0.118, 0.056)], c, 12)
    turned(x, y, z, [(0.118, 0.051), (0.121, 0.051)], coffee, 12)
    oval(x + 0.069, y + 0.073, z, 0.024, 0.026, 0.013, c, 8)


def stool(x, z):
    for k in [-1, 1]:
        for i in [-1, 1]:
            rod((x + k * 0.184, 0.103, z + i * 0.187), (x + k * 0.131, 0.752, z + i * 0.128), 0.022, walnut)
    turned(x, 0.749, z, [(0, 0.206), (0.032, 0.219), (0.061, 0.208)], oak, 14)


box(3.21, 1.313, -3.513, 0.19, 2.973, 5.339, ivory)
box(-1.037, 1.393, -6.077, 8.384, 2.931, 0.218, milk)
box(-3.416, 0.544, -4.254, 0.911, 0.893, 3.319, coffee)
for k in range(34):
    box(-3.91, 0.567, -5.821 + k * 0.096, 0.108, 0.774, 0.071, oak if k % 3 else "b5865e")
box(-3.433, 1.019, -4.264, 1.15, 0.095, 3.511, "d2b185")
# A compact espresso machine with two group heads and cups warming on top.
box(-3.46, 1.36, -4.764, 0.67, 0.514, 0.894, iron)
box(-3.46, 1.643, -4.764, 0.713, 0.067, 0.925, zinc)
box(-3.863, 1.174, -4.765, 0.19, 0.076, 0.884, black)
box(-3.866, 1.527, -4.772, 0.191, 0.167, 0.927, "a9a599")
for k in [-1, 1]:
    cup(-3.871, 1.212, -4.765 + k * 0.219)
    turned(-3.87, 1.385, -4.765 + k * 0.22, [(0, 0.051), (0.088, 0.064)], iron)
    for i in [-1, 1]:
        cup(-3.451 + k * 0.143, 1.679, -4.765 + i * 0.228)
for i in range(3):
    box(-1.511, 1.013 + i * 0.522, -5.742, 6.418, 0.062, 0.39, oak)
    for j in range(10):
        x = -4.267 + j * 0.612
        y = 1.044 + i * 0.522
        if (j + i) % 2:
            turned(
                x,
                y,
                -5.697,
                [(0, 0.132), (0.19, 0.132), (0.24, 0.074), (0.283, 0.067)],
                rng.choice([green, bronze, milk, walnut]),
                9,
            )
        else:
            box(x, y + 0.164, -5.699, 0.226, 0.325, 0.207, oak)
            box(x, y + 0.151, -5.591, 0.14, 0.133, 0.012, ivory)
# Display of rolls and pastries on two oak shelves.
for i, y in enumerate([1.116, 1.399]):
    box(-3.533, y, -3.378, 0.746, 0.055, 1.226, walnut)
    for j in range(5):
        for k in range(2):
            x = -3.719 + k * 0.347
            z = -3.85 + j * 0.239
            oval(x, y + 0.092, z, 0.146, 0.074, 0.101, "db984f" if i else "c67a38", 8)
            box(x, y + 0.16, z, 0.1, 0.011, 0.04, "f0bf74", 0.106)
for z in [-3.994, -2.764]:
    box(-3.9, 1.358, z, 0.044, 0.531, 0.036, bronze)
box(-3.531, 1.637, -3.383, 0.764, 0.046, 1.282, "b69879")
# Cups at the side window and low stools along the counter.
start = len(vertices)
for base in [2.26, 3.892]:
    for k in [-1, 1]:
        for d in [-0.611, -0.277]:
            rod((base - 0.405 * k, 0.097, d), (base + 0.405 * k, 0.849, d), 0.021, iron)
    box(base, 0.868, -0.432, 1.51, 0.065, 0.492, oak)
for x in [2.059, 2.594, 3.579, 4.059]:
    cup(x, 0.898, -0.428)
move(start, *side)
for x, z in [(-4.643, -2.397), (-4.62, -3.542), (-4.555, -4.569)]:
    stool(x, z)
for x in [-1.592, 1.068]:
    turned(
        x,
        0.108,
        -2.442,
        [(0, 0.265), (0.03, 0.271), (0.057, 0.064), (0.679, 0.054), (0.711, 0.467), (0.774, 0.466)],
        walnut,
    )
    for s in [-1, 1]:
        cup(x + s * 0.205, 0.881, -2.45)
        stool(x + s * 0.7, -2.446)
box(2.98, 1.721, -2.852, 0.101, 1.17, 2.025, bronze)
box(2.916, 1.721, -2.852, 0.03, 1.082, 1.954, green)
sign("Rosetta", 2.887, 1.912, -2.852, 1.34, 0.291, ivory, -pi / 2)
sign("LEUVEN", 2.887, 1.551, -2.852, 0.682, 0.108, ivory, -pi / 2)
save("Rosetta_Counter")
for x, z in [(-4.764, -3.855), (-4.732, -4.817), (-1.612, -2.427), (1.054, -2.43)]:
    rod((x, 2.204, z), (x, 2.787, z), 0.008, iron)
    turned(x, 1.976, z, [(0, 0.166), (0.071, 0.181), (0.195, 0.109), (0.245, 0.035)], amber)
start = len(vertices)
for x in [3.821, 7.498]:
    box(x, 2.219, 0.133, 0.157, 0.21, 0.091, amber)
move(start, *front)
save("Rosetta_Led")

# Two folding menu boards, one chalk and one pale timber.
for x, y, z, a, dark in [(-4.784, 0.076, 1.452, -0.869, False), (-6.678, 0.052, -1.789, -2.038, True)]:
    start = len(vertices)
    for k in [-1, 1]:
        for u in [-0.298, 0.298]:
            rod((u, -0.069, 0.224 * k), (u, 0.856, 0), 0.033, coffee if dark else walnut, 6)
        box(0, 0.17, 0.173 * k, 0.596, 0.045, 0.028, walnut)
        box(0, 0.868, 0.01 * k, 0.647, 0.063, 0.075, oak)
    box(0, 0.504, -0.068, 0.593, 0.684, 0.052, walnut)
    box(0, 0.504, 0.126, 0.596, 0.678, 0.057, black if dark else "dec3a2")
    rect(0, 0.504, 0.159, 0.631, 0.727, walnut if dark else oak, 0.042, 0.049)
    lettering = chalk if dark else coffee
    sign("Rosetta", 0, 0.726, 0.165, 0.437, 0.093, lettering)
    for j, word in enumerate(["COFFEE", "BAKERY", "STREET FOOD"]):
        sign(word, 0, 0.564 - 0.115 * j, 0.165, 0.323 if j != 2 else 0.443, 0.044, lettering)
    for h in [0.627, 0.24]:
        box(0, h, 0.167, 0.35, 0.006, 0.005, lettering)
    move(start, x, y, z, a)
save("Rosetta_Boards")

# Two bistro sets, a folded parasol and clipped edging along the pavement.
for u, h, d in [(-2.283, 0.051, 1.051), (0.751, 0.01, 0.758)]:
    start = len(vertices)
    for k in [-1, 1]:
        for s in [-1, 1]:
            rod((k * 0.257, -0.076, s * 0.25), (k * 0.257, 0.706, -s * 0.261), 0.018, iron)
    for k in range(7):
        box(0, 0.738, (k - 3) * 0.094, 0.678, 0.04, 0.085, ["b6774d", "bd8355"][k % 2])
    for s in [-1, 1]:
        cup(0.018, 0.759, s * 0.152)
        x = s * 0.674
        for k in [-1, 1]:
            rod((x - 0.205, -0.072, k * 0.206), (x + 0.168, 0.432, k * 0.206), 0.02, iron)
            rod((x + 0.205, -0.072, k * 0.206), (x - 0.168, 0.432, k * 0.206), 0.02, iron)
            rod((x + s * 0.144, 0.417, k * 0.206), (x + s * 0.23, 0.817, k * 0.206), 0.022, iron)
        for k in range(4):
            box(x + (k - 1.5) * 0.11, 0.445, 0, 0.097, 0.04, 0.437, oak)
        for k in range(3):
            box(x + s * (0.194 + 0.012 * k), 0.632 + 0.078 * k, 0, 0.041, 0.067, 0.448, oak)
    move(start, u, h, d, -0.025 if u < 0 else 0.03)
turned(2.371, -0.082, 0.653, [(0, 0.228), (0.116, 0.279), (0.194, 0.255), (0.244, 0.047), (2.842, 0.033)], iron)
for i in range(12):
    a = 2 * pi * i / 12
    rod(
        (2.371 + 0.215 * cos(a), 1.42, 0.653 + 0.215 * sin(a)),
        (2.371 + 0.045 * cos(a), 2.72, 0.653 + 0.045 * sin(a)),
        0.067,
        ivory if i % 2 else "dac7ac",
    )
turned(2.371, 2.701, 0.653, [(0, 0.121), (0.078, 0.074), (0.112, 0.042)], ivory)
turned(2.371, 2.073, 0.653, [(0, 0.204), (0.073, 0.19)], walnut)
save("Rosetta_Terrace")
start = len(vertices)
box(0, 0.148, 0, 9.212, 0.455, 0.484, "374329")
for i in range(32):
    for j in [-1, 1]:
        x = -4.438 + i * 0.285
        oval(
            x,
            0.367 - 0.013 * x,
            0.124 * j,
            0.219,
            rng.uniform(0.135, 0.23),
            0.152,
            rng.choice(["4d602f", "41562c", "677a46", "365031"]),
            6,
        )
for i in range(110):
    x = rng.uniform(-4.5, 4.5)
    z = rng.uniform(-0.255, 0.255)
    y = rng.uniform(0.467, 0.64) - 0.013 * x
    add(
        [
            (x - 0.065, y - 0.184, z),
            (x, y - 0.144, z + 0.047),
            (x + 0.086, y, z - 0.024),
            (x + 0.054, y - 0.137, z + 0.02),
        ],
        [(0, 1, 2), (1, 3, 2)],
        rng.choice(["576e41", "697a40", "476337"]),
    )
move(start, 0.88, 0, 2.001, 0.0974)
box(-2.196, 0.659, 1.964, 0.831, 1.428, 0.333, "9f9e94")
for i in range(5):
    box(-2.196, 0.996 + i * 0.047, 2.159, 0.459, 0.021, 0.024, "777268")
box(-2.196, 1.386, 1.964, 0.86, 0.072, 0.36, "c2bfb0")
box(-2.196, 0.733, 2.14, 0.684, 1.071, 0.025, "b8b6a4")
for i in range(14):
    x, z = rng.uniform(-3.657, -2.739), rng.uniform(1.948, 2.476)
    oval(x, 0.782, z, 0.302, rng.uniform(0.399, 0.562), 0.24, rng.choice(["577736", "47642c", "657e35"]), 7)
for i in range(160):
    angle = rng.uniform(-pi, pi)
    x = -3.176 + 0.604 * cos(angle)
    z = 2.203 + 0.4 * sin(angle)
    y = rng.uniform(0.404, 1.245)
    dx, dz = 0.182 * cos(angle), 0.182 * sin(angle)
    add(
        [
            (x, y, z),
            (x + dx * 0.6 - dz * 0.39, y + 0.085, z + dz * 0.6 + dx * 0.39),
            (x + dx, y - 0.016, z + dz),
            (x + dx * 0.55 + dz * 0.41, y - 0.059, z + dz * 0.55 - dx * 0.41),
        ],
        [(0, 1, 2), (0, 2, 3)],
        rng.choice(["657335", "79914b", "618735", "507332", "3e5629"]),
    )
save("Rosetta_Garden")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Rosetta.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
