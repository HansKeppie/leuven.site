"""Groot Begijnhof in world metres. Run headless with Blender and factory settings.

Wall records run left to right as seen from outside, then give eaves elevation
and terrain at the midpoint. The game places the repeating Blender details from
the transforms in each mesh's extras. Large masonry sections are already in place.
"""

import itertools
import json
import sys
from math import atan2, cos, hypot, pi, sin, sqrt
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))

from blender_mesh import add, box, loft, rod, save, turned, vertices
from rechtestraat import entrance, vault

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
layout = json.loads((here.parents[2] / "shared/begijnhof.json").read_text())
streets = json.loads((here / "begijnhof-walls.json").read_text())
rng = Random(5034)
iron, chalk, putty, oak = "302e2a", "dfcda8", "baa683", "624734"
stone = ["c3b191", "ddc8a4", "cdbb9e", "d3c3a9", "bbaa8f"]
brick = ["9f5034", "a3543b", "8b412e", "974932", "ad6040", "804431", "9d563d"]
tiles = ["87432f", "904531", "834934", "794230"]
glass = "354c60"
placements = {}


def stamp(name, x, y, z, angle=0, w=1, h=1, d=1):
    placements.setdefault(name, []).extend(round(v, 5) for v in (x, y, z, angle, w, h, d))


def part(name):
    save(name)
    bpy.data.objects[name]["placements"] = placements.pop(name)


def place(start, x, y, z, yaw):
    # blender_mesh stores a game-space (x, y, z) as Blender (x, -z, y).
    c, s = cos(yaw), sin(yaw)
    for i in range(start, len(vertices)):
        a, b, t = vertices[i]
        vertices[i] = (x + a * c - b * s, -z + a * s + b * c, y + t)


def beam(a, b, size, depth, colour):
    x, y, z = a
    u, v, _ = b
    box((x + u) / 2, (y + v) / 2, z, hypot(u - x, v - y) + 0.025, size, depth, colour, atan2(v - y, u - x))


def panel(x, z, u, v, base, top, depth, colour, out=0):
    yaw = atan2(z - v, u - x)
    first = len(vertices)
    box(0, (base + top) / 2, out, hypot(u - x, v - z) + 0.025, top - base, depth, colour)
    place(first, (x + u) / 2, 0, (z + v) / 2, yaw)


def wedge(x, y, z, r, outer, a, b, depth, colour):
    if r == 0:
        verts = [
            (x + f * cos(t), y + f * sin(t), k)
            for k in (z - depth * 0.5, z + depth * 0.5)
            for f, t in [(r, a), (outer, a), (outer, b)]
        ]
        add(verts, [(2, 1, 0), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], colour)
        return
    verts = [
        (x + f * cos(t), y + f * sin(t), k)
        for k in (z - depth * 0.5, z + depth * 0.5)
        for f, t in [(r, a), (outer, a), (outer, b), (r, b)]
    ]
    add(verts, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], colour)


