"""Brusselsestraat at Hertogensite, measured wall ends in brusselsHertogen.json.
Local X follows each wall, Y is up, positive Z faces the pavement.
"""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, turned
from brussels_berlin import cream, green, grey, upper, white, wood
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
    silver,
    text,
)

plan = json.loads((here.parents[2] / "shared/brusselsHertogen.json").read_text())
yellow = "ffbd24"
chilli = "ba362d"
mint = "45d16d"
oak = "b17b42"
pine = "235849"
teal = "346687"
slate = "404851"
sides = (-1, 1)


def shade(x, w, col, word="", edge=1.42, base=2.53):
    for s in sides:
        a = x + s * (w / 2 - 0.078)
        rod((a, base + 0.14, edge), (a, base + 0.73, 0.19), 0.04, lead)
        rod((a, base + 0.14, edge), (a, base + 0.088, 0.19), 0.023, silver)
    add(
        [
            (x + s * w / 2, base + h + rise, d)
            for rise in (0, 0.036)
            for s, h, d in [(-1, 0.11, edge), (1, 0.11, edge), (1, 0.77, 0.15), (-1, 0.77, 0.15)]
        ],
        [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)],
        col,
    )
    box(x, base, edge, w, 0.225, 0.067, col)
    box(x, base - 0.11, edge, w, 0.025, 0.076, cream)
    if word:
        text(word, x, base, edge + 0.042, min(w * 0.79, len(word) * 0.129), 0.143, cream)


