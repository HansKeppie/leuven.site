"""Diestsestraat 98–100 and 131–145. Draw in metres along each shop's wall.

The CKS door faces the crossing. The two sides and the clipped corner share
lintel and cornice heights, even though the pavement drops towards the lane.
"""

import json
import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, turned
from diest_arcade import round_top, satchel
from diest_fashion import (
    arch_head,
    cream,
    display,
    door,
    navy,
    shoe_rack,
    slate,
    stone,
    window_model,
)
from diest_gables import bars, restore
from diest_junction import blind, products, shell
from diest_sports import pier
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
    row,
    sand,
    sash,
    silver,
    text,
)

plan = json.loads((here.parents[2] / "shared/diestCorner.json").read_text())
sides = (-1, 1)
white, red, brick, orange = "faf8f3", "d91b33", "9c543e", "f86a23"
teal, mint = "3fbbd1", "94ffd9"


def fascia(w, h, head, col, top, *, glazed=False):
    # A thin brick surround leaves the glazed area clear up to the transom.
    with finish("Brick"):
        box(0, (h + head) / 2, 0.023, w, h - head, 0.21, col)
    box(0, head / 2 - 0.23, -0.063, w, head + 0.46, 0.244, ink)
    for s in sides:
        if glazed:
            pier(s * (w / 2 - 0.036), 0.075, iron, head)
        else:
            pier(s * (w / 2 - 0.143), 0.289, col, head)
    box(0, h - 0.106, 0.018, w + 0.057, 0.212, 0.637, top)


def board(i):
    _, x, d, _, h = next(r for r in plan["stands"] if r[0] == i)
    col, word = {5: (red, "HEMA"), 7: (orange, "vanHaren"), 8: ("21986e", "MEDI-MARKET"), 15: (iron, "CKS")}[i]
    box(x, 0.043, d, 0.546, 0.166, 0.35, lead)
    box(x, h / 2 + 0.088, d, 0.607, h - 0.152, 0.096, iron)
    for s in sides:
        plane(x, h / 2 + 0.088, d + 0.05 * s, 0.558, h - 0.195, col if s == 1 else lead)
    text(word, x, h * 0.778, d + 0.069, 0.472, 0.087, white)
    for j in range(3):
        box(x, h * 0.368 + j * 0.087, d + 0.054, 0.397 - 0.069 * (j % 2), 0.037, 0.018, cream)
    if i == 15:
        for s in sides:
            rod((x + s * 0.261, -0.05, d - 0.279), (x + s * 0.261, h, d), 0.024, cream)


def rail(x, w, palette, floor, lights):
    # A row of garments and a lit rail between the back and the door glass.
    # This leaves the external handle and the reflection at their real depth.
    with finish("Counter"):
        plane(x, 1.174, 0.106, w - 0.111, 2.273, "3a302e")
        plane(x, 0.203, 0.109, w - 0.128, 0.325, floor)
        for j in range(3):
            plane(x, 2.273 - 0.122 * j, 0.11, w * (0.813 - 0.151 * j), 0.018, lights)
        for s in sides:
            for k in range(5):
                u = x + s * w * (0.235 + 0.044 * k)
                h = 0.801 + 0.148 * ((k + int(s)) % 3)
                rod((u, 1.756, 0.113), (u, 1.894, 0.113), 0.007, silver, 4)
                plane(u, 1.826 - h / 2, 0.116, w * 0.041, h, palette[(k + int(s)) % len(palette)])
            plane(x + s * w * 0.32, 1.891, 0.117, w * 0.261, 0.024, silver)


def weekday(w, tile):
    h = 10.382
    restore(w, tile, h, brick, 5.56)
    fascia(w, h, 6.182, "88483a", slate)
    # The upper storey steps out in two tall grey zinc window boxes.
    for x in (1.024, 4.118):
        box(x, 8.941, 0.661, 2.067, 3.664, 1.281, slate)
        sash(x, 8.941, 1.437, 3.019, 1, 0, lead, 1.346)
        for a in sides:
            box(x + a * 0.918, 8.941, 1.296, 0.245, 3.671, 0.193, lead)
    for s in sides:
        for j in range(3):
            x = s * (2.111 + j * 1.718)
            display(x, 1.718, 6.18, ink)
            plane(x, 4.595, 0.241, 1.701, 3.163, "286268" if j == 1 else "385363")
            for u in (-0.494, 0, 0.494):
                with finish("Counter"):
                    box(x + u, 4.857, 0.409, 0.039, 1.833, 0.048, mint if s < 0 or j else white)
            if j == 1 or (j == 0 and s > 0):
                window_model(x, 0.213, cream if s < 0 else "466471", navy)
        box(s * 3.846, 2.801, 0.469, 5.183, 0.046, 0.09, ink)
    door(0, 2.504, 3.199, ink)
    rail(0, 2.504, [cream, navy, stone, ink], slate, mint)
    box(0, 4.638, 0.228, 2.531, 3.092, 0.511, iron)
    text("WEEKDAY", 0, 3.506, 0.548, 2.732, 0.484, teal)
    blade(-w / 2 + 0.25, 4.375, 0.851, 2.14, ink, "WEEKDAY", teal, True)


