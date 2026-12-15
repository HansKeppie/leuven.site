"""Vismarkt shop elevations, terrace and working bakery bicycle.
Run in Blender with --factory-startup. Axes in local metres, +Z faces the street.
The origins of the wheels, pedals and handlebar agree with cycling.ts.
"""

import sys
from contextlib import contextmanager
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import (
    add,
    box,
    colours,
    faces,
    oval,
    rod,
    save,
    sign,
    smooth,
    turned,
    vertices,
)
from dataminded import office

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(1535)
cream = "f1e7d4"
stone = "bfaf94"
sand, grey = "cebea2", "7c7976"
blue = "36647e"
iron = "263334"
metal = "9c9b8e"
oak = "97603d"
honey = "efb45e"
brass = "ce9241"
dark = "191e21"
copper = "914329"
orange = "f58114"
leaf = ["557e32", "386336", "334e21", "748d31", "728c4a"]
# Collect by finish while drawing façades in survey order.
batches = {}


@contextmanager
def finish(name):
    offset = len(vertices)
    first = len(faces)
    yield
    vs, fs, cs, ss = batches.setdefault(name, ([], [], [], []))
    delta = len(vs) - offset
    vs.extend(vertices[offset:])
    fs.extend(tuple(i + delta for i in f) for f in faces[first:])
    cs.extend(colours[first:])
    ss.extend(smooth[first:])
    del vertices[offset:], faces[first:], colours[first:], smooth[first:]


def arch(x, y, z, r, h, thick, c):
    for i in range(24):
        pts = [
            (x + (r + w) * cos(t * pi / 24), y + (h + w) * sin(t * pi / 24), depth)
            for depth in [z, z - 0.127]
            for w in [0, thick]
            for t in [i, i + 1]
        ]
        add(pts, [(0, 2, 3, 1), (0, 1, 5, 4), (2, 6, 7, 3)], c)


def sash(x, y, w, h, frame, z=0.246, panes=2):
    box(x, y, z, w + 0.14, h + 0.2, 0.159, frame)
    for j in range(panes):
        px = x + (j - (panes - 1) / 2) * w / panes
        window = rng.choice(["485156", "3f494a", "34393b", "394247", "414746"])
        with finish("Ramen"):
            box(px, y, z + 0.082, w / panes - 0.05, h, 0.023, window)
            box(px, y + h * 0.308, z + 0.098, w / panes - 0.067, h * 0.344, 0.016, "607077")
        if rng.random() < 0.25:
            box(px, y - h * 0.165, z + 0.096, w / panes - 0.062, h * 0.62, 0.018, "837869")
    box(x, y + h * 0.123, z + 0.109, w, 0.061, 0.027, frame)
    box(x, y - h * 0.5 - 0.132, z - 0.016, w + 0.31, 0.127, 0.37, "aba495")
    box(x, y + h * 0.5 + 0.121, z - 0.024, w + 0.24, 0.105, 0.28, stone)


def pot(x, y, z, r, h, flowers=False):
    turned(
        x,
        y,
        z,
        [(0, r * 0.68), (h * 0.82, r), (h, r * 1.03)],
        rng.choice(["846346", "827b66", "484f50", "af8059", "938675"]),
        9,
    )
    for j in range(17):
        a = j * 2.39
        q = r * (1 + j % 4 * 0.25)
        b = h * rng.uniform(0.36, 1.22)
        p = x + q * sin(a), y + h + b, z + q * cos(a)
        add(
            [
                (x, y + h * 0.77, z),
                (
                    x + q * 0.674 * sin(a) + r * 0.45 * cos(a),
                    y + h + b * 0.74,
                    z + q * 0.674 * cos(a) - r * 0.45 * sin(a),
                ),
                p,
                (
                    x + q * 0.674 * sin(a) - r * 0.45 * cos(a),
                    y + h + b * 0.74,
                    z + q * 0.674 * cos(a) + r * 0.45 * sin(a),
                ),
            ],
            [(0, 1, 2), (0, 2, 3)],
            rng.choice(leaf),
        )
        if flowers and j % 2 == 1:
            oval(
                *p,
                r * 0.315,
                r * 0.27,
                r * 0.31,
                rng.choice(["fff0bb", "f3bbb8", "ad3858", "d47080", "ded0ea"]),
                5,
            )


def ivy(x, y, z, spread, n):
    for i in range(n):
        xx = x + rng.uniform(-spread, spread)
        b = y - rng.random() ** 2 * 0.78
        for j in range(7):
            xx += rng.uniform(-0.135, 0.135)
            yy = b - j * 0.125
            zz = z + rng.uniform(0.01, 0.132)
            add(
                [
                    (xx, yy, zz),
                    (xx + 0.125, yy - 0.097, zz + 0.05),
                    (xx + 0.038, yy - 0.25, zz + 0.07),
                    (xx - 0.123, yy - 0.084, zz + 0.05),
                ],
                [(0, 1, 2), (0, 2, 3)],
                rng.choice(leaf),
            )


def pane(x, width, h, frame=iron, door=False):
    box(x, h * 0.5, 0.249, width, h, 0.175, "262327")
    with finish("Ramen"):
        box(x, h * 0.59, 0.35, width - 0.132, h * 0.74, 0.031, "5e4d3a" if door else "504235")
    for s in [-1, 1]:
        box(x + s * (width * 0.5 - 0.051), h * 0.5, 0.454, 0.104, h, 0.266, frame)
    box(x, h, 0.423, width, 0.106, 0.258, frame)
    box(x, h - 0.56, 0.445, width, 0.057, 0.236, frame)
    box(x, 0.209, 0.458, width, 0.445, 0.229, frame)
    if door:
        rod((x - width * 0.28, 0.87, 0.61), (x - width * 0.28, 1.231, 0.61), 0.021, brass)
        box(x, h * 0.49, 0.394, width - 0.27, h * 0.42, 0.041, "282624")
        for y in [0.826, 1.357]:
            box(x, y, 0.481, width - 0.276, 0.063, 0.133, frame)
    with finish("Licht"):
        box(x, h - 0.269, 0.394, width - 0.162, 0.436, 0.017, rng.choice(["ffc674", "e8ba72", "ffd991", "efad64"]))


