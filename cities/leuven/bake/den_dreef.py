"""Den Dreef, Leuven. +X along the pitch towards the south-east goal.
Measurements in metres. The seats, people and nets are assembled in the game.
"""

import sys
from pathlib import Path
from math import pi, atan2
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, turned, oval, loft, move, vertices, save, sign

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
ivory, stone, shell, shade = "efeadb", "d2ccbb", "bdb7aa", "948f85"
slate, zinc, lead, sill, gold = "394558", "a19d92", "35373b", "666b6e", "dca957"
walnut, bronze, glass = "79442c", "463126", "40515a"


def building(name):
    group = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(group)
    return group


def copies(name, coords):
    save(name)
    src = bpy.data.objects[name]
    for i, (x, y, z, angle) in enumerate(coords):
        obj = src if i == 0 else src.copy()
        if i:
            bpy.context.collection.objects.link(obj)
        obj.parent = parent
        obj.location = x, -z, y
        obj.rotation_euler.z = angle


def link(name, x=0, y=0, z=0, a=0):
    copies(name, [(x, y, z, a)])


from mathutils import Vector
import bmesh

parent = building("Stadion")
iron, slate, silver, steel = "242d37", "38404b", "a0a9ad", "55616d"
paper, light, chalk, sun = "f0f3f6", "fffbed", "d1d1cb", "eed044"
sand, shade, steps, window = "b3a995", "716f67", "939297", "223a52"
blue, marine, coal, red = "1152af", "1b345b", "121923", "be3339"
green = "127f54"


def fascia(word, x, y, z, w, h, bg, fg=paper, a=0):
    i = len(vertices)
    box(0, 0, 0, w, h, 0.115, bg)
    sign(word, 0, 0, 0.065, w * 0.774, h * 0.531, fg)
    move(i, x, y, z, a)


# Each module includes the tread noses, its own aisle and roof bay.
# The two central half-bays leave the opening for the players' tunnel.
W = 13.64


