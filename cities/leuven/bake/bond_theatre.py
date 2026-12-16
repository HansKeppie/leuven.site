"""The Theater Hotel block, its two approaches and the bike workshop at number 2."""

import json
import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, turned
from bond_west import arch, front, ribbon, sides
from diest_coffee import doorway
from diest_fashion import cream, display, door, navy, window_model
from diest_gables import restore
from diest_junction import canvas
from diest_salon import shop
from diest_spar import balcony, brick, gold, oak, red, stone, tile, white
from diest_west import (
    arc,
    balusters,
    bow,
    crest,
    disc,
    elevation,
    export,
    ink,
    iron,
    jewels,
    lead,
    limestone,
    plane,
    row,
    sash,
    shoes,
    silver,
    text,
)

plan = json.loads((here.parents[2] / "shared/bondTheatre.json").read_text())
# Dark blue fabric stays below the reflective window threshold in joinery().
blue = "16314f"
rust = "984c2f"


def wheel(x, y, r, z):
    for k in range(24):
        a, b = k * pi / 12, (k + 1) * pi / 12
        pt = (x + r * cos(a), y + r * sin(a), z)
        rod(pt, (x + r * cos(b), y + r * sin(b), z), 0.026, ink, 6)
        if k % 2 == 0:
            rod((x, y, z), pt, 0.004, silver, 4)
    disc(x, y, z + 0.012, 0.044, lead)


def cycle(x, c):
    for a in sides:
        wheel(x + a * 0.595, 0.689, 0.357, 0.293)
    for (a, b), (u, v) in [
        ((-0.595, 0.689), (-0.084, 0.596)),
        ((-0.595, 0.689), (-0.214, 1.15)),
        ((-0.084, 0.596), (-0.272, 1.265)),
        ((-0.084, 0.596), (0.385, 1.127)),
        ((-0.214, 1.15), (0.385, 1.127)),
        ((0.595, 0.689), (0.307, 1.336)),
    ]:
        rod((x + a, b, 0.297), (x + u, v, 0.297), 0.029, c, 7)
    disc(x - 0.084, 0.596, 0.334, 0.114, lead)
    disc(x - 0.084, 0.596, 0.338, 0.064, silver)
    rod((x + 0.311, 1.336, 0.296), (x + 0.168, 1.381, 0.285), 0.024, iron)
    box(x - 0.282, 1.285, 0.287, 0.248, 0.067, 0.129, ink)


def service(w, h):
    front(w, h, "e4dbcb", lead, -2.329, 1.479, base=4.493, frame=lead, masonry=False, view="office")
    box(0, 4.364, 0.363, w, 0.149, 0.872, lead)
    text("Bike", -0.941, 3.825, 0.556, 1.066, 0.411, white)
    text("REPUBLIC", -0.917, 3.477, 0.556, 1.116, 0.143, white)
    for a in sides:
        box(-0.157, 3.708 + a * 0.142, 0.56, 0.446, 0.113, 0.057, white, -a * 0.861)
    text("SERVICE POINT", 1.244, 3.718, 0.553, 2.251, 0.26, "edc638")
    for x, c in ((-0.477, "b65829"), (1.913, "40726b")):
        cycle(x, c)
    for x in (-0.03, 0.928, 1.879):
        box(x, 1.579, 0.514, 0.064, 3.094, 0.069, ink)
    disc(0.553, 1.946, 0.56, 0.627, "9bd9e7", 32)
    disc(0.553, 1.946, 0.567, 0.54, ink, 32)
    text("Bike", 0.553, 2.049, 0.577, 0.664, 0.281, white)
    text("REPUBLIC", 0.553, 1.806, 0.577, 0.739, 0.105, white)
    plane(0.553, 1.654, 0.578, 0.894, 0.133, gold)
    text("SERVICE POINT", 0.554, 1.655, 0.584, 0.799, 0.089, ink)
    for j, y in enumerate(row(h - 4.758, 4)):
        y += (h + 4.49) / 2
        for x in row(w - 0.685, 3):
            sash(x, y, 1.328, 2.329, 2, 0, iron)
            for a in sides:
                box(x + a * 0.796, y, 0.164, 0.119, 2.611, 0.143, limestone)
            if j:
                balcony(x, y - 1.153, 1.574, 0.386)
        box(0, y - 1.546, 0.188, w, 0.095, 0.189, stone)
    # Freestanding blue flag and the low pavement board to the right of the doors.
    _, x, z, r, h = plan["stands"][0]
    turned(x, 0, z, [(-0.12, r), (0.063, r), (0.131, 0.115)], iron)
    rod((x, 0.118, z), (x, h, z), 0.023, ink)
    pts = [(x + 0.68 * (i / 16) ** 0.625, h - 0.052 - i * 0.048, z) for i in range(17)]
    pts.extend([(x + 0.68, 0.389, z), (x, 0.278, z)])
    add(pts, [list(reversed(range(len(pts))))], "9ed1e5")
    for i, word in enumerate(("Bike", "Republic")):
        text(word, x + 0.343, 1.636 - i * 0.242, z + 0.015, 0.522, 0.172 if i == 0 else 0.109, ink)
    _, x, z, r, h = plan["stands"][1]
    box(x, 0.046, z, 0.451, 0.181, 0.366, lead)
    box(x, h / 2, z, 0.446, h, 0.072, silver)
    plane(x, 0.619, z + 0.039, 0.393, 0.906, blue)
    for i in range(4):
        plane(x, 0.754 - 0.081 * i, z + 0.05, 0.279, 0.018, white)


