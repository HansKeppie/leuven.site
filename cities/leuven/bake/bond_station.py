"""Bondgenotenlaan 75–101 and the three stone arches at 80, April 2026.

The individual widths follow baked wall ends. Grade is sampled on the walk
beside each one. The forecourt props share their centres with the walking grid.
"""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import box, oval, rod
from bond_gallery import pier, rail
from diest_fashion import (
    arch_head,
    cream,
    display,
    door,
    dormer,
    navy,
    slate,
    window_model,
)
from diest_gables import bars, restore, steps
from diest_junction import products, shell
from diest_spar import brick, gold, oak, red, stone, white
from diest_west import (
    arc,
    balusters,
    blade,
    cornice,
    disc,
    elevation,
    export,
    finish,
    ink,
    iron,
    lead,
    limestone,
    phones,
    plane,
    railing,
    row,
    sand,
    sash,
    silver,
    text,
)

plan = json.loads((here.parents[2] / "shared/bondStation.json").read_text())
sides = (-1, 1)
pale = "e5dfd3"
rose = "ba7463"
peach = "edb3a5"
blue = "235493"
brown = "573525"


def ledge(x, y, w, stonework=False):
    box(x, y, 0.514, w, 0.16, 0.9, limestone)
    for side in sides:
        u = x + side * (w / 2 - 0.226)
        for j in range(3):
            box(u, y - 0.163 - j * 0.142, 0.38 - j * 0.044, 0.254 - 0.025 * j, 0.172, 0.646 - j * 0.145, sand)
        box(x + side * (w / 2 - 0.045), y + 0.355, 0.55, 0.055, 0.668, 0.77, stone if stonework else ink)
    if stonework:
        balusters(x, y + 0.107, w - 0.075, 0.897)
    else:
        railing(x, y + 0.1, w - 0.077, 0.895)


def house(w, h, colour, base, head, band, *, masonry=False, eave=None):
    top = eave or h
    restore(w, h, top, colour)
    shell(w, top, colour, base, masonry, head, band)
    for s in sides:
        pier(s * (w / 2 - 0.114), 0.211, base, band)


def lights(w, h, base, count, levels=2, rounded=False, guards=False):
    step = (h - base - 0.44) / levels
    span = (w - 0.386) / count
    for j in range(levels):
        y = base + (j + 0.47) * step
        height = min(3.08, step * (0.68 if j == 0 else 0.59))
        width = min(1.63, span * 0.64)
        for x in row(w - 0.386, count):
            sash(x, y, width, height, 2, 1 if j == 0 else 0, white)
            if rounded:
                arc(x, y + height / 2, 0.328, width * 0.5, 0.236, 0.13, limestone)
                box(x, y + height / 2 + 0.24, 0.315, 0.184, 0.314, 0.142, sand)
            if guards and j == 0:
                railing(x, y - height / 2, width + 0.068, 0.415)


def strip(x, y, w, h, n, frame=white, curtains=False):
    box(x, y, 0.212, w + 0.172, h + 0.168, 0.168, frame)
    for j, dx in enumerate(row(w, n)):
        plane(x + dx, y, 0.302, w / n - 0.051, h, "425466" if j % 2 else "36404c")
        if curtains:
            for a in row(w / n - 0.065, 5):
                plane(x + dx + a, y - 0.032, 0.313, (w / n - 0.065) * 0.182, h - 0.092, cream if j % 3 else sand)
    box(x, y - h / 2 - 0.104, 0.265, w + 0.34, 0.102, 0.201, stone)


def vent(x, w):
    box(x, 0.307, 0.456, w, 0.678, 0.29, stone)
    plane(x, 0.323, 0.609, w * 0.65, 0.331, iron)
    bars(x, 0.151, w * 0.65, 0.621, 0.321)


def west(w, h):
    house(w, h, pale, 4.413, 3.719, pale)
    lights(w, h, 4.413, 3, guards=True)
    ledge(0, 4.661, 2.453)
    for x in row(w - 0.444, 3):
        display(x, (w - 0.484) / 3, 3.722, white, True)
        box(x, 3.052, 0.458, (w - 0.44) / 3, 0.136, 0.204, white)
    rail(-2.44, 1.966, [cream, peach, white, navy])
    window_model(2.396, 0.25, white, stone)
    for s in sides:
        pier(s * 1.217, 0.246, 3.764, pale)


