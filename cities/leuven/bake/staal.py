"""Koffie en Staal, Dirk Boutslaan 12. Run with Blender at the repository root."""

import json
import struct
import sys
import zlib

import numpy as np
from math import cos, sin, pi
from random import Random
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from shop_elevation import begin, export, pane

p = json.loads((here.parents[2] / "shared/staal.json").read_text())
rng = Random(5534624)
w, length, floor = p["halfWidth"], p["depth"], p["floor"]
black, steel, zinc = "1b1b20", "2f3236", "a3a5a1"
oak, edge, linen = "cf9868", "a96b40", "f7edde"
clay, blue, stone = "ac523d", "709a9a", "999da4"
glass, bulbs = [], []


# Bake one soft contact mask from actual leg positions, including
# the rotated chairs. The first row faces the street.
cols, rows = 448, 960
xx = ((np.arange(cols) + 0.5) / cols * 2 - 1) * w
zz = -(np.arange(rows)[:, None] + 0.5) * length / rows
shade = np.zeros((rows, cols), dtype=np.float32)


def shadow(x, z, rx, rz, strength):
    u, v = (xx - x) / rx, (zz - z) / rz
    # Keep the work for a chair foot close to that foot.
    a, b = np.searchsorted(xx, [x - 3 * rx, x + 3 * rx])
    c, d = np.searchsorted(-zz[:, 0], [-z - 3 * rz, -z + 3 * rz])
    patch = shade[c:d, a:b]
    np.maximum(patch, strength * np.exp(-(u[a:b] ** 2) - v[c:d] ** 2), out=patch)


def write_floor():
    def chunk(name, data):
        return struct.pack(">I", len(data)) + name + data + struct.pack(">I", zlib.crc32(name + data))

    pixels = np.rint(shade * 255).astype(np.uint8)
    raw = b"".join(b"\x00" + r.tobytes() for r in pixels)
    header = struct.pack(">IIBBBBB", cols, rows, 8, 0, 0, 0, 0)
    png = (
        b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    )
    (here.parent / "static/game/materials/staal-floor.png").write_bytes(png)


