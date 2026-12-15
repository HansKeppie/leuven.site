"""Paul Delvauxwijk 1 and the return along Donkerstraat.

blender -b --factory-startup --python cities/leuven/bake/delvaux.py

Local metres with Y up. The angular glass door
and three display panes share a single room. The four shutter curtains
and lights have separate meshes so the game clock can switch the display.
"""

import sys
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(326)
white, ivory, silver, aluminium, iron, lead, black = (
    "f7f6f1",
    "e1e2db",
    "bbbcb8",
    "959897",
    "3d4149",
    "5d5c61",
    "26252b",
)
blue, ink, brown, ochre, cobalt, red = "3160a6", "203e75", "4d372e", "c7a367", "2c629a", "bd4c49"
plinth, sandstone, mortar = "92897f", "c5b6a7", "c7bbaf"
brick = ["815444", "74493d", "735246", "886054", "714439", "966859", "704a40", "815c50"]
arch = ["67453e", "5b4844", "73534b", "594d4e", "614c46"]
# Start of the lane, diagonal centre, then the return. The cut is
# measured along the two vertices shared by the wall and the roof.
lane = (0, 0, 0)
cut = (-3.7, -0.735, -atan2(1.45, 1.14))
side = (-5.11, -3.89, -atan2(4.86, 1.68))
half_cut, half_side = hypot(1.45, 1.14) / 2, hypot(4.86, 1.68) / 2
lobby = 1.371
# Casing, sill, head, clear opening. The left opening in the lane
# and the two on Donkerstraat are display windows, not entrances.
displays = [(lane, -1.636, 1.695, 0.304), (side, -1.279, 1.431, 0.298), (side, 1.035, 1.422, 0.298)]
entrance = (cut, 0, 1.126, -0.094)
levels = [(lane, -3.13, 3.19), (cut, -half_cut, half_cut), (side, -half_side, half_side)]


def pose(index, face):
    x, z, a = face
    move(index, x, 0, z, a)


def slab(left, right, lo, hi, z, depth, colour):
    box((left + right) * 0.5, (lo + hi) * 0.5, z, right - left, hi - lo, depth, colour)


def pane(left, right, lo, hi, z, colour):
    add([(left, lo, z), (right, lo, z), (right, hi, z), (left, hi, z)], [(0, 1, 2, 3)], colour)


def disk(x, y, z, r, c, n=18):
    points = [(x + r * cos(tau * i / n), y + r * sin(tau * i / n), z) for i in range(n)]
    add(points, [tuple(range(n))], c)


def brickwork(left, right, lo, hi, depth, palette=brick):
    rows = max(1, round((hi - lo) / 0.081))
    step = (hi - lo) / rows
    for j in range(rows):
        y = lo + j * step
        x = left - 0.095 * (j % 2)
        while x < right:
            u = max(left, x + 0.004)
            v = min(right, x + 0.194)
            if v - u > 0.008:
                pane(u, v, y + 0.004, y + step - 0.004, depth, rng.choice(palette))
            x += 0.198


def arch_head(x, y, w):
    # Splayed headers with a shallow rise at centre.
    count = int(w / 0.157) * 2 + 3
    for i in range(count):
        t = (i + 0.5) / count - 0.5
        box(
            x + t * (w + 0.111),
            y + 0.119 + 0.086 * cos(t * pi),
            0.129,
            (w + 0.061) / count,
            0.213,
            0.053,
            rng.choice(arch),
            -t * 0.279,
        )
    trail = [(x + (j / 18 - 0.5) * w, y + 0.087 * sin(pi * j / 18), 0.118) for j in range(19)]
    for p, q in pairwise(trail):
        rod(p, q, 0.016, iron, 5)


def seals(x, w, y, top):
    for k in [-1, 1]:
        box(x + k * w * 0.5, (y + top) / 2, -0.035, 0.069, top - y, 0.285, sandstone)
        box(x + k * (w * 0.5 - 0.017), (y + top) / 2, 0.094, 0.042, top - y, 0.043, aluminium)