def hema(i, w, tile, grade):
    # Short perpendicular glazed returns follow the surveyed recess, with
    # a single level transom, a cylindrical pier and a red blade over the door.
    sill = 29.282 - grade
    head = 32.243 - grade
    fascia(w, tile, head, "8f7664", stone, glazed=True)
    box(0, head + 0.881, 0.174, w, 1.789, 0.13, "a9b5b9")
    for x in row(w, 2):
        box(x - w / 4, head + 0.899, 0.244, 0.056, 1.802, 0.048, lead)
    box(0, sill, 0.385, w, 0.078, 0.256, ink)
    if i == 5:
        door(0.026, w - 0.432, sill, ink)
        x = w / 2 - 0.216
        turned(x, -0.166, 0.578, [(0, 0.168), (head + 0.18, 0.168)], limestone, 16)
        box(x, head - 0.382, 0.874, 0.142, 0.787, 0.924, red)
        for s in sides:
            text("HEMA", x + s * 0.074, head - 0.382, 0.873, 0.724, 0.218, white, s * pi / 2)
        text("HEMA", 0, sill + 0.286, 0.542, 1.556, 0.424, red)
        plane(0, (head + sill) / 2, 0.162, w - 0.388, head - sill - 0.078, "45585d")
        board(i)
    else:
        n = 2 if w > 2 else 1
        for k, x in enumerate(row(w - 0.087, n)):
            span = (w - 0.087) / n
            display(x, span, head, lead, True)
            plane(x, (head + sill) / 2, 0.212, span - 0.056, head - sill - 0.084, "6a8089")
            if i in (1, 3):
                products(x, span)
                if k:
                    plane(x, 4.525, 0.311, 1.092, 1.629, cream)
                    for j in range(3):
                        disc(x - 0.219 + 0.194 * j, 4.122 + 0.357 * j, 0.324, 0.194, [orange, teal, red][j])
            else:
                for j in range(6):
                    plane(x, 0.501 + j * 0.321, 0.344, 0.848, 0.194, ("ba3949", "ebb344", "efcbbc")[j % 3])


def wear(w, tile):
    restore(w, tile, 11.947, lead)
    shell(w, 11.947, "a39a8b", 3.646, True, 3.101, "66666a")
    door(-1.718, 1.819, 3.101)
    rail(-1.718, 1.819, [sand, navy, cream, brick], lead, cream)
    display(0.991, 3.589, 3.101)
    for x, c in ((0.046, "9ca894"), (1.207, cream), (2.018, navy)):
        window_model(x, 0.23, c, stone, True)
    text("WEAR STORE", 1.002, 2.542, 0.514, 1.38, 0.165, white)
    blade(-2.682, 3.442, 0.721, 0.381, ink, "WEAR")
    for s in sides:
        pier(s * (w / 2 - 0.171), 0.345, lead, 3.254)
        x = s * 1.222
        sash(x, 4.914, 1.212, 1.987, 1, 0, ink)
        for j in range(4):
            box(x, 4.025 + j * 0.287, 0.399, 1.527, 0.036, 0.055, silver)
    sash(0, 7.912, 4.039, 2.038, 3, 0, ink)
    for j in range(4):
        box(0, 7.042 + j * 0.27, 0.394, 4.342, 0.04, 0.063, silver)
    box(0, 10.453, 0.184, w, 2.711, 0.148, slate)
    for u in row(w, 19):
        box(u, 10.451, 0.275, 0.035, 2.687, 0.062, lead)
    for s in sides:
        sash(1.192 * s, 10.506, 1.591, 1.664, 1, 0, ink, 0.341)


