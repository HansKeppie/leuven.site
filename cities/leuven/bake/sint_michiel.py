"""Sint-Michielskerk, Naamsestraat. West front at z=0. Ground at the threshold.
All local measurements in metres, +x south, -z down the central aisle. Photo
studies and the sources of the footprint are listed in ROAM.md.
"""

import sys
from pathlib import Path
from math import cos, sin, pi, atan2, hypot, sqrt
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, turned, oval, loft, move, vertices, save, sign

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)


def group(name):
    g = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(g)
    return g


def part(name, locations=((0, 0, 0, 0),)):
    save(name)
    src = bpy.data.objects[name]
    for i, (x, y, z, angle, *scale) in enumerate(locations):
        ob = src if not i else src.copy()
        if i:
            bpy.context.collection.objects.link(ob)
        ob.parent = parent
        ob.location = x, -z, y
        ob.rotation_euler.z = angle
        if scale:
            w, h, d = scale
            ob.scale = w, d, h


stone, cream, light, ochre, weathered, grit = "cdbaa0", "e4d1b3", "f0e2c7", "b0987a", "9a8876", "77695a"
blue, slate, lead, iron, verdigris = "435665", "3f4751", "777779", "3d4141", "417668"
oak, wood, nut, dark, bronze, gold = "ae7140", "824625", "5b341d", "331e17", "aa7540", "e4ae53"
plaster, ivory, milk, amber, marble, powder = "ecdfc7", "f7ebd8", "fff7e2", "dcb378", "d4c6ae", "c6b598"
window, glass, sky = "fffdf4", "ffefc2", "ecf4ff"
parent = group("Westgevel")


def band(x, y, z, w, d, profile):
    for h, lip, col in profile:
        box(x, y + h / 2, z + lip / 2, w + 2 * lip, h, d + lip, col)
        y += h


def curve(points, col, r=0.041, n=6):
    for a, b in zip(points, points[1:]):
        rod(a, b, r, col, n)


def stroke(x1, y1, x2, y2, z, h, d, col):
    box((x1 + x2) / 2, (y1 + y2) / 2, z, hypot(x2 - x1, y2 - y1), h, d, col, atan2(y2 - y1, x2 - x1))


def arch(x, y, z, r, w, depth, col, a=0, b=pi, sy=1, n=24):
    pts = []
    polys = []
    for i in range(n + 1):
        angle = a + (b - a) * i / n
        for radius, d in [(r - w / 2, -1), (r + w / 2, -1), (r + w / 2, 1), (r - w / 2, 1)]:
            pts.append((x + radius * cos(angle), y + radius * sy * sin(angle), z + d * depth / 2))
        if i:
            for j in range(4):
                k = 4 * (i - 1) + j
                k2 = 4 * (i - 1) + (j + 1) % 4
                polys.append((k, k2, k2 + 4, k + 4))
    polys.extend([(0, 3, 2, 1), (4 * n, 4 * n + 1, 4 * n + 2, 4 * n + 3)])
    add(pts, polys, col)


def roundtop(x, y, z, r, h, c, sy=1):
    box(x, y + h / 2, z, r * 2, h, 0.086, c)
    add(
        [(x, y + h, z + 0.042)]
        + [(x + r * cos(pi * i / 28), y + h + sy * r * sin(pi * i / 28), z + 0.042) for i in range(29)],
        [(0, i + 1, i + 2) for i in range(28)],
        c,
    )


def frame(x, y, z, r, h, w, d, col, sy=1):
    arch(x, y + h, z, r, w, d, col, sy=sy)
    for s in [-1, 1]:
        box(x + s * r, y + h / 2, z, w, h, d, col)
        box(x + s * r, y + h, z, w * 1.52, 0.118, d + 0.071, col)
    box(x, y, z, 2 * r + w, 0.127, d + 0.078, col)


def scroll(x, y, z, s, r, col):
    line = []
    for k in range(29):
        a = k * pi / 14 * 1.594
        t = r * (1 - 0.027 * k)
        line.append((x + s * t * cos(a), y + t * sin(a), z))
    curve(line, col, r * 0.102)
    oval(x, y, z, r * 0.209, r * 0.209, r * 0.196, cream, 7)


# Dentil course and heavy projecting mouldings, with a different rhythm on each storey.
ledge = [
    (0.07, 0.025, light),
    (0.18, 0.084, stone),
    (0.097, 0.181, ochre),
    (0.111, 0.244, cream),
    (0.079, 0.316, light),
    (0.19, 0.331, stone),
    (0.056, 0.383, cream),
]


def cornice(x, y, z, w):
    band(x, y, z, w, 0.411, ledge)
    n = round(w / 0.31)
    for i in range(n):
        box(x + w * ((i + 0.5) / n - 0.5), y + 0.278, z + 0.406, 0.137, 0.144, 0.146, light)


def acanthus(x, y, z, r, pale=False):
    for j in range(9):
        a = j * 2 * pi / 9
        rod(
            (x + cos(a) * r * 0.789, y - r * 0.815, z + sin(a) * r * 0.789),
            (x + cos(a) * r * 1.152, y + r * 0.063, z + sin(a) * r * 1.152),
            r * 0.146,
            cream if pale else stone,
            5,
        )
        oval(
            x + cos(a) * r * 1.177,
            y,
            z + sin(a) * r * 1.177,
            r * 0.183,
            r * 0.19,
            r * 0.218,
            ivory if pale else cream,
            5,
        )
    for s in [-1, 1]:
        scroll(x + s * r * 0.873, y + r * 0.413, z + r * 0.931, s, r * 0.38, ivory if pale else cream)
    oval(x, y + 0.168 * r, z + r * 1.103, 0.27 * r, 0.31 * r, 0.135 * r, amber if pale else light, 7)


# Triple façade with shallow stone returns and plinths.
box(0, 4.217, -0.612, 24.94, 13.336, 1.492, stone)
box(0, 15.436, -0.615, 11.419, 13.885, 1.41, stone)
box(0, 23.933, -0.581, 8.834, 7.931, 1.479, stone)
for x, w in [(-3.696, 3.3), (3.696, 3.3), (-8.953, 6.854), (8.953, 6.854)]:
    band(
        x,
        -1.785,
        0.254,
        w,
        0.32,
        [
            (1.485, 0.157, weathered),
            (0.172, 0.237, stone),
            (0.173, 0.193, cream),
            (0.618, 0.039, stone),
            (0.145, 0.097, light),
        ],
    )
