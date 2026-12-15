"""Nobelberg 4, Holsbeek.

blender -b --factory-startup --python cities/leuven/bake/nobelberg.py

Use the marker at the shared entrance as the origin. Local x increases
to the right along the main sign, z towards the cycle path, y up.
"""

import sys
from itertools import pairwise
from math import atan2, ceil, cos, hypot, pi, sin, tau
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(245)
gold, ivory, white = "edd092", "f6efe0", "f6f7ed"
black, ink, lead, zinc, steel = "1a171b", "20212b", "3a3539", "878786", "b5bab7"
blue, yellow, red = "25447e", "f8da60", "ba3e32"
brick = "b57960"
bricks = ["a5624b", "a05c49", "bf795b", "a56853", "a36551", "af6f55", "b57355", "ab6b56"]
mortar = "936b59"
door = -1.087
entry = (door, 1.91, 0.176, 2.521)
terrace = 0.59


def finish(name):
    save("Nobelberg_" + name)


def slab(a, b, lo, hi, d, thick, c):
    box((a + b) * 0.5, (lo + hi) * 0.5, d, b - a, hi - lo, thick, c)


def face(points, c):
    add(points, [tuple(range(len(points)))], c)


def pane(a, b, lo, hi, d, c):
    face([(a, lo, d), (b, lo, d), (b, hi, d), (a, hi, d)], c)


def circle(x, y, d, r, c, n=18):
    face([(x + r * cos(tau * i / n), y + r * sin(tau * i / n), d) for i in range(n)], c)


def path(points, r, c):
    for a, b in pairwise(points):
        rod(a, b, r, c, 6)


def wall(a, b, lo, hi, d, c, holes=(), courses=False):
    for low, high in pairwise(sorted({lo, hi} | {n for x, w, u, v in holes for n in (u, v)})):
        prev = a
        gaps = []
        for x, w, u, v in sorted(holes):
            if low >= v or high <= u:
                continue
            gaps.append((prev, x - w / 2))
            prev = x + w / 2
        gaps.append((prev, b))
        for x0, x1 in gaps:
            if x1 - x0 < 0.001:
                continue
            slab(x0, x1, low, high, d - 0.104, 0.208, mortar if courses else c)
            if not courses:
                continue
            n = max(1, round((high - low) / 0.076))
            step = (high - low) / n
            for j in range(n):
                y = low + j * step
                x = x0 - 0.104 * (j % 2)
                while x < x1:
                    l, r = max(x0, x + 0.004), min(x1, x + 0.205)
                    if r - l > 0.006:
                        pane(l, r, y + 0.004, y + step - 0.004, d + 0.003, rng.choice(bricks))
                    x += 0.209


def run(a, b, lo, hi, c=brick):
    i = len(vertices)
    wall(0, hypot(a[0] - b[0], a[1] - b[1]), lo, hi, 0, c)
    move(i, a[0], 0, a[1], atan2(a[1] - b[1], b[0] - a[0]))


def lintel(x, w, hi, d):
    count = round(w / 0.073)
    for j in range(count):
        box(
            x + (j - 0.5 * (count - 1)) * w / count,
            hi + 0.094,
            d + 0.009,
            w / count - 0.005,
            0.183,
            0.029,
            rng.choice(bricks),
        )


# The night shop faces a second wall 57 cm out from the shared door.
night = (-4.284, 2.862, 0.549, 2.536)
small = (-4.234, 1.927, 4.675, 5.351)
upper = (-1.022, 1.992, 4.655, 5.342)
garden = (1.433, 1.479, 3.535, 5.291)
office = (-8.444, 3.976, 0.449, 2.626)
officeTop = (-8.444, 3.826, 4.08, 5.632)
sideDoor = (2.275, 1.671, 0.226, 2.588)
sideUpper = (1.861, 1.772, 4.089, 5.563)
wingDoor = (1.637, 1.827, 0.045, 2.483)
wingUpper = (2.094, 0.644, 4.193, 5.452)
returnWindows = [(6.903, 1.468, 3.342, 4.739), (8.793, 0.533, 3.328, 4.724)]

wall(-2.47, 2.43, -0.964, 6.32, 0, brick, [entry, upper, garden], True)
wall(-2.918, -2.47, -0.947, 6.328, 0.594, brick, (), True)
wall(-5.877, -2.919, -0.939, 6.328, 0.558, brick, [night, small], True)
wall(2.43, 2.92, -0.947, 6.32, terrace, brick, (), True)
wall(0.298, 2.43, 2.313, 3.61, 0.564, brick, (), True)
wall(-2.47, 2.43, 5.457, 6.311, terrace, brick, (), True)
for x, w, _, hi in [entry, upper, garden]:
    lintel(x, w, hi, 0)
for x, w, _, hi in [night, small]:
    lintel(x, w, hi, 0.562)
lintel(0, 4.887, 5.461, terrace)
finish("Front")

