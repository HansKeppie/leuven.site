"""Both sides of Diestsestraat at the Miniemeninstituut chapel.

Blender axes are local to each building. Positive x runs left to right
from the pavement. Door glass sits behind the shop-front frames.
"""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, turned
from diest_arcade import round_top
from diest_corner import rail
from diest_fashion import cream, display, door, navy, slate
from diest_gables import restore
from diest_junction import blind, canvas, products, shell
from diest_salon import cloth, panes, shop
from diest_sports import course
from diest_terrace import table
from diest_west import (
    arc,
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
    row,
    sand,
    sash,
    silver,
    text,
)

plan = json.loads((here.parents[2] / "shared/diestCoffee.json").read_text())
sides = (-1, 1)
bone, brick, stone, oak = "fcfaf0", "964d37", "a49f97", "986340"
green, lemon, blue = "1c3833", "fce12d", "123c9b"


def doorway(x, w, wall, kind):
    """Set the view through the door between the back and the closed glass."""
    with finish("Counter"):
        plane(x, 1.35, 0.105, w - 0.067, 2.717, wall)
        plane(x, 1.078, 0.107, w * 0.68, 2.104, "30282a")
        for u in row(w - 0.14, 3):
            plane(x + u, 2.533, 0.111, 0.095, 0.044, bone)
        if kind == "coffee":
            for u in sides:
                lamp = x + u * 0.247
                plane(lamp, 2.341, 0.111, 0.01, 0.58, ink)
                disc(lamp, 2.093, 0.113, 0.083, "ffd799")
            plane(x, 0.614, 0.11, w * 0.88, 0.688, oak)
            for u in row(w * 0.83, 12):
                plane(x + u, 0.604, 0.112, 0.026, 0.64, "6c4231")
            plane(x, 0.994, 0.114, w * 0.91, 0.08, sand)
            plane(x - 0.174, 1.201, 0.112, 0.392, 0.381, silver)
            plane(x - 0.174, 1.213, 0.115, 0.283, 0.193, iron)
            for j in range(3):
                plane(x + 0.122 + j * 0.104, 1.083, 0.113, 0.079, 0.119, cream)
        elif kind == "clothes":
            for i in range(3):
                plane(x, 2.537 - i * 0.139, 0.116, w * (0.77 - i * 0.14), 0.027, cream)
            for a in sides:
                for j in range(5):
                    u = x + a * w * (0.215 + 0.039 * j)
                    plane(u, 1.15, 0.112, 0.08, 0.723 + (j % 3) * 0.131, cloth[j])
                    plane(u, 1.67, 0.114, 0.079, 0.112, cream)
                plane(x + a * w * 0.31, 1.746, 0.117, w * 0.189, 0.028, silver)
        elif kind == "salon":
            disc(x, 1.66, 0.111, 0.454, oak, 24)
            disc(x, 1.66, 0.113, 0.421, "aca49d", 24)
            plane(x, 0.943, 0.111, 1.24, 0.088, oak)
            plane(x, 0.729, 0.114, 0.68, 0.481, ink)
            plane(x, 0.256, 0.113, 0.074, 0.432, silver)
            plane(x, 0.086, 0.117, 0.55, 0.051, iron)
        else:
            for a in sides:
                plane(x + a * w * 0.27, 1.38, 0.113, 0.066, 2.859, lead)
            plane(x, 1.49, 0.117, 0.74, 0.942, bone)
            for j in range(5):
                plane(x, 1.766 - j * 0.111, 0.119, 0.58 - j * 0.058, 0.023, wall)


def sale_sign():
    _, x, z, _, h = next(r for r in plan["stands"] if r[0] == 6 and r[4] == 1.105)
    for s in sides:
        rod((x - 0.29 * s, -0.073, z - 0.24), (x - 0.29 * s, h, z), 0.023, iron)
        rod((x - 0.29 * s, -0.073, z + 0.24), (x - 0.29 * s, h, z), 0.023, iron)
    box(x, h * 0.55, z, 0.584, h * 0.91, 0.118, lemon)
    text("ZEEMAN", x, h * 0.85, z + 0.071, 0.5, 0.122, blue)
    return x, z