for s in [-1, 1]:
    for x, w in [(5.789, 0.828), (10.876, 0.823), (11.97, 0.933)]:
        box(s * x, 4.559, 0.27, w, 8.47, 0.495, cream)
        band(s * x, 8.076, 0.34, w, 0.56, [(0.174, 0.051, ochre), (0.514, 0.109, stone), (0.122, 0.182, cream)])
    for h, w, d in [(0, 4.251, 0.08), (4.399, 4.522, 0.078), (7.809, 4.172, 0.08)]:
        box(s * 8.404, h + 0.866, 0.287, w, 0.197, d, light)
    # Blind niches with a shell above each recess.
    x = 8.258 * s
    roundtop(x, 1.816, 0.287, 0.82, 1.987, weathered)
    for r, w, deep, col in [
        (0.886, 0.126, 0.52, cream),
        (1.095, 0.272, 0.332, stone),
        (1.262, 0.103, 0.58, light),
    ]:
        frame(x, 1.805, 0.417, r, 1.971, w, deep, col)
    band(x, 1.357, 0.418, 2.4, 0.513, [(0.123, 0.013, ochre), (0.143, 0.121, stone), (0.164, 0.202, light)])
    for i in range(-4, 5):
        rod((x, 4.986, 0.693), (x + 0.558 * sin(i * 0.36), 5.053 + 0.61 * cos(i * 0.36), 0.774), 0.098, cream, 6)
    arch(x, 5.073, 0.602, 0.74, 0.114, 0.227, cream)
    for j in [-1, 1]:
        scroll(x + j * 0.944, 4.899, 0.631, j, 0.326, cream)
    box(x, 7.078, 0.228, 2.684, 1.875, 0.18, ochre)
    box(x, 7.078, 0.318, 2.521, 1.718, 0.183, stone)
    sign("IHS", x, 7.156, 0.443, 1.18, 0.653, cream)
    for j in range(7):
        oval(s * (6.551 + j * 0.795), 9.846, 0.382, 0.246, 0.278, 0.124, cream, 6)
    # Lower volutes fill the space between the low aisles and tall nave.
    add(
        [(s * 5.53, 11.17, 0.102), (s * 12.441, 11.17, 0.102), (s * 11.32, 14.18, 0.102)]
        + [(s * (11.31 - 5.827 * sin(t * pi / 32)), 19.035 - 4.92 * cos(t * pi / 32), 0.102) for t in range(17)],
        [(0, i + 1, i + 2) for i in range(18)],
        stone,
    )
    for r, col in [(5.75, cream), (5.313, ochre), (5.103, cream)]:
        arch(
            s * 11.364,
            19.03,
            0.185,
            r,
            0.172,
            0.577,
            col,
            pi if s > 0 else 1.5 * pi,
            1.5 * pi if s > 0 else 2 * pi,
            0.88,
            19,
        )
    for u, h in [(11.217, 13.605), (6.036, 18.75)]:
        scroll(s * u, h, 0.658, s, 0.716, cream)
    box(s * 8.751, 11.762, 0.176, 5.634, 1.574, 0.66, stone)
    band(
        s * 8.89, 12.41, 0.173, 5.872, 0.611, [(0.146, 0.025, cream), (0.137, 0.079, ochre), (0.128, 0.155, light)]
    )
    for j in range(5):
        oval(s * (7.05 + j * 0.569), 14.416 - 0.45 * j + 0.053 * j * j, 0.334, 0.306, 0.28, 0.213, cream, 6)
    box(s * 4.204, 22.128, 0.48, 1.649, 1.773, 1.341, stone)
    box(s * 3.465, 25.24, 0.311, 0.925, 4.65, 0.558, cream)
    box(s * 3.465, 27.331, 0.377, 1.221, 0.362, 0.791, light)
    for j in range(7):
        oval(s * (0.611 + 0.249 * j), 24.099 + 0.968 * j / 3, 0.446, 0.306, 0.434, 0.265, cream, 6)
for y, w, z in [
    (8.834, 24.322, 0.264),
    (10.183, 24.471, 0.342),
    (20.22, 10.61, 0.451),
    (21.613, 10.393, 0.523),
    (27.426, 8.667, 0.326),
]:
    cornice(0, y, z, w)
for y, w, z in [(8.883, 10.549, 0.99), (10.154, 10.851, 1.049), (20.241, 9.522, 0.995), (21.602, 9.767, 1.012)]:
    cornice(0, y, z, w)
for x in [-4.33, 4.33]:
    box(x, 9.945, 1.006, 2.096, 1.948, 1.613, cream)
    box(x, 21.339, 0.946, 2.016, 1.949, 1.6, stone)
# Broken pediment, coat of arms and copper cross.
for s in [-1, 1]:
    for y, x, w in [(10.974, 5.647, 2.988), (28.014, 4.556, 4.544)]:
        stroke(s * x, y, s * (x - w), y + 0.42 * w, 1.028, 0.617, 1.407, stone)
        stroke(s * x, y + 0.31, s * (x - w), y + 0.31 + 0.42 * w, 1.153, 0.146, 1.695, cream)
        stroke(s * x, y - 0.28, s * (x - w), y - 0.28 + 0.42 * w, 1.169, 0.184, 1.28, ochre)
    add([(0, 27.33, 0.266), (s * 4.34, 27.33, 0.266), (0, 29.789, 0.266)], [(0, 1, 2)], stone)
    for x, y, r in [(10.63, 14.09, 0.391), (5.177, 22.051, 0.275), (3.221, 28.655, 0.295)]:
        turned(
            x * s,
            y,
            0.13,
            [
                (0, r),
                (0.314, r * 1.187),
                (0.512, r * 0.56),
                (0.912, r * 1.119),
                (1.171, r * 0.583),
                (1.343, r * 0.612),
                (1.633, r * 0.383),
                (1.832, r * 0.69),
                (2.444, 0.024),
            ],
            cream,
            10,
        )
    for j in range(7):
        a = j * pi / 8
        oval(s * (1.654 + 0.64 * sin(a)), 25.1 + 1.462 * cos(a), 0.745, 0.314, 0.392, 0.236, light, 7)
    for j in range(2):
        scroll(s * (1.99 + j * 0.467), 23.461 + 2.803 * j, 0.745, s, 0.528, cream)
oval(0, 25.152, 0.399, 1.543, 1.898, 0.41, light)
oval(0, 25.152, 0.646, 1.214, 1.585, 0.226, ochre)
sign("IHS", 0, 25.111, 0.91, 1.761, 0.814, cream)
box(0, 26.301, 0.925, 0.081, 1.32, 0.081, verdigris)
box(0, 26.588, 0.925, 0.893, 0.081, 0.081, verdigris)
box(0, 29.131, 0.792, 1.813, 2.516, 1.162, stone)
box(0, 29.654, 1.379, 1.77, 0.793, 0.239, cream)
band(0, 30.028, 0.906, 1.632, 1.071, ledge)
turned(0, 30.703, 0.791, [(0, 0.527), (0.301, 0.381), (0.739, 0.125)], verdigris, 12)
box(0, 32.33, 0.79, 0.16, 2.275, 0.164, verdigris)
box(0, 32.676, 0.79, 1.742, 0.135, 0.137, verdigris)
part("Retabel")

