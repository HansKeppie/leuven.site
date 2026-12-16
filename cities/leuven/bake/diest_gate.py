"""Both ends of the crossing at Diestsevest. July 2023 street elevations."""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import box, oval, rod, turned
from diest_arcade import round_top
from diest_coffee import doorway, flowers
from diest_east import motif, pier
from diest_fashion import cream, display, door, slate
from diest_gables import restore
from diest_piano import rounded
from diest_salon import panes, shop
from diest_spar import brick, gold, oak, red, stone, white
from diest_sports import course, high_light
from diest_terrace import herb, table
from diest_west import (
    arc,
    balusters,
    blade,
    disc,
    elevation,
    export,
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

plan = json.loads((here.parents[2] / "shared/diestGate.json").read_text())
sides = (-1, 1)
rust, clay, coffee, blue = "984834", "b85b45", "302326", "225293"


def plant(x, d):
    turned(x, -0.088, d, [(0, 0.164), (0.517, 0.261), (0.571, 0.272)], iron, 8)
    for j in range(10):
        a = j * 2.39
        p = x + 0.34 * sin(a), 1.118 + 0.137 * cos(j * 1.713), d + 0.322 * cos(a)
        rod((x, 0.421, d), p, 0.019, "3e6836")
        oval(*p, 0.083, 0.177, 0.067, "607c3e" if j % 2 else "47733c", 6)


def line_of_tables(i):
    for index, u, d, _, top in plan["stands"]:
        if index != i:
            continue
        if top > 1.1:
            plant(u, d)
        elif not any(idx == i and abs(x - u + 0.575) < 0.001 for idx, x, *_ in plan["stands"]):
            table(u + 0.575, d, 0)


def shutter(w, t):
    # Number 261 has an open lattice grille. The opposite shop has
    # a solid, half-lowered roller blind with a smaller door beside it.
    h = 11.83
    restore(w, t, h, rust)
    e = shop(w, h, rust, white, 3.027, 3.562, 0.157, stone)
    panes(e, -1.749, 1.203, 3.027, silver)
    doorway(-1.749, 1.203, lead, "store")
    pier(-1.058, 0.169, 3.098, stone)
    plane(-1.749, 1.372, 0.159, 1.061, 2.4, "a9b5b2")
    for x in (-1.941, -1.565):
        arc(x, 2.049, 0.177, 0.179, 0.182, 0.027, iron)
        box(x - 0.17, 1.139, 0.183, 0.027, 1.852, 0.023, iron)
    text("261", -2.47, 1.728, 0.591, 0.212, 0.118, ink)
    # The unlit window behind the grille is darker than its metal links.
    plane(0.746, 1.517, 0.358, 3.291, 2.911, "262b32")
    for y in (0.469, 1.019, 1.569):
        box(0.782, y, 0.386, 3.054, 0.051, 0.056, lead)
        for j in range(7):
            plane(-0.498 + j * 0.391, y + 0.128, 0.429, 0.227, 0.205, ["444043", "625f5a", "556769"][j % 3])
    for j in range(21):
        y = 0.045 + j * 0.144
        box(0.743, y, 0.545, 3.319, 0.043, 0.049, silver)
        for u in row(3.017, 10):
            box(0.743 + u + 0.071 * (-1) ** j, y + 0.07, 0.545, 0.036, 0.105, 0.043, silver)
    # Three projecting windows below a bowed balcony.
    box(0, 5.336, 0.327, w - 0.314, 3.364, 0.764, limestone)
    for x in (-1.552, 0, 1.552):
        sash(x, 5.347, 1.253, 2.732, 1, 0, cream, 0.713)
        high_light(x, 9.457, 1.149, 2.551, cream)
        motif(x, 11.132, 0.193, 0.814)
    box(0, 3.67, 0.556, w - 0.173, 0.178, 0.948, stone)
    box(0, 3.859, 0.473, w - 0.364, 0.153, 0.988, rust)
    rounded(0, 7.867, 4.492)
    for x in (-1.463, 0.672, 1.52):
        herb(x, 7.973, 0.47)


def office(w, t):
    h = 12.867
    restore(w, t, h, "895342")
    edge = shop(w, h, "975846", ink, 3.021, 3.891, 0.431, iron)
    panes(edge, -1.672, 1.083, 3.021, iron)
    doorway(-1.672, 1.083, iron, "store")
    plane(-0.046, 3.45, 0.541, 4.459, 0.727, red)
    text("Adecco", -0.083, 3.46, 0.56, 2.394, 0.406, white)
    for j in range(4):
        for k in range(3):
            u = 0.096 + k * 0.694
            y = 0.672 + j * 0.509
            plane(u, y, 0.331, 0.563, 0.435, white)
            plane(u, y + 0.151, 0.345, 0.563, 0.13, red)
            for m in range(3):
                plane(u, y + 0.019 - m * 0.071, 0.351, 0.38 - m * 0.047, 0.021, iron)
    for y in (4.38, 6.82, 7.573, 10.43, 11.349):
        course(w, y, limestone, 0.126)
    for y in (5.933, 9.244, 11.688):
        for x in (-1.664, 0, 1.664):
            sash(x, y, 1.036 if x else 1.463, 2.232 if y < 11 else 1.283, 2 if not x else 1, 0, iron)
            if y < 11:
                box(x, y + 1.251, 0.211, 1.35 if x else 1.712, 0.296, 0.218, limestone)
                motif(x, y + 1.227, 0.393, 0.811)
    balusters(0, 4.137, w - 0.343, 0.537)
    box(0, 4.049, 0.346, w, 0.18, 0.662, limestone)
    for j in range(5):
        motif((j - 2) * 0.258, 7.602, 0.264, 0.571)
    for x in row(w - 0.4, 9):
        box(x, h - 0.41, 0.249, 0.225, 0.412, 0.312, stone)


def domino(x, y, z):
    # Red single pip over blue double, set on the diagonal.
    box(x, y, z, 0.611, 0.333, 0.063, white, pi / 4)
    for a, c in zip(sides, (blue, red)):
        box(x + a * 0.099, y + a * 0.099, z + 0.036, 0.257, 0.27, 0.034, c, pi / 4)
    for dx, dy in [(0.099, 0.099), (-0.157, -0.099), (-0.041, -0.099)]:
        disc(x + dx, y + dy, z + 0.059, 0.042, white, 10)


def pizza(w, t, side=False):
    # Both gables share one absolute cornice level above the sloping street.
    h = 36.756 - plan["fronts"][3 if side else 2][6]
    restore(w, t, h, clay, 6.944)
    e = shop(w, h, clay, clay, 2.965, 3.897, 0.293, clay)
    span = e / (2 if side else 1)
    if side:
        for i, x in enumerate(row(2 * e, 4)):
            b = span - 0.859
            display(x, b, 2.965, ink)
            plane(x, 2.738, 0.517, b, 0.084, red)
            if i == 0:
                for j, word in enumerate(("know", "the", "craving")):
                    text(word, x, 2.325 - j * 0.331, 0.529, b * 0.669, 0.246, white)
            else:
                plane(x, 1.238, 0.346, b * 0.783, 0.816, "decfb7")
                disc(x, 1.21, 0.36, 0.359, "bd6a3b")
            for a in sides:
                box(x + a * (b + 0.427) / 2, 1.26, 0.251, 0.433, 3.43, 0.556, clay)
                for j in range(4):
                    box(x + a * (b + 0.427) / 2, 0.348 + 0.762 * j, 0.531, 0.437, 0.116, 0.061, "f2d9be")
        signs = [0]
    else:
        for a in sides:
            mid = a * span * 0.5
            u = mid + 1.209
            width = 1.462
            # The two separate shop doors repeat along the cream bands.
            for s in sides:
                left, right = (mid - span / 2, u - width / 2) if s < 0 else (u + width / 2, mid + span / 2)
                display((left + right) / 2, right - left, 2.965, iron)
                box((left + right) / 2, 0.338, 0.497, right - left, 1.012, 0.189, "a39e92")
                plane((left + right) / 2, 0.579, 0.604, right - left, 0.042, lead)
            door(u, width, 2.965, iron)
            doorway(u, width, iron, "coffee")
            box(mid - 0.882, 0.414, 0.61, 0.914, 0.496, 0.076, "772522")
            plane(mid - 1.42, 1.738, 0.514, 0.849, 1.228, "225996" if a < 0 else "ccb691")
            text("PIZZA", mid - 1.42, 1.973, 0.523, 0.707, 0.162, white)
            disc(mid - 1.42, 1.493, 0.523, 0.289, "d98d49")
            for j in range(7):
                disc(mid - 1.42 + 0.179 * sin(j * 2.1), 1.5 + 0.17 * cos(j * 1.42), 0.54, 0.043, red)
            box(mid + 0.371, 1.91, 0.516, 0.093, 2.087, 0.058, iron)
        box(0, 1.383, 0.28, 0.727, 3.297, 0.629, clay)
        for j in range(4):
            box(0, 0.348 + 0.762 * j, 0.531, 0.721, 0.119, 0.162, cream)
        signs = [-span / 2, span / 2]
        line_of_tables(2)
        blade(w / 2 - 0.397, 3.661, 0.626, 0.674, blue, "PIZZA", white)
    for x in signs:
        domino(x - 1.989, 3.412, 0.595)
        text("Domino's Pizza", x + 0.294, 3.418, 0.654, 3.781, 0.377, white)
    for y in (4.068, 4.491, 5.369, 6.737, 7.476, 8.489, 9.991):
        course(w, y, "f2d9be", 0.172)
    for y in (5.736, 8.826):
        for x in row(w - 0.353, 3 if side else 4):
            sash(x, y, 1.243, 1.828, 2, 0, iron)
    box(0, h + 0.591, -1.135, 2.489, 1.481, 2.278, clay)
    box(0, h + 1.321, -1.092, 2.848, 0.216, 2.919, limestone)
    sash(0, h + 0.558, 1.22, 1.02, 2, 0, ink)


def coffee_bar(w, t, index):
    h = 37.81 - plan["fronts"][index][6]
    restore(w, t, h, rust, 3.966 if index == 5 else 6.93)
    e = shop(w, h, rust, iron, 3.053, 3.74, 0.226, stone)
    if index == 5:
        panes(e, 0, 1.816, 3.053, ink)
        doorway(0, 1.816, iron, "coffee")
        text("BROODJES & KOFFIEBAR", 0, 3.411, 0.551, w - 0.836, 0.177, cream)
        blade(-1.178, 4.118, 0.793, 0.57, coffee, "JAVA")
        for a in sides:
            pier(a * (w / 2 - 0.138), 0.243, 3.71, stone, True)
            box(a * 1.292, 7.708, 0.185, 0.211, 7.976, 0.247, limestone)
        sash(0, 5.622, 2.09, 2.828, 3, 0, cream, 0.458)
        round_top(0, 9.108, 2.021, 1.966, white)
        for y in (3.984, 7.784):
            box(0, y, 0.387, w - 0.257, 0.276, 0.824, stone)
            balusters(0, y + 0.091, w - 0.484, 0.762)
        for a in sides:
            rod((a * 1.493, h, 0.15), (0, h + 1.171, 0.15), 0.13, stone)
            box(a * 1.285, h + 0.352, 0.135, 0.265, 0.796, 0.426, limestone)
        box(0, h + 0.644, -0.469, 1.931, 1.428, 1.318, rust)
        sash(0, h + 0.652, 0.698, 0.938, 1, 0, cream, 0.226)
        oval(0, h + 1.382, 0.072, 0.213, 0.268, 0.206, stone)
        return
    if index == 6:
        panes(e, -2.384, 1.292, 3.053, ink)
        doorway(-2.384, 1.292, iron, "coffee")
        text("BLACK & WHITE", -0.17, 3.449, 0.553, w - 0.879, 0.442, white)
        text("BROODJES    -    KOFFIE    -    THEE", 0, 3.135, 0.552, 4.811, 0.097, cream)
        plane(-0.668, 1.531, 0.396, 1.954, 2.991, coffee)
        for j, (word, b) in enumerate((("IT'S", 0.631), ("Coffee", 1.229), ("O'CLOCK", 1.312), ("JAVA", 0.839))):
            text(word, -0.663, 2.329 - 0.399 * j, 0.522, b, 0.227, cream if j == 1 else white)
        box(0.406, 1.373, 0.524, 0.227, 3.35, 0.157, stone)
        box(1.805, 1.021, 0.319, 2.49, 0.129, 0.312, oak)
        for x in row(2.305, 6):
            oval(1.803 + x, 1.177, 0.323, 0.187, 0.076, 0.101, gold, 7)
        box(1.812, 0.314, 0.531, 2.707, 0.898, 0.108, stone)
    else:
        for x in row(e * 2, 2):
            display(x, e, 3.053, iron)
            plane(x, 0.645, 0.517, e, 0.981, stone)
            plane(x, 2.178, 0.527, 1.211, 0.634, coffee)
            text("JAVA", x, 2.183, 0.55, 0.872, 0.233, white)
            box(x, 1.369, 0.296, 2.614, 0.108, 0.328, oak)
            for u in row(2.132, 5):
                turned(x + u, 1.423, 0.291, [(0, 0.068), (0.161, 0.095), (0.179, 0.108)], cream, 8)
                disc(x + u, 1.516, 0.397, 0.039, coffee)
    line_of_tables(index)
    for y in (4.265, 5.832, 7.456, 8.398, 10.776):
        course(w, y, limestone, 0.114)
    for x in row(w - 0.592, 2):
        for y in (5.819, 9.541):
            sash(x, y, 2.049, 2.733, 3, 0, cream)
            for a in sides:
                box(x + a * 1.133, y, 0.185, 0.151, 2.898, 0.193, stone)
                box(x + a * 0.35, y, 0.265, 0.129, 2.89, 0.212, limestone)
    box(0, h + 0.494, -0.648, 2.451, 1.333, 1.839, rust)
    high_light(0, h + 0.533, 1.237, 0.978, cream)
    for a in sides:
        rod((a * 1.76, h - 0.071, 0.281), (0, h + 1.944, 0.281), 0.148, limestone)
        box(a * 1.384, h + 0.346, 0.178, 0.244, 0.783, 0.368, stone)
    oval(0, h + 1.764, 0.127, 0.263, 0.396, 0.247, stone)


def fry(w, t):
    h = 11.347
    restore(w, t, h, "965540")
    e = shop(w, h, "995840", "b8a489", 3.314, 3.707, 0.316, stone)
    panes(e, 0.382, 1.324, 3.314, white)
    doorway(0.382, 1.324, lead, "coffee")
    # The sign projects across the pavement, legible from either side.
    blade(-0.893, 5.517, 0.664, 2.955, "ffdb31", "FRITUUR", "19285a", True)
    box(0, 3.452, 0.658, w - 0.665, 0.212, 0.348, lead)
    box(0, 2.357, 0.541, w - 0.638, 0.086, 0.102, white)
    plane(-1.876, 1.152, 0.282, 3.013, 2.188, "984239")
    for x in (-1.806, 1.375):
        box(x, 1.671, 0.511, 0.073, 3.328, 0.066, silver)
    plane(2.181, 1.23, 0.531, 2.092, 1.695, "e3d8c8")
    disc(2.091, 1.276, 0.545, 0.668, "db5135")
    text("FRIET", 2.087, 1.326, 0.556, 0.951, 0.231, cream)
    for j in range(5):
        box(1.869 + j * 0.128, 1.731, 0.561, 0.08, 0.521, 0.049, gold, 0.4 - j * 0.19)
    for x in (-w / 2 + 0.198, w / 2 - 0.188):
        pier(x, 0.354, 3.648, stone, True)
        motif(x, 3.275, 0.613, 0.68)
    for y in (5.597, 9.059):
        for x in (-2.338, 0, 2.338):
            high_light(x, y, 1.327, 2.161, white)
            box(x, y - 1.144, 0.263, 1.714, 0.157, 0.429, limestone)
            motif(x, y + 1.372, 0.367, 0.536)
        for a in sides:
            for j in range(5):
                box(a * 1.169, y - 1.008 + j * 0.531, 0.152, 0.317, 0.231, 0.106, limestone)
    balusters(0, 7.738, 1.844, 0.388)
    line_of_tables(7)


def arches(w, t, n):
    for y in (4.062, 5.76, 7.427, 9.051):
        course(w, y, limestone, 0.135)
    for x in row(w - 0.318, n):
        for y, h in ((5.276, 1.952), (8.914, 1.356)):
            round_top(x, y, 1.491, h, cream)
            if h > 1.8:
                rounded(x, 4.251, 2.229)
        for a in sides:
            motif(x + a * 1.156, 7.13, 0.205, 0.48)
    for x in row(w - 0.343, int(w / 0.589)):
        box(x, t - 0.46, 0.22, 0.115, 0.427, 0.291, cream)


def grill(w, t):
    h = 10.981
    restore(w, t, h, clay)
    e = shop(w, h, clay, "241e1f", 2.854, 3.791, 0.22, iron)
    panes(e, 1.689, 1.32, 2.854, ink)
    doorway(1.689, 1.32, ink, "coffee")
    text("GRILL & SERVICE", 0, 3.428, 0.555, 4.504, 0.409, "fb553e")
    text("Pizza   -   Kebab   -   Grill   -   Fish", 0, 3.047, 0.557, 3.965, 0.137, cream)
    for a in sides:
        disc(a * 2.801, 3.342, 0.557, 0.356, "aa3527")
        disc(a * 2.801, 3.342, 0.565, 0.302, ink)
        text("Grill" if a < 0 else "Pizza", a * 2.801, 3.326, 0.574, 0.495, 0.16, cream)
    blade(-0.401, 5.513, 0.664, 3.058, ink, "SERVICE", "fa5a40", True)
    plane(-0.441, 0.774, 0.532, 2.114, 1.52, ink)
    for j in range(22):
        x = -1.342 + j * 0.085
        height = 0.393 + 0.5 * cos(j * 2.4) ** 2
        box(x, 0.502, 0.558, 0.073, height, 0.031, ["fd8b2a", "ee5427", "c12028"][j % 3], 0.21 * sin(j))
    for x in (-2.862, 0.631, 2.722):
        plane(x, 1.327, 0.537, 0.613, 2.559, iron)
        for j in range(4):
            oval(x, 0.55 + j * 0.531, 0.561, 0.274, 0.136, 0.043, [gold, "7e923c", "ea9943", sand][j], 8)
    box(-1.374, 1.044, 0.276, 2.277, 0.392, 0.247, oak)
    line_of_tables(8)
    arches(w, h, 2)


def blind(w, t):
    h = 11.721
    restore(w, t, h, "a45436")
    edge = shop(w, h, "ab5b40", stone, 3.14, 3.828, 0.266, stone)
    panes(edge, -1.347, 1.144, 3.14, iron)
    doorway(-1.347, 1.144, iron, "store")
    box(-0.712, 1.49, 0.316, 0.171, 3.33, 0.589, stone)
    box(0.741, 2.293, 0.549, 2.929, 1.741, 0.121, "bab4a9")
    for j in range(17):
        plane(0.741, 1.473 + j * 0.101, 0.623, 2.906, 0.013, lead)
    plane(0.751, 0.865, 0.422, 2.762, 1.176, "363336")
    box(0.736, 0.099, 0.439, 2.92, 0.687, 0.314, stone)
    course(w, 3.917, stone, 0.236)
    for y in (5.655, 9.174):
        high_light(0, y, 1.898, 2.351, white)
        rounded(0, y - 1.224, 2.374)
        for j in range(4):
            course(w, y - 1.124 + j * 0.736, limestone, 0.088)


def bands(w, x, b, h, frame):
    for y in (5.124, 7.898, 10.655):
        sash(x, y, b, 1.688, 3, 0, frame)
        box(x, y - 0.898, 0.269, b + 0.274, 0.104, 0.243, stone)
        box(x, y + 0.928, 0.213, b + 0.293, 0.114, 0.221, limestone)
    box(x, h - 0.087, 0.217, w, 0.236, 0.396, stone)


def sofa(x, y, c):
    for a in sides:
        for d in (0.176, 0.374):
            box(x + a * 0.946, y + 0.122, d, 0.087, 0.266, 0.093, oak)
        box(x + a * 1.052, y + 0.515, 0.295, 0.193, 0.48, 0.344, c)
        box(x + a * 0.48, y + 0.672, 0.172, 0.933, 0.553, 0.156, c)
        box(x + a * 0.48, y + 0.402, 0.336, 0.937, 0.22, 0.266, c)
    box(x, y + 0.262, 0.29, 2.238, 0.146, 0.374, c)
    box(x + 0.637, y + 0.706, 0.318, 0.339, 0.342, 0.167, "b8906c", 0.186)
    box(x - 0.684, y + 0.729, 0.307, 0.439, 0.406, 0.139, "77765e", -0.199)


def loncin(w, t):
    h = 12.284
    restore(w, t, h, "856352")
    shop(w, h, "896356", iron, 2.993, 3.951, 0.152, iron)
    display(-4.547, 3.934, 2.993, iron, True)
    door(-1.112, 2.816, 2.993, iron)
    doorway(-1.112, 2.816, iron, "store")
    display(1.48, 2.266, 2.993, iron, True)
    door(3.256, 1.107, 2.993, ink)
    doorway(3.256, 1.107, ink, "store")
    for x in (-2.532, 0.319, 2.672, 3.841):
        box(x, 1.364, 0.277, 0.15, 3.359, 0.549, iron)
    box(5.243, 1.398, 0.319, 2.707, 3.252, 0.391, lead)
    for i in range(7):
        box(5.246, 0.258 + i * 0.411, 0.509, 2.684, 0.391, 0.047, "55565a")
    box(5.261, 1.345, 0.55, 0.233, 0.061, 0.071, ink)
    text("LONCIN", -4.449, 3.483, 0.561, 3.773, 0.481, white)
    for i, c in enumerate(["d8bd79", "8696b2", "b24437", "6f876b"]):
        x = -2.004 + i * 0.665
        disc(x, 3.478, 0.549, 0.27, c, 18)
        arc(x, 3.448, 0.552, 0.115, 0.129, 0.018, cream)
        plane(x, 3.408, 0.553, 0.281, 0.026, cream)
    sofa(-4.516, 0.208, "e7d6b7")
    for x in (1.004, 1.991):
        box(x, 0.682, 0.197, 0.604, 0.387, 0.096, sand)
        box(x, 0.479, 0.278, 0.647, 0.115, 0.387, oak)
        for a in sides:
            box(x + a * 0.231, 0.327, 0.377, 0.041, 0.219, 0.051, iron)
    for x in (-5.987, -3.213):
        rod((x, 1.771, 0.268), (x, 2.78, 0.268), 0.016, iron, 6)
        turned(x, 1.726, 0.269, [(0, 0.171), (0.187, 0.092)], cream, 10)
    for x in row(w - 0.15, 3):
        bands(w / 3, x, 3.112, h, iron if not x else limestone)
    box(-2.218, 7.917, 0.17, 0.116, 8.118, 0.16, silver)
    flowers(-w / 2 + 0.226, 3.157)


def repair(w, t):
    h = 12.549
    restore(w, t, h, brick)
    edge = shop(w, h, brick, white, 2.841, 3.189, 0.294, white)
    panes(edge, 1.167, 1.273, 2.841, ink)
    doorway(1.167, 1.273, iron, "store")
    phones(-0.752, 0.497, 2.349)
    plane(-0.651, 0.348, 0.532, 2.394, 0.31, "e1ac53")
    for j in range(9):
        box(-1.718 + j * 0.26, 0.362, 0.547, 0.129, 0.206, 0.029, [white, ink, lead][j % 3], 0.226)
    for a in sides:
        for j, c in enumerate((iron, blue, red, lead, blue)):
            plane(a * (w / 2 - 0.155), 0.367 + j * 0.538, 0.573, 0.204, 0.137, c)
    plane(0.017, 3.483, 0.542, 3.061, 0.631, "e5b05a")
    text("Herstellingen Smartphones, Tablet & Laptop", 0, 3.005, 0.551, 3.556, 0.154, ink)
    for j in (-1, 0, 1):
        x = j * 0.467
        box(x, 3.483, 0.568, 0.338, 0.527, 0.034, ink)
        plane(x, 3.49, 0.589, 0.289, 0.416, ["85acbb", "5d579b", "566780"][j])
    disc(-1.056, 3.491, 0.568, 0.213, cream)
    arc(-1.061, 3.468, 0.58, 0.181, 0.198, 0.022, iron)
    bands(w, 0, w - 1.189, h, ink)
    plane(0, 10.848, 0.14, w - 0.036, 2.611, slate)


def tutor(w, t):
    h = 12.688
    restore(w, t, h, "31333c")
    edge = shop(w, h, "353741", "2b3c54", 2.917, 3.631, 0.343, "a7c7df")
    panes(edge, 0.707, 1.522, 2.917, silver)
    doorway(0.707, 1.522, silver, "store")
    text("SLAAGSLEUTELS", 0.396, 3.231, 0.547, 3.271, 0.245, "8dcaf3")
    for j in range(3):
        for a in sides:
            box(-1.67 + a * 0.132, 3.087 + j * 0.125, 0.546, 0.309, 0.031, 0.023, "8dcaf3", a * 0.564)
    plane(-1.173, 1.142, 0.498, 1.886, 0.711, "a7c7df")
    text("SLAAGSLEUTELS", -1.174, 1.156, 0.537, 1.533, 0.139, iron)
    bands(w, 0, w - 1.343, h, white)
    box(0.111, h + 0.56, -1.167, 3.479, 1.355, 2.062, ink)
    sash(0.131, h + 0.501, 2.436, 0.883, 2, 0, silver, 0.029)


if __name__ == "__main__":
    houses = (
        shutter,
        office,
        pizza,
        lambda w, t: pizza(w, t, True),
        lambda w, t: coffee_bar(w, t, 4),
        lambda w, t: coffee_bar(w, t, 5),
        lambda w, t: coffee_bar(w, t, 6),
        fry,
        grill,
        blind,
        loncin,
        repair,
        tutor,
    )
    for build, (_, _, a, b, u, d, grade, top) in zip(houses, plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("DiestGate")
