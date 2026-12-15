"""Super Clean and its separate upper-floor entrance, Andreas Vesaliusstraat 16.
blender -b --factory-startup --python cities/leuven/bake/super_clean.py

Local metres, looking into the shop from positive z. All lettering, decals,
equipment and ironwork are original geometry.
"""

import sys
from itertools import pairwise
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(261)
south, left, right, north = -8.15, -2.834, 2.793, 8.38
shop, door, lobby = -1.438, 0.711, -2.042
ink, black, iron = "303138", "181921", "47474b"
grey, silver, porcelain = "9c9b9e", "c7c6c8", "f1f0eb"
cream, ivory, plaster = "ded4bf", "f6efdb", "e8e0cd"
blue, navy, azure, white = "436eaa", "394f8c", "3c98c7", "fcfbf7"


def slab(a, b, base, top, z, depth, c):
    box((a + b) / 2, (base + top) / 2, z, b - a, top - base, depth, c)


def pane(a, b, base, top, z, c):
    add([(a, base, z), (b, base, z), (b, top, z), (a, top, z)], [(0, 1, 2, 3)], c)


def trail(points, r, c, n=6):
    for p, q in pairwise(points):
        rod(p, q, r, c, n)


def arc(x, y, z, rx, ry, c, r, start=0, end=2, n=18):
    trail(
        [
            (x + rx * cos(t * pi), y + ry * sin(t * pi), z)
            for t in (start + (end - start) * i / n for i in range(n + 1))
        ],
        r,
        c,
        5,
    )


def disc(x, y, z, r, c, n=28):
    add([(x + r * cos(k * tau / n), y + r * sin(k * tau / n), z) for k in range(n)], [tuple(range(n))], c)


def ring(x, y, z, r, t, c, n=28):
    points = [
        (x + radius * cos(k * tau / n), y + radius * sin(k * tau / n), z) for radius in [r, r - t] for k in range(n)
    ]
    add(points, [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)], c)


# White apartment entrance to the left of the blue panels.
slab(left, lobby - 0.478, -0.188, 3.519, -0.198, 0.61, plaster)
slab(lobby + 0.478, shop, -0.188, 3.519, -0.204, 0.62, plaster)
slab(lobby - 0.489, lobby + 0.489, -0.167, 0.126, -0.122, 0.536, "837e77")
box(lobby, 0.156, -0.105, 1.028, 0.065, 0.593, "aaa6a0")
box(lobby, 1.848, -0.312, 1.04, 3.362, 0.139, "777574")
for j in [-1, 1]:
    box(lobby + j * 0.436, 1.837, -0.217, 0.083, 3.347, 0.109, porcelain)
for y, h in [(0.236, 0.089), (1.321, 0.187), (2.643, 0.077), (3.386, 0.083)]:
    box(lobby, y, -0.217, 0.833, h, 0.106, porcelain)
pane(lobby - 0.393, lobby + 0.393, 2.67, 3.36, -0.219, "d1c9bf")
for lo, hi, c in [(0.284, 1.221, "625f60"), (1.427, 2.601, "494a51")]:
    pane(lobby - 0.395, lobby + 0.395, lo, hi, -0.214, c)
    box(lobby, lo + 0.014, -0.161, 0.823, 0.019, 0.016, silver)
box(lobby, 1.321, -0.149, 0.314, 0.087, 0.032, grey)
box(lobby, 1.335, -0.127, 0.262, 0.015, 0.022, iron)
box(lobby - 0.381, 1.157, -0.148, 0.048, 0.193, 0.038, silver)
rod((lobby - 0.381, 1.211, -0.127), (lobby - 0.274, 1.211, -0.112), 0.016, iron)
slab(left, right, 3.42, 12.584, -0.083, 0.362, plaster)
# Both rendered fronts share one projecting cornice, but the centre
# building's roof in the city mesh is 1.56 m higher. Keep it intact.
slab(left, right, 12.55, 14.18, 0.023, 0.089, "736f72")
slab(left, right, 3.421, 3.532, 0.081, 0.065, cream)
for y in [4.304, 6.094, 7.236, 8.514, 10.631]:
    box(-0.021, y, 0.101, right - left, 0.024, 0.044, "b6ad98")
box(-2.569, 2.042, 0.118, 0.016, 4.412, 0.021, "494338")
save("SuperClean_Lobby")

