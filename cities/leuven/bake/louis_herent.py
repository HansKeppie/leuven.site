"""Louis Delhaize in Herent, Kouterstraat 29.

blender -b --factory-startup --python cities/leuven/bake/louis_herent.py
"""

import sys
from itertools import pairwise
from math import atan2, cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from display_bicycle import bicycle, ring

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(303)
ivory, trim, ash, stone = "fcfbf3", "e2e0db", "b5b2ae", "929394"
mortar, warm, wood, slate = "c8c8c4", "eceae6", "a17a5b", "383943"
iron, silver, night, glass = "525157", "bbbdbd", "292932", "87a5b5"
green, leaf, lime, red = "15594c", "639741", "b6d247", "cd1948"
honey, orange, olive, blue = "edbc63", "d58132", "466339", "445474"
left, right = -4.47, 8.06
side = -atan2(45.36, 24.35)
# Incised panels below the first balcony. The southwest return is
# angled away from the door. The court turns sharply on the right.
return_angle = -1.465
wing = (11.662, 0, 5.164, 0.288)


def wall(a, b, base, top, z, depth, c):
    box((a + b) / 2, (base + top) / 2, z - depth * 0.5, b - a, top - base, depth, c)


def frame(x, y, d, w, h, b, t, c):
    for k in (-1, 1):
        box(x + k * (w - b) / 2, y, d, b, h, t, c)
        box(x, y + k * (h - b) / 2, d, w - 2 * b, b, t, c)


def panel(a, b, y0, y1, d, c):
    add([(a, y0, d), (b, y0, d), (b, y1, d), (a, y1, d)], [(0, 1, 2, 3)], c)


def timber(a, b, y0, y1, d, n):
    step = (b - a) / n
    wall(a, b, y0, y1, d - 0.026, 0.074, "6b594b")
    for j in range(n):
        col = rng.choice(["a58368", "bb9679", "c6a487", "aa8668", "b39073"])
        box(a + step * (0.5 + j), (y0 + y1) / 2, d, step - 0.005, y1 - y0, 0.064, col)


# Concrete frame and the paired balcony recesses. Keep the existing
# roof over the replacement elevation.
wall(left, -3.69, -0.39, 7.535, 0.058, 3.737, trim)
wall(1.206, 2.016, -0.39, 2.928, 0.058, 0.619, trim)
wall(3.094, 3.912, 3.527, 6.627, 0.038, 2.229, trim)
wall(7.885, right, 2.93, 6.607, 0.034, 2.496, mortar)
wall(left, right, 2.925, 3.541, 0.078, 3.643, "dad8d4")
wall(left, right, 6.527, 7.537, 0.084, 3.855, trim)
for x in [-0.159, 3.521]:
    box(x, 7.019, 0.089, 0.009, 0.972, 0.012, ash)
wall(-3.696, 1.207, -0.372, 0.072, 0.077, 0.494, ash)
wall(2.012, right, -0.447, 0.018, 0.023, 0.34, stone)
wall(2.012, right, 0.018, 2.93, -0.161, 0.161, slate)
wall(-5.178, 7.904, 3.494, 6.552, -2.16, 0.128, iron)
wall(-5.179, 7.911, 0, 2.932, -3.634, 0.075, "807466")
# Third balcony over bicycle storage in the adjacent wing.
start = len(vertices)
for k in [-1, 1]:
    box(2.066 * k, 3.293, 0.001, 0.293, 7.177, 0.387, mortar)
wall(-2.154, 2.154, 2.912, 3.534, 0.149, 2.572, trim)
wall(-2.154, 2.154, 6.182, 6.979, 0.118, 2.528, mortar)
wall(-2.156, 2.156, 3.517, 6.21, -1.991, 0.291, iron)
wall(-2.151, 2.151, -0.368, 2.97, -2.22, 0.192, slate)
for s in (-1, 1):
    box(2.088 * s, 3.336, -1.161, 0.231, 6.788, 2.439, trim)
move(start, *wing)
save("LouisHerent_Beams")

