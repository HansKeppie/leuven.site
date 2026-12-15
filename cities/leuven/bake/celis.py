"""Fietsen Celis, Pastoor Legrandstraat 45. July 2022.

blender -b --factory-startup --python cities/leuven/bake/celis.py
"""

import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, vertices
from display_bicycle import bicycle, ring

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(45)
earth, brick, lime = "977e6c", "a48870", "e2d5b9"
iron, black, slate, zinc = "353138", "19181e", "595053", "abadad"
white, ivory, gold, blue = "fffdf6", "efdbbe", "ffcf52", "224387"
left, right, door = -5.67, 4.72, 1.91
lights = (-2.371, 0.077, 4.034)
sill, lintel, fan = 1.027, 2.978, 2.396


def frame(u, y, d, w, h, col, t=0.055, thick=0.068):
    for side in (-1, 1):
        box(u + side * (w - t) / 2, y, d, t, h, thick, col)
        box(u, y + side * (h - t) / 2, d, w - 2 * t, t, thick, col)


def span(x0, x1, y0, y1, d=-0.05, thickness=0.26, col=brick):
    box((x0 + x1) / 2, (y0 + y1) / 2, d, x1 - x0, y1 - y0, thickness, col)


def sheet(path, z0, z1, col):
    # Closed prism through the section drawn on the elevation.
    n = len(path)
    add(
        [(x, y, z) for z in (z0, z1) for x, y in path],
        [list(range(n)), list(range(2 * n - 1, n - 1, -1))]
        + [(a, a + n, (a + 1) % n + n, (a + 1) % n) for a in range(n)],
        col,
    )


def arch(u, y, r, d, wall, depth):
    # Build the soffit explicitly. The fanlight and the inner gate sit behind it.
    curve = [(u + r * cos(pi * k / 22), y + r * sin(pi * k / 22)) for k in range(23)]
    for a, b in pairwise(curve):
        sheet([a, (a[0], y + r + 0.137), (b[0], y + r + 0.137), b], d - depth, d, wall)


def surround(u, y, r, d):
    for i in range(23):
        a = (i + 0.5) * pi / 23
        length = 0.185 if i == 11 else 0.112
        radius = r + length / 2
        box(
            u + radius * cos(a),
            y + radius * sin(a),
            d,
            length,
            (r + 0.038) * pi / 23 - 0.005,
            0.048,
            lime if i == 11 else rng.choice([brick, "805c4a", "875e4a"]),
            a,
        )


# Three deep front windows, asymmetrical upper row, and a single round-headed door.
for x0, x1 in (
    (left, lights[0] - 0.552),
    (lights[0] + 0.552, lights[1] - 0.552),
    (lights[1] + 0.552, door - 0.429),
    (door + 0.429, lights[2] - 0.552),
    (lights[2] + 0.552, right),
):
    span(x0, x1, -0.773, 3.396)
for x in lights:
    span(x - 0.552, x + 0.552, -0.773, sill)
    span(x - 0.552, x + 0.552, lintel, 3.396)
arch(door, fan, 0.429, 0.08, brick, 0.26)
span(door - 0.429, door + 0.429, fan + 0.566, 3.396)
span(left, right, 3.396, 5.972, -0.23, 0.62)
# The rear wall overlaps the remaining tile under the pitched roof.
box(2.467, 2.599, -4.829, 16.42, 6.747, 5.546, earth)
box(left + 0.069, 2.599, -1.112, 0.166, 6.747, 2.224, earth)
# In the side elevation the roof falls right down to the bins at the street end.
start = len(vertices)
span(-2.272, 0.442, -0.718, 3.018, -2.985, 5.94, earth)
span(2.894, 5.551, -0.718, 3.018, -2.996, 5.98, earth)
span(0.442, 2.894, -0.718, 3.018, -3.267, 5.414, earth)
arch(1.668, 1.655, 1.226, 0.016, earth, 0.618)
span(0.442, 2.894, 3.018, 3.068, -1.165, 2.28, earth)
sheet([(-2.278, 3.018), (5.551, 3.018), (5.551, 3.126), (0, 5.972), (-2.278, 5.972)], -5.978, 0.011, earth)
move(start, right, 0, 0, -pi / 2)
save("Celis_Brick")