def zara(w, h):
    house(w, h, brick, 4.354, 3.71, pale, masonry=True)
    lights(w, h, 4.354, 3, guards=True)
    for x, c in [(-1.312, white), (-0.033, red)]:
        display(x, 1.218, 3.727, white, True)
        vent(x, 1.29)
        window_model(x, 0.771, c, cream)
    door(1.22, 1.137, 3.713, brown)
    for a in (-1.84, -0.684, 0.612, 1.86):
        box(a, 1.838, 0.411, 0.159, 3.83, 0.327, pale)
    for s in sides:
        for i in range(4):
            box(1.22 + s * 0.477, 1.86, 0.218 + i * 0.083, 0.032, 3.689, 0.027, oak)
    text("ZARA", 1.22, 3.988, 0.545, 0.977, 0.242, iron)
    for y in (3.77, 4.217):
        plane(0, y, 0.531, w - 0.398, 0.018, stone)


def arches(w, h):
    house(w, h, pale, 4.458, 3.946, pale)
    lights(w, h, 4.458, 3)
    ledge(0, 4.528, 1.784)
    for j, x in enumerate(row(w - 0.484, 3)):
        display(x, 1.504, 3.916, white, True)
        arch_head(x, 1.42, 2.849, 0.961, 4.176, pale)
        window_model(x, 0.398, [cream, white, "bcc4c4"][j], white, True)
        box(x, 0.186, 0.397, 1.513, 0.438, 0.364, pale)


def owl(w, h):
    house(w, h, brick, 4.591, 4.22, limestone, masonry=True)
    for x, n in [(-1.312, 1), (0.858, 2)]:
        for level in range(2):
            y = 6.851 + level * 4.143
            sash(x, y, n * 1.008, 2.636, 2 * n, 0, cream)
            box(x, y + 1.456, 0.245, n * 1.045 + 0.31, 0.224, 0.205, sand)
    for y in (5.825, 8.212, 9.992, 12.41):
        box(0, y, 0.147, w, 0.134, 0.036, limestone)
    for x in (-2.184, -0.461, 2.168):
        box(x, 8.818, 0.181, 0.194, 8.442, 0.188, brick)
    steps(0.733, 13.119, 2.94, 3.714, 5, brick)
    sash(0.733, 14.028, 1.072, 1.295)
    ledge(0.825, 4.477, 2.969, True)
    door(-1.441, 1.385, 3.971, iron)
    arch_head(-1.441, 1.428, 3.233, 0.789, 4.288, pale)
    disc(-1.441, 3.52, 0.245, 0.37, gold)
    disc(-1.441, 3.52, 0.249, 0.335, brown)
    for s in sides:
        disc(-1.441 + s * 0.115, 3.584, 0.253, 0.083, gold)
        disc(-1.441 + s * 0.115, 3.584, 0.258, 0.049, ink)
        rod((-1.441 + s * 0.239, 3.71, 0.26), (-1.441 + s * 0.295, 3.829, 0.26), 0.022, gold)
    display(0.818, 2.895, 4.127, white, True)
    arch_head(0.818, 2.863, 3.071, 0.978, 4.334, pale)
    for dx in sides:
        window_model(0.818 + dx * 0.545, 0.268, cream, white)
    box(0.818, 3.073, 0.509, 2.879, 0.075, 0.066, white)
    box(-0.655, 3.55, 0.314, 0.322, 1.346, 0.313, pale)
    for x in (-0.41, 0.331, 1.324):
        box(x, 1.62, 0.488, 0.077, 3.1, 0.057, white)