# The low sheds in the tile occupy the footprints of two-storey houses.
# Each replacement has a rear slope, two end walls, and a projected ridge.
# Index within the surveyed street, then roof depth and rise.
roofs = {
    "Middenstraat": {
        0: (6.82, 5.12),
        3: (9.3, 4.5),
        8: (5.05, 2.52),
        18: (6.2, 3.25),
        27: (6, 3.42),
        21: (6.86, 3.28),
        23: (6.42, 3.36),
        24: (6.73, 3.41),
        45: (5.56, 2.89),
        50: (4.47, 2.07),
    },
    "Rechtestraat": {
        12: (8.17, 5.37),
        38: (7.21, 3.75),
        3: (6.33, 3.61),
        30: (5.99, 3.72),
        14: (10.61, 4.5),
        15: (9.73, 4.56),
        36: (16.4, 6.21),
        41: (7.14, 3.96),
        33: (6.18, 3.53),
        13: (8.55, 5.26),
    },
    "Benedenstraat": {
        1: (7.13, 3.65),
        2: (6.13, 3.51),
        3: (6.13, 3.38),
        4: (6.15, 3.37),
        14: (7.66, 4.42),
        30: (5.27, 3.32),
    },
    "Spaans Kwartier": {
        0: (6.53, 3.63),
        3: (7.85, 4.21),
        9: (5.97, 3.22),
        11: (5.95, 3.02),
        12: (5.95, 3.73),
        13: (5.95, 3.27),
    },
}
# Short façades facing the street, with the ridge running away from the viewer.
ridge_depth = {
    "Rechtestraat": {6: 6.64, 8: 8.37, 17: 5.09},
    "Bovenstraat": {5: 7.6, 9: 7.94},
    "Benedenstraat": {5: 5.34},
}
# Finish each face on a common eaves line.
raised = {
    "Middenstraat": {
        0: 30.11,
        1: 30.11,
        2: 30.11,
        3: 28.08,
        4: 28.08,
        5: 28.08,
        7: 26.52,
        8: 26.52,
        9: 26.52,
        10: 26.52,
    },
    "Rechtestraat": {
        10: 28.08,
        11: 30.11,
        12: 29.21,
        13: 29.21,
        24: 29.21,
        25: 29.21,
        26: 27.89,
        27: 27.89,
        28: 27.89,
        38: 28.23,
        39: 28.23,
        40: 28.23,
    },
    "Spaans Kwartier": {0: 27.89, 1: 27.89, 2: 27.89, 3: 27.87, 4: 27.87, 5: 27.87, 6: 27.87},
}
# Street-facing doors and alley gates. Blank walls by the Dijle get mullions, never doors.
doors = {
    "Rechtestraat": {0, 3, 6, 7, 8, 11, 12, 13, 14, 15, 17, 29, 31, 32, 36, 38},
    "Middenstraat": {1, 3, 6, 7, 16, 17, 18, 19, 21, 22, 23, 24, 26, 34, 36, 37, 38, 39, 40, 41, 42, 44},
    "Benedenstraat": {0, 1, 2, 3, 4, 13, 16, 18},
    "Bovenstraat": set(range(14)),
    "Spaans Kwartier": {0, 3, 4, 8, 10, 11, 12, 14, 16, 18},
    "Klein Straatken": {0, 3, 5, 6},
}
gable = {
    "Rechtestraat": {6, 8, 11, 17, 26, 29, 32},
    "Middenstraat": {2, 4, 28},
    "Benedenstraat": {5, 15},
    "Spaans Kwartier": {4, 6},
    "Bovenstraat": {5, 9},
}


def rafter(stamp_here, w, depth, y, rise):
    # Local X along the eaves. Real gable ends on the short sides.
    for sign in (-1, 1):
        a = sign * w / 2
        outer = [(a, y, -depth), (a, y, 0), (a, y + rise, -depth / 2)]
        add(outer, [(0, 1, 2)], rng.choice(brick))
    stamp_here("Dak", 0, y, 0, w + 0.39, rise, depth)
    stamp_here("Schoorsteen", w * 0.35, y + rise - 0.48, -depth * 0.5)