def falafel(w, h):
    lime = "b7ce59"
    e = shop(w, h, lime, lime, 2.964, 3.376, 0.225, lime, False)
    panes(e, -e + 0.566, 1.132, 2.964, bone)
    for i, word in enumerate(["FALAFEL", "TOP"]):
        text(word, 0.575, 2.142 - i * 0.318, 0.538, 1.227 - i * 0.612, 0.224, "78ef45")
    for j in range(5):
        plane(0.844, 1.441 - j * 0.069, 0.523, 0.577 - j * 0.033, 0.022, cream)
        turned(
            0.16 + j * 0.209,
            0.208,
            0.306,
            [(0, 0.068), (0.28, 0.067), (0.32, 0.026), (0.38, 0.022)],
            ["e38428", "8eae44"][j % 2],
            7,
        )
    for a in row(w - 0.248, 12):
        disc(a, 2.757, 1.071, 0.133, bone)
    canvas(0, w - 0.235, 1.062, 2.932, bone)
    for x in row(1.295, 8):
        box(0.835 + x, 0.349, 0.861, 0.11, 0.832, 0.055, oak)
        box(0.835 + x, 0.77, 0.861, 0.078, 0.078, 0.056, oak, pi / 4)
    for y in (0.16, 0.582):
        box(0.835, y, 0.807, 1.336, 0.054, 0.062, oak)
    for j in range(14):
        course(w, 3.524 + j * 0.276, "95af47", 0.022)
    sash(0, 5.052, 1.236, 2.358, 1, 1, bone)
    sash(0, 6.946, 1.246, 0.531, 1, 0, lime)
    for s in sides:
        box(s * 1.234, 6.976, 0.247, 0.157, 0.481, 0.21, lime)
    blade(e, 4.686, 0.56, 2.318, bone, "FALAFEL", green, True)


def onoff(w, h):
    steel = "465661"
    e = shop(w, h, steel, steel, 2.831, 3.38, 0.162, steel, False)
    panes(e, -e + 0.482, 0.964, 2.831, steel)
    box(0.482, 0.343, 0.524, 2 * e - 0.964, 0.821, 0.11, stone)
    for x in [-0.12, 0.574, 1.244]:
        box(x, 1.796, 0.522, 0.043, 2.057, 0.042, silver)
    for j in range(3):
        for x in row(1.837, 4):
            u = 0.47 + x + 0.074 * (j % 2)
            disc(u, 1.11 + j * 0.373, 0.558, 0.049, bone)
            disc(u, 1.11 + j * 0.373, 0.561, 0.034, iron)
    disc(0.484, 2.339, 0.556, 0.337, oak, 28)
    disc(0.484, 2.339, 0.56, 0.302, ink, 28)
    text("ON/OFF", 0.484, 2.339, 0.574, 0.51, 0.102, cream)
    for x in row(w - 0.17, 4):
        rod((x, 3.22, 0.485), (x, 3.326, 0.899), 0.032, "af3920")
        turned(x, 3.237, 0.899, [(0, 0.091), (0.095, 0.058)], "ab3620", 7)
    for x in row(w - 0.366, 3):
        sash(x, 4.464, 0.695, 1.621, 1, 0, steel)


def arch_house(w, h):
    shell(w, h, "805235", 3.795, True, 3.319, limestone)
    box(1.175, 1.53, 0.2, 1.026, 3.614, 0.273, bone)
    plane(1.175, 1.34, 0.344, 0.817, 2.52, cream)
    plane(1.175, 2.936, 0.344, 0.872, 0.576, lead)
    box(1.512, 1.133, 0.399, 0.049, 0.223, 0.055, iron)
    box(-0.512, 1.562, 0.23, 2.38, 3.534, 0.294, cream)
    for j in range(24):
        plane(-0.512, 0.142 + j * 0.13, 0.381, 2.294, 0.014, stone)
    for x, span in [(-0.54, 1.943), (1.174, 0.864)]:
        round_top(x, 4.889, span, 1.796, bone)
        arc(x, 5.787, 0.347, span / 2 + 0.074, span / 2 + 0.074, 0.087, "663522")
    for x in row(3.134, 3):
        round_top(x, 8.802, 0.792, 1.98, limestone)
        arc(x, 9.792, 0.347, 0.483, 0.504, 0.076, "663522")
    box(-1.438, 4.564, 0.67, 0.086, 0.921, 0.68, bone)
    flowers(-1.782, 3.257)