def timber(w, h):
    house(w, h, white, 4.274, 3.377, oak)
    lights(w, h, 4.274, 4, rounded=True)
    ledge(0, 4.546, 3.391, True)
    for x in row(w - 0.62, 5):
        box(x, 8.631, 0.208, 0.387, 8.59, 0.131, pale)
        box(x, 12.785, 0.274, 0.689, 0.269, 0.226, limestone)
    for x, span in ((-3.347, 1.621), (-1.115, 1.352), (2.741, 3.837)):
        display(x, span, 3.405, oak, True)
        box(x, 0.25, 0.473, span, 0.712, 0.178, iron)
        box(x, 2.418, 0.501, span, 0.067, 0.067, oak)
        for u in row(span, round(span / 0.733)):
            box(x + u - 0.3, 1.89, 0.508, 0.059, 3.039, 0.072, oak)
            plane(x + u, 2.742, 0.34, 0.572, 0.451, cream)
            oval(x + u, 2.737, 0.36, 0.19, 0.147, 0.024, rose, 8)
    door(0.166, 1.262, 3.307, oak)
    for x, span in ((-4.447, 0.53), (-2.163, 0.742), (0.777, 0.11), (4.59, 0.374)):
        pier(x, span, 3.544, stone)
    for j in range(4):
        box(0, 3.503 + 0.196 * j, 0.371, w - 0.357, 0.097, 0.402, oak if j % 2 == 0 else iron)


def cajephi(w, h):
    # The existing Cajephi mesh occupies the whole first arch, including
    # its own door, stock, transom and projecting sign. Keep that bay empty.
    with finish("Brick"):
        box(0, (h + 4.021) / 2, 0.023, w, h - 4.021, 0.21, brick)
    cornice(w, h - 0.24)
    box(1.916, 3.636, 0.237, w - 3.832, 0.965, 0.561, pale)
    box(1.916, 1.396, -0.057, w - 3.832, 3.628, 0.243, ink)
    lights(w, h, 7.263, 3, rounded=True)
    for y in (7.224, 10.761, 13.596):
        box(0, y, 0.156, w, 0.168, 0.093, pale)
    for x, r in ((-3.02, 3.359), (0, 1.917), (3.02, 3.359)):
        sash(x, 5.301, r, 2.394, 3)
        arc(x, 6.491, 0.336, r * 0.5, 0.641, 0.132, pale)
        for s in sides:
            box(x + s * (r / 2 + 0.116), 3.37, 0.28, 0.211, 7.552, 0.526, pale)
    door(0, 1.905, 3.201, iron)
    for y in row(3.112, 15):
        box(0, 1.652 + y, 0.43, 1.911, 0.031, 0.034, silver)
    bars(0, 0.098, 1.893, 0.424, 3.083)
    display(2.448, 2.305, 3.152, brown)
    door(4.146, 1.062, 3.152, brown)
    box(3.018, 3.617, 0.526, 3.216, 0.885, 0.076, "d89853")
    text("Doka", 3.018, 3.744, 0.58, 1.91, 0.384, white)
    text("Bubble tea · Coffee · Snack", 3.018, 3.343, 0.58, 2.954, 0.126, white)
    for x in row(2.022, 5):
        box(x + 2.448, 1.925, 0.254, 0.23, 0.326, 0.124, cream)
        rod((x + 2.448, 2.061, 0.293), (x + 2.502, 2.219, 0.293), 0.018, red)
        disc(x + 2.448, 1.897, 0.325, 0.061, oak)


def belgica(w, h):
    pink = "b62961"
    house(w, h, pale, 3.966, 3.241, pink, eave=10.283)
    for y in (5.497, 8.52):
        strip(0, y, 3.608, 1.694, 3, iron, True)
    door(0, 1.378, 3.19, iron)
    for s in sides:
        display(s * 1.58, 1.72, 3.19, iron)
        plane(s * 1.58, 1.391, 0.398, 1.521, 2.673, pale if s < 0 else "752346")
    text("BELGICA", 0.339, 3.73, 0.54, 2.535, 0.323, white)
    text("DIENSTENCHEQUES", 0.336, 3.436, 0.54, 2.533, 0.139, white)
    for s in sides:
        box(-1.509 + s * 0.147, 3.691, 0.552, 0.417, 0.093, 0.041, white, -s * 0.631)
    disc(-1.509, 3.522, 0.543, 0.124, white)


