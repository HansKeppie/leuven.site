"""30CC/Minnepoort. Front wall on Dirk Boutslaan, foyer on the return.

blender -b --factory-startup --python cities/leuven/bake/minnepoort.py
"""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right, centre = -9.54, 4.49, -2.525
span = right - left
chalk, granite, brick = "e5e3d6", "bcb8ac", "995641"
glass, iron, gold = "3b4e56", "353939", "daac59"
red = "ce2f36"
door = 6.32

# Cornice turns the corner, above four rows of windows. The pitched
# roof behind it stays in the city mesh.
box(centre, 16.79, 0.335, span + 1.95, 0.28, 1.744, granite)
box(right + 0.41, 16.79, -18.48, 1.125, 0.28, 37.524, granite)
box(right + 0.16, 16.57, -18.48, 0.346, 0.158, 37.09, "836e5a")
box(centre, 16.577, 0.207, span + 0.26, 0.148, 0.294, "756758")
# Close the triangle over the projecting eave to the surveyed ridge.
# Otherwise the old tile draws another row of windows in the roof.
add([(left, 16.79, 0.075), (right, 16.79, 0.075), (centre, 23.54, 0.075)], [(0, 1, 2)], "686460")
for i in range(-12, 13):
    x = centre + 0.534 * i
    box(x, 16.875 + (6.6 - abs(i) * 0.512) / 2, 0.086, 0.029, 6.6 - abs(i) * 0.512, 0.032, "595650")
save("Minnepoort_Coping")

box(centre, 1.18, 0.098, span + 0.32, 3.54, 0.355, granite)
box(right + 0.061, 1.232, -18.51, 0.241, 3.41, 37.091, granite)
# Rectangular stone planter wraps the existing shade tree at the corner.
box(7.107, 0.306, -1.754, 5.02, 1.263, 3.463, granite)


def ashlar(x, z, span, top, rows, angle=0):
    start = len(vertices)
    for k in range(rows):
        offset = -0.285 * (k % 2)
        y = top - 0.224 * k
        for i in range(int(span / 0.517) + 2):
            a = max(0, offset + 0.517 * i) + 0.005
            b = min(span, offset + 0.517 * (i + 1)) - 0.005
            if b <= a:
                continue
            add(
                [(a, y - 0.216, 0.0), (b, y - 0.216, 0.0), (b, y, 0), (a, y, 0)],
                [(0, 1, 2, 3)],
                ("c5c6bf", "c5bfb6", "c8c0bb", "cccac5", "bab6b5")[(i * i + k * 7 + i * k) % 5],
            )
    move(start, x, 0, z, angle)


ashlar(left - 0.144, 0.282, span + 0.298, 2.944, 14)
ashlar(right + 0.188, -9.198, 27.846, 2.928, 12, pi / 2)
ashlar(4.642, -0.018, 4.923, 0.903, 5)
ashlar(9.625, -0.046, 3.407, 0.91, 4, pi / 2)
save("Minnepoort_Ashlar")

box(7.107, 0.932, -1.754, 5.15, 0.122, 3.594, "938e7d")
for i in range(6):
    for k in range(4):
        x, z = 5.097 + i * 0.791, -0.512 - k * 0.813
        oval(
            x,
            1.024 + 0.07 * sin(2 * i + 3 * k),
            z,
            0.531,
            0.226,
            0.503,
            ["4f6b3b", "516942", "5e7638"][(i + k) % 3],
            7,
        )
for i in range(5):
    oval(8.06 + 0.283 * i, 1.278, -3.013, 0.32, 0.394, 0.387, "788d4c", 7)
    for k in range(4):
        oval(
            8.06 + 0.283 * i + 0.145 * cos(i + k),
            1.613 - 0.105 * sin(i * k),
            -3.013 + 0.18 * sin(k),
            0.111,
            0.131,
            0.142,
            "eae2ca",
            6,
        )
save("Minnepoort_Garden")

# An original theatre scene on the end wall. Stacks of ochre frames,
# two angular theatre masks and a wooden shipping case under the windows.
box(centre, 9.731, 0.073, span + 0.215, 13.691, 0.255, "d4dade")
box(centre, 9.727, 0.211, 12.65, 13.541, 0.027, "333343")