def historic(w, h, n, *, floors=3, base=4.183, dark=False):
    dy = (h - base - 0.178) / floors
    frame = iron if dark else white
    for j in range(floors):
        y = base + (j + 0.5) * dy
        ww = min(1.81, (w - 0.762) / n * 0.676)
        wh = dy * 0.605
        for x in row(w - 0.622, n):
            sash(x, y, ww, wh, 2, int(not dark), frame)
            arc(x, y + wh / 2, 0.287, ww / 2 + 0.065, 0.227, 0.098, limestone)
            for a in sides:
                box(x + a * (ww / 2 + 0.103), y, 0.182, 0.123, wh + 0.147, 0.115, limestone)
            box(x, y + wh / 2 + 0.214, 0.301, 0.188, 0.225, 0.113, tile)
        box(0, y - dy * 0.5, 0.176, w, 0.12, 0.246, limestone)
    for x in sides:
        for i in range(12):
            plane(x * (w / 2 - 0.138), base + (i + 0.5) * (h - base) / 12, 0.143, 0.272, 0.261, tile)


def portobello(w, h, arched):
    x = 1.203 if arched else -1.602
    base = 4.586 if arched else 4.375
    front(
        w,
        h,
        brick if arched else tile,
        limestone,
        x,
        1.346,
        base=base,
        head=3.722,
        post=0.34,
        frame=stone,
        masonry=arched,
        view="clothes",
    )
    if arched:
        arch(w - 0.631, 3.332, 1.109, limestone)
        text("portobello", 0, 2.66, 0.569, 2.149, 0.314, gold)
        balusters(0, 4.606, w - 0.65)
        crest(0, h - 0.19, 3.175, tile)
    else:
        text("portobello", 0.822, 3.977, 0.536, 1.861, 0.177, iron)
        bow(w, 4.241, 4.425, True)
        balcony(0, 8.739, 2.868, 0.602)
    for i, u in enumerate([-2.139, -0.861, 0.03, 2.361] if arched else [-2.732, -0.167, 1.201, 2.192]):
        window_model(u, 0.266, [cream, navy, "81564b", "606c72"][i], navy, i % 2 == 0)
    for a in sides:
        for j in range(4):
            u = a * (1.687 + j * 0.31)
            y = 2.664 + 0.175 * sin(j * 1.383)
            for k in range(5):
                disc(u + 0.066 * cos(k * 1.257), y + 0.066 * sin(k * 1.257), 0.545, 0.043, "d45664", 7)
    historic(w, h, 3, floors=2, base=base)


