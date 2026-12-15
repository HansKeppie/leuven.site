"""Diestsestraat, August 2024. The shop boundaries cross several party walls.

Use --factory-startup in Blender. All coordinates in shared/diestFashion.json
use the W002 junction datum. Each span runs left to right as seen from outside.
"""

import json
import sys
from math import cos, pi, sin
from pathlib import Path
from random import Random

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, turned, vertices
from diest_junction import fabric, mitre, products, shell, shirt
from diest_west import (
    arc,
    balusters,
    blade,
    bow,
    case,
    cornice,
    crest,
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
    sash,
    silver,
    text,
)

plan = json.loads((here.parents[2] / "shared/diestFashion.json").read_text())
rng = Random(51)
sides = (-1, 1)
bone, cream, grey, blue, navy, ochre = "f9f4e9", "eee2c9", "777672", "325ca4", "1a2440", "e4aa27"
stone, slate, window = "9c978e", "514f4d", "394654"


def extend_roof(w, H, bottom, depth, col):
    # The simplified tile ends at the retail lintel or partway up a
    # storey. Close the restored floors at the rear and both exposed ends.
    box(0, (bottom + H) / 2, -depth / 2, w - 0.085, H - bottom, depth, col)
    box(0, H - 0.079, -depth / 2, w - 0.018, 0.158, depth + 0.093, slate)


def backing(x, w, h, light=False):
    with finish("Counter"):
        plane(x, h / 2, 0.075, w - 0.022, h, "977759" if light else "4a3730")
        plane(x, h * 0.48, 0.082, w * 0.884, h * 0.756, "705644" if light else "352821")
        for u in row(w - 0.178, max(1, round(w / 0.73))):
            plane(x + u, h - 0.284, 0.089, 0.092, 0.04, "ffdea6")


def display(x, w, h=3.234, col=iron, light=False):
    case(x, w, False, col, h)
    backing(x, w, h, light)


def window_model(x, base, cloth, trousers, coat=False):
    # Half-depth shop mannequins. Keep sleeves, cuffs and toes behind
    # the pane, even where an outer shoulder sits against the reveal.
    box(x, base + 0.029, 0.281, 0.513, 0.055, 0.341, lead)
    for a in sides:
        leg = x + a * 0.115
        loft(
            [
                (leg + a * du, base + y, 0.263, w, d)
                for du, y, w, d in [
                    (0.027, 0.124, 0.072, 0.077),
                    (0.01, 0.474, 0.086, 0.093),
                    (0, 0.882, 0.109, 0.115),
                ]
            ],
            trousers,
            8,
        )
        box(leg + a * 0.031, base + 0.103, 0.301, 0.157, 0.089, 0.254, cream)
        rod((x + a * 0.196, base + 1.415, 0.249), (x + a * 0.314, base + 1.091, 0.267), 0.072, cloth)
        rod((x + a * 0.314, base + 1.091, 0.267), (x + a * 0.288, base + 0.887, 0.335), 0.053, cloth)
        oval(x + a * 0.288, base + 0.822, 0.343, 0.049, 0.097, 0.06, bone, 7)
    shirt(x, base + 0.821, 0.257, cloth)
    if coat:
        for a in sides:
            box(x + a * 0.136, base + 1.017, 0.371, 0.159, 0.64, 0.046, cloth)
            box(x + a * 0.098, base + 1.283, 0.404, 0.068, 0.277, 0.034, cream, -a * 0.391)
    turned(x, base, 0.269, [(1.438, 0.066), (1.54, 0.069)], bone, 8)
    oval(x, base + 1.653, 0.277, 0.112, 0.154, 0.122, cream, 9)


def door(x, w, h, col=ink):
    case(x, w, True, col, h, True)
    box(x, 0.04, 0.329, w - 0.05, 0.059, 0.391, slate)


def shoe_rack(x, w, light):
    for j in range(5):
        h = 0.455 + 0.422 * j
        box(x, h, 0.269, w, 0.041, 0.354, sand if light else lead)
        for u in row(w - 0.063, max(1, round(w / 0.503))):
            c = rng.choice([cream, navy, "b4724c", "bc4b3b", grey, "89907a"])
            box(x + u, h + 0.063, 0.281, 0.337, 0.064, 0.148, bone)
            box(x + u - 0.06, h + 0.134, 0.28, 0.194, 0.099, 0.149, c)
            box(x + u + 0.091, h + 0.109, 0.28, 0.144, 0.063, 0.149, c)
            for k in range(3):
                plane(x + u - 0.044 + k * 0.035, h + 0.149 - k * 0.008, 0.357, 0.026, 0.014, cream)


