"""Café Buurthuis on the Pastoriestraat and Bierbeekstraat corner, June 2024.

blender -b --factory-startup --python cities/leuven/bake/buurthuis.py

"""

import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# Local to the original display origin. The village hall continues
# behind the 6.91 m western return. Keep its long flat roof in place.
left, right, back = -9.19, 4.47, -6.91
width, mid = right - left, (right + left) / 2
plaster, lime, ash, sill, iron, recess = "efeee9", "f9f8f2", "716c63", "a4a19a", "28272a", "393838"
upper = [-6.74, -3.69, -0.64, 2.41]
lower = [-5.01, -2.18, 0.65, 3.48]
doors = [(-8.14, 0, 0), (left, -1.42, -pi / 2)]


def wrap(y, h, depth, tone):
    # Painted front and two returns with the same string courses.
    box(mid, y, depth / 2, width + 2 * depth, h, depth, tone)
    for edge, side in [(left, -1), (right, 1)]:
        box(edge + side * (depth / 2 - 0.055), y, back / 2, depth + 0.11, h, -back, tone)


wrap(4.21, 7.44, 0.067, plaster)
wrap(0.055, 0.97, 0.087, "696962")
wrap(0.527, 0.047, 0.097, "837f78")
for k in range(8):
    wrap(0.956 + k * 0.421, 0.014, 0.072, "b8b7b2")
for y in [5.47, 6.58]:
    wrap(y, 0.025, 0.089, "c5c2ba")
    wrap(y + 0.041, 0.055, 0.107, lime)
for y, h, d, c in [
    (4.16, 0.045, 0.116, "bab9b4"),
    (4.222, 0.073, 0.141, lime),
    (4.675, 0.10, 0.138, "54534e"),
    (4.782, 0.116, 0.174, ash),
    (7.68, 0.083, 0.142, "b6b4af"),
    (7.771, 0.106, 0.181, lime),
    (7.87, 0.089, 0.235, "5e584d"),
    (7.954, 0.106, 0.282, "342f2b"),
]:
    wrap(y, h, d, c)
# Infilled rectangle over the first door, with stepped plaster edges.
box(-8.16, 3.56, 0.092, 2.14, 0.736, 0.055, "c6c4bd")
box(-8.16, 3.56, 0.123, 2.084, 0.693, 0.062, lime)
box(-8.16, 3.56, 0.148, 1.975, 0.579, 0.03, plaster)
for u in [left + 0.01, right - 0.025]:
    rod((u, 0.01, back - 0.08), (u, 7.98, back - 0.08), 0.078, "494746")
save("Buurthuis_Plaster")

# A short ridge, four hips and the dark edge seen over the cornice.
corners = [
    (left - 0.27, 8.0, 0.27),
    (right + 0.27, 8.0, 0.27),
    (right + 0.27, 8.0, back - 0.19),
    (left - 0.27, 8.0, back - 0.19),
]
ridge = [(left + 3.16, 9.96, back / 2), (right - 3.16, 9.96, back / 2)]
add(corners + ridge, [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)], "695247")
rod(*ridge, 0.105, "514239")
for a, b in zip(corners, [0, 1, 1, 0]):
    rod(a, ridge[b], 0.068, "514239")
save("Buurthuis_Tile")

# Vertical-board doors below a dark rectangular fanlight.
for u, d, angle in doors:
    mark = len(vertices)
    box(0, 0.01, 0.158, 1.15, 0.282, 0.336, sill)
    box(0, 1.623, 0.101, 1.087, 3.037, 0.084, recess)
    box(0, 3.104, 0.126, 1.29, 0.138, 0.145, sill)
    for side in [-1, 1]:
        box(side * 0.567, 1.581, 0.143, 0.097, 3.017, 0.128, "b6b2ac")
        box(side * 0.477, 1.601, 0.131, 0.078, 2.92, 0.109, "4b4945")
    for k in range(7):
        box((k - 3) * 0.125, 1.338, 0.149, 0.12, 2.362, 0.037, ["565552", "585753", "53514e"][k % 3])
    for y in [2.474, 2.553, 3.005]:
        box(0, y, 0.156, 0.919, 0.061, 0.061, "48463f")
    box(0, 2.786, 0.153, 0.867, 0.397, 0.018, "1f272a")
    box(-0.205, 1.013, 0.181, 0.319, 0.082, 0.041, "c8c6c0")
    box(-0.205, 1.011, 0.204, 0.269, 0.032, 0.011, "3c3a37")
    rod((0.324, 1.156, 0.201), (0.324, 1.049, 0.201), 0.024, "a7a391")
    rod((0.324, 1.148, 0.163), (0.324, 1.148, 0.211), 0.024, "a7a391")
    move(mark, u, 0, d, angle)
save("Buurthuis_Doors")


