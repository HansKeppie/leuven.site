"""Zarza at Bondgenotenlaan 92. The upper stone façade lives in bond_square.py."""

import json
import sys
from pathlib import Path
from math import cos, sin, pi
from random import Random

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from shop_elevation import begin, export, pane

p = json.loads((here.parents[2] / "shared/zarza.json").read_text())
rng = Random(2870231)
w, floor, depth = p["halfWidth"], p["floor"], p["depth"]
rear = 2 * p["rise"]
stone, cream, coal, brass, oak, walnut = "d1c5af", "f0e2cc", "29252a", "ce9351", "bc8555", "59362a"
leather, bronze, glass, linen = "905446", "71523b", "b4b8af", "d3b9a2"
lamps = []


def plant(x, y, z, size):
    turned(x, y, z, [(0, 0.136 * size), (0.275 * size, 0.194 * size)], "aaa291", 10)
    for i in range(13):
        a = i * 2.4
        dx, dz = 0.34 * size * cos(a), 0.34 * size * sin(a)
        h = size * rng.uniform(0.55, 1.05)
        root = (x, y + 0.259 * size, z)
        top = (x + dx, y + h, z + dz)
        rod(root, top, 0.006 * size, "45572e", 4)
        for k in (-1, 1):
            d = 0.084 * k * size
            mid = (x + dx * 0.74, y + h * 0.78, z + dz * 0.74)
            b = (mid[0] + d * sin(a), mid[1], mid[2] - d * cos(a))
            add(
                [root, b, top, (mid[0], mid[1] + 0.049, mid[2])],
                [(0, 1, 3), (1, 2, 3)],
                rng.choice(["3f552e", "567532", "91a458"]),
            )


def entrance():
    # Projecting stone corbels, open wooden leaf and etched menu plaque.
    for x, b in [(-2.586, 0.375), (-0.805, 0.443), (0.805, 0.241), (2.548, 0.45)]:
        box(x, 1.622, 0.192, b, 4.316, 0.639, stone)
        box(x, 0.365, 0.249, b + 0.042, 1.423, 0.614, "827d72")
        for i in range(4):
            box(x, 3.319 + 0.099 * i, 0.344, b + 0.09 * i, 0.097, 0.46 + 0.067 * i, "e0d4c1")
        for k in (-1, 1):
            for i in range(4):
                rod((x, 3.047, 0.521), (x + k * (0.045 + i * 0.026), 3.29 - i * 0.012, 0.614), 0.042, cream, 6)
        for i in range(3):
            oval(x, 3.018 - i * 0.083, 0.529, 0.047 - i * 0.009, 0.046, 0.039, "b19c7d", 6)
    # Hinge on the outside jamb, clear of the walking line.
    box(p["door"] - 0.611, 1.848, -0.311, 0.092, 3.668, 1.454, walnut)
    for y in (0.22, 1.84, 3.48):
        box(-2.236, y, -0.302, 0.086, 0.164, 1.388, "825236")
    for a, b in [(0.116, 1.82), (1.85, 3.52)]:
        rod((-2.223, a, 0.241), (-2.223, b, -0.88), 0.045, oak, 7)
    rod((-2.156, 1.306, -0.823), (-2.156, 1.701, -0.823), 0.024, brass)
    box(-0.805, 1.856, 0.546, 0.365, 0.94, 0.037, "baa992")
    sign("Zarza", -0.805, 2.117, 0.569, 0.302, 0.109, coal)
    for j in range(7):
        box(-0.805, 1.952 - j * 0.044, 0.568, 0.22 if j % 3 else 0.137, 0.009, 0.007, bronze)
    sign("92", -0.805, 1.492, 0.571, 0.14, 0.083, coal)
    windows = []
    for x in (-0.019, 1.608):
        box(x, 0.236, 0.153, 1.43, 1.725, 0.66, "938b7f")
        box(x, 1.091, 0.223, 1.526, 0.114, 0.821, stone)
        windows.append(pane(x, 1.127, 3.733, 1.397, coal, z=0.518, mullions=0, transom=2.683))
        for i in range(2):
            box(x, 3.006 + i * 0.311, 0.52, 1.318, 0.032, 0.048, coal)
            box(x + (i - 0.5) * 0.443, 3.19, 0.52, 0.034, 1.031, 0.055, coal)
        box(x, 1.203, 0.697, 0.991, 0.151, 0.208, "454141")
        for j in range(24):
            u = x + rng.uniform(-0.45, 0.45)
            end = (u + rng.uniform(-0.134, 0.134), 1.42 + rng.random() * 0.16, 0.703 + rng.uniform(-0.135, 0.121))
            colour = rng.choice(["647532", "3c582a", "95a740"])
            rod((u, 1.242, 0.693), end, 0.005, colour, 4)
            for k in range(7):
                a = j + k * 2.399
                v = 1.293 + 0.028 * k
                cx, cz = (u + end[0]) * 0.5, (0.693 + end[2]) * 0.5
                dx, dz = 0.129 * cos(a), 0.133 * sin(a)
                add(
                    [
                        (cx, v, cz),
                        (cx + 0.45 * dx - 0.25 * dz, v + 0.053, cz + 0.45 * dz + 0.25 * dx),
                        (cx + dx, v + 0.066, cz + dz),
                        (cx + 0.45 * dx + 0.25 * dz, v + 0.032, cz + 0.45 * dz - 0.25 * dx),
                    ],
                    [(0, 1, 2), (0, 2, 3)],
                    colour,
                )
            if j % 4 == 0:
                oval(*end, 0.037, 0.023, 0.035, cream, 6)
    save("Zarza_Front")
    for item in windows:
        box(*item)
    box(0, floor + 1.88, -18.416, 5.38, 2.98, 0.017, "9eafb4")
    save("Zarza_ShopGlass")


