"""Reusable Leuven shopping street elevations. Facades look down +Z.
One bay spans 2.5 by 3.4 metres. Cornices and bands are one metre long
for continuous runs along each measured street wall. The three INNO
parts are authored in metres, including the two changes of bearing.
"""

from pathlib import Path
import sys
import bpy
from math import sin, cos, pi, hypot, atan2

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from valduc import valduc
from diestsestraat import diest_row
from blender_mesh import add, box, loft, rod, turned, oval, sign, move, vertices, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
stone, light, zinc, sill = "ccbea5", "f2e8d4", "847d74", "696866"
iron, ash, brass = "242928", "443e35", "d7a860"
# The glazing shader picks up this cool blue vertex tint.
glass = "324961"


def strip(x, y, u, v, z, h, d, col):
    box((x + u) * 0.5, (y + v) * 0.5, z, hypot(u - x, v - y), h, d, col, atan2(v - y, u - x))


def arch(x, y, z, r, h, trim, col, n=10):
    pts = []
    for j in range(n + 1):
        a = pi * j / n
        for d in [0, -0.116]:
            for w in [0, trim]:
                pts.append((x + (r + w) * cos(a), y + (h + w) * sin(a), z + d))
    add(
        pts,
        [(k, k + 1, k + 5, k + 4) for k in range(0, n * 4, 4)]
        + [(k, k + 4, k + 6, k + 2) for k in range(0, n * 4, 4)],
        col,
    )


def lightwell(x, y, z, w, h, top=0):
    pts = [(x - w * 0.5, y, z), (x + w * 0.5, y, z)] + [
        (x + w * 0.5 * cos(k * pi / 10), y + h + top * sin(k * pi / 10), z) for k in range(11)
    ]
    if not top:
        pts = [pts[0], pts[1], pts[2], pts[-1]]
    add(pts, [list(range(len(pts)))], glass)


def sash(x, y, z, w, h, frame, div=2, top=0):
    lightwell(x, y, z, w, h, top)
    for k in range(div + 1):
        box(x - w / 2 + w * k / div, y + h * 0.5, z + 0.034, 0.067 if k in [0, div] else 0.047, h, 0.061, frame)
    for d in [0, h * 0.705, h]:
        box(x, y + d, z + 0.043, w, 0.063, 0.078, frame)
    if top:
        arch(x, y + h, z + 0.078, w * 0.5 - 0.053, top - 0.041, 0.06, frame)
        for s in [-1, 1]:
            strip(x, y + h, x + s * w * 0.304, y + h + top * 0.72, z + 0.044, 0.035, 0.048, frame)
    box(x, y - 0.05, z + 0.047, w + 0.186, 0.096, 0.212, light)


def balcony(x, y, z, w, n):
    box(x, y, z + 0.23, w + 0.17, 0.176, 0.758, stone)
    box(x, y + 0.105, z + 0.23, w + 0.211, 0.064, 0.827, light)
    for s in [-1, 1]:
        strip(x + s * w * 0.44, y - 0.357, x + s * w * 0.39, y, z + 0.298, 0.185, 0.316, zinc)
        box(x + s * w * 0.48, y + 0.927, z + 0.31, 0.047, 0.051, 0.556, iron)
        box(x + s * w * 0.48, y + 0.505, z + 0.55, 0.066, 0.893, 0.068, iron)
    for above in [0.228, 0.865, 0.965]:
        box(x, y + above, z + 0.556, w, 0.046, 0.054, iron)
    for k in range(n):
        xx = x + ((k + 0.5) / n - 0.5) * w * 0.945
        box(xx, y + 0.548, z + 0.55, 0.028, 0.647, 0.028, iron)
        box(xx, y + 0.53, z + 0.56, 0.082, 0.084, 0.035, iron, pi * 0.25)