def paint(x, y, w, h, z, col):
    add(
        [
            (x - w / 2, y - h / 2, z),
            (x + w / 2, y - h / 2, z),
            (x + w / 2, y + h / 2, z),
            (x - w / 2, y + h / 2, z),
        ],
        [(0, 1, 2, 3)],
        col,
    )


def polygon(x, y, z, pts, col):
    add([(x + a, y + b, z) for a, b in pts], [tuple(range(len(pts)))], col)


for j, (x, w, h, col) in enumerate(
    [
        (-7.537, 1.714, 12.16, "83634c"),
        (-5.788, 1.707, 10.76, "676069"),
        (-0.759, 1.453, 12.61, "995e43"),
        (0.619, 1.168, 13.12, "434751"),
        (1.562, 0.797, 10.56, "927555"),
    ]
):
    paint(x, 2.966 + h / 2, w, h, 0.235, col)
    for s in (-1, 1):
        paint(x + s * (w / 2 - 0.078), 2.966 + h / 2, 0.116, h, 0.244, ("dfba87", "423e38")[s == 1])
    for y in (4.25 + 0.41 * j, 12.71 - 0.21 * j):
        paint(x, y, w - 0.21, 0.449, 0.25, "eee8d6")
        paint(x, y + 0.011, w - 0.41, 0.078, 0.26, "bb6246")
for j, (x, h, s) in enumerate([(-7.063, 8.36, 1), (2.085, 11.44, -1)]):
    w = 3.35
    for i, col in enumerate(("7b5334", "f1c97b", "ac6b32", "e7a641", "91643d", "f7cd6f", "735735", "212736")):
        paint(x, 2.962 + h / 2, w - 0.162 * i, h - 0.162 * i, 0.268 + i * 0.005, col)
    y = 2.962 + h * 0.60
    # Comedy and tragedy in simple planes of light and shadow.
    polygon(
        x,
        y,
        0.328,
        [(-0.827, 1.504), (0.8, 1.33), (0.716, -0.826), (0.162, -1.51), (-0.447, -1.028), (-0.793, 0.152)],
        "c67b59",
    )
    polygon(
        x,
        y,
        0.332,
        [(-0.827, 1.504), (0.04, 1.031), (0.192, -0.436), (-0.447, -1.028), (-0.793, 0.152)],
        "f3c38c",
    )
    polygon(x, y, 0.336, [(-0.04, 0.476), (0.299, -0.318), (-0.171, -0.257)], "9c553b")
    for hand in (-1, 1):
        a = 0.367 * hand
        polygon(x + a, y, 0.341, [(-0.232, 0.482), (0.225, 0.51 + 0.089 * hand * s), (0.017, 0.302)], "272332")
        for k in range(9):
            oval(x + 0.717 * hand, 3.624 + k * (h - 1.42) / 8, 0.319, 0.067, 0.109, 0.032, gold, 6)
    polygon(
        x,
        y,
        0.353,
        [(-0.421, -0.698 + 0.188 * s), (0, -0.725), (0.427, -0.686 + 0.188 * s), (0, -0.888)],
        "732832",
    )
    for i in range(3):
        polygon(
            x,
            y,
            0.344,
            [(-0.72 + i * 0.52, 1.332), (-0.51 + i * 0.52, 2.024 + 0.104 * i), (-0.21 + i * 0.52, 1.302)],
            gold,
        )

box(-3.59, 9.64, 0.302, 2.253, 13.365, 0.037, "c39e7b")
for x in (-4.615, -2.564):
    box(x, 9.63, 0.336, 0.108, 13.363, 0.022, "edd6ac")
for y in (3.122, 6.127, 9.206, 12.714, 16.13):
    box(-3.59, y, 0.331, 2.139, 0.091, 0.022, "a27757")
for x in (-3.86, -3.32):
    box(x, 6.731, 0.343, 0.066, 0.495, 0.015, iron)
    polygon(x, 6.933, 0.355, [(-0.154, 0), (0.154, 0), (0, 0.285)], iron)
box(-3.59, 6.376, 0.343, 1.18, 0.05, 0.015, iron)
save("Minnepoort_Masks")

for k, y in enumerate((4.622, 8.232, 10.97, 14.416)):
    h = 2.126 if k == 0 else 1.673
    box(-3.59, y, 0.359, 1.423, h + 0.177, 0.058, iron)
    box(-3.59, y - h / 2 - 0.087, 0.413, 1.625, 0.106, 0.227, "d4c6ad")
