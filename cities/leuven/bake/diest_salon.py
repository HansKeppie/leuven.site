"""Walking east on Diestsestraat, across J.P. Minckelersstraat.

In each elevation positive X is to the viewer's right. Closed doors sit behind
the window line. The narrow corner of Liberty Hair has its own angled doorway.
"""

import json
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import box, oval, rod, turned
from diest_arcade import round_top, satchel
from diest_corner import rail
from diest_fashion import cream, display, door, navy, slate
from diest_gables import bars, restore
from diest_junction import canvas, products, shell
from diest_sports import course, high_light, pier
from diest_terrace import table
from diest_west import (
    arc,
    case,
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
    row,
    sand,
    sash,
    silver,
    text,
)

plan = json.loads((here.parents[2] / "shared/diestSalon.json").read_text())
sides = (-1, 1)
white, red, blue, gold = "fcfaf4", "bf2a35", "144da4", "ecc26a"
pink, wood, brick, mint = "ef7cad", "ab7546", "a65439", "bbcfb9"
cloth = (pink, "dac291", "387483", "e66339", navy, "c39b65", "6f3a5a", cream)


def shop(w, h, wall, band, head=3.0, base=3.925, post=0.176, frame=iron, brickwork=True):
    shell(w, h, wall, base, brickwork, head, band)
    for s in sides:
        pier(s * (w - post) / 2, post, frame, head)
    return w / 2 - post


def panes(edge, x, d, h, frame):
    """Split the frontage at both reveals, omitting any full-height post."""
    for s in sides:
        span = edge - s * x - d / 2
        if span > 0.07:
            display((x + s * (d / 2 + edge)) / 2, span, h, frame, True)
    door(x, d, h, frame)


def board(i, word, bg, fg):
    _, x, z, _, h = next(r for r in plan["stands"] if r[0] == i)
    box(x, 0.043, z, 0.56, 0.177, 0.379, lead)
    box(x, 0.5 * h + 0.079, z, 0.57, h - 0.126, 0.119, iron)
    plane(x, 0.5 * h + 0.079, z + 0.066, 0.525, h - 0.169, bg)
    text(word, x, h * 0.75, z + 0.082, 0.451, 0.114, fg)
    for j in range(3):
        plane(x, h * 0.334 + j * 0.098, z + 0.077, 0.36 - j * 0.045, 0.028, fg)


def pharmacy(w, h):
    edge = shop(w, h, brick, "84888a", 3.05, 4.012, 0.388, slate)
    x = edge - 0.673
    panes(edge, x, 1.346, 3.05, iron)
    box(x - 0.724, 1.524, 0.256, 0.1, 3.05, 0.539, silver)
    products(-0.679, edge * 2 - 1.446, True)
    text("APOTHEEK", 0, 3.553, 0.549, 3.596, 0.429, white)
    for y in (5.837, 9.015):
        sash(0, y, 2.079, 2.75, 2, 0, silver)
    box(0, 7.414, 0.249, 2.209, 0.394, 0.071, "a1b4c3")
    # Two faces, with a dark housing and green LEDs set just above the fascia.
    x = -edge - 0.088
    for y in (4.38, 4.872):
        box(x, y, 0.435, 0.144, 0.078, 0.561, lead)
    for height, span in ((0.393, 1.178), (1.178, 0.393)):
        box(x, 4.626, 1.107, 0.185, height, span, ink)
        for s in sides:
            for a in row(span - 0.066, round(span / 0.101)):
                for b in row(height - 0.066, round(height / 0.101)):
                    if span < height and abs(b) < 0.194:
                        continue
                    box(x + s * 0.102, 4.626 + b, 1.107 + a, 0.029, 0.081, 0.082, "46ff69")