def brick_wall(w, h):
    with finish("Brick"):
        box(0, (h - 0.44) / 2, 0.023, w, h + 0.44, 0.21, brick)
    box(0, h - 0.19, 0.205, w, 0.207, 0.396, limestone)
    box(0, h - 0.054, 0.24, w, 0.097, 0.509, lead)
    box(0, 0.27, 0.15, w, 0.968, 0.143, stone)
    for x in row(w, int(w / 1.49)):
        plane(x, 0.319, 0.228, 0.027, 0.825, slate)


def flowers(x, y):
    rod((x, y + 0.52, 0.124), (x, y + 0.52, 1.005), 0.033, green)
    rod((x, y + 0.176, 0.128), (x, y + 0.52, 0.736), 0.026, green)
    for a in range(3):
        t = a * 2 * pi / 3
        rod((x, y + 0.52, 0.907), (x + 0.267 * sin(t), y, 0.907 + 0.267 * cos(t)), 0.011, green)
    turned(x, y, 0.907, [(-0.24, 0.146), (0.012, 0.332)], "583f2a", 10)
    oval(x, y, 0.907, 0.414, 0.198, 0.39, "36633b", 8)
    for a in range(14):
        t = a * 2.39
        oval(
            x + 0.37 * sin(t),
            y + 0.096 * sin(3 * t),
            0.907 + 0.35 * cos(t),
            0.086,
            0.096,
            0.082,
            ["f2adc2", "a71c31", bone][a % 3],
            5,
        )


def school(w, h):
    brick_wall(w, h)
    course(w, 4.027, stone, 0.155)
    for i, x in enumerate(row(w - 0.387, 6)):
        for y in [6.377, 10.474]:
            for s in sides:
                for j in range(9):
                    box(x + s * 0.851, y + (j - 4) * 0.306, 0.157, 0.21 + (j % 2) * 0.103, 0.295, 0.088, sand)
            box(x, y + 1.481, 0.207, 1.924, 0.217, 0.132, limestone)
            sash(x, y, 1.42, 2.669, 2, 0, bone)
        if i == 5:
            box(x, 1.836, 0.213, 2.496, 3.994, 0.119, green)
            for s in sides:
                for j in range(8):
                    plane(x + s * (j + 0.5) * 0.148, 1.365, 0.279, 0.017, 2.744, ink)
                box(x + s * 1.243, 1.77, 0.238, 0.105, 4.105, 0.159, stone)
            plane(x, 3.348, 0.282, 2.373, 1.035, ink)
            arc(x, 2.84, 0.319, 0.913, 0.888, 0.038, lead)
            for a in row(pi, 5):
                rod((x, 2.834, 0.314), (x + 1.055 * sin(a), 2.834 + 1.038 * cos(a), 0.314), 0.023, lead, 5)
            text("163", x - 1.255, 1.677, 0.347, 0.16, 0.106, ink)
            blade(x - 1.185, 6.736, 0.728, 3.194, navy, "MINIEMEN", bone, True)
            flowers(x - 1.16, 3.593)
        else:
            sash(x, 2.299, 1.344, 2.428, 2, 0, bone)
            box(x, 0.924, 0.236, 1.656, 0.161, 0.269, limestone)
            for s in sides:
                u = x + s * 0.993
                box(u, 2.325, 0.24, 0.509, 2.627, 0.119, green)
                for j in range(8):
                    plane(u, 3.058 + j * 0.067, 0.304, 0.431, 0.031, ink)
                for y in (1.29, 2.691):
                    plane(u, y, 0.305, 0.42, 0.043, ink)
            plane(x, 1.393, 0.302, 1.292, 0.476, cream)
            text(("MINIEMEN", "INSTITUUT", "LEUVEN", "MINIEMEN", "INSTITUUT")[i], x, 1.392, 0.318, 1.02, 0.119, green)


