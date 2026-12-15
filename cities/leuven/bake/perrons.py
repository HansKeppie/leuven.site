"""Station modules, in metres. +X follows the train towards Heverlee.
One copy per linked mesh is exported with separate transforms for the
instanced bays, furniture, station signs and rolling stock.
"""

import sys
from pathlib import Path
from math import sin, cos, pi, tau, atan2, hypot
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from heverlee import build_approach
from blender_mesh import add, box, rod, turned, oval, loft, move, vertices, save, sign

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
ivory, stone, shell, shade = "efeadb", "d2ccbb", "bdb7aa", "948f85"
slate, zinc, lead, sill, gold = "394558", "a19d92", "35373b", "666b6e", "dca957"
walnut, bronze, glass = "79442c", "463126", "40515a"


def building(name):
    group = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(group)
    return group


def copies(name, coords):
    save(name)
    src = bpy.data.objects[name]
    for i, (x, y, z, angle) in enumerate(coords):
        obj = src if i == 0 else src.copy()
        if i:
            bpy.context.collection.objects.link(obj)
        obj.parent = parent
        obj.location = x, -z, y
        obj.rotation_euler.z = angle


def link(name, x=0, y=0, z=0, a=0):
    copies(name, [(x, y, z, a)])


def line(x, y, a, b, z, w, d, col):
    box((x + a) / 2, (y + b) / 2, z, hypot(a - x, b - y), w, d, col, atan2(b - y, a - x))


def fan(x, y, z, r, h, c, count=14):
    pts = [(x + r * cos(i * pi / count), y + h * sin(i * pi / count), z) for i in range(count + 1)]
    add(pts, [list(range(count + 1))], c)


def band(x, y, z, r, h, w, c, depth=0.07, n=12):
    pts = []
    for i in range(n + 1):
        for v in (0, -depth):
            for delta in (0, w):
                pts.append((x + (r + delta) * cos(i * pi / n), y + (h + delta) * sin(i * pi / n), z + v))
    add(
        pts,
        [(k + a, k + b, k + b + 4, k + a + 4) for k in range(0, n * 4, 4) for a, b in [(0, 1), (1, 3), (2, 0)]],
        c,
    )


sky, enamel, night, black = "71919f", "09457d", "142b43", "171c26"
cool, metal, white, cream, sun = "8c9ca3", "4d6069", "ebede9", "fffcec", "ffc335"
cement, tile, iron, signal = "aaa9a1", "d1cfc7", "353e45", "e73431"


def seats():
    for k in range(5):
        x = (k - 2) * 0.57
        box(x, 0.465, 0, 0.554, 0.061, 0.477, cool)
        box(x, 0.672, -0.227, 0.554, 0.454, 0.07, cool)
        for h in range(4):
            box(x, 0.564 + h * 0.088, -0.187, 0.451, 0.026, 0.008, metal)
        for s in [-1, 1]:
            rod((x + s * 0.272, 0.491, 0.179), (x + s * 0.272, 0.674, 0.103), 0.017, iron)
            rod((x + s * 0.272, 0.674, 0.103), (x + s * 0.272, 0.674, -0.251), 0.017, iron)
    for x in [-1, 1]:
        box(x, 0.247, 0, 0.087, 0.494, 0.098, iron)
        box(x, 0.026, 0, 0.113, 0.052, 0.548, metal)
    box(0, 0.381, 0, 2.64, 0.077, 0.102, iron)


def place_board(name):
    for x in [-1.46, 1.46]:
        box(x, 1.31, 0, 0.083, 2.62, 0.107, metal)
        box(x, 0.121, 0, 0.193, 0.242, 0.195, iron)
    box(0, 2.221, 0, 3.407, 0.808, 0.142, cream)
    box(0, 2.221, 0, 3.327, 0.728, 0.16, enamel)
    sign(name, 0, 2.216, 0.084, 2.231 if name == "Heverlee" else 1.905, 0.379, white)
    sign(name, 0, 2.216, -0.084, 2.231 if name == "Heverlee" else 1.905, 0.379, white, pi)


def platform(w):
    # Pavers, coping and two distinct bands along the platform edges.
    box(0, -0.653, 0, 9.998, 1.205, w, cement)
    box(0, -0.054, 0, 9.998, 0.108, w, tile)
    for i in range(-9, 10):
        box(i * 0.5, 0.002, 0, 0.011, 0.003, w - 0.181, cement)
    for s in [-1, 1]:
        d = (w * 0.5 - 0.227) * s
        box(0, 0.006, d, 9.995, 0.025, 0.423, stone)
        box(0, 0.011, d - 0.421 * s, 10, 0.017, 0.217, cream)
        box(0, 0.015, d - 0.611 * s, 10, 0.01, 0.063, sun)
        box(0, -0.221, d + 0.182 * s, 9.987, 0.171, 0.114, shade)
        for i in range(6):
            box(0, 0.022, d + s * 0.052 * (i - 2.5), 9.98, 0.011, 0.024, "bfb9ab")


parent = building("Leuven")
# A 5 x 5 grid of scalloped vaults. Two curved lattice girders rise
# towards each other across every open strip of roof glazing.
pitch = 14.32


def arch(x, z):
    return 7.59 + 6.406 * (1 - (x / 20) ** 2) + 1.285 * (1 - (z / 7.16) ** 2)


