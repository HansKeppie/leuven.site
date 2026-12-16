"""Craenendonck 3–7, Leuven.

blender -b --factory-startup --python cities/leuven/bake/craenendonck.py
"""

import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, vertices

rng = Random(229)
left, join, bend, right = -13.159, -3.353, 3.338, 7.927
arches = (-11.472, -8.231, -4.975)
sashes = (-2.283, -0.044, 2.117)
night = -5.605
ink, black, iron, zinc, silver = "13131c", "27232b", "36363c", "777575", "b1b2b4"
ivory, paper, linen, white = "fff2d6", "fffdf3", "e5e0d1", "edf0f0"
stone, slate, base = "98938c", "5a5860", "c5bfb3"
brick, clay, copper = "a46954", "ae6b48", "b47651"
blue, grey, wine, red = "87929a", "50515a", "792f25", "be392e"
wood = "774736"
amber, yellow, teal, green = "d99e46", "f4c341", "35a9aa", "568343"


def finish(part, shift=True):
    # The 3–3A wall recedes by 16 cm towards Vismarkt. Work in the frame
    # of number 5 throughout and apply the shift before baking.
    if shift:
        for i, (x, t, y) in enumerate(vertices):
            vertices[i] = (x, t - min(0, x - join) * 0.0162, y)
    save("Craenendonck_" + part)


def face(a, b, low, high, front, col, t=0.15):
    box((a + b) / 2, (low + high) / 2, front - t / 2, b - a, high - low, t, col)


def frame(x, y, d, w, h, b, t, col):
    for s in (-1, 1):
        box(x + s * (w - b) / 2, y, d, b, h, t, col)
        box(x, y + s * (h - b) / 2, d, w - 2 * b, b, t, col)


def line(path, d, r, c):
    for (x, y), (u, v) in pairwise(path):
        rod((x, y, d), (u, v, d), r, c, 5)


def arch(x, y, d, w, h, b, col, n=14):
    # Elliptical voussoirs built out from the backing wall.
    for i in range(n):
        p = []
        for k in (i + 0.012, i + 0.988):
            for r, t in ((0, d), (b, d), (b, d - 0.152), (0, d - 0.152)):
                p.append(
                    (x + (w + r) * cos(k * pi / n), y + (h + r) * sin(k * pi / n), t)
                )
        add(
            p,
            [
                (0, 1, 5, 4),
                (1, 2, 6, 5),
                (2, 3, 7, 6),
                (3, 0, 4, 7),
                (0, 3, 2, 1),
                (4, 5, 6, 7),
            ],
            col,
        )


def fan(x, y, d, w, h, col):
    pts = [(x + w * cos(i * pi / 16), y + h * sin(i * pi / 16), d) for i in range(17)]
    add(pts, [list(range(17))], col)


