"""Bondgenotenlaan, from the hearing centre to the shops beyond Vital Decosterstraat.

The plan follows the wall ends in the tile. Short diagonal faces at the
crossing have their own frames so that the entrances face the pavement.
"""

import json
import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import box, move, rod, turned, vertices
from bond_theatre import historic
from bond_west import front, sides
from diest_coffee import doorway
from diest_fashion import arch_head, cream, display, door, navy, window_model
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
    watch,
)

plan = json.loads((here.parents[2] / "shared/bondCrossing.json").read_text())
forest = "123927"
leaf = "55d568"
coral = "db4a1b"
blue = "1f3050"


def hearing(w, h, entry):
    # The side door belongs to the building and is separate from Lapperre.
    edge = shop(w, 4.035, limestone, cream, 3.246, 4.012, 0.354, stone, False)
    right = edge - 1.355 if entry else edge
    if entry:
        door(-1.785, 1.236, 3.246, cream)
        doorway(-1.785, 1.236, stone, "office")
        display(-2.732, 0.639, 3.246, cream, True)
        display((right - 1.167) / 2, right + 1.167, 3.246, cream, True)
        box(right + 0.239, 1.437, 0.321, 0.462, 3.748, 0.524, cream)
        box(edge - 0.45, 1.473, 0.278, 0.908, 3.512, 0.34, cream)
        for y in (0.644, 1.981):
            plane(edge - 0.45, y, 0.454, 0.707, 1.12, stone)
            plane(edge - 0.45, y, 0.459, 0.638, 1.041, tile)
        plane(edge - 0.45, 2.935, 0.464, 0.769, 0.471, lead)
        box(edge - 0.45, 1.006, 0.478, 0.318, 0.041, 0.045, iron)
        box(edge - 0.775, 1.365, 0.497, 0.042, 0.212, 0.056, ink)
    else:
        display(0, edge * 2, 3.246, cream, True)
    cx = (right - edge) / 2
    for side in sides:
        x = side * (w / 2 - 0.16)
        box(x, 0.305, 0.491, 0.328, 1.153, 0.212, lead)
        for i in range(6):
            plane(x, 0.921 + i * 0.586, 0.599, 0.326, 0.029, stone)
    text("Lapperre", cx - 0.208, 3.557, 0.59, 1.944, 0.336, white)
    disc(cx + 0.943, 3.612, 0.593, 0.228, leaf, 24)
    text("!", cx + 0.943, 3.613, 0.604, 0.097, 0.264, cream)
    text("world of hearing", cx + 0.436, 3.312, 0.595, 1.263, 0.113, white)
    # Wire-thin green vinyl loops and a ribbed reception counter behind the pane.
    mid = 0.304 if entry else 0.013
    for a0, b0, r, angle in ((mid - 0.272, 2.317, 1.433, 0.66), (mid + 0.62, 1.559, 1.013, -0.356)):
        pts = []
        for i in range(41):
            a = i * pi / 20
            u = r * cos(a)
            v = 0.566 * sin(a)
            pts.append((a0 + u * cos(angle) - v * sin(angle), b0 + v * cos(angle) + u * sin(angle), 0.524))
        for a, b in pairwise(pts):
            if all(abs(p[0]) < 1.587 and p[1] < 3.183 for p in (a, b)):
                rod(a, b, 0.009, leaf, 4)
    plane(mid, 0.27, 0.537, 2.669, 0.228, forest)
    text("Lapperre", mid + 0.773, 0.271, 0.545, 0.663, 0.137, white)
    box(mid, 0.686, 0.251, 1.668, 0.887, 0.234, oak)
    for x in row(1.63, 19):
        box(mid + x, 0.667, 0.391, 0.038, 0.851, 0.037, "c19664")
    box(mid, 1.15, 0.269, 1.783, 0.067, 0.335, cream)
    box(mid + 0.19, 1.355, 0.248, 0.48, 0.314, 0.048, lead)
    # Round projecting signs at opposite ends of the shop.
    x = w / 2 - 0.115 if entry else -w / 2 + 0.096
    box(x, 3.672, 0.728, 0.068, 0.084, 0.584, silver)
    start = len(vertices)
    turned(0, 0, 0, [(-0.056, 0.304), (0.056, 0.304)], white, 24)
    # The sign is upright and reads from either approach.
    for i in range(start, len(vertices)):
        a, b, c = vertices[i]
        vertices[i] = (x + c, b - 1.181, a + 3.696)
    for a in sides:
        start = len(vertices)
        text("Lapperre", x + 0.06 * a, 3.696, 1.181, 0.427, 0.088, forest, a * pi / 2)
        disc(0.239, 0, 0.003, 0.035, leaf)
        move(start, x + 0.06 * a, 3.696, 1.181, a * pi / 2)


