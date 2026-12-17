"""Three street elevations facing Hogeschoolplein. Dimensions are in metres.
blender -b --factory-startup --python cities/leuven/bake/hogeschool_fronts.py
"""
from math import cos, sin, pi
from pathlib import Path
import json
import sys
import struct
import zlib
import bpy
import numpy as np

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, vertices

cream, chalk, warm = "f1eee3", "fffdf3", "d9cdb4"
grey, stone, slate = "888985", "b3ab98", "3c4651"
glass, charcoal, bronze = "2e3942", "202225", "ad8a56"
glazing = []


def export(name, prefix):
    for x, y, z, w, h, r in glazing:
        box(x, y + h / 2, z, w, h, 0.032, glass)
        if r:
            semi(x, y + h, z, w / 2, r, glass)
    glazing.clear()
    save(prefix + "_Glass")
    for mesh in bpy.data.meshes:
        if mesh.users and mesh.validate():
            raise ValueError(f"Invalid mesh {mesh.name}")
    bpy.ops.export_scene.gltf(
        filepath=str(here.parent / f"static/game/{name}.glb"),
        export_format="GLB",
        export_yup=True,
        export_vertex_color="ACTIVE",
        export_materials="NONE",
    )
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)


def strip(a, b, y, z, h, d, colour):
    box((a + b) / 2, y, z, b - a, h, d, colour)


def painted_name(text, x, y, z, w, h):
    start = len(vertices)
    sign(text, x, y, z, w, h, chalk)
    for i in range(start, len(vertices)):
        u, d, v = vertices[i]
        vertices[i] = (u + 0.22 * (v - y), d, v + 0.019 * sin(u * 7))


def semi(x, y, z, w, h, colour, n=18):
    points = [(x, y, z)] + [(x + w * cos(i * pi / n), y + h * sin(i * pi / n), z) for i in range(n + 1)]
    add(points, [(0, i, i + 1) for i in range(1, n + 1)], colour)


def arch(x, y, z, w, h, band, colour, n=18):
    points = []
    for i in range(n + 1):
        a = i * pi / n
        for radius in (0, band):
            points.append((x + (w + radius) * cos(a), y + (h + radius) * sin(a), z))
    add(points, [(i, i + 1, i + 3, i + 2) for i in range(0, 2 * n, 2)], colour)


def panes(x, y, z, w, h, columns, rows, frame=cream, radius=0, thick=0.024):
    glazing.append((x, y, z, w, h, radius))
    for j in range(columns + 1):
        t = 0.077 if j in (0, columns) else 0.047 if 2 * j == columns else thick
        box(x + (j / columns - 0.5) * w, y + h / 2, z + 0.051, t, h, 0.064, frame)
    for i in range(rows + 1):
        t = 0.076 if i in (0, rows) else 0.054 if i == rows - 2 else thick
        box(x, y + i * h / rows, z + 0.052, w + 0.066, t, 0.071, frame)
    if radius:
        arch(x, y + h, z + 0.072, w / 2 - 0.02, radius - 0.02, 0.067, frame)
        for i in range(1, 6):
            a = i * pi / 6
            rod((x, y + h, z + 0.05), (x + w / 2 * cos(a), y + h + radius * sin(a), z + 0.05), 0.017, frame, 5)


def cornice(a, b, y, z):
    for offset, projection, h, col in ((-0.18, 0.12, 0.1, warm), (-0.086, 0.18, 0.083, chalk),
                                      (0, 0.39, 0.108, cream), (0.079, 0.421, 0.05, stone)):
        strip(a, b, y + offset, z + projection * 0.35, h, projection * 1.31, col)


def roof(a, b, low, high, run, colour=slate):
    add([(a, low, 0.341), (b, low, 0.341), (b, high, -run), (a, high, -run)], [(0, 1, 2, 3)], colour)


def dormer(x, y, width, height, colour=cream):
    box(x, y + height / 2, -1.181, width, height, 1.588, slate)
    box(x, y + height / 2, -0.371, width, height, 0.088, colour)
    panes(x, y + 0.089, -0.302, width - 0.245, height - 0.236, 2, 4)
    box(x, y + height - 0.026, -0.88, width + 0.122, 0.091, 1.451, warm)
    w = width * 0.59
    add([(x - w, y + height, -0.14), (x + w, y + height, -0.14),
         (x, y + height + 0.334, -0.986), (x - w, y + height, -2.189),
         (x + w, y + height, -2.189)],
        [(0, 1, 2), (0, 2, 3), (2, 1, 4), (3, 2, 4)], slate)


bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# Pauscollege. Fifteen bays, including the five-bay central projection.
# Both end pavilions have three storeys and two openings per floor.
centre, bay = 5.085, 2.427
inner = 7.5 * bay
edge = 26.605
top = 10.021
a, b = centre - edge, centre + edge
strip(a, b, 4.561, 0.024, 10.921, 0.183, cream)
save("Paus_Lime")
strip(a, b, 0.373, 0.111, 2.528, 0.161, warm)
strip(a, b, 1.594, 0.176, 0.116, 0.189, stone)
save("Paus_Stone")
roof(a, b, top + 0.1, 16.932, 5.27)
save("Paus_Tile")


def college_window(x, y, z, w, h, curved=False):
    r = w * 0.46 if curved else 0
    panes(x, y, z, w, h - r, 4, 7 if curved else 9, chalk, r)
    for side in (-1, 1):
        box(x + side * (0.079 + w / 2), y + (h - r) / 2, z + 0.044, 0.103, h - r, 0.157, warm)
    box(x, y - 0.092, z + 0.057, w + 0.374, 0.153, 0.241, stone)
    if curved:
        arch(x, y + h - r, z + 0.112, w / 2 + 0.047, r + 0.047, 0.103, warm)
    else:
        box(x, y + h + 0.09, z + 0.045, w + 0.266, 0.108, 0.159, warm)
    box(x, y + h + 0.098, z + 0.139, 0.174, 0.182, 0.066, cream, pi / 4)


def pillar(u, z, high, wide):
    box(u, (high - 0.45) / 2, z, wide, high + 0.45, 0.154, cream)
    box(u, 0.562, z + 0.041, wide + 0.094, 1.921, 0.22, warm)
    for y, h, w in ((1.588, 0.115, 0.18), (high - 0.68, 0.096, 0.112), (high - 0.448, 0.312, 0.147),
                    (high - 0.234, 0.099, 0.263), (high - 0.127, 0.108, 0.349)):
        box(u, y, z + 0.024, wide + w, h, w + 0.111, chalk)
    for side in (-1, 1):
        oval(u + side * wide * 0.551, high - 0.408, z + 0.19, 0.117, 0.149, 0.112, warm, 8)


for side in (-1, 1):
    for n in range(1, 8):
        x = centre + n * side * bay
        for y, h in ((2.181, 2.962), (6.223, 2.909)):
            college_window(x, y, 0.332 if n < 3 else 0.22, 1.223, h, n < 3)
        if n >= 4:
            dormer(x + side * 0.184, top + 0.26, 1.053, 1.442)
    for n in range(3):
        pillar(centre + side * (n + 0.5) * bay, 0.317, top - 0.342, 0.404)
    u = centre + side * (edge + inner) / 2
    w = edge - inner
    strip(u - w / 2, u + w / 2, 6.471, 0.12, 13.992, 0.368, cream)
    strip(u - w / 2, u + w / 2, 0.484, 0.303, 2.323, 0.159, warm)
    for i in (-1, 1):
        for y, h in ((2.168, 2.99), (6.324, 2.974), (10.681, 2.281)):
            college_window(u + i * 2.083, y, 0.421, 1.429, h, y < 10)
    for i in (-1, 0, 1):
        pillar(u + (w / 2 - 0.31) * i, 0.413, 13.304, 0.505)
    cornice(u - w / 2, u + w / 2, 13.467, 0.359)
    semi(u, 13.529, 0.417, w / 2, 1.628, warm)
    arch(u, 13.53, 0.58, w / 2, 1.63, 0.129, chalk)
    arch(u, 13.53, 0.598, w / 2 - 0.111, 1.488, 0.077, stone)
    oval(u, 14.175, 0.563, 0.496, 0.502, 0.073, chalk)
    oval(u, 14.175, 0.643, 0.385, 0.39, 0.042, slate)
    box(u, 14.175, 0.695, 0.058, 0.783, 0.021, cream)
    box(u, 14.175, 0.695, 0.786, 0.058, 0.021, cream)
    # A shallow hip behind the arched pediment. Close both side cheeks.
    for i in (-1, 1):
        v = u + i * w / 2
        add([(v, 13.471, -0.1), (v, 13.471, -4.02), (v, 8.877, -0.08)], [(0, 1, 2)], warm)
    add([(u - w / 2, 13.425, 0.312), (u + w / 2, 13.425, 0.312),
         (u + w / 2, 13.425, -4.481), (u - w / 2, 13.425, -4.481),
         (u, 16.418, -3.621)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], slate)
    for off in (2.12, 9.79, 16.992):
        box(centre + side * off, 16.861, -4.741, 0.783, 2.164, 0.753, "99725d")
        box(centre + side * off, 17.913, -4.741, 0.922, 0.139, 0.898, stone)
cornice(centre - inner, centre + inner, top, 0.178)
save("Paus_Joinery")