# Rows of rounded pantiles, boxed eaves, edge flashing and a small roof light.
sheet([(-7.594, 5.93), (-7.594, 6.396), (-4.782, 8.701), (0.18, 5.986), (0.18, 5.93)], -10.718, 5.782, "846455")
move(0, 0, 0, 0, -pi / 2)
start = len(vertices)
sheet([(-0.33, 5.947), (-0.33, 6.293), (5.726, 3.18), (5.726, 3.069), (5.5, 3.09)], -10.8, -4.542, "936557")
move(start, 0, 0, 0, -pi / 2)
save("Celis_Tile")
for x, d, y, w in [(-0.496, 0.162, 5.946, 10.497), (7.648, 5.70, 3.109, 6.216)]:
    box(x, y, d, w, 0.148, 0.177, iron)
    box(x, y + 0.068, d + 0.091, w, 0.049, 0.043, zinc)
for i in range(32):
    d = 0.071 + i * 0.178
    y = 6.112 - 0.514 * d
    rod((4.563, y, d), (10.739, y, d), 0.034, "7b5044", 6)
    box(4.568, y - 0.009, d, 0.129, 0.117, 0.204, "996653")
rod((4.595, 6.033, 0), (4.595, 3.094, 5.699), 0.071, slate, 6)
for i in range(58):
    u = -5.686 + i * 0.179
    rod((u, 6.020, 0.185), (u, 8.731, -4.778), 0.043, "946e5e", 5)
for u in (left + 0.024, 10.675):
    d = 0.142 if u < 0 else 5.607
    rod((u, -0.453, d), (u, 5.951 if u < 0 else 3.096, d), 0.043, zinc)
    for h in (0.619, 1.939, 2.861):
        box(u, h, d, 0.113, 0.044, 0.118, slate)
for u, w, y, d, col in [(7.68, 1.117, 4.933, 2.468, zinc), (7.68, 0.976, 4.981, 2.468, "435458")]:
    start = len(vertices)
    box(0, 0, 0, 1.009, 0.095, w, col, -0.475)
    move(start, u, y, d, -pi / 2)
save("Celis_Roof")


# Flat lintels below shallow relieving arches and pairs of iron wall ties.
for x in lights:
    frame(x, 2.0, -0.093, 1.11, 1.964, black, 0.062, 0.091)
    frame(x, 2, -0.051, 1.014, 1.861, iron, 0.019, 0.027)
    frame(x, 4.417, 0.122, 0.933, 0.948, black, 0.065, 0.132)
    for y, w in ((sill, 1.209), (lintel, 1.442), (3.919, 1.088), (4.928, 1.329)):
        box(x, y, 0.031, w, 0.092, 0.271, slate)
        box(x, y - 0.043, 0.141, w, 0.029, 0.074, iron)
    for y, w in ((3.075, 1.21), (5.031, 1.14)):
        for i in range(-7, 8):
            t = i / 7
            box(
                x + w * t * 0.492,
                y + 0.143 * (1 - t * t),
                0.091,
                w * 0.061,
                0.099,
                0.037,
                rng.choice([brick, "75503c", "724d38"]),
                -0.42 * t,
            )
    for side in (-1, 1):
        a = x + side * 0.196
        box(a, 3.588, 0.122, 0.023, 0.264, 0.05, iron)
        box(a, 3.618, 0.144, 0.095, 0.028, 0.023, black)
        rod((a, 3.427, 0.126), (a, 3.472, 0.126), 0.028, iron)
# The wing has a deep arched mahogany gate and one narrow upper light.
start = len(vertices)
surround(1.668, 1.655, 1.226, 0.022)
for i in range(26):
    x = 1.668 + (i - 12.5) * 0.094
    top = 1.696 + (1.23**2 - (x - 1.668) ** 2) ** 0.5
    box(x, top / 2, -0.469, 0.092, top, 0.143, rng.choice(["392527", "4e3332", "47302f"]))
frame(1.67, 4.022, 0.031, 1.049, 1.411, iron, 0.094, 0.1)
box(1.67, 4.753, 0.022, 1.23, 0.113, 0.20, slate)
box(1.67, 3.294, 0.037, 1.17, 0.085, 0.16, slate)
move(start, right, 0, 0, -pi / 2)
save("Celis_Frames")

for x in lights:
    box(x, 4.417, 0.121, 0.843, 0.859, 0.032, "42434b")
box(right - 0.025, 4.022, 1.67, 0.022, 1.272, 0.94, "37323a")
save("Celis_Glass")
# Lace valances seen in all three windows.
for x in lights:
    for i in range(-7, 8):
        u = x + i * 0.0535
        h = 0.245 + 0.055 * cos(i * pi * 0.5)
        box(u, 4.836 - h / 2, 0.143, 0.0537, h, 0.014, ("afaba0", "cbc4b1", "d1c9bd")[i % 3])
        oval(u, 4.848 - h, 0.154, 0.027, 0.039, 0.008, "dbd4c6", 5)
    box(x, 4.067, 0.169, 0.142, 0.124, 0.044, "a07852")
    for j in range(6):
        oval(
            x + 0.079 * cos(j * 2.7),
            4.164 + 0.096 * sin(pi * j / 5),
            0.164,
            0.036,
            0.054,
            0.017,
            rng.choice(["71804d", "576434", "7d6548"]),
            5,
        )
