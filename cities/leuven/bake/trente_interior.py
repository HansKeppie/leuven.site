"""Trente's dining room in the frame of the Grasmushof doorway."""

import json
from math import cos, sin, pi
from pathlib import Path
from random import Random
from blender_mesh import add, box, move, oval, rod, save, turned, vertices

plan = json.loads((Path(__file__).resolve().parents[3] / "shared/trente.json").read_text())
rng = Random(48)
glass = plan["glass"]
screen = plan["screen"]
limestone, plaster, oak, ash, beech = "c0b9ab", "eee9dc", "b78354", "e5bd89", "d9aa73"
dark, blue, bone, clay, brass = "262326", "202747", "fff7e2", "b85c40", "bc874e"
bulbs = []
panes = []


def shell():
    # Keep the older frontage and its glazed blocks. The two interior
    # returns meet the actual side door 628 mm above the footway.
    L, R, B = -15.715, 3.825, -7.103
    box((L + R) / 2, -0.18, B / 2, R - L, 0.36, -B, limestone)
    box((glass + R) / 2, 2.77, B / 2, R - glass, 0.135, -B, plaster)
    box(R, 1.35, B / 2, 0.137, 2.71, -B, plaster)
    for a, b in [(L, -0.62), (0.62, R)]:
        box((a + b) * 0.5, 1.35, -0.061, b - a, 2.71, 0.133, plaster)
        box((a + b) * 0.5, 0.053, -0.133, b - a, 0.106, 0.023, "c5b9a1")
    box(0, 2.54, -0.061, 1.24, 0.32, 0.133, plaster)
    box((L + R) / 2, 1.35, B, R - L, 2.71, 0.105, plaster)
    box((L + R) / 2, 0.057, B + 0.066, R - L, 0.114, 0.036, limestone)
    # Indigo panels, with a different rhythm of seams and colours.
    for i, c in enumerate(("172344", "101937", "1d3056", "122040", "10254c")):
        x = -11.48 + 1.426 * i
        box(x, 1.41, -6.99, 1.401, 1.83, 0.078, "121022")
        box(x, 1.41, -6.944, 1.385, 1.811, 0.031, c)
    # Black track lighting and the two roof lanterns above the back tables.
    for depth in (-2.464, -5.478):
        box(-7.627, 2.688, depth, 11.632, 0.03, 0.021, dark)
        for i in range(9):
            x = -12.796 + i * 1.336
            rod((x, 2.689, depth), (x, 2.549, depth - 0.035), 0.044, "d3cec3", 12)
            bulbs.append((x, 2.545, depth - 0.037, 0.06, 0.008, 0.06, "ffebb5"))
    for depth in (-3.262, -4.907):
        box(-11.373, 2.684, depth, 3.901, 0.049, 1.408, "c2bcb3")
        bulbs.append((-11.373, 2.655, depth, 3.797, 0.012, 1.298, "fcf8df"))
    # Charcoal folding doors face the little court beyond the tables.
    for j in range(6):
        z = -0.22 - j * 1.327
        box(glass, 1.353, z, 0.106, 2.706, 0.077, dark)
        if j:
            panes.append((glass, 1.34, z + 0.6635, 0.021, 2.578, 1.257, "9daec0"))
    for y in (0.025, 2.641):
        box(glass, y, -3.527, 0.115, 0.084, 6.821, dark)
    for z in (-1.409, -5.64):
        rod((glass + 0.149, 0.896, z), (glass + 0.149, 1.394, z), 0.014, dark)
        for y in (0.936, 1.348):
            rod((glass + 0.149, y, z), (glass, y, z), 0.012, dark)
    # Small courtyard. The end wall and trees are a view only.
    box(-14.69, -0.036, -3.53, 2.234, 0.076, 6.937, "b7b0a7")
    box(-15.666, 1.46, -3.51, 0.116, 3.04, 7.049, "c6d6d4")
    box(-15.567, 0.718, -3.51, 0.099, 1.446, 7.062, "ab9577")
    for j in range(66):
        box(-15.506, 0.729, -0.066 - 0.106 * j, 0.045, 1.483, 0.087, rng.choice(("87785c", "b19c80", "998066")))
    # Narrow joints across the courtyard and a pale rear coping.
    for step in range(4):
        for j in range(12):
            box(
                -13.818 - 0.54 * step,
                0.006,
                -0.316 - j * 0.572,
                0.533,
                0.013,
                0.565,
                rng.choice(("bda88b", "bba892", "a89179", "c4b498")),
            )
    box(-15.502, 1.496, -3.565, 0.129, 0.054, 7.035, "ddc5a5")
    for z in (-1.192, -3.769, -6.017):
        box(-15.036, 0.216, z, 0.74, 0.428, 1.737, "4f5551")
        box(-15.036, 0.446, z, 0.769, 0.049, 1.768, "6e7162")
        box(-15.035, 0.467, z, 0.698, 0.03, 1.687, "493938")
        for k in range(24):
            x = -15.04 + rng.uniform(-0.27, 0.27)
            d = z + rng.uniform(-0.76, 0.76)
            h = rng.uniform(0.21, 0.526)
            rod((x, 0.439, d), (x + 0.012, 0.44 + h, d), 0.012, "748247", 5)
            if k % 4 == 0:
                for side in (-1, 1):
                    oval(
                        x + 0.028 * side,
                        0.462 + h,
                        d,
                        0.043,
                        0.039,
                        0.037,
                        rng.choice(("92719c", "765083", "d6c3ef")),
                        6,
                    )
            for i in range(5):
                a = i * 2.39
                rod(
                    (x, 0.46 + h - 0.023 * i, d),
                    (x + cos(a) * 0.177, 0.6 + h - 0.027 * i, d + sin(a) * 0.177),
                    0.033,
                    rng.choice(("405535", "6d8739", "8b994b", "778842")),
                    5,
                )
        if z > -2 or z < -5:
            rod((-15.215, 0.428, z), (-15.171, 2.514, z), 0.062, "775240")
            for j in range(34):
                a = j * 2.34
                oval(
                    -15.134 + 0.365 * sin(a),
                    rng.uniform(1.746, 2.92),
                    z + 0.503 * cos(a),
                    rng.uniform(0.097, 0.254),
                    rng.uniform(0.126, 0.314),
                    rng.uniform(0.132, 0.297),
                    rng.choice(("829852", "718447", "5f7535", "99a352")),
                    6,
                )