for face, left, right in levels:
    index = len(vertices)
    spans = [(x, w, sill) for wall, x, w, sill in displays + [entrance] if wall == face]
    if face == lane:
        spans.append((lobby, 1.117, 0.226))
    prev = left
    for x, w, sill in spans + [(right, 0, 0)]:
        a, b = x - w * 0.5, x + w * 0.5
        slab(prev, a, -0.635, 0.277, -0.114, 0.473, plinth)
        slab(prev, a, 0.277, 3.418, -0.137, 0.448, mortar)
        brickwork(prev, a, 0.277, 3.418, 0.09)
        if w:
            slab(a, b, -0.627, sill - 0.022, -0.159, 0.495, plinth)
            slab(a, b, 3.031, 3.418, -0.121, 0.415, mortar)
            brickwork(a, b, 3.031, 3.418, 0.09)
            arch_head(x, 3.068, w)
            seals(x, w, sill, 3.041)
        prev = b
    # The upper city mesh is retained behind the coursed brick. A dark
    # metal return hides the cut edge of the tiled roof above the cornice.
    slab(left, right, 3.418, 8.224, -0.131, 0.436, mortar)
    brickwork(left, right, 3.418, 8.224, 0.09)
    slab(left, right, 8.195, 8.301, -0.028, 0.476, "343538")
    for h, d, c in [
        (4.064, 0.193, "967c6c"),
        (4.127, 0.211, "9f958a"),
        (6.914, 0.162, "90746a"),
        (8.087, 0.274, "4c4140"),
        (8.174, 0.329, iron),
        (8.291, 0.348, "535155"),
    ]:
        box((left + right) / 2, h, d * 0.5 - 0.092, right - left + 0.029, 0.099, d, c)
    for x in [left + 0.232, right - 0.236]:
        for y in [3.71, 6.617]:
            box(x, y, 0.111, 0.032, 0.362, 0.063, "423632")
            oval(x, y, 0.154, 0.039, 0.037, 0.026, black, 7)
    pose(index, face)
# A narrow return closes each mitred corner at the plinth.
for x, z in [(-3.13, -0.004), (-4.27, -1.46)]:
    turned(
        x,
        0,
        z,
        [(-0.61, 0.126), (0.275, 0.126), (0.278, 0.092), (8.131, 0.092), (8.165, 0.244), (8.288, 0.245)],
        "846353",
        12,
    )
save("Delvaux_Walls")

# Two weathered stone levels below the single glass door. The ground falls
# by almost half a metre from the end of the lane to the other side.
box(lobby, 0.053, -0.08, 1.175, 0.396, 0.55, "948780")
box(lobby, 0.235, 0.021, 1.184, 0.054, 0.525, sandstone)
start = len(vertices)
box(0, -0.256, -0.054, 1.361, 0.309, 0.599, "847c77")
box(0, -0.098, 0.041, 1.387, 0.046, 0.452, "ab9e92")
box(0, -0.047, -0.161, 1.112, 0.12, 0.445, "93887f")
box(0, 0.007, -0.138, 1.112, 0.046, 0.448, "bcb4a8")
for i in range(24):
    box(
        rng.uniform(-0.645, 0.645),
        -0.105,
        0.265,
        rng.uniform(0.012, 0.065),
        rng.uniform(0.009, 0.029),
        0.008,
        rng.choice(["847e72", "8e8481", "a3998d"]),
    )
pose(start, cut)
save("Delvaux_Steps")

# The door to the upper floors. Its house number is repeated on a
# freestanding grey letter box to the right of the brass bell plate.
box(lobby, 1.657, -0.204, 1.174, 2.875, 0.129, "422e2a")
for i in range(11):
    box(
        lobby - 0.485 + i * 0.097,
        0.5 * (0.277 + 2.312),
        -0.122,
        0.094,
        2.035,
        0.026,
        rng.choice(["594038", "4e3830", "47332e", "563830"]),
    )
box(lobby, 2.702, -0.111, 1.056, 0.725, 0.034, "555866")
for x in [lobby - 0.496, lobby + 0.496]:
    box(x, 1.649, -0.071, 0.068, 2.816, 0.121, "422f2c")
for y in [2.335, 3.028]:
    box(lobby, y, -0.079, 1.05, 0.08, 0.113, "4b3935")
