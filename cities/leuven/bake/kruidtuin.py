"""The Orangerie and its curved glasshouses. Local X runs along the nine arches."""

import json
import sys
from random import Random
from math import sin, cos, pi, sqrt
from pathlib import Path
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, turned, save, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
layout = json.loads((here.parents[2] / "shared/kruidtuin.json").read_text())
rng = Random(1823)
r = layout["radius"]
z0 = layout["spring"]
tau = 2 * pi
brick = "ad5a41"
stone = "dcc9a4"
buff = "bca480"
pale = "eee3c5"
dark = "2c3430"
bronze = "647062"
iron = "9fa99a"
trim = "e4e6d9"
glass = "3e5660"
base = "726d60"
gold = "bd8739"
light = "ffeca4"


def part(key, poses=None):
    save(key)
    if poses:
        bpy.data.objects[key]["poses"] = [round(i, 5) for row in poses for i in row]


def sheet(points, col):
    add(points, [(0, 1, 2, 3)], col)


def rotate_y(start, x, z, angle):
    for k in range(start, len(vertices)):
        u, v, h = vertices[k]
        vertices[k] = (x + cos(angle) * u + sin(angle) * v, -z + cos(angle) * v - sin(angle) * u, h)


def arch(x, z, width, ledge, h, kind="sealed"):
    # Each fanlight sits in its own stone arch and recessed joinery.
    a = width / 2
    if kind == "sealed":
        box(x, (h + ledge) / 2, z, width + 0.02, h - ledge, 0.19, dark)
    for side in (-1, 1):
        xp = x + side * (a + 0.108)
        box(xp, h / 2, z, 0.225, h, 0.33, stone)
        box(xp, ledge + 0.12, z, 0.37, ledge + 0.35, 0.44, buff)
        for dh, w in ((-0.17, 0.253), (-0.06, 0.394), (0.018, 0.326)):
            box(xp, h + dh, z, w, 0.071, 0.42, pale)
    for i in range(22):
        t0 = i * pi / 22
        t1 = (i + 1) * pi / 22

        def pt(v, d, F=0.13):
            return (x + cos(v) * d, h + sin(v) * d, z + F)

        add([(x, h, z + 0.086), pt(t0, a, 0.086), pt(t1, a, 0.086)], [(0, 1, 2)], glass)
        sheet([pt(t0, a), pt(t0, a + 0.204), pt(t1, a + 0.204), pt(t1, a)], stone if i % 6 else buff)
        rod(pt(t0, a + 0.218), pt(t1, a + 0.218), 0.044, pale, 6)
        rod(pt(t0, a - 0.05), pt(t1, a - 0.05), 0.057, dark, 6)
    for i in range(1, 10):
        t = i * pi / 10
        rod(pt(t, 0.056), pt(t, a - 0.08), 0.018, bronze, 5)
    for y in (h, h + 0.08):
        box(x, y, z + 0.125, width + 0.32, 0.076, 0.181, bronze)
    box(x, h + a + 0.08, z + 0.171, 0.263, 0.364, 0.13, pale)
    if kind == "door":
        box(x, 3.64, z + 0.128, width + 0.08, 0.481, 0.31, dark)
        for i in range(-2, 3):
            box(x + i * 0.583, 4.41, z + 0.1, 0.061, 1.14, 0.074, dark)
        for side in (-1, 1):
            # Two open leaves, folded back inside the jambs.
            xp = x + side * 1.142
            for zp in (-0.62, -0.07, 0.48):
                box(xp, 1.88, zp, 0.084, 3.12, 0.065, dark)
            for i in range(5):
                box(xp, 0.369 + i * 0.76, -0.07, 0.095, 0.068, 1.17, dark)
            rod((xp - side * 0.078, 1.46, -0.52), (xp - side * 0.078, 1.83, -0.52), 0.024, gold)
        return
    if kind == "sealed":
        for j in range(5):
            for i in range(4):
                box(
                    x + (i - 1.5) * (a - 0.04) * 0.5,
                    ledge + (h - ledge) * (j + 0.5) / 5,
                    z + 0.105,
                    (a - 0.04) * 0.5 - 0.036,
                    (h - ledge) / 5 - 0.047,
                    0.012,
                    glass if (j + i) % 2 else "4a5e60",
                )
    for i in range(5):
        box(
            x + (i - 2) * (a - 0.04) * 0.5,
            (h + ledge) / 2,
            z + 0.129,
            0.058 if i != 2 else 0.118,
            h - ledge,
            0.105,
            dark,
        )
    for j in range(6):
        box(x, ledge + (h - ledge) * j / 5, z + 0.136, width, 0.079, 0.102, dark)
    for s in [-1, 1]:
        rod((x + s * 0.104, 1.56, z + 0.22), (x + s * 0.104, 1.93, z + 0.22), 0.021, gold)


def side_door(x, z, interior=False):
    start = len(vertices)
    arch(0, 0.1, 3.04, 0.205, 4.78)
    for s in [-1, 1]:
        box(2.12 * s, 2.18, 0, 1.213, 4.29, 0.19, dark)
        for i in range(2):
            for j in range(5):
                box((1.91 + 0.49 * i) * s, 0.782 + j * 0.733, 0.119, 0.436, 0.671, 0.086, glass)
        box(2.88 * s, 2.31, 0.1, 0.325, 4.51, 0.515, stone)
        box(2.25 * s, 4.48, 0.13, 1.75, 0.28, 0.59, pale)
        for i in range(4):
            box(2.89 * s, i * 0.176 + 0.13, 0.116, 0.536, 0.174, 0.67, buff)
    rotate_y(start, x, z, -pi / 2 if (x > 0) != interior else pi / 2)


