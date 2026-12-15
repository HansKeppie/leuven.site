"""Het Seinhuis by Heverlee station.

blender -b --factory-startup --python cities/leuven/bake/seinhuis.py
"""

import sys
from math import atan2, cos, hypot, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

chalk, cream, shadow = "f1efeb", "ece6d6", "b6b1a9"
brick, tile, plinth, bluestone = "d99472", "b46b52", "90877d", "797975"
lead, iron, sage, pane = "7e8383", "2c2d32", "939982", "494d59"
bronze, brass, glow = "523f38", "ba9464", "ffda94"
entrance = (-3.96, 0, -4.01, -pi / 4)
bay = (-6.075, 0, -10.642, -pi / 2)
service = (-2.25, 0, -0.935, -pi / 2)

# The rear follows the coarser tile behind the two street wings.
outline = [
    (2.27, 0.08),
    (-2.25, 0.08),
    (-2.25, -2.86),
    (-2.81, -2.86),
    (-5.11, -5.16),
    (-5.11, -5.64),
    (-6.075, -5.64),
    (-6.075, -13.35),
    (-7.16, -13.35),
    (-3.92, -18.05),
    (-1.64, -19),
    (0.14, -24.01),
    (2.06, -24.01),
    (2.27, -10.24),
]


def run(a, b, low, high, col):
    x, z = a
    u, d = b
    mark = len(vertices)
    box(0, (high + low) / 2, -0.09, hypot(x - u, z - d) + 0.004, high - low, 0.18, col)
    move(mark, (x + u) / 2, 0, (z + d) / 2, atan2(d - z, x - u))


def walls(low, high, col):
    for i, a in enumerate(outline):
        # The arched corner is open and gets its own wall.
        if i != 3:
            run(a, outline[(i + 1) % len(outline)], low, high, col)


def roof_plate(path, y, col):
    add([(x, y, z) for x, z in path], [list(reversed(range(len(path))))], col)


walls(0.644, 4.062, brick)
save("Seinhuis_Brick")
walls(-0.52, 0.645, plinth)
start = len(vertices)
for i in range(3):
    box(0, 0.154 * i - 0.138, 0.583 - 0.167 * i, 2.52 - i * 0.08, 0.569, 0.969 - i * 0.292, plinth)
    box(0, 0.154 * i + 0.131, 0.59 - 0.167 * i, 2.56 - i * 0.08, 0.073, 0.993 - i * 0.292, bluestone)
for s in [-1, 1]:
    box(1.075 * s, 0.264, 0.571, 0.319, 1.08, 0.506, plinth)
    box(1.075 * s, 0.808, 0.571, 0.362, 0.079, 0.53, shadow)
move(start, *entrance)
# Service steps run perpendicular to the entrance on the end wall.
start = len(vertices)
for i in range(3):
    box(0, 0.144 * i - 0.099, 0.468 - 0.148 * i, 1.381, 0.538, 0.933 - 0.3 * i, bluestone)
    box(0, 0.144 * i + 0.146, 0.477 - 0.148 * i, 1.417, 0.062, 0.957 - 0.3 * i, plinth)
move(start, *service)
box(-9.821, -0.14, -1.032, 2.546, 0.46, 0.668, "988575")
save("Seinhuis_Stone")

walls(4.062, 6.21, chalk)
# Render bands wrapping round to the side door.
for x, w in [(-1.69, 1.12), (1.72, 1.1)]:
    box(x, 1.045, 0.082, w, 0.171, 0.048, chalk)
box(0.01, 3.349, 0.082, 4.52, 0.201, 0.048, chalk)
for y in [1.045, 3.349]:
    box(-2.256, y, -2.131, 0.048, 0.193, 1.46, chalk)
    box(-2.54, y, -2.859, 0.578, 0.193, 0.055, chalk)
    box(-2.256, y, -0.149, 0.048, 0.193, 0.456, chalk)
    box(-5.606, y, -5.64, 0.971, 0.225, 0.053, chalk)
    box(-6.07, y, -9.443, 0.064, 0.225, 7.60, chalk)
# Upper dormer and projecting gable.
box(-0.124, 7.747, -0.902, 2.891, 2.82, 1.974, chalk)
for x in [-1.537, 1.288]:
    box(x, 8.084, 0.055, 0.17, 2.272, 0.204, chalk)
    box(x, 7.425, 0.058, 0.285, 0.239, 0.282, chalk)