def opening(y, h, trim):
    top = y + h
    box(0, y + h / 2, 0.095, 1.363, h, 0.047, recess)
    box(0, y - 0.047, 0.162, 1.634, 0.155, 0.252, sill)
    box(0, y + 0.031, 0.173, 1.67, 0.04, 0.274, "c6c3b9")
    for side in [-1, 1]:
        box(0.688 * side, y + h / 2, 0.12, 0.074, h, 0.102, "d2cec5")
    if not trim:
        box(0, top, 0.128, 1.643, 0.152, 0.175, sill)
        return
    # Narrow band of darker stone steps out around each of the four
    # upper sashes. Two sloping head blocks meet under a central key.
    for side in [-1, 1]:
        box(0.726 * side, y + h / 2, 0.158, 0.176, h, 0.166, ash)
        box(0.782 * side, y + h / 2, 0.229, 0.034, h, 0.053, "9c968a")
        box(0.645 * side, y + h / 2, 0.187, 0.041, h, 0.083, "4f4e4a")
        box(0.709 * side, top - 0.125, 0.176, 0.234, 0.186, 0.193, "6a655b")
        for dy, w, c in [(0.05, 0.218, "58564f"), (0.19, 0.064, ash), (0.245, 0.039, "999288")]:
            box(0.397 * side, top + dy, 0.155, 0.84, w, 0.206, c, -side * 0.177)
        for k in range(3):
            box(
                side * (0.149 + 0.114 * k),
                top + 0.294 - k * 0.022,
                0.159,
                0.087,
                0.072,
                0.126,
                ash,
                -side * 0.177,
            )
    box(0, top + 0.139, 0.216, 0.164, 0.415, 0.148, ash)
    box(0, top + 0.356, 0.217, 0.227, 0.072, 0.194, "625e54")
    box(0, top + 0.43, 0.214, 0.116, 0.115, 0.118, ash, pi / 4)


for u in upper:
    mark = len(vertices)
    opening(4.621, 2.416, True)
    move(mark, u, 0, 0)
windows = [(u, 0, 0) for u in lower] + [(left, -4.65, -pi / 2)]
for u, d, angle in windows:
    mark = len(vertices)
    opening(1.021, 2.075, False)
    move(mark, u, 0, d, angle)
save("Buurthuis_Stone")

for u in upper:
    box(u, 5.812, 0.133, 1.198, 2.332, 0.023, "7e908f")
save("Buurthuis_Glass")


def roller(top, bottom):
    height = top - bottom
    box(0, top - height / 2, 0.155, 1.204, height, 0.032, "e1e2de")
    # Single face per shallow stripe. Keep the profile readable on foot.
    for j in range(1, int(height / 0.067)):
        y = top - j * 0.067
        add(
            [(-0.598, y, 0.175), (0.598, y, 0.175), (0.598, y + 0.012, 0.175), (-0.598, y + 0.012, 0.175)],
            [(0, 1, 2, 3)],
            "c5c7c5",
        )
    box(0, bottom, 0.169, 1.214, 0.043, 0.039, "938f85")
    for side in [-1, 1]:
        box(0.606 * side, top - height / 2, 0.171, 0.033, height, 0.042, "9a9993")


for u, bottom in zip(upper, [4.701, 4.963, 6.451, 4.701]):
    mark = len(vertices)
    box(0, 5.786, 0.143, 0.098, 2.272, 0.024, "d3d2c8")
    roller(6.99, bottom)
    move(mark, u, 0, 0)
for u, d, angle in windows:
    mark = len(vertices)
    roller(3.017, 1.086)
    move(mark, u, 0, d, angle)
save("Buurthuis_Shutters")

# The only café name on the front is a small framed diamond by the door.
cream, teal, ochre, red = "fff6df", "428e93", "dbab73", "932f24"
u, y = -6.66, 1.836
box(u, y, 0.111, 1.134, 1.454, 0.085, "959593")
box(u, y, 0.143, 1.095, 1.421, 0.055, lime)
box(u, y, 0.164, 1.021, 1.343, 0.021, "eae7dd")
for tone, side, depth in [
    (teal, 0.744, 0.18),
    (cream, 0.707, 0.185),
    (teal, 0.666, 0.19),
    (cream, 0.621, 0.195),
]:
    box(u, y, depth, side, side, 0.007, tone, pi / 4)
for side in [-1, 1]:
    box(u + side * 0.397, y - 0.01, 0.201, 0.147, 0.152, 0.014, ochre, -side * 0.284)
box(u, y, 0.203, 0.756, 0.174, 0.017, "f6cf93")
sign("Café", u, y + 0.167, 0.211, 0.242, 0.11, iron)
sign("BUURTHUIS", u, y, 0.217, 0.65, 0.107, red)
box(u, y - 0.208, 0.203, 0.112, 0.165, 0.018, red, -0.137)
for a, b in pairwise([-1.61, -0.82, 0, 0.82, 1.61]):
    rod(
        (u + 0.048 + 0.045 * cos(a), y - 0.218 + 0.043 * sin(a), 0.211),
        (u + 0.048 + 0.045 * cos(b), y - 0.218 + 0.043 * sin(b), 0.211),
        0.009,
        red,
        5,
    )
box(u, y - 0.292, 0.209, 0.131, 0.021, 0.022, iron)
box(u - 0.01, y - 0.138, 0.209, 0.126, 0.025, 0.022, cream, -0.137)
for side in [-1, 1]:
    box(u + side * 0.232, y + 0.173, 0.21, 0.046, 0.046, 0.009, teal, pi / 4)
