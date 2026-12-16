"""Loempialand, Vlamingenstraat 72C.

blender -b --factory-startup --python cities/leuven/bake/loempialand.py
"""

import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, turned, vertices

rng = Random(218)
left, right = -1.899, 1.898
door = -0.898
brick, biscuit, iron, stone, coal, ink = (
    "9f5639",
    "c79062",
    "423e43",
    "8b7c73",
    "17141a",
    "292732",
)
linen, pearl, cream, white, yellow = "d6d1bc", "eceae1", "fff1ce", "f8f6ec", "e8c252"
ash, zinc, silver, steel, bronze = "aba8a6", "817b78", "c7beb5", "53505a", "886449"
teal, plum, moss, mint, tangerine = "258e8b", "80375b", "749137", "b9d1c8", "cc5627"
red, wine, oak, darkwood = "ad3431", "88242a", "d59c65", "7b402e"


def finish(part):
    save("Loempia_" + part)


def face(a, b, y, h, d, col, t=0.15):
    box((a + b) / 2, (y + h) / 2, d - t / 2, b - a, h - y, t, col)


def frame(x, y, d, w, h, b, t, col):
    for s in (-1, 1):
        box(x + s * (w - b) / 2, y, d, b, h, t, col)
        box(x, y + s * (h - b) / 2, d, w - 2 * b, b, t, col)


def sketch(x, y, d, w, h, col):
    add(
        [
            (x + s * w / 2, y + t * h / 2, d)
            for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))
        ],
        [(0, 1, 2, 3)],
        col,
    )


def disc(x, y, d, w, h, col, n=16):
    add(
        [
            (x + w * cos(i * 2 * pi / n), y + h * sin(i * 2 * pi / n), d)
            for i in range(n)
        ],
        [tuple(range(n))],
        col,
    )


def stroke(path, d, w, c):
    for (x, y), (u, v) in pairwise(path):
        scale = w / 2 / ((x - u) ** 2 + (y - v) ** 2) ** 0.5
        a, b = (y - v) * scale, (u - x) * scale
        add(
            [
                (x + a, y + b, d),
                (x - a, y - b, d),
                (u - a, v - b, d),
                (u + a, v + b, d),
            ],
            [(0, 1, 2, 3)],
            c,
        )


def grade(start):
    for i in range(start, len(vertices)):
        x, z, y = vertices[i]
        vertices[i] = (x, z, y + 0.011 * (1 + z) - 0.00176 * x)


def frontage(start, west):
    # Local zero is the near corner of number 74 or 70. The
    # returns diverge slightly as they run back to the restaurant.
    a, b, s = (-2.023, 1.45, 0.0651) if west else (1.727, 1.637, 0.0498)
    for i in range(start, len(vertices)):
        x, z, y = vertices[i]
        vertices[i] = (x + a + 0.1 * z, z - b - s * x, y)


def casement(x, y, d, w, h, n, col):
    frame(x, y, d, w, h, 0.066, 0.094, col)
    frame(x, y, d + 0.046, w - 0.061, h - 0.061, 0.029, 0.041, col)
    for i in range(1, n):
        box(x - w / 2 + w * i / n, y, d + 0.017, 0.067, h - 0.098, 0.096, col)
    box(x, y - h / 2 - 0.051, d + 0.044, w + 0.151, 0.094, 0.341, zinc)


def balcony(x, y, d, w, reach):
    # Slender iron rails, slatted feet and brackets beneath the sills.
    z = d + reach
    for level in [0.066, 0.936]:
        box(x, y + level, z, w, 0.032, 0.031, iron)
        for t in [-1, 1]:
            box(
                x + t * (w - 0.027) / 2,
                y + level,
                d + reach / 2,
                0.032,
                0.032,
                reach,
                iron,
            )
    for i in range(24):
        u = x + (i / 23 - 0.5) * (w - 0.029)
        box(u, y + 0.486, z, 0.018, 0.938, 0.023, coal)
    for t in [-1, 1]:
        for i in range(3):
            box(
                x + t * (w - 0.029) / 2,
                y + 0.486,
                d + reach * (i + 1) / 4,
                0.018,
                0.926,
                0.019,
                coal,
            )
    box(x, y, z - reach / 2, w - 0.023, 0.043, reach, iron)
    for i in range(5):
        box(
            x + (i - 2) * w * 0.214,
            y - 0.076,
            d + reach / 2,
            0.059,
            0.127,
            reach + 0.089,
            coal,
        )


