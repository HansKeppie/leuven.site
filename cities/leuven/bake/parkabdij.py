"""Abdij van Park seen from the pond walk. Bake with headless Blender."""

import sys
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, save, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
out = Path(__file__).resolve().parents[1]
sand, trim, ash, slate, glass = "cead79", "eddbb6", "9f917b", "3c414c", "344551"
gold, brick = "dea54e", "a95c3f"


def rotate(start, x, z, angle):
    for i in range(start, len(vertices)):
        a, b, y = vertices[i]
        vertices[i] = (x + a * cos(angle) - b * sin(angle), -z + a * sin(angle) + b * cos(angle), y)


def hip(x, z, w, d, y, h, end):
    points = [(x + s * w / 2, y, z + r * d / 2) for r in (-1, 1) for s in (-1, 1)]
    points.extend([(x - w / 2 + end, y + h, z), (x + w / 2 - end, y + h, z)])
    add(points, [(0, 1, 5, 4), (1, 3, 5), (3, 2, 4, 5), (2, 0, 4)], slate)
    box(x, y + h, z, w - 2 * end + 0.12, 0.22, 0.29, "585862")


def casing(x, z, y, h, w):
    box(x, y, z, w + 0.32, h + 0.32, 0.21, trim)
    box(x, y, z + 0.121, w, h, 0.064, glass)
    box(x, y, z + 0.162, 0.081, h, 0.074, ash)
    box(x, y + h * 0.19, z + 0.163, w, 0.084, 0.072, ash)
    box(x, y - h / 2 - 0.09, z + 0.13, w + 0.54, 0.163, 0.32, "c2b49a")


def face(x, z, w, y, n, colour=sand):
    # Three storeys on the slope, each framed with its own limestone string course.
    box(x, y - 10, z - 0.12, w, 20, 0.34, colour)
    for level in (0, -4.58, -9.41, -14.58):
        box(x, y + level, z + 0.045, w + 0.061, 0.253, 0.379, trim)
    for i in range(n):
        a = x + w * ((i + 0.5) / n - 0.5)
        for floor in range(3):
            casing(a, z + 0.117, y - 2.36 - 4.77 * floor, 2.52 if floor == 0 else 2.97, 1.42)
        if i % 2 == 0:
            box(a, y + 0.965, z - 1.42, 1.82, 2.39, 3.06, slate)
            casing(a, z + 0.082, y + 1.06, 1.422, 0.846)
            hip(a, z - 1.35, 2.272, 3.75, y + 2.199, 0.93, 0.936)
    for side in (-1, 1):
        for i in range(19):
            box(
                x + side * (w / 2 - 0.24),
                y - 0.395 - i * 0.79,
                z + 0.092,
                0.68 if i % 2 else 0.422,
                0.717,
                0.235,
                "d8bf98",
            )


# GBG 7004460 in the packed building tile. The four wings leave the inner court open.
for x0, x1, z0, z1, top, rise in [
    (1162.62, 1210.17, 1710, 1724.12, 47.78, 6.45),
    (1221.22, 1256.54, 1710.37, 1721.44, 45.83, 5.04),
    (1177.5, 1211.7, 1656.35, 1678.93, 56.43, 4.23),
    (1211.52, 1236.63, 1663.68, 1678.44, 56.43, 3.86),
]:
    w, d = x1 - x0, z1 - z0
    x, z = (x0 + x1) / 2, (z0 + z1) / 2
    box(x, top - 5, z, w, 10, d, sand)
    hip(x, z, w + 0.57, d + 0.65, top + 0.14, rise, 3.84)
    if z > 1700:
        face(x, z1, w, top, 13 if x < 1210 else 9, "a86b4a" if x < 1210 else sand)
    for side in (-1, 1):
        box(x, top, z + side * d / 2, w + 0.25, 0.412, 0.593, trim)
    for i in range(round(w / 15)):
        a = x0 + 5 + i * 14.1
        box(a, top + rise - 0.75, z, 1.34, 4.26, 1.62, "b29173")
        box(a, top + rise + 1.39, z, 1.62, 0.328, 1.927, ash)

for x0, x1, z0, z1 in [(1168.6, 1182.63, 1679.77, 1713.35), (1205.76, 1221.38, 1684.31, 1710.52)]:
    start = len(vertices)
    w, d = z1 - z0, x1 - x0
    box(0, 43.6, 0, w, 7.2, d, sand)
    hip(0, 0, w + 0.7, d + 0.71, 47.22, 5.21, 3.61)
    face(0, d / 2, w, 47.16, 8)
    rotate(start, (x0 + x1) / 2, (z0 + z1) / 2, (-1 if x0 < 1190 else 1) * pi / 2)

# Projecting south pavilion, arched attic and pediment with paired shoulders.
x, z = 1215.71, 1728.14
box(x, 42.04, z - 11.21, 11.31, 14.4, 22.43, sand)
face(x, z, 11.33, 48.02, 3)
for side in (-1, 1):
    a = x + side * 5.12
    box(a, 42.096, z + 0.182, 0.83, 18.123, 0.628, trim)
    box(a, 48.34, z + 0.24, 1.26, 0.624, 1.143, ash)
    turned(a, 48.63, z + 0.214, [(0, 0.49), (0.54, 0.35), (0.73, 0.46), (1.6, 0.086)], trim)
    box(x + side * 2.83, 49.591, z + 0.271, 6.886, 0.423, 0.891, trim, -side * 0.523)
    box(x + side * 2.243, 52.208, z + 0.13, 5.395, 0.398, 0.678, trim, -side * 0.533)