box(-8.978, 2.685, 0.102, 0.353, 0.182, 0.047, "97968e")
box(-8.978, 2.685, 0.128, 0.335, 0.164, 0.025, lime)
sign("PASTORIE", -8.978, 2.699, 0.146, 0.287, 0.048, iron)
sign("STRAAT", -8.895, 2.642, 0.146, 0.126, 0.025, iron)
box(-7.448, 2.327, 0.095, 0.134, 0.159, 0.059, "504e48")
sign("1", -7.448, 2.327, 0.13, 0.028, 0.09, lime)

# Wrought iron curls above the side door and a small hanging roundel.
x, z = left - 0.841, -0.592
box(left - 0.114, 3.664, z, 0.159, 0.819, 0.071, iron)
box(left - 0.675, 3.773, z, 1.319, 0.061, 0.084, iron)
for dx in [-0.246, 0.246]:
    rod((x + dx, 3.783, z), (x + dx, 3.406, z), 0.016, iron)
for a, b in pairwise([0, 0.43, 0.885, 1.357, 1.839, 2.27, 2.71, pi]):
    for x0, r in [(left - 0.426, 0.239), (left - 0.961, 0.282)]:
        rod((x0 + r * cos(a), 3.774 + r * sin(a), z), (x0 + r * cos(b), 3.774 + r * sin(b), z), 0.014, iron, 5)
rod((x, 3.137, z - 0.069), (x, 3.137, z + 0.069), 0.414, iron, 32)
rod((x, 3.137, z - 0.077), (x, 3.137, z + 0.077), 0.365, cream, 32)
for side, angle in [(-1, pi), (1, 0)]:
    sign("La Trappe", x, 3.167, z + side * 0.083, 0.529, 0.101, iron, angle)
    sign("TRAPPIST", x, 3.044, z + side * 0.083, 0.297, 0.036, ash, angle)
box(left - 0.288, 5.201, z, 0.428, 0.706, 0.147, "962921")
box(left - 0.278, 5.201, z, 0.218, 0.476, 0.164, red)
box(left - 0.271, 5.201, z, 0.034, 0.338, 0.178, ochre)
# Far end of the terrace.
box(4.29, 3.139, 0.621, 0.067, 0.05, 1.201, iron)
box(4.29, 2.829, 0.772, 0.1, 0.567, 0.681, iron)
rod((4.231, 2.819, 0.771), (4.349, 2.819, 0.771), 0.201, cream, 16)
save("Buurthuis_Sign")

# A single row alongside the windows. The legs spread out to the corners.
# Keep the centres and offsets in sync with shared/fittedFronts.ts.
chrome, wicker = "a49e94", "95684b"


def chair():
    for side in [-1, 1]:
        rod((side * 0.249, -0.024, -0.251), (side * 0.184, 0.451, -0.181), 0.016, chrome, 6)
        rod((side * 0.242, -0.024, 0.237), (side * 0.188, 0.451, 0.182), 0.016, chrome, 6)
        rod((side * 0.188, 0.438, 0.181), (side * 0.214, 0.715, 0.183), 0.016, chrome, 6)
        rod((side * 0.214, 0.715, 0.183), (side * 0.216, 0.771, -0.116), 0.016, chrome, 6)
        rod((side * 0.185, 0.438, -0.179), (side * 0.211, 0.765, -0.116), 0.016, chrome, 6)
    box(0, 0.419, 0, 0.423, 0.058, 0.411, "64544a")
    box(0, 0.459, 0, 0.424, 0.042, 0.417, wicker)

    # Curved wicker backs with a continuous tubular rail.
    def backpoint(a, h):
        return (0.216 * cos(a), h, -0.115 - 0.118 * sin(a) - (h - 0.76) * 0.174)

    for k in range(6):
        a, b = k * pi / 6, (k + 1) * pi / 6
        add(
            [backpoint(a, 0.477), backpoint(a, 0.786), backpoint(b, 0.786), backpoint(b, 0.477)],
            [(0, 1, 2, 3)],
            wicker if k % 2 else "9f7051",
        )
        rod(backpoint(a, 0.792), backpoint(b, 0.792), 0.017, chrome, 6)


for i, u in enumerate([-5.67, -2.94, -0.21, 2.52]):
    mark = len(vertices)
    turned(
        0, 0, 0, [(-0.027, 0.239), (0.039, 0.232), (0.083, 0.047), (0.686, 0.047), (0.699, 0.182)], "57544e", 10
    )
    box(0, 0.703, 0, 0.655, 0.041, 0.655, chrome)
    box(0, 0.737, 0, 0.674, 0.036, 0.674, "f7f3e8")
    for side in [-1, 1]:
        start = len(vertices)
        chair()
        move(start, side * 0.682, 0, 0, -side * pi / 2 + (0.105 if (i % 2) else -0.069))
    move(mark, u, 0.0134 * u - 0.012, 0.692)
save("Buurthuis_Tables")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Buurthuis.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
