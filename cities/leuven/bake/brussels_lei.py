"""Brusselsestraat from Asian Supermarket to the curved bay on Lei.

Run with Blender in background mode. Dimensions in brusselsLei.json in metres.
"""

import json
import sys
from math import pi
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, turned
from brussels_berlin import cream, grey, upper, white, wood
from brussels_hertogen import chilli, oak, pine, shade, slate, yellow
from diest_fashion import display, door, extend_roof
from diest_west import (
    blade,
    disc,
    elevation,
    export,
    finish,
    ink,
    iron,
    lead,
    limestone,
    plane,
    railing,
    row,
    sand,
    sash,
    silver,
    text,
)

plan = json.loads((here.parents[2] / "shared/brusselsLei.json").read_text())
sides = (-1, 1)
red = "ae5138"


def panel(w, col, h=3.63):
    box(0, h / 2 - 0.066, 0.006, w, h + 0.168, 0.07, col)


def recess(i, w, trim, wall):
    _, left, right, depth, h = next(p for p in plan["passages"] if p[0] == i)
    x = (left + right) / 2
    span = right - left
    for a, b in [(-w / 2, left), (right, w / 2)]:
        box((a + b) / 2, h / 2 - 0.086, 0.009, b - a, h + 0.175, 0.077, wall)
    box(0, (3.66 + h) / 2, 0.027, w, 3.664 - h, 0.115, wall)
    box(x, -0.103, -depth / 2, span, 0.234, depth + 0.26, slate)
    box(x, h + 0.064, -depth / 2, span, 0.142, depth + 0.251, cream)
    for s in sides:
        u = x + s * (span / 2 + 0.033)
        box(u, h / 2, -depth / 2, 0.068, h + 0.128, depth + 0.193, wall)
        box(u, h / 2, 0.082, 0.093, h + 0.074, 0.166, trim)
        box(u - s * 0.101, h / 2, -depth + 0.04, 0.091, h, 0.108, trim)
    box(x, h / 2, -depth - 0.369, span, h + 0.08, 0.094, wood if i != 7 else slate)
    with finish("Glas"):
        plane(x, h / 2, -depth, span, h, "a9bace")
    for y in (0.072, h - 0.047):
        box(x, y, -depth + 0.035, span, 0.089, 0.073, trim)
    box(x + 0.46, 1.076, -depth + 0.133, 0.046, 0.398, 0.061, silver)
    box(x, h - 0.039, -depth * 0.47, 0.362, 0.068, 0.271, trim)
    with finish("Counter"):
        box(x, h - 0.083, -depth * 0.47, 0.279, 0.026, 0.186, "ffe5b6")
        if i == 4:
            box(x, 1.18, -depth - 0.201, span - 0.213, 2.284, 0.09, oak)
            plane(x, 1.531, -depth - 0.15, span - 0.536, 1.35, cream)
        elif i == 7:
            for j in range(5):
                box(x, 0.643 + j * 0.323, -depth - 0.164, span, 0.038, 0.187, silver)
                for k, u in enumerate(row(span - 0.183, 10)):
                    box(x + u, 0.787 + j * 0.323, -depth - 0.177, 0.134, 0.234, 0.149, white)
                    plane(x + u, 0.706 + j * 0.323, -depth - 0.097, 0.135, 0.064, (pine, slate, chilli)[(j + k) % 3])
        else:
            for s in sides:
                u = x + s * 0.58
                for j in range(6):
                    box(u, 0.26 + j * 0.339, -depth - 0.199, 0.51, 0.041, 0.199, oak)
                    for k in range(3):
                        box(
                            u + 0.152 * (k - 1),
                            0.406 + j * 0.339,
                            -depth - 0.18,
                            0.141,
                            0.233,
                            0.164,
                            (chilli, cream, pine, oak)[(k + 3 * j) % 4],
                        )
            box(x, 0.307, -depth - 0.16, 0.487, 0.577, 0.185, lead)
            text("OPEN", x, 1.809, -depth + 0.03, 0.514, 0.116, "f48549")