# The eight columns are linked copies with leaf capitals.
box(0, 0.388, 0, 1.182, 0.775, 1.168, cream)
turned(
    0,
    0,
    0,
    [
        (0.773, 0.598),
        (0.928, 0.652),
        (1.027, 0.511),
        (1.169, 0.565),
        (1.292, 0.47),
        (5.075, 0.445),
        (7.66, 0.398),
        (7.753, 0.461),
        (7.897, 0.419),
        (8.457, 0.571),
        (8.61, 0.689),
    ],
    stone,
    16,
)
for j in range(8):
    turned(0, 1.351 + 0.8 * j, 0, [(0, 0.481 - 0.0096 * j), (0.018, 0.48 - 0.0096 * j)], ochre)
acanthus(0, 8.324, 0, 0.512)
band(0, 8.58, 0, 1.086, 1.125, [(0.157, 0.081, cream), (0.141, 0.116, stone)])
part(
    "Zuil",
    [
        (s * x, y, d, 0, a, b, a)
        for s in [-1, 1]
        for x, y, d, a, b in [
            (3.357, 0, 1.017, 1, 1),
            (4.753, 0, 1.013, 1, 1),
            (3.303, 11.412, 0.988, 0.911, 1),
            (4.587, 11.412, 0.988, 0.911, 1),
        ]
    ],
)

roundtop(0, 13.316, 0.206, 1.663, 3.682, blue, 0.851)
for j in range(-6, 7):
    h = 3.68 + 0.84 * sqrt(1.663**2 - (j * 0.255) ** 2)
    box(j * 0.255, 13.316 + h / 2, 0.27, 0.034 if j % 3 else 0.069, h, 0.064, lead)
for j in range(1, 19):
    y = 13.316 + j * 0.268
    w = sqrt(max(0, 1.663**2 - (max(0, y - 16.997) / 0.851) ** 2))
    box(0, y, 0.287, 2 * w, 0.031 if j % 3 else 0.064, 0.061, lead)
for r, w, z, col in [(1.74, 0.146, 0.351, cream), (1.99, 0.336, 0.223, ochre), (2.238, 0.146, 0.449, cream)]:
    frame(0, 13.331, z, r, 3.716, w, 0.423, col, 0.851)
arch(0, 16.994, 0.63, 2.704, 0.191, 0.421, cream, 0.153 * pi, pi * 0.847, 0.862)
oval(0, 18.987, 0.762, 0.373, 0.506, 0.273, stone)
for s in [-1, 1]:
    scroll(s * 0.489, 19.231, 0.883, s, 0.332, cream)
band(
    0,
    11.12,
    0.393,
    5.188,
    0.788,
    [(0.277, 0.044, stone), (0.145, 0.085, cream), (1.235, 0.015, stone), (0.206, 0.151, light)],
)
part("Koorvenster")


roundtop(0, -0.014, 0.263, 1.396, 3.825, dark)
for r, w, z, col in [(1.433, 0.118, 0.414, oak), (1.634, 0.288, 0.402, stone), (1.804, 0.132, 0.516, cream)]:
    frame(0, 0, z, r, 3.822, w, 0.342, col)
for i in range(-6, 7):
    a = pi * 0.5 + i * 0.229
    rod((0, 3.779, 0.41), (cos(a) * 1.31, 3.779 + sin(a) * 1.31, 0.41), 0.055, nut, 6)
for s in [-1, 1]:
    for j in range(2):
        x = s * 0.669
        y = 0.998 + j * 1.728
        box(x, y, 0.348, 1.254, 1.647, 0.122, nut)
        box(x, y, 0.42, 1.032, 1.37, 0.106, dark)
        arch(x, y, 0.502, 0.394, 0.071, 0.048, nut, 0, 2 * pi, 1.436)
        for k in range(4):
            oval(x + 0.152 * cos(k * pi / 2), y + 0.282 * sin(k * pi / 2), 0.526, 0.116, 0.131, 0.105, nut, 6)
    box(1.978 * s, 2.567, 0.548, 0.316, 5.234, 0.52, cream)
    box(2.073 * s, 3.746, 0.782, 0.582, 0.182, 0.183, light)
    scroll(s * 1.996, 5.272, 0.791, s, 0.372, cream)
    oval(0.214 * s, 1.841, 0.534, 0.065, 0.123, 0.064, bronze)
box(0, 1.913, 0.46, 0.115, 3.821, 0.149, nut)
for h, w, z in [(5.515, 4.36, 0.511), (6.053, 4.648, 0.617)]:
    band(0, h, z, w, 0.357, [(0.085, 0.054, cream), (0.116, 0.163, light)])
for r, col in [(2.916, stone), (3.106, cream)]:
    arch(0, 4.21, 0.581, r, 0.179, 0.743, col, 0.23 * pi, 0.77 * pi)
oval(0, 5.994, 0.931, 0.266, 0.364, 0.24, cream)
sign("SINT MICHIEL", 0, 7.953, 0.288, 3.149, 0.365, grit)
# Entrance landing and dark stone steps with a cast-iron handrail.
box(0, -1.041, 1.061, 10.22, 2.084, 2.297, weathered)
for i in range(8):
    y = -0.176 * (i + 1)
    box(0, y - 0.814, 2.422 + i * 0.437, 10.428 + i * 0.469, 1.582, 0.465, grit)
    box(0, y - 0.048, 2.424 + i * 0.437, 10.52 + i * 0.469, 0.094, 0.515, weathered)
for side in [-1, 1]:
    x = side * 4.952
    for i in [0, 4, 7]:
        rod((x, -0.176 * (i + 1), 2.441 + i * 0.437), (x, 0.809 - i * 0.176, 2.441 + i * 0.437), 0.039, iron, 8)
    rod((x, 0.971, 1.99), (x, -0.585, 5.907), 0.054, iron)
    for i in range(4):
        turned(
            side * (3.653 + 1.972 * i),
            -2.146,
            6.853,
            [(0, 0.161), (0.867, 0.159), (0.904, 0.192), (1.082, 0.138), (1.138, 0.061)],
            grit,
            8,
        )
part("Portaal")

