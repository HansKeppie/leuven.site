"""Bakkerij Gielis, Blokkenstraat 3, Oud-Heverlee.

blender -b --factory-startup --python cities/leuven/bake/gielis.py

Coordinates in metres relative to the shop
marker with y up. The bakery and its neighbour have different bearings.
"""

import sys
from itertools import pairwise
from math import atan2, ceil, cos, hypot, pi, sin, tau
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(268)
black, ink, lead, slate = "171d24", "202831", "3c4149", "424a54"
ivory, white, steel, zinc = "e9e9de", "f8faf2", "c2c7c9", "979c9d"
boards = ["3b4855", "354552", "3d4d5a", "334251", "364453", "3b4958"]
brick = "976855"
garageBrick = ["c58168", "bc7b69", "b77460", "a3624e", "c2816c"]
tile = "66473d"
left, right = -6.27, 4.46
angle = atan2(0.33, 10.73)
bend = atan2(5.71, 14.64)
nextWidth = hypot(14.64, 5.71)
pitch = 6.538
loft = 3.658
window = (-5.905, -3.123, 1.306, 2.658, 0.101)
door = (-2.605, -0.959, 0.109, 2.654, 0.341)
second = (1.93, 3.658, 0.046, 2.61, 0.337)


def finish(name):
    save("Gielis_" + name)


def front(name):
    move(0, -0.003, 0, -0.143, angle)
    finish(name)


def nextHouse(name):
    move(0, 4.64, 0, -0.80, bend)
    finish(name)


def slab(a, b, lo, hi, d, t, c):
    box((a + b) * 0.5, (lo + hi) * 0.5, d, b - a, hi - lo, t, c)


def face(points, c):
    add(points, [tuple(range(len(points)))], c)


def pane(a, b, lo, hi, d, c):
    face([(a, lo, d), (b, lo, d), (b, hi, d), (a, hi, d)], c)


def wall(a, b, lo, hi, c):
    k = len(vertices)
    slab(0, hypot(b[0] - a[0], b[1] - a[1]), lo, hi, -0.083, 0.165, c)
    move(k, a[0], 0, a[1], atan2(a[1] - b[1], b[0] - a[0]))


def uprights(a, b, lo, hi, d=0):
    slab(a, b, lo, hi, d - 0.123, 0.204, black)
    n = round((b - a) / 0.148)
    for i in range(n):
        span = (b - a) / n
        x = a + (i + 0.5) * span
        box(x, (lo + hi) * 0.5, d - 0.012, span - 0.006, hi - lo, 0.032, rng.choice(boards))


# Weatherboards run up to the narrow full-width edge of the white sheet.
start = left
for a, b, lo, hi, reveal in [window, door, second]:
    uprights(start, a, -0.53, loft)
    uprights(a, b, -0.53, lo - 0.027)
    uprights(a, b, hi, loft)
    for x in [a + 0.011, b - 0.011]:
        box(x, (lo + hi) * 0.5, -reveal / 2, 0.024, hi - lo, reveal, ink)
    box((a + b) / 2, hi - 0.009, -reveal / 2, b - a, 0.018, reveal, lead)
    start = b
uprights(start, right, -0.53, loft)
for x in [-1.782, 2.806]:
    box(x, 2.723, 0.053, 0.272, 0.091, 0.109, lead)
    box(x, 2.702, 0.112, 0.218, 0.027, 0.02, "c5c7be")
box(-5.952, 3.356, 0.039, 0.131, 0.126, 0.112, ink)
box(4.278, 3.431, 0.096, 0.138, 0.093, 0.132, lead)
front("Boards")


