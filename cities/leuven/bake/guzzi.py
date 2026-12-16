"""Guzzi, Frederik Lintsstraat 5, Leuven.

blender -b --factory-startup --python cities/leuven/bake/guzzi.py
"""

import sys
from itertools import pairwise
from math import atan2, hypot, pi
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

rng = Random(232)
left, right, door = -4.468, 5.493, 1.368
ink, black, iron, zinc, silver = "13131c", "27232b", "36363c", "777575", "b1b2b4"
ivory, paper, linen, white = "fff2d6", "fffdf3", "e5e0d1", "edf0f0"
stone, slate, base = "98938c", "5a5860", "c5bfb3"
blue, grey, wine, red = "87929a", "50515a", "732c25", "c03e2a"
gold, wood, brass = "cc9952", "59362d", "a7723a"
windows = [-3.226, -0.755, 1.721, 4.173]


def finish(part):
    save("Guzzi_" + part)


def face(a, b, low, high, front, col, t=0.15):
    box((a + b) / 2, (low + high) / 2, front - t / 2, b - a, high - low, t, col)


def frame(x, y, d, w, h, b, t, col):
    for s in (-1, 1):
        box(x + s * (w - b) / 2, y, d, b, h, t, col)
        box(x, y + s * (h - b) / 2, d, w - 2 * b, b, t, col)


def panels(x, y, d, w, h, cols, rows, bar, col):
    frame(x, y, d, w, h, bar * 2, 0.065, col)
    for i in range(1, cols):
        box(x - w / 2 + w * i / cols, y, d, bar, h - bar, 0.043, col)
    for j in range(1, rows):
        box(x, y - h / 2 + h * j / rows, d + 0.002, w - bar, bar, 0.042, col)


def street_wall():
    # Keep the display, porch, gate, upper windows and their reveals
    # hollow. The neighbouring buildings meet the white render at d=0.
    for a, b in [(left, -3.976), (0.027, 0.658), (2.078, 2.658), (5.096, right)]:
        face(a, b, -0.32, 3.519, 0.024, white, 0.277)
        face(a, b, -0.28, 0.22, 0.051, base, 0.165)
    face(-3.976, 0.027, -0.32, 1.068, 0.024, white, 0.28)
    face(-3.976, 0.027, -0.28, 0.22, 0.051, base)
    face(left, right, 3.519, 4.765, 0.024, white, 0.29)
    a = left
    for x in windows:
        face(a, x - 0.557, 4.765, 6.65, 0.024, white, 0.29)
        a = x + 0.557
    face(a, right, 4.765, 6.65, 0.024, white, 0.29)
    face(left, right, 6.65, 7.777, 0.024, white, 0.29)
    for y, h, d, c in [
        (4.52, 0.057, 0.105, slate),
        (4.603, 0.15, 0.152, stone),
        (4.704, 0.092, 0.183, "adaea9"),
        (7.238, 0.066, 0.148, stone),
        (7.569, 0.161, 0.147, linen),
        (7.719, 0.105, 0.32, white),
        (7.80, 0.091, 0.39, slate),
    ]:
        face(left, right, y - h / 2, y + h / 2, d, c, d + 0.046)
    for x in windows:
        frame(x, 5.692, 0.008, 1.426, 2.191, 0.157, 0.234, "949592")
        frame(x, 5.68, -0.08, 1.146, 1.939, 0.027, 0.093, slate)
    # Short stone return behind the drainpipe hides the last 16 cm of
    # a generated window surround on the adjoining brick wall.
    face(left - 0.188, left + 0.039, -0.21, 2.384, 0.066, base, 0.142)
    # Quoin surrounds and water table at street level.
    for a, b, lo in [(-3.976, 0.027, 1.068), (2.658, 5.096, 0.15)]:
        face(a - 0.155, b + 0.155, 3.495, 3.668, 0.117, base, 0.232)
        for u in [a - 0.077, b + 0.077]:
            face(u - 0.077, u + 0.077, lo, 3.498, 0.107, base, 0.237)
        face(a - 0.154, b + 0.154, lo - 0.138, lo, 0.172, stone, 0.345)
        face(a - 0.177, b + 0.177, lo - 0.06, lo, 0.221, base, 0.381)
    finish("FineStone")

    for i in range(27):
        x = left + 0.176 + i * 0.3695
        box(x, 7.532, 0.176, 0.108, 0.166, 0.28, white)
        box(x, 7.439, 0.122, 0.093, 0.045, 0.211, base)
    for x in windows:
        panels(x, 5.699, -0.109, 1.105, 1.88, 3, 4, 0.02, white)
        box(x, 5.699, -0.067, 1.11, 0.079, 0.053, "d4d7d2")
    for u in (left + 0.057, right - 0.055):
        rod((u, -0.061, 0.158), (u, 7.701, 0.158), 0.047, zinc)
        for y in (0.481, 2.446, 4.157, 7.059):
            rod((u, y, 0.158), (u, y + 0.055, 0.158), 0.054, iron)
    finish("Sash")


