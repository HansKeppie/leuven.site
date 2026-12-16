"""Both sides of the Vanden Tymplestraat crossing, as photographed in July 2023."""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, turned
from diest_coffee import doorway, flowers
from diest_fashion import cream, display, window_model
from diest_gables import restore
from diest_junction import blind, canvas, products
from diest_salon import panes, shop
from diest_spar import balcony, brick, gold, grey, oak, red, stone, white
from diest_terrace import herb, table
from diest_west import (
    arc,
    cornice,
    disc,
    elevation,
    export,
    ink,
    iron,
    lead,
    limestone,
    plane,
    row,
    sash,
    silver,
    text,
)

plan = json.loads((here.parents[2] / "shared/diestPiano.json").read_text())
sides = (-1, 1)
buff, brown, pink, green = "d2b37b", "754932", "cb3274", "33834d"
clay, teal, orange = "b7785b", "32b6ad", "e76839"


def nails(w, h):
    e = shop(w, h, "b7b3ae", ink, 2.994, 3.966, 0.191, lead, False)
    panes(e, 0.043, 1.63, 2.994, ink)
    doorway(0.043, 1.63, iron, "salon")
    text("Lulu Nails", -1.42, 3.541, 0.548, 2.761, 0.386, white)
    text("Nagelstyliste", -1.609, 3.197, 0.548, 2.187, 0.151, pink)
    plane(1.634, 3.461, 0.543, 2.83, 0.646, cream)
    plane(1.634, 3.692, 0.549, 2.83, 0.186, pink)
    for j in range(5):
        x = 1.156 + 0.267 * j
        box(x, 3.393, 0.565, 0.19, 0.319, 0.022, "db826a", -0.56)
        oval(x + 0.061, 3.483, 0.579, 0.085, 0.081, 0.017, pink, 6)
    for x in (-0.81, 0.893):
        box(x, 1.479, 0.528, 0.116, 3.021, 0.067, pink)
    for j in range(4):
        plane(-1.718, 2.192 - 0.302 * j, 0.524, 0.876 - 0.132 * j, 0.067, white)
    text("Lulu Nails", 2.021, 2.237, 0.523, 1.786, 0.224, "ac8ce2")
    for y in (5.192, 7.591, 9.608):
        height = min(1.844, 2 * (h - y - 0.388))
        sash(-2.324, y, 1.42, height, 2, 0, silver)
        sash(0.881, y, 4.36, height, 3, 0, silver)
        for s in sides:
            box(-2.324, y + s * 0.42, 0.288, 1.49, 0.051, 0.041, iron)
        box(-2.324, y - height / 2, 0.287, 1.862, 0.103, 0.656, lead)


def semosh(w, t):
    h = 10.819
    restore(w, t, h, brick)
    e = shop(w, h, brick, stone, 3.019, 3.899, 0.372, stone)
    panes(e, -2.022, 1.821, 3.019, iron)
    doorway(-2.022, 1.821, iron, "salon")
    plane(0.914, 3.458, 0.535, 4.126, 0.624, white)
    text("SEMOSH  KAPSALON", 0.914, 3.453, 0.547, 3.857, 0.303, "a13549")
    for j in range(6):
        x = -0.751 + j * 0.654
        plane(x, 0.704, 0.523, 0.631, 0.962, cream)
        disc(x, 0.711, 0.537, 0.235, "db9e7c")
        disc(x, 0.87, 0.544, 0.225, [ink, brown, gold][j % 3])
        arc(x, 0.838, 0.55, 0.206, 0.212, 0.049, iron)
        plane(x, 0.298, 0.545, 0.493, 0.144, iron)
    for y in (5.44, 8.61):
        for x in (-1.432, 1.432):
            sash(x, y, 1.212, 2.143, 2, 1, iron)
            for s in sides:
                box(x, y + 1.141 * s, 0.183, 2.577, 0.258, 0.174, limestone)
                for k in (-1, 1):
                    box(x + s * 0.835, y + k * 0.842, 0.178, 0.225, 0.441, 0.122, limestone)
    for j in range(7):
        for s in sides:
            plane(s * (w / 2 - 0.186), 0.413 + j * 0.436, 0.559, 0.369, 0.021, lead)