def entry(i, w, col, trim, door_x):
    _, l, r, depth, h = next(a for a in plan["passages"] if a[0] == i)
    x = (l + r) / 2
    for a, b in [(-w / 2, l), (r, w / 2)]:
        box((a + b) / 2, h / 2 - 0.064, 0.012, b - a, h + 0.211, 0.071, col)
    box(0, (h + 3.68) / 2, 0.022, w, 3.69 - h, 0.132, col)
    box(x, -0.098, -depth / 2, r - l, 0.228, depth + 0.46, slate if i != 1 else ink)
    box(x, h + 0.056, -depth / 2, r - l, 0.14, depth + 0.264, cream)
    for s in sides:
        u = x + s * ((r - l) / 2 + 0.049)
        box(u, h / 2, -depth / 2, 0.095, h + 0.18, depth + 0.35, col)
        for t in row(h, 9):
            box(u - s * 0.05, h / 2 + t, -depth / 2, 0.01, 0.013, depth, lead)
    for u in row(r - l, max(1, round((r - l) / 1.61))):
        box(x + u, h - 0.035, -depth / 2, 0.307, 0.044, 0.249, trim)
        with finish("Counter"):
            box(x + u, h - 0.065, -depth / 2, 0.254, 0.023, 0.174, "fff0bf")
    # A shallow view into each business, behind the actual door.
    box(
        x,
        h / 2,
        -depth - 0.559,
        r - l,
        h + 0.146,
        0.102,
        [ink, wood, "63786e", "45352c", "756159", iron, slate, "315760"][i],
    )
    with finish("Counter"):
        z = -depth - 0.318
        span = r - l
        if i in (1, 3):
            # Bread baskets and a café counter with a menu and pendant lamps.
            box(x, 0.48, z, span, 0.958, 0.241, oak)
            for u in row(span, round(span / 0.15)):
                box(u + x, 0.46, z + 0.124, 0.022, 0.918, 0.019, wood)
            box(x, 0.97, z, span, 0.093, 0.376, cream)
            box(x, 1.906, z - 0.129, span * 0.52, 0.693, 0.045, "183732")
            for j in range(5):
                plane(x, 2.127 - 0.106 * j, z - 0.094, span * (0.27 + 0.036 * (j % 3)), 0.021, sand)
            for side in sides:
                u = x + side * span * 0.339
                box(u, h - 0.294, z, 0.022, 0.584, 0.022, iron)
                turned(u, h - 0.775, z, [(0, 0.13), (0.035, 0.156), (0.226, 0.046)], oak)
                if i == 1:
                    for k in range(3):
                        oval(u + 0.144 * (k - 1), 1.142, z, 0.08, 0.157, 0.081, sand, 7)
                else:
                    turned(u, 1.019, z, [(0, 0.083), (0.129, 0.106), (0.171, 0.104)], cream)
        elif i in (4, 7):
            # Illuminated chilled cases with trays below the tiled splashback.
            box(x, 0.504, z, span, 1.008, 0.26, white)
            box(x, 0.334, z + 0.141, span, 0.117, 0.037, teal if i == 7 else chilli)
            for j in range(5):
                box(x, 1.19 + j * 0.244, z - 0.134, span, 0.221, 0.053, "88abae" if i == 7 else "bfaaa0")
            for j, u in enumerate(row(span, round(span / 0.45))):
                box(x + u, 1.058, z, 0.405, 0.1, 0.326, silver)
                oval(
                    x + u,
                    1.161,
                    z,
                    0.176,
                    0.059,
                    0.093,
                    (silver, cream, grey)[j % 3] if i == 7 else ("a7433b", "b85647", "de8f74")[j % 3],
                    7,
                )
                box(x + u, 1.301, z + 0.166, 0.123, 0.066, 0.016, cream)
        elif i == 6:
            # Separate lobby beside the shop, with brass mail slots and buzzer panel.
            box(x, 0.36, z, span, 0.718, 0.146, lead)
            for j in range(4):
                for u in row(span * 0.675, 3):
                    box(x + u, 1.003 + 0.169 * j, z, 0.37, 0.135, 0.119, silver)
                    plane(x + u, 1.014 + 0.169 * j, z + 0.067, 0.26, 0.036, iron)
        else:
            for j in range(4):
                y = 0.384 + j * 0.448
                box(x, y, z, span, 0.052, 0.223, cream if i == 2 else yellow)
                for k, u in enumerate(row(span, round(span / (0.194 if i == 2 else 0.358)))):
                    if i == 2:
                        box(x + u, y + 0.186, z, 0.151, 0.319, 0.136, white)
                        plane(x + u, y + 0.133, z + 0.078, 0.15, 0.058, [teal, green, chilli][(j + k) % 3])
                    else:
                        turned(
                            x + u,
                            y + 0.026,
                            z,
                            [(0, 0.126), (0.238, 0.126), (0.244, 0.139), (0.271, 0.139)],
                            (oak, teal, chilli, cream)[(k + 2 * j) % 4],
                            10,
                        )
                        plane(x + u, y + 0.162, z + 0.128, 0.165, 0.074, cream)
    with finish("Glas"):
        plane(x, h / 2, -depth, r - l, h, "a9bac5")
    for u in (l, door_x - 0.544, door_x + 0.544, r):
        box(u, h / 2, -depth + 0.01, 0.079, h, 0.105, trim)
    for y in (0.057, 2.246, h - 0.045):
        box(x, y, -depth + 0.024, r - l, 0.084, 0.093, trim)
    box(door_x + 0.357, 1.097, -depth + 0.113, 0.043, 0.543, 0.059, silver)
    return -depth


def corner(w, h, side=False):
    upper(w, h, "91523b", 3 if side else 2, iron, base=3.54, floors=4, wide=0.784)
    box(0, 1.58, 0.012, w, 3.85, 0.042, stone)
    if side:
        for i in sides:
            display(i * 3.48, 6.586, 2.942, iron)
            shade(i * 3.48, 6.832, "8298b4", "HOMIES")
            for u in row(5.89, 6):
                listing(i * 3.48 + u)
        return
    display(-2.732, 2.592, 2.911, iron)
    door(-0.854, 1.129, 2.896, wood)
    display(1.165, 2.857, 2.911, iron)
    door(3.276, 1.304, 2.948, wood)
    for u in row(2.848, 5):
        listing(1.165 + u)
    for u in (-2.697, 1.156):
        box(u, 0.328, 0.522, 2.605, 0.638, 0.049, grey)
        text("H", u, 1.782, 0.544, 0.224, 0.269, chilli)
        for s in sides:
            for t in sides:
                rod((u + 0.377 * s, 1.781, 0.541), (u, 1.782 + t * 0.217, 0.541), 0.014, chilli)
    shade(-0.694, 6.998, "8195b4", "HOMIES")
    turned(-3.067, 0, 0.749, [(0, 0.176), (0.421, 0.243), (0.47, 0.246)], "a85f41")
    rod((-3.067, 0.4, 0.749), (-3.067, 1.33, 0.749), 0.036, wood)
    for j in range(8):
        oval(
            -3.067 + cos(j * 2.39) * 0.19,
            1 + j * 0.071,
            0.749 + sin(j * 2.39) * 0.19,
            0.189,
            0.23,
            0.157,
            ["536437", "314d28"][j % 2],
            7,
        )