def pair(i, w, tile, grade):
    # Number 133 has a common stucco storey with a pair of tall windows
    # either side of each raised panel. One independent stair at the west end.
    market = i == 8
    head, base, h = 29.045 - grade, 29.571 - grade, 33.671 - grade
    restore(w, tile, h, white, 5.34)
    shell(w, h, "e4e0d9", base, False, head, limestone)
    box(0, base - 0.127, 0.34, w, 0.179, 0.749, stone)
    box(0, base - 0.35, 0.477, w, 0.105, 0.436, lead)
    n = 2 if market else 3
    for x in row(w, n):
        span = w / n
        box(x - span / 2 + 0.065, base + 1.901, 0.184, 0.146, 3.719, 0.152, white)
        box(x, base + 1.808, 0.158, 1.485, 2.911, 0.098, white)
        plane(x, base + 1.809, 0.217, 1.317, 2.659, "d7d4ce")
        for s in sides:
            sash(x + s * 1.153, base + 1.799, 0.681, 2.673, 1, 0, lead)
    for s in sides:
        pier(s * (w / 2 - 0.117), 0.243, limestone, head)
    if market:
        door(-0.32, 2.519, head, silver)
        for x, span in ((-2.599, 2.032), (2.28, 2.69)):
            display(x, span, head, lead, True)
            products(x, span - 0.038, True)
            plane(x, 2.145, 0.408, span - 0.088, 0.671, "178166")
            text("MEDI-MARKET", x, 2.124, 0.423, 1.563, 0.205, white)
        text("MEDI - MARKET", -0.145, head - 0.365, 0.571, 4.632, 0.545, white)
        for a, b in ((0.706, 0.284), (0.276, 0.726)):
            box(-3.089, head - 0.37, 0.559, a, b, 0.073, "2b9563")
        disc(2.223, 1.588, 0.448, 0.46, orange)
        text("-50%", 2.223, 1.586, 0.462, 0.736, 0.292, white)
    else:
        blind(-4.487, 1.916, slate)
        for y in row(2.67, 6):
            box(-4.478, 1.492 + y, 0.373, 1.836, 0.131, 0.079, lead)
        pier(-3.294, 0.529, limestone, head)
        door(0.664, 2.688, head, iron)
        for x, span in ((-1.855, 2.332), (3.763, 3.5)):
            display(x, span, head, iron)
            shoe_rack(x, span - 0.121, False)
        text("vanHaren", 0.671, head - 0.39, 0.564, 3.841, 0.452, orange)
        blade(-3.298, 3.119, 0.6, 0.62, orange, "vH", white)
    board(i)


def vinyl(w, tile):
    restore(w, tile, 10.368, brick, 5.471)
    shell(w, 10.368, brick, 3.676, True, 3.063, cream)
    for y in (5.316, 8.36):
        box(0, y, 0.163, 3.728, 2.221, 0.149, sand)
        sash(0, y, 3.403, 1.884, 4, 0, cream, 0.228)
    for s in sides:
        pier(s * (w / 2 - 0.193), 0.39, lead, 3.479)
    door(-1.237, 2.163, 3.063)
    display(1.083, 2.471, 3.063, ink)
    # The window directed shoppers to the other address on the same street.
    disc(1.122, 2.341, 0.413, 0.531, "d69d5d", 30)
    disc(1.122, 2.443, 0.422, 0.283, ink, 22)
    disc(1.122, 2.443, 0.431, 0.093, red)
    text("KEINEIG", 1.122, 2.091, 0.45, 0.977, 0.194, navy)
    text("Vintage   Vinyl   Curiosa", 1.074, 1.637, 0.453, 2.12, 0.172, white)
    plane(1.08, 1.295, 0.444, 2.349, 0.32, cream)
    text("Diestsestraat 23", 1.08, 1.298, 0.469, 1.722, 0.186, ink)
    blade(2.453, 3.746, 0.86, 0.682, white, "Vinyl", ink)


