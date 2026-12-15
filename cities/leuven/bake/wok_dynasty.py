"""L.E. van Arenbergplein 11, Heverlee.

blender -b --factory-startup --python cities/leuven/bake/wok_dynasty.py
"""

import sys
from itertools import pairwise
from math import atan2, cos, hypot, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# 19.50 m on the street tile. Each third has two restaurant windows
# under a projecting bay and one entrance under a flat upstairs window.
left, right = -12.74, 6.76
span, mid = right - left, (left + right) / 2
doors = [-7.51, -1.01, 5.49]
entrance = doors[1]
bays = [x - 3.013 for x in doors]
windows = [b + delta for b in bays for delta in [-0.948, 0.948]]
clay, aged = "b55b40", "99412e"
cream, ivory, trim = "e4d8c6", "f0e2c9", "bba892"
graphite, black, zinc = "373538", "202023", "77736c"
sill, blue, base = "98958f", "7995a6", "8c8a83"
honey, light = "ffd693", "fff2cd"


def ground(x):
    return 0.008 - 0.0199 * x


# Canted bays. Work on each of the three vertical faces in turn.
plan = [(-1.833, 0.087), (-0.936, 0.844), (0.936, 0.844), (1.833, 0.087)]


def facets(u):
    for (x, z), (qx, qz) in pairwise(plan):
        mark = len(vertices)
        yield hypot(qx - x, qz - z)
        move(mark, u + (x + qx) / 2, 0, (z + qz) / 2, -atan2(qz - z, qx - x))


def slab(u, y, h, overhang, colour):
    # Solid head, spandrel or sill. A single shared footprint gives
    # a closed mitre at each change of direction.
    points = [
        (u + x + (overhang if x > 0 else -overhang), v, z + overhang)
        for v in [y - h / 2, y + h / 2]
        for x, z in plan
    ]
    add(points, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], colour)


box(mid, 5.662, 0.017, span, 10.446, 0.134, clay)
for b in bays:
    slab(b, 7.212, 6.49, -0.007, aged)
    for w in facets(b):
        for i in range(round(w / 0.135)):
            x = w * ((i + 0.5) / round(w / 0.135) - 0.5)
            box(x, 7.322, 0.008, 0.103, 0.58, 0.022, clay)
save("Wok_Brick")

# The survey tile has a gable set 1.86 m back from a flat lip.
# Turn down the front pitch to the new cornice, meeting the same ridge.
corners = [
    (left, 10.961, 0.39),
    (right, 10.961, 0.39),
    (right, 10.882, -1.91),
    (left, 10.882, -1.91),
    (-2.82, 13.982, -1.89),
]
add(corners, [(0, 1, 4), (1, 2, 4), (3, 0, 4)], "514d4e")
for corner in corners[:2]:
    rod(corner, corners[4], 0.063, "4a4849")
save("Wok_Tile")

# Continuous courses run behind the bays, flush with the entrance heads.
for y, h, d, c in [
    (4.004, 0.139, 0.161, zinc),
    (4.953, 0.077, 0.118, cream),
    (6.661, 0.097, 0.117, cream),
    (8.192, 0.083, 0.118, cream),
    (9.728, 0.085, 0.118, cream),
    (10.629, 0.127, 0.167, trim),
    (10.744, 0.103, 0.229, ivory),
    (10.845, 0.133, 0.294, "574e47"),
    (10.952, 0.097, 0.372, graphite),
]:
    box(mid, y, d, span, h, (d - 0.052) * 1.41, c)
for b in bays:
    for y, h, over, c in [
        (3.996, 0.104, 0.04, graphite),
        (4.088, 0.083, 0.049, sill),
        (4.158, 0.085, 0.017, trim),
        (4.791, 0.108, 0.022, cream),
        (4.884, 0.123, 0.064, ivory),
        (6.936, 0.156, 0.033, cream),
        (7.027, 0.049, 0.043, trim),
        (7.704, 0.146, 0.041, ivory),
        (7.819, 0.096, 0.073, trim),
        (9.987, 0.148, 0.055, cream),
        (10.109, 0.115, 0.083, trim),
        (10.208, 0.089, 0.129, graphite),
        (10.289, 0.067, 0.153, zinc),
    ]:
        slab(b, y, h, over, c)
    for x, z in plan:
        box(b + x, 7.096, z, 0.178, 5.806, 0.152, cream)
        for y in [4.858, 7.768, 10.058]:
            box(b + x, y, z, 0.233, 0.146, 0.241, ivory)
    for w in facets(b):
        for y in [4.508, 7.351]:
            for side in (-1, 1):
                box((w / 2 - 0.078) * side, y, 0.029, 0.158, 0.57, 0.066, cream)