def plant(x, y, d, scale=1):
    start = len(vertices)
    turned(
        0, 0, 0, [(0, 0.111), (0.216, 0.145), (0.221, 0.152), (0.25, 0.152)], linen, 9
    )
    for j in range(23):
        angle = j * 2.319
        u = rng.uniform(0.069, 0.247) * cos(angle)
        v = rng.uniform(0.069, 0.247) * sin(angle)
        h = rng.uniform(0.431, 0.972)
        add(
            [
                (0, 0.204, 0),
                (u - 0.028, h - 0.155, v + 0.026),
                (u, h, v),
                (u + 0.037, h - 0.113, v - 0.041),
            ],
            [(0, 1, 2, 3)],
            rng.choice([moss, "335845", "98ac48", "638441"]),
        )
    for j in range(start, len(vertices)):
        u, v, w = vertices[j]
        vertices[j] = (x + u * scale, -d + v * scale, y + w * scale)


def rake():
    # Keep the two party walls together behind the front doors.
    for i, (x, z, y) in enumerate(vertices):
        vertices[i] = (x + 0.1 * max(z, 0), z, y)


def block():
    # The deep side reveals belong to the neighbouring houses.
    # Retain the brick lit by daylight above the short wing of 70.
    face(left, right, 2.673, 9.029, -0.164, "633f31", 6.767)
    for x in [left + 0.052, right - 0.052]:
        box(x, 1.316, -3.412, 0.123, 3.546, 6.863, "bd8c68")
    face(left, right, -0.331, 2.692, -6.581, darkwood, 0.421)
    for a, b in [(left, -1.491), (1.485, right)]:
        face(a, b, 2.614, 9.021, 0.067, "a46442", 0.316)
    for y, h in [(2.624, 3.032), (5.186, 5.944), (8.102, 9.021)]:
        face(-1.492, 1.486, y, h, 0.067, "a96646", 0.286)
    rake()
    start = len(vertices)
    # Number 74 is shallower, with stone-trimmed windows on two floors.
    face(-4.326, 0.024, -0.351, 6.321, -0.254, brick, 6.986)
    for a, b in [(-4.286, -3.76), (-1.943, -1.369), (-0.324, 0.015)]:
        face(a, b, -0.261, 3.194, 0, "98533a", 0.282)
    for y, h in [(2.732, 3.204), (3.204, 3.671), (5.491, 6.322)]:
        face(-4.284, 0.015, y, h, 0.014, brick, 0.285)
    for a, b in [(-4.314, -3.518), (-2.187, -1.576), (-0.266, 0.017)]:
        face(a, b, 3.62, 5.612, 0.006, "995337", 0.302)
    face(-4.286, -1.286, -0.284, 0.657, 0.014, brick, 0.285)
    frontage(start, True)
    start = len(vertices)
    # Beyond the shallow shuttered wing the upper windows recede to
    # the same line as the restaurant doors.
    face(0, 5.492, 3.193, 9.297, -1.873, "a8593d", 6.981)
    for a, b in [(0, 1.022), (4.356, 5.487)]:
        face(a, b, 3.164, 9.294, -1.59, "a75938", 0.34)
    for y, h in [(3.106, 3.916), (5.437, 6.739), (8.224, 9.285)]:
        face(1.02, 4.359, y, h, -1.59, "aa6141", 0.337)
    for a, b in [(0, 0.707), (3.104, 3.986), (5.149, 5.443)]:
        face(a, b, -0.186, 3.433, 0, "ad5839", 0.419)
    face(0.701, 3.122, -0.212, 0.976, 0.011, "b65535", 0.371)
    face(0, 5.442, 2.426, 3.397, 0.012, "b96844", 0.416)
    face(0.028, 5.476, -0.173, 3.255, -0.625, "a05a3f", 7.854)
    frontage(start, False)
    finish("Brick")
    for y in [4.108, 7.026]:
        sketch(-0.002, y, -0.125, 2.981, 2.182, "514b57")
    start = len(vertices)
    sketch(-2.844, 1.698, -0.112, 1.951, 2.097, "544946")
    for x in [-2.856, -0.924]:
        sketch(x, 4.591, -0.124, 1.381, 1.879, "494849")
    sketch(-0.849, 2.371, -0.076, 1.149, 0.836, "453c39")
    frontage(start, True)
    start = len(vertices)
    for y in [4.678, 7.481]:
        sketch(2.694, y, -1.806, 3.395, 1.574, "435862")
    frontage(start, False)
    finish("Glass")
    for y in [4.108, 7.026]:
        casement(-0.002, y, -0.032, 2.992, 2.201, 4, ink)
        for x in [-0.404, 0.404]:
            box(x, y + 0.995, 0.027, 0.642, 0.077, 0.096, iron)
    for y, h, d, c in [
        (8.884, 0.091, 0.192, linen),
        (8.968, 0.088, 0.327, pearl),
        (9.111, 0.201, 0.428, white),
    ]:
        face(left - 0.027, right + 0.047, y, y + h, d, c, d + 0.411)
    finish("Upper")
    balcony(0, 3.057, 0.011, 3.077, 0.416)
    balcony(0, 5.971, 0.026, 3.069, 0.363)
    plant(1.168, 5.995, 0.209, 0.752)
    balcony(0.012, 9.266, -0.136, 1.863, 0.431)
    plant(0.579, 9.289, 0.142, 1.249)
    finish("Balconies")


