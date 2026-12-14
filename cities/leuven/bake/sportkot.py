"""Sportcampus Arenberg. Ball enters from -X. The game places the frames on the terrain.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/sportkot.py
"""

from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
white, metal, green, shade = "f1f0e2", "7f8985", "12544a", "102f30"


def goal(name, width, height, depth, hockey):
    half = width / 2
    radius = 0.045 if hockey else 0.06
    foot = 0.41 if hockey else 0.045
    top = depth * (0.78 if hockey else 0.66)
    cord = "33837b" if hockey else "e5ebd8"

    # Powder-coated frame, anchors, diagonal ties and the low return boards.
    rod((0, height, -half), (0, height, half), radius, white, 12)
    rod((depth, 0.035, -half), (depth, 0.035, half), 0.032, metal)
    rod((top, height, -half), (top, height, half), 0.017, metal)
    if hockey:
        box(depth, foot / 2, 0, 0.05, foot, width, green)
        box(depth - 0.025, foot + 0.012, 0, 0.06, 0.024, width, shade)
    for sign in (-1, 1):
        z = half * sign
        rod((0, -0.07, z), (0, height, z), radius, white, 12)
        rod((0, height, z), (top, height, z), 0.025, metal)
        rod((depth, 0.025, z), (top, height, z), 0.024, metal)
        rod((0, 0.035, z), (depth, 0.035, z), 0.032, white)
        rod((0, height - 0.51, z), (0.56, height, z), 0.021, white)
        box(0.06, 0.031, z, 0.23, 0.035, 0.16, metal)
        if hockey:
            box(depth / 2, foot / 2, z, depth, foot, 0.052, green)
            box(depth / 2, foot, z, depth, 0.027, 0.06, shade)

    # A two-sided ribbon per net strand keeps the open weave cheap to draw.
    def strand(a, b, delta):
        def offset(point):
            return tuple(x + y for x, y in zip(point, delta))

        add((a, b, offset(b), offset(a)), [(0, 1, 2, 3)], cord)

    across, rows, side = (34, 17, 10) if hockey else (58, 20, 13)
    for i in range(across + 1):
        z = width * i / across - half
        strand((depth, foot, z), (top, height, z), (0, 0, 0.011))
        strand((top, height, z), (0, height, z), (0, 0, 0.011))
    for j in range(1, rows):
        f = j / rows
        y = foot + (height - foot) * f
        x = depth + (top - depth) * f
        strand((x, y, -half), (x, y, half), (0, 0.011, 0))
        for z in (-half, half):
            strand((0, y, z), (x, y, z), (0, 0.011, 0))
    for i in range(1, side):
        f = i / side
        strand((top * f, height, -half), (top * f, height, half), (0.011, 0, 0))
        for z in (-half, half):
            strand((depth * f, foot, z), (top * f, height, z), (0.011, 0, 0))
    save(name)


goal("Voetbaldoel", 7.32, 2.44, 1.86, False)
goal("Hockeydoel", 3.66, 2.14, 1.16, True)
bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Sportkot.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
