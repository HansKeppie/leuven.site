"""Indoor Atletiekhal and the open-air Arena on Sportcampus Arenberg.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/indoor.py
"""

import sys
from pathlib import Path
from math import sin, cos, pi
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, loft, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
white, grey, dark, zinc = "dae0dc", "929b9b", "354144", "b6beba"
wood = ["a27349", "9f704a", "825535", "92613e", "b58959", "825a42", "aa7648"]
glass = ["45595c", "4b6469", "53676b", "5e7171"]

# Align to the return in the long wall. The two green roof slabs share
# one level, with exposed flashing and rectangular smoke hatches.
for x0, x1, z0, z1 in [(-51.5, 1.3, -16.31, 0.57), (-0.54, 35.86, -21.96, 4.32)]:
    x, z = (x0 + x1) / 2, (z0 + z1) / 2
    w, d = x1 - x0, z1 - z0
    box(x, 9.34, z, w, 0.53, d, "afb8b9")
    box(x, 9.05, z, w + 0.02, 0.11, d + 0.02, "6b7475")
    box(x, 9.64, z, w + 0.09, 0.096, d + 0.09, white)
    box(x, 9.725, z, w - 1.6, 0.176, d - 1.6, "77795d")
    n = round(w / 1.82)
    for k in range(n):
        xx = x0 + 0.8 + (k + 0.5) * (w - 1.6) / n
        for j in range(10):
            zz = z0 + 0.8 + (j + 0.5) * (d - 1.6) / 10
            box(
                xx,
                9.815,
                zz,
                (w - 1.6) / n,
                0.023,
                (d - 1.6) / 10,
                ["7b7f5e", "747557", "7b795e", "77795d"][(k * j + k + j * j) % 4],
            )
    box(x, 8.94, z, w - 0.3, 0.135, d - 0.3, "9da9a7")
for x, z in [(-48, -12.7), (27.3, -18), (21.7, 1), (3, -18)]:
    box(x, 9.89, z, 2.4, 0.34, 1.48, grey)
    box(x, 10.12, z, 2.2, 0.155, 1.32, "d9e5e2")
    box(x, 10.21, z, 2, 0.044, 1.16, "9fbac7")


