"""Sporthal De Nayer in the frame used by shared/denayer.ts.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/denayer.py
"""

import sys
from pathlib import Path
from math import sin, pi, atan2
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import box, loft, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
concrete, grey, zinc, steel, frame = "bcb7a9", "827f74", "bbc4c5", "434a4b", "2a3033"
glass = ["364950", "495b61", "3e5257", "475755", "3f525a"]
stone = ["bab8af", "b1b1aa", "c1bdb5", "bebbb3"]
blue = "186399"

# Roof sections follow the recessed main door and the return on the
# long front. Two broad solar fields and one narrower bank face the river.
for xa, xb, za, zb in [
    (-0.87, 74.55, -52.55, 0.18),
    (13.28, 73.88, 0.18, 12.02),
    (13.28, 25.64, 12.02, 14.68),
]:
    w, d = xb - xa, zb - za
    box((xa + xb) / 2, 9.92, (za + zb) / 2, w, 0.54, d, "aaa99e")
    box((xa + xb) / 2, 10.225, (za + zb) / 2, w + 0.08, 0.09, d + 0.08, "6c736e")
for x, z, n, rows in [(19, -45.6, 20, 7), (19, -27.9, 22, 7), (1, -48, 6, 9)]:
    for j in range(rows):
        zz = z + j * 2.15
        box(x + n, 10.43, zz, 2 * n, 0.22, 1.63, zinc)
        for k in range(n):
            box(
                x + 1 + 2 * k,
                10.55,
                zz,
                1.92,
                0.05,
                1.49,
                ["2f4254", "374656", "334659"][(k * j + k) % 3],
            )
for x in [9, 16, 63, 69]:
    box(x, 10.58, -4, 4, 0.63, 5.6, grey)
    for dz in [-1, 1]:
        box(x, 11, -4 + dz, 3.8, 0.29, 1.78, concrete)


