"""Brasserie De Abdijmolen, Abdij van Park 4 and the adjoining Sint-Janspoort.
blender -b --factory-startup --python cities/leuven/bake/abdijmolen.py
"""

import sys
from itertools import pairwise
from math import cos, pi, sin, sqrt
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

sand, cream, limestone, granite = "d1bda3", "f1e4c9", "c4b8a7", "887f76"
brick, red, slate = "ac654b", "964e3a", "57545a"
iron, white, pewter, blue, glass = "332f2c", "ddd4c3", "867e77", "79838c", "43545c"
oak, dark, walnut = "946749", "342d27", "614634"
door, arcade, ridge = -7.43, [-7.516, -5.075, -2.634], 2.88
left, right, path = -17.63, -8.89, 4.17


def slab(x0, x1, y0, y1, z0, z1, col):
    box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, col)


def section(points, z, w, tone):
    # A closed prism between the front and back edges of an arch or a roof.
    n = len(points)
    add(
        [(x, y, p) for p in (z - w, z) for x, y in points],
        [list(reversed(range(n))), list(range(n, n * 2))]
        + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)],
        tone,
    )


def arch(x, y, z, rx, ry, r, depth, palette, cap=None):
    # Radial joints remain visible between the limestone voussoirs.
    for i in range(19):
        pts = [
            (x + (rx + b) * cos(t * pi / 19), y + (ry + b) * sin(t * pi / 19))
            for b, t in [(0, i + 1), (0, i), (r, i), (r, i + 1)]
        ]
        section(pts, z, depth, palette[(i * 7) % len(palette)])
        if cap:
            section([(x, y), pts[1], pts[0]], z - 0.083, depth, cap)


def surround(x, y, w, h, z, t, col):
    for k in [-1, 1]:
        box(x + k * w / 2, y, z, t, h + t, t, col)
        box(x, y + k * h / 2, z, w - t, t, t, col)


def band(x0, x1, z, y, h=0.128):
    n = max(1, int((x1 - x0) / 0.781))
    for k in range(n):
        w = (x1 - x0) / n
        box(x0 + (k + 0.5) * w, y, z, w - 0.003, h, 0.042, [sand, limestone, white, sand, limestone][k % 5])


def window(x, y, z, w, h, panes=2, shutters=False):
    box(x, y, z + 0.03, w, h, 0.064, glass)
    surround(x, y, w, h, z + 0.066, 0.102, sand)
    for k in range(1, panes):
        box(x + (k / panes - 0.5) * w, y, z + 0.079, 0.053, h, 0.058, cream)
    for k in range(1, 5):
        thick = 0.068 if k == 3 else 0.018
        box(x, y + (k / 5 - 0.5) * h, z + 0.087, w, thick, 0.052, white)
    for k in range(1, 2 * panes, 2):
        box(x + (k / (panes * 2) - 0.5) * w, y, z + 0.074, 0.013, h, 0.023, pewter)
    box(x, y - h / 2 - 0.037, z + 0.102, w + 0.24, 0.112, 0.187, limestone)
    if shutters:
        for k in [-1, 1]:
            q = x + k * (w * 0.748 + 0.067)
            for i in range(4):
                box(q + (i - 1.5) * w / 8, y - h * 0.2, z + 0.063, w / 8 - 0.005, h * 0.593, 0.09, "969ea0")
            for j in [-1, 1]:
                box(q, y - h * 0.2 + j * h * 0.213, z + 0.128, w * 0.463, 0.036, 0.034, pewter)


def tie(x, y, z):
    box(x, y, z, 0.035, 0.965, 0.042, iron)
    box(x, y, z + 0.034, 0.089, 0.147, 0.036, iron)
    rod((x, y, z + 0.039), (x, y, z + 0.094), 0.031, pewter)


# The opening is in the first of three arches under the low eaves.
# A shaded room behind the transparent panes terminates at the pond wall.
slab(-9.01, -1.24, -0.77, 4.19, -9.76, -5.05, brick)
slab(-9.01, -1.24, 3.494, 4.19, -5.05, 0.001, brick)
slab(-9.01, -8.676, -0.77, 3.519, -5.065, -0.015, red)
slab(-1.24, 7.00, -0.77, 4.745, -9.907, 0.019, red)
section([(-1.24, 4.745), (7, 4.745), (ridge, 10.481)], 0.019, 9.926, red)
slab(7, 12.98, -0.77, 4.351, -9.79, 0.402, brick)
# Wedges above the arches join the rectangular masonry above.
for x in arcade:
    for i in range(16):
        a, b = i * pi / 16, (i + 1) * pi / 16
        p, q = [(x + 1.104 * cos(t), 2.544 + 0.787 * sin(t)) for t in (b, a)]
        section([p, q, (q[0], 3.506), (p[0], 3.506)], 0.014, 0.612, red)