def office(w, h):
    edge = shop(w, h, "84523e", "9f9385", 3.214, 4.18, 0.27, limestone)
    panes(edge, -edge + 0.957, 1.914, 3.214, cream)
    box(0.96, 0.192, 0.468, 3.735, 0.391, 0.114, "7d886a")
    plane(0.951, 1.73, 0.358, 3.643, 2.568, "484947")
    for x in (-1.94, -1.613):
        box(x, 3.753, 0.541, 0.26, 0.374, 0.035, "ed6027", -0.52)
    text("Job connection", 0.487, 3.731, 0.566, 3.427, 0.515, ink)
    text("Job connection", 0.91, 2.861, 0.538, 2.081, 0.225, white)
    for x in (-2.569, 0, 2.569):
        box(x, 8.52, 0.184, 0.323, 8.37, 0.095, limestone)
    for y in (4.453, 12.623):
        box(0, y, 0.19, 5.46, 0.399, 0.131, limestone)
    for x in (-1.278, 1.278):
        for y in (6.634, 10.698):
            sash(x, y, 2.047, 2.284, 3, 0, "573d32")


def gilt(w, h):
    edge = shop(w, h, "865d4f", ink, 3.057, 4.014, 0.133, slate)
    panes(edge, -edge + 0.548, 1.096, 3.057, ink)
    sash(0, 5.007, w - 0.429, 3.005, 1, 0, iron)
    arc(0, 8.428, 0.338, 1.234, 0.61, 0.082, limestone)
    sash(0, 7.833, 2.193, 1.134, 3, 0, sand)
    disc(0, 3.598, 0.547, 0.399, gold, 32)
    disc(0, 3.598, 0.552, 0.347, ink, 32)
    text("CD", 0, 3.597, 0.562, 0.452, 0.22, gold)
    text("CASA", -0.996, 3.587, 0.553, 1.061, 0.421, gold)
    text("DIVA", 0.996, 3.587, 0.553, 1.061, 0.421, gold)
    for t in range(2):
        for u in row(1.913, 4):
            x = u + 0.522
            box(x, 0.692 + t * 0.658, 0.28, 0.416, 0.125, 0.23, cream)
            oval(x, 0.97 + t * 0.658, 0.252, 0.148, 0.208, 0.105, ink)
            arc(x, 0.934 + t * 0.658, 0.364, 0.13, 0.156, 0.016, gold)
    sash(0, 9.935, 2.382, 1.241, 3, 0, cream)


def mint_house(w, h):
    shop(w, h, "e2dfd8", mint, 3.12, 4, 0.392, mint, False)
    for j in range(22):
        course(w, 4.19 + j * 0.39, "cfcac1", 0.019)
    for x in row(w - 0.042, 60):
        box(x, 3.57, 0.528, 0.027, 0.88, 0.035, "8ca894")
    door(-0.667, 2.301, 3.12, white)
    door(1.252, 1.404, 3.12, white)
    pier(0.532, 0.172, white, 3.12)
    text("MANIFEST  PARADISE", -0.667, 2.724, 0.167, 1.948, 0.166, white)
    for y in (5.9, 9.957):
        high_light(0, y, 3.041, 2.052, white, "bbb6ac")


def akiba(w, h):
    edge = shop(w, h, brick, "767673", 3.147, 4.016, 0.26, "938c81")
    panes(edge, 0, 1.949, 3.147, slate)
    text("AKIBA", 0, 3.593, 0.548, 1.833, 0.453, white)
    for s in sides:
        products(s * 1.77, 1.48)
    plane(-1.75, 2.054, 0.517, 1.306, 1.415, cream)
    for j, word in enumerate(("UITVER", "KOOP", "-70%")):
        text(word, -1.75, 2.427 - j * 0.349, 0.534, 1.094 - j * 0.091, 0.221, ink if j < 2 else red)
    for y in (4.354, 5.469, 7.193, 7.588, 8.443, 10.149, 11.021):
        course(w, y, limestone, 0.106)
    for x in (-1.279, 1.279):
        high_light(x, 5.944, 1.339, 2.179)
        round_top(x, 9.353, 1.302, 1.62, white)
        box(x, 7.486, 0.289, 1.869, 0.118, 0.292, limestone)


