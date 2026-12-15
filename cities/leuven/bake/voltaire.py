"""Voltaire, Jules Vandenbemptlaan 6A.

blender -b --factory-startup --python cities/leuven/bake/voltaire.py
"""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

chalk, grey, ivory, lead = "eeeade", "ada8a0", "f7f2e7", "777776"
plinth, sill, shade = "c8c0b4", "8d8a80", "746961"
pine, enamel, ridge = "163e36", "245246", "446d5c"
charcoal, shadow, metal, brass = "262524", "181c1b", "555251", "cda766"
linen, glass = "d2c49b", "42454b"
left, portal, right, door = -7.36, 4.52, 18.94, -5.13
dining = [-2.031, 1.176]
upper = [door, *dining]
side = (left, 0, 0, -pi / 2)


def strip(x0, x1, y0, y1, z, depth, c):
    box((x0 + x1) / 2, (y0 + y1) / 2, z - depth / 2, x1 - x0, y1 - y0, depth, c)


# Keep the old 3.8 m block behind the window reveals. The restaurant
# and hotel share a taller volume over the first 13.39 m of street.
strip(left, 3.012, -0.371, 3.231, 0.073, 0.264, chalk)
strip(left, 3.012, -0.371, 0.714, 0.088, 0.19, plinth)
strip(left, 3.012, 3.231, 4.413, 0.218, 0.374, ivory)
strip(left, 3.012, 4.413, 6.712, 0.136, 4.383, grey)
strip(3.012, 6.03, -0.378, 6.721, 0.093, 0.316, grey)
strip(3.012, 6.03, 4.647, 6.713, 0.075, 4.314, grey)
strip(6.03, right, -0.447, 3.224, 0.07, 0.224, chalk)
strip(6.03, right, -0.447, 0.728, 0.084, 0.173, plinth)
strip(6.03, right, 3.224, 4.403, 0.205, 4.459, ivory)
for a, b in [(left, -6.074), (-4.194, -3.308), (-0.764, -0.102), (2.461, 3.012)]:
    strip(a, b, 0.701, 3.229, 0.2, 0.26, chalk)
for a, b in [(6.032, 6.314), (9.774, 10.884), (12.079, 13.026), (16.702, 17.503), (18.699, right)]:
    strip(a, b, 0.691, 3.223, 0.188, 0.243, chalk)

# West end on the car park. Six tall lights below the gable, two
# shallow iron balconies and the single high pane near the corner.
start = len(vertices)
# The forecourt falls 0.63 m along this wall.
strip(-18.997, 0.059, -0.832, 0.153, 0.008, 0.337, metal)
strip(-18.997, 0.092, 0.153, 0.716, 0.01, 0.337, plinth)
strip(-18.997, 0.061, 0.716, 4.428, 0.012, 0.342, chalk)
move(start, *side)
strip(left, 6.031, 3.863, 6.719, -4.143, 14.861, grey)
for x in [left, 6.031]:
    add([(x, 6.715, -4.143), (x, 11.132, -11.573), (x, 6.715, -19.004)], [(0, 1, 2)], grey)
# The rear end of the upper storey sits just above the old flat roof.
strip(left, 6.03, 3.701, 3.87, -0.042, 18.956, grey)
strip(5.967, right, 4.402, 4.461, 0.265, 4.638, lead)
strip(left, 6.083, 6.712, 6.786, 0.247, 4.436, lead)
save("Voltaire_Render")

# Zinc flashes and two roof planes on the gable. The stone wedge
# rises to the recessed green door.
for z in [-4.072, -19.077]:
    add(
        [(x, y, d) for x in [left - 0.072, 6.091] for y, d in [(6.738, z), (11.195, -11.573)]],
        [(0, 1, 3, 2)],
        "625f60",
    )
    for i in range(22):
        x = left + 0.142 + i * 0.621
        rod((x, 6.738, z), (x, 11.195, -11.573), 0.013, "6e6c6d", 5)
    for x in [left - 0.072, 6.091]:
        rod((x, 6.73, z), (x, 11.196, -11.573), 0.071, charcoal, 6)
rod((left - 0.08, 11.176, -11.573), (6.094, 11.176, -11.573), 0.082, metal)
box(-6.211, 10.907, -11.52, 0.629, 1.161, 0.588, plinth)
box(-6.211, 11.446, -11.52, 0.753, 0.127, 0.728, metal)
for x in [left + 0.138, 3.009]:
    rod((x, -0.128, 0.261), (x, 6.714, 0.261), 0.042, lead)
    for y in [0.223, 1.648, 3.363, 5.941]:
        rod((x, y, 0.261), (x, y + 0.053, 0.261), 0.055, metal)