def hotel(w, h):
    # Four public café bays and the distinct right-most hotel lobby.
    edge = shop(w, h, brick, iron, 3.956, 4.887, 0.286, iron)
    bounds = [-edge, -4.556, -2.231, 0.415, 4.585, edge]
    for i, (l, r) in enumerate(pairwise(bounds)):
        x = (l + r) / 2
        if i in (2, 4):
            door(x, r - l, 3.956, iron)
            doorway(x, r - l, lead, "coffee" if i == 2 else "office")
        else:
            display(x, r - l, 3.956, iron)
            for u in row(r - l, 2):
                box(x + u, 0.613, 0.277, (r - l) * 0.457, 0.845, 0.268, "453129")
                plane(x + u, 0.672, 0.432, (r - l) * 0.401, 0.673, iron)
                arc(x + u, 0.702, 0.447, 0.228, 0.201, 0.026, cream)
                text("Café Leffe", x + u, 0.527, 0.469, 0.611, 0.123, cream)
                for k in range(4):
                    box(x + u - 0.163 + k * 0.109, 0.691, 0.456, 0.027, 0.194, 0.022, white)
        box(l, 2.387, 0.484, 0.15, 4.906, 0.279, ink)
        box(x, 2.811, 0.486, r - l, 0.122, 0.163, iron)
        arc(x, 3.139, 0.555, min(1.16, (r - l) / 2 - 0.054), 0.799, 0.063, ink)
    box(6.042, 2.808, 0.618, 2.855, 0.461, 0.139, "ece2ce")
    text("Theater Hotel", 6.037, 2.807, 0.697, 2.453, 0.267, ink)
    plane(-1.029, 3.243, 0.606, 5.464, 0.868, "312b28")
    text("Café Leffe", -1.029, 3.252, 0.617, 3.67, 0.536, cream)
    for x in row(w - 0.887, 30):
        disc(x, 4.562, 0.547, 0.042, gold, 7)
    historic(w, h, 5, floors=2, base=4.935, dark=True)
    text("M A J E S T I C", 0, h - 0.573, 0.307, 5.362, 0.347, limestone)
    # The five dormers rise from a single slate mansard.
    box(0, h + 0.803, -1.19, w - 0.096, 1.845, 2.297, "343440")
    for x in row(w - 0.62, 5):
        for y in (5.572, 10.60):
            balcony(x, y, 1.998, 0.315)
        sash(x, h + 0.845, 1.394, 1.43, 2, 0, lead, 0.079)
        arc(x, h + 1.516, 0.181, 0.891, 0.438, 0.137, iron)
    for _, x, z, r, top in plan["stands"][2:4]:
        box(x, 0.338, z, 0.713, 0.822, 0.718, rust)
        box(x, 0.754, z, 0.676, 0.059, 0.695, "382623")
        for i in range(11):
            a = i * 2.39
            y = 0.892 + (top - 1.19) * (i % 4) / 4
            oval(
                x + 0.243 * cos(a),
                y,
                z + 0.224 * sin(a),
                0.218,
                0.278,
                0.215,
                ["4c6636", "62834a", "758f42"][i % 3],
                7,
            )


def jewellery(w, h):
    front(w, h, tile, ink, 1.191, 1.316, head=3.331, post=0.315, frame=iron, masonry=False, view="clothes")
    plane(-0.461, 2.52, 0.392, 0.921, 0.761, ink)
    for i, word in enumerate(("TWICE", "AS", "NICE")):
        text(word, -0.46, 2.717 - i * 0.191, 0.402, 0.622 if i != 1 else 0.275, 0.14, white)
    jewels(-0.653, 2.12, 3)
    box(0, 0.381, 0.472, 3.951, 0.36, 0.076, ink)
    for j, y in enumerate((5.819, 10.223, 14.823)):
        for x in (-0.844, 0.844):
            sash(x, y, 1.207, 2.497, 2, 0, iron)
            if j != 1:
                arc(x, y + 1.179, 0.289, 0.697, 0.589, 0.106, stone)
        box(0, y - 1.534, 0.182, w, 0.152, 0.295, stone)
    balcony(0, 8.802, 3.506, 0.46)
    crest(0, h - 0.218, 2.91, limestone)