# Plinth and cornice are separate from the wall so their depth does not
# change when a parcel widens. The wall is coloured per address in Three.
box(0, 0.5, 0.036, 1, 1, 0.097, "ffffff")
save("Muur")
for y, z, h, d, c in [
    (-0.153, 0.14, 0.136, 0.256, zinc),
    (-0.064, 0.231, 0.079, 0.322, stone),
    (0.046, 0.27, 0.15, 0.476, light),
    (0.161, 0.285, 0.097, 0.509, sill),
]:
    box(0, y, z, 1, h, d, c)
save("Kroonlijst")
box(0, 0.045, 0.112, 1, 0.123, 0.135, stone)
box(0, 0.136, 0.162, 1, 0.055, 0.184, light)
save("Speklaag")
box(0, 0.017, 0.155, 1, 0.117, 0.23, sill)
box(0, -0.075, 0.165, 1, 0.09, 0.19, stone)
save("Dorpel")
box(0, 0.5, 0.113, 0.226, 1, 0.116, stone)
for j in range(5):
    box(0, 0.118 + j * 0.197, 0.134, 0.324, 0.064, 0.136, light)
save("Hoeksteen")
box(0, 0.5, 0.101, 0.136, 1, 0.087, zinc)
box(0, 0.5, 0.129, 0.068, 1, 0.084, iron)
save("Afvoer")

# Brick terraces with white stone bands and dark timber frames.
sash(0, 0.531, 0.128, 1.485, 2.184, ash)
for s in [-1, 1]:
    box(s * 0.793, 1.62, 0.144, 0.098, 2.321, 0.14, stone)
    box(s * 0.821, 2.644, 0.18, 0.211, 0.246, 0.197, light)
    box(s * 0.674, 0.389, 0.211, 0.179, 0.17, 0.211, stone)
box(0, 2.823, 0.197, 1.863, 0.186, 0.234, light)
box(0, 2.967, 0.209, 1.94, 0.087, 0.266, stone)
box(0, 2.841, 0.245, 0.224, 0.353, 0.206, stone)
save("Kruiskozijn")

# Segmental caps of differing rise, keystones and fanlights.
for name, width, rise, material in [
    ("Boog", 1.58, 0.386, light),
    ("Pleister", 1.227, 0.557, iron),
    ("Getoogd", 1.35, 0.174, ash),
]:
    spring = 2.84 - rise
    sash(0, 0.481, 0.133, width, spring - 0.481, material, 2, rise)
    for s in [-1, 1]:
        box(
            s * (width / 2 + 0.065),
            (0.481 + spring) / 2,
            0.18,
            0.139,
            spring - 0.481,
            0.185,
            stone if name != "Getoogd" else "974932",
        )
        box(s * (width / 2 + 0.048), spring, 0.222, 0.208, 0.135, 0.229, light)
    arch(0, spring, 0.269, width / 2, rise, 0.162, stone if name != "Getoogd" else "9a513c")
    if name == "Boog":
        arch(0, spring, 0.288, width / 2 + 0.155, rise + 0.155, 0.047, light)
        for s in [-1, 1]:
            strip(s * 0.685, 2.747, s * 0.785, 2.924, 0.283, 0.126, 0.112, light)
        for s in [-1, 0, 1]:
            box(0.508 * s, 3.201, 0.196, 0.137, 0.129, 0.145, stone, pi / 4)
    if name != "Getoogd":
        box(0, 2.912, 0.288, 0.199, 0.282, 0.112, light)
    save(name)
