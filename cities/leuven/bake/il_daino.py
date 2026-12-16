"""Il Daino, Waversebaan 74.

blender -b --factory-startup --python cities/leuven/bake/il_daino.py
"""

import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(254)
left, join, right = -5.986, -2.085, 5.958
upper, eave, ridge = 4.023, 6.108, 8.314
door, blade = 2.045, 3.126
cream, pale, white, old = "ead0ad", "e4e6e9", "f2f0ed", "c5c6c3"
umber, oak, walnut, light = "352423", "804e3e", "573632", "a1694e"
ash, lead, zinc, tin = "6c6866", "35373b", "888e94", "b8bdbc"
inky, sky, navy, gold = "212128", "485367", "1c375d", "c3904b"
clay, rose, brick, mortar = "aa5944", "9a5142", "804b40", "844432"
green, pine, red = "305345", "233b37", "9c3430"


def finish(kind):
    save("IlDaino_" + kind)


def face(pts, c):
    add(pts, [list(range(len(pts)))], c)


def wall(a, b, lo, hi, c, d=0, t=0.174):
    box((a + b) * 0.5, (lo + hi) * 0.5, d - t * 0.5, b - a, hi - lo, t, c)


def edge(a, b, lo, hi, c):
    face([(a[0], lo, a[1]), (b[0], lo, b[1]), (b[0], hi, b[1]), (a[0], hi, a[1])], c)


def frame(x, y, d, w, h, b, t, c):
    for k in (-1, 1):
        box(x + k * (w - b) * 0.5, y, d, b, h, t, c)
        box(x, y + k * (h - b) * 0.5, d, w - 2 * b, b, t, c)


def line(a, b, r, c, n=7):
    rod(a, b, r, c, n)


def arch(x, w, top, rise):
    return [(x + u * w * 0.5, top + rise * (1 - u * u)) for u in [(i - 6) / 6 for i in range(13)]]


def arch_strip(a, b, y, c, d=0.008):
    face([(a[0], a[1], d), (b[0], b[1], d), (b[0], b[1] + y, d), (a[0], a[1] + y, d)], c)


# Recess the panes into the painted brickwork, with shaped headers and
# edges deep enough to show on the two approaches.
low = [
    (-0.292, 1.112, 0.95, 2.426, 0.055),
    (door, 0.812, 0.126, 2.879, 0.052),
    (4.122, 1.952, 0.9, 2.875, 0.079),
]
high = [(-0.292, 0.902, 4.105, 5.353, 0.087), (4.122, 0.927, 4.105, 5.353, 0.087)]


def openings(rows, lo, hi, c):
    last = join
    for x, w, y, top, rise in rows:
        a, b = x - w * 0.5, x + w * 0.5
        wall(last, a, lo, hi, c)
        wall(a, b, lo, y, c)
        wall(a, b, top + rise + 0.038, hi, c)
        for q, p in pairwise(arch(x, w, top, rise)):
            face(
                [
                    (u, v, d)
                    for u, v, d in [
                        (q[0], q[1], 0),
                        (p[0], p[1], 0),
                        (p[0], top + rise + 0.043, 0),
                        (q[0], top + rise + 0.043, 0),
                    ]
                ],
                c,
            )
            face([(q[0], q[1], 0), (p[0], p[1], 0), (p[0], p[1], -0.18), (q[0], q[1], -0.18)], ash)
        last = b
    wall(last, right, lo, hi, c)


openings(low, -0.289, upper, pale)
a, b = left + 0.402, join - 0.433
wall(left, a, -0.26, 3.315, pale)
wall(b, join, -0.26, 3.315, pale)
wall(a, b, 2.238, 3.315, pale)
face([(left, 3.311, 0), (join, 3.311, 0), (join, 4.279, 0), (left, 3.371, 0)], pale)
edge((left, 0), (-5.856, -8.074), -0.349, 3.366, pale)
edge((right, -0.006), (6.134, -8.159), -0.348, upper, pale)
edge((-5.856, -8.074), (-1.991, -8.15), -0.349, 3.372, pale)
edge((-1.991, -8.15), (-2.234, -11.698), -0.429, 2.721, "dddddb")
edge((-2.234, -11.698), (3.242, -11.838), -0.429, 2.718, "e4dfd1")
openings(high, upper, eave, cream)
edge((right, -0.006), (6.134, -8.159), upper, eave, cream)
face([(right, eave, -0.006), (6.046, ridge, -4.071), (6.134, eave, -8.159)], cream)
finish("Lime")
edge((join, 0), (-1.991, -8.15), 4.208, eave, brick)
edge((6.134, -8.159), (5.826, -11.905), -0.412, 2.63, "b46e52")
edge((3.242, -11.838), (5.826, -11.905), -0.421, 2.627, "985240")
edge((-1.991, -8.15), (6.134, -8.159), 2.589, eave, "864f40")
face([(join, eave, 0), (-2.038, ridge, -4.071), (-1.991, eave, -8.15)], brick)
for x, col in [(-1.779, "674236"), (5.714, "ceb391")]:
    box(x, 8.127, -4.065, 0.436, 1.318, 0.516, col)
    box(x, 8.805, -4.065, 0.519, 0.071, 0.592, col)
