"""Design District at Justus Lipsiusstraat 18.

blender -b --factory-startup --python cities/leuven/bake/design_district.py
"""

import sys
from math import copysign, cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(18)
cream, stucco, sand, slab = "f1e7ce", "e3d3b3", "c6b8a7", "aa9c8e"
ink, bronze, glass, veil = "282729", "453b36", "607080", "98afba"
oak, walnut, warm, olive = "b98b60", "764636", "ffe3af", "848044"
door = 0.88
raven = (5.64, 0, 0, pi / 2)
bays = [2.335, 6.875, 11.415]


def rect(x, y, z, w, h, c=ink, t=0.081, depth=0.104):
    for i in [-1, 1]:
        box(x + i * (w - t) / 2, y, z, t, h, depth, c)
        box(x, y + i * (h - t) / 2, z, w - 2 * t, t, depth, c)


# One uninterrupted showroom behind both elevations. From the entrance
# the side displays are visible across the stair-height change.
box(-1.47, 0.012, -6.812, 14.23, 0.444, 13.68, "cbb49a")
box(-1.47, 5.216, -6.812, 14.25, 0.182, 13.7, "c5b495")
box(-8.471, 2.64, -6.81, 0.18, 5.34, 13.69, stucco)
box(-1.47, 2.64, -13.585, 14.25, 5.34, 0.154, stucco)
# The outer return follows the slight taper of the original tile.
start = len(vertices)
box(0, 9.49, 0, 13.99, 19.65, 0.21, stucco)
# Repeat the game block's four openings on the inner return.
for j, x in enumerate([-5.25, -1.79, 1.63, 5.08]):
    for y in [1.71, 5.12, 8.48, 11.84, 15.2, 18.21]:
        if y == 1.71 and j == 2:
            box(x, 1.441, 0.143, 1.08, 2.669, 0.083, "383631")
            box(x, 1.294, 0.188, 0.962, 2.286, 0.052, "5b625b")
            box(x - 0.358, 1.26, 0.233, 0.035, 0.267, 0.043, sand)
            continue
        rect(x, y, 0.147, 1.221, 1.853, bronze, 0.071, 0.07)
        box(x, y, 0.137, 1.125, 1.756, 0.038, "68706e" if j % 2 else "575657")
        box(x - 0.215, y, 0.171, 0.041, 1.751, 0.037, bronze)
        box(x, y - 0.922, 0.18, 1.303, 0.086, 0.221, slab)
move(start, -8.824, 0, -6.938, -pi / 2 + 0.03)
for a, b in [(-8.758, -6.38), (-5.046, -0.497), (2.257, 5.68)]:
    box((a + b) / 2, 2.46, 0.01, b - a, 5.62, 0.259, stucco)
    box((a + b) / 2, 0.088, 0.155, b - a, 0.296, 0.051, "756962")
box(-5.713, 4.318, 0.01, 1.334, 1.997, 0.259, stucco)
box(door, 4.945, 0.01, 2.754, 0.744, 0.259, stucco)
box(-1.539, 12.248, 0.008, 14.441, 14.144, 0.263, stucco)
box(-1.539, 19.331, 0.031, 14.454, 0.052, 0.285, bronze)
# Reveal shadows at the paired lights and the two shallow oriels.
for x, y, n in [(-4.37, 5.15, 5), (-1.86, 6.46, 5)]:
    for i in range(n):
        h = y + i * 2.821
        box(x, h, 0.159, 0.642, 0.936, 0.076, "695f54")
        rect(x, h, 0.205, 0.525, 0.825, bronze, 0.058, 0.076)
        box(x, h - 0.41, 0.24, 0.566, 0.038, 0.153, slab)
for x, levels in [(-7.09, [5.45, 11.21]), (1.525, [8.34, 14.117])]:
    for y in levels:
        box(x, y, 0.335, 1.204, 2.71, 0.56, cream)
        box(x, y - 1.189, 0.394, 1.294, 0.456, 0.779, slab)
        rect(x, y + 0.158, 0.646, 0.876, 2.09, bronze)
        box(x, y + 1.285, 0.419, 1.251, 0.157, 0.711, sand)
