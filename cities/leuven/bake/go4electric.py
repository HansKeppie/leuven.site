"""Wijgmaalsesteenweg 34J, Wilsele.

blender -b --factory-startup --python cities/leuven/bake/go4electric.py
"""

import sys
from itertools import pairwise
from math import atan2, cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(258)
white, pearl, ice, grey, alloy = "ebeef3", "d4dde5", "b2c5d0", "828d9d", "9cabb7"
black, iron, rubber, rim = "141921", "2d3844", "25242c", "b9c9d6"
sky, cloud, steel = "42586c", "738596", "5d737c"
lime, orange = "9acf59", "dd4233"
left, door, gate, joint, right = -3.927, 3.501, 7.278, 12.473, 26.762
d, middle, high, rear = 0.013, 4.066, 8.107, -19.414
north = -atan2(35.211, 15.889)
south = atan2(50.095, -22.604)


def finish(kind):
    move(0, 0, 0, 0, 0.002868)
    save("Go4Electric_" + kind)


def quad(pts, col):
    add(pts, [list(range(len(pts)))], col)


def facade(p, q, y, t, col):
    quad([(p[0], y, p[1]), (q[0], y, q[1]), (q[0], t, q[1]), (p[0], t, p[1])], col)


def wall(a, b, y, t, col, z=d, depth=0.137):
    box((a + b) / 2, (y + t) / 2, z - depth / 2, b - a, t - y, depth, col)


def edge(a, b, y, w, h, col):
    k = len(vertices)
    box(0, y, 0, ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** 0.5, h, w, col)
    move(k, (a[0] + b[0]) * 0.5, 0, (a[1] + b[1]) * 0.5, atan2(a[1] - b[1], b[0] - a[0]))


def frame(x, y, z, w, h, b=0.073, t=0.116, col=white):
    for k in (-1, 1):
        box(x + k * (w - b) * 0.5, y, z, b, h, t, col)
        box(x, y + k * (h - b) * 0.5, z, w - 2 * b, b, t, col)


def along(u, v=0):
    return left + u * cos(north) + v * sin(north), d - u * sin(north) + v * cos(north)


def north_at(length):
    return along(-length)


# GRB gives a sharp point on the north. It carries two storeys of glass.
# The return follows the slant of the warehouse until it meets the low tile.
A, B, C = (left, d), (right, d), (26.829, -6.191)
D = (26.829 + (rear + 6.191) * 22.604 / 50.095, rear)
E = (left + (rear - d) * 15.889 / 35.211, rear)
outline = [A, B, C, D, E]
facade(B, C, -0.87, high, pearl)
facade(C, D, -1.647, high, pearl)
# Close the 60 cm step to the low warehouse at the back. The
# unmodified tile projects a little past the north end of the survey.
wall(-13.389, -12.601, -1.648, 5.216, "b8bbc0", rear + 0.034, 0.168)
facade(D, E, -1.653, high, "bec6cc")
facade(E, north_at(7.127), -1.653, high, pearl)
facade(north_at(7.127), A, -1.217, -0.024, grey)
facade(north_at(7.127), A, middle - 0.14, middle + 0.128, white)
facade(north_at(7.127), A, middle, high, ice)
for x, y, t in [(4.592, 5.364, pearl), (9.198, 13.139, pearl), (19.17, right, pearl)]:
    wall(x, y, -0.436, middle, t)
wall(left, 4.592, -0.428, -0.012, grey)
wall(13.139, 19.17, -0.431, 0.079, grey)
wall(left, right, middle - 0.031, high, pearl, -0.201, 0.233)
wall(4.594, 19.17, middle, high, white)
wall(left, 4.594, middle, high, ice, -0.122)
wall(19.17, right, middle, high, ice, -0.131)
# Three casing depths distinguish the band, drip lip and parapet.
for a, b in pairwise(outline + [A]):
    for y, w, h, c in [
        (middle - 0.057, 0.117, 0.086, grey),
        (middle + 0.027, 0.182, 0.123, pearl),
        (high - 0.101, 0.186, 0.157, white),
        (high + 0.026, 0.235, 0.061, alloy),
    ]:
        edge(a, b, y, w, h, c)