# Left office wing, brick returns and stepped back wall to number 6.
wall(-13.616, -5.868, -1.283, 6.412, 4.048, brick, [office, officeTop])
i = len(vertices)
wall(-4.063, -0.51, -1.282, 6.405, 0, brick, [(-x, w, lo, hi) for x, w, lo, hi in [sideDoor, sideUpper]])
move(i, -5.868, 0, 0, pi / 2)
i = len(vertices)
wall(-0.59, 3.527, -1.267, 6.32, 0, brick, [wingDoor, wingUpper])
move(i, 2.917, 0, 0, pi / 2)
wingSlit = (4.774, 1.619, 1.411, 1.986)
wall(2.906, 6.504, -1.259, 5.773, -3.527, brick, [wingSlit])
i = len(vertices)
wall(3.522, 9.481, -1.247, 5.773, 0, brick, [(7.632, 3.563, -1.247, 2.019), *returnWindows])
move(i, 6.497, 0, 0, pi / 2)
wall(6.488, 11.222, -1.317, 5.991, -9.425, brick, [(8.437, 1.86, 3.318, 4.865)])
# Shallow recessed frituur window under the flower baskets.
i = len(vertices)
wall(5.815, 9.452, -0.789, 2.046, 0, brick, [(7.564, 2.94, 0.027, 1.902)])
move(i, 5.798, 0, 0, pi / 2)
run((6.476, -5.817), (5.784, -5.817), -1.11, 2.021)
run((5.782, -9.421), (6.501, -9.421), -1.08, 2.021)
run((-2.471, 0.595), (-2.471, -0.003), -0.78, 6.31)
run((2.434, -0.006), (2.434, 0.596), -0.814, 6.315)
run((0.296, 0.563), (0.296, -0.043), 2.321, 3.61)
slab(-2.47, 2.43, 5.458, 5.717, 0.208, 0.762, brick)
slab(0.296, 2.43, 2.314, 2.48, 0.21, 0.691, brick)
slab(5.746, 6.5, 2.012, 2.28, -7.653, 3.69, brick)
outline = [
    (11.214, -9.407),
    (11.22, -13.477),
    (0.649, -13.413),
    (0.528, -9.885),
    (-4.481, -4.823),
    (-5.83, -4.86),
    (-13.411, -5.065),
    (-13.613, 4.043),
]
for j, (a, b) in enumerate(pairwise(outline)):
    run(a, b, -1.48, [5.993, 5.993, 6.268, 6.268, 6.268, 6.399, 6.399][j])
finish("Brick")

# Light concrete base courses, flat coping on parapets, inset paving.
for a, b, h, d in [
    (-13.55, -5.87, 0.461, 4.064),
    (-5.856, -2.466, 0.544, 0.579),
    (-2.468, -2.039, 0.363, 0.018),
    (-0.132, 2.429, 0.327, 0.023),
    (2.429, 2.923, 0.322, 0.603),
    (2.918, 6.505, 0.094, -3.509),
]:
    slab(a, b, -1.223, h, d, 0.044, "b6b3ae")
for a, b, x, y in [
    (3.159, 4.052, -5.85, 0.442),
    (0.502, 1.412, -5.85, 0.453),
    (-0.59, 0.725, 2.933, 0.311),
    (2.55, 3.53, 2.933, 0.277),
    (3.528, 5.851, 6.515, 0.037),
]:
    box(x, (y - 1.186) / 2, (a + b) * (-0.5 if x > 0 else 0.5), 0.041, y + 1.186, b - a, "acaba9")
for a, b, d, h in [
    (-13.562, -5.852, 4.051, 6.414),
    (-5.87, 2.953, 0.589, 6.333),
    (2.914, 6.528, -3.536, 5.774),
    (6.481, 11.234, -9.418, 6.003),
]:
    slab(a, b, h - 0.053, h + 0.032, d - 0.081, 0.255, lead)
    for j in range(2):
        x = a
        while x < b:
            slab(
                x,
                min(x + 0.355, b),
                h - 0.274 - 0.209 * j,
                h - 0.071 - 0.209 * j,
                d + 0.014,
                0.049,
                rng.choice(["99877e", "857970", "a28e84"]),
            )
            x += 0.363
for x, b, a, y in [
    (-5.867, 4.11, 0.503, 6.419),
    (2.931, 0.618, -3.542, 6.334),
    (6.501, -3.532, -9.463, 5.778),
    (11.213, -9.411, -13.513, 6.003),
]:
    box(x - 0.046, y - 0.024, (b + a) / 2, 0.207, 0.079, b - a, lead)
slab(5.771, 6.535, -1.031, 0.061, -7.609, 3.589, "785340")
slab(5.776, 6.551, 0.061, 0.122, -7.608, 3.617, "86644d")
finish("Stone")


# Two low hip roofs above the brick entrance and office, a smaller hip
# behind the window and flat roofs on the link and return bays.
def hip(a, b, near, far, h, x, y, z):
    p = [(a, h, near), (b, h, near), (b, h, far), (a, h, far)]
    for c, d in pairwise(p + p[:1]):
        face([c, d, (x, y, z)], "5b5756")
        rod(c, (x, y, z), 0.052, "5b5352", 7)