for x, y in [(-6.48, 8.314), (1.799, 11.225)]:
    box(x, y - 0.162, 0.196, 2.24, 2.48, 0.117, bronze)
    for k in [-1, 1]:
        box(x + k * 0.557, y - 0.15, 0.263, 1.047, 2.134, 0.043, "535252")
    box(x, y - 1.102, 0.462, 2.24, 0.583, 0.798, slab)
    for h in [-0.742, -0.559]:
        box(x, y + h, 0.804, 2.22, 0.032, 0.03, ink)
    for k in [-1, 0, 1]:
        box(x + k * 1.065, y - 0.682, 0.801, 0.031, 0.331, 0.031, ink)
save("DesignDistrict_Render")

# The door sits behind an aluminium surround at the top of two treads.
for y, d in [(0.147, 0.916), (0.313, 0.61)]:
    box(door, y - 0.139, d / 2, 3.015, 0.263, d, "777575")
    box(door, y, d / 2 + 0.034, 3.12, 0.04, d + 0.051, "b9b5b2")
rect(door, 2.422, 0.038, 2.754, 4.328)
box(door, 2.523, 0.069, 2.664, 0.128, 0.145, ink)
for dx in [-0.537, 0.537]:
    box(door + dx, 1.417, 0.07, 0.094, 2.184, 0.114, ink)
rect(door, 1.41, 0.054, 1.016, 2.143, bronze, 0.056, 0.084)
rod((0.552, 0.968, 0.193), (0.552, 1.715, 0.193), 0.026, "b6aca1")
for h in [1.01, 1.683]:
    rod((0.552, h, 0.066), (0.552, h, 0.193), 0.022, "c4bcb5")
box(-0.201, 0.738, 0.109, 0.254, 0.123, 0.021, "717270")
box(1.963, 1.561, 0.126, 0.292, 0.294, 0.012, "b8b2a1")
rect(-5.713, 1.715, 0.082, 1.334, 3.251)
box(-5.713, 2.842, 0.111, 1.25, 0.093, 0.132, ink)
box(5.098, 1.699, 0.161, 0.574, 0.29, 0.038, "253961")
sign("Justus", 5.098, 1.767, 0.185, 0.294, 0.068, cream)
sign("Lipsiusstraat", 5.098, 1.656, 0.185, 0.503, 0.072, cream)
save("DesignDistrict_Entrance")

# Three 4.54 m bays, with aligned transoms and a narrow panel on the left.
for x in bays:
    box(x, 0.049, 0.051, 4.362, 0.397, 0.131, ink)
    rect(x, 2.688, 0.073, 4.336, 4.904, ink, 0.096, 0.139)
    box(x, 2.634, 0.112, 4.198, 0.174, 0.198, ink)
    box(x, 3.878, 0.102, 0.074, 2.334, 0.109, bronze)
    box(x - 1.23, 1.414, 0.102, 0.106, 2.29, 0.116, ink)
    box(x, 5.414, 0.238, 4.46, 0.588, 0.694, sand)
    box(x, 5.117, 0.236, 4.461, 0.036, 0.703, "766757")
for x in [0.053, 4.605, 9.145, 13.676]:
    box(x, 2.508, 0.046, 0.265, 5.492, 0.217, cream)
    box(x, 12.15, 0.152, 0.224, 14.11, 0.301, stucco)
for x in [4.605, 9.145]:
    rod((x - 0.017, 0.216, 0.209), (x - 0.017, 5.166, 0.209), 0.058, "746859")
    for h in [0.872, 3.61]:
        box(x - 0.017, h, 0.219, 0.138, 0.049, 0.129, ink)