for a, b in [(4.606, 19.126), (left, 4.561)]:
    n = round((b - a) / 1.108)
    for j in range(n):
        x = a + (j + 0.5) * (b - a) / n
        box(x, 6.055, 0.019, (b - a) / n - 0.009, 3.818, 0.027, rng.choice(["e2e8ee", "e4e9ef", "e1e7eb"]))
for x in [9.44, 11.28, 12.234, 12.938, 23.213]:
    box(x, 7.954, 0.117, 0.166, 0.067, 0.161, grey)
    box(x, 7.916, 0.148, 0.118, 0.043, 0.081, "efe5c3")
for x in (4.864, 12.051, 12.517, 19.665):
    box(x, 2.95, 0.104, 0.104, 0.112, 0.187, grey)
    box(x, 2.934, 0.21, 0.076, 0.085, 0.044, ice)
for x in (4.638, 19.17):
    box(x, 6.05, 0.049, 0.119, 3.875, 0.155, white)
# Vertical panel seams and the sheet metal course at the base.
for a, b in [(9.198, 13.139), (19.17, right)]:
    n = round((b - a) / 1.054)
    for i in range(1, n):
        box(a + (b - a) * i / n, 2, 0.017, 0.007, 3.98, 0.016, "abb7c1")
    wall(a, b, -0.405, 0.167, alloy, 0.044, 0.048)
box(right - 0.067, 3.938, 0.026, 0.13, 8.169, 0.151, white)
for i in range(12):
    a = 1.055 * (i + 0.64)
    x = 26.829 + a * cos(south)
    z = -6.191 - a * sin(south)
    box(x, 3.284, z, 0.025, 9.472, 0.021, "abb6be")
edge(C, D, 0.086, 0.036, 0.232, alloy)
# The original tile paints a window across each cut. A short pair of
# standing-seam panels folds back along the retained low wall at each end.
for a, b in [((-13.339, -19.391), (-14.087, -21.063)), ((20.071, -19.391), (19.336, -21.063))]:
    edge(a, b, 1.758, 0.147, 6.922, "b5bfc7")
    edge(a, b, 5.201, 0.226, 0.083, alloy)
    edge(a, b, -0.802, 0.17, 0.248, grey)
    for t in (0, 0.5, 1):
        x, z = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
        rod((x, -1.712, z), (x, 5.238, z), 0.086, alloy, 8)
# The coarse tile cuts the corner by another 75 cm. Return the
# deeper trim to the face of that wall to seal the end on either tile.
edge((19.57, -19.391), (18.836, -21.063), 1.758, 0.958, 6.917, "b5bfc7")
finish("Cladding")

# The roof photograph shows a diagonal party line with separate arrays.
quad([(x, high - 0.146, z) for x, z in outline], "b3b8bd")
for a, b in pairwise(outline + [A]):
    edge(a, b, high - 0.051, 0.072, 0.149, pearl)
edge((joint, d), (joint - 8.723, rear), high - 0.091, 0.088, 0.103, alloy)
for k0, a, b in [(0, 1.3, 1.708), (1, 17.65, 1.63)]:
    i0 = len(vertices)
    for row in range(4 if k0 else 8):
        for j in range(6 if k0 else 9):
            if k0 == 0 and 1 < row < 6 and 2 < j < 8:
                continue
            u, v = j * 1.087 - 4.24, -row * 1.773
            box(u, high - 0.053, v, 1.063, 0.068, 1.742, "818c9a")
            box(u, high - 0.014, v, 1.017, 0.025, 1.688, rng.choice(["3b485d", "454f61", "303c54"]))
    move(i0, a, 0, -b - 3.322, 0.424)