def counter(x, w):
    box(x, 0.614, 0.323, w, 1.093, 0.204, wood)
    for u in row(w - 0.08, round(w / 0.093)):
        box(x + u, 0.614, 0.436, 0.06, 1.093, 0.042, "d09966")
    box(x, 1.189, 0.325, w + 0.038, 0.075, 0.341, lead)
    for j, u in enumerate(row(w - 0.312, 5)):
        for t in range(3):
            turned(x + u, 1.236 + t * 0.044, 0.326, [(0, 0.161), (0.032, 0.16)], gold if j % 2 else cream, 9)
        rod((x + u, 2.371, 0.287), (x + u, 2.97, 0.287), 0.012, ink)
        oval(x + u, 2.328, 0.287, 0.05, 0.083, 0.05, "ffdd95", 7)


def waffle(w, h):
    edge = shop(w, h, "804e3e", iron, 2.973, 3.832, 0.174, lead)
    panes(edge, -edge + 0.611, 1.222, 2.973, slate)
    counter(0.619, 3.044)
    text("WAFFLES", 1.526, 3.427, 0.56, 1.138, 0.19, white)
    text("COFFEE", -1.553, 3.427, 0.56, 1.092, 0.19, white)
    oval(0, 3.414, 0.555, 0.698, 0.311, 0.044, cream, 18)
    text("Josephine", 0, 3.403, 0.605, 1.162, 0.258, ink)
    canvas(0.373, 3.905, 1.576, 2.688, "e4dbca")
    for y in (5.443, 8.327, 11.014):
        sash(0, y, 2.536, 1.74, 3, 0, lead)
    _, x, d, *_ = plan["stands"][0]
    table(x, d, 0)


def salon_chair(x):
    box(x, 1.623, 0.129, 0.827, 1.366, 0.05, wood)
    plane(x, 1.633, 0.163, 0.733, 1.226, "778d96")
    for s in sides:
        plane(x + s * 0.333, 1.715, 0.17, 0.036, 0.788, "ffe9be")
        box(x + s * 0.269, 0.777, 0.33, 0.063, 0.071, 0.273, lead)
    box(x, 0.961, 0.237, 0.562, 0.478, 0.126, "4a302e")
    box(x, 0.609, 0.295, 0.644, 0.159, 0.319, iron)
    turned(x, 0.217, 0.279, [(0, 0.172), (0.05, 0.178), (0.08, 0.042), (0.343, 0.042)], silver, 8)


def liberty(i, w, grade):
    # The band, parapet and window heads wrap the angled doorway at a fixed datum.
    dy = 25.5 - grade
    head = 3.128 + dy
    base = 3.93 + dy
    edge = shop(w, 13.881 + dy, "94593e", iron, head, base, 0.241, slate)
    x = 0
    if i == 7:
        door(0, edge * 2, head, iron)
        for t in sides:
            for y in (1.119, 1.726):
                box(t * 0.12, y, 0.194, 0.041, 0.046, 0.169, silver)
            rod((t * 0.12, 1.073, 0.272), (t * 0.12, 1.778, 0.272), 0.021, silver)
        text("Liberty Hair", -0.646, 1.75, 0.153, 0.867, 0.144, pink)
        for t in sides:
            x = 0.643 + t * 0.072
            disc(x, 1.64, 0.148, 0.067, silver, 18)
            disc(x, 1.64, 0.15, 0.046, iron, 18)
            box(0.642, 1.824, 0.149, 0.023, 0.32, 0.009, silver, t * 0.384)
        disc(0.643, 1.82, 0.163, 0.022, gold)
        box(0, 1.166, 0.177, 0.09, 2.447, 0.099, silver)
    else:
        display(0, 2 * edge, head, lead, True)
        count = 4 if i == 6 else 2
        for u in row(2 * edge, count):
            salon_chair(u)
        for j in range(1, count):
            box(edge * (2 * j / count - 1), head / 2, 0.488, 0.052, head, 0.052, sand)
        box(0, 0.242, 0.413, 2 * edge, 0.497, 0.226, slate)
    text("Liberty Hair", x, 3.535 + dy, 0.539, min(w - 0.584, 3.814), 0.484, pink)
    for s in sides:
        box(s * (w - 0.087) / 2, 8.739 + dy, 0.178, 0.174, 9.615, 0.127, limestone)
    for j in range(3):
        y = 5.413 + j * 3.037 + dy
        course(w, y - 1.159, limestone, 0.173)
        for u in row(w, 2 if i == 6 else 1):
            sash(u, y, w / (2 if i == 6 else 1) - 0.507, 1.739, 2, 0, sand)
    if i == 6:
        board(6, "Liberty", "922b61", white)
        box(-2.409, 3.907, 0.563, 1.35, 0.248, 0.072, blue)
        text("DIESTSESTRAAT", -2.409, 3.909, 0.604, 1.21, 0.121, white)