hall = layout["hall"]
bay = hall["door"] / 4
edge_x = hall["halfWidth"]
floor = hall["floor"]


def shell(y, h, w, d, col, plinth=False):
    # The wings stay solid. Keep the two end arches clear down to the paving.
    flank = w / 2 - edge_x
    for s in (-1, 1):
        box((edge_x + flank / 2) * s, y, -4.38, flank, h, d, col)
    box(0, y, -4.38 - d / 2 + 0.23, edge_x * 2, h, 0.46, col)
    left = -edge_x
    for i in ([-4, 4] if plinth else range(-4, 5)):
        right = i * bay - 1.194
        box((left + right) / 2, y, -4.38 + d / 2 - 0.24, right - left, h, 0.48, col)
        left = i * bay + 1.194
    box((left + edge_x) / 2, y, -4.38 + d / 2 - 0.24, edge_x - left, h, 0.48, col)


shell(3.75, 7.79, 61.09, 9.52, brick)
shell(0.172, 0.934, 61.48, 9.94, base, True)
shell(0.681, 0.15, 61.59, 10.04, stone, True)
box(0, 6.29, 0.13, edge_x * 2, 2.64, 0.48, brick)
box(0, 8.731, -4.38, 61.09, 2.348, 9.52, brick)
for y, h, w, d, col in (
    (7.7, 0.26, 61.23, 9.65, buff),
    (7.96, 0.29, 61.55, 9.93, stone),
    (8.19, 0.194, 61.78, 10.12, pale),
    (8.35, 0.105, 61.97, 10.21, base),
    (9.82, 0.122, 61.27, 9.58, stone),
    (10.02, 0.185, 61.37, 9.75, pale),
    (10.17, 0.142, 61.51, 9.82, "6e7872"),
):
    box(0, y, -4.38, w, h, d, col)
for x in range(-4, 5):
    arch(x * bay, 0.508, 2.388, 0.412, 4.97, "door" if abs(x) == 4 else "glazed")
for i in range(141):
    box(-30.45 + i * 0.435, 7.707, 0.548, 0.181, 0.326, 0.219, pale)
for s in [-1, 1]:
    arch(s * 22.72, 0.55, 2.95, 0.16, 4.63)
    for side in [-1, 1]:
        x = s * 22.72 + side * 2.35
        box(x, 2.36, 0.54, 1.45, 4.36, 0.31, dark)
        for i in range(3):
            for j in range(5):
                box(x + 0.41 * (i - 1), 0.824 + j * 0.751, 0.712, 0.357, 0.689, 0.044, glass)
        box(x + side * 0.863, 2.44, 0.565, 0.275, 4.48, 0.55, stone)
        box(x + side * 0.06, 4.48, 0.6, 1.976, 0.247, 0.624, pale)
        for i in range(21):
            w = 0.79 if i % 2 else 1.18
            box(
                (30.62 - w / 2) * s,
                0.862 + i * 0.34,
                -4.37 + side * (4.88 - w / 2),
                w,
                0.328,
                w,
                stone if i % 3 else pale,
            )
    side_door(s * 30.61, -4.39)
part("Oranjerie")

# Painted Palladian surrounds on the short walls and long runs of pale stone.
for s in (-1, 1):
    side_door(s * (edge_x - 0.035), -4.38, True)
    x = s * hall["door"]
    box(x, floor - 0.254, 0.61, 2.39, 0.5, 1.43, "c1b399")
    box(x, floor - 0.38, 1.58, 2.85, 0.462, 0.55, buff)
    box(x, floor - 0.52, 2.15, 3.09, 0.44, 0.61, "bcae93")
box(0, floor - 0.37, -4.25, edge_x * 2, 0.715, 9.12, "ae9f8c")
box(0, 7.518, -4.34, edge_x * 2, 0.106, 8.86, "ded9cb")
paving = ["d3c8b3", "d8cdba", "d5cbb7", "dbd1bf"]
for i in range(-14, 15):
    for j in range(11):
        x, z = i * 1.018, 0.134 - j * 0.849
        sheet([(x + a * 0.503, floor, z + b * 0.419) for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1))],
              paving[(i + 3 * j * j) % 4])
for y, h, d, col in ((0.67, 0.77, 0.23, base), (1.08, 0.108, 0.27, stone), (6.84, 0.23, 0.26, pale)):
    box(0, y, -8.67, edge_x * 2, h, d, col)
for i in range(-4, 4):
    x = bay * (i + 0.5)
    box(x, 7.26, -4.33, 0.24, 0.56, 8.74, "72563b")
    for z in (-0.24, -8.57):
        box(x, 6.79, z, 0.47, 0.54, 0.49, pale)
        box(x, 6.5, z, 0.53, 0.135, 0.54, buff)
for x in (-8, 0, 8):
    rod((x, 7.41, -4.38), (x, 5.2, -4.38), 0.026, dark)
    turned(x, 5, -4.38, [(-0.174, 0.33), (-0.11, 0.34), (0.18, 0.11), (0.27, 0.08)], bronze)
    oval(x, 4.823, -4.38, 0.2, 0.115, 0.2, light)
