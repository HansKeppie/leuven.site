"""Bondgenotenlaan, from the paired stone arches at 35–37 to the glass corner at 61.

Build in Blender. Each row follows the ends of a wall in the city tile.
The returns have separate frames to keep the entrances on the correct street.
"""

import json
import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import box, move, rod, vertices
from bond_west import front, sides
from diest_arcade import round_top
from diest_coffee import doorway
from diest_fashion import (
    arch_head,
    cream,
    display,
    door,
    dormer,
    navy,
    slate,
    window_model,
)
from diest_gables import restore
from diest_salon import salon_chair, shop
from diest_spar import brick, gold, red, stone, white
from diest_west import (
    arc,
    balusters,
    blade,
    bottles,
    bow,
    crest,
    disc,
    elevation,
    export,
    finish,
    ink,
    iron,
    jewels,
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

plan = json.loads((here.parents[2] / "shared/bondArcades.json").read_text())
pink = "f373ab"
violet = "843a94"
pearl = "e6ded2"
charcoal = "474645"


def balcony(x, y, width):
    """Bowed wrought-iron guards, with the stone base following the curve."""
    path = [(x + width * 0.5 * sin(i * pi / 20), 0.245 + 0.413 * cos(i * pi / 20)) for i in range(-10, 11)]
    for (u, d), (v, e) in pairwise(path):
        for dy, t, c in ((0, 0.079, limestone), (0.126, 0.021, iron), (0.748, 0.031, ink), (0.804, 0.019, iron)):
            rod((u, y + dy, d), (v, y + dy, e), t, c, 6)
    for i, (u, d) in enumerate(path):
        if not i % 2:
            rod((u, y + 0.063, d), (u, y + 0.758, d), 0.019, ink, 5)
            if i % 4 == 2:
                disc(u, y + 0.445, d + 0.021, 0.056, iron, 10)
    box(x, y - 0.09, 0.346, width * 0.926, 0.146, 0.414, limestone)
    box(x, y - 0.266, 0.29, 0.232, 0.36, 0.346, stone)


def pair(w, h, salon):
    # Both units share the same arch spring and four individual balconies.
    top = 42.625 - plan["fronts"][int(not salon)][6]
    restore(w, h, top, limestone)
    x = -1.397 if salon else 0.875
    front(
        w,
        top,
        pearl,
        stone if salon else pearl,
        x,
        1.353 if salon else 1.26,
        head=3.123,
        base=3.831,
        post=0.223,
        frame=silver,
        masonry=False,
        view="salon" if salon else "office",
    )
    if salon:
        for i in (-0.123, 1.242):
            salon_chair(i)
        plane(0, 3.456, 0.534, w - 0.285, 0.512, charcoal)
        text("ROYAL KAPSALON", 0, 3.465, 0.547, 3.144, 0.263, cream)
        for i in sides:
            box(i * 1.954, 3.467, 0.551, 0.377, 0.032, 0.018, gold)
    else:
        text("SWAROVSKI", 0.17, 3.48, 0.542, 2.799, 0.291, ink)
        # Neck, head and swept wing of the swan.
        x0 = -1.496
        for a, b in pairwise(
            [
                (0.083, 0.104),
                (0.038, 0.141),
                (-0.019, 0.098),
                (0.003, 0.014),
                (0.073, -0.049),
                (0.014, -0.121),
                (-0.061, -0.12),
                (-0.151, -0.015),
                (-0.024, -0.047),
            ]
        ):
            rod((x0 + a[0], 3.48 + a[1], 0.568), (x0 + b[0], 3.48 + b[1], 0.568), 0.022, ink, 6)
        jewels(-0.619, 1.906, 3)
        box(-0.788, 0.558, 0.256, 1.56, 0.674, 0.25, white)
        box(-1.32, 1.172, 0.28, 0.521, 0.518, 0.27, "af716b")
        blade(w / 2 - 0.121, 3.491, 1.141, 0.285, ink, "SWAROVSKI")
        blade(w / 2 - 0.113, 8.558, 1.115, 5.344, "343458", "SWAROVSKI", white, True)
    span = w - 0.462
    sash(0, 5.068, span - 0.139, 2.134, 3 if salon else 1, 0, white)
    arch_head(0, span, 5.065, 1.064, 6.284, pearl, depth=0.346)
    if not salon:
        for i in range(34):
            a = pi * i / 33
            disc(0.534 * cos(a), 5.557 - 0.96 * sin(a), 0.31, 0.037, silver, 7)
        disc(0, 4.522, 0.32, 0.107, gold, 9)
    for u in row(w - 0.114, 2):
        sash(u, 8.352, 1.251, 2.584, 2, 0, white)
        box(u, 9.725, 0.231, 1.573, 0.189, 0.196, limestone)
        box(u, 9.905, 0.241, 0.205, 0.317, 0.215, stone)
        balcony(u, 7.049, 1.68)
        round_top(u, 11.419, 1.215, 1.7, cream)


def we(w, h):
    # The next building carries the main WE entrance.
    edge = shop(w, h, brick, lead, 3.325, 4.063, 0.237, iron)
    for x in row(edge * 2, 3):
        display(x, edge * 2 / 3, 3.325, iron)
        window_model(x, 0.232, ["b65142", navy, cream][round(x / 1.61) + 1], iron, True)
    blade(edge - 0.236, 3.781, 0.943, 0.674, ink, "WE")
    bow(w * 0.88, 4.021, 3.558, True, rail=False)
    balusters(0, 7.66, 2.484, 0.713)
    for x in sides:
        sash(1.973 * x, 5.899, 0.799, 2.461, 1, 1, white)
        box(1.24 * x, 3.782, 0.362, 0.312, 0.468, 0.62, limestone)
    for y in (9.366, 12.631):
        for x in row(w - 0.21, 3):
            sash(x, y, 1.091, 1.995, 2, 0, cream)
            box(x, y + 1.123, 0.207, 1.467, 0.162, 0.235, stone)


def perfume(w, h):
    # The baked roof stops in the first floor. Rebuild the bay, its
    # brackets and the separate arched passage on the right.
    top = 15.73
    restore(w, h, top, stone, 10.578)
    shop(w, top, limestone, stone, 3.763, 4.319, 0.27, limestone, False)
    x = -1.367
    door(x, 2.181, 3.763, iron)
    doorway(x, 2.181, iron, "office")
    for s in sides:
        u = x + s * 2.761
        display(u, 3.026, 3.763, cream, True)
        bottles(u, 2.461)
        box(u, 1.715, 0.422, 1.143, 1.82, 0.066, ink)
        plane(u, 1.843, 0.457, 0.855, 1.141, "ae6062" if s < 0 else "866192")
        disc(u, 1.955, 0.462, 0.254, "efca94", 18)
        plane(u, 1.7, 0.466, 0.318, 0.138, gold)
        text("ICI PARIS XL", u, 1.081, 0.464, 0.923, 0.111, pink)
    for u in (-2.541, -0.196, 3.027):
        box(u, 1.807, 0.329, 0.205, 4.16, 0.562, pearl)
    box(x, 3.749, 0.609, 3.308, 0.703, 0.284, pink)
    plane(x, 3.749, 0.758, 3.228, 0.639, ink)
    text("ICI PARIS XL", x, 3.768, 0.771, 2.634, 0.286, pink)
    blade(2.84, 3.728, 0.827, 0.682, ink, "ICI PARIS XL", pink)
    text("45", -2.54, 1.67, 0.62, 0.155, 0.099, ink)
    door(4.484, 2.354, 3.964, lead)
    doorway(4.484, 2.354, iron, "office")
    arch_head(4.484, 2.376, 2.86, 1.138, 4.349, limestone)
    for y in (6.056, 10.062, 13.668):
        for u in (-4.65, 1.849, 4.479):
            sash(u, y, 1.478, 2.33, 2, 1, white)
            balusters(u, y - 1.228, 1.66)
            box(u, y + 1.311, 0.242, 1.815, 0.154, 0.302, stone)
        if y > 7:
            sash(x, y, 2.564, 2.329, 3, 1, cream)
    box(x, 6.291, 0.383, 3.335, 3.621, 0.927, pearl)
    sash(x, 6.279, 2.67, 2.483, 3, 1, white, 0.856)
    balusters(x, 5.047, 2.767, 0.993)
    balusters(x, 8.108, 3.519, 0.973)
    for a in sides:
        for j in range(6):
            box(x + a * 1.346, 4.088 + j * 0.099, 0.364 + j * 0.051, 0.368, 0.109, 0.392 + j * 0.065, limestone)
    crest(x, top - 0.247, 5.341, limestone)


def bookcase(x, width, n):
    for j in range(4):
        y = 0.267 + j * 0.462
        box(x, y, 0.267, width, 0.053, 0.379, iron)
        for k, dx in enumerate(row(width - 0.104, n)):
            col = ["793139", "f3e7d2", "307281", "b86956", "d5a25d", "4b5157"][(k * 5 + j * 3) % 6]
            box(x + dx, y + 0.219, 0.325, width / n - 0.057, 0.357, 0.076, col)
            plane(x + dx, y + 0.339, 0.368, width / n - 0.083, 0.034, white)
            disc(x + dx, y + 0.179, 0.369, 0.075, gold if k % 2 else red, 7)


def books(w, h):
    front(w, h, "955a46", "3b4142", 1.832, 1.518, head=3.023, base=3.836, post=0.34, frame=iron, view="office")
    bookcase(-1.102, 4.112, 13)
    text("De Slegte", -0.187, 3.431, 0.556, 3.306, 0.444, white)
    for x in (-1.677, 1.677):
        sash(x, 5.444, 1.47, 2.314, 1, 0, iron)
        for a in sides:
            sash(x + a * 1.147, 5.444, 0.473, 2.314, 1, 0, iron)
        for y in (8.517, 11.763):
            sash(x, y, 1.909, 1.864, 2, 0, iron)
            box(x, y + 1.044, 0.18, 2.24, 0.099, 0.192, limestone)
    for y in (7.138, 9.967, 12.972):
        box(0, y, 0.145, w, 0.139, 0.078, limestone)


def manga(w, h):
    front(w, h, brick, limestone, -1.288, 1.353, head=3.964, base=4.214, post=0.327, frame=iron, view="office")
    arch_head(0, w - 0.604, 3.037, 0.947, 4.244, stone)
    bookcase(0.668, 2.392, 7)
    plane(0, 3.309, 0.557, 1.877, 0.584, ink)
    text("MANGA", 0, 3.28, 0.573, 1.294, 0.245, "9bcdf1")
    for j in range(13):
        x = 0.69 + 1.13 * cos(j * 0.64)
        y = 2.24 + 0.382 * sin(j * 0.64)
        for a in range(5):
            disc(x + 0.059 * cos(a * 1.257), y + 0.061 * sin(a * 1.257), 0.509, 0.043, pink if j % 2 else white, 6)
    for y in (5.967, 9.933):
        for x in row(w - 0.335, 3):
            round_top(x, y, 1.068, 1.983, cream)
    balcony(0, 4.64, w - 0.716)
    crest(0, h - 0.413, w - 0.219, brick)


def douglas(w, h):
    top = 15.63
    restore(w, h, top, sand, 11)
    front(w, top, brick, pearl, -0.754, 2.16, head=3.291, base=4.13, frame=silver, post=0.364, view="office")
    for x in (-3.078, 2.438):
        bottles(x, 2.331)
    text("DOUGLAS", -0.605, 3.682, 0.552, 3.55, 0.459, "215053")
    blade(-4.341, 3.67, 1.292, 0.447, iron, "DOUGLAS")
    for a in sides:
        x = a * 2.273
        box(x, 9.97, 0.146, 0.174, 11.84, 0.216, stone)
        for y in (6.074, 9.86, 13.604):
            for b in sides:
                u = x + b * 1.016
                sash(u, y, 1.342, 2.634, 2, 0, cream)
                box(u, y + 1.447, 0.214, 1.668, 0.181, 0.227, limestone)
        crest(x, top - 0.327, 4.478, brick if a > 0 else pearl)
    for x in row(w - 0.293, 3):
        box(x * 1.429, 9.971, 0.158, 0.285, 11.886, 0.182, limestone)
    balusters(2.317, 7.537, 4.42, 0.746)
    for x in (0.32, 1.911, 3.731, 4.332):
        box(x, 7.198, 0.448, 0.23, 0.662, 0.71, stone)
    box(-2.307, 9.64, 0.302, 3.287, 3.795, 0.858, stone)
    sash(-2.307, 9.631, 2.747, 2.515, 3, 1, white, 0.78)


def telecom(w, h):
    top = 15.426
    restore(w, h, top, sand, 8.675)
    front(w, top, brick, stone, 0.031, 1.763, head=3.216, base=4.454, post=0.435, frame=lead, view="office")
    # Purple lintel inside a broad, shallow stone arch.
    plane(0, 3.874, 0.533, w - 0.87, 1.349, violet)
    arch_head(0, w - 0.876, 3.47, 0.828, 4.501, stone, depth=0.546)
    text("proximus", 0.443, 3.701, 0.574, 2.571, 0.444, white)
    for sx in sides:
        for sy in sides:
            for i in range(13):
                a = pi * i / 6
                disc(
                    -1.327 + sx * (0.168 + 0.119 * cos(a)),
                    3.743 + sy * (0.169 + 0.137 * sin(a)),
                    0.566,
                    0.035,
                    white,
                    6,
                )
        blade(sx * (w / 2 - 0.298), 4.975, 1.043, 1.62, violet, "proximus")
        phones(sx * 2.347, 0.479, 1.986)
    text("fiber", 2.202, 2.639, 0.529, 1.393, 0.414, cream)
    # The chalk white line crosses both panes, stopping at the recessed door.
    for i in range(80):
        a, b = i * 0.094 - 3.76, (i + 1) * 0.094 - 3.76
        if abs(a) > 1.026:
            rod((a, 1.078 + 0.222 * sin(a * 3.1), 0.519), (b, 1.078 + 0.222 * sin(b * 3.1), 0.519), 0.023, white, 5)
    for j in range(3):
        y = 6.265 + j * 3.562
        for a in sides:
            x = a * 2.824
            sash(x, y, 1.776, 2.347, 2, 0, white)
            arc(x, y + 1.157, 0.279, 0.932, 0.269, 0.121, limestone)
            balusters(x, y - 1.528, 2.443)
            for dx in sides:
                box(x + dx * 1.173, y, 0.184, 0.198, 3.544, 0.191, limestone)
        if j == 0:
            bow(4.756, 4.594, 3.421, True, rail=False)
        else:
            sash(0, y, 1.931, 2.36, 2, 0, white)
    balusters(0, 4.572, 2.552, 0.707)
    balusters(0, 8.009, 2.576, 0.719)
    crest(0, top - 0.247, w - 0.84, brick)


def eyecare(w, h):
    front(
        w, h, pearl, pearl, 2.273, 1.557, head=3.16, base=4.577, post=0.286, frame=cream, masonry=False, view="office"
    )
    text("VANDENBALCK", -0.115, 4.079, 0.551, 3.539, 0.291, ink)
    text("E Y E C A R E", -0.115, 3.606, 0.551, 1.912, 0.172, ink)
    # Mirrored lenses, bridge and temples on two stepped white trays.
    for i in range(3):
        y = 0.561 + i * 0.298
        box(-0.784, y, 0.239, 3.672, 0.113, 0.334, white)
        for u in row(3.627, 6):
            x = u - 0.784
            for sign in sides:
                a = x + sign * 0.106
                arc(a, y + 0.143, 0.361, 0.081, 0.065, 0.016, iron)
                for k in range(10):
                    t = pi * k / 9
                    disc(a + 0.087 * cos(t), y + 0.143 - 0.063 * sin(t), 0.362, 0.011, lead, 6)
                rod((a + 0.081 * sign, y + 0.143, 0.353), (a + 0.099 * sign, y + 0.117, 0.226), 0.011, iron, 4)
            box(x, y + 0.168, 0.358, 0.072, 0.018, 0.021, iron)
    for i in range(4):
        y = 5.939 + i * 3.438
        sash(0, y, w - 0.236, 2.169, 6, 0, iron)
        box(0, y + 1.237, 0.153, w, 0.213, 0.322, cream)
        if i == 1:
            with finish("Glas"):
                plane(0, y - 0.678, 0.464, w - 0.176, 0.824, "8c9ea5")
            for x in row(w - 0.14, 5):
                box(x, y - 0.682, 0.459, 0.028, 0.845, 0.035, silver)
    blade(-w / 2 + 0.116, 3.915, 0.978, 0.341, ink, "Vandenbalck")


def juttu(w, h, face):
    # The glazing continues over two floors on the chamfer and returns
    # to the first brick pier in the side street.
    offset = plan["fronts"][9 + face][6] - plan["fronts"][9][6]
    top = 13.242 - offset
    base = 3.961 - offset
    head = 3.818 - offset
    if face == 0:
        front(w, top, brick, iron, 0.762, 1.831, head=head, base=base, post=0.124, frame=iron, view="clothes")
        blade(-w / 2 + 0.118, 5.511, 0.972, 2.93, ink, "JUTTU", white, True)
        text("JUTTU", 0.614, 3.317, 0.556, 3.593, 0.536, white)
        window_model(-1.196, 0.244, "617245", cream)
        plane(-1.529, 4.258, 0.256, 1.115, 0.302, "164d8c")
        text("Bondgenotenlaan", -1.529, 4.265, 0.272, 0.993, 0.089, white)
        _, x, z, _, high = plan["stands"][0]
        for dx in sides:
            for side in sides:
                box(x + dx * 0.255, 0.531, z + side * 0.173, 0.052, 1.186, 0.071, lead)
        box(x, high - 0.036, z, 0.587, 0.072, 0.412, iron)
        plane(x, 0.641, z + 0.215, 0.542, 0.807, cream)
        text("JUTTU", x, 0.912, z + 0.22, 0.448, 0.111, ink)
        for j in range(3):
            plane(x, 0.67 - 0.083 * j, z + 0.221, 0.317, 0.029, stone)
        left, right = -0.018, w / 2 + 0.24
        cols = 2
    else:
        edge = shop(w, top, brick, iron, head, base, 0.107, iron)
        if face == 1:
            display(0, edge * 2, head, iron, True)
            plane(0, 1.783, 0.462, 0.927, 1.502, "353e9f")
            text("reused", 0, 2.066, 0.475, 0.743, 0.151, white)
            left, right = -w / 2 - 0.245, w / 2 + 0.241
            cols = 1
        else:
            display(-1.216, 6.237, head, iron, True)
            display(3.304, 2.107, head, iron)
            for i, x in enumerate((-3.061, -1.13, 0.778, 3.1)):
                window_model(x, 0.236, ("c14938", cream, navy, "83977f")[i], iron, i % 2 == 0)
            text("JUTTU", -1.335, 3.356, 0.545, 3.242, 0.562, white)
            left, right = -w / 2 - 0.232, 1.985
            cols = 3
    for j in range(3):
        y = 5.128 + j * 3.16 - offset
        for x in row(w - 0.078, cols):
            ww = (w - 0.075) / cols * 0.592
            if j == 1:
                round_top(x, y - 0.08, ww, 1.475, cream)
            else:
                sash(x, y + 0.214, ww, 1.739, 3, 0, white)
            if j == 1 and x < 0 and face == 0:
                railing(x, y - 0.932, ww + 0.347, 0.424)
    u = (left + right) / 2
    span = right - left
    with finish("Glas"):
        plane(u, base + 3.142, 0.703, span, 6.28, "96abb6")
    for x in (left, right):
        box(x, base + 3.142, 0.7, 0.047, 6.29, 0.061, iron)
    for y in (base, base + 6.283):
        box(u, y, 0.493, span, 0.058, 0.482, lead)
    if face == 0:
        text("JU", u, base + 4.328, 0.724, span * 0.788, 1.661, white)
        text("TTU", u, base + 2.106, 0.724, span * 0.947, 1.557, white)
    elif face == 1:
        text("J", 0, base + 3.399, 0.727, 1.546, 3.84, cream)
    else:
        for delta in (-1.657, 1.534):
            for a in sides:
                box(u + delta, base + 3.29 + a * 0.904, 0.726, 2.152, 0.472, 0.022, white, -a * 0.67)
        text("HOME OF BRANDS", u, base + 0.746, 0.731, 3.672, 0.187, white)


def mansion(w, top, entry):
    # At 56 the corner entrance faces Jan Stasstraat. The avenue has
    # five arched shop windows and a separate white door on the right.
    offset = plan["fronts"][12 if entry else 13][6] - plan["fronts"][13][6]
    h = 16.48 - offset
    base = 4.644 - offset
    shop(w, h, limestone, charcoal, base - 0.12, base, 0.25, charcoal, False)
    if entry:
        door(-0.159, 2.978, base - 0.128, iron)
        doorway(-0.159, 2.978, lead, "clothes")
        arch_head(-0.159, 3.015, 2.861, 1.495, base, charcoal)
        plane(-0.159, 2.854, 0.543, 2.92, 0.427, ink)
        text("caroline biss", -0.159, 2.873, 0.549, 2.139, 0.218, white)
        for side in sides:
            block = 1.996 * side
            box(block, 2.124, 0.352, 0.784, 4.87, 0.437, lead)
            for i in range(10):
                plane(block, 0.291 + i * 0.432, 0.577, 0.782, 0.034, stone)
        cols = [0]
    else:
        cols = [-8.534, -5.993, -2.974, 0.251, 3.442, 6.574, 9.254]
        for j, (x, span) in enumerate(
            [(-7.537, 5.448), (-3.049, 2.645), (0.092, 2.634), (3.221, 2.637), (6.327, 2.598), (9.132, 2.257)]
        ):
            display(x, span, base - 0.11, iron, True)
            arch_head(x, span, 2.998, 1.467, base, charcoal)
            if j < 5:
                plane(x, 2.949, 0.551, span - 0.075, 0.317, ink)
                text("caroline biss", x, 2.964, 0.56, 1.754, 0.165, white)
                colour = [ink, navy, "964333", iron, cream][j]
                for dx in row(span * 0.72, 3 if j == 0 else 2):
                    window_model(x + dx, 0.223, colour if dx <= 0 else cream, iron, j % 2 == 0)
            else:
                plane(x, 1.421, 0.556, span - 0.063, 3.032, cream)
                for side in sides:
                    plane(x + side * 0.482, 1.34, 0.565, 0.827, 2.429, "625957")
                plane(x, 1.211, 0.572, 0.103, 0.341, silver)
        blade(-4.596, 3.957, 1.283, 0.427, ink, "caroline biss")
    for x in cols:
        sash(x, 6.355 - offset, 1.647, 2.55, 2, 0, cream)
        round_top(x, 9.943 - offset, 1.591, 2.126, white)
        for y in (5.012, 8.666):
            balusters(x, y - offset, 1.973, 0.599 if entry else 0.368)
        box(x + 1.191, 8.341 - offset, 0.177, 0.318, 7.901, 0.28, pearl)
        for j in range(3):
            box(x + 1.191, 12.137 - offset + j * 0.116, 0.219, 0.422 + j * 0.099, 0.118, 0.282, cream)
    if entry:
        for y in (5.034, 8.66):
            balcony(0, y - offset, 3.716)
    else:
        for y in (5.016, 8.665):
            balusters(9.095, y, 2.136, 0.74)
    # Slate mansard and alternating rectangular and bull's-eye dormers.
    start = 12.688 - offset
    box(0, (h + start) / 2, 0.217, w, h - start, 0.158, slate)
    for dy in (0, h - start - 0.139):
        box(0, start + dy, 0.242, w + 0.044, 0.188, 0.444, limestone)
    for j, x in enumerate([0] if entry else row(w - 0.761, 6)):
        if j in (2, 5):
            disc(x, start + 1.355, 0.347, 0.687, limestone, 24)
            disc(x, start + 1.355, 0.353, 0.474, "415366", 22)
            box(x, start + 0.78, 0.336, 1.437, 0.211, 0.287, stone)
        else:
            box(x, start + 1.47, 0.36, 1.934, 2.669, 0.422, pearl)
            sash(x, start + 1.407, 1.5, 2.283, 2, 0, white, 0.598)
            box(x, start + 2.812, 0.452, 2.014, 0.146, 0.532, limestone)


def wear(w, h):
    shop(w, h, brick, brick, 4.261, 4.435, 0.242, limestone)
    # A full-height arched entrance under the projecting bay, six tall
    # windows and two rental posters from the adjoining unit.
    x = -8.544
    door(x, 2.397, 4.193, ink)
    doorway(x, 2.397, iron, "clothes")
    arch_head(x, 2.415, 3.222, 0.98, 4.467, stone)
    for i in range(5):
        arc(x, 3.081, 0.367, 0.554 + 0.123 * i, 0.46 + 0.093 * i, 0.029, ink)
    plane(-6.928, 1.885, 0.524, 0.726, 0.402, ink)
    text("WEAR", -6.928, 1.903, 0.533, 0.545, 0.137, white)
    start = len(vertices)
    bow(4.573, 4.45, 3.68, False, rail=False)
    move(start, x, 0, 0, 0)
    for i in range(6):
        u = -5.725 + i * 2.841
        display(u, 1.815, 4.242, lead, True)
        arch_head(u, 1.831, 3.79, 0.396, 4.436, stone)
        sash(u, 6.363, 1.638, 2.437, 2, 0, lead)
        arc(u, 7.557, 0.286, 0.855, 0.272, 0.146, stone)
        for s in sides:
            box(u + s * 0.956, 6.35, 0.235, 0.185, 2.714, 0.191, stone)
        if i in (1, 2, 3):
            balcony(u, 5.078, 1.823)
        if i < 3:
            for a in sides:
                window_model(u + a * 0.357, 0.251, cream if i == 0 else navy if i == 1 else "657763", ink, True)
        elif i < 5:
            plane(u, 1.802, 0.512, 1.655, 2.751, "aa3446")
            text("TE HUUR", u, 2.255, 0.525, 1.333, 0.286, white)
            for j in range(3):
                plane(u, 1.838 - 0.135 * j, 0.523, 0.993 - j * 0.118, 0.033, pearl)
        else:
            plane(u, 1.588, 0.512, 1.697, 3.023, "214f37")
            plane(u, 2.937, 0.53, 1.596, 0.369, iron)
            text("54", u, 2.929, 0.545, 0.355, 0.19, white)
        for side in sides:
            a = u + side * 1.168
            box(a, 1.963, 0.155, 0.473, 4.843, 0.359, brick)
            for k in range(4):
                box(a, k * 0.301 + 0.099, 0.346, 0.462, 0.282, 0.112, stone)
    for x in (-4.414, 1.348):
        blade(x, 3.382, 0.792, 1.661, ink, "WEAR", white, True)
    box(0, 8.612, 0.23, w, 0.267, 0.498, limestone)
    box(0, 10.38, 0.175, w, 3.325, 0.164, slate)
    for j, x in enumerate([-8.453] + [-5.725 + i * 2.841 for i in range(6)]):
        dormer(x, 8.855, 1.585)
        arc(x, 10.456, 0.439, 0.882, 0.377, 0.123, limestone)
        if j in (0, 2, 3, 4, 6):
            disc(x, 11.541, 0.328, 0.476, limestone, 20)
            disc(x, 11.541, 0.336, 0.369, "485665", 20)
            plane(x, 11.541, 0.354, 0.047, 0.769, cream)
    balcony(-8.544, 8.395, 2.539)


if __name__ == "__main__":
    builders = (
        lambda w, h: pair(w, h, True),
        lambda w, h: pair(w, h, False),
        we,
        perfume,
        books,
        manga,
        douglas,
        telecom,
        eyecare,
        lambda w, h: juttu(w, h, 0),
        lambda w, h: juttu(w, h, 1),
        lambda w, h: juttu(w, h, 2),
        lambda w, h: mansion(w, h, True),
        lambda w, h: mansion(w, h, False),
        wear,
    )
    for build, (_, _, a, b, u, d, grade, top) in zip(builders, plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("BondArcades")