def roof():
    # Party walls converge slightly on the eastward run. A transverse
    # ridge spans the roof, with four round-headed dormers on the street.
    profile = [(0.192, 7.821), (-1.026, 10.18), (-4.478, 11.617), (-10.968, 7.672)]
    for i, ((d, y), (e, h)) in enumerate(pairwise(profile)):
        pts = []
        for z, v in ((d, y), (e, h)):
            for u in (left - 0.054, right + 0.055):
                pts.append((u - 0.015 * z, v, z))
        add(pts, [(0, 1, 3, 2)], ["44444c", "4a4951", "504d50"][i])
        if i:
            # Rows of larger slates cover each shallower pitch. Follow
            # the same shift as the side walls up to the ridge.
            count = 11 if i == 1 else 19
            for j in range(count):
                for k in range(24):
                    panel = []
                    for edge, row in ((0, 0), (1, 0), (1, 1), (0, 1)):
                        t = (j + row * 0.967) / count
                        z = d + (e - d) * t
                        u = left + (k + edge * 0.977) * (right - left) / 24
                        panel.append((u - 0.015 * z, y + (h - y) * t + 0.019, z))
                    add(
                        panel,
                        [(0, 1, 2, 3)],
                        rng.choice(["56545b", "53525b", "57555c", "504f57"]),
                    )
        for a, b in ((0, 2), (1, 3)):
            add(
                [pts[a], pts[b], (pts[b][0], -0.38, e), (pts[a][0], -0.38, d)],
                [(0, 1, 2, 3)],
                "ad9e96",
            )
    face(left + 0.114, right + 0.224, -0.38, 7.682, -10.851, stone, 0.139)
    # Stagger the short courses of dark slate.
    for n in range(15):
        y = 7.847 + n * 0.156
        d = 0.193 - (y - 7.821) * 0.516
        for i in range(35):
            x = left + 0.156 + i * 0.294 - (n % 2) * 0.147
            if (
                x + 0.143 > right
                or x - 0.143 < left
                or min(abs(x - u) for u in windows) < 0.604
            ):
                continue
            add(
                [
                    (x + u, y + v, d - v * 0.516 + 0.024)
                    for u, v in [(-0.143, 0), (0.143, 0), (0.143, 0.15), (-0.143, 0.15)]
                ],
                [(0, 1, 2, 3)],
                rng.choice(["5d5c65", "55535b", "66636d", "575961"]),
            )
    rod((left, 7.838, 0.371), (right, 7.838, 0.371), 0.057, grey)
    rod((left + 0.06, 11.61, -4.478), (right + 0.06, 11.61, -4.478), 0.082, grey)
    finish("Roof")

    for x in windows:
        for s in (-1, 1):
            box(x + s * 0.551, 8.867, -0.631, 0.181, 2.053, 1.431, stone)
            box(x + s * 0.523, 8.916, 0.065, 0.132, 1.791, 0.151, white)
        box(x, 8.025, -0.116, 1.259, 0.362, 0.38, white)
        box(x, 9.789, -0.15, 1.214, 0.22, 0.388, white)
        panels(x, 8.941, 0.031, 0.957, 1.553, 3, 4, 0.025, white)
        box(x, 8.927, 0.082, 0.968, 0.067, 0.067, linen)
        # Extrude each shallow arch right back into the slate.
        for h, w, d, t, col in [
            (9.672, 0.641, 0.109, 0.19, white),
            (9.801, 0.684, 0.159, 0.079, base),
            (9.871, 0.717, 0.196, 0.059, grey),
        ]:
            for j in range(-6, 6):
                pts = []
                for k in (j, j + 1):
                    y = h + 0.127 * (1 - (k / 6) ** 2)
                    pts.extend(
                        [
                            (x + w * k / 6, y, d),
                            (x + w * k / 6, y + t, d),
                            (x + w * k / 6, y + t, -1.314),
                        ]
                    )
                add(pts, [(0, 3, 4, 1), (1, 4, 5, 2)], col)
    finish("Dormers")
    for x in windows:
        box(x, 5.693, -0.175, 1.146, 1.939, 0.031, "5c6674")
        box(x, 8.94, -0.028, 1.03, 1.551, 0.031, "525865")
    box(3.877, 3.049, -0.152, 2.435, 0.899, 0.027, black)
    box(door, 3.119, -0.265, 1.391, 0.731, 0.031, black)
    finish("Glass")


