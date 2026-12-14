"""Small modernist chapel beside the Sportkot padel courts.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/kapel.py
"""

from math import sin, pi
import sys
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, loft, move, save, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
# The sides taper towards the river. Face the entrance across the oval.
shape = [(8.13, 62.6), (18.94, 63.8), (19.78, 70.99), (8.92, 73.94)]
stone = "837c6a"
cream = "dedcd0"


def slab(low, high, scale, col):
    points = [
        (14 + (x - 14) * scale, y, 68 + (z - 68) * scale) for y in [low, high] for x, z in shape
    ]
    add(
        points,
        [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)],
        col,
    )


slab(-0.46, 3.54, 1, "bcb59e")
slab(-0.48, 0.91, 1.008, stone)
slab(3.43, 3.65, 1.04, "575650")
slab(3.65, 3.87, 1.109, "ada896")
slab(3.87, 3.934, 1.12, cream)
slab(3.931, 3.97, 1.08, "858573")

# The glass facade is made of unequal lights in a pale metal frame.
first = len(vertices)
box(0, 1.723, 0, 6.12, 3.484, 0.167, "6d7268")
box(0, 3.304, 0.113, 6.12, 0.286, 0.161, cream)
for i in range(14):
    x = (i - 6.5) * 0.406
    base = 0.25 if 4 <= i < 10 else 0.99
    h = 3.116 - base
    box(
        x,
        base + h / 2,
        0.095,
        0.406,
        h,
        0.125,
        ["54635f", "597174", "374b4c", "465655", "678085"][i % 5],
    )
    if i < 4 or i > 9:
        box(x, 0.545, 0.098, 0.421, 0.93, 0.165, ["716c5e", "837b6a", "7c745d"][i % 3])
        box(x, 1.04, 0.201, 0.406, 0.09, 0.19, cream)
    else:
        box(x, 0.455, 0.198, 0.407, 0.447, 0.097, cream)
    for y in ([1.22, 2.77] if i % 2 == 0 else [1.84, 2.31]):
        if 4 <= i < 10 and y < 2.3:
            continue
        box(x, y, 0.182, 0.408, 0.032, 0.066, cream)
for i in range(15):
    box(
        (i - 7) * 0.406,
        1.682,
        0.197,
        0.058 if i in (0, 4, 7, 10, 14) else 0.032,
        2.89,
        0.081,
        cream,
    )
for y in [2.28, 3.123]:
    box(0, y, 0.178, 2.45 if y < 3 else 5.79, 0.055, 0.107, cream)
for dx in [-0.12, 0.12]:
    box(dx, 1.196, 0.29, 0.036, 0.52, 0.064, "9a8658")
box(1.422, 1.89, 0.225, 0.33, 0.365, 0.039, "ebe2ca")
box(1.422, 1.94, 0.253, 0.3, 0.087, 0.033, "3e6988")
box(1.422, 1.815, 0.253, 0.3, 0.037, 0.036, "ae503b")
for i in range(3):
    y = 0.24 - 0.105 * i
    for j in range(6):
        box(
            (j - 2.5) * 0.804,
            y - 0.278,
            0.44 + 0.427 * i,
            0.798,
            0.556,
            0.428,
            ["837e70", "928d7c", "8a877c"][(j + i) % 3],
        )
# Mature shrubs either side of the glazed doors.
for side in [-1, 1]:
    for j in range(16):
        x = side * (2.45 + 0.191 * j)
        h = 2.72 + 0.35 * sin(j * 4.5) + 0.37 * sin(j * 0.64)
        for k in range(3):
            z = 0.18 + k * 0.427
            y = h - 0.23 * k + 0.19 * sin(7 * k + j)
            loft(
                [
                    (x, -0.21, z, 0.17, 0.265),
                    (x, 0.9, z, 0.344, 0.431),
                    (x, y - 0.45, z, 0.304, 0.398),
                    (x + 0.117 * sin(j), y, z, 0.203, 0.277),
                ],
                ["384e20", "526d2d", "637434", "414f25", "586725"][(j * 7 + k) % 5],
                7,
            )
move(first, 8.48, 0, 68.24, -pi / 2 + 0.0695)
save("Kapel")
bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Kapel.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
