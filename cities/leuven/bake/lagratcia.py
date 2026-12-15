"""Mercatorpad 9, Leuven.

blender -b --factory-startup --python cities/leuven/bake/lagratcia.py
"""

import itertools
import sys
from math import atan, cos, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, save, sign, turned

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right = -13.05, 4.47
span, mid = right - left, (left + right) / 2
piers = [-12.765, -7.095, -1.445, 4.185]
mullions = [piers[0] + i * 2.825 for i in range(7)]
levels = [4.185 + 3.005 * i for i in range(5)]
brick, shade, chalk = "967c6f", "6e574e", "eae6d9"
slate, iron, nickel = "393c43", "272b32", "b6b8b2"
navy, gold, brass = "1b2b38", "eee3c5", "b29465"
glass, stone = "535e63", "99948c"


def join(x, y, z, points, c):
    # Closed polygon in the plane of a window, looking from outdoors.
    add([(x + u, y + v, z) for u, v in points], [tuple(range(len(points)))], c)


def stroke(x, y, z, path, r, c):
    for (u, v), (s, t) in itertools.pairwise(path):
        rod((x + u, y + v, z), (x + s, y + t, z), r, c, 5)


# The screen of brown brick follows the square. The actual shop wall
# runs at an angle to it. Keep the space beneath all three bays open.
for x in piers:
    box(x, 1.899, 0.072, 0.571, 4.417, 0.606, brick)
for x in mullions:
    box(x, 10.214, 0.073, 0.561, 12.113, 0.607, brick)
for y in levels:
    box(mid, y, 0.078, span, 0.498, 0.606, brick)
# Returns over the river and at the east corner cover the old tile cut.
for x in [left + 0.121, right - 0.121]:
    box(x, 7.89, -2.116, 0.229, 16.494, 4.234, shade)
box(mid, 8.603, -1.796, span - 0.143, 9.247, 0.167, shade)
box(mid, 14.635, -0.062, span - 0.158, 3.141, 0.186, shade)
save("Lagratcia_Arcade")

# Cast concrete slabs, zinc sills and deeply shaded loggias. The
# topmost sill meets the pitched roof of the original city tile.
for floor, y in enumerate(levels):
    box(mid, y + 0.071, -0.581, span - 0.108, 0.134, 1.818, slate)
    box(mid, y - 0.188, -0.94, span - 0.11, 0.163, 2.597, "aba699" if not floor else "645f58")
    if floor == 4:
        continue
    for i, x in enumerate(mullions[:-1]):
        centre = x + 1.4125
        box(centre, y + 0.275, 0.249, 2.273, 0.069, 0.334, slate)
        if floor < 3:
            box(centre, y + 0.606, -1.511, 2.289, 0.749, 0.25, "807568")
            box(centre, y + 2.331, -1.511, 2.289, 0.912, 0.25, "74685e")
        box(x, y + 1.465, -0.841, 0.418, 2.799, 1.385, "817566")
box(mid, 16.508, -0.264, span + 0.089, 0.098, 1.463, "55565a")
# Rear edge at pavement level, enclosed at its short western return.
box(mid, 1.913, -4.357, span - 0.118, 4.488, 0.163, iron)
box(-12.103, 1.925, -1.098, 1.549, 4.313, 0.215, "4e4b46")
box(-11.367, 1.933, -0.879, 0.673, 4.181, 0.289, chalk)
box(3.716, 1.887, -3.897, 0.887, 4.231, 0.266, shade)
box(mid, 4.098, -2.907, span - 0.157, 0.278, 3.403, "aea79b")
# Shallow curved soffit turns around the doorway.
for k in range(14):
    a = 1.30 * k / 14
    b = 1.30 * (k + 1) / 14
    u = 3.925 - 2.612 * cos(a)
    d = -2.722 + 2.612 * sin(a)
    v = 3.925 - 2.612 * cos(b)
    e = -2.722 + 2.612 * sin(b)
    add(
        [
            (u, 3.752, d),
            (v, 3.752, e),
            (v, 3.988, e),
            (u, 3.988, d),
            (3.925, 3.752, -2.722),
            (3.925, 3.988, -2.722),
        ],
        [(0, 1, 2, 3), (0, 4, 1), (3, 2, 5)],
        "9c9284",
    )
    rod((u, 3.775, d), (v, 3.775, e), 0.031, slate)