def lettering(x, y, z, scale, turn=0):
    # Two strips follow each bend of the tubular red and ivory letters.
    start = len(vertices)
    letters = [
        [
            (-0.755, 0.142),
            (-0.755, 0.241),
            (-0.812, 0.291),
            (-1.111, 0.291),
            (-1.16, 0.239),
            (-1.16, -0.237),
            (-1.109, -0.284),
            (-0.807, -0.284),
            (-0.755, -0.231),
            (-0.755, 0.014),
            (-0.964, 0.014),
        ],
        [
            (-0.613, 0.29),
            (-0.613, -0.219),
            (-0.561, -0.284),
            (-0.256, -0.284),
            (-0.198, -0.227),
            (-0.198, 0.29),
        ],
        [
            (-0.064, 0.291),
            (0.372, 0.291),
            (0.372, 0.225),
            (-0.071, -0.214),
            (-0.071, -0.284),
            (0.379, -0.284),
        ],
        [
            (0.506, 0.291),
            (0.943, 0.291),
            (0.943, 0.225),
            (0.502, -0.214),
            (0.502, -0.284),
            (0.951, -0.284),
        ],
        [(1.083, -0.333), (1.083, 0.326)],
    ]
    for path in letters:
        for (u, v), (p, q) in pairwise(path):
            for d, t, b, c in [(0, 0.061, 0.123, red), (0.031, 0.01, 0.063, ivory)]:
                box(
                    (p + u) * scale / 2,
                    (q + v) * scale / 2,
                    d * scale,
                    (hypot(p - u, q - v) + b * 0.43) * scale,
                    b * scale,
                    t * scale,
                    c,
                    atan2(q - v, p - u),
                )
    add(
        [
            (scale * (1.083 + u), v * scale, 0.033 * scale)
            for u, v in [(-0.083, 0.312), (0.083, 0.312), (0, 0.408)]
        ],
        [(0, 1, 2)],
        red,
    )
    move(start, x, y, z, turn)


def signs():
    lettering(-1.944, 4.046, 0.134, 1)
    for x in (-3.064, -2.324, -1.647, -0.852):
        box(x, 4.047, 0.078, 0.032, 0.462, 0.093, grey)
    rod((left + 0.168, 4.463, 0.104), (right - 0.073, 4.463, 0.104), 0.021, iron)
    for x in (-3.835, -0.281):
        rod((x, 4.468, 0.104), (x, 4.506, 0.354), 0.034, zinc)
    box(-2.057, 4.478, 0.361, 3.713, 0.074, 0.083, iron)
    finish("Name")

    u, y, d = 4.097, 4.035, 0.486
    box(u, y, 0.066, 0.094, 0.502, 0.123, iron)
    for s in (-1, 1):
        box(u, y + 0.147 * s, 0.176, 0.052, 0.044, 0.211, black)
    rod((u - 0.078, y, d), (u + 0.078, y, d), 0.378, black, 44)
    for s in (-1, 1):
        rod((u + s * 0.077, y, d), (u + s * 0.087, y, d), 0.351, ivory, 44)
        rod((u + s * 0.087, y, d), (u + s * 0.091, y, d), 0.306, brass, 44)
        rod((u + s * 0.091, y, d), (u + s * 0.092, y, d), 0.298, ivory, 44)
        lettering(u + s * 0.101, y, d, 0.224, pi * s / 2)
    finish("Box")


