"""Entrance details along the Gymnasium drive. All dimensions in metres.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/sportcampus.py
"""

import sys
from pathlib import Path
from math import pi

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
ink, blue, turquoise, paper = "182c46", "126aa7", "35bbd6", "eeeeda"
brick, shade, slab, concrete = "a0654c", "683e34", "d4cfba", "908d81"
silver, frame, glass, dark = "b6beba", "48565a", "3a535c", "1e3036"


def wayfinding(name, heading, lines):
    box(0, 0.35, 0, 1.34, 1.08, 0.22, frame)
    box(0, 1.65, 0, 1.31, 1.93, 0.19, "dbded9")
    box(0, 2.52, 0, 1.34, 0.42, 0.217, ink)
    for side in (-1, 1):
        a = 0 if side > 0 else pi
        sign("KU LEUVEN", 0, 2.52, 0.111 * side, 0.87, 0.112, paper, a)
        box(0, 2.298, 0, 1.353, 0.04, 0.22, turquoise)
        sign(heading, 0, 2.05, 0.1 * side, 1.102, 0.122, ink, a)
        for i, label in enumerate(lines):
            y = 1.77 - i * 0.23
            sign(label, 0, y, 0.102 * side, min(1.11, len(label) * 0.059), 0.078, ink, a)
        box(0, 0.867, 0, 1.33, 0.047, 0.216, blue)
    save(name)


wayfinding("Sportcentrum", "Sportcampus", ["ARENBERG", "Tervuursevest 101", "Gymnasium", "Topsporthal"])
wayfinding("Wegwijzer", "Sportkot", ["Gymnasium  >", "Topsporthal", "Atletiekpiste", "De Nayer"])


def window(x, y, z, w, h, bars=1, rails=1, c=glass):
    box(x, y, z, w + 0.14, h + 0.14, 0.12, shade)
    box(x, y, z + 0.064, w, h, 0.032, c)
    for i in range(bars + 2):
        box(x - w / 2 + w * i / (bars + 1), y, z + 0.111, 0.046, h + 0.043, 0.063, silver)
    for i in range(rails + 2):
        box(x, y - h / 2 + h * i / (rails + 1), z + 0.11, w, 0.044, 0.063, silver)
    box(x, y - h / 2 - 0.063, z + 0.10, w + 0.29, 0.096, 0.28, slab)


# Brick Gymnasium, two projecting bays and a cantilevered flag balcony.
box(0, 3.98, -1.56, 38.04, 8.52, 3.13, brick)
box(0, 8.29, -1.29, 38.49, 0.18, 3.43, slab)
box(0, 0.45, 0.05, 38.05, 1.17, 0.094, shade)
for side in [-1, 1]:
    pier = side * 10.08
    box(pier, 4, 0.171, 4.76, 8.5, 0.37, brick)
    box(pier, 8.37, 0.165, 5.5, 0.20, 1.47, slab)
    for i in range(6):
        x = side * (1.71 + 3.18 * i)
        z = 0.36 if i in (2, 3) else 0.018
        for y in (4.72, 6.97):
            window(x, y, z, 1.9, 1.30, 1, 1, "48616a" if (i + y) % 3 > 1 else glass)
        if i >= 2:
            window(x, 2.034, z, 1.86, 1.33)
            window(x, 0.56, z + 0.119, 1.82, 0.54, 2, 0, dark)

box(0, 2.31, 0.11, 10.43, 2.54, 0.18, "4b3935")
for col in range(-2, 3):
    window(1.407 * col, 2.41, 0.2, 1.317, 2.205, 0, 1, dark)
    if abs(col) <= 1:
        rod((1.407 * col + 0.4, 2.1, 0.38), (1.407 * col + 0.4, 2.5, 0.38), 0.026, slab)
box(0, 3.63, 1.07, 12.94, 0.27, 2.27, slab)
box(0, 3.44, 1.08, 12.61, 0.14, 2.1, concrete)
for i in range(9):
    h = (i + 1) * 0.154
    box(0, h / 2 - 0.11, 3.17 - i * 0.333, 10.443, h + 0.22, 0.334, concrete)
    box(0, h - 0.028, 3.19 - i * 0.333, 10.462, 0.061, 0.356, slab)
