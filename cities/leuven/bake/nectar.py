"""Nectar at Janseniusstraat 10 with its paired house and the infill at 12.
blender -b --factory-startup --python cities/leuven/bake/nectar.py

Local metres. Positive z faces the street.
"""

import sys
from itertools import pairwise
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(293)
west, left, seam, east = -8.563, -3.056, 3.066, 9.751
cream, pearl, white = "f1eadb", "e2ddd6", "fffaf1"
carbon, iron, silver, bronze = "1f1b1b", "4f4b47", "bcb7af", "7c6d57"


def slab(a, b, low, high, z, depth, colour):
    box((a + b) / 2, (low + high) / 2, z, b - a, high - low, depth, colour)


def pane(a, b, low, high, z, colour):
    add([(a, low, z), (b, low, z), (b, high, z), (a, high, z)], [(0, 1, 2, 3)], colour)


def trail(path, radius, colour):
    for a, b in pairwise(path):
        rod(a, b, radius, colour, 6)


def plant(x, y, z, scale):
    s = scale
    turned(x, y, z, [(0, 0.094 * s), (0.124 * s, 0.122 * s), (0.136 * s, 0.126 * s)], "865539")
    turned(x, y, z, [(0.132 * s, 0.112 * s), (0.14 * s, 0.113 * s)], "504038")
    for j in range(24):
        a = j * 2.4
        ox, oz = s * cos(a), s * sin(a)
        k = rng.uniform(0.093, 0.195)
        mid = y + s * rng.uniform(0.18, 0.31)
        add(
            [
                (x, y + 0.129 * s, z),
                (x + k * 0.6 * ox - 0.038 * oz, mid, z + k * 0.6 * oz + 0.038 * ox),
                (x + k * ox, mid + s * rng.uniform(-0.11, 0.07), z + k * oz),
                (x + k * 0.6 * ox + 0.038 * oz, mid, z + k * 0.6 * oz - 0.038 * ox),
            ],
            [(0, 1, 2), (2, 3, 0)],
            rng.choice(["6c803c", "5c6e36", "8d9639"]),
        )


# Recesses have their own side walls. The lower step of each is in line
# with the base of its garage. The paving falls eastwards by twelve cm.
entries = [(-1.894, 1.928, 0.034, 1), (8.561, 1.988, -0.049, -1)]
gates = [(1.207, 3.016, 0.005), (5.117, 3.39, -0.029)]
grit = Random(10)
for a, b in [(left, -2.858), (-0.93, -0.301), (2.715, 3.422), (6.812, 7.567), (9.555, east)]:
    slab(a, b, -0.217, 2.827, -0.423, 0.97, "a59f99")
    for j in range(4):
        slab(a, b, -0.181 + 0.696 * j, 0.507 + 0.696 * j, 0.069, 0.061, rng.choice(["a09c98", "979694", "a8a39c"]))
    # Bush-hammered faces contrast with the smooth returns on each reveal.
    for i in range(round(844 * (b - a))):
        x, y = grit.uniform(a + 0.014, b - 0.014), grit.uniform(0.04, 2.717)
        r = grit.uniform(0.003, 0.013)
        add(
            [(x - r, y - r, 0.101), (x + 0.003, y + r, 0.101), (x + r, y - 0.004, 0.101)],
            [(0, 1, 2)],
            grit.choice(["c1bcb7", "797774", "7b7773"]),
        )
slab(left, east, 2.739, 3.087, -0.326, 1.03, "605957")
save("Nectar_Piers")