def bershka(w, tile):
    # The retail building has one tall glazed opening and a full-width
    # louvred box above. The eastern part of the roof tile is much higher.
    h = 14.413
    restore(w, tile, h, "964938", 4.266)
    fascia(w, h, 6.682, "964938", ink)
    for s in sides:
        display(s * 2.881, 3.154, 6.682, ink, True)
        window_model(s * 2.395, 0.248, cream if s < 0 else brick, navy, True)
        window_model(s * 3.312, 0.228, navy if s < 0 else cream, stone)
        plane(s * 2.881, 4.684, 0.199, 3.063, 3.831, "617e8a")
        box(s * 2.881, 2.813, 0.487, 3.186, 0.071, 0.089, ink)
        box(s * 3.731, 3.315, 0.477, 0.059, 6.612, 0.078, ink)
    door(0, 2.638, 2.82)
    rail(0, 2.638, [ink, white, cream, brick, stone], stone, white)
    box(0, 4.762, 0.282, 2.658, 3.852, 0.363, "4d6470")
    box(0, 4.067, 0.487, w - 0.719, 0.085, 0.107, ink)
    text("Bershka", 0, 4.728, 0.543, 4.481, 0.916, white)
    text("Bershka", 0, 3.426, 0.545, 2.591, 0.536, white)
    blade(w / 2 - 0.419, 3.72, 1.203, 0.475, iron, "Bershka", white)
    box(0, 9.834, 0.616, w - 0.985, 3.549, 1.163, silver)
    box(0, 9.832, 1.192, w - 1.304, 3.21, 0.145, ink)
    for x in row(w - 1.303, 61):
        box(x, 9.834, 1.302, 0.041, 3.196, 0.143, "464750")
    box(0, 13.053, 0.127, w, 2.598, 0.084, slate)
    for u in row(w, 4):
        sash(u, 13.156, 1.634, 1.594, 1, 0, iron, 0.221)


def axess(w, tile):
    restore(w, tile, 11.02, brick, 5.706)
    shell(w, 11.02, brick, 4.144, True, 3.313, limestone)
    for s in sides:
        x = s * 1.015
        pier(s * (w / 2 - 0.118), 0.24, sand, 3.376)
        for j, y in enumerate((5.959, 8.994)):
            sash(x, y, 1.321, 2.418, 2, 0, iron)
            box(x, y + 0.606, 0.313, 1.47, 0.085, 0.123, stone)
            arc(x, y + 1.227, 0.294, 0.789, 0.313, 0.126, "aa683e")
            for a in sides:
                box(x + a * 0.722, y + 0.939, 0.177, 0.125, 0.684, 0.08, limestone)
        arc(x, 3.462, 0.548, 0.947, 0.422, 0.132, brick)
        disc(x, 3.667, 0.539, 0.186, sand, 16)
    for y in (4.219, 7.369):
        box(0, y, 0.272, w, 0.169, 0.47, limestone)
    # Black and ivory tiles turn the right-hand recess into the door.
    display(-1.046, 1.893, 3.316, ink, True)
    for j in range(3):
        box(-1.046, 0.28 + 0.698 * j, 0.273, 1.852, 0.05, 0.334, ink)
        for k, x in enumerate((-0.411, 0.384)):
            satchel(x - 1.046, 0.31 + 0.698 * j, ("885837", "313239", "a16944")[(k + j) % 3])
    text("Axess", -1.064, 2.493, 0.541, 1.429, 0.416, white)
    door(0.946, 2.069, 3.313)
    for a in range(6):
        for b in range(3):
            box(
                0.946 + 0.329 * (a - 2.5),
                0.084,
                0.225 + b * 0.154,
                0.329,
                0.037,
                0.155,
                ink if (a + b) % 2 else cream,
            )
    with finish("Counter"):
        plane(0.946, 1.237, 0.106, 1.994, 2.416, "221e20")
        for j in range(3):
            for side in sides:
                disc(0.946 + side * (0.856 - 0.181 * j), 2.156 - 0.147 * j, 0.115, 0.041, "ffdea6", 8)
        # Continue the checks in perspective behind the entrance.
        for j in range(4):
            span = 1.965 - 0.304 * j
            for k, u in enumerate(row(span, 6)):
                plane(0.946 + u, 0.143 + j * 0.094, 0.114, span / 6, 0.093, cream if (j + k) % 2 else iron)
    box(0, 3.211, 0.401, w, 0.094, 0.712, white)