def hall():
    # The lower dining floor leads up two stone treads at the end of the bar.
    for i in range(3):
        z = 0.354 - 0.001 + 0.304 * i
        box(p["door"], -0.152 * i - 0.109, z - 0.146, 1.409, 0.217, 0.31, "787270")
        box(p["door"], -0.152 * i - 0.016, z - 0.011, 1.416, 0.032, 0.039, "c6bdb0")
    stair = p["stair"]
    box(0, -0.074, stair / 2, w * 2, 0.148, -stair + 0.058, "ac8060")
    for i in (0, 1):
        z = stair - i * p["run"]
        box(0, p["rise"] * (i + 0.48), z - p["run"] * 0.5, w * 2, p["rise"] * 1.04, p["run"] + 0.009, "d4c6b3")
        box(0, p["rise"] * (i + 1) - 0.022, z, 2.36, 0.044, 0.036, oak)
    split = stair - 2 * p["run"]
    box(0, rear - 0.101, (split - depth) / 2, 2 * w, 0.202, depth + split + 0.041, "e1d3bb")
    for k in (-1, 1):
        box(k * w, 1.575, -4.787, 0.134, 3.712, 9.725, "564d4d")
        box(k * w, 1.82, -14.056, 0.134, 3.782, 9.147, "cfbba9" if k < 0 else "ffebd4")
        box(k * 1.958, 1.731, stair - 0.4, 1.676, 3.487, 0.198, "5c5051")
        for z in (stair - 0.51, stair - 0.28):
            box(k * 1.104, 1.59, z, 0.092, 3.158, 0.085, "947566")
        box(k * 2.625, 3.039, -4.737, 0.17, 0.13, 9.619, bronze)
        box(k * 2.618, 3.298, -14.015, 0.224, 0.183, 8.94, oak)
        box(k * 1.951, 3.491, -14.117, 1.626, 0.181, 9.253, linen)
    box(0, 3.208, -4.691, w * 2, 0.152, 9.976, "494441")
    box(0, 3.018, stair - 0.4, 2.23, 0.478, 0.197, "665454")
    box(0, 3.2, 0.001, 5.51, 0.262, 0.312, "564d4d")
    # Curtain folds and cast-iron radiator below the two street windows.
    for x in (-0.49, 0.757, 2.367):
        for i in range(6):
            turned(
                x + 0.05 * i,
                0,
                -0.067 + 0.08 * sin(i * 2.36),
                [(0, 0.052), (2.887, 0.049)],
                ["775f53", "917364"][i % 2],
                6,
            )
    for x in (-0.019, 1.608):
        for j in range(13):
            box(x + (j - 6) * 0.077, 0.296, 0.009, 0.059, 0.488, 0.128, coal)
    for z in (-1.9, -4.371, -7.327):
        rod((0.011, 3.195, z), (0.011, 2.717, z), 0.014, bronze)
        turned(
            0.011, 2.338, z, [(0, 0.04), (0.175, 0.061), (0.233, 0.197), (0.348, 0.217), (0.386, 0.146)], brass, 16
        )
        lamps.append((0.011, 2.354, z, 0.052))
    # A long leather banquette and narrow mirror.
    box(2.396, 0.243, -4.524, 0.563, 0.474, 7.877, leather)
    box(2.604, 0.797, -4.524, 0.132, 0.768, 7.874, "783f31")
    for j in range(34):
        box(2.542, 0.818, -0.714 - j * 0.232, 0.07, 0.698, 0.222, leather)
    box(2.648, 1.515, -4.524, 0.071, 0.64, 7.895, glass)
    for y in (1.194, 1.853):
        box(2.61, y, -4.527, 0.097, 0.036, 7.95, bronze)
    plant(2.12, 0, -0.602, 0.995)


