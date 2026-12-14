"""The university library on Monseigneur Ladeuzeplein.
The front and reading room are aligned with the square. The tower group
is centred independently so its open gallery meets the zipline platform.
Metres, +Z towards the square, Y up. Repeated parts share Blender meshes.
"""

import json
import sys
from pathlib import Path
from math import sin, cos, pi, tau, atan2, hypot
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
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


def post(x, y, z, h, r, c):
    turned(
        x,
        y,
        z,
        [(0, r * 1.25), (0.08 * h, r * 1.25), (0.12 * h, r), (0.88 * h, r), (0.94 * h, r * 1.21), (h, r * 1.21)],
        c,
        8,
    )


def courses(width, rows, z=0.15):
    for y, h, d, c in rows:
        box(0, y, z + d / 2, width, h, d, c)


layout = json.loads((here.parents[2] / "shared/bibliotheek.json").read_text())
width = layout["width"]
bay = width / (layout["columns"] - 1)
pier = layout["pier"]
glass, red, blue, clay, light = "344d66", "883f2c", "272f3a", "9c543f", "f6edd6"
parent = building("Ladeuzeplein")
bays = [(k * bay, 0, 0, 0) for k in range(-8, 9)]
piers = [((k - 8.5) * bay, 0, 0, 0) for k in range(18)]


def spire(x, y, z, h, r=0.18, col=stone):
    turned(
        x,
        y,
        z,
        [
            (0, r * 1.28),
            (0.11 * h, r * 1.27),
            (0.14 * h, r),
            (0.34 * h, r),
            (0.39 * h, r * 1.19),
            (0.41 * h, r),
            (0.91 * h, 0.03),
        ],
        col,
        8,
    )
    oval(x, y + h * 0.94, z, 0.05, 0.093, 0.05, gold, 8)


def balustrade(x, y, z, w, h, n):
    for yy in (0, h):
        box(x, y + yy, z, w, 0.105, 0.214, stone)
        box(x, y + yy + 0.034, z, w + 0.02, 0.05, 0.254, ivory)
    for i in range(n):
        xx = x + ((i + 0.5) / n - 0.5) * w
        turned(
            xx,
            y,
            z,
            [
                (0, 0.073),
                (h * 0.1, 0.07),
                (h * 0.26, 0.044),
                (h * 0.56, 0.077),
                (h * 0.67, 0.073),
                (h * 0.85, 0.046),
                (h, 0.078),
            ],
            stone,
            6,
        )


# Recessed doors, brass fanlights, high windows and lanterns behind the arcade.
box(0, 2.52, 0, bay, 7.36, 0.22, "9a8b76")
box(0, 2.09, 0.153, 2.88, 4.244, 0.12, bronze)
for s in [-1, 1]:
    box(s * 0.662, 1.97, 0.242, 1.276, 3.862, 0.104, "483325")
    for j in range(2):
        x = s * (0.366 + 0.596 * j)
        box(x, 2.477, 0.301, 0.516, 2.595, 0.041, glass)
        box(x, 0.66, 0.309, 0.475, 0.79, 0.087, "644431")
    for y in [1.73, 2.58, 3.39]:
        box(s * 0.675, y, 0.345, 1.19, 0.041, 0.086, bronze)
    box(s * 1.413, 2.118, 0.21, 0.17, 4.32, 0.219, shell)
    box(s * 0.172, 1.296, 0.431, 0.046, 0.628, 0.06, gold)
fan(0, 4, 0.22, 1.386, 1.35, glass)
band(0, 4, 0.32, 1.39, 1.36, 0.16, shell)
for k in range(1, 10):
    t = pi * k / 10
    rod((0, 4, 0.268), (1.39 * cos(t), 4 + 1.35 * sin(t), 0.27), 0.027, bronze, 6)
rod((0, 5.25, 1.53), (0, 6.12, 1.53), 0.026, bronze)
turned(0, 4.92, 1.53, [(0, 0.071), (0.062, 0.161), (0.421, 0.186), (0.501, 0.059)], "ffe695", 6)
for y in [4.966, 5.326]:
    turned(0, y, 1.53, [(0, 0.19), (0.041, 0.192)], lead, 6)
copies("Portaal", bays)
sign("UNIVERSITEITSBIBLIOTHEEK", 0, 3.91, 0.427, 2.405, 0.149, light)
for s in [-1, 1]:
    box(s * 1.745, 1.664, 0.161, 0.512, 0.832, 0.157, "133847")
    sign("KU", s * 1.745, 1.796, 0.251, 0.412, 0.171, ivory)
    sign("LEUVEN", s * 1.745, 1.585, 0.251, 0.404, 0.077, ivory)
link("Ingang")

# Full-depth spandrels above each opening, with separate pale voussoirs.
r = 1.617
spring = 3.715
for i in range(22):
    a, b = i * pi / 22, (i + 1) * pi / 22
    pts = []
    for t in (a, b):
        for d in (pier + 0.351, pier - 0.368):
            pts.extend([(r * cos(t), spring + r * sin(t), d), (r * cos(t), 5.87, d)])
    add(pts, [(0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2)], stone)
    pts = []
    for t in (a + 0.003, b - 0.003):
        for delta in (0, 0.232):
            pts.append(((r + delta) * cos(t), spring + (r + delta) * sin(t), pier + 0.401))
    add(pts, [(0, 1, 3, 2)], [shell, stone, ivory][i % 3])