finish("Brick")

# Painted kick course and the recessed collection hatch.
for a, b in [(join, 1.633), (2.453, right)]:
    wall(a, b, -0.217, 0.601, "dad9da", 0.017)
wall(left + 0.401, join - 0.432, -0.218, 2.238, "dcddde", -0.108)
frame(-3.937, 1.72, -0.015, 1.456, 0.989, 0.067, 0.088, walnut)
box(-3.937, 1.734, -0.079, 1.371, 0.934, 0.052, umber)
box(-3.937, 1.721, 0.039, 1.396, 0.052, 0.054, oak)
for x in (-4.265, -3.609):
    box(x, 1.487, -0.029, 0.643, 0.373, 0.069, oak)
    frame(x, 1.487, 0.006, 0.617, 0.348, 0.016, 0.034, light)
    for i in range(6):
        box(x - 0.242 + 0.098 * i, 1.487, 0.016, 0.006, 0.316, 0.003, walnut)
box(-3.937, 1.234, 0.058, 1.724, 0.042, 0.344, ash)
# Two tiny raised numbers and a framed menu below the light cable.
box(1.403, 1.818, 0.055, 0.251, 0.129, 0.066, lead)
box(1.403, 1.818, 0.094, 0.221, 0.103, 0.015, old)
sign("74", 1.403, 1.818, 0.111, 0.161, 0.078, inky)
box(0.981, 1.488, 0.067, 0.683, 0.419, 0.101, lead)
box(0.981, 1.488, 0.129, 0.632, 0.372, 0.03, pale)
for k in range(3):
    x = 0.783 + 0.197 * k
    box(x, 1.62, 0.147, 0.13, 0.017, 0.007, ash)
    for j in range(8):
        box(x, 1.572 - j * 0.029, 0.147, rng.uniform(0.119, 0.167), 0.005, 0.005, zinc)
box(0.981, 1.712, 0.136, 0.767, 0.078, 0.164, lead)
sign("M E N U", 0.981, 1.715, 0.221, 0.448, 0.05, pale)
finish("Hatch")

# Split lights in the two lower windows. The timber and glass follow
# the curve up to the brick reveals.
for x, w, y, top, rise in [low[0], low[2], *high]:
    up = y > 3
    c = old if up else walnut
    bar = top - (0.344 if x < 0 and not up else 0.566 if not up else 0.306)
    for u in (-1, 1):
        box(x + u * (w * 0.5 - 0.035), (top + y) * 0.5, -0.076, 0.071, top - y, 0.074, c)
    box(x, y + 0.046, -0.057, w, 0.086, 0.093, c)
    box(x, bar, -0.063, w, 0.083, 0.087, c)
    box(x, (bar + y) * 0.5, -0.048, 0.084, bar - y, 0.102, c)
    box(x, y - 0.04, 0.02, w + 0.233, 0.089, 0.222, old if up else zinc)
    for a, b in pairwise(arch(x, w, top, rise)):
        arch_strip(a, b, -0.051, c, -0.086)
        arch_strip(a, b, 0.183, white if not up else "dec59e")
        line((a[0], a[1], 0.011), (a[0], a[1] + 0.183, 0.011), 0.0035, old if not up else "b7997c", 4)
    if x < 0 and not up:
        for i in (-1, 0, 1):
            box(x + i * 0.255, (bar + top) * 0.5, -0.054, 0.031, top + 0.031 - bar, 0.053, walnut)
# Cream frames visible above the rear of the lean-to.
box(-2.018, 5.031, -6.563, 0.072, 1.214, 1.123, old)
box(-2.063, 5.021, -6.563, 0.034, 1.103, 0.973, sky)
box(-2.088, 5.021, -6.563, 0.039, 1.103, 0.067, old)
box(-5.939, 1.55, -6.292, 0.129, 1.844, 0.791, old)
box(-5.999, 1.55, -6.292, 0.038, 1.705, 0.684, sky)
box(-5.983, 0.637, -6.292, 0.187, 0.055, 0.891, zinc)
finish("Joinery")
for x, w, y, top, rise in high:
    face(
        [
            (x - w / 2, y, -0.101),
            (x + w / 2, y, -0.101),
            *[(u, v, -0.101) for u, v in reversed(arch(x, w, top, rise))],
        ],
        sky,
    )