def portal():
    # The pilasters take a heavy slab under a narrow projecting cap.
    for s in (-1, 1):
        x = door + s * 0.862
        for y, h, w, z, t in [
            (0.244, 0.505, 0.391, 0.078, 0.361),
            (0.51, 0.09, 0.347, 0.068, 0.328),
            (1.621, 2.184, 0.292, 0.056, 0.29),
            (2.704, 0.097, 0.325, 0.058, 0.327),
            (2.8, 0.087, 0.355, 0.069, 0.36),
            (3.174, 0.676, 0.27, 0.059, 0.243),
            (3.515, 0.113, 0.351, 0.077, 0.329),
        ]:
            box(x, y, z, w, h, t, stone if y > 0.4 else base)
        for k in range(-2, 3):
            rod(
                (x + 0.047 * k, 2.854, 0.182),
                (x + 0.047 * k, 3.484, 0.182),
                0.016,
                base,
            )
        for i in [0, 1, 2]:
            box(x, 2.626 + i * 0.313, 0.218, 0.083, 0.05, 0.066, zinc, 0.25 * pi)
        box(x, 1.569, 0.197, 0.193, 2.016, 0.031, "83807b")
        frame(x, 1.582, 0.214, 0.193, 2.034, 0.022, 0.016, "afa59a")
    for y, h, w, d, c in [
        (3.649, 0.201, 1.98, 0.217, "88847c"),
        (3.768, 0.056, 2.14, 0.242, base),
        (3.828, 0.065, 2.247, 0.269, stone),
        (3.901, 0.096, 2.372, 0.31, slate),
    ]:
        face(door - w / 2, door + w / 2, y - h / 2, y + h / 2, d, c, d + 0.191)
    box(door, 0.061, 0.012, 1.488, 0.176, 0.575, base)
    box(door, 0.106, -0.082, 1.342, 0.102, 0.182, grey)
    finish("Surround")

    for s in (-1, 1):
        x = door + s * 0.663
        box(x, 1.982, -0.129, 0.097, 3.305, 0.174, grey)
        box(x, 1.382, -0.342, 0.081, 2.518, 0.452, black)
    box(door, 2.654, -0.129, 1.299, 0.133, 0.182, iron)
    box(door, 3.088, -0.148, 0.058, 0.784, 0.084, iron)
    for x, c in [(2.439, white), (0.204, gold)]:
        box(x, 1.718, 0.052, 0.145, 0.16, 0.053, c)
        box(x, 1.331, 0.066, 0.12, 0.438, 0.057, black)
        for i in range(3):
            box(x, 1.232 + i * 0.086, 0.1, 0.086, 0.055, 0.017, silver)
            box(x - 0.021, 1.231 + i * 0.086, 0.11, 0.029, 0.03, 0.009, iron)
    sign("5", 2.439, 1.718, 0.081, 0.079, 0.114, ink)
    box(0.204, 1.71, 0.082, 0.084, 0.012, 0.011, black)
    finish("Entry")

    # A shallow, playable vestibule. The closed inner door keeps the
    # continuation of the dining room a glimpse through the glass.
    for s in (-1, 1):
        x = door + 0.783 * s
        box(x, 1.436, -1.718, 0.216, 3.102, 3.115, "953d33" if s == 1 else linen)
        box(x, 0.465, -1.692, 0.246, 0.962, 3.029, wood)
        box(x, 0.951, -1.692, 0.274, 0.064, 3.03, brass)
        for j in range(5):
            box(x, 0.555, -0.413 - j * 0.539, 0.26, 0.627, 0.438, "6a453b")
    box(door, 2.759, -2.296, 1.509, 0.158, 4.167, linen)
    box(door, 0.025, -2.366, 1.422, 0.237, 4.221, black)
    for i in range(4):
        for j in range(11):
            box(
                door + (i - 1.5) * 0.331,
                0.133,
                -0.329 - 0.334 * j,
                0.327,
                0.055,
                0.33,
                ink if (i + j) % 2 else linen,
            )
    # Frames, lock and curved brass pull.
    frame(door, 1.389, -3.011, 1.357, 2.531, 0.141, 0.132, iron)
    frame(door, 1.675, -2.932, 1.104, 1.727, 0.044, 0.045, wood)
    box(door, 0.532, -3.009, 1.116, 0.637, 0.123, grey)
    frame(door, 0.567, -2.926, 0.917, 0.343, 0.032, 0.058, iron)
    for s in (-1, 1):
        box(door + 0.353 * s, 1.648, -2.962, 0.037, 1.628, 0.051, wood)
    for y in (1.396, 2.176):
        box(door, y, -2.95, 1.057, 0.04, 0.053, wood)
    rod((1.79, 0.941, -2.812), (1.79, 1.53, -2.812), 0.022, gold)
    for y in (1.001, 1.476):
        rod((1.79, y, -2.812), (1.79, y, -2.949), 0.018, brass)
        oval(1.79, y, -2.923, 0.047, 0.047, 0.018, gold)
    for s in (-1, 1):
        box(door + 0.742 * s, 1.451, -3.778, 0.139, 3.094, 1.324, wood)
    box(door, 1.547, -4.301, 1.637, 3.167, 0.171, wine)
    box(door, 1.486, -4.171, 1.031, 0.666, 0.138, wood)
    sign("GUZZI", door, 1.492, -4.088, 0.657, 0.146, ivory)
    finish("Hall")