def stone_arch(x, w, spring, rise, col, d=0.546):
    r = w / 2
    arc(x, spring, d, r, rise, 0.135, col)
    for a in sides:
        box(x + a * (r + 0.069), spring / 2 - 0.121, d - 0.066, 0.148, spring + 0.242, 0.176, col)
        box(x + a * (r + 0.069), spring, d - 0.055, 0.274, 0.14, 0.231, stone)
    box(x, spring + rise + 0.061, d + 0.018, 0.22, 0.297, 0.096, limestone)


def sign_stand(i, u, d, H):
    if i == 5:
        for side in sides:
            rod((u + side * 0.238, -0.199, d), (u + side * 0.238, H, d), 0.023, navy)
        box(u, 0.419, d, 0.476, 0.941, 0.044, navy)
        for y in (0.212, 0.569):
            plane(u, y, d + 0.026, 0.358, 0.228, blue)
        text("JEANS", u, 0.551, d + 0.036, 0.343, 0.087)
        box(u, -0.011, d, 0.561, 0.074, 0.399, ink)
        return
    col = blue if i == 4 else cream if u < 0 else ochre
    turned(u, -0.18, d, [(0, 0.192), (0.192, 0.184), (0.223, 0.148)], iron, 9)
    rod((u, 0, d), (u, H - 0.2, d), 0.021, iron, 6)
    # Curve over the flexible spar and taper at the base.
    pts = []
    a = -1 if u > 0 else 1
    for j in range(13):
        t = j / 12
        h = 0.274 + t * (H - 0.41)
        bend = 0.105 * t**4
        reach = 0.529 + 0.087 * sin(t * pi) - 0.327 * t**8
        pts.extend(
            [(u + a * bend, h, d), (u + a * (bend + reach), h + 0.127 - 0.209 * t**5, d + 0.058 * sin(t * 4 * pi))]
        )
    fabric(pts, [(k, k + 1, k + 3, k + 2) for k in range(0, 24, 2)], col)
    if i == 4:
        for j, c in enumerate("ONLY&SONS"):
            text(c, u - 0.272, 2.104 - j * 0.181, d + 0.084, 0.136, 0.128)
    elif u > 0:
        for j, c in enumerate("ACTIE"):
            text(c, u - 0.293, 1.87 - j * 0.261, d + 0.083, 0.039 if c == "I" else 0.161, 0.194, slate)
    else:
        text("TORFS", u + 0.298, 1.884, d + 0.094, 0.438, 0.116, ink)
        for j in range(6):
            plane(u + 0.305, 1.57 - j * 0.151, d + 0.092, 0.267, 0.023, ink)