box(6.875, 12.249, 0.063, 13.752, 14.13, 0.124, cream)
# Four ribbons of three lights above the displays. The third ribbon
# sits behind a railing and beneath the cantilevered fourth floor.
for i, h in enumerate([6.762, 9.494, 12.226, 14.958]):
    t = [0.325, 0.325, 0.167, 1.107][i]
    for x in bays:
        if i == 3:
            box(x, h, 0.547, 4.529, 2.713, 1.071, sand)
        rect(x, h, t + 0.039, 4.322, 2.206, bronze, 0.079, 0.084)
        for k in [-1, 1]:
            box(x + k * 0.717, h, t + 0.06, 0.077, 2.064, 0.087, bronze)
        if i != 2:
            box(x, h + 1.366, t / 2 + 0.106, 4.467, 0.571, t + 0.213, sand)
        if i == 0:
            # Pleated blind in the window facing the junction.
            if x == bays[0]:
                for k in range(9):
                    box(x, h + 0.86 - 0.091 * k, t + 0.059, 4.104, 0.052, 0.027, "d4cbb9")
            box(x, h + 1.001, t + 0.134, 4.38, 0.128, 0.31, "d5c6ae")
            for k in range(25):
                oval(x - 2.064 + 0.172 * k, h + 0.937, t + 0.279, 0.093, 0.069, 0.021, cream, 6)
        if i == 2:
            for a in range(4):
                box(x, h - 0.911 + 0.162 * a, 0.582, 4.31, 0.037, 0.039, ink)
            for k in [-1, 0, 1]:
                box(x + k * 2.13, h - 0.794, 0.581, 0.04, 0.806, 0.04, ink)
        if i == 3:
            box(x, h - 1.369, 0.649, 4.493, 0.541, 1.085, sand)
for x in [4.605, 9.145]:
    box(x, 10.962, 0.481, 0.105, 11.795, 0.071, "544a41")
for x in [2.335, 6.875, 11.415]:
    rect(x, 17.705, 0.188, 4.156, 2.132, bronze)
    for a in [-1, 1]:
        box(x + a * 0.696, 17.705, 0.219, 0.076, 2.046, 0.075, bronze)
box(6.875, 19.33, 0.102, 13.758, 0.06, 0.265, bronze)
move(0, *raven)
save("DesignDistrict_Bays")

# Only the shop glass is transparent. The flats use the street
# reflection material, including the small bathroom windows.
for x, y, n in [(-4.37, 5.15, 5), (-1.86, 6.46, 5)]:
    for i in range(n):
        box(x, y + i * 2.821, 0.206, 0.481, 0.8, 0.027, glass)
for x, levels in [(-7.09, [5.45, 11.21]), (1.525, [8.34, 14.117])]:
    for y in levels:
        box(x, y + 0.158, 0.635, 0.805, 1.957, 0.021, glass)
start = len(vertices)
for i, h in enumerate([6.762, 9.494, 12.226, 14.958, 17.705]):
    t = [0.325, 0.325, 0.167, 1.107, 0.145][i]
    for j, x in enumerate(bays):
        box(
            x,
            h,
            t + 0.025,
            4.045 if i == 4 else 4.241,
            2.012 if i == 4 else 2.118,
            0.023,
            ["8b9189", "676e78", "505659", "7e8795"][(i + j) % 4],
        )
move(start, *raven)
save("DesignDistrict_Glass")


def screen(x, y, z, w, h):
    add(
        [(x + w * a / 2, y + h * b / 2, z) for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]],
        [(0, 1, 2, 3)],
        veil,
    )


screen(door, 2.433, 0.062, 2.66, 4.218)
screen(-5.713, 1.714, 0.086, 1.254, 3.121)
start = len(vertices)
for x in bays:
    screen(x, 2.688, 0.079, 4.254, 4.81)
move(start, *raven)
save("DesignDistrict_Screen")

# Window decals and the dark lettering above the stepped door.
sign("Design District", door, 3.664, 0.093, 2.139, 0.304, ink)
sign("18", 1.964, 1.562, 0.134, 0.18, 0.142, ink)
start = len(vertices)
for x in bays:
    sign("Design District", x + 1.318, 2.212, 0.116, 1.304, 0.178, "fcf9f1")