# Frosted panels, horizontal rails and upright timber sun screens.
# Make each face in its own local frame before turning it into position.
def screen(x, z, w, yaw):
    start = len(vertices)
    box(0, 0.01, 0, w, 1.46, 0.17, "a29c8b")
    box(0, 4.72, -0.031, w, 8.55, 0.085, "6e7979")
    bays = round(w / 1.34)
    for i in range(bays):
        mid = -w / 2 + (i + 0.5) * w / bays
        box(mid, 2.52, 0.022, w / bays - 0.033, 3.54, 0.065, glass[(i * 3 + i // 3) % 4])
        box(mid, 6.65, 0.022, w / bays - 0.033, 4.55, 0.07, ["92a5a8", "93a3a4", "92a09f"][i % 3])
    for y in [0.81, 4.31, 8.53]:
        box(0, y, 0.14, w, 0.087, 0.215, dark)
    count = round(w / 0.397)
    for j in range(count):
        u = (j + 0.5) * w / count - w / 2
        box(u, 4.67, 0.253, 0.086, 7.92, 0.193, wood[(j * 31 + j // 4) % len(wood)])
        box(u, 4.67, 0.352, 0.091, 7.919, 0.012, wood[(j * 7 + j // 3) % len(wood)])
    move(start, x, 0, z, yaw)


screen(34.85, -11.08, 20.36, pi / 2)
screen(17.91, -21.27, 33.85, pi)
screen(1, -18.54, 5.63, -pi / 2)
screen(-24.9, -15.86, 51.83, pi)
screen(-50.93, -7.85, 15.87, -pi / 2)
screen(-25.45, 0.14, 51.05, 0)
screen(-0.145, 1.85, 3.47, -pi / 2)
screen(15.05, 3.63, 30.23, 0)
# The glazed entrance wraps around the track-side corner.
for x, z, w, angle in [(34.845, 1.36, 4.74, pi / 2), (32.48, 3.65, 4.81, 0)]:
    begin = len(vertices)
    box(0, 4.12, -0.028, w, 9.69, 0.122, "26363c")
    for j in range(4):
        for i in range(4):
            box(
                (i - 1.5) * w / 4,
                1.24 + j * 2.206,
                0.037,
                w / 4 - 0.045,
                2.166,
                0.047,
                ["35484b", "475a5b", "395052", "49585a"][j],
            )
    for i in range(5):
        box((i - 2) * w / 4, 4.46, 0.084, 0.053, 9.05, 0.098, zinc)
    for h in [0.18, 2.34, 4.56, 6.76, 8.96]:
        box(0, h, 0.084, w, 0.067, 0.098, zinc)
    move(begin, x, 0, z, angle)
# Revolving door with a flat glazed side door.
for h in [0.13, 2.42]:
    rod((34.96, h - 0.107, 1.42), (34.96, h + 0.107, 1.42), 1.16, zinc, 32)
for j in range(10):
    a0 = -pi * 0.5 + pi * j / 10
    a1 = a0 + pi / 10
    x0, z0 = 34.96 + 1.106 * cos(a0), 1.42 + 1.106 * sin(a0)
    x1, z1 = 34.96 + 1.106 * cos(a1), 1.42 + 1.106 * sin(a1)
    if j in [0, 2, 4, 6, 8, 9]:
        rod((x0, 0.15, z0), (x0, 2.42, z0), 0.035, zinc)
    add(
        [(x0, 0.18, z0), (x1, 0.18, z1), (x1, 2.33, z1), (x0, 2.33, z0)],
        [(0, 1, 2, 3)],
        glass[j % 4] if j not in (4, 5) else "263136",
    )
box(34.99, 1.16, -0.37, 0.07, 2.32, 1.05, grey)
box(35.04, 1.2, -0.37, 0.058, 2.12, 0.87, "36494f")
box(35.098, 1.07, -0.126, 0.063, 0.76, 0.035, white)
box(35.244, 3.06, 1.32, 0.18, 0.656, 4.59, dark)
sign("INDOOR ATLETIEKHAL", 35.344, 3.06, 1.32, 4, 0.285, white, pi / 2)
# Inset planting bed against the timber screen.
box(35.86, 0.098, -11.15, 1.01, 0.555, 15.88, "bcb9ae")
box(35.86, 0.35, -11.15, 0.84, 0.127, 15.72, "584537")
for j in range(68):
    h = 0.76 + 0.12 * sin(j * 4.3)
    x, z = 35.86 + 0.17 * sin(j * 1.8), -18.86 + j * 0.23
    loft(
        [(x, 0.35, z, 0.241, 0.15), (x, 0.57, z, 0.261, 0.232), (x, h, z, 0.129, 0.11)],
        ["4e6537", "748447", "596d3f"][j % 3],
        6,
    )
save("Atletiekhal")


# One radial section per instance. Split each course into stone blocks
# with alternating joints. Local +Z points away from the grass.
def course(r0, r1, low, top, a, b, col):
    points = [
        (r * sin(t), y, r * cos(t) - 18.15)
        for y in [low, top]
        for r, t in [(r0, a), (r0, b), (r1, b), (r1, a)]
    ]
    add(
        points,
        [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (2, 6, 7, 3), (0, 3, 7, 4), (1, 5, 6, 2)],
        col,
    )


for j in range(6):
    r0 = 15.4 + 0.736 * j
    top = 0.28 + j * 0.276
    course(r0, r0 + 0.742, -0.33, top - 0.084, -0.0601, 0.0601, "968c7e")
    edges = [-0.06, 0, 0.06] if j % 2 else [-0.06, -0.029, 0.029, 0.06]
    for k, (a, b) in enumerate(zip(edges, edges[1:])):
        course(
            r0 - 0.035,
            r0 + 0.747,
            top - 0.088,
            top,
            a + 0.00035,
            b - 0.00035,
            ["c2b9a2", "c8c0ab", "b8b29e"][(j + k) % 3],
        )
course(19.8, 20.92, -0.34, 1.69, -0.0601, 0.0601, "847869")
for j in range(10):
    x = -1.108 + j * 0.247
    h = 2.61 + 0.083 * sin(3.21 * j)
    loft(
        [
            (x, 1.61, 2.24, 0.202, 0.443),
            (x, h - 0.28, 2.24, 0.219, 0.483),
            (x, h, 2.24, 0.169, 0.349),
        ],
        ["3d582a", "415f2c", "4c6630"][j % 3],
        7,
    )
save("Zitboog")
rod((0, -0.22, 0), (0, 8.33, 0), 0.071, grey)
box(0, 8.33, 0, 1.69, 0.096, 0.088, zinc)
for side in [-1, 1]:
    box(side * 0.445, 8.34, 0.079, 0.69, 0.431, 0.235, dark)
    box(side * 0.445, 8.34, 0.203, 0.626, 0.393, 0.055, white)
save("Theaterlicht")

bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Indoor.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
