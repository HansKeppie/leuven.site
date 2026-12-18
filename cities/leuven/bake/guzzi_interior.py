"""Guzzi dining rooms. Coordinates in the local frame of guzzi.py."""

import json
from math import cos, sin, pi
from pathlib import Path
from random import Random

from blender_mesh import add, box, loft, move, oval, rod, turned, vertices

plan = json.loads((Path(__file__).resolve().parents[3] / "shared/guzzi.json").read_text())
floor, arch, axis = (plan[key] for key in ["floor", "arch", "axis"])
tables = plan["tables"]
rng = Random(501)
iron, charcoal, hide, walnut = "292527", "413936", "803d2e", "593626"
ivory, linen, plaster, gold = "fff4d9", "e7dccc", "d3c5b6", "cf9553"
left, right, glass = -4.18, 2.26, -9.43


def room():
    # The grey gate next door remains separate from the dining room.
    box(-0.96, floor - 0.083, -6.464, 6.46, 0.166, 6.05, "b69f87")
    box(-1.91, floor - 0.083, -1.815, 4.55, 0.166, 3.25, "b69f87")
    for x in [left, right]:
        box(x, 1.96, -5.24, 0.148, 3.98, 10.18, plaster)
        box(x, 0.264, -4.78, 0.197, 0.20, 9.23, walnut)
    box(-0.96, 3.732, -5.29, 6.51, 0.197, 10.44, ivory)
    # A shallow barrel vault over the front tables. Include ribs on
    # either side of the opening leading to the garden room.
    for i in range(24):

        def point(k, z):
            x = k / 12 - 1
            return (-0.96 + 3.26 * x, 3.618 - 0.63 * x * x, z)

        add([point(i, -0.23), point(i + 1, -0.23), point(i + 1, arch), point(i, arch)], [(0, 3, 2, 1)], "dfd2c2")
    for sign in (-1, 1):
        centre = axis + sign * 2.23
        box(centre, 1.86, arch, 2.01, 3.74, 0.22, "b7a18d")
        box(axis + sign * 1.25, 1.214, arch, 0.166, 2.12, 0.286, "ebd6bc")
        box(axis + sign * 1.25, 2.28, arch, 0.249, 0.1, 0.325, ivory)
        for z in [arch + 0.128, arch - 0.128]:
            box(centre, 0.262, z, 2.03, 0.203, 0.049, walnut)
    for i in range(22):

        def rib(k):
            a = pi * k / 22
            return axis + 1.25 * cos(a), 2.32 + 0.848 * sin(a)

        a, b = rib(i), rib(i + 1)
        pts = [(x, y, arch + d) for d in (-0.11, 0.11) for x, y in [a, b, (b[0], 3.7), (a[0], 3.7)]]
        add(pts, [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1)], "b7a18d")
        for d in (-0.12, 0.12):
            rod((a[0], a[1], arch + d), (b[0], b[1], arch + d), 0.069, ivory, 8)
    # Line the back of the sash and close the gap over the porch soffit.
    box(-1.95, 0.566, -0.194, 4.38, 0.95, 0.126, plaster)
    box(-1.95, 1.051, -0.243, 4.36, 0.053, 0.228, walnut)
    box(-1.95, 0.264, -0.26, 4.38, 0.2, 0.059, walnut)
    box(0.562, 1.912, -1.753, 0.228, 3.654, 3.021, plaster)
    box(0.29, 1.872, -0.194, 0.349, 3.53, 0.162, plaster)
    box(1.35, 3.206, -3.203, 1.68, 0.952, 0.144, plaster)
    box(1.35, 2.76, -3.28, 1.68, 0.081, 0.085, walnut)
    for side in (-1, 1):
        for j in range(5):
            x = -1.85 + side * (2.014 - 0.068 * j)
            box(x, 2.035, -0.345, 0.074, 2.935, 0.075, linen if j % 2 else "b4a08b")
    for i, (x, z) in enumerate(tables):
        table(x, z, i)
    mural()
    garden()