def kids(w, h):
    front(w, h, brick, limestone, -0.576, 1.608, head=3.335, post=0.317, frame=iron, view="clothes")
    for x in (-2.093, 1.42, 2.632):
        box(x, 1.908, 0.398, 0.272, 4.145, 0.386, tile)
        for y in (0.188, 3.754):
            box(x, y, 0.398, 0.364, 0.24, 0.455, stone)
    box(-0.577, 3.053, 0.541, 2.342, 0.752, 0.126, ink)
    text("FILOU & FRIENDS", -0.576, 3.049, 0.621, 1.99, 0.276, white)
    box(3.018, 1.578, 0.491, 0.638, 3.17, 0.145, ink)
    for i, x in enumerate((-2.683, -1.741, 0.814, 2.024)):
        col = ["b7523c", "ce983b", "58828c", "5c7359"][i]
        rod((x, 2.853, 0.269), (x, 1.79, 0.269), 0.011, lead)
        for a in sides:
            rod((x, 1.858, 0.269), (x + a * 0.298, 1.723, 0.269), 0.015, oak)
            box(x + a * 0.277, 1.533, 0.252, 0.179, 0.379, 0.124, col, a * 0.301)
            box(x + a * 0.108, 0.717, 0.236, 0.192, 0.656, 0.134, navy)
        box(x, 1.368, 0.232, 0.435, 0.684, 0.195, col)
        disc(x, 1.502, 0.339, 0.122, cream)
        disc(x, 1.502, 0.345, 0.069, oak)
    sash(0, 6.166, 3.743, 2.492, 4, 0, iron)
    arc(0, 7.352, 0.315, 2.043, 0.514, 0.198, limestone)
    for x in (-2.753, 2.753):
        sash(x, 6.039, 0.829, 2.401, 1, 1, iron)
        arc(x, 7.206, 0.315, 0.514, 0.492, 0.113, limestone)
    balcony(0, 4.863, 4.038, 0.246)
    balcony(0, 8.331, w - 0.447, 0.711)
    for x in row(w - 0.912, 4):
        box(x, 8.015, 0.399, 0.269, 0.572, 0.564, tile)
    historic(w, h, 3, floors=2, base=8.386)


def fnac(w, t):
    h = 12.541
    restore(w, t, h, brick)
    front(w, h, brick, iron, 0.087, 2.917, head=3.239, base=4.499, post=0.345, frame=lead, view="office")
    for x in (-0.746, 0.74):
        box(x, 1.62, 0.159, 0.048, 3.14, 0.109, silver)
    arch(w - 0.622, 3.788, 0.54, stone)
    text("fnac", 0.025, 3.801, 0.585, 2.327, 0.473, white)
    plane(-1.899, 1.348, 0.464, 0.923, 1.78, "9ca2a4")
    plane(2.024, 1.856, 0.464, 0.763, 0.589, blue)
    for i in range(5):
        plane(2.024, 2.017 - 0.081 * i, 0.472, 0.528 - i * 0.034, 0.018, white)
    historic(w, h, 3, floors=2, base=4.486)
    balcony(0, 4.669, 2.238, 0.647)
    box(0, h + 0.61, -0.865, w - 0.126, 1.518, 1.796, "41404c")
    for x in sides:
        sash(x * 1.292, h + 0.631, 1.106, 1.095, 2, 0, white, 0.079)


def carved(w, h):
    front(w, h, stone, "897b6a", 0.966, 1.624, base=4.37, frame=lead, masonry=False, view="clothes")
    plane(-1.074, 1.697, 0.433, 3.272, 2.613, "c5bbaa")
    historic(w, h, 3, floors=3, base=4.378)
    balusters(0, 4.37, w - 0.601)
    for y in (6.797, 11.316, 15.791):
        arc(0, y + 1.254, 0.327, 0.891, 0.763, 0.138, limestone)
        disc(0, y + 2.01, 0.336, 0.198, stone)
    balcony(0, 9.082, 2.157, 0.732)
    crest(0, h - 0.172, 3.642, limestone)