def portal(x):
    box(x, 1.68, 0.169, 2.578, 3.831, 0.167, green)
    for u in row(2.318, 14):
        plane(x + u, 1.75, 0.261, 0.017, 3.423, ink)
        for y in (0.469, 1.916, 3.032):
            disc(x + u, y, 0.277, 0.017, sand, 6)
    for s in sides:
        u = x + s * 1.273
        box(u, 1.893, 0.278, 0.339, 4.29, 0.331, stone)
        for j in range(6):
            box(u, j * 0.611 + 0.333, 0.386, 0.362, 0.59, 0.195, limestone if j % 2 else stone)
        for y in (1.419, 3.587):
            box(u, y, 0.35, 0.519, 0.136, 0.468, sand)
        box(x + s * 0.583, 4.87, 0.32, 0.217, 1.529, 0.271, sand)
        for r in (0.379, 0.274, 0.149):
            arc(x + s * 0.988, 4.386, 0.381, r, r, 0.06, limestone)
        rod((x + s * 0.917, 5.646, 0.366), (x, 5.986, 0.366), 0.088, sand, 6)
    for y, width in [(3.789, 2.994), (4.023, 3.28), (5.642, 1.69)]:
        box(x, y, 0.299, width, 0.185, 0.506, limestone)
    plane(x, 4.674, 0.187, 0.844, 1.099, slate)
    disc(x, 5.129, 0.194, 0.437, slate)
    arc(x, 5.06, 0.375, 0.511, 0.538, 0.117, sand)
    turned(x, 4.13, 0.321, [(0, 0.253), (0.469, 0.128), (0.674, 0.18), (0.776, 0.083)], sand, 9)
    oval(x, 5.021, 0.312, 0.129, 0.162, 0.126, sand, 8)
    for r, d, c in [(0.941, 0.172, stone), (0.773, 0.181, limestone), (0.683, 0.217, lead)]:
        disc(x, 7.284, d, r, c, 28)
    for a in row(pi, 5):
        rod(
            (x - 0.671 * cos(a), 7.284 - 0.671 * sin(a), 0.234),
            (x + 0.671 * cos(a), 7.284 + 0.671 * sin(a), 0.234),
            0.017,
            iron,
            5,
        )