part("Binnenzaal")
# Long greenhouse on the eastern return.
box(45, 1.93, -16.29, 28, 5.08, 15.58, "416464")
for j in range(4):
    z = -8.51 - 4.07 * j
    for k in range(2):
        y = 5.72 if k else 4.55
        y2 = 4.55 if k else 5.72
        zz = z - k * 2.036
        sheet([(30.48, y, zz), (59.02, y, zz), (59.02, y2, zz - 2.04), (30.48, y2, zz - 2.04)], "849fa0")
        for i in range(27):
            x = 30.5 + i * 1.1
            rod((x, y + 0.063, zz), (x, y2 + 0.063, zz - 2.04), 0.035, trim, 5)
        rod((30.45, y, zz), (59.1, y, zz), 0.083, iron)
for i in range(26):
    x = 31.05 + i * 1.094
    box(x, 2.44, -8.32, 1.08, 4.23, 0.2, "61807b" if i % 3 else "536f6d")
    box(x + 0.54, 2.42, -8.156, 0.069, 4.49, 0.199, trim)
for i in range(5):
    box(44.78, 0.397 + 1.031 * i, -8.148, 28.61, 0.075, 0.097, trim)
box(44.78, 0.12, -8.23, 28.61, 0.68, 0.44, brick)
part("Tropische_tuin")


def arc(phi, h, rad=r):
    return sin(phi) * rad, h, z0 + cos(phi) * rad


for glazing in [True, False]:
    if glazing:
        for i in range(-3, 4):
            x = i * bay
            sheet([(x + a * 1.194, b, 0.604) for a, b in ((-1, 0.69), (1, 0.69), (1, 4.97), (-1, 4.97))], "bfd1cd")
        for s in (-1, 1):
            x = s * hall["door"]
            sheet([(x + a * 1.194, b, 0.604) for a, b in ((-1, 3.84), (1, 3.84), (1, 4.97), (-1, 4.97))], "bfd1cd")
            for side in (-1, 1):
                x = s * hall["door"] + side * 1.142
                sheet([(x, y, d) for y, d in ((0.37, -0.62), (0.37, 0.48), (3.41, 0.48), (3.41, -0.62))], "bfd1cd")
    for house in layout["houses"]:
        start = len(vertices)
        for i in range(-14, 14):
            a, b = i * pi / 28, (i + 1) * pi / 28
            doorway = -2 <= i < 2
            if glazing:
                sill = 3.17 if doorway else 0.64
                sheet(
                    [arc(a, sill), arc(b, sill), arc(b, 4.18), arc(a, 4.18)],
                    "abbfbc" if doorway else "bfd1cd",
                )
                sheet([arc(a, 4.18), arc(b, 4.18), arc(b, 7.18, 0.43), arc(a, 7.18, 0.43)], "d2ded7")
                continue
            if not doorway:
                sheet([arc(a, -0.42), arc(b, -0.42), arc(b, 0.73), arc(a, 0.73)], brick)
                rod(arc(a, 0.722), arc(b, 0.722), 0.124, buff)
                rod(arc(a, 0.227), arc(b, 0.227), 0.074, base)
            for j in range(5):
                h = 0.92 + 0.795 * j
                if h < 3.12 and doorway:
                    continue
                rod(arc(a, h), arc(b, h), 0.024, iron, 5)
            for j in range(5):
                k = j / 5
                rod(
                    arc(a, 4.19 + 3 * k, r - (r - 0.43) * k),
                    arc(b, 4.19 + 3 * k, r - (r - 0.43) * k),
                    0.081 if j == 0 else 0.024,
                    trim,
                    6,
                )
            if abs(i) >= 2:
                rod(arc(a, 0.6), arc(a, 4.21), 0.039, trim, 6)
            rod(arc(a, 4.21), arc(a, 7.21, 0.43), 0.061 if i % 4 == 0 else 0.036, trim, 6)
            if i % 4 == 0 and i:
                rod(arc(a, 0.08, r - 0.3), arc(a, 4.22, r - 0.3), 0.074, bronze)
                rod(arc(a, 3.09, r - 0.3), arc(a, 5.35, r - 2.63), 0.039, iron, 6)

        for s in [-1, 1]:
            if glazing:
                sheet([(s * r, 0.7, 0.5), (s * r, 0.7, z0), (s * r, 4.18, z0), (s * r, 4.18, 0.5)], "b3c9c3")
                sheet(
                    [(s * r, 4.18, 0.5), (s * r, 4.18, z0), (s * 0.43, 7.18, z0), (s * 0.43, 7.18, 0.5)], "d1e4dc"
                )
                continue
            box(s * r, 0.16, 1.15, 0.22, 1.17, 1.58, brick)
            box(s * r, 2.49, 1.89, 0.12, 3.77, 0.12, trim)
            for z in [0.66, 1.24, 1.86]:
                rod((s * r, 4.18, z), (s * 0.43, 7.18, z), 0.053, trim)
            for j in range(6):
                box(s * r, 0.72 + j * 0.691, 1.177, 0.095, 0.056, 1.603, iron)
            box(s * 1.492, 1.49, 8.48, 0.16, 3.31, 0.248, trim)
            box(s * 1.489, 0.298, 8.48, 0.24, 0.619, 0.3, bronze)
            box(s * 1.448, 3.045, 8.44, 0.308, 0.21, 0.38, bronze)
            # Front doors fold back to either side of the opening.
            for j in range(4):
                box(s * 1.478, 0.577 + j * 0.642, 7.7, 0.117, 0.063, 1.396, trim)
            box(s * 1.478, 1.495, 7.017, 0.12, 3, 0.127, trim)
        if not glazing:
            box(0, 3.057, 8.58, 3.1, 0.139, 0.24, trim)
            box(0, 3.49, 8.673, 2.48, 0.455, 0.154, "224536")
            turned(
                0,
                0.04,
                z0,
                [(0, 0.121), (5.79, 0.084), (5.94, 0.15), (6.1, 0.15), (6.21, 0.09), (7.31, 0.074)],
                iron,
            )
            for i in range(9):
                rod((0, 5.96, z0), arc(-pi * 0.47 + i * 0.37, 6.42, 2.04), 0.047, iron, 6)
            turned(0, 7.1, z0, [(0, 0.64), (0.18, 0.48), (0.27, 0.094), (0.54, 0.054)], iron)
            # Floor and step extend to the garden path.
            turned(0, 0, z0, [(-0.33, r + 0.02), (0, r + 0.02)], "9a9682", 56)
            box(0, -0.14, 1.45, r * 2, 0.294, 2, "a39989")
            box(0, -0.083, 8.94, 3.12, 0.166, 1.21, "a8a18e")
            box(0, -0.186, 9.71, 3.49, 0.185, 0.411, "b9b29f")
            for j in range(-6, 7):
                n = sqrt(r * r - j * j)
                box(j, 0.004, z0 + n / 2, 0.017, 0.007, n, base)
                if j > 0:
                    box(0, 0.004, z0 + j, n * 2, 0.007, 0.017, base)
        rotate_y(start, house["u"], 0, 0)
        for k in range(start, len(vertices)):
            x, v, h = vertices[k]
            vertices[k] = (x, v, h + house["y"] - layout["origin"]["y"])
    part("Serreglas" if glazing else "Smeedwerk")


