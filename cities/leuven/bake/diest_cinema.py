"""Diestsestraat at Kinepolis and Blauwputgang. Metres in each façade's frame."""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, turned
from diest_coffee import doorway, flowers
from diest_corner import rail
from diest_fashion import cream, display, door, navy, window_model
from diest_gables import restore
from diest_junction import blind, canvas
from diest_salon import cloth, panes, shop
from diest_spar import balcony, brick, gold, grey, oak, red, stone, white
from diest_sports import course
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
from display_bicycle import bicycle

plan = json.loads((here.parents[2] / "shared/diestCinema.json").read_text())
sides = (-1, 1)
buff, brown, lapis, greybrick = "bc9569", "805842", "144da8", "554942"


def rental(w, h):
    e = shop(w, h, "e4dbcb", ink, 3.319, 3.836, 0.131, silver)
    panes(e, -1.62, 1.204, 3.319, iron)
    doorway(-1.62, 1.204, iron, "store")
    for j in range(3):
        y = 5.23 + 2.663 * j
        sash(-1.897, y, 0.305, 2.104, 1, 0, lead)
        sash(0.538, y, 3.69, 2.207, 2, 0, lead)
        box(0.525, y - 1.144, 0.433, 3.997, 0.252, 0.766, iron)
    plane(0.341, 1.947, 0.541, 1.411, 0.618, navy)
    text("TE HUUR", 0.341, 1.964, 0.547, 1.172, 0.237, white)


def narrow(w, t):
    h = 10.981
    restore(w, t, h, brown)
    e = shop(w, h, brown, grey, 2.88, 3.552, 0.217, stone)
    panes(e, 0.565, 1.127, 2.88, iron)
    doorway(0.565, 1.127, lead, "store")
    for y in (4.842, 7.355, 9.786):
        sash(0.02, y, 2.138, 1.78, 2, 0, iron)
    blade(0.307, 4.758, 1.026, 1.359, white, "TE KOOP", red)


def wibra(w, t):
    h = 13.349
    restore(w, t, h, greybrick)
    shop(w, h, greybrick, "b62526", 3.148, 4.081, 0.19, iron)
    for x, wid in [(-4.728, 6.14), (3.45, 5.635)]:
        display(x, wid, 3.148, ink, True)
        rail(x, wid - 0.112, cloth, oak, cream)
        for u in row(wid, 3):
            box(x + u, 1.587, 0.512, 0.051, 3.134, 0.043, iron)
        plane(x, 1.205, 0.556, wid - 0.254, 1.17, "cc4149")
        text("Wibra", x, 1.413, 0.573, 1.868, 0.438, "f8ce44")
        plane(x, 0.865, 0.577, wid - 0.247, 0.129, gold)
    door(-0.522, 2.265, 3.148, iron)
    doorway(-0.522, 2.265, oak, "clothes")
    blind(7.073, 1.518, iron)
    for x in (-5.58, -0.436, 4.318):
        text("Wibra", x, 3.595, 0.54, 1.407, 0.289, "ffd837")
        box(x, 3.352, 0.544, 1.038, 0.028, 0.021, gold, 0.12)
    text("203", 7.424, 2.431, 0.518, 0.39, 0.188, white)
    for j in range(3):
        y = 5.523 + 3.031 * j
        for x, a in [(-6.601, 1.23), (-3.724, 3.172), (-1.037, 1.065), (0.817, 1.048), (3.418, 3.039), (6.329, 1.402)]:
            sash(x, y, a, 2.232, 1 if a < 2 else 2, 0, lead)
        box(0, y - 1.343, 0.497, w, 0.19, 1.225, "a49984")
    # Cloth beach flag with a weighted foot beside the sliding doors.
    x, d = 1.882, 1.043
    box(x, 0.07, d, 0.603, 0.166, 0.338, ink)
    rod((x - 0.326, 0, d), (x - 0.326, 2.163, d), 0.024, iron)
    box(x, 1.218, d, 0.615, 1.526, 0.054, red)
    disc(x, 1.961, d + 0.032, 0.309, red, 24)
    for i, c in enumerate("Wibra"):
        text(c, x, 1.931 - i * 0.278, d + 0.043, 0.167, 0.196, gold)