# Retain the three paired windows behind the metal screen. Thin opaque
# mullions support the mesh and the two separate banks of lettering.
for x, w in [(-3.894, 1.196), (-1.718, 1.779), (2.825, 1.724)]:
    box(x, 4.967, -0.207, w, 1.433, 0.047, "677481")
    for j in range(10):
        box(
            x + (j - 4.5) * (w - 0.083) / 10,
            4.955,
            -0.181,
            (w - 0.083) / 10 - 0.011,
            1.251,
            0.015,
            rng.choice(["9da29d", "8e999a", "aab0ad"]),
        )
    for s in [-0.5, 0, 0.5]:
        box(x + s * (w - 0.036), 4.967, -0.133, 0.059, 1.433, 0.087, "565d5d")
    for y in [4.276, 5.663]:
        box(x, y, -0.133, w, 0.073, 0.087, "606563")
slab(left, right, loft, 6.53, -0.351, 0.205, "b2b1ad")
for x in [-6.25, -5.988, -4.787, -3.559, -2.324, -1.041, 0.232, 1.531, 2.872, 4.058, 4.432]:
    box(x, 5.087, -0.048, 0.06, 2.876, 0.082, ivory)
for y in [loft + 0.026, 5.089, 6.496]:
    box(-0.905, y, -0.047, right - left, 0.068, 0.084, ivory)
box(-0.905, 3.661, 0.024, right - left + 0.031, 0.049, 0.097, white)
box(-0.905, 6.637, 0.044, right - left + 0.071, 0.227, 0.221, ink)
front("Rails")
pane(left, right, loft + 0.046, 6.541, 0.016, "edeeea")
front("Perforated")


# Main G built as a solid open ring with a horizontal bar and short
# return. The central word uses thin strokes and a slanted final S.
cx, cy = -4.06, 5.078
steps = 76
pts = []
for i in range(steps + 1):
    t = 0.434 + (tau - 0.697) * i / steps
    for z, r in [(0.053, 0.996), (0.053, 1.101), (0.178, 1.101), (0.178, 0.996)]:
        pts.append((cx + r * cos(t), cy + r * sin(t), z))
quads = []
for i in range(steps):
    for j in range(4):
        k = 4 * i + j
        m = 4 * i + (j + 1) % 4
        quads.append((k, k + 4, m + 4, m))
quads.extend([(0, 1, 2, 3), (4 * steps + 3, 4 * steps + 2, 4 * steps + 1, 4 * steps)])
add(pts, quads, "252b32")
box(cx + 0.553, cy - 0.251, 0.115, 1.035, 0.13, 0.127, ink)
box(cx + 1.013, cy - 0.492, 0.115, 0.115, 0.568, 0.127, ink)
sign("GIELI", cx + 0.418, cy + 0.031, 0.145, 0.74, 0.15, ink)
for (x1, y1), (x2, y2) in pairwise([(0.823, -0.039), (0.902, -0.035), (0.964, 0.088), (1.004, 0.112), (1.094, 0.112)]):
    rod((cx + x1, cy + y1, 0.148), (cx + x2, cy + y2, 0.148), 0.015, ink, 8)
for t in [0.713, 2.42, 3.741, 4.998]:
    x = cx + 1.05 * cos(t)
    y = cy + 1.05 * sin(t)
    rod((x, y, -0.021), (x, y, 0.081), 0.049, lead)
front("Logo")


def letter(text, x, y, z, w, h):
    # Extrude along the normal, keeping the compressed vertical proportions
    # and individual side faces visible in the oblique views.
    curve = bpy.data.curves.new("Bread", "FONT")
    curve.body = text
    curve.resolution_u = 4
    curve.space_character = 1.169
    curve.extrude = 0.046
    obj = bpy.data.objects.new("Letters", curve)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    mesh = obj.to_mesh()
    points = [v.co.copy() for v in mesh.vertices]
    a, b = min(v.x for v in points), max(v.x for v in points)
    lo, hi = min(v.y for v in points), max(v.y for v in points)
    add(
        [(x + w * ((p.x - a) / (b - a) - 0.5), y + h * ((p.y - lo) / (hi - lo) - 0.5), z + p.z) for p in points],
        [tuple(p.vertices) for p in mesh.polygons],
        ink,
    )
    obj.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


