"""Open multisport canopy and planted east bend at Heilig Hartinstituut.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/heilighart.py
"""

import sys
from math import sin, cos
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import box, loft, rod, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
steel, zinc, edge, shade = "929b9f", "b6c0c6", "e4e6e2", "737e84"

# The white folded apron hides the short remnant of the original tile
# under the nine roof bays. The colonnade is set back from the kerb.
for side in [-1, 1]:
    box(0, 8.52, side * 15.8, 53.79, 2.38, 0.19, edge)
    box(0, 7.27, side * 15.8, 53.79, 0.15, 0.25, shade)
    box(0, 9.7, side * 15.8, 53.79, 0.19, 0.28, zinc)
    box(side * 26.77, 8.52, 0, 0.19, 2.38, 31.5, edge)
    box(side * 26.77, 7.27, 0, 0.25, 0.15, 31.66, shade)
    for k in range(165):
        box(-26.65 + k * 0.325, 8.53, side * 15.90, 0.027, 2.21, 0.04, zinc)
    for k in range(96):
        box(side * 26.87, 8.53, -15.44 + k * 0.325, 0.04, 2.21, 0.027, zinc)
    for i in range(9):
        x = (i - 4) * 5.75
        for direction in [-1, 1]:
            rod(
                (x - direction * 2.83, 5.51, side * 14.12),
                (x + direction * 2.83, 7.34, side * 14.12),
                0.046,
                steel,
            )
        box(x, 6.45, side * 14.22, 5.78, 1.90, 0.085, zinc)
        box(x, 5.5, side * 14.12, 5.78, 0.14, 0.15, shade)
for i in range(9):
    x = (i - 4) * 5.94
    box(x, 9.72, 0, 5.89, 0.13, 31.42, "f3f2eb")
    box(x - 2.95, 9.78, 0, 0.08, 0.28, 31.5, steel)
    for z in [-9, 0, 9]:
        box(x, 7.21, z, 3.8, 0.13, 0.43, shade)
        box(x, 7.13, z, 3.62, 0.08, 0.355, "f7f5ea")
box(0, 7.58, 0, 53.45, 0.21, 31.45, "ced2d3")
for k in range(-5, 6):
    box(0, 7.43, k * 2.72, 53.45, 0.21, 0.17, steel)
save("Luifel")

# Instance a truss at each pair of padded posts.
for side in [-1, 1]:
    z = side * 14.12
    box(0, 3.66, z, 0.304, 7.68, 0.324, steel)
    box(0, 0.935, z, 0.447, 2.2, 0.452, zinc)
    box(0, 0.128, z, 0.47, 0.095, 0.47, shade)
    for i in [-1, 1]:
        box(i * 0.128, 4.65, z, 0.074, 5.13, 0.37, edge)
    rod((0, 5.49, z), (0, 6.56, z - side * 1.94), 0.101, steel)
box(0, 6.48, 0, 0.225, 0.194, 28.28, steel)
box(0, 7.32, 0, 0.23, 0.15, 28.3, steel)
for j in range(30):
    z = -14.12 + 28.24 * j / 30
    y = 6.48 if j % 2 == 0 else 7.32
    rod((0, y, z), (0, 13.8 - y, z + 28.24 / 30), 0.055, edge)
save("Spant")

# A low border of mixed shrubs between the track and the court.
box(0, 0.026, 0, 1.25, 0.25, 6.79, "bcb8ad")
box(0, 0.14, 0, 1.104, 0.065, 6.68, "665642")
for j in range(65):
    z = -3.155 + j * 0.099
    x = 0.37 * sin(j * 4.1)
    h = 0.81 + 0.27 * sin(j * 0.7)
    loft(
        [(x, 0.14, z, 0.05, 0.06), (x, h - 0.24, z, 0.201, 0.232), (x, h, z, 0.112, 0.128)],
        ["83993d", "4a7034", "648232", "779231"][j % 4],
        6,
    )
    for k in range(3):
        rod(
            (x, 0.2, z),
            (x + 0.18 * cos(j + k * 2.095), h + 0.094, z + 0.109 * sin(j + k * 2.095)),
            0.014,
            "a7b467",
            4,
        )
save("Plantvak")

bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/HeiligHart.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