def riot(w, h):
    shop(w, h, "926950", cream, 3.022, 4.099, 0.213, brown)
    for x in (-2.128, 0.981):
        display(x, 2.378, 3.022, lead, True)
        window_model(x - 0.254, 0.309, "b68832", navy)
        text("RIOT", x, 0.921, 0.539, 1.958, 0.534, white)
    door(-0.575, 0.738, 3.022, iron)
    doorway(-0.575, 0.738, grey, "clothes")
    blind(2.799, 1.219, iron)
    for x in (-1.955, 0.736):
        box(x, 3.539, 0.567, 2.62, 0.936, 0.131, gold)
        add(
            [
                (x - 1.249, 3.126, 0.641),
                (x + 1.091, 3.126, 0.641),
                (x + 1.242, 3.947, 0.641),
                (x - 1.123, 3.947, 0.641),
            ],
            [(0, 1, 2, 3)],
            ink,
        )
        text("RIOT", x, 3.531, 0.656, 1.694, 0.539, white)
    canvas(-0.387, w - 0.965, 1.24, 2.976, "375078")
    for y in (5.443, 8.007, 10.367):
        sash(-0.184, y, 5.704, 1.591, 4, 0, iron)
    box(-2.116, 0.575, 1.132, 0.635, 1.142, 0.268, iron)
    text("RIOT", -2.116, 0.883, 1.282, 0.484, 0.154, white)
    for j in range(4):
        plane(-2.116, 0.653 - j * 0.095, 1.281, 0.329 - 0.021 * j, 0.024, white)


def greens(w, t, i):
    # Three adjoining frames follow the developer's Diestsestraat elevation.
    h = [14.627, 14.467, 10.976][i]
    col = ["aba7a1", "ae4e34", "704637"][i]
    restore(w, t, h, col)
    e = shop(w, h, col, iron, 3.203, 3.71, 0.172, col)
    x = [-1.529, 0.727, 1.596][i]
    panes(e, x, 1.357, 3.203, iron)
    doorway(x, 1.357, iron, "store")
    for u in row(w - 0.567, 3):
        box(u, 1.587, 0.532, 0.044, 3.182, 0.098, iron)
    for y in (5.218, 8.357, 11.488)[: 2 if i == 2 else 3]:
        for j, x in enumerate(row(w - 0.498, 3)):
            sash(x, y, w / 3 - 0.696, 2.273, 1, 0, lead)
            if j == 0 and i == 0:
                balcony(x, y - 1.219, w / 3 - 0.167, 0.346)
        box(0, y - 1.373, 0.295, w, 0.211, 0.395, col)
    for u in row(w - 0.23, 3):
        box(u + w / 6 - 0.248, (h + 3.53) * 0.5, 0.379, 0.276, h - 3.54, 0.488, col)
    if i != 2:
        course(w, h - 1.006, col, 0.549)


def gable(w, h, side):
    # The projecting ridge at 215 straddles the division in the tile survey.
    x = side * w / 2
    with finish("Brick"):
        box(0, (h + 3.173) / 2, 0.023, w, h - 3.173, 0.249, brick)
        box(x - side * 0.975, h - 0.646, 0.288, 1.951, 2.211, 0.393, brick)
        X = x - side * 1.951
        A = [(x, 12.377, 0.484), (X, 9.816, 0.484), (x, 9.816, 0.484)]
        add(A, [(0, 1, 2) if side > 0 else (2, 1, 0)], brick)
        for j in range(7):
            box(x - side * (0.136 + j * 0.278), 12.154 - j * 0.357, 0.391, 0.283, 0.338, 0.231, brick)
    rod((x, 12.481, 0.554), (X, 9.873, 0.554), 0.079, brown)
    box(-side * 1.015, 9.379, 0.237, 2.634, 0.322, 0.538, "572b2c")
    sash(-side * 0.177, 6.189, 1.418, 2.198, 1, 0, iron)
    for u in (-1.085, 0.731):
        for j in range(3):
            box(side * u, 5.463 + 0.724 * j, 0.186, 0.194, 0.317, 0.22, sand)