def chapel(w, h):
    brick_wall(w, h)
    course(w, 4.055, sand, 0.128)
    portal(-7.881)
    for x in [-4.261, -0.369, 3.523, 7.415]:
        # Four shallow pointed arches with leaded rectangular panes and a stone reveal.
        plane(x, 5.957, 0.164, 2.177, 3.157, stone)
        # Pair two circular segments with their centres offset towards the opposite jamb.
        for r, z, c in [(1.09, 0.176, sand), (0.966, 0.189, "405467")]:
            for side in sides:
                theta = 1.289
                radius = r / (1 - cos(theta))
                pts = [(x, 7.49, z)]
                for k in range(13):
                    t = k * theta / 12
                    pts.append((x + side * (r + radius * (cos(t) - 1)), 7.49 + radius * sin(t), z))
                face = list(range(len(pts)))
                add(pts, [face if side == 1 else face[::-1]], c)
        plane(x, 5.974, 0.194, 1.932, 3.067, "384654")
        for u in row(1.91, 7):
            plane(x + u, 5.98, 0.224, 0.017, 3.074, iron)
        for y in row(3.017, 9):
            plane(x, y + 5.979, 0.221, 1.937, 0.021, iron)
        for u in row(pi, 7):
            rod((x, 7.49, 0.22), (x + 0.966 * sin(u), 7.49 + 1.209 * cos(u), 0.22), 0.015, iron, 4)
        box(x, 4.393, 0.193, 2.256, 0.153, 0.177, limestone)
    flowers(1.834, 3.357)
    # The tile has its own pitched roof. Sink the lantern into the surveyed ridge.
    h += 3.19
    turned(
        -1.36,
        h,
        -5.676,
        [
            (-0.27, 0.85),
            (1.83, 0.77),
            (1.98, 0.925),
            (2.076, 0.742),
            (3.304, 0.709),
            (3.494, 0.868),
            (4.056, 0.432),
            (4.42, 0.51),
            (5.307, 0.054),
        ],
        lead,
        8,
    )
    for j in range(8):
        a = (j + 0.5) * pi / 4
        rod(
            (-1.36 + 0.56 * sin(a), h + 2.32, -5.676 + 0.56 * cos(a)),
            (-1.36 + 0.56 * sin(a), h + 3.03, -5.676 + 0.56 * cos(a)),
            0.221,
            ink,
            7,
        )
    for x in (5.06, 7.23):
        table(x, 1.257, 0)
    turned(
        6.14,
        0,
        1.27,
        [
            (-0.13, 0.151),
            (0.082, 0.154),
            (0.107, 0.036),
            (2.329, 0.036),
            (2.348, 1.268),
            (2.419, 1.279),
            (2.697, 0.036),
        ],
        cream,
        12,
    )
    box(8.79, 0.537, 1.634, 0.573, 1.132, 0.128, oak)
    plane(8.79, 0.566, 1.71, 0.492, 0.96, green)
    text("MOK", 8.79, 0.862, 1.73, 0.421, 0.139, cream)
    for j in range(5):
        plane(8.79, 0.71 - 0.111 * j, 1.727, 0.335 - 0.035 * (j % 3), 0.019, cream)
    box(9.092, 2.165, 0.253, 0.746, 0.748, 0.209, bone)
    disc(9.092, 2.165, 0.373, 0.327, "2d8856")
    text("AED", 9.092, 2.165, 0.392, 0.461, 0.141, bone)


def mok(w, tile):
    h = 10.247
    restore(w, tile, h, bone)
    e = shop(w, h, bone, silver, 3.015, 3.541, 0.239, stone, False)
    panes(e, -e + 0.584, 1.168, 3.015, oak)
    doorway(-e + 0.584, 1.168, "6d4933", "coffee")
    for y in (5.162, 8.231):
        for x in (-0.958, 0.958):
            sash(x, y, 1.102, 2.067, 2, 0, lead)
            for s in sides:
                box(x + s * 0.659, y, 0.237, 0.125, 2.436, 0.115, cream)
            box(x, y + 1.223, 0.238, 1.544, 0.134, 0.227, cream)
            disc(x, y + 1.373, 0.335, 0.106, sand)
            for s in sides:
                arc(x + s * 0.133, y + 1.359, 0.341, 0.11, 0.08, 0.033, sand)
        course(w, y - 1.446, limestone)
    with finish("Counter"):
        box(0.55, 1.006, 0.319, 2.619, 0.077, 0.297, oak)
        box(0.647, 0.569, 0.187, 2.423, 0.831, 0.117, slate)
        for x in [-0.356, 0.209, 0.774, 1.339]:
            turned(x, 1.046, 0.331, [(0, 0.054), (0.106, 0.06), (0.115, 0.046)], cream, 8)
            box(x, 0.516, 0.381, 0.054, 0.913, 0.053, oak)
            box(x, 0.867, 0.381, 0.373, 0.059, 0.175, oak)
    for i, words in enumerate(("MOK", "Specialty Coffee", "Roastery & Bar")):
        text(words, 0.195, 2.067 - i * 0.176, 0.544, 0.38 if i == 0 else 1.15, 0.123, bone)
    turned(1.67, 0.01, 0.952, [(-0.16, 0.151), (0.45, 0.23), (0.496, 0.238)], ink, 9)
    for i in range(12):
        a = i * 2.39
        rod(
            (1.67, 0.438, 0.952),
            (1.67 + 0.267 * cos(a), 1.2 + 0.22 * cos(a * 3), 0.952 + 0.287 * sin(a)),
            0.03,
            "5a8134",
            5,
        )