for i, word in enumerate(["&Tradition", "muuto", "HAY", "String", "ferm"]):
    sign(word, 0.591, 2.132 - i * 0.278, 0.112, 0.56 if i != 2 else 0.419, 0.103 if i == 0 else 0.133, cream)
move(start, *raven)
save("DesignDistrict_Letters")

# Original showroom settings. Off-white limewashed walls, a mezzanine
# for wardrobes and a lower walnut display with shelves and a round mirror.
box(-5.726, 2.537, -2.083, 5.65, 5.123, 0.143, "766356")
box(0.1, 2.6, -4.26, 6.41, 5.123, 0.153, "cdc3ab")
box(2.138, 2.689, -8.486, 0.153, 5.123, 8.489, "b6a58e")
box(4.151, 2.587, -6.76, 2.927, 0.133, 13.268, "755344")
for x, col in [(2.335, "c3a69b"), (6.875, "c8c1ad"), (11.415, "998b7e")]:
    start = len(vertices)
    box(x, 1.406, -3.19, 4.474, 2.319, 0.245, col)
    box(x, 3.896, -2.825, 4.579, 2.582, 0.122, col)
    box(x, 3.091, -2.275, 3.862, 0.844, 0.672, walnut)
    for k in range(6):
        box(x + (k - 2.5) * 0.636, 3.102, -1.906, 0.612, 0.781, 0.049, "986549" if k % 2 else "ae7859")
    for h in [1.052, 1.456, 1.86]:
        box(x, h, -2.924, 3.956, 0.056, 0.39, walnut)
        for k in range(3):
            u = x - 1.534 + k * 1.466
            turned(
                u,
                h + 0.026,
                -2.79,
                [(0, 0.066), (0.137, 0.11), (0.214, 0.046), (0.29, 0.048)],
                rng.choice([cream, olive, "738b88", bronze]),
                8,
            )
    box(x, 0.258, -1.487, 3.85, 0.039, 2.321, "a48572" if x < 4 else "d6bf96")
    for k in [-1, 1]:
        box(x, 0.284, -1.487 + k * 0.977, 3.79, 0.019, 0.045, "f4e4c9")
    move(start, *raven)
save("DesignDistrict_Studio")


def cushion(x, y, z, rx, ry, rz, c):
    # A superellipse section preserves flat seats and soft rolled edges.
    def rounded(t):
        return copysign(abs(t) ** 0.42, t)

    n = 16
    points = []
    faces = []
    for i, (h, r) in enumerate([(-1, 0.69), (-0.83, 0.941), (-0.41, 1), (0.41, 1), (0.84, 0.941), (1, 0.69)]):
        for j in range(n):
            angle = 2 * pi * j / n
            points.append((x + rx * r * rounded(cos(angle)), y + ry * h, z - rz * r * rounded(sin(angle))))
            if i:
                a = (i - 1) * n + j
                b = (i - 1) * n + (j + 1) % n
                faces.append((a, b, b + n, a + n))
    add(points, faces + [tuple(reversed(range(n))), tuple(range(5 * n, 6 * n))], c, len(faces))


def sofa(x, y, z, c, n):
    start = len(vertices)
    w = n * 0.709
    box(0, 0.141, 0, w + 0.14, 0.094, 0.743, walnut)
    cushion(0, 0.237, 0, w / 2 + 0.102, 0.114, 0.402, c)
    for i in range(n):
        u = (i - (n - 1) / 2) * 0.709
        cushion(u, 0.418, 0.098, 0.352, 0.108, 0.335, c)
        cushion(u, 0.663, -0.317, 0.352, 0.306, 0.138, c)
    for s in [-1, 1]:
        cushion(s * (w / 2 + 0.078), 0.423, 0, 0.109, 0.276, 0.444, c)
        for k in [-1, 1]:
            turned(s * (w / 2 - 0.133), 0, k * 0.225, [(0, 0.024), (0.102, 0.035)], walnut, 6)
    cushion(0.746, 0.671, -0.067, 0.214, 0.19, 0.09, "b77750" if x < 4 else "dbad75")
    move(start, x, y, z)