def kreta(w, h):
    gable(w, h, 1)
    panes(w / 2 - 0.224, 1.372, 1.362, 2.971, iron)
    doorway(1.372, 1.362, lead, "store")
    plane(-0.753, 1.349, 0.415, 2.757, 2.383, "514845")
    for x in row(2.654, 12):
        plane(x - 0.753, 1.376, 0.421, 0.12, 2.247, "5d5750")
    box(0, 3.271, 0.242, w, 0.589, 0.618, "5d5142")
    box(0, 3.273, 0.58, w - 0.396, 0.305, 0.226, sand)
    for s in sides:
        box(s * (w - 0.208) / 2, 1.419, 0.194, 0.236, 3.377, 0.484, stone)
    text("215", 2.258, 1.557, 0.444, 0.222, 0.141, white)


def passage(w, h):
    gable(w, h, -1)
    sash(-w / 2, 9.052, 1.042, 2.061, 1, 0, lead, 0.577)
    railing(-w / 2, 8.068, 1.393, 0.847)
    for x, b in ((-1.947, 0.871), (2.087, 0.58)):
        with finish("Brick"):
            box(x, 1.235, 0.055, b, 3.823, 0.716, brick)
        for y in (0.51, 1.475, 2.516):
            box(x, y, 0.328, b, 0.352, 0.246, sand)
    box(0, 3.151, 0.154, w, 0.466, 0.859, "6c5441")
    box(0.154, 3.015, -2.523, 3.454, 0.174, 5.597, "583d30")
    plane(0.997, 3.261, 0.592, 0.822, 0.218, lapis)
    text("BLAUWPUTGANG", 0.997, 3.267, 0.605, 0.765, 0.092, white)
    disc(0.182, 3.17, 0.617, 0.311, white, 28)
    disc(0.182, 3.17, 0.622, 0.29, "225e92", 28)
    box(0.182, 3.17, 0.639, 0.037, 0.564, 0.019, red, 0.732)
    # A shallow set of white cottages closes the view behind the passage.
    for s in sides:
        x = 0.144 + s * 1.725
        with finish("Brick"):
            box(x, 1.124, -2.634, 0.241, 3.811, 5.896, "704634")
        box(x, 1.828, -7.41, 0.239, 4.479, 3.899, white)
        for j in range(2):
            d = -6.271 - 1.774 * j
            box(x - s * 0.134, 1.056, d, 0.071, 2.177, 1.085, iron)
            box(x - s * 0.183, 1.545, d, 0.033, 0.917, 0.896, "4d6277")
            box(x - s * 0.215, 1.545, d, 0.035, 0.92, 0.061, white)
        box(x - s * 0.19, 0.129, -7.395, 0.176, 0.369, 3.756, grey)
    for d in (-0.767, -2.846, -4.923):
        box(0.151, 2.876, d, 3.375, 0.158, 0.181, brown)
    box(0.152, 3.869, -7.227, 3.718, 0.108, 4.487, "a3bed4")
    box(0.152, 1.973, -9.293, 3.639, 4.511, 0.228, cream)
    box(0.601, 1.023, -9.131, 0.92, 2.173, 0.11, navy)
    for s in sides:
        box(0.601 + s * 0.493, 1.232, -9.092, 0.084, 2.478, 0.143, white)
        x = 0.601 + s * 0.208
        plane(x, 2.282, -9.113, 0.403, 0.294, "61747f")
        for y, panel_height in ((0.458, 0.675), (1.546, 0.902)):
            box(x, y, -9.065, 0.342, panel_height, 0.028, "385476")
            plane(x, y, -9.047, 0.297, panel_height - 0.046, "1e375c")
    for y in (2.107, 2.461):
        box(0.601, y, -9.087, 1.121, 0.065, 0.132, white)
    box(0.601, 2.282, -9.11, 0.036, 0.31, 0.059, white)
    box(0.601, 0.943, -9.05, 0.283, 0.074, 0.037, gold)
    plane(0.601, 0.948, -9.026, 0.237, 0.026, ink)
    box(0.198, 1.063, -9.05, 0.041, 0.153, 0.035, gold)
    box(0.249, 1.098, -9.021, 0.128, 0.024, 0.024, gold)
    box(-0.177, 1.851, -9.126, 0.153, 0.31, 0.08, iron)
    box(-0.177, 1.851, -9.072, 0.12, 0.202, 0.097, "ffe3ac")
    sash(-0.851, 1.479, 0.674, 1.122, 1, 1, white, -9.085)
    for i in range(3):
        x = -1.12 + 0.162 * i
        turned(x, 0.066, -8.633, [(0, 0.135), (0.396, 0.19)], "894532", 8)
        oval(x, 0.536 + i * 0.12, -8.633, 0.239, 0.36, 0.19, "355a38", 7)