def number74():
    start = len(vertices)
    face(-4.309, -1.362, -0.361, 0.297, 0.051, "8a8480", 0.188)
    # Closely jointed ashlar jambs, transom and pale timber door.
    for x, w, y0, y1 in [
        (-0.846, 1.049, 0.011, 2.733),
        (-2.844, 1.865, 0.656, 2.74),
        (-0.926, 1.322, 3.664, 5.484),
        (-2.848, 1.322, 3.664, 5.484),
    ]:
        n = 8 if y0 < 0.1 else 6
        for i in range(n):
            for t in [-1, 1]:
                box(
                    x + t * (w + 0.153) / 2,
                    y0 + (i + 0.5) * (y1 - y0) / n,
                    0.009,
                    0.166,
                    (y1 - y0) / n - 0.006,
                    0.138,
                    rng.choice([linen, pearl, "ccbea9"]),
                )
        box(x, y1, 0.038, w + 0.323, 0.155, 0.095, linen)
        box(x, y0, 0.049, w + 0.328, 0.117, 0.211, zinc)
        for t in [-1, 1]:
            box(
                x + t * (w - 0.036) / 2,
                (y0 + y1) / 2,
                -0.119,
                0.061,
                y1 - y0,
                0.238,
                "bdb299",
            )
        if y0 < 0.1:
            continue
        casement(x, (y0 + y1) / 2, -0.055, w - 0.021, y1 - y0, 2, linen)
        if y0 > 3:
            box(x, 3.987, 0.046, w - 0.011, 0.038, 0.049, iron)
            for i in range(6):
                a = x + (i - 2.5) * 0.212
                for t in [-1, 1]:
                    stroke(
                        [
                            (a + 0.101 * t, 3.973),
                            (a, 3.832),
                            (a - 0.026 * t, 3.853),
                            (a, 3.89),
                        ],
                        0.046,
                        0.016,
                        iron,
                    )
                disc(a, 3.911, 0.054, 0.023, 0.023, bronze, 8)
    frame(-0.846, 1.388, -0.031, 1.054, 2.718, 0.072, 0.089, pearl)
    box(-0.846, 1.074, -0.068, 0.934, 2.021, 0.067, stone)
    for i in range(6):
        box(
            -0.846 + (i - 2.5) * 0.155,
            1.077,
            -0.027,
            0.149,
            2.029,
            0.073,
            linen if i % 2 else pearl,
        )
    box(-0.846, 2.104, -0.009, 0.993, 0.075, 0.097, linen)
    rod((-0.851, 1.011, 0.013), (-0.851, 1.011, 0.083), 0.031, iron)
    sign("74", -0.467, 1.586, 0.019, 0.106, 0.085, ink)
    box(-1.666, 1.117, 0.089, 0.397, 0.296, 0.206, pearl)
    add(
        [(-1.871, 1.248, 0.207), (-1.46, 1.248, 0.207), (-1.666, 1.164, 0.211)],
        [(0, 1, 2)],
        white,
    )
    box(-1.666, 1.246, 0.201, 0.362, 0.024, 0.01, iron)
    box(-0.837, 3.174, 0.105, 1.049, 0.305, 0.059, "1a4275")
    frame(-0.837, 3.174, 0.137, 1.017, 0.278, 0.011, 0.014, pearl)
    sign("Vlamingenstraat", -0.808, 3.182, 0.147, 0.839, 0.09, white)
    sketch(-1.299, 3.251, 0.15, 0.059, 0.059, wine)
    # Projecting moulding along the eaves.
    for i in range(29):
        box(-0.076 - i * 0.147, 6.061, 0.12, 0.064, 0.071, 0.112, linen)
    for y, h, d, c in [
        (6.016, 0.031, 0.143, linen),
        (6.098, 0.193, 0.24, linen),
        (6.29, 0.061, 0.289, pearl),
        (6.336, 0.067, 0.313, zinc),
    ]:
        face(-4.296, 0.056, y, y + h, d, c, d + 0.263)
    frontage(start, True)
    finish("West")


