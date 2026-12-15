"""August–September 2024. The returns at Vital Decosterstraat and the
alley use the six upper walls in diestsestraat.py. Origins in metres.
"""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, turned, vertices
from diest_east import brow
from diest_fashion import bone, cream, display, door, extend_roof, stone
from diest_junction import canvas, fabric, palm, shell
from diest_west import (
    blade,
    case,
    disc,
    elevation,
    export,
    finish,
    gold,
    ink,
    iron,
    lead,
    plane,
    row,
    sand,
    sash,
    silver,
    text,
    watch,
)

plan = json.loads((here.parents[2] / "shared/diestTerrace.json").read_text())
sides = (-1, 1)
oak, wood, red, orange, white = "4a2d21", "965631", "c62724", "ec7227", "fdf9f1"


def herb(x, y, z):
    turned(x, y, z, [(0, 0.054), (0.109, 0.074), (0.124, 0.075)], "926344", 7)
    for n in range(6):
        a = n * 2.39
        p = (x + 0.074 * cos(a), y + 0.188 + n % 3 * 0.033, z + 0.074 * sin(a))
        rod((x, y + 0.116, z), p, 0.014, "4a6423", 4)
        oval(*p, 0.036, 0.047, 0.03, "7c9f39", 5)


def chair(x, y, z, a=0):
    start = len(vertices)
    for s in sides:
        for t in sides:
            rod((s * 0.213, -0.082, t * 0.219), (s * 0.166, 0.434, t * 0.166), 0.018, ink, 5)
        rod((s * 0.166, 0.43, -0.166), (s * 0.196, 0.877, -0.24), 0.023, iron, 6)
    for i in range(4):
        box(0, 0.446, i * 0.098 - 0.147, 0.39, 0.039, 0.079, iron)
        box(0, 0.659 + i * 0.065, -0.208 - i * 0.011, 0.389, 0.044, 0.023, ink)
    move(start, x, y, z, a)


def table(x, d, y, side=False):
    turned(x, y, d, [(-0.092, 0.218), (0.056, 0.196), (0.091, 0.046), (0.687, 0.047), (0.714, 0.236)], ink, 8)
    box(x, y + 0.736, d, 0.666, 0.061, 0.648, iron)
    box(x, y + 0.767, d, 0.651, 0.019, 0.636, white)
    herb(x, y + 0.781, d - 0.133)
    if side:
        chair(x, y, d + 0.597, pi - 0.092)
    else:
        for s in sides:
            chair(x + s * 0.575, y, d, -s * pi / 2 + 0.102)


def star(x, y, z, r):
    pts = []
    for j in range(10):
        a = pi * 0.5 + j * pi / 5
        v = r * (0.43 if j % 2 else 1)
        pts.append((x + v * cos(a), y + v * sin(a), z))
    add(pts, [list(range(10))], red)


def stella(x, w, y):
    text("STELLA ARTOIS", x, y, 0.558, w, 0.282, ink)
    star(x, y + 0.216, 0.562, 0.114)


def canopy(x, w, d, y):
    canvas(x, w, d, y, ink)
    text("Marengo", x, y - 0.087, d + 0.019, 1.365, 0.143, white)
    for s in sides:
        text("Duvel", x + s * (w / 2 - 0.617), y - 0.087, d + 0.019, 0.746, 0.149, red)