def keys(w, h):
    edge = shop(w, 3.897, "c8bba7", limestone, 3.164, 3.878, 0.291, stone, False)
    box(-2.344, 1.793, 0.302, 1.235, 3.732, 0.387, cream)
    arc(-2.343, 3.244, 0.513, 0.614, 0.483, 0.121, stone)
    plane(-2.344, 1.563, 0.502, 1.008, 2.754, tile)
    box(-2.74, 1.156, 0.517, 0.059, 0.391, 0.047, lead)
    box(-1.557, 1.889, 0.353, 0.311, 4.158, 0.477, stone)
    display(-0.763, 1.254, 3.164, white, True)
    door(0.692, 1.646, 3.164, white)
    doorway(0.692, 1.646, blue, "office")
    display((edge + 1.515) / 2, edge - 1.515, 3.164, white)
    jewels(-0.746, 1.023, 2)
    plane(0.851, 3.467, 0.545, 4.481, 0.62, blue)
    text("MISTER MINIT", 1.118, 3.561, 0.552, 2.817, 0.311, white)
    text("Quality service since 1957", 1.118, 3.317, 0.553, 2.29, 0.116, cream)
    disc(-0.84, 3.501, 0.554, 0.165, gold)
    for i, col in enumerate((coral, "82472d", "277daa")):
        y = 2.546 - i * 0.819
        plane(2.346, y, 0.516, 1.064, 0.805, white)
        plane(2.346, y, 0.525, 0.937, 0.714, col)
    disc(2.152, 2.552, 0.533, 0.149, cream)
    disc(2.152, 2.552, 0.539, 0.072, coral)
    box(2.437, 2.55, 0.534, 0.369, 0.073, 0.016, white)
    for x in (2.482, 2.551):
        box(x, 2.497, 0.539, 0.038, 0.106, 0.017, cream)
    box(2.32, 1.68, 0.542, 0.576, 0.103, 0.015, cream, -0.45)
    box(2.169, 1.846, 0.541, 0.287, 0.176, 0.022, cream, -0.45)
    watch(2.35, 0.916, 0.549, 0.179, white)
    _, x, z, _, top = plan["stands"][0]
    box(x, 0.031, z, 0.538, 0.117, 0.415, silver)
    box(x, top / 2, z, 0.537, top, 0.072, lead)
    plane(x, 0.764, z + 0.044, 0.454, 0.795, cream)
    text("MINIT", x, 0.992, z + 0.056, 0.359, 0.116, blue)
    for j in range(4):
        plane(x, 0.765 - 0.089 * j, z + 0.057, 0.29, 0.034, iron)