def stand(rows, main=False, gate=0, long_side=False):
    depth = 20.25 if main else 11.74
    top = 17.19 if main else 9.79
    for level in range(2 if main else 1):
        for j in range((12 if level else 9) if main else rows):
            r = 0.34 + 0.806 * j + (10.1 if level else 0)
            y = 0.72 + 0.416 * j + (5.62 if level else 0)
            cut = 2.16 if gate and not level else 0
            x = -cut * gate / 2
            box(x, y - 0.222, -r, W - cut, 0.46, 0.834, steps)
            box(x, y - 0.032, -r + 0.349, W - cut, 0.064, 0.125, sand)
            for k in (0, 1):
                box(0, y - 0.308 + 0.208 * k, -r + 0.211 - 0.403 * k, 1.27, 0.291, 0.41, sun)
                box(0, y - 0.152 + 0.208 * k, -r + 0.376 - 0.403 * k, 1.27, 0.037, 0.083, "f9d83f")
            if j % 3 == 0:
                rod((0.607, y, -r), (0.607, y + 0.86, -r), 0.032, steel, 6)
                if j + 3 < rows:
                    rod((0.607, y + 0.86, -r), (0.607, y + 2.108, -r - 2.418), 0.038, steel, 6)
    if main:
        # The blue glazed band between tiers.
        for x in [-5.64, 5.64]:
            box(x, 2.26, -8.13, 0.51, 6.29, 0.65, slate)
            box(x, 3.34, -15.44, 0.54, 8.44, 0.66, steel)
            rod((x, 4.52, -8.14), (x, 10.37, -19.98), 0.31, slate)
            rod((x, 0.22, -9.1), (x, 7.72, -15.44), 0.17, steel)
            rod((x, 0.22, -15.44), (x, 4.71, -8.14), 0.17, steel)
        box(0, 4.86, -8.13, W, 2.77, 2.53, iron)
        box(0, 5.08, -6.84, W, 1.452, 0.061, window)
        for k in range(-4, 5):
            box(k * 1.52, 5.08, -6.779, 0.062, 1.51, 0.072, silver)
        box(0, 5.87, -8.435, W, 0.316, 3.669, sand)
        fascia("KING POWER", 0, 6.063, -6.475, W, 1.088, blue)
        for s in [-1, 1]:
            box(s * 6.442, 6.063, -6.414, 0.643, 1.044, 0.041, paper)
            sign("OH", s * 6.442, 6.055, -6.385, 0.512, 0.316, marine)
    else:
        box(0, 2.863, -depth + 0.412, W, 5.728, 0.33, shade)
        box(0, 1.41, -0.144, W, 1.33, 0.36, slate)
    # Parapet, stairs and silver guardrail in front of the supporters.
    cut = 2.16 if gate else 0
    x = -cut * gate / 2
    box(x, 0.367, 0.302, W - cut, 0.766, 0.356, slate)
    rod((x - (W - cut) / 2, 1.69, 0.294), (x + (W - cut) / 2, 1.69, 0.294), 0.04, silver)
    for k in range(-4, 5):
        if not gate or k * gate < 3:
            box(k * 1.61, 1.13, 0.286, 0.07, 1.148, 0.082, silver)
    # Raked canopy, diagonal steel webs, corrugated soffit and lighting.
    box(0, top - 0.125, 1.122, W, 0.93, 0.192, slate)
    box(0, top + 0.443, 1.122, W, 0.186, 0.23, silver)
    box(0, top - 0.581, 1.122, W, 0.121, 0.22, iron)
    # The north canopy continues past the seating over the rear concourse.
    # Pitch the sheets, flashings and solar arrays together, with no gaps
    # between steps when looking back at the stand from the river.
    run = (20.25 if long_side else depth) + 1.24
    start = len(vertices)
    box(0, top, 1.2 - run / 2, W, 0.16, run, steel if main or long_side else "adb6bb")
    for j in range(12):
        box(0, top - 0.13, 1.2 - (j + 0.5) * run / 12, W, 0.14, 0.11, iron)
    box(0, top - 0.16, 1.2 - run, W, 0.62, 0.22, silver)
    if main or long_side:
        for i in range(-6, 7):
            box(i * 1.025, top + 0.129, 1.2 - run / 2, 1, 0.085, run - 0.86, "394859" if i % 2 else "344456")
        for r in range(12):
            box(0, top + 0.179, 0.77 - (run - 0.86) * r / 11, W, 0.033, 0.049, silver)
    else:
        for i in range(-8, 9):
            box(i * 0.78, top + 0.093, 1.2 - run / 2, 0.051, 0.056, run, paper)
    for j in range(start, len(vertices)):
        x, minus_z, y = vertices[j]
        vertices[j] = x, minus_z, y + 0.23 - 0.85 * (1.2 + minus_z) / run
    for s in [-1, 1]:
        x = s * 3.41
        box(x, top * 0.5 - 0.33, -depth, 0.439, top - 0.64, 0.469, slate)
        for k in range(6):
            a = 1.07 - k * (depth + 1) / 6
            b = a - (depth + 1) / 6
            h = top - k * (depth + 1) * 0.85 / (6 * run)
            rod((x, h - 1.11, a), (x, h - 1.253, b), 0.082, iron)
            rod((x, h - 0.021, a), (x, h - 0.161, b), 0.081, iron)
            rod((x, h - 1.11, a), (x, h - 0.082, (a + b) / 2), 0.052, steel)
            rod((x, h - 0.082, (a + b) / 2), (x, h - 1.253, b), 0.052, steel)
            if k % 2 == 0:
                box(x, h - 1.207, a, 1.973, 0.141, 0.526, iron)
                box(x, h - 1.295, a, 1.745, 0.048, 0.359, light)
    box(0, top * 0.5 - 0.31, -depth - 0.19, W, top - 0.58, 0.424, slate)
    for i in range(-17, 18):
        box(i * 0.387, top * 0.5 - 0.39, -depth - 0.421, 0.041, top - 0.89, 0.079, steel)
    if long_side:
        for x in [-3.41, 3.41]:
            box(x, 4.07, -19.75, 0.29, 10.1, 0.29, slate)
            rod((x, 6.7, -19.75), (x, 9.34, -15.36), 0.11, silver)
            rod((x, 9.43, -11.71), (x, 9.04, -20.18), 0.14, iron)
    if main:
        box(0, top - 2.67, -depth - 0.55, 0.187, 4.19, 0.2, silver)
        rod((0, top - 4.74, -depth - 0.55), (0, top - 5.34, -depth - 0.22), 0.09, silver)