for x, z in [(1.112, -11.733), (10.105, -4.214), (20.601, -6.084)]:
    box(x, high - 0.051, z, 1.866, 0.271, 3.604, "c3cad0")
    box(x, high + 0.11, z, 1.719, 0.095, 3.447, white)
finish("Roof")

# The northwest glazed corner has black seams and white end posts.
for x in (left + 0.069, 2.402, 4.554, 13.138, 16.934, 19.172):
    box(x, 2.017, 0.012, 0.113, 4.024, 0.182, white)
for x in (-2.277, -0.755, 0.811, 14.357, 15.691):
    box(x, 2.017, 0.029, 0.035, 3.982, 0.036, iron)
for x, y in [(left, 2.405), (13.14, 16.921)]:
    for ht, c in [(0.085, alloy), (3.972, white)]:
        box((x + y) / 2, ht, 0, y - x, 0.094, 0.165, c)
i0 = len(vertices)
for x in (-1.409, -2.841, -4.249, -5.671):
    box(x, 1.969, 0.033, 0.039, 4.046, 0.043, iron)
box(-7.117, 1.975, 0.031, 0.158, 4.077, 0.254, white)
for y in (0, 3.976):
    box(-3.564, y, 0.013, 7.124, 0.116, 0.174, alloy)
# The north elevation steps down towards the workshops. A narrow
# reflective pane sits under the fins beside the corner glazing.
frame(-9.132, 1.976, 0.064, 1.718, 3.994, 0.081, 0.149, white)
box(-9.132, 0.023, 0.085, 1.801, 0.123, 0.216, alloy)
box(-11.875, 3.166, 0.139, 0.191, 0.129, 0.294, alloy)
rod((-13.678, -1.092, 0.124), (-13.678, 7.963, 0.124), 0.076, iron, 9)
for y in [-0.452, 1.928, 4.234, 6.136, 7.903]:
    rod((-13.678, y, 0.124), (-13.678, y + 0.048, 0.124), 0.087, alloy)
frame(-17.31, 5.149, 0.124, 4.371, 2.117, 0.089, 0.224, pearl)
box(-17.31, 5.139, 0.083, 4.204, 1.959, 0.064, "adaeb1")
box(-18.572, 5.162, 0.166, 0.101, 1.936, 0.133, alloy)
frame(-17.31, 0.445, 0.069, 1.013, 2.118, 0.062, 0.157, white)
box(-17.31, 0.445, 0.067, 0.932, 2.041, 0.039, "abb5bf")
box(-17.674, 0.458, 0.133, 0.071, 0.232, 0.063, iron)
for u in [-7.87, -10.711, -11.943, -13.183, -15.58, -16.634, -17.796, -19.071, -20.218]:
    box(u, 2.935, 0.024, 0.021, 8.805, 0.055, "c1cbd2")
move(i0, A[0], 0, A[1], north)
finish("Frames")

# Transparent display panes. Upper offices sit behind reflective glass.
for x, y in [(left + 0.099, 2.383), (13.15, 16.929)]:
    facade((x, -0.011), (y, -0.011), 0.033, 3.952, "9abac1")
facade(north_at(7.125), A, 0.041, 3.97, "81a1b4")
for x in [door, 18.061]:
    facade((x - 1.064, 0.002), (x + 1.064, 0.002), 0.084, 3.937, "99afb8")
finish("Screen")

for x, y in [(-2.358, -0.286), (0.789, 1.837), (19.264, 26.681)]:
    wall(x, y, 4.184, 7.938, rng.choice([sky, steel, "405259"]), 0.065, 0.117)
    frame((x + y) / 2, 6.061, 0.086, y - x, 3.774, 0.053, 0.045, grey)
    if x > 12:
        for i in range(1, 5):
            box(x + i * (y - x) / 5, 6.081, 0.084, 0.043, 3.721, 0.053, iron)