def shutters(x, y, b):
    sash(x, y, b, 1.732, 1, 0, lead)
    plane(x, y, 0.286, b, 1.728, "d1cdbe")
    for j in range(16):
        plane(x, y - 0.766 + j * 0.101, 0.294, b, 0.017, "969384")
    box(x, y - 0.92, 0.274, b + 0.165, 0.133, 0.45, stone)


def pharmacy(w, t, side):
    h = 9.712
    restore(w, t, h, brown, 3.0 if side else 5.4)
    e = shop(w, h, "85604e", "68503d", 2.945, 3.385, 0.117, brown)
    if side == 0:
        display(0, 2 * e, 2.945, brown)
        products(0, 2 * e - 0.056, True)
        for y in (4.92, 7.746):
            for x in (-0.635, 0.635):
                shutters(x, y, 1.007)
        for y in (4.27, 5.02):
            box(-1.227, y, 0.475, 0.073, 0.068, 1.013, lead)
        for b, a in ((1.281, 0.407), (0.407, 1.281)):
            box(-1.227, 4.631, 1.286, 0.211, a, b, "194430")
            for s in sides:
                box(-1.227 + s * 0.114, 4.631, 1.286, 0.021, a - 0.09, b - 0.09, "70db44")
    elif side == 1:
        panes(e, 0, 1.131, 2.945, brown)
        doorway(0, 1.131, brown, "store")
        text("APOTHEEK", 0, 3.159, 0.544, 1.671, 0.193, "abef7a")
        plane(0, 2.487, 0.157, 0.898, 0.26, green)
        text("Davidts", 0, 2.487, 0.163, 0.689, 0.143, cream)
        for y in (4.92, 7.746):
            shutters(0, y, 1.014)
    else:
        for j in range(5):
            x = (j - 2) * 2 * e / 5
            display(x, 2 * e / 5, 2.945, brown)
            for k in range(3):
                plane(x - 0.452 + k * 0.447, 1.543, 0.37, 0.398, 0.76, ["d1d1b4", "ba9580", "76947f"][k])
            for y in (4.92, 7.746):
                if j > 0:
                    shutters(x, y, 1.359)
        # Relief of a serpent winding around the apothecary's staff.
        u = -4.281
        box(u, 6.102, 0.241, 0.077, 4.661, 0.097, gold)
        for j in range(44):

            def at(i):
                return (u + 0.315 * sin(i * 0.431), 4.217 + i * 0.097, 0.363 + 0.066 * cos(i * 0.431))

            rod(at(j), at(j + 1), 0.072, "ab904b", 6)
        oval(u + 0.138, 8.511, 0.445, 0.203, 0.131, 0.126, gold, 7)
        for s in sides:
            rod((u, 4.163, 0.344), (u + s * 0.539, 3.891, 0.344), 0.082, gold)


def rounded(x, y, w):
    # Shallow curved balcony supported by a fan of short stone ribs.
    for j in range(13):

        def pt(i, b, z=0):
            a = pi * (i / 13 - 0.5)
            return x + 0.5 * w * sin(a), y + b, 0.232 + 0.51 * cos(a) + z

        for k in (0, 0.219, 0.879):
            rod(pt(j, k), pt(j + 1, k), 0.067 if k == 0 else 0.024, iron, 6)
        rod(pt(j, 0), pt(j, 0.879), 0.016, iron, 5)
        rod((x, y, 0.185), pt(j, 0), 0.087, stone, 6)