box(-8.198, 3.47, 0.36, 1.32, 0.293, 0.059, "284481")
sign("DIRK BOUTSLAAN", -8.198, 3.47, 0.396, 1.192, 0.101, chalk)
save("Minnepoort_Mullions")
for k, y in enumerate((4.622, 8.232, 10.97, 14.416)):
    box(-3.59, y, 0.398, 1.248, 2.126 if k == 0 else 1.673, 0.034, glass)
save("Minnepoort_WestGlass")


# Turn right at the end of the mural. The street entrance is in this
# long side, facing the forecourt. Distances run from the corner.
def side(name):
    move(0, right, 0, 0, pi / 2)
    save("Minnepoort_" + name)


box(18.488, 9.46, 0.036, 37.055, 14.346, 0.162, brick)
side("Brick")
# Terrace staircase. Each step is 30 cm deep. The landing stands
# 2.16 m above the surveyed window anchor, 1.92 m above the forecourt.
box(door, 1.048, 0.912, 5.728, 2.217, 1.693, "989790")
for k in range(12):
    rise = 0.24 + 0.16 * (12 - k)
    z = 1.82 + 0.3 * k
    box(door, rise / 2 - 0.023, z, 5.706, rise + 0.046, 0.301, "9f9e98")
    box(door, rise - 0.023, z + 0.017, 5.71, 0.053, 0.338, "c8c3b9")
side("Flight")

for hand in (-1, 1):
    x = door + hand * 2.766
    for lift in (0.437, 0.974):
        rod((x, 2.16 + lift, 0.348), (x, 2.16 + lift, 1.84), 0.038, "6d7777")
        rod((x, 2.16 + lift, 1.84), (x, 0.238 + lift, 5.44), 0.038, "6d7777")
    for k in range(7):
        z = 1.84 + 0.60 * k
        rise = 2.16 - 0.32 * k
        rod((x, rise - 0.19, z), (x, rise + 0.974, z), 0.033, "6d7777")
    rod((x, 1.97, 0.41), (x, 3.13, 0.41), 0.033, "6d7777")
side("Rail")

# The glass doors span the stair. A white letter per pane continues the
# venue name to the right of the entrance.
for j in range(6):
    x = door + (j - 2.5) * 0.803
    box(x, 3.427, 0.161, 0.746, 2.461, 0.059, glass)
for row in range(4):
    for k in range(27):
        if not row and k < 7:
            continue
        x = 1.065 + 1.329 * k
        box(x, 3.977 + 3.475 * row, 0.151, 0.981, 1.91, 0.039, glass)
side("Glass")

for k in range(7):
    x = door + (k - 3) * 0.803
    box(x, 3.428, 0.202, 0.061, 2.616, 0.086, "8e9694")
    if k == 6:
        break
    box(x + 0.4, 4.421, 0.211, 0.786, 0.06, 0.086, "969890")
    box(x + 0.4, 2.239, 0.211, 0.794, 0.137, 0.085, "626866")
    for h in (3.085, 3.484):
        rod((x + 0.4, h, 0.18), (x + 0.4, h, 0.276), 0.023, "b9c3be")
    rod((x + 0.4, 3.068, 0.274), (x + 0.4, 3.503, 0.274), 0.022, "b9c3be")
for row in range(4):
    for k in range(27):
        if not row and k < 7:
            continue
        x, y = 1.065 + 1.329 * k, 3.977 + 3.475 * row
        for hand in (-1, 1):
            box(x + hand * 0.493, y, 0.183, 0.068, 1.994, 0.107, "573d31")
        box(x, y + 1.01, 0.196, 1.123, 0.133, 0.235, "c9c4ac")
        box(x, y - 0.977, 0.213, 1.133, 0.096, 0.261, "888988")
        if row < 3:
            box(x, y - 1.468, 0.157, 0.971, 0.836, 0.091, "dedbca")
box(door, 4.958, 1.175, 5.852, 0.245, 2.171, iron)
box(door, 5.12, 2.209, 5.913, 0.691, 0.143, red)
side("Frames")
sign("30CC / MINNEPOORT", door, 5.128, 2.317, 5.314, 0.394, "f9f8f2")
for k, letter in enumerate("30CCMINNEPOORT"):
    sign(letter, 1.065 + (k + 7) * 1.329, 4.109, 0.203, 0.203 if letter == "I" else 0.425, 0.458, chalk)
side("Sign")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Minnepoort.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