def bank(w, h, corner):
    # A two-storey base with dark aggregate cladding. Fluted panels and
    # deep, pale piers continue around the clipped corner of the bank.
    shop(w, h, "ccbfaa", limestone, 5.936, 6.17, 0.142, stone, False)
    if corner:
        display(0, w - 0.282, 5.936, lead)
        for y in (1.937, 4.283):
            plane(0, y, 0.532, w - 0.264, 3.497, limestone)
        plane(0, 1.178, 0.538, w - 0.268, 2.73, "765d4e")
        plane(0, 3.417, 0.548, 0.78, 0.834, coral)
        text("ING", 0, 3.436, 0.551, 0.69, 0.266, cream)
    else:
        for x, span in ((-4.878, 0.767), (-0.168, 0.689), (2.925, 3.321)):
            display(x, span, 5.936, ink)
            for u in row(span, 3):
                box(x + u, 2.987, 0.507, 0.064, 6.026, 0.082, iron)
            box(x, 3.599, 0.512, span, 0.747, 0.106, "675746")
            for u in row(span, round(span / 0.164)):
                box(x + u, 3.599, 0.595, 0.058, 0.667, 0.106, "998571")
        door(-2.36, 2.666, 3.536, iron)
        doorway(-2.36, 2.666, "704d35", "office")
        sash(-2.36, 4.782, 2.593, 2.051, 3, 0, lead)
        box(-2.36, 3.294, 0.441, 2.824, 0.825, 0.247, coral)
        text("ING", -2.718, 3.326, 0.593, 1.194, 0.491, ink)
        disc(-1.635, 3.295, 0.581, 0.217, "fbcc80")
        box(-2.36, 3.846, 1.199, 3.051, 0.083, 2.092, coral)
        for x in [-3.822, -0.904]:
            rod((x, 3.869, 2.193), (x, 4.763, 0.267), 0.021, iron)
        plane(2.915, 1.968, 0.36, 2.756, 2.714, "322d29")
        for a in sides:
            box(2.91 + a * 0.888, 0.879, 0.393, 0.896, 1.468, 0.137, lead)
            box(2.91 + a * 0.888, 1.839, 0.398, 0.554, 0.536, 0.096, coral)
    for x, span in ([(0, w - 0.227)] if corner else [(-2.76, 2.063), (0.088, 1.08), (2.936, 2.688)]):
        for j in range(4):
            y = 7.981 + j * (h - 6.546) / 4
            sash(x, y, span - 0.151, 2.053, 2, 0, iron, 0.302)
            for u in row(span, round(span / 0.158)):
                box(x + u, y - 1.423, 0.391, 0.074, 0.651, 0.154, "594c42")
            box(x, y - 1.942, 0.33, span, 0.227, 0.332, stone)
    if not corner:
        for x, size in [(-4.088, 0.919), (-0.759, 0.701), (0.804, 0.958), (5, 0.941)]:
            box(x, h / 2, 0.424, size, h, 0.588, limestone)
            box(x, 1.01, 0.471, size + 0.043, 2.969, 0.637, "756057")
            box(x, (h + 6.151) / 2, 0.566, size + 0.066, h - 6.151, 0.718, "ddd1bd")
            for j in range(17):
                plane(x, 2.713 + 0.998 * j, 0.931, size, 0.024, stone)
        box(4.979, 12.933, 0.948, 0.815, 3.865, 0.079, coral)
        text("ING", 4.978, 13.191, 1.011, 0.738, 0.308, white)


def buffalini(w, h, side):
    base = 4.557
    edge = shop(w, h, brick, limestone, 4.114, base, 0.22, limestone)
    if side == "corner":
        door(0, edge * 2, 4.114, stone)
        doorway(0, edge * 2, oak, "clothes")
        arc(0, 3.519, 0.631, 0.846, 0.439, 0.132, stone)
        balusters(0, 4.188, w - 0.192, 0.682)
        for a in sides:
            for y in (0.233, 3.31, 4.024):
                box(a * (w / 2 - 0.157), y, 0.448, 0.437, 0.206, 0.589, limestone)
        text("40", 0.999, 1.601, 0.625, 0.245, 0.173, lead)
    else:
        n = 3 if side == "front" else 1
        for x in row(edge * 2, n):
            span = edge * 2 / n
            display(x, span, 4.114, stone, True)
            shoes(x, span - 0.495)
            arch_head(x, span - 0.237, 3.098, 0.912, 4.131, limestone)
            for a in sides:
                box(x + a * (span / 2 - 0.084), 1.585, 0.413, 0.18, 3.601, 0.339, limestone)
            text("BUFFALINI", x, 2.971, 0.535, 2.087, 0.208, gold)
            for u in (-0.613, 0.613):
                plane(x + u, 2.081, 0.485, 0.512, 0.234, red)
                text("SALE", x + u, 2.081, 0.491, 0.424, 0.129, cream)
        if side == "front":
            canvas(0, w - 0.589, 2.163, 3.121, "e1d8cb")
            for j in range(5):
                box(-w / 2 + 0.799, 3.658 + j * 0.133, 0.872, 1.435, 0.128, 0.097, ink)
            for j in range(5):
                plane(-w / 2 + 0.799, 3.651 + j * 0.133, 0.929, 0.831, 0.027, cream)
            box(-w / 2 + 0.251, 3.761, 0.848, 0.071, 1.084, 0.093, lead)
    n = 4 if side == "front" else 1
    for j in range(2):
        y = base + 2.041 + 4.519 * j
        for x in row(w - 0.264, n):
            span = min(2.081, (w - 0.422) / n * 0.747)
            sash(x, y, span, 2.708, 2, 2, cream)
            if j:
                arc(x, y + 1.342, 0.297, span / 2 + 0.074, 0.429, 0.117, limestone)
        for dy in (-1.884, 1.811):
            box(0, y + dy, 0.168, w, 0.122, 0.212, tile)
    if side == "corner" or side == "front":
        crest(0, h - 0.291, min(w, 4.324), brick)
    if side == "front":
        for x in [-3.491, 3.491]:
            box(x, h + 0.37, -0.349, 1.781, 1.391, 0.8, stone)
            sash(x, h + 0.421, 1.072, 0.894, 2, 0, white, 0.112)


