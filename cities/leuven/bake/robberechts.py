"""Nobelberg 51, Holsbeek at 14:36 on 4 August 2021.

blender -b --factory-startup --python cities/leuven/bake/robberechts.py
"""

import sys
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(244)
left, right = -4.444, 7.444
shop = -0.972
door = 4.136
brick, rose, dark = "b57f6e", "c58b73", "945f52"
stone, ash, pale = "bab8b4", "8c8987", "e8e4de"
white, ivory, lead, zinc = "fffcf6", "f6efdb", "585863", "a5a7b2"
ink, coal, iron = "191719", "282630", "383538"
blue, green, red = "4b5c69", "357257", "bf4143"
cream = "f1d79c"
rear = (2.791, -16.954)
pitch = atan2(0.016 - rear[1], rear[0] - right)
span = hypot(rear[0] - right, rear[1] - 0.016)


def finish(name):
    save("Robberechts_" + name)


def quad(pts, col):
    add(pts, [(0, 1, 2, 3)], col)


def bay(a, b, base, top, front, col, t=0.212):
    box((a + b) / 2, (base + top) / 2, front - t / 2, b - a, top - base, t, col)


def frame(x, y, z, w, h, d, r, col):
    for k in (-1, 1):
        box(x + k * (w - r) / 2, y, z, r, h, d, col)
        box(x, y + k * (h - r) / 2, z, w - 2 * r, r, d, col)


def section(a, b, lo, hi, col, t=0.172):
    i = len(vertices)
    bay(0, hypot(b[0] - a[0], b[1] - a[1]), lo, hi, 0, col, t)
    move(i, a[0], 0, a[1], atan2(a[1] - b[1], b[0] - a[0]))


def side(i):
    move(i, right, 0, 0.016, pitch)


# The GRB outline narrows by four metres behind the shop. The old
# tile puts the western party wall on a slightly different angle.
def west(z):
    return -4.458 + z * 0.0394


def east(z):
    return right + (z - 0.016) * 0.27419


for a, b in [(left, -3.289), (1.345, 2.704), (5.568, right)]:
    bay(a, b, 0.44, 2.943, 0.015, brick)
bay(-3.289, 1.345, 2.598, 2.944, 0.015, brick)
bay(left, right, 2.944, 3.966, 0.016, rose)
bay(-3.762, 6.812, 2.934, 3.932, 0.131, brick)
for a, b in [
    (left, -3.209),
    (-2.346, -2.018),
    (-0.535, -0.172),
    (0.668, 2.104),
    (2.928, 3.306),
    (4.709, 5.067),
    (5.884, right),
]:
    bay(a, b, 3.966, 5.464, 0.018, brick)
bay(left, right, 5.464, 6.151, 0.019, rose)
# Rounded brick piers and the continuous roll under the projecting storey.
rod((-3.756, 2.942, 0.07), (6.809, 2.942, 0.07), 0.112, brick, 14)
for x in [-2.18, -0.354, 3.12, 4.891]:
    rod((x, 3.984, -0.018), (x, 5.457, -0.018), 0.183, brick, 16)
for a, b in [(-3.208, 0.669), (2.104, 5.884)]:
    rod((a, 5.459, 0.004), (b, 5.459, 0.004), 0.096, brick)
section((-5.124, -16.203), (left, 0.007), -2.321, 4.619, dark, 0.228)
section((west(-9.075), -9.075), (left, 0.008), 4.617, 6.113, dark, 0.228)
section(rear, (-5.124, -16.203), -2.332, 3.06, brick)
section((east(-8.746), -8.746), (west(-8.746), -8.746), 2.924, 6.04, brick)
bay(-4.561, left + 0.019, -0.323, 6.029, 0.028, dark)
bay(7.205, right, -0.146, 6.015, 0.026, brick, 0.093)
finish("Brick")

for a, b in [(left, -3.289), (1.345, 2.704), (5.568, right)]:
    bay(a, b, -0.254, 0.44, 0.032, stone)
box(1.528, 3.976, 0.061, 10.678, 0.092, 0.327, pale)
for x in [-2.182, -0.354, 3.12, 4.891]:
    box(x, 5.429, 0.04, 0.344, 0.098, 0.247, stone)
for x in [-3.713, -2.193, -0.352, 0.709, 2.063, 3.12, 4.871, 6.269]:
    box(x, 3.981, 0.226, 0.007, 0.084, 0.013, ash)