hip(-13.508, -5.901, 4.011, -4.876, 6.399, -9.629, 7.96, -0.318)
hip(-2.91, 2.908, 0.543, -5.661, 6.318, -0.016, 7.651, -2.431)
hip(6.468, 11.216, -9.426, -13.461, 5.989, 8.936, 7.21, -11.519)
finish("Tile")
for points, h in [
    ([(-5.963, 0.493), (-2.85, 0.493), (-2.85, -5.641), (-3.753, -5.641), (-4.481, -4.819), (-5.961, -4.881)], 6.291),
    ([(-3.805, -5.626), (2.897, -5.626), (2.897, -9.925), (0.528, -9.885)], 6.268),
    ([(2.82, -3.524), (6.49, -3.524), (6.49, -9.452), (2.82, -9.452)], 5.757),
    ([(0.526, -9.409), (6.51, -9.409), (6.51, -13.471), (0.658, -13.402)], 5.975),
]:
    face([(x, h, z) for x, z in points], "57575a")
run((2.904, -3.509), (2.904, -9.932), 5.71, 6.312)
run((2.907, -9.871), (0.516, -9.871), 5.924, 6.31)
box(-6.878, 6.816, -1.034, 0.708, 2.103, 0.667, brick)
box(-6.878, 7.901, -1.034, 0.804, 0.131, 0.761, lead)
for x in [-7.063, -6.716]:
    turned(x, 7.945, -1.034, [(0, 0.098), (0.258, 0.089)], zinc, 9)
finish("Roof")


def frame(opening, d, leaf=False, shop=False):
    x, w, lo, hi = opening
    mid = (hi + lo) / 2
    for u in [-0.5, 0.5]:
        box(x + u * (w - 0.056), mid, d - 0.067, 0.062, hi - lo, 0.104, ink)
        box(x, mid + u * (hi - lo - 0.054), d - 0.069, w, 0.056, 0.104, ink)
    if w > 0.917:
        box(x - (0.11 if leaf else 0), mid, d - 0.066, 0.071, hi - lo, 0.098, black)
    if w > 3:
        for i in [-1, 1]:
            box(x + w * 0.256 * i, mid, d - 0.067, 0.065, hi - lo, 0.101, black)
    if not leaf:
        box(x, lo - 0.021, d - 0.046, w + 0.094, 0.067, 0.335, lead)
    if not shop:
        slab(x - 0.5 * w, x + 0.5 * w, lo, hi, d - 0.219, 0.039, "38414d")
        for j in range(13):
            tone = rng.choice(["737783", "838898", "89939c", "9a9c9b"])
            if j < 5 or j > 9:
                box(x - w / 2 + w * (j + 0.5) / 13, mid, d - 0.179, w / 13 - 0.007, hi - lo - 0.081, 0.024, tone)
        box(x, mid + 0.228 * (hi - lo), d - 0.126, w - 0.098, 0.318 * (hi - lo), 0.02, "7a8998")
    if leaf:
        box(x - 0.113, 1.116, d + 0.011, 0.041, 0.271, 0.071, zinc)
        rod((x - 0.133, 1.185, d + 0.067), (x + 0.012, 1.185, d + 0.067), 0.019, steel, 7)


def glass(opening, d):
    x, w, lo, hi = opening
    pane(x - w / 2 + 0.028, x + w / 2 - 0.028, lo + 0.028, hi - 0.028, d - 0.081, "8daab8")


flat = [
    (entry, 0),
    (night, 0.562),
    (small, 0.562),
    (office, 4.049),
    (officeTop, 4.049),
    (upper, 0),
    (garden, 0),
    (wingSlit, -3.527),
    ((8.437, 1.86, 3.318, 4.865), -9.425),
]
perpendicular = [
    (sideDoor, -5.868),
    (sideUpper, -5.868),
    (wingDoor, 2.919),
    (wingUpper, 2.919),
    *[(h, 6.497) for h in returnWindows],
]
for opening, d in flat[1:]:
    frame(opening, d, shop=opening in (night, office))
for opening, u in perpendicular:
    start = len(vertices)
    x, w, lo, hi = opening
    frame((-x if u < 0 else x, w, lo, hi), 0, leaf=lo < 1)
    if lo < 1:
        leaf = -x if u < 0 else x
        box(leaf, (hi + lo) / 2 - 0.364, -0.036, w, 0.091, 0.088, ink)
        box(leaf - 0.38, 1.561, -0.016, 0.583, 0.406, 0.041, ivory)
        for k in range(3):
            box(leaf - 0.381, 1.659 - 0.089 * k, 0.014, 0.374 - k * 0.057, 0.032, 0.016, zinc)
        if u < 0:
            box(leaf, lo - 0.041, 0.268, w + 0.124, 0.128, 0.859, "8a3c38")
    move(start, u, 0, 0, pi / 2)
finish("Frames")
for opening, d in flat:
    glass(opening, d)
for opening, u in perpendicular:
    start = len(vertices)
    x, w, lo, hi = opening
    glass((-x if u < 0 else x, w, lo, hi), 0)
    move(start, u, 0, 0, pi / 2)
finish("Screen")