def george(w, h, entry):
    edge = shop(w, h, "a3543d", limestone, 3.217, 4.349, 0.263, limestone)
    if entry:
        door(0, 2 * edge, 3.217, iron)
        doorway(0, 2 * edge, lead, "office")
        box(0, 3.773, 0.558, 1.186, 1.161, 0.171, "282327")
        text("G", 0, 3.934, 0.65, 0.718, 0.644, cream)
        text("GEORGE", 0, 3.474, 0.65, 0.87, 0.153, white)
        for a in sides:
            x = a * (w / 2 - 0.127)
            box(x, 2.043, 0.587, 0.124, 0.442, 0.167, iron)
            plane(x, 2.039, 0.675, 0.095, 0.264, "f7d491")
    else:
        for x in row(edge * 2, 2):
            display(x, edge, 3.217, lead, True)
            canvas(x, edge - 0.147, 1.671, 2.889, "f5efdf")
            text("GEORGE", x, 2.802, 1.699, 0.611, 0.095, lead)
            box(x, 0.544, 0.24, edge - 0.22, 0.885, 0.36, oak)
            jewels(x, edge - 0.337, 2)
            for j, u in enumerate(row(edge - 0.694, 4)):
                box(x + u, 1.287, 0.256, 0.492, 0.453, 0.237, [cream, lead][j % 2])
                watch(x + u, 1.265, 0.385, 0.121, gold)
        box(0, 1.822, 0.452, 0.185, 4.012, 0.342, limestone)
    for j in range(2):
        y = 6.294 + j * 4.316
        for x in row(w - 0.528, 1 if entry else 2):
            sash(x, y, 1.415 if entry else 1.777, 2.546, 2, 0, white)
            if entry:
                box(0, y - 1.397, 0.398, w - 0.053, 0.218, 0.647, stone)
                balusters(0, y - 1.34, w - 0.183, 0.675)
            else:
                balcony(x, y - 1.35, 1.973, 0.21)
        for a in sides:
            for k in range(5):
                box(a * (w / 2 - 0.228), y - 1.632 + k * 0.793, 0.182, 0.479, 0.341, 0.203, tile)
        for dy in (-1.783, 1.492):
            box(0, y + dy, 0.17, w, 0.201, 0.198, limestone)
    if entry:
        crest(0, h - 0.241, 2.385, limestone)
    else:
        box(0, h + 0.436, -0.826, w - 0.137, 1.298, 1.755, "37434e")
        for a in sides:
            sash(a * 1.669, h + 0.482, 1.145, 0.978, 2, 0, white, 0.153)


def outfits(xs):
    for i, x in enumerate(xs):
        window_model(x, 0.21, ["916347", cream, navy, "5c7d68"][i % 4], navy, i % 2 == 0)


def menswear(w, t):
    h = 13.425
    restore(w, t, h, limestone)
    front(
        w,
        h,
        limestone,
        ink,
        -0.062,
        1.943,
        base=4.37,
        head=3.502,
        post=0.337,
        frame=iron,
        masonry=False,
        view="clothes",
    )
    text("DAN JOHN", 0, 3.939, 0.569, 3.126, 0.396, cream)
    outfits([-2.461, -1.543, 1.491, 2.415])
    for y in [6.481, 10.692]:
        for x in row(w - 0.56, 3):
            sash(x, y, 1.461, 2.392, 2, 1, white)
            arc(x, y + 1.134, 0.304, 0.796, 0.506, 0.139, stone)
        box(0, y - 1.926, 0.318, w, 0.114, 0.571, stone)
    bow(w, 4.591, 4.23, True)
    balusters(0, 8.925, w - 0.673)
    balusters(0, h - 0.207, w - 0.233)


