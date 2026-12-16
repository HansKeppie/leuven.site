"""Dorpstraat 151, Bertem.

blender -b --factory-startup --python cities/leuven/bake/argenta.py
"""

import sys
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(277)
brick, red, malt = "d7b783", "955444", "73483b"
alum, lead, zinc, white = "c2c7ca", "3a3941", "828a8d", "ebece9"
black, navy, stone, grout = "242326", "233043", "666364", "78777a"
mint, ink, apple, dark = "59a581", "18373a", "16774f", "124c3a"
east, left, glass, arch, right, west = -10.195, -4.367, 1.429, 4.186, 4.41, 10.837
under, deck, eave = 2.538, 2.973, 5.699


def line(u):
    return -0.577 + 0.14053 * u


def finish(kind, skew=False):
    # The road and the plot boundaries are not perpendicular. Skew
    # only street-facing parts. Keep the passage parallel to the plot.
    if skew:
        for i, (u, v, w) in enumerate(vertices):
            vertices[i] = (u, v - line(u), w)
    save("Argenta_" + kind)


def face(points, c):
    add(points, [list(range(len(points)))], c)


def wall(a, b, lo, hi, c, d=0, t=0.18):
    box((a + b) * 0.5, (lo + hi) * 0.5, d - t * 0.5, b - a, hi - lo, t, c)


def frame(x, y, d, w, h, b, t, c):
    for k in (-1, 1):
        box(x + k * (w - b) * 0.5, y, d, b, h, t, c)
        box(x, y + k * (h - b) * 0.5, d, w - 2 * b, b, t, c)


def railing(a, b, y, r, c):
    rod((a[0], y, a[1]), (b[0], y, b[1]), r, c, 7)


def pipe(x, d, lo, hi, c):
    rod((x, lo, d), (x, hi, d), 0.047, c)
    for y in (0.469, 2.311, 4.288):
        box(x, y, d, 0.108, 0.028, 0.102, zinc)


def soldier(a, b, y, h, c):
    n = round((b - a) / 0.085)
    w = (b - a) / n
    for i in range(n):
        box(a + w * (i + 0.5), y + h / 2, 0.006, w - 0.007, h, 0.017, rng.choice(c))


# The three panes stand on a split stone base. The last pier turns
# into the open drive. No shop door interrupts the street elevation.
wall(left, right, under, eave, brick)
for a, b in [(left, -4.051), (-0.703, -0.532), (1.21, glass), (arch, right)]:
    wall(a, b, -0.217, under, brick)
wall(east, left, -0.221, 5.404, red)
wall(right, west, -0.222, 5.482, malt)
finish("Brick", True)

for x, h, c in [(east, 5.404, red), (left, 5.716, brick), (right, 5.718, brick), (west, 5.482, malt)]:
    back = -10.312 if x in (right, left) else -9.162
    box(
        x + (0.067 if x in (east, left) else -0.067),
        (h - 0.26) / 2,
        (line(x) + back) / 2,
        0.134,
        h + 0.26,
        line(x) - back,
        c,
    )
# In the court the yellow brick steps down to the lower rear wing.
wall(left, glass, -0.243, 3.519, "b99a73", -10.211, 11.44)
wall(left, 2.346, -0.231, 3.271, "a89477", -21.618, 11.882)
wall(2.346, 6.531, -0.209, 3.178, "805044", -21.618, 2.814)
wall(4.41, west, -0.205, 5.473, malt, -9.133, 0.176)
wall(east, left, -0.231, 5.403, red, -9.161, 0.114)
wall(east, left, -0.227, 3.162, red, -9.124, 6.013)
box(5.831, 1.201, -15.52, 0.191, 2.702, 12.475, "774537")
box(5.103, 1.199, -9.322, 1.538, 2.701, 0.149, "7f5543")
wall(left, right, under, 5.72, "c0a475", -10.222, 0.09)
box(glass - 0.09, 1.348, -7.632, 0.18, 2.77, 5.36, "c7a576")
box(4.295, 1.239, -9.891, 0.227, 2.789, 1.1, malt)
finish("Arcade")