def listing(x):
    for y in (0.917, 1.306):
        plane(x, y, 0.521, 0.498, 0.343, cream)
        plane(x, y + 0.041, 0.524, 0.429, 0.169, slate)
        plane(x, y - 0.089, 0.525, 0.348, 0.022, grey)


stone = "9d9892"


def sandwich(w, h):
    upper(w, h, "b26950", 2, cream, guards=True, wide=0.67)
    entry(1, w, cream, wood, -1.45)
    display(1.144, 2.914, 2.676, wood, True)
    box(1.146, 0.52, 0.515, 2.96, 1.059, 0.119, slate)
    for i, x in enumerate(row(2.697, 6)):
        oval(1.146 + x, 1.21, 0.331, 0.174, 0.101, 0.092, [oak, sand, "da9849"][i % 3], 8)
        plane(1.146 + x, 1.093, 0.439, 0.132, 0.068, cream)
    shade(0, w - 0.185, "7a674c", "'t Boerderijtje", 1.94, 2.438)
    box(0, 3.342, 0.269, w, 0.559, 0.183, limestone)
    text("'t Boerderijtje", 0, 3.388, 0.371, 2.849, 0.229, wood)
    for j in range(11):
        box(1.148 + (j - 5) * 0.24, 0.516, 0.579, 0.014, 0.968, 0.02, lead)


def apotheek(w, h):
    upper(w, h, "914938", 2, iron, floors=3, guards=True)
    entry(2, w, slate, ink, -1.071)
    display(0.982, 2.284, 2.762, ink, True)
    for j in range(4):
        y = 0.447 + j * 0.444
        box(0.987, y, 0.298, 2.2, 0.054, 0.352, silver)
        for k, x in enumerate(row(2.092, 11)):
            box(x + 0.987, y + 0.16, 0.32, 0.151, 0.231, 0.128, white)
            plane(x + 0.986, y + 0.133, 0.389, 0.15, 0.058, [teal, green, chilli][(j + k) % 3])
    box(0, 3.06, 0.321, w, 0.637, 0.627, slate)
    text("APOTHEEK", 0, 3.072, 0.651, 3.292, 0.391, white)
    for y in (3.741, 4.664):
        box(0.926, y, 0.659, 0.071, 0.061, 0.975, lead)
    for k, col in enumerate((iron, mint, green)):
        for dy, dz in [(1.394, 0.456), (0.456, 1.394)]:
            box(0.926, 4.208, 1.167, 0.172 + k * 0.014, dy - k * 0.119, dz - k * 0.119, col)


