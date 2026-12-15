"""Onder den Toren, Halfmaartstraat 2. Run in Blender from the repository root.
blender -b --factory-startup --python cities/leuven/bake/mamaye.py
"""

import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right, door, depth = -4.5, 5.78, 1.683, 7.24
ridge = -depth / 2
eaves = 7.082
brick, red = "b2684d", "95523b"
sand, pale, cream, grey = "ceb999", "e1d3b8", "f9f0d7", "ae9f8a"
granite, dark, steel, iron = "868789", "312d2c", "646569", "423b36"
wood, oak, black = "624839", "87694c", "28262a"
bays = [-3.17, -0.572, door, 4.418]
end = [-5.301, -1.944]


def around(start):
    move(start, left, 0, 0, -pi / 2)


def slab(x0, x1, y0, y1, z0, z1, col):
    box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, col)


def extrude(a, b, c, d, z, w, tone):
    # Join two horizontal or sloping edges with closed front, back and ends.
    add(
        [(x, y, p) for p in (z - w, z) for x, y in (a, b, c, d)],
        [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)],
        tone,
    )


def curve(x, y, w, h, t):
    return (x + w * t, y + h * (1 - t * t))


def arch(x, y, w, h, b, z, d, tone, n=18):
    for i in range(n):
        low, high = 2 * i / n - 1, 2 * (i + 1) / n - 1
        extrude(
            curve(x, y, w, h, low),
            curve(x, y, w, h, high),
            curve(x, y + b, w + b * 0.35, h, high),
            curve(x, y + b, w + b * 0.35, h, low),
            z,
            d,
            tone,
        )


# The survey tile has three full storeys and a flat edge. Replace its
# entire shell, including both pitches and the back facing the abbey.
slab(left, right, -0.41, eaves, -depth, -0.064, brick)
# Ease in to the narrow neck in two curves. The same profile guides
# the brickwork, the courses and the sandstone coping.
profile = [(eaves, 3.62), (7.865, 3.62)]
for i in range(1, 17):
    q = i * pi / 32
    profile.append((7.865 + 1.692 * sin(q), 2.028 + 1.592 * cos(q)))
for i in range(1, 17):
    q = i * pi / 32
    profile.append((11.068 - 1.511 * cos(q), 2.028 - 1.157 * sin(q)))
profile.append((11.451, 0.871))
start = len(vertices)
for (h0, w0), (h1, w1) in pairwise(profile):
    extrude((ridge - w0, h0), (ridge + w0, h0), (ridge + w1, h1), (ridge - w1, h1), 0.101, 0.376, brick)
for i in range(14):
    lo, hi = i / 7 - 1, (i + 1) / 7 - 1
    extrude(
        (ridge + 0.901 * lo, 11.451),
        (ridge + 0.901 * hi, 11.451),
        curve(ridge, 11.54, 0.901, 0.329, hi),
        curve(ridge, 11.54, 0.901, 0.329, lo),
        0.103,
        0.369,
        red,
    )
around(start)
# A central raised dormer breaks the street cornice.
dormer = 0.588
box(dormer, 7.527, -0.369, 1.802, 1.731, 1.055, red)
# A gabled end against the taller right neighbour stops sky showing
# between the slate, masonry and the adjoining model.
start = len(vertices)
for s in (-1, 1):
    a = depth / 2 * (1 + s)
    extrude(
        (min(a, depth / 2), eaves - 0.117),
        (max(a, depth / 2), eaves - 0.117),
        (max(a, depth / 2), 10.674 if s < 0 else eaves),
        (min(a, depth / 2), eaves if s < 0 else 10.674),
        0.01,
        0.31,
        red,
    )
move(start, right, 0, 0, pi / 2)
save("Mamaye_Arcade")


def pitch(x, x1, z, y, q, h, tone):
    add(
        [(u, v - t, w) for t in (0, 0.149) for u, v, w in [(x, y, z), (x1, y, z), (x1, h, q), (x, h, q)]],
        [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (2, 6, 7, 3), (0, 3, 7, 4), (1, 5, 6, 2)],
        tone,
    )


pitch(left + 0.148, right, 0.132, eaves + 0.089, ridge, 10.81, "53565e")
pitch(left + 0.148, right, ridge, 10.81, -depth - 0.148, eaves + 0.095, "545862")
rod((left + 0.133, 10.812, ridge), (right, 10.812, ridge), 0.105, "383940", 10)
# Flashing up the two sides of the roof window.
for s in (-1, 1):
    x = dormer + s * 0.904
    add([(x, 7.094, 0.172), (x, 8.398, 0.172), (x, 8.398, -1.372), (x, 7.094, -0.074)], [(0, 1, 2, 3)], "555359")