box(lobby, 0.314, -0.081, 1.055, 0.128, 0.082, silver)
box(lobby - 0.392, 1.372, -0.067, 0.056, 0.182, 0.098, iron)
oval(lobby - 0.392, 1.447, 0.015, 0.048, 0.048, 0.055, black)
box(2.07, 1.667, 0.131, 0.163, 0.281, 0.093, "a38759")
disk(2.07, 1.612, 0.185, 0.021, "d6b877")
box(2.337, 1.687, 0.134, 0.112, 0.091, 0.061, white)
sign("1", 2.337, 1.686, 0.168, 0.042, 0.063, ink)
box(2.273, 1.182, 0.203, 0.406, 0.496, 0.193, "92969a")
box(2.273, 1.181, 0.312, 0.388, 0.458, 0.027, "adaeb0")
box(2.273, 1.417, 0.217, 0.437, 0.048, 0.269, "747a85")
disk(2.179, 1.247, 0.328, 0.017, iron)
sign("1", 2.287, 1.223, 0.333, 0.051, 0.092, "7b332f")
# Small electrical service box at the base of the adjoining pier.
box(2.808, 0.427, 0.183, 0.212, 0.708, 0.181, aluminium)
box(2.808, 0.545, 0.279, 0.152, 0.162, 0.026, "818488")
save("Delvaux_Lobby")

for face, x, w, sill in displays + [entrance]:
    index = len(vertices)
    is_door = face == cut
    lo = 0.061 if is_door else sill
    mid = 2.302 if is_door else 2.186
    box(x, 3.011, 0.133, w + 0.156, 0.175, 0.273, "d1d1cd")
    box(x, 3.053, 0.188, w + 0.19, 0.064, 0.207, white)
    box(x, 2.928, 0.198, w + 0.114, 0.057, 0.118, silver)
    for j in [-1, 1]:
        box(
            x + j * (w * 0.5 - 0.069),
            (lo + 3.038) * 0.5,
            -0.129,
            0.087,
            3.038 - lo,
            0.092,
            brown if is_door else "3c3230",
        )
        box(x + j * (w * 0.5 - 0.129), (lo + 2.897) * 0.5, -0.123, 0.042, 2.897 - lo, 0.072, blue)
    for y, h, c in [
        (lo + 0.049, 0.099, brown if is_door else blue),
        (mid, 0.136, brown if is_door else blue),
        (2.87, 0.079, "49372f"),
    ]:
        box(x, y, -0.125, w - 0.057, h, 0.106, c)
    box(x, mid - 0.095, -0.128, w - 0.112, 0.055, 0.084, blue)
    box(x, 2.599, -0.178, w - 0.09, 0.654, 0.022, "475b73")
    if is_door:
        box(x, 2.594, -0.125, 0.089, 0.581, 0.111, brown)
        box(x, 2.594, -0.065, 0.033, 0.576, 0.018, cobalt)
        for k in [-1, 1]:
            box(x + k * (w * 0.5 - 0.151), 1.152, -0.112, 0.052, 2.121, 0.122, brown)
        box(x, 0.218, -0.099, w - 0.087, 0.178, 0.124, "453733")
        box(x + 0.417, 1.136, -0.017, 0.052, 0.247, 0.063, silver)
        rod((x + 0.422, 1.193, 0.044), (x + 0.306, 1.193, 0.041), 0.022, iron, 9)
        box(x, 1.642, -0.056, 0.468, 0.096, 0.018, black)
        for i in range(12):
            box(x - 0.204 + i * 0.037, 1.642, -0.043, 0.024, 0.027 + 0.01 * (i % 3), 0.007, white)
        # Reinterpret the small window stickers as original coloured marks.
        for j in range(4):
            for i in range(3):
                u = x - 0.21 + i * 0.208 + rng.uniform(-0.037, 0.044)
                y = 0.652 + j * 0.233 + rng.uniform(-0.05, 0.055)
                c = rng.choice([ochre, "77a597", red, "b6c1cc", "a4b67f", cobalt])
                box(u, y, -0.064, 0.132, 0.131, 0.014, c, 0.15 * (i - 1))
                if (i + j) % 2:
                    disk(u, y, -0.051, 0.042, white)
                    disk(u, y, -0.048, 0.025, c)
                else:
                    for m in [-1, 0, 1]:
                        box(u, y + m * 0.027, -0.048, 0.104, 0.013, 0.012, ivory, 0.15 * (i - 1))
        box(x, 1.984, -0.073, 0.092, 0.146, 0.016, "804338")
        disk(x, 1.986, -0.059, 0.032, white)
    else:
        box(x, sill - 0.031, 0.021, w + 0.134, 0.088, 0.352, "968e89")
        box(x, sill + 0.105, -0.077, w - 0.131, 0.086, 0.055, blue)
        box(x, mid + 0.019, -0.046, w - 0.138, 0.038, 0.057, cobalt)
        # One pale poster back in each of the two windows nearest the corner.
        if face == lane or x > 0:
            box(x - 0.167, 1.191, -0.242, w * 0.471, 1.324, 0.071, "a1a1a0")
            for j in [-1, 1]:
                box(x - 0.167 + w * 0.237 * j, 1.191, -0.196, 0.024, 1.357, 0.037, silver)
                box(x - 0.167, 1.191 + j * 0.651, -0.193, w * 0.482, 0.027, 0.039, silver)
        else:
            box(x, 0.656, -0.215, 1.094, 0.381, 0.081, "94b9d1")
            for i in range(6):
                disk(x - 0.403 + i * 0.164, 0.656, -0.171, 0.064, rng.choice(["6d808d", "92a36f", "bfa585"]))
    pose(index, face)