def beximp(w, h):
    # The tile roof sits at the fascia. Close both ends of the two restored
    # storeys and put back the projecting flat cap.
    house(w, h, "ae6751", 4.078, 3.37, iron, masonry=True, eave=10.332)
    for y in (5.639, 8.577):
        for x in row(w - 0.682, 3):
            strip(x, y, 0.986, 1.854, 1, pale)
            plane(x, y + 0.427, 0.333, 1.02, 0.054, stone)
            for s in sides:
                box(x + s * 0.505, y, 0.344, 0.05, 1.89, 0.058, stone)
    box(0, 10.146, 0.318, w, 0.241, 0.984, pale)
    for x, span in ((-0.826, 2.942), (1.997, 0.631)):
        display(x, span, 3.397, iron, True)
    door(1.19, 1.035, 3.362, iron)
    for j, c in enumerate(["457bb9", peach, cream]):
        window_model(-1.865 + j, 0.243, c, navy if j == 0 else "8a624b", j == 1)
    rail(1.997, 0.589, [blue])
    for y in (3.413, 4.039):
        box(0, y, 0.49, w - 0.211, 0.057, 0.127, pale)
    text("BEXIMP", 0, 3.738, 0.544, 1.672, 0.412, white)


def bread(x, w):
    for j in range(3):
        y = 0.463 + 0.337 * j
        box(x, y, 0.263, w, 0.055, 0.345, oak)
        for u in row(w - 0.163, max(1, int(w / 0.36))):
            oval(x + u, y + 0.119, 0.297, 0.16, 0.086, 0.099, [gold, "b57734", "d09858"][j], 7)
            for s in sides:
                box(x + u + s * 0.044, y + 0.158, 0.389, 0.021, 0.081, 0.013, cream, -0.45)


def piccolo(w, h):
    house(w, h, brick, 4.135, 3.236, ink, masonry=True)
    for y in (6.012, 9.273):
        strip(0, y, 5.366, 2.113, 5, white, True)
    # The top flat is stepped back beyond the broad white lintel.
    box(0, 11.306, 0.282, w, 0.345, 0.739, pale)
    strip(0, 12.895, 4.548, 1.771, 4, iron)
    bars(0, 11.672, 4.713, 0.571)
    display(-2.234, 1.417, 3.226, iron)
    door(-1.08, 1.109, 3.186, iron)
    display(0.785, 2.576, 3.233, iron, True)
    bread(0.781, 2.409)
    for j, label in enumerate(["BROODJES", "PANINI", "SALADES"]):
        text(label, -2.262, 2.407 - 0.464 * j, 0.515, 1.018, 0.132, white)
    box(2.518, 1.489, 0.232, 0.923, 3.496, 0.385, slate)
    plane(2.52, 1.159, 0.435, 0.774, 2.422, ink)
    plane(2.531, 1.879, 0.462, 0.232, 0.247, sand)
    for x, t in ((-2.091, "LUNCH BAR"), (2.031, "SANDWICH BAR")):
        text(t, x, 3.653, 0.541, 1.537, 0.174, white)
    text("Piccolo", 0, 3.63, 0.559, 1.526, 0.347, white)
    text("LEUVEN", 0, 3.938, 0.549, 0.805, 0.104, white)
    box(0.038, 3.413, 0.547, 1.536, 0.027, 0.037, cream, 0.048)
    for y in (3.136, 3.239):
        box(0, y, 0.451, w, 0.064, 0.276, pale)


def asmin(w, h):
    house(w, h, brick, 3.48, 2.901, ink, masonry=True)
    for j in range(3):
        y = 5.068 + 3.161 * j
        strip(0, y, 4.865, 1.775, 3, pale)
        plane(0, y, 0.326, 2.639, 1.744, slate)
    text("ASMIN BAKKERIJ", -0.336, 3.201, 0.543, 3.955, 0.263, white)
    door(-2.254, 1.058, 2.865, lead)
    display(-0.114, 3.146, 2.89, iron, True)
    bread(-0.108, 2.887)
    door(2.069, 1.174, 2.885, iron)