# Shared vestibule. The door occupies the right leaf. The two
# direction panels line up with the fixed pane and door respectively.
frame(entry, 0, True, True)
box(door + 0.431, 0.266, -0.068, 1.026, 0.127, 0.097, black)
box(door + 0.431, 2.368, -0.064, 1.036, 0.123, 0.1, lead)
for x, y, w, h in [(-0.589, 0.851, 0.561, 0.247), (-1.706, 1.124, 0.352, 0.273), (-0.98, 1.669, 0.141, 0.129)]:
    box(x, y, -0.035, w, h, 0.027, "cdc9b6")
    for j in range(3):
        box(x, y + (0.052 - 0.053 * j), -0.017, w * 0.61, 0.011, 0.021, "574c46")
for i in range(4):
    circle(-1.42, 1.636 - 0.146 * i, -0.041, 0.059, "5089a5")
    circle(-1.42, 1.636 - 0.146 * i, -0.037, 0.028, white)
box(0.108, 1.476, 0.023, 0.264, 0.141, 0.043, "524b49")
sign("4B", 0.108, 1.478, 0.049, 0.183, 0.081, white)
box(0.093, 1.17, 0.071, 0.32, 0.231, 0.159, "41383a")
box(0.093, 1.266, 0.128, 0.359, 0.034, 0.116, zinc)
slab(-2.093, -0.064, -0.583, 0.177, 0.034, 0.376, "77706d")
# Long grass beside the fixed pane.
turned(-2.144, 0.101, 0.493, [(0, 0.147), (0.276, 0.21), (0.316, 0.226)], ink)
for j in range(116):
    t = j * tau / 116
    s = rng.uniform(0.39, 0.91)
    x = -2.144 + 0.327 * cos(t)
    z = 0.493 + 0.317 * sin(t)
    add(
        [
            (-2.161, 0.347, 0.501),
            (-2.128, 0.347, 0.482),
            (x - 0.013, 0.454 + s * 0.7, z),
            (x + 0.125 * cos(t), 0.223 + s * 0.661, z + 0.141 * sin(t)),
            (x + 0.016, 0.454 + s * 0.7, z),
        ],
        [(0, 1, 4, 2), (2, 4, 3)],
        rng.choice(["839290", "a8b7b7", "7c9791", "729093"]),
    )
finish("Door")
slab(-2.121, -0.037, 0.113, 2.599, -1.792, 0.144, "534b43")
for x in [-2.038, -0.135]:
    box(x, 1.307, -0.974, 0.053, 2.371, 1.728, "655c53")
for y in [0.146, 2.483]:
    box(-1.087, y, -0.978, 2.056, 0.087, 1.775, "6a6960")
for x in [-1.604, -0.604]:
    box(x, 1.278, -1.593, 0.833, 2.186, 0.038, lead)
    box(x, 1.412, -1.56, 0.731, 1.569, 0.042, "38383d")
for j in range(2):
    box(-1.091, 2.394, -0.642 - j * 0.662, 0.961, 0.037, 0.081, "efdfae")
finish("Hall")


# Original scrolls around the gold initials. Use shallow strokes so
# the marks stay legible on the small panel above the door.
def emblem(x, y, d, w):
    sign("J&S", x, y, d, w * 0.683, w * 0.414, gold)
    for k in [-1, 1]:
        for side in [-1, 1]:
            pts = []
            for j in range(12):
                t = j * 0.454
                r = 0.132 - j * 0.009
                pts.append((x + side * w * (0.358 - r * cos(t)), y + k * w * (0.393 + r * sin(t)), d))
            path(pts, w * 0.011, gold)
            path(
                [
                    (x, y + k * w * 0.331, d),
                    (x + side * w * 0.126, y + k * w * 0.411, d),
                    (x + side * w * 0.229, y + k * w * 0.382, d),
                ],
                0.012 * w,
                gold,
            )
            circle(x + side * w * 0.179, y + k * w * 0.454, d, 0.019 * w, gold, 9)
        circle(x, y + k * w * 0.391, d, 0.033 * w, gold, 10)


def arrow(x, y, d, w, a=0):
    i = len(vertices)
    pane(-0.211 * w, 0.46 * w, -0.069 * w, 0.069 * w, d, gold)
    face([(-0.5 * w, 0, d), (-0.179 * w, -0.138 * w, d), (-0.179 * w, 0.138 * w, d)], gold)
    for j in range(i, len(vertices)):
        u, v, h = vertices[j]
        vertices[j] = (x + u * cos(a) - h * sin(a), v, y + u * sin(a) + h * cos(a))


box(1.355, 1.532, 0.052, 1.483, 1.016, 0.096, black)
emblem(0.964, 1.731, 0.109, 0.532)
sign("FRITUUR", 0.975, 1.368, 0.118, 0.612, 0.11, gold)
arrow(0.978, 1.182, 0.119, 0.585)
sign("Openingsuren", 1.686, 1.911, 0.117, 0.628, 0.081, gold)
for i, (day, hours) in enumerate(
    [("WO", "17 - 21"), ("DO", "17 - 21"), ("VR", "17 - 21"), ("ZA", "17 - 21"), ("ZO", "17 - 20")]
):
    sign(day, 1.491, 1.754 - 0.113 * i, 0.109, 0.117, 0.061, gold)
    sign(hours, 1.847, 1.754 - 0.113 * i, 0.109, 0.286, 0.069, gold)
