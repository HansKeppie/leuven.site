"""Diestsestraat 109–129 and 86–92, from pavement endpoints in the city tiles.

The height in the plan is the tile edge, sometimes only one storey up.
Use it to close the missing floors behind the surveyed elevation.
"""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, turned
from diest_fashion import (
    arch_head,
    bone,
    cream,
    display,
    door,
    dormer,
    extend_roof,
    navy,
    shoe_rack,
    slate,
    stone,
    window_model,
)
from diest_junction import blind, products, shell
from diest_sports import corner, pier
from diest_west import (
    arc,
    balusters,
    blade,
    crest,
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

plan = json.loads((here.parents[2] / "shared/diestGables.json").read_text())
sides = (-1, 1)
white, brick, red, orange = "faf8f3", "a46049", "d12231", "ef512a"


def restore(w, tile, h, col, depth=6.7):
    if tile < h:
        extend_roof(w, h, tile - 0.128, depth, col)


def bars(x, y, w, z=0.354, h=0.778):
    for t in (0, h):
        box(x, y + t, z, w, 0.039, 0.037, iron)
    for dx in row(w, round(w / 0.14)):
        box(x + dx, y + h / 2, z, 0.023, h, 0.024, iron)


def steps(x, y, w, h, n, col):
    # Horizontal stone cappings follow each stair of the gable.
    for i in range(n):
        span = w * (1 - 2 * i / (2 * n + 1))
        v = y + i * h / n
        box(x, v + h / n / 2, -0.146, span, h / n, 0.545, col)
        box(x, v + h / n, -0.148, span + 0.103, 0.096, 0.703, lead)


def cabinet(x):
    box(x, 0.496, 0.792, 0.506, 1.173, 0.388, "b9bdbe")
    for a in range(7):
        box(x - 0.192 + 0.064 * a, 0.923, 0.99, 0.011, 0.259, 0.017, stone)
    box(x, 0.321, 0.996, 0.351, 0.27, 0.016, silver)


def denim(w, tile):
    restore(w, tile, 8.042, cream)
    shell(w, 8.042, cream, 4.224, False, 3.319, cream)
    for x in (-w / 2 + 0.134, 0, w / 2 - 0.134):
        pier(x, 0.29, cream, 3.324)
    display(-2.011, 3.694, 3.32, ink)
    window_model(-1.85, 0.222, cream, navy)
    text("501", -2.895, 2.426, 0.524, 0.761, 0.437, white)
    for j, label in enumerate(("Back", "At", "It")):
        text(label, -2.866 + 0.105 * j, 1.898 - j * 0.248, 0.526, 0.638 if not j else 0.321, 0.225, white)
    door(1.347, 2.378, 3.314)
    blind(3.237, 1.429)
    box(-3.89, 1.14, 0.596, 0.276, 0.237, 0.157, silver)
    blade(-3.755, 3.874, 0.888, 0.403, red, "Levi's")
    # Scalloped red panel on the pale half of the shop.
    x = 2.057
    points = []
    for j in range(25):
        t = j / 24
        points.extend(
            [
                (x + (t - 0.5) * 1.715, 3.408 + 0.095 * abs(sin(t * pi * 2)), 0.546),
                (x + (t - 0.5) * 1.982, 4.112, 0.546),
            ]
        )
    add(points, [(i, i + 2, i + 3, i + 1) for i in range(0, 48, 2)], red)
    text("Levi's", x, 3.807, 0.565, 1.544, 0.369, white)
    steps(x, 7.991, w / 2, 2.388, 6, cream)
    for u in (-0.913, 0.913):
        sash(x + u, 6.033, 1.354, 2.827, 2, 0, white)
        box(x + u, 6.876, 0.279, 1.367, 0.07, 0.078, white)
        for k in range(4):
            box(x + u, 4.827 + k * 0.19, 0.321, 1.381, 0.035, 0.038, iron)
    sash(x, 8.53, 0.861, 1.036, 2, 0, bone)
    arc(x, 9.033, 0.277, 0.454, 0.318, 0.118, sand)
    box(x, 9.861, 0.638, 0.113, 0.132, 1.326, lead)
    # The display sits below a different, narrower brick house.
    x = -w / 4
    with finish("Brick"):
        box(x, 7.38, 0.001, w / 2, 6.38, 0.322, brick)
    box(x, 8.94, -2.03, w / 2 - 0.09, 2.774, 4.031, brick)
    for k in range(7):
        box(x, 4.365 + 0.977 * k, 0.168, w / 2, 0.132, 0.029, limestone)
    sash(x, 5.84, 2.168, 2.535, 3, 0, white)
    box(x, 4.363, 0.464, w / 2, 0.143, 0.831, stone)
    bars(x, 4.451, w / 2, 0.838, 0.907)
    sash(x, 8.854, 2.197, 2.118, 3, 0, white)
    for y in (7.329, 7.618, 10.17):
        box(x, y, 0.294, 2.763, 0.165, 0.49, limestone)
        for a in row(2.4, 6):
            box(x + a, y - 0.119, 0.296, 0.127, 0.201, 0.322, sand)
    for a in sides:
        box(x + a * 1.249, 8.806, 0.214, 0.241, 2.517, 0.172, cream)
        rod((x + a * 1.372, 10.231, 0.376), (x, 10.656, 0.376), 0.076, limestone)
    steps(x, 10.45, w / 2, 1.876, 4, brick)
    sash(x, 11.132, 1.09, 1.253, 2, 0, white)
    crest(x, 12.213, 1.821, stone)


def office(w, tile):
    restore(w, tile, 9.559, brick)
    shell(w, 9.559, brick, 3.378, True, 2.912, brick)
    for x, t in [(-w / 2 + 0.428, 0.859), (1.226, 0.79), (3.242, 0.436)]:
        pier(x, t, "a76b53", 2.971)
    display(-0.881, 3.465, 2.927, silver)
    door(2.318, 1.396, 2.911, silver)
    for x in (-0.37, -1.557):
        box(x, 1.462, 0.513, 0.046, 2.915, 0.031, silver)
    for j in range(3):
        pts = []
        for k in range(23):
            a = pi * (0.48 + 1.04 * k / 22)
            for d in (0.0, 0.157):
                r = 1.18 - 0.146 * j + d
                pts.append((-1.104 + r * cos(a), 1.498 + r * sin(a), 0.542 + 0.002 * j))
        add(pts, [(i, i + 1, i + 3, i + 2) for i in range(0, 44, 2)], ["f39928", "ffb223", "ffdf54"][j])
    for y, sub in [(2.143, "INTERIM"), (1.261, "OFFICE")]:
        text("vivaldis", -0.286, y, 0.561, 1.756, 0.327, white)
        text(sub, 0.193, y - 0.312, 0.561, 0.798, 0.154, "ebac24")
    cabinet(-2.712)
    for k in range(3):
        box(1.211, 1.203 - 0.189 * k, 0.564, 0.448, 0.149, 0.124, silver)
    blade(-2.817, 3.568, 1.142, 0.53, bone, "vivaldis", lead)
    for a in (-2.133, 0, 2.211):
        for y in (5.291, 8.269):
            box(a, y - 0.398, 0.171, 1.572, 2.611, 0.061, "b2b4b8")
            sash(a, y, 1.469, 1.723, 2, 0, silver)
            box(a, y + 0.433, 0.264, 1.465, 0.076, 0.064, silver)
    add([(-3.315, 9.203, 0.163), (1.188, 9.203, 0.163), (-0.993, 11.423, 0.163)], [(0, 1, 2)], slate)
    for k in range(13):
        box(-1.04, 9.308 + 0.159 * k, 0.182, 4.218 - 0.323 * k, 0.021, 0.024, lead)


def vacant(w, tile, side):
    h = 11.926 if side else 14.989
    restore(w, tile, h, "964d40", 5.92)
    shell(w, h, "995645", 5.536, True, 5.119, lead)
    for i, x in enumerate(row(w, 2 if side else 4)):
        for y in (6.91, 9.974, 13.053):
            if y >= h:
                continue
            sash(x, y, 1.49, 2.062, 1, 0, lead)
            bars(x, y - 0.978, 1.583)
    blade(-w / 2 + 0.655 if side else w / 2 - 0.655, 5.096, 1.041, 0.529, "938676", "ESPRIT")
    if side:
        box(-2.074, 4.036, 0.257, 1.704, 2.217, 0.532, lead)
        blind(-2.041, 1.464)
        plane(-2.041, 3.022, 0.558, 1.069, 0.572, bone)
        text("TE HUUR", -2.041, 3.129, 0.574, 0.864, 0.152, ink)
        display(0.822, w - 1.833, 5.15, silver)
        plane(0.822, 2.616, 0.223, w - 1.997, 4.916, "94683d")
        for a in row(w - 2.013, 11):
            box(0.822 + a, 2.613, 0.232, 0.014, 4.835, 0.018, sand)
    else:
        for a in sides:
            display(a * 4.227, 3.89, 5.132, silver)
            plane(a * 4.227, 1.373, 0.337, 3.771, 2.539, "cccfc9")
            text("ESPRIT", a * 4.227, 1.677, 0.356, 1.734, 0.329, "41629b")
            pier(a * 1.982, 0.509, "887f73", 3.335)
        door(0, 3.466, 3.312)
        box(0, 3.476, 0.367, 4.47, 0.728, 0.436, stone)
        text("E S P R I T", 0, 3.49, 0.602, 3.479, 0.343, white)
        plane(0, 4.456, 0.41, 4.643, 1.256, "3b3435")
        text("E S P R I T", 0, 4.529, 0.562, 6.74, 0.61, white)
        text("119", 1.995, 2.871, 0.551, 0.32, 0.176, ink)


def arch_row(w, tile):
    restore(w, tile, 8.094, brick)
    shell(w, 8.094, brick, 4.14, True, 3.892, brick)
    # Large displays alternate with two narrow arches on either side of the door.
    for i, (x, span) in enumerate([(-4.591, 2.411), (-2.516, 1.116), (0, 3.354), (2.516, 1.116), (4.591, 2.411)]):
        if i == 2:
            door(0, span, 3.869)
            text("SCOTCH & SODA", 0, 3.197, 0.168, 2.608, 0.213, white)
        else:
            display(x, span, 3.873, ink)
            if i in (0, 4):
                window_model(x, 0.177, cream if i == 0 else slate, navy)
        arch_head(x, span, 2.829, 0.824, 4.142, limestone, depth=0.557)
        for a in sides:
            pier(x + a * (span / 2 + 0.088), 0.187, limestone, 2.864)
            for k in range(10):
                box(x + a * (span / 2 + 0.088), 0.221 + k * 0.284, 0.544, 0.187, 0.016, 0.026, sand)
    # Fill the four gaps between the carved spandrels above the shared jambs.
    for a in sides:
        for x, span in ((1.817, 0.292), (3.23, 0.326), (5.89, 0.198)):
            box(a * x, 3.486, 0.276, span + 0.069, 1.311, 0.549, limestone)
    for h in (4.303, 4.615, 5.714, 6.777, 7.492):
        box(0, h, 0.144, w, 0.143, 0.066, limestone)
    for x in (-4.615, -2.613, 0, 2.613, 4.615):
        span = 0.874 if x == 0 else 1.342
        sash(x, 5.978, span, 2.104, 1, 0, limestone)
        box(x, 6.287, 0.293, span + 0.261, 0.129, 0.143, cream)
        if x:
            box(x, 5.988, 0.291, 0.122, 2.211, 0.113, limestone)
        for a in sides:
            box(x + a * (span / 2 + 0.054), 5.961, 0.179, 0.154, 2.363, 0.171, limestone)
    for x in row(w - 0.27, 26):
        box(x, 7.632, 0.259, 0.157, 0.277, 0.409, cream)
    steps(0, 8.032, 2.916, 2.283, 5, brick)
    sash(0, 8.565, 1.411, 1.118, 2, 0, white)
    arc(0, 9.111, 0.26, 0.752, 0.297, 0.176, limestone)
    cabinet(-5.591)
    blade(-5.832, 3.716, 0.892, 0.797, bone, "SCOTCH", ink)


def brax(w, tile):
    restore(w, tile, 10.272, "af725b")
    shell(w, 10.272, "ae6a4c", 3.819, True, 2.911, "a7a4a0")
    for a in sides:
        pier(a * (w / 2 - 0.186), 0.389, stone, 2.958)
        box(a * 2.844, 10.304, 0.246, 2.859, 0.233, 0.738, lead)
        for v in (1.717, 1.942):
            box(a * v, 6.994, 0.158, 0.17, 6.229, 0.229, brick)
        for y in (5.352, 8.461):
            for x in (2.426, 3.538):
                sash(a * x, y, 0.832, 1.964, 1, 2, "a49c93")
                box(a * x, y + 0.019, 0.286, 0.025, 1.941, 0.026, silver)
            box(a * 2.962, y + 1.131, 0.232, 2.409, 0.141, 0.217, stone)
    # Central bay stands proud and rises one floor above both wings.
    with finish("Brick"):
        box(0, 8.152, -0.112, 3.298, 8.658, 0.941, brick)
    box(0, 11.284, -1.936, 3.292, 2.209, 3.62, brick)
    box(0, 12.499, -1.533, 3.615, 0.229, 4.408, lead)
    for y, h in ((5.439, 1.96), (8.476, 1.994), (11.265, 1.233)):
        sash(0, y, 2.135, h, 3, 2, stone, 0.419)
        for a in sides:
            box(a * 1.351, y, 0.362, 0.173, h + 0.85, 0.237, "9b523a")
            box(0, y + a * (h / 2 + 0.159), 0.426, 3.064, 0.197, 0.203, stone)
    blind(-3.357, 1.125)
    for j in range(5):
        box(-3.723, 1.495 - j * 0.116, 0.423, 0.157, 0.048, 0.045, silver)
    door(0.446, 2.091, 2.959, silver)
    for x, span, c in [(-1.693, 2.211, "86a4a9"), (2.708, 2.38, "ac3045")]:
        display(x, span, 2.936, lead, True)
        window_model(x, 0.167, c, "59606e" if x < 0 else "ba9166")
    box(0.446, 3.368, 0.557, 2.123, 0.932, 0.114, ink)
    text("BRAX", 0.446, 3.488, 0.632, 1.182, 0.291, white)
    text("F E E L  G O O D", 0.446, 3.175, 0.632, 1.098, 0.114, white)
    blade(3.008, 4.327, 0.963, 0.517, ink, "BRAX")


def kruidvat(w, tile):
    restore(w, tile, 12.276, white)
    shell(w, 12.276, white, 4.629, False, 4.154, white)
    # Four openings survive from the former outlet, including the house door.
    for i, x in enumerate(row(w, 4)):
        pier(x - w / 8 + 0.208, 0.425, white, 4.218)
        pier(x + w / 8 - 0.208, 0.425, white, 4.218)
        if i == 0:
            door(x, 1.976, 3.134, white)
            box(x, 3.634, 0.322, 1.986, 1.09, 0.425, white)
            for j in range(3):
                box(x, 0.734 + 0.849 * j, 0.194, 1.982, 0.133, 0.071, white)
            box(x, 1.447, 0.192, 0.106, 2.918, 0.084, white)
            cabinet(-3.013)
            continue
        if i == 1:
            door(x, 1.981, 4.187, silver)
        else:
            display(x, 1.992, 4.187, white, True)
            products(x, 1.941, True)
            for j in range(3):
                box(x, 2.729 + 0.392 * j, 0.227, 1.561, 0.057, 0.118, "ffebc1")
        for a in sides:
            box(x + a * 0.941, 2.143, 0.515, 0.098, 4.099, 0.062, red)
        box(x, 4.038, 0.521, 1.924, 0.239, 0.066, red)
    x = -w / 8
    for a in sides:
        disc(x + a * 1.046, 4.569, 0.641, 0.341, red, 24)
        disc(x + a * 1.046, 4.569, 0.649, 0.31, white, 24)
        disc(x + a * 1.046, 4.569, 0.657, 0.279, red, 24)
    for d, h, col in [(0.641, 0.681, red), (0.649, 0.621, white), (0.657, 0.559, red)]:
        plane(x, 4.569, d, 2.101, h, col)
    disc(x - 0.996, 4.566, 0.67, 0.203, white)
    disc(x - 0.996, 4.566, 0.678, 0.169, red)
    for j in range(6):
        a = j * pi / 3
        disc(x - 0.996 + 0.118 * cos(a), 4.566 + 0.118 * sin(a), 0.685, 0.025, white, 7)
    text("Kruidvat", x + 0.214, 4.575, 0.687, 1.718, 0.346, white)
    blade(w / 2 - 0.193, 3.333, 0.711, 0.819, red, "Kruidvat")
    for j, y in enumerate((6.446, 10.178)):
        for i, x in enumerate((-1.384, 1.398, 4.163)):
            sash(x, y, 1.658, 2.644 if not j else 2.313, 2, 0, white)
            for a in sides:
                box(x + a * 0.948, y, 0.244, 0.139, 2.869, 0.113, bone)
            box(x, y + 1.433, 0.283, 2.177, 0.179, 0.22, bone)
            arc(x, y + 1.504, 0.314, 0.161, 0.156, 0.095, white)
            if not j and i == 1:
                box(x, 4.961, 0.504, 2.514, 0.173, 1.114, limestone)
                for a in sides:
                    box(x + 0.976 * a, 4.751, 0.592, 0.196, 0.459, 0.37, stone)
                railing(x, 5.041, 2.431, 1.013)
            else:
                railing(x, y - (1.255 if not j else 1.095), 1.809, 0.362)
    for x in row(w - 0.07, 29):
        box(x, 11.804, 0.202, 0.178, 0.277, 0.243, white)
    for j in range(10):
        box(-w / 2 + 1.395, 5.078 + j * 0.646, 0.151, 2.741, 0.021, 0.029, limestone)
    # Pavement sign beyond the entrance. Leave the doorway clear.
    box(2.1, 0.059, 1.449, 0.751, 0.151, 0.533, ink)
    box(2.1, 0.741, 1.449, 0.647, 1.123, 0.073, red)
    text("Kruidvat", 2.1, 1.158, 1.502, 0.515, 0.117, white)
    for j in range(3):
        plane(2.1, 0.876 - 0.222 * j, 1.502, 0.491, 0.179, white)
        disc(2.231, 0.876 - 0.222 * j, 1.514, 0.072, red)
        text("1+1", 1.992, 0.876 - 0.222 * j, 1.519, 0.194, 0.079, red)


def pharmacy(w, tile):
    green = "b4be8a"
    shell(w, tile, green, 4.122, False, 3.583, silver)
    for a in sides:
        pier(a * (w / 2 - 0.143), 0.297, silver, 3.696)
    for t, col in enumerate((lead, silver, iron, silver)):
        for a in sides:
            box(a * (w / 2 - 0.052 - 0.077 * t), 1.808, 0.543 + 0.026 * t, 0.065, 4.169, 0.076, col)
        box(0, 3.978 - 0.094 * t, 0.543 + 0.026 * t, w - 0.137 * t, 0.083, 0.086, col)
    door(-1.824, 1.362, 3.606, lead)
    display(0.731, 3.621, 3.606, silver)
    for j in range(3):
        y = 1.392 + 0.396 * j
        box(0.177, y, 0.191, 2.171, 0.044, 0.189, silver)
        for k, x in enumerate(row(1.982, 11)):
            tint = ("83a3a2", "bcccdc", "b2bc86", "e4e6d0")[(j + k // 3) % 4]
            box(0.177 + x, y + 0.141, 0.214, 0.142, 0.233, 0.124, tint)
            plane(0.177 + x, y + 0.106, 0.283, 0.12, 0.064, bone)
    box(0.731, 0.168, 0.423, 3.611, 0.683, 0.23, stone)
    for j in range(4):
        x = -0.684 + 0.763 * j
        box(x, 0.691, 0.297, 0.566, 0.379, 0.256, ["319373", "ead264", "d25b4b", "628bae"][j])
        plane(x, 0.68, 0.432, 0.452, 0.128, white)
        for u in row(0.532, 4):
            turned(x + u, 0.918, 0.314, [(0, 0.049), (0.176, 0.049), (0.209, 0.034), (0.238, 0.034)], white, 6)
    plane(0.291, 2.985, 0.531, 1.842, 0.404, "01836c")
    text("Uw Huisapotheker", 0.291, 3.012, 0.539, 1.664, 0.154, white)
    text("APOTHEEK", 1.53, 0.39, 0.555, 1.161, 0.136, ink)
    text("Vanschoenwinkel", 1.53, 0.224, 0.555, 1.265, 0.096, ink)
    plane(1.913, 1.564, 0.536, 0.882, 1.157, "e8e4d7")
    text("Zorgpunt", 1.913, 1.292, 0.547, 0.833, 0.146, orange)
    # The long stone sills curl around a single round left pier.
    turned(-2.382, 4.15, 0.095, [(0, 0.397), (tile - 4.1, 0.397)], "c8c996", 20)
    for y in (5.988, 9.079):
        sash(-0.359, y, 3.462, 1.531, 4, 0, bone)
        for a in sides:
            v = y + 0.929 * a
            box(-0.04, v, 0.271, 4.676, 0.164, 0.466, lead)
            turned(-2.382, v, 0.095, [(-0.082, 0.471), (0.082, 0.471)], lead, 20)
    box(-0.363, tile - 0.548, 0.418, 4.679, 0.237, 1.336, cream)
    turned(-2.384, tile - 0.548, 0.208, [(-0.119, 0.852), (0.119, 0.852)], cream, 19)
    for y in (4.877, 5.611):
        box(-2.185, y, 0.594, 0.102, 0.107, 1.148, lead)
    for s in sides:
        for i, c in enumerate((lead, "87cf9a", "155173")):
            t = 1.48 - 0.085 * i
            for height, depth in [(t, t / 3), (t / 3, t)]:
                box(-2.185 + s * (0.067 + 0.023 * i), 5.24, 1.623, 0.024, height, depth, c)


def courir(w, tile):
    yellow = "e0c895"
    restore(w, tile, 11.616, yellow, 4.569)
    shell(w, 11.616, yellow, 3.985, True, 3.412, ink)
    corner(-w / 2, 3.985, 11.616, stone, limestone)
    for a in sides:
        x = a * 2.081
        pier(a * (w / 2 - 0.224), 0.476, stone, 3.989)
        for j in range(6):
            box(a * (w / 2 - 0.226), 0.126 + j * 0.683, 0.546, 0.442, 0.057, 0.058, limestone)
        display(x, 1.719, 3.421)
        shoe_rack(x, 1.62, False)
        box(x, 0.243, 0.466, 1.673, 0.514, 0.166, stone)
    door(0, 2.483, 3.414)
    text("COURIR", 0.191, 3.653, 0.561, 1.402, 0.273, white)
    text("C", -0.74, 3.654, 0.564, 0.394, 0.387, orange)
    blade(2.849, 3.386, 0.781, 0.624, white, "COURIR", ink)
    for y in (4.091, 7.472, 10.741, 11.355):
        box(0, y, 0.181, w, 0.172, 0.34, stone)
    for x in (-2.152, 0, 2.152):
        for j, y in enumerate((5.748, 9.061)):
            sash(x, y, 1.507, 2.54 if not j else 2.371, 3, 4, white)
            box(x, y + 1.388, 0.221, 1.947, 0.176, 0.243, limestone)
            if j:
                arc(x, y + 1.556, 0.295, 0.539, 0.256, 0.068, stone)
            if j == 0 or x == 0:
                balusters(x, y - 1.183, 1.794)
    for a in sides:
        box(1.052 * a, 7.939, 0.22, 0.262, 7.382, 0.203, cream)
        turned(a * 2.597, 11.606, 0.126, [(0, 0.202), (0.333, 0.16), (0.489, 0.221), (0.578, 0.081)], stone, 10)
    box(0, 12.531, -0.24, 2.597, 2.074, 0.744, yellow)
    for a in sides:
        box(a * 1.221, 12.5, 0.208, 0.195, 2.114, 0.237, stone)
    for i, c in enumerate([stone, cream, "645e53", bone]):
        disc(0, 12.583, 0.225 + i * 0.012, 0.848 - 0.093 * i, c, 32)
    for j in range(12):
        box(0.497 * cos(j * pi / 6), 12.58 + 0.497 * sin(j * pi / 6), 0.278, 0.044, 0.065, 0.028, ink)
    for dx, dy in [(-0.268, 0.252), (0.137, 0.394)]:
        rod((0, 12.582, 0.29), (dx, 12.582 + dy, 0.29), 0.032, iron)
    for a in sides:
        rod((a * 1.521, 13.593, 0.26), (0, 14.078, 0.26), 0.146, stone, 6)


def silver_house(w, tile):
    restore(w, tile, 11.852, silver, 4.669)
    shell(w, 11.852, silver, 4.507, False, 4.074, lead)
    dormer(0.657, 11.873, 2.441)
    for j in range(5):
        box(-w / 2 + 0.188 + j * (w - 0.376) / 4, 8.084, 0.296, 0.336, 7.644, 0.617, silver)
    for y in (4.547, 8.079, 11.689):
        box(0, y, 0.362, w, 0.367, 0.508, "d0cfca")
    for x in row(w - 0.35, 4):
        for y in (6.218, 9.88):
            span = 1.547
            sash(x, y, span, 2.946, 1, 0, silver)
            bars(x, y - 1.412, span + 0.139, 0.573, 0.981)
    for a in sides:
        pier(a * (w / 2 - 0.234), 0.472, silver, 4.396)
    # Narrow black residential entrance and brass diagonal pull at the left.
    x = -3.003
    blind(x, 1.629)
    for i in range(38):
        box(x, 0.068 + 0.108 * i, 0.47, 1.605, 0.039, 0.096, ink)
    rod((x - 0.311, 1.268, 0.559), (x + 0.313, 1.744, 0.559), 0.044, "ceae76")
    door(0.665, 2.578, 4.075)
    text("hunkemöller", 0.665, 3.014, 0.159, 2.368, 0.31, white)
    disc(0.665, 3.286, 0.16, 0.069, white)
    for x, c in [(-1.392, "eed5c8"), (2.859, "ad92b7")]:
        display(x, 1.549, 4.075, ink, True)
        plane(x, 1.684, 0.181, 1.28, 2.666, c)
        window_model(x, 0.244, "f3dddc" if x < 0 else "695975", c, True)
        plane(x, 0.453, 0.468, 1.346, 0.369, white)
        text("NEW", x, 0.448, 0.481, 0.54, 0.128, iron)
    box(3.987, 1.619, 0.574, 0.357, 0.446, 0.09, ink)
    text("90", 3.987, 1.608, 0.631, 0.234, 0.192, white)


def jelly(x, y, z, r):
    # Three lobes form the orange plectrum on the shop glass.
    points = []
    for j in range(32):
        a = j * pi / 16
        b = r * (1 + 0.102 * sin(a * 3))
        points.append((x + b * cos(a), y + b * 0.891 * sin(a), z))
    add(points, [list(range(32))], orange)
    for j, s in enumerate(("jelly", "jazz")):
        text(s, x, y + r * (0.259 - j * 0.571), z + 0.019, r * 1.317, r * 0.483, white)


def gifts(w, tile):
    shell(w, tile, "999b98", 6.241, False, 5.872, ink)
    corner(w / 2, 6.237, tile, lead, stone)
    for x in row(w - 0.381, 9):
        sash(x, 8.648, 1.053, 1.253, 1, 0, ink)
    for x in row(w, 9):
        box(x, 8.18, 0.143, 0.016, 3.799, 0.013, "787878")
    dormer(-0.327, tile, 2.7)
    for a in sides:
        pier(a * (w / 2 - 0.126), 0.271, ink, 5.911)
    blind(4.398, 1.213)
    plane(4.412, 4.46, 0.232, 1.239, 2.827, "2e2624")
    text("92", 4.398, 1.996, 0.389, 0.166, 0.137, white)
    door(2.41, 2.552, 5.877, silver)
    jelly(2.411, 3.647, 0.163, 0.717)
    for i, x in enumerate((-3.982, -1.968, 0.068)):
        display(x, 2.046, 5.871, ink, True)
        products(x, 2.024)
        box(x, 2.809, 0.474, 2.079, 0.148, 0.154, ink)
        if i:
            plane(x, 4.281, 0.281, 1.955, 2.719, cream)
            for k in range(6):
                for j, u in enumerate(row(1.661, 4)):
                    col = (orange, "427b8c", "e6bd52", "7d9354", "c68198")[(k + 3 * j) % 5]
                    disc(x + u, 3.27 + k * 0.391, 0.317, 0.082 + 0.039 * ((k + j) % 3), col, 7)
        else:
            jelly(x, 3.816, 0.525, 0.731)
        if i == 1:
            jelly(x, 2.15, 0.539, 0.44)
            text("jellyjazz.be", x, 1.619, 0.539, 1.341, 0.152, white)


def reveal(i, w, tile):
    # Short perpendicular returns between the three building lines.
    h, col, base = (8.094, brick, 4.14) if i == 4 else ((11.616, cream, 3.985) if i == 10 else (tile, stone, 6.241))
    shell(w, h, col, base, False, base - 0.197, col)
    pier(0, w, col, base)
    if i == 4:
        corner(w / 2, base, h, limestone, brick)
        for y in (4.303, 4.615, 5.714, 6.777, 7.492):
            box(0, y, 0.148, w, 0.127, 0.1, limestone)
    elif i == 12:
        for j in range(7):
            box(0, base + 0.24 + j * 0.512, 0.15, w, 0.027, 0.039, lead)


if __name__ == "__main__":
    for i, (_, _, a, b, u, d, grade, top) in enumerate(plan["fronts"]):
        with elevation(plan, (a, b), (u, d), grade) as w:
            tile = top - grade
            if i in (2, 3):
                vacant(w, tile, i == 2)
            elif i in (4, 10, 12):
                reveal(i, w, tile)
            else:
                {
                    0: denim,
                    1: office,
                    5: arch_row,
                    6: brax,
                    7: kruidvat,
                    8: pharmacy,
                    9: courir,
                    11: silver_house,
                    13: gifts,
                }[i](w, tile)
    export("DiestGables")