stand(13, long_side=True)
copies("Noordtribune", [((k - 3.5) * W, 0, -37.4, 0) for k in range(8)])
stand(12)
copies("Koptribune", [(s * 58.55, 0, (k - 2) * W, -s * pi / 2) for s in [-1, 1] for k in range(5)])
stand(9, True)
copies("Hoofdtribune", [((k - 3.5) * W, 0, 37.4, pi) for k in [0, 1, 2, 5, 6, 7]])
for side in [-1, 1]:
    stand(9, True, side)
    link("Spelerstribune" + ("Links" if side < 0 else "Rechts"), side * W * 0.5, 0, 37.4, pi)

# Fascia text faces the pitch. The tunnel and dugouts interrupt the rail.
for x in [-1, 1]:
    for j in range(5):
        label = ["LEUVEN", "KING POWER", "KOMAAN LEUVEN", "KING POWER", "DEN DREEF"][j]
        fascia(label, x * 57.978, 0.753, (j - 2) * W, 13.59, 1.15, blue if j % 2 else marine, paper, -x * pi / 2)
        fascia(
            ["OH LEUVEN", "LEUVEN", "OH LEUVEN", "DEN DREEF", "OH LEUVEN"][j],
            x * 57.313,
            9.615,
            (j - 2) * W,
            13.58,
            0.837,
            slate,
            paper,
            -x * pi / 2,
        )
    for i in range(8):
        if x > 0 and i in [3, 4]:
            continue
        fascia(
            "KING POWER" if i % 2 else "OH LEUVEN",
            (i - 3.5) * W,
            0.68,
            x * 36.725,
            13.61,
            1.114,
            blue,
            paper,
            pi if x > 0 else 0,
        )
    for k in range(4):
        fascia(
            ["LEUVEN", "OUD-HEVERLEE", "DEN DREEF", "KING POWER"][k],
            (k - 1.5) * W * 2,
            9.57 if x < 0 else 16.99,
            x * 36.168,
            27.23,
            0.751,
            slate,
            paper,
            pi if x > 0 else 0,
        )
# Back of the goal stands, numbered gates and covered corner staircases.
for s in [-1, 1]:
    for j in range(-2, 3):
        k = len(vertices)
        box(0, 1.82, 0, 5.93, 3.64, 0.339, iron)
        for a in range(-15, 16):
            box(a * 0.18, 1.69, 0.177, 0.042, 3.38, 0.066, silver)
        fascia(str(j + 3), 0, 3.13, 0.224, 1.11, 0.94, blue)
        move(k, s * 70.824, 0, j * W, s * pi / 2)
    for t in [-1, 1]:
        box(s * 56.1, 1.47, t * 35.309, 4.27, 3.021, 0.18, slate)
        for i in range(6):
            box(s * (54.52 + i * 0.62), 1.81, t * 35.301, 0.034, 3.714, 0.054, silver)
link("Reclame")

# Player tunnel opens through the lower bowl and continues to the changing rooms.
for side in [-1, 1]:
    box(side * 2.133, 1.853, 43.23, 0.223, 3.718, 13.36, marine)
    for j in range(8):
        box(side * 2, 1.91, 37.51 + j * 1.48, 0.043, 2.31, 0.088, paper)
        if j % 2 == 0:
            sign("LEUVEN", side * 1.962, 1.883, 38.21 + j * 1.48, 1.21, 0.38, paper, -side * pi / 2)
box(0, 3.762, 43.04, 4.47, 0.226, 13.35, iron)
box(0, 2.251, 49.61, 4.618, 4.52, 0.184, marine)
box(0, -0.041, 43.04, 4.51, 0.087, 13.35, shade)
for i in range(8):
    box(0, 3.615, 37.62 + i * 1.571, 2.59, 0.066, 0.168, light)
fascia("OUD-HEVERLEE LEUVEN", 0, 4.174, 36.681, 10.03, 0.96, marine, paper, pi)
fascia("DEN DREEF", 0, 2.12, 49.423, 3.27, 0.971, marine, paper, pi)
# Two rows of bucket seats in each dugout.
for s in [-1, 1]:
    x = s * 14.77
    box(x, 2.417, 35.682, 10.724, 0.13, 2.21, marine)
    box(x, 1.423, 36.697, 10.72, 2.2, 0.12, window)
    for a in [-1, 1]:
        box(x + a * 5.21, 1.22, 35.699, 0.141, 2.45, 2.27, steel)
        for i in range(16):
            u = x + 0.622 * (i - 7.5)
            box(u, 0.53 + a * 0.156, 35.711 + a * 0.417, 0.521, 0.146, 0.491, blue)
            box(u, 0.914 + a * 0.156, 35.951 + a * 0.417, 0.521, 0.731, 0.13, marine)
    sign("LEUVEN", x, 2.423, 34.561, 4.71, 0.196, paper, pi)