letter("BROOD", -0.654, 4.313, 0.083, 1.48, 0.267)
letter("&", 0.334, 4.313, 0.083, 0.241, 0.255)
letter("BANKET", 1.563, 4.313, 0.083, 1.787, 0.268)
front("Bread")

# Main door with long side panel, second divided entrance and a wide
# horizontal display to the left. The two thresholds sit at different
# heights as the paving drops towards the garage.
for a, b, lo, hi, r in [window, door, second]:
    x = (a + b) * 0.5
    for u in [a + 0.038, b - 0.038]:
        box(u, (lo + hi) * 0.5, -r, 0.076, hi - lo, 0.097, black)
    for y in [lo + 0.031, hi - 0.032]:
        box(x, y, -r, b - a, 0.063, 0.103, ink)
    if lo < 1:
        u = x - 0.411 if a < 0 else x + 0.093
        box(u, (lo + hi) * 0.5, -r, 0.093, hi - lo, 0.112, ink)
        if a < 0:
            slab(a + 0.063, u, lo + 0.064, hi - 0.057, -r, 0.067, ink)
        box(u, 1.209, -r + 0.068, 0.064, 0.284, 0.063, lead)
        rod((u - 0.021, 1.297, -r + 0.103), (u + 0.136, 1.297, -r + 0.103), 0.012, steel)
        slab(a - 0.014, b + 0.014, -0.361, lo, -r / 2, r + 0.151, "878a8b")
        slab(a, b, lo - 0.018, lo + 0.004, -0.027, 0.073, "bbc0c4")
    else:
        slab(a, b, lo - 0.021, lo + 0.012, -r / 2, r + 0.117, "5b6065")
front("Entrance")

# Shallow reflected forms of houses, hedges and sky break up the glazing.
for a, b, lo, hi, r in [window, door, second]:
    u = a + 0.042 if a != door[0] else -2.146
    pane(u, b - 0.05, lo + 0.04, hi - 0.051, -r + 0.013, "6e8aa1")
front("Screen")
for a, b, lo, hi, r in [window, door, second]:
    u = a + 0.029 if a != door[0] else -2.183
    end = b - 0.044
    pane(u, end, lo + 0.022, hi - 0.029, -r - 0.073, "647584")
    pane(u, end, 1.691, hi - 0.036, -r - 0.067, "a9bacc")
    pane(u, end, 1.456, 1.967, -r - 0.039, "646d57")
    # Brick gables and dark roofline. Offsets change across each pane.
    x = u + (0.062 if a > 0 else 0.211 if a > -3 else 1.053)
    w = 0.944 if a > -3 else 1.46
    pane(x, x + w, 1.818, 2.282, -r - 0.058, "977265")
    face([(x, 2.273, -r - 0.057), (x + w * 0.52, 2.53, -r - 0.057), (x + w, 2.273, -r - 0.057)], "977265")
    for pos in [0.238, 0.692]:
        U = x + w * pos
        pane(U - 0.093, U + 0.093, 1.951, 2.189, -r - 0.051, "dad8cd")
        pane(U - 0.078, U + 0.078, 1.954, 2.174, -r - 0.047, "586171")
        pane(U - 0.008, U + 0.005, 1.954, 2.174, -r - 0.044, "aca99d")
    for a0, b0, y0, y1 in [(x - 0.044, x + w * 0.52, 2.248, 2.553), (x + w * 0.52, x + w + 0.041, 2.553, 2.248)]:
        face(
            [(a0, y0, -r - 0.043), (b0, y1, -r - 0.043), (b0, y1 + 0.023, -r - 0.043), (a0, y0 + 0.023, -r - 0.043)],
            "555e66",
        )
    for j in range(round(31 * (end - u))):
        x1 = rng.uniform(u + 0.062, end - 0.059)
        h = rng.uniform(0.046, 0.153)
        y = rng.uniform(1.58, 2.021)
        oval(
            x1,
            y,
            -r - 0.034,
            rng.uniform(0.027, 0.085),
            h,
            0.006,
            rng.choice(["687357", "616956", "536952", "778566", "536658"]),
            5,
        )
    pane(u, end, 1.431, 1.479, -r - 0.018, "aaa8a1")
    if lo < 1:
        pane(u, end, lo + 0.059, 0.873, -r - 0.044, "717785")
        pane(u, end, 0.897, 1.422, -r - 0.042, "83888c")
        pane(u, end, 0.909, 0.926, -r - 0.036, "c4c0b9")
        pane(u, end, 0.281, 0.319, -r - 0.036, "9ca2a4")
        # Warm shop lights are visible above the darker reflected road.
        for j in range(2 if a > 0 else 1):
            X = end - 0.243 - j * 0.727
            oval(X, 2.427, -r - 0.014, 0.063, 0.018, 0.007, "fff5d5", 7)
    box((a + b) / 2, (lo + hi) / 2, -r - 0.112, b - a + 0.022, hi - lo, 0.074, "343436")
