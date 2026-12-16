"""Sint-Hubertusstraat 3–13, Leuven.

blender -b --factory-startup --python cities/leuven/bake/hubertus.py

Metres in the survey frame of 3. X runs towards the bakery, D towards the kerb,
Y up. The two exports have distinct anchors on the sloping forecourt.
"""

import sys
from contextlib import contextmanager
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
import blender_mesh as mesh
from blender_mesh import add, box, oval, rod, sign, turned

rng = Random(251)
black, zinc, chalk, warm, stone = "1b1a20", "999b9b", "eeeae0", "ded1bc", "898580"
low = -0.91
batches = {}


def part(name):
    mesh.vertices, mesh.faces, mesh.colours, mesh.smooth = batches.setdefault(name, ([], [], [], []))


@contextmanager
def plane(x, d, yaw=0):
    saved = mesh.vertices, mesh.faces, mesh.colours, mesh.smooth
    before = {name: len(data[0]) for name, data in batches.items()}
    yield
    for name in batches:
        part(name)
        mesh.move(before.get(name, 0), x, 0, d, yaw)
    mesh.vertices, mesh.faces, mesh.colours, mesh.smooth = saved


def export(name, offset=(0, 0, 0), yaw=0):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for k in batches:
        part(k)
        mesh.move(0, *offset)
        if yaw:
            mesh.move(0, 0, 0, 0, yaw)
        mesh.save(name + "_" + k)
    batches.clear()
    bpy.ops.export_scene.gltf(
        filepath=str(here.parent / ("static/game/" + name + ".glb")),
        export_format="GLB",
        export_yup=True,
        export_materials="NONE",
        export_vertex_color="ACTIVE",
    )


def slab(a, b, base, top, d, t, c):
    box((a + b) / 2, (base + top) / 2, d - t / 2, b - a, top - base, t, c)


def face(pts, c):
    add(pts, [tuple(range(len(pts)))], c)


def line(path, r, c):
    for p, q in pairwise(path):
        rod(p, q, r, c, 6)


def wall(a, b, base, top, holes, c, d=0, t=0.34):
    for x, w, y0, y1 in holes:
        left, right = x - w / 2, x + w / 2
        if left > a:
            slab(a, left, base, top, d, t, c)
        if base < y0:
            slab(left, right, base, y0, d, t, c)
        if top > y1:
            slab(left, right, y1, top, d, t, c)
        a = right
    if b > a:
        slab(a, b, base, top, d, t, c)


def frame(x, w, lo, hi, d, c, bar=0.054):
    for u in [x - w / 2 + bar / 2, x + w / 2 - bar / 2]:
        box(u, (lo + hi) / 2, d, bar, hi - lo, 0.077, c)
    for y in [lo + bar / 2, hi - bar / 2]:
        box(x, y, d, w - 2 * bar, bar, 0.077, c)


def screen(x, w, lo, hi, d, c="637d92"):
    part("ShopGlass")
    face([(x - w / 2, lo, d), (x + w / 2, lo, d), (x + w / 2, hi, d), (x - w / 2, hi, d)], c)


def level(x, d):
    # Ground mesh sampled every two metres about the model's (0, 1) anchor.
    u = max(0, min((x + 16) / 2, len(levels[0]) - 1.00001))
    v = max(0, min((d + 12) / 2, len(levels) - 1.00001))
    a, b = int(u), int(v)

    def row(j):
        return levels[j][a] * (a + 1 - u) + levels[j][a + 1] * (u - a)

    return (row(b) * (b + 1 - v) + row(b + 1) * (v - b)) * 0.001


# Terrain in mm relative to number 3. Two-metre spacing from
# (-16, -12) to (34, 4), including the Tervuursestraat return.
# fmt: off
levels = [
    [-204, -176, -138, -100, -62, -25, 29, 88, 146, 204, 262, 320, 378, 436, 494, 553, 611, 663, 698, 733, 768, 803, 837, 872, 907, 942],
    [-213, -190, -152, -114, -76, -38, -1, 40, 98, 156, 214, 272, 331, 389, 447, 505, 563, 621, 656, 691, 726, 761, 796, 830, 865, 900],
    [-223, -201, -165, -128, -90, -52, -14, 24, 61, 109, 167, 225, 283, 341, 399, 457, 515, 573, 614, 649, 684, 719, 754, 789, 824, 858],
    [-233, -211, -179, -141, -103, -66, -28, 10, 48, 86, 123, 177, 235, 293, 351, 410, 468, 526, 573, 608, 642, 677, 712, 747, 782, 817],
    [-243, -220, -193, -155, -117, -79, -41, -4, 34, 72, 110, 148, 188, 246, 304, 362, 420, 478, 531, 566, 601, 635, 670, 705, 740, 775],
    [-252, -230, -206, -169, -131, -93, -55, -17, 20, 58, 96, 134, 172, 210, 256, 314, 372, 431, 489, 524, 559, 594, 628, 663, 698, 733],
    [-262, -240, -218, -182, -144, -107, -69, -31, 7, 45, 82, 120, 158, 196, 234, 271, 325, 383, 441, 482, 517, 552, 587, 622, 656, 691],
    [-272, -250, -227, -196, -158, -120, -82, -45, -7, 31, 69, 107, 144, 182, 220, 258, 296, 335, 393, 440, 475, 510, 545, 580, 620, 663],
    [-282, -259, -237, -210, -172, -134, -96, -58, -20, 17, 55, 93, 131, 169, 206, 244, 282, 320, 358, 399, 439, 481, 524, 567, 609, 652],
]
# fmt: on

white, lead, iron = "f1efeb", "777278", "333035"
wood, lightwood, gold = "473330", "674a3a", "ddc083"
wine, berry, ruby = "992839", "c72249", "da1c59"


def window(x, w, y, h, colour=chalk, n=2, bars=2, guard=0):
    part("Glass")
    slab(x - w / 2, x + w / 2, y, y + h, -0.142, 0.022, rng.choice(["626371", "534e54", "696877", "66696e"]))
    part("Upper")
    frame(x, w, y, y + h, -0.084, colour, 0.059)
    for k in range(1, n):
        box(x + w * (k / n - 0.5), y + h / 2, -0.067, 0.064, h, 0.097, colour)
    for k in range(1, bars + 1):
        box(x, y + h * k / (bars + 1), -0.061, w, 0.058, 0.103, colour)
    box(x, y - 0.039, 0.002, w + 0.129, 0.078, 0.306, zinc)
    if guard:
        part("Iron")
        for t in (0, guard):
            box(x, y + 0.051 + t, 0.133, w + 0.017, 0.035, 0.038, iron)
        if guard > 0.4:
            for j in range(17):
                box(x + w * (j / 16 - 0.5), y + 0.051 + guard / 2, 0.132, 0.019, guard, 0.022, iron)


def pipe(x, top):
    part("Iron")
    rod((x, low, 0.074), (x, top, 0.074), 0.05, lead, 12)
    line([(x, top, 0.074), (x, top + 0.121, 0.183), (x, top + 0.141, 0.296)], 0.05, lead)
    for i in range(round(top)):
        rod((x, i + 0.22, 0.074), (x, i + 0.25, 0.074), 0.057, zinc, 12)


def cornice(a, b, y, c):
    part("Frames")
    for h, t, v, col in [
        (-0.112, 0.113, 0.211, c),
        (-0.012, 0.086, 0.306, c),
        (0.067, 0.084, 0.357, c),
        (0.113, 0.026, 0.376, lead),
    ]:
        slab(a, b, y + h - t / 2, y + h + t / 2, v, v + 0.451, col)