for a, b in [(-8.898, -8.62), (-6.412, -6.179), (-3.971, -3.738), (-1.53, -1.24)]:
    slab(a, b, 2.528, 3.506, -0.597, 0.014, red)
# Gatehouse. The adjoining wings stop at the two abutting tile walls.
slab(left, right, -0.77, 5.46, -13.351, -0.163, brick)
slab(left, right, -0.77, 5.46, 8.503, 13.114, red)
slab(left, right, 3.888, 9.96, -0.164, 8.504, brick)
for a, b in [(-0.164, 2.361), (5.979, 8.504)]:
    slab(left, right, -0.77, 3.89, a, b, brick)
for z in [13.114, -0.142]:
    section([(left, 5.46), (right, 5.46), (-13.26, 7.967)], z, 4.63 if z > 10 else 13.21, red)
save("Abdijmolen_Brick")

for x in arcade:
    arch(x, 2.544, 0.104, 1.065, 0.732, 0.142, 0.732, [cream, sand, white, limestone])
    arch(x, 2.544, 0.139, 1.052, 0.713, 0.029, 0.126, [limestone])
for x in [-8.751, -6.296, -3.854, -1.414]:
    slab(x - 0.145, x + 0.145, -0.31, 2.574, -0.558, 0.095, limestone)
    for j in range(9):
        box(x, 0.33 + j * 0.242, -0.23, 0.316, 0.238, 0.732, [sand, limestone, white, sand][j % 4])
    for y, w, h in [(0.219, 0.389, 0.262), (0.428, 0.346, 0.092), (2.421, 0.36, 0.076), (2.501, 0.43, 0.09)]:
        box(x, y, -0.245, w, h, 0.875, limestone)
    tie(x, 3.213, 0.123)
band(-8.915, -1.274, 0.027, 3.601)
save("Abdijmolen_Arches")

# Set the front leaf back in its arch. The 96 cm clear width comes
# from Visit Leuven. The narrow sidelight is on the menu board side.
for x in arcade:
    box(x, 1.341, -0.414, 2.154, 2.419, 0.026, "98b4bd")
    for j in range(12):
        points = [(x, 2.548)] + [(x + 1.078 * cos(k * pi / 12), 2.548 + 0.773 * sin(k * pi / 12)) for k in [j, j + 1]]
        add([(a, b, -0.414) for a, b in points], [(0, 1, 2)], "98b4bd")
save("Abdijmolen_Screen")
for x in arcade:
    arch(x, 2.544, -0.351, 1.009, 0.678, 0.075, 0.103, [dark])
    for dx in [-1.03, 1.03]:
        box(x + dx, 1.36, -0.372, 0.087, 2.452, 0.138, iron)
    for y in [0.174, 2.417]:
        box(x, y, -0.371, 2.088, 0.086, 0.117, iron)
    for k in [-1, 1]:
        box(x + k * 0.548, 1.366, -0.445, 0.012, 2.112, 0.022, "a7b3b2")
    # The cobbles fall 3 cm across the doorway. Rake the sill to
    # their slope instead of carrying a level step across the leaf.
    if x == arcade[0]:
        box(x, 0.11, -0.212, 2.184, 0.161, 0.605, granite, -0.0313)
    else:
        box(x, 0.128, -0.212, 2.184, 0.157, 0.605, granite)
    box(x, 1.815, -4.953, 1.737, 2.242, 0.168, glass)
    surround(x, 1.801, 1.74, 2.295, -4.849, 0.066, white)
    for dx in [-0.502, 0, 0.502]:
        box(x + dx, 1.805, -4.841, 0.057, 2.22, 0.075, white)
    box(x, 2.216, -4.824, 1.658, 0.06, 0.085, white)