def retro(w, tile):
    h = 14.382
    restore(w, tile, h, cream, 4.476)
    shell(w, h, "e2ddcd", 3.937, False, 3.352, cream)
    for y in (5.215, 8.623, 12.021):
        sash(0, y, w - 0.882, 2.493, 5, 0, iron)
        bars(0, y - 1.233, w - 0.614, 0.422, 0.693)
    blind(-2.828, 1.186)
    pier(-2.105, 0.271, cream, 3.417)
    # Keep all three digits in front of the adjacent display frame.
    box(-2.105, 1.829, 0.548, 0.254, 0.218, 0.055, cream)
    text("141", -2.105, 1.829, 0.581, 0.17, 0.112, ink)
    box(-2.105, 1.491, 0.557, 0.149, 0.392, 0.071, ink)
    for k in range(4):
        box(-2.105, 1.394 + k * 0.07, 0.598, 0.096, 0.027, 0.018, silver)
    door(0.659, 2.461, 3.35)
    rail(0.659, 2.461, ["c52a66", "e47c36", "0b877c", "b54352"], "902d42", "ffcc9a")
    for j, x in enumerate((-1.279, 2.615)):
        display(x, 1.422, 3.35)
        window_model(x, 0.236, ("c13b52", "29918a")[j], ("bd4172", "9c582e")[j], True)
        plane(x, 3.024, 0.519, 0.712, 0.674, "4a8687")
        for k in range(3):
            disc(x - 0.171 + k * 0.168, 2.896 + 0.107 * k, 0.532, 0.114, (red, cream, orange)[k])
    box(0.659, 3.043, 0.338, 2.475, 0.611, 0.394, iron)
    text("SeventyOne", 0.659, 3.025, 0.551, 1.285, 0.174, cream)


def stripes(w, grade):
    for y in (29.448, 30.398, 31.681, 32.927, 33.642, 34.93, 35.824):
        box(0, y - grade, 0.145, w + 0.01, 0.185, 0.049, limestone)


def anders(w, tile, grade):
    h = 14.32
    restore(w, tile, h, brick, 4.264)
    shell(w, h, "ad6146", 4.013, True, 3.546, limestone)
    stripes(w, grade)
    for s in sides:
        x = s * 1.577
        sash(x, 5.765, 1.562, 2.677, 2, 0, lead)
        balusters(x, 4.122, 1.938)
        round_top(x, 9.027, 1.462, 1.937, lead)
        box(x, 7.237, 0.206, 1.819, 0.177, 0.149, cream)
        for t in sides:
            box(x + t * 0.866, 5.813, 0.174, 0.146, 2.852, 0.101, limestone)
        blade(s * 3.179, 5.705, 0.685, 2.063, "a44443", "ANDERS", white, True)
    # The last metres on the left sit in front of a higher roof tile.
    box(0, 12.77, 0.172, w, 3.191, 0.102, slate)
    for x in row(w, 3):
        sash(x, 12.715, 1.116, 1.586, 2, 0, stone, 0.27)
    for s in sides:
        pier(s * 3.469, 0.249, limestone, 4.026)
    x = -0.82
    door(x, 1.975, 2.646, iron)
    for s in sides:
        u = x + s * 1.764
        display(u, 1.545, 2.646, iron, True)
        for j in range(4):
            y = 0.598 + 0.416 * j
            box(u, y, 0.243, 1.322, 0.045, 0.276, cream)
            for a in row(1.244, 3):
                for t in sides:
                    disc(u + a + t * 0.074, y + 0.102, 0.337, 0.07, ink, 10)
                    disc(u + a + t * 0.074, y + 0.102, 0.351, 0.049, "577989", 10)
                box(u + a, y + 0.128, 0.338, 0.089, 0.02, 0.023, iron)
    box(x, 3.073, 0.416, 5.105, 0.897, 0.19, "be302f")
    arch_head(x, 5.108, 2.726, 0.967, 4.017, limestone)
    plane(x, 3.074, 0.527, 2.537, 0.556, white)
    text("HANS ANDERS", x, 3.129, 0.536, 2.157, 0.205, ink)
    text("opticiens   audiologen", x, 2.921, 0.536, 1.51, 0.091, iron)
    pier(1.882, 0.319, limestone, 4.06)
    blind(2.694, 1.298)
    arch_head(2.694, 1.308, 2.876, 0.679, 4.026, limestone)
    box(2.692, 3.206, 0.229, 1.297, 0.697, 0.258, ink)