def street():
    # The stone pier separates a three-part window from the right-hand door.
    door, gap = p["door"], p["opening"]
    for x, span in [(-3.59, 0.42), (1.202, 0.496), (3.37, 0.86)]:
        for i in range(8):
            box(x, 0.155 + i * 0.43, 0.097, span, 0.425, 0.359, stone if i else "73757b")
    box(0, 3.407, 0.098, 2 * w, 0.357, 0.409, stone)
    box(0, 3.59, 0.134, 2 * w, 0.092, 0.535, "8a8b8d")
    box(0, -0.055, 0.141, 2 * w, 0.154, 0.53, "73747a")
    glass.append(pane(-1.213, 0.031, 3.262, 4.334, black, z=0.118, mullions=2, transom=2.415))
    glass.append(pane(door, 2.411, 3.262, 2 * gap, black, z=0.118, mullions=0))
    for k in (-1, 1):
        box(door + k * (gap - 0.032), 1.205, 0.134, 0.064, 2.41, 0.138, black)
    # A glass leaf stands open against the inner wall.
    for height in (0.046, 2.37):
        box(door + gap - 0.118, height, -0.59, 0.074, 0.088, 1.4, black)
    glass.append((door + gap - 0.11, 1.21, -0.59, 0.021, 2.27, 1.27, "aebec4"))
    for v in (-1.255, 0.064):
        box(door + gap - 0.129, 1.2, v, 0.083, 2.4, 0.065, steel)
    box(door + gap - 0.194, 1.19, -1.119, 0.041, 0.649, 0.033, zinc)
    box(3.21, 1.674, 0.294, 0.31, 0.238, 0.063, black)
    sign("12", 3.21, 1.674, 0.332, 0.171, 0.149, linen)
    # A square blade above a double-sided chalkboard. Omit prices.
    for y in (0.866, 2.19, 2.99):
        box(1.202, y, 0.435, 0.048, 0.042, 0.426, black)
    box(1.202, 2.922, 0.982, 0.094, 0.864, 0.834, black)
    box(1.202, 1.427, 0.982, 0.081, 1.843, 0.8, steel)
    for k in (-1, 1):
        a = k * pi / 2
        box(1.202 + k * 0.05, 2.922, 0.982, 0.014, 0.798, 0.773, linen)
        for word, y, b, h in [
            ("KOFFIE", 3.141, 0.522, 0.217),
            ("EN", 2.936, 0.143, 0.098),
            ("STAAL", 2.704, 0.422, 0.236),
        ]:
            sign(word, 1.202 + k * 0.059, y, 0.982, b, h, black, a)
        for i, word in enumerate(("Koffie", "Thee", "Lunch", "Gebak")):
            y = 2.217 - i * 0.435
            sign(word, 1.202 + k * 0.043, y, 0.982 + 0.156 * k, 0.32, 0.073, linen, a)
            for j in range(5):
                box(
                    1.202 + k * 0.044,
                    y - 0.083 - 0.05 * j,
                    0.982 + k * 0.087,
                    0.006,
                    0.012,
                    rng.uniform(0.31, 0.475),
                    stone,
                )
                box(1.202 + k * 0.044, y - 0.083 - 0.05 * j, 0.982 - k * 0.258, 0.006, 0.014, 0.074, linen)
    # Leave the opening and the walking line along the pavement clear.
    for x in (-2.54, -1.28, -0.02):
        for dx in (-0.193, 0, 0.193):
            box(x + dx, 0.733, 0.876, 0.185, 0.032, 0.462, oak)
        for s in (-1, 1):
            for d in (0.713, 1.039):
                box(x + s * 0.252, 0.282, d, 0.022, 0.88, 0.022, black)
    for dz in (0.38, 0.565):
        box(-1.28, 0.431, dz, 3.86, 0.043, 0.173, oak)
    for x in (-3.119, -1.94, -0.66, 0.541):
        for dz in (0.358, 0.588):
            box(x, 0.119, dz, 0.026, 0.606, 0.026, black)
    move(0, 0, floor, 0)
    save("Staal_Front")
    for args in glass:
        box(*args)
    move(0, 0, floor, 0)
    save("Staal_ShopGlass")


def seat(x, z, a, h=0.456):
    shadow(x, z - 0.078, 0.407, 0.472, 0.54)
    # Bent wire legs and a curved wooden back with a black mounting plate.
    start = len(vertices)
    for k in (-1, 1):
        for b in (-1, 1):
            u = x + 0.202 * k * cos(a) + 0.19 * b * sin(a)
            v = z - 0.202 * k * sin(a) + 0.19 * b * cos(a)
            shadow(u, v, 0.052, 0.059, 0.973)
            shadow(u, v - 0.03, 0.111, 0.166, 0.64)
            rod((k * 0.202, 0, b * 0.19), (k * 0.159, h - 0.026, b * 0.129), 0.012, black, 6)
        rod((k * 0.16, h - 0.038, -0.152), (k * 0.16, h - 0.038, 0.177), 0.014, black, 6)
    if h > 0.6:
        box(0, 0.271, 0.153, 0.352, 0.024, 0.021, black)
    turned(0, h - 0.031, 0, [(0, 0.198), (0.024, 0.204), (0.034, 0.191)], oak, 16)
    rod((0, h - 0.06, -0.178), (0, h + 0.317, -0.225), 0.013, black)
    box(0, h + 0.309, -0.248, 0.092, 0.079, 0.014, steel)
    for j in range(5):
        a0, a1 = (j - 2.5) * 0.167, (j - 1.5) * 0.167
        add(
            [
                (0.49 * sin(t), h + y, 0.261 - 0.49 * cos(t) + d)
                for d in (-0.012, 0.012)
                for y in (0.224, 0.385)
                for t in (a0, a1)
            ],
            [(0, 1, 3, 2), (4, 6, 7, 5), (2, 3, 7, 6), (0, 4, 5, 1), (0, 2, 6, 4), (1, 5, 7, 3)],
            oak,
        )
    move(start, x, 0, z, a)