slab(-8.729, -1.239, -0.48, 0.18, -5.069, -0.189, granite)
slab(-8.729, -1.239, 3.331, 3.53, -5.069, -0.159, walnut)
for i in range(14):
    box(-8.604 + i * 0.545, 3.289, -2.913, 0.094, 0.145, 4.766, oak)
# Dining room backdrop. Timber mill gearing stands just inside the
# brickwork, with a lowered counter, crockery and a framed glazed door.
box(door, 0.212, -1.035, 1.212, 0.013, 1.041, "554236")
for j in range(7):
    box(door, 0.220, -0.65 - j * 0.129, 1.167, 0.004, 0.014, oak)
box(-6.19, 1.702, -3.091, 0.191, 3.012, 0.202, walnut)
box(-6.19, 2.964, -2.445, 0.171, 0.187, 4.192, walnut)
box(-6.19, 0.449, -3.091, 0.28, 0.623, 0.278, granite)
for j in range(32):
    a, b = j * pi / 16, (j + 1) * pi / 16
    section(
        [(-6.542 + r * cos(t), 1.987 + r * sin(t)) for r, t in [(0.569, a), (0.712, a), (0.712, b), (0.569, b)]],
        -3.007,
        0.184,
        [oak, "a97952"][j % 2],
    )
    if j % 4 == 0:
        rod((-6.542, 1.987, -3.08), (-6.542 + 0.617 * cos(a), 1.987 + 0.617 * sin(a), -3.08), 0.049, walnut, 6)
rod((-6.542, 1.987, -3.423), (-6.542, 1.987, -2.932), 0.116, iron, 14)
box(-7.117, 0.701, -3.67, 1.954, 1.008, 0.673, walnut)
box(-7.117, 1.216, -3.67, 2.074, 0.095, 0.792, oak)
for i in range(13):
    box(-7.998 + i * 0.147, 0.693, -3.33, 0.122, 0.922, 0.027, oak)
for i in range(3):
    turned(-7.896 + i * 0.231, 1.258, -3.441, [(0, 0.093), (0.063, 0.107), (0.071, 0.077), (0.116, 0.104)], cream, 9)
for i in range(10):
    box(-8.504 + i * 0.762, 0.193, -2.635, 0.753, 0.018, 4.732, ["92745d", "967861", "8a7057"][i % 3])
save("Abdijmolen_Joinery")
for k in [-1, 1]:
    box(door + k * 0.511, 1.307, -0.314, 0.062, 2.262, 0.088, iron)
for y in [0.261, 0.342, 2.339]:
    box(door, y, -0.32, 0.972, 0.068, 0.084, iron)
for y in [1.029, 1.515]:
    rod((door + 0.416, y, -0.335), (door + 0.416, y, -0.184), 0.019, pewter)
rod((door + 0.416, 0.956, -0.184), (door + 0.416, 1.589, -0.184), 0.018, "d8c6a9")
box(door - 0.371, 2.026, -0.289, 0.149, 0.158, 0.016, "557065")
sign("4", door - 0.371, 2.025, -0.278, 0.076, 0.114, cream)
save("Abdijmolen_Door")

# Service gable. The two higher shutter doors are directly under the
# hoist and vertically aligned with the pale ground floor loading door.
for y in [0.413, 0.765, 1.417, 2.229, 3.091, 3.899, 4.706, 5.516, 6.331, 7.146, 7.956, 8.771, 9.582]:
    inset = max(y - 4.744, 0) * 4.12 / 5.736 + 0.021
    band(-1.24 + inset, 7 - inset, 0.031, y, 0.119)
    if y < 4.2:
        band(7, 12.98, 0.412, y, 0.127)
slab(-1.24, 7, -0.63, 0.547, 0.042, 0.085, granite)
slab(7, 12.98, -0.63, 0.547, 0.418, 0.47, granite)
for x in [-0.62, 0.789, 2.88, 4.992, 6.435]:
    tie(x, 2.931, 0.097)
for x in [7.651, 11.944]:
    tie(x, 3.047, 0.488)