def roof(a, b, y, rise, c=white, flat=False):
    for x in (a, b):
        part("BrickSide")
        face([(x, y, 0), (x, y + rise, -4.1), (x, y, -8.2)], "a06b53")
        slab(x - 0.023, x + 0.023, low, y, -0.217, 8.016, "986650")
    part("Upper")
    slab(a, b, low, y, -8.037, 0.203, "99715f")
    part("Roof")
    for i in range(32):
        d, e = -8.2 * i / 32, -8.2 * (i + 1) / 32

        def z(t):
            return y + rise * (1 - abs(t + 4.1) / 4.1)

        face(
            [(a, z(d), d), (b, z(d), d), (b, z(e), e), (a, z(e), e)],
            rng.choice(["6d5044", "614a42", "68514b"]) if not flat else "777476",
        )
        if not flat:
            box((a + b) / 2, z(d), d, b - a, 0.029, 0.045, "4e3e39")
    if not flat:
        cornice(a, b, y, c)


def paving():
    part("Footway")
    edge = [
        (-14.24, 3.019),
        (-3.24, 3.187),
        (-0.84, 3.22),
        (0.18, 3.2),
        (22.48, 2.54),
        (25.9, 2.44),
        (26.62, 2.4),
        (27.27, 2.37),
        (28.77, 1.93),
        (30.13, 1.14),
        (31.3, 0.05),
        (32.17, -1.33),
        (32.58, -2.7),
        (32.65, -3.5),
        (32.68, -8.74),
        (32.66, -10.65),
    ]
    # Divide the front and return at a common mitre behind the corner pier.
    inside = [
        (-14.24, -0.32),
        (-3.24, -0.118),
        (-0.84, -0.118),
        (0.18, -0.118),
        (22.48, -0.414),
        (25.9, -0.49),
        (26.62, -0.54),
        (27.27, -0.55),
        (28.21, -0.831),
        (28.761, -1.151),
        (29.301, -1.881),
        (29.329, -2.479),
        (29.364, -3.349),
        (29.404, -4.441),
        (29.556, -8.744),
        (29.637, -10.65),
    ]

    def mix(p, q, t):
        return p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t

    def tile(pts, h, c):
        face([(x, level(x, z) + h, z) for x, z in pts], c)

    for (a, b), (m, n) in zip(pairwise(edge), pairwise(inside)):
        count = max(1, round(max(abs(b[0] - a[0]), abs(b[1] - a[1])) / 0.473))
        for j in range(10):
            indent = 0.5 * (j % 2)
            for i in range(-1, count):
                start = max(0, (i + indent + 0.008) / count)
                stop = min(1, (i + indent + 0.992) / count)
                if start >= stop:
                    continue
                h0, h1 = 0.095 * (j + 0.008), 0.095 * (j + 0.987)
                tile(
                    [
                        mix(mix(m, a, h), mix(n, b, h), t)
                        for h, t in [(h0, start), (h1, start), (h1, stop), (h0, stop)]
                    ],
                    0.026,
                    rng.choice(["afa9a2", "afa9a3", "aba49f", "b9b1a7", "afa9a2"]),
                )
        tile([mix(m, a, 0.95), a, b, mix(n, b, 0.95)], 0.038, "c9c4ba")
        tile([a, mix(m, a, 1.019), mix(n, b, 1.019), b], 0.017, lead)
    for x in (-2.09, 2.604, 5.811, 9.483, 15.113, 23.529):
        for i in range(12):
            u = x - 0.248 + i * 0.041
            tile([(u, 0.368), (u, 0.727), (u + 0.039, 0.727), (u + 0.039, 0.368)], 0.035, lead if i % 2 else iron)
    for j in range(7):
        x = 24.643 + j * 0.332
        tile([(x, 1.798), (x, 2.333), (x + 0.324, 2.32), (x + 0.324, 1.798)], 0.037, "d5d0bd")
        for i in range(4):
            u = x + 0.051 + i * 0.071
            tile([(u, 1.836), (u, 2.293), (u + 0.016, 2.293), (u + 0.016, 1.836)], 0.044, "eee7da")


def plaque(x, y, z, w):
    # Draw a rounded red lozenge and two lines of light lettering.
    points = []
    for j in range(4):
        t = pi / 2 * j
        u = 0.356 * cos(t + pi / 4)
        v = 0.356 * sin(t + pi / 4)
        for k in range(7):
            a = t + k * pi / 12
            dx = u + 0.146 * cos(a)
            dy = v + 0.146 * sin(a)
            points.append((x + w * (0.92 * dx + 0.39 * dy), y + w * (0.92 * dy - 0.39 * dx), z))
    face(points, wine)
    sign("demo", x, y + 0.089 * w, z + 0.006, 0.683 * w, 0.169 * w, white)
    sign("Spel", x, y - 0.122 * w, z + 0.006, 0.553 * w, 0.182 * w, white)


def board_sign():
    part("Sign")
    slab(-3.179, 3.213, 4.62, 5.158, 0.183, 0.291, "bfb7b1")
    for y in (4.612, 5.177):
        box(0.021, y, 0.189, 6.419, 0.066, 0.059, wood)
    for i, t in enumerate("BOARDGAMECAFÉ"):
        sign(t, -1.999 + i * 0.402, 4.9, 0.196, 0.269 if t != "M" else 0.306, 0.306, "26212c")
    plaque(-2.741, 4.902, 0.195, 0.552)
    for i in range(4):
        x = -2.095 + i * 1.443
        rod((x, 5.121, 0.064), (x, 5.243, 0.411), 0.023, lead)
        box(x, 5.245, 0.424, 0.202, 0.167, 0.118, "e0dac4")
    # Two-faced projecting blade with exposed brackets and rounded logo.
    with plane(-2.944, 0.817, pi / 2):
        box(0, 6.339, 0, 1.094, 1.876, 0.142, white)
        for x in (-0.555, 0.555):
            box(x, 6.339, 0, 0.032, 1.899, 0.143, lead)
        for k in (-1, 1):
            box(0, 6.339 + k * 0.935, 0, 1.157, 0.041, 0.154, zinc)
            box(0.151, 6.339 + k * 0.764, 0, 1.371, 0.053, 0.172, iron)
            with plane(0, 0.088 * k, 0 if k == 1 else pi):
                plaque(0, 6.424, 0.006, 0.914)
                sign("LEUVEN", 0, 5.825, 0.006, 0.527, 0.092, iron)
    for y in (5.66, 6.219, 6.817):
        box(-2.943, y, 0.108, 0.073, 0.115, 0.315, lead)
    box(-2.944, 7.931, 0.287, 0.084, 0.052, 0.658, iron)
    box(-2.944, 7.977, 0.644, 0.254, 0.149, 0.49, lead)