def restaurants(i, w, h):
    wraps = i == 9
    edge = shop(w, h, brick, brick if wraps else "484549", 3.009, 3.965, 0.253, brick if wraps else iron)
    if wraps:
        display(0, edge * 2, 3.009, cream, True)
        box(0, 0.248, 0.452, edge * 2, 0.537, 0.192, slate)
        box(0.788, 1.52, 0.484, 0.085, 3.02, 0.087, cream)
        plane(1.717, 1.726, 0.349, 1.388, 1.764, wood)
        for k in range(6):
            plane(1.717, 2.24 - k * 0.187, 0.36, 1.012, 0.063, cream)
        counter(-0.924, 2.921)
        for word, t in (("CHEE", 0.391), ("KOFTE", 0)):
            text(word, -0.983, 3.337 + t, 0.603, 1.414, 0.346, white)
        text("&", 0.269, 3.54, 0.6, 0.837, 0.681, "eb9133")
        text("WRAPS", 1.543, 3.54, 0.595, 1.638, 0.473, white)
        for s in sides:
            box(s * 2.655, 3.524, 0.559, 0.445, 0.136, 0.092, "e99129")
        for u in row(w - 0.59, 3):
            high_light(u, 9.561, 1.385, 1.882)
        # One bricked-in opening on the first floor.
        for u in (-1.909, 1.909):
            sash(u, 5.723, 1.427, 2.039, 2, 0, white)
        plane(0, 5.729, 0.147, 1.547, 2.08, "ad9381")
    else:
        panes(edge, -0.72, 1.382, 3.009, iron)
        counter(1.472, 2.651)
        box(0, 3.486, 0.541, 2.056, 0.796, 0.132, cream)
        text("Habibi", 0, 3.503, 0.617, 1.638, 0.482, ink)
        disc(0.831, 3.656, 0.626, 0.061, red)
        for x in row(w - 0.334, 3):
            for y in (5.841, 9.787):
                sash(x, y, 1.372, 2.291, 2, 0, white)
        for u in row(w - 0.938, 10):
            oval(u, 2.89, 0.608, 0.043, 0.066, 0.044, "ffdca8", 6)