def walls():
    # Three broad stone arches and six small fanlights on the brick house.
    face(left, join, 3.529, 11.413, -0.062, brick, 0.249)
    face(join, bend, 3.266, 10.884, -0.068, clay, 0.245)
    for x in (-3.265, -1.082, 0.989, 3.147):
        box(x, 1.738, -0.113, 0.354, 3.478, 0.273, clay)
    finish("Arcade")
    for x in arches:
        for y in (5.938, 7.027, 8.957, 10.072):
            box(x, y, -0.021, 3.252, 0.111, 0.117, linen)
        for s in (-1, 1):
            box(x + s * 1.264, 1.616, -0.085, 0.181, 3.484, 0.256, base)
        for u in (-1.545, 1.545):
            box(x + u, 2.076, -0.104, 0.391, 4.745, 0.314, base)
        box(x, 1.554, -0.108, 0.239, 3.612, 0.321, base)
        for s in (-1, 1):
            box(x + s * 1.523, 3.474, 0.062, 0.395, 0.15, 0.13, stone)
            for i in range(8):
                box(
                    x + s * 1.505,
                    0.24 + i * 0.393,
                    0.048,
                    0.29,
                    0.386,
                    0.033,
                    "cdc3ad" if i % 2 else base,
                )
        if x == arches[1]:
            box(x, 0.238, -0.111, 2.967, 1.133, 0.347, base)
            box(x, 0.827, 0.012, 2.936, 0.104, 0.176, stone)
        # Fill the spandrel behind each pair of curved lights.
        for s in (-1, 1):
            u = x + s * 0.63
            face(u - 0.578, u + 0.578, 2.951, 3.496, -0.048, base)
            arch(u, 2.972, 0.061, 0.551, 0.339, 0.122, linen, 9)
        fan(x, 3.232, -0.042, 1.457, 0.81, base)
        arch(x, 3.202, 0.059, 1.378, 0.731, 0.187, "c7bca9", 17)
        arch(x, 3.185, 0.095, 1.386, 0.767, 0.046, stone, 17)
    for x in (-3.265, -1.082, 0.989, 3.147):
        box(x, 0.103, -0.113, 0.393, 0.842, 0.35, stone)
        for y in (1.84, 3.135):
            box(x, y, -0.051, 0.358, 0.167, 0.195, linen)
    face(bend, right, 3.218, 10.886, -0.029, linen, 0.277)
    for a, b, h in [
        (bend, 3.945, 3.23),
        (5.63, 6.163, 3.23),
        (7.648, right, 3.23),
        (3.945, 5.63, 0.982),
    ]:
        face(a, b, -0.341, h, 0.075, linen, 0.284)
        face(a, b, -0.339, min(0.979, h), 0.096, stone, 0.301)
    face(3.869, 5.726, 0.931, 1.04, 0.157, base)
    for y, h in [(4.611, 0.119), (6.293, 0.144), (7.421, 0.089), (9.179, 0.122)]:
        face(join, bend, y - h / 2, y + h / 2, 0.006, linen, 0.125)
    finish("FineStone")


def upstairs():
    for x in arches:
        for y, h in ((6.263, 2.183), (9.467, 1.951)):
            for s in (-1, 1):
                u = x + s * 0.578
                box(u, y, 0.006, 1.236, h + 0.278, 0.137, base)
                for k in (-2, -1, 0, 1, 2):
                    box(
                        u + s * 0.619,
                        y + k * h * 0.226,
                        0.012,
                        0.233,
                        0.169,
                        0.071,
                        linen,
                    )
                arch(u, y + h / 2 + 0.033, 0.063, 0.583, 0.123, 0.082, linen, 9)
                frame(u, y, 0.05, 1.121, h, 0.078, 0.099, "3b3738")
                box(u, y + 0.257 * h, 0.073, 1.058, 0.064, 0.067, grey)
    for y, h, d, w in [
        (4.593, 0.129, 0.143, base),
        (4.704, 0.134, 0.204, linen),
        (7.689, 0.147, 0.116, base),
        (7.811, 0.098, 0.199, linen),
        (10.872, 0.192, 0.147, base),
        (11.092, 0.293, 0.276, linen),
        (11.295, 0.154, 0.344, base),
    ]:
        face(left, join, y - h / 2, y + h / 2, d, w, d + 0.124)
    for x in (left + 0.113, -9.897, -6.59, join - 0.11):
        for s in (-1, 1):
            box(x, 5.142, 0.158, 0.039, 1.204, 0.044, iron, s * 0.41)
        box(x, 5.142, 0.192, 0.128, 0.102, 0.069, iron)
    for y, h in ((6.035, 1.961), (8.945, 1.508)):
        for x in sashes:
            arch(x, y + h / 2 - 0.304, 0.083, 0.614, 0.47, 0.21, copper, 19)
            box(x, y + h / 2 + 0.279, 0.079, 0.19, 0.238, 0.084, linen)
            frame(x, y - 0.182, -0.006, 1.212, h - 0.235, 0.081, 0.099, black)
            arch(x, y + h / 2 - 0.304, 0.024, 0.529, 0.412, 0.092, iron, 14)
            box(x, y - 0.15, 0.016, 0.072, h - 0.294, 0.091, iron)
            box(x, y - h / 2 - 0.064, 0.047, 1.523, 0.084, 0.173, stone)
        for x in (4.575, 6.642):
            frame(x, y, 0.031, 1.342, h + 0.076, 0.075, 0.126, iron)
            box(x, y, 0.059, 0.067, h, 0.061, iron)
            box(x, y - h / 2 - 0.078, 0.041, 1.512, 0.071, 0.193, grey)
    face(join, right, 10.382, 10.85, 0.092, linen)
    face(join, right, 10.812, 10.987, 0.396, iron, 0.525)
    for x in (left + 0.038, join - 0.054, bend - 0.022, right - 0.058):
        h = 10.927 if x >= join else 11.344
        rod((x, -0.263, 0.169), (x, h, 0.169), 0.039, grey)
        for y in (0.784, 2.264, 4.892, 7.716, 9.451):
            rod((x, y, 0.169), (x, y + 0.065, 0.169), 0.054, iron)
    finish("Sash")
    for x in arches:
        for s in (-1, 1):
            for y, h in ((6.263, 2.183), (9.467, 1.951)):
                box(x + s * 0.578, y, 0.078, 1.024, h - 0.13, 0.014, "60728a")
    for y, h in ((6.035, 1.961), (8.945, 1.508)):
        for x in sashes:
            box(x, y - 0.192, -0.002, 1.149, h - 0.321, 0.036, "63748d")
            fan(x, y + h / 2 - 0.302, 0.003, 0.588, 0.454, "5e7194")
        for x in (4.575, 6.642):
            box(x, y, 0.028, 1.268, h, 0.018, "748192")
    finish("Glass")