# The door is one step back from the outer panels. Keep the tread leading
# edges and the narrow drain under the first step visible at street height.
a, b = door - 0.895, door + 0.895
for u, v in [(shop, a), (b, right)]:
    slab(u, v, -0.172, 2.621, -0.217, 0.621, navy)
    for k in range(7):
        y = 0.014 + k * 0.37
        slab(u, v, y, y + 0.368, 0.101, 0.031, rng.choice(["41588f", "425c95", "3d568f"]))
for x in [a + 0.006, b - 0.006]:
    for j in range(12):
        box(x, 0.34 + 0.195 * j, -0.158, 0.032, 0.188, 0.512, "c6c4b5")
slab(a, b, -0.151, 0.133, -0.061, 0.61, "767473")
slab(a, b, 0.133, 0.255, -0.179, 0.408, "625f60")
box(door, 0.134, 0.237, b - a + 0.011, 0.036, 0.062, "a6a4a2")
box(door, 0.256, 0.023, b - a + 0.017, 0.032, 0.055, "918f8e")
box(door, 0.054, 0.245, 0.711, 0.074, 0.011, black)
for i in range(16):
    box(door - 0.342 + i * 0.045, 0.054, 0.253, 0.009, 0.071, 0.011, iron)
save("SuperClean_Steps")

for x in [a + 0.045, door - 0.469, door + 0.469, b - 0.045]:
    box(x, 1.419, -0.348, 0.082, 2.312, 0.098, porcelain)
    box(x - 0.026, 1.419, -0.293, 0.012, 2.244, 0.018, silver)
for y, h in [(0.312, 0.092), (1.272, 0.167), (2.552, 0.086)]:
    box(door, y, -0.348, 1.766, h, 0.094, porcelain)
box(door - 0.451, 1.103, -0.271, 0.06, 0.201, 0.039, iron)
oval(door - 0.452, 1.146, -0.226, 0.034, 0.036, 0.028, silver)
box(door + 0.659, 1.674, -0.36, 0.271, 0.123, 0.032, white)
sign("NO SMOKING", door + 0.659, 1.677, -0.338, 0.221, 0.039, ink)
box(door, 2.594, -0.167, 1.76, 0.054, 0.456, iron)
save("SuperClean_Door")
for x, y in [(a + 0.084, door - 0.507), (door - 0.427, door + 0.427), (door + 0.507, b - 0.084)]:
    pane(x, y, 0.364, 2.517, -0.388, "b3ccd1")
save("SuperClean_Screen")

# Four small metal boxes on the left pier, separate from the letter
# slot in the other door. The square carries the brass building number.
for x in [-0.932, -0.49]:
    for y in [1.124, 1.434]:
        box(x, y, 0.208, 0.431, 0.304, 0.177, "41454f")
        box(x, y, 0.298, 0.408, 0.285, 0.019, "545963")
        box(x, y + 0.094, 0.311, 0.326, 0.042, 0.034, iron)
        box(x, y + 0.078, 0.329, 0.287, 0.022, 0.035, silver)
        box(x + 0.027, y - 0.005, 0.313, 0.149, 0.038, 0.019, porcelain)
        disc(x - 0.142, y - 0.049, 0.317, 0.016, grey, 10)
box(-1.348, 1.386, 0.169, 0.138, 0.259, 0.12, grey)
box(-1.348, 1.393, 0.236, 0.119, 0.198, 0.033, "756f69")
disc(-1.348, 1.329, 0.256, 0.016, ivory, 10)
sign("16", -1.32, 1.77, 0.127, 0.148, 0.109, "c3aa82")
save("SuperClean_Boxes")

# Sheet sign. The slim frame is faded in the bottom corners.
slab(shop, right, 2.592, 4.211, 0.047, 0.232, "466993")
panels = [shop, -0.488, 0.713, 1.764, right]
for j, (u, v) in enumerate(pairwise(panels)):
    pane(u + 0.027, v - 0.027, 2.621, 4.182, 0.167, ["507da8", "4e79a6", "4f7ca8", "4d78a1"][j])
    for k in range(28):
        x = rng.uniform(u + 0.033, v - 0.049)
        length = rng.uniform(0.012, 0.118)
        add([(x, 2.624, 0.168), (x + 0.015, 2.624, 0.168), (x + 0.004, 2.623 + length, 0.168)], [(0, 1, 2)], "476890")
for x in panels:
    box(x, 3.414, 0.173, 0.031, 1.615, 0.043, "adbac4")
for y in [2.615, 4.197]:
    box(0.678, y, 0.173, 4.26, 0.051, 0.043, "9da9b2")