for x in [-18.676, -4.859]:
    rod((left - 0.074, -0.671, x), (left - 0.074, 6.74, x), 0.054, metal)
    for y in [0.233, 2.165, 4.411, 6.065]:
        rod((left - 0.074, y, x), (left - 0.074, y + 0.044, x), 0.069, charcoal)
add(
    [
        (door + x, y, z)
        for x in [-0.617, 0.617]
        for y, z in [(-0.115, 0.063), (0.197, 0.063), (0.017, 0.996), (-0.115, 0.996)]
    ],
    [(0, 1, 2, 3), (4, 7, 6, 5), (1, 5, 6, 2), (2, 6, 7, 3)],
    sill,
)
box(door, 0.183, 0.155, 1.356, 0.075, 0.209, "b1aca4")
save("Voltaire_Zinc")

panes = []


def light(x, w, low, high, z, bars=2, c=ivory, origin=(0, 0, 0, 0)):
    # Low, narrow rails sit forward of a continuous reflective pane.
    start = len(vertices)
    y = (low + high) / 2
    h = high - low
    box(x, y, z - 0.024, w, h, 0.043, shadow)
    panes.append((origin, x, y, z, w - 0.067, h - 0.082))
    for s in [-1, 1]:
        box(x + s * (w / 2 - 0.033), y, z + 0.036, 0.066, h, 0.092, c)
    for j in range(bars + 2):
        box(x, low + 0.031 + j * (h - 0.062) / (bars + 1), z + 0.04, w - 0.052, 0.077, 0.102, c)
    box(x, low - 0.017, z + 0.036, w + 0.142, 0.069, 0.28, sill)
    move(start, *origin)


for x in dining:
    light(x, 2.553, 0.736, 3.234, 0.117)
for x in upper:
    light(x, 1.426, 4.446, 5.472, 0.171)
for x in [-2.347, -4.029, -8.432, -10.04, -14.262, -15.86]:
    light(x, 1.162, 0.695, 3.126, 0.077, 0, chalk, side)
    start = len(vertices)
    box(x, 2.567, 0.134, 1.122, 0.064, 0.089, ivory)
    move(start, *side)
light(-2.542, 1.199, 3.985, 5.904, 0.076, 0, chalk, side)
for x in [-9.223, -15.052]:
    for s in [-1, 1]:
        light(x + s * 0.683, 1.359, 3.847, 6.059, 0.076, 0, chalk, side)
    start = len(vertices)
    box(x, 5.579, 0.144, 2.731, 0.077, 0.091, ivory)
    for y in [3.901, 4.764]:
        rod((x - 1.42, y, 0.281), (x + 1.42, y, 0.281), 0.023, metal)
    for u in [-1.329, 0, 1.329]:
        rod((x + u, 3.897, 0.281), (x + u, 4.767, 0.281), 0.027, metal)
    for s in [-1, 1]:
        for y in [3.932, 4.745]:
            rod((x + 1.326 * s, y, 0.302), (x, 8.678 - y, 0.302), 0.018, metal)
            rod((x + 1.326 * s, y, 0.302), (x + 1.326 * s, y, 0.043), 0.026, metal)
    move(start, *side)

# At the join, one tall recessed hotel entrance and the low glazed
# range to its right occupy the rest of the same front wall.
light(8.044, 3.454, 0.713, 3.221, 0.117)
light(14.866, 3.69, 0.713, 3.221, 0.117)
for u in [3.244, 5.784]:
    box(u, 2.765, 0.164, 0.463, 6.221, 0.246, plinth)
strip(3.014, 6.028, 5.47, 6.196, 0.29, 0.221, grey)
box(portal, 2.686, 0.126, 2.114, 5.564, 0.046, metal)
for s in [-1, 1]:
    box(portal + s * 0.896, 1.176, 0.199, 0.138, 2.385, 0.121, ivory)
    box(portal + s * 0.56, 1.186, 0.179, 0.488, 2.303, 0.094, sill)
    box(portal + s * 0.559, 1.174, 0.237, 0.371, 2.201, 0.051, metal)
    box(portal + s * 0.736, 1.275, 0.274, 0.021, 0.531, 0.067, lead)
box(portal, 2.326, 0.194, 1.903, 0.156, 0.116, ivory)
box(portal, 0.011, 0.251, 1.944, 0.116, 0.391, sill)
panes.append(((0, 0, 0, 0), portal, 3.918, 0.167, 2.086, 3.012))
for x in [10.878, 11.48, 12.081]:
    box(x, 1.567, 0.179, 0.069, 3.341, 0.14, ivory)