def chair(x, z, direction, leather):
    first = len(vertices)
    for s in [-1, 1]:
        for d in [-1, 1]:
            rod((s * 0.213, 0.016, d * 0.205), (s * 0.146, 0.422, d * 0.12), 0.018, iron)
        rod((s * 0.181, 0.404, 0.17), (s * 0.182, 0.784, 0.246), 0.014, iron)
    box(0, 0.438, 0, 0.443, 0.071, 0.452, leather)
    # Three gently canted sections of the bent ply back.
    for k in range(-1, 2):
        j = len(vertices)
        box(0, 0.69, 0, 0.158, 0.345, 0.034, leather)
        move(j, 0.148 * k, 0, 0.234 - 0.038 * abs(k), k * 0.378)
    move(first, x, floor, z, direction)


def table(x, z, index):
    cloth = index < 2
    dark = charcoal if cloth else rng.choice([walnut, hide])
    for s in [-1, 1]:
        chair(x, z + 0.635 * s, 0 if s == 1 else pi, dark)
    y = floor + 0.77
    for a in [0, pi / 2]:
        start = len(vertices)
        box(0, 0.032, 0, 0.68, 0.054, 0.072, iron)
        move(start, x, floor, z, a)
    turned(x, floor, z, [(0.012, 0.067), (0.67, 0.052), (0.717, 0.238)], iron)
    box(x, y - 0.033, z, 0.874, 0.066, 0.788, "bb8758")
    if cloth:
        box(x, y - 0.002, z, 0.885, 0.027, 0.805, ivory)
        for s in [-1, 1]:
            box(x + s * 0.437, y - 0.159, z, 0.019, 0.329, 0.805, linen)
            box(x, y - 0.142, z + s * 0.396, 0.872, 0.286, 0.019, ivory)
        y += 0.012
    for s in [-1, 1]:
        d = z + s * 0.242
        turned(x, y, d, [(0.005, 0.098), (0.031, 0.134), (0.042, 0.132), (0.02, 0.081)], ivory, 20)
        turned(x, y + 0.018, d, [(0, 0.084), (0.005, 0.084)], linen, 18)
        for side in [-1, 1]:
            u = x + s * side * 0.17
            box(u, y + 0.013, d, 0.016, 0.018, 0.182, "b3a895")
            box(u, y + 0.011, d - s * 0.08, 0.031, 0.011, 0.058, "dfcfac")
        box(x - s * 0.244, y + 0.019, d, 0.075, 0.026, 0.172, "865337")
        u = x + s * 0.271
        turned(
            u,
            y + 0.001,
            z + s * 0.135,
            [
                (0, 0.041),
                (0.009, 0.036),
                (0.012, 0.006),
                (0.103, 0.005),
                (0.128, 0.047),
                (0.203, 0.039),
                (0.207, 0.044),
            ],
            "b9aea0",
            9,
        )
        rod((u - 0.031, y + 0.148, z + s * 0.145), (u - 0.031, y + 0.199, z + s * 0.145), 0.004, ivory, 5)
    turned(x - 0.11, y, z, [(0, 0.037), (0.18, 0.04), (0.221, 0.015), (0.31, 0.015), (0.32, 0.021)], "354130", 10)
    turned(x - 0.11, y + 0.056, z, [(0, 0.041), (0.084, 0.041)], linen, 10)
    if cloth:
        turned(x + 0.058, y, z, [(0, 0.058), (0.115, 0.074), (0.181, 0.041)], "657962", 10)
        for i in range(9):
            u = x + 0.06 + 0.149 * cos(i * 2.4)
            end = (u, y + 0.315 + 0.096 * sin(i * 1.316), z + 0.071 * sin(i * 2.4))
            rod((x + 0.058, y + 0.158, z), end, 0.005, "516437", 5)
            oval(*end, 0.054, 0.05, 0.058, rng.choice(["e3a322", "edc446", "fdefb3"]), 6)
            oval(u, end[1] + 0.022, end[2], 0.027, 0.033, 0.026, "995021", 5)
    if index == 2:
        # A slice of pizza on the little table by the wall painting.
        turned(x, y + 0.062, z + 0.242, [(0, 0.114), (0.028, 0.115)], "b64b2a", 18)
        for j in range(5):
            oval(
                x + 0.069 * cos(j * 1.257),
                y + 0.09,
                z + 0.242 + 0.069 * sin(j * 1.257),
                0.024,
                0.005,
                0.021,
                "f8d08c",
                6,
            )
    rod((x, 3.7, z), (x, 2.482, z), 0.009, iron)
    turned(x, 2.391, z, [(0, 0.147), (0.037, 0.155), (0.17, 0.046), (0.203, 0.038)], gold if cloth else iron, 14)