save("Lagratcia_Slabs")

for floor, y in enumerate(levels[:-1]):
    for i, x in enumerate(mullions[:-1]):
        centre = x + 1.4125
        inset = 0.055 if floor == 3 else -1.296
        box(centre, y + 1.371, inset, 2.286, 2.206, 0.031, "3e4751" if (i + floor) % 3 == 1 else glass)
save("Lagratcia_Glass")
for floor, y in enumerate(levels[:-1]):
    for i, x in enumerate(mullions[:-1]):
        centre = x + 1.4125
        inset = 0.105 if floor == 3 else -1.243
        for dx in [-1.092, 0.248, 1.092]:
            box(centre + dx, y + 1.447, inset, 0.064, 2.412, 0.071, iron)
        for h in [0.352, 2.411]:
            box(centre, y + h, inset, 2.234, 0.091, 0.069, iron)
        for h in [0.382, 0.658, 0.947]:
            rod((x + 0.234, y + h, 0.258), (x + 2.582, y + h, 0.258), 0.026 if h > 0.92 else 0.018, nickel)
        if i in (0, 1, 3) and floor < 3:
            box(centre - 0.542, y + 0.618, -1.178, 0.997, 0.478, 0.036, "b9b1a3")
# Black curved street lamp carried by the pier beside the entrance.
x = -1.445
box(x, 3.231, 0.394, 0.153, 0.659, 0.102, iron)
for k in range(12):
    a = pi * k / 12
    b = pi * (k + 1) / 12
    rod(
        (x, 3.343 + 0.493 * sin(a), 0.882 - 0.451 * cos(a)),
        (x, 3.343 + 0.493 * sin(b), 0.882 - 0.451 * cos(b)),
        0.024,
        iron,
    )
rod((x, 3.341, 0.413), (x, 3.341, 1.468), 0.037, iron)
turned(x, 3.201, 1.353, [(0, 0.267), (0.05, 0.296), (0.176, 0.091), (0.224, 0.05)], iron, 18)
oval(x, 3.184, 1.353, 0.248, 0.076, 0.248, "cfc6ad")
save("Lagratcia_Rails")


# Paving continues under the canopy. The front edge follows the
# ground on the existing game tile, including its fall to the west.
def paving(u, d):
    return min(0.046, 0.039 + 0.0054 * u - 0.0037 * d)


# Alternating grey bands and paler pavers. Stagger the short joints.
x0, x1 = -12.902, 4.369
d0, d1 = -4.204, 1.077
columns, rows = 49, 26
pitch, depth = (x1 - x0) / columns, (d1 - d0) / rows
for j in range(rows):
    for i in range(-1, columns):
        u = x0 + pitch * (i + 0.5 * (j % 2))
        v = min(x1, u + pitch)
        u = max(u, x0)
        if v - u < 0.02:
            continue
        d = d0 + j * depth
        e = d + depth
        dark = (i + 3) % 9 < 2 or j in [7, 8, 21, 22]
        colours = ("777571", "777672", "7c7b76", "827e77") if dark else ("b9b3a5", "b7b2a1", "c3b9ab", "ada99e")
        add(
            [(x, paving(x, z), z) for x, z in [(u, d), (u, e), (v, e), (v, d)]],
            [(0, 1, 2, 3)],
            colours[(i * i + j * 13 + i * j) % 4],
        )
for u, v in itertools.pairwise([x0, -9, -5, -1, x1]):
    add(
        [(u, paving(u, d1), d1), (v, paving(v, d1), d1), (v, -0.135, d1), (u, -0.135, d1)],
        [(0, 3, 2, 1)],
        "686761",
    )
# Stone plinth at the second pier.
pedestal = -7.095
box(pedestal, 0.344, 3.12, 0.789, 1.079, 0.718, "8f9290")
box(pedestal, 0.89, 3.12, 0.802, 0.037, 0.724, "a7a5a0")
save("Lagratcia_Paving")


# Build the salon flat in its own frame, then rotate each part onto
# the oblique wall. Local z=0 is the plane of the shop windows.
def save_shop(part):
    move(0, 0, 0, -2.985, atan(0.199))
    save("Lagratcia_" + part)