def jewellery(w, h):
    e = shop(w, h, buff, stone, 2.938, 3.853, 0.334, stone)
    panes(e, -1.252, 1.165, 2.938, silver)
    doorway(-1.252, 1.165, oak, "salon")
    text("Hélène M.", -0.254, 3.361, 0.559, 1.762, 0.353, ink)
    text("JUWELEN", 1.226, 3.345, 0.552, 0.815, 0.139, iron)
    for j in range(7):
        plane(0, 3.94 + j * 0.04, 0.222, w, 0.021, grey)
    for s in sides:
        for i in range(9):
            plane(s * (w / 2 - 0.169), 0.157 + i * 0.326, 0.543, 0.338, 0.018, grey)
    for i, col in enumerate(("356662", "244851", "395651")):
        x = -0.177 + i * 0.757
        box(x, 0.624, 0.261, 0.665, 0.919, 0.296, col)
        turned(x, 1.095, 0.272, [(0, 0.157), (0.208, 0.207), (0.277, 0.088)], iron, 10)
        for j in range(9):
            disc(x + 0.036 * (j - 4), 1.147 + 0.008 * (j - 4) ** 2, 0.467, 0.015, gold)
    for y in (5.405, 8.633):
        sash(0.015, y, 3.588, 1.697, 3, 0, silver)


def jacobs(w, t):
    h = 10.964
    restore(w, t, h, brick)
    e = shop(w, h, brick, stone, 3.239, 3.944, 0.281, grey)
    panes(e, -0.707, 1.498, 3.239, iron)
    doorway(-0.707, 1.498, iron, "store")
    text("NV RIJWIELEN  HUGO JACOBS", 0.052, 3.598, 0.554, 6.382, 0.341, lead)
    for j, (x, col) in enumerate([(-2.528, red), (1.082, navy), (2.544, "f9b520")]):
        bicycle(x, 0.25 + 0.569 * (j == 2), col, j == 1, 0.235)
    for y in (5.682, 8.727):
        for x in row(w - 0.416, 3):
            sash(x, y, 1.405, 2.281, 2, 1, white)
    balcony(0, 4.291, w - 0.128, 0.622, iron)
    railing(0, 4.364, w - 0.122, 0.823)
    blade(-1.981, 6.973, 1.058, 4.163, white, "THOMPSON", red, True)
    box(0.72, 0.045, 1.03, 0.638, 0.105, 0.424, lead)
    box(0.72, 1.178, 1.03, 0.506, 2.235, 0.056, ink)
    for i, k in enumerate("TREK"):
        text(k, 0.72, 1.827 - i * 0.386, 1.071, 0.346, 0.331, white)


