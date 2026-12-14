"""Vismarkt shop elevations, terrace and working bakery bicycle.
Run in Blender with --factory-startup. Axes in local metres, +Z faces the street.
The origins of the wheels, pedals and handlebar agree with cycling.ts.
"""

import sys
from contextlib import contextmanager
from pathlib import Path
from math import cos, sin, pi, tau, atan2, hypot
from random import Random
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, oval, turned, save, vertices, faces, colours, smooth

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(1535)
cream = "f1e7d4"
stone = "bfaf94"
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


def move(start, x, y, z, a=0):
    c, s = cos(a), sin(a)
    for k in range(start, len(vertices)):
        u, v, w = vertices[k]
        vertices[k] = (x + c * u - s * v, -z + s * u + c * v, y + w)


# Embossed lettering with Blender's built-in font. Cache each word in its
# own unit rectangle so the capitals sit on the appropriate fascia.
words = {}


def sign(word, x, y, z, width, height, col=cream, a=0):
    if word not in words:
        curve = bpy.data.curves.new("Letters", "FONT")
        curve.body = word
        curve.resolution_u = 3
        curve.space_character = 1.09
        obj = bpy.data.objects.new("Typeset", curve)
        bpy.context.collection.objects.link(obj)
        bpy.context.view_layer.update()
        mesh = obj.to_mesh()
        xs = [v.co.x for v in mesh.vertices]
        ys = [v.co.y for v in mesh.vertices]
        mx, my = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        words[word] = (
            [((u - mx) / (max(xs) - min(xs)), (v - my) / (max(ys) - min(ys))) for u, v in zip(xs, ys)],
            [tuple(p.vertices) for p in mesh.polygons],
        )
        obj.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.curves.remove(curve)
    coords, polys = words[word]
    add([(x + width * u * cos(a), y + height * v, z - width * u * sin(a)) for u, v in coords], polys, col)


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


def bakery():
    for k in [-1, 0, 1]:
        x = k * 1.81
        for y in [4.6, 7.27]:
            sash(x, y, 1.136, 1.634, dark)
            for s in [-1, 1]:
                box(x + s * 0.772, y, 0.186, 0.154, 1.82, 0.156, stone)
        pane(x, 1.49, 3.012, dark, k == 1)
        for side in [-1, 1]:
            rod((x + side * 0.863, 0, 0.32), (x + side * 0.863, 5.478, 0.32), 0.072, stone)
            for y in [0.36, 3.19, 5.47]:
                box(x + side * 0.863, y, 0.319, 0.195, 0.16, 0.265, cream)
        arch(x, 5.522, 0.426, 0.828, 0.624, 0.126, cream)
        # Scalloped rust-coloured canopies
        for i in range(13):
            xx = x + (i - 6) * 0.116
            rod((xx, 3.217, 0.46), (xx, 2.822, 1.045), 0.069, copper, 7)
            box(xx, 2.74, 1.048, 0.118, 0.15, 0.058, copper)
            oval(xx, 2.672, 1.05, 0.062, 0.075, 0.034, copper, 6)
    for y in [0.28, 3.48, 5.57, 6.237, 8.52]:
        box(0, y, 0.19, 5.54, 0.133, 0.206, stone)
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
    box(0, 3.159, 1.07, 6.02, 0.172, 1.695, dark)
    box(0, 3.021, 1.862, 6.054, 0.329, 0.127, dark)
    sign("MIRTE", 0, 3.028, 1.935, 1.242, 0.19)
    ivy(0, 3.61, 1.479, 2.76, 69)
    for a in [-1, 1]:
        sign("MIRTE", -2.717 + a * 0.04, 3.963, 1.113, 0.787, 0.17, cream, a * pi / 2)
    box(-2.718, 3.957, 1.104, 0.06, 0.566, 1.272, dark)


def optimist():
    for i in range(6):
        x = (i - 2.5) * 2.12
        pane(x, 1.584, 3.046, iron, i == 0 or i == 5)
        for y in [1.579, 2.271]:
            box(x, y, 0.461, 1.465, 0.056, 0.114, iron)
        box(x, 1.42, 0.482, 0.065, 2.082, 0.041, iron)
        for k in range(2):
            box(x + (0.3 if k else -0.3), 1.44, 0.408, 0.532, 1.874, 0.036, ["604532", "85623d", "80543a"][i % 3])
    box(0, 3.513, 0.384, 8.46, 0.966, 0.225, "382f24")
    with finish("Licht"):
        sign("OPTIMIST", 0, 3.55, 0.515, 7.762, 0.616, "fff5cd")
    for y in [3.062, 4.117, 7.49, 10.36]:
        box(0, y, 0.227, 12.85, 0.137, 0.343, stone)
    for i in range(6):
        x = (i - 2.5) * 2.12
        for j, y in enumerate([5.765, 8.898, 11.669]):
            sash(x, y, 1.28, 2.677 - j * 0.564, cream)
            if j == 0:
                rod((x - 0.735, 5.016, 0.512), (x + 0.735, 5.016, 0.512), 0.02, iron)
                for k in range(12):
                    rod((x - 0.72 + k * 0.13, 4.347, 0.511), (x - 0.72 + k * 0.13, 5.02, 0.511), 0.012, iron, 4)
    for k in range(13):
        ivy(-4.53 - k * 0.071, 4.13 - k * 0.096, 0.632, 0.68, 4)
    pot(-5.43, 0.04, 1.114, 0.389, 1.571)
    for s in [-1, 1]:
        for y in [3.77, 4.57]:
            rod((5.842, y, 0.234), (5.842, y, 1.482), 0.03, iron)
        rod((5.851, 4.16, 1.113), (5.851 + s * 0.053, 4.16, 1.113), 0.444, "8d3824", 26)
        sign("STELLA", 5.851 + s * 0.063, 4.18, 1.113, 0.784, 0.168, cream, s * pi / 2)