save("Delvaux_Door")

for face, x, w, sill in displays + [entrance]:
    index = len(vertices)
    pane(x - w / 2 + 0.088, x + w / 2 - 0.088, 0.234 if face == cut else sill + 0.04, 2.281, -0.152, "98b4bf")
    pose(index, face)
save("Delvaux_Screen")

for face, x, w, sill in displays + [entrance]:
    index = len(vertices)
    low = 0.041 if face == cut else sill
    count = round((2.958 - low) / 0.048)
    for i in range(count):
        step = (2.958 - low) / count
        y = low + i * step
        pane(x - w * 0.5 + 0.016, x + w * 0.5 - 0.016, y, y + step, 0.073, "bcbdbf")
        box(x, y + step * 0.52, 0.085, w - 0.034, step * 0.915, 0.018, rng.choice(["e6e5e3", "e2e2e2", "e7e7e7"]))
    box(x, low + 0.031, 0.093, w - 0.022, 0.061, 0.061, "bdc1c1")
    pose(index, face)
save("Delvaux_Shutters")

# Donkerstraat air conditioner with radial grill, fan and wrapped hoses.
index = len(vertices)
x = -0.113
box(x, 2.227, 0.273, 0.709, 0.515, 0.347, "c1bdb5")
box(x, 2.228, 0.455, 0.662, 0.471, 0.061, ivory)
for j in [-1, 1]:
    box(x + j * 0.219, 1.944, 0.267, 0.062, 0.047, 0.397, iron)
    box(x + j * 0.219, 2.032, 0.128, 0.051, 0.214, 0.046, silver)
disk(x - 0.094, 2.228, 0.493, 0.202, lead, 28)
for i in range(7):
    t = i * tau / 7
    box(x - 0.094 + 0.108 * cos(t), 2.228 + 0.108 * sin(t), 0.497, 0.128, 0.048, 0.012, "858485", t + 0.326)
for i in range(13):
    d = (i - 6) * 0.028
    hw = (0.197**2 - d**2) ** 0.5
    box(x - 0.094, 2.228 + d, 0.514, hw * 2, 0.011, 0.016, silver)
for j in range(8):
    t = j * tau / 8
    rod((x - 0.094, 2.228, 0.518), (x - 0.094 + 0.195 * cos(t), 2.228 + 0.195 * sin(t), 0.518), 0.006, silver, 5)
disk(x - 0.094, 2.228, 0.523, 0.036, ivory, 12)
box(x + 0.216, 2.358, 0.497, 0.104, 0.037, 0.017, "748e9c")
for j in range(8):
    box(x + 0.227, 2.07 + j * 0.024, 0.498, 0.097, 0.012, 0.012, aluminium)
for dx in [0, 0.054]:
    rod((x + 0.343 + dx, 2.266, 0.173), (x + 0.348 + dx, 2.689, 0.157), 0.017, iron)
    rod((x + 0.348 + dx, 2.689, 0.157), (x + 0.201 + dx, 2.834, 0.091), 0.017, iron)
pose(index, side)
index = len(vertices)
box(0, 3.623, 0.166, 0.228, 0.146, 0.112, black)
box(0, 3.627, 0.231, 0.166, 0.102, 0.018, silver)
pose(index, cut)
save("Delvaux_Cooler")