box(0.667, 3.142, 0.185, 3.373, 0.015, 0.026, "d0d5d8")
for word, x, width in [
    ("LAUNDRY", -0.916, 0.77),
    ("WASSALON", 0.058, 0.901),
    ("LAVOIR", 0.993, 0.612),
    ("LAVANDERÍA", 2.048, 1.136),
]:
    sign(word, x, 3.973, 0.202, width, 0.128 if word.endswith("ÍA") else 0.107, white)
for x in [-0.468, 0.605, 1.382]:
    disc(x, 3.966, 0.203, 0.022, white, 12)
sign("16, Andreas Vesaliusstraat  -  3000 Leuven", 0.674, 2.851, 0.202, 2.202, 0.074, white)


# Circular letter shapes with a short descender and a thin stroke.
def title(*path):
    trail([(u, v, 0.203) for u, v in path], 0.016, porcelain, 7)


def curve(x, y, w, h, start=0, end=2):
    arc(x, y, 0.203, w, h, porcelain, 0.016, start, end)


start = len(vertices)
low, mid, high = 3.288, 3.439, 3.602
curve(-0.81, 3.611, 0.107, 0.099, 0.149, 1.364)
title((-0.856, 3.521), (-0.746, 3.472))
curve(-0.786, 3.389, 0.118, 0.101, 0.387, -0.895)
title((-0.546, high), (-0.546, 3.419))
curve(-0.413, 3.419, 0.133, 0.128, 1, 2)
title((-0.28, high), (-0.28, low))
title((-0.164, high), (-0.164, 3.196))
curve(-0.012, mid, 0.15, 0.152)
curve(0.352, mid, 0.15, 0.152, 0, 1.785)
title((0.202, mid), (0.502, mid))
title((0.588, high), (0.588, low))
curve(0.703, 3.482, 0.114, 0.117, 0.427, 1.01)
curve(1.209, 3.502, 0.219, 0.213, 0.231, 1.771)
title((1.463, 3.731), (1.463, low))
curve(1.71, mid, 0.15, 0.152, 0, 1.785)
title((1.56, mid), (1.86, mid))
curve(2.079, mid, 0.149, 0.15)
title((2.228, low), (2.228, high))
title((2.316, high), (2.316, low))
curve(2.443, 3.464, 0.127, 0.129, 0, 1)
title((2.57, 3.464), (2.57, low))
move(start, -0.142, 0, 0)
save("SuperClean_Sign")

# Painted service panels, controls, small rate board, lettering and
# the white protective hoop across the oversized illustrated washer.
sign("Open", -0.979, 2.356, 0.126, 0.683, 0.201, porcelain)
sign("7 days", -0.811, 2.08, 0.126, 0.871, 0.233, white)
sign("a week", -0.687, 1.822, 0.126, 0.687, 0.135, white)
for i in range(4):
    for j in range(3):
        x = -1.329 + i * 0.101
        y = 0.29 + j * 0.111
        box(x, y, 0.128, 0.077, 0.081, 0.012, porcelain)
        box(x, y, 0.138, 0.042, 0.038, 0.011, blue)
    y = 0.311 + i * 0.102
    box(-0.754, y, 0.128, 0.394, 0.021, 0.011, silver)
    box(-0.388, y, 0.128, 0.236, 0.053, 0.011, "d5ce74")
u = 2.201
for i, caption in enumerate(["Wash Here", "Dry Here", "Iron Here"]):
    y = 2.421 - i * 0.232
    box(u, y - 0.124, 0.123, 1.112, 0.014, 0.009, porcelain)
    sign(caption, u + 0.092, y, 0.132, 0.789, 0.115, porcelain)
    x = u - 0.423
    if i < 2:
        box(x, y, 0.132, 0.14, 0.164, 0.015, porcelain)
        disc(x, y - 0.009, 0.144, 0.054, ["ac4643", "767485"][i], 14)
        ring(x, y - 0.009, 0.145, 0.041, 0.008, white, 14)
    else:
        add(
            [(x - 0.087, y - 0.064, 0.139), (x + 0.09, y - 0.064, 0.139), (x + 0.042, y + 0.061, 0.139)],
            [(0, 1, 2)],
            white,
        )
        box(x + 0.007, y + 0.028, 0.138, 0.103, 0.019, 0.012, porcelain)
sign("Opening Hours", u, 1.614, 0.136, 0.862, 0.091, white)
sign("7d/7 : 7h-22h", u, 1.473, 0.136, 0.756, 0.088, white)
sign("WIFI", 1.788, 1.139, 0.135, 0.214, 0.059, white)
for r in [0.057, 0.086, 0.117]:
    arc(1.788, 1.18, 0.136, r, r, white, 0.006, 0.239, 0.761, 8)