def piano():
    # Upright, fallboard open, with two groupings of black keys per octave.
    x, z = -2.38, -3.324
    box(x, 0.624, z, 0.513, 1.248, 1.516, "231a19")
    box(x, 1.259, z, 0.597, 0.061, 1.604, "312521")
    box(-2.033, 0.714, z, 0.222, 0.081, 1.474, coal)
    for i in range(49):
        d = z + (i - 24) * 0.0276
        box(-2.034, 0.774, d, 0.213, 0.038, 0.025, cream)
        if i % 7 not in (2, 6):
            box(-2.072, 0.808, d + 0.013, 0.129, 0.033, 0.014, coal)
    for i in (-1, 0, 1):
        box(-2.077, 0.095, z + i * 0.06, 0.155, 0.029, 0.028, brass)
    box(-1.699, 0.469, z, 0.359, 0.116, 0.666, "492821")
    for a in (-1, 1):
        for b in (-1, 1):
            box(-1.699 + a * 0.126, 0.206, z + b * 0.261, 0.043, 0.412, 0.043, coal)


def bar():
    z = -6.688
    box(-1.304, 0.553, z, 0.667, 1.106, 3.588, "483a36")
    box(-1.304, 1.132, z, 0.803, 0.084, 3.701, "938575")
    for i in range(35):
        box(-0.961, 0.602, z + (i - 17) * 0.098, 0.023, 0.921, 0.089, ["59433c", "604d46", "4e3b36"][i % 3])
    box(-2.444, 1.359, z, 0.446, 2.733, 3.84, walnut)
    box(-2.183, 2.398, z, 0.177, 0.66, 3.814, coal)
    sign("Zarza", -2.082, 2.419, z, 1.11, 0.316, cream, pi / 2)
    for j in range(2):
        y = 0.925 + j * 0.551
        box(-2.221, y, z, 0.431, 0.05, 3.81, oak)
        for i in range(24):
            x = -2.141
            turned(
                x,
                y + 0.025,
                z + (i - 11.5) * 0.148,
                [(0, 0.047), (0.192, 0.047), (0.229, 0.02), (0.31, 0.02)],
                rng.choice(["3e4c28", "421f17", "955c1e", "ada467"]),
                8,
            )
            turned(
                x,
                y + 0.084,
                z + (i - 11.5) * 0.148,
                [(0, 0.048), (0.088, 0.048)],
                rng.choice([cream, brass, "934039"]),
                8,
            )
    for i in range(20):
        d = z + (i - 9.5) * 0.168
        turned(
            -1.944,
            1.736,
            d,
            [(0, 0.058), (0.093, 0.041), (0.124, 0.009), (0.242, 0.009), (0.261, 0.052)],
            glass,
            8,
        )
    box(-2.043, 2.023, z, 0.559, 0.062, 3.745, brass)
    for i in range(8):
        turned(-1.31, 1.174 + 0.014 * i, -7.282, [(0, 0.104), (0.023, 0.132)], cream, 12)
    plant(-1.332, 1.176, -5.341, 0.71)
    for i in range(3):
        lamps.append((-1.97, 1.997, z + i * 1.12 - 1.12, 0.071))


def chair(x, y, z, angle):
    start = len(vertices)
    for a in (-1, 1):
        for b in (-1, 1):
            rod((0.234 * a, 0, 0.225 * b), (0.177 * a, 0.431, 0.149 * b), 0.021, coal, 6)
    turned(0, 0.381, 0, [(0, 0.214), (0.046, 0.252), (0.11, 0.232)], "856350", 16)
    for i in range(12):
        points = []
        for k in (i, i + 1):
            a = (k - 6) * 0.222
            for y0, r in (
                (0.402, 0.233),
                (0.434, 0.268),
                (0.762 + 0.091 * cos(a), 0.281),
                (0.778 + 0.091 * cos(a), 0.255),
                (0.453, 0.217),
            ):
                points.append((r * sin(a), y0, r * cos(a)))
        add(points, [(j, j + 5, j + 6, j + 1) for j in range(4)], "946f5f", 4)
    move(start, x, y, z, angle)