def fret(x):
    part("Doors")
    y = 0.137
    frame(x, 1.011, y, 4.091, 0.002, wood, 0.087)
    slab(x - 0.44, x + 0.44, y, 4.028, -0.076, 0.103, "302426")
    box(x, 1.733, -0.042, 0.756, 1.774, 0.057, "261e1b")
    for a in [-1, 1]:
        u = x + 0.179 * a
        frame(u, 0.342, 0.873, 2.632, 0.007, gold, 0.024)
        for b in (-1, 1):
            v = u + b * 0.078
            box(v, 1.742, 0.044, 0.014, 1.146, 0.017, gold)
            for t in (0.991, 2.493):
                box(v, t, 0.051, 0.081, 0.081, 0.013, gold, pi / 4)
                box(v, t, 0.059, 0.053, 0.053, 0.011, wood, pi / 4)
        for t in (1.238, 2.265, 1.755):
            line(
                [
                    (u - 0.124, t, 0.035),
                    (u, t + 0.097, 0.035),
                    (u + 0.124, t, 0.035),
                    (u, t - 0.097, 0.035),
                    (u - 0.124, t, 0.035),
                ],
                0.009,
                gold,
            )
        box(u, 0.524, 0.018, 0.349, 0.398, 0.061, lightwood)
        box(u, 0.524, 0.063, 0.272, 0.324, 0.044, wood)
    frame(x, 0.781, 2.807, 3.714, 0.015, gold, 0.043)
    for j in (1, 2):
        box(x, 2.807 + (3 - j) * 0.301, 0.043, 0.746, 0.028, 0.034, gold)
        box(x + (j - 1.5) * 0.242, 3.251, 0.051, 0.023, 0.872, 0.034, gold)
    for j in range(4):
        box(x, 0.251 + j * 0.849, 0.045, 0.821, 0.034, 0.054, lightwood)
    rod((x + 0.297, 1.178, 0.07), (x + 0.297, 1.31, 0.07), 0.022, gold)
    for a in (-1, 1):
        u = x + a * 0.528
        for y, t, w, h, c in [
            (0.037, 0.283, 0.284, 0.376, "828083"),
            (0.305, 0.288, 0.308, 0.162, lead),
            (2.3, 0.19, 0.162, 3.846, wood),
            (4.158, 0.319, 0.254, 0.204, lightwood),
            (4.31, 0.347, 0.313, 0.083, wood),
        ]:
            box(u, y, 0.024, w, h, t, c)
        box(u, 2.063, 0.127, 0.069, 2.741, 0.054, lightwood)
        for y in (1.183, 3.636):
            box(u, y, 0.174, 0.098, 0.098, 0.038, lightwood, pi / 4)
    for k in [0, 1]:
        slab(x - 0.542, x + 0.542, low, 0.063 + 0.079 * k, 0.259 - 0.123 * k, 0.452, lead)


def transfers():
    part("Transfers")

    # Silver-white line drawings on the two panes. Alternate pawns and dice.
    def draw(pts, r=0.011):
        line([(u, v, 0.031) for u, v in pts], r, white)

    def ellipse(x, y, w, h):
        draw([(x + w * cos(k * pi / 9), y + h * sin(k * pi / 9)) for k in range(19)])

    for i in range(9):
        x = -1.613 + i * 0.403
        y = 2.691 + 0.413 * sin(pi * i / 8)
        if i % 3 == 1:
            draw([(x + 0.126 * cos(pi * k / 3 + 0.33), y + 0.125 * sin(pi * k / 3 + 0.33)) for k in range(7)])
            for j in (0, 2, 4):
                draw([(x, y), (x + 0.126 * cos(pi * j / 3 + 0.33), y + 0.125 * sin(pi * j / 3 + 0.33))])
            for j, k in [(-1, 1), (1, -1), (1, 1)]:
                ellipse(x + j * 0.052, y + k * 0.057, 0.011, 0.011)
        else:
            ellipse(x, y + 0.061, 0.059, 0.062)
            draw(
                [
                    (x - 0.029, y + 0.005),
                    (x - 0.036, y - 0.045),
                    (x - 0.083, y - 0.097),
                    (x - 0.087, y - 0.137),
                    (x + 0.087, y - 0.137),
                    (x + 0.083, y - 0.097),
                    (x + 0.036, y - 0.045),
                    (x + 0.029, y + 0.005),
                ]
            )
    x = -1.048
    ellipse(x, 2.082, 0.241, 0.069)
    ellipse(x, 1.846, 0.313, 0.067)
    draw(
        [
            (x - 0.241, 2.071),
            (x - 0.181, 1.906),
            (x - 0.082, 1.849),
            (x + 0.094, 1.849),
            (x + 0.171, 1.914),
            (x + 0.241, 2.071),
        ],
        0.014,
    )
    draw([(x + 0.236, 2.06), (x + 0.319, 2.079), (x + 0.372, 2.012), (x + 0.314, 1.931), (x + 0.168, 1.957)])
    draw([(x + 0.044 * sin(t * 0.82), 2.185 + 0.027 * t) for t in range(10)])
    for x, y in [(1.372, 2.192), (1.142, 1.64)]:
        ellipse(x, y + 0.184, 0.066, 0.079)
        draw(
            [
                (x - 0.031, y + 0.119),
                (x - 0.041, y + 0.024),
                (x - 0.172, y - 0.086),
                (x - 0.166, y - 0.142),
                (x + 0.166, y - 0.142),
                (x + 0.172, y - 0.086),
                (x + 0.041, y + 0.024),
                (x + 0.031, y + 0.119),
            ]
        )


def games():
    part("Games")
    slab(-3.17, 3.19, -0.103, 0.144, -0.132, 7.95, "846956")
    slab(-2.109, 2.115, 0.121, 1.178, -0.192, 0.917, lightwood)
    colors = ["71647a", "cc9258", "4e8567", "a74941", "458fa3", "a65839", "87945c", "aa6823", "705671"]
    for i in range(11):
        x = -1.818 + i * 0.363
        h = 1.183
        for k in range(rng.randint(1, 3)):
            t = rng.uniform(0.093, 0.138)
            box(x, h + t / 2, -0.482, 0.346, t, 0.439, rng.choice(colors))
            box(x, h + t / 2, -0.256, 0.259, 0.028, 0.019, warm)
            h += t
        if i % 3 != 1:
            box(x, h + 0.151, -0.676, 0.338, 0.293, 0.074, rng.choice(colors))
            box(x, h + 0.151, -0.633, 0.204, 0.167, 0.014, rng.choice(colors), 0.269)
            box(x, h + 0.221, -0.613, 0.228, 0.027, 0.014, white)
            for j in range(3):
                box(x + 0.064 * (j - 1), h + 0.085, -0.612, 0.037, 0.036, 0.023, warm, pi / 4)
    for u, d, t in [(1.94, -4.643, -0.126), (-2.461, -3.062, 1.157), (-0.74, -6.211, 0)]:
        with plane(u, d, t):
            box(0, 1.432, 0, 2.29, 2.693, 0.461, wood)
            for j in range(6):
                box(0, 0.312 + 0.403 * j, 0.125, 2.299, 0.054, 0.388, lightwood)
                for k in range(15):
                    h = rng.uniform(0.218, 0.359)
                    box((k - 7) * 0.148, 0.347 + j * 0.403 + h / 2, 0.19, 0.137, h, 0.173, rng.choice(colors))
    for k in range(3):
        x = (k - 1) * 1.624
        rod((x, 2.681, -2.136), (x, 4.582, -2.136), 0.011, black)
        turned(x, 2.659, -2.136, [(0, 0.202), (0.233, 0.044)], "845337")
        part("Led")
        oval(x, 2.659, -2.136, 0.092, 0.057, 0.091, "ffdb99", 8)
        part("Games")
    box(-0.266, 0.573, -2.934, 1.234, 0.834, 1.294, wood)
    box(-0.266, 1.031, -2.934, 1.369, 0.106, 1.374, "b89b72")
    for j in range(8):
        turned(
            -0.626 + j * 0.109,
            1.088,
            -2.509,
            [(0, 0.038), (0.062, 0.019), (0.09, 0.036)],
            white if j < 4 else iron,
            8,
        )