# Three-aisled nave with semicircular transepts, clerestory and lead ridges.
box(0, 4.63, -26.136, 24.647, 14.866, 52.13, stone)
box(0, 15.72, -26.277, 12.284, 10.982, 52.48, cream)
for s in [-1, 1]:
    stroke(s * 12.388, 12.018, s * 5.961, 15.636, -26.343, 0.273, 52.184, slate)
    stroke(s * 6.37, 21.04, 0, 27.651, -25.99, 0.362, 51.58, slate)
    box(s * 12.282, 11.971, -26, 0.306, 0.431, 52.252, weathered)
    box(s * 6.131, 20.894, -26, 0.465, 0.576, 52.131, stone)
    box(s * 6.128, 15.22, -26, 0.351, 0.364, 52.133, weathered)
    for j in range(10):
        box(s * (6.369 - 0.635 * j), 21.197 + 0.661 * j, -26.322, 0.081, 0.088, 51.4, lead)
    for j in range(6):
        x = s * 12.311
        box(x, 4.642, -1.32 - j * 5.855, 0.604, 14.889, 0.826, cream)
        box(s * 6.156, 18.251, -1.32 - j * 5.855, 0.611, 5.191, 0.571, stone)
    loft(
        [
            (s * 12.132, -2.631, -38.749, 6.318, 6.412),
            (s * 12.132, 15.31, -38.749, 6.318, 6.412),
            (s * 12.132, 15.709, -38.749, 6.581, 6.67),
        ],
        stone,
        24,
    )
    loft([(s * 12.132, 15.709, -38.749, 6.583, 6.68), (s * 12.132, 21.65, -38.749, 1.642, 1.677)], slate, 24)
    box(s * 9.564, 16.58, -38.762, 7.434, 9.382, 12.255, cream)
    for j in [-1, 1]:
        k = len(vertices)
        stroke(6.361, 21.116, 0, 27.621, 0, 0.298, 8.48, slate)
        move(k, s * 9.882, 0, -38.752, j * pi / 2)
    for j in range(3):
        z = -33.66 - 5.221 * j
        box(s * 12.373, 14.65, z, 0.577, 11.427, 0.742, cream)
    # Twin lanterns near the crossing.
    u = s * 8.373
    turned(
        u,
        13.69,
        -31.214,
        [
            (0, 1.917),
            (5.117, 1.856),
            (5.234, 2.045),
            (5.495, 2.023),
            (5.616, 1.553),
            (9.801, 1.55),
            (9.933, 1.805),
            (10.362, 1.821),
        ],
        stone,
        8,
    )
    turned(u, 23.91, -31.214, [(0, 2.055), (0.643, 1.658), (1.724, 1.3), (2.641, 0.528), (3.994, 0.066)], slate, 8)
    oval(u, 28.102, -31.214, 0.239, 0.333, 0.239, gold)
    for j in range(8):
        a = j * pi / 4
        k = len(vertices)
        roundtop(0, 20.103, 1.472, 0.355, 2.081, iron)
        frame(0, 20.103, 1.513, 0.418, 2.119, 0.126, 0.153, cream)
        move(k, u, 0, -31.214, a + pi / 8)
turned(0, -2.511, -51.935, [(0, 6.051), (23.35, 6.022), (23.697, 6.341)], cream, 26)
turned(0, 21.141, -51.935, [(0, 6.439), (6.509, 0.119)], slate, 26)
rod((0, 27.79, -0.728), (0, 27.79, -52.114), 0.183, lead)
part("LeienDaken")


def lattice(r, h, color):
    roundtop(0, 0, 0, r, h, color)
    frame(0, 0, 0.062, r + 0.093, h, 0.192, 0.213, cream)
    for k in range(-3, 4):
        x = k * r * 0.241
        ht = h + sqrt(r * r - x * x)
        box(x, ht / 2, 0.055, 0.034, ht, 0.038, lead)
    for k in range(1, 8):
        box(0, h * k / 7, 0.052, 2 * r, 0.04, 0.063, lead)


lattice(1.212, 3.446, blue)
part(
    "Straatramen",
    [
        (s * x, y, -4.32 - 5.849 * j, s * pi / 2, 1, b, 1)
        for s in [-1, 1]
        for j in range(5)
        for x, y, b in [(12.387, 3.122, 1.43), (6.171, 16.077, 0.837)]
    ],
)

parent = group("Kerk")
# The nave, a crossing with two shallow chapels, and the raised sanctuary.
box(0, -0.153, -29.65, 24.38, 0.306, 59.42, "9a9186")
box(0, 12.76, -0.494, 24.278, 25.52, 0.51, plaster)
for s in [-1, 1]:
    box(s * 11.947, 7.452, -29.65, 0.45, 14.994, 59.31, plaster)
    box(s * 11.579, 0.677, -29.36, 0.346, 1.37, 58.74, marble)
    box(s * 8.766, 12.962, -29.65, 6.52, 0.52, 59.33, plaster)
    box(s * 6.265, 16.144, -29.65, 0.534, 6.15, 59.331, plaster)
    box(s * 5.887, 16.091, -39.235, 0.414, 6.326, 10.437, ivory)
    box(s * 5.9, 5.396, -3.406, 0.63, 10.793, 6.379, ivory)
    box(s * 8.735, 8.678, -46.841, 5.681, 17.356, 0.42, plaster)
    box(s * 6.17, 8.887, -51.191, 0.611, 17.931, 14.766, ivory)
    for z in [-6.46, -33.51, -44.71]:
        box(s * 5.832, 9.279, z, 1.252, 18.558, 1.752, ivory)
        for h, w in [(0.21, 1.61), (0.53, 1.458), (8.44, 1.543), (13.57, 1.947), (18.494, 1.893)]:
            box(s * 5.821, h, z, w, 0.229, w + 0.163, marble)
    for y, h, w, col in [
        (12.49, 0.129, 0.462, marble),
        (12.748, 0.387, 0.687, ivory),
        (13.013, 0.11, 0.986, powder),
        (13.241, 0.269, 1.273, light),
        (13.442, 0.11, 1.449, milk),
        (18.491, 0.316, 0.729, ivory),
    ]:
        box(s * 6.005, y, -29.59, w, h, 59.386, col)
box(0, 12.58, -58.979, 24.121, 25.25, 0.354, plaster)
# Vault curve and transverse ribs. A grid of golden bosses marks the central axis.
arch(0, 18.49, -29.831, 6.175, 0.334, 59.67, plaster, n=40)
for z in [-44.78, -33.517, -6.46, -0.659, -57.12]:
    arch(0, 18.486, z, 5.909, 0.296, 0.716, ivory, n=32)
    for offset in [-0.368, 0.368]:
        arch(0, 18.486, z + offset, 5.828, 0.114, 0.118, powder, n=32)
part("Schip")