pitch(dormer - 0.923, dormer + 0.923, 0.165, 8.488, -1.526, 8.528, "515157")
save("Mamaye_Tile")

# Thin moulded drip edges run continuously over the bell and finish
# in a curved pediment. The roof window has a smaller stone neck.
start = len(vertices)
for (a, w), (b, v) in pairwise(profile):
    for s in (-1, 1):
        x, z = ridge + w * s, ridge + v * s
        rail = 0.094 * s
        extrude((x - rail, a), (x + rail, a), (z + rail, b), (z - rail, b), 0.147, 0.439, sand)
        rod((x, a, 0.147), (z, b, 0.147), 0.031, pale, 7)
for h, w in ((7.079, 3.59), (7.872, 3.547), (8.652, 3.349), (9.463, 2.489), (10.26, 1.033), (11.091, 0.867)):
    box(ridge, h, 0.108, w * 2, 0.104, 0.101, sand)
for h in (6.974, 7.806, 11.424):
    w = 7.337 if h < 11 else 1.959
    box(ridge, h, 0.099, w, 0.062, 0.293, grey)
    box(ridge, h + 0.067, 0.102, w + 0.045, 0.098, 0.338, pale)
arch(ridge, 11.513, 0.973, 0.344, 0.104, 0.206, 0.501, sand)
arch(ridge, 11.619, 1.027, 0.344, 0.083, 0.237, 0.563, grey)
box(ridge, 11.976, -0.039, 0.882, 0.285, 0.445, red)
box(ridge, 12.129, -0.042, 0.931, 0.071, 0.515, sand)
around(start)
for s in (-1, 1):
    x = dormer + s * 0.681
    box(x, 7.622, 0.154, 0.288, 1.367, 0.294, sand)
    for j in range(6):
        w = 0.396 - j * 0.035
        box(dormer + s * (0.545 + w / 2), 8.314 + 0.06 * j, 0.162, w, 0.061, 0.274, sand)
box(dormer, 8.414, 0.167, 1.369, 0.208, 0.322, pale)
box(dormer, 8.692, 0.121, 1.211, 0.368, 0.326, sand)
arch(dormer, 8.826, 0.689, 0.292, 0.106, 0.329, 0.401, grey)
arch(dormer, 8.751, 0.594, 0.281, 0.09, 0.313, 0.375, pale)
box(dormer, 7.047, 0.182, 2.087, 0.177, 0.33, pale)
save("Mamaye_Gable")

# Facing the church, three high windows and a later segmental arch.
# The opening positions above match the four bays on the ground.
windows = []
for side in [False, True]:
    for level, (bottom, top) in enumerate(((0.527, 3.195), (4.31, 6.52))):
        for i, x in enumerate(end if side else bays):
            if (not level and x == door) or (side and level and i == 0):
                continue
            windows.append((side, x, bottom, top, 1.393 if side else 1.287))
for x in end:
    windows.append((True, x, 7.948, 8.593, 0.684))

for side, a, b in [(False, left, right), (True, -depth, 0)]:
    start = len(vertices)
    for h in (1.365, 2.248, 3.223, 3.946, 4.996, 5.862, 6.579):
        edge = a
        spans = [(x - w / 2, x + w / 2) for g, x, lo, hi, w in windows if g == side and lo <= h <= hi]
        if h < 2.8 and not side:
            spans.append((door - 0.749, door + 0.749))
        for lo, hi in sorted(spans):
            slab(edge, lo, h - 0.052, h + 0.052, -0.084, 0.156, pale if h == 3.223 else sand)
            edge = hi
        slab(edge, b, h - 0.052, h + 0.052, -0.084, 0.156, pale if h == 3.223 else sand)
    for lo, hi in ([(a, b)] if side else [(a, door - 0.706), (door + 0.706, b)]):
        for i in range(4):
            slab(lo, hi, -0.405 + i * 0.225, -0.184 + i * 0.225, -0.113, 0.138, "bfb7a8")
        slab(lo, hi, 0.457, 0.518, -0.063, 0.194, grey)
    for i in range(31):
        w = 0.24 + i % 2 * 0.191
        x = b - w * 0.5 if side else a + w * 0.5
        box(x, 0.574 + i * 0.209, 0.085, w, 0.196, 0.231, pale if i % 2 else sand)
    if side:
        box(-0.591, 2.561, 0.253, 0.855, 0.172, 0.037, "274989")
        sign("Sint-Geertruiabdij", -0.591, 2.561, 0.276, 0.704, 0.083, cream)
        around(start)