def clipframe(x, y, w, h, z):
    # The pale stone window heads have two diagonally cut corners.
    top = y + h / 2
    for s in sides:
        a = x + s * w / 2
        box(a, y - 0.128, z, 0.089, h - 0.193, 0.087, limestone)
        rod((a, top - 0.24, z), (a - s * 0.251, top, z), 0.057, limestone, 5)
    box(x, top, z, w - 0.477, 0.087, 0.086, limestone)
    box(x, y - h / 2, z, w + 0.167, 0.102, 0.136, limestone)
    for u in row(w - 0.053, 2):
        box(x + u, y - 0.13, z - 0.042, 0.031, h - 0.237, 0.034, white)
    for v in row(h - 0.328, 3):
        box(x, y + v - 0.036, z - 0.032, w, 0.032, 0.03, white)


def ashoka(w, h):
    recess(0, w, white, "baa687")
    with finish("Brick"):
        box(0, (h + 3.625) / 2, 0.049, w, h - 3.624, 0.18, "b9a98e")
    # The peaked gable sits above the short tile wall.
    half = w / 2
    add(
        [(x, y, z) for z in (0.121, -6.76) for x, y in [(-half, h - 0.087), (half, h - 0.087), (0, h + 2.665)]],
        [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2)],
        "baa98b",
    )
    for s in sides:
        rod((s * half, h, 0.144), (0, h + 2.718, 0.144), 0.09, slate, 6)
    for x, y, a in [(-1.401, 5.691, 1.359), (1.591, 5.708, 0.967), (0, 8.205, 1.221)]:
        sash(x, y, a - 0.084, 1.534, 1, 0, white, 0.207)
        clipframe(x, y, a, 1.671, 0.326)
    box(0, 3.695, 0.219, w - 0.369, 0.806, 0.207, "438245")
    text("ASIAN SUPERMARKET", 0, 3.794, 0.334, w - 0.51, 0.437, white)
    text("WHOLESALE AND RETAIL", 0, 3.495, 0.337, 2.805, 0.091, cream)
    text("AFRICAN - CHINESE - INDIAN - NEPALESE - THAI", 0, 3.373, 0.337, w - 0.587, 0.092, cream)
    for x, a in [(-1.621, 1.449), (1.758, 1.011)]:
        display(x, a, 2.588, white)
        box(x, 0.372, 0.519, a, 0.842, 0.091, "bcaa8f")
        clipframe(x, 1.664, a, 1.896, 0.601)
        for k, u in enumerate(row(a - 0.126, 3)):
            plane(x + u, 1.142, 0.512, 0.245, 0.31, [pine, red, oak][k])
            disc(x + u, 1.151, 0.516, 0.073, cream)
        oval(x, 2.911, 0.451, 0.119, 0.118, 0.121, silver, 8)
    box(0.177, 2.787, 0.449, 1.316, 0.408, 0.817, white)
    box(0.177, 2.963, 0.482, 1.262, 0.199, 0.705, cream)
    box(2.242, 0.496, 0.596, 0.492, 1.048, 0.271, limestone)
    for u in row(0.353, 7):
        box(2.242 + u, 0.631, 0.742, 0.018, 0.481, 0.021, grey)


def bakery(w, h):
    extend_roof(w, h, 5.658, 7.77, cream)
    upper(w, h, "e2dfd3", 3, white, raw=False, wide=0.535)
    panel(w, "655746")
    display(-2.362, 2.114, 2.781, iron)
    plane(-2.362, 1.268, 0.521, 1.999, 2.399, "9caaa8")
    box(-2.362, 1.296, 0.562, 0.055, 2.553, 0.045, silver)
    door(2.776, 1.292, 2.76, ink)
    display(0.456, 3.073, 2.747, ink, True)
    box(0.456, 0.46, 0.492, 3.059, 0.899, 0.058, white)
    for j in range(3):
        box(0.451, 1.003 + 0.327 * j, 0.217, 3.028, 0.051, 0.404, oak)
        for k, x in enumerate(row(2.935, 7)):
            oval(0.451 + x, 1.127 + 0.327 * j, 0.248, 0.18, 0.088, 0.115, [sand, oak, "c68543"][(j + k) % 3], 8)
            box(0.451 + x, 1.039 + 0.327 * j, 0.416, 0.117, 0.079, 0.012, cream)
    box(0, 3.159, 0.27, w, 0.859, 0.523, "252222")
    text("G", -2.43, 3.211, 0.547, 0.53, 0.533, white)
    text("GIELIS", -2.136, 3.19, 0.565, 0.783, 0.136, white)
    text("BROOD & BANKET", 1.149, 3.179, 0.547, 4.173, 0.342, white)
    box(1.184, 2.784, 0.574, 4.667, 0.131, 0.341, lead)
    box(-1.235, 0.904, 0.21, 0.293, 0.386, 0.26, white)