def tiffany():
    for j in [-1, 0, 1]:
        x = j * 1.688
        pane(x, 1.66, 2.669, "777c7d", j != 0)
        arch(x, 2.052, 0.647, 0.759, 0.446, 0.09, "777c7d")
        for a in [-1, 1]:
            turned(
                x + a * 0.762,
                0.04,
                0.631,
                [(0, 0.119), (0.375, 0.108), (0.428, 0.083), (2.445, 0.083), (2.571, 0.135)],
                "8a8882",
                9,
            )
    box(0, 3.151, 0.372, 5.61, 0.884, 0.451, "d9d4c6")
    sign("TIFFANY", 0, 3.14, 0.616, 3.12, 0.419, "9f3957")
    sign("T I F F A N Y", 0, 2.697, 0.635, 2.13, 0.14, "8b3351")
    for a in [-1, 1]:
        rod((a * 2.65, 3, 0.32), (a * 2.65, 3, 1.18), 0.023, iron)
        pot(a * 2.65, 2.264, 1.12, 0.24, 0.31, True)
    box(0, 0.558, 0.53, 1.276, 0.091, 0.231, stone)
    for k in [-1, 0, 1]:
        x = k * 0.404
        col = ["b98658", "f0e2b9", "bc4246"][k + 1]
        turned(x, 0.687, 0.521, [(0, 0.172), (0.481, 0.084), (0.756, 0.148), (0.818, 0.058)], col, 8)
        oval(x, 1.578, 0.526, 0.082, 0.122, 0.081, stone, 6)


def shop(name, w, c):
    for j in [-1, 0, 1]:
        x = j * w * 0.296
        pane(x, w * 0.294, 2.958, c, j == 0)
        if j == 0:
            continue
        for y in [0.91, 1.454]:
            box(x, y, 0.442, w * 0.259, 0.05, 0.269, oak)
            for i in [-1, 0, 1]:
                xx = x + i * w * 0.083
                if name == "SOFIE":
                    oval(xx, y + 0.125, 0.508, 0.113, 0.163, 0.083, cream, 6)
                    for k in range(10):
                        a = k * pi / 9
                        oval(xx + 0.086 * cos(a), y + 0.208 - 0.122 * sin(a), 0.592, 0.015, 0.013, 0.012, brass, 4)
                else:
                    box(xx, y + 0.139, 0.51, 0.245, 0.256, 0.113, rng.choice([cream, blue, copper, stone]))
    box(0, 3.196, 0.361, w * 0.924, 0.551, 0.465, c)
    sign(name, 0, 3.204, 0.601, w * 0.582, 0.28)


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
    for (x, y), (a, b) in zip(elevations, elevations[1:]):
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
    with finish("Steen" if col in [cream, "d8d1c4", "d1b294"] else "Baksteen"):
        box(0, height * 0.5 - 0.243, 0.047, w + 0.018, height + 0.48, 0.267, col)
    with finish("Gevel"):
        box(0, 0.131, 0.17, w, 0.933, 0.205, "999383")
        for k in range(3):
            box(0, height - 0.41 + k * 0.141, 0.23, w, 0.131, 0.193 + k * 0.135, [stone, cream, iron][k])
        for side in [-1, 1]:
            rod((side * (w * 0.5 - 0.067), 0.05, 0.318), (side * (w * 0.5 - 0.067), height, 0.318), 0.054, metal)
        if style not in (bakery, optimist):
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
front(-2.72, 0.4, 2.77, -0.38, 9.214, "b44d34", 3, bakery)
front(2.77, -0.38, 8.53, -0.91, 15.63, "d8d1c4", 3, tiffany, frame="62615d")
front(-20.28, 0.79, -12.31, 0.68, 14.113, cream, 3, frame="75827e")
front(-26.43, 0.82, -20.28, 0.79, 14.42, "905039", 3)
front(-30.73, 0.9, -26.43, 0.82, 10.48, "9d6346", 2, lambda: shop("SOFIE", 4.29, "46463b"))
front(-43.61, 1.05, -30.73, 0.9, 14.18, "994b32", 6, optimist)
front(-48.56, 1.13, -43.61, 1.05, 10.54, cream, 2, frame=blue)
front(-52.81, 1.16, -48.56, 1.13, 10.59, "ab573c", 2)
front(-59.24, 2.45, -52.81, 1.16, 11.38, "d1b294", 3, lambda: shop("QUEENS", 6.27, "38463e"))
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
    # Ivy-clad back of the restaurant.
    ivy(-42.45, 24.016, 1.787, 0.534, 15)
# The school at the short end and the long, low wing along the western kerb.
front(-82.68, 30.18, -73.08, 9.05, 9.302, "b57856", 8, base=19.959, frame="524837")
front(-15.78, 38.49, -38.75, 38.23, 13.438, "9e6146", 9, base=20.134)
front(-38.75, 38.23, -71.91, 37.89, 15.94, "a16951", 12, base=19.952)
with finish("Gevel"):
    for j in range(22):
        u = -70.924 + 2.598 * j
        d = 37.91 + 0.0107 * (u + 71)
        box(u, 23.58, d - 0.46, 0.247, 7.73, 0.679, stone)
    box(-43.847, 27.383, 37.755, 55.551, 0.342, 1.112, "ac9d89")
    for j in range(7):
        x = -51.32 + j * 2.23
        box(x, 22.26, 37.15, 2.22, 5.16, 0.33, "dfd4ba")
        box(x, 22.88, 36.963, 1.439, 3.902, 0.064, "494743")
    box(-44.58, 25.126, 37.06, 17.92, 0.571, 1.471, stone)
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