def number70():
    start = len(vertices)
    for y in [4.678, 7.481]:
        casement(2.694, y, -1.704, 3.377, 1.574, 4, linen)
        box(2.694, y + 0.744, -1.621, 3.335, 0.181, 0.159, pearl)
    face(1.09, 4.282, 4.739, 5.389, -1.606, linen)
    for i in range(13):
        sketch(2.686, 4.767 + i * 0.05, -1.602, 3.192, 0.009, silver)
    face(-0.034, 5.487, 9.146, 9.297, -1.189, ink, 0.741)
    face(-0.042, 5.49, 9.264, 9.351, -1.099, zinc, 0.928)
    # A low step in front of the separate red door.
    face(-0.036, 5.494, 9.284, 9.311, -1.233, steel, 7.672)
    for i in range(7):
        box(0.328 + i * 0.776, 9.338, -5.069, 0.049, 0.067, 7.672, zinc)
    for a, b in [(-0.011, 3.988), (5.148, 5.417)]:
        face(a, b, -0.236, 0.269, 0.032, "918e8d")
    face(3.976, 5.155, -0.221, 0.101, 0.017, zinc, 0.591)
    sketch(1.688, 0.101, 0.038, 0.651, 0.152, coal)
    for i in range(6):
        box(1.462 + i * 0.089, 0.101, 0.044, 0.017, 0.168, 0.034, ink)
    # Closed roller shutter and a single course of upright headers.
    face(0.699, 3.106, 0.958, 2.438, -0.114, "d1d1cd")
    for i in range(30):
        sketch(1.902, 1.011 + 0.048 * i, -0.107, 2.374, 0.009, "aea9a8")
    for x in [0.742, 3.062]:
        box(x, 1.699, -0.059, 0.063, 1.509, 0.121, silver)
    box(1.896, 0.936, 0.072, 2.547, 0.084, 0.269, "938e89")
    for x, w in [(1.908, 2.462), (4.547, 1.22)]:
        for i in range(round(w / 0.076)):
            sketch(
                x + (i + 0.5 - round(w / 0.076) / 2) * 0.076,
                2.556,
                0.018,
                0.064,
                0.236,
                rng.choice(["ac5a38", "a0553d", "ae6345", "98533a"]),
            )
    box(4.566, 1.196, -0.574, 1.194, 2.532, 0.22, "6d2829")
    frame(4.566, 1.241, -0.442, 1.164, 2.42, 0.119, 0.06, "502128")
    for i in range(7):
        box(4.566 + (i - 3) * 0.131, 1.241, -0.449, 0.128, 2.106, 0.053, "772933")
    rod((4.886, 0.893, -0.372), (4.886, 1.31, -0.372), 0.017, iron)
    for y in [0.913, 1.291]:
        rod((4.886, y, -0.418), (4.886, y, -0.372), 0.017, silver)
    box(4.538, 0.645, -0.413, 0.342, 0.045, 0.009, zinc)
    sign("70", 3.771, 1.65, 0.029, 0.121, 0.093, cream)
    # Short parapet and narrow handrail.
    box(2.7, 3.437, -0.826, 5.429, 0.088, 1.717, ink)
    for x in [0.464, 2.661, 4.857]:
        box(x, 3.616, -0.024, 0.036, 0.321, 0.036, steel)
    box(2.66, 3.779, -0.028, 4.481, 0.043, 0.043, zinc)
    for x in [0.234, 5.145]:
        box(x, 3.551, -0.101, 0.44, 0.313, 0.224, "874936")
        box(x, 3.708, -0.071, 0.526, 0.061, 0.406, stone)
    # Two small street signs, read from the direction of number 68.
    for y in [2.242, 2.859]:
        box(0.337, y, 0.223, 0.052, 0.044, 0.455, steel)
        box(0.34, y, 0.461, 0.046, 0.483, 0.664, pearl)
        box(0.301, y, 0.458, 0.036, 0.431, 0.612, steel)
        box(0.256, y, 0.469, 0.074, 0.042, 0.639, zinc)
    box(0.202, 2.553, 0.474, 0.064, 1.086, 0.072, silver)
    icon = len(vertices)
    for y in [2.242, 2.859]:
        sketch(0, y, 0.001, 0.582, 0.416, "164376")
        for x, t in [(-0.138, 0.934), (-0.044, 0.674)]:
            v = y + 0.047
            disc(x, v + 0.056 * t, 0.006, 0.029 * t, 0.029 * t, white, 8)
            stroke(
                [
                    (x - 0.046 * t, v - 0.172 * t),
                    (x, v - 0.048 * t),
                    (x, v + 0.021 * t),
                ],
                0.007,
                0.037 * t,
                pearl,
            )
            stroke(
                [(x + 0.045 * t, v - 0.162 * t), (x, v - 0.046 * t)],
                0.007,
                0.03 * t,
                pearl,
            )
        disc(0.123, y - 0.044, 0.009, 0.103, 0.103, red)
        disc(0.123, y - 0.044, 0.011, 0.082, 0.082, white)
    stroke([(-0.254, 2.677), (0.254, 3.045)], 0.018, 0.048, red)
    move(icon, 0.368, 0, 0.457, pi / 2)
    frontage(start, False)
    finish("East")