def cafe(w, H):
    box(0, 1.559, -0.038, w, 3.994, 0.19, oak)
    for s, xx, width in [("Café", -1.971, 1.813), ("Marengo", 1.686, 2.427)]:
        display(xx, width, 2.985, oak)
        box(xx, 0.255, 0.352, width, 0.57, 0.327, oak)
        for u in row(width, 3):
            box(xx + u, 0.256, 0.518, width / 3 - 0.054, 0.403, 0.052, "63442d")
            box(xx + u, 2.677, 0.507, 0.035, 0.525, 0.067, wood)
        box(xx, 2.417, 0.512, width, 0.072, 0.077, oak)
        text(s, xx, 1.771, 0.519, width * 0.793, 0.277, "efbb65")
        for t in sides:
            plane(xx, 1.771 + t * 0.209, 0.522, width * 0.759, 0.016, gold)
        with finish("Counter"):
            for j in range(10):
                u = xx + (j - 4.5) * 0.136
                turned(
                    u,
                    0.581,
                    0.327,
                    [(0, 0.046), (0.176, 0.046), (0.22, 0.024), (0.315, 0.021)],
                    "6b6135" if j % 2 else "8a4524",
                    6,
                )
                plane(u, 0.716, 0.38, 0.081, 0.082, cream)
    door(-0.291, 1.403, 2.985, oak)
    for x in (-2.96, -1.03, 0.447, 2.952):
        box(x, 1.417, 0.307, 0.146, 3.194, 0.47, oak)
    box(0, 3.289, 0.284, w, 0.631, 0.533, white)
    stella(0, 4.291, 3.218)
    box(-0.822, 3.962, 0.228, 4.254, 0.712, 0.231, "b1ae9b")
    text("M A R E N G O", -0.822, 3.925, 0.353, 3.692, 0.339, ink)
    canopy(0, w - 0.048, 3.129, 2.573)
    for u in plan["tables"]:
        for d in plan["aisles"]:
            table(u, d, -0.035 * (d - 1))
    for s in sides:
        x = s * 2.854
        for d in (0.628, 1.92, 2.578):
            box(x, 0.65, d, 0.048, 1.51, 0.059, iron)
        for y in (0.16, 1.391):
            box(x, y, 1.603, 0.053, 0.055, 2.032, iron)
        with finish("Glas"):
            box(x, 0.766, 1.603, 0.016, 1.216, 1.93, "adc3cd")


def side(w, H):
    box(0, 1.389, 0.127, w, 4.346, 0.082, "d8cfb3")
    for x in (-3.287, 3.411):
        sash(x, 1.756, 1.616, 1.361, 2, 0, oak, 0.293)
        canopy(x, 6.54, 2.372, 2.358)
        stella(x * 1.365, 3.361, 3.003)
    box(0, 3.092, 0.293, w, 0.655, 0.514, white)
    text("M A R E N G O", 0, 3.082, 0.558, 3.513, 0.279, ink)
    for s in sides:
        x = s * 6.283
        rod((x, 3.311, 0.308), (x, 3.311, 1.11), 0.034, iron)
        start = len(vertices)
        rod((0, 0, -0.076), (0, 0, 0.076), 0.406, red, 24)
        for a in sides:
            rod((0, 0, a * 0.074), (0, 0, a * 0.079), 0.344, cream, 24)
        move(start, x, 3.306, 1.119, pi / 2)
        for a in sides:
            text("STELLA", x + a * 0.086, 3.306, 1.119, 0.559, 0.121, red, a * pi / 2)
    for u in plan["side"]:
        y = u * 0.027
        for j in range(7):
            box(u, y + 0.527 + j * 0.089, 0.339, 1.255, 0.079, 0.084, wood)
        box(u, y + 0.446, 0.552, 1.257, 0.082, 0.48, wood)
        for v in sides:
            box(u + v * 0.48, y + 0.13, 0.502, 0.065, 0.593, 0.426, iron)
        table(u, 1.291, y, True)


def versato(w, H):
    box(0, 1.54, -0.061, w, 4.067, 0.248, white)
    door(0, 1.671, 2.794, silver)
    box(0, 3.206, 0.303, w, 0.916, 0.492, ink)
    text("V E R S A T O", -0.228, 3.287, 0.561, 3.641, 0.377, "d0cfbf")
    text("Fashion", 1.44, 2.975, 0.566, 1.387, 0.223, orange)
    for s in sides:
        x = s * 1.566
        case(x, 1.322, False, white, 2.776)
        plane(x, 1.433, 0.083, 1.269, 2.596, "aeb7a7")
        for u in (-2.332, -0.862):
            box(s * u, 1.299, 0.305, 0.14, 3.012, 0.415, white)
        with finish("Counter"):
            for y in (0.587, 1.201, 1.815):
                box(x, y, 0.294, 1.22, 0.041, 0.354, cream)
                for k, v in enumerate(row(1.121, 3)):
                    u = x + v
                    c = bone if (k == 1) != (y == 1.201) else "3b4945"
                    loft(
                        [
                            (u, y + a, 0.273, r, r * 0.49)
                            for a, r in [(0, 0.106), (0.073, 0.139), (0.261, 0.163), (0.329, 0.078), (0.429, 0.062)]
                        ],
                        c,
                        9,
                    )
                    for t in sides:
                        rod((u + t * 0.091, y + 0.321, 0.338), (u, y + 0.141, 0.368), 0.009, gold, 5)
                    disc(u, y + 0.122, 0.37, 0.025, gold, 9)
            for u in row(1.202, 3):
                turned(x + u, 2.592, 0.408, [(0, 0.077), (0.063, 0.092)], white, 8)
        box(x, 0.227, 0.268, 1.274, 0.571, 0.493, white)