for x, w, h, facing in entries:
    l, r = x - w / 2, x + w / 2
    slab(l, r, -0.173, h, -0.252, 0.701, "bab5af")
    slab(l, r, h, h + 0.128, -0.507, 0.431, "6b6765")
    slab(l, r, h + 0.128, h + 0.159, -0.496, 0.471, "ada69a")
    box(x, h + 0.164, -0.344, 0.856, 0.011, 0.237, "535155")
    if facing == 1:
        box(x - 0.605, h + 0.005, -0.098, 0.574, 0.011, 0.343, "a48669")
        plant(x - 0.813, h + 0.159, -0.444, 0.74)
    # Bell, letter slot and cast figures on the reveal.
    slab(l, r, h + 0.159, 2.742, -0.825, 0.165, "76706a")
    for j in [-1, 1]:
        u = x + j * 0.689
        slab(u - 0.219, u + 0.219, h + 0.164, 2.733, -0.674, 0.113, cream)
        pane(u - 0.135, u + 0.135, h + 0.479, 2.576, -0.615, "736d5e" if j == facing else "584f42")
        if j == -facing:
            box(u, 1.351, -0.602, 0.199, 0.109, 0.016, "944136")
            box(u, 1.329, -0.591, 0.133, 0.012, 0.008, pearl)
    u = x - 0.86 * facing
    box(u, 1.259, -0.603, 0.087, 0.209, 0.029, bronze)
    box(u, 1.291, -0.581, 0.058, 0.026, 0.014, white)
    oval(u, 1.223, -0.576, 0.013, 0.013, 0.015, iron, 8)
    box(u, 1.023, -0.599, 0.054, 0.226, 0.024, iron)
    num = "10" if facing == 1 else "8"
    sign(
        num,
        x + (w / 2 - 0.003) * facing,
        1.919,
        -0.224,
        0.139 if facing == 1 else 0.076,
        0.128,
        carbon,
        -pi / 2 * facing,
    )
    box(x, 2.697, -0.335, w, 0.089, 0.836, silver)
save("Nectar_Steps")

for x, w, h, facing in entries:
    slab(x - 0.477, x + 0.477, h + 0.162, 2.695, -0.663, 0.107, cream)
    slab(x - 0.411, x + 0.411, h + 0.226, 2.629, -0.606, 0.037, pearl)
    for low, high in [(h + 0.498, 1.238 + h), (1.355 + h, 2.5)]:
        pane(x - 0.315, x + 0.315, low, high, -0.585, "57514b")
        for i in range(-2, 3):
            box(x + i * 0.126, (low + high) / 2, -0.567, 0.022, high - low, 0.033, cream)
        for y in [low, high]:
            box(x, y, -0.566, 0.67, 0.039, 0.037, white)
    box(x, 1.292 + h, -0.563, 0.67, 0.073, 0.047, cream)
    box(x, 0.386 + h, -0.574, 0.647, 0.103, 0.026, cream)
    for j in [-1, 1]:
        box(x + j * 0.33, 1.456 + h / 2, -0.565, 0.041, 2.064 - h, 0.041, white)
    u = x + facing * 0.34
    box(u, 1.268 + h, -0.536, 0.069, 0.163, 0.028, bronze)
    oval(u, h + 1.279, -0.476, 0.046, 0.048, 0.057, silver)
    rod((u, h + 1.294, -0.466), (u - 0.129 * facing, h + 1.294, -0.466), 0.019, iron)
    box(x + facing * 0.418, 1.178 + h, -0.574, 0.035, 0.057, 0.032, iron)
save("Nectar_Door")

# Four columns and three rows, including a buff replacement panel with
# rivets on the signed door. The windows are inset into the top leaf.
for x, w, h in gates:
    slab(x - w / 2, x + w / 2, h - 0.036, 2.726, -0.227, 0.079, "8e8279")
    slab(x - w / 2, x + w / 2, h - 0.129, h + 0.044, -0.068, 0.321, "999590")
    box(x, h + 0.067, -0.12, w, 0.079, 0.13, pearl)
    box(x, 2.681, -0.066, w, 0.059, 0.21, "b2aaa1")
    levels = [h + 0.107, h + 0.977, h + 1.812, 2.643]
    for k in range(4):
        u = x + (k - 1.5) * w / 4
        for j, (low, high) in enumerate(pairwise(levels)):
            patch = x < 3 and k == 1 and j == 0
            col = "ead3b4" if patch else ["e5e0dc", "ede7e3", "e2dcd7"][(k + j) % 3]
            box(u, (low + high) / 2, -0.165, w / 4 - 0.013, high - low - 0.011, 0.054, col)
            if patch:
                for i in range(12):
                    for s in [-1, 1]:
                        box(u - 0.33 + 0.06 * i, (low + high) / 2 + 0.4 * s, -0.133, 0.008, 0.008, 0.007, bronze)
            if j == 2:
                mid = (low + high) / 2
                box(u, mid, -0.136, 0.308, 0.304, 0.033, silver)
                box(u, mid, -0.114, 0.264, 0.26, 0.02, "424144")
                box(u, mid + 0.132, -0.099, 0.309, 0.031, 0.048, white)
                box(u, mid - 0.14, -0.098, 0.319, 0.025, 0.049, cream)
                for t in range(32):
                    px, py = rng.uniform(-0.114, 0.114), rng.uniform(-0.113, 0.113)
                    pane(u + px - 0.006, u + px + 0.006, mid + py - 0.006, mid + py + 0.006, -0.102, "68605c")
        for j in range(9):
            u0 = u + rng.uniform(-w / 8 + 0.067, w / 8 - 0.064)
            wid = rng.uniform(0.008, 0.066)
            pane(
                u0 - wid,
                u0 + wid,
                h + 0.107,
                h + 0.11 + rng.uniform(0.004, 0.024),
                -0.134,
                rng.choice(["998475", "b7a89d", "766856"]),
            )
    for s in [-1, 1]:
        box(x + s * (w / 2 - 0.011), 1.346, -0.087, 0.026, 2.612, 0.17, iron)
    box(x, h + 0.851, -0.122, 0.053, 0.173, 0.059, iron)
    oval(x, h + 0.945, -0.094, 0.019, 0.019, 0.033, "bda88b")
    rod((x, h + 0.866, -0.095), (x, h + 0.866, -0.023), 0.017, iron)
    rod((x - 0.069, h + 0.866, -0.023), (x + 0.069, h + 0.866, -0.023), 0.016, silver)
    box(x, h + 0.083, -0.022, 0.133, 0.03, 0.146, iron)