window(0.446, 2.032, 0.053, 0.649, 0.944)
window(9.957, 1.966, 0.435, 1.326, 1.957, 2, True)
for x in [0.676, 5.084]:
    arch(x, 5.419, 0.103, 0.371, 0.244, 0.124, 0.091, [cream, sand, white], dark)
    box(x, 5.013, 0.064, 0.725, 0.833, 0.082, dark)
    for k in [-1, 1]:
        box(x + k * 0.415, 5.013, 0.133, 0.122, 0.831, 0.098, sand)
    if x < 1:
        for dx in [-0.124, 0.124]:
            box(x + dx, 5.134, 0.135, 0.031, 1.023, 0.038, white)
        box(x, 5.069, 0.138, 0.72, 0.035, 0.045, white)
for bottom, top, w, h in [(-0.172, 1.889, 1.027, 0.503), (3.174, 5.245, 0.591, 0.351), (7.186, 8.37, 0.492, 0.337)]:
    arch(ridge, top, 0.157, w, h, 0.157, 0.18, [limestone, sand, white])
    arch(ridge, top, 0.199, w - 0.02, h - 0.012, 0.067, 0.088, [granite])
    for k in [-1, 1]:
        box(ridge + k * (w + 0.07), (bottom + top) * 0.5, 0.115, 0.156, top - bottom, 0.129, sand)
    box(ridge, bottom + 0.029, 0.127, w * 2 + 0.272, 0.093, 0.198, granite)
    for i in range(13):
        t = (i - 6) / 6.5
        h1 = top + h * sqrt(1 - t * t) - bottom
        box(
            ridge + w * t,
            bottom + h1 * 0.5,
            0.087,
            2 * w / 13 - 0.007,
            h1,
            0.081,
            ["939a9b", "9fa6a5", "8d9496"][i % 3],
        )
    for side in [-1, 1]:
        for y in [bottom + 0.262, top - 0.161]:
            box(ridge + side * w * 0.847, y, 0.152, 0.168 * w, 0.041, 0.045, iron)
    box(ridge, top + h + 0.134, 0.184, 0.223, 0.201, 0.12, limestone)
box(ridge + 0.732, 1.016, 0.172, 0.051, 0.172, 0.035, iron)
box(ridge + 0.694, 1.054, 0.211, 0.12, 0.028, 0.032, dark)
box(4.556, 1.541, 0.11, 0.522, 0.32, 0.052, iron)
sign("Watermolen", 4.556, 1.558, 0.143, 0.43, 0.057, cream)
box(ridge, 9.762, 0.696, 0.148, 0.165, 1.512, walnut)
rod((ridge, 9.106, 0.054), (ridge, 9.679, 1.219), 0.069, walnut)
rod((ridge - 0.063, 9.612, 1.306), (ridge + 0.063, 9.612, 1.306), 0.113, iron, 14)
rod((ridge, 9.594, 1.392), (ridge, 8.879, 1.392), 0.012, walnut)
oval(ridge, 8.83, 1.392, 0.057, 0.085, 0.064, iron)
save("Abdijmolen_Gable")

# Annular gritstone, dressed with radiating grooves and an iron eye.
for i in range(48):
    a, b = i * pi / 24, (i + 1) * pi / 24
    points = [(-0.104 + r * cos(t), 0.798 + r * sin(t)) for r, t in [(0.107, a), (0.791, a), (0.791, b), (0.107, b)]]
    section(points, 0.467, 0.326, ["80736a", "736860", "88786b", "70645b", "796a5d"][i % 5])
    if i % 2 == 0:
        rod(
            (-0.104 + 0.165 * cos(a), 0.798 + 0.165 * sin(a), 0.468),
            (-0.104 + 0.721 * cos(a + 0.089), 0.798 + 0.721 * sin(a + 0.089), 0.468),
            0.007,
            "604f48",
            5,
        )
for k in [-1, 1]:
    box(-0.104 + k * 0.124, 0.798, 0.473, 0.173, 0.089, 0.026, iron)
save("Abdijmolen_Millstone")


# The mill roof turns through a right angle over the tall loading door.
# Clip the lower slopes at the gable, keeping the cross ridge continuous.
def wing(a, b, h, z0, z1):
    mid = (z0 + z1) / 2
    for z in [z0, z1]:
        add([(a, h, z), (b, h, z), (b, h + 3.45, mid), (a, h + 3.45, mid)], [(0, 1, 2, 3)], slate)
    rod((a, h + 3.462, mid), (b, h + 3.462, mid), 0.082, pewter)
    start = len(vertices)
    section([(-z1, h), (-z0, h), (-mid, h + 3.45)], 0, 0.211, slate)
    move(start, b, 0, 0, pi / 2)