def loaf(x, y, z, r):
    oval(x, y, z, r * 1.28, r * 0.744, r, "b66824", 8)
    for j in [-1, 0, 1]:
        rod(
            (x + r * (j * 0.62 - 0.182), y + 0.595 * r, z + r * 0.405),
            (x + r * (j * 0.62 + 0.186), y + 0.695 * r, z - 0.29 * r),
            0.058 * r,
            "f1c47d",
            5,
        )


# Vismarkt 1–10A on the east side of the square.
def panel(a, b, y, h, d, t, c):
    box((a + b) / 2, (h + y) / 2, d, b - a, h - y, t, c)


def frame(x, w, y, h, d, c=iron, r=0.068):
    for k in (-1, 1):
        box(x + k * (w - r) / 2, (y + h) / 2, d, r, h - y, 0.096, c)
    for t in (y + r / 2, h - r / 2):
        box(x, t, d, w - 2 * r, r, 0.096, c)


def blade(x, y, w, h, d, c, label, tint=cream, sub=None):
    box(x, y, d, 0.084, h, w, c)
    for k in (-1, 1):
        rod((x, y + k * h * 0.375, 0.18), (x, y + k * h * 0.375, d + 0.15), 0.017, iron)
        sign(
            label,
            x + k * 0.055,
            y + (0.077 if sub else 0),
            d,
            w * 0.83,
            h * (0.18 if sub else 0.295),
            tint,
            k * pi / 2,
        )
        if sub:
            sign(sub, x + k * 0.055, y - 0.092, d, w * 0.822, h * 0.155, tint, k * pi / 2)


def cornice(w, h):
    for k in range(3):
        box(0, h - 0.362 + k * 0.141, 0.23, w, 0.131, 0.193 + k * 0.135, [stone, cream, iron][k])


def pitch_roof(w, y, ridge, depth, c):
    # The ridge runs away from the street, behind the shaped stone gable.
    for k in (-1, 1):
        with finish("Leien"):
            add([(k * w / 2, y, 0), (0, ridge, 0), (0, ridge, -depth), (k * w / 2, y, -depth)], [(0, 1, 2, 3)], c)
        add([(0, ridge, -depth), (k * w / 2, y, -depth), (0, y, -depth)], [(0, 1, 2)], stone)


def crest(w, y, levels, c, edge):
    # Width and height at each shoulder, up to the iron finial.
    for k in (-1, 1):
        a, b = w / 2, y
        for x, h in levels:
            if b < h:
                outline = [(0, b, 0.197), (k * a, b, 0.197), (k * x, h, 0.197)]
                if x:
                    outline.append((0, h, 0.197))
                add(outline, [tuple(range(len(outline)))], c)
            rod((k * a, b, 0.235), (k * x, h, 0.235), 0.079, edge, 7)
            a, b = x, h
    box(0, y + 0.016, 0.226, w, 0.119, 0.162, edge)
    rod((0, b, 0.216), (0, b + 0.43, 0.216), 0.024, iron)
    oval(0, b + 0.239, 0.216, 0.072, 0.077, 0.073, iron, 7)


def tiffany():
    # Dark fascia, shallow rolled blind and two side doors around
    # a single raised display window. Copper lettering on both bands.
    for y, h in [(4.959, 2.079), (8.143, 1.94)]:
        for x in (-1.818, 0, 1.818):
            sash(x, y, 1.226, h, "858687")
        box(0, y + h * 0.5 + 0.217, 0.239, 5.75, 0.143, 0.212, cream)
    cornice(5.78, 10.042)
    crest(
        5.78,
        10.012,
        [
            (2.774, 10.47),
            (2.47, 10.74),
            (2.246, 11.331),
            (2.212, 12.76),
            (2.611, 12.76),
            (2.62, 13.053),
            (2.135, 13.206),
            (1.786, 13.578),
            (1.471, 14.21),
            (1.109, 14.74),
            (0.658, 15.1),
            (0, 15.216),
        ],
        cream,
        "a69a86",
    )
    # The return of the brick neighbour narrows this roof by 45 cm.
    # Cap the change of pitch where the original roof resumes.
    with finish("Leien"):
        add(
            [
                (-2.906, 9.992, 0.12),
                (0, 14.738, 0.12),
                (2.895, 9.992, 0.12),
                (-2.966, 9.992, -6.69),
                (-0.234, 14.738, -6.69),
                (2.43, 9.992, -6.69),
            ],
            [(0, 1, 4, 3), (1, 2, 5, 4)],
            "595c5f",
        )
    with finish("Steen"):
        add(
            [
                (-2.99, 9.879, -6.14),
                (2.49, 9.879, -6.14),
                (2.414, 9.879, -6.68),
                (-3.015, 9.879, -6.68),
                (-2.99, 15.637, -6.14),
                (2.49, 13.748, -6.14),
                (2.414, 13.748, -6.68),
                (-3.015, 15.637, -6.68),
            ],
            [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)],
            "c2b9a9",
        )
    with finish("Baksteen"):
        add(
            [(2.875, 9.95, 0.015), (2.875, 12.95, 0.015), (2.407, 17.16, -6.61), (2.407, 9.95, -6.61)],
            [(0, 1, 2, 3)],
            "96614a",
        )
    for k in (-1, 1):
        box(k * 2.087, 11.693, 0.242, 0.232, 1.917, 0.156, cream)
        oval(k * 1.651, 13.304, 0.278, 0.215, 0.198, 0.071, stone, 10)
        box(k * 1.665, 13.304, 0.353, 0.229, 0.056, 0.044, cream)
    for y, w in [(10.343, 5.154), (12.787, 5.316), (13.085, 5.222)]:
        box(0, y, 0.291, w, 0.09, 0.173, stone)
    sash(0, 11.482, 1.36, 1.834, "878a8b")
    arch(0, 12.414, 0.408, 0.799, 0.38, 0.126, stone)
    for radius, z, c in [(0.492, 0.283, stone), (0.345, 0.339, iron)]:
        rod((0, 14.071, z - 0.058), (0, 14.071, z + 0.024), radius, c, 20)
    box(0, 14.071, 0.411, 0.042, 0.665, 0.041, cream)
    box(0, 14.071, 0.411, 0.672, 0.043, 0.041, cream)
    for x, w in [(-1.861, 1.263), (0, 2.439), (1.861, 1.263)]:
        with finish("Ramen"):
            box(x, 1.451, 0.217, w, 2.835, 0.048, "363438")
        frame(x, w, 0, 2.85, 0.459, "444348")
        arch(x, 2.044, 0.548, w * 0.446, 0.441, 0.08, "383438")
        if x:
            for k in [-1, 1]:
                box(x + k * w * 0.451, 1.205, 0.45, 0.115, 2.436, 0.586, iron)
            box(x, 1.138, 0.284, 0.921, 0.068, 0.052, metal)
            box(x - 0.376, 1.184, 0.329, 0.046, 0.563, 0.041, brass)
            box(x, 0.061, 0.434, w, 0.128, 0.716, grey)
    box(0, 0.29, 0.514, 2.406, 0.598, 0.294, "716f70")
    for k in (-1, 1):
        for x in (1.176, 2.488):
            turned(
                k * x,
                0.015,
                0.623,
                [(0, 0.11), (0.427, 0.106), (0.472, 0.067), (2.298, 0.067), (2.416, 0.118)],
                grey,
                9,
            )
        pot(k * 2.681, 2.628, 0.743, 0.195, 0.23, True)
        rod((k * 2.681, 2.627, 0.742), (k * 2.681, 3.389, 0.41), 0.018, iron)
    for k, col in enumerate(("e9dbc5", "f1cb55", "bf7548")):
        x = (k - 1) * 0.605
        hem = (1.084, 0.941, 1.029)[k]
        box(x, 0.602, 0.476, 0.389, 0.038, 0.237, stone)
        for side in (-1, 1):
            foot = x + side * 0.085 + (k - 1) * 0.024
            rod((foot, 0.646, 0.454), (x + side * 0.08, 1.121, 0.457), 0.041, stone)
            oval(foot, 0.65, 0.489, 0.048, 0.039, 0.082, stone, 6)
            elbow = (x + side * 0.244, 1.473, 0.475)
            hand = (x + side * 0.174, 1.235, 0.58) if side != k - 1 else (x + side * 0.156, 1.412, 0.58)
            rod((x + side * 0.164, 1.731, 0.462), elbow, 0.041, stone)
            rod(elbow, hand, 0.033, stone)
            oval(*hand, 0.034, 0.054, 0.03, stone, 6)
        turned(x, hem, 0.463, [(0, 0.23), (1.459 - hem, 0.137), (1.728 - hem, 0.217), (1.805 - hem, 0.103)], col, 9)
        rod((x, 1.79, 0.466), (x, 1.871, 0.47), 0.048, stone)
        oval(x, 1.957, 0.47, 0.088, 0.137, 0.085, stone, 8)
    box(0, 3.17, 0.423, 5.39, 0.678, 0.619, "383138")
    box(0, 2.77, 0.729, 5.29, 0.214, 0.214, "2c292b")
    sign("TIFFANY", 0, 3.174, 0.741, 1.753, 0.264, "db9979")
    sign("T I F F A N Y", 0, 2.783, 0.843, 1.38, 0.132, sand)
    box(-2.656, 1.527, 0.425, 0.232, 0.173, 0.091, cream)
    sign("1", -2.656, 1.527, 0.48, 0.054, 0.099, iron)