def mero(w, h):
    house(w, h, pale, 4.036, 3.237, iron)
    for j in range(4):
        y = 5.462 + 2.903 * j
        strip(-2.007, y, 4.88, 1.716, 5, oak, j == 0)
        # Shadowed side wall and short returns inside each right-hand loggia.
        box(2.54, y, 0.172, 4.021, 1.864, 0.076, brown)
        plane(2.464, y, 0.22, 3.557, 1.782, "37302d")
        for a in range(3):
            plane(1.596 + 0.862 * a, y, 0.236, 0.803, 1.648, "575759")
        for s in sides:
            box(2.54 + s * 2.013, y, 0.278, 0.139, 1.782, 0.357, cream)
        box(0.013, y - 0.929, 0.293, w, 0.167, 0.393, pale)
        box(2.51, y - 0.659, 0.334, 4.07, 0.052, 0.054, oak)
        box(0, y + 0.942, 0.288, w, 0.167, 0.404, pale)
    text("marie méro", -3.371, 3.713, 0.549, 2.058, 0.257, white)
    box(-4.167, 3.501, 0.532, 0.414, 0.034, 0.032, gold)
    door(-3.29, 2.741, 3.226, white)
    display(1.384, 6.602, 3.246, white, True)
    for i, c in enumerate((cream, peach, red, white, "c97873", cream)):
        window_model(-1.447 + i * 0.855, 0.233, c, white, i % 2 == 1)
    box(3.683, 1.672, 0.285, 1.133, 2.631, 0.058, navy)
    plane(3.683, 1.622, 0.328, 1.012, 2.364, "738085")
    text("marie méro", 3.685, 2.61, 0.339, 0.826, 0.139, cream)
    for x in (0, 2.511):
        box(x, 1.64, 0.498, 0.027, 3.171, 0.027, silver)


def curved_rail(x, y, w):
    # The two guard rails follow the bow of the stone floor at number 95.
    for i in range(22):

        def at(k, dy):
            a = k / 22
            return (x + w * (a - 0.5), y + dy, 0.435 + 0.533 * sin(a * pi))

        for t in (0, 0.707):
            rod(at(i, t), at(i + 1, t), 0.028, iron, 5)
        rod(at(i, 0), at(i, 0.707), 0.018, iron, 5)
        a, b = at(i, -0.079), at(i + 1, -0.079)
        box((a[0] + b[0]) / 2, y - 0.086, (a[2] + b[2]) / 4, w / 22 + 0.002, 0.17, (a[2] + b[2]) / 2, limestone)
    for u in row(w - 0.227, 9):
        arc(x + u, y + 0.263, 0.442 + 0.533 * cos(u * pi / w), 0.22, 0.264, 0.039, iron)


def kruidvat(w, h):
    house(w, h, "e4cfb3", 4.761, 4.033, limestone)
    lights(w, h, 4.761, 3, rounded=True)
    for y in (4.693, 8.703):
        curved_rail(0, y, 6.214)
    for x in (-1.382, 1.497):
        box(x, 3.536, 0.342, 0.478, 1.274, 0.284, limestone)
    for x, width in ((-2.318, 1.729), (0.094, 2.576), (2.435, 1.681)):
        if x == 0.094:
            door(0.87, 1.099, 3.165, iron)
            display(-0.437, 1.427, 3.139, iron)
            products(-0.437, 1.226, True)
        else:
            display(x, width, 3.977, iron)
            products(x, width, True)
        arch_head(x, width, 3.083, 0.939, 4.352, limestone)
        for j in range(7):
            yy = 3.149 + j * 0.126
            box(x, yy, 0.421, width * (1 - 0.013 * j * j), 0.118, 0.047, stone)
    box(0.106, 2.947, 0.524, 2.548, 0.493, 0.085, red)
    text("Kruidvat", 0.257, 2.954, 0.579, 1.904, 0.311, white)
    disc(-0.889, 2.954, 0.584, 0.193, white)
    text("K", -0.889, 2.952, 0.592, 0.22, 0.266, red)
    for s in sides:
        blade(s * 3.294, 4.329, 0.696, 0.825, red, "K")


