"""Brusselsestraat 246 and its neighbours, from the July 2024 street views.

blender -b --factory-startup --python cities/leuven/bake/docs_bar.py

In local metres +x is downhill, +d faces out.
"""

import sys
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, vertices
from display_bicycle import bicycle

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(26)
black = "1b1a1e"
metal = "292b32"
brass = "a18d66"
zinc = "aba9a4"
bone = "dfdccf"
stone = "a39b90"
plum = "51363b"
chalk = "e8e5de"
low = -0.934
west, left, right, east = -12.05, -5.47, 4.46, 9.73


def finish(name):
    save("DocsBar_" + name)


def slab(a, b, lo, hi, d, t, c):
    box((a + b) / 2, (lo + hi) / 2, d - t / 2, b - a, hi - lo, t, c)


def face(v, c):
    add(v, [tuple(range(len(v)))], c)


def poly(pts, r, c):
    for a, b in pairwise(pts):
        rod(a, b, r, c, 7)


def level(x, d):
    # Game terrain samples along the paving, millimetres from the loading point.
    a, b = min(11.999, max(0, (x + 14) / 2)), min(2.999, max(0, (d + 2) / 2))
    u, v = int(a), int(b)

    def row(j):
        return levels[j][u] * (1 - a + u) + levels[j][u + 1] * (a - u)

    return 0.001 * (row(v) * (1 - b + v) + row(v + 1) * (b - v))


levels = (
    (661, 551, 441, 331, 221, 145, 73, 1, -73, -149, -212, -271, -329),
    (551, 441, 361, 289, 217, 144, 72, 0, -73, -148, -224, -300, -364),
    (505, 432, 360, 288, 216, 144, 72, 0, -72, -148, -223, -299, -375),
    (504, 432, 360, 288, 216, 144, 71, -1, -73, -147, -223, -299, -374),
)


def tilt(i):
    # The upper wall is nearly straight. The tall houses on either side
    # continue the survey line with different setbacks.
    for j in range(i, len(vertices)):
        x, d, y = vertices[j]
        if x < left:
            z = 0.01 - 0.00304 * (x - left)
        elif x > right:
            z = 0.03 + 0.02277 * (x - right)
        else:
            z = 0.01 + 0.002 * (x - left)
        vertices[j] = (x, d - z, y)


def wall(a, b, base, top, holes, c):
    for x, w, y0, y1 in holes:
        l, r = x - w / 2, x + w / 2
        slab(a, l, base, top, 0, 0.373, c)
        slab(l, r, base, y0, 0, 0.373, c)
        slab(l, r, y1, top, 0, 0.373, c)
        a = r
    slab(a, b, base, top, 0, 0.373, c)


# The pale, speckled upper wall bridges the triangular recess.
principal = [(-2.772, 2.756, 4.614, 6.248), (1.682, 2.722, 4.614, 6.248)]
i = len(vertices)
wall(left, right, 3.737, 7.417, principal, "d6cbb2")
slab(left, -5.03, low, 3.751, 0, 0.541, "cfc1a6")
slab(3.97, right, low, 3.751, 0, 0.482, "cfc1a6")
for x in [left + 0.277, 4.198]:
    box(x, -0.196, 0.01, 0.437, 0.754, 0.032, stone)
tilt(i)
finish("FineStone")

# Panel joints, cantilevered eaves and two courses below the lettering.
i = len(vertices)
for x in [-4.503, -3.537, -2.564, -1.59, -0.617, 0.356, 1.329, 2.302, 3.275, 4.248]:
    box(x, 6.827, 0.002, 0.009, 1.16, 0.009, stone)
    box(x, 4.184, 0.002, 0.009, 0.842, 0.009, stone)
    if -1.383 < x < 0.289 or x < -4.196 or x > 3.084:
        box(x, 5.465, 0.003, 0.009, 1.747, 0.007, stone)
for y in [0.56, 1.215, 1.87, 2.525, 3.18, 3.93, 4.584, 5.192, 5.777, 6.354, 6.931]:
    pairs = (
        [(left, -5.03), (3.97, right)]
        if y < 3.7
        else [(left, -4.186), (-1.348, 0.275), (3.095, right)] if 4.6 < y < 6.26 else [(left, right)]
    )
    for a, b in pairs:
        box((a + b) / 2, y, 0.003, b - a, 0.011, 0.006, "928879")