def bakery():
    for k in [-1, 0, 1]:
        x = k * 1.81
        for y, h in [(4.419, 1.59), (7.191, 1.861), (9.919, 1.592)]:
            sash(x, y, 1.128, h, dark)
            for s in (-1, 1):
                for t in (-1, 1):
                    box(x + s * 0.747, y + t * 0.583, 0.205, 0.226, 0.173, 0.129, stone)
        pane(x, 1.49, 3.012, dark, k == 1)
        for side in [-1, 1]:
            rod((x + side * 0.863, 0, 0.32), (x + side * 0.863, 5.319, 0.32), 0.072, stone)
            for y in [0.36, 3.19, 5.319]:
                box(x + side * 0.863, y, 0.319, 0.195, 0.16, 0.265, cream)
        arch(x, 5.371, 0.426, 0.828, 0.624, 0.126, stone)
        if k == 1:
            continue
        # The blind stops before the door on the right.
        for i in range(13):
            xx = x + (i - 6) * 0.116
            rod((xx, 3.11, 0.46), (xx, 2.792, 0.846), 0.065, copper, 7)
            box(xx, 2.711, 0.842, 0.118, 0.15, 0.058, copper)
            oval(xx, 2.64, 0.844, 0.062, 0.075, 0.034, copper, 6)
    for y in [0.28, 3.351, 6.185, 8.675]:
        box(0, y, 0.19, 5.54, 0.103, 0.206, stone)
    # The baked roof starts one window row too low. Raise just its front slope.
    roof = [
        (-2.78, 11.526, 0.06),
        (2.78, 11.526, 0.06),
        (2.918, 11.98, -3.11),
        (-2.811, 11.98, -3.11),
        (3.069, 10.759, -6.8),
        (-2.91, 10.759, -6.8),
    ]
    with finish("Leien"):
        add(roof, [(0, 1, 2, 3), (3, 2, 4, 5)], "654438")
    with finish("Baksteen"):
        for i, j in [(0, 3), (3, 5), (5, 4), (4, 2), (2, 1)]:
            a, b = roof[i], roof[j]
            add([a, b, (b[0], 9.01, b[2]), (a[0], 9.01, a[2])], [(0, 1, 2, 3)], copper)
    cornice(5.51, 11.564)
    sign("P A T I S S E R I E", -1.81, 2.087, 0.608, 1.144, 0.101)
    sign("ZUUT", -1.81, 1.774, 0.61, 1.05, 0.364)
    sign("CHOCOLATERIE", -1.81, 1.477, 0.61, 1.054, 0.103)
    for i in range(3):
        y = 0.64 + i * 0.46
        box(0, y, 0.48, 1.356, 0.057, 0.23, oak)
        for k in range(4):
            loaf((k - 1.5) * 0.303, y + 0.115, 0.508, 0.113)
        box(-1.81, 0.61 + i * 0.25, 0.482, 1.307, 0.043, 0.245, cream)
        for k in range(6):
            turned(
                -1.81 + (k - 2.5) * 0.209,
                0.635 + i * 0.25,
                0.505,
                [(0, 0.089), (0.101, 0.078), (0.126, 0.071)],
                rng.choice(["944922", "f0b887", "db8689", "f7da99"]),
                7,
            )
    box(1.81, 2.697, 0.546, 1.304, 0.477, 0.12, dark)
    sign("ZUUT", 1.81, 2.767, 0.626, 0.544, 0.154)
    sign("PATISSERIE   CHOCOLATERIE", 1.81, 2.586, 0.626, 1.132, 0.066)
    box(1.81, 1.871, 0.488, 0.656, 0.358, 0.051, "f3ddbd")
    sign("ZOUT", 1.81, 1.88, 0.522, 0.512, 0.163, blue)
    box(0.63, 0.368, 1.031, 1.224, 0.051, 0.451, oak)
    for x in [0.093, 1.16]:
        box(x, 0.172, 1.02, 0.08, 0.374, 0.39, iron)