box(1.361, 2.079, 0.077, 0.263, 0.077, 0.171, ink)
for x, c in [(-1.884, blue), (-0.594, black)]:
    box(x, 3.147, 0.044, 0.663, 0.704, 0.079, c)
for y, t in [(3.302, "NACHT"), (3.018, "WINKEL")]:
    sign(t, -1.884, y, 0.09, 0.597, 0.152, yellow)
emblem(-0.594, 3.294, 0.096, 0.337)
sign("FRITUUR", -0.596, 3.035, 0.097, 0.475, 0.073, gold)
face([(-0.839, 2.964, 0.095), (-0.594, 2.836, 0.095), (-0.349, 2.964, 0.095)], gold)
finish("Notice")

# Large sign on the return, beside the low serving window.
box(4.702, 3.39, 0.064, 1.497, 2.166, 0.119, black)
emblem(4.702, 3.884, 0.131, 1.173)
sign("FRITUUR", 4.702, 3.129, 0.136, 1.175, 0.188, gold)
sign("Ingang om de hoek", 4.885, 2.829, 0.134, 0.798, 0.105, gold)
path([(5.263, 2.608, 0.137), (4.122, 2.608, 0.137), (4.122, 2.843, 0.137), (4.222, 2.843, 0.137)], 0.031, gold)
arrow(4.247, 2.844, 0.134, 0.266, pi)
box(4.709, 2.214, 0.111, 0.082, 0.302, 0.183, lead)
box(4.709, 2.312, 0.182, 0.248, 0.099, 0.156, ink)
circle(4.693, 1.29, 0.019, 0.118, red)
circle(4.693, 1.29, 0.027, 0.093, white)
sign("P", 4.693, 1.29, 0.035, 0.075, 0.121, ink)
box(4.693, 1.29, 0.039, 0.025, 0.187, 0.021, red, -0.544)
move(0, 6.497, 0, 0, pi / 2)
start = len(vertices)
slab(6.039, 9.102, 0.021, 1.957, -0.128, 0.062, "291f24")
emblem(6.899, 1.099, -0.078, 0.639)
sign("FRITUUR", 6.899, 0.683, -0.074, 0.678, 0.092, gold)
slab(5.916, 9.207, -0.036, 0.072, 0.126, 0.362, "7a6a64")
for x in [6.031, 9.113]:
    box(x, 0.978, -0.061, 0.082, 1.937, 0.077, ink)
move(start, 5.798, 0, 0, pi / 2)
finish("Return")

# White projecting box with red and yellow faces above the right pier.
box(2.766, 3.841, 1.259, 0.214, 1.228, 1.346, ivory)
for s in [-1, 1]:
    i = len(vertices)
    box(0, 0, 0, 1.276, 1.143, 0.029, yellow)
    for t, y in [("NACHT", 0.266), ("WINKEL", -0.266)]:
        sign(t, 0, y, 0.024, 1.184, 0.442, red)
    move(i, 2.886 if s > 0 else 2.645, 3.841, 1.254, s * pi / 2)
path(
    [(2.829, 3.416, 0.63), (2.829, 2.11, 0.63), (2.352, 2.11, 0.63), (2.352, 2.11, 0.091), (1.389, 2.11, 0.091)],
    0.014,
    lead,
)
finish("Blade")

# Window stock, crossing braces, two compressors above the neighbouring
# night shop and the third one on the side of the office.
slab(-5.752, -2.841, 0.526, 2.567, -0.502, 0.134, "28232a")
for y in [0.571, 2.453]:
    box(-4.281, y, 0.045, 2.834, 0.077, 0.976, "4c4947")
for x in [-5.679, -2.894]:
    box(x, 1.52, 0.083, 0.061, 1.879, 0.898, "504942")
for j in range(3):
    y = 0.72 + j * 0.336
    box(-4.287, y, 0.191, 2.776, 0.047, 0.372, zinc)
    for k in range(22):
        u = -5.531 + 0.119 * k
        c = rng.choice(["415f76", "944c32", "773d45", "596746", "a98f4a", "74734d"])
        if j < 2:
            box(u, y + 0.152, 0.221, 0.1, 0.237, 0.139, c)
            box(u, y + 0.164, 0.299, 0.08, 0.063, 0.014, ivory)
        else:
            turned(u, y + 0.022, 0.242, [(0, 0.044), (0.184, 0.044), (0.214, 0.027), (0.254, 0.025)], c, 7)
            turned(u, y + 0.128, 0.242, [(0, 0.046), (0.063, 0.046)], ivory, 7)
for a, b in [(-5.641, -2.914), (-2.914, -5.641)]:
    rod((a, 0.733, 0.59), (b, 2.453, 0.59), 0.014, zinc)
    rod((a, 1.241, 0.59), (b, 1.241, 0.59), 0.018, steel)
box(-4.401, 3.126, 0.651, 2.017, 0.969, 0.182, blue)
for y, t in [(3.344, "NACHT"), (2.915, "WINKEL")]:
    sign(t, -4.401, y, 0.758, 1.941, 0.357, yellow)