def crockery(x, y, z, c):
    turned(x, y, z, [(0, 0.061), (0.013, 0.083), (0.017, 0.079)], c)
    turned(x, y + 0.017, z, [(0, 0.032), (0.039, 0.052), (0.071, 0.055), (0.073, 0.049), (0.061, 0.049)], c)
    turned(x, y + 0.078, z, [(0, 0.049), (0.002, 0.049)], "714425")
    oval(x + 0.059, y + 0.058, z, 0.013, 0.019, 0.008, c, 6)


def plant(x, y, z, s):
    turned(x, y, z, [(0, s * 0.111), (s * 0.261, s * 0.166)], rng.choice([clay, linen, steel]), 10)
    for i in range(8):
        t = i * 2.4
        a, b = sin(t), cos(t)
        if abs(x + a * 0.69 * s) > w - 0.15:
            a = -a * 0.48
        h = s * rng.uniform(0.54, 0.975)
        dx, dz = s * rng.uniform(0.16, 0.368) * a, s * rng.uniform(0.16, 0.368) * b
        rod((x, y + 0.24 * s, z), (x + dx, y + h, z + dz), 0.005 * s, "3a512e", 4)
        for j in range(2):
            u, v = (x + dx * (1 - 0.269 * j), z + dz * (1 - 0.269 * j))
            top = y + h - s * 0.145 * j
            leaf = rng.choice(["394623", "64742d", "224632", "637741", "486532"])
            add(
                [
                    (u + s * (a * f + b * r), top + s * dy, v + s * (b * f - a * r))
                    for f, dy, r in [
                        (0, 0, 0),
                        (0.103, 0.058, -0.084),
                        (0.196, 0.023, -0.081),
                        (0.296, -0.107, 0),
                        (0.192, 0.024, 0.093),
                        (0.114, 0.056, 0.083),
                        (0.14, 0.071, 0),
                    ]
                ],
                [(0, 1, 6), (1, 2, 3, 6), (3, 4, 5, 6), (5, 0, 6)],
                leaf,
            )


def pendant(x, y, z, c):
    rod((x, y, z), (x, 3.346, z), 0.007, linen, 6)
    turned(x, y, z, [(0, 0.119), (0.183, 0.148), (0.269, 0.134), (0.335, 0.079), (0.361, 0.021)], c, 16)
    bulbs.append((x, y - 0.007, z, 0.106))


def tables():
    box(-1.34, 0.922, -0.322, 4.077, 0.052, 0.538, edge)
    for x in p["windowSeats"]:
        seat(x, -1.064, 0, 0.613)
        crockery(x, 0.948, -0.332, blue)
    box(-3.361, 0.237, -6.192, 0.681, 0.474, 7.863, "dbcbac")
    box(-3.61, 0.657, -6.192, 0.109, 0.74, 7.863, "c7b9a2")
    for i, d in enumerate(p["bench"]):
        box(-3.49, 0.708, d, 0.155, 0.411, 0.652, clay if i % 2 else blue, 0.122)
        for k in (-1, 1):
            box(-3.406, 0.72, d + k * 0.123, 0.016, 0.321, 0.033, linen, 0.122)
        shadow(-2.688, d - 0.075, 0.625, 0.615, 0.79)
        box(-2.688, 0.74, d, 0.831, 0.056, 0.788, oak)
        box(-2.688, 0.36, d, 0.09, 0.718, 0.09, steel)
        box(-2.688, 0.021, d, 0.492, 0.035, 0.507, black)
        seat(-1.846, d, -pi / 2)
        crockery(-2.446, 0.771, d + 0.085, linen)
        pendant(-2.693, 1.916, d, blue if i % 2 else clay)
    for i, d in enumerate(p["rounds"]):
        x = 1.446
        shadow(x, d - 0.098, 0.594, 0.652, 0.78)
        turned(x, 0, d, [(0, 0.274), (0.025, 0.274), (0.061, 0.054), (0.72, 0.046)], black)
        turned(x, 0.715, d, [(0, 0.448), (0.038, 0.462), (0.051, 0.451)], oak, 28)
        for k in (-1, 1):
            seat(x + k * 0.185, d + k * 0.621, (pi if k == 1 else 0) + 0.225)
        crockery(x - 0.175, 0.768, d + 0.165, blue)
        turned(x + 0.17, 0.768, d - 0.046, [(0, 0.061), (0.156, 0.036), (0.216, 0.042)], clay)
    plant(-2.991, 0, -10.868, 1.78)
    shadow(-2.991, -10.868, 0.583, 0.576, 0.88)
    for z in (-6.973, -8.605, -9.834):
        for k in (-1, 1):
            rod((2.614 + 0.095 * k, 2.518, z), (2.614, 3.35, z), 0.008, steel)
        turned(2.614, 2.489, z, [(0, 0.091), (0.025, 0.107)], steel)
        plant(2.614, 2.51, z, 0.596)
    plant(2.939, 0, -5.154, 1.14)
    plant(3.195, 0, -2.628, 1.354)