box(left - 0.079, 3.698, 0.049, 0.204, 6.54, 0.231, sand)
# Pale return stones alternate around each dark-painted frame.
for side, x, h, top, w in windows:
    start = len(vertices)
    n = round((top - h) / 0.223)
    for s in (-1, 1):
        for i in range(n):
            radius = 0.093 if i % 3 else 0.194
            box(
                x + s * (w + radius - 0.017) * 0.5,
                h + (i + 0.5) * (top - h) / n,
                0.04,
                radius,
                (top - h) / n - 0.009,
                0.265,
                grey if i % 4 == 1 else sand,
            )
    box(x, h - 0.04, 0.119, w + 0.224, 0.074, 0.267, steel)
    box(x, top + 0.033, 0.052, w + 0.235, 0.088, 0.273, pale)
    if side:
        around(start)
save("Mamaye_Sandstone")

# Glass is set back from the projecting stone. The three narrow
# fanlights below carry warm rings reflected from the dining room.
for side, x, h, top, w in windows:
    start = len(vertices)
    # The attic brickwork steps forward from the wall at the eaves.
    tone = "384750" if h > 2 else "2c3030"
    box(x, (h + top) / 2, 0.103 if h > 7 else 0.051, w - 0.066, top - h - 0.043, 0.035, tone)
    if side:
        around(start)
box(dormer, 7.752, 0.188, 1.083, 1.121, 0.048, "465461")
box(door, 1.61, 0.062, 1.017, 1.434, 0.037, "323535")
save("Mamaye_Glass")

for side, x, h, top, w in windows:
    start = len(vertices)
    for s in (-1, 1):
        box(x + s * (w - 0.066) / 2, (h + top) / 2, 0.082, 0.068, top - h, 0.102, dark)
    for y in (h + 0.027, top - 0.026):
        box(x, y, 0.084, w - 0.12, 0.063, 0.091, iron)
    if h < 7:
        box(x, top - 0.583, 0.083, w - 0.104, 0.102, 0.107, iron)
        box(x, (h + top - 0.563) / 2, 0.083, 0.073, top - h - 0.593, 0.096, dark)
        if h < 2:
            for j in range(7):
                box(x - 0.336 + 0.108 * j, h + 0.399, 0.076, 0.061, 0.678, 0.012, "554039" if j % 2 else "453931")
            box(x, h + 0.739, 0.078, 0.811, 0.051, 0.016, oak)
            for s in (-1, 1):
                box(x + s * 0.328, top - 0.861, 0.075, 0.217, 0.022, 0.009, "a67643")
    if side:
        around(start)
box(dormer, 7.704, 0.244, 0.056, 1.188, 0.092, iron)
box(dormer, 8.068, 0.235, 1.098, 0.088, 0.083, iron)
for a, b in ((left, dormer - 1.024), (dormer + 1.024, right)):
    slab(a, b, 6.927, 7.009, 0.006, 0.246, iron)
    slab(a, b, 7.014, 7.101, -0.129, 0.319, "474948")
    rod((a, 7.097, 0.302), (b, 7.097, 0.302), 0.044, "626466")
for x in (left + 0.194, right - 0.116):
    rod((x, 0.035, 0.224), (x, 6.997, 0.224), 0.062, "7c7a77", 12)
    for h in (0.99, 3.795, 5.825, 6.897):
        turned(x, h, 0.224, [(0, 0.072), (0.057, 0.072)], steel, 12)
        box(x, h + 0.023, 0.123, 0.062, 0.047, 0.162, iron)
# The iron wall ties sit over the two pale stone panels.
for side, centres in ((False, [-2.223, -0.120, 3.15, 5.04]), (True, [-6.373, ridge, -0.707])):
    start = len(vertices)
    for x in centres:
        for h in (3.703, 6.618):
            box(x, h, 0.222, 0.036, 0.892, 0.053, iron)
            rod((x, h, 0.092), (x, h, 0.287), 0.046, iron)
            for s in (-1, 1):
                box(x, h + s * 0.442, 0.226, 0.069, 0.061, 0.064, iron)
    if side:
        around(start)
save("Mamaye_Joinery")