k = len(vertices)
wall(-7.117, -2.103, 4.156, 7.936, sky, 0.086, 0.088)
wall(-9.942, -8.332, 0.04, 3.904, steel, 0.077, 0.094)
for i in range(3):
    box(-5.859 + i * 1.247, 6.062, 0.121, 0.043, 3.864, 0.047, iron)
wall(-13.1, -8.331, 4.166, 7.928, "77909e", 0.086, 0.081)
move(k, A[0], 0, A[1], north)
finish("Glass")


# Thirty-six vertical white fins stand proud of the upper wall.
def fins(a, b, n, top=7.971):
    for y in [4.181, 4.492, 7.273, top]:
        box((a + b) / 2, y, 0.186, b - a, 0.043, 0.086, alloy)
    for i in range(n):
        x = a + (b - a) * i / (n - 1)
        box(x, (4.133 + top) / 2, 0.217, 0.048, top - 4.133, 0.347, white)
        box(x, (4.133 + top) / 2, 0.389, 0.053, top - 4.133, 0.019, "fafafa")
    for y in (4.111, top + 0.018):
        box((a + b) / 2, y, 0.233, b - a + 0.079, 0.106, 0.363, white)


fins(left - 0.076, 4.59, 36)
i0 = len(vertices)
fins(-13.401, -7.292, 27)
move(i0, A[0], 0, A[1], north)
# The last white frame projects beyond the downstairs return.
fins(right + 0.116, right + 1.926, 9)
for x in (right + 0.072, right + 1.956):
    box(x, 6.067, 0.226, 0.125, 3.976, 0.397, white)
finish("Fins")


# Separate white double doors and high lights. GO4's little black
# number plaque sits on the narrow pier between the door and the gate.
def entrance(x, y):
    frame(x, 2.025, 0.046, 2.201, 3.988, 0.109, 0.147)
    for u in (-0.512, 0.512):
        frame(x + u, 1.171, 0.064, 1.025, 2.163, 0.075, 0.143)
        box(x + u, 1.651, 0.144, 0.888, 0.044, 0.023, grey)
    box(x, 2.268, 0.091, 2.141, 0.163, 0.16, white)
    box(x, 1.192, 0.12, 0.099, 2.144, 0.087, white)
    for s in (-1, 1):
        for v in (0.907, 1.286):
            rod((x + s * 0.149, v, 0.154), (x + s * 0.149, v, 0.264), 0.022, alloy)
        rod((x + s * 0.149, 0.913, 0.256), (x + s * 0.149, 1.298, 0.256), 0.023, rim)
    box(x, y, 0.147, 2.292, 0.124, 0.417, grey)
    box(x, y + 0.068, 0.178, 2.275, 0.017, 0.399, alloy)


entrance(door, 0.024)
box(4.962, 1.417, 0.044, 0.322, 0.232, 0.078, black)
sign("34J", 4.962, 1.416, 0.09, 0.221, 0.1, white)
box(4.963, 1.213, 0.043, 0.115, 0.122, 0.057, grey)
box(4.962, 1.218, 0.078, 0.073, 0.064, 0.021, white)
finish("Entrance")

box(gate, 1.986, -0.143, 3.879, 4.212, 0.177, iron)
for j in range(7):
    y = 0.342 + 0.549 * j
    box(gate, y, -0.066, 3.776, 0.535, 0.146, rng.choice(["d6e0e9", "d3dee6", "d9e2ec"]))
    box(gate, y + 0.253, 0.013, 3.766, 0.019, 0.016, pearl)
for x in (5.337, 9.221):
    box(x, 1.936, 0.041, 0.084, 4.156, 0.116, alloy)
box(gate, 3.938, 0.046, 3.925, 0.137, 0.157, "b1becd")
box(gate, -0.027, 0.073, 3.881, 0.137, 0.211, alloy)
box(gate, 4.471, 0.116, 0.216, 0.072, 0.272, iron)
box(gate, 4.444, 0.243, 0.201, 0.037, 0.084, ice)
finish("Gate")


