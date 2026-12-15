"""Fly bikes, Gebroeders Massantstraat 46.

blender -b --factory-startup --python cities/leuven/bake/fly_bikes.py
"""

import sys
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, save, sign, vertices
from display_bicycle import bicycle, ring

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(282)

chalk, paper, grey, silver = "f9f8ef", "fffefa", "c6c6bd", "b6bcc2"
black, iron, coal, zinc = "181b20", "2e3340", "282832", "73767b"
plaster, cream, sand, floor = "eae8df", "e2d9c6", "d2be99", "7f7770"
green, peach, gold = "8cca9b", "e8956e", "efd696"
left, right, center, width = -5.51, 4.95, -0.28, 10.46
windows = [(-5.177, -1.902), (0.564, 4.577)]
eaves, ridge = 6.79, 9.17


def bay(x0, x1, y0, y1, z, depth, colour):
    box((x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, depth, colour)


def face(points, colour):
    add(points, [tuple(range(len(points)))], colour)


# Aligned with the surveyed front between the two party walls. The
# raised left and right sills stop at different finishes on the piers.
bay(left, right, 2.647, eaves, -0.154, 0.308, plaster)
bay(left, right, -0.243, eaves, -6.254, 4.72, "b8a890")
for x in (left + 0.076, right - 0.076):
    box(x, 3.273, -2.046, 0.152, 7.034, 3.484, "c4b8aa")
for a, b in windows:
    bay(a, b, 0.221, 0.806, -0.071, 0.151, plaster)
save("FlyBikes_Lime")

# Dark stone and white masonry. Black cladding stops abruptly at
# the door, where the opposite pier shows old brick through mortar.
for a, b in windows:
    bay(a, b, -0.186, 0.235, -0.059, 0.141, black)
    bay(a - 0.006, b + 0.006, 0.798, 0.852, -0.014, 0.19, zinc)
    bay(a, b, 0.826, 0.858, 0.027, 0.141, silver)
    for x in (a + 0.021, b - 0.021):
        box(x, 1.743, -0.035, 0.042, 1.854, 0.121, silver)
    for y in (0.887, 2.621):
        box((a + b) / 2, y, -0.035, b - a, 0.051, 0.119, silver)
for a, b in [(left, -5.177), (-1.902, -1.333), (4.577, right)]:
    bay(a, b, -0.19, 2.647, -0.12, 0.25, coal)
    for i in range(6):
        bay(a, b, i * 0.44, i * 0.44 + 0.436, 0.013, 0.022, black if i % 2 else "1c1e23")
bay(0.048, 0.564, -0.224, 2.647, -0.122, 0.244, "c6bda8")
for row in range(34):
    for k in range(3):
        x = 0.139 + 0.161 * k + row % 2 * 0.017
        c = rng.choice(("ba886d", "af775e", "9f6154", "d4c5af", "dfd8c6", "dfd6bf", "e0d9c9", "beb098"))
        if row > 14 and rng.random() < 0.76:
            c = "d2c8b6"
        if rng.random() < 0.814:
            box(
                x,
                0.034 + row * 0.078,
                0.005,
                rng.uniform(0.087, 0.175),
                0.066,
                0.016,
                c,
                rng.uniform(-0.034, 0.034),
            )
        if rng.random() < 0.56:
            oval(
                x + 0.024,
                0.042 + row * 0.078,
                0.013,
                0.038,
                0.027,
                0.004,
                rng.choice((cream, grey, "dad3bb")),
                6,
            )
save("FlyBikes_Piers")

# The door is the broad leaf on the right, with a continuous fanlight.
bay(-1.333, 0.048, -0.094, 0.128, -0.053, 0.38, grey)
bay(-1.324, 0.04, 0.128, 0.14, -0.056, 0.37, silver)
for x in (-1.303, -0.883, 0.016):
    box(x, 1.393 if x != -0.883 else 1.231, -0.067, 0.059, 2.513 if x != -0.883 else 2.18, 0.152, silver)
for y, h in ((0.178, 0.093), (2.259, 0.111), (2.619, 0.048)):
    box(-0.646, y, -0.069, 1.315, h, 0.148, silver)
for x in (-0.834, -0.041):
    box(x, 1.21, -0.053, 0.038, 2.013, 0.119, "d5d7d6")
box(-1.084, 1.02, -0.061, 0.393, 0.087, 0.146, silver)
for y in (1.13, 1.236, 1.342):
    box(-1.088, y, -0.105, 0.347, 0.028, 0.012, grey)
box(-0.839, 1.043, 0.019, 0.089, 0.204, 0.041, zinc)
for y in (0.992, 1.135):
    rod((-0.839, y, 0.033), (-0.839, y, 0.112), 0.017, silver)
rod((-0.839, 0.976, 0.112), (-0.839, 1.15, 0.112), 0.019, grey)
# Board and papers, with no invented hours or phone numbers.
box(-1.617, 1.52, 0.046, 0.308, 0.342, 0.048, iron)
box(-1.617, 1.52, 0.073, 0.283, 0.322, 0.009, paper)
box(-0.446, 1.277, -0.089, 0.306, 0.21, 0.008, "f2f1e7")
for x, y, n, z in ((-1.617, 1.576, 6, 0.082), (-0.446, 1.344, 7, -0.083)):
    for i in range(n):
        box(x, y - i * 0.021, z, 0.21 - i % 3 * 0.033, 0.007, 0.004, zinc)
# White transfer on the leaf.
for s in (-1, 1):
    ring(-0.444 + s * 0.079, 1.605, -0.09, 0.05, 0.005, paper, count=12)
    box(-0.444 + s * 0.044, 1.642, -0.09, 0.112, 0.012, 0.004, paper, -s * 0.594)
save("FlyBikes_Door")
for a, b in windows:
    bay(a + 0.041, b - 0.041, 0.911, 2.598, -0.08, 0.006, "668196")
bay(-1.288, 0.006, 0.199, 2.607, -0.116, 0.006, "4f6979")
save("FlyBikes_Screen")


# Flat, screw-fixed name board with the three-service line along its
# lower edge. The orange oval splits the two outlined words on the right.
box(center, 3.187, 0.049, 7.982, 0.911, 0.081, "222631")
for j in range(19):
    for y in (2.771, 3.603):
        rod((-4.196 + j * 0.435, y, 0.088), (-4.196 + j * 0.435, y, 0.099), 0.012, grey, 6)
oval(1.896, 3.446, 0.091, 0.287, 0.101, 0.009, peach, 24)
# The enamel street plaque and downpipe sit beyond the board.
box(4.524, 2.857, 0.031, 0.484, 0.204, 0.034, zinc)
box(4.524, 2.857, 0.051, 0.469, 0.187, 0.011, chalk)
rod((4.876, 0, 0.074), (4.876, 6.795, 0.074), 0.054, zinc)
rod((4.876, 6.795, 0.074), (4.631, 6.85, 0.201), 0.055, silver)
for y in (1, 2.622, 5.08, 6.527):
    rod((4.876, y, 0.074), (4.876, y + 0.035, 0.074), 0.061, iron)
for y in (4.064, 6.368):
    box(1.189, y, 0.038, 0.128, 0.195, 0.065, zinc)
    rod((1.189, y, 0.041), (1.189, y + 0.184, 0.885), 0.018, zinc)
    rod((1.189, y + 0.184, 0.877), (1.189, y + 0.19, 0.931), 0.022, black)
save("FlyBikes_Signs")


def bold(word, x, y, w, h):
    for i in (-1, 0, 1):
        sign(word, x + i * h * 0.036, y, 0.094 + i * 0.001, w, h, green)


bold("FLYBIKES", -2.081, 3.33, 4.118, 0.471)
for x, word, w in [(-3.157, "VERKOOP", 1.985), (-0.541, "ONDERHOUD", 2.57), (2.278, "HERSTELLINGEN", 2.637)]:
    bold(word, x, 2.931, w, 0.143)
for word, x, w, h in [
    ("VELO", 0.822, 1.486, 0.168),
    ("DE", 1.896, 0.364, 0.099),
    ("VILLE", 2.897, 1.36, 0.168),
]:
    sign(word, x, 3.446, 0.105, w, h, paper)
start = len(vertices)
sign("Custom made in Germany", 1.968, 3.195, 0.099, 2.887, 0.174, gold)
for j in range(start, len(vertices)):
    x, z, y = vertices[j]
    vertices[j] = (x + 0.257 * (y - 3.195), z, y)
sign("GEBROEDERS", 4.524, 2.906, 0.063, 0.261, 0.034, iron)
sign("MASSANT", 4.524, 2.854, 0.063, 0.417, 0.053, iron)
sign("STRAAT", 4.524, 2.791, 0.063, 0.202, 0.033, iron)
sign("46", -1.628, 1.935, 0.033, 0.158, 0.106, silver)
sign("FLYBIKES", -1.617, 1.63, 0.087, 0.245, 0.042, coal)
sign("DEALER", -0.444, 1.486, -0.085, 0.277, 0.049, chalk)
save("FlyBikes_Letters")

# Three sash windows with a narrow border and a floral key above the
# reveal. The dark edge breaks at the head of the outside two lights.
upper = (-3.476, center, 2.916)
for x in upper:
    bay(x - 0.603, x + 0.603, 3.866, 5.949, 0.029, 0.022, "43526a")
# Round-headed attic light over the middle sash.
box(center, 7.161, 0.038, 0.698, 0.641, 0.042, "324153")
face(
    [(center, 7.479, 0.058)]
    + [(center + 0.349 * cos(k * pi / 16), 7.479 + 0.349 * sin(k * pi / 16), 0.058) for k in range(17)],
    "324153",
)
save("FlyBikes_Glass")
for y in (2.647, 3.771, 6.463, 6.718):
    box(center, y, 0.022, width, 0.067, 0.089, cream if y == 6.463 else plaster)
for section in range(11):
    y = 3.951 + section * 0.22
    for a, b in [(left, upper[0] - 0.696), (upper[-1] + 0.696, right)] + [
        (x + 0.697, x + 2.499) for x in upper[:2]
    ]:
        bay(a, b, y, y + 0.01, 0.003, 0.007, "bdbcb5")
for x in upper:
    box(x, 3.817, 0.061, 1.536, 0.089, 0.243, grey)
    box(x, 6.093, 0.051, 1.416, 0.048, 0.09, iron)
    box(x, 5.997, 0.072, 1.287, 0.128, 0.122, cream)
    box(x, 4.537, 0.061, 1.142, 0.058, 0.043, silver)
    box(x, 5.232, 0.061, 0.043, 1.389, 0.043, silver)
    for s in (-1, 1):
        box(x + s * 0.564, 4.907, 0.062, 0.054, 2.068, 0.048, silver)
        box(x + s * 0.626, 4.967, 0.078, 0.081, 2.233, 0.127, plaster)
        box(x + s * 0.685, 4.967, 0.071, 0.048, 2.233, 0.125, iron)
        box(x + s * 0.697, 5.512, 0.121, 0.143, 0.052, 0.049, grey)
        for k in range(4):
            oval(
                x + s * (0.128 + k * 0.091), 6.143 - 0.014 * k, 0.098, 0.067, 0.056 - 0.007 * k, 0.037, iron, 8
            )
    box(x, 6.104, 0.13, 0.156, 0.295, 0.081, iron)
    for k in range(8):
        oval(
            x + 0.086 * cos(k * pi / 4),
            6.124 + 0.086 * sin(k * pi / 4),
            0.167,
            0.038,
            0.046,
            0.039,
            "434652",
            7,
        )
    oval(x, 6.124, 0.18, 0.067, 0.067, 0.063, iron, 8)
    oval(x, 5.954, 0.173, 0.05, 0.064, 0.035, "3b3e50", 7)
save("FlyBikes_Sashes")


# Roof slopes meet on a straight ridge. Raised clay seams, folded
# verge and two short lengths of zinc gutter frame the little gable.
for x in (left, right):
    face([(x, eaves, 0), (x, ridge, -4.31), (x, eaves, -8.62)], "a7897c")
for z in (0, -8.62):
    face([(left, eaves, z), (right, eaves, z), (right, ridge, -4.31), (left, ridge, -4.31)], "795a4b")
    for j in range(56):
        x = left + 0.048 + 0.188 * j
        rod((x, eaves, z), (x, ridge, -4.31), 0.032, "8b6857", 6)
    for k in range(1, 13):
        xz = z + (-4.31 - z) * k / 13
        box(center, eaves + (ridge - eaves) * k / 13, xz, width, 0.041, 0.058, "6a5149")
rod((left, ridge, -4.31), (right, ridge, -4.31), 0.087, "a37b65")
face([(center - 1.248, eaves, 0), (center + 1.248, eaves, 0), (center, 8.296, 0)], plaster)
for s in (-1, 1):
    face(
        [
            (center + 1.248 * s, eaves, 0),
            (center, 8.296, 0),
            (center, 8.296, -2.945),
            (center + 1.248 * s, eaves, -2.945),
        ],
        "995e40",
    )
    for k in range(1, 8):
        x = center + s * 1.248 * k / 8
        y = 8.296 - (8.296 - eaves) * k / 8
        rod((x, y, 0), (x, y, -2.815), 0.037, "bd7753")
    rod((center + 1.28 * s, eaves, 0.048), (center, 8.324, 0.048), 0.083, iron, 6)
    box(center + s * 0.387, 7.144, 0.039, 0.074, 0.679, 0.103, iron)
    rod((center + s * 1.261, eaves + 0.022, 0.053), (center + s * 5.228, eaves + 0.022, 0.053), 0.094, zinc)
    for k in range(6):
        x = center + s * (1.398 + 0.721 * k)
        rod((x, eaves + 0.022, 0.053), (x + s * 0.029, eaves + 0.022, 0.053), 0.102, iron)
ring(center, 7.486, 0.062, 0.386, 0.037, iron, 0, pi, 18)
box(center, 6.854, 0.071, 0.927, 0.077, 0.171, grey)
oval(center, 7.908, 0.124, 0.082, 0.115, 0.069, iron, 8)
save("FlyBikes_Roof")

# Raised platforms leave the central aisle down at entrance level.
# Four display bikes sit on timber, with a workbench at the rear.
box(center, 0.057, -1.994, 10.177, 0.133, 3.825, floor)
box(center, 2.733, -1.994, 10.194, 0.198, 3.825, cream)
box(center, 1.29, -3.891, 10.208, 2.694, 0.073, "90877c")
# Timber counter and two spare wheels seen through the centre door.
box(-0.664, 0.538, -3.22, 1.941, 0.892, 0.637, "58483a")
for k in range(18):
    box(-1.565 + 0.106 * k, 0.543, -2.889, 0.099, 0.766, 0.035, "8a6e53" if k % 3 else "7e624e")
box(-0.664, 0.983, -3.22, 2.053, 0.072, 0.777, sand)
box(-1.178, 1.131, -3.164, 0.086, 0.312, 0.113, iron)
box(-1.178, 1.312, -3.135, 0.492, 0.307, 0.069, black)
for x in (-0.718, 0.028):
    ring(x, 1.851, -3.763, 0.318, 0.026, coal)
    ring(x, 1.851, -3.763, 0.288, 0.009, silver)
    rod((x, 1.851, -3.85), (x, 1.851, -3.693), 0.029, iron)
    for k in range(14):
        rod(
            (x, 1.851, -3.763),
            (x + 0.289 * cos(k * pi / 7), 1.851 + 0.289 * sin(k * pi / 7), -3.763),
            0.005,
            silver,
            5,
        )
for a, b in windows:
    bay(a - 0.113, b + 0.132, 0.116, 0.854, -0.752, 1.267, "c8ac83")
    for k in range(9):
        bay(a - 0.113, b + 0.131, 0.852, 0.867, -0.187 - k * 0.141, 0.138, sand if k % 3 else "ccb389")
    bay(a, b, 1.039, 1.185, -3.479, 0.622, "9c724c")
    for k in range(4):
        x = a + 0.311 + k * 0.834
        box(x, 0.573, -3.561, 0.741, 0.944, 0.526, "636566")
        box(x, 0.944, -3.291, 0.209, 0.034, 0.056, silver)
        box(x, 1.879, -3.784, 0.781, 1.051, 0.067, "675a4e")
        for h in (1.581, 1.953):
            box(x, h, -3.602, 0.749, 0.321, 0.247, "857467")
            for t in range(3):
                box(
                    x - 0.24 + t * 0.246,
                    h,
                    -3.387,
                    0.215,
                    0.279,
                    0.221,
                    rng.choice(("313c46", "1d252c", "a35238", "b2a378")),
                )
                box(x - 0.24 + t * 0.246, h + 0.084, -3.269, 0.104, 0.047, 0.016, silver)
    for x in (a + 0.169, (a + b) / 2, b - 0.161):
        box(x, 0.936, -0.236, 0.247, 0.139, 0.174, chalk)
        for t in range(21):
            box(
                x + rng.uniform(-0.109, 0.109),
                1.051,
                -0.23 + rng.uniform(-0.061, 0.063),
                0.024,
                rng.uniform(0.152, 0.354),
                0.017,
                rng.choice(("374d32", "6c8455", "506e52")),
                rng.uniform(-0.278, 0.278),
            )
    for z in (-0.702, -2.33):
        box((a + b) / 2, 2.587, z, 2.118, 0.081, 0.151, silver)
save("FlyBikes_Room")
for a, b in windows:
    for z in (-0.702, -2.33):
        box((a + b) / 2, 2.537, z, 2.066, 0.024, 0.133, "fff1c8")
save("FlyBikes_Led")
for x, c, step, z in (
    (-4.311, "df3d24", False, -0.534),
    (-2.898, "9db4b1", True, -1.018),
    (1.485, "272e3a", False, -0.524),
    (3.487, paper, True, -0.82),
):
    bicycle(x, 0.871, c, step, z)
    # Product label hanging from the bar.
    u = x + (-0.246 if step else 0.246)
    rod((u, 1.883, z + 0.219), (u, 1.738, z + 0.219), 0.003, iron, 5)
    box(u, 1.707, z + 0.219, 0.085, 0.056, 0.005, "ffe4a0")
save("FlyBikes_Cycles")

# Shallow pavers, coloured kerb and small covers at the threshold.
# The slab drops by about 15 mm from wall to road on this stretch.
box(center, -0.034, 0.761, width, 0.109, 1.511, "635f5c")
for row in range(5):
    n = 27 + row % 2
    for i in range(n):
        d = 0.135 + row * 0.273
        box(
            left + (i + 0.5) * width / n,
            -0.037 - d * 0.01,
            d,
            width / n - 0.004,
            0.156,
            0.269,
            rng.choice(("90908b", "9b9b99", "888884", "959597")),
        )
for i in range(18):
    x = left + (i + 0.5) * width / 18
    box(x, -0.032, 1.446, width / 18 - 0.004, 0.127, 0.157, "898784")
    box(x, 0.032, 1.446, width / 18 - 0.012, 0.006, 0.146, "d2b345" if i % 2 else "ede7dc")
box(-0.683, 0.04, 0.346, 0.452, 0.016, 0.367, iron)
for i in range(7):
    box(-0.859 + i * 0.058, 0.049, 0.346, 0.02, 0.006, 0.319, zinc)
box(0.728, 0.046, 0.346, 0.155, 0.015, 0.153, iron)
box(0.728, 0.056, 0.346, 0.094, 0.009, 0.093, "dbc159")
save("FlyBikes_Footway")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/FlyBikes.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