# Rough white brick, a ribbed soffit and the grey plinth from the
# oblique photographs. The open strip reaches daylight at the back.
box(4.291, 1.245, -4.993, 0.21, 2.669, 9.97, "ecede8")
finish("Lime")
box(4.177, 0.198, -4.993, 0.03, 0.35, 9.97, stone)
face(
    [
        (glass, under, line(glass) - 0.025),
        (arch, under, line(arch) - 0.025),
        (arch, under, -10.312),
        (glass, under, -10.312),
    ],
    "dddcd3",
)
for i in range(22):
    x = 1.48 + i * 0.126
    f = line(x) - 0.037
    box(x, 2.533, (f - 10.288) * 0.5, 0.011, 0.016, 10.288 + f, "aaa89f")
for d in (-1.229, -4.822, -8.768):
    box(2.825, 2.51, d, 0.338, 0.038, 0.181, zinc)
    box(2.825, 2.486, d, 0.3, 0.012, 0.142, white)
for i, col in enumerate((stone, lead, alum, "344239", zinc)):
    d = -2.461 + i * 0.403
    box(4.064, 1.204, d, 0.228, 0.341 if i != 0 else 0.573, 0.387, col)
    box(3.947, 1.268, d, 0.014, 0.028, 0.241, black)
    box(3.945, 1.199, d, 0.017, 0.05, 0.106, white)
box(4.148, 1.76, -1.082, 0.071, 0.588, 0.836, stone)
box(4.101, 1.757, -1.082, 0.024, 0.319, 0.313, lead, 0)
# Beyond the court, a closed grey garage door.
wall(2.473, 5.53, 0.152, 2.655, lead, -21.559, 0.064)
for i in range(12):
    box(4.002, 0.274 + 0.197 * i, -21.517, 2.917, 0.19, 0.031, "afa89e")
box(5.829, 2.581, -15.52, 0.245, 0.068, 12.475, grout)
finish("Passage")


def logo(x, y, d, size, c):
    # Split apple and leaf. Draw each slice separately to keep the
    # diagonal gaps clear on both light and dark backgrounds.
    for pts in [
        [(-0.44, 0.15), (-0.39, 0.24), (-0.3, 0.28), (-0.14, 0.28), (-0.438, -0.061)],
        [(-0.411, -0.16), (-0.017, 0.28), (0.238, 0.28), (-0.32, -0.354)],
        [
            (-0.243, -0.429),
            (0.337, 0.236),
            (0.407, 0.167),
            (0.433, 0.063),
            (0.433, -0.045),
            (-0.022, -0.55),
            (-0.155, -0.523),
        ],
        [(0.103, -0.55), (0.41, -0.204), (0.36, -0.353), (0.26, -0.486)],
        [(-0.069, 0.368), (0.12, 0.599), (0.468, 0.599), (0.251, 0.368)],
    ]:
        face([(x + u * size, y + v * size, d) for u, v in pts], c)


def welcome(x, y, z, w):
    face(
        [(x - 0.44 * w, y + 0.44 * w, z), (x - 0.219 * w, y + 0.44 * w, z), (x - 0.44 * w, y + 0.301 * w, z)],
        apple,
    )
    sign("Welkom", x - 0.095 * w, y + 0.129 * w, z, 0.663 * w, 0.109 * w, ink)
    sign("bij Argenta", x + 0.016 * w, y - 0.036 * w, z, 0.872 * w, 0.141 * w, ink)


logo(0, 1.496, 0.01, 0.899, "353435")
move(0, 4.177, 0, -4.571, -pi / 2)
finish("Emblem")