# The turquoise college gate, its fanlight and the inscribed panel.
x = centre
box(x, 4.683, 0.216, 2.108, 9.971, 0.146, warm)
semi(x, 8.28, 0.324, 1.399, 0.943, stone)
arch(x, 8.28, 0.413, 1.384, 0.939, 0.156, cream)
panes(x, 6.723, 0.37, 1.428, 1.951, 4, 4, cream, 0.53)
box(x, 2.04, 0.312, 2.418, 4.326, 0.14, charcoal)
for s in (-1, 1):
    u = x + s * 0.597
    box(u, 2.036, 0.389, 1.17, 4.099, 0.119, "258879")
    for y, h in ((0.827, 1.254), (2.783, 2.199)):
        box(u, y, 0.451, 0.901, h, 0.092, "195f58")
        box(u, y, 0.506, 0.807, h - 0.122, 0.04, "28776a")
    rod((x + s * 0.154, 1.162, 0.57), (x + s * 0.154, 1.971, 0.57), 0.024, bronze)
    box(x + s * 1.318, 2.098, 0.443, 0.202, 4.648, 0.204, grey)
semi(x, 4.095, 0.412, 1.202, 0.925, slate)
arch(x, 4.112, 0.532, 1.19, 0.941, 0.222, grey)
for i in range(1, 8):
    a0 = pi * i / 8
    rod((x, 4.107, 0.438), (x + 1.18 * cos(a0), 4.107 + 0.911 * sin(a0), 0.438), 0.019, stone, 5)
for y, text, w in ((5.682, "COLLEGIUM ADRIANI VI PONT. MAX.", 2.197), (5.459, "FUNDATUM ANNO MDXXIII", 1.765)):
    sign(text, x, y, 0.395, w, 0.122, charcoal)
pediment = bay * 2.621
add([(x - pediment, top, 0.266), (x + pediment, top, 0.266), (x, top + 2.559, 0.266)], [(0, 1, 2)], cream)
for s in (-1, 1):
    rod((x + s * pediment, top, 0.442), (x, top + 2.554, 0.442), 0.178, chalk)
    rod((x + s * (pediment - 0.522), top, 0.397), (x, top + 2.319, 0.397), 0.068, stone)
    rod((x - s * 0.534, top + 0.396, 0.495), (x + s * 0.534, top + 1.432, 0.495), 0.062, bronze)
    oval(x + s * 0.523, top + 1.441, 0.502, 0.134, 0.147, 0.067, bronze)
oval(x, top + 0.895, 0.572, 0.382, 0.496, 0.065, stone)
oval(x, top + 1.418, 0.591, 0.277, 0.149, 0.059, bronze)
save("Paus_Gate")
export("Pauscollege", "Paus")

# Salons Georges. The old Tijd à Tijd site occupies the four bays on
# the left of the three joined houses. The awnings remain on bays 1, 2, 4.
a, b, top = -4.57, 23.9, 9.72
groups = ((a, 5.32, 4), (5.32, 15.77, 4), (15.77, b, 3))
strip(a, b, 4.477, 0.026, top + 0.775, 0.189, "a3543b")
save("Salons_Brick")
strip(a, b, 0.113, 0.172, 1.494, 0.134, warm)
strip(a, b, 0.884, 0.226, 0.103, 0.203, stone)
for x in (a + 0.094, 5.32, 15.77, b - 0.143):
    for i in range(32):
        box(x, 0.948 + i * 0.268, 0.161, 0.268 if i % 2 else 0.481, 0.255, 0.123, warm)
save("Salons_Stone")
roof(a, b, top + 0.123, 13.413, 3.65, "674c3d")
save("Salons_Tile")


def sash(u, y, w, h, count):
    panes(u, y, 0.183, w, h, 5, count, cream, thick=0.014)
    box(u, y + h / 2, 0.247, 0.056, h, 0.052, chalk)
    for s in (-1, 1):
        box(u + s * (w / 2 + 0.088), y + h / 2, 0.17, 0.138, h + 0.146, 0.106, warm)
        box(u + s * (w / 2 + 0.129), y + h - 0.047, 0.188, 0.258, 0.117, 0.171, warm)
        if y > 3:
            box(u + s * (w / 2 - 0.088), y - 0.256, 0.204, 0.149, 0.294, 0.226, stone)
    box(u, y + h + 0.085, 0.174, w + 0.303, 0.178, 0.141, warm)
    box(u, y - 0.101, 0.223, w + 0.379, 0.174, 0.334, stone)


def sunshade(u):
    # The lettering lies on the face of the lowered fabric, following
    # the canopy down to the square, with a folded valance below it.
    for s in (-1, 1):
        rod((u + s * 0.73, 1.938, 0.252), (u + s * 0.73, 2.227, 0.952), 0.017, charcoal)
    box(u, 3.14, 0.297, 1.694, 0.123, 0.284, "53443d")
    add([(u - 0.816, 2.223, 0.973), (u + 0.816, 2.223, 0.973),
         (u + 0.816, 3.168, 0.324), (u - 0.816, 3.168, 0.324)], [(0, 1, 2, 3)], "40393a")
    box(u, 2.159, 0.972, 1.631, 0.137, 0.021, "40393a")
    start = len(vertices)
    sign("DE LIBERTAD", u, 2.883, 0.531, 1.469, 0.155, chalk)
    for i in range(start, len(vertices)):
        x, z, y = vertices[i]
        vertices[i] = (x, z + (y - 2.883) * 0.649 / 0.945, y)


