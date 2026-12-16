"""Bondgenotenlaan 58–70 and the north side at Bellerose and H&M.

The game uses a separate walk-in room at Bellerose. Keep that opening clear.
All dimensions are in metres, measured from the front of each baked wall.
"""

import json
import sys
from itertools import pairwise
from math import pi
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, vertices
from bond_west import sides
from diest_fashion import arch_head, cream, display, door, navy, shoe_rack, window_model
from diest_gables import bars, restore
from diest_junction import fabric, shell, shirt
from diest_spar import brick, gold, red, stone, white
from diest_terrace import table
from diest_west import (
    arc,
    balusters,
    blade,
    bottles,
    bow,
    cornice,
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
    text,
)

plan = json.loads((here.parents[2] / "shared/bondGallery.json").read_text())
pale = "e5d8c0"
warm = "be9b69"
granite = "898481"
sky = "288bcd"
blue = "0867ad"
wine = "a72e33"


def pier(x, w, h, col=stone):
    box(x, h / 2 - 0.155, 0.262, w, h + 0.31, 0.58, col)
    box(x, 0.133, 0.289, w + 0.05, 0.452, 0.575, lead)
    box(x, h - 0.16, 0.297, w + 0.065, 0.216, 0.588, col)


def rail(x, w, colours):
    box(x, 2.184, 0.262, w, 0.054, 0.041, iron)
    for i, dx in enumerate(row(w, len(colours))):
        rod((x + dx, 2.172, 0.271), (x + dx, 2.012, 0.261), 0.013, lead, 5)
        shirt(x + dx, 1.198, 0.271, colours[i])


def brick_upper(w, top):
    with finish("Brick"):
        box(0, (top + 3.625) / 2, 0.049, w, top - 3.625, 0.197, brick)
    for y in [4.23, 6.377, 7.648, 9.834, 11.06, 13.156]:
        box(0, y, 0.166, w, 0.129, 0.072, pale)
    cornice(w, top - 0.283)


def corner(w, h, side=False):
    # The shop facing the crossing was vacant. Its papered glass
    # continues onto the angled return without a second trade sign.
    brick_upper(w, h)
    n = 5 if side else 3
    box(0, 1.794, 0.016, w, 4.105, 0.122, lead)
    for i, x in enumerate(row(w, n)):
        width = w / n - 0.217
        if not side and i == 1:
            door(x, width, 3.575, iron)
        else:
            display(x, width, 3.57, iron)
            plane(x, 1.172, 0.331, width - 0.093, 2.26, "73766e")
            for a in sides:
                box(x + a * width * 0.266, 1.174, 0.346, 0.016, 2.241, 0.013, stone, a * 0.067)
        arch_head(x, width, 3.161, 0.28, 3.894, granite)
        pier(x - width / 2 - 0.108, 0.214, 3.74, granite)
    pier(w / 2 - 0.101, 0.197, 3.74, granite)
    box(0, 3.81, 0.26, w, 0.29, 0.675, stone)
    for i, x in enumerate(row(w, n)):
        for y in [5.676, 9.15, 12.41]:
            sash(x, y, 1.21, 2.01, 2, 1, white)
        if i == (n - 1 if side else 0):
            box(x, 4.058, 0.48, 2.12, 0.238, 0.928, limestone)
            balusters(x, 4.262, 2.118, 0.827)
    if not side:
        text("63", -w / 2 + 0.116, 1.774, 0.572, 0.164, 0.1, ink)


def bellerose(w, h):
    brick_upper(w, h)
    # The room is offset 0.920 m towards the corner. Three of these
    # arches are open to its windows and doorway. The last is a shoe case.
    edges = [-w / 2, -1.944, 0.237, 3.053, w / 2]
    for i, (l, r) in enumerate(pairwise(edges)):
        span = r - l - 0.29
        x = (l + r) / 2
        if i == 3:
            display(x, span + 0.16, 3.356, iron, True)
            shoe_rack(x, span - 0.071, True)
            text("Bellerose", x, 2.534, 0.523, 0.845, 0.152, white)
        else:
            plane(x, 3.039, 0.365, span + 0.09, 0.841, "373936")
            for dx in row(span, 5):
                plane(x + dx, 3.026, 0.381, 0.017, 0.683, warm)
        arch_head(x, span, 2.865, 0.346, 3.801, stone)
        disc(x, 3.512, 0.559, 0.122, granite)
    for x in edges:
        pier(x, 0.29, 3.774, stone)
    box(0, 3.764, 0.237, w, 0.187, 0.624, granite)
    for x in [-3.578, -0.864, 1.62, 4.192]:
        for y in [5.587, 9.165, 12.839]:
            if y < 6 and x in (-3.578, 1.62):
                continue
            sash(x, y, 1.375, 2.054, 2, 1, white)
            arc(x, y + 1.01, 0.31, 0.745, 0.589, 0.124, limestone)
            disc(x, y + 1.623, 0.327, 0.099, pale)
    start = len(vertices)
    bow(4.767, 3.944, 3.352, True, rail=False)
    move(start, -3.578, 0, 0.139)
    balusters(-3.578, 7.426, 2.88, 0.925)
    box(1.62, 5.632, 0.374, 2.182, 3.451, 0.699, pale)
    sash(1.62, 5.712, 1.685, 2.388, 2, 1, white, 0.759)
    for y in [3.914, 7.381]:
        box(1.62, y, 0.416, 2.418, 0.236, 0.941, stone)
    bars(1.62, 7.506, 2.238, 0.835)