def small_table(x, z, c, h, r):
    turned(
        x,
        0.282,
        z,
        [
            (0, r * 0.594),
            (0.035, r * 0.607),
            (0.061, 0.047),
            (h - 0.065, 0.04),
            (h - 0.045, r),
            (h - 0.019, r),
            (h, r - 0.02),
        ],
        c,
        16,
    )


def vase(x, y, z, col):
    turned(x, y, z, [(0, 0.072), (0.057, 0.085), (0.206, 0.117), (0.269, 0.052), (0.305, 0.054)], col, 12)
    for i in range(4):
        a = i * 1.618
        dx, dz = 0.154 * cos(a), 0.154 * sin(a)
        rod((x, y + 0.251, z), (x + dx, y + 0.524 + i * 0.048, z + dz), 0.006, "576247", 5)
        oval(x + dx, y + 0.537 + i * 0.048, z + dz, 0.052, 0.086, 0.055, "77824b", 6)


sofa(2.831, 0.283, -1.719, "e7dfc7", 3)
small_table(2.419, -0.785, "b3ad6c", 0.476, 0.382)
vase(2.424, 0.759, -0.786, "bf6a4e")
small_table(3.256, -0.865, walnut, 0.38, 0.421)
sofa(7.31, 0.283, -1.977, olive, 3)
small_table(7.22, -0.997, "d6bc8d", 0.509, 0.554)
vase(7.386, 0.795, -1.134, "7e4f49")
small_table(8.13, -1.112, "a25746", 0.385, 0.329)
rod((7.47, 1.724, -2.733), (7.47, 1.724, -2.697), 0.556, bronze, 24)
rod((7.47, 1.724, -2.696), (7.47, 1.724, -2.683), 0.531, "b8c5bc", 24)
small_table(11.649, -1.592, "a96b45", 0.757, 0.657)
vase(11.821, 1.046, -1.419, "e8dfd3")
for k in [-1, 1]:
    start = len(vertices)
    for m in [-1, 1]:
        for n in [-1, 1]:
            rod((m * 0.238, 0.281, n * 0.23), (m * 0.178, 0.721, n * 0.182), 0.024, walnut)
    oval(0, 0.742, 0, 0.29, 0.068, 0.282, "b26544", 10)
    oval(0, 0.911, -0.206, 0.318, 0.261, 0.067, "9f5d42", 10)
    move(start, 11.649 + k * 0.855, 0, -1.592, -k * 1.26)
for x, z in [(1.48, -2.16), (5.74, -2.08), (10.239, -2.007)]:
    turned(x, 0.293, z, [(0, 0.208), (0.026, 0.214), (0.052, 0.026), (1.392, 0.026)], ink)
for x in [2.78, 8.286, 11.294]:
    vase(x, 3.513, -2.096, "708781")
move(0, *raven)
# A reading lamp in the narrow side light and an oak console inside the door.
box(-5.73, 0.716, -0.702, 1.28, 0.97, 0.545, walnut)
box(-5.73, 1.234, -0.702, 1.296, 0.072, 0.571, oak)
box(0.72, 0.668, -3.647, 3, 0.864, 0.566, walnut)
box(0.72, 1.114, -3.647, 3.011, 0.036, 0.587, oak)
vase(1.71, 1.146, -3.603, olive)
for k in range(9):
    box(-0.623 + k * 0.245, 1.594, -4.133, 0.059, 3.131, 0.119, oak)
save("DesignDistrict_Furniture")
for x, z in [(1.48, -2.16), (5.74, -2.08), (10.239, -2.007)]:
    turned(x, 1.699, z, [(0, 0.246), (0.057, 0.236), (0.166, 0.174), (0.235, 0.061), (0.243, 0.037)], "ffe2aa")
for x, h, z in [(3.629, 2.005, -1.687), (6.954, 1.935, -1.37), (11.646, 1.918, -1.601), (7.345, 4.106, -1.238)]:
    rod((x, h, z), (x, h + 0.91, z), 0.009, ink)
    oval(x, h, z, 0.209, 0.211, 0.209, warm)