cornice(a, b, top, 0.164)
strip(a, b, 3.477, 0.216, 0.145, 0.261, stone)
strip(a, b, 3.998, 0.193, 0.131, 0.196, warm)
for j, (lo, hi, count) in enumerate(groups):
    step = (hi - lo) / count
    for i in range(count):
        u = lo + step * (i + 0.5)
        sash(u, 4.164, 1.182, 2.188, 9)
        sash(u, 7.156, 1.182, 1.877, 8)
        if j == 0 and i == 2:
            door = u
        elif j == 1 and i in (1, 2):
            continue
        else:
            sash(u, 1.036, 1.249, 2.012, 8)
            if j == 0:
                sunshade(u)
    for i in range(3 if j == 0 else 2):
        dormer(lo + (hi - lo) * (i + 0.5) / (3 if j == 0 else 2), top + 0.183, 1.416, 1.664)
for x in (5.678, 16.136, b - 0.468):
    rod((x, 0.143, 0.321), (x, top, 0.321), 0.044, "676661")
save("Salons_Frame")

# Door and red wall case beneath the Bar script. The wide doors farther
# right and raised lettering are part of the former reception rooms.
box(door, 1.513, 0.211, 1.549, 3.321, 0.184, warm)
panes(door, 0.622, 0.324, 1.157, 1.821, 2, 5, chalk, thick=0.048)
panes(door, 2.483, 0.324, 1.157, 0.559, 3, 3, chalk)
box(door, 0.357, 0.338, 1.218, 0.487, 0.094, chalk)
box(door, 0.337, 0.387, 0.974, 0.333, 0.032, cream)
for i in range(2):
    box(door, 0.051 + i * 0.073, 0.342, 1.646, 0.093, 0.609 - 0.225 * i, grey)
rod((door + 0.49, 1.06, 0.462), (door + 0.49, 1.497, 0.462), 0.018, bronze)
box(door - 0.989, 1.664, 0.217, 0.392, 0.626, 0.161, "ac342e")
box(door - 0.989, 1.665, 0.299, 0.324, 0.515, 0.008, "7a2a27")
centre = (5.32 + 15.77) / 2
box(centre, 1.522, 0.259, 4.351, 3.466, 0.181, cream)
for i in range(4):
    panes(centre + (i - 1.5) * 0.991, 0.529, 0.391, 0.932, 1.826, 2, 2)
panes(centre, 2.443, 0.388, 3.936, 0.641, 10, 2)
box(centre, 3.173, 0.323, 4.508, 0.182, 0.429, warm)
for x, name, w, h in ((door, "Bar", 1.146, 0.287), (7.17, "S A L O N S", 2.697, 0.226),
                       (centre, "Georges", 2.594, 0.319), (20.327, "T R A I T E U R", 3.264, 0.214)):
    if name in ("Bar", "Georges"):
        painted_name(name, x, 3.738, 0.316, w, h)
    else:
        sign(name, x, 3.738, 0.316, w, h, chalk)
save("Salons_Letters")
export("SalonsGeorges", "Salons")

# De Werf. The left half keeps three upper windows. The right pair
# includes the shallow three-sided oriel on the first floor.
a, b, top = -9.4, 7.44, 9.8975
# Keep the street door and four dining windows clear through all layers.
tables = json.loads((here.parents[2] / "shared/werf.json").read_text())
bays = [(-7.81, 2.145), (-4.773, 2.145), (-2.29, 2.145), (3.813, 2.821)]
piers = [(a, -8.88), (-6.74, -5.843), (-3.702, -3.361), (-1.22, -0.69), (0.69, 2.403), (5.223, b)]
for left, right in piers:
    strip(left, right, 1.445, 0.016, 4.152, 0.201, "96553c")
for u, w in bays:
    box(u, 0.148, 0.016, w + 0.012, 1.436, 0.201, "96553c")
strip(a, b, 3.232, 0.011, 0.49, 0.201, "96553c")
save("Werf_Brick")
strip(a, b, (top + 3.38) / 2, 0.012, top - 3.38, 0.212, cream)
save("Werf_Lime")
for left, right in ((a, -0.69), (0.69, b)):
    strip(left, right, -0.092, 0.132, 1.018, 0.165, grey)
cornice(a, b, top, 0.221)
for u in (-6.36, -0.371, 4.67):
    dormer(u, top + 0.249, 1.511, 1.412)