save("Nectar_Gate")

# Six amber cells and a hand-traced, typewriter-style lowercase word.
# Lines are ribbons so their weight survives the slant of the approaches.
sx = gates[0][0]
for k in range(3):
    for j in [0, 1]:
        u = sx + 0.173 + k * 0.205
        y = 1.647 - k * 0.118 - j * 0.236
        add(
            [(u + 0.131 * cos(i * tau / 6), y + 0.131 * sin(i * tau / 6), -0.13) for i in range(6)],
            [tuple(range(6))],
            "de9e37",
        )


def ink(points):
    for (a, b), (x, y) in pairwise(points):
        dx, dy = x - a, y - b
        f = 0.0072 / (dx**2 + dy**2) ** 0.5
        pts = []
        for u, v, p, q in [(a, b, -0.34, -1), (x, y, 0.34, -1), (x, y, 0.34, 1), (a, b, -0.34, 1)]:
            pts.append((sx + u + (p * dx - q * dy) * f, 1.418 + v + (p * dy + q * dx) * f, -0.121))
        add(pts, [(0, 1, 2, 3)], "191515")


def arc(x, y, rx, ry, start=0, end=2):
    return [(x + rx * cos(pi * t), y + ry * sin(pi * t)) for t in [start + (end - start) * i / 18 for i in range(19)]]


ink([(-0.58, 0.075), (-0.55, 0.075), (-0.55, -0.075)])
ink([(-0.58, -0.075), (-0.525, -0.075)])
ink([(-0.55, 0.043), *arc(-0.493, 0.03, 0.057, 0.047, 1, 0.0), (-0.436, -0.075)])
ink([(-0.463, -0.075), (-0.411, -0.075)])
ink([(-0.375, 0.004), *arc(-0.302, 0, 0.074, 0.076, 0, 1.74)])
ink(arc(-0.104, 0, 0.071, 0.076, 0.24, 1.78))
ink([(-0.105, 0.075), (-0.04, 0.075), (-0.04, 0.04)])
ink([(0.015, 0.07), (0.149, 0.07)])
ink([(0.061, 0.126), (0.061, -0.052), (0.087, -0.075), (0.122, -0.075), (0.16, -0.061)])
ink(arc(0.276, -0.031, 0.066, 0.044))
ink([(0.222, 0.07), (0.277, 0.077), (0.32, 0.063), (0.341, 0.038), (0.341, -0.075), (0.372, -0.075)])
ink([(0.406, 0.075), (0.47, 0.075), (0.47, -0.075)])
ink([(0.412, -0.075), (0.548, -0.075)])
ink([(0.47, 0.018), (0.519, 0.073), (0.561, 0.076), (0.587, 0.05)])
sign("Bijenteeltmaterialen", sx + 0.366, 1.049, -0.129, 0.595, 0.042, iron)
sign("Honingproducten", sx + 1.014, 1.049, -0.129, 0.529, 0.042, iron)
# Small type at left is suggested without asserting past contact details.
for i, columns in enumerate([[0.257, 0.122, 0.468], [0.419, 0.149], [0.501], [0.226]]):
    x = sx - 1.354
    for span in columns:
        for j in range(round(span / 0.018)):
            pane(
                x,
                x + rng.uniform(0.006, 0.016),
                1.835 - i * 0.094,
                1.835 - i * 0.094 + rng.uniform(0.014, 0.032),
                -0.129,
                "87786a",
            )
            x += 0.018
        x += 0.054