save("Celis_Lace")

surround(door, fan, 0.429, 0.083)
ring(door, fan, -0.024, 0.391, 0.039, black, 0, pi)
for a in [k * pi / 6 for k in range(1, 6)]:
    rod((door, fan, -0.035), (door + 0.37 * cos(a), fan + 0.37 * sin(a), -0.035), 0.012, iron, 6)
frame(door, 1.337, -0.031, 0.869, 2.144, black, 0.083, 0.162)
frame(door, 1.337, -0.012, 0.714, 2.021, iron, 0.039, 0.134)
box(door, 1.026, 0.018, 0.681, 0.083, 0.082, iron)
for i in range(6):
    box(door, 0.402 + i * 0.106, -0.009, 0.692, 0.102, 0.127, black)
    box(door, 0.436 + i * 0.106, 0.054, 0.627, 0.014, 0.017, iron)
box(door, 0.794, 0.063, 0.286, 0.043, 0.031, slate)
rod((door + 0.285, 1.322, 0.093), (door + 0.285, 1.468, 0.093), 0.015, zinc)
for y in (1.322, 1.468):
    rod((door + 0.285, y, 0.011), (door + 0.285, y, 0.093), 0.014, slate)
box(door, 0.195, 0.179, 1.002, 0.214, 0.469, slate)
box(door, 0.291, 0.201, 1.021, 0.069, 0.514, "776b62")
# Blue parking plate, street number and a framed notice to the right of the entrance.
for x, y, w, h, col in [
    (-1.122, 2.079, 0.488, 0.237, blue),
    (1.344, 1.76, 0.132, 0.093, "7e6648"),
    (2.598, 1.381, 0.377, 0.263, "682c30"),
]:
    box(x, y, 0.104, w, h, 0.061, col)
    frame(x, y, 0.139, w - 0.014, h - 0.014, ivory if x < 0 else iron, 0.009, 0.01)
box(2.598, 1.381, 0.142, 0.258, 0.167, 0.016, white)
for i in range(5):
    box(2.598, 1.339 + i * 0.018, 0.154, 0.199 - 0.024 * (i % 2), 0.005, 0.008, slate)
save("Celis_Door")

for x in lights:
    box(x, 2.002, -0.071, 1.012, 1.858, 0.013, "6e8596")
box(door, 1.684, -0.029, 0.643, 1.275, 0.012, "7397af")
sheet(
    [(door + 0.371 * cos(pi * i / 20), fan + 0.371 * sin(pi * i / 20)) for i in range(21)],
    -0.075,
    -0.061,
    "465565",
)
save("Celis_Screen")

# Separate gold shop lettering, trade decals and a used bicycle placard.
sign("P", -1.307, 2.079, 0.149, 0.061, 0.123, white)
sign("FIETSHANDEL", -1.087, 2.109, 0.15, 0.272, 0.034, white)
sign("CELIS", -1.087, 2.042, 0.149, 0.146, 0.039, white)
sign("45", 1.344, 1.76, 0.143, 0.079, 0.049, white)
sign("CLEMENSO", lights[0], 2.587, -0.043, 0.731, 0.092, "e7c785")
for text, y, w in [("Elektrische", 2.249, 0.58), ("fietsen", 2.123, 0.352)]:
    sign(text, lights[1], y, -0.042, w, 0.083, white)
for x, y, w, h, col in [
    (0.082, 2.529, 0.507, 0.141, ivory),
    (4.014, 1.596, 0.369, 0.086, white),
    (door, 1.193, 0.271, 0.126, blue),
    (door + 0.212, 1.174, 0.079, 0.117, "a43757"),
    (door - 0.207, 1.188, 0.102, 0.135, "398870"),
]:
    box(x, y, -0.009, w, h, 0.022, col)
sign("SHIMANO", 0.082, 2.555, 0.012, 0.274, 0.037, "31476a")
sign("BOSCH", 4.014, 1.595, 0.012, 0.219, 0.044, "a73224")
for x, y in ((door, 1.909), (lights[0], 2.401)):
    rod((x, y, -0.043), (x, y, 0.001), 0.099, blue, 16)
    ring(x, y, 0.006, 0.087, 0.004, white, count=16)
    sign("CELIS", x, y, 0.011, 0.133, 0.039, white)