# Upper window pair over the side shutters, single window on the diagonal,
# then a blind opening and a dark casement with lace on the lane.
bays = [(lane, -1.546, 1.321), (lane, 1.394, 1.198), (cut, 0, 1.017), (side, -1.242, 1.149), (side, 1.066, 1.148)]
for face, x, w in bays:
    index = len(vertices)
    for y, h, ww in [(4.186, 2.369, w), (7.231, 0.439, w * 0.873)]:
        arch_head(x, y + h, ww)
        box(x, y - 0.011, 0.177, ww + 0.209, 0.098, 0.212, "7e746d")
        if face == lane and x < 0:
            for j in [-1, 1]:
                box(x + j * ww * 0.5, y + h / 2, 0.152, 0.036, h, 0.112, "675245")
            box(x, y + h - 0.024, 0.149, ww, 0.073, 0.122, "543d37")
            continue
        box(x, y + h * 0.5, 0.123, ww, h, 0.05, "332b2b")
        for j in [-1, 1]:
            box(x + j * ww * 0.487, y + h * 0.5, 0.154, 0.064, h, 0.068, "543934")
        for v in [y + 0.031, y + h - 0.012]:
            box(x, v, 0.148, ww, 0.061, 0.084, "43322d")
        if h > 1:
            box(x, y + 0.842, 0.166, 0.057, 1.694, 0.076, "3b2b28")
            box(x, y + 1.709, 0.172, ww, 0.081, 0.068, "47302e")
            for j in [-1, 1]:
                for i in range(7):
                    u = x + j * (0.052 + (0.433 * ww - 0.063) * i / 7)
                    col = ["b0a7a4", "a7a3a1", "c1bbb6"][i % 3]
                    pane(
                        u - 0.028,
                        u + 0.027,
                        y + 0.069,
                        y + 1.662,
                        0.152,
                        col if x < 0 or face == lane or face == cut else "41404e",
                    )
                    if face == lane:
                        for k in range(9):
                            disk(u, y + 0.151 + 0.177 * k + (i % 2) * 0.066, 0.163, 0.024, "dad2be", 6)
    pose(index, face)
save("Delvaux_Upper")
for face, x, w in bays:
    if face == lane and x < 0:
        continue
    index = len(vertices)
    for lo, hi, ww, c in [
        (4.248, 5.845, w, "9a99a6"),
        (5.944, 6.496, w, "697985"),
        (7.285, 7.619, w * 0.873, "676471"),
    ]:
        pane(x - ww * 0.448, x + ww * 0.448, lo, hi, 0.158, c)
    pose(index, face)
save("Delvaux_Glass")

# Pitched tiles rising behind the fascia, following the height samples
# of the underlying shell. Keep the existing rooftop and party walls.
for face, edge in [
    (lane, [(-3.13, 9.332), (-1.33, 9.955), (3.19, 8.395)]),
    (cut, [(-half_cut, 8.956), (0.132, 9.485), (half_cut, 9.332)]),
    (side, [(-half_side, 8.395), (-0.012, 9.955), (half_side, 8.956)]),
]:
    index = len(vertices)
    for (a, y), (b, v) in pairwise(edge):
        add([(a, 8.274, 0.064), (b, 8.274, 0.064), (b, v, 0.064), (a, y, 0.064)], [(0, 1, 2, 3)], "61534c")
        for k in range(12):
            low = 8.294 + k * 0.146
            if low >= max(y, v):
                break
            u = a + max(0, (low - y) / (v - y)) * (b - a) if y < v else a
            w = b - max(0, (low - v) / (y - v)) * (b - a) if v < y else b
            box((u + w) * 0.5, low, 0.089, w - u, 0.041, 0.046, "735949")
    pose(index, face)
save("Delvaux_Roof")

# Interior visible through the raised shutters. The rows and products
# are illustrative. No outside photography or copied labels in this mesh.
points = [(-5.947, -6.299), (-4.268, -1.443), (-3.121, 0.007), (2.81, 0.007), (2.81, -6.299)]
for j in range(5):
    x, z = points[j]
    u, d = points[(j + 1) % 5]
    if j in [3, 4]:
        box((x + u) / 2, 1.58, (z + d) / 2, abs(x - u) + 0.143, 3.682, abs(z - d) + 0.156, "c4aa80")