box(x, 50.06, z - 0.26, 9.106, 3.94, 0.983, sand)
add([(x - 4.68, 51.57, z), (x + 4.68, 51.57, z), (x, 53.79, z)], [(0, 1, 2)], sand)
box(x, 51.01, z + 0.23, 9.847, 0.377, 0.853, trim)
rod((x, 51.383, z + 0.158), (x, 51.383, z + 0.813), 1.106, trim, 18)
rod((x, 51.383, z + 0.821), (x, 51.383, z + 0.872), 0.822, "6c6961", 18)
turned(x, 53.448, z - 0.397, [(0, 0.598), (0.42, 0.386), (0.793, 0.581), (1.16, 0.233), (2.323, 0.061)], trim)
start = len(vertices)
hip(0, 0, 24.16, 11.81, 48.143, 5.683, 3.1)
rotate(start, x, z - 11.69, pi / 2)

# The narrow brick wing comes down the garden slope to the mill stream.
start = len(vertices)
box(0, 34.8, 0, 55.42, 10.96, 8.231, brick)
hip(0, 0, 55.82, 8.81, 40.31, 4.992, 4.16)
for side in (-1, 1):
    for y in (33.67, 36.686, 39.826):
        box(0, y, side * 4.11, 55.48, 0.206, 0.265, trim)
    for j in range(12):
        box(-25 + 4.51 * j, 37.94, side * 4.112, 0.914, 1.579, 0.195, glass)
for y in (33.67, 36.686, 39.826):
    box(-27.7, y, 0, 0.258, 0.224, 8.485, trim)
for j in range(-1, 2):
    box(-27.74, 37.894, j * 2.31, 0.237, 1.892, 1.14, trim)
    box(-27.88, 37.894, j * 2.31, 0.094, 1.572, 0.907, glass)
rod((-23.58, 45.3, 0), (-23.58, 47.8, 0), 0.091, ash)
rotate(start, 1185.28, 1751.297, pi / 2 - 0.048)

# Square belfry with paired openings on every face, broken pediments above
# the clocks and a pierced octagonal lantern. DHMV II samples peak at 92.75 m.
x, z = 1182.49, 1669.16
box(x, 62.6, z, 9.981, 14.93, 10.168, "d4bd96")
for y, w, h in [(59.7, 10.433, 0.424), (60.18, 10.868, 0.318), (69.792, 10.86, 0.322), (70.253, 11.41, 0.561)]:
    box(x, y, z, w, h, w, trim)
for i in range(4):
    start = len(vertices)
    for a in (-2.03, 2.03):
        box(a, 64.42, 5.119, 2.67, 5.871, 0.13, trim)
        box(a, 64.237, 5.204, 2.046, 5.649, 0.159, "2c2e34")
        rod((a, 66.944, 5.13), (a, 66.944, 5.38), 1.309, trim, 20)
        rod((a, 66.944, 5.391), (a, 66.944, 5.41), 1.027, "292831", 20)
        for l in range(8):
            box(a, 61.93 + 0.625 * l, 5.364, 1.985, 0.146, 0.397, "524b40")
    for s in (-1, 1):
        box(s * 4.423, 64.92, 5.089, 0.684, 9.42, 0.587, trim)
        box(s * 1.942, 72.05, 4.59, 5.144, 0.556, 1.93, "b5a68e", -s * 0.696)
        turned(
            s * 4.727,
            70.31,
            4.727,
            [(0, 0.591), (1.726, 0.366), (1.822, 0.62), (2.08, 0.547), (3.45, 0.089)],
            slate,
            8,
        )
    rod((0, 72.676, 4.64), (0, 72.676, 5.65), 1.998, trim, 24)
    rod((0, 72.676, 5.695), (0, 72.676, 5.763), 1.635, "333941", 24)
    for j in range(12):
        theta = 2 * pi * j / 12
        box(1.371 * cos(theta), 72.676 + 1.371 * sin(theta), 5.813, 0.285, 0.139, 0.073, gold, theta)
    for u, v in [(0.711, 0.738), (-1.183, 0.332)]:
        rod((0, 72.676, 5.862), (u, 72.676 + v, 5.862), 0.089, gold, 6)
    rotate(start, x, z, i * pi / 2)
turned(
    x,
    70.41,
    z,
    [(0, 5.63), (2.37, 4.316), (4.819, 3.077), (5.313, 2.776), (5.731, 3.218), (6.31, 3.111)],
    slate,
    12,
)
for i in range(8):
    a = pi * i / 4
    turned(x + 2.257 * cos(a), 76.661, z + 2.257 * sin(a), [(0, 0.353), (5.422, 0.36), (5.81, 0.498)], "59616a", 7)