def hm(w, h):
    shell(w, h, pale, 4.767, False, 4.323, stone)
    step = w / 6
    for i, x in enumerate(row(w, 6)):
        if i >= 4:
            door(x, step - 0.276, 4.31, iron)
        else:
            display(x, step - 0.301, 4.307, white, True)
            if i < 2:
                rail(x, 2.274, [cream, navy, wine, stone])
            else:
                plane(x, 2.123, 0.111, step - 0.411, 4.047, white)
                window_model(x, 0.29, cream if i == 2 else ink, iron, True)
        pier(x - step / 2, 0.345, 4.461, pale)
    pier(w / 2 - 0.168, 0.336, 4.461)
    for j in range(3):
        y = 5.228 + (j + 0.5) * (h - 5.668) / 3
        for i, x in enumerate(row(w, 9)):
            sash(x, y, 1.054 if j else 1.231, 2.617 if j else 2.013, 1, 0, lead)
            box(x, y + 1.38, 0.198, 1.422, 0.122, 0.201, stone)
            if j:
                bars(x, y - 1.339, 1.275, 0.392, 0.412)
            if i % 3 == 0:
                box(x - 0.814, y, 0.175, 0.297, (h - 5.668) / 3, 0.329, limestone)
    for y in (4.842, 9.371, h - 0.542):
        box(0, y, 0.216, w, 0.291, 0.539, limestone)
    box(0, 9.327, 0.518, 6.719, 0.319, 1.032, stone)
    railing(0, 9.543, 6.689, 1.018)
    text("H&M", step * 2, 4.336, 0.63, 1.956, 0.78, "bf1929")
    blade(step * 2, 6.261, 1.327, 0.696, pale, "H&M", red)


def bay(w, h):
    shell(w, h, "e4dfd9", 4.467, False, 3.734, pale)
    for i, x in enumerate(row(w, 3)):
        if i == 1:
            door(x, 1.966, 3.741, iron)
        else:
            display(x, 2.913, 3.741, white, True)
            window_model(x, 0.313, navy, warm)
        pier(x - w / 6, 0.285, 4.079)
    pier(w / 2 - 0.124, 0.247, 4.079)
    for x in row(w, 3):
        for y in (6.427, 10.447):
            if y < 7 and abs(x) < 1:
                continue
            sash(x, y, 1.679, 2.391, 2, 1, lead)
            bars(x, y - 1.227, 1.815)
    box(0, 6.378, 0.506, 3.022, 4.08, 0.942, limestone)
    sash(0, 6.532, 2.527, 2.64, 3, 1, white, 0.988)
    for y in (4.501, 8.48):
        box(0, y, 0.585, 3.445, 0.267, 1.177, stone)
        railing(0, y + 0.142, 3.404, 1.136)


