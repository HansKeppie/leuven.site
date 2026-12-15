"""Kessel-Lo skatepark, clay courts and padel enclosures.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/sportpleinpark.py
"""

import sys
from math import cos, sin, pi
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, loft, rod, save, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
steel, zinc, green, dark = "606d71", "a7b3b5", "216547", "273837"
concrete, white, edge, turquoise = "d0cfc6", "eeeae0", "92968e", "468b91"


def vertical(x, a, b, z, w, col):
    add([(x - w, a, z), (x + w, a, z), (x + w, b, z), (x - w, b, z)], [(0, 1, 2, 3)], col)


def horizontal(x1, x2, y, z, w, col):
    add([(x1, y - w, z), (x2, y - w, z), (x2, y + w, z), (x1, y + w, z)], [(0, 1, 2, 3)], col)


# Two metre sections. The posts and plinth straddle the grade between
# adjacent panels. See the matching panel lines in shared/sportpleinpark.ts.
for name in ("Gaas", "Winddoek", "Padelwand"):
    glass = name == "Padelwand"
    high = 4 if glass else 3.08
    low = 2.98 if glass else 0.065
    box(-0.982, high / 2 - 0.063, 0, 0.064, high + 0.169, 0.078, dark)
    box(0, high, 0, 2.008, 0.048, 0.053, dark)
    box(0, -0.013, 0, 2.01, 0.22, 0.123, steel if glass else edge)
    for k in range(1, 20):
        vertical(-1 + k * 0.1, low, high, 0, 0.006, dark)
    for k in range(1 if glass else 0, round((high - low) / 0.1)):
        horizontal(-1, 1, low + k * 0.1, 0.002, 0.005, dark)
    if glass:
        box(0, 3, 0, 2, 0.042, 0.049, dark)
        for y in (0.22, 1.44, 2.77):
            box(-0.917, y, 0, 0.08, 0.066, 0.094, zinc)
    if name == "Winddoek":
        box(0, 1.133, 0, 1.979, 1.847, 0.022, green)
        for y in (0.215, 2.04):
            box(0, y, 0, 2, 0.029, 0.041, "377757")
    save(name)
box(0, 1.529, 0, 1.954, 2.89, 0.016, "83afba")
save("Glas")

for name, length, h in (("Tennisnet", 12.5, 1.069), ("Padelnet", 9.8, 0.922)):
    half = length / 2
    for side in (-1, 1):
        rod((side * half, -0.26, 0), (side * half, h + 0.033, 0), 0.043, dark)
        box(side * half, h - 0.146, 0, 0.116, 0.135, 0.108, steel)
    for i in range(125):
        x1 = -half + i * length / 125
        x2 = -half + (i + 1) * length / 125
        a = h - 0.131 * (1 - (x1 / half) ** 2)
        b = h - 0.131 * (1 - (x2 / half) ** 2)
        add([(x1, a, 0), (x2, b, 0), (x2, b - 0.045, 0), (x1, a - 0.045, 0)], [(0, 1, 2, 3)], white)
        vertical(x1, 0.014, a - 0.04, 0, 0.0055, dark)
    for j in range(11):
        horizontal(-half, half, 0.053 + j * 0.068, 0.002, 0.006, dark)
    box(0, 0.387, 0, 0.041, 0.978, 0.021, white)
    save(name)

rod((0, -0.2, 0), (0, 7.88, 0), 0.066, green)
rod((0, 7.5, 0), (0.5, 7.98, 0), 0.049, green)
for z in (-0.275, 0.275):
    box(0.558, 7.953, z, 0.507, 0.169, 0.48, dark, 0.31)
    box(0.582, 7.863, z, 0.448, 0.025, 0.411, white, 0.31)
save("Lichtmast")