front("Reflection")

# Brick gables and pitched tiled roof over the shop. The rear wing
# continues into the existing long hall behind it.
peak = 9.57
ridge = -4.896
for x, b in [(left, -6.451), (right, 4.403)]:
    if x == left:
        wall((b, -9.736), (x, 0.048), -0.812, pitch, brick)
    else:
        wall((x, -0.281), (b, -9.736), -0.812, pitch, brick)
    face([(x, pitch, -0.281 if x == right else 0.048), (b, pitch, -9.736), ((x + b) / 2, peak, ridge)], brick)
slab(left, 4.416, -1.018, pitch, -9.706, 0.205, brick)
slab(-9.597, left, -0.87, 3.201, -9.654, 0.183, brick)
finish("Brick")
for a, b, z, l in [(left - 0.045, right + 0.16, 0.094, pitch + 0.106), (-6.486, 4.457, -9.894, pitch)]:
    face([(a, l, z), (b, l, z), (4.447, peak, ridge), (-6.395, peak, ridge)], tile)
rod((-6.404, peak, ridge), (4.477, peak, ridge), 0.093, "69493e")
finish("Tile")
for x in [-2.156, 4.204]:
    box(x, 9.473, ridge, 0.496, 1.393, 0.585, "795447")
    box(x, 10.173, ridge, 0.541, 0.067, 0.618, "5d443d")
    for k in range(9):
        box(x, 9.477 + k * 0.074, ridge, 0.507, 0.009, 0.594, "937465")
for z, k in [(-2.611, 7.63), (-5.149, 8.341), (-7.203, 7.713)]:
    box(4.496, k, z, 0.068, 0.341, 0.045, black)
    box(4.496, k, z, 0.077, 0.068, 0.213, black)
for y in [0.401, 2.174, 4.111, 6.216]:
    box(4.435, y, -0.265, 0.145, 0.061, 0.118, "202632")
rod((4.446, -0.219, -0.213), (4.446, 6.589, -0.213), 0.047, ink)
finish("Roof")

# Black service wing and metal doors that meet the loading area on
# the left. The opening banner and parked vans were temporary.
uprights(-9.522, -6.312, -0.628, 3.244, -2.691)
wall((-9.468, -2.687), (-9.649, -9.714), -0.516, 3.181, ink)
slab(-9.639, -6.255, 3.196, 3.305, -6.142, 7.105, lead)
slab(-9.629, -6.214, 3.037, 3.262, -2.598, 0.174, ink)
for x in [-8.807, -7.421]:
    box(x, 1.462, -2.653, 1.346, 2.713, 0.047, "34434d")
    box(x + 0.463, 1.327, -2.585, 0.047, 0.273, 0.069, zinc)
    for i in range(9):
        box(x - 0.601 + 0.15 * i, 1.472, -2.608, 0.013, 2.666, 0.018, black)
    for y in [0.502, 1.515, 2.385]:
        box(x - 0.627, y, -2.586, 0.096, 0.039, 0.046, lead)
