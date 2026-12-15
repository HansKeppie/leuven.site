"""Grand Café 500, Naamsesteenweg. The frame follows the window survey.

blender -b --factory-startup --python cities/leuven/bake/grand_cafe_500.py
"""

from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

chalk, tile, plinth, dark = "fff6df", "ae573a", "81888a", "353735"
ash, window, gold, wood = "777f76", "3b4e56", "d4a243", "78523b"
left, right, door = -7.75, 9.15, 2.03
mid = (left + right) / 2
width = right - left
bays = [-6.19, -3.58, -0.86, door, 4.66, 7.27]
dormers = bays[:4] + bays[-1:]

# The 52.75 m city roof sits just under the eaves. Extend the two gables
# back to the lower, flat service wing of the same building.
box(mid, 2.42, 0.04, width, 3.94, 0.22, chalk)
for hand, x in ((-1, left), (1, right)):
    box(x, 2.425, -5.17, 0.41, 3.95, 10.64, chalk)
    for side in (-1, 1):
        for i in range(5):
            z = -5.18 + (i + 0.5) * 1.061 * side
            h = 4.21 - i * 0.80
            box(x, 4.28 + h / 2, z, 0.39, h, 1.061, chalk)
    box(x, 8.59, -5.18, 0.52, 1.72, 0.89, chalk)
save("Brasserie_Lime")

# The forecourt slopes slightly up to the south. Sink the bases far
# enough to ground each end, keeping the lintels level.
box(mid, 0.019, 0.067, width, 1.36, 0.262, plinth)
for x in (left, right):
    box(x, 0.017, -5.17, 0.44, 1.36, 10.73, plinth)
    for side in (-1, 1):
        for i in range(5):
            box(x, 8.51 - i * 0.80, -5.18 + (i + 0.5) * 1.061 * side, 0.475, 0.102, 1.13, dark)
    box(x, 9.457, -5.18, 0.65, 0.12, 1.02, plinth)
    box(x, 9.58, -5.18, 0.59, 0.13, 0.962, dark)
save("Brasserie_Base")
for x in bays:
    if x == door:
        box(x, 0.052, 0.253, 1.53, 0.096, 0.214, plinth)
    else:
        box(x, 0.901, 0.242, 1.62, 0.138, 0.31, "b1b2a7")
save("Brasserie_Stone")

# Tiled slopes and five smaller hipped caps. The front cheeks are
# interlocked with the pitch, behind the glazing.
for front in (-1, 1):
    z = -5.18 + front * 5.51
    add([(left, 4.35, z), (right, 4.35, z), (right, 8.35, -5.18), (left, 8.35, -5.18)], [(0, 1, 2, 3)], tile)
rod((left, 8.33, -5.18), (right, 8.33, -5.18), 0.112, "904533", 10)
for x in dormers:
    loft([(x, 6.127, -1.47, 0.998, 1.29), (x, 6.512, -1.83, 0.423, 0.671)], "794b3c", 4)
    add(
        [
            (x - 0.796, 6.12, -0.32),
            (x + 0.796, 6.12, -0.32),
            (x + 0.796, 6.12, -2.36),
            (x - 0.796, 6.12, -2.36),
            (x, 6.59, -1.13),
            (x, 6.59, -2.86),
        ],
        [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)],
        "945344",
    )
save("Brasserie_Tile")

for x in bays:
    y0 = 0.235 if x == door else 0.953
    box(x, (y0 + 2.996) / 2, 0.193, 1.306, 2.996 - y0, 0.036, window)
for x in dormers:
    box(x, 5.51, -0.494, 1.092, 1.074, 0.039, window)
box(right + 0.217, 5.832, -5.18, 0.041, 1.15, 0.979, window)
save("Brasserie_Glass")

box(mid, 4.307, 0.197, width, 0.195, 0.267, dark)
rod((left, 4.294, 0.345), (right, 4.294, 0.345), 0.079, "656664", 10)
for x in (left + 0.25, right - 0.25):
    rod((x, -0.18, 0.241), (x, 4.29, 0.241), 0.072, "85827a", 9)
    for y in (0.63, 2.75, 3.98):
        turned(x, y, 0.241, [(0, 0.084), (0.084, 0.084)], dark, 9)