def roof():
    # A transverse clay ridge above three plots, with independent eaves.
    # Work in world-aligned local coordinates for the angled party walls.
    for a, b, y in ((left - 0.069, join, 11.312), (join, right + 0.084, 10.971)):
        peak = y + 3.455
        section = [(0.232, y), (-5.123, peak), (-11.421, y - 0.655)]
        for (z, v), (d, h) in pairwise(section):

            def point(x, t, k):
                return (x - 0.049 * t, k, t + 0.049 * (x + 2.616) if t < -9 else t)

            pts = [point(x, t, k) for t, k in ((z, v), (d, h)) for x in (a, b)]
            add(pts, [(0, 1, 3, 2)], "9c4a34")
            for i in (0, 1):
                u, w = pts[i], pts[i + 2]
                add(
                    [u, w, (w[0], -0.38, w[2]), (u[0], -0.38, u[2])],
                    [(0, 1, 2, 3)],
                    "916252",
                )
            if d < -9:
                a1, b1 = pts[2:]
                add(
                    [a1, b1, (b1[0], -0.355, b1[2]), (a1[0], -0.355, a1[2])],
                    [(0, 1, 2, 3)],
                    brick,
                )
        rod((a + 0.25, peak, -5.123), (b + 0.25, peak, -5.123), 0.115, "ab543a")
        rod((a, y, 0.261), (b, y, 0.261), 0.093, grey)
        for x in (
            [a + 1.11, a + 3.924, a + 6.812]
            if a < left
            else [a + 1.62, a + 4.784, a + 7.019]
        ):
            # Flashing and an inset skylight on the shadow pitch.
            for w, gap, col in ((0.882, 0.021, zinc), (0.663, 0.058, "465067")):
                pts = []
                for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    z = -2.461 + v * w * 0.572
                    pts.append(
                        (x + w * u * 0.5, y + (0.232 - z) * 3.455 / 5.355 + gap, z)
                    )
                add(pts, [(0, 1, 2, 3)], col)
    finish("Tile", False)