box(-3.937, 1.959, -0.026, 1.329, 0.406, 0.036, inky)
finish("Glass")

# Timber entrance with a glazed top, a brass pull, a raised panel and
# two stone treads. The pale notice on the glass is too small to read.
x, w, y, top, rise = low[1]
for a, b in pairwise(arch(x, w, top, rise)):
    arch_strip(a, b, -0.053, walnut, -0.084)
    arch_strip(a, b, 0.193, white)
    line((a[0], a[1], 0.011), (a[0], a[1] + 0.193, 0.011), 0.0035, old, 4)
for u in (-1, 1):
    box(x + u * (w * 0.5 - 0.036), 1.498, -0.071, 0.073, 2.794, 0.095, walnut)
box(x, 2.25, -0.057, w, 0.101, 0.109, walnut)
box(x, 0.532, -0.059, w - 0.101, 0.711, 0.086, oak)
frame(x, 0.532, -0.014, w - 0.147, 0.647, 0.034, 0.033, walnut)
for i in range(8):
    box(x - 0.266 + 0.076 * i, 0.532, -0.013, 0.005, 0.574, 0.011, light)
box(x, 0.926, -0.064, w - 0.116, 0.095, 0.134, walnut)
box(x, 1.721, -0.055, 0.287, 0.178, 0.018, "b9ced2")
for j in range(3):
    box(x, 1.752 - j * 0.027, -0.039, 0.176 - j * 0.012, 0.008, 0.014, zinc)
line((x + 0.278, 1.016, 0.031), (x + 0.278, 1.254, 0.031), 0.013, gold)
for h in (1.042, 1.228):
    line((x + 0.278, h, -0.064), (x + 0.278, h, 0.031), 0.014, gold)
for i in range(13):
    a = pi * 0.5 + pi * i / 13
    b = pi * 0.5 + pi * (i + 1) / 13
    line(
        (x + 0.278 + 0.054 * cos(a), 1.14 + 0.078 * sin(a), 0.059),
        (x + 0.278 + 0.054 * cos(b), 1.14 + 0.078 * sin(b), 0.059),
        0.009,
        "d2b37a",
    )
box(x, 0.026, 0.057, 0.949, 0.127, 0.352, zinc)
box(x, 0.118, 0.007, 0.876, 0.068, 0.271, ash)
box(x, 0.024, 0.467, 0.715, 0.019, 0.421, lead)
finish("Entrance")

# Shallow dining room, with hints of warm light through the lower
# glazing. The street door and windows stay closed.
wall(join, right, -0.063, 3.464, "44312a", -2.423)
wall(join, right, -0.164, 0.049, "59413a", -0.013, 2.411)
wall(join, right, 3.174, 3.278, "45352f", -0.016, 2.42)
for a in (-1.023, 0.422, 1.451, 2.681, 3.071, 5.289):
    box(a, 1.556, -1.293, 0.068, 3.165, 2.337, "60463b")
for a in (-0.286, 3.686, 4.531):
    box(a, 1.222, -2.316, 0.707, 0.763, 0.079, umber)
    box(a, 1.222, -2.258, 0.622, 0.682, 0.049, "bb9863")
    box(a, 1.222, -2.222, 0.594, 0.646, 0.037, "803a2c")
    box(a, 0.838, -1.198, 0.822, 0.078, 0.871, "c8b49b")
    box(a, 0.707, -1.198, 0.755, 0.219, 0.766, "a0907b")
    for j in (-1, 1):
        turned(
            a + j * 0.186, 0.884, -1.03, [(0, 0.049), (0.118, 0.058), (0.159, 0.019), (0.251, 0.021)], pine, 7
        )
    line((a, 3.172, -1.246), (a, 2.149, -1.246), 0.012, inky)
    turned(a, 2.124, -1.246, [(0, 0.145), (0.067, 0.141), (0.128, 0.058)], "91522e", 9)
finish("Dining")
for a in (-0.286, 3.686, 4.531):
    oval(a, 2.11, -1.246, 0.094, 0.041, 0.087, "e8b47e", 7)