# Three separate transitions. The quarter turns nearly vertical at the lip.
def bank(quarter):
    half, depth = (1.12, 1.48) if quarter else (1.565, 2.18)
    h = 2.21 if quarter else 1.06
    shelf = 0.128 if quarter else 1.056
    start = -half + shelf
    shape = [(-half, h)]
    for j in range(21):
        a = j * pi / 40
        shape.append(
            (
                start + (half - start) * (1 - cos(a) if quarter else j / 20),
                h * (1 - sin(a) if quarter else (1 - j / 20) ** 1.48),
            )
        )
    for i, ((x, y), (a, b)) in enumerate(zip(shape, shape[1:])):
        add(
            [(x, y, -depth), (x, y, depth), (a, b, depth), (a, b, -depth)],
            [(0, 1, 2, 3)],
            concrete if i else zinc,
        )
        for side in (-depth, depth):
            add(
                [(x, y, side), (a, b, side), (a, -0.096, side), (x, -0.096, side)],
                [(0, 1, 2, 3)],
                "b8bdb9",
            )
    box(-half + 0.026, h / 2 - 0.05, 0, 0.052, h + 0.1, depth * 2, edge)
    rod((start, h, -depth), (start, h, depth), 0.039, steel)
    for k in range(-2, 3):
        box(-half - 0.02, h * 0.5, k * depth * 0.451, 0.032, h, 0.027, steel)
    if quarter:
        for i in range(5):
            box(
                start + 0.018,
                h - 0.16 - 0.144 * i,
                -0.98 + 0.26 * i,
                0.02,
                0.07,
                0.224,
                turquoise if i % 2 else red,
            )
    else:
        for x in (-half + 0.053, start - 0.055):
            for side in (-1, 1):
                rod(
                    (x, h, side * (depth - 0.05)),
                    (x, h + 1.062, side * (depth - 0.05)),
                    0.032,
                    steel,
                )
        for side in (-1, 1):
            z = side * (depth - 0.05)
            rod((-half + 0.053, h + 1.062, z), (start - 0.055, h + 1.062, z), 0.033, steel)
        for i in range(28):
            z = (2 * i / 27 - 1) * (depth - 0.05)
            rod((-half + 0.053, h, z), (-half + 0.053, h + 1.06, z), 0.014, steel, 5)
        rod(
            (-half + 0.053, h + 1.06, 0.05 - depth),
            (-half + 0.053, h + 1.06, depth - 0.05),
            0.033,
            steel,
        )
    # The asphalt falls to the north beside the bike path.
    for i, (x, y, z) in enumerate(vertices):
        vertices[i] = (x, y, z + (0.007 * x - 0.024 * y) * (1 if quarter else -1))
    save("Quarterpipe" if quarter else "Bank")


red = "ae463e"
bank(True)
bank(False)


# The north-east corner crosses the diagonal x-z = 2718.75 of tile 2_0.
# Split the slopes and the edge tubes there before fitting the two grades.
def diagonal(point):
    x, _, z = point
    return (cos(0.127) + sin(0.127)) * x + (sin(0.127) - cos(0.127)) * z - 2.430637


def graded(point):
    x, h, z = point
    # In park axes the first face rises 4.389 and 28.788 mm/m.
    return (x, h + 0.004389 * x + 0.028788 * z + 0.008 * max(0, diagonal(point)), z)


def split(a, b):
    u, v = diagonal(a), diagonal(b)
    if u * v < 0:
        return tuple(p + (q - p) * u / (u - v) for p, q in zip(a, b))


def corners(w, d, h):
    return [(x, h, z) for x, z in [(-w, -d), (-w, d), (w, d), (w, -d)]]


outer = corners(2.92, 2.02, 0.002)
top = corners(1.04, 0.59, 0.422)
for i in range(4):
    j = (i + 1) % 4
    face = [outer[i], outer[j], top[j], top[i]]
    halves = [[], []]
    for a, b in zip(face, face[1:] + face[:1]):
        halves[diagonal(a) > 0].append(graded(a))
        if mid := split(a, b):
            for half in halves:
                half.append(graded(mid))
    for half in halves:
        if half:
            add(half, [tuple(range(len(half)))], concrete)
    rod(graded(top[i]), graded(top[j]), 0.01, zinc)
    a, b = outer[i], outer[j]
    if mid := split(a, b):
        rod(graded(a), graded(mid), 0.008, edge)
        a = mid
    rod(graded(a), graded(b), 0.008, edge)