panes = [-11.37, -9.327, -7.285, -5.243, -3.201, -1.159, -0.064, 1.349, 3.391]
box(-4.012, 1.883, -0.408, 14.806, 4.298, 0.162, "423a33")
for x in panes:
    box(x, 1.91, 0.042, 0.049, 4.236, 0.079, nickel)
for x in [-11.611, -7.285, -1.159, 3.628]:
    box(x, 1.935, 0.044, 0.403, 4.278, 0.14, "d4d0c4")
for h in [0.086, 3.028, 3.84]:
    box(-4.005, h, 0.028, 14.794, 0.057, 0.127, nickel)
box(-4.006, 3.468, -0.032, 14.797, 0.886, 0.078, navy)
box(-9.33, 1.403, -0.023, 4.072, 3.212, 0.065, "f5efea")
save_shop("Facade")

# Amber timber shelves, pale product boxes and glass bottles.
for i, x in enumerate([-6.214, -4.202, -2.162, -0.612, 2.431]):
    width = 1.797 if i != 3 else 0.807
    box(x, 1.546, -0.298, width, 2.977, 0.029, "765c49" if i != 0 else "bfb7ae")
    if i == 0:
        for j in range(14):
            box(x - 0.853 + j * 0.127, 1.536, -0.209, 0.067, 2.918, 0.102, "beb9b2")
        continue
    for shelf, y in enumerate([0.512, 1.025, 1.571, 2.119]):
        box(x, y, -0.177, width, 0.061, 0.27, "b79b71")
        for j in range(4 if i == 3 else 8):
            if j == (i * 3 + shelf * 5) % 8:
                continue
            dx = x - width * 0.37 + j * 0.18
            h = 0.084 + 0.048 * ((i + j + shelf) % 4)
            c = ["d8e6e2", "dba985", "e0d7be", "4c5956", "a37649"][(i + j + shelf) % 5]
            if (j + i + shelf) % 3:
                box(dx, y + 0.028 + h / 2, -0.117, 0.12, h, 0.101, c)
                box(dx, y + h * 0.68, -0.061, 0.083, 0.012, 0.008, slate)
            else:
                turned(dx, y + 0.032, -0.114, [(0, 0.051), (h * 0.77, 0.051), (h, 0.026)], c, 8)
                turned(dx, y + h, -0.114, [(0, 0.023), (0.083, 0.022)], gold, 7)
    for dx in [-0.27, 0.25]:
        rod((x + dx, 2.73, -0.162), (x + dx, 3.04, -0.162), 0.009, iron)
        turned(x + dx, 2.552, -0.163, [(0, 0.108), (0.076, 0.097), (0.192, 0.049)], "c28858", 10)
save_shop("Display")

for i in [2, 3, 4, 5, 7]:
    x = (panes[i] + panes[i + 1]) / 2
    box(x, 1.549, 0.008, panes[i + 1] - panes[i] - 0.033, 2.921, 0.009, "8b9b9f")
save_shop("Screen")

# Single glazed door in the third arcade bay, beside the wall lamp.
door = 0.6425
box(door, 1.487, -0.052, 1.398, 3.069, 0.043, "37413e")
for dx in [-0.635, 0.635]:
    box(door + dx, 1.314, 0.026, 0.067, 2.622, 0.096, slate)
for y in [0.117, 2.619]:
    box(door, y, 0.026, 1.323, 0.117, 0.086, slate)
box(door, 1.315, -0.013, 1.195, 2.372, 0.028, "6a5142")
box(door, 1.375, 0.011, 1.128, 2.203, 0.024, "524e4b")
for x in [-0.427, 0.413]:
    box(door + x, 1.307, 0.028, 0.027, 2.366, 0.017, "917b60")
box(door, 1.124, 0.043, 1.209, 0.305, 0.029, "b4ad9c")
box(door, 0.203, 0.037, 1.319, 0.093, 0.017, nickel)
rod((door - 0.509, 0.882, 0.159), (door - 0.509, 1.766, 0.159), 0.023, nickel)
for h in [0.909, 1.719]:
    rod((door - 0.509, h, 0.019), (door - 0.509, h, 0.165), 0.021, nickel)