wing(-9.243, 1.30, 4.173, -9.873, 0.253)
wing(4.421, 13.136, 4.334, -10.07, 0.624)
for x in [-1.359, 7.119]:
    add(
        [(x, 4.663, 0.006), (ridge, 10.502, 0.006), (ridge, 10.502, -9.957), (x, 4.663, -9.957)], [(0, 1, 2, 3)], slate
    )
for a, b in [(-13.406, 0.24), (8.064, 13.093)]:
    section([(left - 0.19, 5.379), (right + 0.19, 5.379), (-13.26, 7.977)], b, b - a, slate)

# Square hipped lantern roof, with a second smaller pitch and weathercock.
profile = [
    (9.926, 4.677),
    (10.276, 4.35),
    (11.421, 3.319),
    (11.512, 3.422),
    (11.71, 2.25),
    (13.016, 1.268),
    (13.731, 0.446),
    (13.937, 0.194),
]
for (h, a), (y, b) in pairwise(profile):
    for k in range(4):
        start = len(vertices)
        add([(-a, h, a), (a, h, a), (b, y, b), (-b, y, b)], [(0, 1, 2, 3)], slate)
        rod((-a, h, a), (-b, y, b), 0.046, pewter)
        move(start, -13.26, 0, path, k * pi / 2)
save("Abdijmolen_Tile")

for x in [-1.236, 6.996]:
    rod((x, 4.73, 0.039), (ridge, 10.485, 0.039), 0.064, limestone)
box(ridge, 10.475, -0.014, 0.263, 0.102, 0.23, white)
for x in [-1.237, 6.997]:
    rod((x, 4.756, -9.942), (ridge, 10.475, -9.942), 0.061, limestone)
for a, b, y, z in [(-8.99, -1.23, 4.169, 0.234), (7.005, 13.107, 4.326, 0.62)]:
    box((a + b) * 0.5, y - 0.093, z - 0.133, b - a, 0.132, 0.262, sand)
    rod((a, y, z), (b, y, z), 0.081, pewter)
    rod((a + 0.105, y, z), (a + 0.105, -0.229, z), 0.063, pewter)
    for k in range(4):
        turned(a + 0.105, 0.558 + k * 1.058, z, [(0, 0.084), (0.035, 0.084)], granite, 9)
# Pond side, including the windows under the gable and kitchen chimney.
for x in [-7.812, -5.118, -2.324, 0.945, 2.88, 4.815, 8.645, 11.413]:
    start = len(vertices)
    window(0, 1.674, 0.01, 1.014, 1.724)
    if abs(x - ridge) < 2:
        window(0, 4.317, 0, 0.96, 1.052)
    if x == ridge:
        window(0, 7.265, 0, 1.027, 1.18)
    move(start, x, 0, -9.76 if x < -1.24 else -9.907 if x < 7 else -9.79, pi)
start = len(vertices)
for x in [2.156, 4.915, 7.674]:
    window(x, 1.729, 0.006, 1.047, 1.515)
    if x == 4.915:
        window(x, 4.917, 0.171, 0.813, 1.032)
move(start, 12.98, 0, 0, pi / 2)
box(10.932, 7.367, -4.917, 0.793, 1.902, 0.732, brick)
box(10.932, 8.279, -4.917, 0.935, 0.155, 0.843, pewter)
turned(-13.26, 13.933, path, [(0, 0.245), (0.129, 0.263), (0.484, 0.126), (0.891, 0.059)], pewter)
oval(-13.26, 14.894, path, 0.138, 0.133, 0.138, "b69c69")
rod((-13.26, 14.794, path), (-13.26, 15.92, path), 0.027, iron)
box(-13.26, 15.424, path, 0.058, 0.048, 0.81, iron)
box(-13.26, 15.523, path + 0.281, 0.047, 0.186, 0.265, "806742")
save("Abdijmolen_Wings")