link("Spelerstunnel")


# The lower main block with recessed black glazing, the entrance marquee,
# ventilation stacks, glazed lift shafts and the white sign down the centre.
# Leave the bend in the Dijle clear on the ticket side. The opposite
# end of the facade and the doors on the halfway line stay fixed.
cut = 11 * 1.634
box(cut / 2, 4.521, 65.681, 66.184 - cut, 10.571, 15.77, slate)
for j in range(3):
    y = 1.069 + j * 3.097
    box(cut / 2, y + 1.462, 73.64, 66.27 - cut, 0.271, 0.236, iron)
    for s in [-1, 1]:
        shift = cut if s < 0 else 0
        box(s * 17.892 + shift / 2, y + 0.053, 73.614, 26.341 - shift, 1.336, 0.08, coal)
        for k in range(5 if s < 0 else 16):
            box(s * (5.544 + 1.634 * k), y + 0.066, 73.687, 1.544, 1.173, 0.062, window if k % 4 else "30455a")
        if j:
            box(s * 34.782 + shift, y + 0.023, 73.479, 2.426, 1.837, 0.137, window)
        if j == 0:
            box(s * 34.74 + shift, 5.576, 65.467, 4.086, 13.201, 15.831, steel)
            for i in range(-8, 9):
                box(s * 34.784 + shift + i * 0.208, 5.481, 73.46, 0.036, 13.454, 0.144, silver)
box(0, 5.314, 73.752, 5.2, 9.127, 0.211, iron)
for i in [-1, 0, 1]:
    box(i * 1.479, 6.712, 73.896, 1.409, 5.816, 0.124, paper)
    box(i * 1.479, 0.973, 73.885, 1.414, 3.519, 0.137, window)
    box(i * 1.479 + 0.57, 1.068, 74.001, 0.038, 0.605, 0.08, silver)
for y in [4.857, 6.24, 7.62, 9.06]:
    box(0, y, 73.983, 4.473, 0.068, 0.096, steel)
sign("OH", 0, 7.116, 74.086, 3.954, 1.673, marine)
sign("LEUVEN", 0, 5.528, 74.082, 3.87, 0.635, marine)
box(0, 3.21, 75.058, 9.8, 0.665, 3.524, coal)
for s in [-1, 1]:
    rod((s * 4.429, -1.05, 76.291), (s * 4.429, 3.111, 76.291), 0.109, silver)
    rod((s * 4.429, 3.44, 76.291), (s * 5.644, 5.844, 73.591), 0.04, silver)
    for i in range(2 if s < 0 else 4):
        x = s * (6.6 + i * 5.64)
        box(x, 10.318, 67.183, 2.21, 1.19, 1.718, silver)
        for j in range(6):
            box(x, 9.903 + j * 0.152, 68.063, 1.715, 0.065, 0.148, steel)
    fascia("TICKETS" if s < 0 else "FANSHOP", -10 if s < 0 else 26.316, 2.014, 73.814, 7.031, 1.123, paper, marine)
    for i in range(2 if s < 0 else 6):
        x = s * (9.321 + 4.998 * i)
        turned(x, -0.875, 75.331, [(0, 0.39), (0.788, 0.487), (0.972, 0.534)], iron, 10)
        oval(x, 0.175, 75.331, 0.546, 0.423, 0.542, "376037", 8)
fascia("Oud-Heverlee Leuven", 0, 3.204, 76.879, 9.746, 0.666, marine)
fascia("KING POWER AT DEN DREEF", 0, 13.446, 58.524, 46.116, 2.691, iron)
box(0, -0.941, 77.06, 12.827, 0.774, 6.682, steps)
box(0, -0.313, 75.372, 10.682, 0.506, 3.775, sand)
for i in range(5):
    box(0, -0.726 + i * 0.142, 79.171 - i * 0.427, 10.682, 0.197, 0.452, sand)