box(11.48, 2.492, 0.193, 1.202, 0.091, 0.115, chalk)
box(11.48, 0.018, 0.225, 1.305, 0.084, 0.278, lead)
panes.append(((0, 0, 0, 0), 11.48, 1.647, 0.122, 1.247, 3.221))
box(18.101, 1.511, 0.096, 1.198, 3.511, 0.05, shadow)
for i in range(7):
    box(17.572 + 0.177 * i, 1.532, 0.184, 0.023, 3.453, 0.046, lead)
for y in [1.961, 2.261, 2.561, 2.861, 3.161]:
    box(18.101, y, 0.183, 1.221, 0.026, 0.046, lead)
save("Voltaire_Frames")

for origin, x, y, z, w, h in panes:
    start = len(vertices)
    box(x, y, z, w, h, 0.019, glass)
    move(start, *origin)
save("Voltaire_Glass")

# Door leaf and its three raised panels, brass letter slot and knob.
# Points for this section are relative to the centre of the threshold.
box(0, 1.68, 0.084, 1.416, 3.098, 0.044, shadow)
box(0, 1.389, 0.107, 1.056, 2.321, 0.037, pine)
for y in [0.619, 1.321, 2.024]:
    box(0, y, 0.132, 0.804, 0.573, 0.037, "123931")
    box(0, y, 0.154, 0.734, 0.499, 0.028, enamel)
    for s in [-1, 1]:
        rod((0, y + 0.142, 0.203), (s * 0.307, y - 0.052, 0.203), 0.012, ridge, 5)
        box(0, y + s * 0.27, 0.17, 0.771, 0.042, 0.044, ridge)
        box(s * 0.384, y, 0.166, 0.043, 0.571, 0.043, pine)
    add(
        [
            (-0.35, y + 0.215, 0.171),
            (0.35, y + 0.215, 0.171),
            (0, y, 0.196),
            (-0.35, y - 0.216, 0.171),
            (0.35, y - 0.216, 0.171),
        ],
        [(0, 2, 1), (3, 2, 0), (4, 2, 3), (1, 2, 4)],
        enamel,
    )
for x, y, r in [(0, 1.064, 0.052), (-0.433, 1.184, 0.028)]:
    rod((x, y, 0.129), (x, y, 0.221), r * 0.641, brass)
    oval(x, y, 0.228, r, r, r, brass)
box(0, 1.426, 0.192, 0.362, 0.063, 0.071, brass)
box(0, 1.427, 0.232, 0.264, 0.021, 0.009, shadow)
for s in [-1, 1]:
    box(0.619 * s, 1.361, 0.169, 0.261, 2.434, 0.142, enamel)
    box(0.522 * s, 1.361, 0.223, 0.057, 2.454, 0.088, ridge)
    box(0.817 * s, 1.388, 0.176, 0.198, 2.461, 0.141, pine)
    for j in range(25):
        box(0.818 * s, 1.067 + 0.053 * j, 0.261, 0.183, 0.022, 0.038, ridge)
    box(0.817 * s, 2.455, 0.216, 0.233, 0.231, 0.169, enamel)
    box(0.817 * s, 2.623, 0.218, 0.314, 0.129, 0.256, ridge)
box(0, 2.569, 0.191, 1.654, 0.123, 0.192, enamel)
box(0, 2.654, 0.234, 1.693, 0.079, 0.173, ridge)
box(0, 2.892, 0.161, 0.022, 0.469, 0.071, lead)
for i in range(28):
    a, b = pi * i / 28, pi * (i + 1) / 28

    def arc(r, z, a=a, b=b):
        return [(r * cos(v), 2.58 + r * sin(v), z) for v in [a, b]]

    # Moulded arch with a star of short dentils around the fanlight.
    add(arc(0.448, 0.179) + arc(0.648, 0.179) + arc(0.648, 0.098), [(0, 2, 3, 1), (2, 4, 5, 3)], enamel)
    for r, z, t, c in [(0.664, 0.18, 0.029, ridge), (0.605, 0.195, 0.041, pine), (0.466, 0.192, 0.023, ridge)]:
        rod(*arc(r, z), t, c)
    mid = (a + b) / 2
    box(0.545 * cos(mid), 2.58 + 0.545 * sin(mid), 0.212, 0.101, 0.031, 0.087, ridge, mid)