sash(0, 0.644, 0.144, 1.352, 2.119, light)
box(0, 2.841, 0.175, 1.654, 0.111, 0.129, sill)
save("Raam")
sash(0, 0.521, 0.146, 2.301, 2.301, iron, 3)
box(0, 2.931, 0.162, 2.471, 0.221, 0.184, sill)
save("Lint")
sash(0, 0.356, 0.169, 2.412, 2.723, "3d434a", 3)
box(0, 0.183, 0.199, 2.51, 0.283, 0.191, "797873")
save("Galerij")
balcony(0, 0.326, 0.219, 1.765, 9)
save("Balkon")
# Three-sided timber bay window with a corbelled stone sill.
for x, z, w, a in [(0, 0.845, 1.587, 0), (-0.986, 0.522, 0.762, -1.021), (0.986, 0.522, 0.762, 1.021)]:
    base = len(vertices)
    box(0, 1.732, -0.252, w, 3.33, 0.532, light)
    sash(0, 0.473, 0.048, w - 0.089, 2.27, ash, 3 if x == 0 else 1)
    for y in [0.229, 2.993, 3.207]:
        box(0, y, 0.07, w + 0.108, 0.113, 0.252, stone)
    box(0, 3.347, 0.115, w + 0.159, 0.091, 0.314, sill)
    move(base, x, 0, z, a)
box(0, 0.11, 0.463, 1.873, 0.23, 0.796, stone)
box(0, 3.32, 0.481, 1.885, 0.163, 0.907, zinc)
for x in [-0.624, 0.624]:
    strip(x - 0.027, -0.25, x, 0.15, 0.436, 0.234, 0.569, sill)
save("Erker")

# Stepped attic and a second rounded pediment with lateral scroll blocks.
for stepped in [True, False]:
    for s in [-1, 1]:
        for j in range(3):
            x = s * (0.807 + j * 0.513)
            y = (2.142 - j * 0.521) if stepped else 1.64 - j * 0.603
            box(x, y * 0.5, -0.182, 0.537, y, 0.529, "a05540")
            box(x, y + 0.076, -0.131, 0.592, 0.142, 0.64, light)
        if not stepped:
            strip(s * 0.682, 2.29, s * 1.989, 0.415, 0.117, 0.222, 0.446, stone)
            oval(s * 1.515, 1.223, 0.118, 0.217, 0.227, 0.216, stone, 7)
        box(s * 0.553, 1.288, 0.191, 0.188, 2.257, 0.137, light)
    box(0, 1.229, -0.173, 1.156, 2.561, 0.485, "aa5438")
    if stepped:
        box(0, 2.574, -0.168, 1.34, 0.154, 0.781, light)
    else:
        arch(0, 2.241, 0.22, 0.59, 0.49, 0.212, light)
        oval(0, 2.871, 0.01, 0.139, 0.148, 0.156, zinc, 8)
    sash(0, 0.628, 0.116, 0.807, 1.165, ash)
    arch(0, 1.893, 0.232, 0.404, 0.217, 0.113, light)
    save("Trapgevel" if stepped else "Klokgevel")

box(0, 0.841, -0.731, 1.342, 1.612, 1.663, stone)
sash(0, 0.185, 0.152, 0.912, 1.261, light)
arch(0, 1.538, 0.222, 0.633, 0.367, 0.12, light)
box(0, 1.577, -0.667, 1.526, 0.124, 1.99, sill)
save("Dakkapel")
# Entry and street windows on parcels without a mapped commercial display.
box(0, 1.473, 0.119, 2.49, 3.82, 0.129, "bbafa0")
box(0, 0.128, 0.197, 2.502, 0.639, 0.126, sill)
box(0, 1.557, 0.224, 1.564, 3.161, 0.107, stone)
box(0, 1.452, 0.309, 1.293, 2.93, 0.077, "3b433e")
sash(0, 2.397, 0.374, 1.195, 0.454, ash)
for s in [-1, 1]:
    box(s * 0.29, 1.26, 0.388, 0.458, 1.908, 0.077, "536253")
box(0.436, 1.041, 0.46, 0.033, 0.325, 0.043, brass)
box(0, 0.723, 0.458, 0.391, 0.052, 0.044, brass)
save("Huisdeur")
box(0, 1.486, 0.115, 2.51, 3.84, 0.151, "bcae99")
box(0, 0.13, 0.225, 2.501, 0.608, 0.136, sill)
sash(0, 0.649, 0.214, 1.891, 2.253, iron, 3)
box(0, 3.015, 0.214, 2.098, 0.159, 0.178, light)
save("Beneden")