# Thin, light bricks on both returns. Lay the wall in three parts
# so the southwest corner advert has a dark reveal around it.
bays = [-9.642, -7.029, -4.142]
start = len(vertices)
wall(-13.299, -0.047, -0.421, 7.527, 0.106, 0.227, mortar)
move(start, left, 0, 0, side)
start = len(vertices)
wall(-0.034, 5.756, -0.427, 6.988, 0.099, 0.232, mortar)
wall(-0.021, 5.662, 6.967, 7.039, 0.146, 0.356, trim)
move(start, right + 0.078, 0, -0.076, return_angle)
save("LouisHerent_Brick")

start = len(vertices)
wall(-13.283, -0.072, 7.21, 7.559, 0.139, 0.249, trim)
for j, u in enumerate(bays):
    for y, h in [(1.483 if j != 2 else 1.322, 2.132 if j != 2 else 2.419), (5.356, 2.54)]:
        frame(u, y, 0.186, 1.317, h, 0.081, 0.153, iron)
        box(u, y, 0.189, 0.036, h - 0.111, 0.06, stone)
        box(u, y - h * 0.5, 0.221, 1.459, 0.062, 0.254, silver)
    if j != 1:
        for i, k in enumerate([-1, 1]):
            u2 = u + k * 0.313
            box(u2, 1.416, 0.172, 0.577, 2.04 if j == 0 else 2.229, 0.029, "53545b")
            if i == 0:
                sign("Vers", u2, 1.914, 0.207, 0.396, 0.122, ivory)
            else:
                sign("Lekker", u2, 1.149, 0.207, 0.43, 0.115, ivory)
for u in [-2.417, -8.246]:
    rod((u, 2.426, 0.107), (u, 2.426, 0.224), 0.126, stone, 14)
    rod((u, 2.426, 0.224), (u, 2.426, 0.227), 0.091, iron, 14)
move(start, left, 0, 0, side)
start = len(vertices)
wall(2.076, 3.537, 0.018, 2.4, 0.155, 0.037, slate)
wall(5.613, 5.786, -0.24, 6.966, 0.069, 0.939, mortar)
frame(2.806, 1.232, 0.177, 1.437, 2.404, 0.086, 0.084, "666467")
for i in range(13):
    box(2.804, 0.157 + 0.169 * i, 0.188, 1.267, 0.156, 0.036, "403b3b")
box(3.271, 0.991, 0.254, 0.035, 0.293, 0.051, stone)
move(start, right + 0.078, 0, -0.076, return_angle)
save("LouisHerent_Return")

# Automatic door between two fixed lights, narrow transom above.
frame(-1.243, 1.498, -0.103, 4.876, 2.856, 0.047, 0.142, "918779")
frame(-1.253, 1.402, -0.055, 3.211, 2.515, 0.081, 0.126, "aaa495")
wall(-2.861, 0.349, 2.545, 2.722, -0.015, 0.113, ash)
for u in (-2.016, -0.491):
    box(u, 2.806, -0.016, 0.098, 0.214, 0.087, ash)
for i in range(4):
    x = -2.791 + 0.38 + i * 0.764
    frame(x, 1.307, -0.057 + (0.036 if i in (0, 3) else 0), 0.764, 2.417, 0.044, 0.058, "afa691")
    box(x, 1.253, -0.019, 0.739, 0.04, 0.055, ash)
    box(x, 0.159, -0.008, 0.742, 0.106, 0.091, ash)
box(-1.254, 2.457, 0.028, 0.236, 0.065, 0.092, night)
box(1.631, 1.406, 0.173, 0.322, 0.389, 0.24, "898679")
box(1.631, 1.523, 0.309, 0.288, 0.053, 0.041, iron)
for x in [-3.675, 1.132]:
    box(x, 1.461, -0.041, 0.039, 2.793, 0.073, iron)
box(-1.239, 0.066, -0.669, 3.372, 0.039, 1.014, "443e3d")
save("LouisHerent_Door")

