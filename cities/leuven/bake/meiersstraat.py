"""Ongefilterd and Masalatop at 's-Meiersstraat 1 and 3.

blender -b --factory-startup --python cities/leuven/bake/meiersstraat.py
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

rng = Random(222)
left, join, right, depth = -2.417, 2.391, 7.624, 6.828
coal, iron, zinc, silver, aluminium = "16151a", "3c3a41", "79777d", "bfc0c1", "e4e6e2"
cream, ivory, stone, limestone, putty = "ffedc5", "fffaf1", "ac9f8c", "e0d2bd", "c9bdaa"
brass, gold, wood, wine, clay, copper = (
    "af864a",
    "ffd361",
    "7c4930",
    "70242d",
    "ae4c35",
    "b9663c",
)
spruce, teal, steel, rust, plum, mustard = (
    "264938",
    "325964",
    "78858f",
    "ad452e",
    "814467",
    "df9a37",
)
peach, oak, sage, lime = "e4af86", "ce9761", "b1c7b1", "adb657"


def finish(part):
    save("Meiers_" + part)


def face(a, b, y, h, d, col, t=0.15):
    box((a + b) / 2, (y + h) / 2, d - t / 2, b - a, h - y, t, col)


def frame(x, y, d, w, h, b, t, col):
    for s in (-1, 1):
        box(x + s * (w - b) / 2, y, d, b, h, t, col)
        box(x, y + s * (h - b) / 2, d, w - 2 * b, b, t, col)


def panel(x, y, d, w, h, col):
    add(
        [
            (x + s * w / 2, y + t * h / 2, d)
            for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))
        ],
        [(0, 1, 2, 3)],
        col,
    )


def grade(start):
    # The lane climbs 27 mm per metre. Set the legs, mat and floor
    # directly on the same triangle as the sill at number 1.
    for i in range(start, len(vertices)):
        x, z, y = vertices[i]
        vertices[i] = (x, z, y + 0.02715 * x + 0.00172 * (1 + z))


def shell():
    # Separate window heights, architraves, simulated masonry joints
    # and two cornices. The two houses have a common rear roof slope.
    for a, b, start, top, is_pub in [
        (left, join, 2.627, 9.331, True),
        (join, right, 3.141, 9.615, False),
    ]:
        face(a, b, start, 8.361, -0.167, "873a2b", depth - 0.031)
        face(a, b, 8.361, top, -0.167, "873a2b", 1.318)
        face(a, b, 8.35, 8.841, -6.715, "78533a", 0.197)
        face(a, b, -0.32, start, -6.497, "765b42", 0.416)
        for k in [a + 0.069, b - 0.069]:
            box(k, 1.437, -3.39, 0.148, 3.854, 6.787, "93512e")
        windows = [-1.189, 1.112] if is_pub else [3.665, 6.366]
        color = "a74e3d" if is_pub else "bd674c"
        for i in range(22):
            y = start + i * (top - start) / 22
            h = y + (top - start) / 22
            x = a
            # Painted render ruled with horizontal and vertical joints.
            gaps = []
            if 3 <= i < 11 or 13 <= i < 20:
                for u in windows:
                    gaps.append((u - 0.625, u + 0.625))
            for u, v in [*gaps, (b, b)]:
                if x < u:
                    face(x, u, y, h, 0.032, "632c26", 0.221)
                    parts = (
                        [x]
                        + [
                            k
                            for j in range(8)
                            if x + 0.11
                            < (k := a + 0.628 * (j + 0.5 * (i % 2)))
                            < u - 0.11
                        ]
                        + [u]
                    )
                    for p, q in pairwise(parts):
                        paint = rng.choice(
                            [
                                color,
                                color,
                                color,
                                "a74c3a" if is_pub else "bb664d",
                                "aa4f3c" if is_pub else "be6951",
                            ]
                        )
                        panel(
                            (p + q) / 2,
                            (y + h) / 2,
                            0.043,
                            q - p - 0.006,
                            h - y - 0.009,
                            paint,
                        )
                x = v
        for rail, head, overhang, paint in [
            (top - 0.167, top - 0.119, 0.131, putty),
            (top - 0.047, top + 0.035, 0.183, limestone),
            (top + 0.035, top + 0.111, 0.213, cream),
            (top + 0.11, top + 0.197, 0.311, "d6c6b0"),
            (top + 0.196, top + 0.244, 0.356, ivory),
            (top + 0.242, top + 0.29, 0.373, zinc),
        ]:
            face(a, b, rail, head, overhang, paint, overhang + 0.35)
        for i in range(24):
            box(
                a + (i + 0.5) * (b - a) / 24,
                top - 0.081,
                0.13,
                0.076,
                0.084,
                0.093,
                limestone,
            )
        for lo, hi in [(3, 11), (13, 20)]:
            y = start + lo * (top - start) / 22
            h = start + hi * (top - start) / 22
            mid = (h + y) / 2
            edge = "302e34" if is_pub else "67646b"
            face(a, b, y - 0.124, y, 0.183, edge, 0.373)
            face(a, b, y - 0.146, y - 0.11, 0.113, "484043", 0.278)
            for x in windows:
                frame(x, mid, 0.031, 1.52, h - y + 0.239, 0.144, 0.139, edge)
                frame(
                    x,
                    mid,
                    0.098,
                    1.481,
                    h - y + 0.203,
                    0.023,
                    0.023,
                    "49434a" if is_pub else steel,
                )
                frame(
                    x,
                    mid,
                    -0.075,
                    1.275,
                    h - y + 0.036,
                    0.076,
                    0.138,
                    iron if is_pub else putty,
                )
                frame(
                    x,
                    mid,
                    -0.028,
                    1.184,
                    h - y - 0.053,
                    0.034,
                    0.045,
                    coal if is_pub else aluminium,
                )
                box(
                    x,
                    mid - 0.292,
                    -0.038,
                    0.052,
                    h - y - 0.614,
                    0.094,
                    edge if is_pub else ivory,
                )
                box(
                    x, h - 0.593, -0.042, 1.237, 0.074, 0.115, edge if is_pub else ivory
                )
                if lo == 3:
                    # Small projecting console and the low forged iron guard.
                    box(x, h + 0.148, 0.064, 0.175, 0.316, 0.173, edge)
                    box(x, h + 0.185, 0.153, 0.143, 0.143, 0.052, edge, pi / 4)
                    box(x, h + 0.318, 0.119, 0.242, 0.067, 0.201, edge)
                    for dy in [0.126, 0.431]:
                        rod(
                            (x - 0.622, y + dy, 0.12),
                            (x + 0.622, y + dy, 0.12),
                            0.016,
                            iron,
                        )
                    for side in (-1, 1):
                        rod(
                            (x + side * 0.574, y, 0.12),
                            (x + side * 0.574, y + 0.465, 0.12),
                            0.014,
                            iron,
                        )
                        prev = None
                        for i in range(10):
                            a1 = pi * i / 9
                            p = (
                                x + side * (0.219 - 0.14 * sin(a1)),
                                y + 0.279 + 0.15 * cos(a1),
                                0.124,
                            )
                            if prev:
                                rod(prev, p, 0.011, iron, 5)
                            prev = p
                else:
                    for side in (-1, 1):
                        box(
                            x + side * 0.831,
                            h + 0.174,
                            0.061,
                            0.118,
                            0.118,
                            0.076,
                            edge,
                            pi / 4,
                        )
    finish("Upper")
    # Recessed windows above the painted sills.
    for start, top, xs in [
        (2.627, 9.331, [-1.189, 1.112]),
        (3.141, 9.615, [3.665, 6.366]),
    ]:
        for lo, hi in [(3, 11), (13, 20)]:
            for x in xs:
                face(
                    x - 0.613,
                    x + 0.613,
                    start + lo * (top - start) / 22,
                    start + hi * (top - start) / 22,
                    -0.113,
                    rng.choice(["353136", "594849", "333940"]),
                    0.018,
                )
    finish("Glass")
    # Close the exposed cheek of the older three-window corner.
    face(left - 0.116, left + 0.105, 3.381, 10.22, 0.013, "89402c", 2.309)
    for a, b, eaves in [(left - 0.065, join, 9.604), (join, right + 0.075, 9.891)]:
        profile = [(0.367, eaves), (-3.936, 11.67), (-6.91, 8.82)]
        for (z, y), (d, h) in pairwise(profile):
            add([(a, y, z), (b, y, z), (b, h, d), (a, h, d)], [(0, 1, 2, 3)], "655f5d")
            for x in (a, b):
                add(
                    [(x, y, z), (x, h, d), (x, 8.303, d), (x, 8.303, z)],
                    [(0, 1, 2, 3)],
                    "754937",
                )
        rod((a, 11.671, -3.936), (b, 11.671, -3.936), 0.099, "555456")
        for x in [a + 0.853, b - 0.963]:
            start = len(vertices)
            box(0, 0, 0, 0.762, 0.127, 0.834, iron)
            box(0, 0.068, 0, 0.634, 0.046, 0.712, "434955")
            box(0, 0.091, 0, 0.031, 0.067, 0.738, zinc)
            # Tilt each skylight to meet the street side pitch.
            for j in range(start, len(vertices)):
                v, z, y = vertices[j]
                rise = (11.67 - eaves) / 4.303
                vertices[j] = (v + x, z + 2.066, y + eaves + rise * (2.433 + z))
    finish("Tile")


def shade(a, b, base, span, drop, paint, rim):
    face(a, b, base - 0.027, base + 0.073, 0.187, rim, 0.196)
    # Rolled fabric, folded aluminium arms and a shallow straight valance.
    for x in [a + 0.24, b - 0.24]:
        shoulder = (x, base - 0.066, 0.156)
        elbow = (
            x + (0.706 if x < (a + b) / 2 else -0.706),
            base - drop * 0.58 - 0.071,
            span * 0.475,
        )
        wrist = (x, base - drop - 0.039, span - 0.058)
        rod(shoulder, elbow, 0.021, rim)
        rod(elbow, wrist, 0.021, rim)
        turned(*elbow, [(-0.037, 0.034), (0.037, 0.034)], rim)
        box(x, base - 0.063, 0.123, 0.188, 0.169, 0.087, rim)
    add(
        [
            (a, base, 0.136),
            (b, base, 0.136),
            (b, base - drop, span),
            (a, base - drop, span),
        ],
        [(0, 1, 2, 3)],
        paint,
    )
    face(a, b, base - drop - 0.058, base - drop + 0.009, span + 0.036, rim, 0.093)
    face(
        a + 0.017,
        b - 0.017,
        base - drop - (0.414 if a < 0 else 0.178),
        base - drop - 0.05,
        span + 0.019,
        paint,
        0.032,
    )


def peak(x, y, z, w, col):
    for u, h in [(-0.274, 0.231), (-0.048, 0.334), (0.202, 0.208)]:
        dx = x + u * w
        add(
            [
                (dx - 0.228 * w, y, z),
                (dx + 0.229 * w, y, z),
                (dx - 0.039 * w, y + h * w, z),
            ],
            [(0, 1, 2)],
            col,
        )


def signs():
    # The current black awning replaces the earlier Kokoon blade.
    shade(-2.194, 2.273, 3.146, 0.727, 0.174, "141319", coal)
    face(-2.237, 2.313, 2.495, 2.753, 0.161, coal, 0.483)
    for h, t, c in [(3.228, 0.098, clay), (3.299, 0.041, "c2593e")]:
        face(-2.272, 2.331, h, h + t, 0.157, c, 0.204)
    # The condensed chalk-white capitals have a heavy narrow stroke.
    # Place the second impression almost flat against the first.
    for i, dx in enumerate([-0.006, 0, 0.006]):
        sign(
            "ONGEFILTERD", 0.106 + dx, 2.739, 0.755 + i * 0.002, 1.631, 0.281, "f7efdb"
        )
    finish("Name")
    # A two-sided ochre name with the small mountain device at its foot.
    x = 5.072
    for y in [4.027, 4.114, 5.969, 6.072]:
        box(x, y, 0.467, 0.039, 0.037, 0.826, iron)
        box(x, y, 0.083, 0.176, 0.058, 0.089, iron)
    box(x, 5.04, 0.529, 0.099, 1.824, 0.649, "6e2928")
    for s in (-1, 1):
        start = len(vertices)
        panel(0, 0, 0.052, 0.636, 1.816, "872f2b")
        frame(0, 0, 0.057, 0.613, 1.788, 0.013, 0.012, "b86b41")
        peak(0, -0.725, 0.065, 0.331, gold)
        sign("MASALATOP", 0, -0.776, 0.067, 0.386, 0.073, gold)
        k = len(vertices)
        sign("MASALATOP", 0, 0, 0.069, 1.333, 0.338, gold)
        for i in range(k, len(vertices)):
            u, d, h = vertices[i]
            vertices[i] = (-h + 0.098 * u, d, u + 0.134)
        move(start, x, 5.04, 0.529, s * pi / 2)
    finish("Blade")


def entry():
    face(-2.309, -2.119, -0.166, 2.64, 0.071, "953c2b", 0.403)
    face(1.751, 1.911, -0.084, 2.552, 0.068, coal, 0.341)
    face(2.237, join, -0.066, 2.64, 0.089, "973d29", 0.376)
    for a, b in [(-2.155, -1.207), (1.864, 2.269)]:
        frame((a + b) / 2, 1.276, -0.027, b - a, 2.567, 0.07, 0.131, coal)
        box((a + b) / 2, 0.298, -0.051, b - a - 0.069, 0.625, 0.051, iron)
    face(-1.238, 1.757, 2.419, 2.534, 0.071, coal, 0.223)
    for x in [-1.202, 1.762]:
        box(x, 1.211, 0.023, 0.077, 2.507, 0.137, coal)
    # Three leaves park on the right, with a round handle and a
    # patchwork of small coloured stickers on the lower panel.
    for i in range(3):
        start = len(vertices)
        frame(0, 1.221, 0, 0.943, 2.327, 0.037, 0.052, coal)
        box(0, 0.558, 0, 0.899, 0.91, 0.025, "85523c" if i == 0 else iron)
        box(0, 1.039, 0, 0.918, 0.047, 0.065, "aa3526")
        if not i:
            rod((0.388, 1.047, 0.063), (0.388, 1.416, 0.063), 0.013, iron)
            for y in [1.052, 1.412]:
                rod((0.388, y, 0), (0.388, y, 0.063), 0.012, zinc)
            for j in range(12):
                for k in range(10):
                    tint = rng.choice(
                        [plum, sage, teal, cream, brass, rust, copper, coal]
                    )
                    box(
                        -0.404 + 0.074 * j,
                        0.173 + k * 0.085,
                        0.018 + rng.random() * 0.003,
                        0.065,
                        0.078,
                        0.007,
                        tint,
                        rng.uniform(-0.17, 0.17),
                    )
                    if (j + k) % 3 == 0:
                        box(
                            -0.404 + 0.074 * j,
                            0.174 + k * 0.085,
                            0.028,
                            0.034,
                            0.033,
                            0.004,
                            ivory,
                            pi / 4,
                        )
        move(start, 1.466 + i * 0.111, 0.029, -0.414, (-1.416 if i == 0 else -1.584))
    finish("Entry")
    frame(0, 1.75, 0, 0.914, 1.339, 0.014, 0.032, steel)
    panel(0, 1.75, 0, 0.908, 1.321, "c3cfd5")
    move(0, 1.466, 0.029, -0.414, -1.416)
    # Foot contacts below the tables are lightly tinted at the
    # height of the paving or the floor, avoiding the adjacent doors.
    start = len(vertices)
    for x, d, rx, rz, y in [
        (2.683, 0.927, 0.24, 0.609, 0.014),
        (-1.24, 0.505, 0.854, 0.387, 0.011),
        (1.953, 0.66, 0.295, 0.286, 0.012),
        (3.508, 0.893, 0.546, 0.775, 0.015),
        (5.041, 0.891, 0.546, 0.775, 0.014),
        (-1.031, -2.899, 1.083, 2.833, 0.029),
        (1.886, -3.381, 0.608, 2.987, 0.028),
        (3.697, -2.728, 0.699, 2.687, 0.027),
        (5.355, -2.728, 0.692, 2.686, 0.027),
    ]:
        add(
            [
                (x + rx * cos(i * pi / 10), y, d + rz * sin(i * pi / 10))
                for i in range(20)
            ],
            [tuple(range(20))],
            coal,
        )
    grade(start)
    finish("Screen")


def masala():
    # A twin pane at the left, single fanlight over the door at right.
    for a, b in [(join, 2.967), (4.812, 6.102), (7.208, right + 0.009)]:
        face(a, b, -0.112, 3.257, 0.025, "843426", 0.285)
        face(a, b, -0.109, 0.653, 0.062, "5c5559", 0.221)
        for i in range(9):
            face(
                a,
                b,
                0.651 + 0.287 * i,
                0.931 + 0.287 * i,
                0.047,
                "b35f44" if i % 3 else "b55e42",
                0.057,
            )
    for y, h, d, c in [
        (3.093, 0.138, 0.159, zinc),
        (3.226, 0.141, 0.182, "625858"),
        (3.355, 0.068, 0.207, iron),
        (3.421, 0.09, 0.221, "696364"),
        (3.511, 0.052, 0.257, "837873"),
    ]:
        face(join, right, y, y + h, d, c, d + 0.191)
    for x in [2.695, 5.53, 7.387]:
        box(x, 3.327, 0.182, 0.239, 0.226, 0.069, "655854")
        box(x, 3.421, 0.198, 0.274, 0.047, 0.095, zinc)
    shade(2.555, 7.586, 3.099, 1.117, 0.217, "9f2229", silver)
    for a, b, door in [(2.963, 4.815, False), (6.098, 7.212, True)]:
        x = (a + b) / 2
        frame(x, 1.665, -0.105, b - a, 2.924, 0.076, 0.148, iron)
        box(x, 2.368, -0.073, b - a - 0.069, 0.084, 0.093, "504b4b")
        box(x, 2.437, -0.072, b - a - 0.068, 0.022, 0.099, zinc)
        frame(x, 1.306, -0.084, b - a - 0.138, 2.06, 0.051, 0.092, "4e4745")
        if door:
            box(x, 0.386, -0.081, 0.954, 0.287, 0.093, "574f4d")
            box(x, 0.391, -0.031, 0.446, 0.069, 0.023, coal)
            box(x, 0.423, -0.016, 0.498, 0.021, 0.027, zinc)
            box(7.292, 1.522, 0.078, 0.116, 0.386, 0.046, "b9b8aa")
            for k in range(3):
                box(7.292, 1.42 + 0.103 * k, 0.106, 0.066, 0.059, 0.014, iron)
            rod((7.023, 1.082, -0.037), (7.023, 1.082, 0.031), 0.018, silver)
            rod((7.023, 1.082, 0.031), (6.842, 1.082, 0.031), 0.014, zinc)
        else:
            box(x, 1.302, -0.063, 0.089, 2.039, 0.091, iron)
    start = len(vertices)
    box(6.654, 0.016, -0.016, 1.126, 0.031, 0.467, "454043")
    grade(start)
    # A cast-iron foot and a bright zinc pipe separate the two façades.
    for lo, hi, c in [(0, 1.137, "302e32"), (1.137, 9.748, silver)]:
        rod((2.433, lo, 0.121), (2.433, hi, 0.121), 0.047, c, 10)
    for y in [0.261, 1.134, 2.337, 4.171, 6.582, 8.802, 9.424]:
        turned(2.433, y, 0.121, [(0, 0.056), (0.038, 0.056)], zinc, 10)
    for x in [2.704, 5.509, 7.421]:
        box(x, 2.678, 0.073, 0.124, 0.169, 0.044, iron)
        for y in [2.565, 2.771]:
            turned(x, y, 0.161, [(0, 0.083), (0.021, 0.083)], brass)
    finish("Surround")
    for x in [3.463, 4.324, 6.658]:
        peak(x, 1.784, -0.079, 0.246, "d2c8b8")
        sign("MASALATOP", x, 1.727, -0.077, 0.492, 0.088, "dfdbce")
        panel(x, 1.655, -0.077, 0.463, 0.012, putty)
    finish("Window")
    for a, b in [(-2.133, -1.216), (1.899, 2.246), (2.991, 4.791), (6.133, 7.176)]:
        panel(
            (a + b) / 2,
            1.704 if a > 2 else 1.53,
            -0.147 if a > 2 else -0.069,
            b - a,
            2.672 if a > 2 else 1.875,
            "56646c",
        )
    finish("ShopGlass")


def dish(x, y, d, bowl):
    turned(x, y, d, [(0, 0.092), (0.022, 0.137), (0.028, 0.137)], ivory, 12)
    if bowl:
        turned(x, y + 0.028, d, [(0, 0.048), (0.037, 0.082), (0.053, 0.081)], rust, 10)
        turned(x, y + 0.081, d, [(0, 0.076), (0.005, 0.076)], mustard, 10)
        for k in range(6):
            a = pi * k / 3
            box(
                x + 0.041 * cos(a),
                y + 0.09,
                d + 0.046 * sin(a),
                0.017,
                0.009,
                0.014,
                spruce if k % 2 else cream,
            )


def menu():
    # Outdoor board, two small food illustrations and the protected
    # paper list beside the right jamb. Lines stand in for small type.
    box(5.483, 1.467, 0.087, 1.183, 1.648, 0.066, "732e24")
    frame(5.483, 1.467, 0.124, 1.148, 1.596, 0.011, 0.014, brass)
    panel(5.326, 2.035, 0.13, 0.764, 0.343, cream)
    peak(5.335, 2.067, 0.135, 0.272, "71251c")
    sign("MASALATOP", 5.332, 2.01, 0.135, 0.545, 0.096, wine)
    sign("Most Famous Dishes", 5.327, 1.784, 0.134, 0.756, 0.069, gold)
    sign("Drinks", 5.096, 1.079, 0.134, 0.301, 0.073, gold)
    for k in range(11):
        y = 1.69 - k * 0.059 if k < 9 else 0.984 - (k - 9) * 0.055
        x = 4.994
        panel(x - 0.033, y, 0.132, 0.011, 0.013, gold)
        for i in range(6 if k < 3 else 8):
            w = rng.uniform(0.053, 0.138)
            panel(x + w * 0.5, y, 0.13, w, 0.016 if i < 2 else 0.009, cream)
            x += w + 0.021
    for y in [2.043, 1.676]:
        panel(5.871, y, 0.131, 0.268, 0.314, "986241")
        for k in [0, 1]:
            x = 5.841 + 0.07 * k
            d = 0.139 + 0.012 * k
            for radius, c in [(0.092, cream), (0.079, copper if k else mustard)]:
                add(
                    [
                        (
                            x + radius * cos(i * pi / 6),
                            y - 0.065 + 0.123 * k + radius * 0.743 * sin(i * pi / 6),
                            d,
                        )
                        for i in range(12)
                    ],
                    [tuple(range(12))],
                    c,
                )
                d += 0.002
            for j in range(6):
                panel(
                    x + 0.057 * cos(j * 2.041),
                    y - 0.065 + 0.123 * k + 0.032 * sin(j * 2.041),
                    d,
                    0.022,
                    0.021,
                    [cream, spruce, clay][j % 3],
                )
    for x in [5.146, 5.812]:
        panel(x, 0.806, 0.133, 0.323, 0.078, limestone)
    box(7.601, 1.527, 0.111, 0.459, 1.004, 0.163, iron)
    frame(7.601, 1.527, 0.196, 0.445, 0.971, 0.037, 0.046, coal)
    panel(7.601, 1.527, 0.195, 0.368, 0.872, putty)
    for x in [7.514, 7.684]:
        for y in [1.341, 1.716]:
            panel(x, y + 0.11, 0.198, 0.087, 0.015, wine)
            for i in range(8):
                panel(
                    x,
                    y + 0.065 - i * 0.027,
                    0.199,
                    rng.uniform(0.107, 0.145),
                    0.008,
                    wood,
                )
    start = len(vertices)
    for s in (-1, 1):
        for d in [0.178, 0.438]:
            rod(
                (5.526 + s * 0.248, 0, d),
                (5.526 + s * 0.229, 1.037, 0.312),
                0.022,
                oak,
                5,
            )
    box(5.526, 0.663, 0.338, 0.45, 0.741, 0.027, coal)
    frame(5.526, 0.663, 0.359, 0.481, 0.773, 0.031, 0.034, oak)
    for j in range(8):
        panel(
            5.515,
            0.858 - j * 0.062,
            0.362,
            0.217 + 0.122 * (j % 2),
            0.012,
            cream if j % 3 else mustard,
        )
    grade(start)
    finish("Menu")


def chair(x, d, angle, paint, metal, tall=False):
    start = len(vertices)
    # Rails on the tubular aluminium chairs continue into their legs.
    level = 0.764 if tall else 0.451
    for side in (-1, 1):
        u = side * 0.209
        for t in (-1, 1):
            rod((u, 0, t * 0.213), (u, level, t * 0.174), 0.015, metal, 6)
        rod((u, level, 0.174), (u, level + 0.408, 0.242), 0.014, metal, 6)
        if metal == silver:
            rod((u, level, 0.181), (u, level, -0.176), 0.015, silver, 6)
            rod((u, level + 0.152, 0.205), (u, level + 0.152, -0.17), 0.014, silver, 6)
            rod((u, level + 0.152, -0.17), (u, level, -0.182), 0.013, silver, 6)
    if tall:
        rod((-0.212, 0.251, 0.185), (0.212, 0.251, 0.185), 0.013, iron)
    rod((-0.21, level + 0.405, 0.241), (0.21, level + 0.405, 0.241), 0.014, metal, 7)
    box(0, level, 0.013, 0.418, 0.034, 0.372, paint)
    box(
        0,
        level + 0.249,
        0.219,
        0.392,
        0.299 if metal == silver else 0.203,
        0.026,
        paint,
    )
    move(start, x, 0, d, angle)


def table(x, d, w, bistro=False):
    box(x, 0.746, d, w, 0.044, 0.703, iron if bistro else oak)
    for s in [-1, 1]:
        u = x + 0.291 * s
        c = silver if bistro else coal
        rod((u, 0.034, d), (u, 0.729, d), 0.023, c, 7)
        for t in [-1, 1]:
            rod((u, 0.123, d), (u, 0.018, d + 0.286 * t), 0.021, c, 7)
    if bistro:
        box(x, 0.771, d, 0.34, 0.005, 0.315, "b8c5c6")
        turned(x, 0.773, d, [(0, 0.052), (0.077, 0.059), (0.086, 0.054)], sage, 8)
        spray(x, 0.849, d, 0.088, 7)
    else:
        for i in (-1, 1):
            dish(x + 0.221 * i, 0.768, d, i == 1)
            box(x + 0.215 * i, 0.78, d + 0.203, 0.131, 0.018, 0.093, cream)


def spray(x, y, d, h, count):
    for i in range(count):
        a = 6.28 * i / count
        u = x + 0.064 * cos(a)
        v = d + 0.064 * sin(a)
        k = h * rng.uniform(0.695, 1.174)
        c = rng.choice([sage, spruce, lime, "58864b"])
        add(
            [
                (x, y, d),
                (u + 0.015, y + k * 0.7, v + 0.012),
                (u, y + k, v),
                (u - 0.028, y + k * 0.66, v - 0.022),
            ],
            [(0, 1, 2, 3)],
            c,
        )
        if i % 2 == 0:
            petal = rng.choice(["e6919c", "d2aed9", cream])
            for j in range(4):
                t = pi * 0.5 * j
                box(
                    u + 0.016 * cos(t),
                    y + k + 0.008,
                    v + 0.016 * sin(t),
                    0.024,
                    0.029,
                    0.022,
                    petal,
                    0.377,
                )
            box(u, y + k + 0.017, v, 0.024, 0.022, 0.024, mustard)


def terrace():
    # Black woven end box with flowers, square mats and two tops.
    box(2.683, 0.352, 0.918, 0.302, 0.707, 1.057, "222125")
    for j in range(14):
        box(2.683, 0.027 + j * 0.052, 0.918, 0.309, 0.019, 1.064, "343337")
    for j in range(9):
        spray(2.683, 0.711, 0.458 + 0.116 * j, 0.127, 5)
    for x in [3.508, 5.041]:
        table(x, 0.887, 0.826, True)
        chair(x, 0.323, pi, "292632", silver)
        chair(x, 1.394, 0, "37353a", silver)
    # The counter by the open door and a small two-seat table at left.
    box(1.989, 1.033, 0.239, 0.657, 0.049, 0.336, oak)
    for x in [1.766, 2.233]:
        rod((x, 0.811, 0.113), (x, 1.022, 0.374), 0.016, iron)
    chair(1.963, 0.664, -0.096, "976541", coal, True)
    table(-1.215, 0.512, 0.634)
    chair(-1.739, 0.535, -pi / 2, clay, wood)
    chair(-0.701, 0.523, pi / 2, clay, wood)
    grade(0)
    finish("Terrace")


def bottle(x, y, d, c):
    turned(x, y, d, [(0, 0.036), (0.173, 0.036), (0.19, 0.016), (0.258, 0.016)], c, 7)
    turned(
        x,
        y + 0.041,
        d,
        [(0, 0.037), (0.092, 0.037)],
        rng.choice([peach, cream, brass, sage]),
        7,
    )
    turned(x, y + 0.251, d, [(0, 0.018), (0.016, 0.018)], gold, 6)


def lounge():
    # Graded light floor, warm plaster and faceted serving counter.
    box(0.01, -0.032, -3.229, 4.489, 0.098, 6.661, "e6d4bb")
    box(0.798, 0.026, -0.197, 1.178, 0.017, 0.508, "332a2b")
    box(0.562, 0.019, 0.079, 1.504, 0.022, 0.053, zinc)
    box(5.031, -0.032, -3.324, 4.926, 0.098, 6.501, "98806e")
    grade(0)
    finish("Footway")
    for x in [-2.235, 2.188, 2.584, 7.434]:
        box(x, 1.362, -3.292, 0.141, 3.719, 6.503, "cb9263" if x < join else "b16844")
    face(-2.202, 2.154, -0.065, 2.78, -6.461, wood)
    face(2.544, 7.391, -0.118, 3.261, -6.421, wine)
    box(-0.037, 2.601, -3.283, 4.457, 0.162, 6.553, "ebd9c5")
    box(4.99, 3.157, -3.311, 4.955, 0.178, 6.525, putty)
    start = len(vertices)
    box(-1.907, 0.273, -3.203, 0.523, 0.506, 5.106, "773528")
    box(-2.073, 0.701, -3.199, 0.181, 0.513, 5.099, "b65838")
    for i in range(5):
        d = -0.874 - i * 1.038
        table(-1.202, d, 0.896)
        chair(-0.388, d, pi / 2 + 0.083 * cos(i), "5a2c25", wood)
    grade(start)
    for i in range(4):
        # Original graphic prints alternate above the banquette.
        d = -1.047 - 1.407 * i
        start = len(vertices)
        box(0, 0, 0, 0.722, 0.984, 0.039, wood)
        panel(0, 0, 0.029, 0.689, 0.937, "fff1d9")
        for style in [0, 1]:
            points = []
            for j in range(27):
                t = j * pi / 13
                y = -0.341 + j * 0.026
                x = 0.082 * sin(t + 0.233 * i)
                half = 0.169 - 0.068 * cos(t)
                if style:
                    x, half = -x * 1.234, 0.032
                points.extend(
                    [(x + side * half, y, 0.031 + style * 0.003) for side in (-1, 1)]
                )
            add(
                points,
                [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in range(26)],
                peach if style else [wine, mustard, plum, teal][i],
            )
        move(start, -2.131, 1.618, d, pi / 2)
    box(1.783, 0.535, -3.73, 0.669, 1.084, 5.419, "9f5034")
    box(1.721, 1.119, -3.692, 0.886, 0.09, 5.542, "dda36d")
    for i in range(68):
        box(1.441, 0.527, -1.053 - i * 0.079, 0.021, 0.887, 0.044, "bd7146")
    frame(1.765, 0.568, -0.991, 0.619, 0.953, 0.031, 0.026, oak)
    box(0.616, 0.511, -4.043, 1.688, 1.024, 0.397, "a55534")
    box(0.623, 1.053, -4.031, 1.777, 0.077, 0.478, oak)
    # Fluted return and stack of side plates below the serving hatch.
    for i in range(20):
        box(-0.161 + i * 0.081, 0.553, -3.833, 0.043, 0.811, 0.037, "b6643e")
    for y in [0.154, 0.94]:
        box(0.63, y, -3.793, 1.726, 0.034, 0.035, oak)
    for i in range(5):
        turned(
            0.92,
            1.093 + i * 0.022,
            -4.053,
            [(0, 0.089), (0.014, 0.11), (0.02, 0.11)],
            ivory,
            10,
        )
    # Four shelves across the far wall, two condiment bottles at the end.
    face(-1.931, 0.618, 0.04, 2.237, -6.152, "342328")
    for i in range(4):
        y = 0.633 + i * 0.392
        box(-0.675, y, -6.121, 2.485, 0.052, 0.223, oak)
        for j in range(8):
            bottle(
                -1.719 + j * 0.282,
                y + 0.032,
                -6.068,
                rng.choice([spruce, wine, copper]),
            )
    for x in [1.652, 1.848]:
        bottle(x, 1.167, -1.193, spruce)
    # Place the taps on a drain plate and continue the kitchen
    # ventilation into the soffit above the hatch.
    box(1.686, 1.171, -3.283, 0.533, 0.026, 0.321, silver)
    for i in range(10):
        box(1.458 + i * 0.051, 1.186, -3.245, 0.009, 0.006, 0.189, iron)
    box(1.993, 1.687, -4.331, 0.193, 0.622, 2.417, wood)
    for i in range(7):
        bottle(1.921, 1.445, -3.39 - i * 0.317, [wine, teal, spruce][i % 3])
    box(1.886, 1.406, -4.331, 0.397, 0.067, 2.428, oak)
    box(0.937, 2.438, -2.591, 2.47, 0.293, 0.534, putty)
    for i in range(13):
        box(0.266, 2.292, -2.361 - i * 0.031, 0.556, 0.011, 0.014, iron)
    for x in [1.544, 1.691, 1.848]:
        rod((x, 1.188, -3.333), (x, 1.473, -3.333), 0.026, brass)
        rod((x, 1.472, -3.333), (x, 1.472, -3.207), 0.032, brass)
    for x in [0.246, 1.833]:
        rod((x, 2.351, -2.808), (x, 2.351, -6.423), 0.135, silver, 12)
        for z in [-3.022, -4.726, -5.796]:
            rod((x, 2.351, z), (x, 2.351, z - 0.061), 0.142, zinc, 12)
    for i in range(5):
        z = -1.317 - 0.937 * i
        y = 2.019 + 0.077 * cos(2 * i)
        rod((1.684, y, z), (1.684, 2.571, z), 0.009, iron)
        turned(
            1.684,
            y,
            z,
            [(0, 0.196), (0.045, 0.191), (0.077, 0.079), (0.163, 0.066)],
            [teal, clay, mustard, teal, rust][i],
            12,
        )
    finish("Dining")
    # A glimpse through the printed glazing at Masalatop. Keep the
    # lane behind the door clear of seats. A warm brass border runs
    # along the wainscot below a small mountain landscape.
    for x in [2.698, 7.321]:
        box(x, 0.49, -3.478, 0.086, 0.937, 5.973, "713728")
        box(x, 0.947, -3.478, 0.128, 0.039, 5.986, brass)
    frame(6.191, 1.688, -6.197, 1.731, 1.139, 0.063, 0.078, oak)
    panel(6.191, 1.688, -6.222, 1.642, 1.05, "f5cb91")
    for i, c in enumerate([steel, teal, spruce]):
        peak(6.208, 1.477 - i * 0.122, -6.204 + i * 0.008, 1.583, c)
    box(3.836, 0.393, -6.094, 2.263, 0.791, 0.36, wood)
    box(3.836, 0.807, -6.094, 2.338, 0.072, 0.428, brass)
    for i in range(5):
        bottle(3.087 + i * 0.381, 0.845, -6.071, [spruce, wine][i % 2])
    for i in range(3):
        d = -1.143 - i * 1.589
        for x in [3.694, 5.341]:
            table(x, d, 1.013)
            panel(x, 0.665, d + 0.362, 0.306, 0.196, wine)
            box(x, 0.775, d, 0.309, 0.013, 0.719, wine)
            chair(x, d - 0.601, pi, wine, iron)
            chair(x, d + 0.601, 0, wine, iron)
            rod((x, 2.342, d), (x, 3.121, d), 0.012, wood)
            for h in [1.95, 2.392]:
                turned(x, h, d, [(0, 0.114), (0.029, 0.121)], brass, 8)
    grade(0)
    finish("Room")
    for x in [2.704, 5.509, 7.421]:
        turned(x, 2.584, 0.161, [(0, 0.076), (0.194, 0.076)], "ffde87", 10)
    for i in range(5):
        turned(
            1.684,
            1.998 + 0.077 * cos(2 * i),
            -1.317 - 0.937 * i,
            [(0, 0.172), (0.029, 0.182)],
            "ffdf91",
            12,
        )
        box(-2.112, 1.574, -0.421 - 1.408 * i, 0.056, 0.537, 0.049, "ffecbb")
    start = len(vertices)
    for i in range(3):
        for x in [3.694, 5.341]:
            turned(
                x, 1.962, -1.143 - i * 1.589, [(0, 0.109), (0.434, 0.109)], "ffc36a", 8
            )
    grade(start)
    finish("Led")


bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
shell()
signs()
entry()
masala()
menu()
terrace()
lounge()
for obj in bpy.context.scene.objects:
    if obj.data.validate():
        raise ValueError(f"Bad mesh {obj.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Meiersstraat.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