for x in [1.851, 2.204, 2.545]:
    for k in [-1, 1]:
        box(x + k * 0.145, 0.945, 0.131, 0.011, 0.244, 0.011, silver)
        box(x, 0.945 + k * 0.121, 0.131, 0.287, 0.011, 0.011, silver)
box(1.843, 0.952, 0.144, 0.168, 0.113, 0.016, porcelain)
box(1.862, 0.887, 0.145, 0.215, 0.014, 0.021, porcelain)
for k in [-1, 1]:
    box(2.204 + k * 0.043, 0.947, 0.147, 0.117, 0.157, 0.012, silver, k * 0.361)
    box(2.545 + k * 0.075, 0.951, 0.149, 0.017, 0.127, 0.019, porcelain, k * 0.412)
box(2.547, 1.002, 0.15, 0.198, 0.027, 0.014, porcelain)
box(u, 0.436, 0.139, 0.973, 0.792, 0.027, "e3e3da")
disc(u, 0.356, 0.16, 0.29, azure)
ring(u, 0.356, 0.162, 0.291, 0.021, blue)
ring(u, 0.356, 0.164, 0.236, 0.009, porcelain)
disc(u - 0.255, 0.356, 0.165, 0.052, silver, 12)
for k in [-1, 1]:
    box(u + k * 0.312, 0.746, 0.164, 0.267, 0.099, 0.014, silver)
ring(u, 0.744, 0.171, 0.048, 0.008, blue, 14)
trail([(1.638, 0.012, 0.235), (1.638, 0.773, 0.235), (2.743, 0.773, 0.235), (2.743, 0.012, 0.235)], 0.029, silver)
for x in [1.638, 2.743]:
    box(x, -0.074, 0.235, 0.093, 0.198, 0.096, grey)
# Hairline wear on the blue paint.
for x in [-1.226, -0.937, -0.352, 1.916, 2.467]:
    trail([(x + 0.042 * sin(i * 1.272), i * 0.107, 0.153) for i in range(13)], 0.004, "b1b8c5", 4)
save("SuperClean_Artwork")

# Sign hung above the right edge, readable from both approaches.
for y in [4.526, 6.328]:
    box(2.237, y, 0.141, 0.182, 0.224, 0.059, iron)
    for dx in [-0.058, 0.058]:
        rod((2.237 + dx, y, 0.14), (2.237 + dx, y, 1.203), 0.022, silver)
        oval(2.237 + dx, y, 1.208, 0.026, 0.026, 0.02, ink, 8)
box(2.237, 5.423, 0.763, 0.056, 1.778, 0.723, blue)
for side in [-1, 1]:
    box(2.24, 5.43, 0.763 + side * 0.357, 0.073, 1.809, 0.029, grey)
    start = len(vertices)
    sign("Super Clean", 0, 0, 0, 1.563, 0.212, white)
    for i in range(start, len(vertices)):
        u, v, w = vertices[i]
        vertices[i] = (2.237 + 0.038 * side, -0.763 - side * w, 5.416 + u)
save("SuperClean_Blade")

# Tiled room with warm strip lights and rows of machines.
slab(-1.37, 2.669, 0.013, 0.253, -2.337, 4.038, "b5afa2")
slab(-1.37, 2.669, 2.615, 2.767, -2.314, 4.162, "f1e7ce")
slab(-1.37, 2.669, 0.219, 2.689, -4.331, 0.135, "ffe3b4")
for i in range(7):
    for j in range(7):
        box(
            -1.076 + i * 0.571,
            0.255,
            -0.626 - j * 0.556,
            0.561,
            0.018,
            0.547,
            rng.choice(["dfd6bf", "e4e0ce", "ede1c5"]),
        )
for x in [-1.322, 2.601]:
    box(x, 1.414, -2.34, 0.125, 2.627, 4.053, "deccaa")
for x in [0.193, 1.149]:
    box(x, 2.596, -2.335, 0.175, 0.038, 3.257, grey)
# Bright stackable baskets on a low bench.
box(1.945, 0.485, -1.152, 0.759, 0.42, 0.531, "705e46")
box(1.945, 0.717, -1.152, 0.823, 0.076, 0.552, "d0a065")
for i, c in enumerate(["99c456", "ed963d", "bc5d74"]):
    y = 0.772 + i * 0.116
    box(1.944, y, -1.124, 0.62, 0.03, 0.379, c)
    for k in range(10):
        box(1.686 + k * 0.057, y + 0.061, -0.943, 0.028, 0.125, 0.028, c)
    for j in [-1, 1]:
        box(1.945 + j * 0.293, y + 0.06, -1.111, 0.03, 0.126, 0.366, c)
        box(1.945, y + 0.132, -1.117 + j * 0.188, 0.621, 0.031, 0.042, c)