def kebab(w, H, alley):
    head = 2.728 if alley else 2.894
    box(0, 1.293, 0.153 if alley else 0.022, w, 3.951, 0.079, white)
    box(0, head + 0.382, 0.319, w, 0.764, 0.483, ink)
    text("KEBAB LEUVEN", 1.382 if alley else 0, head + 0.379, 0.573, 5.483 if alley else 2.485, 0.335, orange)
    if alley:
        for x in (-0.04, 2.46):
            case(x, 1.448, False, ink, head)
            plane(x, 1.4, 0.221, 1.366, 2.546, "403539")
            box(x, 1.944, 0.515, 1.471, 0.064, 0.043, ink)
        for x in (-1.6, 1.38):
            y = -0.034 * x
            # Fold the benches in along the wall. The narrow public
            # alley must remain passable from the street to the rear.
            for j in range(4):
                box(x, y + 0.747, 0.569 + j * 0.133, 1.769, 0.069, 0.126, "ac7b4a")
            box(x, y + 0.424, 0.935, 1.767, 0.069, 0.235, wood)
            for s in sides:
                for t in sides:
                    rod(
                        (x + s * 0.604, y - 0.129, 0.762 + t * 0.237),
                        (x + s * 0.604, y + 0.71, 0.762 - t * 0.186),
                        0.046,
                        ink,
                        5,
                    )
        blade(3.964, 3.126, 0.529, 1.27, ink, "KEBAB", orange, True)
    else:
        case(-0.602, 1.26, False, ink, head)
        plane(-0.602, 1.394, 0.219, 1.177, 2.604, "412f26")
        case(0.649, 1.164, True, ink, head, True)


def empty(w, H):
    # The closed unit spans three bays. The right service door remains.
    h = 12.254
    shell(w, h, "924831", 3.764, True, 2.978, "777779")
    extend_roof(w, h, H - 0.339, 5.156, "844434")
    for x in (-4.051, 0, 4.051):
        n = 2 if not x else 3
        for y in (5.16, 7.99, 10.81):
            for u in row(3.616, n):
                sash(x + u, y, 0.821 if x else 1.078, 1.654, 1, 0, white)
            if not x:
                box(0, y, 0.178, 0.44, 0.44, 0.093, stone, pi / 4)
                box(0, y, 0.236, 0.195, 0.195, 0.039, sand, pi / 4)
    for y in [4.131, 6.712, 9.521]:
        box(0, y, 0.178, w, 0.125, 0.139, stone)
    for i, x in enumerate(row(w, 15)):
        box(x, 1.232, 0.354, w / 15 - 0.014, 3.456, 0.293, "24242b" if i % 4 else "292931")
    box(5.549, 1.211, 0.506, 1.041, 2.604, 0.044, ink)
    box(5.96, 1.079, 0.544, 0.041, 0.294, 0.046, silver)
    plane(-0.025, 1.655, 0.516, 2.672, 0.897, "3e515d")
    text("TE HUUR", -0.025, 1.804, 0.531, 1.755, 0.318, "c5c6bf")
    text("COMMERCIELE RUIMTE", -0.025, 1.399, 0.531, 2.218, 0.148, "b0bec3")
    for i in range(13):
        box(-3.625 + i * 0.498, 3.384, 0.526, 0.221, 0.208 + i % 3 * 0.062, 0.015, "747475", 0.23 * (i % 4 - 2))
    for k in range(3):
        for j in range(6):
            box(
                -4.83 + k * 0.462 + j * 0.077,
                0.877 + sin(j) * 0.123,
                0.514,
                0.021,
                0.229,
                0.013,
                "89878c",
                0.374 + (j % 3) * 0.417,
            )