# The water garden and the dry garden share the same oval border.
rx, rz, id0 = layout["island"]
for h in layout["houses"]:
    x = h["u"]
    y = h["y"] - layout["origin"]["y"]

    def edge(t, a=0.0, dy=0.0):
        return (x + cos(t) * (rx + a), y + dy, id0 + sin(t) * (rz + a))

    for i in range(52):
        a, b = tau * i / 52, tau * (i + 1) / 52
        sheet([edge(a), edge(b), edge(b, 0, 0.389), edge(a, 0, 0.389)], "756b59" if i % 2 else "807363")
        sheet(
            [edge(a, 0.04, 0.39), edge(b, 0.04, 0.39), edge(b, -0.169, 0.39), edge(a, -0.169, 0.39)],
            stone if i % 4 else buff,
        )
        sheet([edge(a, -0.167, 0.389), edge(b, -0.167, 0.389), edge(b, -0.167, 0.1), edge(a, -0.167, 0.1)], base)
        if x > 0:
            add([(x, y + 0.32, id0), edge(b, -0.16, 0.3), edge(a, -0.16, 0.3)], [(0, 1, 2)], "816449")
part("Vijverrand")
poses = []
for i in range(52):
    t = i * tau / 52
    poses.append((rx * cos(t), 0, rz * sin(t)))
add(poses, [tuple(range(51, -1, -1))], "44858c")
part("Water")


def leaf(x, y, z, t, length, rise, width, fold, col, n=5):
    pts = []
    for j in range(n + 1):
        u = j / n
        w = (sin(pi * u) ** 0.66 + 0.018) * width
        for k in [-1, 0, 1]:
            pts.append(
                (
                    x + cos(t) * length * u - sin(t) * k * w,
                    y + rise * u + fold * 4 * u * (1 - u) + 0.28 * w * abs(k),
                    z + sin(t) * length * u + cos(t) * k * w,
                )
            )
    add(pts, [(i, i + 3, i + 4, i + 1) for i in range(3 * n) if i % 3 != 2], col)


def bloom(x, y, z, r, col, n=8):
    for j in range(n):
        t = j * tau / n

        def pt(u, k, h):
            return (x + r * (u * cos(t) - k * sin(t)), y + h * r, z + r * (u * sin(t) + k * cos(t)))

        add(
            [pt(0.09, 0, 0), pt(0.78, -0.309, 0.025), pt(1, 0, 0.26), pt(0.78, 0.309, 0.031)],
            [(0, 1, 2), (0, 2, 3)],
            col,
        )
    turned(x, y + 0.008, z, [(0, 0.27 * r), (0.14 * r, 0.184 * r)], "eab435", 6)


# Floating leaves with a V-shaped notch and veins.
for i in range(3):
    n = 18
    col = ["44792a", "588930", "7f9e3b"][i]
    for j in range(n):
        a, b = 0.14 + j * (tau - 0.27) / n, 0.14 + (j + 1) * (tau - 0.27) / n

        def tip(t, f=1, y=0):
            return (0.248 * cos(t) * f, 0.009 * f + y, 0.212 * sin(t) * f)

        add([(0, 0, 0), tip(a), tip(b)], [(0, 2, 1)], col)
        if j % 2 == 0:
            rod((0, 0.003, 0), tip(a, 0.94, 0.003), 0.00189, "9fb858", 3)
    if i == 0:
        for k in range(3):
            for j in range(10):
                leaf(
                    0.03,
                    0,
                    0,
                    tau * (j + 0.5 * k) / 10,
                    0.123 - 0.03 * k,
                    0.057 + 0.04 * k,
                    0.029,
                    0.005,
                    "fff1d2" if k else "dd9ab3",
                    3,
                )
        oval(0.03, 0.088, 0, 0.042, 0.063, 0.042, "f7c440", 7)
    poses = []
    for j in range(6 if i == 0 else 16):
        t = rng.random() * tau
        f = rng.uniform(0.14, 0.84)
        poses.append(
            (
                -22.72 + f * cos(t) * rx,
                0.424 + i * 0.004 + 0.002 * rng.random(),
                id0 + f * sin(t) * rz,
                t + 0.56,
                rng.uniform(0.61, 1.56),
            )
        )
    part("Waterlelie" + str(i), poses)