def night_shop():
    # The first pair are private doors. The shop spans the next two
    # pairs, with the entrance in the left half of the last arch.
    for i, x in enumerate(arches):
        for s in (-1, 1):
            u = x + s * 0.63
            fan(u, 2.964, 0.009, 0.545, 0.313, grey)
            frame(u, 2.412, -0.034, 1.127, 1.153, 0.063, 0.078, black)
            arch(u, 2.949, 0.024, 0.493, 0.287, 0.045, iron)
            box(u, 2.427, -0.041, 1.048, 1.061, 0.024, "54545a" if i != 1 else grey)
            if i == 1:
                for j in range(-2, 3):
                    box(u + j * 0.201, 2.413, -0.019, 0.009, 1.096, 0.018, stone)
                for y in (2.208, 2.669, 2.972):
                    box(u, y, -0.021, 1.076, 0.012, 0.019, stone)
            if i == 0:
                box(u, 0.888, -0.096, 1.092, 2.012, 0.086, grey)
                for v in (-0.249, 0.249):
                    box(u + v, 1.044, -0.029, 0.435, 1.351, 0.067, iron)
                    fan(u + v, 1.706, 0.004, 0.217, 0.132, iron)
                    box(u + v, 1.085, 0.009, 0.353, 1.247, 0.018, "666568")
                box(u, 0.199, -0.032, 1.08, 0.264, 0.039, iron)
                box(u - s * 0.395, 1.044, 0.009, 0.021, 0.216, 0.043, amber)
                continue
            lo = 0.805 if i == 1 else 0.126
            frame(u, (1.93 + lo) / 2, -0.073, 1.131, 1.93 - lo, 0.067, 0.092, iron)
            if i == 2 and s < 0:
                box(u, 0.039, -0.041, 1.193, 0.213, 0.404, slate)
                rod((u + 0.377, 0.875, 0.097), (u + 0.377, 1.184, 0.097), 0.016, zinc)
                for y in (0.882, 1.177):
                    rod((u + 0.377, y, 0.097), (u + 0.377, y, -0.081), 0.013, zinc)
            if i == 1 and s > 0:
                box(u, 1.493, -0.004, 0.507, 0.233, 0.025, black)
                sign("OPEN", u, 1.493, 0.012, 0.415, 0.14, "b0d1ee")
                continue
            for j in range(8):
                box(
                    u + (j - 3.5) * 0.122,
                    1.773,
                    -0.015,
                    0.121,
                    0.281,
                    0.012,
                    yellow if j % 2 else red,
                )
            if i == 2 and s < 0:
                sign("EURONIGHT", u, 1.438, 0.002, 0.952, 0.141, yellow)
                for h, v in ((0.847, 0.191), (0.693, -0.115), (0.496, 0.014)):
                    box(u + v, h, -0.016, 0.299, 0.148, 0.019, paper)
                    for k in (-1, 0, 1):
                        box(u + v, h + k * 0.033, -0.003, 0.216, 0.014, 0.006, slate)
            else:
                start = len(vertices)
                sign("VOEDING", 0, 0.117, 0, 0.933, 0.147, yellow)
                sign("DRANKEN", 0, -0.076, 0, 0.939, 0.157, yellow)
                for j in range(start, len(vertices)):
                    a, b, c = vertices[j]
                    vertices[j] = (u + a, b + 0.001, c + 1.316 + 0.207 * a)
    sign("3", arches[0], 1.61, 0.067, 0.073, 0.106, iron)
    for x in (-9.875, -6.596):
        box(x, 1.452, 0.092, 0.515, 0.89, 0.059, ivory)
        box(x, 1.407, 0.128, 0.449, 0.619, 0.019, "96b2c5")
        box(x, 1.828, 0.133, 0.431, 0.071, 0.019, amber)
        for k in range(3):
            box(x, 1.152 + k * 0.059, 0.139, 0.321, 0.022, 0.012, black)
    box(-9.861, 2.884, 0.091, 0.741, 0.235, 0.061, "344e74")
    sign("CRAENENDONCK", -9.861, 2.884, 0.131, 0.682, 0.075, paper)
    box(-3.566, 0.528, 0.142, 0.456, 1.149, 0.328, silver)
    frame(-3.573, 0.549, 0.315, 0.387, 0.942, 0.019, 0.016, zinc)
    box(-3.563, 0.714, 0.331, 0.197, 0.173, 0.027, ivory)
    box(-3.564, 0.773, 0.351, 0.119, 0.021, 0.013, black)
    finish("Jambs")

    box(-6.775, 4.236, 0.091, 6.108, 0.73, 0.265, iron)
    box(-6.775, 4.236, 0.231, 6.061, 0.671, 0.023, paper)
    for d, c in ((0.254, wine), (0.267, "b64b3f")):
        sign("EURONIGHT", -8.365, 4.218, d, 2.462, 0.292, c)
    sign("Algemene voeding", -5.966, 4.221, 0.253, 1.984, 0.246, green)
    for y, word, w in [
        (4.376, "DRANKEN", 0.852),
        (4.221, "&", 0.095),
        (4.063, "SNACKS", 0.749),
    ]:
        sign(word, -4.371, y, 0.256, w, 0.112, "25324a")
    # A thin, dark double-sided board facing the two approaches.
    box(-9.864, 4.217, 0.481, 0.106, 1.098, 0.784, base)
    for s in (-1, 1):
        start = len(vertices)
        box(0, 0, 0, 0.744, 1.065, 0.024, ink)
        for k, (word, c) in enumerate(
            [
                ("EURONIGHT", white),
                ("VOEDING", red),
                ("DRANKEN", yellow),
                ("SNACKS", green),
            ]
        ):
            sign(word, 0, 0.37 - 0.197 * k, 0.019, 0.606, 0.096, c)
        sign("3", 0, -0.388, 0.023, 0.097, 0.129, paper)
        move(start, -9.864 + 0.056 * s, 4.217, 0.487, s * pi / 2)
    finish("Night")

    # Short rows of bottles, cans and boxes under the lettering.
    face(-9.695, -3.501, -0.105, 3.588, -1.364, "382d26")
    for x in (-9.684, -6.613, -3.498):
        box(x, 1.639, -0.775, 0.139, 3.676, 1.458, iron)
    box(-6.583, 1.999, -0.829, 6.19, 0.172, 1.527, iron)
    box(-6.583, 0.059, -0.825, 6.19, 0.151, 1.539, slate)
    for i, u in enumerate((-8.861, -7.601, -4.345, night)):
        d = -0.513 if i < 3 else -1.211
        for y in (0.345, 0.685, 1.027, 1.385, 1.711):
            if i < 2 and y < 0.865:
                continue
            box(u, y, d, 1.111, 0.047, 0.257, zinc)
            for k in range(6):
                x = u + (k - 2.5) * 0.169
                c = rng.choice([amber, green, wine, blue, "324a63", "714523"])
                if k % 2:
                    box(x, y + 0.135, d, 0.142, 0.23, 0.157, c)
                    box(x, y + 0.151, d + 0.085, 0.111, 0.063, 0.012, linen)
                else:
                    rod((x, y + 0.027, d), (x, y + 0.247, d), 0.066, c, 7)
                    rod((x, y + 0.247, d), (x, y + 0.306, d), 0.029, iron, 6)
    finish("Stock")