# Timber panel between the entrance and the two picture windows.
timber(2.016, 3.968, 0.027, 2.924, -0.014, 32)
for x in [3.986, 6.014, 8.029]:
    box(x, 1.472, 0.016, 0.063, 2.913, 0.149, iron)
wall(4.008, 8.018, 0.015, 2.911, -0.044, 0.045, "424048")
wall(4.008, 8.018, 2.463, 2.883, -0.016, 0.032, lime)
start = len(vertices)
timber(-1.931, 1.927, -0.301, 2.908, -2.136, 43)
move(start, *wing)
save("LouisHerent_Timber")

start = len(vertices)
for k, u in enumerate(bays):
    box(u, 5.347, 0.159, 1.241, 2.48, 0.033, glass)
move(start, left, 0, 0, side)
for a, b in [(-3.651, 2.788), (3.948, 7.87)]:
    box((a + b) / 2, 4.95, -2.011, b - a, 2.736, 0.047, glass)
start = len(vertices)
box(0, 4.811, -1.855, 3.961, 2.554, 0.027, glass)
move(start, *wing)
save("LouisHerent_Glass")


# Balconies sit behind a continuous rail with slim panel joints.
def rail(a, b, h=6.413, depth=1.957):
    box((a + b) / 2, 4.611, 0.013, b - a, 0.047, 0.046, silver)
    n = round((b - a) / 1.31)
    for i in range(n + 1):
        box(a + i * (b - a) / n, 4.056, 0.011, 0.025, 1.083, 0.028, silver)
    frame((a + b) / 2, (h + 3.536) / 2, -depth, b - a, h - 3.54, 0.065, 0.114, night)
    for i in range(1, 4):
        box(a + (b - a) * i / 4, (h + 3.536) / 2, -depth, 0.074, h - 3.55, 0.091, night)
    box((a + b) / 2, h + 0.012, -0.912, 0.442, 0.052, 0.341, night)
    box((a + b) / 2, h - 0.019, -0.912, 0.327, 0.019, 0.212, ash)


rail(-3.671, 3.051, 6.508)
rail(3.964, 7.991, 6.508)
start = len(vertices)
rail(-1.929, 1.929, 6.168, 1.796)
move(start, *wing)
for x in [2.713, 6.886]:
    for k in (-1, 1):
        for i in range(5):
            box(x + i * 0.17 - 0.34, 4.791, -1.509, 0.029, 1.454, 0.036, "533f34", k * 0.471)
save("LouisHerent_Rails")

for a, b in [(-3.669, -2.854), (-2.844, 0.34), (0.351, 1.176)]:
    panel(a, b, 0.094, 2.911, -0.085, glass)
for a, b in [(-3.66, 3.09), (3.948, 7.952)]:
    panel(a, b, 3.542, 4.611, 0.006, glass)
start = len(vertices)
panel(-1.94, 1.94, 3.542, 4.606, 0.006, glass)
move(start, *wing)
start = len(vertices)
for x in bays:
    panel(x - 0.627, x + 0.627, 4.075, 5.157, 0.244, glass)
move(start, left, 0, 0, side)
save("LouisHerent_Screen")


def plant(x, y, d, height):
    r = 0.132 * height
    turned(
        x,
        y,
        d,
        [(0, r), (0.217 * height, r * 1.387), (0.246 * height, r * 1.362)],
        rng.choice([wood, "764739", ivory, iron]),
        9,
    )
    for j in range(5):
        a, b = x + r * sin(2.51 * j), d + r * cos(2.51 * j)
        h = y + rng.uniform(0.433, 0.821) * height
        rod((x, y + 0.201 * height, d), (a, h, b), 0.007, "60452d", 4)
        oval(a, h, b, r * 0.481, 0.143 * height, 0.078 * height, rng.choice([olive, "74914e", "6c8037"]), 6)
        if height < 0.547:
            oval(
                a, h + height * 0.142, b, r * 0.558, r * 0.486, r * 0.617, rng.choice(["fcdbd2", red, ivory]), 5
            )


