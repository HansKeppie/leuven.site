"""Kerkstraat 62, Kessel-Lo, September 2024.

blender -b --factory-startup --python cities/leuven/bake/rudi.py
"""

import sys
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, save, sign, turned

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(240)
left, right = -2.794, 2.77
door = 1.916
jamb = -0.822
ash, stone, pale, shadow = "858287", "a7a4a0", "ccc8be", "615d5e"
white, ivory, steel, zinc = "fffef9", "f0ece1", "c4c6cc", "9097a2"
ink, black, coal, iron, lead = "131219", "1c1c24", "24262b", "3c3b42", "54545e"
brick, clay, umber = "c46745", "b1704e", "813c33"
glass = "45515e"


def finish(kind):
    save("Rudi_" + kind)


def quad(pts, col):
    add(pts, [(0, 1, 2, 3)], col)


def bay(a, b, base, top, front, col, t=0.215):
    box((a + b) / 2, (base + top) / 2, front - t / 2, b - a, top - base, t, col)


def frame(x, y, z, w, h, d, r, col):
    for k in (-1, 1):
        box(x + k * (w - r) / 2, y, z, r, h, d, col)
        box(x, y + k * (h - r) / 2, z, w - 2 * r, r, d, col)


# The tall recess and high right fanlight end below a single brick
# spandrel. Leave holes through the reveals at both levels.
for a, b, lo, hi in [
    (left, -2.36, 0.259, 4.016),
    (0.716, 1.228, 0.259, 4.016),
    (2.604, right, 0.259, 4.016),
    (1.228, 1.503, 2.514, 3.538),
    (2.329, 2.604, 2.514, 3.538),
    (1.228, 2.604, 3.538, 4.016),
    (left, right, 4.016, 4.968),
    (left, -1.993, 4.968, 6.491),
    (2.016, right, 4.968, 6.491),
    (left, right, 6.491, 7.36),
]:
    bay(a, b, lo, hi, 0.034, clay)
for a, b in [(left, -2.36), (0.716, 1.228), (2.604, right)]:
    bay(a, b, -0.32, 0.259, 0.055, stone)
# Front edges of the city mesh and GRB differ by a few centimetres.
for a, b in [(-2.844, left), (right, 2.836)]:
    bay(a, b, -0.32, 7.35, 0.037, umber)
finish("FineStone")
# Model the unusually thin stretcher courses. Vary only the fired
# faces and keep a darker clay bed visible in the joints.
palette = ["ca805e", "cc7954", "d7895c", "be704c", "ca7959", "ce7b55", "ce815d"]
for i in range(120):
    lo = 0.259 + i * 0.059
    hi = lo + 0.052
    runs = [(left, right)]
    if lo < 4.016:
        runs = [(left, -2.36), (0.716, 1.228), (2.604, right)]
        if lo > 3.538:
            runs.append((1.228, 2.604))
        elif lo > 2.514:
            runs.extend([(1.228, 1.503), (2.329, 2.604)])
    elif lo < 6.491 and hi > 4.968:
        runs = [(left, -1.993), (2.016, right)]
    for a, b in runs:
        u = left - i % 2 * 0.123
        while u < b:
            v = u + 0.238
            start, end = max(u, a), min(v, b)
            if end > start:
                quad(
                    [(start, lo, 0.042), (end, lo, 0.042), (end, hi, 0.042), (start, hi, 0.042)],
                    rng.choice(palette),
                )
            u += 0.246
finish("Courses")

# Belgian stone returns in pieces. The right fanlight has a narrow
# curved crown with a dropped keystone below the upstairs sill.
for x, w, h, n in [(jamb, 3.076, 4.016, 5), (door, 1.376, 2.514, 3)]:
    for s in [-1, 1]:
        t = 0.125 if x == jamb else 0.154
        centre = x + s * (w - t) / 2
        box(centre, (h - t - 0.195) / 2, -0.108, t - 0.003, h - t + 0.195, 0.33, shadow)
        for i in range(n):
            dy = (h - t + 0.195) / n
            box(
                centre,
                -0.195 + dy * (i + 0.5),
                -0.106,
                t,
                dy - 0.006,
                0.346,
                rng.choice([stone, "a39f9c", "a49f9e"]),
            )
    box(x, h - t / 2, -0.102, w, t, 0.347, stone)
    if x == jamb:
        box(x, 0.112, -0.073, w - 2 * t, 0.389, 0.476, shadow)
        box(x, 0.298, -0.054, w - 2 * t, 0.05, 0.472, pale)