def cafe(w, t, i):
    h = 10.478
    restore(w, t, h, cream if i == 0 else buff, 3.676 if i == 0 else 6.71)
    e = shop(w, h, cream if i == 0 else buff, ink, 2.97, 3.554, 0.269, ink, i != 0)
    if i == 0:
        for x in row(2 * e, 3):
            display(x, 2 * e / 3, 2.97, ink)
            box(x, 1.199, 0.285, 2.68, 0.083, 0.32, oak)
            for a in row(2.574, 4):
                herb(x + a, 1.241, 0.262)
        for y in (5.29, 8.463):
            for x in (-2.631, 0.114):
                sash(x, y, 2.119, 1.614, 3, 0, ink)
        return
    u = -0.631 if i == 1 else -1.291
    panes(e, u, 1.443, 2.97, ink)
    doorway(u, 1.443, ink, "coffee" if i == 1 else "clothes")
    for y in (3.832, 6.803, 9.793):
        box(0, y, 0.19, w, 0.155, 0.209, cream)
    for y in (5.221, 8.201):
        if i == 1:
            sash(-4.063, y, 1.122, 2.319, 1, 0, iron)
            rounded(-4.063, y - 1.167, 1.576)
            for x in (-1.811, 2.407):
                sash(x, y, 3.266, 1.727, 3, 0, iron)
        else:
            sash(-0.742, y, 2.51, 1.727, 3, 0, iron)
            sash(1.651, y, 1.083, 2.319, 1, 0, iron)
            rounded(1.651, y - 1.167, 1.441)
    if i == 2:
        window_model(0.362, 0.208, red, ink)
        window_model(1.442, 0.208, "e9a1a1", lead)
        text("MKT", 0.8, 2.485, 0.522, 1.103, 0.302, white)
        return
    for x in (-2.944, 1.931):
        text("nina", x, 1.937, 0.533, 1.276, 0.327, gold)
        text("specialty bar", x, 1.656, 0.533, 1.109, 0.101, cream)
        box(x, 0.765, 0.258, 1.994, 0.926, 0.216, oak)
        box(x, 1.239, 0.237, 2.086, 0.1, 0.313, cream)
        for d in row(1.726, 3):
            turned(x + d, 1.295, 0.322, [(0, 0.054), (0.133, 0.071)], white, 9)
            rod((x + d, 2.89, 0.291), (x + d, 2.411, 0.291), 0.016, ink, 6)
            oval(x + d, 2.375, 0.291, 0.102, 0.107, 0.099, "fdd791", 7)
    for x in (-3.095, 2.185):
        table(x, 1.396, 0)
        for a in sides:
            for j in range(4):
                box(x + 0.575 * a, 0.469, 1.242 + j * 0.101, 0.39, 0.036, 0.087, gold)
            for j in range(3):
                box(x + 0.796 * a, 0.67 + j * 0.068, 1.396, 0.049, 0.057, 0.399, gold)
    turned(
        -4.43,
        0,
        1.045,
        [(-0.06, 0.231), (0.083, 0.24), (0.134, 0.025), (1.028, 0.024), (1.211, 0.162), (2.32, 0.081), (2.423, 0.022)],
        ink,
        10,
    )
    turned(4.211, 0, 0.98, [(-0.043, 0.182), (0.475, 0.261)], iron, 8)
    for j in range(10):
        a = j * 2.39
        rod(
            (4.211, 0.38, 0.98),
            (4.211 + 0.411 * sin(a), 1.125 + 0.329 * sin(3 * a), 0.98 + 0.411 * cos(a)),
            0.044,
            "618341",
            5,
        )


def placard(x, d, y, word, col):
    box(x, 0.043, d, 0.522, 0.127, 0.403, iron)
    box(x, y / 2, d, 0.551, y, 0.09, col)
    text(word, x, y * 0.748, d + 0.06, 0.481, 0.106, ink)
    for j in range(4):
        plane(x, y * 0.266 + j * 0.084, d + 0.054, 0.359 - 0.045 * (j % 3), 0.023, red)


def vigor(w, t):
    h = 10.63
    restore(w, t, h, cream)
    e = shop(w, h, cream, limestone, 3.027, 3.964, 0.212, stone, False)
    panes(e, -1.413, 1.386, 3.027, iron)
    plane(-1.342, 3.498, 0.539, 6.704, 0.836, "8f4930")
    text("VIGOR", -1.42, 3.517, 0.554, 4.421, 0.579, white)
    for x in (-3.377, 0.735):
        products(x, 2.053)
        text("VIGOR", x, 2.031, 0.528, 1.308, 0.29, white)
    doorway(-1.413, 1.386, cream, "store")
    box(3.488, 1.455, 0.443, 2.365, 3.319, 0.193, oak)
    plane(3.488, 2.781, 0.552, 2.169, 0.469, lead)
    for x in (2.961, 4.015):
        for y in (0.646, 1.856):
            box(x, y, 0.556, 0.934, 1.088, 0.054, brown)
            box(x, y, 0.595, 0.788, 0.927, 0.053, oak)
        box(x, 1.237, 0.641, 0.363, 0.067, 0.042, gold)
    for y in (5.634, 8.589):
        for x in row(w - 0.441, 4):
            sash(x, y, 0.977, 2.027, 1, 1, white)
            box(x, y + 1.153, 0.214, 1.236, 0.134, 0.173, lead)
    flowers(-4.814, 3.329)
    placard(-4.125, 1.313, 1.083, "VIGOR", white)