# Turn the narrow frame, handle and transom onto the left wall of
# the drive. The welcome panel on the return faces the mailboxes.
for d, w in [(-1.69, 2.471), (-3.728, 1.103), (-4.575, 0.556)]:
    k = len(vertices)
    door = w == 1.103
    lo = 0.132 if door else 0.393
    y, h = (lo + 2.457) / 2, 2.457 - lo
    box(0, y, -0.134, w, h, 0.106, "68717a" if door else "75868a")
    frame(0, y, -0.048, w, h, 0.059, 0.089, lead if door else alum)
    box(0, 2.041, -0.052, w, 0.049, 0.099, alum)
    if door:
        box(0, 0.15, 0.018, w, 0.073, 0.169, zinc)
        rod((-0.36, 0.844, 0.062), (-0.36, 1.422, 0.062), 0.025, white)
        for t in (0.898, 1.365):
            rod((-0.36, t, -0.03), (-0.36, t, 0.062), 0.02, zinc)
        box(0.201, 1.608, -0.069, 0.266, 0.344, 0.019, white)
        for i in range(4):
            box(0.193, 1.733 - i * 0.044, -0.056, 0.181, 0.009, 0.009, stone)
        sign("151", 0, 2.257, -0.073, 0.223, 0.118, white)
    else:
        box(0, 0.196, -0.066, w, 0.425, 0.158, stone)
        box(0, 0.409, 0, w, 0.054, 0.148, zinc)
    if w > 2:
        box(-0.407, 1.207, -0.076, 1.329, 1.591, 0.012, "e0e5e6")
        welcome(-0.509, 1.439, -0.063, 0.944)
        box(0.281, 1.454, -0.052, 0.049, 1.926, 0.094, alum)
    move(k, glass, 0, d, pi / 2)
for d, w in [(-0.429, 0.178), (-3.052, 0.255), (-4.899, 0.131)]:
    box(glass - 0.09, 1.264, d, 0.18, 2.57, w, "caaf82")
box(1.319, 2.46, -2.628, 0.216, 0.157, 4.69, "c7ae83")
box(1.904, 0.111, -3.744, 0.976, 0.022, 1.235, "474441")
finish("Entrance")

# Upper lights, aluminium rails and diagonal film on the shop panes.
for x, w in [(-3.208, 1.686), (-1.534, 1.662), (0.339, 1.742)]:
    box(x, 1.446, -0.117, w, 2.069, 0.049, "9fbbbd")
windows = [
    (-3.945, -2.617, 4.413, 1.174, 2),
    (-2.617, -2.022, 4.066, 1.868, 1),
    (-2.022, -0.939, 4.413, 1.174, 2),
    (-0.514, 0.897, 4.413, 1.174, 2),
    (1.355, 3.798, 4.413, 1.174, 3),
    (-9.562, -7.389, 4.165, 1.296, 3),
    (-6.3, -4.97, 4.35, 0.963, 2),
    (-9.35, -7.052, 1.456, 1.42, 3),
    (4.91, 5.741, 4.214, 1.294, 1),
    (6.514, 9.981, 4.214, 1.294, 2),
    (6.545, 8.898, 1.46, 1.034, 3),
]
for a, b, y, h, n in windows:
    box((a + b) / 2, y, -0.036, b - a, h, 0.095, rng.choice(["7a889b", "687187", "8e96a4"]))
finish("Glass", True)
wall(left, glass, -0.254, 0.437, "524e4a")
for i in range(2):
    for j in range(10):
        a = max(left, left + j * 0.663 - i * 0.309)
        b = min(glass, left + (j + 1) * 0.663 - i * 0.309 - 0.008)
        if b > a:
            wall(
                a,
                b,
                0.006 + i * 0.214,
                0.211 + i * 0.214,
                rng.choice(["656467", "817771", "706d6d"]),
                0.016,
                0.031,
            )
for a, b in [(-4.051, -0.703), (-0.532, 1.21)]:
    frame((a + b) / 2, 1.446, -0.038, b - a, 2.068, 0.048, 0.077, alum)
    box((a + b) / 2, 1.941, -0.035, b - a, 0.056, 0.078, alum)
    box((a + b) / 2, 0.421, 0.028, b - a, 0.036, 0.149, zinc)
box(-2.367, 1.446, -0.041, 0.051, 2.061, 0.075, alum)
soldier(left, right, under, 0.208, ["c6af8a", "d6b990", "b5a080"])
box(0.947, 2.663, 0.035, 0.231, 0.197, 0.057, white)
sign("151", 0.947, 2.652, 0.068, 0.142, 0.08, ink)
finish("Frames", True)