box(-6.824, 2.103, -2.555, 0.203, 0.221, 0.044, "d6b461")
face([(-6.913, 2.032, -2.528), (-6.815, 2.184, -2.528), (-6.729, 2.032, -2.528)], ink)
for x in [-6.823, -6.559]:
    box(x, 0.642, 0.169, 0.069, 1.144, 0.347, "81888e")
box(-6.693, 1.059, 0.173, 0.319, 0.353, 0.331, "969ea3")
box(-6.693, 1.123, 0.352, 0.222, 0.035, 0.038, black)
sign("3", -6.693, 1.003, 0.351, 0.061, 0.072, ink)
finish("Wing")

# Number 5 turns away from the higher gable. A shuttered bay over
# the black tile plinth, the inset front door and two white dormers.
width = nextWidth
porch = 10.239
high = 2.913
sill = 0.682
openings = [
    (2.086, 2.966, -0.206, 2.047),
    (5.218, 1.966, sill, 2.047),
    (8.031, 1.731, sill, 2.047),
    (porch, 1.593, -0.147, 2.047),
    (13.251, 2.681, sill, 2.047),
]
start = 0
for x, w, lo, hi in openings:
    a, b = x - w * 0.5, x + w * 0.5
    slab(start, a, -1.053, high, -0.116, 0.231, brick)
    slab(a, b, hi, high, -0.116, 0.231, brick)
    if lo > 0.1:
        slab(a, b, -1.052, lo, -0.116, 0.231, brick)
    start = b
slab(start, width, -1.201, high, -0.116, 0.231, brick)
wall((width, 0), (width, -10.33), -1.026, high, brick)
triangle = [(width, high, -0.017), (width, 5.66, -4.917), (width, high, -10.341)]
face(triangle, brick)
face([(0, 2.903, 0), (6.292, 4.432, 0), (6.292, 2.903, 0)], brick)
slab(0, 5.96, 2.339, 2.903, -0.295, 0.28, brick)
wall((0, -10.372), (width, -10.372), -1.167, high, brick)
nextHouse("BrickSide")
# Close off the triangular gap along the bakery and attach the back.
for a, b in pairwise(
    [
        (4.649, -0.809),
        (4.58, -21.776),
        (6.679, -21.912),
        (6.518, -16.341),
        (9.396, -16.302),
        (9.59, -13.981),
        (15.39, -16.14),
    ]
):
    wall(a, b, -1.127, high, brick)
face(
    [
        (x, high, d)
        for x, d in [
            (4.627, -0.84),
            (4.58, -21.779),
            (6.678, -21.907),
            (6.519, -16.36),
            (9.394, -16.311),
            (9.6, -13.984),
            (15.381, -16.151),
        ]
    ],
    lead,
)
finish("Rear")
for k in range(84):
    x = 0.093 + 0.184 * k
    if 0.597 < x < 3.558 or 9.437 < x < 11.052:
        continue
    for j in range(2):
        box(x, 0.016 - j * 0.184, 0.012, 0.178, 0.177, 0.034, rng.choice(["322729", "413336", "302b2c"]))
for k in range(201):
    x = (k + 0.5) * width / 201
    box(x, 2.144, 0.012, 0.071, 0.184, 0.023, rng.choice(garageBrick))
slab(0.604, 3.575, -0.438, 2.051, -0.213, 0.097, "684938")
for k in range(31):
    u = 0.657 + 0.095 * k
    box(u, 0.943, -0.131, 0.089, 2.172, 0.057, rng.choice(["805543", "88614d", "75513f"]))