def brick_row(w, t):
    h = 12.835
    restore(w, t, h, brick)
    for y in (4.263, 6.173, 7.127, 9.037, 9.991, 11.901):
        plane(0, y, 0.145, w, 0.129, limestone)
    for j in range(3):
        y = 5.163 + j * 2.864
        for x in row(w, round(w / 1.968)):
            sash(x, y, 1.079, 2.128, 2, 1, cream)
            for s in sides:
                box(x + s * 0.624, y, 0.176, 0.133, 2.32, 0.128, limestone)
            box(x, y + 1.175, 0.223, 1.44, 0.145, 0.306, stone)
    return h


def piano(w, t):
    h = brick_row(w, t)
    e = shop(w, h, brick, stone, 3.108, 3.854, 0.134, iron)
    panes(e, -1.172, 1.127, 3.108, iron)
    doorway(-1.172, 1.127, iron, "store")
    # Upright piano with grouped accidentals, music rest and brass treadles.
    x = 0.624
    box(x, 0.636, 0.223, 1.814, 1.19, 0.238, ink)
    for y in (1.284, 0.671, 0.121):
        box(x, y, 0.249, 1.889, 0.084, 0.359, iron)
    for s in sides:
        box(x + s * 0.833, 0.414, 0.35, 0.123, 0.598, 0.184, ink)
        box(x + s * 0.833, 0.092, 0.35, 0.149, 0.153, 0.199, brown)
    for j in range(35):
        a = x + (j - 17) * 0.044
        box(a, 0.76, 0.345, 0.042, 0.083, 0.194, white)
        if j % 7 not in (2, 6):
            box(a + 0.022, 0.82, 0.328, 0.023, 0.066, 0.136, ink)
    for dx in (-0.09, 0, 0.09):
        box(x + dx, 0.141, 0.367, 0.043, 0.039, 0.127, gold)
    for s in sides:
        box(x + s * 0.123, 1.006, 0.348, 0.237, 0.321, 0.035, cream, 0.041 * s)
        for j in range(6):
            plane(x + s * 0.123, 0.912 + j * 0.037, 0.371, 0.181, 0.009, iron)
    text("PIANOS", x, 1.991, 0.533, 1.75, 0.263, white)
    text("NIEUW   OCCASIE", x, 1.719, 0.527, 1.714, 0.119, white)
    canvas(0.024, w - 0.109, 2.011, 2.647, teal)
    text("All Acoustic Piano Services", 0.026, 2.552, 2.04, 3.143, 0.107, white)
    for a in row(w, 2):
        rounded(a, 4.087, 1.389)
    flowers(2.011, 3.262)


def gym(w, t):
    h = brick_row(w, t)
    e = shop(w, h, brick, "68637b", 3.039, 3.982, 0.272, iron)
    panes(e, 0.083, 1.874, 3.039, iron)
    doorway(0.083, 1.874, ink, "store")
    text("C I T Y  -  F I T", 0, 3.496, 0.556, 6.119, 0.52, cream)
    for s in sides:
        x = s * 2.977
        disc(s * 4.388, 3.497, 0.551, 0.391, cream)
        for a in sides:
            box(s * 4.388 + a * 0.118, 3.487, 0.565, 0.103, 0.524, 0.028, "62496c", a * 0.433)
        plane(x, 1.518, 0.512, 3.988, 2.795, "252534")
        plane(x, 0.501, 0.522, 3.944, 0.281, "732341")
        text("FITNESS   INDOOR CYCLING", x, 0.816, 0.535, 3.437, 0.151, white)
        text("CITY-FIT", x, 0.518, 0.536, 1.364, 0.141, white)
        for a in sides:
            disc(x + a * 0.911, 1.584, 0.525, 0.466, "434350", 20)
            disc(x + a * 0.911, 1.584, 0.531, 0.36, "252534", 20)
            for k in range(3):
                box(x + a * (0.845 + 0.113 * k), 2.321, 0.537, 0.098, 0.419 - 0.093 * k, 0.021, grey)
        box(x, 2.321, 0.538, 1.989, 0.072, 0.032, grey)