# Two dark panels. Outline the scooter and rider with short joined strokes.
def stroke(points, z, r, col):
    for (a, b), (x, y) in pairwise(points):
        rod((a, b, z), (x, y, z), r, col, 6)


def arc(x, y, rx, ry, z, r, col, lo=0, hi=2 * pi, n=21, tilt=0):
    def point(a):
        u, v = rx * cos(a), ry * sin(a)
        return x + u * cos(tilt) - v * sin(tilt), y + u * sin(tilt) + v * cos(tilt)

    stroke([point(lo + (hi - lo) * i / n) for i in range(n + 1)], z, r, col)


for h in (5.598, 6.902):
    box(gate, h, 0.106, 2.076, 1.093, 0.174, "263246")
    box(gate, h, 0.198, 2.034, 1.045, 0.017, "13192a")
    box(gate, h - 0.538, 0.129, 2.096, 0.036, 0.211, iron)

x = gate
sign("SEGWAY", x, 6.593, 0.222, 1.312, 0.133, white)
stroke(
    [(x - 0.217, 7.127), (x + 0.014, 7.127), (x + 0.108, 7.081), (x + 0.113, 7.032), (x + 0.024, 6.803)],
    0.221,
    0.018,
    white,
)
stroke([(x - 0.126, 7.027), (x + 0.022, 7.027), (x - 0.064, 6.807)], 0.221, 0.018, white)
stroke([(x - 0.157, 6.959), (x - 0.092, 6.959)], 0.221, 0.021, white)
rod((x + 0.094, 7.221, 0.212), (x + 0.094, 7.221, 0.241), 0.059, white, 16)
# Black ground with a lime step-through silhouette, orange saddle and
# the split lettering visible in the August straight-on photograph.
for u in (-0.452, 0.452):
    arc(x + u, 5.632, 0.144, 0.138, 0.222, 0.018, white, 0.08 * pi, 1.926 * pi, 19)
    arc(x + u, 5.632, 0.093, 0.092, 0.222, 0.013, lime, 0.377 * pi, 1.66 * pi, 14)
stroke(
    [
        (x - 0.461, 5.613),
        (x - 0.307, 5.962),
        (x - 0.143, 6.016),
        (x - 0.234, 5.885),
        (x - 0.242, 5.654),
        (x + 0.029, 5.702),
        (x + 0.193, 5.864),
        (x + 0.506, 5.89),
        (x + 0.427, 5.828),
        (x + 0.296, 5.79),
        (x + 0.422, 5.661),
        (x + 0.233, 5.731),
        (x + 0.075, 5.638),
        (x - 0.179, 5.605),
    ],
    0.242,
    0.022,
    lime,
)
stroke([(x - 0.407, 5.601), (x - 0.304, 5.893), (x - 0.175, 5.968)], 0.24, 0.014, white)
stroke([(x + 0.143, 5.875), (x + 0.479, 5.916)], 0.254, 0.022, white)
stroke([(x + 0.211, 5.849), (x + 0.463, 5.881)], 0.271, 0.018, orange)
for word, xx, w, c in [
    ("GO", -0.746, 0.292, lime),
    ("4", -0.499, 0.148, orange),
    ("ELECTRIC", 0.244, 1.246, white),
]:
    k = len(vertices)
    sign(word, xx, 5.267, 0.226, w, 0.174, c)
    for i in range(k, len(vertices)):
        a, b, v = vertices[i]
        vertices[i] = (x + a + 0.216 * (v - 5.267), b, v)
finish("Signs")

# The separate entrance to the south belongs to Sonora in both 2024 views.
entrance(18.061, 0.124)
box(19.379, 1.508, 0.046, 0.314, 0.232, 0.087, black)
sign("34", 19.379, 1.51, 0.097, 0.174, 0.095, white)
for i, caption in enumerate(["GELUID", "BEELD", "LICHT"]):
    sign(caption, 13.728, 3.69 - 0.349 * i, 0.054, 0.971 - 0.073 * i, 0.187, white)
