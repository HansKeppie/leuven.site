"""Fietsen Colpaert, Herent. July 2022 front and return.

blender -b --factory-startup --python cities/leuven/bake/colpaert.py
"""

import sys
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, vertices
from display_bicycle import bicycle, ring

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(62)
brick, flint, sand = "8a5947", "764935", "b4977c"
blue, ink, ebony, slate = "354b68", "15171d", "302528", "42434a"
white, ivory, zinc, stone = "fffef8", "eee6cd", "bbbbb9", "857e79"
walnut, oak, mahogany = "664531", "ac7952", "573d37"
left, corner, bevel, house = -6.60, 4.44, 6.11, 7.30
angle = atan2(0.86, 1.67)
side = atan2(6.15, 1.19)
gate = (-4.817, 1.523)
windows = ((-1.161, 2.185), (2.382, 2.942))
sill, lintel = 0.726, 2.693
eaves = 6.869


# Build each wall in its own local frame and join them at the mitres.
def around(start):
    move(start, 5.275, 0, -0.43, angle)


def along(start):
    move(start, 6.11, 0, -0.86, side)


def span(x0, x1, y0, y1, col, d=-0.061, t=0.222):
    box((x0 + x1) / 2, (y0 + y1) / 2, d, x1 - x0, y1 - y0, t, col)


def frame(x, y, d, w, h, col, t=0.055, depth=0.07):
    for k in (-1, 1):
        box(x + k * (w - t) / 2, y, d, t, h, depth, col)
        box(x, y + k * (h - t) / 2, d, w - 2 * t, t, depth, col)


def slab(pts, y, h, col):
    n = len(pts)
    polys = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    polys.extend((i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n))
    add([(x, v, d) for v in (y, y + h) for x, d in pts], polys, col)