def vites(w, t):
    h = 12.938
    restore(w, t, h, "776f65")
    e = shop(w, h, "776f65", grey, 2.965, 3.646, 0.179, silver)
    panes(e, -5.737, 2.11, 2.965, silver)
    doorway(-5.737, 2.11, lead, "store")
    for x in (-3.79, -2.059, 0.541, 2.314, 5.391):
        box(x, 1.466, 0.508, 0.097, 3.062, 0.129, silver)
    for x, y, col in [(-7.176, 0.614, red), (-3.1, 0.635, white), (-1.159, 0.643, "cc962e"), (1.409, 0.61, teal)]:
        for s in sides:
            rod((x + s * 0.354, 0.052, 0.283), (x + s * 0.265, y, 0.32), 0.036, oak)
            box(x + s * 0.334, y + 0.106, 0.33, 0.138, 0.311, 0.263, col)
        box(x, y + 0.328, 0.237, 0.704, 0.742, 0.155, col)
        box(x, y, 0.326, 0.746, 0.153, 0.293, col)
        box(x, y + 0.44, 0.322, 0.55, 0.343, 0.066, col)
    plane(-1.941, 3.292, 0.543, 5.457, 0.682, orange)
    text("Kringwinkel", -1.832, 3.302, 0.551, 4.293, 0.421, white)
    plane(4.976, 1.473, 0.572, 0.639, 2.924, orange)
    for j, c in enumerate("Kringwinkel"):
        text(c, 4.976, 2.687 - j * 0.241, 0.588, 0.201, 0.172, white)
    box(4.086, 3.27, 0.656, 0.049, 0.048, 1.259, lead)
    for s in sides:
        for j in range(18):
            a = 2 * pi * j / 18
            b = 2 * pi * (j + 1) / 18
            add(
                [
                    (4.086 + s * 0.043, 3.259, 1.023),
                    (4.086 + s * 0.043, 3.259 + 0.456 * cos(a), 1.023 + 0.456 * sin(a)),
                    (4.086 + s * 0.043, 3.259 + 0.456 * cos(b), 1.023 + 0.456 * sin(b)),
                ],
                [(0, 1, 2) if s == 1 else (0, 2, 1)],
                orange,
            )
        text("Kringwinkel", 4.086 + s * 0.064, 3.271, 1.021, 0.76, 0.109, white, s * pi / 2)
    plane(6.831, 1.482, 0.564, 2.526, 2.944, iron)
    for j in range(4):
        for s in sides:
            plane(6.831 + 0.586 * s, 0.409 + j * 0.718, 0.578, 1.09, 0.612, "56606b")
    placard(4.665, 1.202, 1.258, "ViTeS", cream)
    for n in range(3):
        y = 5.035 + 2.921 * n
        for i, (x, b) in enumerate([(-6.516, 1.727), (-4.723, 0.707), (-2.111, 3.12), (2.395, 3.519), (6.423, 1.884)]):
            sash(x, y, b, 2.128, 2 if b > 1 else 1, 0, silver)
            d = 1.293 if i == 3 else 0.377
            if i == 3:
                box(x, y - 1.106, 0.676, b + 0.615, 0.252, 1.23, iron)
            for a in range(4):
                box(x, y - 0.972 + a * 0.262, d, b + 0.244, 0.042, 0.041, silver)
            for s in sides:
                box(x + s * b / 2, y - 0.596, d, 0.047, 0.876, 0.059, iron)


def arcade_windows(w, n, y, col):
    for x in row(w - 0.427, n):
        b = (w - 0.427) / n - 0.436
        sash(x, y, b, 1.971, 2, 1, col)
        box(x, y - 1.144, 0.221, b + 0.487, 0.163, 0.316, stone)
        arc(x, y + 0.994, 0.294, b / 2 + 0.088, 0.411, 0.152, col)
        for s in sides:
            box(x + s * (b / 2 + 0.153), y, 0.202, 0.191, 2.127, 0.194, col)
            box(x + s * (b / 2 + 0.153), y + 0.942, 0.239, 0.323, 0.196, 0.262, limestone)
        box(x, y + 1.462, 0.303, 0.216, 0.321, 0.176, stone)