def coffee(w, h):
    upper(w, h, "a65d44", 6, iron, wide=0.56)
    entry(3, w, stone, ink, 0.163)
    for s in sides:
        cx = 4.587 * s
        display(cx, 4.429, 2.68, lead)
        box(cx, 1.478, 0.245, 4.13, 2.393, 0.034, chilli if s > 0 else "243731")
        for k, x in enumerate(row(4.077, 9)):
            disc(
                cx + x,
                0.38,
                0.514 + k * 0.002,
                0.347 + 0.045 * (k % 3),
                [cream, "f7c74d", green if s < 0 else oak][k % 3],
            )
        for k, t in enumerate(["KOFFIE", "ONTBIJT", "LUNCH", "HIGH COFFEE"]):
            text(t, cx + s * 1.181, 2.175 - k * 0.241, 0.539, 1.049, 0.135, white)
        disc(cx, 1.536, 0.548, 0.355, cream)
        disc(cx, 1.55, 0.552, 0.246, chilli if s > 0 else green)
        text("elisa", cx, 1.019, 0.545, 0.867, 0.216, white)
        box(cx, 2.824, 0.275, 4.618, 0.17, 0.477, lead)
        blade(6.979 * s, 3.347, 0.557, 0.557, chilli, "e")
    box(0.019, 3.667, 0.669, 4.639, 0.17, 1.395, iron)
    railing(0.019, 3.804, 4.539, 1.327)
    for s in sides:
        rod((s * 1.746, 3.082, 0.153), (s * 1.746, 3.611, 1.219), 0.062, iron)
        box(s * 2.272, 4.097, 0.795, 0.041, 0.668, 1.092, iron)
    text("elisa", 0.076, 2.577, 0.212, 2.19, 0.517, white)
    for s in sides:
        rod((-1.038 + 0.28 * s, 0, 0.414), (-1.038 + 0.28 * s, 1.019, 0.069), 0.043, oak)
        rod((-1.038 + 0.28 * s, 0, -0.224), (-1.038 + 0.28 * s, 1.019, 0.069), 0.043, oak)
    box(-1.038, 0.621, 0.193, 0.515, 0.711, 0.074, oak)
    plane(-1.038, 0.621, 0.235, 0.427, 0.645, cream)
    text("MENU", -1.038, 0.791, 0.242, 0.33, 0.088, wood)
    disc(-1.038, 0.546, 0.244, 0.145, chilli)
    rod((2.121, 0, 0.77), (2.121, 2.459, 0.77), 0.022, lead)
    box(2.121, 0.046, 0.77, 0.366, 0.069, 0.364, ink)
    for j, col in enumerate([oak, "ee9863", "ea6c52", "c74954"]):
        box(2.121, 0.713 + j * 0.48, 0.765, 0.528, 0.48, 0.025, col)
    text("elisa", 2.121, 1.773, 0.796, 0.443, 0.166, white)


def butcher(w, h):
    upper(w, h, "954237", 2, white, base=3.426, wide=0.625)
    z = entry(4, w, cream, white, -0.356)
    for j in range(5):
        for u in row(2.287, 7):
            box(u, 0.026, -0.197 - j * 0.336, 0.229, 0.011, 0.229, limestone, 0)
    box(-1.029, 0.547, -1.297, 0.539, 1.097, 0.707, chilli)
    for y in (0.417, 0.72, 0.993):
        plane(-1.029, y, -0.934, 0.466, 0.167, cream)
    turned(0.423, 0, -1.44, [(0, 0.026), (0.681, 0.022), (0.702, 0.18), (0.741, 0.181)], oak)
    for i in range(3):
        plane(0.738, 1.231 + i * 0.42, z + 0.079, 0.582, 0.23, "c49770")
    box(0, 2.938, 0.207, w, 0.778, 0.384, green)
    plane(0, 2.938, 0.416, w - 0.093, 0.699, chilli)
    text("LEUVENSE SLAGERIJ", 0, 3.067, 0.425, w - 0.212, 0.213, cream)
    text("HALAL", 0, 2.779, 0.429, 0.663, 0.122, white)
    for s in sides:
        oval(s * 0.889, 2.78, 0.44, 0.173, 0.088, 0.024, ink, 8)
        for k in sides:
            box(s * 0.889 + k * 0.096, 2.693, 0.441, 0.034, 0.117, 0.037, ink)
    box(0, 2.485, 0.18, w, 0.168, 0.321, silver)