finish("Led")
for x, w, y, top, rise in low:
    face(
        [
            (x - w / 2, y, -0.131),
            (x + w / 2, y, -0.131),
            *[(u, v, -0.131) for u, v in reversed(arch(x, w, top, rise))],
        ],
        "62778c",
    )
finish("Screen")


# Slate windowsills, little yellow flowers and two clumps of taller
# pointed leaves behind the glass.
def planter(x, y, d, w, c):
    box(x, y + 0.056, d, w, 0.111, 0.191, c)
    box(x, y + 0.117, d, w + 0.036, 0.032, 0.222, c)
    box(x, y + 0.132, d, w - 0.012, 0.016, 0.194, umber)
    for i in range(18):
        a, b = x + rng.uniform(-w * 0.46, w * 0.46), d + rng.uniform(-0.094, 0.088)
        h = rng.uniform(0.064, 0.217)
        line((a, y + 0.107, b), (a + 0.036, y + h + 0.125, b), 0.007, "507039", 4)
        box(
            a,
            y + h + 0.061,
            b,
            0.106,
            0.019,
            0.063,
            rng.choice(["45673b", "8a9841", "567338"]),
            rng.uniform(-1, 1),
        )
        oval(a + 0.036, y + h + 0.127, b, 0.033, 0.019, 0.026, rng.choice(["dcb836", "a79636", "e1b654"]), 5)


planter(-0.495, 0.973, 0.142, 0.535, lead)
planter(4.397, 0.924, 0.155, 0.559, "8e8f91")
for x, y, h in [(-0.022, 1.008, 0.748), (3.534, 0.993, 0.969), (4.723, 0.995, 0.642)]:
    turned(x, y, -0.26, [(0, 0.085), (0.222, 0.102), (0.25, 0.135)], umber, 8)
    for i in range(20):
        u, d = rng.uniform(-0.199, 0.181), rng.uniform(-0.093, 0.101)
        t = y + rng.uniform(h * 0.524, h)
        face(
            [
                (x, y + 0.2, -0.26),
                (x + u - 0.026, t - 0.058, -0.26 + d),
                (x + u + 0.016, t, -0.26 + d),
                (x + u + 0.044, t - 0.121, -0.26 + d),
            ],
            rng.choice(["6a8135", "949a64", "54664b"]),
        )
finish("Garden")

# The blade reads along the road. Both narrow columns run down the
# white panel, beneath the horizontal navy name. The much smaller
# blade over the collection hatch points the same way.
for h in (3.121, 5.575):
    box(blade, h, 0.243, 0.063, 0.061, 0.517, lead)
    box(blade, h, 0.045, 0.153, 0.161, 0.091, zinc)
box(blade, 4.383, 0.866, 0.167, 2.574, 0.786, old)
box(blade, 5.911, 0.828, 0.203, 0.517, 1.482, old)
box(-4.291, 2.721, 0.426, 0.089, 0.784, 0.708, zinc)
box(-4.291, 2.721, 0.051, 0.041, 0.396, 0.145, ash)
for s in (-1, 1):
    k = len(vertices)
    box(0, 0.01, 0.084, 0.775, 2.538, 0.019, "eeeef1")
    box(0, 1.528, 0.106, 1.452, 0.49, 0.024, navy)
    frame(0, 1.528, 0.114, 1.421, 0.463, 0.018, 0.019, white)
    sign("IL DAINO", 0, 1.521, 0.129, 1.281, 0.319, white)
    for x, word in [(-0.146, "RISTORANTE"), (0.153, "PIZZERIA")]:
        for i, letter in enumerate(word):
            t = 1.137 - (10 - len(word)) * 0.101 - 0.218 * i
            sign(letter, x, t, 0.107, 0.041 if letter == "I" else 0.168, 0.178, navy)
    # A small hand-drawn ochre emblem at the foot of the blade.
    for u in (-1, 1):
        for j in range(3):
            line(
                (u * (0.04 + 0.04 * j), -1.144 + 0.034 * j, 0.111),
                (u * (0.092 + 0.048 * j), -1.029 + 0.034 * j, 0.111),
                0.011,
                oak,
                4,
            )
        line((u * 0.037, -1.152, 0.104), (u * 0.209, -1.018, 0.104), 0.016, oak, 4)
    oval(0, -1.097, 0.11, 0.054, 0.099, 0.009, light, 6)
    move(k, blade, 4.383, 0.866, s * pi / 2)
    k = len(vertices)
    box(0, 0, 0.056, 0.693, 0.766, 0.021, white)
    for i, (text, w, h, col) in enumerate(
        [
            ("PIZZA op", 0.499, 0.103, red),
            ("HOUTVUUR", 0.587, 0.092, red),
            ("Ook om mee", 0.543, 0.062, green),
            ("te nemen", 0.441, 0.067, green),
        ]
    ):
        sign(text, 0, 0.276 - i * 0.134, 0.079, w, h, col)
    box(0, -0.269, 0.079, 0.651, 0.149, 0.011, red)
    for u in range(9):
        box(-0.252 + u * 0.062, -0.264, 0.088, 0.035, 0.071, 0.012, white)
    move(k, -4.291, 2.721, 0.426, s * pi / 2)