def returns():
    start = len(vertices)
    face(-1.456, 0.061, -0.269, 6.34, 0.058, "d4c2b1", 0.263)
    face(-1.461, 0.067, -0.207, 0.357, 0.064, "807970")
    move(start, left, 0, 0, pi / 2 - 0.085)
    start = len(vertices)
    face(-0.027, 1.635, -0.313, 3.575, 0.038, "b5b4b1", 0.238)
    face(-0.031, 1.641, -0.291, 0.314, 0.056, "8a857e")
    face(-0.108, 1.676, 3.548, 3.622, 0.064, iron, 0.259)
    move(start, right, 0, 0, -pi / 2 - 0.1041)
    finish("FineStone")
    # The wall menu sits inside the recess on the side shared with 74.
    start = len(vertices)
    face(-1.361, -0.074, 0.136, 1.661, 0.068, ink)
    frame(-0.721, 0.709, 0.096, 1.238, 1.135, 0.018, 0.041, zinc)
    sketch(-0.721, 0.709, 0.114, 1.179, 1.087, pearl)
    sketch(-0.719, 1.473, 0.094, 1.224, 0.286, linen)
    for i in range(3):
        x = -1.145 + i * 0.434
        disc(x - 0.081, 1.475, 0.099, 0.085, 0.081, oak)
        for j in range(3):
            disc(
                x - 0.091 + 0.02 * j,
                1.468 + 0.018 * j,
                0.103,
                0.057,
                0.024,
                tangerine,
                8,
            )
        for j in range(5):
            sketch(x + 0.111, 1.552 - j * 0.035, 0.105, 0.172 - j * 0.007, 0.013, stone)
    sign("pick & mix", -0.721, 1.149, 0.119, 0.772, 0.103, wine)
    sign("menu", -0.721, 1.009, 0.119, 0.428, 0.084, wine)
    for y, r, t in [(0.722, 0.154, "6"), (0.391, 0.096, "7")]:
        for i in range(20):
            disc(
                -0.721 + r * cos(i * pi / 10),
                y + r * sin(i * pi / 10),
                0.121,
                0.012,
                0.014,
                wine,
                8,
            )
        sign(t, -0.72, y, 0.121, r * 0.924, r * 1.221, wine)
    for x, w, h in [(-1.284, 0.17, 0.48), (-0.193, 0.205, 0.937)]:
        box(x, h / 2, 0.132, w, h, 0.107, steel)
        sketch(x, h - 0.106, 0.19, w * 0.625, 0.056, linen)
    box(-0.931, 2.38, 0.096, 0.201, 0.253, 0.121, zinc)
    for i in range(3):
        box(-0.713 + i * 0.184, 2.218, 0.059, 0.184, 0.023, 0.047, ink)
    move(start, left, 0, 0, pi / 2 - 0.085)
    finish("Menu")
    # Rainwater pipes and wall fittings either side of the door.
    for x, d, h, r in [
        (1.812, 0.184, 9.084, 0.034),
        (1.653, 1.472, 3.024, 0.053),
        (-1.474, 0.084, 2.601, 0.031),
    ]:
        rod((x, 0.054, d), (x, h, d), r, zinc if x < 0 else silver, 10)
        for k in range(1, int(h * 1.6)):
            rod((x, 0.625 * k, d), (x, 0.625 * k + 0.042, d), r + 0.009, steel)
    rod((1.653, 3.024, 1.472), (1.753, 3.122, 1.594), 0.053, silver)
    rod((1.741, 2.188, 0.255), (1.72, 2.188, 1.533), 0.014, ink)
    box(1.678, 2.322, 0.744, 0.169, 0.347, 0.206, iron)
    for i in range(8):
        box(1.578, 2.203 + 0.032 * i, 0.744, 0.03, 0.013, 0.175, coal)
    finish("Pipes")


def roof():
    def pitch(a, b, eaves, tall, ridge, rear, shade):
        # Paired slate pitches with matching triangular gable ends.
        add(
            [
                (x, y, z)
                for x in [a, b]
                for y, z in [(eaves, 0.132), (tall, ridge), (eaves, rear)]
            ],
            [(0, 3, 4, 1), (1, 4, 5, 2)],
            shade,
        )
        add(
            [
                (x, y, z)
                for x in [a, b]
                for y, z in [
                    (eaves - 0.195, 0.052),
                    (tall, ridge),
                    (eaves - 0.195, rear),
                ]
            ],
            [(0, 1, 2), (5, 4, 3)],
            "ad8468",
        )
        rod((a, tall, ridge), (b, tall, ridge), 0.059, darkwood)

    pitch(left - 0.023, right + 0.021, 9.042, 12.352, -4.225, -7.41, "995039")
    rake()
    start = len(vertices)
    pitch(-4.306, 0.011, 6.287, 9.572, -3.591, -7.554, "584c46")
    frontage(start, True)
    finish("Tile")
    for x, y, d, w, h, west in [
        (0.012, 10.223, -0.226, 1.831, 1.907, False),
        (-2.141, 7.059, -0.545, 1.12, 1.117, True),
    ]:
        start = len(vertices)
        box(x, y, d - 1.189, w, h, 2.353, linen if west else ink)
        box(x, y + h / 2, d - 1.116, w + 0.087, 0.118, 2.555, steel)
        sketch(x, y, d + 0.024, w * 0.774, h * 0.868, "56606b")
        casement(x, y, d + 0.067, w * 0.793, h * 0.891, 2, linen if west else iron)
        if west:
            add(
                [
                    (x - w / 2 - 0.067, y + h / 2, d + 0.135),
                    (x + w / 2 + 0.067, y + h / 2, d + 0.135),
                    (x, y + h / 2 + 0.479, d + 0.135),
                ],
                [(0, 1, 2)],
                linen,
            )
            for t in [-1, 1]:
                box(
                    x + t * 0.31,
                    y + h / 2 + 0.233,
                    d - 0.625,
                    0.833,
                    0.082,
                    1.612,
                    steel,
                    -t * 0.633,
                )
            frontage(start, True)
        else:
            for j in range(7):
                box(x, y + (j - 3) * 0.255, d - 1.128, w + 0.017, 0.023, 2.25, zinc)
    finish("Dormers")