for i, h in enumerate([0.781, 0.512, 0.434, 0.395, 0.462, 0.454, 0.368, 0.311, 0.489, 0.521, 0.774, 1.251]):
    plant(-3.342 + i * 0.549, 3.553, -0.394, h)
for x in [-1.219, 4.528]:
    box(x, 4.224, -1.131, 1.052, 0.064, 0.701, wood)
    for k in [-1, 1]:
        box(x + k * 0.412, 3.881, -1.12, 0.048, 0.719, 0.049, slate)
        box(x + k * 0.826, 3.966, -1.098, 0.431, 0.057, 0.463, night)
        box(x + k * 0.998, 4.144, -1.098, 0.051, 0.365, 0.458, iron)
for i in range(4):
    box(7.044, 3.676 + i * 0.351, -0.921, 1.254, 0.05, 0.444, iron)
    plant(7.16, 3.71 + i * 0.351, -0.934, 0.415)
save("LouisHerent_Balcony")

# Suggested stock seen beyond the automatic doors.
wall(-4.547, 1.638, 0, 0.066, 0.015, 3.819, "8a8377")
wall(-4.536, -4.452, 0.064, 2.926, -0.22, 3.378, stone)
wall(1.279, 1.358, 0.029, 2.926, -0.227, 3.38, ash)
for x in [-3.096, -1.538, 0.049]:
    box(x, 1.046, -3.47, 1.479, 2.041, 0.087, slate)
    for k in range(5):
        box(x, 0.227 + k * 0.378, -3.274, 1.532, 0.056, 0.473, "927d65")
        for j in range(7):
            a = x - 0.609 + 0.201 * j
            col = rng.choice([leaf, orange, honey, "823d34", "446c9b", red, ivory])
            if k % 2:
                turned(
                    a,
                    0.257 + k * 0.378,
                    -3.217,
                    [(0, 0.068), (0.169, 0.071), (0.228, 0.03), (0.287, 0.03)],
                    col,
                    7,
                )
                turned(a, 0.307 + k * 0.378, -3.217, [(0, 0.072), (0.086, 0.072)], ivory, 7)
            else:
                box(a, 0.385 + k * 0.378, -3.217, 0.161, 0.253, 0.193, col)
                box(a, 0.394 + k * 0.378, -3.112, 0.116, 0.063, 0.02, ivory)
for k, x in enumerate([-3.187, 0.561]):
    for i in range(3):
        h = 0.403 + i * 0.427
        box(x, h, -1.347, 1.205, 0.139, 0.627, wood)
        box(x, h - 0.16, -1.452, 1.079, 0.299, 0.297, "583f32")
        for j in range(7):
            oval(
                x - 0.491 + j * 0.157,
                h + 0.131,
                -1.113,
                0.09,
                0.092,
                0.103,
                [red, leaf, orange][(k + i) % 3],
                7,
            )
save("LouisHerent_Shelves")
for d in (-0.793, -1.974, -2.979):
    box(-1.321, 2.775, d, 4.133, 0.049, 0.103, "fffaef")
save("LouisHerent_Led")


# Two-line mark and directory plaque on the timber panel.
def mark(x, y, d, w):
    box(x, y, d, w, w, 0.013, green)
    box(x, y + w * 0.427, d + 0.011, w * 0.226, w * 0.123, 0.014, red)
    sign("1875", x, y + w * 0.428, d + 0.02, w * 0.166, w * 0.066, ivory)
    sign("louis", x, y + 0.146 * w, d + 0.01, 0.513 * w, 0.191 * w, ivory)
    sign("delhaize", x, y - 0.091 * w, d + 0.01, 0.862 * w, 0.181 * w, ivory)
    for j, col in enumerate([leaf, lime]):
        add(
            [
                (x + w * a, y + w * b, d + 0.012 + j * 0.002)
                for a, b in [
                    (-0.5, -0.498),
                    (-0.5, -0.327 - 0.08 * j),
                    (0.5, -0.198 - 0.069 * j),
                    (0.5, -0.26 - 0.069 * j),
                ]
            ],
            [(0, 1, 2, 3)],
            col,
        )