box(-0.246, 1.359, 0.099, 0.149, 0.271, 0.104, iron)
sign("9", -0.246, 1.409, 0.163, 0.051, 0.081, gold)
box(-0.246, 1.308, 0.159, 0.079, 0.011, 0.029, brass)
save_shop("Door")

# Window print. Original colour blocks and line work recall the half
# portrait, the fingertips and the narrow column of beauty terminology.
X = -9.355
blush, peach, sepia = "d5a890", "edc5b7", "7c534a"
join(
    X,
    0,
    0.014,
    [(-1.734, 0.063), (-1.539, 0.338), (-0.694, 0.625), (-0.613, 1.291), (-0.036, 1.179), (-0.036, 0.068)],
    blush,
)
join(
    X,
    0,
    0.023,
    [
        (-0.037, 0.775),
        (-0.462, 1.053),
        (-0.713, 1.561),
        (-0.787, 2.214),
        (-0.693, 2.584),
        (-0.472, 2.938),
        (-0.032, 2.988),
    ],
    peach,
)
join(
    X,
    0,
    0.026,
    [
        (-0.756, 1.857),
        (-0.788, 2.291),
        (-0.657, 2.683),
        (-0.439, 2.924),
        (-0.035, 3.012),
        (-0.035, 2.776),
        (-0.309, 2.763),
        (-0.622, 2.426),
    ],
    "bc8b73",
)
stroke(X, 0, 0.033, [(-0.612, 2.241), (-0.383, 2.338), (-0.154, 2.262)], 0.016, sepia)
stroke(X, 0, 0.034, [(-0.613, 2.093), (-0.431, 2.034), (-0.324, 2.033), (-0.174, 2.101)], 0.021, sepia)
for k in range(5):
    u = -0.586 + 0.062 * k
    stroke(X, 0, 0.035, [(u, 2.059), (u - 0.045, 2.008)], 0.009, sepia)
stroke(X, 0, 0.034, [(-0.155, 2.066), (-0.097, 1.81), (-0.164, 1.687), (-0.058, 1.637)], 0.009, "b67a68")
join(
    X, 0, 0.035, [(-0.319, 1.397), (-0.15, 1.461), (-0.041, 1.438), (-0.042, 1.293), (-0.151, 1.316)], "b76967"
)
for j in range(3):
    stroke(
        X,
        0,
        0.049,
        [(-0.683 + j * 0.151, 0.205), (-0.529 + j * 0.129, 0.587), (-0.21 + j * 0.053, 0.983 - j * 0.131)],
        0.07,
        "ecc5ac",
    )
    stroke(
        X,
        0,
        0.125,
        [(-0.263 + j * 0.053, 0.891 - j * 0.131), (-0.224 + j * 0.053, 0.946 - j * 0.131)],
        0.043,
        "fae4da",
    )
for j, (text, w, h) in enumerate(
    [
        ("pure", 0.624, 0.173),
        ("care", 0.772, 0.142),
        ("SKIN", 0.881, 0.212),
        ("fresh", 0.864, 0.211),
        ("brow", 0.844, 0.181),
        ("EYE", 0.829, 0.206),
        ("rose", 0.846, 0.166),
        ("lips", 0.774, 0.185),
        ("serum", 0.784, 0.139),
        ("skincare", 1.358, 0.204),
        ("medical", 1.186, 0.161),
        ("pores", 0.774, 0.152),
    ]
):
    sign(text, X + 0.098 + w / 2, 2.86 - j * 0.236, 0.026, w, h, "765b56" if j % 3 == 2 else "ac968b")
save_shop("Poster")

# The name is inside the narrow transom above the print.
for x, w in [(-10.302, 1.778), (-4.171, 1.739), (2.323, 1.673)]:
    sign("LAGRATCIA", x, 3.511, 0.034, w, 0.19, gold)
    box(x, 3.338, 0.037, w - 0.041, 0.014, 0.017, brass)
    sign("SKINCARE", x, 3.254, 0.034, 0.754, 0.071, "b6b1a2")
sign("WELKOM", door, 2.839, 0.038, 1.013, 0.115, gold)
sign("LAGRATCIA", door, 1.138, 0.067, 0.948, 0.097, slate)
save_shop("Sign")