# The door to the flat breaks the left group of windows.
for a, b, y, h, n in windows:
    x = (a + b) * 0.5
    m = lead if a < right else white
    frame(x, y, 0.031, b - a, h, 0.068, 0.095, m)
    for i in range(1, n):
        box(a + (b - a) * i / n, y, 0.036, 0.049, h, 0.096, m)
    box(x, y - h * 0.5 - 0.027, 0.039, b - a + 0.062, 0.063, 0.149, stone)
    if a < left:
        soldier(a, b, y + h * 0.5, 0.191, ["7f493b", "ac6355", "964d41"])
    elif a > right:
        count = round(h / 0.056) if n == 2 else 5
        for i in range(count):
            box(x, y + h / 2 - 0.046 - i * 0.055, 0.102, b - a - 0.064, 0.051, 0.035, "dbdcd8")
        if n == 2:
            box(x, y, 0.129, 0.143, h, 0.046, "6f5446")
            box(x, y, 0.154, 0.103, h, 0.022, "806456")
        if n == 3:
            for i in range(5):
                box(x, y + 0.117 - i * 0.117, 0.056, b - a - 0.15, 0.063, 0.027, "e9e9ea")
    else:
        soldier(a, b, y + h * 0.5, 0.167, ["b89873", "dbc18d", "c3ab84"])
        for j in range(n):
            if (j + n) % 3 and h < 2:
                box(a + (j + 0.5) * (b - a) / n, y, 0.016, (b - a) / n - 0.123, h - 0.138, 0.007, "b4b8c2")
pipe(left - 0.132, 0.072, -0.194, 5.411, lead)
pipe(east + 0.106, 0.068, -0.221, 5.412, zinc)
pipe(right - 0.082, 0.047, -0.098, under, lead)
# Separate front doors to the adjoining houses.
for x, w, c in [(-5.614, 1.177, "584d42"), (5.406, 0.961, "adb2a5"), (9.884, 0.991, "a4a69e")]:
    box(x, 1.151, 0.031, w, 2.286, 0.099, black)
    frame(x, 1.151, 0.093, w, 2.286, 0.068, 0.057, c)
    box(x, 1.108, 0.109, w - 0.139, 2.084, 0.038, c)
    if x < 0:
        box(x - 0.339, 1.216, 0.143, 0.273, 1.892, 0.041, lead)
        box(x, 0.043, 0.236, w, 0.173, 0.35, grout)
        for u in (-0.644, 0, 0.644):
            box(x + u, 2.4, 0.03, 0.138, 0.201, 0.106, "cec0ae")
    else:
        face([(x - 0.363, 2.101, 0.132), (x + 0.253, 2.101, 0.132), (x - 0.363, 1.454, 0.132)], navy)
        face([(x - 0.363, 0.135, 0.132), (x + 0.253, 0.135, 0.132), (x - 0.363, 0.782, 0.132)], black)
        for i in range(6):
            for k in (-1, 1):
                box(x, 1.161 + k * (0.066 + i * 0.121), 0.138, 0.893, 0.008, 0.009, "666865", k * 0.666)
        soldier(x - 0.511, x + 0.511, 2.298, 0.235, ["754c3a", "644636", "8c5646"])
    box(x + 0.302, 1.088, 0.16, 0.108, 0.043, 0.053, lead)
wall(right, west, 3.107, 3.17, "573831", 0.051, 0.08)
finish("Houses", True)

# Milky film and four tiny posters give way to a green triangle across
# two panes. Break at the mullions and leave the transom bar exposed.
for a, b in [(-4.001, -2.396), (-2.342, -0.746)]:
    wall(a, b, 0.482, 1.9, "b9c9c4" if a < -3 else "c4d2d3", -0.067, 0.011)
for i, x in enumerate((-3.724, -3.057, -1.944, -1.167)):
    frame(x, 1.443, -0.052, 0.269, 0.401, 0.009, 0.014, white)
    box(x, 1.443, -0.047, 0.25, 0.381, 0.013, ("305453", "334554", "557772", "546257")[i])
    for j in range(3):
        box(x - 0.022, 1.578 - 0.022 * j, -0.036, 0.123, 0.009, 0.007, white)
    box(x + 0.029, 1.401, -0.035, 0.119, 0.122, 0.009, "8aaca7", 0.595)
    box(x + 0.053, 1.308, -0.032, 0.094, 0.008, 0.009, white)
