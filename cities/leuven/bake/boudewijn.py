"""Path between the Kessel-Lo football grounds and the Gaston Roelants track.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/boudewijn.py
"""

import sys
from math import sin, cos, pi
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, loft, rod, save, sign

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
green, dark, zinc = "2d6446", "23493d", "9cabae"
white, steel = "f0f0df", "728184"


def mesh(left, right, low, high, n, m, t, col):
    for i in range(1, n):
        x = left + (right - left) * i / n
        add(
            [(x - t, low, 0), (x + t, low, 0), (x + t, high, 0), (x - t, high, 0)],
            [(0, 1, 2, 3)],
            col,
        )
    for i in range(1, m):
        y = low + (high - low) * i / m
        add(
            [
                (left, y - t, 0.001),
                (right, y - t, 0.001),
                (right, y + t, 0.001),
                (left, y + t, 0.001),
            ],
            [(0, 1, 2, 3)],
            col,
        )


# Low pitch-side railings, green perimeter mesh and taller ball stops.
for name, h in [("Leuning", 1.064), ("Hek", 1.78), ("Vangnet", 5.7)]:
    pole = 0.048 if name == "Vangnet" else 0.034
    rod((-1.5, -0.17, 0), (-1.5, h + 0.032, 0), pole, green)
    rod((-1.5, h, 0), (1.5, h, 0), 0.035 if name != "Vangnet" else 0.018, green)
    box(0, 0.098, 0, 3.012, 0.025, 0.023, dark)
    if name == "Leuning":
        mesh(-1.5, 1.5, 0.098, h, 27, 6, 0.005, dark)
    else:
        mesh(-1.5, 1.5, 0.098, h, 21, round(h / 0.155), 0.005, green)
    save(name)

# The track fence remains visible above the clipped hedge.
for j in range(12):
    x = -1.372 + j * 0.249
    y = 1.285 + 0.08 * sin(j * 7.9)
    loft(
        [(x, -0.128, 0, 0.175, 0.273), (x, y - 0.38, 0, 0.208, 0.352), (x, y, 0, 0.144, 0.237)],
        ["40572c", "3d5626", "516732", "526934"][j % 4],
        7,
    )
    for k in range(5):
        a = k * 2.39 + j
        u = x + 0.133 * cos(a)
        v = 0.253 * sin(a)
        top = y - 0.097 * k
        loft(
            [
                (u, top - 0.187, v, 0.093, 0.092),
                (u, top - 0.058, v, 0.113, 0.141),
                (u, top + 0.055, v, 0.061, 0.071),
            ],
            ["68803b", "607637", "5a6e31"][k % 3],
            5,
        )
box(-1.485, 0.824, 0.025, 0.057, 1.865, 0.056, green)
box(0, 1.744, 0, 3.006, 0.039, 0.037, green)
mesh(-1.5, 1.5, 1.19, 1.75, 28, 5, 0.005, dark)
save("Haag")

# Open leaf with a pair of hinges at the origin.
box(0, 0.826, 0, 0.146, 2.01, 0.147, green)
for z in (-0.122, -1.944):
    box(0, 0.933, z, 0.072, 1.664, 0.074, green)
for y in (0.135, 1.728):
    box(0, y, -1.017, 0.074, 0.072, 1.86, green)
    rod((0, y - 0.103, -0.081), (0, y + 0.103, -0.081), 0.039, zinc)
for j in range(1, 17):
    box(0, 0.935, -0.124 - j * 0.107, 0.024, 1.554, 0.027, green)
rod((0, 0.156, -0.118), (0, 1.738, -1.948), 0.022, green)
box(0, 0.934, -1.926, 0.126, 0.202, 0.139, steel)
box(0, 0.968, -1.881, 0.203, 0.043, 0.194, zinc)
save("Poort")

for name, title, label, colour in (
    ("KVC", "BOUDEWIJNSTADION", "KVC KESSEL-LO 2000", "21628b"),
    ("DCLA", "ATLETIEKARENA", "GASTON ROELANTS", "a71d2a"),
):
    for side in (-1, 1):
        rod((side * 0.805, -0.1, 0), (side * 0.805, 2.38, 0), 0.042, zinc)
    box(0, 1.974, 0.033, 2.182, 0.789, 0.084, dark)
    box(0, 2.133, 0.075, 2.154, 0.438, 0.031, colour)
    sign(title, 0, 2.138, 0.096, 1.959, 0.171, white)
    box(0, 1.758, 0.075, 2.154, 0.304, 0.031, white)
    sign(label, 0, 1.76, 0.096, 1.791, 0.138, dark)
    save(name)

# Yellow corner flag and galvanised truss masts.
rod((0, -0.076, 0), (0, 1.548, 0), 0.015, white)
for i in range(8):
    pts = []
    for j, k in ((i, 0), (i + 1, 0), (i + 1, 1), (i, 1)):
        pts.append((j * 0.049, 1.541 - k * 0.279 - 0.003 * j * j, 0.049 * sin(j * 0.91 - k * 0.7)))
    add(pts, [(0, 1, 2, 3)], "e5df57")
save("Hoekvlag")

box(0, 0.082, 0, 0.867, 0.477, 0.867, "aaa994")


def point(j, y):
    radius = 0.421 - 0.011 * y
    angle = j * pi * 2 / 3
    return (radius * cos(angle), y, radius * sin(angle))


for j in range(3):
    rod(point(j, 0.13), point(j, 16.12), 0.046, zinc)
    for i in range(18):
        h = 0.24 + i * 0.87
        rod(point(j, h), point(j + 1, h), 0.017, steel, 5)
        rod(point(j + i % 2, h), point(j + 1 - i % 2, h + 0.87), 0.017, zinc, 5)
box(0, 16.06, 0, 0.22, 0.174, 3.36, steel)
for z in (-1.145, -0.393, 0.393, 1.145):
    box(0.067, 16.37, z, 0.415, 0.645, 0.688, dark, -0.72)
    box(0.249, 16.217, z, 0.083, 0.572, 0.643, "f2f1e0", -0.72)
save("Lichttoren")

bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Boudewijn.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