# INNO. Red ceramic panels with fine dark reveals, opal upper glazing,
# warm display cases and two black signs projecting into Diestsestraat.
for name, width, count in [("InnoWest", 7.62, 1), ("InnoEntrance", 13.417, 2), ("InnoEast", 11.319, 2)]:
    brick = "a4523c"
    box(0, 6.356, -0.081, width + 0.021, 13.668, 0.31, brick)
    box(0, 0.064, 0.149, width, 0.615, 0.184, sill)
    box(0, 4.117, 0.231, width, 0.184, 0.593, "523530")
    box(0, 13.189, 0.202, width, 0.139, 0.419, "514643")
    for j in range(31):
        box(0, 0.212 + j * 0.425, 0.086, width, 0.019, 0.016, "472c24")
    cols = round(width / 0.865)
    for i in range(cols):
        box((i / cols - 0.5) * width, 6.655, 0.089, 0.018, 13.268, 0.021, "472c24")
    for j in range(count):
        size = width / count
        x = (j - (count - 1) * 0.5) * size
        w = size - 1.024
        for y in [4.739, 9.045]:
            box(x, y + 1.654, 0.119, w + 0.091, 3.396, 0.101, "573b30")
            for u in [-1, 0, 1]:
                for v in [-1, 0, 1]:
                    box(
                        x + u * w / 3,
                        y + 1.654 + v * 1.099,
                        0.185,
                        w / 3 - 0.033,
                        1.072,
                        0.061,
                        ["c2c7c7", "aeb5b6", "cbd1d2"][(u + v + j + 3) % 3],
                    )
    # Two shop bays below the single broad bank of west-facing windows.
    cases = 2
    for j in range(cases):
        w = width / cases - 1.14
        x = (j - (cases - 1) / 2) * width / cases
        entry = name == "InnoEntrance" and j == 0
        box(x, 2.088, 0.131, w + 0.199, 3.937, 0.154, iron)
        if name == "InnoEast" and j == 1:
            # The last bay before Pearle serves the building. A dark
            # recessed pair of leaves under three frosted transoms.
            box(x, 1.98, 0.226, w, 3.98, 0.059, "191d21")
            for u in (-1, 0, 1):
                box(x + u * w / 3, 3.49, 0.266, w / 3 - 0.087, 0.829, 0.055, "869194")
                box(x + u * w / 3, 1.51, 0.267, w / 3 - 0.041, 2.905, 0.063, "303238")
            for s in (-1, 1):
                box(x + s * (w / 2 - 0.025), 1.98, 0.441, 0.093, 4.003, 0.474, iron)
                u = x + w / 6 + s * 0.103
                box(u, 1.227, 0.397, 0.035, 0.514, 0.035, brass)
                for y in (0.984, 1.471):
                    box(u, y, 0.349, 0.035, 0.035, 0.112, brass)
            box(x - w / 3, 1.71, 0.311, 0.395, 0.228, 0.022, "19795d")
            sign("→", x - w / 3, 1.71, 0.325, 0.236, 0.106, light)
            continue
        box(x, 2.092, 0.228, w, 3.773, 0.059, "745441")
        for u in range(9):
            off = x + (u - 4) * w * 0.106
            box(off, 3.703, 0.321, 0.301, 0.104, 0.094, "ffe5aa")
            if entry:
                continue
            for y in [0.483, 0.954, 1.429]:
                box(off, y, 0.325, 0.44, 0.066, 0.288, "be8c59")
                for q in range(3):
                    col = ["f6db95", "cd996f", "eac18a", "e2bdb2", "ac5540"][(q + u + j) % 5]
                    box(off + 0.129 * (q - 1), y + 0.192, 0.313, 0.104, 0.291, 0.124, col)
        if entry:
            box(x, 0.056, 0.405, w, 0.112, 0.593, ash)
            box(x, 2.874, 0.267, w, 0.576, 0.033, "e8c794")
            for s in (-1, 1):
                rack = x + s * w * 0.361
                box(rack, 1.316, 0.286, 1.156, 2.349, 0.046, "3d322c")
                for row in range(4):
                    y = 0.357 + row * 0.554
                    box(rack, y, 0.364, 1.155, 0.054, 0.154, "daa573")
                    for k in range(6):
                        col = ("aca29c", "802d40", "fbe6c7", "bb9159")[(row + k) % 4]
                        box(rack + (k - 2.5) * 0.176, y + 0.149, 0.347, 0.134, 0.22, 0.067, col)
                box(x + s * w / 8, 1.158, 0.714, w / 4 - 0.192, 0.044, 0.046, brass)
                for k in (0.115, w / 4 - 0.115):
                    box(x + s * k, 1.158, 0.681, 0.037, 0.045, 0.085, brass)
            box(x, 4.413, 0.519, w + 0.621, 1.173, 0.484, "2f2c30")
            sign("INNO", x, 4.518, 0.77, 2.11, 0.531, "fffae8")
            sign("LEUVEN", x, 4.021, 0.77, 1.065, 0.117, "f3dbb6")
        else:
            for u in [-1, 1]:
                xx = x + u * w * 0.259
                cloth = ["3f4a44", "bb6935", "ded6b5", "8f3040", "80758f"][
                    (j + count + u + (3 if name == "InnoEast" else 0)) % 5
                ]
                box(xx, 0.502, 0.402, 0.921, 0.691, 0.416, "846146")
                box(xx, 0.873, 0.402, 0.976, 0.071, 0.433, "eed7a9")
                for side in [-1, 1]:
                    rod((xx + side * 0.083, 1.572, 0.44), (xx + side * 0.104, 0.952, 0.441), 0.053, "debf95")
                    oval(xx + side * 0.104, 0.953, 0.484, 0.063, 0.056, 0.124, "2f2520", 8)
                    rod((xx + side * 0.167, 2.273, 0.462), (xx + side * 0.283, 1.967, 0.459), 0.071, cloth)
                    rod((xx + side * 0.283, 1.967, 0.459), (xx + side * 0.245, 1.686, 0.547), 0.048, "dfc296")
                    oval(xx + side * 0.245, 1.655, 0.555, 0.057, 0.086, 0.041, "debf95", 7)
                turned(
                    xx,
                    1.417,
                    0.443,
                    [(0, 0.27), (0.106, 0.256), (0.49, 0.136), (0.721, 0.182), (0.868, 0.204), (0.916, 0.096)],
                    cloth,
                    12,
                )
                turned(xx, 1.887, 0.443, [(0, 0.148), (0.047, 0.154)], "5b422c", 12)
                box(xx, 1.913, 0.596, 0.07, 0.044, 0.032, brass)
                rod((xx, 2.32, 0.443), (xx, 2.467, 0.443), 0.072, "d6b283")
                oval(xx, 2.529, 0.443, 0.126, 0.164, 0.119, "eac79f", 10)
                if u > 0:
                    turned(
                        xx, 2.601, 0.443, [(0, 0.21), (0.03, 0.213), (0.055, 0.122), (0.14, 0.099)], "b4814c", 12
                    )
            box(x, 0.183, 0.433, w, 0.247, 0.454, iron)
            if name != "InnoEast":
                box(x, 2.112, 0.554, 1.147, 1.616, 0.037, "d82934")
                sign("LAST DEALS", x, 2.656, 0.579, 1.014, 0.165, "ffe97b")
                oval(x, 1.973, 0.581, 0.499, 0.499, 0.024, "c4e79a", 16)
                sign("-50%" if j else "-40%", x, 1.976, 0.611, 0.833, 0.244, iron)
        for u in (range(5) if entry else (0, 4)):
            box(x + (u - 2) * w * 0.25, 2.037, 0.569, 0.061, 4.084, 0.144, iron)
        box(x, 3.237, 0.595, w, 0.091, 0.151, iron)
    if name != "InnoEntrance":
        side = 1 if name == "InnoWest" else -1
        x = side * width * 0.456
        for y in [4.617, 8.48]:
            box(x, y, 0.76, 0.065, 0.067, 1.371, zinc)
        box(x, 6.556, 0.857, 0.137, 3.813, 1.028, "1c1c23")
        # Typeset the name vertically along the blade, readable on both sides.
        for s in [-1, 1]:
            first = len(vertices)
            sign("INNO", 0, 0, 0, 2.44, 0.582, "eaece8")
            for k in range(first, len(vertices)):
                u, v, h = vertices[k]
                vertices[k] = (-h, v, u)
            move(first, x + s * 0.071, 6.608, 0.847, s * pi * 0.5)
    save(name)
    for j in range(cases):
        if name == "InnoEast" and j == 1:
            continue
        w = width / cases - 1.14
        x = (j - (cases - 1) / 2) * width / cases
        add(
            [
                (x - w / 2, 0.346, 0.668),
                (x + w / 2, 0.346, 0.668),
                (x + w / 2, 4.027, 0.668),
                (x - w / 2, 4.027, 0.668),
            ],
            [(0, 1, 2, 3)],
            "b2d8e6",
        )
    save(name + "Glas")

