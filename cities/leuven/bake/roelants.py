"""The concrete tribune and De Elfkamper facing the Gaston Roelants oval.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/roelants.py
"""

import sys
from math import cos, sin, pi
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, loft, rod, save, sign, vertices, move

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
stone, edge, riser = "b7b3a5", "dcd9ca", "938e84"
ceiling, wall, dark = "999080", "bcb6a6", "473f3d"
red, maroon, glass, steel = "da392c", "84261f", "33494f", "646765"
cream, aluminium = "eee4d0", "cacbc6"

# A rounded, dished plastic seat shared by the seating banks.
loft(
    [
        (0, 0.017, 0, 0.175, 0.146),
        (0, 0.061, 0, 0.224, 0.196),
        (0, 0.105, 0, 0.222, 0.193),
        (0, 0.071, 0.016, 0.184, 0.146),
    ],
    red,
    10,
)
box(0, 0.011, 0, 0.275, 0.04, 0.235, maroon)
save("Kuipstoel")


# Origin at the track-facing edge, positive x towards the club.
# Each folded roof bay has a flat underside over the seats and a rising outer lip.
def width(z):
    return 42.24 + z * 1.013


def section(z):
    # The cast concrete curls down to meet the rear wall.
    t = (z + 13.6) / 13.6
    return 6.43 + 4.24 * t**0.39


back = -13.6
bays = 16
levels = [
    back,
    -13.54,
    -13.34,
    -12.94,
    -12.28,
    -11.2,
    -9.6,
    -8.6,
    -8.2,
    -8,
    -7.6,
    -7,
    -6.2,
    -5,
    -3,
    -1.7,
    -0.73,
    -0.31,
    0.0,
]
# The underside of each solid cheek curves down to the last row.
lower = [-0.12] * 7 + [2.4, 4.2, 5.18, 5.87, 6.35, 6.81, 7.24, 7.95, 8.53, 9.18, 9.83, 10.67]
for side in [-1, 1]:

    def profile(j):
        z = levels[j]
        return [
            (side * (width(z) - dx), h, z)
            for dx, h in [(0, lower[j]), (0.29, lower[j]), (0.29, section(z) + 0.012), (0, 10.99)]
        ]

    for j in range(len(levels) - 1):
        add(profile(j) + profile(j + 1), [(0, 1, 5, 4), (1, 2, 6, 5), (0, 4, 7, 3)], stone)

for bay in range(bays):

    def xy(z, k):
        return width(z) * (-1 + 2 * (bay + k) / bays)

    for z, z1 in zip(levels, levels[1:]):
        p, q = section(z), section(z1)
        add(
            [(xy(z, 0), p, z), (xy(z, 1), p, z), (xy(z1, 1), q, z1), (xy(z1, 0), q, z1)],
            [(0, 1, 2, 3)],
            ceiling if bay % 2 else "9c9587",
        )
    # Creases run from the rear supports to the wide front edge.
    for left, right in ((0, 0.5), (0.5, 1)):
        add(
            [
                (xy(z, t), 10.99 + (1 - abs(2 * t - 1)) * (-z / 13.6) * 0.71, z)
                for z, t in [(0, left), (0, right), (back, right), (back, left)]
            ],
            [(0, 1, 2, 3)],
            edge if left else "c6c5bd",
        )
    add(
        [(xy(back, 0), 10.99, back), (xy(back, 0.5), 11.7, back), (xy(back, 1), 10.99, back)],
        [(0, 1, 2)],
        wall,
    )
    box(xy(0, 0.5), 10.845, 0, 84.48 / bays, 0.35, 0.08, edge)
    if bay % 2 == 0:
        box(xy(0, 0.5), 10.48, -0.35, 0.38, 0.18, 0.35, "ebdfbf")
box(0, 5.386, -13.64, 57.03, 11.22, 0.31, wall)
for i in range(-8, 9):
    box(i * 3.49, 5.28, -13.84, 0.22, 10.94, 0.37, stone)
for x in [-22.7, -8.7, 8.7, 22.7]:
    box(x, 1.05, -13.828, 2.1, 2.44, 0.095, dark)
    for dx in [-0.48, 0.48]:
        box(x + dx, 1.06, -13.89, 0.9, 2.27, 0.065, "5c6363")
    box(x, 2.34, -14.02, 2.4, 0.15, 0.46, edge)


# Concrete terracing with two low entrances and a second pair part way up.
def balustrade(x, y, z, w, clr=red):
    box(x, y + 0.885, z, w, 0.049, 0.048, clr)
    box(x, y + 0.397, z, w, 0.034, 0.032, clr)
    n = max(1, round(w / 1.5))
    for k in range(n + 1):
        box(x - w / 2 + k * w / n, y + 0.437, z, 0.048, 0.899, 0.045, clr)


def stair(x0, x1, y, z):
    mid = (x0 + x1) / 2
    box(mid, y / 2 - 0.16, z, x1 - x0, y + 0.32, 0.83, stone)
    box(mid, y - 0.141, z + 0.419, x1 - x0, 0.26, 0.045, riser)
    box(mid, y - 0.023, z + 0.436, x1 - x0, 0.065, 0.09, edge)


for i in range(14):
    y, z = 0.68 + i * 0.415, -0.82 - i * 0.82
    w = 40.69 - i * 0.84
    gaps = [-8.5, 9.45] if i < 5 else [-16, 16] if 5 <= i < 10 else []
    left = -w
    for mid in gaps:
        stair(left, mid - 1.6, y, z)
        left = mid + 1.6
    stair(left, w, y, z)
    for aisle in [-16, 0, 16] if i < 5 or i >= 10 else [-18.54, 0, 18.54]:
        box(aisle, y - 0.322, z + 0.606, 1.19, 0.212, 0.426, stone)
        box(aisle, y - 0.199, z + 0.606, 1.204, 0.043, 0.423, edge)