def sisters(w, H):
    brown = "41352d"
    shell(w, H, "854333", 5.064, True, 3.073, brown)
    for j in range(3):
        y = 6.602 + j * 3.124
        sash(0, y, w - 0.663, 1.942 if j < 2 else 1.476, 8, 0, cream)
        for a in sides:
            box(2.477 * a, y, 0.293, 0.386, 1.995, 0.209, limestone)
        box(0, y + 1.172, 0.191, w, 0.212, 0.296, limestone)
        if j < 2:
            box(0, y - 0.981, 0.294, w, 0.129, 0.582, stone)
            for u in row(w - 0.328, 62):
                box(u, y - 0.681, 0.538, 0.021, 0.64, 0.022, iron)
            box(0, y - 0.36, 0.549, w - 0.159, 0.047, 0.061, iron)
    for a in sides:
        box(a * (w / 2 - 0.195), 2.361, 0.171, 0.389, 5.646, 0.485, sand)
    sash(-0.014, 4.259, w - 0.736, 1.304, 6, 0, brown, 0.503)
    box(0, 3.3, 0.526, w, 0.551, 0.227, brown)
    text("SØSTRENE GRENE", -0.691, 3.332, 0.647, 4.315, 0.331, "d1a462")
    door(-3.82, 2.312, 3.075, brown)
    door(4.427, 1.274, 3.077, lead)
    display(0.541, 6.392, 3.074, brown, True)
    for j in range(2):
        x = -1.52 + j * 3.867
        box(x, 0.867, 0.265, 1.937, 0.077, 0.338, "d3b68d")
        for u in row(1.794, 2):
            box(x + u, 0.481, 0.296, 0.071, 0.796, 0.08, sand)
        for k in range(2):
            for u in row(1.962, 5):
                c = rng.choice(["b67c44", "e8d4a7", "99734b", "d1b582", "b78d5a"])
                y = 0.228 + k * 0.694
                turned(x + u, y, 0.259, [(0, 0.123), (0.238, 0.174), (0.266, 0.18), (0.274, 0.144)], c, 8)
                for h in (0.06, 0.139, 0.223):
                    box(x + u, y + h, 0.427, 0.25, 0.016, 0.018, "e4c59a")
                arc(x + u, y + 0.259, 0.321, 0.094, 0.084, 0.013, sand)
    for j in range(4):
        h = 0.268 + j * 0.497
        box(0.386, h, 0.27, 1.667, 0.066, 0.328, brown)
        for u in row(1.637, 5):
            box(0.386 + u, h + 0.177, 0.261, 0.28, 0.279, 0.213, rng.choice([cream, grey, "98a089", "c8a576"]))
            plane(0.386 + u, h + 0.201, 0.382, 0.15, 0.062, bone)
    for j in range(11):
        x = 0.417 + (j - 5) * 0.371
        y = 2.365 + 0.014 * (j - 5) ** 2
        add(
            [(x - 0.094, y, 0.458), (x, y - 0.186, 0.459), (x + 0.094, y, 0.458)],
            [(0, 1, 2)],
            cream if j % 2 else blue,
        )
        if j < 10:
            rod((x - 0.193, y, 0.451), (x + 0.203, 2.365 + 0.014 * (j - 4) ** 2, 0.452), 0.011, sand, 4)


def kiko(i, w, H, grade):
    h, base = 29.362 - grade, 30.204 - grade
    shell(w, H, "c7bdad", base, False, h, "eeeae9")
    for a in sides:
        if i == 1 and a < 0 or i == 3 and a > 0:
            continue
        mitre(w * a / 2, 0.487, H, "c7bdad", "eeeae9", h, base)
    for j in range(4):
        y = 31.628 + 2.803 * j - grade
        if i == 1:
            for x, width, n in [(-3.504, 1.336, 1), (-0.83, 1.353, 1), (2.692, 3.586, 2)]:
                sash(x, y, width, 1.778, n, 0, lead)
        elif i == 2:
            sash(0, y, 1.762, 1.761, 1, 0, lead)
        else:
            for x in row(w - 0.421, 3):
                sash(x, y, 1.398, 1.761, 1, 0, lead)
        for k in range(3):
            plane(0, y - 1.305 + 0.935 * k, 0.136, w, 0.021, "948d82")
    for u in row(w, round(w / 1.351)):
        plane(u, (H + base) / 2, 0.137, 0.018, H - base, "948d82")
    if i == 1:
        display(-3.816, 3.724, h, cream)
        products(-3.816, 3.588, True)
        display(-0.172, 3.518, h, cream, True)
        door(3.616, 3.877, h, cream)
        for u in (-1.953, 1.617):
            box(u, h / 2, 0.452, 0.279, h, 0.283, cream)
        for x in (-1.908, 2.653):
            text("KIKO", x, base - 0.326, 0.546, 1.542, 0.328, navy)
            text("MILANO", x, base - 0.633, 0.546, 0.987, 0.129, navy)
        blade(-3.918, base - 0.328, 0.657, 0.641, bone, "K", navy)
    elif i == 2:
        display(0, w - 0.166, h, cream, True)
        text("KIKO", 0, base - 0.313, 0.542, 1.555, 0.334, navy)
        text("MILANO", 0, base - 0.591, 0.542, 1.253, 0.134, navy)
    else:
        for u in row(w, 3):
            display(u, w / 3 - 0.13, h, cream)
            products(u, w / 3 - 0.28, True)
        text("KIKO", 0, base - 0.434, 0.539, 1.532, 0.384, navy)
        return
    # Illustrated campaign panel above a lipstick plinth.
    x = -0.17 if i == 1 else 0
    with finish("Counter"):
        plane(x, 1.627, 0.367, 1.364, 2.091, "939fbd")
        disc(x, 1.89, 0.373, 0.527, "44435c", 24)
        plane(x, 1.505, 0.375, 0.972, 0.656, "44435c")
        disc(x, 1.098, 0.376, 0.414, "f6b984")
        plane(x, 1.319, 0.379, 0.297, 0.431, "df9d77")
        disc(x, 1.823, 0.381, 0.413, "e9b08a", 24)
        for a in sides:
            disc(x + a * 0.424, 1.701, 0.394, 0.049, "f6bd3c")
            arc(x + a * 0.158, 1.981, 0.391, 0.092, 0.032, 0.016, "664538")
            arc(x + a * 0.158, 1.898, 0.392, 0.074, 0.025, 0.023, ink)
            disc(x + a * 0.162, 1.895, 0.393, 0.029, "423832")
            disc(x + a * 0.235, 1.772, 0.389, 0.072, "e49379")
            disc(x + a * 0.035, 1.653, 0.397, 0.053, "b5203b")
        plane(x, 1.65, 0.402, 0.138, 0.016, "852338")
        plane(x, 0.888, 0.395, 1.133, 0.273, "ba4136")
    text("KIKO MILANO", x, 0.899, 0.409, 0.988, 0.132)