sign("SONORA", 18.061, 2.641, 0.043, 1.467, 0.218, white)
for i, (a, b) in enumerate([(0.538, 0.413), (0.331, 0.227), (0.13, 0.091)]):
    arc(18.064, 3.323, a, b, 0.046, 0.041, white, tilt=-0.774)
box(18.587, 1.436, 0.161, 0.283, 0.541, 0.026, grey)
for j in range(7):
    box(18.572, 1.662 - j * 0.077, 0.178, 0.225, 0.019, 0.025, pearl)
finish("Sonora")

# A shallow room behind each unit. These are visible through the glass
# from the front and along the access lane on the short diagonal.
a = north_at(7.127)
quad([(x, 0.016, z) for x, z in [A, (4.593, d), (4.593, a[1]), a]], "9b9b99")
quad([(x, 3.966, z) for x, z in [A, (4.593, d), (4.593, a[1]), a]], "d5d9d4")
facade(a, (4.593, a[1]), -0.21, 4.11, "939892")
facade((4.592, a[1]), (4.592, d), -0.21, 4.11, "858b91")
for x in (-3.546, -1.621, 0.291, 2.202):
    box(x, 3.809, -3.465, 0.069, 0.083, 5.123, ice)
    box(x, 3.768, -3.465, 0.043, 0.021, 5.081, "e0ebed")
for j in range(8):
    box(-6.322 + 1.106 * j, 1.98, -6.238, 0.066, 3.862, 0.069, iron)
for x in (-4.084, 1.44):
    box(x, 1.692, -6.172, 4.434, 2.836, 0.068, "444d57")
    for j in range(6):
        box(x, 1.126 + j * 0.271, -6.116, 4.234, 0.016, 0.083, grey)
    for j in range(5):
        for i in range(3):
            box(
                x - 1.458 + 0.731 * j,
                1.242 + i * 0.271,
                -5.921,
                0.473,
                0.218,
                0.441,
                rng.choice([black, steel, ice, grey, "51383b"]),
            )
box(0.481, 0.478, -4.016, 4.783, 0.957, 0.784, "918279")
box(0.481, 0.979, -4.015, 4.864, 0.088, 0.901, "c1afa0")
box(16.156, 1.929, -2.962, 6.153, 4.857, 0.227, "3e5059")
box(16.109, 0.028, -1.513, 6.164, 0.152, 2.986, "888986")
box(16.11, 4.061, -1.511, 6.182, 0.243, 3.017, ice)
for x in (13.148, 19.135):
    box(x, 1.937, -1.526, 0.124, 4.278, 3.081, "64717b")
for x in (13.922, 15.002, 16.293):
    box(x, 0.934, -1.412, 0.708, 1.725, 0.646, "1c222b")
    for y, r in [(0.626, 0.252), (1.321, 0.174)]:
        rod((x, y, -1.109), (x, y, -1.064), r, "4e5e66", 18)
        rod((x, y, -1.064), (x, y, -1.044), r * 0.78, "293239", 18)
        rod((x, y, -1.046), (x, y, -1.034), r * 0.297, "101621", 16)
# The pale notice in the left hand pane is just inside the glass.
box(-3.264, 0.934, -0.246, 0.561, 1.818, 0.072, "c1e0cf")
for y in [0.561, 1.12, 1.611]:
    box(-3.264, y, -0.197, 0.436, 0.132, 0.029, steel)
    box(-3.264, y - 0.133, -0.191, 0.316, 0.044, 0.027, "619179")
finish("Showroom")