move(0, *raven)
rod((0.79, 2.266, -1.04), (0.79, 5.122, -1.04), 0.011, bronze)
turned(0.79, 2.165, -1.04, [(0, 0.075), (0.156, 0.305), (0.179, 0.3)], warm)
rod((-5.86, 1.267, -0.618), (-5.564, 2.078, -0.618), 0.062, "ffbe51")
save("DesignDistrict_Led")

# An armchair in the L-shaped planter. Keep the low concrete bed
# parallel to the street, with the approach clear on the building side.
box(4.097, 0.344, 0.328, 2.891, 0.952, 0.439, oak)
box(5.328, 0.147, 1.19, 0.438, 0.698, 1.356, "a99278")
for i in range(16):
    box(2.733 + i * 0.18, 0.327, 0.556, 0.172, 0.962, 0.038, ["b9916e", "ab8969", "b19071"][i % 3])
for i in range(8):
    box(5.56, 0.127, 0.596 + i * 0.17, 0.033, 0.718, 0.164, ["b09677", "a88d75"][i % 2])
box(4.089, 0.825, 0.324, 2.827, 0.028, 0.344, "4d3e2e")
for k in [-1, 1]:
    x = 4.043 + k * 0.551
    for z in [0.721, 1.312]:
        rod((x, -0.139, z), (x, 0.49, z), 0.026, cream)
    rod((x, 0.493, 0.709), (x, 0.493, 1.346), 0.026, cream)
cushion(4.051, 0.275, 1.045, 0.53, 0.114, 0.371, "717855")
cushion(4.051, 0.53, 0.741, 0.532, 0.261, 0.097, "798061")
box(-1.971, 0.118, 3.995, 12.85, 0.565, 0.969, "938574")
box(-1.971, 0.411, 3.995, 12.944, 0.074, 1.012, "b9ab99")
box(-1.971, 0.458, 3.995, 12.704, 0.043, 0.818, "594c35")
for j in range(2):
    for i in range(27):
        x = -8.037 + i * 0.465
        oval(
            x + rng.uniform(-0.067, 0.068),
            0.529 - 0.0114 * x,
            3.818 + j * 0.329 + rng.uniform(-0.062, 0.062),
            0.321,
            rng.uniform(0.122, 0.24),
            0.246,
            rng.choice(["586536", "6a7337", "435332", "7f884c", "58613a"]),
            6,
        )
    for k in range(58):
        x, z = rng.uniform(-8.14, 4.04), 3.823 + j * 0.329 + rng.uniform(-0.092, 0.096)
        dx, dz = rng.uniform(-0.141, 0.14), rng.uniform(-0.123, 0.123)
        y = rng.uniform(0.644, 0.798) - x * 0.009
        add(
            [
                (x - 0.068, y - 0.15, z),
                (x, y - 0.134, z + 0.061),
                (x + dx, y, z + dz),
                (x + 0.062, y - 0.154, z),
            ],
            [(0, 1, 2), (1, 3, 2)],
            rng.choice(["737d3c", "849245", "50633c"]),
        )
for x in [3.13, 3.781, 4.764, 5.081]:
    for j in range(11):
        a = j * 2 * pi / 11
        rod(
            (x, 0.835, 0.345),
            (x + 0.216 * cos(a), rng.uniform(1.09, 1.55), 0.345 + 0.186 * sin(a)),
            0.012,
            "918045" if j % 2 else "6c7736",
            5,
        )
for x in [-0.298, 2.061]:
    turned(x, 0.333, 0.423, [(0, 0.127), (0.088, 0.103), (0.185, 0.146), (0.37, 0.198), (0.407, 0.214)], bronze)
    for i in range(6):
        a = i * 2 * pi / 6
        oval(
            x + 0.081 * cos(a),
            0.796,
            0.423 + 0.087 * sin(a),
            0.106,
            0.108 + 0.23 * rng.random(),
            0.102,
            "485536",
            7,
        )
save("DesignDistrict_Garden")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/DesignDistrict.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