def cart(x, d):
    # A stack of nesting wire trolleys, seen along the sloping entry.
    for s in (-1, 1):
        for v in (-0.29, 0.29):
            rod(
                (x + 0.232 * s, 0.192, d + v),
                (x + 0.276 * s, 0.192, d + v),
                0.063,
                black,
                10,
            )
            rod(
                (x + 0.254 * s, 0.193, d + v), (x + 0.254 * s, 0.31, d + v), 0.016, zinc
            )
        rod(
            (x + 0.254 * s, 0.302, d - 0.322),
            (x + 0.254 * s, 0.302, d + 0.332),
            0.021,
            silver,
        )
        rod(
            (x + 0.254 * s, 0.302, d + 0.191),
            (x + 0.254 * s, 1.013, d + 0.417),
            0.022,
            iron,
        )
        for h in (0.552, 0.726, 0.894):
            rod(
                (x + 0.255 * s, h, d + 0.37), (x + 0.233 * s, h, d - 0.362), 0.015, iron
            )
        for j in range(6):
            rod(
                (x + 0.237 * s, 0.552, d - 0.315 + j * 0.119),
                (x + 0.251 * s, 0.896, d - 0.298 + j * 0.129),
                0.01,
                iron,
                5,
            )
    for h in (0.552, 0.726, 0.894):
        rod((x - 0.247, h, d + 0.337), (x + 0.247, h, d + 0.337), 0.014, iron)
    for k in range(-2, 3):
        rod(
            (x + 0.108 * k, 0.552, d + 0.291),
            (x + 0.108 * k, 0.894, d + 0.372),
            0.011,
            zinc,
            5,
        )
    rod((x - 0.282, 1.014, d + 0.418), (x + 0.282, 1.014, d + 0.418), 0.026, black)