def east_join():
    # The pale building at 1 sits back across a small court behind the
    # iron fence. Keep the adjoining carriage entrance beyond it clear.
    part("Fence")
    for j in range(11):
        x = -13.715 + j * 0.996
        slab(x - 0.496, x + 0.496, low, 0.684, -0.169, 0.243, rng.choice(["a29d95", "a79f94", "968b84"]))
    for h in (0.725, 0.85, 1.832, 2.214):
        box(-8.728, h, -0.296, 10.977, 0.027, 0.039, iron)
    for j in range(91):
        x = -14.16 + j * 0.121
        box(x, 1.497, -0.294, 0.014, 1.694, 0.018, iron)
        turned(x, 2.341, -0.294, [(0, 0.023), (0.087, 0.004)], iron, 5)
    for i in range(5):
        box(-14.18 + 2.722 * i, 1.586, -0.294, 0.043, 1.966, 0.044, iron)
    part("Upper")
    slab(-3.245, -3.212, low, 11.878, -0.142, 2.914, "ddd6c9")
    slab(-14.284, -14.141, low, 4.236, -0.173, 2.677, "ede5d7")
    with plane(-8.742, -2.576):
        for j in range(3):
            y = 1.111 + 3.719 * j
            holes = [(x, 1.243, y, y + 2.387) for x in (-4.084, -1.364, 1.364, 4.084)]
            part("Upper")
            wall(-5.537, 5.546, low if not j else y - 0.873, y + 2.846, holes, white)
            for x, w, y0, y1 in holes:
                window(x, w, y0, y1 - y0, white, 2, 0)
                box(x, y1 - 0.557, -0.057, w, 0.058, 0.079, white)
                if j:
                    box(x, y1 + 0.187, 0.053, 0.281, 0.391, 0.162, "938675")
                if not j:
                    box(x, y + 0.883, -0.052, w, 0.034, 0.081, white)
            part("Upper")
            box(0, y + 2.776, 0.046, 11.11, 0.102, 0.136, lead)
        slab(-5.54, 5.541, 11.373, 11.726, 0.01, 0.332, white)
        cornice(-5.524, 5.562, 11.588, white)
        part("Roof")
        face(
            [(-5.537, 11.669, 0.011), (5.562, 11.669, 0.011), (5.562, 14.919, -1.284), (-5.537, 14.919, -1.284)],
            "575c6c",
        )
        for u in (-3.848, -1.29, 1.29, 3.848):
            with plane(u, -0.251):
                window(0, 0.964, 11.906, 1.894, white, 2, 0)
                part("Upper")
                wall(-0.613, 0.613, 11.685, 13.933, [(0, 0.964, 11.906, 13.8)], white)
                for k in (-1, 1):
                    box(0.564 * k, 12.827, -0.603, 0.095, 2.129, 1.168, white)
                    face([(k * 0.759, 13.957, 0.082), (0, 14.317, 0.082), (0, 13.913, 0.082)], chalk)


def demo():
    # The upper row of paired brackets and a tile panel spans each bay,
    # repeating the rhythm of the two glazed doors and the large display.
    roof(-3.226, 3.257, 11.917, 3.14, "bab3a4")
    part("FineStone")
    slab(-3.219, 3.244, 4.478, 4.587, 0.247, 8.306, wood)
    slab(-3.186, -1.918, low, 4.543, -0.148, 0.646, wood)
    slab(1.918, 3.268, low, 4.543, -0.148, 0.646, wood)
    for i in (-1, 1):
        fret(i * 2.531)
    part("Frames")
    frame(0, 3.953, 1.076, 4.541, 0.013, wood, 0.076)
    box(0, 2.351, 0.044, 0.069, 2.244, 0.066, gold)
    for k in range(13):
        box(0, 4.443 - k * 0.084, 0.038, 3.891, 0.081, 0.082, rng.choice(["916b51", "a27e5c", "b39168"]))
    for h in (1.094, 1.24, 3.31):
        box(0, h, 0.039, 3.918, 0.081, 0.135, wood)
    box(0, 1.142, 0.092, 3.816, 0.091, 0.053, wine)
    # The small strip above the stone base and the cellar grille.
    sign("BOARDGAMECAFÉ", 0, 1.143, 0.122, 1.109, 0.054, white)
    slab(-1.966, 1.966, low, 1.063, 0.028, 0.305, "8f837d")
    slab(-1.952, 1.952, 0.469, 1.029, 0.073, 0.192, "d2bca0")
    for j in range(10):
        box((j - 4.5) * 0.381, 0.756, 0.083, 0.012, 0.559, 0.024, "947961")
    for j in (-1, 1):
        rod((j * 0.689, 0.801, 0.056), (j * 0.689, 0.801, 0.158), 0.09, black)
        box(j * 0.689, 0.943, 0.127, 0.234, 0.056, 0.177, lead)
    box(0, 0.271, 0.059, 0.869, 0.359, 0.081, iron)
    for j in range(7):
        box((j - 3) * 0.131, 0.273, 0.127, 0.016, 0.367, 0.037, zinc)
    box(0, 0.267, 0.129, 0.842, 0.027, 0.039, zinc)
    for j in (-1, 1):
        screen(j * 0.971, 1.898, 1.267, 3.337, -0.067)
    part("Doors")
    box(3.094, 1.639, 0.15, 0.141, 0.182, 0.04, chalk)
    sign("3", 3.094, 1.639, 0.172, 0.074, 0.119, black)
    box(3.097, 1.347, 0.13, 0.117, 0.26, 0.067, lead)
    holes = []
    for y, h in [(5.392, 2.113), (8.982, 1.748)]:
        for x in (-2.064, 0, 2.064):
            window(x, 1.158, y, h, white, 2, 0)
            part("Upper")
            box(x, y + h - 0.465, -0.043, 1.162, 0.061, 0.126, white)
            for k in (-1, 1):
                box(x + 0.636 * k, y + h / 2, 0.016, 0.131, h + 0.132, 0.143, "b0aa9f")
                for i in range(2):
                    box(x + 0.613 * k, y + h + 0.117 + i * 0.119, 0.104, 0.129, 0.124, 0.198, "a19a91")
                for i in range(9):
                    box(x + 0.823 * k, y + 0.147 + i * 0.187, 0.027, 0.194, 0.013, 0.028, "9d968c")
            box(x, y + h + 0.324, 0.071, 1.479, 0.174, 0.322, "aca69b")
            if y > 8:
                box(x, y + h + 0.181, 0.147, 0.194, 0.341, 0.226, "c2b9ac")
            holes.append((x, 1.158, y, y + h))
    part("FineStone")
    slab(-3.224, 3.261, 4.539, 5.392, -0.028, 0.324, "b6aea2")
    for y, z in [(5.392, 7.505), (8.982, 10.73)]:
        wall(-3.224, 3.261, y - 0.001, z + 0.001, [h for h in holes if h[2] == y], "b0a698")
    slab(-3.224, 3.26, 7.505, 8.982, 0, 0.341, "b1a99c")
    slab(-3.224, 3.26, 10.73, 11.94, 0, 0.341, "aba59f")
    for h in (5.262, 8.141, 8.874, 11.356):
        slab(-3.241, 3.26, h - 0.078, h + 0.061, 0.166, 0.251, "c3bbac")
        slab(-3.241, 3.26, h + 0.05, h + 0.089, 0.221, 0.319, "958b7e")
    for x in (-2.062, 0, 2.062):
        box(x, 11.607, 0.038, 1.257, 0.254, 0.146, "d2cabc")
        for i in range(8):
            box(x + (i - 3.5) * 0.145, 11.621, 0.121, 0.064, 0.067, 0.014, "748180", pi / 4)
        for k in (-1, 1):
            for j in (0, 1):
                u = x + k * (0.769 + j * 0.136)
                box(u, 11.543, 0.116, 0.113, 0.487, 0.243, "cac2ad")
                for y in (11.411, 11.726):
                    rod((u - 0.078, y, 0.217), (u + 0.078, y, 0.217), 0.069, "968e7d", 10)
    games()
    board_sign()
    transfers()
    pipe(3.194, 11.82)