def glasshouse(w, H):
    h = 10.187
    extend_roof(w, h, H - 0.367, 5.849, stone)
    box(0, 8.472, 0.083, w, 3.447, 0.214, white)
    for x in row(w - 0.409, 3):
        sash(x, 8.476, 0.974, 1.203, 1, 0, lead)
    box(0, 6.784, 0.316, w, 0.106, 0.529, silver)
    box(0, 3.069, -0.041, w, 7.248, 0.215, iron)
    for x in row(w - 0.066, 3):
        ww = (w - 0.066) / 3
        if not x:
            case(0, ww, True, silver, 3.028)
            box(0, 1.542, 0.149, 0.048, 3.028, 0.048, silver)
            box(0, 0.026, 0.594, 1.779, 0.069, 0.638, iron)
        else:
            case(x, ww, False, silver, 3.028)
            plane(x, 1.464, 0.109, ww, 2.931, "262836")
            text("Jacobs", x, 2.633, 0.528, 1.133, 0.376, white)
        for j in range(2):
            plane(x, 3.961 + 1.846 * j, 0.282, ww, 1.872, "53636b" if j else "384451")
        with finish("Glas"):
            plane(x, 4.884, 0.502, ww, 3.768, "a4b9ca")
        for u in sides:
            box(x + u * (ww - 0.063) / 2, 3.197, 0.398, 0.059, 7.031, 0.289, silver)
    for y in (3.056, 4.892, 6.687):
        box(0, y, 0.417, w, 0.083, 0.281, silver)
    for y in (1.884, 5.594):
        box(0, y, 0.493, w, 0.027, 0.059, lead)


def sale(w, H):
    shell(w, H, "60392f", 4.211, True, 3.313, stone)
    for y in (5.995, 9.543, 13.089):
        for j in range(14):
            box((j - 6.5) * 0.381, y - 1.355, 0.195, 0.364, 0.783, 0.116, "c9b9a2")
        for x in (-1.274, 1.274):
            sash(x, y + 0.153, 2.075, 2.075, 2, 0, white)
            for dy in (-0.43, -0.255):
                box(x, y + dy, 0.419, 2.351, 0.036, 0.047, lead)
            for v in sides:
                box(x + v * 1.12, y - 0.639, 0.401, 0.038, 0.872, 0.069, iron)
        box(0, y + 1.391, 0.162, w, 0.057, 0.083, lead)
    case(-2.123, 0.847, True, ink, 3.314)
    for x in (-2.634, -1.621, 2.592):
        box(x, 1.556, 0.319, 0.214, 3.724, 0.476, stone)
    for j in range(2):
        box(0.477, 0.06 + j * 0.126, 0.421, 3.993, 0.142, 0.91 - 0.469 * j, lead)
    for x in (-0.962, 1.916):
        case(x, 1.082, False, silver, 3.311)
        for y in (0.63, 1.381, 2.116):
            box(x, y, 0.228, 0.909, 0.043, 0.194, sand)
        plane(x, 1.612, 0.524, 0.814, 1.184, white)
        for i, s in enumerate(("STOCK", "VERKOOP", "ALLES UIT")):
            text(s, x, 1.974 - i * 0.335, 0.542, 0.733, 0.191 if i != 1 else 0.131, ink)
    case(0.477, 1.788, True, silver, 3.313)
    for s in sides:
        x = 0.477 + s * 0.105
        box(x, 1.351, 0.277, 0.033, 1.621, 0.042, silver)
    herb(1.969, 0.689, 0.336)