box(2.078, 0.917, -0.078, 0.11, 0.152, 0.057, black)
rod((2.067, 0.928, -0.041), (2.176, 0.928, -0.041), 0.017, steel)
slab(0.578, 3.613, -0.834, -0.132, 0.06, 0.579, "7e776c")
for i in range(3):
    x = 4.578 + i * 0.641
    box(x, 1.363, -0.081, 0.628, 1.367, 0.081, "c7c0b9")
    for j in range(5):
        box(x, 1.944 - j * 0.07, -0.027, 0.585, 0.038, 0.058, ivory)
    for j in range(6):
        box(x - 0.251 + j * 0.101, 1.165, -0.026, 0.091, 0.849, 0.023, "d9d4cd")
for x, w, y0, y1 in [(8.031, 1.738, sill, 2.047), (13.251, 2.681, sill, 2.047), (5.633, 0.779, 2.581, 3.461)]:
    box(x, (y0 + y1) / 2, -0.134, w, y1 - y0, 0.117, slate)
    for i in range(10):
        box(
            x + (i - 4.5) * (w - 0.119) / 10,
            (y0 + y1) / 2,
            -0.056,
            (w - 0.132) / 10,
            y1 - y0 - 0.144,
            0.028,
            rng.choice(["9aa0a2", "acb0af", "a3a2a3"]),
        )
    for s in [-0.5, 0, 0.5]:
        box(x + s * (w - 0.036), (y0 + y1) / 2, -0.003, 0.057, y1 - y0, 0.113, ivory)
    for y in [y0 + 0.032, y1 - 0.032]:
        box(x, y, 0.002, w, 0.067, 0.117, white)
    box(x, y0 - 0.03, 0.034, w + 0.125, 0.057, 0.238, zinc)
    if y0 > 2:
        box(x, (y0 + y1) / 2, 0.043, w - 0.11, y1 - y0 - 0.126, 0.039, "596064")
        continue
    for s in [-1, 1]:
        a = x + s * (w * 0.5 + 0.296)
        box(a, (y0 + y1) * 0.5, 0.075, 0.531, y1 - y0, 0.056, "d9d2cd")
        for j in range(6):
            box(a, y1 - 0.079 - j * 0.057, 0.125, 0.489, 0.031, 0.071, white)
for x in [9.47, 11.012]:
    box(x, 1.023, -0.503, 0.049, 2.184, 1.06, brick)
box(porch, 1.022, -1.037, 1.609, 2.163, 0.041, "be8167")
box(porch, 0.99, -0.987, 1, 1.976, 0.093, "e6ddd4")
box(porch, 1.267, -0.931, 0.688, 0.922, 0.054, "505a63")
box(porch, 0.581, -0.926, 0.359, 0.049, 0.043, black)
slab(9.444, 11.046, -1.046, -0.091, -0.312, 1.516, "9d624c")
slab(9.388, 11.113, -1.083, -0.142, 0.497, 0.165, zinc)
box(11.223, 1.602, 0.047, 0.142, 0.159, 0.059, ivory)
sign("5", 11.223, 1.612, 0.079, 0.077, 0.111, ink)
nextHouse("Garage")


def nextRoof(points):
    i = len(vertices)
    face(points, "70554d")
    move(i, 4.64, 0, -0.8, bend)


nextRoof([(6.12, high, 0.049), (width + 0.059, high, 0.049), (width + 0.059, 5.683, -4.917), (6.12, 5.683, -4.917)])
nextRoof(
    [(6.12, 5.683, -4.917), (width + 0.059, 5.683, -4.917), (width + 0.059, high, -10.395), (6.12, high, -10.395)]
)
nextRoof([(0, high, 0.068), (6.258, 4.467, 0.068), (6.258, 4.467, -9.873), (0, high, -9.873)])
finish("NextRoof")
face([(6.12, high, 0.019), (6.12, 5.66, -4.92), (6.12, high, -10.323)], brick)
for u in [8.018, 13.246]:
    box(u, 3.799, -0.963, 1.571, 1.348, 1.67, "dbd7d1")
    box(u, 3.791, -0.093, 1.334, 1.046, 0.058, "55585c")
    box(u, 3.843, -0.048, 0.049, 1.162, 0.039, white)
    box(u, 4.493, -0.998, 1.719, 0.105, 1.902, white)