# Palm canopies with drooping pinnate fronds.
def palm(x, y, z, h, reach, tilt):
    for i in range(13):
        k = i / 13
        rod(
            (x + tilt * k * k, y + k * h, z),
            (x + tilt * (k + 1 / 13) ** 2, y + h * (k + 1 / 13), z),
            0.132 - 0.05 * k,
            "725539" if i % 2 else "806343",
            9,
        )
    for j in range(14):
        t = j * 2.39
        l = reach * (0.62 + 0.38 * j / 14)
        a = 1.36 - j * 0.137

        def at(u):
            return (x + tilt + l * cos(t) * u, y + h + u * a + 0.52 * sin(u * pi), z + l * sin(t) * u)

        for k in range(8):
            rod(at(k / 8), at((k + 1) / 8), 0.021, "829035", 4)
            if k == 0:
                continue
            for side in (-1, 1):
                w = sin(k * pi / 9)
                leaf(
                    *at(k / 8),
                    t + side * (1.07 - 0.38 * k / 8),
                    0.52 * w,
                    -0.19 * w,
                    0.098 * w,
                    0.093,
                    "39703a" if j % 2 else "628631",
                    3,
                )


palm(-25.08, 0.16, 1.36, 3.98, 2.1, 0.638)
palm(-19.33, 0.16, 1.47, 3.19, 1.96, -0.64)
palm(-23.46, 0.17, 2.16, 2.03, 1.54, -0.26)
part("Palmen")
for i, col in enumerate(("508236", "30633c", "749e38")):
    for j in range(15):
        t = j * 2.396
        l = rng.uniform(0.431, 0.841)
        rise = 1.46 - 0.077 * j
        leaf(0, 0, 0, t, l, rise, 0.135, 0.214, col if j % 2 else "40733e")
        rod((0, 0.02, 0), (l * 0.51 * cos(t), rise * 0.5 + 0.214, l * 0.51 * sin(t)), 0.008, "93a542", 4)
    poses = []
    for j in range(10):
        t = pi * (0.085 + 0.83 * j / 10)
        if abs(cos(t)) > 0.35 and j % 3 == i:
            poses.append((-22.72 + cos(t) * 5.96, 0.14, 1.91 + sin(t) * 5.96, t, 0.57 + rng.random() * 0.87))
    for j in range(9):
        poses.append(
            (
                -22.72 + rng.uniform(-5.77, 5.77),
                0.119,
                1.27 + rng.random() * 0.64,
                rng.random() * 4,
                0.53 + rng.random(),
            )
        )
    for j in range(5):
        poses.append(
            (
                -22.72 + rng.choice([-1, 1]) * rng.uniform(5.33, 5.94),
                0.16,
                rng.uniform(1.38, 4.21),
                j,
                0.58 + rng.random() * 0.54,
            )
        )
    part("Varen" + str(i), poses)


# Pin the trailing vines to the sloping iron ribs over the lily pond.
for sign in (-1, 1):
    for j in range(3):
        t = sign * (4 + j * 3) * pi / 28
        rho = 4.1 + 0.36 * j
        x = sin(t) * rho - 22.72
        z = z0 + cos(t) * rho
        y = 3.62 - 0.24 * j
        height = 4.32 + (r - rho) * 3 / (r - 0.43)
        turned(x, y, z, [(0, 0.16), (0.217, 0.28), (0.28, 0.281)], "9b5436", 12)
        for k in range(3):
            a = k * tau / 3
            rod((x + 0.25 * cos(a), y + 0.21, z + 0.25 * sin(a)), (x, height, z), 0.009, dark, 5)
        for k in range(10):
            a = k * 2.39
            l = 0.38 + 0.1 * cos(k)
            leaf(x, y + 0.28, z, a, l, 0.26 * cos(a * 7), 0.12, 0.24, "599238", 4)
            end = (x + l * cos(a), y + 0.28 + 0.26 * cos(a * 7), z + l * sin(a))
            if k % 2 == 0:
                rod(end, (end[0], end[1] - 0.85, end[2]), 0.009, "4e631d", 4)
                for n in range(6):
                    leaf(
                        end[0],
                        end[1] - 0.14 * n,
                        end[2],
                        a + 2.35 * n,
                        0.204,
                        -0.133,
                        0.08,
                        0.04,
                        "518739" if n % 2 else "84ab48",
                        3,
                    )
            if k % 3 == 0:
                bloom(end[0], end[1] + 0.06, end[2], 0.109, "f8c5a5" if sign == 1 else "e96877", 6)