def table(x, y, z, round_top):
    first = len(vertices)
    turned(0, 0, 0, [(0, 0.312), (0.042, 0.301), (0.072, 0.074), (0.743, 0.063)], coal, 10)
    if round_top:
        turned(0, 0.731, 0, [(0, 0.546), (0.062, 0.565)], "ccb497", 28)
    else:
        box(0, 0.76, 0, 0.833, 0.064, 1.126, "bc906c")
    for k in (-1, 1):
        u, d = (0, 0.341 * k) if round_top else (0.225 * k, 0)
        turned(u, 0.794, d, [(0, 0.112), (0.018, 0.156), (0.026, 0.143)], "f8efe2", 16)
        for i in range(3):
            box(u, 0.828 + i * 0.014, d + 0.005 * i, 0.187 - 0.012 * i, 0.015, 0.109, linen)
        for i in (-1, 1):
            box(u - 0.047, 0.866, d + i * 0.041, 0.053, 0.004, 0.009, cream)
        box(u + 0.021, 0.87, d, 0.047, 0.015, 0.1, "987559")
        for j in (-1, 1):
            a, b = (j * 0.192, 0) if round_top else (0, j * 0.199)
            box(u + a, 0.803, d + b, 0.02 if round_top else 0.213, 0.012, 0.213 if round_top else 0.02, "c0bdb4")
        a, b = (0.26 * k, 0.119 * k) if round_top else (0.086 * k, 0.275 * k)
        turned(a, 0.795, b, [(0, 0.031), (0.137, 0.044), (0.137, 0.038), (0.129, 0.038)], glass, 9)
        turned(a, 0.924, b, [(0, 0.037), (0.002, 0.037)], "6d7071", 9)
    c = 0.092 if round_top else -0.333
    turned(0, 0.795, c, [(0, 0.074), (0.127, 0.058)], "a36531", 9)
    for j in range(14):
        a = j * pi / 7
        rod(
            (0.075 * cos(a), 0.798, c + 0.075 * sin(a)),
            (0.058 * cos(a), 0.927, c + 0.058 * sin(a)),
            0.004,
            brass,
            4,
        )
    move(first, x, y, z)
    lamps.append((x, y + 0.949, z + c, 0.033))
    if round_top:
        for k in (-1, 1):
            chair(x, y, z + k * 0.747, 0 if k > 0 else pi)
    else:
        chair(x - 0.71, y, z, -pi / 2)


def garden():
    # Keep a shallow, non-walkable space between the windows and the white
    # courtyard wall. Actual branches move against the wall as you pass.
    end = p["garden"]
    box(0, 0.246, -20.01, w * 2, 0.183, 3.346, "ab9e8d")
    box(0, 2.207, -end, 2 * w, 4.413, 0.109, "e0ded6")
    box(0, 4.355, -20.061, 2 * w, 0.09, 3.396, "d1e6f4")
    for k in (-1, 1):
        box(k * w, 2.038, -20.039, 0.091, 4.592, 3.278, "d8d5c9")
        box(2.42 * k, 0.606, -20.072, 0.596, 0.526, 2.645, walnut)
        for i in range(10):
            oval(
                k * rng.uniform(2.31, 2.49),
                rng.uniform(0.906, 1.193),
                -18.926 - i * 0.249,
                0.274,
                0.353,
                0.291,
                rng.choice(["79925d", "4d7132", "5b743e"]),
                6,
            )
    for x, z in [(-0.617, -20.941), (1.872, -20.476)]:
        rod((x, 0.267, z), (x - 0.168, 1.343, z + 0.108), 0.152, "4a352a", 10)
        for i in range(8):
            a = i * 2.399
            joint = (x - 0.168 + cos(a) * 0.481, 1.963 + rng.uniform(-0.236, 0.621), z + 0.108 + 0.291 * sin(a))
            tip = (max(-2.51, min(2.48, x + cos(a) * 1.48)), rng.uniform(2.47, 3.465), z + 0.491 * sin(a))
            rod((x - 0.168, 1.309, z + 0.108), joint, 0.054, "574134", 7)
            rod(joint, tip, 0.037, "482f26", 6)
            for j in range(9):
                twig = (
                    max(-2.538, min(2.54, tip[0] + rng.uniform(-0.583, 0.583))),
                    tip[1] + rng.uniform(-0.277, 0.539),
                    tip[2] + rng.uniform(-0.362, 0.416),
                )
                rod(tip, twig, 0.009, "3c281c", 4)
                for k in range(10):
                    u = twig[0] + rng.uniform(-0.135, 0.135)
                    v = twig[1] + rng.uniform(-0.166, 0.139)
                    d = twig[2] + rng.uniform(-0.124, 0.124)
                    dx = 0.116 * sin(k * 2.399)
                    dy = 0.138 * cos(k * 2.399)
                    add(
                        [
                            (u - dx, v - dy, d),
                            (u + dy * 0.56, v - dx * 0.56, d - 0.064),
                            (u + dx, v + dy, d + 0.036),
                            (u - dy * 0.54, v + dx * 0.54, d + 0.051),
                        ],
                        [(0, 1, 2), (0, 2, 3)],
                        rng.choice(["67302a", "73382f", "6e3d29", "954231", "cc7751", "493426"]),
                    )
    for z in (-19.251, -20.317):
        turned(0.372, 0.336, z, [(0, 0.176), (0.041, 0.183), (0.066, 0.065), (0.564, 0.066)], "817a71", 9)
        for x in (-0.383, 0.38):
            box(0.372 + x, 0.645, z, 0.035, 0.669, 0.466, "574334")
        box(0.372, 0.919, z, 0.793, 0.069, 0.459, oak)