def florist():
    for j in [-1, 0, 1]:
        pane(j * 1.855, 1.704, 2.895, iron, j == 0)
    for i in [-1, 1]:
        box(i * 1.14, 1.46, 0.57, 0.324, 3.02, 0.257, stone)
        for j in [-1, 0, 1]:
            rod((i * 1.14 + j * 0.077, 0.1, 0.699), (i * 1.14 + j * 0.077, 2.86, 0.699), 0.025, cream)
        for j in range(9):
            x = i * (1.16 + j % 3 * 0.648)
            z = 1 + j // 3 * 0.512
            if j < 6:
                box(x, 0.32, z, 0.568, 0.571, 0.461, "544538")
            pot(x, 0.6 if j < 6 else 0, z, 0.186, 0.329, True)
        # One painted word at each end of the blind and a blade at each jamb.
        blade(i * 2.736, 3.564, 0.914, 0.494, 0.887, dark, "MIRTE")
        rod((i * 2.887, 2.978, 0.421), (i * 2.887, 2.65, 2.388), 0.035, iron)
        sign("MIRTE", i * 1.813, 2.573, 2.538, 0.677, 0.139)
    add(
        [(-3.079, 3.292, 0.32), (3.079, 3.292, 0.32), (3.079, 2.668, 2.478), (-3.079, 2.668, 2.478)],
        [(0, 1, 2, 3)],
        "2b2c2d",
    )
    box(0, 2.558, 2.474, 6.158, 0.24, 0.086, dark)


def optimist():
    # The open left bay runs under the upper windows to the back of the café.
    # This miniature interior ends behind the first two tables.
    for a, b in [(-6.431, -5.789), (-2.895, -2.163), (-0.32, 1.107), (2.98, 4.611), (5.76, 6.431)]:
        with finish("Baksteen"):
            panel(a, b, -0.29, 3.466, 0.06, 0.346, "9e654c")
    for x in [-1.242, 2.043]:
        frame(x, 1.873, 0.186, 3.461, 0.244, dark, 0.097)
        with finish("Ramen"):
            box(x, 1.855, 0.17, 1.835, 3.228, 0.051, "453c33")
        for y in [0.627, 2.584]:
            box(x, y, 0.256, 1.786, 0.072, 0.113, iron)
        with finish("Licht"):
            box(x, 2.956, 0.21, 1.632, 0.596, 0.039, "b08462")
    for x, w in [(-4.343, 2.988), (5.185, 1.236)]:
        frame(x, w, -0.03, 3.50, 0.204, cream, 0.098)
        for k in (-1, 1):
            box(x + k * w * 0.482, 1.728, -0.664, 0.093, 3.478, 1.713, stone)
    for x in (-4.343, -1.242, 2.043, 5.185):
        box(x, 3.465, 0.207, 3.051 if x < -3 else 2.163, 0.165, 0.248, stone)
    box(-4.343, 1.609, -4.18, 3.1, 3.695, 0.134, "694432")
    for k in (-1, 1):
        box(-4.343 + k * 1.425, 1.58, -2.04, 0.126, 3.807, 4.207, "6c5040")
    for y in [0, 3.361]:
        box(-4.343, y, -2.013, 2.931, 0.126, 4.341, "87664f")
    with finish("Licht"):
        box(-4.343, 1.824, -4.096, 1.651, 2.692, 0.051, "d6b383")
    for x in [-4.791, -4.31, -3.878]:
        box(x, 1.79, -4.029, 0.064, 2.875, 0.106, iron)
    for z in (-0.77, -2.562):
        box(-5.12, 0.789, z, 1.128, 0.074, 0.685, oak)
        rod((-5.12, 0.04, z), (-5.12, 0.763, z), 0.072, iron)
        for k in (-1, 1):
            box(-5.091, 0.443, z + k * 0.549, 0.438, 0.054, 0.436, cream)
            box(-5.091, 0.703, z + k * 0.74, 0.434, 0.521, 0.063, cream)
            for dx in (-0.164, 0.164):
                for dz in (-0.157, 0.157):
                    box(-5.091 + dx, 0.218, z + k * 0.551 + dz, 0.05, 0.444, 0.051, iron)
        rod((-4.324, 3.293, z), (-4.324, 2.725, z), 0.018, iron)
        with finish("Licht"):
            oval(-4.324, 2.666, z, 0.128, 0.126, 0.127, "f3bb6c", 8)
    for x in [-2.667, 3.442]:
        for i in range(2):
            box(x + i * 0.53, 1.158, 0.289, 0.491, 0.674, 0.085, dark)
            box(x + i * 0.53, 1.247, 0.337, 0.298, 0.025, 0.014, grey)
    box(5.185, 1.627, -0.526, 1.255, 3.655, 0.164, "422f26")
    for j in range(7):
        box(4.709 + j * 0.163, 1.38, -0.426, 0.154, 2.683, 0.045, "513831")
    for k in range(2):
        box(5.185, 0.071 + 0.134 * k, 0.387 - 0.188 * k, 1.182, 0.135, 0.361, grey)
    box(4.801, 1.29, -0.378, 0.04, 0.392, 0.063, brass)
    box(0.373, 4.065, 0.391, 6.743, 1.164, 0.186, "86513a")
    with finish("Licht"):
        sign("O P T I M I S T", 0.373, 4.058, 0.508, 5.925, 0.647, "a77554")
    for y in (4.729, 8.128, 11.155):
        box(0, y, 0.22, 12.868, 0.111, 0.228, stone)
    for i in range(4):
        x = (i - 1.5) * 3.026
        for j, y in enumerate([6.448, 9.582, 12.531]):
            sash(x, y, 1.528, 2.542 - j * 0.459, cream)
            for side in (-1, 1):
                for k in range(3):
                    box(x + side * 0.887, y + 0.627 * (k - 1), 0.213, 0.217, 0.132, 0.137, cream)
        box(x, 4.989, 0.319, 1.594, 0.137, 0.147, "787c65")
    for i in range(14):
        ivy(-5.906 + i * 0.284, 4.734 - i * 0.049, 0.58, 0.464, 5)
    for y in (1.194, 2.067, 3.148):
        ivy(-6.092, y + 0.926, 0.601, 0.377, 9)
    for side in (-1, 1):
        for y in (4.135, 4.885):
            rod((5.821, y, 0.233), (5.821, y, 1.477), 0.027, iron)
        rod((5.821, 4.46, 1.105), (5.821 + side * 0.06, 4.46, 1.105), 0.426, "8d3824", 24)
        rod((5.821 + side * 0.061, 4.46, 1.105), (5.821 + side * 0.074, 4.46, 1.105), 0.37, cream, 24)
        sign("STELLA", 5.821 + side * 0.086, 4.474, 1.105, 0.624, 0.139, copper, side * pi / 2)
    cornice(12.88, 14.121)