def course(a, b, y, h, d, col):
    start = len(vertices)
    box(0, y, 0, hypot(a[0] - b[0], a[1] - b[1]) + 0.026, h, d, col)
    move(start, (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, atan2(a[1] - b[1], b[0] - a[0]))


def soldier(x, y, w):
    n = round(w / 0.068)
    for i in range(n):
        box(
            x + (i - (n - 1) / 2) * w / n,
            y,
            0.054,
            w / n - 0.006,
            0.189,
            0.044,
            rng.choice(["a28370", "c2a896", "947763"]),
        )


def arch(x, y, r, rise, width, tone, depth):
    # The garage arch has a broad segmental head with a deeper centre stone.
    points = [(x + r * cos(a * pi / 36), y + rise * sin(a * pi / 36)) for a in range(37)]
    for a, b in pairwise(points):
        add(
            [
                (u, v, z)
                for z in (0.05, -depth)
                for u, v in (a, b, (b[0], y + rise + 0.26), (a[0], y + rise + 0.26))
            ],
            [(0, 1, 2, 3), (0, 4, 5, 1), (4, 7, 6, 5)],
            tone,
        )
        u, v = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        t = atan2(a[1] - b[1], a[0] - b[0])
        box(
            u - width * 0.5 * sin(t),
            v + width * 0.5 * cos(t),
            0.056,
            hypot(a[0] - b[0], a[1] - b[1]) - 0.006,
            width,
            0.057,
            rng.choice([tone, "724838", "925d4c", "845548"]),
            t,
        )


# Repointed buff shop brickwork is bounded by the older garage and side entrance.
for x0, x1 in ((left, -6.34), (-3.294, -2.866)):
    span(x0, x1, -0.28, 3.98, brick)
arch(gate[0], 3.006, gate[1], 0.615, 0.263, brick, 0.281)
span(-6.34, -3.294, 3.881, 3.98, brick)
span(-2.866, corner, -0.271, sill, sand)
span(-2.866, corner, lintel, 3.57, sand)
span(-2.866, corner, 3.57, 3.98, brick)
for a, b in ((-2.866, -2.2535), (-0.0685, 0.911), (3.853, 4.44)):
    span(a, b, sill, lintel, sand)
span(left, corner, 3.98, eaves, brick, -0.247, 0.362)
# Chamfer with narrow fixed pane beside the shop door.
start = len(vertices)
span(-0.96, -0.731, -0.23, lintel, sand)
span(0.731, 0.97, -0.23, lintel, sand)
span(-0.96, 0.97, lintel, 3.57, sand)
span(-0.96, 0.97, 3.57, eaves, brick, -0.198, 0.288)
around(start)
# The Van Bladelstraat display gives way to the recessed second door.
start = len(vertices)
for a, b in ((-0.055, 0.274), (3.144, 3.656)):
    span(a, b, -0.29, lintel, sand)
span(0.274, 3.144, -0.29, sill, sand)
span(-0.055, 3.656, lintel, 3.57, sand)
span(-0.055, 3.656, 3.57, 3.98, brick)
span(3.656, 8.314, -0.297, 3.98, brick, -0.218, 0.453)
span(-0.055, 8.314, 3.98, eaves, brick, -0.248, 0.367)
# The low capped garden wall begins after the last window on the lane.
# Overlap the generated door at the join and end on solid masonry.
span(7.334, 9.932, -0.291, 3.073, flint, 0.058, 0.164)
span(8.012, 8.314, 3.068, eaves, brick, 0.013, 0.202)
along(start)
# Fill the join behind both upper returns and meet the surviving roof of the tile.
footprint = [(left, -0.182), (corner, -0.182), (5.926, -0.962), (7.412, -8.737), (-6.125, -8.737)]
slab(footprint, 3.156, 3.696, brick)
slab(
    [(-6.57, -0.341), (-2.857, -0.341), (-2.857, -5.623), (6.912, -5.623), (7.439, -8.704), (-6.134, -8.704)],
    -0.223,
    3.472,
    brick,
)
save("Colpaert_Brick")

# Box gutter follows the cut corner. A low hipped slate roof meets
# the existing pitched roof behind the first two bays of the lane.
perimeter = [(-6.591, 0.168), (4.492, 0.168), (6.261, -0.746), (7.785, -8.831), (-6.135, -8.831)]
slab(perimeter, eaves - 0.104, 0.162, slate)
for a, b in pairwise(perimeter):
    course(a, b, eaves + 0.048, 0.137, 0.199, "4a4948")
    course(a, b, eaves + 0.128, 0.063, 0.224, "706d69")
roof = [(x, eaves + 0.108, d) for x, d in perimeter] + [(-6.382, 8.381, -5.719), (2.304, 8.381, -5.719)]
add(roof, [(0, 1, 6, 5), (1, 2, 6), (2, 3, 6), (3, 4, 5, 6), (0, 5, 4)], "45484d")
# Close the ridge at the transition to the longer rear roof.
add(
    [(-6.135, 6.927, -8.832), (7.784, 6.927, -8.832), (0.332, 8.018, -8.832), (2.304, 8.381, -5.719)],
    [(0, 1, 2), (0, 2, 3), (2, 1, 3)],
    "45484d",
)
save("Colpaert_Roof")
for x, w in windows:
    soldier(x, 2.829, w + 0.094)
start = len(vertices)
soldier(0, 2.829, 1.526)
around(start)
start = len(vertices)
soldier(1.709, 2.829, 2.98)
along(start)
# Wire and strip of uplights run across the lighter brickwork.
for line in [
    [(-2.86, 0.079), (4.452, 0.079), (6.176, -0.804), (6.873, -4.455)],
    [(-6.492, 0.083), (-2.872, 0.083)],
]:
    for a, b in pairwise(line):
        if a[0] >= -2.86:
            course(a, b, 3.576, 0.063, 0.107, zinc)
        course(a, b, 3.982, 0.023, 0.041, ink)
for x in (0.994, 2.282, 3.591):
    rod((x, 3.53, 0.129), (x, 3.699, 0.358), 0.029, slate)
    box(x, 3.727, 0.359, 0.127, 0.089, 0.079, ink)
    box(x, 3.721, 0.314, 0.11, 0.061, 0.018, zinc)
rod((-6.473, -0.078, 0.104), (-6.473, 6.795, 0.104), 0.046, slate)
for h in (0.331, 2.884, 5.034):
    box(-6.473, h, 0.118, 0.123, 0.044, 0.127, zinc)
save("Colpaert_Masonry")


# Brown garage leaves and the older headstone beneath the arch.
box(-4.817, 1.936, -0.217, 3.073, 3.791, 0.059, mahogany)
for i in range(18):
    y = 0.161 + i * 0.157
    box(-4.817, y, -0.151, 3.036, 0.153, 0.079, "76544f")
for i in range(4):
    box(-4.817, 3.023 + i * 0.138, -0.165, 3.036, 0.134, 0.069, "684b47")
box(-3.646, 1.208, -0.11, 0.289, 0.083, 0.05, walnut)
box(-3.646, 1.207, -0.071, 0.149, 0.034, 0.026, zinc)
box(-4.817, 3.744, 0.118, 0.291, 0.337, 0.157, stone)
box(-4.817, 3.379, -0.063, 0.337, 0.362, 0.069, ebony)
for i in range(6):
    box(-4.817, 3.244 + i * 0.051, -0.026, 0.317, 0.011, 0.035, ink)
for x in (-6.226, -3.406):
    oval(x, 0.069, 0.113, 0.132, 0.146, 0.114, "b6afa4")
save("Colpaert_Garage")


# Brown casements upstairs, with one sealed opening facing the square
# and two more looking down Van Bladelstraat.
def window(x, blind=False):
    for k in (-1, 1):
        box(x + k * 0.513, 4.943, -0.013, 0.051, 1.609, 0.136, brick)
    box(x, 4.138, 0.061, 1.302, 0.083, 0.238, stone)
    box(x, 4.079, 0.054, 1.197, 0.043, 0.194, slate)
    for i in range(-8, 9):
        j = i / 8
        box(
            x + 0.521 * j,
            5.799 - 0.047 * j * j,
            0.049,
            0.059,
            0.139,
            0.118,
            rng.choice([brick, "80513f", "78412e"]),
            -0.178 * j,
        )
    if blind:
        return
    frame(x, 4.955, 0.031, 0.995, 1.569, "593f36", 0.058, 0.114)
    box(x, 4.734, 0.049, 0.071, 1.036, 0.096, walnut)
    box(x, 5.264, 0.063, 0.906, 0.074, 0.104, "695046")
    for s in (-1, 1):
        frame(x + s * 0.233, 4.742, 0.055, 0.418, 0.966, ebony, 0.017, 0.05)


upper = (-4.817, -1.546, 0.622, 2.704)
for x in upper:
    window(x, x == 0.622)
start = len(vertices)
window(0)
box(0, 6.435, 0.035, 1.915, 0.146, 0.132, brick)
for i in range(-6, 7):
    box(i * 0.141, 6.329, 0.031, 0.079, 0.089, 0.129, flint)
around(start)
start = len(vertices)
for x in (1.012, 3.589, 5.526):
    window(x, x != 3.589)
# Glazing in the room beside the second entrance.
frame(5.713, 1.955, 0.061, 1.11, 1.653, walnut, 0.054, 0.107)
box(5.713, 2.326, 0.083, 1.024, 0.048, 0.069, walnut)
for y in (1.096, 2.835):
    box(5.713, y, 0.034, 1.273, 0.124, 0.198, stone)
box(4.151, 1.319, 0.043, 1.061, 2.497, 0.107, ink)
box(4.151, 1.272, 0.093, 0.911, 2.271, 0.029, "432e2b")
for i in range(6):
    box(4.151, 2.426 + i * 0.061, 0.121, 1.068, 0.056, 0.067, "9f8678")
box(4.151, 2.822, 0.122, 1.217, 0.107, 0.166, stone)
box(4.151, 0.081, 0.11, 1.026, 0.16, 0.282, stone)
box(4.497, 1.157, 0.126, 0.055, 0.157, 0.028, "ac8653")
box(8.641, 3.118, 0.085, 2.638, 0.117, 0.209, stone)
box(8.64, 0.211, 0.109, 2.617, 0.556, 0.157, "837668")
rod((7.601, 3.132, 0.125), (7.601, 6.792, 0.125), 0.042, zinc)
for x, w in ((3.392, 0.527), (5.986, 2.551)):
    box(x, 0.218, 0.048, w, 0.565, 0.163, "93877c")
along(start)
save("Colpaert_Frames")

for x in (upper[0], upper[1], upper[3]):
    box(x, 4.948, 0.012, 0.921, 1.464, 0.038, "63585a")
start = len(vertices)
box(0, 4.948, 0.012, 0.921, 1.464, 0.038, "576671")
around(start)
start = len(vertices)
box(3.589, 4.948, 0.012, 0.921, 1.464, 0.038, "61515a")
box(5.713, 1.956, 0.065, 1.056, 1.589, 0.044, "57504e")
along(start)
save("Colpaert_Glass")


# A silver sill continues through the buff piers. Each glazed
# opening has its own recessed shutter box and a low white rail.
def shop_light(x, w, shutter):
    box(x, 0.715, 0.004, w + 0.106, 0.077, 0.298, zinc)
    frame(x, 1.72, -0.132, w + 0.006, 2.017, walnut, 0.056, 0.108)
    box(x, 2.567, -0.119, w, 0.25, 0.109, walnut)
    for i in range(shutter):
        box(x, 2.68 - i * 0.031, -0.018, w, 0.029, 0.056, "b3aaa0")
    start = -0.464 if x == windows[0][0] else -w / 2 + 0.037
    stop = w / 2 - 0.037
    box(x + (start + stop) / 2, 0.923, -0.073, stop - start, 0.017, 0.02, white)


box(0.798, 0.624, 0.012, 7.303, 0.128, 0.139, stone)
box(0.798, 0.047, 0.034, 7.303, 0.112, 0.127, "776f65")
for (x, w), n in zip(windows, (6, 3)):
    shop_light(x, w, n)
start = len(vertices)
box(1.803, 0.624, 0.012, 3.69, 0.128, 0.139, stone)
box(1.807, 0.027, 0.049, 3.731, 0.132, 0.154, stone)
shop_light(1.709, 2.87, 8)
along(start)
# The same small silver mailbox appears just left of the chamfer in both approaches.
box(4.164, 1.449, 0.134, 0.351, 0.405, 0.162, zinc)
box(4.164, 1.664, 0.139, 0.384, 0.047, 0.196, "dbd9d4")
box(4.164, 1.576, 0.218, 0.193, 0.018, 0.018, slate)
box(4.164, 1.33, 0.218, 0.136, 0.096, 0.014, "d6b673")
rod((6.201, -0.129, -0.809), (6.201, 3.614, -0.809), 0.034, ebony, 6)
save("Colpaert_Sills")

# Oak door, narrow fixed light and the stone step across the full bevel.
start = len(vertices)
box(0, 0.019, 0.053, 1.784, 0.188, 0.432, "746f70")
box(0, 0.127, 0.067, 1.812, 0.054, 0.439, "999693")
frame(0, 1.451, -0.129, 1.482, 2.527, mahogany, 0.071, 0.142)
frame(0.175, 1.276, -0.094, 1.016, 2.191, oak, 0.092, 0.139)
frame(0.175, 1.777, -0.096, 0.85, 0.987, walnut, 0.033, 0.148)
frame(0.175, 0.744, -0.096, 0.85, 0.91, walnut, 0.033, 0.148)
box(0.175, 1.221, -0.026, 0.954, 0.147, 0.129, "bb8f69")
box(0.175, 2.518, -0.087, 0.092, 0.247, 0.111, walnut)
box(-0.347, 1.443, -0.111, 0.079, 2.364, 0.164, walnut)
box(0.175, 2.387, -0.106, 1.04, 0.061, 0.118, mahogany)
box(0.175, 0.223, -0.094, 1.023, 0.133, 0.123, "8f6041")
box(-0.275, 1.097, 0.013, 0.046, 0.169, 0.049, slate)
rod((-0.303, 1.135, 0.059), (-0.193, 1.135, 0.059), 0.015, zinc)
for i in range(6):
    for a, b in ((-0.077, 0.084), (0.169, 0.146), (0.343, 0.118)):
        box(a, 0.524 + i * 0.082, -0.016, b, 0.016, 0.009, white)
box(0.33, 1.855, -0.019, 0.279, 0.174, 0.011, ivory)
for i in range(3):
    box(0.33, 1.820 + i * 0.03, -0.011, 0.172 + i * 0.02, 0.008, 0.005, slate)
around(start)
save("Colpaert_Door")

for x, w in windows:
    box(x, 1.702, -0.106, w - 0.068, 1.856, 0.015, "73929c")
start = len(vertices)
box(0, 1.426, -0.144, 1.376, 2.368, 0.017, "6e8793")
around(start)
start = len(vertices)
box(1.709, 1.702, -0.106, 2.815, 1.856, 0.016, "73929c")
along(start)
save("Colpaert_Screen")


# Channel letters on the shop light. Oversize square F and C brackets
# leave a small opening for the rest of the two words.
def logo(x, y, d, k, col):
    for dx, dy, w, h in [
        (-0.185, 0, 0.048, 0.464),
        (-0.066, 0.21, 0.23, 0.044),
        (-0.048, 0.025, 0.28, 0.044),
        (0.038, -0.126, 0.046, 0.179),
        (0.117, -0.048, 0.188, 0.041),
        (0.117, -0.197, 0.188, 0.041),
    ]:
        box(x + k * dx, y + k * dy, d, w * k, h * k, 0.009, col)
    sign("IETSEN", x + 0.137 * k, y + 0.025 * k, d + 0.003, 0.136 * k, 0.032 * k, col)
    sign("OLPAERT", x + 0.133 * k, y - 0.133 * k, d + 0.003, 0.137 * k, 0.032 * k, col)


box(4.119, 4.525, 0.516, 0.137, 1.679, 0.912, blue)
for side_direction in (-1, 1):
    s = len(vertices)
    box(0, 0.0, 0, 0.842, 1.619, 0.019, "e4e6ed")
    logo(0, -0.331, 0.019, 1.314, ink)
    move(s, 4.119 + side_direction * 0.072, 4.525, 0.516, side_direction * pi / 2)
logo(-1.892, 1.037, -0.051, 1.043, white)
sign("62", 4.164, 1.33, 0.231, 0.081, 0.063, ink)
s = len(vertices)
sign("In De Klok", 0.177, 1.218, 0.044, 0.762, 0.093, "372018")
around(s)
save("Colpaert_Letters")


# The original square has short timber bollards beside a red paved apron.
# Some of the interlocked bricks are darker along the two gutter lines.
def floor(x, d):
    return 0.046 - 0.0108 * x - 0.0081 * (d - 1)


def stone_face(pts, h, col):
    add([(u, floor(u, d) + h, d) for u, d in pts], [(0, 1, 2, 3)], col)


stone_face([(-6.62, 0.0), (-6.62, 2.699), (5.898, 2.699), (5.898, 0)], -0.004, "795d58")
for i in range(10):
    for j in range(46):
        l = -6.619 + 0.272 * j
        d = 0.27 * i
        for a, b in ((0.002, 0.134), (0.138, 0.269)):
            pattern = [(l + a, d + 0.003), (l + a, d + 0.269), (l + b, d + 0.269), (l + b, d + 0.003)]
            if (i + j) % 2:
                pattern = [(l + q - d, d + x - l) for x, q in pattern]
            stone_face(pattern, 0, rng.choice(["b18b7e", "bb9386", "a98277", "b29382", "ad877e"]))
for i in range(16):
    x = -6.199 + 0.776 * i
    box(x, floor(x, 2.733) - 0.022, 2.733, 0.773, 0.063, 0.078, "998980", -0.011)
save("Colpaert_Paving")
for u in (-2.096, 1.428, 5.394):
    h = floor(u, 2.492)
    box(u, h + 0.307, 2.492, 0.145, 0.622, 0.145, "644c42")
    box(u, h + 0.63, 2.492, 0.125, 0.032, 0.125, "836356")
    for y in (0.469, 0.532):
        box(u, h + y, 2.492, 0.148, 0.018, 0.148, "934038")
    box(u, h + 0.015, 2.492, 0.206, 0.041, 0.206, stone)
save("Colpaert_Posts")

# Showroom plinth follows the side window. Separate merchandising walls
# leave a clear view through the corner past the wooden door.
slab(
    [(-2.844, -0.231), (4.342, -0.231), (5.837, -0.934), (6.672, -4.925), (-2.844, -4.925)],
    0.032,
    0.121,
    "907969",
)
slab([(-2.84, -0.204), (4.17, -0.204), (3.903, -1.934), (-2.84, -1.934)], 0.159, 0.563, "66544a")
slab([(5.845, -1.087), (6.49, -4.482), (4.981, -4.482), (4.469, -2.682)], 0.161, 0.561, "57483d")
box(0.958, 1.667, -4.884, 7.63, 3.126, 0.197, "c6b294")
box(5.143, 1.642, -4.707, 2.909, 3.125, 0.173, "dbc9b4")
for i in range(6):
    x = -2.328 + i * 1.169
    box(x, 1.735, -4.69, 0.998, 1.929, 0.105, "695c58")
    for y in (1.365, 1.893, 2.408):
        box(x, y, -4.407, 0.998, 0.037, 0.571, ebony)
        for k in (-1, 0, 1):
            h = rng.uniform(0.199, 0.427)
            box(
                x + k * 0.307,
                y + h / 2,
                -4.341,
                0.239,
                h,
                0.29,
                rng.choice(["233740", "9d5a26", "302827", "165664", "c7a677"]),
            )
            box(x + k * 0.307, y + 0.078, -4.191, 0.12, 0.039, 0.012, ivory)
    box(x, 2.919, -1.351, 0.912, 0.056, 0.146, slate)
# Service counter, upright stock pumps and spare rims in the smaller left display.
box(1.69, 0.589, -3.231, 2.336, 0.903, 0.872, walnut)
box(1.69, 1.062, -3.231, 2.413, 0.096, 0.906, ivory)
for i in range(5):
    u = -1.988 + i * 0.377
    ring(u, 1.112, -1.186, 0.321, 0.021, ink)
    box(u, 0.764, -1.186, 0.14, 0.106, 0.12, slate)
    box(u, 0.762, -0.549, 0.177, 0.051, 0.172, zinc)
    rod((u, 0.77, -0.549), (u, 1.259, -0.549), 0.029, (zinc, slate)[i % 2])
    box(u, 1.27, -0.55, 0.18, 0.042, 0.032, ebony)
    rod((u + 0.014, 0.831, -0.531), (u + 0.092, 1.212, -0.531), 0.011, ebony)

# High-visibility vest on the stand beside the fixed light.
s = len(vertices)
rod((-0.542, 0.154, -0.364), (-0.542, 1.714, -0.364), 0.023, zinc)
box(-0.542, 0.176, -0.364, 0.216, 0.047, 0.276, slate)
box(-0.542, 1.091, -0.364, 0.277, 0.453, 0.118, "cad938")
for k in (-1, 1):
    box(-0.542 + k * 0.098, 1.354, -0.364, 0.084, 0.162, 0.126, "ccda2f")
box(-0.542, 1.047, -0.364, 0.287, 0.058, 0.131, zinc)
oval(-0.542, 1.452, -0.364, 0.068, 0.084, 0.068, ink)
around(s)
save("Colpaert_Stock")

for i in range(6):
    box(-2.328 + i * 1.169, 2.884, -1.352, 0.868, 0.019, 0.119, "fff5c3")
save("Colpaert_Led")


def helmet(x, y, d, col):
    oval(x, y, d, 0.132, 0.096, 0.125, col, 10)
    oval(x, y - 0.04, d, 0.131, 0.035, 0.149, ebony, 9)
    for i in (-1, 0, 1):
        oval(x + i * 0.046, y + 0.039, d + 0.079, 0.014, 0.031, 0.042, ink, 6)


for i, col in enumerate((white, "eb8d40", "464843")):
    s = len(vertices)
    helmet(0.488 + i * 0.306, 0.848, -0.401, col)
    along(s)
helmet(1.618, 2.291, -1.517, "eeeeea")
rod((1.618, 0.721, -1.52), (1.618, 2.292, -1.52), 0.013, slate, 6)
box(1.619, 1.987, -1.516, 0.287, 0.038, 0.216, "95867d")
for i, col in enumerate(("91483c", ivory, blue)):
    helmet(0.969 + i * 0.519, 1.214, -3.162, col)
save("Colpaert_Helmets")


def cycle(x, d, k, paint, step, angle=0):
    s = len(vertices)
    bicycle(0, 0, paint, step, 0)
    if paint == "e3efe2":
        for hub in (-0.517, 0.517):
            for face in (-0.021, 0.021):
                ring(hub, 0.337, face, 0.299, 0.012, "d2d3c8")
        box(0.493, 0.622, 0.095, 0.336, 0.167, 0.117, "f3eee1")
    for i in range(s, len(vertices)):
        a, b, c = vertices[i]
        vertices[i] = (a * k, b * k, c * k)
    move(s, x, 0.727, d, angle)


cycle(1.743, -1.264, 0.938, "303033", False, -0.13)
cycle(2.516, -0.525, 0.846, "e3efe2", True, 0.071)
cycle(3.029, -1.532, 1.0, "75818a", True, 0.053)
for u, v, k, col in ((1.317, -0.855, 0.496, "9bb5b6"), (2.235, -0.359, 0.513, "e4e7de")):
    s = len(vertices)
    cycle(u, v, k, col, True)
    along(s)
save("Colpaert_Cycles")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Colpaert.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
