"""White H posts on the natural grass south of Sporthal De Nayer.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/rugby.py
"""

from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import rod, turned, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
paint, cap, alloy = "f1f0ea", "b3b6b0", "93988e"
for x in [-2.8, 2.8]:
    turned(
        x,
        0,
        0,
        [
            (-0.33, 0.092),
            (0.117, 0.092),
            (0.134, 0.079),
            (3, 0.079),
            (3.25, 0.072),
            (8.44, 0.05),
            (8.49, 0.044),
        ],
        paint,
    )
    turned(x, 0, 0, [(-0.26, 0.108), (0.132, 0.108), (0.149, 0.09)], alloy)
    turned(x, 0, 0, [(8.46, 0.054), (8.51, 0.054), (8.522, 0.029)], cap)
    for h in [2.905, 3.095, 5.64]:
        turned(
            x,
            0,
            0,
            [(h - 0.02, 0.088 if h < 4 else 0.069), (h + 0.02, 0.088 if h < 4 else 0.069)],
            cap,
        )
    direction = 1 if x < 0 else -1
    rod((x, 3, 0), (x + 0.173 * direction, 3, 0), 0.074, cap, 12)
rod((-2.66, 3, 0), (2.66, 3, 0), 0.061, paint, 16)
save("Rugbydoel")
bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Rugby.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