def fascia():
    # Ivory panel under two separately bracketed floodlights.
    face(-1.463, 1.121, 2.489, 3.012, 0.186, ink, 0.204)
    sketch(-0.17, 2.749, 0.192, 2.496, 0.451, "fff6df")
    # Bowl, rice and chopsticks.
    for i in range(6):
        a, b = i * pi / 5, i * pi / 5 + 0.155
        disc(
            -1.186 + 0.102 * cos(a),
            2.742 + 0.081 * sin(b),
            0.198,
            0.038,
            0.033,
            wine,
            10,
        )
    add(
        [
            (-1.349, 2.713, 0.201),
            (-1.277, 2.591, 0.201),
            (-1.195, 2.559, 0.201),
            (-1.112, 2.598, 0.201),
            (-1.03, 2.713, 0.201),
        ],
        [(0, 1, 2, 3, 4)],
        wine,
    )
    stroke(
        [(-1.341, 2.7), (-1.238, 2.667), (-1.114, 2.667), (-1.045, 2.693)],
        0.203,
        0.011,
        cream,
    )
    for i in range(2):
        a = (-1.202 + 0.032 * i, 2.706)
        b = (-1.013 + 0.091 * i, 2.949 - 0.061 * i)
        stroke([a, b], 0.205, 0.028, cream)
        stroke([a, b], 0.209, 0.013, wine)
    # Thin red serifs are drawn as separate feet and ascenders.
    x = -0.848
    widths = [
        0.163,
        0.144,
        0.139,
        0.23,
        0.157,
        0.038,
        0.129,
        0.036,
        0.129,
        0.144,
        0.151,
    ]
    for ch, w in zip("Loempialand", widths, strict=True):
        top = 2.91 if ch in "Lild" else 2.854
        bottom = 2.617 if ch == "p" else 2.686
        sign(ch, x + w / 2, (bottom + top) / 2, 0.201, w, top - bottom, wine)
        if ch in "Lmpln":
            for y in [2.692, top - 0.004]:
                sketch(x + 0.018, y, 0.204, 0.059, 0.011, wine)
        if ch in "dmn":
            sketch(x + w - 0.014, 2.692, 0.204, 0.056, 0.011, wine)
        x += w + 0.038
    sign("TASTE OF VIETNAM", 0.707, 2.577, 0.207, 0.629, 0.053, ink)
    for x in [-0.655, 0.296]:
        box(x, 2.981, 0.284, 0.056, 0.042, 0.242, steel)
        box(x, 2.916, 0.396, 0.247, 0.206, 0.084, iron)
        frame(x, 2.916, 0.441, 0.246, 0.199, 0.026, 0.023, coal)
        sketch(x, 2.905, 0.447, 0.177, 0.121, "869090")
        for u in [-0.107, 0.107]:
            disc(x + u, 2.925, 0.457, 0.009, 0.009, silver, 8)
    finish("Name")