def zeeman(w, tile):
    h = 10.353
    restore(w, tile, h, "ded7c3", 7.25)
    e = shop(w, h, "e2dfc9", lemon, 3.196, 3.974, 0.168, iron)
    for x in row(w - 0.321, 6):
        for y in [5.554, 8.397]:
            sash(x, y, 0.885, 1.999, 1, 0, iron)
    blind(-e + 0.88, 1.76)
    x = 1.228
    door(x, 2.462, 3.196, iron)
    doorway(x, 2.462, "586476", "clothes")
    for lo, hi in [(-e + 1.76, x - 1.231), (x + 1.231, e)]:
        u = (lo + hi) / 2
        display(u, hi - lo, 3.196, iron, True)
        rail(u, hi - lo, cloth, oak, bone)
        box(u, 1.607, 0.52, 0.043, 3.199, 0.035, lead)
    box(-e + 0.865, 3.587, 0.527, 1.792, 0.799, 0.062, stone)
    text("ZEEMAN", 0.855, 3.599, 0.569, 4.087, 0.554, blue)
    blade(-e + 1.767, 4.37, 0.909, 0.828, lemon, "ZEEMAN", blue)
    rack = next(x for i, x, _, _, _ in plan["stands"] if i == 6) + 0.56
    for s in sides:
        u = rack + 0.728 * s
        box(u, 0.745, 1.16, 0.036, 1.604, 0.035, silver)
        box(u, 0.092, 1.16, 0.038, 0.034, 0.505, iron)
    box(rack, 1.544, 1.16, 1.524, 0.043, 0.039, silver)
    for j, u in enumerate(row(1.34, 12)):
        c = cloth[j % len(cloth)]
        box(rack + u, 0.958, 1.16, 0.089, 0.784, 0.344, c)
        for s in sides:
            rod((rack + u, 1.54, 1.16), (rack + u, 1.301, 1.16 + s * 0.221), 0.013, iron, 4)
        box(rack + u, 1.199, 1.16, 0.094, 0.233, 0.519, c)
    u, d = sale_sign()
    plane(u, 0.51, d + 0.073, 0.525, 0.501, "ba2241")
    text("50%", u, 0.534, d + 0.085, 0.428, 0.216, bone)


def wok(w, h):
    e = shop(w, h, "908e8a", bone, 3.172, 3.983, 0.146, slate, False)
    panes(e, -0.424, 1.926, 3.172, iron)
    box(1.248, 1.551, 0.519, 1.288, 3.206, 0.031, "bdc8c6")
    for x in row(1.28, 5):
        box(x - 0.443, 0.94, 0.201, 0.147, 0.311, 0.074, oak)
    disc(-0.336, 3.719, 0.559, 0.183, "ee8723")
    arc(-0.336, 3.735, 0.566, 0.104, 0.104, 0.021, bone)
    text("Wok n Maki", -0.336, 3.414, 0.587, 1.906, 0.211, ink)
    text("OPEN", -1.659, 2.178, 0.544, 0.46, 0.154, "e95927")
    for y in (5.277, 7.88):
        sash(-0.978, y, 1.127, 1.996, 1, 0, ink)
        sash(0.907, y, 1.796, 2.079, 2, 0, ink)
        box(0.907, y - 0.487, 0.306, 1.951, 0.986, 0.063, lead)
        box(0.907, y - 0.487, 0.354, 1.816, 0.864, 0.041, "777e81")