box(door, 0.024, 0.094, 1.402, 0.254, 0.413, stone)
box(door, 0.147, 0.072, 1.438, 0.042, 0.464, pale)
box(door, 0.221, -0.077, 1.138, 0.167, 0.306, shadow)
box(door, 0.307, -0.068, 1.137, 0.056, 0.321, stone)
# The transom and the two stepped stone blocks stand proud of the brick.
box(door, 2.478, -0.082, 1.453, 0.141, 0.403, stone)
for k in [-1, 1]:
    box(door + k * 0.421, 3.015, -0.051, 0.109, 0.968, 0.258, stone)
for i in range(16):
    a = pi * i / 16
    b = pi * (i + 1) / 16
    arc = [
        (door + r * cos(t), 3.49 + h * sin(t), 0.086)
        for t, r, h in [(a, 0.49, 0.158), (b, 0.49, 0.158), (b, 0.369, 0.073), (a, 0.369, 0.073)]
    ]
    quad(arc, stone)
    quad([arc[2], arc[3], (*arc[3][:2], -0.09), (*arc[2][:2], -0.09)], shadow)
quad(
    [
        (door - 0.068, 3.547, 0.095),
        (door + 0.068, 3.547, 0.095),
        (door + 0.139, 3.839, 0.095),
        (door - 0.139, 3.839, 0.095),
    ],
    stone,
)
box(door, 3.86, 0.017, 0.278, 0.046, 0.169, pale)
box(door, 3.786, 0.109, 0.136, 0.092, 0.043, shadow)
box(door, 3.793, 0.142, 0.121, 0.023, 0.04, zinc)
# One broad window with stone cheeks, a thin sill and projecting keys.
box(0.0115, 4.974, -0.035, 4.115, 0.091, 0.338, ash)
frame(0.0115, 5.739, -0.054, 4.009, 1.544, 0.264, 0.098, stone)
for s in [-1, 1]:
    x = 0.0115 + s * 1.196
    box(x, 5.737, -0.083, 0.252, 1.346, 0.119, stone)
    box(x, 4.924, 0.055, 0.274, 0.197, 0.159, ash)
    box(x, 4.901, 0.145, 0.222, 0.1, 0.036, pale)
    for k in (-1, 0, 1):
        box(x, 5.737 + k * 0.346, -0.013, 0.253, 0.009, 0.027, shadow)
finish("Stonework")
# Stone jambs return into the shadow beyond the three bands of
# frosted squares, a brushed letter plate and a long cylindrical pull.
frame(door, 1.367, -0.179, 1.074, 2.098, 0.097, 0.069, iron)
box(door, 1.367, -0.202, 0.948, 1.966, 0.081, black)
for y in (0.806, 1.356, 1.903):
    for i in [-2, -1, 0, 1, 2]:
        x = door + i * 0.136
        box(x, y, -0.154, 0.135, 0.117, 0.022, iron)
        box(x, y, -0.141, 0.129, 0.111, 0.011, "839f9d")
box(door, 1.081, -0.139, 0.389, 0.081, 0.035, steel)
box(door, 1.069, -0.111, 0.35, 0.027, 0.023, lead)
box(door, 1.096, -0.103, 0.367, 0.037, 0.021, zinc)
for y in (1.001, 1.858):
    rod((door - 0.404, y, -0.17), (door - 0.404, y, -0.074), 0.018, steel)
rod((door - 0.404, 0.903, -0.074), (door - 0.404, 1.953, -0.074), 0.016, steel, 12)
frame(door, 3.059, 0.028, 0.742, 1.009, 0.029, 0.045, coal)
box(door - 0.626, 1.437, 0.072, 0.089, 0.215, 0.024, pale)
box(door + 0.61, 1.627, 0.081, 0.128, 0.093, 0.017, white)
sign("62", door + 0.61, 1.627, 0.091, 0.088, 0.058, coal)
finish("Door")


# Mitred matchboards on the recessed left leaf, the continuous
# spandrel and the triangular infill in the upper right pane.
def plank(a, b, lo, hi, slope, z, clip=None):
    pitch = 0.122
    base = lo - max(0, slope) * (b - a)
    while base < hi - min(0, slope) * (b - a):
        pts = [(x, base + (x - a) * slope + t) for x, t in [(a, 0), (b, 0), (b, pitch - 0.008), (a, pitch - 0.008)]]
        for direction, y in ((1, lo), (-1, hi)):
            out = []
            for j, (x, v) in enumerate(pts):
                u, w = pts[j - 1]
                if (v > y) != (w > y):
                    out.append((u + (x - u) * (y - w) / (v - w), y))
                if (v - y) * direction > 0:
                    out.append((x, v))
            pts = out
        if len(pts) > 2 and (clip is None or base < clip):
            add(
                [(x, y, z) for x, y in pts],
                [tuple(range(len(pts)))],
                rng.choice(["3a3b45", "393842", "42404a", "323338"]),
            )
        base += pitch