for y in [0.024, 3.084]:
    add([(x, y, z) for x, z in points], [tuple(range(5))], "cab191" if y > 1 else "cbc6ba")
box(-0.296, 1.472, -1.269, 0.145, 3.381, 2.341, "b5a080")
box(-0.062, 1.472, -2.433, 1.084, 3.381, 0.158, "b5a080")
for face, x, w, _ in displays:
    index = len(vertices)
    box(x, 1.456, -1.226, w + 0.274, 2.847, 0.146, "756452")
    for j in [-1, 1]:
        box(x + j * (w / 2 + 0.065), 1.462, -0.827, 0.054, 2.781, 0.853, "716455")
    for j in range(6):
        y = 0.344 + j * 0.352
        box(x, y, -0.762, w + 0.164, 0.062, 0.609, "95816a")
    pose(index, face)
for k in range(2):
    box(-2.154, 1.31, -4.43 - k * 0.48, 2.971, 2.806, 0.249, "736349")
    for j in range(6):
        box(-2.136, 0.406 + j * 0.367, -4.094 - k * 0.48, 3.07, 0.062, 0.491, silver)
# Stock beyond the doorway leaves the centre aisle clear.
index = len(vertices)
box(0, 1.346, -3.884, 1.759, 2.679, 0.273, "685846")
for h in [0.474, 0.902, 1.328, 1.758, 2.186]:
    box(0, h, -3.654, 1.773, 0.046, 0.258, "b2a693")
box(0.612, 0.592, -2.682, 0.534, 1.129, 0.714, "746350")
box(0.609, 1.152, -2.671, 0.557, 0.071, 0.755, "9e8e74")
pose(index, cut)
save("Delvaux_Room")

for face, x, w, _ in [*displays, (lane, -2.136, 2.957, 0)]:
    index = len(vertices)
    rear = x == -2.136
    z = -3.985 if rear else -0.624
    for j in range(5):
        h = 0.452 + j * 0.367 if rear else 0.393 + j * 0.352
        count = round(w / 0.156)
        for i in range(count):
            u = x - w / 2 + (i + 0.5) * w / count
            c = rng.choice(["737680", "c87662", "bba95d", "62aa94", "547c93", "c79d74", "8f785f"])
            if j in [2, 3]:
                turned(u, h, z, [(0, 0.062), (0.181, 0.064), (0.215, 0.033), (0.257, 0.029)], c, 8)
                turned(u, h, z, [(0.259, 0.034), (0.278, 0.033)], ivory, 8)
            else:
                box(u, h + 0.141, z, 0.124, 0.279, 0.127, c)
            box(u, h + 0.126, z + 0.061, 0.082, 0.043, 0.015, ivory)
    for y in [0.132, 2.924]:
        box(x, y, z - 0.235, w, 0.054, 0.072, "ffe9a4")
    pose(index, face)
for face, x, w, sill in displays + [entrance]:
    index = len(vertices)
    box(x, 2.785, 0.021, w - 0.227, 0.052, 0.044, "fff1c8")
    if face == side and x > 0:
        for i in range(26):
            for j in [-1, 1]:
                disk(x + j * 0.539, 0.473 + i * 0.062, -0.122, 0.017, "5eff86", 8)
        for i in range(19):
            disk(x - 0.538 + i * 0.0597, 2.087, -0.122, 0.017, "42f977", 8)
    pose(index, face)
index = len(vertices)
box(0, 3.625, 0.242, 0.149, 0.081, 0.018, "fff2b9")
pose(index, cut)
index = len(vertices)
box(0, 2.798, -2.159, 1.351, 0.051, 0.172, "ffefc2")
box(0, 2.427, -3.633, 1.694, 0.126, 0.112, "eed69f")
for j in range(4):
    y = 0.512 + j * 0.428
    for i in range(10):
        x = -0.751 + i * 0.166
        c = rng.choice(["a68e57", "936d57", "677582", "639076", "aeb771", "b1a388"])
        box(x, y + 0.176, -3.619, 0.138, 0.326, 0.124, c)
        box(x, y + 0.203, -3.555, 0.091, 0.088, 0.023, ivory)
    box(0, y - 0.054, -3.511, 1.68, 0.016, 0.047, "f6d48f")