box(door, 2.839, -0.051, 2.931, 0.134, 0.225, stone)
box(shop, -0.038, -0.039, 4.64, 0.134, 0.382, lead)
box(door, -0.067, -0.061, 2.877, 0.166, 0.491, lead)
finish("FineStone")

# Soft vertical folds behind the six white windows. The centre
# window of each triplet has its own pair of frames.
sashes = [(-3.21, -2.344), (-2.024, -0.531), (-0.178, 0.674), (2.097, 2.934), (3.299, 4.716), (5.06, 5.89)]
for a, b in sashes:
    x = (a + b) / 2
    n = 2 if b - a > 1 else 1
    w = (b - a) / n
    for j in range(n):
        xx = a + w * (j + 0.5)
        frame(xx, 4.68, -0.08, w, 1.366, 0.102, 0.069, white)
        box(xx, 4.689, -0.109, w - 0.062, 1.246, 0.038, "496576")
    box(x, 5.274, -0.014, b - a, 0.145, 0.11, pale)
    for k in range(3):
        box(x, 5.212 + k * 0.044, 0.043, b - a - 0.021, 0.011, 0.014, stone)
    n = round((b - a) / 0.065)
    for i in range(n):
        box(
            a + (b - a) * (i + 0.5) / n,
            4.613,
            -0.082,
            (b - a) / n + 0.001,
            1.161,
            0.019,
            rng.choice(["9da1a1", "879297", "a5aaad", stone]),
        )
finish("Sashes")
for a, b in sashes:
    quad([(a, 4.026, -0.058), (b, 4.026, -0.058), (b, 5.361, -0.058), (a, 5.361, -0.058)], "527187")
finish("Screen")

# Keep each corrugation shallow and broad. Narrow high-contrast strips
# produced ripple patterns across the shutter on the Mini setting.
box(shop, 1.279, -0.167, 4.654, 2.613, 0.066, "b6bbbd")
for i in range(40):
    y = 0.056 + 0.063 * i
    for lo, hi, d, z, c in [(-0.011, 0.004, -0.134, -0.131, "aeb3b7"), (0.004, 0.027, -0.131, -0.134, "babec1")]:
        quad(
            [
                (shop - 2.27, y + lo, d),
                (shop + 2.27, y + lo, d),
                (shop + 2.27, y + hi, z),
                (shop - 2.27, y + hi, z),
            ],
            c,
        )
for k in [-1, 1]:
    box(shop + k * 2.293, 1.277, -0.102, 0.062, 2.639, 0.113, zinc)
    box(shop + k * 2.241, 1.245, -0.119, 0.043, 2.564, 0.035, lead)
    box(shop + k * 2.484, 2.732, 0.221, 0.038, 0.236, 0.413, iron)
    rod((shop + k * 2.441, 2.56, 0.092), (shop + k * 2.441, 2.726, 0.425), 0.014, zinc)
box(shop, 0.054, -0.082, 0.275, 0.025, 0.048, lead)
box(shop, 2.749, 0.238, 5.208, 0.231, 0.431, lead)
box(shop, 2.639, 0.361, 5.239, 0.053, 0.349, pale)
for i in range(50):
    box(shop + (i - 24.5) * 0.1, 2.745, 0.456, 0.1, 0.132, 0.029, green if i % 2 else "c98177")
box(shop, 2.688, 0.493, 5.171, 0.051, 0.056, zinc)
finish("Shutter")

# The folded luminous box reads ROBBERECHTS. Draw the heavy capitals
# with broad square stems and small counters as on the 2021 sign.
box(shop, 3.203, 0.292, 5.242, 0.718, 0.438, iron)
box(shop, 3.203, 0.516, 5.211, 0.669, 0.024, "e3e5e9")
box(shop - 0.468, 3.203, 0.53, 0.009, 0.651, 0.006, zinc)
for x in [shop - 2.579, shop + 2.579]:
    for y in [2.905, 3.503]:
        box(x, y, 0.533, 0.021, 0.022, 0.013, lead)
finish("Box")