def brico(w, h):
    upper(w, h, "493734", 5, iron, guards=True)
    entry(5, w, "493734", lead, -0.467)
    for s in sides:
        for i in range(2):
            x = s * (2.459 + 2.403 * i)
            display(x, 2.351, 2.933, iron, True)
            box(x, 0.239, 0.524, 2.279, 0.339, 0.071, yellow)
            if i == 1:
                for j, u in enumerate(row(1.919, 3)):
                    for k in range(3):
                        box(x + u, 0.713 + 0.456 * k, 0.313, 0.532, 0.406, 0.329, cream if (j + k) % 2 else silver)
                        plane(x + u, 0.724 + 0.456 * k, 0.482, 0.149, 0.112, "77653d")
                text("Brico City", x, 2.217, 0.532, 1.71, 0.295, yellow)
            else:
                for j in range(5):
                    y = 0.52 + j * 0.39
                    box(x, y, 0.259, 2.257, 0.046, 0.366, lead)
                    for k, u in enumerate(row(2.07, 8)):
                        col = [teal, white, yellow, red, green][(k + j * 3) % 5]
                        turned(x + u, y + 0.028, 0.27, [(0, 0.107), (0.263, 0.109), (0.289, 0.116)], col, 8)
                        plane(x + u, y + 0.194, 0.396, 0.161, 0.076, cream)
        for u in (1.223, 3.682, 6.077):
            rod((u * s, -0.14, 0.39), (u * s, 3.087, 0.39), 0.139, slate, 12)
        text("Doe-het-zelf    Decoratie    Huishouden", 4.153 * s, 3.403, 0.559, 4.132, 0.177, cream)
    box(0, 3.411, 0.282, w, 0.552, 0.514, slate)
    box(0, 3.395, 0.398, 3.974, 0.79, 0.614, lead)
    text("Brico", -0.839, 3.412, 0.722, 1.86, 0.51, yellow)
    text("City", 0.966, 3.412, 0.722, 1.54, 0.51, white)
    disc(-0.967, 3.686, 0.738, 0.078, red)
    blade(w / 2 - 0.229, 4.552, 0.759, 2.058, slate, "BricoCity", yellow, True)
    box(-2.68, 0.549, 0.927, 0.743, 0.562, 0.612, yellow)
    box(-2.68, 0.848, 0.927, 0.794, 0.072, 0.623, iron)
    for x in row(0.697, 5):
        box(-2.68 + x, 0.941, 0.92, 0.119, 0.172, 0.419, chilli)
    text("Brico", -2.68, 0.557, 1.243, 0.577, 0.194, iron)


red = "dd3126"


def everest(w, h):
    upper(w, h, "b7aa99", 3, silver, base=3.485, floors=4, raw=False, wide=0.804)
    for j in range(5):
        box(0, 3.504 + j * (h - 3.61) / 4, 0.205, w, 0.437, 0.269, "ada397")
    for s in sides:
        box(s * 1.181, (h + 3.513) / 2, 0.163, 0.261, h - 3.513, 0.133, "bcb09d")
    entry(6, w, slate, silver, 2.441)
    display(-1.093, 4.422, 2.631, silver)
    box(-1.065, 0.421, 0.523, 4.479, 0.874, 0.061, grey)
    for j in range(3):
        box(-1.066, 1.058 + 0.376 * j, 0.231, 4.331, 0.031, 0.376, cream)
        for k, x in enumerate(row(4.012, 19)):
            box(-1.066 + x, 1.213 + 0.376 * j, 0.227, 0.157, 0.243, 0.189, [red, cream, green, oak][(j + k) % 4])
    text("EVEREST HOUSE", -1.071, 1.727, 0.539, 3.667, 0.236, red)
    shade(-0.707, 5.263, "a6b674", edge=1.38)
    box(-0.714, 2.593, 1.434, 5.291, 0.419, 0.173, cream)
    text("EVEREST HOUSE", -0.717, 2.619, 1.534, 3.962, 0.224, ink)
    for j in range(4):
        box(1.021, 0.116 + j * 0.217, 0.75, 0.562, 0.204, 0.5, [oak, cream, teal, wood][j])
    for u in row(0.439, 3):
        oval(1.021 + u, 0.904, 0.771, 0.079, 0.081, 0.099, green, 7)