def chair(x, z, yaw):
    start = len(vertices)
    for i in (-1, 1):
        for j in (-1, 1):
            rod((0.207 * i, 0.02, 0.211 * j), (0.169 * i, 0.448, 0.165 * j), 0.021, beech)
        rod((0.17 * i, 0.35, -0.18), (0.146 * i, 0.72, -0.199), 0.019, oak)
        rod((0.171 * i, 0.338, -0.161), (0.171 * i, 0.348, 0.151), 0.013, ash)
    oval(0, 0.439, 0.009, 0.245, 0.031, 0.217, ash, 16)
    # Steam-bent back flares into a pair of open arms.
    for i in range(13):
        a, b = [(v / 13 - 0.5) * 2.88 for v in (i, i + 1)]
        corners = [
            (r * sin(t), h + 0.031 * cos(t), -0.214 * cos(t))
            for t in (a, b)
            for r, h in ((0.224, 0.607), (0.249, 0.607), (0.275, 0.736), (0.244, 0.736))
        ]
        add(
            corners,
            [(0, 1, 2, 3), (7, 6, 5, 4)] + [(k, (k + 1) % 4, (k + 1) % 4 + 4, k + 4) for k in range(4)],
            ash,
        )
    move(start, x, 0, z, yaw)


def setting(x, z, sign):
    def u(t):
        return x + sign * t

    def d(t):
        return z + sign * t

    # Folded grey linen, a napkin loop and steel settings.
    box(u(0.291), 0.778, d(0.028), 0.212, 0.023, 0.091, "e0d9c8")
    box(u(0.291), 0.794, d(0.028), 0.21, 0.011, 0.084, "f5eddb")
    box(u(0.286), 0.789, d(0.028), 0.026, 0.028, 0.091, "a1855e")
    for side in (-1, 1):
        steel = "adafb5"
        n = side * 0.178
        box(u(0.307), 0.776, d(n), 0.167, 0.009, 0.012, steel)
        if side > 0:
            box(u(0.196), 0.778, d(n), 0.082, 0.008, 0.023, "d8d6d3")
        else:
            box(u(0.228), 0.778, d(n), 0.022, 0.008, 0.029, steel)
            for k in range(4):
                box(u(0.19), 0.783, d(n + (k - 1.5) * 0.008), 0.062, 0.003, 0.003, steel)
    # Transparent bowls with separate stems, rims and one thin glint.
    a, b = u(0.158), d(0.267)
    turned(a, 0.766, b, [(0.002, 0.036), (0.005, 0.037), (0.008, 0.003), (0.105, 0.0028)], "d2c7af", 10)
    for i in range(12):
        t, v = 2 * pi * i / 12, 2 * pi * (i + 1) / 12
        if i % 4 != 3:
            rod(
                (a + 0.032 * sin(t), 0.984, b + 0.032 * cos(t)),
                (a + 0.032 * sin(v), 0.984, b + 0.032 * cos(v)),
                0.0024,
                "f8f2e5",
                4,
            )
    rod((a + 0.042, 0.908, b + 0.007), (a + 0.033, 0.982, b + 0.007), 0.0031, "efeee4", 4)
    panes.append((a, b))