for u in (-8.01, -5.132, -2.302, 1.444, 5.283):
    for y, h in ((4.31, 1.982), (7.432, 1.649)):
        if u == 1.444 and y < 5:
            continue
        w = 1.386 if u < 0 else 2.184
        panes(u, y, 0.179, w, h, 2 if u < 0 else 3, 3, chalk, thick=0.073)
        box(u, y - 0.083, 0.235, w + 0.266, 0.096, 0.306, stone)
        box(u, y + h + 0.094, 0.177, w + 0.187, 0.151, 0.133, cream)
    if u > 0:
        box(u, 6.754, 0.189, 2.344, 0.283, 0.095, chalk)
x = 1.444
box(x, 5.336, 0.32, 2.153, 2.251, 0.524, cream)
panes(x, 4.326, 0.614, 1.949, 2.009, 2, 3, chalk)
for side in (-1, 1):
    u = x + 1.281 * side
    # Matched facets on the two cheeks of the bow.
    start = len(vertices)
    box(0, 5.338, 0.008, 0.663, 2.26, 0.113, cream)
    box(0, 5.338, 0.061, 0.511, 1.973, 0.069, glass)
    box(0, 5.738, 0.111, 0.583, 0.069, 0.084, chalk)
    move(start, u, 0, 0.365, side * 0.774)
for y in (4.11, 6.52):
    box(x, y, 0.373, 3.182, 0.156, 0.604, warm)
for u in (a + 0.061, b - 0.074):
    rod((u, -0.177, 0.194), (u, top, 0.194), 0.06, grey)
for u, w in bays:
    panes(u, 0.869, 0.161, w, 2.131, 2, 2, chalk, thick=0.061)
    glazing.pop()
    box(u, 0.788, 0.218, w + 0.17, 0.137, 0.315, stone)
save("Werf_Frame")
for u, w in bays:
    box(u, 1.935, 0.161, w, 2.131, 0.018, "798b95")
save("Werf_ShopGlass")

wood = "875131"
for u in (-0.691, 0.691):
    box(u, 1.219, 0.161, 0.102, 2.648, 0.252, wood)
panes(0, 2.749, 0.262, 1.327, 0.251, 3, 1, cream)
floor_y = tables["floor"]
lift = floor_y - 0.14
start = len(vertices)
# Oak leaf folded back against the inside of the left jamb.
box(-0.641, 1.251, -0.555, 0.071, 2.223, 1.289, wood)
for z in (-0.842, -0.266):
    box(-0.598, 1.631, z, 0.025, 1.197, 0.52, glass)
    box(-0.598, 0.586, z, 0.023, 0.704, 0.52, "624128")
rod((-0.532, 1.04, -1.08), (-0.532, 1.48, -1.08), 0.018, bronze)
move(start, 0, lift, 0)
for i in range(3):
    rise = floor_y - i * 0.166
    box(0, rise - 0.108, 0.276 + i * 0.325, 1.315, 0.216, 0.332, stone)
    box(0, rise - 0.024, 0.438 + i * 0.325, 1.323, 0.046, 0.036, grey)