# The incised panels have shaped ends. Keep both historical inscriptions
# in place, with the present restaurant's name confined to the door.
for side, x, w, words in (
    (False, 0.468, 4.876, [("ONDER", -1.061, 1.637), ("DEN", 0.485, 0.964), ("TOREN", 1.921, 1.627)]),
    (True, ridge, 4.413, [("BIEREN", ridge - 1.09, 1.948), ("ARTOIS", ridge + 1.09, 1.948)]),
):
    start = len(vertices)
    box(x, 3.643, 0.091, w, 0.425, 0.164, "dfd4bd")
    for s in (-1, 1):
        for j in range(3):
            oval(x + s * (w * 0.5 + 0.057), 3.523 + j * 0.117, 0.115, 0.126, 0.094, 0.049, pale, 9)
        box(x, 3.643 + s * 0.201, 0.174, w + 0.126, 0.036, 0.043, sand)
    for text, centre, width in words:
        sign(text, centre, 3.643, 0.183, width, 0.266, "877c68")
        sign(text, centre + 0.008, 3.655, 0.186, width, 0.266, "aa9076")
    if side:
        around(start)
save("Mamaye_Inscription")

# A shallow segmental arch with separate mouldings and a raised key.
for s in (-1, 1):
    for offset, w, z, col in (
        (0.619, 0.104, 0.139, steel),
        (0.715, 0.104, 0.193, granite),
        (0.787, 0.035, 0.223, "bdb5ac"),
    ):
        box(door + s * offset, 1.308, z - 0.112, w, 2.492, 0.229, col)
    box(door + s * 0.703, 0.347, 0.091, 0.304, 0.557, 0.257, steel)
    box(door + s * 0.703, 2.528, 0.096, 0.337, 0.11, 0.305, granite)
arch(door, 2.449, 0.575, 0.221, 0.103, 0.155, 0.204, steel)
arch(door, 2.546, 0.689, 0.215, 0.106, 0.192, 0.28, granite)
arch(door, 2.646, 0.731, 0.214, 0.064, 0.209, 0.317, "bbb8ae")
arch(door, 2.706, 0.785, 0.21, 0.036, 0.226, 0.318, steel)
extrude(
    (door - 0.074, 2.703), (door + 0.074, 2.703), (door + 0.123, 3.011), (door - 0.123, 3.011), 0.26, 0.209, granite
)
box(door, 1.274, -0.009, 1.178, 2.495, 0.129, "4d5054")
for s in (-1, 1):
    box(door + s * 0.537, 1.491, 0.073, 0.054, 2.029, 0.064, "5b5754")
for h in (0.854, 2.357):
    box(door, h, 0.072, 1.06, 0.062, 0.066, steel)
for i in range(14):
    lo, hi = i / 7 - 1, (i + 1) / 7 - 1
    extrude(
        (door + lo * 0.593, 2.36),
        (door + hi * 0.593, 2.36),
        curve(door, 2.449, 0.593, 0.212, hi),
        curve(door, 2.449, 0.593, 0.212, lo),
        0.061,
        0.132,
        black,
    )
rod((door + 0.418, 1.18, 0.136), (door + 0.418, 1.522, 0.136), 0.018, sand)
for h in (1.182, 1.522):
    rod((door + 0.418, h, 0.067), (door + 0.418, h, 0.136), 0.014, sand)
box(door - 0.275, 1.669, 0.093, 0.379, 0.537, 0.022, "393532")
box(door + 0.177, 1.631, 0.091, 0.315, 0.442, 0.017, pale)
sign("MENU", door - 0.275, 1.841, 0.117, 0.249, 0.072, pale)
for i in range(7):
    for s in (-1, 1):
        x = door - 0.268 if s < 0 else door + 0.173
        box(x, 1.74 - i * 0.045, 0.108, 0.216 if i % 2 else 0.162, 0.009, 0.006, cream if s < 0 else grey)
box(door + 0.958, 2.194, 0.126, 0.174, 0.196, 0.112, "445376")
sign("2", door + 0.958, 2.194, 0.191, 0.078, 0.103, cream)
for j in range(2):
    box(door - 1.084, 1.497 + j * 0.237, 0.168, 0.414, 0.198, 0.101, steel)
    box(door - 1.084, 1.497 + j * 0.237, 0.224, 0.358, 0.157, 0.022, cream)
    for i in range(4):
        box(door - 1.084, 1.539 + j * 0.237 - i * 0.032, 0.239, 0.23, 0.012, 0.007, grey)
save("Mamaye_Door")