def fish(w, h):
    upper(w, h, "f0ece1", 3, silver, base=3.571, guards=True, raw=False, wide=0.59)
    for j in range(2):
        for u in row(w - 0.205, 3):
            y = 3.57 + (j + 0.47) * (h - 3.85) / 2
            box(u, y + 1.246, 0.239, 1.942, 0.123, 0.266, cream)
            for s in sides:
                box(u + 0.837 * s, y, 0.199, 0.122, 2.438, 0.122, limestone)
    z = entry(7, w, "363636", silver, -0.887)
    box(0, 3.228, 0.26, w, 0.484, 0.544, lead)
    for j in range(6):
        box(0, 3.061 + j * 0.061, 0.567, w, 0.047, 0.044, "a0ac4e")
    plane(0.463, 2.532, z + 0.119, 4.056, 0.514, white)
    text("FEWA FISH", 0.463, 2.545, z + 0.147, 2.744, 0.261, teal)
    box(-2.379, 0.48, -1.63, 0.994, 0.963, 0.799, teal)
    for j in range(3):
        box(-2.379, 0.267 + 0.293 * j, -1.63, 1.036, 0.051, 0.837, yellow)
    for j, x in enumerate(row(2.67, 6)):
        u = x + 1.534
        oval(u, 1.353, z + 0.085, 0.171, 0.061, 0.033, silver, 7)
        disc(u - 0.121, 1.365, z + 0.133, 0.017, ink, 8)
        plane(u, 0.841, z + 0.091, 0.294, 0.218, "406e9d")
    for j in range(12):
        box(0, 0.026, -0.131 - j * 0.19, 6.184, 0.009, 0.009, grey)
    for u in row(6, 13):
        box(u, 0.025, -1.125, 0.014, 0.009, 2.318, lead)


def aroma(w, h):
    # The simplified block stops at the lintel. Close both restored
    # storeys on all sides rather than leaving a freestanding facade.
    extend_roof(w, h, 3.816, 8.52, "8e5944")
    upper(w, h, "a97156", 3, ink, guards=True, base=3.31, wide=0.687)
    for u in row(w - 0.19, 3):
        railing(u, 6.448, 1.374, 0.42)
    box(0, 1.567, 0.009, w, 3.542, 0.061, slate)
    for s in sides:
        door(s * 1.687, 0.966, 2.806, pine)
    display(0, 2.416, 2.821, pine)
    box(0, 0.519, 0.506, 2.342, 0.806, 0.034, "889f9b")
    box(0, 3.068, 0.252, w, 0.565, 0.547, "23384e")
    text("Indian Aroma", 0.41, 3.143, 0.54, 2.719, 0.246, "efba64")
    text("Indian and Nepali Cuisine", 0.411, 2.931, 0.54, 2.051, 0.095, cream)
    for x, y, z, r in [(0, 1.977, 0.553, 0.621), (-1.469, 3.065, 0.546, 0.239)]:
        for j in range(23):

            def ring(a, x=x, y=y, r=r, z=z):
                return x + cos(a) * r, y + sin(a) * r, z

            rod(ring(j * pi / 12), ring((j + 1) * pi / 12), 0.016, "edb03e", 6)
        for j, word in enumerate(["Indian", "Aroma"]):
            text(word, x + (j - 0.5) * r * 0.194, y + (0.5 - j) * r * 0.414, z + 0.021, 1.285 * r, r * 0.341, "f9c352")
    text("Come, Explore the Flavours", 0, 1.127, 0.535, 2.075, 0.114, white)


if __name__ == "__main__":
    builders = [
        corner,
        sandwich,
        apotheek,
        coffee,
        butcher,
        brico,
        everest,
        fish,
        aroma,
        lambda w, h: corner(w, h, True),
    ]
    for build, (_, _, a, b, u, d, grade, top) in zip(builders, plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("BrusselsHertogen")