def arch_head(x, w, spring, rise, head, col, *, depth=0.531):
    # The opaque spandrels follow the curve, hiding the square upper
    # corners of the glass behind the carved stone surround.
    r = w / 2
    pts = []
    for i in range(17):
        t = i * pi / 16
        for y in (head, spring + rise * sin(t)):
            pts.append((x + r * cos(t), y, depth))
    add(pts, [(k, k + 2, k + 3, k + 1) for k in range(0, 32, 2)], col)
    stone_arch(x, w, spring, rise, col, 0.568)


def only(w, H):
    brick = "92412f"
    shell(w, H, brick, 3.994, True, 3.29, iron)
    crest(1.025, H - 0.181, w - 2.084, brick)
    rod((1.025, H + 2.821, -0.127), (1.025, H + 3.717, -0.127), 0.037, lead)
    box(-3.065, 6.388, 0.074, 2.104, 5.235, 0.227, "c1a982")
    for j in range(2):
        y = 5.28 + j * 2.347
        box(1.017, y + 0.965, 0.153, 6.153, 0.146, 0.119, limestone)
        sash(-3.046, y, 1.223, 1.63, 2, 1, iron, 0.231)
        for u in row(5.701, 3):
            x = 1.054 + u
            sash(x, y, 1.151, 1.752, 2, 1, iron)
            for a in sides:
                box(x + a * 0.677, y, 0.204, 0.128, 2.128, 0.134, sand)
                box(x + a * 0.677, y + 0.825, 0.255, 0.222, 0.171, 0.132, limestone)
            arc(x, y + 0.978, 0.225, 0.671, 0.206, 0.063, sand)
            box(x, y + 1.069, 0.243, 0.152, 0.338, 0.123, cream)
    display(-3.084, 1.837, 3.85, lead, True)
    arch_head(-3.084, 1.802, 2.513, 0.91, 4.027, stone)
    window_model(-3.087, 0.299, "be905e", navy, True)
    for pos in (-1.995, 0.143, 2.208, 4.031):
        box(pos, 1.473, 0.216, 0.188, 3.725, 0.631, iron)
    door(-0.933, 1.948, 3.284)
    for x, width, c, p in [(1.168, 1.988, cream, navy), (3.119, 1.768, "476580", sand)]:
        display(x, width, 3.284)
        window_model(x, 0.267, c, p, True)
    text("ONLY & SONS", 1.089, 3.622, 0.536, 3.114, 0.309, bone)
    box(3.811, 3.623, 0.445, 0.113, 0.087, 0.658, iron)
    for a in sides:
        first = len(vertices)
        disc(0, 0, 0.074, 0.353, bone, 20)
        disc(0, 0, 0.083, 0.301, ink, 20)
        move(first, 3.811, 3.623, 0.779, a * pi / 2)
        text("O&S", 3.811 + 0.092 * a, 3.623, 0.779, 0.416, 0.146, bone, a * pi / 2)