def jeweller():
    # A stone niche, two metal windows and the narrow entrance below the
    # left light. Quatrefoils in the brick spandrels repeat up the gable.
    for a, b in [(-2.154, -1.906), (-0.873, 2.154)]:
        with finish("Steen"):
            panel(a, b, -0.32, 3.54, 0.063, 0.323, "d3be9c")
    for x in (-0.001, 1.359):
        with finish("Ramen"):
            box(x, 1.814, 0.238, 1.176, 2.175, 0.071, "403e3c")
        frame(x, 1.191, 0.694, 3.012, 0.324, "45484c", 0.068)
        box(x, 1.862, 0.326, 0.047, 2.161, 0.076, "45484c")
        box(x, 2.169, 0.341, 1.183, 0.054, 0.088, "45484c")
        box(x, 0.73, 0.331, 1.208, 0.081, 0.211, grey)
        for k in (-1, 1):
            xx = x + k * 0.272
            box(xx, 0.942, 0.364, 0.417, 0.056, 0.223, "6f5242")
            oval(xx, 1.121, 0.372, 0.128, 0.189, 0.077, cream, 8)
            for i in range(10):
                a = i * pi / 9
                oval(xx + 0.099 * cos(a), 1.211 - 0.141 * sin(a), 0.449, 0.016, 0.018, 0.014, brass, 4)
        for k in (-1, 1):
            box(x + k * 0.643, 1.88, 0.277, 0.135, 2.666, 0.167, stone)
    box(-1.39, 1.53, -1.786, 1.108, 3.376, 0.123, dark)
    for k in (-1, 1):
        box(-1.39 + k * 0.504, 1.42, -0.75, 0.081, 3.231, 2.058, "554a43")
    for y in (0.202, 2.64):
        box(-1.39, y, -0.727, 1.026, 0.113, 2.095, grey)
    for i in [0, 1]:
        box(-1.39, 0.062 + 0.123 * i, 0.559 - 0.256 * i, 1.047, 0.139, 0.29, grey)
    for k in (-1, 1):
        box(-1.39 + k * 0.562, 1.46, 0.234, 0.122, 2.889, 0.136, sand)
    box(-1.39, 2.823, 0.312, 0.832, 0.415, 0.082, "52453e")
    arch(-1.39, 3.023, 0.382, 0.519, 0.286, 0.091, cream)
    box(-1.39, 2.596, 0.327, 1.131, 0.116, 0.156, cream)
    blade(-0.866, 2.981, 0.896, 0.692, 0.871, dark, "Sofie", sub="Vanoosthuyse")
    box(-0.678, 1.393, 0.379, 0.146, 0.22, 0.034, iron)
    sign("6", -0.678, 1.397, 0.406, 0.071, 0.122)
    for j, y in enumerate((3.657, 6.936)):
        for x in (-1.354, 0, 1.354):
            sash(x, y + 1.79, 1.015, 2.226 if not j else 2.062, "404043")
            for k in (-1, 1):
                box(x + k * 0.608, y + 1.266, 0.242, 0.112, 3.292, 0.176, stone)
            for k in range(4):
                t = k * pi / 2
                box(x + 0.212 * cos(t), y + 0.21 * sin(t), 0.27, 0.33, 0.32, 0.117, cream, pi / 4)
                box(x + 0.212 * cos(t), y + 0.21 * sin(t), 0.343, 0.177, 0.177, 0.058, "a06145", pi / 4)
            box(x, y, 0.273, 0.475, 0.486, 0.119, cream, pi / 4)
            box(x, y, 0.339, 0.246, 0.246, 0.04, "985037", pi / 4)
    for y in (3.156, 4.145, 6.413, 7.44, 9.931, 10.33):
        box(0, y, 0.226, 4.256, 0.127, 0.225, stone)
    crest(
        4.301,
        10.358,
        [
            (2.13, 10.731),
            (1.839, 10.731),
            (1.839, 11.353),
            (1.606, 11.353),
            (1.41, 12.001),
            (1.176, 12.001),
            (0.842, 12.51),
            (0.788, 13.053),
            (0.392, 13.27),
            (0, 13.378),
        ],
        sand,
        stone,
    )
    pitch_roof(4.276, 10.381, 13.177, 4.677, "794b3a")
    sash(0, 11.162, 0.866, 1.071, iron)
    arch(0, 11.672, 0.391, 0.563, 0.219, 0.12, cream)
    for r, z, c in [(0.401, 0.305, cream), (0.291, 0.374, dark)]:
        rod((0, 12.477, z - 0.057), (0, 12.477, z + 0.04), r, c, 20)