for side in (-1, 1):
    for i in range(3):
        h = 0.92 + 0.365 * i
        box(side * 5.49, h / 2 - 0.08, 2.805 - i * 1.04, 0.535, h + 0.16, 1.039, brick)
        box(side * 5.49, h, 2.805 - i * 1.04, 0.61, 0.112, 1.09, slab)
rod((-6.19, 4.56, 2.11), (6.19, 4.56, 2.11), 0.035, frame)
for j in range(41):
    x = -6.17 + j * 0.3085
    rod((x, 3.73, 2.11), (x, 4.57, 2.11), 0.018, frame, 5)
for i, col in enumerate(("b3372f", "24508a", "e2bb18", "196789")):
    x = -5.4 + i * 3.6
    rod((x, 3.77, 1.98), (x, 9.28, 1.98), 0.038, silver)
    for j in range(5):
        a = 0.15 * j
        b = a + 0.15
        add(
            [
                (x - offset, 9.11 - offset * 0.18, 1.98 + sinus * 0.11)
                for offset, sinus in [(a, j % 2), (b, (j + 1) % 2)]
            ]
            + [
                (x - offset, 7.88 - offset * 0.41, 2.03 + sinus * 0.15)
                for offset, sinus in [(b, (j + 1) % 2), (a, j % 2)]
            ],
            [(0, 1, 2, 3)],
            col,
        )
# Fit the cornice to the surveyed eaves while keeping the foot of the stairs on grade.
for k, (x, y, z) in enumerate(vertices):
    vertices[k] = (x, y, z + max(0, z - 1.4) * 0.204)
save("Gymnasium")

# Covered connection. Its origin is the underside of the deck.
box(0, 1.97, -0.175, 19.37, 4.02, 0.52, "64747a")
box(0, 3.108, 0.045, 19.52, 1.99, 0.23, "9caaaf")
for i in range(11):
    box(0, 2.22 + i * 0.177, 0.17, 19.52, 0.024, 0.051, frame)
box(0, 0.205, -0.015, 19.41, 0.49, 0.39, slab)
window(0, 1.377, 0.108, 19.21, 1.51, 25, 0, dark)
box(-6.19, 1.05, 0.33, 6.19, 0.924, 0.123, blue)
sign("Sportcampus Arenberg", -6.19, 1.082, 0.402, 5.664, 0.412, paper)
box(0, -0.055, -7.993, 19.53, 0.168, 16.04, concrete)
for v in (0.77, 7.97, 15.17):
    box(-2.836, -0.145, -v, 14.01, 0.31, 0.43, slab)
    for x in (-8.97, 0.15):
        box(x, -2.262, -v, 0.362, 4.63, 0.37, slab)
        box(x, -4.032, -v, 0.435, 0.80, 0.444, frame)
    box(-4.18, -0.226, -v - 0.4, 2.12, 0.081, 0.21, paper)
for k, (x, y, z) in enumerate(vertices):
    vertices[k] = (x, y, z + max(0, z) * 0.27)
save("Verbindingsgang")

# Glazed lobby and corner slit facing the connecting passage.
box(0, 5.031, -0.084, 10.719, 10.35, 0.394, brick)
window(0, 3.296, 0.115, 7.22, 6.382, 5, 3, dark)
for x in (-2.391, -1.196, 0, 1.196, 2.391):
    box(x, 1.408, 0.321, 0.078, 2.74, 0.081, silver)
box(0, 2.78, 0.321, 4.91, 0.132, 0.075, frame)
box(0, 3.143, 0.314, 4.9, 0.55, 0.09, ink)
sign("TOPSPORTHAL", 0, 3.143, 0.366, 3.69, 0.258, paper)
for side in (-1, 1):
    box(4.62 * side, 5, 0.31, 1.436, 10.337, 0.565, brick)
    box(4.62 * side, 10.177, 0.34, 1.52, 0.162, 0.683, silver)
for i in range(25):
    box(-5.238 + i * 0.436, 9.65, 0.18, 0.072, 1.193, 0.298, frame)
save("Topsporthal")

bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Sportcampus.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