turned(
    0,
    0,
    0,
    [
        (0, 0.932),
        (0.264, 0.932),
        (0.298, 0.861),
        (0.414, 0.874),
        (0.494, 0.722),
        (0.569, 0.785),
        (0.678, 0.736),
        (0.763, 0.648),
        (4.356, 0.624),
        (7.528, 0.568),
        (7.603, 0.639),
        (7.722, 0.642),
        (7.811, 0.563),
        (8.514, 0.943),
        (8.791, 0.991),
    ],
    marble,
    20,
)
for j in range(13):
    turned(0, 0.841 + j * 0.518, 0, [(0, 0.655 - 0.0067 * j), (0.025, 0.655 - 0.0067 * j)], powder, 16)
acanthus(0, 8.299, 0, 0.733, True)
box(0, 8.858, 0, 2.114, 0.237, 2.131, ivory)
box(0, 9.036, 0, 2.229, 0.136, 2.234, cream)
part(
    "Kapiteel",
    [(s * 5.94, 0, -6.46 - j * 5.41, -s * pi / 2) for s in [-1, 1] for j in range(6)]
    + [(s * 5.942, 0, -44.759, -s * pi / 2) for s in [-1, 1]],
)


# Repeated open arcade, with a second layer of moulding and an ornamental key.
def arcade(r, y, depth):
    for w, t, col in [(0.47, 0.99, marble), (0.285, 1.193, ivory), (0.11, 1.342, cream)]:
        arch(0, y, 0, r + w * 0.5, w, t, col, sy=depth)
    for j in range(25):
        x = r * (j - 12) / 12
        h = y + depth * sqrt(max(0, (r + 0.19) ** 2 - x * x))
        if h < 12.785:
            box(x, (h + 12.785) * 0.5, 0, r * 0.091, 12.785 - h, 0.843, plaster)


arcade(2.171, 9.085, 1.31)
for side in [-1, 1]:
    box(side * 2.452, 10.916, 0, 0.593, 3.717, 0.861, ivory)
oval(0, 12.029, 0.674, 0.308, 0.461, 0.139, light)
for j in [-1, 1]:
    scroll(j * 0.505, 12.124, 0.711, j, 0.27, cream)
box(0, 12.356, 0.293, 5.426, 0.251, 0.618, plaster)
part(
    "Arcade",
    [(s * 5.956, 0, -9.165 - 5.41 * j, -s * pi / 2) for j in range(5) for s in [-1, 1]]
    + [(s * 5.96, 0, -39.119, -s * pi / 2, 2.077, 1, 1) for s in [-1, 1]],
)
arch(0, 18.49, 0, 5.97, 0.176, 0.294, ivory)
for s in [-1, 1]:
    arch(0, 18.49, s * 0.156, 5.936, 0.071, 0.091, powder)
    box(s * 5.848, 15.913, 0, 0.453, 4.914, 0.728, ivory)
    for i in [13.7, 18.23]:
        box(s * 5.83, i, 0, 0.711, 0.336, 0.998, light)
turned(0, 24.019, 0, [(0, 0.223), (0.091, 0.456), (0.213, 0.512), (0.28, 0.657), (0.358, 0.65)], bronze)
part("Gordelboog", [(0, 0, -6.46 - j * 5.41, 0) for j in range(6)] + [(0, 0, -50.132, 0)])

# Recessed windows with pale leaded lights.
lattice(1.357, 2.772, sky)
frame(0, 0, 0.123, 1.62, 2.776, 0.134, 0.142, ivory)
part(
    "Lichtbeuk",
    [(s * 5.959, 14.105, -9.165 - 5.41 * j, -s * pi / 2) for j in range(5) for s in [-1, 1]]
    + [(s * 5.611, 13.886, -39.106, -s * pi / 2, 1.576, 1, 1) for s in [-1, 1]]
    + [(s * 5.807, 14.12, z, -s * pi / 2) for z in [-47.636, -52.815] for s in [-1, 1]]
    + [(s * 11.636, 6.635, -9.165 - 5.41 * j, -s * pi / 2, 1, 1.173, 1) for j in range(5) for s in [-1, 1]]
    + [(x, 13.651, -58.69, 0, 0.842, 1.271, 1) for x in [-3.45, 0, 3.45]]
    + [(0, 15.506, -0.806, pi, 1.34, 1.657, 1)],
)

# Over the crossing the planned dome closes with a decorated flat centre.
for r, y, col in [
    (5.22, 21.671, marble),
    (5.093, 21.486, ivory),
    (4.838, 21.415, cream),
    (4.731, 21.297, milk),
    (3.935, 21.266, marble),
    (3.869, 21.215, plaster),
    (1.151, 21.06, cream),
    (0.869, 20.981, gold),
]:
    turned(0, y, -39.131, [(0, r), (0.331, r)], col, 48)
for j in range(24):
    a = j * pi / 12
    rod((cos(a), 21.106, -39.131 + sin(a)), (3.811 * cos(a), 21.106, -39.131 + 3.811 * sin(a)), 0.049, ivory, 6)
    oval(4.391 * cos(a), 21.231, -39.131 + 4.391 * sin(a), 0.141, 0.112, 0.141, gold, 6)
part("Viering")
# Choir chairs in close rows with a curved top rail, rush seats and a kneeler.
for a in [-1, 1]:
    for s in [-1, 1]:
        high = 0.912 if a > 0 else 0.474
        rod((s * 0.201, 0.003, a * 0.18), (s * 0.208, high, a * 0.18 + 0.022), 0.025, nut, 6)
    rod((-0.204, 0.163, a * 0.18), (0.204, 0.163, a * 0.18), 0.022, wood, 6)
for s in [-1, 1]:
    rod((s * 0.206, 0.174, -0.177), (s * 0.206, 0.174, 0.181), 0.019, wood)
box(0, 0.446, 0, 0.427, 0.071, 0.398, oak)
box(0, 0.47, 0, 0.375, 0.047, 0.35, "bb8f54")
box(0, 0.858, 0.201, 0.45, 0.144, 0.045, wood)
box(0, 0.915, 0.202, 0.475, 0.041, 0.067, oak)
for j in [-1, 0, 1]:
    box(j * 0.115, 0.637, 0.202, 0.031, 0.331, 0.034, nut)
part(
    "Stoel",
    [(s * (1.465 + 0.517 * k), 0, -10.51 - 1.024 * j, pi) for j in range(21) for s in [-1, 1] for k in range(7)],
)