def house(x, w, y, h, c):
    part("Doors")
    frame(x, w, y, y + h, -0.049, c, 0.063)
    slab(x - w / 2, x + w / 2, y, y + h, -0.113, 0.147, "463e3d")
    box(x, y + h - 0.248, -0.076, w - 0.103, 0.385, 0.074, "ada497")
    box(x, y + h - 0.493, -0.041, w, 0.069, 0.061, c)
    box(x, y + (h - 0.51) / 2, -0.048, w - 0.128, h - 0.625, 0.077, c)
    box(x + 0.284, y + 0.991, 0.013, 0.139, 0.043, 0.057, "ad966c")
    slab(x - w / 2 - 0.022, x + w / 2 + 0.022, low, y + 0.012, 0.125, 0.441, stone)


def neighbours():
    # The lower house at 5 and the more recent wooden front of 7.
    a, b = 3.271, 7.252
    roof(a, b, 7.154, 2.852)
    holes = [
        (4.387, 1.323, 0.661, 2.771),
        (6.282, 0.921, 0.146, 2.723),
        (4.388, 1.214, 3.809, 5.748),
        (6.186, 1.029, 3.809, 5.748),
        (4.94, 1.177, 6.239, 6.864),
    ]
    part("Lime")
    wall(a, b, low, 3.352, holes[:2], white)
    wall(a, b, 3.352, 6.098, holes[2:4], white)
    wall(a, b, 6.098, 7.155, holes[4:], white)
    # The upper openings have their own courses.
    part("Upper")
    for x, w, y, z in holes:
        if y == 0.146:
            house(x, w, y, z - y, "e4dbce")
            box(x, 1.533, 0.017, 0.441, 0.878, 0.027, "504c50")
            line(
                [
                    (x, 1.119, 0.04),
                    (x - 0.211, 1.53, 0.042),
                    (x, 1.947, 0.044),
                    (x + 0.211, 1.53, 0.043),
                    (x, 1.119, 0.04),
                ],
                0.017,
                iron,
            )
            sign("5", x, 0.669, 0.027, 0.108, 0.166, iron)
            box(x - 0.699, 1.19, 0.079, 0.367, 0.313, 0.163, "938e88")
            continue
        if x == 6.186:
            box(x, (y + z) / 2, 0.031, w, z - y, 0.122, "e7dfd6")
        else:
            window(x, w, y, z - y, white, 2, 1 if z - y > 1 else 0)
        if z < 6:
            box(x, z + 0.136, 0.092, w + 0.169, 0.218, 0.204, "ddd5c5")
            for k in (-1, 0, 1):
                box(x + (w / 2 - 0.054) * k, z + 0.169, 0.177, 0.104, 0.249, 0.122, "d7cec0")
    for k in range(13):
        box(3.42 + 0.305 * k, 6.987, 0.11, 0.064, 0.174, 0.234, "b6afa4")
    pipe(7.167, 7.163)
    a, b = 7.253, 14.515
    roof(a, b, 16.527, 0.053, flat=True)
    part("Slats")
    for j in range(114):
        x = a + 0.03 + j * 0.0636
        if 7.968 < x < 10.353:
            continue
        box(x, 1.891, -0.079, 0.062, 3.903, 0.113, rng.choice(["96705a", "8b684e", "a27859", "977658", "85654e"]))
        box(x, 0.419, -0.069, 0.062, 0.386, 0.092, "877662")
    slab(10.347, b, low, 0.261, 0, 0.358, "947b64")
    part("Doors")
    frame(9.157, 2.384, 0.186, 3.833, -0.054, "b18e5e", 0.094)
    slab(7.942, 10.345, low, 3.881, -0.177, 0.256, "4d4a47")
    box(9.161, 1.966, -0.036, 0.102, 3.662, 0.123, gold)
    for i in (-1, 1):
        box(9.161 + i * 0.582, 0.474, -0.047, 1.089, 0.358, 0.082, iron)
        box(9.161 + i * 0.093, 1.378, 0.031, 0.033, 0.526, 0.063, "968355")
    for i in range(4):
        y = 3.871 + i * 3.026
        openings = []
        for x in (9.149, 12.729):
            openings.append((x, 2.299, y, y + 2.555))
            if i == 1:
                slab(x - 1.159, x + 1.159, y, y + 2.58, -0.021, 0.151, "303037")
            else:
                window(x, 2.301, y, 2.557, "b29b7a", 2, 0, 0.831)
        part("Upper")
        wall(a, b, y - 0.037, y + 2.995, openings, "e8e4de")
    slab(a, b, 15.954, 16.557, 0.041, 0.272, white)
    for x in (9.149, 12.729):
        for k in range(16):
            box(x + (k - 7.5) * 0.132, 16.241, 0.064, 0.043, 0.467, 0.043, iron)
    pipe(14.503, 16.438)


def nine():
    with plane(14.524, -0.012, 0.0379):
        roof(0, 4.394, 7.613, 3.221)
        part("Lime")
        wall(0, 4.394, low, 3.92, [(1.037, 1.497, 0.921, 3.542), (3.041, 0.953, 0.497, 3.418)], white)
        wall(0, 4.394, 3.92, 7.632, [(1.146, 1.217, 4.367, 6.587), (3.14, 1.217, 4.367, 6.587)], white)
        house(3.041, 0.953, 0.497, 2.921, wood)
        box(3.041, 1.968, -0.027, 0.743, 1.758, 0.062, "726965")
        for u, w, y, h in [(1.037, 1.496, 0.921, 2.621), (1.146, 1.217, 4.367, 2.22), (3.14, 1.217, 4.367, 2.22)]:
            window(u, w, y, h, white, 2, 3 if y < 3 else 2)
        for u in (0.186, 2.192, 4.174):
            for y in (3.984, 6.874):
                box(u, y, 0.042, 0.034, 0.698, 0.053, lead)
        # Stepped white dormer above the two cross windows.
        with plane(2.237, -0.547):
            window(0, 0.821, 7.861, 1.317, white, 2, 2)
            part("Upper")
            wall(-0.849, 0.849, 7.58, 9.531, [(0, 0.823, 7.861, 9.178)], white)
            for i in range(3):
                box(0, 9.651 + i * 0.252, -0.117, 1.441 - i * 0.491, 0.257, 0.35, white)
            for u in (-0.768, 0.768):
                box(u, 8.629, -1.126, 0.16, 1.892, 2.119, white)
    pipe(14.614, 7.467)


def heart(x, y, z, r, c):
    # Heart-shaped cutout on the rose-coloured bakery emblem.
    pts = []
    for i in range(24):
        t = i * pi / 12
        pts.append(
            (
                x + r * sin(t) ** 3,
                y + r * (0.79 * cos(t) - 0.32 * cos(2 * t) - 0.12 * cos(3 * t) - 0.061 * cos(4 * t)),
                z,
            )
        )
    face(pts, c)


def brand(x, y, z, r):
    face([(x - r, y - r, z), (x + r, y - r, z), (x, y + r, z)], ruby)
    heart(x, y - 0.366 * r, z + 0.006, r * 0.446, "483035")