part("Hangplanten")
# Low bromeliads behind the stone lip.
for i in range(17):
    t = 2.396 * i
    leaf(0, 0.01, 0, t, 0.48 - 0.023 * i, 0.13 + 0.024 * i, 0.048, 0.118, "769841" if i < 9 else "ae4232")
turned(0, 0.34, 0, [(0, 0.027), (0.17, 0.032), (0.22, 0.071), (0.3, 0.034)], "fbc53f", 6)
part(
    "Bromelia",
    [
        (
            -22.72 + s * (0.35 + 0.517 * j),
            0.137,
            1.67 + 0.26 * cos(j * 2.21),
            j * 0.521,
            1.14 + 0.52 * sin(j * 3.79),
        )
        for s in (-1, 1)
        for j in range(11)
    ],
)


# Fluted cacti, rosettes, sand and specimen pots.
def cactus(x, y, z, h, r):
    turned(
        x, y, z, [(0, r * 0.78), (h * 0.42, r), (h * 0.89, r), (0.97 * h, r * 0.63), (h, r * 0.11)], "55804c", 12
    )
    for j in range(9):
        t = tau * j / 9
        a = x + r * cos(t)
        b = z + r * sin(t)
        rod((a, y + h * 0.09, b), (a, y + h * 0.91, b), r * 0.063, "90a550", 4)
        for i in range(int(h * 6)):
            v = y + 0.16 + i * 0.136
            add(
                [
                    (a, v, b),
                    (a + 0.069 * cos(t), v + 0.047, b + 0.069 * sin(t)),
                    (a + 0.011, v + 0.023, b + 0.008),
                ],
                [(0, 1, 2)],
                "fff1b1",
            )


for x, z, h in [(0, 3.63, 3.26), (-1.25, 4.26, 1.73), (1.71, 3.95, 2.42), (1.06, 2.71, 1.21), (-2.01, 3.21, 0.95)]:
    x += 22.72
    cactus(x, 0.21, z, h, 0.188)
    for s in [-1, 1]:
        y = 0.19 + h * rng.uniform(0.28, 0.62)
        rod((x, y, z), (x + 0.46 * s, y + 0.2, z), 0.115, "5d8955")
        cactus(x + 0.46 * s, y + 0.1, z, 0.35 * h, 0.122)
        bloom(x + 0.46 * s, y + 0.09 + h * 0.35, z, 0.116, "fa5948")
for i in range(47):
    t = i * 2.4
    f = rng.uniform(0.38, 0.78)
    oval(
        22.72 + cos(t) * rx * f,
        0.211,
        id0 + sin(t) * rz * f,
        0.18,
        rng.uniform(0.073, 0.35),
        0.166,
        rng.choice(["ab9b88", "8d7863", "b9a489"]),
        6,
    )
for s in [-1, 1]:
    for j in range(4):
        x = 22.72 + s * (2.44 + j * 0.94)
        z = 1.31
        turned(x, -0.11, z, [(0, 0.221), (0.63, 0.351), (0.66, 0.394), (0.76, 0.39)], "bd734c")
        cactus(x, 0.64, z, rng.uniform(0.69, 2.87), 0.197)
part("Cactussen")
for j in range(31):
    t = j * 2.399
    leaf(0, 0.01, 0, t, 0.14 + j * 0.019, 1.31 - 0.039 * j, 0.111, 0.19, "54897b" if j % 3 else "99a853")
poses = []
for j in range(17):
    t = j * tau / 17
    poses.append((22.72 + cos(t) * 2.53, 0.21, id0 + sin(t) * 1.32, t, rng.uniform(0.43, 0.88)))
for k in [-1, 1]:
    for j in range(7):
        t = 0.08 + 0.15 * j
        poses.append((22.72 + k * 5.8 * cos(t), -0.09, 1.85 + 5.8 * sin(t), t, 1 + rng.random() * 0.32))
part("Agave", poses)