# Dark oak pulpit, spiral stair, carved canopy and sounding board.
turned(
    5.3,
    0,
    -33.89,
    [
        (0, 1.196),
        (0.262, 1.272),
        (0.584, 0.791),
        (1.263, 0.421),
        (2.37, 1.548),
        (2.521, 1.59),
        (2.644, 1.38),
        (3.579, 1.38),
        (3.668, 1.525),
        (3.754, 1.532),
    ],
    nut,
    12,
)
for j in range(12):
    a = j * pi / 6
    x, z = 5.3 + 1.414 * cos(a), -33.89 + 1.414 * sin(a)
    turned(x, 2.62, z, [(0, 0.101), (0.234, 0.114), (0.861, 0.069), (0.978, 0.127)], oak, 8)
    oval(x, 2.322, z, 0.142, 0.194, 0.154, bronze, 6)
for j in range(14):
    a = j * 0.133
    k = len(vertices)
    box(0, 0.08 + 0.178 * j, 1.828, 0.37, 0.148, 0.936, wood)
    rod((0, 0.091 + 0.178 * j, 2.21), (0, 1.039 + 0.178 * j, 2.21), 0.056, nut)
    move(k, 5.3, 0, -33.89, a)
turned(
    5.3,
    6.099,
    -33.89,
    [
        (0, 1.832),
        (0.15, 2.019),
        (0.412, 1.948),
        (0.601, 1.755),
        (0.774, 1.271),
        (1.769, 0.426),
        (1.823, 0.463),
        (2.028, 0.116),
    ],
    nut,
    16,
)
part("Preekstoel")


# Raised choir, marble altar, four gilded columns and a painted retable.
for j in range(4):
    box(0, 0.068 * j, -53.174 - 0.247 * j, 11.44, 0.162, 10.122 - 0.495 * j, marble)
box(0, 0.669, -49.644, 3.8, 0.977, 1.861, nut)
box(0, 1.177, -49.644, 4.291, 0.174, 2.025, ivory)
for j in range(9):
    box((j - 4) * 0.391, 0.714, -48.69, 0.31, 0.527, 0.072, bronze)
for s in [-1, 1]:
    for j in range(3):
        x = s * (2.249 + 0.49 * j)
        turned(
            x,
            0.312,
            -49.728,
            [(0, 0.254), (0.201, 0.239), (0.329, 0.1), (1.386, 0.071), (1.489, 0.174), (1.674, 0.119)],
            gold,
            10,
        )
        turned(x, 1.96, -49.728, [(0, 0.062), (0.65, 0.062)], ivory, 8)
        oval(x, 2.664, -49.728, 0.046, 0.128, 0.046, glass, 6)
    for j in range(8):
        x = s * (1.304 + j * 0.566)
        box(x, 1.324, -56.314, 0.541, 2.121, 1.38, dark)
        box(x, 1.408, -55.574, 0.426, 1.758, 0.115, nut)
        box(x, 1.398, -55.503, 0.298, 1.535, 0.062, bronze)
    for x in [2.236, 3.429]:
        turned(
            s * x,
            2.34,
            -55.356,
            [(0, 0.531), (0.231, 0.562), (0.478, 0.385), (6.265, 0.279), (6.403, 0.409), (6.964, 0.492)],
            iron,
            12,
        )
        for y in [2.416, 2.718, 8.65, 9.087]:
            turned(s * x, y, -55.356, [(0, 0.495), (0.149, 0.523)], gold, 12)
        for j in range(9):
            a = j * pi / 8
            rod(
                (s * x + 0.393 * cos(a), 2.889, -55.356 + 0.393 * sin(a)),
                (s * x + 0.311 * cos(a), 8.596, -55.356 + 0.311 * sin(a)),
                0.021,
                bronze,
                5,
            )
    for j in range(2):
        stroke(0, 11.814 + j * 0.21, s * 4.385, 9.765 + j * 0.21, -55.355, 0.234, 1.366, iron if not j else bronze)
    scroll(s * 3.955, 9.088, -54.719, s, 0.71, gold)
    for j in range(6):
        oval(s * (1.02 + j * 0.43), 11.878 - j * 0.279, -55.406, 0.306, 0.456, 0.343, bronze, 7)
box(0, 5.336, -56.648, 7.931, 8.227, 0.97, "302b29")
band(
    0,
    9.236,
    -55.743,
    8.417,
    1.418,
    [(0.182, 0.096, bronze), (0.323, 0.219, dark), (0.147, 0.328, gold), (0.16, 0.36, iron)],
)
# Abstract blue and gold panel. Embossed frame, rays and lobed clouds.
roundtop(0, 2.608, -56.082, 1.724, 4.713, "394554")
frame(0, 2.608, -55.92, 1.795, 4.702, 0.165, 0.266, gold)
for j in range(28):
    a = j * pi / 14
    w = 1.214 + 0.267 * (j % 3) / 2
    stroke(
        0.69 * cos(a),
        6.048 + 0.74 * sin(a),
        w * cos(a),
        6.048 + 1.744 * w * sin(a),
        -55.92,
        0.061,
        0.092,
        amber if j % 2 else bronze,
    )
oval(0, 6.013, -55.971, 0.557, 0.568, 0.099, amber, 14)
for j in range(7):
    oval((j - 3) * 0.463, 3.851 + 0.27 * sin(j * 3), -55.895, 0.417, 0.312, 0.12, powder, 8)
box(0, 11.931, -55.421, 0.135, 2.697, 0.195, gold)
box(0, 12.475, -55.407, 1.435, 0.128, 0.194, gold)
part("Hoogaltaar")
# Painted panels on the side walls and two confessional doors.
box(0, 0, 0, 3.461, 4.214, 0.157, wood)
box(0, 0, 0.097, 3.298, 4.031, 0.066, gold)
box(0, 0, 0.143, 3.127, 3.813, 0.049, "46352b")
for i in range(3):
    x = (i - 1) * 0.84
    y = 0.267 if i == 1 else -0.251
    oval(x, y + 0.643, 0.171, 0.236, 0.239, 0.05, bronze, 8)
    oval(x, y + 0.629, 0.197, 0.173, 0.219, 0.054, ochre, 8)
    add(
        [
            (x - 0.615, y - 1.153, 0.191),
            (x - 0.24, y + 0.386, 0.188),
            (x + 0.239, y + 0.384, 0.188),
            (x + 0.592, y - 1.132, 0.188),
        ],
        [(0, 1, 2, 3)],
        ["72412e", "ac7b4f", "43505c"][i],
    )