box(-0.124, 9.183, -0.895, 3.08, 0.108, 2.207, shadow)
save("Seinhuis_Lime")

# Deep arch with a square head on the inside. Sweep the reveal with the
# spandrel so the stucco continues over the glazed vestibule.
radius = 0.838
for i in range(24):
    a, b = pi * i / 24, pi * (i + 1) / 24
    x, y = radius * cos(a), 2.27 + radius * sin(a)
    u, h = radius * cos(b), 2.27 + radius * sin(b)
    add(
        [(x, y, 0.04), (u, h, 0.04), (u, 3.235, 0.04), (x, 3.235, 0.04), (u, h, -0.384), (x, y, -0.384)],
        [(0, 3, 2, 1), (0, 1, 4, 5)],
        chalk,
    )
for s in [-1, 1]:
    box(s * (radius + 1.635) / 2, 1.49, -0.172, 1.635 - radius, 3.49, 0.424, chalk)
    box(s * 1.436, 3.833, 0.029, 0.371, 6.042, 0.212, chalk)
    for y, width in [(4.055, 0.44), (4.18, 0.513), (4.282, 0.404)]:
        box(s * 1.436, y, 0.081, width, 0.122, 0.318, chalk)
    box(1.436 * s, 6.823, 0.035, 0.42, 0.071, 0.256, shadow)
box(0, 4.76, -0.168, 3.261, 3.05, 0.414, chalk)
box(0, 6.281, 0.042, 2.66, 0.08, 0.173, shadow)
for y in [6.417, 6.718]:
    rod((-1.34, y, 0.105), (1.34, y, 0.105), 0.016, lead)
for j in range(12):
    x = 0.219 * (j - 5.5)
    rod((x, 6.337, 0.105), (x, 6.724, 0.105), 0.01, lead)
box(0, 1.784, -0.406, 1.735, 2.774, 0.032, iron)
box(0, 0.478, -0.152, 1.756, 0.043, 0.481, bluestone)
move(0, *entrance)
save("Seinhuis_Arch")


# The hipped roofs overlap at the bend. The low parapet hides the
# triangular valley from the forecourt.
def hip(x0, x1, d0, d1, ridge, y, h, c):
    x = (x0 + x1) / 2
    add(
        [(x0, y, d1), (x1, y, d1), (x1, y, d0), (x0, y, d0), (x, h, d1 - ridge), (x, h, d0 + ridge)],
        [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)],
        c,
    )
    rod((x, h, d1 - ridge), (x, h, d0 + ridge), 0.053, c)
    for u in [x0, x1]:
        rod((u, y, d0), (x, h, d0 + ridge), 0.043, c)
        rod((u, y, d1), (x, h, d1 - ridge), 0.043, c)


hip(-6.476, 0.72, -16.03, -5.222, 3.13, 6.313, 8.674, tile)
hip(-2.66, 2.371, -10.82, 0.448, 2.382, 6.317, 9.132, "bf7456")
save("Seinhuis_Tile")

roof_plate(outline, 6.202, "736862")
for x, d, w, depth, y in [(-0.1445, -5.186, 5.057, 11.31, 6.22), (-2.878, -10.626, 7.214, 10.82, 6.21)]:
    box(x, y, d, w, 0.23, depth, "aaa9a1")
    box(x, y + 0.039, d, w + 0.033, 0.194, depth + 0.029, lead)
# Low gable over the entrance joins the two higher roof pitches.
add(
    [(-5.335, 6.16, -5.16), (-2.42, 6.16, -2.245), (-0.14, 8.432, -5.958), (-3.65, 7.15, -7.11)],
    [(0, 1, 2), (2, 3, 0)],
    "746c65",
)
for i in range(6):
    box(-2.227 + i * 0.797, 6.093, 0.261, 0.049, 0.015, 0.066, iron)
for i in range(9):
    box(-6.348, 6.082, -5.656 - i * 1.13, 0.061, 0.015, 0.051, iron)
for x in [-2.149, 1.953]:
    rod((x, -0.179, 0.162), (x, 6.132, 0.162), 0.056, lead)
    for y in [0.223, 1.072, 2.939, 4.552, 5.991]:
        rod((x, y, 0.162), (x, y + 0.054, 0.162), 0.065, iron)
box(-0.249, 0.243, 0.081, 1.006, 0.399, 0.034, iron)
for i in range(9):
    box(-0.701 + 0.113 * i, 0.234, 0.106, 0.017, 0.399, 0.025, "645c50")