for s in [-1, 1]:
    x = 1.008 * s
    box(x, 2.56, 0.228, 0.132, 0.291, 0.082, charcoal)
    rod((x, 2.516, 0.257), (x, 2.685, 0.454), 0.024, charcoal)
    turned(x, 2.546, 0.463, [(0, 0.018), (0.113, 0.066), (0.139, 0.086), (0.166, 0.072)], charcoal, 6)
    turned(x, 2.707, 0.463, [(0, 0.057), (0.194, 0.089)], "f8d99b", 6)
    turned(x, 2.892, 0.463, [(0, 0.11), (0.053, 0.102), (0.113, 0.019), (0.148, 0.017)], metal, 6)
    for i in range(6):
        a = i * pi / 3
        rod(
            (x + 0.067 * cos(a), 2.714, 0.463 + 0.067 * sin(a)),
            (x + 0.093 * cos(a), 2.896, 0.463 + 0.093 * sin(a)),
            0.009,
            charcoal,
            5,
        )
box(-1.575, 1.562, 0.241, 0.414, 0.416, 0.076, metal)
box(-1.575, 1.562, 0.287, 0.355, 0.357, 0.024, ivory)
sign("MENU", -1.575, 1.659, 0.305, 0.189, 0.044, pine)
for j in range(4):
    box(-1.575, 1.581 - 0.045 * j, 0.306, 0.223 + 0.041 * (j % 2), 0.009, 0.013, lead)
box(-1.575, 3.018, 0.229, 0.234, 0.147, 0.059, ivory)
sign("6A", -1.575, 3.013, 0.268, 0.123, 0.078, metal)
move(0, door, 0, 0)
save("Voltaire_Arch")


# Draw the raised serif letters as solids. The initial drops below
# the line of the other capitals on the photographed sign.
def raised(points, c):
    n = len(points)
    add(
        [(x, y, z) for z in [0.224, 0.296] for x, y in points],
        [tuple(range(n, 2 * n)), *((i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n))],
        c,
    )


def rectangle(a, b, x, y):
    raised([(a, b), (x, b), (x, y), (a, y)], pine)


def serif(x):
    rectangle(x - 0.066, -0.009, x + 0.065, 0.65)
    rectangle(x - 0.157, -0.023, x + 0.16, 0.059)
    rectangle(x - 0.157, 0.597, x + 0.16, 0.667)


for x in [-4.864, -4.265]:
    rectangle(x, 0.747, x + 0.349, 0.851)
raised([(-4.806, 0.794), (-4.608, 0.794), (-4.286, -0.064), (-4.382, -0.064)], pine)
raised([(-4.058, 0.811), (-4.173, 0.811), (-4.381, -0.064), (-4.294, -0.064)], pine)
# O and the bowl of R.
for i in range(36):
    a = i * 2 * pi / 36
    b = (i + 1) * 2 * pi / 36
    raised(
        [
            (-3.603 + r * cos(q), 0.323 + h * sin(q))
            for q, r, h in [(a, 0.329, 0.357), (b, 0.329, 0.357), (b, 0.203, 0.282), (a, 0.203, 0.282)]
        ],
        pine,
    )
    if i < 9 or i >= 27:
        raised(
            [
                (-0.288 + r * cos(q), 0.469 + h * sin(q))
                for q, r, h in [(a, 0.252, 0.199), (b, 0.252, 0.199), (b, 0.128, 0.126), (a, 0.128, 0.126)]
            ],
            pine,
        )
serif(-3.054)
rectangle(-3.057, -0.023, -2.681, 0.059)
rectangle(-2.741, 0.021, -2.674, 0.164)
serif(-2.349)
rectangle(-2.618, 0.594, -2.082, 0.667)
for x in [-2.618, -2.155]:
    rectangle(x, 0.512, x + 0.073, 0.623)
raised([(-2.047, 0.013), (-1.993, -0.015), (-1.706, 0.647), (-1.779, 0.647)], pine)
raised([(-1.793, 0.667), (-1.682, 0.667), (-1.424, -0.012), (-1.549, -0.012)], pine)
for x in [-2.132, -1.603]:
    rectangle(x, -0.023, x + 0.254, 0.053)
rectangle(-1.96, 0.171, -1.53, 0.237)
serif(-1.027)
serif(-0.549)
rectangle(-0.591, 0.596, -0.286, 0.667)
rectangle(-0.59, 0.269, -0.285, 0.341)
raised(
    [(-0.458, 0.321), (-0.302, 0.342), (-0.094, 0.041), (0.005, 0.032), (0.005, -0.023), (-0.193, -0.023)], pine
)
serif(0.227)
for y in [-0.023, 0.599]:
    rectangle(0.182, y, 0.665, y + 0.069)
for y in [0.031, 0.525]:
    rectangle(0.592, y, 0.665, y + 0.091)