def alexandre(w, t):
    h = 13.927
    restore(w, t, h, limestone)
    box(0, (h + 3.066) / 2, 0.023, w, h - 3.066, 0.221, limestone)
    cornice(w, h - 0.24)
    for y in (5.248, 8.483, 11.718):
        arcade_windows(w, 3, y, cream)
        box(0, y - 1.317, 0.225, w, 0.128, 0.447, stone)
    balcony(0, 7.263, 6.51, 0.953, white)
    for x in row(w - 0.671, 4):
        box(x, 7.017, 0.362, 0.297, 0.386, 0.549, limestone)
        box(x, 7.177, 0.657, 0.376, 0.159, 0.825, cream)
    box(0, 3.519, 0.247, w, 0.907, 0.623, white)
    text("Pâtisserie - Boulangerie", -1.112, 3.519, 0.571, 4.522, 0.273, iron)
    disc(2.284, 3.518, 0.567, 0.414, gold, 22)
    text("Alexandre", 2.281, 3.51, 0.586, 1.688, 0.266, ink)
    display(-1.741, 3.207, 3.053, silver)
    plane(-1.741, 1.438, 0.388, 3.101, 2.763, "626667")
    plane(-1.014, 0.918, 0.529, 0.527, 0.73, white)
    for j in range(5):
        plane(-1.014, 1.121 - j * 0.091, 0.54, 0.39, 0.027, lead)
    for x in (-3.444, 0.043, 3.397):
        box(x, 1.422, 0.144, 0.249, 3.421, 0.611, cream)
    for x in (0.064, 3.395):
        box(x, 1.461, -1.973, 0.168, 3.489, 4.188, "b19a70")
        for j in range(5):
            box(x, 0.183 + j * 0.289, 0.467, 0.155, 0.292, 0.034, gold if j % 2 == 0 else ink)
    box(1.71, 3.131, -1.988, 3.423, 0.187, 4.277, lead)
    for d in (-0.551, -2.523):
        box(1.713, 3.015, d, 0.953, 0.043, 0.115, "ffedc5")
        box(0.177, 2.116, d, 0.107, 0.323, 0.149, "fae499")
    # Close the visible section behind the arch at a paneled inner gate.
    box(1.713, 1.386, -4.133, 3.341, 3.582, 0.243, iron)
    for x in row(3.022, 4):
        for y in (0.644, 1.894):
            box(1.713 + x, y, -3.968, 0.68, 1.163, 0.123, lead)
            plane(1.713 + x, y, -3.898, 0.579, 1.021, "404547")
        plane(1.713 + x, 2.749, -3.939, 0.631, 0.331, "52677a")
    for s in sides:
        box(1.706 + s * 0.076, 1.193, -3.874, 0.048, 0.246, 0.076, gold)


def lawyer(w, t):
    h = 9.687
    restore(w, t, h, brick)
    e = shop(w, h, brick, iron, 2.986, 3.391, 0.225, iron)
    panes(e, 0.145, 1.435, 2.986, iron)
    plane(0.145, 1.644, 0.118, 1.337, 2.101, "323436")
    text("ADVOCATEN", 0.145, 1.577, 0.166, 0.724, 0.078, silver)
    for j in range(3):
        plane(0.145, 1.319 - j * 0.079, 0.144, 0.467 - 0.066 * j, 0.012, silver)
    text("T'JOENS", 0.145, 1.743, 0.162, 0.883, 0.147, cream)
    for s in sides:
        for x in row(2.312, 15):
            plane(2.083 * s + x, 1.437, 0.357, 0.141, 2.283, "9f9992")
        box(2.083 * s, 0.333, 0.497, 2.613, 0.707, 0.077, iron)
    flowers(1.11, 3.223)
    for y in (4.814, 7.634):
        for x in (-1.623, 1.623):
            sash(x, y, 2.663, 1.532, 3, 0, iron)
        box(0, y + 1, 0.194, w, 0.172, 0.322, stone)