def shelves():
    # Open black steel display frame, wooden shelves, ceramics and books.
    d = p["shelf"]
    for i in range(-2, 3):
        for x in (3.17, 3.664):
            shadow(x, d + i * 0.927, 0.147, 0.147, 0.87)
            box(x, 1.311, d + i * 0.927, 0.027, 2.622, 0.026, black)
    for j in range(5):
        h = 0.343 + j * 0.532
        box(3.416, h, d, 0.515, 0.034, 3.73, edge)
        for k in (-1.5, -0.5, 0.5, 1.5):
            z = d + k * 0.927
            if (j, k) in [(4, -1.5), (1, 1.5), (3, 0.5)]:
                plant(3.387, h + 0.024, z, 0.426 if j < 4 else 0.946)
            elif rng.random() < 0.39:
                for i in range(3):
                    box(
                        3.369,
                        h + 0.041 + i * 0.043,
                        z + 0.012 * i,
                        0.341,
                        0.041,
                        0.371,
                        rng.choice([linen, clay, blue, steel]),
                    )
            else:
                for i in range(rng.randint(1, 3)):
                    r = rng.uniform(0.077, 0.101)
                    turned(
                        3.392,
                        h + 0.018,
                        z + (i - 1) * 0.224,
                        [(0, r), (0.217, r * 1.04), (0.244, r * 0.64), (0.328, r * 0.64)],
                        rng.choice(["8eaaab", "c4c0aa", "41736e", linen, steel]),
                        10,
                    )
    for d in (-4.2, -4.73):
        box(3.431, 1.33, d, 0.629, 0.039, 0.517, oak)
        box(3.361, 1.643, d, 0.066, 0.52, 0.45, black)
        for i in range(4):
            for j in range(2):
                oval(3.321, 1.506 + j * 0.211, d - 0.158 + i * 0.1, 0.015, 0.037, 0.021, "dcb569", 6)
    box(3.018, 2.012, -5.95, 0.072, 1.479, 0.433, black)
    for i in range(15):
        box(2.979, 2.613 - 0.087 * i, -5.939, 0.009, 0.012, rng.uniform(0.157, 0.349), linen)


def flowers(x, y, z):
    turned(x, y, z, [(0, 0.097), (0.249, 0.126), (0.285, 0.084)], "456359")
    for i in range(21):
        a, b = x + rng.uniform(-0.234, 0.234), z + rng.uniform(-0.178, 0.178)
        h = y + rng.uniform(0.427, 0.782)
        rod((x, y + 0.16, z), (a, h, b), 0.004, "254522", 4)
        oval(a, h, b, 0.037, 0.056, 0.037, rng.choice(["d96983", "af304d", "e99b9f", "f9debc", "486432"]), 6)