for x in doors:
    for y in [4.866, 7.938]:
        box(x, y, 0.155, 1.601, 0.142, 0.197, sill)
        box(x, y + 0.096, 0.124, 1.435, 0.092, 0.084, trim)
        box(x, y + 2.123, 0.137, 1.548, 0.147, 0.122, cream)
for x in [left + 0.121, left + 6.506, left + 13.007, right - 0.096]:
    rod((x, ground(x) - 0.042, 0.157), (x, 10.899, 0.157), 0.047, zinc)
    for y in [0.546, 2.38, 4.24, 6.45, 8.52, 10.31]:
        box(x, y, 0.159, 0.128, 0.045, 0.155, graphite)
save("Wok_Bands")

# Six cellar vents and three independent stone flights follow the slope.
box(mid, 0.081, 0.069, span, 1.166, 0.149, base)
for b in bays:
    box(b - 0.029, 1.184, 0.114, 4.314, 0.104, 0.077, trim)
for x in windows:
    box(x, 0.498, 0.144, 0.802, 0.413, 0.094, sill)
    box(x, 0.489, 0.194, 0.718, 0.321, 0.023, "353538")
    box(x, 1.209, 0.208, 1.702, 0.123, 0.286, sill)
    for side in [-1, 1]:
        box(x + side * 0.782, 1.36, 0.121, 0.137, 0.232, 0.123, cream)
    box(x, 3.519, 0.161, 1.668, 0.128, 0.194, "6b6864")
for x in doors:
    start = ground(x)
    for i in range(3):
        h = 0.137 * (i + 1)
        z = 0.815 - i * 0.242
        box(x, start + h / 2 - 0.041, z / 2, 1.622, h + 0.082, z, sill)
        box(x, start + h - 0.027, z - 0.024, 1.643, 0.05, 0.083, "b9b4a8")
    for s in [-1, 1]:
        box(x + s * 0.817, start + 0.428, 0.175, 0.139, 0.68, 0.197, base)
        box(x + s * 0.817, start + 0.782, 0.195, 0.162, 0.091, 0.231, sill)
    box(x, 3.519, 0.143, 1.731, 0.147, 0.172, zinc)
save("Wok_Stone")

# Reproduce the unequal fanlights. The pale upper floor picks up sky
# reflections while lower panes retain the amber dining room behind them.
for b in bays:
    for w in facets(b):
        for y, h in [(5.904, 1.916), (8.89, 2.029)]:
            box(0, y, 0.048, w - 0.16, h, 0.035, blue if y > 8 else "415464")
for x in doors:
    for y in [5.933, 9.006]:
        box(x, y, 0.126, 1.362, 1.957, 0.038, "4b5963" if y < 8 else blue)
for x in [-5.368, -0.319]:
    box(x, 11.413, -0.019, 1.331, 0.779, 0.038, "48555e")
save("Wok_Glass")


def sash(y, width, height, z):
    for s in [-1, 1]:
        box(s * (width / 2 - 0.037), y, z, 0.068, height, 0.077, graphite)
        box(0, y + s * (height / 2 - 0.031), z, width, 0.068, 0.071, graphite)
    box(0, y + 0.264, z, width, 0.054, 0.084, graphite)
    box(0, y + 0.362, z, width, 0.031, 0.072, graphite)
    if width > 1.3:
        for i in [-1, 1]:
            box(i * width / 6, y + 0.641, z, 0.028, 0.626, 0.058, "5f5851")


for b in bays:
    for w in facets(b):
        for y, h in [(5.904, 1.916), (8.89, 2.029)]:
            sash(y, w - 0.139, h, 0.088)
for x in doors:
    mark = len(vertices)
    for y in [5.933, 9.006]:
        sash(y, 1.398, 1.965, 0.167)
    move(mark, x, 0, 0)
for x in [-5.368, -0.319]:
    box(x, 11.408, -0.672, 1.5, 0.922, 1.236, graphite)
    box(x, 11.901, -0.661, 1.682, 0.096, 1.427, zinc)
    box(x, 11.408, 0.024, 0.054, 0.824, 0.064, graphite)
    for s in [-1, 1]:
        box(x + s * 0.693, 11.408, 0.003, 0.073, 0.829, 0.127, "565451")
for x in windows:
    for i in range(-2, 3):
        rod((x + i * 0.118, 0.344, 0.217), (x + i * 0.118, 0.645, 0.217), 0.012, black, 5)
    box(x, 2.379, 0.101, 1.544, 2.166, 0.03, black)
    for s in (-1, 1):
        box(x + s * 0.731, 2.367, 0.182, 0.087, 2.167, 0.133, graphite)
        box(x, 2.369 + s * 1.031, 0.179, 1.463, 0.065, 0.132, graphite)
    box(x, 2.57, 0.203, 1.433, 0.062, 0.1, graphite)
    box(x, 2.658, 0.206, 1.433, 0.023, 0.079, "625342")
    for s in [-1, 1]:
        box(x + s * 0.217, 3.02, 0.191, 0.026, 0.791, 0.092, "423e37")