def atelier():
    # Pop-up at 10A in September 2024. The two floor-height panes turn
    # in to the recessed door. The skewed party wall runs to the rear.
    for k in (-1, 1):
        box(k * 2.914, 2.03, 0.095, 0.738, 5.183, 0.305, "c9b9a2")
        with finish("Ramen"):
            box(k * 1.824, 2.221, 0.192, 1.443, 4.491, 0.058, "3e5152")
            box(k * 1.133, 2.206, -0.842, 0.074, 4.502, 2.087, "3c4348")
        frame(k * 1.824, 1.477, -0.067, 4.526, 0.263, dark)
        box(k * 1.823, 2.363, 0.257, 1.431, 0.079, 0.159, dark)
        box(k * 1.131, 2.367, -0.836, 0.094, 0.084, 2.22, iron)
        box(k * 1.098, 1.113, -1.942, 0.131, 2.276, 0.116, iron)
        y = 0.667 if k < 0 else 1.427
        sign("Atelier der levende kunsten", k * 1.823, y, 0.25, 1.254, 0.111, cream)
        sign("P O P - U P   A T E L I E R", k * 1.605, y - 0.12, 0.25, 0.71, 0.041, cream)
        for a in (-1, 1):
            box(k * 1.826, y + 0.087 * a, 0.236, 1.238, 0.01, 0.011, cream)
    box(0, 4.697, 0.273, 5.316, 0.506, 0.214, "70625a")
    box(0, 0.039, -0.856, 2.315, 0.138, 2.431, "756557")
    box(0, 4.48, -0.845, 2.315, 0.102, 2.466, "504945")
    box(0, 2.246, -2.116, 2.418, 4.608, 0.146, "504944")
    with finish("Ramen"):
        box(0, 1.264, -1.927, 1.85, 2.269, 0.046, "3c3b39")
    frame(0, 1.998, 0.116, 2.46, -1.881)
    box(0, 1.28, -1.862, 0.094, 2.358, 0.127, iron)
    for k in (-1, 1):
        box(k * 0.138, 1.29, -1.77, 0.035, 0.568, 0.072, metal)
    for j, y in enumerate([6.536, 9.835, 12.668]):
        for x in [-1.816, 0, 1.816]:
            sash(x, y, 1.134, 2.63 - 0.422 * j, "aba697", panes=1)
            if j == 0:
                box(x, 5.589, 0.431, 1.323, 0.041, 0.045, iron)
                for k in range(6):
                    box(x - 0.521 + k * 0.209, 5.361, 0.421, 0.017, 0.441, 0.022, iron)
        box(0, y - 1.355 + j * 0.211, 0.224, 6.39, 0.124, 0.134, sand)
    cornice(6.566, 14.028)
    # The high diagonal ridge in the city tile cuts the shop in two.
    # Replace it and both side cheeks together, keeping the rear boundary.
    eaves = [
        (-3.29, 13.921, 0.203),
        (3.29, 13.921, 0.203),
        (2.21, 16.851, -8.029),
        (-4.286, 16.851, -8.029),
        (-5.546, 13.916, -18.044),
        (0.952, 13.916, -18.044),
    ]
    with finish("Leien"):
        add(eaves, [(0, 1, 2, 3), (3, 2, 5, 4)], "5d6062")
    with finish("Baksteen"):
        for i, j in [(0, 3), (3, 4), (4, 5), (5, 2), (2, 1)]:
            a, b = eaves[i], eaves[j]
            add([a, b, (b[0], -0.32, b[2]), (a[0], -0.32, a[2])], [(0, 1, 2, 3)], "99705c")
    for x in (-1.678, 0.816):
        box(x, 14.714, -2.486, 1.397, 1.173, 2.853, grey)
        box(x, 15.322, -2.431, 1.575, 0.136, 3.146, iron)
        sash(x, 14.867, 1.206, 0.638, cream, -1.043)


# Ground profile along the east kerb, sampled from g/-1_0.
elevations = [
    (-80, 19.83),
    (-60, 19.92),
    (-50, 19.96),
    (-40, 20.05),
    (-30, 20.19),
    (-20, 20.37),
    (-10, 20.49),
    (0, 20.59),
    (10, 20.76),
    (20, 21.01),
]


def grade(u):
    for (x, y), (a, b) in pairwise(elevations):
        if u <= a:
            return y + (u - x) * (b - y) / (a - x)
    return 21.01


# Draw one façade on each measured wall. Save solid surfaces and emissive
# highlights separately, rotated to the same wall plane before batching.
def front(x1, z1, x2, z2, height, col, n, style=None, base=None, frame=cream):
    u, d = (x1 + x2) / 2, (z1 + z2) / 2
    w = hypot(x2 - x1, z2 - z1)
    angle = atan2(z1 - z2, x2 - x1)
    y = grade(u) if base is None else base
    before = {k: len(v[0]) for k, v in batches.items()}
    # Leave the ground floor open where the room continues inside
    # the survey wall. Each shop supplies its own piers and entrance.
    bottom = {optimist: 3.474, jeweller: 3.102, atelier: 4.51}.get(style, -0.483)
    with finish("Steen" if col in [cream, "d8d1c4", "d1b294"] else "Baksteen"):
        panel(-w / 2 - 0.009, w / 2 + 0.009, bottom, height, 0.047, 0.267, col)
    with finish("Gevel"):
        if bottom < 0:
            box(0, 0.131, 0.17, w, 0.933, 0.205, "999383")
        if style in (None, florist):
            cornice(w, height)
        for side in [-1, 1]:
            rod((side * (w * 0.5 - 0.067), 0.05, 0.318), (side * (w * 0.5 - 0.067), height, 0.318), 0.054, metal)
        if style in (None, florist):
            rows = 2 if height < 12.5 else 3
            if style is None:
                rows += 1
            base_y = 3.63 if style else 0.56
            for k in range(rows):
                dy = (height - base_y - 0.37) / rows
                for j in range(n):
                    x = (j - (n - 1) * 0.5) * w / n
                    sash(x, base_y + dy * (k + 0.5), min(w / n * 0.637, 1.68), min(dy * 0.63, 2.18), frame)
            if style is None:
                pane((1 - n) * 0.5 * w / n, 1.43, 2.967, frame, True)
        if style:
            style()
    for k, (vs, *_) in batches.items():
        start = before.get(k, 0)
        for i in range(start, len(vs)):
            lx, lz, ly = vs[i]
            vs[i] = (u + lx * cos(angle) - lz * sin(angle), -d + lx * sin(angle) + lz * cos(angle), y + ly)