# Welcome banners on both sides of the main stairs.
for s in [-1, 1]:
    x = s * 5.86
    rod((x, -1.25, 77.72), (x, 4.617, 77.72), 0.057, silver, 10)
    turned(x, -0.787, 77.72, [(0, 0.223), (0.44, 0.148), (0.563, 0.097)], steel, 12)
    rod((x, 4.531, 77.72), (x - s * 1.225, 4.531, 77.72), 0.04, silver, 8)
    u = x - s * 0.646
    box(u, 2.966, 77.72, 1.083, 3.073, 0.022, marine)
    for k, color in enumerate([red, paper, green]):
        box(u + (k - 1) * 0.36, 1.46, 77.72, 0.36, 0.176, 0.041, color)
    for k, letter in enumerate("OHL"):
        sign(letter, u, 3.998 - k * 0.91, 77.748, 0.666, 0.692, paper)
# Turnstiles by the short side.
for s in [-1, 1]:
    x = s * 46.05
    box(x, 3.826, 60.561, 16.391, 0.225, 5.64, steel)
    for j in [-1, 1]:
        box(x + j * 6.873, 1.466, 60.837, 2.362, 4.567, 3.816, chalk)
        box(x + j * 6.873, 1.415, 62.772, 1.663, 1.587, 0.081, window)
        for k in range(4):
            box(x + j * 6.873, 1.223 + 0.24 * k, 62.848, 1.797, 0.058, 0.081, slate)
    for k in range(-4, 5):
        u = x + 1.206 * k
        box(u, 0.762, 61.801, 0.092, 2.871, 0.129, sun)
        for j in range(4):
            box(u + 0.302, 0.198 + 0.561 * j, 61.806, 0.711, 0.044, 0.127, sun)
    fascia("Oud-Heverlee Leuven", x, 4.063, 63.454, 16.509, 1.348, marine)
link("Onthaal")

# Four corner pylons, access ladder, safety rail and reflector bowls.
turned(0, -1, 0, [(0, 0.602), (2.414, 0.602), (2.414, 0.394), (29.842, 0.229)], silver, 12)
for side in [-1, 1]:
    rod((side * 0.223, 1.52, -0.508), (side * 0.223, 30.366, -0.508), 0.033, steel, 5)
    box(0, 29.52, side * 0.742, 5.229, 0.128, 0.145, steel)
    rod((1.842 * side, 29.437, -0.741), (0, 26.251, 0), 0.109, silver)
for y in range(89):
    rod((-0.223, 1.519 + y * 0.32, -0.508), (0.223, 1.519 + y * 0.32, -0.508), 0.021, steel, 4)
for i in range(-3, 4):
    x = i * 0.719
    box(x, 30.036, 0, 0.098, 4.473, 0.117, slate)
    for j in range(5):
        y = 28.877 + j * 0.72
        rod((x, y + 0.105, 0.056), (x, y, 0.337), 0.311, lead)
        rod((x, y, 0.347), (x, y - 0.012, 0.369), 0.262, light)
for j in range(5):
    box(0, 28.988 + j * 0.72, -0.068, 5.132, 0.063, 0.193, silver)
copies("Lichtmast", [(s * 56.163, 0, t * 39.407, atan2(-s * 56, -t * 39)) for s in [-1, 1] for t in [-1, 1]])

# White tubular posts and rear supports. The mesh net stretches at impact.
for s in [-1, 1]:
    rod((0, 0, s * 3.66), (0, 2.44, s * 3.66), 0.061, paper, 14)
    rod((2.118, 0, s * 3.664), (2.118, 2.492, s * 3.664), 0.032, steel)
    rod((0, 2.446, s * 3.664), (2.118, 2.446, s * 3.664), 0.015, silver)
    rod((0, 0.027, s * 3.664), (2.118, 0.027, s * 3.664), 0.027, paper)
rod((0, 2.44, -3.66), (0, 2.44, 3.66), 0.061, paper, 14)
rod((2.118, 0.027, -3.66), (2.118, 0.027, 3.66), 0.031, paper)
copies("Doel", [(52.5, 0, 0, 0), (-52.5, 0, 0, pi)])
for s in [-1, 1]:
    for t in [-1, 1]:
        rod((s * 52.5, 0, t * 33.5), (s * 52.5, 1.649, t * 33.5), 0.021, paper)
        add(
            [(s * 52.5, 1.64, t * 33.5), (s * 52.5, 1.297, t * 33.5), (s * 52.856, 1.571, t * 33.357)],
            [(0, 1, 2)],
            red,
        )
link("Hoekvlag")

