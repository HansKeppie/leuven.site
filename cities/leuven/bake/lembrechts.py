"""Brood en Banket Lembrechts, Eénmeilaan 24.

blender -b --factory-startup --python cities/leuven/bake/lembrechts.py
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
from display_bicycle import bicycle

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(24)
brick, flint, taupe, sandstone = "865344", "784e40", "a58d81", "cfb4a1"
slate, marble, black, iron = "363032", "615453", "171920", "40424a"
zinc, white, ivory, burgundy = "a8aaa4", "fffdf2", "e7e1d6", "652b35"
chrome, gold, oak, butter = "ccccc3", "b28246", "bf8447", "f6d495"
shadow = "4a4543"
left, right = -3.04, 2.98
door, home, depth = -1.243, 1.932, 2.47


def frame(x, y, z, w, h, d, c, t):
    for k in (-1, 1):
        box(x + k * (w - t) / 2, y, z, t, h, d, c)
        box(x, y + k * (h - t) / 2, z, w - 2 * t, t, d, c)


def segment(a, b, y, h, d, col):
    x, z = a
    u, v = b
    i = len(vertices)
    box(0, y, 0, hypot(x - u, z - v) + 0.002, h, d, col)
    move(i, (x + u) / 2, 0, (z + v) / 2, atan2(z - v, u - x))


# Long dark brick band under the upper course and shallow projecting eaves.
box(-0.03, 6.072, -0.026, 6.02, 6.004, 0.251, brick)
for u in (-2.728, 2.668):
    box(u, 1.55, -0.075, 0.612, 3.54, 0.249, brick)
box(-0.03, 7.618, -2.047, 6.015, 2.937, 3.87, brick)
save("Lembrechts_Brick")
box(-0.03, 9.156, -2.518, 6.083, 0.225, 5.115, slate)
box(-0.03, 9.074, 0.243, 6.066, 0.136, 0.756, iron)
box(-0.03, 9.162, 0.618, 6.064, 0.131, 0.068, black)
box(-0.03, 9.235, 0.583, 6.077, 0.026, 0.172, zinc)
for i in range(10):
    box(-2.734 + i * 0.60, 8.981, 0.296, 0.092, 0.057, 0.565, slate)
# A rectangular brick soldier course over each first-floor opening.
for u, w in ((-1.024, 2.402), (1.485, 1.031)):
    for i in range(round(w / 0.089)):
        width = w / round(w / 0.089)
        box(
            u - w / 2 + width * (i + 0.5),
            5.961,
            0.129,
            width - 0.004,
            0.253,
            0.057,
            (brick, flint, "75473c")[i % 3],
        )
for u in (-2.988, 2.902):
    rod((u, 3.335, 0.129), (u, 9.097, 0.129), 0.021, iron)
    for y in (3.596, 5.651, 8.194):
        box(u, y, 0.133, 0.067, 0.042, 0.063, zinc)
lights = (
    (-1.024, 5.104, 2.405, 1.388, 3, 0.421),
    (1.485, 5.104, 1.029, 1.388, 2, 0.373),
    (-1.264, 7.904, 1.928, 1.248, 2, 0),
    (1.013, 7.904, 1.929, 1.248, 2, 0),
)
for u, y, w, h, n, blind in lights:
    box(u, y, 0.129, w + 0.137, h + 0.097, 0.076, shadow)
    frame(u, y, 0.181, w + 0.029, h, 0.127, ivory, 0.072)
    box(u, y - h / 2 - 0.055, 0.166, w + 0.273, 0.088, 0.284, shadow)
    for i in range(1, n):
        box(u + w * (i / n - 0.5), y, 0.184, 0.073, h - 0.125, 0.106, white)
    if blind:
        top = y + h / 2
        box(u, top - blind / 2, 0.247, w, blind, 0.047, "e7e4dc")
        for i in range(1, int(blind / 0.048)):
            box(u, top - 0.048 * i, 0.274, w, 0.006, 0.003, "bdbbb8")
        box(u, top - blind, 0.267, w, 0.033, 0.044, zinc)
for u, y in ((-0.17, 7.05), (1.889, 4.286)):
    box(u, y, 0.117, 0.149, 0.124, 0.054, shadow)
    for i in range(3):
        box(u, y - 0.037 + i * 0.031, 0.157, 0.133, 0.009, 0.021, zinc)
save("Lembrechts_Frames")

for u, y, w, h, n, blind in lights:
    for i in range(n):
        x = u + w * ((i + 0.5) / n - 0.5)
        box(x, y, 0.173, w / n - 0.018, h - 0.113, 0.022, ("536475", "7a8388", "788699")[i])
        if i % 2 == 0:
            for j in range(3):
                box(x - 0.17 + j * 0.049, y, 0.186, 0.032, h - 0.162, 0.008, "929da0")
save("Lembrechts_Glass")

# Two steps up to the tiled landing. The shop entrance is on the left,
# opposite a narrow hall leading to a second, white-framed door.
for x in (-2.727, 2.667):
    box(x, 1.537, 0.092, 0.579, 3.411, 0.251, sandstone)
    box(x, 1.566, 0.219, 0.576, 0.009, 0.008, taupe)
    for i in range(130):
        xx = x + rng.uniform(-0.272, 0.272)
        yy = rng.uniform(0.077, 3.164)
        add(
            [(xx, yy, 0.221), (xx + 0.012, yy + 0.018, 0.221), (xx + 0.02, yy - 0.004, 0.221)],
            [(0, 1, 2)],
            rng.choice((taupe, ivory)),
        )
box(-0.03, 0.044, 0.309, 4.841, 0.304, 0.524, slate)
box(-0.03, 0.215, 0.156, 4.84, 0.216, 0.329, "2d292a")
for y, z in ((0.196, 0.571), (0.331, 0.323)):
    box(-0.03, y, z - 0.085, 4.857, 0.026, 0.184, "575052")
    box(-0.03, y - 0.021, z, 4.85, 0.019, 0.018, "211f1f")
box(-0.03, 0.042, -2.16, 4.992, 0.571, 4.512, marble)
for x in (-2.515, 2.503):
    box(x, 1.69, -2.086, 0.199, 3.106, 4.259, ivory)
box(-0.033, 3.106, -2.064, 4.991, 0.205, 4.368, ivory)
box(-0.03, 1.696, -4.169, 5.013, 2.773, 0.154, "aa8260")
for j in range(9):
    for k in range(10):
        box(
            -2.178 + 0.478 * k,
            0.331,
            -0.131 - 0.456 * j,
            0.476,
            0.007,
            0.453,
            ("dbd4c8", "d2cabf", "cec9b9")[(k + j) % 3],
        )
box(door, 0.342, -1.189, 0.941, 0.013, 0.569, iron)
box(1.386, 1.66, -1.473, 0.151, 2.774, 2.994, ivory)
box(home, 1.632, -depth - 0.067, 0.973, 2.748, 0.141, ivory)
frame(home, 1.501, -depth + 0.042, 0.926, 2.347, 0.133, "daecec", 0.063)
for y in (0.717, 1.277, 1.837, 2.397):
    box(home, y, -depth + 0.017, 0.798, 0.479, 0.054, "50585c")
    box(home, y + 0.251, -depth + 0.06, 0.813, 0.076, 0.087, white)
box(home - 0.307, 1.263, -depth + 0.097, 0.114, 0.037, 0.086, zinc)
box(2.351, 1.281, -0.283, 0.166, 0.367, 0.377, zinc)
box(2.304, 1.481, -0.284, 0.216, 0.055, 0.422, iron)
box(2.388, 1.798, -0.295, 0.073, 0.197, 0.129, iron)
for i in (-1, 1):
    box(2.347, 1.793 + i * 0.046, -0.296, 0.014, 0.042, 0.091, ivory)
save("Lembrechts_Steps")

# Three recessed lights on the bakery side of the entrance.
for x in (-1.995, -1.229, -0.402):
    box(x, 2.989, -0.363, 0.101, 0.038, 0.102, zinc)
for u in (-1.931, -1.242, -0.555):
    frame(u, 1.585, -0.654, 0.702, 2.502, 0.073, burgundy, 0.041)
    box(u, 0.395, -0.638, 0.703, 0.116, 0.061, "4e2424")
box(-2.266, 1.578, -0.317, 0.041, 2.49, 0.674, burgundy)
box(-2.278, 1.585, -0.307, 0.109, 2.356, 0.544, white)
box(-2.328, 1.597, 0.022, 0.069, 2.507, 0.099, burgundy)
box(-0.269, 1.597, -0.643, 0.069, 2.507, 0.099, burgundy)
box(-0.16, 2.877, -0.062, 4.431, 0.152, 0.162, burgundy)
box(1.327, 1.609, 0.094, 0.123, 2.681, 0.136, burgundy)
box(1.327, 0.304, 0.098, 0.144, 0.171, 0.151, iron)
box(-1.243, 2.133, -0.608, 0.149, 0.137, 0.011, ivory)
for i in (-1, 0, 1):
    box(-1.243, 2.13 + i * 0.026, -0.597, 0.088, 0.009, 0.011, slate)
box(-1.541, 1.52, -0.582, 0.021, 0.542, 0.059, chrome)
for j in range(4):
    x = -0.554
    y = 1.536 + j * 0.231
    rod((x, y, -0.618), (x, y, -0.605), 0.084, ivory, 18)
    rod((x, y, -0.604), (x, y, -0.601), 0.066, (gold, "91b2bb", slate, "be8e73")[j], 15)
    for k in (-1, 1):
        for i in range(3):
            box(x + k * 0.013, y + 0.021 * i - 0.027, -0.596, 0.013, 0.028, 0.009, white, -k * 0.938)
    box(x, y, -0.597, 0.007, 0.084, 0.012, white)
save("Lembrechts_Door")

# Bent stone plinth and curved display window.
arc = [(0.535 - 0.827 * cos(pi * i / 20), -0.613 + 0.688 * sin(pi * i / 20)) for i in range(21)]
for i, (a, b) in enumerate(pairwise(arc)):
    segment(a, b, 0.702, 0.76, 0.063, (marble, "685a59", "736664", "685d5e")[i % 4])
    segment(a, b, 1.107, 0.046, 0.071, burgundy)
    segment(a, b, 2.815, 0.053, 0.08, burgundy)
    segment(a, b, 0.356, 0.043, 0.082, iron)
# Veining follows the surface around the bend.
for i in range(13):
    last = None
    for j in range(24):
        t = (j + i * 0.27) * pi / 30
        p = (
            0.535 - 0.865 * cos(t),
            0.479 + i * 0.035 + 0.067 * sin(i + j * 0.51) + rng.random() * 0.031,
            -0.613 + 0.718 * sin(t),
        )
        if last:
            rod(last, p, 0.0037, "978680", 4)
        last = p
save("Lembrechts_Platform")
box(-1.241, 1.62, -0.682, 2.066, 2.392, 0.007, "8ba8ae")
for a, b in pairwise(arc):
    # One sheet around the bend, without a dark seam at each chord.
    add([(x, y, z) for x, z in (a, b) for y in (1.121, 2.813)], [(0, 2, 3, 1)], "8ea5ac")
save("Lembrechts_Screen")

# Charcoal canvas, burgundy leading edge and hinged supports.
box(-0.03, 3.546, 0.184, 5.272, 0.613, 0.177, "f3eee1")
box(-0.03, 3.222, 0.205, 5.297, 0.062, 0.243, zinc)
for x in (-1.768, -0.071, 1.614):
    rod((x, 3.814, 0.094), (x, 3.954, 0.511), 0.023, iron)
    box(x, 3.937, 0.514, 0.166, 0.133, 0.122, iron, -0.101)
for j in range(16):
    x = -2.622 + j * 0.324
    add(
        [(x, 3.208, 0.197), (x + 0.324, 3.208, 0.197), (x + 0.324, 2.411, 1.863), (x, 2.411, 1.863)],
        [(0, 1, 2, 3)],
        ("535361", "555666")[j % 2],
    )
for x in (-2.531, 2.471):
    rod((x, 3.202, 0.202), (x, 2.417, 1.864), 0.031, burgundy)
    for u, z, v, d in ((x, 0.249, x * 0.79, 0.956), (x * 0.79, 0.956, x, 1.869)):
        rod((u, 3.125 - 0.47 * (z - 0.25), z), (v, 3.125 - 0.47 * (d - 0.25), d), 0.021, zinc)
box(-0.03, 2.377, 1.865, 5.231, 0.099, 0.071, burgundy)
rod((-2.64, 2.419, 1.865), (2.58, 2.419, 1.865), 0.022, "925262", 10)


# Dark oval on the pale fascia.
def panel(z, rx, ry, col):
    edge = [(-0.031 + rx * cos(2 * pi * i / 64), 3.559 + ry * sin(2 * pi * i / 64), z) for i in range(64)]
    add(edge, [tuple(range(64))], col)


panel(0.314, 1.204, 0.38, "626365")
panel(0.321, 1.185, 0.367, "3f4043")
save("Lembrechts_Canvas")


# Draw the script from connected pen strokes. The width varies along
# the curve to give the L loop and the ascenders a finer upstroke.
def stroke(points):
    samples = []
    path = [points[0]] + points + [points[-1]]
    for a, b, c, d in zip(path, path[1:], path[2:], path[3:]):
        for i in range(5):
            t = i / 5
            v = tuple(
                y + 0.5 * t * (z - x + t * (2 * x - 5 * y + 4 * z - w + t * (3 * y - x - 3 * z + w)))
                for x, y, z, w in zip(a, b, c, d)
            )
            samples.append(v)
    samples.append(points[-1])
    strip = []
    for i, (u, v) in enumerate(samples):
        x0, y0 = samples[max(i - 1, 0)]
        x1, y1 = samples[min(i + 1, len(samples) - 1)]
        angle = atan2(y1 - y0, x1 - x0)
        thick = 0.007 + 0.011 * max(0, -sin(angle))
        for side in (-1, 1):
            strip.append(
                (
                    u / 4.28 - 0.957 + v * 0.144 + side * thick * sin(angle),
                    3.466 + v * 0.232 - side * thick * cos(angle),
                    0.349,
                )
            )
    add(strip, [(i, i + 2, i + 3, i + 1) for i in range(0, len(strip) - 2, 2)], white)


stroke(
    [
        (0.41, 0.44),
        (0.14, 0.66),
        (0.09, 0.893),
        (0.352, 1.144),
        (0.771, 1.193),
        (0.979, 1.037),
        (0.928, 0.811),
        (0.421, 0.483),
        (0.215, 0.054),
        (0.058, -0.121),
        (-0.088, -0.099),
        (0.058, 0.024),
        (0.484, 0.043),
        (0.796, -0.026),
        (1.173, 0.244),
    ]
)


def pen(x, pts):
    stroke([(x + u, v) for u, v in pts])


def lower_e(x):
    pen(
        x,
        [
            (0, 0.209),
            (0.314, 0.446),
            (0.466, 0.423),
            (0.379, 0.236),
            (0.164, 0.182),
            (0.172, 0.069),
            (0.309, -0.002),
            (0.564, 0.084),
            (0.73, 0.314),
        ],
    )


lower_e(1.047)
pen(
    1.686,
    [
        (0, 0.226),
        (0.301, 0.421),
        (0.262, 0.134),
        (0.173, 0.006),
        (0.529, 0.392),
        (0.639, 0.394),
        (0.579, 0.024),
        (0.889, 0.386),
        (1.021, 0.441),
        (0.947, 0.075),
        (1.064, 0.015),
        (1.277, 0.239),
    ],
)
pen(
    2.952,
    [
        (0, 0.206),
        (0.396, 0.609),
        (0.569, 1.134),
        (0.324, 1.067),
        (0.178, 0.597),
        (0.068, 0.095),
        (0.196, 0.004),
        (0.464, 0.104),
        (0.655, 0.381),
        (0.536, 0.462),
        (0.348, 0.326),
        (0.486, 0.167),
        (0.79, 0.302),
    ],
)
pen(
    3.66,
    [(0, 0.211), (0.183, 0.464), (0.13, 0.331), (0.426, 0.345), (0.356, 0.077), (0.413, 0.004), (0.691, 0.197)],
)
lower_e(4.31)
pen(
    4.994,
    [
        (0, 0.213),
        (0.431, 0.455),
        (0.53, 0.349),
        (0.347, 0.452),
        (0.134, 0.174),
        (0.219, 0.008),
        (0.471, 0.079),
        (0.771, 0.297),
    ],
)
pen(
    5.692,
    [
        (0, 0.218),
        (0.515, 0.786),
        (0.633, 1.112),
        (0.517, 1.184),
        (0.338, 0.851),
        (0.087, 0.012),
        (0.479, 0.387),
        (0.632, 0.399),
        (0.567, 0.055),
        (0.655, 0.009),
        (0.858, 0.198),
    ],
)
pen(
    6.492,
    [(0, 0.168), (0.693, 0.86), (0.529, 0.968), (0.194, 0.201), (0.251, 0.014), (0.456, 0.057), (0.734, 0.273)],
)
pen(6.451, [(0, 0.571), (0.727, 0.623)])
pen(
    7.142,
    [
        (0, 0.211),
        (0.417, 0.518),
        (0.454, 0.442),
        (0.577, 0.146),
        (0.373, -0.021),
        (0.094, -0.001),
        (0.596, 0.113),
        (0.853, 0.294),
    ],
)
sign("BROOD", -1.971, 3.552, 0.282, 1.152, 0.237, iron)
sign("BANKET", 1.897, 3.552, 0.282, 1.135, 0.237, iron)
sign("24", -2.833, 1.699, 0.235, 0.159, 0.128, black)
save("Lembrechts_Letters")

# Warm bakery interior and several distinct kinds of pastry.
s = len(vertices)
box(0.526, 0.784, -0.793, 1.452, 0.874, 1.048, "78482e")
for i in range(2):
    y = 1.233 + i * 0.323
    box(0.535, y, -0.697, 1.508, 0.06, 0.874, chrome)
    for j in range(3):
        box(0.026 + j * 0.511, y + 0.047, -0.667, 0.48, 0.034, 0.729, oak)
        box(0.026 + j * 0.511, y + 0.093, -0.31, 0.153, 0.083, 0.01, ivory)
for x in (-0.218, 1.241):
    for d in (-1.064, -0.323):
        box(x, 1.558, d, 0.031, 0.675, 0.029, iron)
box(0.535, 1.91, -0.671, 1.5, 0.034, 0.818, zinc)
move(s, 0, 0, -0.23)
box(-1.955, 0.765, -2.671, 0.754, 0.854, 2.316, "98643c")
box(-1.955, 1.211, -2.671, 0.842, 0.067, 2.418, oak)
for i in range(3):
    for j in range(4):
        box(-1.435 + 0.73 * i, 0.734 + 0.517 * j, -3.808, 1.08, 0.044, 0.548, oak)
for x in (-1.936, -0.916, 0.103, 0.788):
    box(x, 1.483, -3.867, 0.061, 2.222, 0.482, "744528")
for i in range(3):
    x = -1.783 + 1.23 * i
    rod((x, 2.477, -2.181), (x, 3.052, -2.181), 0.011, black)
    turned(x, 2.452, -2.181, [(0, 0.106), (0.097, 0.058), (0.158, 0.033)], iron, 9)
save("Lembrechts_Counter")

for j in range(2):
    for i in range(9):
        x = -0.153 + i * 0.172
        y = 1.309 + j * 0.323
        for k in range(3):
            z = -0.667 - k * 0.202
            if (i // 3 + j) % 2 == 0:
                turned(x, y, z, [(0, 0.067), (0.048, 0.078), (0.072, 0.067)], "be6b2b", 8)
                turned(x, y + 0.068, z, [(0, 0.069), (0.022, 0.056)], butter, 7)
                for q in (-0.03, 0.024):
                    oval(x + q, y + 0.097, z, 0.025, 0.02, 0.031, "bd2d33", 5)
            else:
                oval(x, y + 0.049, z, 0.078, 0.059, 0.089, "ce8041", 8)
                oval(x - 0.004, y + 0.086, z, 0.057, 0.024, 0.071, "652d21" if j else ivory, 7)
for j in range(4):
    for i in range(9):
        x = -1.785 + i * 0.282
        y = 0.867 + j * 0.517
        oval(x, y, -3.794, 0.141, 0.113, 0.174, ("af6131", "c27b3a", "dd9448")[(i + j) % 3], 7)
        for t in (-1, 1):
            box(x + 0.044 * t, y + 0.102, -3.762, 0.019, 0.016, 0.119, butter, 0.135)
for i in range(6):
    x = -2.166 + i * 0.084
    tip = (x + 0.059 + (i - 3) * 0.035, 1.812 + 0.085 * (i % 3), -2.134 + 0.054 * (i % 2))
    col = ("d98b42", "cea36c", "ca7933")[i % 3]
    rod((x, 1.265, -1.819), tip, 0.058, col, 8)
    oval(*tip, 0.058, 0.073, 0.058, col, 6)
save("Lembrechts_Pastries")

for i in range(3):
    oval(-1.783 + i * 1.23, 2.425, -2.181, 0.071, 0.074, 0.071, "ffdda3", 7)
for i in range(2):
    box(0.535, 1.516 + i * 0.376, -0.511, 1.461, 0.017, 0.024, "fff4a8")
for x in (-1.995, -1.229, -0.402):
    oval(x, 2.971, -0.363, 0.045, 0.011, 0.045, "ffe9c9", 7)
save("Lembrechts_Led")


# Retain the tree at the exact position in the street tile and surround
# its trunk with a shallow kerb and a mix of small ground-cover leaves.
x, z = -0.04, 2.82
box(x, -0.084, z, 1.305, 0.257, 1.174, "504136")
for k in (-1, 1):
    box(x + k * 0.661, -0.054, z, 0.103, 0.288, 1.265, "a5a198")
    box(x, -0.054, z + k * 0.587, 1.233, 0.288, 0.091, "aaa69d")
rod((x - 0.314, 0.028, z + 0.386), (x - 0.345, 1.032, z + 0.368), 0.047, "937757", 7)
for i in range(198):
    tx = x + rng.uniform(-0.592, 0.592)
    tz = z + rng.uniform(-0.536, 0.536)
    if hypot(tx - x, tz - z) < 0.194:
        continue
    for j in range(3):
        a = rng.uniform(-0.58, 0.58) + j * 2 * pi / 3
        r = rng.uniform(0.069, 0.145)
        h = rng.uniform(0.08, 0.227)
        u = tx + r * cos(a)
        v = tz - r * sin(a)
        w = 0.029
        add(
            [
                (tx, 0.037, tz),
                (u - w * sin(a), h * 0.672, v - w * cos(a)),
                (u + r * cos(a) * 0.5, h, v - r * sin(a) * 0.5),
                (u + w * sin(a), h * 0.638, v + w * cos(a)),
                (u, h * 0.756, v),
            ],
            [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)],
            rng.choice(("35402b", "486136", "50762a", "70933c", "4b6629")),
        )
save("Lembrechts_Planting")
s = len(vertices)
bicycle(0, -0.076, "bfc9be", False, 0)
box(-0.48, 0.67, 0, 0.49, 0.032, 0.17, iron)
rod((-0.529, 0.283, 0), (-0.676, 0.67, 0), 0.014, iron, 6)
box(-0.47, 0.529, 0.146, 0.414, 0.344, 0.175, "1c2732")
box(-0.47, 0.681, 0.149, 0.424, 0.075, 0.187, "313741")
for u in (-0.615, -0.326):
    box(u, 0.556, 0.239, 0.027, 0.155, 0.014, black)
move(s, -1.676, 0, 2.807, -0.347)
save("Lembrechts_Cycle")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Lembrechts.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