pose(index, cut)
save("Delvaux_Led")

# Blue street plate on the back of the give-way post. Seen together
# with the short iron bollard at the mouth of Paul Delvauxwijk.
pole = -2.874
rod((pole, -0.331, 0.713), (pole, 3.381, 0.713), 0.043, "666974", 12)
turned(pole, 0, 0.713, [(-0.331, 0.088), (-0.035, 0.068), (0.257, 0.057)], iron, 12)
for y in [2.474, 2.745, 3.183]:
    box(pole, y, 0.723, 0.177, 0.084, 0.162, aluminium)
box(pole, 2.871, 0.74, 0.507, 0.334, 0.066, "355491")
for i in [-1, 1]:
    box(pole + i * 0.236, 2.871, 0.78, 0.018, 0.314, 0.016, white)
    box(pole, 2.871 + i * 0.149, 0.78, 0.468, 0.017, 0.016, white)
for i, h in [(-0.123, 0.067), (0.012, 0.036)]:
    disk(pole + i, 2.951, 0.792, 0.027, ivory, 12)
    box(pole + i, 2.871, 0.789, 0.032, h + 0.036, 0.016, ivory)
    for j in [-1, 1]:
        box(pole + i + j * 0.027, 2.808, 0.79, 0.016, 0.075, 0.016, ivory, j * 0.367)
box(pole + 0.148, 2.824, 0.796, 0.081, 0.051, 0.017, ivory)
box(pole, 2.871, 0.809, 0.682, 0.064, 0.021, red, -0.574)
for y, z, w, h, c in [
    (3.289, 0.772, 0.406, 0.385, "98342e"),
    (3.289, 0.786, 0.383, 0.359, "e34936"),
    (3.298, 0.804, 0.302, 0.277, white),
]:
    add([(pole - w, y + h * 0.625, z), (pole, y - h, z), (pole + w, y + h * 0.625, z)], [(0, 1, 2)], c)
for x in [pole - 0.196, pole + 0.196]:
    rod((pole, 3.213, 0.687), (x, 3.362, 0.761), 0.014, aluminium)
box(pole, 2.357, 0.749, 0.873, 0.241, 0.046, ink)
for j in [-1, 1]:
    box(pole + j * 0.421, 2.357, 0.775, 0.014, 0.222, 0.019, silver)
    box(pole, 2.357 + j * 0.108, 0.775, 0.842, 0.014, 0.019, silver)
sign("Paul Delvauxwijk", pole, 2.376, 0.791, 0.756, 0.081, white)
box(pole, 2.309, 0.787, 0.376, 0.009, 0.012, silver)
turned(
    -2.81,
    0,
    1.381,
    [
        (-0.24, 0.088),
        (-0.064, 0.084),
        (-0.046, 0.067),
        (0.027, 0.043),
        (0.511, 0.047),
        (0.541, 0.075),
        (0.572, 0.064),
        (0.592, 0.037),
    ],
    "333b3d",
)
oval(-2.81, 0.638, 1.381, 0.062, 0.073, 0.062, "30383c")
save("Delvaux_Plate")

# Return pavement, bollards, tree bed and slim lamp.
index = len(vertices)
for u, d, base in [(-3.15, 1.15, -0.405), (-2.066, 2.606, -0.431), (0.542, 2.68, -0.374)]:
    turned(u, base, d, [(-0.214, 0.074), (0.034, 0.074), (0.611, 0.055), (0.643, 0.033)], "62413d", 12)
    oval(u, base + 0.643, d, 0.041, 0.038, 0.041, "4a3230", 9)
    box(u, base + 0.556, d + 0.056, 0.035, 0.075, 0.012, "b8996a")
x, z = 2.208, 2.856
box(x, -0.361, z, 0.773, 0.085, 0.779, "6d5e51")
for j in [-1, 1]:
    box(x + j * 0.414, -0.377, z, 0.091, 0.297, 0.908, "90887e")
    box(x, -0.377, z + j * 0.414, 0.763, 0.297, 0.091, "a6a094")
for i in range(45):
    box(
        x + rng.uniform(-0.347, 0.347),
        -0.315,
        z + rng.uniform(-0.347, 0.347),
        0.046,
        0.016,
        0.027,
        rng.choice(["80795f", "998863", "927551"]),
        rng.uniform(-1, 1),
    )