def menu():
    # Two ivory sheets in a shallow wooden frame on a single steel post.
    x, d = -0.168, 0.412
    box(x, 0.027, d, 0.405, 0.055, 0.375, iron)
    rod((x, 0.056, d), (x, 0.938, d), 0.024, zinc)
    box(x, 1.178, d, 0.508, 0.72, 0.061, brass)
    frame(x, 1.178, d + 0.037, 0.511, 0.723, 0.032, 0.021, gold)
    for s in (-1, 1):
        u = x + 0.109 * s
        box(u, 1.178, d + 0.033, 0.21, 0.642, 0.006, paper)
        if s < 0:
            sign("GUZZI", u, 1.45, d + 0.039, 0.114, 0.036, wine)
        for i in range(3):
            y = 1.392 - i * 0.171
            box(u, y, d + 0.037, 0.078, 0.011, 0.002, wine)
            for k in range(5):
                box(
                    u - 0.015,
                    y - 0.022 - k * 0.021,
                    d + 0.038,
                    rng.uniform(0.077, 0.141),
                    0.005,
                    0.002,
                    grey,
                )
                box(
                    u + 0.074,
                    y - 0.022 - k * 0.021,
                    d + 0.038,
                    0.022,
                    0.005,
                    0.002,
                    grey,
                )
    finish("Menu")


def print_card(x, y, d, w, h, bold):
    # Small framed graphics and menus behind the panes. No invented prices.
    box(x, y, d, w, h, 0.025, black)
    box(x, y, d + 0.017, w * 0.88, h * 0.914, 0.01, ivory if bold else white)
    if bold:
        box(x, y + h * 0.06, d + 0.024, w * 0.825, h * 0.633, 0.006, gold)
        for i, col in enumerate((wine, blue, brass)):
            box(
                x + w * (i - 1) * 0.142,
                y + 0.017,
                d + 0.029 + i * 0.003,
                w * 0.239,
                h * 0.423,
                0.003,
                col,
                -0.292,
            )
    else:
        box(x - 0.113 * w, y + 0.065 * h, d + 0.024, w * 0.442, 0.268 * h, 0.006, slate)
        box(x + 0.206 * w, y + 0.198 * h, d + 0.024, w * 0.157, 0.077 * h, 0.006, red)
    for k in range(3):
        box(
            x,
            y - (0.303 + 0.04 * k) * h,
            d + 0.026,
            w * (0.45 + 0.09 * k),
            h * 0.014,
            0.004,
            iron,
        )


def display():
    panels(-1.974, 2.284, -0.055, 4.012, 2.45, 8, 4, 0.021, white)
    for i in range(-1, 2):
        box(-1.974 + i, 2.284, -0.019, 0.087, 2.415, 0.101, white)
    box(-1.974, 2.284, -0.009, 3.966, 0.094, 0.116, white)
    # Louver in the top left light, a pair of white cloth blinds in
    # the middle and two by two menus against the entrance jamb.
    box(-3.463, 2.897, -0.089, 0.934, 1.112, 0.048, black)
    box(-3.463, 3.184, 0.011, 0.811, 0.449, 0.062, grey)
    frame(-3.463, 3.184, 0.055, 0.83, 0.452, 0.031, 0.034, silver)
    for j in range(9):
        box(-3.463, 3.028 + 0.039 * j, 0.049, 0.731, 0.016, 0.024, zinc)
    for u in (-2.47, -1.47):
        box(u, 2.876, -0.234, 0.986, 1.278, 0.036, "c6c8c0")
        box(u, 2.238, -0.22, 0.984, 0.046, 0.048, base)
    for i in range(4):
        for j in range(2):
            print_card(
                -0.232 - 0.497 * i, 1.387 + 0.582 * j, -0.157, 0.372, 0.487, i == 3
            )
    print_card(-3.694, 1.399, -0.159, 0.318, 0.423, True)
    finish("Window")

    # A shallow dining bay for glancing views through the glass.
    box(-1.975, 3.551, -1.434, 4.148, 0.146, 2.677, wood)
    box(-1.975, 0.026, -1.436, 4.148, 0.161, 2.679, black)
    face(left, 0.614, -0.305, 3.675, -2.712, "493333")
    for s in (-1, 1):
        box(-1.975 + 2.102 * s, 1.693, -1.53, 0.145, 3.661, 2.818, wood)
    for x in (-3.309, -2.089, -0.87):
        rod((x, 3.663, -1.498), (x, 2.102, -1.498), 0.012, black)
        turned(
            x,
            2.111,
            -1.498,
            [(0, 0.197), (0.069, 0.17), (0.137, 0.079), (0.206, 0.039)],
            brass,
        )
        box(x, 0.926, -1.099, 0.97, 0.071, 0.66, wood)
        box(x, 0.926, -1.099, 0.976, 0.048, 0.669, linen)
        for s in (-1, 1):
            box(x + s * 0.392, 1.061, -1.29, 0.058, 0.504, 0.043, black)
            box(x + s * 0.392, 1.256, -1.29, 0.086, 0.084, 0.366, wood)
        turned(
            x,
            0.961,
            -1.241,
            [(0, 0.074), (0.29, 0.067), (0.328, 0.027), (0.41, 0.026)],
            "274532",
        )
        for s in (-1, 1):
            turned(
                x + 0.187 * s,
                0.961,
                -1.148,
                [
                    (0, 0.055),
                    (0.016, 0.01),
                    (0.102, 0.009),
                    (0.14, 0.054),
                    (0.205, 0.063),
                ],
                "967976",
                8,
            )
    finish("Room")


