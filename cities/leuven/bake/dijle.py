"""Two-metre balustrade for the crossings and the bend behind Den Dreef.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/dijle.py
"""

import sys
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import box, rod, save, turned

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
iron, enamel, zinc = "24373a", "285450", "9caab1"
# Half posts meet at each change of grade. Keep uprights vertical on slopes.
for x in (-0.98, 0.98):
    box(x, 0.52, 0, 0.04, 1.21, 0.076, iron)
    box(x * 0.975, 0.02, 0, 0.09, 0.048, 0.17, zinc)
    box(x, 0.982, 0, 0.044, 0.035, 0.089, zinc)
for y in (0.157, 0.963):
    box(0, y, 0, 2, 0.048, 0.046, enamel)
for i in range(-7, 8):
    box(0.123 * i, 0.56, 0, 0.02, 0.795, 0.028, enamel)
rod((-1.003, 1.121, 0), (1.003, 1.121, 0), 0.041, iron, 10)
save("Leuning")

# Brusselsestraat. Turned stone balusters sit between two moulded courses.
# Half piers meet across adjoining bays, including at the change of slope.
stone, light, shade = "706f6b", "96948a", "525457"
box(0, 0.008, 0, 2, 0.232, 0.43, shade)
box(0, 0.14, 0, 2, 0.05, 0.454, light)
box(0, 0.184, 0, 2, 0.04, 0.38, stone)
for x in (-0.94, 0.94):
    box(x, 0.546, 0, 0.12, 0.705, 0.34, stone)
    box(x * 0.985, 0.26, 0, 0.146, 0.11, 0.38, shade)
for i in range(-2, 3):
    x = i * 0.345
    box(x, 0.247, 0, 0.218, 0.088, 0.218, stone)
    turned(
        x,
        0,
        0,
        [
            (0.287, 0.104),
            (0.32, 0.11),
            (0.35, 0.08),
            (0.379, 0.069),
            (0.447, 0.112),
            (0.52, 0.127),
            (0.568, 0.112),
            (0.639, 0.078),
            (0.707, 0.052),
            (0.781, 0.056),
            (0.815, 0.09),
            (0.84, 0.09),
        ],
        stone,
        10,
    )
    box(x, 0.865, 0, 0.216, 0.056, 0.216, light)
box(0, 0.921, 0, 2, 0.069, 0.33, shade)
box(0, 0.984, 0, 2, 0.064, 0.407, stone)
box(0, 1.05, 0, 2, 0.077, 0.466, light)
box(0, 1.1, 0, 1.993, 0.026, 0.423, stone)
save("Balustrade")

# Sluispark. Pale concrete slab, inset seats and a yellow steel extension.
light, side, yellow = "e9e4d7", "c6c1b6", "e1b529"
box(-0.2, 0.13, 0, 3.06, 0.5, 0.62, side)
box(-0.2, 0.365, 0, 3.09, 0.07, 0.65, light)
for x in [-0.65, 0, 0.65]:
    for k in range(7):
        colour = ["af855e", "bc9873", "c4a280", "b58e69"][k % 4]
        box(x + (k - 3) * 0.088, 0.432, 0.014, 0.082, 0.056, 0.558, colour)
    for k in range(5):
        box(x, 0.517 + k * 0.078, -0.23 - k * 0.012, 0.615, 0.069, 0.04, ["b18d68", "c59d76"][k % 2])
    for end in (-0.25, 0.25):
        rod((x + end, 0.39, -0.24), (x + end, 0.86, -0.317), 0.015, iron)
for x in (1.39, 1.764):
    for z in (-0.21, 0.21):
        box(x, 0.116, z, 0.026, 0.36, 0.026, yellow)
    box(x, 0.22, 0, 0.036, 0.054, 0.473, yellow)
    box(x, 0.074, 0, 0.036, 0.024, 0.445, yellow)
for k in range(-2, 3):
    box(1.578, 0.272, k * 0.096, 0.434, 0.052, 0.082, "bb946f")
save("Sluisbank")

turned(0, 0, 0, [(-0.11, 0.104), (0.15, 0.104), (0.23, 0.076), (4.86, 0.046)], iron, 10)
rod((0, 4.827, 0), (0, 5.117, 0.62), 0.035, iron)
box(0, 5.13, 0.66, 0.29, 0.095, 0.63, iron)
box(0, 5.074, 0.73, 0.226, 0.031, 0.436, "fff3cc")
save("Sluislicht")
bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Dijle.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
