"""Naamsestraat side of the Leuven town hall, looking from the west.

Blender frame at u=-18.38, v=0, 27.35 m TAW in stadhuis.py. +X heads
south up the hill, +Z faces the street. The game places the linked
Maaswerk and Nissen carvings in front of this masonry.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/raadhuis.py
"""

import sys
from math import cos, sin, pi
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
sand, ashlar, cream, grey = "cab89d", "c4b498", "e5d6bd", "978b78"
lead, shadow, glass = "413f3b", "514c45", "314352"
sills = [4.08, 10.74, 17.4]
centres = [-3.03, 0, 3.03]
towers = [-5.86, 6.03]


# Faceted drums. The last cornice recedes to meet the existing open
# lanterns, centred on u=-16.75 at 52.3 m. Course heights follow the sill.
def drum(x, profile, colour):
    pts = []
    for y, r, d in profile:
        for i in range(8):
            a = pi * (2 * i + 1) / 8
            pts.append((x + r * sin(a), y, d + r * cos(a)))
    faces = [
        (8 * j + i, 8 * j + (i + 1) % 8, 8 * j + (i + 1) % 8 + 8, 8 * j + i + 8)
        for j in range(len(profile) - 1)
        for i in range(8)
    ]
    faces.append([len(pts) - 8 + i for i in range(8)])
    add(pts, faces, colour)


box(0, 11.774, -0.716, 10.43, 24.644, 1.52, ashlar)
# Several projecting courses around the two outer piers and straight
# across the cellar. The sloping street hides part of the lowest row.
for y, w, d, col in [
    (0.236, 0.374, 0.125, grey),
    (0.478, 0.094, 0.156, cream),
    (2.283, 0.174, 0.14, sand),
    (2.424, 0.108, 0.223, cream),
    (2.526, 0.101, 0.142, grey),
    (4.03, 0.168, 0.201, cream),
    (23.912, 0.227, 0.256, sand),
]:
    box(0, y, 0.051, 10.3, w, 2 * d, col)
for x in towers:
    drum(
        x,
        [
            (-0.74, 1.816, -1.304),
            (0.38, 1.816, -1.304),
            (0.57, 1.71, -1.304),
            (23.98, 1.71, -1.304),
            (24.14, 1.783, -1.34),
            (24.31, 1.624, -1.56),
            (24.91, 1.52, -1.63),
        ],
        sand,
    )
    for y in [2.41, 4.01, 10.66, 17.32, 23.98]:
        drum(
            x,
            [
                (y - 0.16, 1.71, -1.304),
                (y - 0.018, 1.894, -1.304),
                (y + 0.108, 1.894, -1.304),
                (y + 0.172, 1.711, -1.304),
            ],
            cream,
        )
# Cut stone panel boundaries, pointed window surrounds and sill ends.
for x in (-1.515, 1.515):
    box(x, 14.01, 0.102, 0.473, 19.94, 0.229, sand)
    for y in sills:
        box(x, y, 0.213, 0.666, 0.174, 0.334, cream)
        box(x, y + 0.156, 0.175, 0.587, 0.158, 0.296, grey)
    for i in range(6):
        box(x, 0.31 + i * 0.66, 0.132, 0.271, 0.635, 0.224, sand)
for x in centres:
    for side in [-1, 1]:
        box(x + side * 1.03, 1.22, 0.119, 0.237, 2.77, 0.237, sand)
    box(x, 2.078, 0.119, 2.201, 0.227, 0.244, grey)
    for y in sills:
        box(x, y + 0.248, 0.117, 2.351, 0.128, 0.321, cream)
        box(x, y + 2.62, 0.137, 0.081, 4.55, 0.191, sand)
        box(x, y + 2.827, 0.124, 1.986, 0.112, 0.174, cream)
        for side in [-1, 1]:
            box(x + side * 0.958, y + 1.969, 0.115, 0.092, 3.255, 0.143, sand)
    for i in range(4):
        # Pierced band between cornice and parapet.
        u = x + (i - 1.5) * 0.732
        for sign in (-1, 1):
            rod((u - 0.34 * sign, 24.046, 0.06), (u + 0.34 * sign, 24.827, 0.06), 0.058, cream, 6)
        box(u - 0.355, 24.421, 0.092, 0.084, 0.945, 0.151, sand)
box(0, 24.878, 0.052, 9.239, 0.132, 0.309, cream)
save("Kalkzandsteen")

# Tall double lights and a segmented pointed crown. The opening is set
# behind the mullions and the two orders of projecting carved arches.
for x in centres:
    for y in sills:
        pts = [(x - 0.967, y + 0.27, 0.075), (x + 0.967, y + 0.27, 0.075)]
        for j in range(17):
            t = abs(j - 8) / 8
            pts.append(
                (
                    x + (0.967 if j < 8 else -0.967) * (1 - (1 - t) ** 2),
                    y + 3.588 + 1.359 * (1 - t) * (0.93 + 0.07 * t),
                    0.075,
                )
            )
        add(pts, [list(range(len(pts)))], glass)
save("Glasramen")
for x in centres:
    for y in sills:
        for i in [-4, -3, -2, -1, 1, 2, 3, 4]:
            box(x + 0.201 * i, y + 1.943, 0.087, 0.013, 3.344, 0.017, lead)
        for i in range(1, 13):
            box(x, y + 0.25 + i * 0.264, 0.091, 1.932, 0.013, 0.012, lead)
# Oak basement door and a barred opening on either side.
for x in (-3.03, 3.03):
    box(x, 1.438, 0.14, 1.837, 1.042, 0.157, shadow)
    box(x, 1.43, 0.228, 1.632, 0.847, 0.027, "252526")
    for j in range(-5, 6):
        box(x + j * 0.148, 1.448, 0.251, 0.027, 0.852, 0.035, lead)
    box(x, 1.451, 0.257, 1.68, 0.041, 0.045, lead)
    box(x, 0.33, 0.239, 0.65, 0.49, 0.063, lead)
    box(x, 0.334, 0.273, 0.51, 0.352, 0.023, "242120")
box(0, 0.889, 0.143, 1.693, 2.213, 0.164, shadow)
for i in range(-5, 6):
    box(0.133 * i, 0.837, 0.24, 0.125, 2.166, 0.061, ("42281e", "503329", "492e20")[i % 3])
for y in (0.346, 1.57):
    box(0, y, 0.278, 1.456, 0.091, 0.042, lead)
    for j in range(-3, 4):
        box(j * 0.201, y, 0.308, 0.038, 0.038, 0.036, grey)
rod((0.44, 0.85, 0.339), (0.44, 1.19, 0.339), 0.03, "a98242", 8)
save("Kelder")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Raadhuis.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