def arcade(w, t, store):
    # Three arched bays share a continuous cornice. The middle two
    # shutters occupy a one-storey gap in the simplified building tile.
    h = 47.1875 - (29.124 if store else 29.096)
    restore(w, t, h, brick, 7.978)
    if store:
        front(w, h, brick, stone, 0.744, 1.333, base=4.338, head=3.71, post=0.247, frame=stone, view="clothes")
        arch(w - 0.449, 3.248, 0.83, stone)
        shoes(-0.766, 1.483)
        plane(-0.708, 2.512, 0.514, 1.696, 0.452, lead)
        text("SUSULA", -0.709, 2.516, 0.521, 1.453, 0.271, gold)
        for j, y in enumerate(row(h - 4.431, 3)):
            y += (h + 4.211) / 2
            sash(0, y, 2.061, 2.332, 3, 1, white)
            arc(0, y + 1.171, 0.341, 1.138, 0.32, 0.11, limestone)
            if not j:
                balcony(0, y - 1.181, 2.29, 0.223)
        bow(w, 8.377, 4.693, True)
    else:
        shop(w, h, brick, stone, 3.44, 4.338, 0.18, stone)
        for a in sides:
            x = a * w / 4
            box(x, 1.623, 0.205, w / 2 - 0.224, 3.701, 0.281, ink)
            for i in range(31):
                plane(x, 0.113 + i * 0.105, 0.355, w / 2 - 0.327, 0.074, "38373c" if a == -1 else "323035")
            arc(x, 3.118, 0.557, w / 4 - 0.095, 0.598, 0.128, limestone)
            plane(x, 3.295, 0.54, w / 2 - 0.135, 0.446, iron)
            for k in range(5):
                plane(x + (k - 2) * 0.416, 0.848, 0.38, 0.236, 0.04, lead)
        box(0, 1.856, 0.321, 0.209, 4.334, 0.372, stone)
        historic(w, h, 3, base=4.338)
        balcony(0, 4.833, 1.9, 0.36)
        bow(w, 8.377, 4.693, True)
    for j in range(15):
        y = 4.576 + j * 0.897
        plane(0, y, 0.145, w, 0.084, limestone)
    box(0, 4.193, 0.335, w, 0.161, 0.516, stone)


def chocolates(w, h):
    front(w, h, "aa644d", lead, 0.104, 1.799, head=3.189, base=4.228, post=0.515, frame=silver)
    ribbon(w, h, 3, 5)
    box(0, 3.895, 0.489, w, 0.146, 0.947, lead)
    canvas(-0.17, w - 0.906, 2.238, 2.904, blue)
    text("Leonidas", -0.173, 2.811, 2.254, 1.957, 0.143, white)
    for a in sides:
        x = a * 1.869
        box(x, 0.502, 0.257, 1.533, 0.569, 0.336, oak)
        for j in range(3):
            y = 0.792 + j * 0.309
            box(x, y, 0.268, 1.554, 0.027, 0.342, gold)
            for i, u in enumerate(row(1.46, 4)):
                box(x + u, y + 0.116, 0.28, 0.317, 0.196, 0.185, ["744638", cream, blue, red][(i + j) % 4])
                plane(x + u, y + 0.117, 0.381, 0.035, 0.198, gold)
    _, x, z, r, h = plan["stands"][4]
    turned(x, 0, z, [(-0.12, r), (0.063, r), (0.14, 0.109)], lead)
    turned(x, 0.117, z, [(0, 0.045), (0.686, 0.239), (0.721, 0.242)], "c98142", 16)
    for i in range(14):
        a = i * pi / 7
        rod(
            (x + 0.05 * cos(a), 0.148, z + 0.05 * sin(a)),
            (x + 0.239 * cos(a + 0.475), 0.83, z + 0.239 * sin(a + 0.475)),
            0.012,
            gold,
            5,
        )
    for u, y, v, c in [
        (-0.126, 0.905, 0.085, "cd8883"),
        (0.12, 0.923, 0.063, "e5ac4e"),
        (0.012, 1.105, -0.069, cream),
    ]:
        oval(x + u, y, z + v, 0.185, 0.182, 0.186, c, 10)
    _, x, z, r, h = plan["stands"][5]
    for a in sides:
        rod((x, -0.06, z + a * 0.217), (x, h, z), 0.046, iron)
    box(x, 0.672, z, 0.482, 0.996, 0.128, blue)
    for i in range(5):
        plane(x, 0.866 - i * 0.114, z + 0.07, 0.301, 0.02, cream)


if __name__ == "__main__":
    builders = (
        service,
        lambda w, h: portobello(w, h, True),
        lambda w, h: portobello(w, h, False),
        hotel,
        jewellery,
        kids,
        fnac,
        carved,
        lambda w, h: arcade(w, h, True),
        lambda w, h: arcade(w, h, False),
        chocolates,
    )
    for build, (_, _, a, b, u, d, grade, top) in zip(builders, plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("BondTheatre")