def ca(w, h):
    top = max(h, 13.691)
    restore(w, h, top, pale, 10.43)
    shell(w, top, pale, 6.108, False, 5.755, limestone)
    for i, x in enumerate(row(13.75, 5)):
        if i == 2:
            door(x, 2.733, 3.376, iron)
        else:
            display(x, 2.75, 5.722, iron)
            if i == 1 or i == 3:
                rail(x, 2.219, [cream, wine, navy, warm])
            else:
                window_model(x, 0.251, cream if i == 0 else red, navy, True)
    # Continuous transom over the recessed double doors.
    with finish("Glas"):
        plane(0, 4.496, 0.496, 2.748, 2.327, "99afbc")
    plane(0, 4.496, 0.079, 2.759, 2.382, "655039")
    box(0, 3.342, 0.515, 13.78, 0.086, 0.129, ink)
    box(0, 5.885, 0.867, 16.773, 0.336, 1.836, stone)
    box(0, 6.109, 0.913, 16.922, 0.162, 1.984, pale)
    text("C&A", 0, 4.687, 0.562, 1.632, 0.736, white)
    for side in sides:
        x = side * 8.784
        pier(side * 7.376, 1.002, 6.008, pale)
        pier(side * 10.329, 1.213, 6.008, pale)
        display(x, 1.862, 3.091, lead, True)
        window_model(x, 0.268, navy, stone)
        blade(side * 7.141, 4.605, 1.316, 0.896, ink, "C&A")
        rod((side * 7.261, 6.18, 1.875), (side * 5.89, 8.205, 0.239), 0.023, lead)
        box(x, 4.35, 0.295, 1.922, 2.643, 0.52, pale)
        for y in [4.685, 8.197, 11.917]:
            for dx in [-0.422, 0, 0.422]:
                plane(x + dx, y, 0.575 if y < 5 else 0.21, 0.156, 1.745, iron)
    for x in row(11.401, 3):
        for y in [8.207, 11.573]:
            sash(x, y, 2.076, 1.898, 3, 0, lead)
            bars(x, y - 0.89, 2.159, 0.38, 0.414)
    for x in row(w, 12):
        plane(x, 9.875, 0.142, 0.017, 7.272, "c3af8c")


def menu(x, y, width):
    # Small plates, a paper tray and the prices below the counter.
    plane(x, y, 0.533, width, 0.87, ink)
    for j, u in enumerate(row(width, 3)):
        disc(x + u, y + 0.051, 0.538, 0.197, limestone)
        disc(x + u, y + 0.051, 0.544, 0.157, [warm, red, "8a4c31"][j])
        for a in range(5):
            box(x + u + 0.037 * (a - 2), y + 0.061, 0.554, 0.022, 0.184, 0.014, gold, a * 0.123)
        plane(x + u, y - 0.232, 0.549, 0.287, 0.046, pale)


def lione(w, h):
    shell(w, h, white, 3.236, False, 2.894, white)
    for x in [-2.594, 0.82]:
        display(x, 1.984, 2.878, lead, True)
        menu(x, 0.603, 1.895)
        text("Chez Lione", x, 1.657, 0.541, 1.266, 0.193, white)
        for j in range(3):
            plane(x, 2.096 + 0.146 * j, 0.55, 0.875 - 0.13 * j, 0.023, cream)
    door(-0.887, 1.432, 2.906, warm)
    box(-0.887, 2.967, 0.537, 2.389, 0.94, 0.198, ink)
    text("Chez Lione", -0.887, 3.019, 0.645, 1.936, 0.281, gold)
    text("LEUVEN", -0.887, 2.746, 0.645, 0.734, 0.084, cream)
    pier(2.184, 0.744, 3.09, white)
    door(3.094, 1.076, 2.761, stone)
    for x in [-w / 2 + 0.152, -1.691, -0.083, w / 2 - 0.128]:
        pier(x, 0.218, 3.135, white)
    for y in row(h - 3.667, 4):
        for x, span in [(-1.986, 2.427), (0.165, 0.459), (2.203, 1.452)]:
            v = (h + 3.015) / 2 + y
            sash(x, v, span, 1.827, 1 if span < 1.6 else 2, 0, warm)
            for a in sides:
                box(x + a * (span / 2 + 0.115), v, 0.217, 0.138, 2.125, 0.385, white)
    for i, x, d, _, top in plan["stands"]:
        if i != 6:
            continue
        for side in sides:
            box(x, top / 2, d + side * 0.137, 0.55, top, 0.061, iron)
        text("MENU", x, 0.818, d + 0.177, 0.428, 0.121, pale)
        for j in range(5):
            plane(x, 0.302 + j * 0.082, d + 0.179, 0.284, 0.023, cream)