band(0, spring, pier + 0.426, r + 0.235, r + 0.235, 0.051, ivory)
box(0, 5.427, pier + 0.455, 0.32, 0.62, 0.175, shell)
oval(0, 5.431, pier + 0.547, 0.134, 0.217, 0.092, ivory)
for k in range(-3, 4):
    box(k * 0.48, 5.912, pier + 0.377, 0.466, 0.122, 0.18, shell)
copies("Arcade", bays)
box(0, 2.18, pier, 0.98, 7.39, 0.721, stone)
box(0, -0.116, pier, 1.16, 1.766, 0.985, sill)
for y, w, h, d in [
    (0.817, 1.187, 0.13, 1.066),
    (0.943, 1.056, 0.099, 0.928),
    (3.451, 1.137, 0.147, 0.872),
    (3.621, 1.246, 0.188, 0.949),
]:
    box(0, y, pier, w, h, d, ivory)
for y in [4.035, 4.462, 4.889, 5.316, 5.743]:
    box(0, y, pier + 0.384, 0.207 + (y - 4) * 0.36, 0.317, 0.113, red)
    box(0, y + 0.142, pier + 0.451, 0.224 + (y - 4) * 0.36, 0.051, 0.056, ivory)
copies("Pijler", piers)
box(0, 6.122, 1.477, width + 0.964, 0.536, 3.872, stone)
box(0, 11.616, 1.371, width + 0.935, 10.69, 3.765, red)
for y, w, h, d, col in [
    (6.133, 1.45, 0.242, 0.53, shell),
    (6.51, 1.36, 0.408, 0.411, ivory),
    (7.54, 1.44, 0.093, 0.44, stone),
    (13.91, 1.63, 0.151, 0.51, stone),
    (14.243, 1.82, 0.213, 0.754, ivory),
    (14.58, 1.63, 0.227, 0.681, shell),
    (15.207, 1.64, 0.173, 0.788, stone),
    (16.74, 1.62, 0.224, 0.717, ivory),
    (16.942, 1.66, 0.196, 0.797, lead),
]:
    box(0, y, 3.331, width + w, h, d, col)
for s in [-1, 1]:
    # Stone returns inside the gallery, framing the two end doors.
    first = len(vertices)
    box(0, 2.77, 0, 3.257, 6.486, 0.12, stone)
    box(0, 1.714, 0.091, 1.927, 3.586, 0.095, bronze)
    fan(0, 3.426, 0.154, 0.936, 0.826, glass)
    band(0, 3.426, 0.184, 0.966, 0.857, 0.137, shell)
    for dx in [-0.433, 0.433]:
        box(dx, 2.151, 0.146, 0.748, 2.236, 0.079, glass)
        box(dx, 0.547, 0.175, 0.734, 0.762, 0.093, walnut)
    for y in [1.357, 2.397, 3.348]:
        box(0, y, 0.225, 1.81, 0.046, 0.078, bronze)
    move(first, s * 35.792, 0, 1.556, -s * pi / 2)
link("Gevel")
# Glazed reading room, four lights per bay.
box(0, 10.506, 3.314, 3.37, 6.43, 0.234, shade)
for i in range(4):
    x = (i - 1.5) * 0.784
    box(x, 10.556, 3.447, 0.728, 5.95, 0.056, glass)
    for dx in [-0.182, 0.182]:
        box(x + dx, 10.56, 3.487, 0.017, 5.89, 0.035, zinc)
for j in range(5):
    box((j - 2) * 0.784, 10.543, 3.497, 0.095, 6.178, 0.179, stone)
for j in range(11):
    box(0, 7.573 + j * 0.592, 3.485, 3.14, 0.022, 0.034, zinc)
for y in [7.529, 9.163, 11.636, 13.58]:
    box(0, y, 3.507, 3.336, 0.15, 0.196, ivory)
balustrade(0, 6.843, 3.594, 3.589, 0.745, 12)
box(0, 15.994, 3.322, bay, 1.29, 0.21, "494442")
balustrade(0, 15.38, 3.508, bay, 1.261, 13)
for i in range(-4, 5):
    box(i * 0.448, 14.909, 3.422, 0.144, 0.498, 0.378, stone)
copies("Leesraam", bays)
for i in range(9):
    box(0, 7.225 + 0.773 * i, 3.346, 0.853, 0.171, 0.235, ivory)
for s in [-1, 1]:
    box(0.313 * s, 10.261, 3.41, 0.138, 6.626, 0.257, stone)
box(0, 6.954, 3.531, 0.498, 1.126, 0.58, stone)
box(0, 16.057, 3.553, 0.332, 1.351, 0.404, stone)
spire(0, 16.909, 3.544, 0.869, 0.118)
copies("Spekband", piers)
for x in [-1.5 * bay, -bay * 0.5, bay * 0.5, 1.5 * bay]:
    post(x, 6.921, 3.931, 7.332, 0.351, ivory)
    for y in [6.787, 13.886, 14.18]:
        box(x, y, 3.81, 1.051, 0.323, 0.995, stone)
    for k in [-2, -1, 0, 1, 2]:
        oval(x + 0.151 * k, 13.922, 4.313, 0.083, 0.167, 0.089, gold, 6)