bays = [(x, 0, -2.11 - k * pitch, 0) for x in [-80, -40, 0, 40, 80] for k in range(5)]
for i in range(28):
    a = 40 * i / 28 - 20
    b = 40 * (i + 1) / 28 - 20
    for j in range(10):
        c = j * 1.14 - 5.7
        d = c + 1.141
        pts = [(x, arch(x, z), z) for x, z in [(a, c), (b, c), (b, d), (a, d)]]
        add(pts, [(0, 1, 2, 3)], "e5e6db" if j not in [0, 9] else "c3cdc9")
        rod(pts[0], pts[1], 0.039, stone, 5)
    for side in [-1, 1]:
        z = side * 5.7
        other = side * pitch / 2
        e = (a, arch(a, z), z)
        f = (a, arch(a, other) - 0.774, other)
        g = (b, arch(b, z), z)
        h = (b, arch(b, other) - 0.774, other)
        rod(e, g, 0.098, metal, 7)
        rod(f, h, 0.097, cool, 7)
        rod(e, f, 0.052, white, 6)
        rod(e, h, 0.043, stone, 6)
        rod(e, (a, arch(a, other), other), 0.044, metal, 5)
        rod(f, (a, arch(a, other), other), 0.037, ivory, 5)
        if i % 2 == 0:
            rod((a, arch(a, -5.7), -5.7), (a, arch(a, 5.7), 5.7), 0.048, white, 5)
    if i in (0, 27):
        for j in range(12):
            z = -5.7 + j * 0.95
            rod((a, arch(a, z), z), (a, arch(a, z + 0.95), z + 0.95), 0.085, metal)
copies("Gewelf", bays)
for side in [-1, 1]:
    for v in [-1, 1]:
        rod((side * 0.391, 5.12, v * 0.325), (side * 3.122, 8.741, v * 0.494), 0.092, metal)
        rod((side * 0.035, 0.451, v * 0.24), (side * 0.397, 5.211, v * 0.318), 0.105, cool)
    rod((side * 0.18, 4, 0), (side * 2.7, 8.421, 0), 0.081, stone)
box(0, 1.161, 0, 1.09, 2.324, 0.845, shade)
for y in [2.41, 4.63, 5.12, 6.11, 7.23]:
    box(0, y, 0, 1.229, 0.136, 0.799, metal)
for side in [-1, 1]:
    box(0, 5.914, side * 0.682, 1.456, 0.197, 0.353, cream)