def market(w, h):
    extend_roof(w, h, 6.884, 7.948, "9c513e")
    upper(w, h, "c8674d", 2, iron, guards=True)
    for x in row(w - 0.19, 2):
        for j in range(2):
            dy = (h - 3.91) / 2
            y = 3.63 + (j + 0.47) * dy
            a = dy * (0.637 if j == 0 else 0.54) / 2
            for s in sides:
                box(x + s * 0.80, y, 0.233, 0.135, 2 * a + 0.237, 0.116, limestone)
                rod((x + s * 0.843, y + a + 0.039, 0.254), (x, y + a + 0.207, 0.254), 0.083, limestone, 6)
    recess(2, w, iron, grey)
    display(1.502, 1.614, 2.638, ink)
    plane(-1.936, 1.901, 0.088, 1.166, 1.087, "992827")
    text("Afghanistan", -1.944, 1.638, 0.105, 0.888, 0.11, cream)
    box(-1.94, 0.931, 0.125, 1.058, 0.579, 0.071, slate)
    for j in range(4):
        y = 0.329 + 0.516 * j
        box(1.492, y, 0.233, 1.532, 0.051, 0.343, silver)
        for k, u in enumerate(row(1.435, 9)):
            turned(
                1.499 + u,
                y + 0.027,
                0.277,
                [(0, 0.063), (0.265, 0.065), (0.287, 0.036), (0.334, 0.035)],
                (cream, pine, red, oak)[(k + j) % 4],
                7,
            )
            plane(1.499 + u, y + 0.191, 0.345, 0.115, 0.076, cream)
    shade(0, w - 0.159, "a03938", "AFGHAN MARKET", edge=1.595, base=2.471)
    blade(0.212, 4.729, 0.56, 1.726, "a43435", "MARKET", cream, True)
    box(2.266, 0.072, 0.764, 0.478, 0.144, 0.511, "344675")
    box(2.266, 0.741, 0.764, 0.056, 1.299, 0.054, iron)
    plane(2.266, 1.056, 0.829, 0.466, 0.557, chilli)


def butcher(w, h):
    extend_roof(w, h, 4.139, 8.27, slate)
    panel(w, grey)
    box(0, (h + 3.578) / 2, 0.087, w, h - 3.57, 0.14, "61646a")
    for j in range(19):
        box(0, 3.713 + j * (h - 3.85) / 18, 0.161, w, 0.02, 0.023, lead)
    for y in (4.829, 7.678):
        sash(0, y, 4.194, 1.17, 3, 0, lead, 0.247)
        box(-0.646, y + 0.074, 0.281, 2.686, 0.957, 0.049, "818187")
        for k in range(12):
            plane(-0.644, y - 0.318 + k * 0.073, 0.31, 2.661, 0.017, grey)
    door(-2.086, 1.504, 2.731, iron)
    for v in row(2.5, 4):
        box(-2.083, v + 1.317, 0.214, 1.449, 0.039, 0.061, silver)
    display(0.217, 2.975, 2.739, iron, True)
    box(0.207, 0.395, 0.497, 2.943, 0.879, 0.04, grey)
    for j in range(2):
        for k, u in enumerate(row(2.774, 7)):
            box(0.205 + u, 0.873 + 0.364 * j, 0.282, 0.361, 0.056, 0.302, silver)
            oval(0.205 + u, 1 + 0.364 * j, 0.249, 0.157, 0.091, 0.114, ["c05e4a", "d09878", "943d32"][(j + k) % 3], 7)
    door(2.299, 1.139, 2.794, lead)
    shade(0, w - 0.171, "38383e", "OX    CULINAIRE SLAGERIJ OX", edge=1.551, base=2.519)
    blade(w / 2 - 0.224, 5.17, 0.912, 2.706, ink, "SLAGERIJ", white, True)
    for s in sides:
        rod((1.813, 0.094, 0.912 + s * 0.244), (1.813, 1.141, 0.912), 0.035, iron)
    box(1.813, 0.058, 0.912, 0.659, 0.107, 0.622, slate)
    box(1.813, 0.71, 0.972, 0.656, 0.847, 0.114, ink)
    text("OX", 1.813, 0.99, 1.043, 0.444, 0.157, white)
    oval(1.813, 0.606, 1.051, 0.235, 0.145, 0.024, "b77446", 10)