rectangle(0.211, 0.286, 0.543, 0.357)
rectangle(0.491, 0.233, 0.552, 0.424)
move(0, -0.191, 3.512, 0)
save("Voltaire_Letters")


# Etched glass with a gently arched top edge and a small profile
# above the restaurant name. A cream blind covers each transom.
def frost(j):
    return 1.206 + 0.079 * cos(pi * (j / 11 - 1))


for x in dining:
    for i in range(22):
        a = x - 1.228 + i * 2.456 / 22
        b = a + 2.456 / 22
        add(
            [(a, 0.808, 0.142), (b, 0.808, 0.142), (b, frost(i + 1), 0.142), (a, frost(i), 0.142)],
            [(0, 1, 2, 3)],
            "acb5ae",
        )
    for s in [-1, 1]:
        box(x + s * 0.612, 2.793, 0.145, 1.208, 0.744, 0.012, linen)
        box(x + s * 0.612, 2.427, 0.158, 1.207, 0.027, 0.027, "b5a68c")
    sign("VOLTAIRE", x, 0.882, 0.156, 0.52, 0.056, "67746a")
    add(
        [
            (x + u, v, 0.154)
            for u, v in [
                (-0.096, 1.016),
                (-0.054, 1.079),
                (-0.082, 1.154),
                (-0.062, 1.201),
                (0.008, 1.196),
                (0.047, 1.159),
                (0.061, 1.129),
                (0.042, 1.123),
                (0.03, 1.089),
                (-0.004, 1.086),
                (0.071, 1.011),
                (-0.009, 0.986),
            ]
        ],
        [tuple(range(12))],
        "657267",
    )
    for u, v in [(-0.048, 1.162), (-0.077, 1.131), (-0.084, 1.092), (-0.062, 1.058)]:
        oval(x + u, v, 0.155, 0.026, 0.031, 0.006, "819184", 6)
sign("boardhouse", 11.518, 3.813, 0.245, 6.419, 0.631, charcoal)
sign("Boardhouse", portal, 2.782, 0.195, 1.828, 0.246, ivory)
sign("HOTEL", portal, 2.535, 0.195, 0.566, 0.069, ivory)
save("Voltaire_Details")

# The paired standards appear on the April and July 2026 approaches.
for x in [-6.25, -4.044]:
    turned(x, -0.097, 0.512, [(0, 0.176), (0.482, 0.222), (0.504, 0.235), (0.553, 0.235)], "605d59")
    turned(x, 0.445, 0.512, [(0, 0.181), (0.015, 0.181)], shade)
    rod((x, 0.439, 0.512), (x, 1.123, 0.512), 0.022, "74543b")
    oval(x, 1.183, 0.512, 0.284, 0.221, 0.278, "47542c", 9)
    for i in range(13):
        a = i * 2 * pi / 13
        oval(
            x + 0.207 * cos(a),
            1.195 + 0.067 * sin(3 * a),
            0.512 + 0.186 * sin(a),
            0.128,
            0.128,
            0.131,
            ["4e602f", "57652d", "3c5025", "586733"][i % 4],
            6,
        )
for x in [3.452, 5.617, 10.434, 12.52]:
    turned(x, -0.147, 0.453, [(0, 0.128), (0.846, 0.196), (0.877, 0.201)], "bcb9ae", 6)
    for i in range(13):
        a = i * 2 * pi / 13
        rod(
            (x, 0.709, 0.453),
            (x + 0.152 * cos(a), 0.831 + 0.101 * (i % 4), 0.453 + 0.152 * sin(a)),
            0.028,
            ["667046", "6d8243", "445635"][i % 3],
            5,
        )
save("Voltaire_Pots")

# Small parking post standing parallel to the restaurant's left jamb.
rod((-3.684, -0.164, 0.741), (-3.684, 2.658, 0.741), 0.025, lead)
post = len(vertices)
box(0, 2.346, 0, 0.397, 0.689, 0.048, lead)
for s in [-1, 1]:
    start = len(vertices)
    box(0, 2.398, 0.028, 0.388, 0.523, 0.015, ivory)
    box(0, 2.398, 0.038, 0.366, 0.5, 0.015, "32517c")
    sign("P", 0, 2.406, 0.054, 0.209, 0.337, ivory)
    box(0, 2.073, 0.028, 0.383, 0.119, 0.026, "32517c")
    sign("30 MIN", 0, 2.075, 0.055, 0.311, 0.056, chalk)
    move(start, 0, 0, 0, pi if s < 0 else 0)
move(post, -3.684, 0, 0.741, pi / 2)
save("Voltaire_Post")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Voltaire.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