def low(w, H):
    # Upper shop entrance on the right, with progressively shorter treads
    # behind a black steel rail at the edge of the shallow shop shell.
    shell(w, H, "a9a7a4", 6.492, False, 6.168, silver)
    for j in range(21):
        box(0, 6.534 + 0.112 * j, 0.156, w, 0.048, 0.067, "888a89")
    for u in row(w - 0.391, 7):
        sash(u, 9.439, 0.864, 0.932, 1, 0, iron)
    x = -1.751
    with finish("Glas"):
        plane(x, 4.452, 0.502, 4.537, 3.407, "94afc4")
    plane(x, 4.644, 0.213, 4.498, 2.932, "465361")
    for u in (-3.945, -2.962, -0.542, 0.462):
        box(u, 3.087, 0.453, 0.078, 6.177, 0.168, iron)
    for y in (2.749, 3.755, 4.923):
        box(x, y, 0.469, 4.503, 0.049, 0.156, lead)
    # Recessed double doors with clear sidelights either side.
    door(x, 2.284, 2.754, iron)
    for s in sides:
        u = x + s * 1.713
        case(u, 1.072, False, lead, 2.746)
        for j in range(4):
            box(u, 0.383 + 0.523 * j, 0.277, 0.937, 0.054, 0.352, sand)
            for k in range(4):
                colour = [orange, "36789a", "cb4247", "a6bc43", "e7c741"][(k * 7 + j) % 5]
                box(u + (k - 1.5) * 0.223, 0.555 + 0.523 * j, 0.259, 0.203, 0.3, 0.334, colour)
                plane(u + (k - 1.5) * 0.223, 0.587 + 0.523 * j, 0.431, 0.118, 0.053, white)
        for j in range(6):
            box(u, 0.265 + j * 0.082, 0.536, 0.761, 0.072, 0.077, orange)
    box(x, 0.043, 0.655, 2.203, 0.082, 0.792, ink)
    box(x, 3.232, 0.565, 3.822, 0.932, 0.067, iron)
    text("So", x - 1.026, 3.241, 0.619, 1.239, 0.682, white)
    text("Low", x + 0.647, 3.241, 0.619, 1.897, 0.682, "299fce")
    blade(0.427, 3.745, 0.671, 1.081, orange, "SoLow", white)
    for u in (-4.113, 0.654, 4.119):
        box(u, 2.921, 0.302, 0.211, 6.615, 0.553, silver)
    x = 2.406
    box(x, 3.05, 0.134, 3.16, 6.351, 0.097, cream)
    plane(x, 3.882, 0.188, 2.475, 3.997, "635246")
    for j in range(18):
        w = 2.66 - j * 0.066
        d = 0.552 - 0.019 * j
        box(x, 0.121 + j * 0.184, d, w, 0.19, 0.076, "946943")
        box(x, 0.187 + j * 0.184, d + 0.038, w + 0.036, 0.049, 0.117, sand)
    for s in sides:
        rod((x + s * 1.369, 0.895, 0.633), (x + s * 0.801, 4.019, 0.329), 0.045, iron)
        for j in range(6):
            box(x + s * (1.369 - j * 0.103), 0.522 + j * 0.568, 0.612 - j * 0.052, 0.042, 0.847, 0.051, lead)
    box(x, 5.131, 0.326, 3.15, 1.303, 0.249, "9acc3c")
    text("C A S A", x, 5.161, 0.469, 2.372, 0.557, white)


def floral(w, H):
    shell(w, H, "944a35", 3.912, True, 2.919, iron)
    for y, h in ((5.522, 2.05), (8.344, 1.86)):
        for x in (-1.015, 1.015):
            sash(x, y, 1.189, h, 2, 1, cream)
            brow(x, y + h / 2, 1.406, 0.268)
            box(x, y + h / 2 + 0.24, 0.244, 0.243, 0.312, 0.191, stone)
            for s in sides:
                box(x + s * 0.69, y, 0.177, 0.103, h + 0.196, 0.165, cream)
    for s in sides:
        x = s * 1.39
        case(x, 1.091, False, ink, 2.924)
        plane(x, 1.5, 0.201, 1.04, 2.929, "333739")
        box(s * 2.087, 1.303, 0.295, 0.286, 3.431, 0.539, ink)
        for y in (0.284, 2.68, 2.86):
            box(s * 2.087, y, 0.287, 0.345, 0.115, 0.611, iron)
        for j in range(4):
            a = x + 0.18 * cos(j * 2.87)
            b = 0.652 + 0.467 * j
            for k in range(6):
                theta = k * pi / 3
                box(a + 0.114 * cos(theta), b + 0.114 * sin(theta), 0.524, 0.147, 0.061, 0.014, white, theta)
            disc(a, b, 0.537, 0.064, cream)
    case(0, 1.675, True, ink, 2.922)
    for s in sides:
        box(s * 0.077, 1.417, 0.276, 0.045, 1.59, 0.044, silver)
    for j in range(4):
        box(-2.083, 1.432 - j * 0.166, 0.579, 0.242, 0.112, 0.057, gold)
    plane(-0.395, 1.583, 0.288, 0.525, 0.789, "fbbc26")
    disc(-0.369, 1.73, 0.3, 0.165, "2560aa")
    for j in range(4):
        plane(-0.395, 1.493 - 0.061 * j, 0.302, 0.303 + j * 0.024, 0.022, iron)