save("SuperClean_Room")

for x in [0.193, 1.149]:
    box(x, 2.569, -2.335, 0.123, 0.021, 3.184, "fce5b1")
save("SuperClean_Led")


def washer(x, y, z, angle):
    start = len(vertices)
    box(0, 0, -0.326, 0.851, 0.956, 0.629, "d7d2c8")
    box(0, -0.327, -0.006, 0.842, 0.127, 0.047, "c2c2bf")
    box(0, 0.35, -0.007, 0.809, 0.201, 0.043, "6fa3be")
    for j in range(3):
        box(-0.306 + j * 0.057, 0.344, 0.014, 0.036, 0.053, 0.019, porcelain)
    box(0.08, 0.347, 0.023, 0.163, 0.069, 0.021, ink)
    box(0.083, 0.347, 0.039, 0.096, 0.022, 0.008, "bbd25b")
    disc(0.301, 0.349, 0.028, 0.056, iron)
    disc(0.301, 0.349, 0.031, 0.039, silver)
    rod((0, -0.062, -0.017), (0, -0.062, 0.056), 0.303, iron, 28)
    disc(0, -0.062, 0.059, 0.289, "374a56")
    ring(0, -0.062, 0.062, 0.293, 0.051, "d3d9d9")
    ring(0, -0.062, 0.063, 0.272, 0.017, "8a9a9f")
    arc(0, -0.062, 0.064, 0.186, 0.186, "77909b", 0.014, 0.236, 0.921, 12)
    box(0.279, -0.062, 0.08, 0.048, 0.161, 0.026, silver)
    move(start, x, y, z, angle)


for x in [0.182, 1.113, 2.043]:
    for y in [0.748, 1.722]:
        washer(x, y, -3.583, 0)
for i in range(3):
    for y in [0.748, 1.722]:
        washer(-0.528, y, -1.063 - i * 0.886, pi / 2)
for i in range(2):
    washer(1.887, 0.748, -2.217 - i * 0.866, -pi / 2)
save("SuperClean_Machines")

# Cream rendered upper floors. Each arched head has a shallow cornice,
# key and two leaves, with a second, smaller pair in the top storey.
windows = [(-1.534, 5.019, 7.724), (1.107, 4.452, 7.724), (-1.534, 8.954, 11.083), (1.107, 8.954, 11.083)]
for x, sill, head in windows:
    box(x, (head + sill) / 2, 0.122, 1.231, head - sill, 0.049, "463e3a")
    box(x, sill - 0.022, 0.183, 1.42, 0.112, 0.241, "beb6ab")
    for side in [-1, 1]:
        box(x + side * 0.616, (head + sill) / 2, 0.166, 0.121, head - sill, 0.122, "d7cfbf")
        box(x + side * 0.676, (head + sill) / 2, 0.139, 0.042, head - sill, 0.066, ivory)
        box(x + side * 0.527, (head + sill) / 2, 0.174, 0.059, head - sill, 0.067, porcelain)
    for y in [sill + 0.056, head - 0.589]:
        box(x, y, 0.179, 1.11, 0.073, 0.059, porcelain)
    box(x, (sill + head - 0.588) / 2, 0.177, 0.081, head - sill - 0.584, 0.068, porcelain)
    # Reveal the curve of the transom above the casements.
    for j in range(16):
        k = j / 16
        points = []
        for t, offset in [(k, 0), (k + 1 / 16, 0), (k + 1 / 16, 0.132), (k, 0.132)]:
            points.append((x + (2 * t - 1) * 0.683, head + 0.185 * sin(pi * t) + offset, 0.223))
        add(points, [(0, 1, 2, 3)], cream)
        for t in range(2):
            a, b, c = points[t]
            points[t] = (a, b, 0.118)
        add(points, [(0, 1, 2, 3)], "a79e92")
    for dy in [0, 0.121]:
        trail([(x - 0.68 + i * 0.085, head + dy + 0.185 * sin(pi * i / 16), 0.226) for i in range(17)], 0.019, ivory)
    box(x, head + 0.279, 0.236, 0.161, 0.265, 0.101, "d6ccb4")
    box(x, head + 0.405, 0.228, 0.216, 0.043, 0.144, ivory)
    oval(x, head + 0.334, 0.298, 0.047, 0.052, 0.059, "b99e73", 8)
    for j in [-1, 1]:
        trail(
            [
                (x + j * 0.089, head + 0.312, 0.241),
                (x + j * 0.247, head + 0.347, 0.235),
                (x + j * 0.342, head + 0.283, 0.233),
            ],
            0.016,
            "b7a785",
        )
        oval(x + j * 0.204, head + 0.351, 0.257, 0.069, 0.034, 0.029, "c5b799", 7)