def upward(word, x, y, d, w, h, col=ivory):
    start = len(vertices)
    sign(word, 0, 0, d, w, h, col)
    for i in range(start, len(vertices)):
        a, b, c = vertices[i]
        vertices[i] = (x - c, b, y + a)


box(2.982, 1.884, 0.091, 1.261, 1.172, 0.119, lime)
mark(2.982, 2.272, 0.174, 1.036)
sign("Herent", 2.982, 1.535, 0.158, 0.647, 0.131, ivory)
for z in [0.065, 0.081, 0.099]:
    sign("29", 1.615, 2.174, z, 0.424, 0.328, slate)
sign("29", -0.111, 2.171, -0.002, 0.383, 0.252, ivory)
upward("louis delhaize", -2.238, 1.342, -0.006, 1.954, 0.194)
for i in range(5):
    box(-0.103, 1.819 - 0.056 * i, -0.003, 0.39 - i * 0.031, 0.016, 0.018, ivory)
sign("Ontbijt", 6.699, 2.224, 0.007, 0.938, 0.168, ivory)
sign("Lunch", 6.864, 1.384, 0.007, 0.905, 0.163, ivory)
sign("Avond", 6.969, 0.534, 0.007, 1.026, 0.167, ivory)
save("LouisHerent_Letters")


# Original coloured relief in place of product photography.
def disk(x, y, d, r, col):
    rod((x, y, d), (x, y, d + 0.005), r, col, 26)


def pastry(x, y, d, r, angle):
    # Follow the bend of the roll and taper each fold into its tip.
    for i in range(45):
        u = (i - 22) / 22
        t = u * 1.334
        a = 0.842 * r * sin(t)
        b = r * (0.429 * cos(t) - 0.319)
        h = (1 - abs(u) ** 1.39) * (0.502 + 0.067 * sin(1.197 * i)) + 0.051
        for offset, scale, col, z in [
            (0, 1, "8c4025", 0),
            (0.032, 0.794, "c6652d", 0.001),
            (0.081, 0.496, "dd8a43", 0.002),
            (0.135, 0.161, "fbc578", 0.003),
        ]:
            v = b + offset * h * r
            box(
                x + a * cos(angle) - v * sin(angle),
                y + a * sin(angle) + v * cos(angle),
                d + i * 0.00029 + z,
                0.096 * r,
                h * r * scale,
                0.004,
                col,
                angle - 0.586 * t,
            )


def breakfast(x, y, d, r):
    disk(x, y, d, r, trim)
    disk(x, y, d + 0.008, r * 0.921, "dbc6a0")
    for i in range(64):
        t = i * 2.396
        rho = r * 0.797 * (i / 64) ** 0.5
        col = (
            rng.choice(["423852", "5e578e", "4c4356"])
            if t % 6.283 < 2.1
            else rng.choice([ivory, orange, honey, "d5ae79"])
        )
        if 3.481 < t % 6.283 < 4.983:
            col = rng.choice(["ac2f27", "f39b66", "dd4823"])
        rod(
            (x + rho * cos(t), y + rho * sin(t), d + 0.019),
            (x + rho * cos(t), y + rho * sin(t), d + 0.022 + i * 0.0004),
            r * rng.uniform(0.074, 0.141),
            col,
            7,
        )


disk(4.683, 0.885, -0.009, 0.677, ivory)
disk(4.683, 0.885, 0.003, 0.608, ash)
pastry(4.712, 1.076, 0.042, 0.639, -0.303)
pastry(4.603, 0.674, 0.063, 0.563, -0.296)
breakfast(5.454, 1.928, 0.014, 0.491)
breakfast(5.582, 0.656, 0.016, 0.351)
disk(4.414, 2.099, 0.003, 0.283, trim)
disk(4.414, 2.099, 0.017, 0.24, "994833")
ring(4.667, 2.108, 0.019, 0.082, 0.022, ivory, count=12)
# Chalk croissant and cutlery beside two plates.
for a, b in pairwise(
    [
        (-0.226, -0.093),
        (-0.193, 0.016),
        (-0.107, 0.087),
        (0, 0.12),
        (0.107, 0.087),
        (0.193, 0.016),
        (0.226, -0.093),
        (0.114, -0.024),
        (0.031, -0.018),
        (-0.095, -0.027),
        (-0.226, -0.093),
    ]
):
    rod((6.72 + a[0], 1.861 + a[1], 0.023), (6.72 + b[0], 1.861 + b[1], 0.023), 0.012, ivory, 5)
