"""Hertogstraat pedestrian entrance and four rows of cycle shelters.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/hertogstraat.py
"""

from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, sign, oval, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
steel, grey, zinc, bright = "78858c", "98a2a3", "bbc2c4", "e2e4df"


# The gates are open. Two short returns narrow the centre passage. The
# second, wider gap leads to the cycle lane behind the brick boundary.
def grille(x, z0, z1, h, side):
    dy = z1 - z0
    for y in [0.135, 1.66, h]:
        box(x, y, z0 + dy / 2, 0.067, 0.068, dy, zinc)
    n = round(dy / 0.108)
    for i in range(n + 1):
        z = z0 + dy * i / n
        box(
            x,
            h / 2 + 0.065,
            z,
            0.032 if i not in (0, n) else 0.067,
            h - 0.082,
            0.033,
            grey if i % 2 else zinc,
        )
    for y in [0.35, 1.61]:
        box(x + side * 0.051, y, z0, 0.12, 0.099, 0.098, steel)
    box(x + side * 0.045, 1.12, z1 - 0.124, 0.073, 0.219, 0.12, steel)
    rod((x + side * 0.09, 1.16, z1 - 0.12), (x + side * 0.09, 1.16, z1 - 0.28), 0.018, grey)


for side in [-1, 1]:
    x = side * 1.94
    for z in [0, 3.54]:
        box(x, 1.136, z, 0.195, 2.669, 0.207, grey)
        box(x, 2.48, z, 0.215, 0.041, 0.228, zinc)
    grille(x, 0.116, 3.48, 2.23, -side)
    grille(1.14 * side, 2.45, 3.92, 1.95, -side)
    box(1.14 * side, 1.038, 2.45, 0.144, 2.39, 0.154, zinc)
    box(1.14 * side, 1.033, 3.92, 0.133, 2.37, 0.145, zinc)
box(-5.45, 1.128, 0, 0.196, 2.69, 0.211, zinc)
grille(-5.45, 0.1, 1.01, 2.25, 1)
box(1.97, 0.78, 1.65, 0.10, 1.83, 3.28, "b7b8b2")
# Striped rim on the convex mirror over the brick pier.
rod((1.94, 1.77, 0), (1.94, 2.91, 0), 0.035, steel)
oval(1.94, 2.78, -0.056, 0.364, 0.36, 0.076, grey, 24)
oval(1.94, 2.78, -0.083, 0.318, 0.316, 0.073, "b2c1c6", 24)
for i in range(24):
    a = i * pi / 12
    box(
        1.94 + 0.34 * cos(a),
        2.78 + 0.34 * sin(a),
        -0.111,
        0.053,
        0.092,
        0.032,
        "a43e2d" if i % 2 else bright,
        a,
    )
# A compact location plate, readable from the pavement.
box(2.94, 1.74, -0.302, 1.69, 0.76, 0.102, "264a50")
sign("HEILIG HART", 2.94, 1.88, -0.36, 1.40, 0.207, bright, pi)
sign("Atletiekpiste", 2.94, 1.588, -0.36, 1.21, 0.161, bright, pi)
save("Hertogpoort")

# Staggered brick faces on both sides, a stone plinth and projecting caps.
box(0, 1.19, 0, 3.503, 2.72, 0.305, "a08b77")
palette = ["915738", "895135", "834e38", "9d6146", "87523c", "794634", "a46042"]
for side in [-1, 1]:
    z = side * 0.1545
    for row in range(27):
        for i in range(-1, 15):
            x = -1.75 + i * 0.25 + (row % 2) * 0.125
            x0 = max(x + 0.006, -1.75)
            x1 = min(x + 0.245, 1.75)
            if x1 <= x0:
                continue
            y = 0.226 + row * 0.085
            col = palette[(row * 7 + row // 3 + i * i + row * i) % len(palette)]
            add(
                [(x0, y, z), (x1, y, z), (x1, y + 0.078, z), (x0, y + 0.078, z)],
                [(0, 1, 2, 3)],
                col,
            )
box(0, 0.026, 0, 3.5, 0.394, 0.337, "746b63")
box(-1.6, 1.18, 0, 0.298, 2.75, 0.459, "85492e")
for y in [0.225, 1.484, 2.433]:
    box(-1.6, y, 0, 0.326, 0.096, 0.477, "ad8b70")
box(0, 2.546, 0, 3.5, 0.098, 0.413, "63584c")
box(-1.6, 2.596, 0, 0.393, 0.108, 0.54, "796e5b")
save("Kloostermuur")

# One 4.12 m section of two back-to-back rows of steel bicycle racks.
# The shared bicycle models and their footprints sit between these columns.
box(0, 1.23, 0, 0.12, 2.82, 0.122, grey)
box(0, 0.065, 0, 0.204, 0.172, 0.211, steel)
box(0, 2.52, 0, 0.098, 0.149, 4.52, grey)
box(0, 2.652, 0, 4.126, 0.068, 4.47, "d5dad9")
for i in range(29):
    box(-1.99 + i * 0.142, 2.607, 0, 0.064, 0.043, 4.47, zinc)
for side in [-1, 1]:
    box(0, 2.612, side * 2.236, 4.126, 0.196, 0.073, zinc)
    box(0, 2.515, side * 2.235, 4.126, 0.022, 0.079, steel)
    box(0, 2.51, side * 1.41, 4.126, 0.144, 0.069, grey)
    rod((0, 2.12, 0), (0, 2.48, side * 0.86), 0.039, steel)
    box(0, 0.226, side * 0.085, 4.12, 0.071, 0.061, grey)
save("Stalling")

bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Hertogstraat.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