# Separate curtained doorway on the right, with a round-bar grille.
box(6.37, 1.327, 0.171, 1.356, 3.468, 0.139, charcoal)
strips = ("cc7b72", "b35748", "eeab5a", "689b76", "4b729a", "76578b", "e6ba87")
for i in range(35):
    u = 5.794 + i * 0.034
    box(u, 1.159, 0.274 + 0.021 * cos(i * 1.27), 0.028, 2.381, 0.044, strips[i // 5])
    if i % 2:
        box(u, 2.693, 0.264, 0.021, 0.569, 0.043, grey)
save("Werf_Door")

# Canopy, steel brackets, alternating slats and folded blankets.
strip(a + 0.22, b - 0.231, 3.217, 0.834, 0.081, 1.542, "8f9c95")
strip(a + 0.21, b - 0.22, 3.085, 1.611, 0.214, 0.065, cream)
for i in range(128):
    box(a + 0.294 + i * 0.128, 3.262, 0.843, 0.041, 0.049, 1.546, "9eaaa3")
for u in (-9.126, -6.325, -3.523, -0.768, 2.108, 5.464, 7.081):
    rod((u, 3.913, 0.146), (u, 3.217, 1.536), 0.024, charcoal)
    rod((u, 3.176, 0.163), (u, 3.176, 1.549), 0.034, charcoal)
for k, u in enumerate((-7.782, -4.764, -2.296, 3.781)):
    y = 0.44 - 0.03 * u
    for i in range(5):
        box(u, y + 0.078 * i, 0.29, 2.122, 0.061, 0.064, wood)
        box(u, y, 0.366 + 0.068 * i, 2.122, 0.067, 0.063, "a97345")
    for s in (-1, 1):
        box(u + s * 0.832, y - 0.281, 0.477, 0.082, 0.554, 0.288, charcoal)
    for i in range(3):
        box(u - 0.722, y + 0.059 + i * 0.044, 0.499, 0.399, 0.043, 0.303, strips[k + i])
save("Werf_Canopy")

for row in range(2):
    depth = 1.302 if row == 0 else 0.677
    for i in range(16):
        x = -8.766 + i * 1.01 + row * 0.337
        y = 2.84 - 0.061 * (1 + sin(i * 1.17)) + row * 0.042
        rod((x, 3.147, depth), (x, y + 0.145, depth), 0.009, charcoal, 4)
        colour = ("e5a84c", "be4838", "e47b38", "e2bd59", "ab3946")[(i + 2 * row) % 5]
        rod((x, y - 0.143, depth), (x, y + 0.134, depth), 0.119, colour, 10)
        for h in (y - 0.143, y + 0.134):
            rod((x, h - 0.009, depth), (x, h + 0.009, depth), 0.122, "824230", 10)
save("Werf_Lanterns")

box(1.352, 1.695, 0.197, 1.232, 0.942, 0.155, wood)
box(1.352, 1.695, 0.278, 1.182, 0.897, 0.033, charcoal)
painted_name("dewerf", 1.352, 1.786, 0.31, 1.014, 0.287)
sign("knabbel- en babbelcafé", 1.352, 1.489, 0.31, 0.921, 0.087, cream)
for i in range(5):
    sign("VEDETT", -7.553 + i * 3.277, 3.082, 1.653, 0.688, 0.116, charcoal)
save("Werf_Letters")
# The old café's published photos show both the glassware wall and the
# opposite tables. The distances between them are estimated.
left, right, back = tables["left"], tables["right"], -tables["depth"]
bar_a, bar_b, bar_d = tables["counter"]
oak = "b87640"
dark = "3a251d"
mustard = "e8b541"
floor_start = len(vertices)
strip(left, right, 0.044, back / 2, 0.184, -back + 0.26, dark)
for k in range(25):
    strip(left, right, 0.133, -0.137 - 0.273 * k, 0.014, 0.269, ("9b6846", "ad7950", "b67b50", "a7734b")[k % 4])
move(floor_start, 0, lift, 0)
strip(left, right, 3.258, back / 2, 0.198, -back, "987158")
strip(left, right, 1.65, back, 3.302, 0.154, "e0c393")
for u in (left, right):
    box(u, 1.641, back / 2, 0.144, 3.276, -back, cream)
for i in range(17):
    box(left + 0.31 + i * 0.869, 3.079, back / 2, 0.142, 0.17, -back, dark)
for l, r in piers:
    strip(max(l, left), min(r, right), 1.598, -0.107, 3.204, 0.076, "eed8ae")
for u, w in bays:
    box(u, 0.404, -0.112, w, 0.9, 0.059, "eed8ae")
    box(u, 0.858, -0.121, w + 0.087, 0.057, 0.343, wood)
    for i in (-1, 0, 1):
        box(u + i * w / 2, 1.935, 0.079, 0.049, 2.141, 0.124, dark)
    for y in (0.881, 1.935, 2.99):
        box(u, y, 0.079, w, 0.055, 0.124, dark)
strip(left, right, 3.08, -0.113, 0.18, 0.073, dark)
# Frames and coat hooks on the plaster piers. A red pail hangs near the window.
for i, u in enumerate((-6.29, -3.523, 1.55)):
    box(u, 1.79, -0.162, 0.247, 0.442, 0.063, wood)
    box(u, 1.79, -0.199, 0.201, 0.384, 0.016, cream)
    sign("MENU", u, 1.876, -0.213, 0.161, 0.043, dark, pi)
    for j in range(4):
        box(u, 1.8 - j * 0.039, -0.211, 0.124, 0.008, 0.01, dark)
    rod((u, 2.4, -0.14), (u, 2.4, -0.271), 0.022, bronze)
    rod((u, 2.4, -0.271), (u, 2.471, -0.271), 0.021, bronze)
for u in (-7.23, -4.01, 4.37):
    rod((u, 3.187, -0.402), (u, 2.753, -0.402), 0.007, charcoal)
    rod((u, 2.506, -0.402), (u, 2.765, -0.402), 0.139, "b72220", 12)
    for y in (2.502, 2.719, 2.762):
        rod((u, y, -0.402), (u, y + 0.019, -0.402), 0.146, cream, 12)
for side, wall in ((1, left), (-1, right)):
    for i in range(4):
        x = wall + side * 0.081
        z = -1.32 - i * 1.418
        box(x, 1.936, z, 0.061, 1.328, 0.964, wood)
        box(x + side * 0.035, 1.936, z, 0.017, 1.225, 0.861, cream)
        box(x + side * 0.047, 1.936, z, 0.013, 1.119, 0.764, strips[(i + side) % 7])
        oval(x + side * 0.056, 2.072, z, 0.012, 0.239, 0.237, mustard)
        for k in range(6):
            box(x + side * 0.073, 1.562, z - 0.301 + 0.119 * k, 0.012, 0.233 + 0.172 * sin(i + 2 * k), 0.103, dark)
# Shelves, yellow edging, patterned backs and a high red enamel panel.
bar_start = len(vertices)
strip(bar_a, bar_b, 1.188, -6.73, 2.205, 0.107, "a97643")
for i in range(32):
    for j in range(6):
        k = len(vertices)
        box(0, 0, 0, 0.113, 0.113, 0.014, "dbc48a")
        for t in range(k, len(vertices)):
            x, z, y = vertices[t]
            vertices[t] = (
                bar_a + 0.097 + i * 0.199 + (x - y) * 0.707,
                z + 6.665,
                1.18 + j * 0.184 + (x + y) * 0.707,
            )
for i in range(7):
    box(bar_a + i * 1.065, 1.74, -6.484, 0.046, 1.622, 0.363, dark)
    box(bar_a + i * 1.065, 1.74, -6.298, 0.041, 1.622, 0.016, mustard)
for row in range(5):
    y = 0.963 + row * 0.396
    strip(bar_a, bar_b, y, -6.48, 0.048, 0.391, dark)
    strip(bar_a, bar_b, y, -6.271, 0.034, 0.024, mustard)
    for i in range(6):
        cups = row == 3 or (i == 2 and row == 0)
        if row == 4 and i not in (0, 5):
            continue
        for j in range(5 if cups else 8):
            x = bar_a + i * 1.065 + (j + 0.5) * (0.213 if cups else 0.133)
            h = y + 0.025
            if cups:
                rod((x, h, -6.41), (x, h + 0.137, -6.41), 0.062, (chalk, cream, mustard, "62a8a2")[j % 4])
                rod((x + 0.073, h + 0.035, -6.41), (x + 0.073, h + 0.11, -6.41), 0.018, chalk)
            elif (i + row) % 4 == 0 or row == 4:
                shade = ("387358", "7c3522", "749a64", "883826")[j % 4]
                rod((x, h, -6.42), (x, h + 0.208, -6.42), 0.05, shade, 6)
                rod((x, h + 0.208, -6.42), (x, h + 0.303, -6.42), 0.022, shade, 6)
                box(x, h + 0.1, -6.37, 0.072, 0.076, 0.008, cream)
            else:
                rod((x, h, -6.42), (x, h + 0.162, -6.42), 0.045, "99afae", 6)
                rod((x, h + 0.156, -6.42), (x, h + 0.17, -6.42), 0.046, chalk, 6)
move(bar_start, 0, 0.118, 0)
box(1.418, 2.835, -6.33, 3.621, 0.401, 0.136, "ac2e25")
sign("STELLA ARTOIS", 1.418, 2.835, -6.254, 3.233, 0.307, cream)
# Counter, slats, black serving trays and brass taps.
furniture_start = len(vertices)
strip(bar_a, bar_b, 0.615, bar_d - 0.391, 0.97, 0.735, dark)
strip(bar_a, bar_a + 0.14, 0.615, (bar_d + back) / 2, 0.97, bar_d - back, wood)
for i in range(53):
    box(bar_a + 0.07 + i * 0.12, 0.629, bar_d - 0.02, 0.11, 0.986, 0.046, ("825137", "946443", wood)[i % 3])
strip(bar_a - 0.025, bar_b + 0.025, 1.139, bar_d - 0.354, 0.093, 0.818, oak)
for i in range(6):
    x = -0.299 + i * 0.553
    rod((x, 1.187, -4.927), (x, 1.209, -4.927), 0.215, charcoal, 16)
for x in (-1.18, 3.35, 3.69):
    rod((x, 1.185, -5.17), (x, 1.58, -5.17), 0.044, bronze)
    rod((x, 1.562, -5.34), (x, 1.562, -5.012), 0.03, bronze)
    rod((x, 1.553, -5.312), (x, 1.693, -5.312), 0.024, dark)


# One floor mask for the whole room. Light from the front windows softens
# behind the chair seats. The darkest part stays directly under each foot.
cols, rows = 768, 384
floor_x = left + (np.arange(cols) + 0.5) * (right - left) / cols
floor_z = (np.arange(rows)[:, None] + 0.5) * back / rows
shade = np.zeros((rows, cols))


def shadow(x, z, w, h, opacity):
    # Combine overlapping penumbras by maximum so close feet keep one shadow.
    r2 = ((floor_x - x) / w) ** 2 + ((floor_z - z) / h) ** 2
    np.maximum(shade, opacity * np.exp(-r2), out=shade)


def foot(x, z, radius):
    shadow(x, z - 0.025, radius * 2.8, radius * 3.9, 0.47)
    shadow(x, z, radius, radius, 0.95)


def write_floor():
    # 8-bit grayscale, unfiltered scanlines. The first row faces the street.
    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))

    bar = np.maximum(0, np.maximum(bar_a - floor_x, floor_x - bar_b))
    dist = np.hypot(bar, np.maximum(0, floor_z - bar_d))
    np.maximum(shade, 0.83 * np.exp(-dist / 0.153), out=shade)
    pixels = np.rint(shade * 255).astype(np.uint8)
    raw = b"".join(b"\x00" + row.tobytes() for row in pixels)
    header = struct.pack(">IIBBBBB", cols, rows, 8, 0, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    (here.parent / "static/game/materials/werf-floor.png").write_bytes(png)


def chair(x, z, tint, angle):
    start = len(vertices)
    for i in (-1, 1):
        for j in (-1, 1):
            u, d = i * 0.193, j * 0.194
            foot(x + u * cos(angle) + d * sin(angle), z - u * sin(angle) + d * cos(angle), 0.052)
            rod((i * 0.193, 0.14, j * 0.194), (i * 0.171, 0.586, j * 0.17), 0.019, dark, 5)
        rod((i * 0.179, 0.572, 0.164), (i * 0.183, 1.044, 0.246), 0.021, dark, 5)
    shadow(x, z - 0.075, 0.343, 0.318, 0.42)
    box(0, 0.596, 0, 0.423, 0.059, 0.424, tint)
    for y in (0.844, 0.987):
        box(0, y, 0.211, 0.427, 0.094, 0.035, tint)
    move(start, x, 0, z, angle)


for i, (x, z) in enumerate(tables["tables"]):
    shadow(x, z - 0.12, 0.72, 0.86, 0.69)
    for side in (-1, 1):
        for k in (-1, 1):
            foot(x + side * 0.358, z + k * 0.518, 0.077)
            box(x + side * 0.358, 0.514, z + k * 0.518, 0.069, 0.75, 0.069, dark)
            chair(
                x + side * 0.611,
                z + k * 0.314,
                strips[(i + side + 2 * k) % 7],
                side * pi / 2 + 0.116 * sin(i * 7 + k),
            )
    box(x, 0.916, z, 0.917, 0.087, 1.236, ("c0854b", "a96e39", "c69463")[i % 3])
    box(x, 0.842, z, 0.824, 0.069, 1.125, wood)
    # A roll of kitchen paper, folded menu, two tumblers and enamel bowls.
    rod((x, 0.96, z + 0.24), (x, 1.186, z + 0.24), 0.071, cream, 10)
    rod((x, 1.186, z + 0.24), (x, 1.19, z + 0.24), 0.022, wood)
    box(x, 1.045, z - 0.085, 0.126, 0.17, 0.061, mustard)
    for k in (-1, 1):
        rod((x + 0.226 * k, 0.96, z + 0.06 * k), (x + 0.226 * k, 1.09, z + 0.06 * k), 0.043, "db7a5c", 8)
        rod((x + 0.241 * k, 0.96, z + 0.312 * k), (x + 0.241 * k, 1.02, z + 0.312 * k), 0.109, chalk, 12)
        rod((x + 0.241 * k, 1.02, z + 0.312 * k), (x + 0.241 * k, 1.024, z + 0.312 * k), 0.089, "cd762b", 12)
write_floor()
move(furniture_start, 0, lift, 0)
for i in range(4):
    x = -7.605 + i * 1.486
    box(x, 1.872, -6.69, 1.141, 1.419, 0.08, dark)
    box(x, 1.872, -6.641, 1.019, 1.29, 0.028, strips[i])
    sign(("KOFFIE", "SOEP", "TAART", "THEE")[i], x, 2.185, -6.618, 0.784, 0.158, cream)
    oval(x, 1.705, -6.618, 0.328, 0.289, 0.011, cream)
    oval(x, 1.705, -6.599, 0.277, 0.236, 0.009, wood)
lights = tables["tables"] + [[-0.09, -4.64], [1.68, -4.64], [3.86, -4.64]]
for x, z in lights:
    rod((x, 3.192, z), (x, 2.73, z), 0.014, charcoal, 5)
    rod((x, 2.76, z), (x, 2.691, z), 0.083, bronze)
    # A thin wreath surrounds the exposed lamp, suspended from its fitting.
    for i in range(12):
        t = i * pi / 6
        end = (x + 0.161 * cos(t), 2.562 + sin(t * 3) * 0.033, z + 0.161 * sin(t))
        rod((x, 2.733, z), end, 0.005, bronze, 4)
        oval(*end, 0.047, 0.029, 0.041, ("657630", "899239", mustard)[i % 3], 6)
save("Werf_Room")
for x, z in lights:
    oval(x, 2.582, z, 0.118, 0.139, 0.118, "ffdb8d", 10)
save("Werf_Led")
export("DeWerf", "Werf")