add(list(map(graded, top)), [(0, 1, 2, 3)], "c2c6c4")
save("Funbox")

for j in range(5):
    x = (j - 2) * 1.32
    box(x, 0.218, 0, 0.058, 0.573, 0.054, steel)
    box(x, 0.021, 0, 0.243, 0.047, 0.177, zinc)
box(0, 0.484, 0, 5.364, 0.086, 0.084, zinc)
box(0, 0.44, 0, 5.33, 0.012, 0.09, steel)
save("Grindrail")
box(0, 0.13, 0, 3.43, 0.471, 0.604, concrete)
box(0, 0.364, 0, 3.49, 0.051, 0.656, zinc)
for x in (-1.61, 1.61):
    box(x, 0.391, 0, 0.02, 0.009, 0.61, steel)
save("Ledge")

# Clipped hedge under the taller trees. Overlapping crowns hide panel joints.
for i in range(8):
    x = -0.872 + 0.249 * i
    h = 0.681 + 0.058 * sin(i * 7.9)
    loft(
        [(x, -0.124, 0, 0.189, 0.236), (x, h - 0.193, 0, 0.217, 0.364), (x, h, 0, 0.129, 0.251)],
        ["456129", "526b30", "67813b"][i % 3],
        7,
    )
    for j in range(10):
        a = j * 2.39 + i
        y = h - 0.05 - 0.017 * j
        u = x + 0.142 * cos(a)
        v = 0.29 * sin(a)
        loft(
            [
                (u, y - 0.095, v, 0.055, 0.092),
                (u, y, v, 0.095, 0.115),
                (u, y + 0.104, v, 0.049, 0.051),
            ],
            ["63792e", "4c712c", "738941", "526e28"][j % 4],
            5,
        )
save("Haag")

# A pair of fabric vaults, with a valley over the shared centre wall.
# The skirts extend below the eaves on all three base map meshes.
box(0, 3.073, 0, 36.57, 6.51, 33.92, "376457")
for mid in (-8.48, 8.48):

    def arch(j):
        a = j * pi / 24
        return mid - 8.48 * cos(a), 6.31 + 3.46 * sin(a)

    for j in range(24):
        z, a = arch(j)
        k, b = arch(j + 1)
        add(
            [(-18.29, a, z), (-18.29, b, k), (18.29, b, k), (18.29, a, z)], [(0, 1, 2, 3)], "ececdf"
        )
        for side in (-18.29, 18.29):
            add(
                [(side, a, z), (side, b, k), (side, 6.27, k), (side, 6.27, z)],
                [(0, 1, 2, 3)],
                "e2e2d6",
            )
        for x in (-18.19, -12, -6, 0, 6, 12, 18.19):
            w = 0.123 if abs(x) > 18 else 0.047
            add(
                [
                    (x - w, a + 0.023, z),
                    (x - w, b + 0.023, k),
                    (x + w, b + 0.023, k),
                    (x + w, a + 0.023, z),
                ],
                [(0, 1, 2, 3)],
                green,
            )
    for side in (-18.295, 18.295):
        for j in range(1, 8):
            z, a = arch(j * 3)
            box(side, 4.22, z, 0.047, 3.94, 0.035, "568775")
for z in (-16.985, 16.985):
    box(0, 4.512, z, 36.569, 3.451, 0.07, "e4e6d9")
    for x in range(-18, 19, 3):
        box(x, 4.268, z, 0.118, 4.192, 0.183, green)
    box(0, 2.707, z, 36.576, 0.185, 0.173, green)
save("Tennishal")

bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Sportpleinpark.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