for x in [-4.975, -3.873, -3.31]:
    box(x, 2.604, 0.688, 0.272, 0.098, 0.244, lead)
finish("Night")
for x, y, d, a in [(-4.948, 3.991, 0.565, 0), (-3.773, 3.991, 0.565, 0), (-5.869, 3.476, 0.998, pi / 2)]:
    start = len(vertices)
    box(0, 0, 0.243, 0.914, 0.614, 0.469, "d0cfbf")
    for u in [-0.331, 0.331]:
        box(u, -0.319, 0.277, 0.051, 0.056, 0.568, lead)
    circle(-0.09, 0, 0.489, 0.233, ink)
    for i in range(-5, 6):
        w = 0.439 * (1 - (i / 6) ** 2) ** 0.5
        box(-0.09, i * 0.036, 0.506, w, 0.009, 0.009, zinc)
    box(0.293, 0.143, 0.489, 0.118, 0.043, 0.027, blue)
    path([(0.314, 0.028, 0.114), (0.528, 0.027, 0.114), (0.573, -0.206, 0.114), (0.575, -0.436, 0.114)], 0.029, lead)
    move(start, x, y, d, a)
finish("Coolers")

# Estate window with two rows of listing cards, a high office sign,
# the vertical panel around the corner and several small mail slots.
slab(-10.49, -6.41, 0.412, 2.638, 3.241, 0.163, "3a3b3c")
for i in range(22):
    u = -10.371 + i * 0.18
    box(u, 1.514, 3.425, 0.173, 2.059, 0.063, rng.choice(["888a83", "777a79", "94918d"]))
for j in range(3):
    x = -10.014 + j * 0.625
    rod((x, 0.564, 3.718), (x, 2.496, 3.718), 0.009, zinc)
    for k in range(3):
        y = 0.995 + k * 0.521
        box(x, y, 3.789, 0.549, 0.405, 0.019, "d7dedb")
        pane(x - 0.197, x + 0.169, y - 0.029, y + 0.11, 3.81, rng.choice(["496970", "62453b", "888572"]))
        for z in range(2):
            box(x, y - 0.091 - z * 0.043, 3.819, 0.369, 0.021, 0.014, lead)
for x in [-7.481, -6.991]:
    oval(x, 0.743, 3.779, 0.204, 0.186, 0.079, ivory, 8)
    box(x, 0.629, 3.852, 0.403, 0.043, 0.221, steel)
    rod((x, 0.443, 3.855), (x, 0.615, 3.855), 0.027, lead)
box(-9.047, 3.384, 4.114, 5.668, 1.081, 0.102, "cf4736")
sign("IMMO HORST", -8.809, 3.508, 4.182, 2.806, 0.331, yellow)
box(-6.811, 3.376, 4.175, 0.76, 0.756, 0.019, white)
# A checker pattern in place of scannable information.
for i in range(9):
    for j in range(9):
        if rng.random() > 0.51:
            box(-7.097 + i * 0.071, 3.092 + j * 0.071, 4.192, 0.071, 0.071, 0.011, lead)
for i in range(4):
    box(-9.812 + i * 0.704, 3.079, 4.179, 0.522, 0.031, 0.018, ivory)
slab(-11.963, -10.734, 0.6, 2.612, 4.093, 0.082, lead)
slab(-11.911, -10.79, 0.673, 2.546, 4.139, 0.058, white)
box(-11.347, 1.485, 4.181, 0.952, 1.248, 0.053, "7397a4")
sign("Immo Horst", -11.347, 2.337, 4.189, 0.967, 0.119, ink)
for z in [1.341, 3.675, 3.954]:
    box(-5.791, 1.467, z, 0.168, 0.223, 0.275, lead)
    box(-5.695, 1.49, z, 0.017, 0.024, 0.219, black)
box(-6.132, 1.573, 4.097, 0.349, 0.187, 0.041, blue)
sign("Nobelberg", -6.132, 1.579, 4.121, 0.308, 0.067, white)
for x, y, d, a in [(-11.255, 3.393, 4.196, 0), (2.984, 3.953, -0.813, pi / 2)]:
    start = len(vertices)
    box(0, 0, 0, 0.953, 0.813, 0.029, white)
    box(0, -0.061, 0.021, 0.374, 0.321, 0.023, "949d93")
    face([(-0.318, 0.063, 0.044), (0, 0.311, 0.044), (0.318, 0.063, 0.044)], red)
    for u in [-0.079, 0.079]:
        pane(u - 0.043, u + 0.043, -0.102, 0.017, 0.051, ink)
    if a:
        box(0, 0, -0.033, 1.115, 1.77, 0.061, white)
        sign("Immo Horst", 0, 0.613, 0.023, 0.936, 0.147, ink)
        for k in range(3):
            box(0, -0.508 - 0.112 * k, 0.021, 0.674, 0.031, 0.025, lead)
    move(start, x, y, d, a)
finish("Office")