# Fluted plaster tablets below the high sills.
for x, y in [(-1.534, 4.681), (-1.534, 8.638), (1.107, 8.638)]:
    box(x, y, 0.148, 1.054, 0.256, 0.087, "d4cdbd")
    for j in range(13):
        box(x - 0.443 + j * 0.074, y, 0.201, 0.032, 0.17, 0.036, ivory)
    for side in [-1, 1]:
        box(x, y + 0.122 * side, 0.193, 1.124, 0.041, 0.044, ivory)
        oval(x + 0.558 * side, y, 0.173, 0.091, 0.114, 0.046, cream)
        ring(x + 0.558 * side, y, 0.219, 0.069, 0.011, "b7ad96", 14)
for i in range(17):
    x = left + 0.15 + i * 0.333
    box(x, 11.972, 0.186, 0.113, 0.382, 0.181, ivory)
    box(x, 12.113, 0.266, 0.142, 0.118, 0.282, "d1c5b2")
    oval(x, 11.855, 0.247, 0.057, 0.058, 0.068, "bbaf9a", 8)
    if i < 16:
        box(x + 0.167, 11.925, 0.138, 0.213, 0.062, 0.138, cream)
for y, width, col in [
    (11.795, 0.256, "c8bfb2"),
    (12.221, 0.602, cream),
    (12.291, 0.91, cream),
    (12.40, 1.1, ivory),
    (12.513, 1.274, "a6a09a"),
]:
    box(-0.021, y, width * 0.5 - 0.122, 5.623, 0.112, width, col)
for y in [7.785, 11.139]:
    for j in range(37):
        x = left + 0.122 + j * 0.149
        if min(abs(x + 1.534), abs(x - 1.107)) > 0.717:
            box(x, y, 0.132, 0.096, 0.058, 0.063, cream)
trail([(left, 4.352, 0.162), (-2.324, 4.31, 0.172), (0.001, 4.293, 0.183), (right, 4.358, 0.162)], 0.014, "5a5248")
oval(-2.781, 4.346, 0.156, 0.096, 0.059, 0.054, "393731")
save("SuperClean_Stonework")

for x, sill, head in windows:
    # Pleated curtains are parted at the first floor.
    for j in range(16):
        a = x - 0.508 + j * 0.0635
        pane(
            a,
            a + 0.0635,
            sill + 0.065,
            head - 0.598,
            0.155,
            ["706965", "858582", "8d8a85"][j % 3] if j > 8 or sill > 8 else "373941",
        )
        b = head + 0.169 * sin(pi * (j + 0.5) / 16)
        pane(a, a + 0.0635, head - 0.555, b, 0.157, "516679")
save("SuperClean_Glass")

# Four repeating scrolls in the tall right-hand Juliet rail and smaller
# repeats at both top windows. Bows stand clear of the glass.
for x, y, h in [(1.107, 4.459, 0.944), (-1.534, 8.963, 0.277), (1.107, 8.963, 0.277)]:
    for side in [-1, 1]:
        box(x + side * 0.584, y + h / 2, 0.32, 0.034, h, 0.041, ink)
        for level in [y + 0.031, y + h]:
            box(x + side * 0.583, level, 0.243, 0.023, 0.024, 0.185, ink)
    for level in [y + 0.036, y + h - 0.066, y + h]:
        box(x, level, 0.331, 1.201, 0.024, 0.031, ink)
    for j in range(4):
        u = x - 0.434 + j * 0.289
        box(u, y + h / 2, 0.326, 0.015, h, 0.017, black)
        ring(u, y + h - 0.128, 0.343, 0.061, 0.013, ink, 16)
        if h < 0.5:
            continue
        for direction in [-1, 1]:
            for k in range(2):
                v = y + 0.192 + k * 0.354
                t = 1 if k == 0 else -1
                trail(
                    [
                        (
                            u + direction * 0.078 + direction * (0.027 + i * 0.004) * cos(i * 0.414),
                            v + t * (0.034 + i * 0.009) * sin(i * 0.414),
                            0.335,
                        )
                        for i in range(15)
                    ],
                    0.009,
                    ink,
                    5,
                )
        ring(u, y + 0.368, 0.343, 0.088, 0.012, ink, 18)
        ring(u, y + 0.368, 0.342, 0.038, 0.009, black, 14)