for x in bays:
    is_door = x == door
    base = 0.096 if is_door else 0.954
    box(x, 1.605, 0.172, 1.438, 2.91 if is_door else 1.85, 0.034, dark)
    for s in (-1, 1):
        box(x + s * 0.677, (base + 3.028) / 2, 0.223, 0.09, 3.028 - base, 0.119, ash)
    for y in (base, 2.472, 3.024):
        box(x, y, 0.226, 1.375, 0.097, 0.122, ash)
    if is_door:
        box(x, 0.31, 0.217, 1.265, 0.385, 0.066, ash)
        box(x, 1.35, 0.248, 0.055, 2.19, 0.071, ash)
        for s in (-1, 1):
            rod((x + s * 0.094, 1.024, 0.314), (x + s * 0.094, 1.355, 0.314), 0.019, gold)
            for y in (1.024, 1.355):
                rod((x + s * 0.094, y, 0.252), (x + s * 0.094, y, 0.314), 0.015, gold)
    else:
        box(x, 1.686, 0.218, 0.048, 1.48, 0.08, ash)
        box(x, 1.002, 0.277, 1.341, 0.038, 0.058, "d9d4c6")
    box(x, 2.741, 0.238, 1.306, 0.029, 0.037, ash)
    for k in range(-2, 3):
        box(x + 0.212 * k, 2.744, 0.237, 0.027, 0.528, 0.043, ash)

for x in dormers:
    box(x, 5.484, -1.428, 1.34, 1.296, 1.805, chalk)
    for i in (-1, 0, 1):
        box(x + i * 0.542, 5.52, -0.469, 0.061, 1.174, 0.065, ash)
    for i in range(-2, 3):
        box(x, 5.52 + i * 0.267, -0.47, 1.127, 0.059 if abs(i) == 2 else 0.033, 0.074, ash)
    box(x, 4.928, -0.474, 1.429, 0.088, 0.175, plinth)
    box(x, 6.102, -0.441, 1.49, 0.082, 0.182, dark)
for i in (-1, 0, 1):
    box(right + 0.245, 5.84, -5.18 + i * 0.472, 0.058, 1.19, 0.064, ash)
    box(right + 0.245, 5.84 + i * 0.566, -5.18, 0.058, 0.061, 0.992, ash)
box(right + 0.277, 5.219, -5.18, 0.212, 0.12, 1.17, plinth)
box(right + 0.224, 2.74, -0.723, 0.054, 0.276, 0.904, "345590")
sign("NAAMSESTEENWEG", right + 0.259, 2.74, -0.723, 0.76, 0.062, "f5f5ee", pi / 2)
save("Brasserie_Joinery")


def number(x, y, z, angle, size):
    start = len(vertices)
    sign("500", 0, 0, 0, 1.257 * size, 0.553 * size, "242727")
    for s in (-1, 1):
        for a, b in [
            ((0.016, 0.317), (0.091, 0.461)),
            ((0.091, 0.461), (0.243, 0.544)),
            ((0.091, 0.461), (0.094, 0.612)),
            ((0.162, 0.491), (0.19, 0.616)),
        ]:
            rod((s * a[0] * size, a[1] * size, 0), (s * b[0] * size, b[1] * size, 0), 0.018 * size, gold, 6)
    move(start, x, y, z, angle)


sign("B R A S S E R I E", -3.57, 3.504, 0.185, 4.812, 0.287, "484945")
number(door, 3.445, 0.181, 0, 1.033)
number(right + 0.259, 3.294, -5.18, pi / 2, 1.925)
save("Brasserie_500")

# Timber windbreak below clear panels. Leave a direct walk to the door.
for i in range(5):
    x = -7.51 + 1.656 * i
    box(x + 0.828, 0.452, 1.56, 1.62, 0.936, 0.072, "563b2b")
    for k in range(6):
        box(x + 0.828, 0.093 + 0.14 * k, 1.604, 1.597, 0.128, 0.037, wood if k % 2 else "72503c")
    for y in (0.906, 1.51):
        box(x + 0.828, y, 1.56, 1.66, 0.044, 0.091, "92968f")
    sign("500", x + 0.828, 1.227, 1.58, 0.358, 0.162, gold)
for i in range(6):
    box(-7.51 + 1.656 * i, 0.696, 1.56, 0.058, 1.726, 0.094, "9d9f9e")

for i, x in enumerate((-7.14, -4.72, -2.36, -0.04)):
    box(x, 0.226, 1.97, 0.587, 0.762, 0.566, "472c21")
    for k in range(7):
        box(x, 0.066 + k * 0.081, 1.97, 0.628, 0.073, 0.606, "805139" if k % 2 else "673f2e")
    rod((x, 0.578, 1.97), (x, 1.237, 1.97), 0.042, wood, 7)
    for j in range(13):
        t = 2 * pi * j / 13
        col = ("594035", "7b4536", "723b3a", "785749")[(i + j) % 4]
        oval(x + 0.18 * cos(t), 1.24 + 0.166 * sin(3 * t), 1.97 + 0.19 * sin(t), 0.215, 0.218, 0.222, col, 7)
save("Brasserie_Terrace")

for i in range(5):
    box(-6.682 + 1.656 * i, 1.205, 1.56, 1.615, 0.576, 0.01, "8ca7b2")
save("Brasserie_Screen")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/GrandCafe500.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