def mural():
    # Original cut-paper treatment of the pizzeria's slice motif.
    # Work in the wall plane, then mount it beside the two-tops.
    start = len(vertices)

    def patch(points, col, d):
        add([(x, y, d) for x, y in points], [tuple(range(len(points)))], col)

    patch(
        [(-1.73, 2.88), (-0.42, 2.55), (0.12, 2.26), (-0.16, 2.65), (-0.58, 2.89), (-1.73, 3.31)], "934e33", 0.002
    )
    patch([(-1.73, 3.27), (-0.64, 2.87), (-0.35, 2.72), (-1.73, 2.95)], "ca8856", 0.008)
    for j in range(4):
        a, b = -0.35 + 0.154 * j, 2.603 - 0.04 * j
        rod((a, b, 0.012), (a + 0.08, b - 0.235 + 0.023 * j, 0.012), 0.054, "86482d")
        rod((a + 0.08, b - 0.235 + 0.023 * j, 0.012), (a + 0.14, b - 0.295 + 0.023 * j, 0.012), 0.041, "b1704b")
    patch([(1.73, 1.61), (0.53, 1.94), (0.58, 2.30), (1.73, 2.05)], "bd7046", 0.008)
    for i in range(3):
        rod((0.39 + i * 0.14, 2.065, 0.024), (0.35 + i * 0.14, 1.907, 0.024), 0.058, "aa5935")
    patch([(-0.61, 2.083), (0.627, 2.357), (0.668, 1.974)], "b43720", 0.049)
    rod((0.627, 2.357, 0.049), (0.668, 1.974, 0.049), 0.038, "c77831")
    for x, y, r in [
        (-0.27, 2.113, 0.044),
        (0.023, 2.057, 0.05),
        (0.166, 2.17, 0.071),
        (0.367, 2.074, 0.039),
        (0.452, 2.206, 0.062),
    ]:
        oval(x, y, 0.056, r, r, 0.016, ivory, 9)
        oval(x - 0.065, y + 0.011, 0.062, 0.025, 0.048, 0.012, "425233", 7)
    rod((0.8, 2.16, 0.098), (0.47, 2.141, 0.098), 0.054, "bd7747")
    move(start, left + 0.081, 0, -3.853, pi / 2)
    for z in [-2.96, -4.63]:
        box(left + 0.73, 3.118, z, 0.173, 0.087, 0.11, iron)
        rod((left + 0.73, 3.13, z), (left + 0.515, 2.968, z), 0.063, iron)