sign("OPENINGSUREN", door, 1.61, 0.011, 0.396, 0.033, gold)
for i in range(5):
    for x, w in ((door - 0.18, 0.125), (door + 0.064, 0.089), (door + 0.185, 0.093)):
        box(x, 1.342 + i * 0.052, 0.007, w - 0.007 * (i % 3), 0.015, 0.009, "eace60")
save("Celis_Letters")


# Glimpses through the panes. The small cycle stands on the left window sill.
# Slatted stock shelves and a workbench visible through the door.
box(-0.43, 2.067, -2.054, 10.451, 4.379, 0.121, "564a42")
box(door, 1.076, -1.685, 1.656, 0.953, 0.466, "403731")
box(door, 1.546, -1.685, 1.713, 0.086, 0.522, "ae8261")
box(door, 2.209, -1.945, 1.665, 1.151, 0.029, "75675d")
for i in range(-4, 5):
    u = door + 0.149 * i
    h = 2.209 + 0.073 * cos(i * 5.19)
    rod((u, h, -1.89), (u, h + 0.237, -1.89), 0.016, zinc, 5)
    box(u, h, -1.89, 0.054, 0.131, 0.055, ("c84e2a", "485968", "bd9f54")[i % 3])
for y in (1.108, 1.238, 1.368):
    box(door, y, -1.441, 1.589, 0.116, 0.048, "52443b")
    box(door, y, -1.404, 0.379, 0.019, 0.035, zinc)
box(-0.429, 3.376, -1.061, 10.451, 0.145, 2.137, "bcab8c")
box(-0.429, 0.278, -1.095, 10.451, 0.121, 2.22, "67584b")
for u in lights:
    box(u, 0.645, -0.522, 1.368, 0.746, 0.972, "84745d")
    box(u, 1.004, -0.582, 1.378, 0.069, 0.944, "c8b090")
    for h in (1.86, 2.39):
        box(u, h, -1.875, 1.748, 0.044, 0.329, "967452")
        for i in range(7):
            height = rng.uniform(0.174, 0.398)
            box(
                u + (i - 3) * 0.214,
                h + 0.02 + height / 2,
                -1.86,
                0.193,
                height,
                0.21,
                rng.choice(["554e50", "b1894d", "853835", "46625a"]),
            )
    box(u, 3.024, -0.359, 0.674, 0.119, 0.172, iron)
for u, h, w in ((3.862, 0.401, 0.448), (4.311, 0.439, 0.394), (4.147, 0.294, 0.512)):
    box(u, 1.04 + h / 2 + (0.446 if h < 0.31 else 0), -0.641, w, h, 0.642, "b49365")
    box(u, 1.04 + h / 2 + (0.446 if h < 0.31 else 0), -0.312, 0.089, h, 0.018, "d6b87f")
for x in (-2.681, -2.086, 0.31):
    rod((x, 1.027, -0.281), (x, 1.151, -0.281), 0.067, "af7448")
    for i in range(6):
        oval(
            x + 0.047 * sin(i * 1.03),
            1.157 + 0.038 * (i % 3),
            -0.281 + 0.047 * cos(i * 1.03),
            0.037,
            0.037,
            0.039,
            rng.choice(["648447", "8aa162", "bab383"]),
            6,
        )
for x, y, k, col in ((-2.423, 1.043, 0.515, "948fcb"), (-0.126, 1.042, 0.896, "d4c7a6")):
    start = len(vertices)
    bicycle(0, 0, col, True, 0)
    for i in range(start, len(vertices)):
        a, b, c = vertices[i]
        vertices[i] = (x + a * k, 0.581 + b * k, y + c * k)
save("Celis_Showroom")
for u in lights:
    box(u, 2.956, -0.35, 0.612, 0.018, 0.104, "fff1bb")
save("Celis_Led")


# The game terrain drops eastwards and out to the road. Lay the pavers
# directly on its two local gradients so the wheels sit on the court.
def ground(u, d):
    return min(0.06634 * u - 0.0355 * (d - 1), 0.04675 * u - 0.0317 * (d - 1) + 0.069) + 0.056