def jack(w):
    # The first window is under the edge of the house at 28.
    box(0, 1.853, -0.057, w, 4.53, 0.243, iron)
    box(0, 3.692, 0.237, w, 0.848, 0.562, bone)
    display(-4.664, 2.232, 3.557, iron, True)
    arch_head(-4.664, 2.147, 2.669, 0.83, 4.109, bone)
    for x, c, p in [(-5.118, navy, cream), (-4.236, bone, "466087")]:
        window_model(x, 0.291, c, p)
    for x in (-5.85, -3.39, -0.947, 1.701, 3.751, 5.834):
        box(x, 1.907, 0.249, 0.263, 4.433, 0.622, bone)
        box(x, 0.246, 0.25, 0.281, 0.962, 0.637, stone)
    door(-2.163, 2.187, 3.306)
    door(0.382, 2.412, 3.306)
    display(2.731, 1.868, 3.306)
    window_model(2.731, 0.273, "849a9b", ink, True)
    door(4.794, 1.837, 3.306, iron)
    for k in range(4):
        plane(4.473, 1.04 + k * 0.243, 0.197, 0.311, 0.212, [blue, cream, "d64e3c", silver][k])
    for x in (-2.163, 0.382, 2.731):
        box(x, 3.693, 0.534, 1.066, 0.915, 0.137, ink)
        for word, y in [("JACK&", 3.866), ("JONES", 3.518)]:
            text(word, x, y, 0.609, 0.897, 0.285, bone)
    blade(3.831, 3.703, 0.791, 0.792, ink, "J&J")
    text("26", 5.806, 2.078, 0.578, 0.132, 0.138, ink)


def rendered(w, H, house):
    tint = "e8d7b4" if house else "f4f1e8"
    extend_roof(w, H, 3.749, 6.071, tint)
    box(0, (4.081 + H) / 2, 0.027, w, H - 4.081, 0.209, tint)
    cornice(w, H - 0.242)
    for j in range(2):
        y = 6.063 + (H - 7.821) * j
        for x in row(w - 0.457, 4):
            sash(x, y, 1.279 if house else 1.489, 2.254 if not j else 1.952, 2, 0, bone)
            if house:
                box(x, y + 1.162, 0.258, 1.609, 0.213, 0.213, limestone)
                box(x, y + 1.2, 0.297, 0.221, 0.374, 0.207, cream)
                arc(x, y + 1.172, 0.374, 0.731, 0.148, 0.053, sand)
        box(0, y - 1.29, 0.201, w, 0.155, 0.238, limestone)
    span, x = (4.972, -1.306) if house else (4.412, 0)
    box(x, 4.322, 0.412, span, 0.234, 0.944, limestone)
    railing(x, 4.454, span - 0.106, 0.815)
    for a in sides:
        box(x + a * span * 0.329, 4.118, 0.471, 0.304, 0.483, 0.526, sand, -a * 0.111)


def maison(i, w, grade):
    h, cap = 29.584 - grade, 30.483 - grade
    box(0, 1.805, -0.057, w, 4.553, 0.243, ink)
    box(0, (cap + h) / 2, 0.211, w, cap - h, 0.701, ink)
    text("Maison 123", 0, cap - 0.312, 0.581, 2.677, 0.341)
    text("PARIS", 0, cap - 0.671, 0.581, 0.682, 0.113)
    for a in sides:
        box(a * (w / 2 - 0.121), 1.481, 0.22, 0.242, 3.833, 0.618, ink)
    if i == 6:
        display(0, w - 0.542, h, ink, True)
        for a in sides:
            window_model(a * 0.744, 0.245, bone if a > 0 else "49647e", navy, a > 0)
            x = a * 1.795
            turned(x, 0.217, 0.254, [(0, 0.124), (0.335, 0.171), (0.383, 0.183)], "b27b62", 8)
            for b in (-1, 0, 1):
                rod((x, 0.524, 0.27), (x + b * 0.224, 1.153 - abs(b) * 0.211, 0.252), 0.061, "69885a", 6)
    else:
        door(0, 2.431, h)
        for a in sides:
            x = a * 2.309
            display(x, 2.123, h, ink, True)
            plane(x, 1.459, 0.114, 1.745, 2.678, "d1998d")
            window_model(x, 0.268, "e4c4a0" if a < 0 else "884a5a", cream, True)