save("Seinhuis_Zinc")

# Distinct casements for the two wings. The bay has splayed sides
# and a shallow zinc cap over all three windows.
windows = []


def casements(origin, x, low, high, width, n, split, color, depth=0.122):
    start = len(vertices)
    w = width / n
    h = high - low
    y = (low + high) / 2
    box(x, low - 0.04, depth, width + 0.101, 0.127, 0.237, shadow)
    box(x, y, depth - 0.048, width + 0.04, h + 0.035, 0.079, "645e5a")
    for j in range(n):
        u = x + (j - (n - 1) / 2) * w
        windows.append((origin, u, y, depth + 0.003, w - 0.042, h - 0.045))
        for s in [-1, 1]:
            box(u + s * (w / 2 - 0.022), y, depth + 0.04, 0.048, h, 0.144, color)
            box(u, y + s * (h / 2 - 0.038), depth + 0.041, w - 0.032, 0.086, 0.146, color)
        if split:
            box(u, split, depth + 0.046, w - 0.061, 0.084, 0.147, color)
    move(start, *origin)


front = (0, 0, 0, 0)
casements(front, 0.015, 1.128, 3.239, 2.284, 3, 2.615, sage)
casements(front, -0.126, 4.282, 5.896, 2.094, 3, None, "dbd7cc")
casements(front, -0.126, 7.208, 8.805, 1.976, 3, None, "dcd9d1")
casements(entrance, 0, 4.313, 6.014, 2.009, 3, 5.368, "d7d2ca", 0.084)
casements(bay, 0.08, 4.215, 5.796, 2.573, 4, None, "dedad4", 0.042)
casements(bay, 3.258, 4.281, 5.497, 1.458, 2, None, cream, 0.041)
casements(bay, 3.632, 1.415, 3.162, 1.619, 2, 2.481, chalk, 0.04)
casements(bay, 0, 0.957, 3.217, 2.494, 2, 2.604, lead, 1.011)
for s in [-1, 1]:
    casements(
        (-6.582, 0, -10.642 + s * 1.842, -pi / 2 + s * 0.676), 0, 0.951, 3.217, 1.568, 1, 2.604, lead, 0.016
    )
start = len(vertices)
# Canted plinth and fascias return to the wall under the slant panes.
for low, high, depth, width, back, c in [
    (-0.472, 0.872, 1.016, 1.256, 2.452, plinth),
    (0.841, 0.977, 1.142, 1.305, 2.495, chalk),
    (3.17, 3.456, 1.152, 1.372, 2.547, lead),
]:
    points = [(-width, depth), (width, depth), (back, -0.042), (-back, -0.042)]
    add(
        [(x, y, z) for y in (low, high) for x, z in points],
        [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (3, 2, 1, 0), (4, 5, 6, 7)],
        c,
    )
box(3.642, 3.29, 0.459, 2.297, 0.223, 1.224, chalk)
for s in [-1, 1]:
    box(3.632 + s * 0.99, 2.991, 0.496, 0.146, 0.436, 0.923, chalk)
    rod((3.632 + s * 0.986, 2.508, 0), (3.632 + s * 0.986, 3.193, 0.927), 0.092, chalk, 5)
    box(s * 1.251, 2.093, 1.001, 0.113, 2.247, 0.157, shadow)
add(
    [
        (-1.368, 3.435, 1.117),
        (1.368, 3.435, 1.117),
        (2.492, 3.435, -0.03),
        (-2.492, 3.435, -0.03),
        (-1.386, 3.941, 0.053),
        (1.386, 3.941, 0.053),
    ],
    [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)],
    "5c6065",
)
# Cast lantern on the short pier between the window and the oriel.
box(2.521, 1.632, 0.117, 0.132, 0.384, 0.157, iron)
rod((2.526, 1.705, 0.101), (2.526, 1.705, 0.392), 0.026, iron)
turned(2.526, 1.651, 0.348, [(0, 0.045), (0.073, 0.086), (0.136, 0.071), (0.174, 0.134)], iron, 6)
turned(2.526, 1.826, 0.348, [(0, 0.106), (0.267, 0.139)], "cdc0a4", 6)
turned(2.526, 2.092, 0.348, [(0, 0.153), (0.052, 0.154), (0.147, 0.033), (0.204, 0.018)], iron, 6)
for i in range(6):
    a = pi * i / 3
    rod(
        (2.526 + 0.106 * cos(a), 1.826, 0.348 + 0.106 * sin(a)),
        (2.526 + 0.143 * cos(a), 2.092, 0.348 + 0.143 * sin(a)),
        0.009,
        iron,
        5,
    )
