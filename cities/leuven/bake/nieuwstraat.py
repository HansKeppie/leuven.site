"""Nieuwstraat 2, Bierbeek. The shared entrance in July 2022.

blender -b --factory-startup --python cities/leuven/bake/nieuwstraat.py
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
rng = Random(315)
brick, beige, ash, blush = "ccb79f", "c5ae98", "c4b8aa", "dabcac"
ink, iron, zinc, band, milk = "1b1a20", "45454c", "81858b", "c7cad0", "eeeae1"
charcoal, shadow, night = "3b3435", "504748", "10131d"
smoke, glass, sky = "515862", "68747f", "8993a5"
pine = ("956e49", "b18c61", "c4a57a", "c3a379")
weather = ("918278", "7f756b", "6d645e", "948880")
left, tower, stair, door, west = -3.74, 1.779, 4.085, 5.50, 10.226
rear, peak, front = -16.755, -10.108, -3.46
eave, ridge = 6.413, 11.197


def finish(kind):
    # The GRB rear wall diverges from the tile by 1.72 degrees.
    move(0, 0, 0, 0, -0.03)
    save("Nieuwstraat_" + kind)


def face(pts, c):
    add(pts, [list(range(len(pts)))], c)


def wall(a, b, h, c, y=-0.361):
    x, d = a
    u, v = b
    face([(x, y, d), (u, y, v), (u, h, v), (x, h, d)], c)


def rail(a, b, y, c, r=0.021):
    rod((a[0], y, a[1]), (b[0], y, b[1]), r, c, 7)


def floor(u, d):
    # Plane fitted to the sloping game ground. Datum at the display marker.
    return 0.0217 * u + 0.0071 * d - 0.008


# GRB 1682358 has two rounded projections, one above the shared
# entrance and the other enclosing the Deweerdt showroom.
round_wall = [
    (stair, -1.35),
    (4.49, -1.42),
    (4.88, -1.55),
    (5.09, -1.66),
    (5.91, -2.48),
    (6.1, -2.90),
    (6.19, -3.46),
]
curve = [
    (10.23, -8.72),
    (11.39, -8.93),
    (12.5, -9.45),
    (13.43, -10.31),
    (14.02, -11.43),
    (14.22, -12.86),
    (14, -14.07),
    (13.49, -15.10),
    (12.76, -15.90),
    (11.83, -16.44),
    (10.78, -16.7),
    (10.23, rear),
]
# Stair tower with a bevel toward the neighbour and a broad pink cap.
foot = [(left, 0.65), (-1.23, 3.148), (tower, 3.148), (tower, 0.455), (stair, 0.455), (stair, -1.35)]
for j, (a, b) in enumerate(pairwise(foot)):
    wall(a, b, 6.115 if j < 3 else 9.114, brick)
wall((left, rear), foot[0], 6.115, beige)
wall((left, front), (left, rear), eave, beige, 6.115)
wall((stair, front), (stair, -1.35), 9.114, beige, 3.145)
# Keep a doorway in the middle chord below the small rounded balcony.
for j, (a, b) in enumerate(pairwise(round_wall)):
    wall(a, b, 3.148, ash if j > 3 else beige, 2.38 if j == 3 else -0.218)
wall(round_wall[-1], (7.5, front), 3.148, beige)
wall((7.5, front), (west, -6.53), 3.148, brick)
# The rectangular upper corner steps back over the diagonal window.
face([(7.5, 3.148, front), (7.5, 3.148, -6.53), (west, 3.148, -6.53)], shadow)
wall((west, -6.53), (west, rear), eave, beige)
wall((stair, front), (7.5, front), eave, brick, 3.148)
wall((7.5, front), (7.5, -6.53), eave, brick, 3.148)
wall((7.5, -6.53), (west, -6.53), 8.523, brick, 3.148)
wall((west, rear), (left, rear), eave, brick, 3.212)
for u in (left, west):
    vertices_gable = [(u, eave, rear), (u, eave, front if u == left else -6.53)]
    if u == west:
        vertices_gable.append((u, 8.52, -6.53))
    vertices_gable.extend([(u, 10.013, -8.442), (u, 10.013, -11.772)])
    face(vertices_gable, brick)
face([(7.5, eave, front), (7.5, 8.523, -6.53), (7.5, eave, -6.53)], brick)
finish("Brick")
for a, b in pairwise(foot[:4]):
    wall(a, b, 9.122, blush, 6.115)
wall((left, front), (left, 0.65), 9.122, blush, 6.115)
wall((tower, 0.455), (tower, front), 9.122, blush, 6.115)
# Separate front and return planes overlap only inside the tower.
wall((stair, front), (left, front), 9.121, ash, 6.39)
for coords in [
    foot[:3] + [(tower, front), (left, front)],
    [(tower, 0.455), (stair, 0.455), (stair, front), (tower, front)],
]:
    face([(x, 9.124, z) for x, z in coords], "665f58")
    for a, b in pairwise([*coords, coords[0]]):
        rail(a, b, 9.134, zinc, 0.042)
finish("Render")


# Tile planes. The upper ends of the gables are hipped. The eaves
# step back over the right-hand window and its little circular light.
def roof(x0, x1, z0, z1, h0, h1, c):
    face([(x0, h0, z0), (x1, h0, z0), (x1, h1, z1), (x0, h1, z1)], c)


for z0, z1, h0, h1, x0, x1 in [
    (rear, -11.772, eave, 10.013, left, west),
    (front, -6.53, eave, 8.523, left, 7.50),
    (-6.53, -8.442, 8.523, 10.013, left, west),
]:
    roof(x0, x1, z0, z1, h0, h1, "786859" if z0 == rear else "817c75")
    n = round(hypot(h1 - h0, z1 - z0) / 0.29)
    for i in range(1, n):
        z = z0 + (z1 - z0) * i / n
        y = h0 + (h1 - h0) * i / n
        rail((x0, z), (x1, z), y, "5d5956", 0.025)
    rail((x0, z0), (x1, z0), h0, iron, 0.068)
    if z0 != rear:
        for i in range(1, round((x1 - x0) / 0.206)):
            u = x0 + 0.206 * i
            if u > 4.05:
                rod((u, h0, z0), (u, h1, z1), 0.027, "9a968d", 5)
for u, v in [(left, left + 1.348), (west, west - 1.348)]:
    face([(u, 10.013, -11.772), (u, 10.013, -8.442), (v, ridge, peak)], "8d8174")
    for z in (-11.772, -8.442):
        rod((u, 10.013, z), (v, ridge, peak), 0.081, "615e56")
for z in (-11.772, -8.442):
    face(
        [(left, 10.013, z), (west, 10.013, z), (west - 1.348, ridge, peak), (left + 1.348, ridge, peak)],
        "776653",
    )
rod((left + 1.348, ridge, peak), (west - 1.348, ridge, peak), 0.091, "5a4b41")
finish("Tile")


def frame(x, y, d, w, h, t, c, depth):
    for k in (-1, 1):
        box(x + k * (w - t) / 2, y, d, t, h, depth, c)
        box(x, y + k * (h - t) / 2, d, w - 2 * t, t, depth, c)


# Splayed upper lights, deep black reveals and metal sills.
lights = [
    (0.248, 1.278, 3.151, 1.914, 2.117, 2, 0),
    (0.248, 4.677, 3.151, 1.83, 1.284, 2, 0),
    (0.248, 7.618, 3.151, 1.83, 1.284, 2, 0),
    (-2.486, 4.677, 1.919, 1.85, 1.285, 2, -pi / 4),
    (5.417, 4.332, front, 0.967, 2.177, 1, 0),
    (7.508, 6.875, -5.511, 0.69, 0.74, 1, pi / 2),
    (8.873, 1.569, -4.995, 2.822, 2.245, 2, 0.845),
    (west, 4.597, -7.428, 1.004, 1.231, 1, pi / 2),
    (west, 4.663, -13.251, 4.293, 2.49, 4, pi / 2),
]
for x, w in [(-2.58, 1.254), (0.183, 1.288), (3.262, 2.32), (6.352, 1.263), (9.08, 1.259)]:
    lights.append((x, 4.733, rear, w, 1.396, 2 if w > 1.5 else 1, pi))
for d in (-5.645, -10.24, -14.511):
    for y in (1.632, 4.755):
        lights.append((left, y, d, 1.19, 1.366, 1, -pi / 2))
for kind in ("Glass", "Frames"):
    for n, (x, y, d, w, h, m, a) in enumerate(lights):
        k = len(vertices)
        if kind == "Glass":
            box(0, 0, 0.026, w - 0.068, h - 0.074, 0.025, [glass, sky, smoke][n % 3])
        else:
            frame(0, 0, 0.053, w, h, 0.063, ink, 0.096)
            for i in range(1, m):
                box(w * (i / m - 0.5), 0, 0.058, 0.063, h - 0.1, 0.073, iron)
            box(0, -h / 2 - 0.022, 0.061, w + 0.078, 0.055, 0.219, zinc)
            if n == 6:
                box(0, 0.542, 0.064, w, 0.087, 0.07, ink)
                for j in range(5):
                    box(-0.728, 0.401 - 0.204 * j, 0.062, 1.326, 0.095, 0.028, "b6aa99")
            if n in [0, 1, 3, 4, 6]:
                for j in range(round(w / 0.098)):
                    box(
                        -w / 2 + 0.05 + j * 0.098,
                        h / 2 + 0.098,
                        0.012,
                        0.087,
                        0.18,
                        0.027,
                        rng.choice([beige, ash, "b3987b"]),
                    )
        move(k, x, y, d, a)
    finish(kind)
# Circular staircase lights sit one storey apart.
for x, y, d, r in [(2.955, 3.315, 0.455, 0.484), (2.955, 6.428, 0.455, 0.484), (8.965, 7.387, -6.53, 0.302)]:
    rod((x, y, d), (x, y, d + 0.091), r, ink, 40)
    rod((x, y, d + 0.091), (x, y, d + 0.102), r - 0.055, glass, 40)
    for a in range(14):
        s, t = pi * (a / 14 + 0.5), pi * ((a + 1) / 14 + 0.5)
        face(
            [
                (x, y, d + 0.108),
                (x + (r - 0.061) * cos(s), y + (r - 0.061) * sin(s), d + 0.108),
                (x + (r - 0.061) * cos(t), y + (r - 0.061) * sin(t), d + 0.108),
            ],
            smoke,
        )
    if r > 0.31:
        box(x, y, d + 0.115, 0.026, 1.834 * r, 0.029, ink)
finish("Roundels")

# Shaded recessed door and side bank of mailboxes. The number
# belongs to the building. No cake lettering appears on this elevation.
k = len(vertices)
box(0, 1.215, -0.193, 1.165, 2.34, 0.101, night)
box(0, 1.234, -0.113, 0.919, 2.014, 0.078, charcoal)
frame(0, 1.216, -0.053, 1.173, 2.34, 0.093, ink, 0.232)
frame(0, 1.216, -0.044, 0.944, 2.086, 0.034, iron, 0.027)
box(0, 1.731, -0.048, 0.621, 0.717, 0.088, "2a343a")
frame(0, 1.731, -0.006, 0.662, 0.763, 0.029, ink, 0.035)
box(-0.167, 1.72, 0.001, 0.038, 0.616, 0.014, "5a6c76")
for y in (0.896, 1.278):
    rod((0.335, y, -0.066), (0.335, y, 0.068), 0.017, zinc)
rod((0.335, 0.896, 0.068), (0.335, 1.278, 0.068), 0.019, band)
box(0, 0.148, 0.019, 1.193, 0.127, 0.326, "736f6a")
box(0, 0.168, 0.478, 0.797, 0.029, 0.429, ink)
move(k, door, 0, -2.07, pi / 4)
k = len(vertices)
box(0, 0.99, 0, 0.362, 1.58, 0.116, ink)
for j in range(5):
    box(0, 0.407 + 0.285 * j, 0.061, 0.335, 0.248, 0.041, "373439")
    box(0, 0.454 + 0.285 * j, 0.099, 0.311, 0.061, 0.047, zinc)
    box(-0.061, 0.365 + 0.285 * j, 0.088, 0.132, 0.034, 0.013, band)
    rod((0.097, 0.353 + 0.285 * j, 0.087), (0.097, 0.353 + 0.285 * j, 0.109), 0.018, band)
sign("2", 0, 1.937, 0.074, 0.117, 0.141, iron)
move(k, 6.114, 0, -2.985, 1.30)
# A separate dark side door faces the enclosed forecourt.
box(1.78, 1.047, 1.56, 0.078, 2.102, 0.879, ink)
for d in (1.159, 1.956):
    rod((1.841, 0.115, d), (1.841, 2.07, 3.115 - d), 0.015, zinc, 5)
for x, y, d, a in [(2.161, 1.92, 0.454, 0), (6.97, 1.984, front, 0)]:
    rod((x, y, d), (x, y, d + 0.095), 0.128, iron, 14)
    oval(x, y, d + 0.139, 0.118, 0.123, 0.114, milk, 9)
finish("Door")

# Glass wraps around the opposite end of the building on Tiensesteenweg.
# Keep the showroom and the apartment entrances separate.
for a, b in pairwise(curve):
    wall(a, b, 0.331, zinc)
    wall(a, b, 3.389, band, 3.012)
    rail(a, b, 3.018, iron, 0.043)
    rail(a, b, 3.399, zinc, 0.061)
    rail(a, b, 0.331, zinc, 0.065)
    x, d = a
    rod((x, 0.181, d), (x, 3.069, d), 0.047, iron)
    for y in (0.615, 0.928, 1.243):
        rail(a, b, y, "696c6d", 0.018)
face([(x, 3.403, d) for x, d in curve], "8e8d88")
face([(x, 0.316, d) for x, d in curve], "898380")
face([(x, 2.994, d) for x, d in curve], "ebe0c6")
# Chalk, walnut and terrazzo sample boards behind the curved glass.
for i in range(10):
    t = i * 0.281 - 1.256
    u, d = west + 2.403 * cos(t), -12.774 + 2.403 * sin(t)
    k = len(vertices)
    box(0, 0.962, 0, 0.526, 1.284, 0.133, "413b38")
    box(0, 0.962, 0.069, 0.481, 1.197, 0.05, ["c6b499", "745a48", "b5b3ae", "988a78"][i % 4])
    box(0, 0.419, 0.103, 0.168, 0.072, 0.036, band)
    move(k, u, 0, d, pi / 2 - t)
for i in range(6):
    box(11.624, 2.951, -15.58 + i * 1.012, 0.507, 0.028, 0.141, "ffe7a4")
wall((west, rear - 0.101), (left, rear - 0.101), 3.369, milk, 2.854)
wall((west, rear + 0.875), (left, rear + 0.875), 3.253, shadow)
box(3.24, 2.797, rear + 0.391, 14, 0.109, 1.129, milk)
spans = [(left + 0.38, 1.141), (1.932, 3.863), (4.665, west - 0.228)]
for x0, x1 in [(left, left + 0.38), (1.141, 1.932), (3.863, 4.665), (west - 0.228, west)]:
    box((x0 + x1) / 2, 1.252, rear + 0.365, x1 - x0, 3.213, 1.006, milk)
for x0, x1 in spans:
    x = (x0 + x1) / 2
    bottom = floor(x, rear) + 0.082
    box(x, bottom - 0.206, rear + 0.36, x1 - x0, 0.418, 1.003, iron)
    frame(x, 1.261, rear - 0.183, x1 - x0, 3.208, 0.067, ink, 0.12)
    for j in range(1, round((x1 - x0) / 1.393)):
        box(x0 + j * (x1 - x0) / round((x1 - x0) / 1.393), 1.281, rear - 0.18, 0.06, 3.156, 0.04, ink)
    if x0 > 0 and x1 < 4:
        box(x, 1.418, rear - 0.201, 0.051, 2.967, 0.061, ink)
        for t in (-1, 1):
            rod((x + 0.093 * t, 0.719, rear - 0.251), (x + 0.093 * t, 1.356, rear - 0.251), 0.016, milk)
        continue
    for i in range(5):
        u = x0 + 0.425 + i * (x1 - x0) / 5
        h = rng.uniform(0.511, 1.111)
        box(u, bottom + 0.586, rear + 0.641, 0.736, 1.196, 0.107, "bbb4a7")
        box(
            u + 0.094,
            bottom + h / 2,
            rear + 0.395,
            0.596,
            h,
            0.069,
            rng.choice([zinc, "958b7e", "857366", "a7957c"]),
        )
    for u in (x0 + 0.367, x1 - 0.499):
        turned(u, bottom, rear + 0.141, [(0, 0.183), (0.404, 0.215), (0.407, 0.182)], "aaa698")
        for j in range(7):
            a = 2 * pi * j / 7
            t = bottom + 0.938 + rng.uniform(-0.169, 0.325)
            rod(
                (u, bottom + 0.384, rear + 0.141),
                (u + 0.161 * cos(a), t - 0.04, rear + 0.141 + 0.16 * sin(a)),
                0.013,
                "505635",
            )
            oval(
                u + 0.163 * cos(a),
                t,
                rear + 0.141 + 0.171 * sin(a),
                0.13,
                0.221,
                0.112,
                rng.choice(["687749", "708548", "5d6e33"]),
                6,
            )
finish("Showroom")
for x0, x1 in spans:
    wall((x1, rear - 0.169), (x0, rear - 0.169), 2.849, "94b5c5")
for a, b in pairwise(curve):
    wall(a, b, 3.021, "8ab0be", 0.32)
finish("Screen")

# Gable insignia and two lines seen from Tiensesteenweg.
box(west + 0.045, 7.994, -13.455, 0.095, 2.608, 0.498, ink)
for i in range(4):
    a = pi * (i / 2 + 0.25)
    b = a + pi / 2
    rod(
        (west + 0.113, 7.782 + 1.068 * sin(a + pi / 4), -12.431 + 1.068 * cos(a + pi / 4)),
        (west + 0.113, 7.782 + 1.068 * sin(b + pi / 4), -12.431 + 1.068 * cos(b + pi / 4)),
        0.243,
        ink,
        4,
    )
sign("Vloeren", west + 0.082, 6.272, -12.371, 2.048, 0.31, ink, pi / 2)
sign("DEWEERDT VLOEREN", 7.304, 3.117, rear - 0.132, 4.918, 0.288, ink, pi)
sign("D.H.D. WONINGBOUW", -1.098, 3.117, rear - 0.159, 5.056, 0.26, ink, pi)
finish("Letters")
# Twin inset ribbon windows and roof lights above the showroom.
for u in (-0.641, 7.702):
    box(u, 7.553, rear + 1.447, 3.173, 0.735, 0.103, smoke)
    frame(u, 7.553, rear + 1.416, 3.232, 0.814, 0.049, ink, 0.144)
    for t in (-0.807, 0, 0.807):
        box(u + t, 7.561, rear + 1.397, 0.038, 0.752, 0.126, iron)
    for t in (-1, 1):
        x = u + t * 1.622
        face([(x, 7.136, rear + 1.361), (x, 8.107, rear + 2.275), (x, 8.107, rear + 1.362)], iron)
    box(u, 8.038, rear + 1.82, 3.277, 0.139, 1.022, iron)
for u, h in [(-1.531, 9.546), (3.312, 9.546), (3.312, 7.865)]:
    d = rear + (h - eave) / 0.727
    for i in range(10):
        box(u, h + 0.072 + 0.048 * i, d + 0.066 * i, 0.813, 0.086, 0.093, glass if 0 < i < 9 else iron)
    for x in (u - 0.421, u + 0.421):
        rod((x, h + 0.07, d), (x, h + 0.497, d + 0.595), 0.042, iron)
finish("Dormers")

# Railings follow both curves. X-braces on the stair landing.
for i, edge in enumerate([round_wall, curve]):
    bottom = 3.152 if i == 0 else 3.433
    if i == 0:
        face([(x, 3.151, d) for x, d in [*edge, (stair, front)]], iron)
    for a, b in pairwise(edge):
        rail(a, b, bottom, iron, 0.029)
        rail(a, b, bottom + 0.994, iron, 0.026)
        if hypot(a[0] - b[0], a[1] - b[1]) > 0.706:
            for c, f in [(a, b), (b, a)]:
                rod((c[0], bottom, c[1]), (f[0], bottom + 0.994, f[1]), 0.013, iron, 5)
    for x, d in edge:
        rod((x, bottom, d), (x, bottom + 0.994, d), 0.022, iron)
# Exterior condenser and loop of pipe on the projecting bay.
box(-0.612, 2.626, 3.438, 0.82, 0.614, 0.467, "c5c6c1")
rod((-0.682, 2.626, 3.658), (-0.682, 2.626, 3.706), 0.252, zinc, 20)
for j in range(13):
    y = -0.231 + 0.0385 * j
    box(-0.682, 2.626 + y, 3.726, 2 * (0.252**2 - y * y) ** 0.5, 0.018, 0.016, band)
for k in range(12):
    a, b = k * pi / 12, (k + 1) * pi / 12
    rod(
        (-0.182 + 0.19 * sin(a), 2.638 + 0.241 * cos(a), 3.512),
        (-0.182 + 0.19 * sin(b), 2.638 + 0.241 * cos(b), 3.512),
        0.022,
        iron,
        6,
    )
for x, d, h in [
    (6.891, front, eave),
    (9.974, -6.53, 8.513),
    (left + 0.168, rear - 0.18, eave),
    (west - 0.097, rear - 0.183, eave),
]:
    d += 0.058 if d > rear else -0.032
    rod((x, -0.269, d), (x, h, d), 0.056, zinc, 9)
    for y in (0.572, 2.467, 4.163, 5.818):
        rod((x, y, d), (x, y + 0.04, d), 0.069, iron)
finish("Metal")


# Narrow flagstone route into the recessed corner, white chips at either side.
def paving(u, v, d, e, c, h=0.034):
    pts = [(x, floor(x, z) + h, z) for x, z in [(u, d), (u, e), (v, e), (v, d)]]
    face(pts, c)


paving(3.606, 8.053, -3.482, 2.838, "d9d3c4")
paving(5.391, 6.911, -1.167, 4.117, "6e6e64", 0.043)
paving(4.611, 7.471, -3.547, -0.799, "7e807b", 0.041)
for j in range(17):
    d = -1.071 + j * 0.304
    for i in range(4):
        x = 5.411 + i * 0.37
        paving(x, x + 0.362, d, d + 0.294, rng.choice(["aba69d", "928f85", "8c8981", "a39d94", "9b968f"]), 0.05)
for x in (5.374, 6.924):
    paving(x - 0.044, x + 0.044, -0.875, 3.976, "b2b1ad", 0.059)
for _ in range(276):
    x = rng.choice([rng.uniform(4.07, 5.31), rng.uniform(6.983, 8.017)])
    d = rng.uniform(-0.731, 2.815)
    a = rng.uniform(0.012, 0.036)
    paving(x, x + 1.457 * a, d, d + a, rng.choice(["a59d91", "f4f3ea", "bbb6ab", "efece3"]), 0.044)
finish("Forecourt")


def slats(a, b, warm):
    n = len(vertices)
    w = hypot(b[1] - a[1], b[0] - a[0])
    h = 1.81 if warm else 1.665
    deck = floor(*a)
    m = max(1, round(w / 1.741))
    for k in range(m + 1):
        box(k * w / m, deck + 0.5 * h - 0.019, 0, 0.083, h + 0.24, 0.081, rng.choice(pine if warm else weather))
    for j in range(13):
        for k in range(m):
            box(
                (k + 0.5) * w / m,
                deck + (j + 0.53) * h / 13,
                0.049,
                w / m - 0.011,
                h / 13 - 0.018,
                0.037,
                rng.choice(pine if warm else weather),
            )
        if warm:
            box(w / 2, deck + j * h / 13, -0.057, w, 0.086, 0.019, "976f47")
    move(n, a[0], 0, a[1], atan2(a[1] - b[1], b[0] - a[0]))


# A side opening leaves the original game starting point accessible.
for a, b in [
    ((-3.954, 5.408), (3.604, 5.408)),
    ((3.604, 5.408), (3.604, 4.103)),
    ((3.604, 2.406), (3.604, 0.482)),
]:
    slats(a, b, False)
for a, b in [
    ((8.094, 1.037), (8.094, -3.929)),
    ((10.247, 1.037), (8.094, 1.037)),
    ((10.247, -0.288), (10.247, 1.037)),
]:
    slats(a, b, True)
for d in (-0.124, 0.334, 1.062, 1.727, 2.457, 3.194, 3.974, 4.679, 5.363):
    box(-3.951, 0.791, d, 0.052, 1.813, 0.049, zinc)
for j in range(46):
    box(-3.951, 0.815, j * 0.107 + 0.488, 0.018, 1.711, 0.019, iron)
for y in (0.097, 0.981, 1.633):
    box(-3.951, y, 2.945, 0.042, 0.034, 4.947, iron)
box(10.61, 0.574, 1.46, 0.141, 0.865, 0.141, "897363")
box(10.61, 0.958, 1.54, 0.088, 0.048, 0.019, "d06851")
finish("Fence")

# Yellow lidded container in the recess, beside a green trellis.
k = len(vertices)
box(0, 0.723, 0, 1.232, 0.971, 0.756, "d0aa35")
box(0, 1.231, 0, 1.263, 0.043, 0.799, iron)
box(0, 1.321, 0.05, 1.331, 0.162, 0.883, "e5c450")
box(0, 1.426, -0.063, 1.329, 0.082, 0.608, "ecd16b")
for i in (-1, 1):
    for j in (-1, 1):
        box(i * 0.484, 0.236, j * 0.27, 0.045, 0.147, 0.05, iron)
        rod((i * 0.484 - 0.059, 0.187, j * 0.27), (i * 0.484 + 0.059, 0.187, j * 0.27), 0.091, ink, 10)
    box(0.412 * i, 1.244, 0.407, 0.286, 0.056, 0.054, ink)
move(k, 4.787, 0, -0.641, -0.238)
box(3.645, 1.014, 1.436, 0.032, 1.856, 1.784, "486348")
for i in range(10):
    box(3.704, 1.014, 0.612 + 0.179 * i, 0.034, 1.833, 0.029, "698467")
    box(3.704, 0.197 + 0.179 * i, 1.436, 0.034, 0.029, 1.766, "728469")
finish("Bin")


def clump(x, y, d, r, c):
    # Irregular little drooping sprays around the clipped crowns.
    k = len(vertices)
    oval(x, y, d, r * 0.91, r * 1.225, r, c, 7)
    for i in range(k, len(vertices)):
        a, b, v = vertices[i]
        vertices[i] = (
            a + r * rng.uniform(-0.171, 0.171),
            b + r * rng.uniform(-0.191, 0.191),
            v + r * rng.uniform(-0.212, 0.212),
        )


leaf = ["869d42", "aec64f", "6e8d34", "90a434", "69802c", "94ad46"]
for x in (4.844, 7.393):
    d = 2.294
    bark, branch = "66523e", "5c4d39"
    turned(x, 0, d, [(-0.031, 0.163), (0.237, 0.126), (1.343, 0.084), (2.149, 0.119)], bark, 9)
    for i in range(9):
        a = i * pi * 2 / 9
        rod((x, 1.874, d), (x + 0.473 * cos(a), 2.664, d + 0.473 * sin(a)), 0.034, branch, 6)
finish("Trees")
for x in (4.844, 7.393):
    d = 2.294
    for i in range(14):
        a = i * pi * 2 / 14
        for r, y, w in [(0.5, 3.19, 0.426), (0.808, 2.798, 0.38), (0.945, 2.469, 0.26)]:
            clump(
                x + r * cos(a),
                y + rng.uniform(-0.142, 0.142),
                d + r * sin(a),
                w,
                rng.choice(leaf[:4] if y > 3 else leaf[2:]),
            )
    clump(x, 3.37, d, 0.477, "a1b237")
    for j in range(46):
        t = 2 * pi * j / 46
        u, v = x + 1.092 * cos(t), d + 1.092 * sin(t)
        y = rng.uniform(1.861, 2.393)
        face(
            [
                (u, y, v),
                (u + 0.123 * sin(t), 2.667, v - 0.123 * cos(t)),
                (u - 0.123 * sin(t), 2.667, v + 0.123 * cos(t)),
            ],
            rng.choice(leaf),
        )
finish("Privet")
for x in (4.852, 7.487):
    y = floor(x, 0.59) + 0.033
    turned(
        x, y, 0.59, [(0, 0.162), (0.363, 0.244), (0.365, 0.269), (0.432, 0.267), (0.433, 0.213)], "7f7d79", 14
    )
    turned(x, y, 0.59, [(0.434, 0.213), (0.443, 0.218)], shadow, 12)
    for j in range(8):
        a = 2 * pi * j / 8
        clump(x + 0.143 * cos(a), y + 0.552, 0.59 + 0.14 * sin(a), 0.128, rng.choice(leaf))
finish("Planters")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Nieuwstraat.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