finish("Signs")

# The chimney and raised Duvel sign sit in the blind gable above
# Blokkenstraat. Use the same angle as the brickwork on this side.
for dx, dy, z, c in [
    (-0.011, 0, 0.015, white),
    (0.038, 0, 0.026, white),
    (0, -0.027, 0.034, white),
    (0, 0.021, 0.043, white),
    (0, 0, 0.056, "382831"),
]:
    sign("Duvel", dx, 7.636 + dy, z, 1.614, 0.485, c)
box(0, 7.639, -0.034, 1.589, 0.12, 0.086, ash)
move(0, 6.072, 0, -4.024, pi / 2 - 0.02159)
box(5.996, 3.376, -0.798, 0.046, 0.128, 0.799, lead)
sign("BLOKKENSTRAAT", 6.024, 3.373, -0.793, 0.713, 0.081, white, pi / 2)
box(6.068, 0.514, -0.918, 0.03, 1.274, 0.027, ash)
box(6.076, 1.177, -0.912, 0.038, 0.194, 0.373, old)
sign("BLOKKEN", 6.101, 1.212, -0.914, 0.294, 0.041, inky, pi / 2)
sign("STRAAT", 6.101, 1.138, -0.914, 0.198, 0.033, inky, pi / 2)
finish("Gable")

# Service wire and row of small spot lamps high over the transoms.
for a, b in pairwise([(-4.311, 2.934), (-3.594, 2.934), (-3.568, 3.867), (4.781, 3.867)]):
    line((a[0], a[1], 0.039), (b[0], b[1], 0.039), 0.021, zinc)
for x in (-2.593, -1.399, -0.176, 1.047, 2.221, 3.041, 3.829, 4.792):
    box(x, 3.88, 0.071, 0.098, 0.105, 0.114, lead)
    line((x, 3.861, 0.085), (x, 3.777, 0.204), 0.022, ash)
    box(x, 3.773, 0.221, 0.103, 0.056, 0.11, lead)
    box(x, 3.752, 0.224, 0.098, 0.034, 0.103, old)
for a, b in pairwise(
    [
        (1.412, 5.748),
        (1.566, 5.593),
        (1.941, 5.593),
        (1.999, 5.664),
        (1.999, 5.931),
        (2.05, 5.968),
        (5.934, 5.968),
    ]
):
    line((a[0], a[1], 0.067), (b[0], b[1], 0.067), 0.022, lead)
box(1.751, 5.768, 0.081, 0.217, 0.202, 0.182, zinc)
box(1.748, 5.778, 0.187, 0.178, 0.153, 0.04, pale)
line((2.773, 2.388, 0.031), (2.773, 2.388, 0.249), 0.054, lead)
line((2.773, 2.39, 0.214), (2.773, 2.39, 0.336), 0.071, zinc)
box(0.481, 2.306, 0.067, 0.022, 2.985, 0.033, zinc)
for h in (0.828, 1.459, 1.727):
    box(0.481, h, 0.077, 0.081, 0.116, 0.094, ash)
for x, z, col in [(-5.964, -0.223, zinc), (5.908, 0.055, ash), (6.143, -8.075, zinc)]:
    line((x, -0.27, z), (x, 6.12 if x > 0 else 3.317, z), 0.045, col)
    for h in (0.41, 2.133, 3.064):
        box(x, h, z, 0.112, 0.037, 0.113, ash)
line((5.938, 5.888, 0), (6.161, 5.888, -8.191), 0.047, ash)
finish("Lighting")

# Pitched roof with individual rolls, thin courses and capped ridge.
# The shallow roof over the hatch slopes towards the gravel drive.
for d in (0.26, -8.337):
    peak = -4.069
    a, b = join - 0.058, right + 0.174
    face([(a, eave, d), (b, eave, d), (b, ridge, peak), (a, ridge, peak)], "99513a")
    for j in range(18):
        t = j / 18
        y, z = eave + t * (ridge - eave), d + t * (peak - d)
        line((a, y, z), (b, y, z), 0.017, "733726", 5)
    for i in range(41):
        x = a + 0.087 + 0.196 * i
        line((x, eave, d), (x, ridge, peak), 0.036, rng.choice(["ae6247", "9c543a", "874332", "aa5f45"]), 6)