# Recessed ground floor, exposed aggregate vertical fins in front of
# a continuous upper ribbon of glass. Local positive z is outwards.
def facade(x, z, width, angle, count, entry=None):
    begin = len(vertices)
    box(0, 4.59, -0.116, width, 10.54, 0.285, "9c8270")
    box(0, 0.15, 0.037, width, 0.99, 0.09, "9a988e")
    box(0, 3.87, 0.16, width, 0.24, 0.63, concrete)
    box(0, 6.81, 0.18, width, 5.69, 0.325, "a6a69e")
    box(0, 6.75, 0.365, width, 4.13, 0.089, frame)
    step = width / count
    for i in range(count):
        u = (i + 0.5) * step - width / 2
        box(u, 6.76, 0.433, step - 0.12, 3.97, 0.059, glass[(i * 3 + i // 2) % 5])
        box(u, 5.52, 0.47, step - 0.12, 0.056, 0.075, frame)
        if i % 7 == 3:
            box(u, 8.52, 0.58, step - 0.2, 0.24, 0.24, grey)
        if i % 2 or (entry is not None and abs(x + u - entry) < 3.54):
            continue
        box(u, 2.18, 0.071, 1.26, 2.23, 0.155, frame)
        box(u, 2.3, 0.16, 1.075, 1.83, 0.065, glass[i % 5])
        box(u, 1.25, 0.148, 1.064, 0.19, 0.06, steel)
        box(u, 1.024, 0.173, 1.32, 0.065, 0.285, grey)
    for i in range(count + 1):
        u = i * step - width / 2
        box(u, 6.95, 0.58, 0.135, 6.07, 0.584, concrete)
        box(u, 6.95, 0.887, 0.148, 6.074, 0.039, "c9c7bc")
    box(0, 9.92, 0.38, width + 0.2, 0.21, 1.12, concrete)
    box(0, 10.135, 0.51, width + 0.24, 0.185, 0.96, zinc)
    move(begin, x, 0, z, angle)


facade(49.55, 11.738, 48.55, 0, 35, 43)
facade(19.45, 14.49, 12.1, 0, 9)
facade(25.54, 13.18, 2.83, pi / 2, 2)
facade(13.32, 9.16, 10.71, -pi / 2, 8)
# Follow the changing offsets of the two end walls.
facade(-0.55, -25.83, 52.13, -pi / 2 + 0.014, 37)
facade(74.09, -20.3, 64.4, pi / 2 - 0.012, 46)


def panes(x, z, w, lo, hi, count, angle=0):
    start = len(vertices)
    h = hi - lo
    mid = lo + h / 2
    box(0, mid, 0, w, h, 0.148, frame)
    for i in range(count):
        u = (i + 0.5) * w / count - w / 2
        box(u, mid, 0.096, w / count - 0.054, h - 0.08, 0.066, glass[(i + 2) % 5])
        box(u, lo + h * 0.44, 0.153, w / count, 0.054, 0.084, steel)
    for i in range(count + 1):
        box(i * w / count - w / 2, mid, 0.195, 0.076, h, 0.137, zinc)
    move(start, x, 0, z, angle)


def door(x, z, base, label):
    box(x, base + 1.39, z, 3.2, 2.78, 0.128, frame)
    for i in range(4):
        u = x + (i - 1.5) * 0.775
        box(
            u,
            base + 1.258,
            z + 0.09,
            0.717,
            2.436,
            0.096,
            ["344448", "384951", "3d4c50", "465650"][i],
        )
        box(u, base + 0.977, z + 0.144, 0.719, 0.045, 0.02, "c4cecf")
    for dx in [-0.135, 0.135]:
        box(x + dx, base + 1.15, z + 0.209, 0.037, 0.64, 0.053, zinc)
    box(x - 0.52, base + 1.57, z + 0.147, 0.31, 0.44, 0.015, "e4e6d9")
    box(x - 0.52, base + 1.695, z + 0.16, 0.281, 0.11, 0.015, blue)
    box(x, base + 2.945, z + 0.053, 1.84, 0.356, 0.16, blue)
    sign(label, x, base + 2.947, z + 0.145, 1.58, 0.202, "edf3f7")


# The glass corner and exposed cross beams extend past the main doors.
box(6.78, 4.76, 0.07, 13.9, 10.29, 0.19, "937769")
panes(6.78, 0.22, 13.78, 4.28, 9.85, 10)
panes(3.43, 0.22, 3.72, 0.59, 3.84, 3)
panes(10.98, 0.22, 4.96, 0.59, 3.84, 4)
panes(13.32, 2.08, 4.5, 0.6, 9.86, 3, -pi / 2)
door(6.9, 0.339, 0.6, "hoofdingang")
for x in [1.32, 5.25, 8.5, 12.88]:
    box(x, 2, 0.63, 0.317, 4.38, 0.49, grey)
    box(x, 3.937, 2.625, 0.246, 0.45, 5.43, "a5a294")
    box(x, 7.13, 0.5, 0.195, 6.18, 0.57, concrete)
box(7.02, 4.276, 2.561, 12.7, 0.251, 5.49, concrete)
box(7.02, 4.41, 2.56, 12.95, 0.085, 5.54, steel)
box(7.02, 4.76, 5.25, 12.74, 0.061, 0.071, frame)
for j in range(9):
    box(0.76 + j * 1.562, 4.58, 5.25, 0.042, 0.38, 0.042, frame)
for z in [1.4, 3.2]:
    box(6.9, 4.102, z, 0.755, 0.123, 0.254, "fbebc0")

# Landing slabs, four stair nosings and sloping metal walkway.
box(7.175, 0.035, 2, 8.35, 1.116, 4, grey)
for i in range(14):
    for j in range(7):
        box(
            3 + (i + 0.5) * 8.35 / 14,
            0.56,
            (j + 0.5) * 4 / 7,
            8.35 / 14 - 0.008,
            0.08,
            4 / 7 - 0.008,
            stone[(i + j * j) % 4],
        )
for step in range(3):
    y = 0.45 - 0.15 * step
    z = 4.2 + 0.4 * step
    box(6.225, y - 0.35, z, 6.45, 0.617, 0.398, grey)
    box(6.225, y - 0.035, z + 0.018, 6.45, 0.07, 0.413, stone[step])
box(2.964, 0.252, 2.64, 0.258, 1.11, 5.26, "88816f")


def rail(x, start, end, high, low, count, color):
    for i in range(count + 1):
        a = i / count
        y = high + (low - high) * a
        z = start + (end - start) * a
        rod((x, y - 0.08, z), (x, y + 0.981, z), 0.03, color)
    for h in [0.49, 0.98]:
        rod((x, high + h, start), (x, low + h, end), 0.034, color)


rail(3, 0.8, 4, 0.63, 0.63, 2, steel)
rail(3, 4, 5.2, 0.63, 0.12, 1, steel)
rail(11.35, 0.8, 4, 0.6, 0.6, 2, zinc)
start = len(vertices)
box(0, 0.229, 0, 7.23, 0.102, 1.9, "a4b0b3", -atan2(0.64, 7.2))
move(start, 10.4, 0, 7.6, -pi / 2)
for i in range(1, 72):
    box(10.4, 0.606 - 0.64 * i / 72, 4 + i * 0.1, 1.88, 0.009, 0.021, zinc)
for x in [9.45, 11.35]:
    rail(x, 4, 11.2, 0.6, -0.04, 5, zinc)
    for j in range(5):
        box(x, 0.08 - 0.054 * j, 4 + j * 1.44, 0.076, 0.95 - 0.12 * j, 0.078, grey)

# A second smaller landing and athletics entrance along the long facade.
panes(43, 11.869, 7.71, 0.38, 3.66, 8)
door(43, 12.13, 0.38, "sportingang")
for z, y, d in [(12.6, 0.38, 2), (13.8, 0.23, 0.4)]:
    box(43, y - 0.322, z, 6.5, 0.63, d, grey)
    for i in range(10):
        box(40.075 + i * 0.65, y - 0.043, z, 0.641, 0.086, d, stone[i % 4])
for x in [39.75, 46.25]:
    rail(x, 11.96, 13.59, 0.38, 0.38, 1, steel)
    rail(x, 13.59, 14, 0.38, 0.17, 1, steel)
# Raised beds frame the approach while leaving the sloped landing clear.
for x, z, depth, height in [(1.74, 2.45, 2.44, 2.1), (12.27, 7.5, 6.4, 3.65)]:
    box(x, 0.09, z, 1.3, 0.81, depth, "878578")
    box(x, 0.51, z, 1.19, 0.07, depth - 0.08, "534237")
    n = round(depth / 0.32)
    for i in range(n):
        zz = z - depth / 2 + (i + 0.5) * depth / n
        h = height + 0.43 * sin(i * 1.6) + 0.18 * sin(i * 2.3)
        for side in [-1, 1]:
            xx = x + side * 0.254
            loft(
                [
                    (xx, 0.49, zz, 0.275, 0.25),
                    (xx, h * 0.65, zz, 0.405, 0.414),
                    (xx + 0.06 * sin(i), h, zz, 0.147, 0.179),
                ],
                ["495d27", "385527", "4e6530", "577637", "647e39"][(i + side) % 5],
                7,
            )
save("Sporthal")

box(0, -0.041, 0, 9.65, 0.42, 0.844, "989384")
box(0, 0.18, 0, 9.47, 0.05, 0.748, "554332")
for i in range(41):
    x = (i - 20) * 0.231
    h = 1.255 + 0.077 * sin(i * 2.2)
    loft(
        [(x, 0.21, 0, 0.203, 0.302), (x, h - 0.21, 0, 0.252, 0.403), (x, h, 0, 0.202, 0.343)],
        ["496535", "415b31", "567236", "4e6e3a"][i % 4],
        7,
    )
save("Haag")

bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/DeNayer.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