def planet(w, tile):
    h = 11.687
    wall = "ad9b83"
    restore(w, tile, h, wall, 4.14)
    edge = shop(w, h, wall, white, 2.978, 4.214, 0.127, slate, False)
    panes(edge, edge - 0.713, 1.426, 2.978, silver)
    phones(-0.757, 0.386, 3.25)
    plane(0, 3.294, 0.529, w - 0.051, 0.604, blue)
    text("PLANET STORE", 0, 3.361, 0.543, 2.604, 0.264, white)
    text("GSM & COMPUTER HERSTELLINGEN", 0, 3.105, 0.545, 2.473, 0.094, white)
    text("Lyca", -0.056, 3.954, 0.555, 1.119, 0.303, "142753")
    disc(0.64, 3.963, 0.559, 0.122, "66ad4a")
    for s in sides:
        for j in range(3):
            x = s * (1.654 + 0.222 * j)
            box(x, 3.303, 0.558, 0.174, 0.329, 0.015, iron)
            plane(x, 3.32, 0.575, 0.136, 0.234, ("a3c4d7", "97b36a", "bf8071")[j])
    for y in (4.587, 5.87, 7.798, 9.233, 10.655):
        course(w, y, "796956", 0.026)
    for x in (-1.126, 1.126):
        for y in (5.946, 9.353):
            sash(x, y, 1.158, 1.946, 2, 0, white)
            box(x, y - 1.14, 0.28, 1.737, 0.121, 0.394, lead)
            for s in sides:
                box(x + s * 0.569, y - 0.996, 0.277, 0.146, 0.219, 0.138, sand)
        box(x, 7.157, 0.266, 1.493, 0.126, 0.233, limestone)
    board(11, "PLANET", white, blue)


def barber(w, h):
    edge = shop(w, h, "e4c990", "76442b", 3.043, 3.672, 0.171, "58392e", False)
    panes(edge, edge - 0.728, 1.456, 3.043, "503a31")
    canvas(0, w - 0.032, 0.987, 3.033, "65412d")
    for u in row(w - 0.117, 28):
        rod((u, 3.478, 0.433), (u, 3.043, 0.983), 0.019, "99623b", 5)
    for x in (-1.783, -0.492, 0.686):
        salon_chair(x)
    text("NBA", -0.641, 2.197, 0.534, 1.046, 0.452, white)
    text("Kapsalon", -0.641, 1.814, 0.538, 1.127, 0.167, cream)
    plane(-0.696, 0.92, 0.527, 3.412, 0.941, ink)
    text("ZONDER AFSPRAAK", -0.696, 1.17, 0.54, 2.781, 0.166, white)
    text("23     /     19", -0.696, 0.808, 0.54, 2.124, 0.225, cream)
    for y in (4.11, 4.796, 5.456, 6.116, 6.776, 7.436):
        course(w, y, "b39c70", 0.032)
    for x in (-1.156, 1.156):
        high_light(x, 5.597, 1.204, 1.598, "5e3432", "ecd09c")
        box(x, 4.563, 0.288, 1.689, 0.147, 0.289, limestone)
    for x in row(w - 0.13, 16):
        box(x, 8.641, 0.239, 0.133, 0.283, 0.27, cream)
    box(0, 8.844, 0.231, w, 0.157, 0.77, cream)


def palbu(w, tile):
    h = 9.95
    restore(w, tile, h, brick, 4.476)
    edge = shop(w, h, brick, ink, 2.989, 3.5, 0.161, brick)
    panes(edge, 0, 1.372, 2.989, ink)
    canvas(0, w + 0.047, 2.083, 2.644, "c64339")
    for s in sides:
        rail(s * 1.325, 1.217, cloth, wood, "ffe6c1")
        d = 1.14 if s < 0 else 1.18
        for u in (0.714, 1.712):
            box(s * u, 0.042, d, 0.065, 0.114, 0.495, iron)
            rod((s * u, -0.09, d), (s * u, 1.711, d), 0.023, silver)
        box(s * 1.203, 1.711, d, 1.082, 0.04, 0.046, silver)
        for j, u in enumerate(row(1.032, 10)):
            x = 1.211 * s + u
            rod((x, 1.73, d), (x, 1.547, d), 0.009, silver, 4)
            box(x, 1.058, d, 0.095, 1.072 - 0.101 * (j % 3), 0.348 + 0.038 * (j % 4), cloth[(j + s) % 8], 0.023 * s)
        satchel(1.326 * s, 1.027, "985932" if s > 0 else navy, True, d + 0.284)
    for y in (4.927, 8.017):
        sash(0, y, 2.519, 1.461, 3, 0, cream)
        bars(0, y - 0.822, 2.682, 0.537, 0.476)
        for x in (-0.861, 0, 0.941):
            box(x, y - 0.71, 0.373, 0.368, 0.176, 0.198, wood)
            for j in range(5):
                oval(x + (j - 2) * 0.072, y - 0.551 + 0.051 * (j % 2), 0.387, 0.049, 0.097, 0.077, "50743f", 5)
    for j, x in enumerate(row(2.602, 9)):
        box(x, 7.088 + 0.036 * abs(x), 0.566, 0.202, 0.216, 0.026, cloth[j % 8], x * 0.266)