def mirror_arch(x, w):
    # The stone head flattens between two quarter circles. Roll the
    # moulding around each face and line the soffit of the arch.
    part("FineStone")
    points = []
    for i in range(13):
        t = pi * i / 12
        points.append((x - w / 2 * cos(t), 3.798 + 0.294 * max(0, sin(t)) ** 0.61))
    for (u, y), (v, h) in pairwise(points):
        face([(u, y, 0.127), (v, h, 0.127), (v, 4.244, 0.127), (u, 4.244, 0.127)], "938d89")
        face([(u, y, 0.127), (u, y, -0.217), (v, h, -0.217), (v, h, 0.127)], "76747a")
        rod((u, y + 0.021, 0.122), (v, h + 0.021, 0.122), 0.042, "b7b1a9", 8)
    for k in (-1, 1):
        for i in range(4):
            oval(x + k * (0.066 + 0.034 * i), 4.038 + 0.031 * i, 0.161, 0.044, 0.069, 0.042, "aba499", 7)
    box(x, 4.084, 0.156, 0.177, 0.223, 0.126, "aba39a", 0.092)
    oval(x, 4.014, 0.221, 0.067, 0.067, 0.052, "a19a91", 8)


def leadlight(x, y, motif):
    # Lead lines enclosing a croissant, a cake or a bakery monogram.
    part("Pattern")
    z = -0.053

    def mark(coords, r=0.006, c="402f2b"):
        line([(x + u, y + v, z + 0.012) for u, v in coords], r, c)

    mark([(-0.259, 0), (0, 0.312), (0.259, 0), (0, -0.312), (-0.259, 0)])
    for k in (-1, 1):
        mark([(-0.256, 0.312 * k), (-0.121, 0.173 * k)])
        mark([(0.256, 0.312 * k), (0.121, 0.173 * k)])
    if motif == 0:
        brand(x, y + 0.017, z, 0.116)
    elif motif == 1:
        face(
            [
                (x - 0.091, y - 0.112, z),
                (x + 0.091, y - 0.112, z),
                (x + 0.121, y + 0.034, z),
                (x - 0.121, y + 0.034, z),
            ],
            berry,
        )
        for k in range(-1, 2):
            mark([(k * 0.046, -0.104), (k * 0.057, 0.019)])
        for k in range(-2, 3):
            oval(x + k * 0.043, y + 0.059 + 0.012 * (2 - abs(k)), z, 0.047, 0.046, 0.023, "b04237", 6)
        rod((x - 0.126, y + 0.022, z + 0.016), (x + 0.126, y + 0.022, z + 0.016), 0.011, wood)
    else:
        for i in range(6):
            t = pi * (i + 0.5) / 6
            box(
                x + 0.099 * cos(t),
                y + 0.113 * sin(t) - 0.066,
                z,
                0.063,
                0.055 + 0.047 * sin(t),
                0.042,
                "c45641",
                t - pi / 2,
            )


def stained(x, d=0):
    with plane(x, d):
        part("Frames")
        frame(0, 1.176, 1.247, 4.159, -0.071, white, 0.079)
        for k in (1, 2, 3):
            box(0, 1.249 + k * 0.725, -0.037, 1.156, 0.067, 0.089, white)
        box(0, 2.699, -0.037, 0.071, 2.921, 0.091, white)
        for k in (-1, 1):
            screen(k * 0.294, 0.522, 1.308, 4.088, -0.142, "978a7f")
            leadlight(k * 0.294, 1.611, 0 if k == -1 else 2)
            leadlight(k * 0.294, 3.057, 1 if k == -1 else 0)
        part("FineStone")
        slab(-0.607, 0.607, low, 1.253, 0.011, 0.233, "908a89")
        box(0, 0.964, 0.036, 1.044, 0.269, 0.094, "a8a19a")
        box(0, 0.964, 0.089, 0.959, 0.209, 0.029, "918880")
        box(0, 1.222, 0.056, 1.21, 0.101, 0.223, "c7beb0")


def bakery_face(side):
    # Front and return share the stone mirror arch, windows and cornice.
    k = -1 if not side else 1
    part("FineStone")
    for x, w in [(0.138, 0.275), (1.642, 0.317), (3.102, 0.254), (4.603, 0.315)]:
        u = k * x
        slab(u - w / 2, u + w / 2, low, 4.246, 0.093, 0.297, "98928e")
        for y, h, d, c in [
            (0.991, 0.61, 0.039, "827c78"),
            (1.284, 0.051, 0.041, "b2a79c"),
            (3.802, 0.097, 0.083, "aca59e"),
            (4.187, 0.269, 0.092, "a09b98"),
        ]:
            box(u, y, 0.097, w + 0.021, h, d, c)
        if x > 2:
            box(u, 3.943, 0.156, 0.137, 0.251, 0.063, "968d88")
            for h in (3.851, 4.035):
                oval(u, h, 0.197, 0.053, 0.066, 0.025, "c4bbb1", 7)
        for h in (1.782, 2.437, 3.116):
            box(u, h, 0.101, w, 0.008, 0.006, "8a857a")
    mirror_arch(k * 0.873, 1.241)
    for y, h, v, c in [
        (4.211, 0.163, 0.147, "a39c96"),
        (4.323, 0.097, 0.162, "938c87"),
        (4.517, 0.337, 0.131, "918b87"),
        (4.697, 0.057, 0.198, "aba39a"),
        (4.801, 0.172, 0.252, "9b9693"),
        (4.923, 0.087, 0.313, "98908b"),
    ]:
        box(k * 2.347, y, v - 0.187, 4.923, h, 0.374, c)
    for x in (2.389, 3.811):
        stained(k * x)
    part("Sign")
    box(k * 0.593, 4.522, 0.154, 0.987, 0.177, 0.022, "2a5988")
    sign("Tervuursestraat" if side else "Sint-Hubertusstraat", k * 0.593, 4.529, 0.176, 0.864, 0.079, white)
    if side:
        # The full name faces Tervuursestraat. A smaller two-sided
        # emblem at the corner is visible from Sint-Hubertusstraat.
        brand(1.626, 4.346, 0.27, 0.217)
        # Raised lettering on metal pegs. Only the boundary edges of
        # the letter faces need side walls.
        first = len(mesh.faces)
        sign("au flan breton", 3.314, 4.332, 0.251, 2.487, 0.258, white)
        edges = set()
        for tri in mesh.faces[first:]:
            for u, v in pairwise([*tri, tri[0]]):
                key = tuple(sorted((u, v)))
                if key in edges:
                    edges.remove(key)
                else:
                    edges.add(key)
        for u, v in sorted(edges):
            left, _, y = mesh.vertices[u]
            right, _, t = mesh.vertices[v]
            face([(left, y, 0.251), (right, t, 0.251), (right, t, 0.189), (left, y, 0.189)], "c7c1af")
        rod((1.933, 4.318, 0.181), (4.551, 4.318, 0.181), 0.017, lead)
        rod((1.979, 4.411, 0.18), (4.552, 4.411, 0.18), 0.013, lead)
        for u in (1.602, 2.471, 3.667, 4.265):
            rod((u, 4.325, 0.111), (u, 4.325, 0.259), 0.023, lead)
        with plane(-0.046, 0.381, pi / 2):
            box(0, 4.051, 0, 0.444, 0.641, 0.106, "ead4ac")
            for i in (-1, 1):
                with plane(0, i * 0.056, 0 if i == 1 else pi):
                    box(0, 4.051, 0, 0.398, 0.596, 0.013, white)
                    brand(0, 4.089, 0.013, 0.149)
                    sign("au flan breton", 0, 3.839, 0.01, 0.309, 0.051, wood)
            for y in (3.88, 4.178):
                box(0.244, y, 0, 0.343, 0.023, 0.067, lead)