def entry():
    for a, b in [(left, -1.452), (1.432, right)]:
        face(a, b, -0.214, 2.674, 0.078, "38333a", 0.332)
    face(-1.46, 1.437, 2.474, 2.653, 0.078, ink, 0.291)
    face(-1.493, 1.53, -0.147, 0.156, 0.281, "695f5e", 0.593)
    frame(-0.012, 1.323, 0.027, 2.897, 2.371, 0.077, 0.124, coal)
    for x in [-0.929, -0.012, 0.905]:
        frame(x, 1.324, 0.017, 0.914, 2.246, 0.061, 0.095, ink)
        frame(x, 1.324, -0.009, 0.798, 2.137, 0.017, 0.032, coal)
    # Silver wrap-around pull and clips with individual hinge barrels.
    for x in [-1.374, 0.446]:
        for y in [0.382, 1.286, 2.008, 2.208]:
            box(x, y, 0.067, 0.078, 0.073, 0.035, silver)
            rod(
                (x - 0.013, y - 0.067, 0.087),
                (x - 0.013, y + 0.032, 0.087),
                0.019,
                steel,
            )
            rod(
                (x - 0.013, y - 0.031, 0.087),
                (x - 0.013, y + 0.026, 0.087),
                0.02,
                silver,
            )
    for x, y0, y1 in [(-0.541, 0.859, 1.483), (0.547, 0.95, 1.288)]:
        rod((x, y0, 0.164), (x, y1, 0.164), 0.014, silver)
        for y in [y0 + 0.103, y1 - 0.104]:
            rod((x, y, 0.167), (x + 0.053, y, 0.058), 0.014, zinc)
        disc(x + 0.049, 1.148, 0.067, 0.026, 0.026, silver)
        disc(x + 0.049, 1.148, 0.071, 0.011, 0.011, iron)
    arc = [
        (-0.54 - 0.122 * sin(t * pi / 14), 1.173 + 0.156 * cos(t * pi / 14), 0.157)
        for t in range(15)
    ]
    for a, b in pairwise(arc):
        rod(a, b, 0.011, silver)
    sign("72", 1.607, 1.941, 0.084, 0.173, 0.108, "d95554")
    for y in [0.975, 1.283, 1.617]:
        box(1.616, y, 0.105, 0.214, 0.119, 0.052, bronze)
        sketch(1.599, y, 0.136, 0.146, 0.069, "67534d")
        disc(1.699, y, 0.139, 0.014, 0.017, "f3925e", 8)
    box(-1.609, 1.777, 0.117, 0.141, 0.129, 0.082, "a98d41")
    finish("Entry")
    for x in [-0.929, -0.012, 0.905]:
        sketch(x, 1.324, -0.023, 0.816, 2.171, "3e4649")
    finish("ShopGlass")
    sketch(0.905, 0.821, -0.037, 0.801, 1.179, "b6bca9")
    finish("Screen")
    # Pinned slips and decals on the glass. Avoid unsupported small print.
    for x, y, r, c in [
        (-0.636, 1.696, 0.074, pearl),
        (-0.819, 1.634, 0.063, biscuit),
        (-0.018, 1.638, 0.059, tangerine),
        (0.167, 1.673, 0.043, linen),
    ]:
        disc(x, y, 0.002, r, r, c)
        disc(x, y, 0.004, r * 0.894, r * 0.894, pearl)
        sketch(x, y, 0.006, r * 1.048, 0.023, c if c != pearl else zinc)
    for x, y, w, h, c in [
        (-1.224, 1.553, 0.137, 0.216, mint),
        (-0.768, 1.282, 0.282, 0.187, linen),
        (0.229, 1.511, 0.155, 0.206, teal),
        (-0.19, 1.554, 0.162, 0.237, cream),
        (0.908, 1.613, 0.196, 0.035, linen),
    ]:
        sketch(x, y, -0.012, w, h, c)
        if h < 0.05:
            continue
        sketch(x, y, -0.009, w * 0.901, h * 0.849, pearl)
        for i in range(5):
            sketch(
                x,
                y + h * (0.258 - 0.125 * i),
                -0.006,
                w * rng.uniform(0.39, 0.789),
                0.006,
                stone,
            )
        disc(x, y + h * 0.442, -0.001, 0.008, 0.008, red, 8)
    box(0.251, 1.684, -0.014, 0.178, 0.073, 0.016, teal)
    # Open sign hangs behind the central door.
    box(0.012, 2.079, -0.106, 0.546, 0.262, 0.064, coal, 0.075)
    for t in [-1, 1]:
        rod(
            (0.011 + t * 0.111, 2.112, -0.127),
            (0.012 + t * 0.196, 2.493, -0.143),
            0.005,
            steel,
        )
    finish("Paper")
    letters = [
        "0111010001100011000101110",
        "1111010001111101000010000",
        "1111110000111101000011111",
        "1000111001101011001110001",
    ]
    for i, bitmap in enumerate(letters):
        for k, bit in enumerate(bitmap):
            if bit == "1":
                x = i * 0.117 + (k % 5) * 0.021 - 0.205
                disc(
                    x,
                    2.136 + 0.085 * x - (k // 5) * 0.028,
                    -0.071,
                    0.009,
                    0.01,
                    rng.choice(["f44023", "fc7225", "ffe456", "89db4d"]),
                    8,
                )
    finish("Led")


def room():
    # A shallow glimpse through the shop glass, with an imagined serving
    # counter and a warm wash from the ceiling and the backlit menu.
    face(left, right, -0.063, 0.132, -0.069, "524940", 6.713)
    face(left, right, 2.528, 2.847, -0.067, "b48963", 6.891)
    face(left, right, 0.097, 2.551, -3.608, "ccaa85", 0.482)
    for t in [-1, 1]:
        box(t * 1.656, 1.343, -2.131, 0.342, 2.541, 4.145, "99785c")
    for j in range(13):
        box(
            0.326 + (j - 6) * 0.169,
            0.612,
            -2.219,
            0.159,
            0.962,
            0.686,
            oak if j % 2 else "b78858",
        )
    box(0.316, 1.119, -2.23, 2.319, 0.113, 0.84, "473332")
    box(0.339, 1.187, -2.221, 2.281, 0.049, 0.836, linen)
    # Bowls rest on a raised timber shelf.
    box(-1.273, 0.941, -1.876, 0.445, 0.087, 2.251, darkwood)
    for x, z in [(-1.194, -1.281), (-1.194, -2.101), (-0.352, -2.096), (0.832, -2.115)]:
        for i in range(3):
            turned(
                x,
                (0.978 if x < -0.9 else 1.21) + 0.051 * i,
                z,
                [(0, 0.066), (0.067, 0.119), (0.075, 0.118)],
                cream if i != 1 else mint,
                10,
            )
    for i in range(3):
        x = 0.164 + (i - 1) * 0.745
        box(x, 1.844, -3.541, 0.725, 0.871, 0.135, "572c27")
        sketch(x, 1.853, -3.468, 0.666, 0.782, "ecc690")
        sketch(x, 2.133, -3.461, 0.492, 0.087, red)
        disc(x - 0.079, 1.862, -3.459, 0.14, 0.121, tangerine, 10)
        for j in range(3):
            sketch(x, 1.657 - 0.041 * j, -3.454, 0.404 - 0.046 * j, 0.021, darkwood)
    for x in [-1.421, 1.425]:
        box(x, 2.457, -1.874, 0.086, 0.093, 3.346, "ffdf96")
    rake()
    finish("Room")


def paving():
    start = len(vertices)
    face(-1.941, 1.784, -0.132, 0.009, 1.646, "756e65", 1.731)
    for i in range(18):
        x = -1.829 + i * 0.202
        for j in range(5):
            z = 0.409 * (j + 0.5 - i % 2 * 0.5)
            if z >= 1.645:
                continue
            depth = min(0.401, 2 * min(1.644 - z, z + 0.08))
            box(
                x,
                0.008,
                z,
                0.197,
                0.025,
                depth,
                rng.choice(["ab9e8d", "968b7e", "aa9989", "a89b8b"]),
            )
    for x, w, c in [(-0.837, 0.913, "635f5b"), (1.299, 0.602, "7f7770")]:
        box(x, 0.023, 0.522, w, 0.025, 0.594, c)
        box(x, 0.033, 0.522, w - 0.053, 0.018, 0.546, steel)
    box(-0.912, 0.043, 0.522, 0.634, 0.019, 0.522, "403639")
    for j in range(9):
        box(-0.912, 0.054, 0.306 + 0.054 * j, 0.596, 0.008, 0.018, "554544")
    for x, z, w in [(0.109, 1.147, 0.155), (1.386, 1.441, 0.246)]:
        box(x, 0.018, z, w, 0.032, w, steel)
        turned(x, 0.034, z, [(0, w * 0.422), (0.003, w * 0.411)], silver)
        for j in range(9):
            rod(
                (x - 0.031 * cos(j * 2.091), 0.036, z - 0.032 * sin(j * 2.091)),
                (x - 0.064 * cos(j * 2.091), 0.036, z - 0.064 * sin(j * 2.091)),
                0.007,
                ink,
                6,
            )

    # Chequered metal plate over the step in front of the right-hand leaf.
    def ramp(z):
        return 0.169 - (z - 0.247) * 0.143

    x = 0.946
    add(
        [
            (x + t * 0.233, ramp(z), z)
            for t, z in [(-1, 0.247), (-1, 1.136), (1, 1.136), (1, 0.247)]
        ],
        [(0, 1, 2, 3)],
        "969490",
    )
    for t in [-1, 1]:
        u = x + t * 0.233
        add(
            [
                (u, h, z)
                for z, h in [
                    (0.247, 0.018),
                    (0.247, ramp(0.247)),
                    (1.136, ramp(1.136)),
                    (1.136, 0.018),
                ]
            ],
            [(0, 1, 2, 3)],
            zinc,
        )
    for j in range(15):
        for i in range(8):
            u = x + (i - 3.5) * 0.056
            z = 0.286 + j * 0.058
            d = (-1) ** (i + j)
            add(
                [
                    (u + a, ramp(z + b) + 0.004, z + b)
                    for a, b in [
                        (-0.019, -0.017 * d),
                        (-0.007, 0.008 * d),
                        (0.019, 0.017 * d),
                        (0.007, -0.008 * d),
                    ]
                ],
                [(0, 1, 2, 3)],
                silver,
            )
    grade(start)
    finish("Footway")


bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
block()
number74()
number70()
returns()
roof()
fascia()
entry()
room()
paving()
for obj in bpy.context.scene.objects:
    if obj.data.validate():
        raise ValueError(f"Bad mesh {obj.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Loempialand.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