def nails(w, h):
    e = shop(w, h, "444951", slate, 3.172, 3.983, 0.152, slate, False)
    blind(-e + 0.407, 0.814)
    door(-0.719, 1.166, 3.172, iron)
    display(0.954, 2.131, 3.172, iron, True)
    box(0.928, 1.61, 0.511, 0.054, 3.159, 0.062, lead)
    plane(0.389, 2.659, 0.607, 3.151, 0.792, bone)
    text("V&D", 0.396, 2.793, 0.621, 1.063, 0.236, oak)
    text("NAILS & BEAUTY", 0.396, 2.466, 0.621, 1.865, 0.144, ink)
    blade(1.823, 3.62, 1.337, 0.427, bone, "NAILS & BEAUTY", ink)
    for i in range(7):
        box(0.244 + i * 0.243, 0.937, 0.343, 0.142, 0.25, 0.111, cloth[i])
        box(0.244 + i * 0.243, 1.131, 0.343, 0.072, 0.118, 0.074, ink)
    box(0.962, 0.781, 0.336, 2.017, 0.086, 0.236, cream)
    for x in (-0.891, 0.891):
        sash(x, 7.814, 1.017, 1.652, 1, 0, iron)
    for x in (-1.229, 0, 1.229):
        sash(x, 5.483, 0.499 if x else 1.196, 0.95, 1, 0, bone)
    for j in range(4):
        box(0, 4.149 + 0.175 * j, 0.38, w, 0.032, 0.028, ink)


def brick_windows(w, h, n):
    for x in row(w - 0.13, n):
        for y in (5.515, 8.703):
            sash(x, y, 1.106, 2.142, 1, 0, bone)
            arc(x, y + 1.157, 0.19, 0.696, 0.173, 0.092, "733c2a")
        if h > 12:
            sash(x, 11.347, 1.07, 1.35, 1, 0, bone)
    course(w, 3.94, stone, 0.102)


def anders(w, h):
    e = shop(w, h, brick, "9eaf4b", 2.892, 3.842, 0.208, cream)
    panes(e, -e + 0.651, 1.302, 2.892, cream)
    brick_windows(w, h, 2)
    for u, c, t in [(-0.893, "c13f45", "anders"), (0.846, "ed9136", "getint")]:
        plane(u, 3.494, 0.541, 1.739, 0.469, c)
        text(t, u, 3.498, 0.566, 1.501, 0.336, bone)
    canvas(0, w - 0.203, 2.079, 2.583, "f3b651")
    products(0.576, 2.576, True)
    x, d = 1.735, 1.381
    box(x, 0.062, d, 0.491, 0.153, 0.447, iron)
    box(x + 0.216, 1.016, d, 0.03, 2.134, 0.028, lead)
    plane(x, 1.166, d, 0.43, 1.77, "9eaf42")
    text("anders", x, 1.634, d + 0.017, 0.391, 0.103, bone)


def doekjes(w, tile):
    h = 10.688
    restore(w, tile, h, brick)
    e = shop(w, h, brick, brick, 3.166, 3.897, 0.297, slate)
    brick_windows(w, h, 5)
    x = e - 1.119
    door(x, 2.238, 3.166, iron)
    for u in row(2 * e - 2.238, 3):
        display(u - 1.119, (2 * e - 2.238) / 3, 3.166, iron, True)
    rail(-1.111, 6.677, cloth, oak, cream)
    plane(-1.119, 2.512, 0.536, 6.811, 0.506, "e19c31")
    text("Stoffen luiers    Draagdoeken    Bio-Kleding", -0.763, 2.512, 0.55, 4.31, 0.154, cream)
    for x in [-3.717, 1.624]:
        disc(x, 2.524, 0.564, 0.492, "769a33", 22)
    for i, t in enumerate(["DOEKJES", "& BROEKJES"]):
        text(t, -3.717, 2.629 - i * 0.189, 0.579, 0.784, 0.152, bone)
    text("Ecologisch", 1.624, 2.532, 0.586, 0.795, 0.142, bone)