sign("Mamaye", door, 2.501, 0.072, 0.781, 0.123, "e8b66d")
for side, x, h, top, w in windows:
    if h > 2:
        continue
    start = len(vertices)
    points = [(x + 0.241 * cos(j * pi / 8), 2.153 + 0.081 * sin(j * pi / 8), 0.081) for j in range(17)]
    for a, b in pairwise(points):
        rod(a, b, 0.008, "ecac53", 5)
    if side:
        around(start)
save("Mamaye_Led")


# Boards wrap onto Sint-Geertruiabdij. Split the rows around the
# existing tree and its guard to keep the seating clear.
def deck(a, b, z0, z1, n):
    slab(a, b, -0.064, 0.194, z0, z1, "45382e")
    for j in range(n):
        low = z0 + j * (z1 - z0) / n
        slab(a, b, 0.187, 0.24, low, low + (z1 - z0) / n - 0.006, ["795c48", "806550", "75614d", "826651"][j % 4])


deck(-6.734, -4.455, -6.715, -0.007, 44)
deck(-6.734, 5.713, -0.007, 1.261, 8)
deck(-6.734, -4.435, 1.261, 2.447, 8)
deck(-3.241, 5.713, 1.261, 2.447, 8)
# Return the middle bay around the tree guard. Bring both the deck
# edge and the railing in 30 cm where the pavement passes the tree.
tree_left, tree_right = -4.882, -3.03
deck(-6.734, tree_left, 2.447, 2.814, 3)
deck(tree_left, tree_right, 2.447, 2.514, 1)
deck(tree_right, 5.713, 2.447, 2.814, 3)
for y, start, stop in [(0.12, 2.863, 3.206), (0.24, 2.774, 2.886)]:
    slab(door - 0.992, door + 0.992, -0.093, y, start, stop, "96745b")
    slab(door - 0.983, door + 0.983, y - 0.034, y, stop - 0.03, stop + 0.011, "bd9271")
for a, b in [(-6.734, tree_left), (tree_right, 0.673), (2.693, 5.713)]:
    box((a + b) / 2, 0.137, 2.791, b - a, 0.189, 0.067, wood)
box((tree_left + tree_right) / 2, 0.137, 2.491, tree_right - tree_left, 0.189, 0.067, wood)
save("Mamaye_Deck")


def fence(a, b, n, planters):
    w = (b - a) / n
    for j in range(n + 1):
        x = a + j * w
        box(x, 0.715, 0, 0.087, 1.01, 0.087, oak)
        box(x, 1.215, 0, 0.112, 0.037, 0.106, "a18a69")
    for y, h in ((0.42, 0.158), (0.786, 0.11), (1.174, 0.116)):
        box((a + b) / 2, y, 0.015, b - a + 0.044, h, 0.078, "79624a" if y > 0.8 else "5e4d3e")
    for j in planters:
        x = a + (j + 0.5) * w
        box(x, 1.322, 0.052, 1.146, 0.21, 0.243, iron)
        box(x, 1.404, 0.052, 1.182, 0.056, 0.269, "625449")
        for i in range(13):
            p = x + (i - 6) * 0.079
            q = 0.055 + sin(i * 2.4) * 0.068
            h = 1.583 + cos(i * 3.71) * 0.066
            rod((p, 1.414, q), (p + cos(i) * 0.047, h, q), 0.008, "42633a", 4)
            oval(p, h - 0.084, q, 0.062, 0.098, 0.064, "63834a" if i % 2 else "48723d", 5)
            if i % 3:
                turned(
                    p,
                    h - 0.047,
                    q,
                    [(0, 0.031), (0.082, 0.029), (0.143, 0.012)],
                    "a986bd" if i % 2 else "785683",
                    6,
                )


for a, b, n, baskets, d in [
    (-6.734, tree_left, 1, [0], 2.781),
    (tree_left, tree_right, 1, [], 2.481),
    (tree_right, 0.673, 2, [0, 1], 2.781),
    (2.693, 5.713, 2, [0, 1], 2.781),
]:
    start = len(vertices)
    fence(a, b, n, baskets)
    move(start, 0, 0, d)
for u in (tree_left, tree_right):
    for y, h in ((0.137, 0.189), (0.42, 0.158), (0.786, 0.11), (1.174, 0.116)):
        box(u, y, 2.638, 0.076, h, 0.302, oak)
for u, base, top, angle, posts in [(-6.704, -6.7, 2.78, -pi / 2, 5), (5.679, -2.78, -0.206, pi / 2, 2)]:
    start = len(vertices)
    fence(base, top, posts, [1, 3] if posts == 5 else [])
    move(start, u, 0, 0, angle)