turned(1.973, 0, 0.215, [(-0.49, 0.117), (0.151, 0.109), (0.198, 0.088), (6.162, 0.054)], "919699", 14)
box(1.973, 6.082, 0.481, 0.062, 0.066, 0.552, iron)
box(1.973, 6.118, 0.818, 0.209, 0.088, 0.531, "777374")
box(1.973, 6.067, 0.819, 0.181, 0.036, 0.486, ivory)
box(1.97, 3.574, 0.236, 0.361, 0.244, 0.056, "6d706f", 0.283)
pose(index, side)
save("Delvaux_Pavement")


# The next front in the lane has a white panelled door, a painted window
# and a blind first bay. Step its eaves below the dark brick at number 1.
slab(3.19, 6.34, -0.122, 7.452, -0.087, 0.367, mortar)
brickwork(3.19, 6.34, 0.335, 7.439, 0.098, ["93584a", "975747", "a05f51", "8e5147"])
slab(3.19, 6.34, 0.103, 0.337, 0.108, 0.103, "776e6a")
for y in [4.127, 7.346, 7.43]:
    box(4.765, y, 0.146, 3.151, 0.131, 0.288, "4b4c50" if y > 7 else "9f958a")
slab(3.19, 6.34, 7.464, 10.064, 0.014, 0.132, "5f524c")
for i in range(16):
    box(4.765, 7.515 + i * 0.163, 0.085, 3.15, 0.048, 0.045, "786056")
for x, y, width, head in [(3.885, 0.341, 0.855, 3.136), (5.457, 0.916, 1.071, 3.136), (5.457, 4.234, 1.082, 6.456)]:
    arch_head(x, head, width)
    box(x, (head + y) / 2, 0.118, width, head - y, 0.057, "6e737b")
    for j in [-1, 1]:
        box(x + j * width * 0.5, (head + y) / 2, 0.159, 0.059, head - y, 0.128, "ded7c9")
        box(x + j * (width * 0.5 + 0.047), (head + y) / 2, 0.123, 0.064, head - y, 0.073, "644c43")
    for h in [head - 0.04, head - 0.539, y + 0.021]:
        box(x, h, 0.164, width, 0.075, 0.084, ivory)
    box(x, y - 0.05, 0.143, width + 0.194, 0.116, 0.176, "9e9285")
    if x < 4.2:
        box(x, 0.227, 0.162, 1.098, 0.173, 0.257, plinth)
        box(x, 1.455, 0.151, width - 0.061, 2.167, 0.067, white)
        for h in [0.952, 1.932]:
            box(x, h, 0.189, 0.621, 0.759, 0.044, "d1cac0")
            box(x, h, 0.217, 0.558, 0.694, 0.033, "ebe8dd")
        oval(x + 0.298, 1.278, 0.248, 0.041, 0.045, 0.052, "8d7043", 8)
    else:
        box(x, (y + head - 0.597) / 2, 0.169, 0.054, head - y - 0.597, 0.089, white)
        for j in range(16):
            u = x - 0.463 + 0.058 * j
            pane(u, u + 0.056, y + 0.062, head - 0.584, 0.155, ["b8b4b1", "cec9c3", "aaa5a4"][j % 3])
for y in [4.177, 6.469]:
    box(3.877, y, 0.131, 0.938, 0.083, 0.086, "805140")
for j in [-1, 1]:
    box(3.877 + j * 0.446, 5.324, 0.135, 0.052, 2.284, 0.097, "905247")
box(4.649, 1.274, 0.186, 0.381, 0.295, 0.176, "514b48")
box(4.649, 1.397, 0.222, 0.414, 0.062, 0.164, "a49c93")
box(4.649, 1.314, 0.28, 0.291, 0.034, 0.02, lead)
for x in [5.204, 5.72]:
    rod((x, 1.019, 0.168), (x - 0.074, 2.143, 0.168), 0.009, "417469")
    for j in range(6):
        k = 1 if j % 2 else -1
        stem = x - 0.009 * j
        y = 1.166 + j * 0.141
        rod((stem, y, 0.17), (stem + 0.128 * k, y + 0.124, 0.17), 0.012, "628878")
save("Delvaux_Join")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Delvaux.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