def pub(i, w, grade):
    dy = 25.3 - grade
    head = 3.012 + dy
    edge = shop(w, 11.7 + dy, "8b4935", limestone, head, 3.883 + dy, 0.183, brick)
    if i == 14:
        door(0, 1.296, head, wood)
        disc(0, 1.806, 0.151, 0.239, gold, 32)
        disc(0, 1.806, 0.154, 0.222, "812122", 32)
        text("CAFÉ", 0, 1.852, 0.162, 0.291, 0.097, cream)
        text("JEESKESBOOM", 0, 1.752, 0.163, 0.348, 0.046, cream)
        for u in (-0.39, 0.39):
            box(u, 2.685, 0.159, 0.036, 0.521, 0.048, wood)
        box(0, 0.348, 0.173, 1.194, 0.671, 0.076, wood)
        for x in (-0.286, 0.286):
            box(x, 0.349, 0.212, 0.486, 0.46, 0.046, "573525")
            box(x, 0.349, 0.238, 0.405, 0.362, 0.033, wood)
        rod((0.335, 1.121, 0.238), (0.536, 1.121, 0.238), 0.023, gold)
        text("147", 0, 2.691, 0.158, 0.281, 0.123, cream)
        for t in sides:
            pier(t * (0.648 + w / 2) / 2, w / 2 - 0.648, brick, head)
            box(t * 0.989, 1.626, 0.542, 0.466, 0.692, 0.055, iron)
            plane(t * 0.989, 1.626, 0.575, 0.412, 0.618, cream)
            for j in range(4):
                plane(t * 0.989, 1.744 - j * 0.081, 0.579, 0.288, 0.021, wood)
        text("JEESKESBOOM", 0, 3.478 + dy, 0.55, w - 0.239, 0.326, "9a261d")
    else:
        display(0, edge * 2, head, wood, True)
        box(0, 0.274, 0.434, 2 * edge, 0.641, 0.198, slate)
        for u in row(2 * edge, max(1, round(w / 1.49))):
            plane(u, 1.579, 0.227, 1.173, 1.888, "604937")
            box(u, 1.884, 0.433, 0.039, 2.289, 0.112, wood)
            box(u, 0.816, 0.39, 0.937, 0.085, 0.202, wood)
            for a in row(0.827, 4):
                turned(u + a, 0.866, 0.361, [(0, 0.056), (0.189, 0.056), (0.242, 0.031), (0.313, 0.03)], "6f8546", 7)
        canvas(0, w - 0.166, 0.916, 2.827 + dy, "892637")
        text("BIERE ARTOIS" if i == 20 else "ARTOIS", 0, 3.491 + dy, 0.55, w - 0.243, 0.347, "922e2a")
        if i == 21:
            _, x, d, *_ = next(r for r in plan["stands"] if r[0] == 21)
            table(x, d, 0, True)
    for x in row(w, 3 if i == 20 else 1):
        round_top(x, 5.495 + dy, 1.211 if i != 14 else 1.482, 1.638, cream)
        sash(x, 9.174 + dy, 1.201, 1.76, 2, 0, cream)
    for y in (4.412, 6.324, 7.764, 10.322):
        course(w, y + dy, sand)