def corner():
    part("Doors")
    # The corner pier remains freestanding in front of the diagonal
    # door. Both stone thresholds meet the riser inside the arcade.
    slab(-1.631, 0.058, low, 0.763, 0.026, 1.722, "a09991")
    slab(-1.65, 0.045, 4.146, 4.871, 0.041, 1.723, "89817e")
    with plane(-0.795, -0.795, pi / 4):
        frame(0, 2.102, 0.741, 4.127, -0.037, white, 0.092)
        for u, w in [(-0.814, 0.433), (0.814, 0.433), (0, 1.175)]:
            frame(u, w, 0.753, 3.404, 0.008, chalk, 0.065)
            slab(u - w / 2, u + w / 2, 0.747, 1.313, 0.058, 0.131, white)
            screen(u, w - 0.042, 1.287, 4.091, -0.084)
        part("Doors")
        box(0, 2.309, 0.047, 2.042, 0.059, 0.069, white)
        box(0, 3.428, 0.045, 2.049, 0.093, 0.119, white)
        box(0, 3.793, 0.006, 0.062, 0.61, 0.086, chalk)
        box(0, 1.018, 0.07, 1.066, 0.477, 0.076, "d7d1ca")
        rod((0.49, 1.489, 0.106), (0.49, 2.101, 0.106), 0.017, iron)
        for y in (1.535, 2.06):
            rod((0.49, y, 0.013), (0.49, y, 0.106), 0.014, iron)
        box(0.339, 1.969, 0.043, 0.194, 0.298, 0.012, chalk)
        sign("Welkom", 0.339, 1.986, 0.054, 0.143, 0.044, iron)
        slab(-1.027, 1.027, 0.728, 0.801, 0.165, 0.298, "615e60")


def stock():
    part("Bakery")
    slab(-10.162, -0.127, 0.534, 0.752, -0.145, 3.911, "bbac9a")
    slab(-10.162, -0.128, 0.534, 0.938, -4.054, 5.827, "b6a48b")
    slab(-2.187, -0.128, 0.534, 0.857, -2.511, 1.573, "b6a48b")
    # Keep the rise in the floor behind the service counter.
    box(-1.519, 1.276, -4.998, 2.673, 0.741, 0.829, "b99c7b")
    box(-1.519, 1.655, -4.998, 2.712, 0.082, 0.903, "ddd1b8")
    for i in range(6):
        x = -0.631 - 0.324 * i
        turned(x, 1.696, -4.977, [(0, 0.103), (0.237, 0.098), (0.263, 0.074)], "996043", 8)
        turned(x, 1.944, -4.977, [(0, 0.091), (0.052, 0.09)], gold, 8)
    slab(-10.153, -0.162, 4.236, 4.451, -0.165, 9.796, "dfceac")
    slab(-9.831, -9.613, low, 4.258, -0.121, 9.797, "c9b99a")
    # Bread racks and a glazed corner cabinet with three trays.
    with plane(-5.189, -3.646, 0.532):
        for x in (-1, 1):
            box(x * 1.63, 1.981, 0, 0.123, 2.494, 0.312, wood)
        box(0, 2.012, -0.232, 3.318, 2.584, 0.136, "664c3d")
        for k in range(5):
            y = 1.131 + 0.413 * k
            box(0, y, -0.021, 3.324, 0.063, 0.512, "ab8663")
            for j in range(9):
                x = (j - 4) * 0.343
                oval(
                    x,
                    y + 0.168,
                    0.053,
                    0.155,
                    0.132,
                    0.231,
                    rng.choice(["ae5e2c", "c88a4e", "daaa64", "b17543"]),
                    7,
                )
                for h in (-1, 0, 1):
                    box(x + h * 0.056, y + 0.209, 0.271, 0.014, 0.091, 0.014, "f1c48b", 0.451)
    with plane(-2.861, -3.376, -pi / 4):
        box(0, 1.145, 0, 3.17, 0.746, 0.839, "cbb391")
        for k in range(3):
            y = 1.516 + 0.212 * k
            box(0, y, 0, 3.272, 0.033, 0.779, "968778")
            for j in range(10):
                x = (j - 4.5) * 0.291
                turned(x, y + 0.018, 0.161, [(0, 0.098), (0.067, 0.119), (0.091, 0.09)], "cf8a54", 8)
                turned(x, y + 0.097, 0.161, [(0, 0.095), (0.014, 0.089)], chalk, 8)
                oval(x, y + 0.135, 0.161, 0.034, 0.038, 0.033, berry, 6)
        for u in (-1.588, 0, 1.588):
            box(u, 1.812, 0.377, 0.034, 0.579, 0.033, zinc)
        screen(0, 3.206, 1.508, 2.133, 0.363)
    for u, d in [(-2.236, -2.496), (-3.934, -1.936), (-1.987, -4.65), (-5.611, -2.124)]:
        part("Bakery")
        rod((u, 3.001, d), (u, 4.344, d), 0.014, iron)
        turned(u, 2.958, d, [(0, 0.189), (0.217, 0.068)], "7b553c")
        part("Led")
        oval(u, 2.929, d, 0.107, 0.081, 0.101, "f9d99d", 8)


def wings(side):
    k = 1 if side else -1
    w = 10.14 if side else 10.376
    a, b = sorted((k * w, k * 4.706))
    part("Upper")
    if side:
        holes = [(6.323, 1.146, 1.539, 4.024), (8.661, 1.051, 1.539, 4.024)]
    else:
        holes = [(-9.432, 0.944, 0.601, 3.964), (-6.762, 1.269, 1.477, 4.061)]
    wall(a, b, low, 4.889, holes, white)
    for x, r, y, t in holes:
        if y < 1:
            house(x, r, y, t - y, wood)
            box(x, 2.068, -0.014, 0.627, 2.086, 0.072, "49322c")
            frame(x, 0.602, 1.104, 3.141, 0.053, "796047", 0.031)
            box(x, 1.628, 0.076, 0.368, 0.087, 0.034, "af906c")
            for i in (0, 1):
                slab(x - 0.53, x + 0.53, low, 0.528 + i * 0.091, 0.326 - 0.138 * i, 0.426, stone)
        else:
            window(x, r, y, t - y, white, 2, 3)
    part("Frames")
    for u, v in [(a, holes[0][0] - holes[0][1] / 2), (holes[0][0] + holes[0][1] / 2, b)]:
        slab(u, v, low, 1.017, 0.014, 0.083, "a9a5a2")
    a, b = sorted((0, k * w))
    for i in range(2):
        openings = []
        y = 5.341 + i * 3.072
        h = 2.094 - 0.223 * i
        for j in range(4):
            x = k * (1.402 + j * 2.453)
            blank = side and i and j % 2
            openings.append((x, 1.165, y, y + h))
            if blank:
                part("Upper")
                slab(x - 0.598, x + 0.598, y, y + h, -0.074, 0.146, "dedcd6")
            else:
                window(x, 1.166, y, h, white, 2, 2, 0.294 if i else 0)
        part("Upper")
        wall(a, b, 4.868 + i * 3.072, 7.952 + i * 3.072, sorted(openings), white)
        for j in range(5):
            x = k * (0.267 + j * 2.416)
            box(x, y + h + 0.072, 0.028, 0.029, 0.584, 0.046, lead)
            for t in (0, 0.138):
                box(x, y + h - 0.122 + t, 0.028, 0.073, 0.035, 0.063, lead)
    cornice(a, b, 10.994, white)
    with plane(k * 4.784, -0.814):
        window(0, 1.129, 11.548, 1.094, white)
        part("Upper")
        wall(-0.733, 0.733, 11.173, 12.827, [(0, 1.129, 11.548, 12.642)], white)
        for x in (-0.68, 0.68):
            box(x, 11.961, -1.359, 0.153, 1.719, 2.696, "695d58")
        box(0, 12.849, -1.131, 1.636, 0.119, 2.946, lead)