start = len(vertices)
fence(4.578, 6.678, 1, [])
move(start, 0, 0, -6.691, pi)
save("Mamaye_Rail")


def seat(x, z, angle):
    start = len(vertices)
    for s in (-1, 1):
        for t in (-1, 1):
            box(s * 0.191, 0.463, t * 0.177, 0.053, 0.446, 0.048, iron)
        rod((s * 0.19, 0.687, 0.18), (s * 0.19, 1.097, 0.239), 0.023, wood)
    for j in range(4):
        box(0, 0.676, -0.156 + j * 0.101, 0.454, 0.041, 0.093, wood)
    for j in range(3):
        box(0, 0.885 + j * 0.082, 0.198 + j * 0.014, 0.423, 0.059, 0.034, oak)
    move(start, x, 0, z, angle)


def table(x, z, across):
    turned(x, 0.241, z, [(0, 0.27), (0.031, 0.28), (0.103, 0.058), (0.682, 0.049), (0.715, 0.183)], iron, 10)
    for i in range(5):
        box(x, 0.983, z - 0.26 + i * 0.13, 0.671, 0.064, 0.125, oak if i % 2 else "816349")
    # Low tumblers and a tea light.
    for s in (-1, 1):
        turned(x + s * 0.18, 1.018, z + s * 0.173, [(0, 0.04), (0.101, 0.044), (0.109, 0.046)], "8c9389", 8)
    turned(x, 1.011, z, [(0, 0.061), (0.084, 0.052), (0.087, 0.043)], "f8ce90", 10)
    for s in (-1, 1):
        if across:
            seat(x + s * 0.591, z, s * pi / 2)
        else:
            seat(x, z + s * 0.591, 0 if s == 1 else pi)


for x in (-5.694, -2.508, -0.393, 4.291):
    table(x, 1.46, False)
for z in (-1.077, -3.59, -5.684):
    table(-5.628, z, True)
save("Mamaye_Tables")

# Two folded parasols and a single open dark canopy left of the stairs.
for x, z in [(3.481, 1.734), (-5.527, -2.34), (-1.415, 1.553)]:
    turned(x, 0.237, z, [(0, 0.237), (0.048, 0.264), (0.154, 0.102)], iron, 12)
    rod((x, 0.31, z), (x, 2.969, z), 0.027, steel)
    if x != -1.415:
        turned(x, 1.307, z, [(0, 0.192), (0.56, 0.081), (0.981, 0.148), (1.345, 0.155), (1.592, 0.052)], black, 9)
        turned(x, 1.858, z, [(0, 0.109), (0.059, 0.102)], oak, 12)
        for k in range(9):
            c, s = cos(k * 2 * pi / 9), sin(k * 2 * pi / 9)
            rod((x + c * 0.195, 1.319, z + s * 0.195), (x + c * 0.088, 1.878, z + s * 0.088), 0.009, "4e4540", 5)
    else:
        turned(x, 2.474, z, [(0, 1.259), (0.084, 1.265), (0.411, 0.242), (0.454, 0.075)], black, 8)
        for k in range(8):
            c, s = cos(k * pi / 4), sin(k * pi / 4)
            rod((x, 2.925, z), (x + 1.231 * c, 2.542, z + 1.231 * s), 0.012, iron, 6)
            rod((x, 2.341, z), (x + 0.96 * c, 2.481, z + 0.96 * s), 0.013, iron, 6)
    oval(x, 2.972, z, 0.047, 0.061, 0.047, iron, 8)
# Olive trees in tapered tubs, set clear of the stairway.
for x, z in [(0.362, 0.526), (2.873, 0.527), (5.207, 0.781), (-5.701, 0.197)]:
    turned(x, 0.239, z, [(0, 0.145), (0.377, 0.211), (0.416, 0.242), (0.472, 0.236)], "454345", 11)
    rod((x, 0.627, z), (x, 1.544, z), 0.038, wood)
    for i in range(21):
        a, b = cos(i * 2.4), sin(i * 2.4)
        width = 0.179 + cos(i * 1.6) * 0.145
        y = 1.345 + 0.268 * sin(i * 0.671)
        rod((x, 1.041, z), (x + width * a, y, z + width * b), 0.012, wood, 5)
        oval(x + width * a, y, z + width * b, 0.122, 0.156, 0.106, ["436040", "71844b", "5e743f"][i % 3], 6)
save("Mamaye_Canopy")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Mamaye.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