def word(mark, x):
    def bar(a, b, h, k):
        bay(x + 0.389 * a, x + 0.389 * b, 3.059 + 0.293 * h, 3.059 + 0.293 * k, 0.551, lead, 0.019)

    def loop(cx, cy, w, h, beg, end, inner=0.49):
        def at(a, f):
            return (x + 0.389 * (cx + w * f * cos(a)), 3.059 + 0.293 * (cy + h * f * sin(a)), 0.551)

        for i in range(19):
            a = beg + (end - beg) * i / 19
            b = beg + (end - beg) * (i + 1) / 19
            quad([at(a, inner), at(a, 1), at(b, 1), at(b, inner)], lead)

    if mark in "RB":
        bar(0, 0.27, 0, 1)
        for y in [0.706] if mark == "R" else [0.704, 0.31]:
            loop(0.536, y, 0.396, 0.285, -pi / 2, pi / 2, 0.345)
            for k in (-1, 1):
                bar(0.27, 0.536, y + 0.191 * k - 0.094, y + 0.191 * k + 0.094)
        if mark == "R":
            quad(
                [
                    (x + 0.15, 3.193, 0.551),
                    (x + 0.239, 3.193, 0.551),
                    (x + 0.371, 3.059, 0.551),
                    (x + 0.249, 3.059, 0.551),
                ],
                lead,
            )
    elif mark == "O":
        loop(0.487, 0.5, 0.477, 0.499, 0, 2 * pi, 0.493)
    elif mark == "E":
        bar(0, 0.258, 0, 1)
        for y in [0, 0.404, 0.806]:
            bar(0.258, 0.878 if y == 0.404 else 0.937, y, y + 0.194)
    elif mark == "C":
        loop(0.505, 0.5, 0.493, 0.5, 0.57, 2 * pi - 0.57, 0.529)
    elif mark == "H":
        for end in [0, 0.688]:
            bar(end, end + 0.257, 0, 1)
        bar(0.257, 0.688, 0.391, 0.604)
    elif mark == "T":
        bar(0.358, 0.628, 0, 0.794)
        bar(0, 0.986, 0.794, 1)
    else:
        loop(0.49, 0.688, 0.425, 0.309, 1.08, pi * 1.5, 0.341)
        loop(0.49, 0.311, 0.437, 0.309, -2.103, pi / 2, 0.341)


for k, letter in enumerate("ROBBERECHTS"):
    word(letter, shop - 2.272 + 0.418 * k)
finish("Name")

# A pedestrian leaf is built into the four-part white folding gate.
# The stripe direction reverses in each pair of lower panels.
for j in range(4):
    x = door + (j - 1.5) * 0.716
    box(x, 1.417, -0.167, 0.708, 2.878, 0.089, white)
    frame(x, 1.391, -0.111, 0.708, 2.795, 0.063, 0.044, pale)
    frame(x, 2.378, -0.099, 0.662, 0.708, 0.085, 0.029, white)
    box(x, 2.023, -0.067, 0.653, 0.03, 0.078, stone)
    for i in range(-5, 17):
        slope = (1 if j % 2 == 0 else -1) * 0.988
        lo, hi = 0.151, 1.956
        y = 0.162 + i * 0.125
        a, b = sorted([(lo - y) / slope, (hi - y) / slope])
        a, b = max(-0.307, a), min(0.307, b)
        if b > a:
            rod((x + a, y + slope * a, -0.119), (x + b, y + slope * b, -0.119), 0.006, stone, 5)
    for k in range(3):
        rod((x - 0.354, 0.332 + k * 1.025, -0.054), (x - 0.354, 0.499 + k * 1.025, -0.054), 0.013, zinc)
box(4.076, 1.064, -0.074, 0.039, 0.151, 0.064, zinc)
rod((4.076, 1.112, -0.038), (3.952, 1.112, -0.038), 0.019, lead)
box(4.553, 1.514, -0.105, 0.649, 0.113, 0.039, pale)
rod((4.53, 1.514, -0.102), (4.53, 1.514, -0.067), 0.063, red, 16)
box(4.53, 1.514, -0.058, 0.01, 0.137, 0.01, white, 0.721)
rod((4.403, 2.196, -0.103), (4.403, 2.196, -0.061), 0.073, red, 16)
sign("P", 4.403, 2.196, -0.058, 0.061, 0.077, white)
box(4.403, 2.196, -0.054, 0.01, 0.129, 0.006, white, 0.769)
for x in [4.329, 4.777]:
    for j in range(2):
        box(x, 1.51 + j * 0.027, -0.081, 0.144, 0.012, 0.014, "a98989")