def flowers_on_stand(x, z, n):
    span = 0.543 * n
    for a in sides:
        for b in sides:
            box(x + a * (span / 2 - 0.067), 0.341, z + b * 0.204, 0.067, 0.766, 0.067, grey)
    for y in (0.137, 0.633):
        box(x, y, z, span, 0.058, 0.55, oak)
        for j, dx in enumerate(row(span, n * 2)):
            X = x + dx
            turned(X, y + 0.021, z, [(0, 0.076), (0.158, 0.115), (0.177, 0.12)], [lead, "91503d", cream][j % 3], 7)
            oval(X, y + 0.239, z, 0.129, 0.143, 0.122, "365b32", 6)
            for k in range(5):
                a = k * 2.39
                oval(
                    X + 0.117 * sin(a),
                    y + 0.331 + 0.052 * sin(a * 2),
                    z + 0.108 * cos(a),
                    0.058,
                    0.061,
                    0.061,
                    ["b4253f", "ed7695", "efba37", white, "a474ae"][(j + int(y * 10)) % 5],
                    5,
                )


def strip(w, h):
    # Clip each course against the diagonal soffit instead of stepping the masonry.
    def lower(x):
        return 2.754 + (x + w / 2) * 0.116

    for j in range(17):
        bottom = 2.754 + j * 0.522
        if bottom >= h:
            break
        top = min(h, bottom + 0.522)
        x0 = min(w / 2, (bottom - 2.754) / 0.116 - w / 2)
        x1 = min(w / 2, (top - 2.754) / 0.116 - w / 2)
        pts = [(-w / 2, bottom, 0.341)]
        if x0 > -w / 2 + 0.001:
            pts.append((x0, bottom, 0.341))
        if lower(w / 2) < top and lower(w / 2) > bottom:
            pts.append((w / 2, lower(w / 2), 0.341))
        pts.extend([(x1, top, 0.341), (-w / 2, top, 0.341)])
        with finish("Brick"):
            add(pts, [list(range(len(pts)))], ["b77565", "e0d7c8"][j % 2])
    for u in (-8.358, -1.713, 5.941, 10.196):
        box(u, h / 2, 0.016, 0.435, h + 0.394, 0.832, stone)
        for y in range(1, int(h)):
            box(u, y, 0.44, 0.429, 0.027, 0.014, grey)
        box(u, lower(u) + 0.298, 0.494, 0.243, 0.152, 0.176, ink)
        plane(u, lower(u) + 0.305, 0.588, 0.189, 0.086, "e3d581")
    box(0, 4.504, 0.086, w + 0.148, 0.207, 0.647, limestone, 0.1155)
    box(0, h, 0.046, w, 0.198, 0.657, lead)


def star(x, y, z):
    pts = [(x, y, z)]
    for j in range(10):
        a = j * pi / 5
        r = 0.408 if j % 2 == 0 else 0.19
        pts.append((x - r * sin(a), y + r * cos(a), z))
    add(pts, [(0, j + 1, (j + 1) % 10 + 1) for j in range(10)], white)


