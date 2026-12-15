"""The Tervuurse Poort kiosk on the little green off Tervuursevest.

blender -b --factory-startup --python cities/leuven/bake/tervuursepoort.py
"""

import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right, mid = -4.25, 4.30, 0.025
span = right - left
blue, white, steel = "1c438d", "f7f6ed", "a9adae"
trim, shade, ice = "112c6d", "505457", "dceafc"
door = 0.59

# Painted panels on a raised white sill. The right-hand end has a
# separate window, the opposite end is blank.
box(mid, 0.019, -1.92, span, 0.736, 3.83, white)
box(mid, 0.348, -1.912, span + 0.031, 0.065, 3.91, "d4d7d4")
box(mid, 1.494, -3.762, span, 2.407, 0.111, white)
box(left + 0.04, 1.485, -1.875, 0.113, 2.433, 3.632, white)
box(right - 0.04, 1.476, -0.108, 0.113, 2.391, 0.292, white)
box(right - 0.04, 1.476, -2.945, 0.113, 2.391, 1.711, white)
for x0, x1 in ((left, -1.41), (2.046, 2.445), (3.923, right)):
    box((x0 + x1) / 2, 1.482, -0.02, x1 - x0, 2.376, 0.134, white)
for s in (-1, 1):
    x = mid + s * (span / 2 - 0.133)
    turned(x, -0.151, 0.06, [(0, 0.157), (2.779, 0.157)], blue, 18)
    turned(x, 0.017, 0.06, [(0, 0.164), (0.126, 0.164)], trim, 18)
    turned(x, -0.086, -3.727, [(0, 0.109), (2.743, 0.109)], blue, 14)
box(mid, 2.512, -1.85, span + 0.08, 0.211, 4.238, white)
box(mid, 2.717, -1.827, span + 0.197, 0.461, 4.346, blue)
box(mid, 2.974, -1.817, span + 0.261, 0.084, 4.399, "b8c2c9")
box(mid, 3.026, -1.817, span + 0.101, 0.043, 4.184, "818990")
for x in (left - 0.072, right + 0.122):
    box(x, 2.598, -1.818, 0.016, 0.024, 4.316, ice)
box(mid, 2.495, 0.354, span + 0.217, 0.026, 0.057, "ecf1f3")
box(1.233, 2.456, 0.117, 5.622, 0.175, 0.273, "d4d4cc")
box(1.233, 2.352, 0.074, 5.606, 0.042, 0.179, "807a6e")
save("Tervuursepoort_Panels")


def frame(a, b):
    for x in (a, b):
        box(x, 1.38, 0.059, 0.073, 1.961, 0.103, blue)
    for y in (0.412, 1.046, 1.704, 2.342):
        box((a + b) / 2, y, 0.059, b - a, 0.071, 0.108, blue)


for a, b in ((-1.397, -0.578), (-0.573, 0.04), (0.056, 1.12), (1.142, 2.028), (2.478, 3.896)):
    frame(a, b)
for x, s in ((0.035, -1), (1.135, 1)):
    rod((x + s * 0.037, 1.244, 0.151), (x + s * 0.037, 1.463, 0.151), 0.018, "d9dedd")
    for h in (1.244, 1.463):
        rod((x, h, 0.092), (x + s * 0.037, h, 0.151), 0.018, steel)
for x in (-1.463, 2.111, 2.389, 3.983):
    box(x, 1.384, 0.104, 0.052, 2.062, 0.062, "deddd7")
box(door, 0.406, 0.147, 1.135, 0.038, 0.226, steel)
return_start = len(vertices)
frame(0.247, 2.075)
move(return_start, right, 0, 0, pi / 2)
save("Tervuursepoort_Trim")

# Two low steel treads with rounded outer corners.
for i in range(2):
    y0, y1 = -0.123 + 0.285 * i, 0.177 + 0.182 * i
    radius = 1.112 - 0.091 * i
    outline = (
        [(door - radius, 0.024)]
        + [
            (door - radius * cos(pi * j / 24), 0.108 + (0.332 - i * 0.120) * sin(pi * j / 24))
            for j in range(25)
        ]
        + [(door + radius, 0.024)]
    )
    n = len(outline)
    points = [(x, y, z) for y in (y0, y1) for x, z in outline]
    add(
        points,
        [(j, (j + 1) % n, (j + 1) % n + n, j + n) for j in range(n)] + [tuple(range(n, 2 * n))],
        steel if i else "898989",
    )
    for j in range(-10, 11):
        box(door + j * 0.093, y1 + 0.004, 0.25 - i * 0.09, 0.053, 0.007, 0.024, "cdd2d0", 0.062)