def caroll(w, h):
    shell(w, h, "adaca6", 3.943, False, 3.273, "524e4b")
    door(-3.123, 1.043, 2.947, lead)
    pier(-2.39, 0.404, 3.921, granite)
    pier(-3.714, 0.235, 3.93, stone)
    door(0.533, 1.31, 3.265, warm)
    for x, span, c in [(-1.156, 2.075, pale), (2.421, 2.468, "ecd88b")]:
        display(x, span, 3.26, warm, True)
        window_model(x, 0.28, c, cream, True)
    pier(3.708, 0.22, 3.452, granite)
    text("CAROLL", 0.565, 3.604, 0.535, 2.462, 0.328, white)
    for x in sides:
        box(x * (w / 2 - 0.216), h / 2 + 2, 0.16, 0.422, h - 4, 0.117, brick)
    for j in range(3):
        y = 4.042 + (h - 4.684) * (j + 0.5) / 3
        for x in row(5.731, 3):
            sash(x, y, 1.309, 2.194, 2, 0, iron)
            bars(x, y - 1.11, 1.451, 0.382, 0.676 if j == 0 else 0.233)
        box(0, y - 1.306, 0.21, 6.284, 0.134, 0.218, stone)
    for x in row(6.245, 14):
        box(x, h - 0.471, 0.294, 0.164, 0.347, 0.378, limestone)


def supermarket(w, h):
    top = 11.954
    restore(w, h, top, brick, 9.7)
    shell(w, top, brick, 4.218, True, 3.414, lead)
    door(-0.224, 3.88, 3.379, ink)
    for side in sides:
        x = side * 6.082
        door(x, 2.04, 3.326, iron)
        for j in sides:
            display(x + j * 2.013, 1.96, 3.346, iron)
            if side < 0:
                bottles(x + j * 2.013, 1.62)
            else:
                plane(x + j * 2.013, 1.563, 0.394, 1.683, 2.537, "c86431")
                text("BASIC-FIT", x + j * 2.013, 1.847, 0.403, 1.381, 0.211, white)
        pier(side * 2.814, 1.448, 3.717, ink)
        pier(side * 9.382, 0.628, 4.078, brick)
        # Chamfered brick bays with black balcony bars.
        with finish("Brick"):
            box(x, 7.779, 0.398, 3.519, 7.24, 0.829, brick)
        for j in sides:
            start = len(vertices)
            box(0, 7.82, 0.024, 1.05, 7.04, 0.132, brick)
            sash(0, 5.807, 0.879, 2.634, 1, 0, lead, 0.149)
            move(start, x + j * 2.136, 0, 0.435, j * pi / 4)
        sash(x, 5.815, 3.221, 2.63, 3, 0, lead, 0.884)
        bars(x, 4.472, 3.341, 1.074, 0.656)
        box(x, 11.282, 0.537, 3.765, 0.287, 0.893, pale)
        blade(x, 8.26, 1.299, 2.05, blue, "ah", white)
    box(0, 3.888, 0.563, w + 0.13, 0.783, 1.187, "373939")
    box(0, 6.349, 0.208, 7.609, 4.268, 0.372, limestone)
    sash(0, 6.204, 6.647, 3.857, 5, 0, lead, 0.427)
    arc(0, 7.706, 0.559, 3.34, 0.414, 0.123, granite)
    plane(0, 6.089, 0.546, 2.29, 1.017, iron)
    text("ah Albert Heijn", -0.224, 3.181, 1.196, 4.498, 0.552, sky)
    text("BASIC-FIT", 6.031, 3.186, 0.585, 2.827, 0.378, "ed7023")
    for i, x, d, _, _ in plan["stands"]:
        if i != 8:
            continue
        box(x, 0.531, d, 0.591, 1.077, 0.441, lead)
        plane(x, 0.613, d + 0.228, 0.537, 0.81, sky)
        disc(x, 0.718, d + 0.232, 0.18, gold)