frame(jamb, 2.093, -0.104, 2.83, 3.583, 0.099, 0.071, black)
frame(jamb, 3.407, -0.21, 2.822, 0.892, 0.239, 0.062, black)
box(jamb, 2.115, -0.098, 0.087, 3.475, 0.116, coal)
box(jamb, 2.613, -0.138, 2.716, 0.811, 0.098, ink)
for y in [2.223, 3.001]:
    box(jamb, y, -0.075, 2.71, 0.058, 0.081, iron)
plank(-2.17, jamb, 2.254, 2.971, 0.714, -0.082)
plank(jamb, 0.526, 2.254, 2.971, -0.714, -0.082)
box(-1.519, 1.287, -0.257, 1.382, 1.956, 0.065, ink)
frame(-1.519, 1.289, -0.166, 1.366, 1.926, 0.167, 0.056, coal)
plank(-2.143, -0.893, 0.393, 2.187, 0.758, -0.214)
plank(-0.78, 0.516, 3.027, 3.794, 0.592, -0.068, clip=3.085)
box(-0.159, 0.335, -0.142, 1.269, 0.044, 0.288, black)
finish("Gate")
# The upper panes and fanlight have fine dark profiles. A gathered
# curtain sits beyond the chevrons in the first-floor right window.
for a, b in [(-1.899, -1.301), (-1.06, 1.083), (1.324, 1.922)]:
    frame((a + b) / 2, 5.745, -0.151, b - a, 1.377, 0.108, 0.059, coal)
box(0.011, 5.742, -0.105, 0.056, 1.309, 0.047, black)
for y in [4.835, 5.004]:
    rod((left, y, 0.081), (right, y, 0.081), 0.013, iron)
for x in [-2.661, -1.201, 1.187, 2.664]:
    box(x, 4.835, 0.069, 0.055, 0.098, 0.091, iron)
for i in range(10):
    x = -0.131 + i * 0.064
    box(x, 3.396, -0.229 + 0.016 * sin(i * pi / 2), 0.068, 0.748, 0.073, ivory if i % 2 else stone)
finish("Frames")
box(door, 3.049, -0.019, 0.748, 1.014, 0.045, "263543")
for x in [-1.519, -0.161]:
    box(x, 3.414, -0.311, 1.365, 0.877, 0.018, glass)
box(0.011, 5.737, -0.205, 3.842, 1.368, 0.031, "5c6e7c")
finish("Glass")

# Let the visitor see the flowers through the display. The card sits
# inside the pane. Its fine type is represented by short pale strokes.
for x0, x1, y0, y1, z in [(-0.783, 0.516, 0.361, 2.201, -0.129), (-0.78, 0.518, 3.033, 3.797, -0.114)]:
    quad([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], "527084")
finish("Screen")
bay(-0.849, 0.609, 0.224, 2.285, -1.571, "272631")
for x in [-0.819, 0.57]:
    box(x, 1.281, -0.877, 0.086, 1.936, 1.605, iron)
for y in [0.308, 2.242]:
    box(-0.151, y, -0.883, 1.422, 0.089, 1.591, iron)
box(-0.409, 1.523, -0.955, 0.429, 0.884, 0.192, "62534d")
box(-0.409, 1.525, -0.852, 0.363, 0.818, 0.037, "394553")
box(-0.121, 0.787, -0.874, 1.302, 0.858, 0.216, "4d443d")
box(-0.121, 1.205, -0.843, 1.296, 0.057, 0.331, "79675e")
for i, col in enumerate((ash, lead, brick, ash)):
    x = 0.11 + i * 0.079
    turned(x, 1.222, -0.813, [(0, 0.033), (0.121, 0.034), (0.144, 0.022), (0.182, 0.022)], col, 8)
box(-0.565, 1.839, -0.149, 0.294, 0.388, 0.021, black)
sign("Rudi", -0.565, 1.911, -0.135, 0.191, 0.047, ivory)
for j in range(6):
    box(-0.565, 1.846 - 0.026 * j, -0.134, 0.171 - 0.017 * (j % 3), 0.007, 0.002, pale)