def market(w, t):
    h = 12.913
    restore(w, t, h, "9c3d31")
    e = shop(w, h, "9c3d31", "922032", 2.901, 3.579, 0.213, brick)
    panes(e, -0.254, 1.709, 2.901, ink)
    doorway(-0.254, 1.709, ink, "store")
    blind(3.453, 1.416, brick)
    text("Shop & Go", -0.617, 3.247, 0.565, 3.312, 0.481, ink)
    for s in sides:
        plane(-0.617 + s * 2.166, 3.247, 0.539, 0.481, 0.481, white)
        text("G", -0.617 + s * 2.166, 3.247, 0.554, 0.298, 0.316, red)
    products(-2.528, 2.377)
    products(1.642, 1.935)
    for x, b, z in [(-2.638, 2.867, 0.528), (-0.254, 1.726, 0.213), (1.682, 2.105, 0.529)]:
        plane(x, 0.921, z, b, 0.247, red)
        text("Shop & Go", x, 0.921, z + 0.012, 0.587, 0.101, white)
    for a in range(36):

        def pt(i):
            return (1.689 + 0.686 * cos(i * pi / 18), 1.956 + 0.686 * sin(i * pi / 18), 0.534)

        rod(pt(a), pt(a + 1), 0.064, white, 5)
    for j in range(3):
        y = 5.135 + 2.874 * j
        for x, b in [(-3.042, 1.211), (-1.589, 1.093), (0.577, 2.313), (3.069, 1.147)]:
            sash(x, y, b, 2.217, 2, 0, ink)
            balcony(x, y - 1.057, b + 0.159, 0.243)
        box(0, y - 1.303, 0.19, w, 0.181, 0.227, cream)


def betting(w, t):
    h = 13.911
    restore(w, t, h, clay)
    e = shop(w, h, clay, lead, 3.067, 3.717, 0.32, stone)
    panes(e, -0.416, 1.067, 3.067, ink)
    plane(-0.416, 1.372, 0.12, 0.924, 1.768, "33323b")
    for x in (-0.616, -0.216):
        for y in (1.612, 1.84):
            plane(x, y, 0.122, 0.337, 0.184, "588598")
    for x, b in [(-1.711, 1.416), (1.325, 2.364)]:
        plane(x, 1.551, 0.523, b, 2.915, "252329")
    plane(-1.707, 1.544, 0.536, 0.871, 1.543, "464852")
    plane(-1.707, 1.546, 0.54, 0.821, 1.491, "262533")
    for j in range(6):
        plane(-1.714, 1.013 + j * 0.153, 0.546, 0.591 - 0.044 * (j % 3), 0.031, silver)
    text("SPORTS", 1.287, 1.534, 0.539, 1.456, 0.282, white)
    text("BETTING", 1.368, 1.253, 0.539, 1.399, 0.212, silver)
    box(1.256, 1.011, 0.546, 1.534, 0.054, 0.026, red, 0.112)
    text("Ladbrokes.be", 0, 3.405, 0.563, 3.662, 0.383, red)
    for s in sides:
        x = s * (w / 2 - 0.157)
        box(x, 2.903, 0.435, 0.483, 0.321, 0.336, stone)
        for i in range(13):
            box(x, 4.136 + i * 0.724, 0.207, 0.376, 0.257, 0.243, limestone)
    sash(0, 5.144, w - 1.044, 1.937, 3, 0, white)
    box(0, 6.295, 0.222, w, 0.276, 0.332, limestone)
    arcade_windows(w, 3, 8.126, limestone)
    arcade_windows(w, 2, 11.462, limestone)
    for y in (7.214, 9.198, 10.451, 12.363):
        plane(0, y, 0.147, w, 0.182, cream)


if __name__ == "__main__":
    houses = (
        nails,
        semosh,
        lambda w, t: pharmacy(w, t, 0),
        lambda w, t: pharmacy(w, t, 1),
        lambda w, t: pharmacy(w, t, 2),
        lambda w, t: cafe(w, t, 0),
        lambda w, t: cafe(w, t, 1),
        lambda w, t: cafe(w, t, 2),
        vigor,
        piano,
        gym,
        vites,
        alexandre,
        lawyer,
        market,
        betting,
    )
    for build, (_, _, a, b, u, d, grade, top) in zip(houses, plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("DiestPiano")