box(11.035, 2.923, 0.053, 9.626, 0.249, 0.143, "e3e1da")
rod((0.038, high, 0.057), (6.34, 4.45, 0.057), 0.059, zinc)
rod((0.177, -0.401, 0.037), (0.177, high, 0.037), 0.049, steel)
box(15.469, 5.514, -4.894, 0.467, 1.53, 0.633, brick)
box(15.469, 6.273, -4.894, 0.516, 0.12, 0.756, lead)
nextHouse("Dormers")

# Local pavement heights relative to the shop sample in millimetres.
# Columns and rows start at -16 m and advance by 2 m.
levels = (
    (93, 66, 38, -3, -45, -87, -129, -171, -212, -250, -288, -326, -364, -402, -439, -477, -515, -553, -591),
    (116, 89, 56, 14, -28, -70, -109, -147, -185, -223, -261, -299, -337, -374, -412, -450, -488, -526, -564),
    (139, 112, 73, 31, -7, -44, -82, -120, -158, -196, -234, -271, -309, -347, -385, -423, -461, -498, -536),
    (158, 133, 96, 59, 21, -17, -55, -93, -131, -168, -206, -244, -282, -320, -358, -395, -433, -471, -511),
    (183, 153, 118, 84, 48, 10, -28, -65, -103, -141, -179, -217, -255, -292, -330, -368, -406, -444, -487),
    (208, 173, 138, 104, 69, 34, 0, -38, -76, -114, -152, -190, -227, -265, -303, -341, -379, -417, -462),
    (228, 193, 158, 124, 89, 54, 20, -15, -50, -87, -124, -162, -200, -238, -276, -314, -351, -393, -438),
    (248, 213, 178, 143, 109, 74, 39, 5, -30, -65, -99, -135, -173, -211, -248, -286, -324, -369, -414),
    (267, 233, 198, 163, 129, 94, 59, 25, -10, -45, -79, -114, -149, -183, -221, -259, -300, -345, -387),
    (287, 253, 218, 183, 149, 114, 79, 45, 10, -25, -59, -94, -129, -163, -198, -233, -268, -305, -341),
    (307, 273, 238, 203, 169, 134, 99, 65, 30, -5, -39, -74, -109, -141, -169, -198, -230, -263, -296),
    (327, 293, 258, 223, 189, 154, 119, 85, 50, 15, -20, -48, -77, -105, -133, -164, -196, -228, -261),
    (347, 313, 278, 243, 208, 174, 139, 104, 73, 44, 16, -13, -41, -69, -98, -130, -162, -194, -226),
    (367, 332, 298, 263, 228, 194, 165, 137, 108, 80, 51, 23, -5, -34, -64, -96, -128, -160, -192),
    (387, 352, 318, 286, 258, 229, 201, 172, 144, 116, 87, 59, 30, 2, -30, -62, -94, -126, -158),
    (407, 378, 350, 322, 293, 265, 236, 208, 180, 151, 123, 94, 66, 36, 4, -28, -60, -92, -124),
    (442, 414, 386, 357, 329, 301, 272, 244, 215, 187, 159, 130, 102, 70, 38, 6, -26, -58, -90),
)


def level(x, d):
    a, b = min(17.999, max(0, (x + 16) / 2)), min(15.999, max(0, (d + 16) / 2))
    u, v = int(a), int(b)

    def row(j):
        return levels[j][u] * (1 - a + u) + levels[j][u + 1] * (a - u)

    return (row(v) * (1 - b + v) + row(v + 1) * (b - v)) * 0.001