copies("Vakwerk", [(x, 0, 5.91 - k * pitch, 0) for x in range(-100, 101, 40) for k in range(6)])
platform(6.684)
copies("Perron", [(u, 0.742, 5.247 - k * pitch, 0) for u in range(-95, 96, 10) for k in range(5)])
seats()
copies("Bank", [(u, 0.742, 5.937 - k * pitch, pi) for u in range(-80, 82, 40) for k in range(5)])
place_board("Leuven")
copies("Stationsbord", [(u, 0.742, 6.225 - k * pitch, -pi / 2) for u in [-60, -20, 20, 60] for k in range(5)])
for k in range(1, 10):
    box(0, 3.99, 0, 1.171, 1.143, 0.164, enamel)
    for x in [-0.382, 0.382]:
        rod((x, 4.427, 0), (x, 6.161, 0), 0.026, metal)
    for s in [-1, 1]:
        if k == 1:
            line(-s * 0.166, 4.157, s * 0.026, 4.287, s * 0.092, 0.093, 0.017, white)
            box(s * 0.039, 3.966, s * 0.092, 0.118, 0.709, 0.017, white)
            box(0, 3.624, s * 0.092, 0.391, 0.078, 0.017, white)
        else:
            sign(str(k), 0, 3.971, s * 0.089, 0.455, 0.731, white, pi if s < 0 else 0)
    copies(
        "Spoor" + str(k),
        [(u, 0, 3.249 - (k // 2) * pitch + (3.814 if k % 2 == 0 else 0), pi / 2) for u in range(-84, 89, 40)],
    )
for x in [-60, -20, 20, 60]:
    box(x, 6.225, -29.741, 0.223, 0.359, 71.911, metal)
    for s in [-1, 1]:
        rod((x, 7.45, 6.41), (x + s * 3.93, 6.332, 6.41), 0.066, metal)
for k in range(5):
    box(0, 6.119, 5.985 - k * pitch, 201, 0.293, 0.276, metal)
    for s in [-1, 1]:
        box(0, 6.044, 5.985 - k * pitch + s * 0.217, 200, 0.081, 0.235, cream)
    for z in [0, -3.81]:
        rod((-100, 5.68, z - k * pitch), (100, 5.68, z - k * pitch), 0.027, iron)
link("Bovenleiding")
# Two open stairwells with turquoise glass and stainless balustrades.
for s in [-1, 1]:
    box(0, 0.535, s * 1.684, 12.12, 1.07, 0.066, "438787")
    for x in range(-6, 7, 2):
        box(x, 0.58, s * 1.682, 0.066, 1.157, 0.092, metal)
    rod((-6.18, 1.172, s * 1.682), (6.18, 1.172, s * 1.682), 0.054, white)
box(0, 0.012, 0, 11.947, 0.029, 3.311, night)
for j in range(22):
    box(-5.663 + 0.262 * j, 0.029, 0, 0.056, 0.018, 3.263, shade)
copies("Trap", [(x, 0.742, 5.23 - k * pitch, 0) for k in range(1, 5) for x in [-36, 37]])
# High glazed walls across the station's long edges.
for j in range(30):
    x = -20 + j * 4 / 3
    h = arch(x, 6.921) - 0.87
    box(x, h * 0.5 + 0.71, 0, 0.064, h, 0.091, metal)
    if j % 2 == 0:
        rod((x, 0.731, 0), (x + 2.667, h + 0.65, 0), 0.038, cool)
for h in [1.32, 3.54, 5.86]:
    box(0, h, 0, 40, 0.082, 0.14, metal)
copies("Vliesgevel", [(x, 0, -66.15, 0) for x in range(-80, 81, 40)])


# The rear of the pavilions alongside the boarding platform.
box(0, 3.584, 0, 4.359, 6.17, 0.832, stone)
box(0, 0.761, 0.332, 4.373, 1.312, 0.478, shade)
for y, h, depth in [(1.463, 0.124, 0.165), (4.92, 0.17, 0.14), (5.439, 0.324, 0.19), (6.401, 0.3, 0.332)]:
    box(0, y, 0.442, 4.371, h, depth, shell)
for x in [-1.719, 1.719]:
    box(x, 3.127, 0.551, 0.277, 4.359, 0.241, ivory)
    for y in [1.341, 1.696, 4.877, 5.041]:
        box(x, y, 0.609, 0.431, 0.129, 0.288, shell)
for s in [-1, 1]:
    box(s * 0.644, 2.822, 0.477, 1.274, 3.98, 0.202, "782c23")
    box(s * 0.644, 2.901, 0.586, 1.077, 2.238, 0.062, "263b42")
    box(s * 0.644, 4.412, 0.582, 1.094, 0.455, 0.066, "3b5155")
    for x in [0.468, 0.836]:
        box(s * x, 2.91, 0.626, 0.042, 2.224, 0.038, "995541")
    for y in [2.431, 3.391]:
        box(s * 0.644, y, 0.626, 1.06, 0.049, 0.044, "995541")
    box(s * 0.644, 1.34, 0.607, 1.043, 0.681, 0.052, "923831")
    box(s * 0.118, 2.028, 0.667, 0.038, 0.45, 0.042, gold)
box(0, 5.954, 0.551, 3.381, 0.293, 0.341, lead)
box(0, 5.887, 0.739, 3.143, 0.106, 0.064, cream)
copies("Loketten", [(x * 4.371 - 1.6, 0, 8.627, pi) for x in range(-9, 10)])
for x in [-8.75, 8.75]:
    box(x, 9.394, 8.786, 0.842, 6.243, 1.344, shell)
box(0, 8.574, 8.97, 18.652, 6.14, 1.088, stone)
for x in [-6, -3, 0, 3, 6]:
    box(x, 8.719, 8.326, 2.15, 3.591, 0.257, bronze)
    box(x, 8.719, 8.161, 1.953, 3.387, 0.121, glass)
    for s in [-1, 0, 1]:
        box(x + s * 0.544, 8.711, 8.071, 0.066, 3.378, 0.071, bronze)
        box(x, 8.721 + s * 0.832, 8.071, 1.928, 0.052, 0.082, bronze)
box(0, 11.551, 8.201, 19.5, 0.52, 1.347, shade)
link("Achtergevel", -1.6)
# Glazed skylights, public clocks and the way out.
rod((0, 0, -0.153), (0, 0, 0.153), 0.692, night, 40)
rod((0, 0, -0.158), (0, 0, 0.158), 0.618, white, 40)
for s in [-1, 1]:
    for j in range(60):
        a = j * tau / 60
        box(
            0.55 * cos(a),
            0.55 * sin(a),
            s * 0.166,
            0.114 if j % 5 == 0 else 0.058,
            0.033 if j % 5 == 0 else 0.013,
            0.013,
            night,
            a,
        )
box(0, 1.224, 0, 0.081, 1.331, 0.089, metal)
copies("Stationsklok", [(x, 4.188, 4.317, pi / 2) for x in [-30, 30]])
for name, r in [("Uurwijzer", 0.33), ("Minuutwijzer", 0.497)]:
    box(0, r * 0.409, 0, 0.053, r * 1.243, 0.023, night)
    rod((0, 0, -0.021), (0, 0, 0.021), 0.061, night, 12)
    link(name)
box(0, 0, 0, 3.864, 0.684, 0.173, night)
box(-1.591, 0, 0.1, 0.521, 0.491, 0.03, enamel)
sign("B", -1.591, 0, 0.122, 0.247, 0.302, white)
sign("Uitgang", -0.46, 0.028, 0.104, 1.302, 0.253, white)
sign("Exit", 0.691, 0.007, 0.102, 0.626, 0.171, sun)
line(1.171, 0, 1.673, 0, 0.102, 0.056, 0.042, white)
for s in [-1, 1]:
    line(1.492, 0.15 * s, 1.677, 0, 0.102, 0.056, 0.042, white)
copies("Uitgang", [(x, 4.763, 5.426, a) for x, a in [(-12, -pi / 2), (12, pi / 2)]])

parent = building("Heverlee")
brick, red, pale, deep = "aa4930", "883e2b", "e7ac6e", "203833"


def slate_roof(x, w, h, depth):
    top = h + depth * 0.253
    for s in [-1, 1]:
        a = depth * 0.5 + 0.321
        add(
            [
                (x - w / 2, h, s * depth / 2),
                (x + w / 2, h, s * depth / 2),
                (x + w / 2, top, 0),
                (x - w / 2, top, 0),
            ],
            [(0, 1, 2, 3)],
            red,
        )
        add(
            [
                (x + u, y, z * s)
                for u, y, z in [
                    (-w / 2 - 0.28, h - 0.161, a),
                    (w / 2 + 0.28, h - 0.161, a),
                    (w / 2 + 0.28, top + 0.036, 0),
                    (-w / 2 - 0.28, top + 0.036, 0),
                ]
            ],
            [(0, 1, 2, 3)],
            slate,
        )
        box(x, h - 0.16, s * a, w + 0.651, 0.227, 0.162, stone)
        for k in range(1, int(w / 0.312)):
            u = x - w / 2 + 0.312 * k
            rod((u, h - 0.137, s * a), (u, top + 0.064, 0), 0.014, "5a6472", 4)
        for u in [-w * 0.5, w * 0.5]:
            rod((x + u, h - 0.146, s * a), (x + u, top + 0.112, 0), 0.127, tile)
            add([(x + u, h - 0.118, s * depth / 2), (x + u, h - 0.119, 0), (x + u, top, 0)], [(0, 1, 2)], brick)
        for y in [h - 0.564, h - 0.323]:
            box(x, y, s * (depth / 2 + 0.116), w + 0.198, 0.103, 0.155, pale)
        for j in range(int(w / 0.27)):
            box(
                x - w / 2 + 0.144 + j * 0.27,
                h - 0.79,
                s * (depth / 2 + 0.081),
                0.122,
                0.132,
                0.093,
                pale,
                pi * 0.25,
            )
    box(x, top + 0.06, 0, w + 0.622, 0.123, 0.16, metal)


def arched_window(x, z, door=False):
    box(x, 1.623, z, 1.771, 3.319, 0.182, deep)
    fan(x, 3.254, z + 0.116, 0.892, 0.886, glass)
    band(x, 3.254, z + 0.177, 0.895, 0.891, 0.246, pale)
    for k in range(14):
        a = k * pi / 13
        rod(
            (x + 0.93 * cos(a), 3.254 + 0.93 * sin(a), z + 0.181),
            (x + 1.153 * cos(a), 3.254 + 1.153 * sin(a), z + 0.181),
            0.014,
            red,
            4,
        )
        if k % 2:
            rod((x, 3.254, z + 0.124), (x + 0.87 * cos(a), 3.254 + 0.87 * sin(a), z + 0.124), 0.016, deep, 5)
    for s in [-1, 1]:
        box(x + s * 0.413, 2.184, z + 0.106, 0.674, 1.923, 0.045, glass)
        box(x + s * 0.433, 0.642, z + 0.12, 0.677, 0.814, 0.06, bronze if door else brick)
    box(x, 3.22, z + 0.156, 1.76, 0.152, 0.151, deep)
    if not door:
        box(x, 0.545, z + 0.181, 1.877, 1.024, 0.162, red)
        box(x, 1.102, z + 0.267, 1.917, 0.139, 0.225, stone)
    else:
        box(x + 0.132, 1.181, z + 0.204, 0.036, 0.313, 0.083, gold)
    for s in [-1, 1]:
        box(x + s * 1.044, 2.062, z + 0.064, 0.196, 2.509, 0.083, pale)
        box(x + s * 1.044, 3.254, z + 0.11, 0.214, 0.123, 0.176, stone)


for x, w, h, depth, bays in [
    (0, 10.545, 8.52, 9.282, 3),
    (-13.282, 16.086, 5.47, 9.242, 5),
    (11.463, 12.407, 5.062, 8.245, 3),
]:
    box(x, h / 2 - 0.613, 0, w, h + 1.217, depth, brick)
    box(x, -0.018, 0, w + 0.149, 1.167, depth + 0.154, shade)
    slate_roof(x, w, h, depth)
    for s in [-1, 1]:
        first = len(vertices)
        z = depth / 2
        for y in [3.269, 4.562]:
            box(0, y, z, w, 0.149, 0.192, pale)
        for j in range(bays):
            u = (j - (bays - 1) / 2) * (w - 0.464) / bays
            arched_window(u, z + 0.104, (j == bays // 2 and x <= 0) or (x < 0 and j == 0))
            if h > 8:
                box(u, 6.105, z + 0.053, 1.681, 2.541, 0.135, deep)
                for k in [-1, 1]:
                    box(u + 0.392 * k, 6.109, z + 0.14, 0.663, 2.363, 0.062, glass)
                box(u, 4.777, z + 0.193, 1.926, 0.173, 0.25, stone)
                box(u, 7.387, z + 0.201, 1.97, 0.168, 0.184, pale)
                box(u, 6.839, z + 0.201, 1.72, 0.092, 0.086, deep)
        for j in range(bays + 1):
            u = (j - bays / 2) * (w - 0.464) / bays
            box(u, h * 0.49, z + 0.028, 0.407, h - 0.214, 0.219, red)
            for k in range(1, int(h / 0.594)):
                box(u, k * 0.594, z + 0.125, 0.447, 0.072, 0.088, pale)
        if h > 8:
            for j in [-1, 1]:
                box(j * 3.114, 4.514, z + 0.245, 2.327, 0.532, 0.064, enamel)
                sign("HEVERLEE", j * 3.114, 4.485, z + 0.283, 2.066, 0.258, white)
        move(first, x, 0, 0, 0 if s == 1 else pi)
    if h > 8:
        for i in [-4, 0, 4]:
            box(i, 10.71, -0.165, 0.571, 1.916, 0.485, red)
            box(i, 11.564, -0.165, 0.717, 0.221, 0.651, stone)
    for s in [-1, 1]:
        first = len(vertices)
        if h > 8:
            box(0, 7.234, 0.09, 1.492, 2.239, 0.24, deep)
            box(0, 7.311, 0.242, 1.237, 1.812, 0.082, glass)
            box(0, 5.989, 0.193, 2.672, 0.494, 0.179, enamel)
            sign("Heverlee", 0, 5.984, 0.291, 2.078, 0.292, white)
        else:
            oval(0, h + 0.836, 0.087, 0.646, 0.649, 0.127, pale, 18)
            oval(0, h + 0.836, 0.152, 0.503, 0.51, 0.151, glass, 18)
        move(first, x + s * w / 2, 0, 0, s * pi / 2)
# Riveted iron canopy over the row of arched doors.
for u in [-21, -17.21, -13.37, -9.43, -5.653]:
    box(u, 2.091, -4.934, 0.147, 4.222, 0.191, iron)
    for k in [-1, 1]:
        rod((u, 2.776, -5.012), (u + 0.982 * k, 4.092, -5.012), 0.057, iron)
    rod((u, 2.407, -4.961), (u, 4.113, -7.528), 0.061, iron)
    rod((u, 3.173, -4.952), (u, 4.113, -7.709), 0.037, zinc)
    rod((u, 4.112, -4.717), (u, 4.112, -7.841), 0.078, iron)
for d in [-5.093, -6.315, -7.694]:
    box(-13.271, 4.096, d, 16.16, 0.145, 0.081, iron)
box(-13.271, 4.221, -6.225, 16.19, 0.079, 3.198, "79928e")
link("Stationshuis", -17.75, -0.663, 11.694)
platform(4.834)
copies("PerronTwee", [(x, 0.742, -4.331, 0) for x in range(-35, 46, 10)])
seats()
copies("BankTwee", [(x, 0.742, -5.521, 0) for x in [-25, -6, 32]])
place_board("Heverlee")
copies("NaamTwee", [(x, 0.736, -6.23, 0) for x in [-32, 10, 39]])
for k in range(6):
    x = -38 + 5.23 * k
    box(x, 1.648, -9.829, 0.156, 4.813, 0.204, iron)
    rod((x, 2.16, -9.829), (x, 3.751, -6.031), 0.067, metal)
    rod((x, 4.023, -11.262), (x, 3.762, -5.615), 0.09, metal)
    box(x, 3.641, -7.207, 3.215, 0.107, 0.166, cream)
box(-24.97, 4.034, -8.60, 28.27, 0.151, 6.016, metal)
for x in [-34, -4, 36]:
    box(x, 2.712, -6.421, 0.119, 7.269, 0.119, metal)
    box(x, 4.658, -6.421, 1.806, 0.331, 0.312, cool)
    box(x, 4.477, -6.421, 1.669, 0.057, 0.253, cream)
link("Fietskap")
build_approach(link)


parent = building("Motorstel")
silver, rubber, mist, blue = "ccd3d4", "212932", "d9d4c7", "204478"


# The runtime fits two copies of the frame to the rails under each coach.
# Each axle rolls about its own local Z axis, with the railhead at y = 0.
box(0, 0.566, 0, 2.826, 0.191, 1.063, iron)
for s in [-1, 1]:
    box(0, 0.515, 1.031 * s, 2.924, 0.184, 0.115, iron)
    box(0, 0.63, 1.035 * s, 1.559, 0.103, 0.132, metal)
    for dx in [-1.104, 1.104]:
        box(dx, 0.65, 1.035 * s, 0.532, 0.175, 0.146, rubber)
        x = dx * 0.591
        for j in range(4):
            rod((x, 0.267 + 0.044 * j, s * 1.025), (x, 0.296 + 0.044 * j, s * 1.025), 0.103, lead, 10)
link("Draaistel")
rod((0, 0, -0.97), (0, 0, 0.97), 0.108, black, 12)
for side in [-1, 1]:
    for z, width, radius, colour in [
        (0.718, 0.141, 0.415, metal),
        (0.642, 0.023, 0.431, iron),
        (0.794, 0.034, 0.349, lead),
        (0.818, 0.041, 0.26, iron),
        (0.893, 0.145, 0.122, zinc),
    ]:
        rod((0, 0, side * (z - width / 2)), (0, 0, side * (z + width / 2)), radius, colour, 40)
    for k in range(6):
        x, y = 0.197 * cos(k * pi / 3), 0.197 * sin(k * pi / 3)
        rod((x, y, side * 0.835), (x, y, side * 0.855), 0.028, silver, 6)
link("Wielas")

# Telescoping step below each pair of doors. Origin at the outer edge.
box(0, 0.792, -0.217, 1.786, 0.04, 0.434, lead)
box(0, 0.812, -0.03, 1.786, 0.028, 0.061, sun)
for j in range(4):
    box(0, 0.812, -0.102 - j * 0.061, 1.768, 0.008, 0.026, metal)
link("Trede")

box(0, 0.595, 0, 12.443, 0.321, 2.317, lead)
for a in [-1, 1]:
    box(a * 10.77, 0.595, 0, 1.634, 0.321, 2.317, lead)
box(0, 0.778, 0, 24.126, 0.223, 2.673, black)
box(0, 0.922, 0, 24.11, 0.105, 2.854, "8d8a82")
box(0, 3.42, 0, 24.015, 0.204, 2.738, mist)
box(0, 3.567, 0, 24.129, 0.176, 2.973, silver)
box(0, 3.831, 0, 23.863, 0.371, 2.619, metal)
box(0, 4.039, 0, 22.529, 0.176, 2.282, cool)
for s in [-1, 1]:
    z = s * 1.447
    box(0, 3.204, z, 24.118, 0.694, 0.124, white)
    box(0, 3.493, z, 24.118, 0.159, 0.133, slate)
    # Large windows remain open to the passing scenery.
    for x, w in [(0, 12.79), (-10.149, 3.82), (10.149, 3.82)]:
        box(x, 1.309, z, w, 0.739, 0.117, white)
        box(x, 1.648, z, w, 0.154, 0.133, night)
        box(x, 0.963, z, w, 0.331, 0.164, blue)
        box(x, 2.846, z, w, 0.127, 0.146, night)
        box(x, 1.622, s * 1.326, w, 0.068, 0.207, stone)
        count = 6 if x == 0 else 2
        for i in range(count + 1):
            u = x + w * (i / count - 0.5)
            box(u, 2.262, z, 0.208, 1.195, 0.17, night)
            box(u, 2.244, s * 1.341, 0.166, 1.152, 0.061, stone)
        box(x, 2.921, 1.104 * s, w, 0.065, 0.593, silver)
        box(x, 2.975, 0.811 * s, w, 0.119, 0.047, metal)
        for i in range(count):
            u = x + w * ((i + 0.5) / count - 0.5)
            rod((u, 2.967, s * 0.833), (u, 3.253, s * 1.359), 0.027, cool)
    for a in [-1, 1]:
        x = a * 7.318
        box(x, 0.867, s * 1.38, 1.878, 0.075, 0.458, sun)
        box(x, 3.027, z, 2.132, 0.297, 0.146, white)
        sign("2", x - a * 1.226, 3.125, z + s * 0.082, 0.293, 0.311, blue, 0 if s == 1 else pi)
        for dx in [-0.932, 0.932]:
            box(x + dx, 1.987, z, 0.096, 2.179, 0.197, black)
        for dx in [-1.141, 1.141]:
            rod((x + dx, 0.963, 1.186 * s), (x + dx, 3.031, 1.186 * s), 0.028, gold)
    for j in range(18):
        box((j - 8.5) * 0.51, 0.428, z * 0.794, 0.484, 0.359, 0.147, metal if j % 3 else lead)
    # Roof cooling fins and continuous carriage lighting.
    for u in [-7, 6]:
        box(u, 4.119, 0.633 * s, 4.037, 0.277, 0.792, metal)
        for j in range(19):
            box(u + (j - 9) * 0.199, 4.246, 0.633 * s, 0.052, 0.054, 0.78, zinc)
    box(0, 3.287, s * 0.365, 23.82, 0.12, 0.093, "fff8d9")
    box(0, 3.271, s * 0.508, 23.871, 0.124, 0.082, cool)
    box(s * 11.978, 2.186, 0, 0.135, 2.553, 2.893, stone)
    box(s * 11.901, 2.017, 0, 0.076, 2.174, 1.163, metal)
    box(s * 11.845, 2.348, 0, 0.04, 1.074, 0.954, glass)
# Ceiling panels, route strips over the doors and ventilation slots.
for s in [-1, 1]:
    for j in range(-5, 6):
        x = j * 2.114
        box(x, 3.289, s * 0.181, 0.025, 0.071, 0.396, metal)
        box(x, 3.236, s * 0.659, 1.755, 0.056, 0.154, metal)
        for k in [-1, 0, 1]:
            box(x, 3.195, s * 0.661 + k * 0.043, 1.587, 0.022, 0.021, rubber)
    for x in [-7.318, 7.318]:
        box(x, 3.047, s * 1.244, 1.732, 0.313, 0.164, night)
        box(x, 3.053, s * 1.151, 1.471, 0.036, 0.023, white)
        for j in range(-4, 5):
            box(x + j * 0.148, 3.053, s * 1.129, 0.052, 0.085, 0.023, sun)
        rod((x - 0.68, 0.972, s * 0.632), (x - 0.68, 3.265, s * 0.632), 0.033, silver)
    for x in [-3.168, -1.061, 1.061, 3.168]:
        box(x, 1.663, s * 1.222, 0.561, 0.044, 0.354, stone)
        box(x, 1.428, s * 1.289, 0.147, 0.482, 0.149, cool)
link("Rijtuig")
for s in [-1, 1]:
    for x, w in [(0, 12.79), (-10.149, 3.82), (10.149, 3.82)]:
        add(
            [(x + u, y, s * 1.448) for u, y in [(-w / 2, 1.682), (w / 2, 1.682), (w / 2, 2.834), (-w / 2, 2.834)]],
            [(0, 1, 2, 3)],
            glass,
        )
link("Treinraam")
# Splitting doors. The runtime moves both leaves along the outside sill.
for k in [-1, 1]:
    x = k * 0.447
    box(x, 1.422, 0, 0.887, 0.914, 0.078, signal)
    box(x, 2.827, 0, 0.884, 0.374, 0.076, signal)
    for s in [-1, 1]:
        box(x + s * 0.369, 2.256, 0, 0.152, 1.071, 0.089, signal)
    box(x, 2.264, 0, 0.603, 0.939, 0.066, night)
    box(x, 2.281, 0.036, 0.473, 0.803, 0.019, glass)
    box(x - k * 0.408, 1.978, 0, 0.038, 2.03, 0.095, lead)
    rod((x + k * 0.216, 1.587, 0.043), (x + k * 0.216, 1.587, 0.104), 0.062, cream)
    rod((x + k * 0.216, 1.587, 0.108), (x + k * 0.216, 1.587, 0.122), 0.042, "5eb483")
    link("Schuifdeur" + ("R" if k == 1 else "L"))

# Face-to-face pairs in grey fabric, curved top corners and pale grab rails.
fabric = "525561"
box(0, 0.238, 0, 0.177, 0.48, 0.243, iron)
box(0.018, 0.445, 0, 0.461, 0.125, 0.441, fabric)
box(-0.229, 0.857, 0, 0.124, 0.994, 0.464, fabric, 0.075)
box(-0.263, 1.347, 0, 0.135, 0.156, 0.417, lead, 0.081)
box(-0.308, 0.79, 0, 0.043, 0.522, 0.377, cool, 0.074)
box(-0.337, 0.782, 0, 0.031, 0.388, 0.318, silver, 0.074)
for s in [-1, 1]:
    rod((-0.196, 0.473, s * 0.234), (-0.273, 1.324, s * 0.234), 0.021, metal)
    rod((-0.269, 1.324, s * 0.234), (-0.248, 1.421, s * 0.194), 0.022, silver)
    rod((-0.241, 1.421, s * 0.194), (-0.245, 1.441, s * 0.109), 0.022, silver)
    box(0.009, 0.663, s * 0.231, 0.375, 0.047, 0.061, ivory)
    rod((-0.067, 0.48, s * 0.231), (0.108, 0.652, s * 0.231), 0.018, metal)
copies(
    "Zetel",
    [
        (j * 2.114 + a * 0.389, 0.976, d * s, 0 if a > 0 else pi)
        for j in [-5, -2, -1, 0, 1, 2, 5]
        for a in [-1, 1]
        for s in [-1, 1]
        for d in [0.571, 1.103]
    ],
)
# Flexible gangways, yellow nose and recessed cab glazing.
for j in range(6):
    box(
        (j - 2.5) * 0.085,
        2.203,
        0,
        0.09,
        2.89 if j % 2 else 2.814,
        2.535 if j % 2 else 2.454,
        rubber if j % 2 else lead,
    )
link("Balg")


def section(x, scale, low, top):
    return [
        (x, y, z * scale)
        for y, z in [
            (low, -1.13),
            (low, 1.13),
            (low + 0.194, 1.417),
            (top - 0.658, 1.413),
            (top - 0.221, 1.263),
            (top, 1.001),
            (top, -1.001),
            (top - 0.221, -1.263),
            (top - 0.658, -1.413),
            (low + 0.194, -1.417),
        ]
    ]


points = (
    section(-0.133, 1.041, 0.782, 4.129)
    + section(1.105, 1.013, 0.726, 4.035)
    + section(2.215, 0.935, 0.792, 3.872)
    + section(2.46, 0.863, 0.995, 3.763)
)
for j in range(3):
    for k in range(10):
        a, b = j * 10 + k, j * 10 + (k + 1) % 10
        corners = [points[n] for n in [a, b, b + 10, a + 10]]
        if k not in (2, 8) or j > 0:
            add(corners, [(0, 1, 2, 3)], sun if j > 0 else slate)
        else:
            # Leave a clear opening in the side of the cab.
            bottom, top, far_top, far_bottom = corners if k == 2 else [corners[i] for i in (1, 0, 3, 2)]
            def edge(p, h):
                return (p[0], h, p[2])
            for patch in [
                [bottom, edge(bottom, 2.291), edge(far_bottom, 2.291), far_bottom],
                [edge(top, 3.122), top, far_top, edge(far_top, 3.122)],
            ]:
                add(patch, [(0, 1, 2, 3)], slate)

# Frame a real windscreen within the ten-sided end section.
inside = [(-.895, 2.218), (.895, 2.218), (.895, 2.31), (.895, 3.235), (.895, 3.361),
          (.75, 3.361), (-.75, 3.361), (-.895, 3.361), (-.895, 3.235), (-.895, 2.31)]
for j in range(10):
    k = (j + 1) % 10
    add([points[30 + j], points[30 + k]] + [(2.46, inside[i][1], inside[i][0]) for i in (k, j)],
        [(0, 1, 2, 3)], sun)
for s in [-1, 1]:
    box(2.503, 2.795, s * .934, .166, 1.307, .09, black)
    for x, z in [(-.105, 1.467), (1.078, 1.431)]:
        box(x, 2.708, s * z, .106, .849, .111, night)
    for y in (2.291, 3.122):
        box(.493, y, s * 1.458, 1.25, .079, .092, night)
box(2.503, 2.174, 0, .166, .102, 1.916, black)
box(2.503, 3.509, 0, .166, .307, 1.916, black)
# A raised driving seat, dashboard, twin controller handles and bulkhead.
box(-.064, 2.563, 0, .071, 2.847, 2.869, cool)
box(1.151, 1.446, 0, 2.44, .148, 2.68, iron)
box(1.16, 1.719, 0, .227, .398, .245, lead)
box(1.22, 1.905, 0, .45, .133, .465, fabric)
box(1.035, 2.346, 0, .145, .884, .467, fabric, .056)
box(1.009, 2.821, 0, .158, .17, .392, lead)
box(2.089, 1.847, 0, .448, .664, 2.27, slate)
box(1.928, 2.127, 0, .872, .101, 2.317, lead)
for s in (-1, 1):
    z = s * .21
    rod((1.56, 2.168, z), (1.558, 2.223, z), .017, metal)
    oval(1.558, 2.223, z, .032, .032, .032, black)
    box(1.944, 2.209, s * .43, .105, .172, .414, black, .214)
    box(1.887, 2.218, s * .43, .008, .141, .369, "467485", .214)
    for j in range(5):
        box(1.764, 2.19, s * (.402 + j * .055), .026, .019, .032, sun if j == 0 else zinc)
box(2.568, 3.486, 0, 0.039, 0.249, 1.669, night)
box(2.442, 1.308, 0, 0.195, 0.559, 2.381, lead)
box(2.451, 0.793, 0, 0.23, 0.628, 2.127, iron)
box(2.647, 0.943, 0, 0.557, 0.392, 0.606, black)
rod((2.739, 0.943, 0), (2.98, 0.943, 0), 0.125, cool)
for s in [-1, 1]:
    for j in range(5):
        box(2.568, 0.603 + j * 0.092, s * 0.774, 0.09, 0.047, 0.459, cool)
    for j in range(2):
        rod(
            (2.546, 1.327, s * (0.723 + 0.252 * j)),
            (2.608, 1.327, s * (0.723 + 0.252 * j)),
            0.113,
            cream if j == 0 else signal,
        )
    rod((2.613, 2.126, s * 0.616), (2.61, 2.491, s * 0.057), 0.021, lead)
    box(2.604, 2.473, s * 0.368, 0.018, 0.026, 0.655, lead)
    box(0.236, 1.59, s * 1.457, 1.105, 1.221, 0.082, silver)
for s in [-1, 1]:
    rod((2.574, 2.136, s * 0.962), (2.468, 3.535, s * 0.954), 0.036, lead)
    rod((2.257, 2.147, s * 1.024), (2.384, 2.147, s * 1.338), 0.043, metal)
    box(2.313, 2.269, s * 1.318, 0.086, 0.311, 0.143, lead)
    box(2.371, 1.248, s * 1.136, 0.069, 0.336, 0.176, slate)
    for j in range(4):
        box(2.581, 0.566 + j * 0.127, s * 0.556, 0.037, 0.082, 0.226, lead)
sign("08165", 2.484, 1.831, 0, 0.723, 0.207, night, pi / 2)
link("Stuurpost")
add([(2.552, y, z) for y, z in [(2.218, -.904), (2.218, .904), (3.364, .904), (3.364, -.904)]],
    [(0, 1, 2, 3)], ivory)
for s in [-1, 1]:
    add([(-.105, 2.291, 1.467*s), (1.078, 2.291, 1.431*s),
         (1.078, 3.122, 1.431*s), (-.105, 3.122, 1.467*s)], [(0, 1, 2, 3)], ivory)
link("Cabineruit")
for name in ["Leuven", "Heverlee"]:
    sign(name, 2.606, 3.466, 0, 1.133, 0.148, sun, pi / 2)
    link("Richting" + name)


# Different heights and layered leaves let the railway verge break up the
# straight edges of the track without a tree texture or a billboard.
from random import Random

rng = Random(139)
for group in range(10):
    x = rng.uniform(-1.5, 1.5)
    z = rng.uniform(-0.524, 0.524)
    h = rng.uniform(0.339, 1.294)
    rod((x - 0.13, -0.74, z), (x, h, z), 0.029, "554035", 5)
    for k in range(4):
        a = k * 1.564 + group
        s, c = sin(a), cos(a)
        u, v = x + 0.377 * s, z + 0.349 * c
        rod((x, h * 0.44, z), (u, h, v), 0.018, "494133", 4)
        oval(u, h * 0.77, v, 0.481, h * 0.445, 0.437, ["526931", "3e642b", "548032", "42762c"][k], 5)
        for j in range(8):
            dx = u + rng.uniform(-0.372, 0.372)
            dz = v + rng.uniform(-0.34, 0.34)
            y = h * rng.uniform(0.69, 1.299)
            add(
                [
                    (dx - 0.12, y, dz),
                    (dx, y + 0.236, dz + 0.147),
                    (dx + 0.109, y + 0.069, dz),
                    (dx, y + 0.12, dz - 0.179),
                ],
                [(0, 1, 2), (0, 2, 3)],
                rng.choice(["6e992a", "678631", "82a337", "5f932b", "408216"]),
            )
link("Berm")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Perrons.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