for i in [-2, -1, 0, 1, 2]:
    box(6.72 + 0.069 * i, 1.899 - 0.012 * i * i, 0.024, 0.016, 0.122 - 0.016 * abs(i), 0.013, ivory, 0.23 * i)
for rad in [0.151, 0.119]:
    ring(6.759, 0.958, 0.017, rad, 0.008, ivory, count=17)
for u in [6.537, 6.972]:
    box(u, 0.932, 0.021, 0.022, 0.274, 0.013, ivory)
for k in [-1, 0, 1]:
    box(6.537 + k * 0.022, 1.068, 0.022, 0.011, 0.094, 0.012, ivory)
box(6.972, 1.047, 0.021, 0.043, 0.144, 0.012, ivory)
start = len(vertices)
panel(-7.627, -6.431, 0.526, 2.475, 0.213, "703a32")
breakfast(-7.029, 1.95, 0.236, 0.48)
for j in range(5):
    u = -7.408 + j * 0.202
    box(u, 0.814, 0.234 + 0.002 * j, 0.151, 0.472, 0.012, "b67a46" if j % 2 else red, 0.178)
    for k in range(4):
        box(u, 0.704 + 0.073 * k, 0.273, 0.129, 0.013, 0.012, honey, -0.271)
    oval(u, 1.252, 0.251, 0.108, 0.099, 0.034, olive if j % 2 else orange, 6)
box(-7.029, 1.509, 0.295, 0.052, 2.086, 0.072, stone)
move(start, left, 0, 0, side)
save("LouisHerent_Prints")


# Short red lottery banner and green shop banner by the path.
def ground(u, d):
    return -0.004 - 0.01079 * u + 0.0054 * d + 0.0021 * max(0, d - 3)


def flag(u, d, w, h, bearing, large):
    first = len(vertices)
    cloth = lime if large else red
    y = ground(u, d)
    turned(0, y - 0.021, 0, [(0, 0.172), (0.059, 0.182), (0.108, 0.047)], iron, 10)
    rod((0, y, 0), (0, h - 0.441, 0), 0.017, slate, 6)
    edge = [
        (0, h - 0.441, 0),
        (0.069 * w, h - 0.332, 0),
        (0.217 * w, h - 0.173, 0),
        (0.578 * w, h - 0.039, 0),
        (w, h, 0),
    ]
    for a, b in pairwise(edge):
        rod(a, b, 0.012, iron, 6)
    add([(0, 0.437, 0), *edge, (w, 0.518, 0)], [(0, 1, 2, 3, 4, 5, 6)], cloth)
    for k in (0, pi):
        face = len(vertices)
        if large:
            mark(0, h - 0.819, 0.016, w * 0.689)
            upward("louis delhaize", 0, 1.426, 0.016, 1.399, 0.156)
        else:
            upward("Lotto", 0, 1.443, 0.019, 1.209, 0.233)
        move(face, w / 2, 0, 0, k)
    move(first, u, 0, d, bearing)


flag(-3.72, 0.827, 0.454, 2.483, 0.337, False)
flag(4.539, 9.672, 0.936, 3.519, -2.577, True)
save("LouisHerent_Flags")
for u in [4.227, 5.719, 7.211]:
    turned(u, ground(u, 4.29), 4.29, [(-0.037, 0.051), (0.771, 0.051), (0.812, 0.044)], silver, 10)
    turned(u, ground(u, 4.29), 4.29, [(0.746, 0.053), (0.782, 0.053)], iron, 10)