for i in range(20):
    x = join - 0.06 + i * 0.416
    line((x, ridge + 0.013, -4.07), (x + 0.407, ridge + 0.013, -4.07), 0.077, clay)
for d in (0.278, -8.34):
    line((join - 0.113, 6.041, d), (right + 0.174, 6.041, d), 0.079, lead)
    line((join - 0.113, 6.084, d + 0.044), (right + 0.174, 6.084, d + 0.044), 0.037, zinc)
for i in range(18):
    x = join + 0.107 + 0.452 * i
    line((x, 6.087, -0.048), (x, 5.972, 0.277), 0.019, lead)
face(
    [(left - 0.055, 3.368, 0.031), (join, 4.304, 0.031), (-1.991, 4.304, -8.199), (-5.939, 3.368, -8.199)], clay
)
face([(-5.865, 3.364, -8.076), (-1.991, 4.306, -8.15), (-1.991, 3.36, -8.15)], pale)
for i in range(42):
    z = 0.025 - i * 0.199
    line((left - 0.051 - z * 0.014, 3.357, z), (join - z * 0.012, 4.302, z), 0.035, "ac6145", 6)
line((left - 0.055, 3.331, 0.076), (-5.957, 3.331, -8.209), 0.078, zinc)
finish("Tile")

# The rear is visible from Blokkenstraat, including the diagonal
# panels on the upper floor and the metal flue above the short wall.
for i in range(13):
    y = 2.835 + i * 0.245
    for j in range(16):
        x = -1.708 + j * 0.493 + (i % 2) * 0.247
        if x > 5.895 or (3.07 < x < 4.388 and 3.563 < y < 5.266):
            continue
        box(
            x,
            y,
            -8.162,
            0.333,
            0.333,
            0.059,
            rng.choice(["975644", "994b36", "783d32", "864331", "9d5a48"]),
            pi * 0.25,
        )
box(3.715, 4.403, -8.206, 1.402, 1.603, 0.176, walnut)
box(3.715, 4.403, -8.314, 1.294, 1.461, 0.053, sky)
box(3.715, 4.403, -8.349, 0.078, 1.514, 0.024, umber)
box(1.79, 2.724, -10.042, 8.166, 0.149, 3.931, "675858")
for u, v in pairwise(
    [(2.538, 2.765), (2.538, 5.984), (2.564, 6.156), (2.656, 6.281), (2.8, 6.319), (3.277, 6.319)]
):
    line((u[0], u[1], -8.652), (v[0], v[1], -8.652), 0.162, tin, 10)
for j in range(10):
    turned(2.538, 2.966 + j * 0.302, -8.652, [(0, 0.176), (0.041, 0.176)], zinc, 9)
line((2.538, 2.956, -8.652), (4.404, 2.956, -8.652), 0.146, zinc, 9)
box(2.538, 2.89, -8.652, 0.624, 0.439, 0.602, ash)
# Short wall with a tiled cap beside the garden.
wall(5.594, 5.822, -0.406, 1.804, mortar, -11.879, 3.147)
for k in range(21):
    box(5.734, 1.794, -11.973 - k * 0.147, 0.276, 0.061, 0.141, ash)
for u, h, w in [(0.889, 0.931, 1.369), (-1.125, 0.908, 1.261)]:
    box(u, h, -11.846, w, 2.236, 0.127, walnut)
    box(u, h, -11.933, w - 0.126, 2.092, 0.071, sky)
    box(u, h, -11.984, 0.057, 2.114, 0.033, umber)
finish("Rear")


# Two woven chairs and a light pedestal table on the street.
def chair(x, d, a):
    k = len(vertices)
    for t in (-1, 1):
        for j in (-1, 1):
            line((t * 0.249, 0.006, j * 0.233), (t * 0.197, 0.454, j * 0.183), 0.022, lead)
        line((t * 0.227, 0.438, 0.194), (t * 0.227, 0.648, 0.194), 0.016, lead)
        line((t * 0.227, 0.648, 0.22), (t * 0.227, 0.648, -0.238), 0.021, ash)
        line((t * 0.227, 0.449, -0.192), (t * 0.227, 0.871, -0.277), 0.022, lead)
    box(0, 0.444, 0, 0.466, 0.059, 0.464, "433f41")
    for j in range(10):
        box(0, 0.478 + j * 0.039, -0.2 - j * 0.008, 0.43, 0.031, 0.023, lead)
    for j in range(13):
        line((-0.203 + j * 0.034, 0.482, -0.199), (-0.203 + j * 0.034, 0.835, -0.272), 0.008, "59565a", 4)
    move(k, x, 0, d, a)