# The near balcony is built into a deep frame. Behind the corner,
# yellow flowers hang below the upper wall, beside the duct bend.
box(1.377, 3.638, 0.473, 2.13, 0.061, 0.291, "70645b")
for i in range(5):
    u = 0.624 + i * 0.368
    turned(
        u, 3.666, 0.477, [(0, 0.079), (0.197, 0.129), (0.229, 0.128)], rng.choice(["514641", "8e6443", "d1bb38"]), 9
    )
    for j in range(4):
        x = u + rng.uniform(-0.082, 0.081)
        y = rng.uniform(3.964, 4.266)
        rod((u, 3.832, 0.447), (x, y, 0.499), 0.011, "446035", 5)
        oval(x, y - 0.113, 0.494, 0.071, 0.064, 0.073, "485f3c", 5)
        oval(x, y, 0.503, 0.048, 0.045, 0.066, rng.choice(["903746", "c44745", "ad4141"]), 6)
for i in range(18):
    d = -6.088 - i * 0.165
    y = rng.uniform(1.514, 1.969)
    rod((6.263, 2.019, d), (6.329, y, d), 0.012, "566834", 5)
    oval(6.323, y + 0.067, d, 0.085, 0.091, 0.092, "556a32", 5)
    circleStart = len(vertices)
    circle(0, 0, 0, 0.067, yellow, 9)
    circle(0, 0, 0.008, 0.034, "633b28", 8)
    move(circleStart, 6.426, y, d, pi / 2)
path(
    [
        (6.389, -0.171, -9.084),
        (6.389, 1.682, -9.084),
        (6.477, 1.864, -9.084),
        (7.029, 1.864, -9.084),
        (7.154, 1.978, -9.084),
        (7.154, 6.737, -9.084),
    ],
    0.092,
    steel,
)
for y in [2.068, 3.839, 5.558, 6.702]:
    turned(7.154, y, -9.084, [(0, 0.104), (0.043, 0.104)], lead, 10)
finish("Flowers")

# Heights in millimetres relative to the terrain sample a metre
# outside the marker. 2 m grid, first row and column both at -16 m.
levels = (
    (1662, 1546, 1429, 1312, 1195, 1078, 961, 850, 775, 699, 624, 549, 474, 399, 269, 90, -89),
    (1472, 1355, 1239, 1122, 1005, 909, 834, 759, 683, 608, 533, 458, 383, 308, 135, -44, -222),
    (1282, 1165, 1048, 968, 893, 818, 743, 667, 592, 517, 442, 367, 292, 181, 2, -177, -356),
    (1102, 1027, 952, 877, 802, 727, 651, 576, 501, 426, 351, 276, 201, 47, -131, -310, -489),
    (1011, 936, 861, 786, 711, 636, 560, 485, 410, 335, 260, 185, 93, -86, -265, -444, -623),
    (920, 845, 770, 695, 620, 544, 469, 394, 319, 244, 169, 93, -41, -219, -398, -577, -756),
    (829, 754, 679, 604, 528, 453, 378, 303, 228, 153, 78, 2, -174, -353, -532, -711, -889),
    (738, 663, 588, 512, 437, 362, 287, 212, 137, 62, -14, -129, -307, -486, -665, -844, -1023),
    (645, 571, 496, 421, 346, 271, 196, 121, 46, -30, -105, -262, -441, -620, -799, -977, -1156),
    (550, 476, 403, 329, 255, 180, 105, 30, -46, -121, -217, -395, -574, -753, -931, -1059, -1188),
    (455, 382, 308, 234, 161, 87, 13, -62, -137, -212, -350, -529, -687, -816, -944, -1073, -1201),
    (360, 287, 213, 139, 66, -8, -81, -155, -229, -305, -444, -572, -701, -829, -958, -1086, -1215),
    (266, 192, 118, 45, -29, -103, -176, -250, -321, -402, -496, -589, -714, -843, -971, -1100, -1228),
    (171, 97, 23, -50, -124, -196, -268, -339, -411, -501, -594, -688, -782, -875, -985, -1113, -1242),
    (76, 2, -71, -143, -214, -286, -357, -429, -506, -599, -693, -787, -880, -974, -1068, -1161, -1255),
    (-18, -90, -161, -233, -304, -376, -447, -518, -604, -698, -792, -885, -979, -1073, -1166, -1260, -1354),
    (-108, -179, -251, -322, -394, -465, -537, -609, -703, -797, -890, -984, -1078, -1171, -1265, -1359, -1452),
)


def level(x, d):
    a, b = min(15.999, max(0, (x + 16) / 2)), min(15.999, max(0, (d + 16) / 2))
    u, v = int(a), int(b)

    def row(j):
        return levels[j][u] * (1 - a + u) + levels[j][u + 1] * (a - u)

    return (row(v) * (1 - b + v) + row(v + 1) * (b - v)) * 0.001


# Concrete cylinders, five wheel stands and a removable sign foot.
for x, d in [(-13.86, 5.19), (-9.543, 8.78), (-5.491, 6.552), (-2.149, 5.042), (-0.979, 4.549), (3.427, 0.989)]:
    y = level(x, d)
    turned(x, y, d, [(-0.082, 0.209), (0.057, 0.258), (0.131, 0.293), (0.492, 0.313), (0.514, 0.297)], "a5a18e", 20)
    turned(x, y, d, [(0.157, 0.297), (0.22, 0.304)], "9e9989", 18)
    turned(x, y, d, [(0.513, 0.287), (0.522, 0.278)], "b9b19c", 18)