save("LouisHerent_Posts")


# Pale concrete entry path. Leave the two water channels in the city
# tile visible on either side of the crossing.
def paving(points, colour, y=0.016):
    add([(u, ground(u, d) + y, d) for u, d in points], [tuple(range(len(points)))], colour)


paving([(left, 0), (8.064, 0), (8.376, 4.423), (-0.359, 4.423)], "aba9a4")
paving([(-0.359, 4.423), (4.158, 4.423), (3.799, 7.317), (0.324, 7.317)], "bebcb7")
paving([(0.324, 7.317), (3.799, 7.317), (4.176, 12.561), (-0.042, 12.561)], "bbb9b6")
for d in [5.93, 7.328, 8.981, 10.629]:
    paving([(0.314, d), (3.82, d), (3.82, d + 0.023), (0.314, d + 0.023)], "94918a", 0.019)
for x in [1.731, 4.942]:
    paving([(x, 0), (x + 0.017, 0), (x + 0.017, 4.418), (x, 4.418)], "8e8984", 0.02)
# Sparse young planting against the return.
paving([(-7.811, -5.932), (-4.504, 0.061), (-5.964, 1.066), (-9.183, -4.927)], "766757", 0.022)
# Sloping verge curves around the end of the channel. The grass
# height and colour vary in patches under the flower heads below.
edges = [
    (-4.504, 0.061),
    (-5.964, 1.066),
    (-5.661, 2.749),
    (-5.894, 4.981),
    (-6.363, 5.871),
    (-7.267, 6.821),
    (-8.886, 7.071),
    (-9.917, 7.872),
    (-10.363, 8.739),
    (-10.254, 9.337),
    (-9.323, 9.983),
    (-6.161, 10.932),
    (-3.319, 11.704),
    (-0.042, 12.466),
    (0.302, 7.299),
    (-0.359, 4.409),
]
for a, b in pairwise(edges + [edges[0]]):
    paving([a, b, (-3.796, 6.492)], "877f47", 0.038)
paving([(3.838, 7.217), (5.457, 7.783), (5.306, 9.245), (4.189, 12.301)], "aca269", 0.033)
save("LouisHerent_Footway")


def edge(d):
    return min(a + (x - a) * (d - b) / (z - b) for (a, b), (x, z) in pairwise(edges) if b <= d <= z)


for i in range(1394):
    if i < 132:
        d = rng.uniform(7.826, 11.24)
        x = rng.uniform(4.18, min(5.141, 5.225 - (d - 9.245) * 0.371))
    else:
        d = rng.uniform(0.739, 12.207)
        x = rng.uniform(edge(d), min(-0.018, d - 4.836))
    y = ground(x, d) + 0.022
    for j in range(4):
        a, b = rng.uniform(0.022, 0.058), rng.uniform(0.126, 0.366)
        b *= 0.921 + 0.246 * sin(x * 3.1 - d)
        add(
            [(x - a, y, d), (x + a, y, d + 0.027), (x + 0.082 * sin(i * j), y + b, d + 0.091 * cos(j))],
            [(0, 1, 2)],
            rng.choice(["78854d", "797441", "8e884a", "b3a464", "c8ba89"]),
        )
    if i % 19 == 0:
        oval(x, y + 0.189, d, 0.05, 0.042, 0.053, rng.choice([red, honey, ivory]), 5)
for i in range(9):
    u = -5.66 - i * 0.362
    d = 0.014 - i * 0.631
    plant(u, ground(u, d) - 0.076, d, rng.uniform(0.304, 0.677))
save("LouisHerent_Grass")

start = len(vertices)
for i, col in enumerate([blue, olive, "80412e"]):
    t = len(vertices)
    bicycle(0, -0.116, col, i % 2 == 0, 0)
    move(t, -1.519 + i * 0.619, 0, -1.092, 1.271)
move(start, *wing)
save("LouisHerent_Cycles")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/LouisHerent.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