def furniture():
    for index, (x, z) in enumerate(plan["tables"]):
        if index in (0, 5):
            turned(x, 0.712, z, [(0, 0.513), (0.013, 0.534), (0.05, 0.539), (0.056, 0.527)], ash, 32)
        else:
            box(x, 0.742, z, 0.971, 0.052, 0.911, ash)
            box(x, 0.709, z, 0.927, 0.019, 0.869, beech)
        turned(x, 0.005, z, [(0, 0.264), (0.019, 0.258), (0.035, 0.045), (0.679, 0.039), (0.702, 0.15)], oak, 18)
        for side in (-1, 1):
            chair(x + side * 0.669, z + rng.uniform(-0.041, 0.041), -side * pi / 2 + rng.uniform(-0.114, 0.114))
            setting(x, z, side)
        turned(x, 0.768, z, [(0, 0.056), (0.084, 0.056), (0.099, 0.037), (0.106, 0.021), (0.145, 0.02)], "807973")
        turned(x, 0.768, z - 0.139, [(0, 0.046), (0.091, 0.054), (0.092, 0.044), (0.082, 0.043)], "635549")
        box(x - 0.052, 0.776, z + 0.145, 0.123, 0.015, 0.101, "6f563b")
        box(x - 0.052, 0.787, z + 0.145, 0.115, 0.008, 0.094, "e0cd9d")


def counter():
    c = plan["counter"]
    box(0.689, 0.516, c - 0.375, 4.717, 1.032, 0.738, clay)
    for i in range(75):
        box(-1.601 + i * 0.062, 0.553, c + 0.012, 0.049, 0.918, 0.039, "cc714c")
    box(0.689, 1.064, c - 0.381, 4.817, 0.069, 0.935, "a04d34")
    box(0.689, 0.064, c + 0.036, 4.74, 0.096, 0.041, "65322b")
    box(0.754, 1.119, c - 0.277, 0.993, 0.043, 0.341, "dda37c")
    for i in range(9):
        x = 0.313 + i * 0.104
        turned(x, 1.142, c - 0.277, [(0, 0.034), (0.114, 0.035), (0.138, 0.013), (0.218, 0.013)], "3b4432", 8)
        turned(x, 1.194, c - 0.277, [(0, 0.036), (0.041, 0.036)], rng.choice(("cba065", "eadaba", "a99f75")), 8)
    for j in range(3):
        x = -0.882 + j * 0.363
        for i in range(6 - j):
            turned(x, 1.098 + i * 0.021, c - 0.321, [(0, 0.083), (0.021, 0.126), (0.031, 0.126)], bone, 14)
    box(1.476, 1.274, -6.609, 3.737, 2.514, 0.646, "a67251")
    box(1.47, 2.355, -6.069, 3.648, 0.053, 0.507, beech)
    for y in (0.16, 0.71, 1.26, 1.81):
        box(1.483, y + 0.24, -6.264, 3.599, 0.486, 0.106, "4c372a")
        bulbs.append((1.47, y + 0.501, -6.038, 3.54, 0.014, 0.024, "ffd890"))
        for k in range(5):
            box(-0.321 + k * 0.896, y + 0.227, -6.083, 0.028, 0.586, 0.466, ash)
            if k == 4:
                break
            for i in range(rng.randint(3, 5)):
                x = -0.162 + k * 0.896 + i * 0.144
                height = rng.uniform(0.275, 0.362)
                turned(
                    x,
                    y + 0.024,
                    -6.054,
                    [(0, 0.035), (0.177, 0.037), (0.21, 0.015), (height, 0.014)],
                    rng.choice(("384233", "232923", "5b4631")),
                    7,
                )
                turned(
                    x,
                    y + 0.064,
                    -6.054,
                    [(0, 0.038), (0.096, 0.038)],
                    rng.choice(("d8c8a9", "d5a862", "efeada", "a08a6b")),
                    7,
                )
        box(1.47, y, -6.069, 3.648, 0.053, 0.507, beech)