# A pair of warm folded shades seen at the sill.
for x in [-0.655, 0.655]:
    turned(x, 1.061, 1.077, [(0, 0.098), (0.031, 0.102), (0.041, 0.024), (0.315, 0.017)], brass, 10)
    turned(x, 1.348, 1.077, [(0, 0.136), (0.133, 0.088)], "ead4aa", 12)
move(start, *bay)

start = len(vertices)
box(0, 1.844, 0.061, 1.065, 2.82, 0.122, sage)
box(0, 1.473, 0.123, 0.85, 1.892, 0.03, "6e786f")
for i in range(7):
    box(-0.273, 0.731 + i * 0.246, 0.14, 0.123, 0.149, 0.032, iron)
for x in [-0.488, 0.488]:
    box(x, 1.844, 0.143, 0.092, 2.79, 0.111, lead)
box(0, 2.573, 0.133, 0.955, 0.117, 0.088, lead)
box(0, 3.193, 0.126, 0.989, 0.09, 0.078, lead)
box(-0.371, 1.388, 0.196, 0.137, 0.037, 0.119, brass)
move(start, *service)

# Vestibule framing, sidelight and door closer.
start = len(vertices)
for x in [-0.809, -0.49, 0.49, 0.809]:
    box(x, 1.415, -0.319, 0.043, 1.891, 0.086, iron)
for y in [0.561, 2.299]:
    box(0, y, -0.319, 1.677, 0.096, 0.083, iron)
box(-0.404, 1.378, -0.241, 0.022, 0.319, 0.026, brass)
for y in [1.25, 1.506]:
    box(-0.404, y, -0.274, 0.027, 0.02, 0.081, brass)
move(start, *entrance)
save("Seinhuis_Frames")

for origin, x, y, z, w, h in windows:
    start = len(vertices)
    box(x, y, z, w, h, 0.018, pane)
    move(start, *origin)
start = len(vertices)
box(0, 2.878, 0.139, 0.938, 0.547, 0.038, "717977")
move(start, *service)
start = len(vertices)
box(0, 1.797, -0.361, 1.703, 2.691, 0.021, "343438")
move(start, *entrance)
save("Seinhuis_Glass")

# Fine folds of net curtain under the transom of the street window.
for i in range(3):
    mid = 0.015 + (i - 1) * 0.7613
    for j in range(14):
        left = mid - 0.336 + 0.048 * j
        z = 0.145 + 0.011 * (j % 2)
        d = 0.156 - 0.011 * (j % 2)
        add(
            [(left, 1.211, z), (left + 0.048, 1.211, d), (left + 0.048, 2.576, d), (left, 2.576, z)],
            [(0, 1, 2, 3)],
            ["dacea3", "a39c83"][j % 2],
        )
save("Seinhuis_Screen")

# Round brewery plaques on either side of the arch, the black
# hanging sign with piping and small stencil on the fascia.
for origin in [(-5.641, 4.888, -5.607, 0), (-2.285, 4.866, -1.614, -pi / 2)]:
    start = len(vertices)
    x, y, z = 0, 0, 0
    rod((x, y, z - 0.14), (x, y, z + 0.03), 0.321, "953f3c", 32)
    rod((x, y, z + 0.03), (x, y, z + 0.054), 0.298, cream, 32)
    for i in range(14):
        a = i * pi / 7
        box(x + 0.25 * cos(a), y + 0.25 * sin(a), z + 0.061, 0.051, 0.026, 0.008, "893932", a)
    sign("STELLA", x, y + 0.025, z + 0.064, 0.429, 0.106, "923e3b")
    sign("ARTOIS", x, y - 0.077, z + 0.064, 0.298, 0.061, "923e3b")
    move(start, *origin)
for y in [4.1, 6.057]:
    box(-1.708, y, 0.594, 0.056, 0.055, 1.072, iron)
    box(-1.708, y, 0.104, 0.116, 0.153, 0.092, iron)