# Original showroom display. Broad rounded shields, compact hub motors,
# small mirrors and saddles help the silhouettes read from the upper road.
def tire(x, y, z):
    n, m = 22, 6
    pts, faces = [], []
    for i in range(n):
        a = i * 2 * pi / n
        for j in range(m):
            b = j * 2 * pi / m
            r = 0.179 + 0.052 * cos(b)
            pts.append((x + r * cos(a), y + r * sin(a), z + 0.066 * sin(b)))
            q = i * m + j
            k = i * m + (j + 1) % m
            faces.append((q, (q + m) % (n * m), (k + m) % (n * m), k))
    add(pts, faces, rubber, len(faces))
    for depth, r, col in [
        (0.071, 0.151, grey),
        (0.074, 0.131, iron),
        (0.084, 0.083, alloy),
        (0.093, 0.047, black),
    ]:
        rod((x, y, z - depth), (x, y, z + depth), r, col, 16)


def scooter(x, z, a, c):
    k = len(vertices)
    for u in (-0.624, 0.624):
        tire(u, 0.289, 0)
    box(0, 0.034, 0, 1.98, 0.034, 0.637, "44434a")
    box(-0.009, 0.279, 0, 1.096, 0.076, 0.31, c)
    box(-0.009, 0.342, 0, 0.864, 0.054, 0.306, rubber)
    for s in (-1, 1):
        rod((-0.617, 0.291, 0.102 * s), (-0.324, 0.517, 0.112 * s), 0.041, iron)
        rod((0.617, 0.291, 0.104 * s), (0.469, 0.696, 0.118 * s), 0.028, alloy)
        rod((0.573, 0.407, 0.104 * s), (0.467, 0.696, 0.107 * s), 0.033, iron)
    loft(
        [
            (-0.506, 0.386, 0, 0.226, 0.103),
            (-0.468, 0.483, 0, 0.401, 0.161),
            (-0.484, 0.627, 0, 0.447, 0.217),
            (-0.485, 0.732, 0, 0.417, 0.218),
            (-0.483, 0.805, 0, 0.363, 0.19),
        ],
        c,
        12,
    )
    loft(
        [
            (-0.466, 0.741, 0, 0.438, 0.206),
            (-0.448, 0.819, 0, 0.476, 0.201),
            (-0.454, 0.864, 0, 0.444, 0.177),
            (-0.464, 0.891, 0, 0.321, 0.122),
        ],
        "242329",
        14,
    )
    loft(
        [
            (0.273, 0.326, 0, 0.164, 0.136),
            (0.398, 0.484, 0, 0.165, 0.183),
            (0.451, 0.713, 0, 0.133, 0.216),
            (0.406, 0.902, 0, 0.118, 0.185),
            (0.386, 0.979, 0, 0.101, 0.136),
        ],
        c,
        12,
    )
    rod((0.393, 0.845, 0), (0.337, 1.112, 0), 0.048, iron)
    rod((0.347, 1.102, -0.377), (0.347, 1.102, 0.377), 0.022, black)
    rod((0.253, 1.09, 0), (0.47, 1.09, 0), 0.103, c)
    rod((0.464, 1.09, 0), (0.494, 1.09, 0), 0.087, white)
    for s in (-1, 1):
        rod((0.334, 1.096, 0.255 * s), (0.403, 1.307, 0.368 * s), 0.011, alloy, 5)
        rod((0.381, 1.317, 0.367 * s), (0.414, 1.317, 0.367 * s), 0.064, iron, 9)
        rod((0.398, 0.826, 0.165 * s), (0.447, 0.826, 0.164 * s), 0.035, "e99353")
    box(-0.926, 0.72, 0, 0.046, 0.078, 0.256, "9e393a")
    move(k, x, 0, z, a)


scooter(-2.268, -1.413, -0.429, "aa4a36")
scooter(0.812, -1.318, -0.291, "e0dcca")
scooter(-4.043, -4.29, -1.222, "598580")
finish("Scooters")


# Surfaces follow the local slope down from the road to the yard.
# Samples below are game terrain offsets from the fitted display anchor.
def grade(x, z):
    ref = [
        (-18, 0.052),
        (-14, 0.02),
        (-6, -0.046),
        (-4, -0.061),
        (8, -0.089),
        (12, -0.069),
        (24, 0.045),
        (30, 0.088),
    ]
    for (a, y), (b, h) in pairwise(ref):
        if x <= b:
            t = max(0, (x - a) / (b - a))
            return y * (1 - t) + h * t + z * (0.064 + 0.007 * min(1, max(0, (x + 18) / 11)))
    return 0.088 + z * 0.064


