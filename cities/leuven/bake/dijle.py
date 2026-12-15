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
bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Dijle.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