def twin(w, t, entry):
    # A single shop occupied 46 and 48 in the dated view. The entrance
    # returns on the right, where the original pin had placed River Woods.
    h = 14.885 if entry else 14.812
    restore(w, t, h, brick, 5.392)
    if entry:
        front(w, h, brick, limestone, 1.832, 1.67, base=4.213, head=3.722, post=0.299, frame=stone, view="clothes")
    else:
        edge = shop(w, h, brick, limestone, 3.722, 4.213, 0.327, stone)
        display(0, 2 * edge, 3.722, stone, True)
    center = -0.976 if entry else 0
    span = 3.766 if entry else w - 0.671
    for x in row(span, round(span / 0.634)):
        box(x + center, 3.324, 0.517, 0.049, 0.847, 0.069, cream)
    box(center, 2.948, 0.534, span, 0.06, 0.076, white)
    for u in row(span - 0.231, 2 if entry else 3):
        x = u + center
        plane(x, 1.698, 0.428, 1.303, 1.225, "cd6e38")
        for j in range(4):
            plane(x, 1.767 - 0.148 * j, 0.438, 1.08 - 0.084 * j, 0.078, ink)
    for y in [6.556, 10.946]:
        for x in row(w - 0.754, 2):
            sash(x, y, 2.193, 2.434, 2, 1, white)
            if y > 9:
                arc(x, y + 1.122, 0.317, 1.184, 0.426, 0.11, limestone)
                balusters(x, y - 1.221, 2.354, 0.478)
            else:
                balcony(x, y - 1.276, 2.367, 0.224)
        box(0, y - 1.793, 0.217, w, 0.138, 0.244, limestone)
    crest(0, h - 0.396, w * 0.765, brick)
    sash(0, h + 0.245, 1.421, 1.428, 2, 0, cream, 0.229)


def river(w, h):
    front(
        w,
        h,
        limestone,
        cream,
        0.112,
        1.739,
        head=3.189,
        base=3.844,
        post=0.317,
        frame=white,
        masonry=False,
        view="clothes",
    )
    text("River Woods", 0, 3.518, 0.57, 2.726, 0.359, ink)
    outfits([-1.984, -1.264, 1.497])
    box(2.381, 1.398, 0.524, 0.854, 3.526, 0.117, cream)
    for y in (0.719, 2.074):
        plane(2.381, y, 0.587, 0.669, 1.078, tile)
        plane(2.381, y, 0.591, 0.579, 0.989, white)
    historic(w, h, 3, base=3.922)
    bow(w, 4.096, 4.193, True)
    balusters(0, 8.362, 2.234)
    crest(0, h - 0.18, 3.211, tile)


def we(w, t):
    h = 15.419
    restore(w, t, h, brick)
    front(w, h, brick, stone, -0.483, 2.406, head=4.151, base=4.731, post=0.454, frame=ink, view="clothes")
    arch_head(0, w - 0.873, 3.24, 0.806, 4.176, limestone)
    for x in (-3.644, 3.644):
        box(x, 2.271, 0.411, 0.321, 4.876, 0.427, limestone)
        for i in range(7):
            plane(x, 0.475 + i * 0.522, 0.63, 0.319, 0.032, tile)
    box(-0.483, 3.143, 0.614, 2.427, 0.907, 0.237, ink)
    text("WE", -0.483, 3.124, 0.746, 1.16, 0.504, white)
    box(-3.64, 3.24, 1.106, 0.151, 0.748, 1.164, ink)
    for a in sides:
        text("WE", -3.64 + a * 0.082, 3.243, 1.114, 0.812, 0.426, white, a * pi / 2)
    outfits([-2.924, -2.062, 1.322, 2.271, 3.037])
    for x in (-2.731, 1.569):
        for j in range(3):
            plane(x, 1.289 - j * 0.088, 0.532, 0.477 - 0.061 * j, 0.047, cream)
    for j in range(3):
        y = 6.214 + j * 3.519
        for a in sides:
            sash(a * 2.844, y, 1.317, 2.334, 2, 0, white)
            for dy in (-1.311, 1.288):
                box(a * 2.844, y + dy, 0.214, 2.402, 0.191, 0.165, limestone)
        if j == 2:
            sash(0, y, 2.218, 2.241, 3, 0, cream)
        else:
            bow(w * 0.764, y - 1.658, 3.517, True, rail=False)
    balusters(0, 11.662, 3.312)
    crest(0, h - 0.298, 5.055, brick)


if __name__ == "__main__":
    builders = (
        lambda w, h: hearing(w, h, False),
        lambda w, h: hearing(w, h, True),
        keys,
        lambda w, h: bank(w, h, False),
        lambda w, h: bank(w, h, True),
        lambda w, h: buffalini(w, h, "side"),
        lambda w, h: buffalini(w, h, "corner"),
        lambda w, h: buffalini(w, h, "front"),
        lambda w, h: george(w, h, False),
        lambda w, h: george(w, h, True),
        river,
        lambda w, h: twin(w, h, False),
        lambda w, h: twin(w, h, True),
        menswear,
        we,
    )
    for build, (_, _, a, b, u, d, grade, top) in zip(builders, plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("BondCrossing")
