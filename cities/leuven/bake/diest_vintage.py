"""Diestsestraat 255–259 in July 2023, including the intervening Solidaris office."""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod
from diest_arcade import satchel
from diest_coffee import doorway, flowers
from diest_east import motif, pier
from diest_fashion import cream, window_model
from diest_gables import restore
from diest_salon import panes, shop
from diest_spar import balcony, brick, gold, oak, red, stone, white
from diest_west import (
    arc,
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

plan = json.loads((here.parents[2] / "shared/diestVintage.json").read_text())
sides = (-1, 1)


def vintage(w, t):
    h = 10.871
    plaster = "cbc7c0"
    restore(w, t, h, plaster)
    e = shop(w, h, plaster, plaster, 3.124, 4.212, 0.34, plaster, False)
    panes(e, 1.817, 1.413, 3.124, iron)
    doorway(1.817, 1.413, lead, "clothes")
    # The left reveal sweeps up over the long shop window.
    profile = []
    for j in range(17):
        x = -e + j * (e + 1.12) / 16
        y = 3.092 - 0.47 * (1 - j / 16) ** 2
        profile.extend([(x, y, 0.554), (x, 3.151, 0.554), (x, y, 0.269)])
    add(
        profile,
        [(i, i + 3, i + 4, i + 1) for i in range(0, 48, 3)] + [(i + 2, i + 5, i + 3, i) for i in range(0, 48, 3)],
        plaster,
    )
    box(1.05, 1.428, 0.294, 0.237, 3.38, 0.579, plaster)
    box(-0.97, 1.55, 0.508, 0.058, 3.024, 0.08, silver)
    box(-0.819, 0.714, 0.512, 3.597, 0.075, 0.069, silver)
    for x, c in ((-2.117, "598376"), (-1.309, "c18d42"), (-0.358, "a94446")):
        window_model(x, 0.239, c, "354967", x < -2)
    satchel(0.443, 0.414, oak)
    plane(1.789, 3.531, 0.556, 1.753, 1.519, white)
    disc(1.789, 3.535, 0.57, 0.674, red, 44)
    text("T2", 1.779, 3.552, 0.581, 0.795, 0.939, white)
    flowers(w / 2 - 0.138, 2.944)
    # A deep, three-light opening and a stack of three narrow lights.
    plane(-0.737, 5.992, 0.141, 3.663, 2.869, lead)
    sash(-0.737, 5.91, 3.283, 2.342, 3, 0, silver)
    for x in (-1.285, -0.189):
        box(x, 5.993, 0.308, 0.104, 2.841, 0.363, stone)
    for y in (5.124, 5.904, 6.692):
        sash(1.854, y, 0.984, 0.321, 1, 0, lead)
    sash(-0.338, 9.047, 2.051, 1.306, 2, 0, lead)
    for y in (4.414, 7.728):
        box(0, y, 0.178, w, 0.078, 0.152, lead)


def office(w, t):
    h = 11.514
    restore(w, t, h, cream)
    e = shop(w, h, "cfc8ba", white, 3.128, 3.891, 0.219, stone, False)
    panes(e, -2.346, 1.114, 3.128, lead)
    doorway(-2.346, 1.114, lead, "store")
    # Fluted portico on the left. Frosted panels with a red wave on the right.
    for x in (-3.034, -1.642):
        pier(x, 0.294, 3.723, limestone, True)
    text("257", -1.642, 1.643, 0.614, 0.226, 0.103, ink)
    for x in row(1.008, 6):
        rod((x - 2.346, 2.54, 0.324), (x - 2.346, 3.419, 0.324), 0.019, iron, 5)
    plane(-2.346, 3.451, 0.541, 1.238, 0.792, iron)
    for x in row(1.06, 5):
        arc(x - 2.346, 3.281, 0.552, 0.09, 0.439, 0.017, silver)
    plane(0.731, 1.546, 0.273, 4.413, 2.99, "8c9b95")
    for x in (-0.162, 1.501):
        box(x, 1.537, 0.51, 0.084, 3.106, 0.072, lead)

    def wave(j):
        return (-1.491 + j * 0.182, 0.812 + 0.253 * cos(j * pi / 24), 0.536)

    for j in range(24):
        rod(wave(j), wave(j + 1), 0.032, red, 6)
    plane(0.703, 1.437, 0.549, 0.804, 1.165, white)
    plane(0.703, 1.979, 0.553, 0.802, 0.127, red)
    for j in range(7):
        plane(0.705, 1.673 - j * 0.094, 0.557, 0.568 - 0.112 * (j % 3), 0.028, lead)
    plane(0.709, 3.499, 0.532, 4.551, 0.732, red)
    plane(0.789, 3.499, 0.539, 2.935, 0.727, white)
    for a in sides:
        disc(-0.304 + a * 0.097, 3.55, 0.551, 0.128, red, 16)
    add([(-0.525, 3.511, 0.553), (-0.303, 3.275, 0.553), (-0.083, 3.511, 0.553)], [(0, 1, 2)], red)
    text("Solidaris", 0.863, 3.584, 0.553, 1.602, 0.273, red)
    text("brabant", 0.707, 3.308, 0.553, 1.231, 0.173, red)
    for y in (5.618, 9.151):
        for x in (-1.537, 1.537):
            sash(x, y, 1.616, 2.192, 2, 0, lead)
            balcony(x, y - 1.153, 2.147, 0.389)
            for a in sides:
                box(x + a * 0.962, y, 0.173, 0.196, 2.486, 0.166, limestone)
            arc(x, y + 1.246, 0.317, 1.096, 0.28, 0.155, stone)
            box(x, y + 1.202, 0.21, 2.274, 0.186, 0.39, limestone)
        box(0, y - 1.293, 0.176, w, 0.098, 0.172, stone)
    # Two small dormers project from the slate roof.
    for x in (-1.47, 1.47):
        box(x, h + 0.548, -1.328, 1.647, 1.129, 1.908, lead)
        box(x, h + 1.113, -1.253, 1.795, 0.104, 2.212, iron)
        sash(x, h + 0.546, 1.067, 0.825, 2, 0, cream, -0.342)


def snack(w, t):
    h = 11.322
    restore(w, t, h, brick)
    edge = shop(w, h, brick, ink, 3.091, 3.744, 0.201, stone)
    panes(edge, -1.153, 1.196, 3.091, lead)
    doorway(-1.153, 1.196, iron, "coffee")
    text("SEWAR SNACK - RESTO", -0.017, 3.418, 0.547, 3.026, 0.218, white)
    for a in sides:
        x = a * 1.72
        box(x, 3.36, 0.542, 0.23, 0.197, 0.025, red)
        for j in range(4):
            box(x - 0.094 + j * 0.058, 3.56, 0.551, 0.042, 0.237, 0.031, gold, 0.42 - j * 0.21)
    box(0.64, 1.48, 0.494, 0.068, 3.112, 0.095, silver)
    box(0.611, 2.942, 0.653, 2.479, 0.214, 0.387, "b9a489")
    for j in range(13):
        plane(-0.506 + j * 0.186, 2.943, 0.855, 0.075, 0.193, "dfcc9d")
    # A lit serving counter with a pair of steel food pans behind the glass.
    plane(0.61, 1.825, 0.099, 2.273, 1.973, "574038")
    for x in (0.064, 1.205):
        box(x, 1.047, 0.315, 0.957, 0.25, 0.218, silver)
        box(x, 1.18, 0.315, 0.99, 0.051, 0.23, iron)
        box(x, 1.239, 0.315, 0.862, 0.068, 0.193, "ae6239" if x < 1 else gold)
        rod((x - 0.312, 1.274, 0.339), (x - 0.174, 1.546, 0.361), 0.014, silver)
        plane(x, 2.254, 0.127, 0.969, 0.633, ink)
        for k in range(4):
            plane(x - 0.058, 2.447 - 0.117 * k, 0.139, 0.645 - k * 0.076, 0.021, cream)
            plane(x + 0.34, 2.447 - 0.117 * k, 0.139, 0.096, 0.023, red)
        box(x, 1.664, 0.349, 1.137, 0.053, 0.269, stone)
    # Two illustrated panels along the counter at knee level.
    for i, x in enumerate((0.047, 1.219)):
        plane(x, 0.543, 0.521, 1.128, 0.663, cream)
        for j, c in enumerate(("b66234", "699341", "eebd6b", "a94631", "f3cd81")):
            oval(x, 0.412 + j * 0.071, 0.54, 0.43 - j * 0.028, 0.063, 0.029, c, 9)
        box(x, 0.185, 0.541, 1.12, 0.119, 0.024, red)
        for j in range(7):
            box(x - 0.448 + j * 0.145, 0.681, 0.579, 0.03, 0.203, 0.016, gold, sin(i + j) * 0.431)
    for y in (5.442, 8.981):
        for x in (-0.911, 0.911):
            sash(x, y, 1.247, 2.171, 2, 0, white)
            for a in sides:
                box(x + a * 0.71, y, 0.175, 0.119, 2.369, 0.143, limestone)
            arc(x, y + 1.167, 0.338, 0.798, 0.231, 0.118, limestone)
            motif(x, y + 1.331, 0.386, 0.513)
            box(x, y - 1.182, 0.231, 1.65, 0.116, 0.371, stone)
            balcony(x, y - 1.137, 1.456, 0.264)
        for j in range(3):
            plane(0, y - 0.868 + j * 0.862, 0.142, w, 0.079, limestone)


if __name__ == "__main__":
    for build, (_, _, a, b, u, d, grade, top) in zip((vintage, office, snack), plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("DiestVintage")