def torfs(w, grade):
    # The coach entrance and its fanlight occupy the central bay of the
    # whole mansion. The leftmost shop windows continue almost to C&A.
    x = 3.115
    cap = 30.483 - grade
    box(0, 1.816, -0.057, w, 4.677, 0.243, iron)
    # End the flat course at the jamb so the fanlight can rise above it.
    edge = x - 1.719
    box((edge - w / 2) / 2, cap - 0.318, 0.218, edge + w / 2, 0.648, 0.629, stone)
    box(5.097, cap - 0.318, 0.218, 0.534, 0.648, 0.629, stone)
    for u in (-4.213, -2.059, 0.095):
        display(u, 1.947, 3.257, lead, True)
        shoe_rack(u, 1.737, True)
        box(u, 2.978, 0.531, 1.953, 0.453, 0.079, iron)
        text("TORFS", u, 2.971, 0.578, 1.192, 0.234, bone)
    for u in (-5.212, -3.151, -0.998, 1.168, 5.092):
        box(u, 1.732, 0.191, 0.287, 4.318, 0.682, stone)
        for k in range(7):
            box(u, k * 0.53 + 0.382, 0.548, 0.304, 0.487, 0.093, "b6afa4")
    door(x, 3.478, 3.894, lead)
    arch_head(x, 3.443, 2.528, 1.294, cap, stone)
    box(x, 2.493, 0.541, 3.518, 0.597, 0.196, ink)
    text("TORFS", x, 2.51, 0.647, 2.061, 0.393, bone)
    for a in sides:
        plane(x + a * 1.396, 2.502, 0.648, 0.139, 0.366, ochre)
        for h in (0.507, 0.721, 1.134, 1.718):
            plane(x + a * 1.484, h, 0.199, 0.216, 0.147, ochre)
    for j in range(1, 8):
        t = j * pi / 8
        rod((x, 2.589, 0.173), (x + 1.692 * cos(t), 2.589 + 1.213 * sin(t), 0.173), 0.026, stone, 5)
    blade(-4.617, 4.213, 0.684, 3.032, "ffd525", "TORFS", ink, True)


def dormer(x, y, w):
    box(x, y + 0.767, -0.546, w, 1.665, 1.633, lead)
    sash(x, y + 0.794, w - 0.358, 1.039, 2, 0, bone, 0.31)
    box(x, y + 1.631, -0.552, w + 0.277, 0.154, 1.926, slate)


def palace(w, H):
    # Fit the single seven-bay elevation to the two retail units below.
    extend_roof(w, H, 8.724, 6.821, stone)
    box(0, (3.94 + H) / 2, 0.023, w, H - 3.94, 0.214, "aaa498")
    cornice(w, H - 0.243)
    for x in row(w - 0.535, 7):
        for j in range(2):
            h = 6.869 + 4.352 * j
            sash(x, h, 1.45, 2.905 if not j else 2.507, 2, 2, bone)
            for a in sides:
                box(x + a * 0.849, h, 0.231, 0.199, 3.302, 0.152, limestone)
                box(x + a * 0.853, h + 1.518, 0.285, 0.321, 0.224, 0.231, sand)
            arc(x, h + 1.551, 0.334, 0.92, 0.297, 0.133, limestone)
            box(x, h + 1.799, 0.331, 0.321, 0.539, 0.262, "c1bba8")
            disc(x, h + 1.816, 0.468, 0.108, slate, 8)
            for t in range(6):
                disc(x + 0.072 * cos(t * pi / 3), h + 1.816 + 0.072 * sin(t * pi / 3), 0.473, 0.04, cream, 6)
        balusters(x, 4.758, 2.237, 0.47)
    for x in row(w + 2.036, 8):
        box(x, 9.034, 0.23, 0.371, 9.361, 0.364, stone)
        for y in (4.692, 8.721, 13.482):
            box(x, y, 0.286, 0.522, 0.252, 0.459, limestone)
    for y in (4.317, 9.128, 13.587):
        box(0, y, 0.266, w, 0.184, 0.593, sand)
        box(0, y + 0.151, 0.288, w, 0.129, 0.728, limestone)
    box(0, 4.278, 0.719, 6.835, 0.228, 1.399, limestone)
    balusters(0, 4.432, 6.639, 1.259)
    for a in sides:
        box(a * 2.7, 4.074, 0.607, 0.403, 0.689, 0.897, sand)
        dormer(a * 6.324, H, 1.746)
        rod((a * 3.956, H - 0.381, 0.524), (0, H + 1.117, 0.524), 0.152, limestone, 6)
    add([(-3.946, H - 0.36, 0.423), (3.946, H - 0.36, 0.423), (0, H + 1.124, 0.423)], [(0, 1, 2)], stone)
    disc(0, H + 0.178, 0.451, 0.414, limestone)
    disc(0, H + 0.178, 0.462, 0.302, slate)