save("Wok_Joinery")

# Dining room screens below the transoms, with drawn pendant lamps and
# silhouettes of the place settings. The lettering sits on the outer glass.
for i, x in enumerate(windows):
    box(x, 1.951, 0.129, 1.395, 1.19, 0.014, "513933" if i % 2 else "65402f")
    box(x, 3.015, 0.129, 1.395, 0.865, 0.015, "956841")
    for s in [-1, 1]:
        box(x + s * 0.517, 2.964, 0.145, 0.096, 0.767, 0.017, "56382a")
    box(x, 1.512, 0.144, 1.371, 0.056, 0.025, "996342")
    for dx in [-0.397, 0.354]:
        box(x + dx, 1.56, 0.156, 0.316, 0.024, 0.016, "ded1ba")
        box(x + dx, 1.58, 0.156, 0.23, 0.033, 0.016, ivory)
        rod((x + dx + 0.14, 1.56, 0.154), (x + dx + 0.14, 1.697, 0.154), 0.008, trim, 5)
        box(x + dx + 0.14, 1.723, 0.154, 0.073, 0.053, 0.019, "90735a")
        rod((x + dx, 3.14, 0.152), (x + dx, 3.44, 0.152), 0.008, black, 4)
        box(x + dx, 3.081, 0.148, 0.221, 0.115, 0.019, "9c673a")
        for k in range(5):
            box(x + dx + (k - 2) * 0.046, 3.075, 0.163, 0.012, 0.124, 0.014, "62442c")
    if i >= 2:
        sign("W", x - 0.196, 2.086, 0.242, 0.218, 0.221, cream)
        sign("K", x + 0.19, 2.086, 0.242, 0.161, 0.221, cream)
        sign("DYNASTY", x, 1.893, 0.243, 0.553, 0.092, cream)
        for k in range(14):
            a, b = 0.32 + 0.405 * k, 0.32 + 0.405 * (k + 1)
            rod(
                (x + 0.094 * cos(a), 2.086 + 0.101 * sin(a), 0.247),
                (x + 0.094 * cos(b), 2.086 + 0.101 * sin(b), 0.247),
                0.013 - 0.00048 * k,
                "d44427",
                5,
            )
save("Wok_Dining")
for x in windows:
    box(x, 2.38, 0.191, 1.406, 2.09, 0.009, "89999c")
save("Wok_Screen")

# Glazed restaurant entrance between two pairs of windows. The side
# entrances end in separate steps and have no canopy.
for x in doors:
    y = ground(x) + 0.411
    top = 3.46
    centre = (top + y) / 2
    box(x, centre, 0.127, 1.524, top - y, 0.077, black)
    for s in [-1, 1]:
        box(x + s * 0.727, centre, 0.189, 0.091, top - y, 0.116, graphite)
        u = x + s * 0.342
        box(u, (y + 2.691) / 2, 0.163, 0.671, 2.691 - y, 0.065, graphite)
        box(u, (y + 3.173) / 2, 0.186, 0.519, 2.155 - y, 0.033, "91623b" if x == entrance else "4d575b")
        box(u, 2.996, 0.172, 0.603, 0.493, 0.033, "956545" if x == entrance else "454d54")
        box(u, y + 0.216, 0.203, 0.495, 0.305, 0.029, "252429")
        box(u, 1.815, 0.204, 0.48, 0.046, 0.023, "423a32")
        rod((x + s * 0.119, 1.145, 0.264), (x + s * 0.119, 1.553, 0.264), 0.021, "ae8c5c")
        for h in [1.157, 1.548]:
            rod((x + s * 0.119, h, 0.201), (x + s * 0.119, h, 0.269), 0.016, zinc)
    box(x, 2.687, 0.197, 1.435, 0.12, 0.072, "2f2c29")
    box(x, 3.277, 0.212, 1.481, 0.115, 0.104, graphite)
    box(x - 0.843, 1.615, 0.147, 0.162, 0.374, 0.121, zinc)
    for h in [1.512, 1.617, 1.721]:
        box(x - 0.843, h, 0.213, 0.117, 0.037, 0.021, black)
box(entrance + 0.913, 2.773, 0.138, 0.204, 0.189, 0.078, black)
sign("11", entrance + 0.913, 2.773, 0.183, 0.127, 0.106, ivory)
save("Wok_Doors")

# Bracketed fascia across the last two canted windows. Keep the centre
# clear of the sash sills and of the separate left and right entrances.
label = -1.071
box(label, 4.474, 0.921, 10.209, 0.713, 0.095, "332c28")
for y in [4.131, 4.826]:
    box(label, y, 0.982, 10.249, 0.044, 0.116, zinc)
