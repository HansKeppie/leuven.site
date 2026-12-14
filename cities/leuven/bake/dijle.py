"""Two-metre balustrade for the crossings and the bend behind Den Dreef.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/dijle.py
"""

import sys
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import box, rod, save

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
bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Dijle.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