def renovation(w, h):
    e = shop(w, h, brick, "777577", 3.046, 3.911, 0.239, lead)
    brick_windows(w, h, 7)
    for x in [-e + 1.972, 2.14]:
        display(x, 3.859, 3.046, lead)
        box(x, 1.493, 0.541, 0.067, 3.154, 0.041, iron)
    door(-1.111, 2.261, 3.046, iron)
    blind(5.169, 1.884)
    for u in row(3.728, 13):
        box(-e + 1.978 + u, 1.477, 0.567, 0.039, 3.152, 0.043, iron)
    plane(-3.17, 6.823, 0.383, 3.421, 4.661, bone)
    text("Leuven", -3.17, 8.314, 0.403, 1.756, 0.343, navy)
    text("WIJ KOPEN UW PAND", -3.17, 7.597, 0.404, 2.881, 0.228, slate)
    for i, dx in enumerate(row(3.421, 11)):
        y = 0.327 + (i % 3) * 0.249
        plane(-3.17 + dx, 4.522 + y / 2, 0.397, 0.312, y, lead)


def office_top(w, n):
    for i, x in enumerate(row(w - 0.074, n)):
        for y in (5.223, 8.498):
            width = 1.763 if i % 2 == 0 else 1.137
            sash(x, y, width, 2.201, 2 if i % 2 == 0 else 1, 0, lead)
            for s in sides:
                box(x + s * width * 0.55, y - 0.673, 0.359, 0.032, 0.937, 0.032, iron)
            for j in range(3):
                box(x, y - 0.985 + j * 0.35, 0.357, width + 0.307, 0.036, 0.035, iron)


def accent(w, h):
    shop(w, h, "994e37", "e3dcd9", 3.002, 3.796, 0.312, stone)
    office_top(w, 5)
    door(0.12, 2.181, 3.002, stone)
    doorway(0.12, 2.181, "9e3830", "office")
    for i, x in enumerate([-3.423, 3.561]):
        width = 4.901 if not i else 4.564
        display(x, width, 3.002, lead, True)
        box(x, 0.227, 0.437, width, 0.771, 0.275, stone)
        for j in sides:
            box(x + j * width / 6, 1.496, 0.523, 0.056, 3.024, 0.045, lead)
            plane(x + j * 1.493, 1.815, 0.278, 1.107, 1.934, "bb422f")
            text("JOBS", x + j * 1.493, 1.859, 0.309, 0.819, 0.248, bone)
    for i in range(3):
        box(0.12, 0.044 + i * 0.119, 0.447 - 0.1 * i, 2.134, 0.115, 0.108, stone)
    text("ACCENT", -4.619, 3.446, 0.551, 2.347, 0.391, "be351f")
    text("accentjobs.be", 4.869, 3.445, 0.548, 1.794, 0.168, "9c3525")


def salon(w, h):
    e = shop(w, h, "994e37", stone, 3.002, 3.796, 0.356, stone)
    office_top(w, 2)
    panes(e, 1.236, 1.843, 3.002, iron)
    doorway(1.236, 1.843, "a37c5f", "salon")
    for s in sides:
        plane(-1.012 + s * 0.636, 1.732, 0.371, 0.914, 1.621, "8c7565")
        disc(-1.012 + s * 0.636, 2.467, 0.39, 0.457, "b39983")
    box(-1.024, 0.881, 0.327, 2.494, 0.085, 0.293, oak)
    text("Che-Veux", -1.02, 1.84, 0.555, 1.937, 0.357, bone)
    for y in (0.469, 0.769, 1.063):
        box(-1.061, y, 0.701, 2.505, 0.048, 0.045, silver)
    for x in [-2.276, 0.153]:
        box(x, 0.465, 0.7, 0.047, 1.28, 0.051, silver)
    text("136", 2.651, 1.659, 0.545, 0.295, 0.154, ink)


if __name__ == "__main__":
    houses = (
        falafel,
        onoff,
        arch_house,
        school,
        chapel,
        mok,
        zeeman,
        wok,
        nails,
        anders,
        doekjes,
        renovation,
        accent,
        salon,
    )
    for build, (_, _, a, b, u, d, grade, top) in zip(houses, plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("DiestCoffee")
