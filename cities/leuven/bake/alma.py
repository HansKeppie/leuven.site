"""Alma 2 from Edward Van Evenstraat and Parkstraat.

blender -b --factory-startup --python cities/leuven/bake/alma.py
"""

from itertools import pairwise
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(279)
brick, edge, sill = "b77051", "915038", "adaeab"
frame, trim, silver = "495872", "333e54", "d3d9d7"
white, dark, lit = "faf6e9", "2e303c", "ffb86e"


# Both walls follow the bearings of the packed footprint. The entrance stands
# one bay ahead of the long wall. Windows on the inner return face to the left.
def panels():
    for x, z, endx, endz in [
        (-22, -4.65, -4.88, -3.97),
        (-4.88, -3.97, 8.64, -3.61),
        (8.64, -3.61, 8.36, 13.58),
    ]:
        mark = len(vertices)
        yield hypot(endx - x, endz - z)
        move(mark, x, 0, z, -atan2(endz - z, endx - x))


for span in panels():
    box(span / 2, 7.968, -0.07, span + 0.02, 16.804, 0.324, brick)
    box(span / 2, 16.454, 0.02, span + 0.075, 0.169, 0.33, edge)
save("Alma_Brick")


# The width of each run determines the rhythm of the mullions. Leave a
# narrow stair light in the west gable and glass behind the entrance hall.
def lights():
    for wall, span in enumerate(panels()):
        if wall == 0:
            yield 8.98, 1.53, 8.16, 15.31, 1
        else:
            for n in range(4):
                if n == 0 and wall == 1:
                    continue
                yield span / 2, span - 0.46, 2.44 + 3.974 * n, 2.02, 13 if wall == 2 else 11


for x, w, y, h, count in lights():
    box(x, y, 0.106, w, h, 0.038, "617785")
save("Alma_Glass")
for x, w, y, h, count in lights():
    for s in (-1, 1):
        box(x, y + s * h / 2, 0.153, w + 0.153, 0.099, 0.129, sill)
    for i in range(count + 1):
        box(x - w / 2 + i * w / count, y, 0.16, 0.095, h, 0.072, silver)
    if count == 1:
        for i in range(8):
            box(x, 1.12 + i * 1.973, 0.156, w, 0.651, 0.042, "666366")
            box(x, 1.423 + i * 1.973, 0.168, w, 0.085, 0.074, silver)
    else:
        for i in range(count):
            if rng.random() < 0.39:
                size = rng.uniform(0.23, 1.67)
                u = x - w / 2 + (i + 0.5) * w / count
                box(u, y + (h - size) / 2, 0.142, w / count - 0.08, size, 0.021, "c4c6bc")
    box(x, y + 0.6, 0.148, w, 0.051, 0.041, silver)

# The roof of the tile has a cut behind the vestibule. Close the join.
box(0, 16.366, -4.084, 10.02, 0.066, 0.687, "ada89e")
box(0, 4.994, -3.488, 16.54, 1.523, 0.66, trim)
box(0, 5.782, -3.481, 16.68, 0.086, 0.712, silver)
box(0, 2.113, -3.35, 16.45, 4.27, 0.176, "342e37")
for i in range(21):
    box(0.81 * (i - 10), 2.132, -3.236, 0.056, 4.26, 0.158, frame)
for y in [0.24, 1.196, 2.526, 3.514, 4.22]:
    box(0, y, -3.231, 16.52, 0.069, 0.091, frame)
for i in range(-4, 5):
    box(1.74 * i, 2.057, -3.072, 0.174, 4.12, 0.147, "b03f38")
for x in [-6.4, 6.18]:
    box(x, 1.395, -3.117, 1.27, 1.612, 0.07, "996344")
    for i in range(3):
        for j in range(3):
            box(
                x + (i - 1) * 0.38,
                1.35 + (j - 1) * 0.482,
                -3.069,
                0.327,
                0.416,
                0.012,
                rng.choice([silver, "d98257", "6b97a5", "c7a338"]),
            )

# Inner entrance. The second row of strips is visible through the glazing.
for i in [-1.5, -0.5, 0.5, 1.5]:
    x = i * 1.23
    box(x, 1.23, -2.985, 1.22, 2.448, 0.11, trim)
    box(x, 1.272, -2.917, 1.078, 2.234, 0.036, "4c3a37")
    box(x, 1.096, -2.889, 1.074, 0.186, 0.023, "acafab")
    sign("alma2", x, 1.094, -2.871, 0.489, 0.102, dark)
    box(x, 1.93, -2.898, 0.95, 0.04, 0.06, "8a6c58")