finish("Display")
# Tufts of varying heights, with a folded blade along each curved stem.
for x0, rad, h in [(-0.527, 0.137, 0.493), (-0.231, 0.117, 0.346), (0.09, 0.179, 0.704), (0.342, 0.096, 0.408)]:
    turned(
        x0,
        0.349,
        -0.415,
        [(0, rad * 0.66), (0.232, rad), (0.238, rad * 1.07), (0.261, rad * 1.07)],
        rng.choice([stone, lead, ash]),
        9,
    )
    for k in range(27):
        t = k * 2.39
        spread = rad * rng.uniform(0.219, 1.247)
        rise = h * rng.uniform(0.482, 1.017)
        tip = rng.uniform(-0.041, 0.076)
        points = []
        for f, w in [(0, 0.011), (0.313, 0.021), (0.732, 0.017), (1, 0.0006)]:
            dx = spread * (0.252 + 0.851 * f * f)
            y = 0.571 + rise * (2 * f - f * f) - tip * f * f * f
            for side in (-1, 1):
                points.append((x0 + cos(t) * dx + side * w * sin(t), y, -0.415 + sin(t) * dx - side * w * cos(t)))
        add(
            points,
            [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6)],
            rng.choice(["586523", "63882d", "9aaf43", "8b9831", "456434"]),
        )
    if h > 0.6:
        continue
    for i in range(4):
        x = x0 + rng.uniform(-rad, rad)
        y = 0.634 + rng.uniform(0.743, 1.124) * h
        z = -0.321 + rng.uniform(-0.094, 0.035)
        rod((x0, 0.576, -0.415), (x, y, z), 0.006, "5e7d35", 5)
        for k in range(5):
            a = 2 * pi * k / 5
            oval(
                x + 0.018 * cos(a),
                y + 0.019 * sin(a),
                z,
                0.016,
                0.017,
                0.024,
                rng.choice(["fb819c", "f45e84", "e0496a"]),
                5,
            )
        oval(x, y, z + 0.019, 0.012, 0.011, 0.012, "fac971", 5)
finish("Grasses")

# The low extension reaches the back of the GRB outline. Join the
# generated party walls above its roof and beneath the cross ridge.
ridge = -4.668
for k in [-1, 1]:
    x = 2.718 * k
    box(x, 3.486, -4.68, 0.243, 7.618, 9.416, brick)
    box(x, 2.729, -11.871, 0.243, 5.928, 4.994, brick)
    box(x, 5.701, -11.871, 0.262, 0.074, 5.012, ash)
    add([(x, 7.204, 0.102), (x, 9.739, ridge), (x, 7.204, -9.538)], [(0, 1, 2)], clay)
for y, z, h in [(3.482, -9.353, 7.618), (1.47, -14.266, 3.59)]:
    box(0, y, z, 5.564, h, 0.179, clay)
box(2.353, 8.256, -3.364, 0.504, 2.361, 0.639, clay)
box(-1.295, 7.436, -1.322, 2.01, 1.41, 2.176, ash)
finish("Brick")

for z in [0.279, -9.525]:
    quad([(-2.836, 7.28, z), (2.836, 7.28, z), (2.836, 9.849, ridge), (-2.836, 9.849, ridge)], "ae5944")
finish("Tile")
rod((-2.828, 9.854, ridge), (2.832, 9.854, ridge), 0.097, "944736")
for z in [0.248, -9.437]:
    box(0, 7.275, z, 5.678, 0.223, 0.412, ivory)
    box(0, 7.388, z, 5.689, 0.065, 0.431, zinc)
    box(0, 7.143, z, 5.664, 0.052, 0.417, ash)
for x in [-2.741, 2.722]:
    rod((x, -0.176, 0.111), (x, 7.234, 0.111), 0.046, zinc)
    for y in [0.316, 1.101, 3.206, 4.833, 6.531]:
        rod((x, y, 0.111), (x, y + 0.054, 0.111), 0.056, lead)
box(0, 3.291, -11.89, 5.632, 0.109, 5.027, lead)
box(0, 3.371, -11.786, 2.732, 0.16, 2.482, ash)
box(0, 3.452, -11.786, 2.637, 0.031, 2.366, "79919b")
for x in [-0.452, 0.452]:
    box(x, 3.489, -11.786, 0.049, 0.048, 2.409, pale)
box(2.353, 9.448, -3.364, 0.595, 0.115, 0.713, ash)
for x in [2.256, 2.45]:
    turned(x, 9.49, -3.364, [(0, 0.085), (0.195, 0.082), (0.259, 0.102)], shadow, 9)
box(-1.295, 8.139, -1.387, 2.139, 0.091, 2.63, zinc)
box(-1.295, 7.814, -0.218, 1.885, 0.49, 0.038, glass)
frame(-1.295, 7.814, -0.194, 1.896, 0.508, 0.059, 0.053, ivory)
box(-1.327, 7.818, -0.171, 0.058, 0.448, 0.049, ivory)
finish("Eaves")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Rudi.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