# An original fitting suite behind the Diestsestraat entrance.
# A velvet drape hangs inside the oak reveal above a worn wool rug.
oak, nut, milk = "aa704a", "79432f", "ffefd0"
box(0, 1.94, -1.499, 12, 4.12, 0.14, "dac8ac")
box(0, -0.078, 1.9, 12, 0.1, 7.1, ash)
box(0, 3.98, 1.9, 12, 0.1, 7.1, milk)
for i in range(-7, 8):
    for j in range(9):
        box(0.8 * i, -0.029, j * 0.8 - 1.11, 0.796, 0.038, 0.796, ["dac2a7", "e0c9b0", "e4cfb8"][(i + j * j) % 3])
for y, r, col in [
    (-0.009, 0.954, nut),
    (-0.007, 0.945, "cf9654"),
    (-0.005, 0.9, "864036"),
    (-0.003, 0.873, "ecb178"),
    (-0.001, 0.865, "ad503e"),
]:
    turned(0, y, 0, [(-0.002, r), (0, r)], col, 64)
for s in [-1, 1]:
    box(s * 5.9, 1.94, 1.9, 0.12, 4.14, 7.1, nut)
    box(3.43 * s, 0.073, -1.38, 4.91, 0.163, 0.108, nut)
    for i in range(8):
        box(s * (0.966 + i * 0.044), 1.893, -1.31, 0.04, 4.06, 0.22, oak if i % 2 else "b77f52")
    box(s * 0.917, 1.09, -1.261, 0.045, 2.207, 0.182, brass)
    box(s * 0.918, 1.087, -1.153, 0.019, 2.17, 0.038, "fffed8")
    box(s * 1.365, 1.092, -1.36, 0.017, 2.18, 0.122, brass)
    for y in [0.05, 2.14]:
        box(s * 2.115, y, -1.114, 1.422, 0.071, 0.602, oak)
        box(s * 2.115, y - 0.042, -0.878, 1.387, 0.018, 0.021, milk)
    box(s * 2.843, 1.071, -1.097, 0.049, 2.18, 0.638, nut)