def balcony(w, y):
    # A shallow segment rather than a square ledge over the diagonal door.
    edge = [(w * 0.491 * sin(a * pi / 24), 0.186 + 0.898 * cos(a * pi / 24)) for a in range(-12, 13)]
    for (x, z), (u, d) in pairwise(edge):
        add([(x, y, z), (u, y, d), (u, y + 0.133, d), (x, y + 0.133, z)], [(0, 1, 2, 3)], stone)
        for t in (0.202, 0.483, 0.772, 1.023):
            rod((x, y + t, z), (u, y + t, d), 0.024, iron, 6)
    for x, z in edge[::4]:
        rod((x, y + 0.129, z), (x, y + 1.037, z), 0.029, iron)
    for t in (0, 0.133):
        add([(x, y + t, z) for x, z in edge], [list(range(25)) if t else list(reversed(range(25)))], stone)


def cks(i, w, tile, grade):
    h, base, head = 36.327 - grade, 29.073 - grade, 28.514 - grade
    restore(w, tile, h, brick, 1.752 if i == 15 else 2.128)
    shell(w, h, brick, base, True, head, iron)
    stripes(w, grade)
    box(0, h - 0.134, 0.144, w + 0.103, 0.264, 0.588, ink)
    for s in sides:
        pier(s * (w / 2 - 0.138), 0.283, iron, base)
    if i == 15:
        # Rounded balcony, shallow stepped gable and hanging flags either side.
        door(0, w - 0.558, head)
        rail(0, w - 0.558, ["e46643", white, "997344", red], sand, white)
        board(i)
        text("CKS", 0, base - 0.268, 0.559, 1.329, 0.396, white)
        balcony(w, base + 0.023)
        sash(0, base + 1.612, 1.743, 2.577, 2, 0, lead)
        sash(0, base + 5.106, 1.674, 1.814, 2, 0, lead)
        box(0, h - 0.278, 0.18, w, 0.622, 0.243, brick)
        for j in range(5):
            y = h - 0.251 + j * 0.491
            span = w - j * 0.342
            box(0, y + 0.254, -0.134, span, 0.526, 0.591, brick)
            box(0, y + 0.499, -0.077, span + 0.115, 0.125, 0.681, cream)
        sash(0, h + 0.767, 0.968, 1.532, 1, 0, iron)
        crest(0, h + 2.221, 1.311, cream)
        for s in sides:
            blade(s * (w / 2 - 0.053), base + 1.556, 0.713, 2.103, cream, "CKS", iron, True)
        return
    if i == 14:
        blind(-w / 2 + 0.817, 1.183, ink)
        x = -0.992
        display(x, 3.911, head, ink, True)
        display(2.514, 2.991, head, ink, True)
        box(-2.919, head / 2, 0.521, 0.063, head, 0.062, "eac251")
        box(2.447, head / 2, 0.509, 0.074, head, 0.079, lead)
        text("CKS", -2.886, base - 0.264, 0.552, 1.225, 0.379, white)
        for t, c in ((-1.6, "c96470"), (-0.384, "cac6ac"), (1.575, "c95838"), (3.256, cream)):
            window_model(t, 0.255, c, navy, t < 0)
        box(0, base + 0.008, 0.484, w, 0.156, 0.52, cream)
    else:
        display(0, w - 0.56, head, ink, True)
        for x in (-1.398, -0.324, 1.223):
            window_model(x, 0.228, cream if x < 0 else red, "ad7942")
        text("CKS", 0, base - 0.264, 0.566, 1.088, 0.391, white)
        box(0, 0.226, 0.416, w, 0.507, 0.249, limestone)
    n = 2 if i == 14 else 3
    for x in row(w, n):
        span = 1.862 if i == 14 else 0.884
        for y, dy in ((base + 1.654, 2.066), (base + 5.191, 1.822)):
            sash(x, y, span, dy, 2 if i == 14 else 1, 0, ink)
            box(x, y + dy / 2 + 0.117, 0.228, span + 0.345, 0.187, 0.134, limestone)
        bars(x, base + 0.639, span + 0.168, 0.388, 0.514)


if __name__ == "__main__":
    for i, (_, _, a, b, u, d, grade, top) in enumerate(plan["fronts"]):
        with elevation(plan, (a, b), (u, d), grade) as w:
            tile = top - grade
            if 1 <= i <= 5:
                hema(i, w, tile, grade)
            elif i in (7, 8):
                pair(i, w, tile, grade)
            elif i == 13:
                anders(w, tile, grade)
            elif i >= 14:
                cks(i, w, tile, grade)
            else:
                {0: weekday, 6: wear, 9: vinyl, 10: bershka, 11: axess, 12: retro}[i](w, tile)
    export("DiestCorner")