box(-1.708, 5.078, 0.696, 0.107, 1.916, 0.748, "212226")
for s in [-1, 1]:
    start = len(vertices)
    for x in [-0.322, 0.322]:
        box(x, 0, 0.058, 0.013, 1.807, 0.009, shadow)
    for y in [-0.883, 0.883]:
        box(0, y, 0.058, 0.645, 0.018, 0.009, shadow)
    mark = len(vertices)
    sign("HET SEINHUIS", 0, 0, 0.076, 1.311, 0.204, chalk)
    sign("BRASSERIE", 0, 0.173, 0.076, 0.984, 0.067, cream)
    for i in range(mark, len(vertices)):
        x, d, y = vertices[i]
        vertices[i] = (y - 0.051, d, 0.132 - x)
    rod((0, -0.725, 0.055), (0, -0.725, 0.071), 0.108, cream, 16)
    box(0, -0.725, 0.078, 0.099, 0.099, 0.018, "94403d", pi / 4)
    move(start, -1.708, 5.078, 0.696, s * pi / 2)
start = len(vertices)
box(0, 3.73, 0.064, 2.178, 0.731, 0.066, "d6d3ce")
box(0, 3.73, 0.094, 2.131, 0.684, 0.043, chalk)
sign("B R A S S E R I E", 0, 3.941, 0.122, 1.384, 0.093, lead)
sign("HET SEINHUIS", 0, 3.637, 0.122, 1.798, 0.335, "28272c")
move(start, *entrance)
save("Seinhuis_Sign")

# Wall lights, letterbox, planted end posts and the leaning chalkboard.
for s in [-1, 1]:
    box(s * 1.069, 2.067, 0.096, 0.399, 0.353, 0.152, iron)
    box(s * 1.069, 2.067, 0.174, 0.329, 0.296, 0.043, bronze)
    rod((s * 1.069, 2.067, 0.191), (s * 1.069, 2.067, 0.219), 0.097, brass, 12)
    x = 1.076 * s
    turned(x, 0.837, 0.569, [(0, 0.097), (0.237, 0.142), (0.241, 0.155), (0.272, 0.155)], "9e4b38")
    for j in range(9):
        a = j * 2 * pi / 9
        rod(
            (x, 1.1, 0.569),
            (x + 0.189 * cos(a), 1.252 + 0.069 * (j % 3), 0.569 + 0.17 * sin(a)),
            0.044,
            ["405330", "526235", "35452f"][j % 3],
            5,
        )
box(1.146, 1.367, 0.117, 0.459, 0.311, 0.197, "deddd8")
box(1.146, 1.391, 0.225, 0.327, 0.027, 0.02, iron)
for y in [1.029, 1.325]:
    rod((-0.861, y, -0.021), (-0.861, y - 0.383, 1.017), 0.029, cream)
for d, y in [(0.92, 1.012), (0.186, 1.254)]:
    rod((-0.861, 0.054, d), (-0.861, y, d), 0.024, cream)
box(-0.317, 0.91, 0.162, 0.574, 0.824, 0.091, bronze)
box(-0.317, 0.91, 0.218, 0.526, 0.769, 0.028, "242727")
box(-0.317, 0.912, 0.24, 0.319, 0.319, 0.013, cream, pi / 4)
box(-0.317, 0.912, 0.25, 0.268, 0.268, 0.017, "242727", pi / 4)
sign("MENU", -0.317, 0.912, 0.267, 0.247, 0.057, cream)
for x, y, c in [(-0.661, 1.816, cream), (0.657, 1.985, cream), (0.657, 1.656, "89ac9b")]:
    box(x, y, -0.267, 0.22, 0.276, 0.013, c)
    for i in range(4):
        box(x, y + 0.088 - 0.022 * i, -0.253, 0.138, 0.007, 0.012, lead)
move(0, *entrance)
box(-9.821, 0.089, -1.032, 2.456, 0.061, 0.581, "624637")
for j in range(23):
    x = -10.89 + j * 0.098
    z = -1.032 + 0.136 * cos(j * 2.35)
    oval(
        x,
        0.135 + 0.041 * sin(j * 1.219),
        z,
        0.109,
        0.137 + 0.029 * (j % 4),
        0.117,
        ["67663c", "807344", "635234"][j % 3],
        6,
    )
save("Seinhuis_Planting")
for s in [-1, 1]:
    oval(s * 1.069, 2.067, 0.221, 0.067, 0.067, 0.049, glow)
move(0, *entrance)
save("Seinhuis_Led")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Seinhuis.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