for x in [-bay, 0, bay]:
    box(x, 9.021, 3.61, 1.07, 3.024, 0.282, bronze)
    box(x, 9.294, 3.777, 0.848, 2.369, 0.112, glass)
    band(x, 10.522, 3.871, 0.43, 0.327, 0.122, stone)
    for s in [-1, 1]:
        box(x + s * 0.503, 9.092, 3.84, 0.143, 2.803, 0.189, ivory)
    oval(x, 10.93, 3.801, 0.191, 0.296, 0.238, light)
    balustrade(x, 7.38, 4.031, 1.79, 1.106, 7)
link("Zuilen")


# Leaded roof. Its rear pitch meets the wings over the two courtyards.
for z, y in [(3.716, 16.897), (-17.31, 17.006)]:
    add([(-36.11, y, z), (36.11, y, z), (36.11, 27.977, -6.902), (-36.11, 27.977, -6.902)], [(0, 1, 2, 3)], slate)
box(0, 27.993, -6.902, 72.53, 0.29, 0.41, zinc)


for s in [-1, 1]:
    first = len(vertices)
    box(0, 7.77, 0, 20.82, 18.55, 0.553, red)
    add([(-10.41, 16.79, 0.16), (10.41, 16.79, 0.16), (0, 28.22, 0.16)], [(0, 1, 2)], red)
    for y in [1.01, 5.75, 6.562, 7.48, 10.35, 13.8, 14.61, 15.325, 16.784]:
        box(0, y, 0.289, 21.14, 0.186, 0.368, stone)
    for i in range(-2, 3):
        x = i * bay
        for y in [1.09, 7.571]:
            h = 4.227 if y < 2 else 5.761
            box(x, y + h / 2, 0.345, 2.411, h, 0.172, stone)
            for dx in [-0.54, 0.54]:
                box(x + dx, y + h / 2, 0.44, 0.964, h - 0.241, 0.106, glass)
            for j in [1, 2, 3]:
                box(x, y + h * j / 4, 0.5, 2.41, 0.138, 0.115, ivory)
    for x in [-1, 1]:
        line(0, 28.21, x * 10.54, 16.87, 0.154, 0.401, 0.724, stone)
        for k in range(7):
            u = x * (10.42 - k * 1.52)
            y = 17.47 + k * 1.634
            box(u, y, 0.1, 0.699, 1.94, 0.604, stone)
            box(u, y + 0.847, 0.07, 0.866, 0.225, 0.767, ivory)
            spire(u, y + 0.919, 0.12, 1.679)
    spire(0, 28.1, 0.14, 3.54, 0.347)
    move(first, s * 36.088, 0, -6.763, s * pi / 2)
    x = s * 21.03
    box(x, 26.219, -4.759, 1.308, 9.748, 1.659, red)
    for dx in [-0.661, 0.661]:
        for dz in [-0.822, 0.822]:
            box(x + dx, 26.33, dz - 4.759, 0.149, 9.761, 0.168, stone)
            spire(x + dx, 31.29, dz - 4.759, 1.195, 0.132)
    for y in [29.961, 30.544, 31.173]:
        box(x, y, -4.759, 1.758, 0.231, 2.018, stone)
link("Leien")

# Three ranks of roof lights with red shutters.
box(0, 0.623, -0.799, 1.157, 1.413, 1.977, slate)
box(0, 0.6, 0.22, 1.083, 1.251, 0.116, stone)
for x in [-0.222, 0.222]:
    box(x, 0.628, 0.301, 0.348, 1.071, 0.11, glass)
for s in [-1, 1]:
    box(0.478 * s, 0.644, 0.365, 0.129, 1.19, 0.084, red)
    line(0, 1.528, 0.688 * s, 1.239, 0.146, 0.11, 0.603, zinc)
    add(
        [(0.666 * s, 1.222, 0.281), (0.666 * s, 1.222, -1.87), (0, 1.98, -1.21), (0, 1.98, 0.024)],
        [(0, 1, 2, 3)],
        blue,
    )
add([(-0.68, 1.22, 0.31), (0.68, 1.22, 0.31), (0, 2.01, 0.026)], [(0, 1, 2)], slate)
spire(0, 1.922, 0, 0.62, 0.066, zinc)
copies(
    "Dakkapel",
    [(i * bay, 17.686 + 3.067 * j, 3.237 - 2.919 * j, 0) for i in range(-8, 9) if abs(i) >= 2 for j in range(3)],
)

# Ornament at the centre, with a folded mantle, two niches, fluted pilasters,
# heraldic shields and a radiating gilded shell at the very top.
for y, w, h in [(15.761, 13.195, 2.45), (19.765, 10.177, 5.631), (23.088, 7.72, 1.054), (25.69, 5.167, 4.228)]:
    box(0, y, 3.09, w, h, 1.52, stone)
    for dy, d in [(-0.123, 1.84), (0.087, 2.048)]:
        box(0, y + h / 2 + dy, 3.197, w + 0.356, 0.19, d, ivory)
    for s in [-1, 1]:
        x = s * w * 0.5
        spire(x, y + h / 2 + 0.116, 3.917, 1.337 if y < 25 else 2.45)
        if y > 17:
            box(x, y, 3.93, 0.44, h, 0.417, ivory)
            for i in [-1, 0, 1]:
                box(x + i * 0.12, y, 4.149, 0.033, h - 0.49, 0.062, gold)