def label(x, y, d, w, h, word, c, angle=0, col=white):
    i = len(vertices)
    box(0, 0, 0, w - h * 0.302, h, 0.058, c)
    for s in (-1, 1):
        box((w / 2 - h * 0.091) * s, 0, 0, h * 0.182, h * 0.729, 0.057, c)
        for t in (-1, 1):
            rod(
                ((w / 2 - h * 0.15) * s, t * h * 0.353, -0.028),
                ((w / 2 - h * 0.15) * s, t * h * 0.353, 0.028),
                h * 0.146,
                c,
                10,
            )
    for j, text in enumerate(word.split("/")):
        offset = (0.117 - j * 0.225) if "/" in word else 0
        sign(
            text, 0, offset, 0.038, w * 0.764, 0.149 if "/" in word else h * 0.521, col
        )
    for j in range(i, len(vertices)):
        a, b, v = vertices[j]
        vertices[j] = (
            x + a * cos(angle) - v * sin(angle),
            b - d,
            y + v * cos(angle) + a * sin(angle),
        )


def farm_name(x, y, d):
    # Slab serifs, round terminals and two freestanding umlaut dots.
    start = len(vertices)

    def serif(u, v, w, h):
        box(u, v, 0, w, h, 0.115, paper)

    def dot(u, v, r):
        rod((u, v, -0.058), (u, v, 0.058), r, paper, 14)

    for u in (-1.162, -0.658, -0.105, 0.405, 0.971):
        serif(u, -0.28, 0.339, 0.099)
    for u in (-1.162, -0.095, 0.405):
        serif(u, -0.087, 0.14, 0.411)
        serif(u - 0.045, 0.114, 0.231, 0.091)
    serif(-1.162, 0.166, 0.14, 0.205)
    serif(-1.044, 0.303, 0.239, 0.102)
    dot(-1.159, 0.27, 0.078)
    dot(-0.949, 0.261, 0.084)
    for x1 in (-0.789, -0.584):
        dot(x1, 0.284, 0.077)
    serif(-0.542, -0.105, 0.144, 0.424)
    serif(-0.504, -0.27, 0.188, 0.096)
    for u, v in [(-0.718, -0.049), (-0.694, 0.108)]:
        serif(u, v, 0.333, 0.104)
    serif(-0.842, -0.171, 0.132, 0.216)
    dot(-0.839, -0.172, 0.067)
    dot(-0.826, 0.068, 0.071)
    dot(-0.559, 0.077, 0.081)
    for u in (0.075, 0.598, 0.877):
        serif(u, 0.087, 0.248, 0.117)
        dot(u + 0.083, 0.048, 0.083)
    for u in (0.692, 0.983):
        serif(u, -0.139, 0.143, 0.353)
    serif(0.691, -0.28, 0.235, 0.099)
    for k in range(start, len(vertices)):
        a, b, v = vertices[k]
        if a > -0.339:
            vertices[k] = (a - 0.061, b, v)
    move(start, x + 0.096, y, d)