# Flowers grow in metre-long drifts. Batch repeated clusters at ground height in the game.
for i, palette in enumerate(
    [["eca330", "ffcc36", "f97721"], ["ff7792", "f8eaca", "ef3859"], ["ae8fe0", "6b55b9", "faf1ff"]]
):
    centres = []
    for j in range(19):
        x = (j % 6 - 2.5) * 0.198 + rng.uniform(-0.082, 0.082)
        z = (j // 6 - 1) * 0.243 + rng.uniform(-0.112, 0.112)
        h = rng.uniform(0.193, 0.364) + i * 0.091
        col = rng.choice(["3e6e22", "57862c", "6d992f", "2f6333"])
        rod((x, -0.029, z), (x, h, z), 0.012, col, 3)
        for k in range(4):
            t = 2.4 * (j + k)
            leaf(
                x,
                h * (0.12 + 0.128 * k),
                z,
                t,
                rng.uniform(0.132, 0.31),
                rng.uniform(0.02, 0.12),
                0.071,
                0.041,
                col,
                2,
            )
        radius = rng.uniform(0.071, 0.115)
        bloom(x, h, z, radius, rng.choice(palette), 7 if i != 2 else 5)
        # The butterfly stands on the upper face of the pollen disc.
        centres.extend((x, h + 0.008 + 0.14 * radius, z))
    part("Bloemen" + str(i))
    bpy.data.objects["Bloemen" + str(i)]["centres"] = centres
box(0, -0.13, 0, 1.15, 0.309, 0.86, "644831")
for s in [-1, 1]:
    box(0, -0.08, s * 0.43, 1.19, 0.291, 0.044, "a19371")
part("Bloembed")
# Dark clipped yew, shaped in clusters of foliage.
for i in range(244):
    t = tau * i * 0.618
    y = rng.uniform(0.04, 1.94)
    w = 0.09 + 0.86 * (1 - (y / 2) ** 2) ** 0.71
    x = w * cos(t)
    z = w * sin(t)
    for k in range(3):
        leaf(
            x,
            y,
            z,
            t + k * 0.28,
            0.231,
            0.159,
            0.098,
            0.052,
            rng.choice(["345827", "496f2a", "668534", "335b30"]),
            2,
        )
oval(0, 0.744, 0, 0.884, 1.22, 0.884, "345323")
part("Taxus")
turned(
    0,
    -0.17,
    0,
    [
        (0, 0.244),
        (0.44, 0.238),
        (0.624, 0.166),
        (1.1, 0.124),
        (1.21, 0.187),
        (1.35, 0.098),
        (3.91, 0.067),
        (4, 0.173),
        (4.12, 0.181),
        (4.18, 0.107),
    ],
    dark,
)
for h in [0.551, 0.759, 1.08, 1.314, 3.63, 3.956]:
    turned(0, h, 0, [(0, 0.173), (0.08, 0.174)], "5a5a49")
turned(0, 4.11, 0, [(0, 0.137), (0.52, 0.263)], light, 6)
for i in range(6):
    t = tau * i / 6
    rod((0.138 * cos(t), 4.12, 0.138 * sin(t)), (0.28 * cos(t), 4.67, 0.28 * sin(t)), 0.016, dark)
turned(0, 4.62, 0, [(0, 0.315), (0.06, 0.32), (0.219, 0.085), (0.31, 0.039)], dark, 6)
oval(0, 4.97, 0, 0.065, 0.09, 0.065, gold)
part("Lantaarn")

# The narrow meadow between the western path and the pond. Tall reeds
# leave a viewing gap by the old lantern and on the axis of the avenue.
for j in range(41):
    x = rng.uniform(-0.27, 0.27)
    z = rng.uniform(-0.51, 0.51)
    t = j * 2.39
    h = rng.uniform(0.36, 1.12)
    leaf(x, 0, z, t, 0.34, h, 0.038, 0.15, rng.choice(["99ad44", "739029", "638131", "496627"]), 3)
    if j % 7 == 0:
        rod((x, 0, z), (x, h + 0.14, z), 0.012, "566629", 4)
        turned(x, h + 0.13, z, [(0, 0.022), (0.172, 0.027), (0.216, 0.013)], "78452b", 5)
part(
    "Lisdodde",
    [
        (-47.74, -0.44, 14.18 + i, 0.18, 0.79 + rng.random() * 0.42)
        for i in [0, 1, 2, 3, 4, 5, 6, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]
    ],
)
# Instance five pairs of branches per willow, with drooping sprays.
for i in range(2):
    a = tau * i / 10
    h = rng.uniform(3.49, 5.67)
    w = rng.uniform(1.77, 3.54)

    def tip(k):
        return (cos(a) * w * k, 1.75 + k * (h - 1.75) + sin(k * pi) * 0.48, sin(a) * w * k)

    for k in range(4):
        rod(tip(k * 0.25), tip(0.25 * (k + 1)), 0.146 - 0.035 * k, "584936", 7)
    for j in range(18):
        u = 0.41 + 0.55 * rng.random()
        x, y, z = tip(u)
        ang = a + (-1 if j % 2 else 1) * rng.random() * 1.08
        width = 0.42 + 0.85 * rng.random()
        end = (x + width * cos(ang), y + 0.32, z + width * sin(ang))
        rod((x, y, z), end, 0.019, "635535", 4)
        for col in ["668535", "839238", "83a047", "637637"]:
            X, Y, Z = end
            X += rng.uniform(-0.38, 0.38)
            Z += rng.uniform(-0.38, 0.38)
            ht = rng.uniform(1.72, 3.66)
            for k in range(10):
                p = k * 0.1
                t = ang + 0.95 * (1 if k % 2 else -1)
                leaf(
                    X + 0.26 * cos(a) * p,
                    Y - p * ht,
                    Z + 0.26 * sin(a) * p,
                    t,
                    rng.uniform(0.14, 0.41),
                    -0.64,
                    0.114,
                    0.05,
                    col,
                    2,
                )
part("Wilgentakken")
turned(0, -0.27, 0, [(0, 0.41), (0.42, 0.326), (1.54, 0.237), (2.14, 0.201)], "584737", 12)
part("Treurwilg")
for s in [-1, 1]:
    for side in [-1, 1]:
        rod((s * 0.78, -0.13, side * 0.305), (s * 0.78, 0.48, side * 0.17), 0.042, dark)
    rod((s * 0.78, 0.41, -0.238), (s * 0.78, 1.01, -0.38), 0.044, dark)
    box(s * 0.78, 0.434, 0, 0.1, 0.049, 0.6, dark)
    rod((s * 0.81, 0.416, 0.212), (s * 0.81, 0.729, 0.19), 0.022, dark)
    rod((s * 0.81, 0.729, 0.19), (s * 0.81, 0.691, -0.31), 0.033, dark)
for k in range(5):
    box(0, 0.45, -0.207 + k * 0.104, 2.1, 0.063, 0.092, "a77346")
for k in range(4):
    box(0, 0.58 + k * 0.113, -0.23 - k * 0.024, 2.11, 0.095, 0.044, "9b643d")
part("Tuinbank")
# Hazel climbing frames in the southern herb beds.
for s in [-1, 1]:
    for i in range(3):
        rod((s * 0.412, -0.08, (i - 1) * 0.534), (s * 0.39, 2.244, (i - 1) * 0.119), 0.035, "86603d")
    for i in range(5):
        h = 0.433 + i * 0.369
        rod((s * 0.409, h, -0.5 + h * 0.18), (s * 0.409, h, 0.5 - h * 0.18), 0.026, "956941")
for i in range(3):
    rod((-0.49, 2.051, (i - 1) * 0.174), (0.49, 2.051, (i - 1) * 0.174), 0.026, "715135")
for i in range(36):
    a = 2.396 * i
    h = 0.23 + i * 0.049
    leaf(sin(a) * 0.368, h, cos(a) * (0.44 - 0.17 * h), a, 0.29, 0.12, 0.105, 0.05, "6f8c31")
    if i % 4 == 0:
        bloom(sin(a) * 0.473, h + 0.12, cos(a) * (0.45 - 0.16 * h), 0.107, "b74963")
part("Klimrek")

# Square timber tubs on feet. Keep the wood still when the foliage moves.
for x, z in hall["palms"] + hall["citrus"]:
    box(x, floor + 0.41, z, 0.96, 0.6, 0.96, "4c3b2d")
    for s in (-1, 1):
        for i in range(5):
            y = floor + 0.174 + i * 0.132
            col = ["968974", "a29680", "9d9079"][i % 3]
            box(x, y, z + s * 0.494, 1.046, 0.125, 0.062, col)
            box(x + s * 0.494, y, z, 0.062, 0.125, 0.983, col)
        for k in (-1, 1):
            box(x + s * 0.491, floor + 0.411, z + k * 0.491, 0.093, 0.822, 0.093, "776c56")
            for h in (0.214, 0.684):
                box(x + s * 0.491, floor + h, z + k * 0.542, 0.034, 0.034, 0.014, bronze)
for x, z in hall["flowers"]:
    box(x, floor + 0.16, z, 2.19, 0.32, 1.28, "694832")
    for s in (-1, 1):
        box(x, floor + 0.216, z + s * 0.63, 2.28, 0.412, 0.109, stone)
        box(x + s * 1.084, floor + 0.211, z, 0.105, 0.412, 1.164, buff)
part("Kuipen")

for i in range(24):
    a = 2.396 * i
    leaf(0, 0, 0, a, 0.54 + 0.033 * (i % 3), 0.08 + 0.086 * (i % 7), 0.086, 0.211, "578432" if i % 2 else "3e773c")
palm(0, 0, 0, 2.74, 1.78, 0.172)
part("Zaalpalmen", [(x, floor + 0.71, z, i * 1.3, 0.95 + 0.06 * (i % 3)) for i, (x, z) in enumerate(hall["palms"])])

# Glossy leaves in sprays, with ripe citrus below the outer branches.
rod((0, -0.07, 0), (0.097, 1.34, 0), 0.094, "67513a")
for i in range(13):
    a = 2.396 * i
    r = 0.73 - i * 0.027
    x, y, z = r * cos(a), 1.247 + 0.086 * i, r * sin(a)
    rod((0.08, 0.712 + 0.048 * i, 0), (x, y, z), 0.036, "795e40", 6)
    for j in range(12):
        t = 2.396 * j + a
        leaf(x, y, z, t, 0.44 + 0.037 * (j % 4), 0.413 - 0.064 * j, 0.136, 0.114,
             ["285432", "588a37", "719446", "436928"][j % 4], 3)
    for k in (-1, 1):
        rod((x, y, z), (x + k * 0.157, y - 0.13, z + k * 0.131), 0.012, "657528", 4)
        oval(x + k * 0.157, y - 0.175, z + k * 0.131, 0.091, 0.098, 0.092, "fa971f" if k == 1 else "ffa82d", 7)
part("Sinaasappel", [(x, floor + 0.71, z, i * 1.73, 1.03 - 0.085 * (i % 2)) for i, (x, z) in enumerate(hall["citrus"])])

for i in range(12):
    a = i * 2.396
    length = 0.71 + i * 0.058
    rise = 3.2 - 0.185 * i
    leaf(0, 0, 0, a, length, rise, 0.272, 0.372, "397735" if i % 2 else "749c35", 7)
    rod((0, 0, 0), (length * 0.5 * cos(a), rise * 0.5 + 0.372, length * 0.5 * sin(a)), 0.023, "91a243", 5)
for i in range(31):
    x = 0.943 * sin(i * 2.69)
    z = 0.45 * cos(i * 3.26)
    h = 0.29 + 0.17 * sin(i * 1.734)
    for j in range(5):
        leaf(x, 0, z, j * 2.396, 0.219, h * 0.68, 0.095, 0.096, "759530" if j % 2 else "3e732e", 3)
    rod((x, 0, z), (x, h, z), 0.009, "689232", 4)
    bloom(x, h, z, 0.12, ["ffd5d1", "ef6e75", "fff2cf", "d13954"][i % 4], 6)
part("Bananen", [(x, floor + 0.301, z, i * pi, 1) for i, (x, z) in enumerate(hall["flowers"])])


for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Kruidtuin.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
    export_extras=True,
)