def pavement(i, x, d, h):
    if i == 1:
        # The existing tile supplies the tree in the last gap by the bench.
        return
    if i == 5:
        # Wooden tree guard and bench beside the shuttered shop.
        for s in sides:
            for t in sides:
                box(x + s * 0.449, 0.593, d + t * 0.449, 0.087, 1.591, 0.087, wood)
                box(x, 0.619 + 0.477 * t, d + s * 0.449, 0.946, 0.103, 0.057, "ad815d")
                box(x + s * 0.445, 0.619 + 0.477 * t, d, 0.057, 0.103, 0.946, "ad815d")
        for j in range(5):
            box(2.653, 0.435, 1.804 + j * 0.107, 1.837, 0.052, 0.086, wood)
            box(2.653, 0.557 + j * 0.084, 1.814 - 0.015 * j, 1.835, 0.068, 0.043, wood)
        for u in (-0.717, 0.717):
            box(2.653 + u, 0.142, 2.024, 0.066, 0.552, 0.488, iron)
        return
    if i == 10:
        if h < 1:
            chair(x, -0.018, d, pi + 0.135 * (1 if x > 0 else -1))
            return
        y = -0.037
        turned(x, y, d, [(-0.095, 0.211), (0.061, 0.208), (0.141, 0.049)], ink, 9)
        rod((x, y, d), (x, h, d), 0.023, iron)
        points = []
        for j in range(13):
            t = j / 12
            points.extend(
                [
                    (x, y + 0.507 + t * (h - 0.52), d),
                    (x + 0.46 - 0.184 * t**8, y + 0.41 + t * (h - 0.49), d + 0.051 * sin(8 * t)),
                ]
            )
        fabric(points, [(j, j + 1, j + 3, j + 2) for j in range(0, 24, 2)], "ffc20d")
        for j, c in enumerate("PANOS"):
            text(c, x + 0.221, h - 0.44 - j * 0.341, d + 0.069, 0.243, 0.281, ink)
        return
    if (i == 0 and x != 0.862) or (i == 2 and h < 1):
        start = len(vertices)
        palm(0)
        move(start, x, -0.072 if i == 0 else 0, d - 3.55)
        return
    colour = {0: ink, 2: cream, 8: "db3325"}[i]
    box(x, 0.02, d, 0.594, 0.156, 0.391, iron)
    box(x, h / 2, d, 0.562, h, 0.076, wood if not i else iron)
    plane(x, h / 2, d + 0.045, 0.521, h - 0.141, colour)
    if i == 2:
        watch(x, 0.721, d + 0.099, 0.191, oak)
        text("VERSATO", x, 0.348, d + 0.078, 0.475, 0.088, ink)
    elif i == 8:
        text("-50%", x, 0.671, d + 0.059, 0.467, 0.244, white)
    else:
        text("MENU", x, 0.969, d + 0.058, 0.412, 0.12, cream)
        for j in range(8):
            plane(x, 0.821 - j * 0.078, d + 0.068, 0.363 - 0.047 * (j % 3), 0.015, bone)


if __name__ == "__main__":
    for i, (_, _, a, b, u, d, grade, top) in enumerate([*plan["fronts"], plan["bakery"]]):
        with elevation(plan, (a, b), (u, d), grade) as w:
            if i in (3, 4):
                kebab(w, top - grade, i == 4)
            elif i != 10:
                {0: cafe, 1: side, 2: versato, 5: empty, 6: glasshouse, 7: sale, 8: low, 9: floral}[i](
                    w, top - grade
                )
            for idx, x, z, _, h in plan["stands"]:
                if i == idx:
                    pavement(i, x, z, h)
    export("DiestTerrace")