def garden():
    # A shallow planted view within the footprint, behind the metal panes.
    box(-0.96, 1.86, -10.699, 6.52, 3.84, 0.134, "57644d")
    box(-0.96, floor - 0.083, -10.01, 6.52, 0.166, 1.184, "807160")
    for j in range(76):
        x = rng.uniform(left + 0.17, right - 0.15)
        oval(
            x,
            rng.uniform(0.53, 3.69),
            -10.492,
            0.38,
            0.55,
            0.219,
            rng.choice(["485f39", "566a47", "20362d", "354933"]),
            6,
        )
    # Stems and pointed leaves in front of the darker canopy.
    for j in range(13):
        x0 = left + 0.37 + j * 0.473
        top = rng.uniform(1.36, 3.54)
        x1 = x0 + rng.uniform(-0.341, 0.341)
        rod((x0, 0.15, -10.29), (x1, top, -10.196), 0.023, "45372d", 5)
        for k in range(40):
            t = rng.uniform(0.25, 1)
            x = x0 + (x1 - x0) * t
            y = 0.15 + (top - 0.15) * t
            z = rng.uniform(-10.225, -10.078)
            a = rng.uniform(-0.7, 1.15)
            w = (1 if k % 2 else -1) * rng.uniform(0.107, 0.3)
            u, v = w * cos(a), abs(w) * sin(a)
            add(
                [
                    (x, y, z),
                    (x + 0.58 * u - 0.31 * v, y + 0.58 * v + 0.31 * u, z + 0.057),
                    (x + u, y + v, z + 0.078),
                    (x + 0.52 * u + 0.28 * v, y + 0.52 * v - 0.28 * u, z + 0.037),
                ],
                [(0, 1, 2, 3)],
                rng.choice(["6f7641", "748954", "465839", "38472d"]),
            )
    for x in [-2.73, 0.716]:
        rod((x, 0.137, -10.08), (x, 2.53, -10.08), 0.028, iron)
        loft(
            [(x, 2.29, -10.08, 1.51, 0.515), (x, 2.606, -10.08, 0.242, 0.11), (x, 2.661, -10.08, 0.047, 0.047)],
            "c1bcad",
            12,
        )
        box(x, 0.956, -9.984, 1.088, 0.07, 0.63, walnut)
        for s in [-1, 1]:
            u = x + s * 0.512
            box(u, 0.814, -9.704, 0.399, 0.372, 0.062, "813738")
            box(u, 0.623, -9.889, 0.399, 0.06, 0.381, "723434")
            for sign in (-1, 1):
                for dz in [-0.135, 0.135]:
                    rod(
                        (u + sign * 0.182, floor, -9.889 + dz),
                        (u + sign * 0.147, 0.661, -9.889 + dz),
                        0.017,
                        iron,
                        6,
                    )
            turned(x + s * 0.311, 0.991, -9.925, [(0, 0.031), (0.123, 0.041), (0.127, 0.036)], ivory, 8)
    for y in [0.223, 1.12, 2.02, 2.813, 3.574]:
        box(-0.96, y, glass, 6.43, 0.045, 0.086, iron)
    for i in range(-4, 5):
        box(axis + i * 0.771, 1.89, glass, 0.042, 3.47, 0.085, iron)
    for s in [-1, 1]:
        x = axis + s * 0.739
        box(x, 1.351, glass + 0.054, 0.046, 2.364, 0.069, iron)
        rod((x - s * 0.096, 1.179, glass + 0.176), (x - s * 0.096, 1.54, glass + 0.176), 0.019, gold)
    box(axis, 0.359, glass + 0.04, 1.454, 0.397, 0.077, iron)
    for side in [-1, 1]:
        for j in range(6):
            x = axis + side * (2.92 - j * 0.093)
            box(x, 1.917, glass + 0.12, 0.102, 3.46, 0.092, linen if j % 2 else "b9ac9c")
    box(axis, 0.169, -8.843, 1.32, 0.014, 0.811, "ab5530")
    for i in range(-2, 3):
        for j in range(-1, 2):
            box(
                axis + 0.157 * i,
                0.178,
                -8.843 + 0.207 * j,
                0.071,
                0.003,
                0.085,
                "e19c60" if (i + j) % 2 else "9a3331",
            )
    for s in [-1, 1]:
        for i in [0, 1]:
            box(axis + s * (0.555 - 0.086 * i), 0.179, -8.843, 0.046, 0.008, 0.808, "344e64")


def lights():
    for x, z in tables:
        oval(x, 2.369, z, 0.082, 0.062, 0.082, "ffe3ab", 9)
    for j in range(12):
        x = -4 + j * 0.543
        y = 2.998 + 0.08 * cos(j * 1.37)
        oval(x, y, -9.732, 0.041, 0.067, 0.041, "ffbf69", 7)
        rod((x, y, -9.732), (x, 3.65, -9.732), 0.009, iron, 5)