def wrap_side(i, w, grade):
    dy = 25.53 - grade
    head = 3.009 + dy
    shop(w, 11.83 + dy, brick, brick, head, 3.965 + dy, 0.236, brick)
    if i == 18:
        case(0, 1.792, True, cream, head)
        box(0, 0.041, 0.332, 1.741, 0.068, 0.416, slate)
        for u in (-0.54, 0, 0.54):
            plane(u, 1.987, 0.093, 0.466, 0.306, "fff2d6")
            disc(u, 2.026, 0.098, 0.091, "a36a35")
            disc(u, 2.026, 0.101, 0.063, "63893a")
            for j in range(3):
                plane(u, 1.908 - j * 0.017, 0.098, 0.252 - j * 0.043, 0.009, iron)
        for i in range(8):
            plane(-0.707 + i * 0.202, 1.061, 0.108, 0.186, 0.642, wood if i % 2 else "92643d")
        plane(0, 1.405, 0.112, 1.703, 0.072, silver)
        for y in (1.868, 1.265):
            box(-0.638, y, 0.177, 0.056, 0.059, 0.11, lead)
        box(-0.638, 1.564, 0.246, 0.042, 0.65, 0.054, silver)
        text("126", 0, 2.719, 0.168, 0.261, 0.137, cream)
        for s in sides:
            pier(s * (w / 2 + 0.896) / 2, w / 2 - 0.896, brick, head)
        text("CHEE", -0.934, 3.724 + dy, 0.555, 0.868, 0.253, white)
        text("KOFTE", -0.934, 3.393 + dy, 0.555, 0.926, 0.267, white)
        text("&", -0.131, 3.55 + dy, 0.555, 0.522, 0.541, "e28930")
        text("WRAPS", 0.807, 3.552 + dy, 0.554, 1.275, 0.373, white)
        sash(0, 5.866 + dy, 1.361, 2.073, 2, 0, white)
        high_light(0, 9.496 + dy, 1.293, 1.743)
    else:
        for x in row(w, 5):
            for s in sides:
                pier(x + s * (w / 10 + 0.41175), w / 10 - 0.8235, brick, head)
            display(x, 1.647, head, cream)
            box(x, 0.268, 0.474, 1.742, 0.682, 0.248, slate)
            for y in (5.868, 9.555):
                sash(x, y + dy, 1.124, 1.906, 2, 0, cream)
        text("CHEE KOFTE & WRAPS", -3.526, 3.47 + dy, 0.547, 4.163, 0.298, white)


def embroidery(w, h):
    edge = shop(w, h, "9c6147", ink, 2.973, 3.517, 0.169, slate)
    x = -edge + 0.649
    panes(edge, x, 1.298, 2.973, iron)
    for y in (5.192, 8.455):
        box(0, y, 0.163, w - 0.504, 2.168, 0.049, limestone)
        sash(0, y, w - 0.751, 1.914, 3, 0, ink)
        bars(0, y - 0.874, w - 0.624, 0.396, 0.27)
    products(0.656, 2.904)
    canvas(0, w - 0.075, 1.834, 2.682, "50988a")
    for x in row(w - 0.161, 13):
        rod((x, 3.117, 0.423), (x, 2.694, 1.844), 0.018, "d3d9b8", 5)
    box(0, 2.547, 1.839, w - 0.082, 0.279, 0.033, ink)
    text("BORDUURWERK.BE", 0, 2.551, 1.863, 2.769, 0.182, white)
    plane(0.64, 2.072, 0.514, 2.949, 0.684, ink)
    text("BORDUURWERK.BE", 0.64, 2.239, 0.531, 2.522, 0.188, white)
    for j, u in enumerate(row(2.449, 5)):
        disc(0.64 + u, 1.915, 0.533, 0.121, cloth[j])