def pastry():
    with plane(29.27, -0.564, 0.0372):
        for side in [False, True]:
            with plane(0, 0, pi / 2 if side else 0):
                bakery_face(side)
                wings(side)
        corner()
        stock()
        part("Roof")
        a, b = -10.371, -10.141
        slab(a, 0, low, 10.992, b + 0.113, 0.157, "b1a89c")
        slab(a, a + 0.074, low, 10.992, -0.164, -b, "bdb5ab")
        # A low hipped tile roof, with a dormer on each street.
        corners = [(a, 0), (0, 0), (0, b), (a, b), (a, 0)]
        for p, q in pairwise(corners):

            def ring(t):
                return [
                    (x * (1 - t) + a * 0.49 * t, 11.01 + t * 3.552, z * (1 - t) + b * 0.51 * t) for x, z in (p, q)
                ]

            for j in range(18):
                p0, p1 = ring(j / 18)
                q0, q1 = ring((j + 1) / 18)
                face([p0, p1, q1, q0] if j < 17 else [p0, p1, q1], rng.choice(["655554", "78584b", "73584b"]))
                rod(p0, p1, 0.022, "544142", 6)
        box(-6.313, 13.243, -3.832, 0.429, 2.391, 0.561, "786358")


def jacob_pump():
    # A stone shaft above the brick base. Leave daylight between the
    # wrought iron bars of the niche and around the suspended lantern.
    x, d = 18.899, 1.916
    with plane(x, d):
        part("Pump")
        h = level(x, d)
        for j in range(10):
            for i in range(3):
                box(
                    (i - 1) * 0.177,
                    h + 0.057 + j * 0.075,
                    0,
                    0.172,
                    0.072,
                    0.493,
                    rng.choice(["785146", "754e43", "654235", "956452"]),
                )
        for y, w, t, c in [
            (0, 0.647, 0.109, stone),
            (0.741, 0.584, 0.187, "938a7e"),
            (0.877, 0.486, 1.424, "a09992"),
            (2.121, 0.577, 0.074, lead),
            (2.192, 0.643, 0.137, "948e85"),
        ]:
            box(0, h + y + t / 2, 0, w, t, w, c)
        rod((0, h + 1.062, 0.193), (0, h + 1.062, 0.382), 0.056, iron)
        rod((0, h + 1.077, 0.371), (0, h + 0.969, 0.371), 0.052, iron)
        box(0, h + 2.724, -0.056, 0.572, 0.884, 0.442, "948e82")
        box(0, h + 2.731, 0.145, 0.418, 0.721, 0.107, "39312e")
        rod((0, h + 3.156, -0.279), (0, h + 3.156, 0.267), 0.298, "8e857d", 20)
        rod((0, h + 3.153, 0.184), (0, h + 3.153, 0.276), 0.216, "4b4140", 18)
        for j in range(-2, 3):
            box(0.079 * j, h + 2.856, 0.294, 0.014, 0.904, 0.019, iron)
        for y in (2.483, 2.77, 3.129):
            box(0, h + y, 0.294, 0.443, 0.022, 0.031, iron)
        line([(0, h + 3.153, 0.173), (0, h + 3.197, 0.456), (0, h + 3.073, 0.462)], 0.017, iron)
        box(0, h + 2.864, 0.457, 0.159, 0.326, 0.177, "c8bc92")
        for y in (2.673, 3.041):
            box(0, h + y, 0.457, 0.239, 0.062, 0.243, iron)
        for k in (-1, 1):
            box(k * 0.091, h + 2.864, 0.557, 0.019, 0.358, 0.022, iron)
            u = k * 0.532
            line(
                [
                    (k * 0.174, h + 2.018, 0),
                    (k * 0.393, h + 1.929, 0),
                    (u, h + 1.787, 0),
                    (u, h + 0.834, 0),
                    (k * 0.282, h + 0.913, 0.03),
                ],
                0.029,
                iron,
            )
            line(
                [(k * 0.274, h + 1.991, 0.084), (u, h + 1.676, 0.084), (k * 0.559, h + 0.842, 0.084)], 0.019, iron
            )
            oval(u, h + 0.816, 0, 0.069, 0.061, 0.071, iron, 7)


def menu(x, d, angle, light):
    with plane(x, d, angle):
        y = level(x, d)
        part("Menu")
        frame(0, 0.61, y + 0.178, y + 1.213, 0, iron, 0.033)
        box(0, y + 0.706, -0.014, 0.562, 0.991, 0.046, "d7c6ad" if light else "352d2b")
        for u in (-0.194, 0.194):
            rod((u, y + 0.247, -0.012), (u, y + 0.046, -0.012), 0.019, lead)
        box(0, y + 0.063, 0, 0.682, 0.073, 0.399, iron)
        brand(0, y + 1.059, 0.024, 0.087)
        ink = wood if light else warm
        sign("au flan breton", 0, y + 0.866, 0.027, 0.461, 0.063, ink)
        for k, item in enumerate(["Brood", "Koffie", "Gebak"]):
            sign(item, 0, y + 0.684 - 0.139 * k, 0.026, 0.228, 0.064, ink)


def crossing(x, d, angle):
    y = level(x, d)
    with plane(x, d, angle):
        part("Signal")
        for j in range(7):
            turned(0, y + 0.352 * j, 0, [(0, 0.069), (0.352, 0.069)], white if j % 2 else "b53534")
        turned(0, y, 0, [(0, 0.116), (0.369, 0.098)], "b02e31")
        for a in [0, pi / 2]:
            with plane(0, 0, a):
                box(0, y + 2.366, 0, 0.218, 0.549, 0.103, "2c2d30")
                for k in (-1, 1):
                    h = y + 2.366 + k * 0.124
                    rod((0, h, 0.046), (0, h, 0.073), 0.091, "4c5150")
                    box(0, h + 0.113, 0.076, 0.212, 0.031, 0.146, "333339")
                    if k == 1:
                        c = "ca6545"
                        rod((0, h + 0.033, 0.074), (0, h + 0.033, 0.081), 0.017, c, 8)
                        for i in (-1, 1):
                            line(
                                [
                                    (i * 0.024, h - 0.058, 0.079),
                                    (0, h - 0.006, 0.079),
                                    (0, h + 0.014, 0.079),
                                    (i * 0.041, h - 0.015, 0.079),
                                ],
                                0.009,
                                c,
                            )
        box(0, y + 1.193, 0.065, 0.114, 0.179, 0.062, "d2b06a")


paving()
east_join()
demo()
neighbours()
export("DemoSpel")
nine()
pastry()
jacob_pump()
menu(25.361, -0.071, 0.041, False)
menu(29.964, -3.39, 1.542, True)
crossing(26.99, 1.8, 0)
crossing(31.97, -6.09, pi / 2)
export("AuFlan", (-25.022396, -0.514498, 0.026064), -0.0013)