# A little bee in the fourth square light.
u = sx + 3 * gates[0][1] / 8
for i in [-1, 1]:
    oval(u + 0.023 + i * 0.017, 2.28, -0.088, 0.022, 0.038, 0.006, white, 8)
oval(u, 2.225, -0.084, 0.071, 0.044, 0.014, "f6b525")
for dx in [0.005, 0.039]:
    oval(u + dx, 2.225, -0.076, 0.012, 0.045, 0.011, carbon, 8)
oval(u - 0.055, 2.242, -0.072, 0.038, 0.037, 0.014, "ffc647", 8)
oval(u - 0.068, 2.251, -0.057, 0.006, 0.007, 0.006, carbon, 6)
trail([(u - 0.063, 2.269, -0.07), (u - 0.075, 2.302, -0.07), (u - 0.089, 2.301, -0.07)], 0.004, cream)
box(seam, 0.721, 0.107, 0.426, 0.276, 0.021, "bdb5ae")
sign("ARCHITECT", seam, 0.732, 0.121, 0.287, 0.046, "685f5b")
sign("1958", seam, 0.655, 0.121, 0.112, 0.039, "685f5b")
save("Nectar_Sign")

# The shared two-storey bay is faced in warm square panels. Keep
# the white cornice below the lowest sampled edge of the old roof.
sills = [3.78, 6.972]
bays = [(-2.219, 2.638), (3.511, 8.925)]
slab(left, east, 3.012, 10.107, 0.046, 0.386, "a89e8d")
slab(left, east, 2.962, 3.1, 0.068, 0.646, "c5baaa")
for a, b in [(left, -2.219), (2.638, 3.511), (8.925, east)]:
    for i in range(10):
        y = 3.046 + i * 0.696
        slab(a, b, y, y + 0.689, 0.269, 0.20, rng.choice(["e1d3c3", "d8caba", "d7c6ba"]))
for a, b in bays:
    mid = (a + b) / 2
    for level, y in enumerate(sills):
        for j in range(7):
            x = a + j * (b - a) / 7
            slab(
                x + 0.004,
                x + (b - a) / 7 - 0.004,
                y - 0.739,
                y - 0.012,
                0.27,
                0.198,
                rng.choice(["d9c8b7", "dfd1c5", "e1d5ca"]),
            )
            for k in range(11 if level == 0 else 4):
                u = x + 0.04 + rng.random() * 0.568
                length = rng.uniform(0.09, 0.55)
                add(
                    [(u, y - 0.022, 0.371), (u + 0.022, y - 0.022, 0.371), (u + 0.004, y - length, 0.371)],
                    [(0, 1, 2)],
                    "b4a799",
                )
        box(mid, y - 0.034, 0.34, b - a + 0.048, 0.09, 0.326, "aba399")
        box(mid, y + 2.406, 0.281, b - a, 0.082, 0.192, iron)
        box(mid, y + 2.355, 0.297, b - a, 0.079, 0.161, "dfd4ba")
        for j in range(7):
            x = a + j * (b - a) / 6
            box(x, y + 1.153, 0.304, 0.083, 2.308, 0.094, white)
            box(x, y + 1.153, 0.352, 0.021, 2.308, 0.013, silver)
        for up in [0.045, 2.292]:
            box(mid, y + up, 0.314, b - a, 0.074, 0.071, pearl)
    slab(a, b, 9.338, 10.107, 0.275, 0.189, "d2c1ac")
box(3.3475, 10.02, 0.244, 12.803, 0.111, 0.443, iron)
box(3.3475, 10.161, 0.311, 12.803, 0.203, 1.016, pearl)
box(3.3475, 10.238, 0.827, 12.803, 0.078, 0.043, "aca899")
box(-2.709, 9.923, 0.522, 0.345, 0.202, 0.274, "8d7059")
oval(-2.709, 9.886, 0.651, 0.044, 0.044, 0.025, carbon)
save("Nectar_Panels")