save("SuperClean_Rails")


# The two adjacent wall finishes were reversed in the original street.
# Keep both houses inside their own GRB frontage and preserve their roofs.
def surround(x, base, head, width, frame, panel, splits):
    box(x, (base + head) * 0.5, 0.137, width, head - base, 0.088, panel)
    for i in range(splits + 1):
        box(x + (i / splits - 0.5) * width, (base + head) * 0.5, 0.217, 0.078, head - base, 0.085, frame)
    for y in (base, head, head - 0.561):
        box(x, y, 0.214, width + 0.08, 0.087, 0.089, frame)
    box(x, base - 0.067, 0.179, width + 0.289, 0.127, 0.289, "807c76")


# At 18 dark joinery and a high step distinguish the other half of the pair.
slab(south, left, -0.181, 12.605, -0.129, 0.454, "cbd3df")
slab(south, left, -0.162, 0.579, 0.111, 0.044, "6a6e78")
for y in [1.341, 1.505, 2.658, 3.587, 4.304, 6.094, 7.236, 8.514, 10.631]:
    slab(south, left, y, y + 0.031, 0.108, 0.032, "a0a9b5")
surround(-7.051, 0.193, 3.477, 1.028, "535967", "845f46", 1)
for y, h in [(0.764, 0.745), (2.109, 1.247)]:
    box(-7.067, y, 0.202, 0.799, h, 0.032, "a5764a")
    box(-7.067, y, 0.226, 0.668, h - 0.102, 0.031, "91623e")
box(-7.056, 1.387, 0.225, 0.395, 0.083, 0.061, iron)
box(-6.659, 1.199, 0.245, 0.097, 0.241, 0.052, "58483a")
oval(-6.669, 1.219, 0.289, 0.067, 0.067, 0.059, silver, 8)
box(-7.051, 3.209, 0.208, 0.88, 0.407, 0.041, "4b4d51")
sign("18", -6.321, 1.586, 0.164, 0.143, 0.102, black)
surround(-4.659, 0.945, 3.435, 1.912, ink, "5a545a", 3)
for i in range(34):
    x = -5.57 + i * 0.055
    pane(x, x + 0.048, 1.002, 3.374, 0.182, ["736d70", "999191", "9c9491", "696864"][i % 4])
for side in [-1, 1]:
    box(-4.659 + side * 0.343, 0.313, 0.151, 0.057, 0.279, 0.043, iron)
box(-4.659, 0.313, 0.144, 0.664, 0.294, 0.033, black)
for y in [0.279, 0.334, 0.389]:
    box(-4.659, y, 0.178, 0.663, 0.021, 0.014, iron)
for y, w, c in [
    (4.299, 0.294, "858897"),
    (11.785, 0.268, "91949e"),
    (12.257, 0.654, cream),
    (12.401, 1.097, ivory),
    (12.514, 1.274, "a6a09a"),
]:
    box((left + south) / 2, y, w * 0.5 - 0.122, left - south, 0.136, w, c)
for i in range(16):
    x = south + 0.148 + 0.335 * i
    box(x, 11.948, 0.18, 0.113, 0.382, 0.181, ivory)
    box(x, 12.102, 0.263, 0.142, 0.118, 0.282, "d1c5b2")
for x, sill, head in windows:
    x -= 5.354
    surround(x, sill, head, 1.217, ink, "5f5e68", 2)
    for j in [-1, 1]:
        box(x + j * 0.689, (sill + head) * 0.5, 0.186, 0.126, head - sill, 0.172, "6b717e")
        box(x + j * 0.436, (sill + head - 0.525) / 2, 0.186, 0.243, head - sill - 0.654, 0.009, "a29c99")
    for dy in [0, 0.086, 0.173]:
        trail(
            [(x - 0.716 + i * 0.0895, head + dy + 0.179 * sin(pi * i / 16), 0.228) for i in range(17)],
            0.052,
            "62636b",
            5,
        )
    box(x, head + 0.305, 0.26, 0.192, 0.238, 0.091, "575966")
    if sill != 4.452:
        box(x, sill - 0.341, 0.142, 1.123, 0.178, 0.073, "b2b7c0")
        for i in range(11):
            box(x - 0.443 + 0.089 * i, sill - 0.341, 0.186, 0.042, 0.127, 0.048, ivory)
    if sill == 5.019:
        continue
    h = 0.966 if sill == 4.452 else 0.291
    for i in range(13):
        box(x - 0.59 + 0.098 * i, sill + h * 0.5, 0.34, 0.022, h, 0.033, ink)
    for dy in [0.025, h - 0.068, h]:
        box(x, sill + dy, 0.346, 1.218, 0.031, 0.038, black)
    for i in range(4):
        for j in range(1 if h < 0.4 else 4):
            ring(x - 0.439 + 0.293 * i, sill + 0.13 + j * 0.205, 0.358, 0.103, 0.015, ink, 18)