def petits(w, h):
    house(w, h, brick, 4.59, 4.03, limestone, masonry=True)
    lights(w, h, 4.59, 3, rounded=True, guards=True)
    steps(-0.669, h - 0.201, 3.588, 2.597, 5, brick)
    sash(-0.669, h + 0.649, 1.022, 1.333)
    for y in (8.659, 12.681):
        box(0, y, 0.181, w, 0.16, 0.13, cream)
    ledge(-0.894, 4.459, 3.726, True)
    door(-1.43, 1.509, 3.289, iron)
    display(0.418, 2.073, 3.588, iron, True)
    rail(0.429, 1.875, [red, navy, gold, blue, peach])
    window_model(0.911, 0.244, cream, navy)
    arch_head(-0.765, 4.467, 3.116, 1.019, 4.441, cream)
    display(2.273, 1.251, 3.871, stone)
    rail(2.273, 1.078, [red, blue, navy])
    arch_head(2.273, 1.154, 3.283, 0.623, 4.297, pale)
    box(-0.712, 3.412, 0.536, 3.511, 0.618, 0.072, "bc7827")
    text("LES PETITS RIENS", -0.712, 3.481, 0.582, 3.098, 0.214, white)
    text("SPULLENHULP", -0.712, 3.244, 0.583, 1.543, 0.111, cream)
    blade(1.476, 3.773, 0.732, 0.711, gold, "P", brown)
    # The left reveal has a fan of coloured bands wrapping up from the sill.
    box(-2.575, 1.48, 0.278, 0.792, 3.023, 0.387, pale)
    for i, c in enumerate((rose, gold, blue, "3ba18a", "a06dba", "78a9cc")):
        box(-2.574, 0.428 + i * 0.232, 0.481, 0.773, 0.23, 0.023, c, 0.481)


def house99(w, h):
    house(w, h, white, 4.636, 4.039, pale)
    lights(w, h, 4.636, 3)
    ledge(0, 4.611, 3.631, True)
    for s in sides:
        x = s * 2.983
        box(x, 1.904, 0.245, 4.051, 4.328, 0.223, pale)
        for j in range(7):
            plane(x, 1.468 + 0.45 * j, 0.377, 3.124, 0.016, stone)
        sash(x, 2.416, 1.415, 3.033, 1, 0, stone, 0.372)
        box(x, 0.27, 0.249, 3.995, 1.14, 0.323, stone)
        for u in (-0.394, 0.394):
            box(s * 1.65 + u, 0.533, 0.427, 0.576, 0.341, 0.088, pale)
            plane(s * 1.65 + u, 0.586, 0.476, 0.401, 0.038, iron)
    box(0, 2.211, 0.219, 1.971, 3.766, 0.132, sand)
    for s in sides:
        box(s * 0.414, 2.089, 0.347, 0.797, 2.951, 0.17, white)
        for y in (1.393, 2.745):
            box(s * 0.411, y, 0.442, 0.608, 1.151, 0.06, pale)
            plane(s * 0.411, y, 0.477, 0.523, 1.061, white)
        box(s * 0.097, 2.061, 0.506, 0.063, 0.409, 0.062, brown)
    plane(0, 3.741, 0.366, 1.648, 0.36, slate)
    for i in range(5):
        box(0, 0.054 + i * 0.126, 0.26, 1.976, 0.128, 1.035 - i * 0.114, stone)


def belgafone(w, h):
    house(w, h, pale, 3.692, 2.772, iron)
    lights(w, h, 4.863, 2, levels=3)
    strip(0, 4.343, 5.723, 1.191, 3, white)
    bars(0, 3.826, 5.615, 0.493, 0.385)
    display(-2.423, 1.154, 2.825, iron)
    door(-1.25, 1.211, 2.804, iron)
    display(1.161, 3.557, 2.822, iron)
    phones(-2.423, 0.371, 1.027)
    phones(1.16, 0.332, 3.351)
    text("BELGAFONE", -0.273, 3.457, 0.539, 3.663, 0.352, white)
    text("GSM REPAIR", 2.512, 3.46, 0.539, 0.827, 0.128, white)
    disc(1.816, 3.448, 0.541, 0.192, "60934e")
    text("G", 1.824, 3.441, 0.554, 0.277, 0.244, white)
    for y, z in ((3.004, 0.542), (0.244, 0.519)):
        for mid, span in ((0, 6.073),) if y > 1 else ((-2.423, 1.12), (1.159, 3.524)):
            plane(mid, y, z, span, 0.398, "d37a33")
            for k, dx in enumerate(row(span - 0.163, int(span / 0.327))):
                box(mid + dx, y, z + 0.016, 0.184, 0.314, 0.029, ink, 0.218)
                box(mid + dx, y + 0.016, z + 0.037, 0.153, 0.245, 0.017, [blue, peach, lead, cream][k % 4], 0.218)