turned(x, 76.68, z, [(0, 1.176), (1.284, 0.789), (3.73, 0.738), (5.67, 0.864)], "25282c", 10)
turned(
    x,
    82,
    z,
    [
        (0, 3.081),
        (0.52, 3.167),
        (1.89, 2.031),
        (2.772, 1.753),
        (3.452, 2.012),
        (4.17, 1.517),
        (5.91, 0.42),
        (7.752, 0.149),
    ],
    slate,
)
turned(x, 89.334, z, [(0, 0.226), (0.492, 0.51), (1.08, 0.135), (3.49, 0.078)], gold, 10)
box(x, 91.721, z, 1.974, 0.244, 0.295, gold)
save("Parkabdij")

# Wooden waterside benches sit on the south shoulder with a view over the path.
for i in range(6):
    box(0, 0.43, (i - 2.5) * 0.084, 2.284, 0.064, 0.078, "91613f" if i % 2 else "966946")
for i in range(4):
    box(0, 0.541 + i * 0.104, -0.239 - i * 0.018, 2.29, 0.094, 0.052, "825d40" if i % 2 else "a1774d")
for x in (-0.874, 0.874):
    box(x, 0.39, 0, 0.063, 0.072, 0.554, "363a32")
    for d in (-1, 1):
        rod((x, 0.416, d * 0.177), (x, -0.138, d * 0.229), 0.041, "41463f")
    rod((x, 0.356, -0.239), (x, 0.863, -0.341), 0.031, "292e2d")
    rod((x, 0.338, 0.196), (x, 0.64, 0.2), 0.022, "292e2d")
    box(x, 0.648, -0.014, 0.08, 0.061, 0.485, "5f4933")
    for j in range(4):
        rod(
            (x, 0.541 + j * 0.104, -0.239 - j * 0.018),
            (x, 0.541 + j * 0.104, -0.204 - j * 0.018),
            0.013,
            "343633",
            6,
        )
save("Parkbank")

# Reeds in broken colonies along the waterline. The stems extend below the
# surface and two heights of split leaves catch the light from either bank.
rng = Random(1872)
for i in range(56):
    x, z = rng.uniform(-1.38, 1.38), rng.uniform(-0.49, 0.49)
    h = rng.uniform(0.39, 1.18)
    dx, dz = rng.uniform(-0.236, 0.236), rng.uniform(-0.192, 0.192)
    rod((x, -0.36, z), (x + dx, h, z + dz), 0.012, "8a9248", 4)
    if i % 5 == 1:
        rod((x + dx, h, z + dz), (x + dx * 1.14, h + 0.192, z + dz * 1.14), 0.029, "674331", 6)
    for sign in (-1, 1):
        add(
            [
                (x - 0.037, -0.021, z),
                (x + 0.037, -0.021, z),
                (x + sign * 0.162 + dx, h * 0.62, z + dz),
                (x + sign * 0.412 + dx, h * 0.784, z + dz),
            ],
            [(0, 1, 2), (0, 2, 3)],
            rng.choice(["6b802e", "988f37", "536a23", "619147"]),
        )
save("Rietkraag")
for i in range(17):
    x, z = rng.uniform(-1.86, 1.86), rng.uniform(-1.21, 1.21)
    r = rng.uniform(0.099, 0.178)
    y = rng.uniform(0.013, 0.025)
    ring = [(x + r * cos(a * 0.54), y + 0.009 * sin(a), z + r * sin(a * 0.54)) for a in range(12)]
    add(
        [(x, y, z), *ring],
        [(0, j + 2, j + 1) for j in range(11)],
        rng.choice(["47712b", "597639", "567d2e", "899749"]),
    )
    if i % 6 == 1:
        for j in range(8):
            a = pi * j / 4
            add(
                [
                    (x - 0.027 * sin(a), y, z + 0.027 * cos(a)),
                    (x + 0.027 * sin(a), y, z - 0.027 * cos(a)),
                    (x + 0.076 * cos(a), y + 0.056, z + 0.076 * sin(a)),
                ],
                [(0, 1, 2)],
                "fff4e1",
            )
        turned(x, y, z, [(0, 0.029), (0.039, 0.021)], gold, 6)
save("Waterlelie")

# Tall, narrow crowns break the distant roofline without concealing the tower.
turned(0, -0.33, 0, [(0, 0.472), (2.1, 0.339), (16, 0.219), (24, 0.08)], "655542", 7)
for i in range(51):
    theta = i * 2.39
    y = 4 + i * 0.408
    r = (0.27 + sin(pi * i / 52) ** 0.7) * rng.uniform(0.81, 1.73)
    x, z = r * cos(theta), r * sin(theta)
    rod((0, y - 1.07, 0), (x, y + 1, z), 0.093, "645a46", 5)
    turned(
        x,
        y - 0.58,
        z,
        [(0, 0.27), (1.4, 1.043), (2.61, 0.771), (4.618, 0.147)],
        rng.choice(["4c712c", "5c712a", "637732", "727d32", "3c5a27"]),
        6,
    )
save("Kloosterpopulier")
bpy.ops.export_scene.gltf(
    filepath=str(out / "static/game/Parkabdij.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