for mid in [-8.5, 9.45, -16, 16]:
    high = abs(mid) > 10
    z = -7.45 if high else -1.52
    y = 2.34 if high else 0.15
    box(mid, y + 1.19, z, 3.21, 2.72, 0.4, wall)
    box(mid, y + 1.12, z + 0.23, 2.92, 2.32, 0.08, "273437")
    for side in (-1, 1):
        box(
            mid + side * 1.49,
            y + 1.16,
            z + (1.42 if high else 0.56),
            0.18,
            2.65,
            3.03 if high else 1.24,
            stone,
        )
    box(mid, y + 2.55, z + 0.44, 3.39, 0.24, 1.08, edge)
    balustrade(mid, y + 2.63, z + 0.9, 3.28)
    box(mid, y - 0.117, z + 0.35, 3.22, 0.243, 0.74, riser)
    if mid > 0 and not high:
        for i in range(5):
            box(mid + (i - 2) * 0.69, y + 1.15, z + 0.315, 0.052, 2.26, 0.08, aluminium)
        box(mid, 1.78, z + 0.35, 2.93, 0.074, 0.09, aluminium)
for x, w in [(-12.2, 3.9), (-0.04, 13.43), (13.1, 3.8)]:
    balustrade(x, 2.75, -4.43, w)
# Judges' glazed booth and the suspended round clock at the southern end.
for i in range(3):
    for j in range(3):
        box(-33.7 + i * 1.41, 2.83 + j * 1.446, -5.17, 1.391, 1.429, 0.15, glass)
for x in [-34.4, -32.994, -31.58, -30.17]:
    box(x, 4.41, -5.067, 0.106, 4.67, 0.17, aluminium)
for j in range(4):
    box(-32.29, 2.115 + j * 1.448, -5.049, 4.34, 0.101, 0.21, edge)
box(-32.29, 6.536, -6.9, 4.59, 0.208, 4.31, stone)
for x in [-34.45, -30.13]:
    box(x, 4.33, -7.12, 0.128, 4.37, 4.02, wall)
    for j in range(3):
        box(x - 0.071, 4.68, -5.97 - j * 1.19, 0.019, 3.2, 1.058, glass)
x, y, z = -35.31, 8.55, -4.4
rod((x, y, z - 0.3), (x, y, z), 0.94, dark, 40)
rod((x, y, z), (x, y, z + 0.055), 0.846, cream, 40)
for j in range(12):
    a = j * pi / 6
    box(x - 0.712 * sin(a), y + 0.712 * cos(a), z + 0.069, 0.057, 0.154, 0.034, dark, a)
for a, r in [(1.07, 0.57), (-0.5, 0.394)]:
    rod((x, y, z + 0.1), (x + sin(a) * r, y + cos(a) * r, z + 0.1), 0.039, maroon, 6)
rod((x, y, z - 0.18), (x, y, z - 3.1), 0.08, steel, 6)
# Low spectator barrier. Leave gaps opposite the two gated entrances.
for a, b in [(-39.8, -10.16), (-6.84, 7.79), (11.11, 39.8)]:
    balustrade((a + b) / 2, 0.035, 0.68, b - a, steel)
save("Tribune")


# Track side of the low clubhouse. Turn the second frontage to the street.
def glazing(x, y, z, w, h):
    box(x, y, z, w + 0.14, h + 0.14, 0.12, maroon)
    box(x, y, z + 0.072, w, h, 0.064, glass)
    box(x, y - 0.05, z + 0.126, 0.047, h - 0.1, 0.073, steel)
    box(x, y + h * 0.32, z + 0.12, w, 0.053, 0.058, steel)
    for dx in [-0.5, 0.5]:
        box(x + dx * w * 0.495, y + h * 0.408, z + 0.114, w * 0.468, h * 0.14, 0.021, "597279")
    if h > 2:
        for dx in [-0.12, 0.12]:
            rod((x + dx, y - 0.39, z + 0.212), (x + dx, y + 0.06, z + 0.212), 0.019, aluminium)
    box(x, y - h / 2 - 0.09, z + 0.12, w + 0.27, 0.11, 0.31, edge)


for side in [0, 1]:
    start = len(vertices)
    box(0, 1.75, 0, 24.265, 4.1, 0.38, cream)
    box(0, 0.157, 0.211, 24.25, 0.567, 0.08, "847968")
    box(0, 3.68, 0.17, 24.48, 0.217, 0.43, steel)
    box(0, 3.385, 0.27, 24.44, 0.18, 0.243, edge)
    for n in range(9):
        x = (n - 4) * 2.65
        if n == 4:
            glazing(x, 1.25, 0.23, 2.135, 2.51)
            box(x, 2.755, 0.648, 3.27, 0.14, 1.14, stone)
            box(x, 3.036, 0.227, 3.36, 0.433, 0.15, maroon)
            sign("DE ELFKAMPER", x, 3.043, 0.317, 2.937, 0.256)
        else:
            glazing(x, 1.817, 0.202, 2.071, 1.255)
    if side:
        box(7.7, 3.067, 0.246, 7.966, 0.52, 0.148, maroon)
        sign("DARING CLUB LEUVEN ATLETIEK", 7.7, 3.065, 0.33, 7.53, 0.333)
        move(start, 0, 0, -10.29, pi)
for side in [-1, 1]:
    box(side * 12.081, 1.73, -5.136, 0.225, 4.04, 10.319, cream)
    box(side * 12.117, 3.68, -5.136, 0.247, 0.251, 10.62, steel)
box(0, 3.688, -5.14, 24.174, 0.217, 10.34, steel)
save("Elfkamper")

bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Roelants.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