finish("Door")
for j in range(4):
    box(door + (j - 1.5) * 0.716, 2.38, -0.112, 0.611, 0.663, 0.031, "373644")
finish("Glass")

# House number by the shutter, brown letterbox, yellow utility plate,
# iron cable bracket and small ribbed cover on the far pier.
box(1.497, 1.861, 0.035, 0.126, 0.101, 0.027, pale)
sign("51", 1.497, 1.861, 0.053, 0.098, 0.067, iron)
box(1.747, 1.279, 0.13, 0.408, 0.535, 0.264, "806e63")
box(1.747, 1.546, 0.167, 0.439, 0.052, 0.341, lead)
box(1.747, 1.476, 0.262, 0.376, 0.032, 0.035, ink)
box(1.747, 1.513, 0.287, 0.357, 0.028, 0.058, ash)
rod((1.755, 1.261, 0.247), (1.755, 1.261, 0.287), 0.016, zinc)
box(-3.698, 1.409, 0.049, 0.166, 0.167, 0.031, "f6cf52")
box(-3.698, 1.424, 0.072, 0.118, 0.016, 0.018, iron)
box(-3.698, 1.386, 0.072, 0.014, 0.079, 0.018, iron)
box(7.058, 3.349, 0.111, 0.274, 0.267, 0.217, ash)
for j in range(5):
    box(7.058, 3.321 + 0.026 * j, 0.226, 0.237, 0.013, 0.024, lead)
box(7.058, 3.241, 0.229, 0.147, 0.089, 0.056, coal)
finish("Details")

# The ochre gable looks along the alley. A thin clerestory sits under
# its projecting white frame and a small grey opening is nearer the path.
i = len(vertices)
bay(0, span, -2.324, 0.517, -0.008, ash)
bay(0, span, 0.517, 3.076, 0, cream)
bay(0, 9.069, 3.076, 6.11, 0.001, cream)

for x, y, w, h, depth in [(4.543, 7.44, 1.158, 1.481, 0.282), (2.763, 2.035, 0.649, 0.813, 0.073)]:
    frame(x, y, 0.012 + depth * 0.5, w, h, depth, 0.085, pale)
    box(x, y, 0.028, w - 0.136, h - 0.13, 0.026, blue)
    box(x, y - h / 2, depth * 0.61, w + 0.098, 0.047, depth + 0.106, stone)
box(4.543, 6.431, 0.04, 0.339, 0.195, 0.093, ash)
for j in [1.029, 1.701]:
    rod((j, 5.336, -0.051), (j, 5.336, 0.717), 0.021, iron)
    rod((j, 5.332, 0.534), (j, 5.491, 0.534), 0.027, lead)
rod((1.023, 5.336, 0.679), (1.702, 5.336, 0.679), 0.025, iron)
for x in [0.495, 8.85]:
    rod((x, -1.034, 0.077), (x, 6.056, 0.077), 0.051, lead)
    for y in [1.044, 3.693, 5.335]:
        rod((x, y, 0.077), (x, y + 0.05, 0.077), 0.064, zinc)
side(i)
finish("Gable")

# The ridge runs across the front. Behind the ridge a second, low
# building fills the narrowing tail of the footprint.
front, back = 0.464, -9.116
ridge = -4.357
for z, c in [(front, "b3694b"), (back, "824739")]:
    quad(
        [
            (west(z) - 0.081, 6.178, z),
            (east(z) + 0.154, 6.178, z),
            (east(ridge) + 0.154, 9.08, ridge),
            (west(ridge) - 0.081, 9.08, ridge),
        ],
        c,
    )
finish("Tile")
for x in [west, east]:
    offset = 0.151 if x == east else -0.078
    for z in [front, back]:
        a, b = x(z) + offset, x(ridge) + offset
        quad([(a, 6.015, z), (b, 8.922, ridge), (b, 9.079, ridge), (a, 6.178, z)], lead)
        quad(
            [(a, 6.019, z), (b, 8.926, ridge), (b - offset * 2.6, 8.926, ridge), (a - offset * 2.6, 6.019, z)], pale
        )
    add(
        [(x(0.207), 6.024, 0.207), (x(-8.921), 6.024, -8.921), (x(ridge), 9.028, ridge)],
        [(0, 1, 2)],
        cream if x == east else brick,
    )