save("Tervuursepoort_Step")

# Narrow blue script with long linking strokes, drawn as a strip so the
# sign holds up close without an external font or a pasted logo.
glyphs = {
    "T": (
        0.75,
        [
            [(0, 0.73), (0.16, 0.85), (0.91, 0.83)],
            [(0.496, 0.834), (0.282, 0.091), (0.397, 0.035), (0.725, 0.154)],
        ],
    ),
    "e": (
        0.447,
        [
            [
                (-0.04, 0.12),
                (0.285, 0.221),
                (0.336, 0.389),
                (0.258, 0.453),
                (0.087, 0.376),
                (0.018, 0.2),
                (0.061, 0.067),
                (0.233, 0.04),
                (0.492, 0.165),
            ]
        ],
    ),
    "r": (
        0.443,
        [
            [
                (-0.032, 0.141),
                (0.11, 0.452),
                (0.069, 0.424),
                (0.125, 0.324),
                (0.311, 0.398),
                (0.282, 0.101),
                (0.35, 0.069),
                (0.501, 0.15),
            ]
        ],
    ),
    "v": (
        0.51,
        [
            [
                (0, 0.139),
                (0.128, 0.412),
                (0.112, 0.118),
                (0.221, 0.034),
                (0.415, 0.169),
                (0.459, 0.421),
                (0.378, 0.393),
                (0.401, 0.239),
                (0.56, 0.143),
            ]
        ],
    ),
    "u": (
        0.542,
        [
            [
                (-0.069, 0.113),
                (0.126, 0.422),
                (0.034, 0.143),
                (0.101, 0.044),
                (0.26, 0.101),
                (0.459, 0.443),
                (0.376, 0.127),
                (0.451, 0.061),
                (0.597, 0.161),
            ]
        ],
    ),
    "s": (
        0.422,
        [
            [
                (-0.043, 0.121),
                (0.248, 0.477),
                (0.187, 0.424),
                (0.302, 0.187),
                (0.247, 0.06),
                (0.07, 0.08),
                (0.127, 0.047),
                (0.494, 0.152),
            ]
        ],
    ),
    "P": (
        0.765,
        [
            [(0.024, 0.033), (0.288, 0.795)],
            [
                (-0.021, 0.651),
                (0.266, 0.818),
                (0.603, 0.828),
                (0.758, 0.699),
                (0.691, 0.484),
                (0.487, 0.363),
                (0.196, 0.4),
            ],
        ],
    ),
    "o": (
        0.474,
        [
            [
                (-0.019, 0.126),
                (0.174, 0.43),
                (0.384, 0.381),
                (0.395, 0.181),
                (0.219, 0.025),
                (0.041, 0.094),
                (0.054, 0.295),
                (0.198, 0.444),
                (0.272, 0.225),
                (0.507, 0.145),
            ]
        ],
    ),
    "t": (
        0.419,
        [
            [(-0.089, 0.09), (0.341, 0.694), (0.163, 0.138), (0.231, 0.029), (0.497, 0.176)],
            [(-0.005, 0.412), (0.517, 0.47)],
        ],
    ),
    " ": (0.238, []),
}


def stroke(path, x, thickness, z, col):
    for _ in range(2):
        path = (
            [path[0]]
            + [
                (p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r)
                for p, q in pairwise(path)
                for r in (0.25, 0.75)
            ]
            + [path[-1]]
        )
    ribbon = []
    for i, p in enumerate(path):
        a, b = path[max(i - 1, 0)], path[min(i + 1, len(path) - 1)]
        dx, dy = 0.355 * (b[0] - a[0]), 0.38 * (b[1] - a[1])
        norm = max(0.00001, (dx * dx + dy * dy) ** 0.5)
        nx, ny = -dy * thickness / norm, dx * thickness / norm
        for edge in (-1, 1):
            ribbon.append((x + 0.355 * p[0] + nx * edge, 2.586 + 0.38 * p[1] + ny * edge, z))
    add(ribbon, [(i, i + 2, i + 3, i + 1) for i in range(0, len(ribbon) - 2, 2)], col)