def snipes(w, H):
    brick = "963f33"
    # The simplified street tile runs to the eaves. Raise the stepped
    # outline above the wall, tying the back into the existing roof.
    eaves = H + 0.775
    shell(w, eaves, brick, 4.051, True, 3.143, iron)
    for x in row(w - 0.531, 3):
        for j in range(2):
            y = 6.342 + 4.331 * j
            sash(x, y, 1.598, 2.851, 2, 2, limestone)
            for a in sides:
                box(x + a * 0.91, y, 0.218, 0.173, 3.487, 0.203, limestone)
                arc(x + a * 0.393, y + 1.457, 0.318, 0.411, 0.391, 0.086, limestone)
            box(x, y + 1.71, 0.325, 0.159, 0.504, 0.119, cream)
    for h in (4.369, 5.119, 8.407, 8.898, 12.853, 13.196):
        box(0, h, 0.157, w, 0.126, 0.112, sand)
    for j in range(6):
        span = w - 0.35 - 1.304 * j
        y = eaves + 0.454 * j
        with finish("Brick"):
            box(0, y + 0.212, -0.345, span, 0.444, 0.99, brick)
        box(0, y + 0.432, 0.109, span + 0.115, 0.111, 0.331, limestone)
    sash(0, eaves + 1.019, 1.318, 1.297, 2, 1, cream, 0.335)
    arc(0, eaves + 1.713, 0.42, 0.777, 0.421, 0.068, sand)
    for x in (-4.025, -1.247, 1.874, 4.046):
        box(x, 1.474, 0.241, 0.371, 3.693, 0.614, iron)
        for y in row(3.045, 9):
            plane(x, 1.554 + y, 0.552, 0.319, 0.307, slate)
    door(0.314, 2.753, 3.143)
    for x, width in [(-2.629, 2.394), (2.968, 1.832)]:
        display(x, width, 3.143)
        shoe_rack(x, width - 0.223, False)
    text("snipes", 0.288, 3.56, 0.538, 2.408, 0.524, bone)
    plane(1.562, 3.827, 0.538, 0.194, 0.164, "ed681e")
    blade(3.821, 3.671, 0.964, 0.786, ink, "snipes")


def pull_window(w, H):
    brick = "913f31"
    extend_roof(w, H - 2.151, 5.191, 5.734, brick)
    shell(w, H - 2.151, brick, 4.435, True, 4.236, stone)
    crest(0, H - 2.244, w - 0.303, brick)
    bow(w, 4.571, 3.329, True)
    for x in row(w - 0.93, 3):
        sash(x, 9.553, 1.065, 2.197, 2, 1, cream)
        arc(x, 10.641, 0.352, 0.616, 0.444, 0.11, limestone)
    for x in row(2.443, 6):
        disc(x, 4.794, 0.777, 0.136, limestone, 8)
        disc(x, 4.794, 0.781, 0.069, sand, 8)
    display(0, 4.525, 4.241, iron, True)
    arch_head(0, 4.431, 2.798, 1.377, 4.447, stone)
    for a in sides:
        box(a * 2.503, 2.093, 0.218, 0.38, 4.838, 0.647, stone)
        box(a * 2.503, 0.377, 0.245, 0.407, 1.066, 0.702, lead)
    with finish("Counter"):
        plane(0, 2.119, 0.116, 4.389, 4.178, "76939a")
        for u in row(4.393, 22):
            plane(u, 2.1, 0.123, 0.021, 4.237, "adbcbf")
        for y in row(4.232, 21):
            plane(0, 2.129 + y, 0.124, 4.407, 0.021, "adbcbf")
    for x, c, p in [(-1.297, "315178", cream), (-0.301, bone, sand), (0.65, navy, "828a9a")]:
        window_model(x, 0.318, c, p)
    text("P&B", 0, 3.031, 0.446, 2.083, 0.912, bone)
    plane(1.647, 1.578, 0.361, 0.873, 1.221, blue)
    for j, label in enumerate(["MEN'S", "WEAR", "DOWN", "STAIRS"]):
        text(label, 1.647, 1.986 - j * 0.258, 0.373, 0.679, 0.191, bone)