for x in [-5.773, -3.288, -0.927, 1.376, 3.663]:
    box(x, 4.424, 0.515, 0.048, 0.077, 0.852, graphite)
    rod((x, 4.807, 0.978), (x, 5.072, 1.353), 0.024, black)
    box(x, 5.018, 1.353, 0.33, 0.06, 0.154, graphite)
    for side in [-1, 1]:
        rod((x + side * 0.124, 4.801, 0.95), (x, 5.073, 1.32), 0.013, zinc, 6)

# Triangular canvas awning, scalloped edge and wall menu box.
for side in [-1, 1]:
    u = entrance + side * 1.034
    add([(u, 3.492, 0.173), (u, 3.012, 0.173), (u, 3.012, 1.414)], [(0, 1, 2)], "2e2928")
    rod((u, 3.011, 0.133), (u, 3.011, 1.416), 0.018, black)
add(
    [(entrance + u, y, d) for u in [-1.038, 1.038] for y, d in [(3.517, 0.139), (3.029, 1.435)]],
    [(0, 1, 3, 2)],
    "333032",
)
box(entrance, 2.948, 1.417, 2.079, 0.176, 0.045, "242326")
for k in range(13):
    dx = entrance - 0.962 + k * 0.16
    rod((dx, 2.888, 1.397), (dx, 2.888, 1.434), 0.078, "242326", 10)
sign("RESTAURANT", entrance, 2.95, 1.447, 1.85, 0.115, ivory)
board = entrance - 1.128
box(board, 1.89, 0.242, 0.709, 0.824, 0.209, graphite)
box(board, 1.89, 0.355, 0.635, 0.743, 0.032, "632920")
sign("WOK", board, 2.117, 0.381, 0.443, 0.139, ivory)
sign("DYNASTY", board, 1.971, 0.381, 0.432, 0.076, ivory)
for i in [-1, 0, 1]:
    box(board + i * 0.179, 1.739, 0.389, 0.136, 0.181, 0.022, cream)
    for k in range(3):
        box(board + i * 0.179, 1.764 - 0.042 * k, 0.404, 0.098, 0.014, 0.014, "994f35")
save("Wok_Fascia")

# Chalkboard on two folding supports, offset from the line of the step.
for side in [-1, 1]:
    x = side * 0.352
    for fold in [-1, 1]:
        rod((x, -0.034, fold * 0.238), (x, 1.231, 0), 0.021, black)
    box(x, 0.068, 0, 0.066, 0.042, 0.498, graphite)
box(0, 1.204, 0, 0.823, 0.076, 0.085, "49382c")
box(0, 0.716, 0, 0.752, 0.99, 0.094, black)
for y in [0.223, 1.193]:
    box(0, y, 0.051, 0.77, 0.038, 0.049, "745645")
for dx in [-0.35, 0.35]:
    box(dx, 0.713, 0.051, 0.039, 0.976, 0.049, "745645")
sign("WOK", 0, 1.056, 0.059, 0.465, 0.128, honey)
sign("DYNASTY", 0, 0.928, 0.059, 0.48, 0.069, ivory)
for i, s in enumerate([0.469, 0.393, 0.533, 0.439, 0.511, 0.32, 0.377, 0.493, 0.344]):
    box(-0.286 + s / 2, 0.804 - i * 0.054, 0.055, s, 0.014, 0.012, "dfd6ba" if i in (0, 4) else "b2c2b9")
move(0, -3.68, ground(-3.68), 1.66, -0.38)
save("Wok_Menu")

# Warm downlights in the spaces between the openings.
lamps = [left + 0.249, -8.591, -6.346, -2.059, 0.129, 4.207, 6.525]
for x in lamps:
    for y in [3.593, 6.682, 9.713]:
        box(x, y, 0.149, 0.143, 0.216, 0.119, graphite)
        box(x, y, 0.229, 0.127, 0.186, 0.079, "96745d")
        box(x, y + 0.086, 0.238, 0.144, 0.034, 0.108, "d6c6ab")
save("Wok_Fittings")
for x in lamps:
    for y in [3.593, 6.682, 9.713]:
        box(x, y - 0.092, 0.236, 0.123, 0.064, 0.091, honey)
for x in [-5.773, -3.288, -0.927, 1.376, 3.663]:
    box(x, 4.981, 1.353, 0.291, 0.022, 0.139, honey)
for x in windows:
    for dx in [-0.397, 0.354]:
        box(x + dx, 3.017, 0.156, 0.213, 0.023, 0.023, honey)
sign("WOK DYNASTY RESTAURANT", label, 4.479, 0.981, 9.929, 0.523, light)
save("Wok_Led")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/WokDynasty.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