def parasol(x, d):
    rod((x, -0.08, d), (x, 2.914, d), 0.044, lead, 9)
    points = [(x + a * 1.626, 2.297, d + b * 1.108) for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    for i, p in enumerate(points):
        q = points[(i + 1) % 4]
        fabric([p, q, (x, 2.935, d)], [(0, 1, 2)], cream)
        fabric([p, q, (q[0], 2.103, q[2]), (p[0], 2.103, p[2])], [(0, 1, 2, 3)], white)
        rod(p, (x, 2.739, d), 0.019, stone)
    text("LEUVEN", x, 2.199, d + 1.119, 0.825, 0.107, wine)


def pub(w, h):
    shell(w, h, warm, 4.276, False, 3.269, ink)
    for a in sides:
        pier(a * (w / 2 - 0.228), 0.45, 4.269, warm)
        display(a * 2.193, 2.978, 3.227, ink)
        bottles(a * 2.206, 1.583)
        plane(a * 2.192, 2.732, 0.511, 2.887, 0.052, warm)
        disc(a * 3.34, 3.762, 0.593, 0.269, iron)
    door(0.012, 1.426, 3.29, ink)
    plane(0, 3.765, 0.543, w - 0.946, 0.768, cream)
    text("DE LEIVESE TON", 0, 3.756, 0.569, 5.438, 0.448, "292428")
    for x in row(6.75, 6):
        sash(x, 6.302, 0.816, 2.851, 1, 0, white)
        box(x, 4.518, 0.312, 1.035, 0.311, 0.148, sand)
    balusters(0, 4.288, w - 1.19, 0.448)
    box(0, 9.83, 0.177, w - 1.144, 3.116, 0.37, stone)
    for x in row(6.319, 3):
        sash(x, 9.903, 1.632, 2.259, 2, 1, white, 0.396)
    box(0, 8.524, 0.438, 6.571, 0.255, 1.133, limestone)
    railing(0, 8.662, 6.453, 0.952)
    for x in sides:
        box(x * (w / 2 - 0.29), 8.163, 0.223, 0.48, h - 4.648, 0.334, warm)
    for x in plan["tables"]:
        table(x, 1.56, 0)
    for i, x, d, _, _ in plan["stands"]:
        if i == 9:
            parasol(x, d)


def you(w, h, side=False):
    # The tile still has the old low roof. The top storey steps up
    # towards Nike, then turns the corner onto Jan Stasstraat.
    top = 15.338
    restore(w, h, top, pale, 6.369 if side else 11.761)
    shell(w, top, pale, 5.212, False, 4.676, granite)
    n = 2 if side else 8
    for i, x in enumerate(row(w, n)):
        post = w / n
        pier(x - post * 0.5, 0.549, 4.941, granite)
        if not side and i in (1, 2, 5):
            door(x, post - 0.561, 4.634, warm if i < 3 else lead)
            if i < 3:
                text("STRADIVARIUS", x, 2.978, 0.426, 2.919, 0.328, white)
                box(x, 2.668, 0.281, post - 0.578, 0.061, 0.335, warm)
            else:
                # The white check mark is suspended in the entrance glass.
                pts = [
                    (-1.164, 0.106),
                    (-1.256, -0.159),
                    (-1.229, -0.363),
                    (-1.091, -0.483),
                    (-0.841, -0.531),
                    (-0.57, -0.472),
                    (1.307, 0.347),
                    (-0.671, -0.118),
                    (-0.973, -0.123),
                    (-1.098, -0.041),
                ]
                with finish("Counter"):
                    add([(x + a, 3.368 + b, 0.527) for a, b in pts], [list(range(len(pts)))], white)
        else:
            display(x, post - 0.541, 4.629, lead)
            if side or i == 6:
                shoe_rack(x, 2.355, True)
            else:
                for a in sides:
                    window_model(x + a * 0.57, 0.269, cream if i == 0 else navy, ink)
        for j in range(3):
            y = 6.757 + j * 3.056
            for a in sides:
                u = x + a * post / 4
                if j == 2 and i < 5 and not side:
                    plane(u, y + 0.364, 0.164, 1.314, 0.664, iron)
                    continue
                span = post * 0.34 if i < 5 else post * 0.38
                box(u, y, 0.161, span + 0.174, 2.418, 0.116, stone)
                plane(u, y, 0.228, span, 2.308, "426089")
                plane(u, y - 1.159, 0.24, span, 0.067, lead)
                plane(u, y + 0.716, 0.233, span, 0.029, "536e92")
                plane(u - span * 0.48, y, 0.235, 0.036, 2.307, ink)
        if i < 5 and not side:
            box(x, 11.551, 0.375, post, 0.195, 0.698, pale)
    pier(w / 2 - 0.186, 0.364, 4.921, granite)
    if not side:
        box(3.887, 10.32, 0.195, 0.416, 10.007, 0.373, pale)
        # One set of glazing and two doorways occupy the adjacent unit.
        for x in [-9.707, -5.813]:
            box(x, 2.132, 0.297, 0.068, 4.19, 0.148, warm)
        text("S", -13.59, 3.416, 0.517, 0.727, 0.831, white)


if __name__ == "__main__":
    builders = (
        lambda w, h: corner(w, h, True),
        corner,
        bellerose,
        hm,
        bay,
        ca,
        lione,
        caroll,
        supermarket,
        pub,
        you,
        lambda w, h: you(w, h, True),
    )
    for build, (_, _, a, b, u, d, grade, top) in zip(builders, plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("BondGallery")