parent = building("Onderdelen")
# Only one chair and two poses are exported. Placement and team colours
# vary for each instance in the game.
box(0, 0.229, -0.034, 0.112, 0.458, 0.106, "85868a")
box(0, 0.443, 0.011, 0.451, 0.067, 0.417, "ededec")
box(0, 0.621, -0.193, 0.455, 0.36, 0.069, "fafafa")
box(0, 0.817, -0.193, 0.38, 0.068, 0.068, "ffffff")
link("Zitje")

for cheer in (False, True):
    for s in [-1, 1]:
        x = s * 0.112
        rod((x, 0.056, 0.444), (x, 0.505, 0.391), 0.086, "283344", 5)
        rod((x, 0.513, 0.398), (x, 0.545, 0.004), 0.099, "394253", 5)
        box(x, 0.068, 0.521, 0.169, 0.113, 0.276, "a29989")
    link("Broek" + str(int(cheer)))
    loft([(0, 0.51, 0, 0.201, 0.163), (0, 0.959, 0.029, 0.233, 0.138), (0, 1.094, 0.04, 0.143, 0.11)], "eeeeee", 7)
    for s in [-1, 1]:
        shoulder = (s * 0.213, 0.974, 0.039)
        elbow = (s * 0.336, 1.198, 0.109) if cheer else (s * 0.229, 0.698, 0.146)
        tip = (s * 0.402, 1.414, 0.121) if cheer else (s * 0.123, 0.656, 0.283)
        rod(shoulder, elbow, 0.081, "eeeef3", 5)
        rod(elbow, tip, 0.06, "eeeef3", 5)
    link("Trui" + str(int(cheer)))
    loft(
        [(0, 1.048, 0.08, 0.079, 0.061), (0, 1.162, 0.094, 0.1, 0.111), (0, 1.29, 0.052, 0.109, 0.115)],
        "ffffff",
        7,
    )
    for s in [-1, 1]:
        tip = (s * 0.402, 1.448, 0.121) if cheer else (s * 0.123, 0.656, 0.283)
        turned(*tip, [(-0.056, 0.052), (0.056, 0.05)], "ffffff", 5)
    link("Gezicht" + str(int(cheer)))
    loft(
        [(0, 1.234, 0.054, 0.116, 0.135), (0, 1.325, 0.05, 0.106, 0.112), (0, 1.358, 0.048, 0.036, 0.047)],
        "ffffff",
        6,
    )
    link("Kapsel" + str(int(cheer)))

# Truncate an icosahedron, then project its stitched pentagons and hexagons
# onto the inflated ball. Dark recessed seams separate the white panels.
bm = bmesh.new()
bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)


def panel(ring, tint):
    centre = sum(ring, Vector()) / len(ring)
    n = len(ring)
    pts = [tuple(centre.normalized() * 0.1106)]
    for f, r in [(0.51, 0.1107), (0.973, 0.11), (1, 0.1086)]:
        for i, a in enumerate(ring):
            b = ring[(i + 1) % n]
            for t in [0, 0.333, 0.667]:
                pts.append(tuple(centre.lerp(a.lerp(b, t), f).normalized() * r))
    k = n * 3
    faces = [(0, j + 1, (j + 1) % k + 1) for j in range(k)]
    for offset in [1, k + 1]:
        faces.extend(
            [(offset + j, offset + j + k, offset + (j + 1) % k + k, offset + (j + 1) % k) for j in range(k)]
        )
    add(pts, faces, tint, len(faces))


for v in bm.verts:
    axis = v.co.orthogonal().normalized()
    second = v.co.cross(axis).normalized()
    ring = sorted(
        [v.co.lerp(e.other_vert(v).co, 1 / 3) for e in v.link_edges],
        key=lambda p: atan2(p.dot(second), p.dot(axis)),
    )
    panel(ring, "17223b")
for face in bm.faces:
    ring = []
    for loop in face.loops:
        a, b = loop.vert.co, loop.link_loop_next.vert.co
        ring.extend([a.lerp(b, 1 / 3), a.lerp(b, 2 / 3)])
    panel(ring, "f8f6df")
bm.free()
link("Bal")

# Nineteen balcony courses, then a smaller glazed twentieth floor.
# Heights in the model are relative to Tervuursevest at 26.05 m.
from random import Random