# Both portals have a recessed blue-grey fanlight and paired pilasters.
for u, turn in [(left, -pi / 2), (right, pi / 2)]:
    start = len(vertices)
    for side in [-1, 1]:
        x = side * 3.077
        slab(min(side * 1.798, side * 4.299), max(side * 1.798, side * 4.299), -0.68, 0.915, 0.005, 0.153, granite)
        for t in [1.894, 2.302, 3.728, 4.16]:
            width = 0.219 if t == 1.894 else 0.311
            box(side * t, 3.083, 0.113, width, 4.787, 0.226, sand)
            box(side * t, 3.102, 0.238, width * 0.482, 4.577, 0.099, white)
            for y, w, h in [
                (0.824, width + 0.287, 0.731),
                (1.256, width + 0.356, 0.149),
                (1.37, width + 0.17, 0.128),
                (5.292, width + 0.168, 0.126),
                (5.417, width + 0.293, 0.153),
            ]:
                box(side * t, y, 0.184, w, h, 0.342, limestone)
        for t in [1.342, 2.779, 4.108]:
            box(side * t, 7.895, 0.049, 0.223, 3.972, 0.127, sand)
        window(x, 7.684, 0.066, 1.067, 1.811, 2)
        box(x, 8.774, 0.104, 1.49, 0.18, 0.218, white)
        box(x, 6.59, 0.131, 1.45, 0.161, 0.233, limestone)
        turned(
            side * 1.705,
            0.055,
            0.407,
            [(0, 0.123), (0.398, 0.193), (0.786, 0.129), (0.887, 0.077), (0.902, 0.026)],
            limestone,
            10,
        )
    # The semicircle is glazed above the public passage.
    arch(0, 3.592, 0.197, 1.788, 1.505, 0.202, 0.193, [cream, white, sand, limestone], "56636b")
    arch(0, 3.592, 0.252, 1.781, 1.501, 0.067, 0.105, [granite])
    for dx in [-1.144, -0.576, 0, 0.576, 1.144]:
        high = 1.485 * sqrt(1 - (dx / 1.777) ** 2)
        box(dx, 3.588 + high * 0.5, 0.135, 0.041, high, 0.067, "39474e")
    box(0, 3.729, 0.022, 3.687, 0.284, 0.377, "39474e")
    for side in [-1, 1]:
        box(side * 1.831, 2.061, 0.132, 0.152, 3.162, 0.166, sand)
        box(side * 1.865, 3.59, 0.163, 0.285, 0.178, 0.317, cream)
        box(side * 2.881, 5.939, 0.141, 0.656, 0.528, 0.228, limestone)
    for h, w, d in [
        (5.424, 0.129, 0.288),
        (5.563, 0.169, 0.36),
        (5.731, 0.131, 0.291),
        (6.172, 0.092, 0.331),
        (9.696, 0.189, 0.29),
        (9.878, 0.222, 0.411),
    ]:
        box(0, h, 0.101, 8.79, w, d, sand if h < 5.7 else white)
    # Stone niche, curved cornice and carved scrolls above the arch.
    box(0, 7.225, 0.112, 2.042, 2.048, 0.173, limestone)
    arch(0, 7.826, 0.252, 0.732, 0.672, 0.175, 0.162, [sand, cream], granite)
    box(0, 7.211, 0.219, 1.449, 1.235, 0.078, granite)
    for side in [-1, 1]:
        box(side * 0.831, 7.233, 0.232, 0.203, 1.24, 0.206, cream)
        oval(side * 0.853, 8.671, 0.221, 0.199, 0.225, 0.129, sand)
        rod((side * 1.002, 8.771, 0.211), (0, 9.188, 0.211), 0.086, white)
    box(0, 6.494, 0.251, 2.148, 0.201, 0.397, cream)
    oval(0, 7.781, 0.309, 0.165, 0.188, 0.143, white)
    turned(0, 6.643, 0.303, [(0, 0.336), (0.425, 0.238), (0.83, 0.241), (0.934, 0.126)], sand, 10)
    box(0, 10.367, 0.223, 1.316, 0.856, 0.087, slate)
    window(0, 10.378, 0.285, 0.684, 0.493)
    section([(-0.782, 10.784), (0.782, 10.784), (0, 11.163)], 0.435, 0.778, pewter)
    move(start, u, 0, path, turn)