# Reflections on the alternating pleats. The two houses have
# slightly different curtains, drawn to different heights.
for a, b in bays:
    for level, y in enumerate(sills):
        for j in range(6):
            w = (b - a) / 6
            x = a + w * j
            low = y + 0.132 + (j % 2) * 0.025
            high = y + (1.796 if a < 0 else 1.265)
            pane(x, x + w, y, y + 2.366, 0.249, rng.choice(["505967", "586474", "606571"]))
            if j == 0 and level and a > 0:
                continue
            for k in range(10):
                u = x + k * w / 10
                palette = ["acaeae", "969b9e", "8895a4"] if a < 0 else ["8c8d89", "696961", "807d76"]
                add(
                    [
                        (u, low, 0.261),
                        (u + w / 10, low, 0.261),
                        (u + w / 10, high, 0.261),
                        (u + w / 20, high + 0.072, 0.261),
                        (u, high, 0.261),
                    ],
                    [(0, 1, 2, 3, 4)],
                    palette[k % 3],
                )
# The paired lights in the new house are offset one bay on the middle floor.
storeys = [0.074, 3.328, 6.36]
for i, y in enumerate(storeys):
    a = west + [1.827, 1.081, 1.856][i]
    for x in [a, a + 1.435]:
        pane(x + 0.078, x + 0.819, y + 0.092, y + 2.522, 0.106, "484759")
        pane(x + 0.078, x + 0.819, y + 0.092, y + 0.374, 0.107, "33313a")
save("Nectar_Glass")

for a, b in bays:
    for level, y in enumerate(sills):
        c = "909396" if level else "434742"
        box((a + b) / 2, y + 0.313, 0.508, b - a, 0.031, 0.034, c)
        box((a + b) / 2, y + 0.036, 0.474, b - a, 0.031, 0.026, c)
        for i in range(21):
            x = a + 0.053 + (b - a - 0.106) * i / 20
            trail(
                [
                    (x, y + 0.03, 0.476),
                    (x, y + 0.19, 0.586),
                    (x, y + 0.261, 0.594),
                    (x, y + 0.306, 0.549),
                    (x, y + 0.306, 0.496),
                ],
                0.009,
                c,
            )
        for x in [a + 0.03, b - 0.03]:
            box(x, y + 0.164, 0.493, 0.033, 0.315, 0.034, c)
box(2.259, 4.104, 0.367, 0.429, 0.534, 0.03, "262526")
sign("PLEASE BE", 2.274, 4.248, 0.387, 0.271, 0.039, white)
sign("Quiet", 2.259, 4.134, 0.387, 0.361, 0.128, white)
for x in [3.886, 6.047, 8.576]:
    plant(x, 3.797, 0.401, 1.12)
trail(
    [(left, 3.141, 0.387), (1.85, 3.133, 0.387), (2.544, 3.211, 0.387), (3.183, 3.117, 0.387), (east, 3.143, 0.387)],
    0.012,
    "383631",
)
for j in range(4):
    x = 2.372 + j * 0.245
    trail([(x + i * 0.032, 3.146 + 0.067 * sin(i * 0.27 + j), 0.4 + j * 0.013) for i in range(17)], 0.008, "252322")
save("Nectar_Rails")

# Number 12 is absent in the original tile. Close the gap along the
# surveyed outline, including the two changes of angle at the rear.
outline = [(west, 0), (-9.58, -17.12), (-3.89, -17.37), (-3.74, -14.34), (left, 0)]
points = [(x, y, z) for y in [-0.317, 9.508] for x, z in outline]
faces = [(i, (i + 1) % 5, (i + 1) % 5 + 5, i + 5) for i in range(5)]
add(points, faces + [(5, 6, 7, 8, 9)], "847f78")
for i, y in enumerate(storeys):
    a = west + [1.827, 1.081, 1.856][i]
    b = a + 1.435
    for l, r in [(west, a), (a + 0.897, b), (b + 0.897, left)]:
        slab(l, r, y - 0.121, y + 2.74, 0.073, 0.202, "bab8b5")
    for x in [a, b]:
        box(x + 0.4485, y + 1.265, 0.059, 0.897, 2.713, 0.062, "28272c")
        box(x + 0.4485, y + 0.008, 0.128, 0.923, 0.059, 0.256, carbon)
        if i == 2:
            plant(x + 0.461, y + 0.081, 0.122, 0.625)
        if i == 0:
            box(x + 0.445, y + 1.268, 0.112, 0.709, 0.068, 0.023, iron)
    slab(west, left, y + 2.635, y + 3.018, 0.032, 0.277, "d8d6d4")
    if i == 0:
        u = b - 0.264
        box(u, 0.807, 0.179, 0.379, 1.237, 0.042, carbon)
        box(u, 1.205, 0.204, 0.285, 0.321, 0.037, silver)
        for h in [0.989, 0.91, 0.573]:
            box(u, h, 0.21, 0.286, 0.043, 0.039, "686869")
        sign("12", u, 1.269, 0.229, 0.109, 0.081, "454044")
        box(a + 0.236, 1.804, 0.118, 0.283, 0.367, 0.021, "342f30")
        sign("Quiet", a + 0.238, 1.823, 0.131, 0.239, 0.088, white)
        box(a + 0.564, 1.826, 0.117, 0.286, 0.419, 0.021, "904143")
        for j in range(2):
            box(a + 0.563, 1.79 + 0.046 * j, 0.13, 0.177, 0.024, 0.004, cream)
        box(b + 0.107, 1.121, 0.132, 0.029, 0.238, 0.052, "585357")