# Running bond. Use quads over a darker slab for the close pavement view.
for i in range(30):
    d0 = i * 0.205
    d1 = d0 + 0.205
    start = -5.665
    end = 4.62 if i < 27 else 3.38
    for j in range(28):
        x0 = max(start, start + (j - (0.5 if i % 2 else 0)) * 0.396)
        x1 = min(end, start + (j + 1 - (0.5 if i % 2 else 0)) * 0.396)
        if x1 <= x0:
            continue
        points = [(x0, d0), (x0, d1), (x1, d1), (x1, d0)]
        add([(x, ground(x, d) - 0.008, d) for x, d in points], [(0, 1, 2, 3)], "615946")
        colour = rng.choice(("aba596", "a59d89", "9d9884", "a7a08a", "aaa391", "adaa92"))
        add(
            [
                (x + dx, ground(x + dx, d + dd), d + dd)
                for (x, d), (dx, dd) in zip(
                    points, ((0.005, 0.005), (0.005, -0.005), (-0.005, -0.005), (-0.005, 0.005))
                )
            ],
            [(0, 1, 2, 3)],
            colour,
        )
for i in range(23):
    x = -5.46 + i * 0.391
    box(x, ground(x, 6.17) - 0.044, 6.172, 0.387, 0.133, 0.123, "999488", 0.066)
save("Celis_Paving")

cycles = [
    (-1.662, 2.955, -0.047, "314242", False),
    (-1.308, 3.78, 0.061, "4b3934", True),
    (-1.491, 4.484, 0.297, "c1c3ba", False),
    (-0.742, 5.234, -0.107, "934645", True),
    (3.092, 1.497, -1.323, "292d37", False),
    (3.818, 1.395, 1.654, "615573", True),
    (3.547, 3.432, 1.598, "212d38", True),
    (4.219, 3.514, 1.437, "3e584b", False),
]
for i, (x, d, a, paint, step) in enumerate(cycles):
    start = len(vertices)
    bicycle(0, 0.007, paint, step, 0)
    # Two narrow contact patches per cycle, tilted with the pavers.
    for u in (-0.517, 0.517):
        for v, r, col in ((0.002, 0.063, "756a5f"), (0.004, 0.033, "413932")):
            add(
                [(u + 2.35 * r * cos(k * pi / 6), v, r * sin(k * pi / 6)) for k in range(12)],
                [list(range(12))],
                col,
            )
    for u in (-0.516, 0.516):
        for side in (-1, 1):
            box(u + 0.148, 0.502, 0.021 * side, 0.025, 0.089, 0.009, "e79c38", -0.742)
    if i in (1, 5, 6):
        for side in (-1, 1):
            box(0.474, 0.578, side * 0.116, 0.423, 0.271, 0.154, "3a3031")
            box(0.474, 0.671, side * 0.137, 0.428, 0.079, 0.153, "544144")
            box(0.492, 0.59, side * 0.207, 0.028, 0.147, 0.027, "252227")
    if i == 3:
        # Red second-hand ticket tied diagonally to the rear rack.
        start_tag = len(vertices)
        box(0, 0, 0.105, 0.541, 0.145, 0.019, "b42d24")
        sign("OCCASIE", 0, 0, 0.12, 0.483, 0.086, white)
        for k in range(start_tag, len(vertices)):
            u, v, h = vertices[k]
            vertices[k] = (0.467 + 0.492 * u - 0.871 * h, v, 0.373 + 0.871 * u + 0.492 * h)
    move(start, x, 0, d, a)
    for j in range(start, len(vertices)):
        u, v, h = vertices[j]
        vertices[j] = (u, v, h + ground(u, -v))
save("Celis_Cycles")

# Low brick planter along the pavement, heavily clipped shrubs inside.
box(4.964, 0.318, 6.132, 3.362, 0.701, 1.127, earth)
save("Celis_Arcade")
box(4.964, 0.669, 6.132, 3.416, 0.079, 1.165, "817467")
box(4.964, 0.718, 6.132, 3.096, 0.049, 0.854, "463329")
# Small folded leaves catch the light at different angles along the hedge.
for i in range(13):
    x = 3.649 + i * 0.22
    h = 1.003 + 0.052 * cos(i * 1.583)
    oval(x, h, 6.11, 0.224, 0.413, 0.386, rng.choice(["41542c", "5c6934", "607334"]), 7)
    for j in range(87):
        a, b = rng.uniform(-0.135, 0.135), rng.uniform(-1.986, 1.986)
        u, y, d = x + a, h + 0.419 * cos(b), 6.118 + 0.39 * sin(b)
        if i in (0, 12):
            u += 0.14 if i else -0.14
        q, t = rng.uniform(0.022, 0.061), rng.uniform(0.019, 0.064)
        add(
            [(u - q, y + t, d), (u, y - t, d - t), (u + q, y + 0.017, d), (u, y + 0.003, d + q)],
            [(0, 1, 3), (3, 1, 2)],
            rng.choice(["70803c", "899446", "58692a", "92a644", "737f32", "9fa049"]),
        )
save("Celis_Planting")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Celis.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