def poster():
    box(-0.033, 1.828, -0.047, 1.794, 2.833, 0.16, "33313a")
    box(-0.033, 0.162, 0.013, 1.807, 0.535, 0.119, stone)
    sign("DE DAGELIJKSE", -0.003, 2.974, 0.043, 1.344, 0.166, ivory)
    sign("MARKT", 0.334, 2.704, 0.043, 0.762, 0.164, ivory)
    label(-0.469, 2.654, 0.067, 0.624, 0.475, "BIO", teal, 0.253)
    label(-0.047, 1.991, 0.064, 1.241, 0.647, "OPEN OP/ZONDAG", yellow, 0.022, black)
    # A chalk drawing of a cow pushing a trolley, inspired by the
    # reopening poster. Small loops form the wheels and the muzzle.
    line(
        [
            (-0.709, 0.799),
            (-0.596, 1.19),
            (-0.434, 1.245),
            (-0.174, 1.217),
            (-0.055, 1.371),
            (0.062, 1.252),
            (0.203, 1.192),
            (0.161, 1.084),
            (0.028, 1.088),
            (-0.017, 0.847),
            (-0.049, 0.577),
            (-0.137, 0.564),
            (-0.174, 0.899),
            (-0.452, 0.873),
            (-0.53, 0.575),
            (-0.615, 0.585),
            (-0.609, 1.122),
        ],
        0.054,
        0.012,
        white,
    )
    line(
        [(-0.03, 1.312), (-0.165, 1.411), (-0.164, 1.331), (-0.069, 1.331)],
        0.055,
        0.011,
        white,
    )
    line(
        [
            (-0.042, 1.072),
            (0.102, 0.94),
            (0.471, 0.717),
            (0.637, 0.704),
            (0.713, 0.979),
            (0.122, 1.001),
            (0.222, 0.709),
            (0.482, 0.715),
        ],
        0.05,
        0.012,
        white,
    )
    for x in (0.189, 0.294, 0.396, 0.528, 0.621):
        line([(x, 0.966), (x + 0.037, 0.704)], 0.055, 0.008, white)
    for x in (0.264, 0.593):
        rod((x, 0.609, 0.043), (x, 0.609, 0.062), 0.058, white, 10)
        rod((x, 0.609, 0.063), (x, 0.609, 0.07), 0.033, iron, 10)
    for x, y in [(-0.384, 1.099), (-0.297, 1.147), (-0.517, 1.016), (-0.062, 1.194)]:
        oval(x, y, 0.051, 0.041, 0.046, 0.017, ivory, 6)
    box(0.994, 1.192, 0.048, 0.321, 0.653, 0.062, black)
    for i, w in enumerate(("OPEN", "9 - 19", "9 - 13")):
        sign(w, 0.993, 1.338 - 0.148 * i, 0.081, 0.224, 0.066, paper)
    finish("Poster")


