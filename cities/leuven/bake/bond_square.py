"""Bondgenotenlaan around the square, April 2026.

Each chamfer and side street has its own wall direction. All bay widths and
street levels come from the same plan the game uses for walking.
"""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import box, rod
from bond_gallery import pier
from bond_station import (
    brown,
    curved_rail,
    house,
    ledge,
    lights,
    pale,
    sides,
    vent,
)
from diest_fashion import arch_head, cream, display, door, dormer
from diest_gables import restore, steps
from diest_spar import brick, gold, oak, red, stone, white
from diest_west import (
    arc,
    blade,
    case,
    cornice,
    disc,
    elevation,
    export,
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

plan = json.loads((here.parents[2] / "shared/bondSquare.json").read_text())
yellow = "ffc817"
teal = "029eac"
lime = "acd938"
purple = "503580"
orange = "e36130"
green = "008365"


def lobby(x, w, h, col):
    # A cool unlit vestibule behind the inset glass. Keep shop shelves
    # out of the bank, restaurant and private stair entrances.
    case(x, w, True, col, h)
    box(x, 0.04, 0.329, w - 0.05, 0.059, 0.391, lead)
    plane(x, 1.35, 0.094, w * 0.82, 2.52, "34414a")
    plane(x, 1.13, 0.098, w * 0.63, 2.04, "242b30")
    for dx in row(w - 0.15, 3):
        plane(x + dx, 2.31, 0.102, 0.136, 0.021, cream)
    if w > 2:
        box(x, 1.205, 0.162, 0.042, 2.409, 0.049, ink)


def bays(w, n, h, frame=white, base=0.46, rounded=0):
    step = (w - 0.35) / n
    for x in row(w - 0.35, n):
        display(x, step - 0.23, h, frame, True)
        plane(x, h * 0.48, 0.176, step - 0.347, h * 0.879, "3e5054")
        for u in row(step - 0.527, 3):
            plane(x + u, h * 0.528, 0.19, (step - 0.564) / 3, h * 0.61, "324249")
        box(x, base / 2 - 0.08, 0.4, step - 0.2, base + 0.16, 0.32, limestone)
        if rounded:
            arch_head(x, step - 0.26, h - rounded - 0.07, rounded, h + 0.105, limestone)
        box(x, h - rounded - 0.24, 0.51, step - 0.21, 0.077, 0.077, frame)
    for x in row(step * (n + 1), n + 1):
        pier(x, 0.249, h, limestone)


def julius(w, h):
    # The green arches, doors, bread shelves and lettering already belong
    # to leuvenBondgenotenlaan.ts. End the new wall at their lintel.
    top = 12.491
    restore(w, h, top, pale)
    box(0, (top + 3.89) / 2, 0.023, w, top - 3.89, 0.21, pale)
    box(0, 3.966, 0.264, w, 0.164, 0.574, stone)
    cornice(w, top - 0.233)
    for x in row(w - 0.441, 3):
        for y in (6.093, 10.168):
            sash(x, y, 1.421, 2.528, 2, 2, oak)
            arc(x, y + 1.268, 0.372, 0.761, 0.213, 0.114, limestone)
            for s in sides:
                box(x + s * 0.814, y, 0.209, 0.162, 2.683, 0.187, sand)
                box(x + s * 0.814, y + 1.271, 0.244, 0.268, 0.206, 0.206, limestone)
    curved_rail(0, 4.586, 2.598)
    box(0, 8.107, 0.203, w, 0.164, 0.301, limestone)
    # The stepped shoulders curl into a narrow attic window.
    for i in range(13):
        t = i / 12
        span = 2.704 + (w - 2.704) * (1 - sin(t * pi / 2)) ** 1.65
        box(0, top + 0.077 + i * 0.162, -0.258, span, 0.17, 0.829, pale)
    for s in sides:
        disc(s * 2.85, top + 0.306, 0.182, 0.318, sand)
        disc(s * 2.85, top + 0.306, 0.198, 0.203, pale)
    sash(0, top + 1.01, 1.117, 1.62, 2, 1, oak, z=0.235)
    box(0, top + 2.026, 0.144, 3.163, 0.169, 0.397, limestone)
    arc(0, top + 2.047, 0.315, 1.559, 0.404, 0.119, sand)


def shutter(w, h):
    top = 12.48
    house(w, h, pale, 4.09, 3.47, lead, eave=top)
    lights(w, top, 4.09, 3)
    box(0, top + 0.63, -0.619, w - 0.067, 1.34, 1.267, lead)
    for s in sides:
        dormer(s * 2.37, top, 1.308)
        box(s * (w / 2 - 0.389), 1.807, 0.371, 0.762, 4.468, 0.341, lead)
    box(0, 1.58, 0.351, w - 1.48, 3.788, 0.24, iron)
    box(0, 3.295, 0.48, w - 1.11, 0.121, 0.348, stone)
    for j in range(31):
        box(0, 0.086 + j * 0.099, 0.469, w - 1.52, 0.081, 0.036, lead)


def base(w, h):
    top = 12.83
    house(w, h, brick, 4.19, 3.353, white, masonry=True, eave=top)
    box(0, 7.931, 0.145, w - 1.379, 7.468, 0.121, limestone)
    for y in (6.19, 9.964):
        for x in row(w - 1.501, 6):
            sash(x, y, 1.287, 2.533, 2, 1, iron, z=0.267)
            railing(x, y - 1.263, 1.397, 0.45)
    box(0, top + 0.881, -0.453, w - 0.12, 1.89, 0.962, iron)
    for x in row(w - 0.532, 4):
        dormer(x, top + 0.066, 1.309)
    door(0, 2.062, 3.363, iron)
    for s, col, word in ((-1, yellow, "Telenet"), (1, teal, "BASE")):
        x = w * s / 4
        plane(x, 3.748, 0.533, w / 2 - 0.024, 0.814, col)
        text(word, x, 3.754, 0.549, 2.32, 0.44, ink if s < 0 else white)
        blade((w / 2 - 0.382) * s, 3.43, 0.79, 0.702, col, word, ink if s < 0 else white)
        for k in range(3):
            u = s * (1.843 + k * 1.52)
            display(u, 1.48, 3.359, iron, True)
            if k == 1:
                phones(u, 0.413, 1.39)
            else:
                plane(u, 1.712, 0.35, 1.288, 2.56, col)
                text(word, u, 2.394, 0.362, 1.063, 0.227, white if s > 0 else ink)
                disc(u, 1.451, 0.368, 0.499, white)
                box(u, 1.437, 0.393, 0.366, 0.687, 0.04, ink)
                plane(u, 1.452, 0.419, 0.319, 0.579, col)
        rod((s * 1.08, 0, 0.434), (s * 1.08, 3.358, 0.434), 0.117, col, 16)


def arches(x, y, d):
    for s in sides:
        arc(x + s * 0.154, y - 0.17, d, 0.154, 0.362, 0.057, yellow)


def restaurant(w, h, n, entry=False, flag=False):
    house(w, h, brick, 4.459, 3.73, limestone, masonry=True)
    lights(w, h, 4.459, n, rounded=True)
    for j in range(n + 1):
        u = (w - 0.284) * (j / n - 0.5)
        box(u, (h + 4.41) / 2, 0.155, 0.258, h - 4.39, 0.175, sand)
        for y in (4.72, 8.85, h - 0.596):
            box(u, y, 0.214, 0.373, 0.243, 0.204, limestone)
    for x in row(w - 0.35, n):
        disc(x, 9.808, 0.189, 0.381, sand)
        disc(x, 9.808, 0.21, 0.286, limestone)
        disc(x, 9.808, 0.225, 0.159, stone)
    if entry:
        lobby(0, w - 0.47, 3.715, ink)
        ledge(0, 4.542, w - 0.235, True)
        box(0, 3.902, 0.507, w - 0.396, 1.013, 0.115, ink)
        for j in range(5):
            box(0, 3.532 + j * 0.185, 0.578, w - 0.433, 0.059, 0.03, brown)
        arches(0, 3.878, 0.611)
    else:
        bays(w, n, 3.719, white, 0.465)
        for x in row(w - 0.35, n):
            plane(x, 2.022, 0.231, 1.175, 0.77, "343d30")
            arches(x, 2, 0.266)
            box(x, 0.837, 0.292, 1.229, 0.128, 0.346, oak)
        if flag:
            blade(-0.69, 3.437, 0.73, 0.697, "163327", "M", yellow)


def repair(w, h):
    house(w, h, cream, 4.15, 3.217, iron)
    lights(w, h, 4.15, 2, guards=True)
    ledge(0, 4.463, w - 0.812)
    for x in [-1.912, 0.359, 1.378]:
        display(x, 1.043, 3.209, iron, True)
        phones(x, 0.36, 0.991)
    door(-0.78, 1.153, 3.233, ink)
    lobby(2.256, 0.835, 3.193, brown)
    plane(-0.348, 3.637, 0.54, w - 1.184, 0.846, lime)
    text("5G PHONES", -0.356, 3.66, 0.553, 3.772, 0.464, iron)
    text("REPAIR", 0.411, 2.629, 0.518, 1.83, 0.24, lime)


def jewellery(w, h):
    house(w, h, brick, 4.19, 3.487, cream, masonry=True)
    lights(w, h, 4.19, 3, rounded=True)
    ledge(0, 4.469, 2.15, True)
    door(0.63, 1.29, 3.489, oak)
    lobby(2.392, 1.351, 3.465, brown)
    for u in (-2.326, -0.807):
        display(u, 1.447, 3.49, brown, True)
        if u < -1:
            plane(u, 1.714, 0.398, 1.33, 2.87, "a52a38")
            text("I.Ma.Gi.N", u, 1.968, 0.413, 1.157, 0.18, white)
        else:
            for j, dx in enumerate(row(1.235, 3)):
                height = 0.77 + 0.226 * j
                box(u + dx, height / 2, 0.287, 0.342, height, 0.341, cream)
                disc(u + dx, height + 0.145, 0.32, 0.151, iron)
                arc(u + dx, height + 0.083, 0.34, 0.103, 0.119, 0.021, gold)
    text("I.Ma.Gi.N", -0.839, 3.855, 0.558, 2.652, 0.33, iron)
    blade(-2.906, 3.423, 0.782, 0.741, white, "I.Ma.Gi.N", ink)


def bank_side(w, h):
    house(w, h, pale, 4.274, 3.911, limestone)
    lights(w, h, 4.274, 5, rounded=True)
    bays(w, 5, 3.91, white, 0.62, 0.936)
    for x in (-4.65, 4.65):
        blade(x, 3.66, 0.714, 0.64, purple, "beObank")


def bank(w, h):
    house(w, h, sand, 4.274, 3.867, limestone)
    lights(w, h, 4.274, 1, rounded=True)
    curved_rail(0, 4.44, 2.526)
    lobby(0.647, 1.116, 3.86, white)
    display(-0.647, 1.116, 3.86, white, True)
    plane(-0.647, 1.774, 0.22, 1.025, 2.722, "475858")
    box(-0.647, 0.198, 0.408, 1.2, 0.732, 0.305, limestone)
    pier(0, 0.204, 3.98, limestone)
    for x in (-0.647, 0.647):
        plane(x, 3.365, 0.524, 1.093, 0.885, purple)
        text("beObank", x, 3.148, 0.529, 0.923, 0.194, white)
        arch_head(x, 1.087, 3.215, 0.552, 4.05, limestone)
        box(x, 2.901, 0.525, 1.125, 0.075, 0.076, white)
    blade(1.295, 3.62, 0.72, 0.701, purple, "beObank")


def atm(w, h):
    house(w, h, cream, 4.27, 3.754, purple)
    lights(w, h, 4.27, 3, rounded=True)
    for x in row(w - 0.702, 3):
        ledge(x, 4.537, 1.804)
    text("beObank", 0, 3.982, 0.551, 3.127, 0.356, white)
    for j, x in enumerate(row(w - 0.442, 5)):
        display(x, (w - 0.456) / 5, 3.742, white)
        plane(x, 1.801, 0.209, 1.55, 3.54, "4b5656")
        if j == 0:
            plane(x, 1.871, 0.387, 1.49, 3.519, purple)
    for k in range(41):
        a, b = [(0.212 + 1.548 * (k + t) / 41) * pi for t in (0, 1)]
        rod(
            (1.17 * cos(a), 1.727 + 1.17 * sin(a), 0.542), (1.17 * cos(b), 1.727 + 1.17 * sin(b), 0.542), 0.094, red, 7
        )
    box(0, 1.138, 0.524, 0.879, 0.94, 0.171, ink)
    plane(0, 1.23, 0.618, 0.647, 0.474, silver)
    plane(0, 1.263, 0.623, 0.523, 0.317, "3b5477")
    box(0, 0.828, 0.689, 0.691, 0.065, 0.209, lead)
    for dx in row(0.278, 3):
        for j in range(4):
            box(dx, 0.864, 0.638 + j * 0.04, 0.071, 0.011, 0.029, silver)


def bow(w, h):
    house(w, h, sand, 4.32, 3.936, limestone)
    bays(w, 3, 3.934, ink, 0.624, 0.817)
    box(2.072, 1.31, 0.534, 1.765, 3.109, 0.074, ink)
    for x in row(1.68, 9):
        box(x + 2.072, 1.49, 0.592, 0.023, 2.689, 0.04, lead)
    for y in (6.59, 11.027):
        box(-0.846, y, 0.362, 3.772, 4.472, 0.634, sand)
        for x in row(3.441, 3):
            sash(x - 0.846, y, 0.98, 2.794, 2, 1, brown, z=0.775)
        sash(2.061, y, 1.152, 2.596, 2, 1, brown)
        box(-0.846, y - 1.566, 0.507, 4, 0.199, 0.83, limestone)


def gothic(w, h):
    house(w, h, brick, 4.444, 3.974, sand, masonry=True)
    bays(w, 5, 3.965, iron, 0.657, 0.903)
    for x in row(w - 0.35, 5):
        for j in range(1, 6):
            a = pi * j / 6
            rod((x, 2.987, 0.561), (x + 0.946 * cos(a), 2.987 + 0.86 * sin(a), 0.561), 0.022, silver)
        for y in (6.628, 10.914):
            sash(x, y, 1.422, 2.946, 2, 2, iron)
            arc(x, y + 1.458, 0.386, 0.719, 0.467, 0.104, sand)
            box(x, y + 1.969, 0.358, 0.173, 0.231, 0.124, pale)
            if y < 7:
                ledge(x, 4.933, 1.764, True)
    plane(-2.187, 2.355, 0.562, 1.715, 0.956, red)
    text("TE HUUR", -2.187, 2.329, 0.568, 1.35, 0.279, white)


def deutsche(w, h):
    house(w, h, pale, 4.306, 3.652, limestone)
    lights(w, h, 4.304, 3)
    lobby(-0.541, 1.357, 3.647, white)
    for x in (-2.664, 0.974, 2.894):
        display(x, 1.414, 3.637, iron, True)
        plane(x, 1.932, 0.284, 1.346, 2.95, "8c958e")
        box(x, 0.242, 0.4, 1.48, 0.834, 0.335, stone)
        box(x, 2.574, 0.513, 1.432, 0.087, 0.047, white)
    for x in (-1.637, 0.179, 1.941):
        pier(x, 0.326, 3.713, pale)
    text("Deutsche Bank", -0.44, 3.963, 0.548, 5.082, 0.418, lead)
    box(3.004, 8.885, 0.395, 1.748, 9.163, 0.741, limestone)
    for y in (6.635, 11.041):
        sash(3.004, y, 1.217, 2.807, 1, 1, iron, z=0.847)
    for y in (4.382, 8.784, 13.438):
        box(3.004, y, 0.505, 1.943, 0.258, 0.963, stone)


def vapor(w, h):
    house(w, h, brick, 4.264, 3.83, limestone, masonry=True, eave=13.657)
    lights(w, 13.657, 4.264, 3, rounded=True)
    for s in sides:
        ledge(s * 1.93, 4.46, 1.732)
    box(0, 8.771, 0.338, 2.035, 9.054, 0.653, limestone)
    for y in (6.773, 11.199):
        sash(0, y, 1.61, 2.792, 2, 1, iron, z=0.758)
    dormer(0, 13.682, 1.814)
    door(-2.09, 1.497, 3.82, iron)
    plane(-2.09, 3.461, 0.526, 1.517, 0.707, iron)
    for x in (-0.221, 1.846):
        display(x, 1.64, 3.819, iron, True)
        vent(x, 1.667)
        for y in (0.751, 3.593):
            plane(x, y, 0.522, 1.591, 0.15, orange)
        plane(x, 2.107, 0.523, 1.072, 0.932, orange)
        plane(x, 2.107, 0.528, 1.019, 0.876, brown)
        for j, t in enumerate(("VAPOR", "SHOP")):
            text(t, x, 2.247 - 0.263 * j, 0.537, 0.846, 0.185, white)
    for x in (-1.196, 0.795):
        pier(x, 0.317, 3.967, limestone)
    blade(2.84, 3.411, 0.909, 0.985, orange, "VAPOR SHOP")


def stone_house(w, h):
    house(w, h, sand, 4.279, 3.74, limestone, eave=13.226)
    lights(w, 13.226, 4.28, 3)
    ledge(0, 4.435, w - 0.349, True)
    lobby(-1.69, 1.467, 3.724, brown)
    for x in row(1.34, 11):
        box(x - 1.69, 1.797, 0.514, 0.041, 3.736, 0.071, iron)
    for j in range(5):
        rod((-2.393, 1.024 + j * 0.647, 0.57), (-0.985, 0.414 + j * 0.647, 0.57), 0.048, oak)
    for x in (-0.019, 1.608):
        display(x, 1.338, 3.735, iron)
        vent(x, 1.415)
        box(x, 2.684, 0.518, 1.356, 0.082, 0.041, sand)


def century(w, h):
    house(w, h, brick, 4.333, 3.445, orange, masonry=True, eave=14.831)
    lights(w, 14.831, 4.333, 4)
    for x in (-3.283, -1.644, 0.011):
        display(x, 1.609, 3.449, ink, True)
    lobby(1.727, 1.308, 3.443, ink)
    for x in (0.959, 2.554):
        pier(x, 0.299, 3.575, brick)
    text("CENTURY 21", -0.738, 3.919, 0.56, 4.951, 0.45, white)
    disc(2.096, 3.903, 0.557, 0.382, white)
    text("21", 2.096, 3.907, 0.568, 0.516, 0.374, ink)
    # The pharmacy's narrow brick doorway shares the wall of number 90.
    door(3.393, 1.212, 3.43, iron)
    disc(3.393, 2.993, 0.542, 0.238, white)
    cross(3.393, 2.993, 0.55, 0.306, red)


def cross(x, y, d, w, c):
    for a, b in ((1, 0.342), (0.342, 1)):
        box(x, y, d, w * a, w * b, 0.069, c)


def pharmacy(w, h):
    house(w, h, brick, 4.446, 3.921, limestone, masonry=True)
    lights(w, h, 4.45, 3, rounded=True)
    ledge(0, 4.544, w - 0.385)
    display(0, 3.985, 3.898, white, True)
    arch_head(0, 3.912, 3.421, 0.453, 4.178, limestone)
    for s in sides:
        pier(s * 2.284, 0.586, 4.01, limestone)
        box(s * 1.07, 1.921, 0.531, 0.078, 3.737, 0.06, white)
    box(0, 3.029, 0.524, 3.965, 0.11, 0.087, white)
    box(0, 0.288, 0.411, 4, 0.956, 0.318, stone)
    plane(0, 1.422, 0.58, 3.881, 1.263, "a9c5bd")
    text("APOTHEEK", 0, 1.667, 0.591, 3.213, 0.384, "d05e48")
    text("MEDI-MARKET", 0, 1.207, 0.592, 2.931, 0.241, green)
    for a, b in ((1, 0.323), (0.323, 1)):
        box(-2.603, 3.783, 0.826, 0.111, b, a, green)


def chamfer(w, h):
    house(w, h, brick, 4.447, 3.923, limestone, masonry=True)
    lights(w, h, 4.448, 1)
    bays(w, 1, 3.911, white, 0.466, 0.498)


def square(w, h):
    house(w, h, brick, 4.45, 3.959, limestone, masonry=True)
    lights(w, h, 4.45, 5, rounded=True)
    bays(w, 5, 3.94, white, 0.673, 0.535)
    ledge(-2.21, 4.527, 2.671, True)
    steps(-2.21, h - 0.288, 4.566, 2.346, 5, brick)
    sash(-2.21, h + 0.515, 1.171, 1.351)


def pavement(x, d, h):
    if h > 2:
        box(x, 0.059, d, 0.352, 0.105, 0.369, ink)
        rod((x, 0, d), (x, h, d), 0.023, white)
        box(x + 0.206, h - 0.812, d, 0.416, 1.641, 0.037, lime)
        for j, c in enumerate("5G"):
            text(c, x + 0.206, h - 0.417 - 0.504 * j, d + 0.023, 0.337, 0.403, iron)
    else:
        for s in sides:
            for a in sides:
                rod((x + s * 0.242, 0.02, d + a * 0.212), (x + s * 0.242, h, d), 0.023, iron)
        box(x, 0.577, d, 0.532, 0.891, 0.061, white)
        text("5G", x, 0.807, d + 0.036, 0.389, 0.206, iron)
        plane(x, 0.543, d + 0.038, 0.486, 0.218, lime)
        text("REPAIR", x, 0.54, d + 0.041, 0.445, 0.087, ink)


if __name__ == "__main__":
    builders = (
        julius,
        shutter,
        base,
        lambda w, h: restaurant(w, h, 5),
        lambda w, h: restaurant(w, h, 1, entry=True),
        lambda w, h: restaurant(w, h, 1),
        lambda w, h: restaurant(w, h, 2, flag=True),
        repair,
        jewellery,
        bank_side,
        bank,
        atm,
        bow,
        gothic,
        deutsche,
        vapor,
        stone_house,
        century,
        pharmacy,
        chamfer,
        square,
    )
    for i, (build, (_, _, a, b, u, d, grade, top)) in enumerate(zip(builders, plan["fronts"], strict=True)):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
            for index, x, depth, _, height in plan["stands"]:
                if index == i:
                    pavement(x, depth, height)
    export("BondSquare")