def bear(w, H):
    brick = "873f33"
    extend_roof(w, H, 9.226, 6.052, brick)
    shell(w, H, brick, 4.424, True, 3.244, "739193")
    dormer(0, H, 1.856)
    for x in row(w - 0.419, 3):
        for j in range(2):
            h = 6.801 + j * 4.181
            sash(x, h, 2.191, 2.857, 3, 2, cream)
            for a in sides:
                box(x + a * 1.207, h, 0.201, 0.187, 3.487, 0.161, sand)
            for a in (-1, 1):
                box(x, h + 1.601 * a, 0.227, 2.603, 0.216, 0.328, limestone)
    for x in row(w + 2.547, 4):
        box(x, 8.856, 0.213, 0.478, 9.331, 0.282, "d4bd96")
        for k in range(14):
            plane(x, 4.692 + 0.636 * k, 0.36, 0.489, 0.032, stone)
    for u in row(w - 0.017, 43):
        plane(u, 3.821, 0.529, 0.018, 1.133, "526f78")
    for h in row(1.141, 5):
        plane(0, 3.823 + h, 0.531, w, 0.022, "526f78")
    text("PULL&BEAR", -0.247, 3.829, 0.544, 4.313, 0.517, bone)
    blade(4.215, 3.821, 0.938, 0.852, iron, "P&B")
    for x in (-4.807, -1.784, 1.256, 4.794):
        box(x, 1.444, 0.207, 0.324, 3.683, 0.694, bone)
    for x in (-3.294, -0.264):
        door(x, 2.667, 3.244)
    display(3.01, 3.115, 3.244, iron, True)
    for x, c, p in [(2.017, bone, navy), (2.949, "916252", sand)]:
        window_model(x, 0.325, c, p)
    plane(4.021, 1.633, 0.391, 0.942, 2.531, "b36448")
    disc(4.021, 1.659, 0.399, 0.449, "eee1c6", 24)
    text("P&B", 4.021, 1.681, 0.404, 0.711, 0.207, iron)


if __name__ == "__main__":
    for i, (_, _, a, b, u, d, grade, eave) in enumerate(plan["fronts"]):
        with elevation(plan, (a, b), (u, d), grade) as w:
            H = eave - grade
            if i == 0:
                sisters(w, H)
            elif i <= 3:
                kiko(i, w, H, grade)
            elif i == 4:
                only(w, H)
            elif i == 5:
                jack(w)
            elif i in (6, 7):
                maison(i, w, grade)
            elif i == 8:
                torfs(w, grade)
            elif i == 9:
                snipes(w, H)
            elif i == 10:
                pull_window(w, H)
            else:
                bear(w, H)
            for idx, x, z, _, height in plan["stands"]:
                if idx == i:
                    sign_stand(i, x, z, height)
    # The party line is over a shop window in both these buildings.
    for i, j in [(5, 5), (6, 5), (8, 7)]:
        _, _, a, b, _, _, grade, top = plan["fronts"][i]
        u, d = plan["fronts"][j][4:6]
        if i == 5:
            a, b = 78.582, 12.141
        if i == 6:
            u, d = 78.582, 12.141
        if i == 8:
            grade = 26.50
        with elevation(plan, (a, b), (u, d), grade) as w:
            if i == 8:
                palace(w, top - grade)
            else:
                rendered(w, top - grade, i == 6)
    export("DiestFashion")