box(0, 0.032, -1.471, 4.92, 0.175, 2.935, dark)
for k in range(32):
    box(0, 0.122, -0.117 - k * 0.087, 4.85, 0.016, 0.036, trim)
for x in [-4.26, 4.26]:
    box(x, 1.439, -2.053, 0.134, 2.92, 0.127, "952f2d")
    box(x, 1.366, -1.973, 0.356, 0.505, 0.042, white)
    for k in range(4):
        box(x, 1.462 - k * 0.061, -1.945, 0.221, 0.031, 0.021, frame)
box(0, 5.24, -3.023, 7.16, 1.064, 0.493, trim)

# Slender blue vestibule and the glazed roof edge.
box(0, 3.774, -1.543, 9.842, 0.21, 3.502, frame)
box(0, 3.914, -1.545, 9.907, 0.091, 3.549, sill)
box(0, 3.651, -1.543, 9.57, 0.055, 3.211, dark)
box(0, 3.866, 0.261, 0.192, 0.156, 0.19, dark)
save("Alma_Frame")


# Each run has an independent doorway. The side entrance is nearest the
# front corner on the path from Edward Van Evenstraat.
def faces():
    for x, z, angle, ends, first, last in [
        (0, 0, 0, [-4.81, -2.48, -1.24, 0, 1.24, 2.48, 4.83], 1, 4),
        (-4.81, -1.611, -pi / 2, [-1.612, -0.726, 0.417, 1.611], 1, 2),
        (4.83, -1.611, pi / 2, [-1.611, 0, 1.611], -1, -1),
    ]:
        mark = len(vertices)
        yield ends, first, last
        move(mark, x, 0, z, angle)


for ends, first, last in faces():
    for x in ends:
        box(x, 1.764, 0.062, 0.143, 4.026, 0.166, frame)
    for k, (a, b) in enumerate(pairwise(ends)):
        w, x = b - a, (a + b) / 2
        if first <= k <= last:
            box(x, 2.511, 0.045, w, 0.114, 0.175, trim)
            for side in (-1, 1):
                box(x + side * (w / 2 - 0.1), 1.281, 0.053, 0.053, 2.351, 0.102, trim)
            box(x, 2.418, 0.015, w, 0.069, 0.11, frame)
            box(x, 1.159, 0.098, w - 0.18, 0.248, 0.023, "b8bbb5")
            handle = x + (w / 2 - 0.147) * (1 if (k - first) % 2 == 0 else -1)
            box(handle, 1.166, 0.142, 0.137, 0.169, 0.061, silver)
            box(handle, 1.167, 0.206, 0.051, 0.148, 0.074, sill)
            sign("alma2", x, 1.167, 0.114, 0.58, 0.139, dark)
            box(x, 0.029, 0.065, w, 0.279, 0.202, trim)
        else:
            box(x, 0.037, 0.033, w, 0.89, 0.176, sill)
            box(x, 0.471, 0.098, w, 0.077, 0.132, frame)
save("Alma_Doors")

for ends, first, last in faces():
    for k, (a, b) in enumerate(pairwise(ends)):
        if first <= k <= last:
            box((a + b) / 2, 1.275, 0.046, b - a - 0.23, 2.297, 0.007, "7193af")
        bottom = 2.56 if first <= k <= last else 0.499
        box((a + b) / 2, (3.681 + bottom) / 2, 0.048, b - a - 0.09, 3.681 - bottom, 0.009, "98b6cc")
save("Alma_Screen")

# Five slanting coloured panels behind the white ALMA² strokes.
box(0, 5.239, -2.721, 7.182, 1.104, 0.175, white)
box(0, 5.799, -2.687, 7.242, 0.097, 0.238, "cb4132")
box(0, 5.221, -2.607, 4.747, 0.912, 0.071, dark)
box(0, 5.221, -2.561, 4.67, 0.843, 0.027, white)
for x0, x1, x2, x3, tint in [
    (-2.286, -1.336, -1.525, -2.083, "d63743"),
    (-1.236, -0.571, -0.356, -1.424, "8b2f48"),
    (-0.475, 0.453, 0.26, -0.266, "be364e"),
    (0.55, 1.214, 1.418, 0.352, "edaa24"),
    (1.304, 2.284, 2.08, 1.509, "f07b24"),
]:
    add([(x0, 4.846, -2.542), (x1, 4.846, -2.542), (x2, 5.595, -2.542), (x3, 5.595, -2.542)], [(0, 1, 2, 3)], tint)