def supermarket():
    face(join, right, 3.257, 4.355, 0.234, "36333c", 0.413)
    face(join, right, 3.177, 3.266, 0.158, grey, 0.451)
    farm_name(-0.056, 3.796, 0.312)
    for u, v, w, h, word, c, a in [
        (1.795, 3.926, 0.711, 0.56, "BIO", teal, -0.078),
        (2.683, 3.826, 0.829, 0.37, "EERLIJK", yellow, -0.15),
        (2.205, 3.541, 0.89, 0.349, "LOKAAL", "b63243", 0.167),
        (3.119, 3.543, 0.609, 0.284, "BULK", "e27548", -0.103),
    ]:
        label(u, v, 0.304, w, h, word, c, a, black if c == yellow else white)
    finish("Farm")
    poster()
    for x, y, width in [
        (-2.086, 0.146, 2.042),
        (2.072, 0.332, 1.804),
        (6.912, 0.222, 1.552),
    ]:
        # Flat trolley bay on the left, steps up to the shop and
        # residential entrance. The two outside nosings remain flush.
        for s in (-1, 1):
            box(x + s * width * 0.5, 1.451, -1.147, 0.132, 3.53, 2.162, linen)
        box(x, 3.201, -1.143, width, 0.158, 2.142, linen)
        box(x, y - 0.27, -1.409, width, 0.54, 1.741, "554f4b")
        for k in range(3):
            top = y - (2 - k) * 0.087 if x > 0 else y - 0.023 * (2 - k)
            h = 0.417
            box(
                x,
                top - h / 2,
                -0.051 - k * 0.231,
                width,
                h,
                0.244,
                slate if x > 0 else grey,
            )
            box(x, top - 0.041, -0.052 - k * 0.231, width, 0.023, 0.255, base)
        if x > 6:
            box(x, 1.682, -2.085, width, 3.077, 0.137, black)
            frame(x, 1.635, -2.008, 1.322, 2.972, 0.051, 0.091, iron)
            box(6.251, 1.328, -0.866, 0.197, 0.628, 0.355, iron)
            sign("7", 6.264, 1.603, -0.675, 0.098, 0.125, ivory)
            continue
        frame(x, 1.642, -2.092, width, 3.047, 0.098, 0.137, black)
        box(x, 1.653, -2.071, 0.074, 2.984, 0.071, iron)
        box(x, 2.639, -2.048, width, 0.272, 0.076, black)
        box(x, 0.467, -2.047, width, 0.468, 0.071, iron)
        box(x, 1.405, -2.042, width, 0.069, 0.032, iron)
        sign("färm", x + 0.39, 2.074, -1.993, 0.63, 0.183, paper)
        for j in range(2):
            box(x - 0.408, 1.736 - j * 0.106, -2, 0.327, 0.019, 0.016, linen)
        sign("SAMEN", x + 0.408, 1.625, -1.993, 0.598, 0.131, white)
        box(x, 1.456, -4.144, 2.13, 3.441, 0.122, "382825")
        for s in (-1, 1):
            box(x + s * 0.981, 1.544, -3.117, 0.078, 3.581, 2.156, "372f2a")
        box(x, 2.991, -3.138, 2.121, 0.145, 2.119, grey)
        box(x, 0.479, -3.106, 2.121, 0.467, 2.132, wood)
        for j in range(2):
            box(x, 0.797 + j * 0.289, -3.651, 1.82, 0.182, 0.394, amber)
            for k in range(12):
                oval(
                    x + (k - 5.5) * 0.136,
                    0.891 + j * 0.289,
                    -3.561,
                    0.067,
                    0.067,
                    0.093,
                    rng.choice([red, green, yellow]),
                    6,
                )
    for j in range(3):
        cart(-2.632, -0.58 - 0.31 * j)
    finish("Trolleys")
    frame(4.787, 2.11, -0.041, 1.713, 2.217, 0.083, 0.086, black)
    box(4.784, 2.11, -1.761, 1.736, 2.403, 0.037, grey)
    for s in (-1, 1):
        box(4.788 + s * 0.845, 2.11, -0.967, 0.064, 2.39, 1.748, stone)
    box(4.785, 1.136, -0.816, 1.739, 0.292, 1.817, zinc)
    box(4.785, 3.201, -0.928, 1.717, 0.107, 1.857, stone)
    for k in range(5):
        x = 4.787 + (k - 2) * 0.253
        box(x, 1.529, -0.553, 0.192, 0.477, 0.212, amber if k % 2 else grey)
        box(x, 1.534, -0.439, 0.169, 0.261, 0.026, ivory)
    finish("Annex")
    for x, d in ((-2.067, -0.679), (2.091, -0.731), (6.88, -1.13)):
        rod((x, 3.065, d), (x, 3.171, d), 0.161, "ffe4a8", 12)
    finish("Led")


def glass():
    for x in (-8.861, -7.601, night, -4.345):
        box(
            x,
            1.387 if x < -7 else 0.966,
            -0.108,
            1.057,
            1.064 if x < -7 else 1.847,
            0.009,
            "3b4350",
        )
    for x, w in [(-2.086, 2.028), (2.072, 1.819)]:
        box(x, 1.706, -2.137, w, 2.548, 0.012, "596274")
    box(4.783, 2.136, -0.085, 1.699, 2.166, 0.013, "5f6872")
    finish("ShopGlass")


def paving():
    for x, y, w in [
        (-8.317, 0.045, 1.289),
        (-5.644, 0.034, 0.36),
        (-0.081, 0.018, 0.438),
        (3.731, -0.052, 0.388),
        (6.998, -0.134, 0.475),
    ]:
        box(x, y, 0.47, w, 0.053, 0.325, iron)
        n = round(w / 0.036)
        for k in range(n):
            box(
                x + w * ((k + 0.5) / n - 0.5),
                y + 0.031,
                0.47,
                0.013,
                0.012,
                0.314,
                slate,
            )
    finish("Footway", False)


bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
walls()
upstairs()
roof()
night_shop()
supermarket()
glass()
paving()
for obj in bpy.context.scene.objects:
    if obj.data.validate():
        raise ValueError(f"Bad mesh {obj.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Craenendonck.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