def gate():
    panels(3.877, 3.068, -0.073, 2.459, 0.944, 6, 2, 0.027, iron)
    face(2.653, 5.104, 2.518, 2.641, -0.02, iron)
    for i in (-1, 0, 1):
        x = 3.878 + 0.809 * i
        box(x, 1.359, -0.11, 0.797, 2.402, 0.158, "51535b")
        for k in range(3):
            y = 0.743 + k * 0.639
            box(x, y, -0.029, 0.388, 0.448, 0.047, iron)
            box(x, y, -0.005, 0.354, 0.414, 0.022, "c8cbd1" if i else grey)
            frame(x, y, 0.012, 0.401, 0.459, 0.021, 0.027, "62646b")
        print_card(x, 2.022, 0.031, 0.458, 0.552, i != 0)
    rod((3.797, 1.037, 0.069), (3.957, 1.037, 0.069), 0.023, black)
    rod((3.877, 1.037, 0.08), (3.877, 1.037, -0.044), 0.015, black)
    rod((3.877, 1.561, -0.016), (3.877, 1.561, 0.042), 0.073, blue, 20)
    rod((3.877, 1.561, 0.042), (3.877, 1.561, 0.048), 0.063, "385989", 20)
    sign("P", 3.877, 1.561, 0.052, 0.059, 0.084, paper)
    box(3.877, 1.561, 0.056, 0.139, 0.014, 0.006, red, -0.8)
    finish("Gate")


def lights():
    for x in (-3.309, -2.089, -0.87):
        oval(x, 2.096, -1.498, 0.097, 0.097, 0.097, "ffdda3")
    oval(door + 0.263, 2.92, -0.223, 0.116, 0.116, 0.109, "f5dec3")
    box(-2.057, 4.457, 0.371, 3.684, 0.057, 0.089, "fff0bf")
    finish("Led")
    for x in (-2.976, -0.972):
        add(
            [
                (x + u, y, -0.106)
                for u, y in [(-1, 1.073), (1, 1.073), (1, 3.502), (-1, 3.502)]
            ],
            [(0, 1, 2, 3)],
            "68707c",
        )
    box(door, 1.648, -3.068, 1.143, 1.76, 0.013, "65524f")
    finish("ShopGlass")


def footway():
    # Keep the existing paving. Two iron grates sit flush with its grade.
    for x, y in [(-0.784, 0.006), (3.963, -0.008)]:
        box(x, y, 0.472, 0.548, 0.025, 0.469, black)
        for j in range(16):
            box(x + (j - 7.5) * 0.032, y + 0.012, 0.472, 0.016, 0.012, 0.414, grey)
        box(x, y + 0.014, 0.472, 0.524, 0.014, 0.021, grey)
    finish("Footway")


bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
street_wall()
roof()
signs()
portal()
menu()
display()
gate()
lights()
footway()
for obj in bpy.context.scene.objects:
    if obj.data.validate():
        raise ValueError(f"Bad mesh {obj.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Guzzi.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