box(0, 3.054, -1.331, 1.856, 1.8, 0.294, "443328")
box(0, 2.178, -1.146, 1.844, 0.056, 0.055, brass)
sign("INNO", 0, 2.366, -1.171, 0.623, 0.144, milk)
rod((-0.94, 2.094, -1.183), (0.94, 2.094, -1.183), 0.022, brass)
for k in range(24):
    x = (k - 11.5) * 0.074
    if k % 2:
        turned(x, 2.05, -1.188, [(0, 0.017), (0.054, 0.017)], brass, 8)
    # Deep folds catch the two lamps in the jambs.
    a = 0.025 * sin(k * 0.58)
    loft(
        [
            (x + a, 0.034 + 0.008 * cos(k), -1.2, 0.063, 0.071),
            (x + a, 0.127, -1.192, 0.066, 0.089),
            (x - a * 0.6, 1.71, -1.231, 0.057, 0.058),
            (x, 2.056, -1.22, 0.04, 0.044),
        ],
        "224741" if k % 2 else "173934",
        12,
    )

# Hanging jackets on the left. The hooks sit on a continuous brass rail.
rod((-2.84, 1.86, -1.05), (-1.32, 1.86, -1.05), 0.019, brass)
for i, col in enumerate(
    ["27383d", "304951", "ca833e", "eee5d3", "cac2a8", "75323c", "9d3e4b", "26414a", "223448", "243345"]
):
    x = -2.652 + i * 0.126
    start = len(vertices)
    rod((0, 1.682, 0), (0, 1.866, 0), 0.009, brass)
    for s in (-1, 1):
        rod((0, 1.749, 0), (s * 0.232, 1.61, 0), 0.021, oak)
        rod((s * 0.19, 1.563, 0), (s * 0.229, 0.874 + (i % 3) * 0.033, 0.05), 0.069, col, 12)
    loft(
        [
            (0, 0.761 + 0.042 * (i % 3), 0, 0.237, 0.076),
            (0, 1.413, 0, 0.199, 0.063),
            (0, 1.556, 0, 0.243, 0.069),
            (0, 1.666, 0, 0.123, 0.051),
            (0, 1.732, 0, 0.094, 0.042),
        ],
        col,
        12,
    )
    move(start, x, 0, -1.049, 0.996)