def elly(w, h):
    house(w, h, "8b5741", 4.514, 4.061, stone, masonry=True, eave=11.86)
    lights(w, 11.86, 4.514, 3, rounded=True)
    ledge(0, 4.543, 2.394, True)
    for x in row(w - 0.569, 3):
        dormer(x, 11.902, 1.384)
        if x > 1:
            door(2.14, 1.72, 4.024, brown)
        else:
            display(x, 1.724, 4.036, white, True)
            window_model(x, 0.429, cream if x < 0 else peach, white)
            for j in range(5):
                a = j * 2 * pi / 5
                oval(x + 0.295 + 0.171 * cos(a), 0.679 + 0.209 * sin(a), 0.528, 0.075, 0.105, 0.012, white, 8)
            disc(x + 0.295, 0.679, 0.546, 0.082, gold)
            arc(x, 2.676, 0.523, 0.64, 0.335, 0.021, white)
            text("Elly", x, 2.522, 0.523, 0.905, 0.289, white)
            text("LINGERIE", x, 2.828, 0.523, 0.857, 0.106, cream)
            text("80", x - 0.475, 1.876, 0.523, 0.361, 0.182, white)
        arch_head(x, 1.708, 3.124, 0.886, 4.343, stone)
    for x in row(8.42, 4):
        for j in range(8):
            box(x, 0.194 + j * 0.522, 0.346, 0.393, 0.493, 0.509, stone)
    for u in row(w - 0.247, 16):
        box(u, 11.523, 0.295, 0.168, 0.267, 0.296, pale)


def pavement(i, x, d, h):
    if h > 2:
        box(x, 0.014, d, 0.38, 0.149, 0.366, iron)
        rod((x - 0.093, 0.031, d), (x - 0.093, h, d), 0.023, iron)
        for k in range(10):
            y = 0.391 + k * 0.202
            box(x, y, d, 0.399 - 0.013 * (k - 6) ** 2, 0.208, 0.039, red)
        for k, c in enumerate("Kruidvat"):
            text(c, x, 2.037 - k * 0.19, d + 0.038, 0.18, 0.148, white)
        return
    for s in sides:
        for t in sides:
            rod((x + s * 0.246, -0.114, d + t * 0.201), (x + s * 0.246, h, d), 0.026, iron)
    box(x, h / 2, d, 0.539, h, 0.073, iron)
    colour = white if i == 8 else red
    plane(x, h / 2, d + 0.045, 0.489, h - 0.093, colour)
    text("Piccolo" if i == 8 else "Kruidvat", x, 0.817, d + 0.054, 0.426, 0.094, ink if i == 8 else white)
    for j in range(3):
        plane(x, 0.614 - 0.168 * j, d + 0.057, 0.366, 0.114, gold if i == 11 else oak)
        plane(x, 0.593 - 0.168 * j, d + 0.061, 0.253, 0.023, cream)


if __name__ == "__main__":
    builders = (
        west,
        zara,
        arches,
        owl,
        timber,
        cajephi,
        belgica,
        beximp,
        piccolo,
        asmin,
        mero,
        kruidvat,
        petits,
        house99,
        belgafone,
        elly,
    )
    for i, (build, (_, _, a, b, u, d, grade, top)) in enumerate(zip(builders, plan["fronts"], strict=True)):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
            for index, x, depth, _, height in plan["stands"]:
                if index == i:
                    pavement(i, x, depth, height)
    export("BondStation")