for hand in (-1, 1):
    box(mid + hand * 2.849, 2.635, 0.364, 2.968, 0.023, 0.023, "92accd")
text = "Tervuurse Poort"
x = -0.1775 * sum(glyphs[letter][0] for letter in text)
for letter in text:
    w, paths = glyphs[letter]
    for path in paths:
        stroke(path, x, 0.022, 0.367, "3346c2")
        stroke(path, x, 0.012, 0.375, ice)
    x += 0.355 * w
save("Tervuursepoort_Sign")

# A short display counter and the seating glimpsed through the end.
box(-1.551, 0.766, -1.712, 4.818, 0.763, 0.653, "a58158")
box(-1.551, 1.147, -1.712, 4.932, 0.067, 0.731, steel)
for j in range(16):
    box(-3.835 + j * 0.303, 0.744, -1.366, 0.272, 0.641, 0.037, "d9b36b")
box(-1.332, 1.596, -3.482, 5.587, 1.824, 0.14, "b6b5ac")
for j in range(3):
    x = -2.565 + 1.182 * j
    box(x, 1.888, -3.348, 1.119, 0.789, 0.062, shade)
    sign(("FRIET", "SNACKS", "DRANK")[j], x, 2.135, -3.307, 0.615, 0.101, "f2d794")
    for k in range(4):
        box(x - 0.113, 1.967 - k * 0.116, -3.305, 0.576, 0.018, 0.012, white)
        box(x + 0.389, 1.967 - k * 0.116, -3.305, 0.11, 0.018, 0.012, white)
for k in range(3):
    turned(
        0.396 + 0.102 * k,
        1.18,
        -1.583,
        [(0, 0.043), (0.122, 0.047), (0.173, 0.025), (0.209, 0.015)],
        ("eddbbc", "a52819", "efac2e")[k],
        8,
    )
for j in range(5):
    x = -1.08 + 0.222 * j
    loft([(x, 1.181, -1.551, 0.045, 0.045), (x, 1.34, -1.551, 0.086, 0.084)], "eee8d7", 7)
for z in (-0.626, -1.641):
    turned(
        3.43,
        0.373,
        z,
        [(0, 0.176), (0.039, 0.201), (0.078, 0.039), (0.494, 0.038), (0.551, 0.158), (0.598, 0.162)],
        steel,
        10,
    )
    turned(3.43, 0.948, z, [(0, 0.165), (0.054, 0.166)], "82725d", 10)
box(3.919, 1.26, -1.15, 0.577, 0.069, 2.071, "bc985c")
box(0.027, 2.367, -1.92, 1.85, 0.044, 0.226, "fff1c8")
# Folded paper cones and a small till behind the glass.
box(-1.382, 1.225, -1.647, 0.325, 0.086, 0.286, shade)
box(-1.382, 1.367, -1.68, 0.301, 0.218, 0.048, shade)
box(-1.382, 1.368, -1.648, 0.256, 0.156, 0.025, "a5bba4")
for j in range(4):
    x = -0.862 + 0.222 * j
    for i in range(6):
        rod(
            (x - 0.049 + 0.019 * i, 1.288, -1.538),
            (x - 0.072 + 0.027 * i, 1.379 + 0.028 * cos(i + j), -1.566),
            0.011,
            "e1a941",
            4,
        )
box(2.059, 0.519, -3.597, 1.326, 0.238, 0.078, "b6b5ac")
for j in range(9):
    box(1.590 + j * 0.118, 0.504, -3.531, 0.081, 0.069, 0.083, "929182")
save("Tervuursepoort_Counter")
for a, b in ((-1.395, 2.038), (2.483, 3.897)):
    box((a + b) / 2, 1.37, 0.027, b - a, 1.932, 0.011, "84adc6")
box(right + 0.023, 1.37, -1.16, 0.009, 1.931, 1.825, "84adc6")
save("Tervuursepoort_Screen")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Tervuursepoort.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