def lattice():
    # Build individual slats. A solid surface would hide the shelves and
    # tabletops through the triangular air gaps as the observer moves.
    for run, n, angle in ((2.997, 22, -pi / 2), (4.13, 30, 0)):
        start = len(vertices)
        box(run / 2, 0.035, 0, run, 0.07, 0.131, beech)
        for k in range(5):
            y = 0.074 + k * 0.343
            box(run / 2, y, 0, run, 0.038, 0.161, ash)
            if k == 4:
                break
            for i in range(2 * n):
                a = i * run / (2 * n)
                low, high = (a, a + run / (2 * n)) if i % 2 else (a + run / (2 * n), a)
                box(
                    (low + high) * 0.5,
                    y + 0.1715,
                    0,
                    0.017,
                    0.343,
                    0.035,
                    rng.choice((ash, "cf9d6d", "deb885", "d9aa76")),
                    (-1 if i % 2 else 1) * 0.201,
                )
        move(start, screen, 0, -3.43, angle)
    # A ledge and serving cabinet visible through the gaps.
    box(-6.363, 0.511, -1.269, 3.102, 1.022, 1.233, beech)
    box(-6.363, 1.056, -1.269, 3.167, 0.067, 1.297, limestone)
    for k in range(6):
        x = -7.65 + k * 0.513
        box(x, 0.516, -1.894, 0.501, 0.967, 0.032, ash)
        box(x, 0.844, -1.926, 0.198, 0.023, 0.024, brass)
        for i in range(4):
            turned(x, 1.088 + 0.021 * i, -1.534, [(0, 0.071), (0.035, 0.118), (0.042, 0.118)], bone, 12)
    # White pot, brass bracket and bent pendant over the lattice.
    z = -2.35
    turned(screen, 1.464, z, [(0, 0.094), (0.162, 0.116), (0.163, 0.091)], bone, 15)
    for i in range(6):
        a = i * 2.39
        p = (screen + sin(a) * 0.09, 1.844 + 0.013 * i, z + cos(a) * 0.104)
        rod((screen, 1.579, z), p, 0.004, "6a5a38", 5)
        for k in range(5):
            v = a + k * 2.79
            oval(
                p[0] + sin(v) * 0.06,
                p[1] - 0.041 * k,
                p[2] + cos(v) * 0.065,
                0.047,
                0.021,
                0.047,
                rng.choice(("739b43", "608038", "4d653b")),
                6,
            )
    rod((screen, 1.452, -1.383), (screen, 2.184, -1.383), 0.01, dark)
    rod((screen, 2.184, -1.383), (screen - 0.432, 2.632, -1.383), 0.01, dark)
    rod((screen - 0.432, 2.632, -1.383), (screen - 0.432, 2.507, -1.383), 0.018, brass)
    bulbs.append((screen - 0.432, 2.469, -1.383, 0.07, 0.092, 0.07, "ffdfa4"))


def curtains():
    # Far return and two gathers on the garden side. The dye is worked
    # into the cloth in the room material so the folds carry the gradient.
    for x, z, n, angle in ((-13.377, -0.271, 29, 0), (-13.306, -6.958, 4, -pi / 2), (-13.306, -1.094, 5, -pi / 2)):
        start = len(vertices)
        for i in range(n * 8):

            def hem(j):
                return j * 0.0195, 0.061 * cos(j * pi / 4) + 0.007 * sin(j * 0.36)

            a, b = hem(i)
            c, d = hem(i + 1)
            add(
                [(a, 0.028, b), (c, 0.028, d), (c, 2.704, d), (a, 2.704, b)],
                [(3, 2, 1, 0)],
                "e4dcc7",
            )
        move(start, x, 0, z, angle)


def interior(lane, door):
    def place(name):
        move(0, door, plan["floor"], 0)
        move(0, lane[0], 0, lane[1], lane[2])
        save("Trente_" + name)

    shell()
    furniture()
    counter()
    lattice()
    curtains()
    place("Room")
    for dims in bulbs:
        box(*dims)
    place("Led")
    for dims in panes:
        if len(dims) == 2:
            x, z = dims
            turned(x, 0.863, z, [(0, 0.003), (0.017, 0.044), (0.058, 0.046), (0.122, 0.032)], "aabbcc", 12)
        else:
            box(*dims)
    place("ShopGlass")
