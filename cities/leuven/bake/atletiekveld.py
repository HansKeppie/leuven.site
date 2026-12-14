"""Landing mats and throwing cages for Kessel-Lo, facing local +Z.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/atletiekveld.py
"""

from math import sin, cos, pi, hypot
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
steel, grey, red, blue, trim = "bebeb7", "5a676c", "bc3833", "2662a1", "efe5cb"


# Layered, chamfered foam blocks and the raised weather cover.
def landing(w, d, h, apron):
    box(0, 0.075, 0, w - 0.12, 0.269, d - 0.12, grey)
    for i in range(7):
        x = w * ((i + 0.5) / 7 - 0.5)
        box(x, h * 0.47, 0, w / 7 - 0.019, h * 0.78, d - 0.05, apron)
        for side in (-1, 1):
            box(x + w / 14 - 0.055, h * 0.46, (d / 2 - 0.018) * side, 0.041, h * 0.69, 0.047, grey)
            box(x, h * 0.51, d * 0.5 * side, 0.193, 0.038, 0.034, trim)
    # A shallow ridge, rounded ends, dark piping and a folded cover seam.
    for side in (-1, 1):
        for i in range(10):
            x0 = w * (i / 10 - 0.5)
            x1 = w * ((i + 1) / 10 - 0.5)

            def top(x, t):
                return x, h * (1.27 - 0.37 * t) - 0.042 * (2 * x / w) ** 4, d * 0.5 * t * side

            add([top(x0, 0), top(x1, 0), top(x1, 1), top(x0, 1)], [(0, 1, 2, 3)], blue if i % 2 else "2b6daf")
            add(
                [top(x0, 1), top(x1, 1), (x1, h * 0.72, d * 0.5 * side), (x0, h * 0.72, d * 0.5 * side)],
                [(0, 1, 2, 3)],
                "224d84",
            )
        x = side * w / 2
        add(
            [
                (x, h * 0.72, -d * 0.5),
                (x, h * 0.85, -d * 0.5),
                (x, h * 1.23, 0),
                (x, h * 0.85, d * 0.5),
                (x, h * 0.72, d * 0.5),
            ],
            [(0, 1, 2, 3, 4)],
            blue,
        )
        rod((-w / 2, h * 0.75, d * 0.5 * side), (w / 2, h * 0.75, d * 0.5 * side), 0.019, grey)
    for x in [-w * 0.42, w * 0.42]:
        for side in (-1, 1):
            rod((x, h * 1.27 + 0.01, 0), (x, h * 0.9 + 0.01, side * d * 0.5), 0.016, trim, 6)


def uprights(span, depth, height):
    for side in [-1, 1]:
        x = span * side
        box(x, 0.043, depth, 0.46, 0.197, 0.62, grey)
        box(x, height * 0.5, depth, 0.088, height, 0.091, steel)
        for i in range(7):
            box(x, 1.05 + i * 0.148, depth, 0.091, 0.022, 0.097, "4d5866")
        box(x, height - 0.16, depth, 0.1, 0.24, 0.1, red)
        box(x, height * 0.82, depth, 0.119, 0.122, 0.11, grey)
        box(x - 0.091 * side, height * 0.82, depth, 0.22, 0.022, 0.08, steel)


landing(7.28, 4.76, 0.75, red)
uprights(2.31, 2.66, 2.25)
save("Hoogspringen")
landing(4.9, 9.4, 0.84, "284976")
uprights(2.67, 4.98, 5.4)
save("Polsstok")

# Thin, two-sided ribbons keep the grass visible through the net. The mesh
# hangs in shallow arcs between the tops of the uprights.
posts = (
    [(-3.54, 4.62), (-3.54, 2.31)]
    + [(-3.54 * cos(a * pi / 4), -3.54 * sin(a * pi / 4)) for a in range(5)]
    + [(3.54, 2.31), (3.54, 4.62)]
)
for i, (x, z) in enumerate(posts):
    box(x, 0.061, z, 0.342, 0.32, 0.334, grey)
    rod((x, -0.06, z), (x, 7.02, z), 0.066, steel, 8)
    rod((x, 7, z), (x * 0.928, 7, z * 0.928), 0.063, steel, 8)
    if not i:
        continue
    a, b = posts[i - 1]
    count = round(hypot(a - x, b - z) / 0.212)

    def mesh(t, y):
        return (
            (a * (1 - t) + x * t) * 0.928,
            0.078 + (6.89 - 0.24 * sin(t * pi)) * y,
            (b * (1 - t) + z * t) * 0.928,
        )

    for j in range(count + 1):
        t = j / count
        add(
            [mesh(u, y) for u, y in [(t, 0), (t + 0.008, 0), (t + 0.008, 1), (t, 1)]],
            [(0, 1, 2, 3)],
            "25664b",
        )
    for j in range(33):
        yy = j / 32
        for k in range(4):
            t = k / 4
            add(
                [mesh(u, y) for u, y in [(t, yy), (t + 0.25, yy), (t + 0.25, yy + 0.003), (t, yy + 0.003)]],
                [(0, 1, 2, 3)],
                "295a43",
            )
    for k in range(6):
        rod(mesh(k / 6, 1), mesh((k + 1) / 6, 1), 0.027, "243f31", 5)
save("Werpkooi")
bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Atletiekveld.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