save("SuperClean_Paired")

# Cream bands, segmental arches and white door on the brick house at 14.
slab(right, north, -0.198, 12.803, -0.082, 0.354, "a57863")
openings = [
    (3.676, 0.246, 3.481, 1.168),
    (6.492, 0.858, 3.481, 1.609),
    (4.188, 5.036, 7.881, 1.294),
    (6.895, 5.036, 7.881, 1.294),
]
for i in range(105):
    y = i * 0.086 + 0.047
    for j in range(24):
        x = right + 0.248 * j - (i % 2) * 0.124
        if any(abs(x + 0.119 - u) < w * 0.5 - 0.093 and lo + 0.01 < y < hi - 0.06 for u, lo, hi, w in openings):
            continue
        a, b = max(x, right), min(x + 0.238, north)
        if b > a:
            pane(a, b, y, y + 0.078, 0.097, rng.choice(["904c3e", "824935", "905241", "824337", "914638", "945342"]))
slab(right, north, -0.132, 0.177, 0.118, 0.036, "79716f")
for y in [1.404, 2.144, 2.898, 3.537, 4.305, 5.788, 6.798, 7.791]:
    slab(right, north, y, y + 0.086, 0.117, 0.037, "dcc8b5")
for i, (x, lo, hi, w) in enumerate(openings):
    surround(x, lo, hi, w, porcelain, "75757a", 1 if i < 2 else 2)
    for side in [-1, 1]:
        box(
            x + side * (w * 0.5 + 0.126),
            (lo + hi) * 0.5,
            0.158,
            0.146,
            hi - lo + 0.172,
            0.116,
            "ccc0b4" if i == 0 else "91503d",
        )
    for j in range(15):
        t = (j + 0.5) / 15
        box(
            x + (t - 0.5) * (w + 0.273),
            hi + 0.175 + 0.126 * sin(t * pi),
            0.145,
            (w + 0.193) / 15,
            0.323,
            0.078,
            "d7c6af" if j in [0, 7, 14] else "844535",
            (t - 0.5) * 0.352,
        )
for x in [3.414, 3.943]:
    box(x, 1.603, 0.173, 0.524, 2.536, 0.047, porcelain)
    for y, h in [(0.956, 0.974), (2.232, 0.975)]:
        box(x, y, 0.207, 0.406, h, 0.036, "d2cdc8")
        box(x, y, 0.235, 0.328, h - 0.098, 0.041, "e5ded4")
box(3.677, 1.597, 0.227, 0.038, 2.61, 0.062, porcelain)
box(3.674, 1.233, 0.276, 0.286, 0.061, 0.041, iron)
for j in range(9):
    box(6.492, 3.417 - j * 0.084, 0.188, 1.523, 0.079, 0.029, "bdb2a4")
box(6.492, 2.203, 0.214, 1.537, 0.064, 0.043, porcelain)
for y, w, c in [(4.377, 0.234, "898283"), (8.781, 0.387, "e6d9cd"), (8.928, 0.706, "fff9ee"), (9.062, 0.88, ivory)]:
    box((right + north) / 2, y, w * 0.5 - 0.092, north - right, 0.142, w, c)
slab(right, north, 9.108, 12.797, 0.108, 0.031, "575763")
for i in range(34):
    slab(right, north, 9.129 + i * 0.108, 9.218 + i * 0.108, 0.134, 0.023, "666674" if i % 2 else "6c6d79")
for x in [4.188, 6.895]:
    box(x, 10.669, 0.147, 1.639, 2.681, 0.136, "9b928c")
    surround(x, 9.484, 11.791, 1.255, porcelain, "737478", 2)
    for dy, w in [(0, 1.821), (0.111, 1.947)]:
        box(x, 12.014 + dy, 0.218, w, 0.132, 0.35, cream)
save("SuperClean_Bands")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/SuperClean.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