def cinema(w, h):
    strip(w, h)
    # Right-hand service wing, cantilever and metal balustrade.
    box(12.675, 2.973, -0.123, 5.164, 6.819, 0.724, stone)
    for j in range(10):
        plane(12.714, 0.526 + j * 0.588, 0.244, 5.017, 0.026, lead)
    box(8.151, 3.239, -1.482, 4.113, 0.277, 3.576, stone)
    railing(8.116, 3.466, 0.001 + 4.095, 0.293)
    for u in row(4.073, 27):
        box(8.112 + u, 3.894, 0.299, 0.025, 0.995, 0.04, silver)
    box(8.12, 4.402, 0.318, 4.205, 0.068, 0.071, silver)
    # The garage slopes away behind the road markings and the barrier.
    box(-11.848, 1.375, -2.059, 6.832, 3.914, 4.122, "37383a")
    plane(-11.847, 1.114, 0.012, 6.597, 3.134, "16171c")
    for a in sides:
        x = -11.848 + a * 3.284
        box(x, 1.187, 0.108, 0.223, 3.245, 0.424, grey)
        add(
            [
                (x, 0.204, 0.043),
                (-11.848 + a * 1.22, 0.941, 0.043),
                (-11.848 + a * 1.212, 1.078, 0.043),
                (x, 0.442, 0.043),
            ],
            [(0, 1, 2, 3) if a < 0 else (3, 2, 1, 0)],
            "375b39",
        )
    for i in range(2):
        plane(-11.864, 2.416 - 0.45 * i, 0.037, 1.841 - i * 0.839, 0.087, "ffe69a")
    box(-11.846, 2.999, 0.092, 6.633, 0.819, 0.303, grey)
    disc(-11.849, 2.899, 0.312, 0.373, red, 28)
    plane(-11.849, 2.899, 0.329, 0.539, 0.095, white)
    for j in range(17):
        box(-14.807 + j * 0.369, 0.862, 0.14, 0.369, 0.115, 0.136, red if j % 2 else white)
    # The side walls and ceiling meet the clipped tile behind the arcade.
    for u in (-8.358, 10.196):
        box(u, 2.157, -1.826, 0.374, 5.24, 3.998, grey)
    box(0.931, 4.416, -1.906, 18.742, 0.236, 4.063, "423f3e", 0.1155)
    box(0.921, 2.01, -3.695, 18.851, 5.349, 0.351, "1c2633")
    for i in range(2):
        for x in row(16, 6):
            box(x + 0.811, 4.121 + (x + 0.811) * 0.116, -0.739 - i * 1.671, 0.65, 0.063, 0.389, "ffdf99", 0.1155)
    for x in row(18.536, 13):
        box(x + 0.91, 1.976, -3.317, 0.07, 4.66, 0.156, silver)
    for y in (0.222, 2.739, 3.295):
        box(0.926, y, -3.332, 18.539, 0.083, 0.176, lead)
    # A shallow reflected interior behind the two pairs of closed doors.
    for x, b in (
        (-6.984, 2.239),
        (-4.81, 1.793),
        (-2.861, 1.852),
        (-0.794, 2.078),
        (1.063, 1.731),
        (3.859, 3.82),
        (7.98, 3.84),
    ):
        with finish("Glas"):
            plane(x, 1.425, -3.278, b - 0.044, 2.502, "b2d3e2")
        box(x - b / 2, 1.48, -3.235, 0.065, 2.931, 0.144, silver)
        if x in (-4.81, 3.859):
            for a in sides:
                box(x + a * 0.167, 1.191, -3.176, 0.04, 0.528, 0.059, gold)
                plane(x + a * 0.53, 1.855, -3.218, 0.55, 0.035, white)
            box(x, 1.348, -3.21, 0.074, 2.755, 0.134, iron)
    for i in range(3):
        x = 6.717 + i * 1.259
        plane(x, 1.566, -3.186, 1.174, 1.913, iron)
        plane(x, 1.566, -3.174, 1.083, 1.857, [navy, "c26435", "205768"][i])
        disc(x, 1.907, -3.166, 0.401, [gold, "f4e3bf", "b88891"][i])
        text(["NACHT", "LEUVEN", "MAAN"][i], x, 1.124, -3.157, 0.914, 0.212, white)
    text("MOENS FLOWERS", -5.191, 2.34, -3.127, 3.757, 0.274, white)
    text("Jacqueline", -5.19, 1.998, -3.124, 2.081, 0.262, white)
    for u in (-6.913, -2.812):
        flowers_on_stand(u, -2.789, 3)
    flowers_on_stand(-6.675, 0.472, 3)
    flowers_on_stand(-2.622, 0.81, 3)
    flowers_on_stand(0.004, 1.207, 4)
    for x in (0.873, 4.586):
        box(x, 3.865, -0.918, 0.031, 1.262, 0.043, silver)
    box(2.824, 3.295, -0.918, 5.017, 1.043, 0.317, red)
    text("KINEPOLIS", 2.284, 3.289, -0.742, 3.591, 0.573, white)
    plane(4.783, 3.295, -0.743, 1.086, 1.044, lapis)
    star(4.783, 3.303, -0.723)
    plane(3.783, 2.996, -3.129, 3.896, 0.378, navy)
    text("TICKETS", 3.783, 2.99, -3.121, 1.114, 0.159, white)