# Folded knitwear and paper bags opposite the rail.
for j in range(4):
    y = 0.526 * (j + 1)
    box(2.104, y, -1.127, 1.452, 0.039, 0.612, oak)
    for i in range(3):
        x = 1.648 + i * 0.447
        if j == 2:
            box(x, 1.298, -1.081, 0.333, 0.359, 0.132, iron)
            sign("INNO", x, 1.292, -1.01, 0.185, 0.041, milk)
            arch(x, 1.462, -1.052, 0.068, 0.074, 0.009, "ddd5c1")
        else:
            for n in range(3 + i % 2):
                box(
                    x + 0.011 * cos(2 * n),
                    y - 0.453 + 0.086 * n,
                    -1.047,
                    0.357,
                    0.084,
                    0.359,
                    ["993f4b", "273e49", "b19b7c", "6f332f", "ece5d1", "616d52"][(2 * j + i + n // 3) % 6],
                )
for x in [-3.88, 3.88]:
    for k in range(6):
        box(x, 0.375 + k * 0.408, -1.202, 1.997, 0.059, 0.438, oak)
    for i in range(24):
        box(
            x + 0.374 * (i % 5 - 2),
            0.498 + 0.408 * (i // 5),
            -1.16,
            0.33,
            0.173,
            0.284,
            ["efdebf", "ca9564", "6a4135"][i % 3],
        )
for x, z in [(-1.53, -0.278), (1.142, -0.48)]:
    turned(x, 0, z, [(0.002, 0.274), (0.043, 0.278), (0.052, 0.274)], brass, 36)
    turned(
        x,
        0,
        z,
        [
            (0.052, 0.274),
            (0.072, 0.289),
            (0.378, 0.289),
            (0.396, 0.284),
            (0.401, 0.29),
            (0.438, 0.271),
            (0.447, 0.202),
        ],
        "cf8542",
        36,
    )
save("Paskamer")

valduc()
diest_row()

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Winkelstraten.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