def slab(a, b, d, e, h, col):
    quad([(x, grade(x, z) + h, z) for x, z in [(a, d), (a, e), (b, e), (b, d)]], col)


for j in range(6):
    v = j * 1.22 + 0.022
    for i in range(20):
        x = -9.526 + 1.872 * i
        slab(x, x + 1.874, v, v + 1.222, 0.029, rng.choice(["656467", "666468", "656469", "666568"]))
for j in range(29):
    x = left + j * 1.057
    slab(x, x + 1.057, 0.011, 0.443, 0.037, rng.choice(["aba9a4", "a7a5a1", "aeadaa"]))
for x in [door, 18.061]:
    slab(x - 1.11, x + 1.11, 0.449, 1.096, 0.045, "b7b2ac")
for j in range(97):
    x = -9.524 + 0.381 * j
    slab(x, x + 0.377, 7.127, 7.327, 0.055, rng.choice(["aaa6a0", "9f9b9b", "a0a09c"]))
# A dark reflecting strip beside the reeds marks the drainage bed
# under the north window in the July views.
for j in range(12):
    v = -6.93 + j * 0.565
    a = left + (v - d) * 15.889 / 35.211 - 0.387
    b = a - 2.463
    slab(b, a, v, v + 0.576, 0.041, rng.choice(["495957", "485959", "495959"]))
# A low stone border at the end of the water garden.
for x, z, rx, rz in [
    (-9.668, -6.449, 0.324, 0.28),
    (-9.331, -6.246, 0.241, 0.296),
    (-9.035, -6.512, 0.264, 0.217),
]:
    y = grade(x, z)
    loft(
        [
            (x, y - 0.087, z, rx, rz),
            (x, y + 0.159, z, rx * 0.942, rz * 0.906),
            (x, y + 0.374, z, rx * 0.508, rz * 0.529),
        ],
        "a19a82",
        7,
    )
finish("Forecourt")


def grass(x, z, y, h, n, tones):
    for _ in range(n):
        a = rng.uniform(0, 2 * pi)
        q, r = cos(a), sin(a)
        px, pz = x + 0.124 * q, z + 0.142 * r
        w = rng.uniform(0.012, 0.036)
        k = h * rng.uniform(0.62, 1.127)
        t = rng.uniform(0.132, 0.377) * k
        add(
            [(px + r * w, y, pz - q * w), (px - r * w, y, pz + q * w), (px + t * q, y + k, pz + t * r)],
            [[0, 1, 2]],
            rng.choice(tones),
        )


leaf = ["6d6c3e", "475448", "555c39", "676532", "46493d", "899972"]
reed = ["757744", "a2a257", "a0a570", "919854", "778945", "697648"]
for a, b in [(-2.793, 1.977), (10.368, 16.648), (20.006, 26.036)]:
    for j in range(round((b - a) * 6)):
        x = rng.uniform(a, b)
        z = rng.uniform(0.334, 0.868)
        grass(x, z, grade(x, z) + 0.021, rng.uniform(0.324, 0.764), 13, leaf)
for i in range(101):
    v = rng.uniform(-6.77, -0.195)
    u = left + (v - d) * 15.889 / 35.211 - rng.choice([0.281, 2.785])
    grass(u, v, grade(u, v), rng.uniform(0.464, 0.997), 11, leaf)
finish("Beds")
# Break up the edge of the game's channel without changing its outline.
for i in range(295):
    x = rng.uniform(-10.64, 28.475)
    z = rng.uniform(7.59, 7.793)
    grass(x, z, grade(x, z) - 0.057, rng.uniform(0.545, 1.117), 8, reed)
finish("Reeds")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Go4Electric.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