def toewip(w, t):
    h = 7.653
    restore(w, t, h, buff)
    shop(w, h, buff, lapis, 3.176, 4.387, 0.2, lapis)
    door(-0.72, 1.278, 3.13, brown)
    doorway(-0.72, 1.278, oak, "store")
    for x, b in ((-2.67, 2.184), (1.975, 3.593)):
        display(x, b, 3.016, oak, True)
        box(x, 0.27, 0.39, b, 0.751, 0.272, stone)
        box(x, 3.511, 0.344, b, 0.886, 0.421, oak)
        plane(x, 3.526, 0.573, b - 0.203, 0.721, "3d4347")
        for a in sides:
            box(x + a * (b / 2 + 0.102), 1.914, 0.254, 0.283, 4.381, 0.569, lapis)
        for y in (0.661, 3.061, 4.023):
            box(x, y, 0.579, b + 0.35, 0.064, 0.043, gold)
    for i in range(19):
        for x in (-4.174, -1.478, 0.041, 3.875):
            plane(x, 0.113 + i * 0.219, 0.554, 0.302, 0.008, grey)
    text("Toewip", -2.673, 2.076, 0.55, 1.797, 0.446, white)
    for y in (4.219, 4.358):
        box(0, y, 0.289, w, 0.108, 0.657, "842d2c")
    for x in row(w - 0.564, 2):
        sash(x, 5.522, 2.864, 1.533, 3, 0, lead)
        box(x, 7.303, 0.247, 1.98, 0.862, 0.815, "215849")
        sash(x, 7.308, 1.441, 0.531, 2, 0, iron, 0.686)


def book(w, t):
    h = 8.275
    restore(w, t, h, white)
    e = shop(w, h, white, "dbd7c8", 3.17, 4.04, 0.263, stone, False)
    panes(e, -1.278, 1.132, 3.17, ink)
    doorway(-1.278, 1.132, iron, "store")
    blind(-2.328, 0.994, iron)
    text("CAROLINE", 0.819, 3.615, 0.546, 2.237, 0.246, "ad9564")
    plane(-2.344, 1.617, 0.547, 0.865, 0.937, white)
    text("TE KOOP", -2.341, 1.688, 0.56, 0.744, 0.215, navy)
    flowers(2.713, 3.431)
    for j in range(9):
        plane(0, 4.109 + 0.415 * j, 0.151, w, 0.019, stone)
    for x in row(w - 0.239, 2):
        sash(x, 5.919, 1.479, 2.451, 2, 0, iron)
        box(x, 7.224, 0.246, 2.036, 0.18, 0.333, cream)
        for a in sides:
            box(x + a * 0.919, 5.919, 0.177, 0.16, 2.628, 0.316, cream)
            disc(x + a * 0.719, 7.445, 0.315, 0.122, stone, 16)
        box(x, 7.442, 0.263, 0.234, 0.313, 0.208, limestone)
    for x in row(w, 9):
        box(x, 7.783, 0.438, 0.116, 0.339, 0.733, grey)
    box(0, 8.018, 0.348, w, 0.201, 1.006, lead)


if __name__ == "__main__":
    houses = (
        rental,
        narrow,
        wibra,
        riot,
        lambda w, h: greens(w, h, 0),
        lambda w, h: greens(w, h, 1),
        lambda w, h: greens(w, h, 2),
        kreta,
        passage,
        jewellery,
        jacobs,
        cinema,
        toewip,
        book,
    )
    for build, (_, _, a, b, u, d, grade, top) in zip(houses, plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("DiestCinema")