def paved(x0, x1, d0, d1, e0, e1, c, h=0.026):
    n, m = ceil((x1 - x0) / 1.07), ceil(max(d1 - d0, e1 - e0) / 1.073)
    for j in range(n):
        for k in range(m):
            points = []
            for a, b in [(0, 0), (0, 1), (1, 1), (1, 0)]:
                t = (j + a) / n
                x = x0 + (x1 - x0) * t
                z = d0 * (1 - t) + e0 * t + ((d1 - d0) * (1 - t) + (e1 - e0) * t) * (k + b) / m
                points.append((x, level(x, z) + h, z))
            add(points, [(0, 1, 2), (2, 3, 0)], c)


# Apron follows the bend of the kerb. Dedicate the last strip to the
# concrete edge and leave a broken black cobble course at number 5.
kerb = [
    (-13.372, 16.078),
    (-11.56, 14.23),
    (-9.8, 12.57),
    (-7.95, 11),
    (-6.03, 9.52),
    (-4.06, 8.13),
    (-2.02, 6.84),
    (0.1, 5.67),
    (1.71, 4.86),
    (3.55, 3.99),
    (4.452, 3.565),
]
for (x, d), (u, z) in pairwise(kerb):
    paved(x, u, -2.729, d - 0.261, -2.729, z - 0.261, "5c6166")
    paved(x, u, d - 0.261, d, z - 0.261, z, "a19991", 0.035)
paved(-12.343, -9.499, -9.713, -2.729, -9.713, -2.729, "656464")
paved(4.452, 19.239, -0.781, 3.565, -6.576, -3.397, "878479")
finish("Forecourt")
# Laying joints and the narrow pale strip outside the shutters.
for j in range(91):
    x = 4.62 + j * 0.16
    d = -0.781 - 0.39 * (x - 4.64)
    box(x, level(x, d + 0.298) + 0.041, d + 0.298, 0.153, 0.029, 0.596, "b9b6aa")
for j in range(8):
    x = 4.448
    d = 3.274 - 0.369 * j
    u = 18.967
    z = -3.428 - 0.369 * j
    paved(x, u, d, d + 0.014, z, z + 0.014, "686454", 0.035)
# Worn, staggered paving joints. Match each row to the terrain
# instead of overlapping the sloping kerb outside the garage.
for j in range(8):
    for k in range(46):
        x = 4.517 + k * 0.312 + (j % 2) * 0.156
        d = 3.274 - 0.46161 * (x - 4.448) - 0.369 * j
        paved(x, x + 0.012, d + 0.02, d + 0.369, d + 0.014, d + 0.363, "635f54", 0.034)
for j in range(7):
    x = -1.195 + j * 0.042
    d = 6.041
    box(x, level(x, d) + 0.04, d, 0.033, 0.021, 0.205, lead)
finish("Footway")

# The shallow wheel rack sits between the two openings. Keep the two
# removable white markers on the right, clear of the second threshold.
for x, d in [(4.181, 0.358), (4.177, 3.416)]:
    y = level(x, d) + 0.03
    box(x, y + 0.046, d, 0.298, 0.128, 0.35, "565759")
    turned(x, y + 0.111, d, [(0, 0.045), (1.088, 0.042), (1.111, 0.026)], white, 9)
    for v in [0.261, 0.893]:
        turned(x, y + v, d, [(0, 0.046), (0.216, 0.046)], "ad3738", 10)
for x in [-0.621, -0.218, 0.174, 0.555, 0.936]:
    d = 0.347 - 0.031 * x
    y = level(x, d)
    for u in [x - 0.043, x + 0.043]:
        points = [(u, y + 0.062, d - 0.149), (u, y + 0.261, d - 0.145)]
        for j in range(8):
            points.append((u, y + 0.257 + 0.133 * sin(pi * j / 7), d - 0.146 * cos(pi * j / 7)))
        points.append((u, y + 0.065, d + 0.146))
        for a, b in pairwise(points):
            rod(a, b, 0.012, ink, 7)
for z in [0.21, 0.478]:
    rod((-0.748, 0.076, z), (0.987, 0.046, z - 0.043), 0.02, ink)
finish("Rack")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Gielis.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