def table(x, d, y):
    box(x, y + 0.761, d, 0.748, 0.048, 0.686, "bab6ae")
    box(x, y + 0.741, d, 0.736, 0.012, 0.697, ash)
    line((x, y + 0.034, d), (x, y + 0.739, d), 0.041, lead)
    for s in (-1, 1):
        line((x - 0.278, y + 0.031, d + s * 0.269), (x + 0.278, y + 0.031, d - s * 0.269), 0.027, lead)


table(4.451, 0.838, -0.012)
chair(3.763, 0.866, 1.093)
chair(5.139, 0.839, -1.028)
finish("Table")

# Palm windbreaks have different colours on their two faces.
for x in (-5.891, 5.823):
    for d in (0.26, 2.063):
        box(x, 0.628, d, 0.108, 1.356, 0.095, green)
        box(x, 0.044, d, 0.27, 0.112, 0.154, pine)
    box(x, 0.399, 1.156, 0.067, 0.613, 1.717, pine)
    box(x, 0.725, 1.155, 0.083, 0.061, 1.741, green)
    for k in (-1, 1):
        sign("PALM", x + k * 0.049, 0.413, 1.143, 0.581, 0.155, "ed554d" if x * k > 0 else white, k * pi / 2)
        sign("BELGIAN BEER", x + k * 0.049, 0.29, 1.143, 0.333, 0.037, tin, k * pi / 2)
# Slim post box facing the road.
box(-5.574, 0.746, 1.385, 0.379, 0.337, 0.148, white)
box(-5.574, 0.824, 1.469, 0.272, 0.024, 0.022, lead)
for x in (-5.741, -5.398):
    box(x, 0.397, 1.395, 0.031, 0.841, 0.028, zinc)
# The speed sign sits just outside the south windbreak.
line((-5.982, 0.002, 2.266), (-5.982, 2.268, 2.266), 0.026, zinc)
for x, r, col in [(-5.982, 0.307, red), (-5.968, 0.252, white)]:
    line((x, 2.223, 2.266), (x + 0.023, 2.223, 2.266), r, col, 24)
sign("50", -5.941, 2.205, 2.266, 0.326, 0.22, lead, pi / 2)
line((-5.993, 2.223, 2.266), (-6.011, 2.223, 2.266), 0.309, ash, 24)
finish("Screens")


# Behind the restaurant the brick wall gives way to timber screens,
# clipped hedges and folded umbrellas. The exact seating is illustrative.
def terrace_height(x, d):
    return 0.016 * d - 0.004 * x + 0.004


def fence(a, b, n):
    for i in range(n + 1):
        x = a[0] + (b[0] - a[0]) * i / n
        d = a[1] + (b[1] - a[1]) * i / n
        box(x, 0.567, d, 0.104, 1.959, 0.113, umber)
        if i == n:
            continue
        u = a[0] + (b[0] - a[0]) * (i + 1) / n
        z = a[1] + (b[1] - a[1]) * (i + 1) / n
        for j in range(13):
            box(
                (x + u) * 0.5,
                -0.233 + j * 0.139,
                (d + z) * 0.5,
                abs(x - u) + 0.049,
                0.119,
                abs(d - z) + 0.048,
                rng.choice(["785142", "5a3d35", "714838", "674641"]),
            )


fence((-5.73, -8.074), (-5.73, -17.937), 7)
fence((5.673, -14.989), (5.673, -17.937), 2)
fence((-5.73, -17.937), (5.673, -17.937), 8)
for x, z in [(3.823, -14.842), (-2.486, -14.01)]:
    y = terrace_height(x, z)
    line((x, y, z), (x, 3.073, z), 0.046, lead)
    for i in range(10):
        a, b = i * pi * 0.2, (i + 1) * pi * 0.2
        face(
            [
                (x + 0.097 * cos(a), 3.051, z + 0.097 * sin(a)),
                (x + 0.097 * cos(b), 3.051, z + 0.097 * sin(b)),
                (x + 0.41 * cos(b), 1.232, z + 0.41 * sin(b)),
                (x + 0.59 * cos((a + b) * 0.5), 1.018, z + 0.59 * sin((a + b) * 0.5)),
                (x + 0.41 * cos(a), 1.232, z + 0.41 * sin(a)),
            ],
            rng.choice(["ac9986", "a38b73", "b19880"]),
        )
        line(
            (x + 0.096 * cos(a), 3.047, z + 0.096 * sin(a)),
            (x + 0.401 * cos(a), 1.231, z + 0.401 * sin(a)),
            0.009,
            ash,
            4,
        )
    turned(x, 3.034, z, [(0, 0.103), (0.067, 0.097)], lead, 8)
    table(x, z, y)