# The outer wings are lower and continue the horizontal pale courses.
for x, angle in [(left, -pi / 2), (right, pi / 2)]:
    start = len(vertices)
    for a, b in [(-13.34, -0.16), (8.504, 13.086)]:
        lo, hi = (a, b) if x == left else (-b, -a)
        for t in range(6):
            band(lo, hi, 0.014, 0.696 + t * 0.813, 0.113)
        for t in range(int((hi - lo) / 2.473)):
            u = lo + (hi - lo) * (t + 0.5) / int((hi - lo) / 2.473)
            window(u, 1.761, 0.028, 0.907, 1.766)
            tie(u - 0.884, 3.198, 0.078)
        box((lo + hi) / 2, 5.281, 0.104, hi - lo, 0.149, 0.27, limestone)
    move(start, x, 0, 0, angle)
save("Abdijmolen_Gate")

# Timber joists above the through walk. The whitewashed returns continue
# down to a dark plinth below the notice boards on the restaurant side.
for d in [2.364, 5.976]:
    box(-13.26, 1.927, d, 8.765, 4.012, 0.067, white)
    box(-13.26, 0.422, d, 8.804, 1.008, 0.112, granite)
for i in range(26):
    box(-17.478 + i * 0.338, 3.875, path, 0.332, 0.094, 3.634, [walnut, oak, "785337"][i % 3])
for d in [2.59, 3.203, 3.829, 4.511, 5.137, 5.75]:
    box(-13.26, 3.754, d, 8.734, 0.152, 0.113, walnut)
for u in [-17.331, -15.332, -13.26, -11.188, -9.189]:
    box(u, 3.586, path, 0.269, 0.213, 3.66, dark)
    for z in [2.517, 5.823]:
        box(u, 3.361, z, 0.309, 0.245, 0.31, limestone)
box(-15.909, 1.547, 2.429, 1.098, 2.348, 0.065, "979992")
surround(-15.909, 1.552, 1.109, 2.361, 2.465, 0.079, sand)
for x in [-9.785, -10.29]:
    box(x, 2.036, 2.434, 0.486, 1.202, 0.081, pewter)
    box(x, 2.036, 2.492, 0.453, 1.153, 0.049, cream)
    box(x, 2.574, 2.519, 0.428, 0.059, 0.012, "7d3026")
    for j in range(13):
        box(x, 2.421 - j * 0.051, 2.518, 0.356 if j % 4 else 0.271, 0.013, 0.012, granite)
    box(x, 1.628, 2.518, 0.297, 0.184, 0.014, limestone)
for k in [-1, 1]:
    box(-15.909 + k * 0.436, 1.553, 2.481, 0.046, 2.292, 0.035, "737572")
box(-15.582, 1.452, 2.503, 0.138, 0.036, 0.067, iron)
for u in [-17.172, -15.913, -14.654, -13.395, -12.136, -10.877, -9.618]:
    box(u, 0.813, 5.878, 0.116, 1.068, 0.108, oak)
for y in [0.553, 1.297]:
    box(-13.396, y, 5.871, 7.682, 0.072, 0.113, walnut)
for i in range(36):
    box(-17.141 + i * 0.213, 0.925, 5.881, 0.033, 0.69, 0.038, oak)
save("Abdijmolen_Joists")

# Two chalkboards next to the stone guard. No full-width shop fascia.
for v, word in [(1.812, "OPEN"), (1.307, "MENU")]:
    start = len(vertices)
    box(0, 0.851, 0, 0.473, 1.457, 0.114, oak)
    box(0, 0.807, 0.057, 0.414, 1.039, 0.021, "282729")
    box(0, 1.45, 0.062, 0.413, 0.225, 0.025, "d9b05d")
    sign("D", 0, 1.456, 0.081, 0.099, 0.146, "873929")
    sign(word, 0, 1.203, 0.073, 0.301, 0.083, cream)
    sign("De Abdijmolen", 0, 0.45, 0.073, 0.368, 0.06, white)
    for k in range(6):
        w = [0.31, 0.243, 0.185][k % 3]
        box(0, 1.066 - 0.083 * k, 0.069, w, 0.012, 0.008, white)
    move(start, -8.589, 0, v, 1.38)
# Small menu case by the millstone. The copy on the boards is illustrative.
box(-1.051, 1.385, 0.094, 0.479, 0.633, 0.124, iron)
box(-1.051, 1.384, 0.161, 0.392, 0.529, 0.022, cream)
sign("BRASSERIE", -1.051, 1.559, 0.175, 0.332, 0.049, walnut)
for i in range(6):
    box(-1.051, 1.472 - i * 0.052, 0.175, 0.267 if i % 2 else 0.306, 0.012, 0.006, pewter)
