"""Both sides of the west end of Bondgenotenlaan, including the two units at 13."""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod
from diest_coffee import doorway
from diest_fashion import cream, window_model
from diest_junction import canvas, products
from diest_salon import panes, shop
from diest_spar import balcony, brick, gold, green, oak, red, stone, tile, white
from diest_west import (
    arc,
    bottles,
    bow,
    crest,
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

plan = json.loads((here.parents[2] / "shared/bondWest.json").read_text())
sides = (-1, 1)


def front(w, h, wall, band, door, span, *, head=3.12, base=4.07, post=0.28, frame=iron, masonry=True, view="coffee"):
    edge = shop(w, h, wall, band, head, base, post, frame, masonry)
    panes(edge, door, span, head, frame)
    doorway(door, span, lead, view)


def ribbon(w, h, n, count=4):
    for y in row(h - 4.24, n):
        sash(0, (h + 4.07) / 2 + y, w - 1.11, 1.836, count, 0, white)


def darza(w, h):
    front(w, h, "735d4d", iron, -0.75, 1.38, post=0.19)
    ribbon(w, h, 4)
    box(0, 4, 0.397, w, 0.126, 0.747, iron)
    text("DARZA", 0, 3.546, 0.548, 2.139, 0.421, gold)
    for x in (-1.84, 0.646, 1.592):
        rod((x, 3, 0.268), (x, 2.28, 0.268), 0.012, iron, 5)
        oval(x, 2.233, 0.268, 0.127, 0.1, 0.127, "ffce74", 8)
    box(1.026, 0.621, 0.255, 1.968, 0.844, 0.334, oak)
    for x in row(1.927, 17):
        plane(1.026 + x, 0.624, 0.431, 0.033, 0.83, "603526")
    box(1.026, 1.06, 0.269, 2.063, 0.089, 0.362, cream)
    for i, c in enumerate(["af5828", "d09952", "779440", "a72e24"]):
        x = 0.327 + i * 0.469
        for u in row(0.293, 4):
            oval(x + u, 1.166, 0.259, 0.062, 0.07, 0.07, c, 7)
        box(x, 1.117, 0.284, 0.396, 0.082, 0.243, iron)
    plane(-1.833, 1.41, 0.379, 0.598, 1.088, green)
    for i in range(7):
        plane(-1.84, 1.737 - i * 0.109, 0.384, 0.415 if i % 2 else 0.345, 0.024, white)


def cash(w, h):
    front(w, h, "905646", iron, -0.42, 1.92, post=0.417, view="office")
    ribbon(w, h, 3, 6)
    balcony(0, 8.314, w - 1.024, 0.353, silver)
    box(0, 4, 0.397, w, 0.126, 0.747, iron)
    box(0.11, 3.576, 0.566, 3.583, 0.556, 0.112, "1e2d43")
    plane(0.11, 3.323, 0.629, 3.534, 0.029, gold)
    for x, y, c in [(-1.288, 3.539, "3776b5"), (-1.141, 3.62, gold)]:
        box(x, y, 0.644, 0.207, 0.091, 0.022, c, 0.307)
    text("Bancontact", 0.29, 3.573, 0.642, 2.373, 0.261, white)
    for x in (-2.192, 1.204, 2.351):
        box(x, 1.06, 0.253, 0.853, 1.71, 0.288, lead)
        plane(x, 1.411, 0.404, 0.634, 0.466, iron)
        plane(x, 1.407, 0.411, 0.527, 0.372, "5892a9")
        for y in (1.079, 0.789):
            box(x, y, 0.423, 0.433, 0.051, 0.041, ink)
        plane(x, 0.996, 0.449, 0.19, 0.021, "8cb462")


def arch(w, start, rise, col):
    # A stone spandrel closes the corners above the bowed shop lintel.
    pts = []
    for i in range(25):
        a = pi * i / 24
        x = w / 2 * cos(a)
        pts.extend([(x, start + rise * sin(a), 0.544), (x, start + rise + 0.09, 0.544)])
    add(pts, [(i, i + 1, i + 3, i + 2) for i in range(0, 48, 2)], col)
    arc(0, start, 0.552, w / 2, rise, 0.093, lead)


def carved(w, h, oriel):
    crest(0, h - 0.142, w * 0.826, limestone)
    for sign in sides:
        x = sign * (w / 2 - 0.236)
        box(x, (h + 4) / 2, 0.18, 0.357, h - 4, 0.241, limestone)
        for j in range(29):
            plane(x, 4.228 + j * 0.422, 0.306, 0.351, 0.019, stone)
    step = (h - 4.346) / 3
    for j in range(3):
        base = 4.194 + j * step
        box(0, base, 0.26, w, 0.186, 0.388, limestone)
        if j == 0 and oriel:
            bow(w, base, step, True)
            for x in (-2.217, 2.217):
                sash(x, base + step * 0.51, 0.544, 2.754, 1, 1, white)
            continue
        if j == 0:
            arc(0, base + 1.715, 0.333, w * 0.401, 1.746, 0.164, limestone)
        for x in row(w - 0.827, 3):
            y = base + step * 0.51
            sash(x, y, 1.187, 2.495, 2, 2, white)
            arc(x, y + 1.247, 0.317, 0.653, 0.31, 0.11, limestone)
            disc(x, y + 1.59, 0.334, 0.121, stone)
        if j == 1:
            balcony(0, base + 0.199, 2.048 if oriel else w - 0.912, 0.675)
            for x in (-0.726, 0.726):
                box(x, base - 0.12, 0.527, 0.146, 0.493, 0.438, limestone)


def salon(w, h):
    front(w, h, tile, stone, 0.15, 1.438, post=0.467, frame=lead, masonry=False, view="office")
    arch(w - 0.807, 2.954, 1.006, stone)
    plane(0, 3.411, 0.573, 3.693, 0.607, ink)
    text("DIRK DE WITTE", 0, 3.469, 0.589, 3.224, 0.226, white)
    text("KAPPERS", 0, 3.257, 0.589, 1.113, 0.09, white)
    bottles(1.712, 1.274)
    box(-1.59, 1.542, 0.235, 1.278, 1.822, 0.095, lead)
    plane(-1.59, 1.56, 0.292, 1.155, 1.706, "a6bac5")
    box(-1.59, 0.501, 0.328, 0.078, 0.587, 0.076, silver)
    box(-1.59, 0.818, 0.327, 0.764, 0.171, 0.207, ink)
    box(-1.59, 1.079, 0.409, 0.695, 0.461, 0.11, iron)
    carved(w, h, True)


def fashion(w, h):
    front(w, h, "ddcfb3", ink, 1.67, 1.496, post=0.355, masonry=False, view="clothes")
    text("MARCO BELLINI", 0, 3.568, 0.548, 3.522, 0.299, gold)
    for x, c in [(-1.978, cream), (-0.899, "d5906f"), (0.113, "768979")]:
        window_model(x, 0.247, c, "473731", x < 0)
    carved(w, h, False)


def tattoo(w, h):
    front(w, h, "935944", iron, -0.08, 1.565, head=3.032, base=4.265, post=0.36, view="office")
    ribbon(w, h, 4, 6)
    for x in row(w - 0.512, 4):
        box(x, 11.204, 0.197, 0.16, 13.868, 0.185, limestone)
    balcony(0, 7.912, w - 0.68, 0.548)
    text("HELL", -0.83, 3.664, 0.549, 1.891, 0.46, gold)
    text("TATTOO", 1.059, 3.664, 0.549, 1.558, 0.223, gold)
    text("PIERCING", 2.587, 3.664, 0.549, 1.027, 0.179, gold)
    for a in sides:
        x = a * 1.942
        plane(x, 1.487, 0.306, 1.607, 2.351, "24202b")
        # A compass rose with alternating long and short points.
        for j in range(16):
            t = pi * j / 8
            r = 0.637 if j % 2 == 0 else 0.384
            add(
                [
                    (x + 0.14 * cos(t - 0.26), 1.626 + 0.14 * sin(t - 0.26), 0.345),
                    (x + r * cos(t), 1.626 + r * sin(t), 0.345),
                    (x + 0.14 * cos(t + 0.26), 1.626 + 0.14 * sin(t + 0.26), 0.345),
                ],
                [(0, 1, 2)],
                gold if j % 2 == 0 else cream,
            )
        disc(x, 1.626, 0.353, 0.152, red)
        disc(x, 1.626, 0.354, 0.085, gold)
        text("HELL", x, 0.697, 0.41, 0.758, 0.218, white)


def classic(w, h, *, whitewall=False):
    for j, y in enumerate(row(h - 4.244, 3)):
        centre = (h + 4.244) / 2 + y
        for x in row(w - 0.474, 3):
            sash(x, centre, 1.271, 2.547, 2, 1, white)
            if not whitewall:
                arc(x, centre + 1.273, 0.274, 0.763, 0.182, 0.128, "724430")
                box(x, centre + 1.421, 0.282, 0.192, 0.28, 0.134, limestone)
            else:
                box(x, centre + 1.427, 0.197, 1.721, 0.13, 0.172, limestone)
                for a in sides:
                    box(x + a * 0.721, centre, 0.177, 0.085, 2.748, 0.082, limestone)
        box(0, centre - 1.534, 0.137, w, 0.118, 0.181, limestone)
        if j == 1:
            balcony(0, centre - 1.395, 2.289, 0.655)
            for x in (-0.818, 0.818):
                box(x, centre - 1.726, 0.416, 0.184, 0.539, 0.443, stone)


def betty(w, h):
    front(w, h, "995841", stone, 1.976, 1.281, base=4.491, frame=lead, post=0.317)
    classic(w, h)
    box(0, 3.806, 0.558, w - 0.865, 0.672, 0.142, cream)
    for a in sides:
        disc(a * 2.965, 3.807, 0.636, 0.33, cream)
        disc(a * 2.965, 3.807, 0.641, 0.112, oak)
        disc(a * 2.965, 3.807, 0.647, 0.077, cream)
    text("Brown Betty", 0, 3.808, 0.644, 2.684, 0.366, "412626")
    text("IN LOVE WITH TEA", -2.118, 3.816, 0.647, 1.206, 0.116, lead)
    text("IN LOVE WITH TASTE", 2.118, 3.816, 0.647, 1.206, 0.116, lead)
    products(-2.218, 1.551)
    # Coloured tea tins below the hanging cups.
    for j in range(3):
        y = 0.397 + j * 0.471
        box(-0.048, y, 0.235, 2.57, 0.082, 0.351, oak)
        for i, x in enumerate(row(2.435, 7)):
            col = [green, "ce6142", "476589", gold][(i + j) % 4]
            box(x, y + 0.189, 0.251, 0.293, 0.276, 0.233, col)
            box(x, y + 0.343, 0.251, 0.314, 0.039, 0.249, gold)
            plane(x, y + 0.198, 0.382, 0.154, 0.103, white)
    for x in row(2.445, 4):
        rod((x, 2.953, 0.293), (x, 2.259, 0.293), 0.008, lead, 5)
        oval(x, 2.246, 0.297, 0.143, 0.098, 0.105, white, 9)
        disc(x + 0.138, 2.27, 0.297, 0.068, cream)
        disc(x + 0.138, 2.27, 0.302, 0.038, lead)


def damp(w, h):
    front(w, h, white, lead, 0.59, 1.423, frame=stone, masonry=False, view="office")
    classic(w, h, whitewall=True)
    text("DAMPSHOP", 0, 3.671, 0.554, 3.632, 0.374, white)
    text("LEUVEN", 0, 3.286, 0.554, 1.279, 0.123, cream)
    for x, span in ((-1.49, 2.691), (2.093, 1.403)):
        box(x, 1.482, 0.294, span, 2.507, 0.097, "6b7779")
        for u in row(span, 4):
            plane(x + u, 1.469, 0.349, span / 4 - 0.039, 2.392, "858d90")
        plane(x, 1.046, 0.36, span, 0.097, white)
    disc(-1.499, 1.116, 0.363, 0.357, white)
    disc(-1.499, 1.116, 0.366, 0.217, iron)
    text("D", -1.499, 1.116, 0.374, 0.219, 0.262, white)


def atlantic(w, h, chocolate):
    band = white if chocolate else ink
    door = 0.65 if chocolate else 1.57
    front(w, h, brick, band, door, 1.56, head=3.199, base=4.239, frame=stone, view="coffee")
    # The upper row crosses the party wall. A narrow stair light
    # follows the chamfer above the Atlantic Building entrance.
    for y in row(h - 4.58, 4):
        y += (h + 4.58) / 2
        if chocolate:
            sash(-2.078, y, 0.928, 1.232, 1, 0, cream)
            sash(0.866, y, 3.008, 1.871, 3, 0, cream)
        else:
            sash(-0.453, y, 3.748, 1.871, 3, 0, cream)
    plane(0, 5.023, 0.159, w, 1.946, stone)
    if chocolate:
        text("NEUHAUS", 0, 3.738, 0.558, 3.589, 0.431, "905332")
        plane(0, 5.055, 0.178, w - 0.329, 1.521, tile)
        text("NEUHAUS", 0, 5.134, 0.19, 2.564, 0.376, "986035")
        for x, span in ((-1.559, 2.62), (2.159, 1.376)):
            box(x, 0.493, 0.264, span, 0.566, 0.365, cream)
            for j in range(3):
                y = 0.788 + j * 0.219
                for i, u in enumerate(row(span * 0.922, round(span / 0.479) - j)):
                    col = [gold, "693735", "ac4146", cream][(i + j) % 4]
                    box(x + u, y + 0.098, 0.264, 0.431, 0.184, 0.248, col)
                    plane(x + u, y + 0.099, 0.394, 0.038, 0.187, white)
                    plane(x + u, y + 0.109, 0.397, 0.436, 0.027, white)
            box(x, 2.235, 0.262, span, 0.049, 0.309, oak)
            for u in row(span - 0.159, round(span / 0.451)):
                box(x + u, 2.388, 0.265, 0.321, 0.254, 0.177, "70362b")
                plane(x + u, 2.394, 0.362, 0.258, 0.047, gold)
    else:
        text("Oh Fresh", 0, 3.791, 0.551, 2.319, 0.423, white)
        text("JUICE   &   TEA", 0, 3.369, 0.551, 1.74, 0.116, white)
        sash(0, 5.044, w - 1.243, 1.398, 4, 0, iron)
        canvas(0, w - 0.464, 1.129, 3.165, ink)
        box(-1.052, 0.563, 0.241, 3.572, 0.662, 0.324, white)
        for j, u in enumerate(row(3.43, 8)):
            x = u - 1.039
            box(x, 1.047, 0.31, 0.215, 0.305, 0.212, ["dd965e", "f7e5cd", "ce5c68", "96ac5e"][j % 4])
            box(x, 1.212, 0.301, 0.235, 0.047, 0.224, white)
            rod((x, 1.21, 0.296), (x + 0.039, 1.4, 0.29), 0.014, iron, 6)


def books(w, h):
    front(w, h, limestone, red, 0.96, 1.516, head=3, base=3.611, post=0.399, frame=lead, masonry=False, view="office")
    plane(0, 3.494, 0.541, w - 0.676, 0.173, "153982")
    text("BoekenVoordeel", 0, 3.239, 0.554, 3.624, 0.252, white)
    sash(0, 4.418, w - 1.05, 1.599, 4, 0, iron)
    arch(w - 0.615, 3.93, 1.227, limestone)
    canvas(0, w - 0.665, 1.778, 3.592, "edd4b3")
    for x, span in ((-1.421, 2.727), (2.357, 1.043)):
        for j in range(4):
            y = 0.294 + j * 0.466
            box(x, y, 0.27, span, 0.073, 0.354, red)
            for i, u in enumerate(row(span - 0.081, round(span / 0.303))):
                col = ["a03838", "285e7c", gold, "598778", cream, "493550"][(i + j * 2) % 6]
                box(x + u, y + 0.233, 0.296, 0.251, 0.349, 0.107, col)
                plane(x + u, y + 0.31, 0.357, 0.199, 0.043, white)
                disc(x + u, y + 0.174, 0.356, 0.066, red if i % 2 else gold, 7)
    for j, y in enumerate((7.504, 11.092, 14.555)):
        for x in row(w - 0.681, 3):
            sash(x, y, 1.428, 2.226, 2, 1, cream)
            box(x, y + 1.267, 0.236, 1.773, 0.172, 0.289, stone)
        if j == 1:
            balcony(0, y - 1.238, w - 0.735, 0.746, stone)
            for x in row(w - 0.98, 4):
                box(x, y - 1.739, 0.414, 0.237, 0.899, 0.496, stone)
    crest(0, h - 0.136, 3.44, limestone)


if __name__ == "__main__":
    builders = (
        darza,
        cash,
        salon,
        fashion,
        tattoo,
        betty,
        damp,
        lambda w, h: atlantic(w, h, True),
        lambda w, h: atlantic(w, h, False),
        books,
    )
    for build, (_, _, a, b, u, d, grade, top) in zip(builders, plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("BondWest")