part("Paneel", [(s * 11.643, 3.893, -9.161 - j * 5.41, -s * pi / 2) for j in [0, 1, 3, 4] for s in [-1, 1]])
for s in [-1, 1]:
    x = s * 8.46
    box(x, 3.672, -46.52, 4.298, 7.349, 0.723, dark)
    roundtop(x, 0.37, -46.121, 1.343, 4.81, nut)
    frame(x, 0.389, -46.044, 1.431, 4.81, 0.131, 0.287, bronze)
    for j in range(8):
        box(x + (j - 3.5) * 0.303, 2.392, -46.042, 0.19, 3.775, 0.18, wood)
    for j in [-1, 1]:
        turned(
            x + 1.835 * j,
            0.176,
            -46.048,
            [(0, 0.307), (0.71, 0.331), (0.996, 0.207), (6.266, 0.173), (6.656, 0.39)],
            oak,
            12,
        )
    band(x, 6.933, -46.093, 4.28, 0.6, [(0.152, 0.061, bronze), (0.33, 0.096, wood), (0.143, 0.189, gold)])
    arch(x, 7.471, -46.032, 2.094, 0.343, 0.337, wood, sy=0.684)
part("Zijkapellen")

# Carved oak gallery on the west wall. Tangent panels on a three-centred curve.
for j in range(37):
    a = (j - 18) * 0.062
    x, z = 5.78 * sin(a), -1.21 - 5.78 * cos(a)
    k = len(vertices)
    box(0, 5.309, 0, 0.377, 1.149, 0.148, "ba8963")
    for dx, h, w, col in [
        (0, 4.623, 0.224, wood),
        (0, 4.776, 0.124, oak),
        (0, 5.895, 0.174, oak),
        (0, 6.023, 0.081, bronze),
    ]:
        box(dx, h, 0, 0.394, w, 0.295, col)
    for i in [-1, 0, 1]:
        oval(0.037 * i, 5.316 + i * 0.321, 0.095, 0.075, 0.135, 0.031, nut, 5)
        for t in [-1, 1]:
            box(t * 0.095, 5.315 + i * 0.32, 0.103, 0.059, 0.19, 0.037, amber, t * 0.509)
    move(k, x, 0, z, pi - a)
box(0, 4.509, -3.01, 10.84, 0.395, 4.954, oak)
turned(0, 4.317, -2.246, [(0, 4.51), (0.343, 4.556)], wood, 36)
for s in [-1, 1]:
    box(s * 4.972, 2.12, -3.11, 1.065, 4.375, 4.889, wood)
    turned(s * 2.821, 0, -4.199, [(0, 0.313), (0.31, 0.33), (3.689, 0.197), (4.447, 0.47)], oak, 10)
for x in [-2.156, 0, 2.156]:
    roundtop(x, 0.012, -0.925, 0.961, 2.44, window)
    frame(x, 0, -0.967, 1.021, 2.442, 0.159, 0.372, wood)
part("Hoogzaal")

# Contius case with two outer towers, curved speaking flats and a smaller Rückpositiv.
silver, pewter, satin = "e1dfda", "a19e9c", "c3c4c6"
pale = "e5c4a0"
box(0, 9.751, -2.893, 9.681, 8.934, 1.805, wood)
box(0, 9.721, -3.858, 9.514, 8.781, 0.216, "422f26")
for y in [6.491, 13.859, 14.286]:
    band(0, y, -3.873, 9.782, 0.831, [(0.132, 0.031, pale), (0.182, 0.116, bronze), (0.122, 0.173, pale)])
for s in [-1, 1]:
    for j in range(4):
        x = s * (0.307 + j * 1.127)
        box(x, 10.441, -4.242, 0.116, 7.63, 0.213, pale)
        box(x, 10.411, -4.281, 0.061, 7.61, 0.303, gold)
    for j in range(10):
        box(s * (3.46 + 0.158 * j), 14.182 + 0.375 * sin(j * pi / 9), -4.986, 0.124, 0.836, 0.16, pale)
    for j in range(12):
        oval(
            s * (3.973 + 0.442 * cos(j * pi / 6)),
            14.791 + 0.572 * sin(j * pi / 6),
            -5.256,
            0.167,
            0.195,
            0.093,
            amber,
            6,
        )
part("Orgelkas")

# The actual pipes share one mesh. Vary length and width by rank. Add a
# narrow speaking mouth, upper lip, foot cone and reflected brass edge.
turned(0, 0, 0, [(0, 0.016), (0.111, 0.104), (0.14, 0.125), (0.974, 0.125), (1, 0.127)], satin, 16)
turned(0, 0.117, 0, [(0, 0.128), (0.02, 0.128)], gold, 14)
box(0, 0.166, -0.122, 0.151, 0.034, 0.023, iron)
box(0, 0.192, -0.12, 0.126, 0.012, 0.026, silver)
box(-0.046, 0.604, -0.119, 0.022, 0.791, 0.011, light)
placements = []


def pipes(x, y, z, w, h, n, bow):
    for j in range(n):
        u = (j - (n - 1) / 2) * w / n
        center = cos(u / w * pi)
        length = h * (0.814 + 0.184 * center) if bow else h * (0.883 - 0.199 * center)
        placements.append(
            (x + u, y + 0.075 * (1 - center), z - bow * center, 0, 3.71 * w / n, length, 3.71 * w / n)
        )


for s in [-1, 1]:
    pipes(4.09 * s, 6.21, -4.279, 1.311, 7.546, 5, 0.416)
    pipes(2.747 * s, 7.564, -4.099, 1.017, 4.231, 7, 0)
    pipes(2.747 * s, 12.239, -4.12, 1.017, 1.797, 7, 0)
    pipes(1.71 * s, 7.352, -4.399, 0.995, 6.053, 5, 0.34)
    pipes(0.717 * s, 8.283, -4.117, 0.603, 3.614, 5, 0)
    pipes(0.717 * s, 12.271, -4.117, 0.603, 1.732, 5, 0)
    pipes(1.908 * s, 6.089, -6.021, 0.705, 3.036, 5, 0.217)
    pipes(0.995 * s, 6.238, -6.098, 0.671, 2.773, 7, 0)
pipes(0, 7.072, -4.214, 1.13, 7.315, 5, 0.267)
pipes(0, 6.092, -6.031, 1.149, 3.855, 5, 0.363)
part("Pijpwerk", placements)

for x, z, w, y, h, bow in (
    [(s * 4.09, -4.121, 1.612, 6.075, 7.831, 0.713) for s in [-1, 1]]
    + [(s * 1.71, -4.053, 1.147, 7.113, 6.574, 0.716) for s in [-1, 1]]
    + [(0, -4.093, 1.389, 6.901, 7.56, 0.669)]
    + [(s * 1.908, -6.006, 0.867, 5.984, 3.247, 0.403) for s in [-1, 1]]
    + [(0, -6.027, 1.257, 5.956, 4.126, 0.583)]
):
    for ht in [y, y + h]:
        loft(
            [
                (x, ht + v, z, w * 0.5 * factor, bow * factor)
                for v, factor in [(-0.181, 0.932), (-0.052, 1.078), (0.032, 1.109), (0.129, 0.988)]
            ],
            pale,
            18,
        )
        loft([(x, ht + v, z, w * 0.553, bow * 1.108) for v in [-0.069, -0.021]], gold, 18)
    for s in [-1, 1]:
        box(x + s * w * 0.463, y + h * 0.5, z - 0.138, 0.072, h, 0.22, pale)