for x in [-4.195, 0, 4.195]:
    box(x, 15.864, 3.933, 3.93, 1.361, 0.267, ivory)
    for s in [-1, 1]:
        for k in range(7):
            oval(
                x + 0.486 * s + s * 0.173 * k, 15.806 + 0.224 * sin(k * 0.958), 4.101, 0.129, 0.072, 0.054, gold, 6
            )
    oval(x, 15.995, 4.109, 0.481, 0.421, 0.123, gold)
    oval(x, 15.995, 4.155, 0.405, 0.345, 0.09, shell)
for x in [-3.455, 0, 3.455]:
    r = 1.069 if x == 0 else 0.729
    box(x, 19.363, 3.913, r * 2, 4.226, 0.164, shade)
    fan(x, 21.418, 3.993, r, r, shade)
    band(x, 21.419, 4.162, r, r, 0.198, ivory)
    for s in [-1, 1]:
        post(x + s * (r + 0.09), 17.268, 4.049, 4.256, 0.179, ivory)
        for i in range(3):
            oval(x + s * (r + 0.09) + 0.123 * (i - 1), 21.339, 4.229, 0.09, 0.158, 0.083, gold, 7)
    if x:
        turned(
            x,
            17.391,
            4.213,
            [
                (0, 0.39),
                (0.35, 0.25),
                (0.81, 0.256),
                (1.2, 0.53),
                (1.74, 0.61),
                (2.09, 0.446),
                (2.412, 0.228),
                (2.5, 0.34),
                (2.87, 0.074),
            ],
            stone,
            12,
        )
        for i in range(6):
            oval(
                x + 0.318 * cos(i * tau / 6),
                20.03 + 0.217 * sin(i * tau / 6),
                4.295,
                0.154,
                0.273,
                0.159,
                ivory,
                7,
            )
    else:
        turned(x, 17.254, 4.28, [(0, 0.718), (0.227, 0.774), (1.014, 0.547), (2.541, 0.548), (3.04, 0.307)], ivory)
        for k in range(-2, 3):
            rod((0.254 * k, 17.508, 4.8), (0.146 * k, 19.95, 4.677), 0.061, stone)
        oval(0, 20.666, 4.364, 0.363, 0.472, 0.358, ivory)
        turned(0, 21.047, 4.38, [(0, 0.298), (0.22, 0.403)], gold, 10)
        oval(0.446, 19.899, 4.691, 0.268, 0.602, 0.223, shell)
        oval(0.483, 20.45, 4.662, 0.214, 0.246, 0.201, light)
        rod((-0.589, 17.919, 4.819), (-0.577, 20.123, 4.818), 0.039, gold)
        rod((-0.77, 19.912, 4.818), (-0.354, 19.912, 4.818), 0.055, gold)
for s in [-1, 1]:
    for level, x, y in [(0, 6.172, 17.939), (1, 3.487, 24.147)]:
        line(s * (x + 0.719), y - 0.398, s * (x - 1.153), y + 2.687, 3.838, 0.426, 0.495, stone)
        line(s * (x + 0.719), y - 0.328, s * (x - 1.153), y + 2.667, 4.102, 0.088, 0.071, gold)
        for i in range(22):
            a = i * 0.343
            r = 0.704 - 0.022 * i
            oval(s * (x + r * cos(a)), y + r * sin(a), 3.955, 0.142, 0.144, 0.132, shell if not level else gold, 6)
    post(s * 1.956, 23.551, 4.112, 3.878, 0.148, ivory)
    line(s * 1.775, 27.341, 0, 27.948, 4.085, 0.106, 0.183, gold)
    box(s * 1.71, 25.607, 4.024, 0.059, 3.494, 0.136, gold)
box(0, 25.593, 3.973, 3.319, 3.298, 0.122, shell)
# Relief of a classical gateway.
for i in [-2, -1, 0, 1, 2]:
    post(0.453 * i, 24.91, 4.056, 1.045, 0.055, stone)
for s in [-1, 1]:
    line(0, 26.622, s * 1.24, 26.019, 4.108, 0.163, 0.161, stone)
box(0, 24.846, 4.092, 2.408, 0.105, 0.156, stone)
fan(0, 27.921, 3.87, 1.772, 1.811, ivory)
for j in range(15):
    a = pi * (j + 0.5) / 15
    rod((0, 27.911, 4.012), (1.492 * cos(a), 27.911 + 1.549 * sin(a), 4.102), 0.114, gold, 8)
band(0, 27.868, 4.125, 1.672, 1.738, 0.163, stone)
spire(0, 29.683, 3.99, 2.012)
link("Frontispice")


# Carillon. The gallery meets the existing launch, with a gap in its front balustrade.
parent = building("Beiaard")
deck = layout["belfry"]["deck"]
box(0, 34.49, 0, 10.18, 37.638, 10.18, red)
for y, w, h in [
    (25.17, 10.338, 0.171),
    (30.62, 10.35, 0.17),
    (35.65, 10.35, 0.253),
    (40.65, 10.412, 0.193),
    (43.24, 10.424, 0.169),
    (49.748, 10.4, 0.175),
    (51.821, 10.48, 0.142),
    (52.383, 10.929, 0.267),
    (52.692, 11.337, 0.263),
    (53.014, 11.788, 0.399),
    (deck - 0.179, 12.454, 0.358),
]:
    box(0, y, 0, w, h, w, stone if y < 53 else ivory)