for x in (-4.213, 0.952):
    for z in (-12.799, -15.483):
        y = terrace_height(x, z)
        table(x, z, y)
        for t in (-1, 1):
            box(x + t * 0.657, y + 0.354, z, 0.446, 0.09, 0.414, oak)
            box(x + t * 0.847, y + 0.622, z, 0.054, 0.471, 0.414, oak)
            for s in (-1, 1):
                line((x + t * 0.59, y, z + s * 0.205), (x + t * 0.59, y + 0.34, z + s * 0.19), 0.023, umber)
for x, z in [(5.245, -18.485), (5.987, -16.441), (3.998, -18.248), (-4.591, -18.266)]:
    turned(x, -0.354, z, [(0, 0.179), (0.333, 0.244), (0.365, 0.227)], "964e38", 8)
finish("Terrace")


def hedge(x, d, h, r):
    # A few mixed clumps support the individual leaves. Use a single
    # folded face per leaf to keep the hedge light in the street model.
    for j in range(4):
        u = x + r * rng.uniform(-0.42, 0.42)
        z = d + r * rng.uniform(-0.34, 0.34)
        y = (0.11 + j * 0.199) * h
        size = r * rng.uniform(0.644, 1.036)
        oval(u, y, z, size, h * 0.37, size * 0.67, rng.choice(["4c582b", "617239", "53522e", "405333"]), 6)
    for j in range(67):
        a = rng.uniform(-pi, pi)
        t = rng.uniform(0.092, 0.942)
        col = rng.choice(["627238", "829345", "758252", "889752", "35442b", "815848"])
        u = x + r * 0.936 * cos(a)
        y = t * h
        z = d + r * 0.724 * sin(a)
        w = rng.uniform(0.049, 0.116)
        face(
            [
                (u - w * cos(a), y + 0.036, z + w * sin(a)),
                (u, y + 0.081, z),
                (u + w * cos(a), y - 0.013, z - w * sin(a)),
                (u, y - 0.027, z),
            ],
            col,
        )


for x, z in [(5.245, -18.485), (5.987, -16.441), (3.998, -18.248), (-4.591, -18.266)]:
    hedge(x, z, rng.uniform(0.644, 1.037), 0.281)
for i in range(11):
    hedge(-2.739 + 0.537 * i, -18.061, rng.uniform(0.943, 1.403), 0.404)
for i in range(7):
    hedge(5.842, -14.796 - i * 0.52, rng.uniform(1.088, 1.406), 0.353)
finish("Privet")


# The gravel strip runs between the hedge and the single-storey wing.
def grade(x, d):
    return 0.016 + 0.0161 * d - 0.00487 * max(x, 0) - 0.0009 * min(x, 0)


def patch(a, b, u, v, c, h=0):
    face([(x, grade(x, z) + h, z) for x, z in [(a, u), (b, u), (b, v), (a, v)]], c)


patch(-9.961, -5.875, -18.814, 2.569, "938c83")
patch(-5.875, 0.641, -18.014, -8.172, "988f78")
patch(0.641, 5.646, -18.014, -11.824, "988f78")
finish("FineGravel")
for a, b in [(left, 0), (0, right)]:
    patch(a, b, -0.023, 2.675, "7f7970")
for j in range(10):
    for i in range(40):
        a = left + 0.007 + i * 0.298
        patch(
            a,
            a + 0.291,
            0.013 + j * 0.265,
            0.272 + j * 0.265,
            rng.choice(["a09286", "8a7b71", "978a7f", "a99b89", "847d72"] if j > 3 else ["bdb4a6", "b2aa9a"]),
            0.005,
        )
for i in range(73):
    x = rng.uniform(-5.839, -2.974)
    d = rng.uniform(1.717, 2.651)
    box(
        x,
        grade(x, d) + 0.019,
        d,
        0.034,
        0.023,
        0.091,
        rng.choice(["837d44", "71723c", "58613a"]),
        rng.uniform(-1, 1),
    )
finish("Footway")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/IlDaino.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