face([(-1.26, 0.48, -0.056), (-0.755, 0.48, -0.056), (-0.755, 0.92, -0.056)], mint)
face(
    [
        (-0.48, 0.487, -0.043),
        (1.172, 0.487, -0.043),
        (1.172, 2.426, -0.043),
        (0.705, 2.426, -0.043),
        (-0.48, 1.179, -0.043),
    ],
    "53a583",
)
for i, (t, w) in enumerate(
    [("Bankieren", 0.421), ("Verzekeren", 0.49), ("Lenen", 0.266), ("Sparen & beleggen", 0.811)]
):
    y = 1.664 - i * 0.142
    sign(t, 0.938 - w * 0.5, y, -0.032, w, 0.091 if i == 3 else 0.069, white)
    face([(0.989, y - 0.026, -0.031), (1.021, y, -0.031), (0.989, y + 0.026, -0.031)], ink)
finish("Film", True)

# The sign stands obliquely to the street, on two short feet.
for x in (-0.367, 0.367):
    box(x, -0.041, 0, 0.065, 0.19, 0.074, black)
    box(x, 1.009, 0, 0.117, 2.116, 0.156, alum)
box(0, 1.011, 0.023, 0.752, 2.108, 0.125, "d7dee0")
box(0, 1.72, 0.092, 0.742, 0.687, 0.012, white)
welcome(0.001, 1.706, 0.104, 0.641)
face([(-0.35, -0.026, 0.093), (0.361, -0.026, 0.093), (0.361, 0.631, 0.093)], apple)
logo(0.134, 0.219, 0.102, 0.136, white)
sign("ARGENTA", 0.142, 0.092, 0.108, 0.335, 0.066, white)
for i, (t, w) in enumerate(
    [("Bankieren", 0.246), ("Sparen & beleggen", 0.436), ("Verzekeren", 0.269), ("Lenen", 0.148)]
):
    y = 1.22 - i * 0.142
    sign(t, -0.129 + w * 0.5, y, 0.101, w, 0.055 if i == 1 else 0.043, ink)
    frame(-0.237, y, 0.097, 0.083, 0.073, 0.008, 0.009, dark)
    box(-0.218, y - 0.011, 0.106, 0.037, 0.039, 0.01, apple, 0.503)
move(0, -3.12, 0, -0.091, 0.605)
finish("Sign")

# Weathered steel balcony. Narrow white uprights, a dark continuous
# handrail, separate return rails and a fluted edge below the soffit.
wall(left + 0.019, right - 0.046, 2.802, deck, "757c86", 0.912, 1.004)
wall(left + 0.007, right - 0.04, 2.849, 2.897, "414758", 0.945, 0.042)
for t in range(41):
    box(-4.192 + t * 0.209, 2.793, 0.477, 0.015, 0.022, 0.777, "515660")
for a, b, n in [
    ((-4.248, 0), (-4.248, 0.859), 7),
    ((-4.248, 0.859), (4.32, 0.859), 76),
    ((4.32, 0.859), (4.32, 0), 7),
]:
    for y, r, c in [(3.001, 0.018, alum), (3.916, 0.021, lead)]:
        railing(a, b, y, r, c)
    for i in range(n + 1):
        x = a[0] + (b[0] - a[0]) * i / n
        d = a[1] + (b[1] - a[1]) * i / n
        box(x, 3.451, d, 0.024 if i % 19 else 0.04, 0.946, 0.027, "d7d4be" if i % 8 else zinc)
# Two white chairs tucked against the wall.
for x in (1.266, 3.926):
    box(x, 3.252, 0.337, 0.359, 0.035, 0.317, white)
    frame(x, 3.432, 0.176, 0.349, 0.329, 0.024, 0.021, white)
    for j in range(6):
        box(x - 0.123 + j * 0.049, 3.477, 0.178, 0.017, 0.19, 0.019, white)
    for s in (-1, 1):
        for k in (-1, 1):
            rod((x + 0.139 * s, 3.235, 0.337 + 0.1 * k), (x + 0.172 * s, deck, 0.337 + 0.141 * k), 0.013, white)