box(0, 7.736, -5.62, 4.574, 3.521, 0.59, wood)
for s in [-1, 1]:
    box(s * 0.922, 9.196, -6.13, 0.728, 0.149, 0.529, pale)
    box(s * 0.922, 6.104, -6.13, 0.728, 0.157, 0.529, pale)
    for i in range(3):
        oval(s * (0.381 + 0.538 * i), 9.37 + 0.535 / (i + 1), -6.176, 0.168, 0.185, 0.127, bronze, 6)
part("Snijwerk")


# Repeated inset panels on the front of the altar.
box(0, 0, 0, 0.313, 0.526, 0.061, dark)
for u in [-0.129, 0.129]:
    box(u, 0, 0.041, 0.016, 0.487, 0.024, bronze)
for y in [-0.239, 0.239]:
    box(0, y, 0.041, 0.262, 0.015, 0.024, bronze)
for i in range(10):
    a = pi * i / 5
    stroke(0.024 * cos(a), 0.039 * sin(a), 0.102 * cos(a), 0.182 * sin(a), 0.042, 0.022, 0.027, gold)
oval(0, 0, 0.047, 0.053, 0.077, 0.037, bronze, 8)
part("Houtsnijwerk", [(i * 0.391, 0.714, -48.632, 0) for i in range(-4, 5)])

# Sprays of white, ochre and rust flowers in the choir.
turned(
    0,
    0,
    0,
    [(0, 0.132), (0.051, 0.149), (0.118, 0.067), (0.232, 0.173), (0.331, 0.2), (0.407, 0.25)],
    "5d5244",
    12,
)
turned(0, 0.381, 0, [(0, 0.249), (0.049, 0.252)], gold, 12)
for i in range(29):
    a = i * 2.39996
    r = 0.483 * sqrt(i / 29)
    y = 1.093 - 0.576 * r + 0.081 * sin(i * 1.417)
    u, z = r * cos(a), r * sin(a)
    c = ["d37a40", "eee0c2", "e8b057", "eee8cf", "ac4b25"][i % 5]
    rod((0, 0.24, 0), (u, y, z), 0.014, "49563a", 5)
    oval(u, y, z, 0.097, 0.083, 0.086, c, 6)
    oval(u * 1.112, y + 0.027, z * 1.112, 0.045, 0.054, 0.041, amber, 5)
    add(
        [(u * 0.32, 0.412, z * 0.32), (u, 0.598, z), (u * 1.27 - 0.18 * sin(a), 0.74, z * 1.34 + 0.18 * cos(a))],
        [(0, 1, 2)],
        "5c7644",
    )
part("Bloemstuk", [(s * 1.35, 1.26, -49.35, s * 0.28) for s in [-1, 1]])

# Low side altars with marble balusters, gilt shell, vigil lights and tapers.
band(
    0,
    0,
    0,
    3.54,
    0.922,
    [(0.174, 0.115, iron), (0.743, 0.022, nut), (0.105, 0.099, bronze), (0.118, 0.154, marble)],
)
for i in range(-3, 4):
    x = i * 0.487
    box(x, 0.545, 0.504, 0.369, 0.56, 0.052, dark)
    oval(x, 0.544, 0.549, 0.127, 0.208, 0.057, bronze, 8)
    oval(x, 0.544, 0.588, 0.092, 0.166, 0.057, iron, 8)
for i in range(11):
    x = (i - 5) * 0.167
    y = 1.169
    turned(x, y, 0.23, [(0, 0.061), (0.085, 0.069), (0.103, 0.057)], "91372b", 8)
    turned(x, y + 0.101, 0.23, [(0, 0.057), (0.015, 0.057)], ivory, 8)
    if i % 4 != 3:
        oval(x, y + 0.162, 0.23, 0.023, 0.067, 0.024, glass, 5)
for j in [-1, 1]:
    for k in range(2):
        u = (1.143 + k * 0.365) * j
        y = 1.127
        turned(
            u, y, -0.132, [(0, 0.161), (0.279, 0.063), (0.501, 0.045), (0.673, 0.132), (0.748, 0.107)], gold, 10
        )
        turned(u, y + 0.734, -0.132, [(0, 0.074), (0.523, 0.071)], milk, 8)
        oval(u, y + 1.316, -0.132, 0.042, 0.122, 0.042, glass, 6)
box(0, 4.217, -0.712, 2.411, 3.677, 0.132, bronze)
box(0, 4.217, -0.634, 2.274, 3.551, 0.063, "423733")
for i in range(13):
    a = pi * (i - 6) * 0.058
    stroke(
        0.17 * sin(a),
        3.316 + 0.21 * cos(a),
        1.054 * sin(a),
        4.013 + 1.534 * cos(a),
        -0.574,
        0.132,
        0.071,
        bronze if i % 2 else amber,
    )
oval(0, 3.84, -0.557, 0.518, 0.702, 0.069, gold, 12)
oval(0, 3.84, -0.503, 0.461, 0.626, 0.058, "71503b", 12)
box(0, 3.84, -0.44, 0.076, 0.78, 0.073, amber)
box(0, 3.99, -0.44, 0.49, 0.077, 0.073, amber)
part("Kaarsen", [(s * 8.46, 0, -45.204, 0) for s in [-1, 1]])

# Carved supports at the four corners of the crossing.
for j in [-1, 1]:
    x = j * 0.504
    turned(
        x,
        0,
        0,
        [
            (0, 0.344),
            (0.47, 0.39),
            (0.594, 0.314),
            (0.654, 0.353),
            (0.711, 0.299),
            (7.51, 0.262),
            (7.644, 0.39),
            (7.83, 0.354),
            (8.319, 0.428),
        ],
        ivory,
        16,
    )
    for y in [0.31, 0.588, 7.603, 8.286]:
        turned(x, y, 0, [(0, 0.397), (0.089, 0.408)], powder, 14)
    acanthus(x, 8.029, 0, 0.383, True)
band(0, 8.511, 0, 1.768, 0.835, [(0.112, 0.061, powder), (0.244, 0.081, ivory), (0.118, 0.134, light)])
part("Kruispijler", [(s * 5.961, 0, -43.893, 0) for s in [-1, 1]] + [(s * 5.961, 0, -34.422, pi) for s in [-1, 1]])


for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/SintMichiel.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