link("Toren")
for x in [-5.011, -1.543, 1.543, 5.011]:
    box(x, 37.824, 5.113, 0.216, 29.609, 0.225, stone)
    for i in range(25):
        box(x, 23.789 + 1.153 * i, 5.152, 0.593, 0.139, 0.24, ivory)
for y in [28.192, 33.113, 38.267, 41.914]:
    for s in [-1, 1]:
        box(0.509 * s, y, 5.107, 0.988, 2.273, 0.177, stone)
        box(0.509 * s, y, 5.249, 0.761, 1.992, 0.123, glass)
        for k in range(3):
            box(0.509 * s + 0.162 * (k - 1), y, 5.321, 0.027, 1.948, 0.029, zinc)
for i in range(13):
    x = (i - 6) * 0.809
    box(x, 52.159, 5.294, 0.346, 0.619, 0.354, stone)
    box(x, 52.453, 5.518, 0.445, 0.255, 0.501, ivory)
for s in [-1, 1]:
    box(s * 3.4, 50.679, 5.143, 0.107, 1.303, 0.139, lead)
    line(3.008 * s, 51.069, 3.8 * s, 51.069, 5.191, 0.094, 0.129, lead)
# Black openwork chapter ring with gilded finials and two free hands.
for r, stroke, col in [
    (2.258, 0.138, lead),
    (1.618, 0.087, lead),
    (1.063, 0.062, gold),
    (0.736, 0.046, gold),
    (2.387, 0.046, gold),
]:
    first = len(vertices)
    band(0, 0, 5.369, r, r, stroke, col, 0.087, 30)
    band(0, 0, 5.369, r, r, stroke, col, 0.087, 30)
    for j in range((len(vertices) + first) // 2, len(vertices)):
        x, z, y = vertices[j]
        vertices[j] = (x, z, -y)
    move(first, 0, 46.521, 0)
for k in range(60):
    t = tau * k / 60
    first = len(vertices)
    box(0, 2.173, 5.408, 0.05, 0.106, 0.08, gold)
    if k % 5 == 0:
        box(0, 1.587, 5.335, 0.078, 2.035, 0.152, lead)
        box(0, 1.941, 5.432, 0.146, 0.489, 0.071, gold)
        box(0, 2.552, 5.407, 0.281, 0.281, 0.089, gold, pi / 4)
        box(0, 2.823, 5.414, 0.066, 0.452, 0.093, gold)
        for y in [1.672, 2.166]:
            box(0, y, 5.438, 0.333, 0.052, 0.082, gold)
    for j in range(first, len(vertices)):
        x, z, y = vertices[j]
        vertices[j] = (x * cos(t) + y * sin(t), z, 46.521 + y * cos(t) - x * sin(t))
copies("Wijzerplaat", [(0, 0, 0, k * pi / 2) for k in range(4)])
for name, l, b in [("Uur", 1.446, 0.184), ("Minuut", 2.144, 0.101)]:
    box(0, l * 0.319, 0, b, l * 1.091, 0.102, gold)
    for s in [-1, 1]:
        line(0, l, b * s, l * 0.771, 0.019, b * 0.561, 0.107, light)
    oval(0, 0, 0.02, 0.198, 0.198, 0.09, gold, 12)
    link(name)

for i in range(4):
    first = len(vertices)
    if i:
        balustrade(0, deck + 0.12, 6.037, 12.11, 0.963, 36)
    for s in [-1, 1]:
        if not i:
            balustrade(4 * s, deck + 0.12, 6.037, 4.27, 0.963, 13)
            box(1.913 * s, deck + 0.56, 6.037, 0.277, 1.175, 0.376, stone)
        for x in [3.369, 5.97]:
            box(s * x, deck + 0.606, 6.018, 0.523, 1.303, 0.502, stone)
            box(s * x, deck + 1.275, 6.018, 0.589, 0.17, 0.654, ivory)
        spire(5.96 * s, deck + 1.37, 6.011, 3.574, 0.281)
    move(first, 0, 0, 0, i * pi / 2)
link("Omgang")

# Three octagonal stages. Real openings between the columns show the bronze bells.
for j, (y, r, h, n) in enumerate([(deck, 3.93, 6.57, 8), (60.13, 3.467, 6.46, 8), (67.12, 2.068, 4.75, 8)]):
    turned(0, y, 0, [(0, r * 1.082), (0.304, r * 1.063), (0.53, r), (0.69, r * 0.943)], stone, n)
    turned(
        0,
        y + h,
        0,
        [(-0.667, r * 0.909), (-0.415, r * 1.033), (-0.231, r * 1.123), (0, r * 1.117), (0.25, r * 1.071)],
        ivory,
        n,
    )
    turned(0, y, 0, [(0.607, 1.045), (h - 0.42, 1.045)], blue, n)
    for i in range(n):
        first = len(vertices)
        span = r * 0.368
        if j == 0:
            box(0, y + 1.644, r * 0.808, 2 * span + 0.184, 3.344, 0.269, red)
            box(0, y + 1.396, r * 0.853, 1.405, 2.73, 0.223, bronze)
            fan(0, y + 2.693, r * 0.893, 0.719, 0.65, glass)
            band(0, y + 2.693, r * 0.92, 0.708, 0.65, 0.16, light)
            for x in [-0.728, 0.728]:
                post(x, y, r * 0.896, 2.716, 0.121, stone)
            for k in range(5):
                box((k - 2) * 0.262, y + 1.294, r * 0.892, 0.031, 2.56, 0.058, lead)
            for x in [-0.192, 0.192]:
                box(x, y + 1.321, r * 0.906, 0.055, 0.641, 0.079, gold)
        else:
            turned(
                0,
                y + h * 0.341,
                r * 0.639,
                [(0, 0.656), (0.075, 0.668), (0.185, 0.539), (0.721, 0.329), (0.893, 0.312), (0.977, 0.106)],
                "816343",
                12,
            )
            rod((0, y + 0.604, r * 0.64), (0, y + h - 0.264, r * 0.64), 0.106, lead)
            box(0, y + 0.85, r * 0.9, 2 * span, 0.169, 0.227, stone)
        post(span, y + 0.401, r * 0.858, h - 0.672, 0.222, stone)
        post(span, y + 0.628, r * 0.932, h - 0.946, 0.12, ivory)
        for k in range(6):
            box(span, y + 0.813 + k * 0.719, r * 0.919, 0.597, 0.152, 0.398, shell)
        band(0, y + h - 1.534, r * 0.937, span - 0.188, 0.94, 0.229, ivory, 0.36)
        if j < 2:
            spire(span, y + h + 0.035, r * 0.93, 2.052, 0.172)
            if j == 0:
                fan(0, y + 4.815, r * 0.92, 0.842, 0.85, shell)
                band(0, y + 4.815, r * 0.964, 0.888, 0.916, 0.148, ivory)
                oval(0, y + 4.816, r * 0.936, 0.79, 0.79, 0.123, stone)
                oval(0, y + 4.82, r * 0.98, 0.421, 0.465, 0.126, ivory)
        move(first, 0, 0, 0, tau * i / n)
turned(
    0,
    71.69,
    0,
    [
        (0, 2.36),
        (0.686, 2.223),
        (1.316, 1.957),
        (1.571, 1.688),
        (1.732, 1.887),
        (2.113, 1.414),
        (2.549, 0.78),
        (2.791, 0.412),
    ],
    stone,
    16,
)
turned(0, 74.423, 0, [(0, 0.486), (0.329, 0.612), (0.572, 0.284), (5.513, 0.051)], bronze)
oval(0, 75.56, 0, 0.474, 0.481, 0.474, gold)
for y, r in [(76.841, 0.916), (78.344, 1.283)]:
    box(0, y, 0, 2 * r, 0.107, 0.166, bronze)
    for s in [-1, 1]:
        box(s * r, y, 0, 0.216, 0.429, 0.227, gold, pi / 4)
for a in [0, pi / 2]:
    first = len(vertices)
    rod((-0.851, 79.136, 0.0), (0.959, 79.719, 0.0), 0.079, gold)
    move(first, 0, 0, 0, a)
link("Klokken")


# Grote Leeszaal. A double-height reading hall, with the stairs crossing
# the far end of the room and a second run of shelving on the gallery.
parent = building("GroteLeeszaal")
room = layout["room"]
oak, nut, lightwood, wood, grain = "ac7240", "62361f", "d19659", "8f5432", "482917"
upper = room["upper"]
n = room["tables"]
gap = room["gap"]
box(0, -0.17, -7, 57, 0.329, 12.9, nut)
box(0, 8.527, -7, 57, 0.238, 12.9, wood)
box(0, 3.994, -13.303, 57, 9.174, 0.374, nut)
box(0, 4.118, -0.686, 57, 9.09, 0.308, wood)
box(0, 0.691, -0.974, 57, 1.56, 0.248, nut)
for s in [-1, 1]:
    box(s * 28.188, 4.041, -7, 0.413, 9.128, 12.74, wood)
    for i in range(10):
        y = 0.834 + i * 0.615
        box(s * 27.934, y, -6.912, 0.398, 0.129, 11.971, oak)
    for i in range(8):
        box(s * 27.81, 3.532, -1.548 - 1.534 * i, 0.358, 6.818, 0.146, nut)
# Gallery floor, stringers and guard rails.
box(0, upper - 0.155, -11.983, 56.372, 0.31, 2.973, wood)
for y in [upper - 0.267, upper - 0.037, upper + 0.142, upper + 0.981]:
    if y <= upper:
        box(0, y, -10.433, 56.342, 0.094, 0.145, lightwood)
    else:
        box(2.42, y, -10.433, 50.63, 0.094, 0.145, lightwood)
for u in [-26.618, 2.42]:
    w = 2.542 if u < 0 else 50.63
    box(u, upper + 0.984, -10.494, w, 0.095, 0.15, nut)
    for k in range(round(w / 0.147) + 1):
        x = u + w * (k / round(w / 0.147) - 0.5)
        box(x, upper + 0.536, -10.497, 0.067, 0.871, 0.078, oak)
        for y in [0.224, 0.76]:
            box(x, upper + y, -10.497, 0.084, 0.093, 0.092, lightwood)
for i in range(17):
    x = 1.772 + i * 3.149 - 24.198
    box(x, upper + 0.46, -10.49, 0.22, 1.326, 0.297, nut)
    box(x, upper + 0.127, -10.435, 1.181, 1.916, 0.32, nut)
    box(x, upper + 0.11, -10.245, 0.998, 1.712, 0.136, lightwood)
    box(x, upper + 0.11, -10.163, 0.839, 1.556, 0.089, wood)
    for y in [-0.766, 1.12]:
        box(x, upper + y, -10.331, 1.363, 0.144, 0.45, oak)
# The outer handrail stops at the landing.
u = room["stair"]
foot = room["foot"]
top = room["top"]
length = foot - top
count = 24
for i in range(count):
    y = upper * (i + 1) / count
    z = foot - length * (i + 0.5) / count
    box(u, y * 0.5 - 0.036, z, 2.268, y - 0.023, length / count + 0.011, wood)
    box(u, y - 0.023, z + 0.026, 2.346, 0.065, length / count + 0.048, lightwood)
    for s in [-1, 1]:
        box(u + s * 1.065, y + 0.476, z, 0.093, 0.975, 0.094, oak)
        box(u + s * 1.065, y + 0.156, z, 0.132, 0.188, 0.128, nut)
for s in [-1, 1]:
    x = u + s * 1.073
    for h in [0.036, 0.989]:
        rod((x, h + 0.075, foot), (x, h + upper, top), 0.081, nut, 10)
    for z, y in [(foot, 0), (top, upper)]:
        box(x, y + 0.561, z, 0.259, 1.312, 0.271, wood)
        oval(x, y + 1.251, z, 0.155, 0.145, 0.154, lightwood)
# Hanging direction sign over the last bay of the window aisle.
first = len(vertices)
for x in [-0.446, 0.446]:
    rod((x, 2.91, 0), (x, 8.44, 0), 0.018, bronze, 8)
box(0, 2.693, 0, 1.475, 0.462, 0.084, gold)
box(0, 2.693, 0.046, 1.438, 0.422, 0.018, "1c423e")
sign("GALERIJ", -0.142, 2.69, 0.062, 0.847, 0.159, light)
line(0.39, 2.695, 0.6, 2.695, 0.063, 0.028, 0.008, light)
for s in [-1, 1]:
    line(0.513, 2.695 + s * 0.086, 0.602, 2.695, 0.063, 0.028, 0.008, light)
move(first, u - 1.222, 0, -2.144, pi / 2)
link("Eikenhout")
# Planks, carved window piers, and the deep coffers above the long tables.
for i in range(9):
    box(0, 8.273, -0.936 - 1.487 * i, 56.135, 0.19, 0.124, oak)
for i in range(14):
    x = (i - 6.5) * 4.003
    box(x, 8.11, -7, 0.362, 0.586, 12.148, oak)
    box(x, 7.828, -7, 0.512, 0.114, 12.148, lightwood)
    box(x, 7.74, -7, 0.368, 0.109, 12.148, nut)
    for s in [-1, 1]:
        box(x, 7.628, -7 + 5.109 * s, 0.628, 0.512, 1.669, nut)
        box(x, 7.361, -7 + 5.364 * s, 0.697, 0.141, 1.55, oak)
link("Balken")
for i in range(66):
    box(0, -0.037, -1.021 - i * 0.188, 56.347, 0.071, 0.184, [oak, wood, "9a6135", "b38151", "a1663d"][i % 5])
link("Parket")
box(0, 4.607, -1.045, 3.477, 6.117, 0.151, "d6f1ff")
for s in [-1, 1]:
    box(s * 1.78, 4.38, -1.049, 0.229, 7.963, 0.417, oak)
    box(s * 1.631, 4.672, -1.184, 0.092, 6.464, 0.251, lightwood)
    box(s * 1.719, 4.642, -1.337, 0.068, 6.62, 0.057, nut)
for i in range(-2, 3):
    box(i * 0.538, 4.696, -1.176, 0.062, 6.18, 0.128, nut)
for j in range(10):
    y = 1.653 + j * 0.669
    box(0, y, -1.174, 3.317, 0.043, 0.081, wood)
    if j in [0, 4, 8, 9]:
        box(0, y, -1.216, 3.671, 0.151, 0.239, oak)
box(0, 1.48, -1.136, 3.991, 0.174, 0.674, lightwood)
for i in range(4):
    x = (i - 1.5) * 0.864
    box(x, 0.762, -1.091, 0.794, 1.218, 0.172, oak)
    box(x, 0.762, -1.198, 0.69, 1.037, 0.082, wood)
copies("Zaalraam", [((i - 6.5) * 4, 0, 0, 0) for i in range(14)])
# Individually bound volumes, grouped into linked bookcases.
import random

rng = random.Random(137)
covers = [
    "3b5344",
    "3d6567",
    "535749",
    "364158",
    "9c3327",
    "905343",
    "c29253",
    "805941",
    "624539",
    "61282a",
    "d5b997",
    "ae9c68",
    "2a444e",
    "bb874f",
    "8f755b",
    "5d6577",
    "664e3e",
]
for style in range(3):
    for i in range(8):
        box(0, 0.128 + i * 0.456, 0, 2.059, 0.048, 0.479, oak)
        box(0, 0.13 + i * 0.456, 0.243, 2.049, 0.032, 0.029, lightwood)
        if i == 7:
            continue
        x = -0.941
        while x < 0.825:
            w = rng.uniform(0.058, 0.136)
            y = 0.159 + i * 0.456
            h = rng.uniform(0.27, 0.406)
            z = rng.uniform(0.027, 0.097)
            col = rng.choice(covers)
            box(x + w / 2, y + h / 2, z, w - 0.003, h, 0.302, col)
            if rng.random() < 0.77:
                box(
                    x + w / 2,
                    y + h * 0.758,
                    z + 0.154,
                    w * 0.729,
                    0.046,
                    0.013,
                    rng.choice([gold, stone, lightwood, nut]),
                )
                box(x + w / 2, y + 0.048, z + 0.154, w * 0.961, 0.009, 0.014, gold)
            x += w
    for x in [-0.981, 0.981]:
        box(x, 1.792, 0.026, 0.097, 3.58, 0.543, wood)
        box(x, 1.794, 0.31, 0.069, 3.566, 0.046, lightwood)
    for y in [0.069, 3.407]:
        box(0, y, 0.031, 2.116, 0.147, 0.557, nut)
    poses = [(2.07 * (i - 13), j * upper, -12.861, 0) for i in range(27) for j in [0, 1] if (i + j) % 3 == style]
    for s in [-1, 1]:
        poses += [
            (s * 27.688, j * upper, -1.912 - i * 2.045, -s * pi / 2)
            for i in range(6)
            for j in [0, 1]
            if (i + j) % 3 == style
        ]
    copies("Boekenkast" + str(style), poses)
# Art Deco pendant lights, two rows.
rod((0, 5.966, 0), (0, 8.51, 0), 0.021, bronze)
turned(0, 4.248, 0, [(0, 0.152), (0.085, 0.297), (1.72, 0.297), (1.842, 0.124)], "fff8d5", 10)
for h in [4.227, 5.929]:
    turned(0, h, 0, [(0, 0.236), (0.074, 0.332), (0.121, 0.327), (0.169, 0.281)], "996128", 10)
for k in range(8):
    a = tau * k / 8
    box(0.293 * cos(a), 5.136, 0.293 * sin(a), 0.024, 1.644, 0.027, bronze)
copies("Luchter", [(2 * gap * i, 0, d, 0) for i in range(-5, 6) for d in [-3.393, -8.849]])
# Library chairs, desks, folios and red borrowing baskets.
box(0, 0.784, -5.988, 1.242, 0.105, 6.422, lightwood)
box(0, 0.697, -5.989, 1.098, 0.097, 6.338, nut)
for d in [-3.011, -5.959, -8.997]:
    for s in [-1, 1]:
        box(0.504 * s, 0.362, d, 0.118, 0.718, 0.131, wood)
        box(0.502 * s, 0.111, d, 0.174, 0.156, 0.186, nut)
for d in [-3.066, -5.041, -7.032, -8.992]:
    box(0, 0.93, d, 0.152, 0.176, 0.162, bronze)
    box(0, 1.036, d, 0.19, 0.038, 0.19, lightwood)
for s in [-1, 1]:
    for j in range(6):
        d = -3.337 - j * 1.048
        x = s * 0.932
        box(x, 0.447, d, 0.444, 0.096, 0.477, wood)
        for v in [-1, 1]:
            for dx in [-1, 1]:
                box(x + 0.174 * dx, 0.214, d + v * 0.176, 0.046, 0.477, 0.047, nut)
            box(x + s * 0.193, 0.672, d + v * 0.186, 0.061, 0.551, 0.063, oak)
        box(x + s * 0.2, 0.879, d, 0.06, 0.122, 0.459, wood)
copies("Studietafel", [(i * gap, 0, 0, 0) for i in range(-n, n + 1)])
for k in range(4):
    for i in range(6):
        d = -3.364 - i * 1.031
        for s in [-1, 1]:
            x = s * 0.334
            if rng.random() < 0.38:
                continue
            if k + i + s == 4:
                box(x, 0.867, d, 0.342, 0.052, 0.428, "af231f")
                for q in [-1, 1]:
                    box(x + 0.162 * q, 0.945, d, 0.022, 0.156, 0.427, "bc3324")
                    box(x, 0.94, d + 0.201 * q, 0.336, 0.143, 0.017, "d23521")
            elif rng.random() < 0.46:
                box(x, 0.858, d, 0.35, 0.038, 0.466, blue)
                box(x * 0.53, 1.02, d, 0.037, 0.311, 0.456, sill)
                box(x * 0.53 + 0.024 * s, 1.024, d, 0.019, 0.273, 0.427, "c9e6ef")
            else:
                for j in range(2):
                    box(x, 0.85 + j * 0.071, d, 0.32, 0.022, 0.451, "9d4337" if not j else "274c38")
                    box(x, 0.879 + j * 0.071, d, 0.304, 0.043, 0.429, light)
    copies("Boeken" + str(k), [(i * gap, 0, 0, 0) for i in range(-n, n + 1) if i % 4 == k])

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Bibliotheek.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