# White underside of the overhanging canopy.
wall(left - 0.064, right + 0.037, 5.64, 5.788, white, 0.467, 0.564)
wall(left - 0.064, right + 0.037, 5.774, 5.906, lead, 0.471, 0.513)
for i in range(61):
    box(-4.349 + i * 0.145, 5.633, 0.203, 0.013, 0.021, 0.488, "c7c3b4")
finish("Balcony", True)


def leaves(x, y, d, r, n):
    for i in range(n):
        a, b = rng.uniform(-pi, pi), rng.uniform(-1, 1)
        u = r * cos(a) * (1 - abs(b) * 0.828)
        v = r * sin(a) * (1 - abs(b) * 0.828)
        col = rng.choice(["4c6935", "6b8639", "658451", "889a49", "385327"])
        t = 0.089 if r > 0.353 else 0.063
        box(x + u, y + b * r, d + v, t, 0.019, t * 0.9, col, rng.uniform(-1.29, 1.29))


for x, h in [(-3.974, 0.622), (-3.368, 0.276), (-0.306, 0.399), (3.644, 0.2)]:
    d = 0.435
    turned(x, deck, d, [(0, 0.124), (0.196, 0.164), (0.222, 0.167)], "4c4442", 10)
    oval(x, deck + 0.221 + h / 2, d, 0.151, h / 2, 0.153, "4b6938", 7)
    leaves(x, deck + 0.22 + h * 0.659, d, 0.187, 18)
    if x < -3.58:
        for i in range(3):
            u = x + 0.083 * (i - 1)
            y = deck + h + 0.36 + 0.14 * i
            rod((x, deck + 0.221, d), (u, y, d), 0.008, "456a37", 6)
            oval(u, y, d, 0.083, 0.047, 0.061, "e6bb53", 6)
finish("Planters", True)

# A short front garden and a hedge stop before the lamp by the kerb.
for x, r, h in [
    (-4.084, 0.482, 1.212),
    (-3.72, 0.407, 0.896),
    (-9.624, 0.385, 1.285),
    (-9.02, 0.446, 0.719),
    (-7.948, 0.378, 0.762),
    (-7.144, 0.457, 0.677),
]:
    d = line(x) + 0.709
    oval(x, h * 0.37, d, r, h * 0.61, r * 0.863, "486137", 8)
    leaves(x, h * 0.59, d, r, 46)
for i in range(19):
    x = rng.uniform(-9.698, -6.887)
    d = line(x) + rng.uniform(0.716, 1.087)
    y = rng.uniform(0.396, 0.775)
    rod((x, -0.099, d), (x + 0.071, y, d), 0.009, "4e6432", 5)
    oval(x + 0.07, y, d, 0.044, 0.049, 0.043, rng.choice(["b75257", "ebbd4d", "e1d9c9"]), 5)
finish("Privet")
wall(-9.954, -6.695, -0.242, 0.119, red, 1.352, 0.15)
wall(-9.954, -6.695, 0.119, 0.176, stone, 1.384, 0.227)
box(-8.294, 0.346, 1.308, 3.235, 0.038, 0.033, alum)
for j in range(22):
    box(-9.875 + j * 0.142, 0.255, 1.312, 0.027, 0.169, 0.029, alum, 0.225)
for x in [-9.965, -6.709, -4.613]:
    box(x, 0.19, 1.265, 0.28, 0.742, 0.26, red)
    box(x, 0.569, 1.265, 0.319, 0.051, 0.32, alum)
box(-4.613, 0.331, 1.457, 0.267, 0.305, 0.129, white)
box(-4.613, 0.418, 1.531, 0.199, 0.026, 0.015, lead)
finish("Garden", True)


# Pavers follow the slight rise through the passage. This corner of
# the terrain rises about 13 mm per metre along the street.
def paving(x, d):
    return x, 0.036 + 0.01291 * x - 0.00654 * d, d


for i in range(12):
    a = left + (0.001 + (right - left) * i / 12)
    b = a + (right - left) / 12
    size = 1.418
    face(
        [
            paving(a, line(a) + 0.002),
            paving(b, line(b) + 0.002),
            paving(b, line(b) + size),
            paving(a, line(a) + size),
        ],
        "a19b93",
    )