def vintage(w, h):
    upper(w, h, "a4a19a", 3, wood, raw=False, wide=0.704)
    recess(4, w, wood, limestone)
    for s in sides:
        x = 1.397 * s
        display(x, 0.932, 2.449, wood)
        box(x, 0.312, 0.519, 0.977, 0.676, 0.053, limestone)
        for k in range(3):
            u = x + (k - 1) * 0.243
            turned(
                u,
                0.649,
                0.274,
                [(0, 0.082), (0.053, 0.102), (0.195, 0.109), (0.296, 0.064), (0.371, 0.074)],
                (cream, oak, pine)[k],
            )
        rod((s * 0.919, 0.01, 0.483), (s * 0.781, 0.01, -0.354), 0.081, limestone)
    shade(0, w - 0.107, "343537", edge=1.474, base=2.487)
    box(0, 2.394, 1.514, w - 0.13, 0.032, 0.014, oak)
    for y in (4.183, 4.718):
        rod((-0.546, y, 0.185), (-0.546, y, 1.145), 0.025, ink)
    oval(-0.546, 4.133, 0.838, 0.067, 0.412, 0.693, pine, 16)
    for s in sides:
        for j, line in enumerate(["Objets", "Trouvés"]):
            text(line, -0.546 + s * 0.075, 4.233 - 0.202 * j, 0.838, 0.911, 0.159, cream, s * pi / 2)


def twin(w, h, food=False):
    panel(w, grey)
    upper(w, h, "95583f", 1, white, base=4.158, wide=0.434)
    for s in sides:
        box(s * 0.959, 5.855, 0.223, 0.182, 2.173, 0.133, limestone)
        for y in (4.83, 6.747):
            box(s * 0.983, y, 0.248, 0.313, 0.306, 0.138, limestone)
    box(0, 4.171, 0.209, w, 0.137, 0.237, limestone)
    box(0, 3.696, 0.22, w, 0.829, 0.29, white if food else "653a2e")
    if food:
        door(0.012, 1.041, 2.725, ink)
        for s in sides:
            x = s * 1.162
            display(x, 1.173, 2.67, ink)
            for k in range(3):
                y = 0.522 + 0.538 * k
                plane(x, y, 0.515, 1.033, 0.481, "d29741")
                for j, u in enumerate(row(0.949, 3)):
                    disc(x + u, y, 0.526, 0.131, cream)
                    disc(x + u, y, 0.531, 0.106, [red, oak, pine][(k + j) % 3])
                    plane(x + u, y - 0.16, 0.532, 0.242, 0.043, white)
        box(0, 2.963, 0.361, w - 0.315, 0.726, 0.469, ink)
        for s, label in zip(sides, ["YAMY", "FOOD"]):
            text(label, s * 0.884, 2.993, 0.612, 1.017, 0.339, yellow)
        disc(0, 2.989, 0.622, 0.305, yellow, 19)
        oval(0, 2.989, 0.641, 0.194, 0.269, 0.035, chilli)
    else:
        door(-1.253, 0.916, 2.656, iron)
        display(0.528, 2.452, 2.644, iron)
        for u in (-0.078, 1.152):
            plane(u, 1.787, 0.148, 0.85, 1.12, "8e989c")
            box(u, 0.946, 0.165, 1.115, 0.114, 0.137, wood)
            turned(u, 0, 0.32, [(0, 0.286), (0.042, 0.29), (0.076, 0.056), (0.486, 0.056)], silver)
            box(u, 0.513, 0.328, 0.557, 0.138, 0.311, ink)
            box(u, 0.794, 0.442, 0.552, 0.551, 0.097, iron)
            for s in sides:
                box(u + s * 0.303, 0.748, 0.336, 0.069, 0.073, 0.291, ink)
        text("HAMZA", -1.242, 1.814, 0.138, 0.666, 0.104, sand)
        box(0, 2.832, 0.563, w, 0.351, 1.037, white)
        for x in row(w - 0.09, 4):
            rod((x, 3.995, 0.301), (x, 3.013, 1.074), 0.018, silver)