rod((west(ridge) - 0.092, 9.085, ridge), (east(ridge) + 0.172, 9.085, ridge), 0.1, "955442")
for z, k in [(front, 1), (back, -1)]:
    a, b = west(z) - 0.081, east(z) + 0.164
    bay(a, b, 5.994, 6.058, z + 0.007 if k == 1 else z + 0.472, ivory, 0.641)
    bay(a, b, 6.03, 6.259, z + 0.041, lead, 0.183)
    bay(a, b, 6.237, 6.268, z + 0.054, iron, 0.221)
    if k == 1:
        for i in range(80):
            box(a + 0.082 + i * 0.151, 5.985, 0.277, 0.012, 0.014, 0.369, stone)
wingA = (west(-8.613), 3.124, -8.613)
wingB = (east(-8.613), 3.124, -8.613)
quad([wingA, wingB, (rear[0], 3.124, rear[1]), (-5.124, 3.124, -16.203)], lead)
for a, b in [(wingA[::2], (-5.124, -16.203)), ((-5.124, -16.203), rear), (rear, wingB[::2])]:
    section(a, b, 3.03, 3.256, ash, 0.194)
box(-1.018, 3.21, -12.354, 5.152, 0.206, 1.067, ash)
box(-1.018, 3.325, -12.354, 5.046, 0.029, 0.941, blue)
for j in range(6):
    box(-3.057 + j * 0.823, 3.359, -12.354, 0.032, 0.079, 0.956, zinc)
turned(-3.144, 8.539, -4.417, [(0, 0.102), (0.844, 0.099), (0.883, 0.136), (0.963, 0.137)], lead)
finish("Roof")


# Paving follows the road elevation, which rises more steeply on the
# east approach. Heights are offsets from the sampled front anchor.
def level(x, d):
    west = 0.0836 * (d - 1) - 0.0077 * x
    east = max(0.0746 * d - 0.106 + 0.0048 * (x - 5), 0.1487 * d - 0.182)
    t = max(0, min(1, (x - 4.06) / 1.871))
    return west * (1 - t) + east * t + 0.049


def paving(a, b, lo, hi, col, y=0):
    add([(x, level(x, z) + y, z) for x, z in [(a, lo), (a, hi), (b, hi), (b, lo)]], [(0, 1, 2), (0, 2, 3)], col)


# Slabs alternate between whole and half starts. The outer strip
# ends at the GRB pavement boundary in front of the alley.
for j in range(8):
    a = left - 0.319 * (j % 2)
    lo = -0.201 + 0.344 * j
    while a < 9.423:
        b = min(9.423, a + 0.638)
        u = max(left, a)
        paving(u, b, lo, lo + 0.344, "8c8984")
        paving(
            u + 0.003,
            b - 0.003,
            lo + 0.004,
            lo + 0.341,
            rng.choice(["bcb7ad", "b5b1a7", "bab2a6", "aca99e", "bdb7ad"]),
            0.007,
        )
        a = b
a = left
while a < 9.423:
    b = min(9.423, a + 0.64)
    paving(a, b, 2.551, 2.621, stone)
    quad([(a, level(a, 2.621), 2.621), (b, level(b, 2.621), 2.621), (b, -0.13, 2.621), (a, -0.13, 2.621)], ash)
    a = b
for x in [left, 9.423]:
    for j in range(8):
        lo = -0.201 + j * 0.35275
        hi = lo + 0.35275
        quad([(x, level(x, lo), lo), (x, level(x, hi), hi), (x, -0.213, hi), (x, -0.213, lo)], ash)
finish("Footway")

# The 14:36 photographs show stacked crates and a low white drawer
# chest. Leave a clear approach to the second of the four doors.
base = level(0, 0.334)
box(0.026, base + 0.363, 0.296, 0.543, 0.739, 0.417, white)
box(0.026, base + 0.751, 0.301, 0.591, 0.045, 0.457, white)
for i in range(4):
    y = base + 0.12 + i * 0.171
    box(0.026, y, 0.516, 0.522, 0.161, 0.032, pale)
    box(0.026, y + 0.043, 0.547, 0.158, 0.016, 0.039, stone)
for x in [-0.201, 0.253]:
    for z in [0.127, 0.541]:
        box(x, base + 0.046, z, 0.034, 0.157, 0.034, stone)