save("Abdijmolen_Menus")


def chair(x, floor, z, angle):
    start = len(vertices)
    box(0, 0.46, 0, 0.442, 0.057, 0.441, "76665a")
    box(0, 0.741, -0.218, 0.46, 0.39, 0.042, "927c6a")
    for s in [-1, 1]:
        rod((s * 0.216, -0.05, -0.221), (s * 0.216, 0.947, -0.231), 0.018, iron)
        rod((s * 0.216, -0.05, 0.216), (s * 0.216, 0.646, 0.182), 0.016, iron)
        box(s * 0.213, 0.638, -0.021, 0.038, 0.033, 0.419, iron)
        box(s * 0.215, 0.665, -0.021, 0.044, 0.023, 0.416, oak)
    move(start, x, floor, z, angle)


def table(x, floor, d):
    box(x, floor + 0.736, d, 0.784, 0.067, 0.806, walnut)
    box(x, floor + 0.772, d, 0.793, 0.036, 0.816, "ddd1bf")
    turned(x, floor, d, [(-0.051, 0.275), (0.049, 0.278), (0.109, 0.061), (0.736, 0.047)], iron, 9)
    for k in [-1, 1]:
        chair(x + k * 0.696, floor, d, -k * pi / 2 + k * 0.138)
    turned(x, floor + 0.788, d, [(0, 0.049), (0.076, 0.056), (0.112, 0.029), (0.177, 0.024)], "7b795c", 9)
    for k in [-1, 1]:
        rod((x, floor + 0.943, d), (x + 0.043 * k, floor + 1.073, d), 0.006, "52673a", 5)
        oval(x + 0.043 * k, floor + 1.09, d, 0.038, 0.034, 0.033, "b7764e", 6)
    for dx in [-0.246, 0.239]:
        turned(
            x + dx, floor + 0.788, d + 0.122, [(0, 0.033), (0.044, 0.014), (0.073, 0.035), (0.138, 0.044)], "bcbfc4", 8
        )


for x in [-4.923, -2.419]:
    table(x, 0.134 if x < -3 else 0.069, 1.028)
    table(x, 0.184, -2.432)
    for k in [-1, 1]:
        box(x + k * 0.454, 2.973, -2.372, 0.015, 0.683, 0.015, iron)
        turned(x + k * 0.454, 2.577, -2.372, [(0, 0.086), (0.125, 0.093), (0.211, 0.037)], walnut, 8)
# Curved feather banner between the outdoor tables.
start = len(vertices)
turned(0, 0.076, 0, [(0, 0.194), (0.058, 0.192), (0.071, 0.018), (1.975, 0.014)], iron, 8)
for i in range(8):
    y = 0.228 + i * 0.263
    a = max(i - 5, 0) ** 2 * 0.038
    b = max(i - 4, 0) ** 2 * 0.038
    section([(a, y), (0.387, y), (0.387, y + 0.263), (b, y + 0.263)], 0.014, 0.018, "f0eadc")
    if i >= 6:
        rod((a, y, 0.01), (b, y + 0.263, 0.01), 0.014, iron, 6)
turned(0.218, 0.762, 0.028, [(0, 0.057), (0.39, 0.057), (0.456, 0.026), (0.583, 0.021)], "473838", 9)
box(0.218, 0.989, 0.085, 0.098, 0.161, 0.011, "e7dfd1")
sign("BRASSERIE", 0.193, 1.649, 0.02, 0.326, 0.051, "993c31")
move(start, -3.656, 0, 1.847, 0.872)
save("Abdijmolen_Tables")
for x in [-4.923, -2.419]:
    for k in [-1, 1]:
        oval(x + k * 0.454, 2.565, -2.372, 0.091, 0.092, 0.091, "ffdc99", 9)
for i in range(7):
    oval(-7.474, 3.239, -0.795 - i * 0.611, 0.041, 0.016, 0.041, "ffdea6", 7)
for x in [-7.964, -7.594]:
    rod((x, 3.359, -2.491), (x, 2.579, -2.491), 0.009, "4e382a", 6)
    oval(x, 2.512, -2.491, 0.075, 0.106, 0.075, "f5c48e", 10)
save("Abdijmolen_Led")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Abdijmolen.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