front(-9.17, 0.68, -2.72, 0.4, 9.573, cream, 2, florist, frame="79736a")
front(-2.72, 0.4, 2.77, -0.38, 11.541, "a8543b", 3, bakery)
front(2.77, -0.38, 8.53, -0.91, 10.012, "e6e2d9", 3, tiffany, frame="62615d")
front(-20.28, 0.79, -12.31, 0.68, 14.113, cream, 3, frame="75827e")
front(-26.43, 0.82, -20.28, 0.79, 14.42, "905039", 3)
front(-30.73, 0.9, -26.43, 0.82, 10.381, "976246", 3, jeweller)
front(-43.61, 1.05, -30.73, 0.9, 14.18, "9b6343", 4, optimist)
front(-48.56, 1.13, -43.61, 1.05, 10.54, cream, 2, frame=blue)
front(-52.81, 1.16, -48.56, 1.13, 10.59, "ab573c", 2)
front(-59.24, 2.45, -52.81, 1.16, 13.98, "a57851", 3, atelier)
front(-65.96, 3.9, -59.24, 2.45, 11.49, cream, 3, frame="484849")
# The survey places the ridge of this house across the street-facing wall.
# The separate replacement matches the measured skew of the party walls.
with finish("Leien"):
    front_edge = [(-9.42, 30.03, 1.14), (-2.51, 30.03, 0.82)]
    ridge = [(-9.68, 34.41, -5.735), (-2.957, 34.41, -5.902)]
    rear_edge = [(-10.21, 30.02, -13.1), (-3.42, 30.02, -13.19)]
    add(front_edge + ridge + rear_edge, [(0, 1, 3, 2), (2, 3, 5, 4)], "525660")
    rod(*ridge, 0.108, "787776")
with finish("Steen"):
    for j in [0, 1]:
        add([front_edge[j], ridge[j], rear_edge[j]], [(0, 1, 2)], cream)
    box(-8.57, 33.472, -4.37, 0.68, 3.8, 1.104, "a1644c")
    box(-8.57, 35.426, -4.37, 0.78, 0.163, 1.24, stone)
with finish("Gevel"):
    box(-6.07, 31.556, -1.962, 1.776, 1.659, 2.52, cream)
    box(-6.07, 32.378, -1.906, 2.02, 0.185, 2.92, "53585b")
    sash(-6.07, 31.598, 1.354, 1.21, cream, -0.666)
# Low stone lintel and blue enamel sign over the Busleidengang.
with finish("Gevel"):
    box(-10.74, 23.65, 0.833, 3.43, 0.686, 0.331, "9c9485")
    for i in range(9):
        box(-12.213 + i * 0.37, 23.655, 1.008, 0.356, 0.428, 0.079, rng.choice([stone, "bbaa91", "a49887"]))
    box(-9.97, 23.626, 1.086, 1.315, 0.264, 0.063, blue)
    sign("BUSLEIDENGANG", -9.97, 23.633, 1.123, 1.183, 0.119)
    box(2.563, 23.742, 0.445, 1.037, 0.266, 0.103, blue)
    sign("VISMARKT", 2.563, 23.742, 0.504, 0.945, 0.145)
    for y in [20.753, 23.86]:
        box(-16.29, y, 0.893, 7.89, 0.154, 0.217, stone)
# The school at the short end and the long, low wing along the western kerb.
front(-82.68, 30.18, -73.08, 9.05, 9.302, "b57856", 8, base=19.959, frame="524837")
front(-15.78, 38.49, -40.88, 38.05, 13.438, "9e6146", 10, base=20.134)
office(finish, batches)
with finish("Gevel"):
    for j in range(10):
        u = -39.748 + 2.598 * j
        d = 38.05 + 0.0175 * (u + 40.88)
        box(u, 23.58, d - 0.46, 0.247, 7.73, 0.679, stone)
    box(-28.36, 27.383, 37.755, 24.62, 0.342, 1.112, "ac9d89")
    # Glass recycling domes, as seen from Mechelsestraat.
    for i, col in enumerate(["e1ddc8", "4e995c", "eeeadd"]):
        x = -11.2 + 1.79 * i
        turned(
            x,
            20.337,
            29.3,
            [(0, 0.772), (0.22, 0.758), (0.91, 0.762), (1.22, 0.669), (1.496, 0.416), (1.552, 0.176)],
            col,
            16,
        )
        for s in [-1, 1]:
            rod((x, 21.41, 29.3 + s * 0.663), (x, 21.41, 29.3 + s * 0.791), 0.165, dark, 14)

# The pavement terrace has folding café chairs on both sides of each table.
with finish("Terras"):
    for i in range(6):
        x = -41.72 + i * 1.817
        y = grade(x)
        z = 3.269
        turned(
            x,
            y,
            z,
            [(0, 0.307), (0.046, 0.313), (0.081, 0.058), (0.713, 0.049), (0.738, 0.389), (0.778, 0.406)],
            iron,
            12,
        )
        turned(x, y + 0.778, z, [(0, 0.409), (0.036, 0.409)], oak, 16)
        for a in [-1, 1]:
            b = x + 0.637 * a
            for j in [-1, 1]:
                rod((b - 0.227, y, z + j * 0.186), (b + 0.22, y + 0.51, z + j * 0.186), 0.016, iron, 5)
                rod((b + 0.227, y, z + j * 0.186), (b - 0.22, y + 0.51, z + j * 0.186), 0.016, iron, 5)
                rod(
                    (b + 0.162 * a, y + 0.442, z + j * 0.186),
                    (b + 0.248 * a, y + 0.86, z + j * 0.186),
                    0.018,
                    iron,
                    6,
                )
            for k in range(4):
                box(b, y + 0.481, z + (k - 1.5) * 0.11, 0.434, 0.038, 0.102, "a85b32")
            for k in range(2):
                box(b + a * (0.203 + 0.032 * k), y + 0.696 + 0.128 * k, z, 0.028, 0.093, 0.422, oak)
            turned(x + 0.217 * a, y + 0.816, z, [(0, 0.072), (0.034, 0.079), (0.115, 0.071)], cream, 8)
        pot(x, y + 0.816, z + 0.243, 0.078, 0.117, True)
    for x in [-42.681, -31.641]:
        pot(x, grade(x), 3.327, 0.357, 0.595)
    for j in range(7):
        x = -42.66 + j * 1.84
        y = grade(x)
        rod((x, y, 3.948), (x, y + 0.94, 3.948), 0.026, iron)
        if j:
            rod((x - 1.845, grade(x - 1.845) + 0.904, 3.948), (x, y + 0.904, 3.948), 0.026, iron)