for i in range(5):
    x = 0.218 + i * 0.477
    y = level(x, 0.376)
    for u in [x - 0.053, x + 0.053]:
        path(
            [
                (u, y - 0.027, 0.45),
                (u, y + 0.207, 0.45),
                (u, y + 0.257, 0.39),
                (u, y + 0.361, 0.216),
                (u, y + 0.335, 0.183),
                (u, y + 0.039, 0.179),
            ],
            0.014,
            zinc,
        )
    box(x, y + 0.051, 0.34, 0.211, 0.041, 0.327, lead)
turned(2.609, 0.008, 0.937, [(-0.212, 0.188), (0.05, 0.184), (0.076, 0.133)], lead)
turned(2.609, 0.08, 0.937, [(-0.014, 0.042), (0.322, 0.031)], ink)
for i in range(3):
    u = 8.451 + i * 0.572
    y = level(u, -9.113)
    turned(u, y, -9.113, [(-0.15, 0.202), (0.168, 0.223), (0.633, 0.225), (0.716, 0.212), (0.744, 0.232)], blue, 12)
    for h in [0.262, 0.588, 0.745]:
        turned(u, y + h, -9.113, [(0, 0.239), (0.027, 0.237)], "26456a", 12)
turned(-13.8, 0.24, 4.43, [(-0.23, 0.063), (2.886, 0.059)], zinc, 9)
box(-13.8, 2.856, 4.431, 0.369, 0.513, 0.055, blue)
sign("P", -13.8, 2.861, 4.468, 0.233, 0.322, white)
finish("Racks")


def pave(x0, x1, d0, d1, e0, e1, c, h=0.032):
    n, m = ceil((x1 - x0) / 0.98), ceil(max(d1 - d0, e1 - e0) / 0.95)
    for j in range(n):
        for k in range(m):
            points = []
            for a, b in [(0, 0), (0, 1), (1, 1), (1, 0)]:
                t = (j + a) / n
                x = x0 + (x1 - x0) * t
                z = d0 * (1 - t) + e0 * t + ((d1 - d0) * (1 - t) + (e1 - e0) * t) * (k + b) / m
                points.append((x, level(x, z) + h, z))
            add(points, [(0, 1, 2), (2, 3, 0)], c)


# The cycle strip bends towards the north wall. Follow the surveyed
# kerb and keep the paving inside its boundary.
curb = [
    (-15.67, 14.86),
    (-8.48, 11.41),
    (-2.84, 8.82),
    (-1.49, 8.24),
    (-0.16, 7.61),
    (1.15, 6.93),
    (2.44, 6.2),
    (3.74, 5.41),
    (5.01, 4.57),
    (6.25, 3.68),
    (6.90, 3.19),
    (7.46, 2.75),
    (8.13, 2.05),
    (8.62, 1.54),
    (9.82, 0.36),
    (11.06, -0.77),
    (12.59, -2.08),
    (14.17, -3.32),
]


# Use the same offset on both sides of each bend so adjacent strips
# meet even through the tightest part of the curve.
def slope(a, b):
    return hypot(a[0] - b[0], a[1] - b[1]) / abs(a[0] - b[0])


for j, ((x, d), (u, z)) in enumerate(pairwise(curb)):
    factor = slope((x, d), (u, z))
    start = (factor + slope(curb[j - 1], (x, d))) * 0.5 if j else factor
    end = (factor + slope((u, z), curb[j + 2])) * 0.5 if j + 2 < len(curb) else factor
    if x < -5.868:
        lo = 0.39
    elif x < 2.92:
        lo = -0.11
    elif x < 6.498:
        lo = -3.594
    else:
        lo = -9.491
    pave(x, u, lo, d - 1.446 * start, lo, z - 1.446 * end, "79716b")
    for dy, h, c in [(0, 0.106, "605d5a"), (0.106, 0.212, "a38c7f"), (0.212, 1.446, "b77e73")]:
        pave(x, u, d - h * start, d - dy * start, z - h * end, z - dy * end, c, 0.041)
    n = ceil(hypot(u - x, d - z) / 1.308)
    for i in range(n):
        q = (i + 0.5) / n
        a = x + (u - x) * q
        b = d + (z - d) * q - 0.297 * (start * (1 - q) + end * q)
        p = len(vertices)
        box(0, -0.006, 0, 0.19, 0.021, 0.096, "e6d6c2")
        move(p, a, level(a, b) + 0.051, b, atan2(d - z, u - x))
pave(-5.867, 2.925, -0.055, 1.275, -0.055, 1.275, "817c77", 0.045)
pave(2.925, 6.497, -3.552, 0.086, -3.552, 0.086, "7b756e", 0.046)
pave(6.487, 6.901, -9.455, -0.417, -9.455, -0.417, "796f68", 0.045)
finish("Forecourt")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Nobelberg.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