slab(west, left, 9.368, 9.57, 0.097, 0.739, "d7d4cb")
box(west + 0.049, 4.739, 0.19, 0.081, 9.484, 0.109, iron)
sign("2016", -5.56, 9.188, 0.192, 0.477, 0.123, "8c7457")
for x, slant in [(west + 0.056, 0.0595), (left - 0.057, 0.048)]:
    box(x, 9.548, -8.591, 0.112, 0.156, 17.093, silver)
    # Match the slight skew of the plot by shearing both ends of this coping.
    for i in range(1, 9):
        u, v, w = vertices[-i]
        vertices[-i] = (u - v * slant, v, w)
box(-6.734, 9.548, -17.185, 5.668, 0.161, 0.161, silver)
for i in range(1, 9):
    u, v, w = vertices[-i]
    vertices[-i] = (u, v + (u + 6.734) * 0.0439, w)
save("Nectar_Infill")

# Grey running bond at the left return. Clip each row to the staggered
# pairs of windows, preserving the plain pale bands between storeys.
for i, y in enumerate(storeys):
    a = west + [1.827, 1.081, 1.856][i]
    b = a + 1.435
    for j in range(36):
        level = y - 0.104 + 0.076 * j
        for l, r in [(west, a), (a + 0.897, b), (b + 0.897, left)]:
            x = l
            while x < r:
                end = min(r, x + (0.181 if j % 2 and x == l else 0.378))
                if end - x > 0.012:
                    pane(
                        x + 0.003,
                        end - 0.003,
                        level,
                        level + 0.066,
                        0.176,
                        rng.choice(["c1bdb7", "c7c7c4", "b7b3b0", "b0aba3"]),
                    )
                x = end
save("Nectar_GreyBrick")

# Vine rooted against the join. Keep the lower leaves behind the
# face of the threshold and follow the downpipe to the upper eaves.
vine = -3.151
rod((vine, -0.072, 0.228), (vine, 9.617, 0.228), 0.042, "605856")
for j in range(5):
    trail([(vine + 0.163 * sin(j + i * 0.54), i * 0.171, 0.243 + j * 0.011) for i in range(52)], 0.009, "665339")
for u, v, drop in [(-3.184, 2.992, 1.78), (-3.125, 7.143, 1.439)]:
    trail(
        [(u, v, 0.235), (u - 0.701, v + 0.219, 0.224), (u - 0.849, v - 0.147, 0.245), (u - 0.776, v - drop, 0.267)],
        0.009,
        "766346",
    )
for i in range(1986):
    y = rng.uniform(0.086, 8.481)
    spread = 0.182 + 0.091 * sin(y * 2)
    x = vine + rng.uniform(-spread, spread)
    if i % 10 == 0:
        x = vine + rng.uniform(-0.864, -0.718)
        y = rng.uniform(1.193, 3.206) + (4.183 if i % 20 else 0)
    z = rng.uniform(0.198, 0.415)
    size = rng.uniform(0.046, 0.124)
    add(
        [
            (x - size * 0.69, y, z),
            (x, y + size * 0.36, z + 0.029),
            (x + size * 0.65, y, z),
            (x + 0.012, y - size, z + 0.036),
        ],
        [(0, 1, 2), (2, 3, 0)],
        rng.choice(["505e2e", "6d7332", "73863c", "536c31", "87964b", "393f28"]),
    )
save("Nectar_Privet")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Nectar.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