def chemist(w, h):
    recess(7, w, slate, limestone)
    # A stone oriel with a rounded iron balcony over the corner door.
    with finish("Brick"):
        box(0, (h + 3.517) / 2, 0.046, w, h - 3.508, 0.138, red)
    for y in (3.733, 6.918):
        for j in range(10):
            x = -1.349 + j * 0.3
            d = 1.069 - 0.268 * x * x
            box(x, y, d / 2, 0.317, 0.192, d, limestone)
    for j in range(3):
        x = (j - 1) * 0.924
        z = 0.976 - 0.229 * x * x
        sash(x, 5.327, 0.892, 2.638, 1, 0, lead, z)
        box(x, 5.18, z - 0.062, 0.972, 2.949, 0.063, limestone)
        railing(x, 4.114, 0.883, z + 0.168)
    sash(0, 8.314, 1.57, 2.259, 2, 0, white, 0.226)
    for y in (7.024, 7.237, 7.792):
        last = None
        for j in range(23):
            x = 0.125 * (j - 11)
            u = (x, y, 1.155 - 0.248 * x * x)
            if last:
                rod(last, u, 0.026, iron, 6)
            if y > 7.72:
                rod(u, (x, 7.028, u[2]), 0.019, iron, 6)
            last = u
    for s in sides:
        box(s * 1.263, 1.687, 0.152, 0.301, 3.407, 0.249, limestone)
    box(0, 3.317, 0.264, w, 0.373, 0.486, slate)
    text("MULTIPHARMA", 0, 3.327, 0.516, 2.091, 0.191, white)
    roof(w, h, 1)


def roof(w, h, n):
    box(0, h - 1.182, 0.203, w, 2.365, 0.179, slate)
    box(0, h - 2.42, 0.23, w, 0.161, 0.37, iron)
    for u in row(w, n):
        sash(u, h - 1.03, 1.09, 1.598, 1, 0, white, 0.388)
        box(u, h - 0.165, 0.34, 1.324, 0.114, 0.464, limestone)


def flank(w, h, side=False):
    panel(w, red)
    upper(w, h, red, 1 if side else 3, white, base=3.68, wide=0.588)
    for y in (3.644, 4.369, 6.097, 7.219, 9.186):
        box(0, y, 0.163, w, 0.112, 0.094, limestone)
    roof(w, h, 1 if side else 3)
    for j, u in enumerate(row(w, 1 if side else 2)):
        display(u, 2.328, 2.859, lead, True)
        box(u, 0.429, 0.534, 2.39, 0.884, 0.074, limestone)
        box(u, 2.774, 0.544, 2.368, 0.278, 0.068, pine)
        text("MULTIPHARMA" if side else "APOTHEEK", u, 2.767, 0.593, 1.59, 0.138, white)
        if not j:
            plane(u, 1.749, 0.51, 1.732, 1.521, "3888ab")
            disc(u, 1.846, 0.515, 0.476, cream)
            for a, b in [(0.562, 0.177), (0.177, 0.562)]:
                plane(u, 1.84, 0.522, a, b, pine)
        else:
            for y in (1.01, 1.489, 1.913):
                box(u, y, 0.257, 2.295, 0.055, 0.279, white)
                for k, v in enumerate(row(2.072, 9)):
                    box(u + v, y + 0.183, 0.26, 0.198, 0.289, 0.147, cream)
                    plane(u + v, y + 0.106, 0.341, 0.19, 0.073, [pine, slate, chilli][k % 3])
    x = -0.836 if side else -0.477
    for y in (4.997, 5.432):
        box(x, y, 0.533, 0.066, 0.059, 0.844, iron)
    for c, wid in [(iron, 0.18), ("38c157", 0.217)]:
        for dy, dz in [(1.116, 0.387), (0.387, 1.116)]:
            box(x, 5.242, 1.297, wid, dy - wid * 0.371, dz - wid * 0.371, c)


if __name__ == "__main__":
    builders = [
        ashoka,
        bakery,
        market,
        butcher,
        vintage,
        twin,
        lambda w, h: twin(w, h, True),
        chemist,
        flank,
        lambda w, h: flank(w, h, True),
    ]
    for build, (_, _, a, b, u, d, grade, top) in zip(builders, plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("BrusselsLei")