rng = Random(314)
parent = building("Riverside")
pitch = 2.71
base = 2.9
roof = base + 19 * pitch
box(0, 26.5, 0, 61.76, 55.35, 15.711, shade)
box(0, roof + 0.02, 0, 62.56, 0.28, 19.48, "e6e5e0")
box(0, 55.84, 0, 56.48, 2.84, 11.92, window)
box(0, 57.26, 0, 56.94, 0.26, 12.16, "74787a")
for x in [-23.66, -3.43, 18.81]:
    box(x, 58.14, 0.75, 5.873, 1.53, 4.68, steps)
    box(x, 58.88, 0.75, 5.9, 0.12, 4.76, slate)
for s in [-1, 1]:
    box(s * 31.028, 26.69, 0, 0.56, 55.72, 19.36, "e5e5e2")
    box(0, 0.91, s * 7.959, 61.654, 3.846, 0.269, window)
    for k in range(-9, 10):
        box(k * 3.377, 1.013, s * 8.351, 0.315, 4.192, 0.651, chalk)
    for k in range(-7, 8):
        box(k * 3.74, 55.87, s * 5.98, 0.158 if k % 3 else 3.4, 2.72, 0.171, chalk)
        box(k * 3.74, 55.01, s * 8.65, 0.069, 1.02, 0.063, silver)
    box(0, 55.49, s * 8.65, 56.82, 0.062, 0.073, silver)
    # The north end has a narrow band of windows, the south has projecting loggias.
    box(s * 31.35, 28.39, 0, 0.105, 51.8, 3.38 if s > 0 else 6.05, iron)
link("Woontoren")
for variant in [0, 1]:
    for s in [-1, 1]:
        k = len(vertices)
        box(0, 0.08, 8.36, 62.01, 0.18, 2.733, "dedbd3")
        box(0, 0.143, 9.685, 62.12, 0.123, 0.139, chalk)
        box(0, 1.243, 9.698, 62.19, 0.067, 0.073, paper)
        box(0, 0.323, 9.69, 62.1, 0.04, 0.063, silver)
        for i in range(-15, 16):
            x = i * 1.993
            tone = rng.choice(["647782", "948f82", "485b6d", "747679", "727d86", "647177", "465661", "b6b2a1"])
            box(x, 1.41, 7.955, 1.954, 2.47, 0.163, tone)
            box(x - 0.984, 1.41, 8.063, 0.064, 2.49, 0.127, chalk)
            box(x + 0.286, 1.41, 8.063, 0.045, 2.49, 0.122, silver)
            box(x, 1.937, 8.084, 1.975, 0.039, 0.096, silver)
            box(x, 0.722, 9.666, 1.931, 0.746, 0.055, rng.choice(["72838d", "7e8890", "747d81", "545a5f", "8c9295"]))
            box(x - 0.994, 0.725, 9.692, 0.063, 1.108, 0.098, paper)
            if (i + 15) % 5 == 0:
                box(x - 0.981, 1.41, 8.61, 0.12, 2.5, 1.431, silver)
        move(k, 0, 0, 0, 0 if s == 1 else pi)
    for i in range(-1, 2):
        box(31.421, 1.38, i * 1.064, 0.108, 1.38, 0.99, steel)
        box(31.46, 1.38, i * 1.064 + 0.49, 0.097, 1.46, 0.055, chalk)
        box(-31.414, 1.42, i * 1.96, 0.119, 2.37, 1.9, "5e727f")
        for s in [-1, 1]:
            box(-31.33, 1.38, s * (4.11 + i * 0.39), 0.12, 1.13, 0.31, steel)
    box(-31.92, 0.075, 0, 1.34, 0.18, 6.53, paper)
    box(-32.54, 1.17, 0, 0.069, 0.066, 6.5, paper)
    for j in range(-4, 5):
        box(-32.54, 0.66, j * 0.801, 0.052, 1.04, 0.06, silver)
    for s in [-1, 1]:
        box(-31.93, 1.17, s * 3.21, 1.25, 0.066, 0.06, paper)
    copies("Balkons" + str(variant), [(0, base + pitch * j, 0, 0) for j in range(variant, 19, 2)])

# A few apartments have extended their awning. Avoid repeating these every second storey.
for j, i in [(5, -4), (13, -11), (16, 5), (16, 10)]:
    y = base + pitch * (j + 1)
    box(i * 1.993, y - 0.22, -9.05, 3.78, 0.12, 2.02, "a34033")
    box(i * 1.993, y - 0.35, -10.03, 3.78, 0.25, 0.044, "b64f43")
link("Zonneschermen")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/DenDreef.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