for shape in [
    [(-2.154, 4.959), (-1.831, 5.439), (-1.761, 5.439), (-1.423, 4.959)],
    [(-1.304, 5.398), (-1.304, 4.959), (-0.449, 4.959)],
    [(-0.442, 4.959), (-0.442, 5.411), (-0.038, 4.982), (0.019, 4.982), (0.398, 5.411), (0.398, 4.959)],
    [(0.533, 4.959), (0.871, 5.415), (0.926, 5.415), (1.256, 4.959)],
    [(1.658, 5.468), (1.99, 5.468), (1.99, 5.36), (1.658, 5.36), (1.658, 5.264), (1.99, 5.264)],
]:
    for (x, y), (xx, yy) in pairwise(shape):
        rod((x, y, -2.518), (xx, yy, -2.518), 0.029 if x > 1.5 else 0.053, white)
# Zigzag strips, just inside the lobby glass, and warmer points beyond it.
for x in [-4.265, -2.562, -0.838, 0.838, 2.562, 4.265]:
    rod((x - 0.813, 3.407, -0.39), (x + 0.813, 3.407, -0.39), 0.029, lit)
    rod((x + 0.813, 3.407, -0.39), (x - 0.813, 3.407, -2.145), 0.031, lit)
    box(x, 2.971, -2.882, 0.073, 0.058, 0.061, lit)
save("Alma_Led")

# The terrain already slopes down towards the door. Keep the central
# forecourt clear and form the dogleg of the ramp with limestone upstands.
beds = [(-9.84, 6.53, 5.94, 6.58, 1.266), (6.62, 1.56, 3.414, 10.1, 0.939)]
for u, d, w, depth, h in beds + [
    (-5.21, 3.53, 3.429, 0.422, 1.126),
    (-3.64, 8.118, 0.254, 2.57, 1.224),
    (-11.29, -2.24, 9.32, 0.377, 1.028),
]:
    box(u, h / 2 - 0.2, d, w, h + 0.4, depth, "979187")
    box(u, h, d, w + 0.045, 0.089, depth + 0.04, "c4c0b9")
# Small groups of treads follow the rise towards the street. Preserve
# both landings and the shallow slope of the game surface across each run.
for x0, count in [(-7.35, 3), (-11.47, 2), (-14.69, 5)]:
    for i in range(count):
        x = x0 - 0.329 * i
        level = -0.041 * x - 0.045 + 0.034 + 0.025 * i
        box(x, level - 0.144, 0.519, 0.339, 0.311, 4.935, "9b9690")
        box(x + 0.138, level + 0.018, 0.519, 0.081, 0.021, 4.94, "d7d4ca")
save("Alma_Stone")

# Clumps of hanging branches break the edges of the beds.
for u, d, w, depth, h in beds:
    box(u, h + 0.063, d, w - 0.119, 0.16, depth - 0.115, "384d35")
    for i in range(168):
        x, z = u + rng.uniform(-0.487, 0.487) * w, d + rng.uniform(-0.482, 0.482) * depth
        y = h + rng.uniform(0.208, 0.598)
        tint = rng.choice(["415931", "63804a", "7d9354", "607952", "495d39", "889852"])
        ring = [
            (x + 0.334 * cos(j * pi / 3), y - rng.uniform(0.023, 0.12), z + 0.31 * sin(j * pi / 3))
            for j in range(6)
        ]
        tips = [
            (x + 0.514 * cos(j * pi / 3), y - rng.uniform(0.223, 0.486), z + 0.445 * sin(j * pi / 3))
            for j in range(6)
        ]
        crown = [(0, 1 + (j + 1) % 6, 1 + j) for j in range(6)]
        branches = [(j + 1, (j + 1) % 6 + 1, (j + 1) % 6 + 7, j + 7) for j in range(6)]
        add([(x, y, z), *ring, *tips], crown + branches, tint)
save("Alma_Leaves")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Alma2.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