for name, (vs, fs, cs, ss) in batches.items():
    vertices.extend(vs)
    faces.extend(fs)
    colours.extend(cs)
    smooth.extend(ss)
    save(name)


# Long-john cargo cycle. Rear tyre matches the city bike, the smaller front
# wheel steers independently on the far side of the rigid load tray.
def tyre(r):
    for radius, thickness, color in [
        (r - 0.025, 0.025, "201f21"),
        (r - 0.055, 0.012, metal),
        (r - 0.034, 0.003, cream),
    ]:
        for i in range(40):
            a, b = i * tau / 40, (i + 1) * tau / 40
            rod((0, radius * cos(a), radius * sin(a)), (0, radius * cos(b), radius * sin(b)), thickness, color, 7)
    for i in range(26):
        a, b = i * tau / 26, i * tau / 26 + 0.47
        rod(
            (0.039 * (-1) ** i, 0.038 * cos(a), 0.038 * sin(a)),
            (0, (r - 0.052) * cos(b), (r - 0.052) * sin(b)),
            0.003,
            metal,
            4,
        )
    rod((-0.057, 0, 0), (0.057, 0, 0), 0.043, metal, 12)


tyre(0.344)
save("Achterwiel")
tyre(0.254)
save("Voorwiel")
for s in [-1, 1]:
    rod((s * 0.064, 0, 0), (s * 0.039, 0.389, -0.092), 0.016, orange)
    rod((s * 0.062, 0.03, 0), (s * 0.062, 0.206, 0.214), 0.005, metal)
rod((0, 0.348, -0.067), (0, 0.311, 0.124), 0.016, iron)
rod((0, 0.311, 0.114), (0, 0.311, 0.162), 0.055, cream, 12)
save("Voorvork")
for a, b, r in [
    ((0, 0.89, -0.167), (0, 0.301, 0), 0.033),
    ((0, 0.323, 0), (0, 0.857, 0.39), 0.045),
    ((0, 0.679, -0.112), (0, 0.816, 0.387), 0.033),
    ((0, 0.84, 0.38), (0, 0.178, 0.447), 0.033),
    ((0, 0.184, 0.441), (0, 0.18, 1.281), 0.042),
    ((0, 0.18, 1.271), (0, 0.61, 1.437), 0.042),
    ((0, 0.55, 1.453), (0, 0.68, 1.409), 0.046),
]:
    rod(a, b, r, orange)
rod((0, 0.196, 0.396), (0, 0.138, 1.417), 0.012, metal)
rod((0, 0.732, 0.386), (0, 1.112, 0.357), 0.021, iron)
oval(0, 0.866, -0.166, 0.104, 0.041, 0.163, "2b2724", 11)
rod((-0.091, 0.318, 0), (0.091, 0.318, 0), 0.091, iron, 14)
for side in [-1, 1]:
    x = side * 0.067
    rod((x, 0.344, -0.53), (0, 0.747, -0.131), 0.017, orange)
    rod((x, 0.344, -0.53), (0, 0.304, 0), 0.021, orange)
    rod((x, 0.344, -0.53), (x, 0.73, -0.741), 0.011, iron)
    rod((0, 1.111, 0.356), (side * 0.164, 1.142, 0.403), 0.014, iron)
    rod((side * 0.164, 1.142, 0.403), (side * 0.284, 1.15, 0.269), 0.021, iron)
    for y in [0.773, 0.913, 1.034]:
        rod((side * 0.17, y, -0.784), (side * 0.17, y, -0.342), 0.009, dark, 5)
        rod((-0.17, y, -0.563 + side * 0.221), (0.17, y, -0.563 + side * 0.221), 0.01, dark, 5)
    for j in range(6):
        z = -0.784 + j * 0.088
        rod((side * 0.17, 0.749, z), (side * 0.17, 1.04, z), 0.006, dark, 5)
    for j in range(7):
        a = j / 6
        rod((side * 0.296, 0.177, 0.432 + a * 0.813), (side * 0.328, 0.538, 0.433 + a * 0.813), 0.014, orange)
    for y in [0.21, 0.547]:
        rod((side * 0.328, y, 0.401), (side * 0.328, y, 1.252), 0.021, orange)
        rod((-0.323, y, 0.827 + side * 0.414), (0.323, y, 0.827 + side * 0.414), 0.021, orange)
    box(side * 0.326, 0.355, 0.847, 0.018, 0.29, 0.791, orange)
    sign("ZOUT", side * 0.342, 0.359, 0.846, 0.54, 0.174, "233d44", side * pi / 2)
box(0, 0.755, -0.557, 0.354, 0.054, 0.472, dark)
box(0, 0.71, -0.79, 0.139, 0.068, 0.035, "cf3131")
box(0, 0.207, 0.838, 0.666, 0.085, 0.863, orange)
box(0, 0.332, 1.247, 0.628, 0.221, 0.039, orange)
for i in [-1, 1]:
    rod((-0.102, 0.336 + i * 0.082, 0), (-0.102, 0.346 + i * 0.033, -0.527), 0.008, dark)
save("Bakfiets")
rod((-0.108, 0, 0), (0.108, 0, 0), 0.026, metal)
for side in [-1, 1]:
    rod((side * 0.108, 0, 0), (side * 0.108, side * 0.153, 0), 0.016, metal)
save("Trapas")
box(0, 0, 0, 0.137, 0.029, 0.092, dark)
box(0, 0, 0.041, 0.075, 0.016, 0.018, honey)
save("Trapper")
# Each bread bag comes out of the tray when an order is delivered.
box(0, 0.236, 0, 0.514, 0.468, 0.223, "c99552")
box(0, 0.463, 0, 0.529, 0.036, 0.236, "e4b46c")
sign("BROOD", 0, 0.267, 0.116, 0.393, 0.083, "58402a")
for i in [-1, 0, 1]:
    turned(
        i * 0.142,
        0.358,
        0,
        [
            (0, 0.054),
            (0.27, 0.064),
            (0.372 + i * 0.04, 0.056),
            (0.421 + i * 0.04, 0.029),
            (0.43 + i * 0.04, 0.002),
        ],
        honey,
        9,
    )
    for j in range(3):
        box(i * 0.142, 0.527 + j * 0.061, 0.061, 0.09, 0.014, 0.009, "a66322", 0.394)
save("Broodzak")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Vismarkt.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