for street, rows in streets.items():
    for index, (x, z, u, v, eaves, g) in enumerate(rows):
        cx, cz = (x + u) / 2, (z + v) / 2
        angle = atan2(z - v, u - x)
        w = hypot(u - x, v - z)

        def stamp_here(name, a, b, c, width=1, height=1, depth=1, *, cx=cx, cz=cz, angle=angle):
            stamp(
                name,
                cx + a * cos(angle) + c * sin(angle),
                b,
                cz - a * sin(angle) + c * cos(angle),
                angle,
                width,
                height,
                depth,
            )

        top = raised.get(street, {}).get(index, eaves + 0.06)
        h = top - g
        wall = rng.choice(brick)
        start = len(vertices)
        box(0, top - (h + 2.55) / 2, 0.016, w + 0.06, h + 2.55, 0.105, wall)
        # Chamfered corner chains in pale sandstone.
        crossing = street == "Rechtestraat"
        if index in gable.get(street, {}) or (w > 8 and index % 4 == 2):
            for side in (-1, 1):
                for i in range(round(h / 0.366)):
                    width = 0.263 if i % 2 else 0.429
                    stamp_here("Hoeksteen", side * (w - width) / 2, g + 0.184 + i * 0.366, 0.076, width)
        # A two-course stone foot projects in front of the damp brick.
        box(0, g - 0.67, 0.045, w + 0.04, 1.88, 0.141, "746960")
        box(0, g + 0.29, 0.057, w + 0.09, 0.096, 0.186, "a29076")
        for y in (top - 0.16, top - 0.045):
            box(0, y, 0.07, w + 0.08, 0.096, 0.194, "5a4233" if y > top - 0.09 else "956a4b")
        if index in roofs.get(street, {}):
            depth, rise = roofs[street][index]
            rafter(stamp_here, w, depth, top, rise)
        # No rectangular roof fits the skewed north house. Save the two
        # slopes against their surveyed end points below, in world space.
        if crossing and index == 27:
            for _ in range(2):
                rng.choice(brick)  # preserve the palette on the rest of the block
            stamp_here("Schoorsteen", 3.9, top + 2.89, -2.54)
        peaked = index in gable.get(street, {}) or (crossing and index == 25)
        if peaked:
            rise = min(5.65, w * 0.61)
            if crossing:
                rise = {11: 5.12, 25: 5.37, 26: 3.37}.get(index, rise)
            elif street == "Middenstraat" and index == 2:
                rise = 5.12
            if index in ridge_depth.get(street, {}):
                depth = ridge_depth[street][index]
                stamp(
                    "Dak",
                    cx + w * 0.5 * cos(angle) - depth * 0.5 * sin(angle),
                    top,
                    cz - w * 0.5 * sin(angle) - depth * 0.5 * cos(angle),
                    angle + pi / 2,
                    depth,
                    rise - 0.18,
                    w,
                )
                add([(-w / 2, top, -depth), (w / 2, top, -depth), (0, top + rise, -depth)], [(0, 1, 2)], wall)
            # Stepped shoulders on a few houses, plain tumbling brick on the rest.
            steps = 6 if index in [8, 17, 32, 5] else 1
            if steps == 1:
                add(
                    [(-w / 2, top - 0.1, 0.067), (w / 2, top - 0.1, 0.067), (0, top + rise, 0.067)],
                    [(0, 1, 2)],
                    wall,
                )
                for side in (-1, 1):
                    beam((side * w / 2, top, 0.09), (0, top + rise, 0.09), 0.133, 0.263, "75412e")
            else:
                for i in range(steps):
                    a = w * (1 - i / steps)
                    box(0, top + (i + 0.5) * rise / steps, 0.02, a, rise / steps + 0.065, 0.27, wall)
                    box(0, top + (i + 1) * rise / steps, 0.025, a + 0.14, 0.12, 0.38, "aa8463")
            if crossing and index in (25, 26):
                # Attic vents and individual stone shoulders on the canal gables.
                for side in (-1, 1):
                    box(side * (w / 2 - 0.09), top + 0.093, 0.011, 0.382, 0.321, 0.39, "ac9072")
                    box(side * (w / 2 - 0.09), top + 0.249, 0.017, 0.463, 0.095, 0.46, putty)
                    stamp_here("Kruisraam", side * w * 0.117, top + 0.32, 0.105, 0.49, 0.51)
                box(0, top + rise - 0.07, 0.012, 0.279, 0.45, 0.395, wall)
                box(0, top + rise + 0.18, 0.014, 0.381, 0.108, 0.442, "af9070")
            else:
                stamp_here("Kruisraam", 0, top + 0.32, 0.105, 0.64, 0.59)
            stamp_here("Anker", 0, top + rise * 0.69, 0.09, 0.8, 0.8)
        elif crossing and index in (12, 13):
            for side in (-1, 1):
                stamp_here("Schildkap", w * side * 0.247, top - 0.08, -0.46)
        elif w > 7.5 and h > 4.5:
            for j in range(max(1, round(w / 7))):
                a = w * ((j + 0.5) / max(1, round(w / 7)) - 0.5)
                stamp_here("Dakkapel", a, top + 0.02, -0.31)
        count = max(1, round((w - 0.12) / rng.uniform(2.15, 2.72)))
        door = (0 if index % 3 == 0 else count // 2) if index in doors.get(street, set()) else -1
        stories = 3 if h > 8.6 else 2 if h > 4.58 else 1
        for j in range(count):
            a = w * ((j + 0.5) / count - 0.5)
            if j == door and crossing and index in (11, 12):
                # The west sill rests on the rising paving at the first newel.
                stamp_here("Waaierdeur" if index == 12 else "Kozijndeur", a, 22.8125 if index == 12 else g, 0.08)
            elif j == door:
                stamp_here(
                    "Boogdeur" if index % 4 else "Eik",
                    a,
                    g - 0.065,
                    0.08,
                    min(1, w / count * 0.5),
                    min(1, (h - 0.08) / 3.03),
                )
            for storey in range(stories):
                if storey == 0 and j == door:
                    continue
                sill = g + (storey + 0.24) * h / stories
                stamp_here(
                    "Kruisraam" if j % 5 or index % 3 else "Luiken",
                    a,
                    sill,
                    0.081,
                    min(1.05, w / count * 0.54),
                    min(1.16, 0.302 * h / stories),
                )
            if j > 0 and h > 4.5:
                stamp_here("Anker", a - w / count * 0.5, top - 0.51, 0.072)
            if stories > 1 and j == door and w > 6:
                if crossing and index in (11, 12):
                    stamp_here("Lantaarn", a + 0.967, g + 3.49, 0.13)
                else:
                    stamp_here("Lantaarn", a + 0.87, g + 2.72, 0.1)
        if index in doors.get(street, {}) and index % 4 == 1 and h > 4.5:
            # Small segmental relieving arch in the brickwork above the opening.
            a = w * ((door + 0.5) / count - 0.5)
            for i in range(13):
                k = pi * 0.28 + i * pi * 0.44 / 13
                wedge(a, g + 2.06, 0.118, 1.064, 1.228, k, k + pi * 0.44 / 13 - 0.007, 0.096, "783c2b")
        if w > 7.5 and not peaked:
            rod((-w / 2 + 0.18, g, 0.17), (-w / 2 + 0.18, top, 0.17), 0.058, "514941", 7)
        if street == "Rechtestraat" and index == 11:
            # The timbered crossing gable, facing the lane by the bridge.
            for y in (3.68, 3.94, 7.68, 8.06, 9.79):
                box(0, g + y, 0.133, w * min(1, (h + 5.12 - y) / 5.12), 0.138, 0.09, "493229")
            for sign in (-1, 1):
                for a in [0.17, 0.46]:
                    box(a * sign * w, g + h / 2, 0.133, 0.123, h, 0.094, "493229")
                beam((sign * 2.93, top + 0.25, 0.136), (sign * 1.48, top + 1.97, 0.136), 0.136, 0.09, oak)
                beam((sign * 1.78, top + 2.07, 0.136), (sign * 0.17, top + 4.6, 0.136), 0.143, 0.113, oak)
        place(start, cx, 0, cz, angle)
    save("Hof_" + street.replace(" ", ""))

# Two skewed eaves and one common ridge, from the end of the lane to
# the far bank wall. Both the gable and the roof meet wall 26 exactly.
front = streets["Rechtestraat"][26]
back = streets["Rechtestraat"][28][:2] + streets["Rechtestraat"][27][2:4]
low = raised["Rechtestraat"][26]
for i in (0, 2):
    points = []
    for row in (front, back):
        points.extend([(row[i], low, row[i + 1]), ((row[0] + row[2]) / 2, low + 3.37, (row[1] + row[3]) / 2)])
    add(points, [(0, 1, 3, 2)], "904531")
save("Waterdak")

vault(layout["bridges"], panel)
for arch, name in [(True, "Waaierdeur"), (False, "Kozijndeur")]:
    entrance(arch, wedge)
    part(name)

# Small hipped dormers facing the Rechtestraat.
box(0, 0.678, -0.67, 1.112, 1.436, 1.435, "554e47")
box(0, 0.736, 0.065, 0.923, 1.236, 0.114, chalk)
box(0, 0.736, 0.139, 0.713, 1.024, 0.046, glass)
for y in (0.483, 0.736, 0.989):
    box(0, y, 0.168, 0.732, 0.039, 0.045, oak)
box(0, 0.736, 0.172, 0.047, 1.06, 0.043, oak)
box(0, 1.375, -0.55, 1.354, 0.106, 1.745, "67554a")
for sign in (-1, 1):
    add(
        [(sign * 0.711, 1.42, 0.384), (0, 1.984, -0.246), (0, 1.984, -1.74), (sign * 0.711, 1.42, -1.74)],
        [(0, 1, 2, 3)] if sign < 0 else [(3, 2, 1, 0)],
        "494344",
    )
add([(-0.711, 1.42, 0.384), (0.711, 1.42, 0.384), (0, 1.984, -0.246)], [(0, 1, 2)], "625c55")
part("Schildkap")

add(
    [
        (back[0], low, back[1]),
        (back[2], low, back[3]),
        ((back[0] + back[2]) / 2, low + 3.37, (back[1] + back[3]) / 2),
    ],
    [(0, 1, 2)],
    "944730",
)

# Join the bank masonry to the coping tiles and spilling ivy.
for x, z, u, v, top in layout["walls"]:
    w = hypot(x - u, z - v)
    angle = atan2(z - v, u - x)
    panel(x, z, u, v, top - 4.1, top, 0.345, rng.choice(brick))
    panel(x, z, u, v, top - 2.95, top - 1.72, 0.37, "726151")
    panel(x, z, u, v, top - 0.14, top, 0.391, "763d2d")
    n = round(w / 0.73)
    for i in range(n):
        f = (i + 0.5) / n
        tx, tz = x + f * (u - x), z + f * (v - z)
        stamp("Dekpan", tx, top, tz, angle, w / n)
        if rng.random() < 0.58:
            stamp("Klimop", tx, top - 0.09, tz, angle, rng.uniform(0.75, 1.35), rng.uniform(0.5, 1.39), 1)
save("Hof_Tuinmuren")
for x, z, y, u, v, t in layout["bridges"]:
    w = hypot(x - u, z - v)
    angle = atan2(z - v, u - x)
    n = round(w / 1.49)
    for i in range(n):
        f = (i + 0.5) / n
        stamp("Leuning", x + f * (u - x), y + f * (t - y), z + f * (v - z), angle, w / n)
for i, (x, z, y, size) in enumerate(layout["trees"]):
    stamp("Linde", x, y - 0.22, z, 1.56 * i, size, size, size)

# Local models, with positive Z towards the street.
box(0, 0, 0, 1, 0.345, 0.051, "bda384")
part("Hoeksteen")
for shutters in (False, True):
    box(0, 0.935, 0.019, 1.36, 2.01, 0.087, "453831")
    box(0, 0.93, 0.068, 1.15, 1.82, 0.065, glass)
    for side in (-1, 1):
        for i in range(5):
            box(side * 0.615, (i + 0.5) * 0.371, 0.098, 0.129, 0.367, 0.165, rng.choice(stone))
        if shutters:
            for i in range(4):
                box(side * (0.72 + 0.102 * i), 0.6, 0.126, 0.099, 1.204, 0.071, "4e5e49")
            for y in (0.22, 0.96):
                box(side * 0.879, y, 0.177, 0.411, 0.059, 0.044, iron)
    for x in (-0.38, -0.2, 0.2, 0.38):
        box(x, 0.92, 0.113, 0.015, 1.73, 0.021, "2f302b")
    for j in range(1, 8):
        box(0, 0.221 * j, 0.112, 1.12, 0.017, 0.024, iron)
    box(0, 0.937, 0.127, 0.097, 1.89, 0.122, putty)
    box(0, 1.19, 0.137, 1.19, 0.105, 0.151, chalk)
    box(0, 1.88, 0.094, 1.48, 0.154, 0.196, chalk)
    box(0, 0, 0.099, 1.493, 0.144, 0.244, "ad997b")
    box(0, -0.071, 0.058, 1.443, 0.054, 0.179, "685648")
    part("Luiken" if shutters else "Kruisraam")

for name, wood in [("Boogdeur", "273e37"), ("Eik", "6e4230")]:
    box(0, 0.953, 0.054, 1.34, 2.04, 0.126, iron)
    for i in range(9):
        x = (i - 4) * 0.132
        high = 1.96 + sqrt(0.61**2 - x * x)
        box(x, high / 2, 0.132, 0.13, high, 0.094, wood)
    for i in range(13):
        wedge(0, 1.96, 0.122, 0.591, 0.819, i * pi / 13, (i + 1) * pi / 13 - 0.006, 0.23, rng.choice(stone))
    for side in [-1, 1]:
        for i in range(6):
            box(side * 0.704, (i + 0.5) * 0.326, 0.115, 0.224, 0.32, 0.222, rng.choice(stone))
        box(side * 0.704, 1.95, 0.139, 0.324, 0.127, 0.29, chalk)
        box(side * 0.707, 0.168, 0.15, 0.28, 0.338, 0.29, "948a7b")
    box(0, 2.66, 0.156, 0.224, 0.311, 0.278, putty)
    box(0, 0.085, 0.19, 1.27, 0.167, 0.38, "8c8173")
    for y in (0.41, 1.72):
        box(-0.328, y, 0.19, 0.569, 0.059, 0.045, iron)
    box(0.404, 1.083, 0.192, 0.093, 0.23, 0.033, iron)
    rod((0.4, 1.122, 0.193), (0.4, 1.122, 0.286), 0.035, "d0a063")
    rod((0.4, 1.122, 0.287), (0.267, 1.122, 0.287), 0.026, "d0a063")
    box(0, 1.38, 0.198, 0.285, 0.062, 0.025, "b88951")
    part(name)

box(0, 0, 0.044, 0.047, 0.89, 0.053, iron)
box(0, 0, 0.094, 0.395, 0.058, 0.052, iron)
for s in (-1, 1):
    rod((0, s * 0.385, 0.049), (s * 0.121, s * 0.479, 0.049), 0.024, iron, 6)
part("Anker")

box(0, 0.029, 0.074, 0.1, 0.414, 0.134, iron)
rod((0, 0.176, 0.09), (0, 0.184, 0.692), 0.028, iron)
rod((0, -0.159, 0.09), (0, 0.17, 0.59), 0.023, iron)
turned(0, -0.239, 0.64, [(0, 0.091), (0.315, 0.162), (0.344, 0.105)], "ffdf9a", 6)
turned(0, 0.058, 0.64, [(0, 0.201), (0.047, 0.214), (0.104, 0.061), (0.14, 0.02)], iron, 6)
turned(0, -0.333, 0.64, [(0, 0.012), (0.087, 0.132), (0.11, 0.132)], iron, 6)
for i in range(6):
    a = pi * i / 3
    rod(
        (0.16 * cos(a), 0.074, 0.64 + 0.16 * sin(a)),
        (0.098 * cos(a), -0.25, 0.64 + 0.098 * sin(a)),
        0.009,
        iron,
        5,
    )
part("Lantaarn")

box(0, -0.051, 0, 1.012, 0.12, 0.171, "817c70")
for y in (0.106, 0.514, 1.044):
    box(0, y, 0, 1.016, 0.047, 0.042, iron)
box(0, 1.074, 0, 1.016, 0.028, 0.074, "514d42")
for side in (-1, 1):
    box(side * 0.488, 0.514, 0, 0.024, 1.05, 0.049, iron)
    for i in range(1, 5):
        a = side * i * 0.098
        box(a, 0.407, 0, 0.012, 0.613, 0.021, iron)
        # Curled bars below the handrail.
        points = [
            (a, 0.702, 0),
            (a, 0.854, 0),
            (a - side * 0.012, 0.922, 0),
            (a - side * 0.036, 0.952, 0),
            (a - side * 0.069, 0.952, 0),
        ]
        for p, q in itertools.pairwise(points):
            rod(p, q, 0.009, iron, 6)
part("Leuning")

for s in (-1, 1):
    add(
        [(-0.5, 0, (-0.5 + s * 0.5)), (0.5, 0, (-0.5 + s * 0.5)), (0.5, 1, -0.5), (-0.5, 1, -0.5)],
        [(0, 1, 2, 3) if s == 1 else (3, 2, 1, 0)],
        "91432f",
    )
part("Dak")
box(0, 0.66, 0, 0.524, 1.48, 0.707, "92452f")
box(0, 1.42, 0, 0.646, 0.144, 0.81, "5b4b42")
box(0, 1.506, 0, 0.52, 0.06, 0.65, "342f2c")
part("Schoorsteen")
box(0, 0.458, -0.56, 1.14, 1.21, 1.306, "624937")
box(0, 0.471, 0.166, 0.81, 0.92, 0.152, "b8a47f")
box(0, 0.471, 0.251, 0.654, 0.784, 0.033, glass)
for y in (0.316, 0.561):
    box(0, y, 0.287, 0.68, 0.032, 0.029, oak)
box(0, 0.47, 0.29, 0.04, 0.836, 0.037, oak)
for i in (-1, 1):
    box(i * 0.358, 1.25, -0.61, 1.08, 0.105, 1.962, "524b47", -i * 0.65)
add([(-0.581, 1, 0.082), (0.581, 1, 0.082), (0, 1.532, 0.082)], [(0, 1, 2)], oak)
part("Dakkapel")
for x in (-0.375, -0.125, 0.125, 0.375):
    for side in (-1, 1):
        colour = rng.choice(tiles)
        box(x, 0.068, side * 0.114, 0.248, 0.082, 0.24, colour)
        rod((x - 0.086, 0.155, 0), (x - 0.086, 0.075, side * 0.255), 0.052, colour, 7)
rod((-0.5, 0.156, 0), (0.5, 0.156, 0), 0.059, "934b31")
part("Dekpan")


def leaf(x, y, z, r, palette):
    a = rng.random() * pi * 2
    b = rng.uniform(-1.3, 1.3)
    p = (cos(a) * r, sin(a) * r)
    q = (-sin(a) * cos(b) * r, sin(b) * r, cos(a) * cos(b) * r)
    pts = [
        (x + u * p[0] + v * q[0], y + v * q[1], z + u * p[1] + v * q[2])
        for u, v in ((-0.59, -0.34), (0, -1), (0.59, -0.34), (0.39, 0.75), (-0.39, 0.75))
    ]
    add(pts, [(0, 1, 2, 3, 4)], rng.choice(palette))


for side in (-1, 1):
    for i in range(5):
        x = rng.uniform(-0.476, 0.476)
        length = rng.uniform(0.27, 1.13)
        rod((x, 0.215, side * 0.128), (x, -length, side * 0.227), 0.009, "4c542c", 4)
        for j in range(21):
            f = j / 21
            leaf(
                x + rng.uniform(-0.085, 0.085),
                0.239 - (length + 0.15) * f,
                side * rng.uniform(0.205, 0.326),
                rng.uniform(0.052, 0.126),
                ["44591b", "77882d", "607b1f", "344d22", "6b9530"],
            )
part("Klimop")

# Mature pollarded linden. Leaves use small double-sided, folded clusters.

loft(
    [
        (0, -0.29, 0, 0.39, 0.39),
        (0, 0.48, 0, 0.289, 0.28),
        (-0.16, 2.3, 0.09, 0.21, 0.21),
        (0.16, 3.8, 0, 0.184, 0.161),
        (0.22, 6.35, 0.2, 0.067, 0.067),
    ],
    "62543e",
    9,
)
for i in range(21):
    a = i * 2.399
    r = rng.uniform(1.72, 3.83) * (1 - 0.68 * (i / 21) ** 3)
    y = 4.31 + 0.215 * i
    x, z = cos(a) * r, sin(a) * r
    joint = (x * 0.57, y - 1.42, z * 0.51)
    rod((0, 2.27 + i * 0.173, 0.06), joint, 0.103, "554c35", 6)
    rod(joint, (x, y, z), 0.061, "605540", 6)
    for j in range(4):
        rod(joint, (x + sin(j * 3.1), y + 0.17, z + cos(j * 3.1)), 0.021, "514733", 4)
    for j in range(167):
        b = rng.random() * 2 * pi
        h = rng.uniform(-1.4, 1.51)
        span = sqrt(1 - (h / 1.53) ** 2) * rng.uniform(0.21, 1.71)
        leaf(
            x + span * cos(b),
            y + h,
            z + span * sin(b),
            rng.uniform(0.148, 0.348),
            ["63862f", "526a1a", "5b7817", "85a03d", "789d25"] if h > 0 else ["344d13", "45591c", "58742e"],
        )
part("Linde")

# Sint-Jan-de-Doperkerk. The mapped buttress centres give the rhythm of
# the pointed windows. A lower roof covers each aisle alongside the nave.
church_angle = -0.111


def church_part(name):
    place(0, -238.41, 0, 918.42, church_angle)
    save(name)


def lancet(x, y, z, r, h):
    # Two equal-radius arcs meet above the spring line.
    box(x, y + h / 2, z, 2 * r, h, 0.103, glass)
    for side in (-1, 1):
        for i in range(6):
            box(
                x + side * (r + 0.087),
                y + h * (i + 0.5) / 6,
                z,
                h * 0.047,
                h / 6 - 0.018,
                0.32,
                rng.choice(stone),
            )
        for i in range(9):
            a = pi * (i / 27 if side == 1 else 1 - (i + 1) / 27)
            b = a + pi / 27
            wedge(x - side * r, y + h, z - 0.02, 0, 2 * r, a, b, 0.076, glass)
            wedge(x - side * r, y + h, z, 2 * r, 2 * r + 0.193, a, b - 0.004, 0.37, rng.choice(stone))
        for j in range(1, 3):
            off = r * j / 3
            length = h + sqrt(4 * r * r - (off + r) ** 2)
            box(x + side * off, y + length / 2, z + 0.077, 0.059, length, 0.093, putty)
    for j in range(5):
        box(x, y + j * h / 5, z + 0.075, r * 2, 0.036, 0.059, iron)
    length = h + 1.732 * r
    box(x, y + length / 2, z + 0.099, 0.089, length, 0.116, putty)
    box(x, y, z + 0.031, 2 * r + 0.57, 0.194, 0.476, putty)
    for j in range(18):
        wedge(
            x, y + h + 0.456 * r, z + 0.116, 0.436 * r, 0.503 * r, j * pi / 9, (j + 1) * pi / 9, 0.116, chalk
        )


def church_window(name, x, y, z, side):
    angle = church_angle
    stamp(
        name,
        -238.41 + x * cos(angle) + z * sin(angle),
        y,
        918.42 - x * sin(angle) + z * cos(angle),
        angle + (pi if side < 0 else 0),
    )


lancet(0, 0, 0, 1.21, 4.52)
part_windows = ("Spitsboog", "Lichtbeuk")
save(part_windows[0])
lancet(0, 0, 0, 0.62, 1.19)
save(part_windows[1])
for side in [-1, 1]:
    face = 14.605 + side * 14.61
    box(27.29, 28, face, 54.95, 12.35, 0.61, "c0ad89")
    for height in [25.69, 26.06, 33.92]:
        box(27.29, height, face + side * 0.35, 55, 0.22, 0.21, "865440" if height < 30 else chalk)
    for j in range(11):
        x = 0.628 + j * 5.106
        if j == 9:
            x = 47.38
        if j == 10:
            x = 54.1
        box(x, 27.75, face + side * 0.8, 1.34, 12.57, 1.69, "c7b698")
        for y in (25.69, 26.06, 28.46, 32.71, 34.02):
            box(x, y, face + side * 0.821, 1.412, 0.2, 1.78, "8c5137" if y < 27 else putty)
        if j < 10:
            church_window("Spitsboog", x + 2.56, 26.7, face + side * 0.39, side)
    box(27.395, 36.5, 14.79 + side * 6.96, 55.08, 6.27, 0.62, "bfae8e")
    for j in range(10):
        church_window("Lichtbeuk", 3.21 + j * 5.1, 36.49, 14.79 + side * 7.31, side)
for x, side in [(-0.103, -1), (54.97, 1)]:
    box(x, 28, 14.59, 0.74, 12.4, 29.55, "c7b393")
    box(x, 36.01, 14.77, 0.5, 7.29, 14.55, "cfbc9a")
    pts = [(x, 39.58, 7.5), (x, 39.58, 22.04), (x, 49.94, 14.77)]
    add(pts, [(0, 1, 2)], "c0ad89")
    for z in [0.64, 8.35, 21.11, 28.62]:
        box(x + side * 0.728, 27.77, z, 1.69, 12.891, 2.01, "cdbda1")
        for y in (25.69, 26.06, 28.46, 32.71, 34.02):
            box(x + side * 0.785, y, z, 1.75, 0.21, 2.18, "8d5037" if y < 27 else chalk)
    k = len(vertices)
    lancet(0, 0, 0, 3.22, 7.48)
    place(k, x + side * 0.487, 28.24, 14.79, side * pi / 2)
    if side < 0:
        k = len(vertices)
        box(0, 0, 0, 3.1, 4.21, 0.154, "423028")
        for j in range(19):
            wedge(0, 2, 0, 0, 1.55, j * pi / 19, (j + 1) * pi / 19, 0.158, oak)
            wedge(0, 2, 0.016, 1.55, 2.4, j * pi / 19, (j + 1) * pi / 19 - 0.004, 0.57, rng.choice(stone))
        for s in (-1, 1):
            box(1.95 * s, -0.17, 0.029, 0.87, 4.4, 0.616, chalk)
        place(k, x - 0.52, 23.69, 14.79, -pi / 2)
church_part("Sint_Jan")

for side in (-1, 1):
    for low, high, edge, peak in [(34.12, 36.08, 16.58, 6.9), (39.52, 49.98, 7.53, 0)]:
        pts = [
            (a, b, 14.79 + side * c)
            for a, b, c in [(-0.59, low, edge), (55.48, low, edge), (55.48, high, peak), (-0.59, high, peak)]
        ]
        add(pts, [(0, 1, 2, 3) if side == 1 else (3, 2, 1, 0)], "434344")
        box(27.4, low, 14.79 + side * edge, 56.2, 0.266, 0.3, "554434")
turned(33, 49, 14.78, [(0, 2.19), (2.09, 1.56), (2.47, 1.86), (2.69, 1.51)], "4c4940", 8)
for j in range(8):
    a = j * pi / 4
    x, z = 33 + cos(a) * 1.31, 14.78 + sin(a) * 1.31
    rod((x, 51.58, z), (x, 54.62, z), 0.156, "544b37")
turned(33, 54.5, 14.78, [(0, 1.73), (0.32, 1.71), (0.8, 1.35), (10.58, 0.037)], "43474f", 8)
turned(33, 65, 14.78, [(0, 0.176), (0.41, 0.211), (0.46, 0.058), (2, 0.023)], "9e7547")
rod((32.36, 66.39, 14.78), (33.64, 66.39, 14.78), 0.064, "ae8246")
church_part("Leien")

# Sandstone garden portal on Rechtestraat.
for s in [-1, 1]:
    box(2.19 * s, 1.34, 0, 1.551, 3.41, 0.671, "af987b")
    for j in range(8):
        box(2.824 * s, 0.216 + j * 0.423, 0, 0.628, 0.416, 0.935, rng.choice(stone))
    box(2.82 * s, 3.467, 0, 0.789, 0.247, 1.067, chalk)
for i in range(31):
    a = i * pi / 31
    wedge(0, 2.589, 0, 1.428, 2.65, a, a + pi / 31 - 0.002, 0.68, rng.choice(stone))
    wedge(0, 2.589, 0.012, 2.61, 2.88, a, a + pi / 31, 0.854, "ad9476")
box(0, 4.337, 0, 0.795, 0.959, 0.912, putty)
place(0, -207.27, 23.182, 907.13, -0.069)
save("Begijnhofpoort")

for name in part_windows:
    bpy.data.objects[name]["placements"] = placements.pop(name)
assert not placements
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Begijnhof.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
    export_extras=True,
)