# Stationary bronze cartographer. A belted gown, cap and brass
# meridians make the globe legible from either side of the arcade.
green, patina, deep = "507369", "809b88", "314b47"
box(0, 0.026, 0, 0.564, 0.052, 0.372, deep)
for side in [-1, 1]:
    u = side * 0.144
    oval(u, 0.097, 0.083, 0.086, 0.055, 0.171, deep)
    turned(u, 0.063, 0.017, [(0, 0.073), (0.244, 0.063), (0.485, 0.093)], green, 10)
loft(
    [
        (0, 0.305, -0.023, 0.302, 0.183),
        (0, 0.369, -0.019, 0.31, 0.181),
        (0, 0.844, -0.032, 0.221, 0.143),
        (0, 0.911, -0.031, 0.197, 0.139),
        (0, 1.157, -0.022, 0.266, 0.16),
        (0, 1.219, -0.024, 0.151, 0.117),
    ],
    green,
    18,
)
for j in range(13):
    a = 2 * pi * j / 13
    r = 0.013 if j % 2 else 0.009
    rod(
        (0.301 * cos(a), 0.323, -0.019 + 0.178 * sin(a)),
        (0.205 * cos(a), 0.912, -0.036 + 0.134 * sin(a)),
        r,
        patina,
        6,
    )
loft([(0, 0.815, -0.014, 0.226, 0.155), (0, 0.883, -0.017, 0.222, 0.149)], deep)
oval(0, 0.857, 0.134, 0.043, 0.039, 0.013, "ad9264")
for side in [-1, 1]:
    rod((side * 0.15, 1.205, 0.038), (side * 0.037, 0.91, 0.134), 0.038, patina)
    rod((side * 0.225, 1.127, -0.021), (side * 0.291, 0.902, 0.074), 0.095, green)
    oval(side * 0.248, 1.091, -0.019, 0.097, 0.143, 0.115, green)
rod((-0.29, 0.923, 0.087), (-0.078, 1.209, 0.191), 0.077, green)
oval(-0.073, 1.217, 0.197, 0.055, 0.085, 0.051, patina)
rod((0.299, 0.901, 0.097), (0.322, 0.954, 0.282), 0.078, green)
oval(0.296, 0.967, 0.304, 0.083, 0.042, 0.076, patina)
turned(0, 1.151, -0.015, [(0, 0.098), (0.16, 0.103)], patina)
oval(-0.008, 1.356, 0.018, 0.131, 0.162, 0.125, patina, 16)
oval(-0.01, 1.365, 0.143, 0.024, 0.044, 0.024, "8aac98")
for s in [-1, 1]:
    oval(0.124 * s, 1.371, 0.016, 0.027, 0.039, 0.02, green)
    rod((-0.009 + s * 0.028, 1.42, 0.133), (-0.009 + s * 0.081, 1.412, 0.122), 0.013, deep, 5)
    oval(-0.009 + s * 0.056, 1.391, 0.135, 0.015, 0.006, 0.009, deep, 7)
loft(
    [(0, 1.175, 0.105, 0.032, 0.029), (0, 1.23, 0.109, 0.081, 0.047), (0, 1.307, 0.073, 0.118, 0.089)], deep, 12
)
turned(-0.01, 1.46, 0.013, [(0, 0.119), (0.02, 0.171), (0.044, 0.17), (0.081, 0.128), (0.094, 0.088)], deep)
oval(0.223, 1.119, 0.235, 0.164, 0.164, 0.164, "52766a", 16)
for k in range(22):
    a = k * pi / 11
    b = (k + 1) * pi / 11
    for ring in (
        lambda t: (0.223 + 0.176 * cos(t), 1.119 + 0.176 * sin(t), 0.235),
        lambda t: (0.223 + 0.145 * cos(t), 1.119 + 0.077 * cos(t), 0.235 + 0.165 * sin(t)),
    ):
        rod(ring(a), ring(b), 0.009, "998958", 5)
move(0, pedestal, 0.911, 3.12, -0.12)
sign("MERCATOR", pedestal, 0.745, 3.485, 0.438, 0.057, "353536")
sign("1512   1594", pedestal, 0.645, 3.485, 0.329, 0.038, "474645")
save("Lagratcia_Bronze")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Lagratcia.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