for x, w, lo, hi in principal:
    box(x, lo - 0.041, 0.071, w + 0.329, 0.089, 0.297, "90887e")
    box(x, hi + 0.061, 0.024, w + 0.293, 0.091, 0.072, "bcad97")
box(-0.505, 7.495, 0.186, 9.979, 0.187, 0.933, "cbb799")
box(-0.505, 7.569, 0.61, 10.024, 0.049, 0.124, "817264")
for n in range(10):
    box(-5.001 + n, 7.398, 0.345, 0.994, 0.017, 0.595, "c4b8a2")
tilt(i)
finish("Eaves")

# The red fascia angles forward from 30 cm to 67 cm. A continuous
# cream soffit runs all the way back to the angled mahogany doors.
a, b = -5.48, 4.37


def tip(x):
    return 0.3 + (x - a) * 0.37 / (b - a)


for j in range(39):
    l, r = a + (b - a) * j / 39, a + (b - a) * (j + 1) / 39 - 0.004
    face(
        [(l, 3.597, -1.79), (r, 3.597, -1.79), (r, 3.597, tip(r)), (l, 3.597, tip(l))],
        rng.choice(["d8d1bd", "d7d1c5", "e0d9c9"]),
    )
face([(a, 3.805, -0.07), (a, 3.805, tip(a)), (b, 3.805, tip(b)), (b, 3.805, -0.07)], "746c60")
box(-0.539, 3.666, -0.864, 9.876, 0.136, 1.769, "92897b")
for x, d in [(a, 0.3), (b, 0.67)]:
    box(x, 3.697, d / 2, 0.064, 0.197, d, "c25354")
i = len(vertices)
box(0, 3.697, 0, 9.869, 0.179, 0.047, "d94c58")
box(0, 3.791, 0.015, 9.983, 0.038, 0.07, metal)
box(0, 3.619, 0.023, 9.945, 0.026, 0.034, "7c3536")
move(i, (a + b) / 2, 0, 0.485, -atan2(0.37, b - a))
finish("Canopy")

# Ground floor from GRB 2880471. Use one frame along the four arches
# and a separate, almost perpendicular one along the double doors.
run = hypot(7.51, 1.54)
step = run / 4
main_angle = -atan2(1.54, 7.51)
side_angle = atan2(1.53, 1.49)
side_width = hypot(1.49, 1.53)


def align(i):
    move(i, -3.54, 0, -1.53, main_angle)


def entry(i):
    move(i, -5.03, 0, 0, side_angle)


def pier(a, b, lo, hi, colour):
    slab(a, b, lo, hi, -0.023, 0.326, colour)


i = len(vertices)
for j in range(4):
    x = step * (j + 0.5)
    w = 1.065 if not j else 0.919
    y0 = 0.157 if not j else 0.784
    pier(x - step / 2, x - w / 2, low, 3.656, "845e4e")
    pier(x - w / 2, x + w / 2, low, y0, "845e4e")
    pier(x - w / 2, x + w / 2, 2.336, 3.656, "845e4e")
    pier(x + w / 2, x + step / 2, low, 3.656, "845e4e")
align(i)
finish("Brick")

i = len(vertices)
arch = ["c09875", "c1a083", "caaa8f", "b7916f", "baa07c", "b9987d"]
for j in range(5):
    x = j * step
    for k in range(42):
        box(x, 2.282 - k * 0.069, -0.001, 0.211, 0.066, 0.16, rng.choice(arch))
    box(x, 2.344, 0.006, 0.297, 0.133, 0.205, "a49986")
    box(x, 2.403, 0.037, 0.328, 0.043, 0.164, stone)