def stair(w, h):
    # From the street the treads rise right to left behind the tall pane.
    shop(w, h, slate, lead, 2.887, 3.057, 0.287, lead, False)
    case(-1.126, 1.439, True, ink, 2.887)
    box(-1.126, 0.04, 0.329, 1.381, 0.059, 0.388, slate)
    for j in range(7):
        plane(-1.126 - j * 0.039, 0.229 + j * 0.173, 0.099, 0.939 - j * 0.09, 0.081, wood)
    text("151", -1.126, 1.881, 0.151, 0.347, 0.176, cream)
    box(-1.965, 1.47, 0.56, 0.163, 0.441, 0.047, silver)
    for y in (1.364, 1.469, 1.574):
        disc(-1.966, y, 0.592, 0.032, lead)
    box(-1.126, 0.699, 0.174, 0.431, 0.08, 0.019, silver)
    box(-1.126, 0.703, 0.192, 0.387, 0.047, 0.021, ink)
    case(0.714, 2.246, False, ink, 2.887)
    plane(0, 5.267, 0.192, w - 0.624, 4.417, "1d2931")
    with finish("Glas"):
        plane(0, 5.248, 0.52, w - 0.624, 4.421, "8ca3af")
    for s in sides:
        box(s * (w - 0.315) / 2, 5.21, 0.314, 0.322, 4.636, 0.457, lead)
    # Treads turn back at the landing. Keep the lower flight inside the
    # right pane and the rail behind the glass, clear of the door reveal.
    for j in range(12):
        x = 1.662 - 0.173 * j
        y = 0.334 + 0.197 * j
        box(x, y, 0.284, 0.192, 0.078, 0.312, wood)
        if j % 2 == 0:
            rod((x, y, 0.427), (x, y + 0.723, 0.427), 0.014, silver)
    rod((1.684, 1.031, 0.44), (-0.267, 3.253, 0.44), 0.029, wood)
    rod((1.74, 0.174, 0.234), (-0.256, 2.45, 0.234), 0.062, iron)
    box(-0.74, 3.098, 0.332, 1.72, 0.082, 0.27, wood)
    for j in range(12):
        box(-1.468 + 0.253 * j, 3.263 + 0.184 * j, 0.334, 0.251, 0.061, 0.214, "715339")
    rod((-1.507, 3.181, 0.293), (1.446, 5.326, 0.293), 0.054, iron)
    for j in range(6):
        box(0, 7.563 + j * 0.168, 0.211, w - 0.576, 0.087, 0.19, iron)


def boutique(w, h):
    edge = shop(w, h, "e4dbcf", ink, 3.127, 4.312, 0.236, cream, False)
    panes(edge, edge - 0.602, 1.204, 3.127, lead)
    rail(-0.664, 3.597, cloth, wood, "ffeabe")
    text("CYAANKALI", -0.629, 0.574, 0.535, 2.746, 0.338, white)
    canvas(0, w - 0.388, 2.031, 2.673, "edb353")
    board(17, "CYAANKALI", ink, cream)
    for y in (4.603, 4.871, 7.673, 9.983):
        course(w, y, lead, 0.068)
    for x in row(w - 0.206, 3):
        high_light(x, 6.41, 1.102, 2.208, lead, slate)
        box(x, 7.967, 0.308, 1.373, 0.088, 0.233, ink)
        sash(x, 9.186, 1.041, 1.179, 2, 0, lead)


if __name__ == "__main__":
    houses = {
        0: pharmacy,
        1: office,
        2: gilt,
        3: mint_house,
        4: akiba,
        5: waffle,
        11: planet,
        12: barber,
        13: palbu,
        15: embroidery,
        16: stair,
        17: boutique,
    }
    for i, (_, _, a, b, u, d, grade, top) in enumerate(plan["fronts"]):
        with elevation(plan, (a, b), (u, d), grade) as width:
            if 6 <= i <= 8:
                liberty(i, width, grade)
            elif i in (14, 20, 21):
                pub(i, width, grade)
            elif i in (18, 19):
                wrap_side(i, width, grade)
            elif i in (9, 10):
                restaurants(i, width, top - grade)
            else:
                houses[i](width, top - grade)
    export("DiestSalon")