def atrium():
    # The roof lantern sits inside the old shell. Each pane has a separate
    # rafter and the hanging globe cages sit on alternate cross ties.
    for k in (-1, 1):
        add(
            [(0, 4.676, -9.6), (k * 1.372, 3.42, -9.6), (k * 1.372, 3.42, -18.54), (0, 4.676, -18.54)],
            [(0, 1, 2, 3)],
            "abcddd",
        )
        box(1.239 * k, 3.398, -14.056, 0.176, 0.262, 9.022, oak)
        for i in range(17):
            z = -9.643 - i * 0.55
            rod((0, 4.647, z), (k * 1.361, 3.386, z), 0.066, oak, 4)
        for z in (-9.614, -18.484):
            add([(0, 4.726, z), (k * 1.429, 3.333, z), (0, 3.333, z)], [(0, 1, 2)], linen)
    box(0, 4.589, -14.041, 0.124, 0.181, 9.038, oak)
    for i in range(3):
        z = -11.011 - 3.029 * i
        box(0, 3.363, z, 2.612, 0.161, 0.141, oak)
        rod((0, 3.384, z), (0, 2.864, z), 0.018, coal)
        for j in range(8):
            a = j * pi / 4
            mid = (0.247 * cos(a), 2.71, z + 0.247 * sin(a))
            rod((0, 2.958, z), mid, 0.011, coal, 5)
            rod((0, 2.462, z), mid, 0.011, coal, 5)
        lamps.append((0, 2.71, z, 0.117))
    garden()
    for x in (-2.477, -1.207, 0, 1.207, 2.477):
        box(x, 1.843, -18.389, 0.127, 2.975, 0.133, oak)
        box(x, 1.843, -18.305, 0.025, 2.912, 0.053, "e6b570")
    for y in (0.412, 2.625, 3.262):
        box(0, y, -18.372, 5.47, 0.137, 0.127, oak)
    for x in (-2.127, 2.127):
        plant(x, rear, -17.796, 1.721)
    for z in (-11.352, -14.351, -17.352):
        rod((2.72, 2.601, z), (2.473, 2.486, z), 0.033, brass)
        turned(2.475, 2.421, z, [(0, 0.117), (0.081, 0.138), (0.233, 0.046)], brass, 12)
        lamps.append((2.477, 2.417, z, 0.072))
    for z in p["rounds"]:
        for k in (-1, 1):
            table(1.605 * k, rear, z, True)
    # Orchid on the narrow ledge by the opening.
    turned(1.949, rear, -10.045, [(0, 0.172), (0.887, 0.128), (0.916, 0.251)], walnut, 8)
    turned(1.949, rear + 0.916, -10.045, [(0, 0.131), (0.238, 0.183)], cream, 10)
    for j in range(4):
        tip = (1.68 + 0.171 * j, 2.014 + 0.092 * sin(j * 2.15), -10.092 + 0.127 * sin(j))
        rod((1.948, 1.449, -10.04), tip, 0.009, "51733e", 4)
        for k in range(5):
            a = 2 * pi * k / 5
            oval(tip[0] + 0.049 * cos(a), tip[1] + 0.049 * sin(a), tip[2], 0.039, 0.044, 0.024, "fff9eb", 6)
        oval(*tip, 0.024, 0.021, 0.029, brass, 6)


begin()
entrance()
hall()
piano()
bar()
atrium()
for d in p["tables"]:
    table(1.669, 0, d, False)
move(0, 0, floor, 0)
save("Zarza_Room")
for x, y, z, r in lamps:
    oval(x, y + floor, z, r, r * 1.13, r * 0.99, "ffce89", 9)
save("Zarza_Led")
export("Zarza")