for j in range(4):
    x = (j + 0.5) * step
    n = 39
    r = step / 2
    for k in range(n):
        l, t = (k + 0.028) * pi / n, (k + 0.972) * pi / n
        pts = [
            (x + radius * cos(angle), 2.404 + radius * sin(angle), d)
            for d in [-0.047, 0.097]
            for radius, angle in [(r - 0.207, l), (r, l), (r, t), (r - 0.207, t)]
        ]
        add(
            pts, [(4, 5, 6, 7), (3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], rng.choice(arch)
        )
    for k in range(2):
        box(x, 2.643, 0.012, 1.086 - k * 0.051, 0.586 - k * 0.048, 0.064 + k * 0.009, "b2a898" if not k else "4a4541")
    for k in range(12):
        box(x, 2.386 + k * 0.046, 0.064, 1.026, 0.015, 0.043, "a8a397")
    if j:
        box(x, 0.741, 0.057, 1.097, 0.096, 0.267, "aaa295")
        box(x, 0.278, 0.004, 0.356, 0.332, 0.057, "cbc1b3")
        box(x, 0.278, 0.037, 0.319, 0.303, 0.022, "47443e")
        for k in range(8):
            box(x, 0.151 + 0.036 * k, 0.054, 0.311, 0.014, 0.022, "aaa395")
align(i)
finish("Arches")

i = len(vertices)
x = step * 0.5
box(x, 0.135, -0.053, 1.084, 0.042, 0.493, zinc)
box(x, 1.268, -0.296, 1.073, 2.217, 0.053, "302427")
box(x, 0.451, -0.125, 1.047, 0.598, 0.099, "634447")
for s in [-1, 1]:
    box(x + 0.48 * s, 1.242, -0.124, 0.105, 2.194, 0.119, plum)
for y in [0.191, 0.71, 2.001, 2.311]:
    box(x, y, -0.103, 1.042, 0.063, 0.096, plum)
for y in [0.231, 1.9]:
    rod((x - 0.523, y, -0.052), (x - 0.523, y + 0.089, -0.052), 0.019, zinc)
poly(
    [(x + 0.425, 1.025, -0.09), (x + 0.425, 1.025, 0.058), (x + 0.425, 1.609, 0.058), (x + 0.425, 1.609, -0.09)],
    0.019,
    "c4bfb8",
)
box(x + 0.573, 1.452, 0.021, 0.114, 0.142, 0.076, metal)
rod((x + 0.573, 1.455, 0.058), (x + 0.573, 1.455, 0.073), 0.022, zinc, 9)
for k, (u, y, c) in enumerate([(0.336, 1.888, "e8b650"), (-0.312, 1.795, "d6cec3"), (-0.29, 1.741, "739595")]):
    box(x + u, y, -0.126, 0.071, 0.054, 0.014, c)
align(i)
i = len(vertices)
h = side_width / 2
box(h, 1.838, -0.253, side_width, 3.532, 0.224, "897567")
for s in [-1, 1]:
    box(h + 0.49 * s, 1.324, -0.096, 0.973, 2.297, 0.105, plum)
    box(h + 0.49 * s, 1.343, -0.035, 0.848, 2.101, 0.022, "53383b")
    box(h + 1.013 * s, 1.838, -0.036, 0.077, 3.488, 0.117, "35292b")
    box(h + 0.456 * s, 2.478, -0.047, 0.983, 0.074, 0.097, "34252a")
box(h, 2.945, -0.111, 1.977, 0.865, 0.074, "574c50")
box(h, 1.331, -0.019, 0.057, 2.283, 0.098, "392326")
box(h - 0.568, 1.164, 0.003, 0.397, 0.107, 0.051, "2f292c")
box(h - 0.568, 1.159, 0.031, 0.274, 0.041, 0.013, brass)
box(h + 0.136, 1.175, 0.004, 0.066, 0.224, 0.034, zinc)
poly([(h + 0.141, 1.169, 0.021), (h + 0.141, 1.169, 0.113), (h + 0.256, 1.158, 0.113)], 0.016, zinc)
box(h, 0.157, -0.021, side_width, 0.074, 0.283, zinc)
entry(i)
box(-5.192, 1.541, 0.026, 0.252, 0.128, 0.042, chalk)
sign("246", -5.192, 1.54, 0.051, 0.19, 0.084, metal)
box(4.151, 0.102, 0.112, 0.198, 0.445, 0.171, "787467")
finish("Doors")

# Window notices. Only the arrangement and colours of the dated
# posters are legible, so draw new abstract designs without event details.
i = len(vertices)
for j in range(1, 4):
    x = step * (j + 0.5)
    box(x, 1.56, -0.244, 0.926, 1.568, 0.15, "393231")
    for s in [-1, 1]:
        box(x + s * 0.422, 1.571, -0.083, 0.092, 1.552, 0.101, plum)
        box(x, 1.563 + s * 0.747, -0.085, 0.901, 0.074, 0.111, plum)
    box(x, 1.271, -0.153, 0.73, 0.757, 0.027, ["6d8075", "8eaeae", "54464b"][j - 1])
    if j == 1:
        rod((x, 2.104, -0.141), (x, 2.104, -0.124), 0.065, "b55141", 12)
        box(x, 2.104, -0.119, 0.094, 0.024, 0.014, bone)
    else:
        box(x - 0.058, 1.878, -0.129, 0.481, 0.571, 0.013, "443846")
        for a in range(3):
            box(x - 0.061, 2.111 - 0.029 * a, -0.119, 0.349 - 0.061 * a, 0.012, 0.006, chalk)
        for k in range(6):
            colour = rng.choice(["9cbfc4", "b44c69", "d6b570", "93b4a1"])
            if j == 3:
                box(x - 0.084 + (k % 2) * 0.065, 1.639 + 0.064 * k, -0.108, 0.293, 0.039, 0.013, colour)
            else:
                box(x - 0.051, 1.761 + 0.032 * k, -0.113 + 0.004 * k, 0.236, 0.031, 0.009, colour, 0.541 * k)
        if j == 3:
            box(x + 0.109, 1.23, -0.107, 0.466, 0.621, 0.013, "faf6fa", 0.021)
            for k in range(10):
                box(x + 0.107, 1.452 - 0.047 * k, -0.099, 0.324, 0.006, 0.004, "b6adc0")
align(i)
finish("Notices")


def glass(x, y, d, w, h, c):
    face(
        [(x - w / 2, y - h / 2, d), (x + w / 2, y - h / 2, d), (x + w / 2, y + h / 2, d), (x - w / 2, y + h / 2, d)], c
    )


# White house uphill at 248. Ornamental heads above both rows of upper
# windows. House 244 has a recessed grey entrance and a lowered shutter.
white_base = [(-10.907, 1.117, 0.489, 3.349), (-8.789, 1.35, 1.032, 3.349), (-6.688, 1.32, 1.032, 3.349)]
white_mid = [(x, 1.413, 4.228, 6.978) for x, w, lo, hi in white_base]
white_top = [(x, 1.411, 7.828, 9.408) for x, w, lo, hi in white_base]
grey_base = [(5.487, 1.356, -0.129, 3.218), (8.025, 1.771, 0.316, 3.218)]
grey_mid = [(5.566, 1.183, 3.929, 6.221), (8.117, 1.178, 3.929, 6.221)]
grey_top = [(x, w, 7.132, 8.805) for x, w, lo, hi in grey_mid]
i = len(vertices)
for a, b, lo, hi, rows, c in [
    (west, left, low, 3.963, white_base, "e1e3e3"),
    (west, left, 3.963, 7.408, white_mid, "e5e5e3"),
    (west, left, 7.408, 9.942, white_top, "e1e3e3"),
    (right, east, low, 3.689, grey_base, "b2aea6"),
    (right, east, 3.689, 6.831, grey_mid, "b8b2aa"),
    (right, east, 6.831, 9.331, grey_top, "beb7af"),
]:
    wall(a, b, lo, hi, rows, c)
    if a == west:
        for j in range(1, int((hi - lo) / 0.34)):
            y = lo + j * 0.34
            start = a
            for x, w, y0, y1 in rows:
                if y0 < y < y1:
                    slab(start, x - w / 2, y, y + 0.008, 0.004, 0.01, "bdbcb8")
                    start = x + w / 2
            slab(start, b, y, y + 0.008, 0.004, 0.01, "bdbcb8")
for x, w, lo, hi in white_top + white_mid:
    box(x, hi + 0.061, 0.034, w + 0.24, 0.124, 0.114, bone)
    for s in [-1, 1]:
        box(x + s * (w / 2 + 0.03), (hi + lo) / 2, 0.017, 0.061, hi - lo, 0.074, bone)
        box(x + s * 0.177, hi + 0.171, 0.064, 0.257, 0.057, 0.112, bone, -s * 0.177)
        oval(x + s * 0.079, hi + 0.177, 0.119, 0.043, 0.044, 0.045, chalk, 7)
    box(x, hi + 0.137, 0.092, 0.154, 0.217, 0.113, "d8d5ca")
    box(x, hi + 0.238, 0.087, 0.106, 0.112, 0.109, bone, pi / 4)
for x, w, lo, hi in grey_base:
    box(x, hi + 0.056, 0.015, w + 0.237, 0.114, 0.117, zinc)
    for s in [-1, 1]:
        box(x + s * (w / 2 + 0.057), (hi + lo) / 2, 0.024, 0.117, hi - lo, 0.091, zinc)
for a, b, y in [(west, left, 9.942), (right, east, 9.331)]:
    slab(a, b, y - 0.215, y + 0.052, 0.281, 0.56, "454745")
    slab(a, b, y + 0.018, y + 0.084, 0.341, 0.692, "8c918d")
tilt(i)
finish("Render")


def sash(hole, n=2, transom=None, rail=False, frame=metal, curtain=False, panel=None):
    x, w, lo, hi = hole
    y, h = (lo + hi) / 2, hi - lo
    box(x, y, -0.354, w, h, 0.078, "464646")
    if panel:
        box(x, y, -0.246, w, h, 0.13, panel)
    elif curtain:
        for j in range(27):
            k = x + ((j + 0.5) / 27 - 0.5) * w
            box(
                k,
                y,
                -0.242 - 0.024 * cos(2.51 * j),
                w / 26.6,
                h,
                0.034,
                rng.choice(["a7b3b0", "b4bdb6", "c1c6b7", "adbab3"]),
            )
    else:
        box(x, y, -0.237, w, h, 0.126, "54616a")
        box(x, y + 0.221 * h, -0.156, w, 0.346 * h, 0.025, "788291")
        for j in range(n):
            box(x + w * ((j + 0.42) / n - 0.5), y - 0.138 * h, -0.141, 0.391 * w / n, 0.644 * h, 0.029, "444951")
    for j in range(n + 1):
        box(x + (j / n - 0.5) * (w - 0.063), y, -0.061, 0.067, h, 0.115, frame)
    for s in [-1, 1]:
        box(x, y + s * (h - 0.062) / 2, -0.065, w, 0.063, 0.124, frame)
    if transom:
        box(x, lo + h * transom, -0.069, w, 0.079, 0.128, frame)
    if rail:
        for t in (0.214, 0.486):
            rod((x - w / 2, lo + t, 0.019), (x + w / 2, lo + t, 0.019), 0.017, "8b8679")
    box(x, lo - 0.035, -0.046, w + 0.129, 0.078, 0.274, stone)


i = len(vertices)
for h in principal:
    sash(h, 3, curtain=True, frame="797775")
for h in white_mid + white_top:
    sash(h, 1, 0.743 if h in white_mid else None, curtain=True)
for h in white_base:
    sash(h, 1, 0.811, panel="9aabad" if h == white_base[0] else None)
    if h != white_base[0]:
        box(h[0], h[2] + 0.476, -0.113, h[1], 0.913, 0.015, "8a99a0")
for h in grey_top + grey_mid:
    sash(h, 2, 0.618 if h in grey_mid else None, h in grey_top, "767978")
    if h in grey_mid:
        box(h[0], 5.827, -0.08, h[1] - 0.069, 0.733, 0.061, "899095")
sash(grey_base[0], 1, 0.658, frame="a8a6ae", panel="887e7f")
sash(grey_base[1], 2, 0.432, frame="929598")
for x in [4.966, 6.009]:
    box(x, 1.538, -0.049, 0.055, 3.318, 0.106, "c1bec5")
box(5.485, 2.618, -0.127, 0.985, 0.984, 0.055, "a5b2b9")
for j in range(21):
    box(7.199 + j * 0.083, 2.354, -0.014, 0.079, 1.547, 0.074, "aea9a3")
box(8.028, 1.576, 0.036, 1.789, 0.076, 0.075, stone)
for x, y, c in [(-10.407, 1.681, metal), (5.937, 0.862, "808286")]:
    poly([(x, y, -0.091), (x, y, 0.087), (x, y + 0.535, 0.087), (x, y + 0.535, -0.09)], 0.019, c)
for x, y in [(-9.942, 1.552), (6.653, 0.997)]:
    box(x, y, 0.102, 0.369, 0.443, 0.213, metal)
    box(x, y + 0.124, 0.221, 0.363, 0.055, 0.078, "4a4741")
    box(x, y + 0.097, 0.211, 0.329, 0.034, 0.028, black)
    rod((x, y - 0.027, 0.195), (x, y - 0.027, 0.214), 0.017, zinc)
for x, h in [(-5.566, 9.935), (9.592, 9.327)]:
    poly([(x, level(x, 0), 0.103), (x, h - 0.409, 0.103), (x, h - 0.235, 0.289), (x, h, 0.289)], 0.061, "a7a5a1")
for h in [3.918, 3.956, 3.984]:
    poly(
        [(-5.728, h + 0.031, 0.057), (-1.122, h, 0.049), (4.342, h + 0.026, 0.063), (9.704, h - 0.062, 0.053)],
        0.012,
        "464343",
    )
for x in [-5.372, 4.409]:
    poly([(x + cos(j * pi / 7) * 0.094, 4.026 + sin(j * pi / 7) * 0.158, 0.094) for j in range(26)], 0.012, "3e3c37")
tilt(i)
finish("Joinery")
i = len(vertices)
for x, w, lo, hi in principal + white_base + white_mid + white_top + grey_base + grey_mid + grey_top:
    glass(x, (lo + hi) / 2, -0.109, w - 0.063, hi - lo - 0.063, "8293a5")
tilt(i)
i = len(vertices)
for j in range(4):
    glass((j + 0.5) * step, 1.517, -0.073, 0.861, 1.477, "828895")
align(i)


finish("Screen")


# Solid roofs disguise the edges of the old lower baked gables. The
# standing-seam roof on the bar has a single dormer over the uphill side.
back = -10.842
for a, b, h, pitch in [(west, left, 9.942, 2.159), (left, right, 7.486, 2.187), (right, east, 9.331, 1.919)]:
    mid = back / 2
    for x in [a + 0.061, b - 0.061]:
        box(x, (h + low) / 2, mid + 0.012, 0.125, h - low, -back + 0.024, "8b7565")
        face([(x, h, 0), (x, h, back), (x, h + pitch, mid)], "886453")
    slab(a, b, low, h, back + 0.24, 0.251, "886857")
    for d in [0.023, back]:
        face([(a, h, d), (b, h, d), (b, h + pitch, mid), (a, h + pitch, mid)], "777879" if a == left else "545459")
        for j in range(1, 19):
            u = a + (b - a) * j / 19
            rod((u, h, d), (u, h + pitch, mid), 0.016, "8a8988", 5)
    rod((a, h + pitch, mid), (b, h + pitch, mid), 0.054, "535357")
for x, w, y, d in [(-2.154, 4.362, 7.495, -0.626), (-8.577, 3.762, 9.927, -0.951)]:
    box(x, y + 0.966, d - 1.833, w, 2.095, 3.578, "686b72")
    box(x, y + 2.035, d - 1.735, w + 0.146, 0.093, 3.799, "414546")
    box(x, y + 1.062, d + 0.032, w - 0.954, 1.214, 0.175, "909eac")
    box(x + 0.42, y + 1.062, d + 0.137, 0.606, 1.214, 0.076, "646469")
    for k in range(10):
        box(x + (k - 4.5) * (w - 0.105) / 10, y + 0.931, d - 0.022, 0.017, 1.953, 0.054, "77777b")
finish("Roof")


def lettering():
    # Bound the face of each extrusion, independent of the installed font's
    # native baseline and bearings. Use the same proportions as the photograph.
    curve = bpy.data.curves.new("RaisedSerif", "FONT")
    curve.body = "MEDICA DOC'S BAR"
    curve.resolution_u = 5
    curve.space_character = 1.026
    for path in [
        "/System/Library/Fonts/Supplemental/Georgia Bold.ttf",
        "/usr/share/fonts/truetype/liberation2/LiberationSerif-Bold.ttf",
        "C:/Windows/Fonts/georgiab.ttf",
    ]:
        if Path(path).exists():
            curve.font = bpy.data.fonts.load(path)
            break
    else:
        raise RuntimeError("Install Georgia Bold or Liberation Serif Bold to generate Brusselsestraat 246")
    curve.extrude = 0.045
    obj = bpy.data.objects.new("Medica", curve)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    mesh = obj.to_mesh()
    lo = [min(v.co[k] for v in mesh.vertices) for k in range(3)]
    hi = [max(v.co[k] for v in mesh.vertices) for k in range(3)]
    points = []
    for vertex in mesh.vertices:
        x, y, z = [(vertex.co[k] - lo[k]) / (hi[k] - lo[k]) for k in range(3)]
        points.append((-2.552 + x * 4.133, 4.094 + y * 0.312, 0.012 + z * 0.063))
    polygons = [tuple(p.vertices) for p in mesh.polygons]
    add(points, polygons, "151416")
    # Ambient occlusion on the ashlar still reads at low shadow resolutions.
    front = [f for f in polygons if all(points[i][2] > 0.07 for i in f)]
    add([(x + 0.024, y - 0.031, 0.009) for x, y, z in points], front, "817f78")
    obj.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


i = len(vertices)
lettering()
tilt(i)
finish("Letters")
i = len(vertices)
for x in [-4.823, 3.825]:
    y = 4.884
    box(x, y, 0.071, 0.779, 0.581, 0.141, metal)
    box(x, y, 0.142, 0.734, 0.531, 0.012, "fcf4e3")
    for s in [-1, 1]:
        box(x + s * 0.117, y - 0.037, 0.153, 0.297, 0.216, 0.014, "b7303c")
        box(x + s * 0.255, y - 0.037, 0.155, 0.109, 0.136, 0.017, "b7303c", pi / 4)
        for k in range(6):
            box(x + s * 0.271, y + 0.086 - k * 0.051, 0.161, 0.014, 0.041, 0.019, brass, s * (0.756 + k * 0.311))
    box(x, y + 0.144, 0.154, 0.045, 0.045, 0.012, "b7303c", pi / 4)
    for k, w in enumerate(["STELLA", "ARTOIS"]):
        sign(w, x, y + 0.016 - k * 0.103, 0.172, 0.397, 0.071, "fffff0")
tilt(i)
finish("Plaques")


def graded(i, h=0.034):
    for j in range(i, len(vertices)):
        x, d, y = vertices[j]
        vertices[j] = (x, d, y + level(x, -d) + h)


def paving(a, b, lo, hi, m, n, colours, h=0.034, gap=0.004):
    i = len(vertices)
    for j in range(m):
        for k in range(n):
            pts = []
            for l, r in [(0, 0), (0, 1), (1, 1), (1, 0)]:
                x = a + (b - a) * (j + l) / m + (1 - 2 * l) * gap
                d = lo(x) + (hi(x) - lo(x)) * (k + r) / n + (1 - 2 * r) * gap
                pts.append((x, 0, d))
            face(pts, rng.choice(colours))
    graded(i, h)


def path(x):
    return 1.63 - (x + 2.67) * 0.0162 if x < 0 else 1.77 - (x - 0.87) * 0.0284


def kerb(x):
    return 3.55 - 0.0177 * x


paving(west, east, lambda x: -1.591, kerb, 21, 6, ["68635b"], 0.023, 0)
paving(west, east, lambda x: -0.021, path, 49, 6, ["aea796", "b8b2a1", "b3ae9a", "ada897"])
paving(-5.058, 4.102, lambda x: -1.589, lambda x: -0.021, 12, 3, ["7c7976", "807c75", "85837b"])
for a, b in [(west, -2.671), (0.907, east)]:
    paving(a, b, lambda x: path(x) - 0.115, path, 12, 1, ["989084", "a39c91"], 0.048)
    paving(a, b, path, kerb, 62, 11, ["6d6c6a", "898481", "777271", "7b746f", "777672"], 0.031, 0.005)
paving(-0.385, 0.907, path, kerb, 4, 6, ["aaa799", "b5ad9e", "b0a798"])
paving(-2.671, -0.385, path, kerb, 4, 5, ["525039", "5a523d"])
paving(west, east, kerb, lambda x: kerb(x) + 0.137, 29, 1, ["90877c", "888481"], 0.029)
# Two utility covers beside the steps.
i = len(vertices)
for x, d in [(-4.979, 0.167), (1.182, -0.228)]:
    box(x, 0, d, 0.537, 0.018, 0.387, "756d66")
    for j in range(10):
        box(x + (j - 4.5) * 0.049, 0.012, d, 0.024, 0.007, 0.342, "53504c")
graded(i, 0.042)
finish("Footway")

# Black stands perpendicular to the street, with the blue bicycle
# parking sign and two city bikes. Leave the path past the tree open.
i = len(vertices)
for j in range(8):
    x = 1.363 + j * 1.133
    d = 2.631 - x * 0.025
    poly(
        [
            (x, -0.03, d - 0.565),
            (x, 0.697, d - 0.565),
            (x, 0.771, d - 0.491),
            (x, 0.771, d + 0.491),
            (x, 0.697, d + 0.565),
            (x, -0.03, d + 0.565),
        ],
        0.031,
        metal,
    )
    rod((x, 0.459, d - 0.566), (x, 0.459, d + 0.566), 0.024, metal)
x, d = 6.446, 2.966
rod((x, 0, d), (x, 2.264, d), 0.036, "595958")
box(x, 1.966, d, 0.062, 0.703, 0.506, zinc)
for s in [-1, 1]:
    box(x + s * 0.038, 1.983, d, 0.032, 0.681, 0.485, chalk)
    box(x + s * 0.06, 2.055, d, 0.014, 0.473, 0.451, "264c82")
    sign("P", x + s * 0.079, 2.063, d, 0.233, 0.314, chalk, s * pi / 2)
    for t in [-1, 1]:
        poly(
            [
                (x + s * 0.067, 1.721 + 0.057 * sin(k * pi / 6), d + t * 0.084 + 0.057 * cos(k * pi / 6))
                for k in range(13)
            ],
            0.008,
            black,
        )
    poly(
        [
            (x + s * 0.067, 1.721, d - 0.084),
            (x + s * 0.067, 1.807, d),
            (x + s * 0.067, 1.721, d + 0.084),
            (x + s * 0.067, 1.721, d - 0.084),
        ],
        0.008,
        black,
    )
graded(i)
finish("Racks")
for x, d, c, open_frame in [(2.718, 2.601, "506774", False), (7.941, 2.522, "8b5951", True)]:
    i = len(vertices)
    bicycle(0, 0.003, c, open_frame, 0)
    move(i, x, 0, d, pi / 2)
    for t in [-0.517, 0.517]:
        oval(x, 0.004, d + t, 0.079, 0.008, 0.203, "4f4d45", 8)
    graded(i, 0.031)
finish("Bikes")


# A young tree in a planted break between the car and bike bays.
def leaf(x, y, d, angle, length, rise, colours):
    dx, dz = cos(angle) * length, sin(angle) * length
    # Fold each leaf along its centre vein.
    l = (x + dx * 0.55 - dz * 0.25, y + rise * 0.571, d + dz * 0.55 + dx * 0.25)
    r = (x + dx * 0.55 + dz * 0.25, y + rise * 0.469, d + dz * 0.55 - dx * 0.25)
    mid = (x + dx * 0.52, y + rise * 0.52 + 0.016, d + dz * 0.52)
    add(
        [(x, y, d), l, mid, r, (x + dx, y + rise, d + dz)],
        [(0, 1, 2), (1, 4, 2), (2, 4, 3), (3, 0, 2)],
        rng.choice(colours),
    )


i = len(vertices)
x, d = -1.582, 2.552
poly([(x, 0, d), (x - 0.048, 1.166, d), (x + 0.076, 2.271, d + 0.057), (x + 0.009, 3.478, d - 0.055)], 0.041, "665846")
for k in range(16):
    theta = k * 2.381
    a, b = cos(theta), sin(theta)
    y = 1.816 + k * 0.096
    r = rng.uniform(0.536, 1.109)
    poly(
        [(x + 0.031, y, d), (x + a * r * 0.511, y + 0.352, d + b * r * 0.511), (x + a * r, y + 0.494, d + b * r)],
        0.014,
        "746345",
    )
    for j in range(4):
        h = y + 0.207 + j * 0.092
        u = x + a * (0.389 + j * 0.169) * r
        v = d + b * (0.389 + j * 0.169) * r
        s = -1 if j % 2 else 1
        poly([(u, h - 0.048, v), (u - b * s * 0.211, h + 0.18, v + a * s * 0.211)], 0.008, "675f43")
        for t in range(11):
            distance = rng.uniform(0.022, 0.221)
            leaf(
                u - b * s * distance,
                h - 0.047 + distance,
                v + a * s * distance,
                theta + 2.331 * t,
                rng.uniform(0.101, 0.228),
                rng.uniform(-0.027, 0.114),
                ["859555", "6a7843", "637747", "939d5c", "909951"],
            )
for k in range(94):
    x, d = rng.uniform(-2.44, -0.522), rng.uniform(1.862, 3.332)
    for j in range(7):
        leaf(
            x,
            0.002,
            d,
            2.31 * j,
            rng.uniform(0.138, 0.254),
            rng.uniform(0.097, 0.368),
            ["52633c", "576741", "728049", "7a875a"],
        )
graded(i)
finish("Privet")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/DocsBar.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