def counter():
    z = p["counter"]
    box(0, 0.51, z - 0.382, 6.237, 1.026, 0.721, black)
    for i in range(93):
        box(-3.06 + i * 0.0665, 0.568, z - 0.007, 0.038, 0.904, 0.052, "29272a")
    box(0, 1.05, z - 0.382, 6.354, 0.05, 0.829, oak)
    for x in (-1.34, -0.42):
        seat(x, z + 0.46, pi, 0.752)
    flowers(0.346, 1.077, z - 0.236)
    plant(2.872, 1.076, z - 0.254, 0.542)
    box(-2.187, 1.255, z - 0.363, 0.127, 0.352, 0.153, steel)
    box(-2.187, 1.397, z - 0.298, 0.568, 0.33, 0.057, black, 0.046)
    for i in range(4):
        crockery(-1.704 + i * 0.221, 1.077, z - 0.162, linen)
    # Low pastry display and trays.
    for side in (-1, 1):
        for depth in (-0.687, -0.121):
            box(1.746 + side * 0.651, 1.414, z + depth, 0.026, 0.674, 0.028, steel)
    for y in (1.105, 1.401, 1.735):
        box(1.746, y, z - 0.392, 1.348, 0.027, 0.61, steel)
        if y > 1.7:
            continue
        for i in range(4):
            x = 1.278 + i * 0.302
            turned(x, y + 0.017, z - 0.357, [(0, 0.134), (0.031, 0.143)], linen)
            turned(
                x,
                y + 0.043,
                z - 0.357,
                [(0, 0.114), (0.074, 0.131), (0.081, 0.126)],
                rng.choice(["c0874e", "652b23", "d69647"]),
            )
            for j in range(5):
                oval(
                    x + 0.073 * cos(j * 1.26),
                    y + 0.128,
                    z - 0.357 + 0.073 * sin(j * 1.26),
                    0.023,
                    0.021,
                    0.022,
                    "903248",
                    5,
                )
    # Espresso machine and grinders behind the bar, beneath the skylights.
    box(-0.973, 0.506, -14.056, 2.64, 1.011, 0.888, steel)
    box(-1.308, 1.293, -14.056, 1.312, 0.608, 0.77, zinc)
    box(-1.308, 1.523, -14.056, 1.365, 0.037, 0.816, black)
    for i in range(6):
        crockery(-1.863 + i * 0.216, 1.599, -13.883, linen)
    for x in (-0.35, 0.098):
        box(x, 1.311, -13.887, 0.096, 0.158, 0.016, zinc)
        box(x, 1.326, -13.876, 0.069, 0.061, 0.012, blue)
        turned(x, 1.005, -14.04, [(0, 0.147), (0.487, 0.135), (0.6, 0.063), (0.78, 0.173), (0.904, 0.169)], steel)
    for h in (1.058, 1.671, 2.182):
        box(0, h, -16.452, 6.329, 0.046, 0.528, oak)
        for i in range(16):
            c = rng.choice([blue, linen, "bfac82", clay, "898166"])
            turned(-2.96 + i * 0.388, h + 0.031, -16.36, [(0, 0.11), (0.264, 0.133), (0.302, 0.128)], c, 9)
    for i, x in enumerate((-2.721, -1.768, 0.957, 1.927, 2.782)):
        pendant(x, 2.255 + i * 0.071, z - 0.361, clay if i != 3 else edge)


def shell():
    box(0, -0.139, -length / 2, 2 * w, 0.278, length, "ac8873")
    box(0, 3.402, -length / 2, 2 * w, 0.126, length, linen)
    for k in (-1, 1):
        box(k * (w - 0.065), 1.69, -length / 2, 0.13, 3.38, length, "e1d5c1" if k < 0 else "efe9db")
        box(k * 2.424, 3.291, -8.568, 0.053, 0.054, 16.182, black)
        for j in range(8):
            turned(k * 2.424, 3.099, -1.548 - j * 1.886, [(0, 0.067), (0.169, 0.071), (0.205, 0.021)], black, 8)
    for d in (-4.391, -10.761):
        box(0, 3.131, d, 2 * w, 0.452, 0.363, linen)
    box(0, 1.676, -length + 0.068, 2 * w, 3.358, 0.136, "dedccf")
    rod((3.279, 2.992, -16.723), (3.279, 2.992, -3.489), 0.163, zinc, 18)
    for k in range(9):
        z = -3.51 - k * 1.548
        rod((3.279, 2.992, z), (3.279, 2.992, z - 0.042), 0.17, steel, 18)


begin()
street()
shell()
tables()
shelves()
counter()
move(0, 0, floor, 0)
save("Staal_Room")
write_floor()
for x, y, z, r in bulbs:
    oval(x, y + floor, z, r, 0.038, r, "ffe3aa", 10)
for z in (-11.991, -14.82):
    box(-0.389, 3.313 + floor, z, 2.286, 0.035, 1.292, "ebe7db")
save("Staal_Led")
export("Staal")