for j in range(8):
    d = 0.135 + 0.169 * j
    for i in range(29):
        x = left + 0.011 + i * 0.302 + (j % 2) * 0.142
        if x + 0.298 > right:
            continue
        face(
            [
                (u, y + 0.005, v)
                for u, y, v in [
                    paving(x, line(x) + d),
                    paving(x + 0.296, line(x + 0.296) + d),
                    paving(x + 0.296, line(x + 0.296) + d + 0.158),
                    paving(x, line(x) + d + 0.158),
                ]
            ],
            rng.choice(["b7b0a7", "bab3ac", "afa89e"]),
        )
for a, b, c in [(glass, 1.773, "706f73"), (1.773, 3.584, "838283"), (3.584, arch, "666767")]:
    face([paving(a, line(a) + 0.011), paving(b, line(b) + 0.011), paving(b, -10.321), paving(a, -10.321)], c)
for i in range(3):
    x = 2.73 + i * 0.323
    x, y, d = paving(x, line(x) + 0.416)
    box(x, y + 0.004, d, 0.191, 0.012, 0.191, stone)
    for j in range(4):
        box(x - 0.052 + j * 0.036, y + 0.012, d, 0.014, 0.006, 0.135, lead)
finish("Footway")

# The middle roof is flat between two ridges. Shorter roofs cover
# the back wing and the garage beyond the daylight in the passage.
for a, b, y, z, e, c in [
    (left, right, 5.686, -10.312, 0.092, "5d6267"),
    (east, left, 3.16, -15.137, -9.141, "77736c"),
    (left, glass, 3.492, -21.65, -10.21, "5c6664"),
    (left, 2.346, 3.226, -33.5, -21.617, "858d7f"),
    (2.346, 6.531, 3.166, -24.432, -21.617, "68625f"),
]:
    start = len(vertices)
    box((a + b) * 0.5, y, (z + e) / 2, b - a, 0.126, e - z, c)
    for x in (a + 0.051, b - 0.051):
        box(x, y + 0.085, (z + e) / 2, 0.102, 0.094, e - z, lead)
    box((a + b) * 0.5, y + 0.085, z + 0.046, b - a, 0.094, 0.092, lead)
    if b == right:
        for i in range(start, len(vertices)):
            x, d, h = vertices[i]
            if d < 0:
                vertices[i] = (x, -line(x) + 0.017, h)
for j in range(4):
    for i in range(6):
        x = left + 0.633 + i * 0.946
        z = -11.443 - j * 1.773
        box(x, 3.617, z, 0.904, 0.066, 1.692, navy)
        box(x, 3.661, z, 0.874, 0.031, 1.651, "4a5967")
finish("FlatRoof")
for a, b, h, top, c, z, colour in [
    (east, left, 5.404, 7.752, red, -9.167, "9c5948"),
    (right, west, 5.482, 8.084, malt, -9.162, "5c5b52"),
]:
    peak = -4.771
    for x in (a, b):
        face([(x, h, line(x)), (x, top, peak), (x, h, z)], c)
    for g, t in [(line(a) + 0.171, line(b) + 0.171), (z - 0.126, z - 0.126)]:
        face([(a, h, g), (b, h, t), (b, top, peak), (a, top, peak)], colour)
        railing((a, g), (b, t), h, 0.083, lead if a < 0 else white)
        for j in range(1, 16):
            p = j / 16
            railing(
                (a, g * (1 - p) + peak * p), (b, t * (1 - p) + peak * p), h * (1 - p) + top * p, 0.016, colour
            )
    railing((a, peak), (b, peak), top, 0.061, colour)
box(5.2, 7.683, -3.84, 0.517, 1.759, 0.487, malt)
# A white gutter meets the end of the canopy.
railing((right, line(right) + 0.21), (west, line(west) + 0.21), 5.504, 0.088, white)
for x in (5.083, 5.313):
    box(x, 8.839, -3.84, 0.125, 0.644, 0.124, lead)
finish("Tile")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Argenta.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