def crate(x, y, z, c):
    box(x, y + 0.037, z, 0.474, 0.074, 0.334, c)
    for k in [-1, 1]:
        box(x + k * 0.222, y + 0.124, z, 0.036, 0.248, 0.331, c)
        box(x, y + 0.167, z + k * 0.151, 0.472, 0.163, 0.024, c)
        box(x, y + 0.244, z + k * 0.153, 0.487, 0.025, 0.039, c)
        box(x, y + 0.184, z + k * 0.166, 0.137, 0.039, 0.006, ink)
    for j in [-2, -1, 0, 1, 2]:
        box(x + j * 0.097, y + 0.119, z + 0.167, 0.009, 0.196, 0.011, c)
    box(x, y + 0.127, z + 0.181, 0.154, 0.034, 0.007, ivory)


base = level(2.545, 0.302) - 0.015
box(2.421, base + 0.352, 0.319, 0.479, 0.106, 0.445, cream)
for k in [-1, 1]:
    for s in [-1, 1]:
        box(2.421 + k * 0.203, base + 0.119, 0.314 + s * 0.18, 0.052, 0.439, 0.052, cream)
for x, z, colors in [
    (2.421, 0.328, [dark]),
    (2.997, 0.39, [red, red, coal]),
    (4.596, 0.327, [lead]),
    (5.056, 0.385, [pale, red]),
    (5.521, 0.321, [lead]),
]:
    y = level(x, z) - 0.014 if x != 2.421 else base + 0.412
    for col in colors:
        crate(x, y, z, col)
        y += 0.263
    if x == 2.997 or x == 5.056:
        box(x, y + 0.091, z, 0.389, 0.185, 0.294, "c09873")
        box(x, y + 0.096, z + 0.148, 0.06, 0.192, 0.007, "d4ad8c")
        box(x + 0.086, y + 0.088, z + 0.151, 0.124, 0.083, 0.01, pale)
        for k in range(3):
            box(x + 0.088, y + 0.09 - 0.012 * k, z + 0.159, 0.094, 0.005, 0.006, iron)
# Green wheeled bin by the east pier.
x = 6.859
y = level(x, 0.376)
box(x, y + 0.505, 0.312, 0.481, 0.836, 0.516, green)
box(x, y + 0.938, 0.328, 0.557, 0.071, 0.586, "416849")
box(x, y + 0.991, 0.298, 0.487, 0.044, 0.503, "507a55")
for k in [-1, 1]:
    rod((x + k * 0.184, y + 0.079, 0.211), (x + k * 0.265, y + 0.079, 0.211), 0.096, coal, 10)
    box(x + k * 0.162, y + 1.013, 0.528, 0.081, 0.071, 0.044, green)
finish("Street")

# Hedge outlines the drive past the gable. Step its crown down with
# the changing ground level towards the back garden.
for k in range(14):
    d = -0.673 - k * 0.633
    x = 9.796 + k * (-0.174)
    i = len(vertices)
    y = d * 0.074 - 0.112
    box(0, y + 0.831, 0, 0.736, 1.991, 0.961, rng.choice(["585c36", "474932", "4f5e3b"]))
    for s in (-1, 1):
        for j in range(4):
            h = rng.uniform(0.227, 0.681)
            box(
                rng.uniform(-0.305, 0.305),
                y + 1.863 - h / 2,
                s * 0.414,
                0.211,
                h,
                0.251,
                rng.choice(["485729", "576237", "636647"]),
                rng.uniform(-0.338, 0.338),
            )
    # Cluster leaves on the two long faces and the short return.
    for j in range(107):
        a, b = rng.uniform(-0.347, 0.347), rng.choice([-0.514, 0.514])
        h = y + rng.uniform(0.271, 1.977)
        if k == 0 or j > 94:
            if k == 0 and j < 70:
                a, b = -0.396, rng.uniform(-0.484, 0.477)
            else:
                h = y + rng.uniform(1.791, 1.931)
                b = rng.uniform(-0.476, 0.487)
        u, v, t = rng.uniform(-0.072, 0.061), rng.uniform(-0.021, 0.067), rng.uniform(0.021, 0.071)
        quad(
            [(a + u, h, b + v), (a, h + t, b), (a - u, h, b - v), (a + 0.018, h - t, b - 0.019)],
            rng.choice(["85954e", "95a64b", "7c8753", "818248", "879d68"]),
        )
    move(i, x, 0, d, pitch)
finish("Topiary")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Robberechts.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
