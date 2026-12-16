"""Brusselsestraat 220, 202 and 182–184.

blender -b --factory-startup --python cities/leuven/bake/brussels_west.py

Local metres. Positive X runs downhill. Positive D points into the street.
The three facades have different bearings, grades and overhangs.
"""

import sys
from contextlib import contextmanager
from itertools import pairwise
from math import atan2, cos, pi, sin, sqrt
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
import blender_mesh as mesh
import display_bicycle
from blender_mesh import add, box, oval, rod, sign

rng = Random(27)
black, zinc, chalk, warm, stone = "1b1a20", "999b9b", "eeeae0", "ded1bc", "898580"
red, clay = "aa5843", "894435"
low = -0.703
batches = {}


def part(name):
    # Keep one draw per finish, even for the three planes at the corner.
    mesh.vertices, mesh.faces, mesh.colours, mesh.smooth = batches.setdefault(name, ([], [], [], []))


@contextmanager
def plane(x, d, yaw=0):
    before = {name: len(data[0]) for name, data in batches.items()}
    yield
    for name in batches:
        part(name)
        mesh.move(before.get(name, 0), x, 0, d, yaw)


def export(name):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for k in batches:
        part(k)
        mesh.save(name + "_" + k)
    batches.clear()
    bpy.ops.export_scene.gltf(
        filepath=str(here.parent / ("static/game/" + name + ".glb")),
        export_format="GLB",
        export_yup=True,
        export_materials="NONE",
        export_vertex_color="ACTIVE",
    )


def slab(a, b, base, top, d, t, c):
    box((a + b) / 2, (base + top) / 2, d - t / 2, b - a, top - base, t, c)


def face(pts, c):
    add(pts, [tuple(range(len(pts)))], c)


def line(path, r, c):
    for p, q in pairwise(path):
        rod(p, q, r, c, 6)


def wall(a, b, base, top, holes, c, d=0, t=0.34):
    for x, w, y0, y1 in holes:
        left, right = x - w / 2, x + w / 2
        if left > a:
            slab(a, left, base, top, d, t, c)
        if base < y0:
            slab(left, right, base, y0, d, t, c)
        if top > y1:
            slab(left, right, y1, top, d, t, c)
        a = right
    if b > a:
        slab(a, b, base, top, d, t, c)


def frame(x, w, lo, hi, d, c, bar=0.054):
    for u in [x - w / 2 + bar / 2, x + w / 2 - bar / 2]:
        box(u, (lo + hi) / 2, d, bar, hi - lo, 0.077, c)
    for y in [lo + bar / 2, hi - bar / 2]:
        box(x, y, d, w - 2 * bar, bar, 0.077, c)


def screen(x, w, lo, hi, d, c="637d92"):
    part("Screen")
    face([(x - w / 2, lo, d), (x + w / 2, lo, d), (x + w / 2, hi, d), (x - w / 2, hi, d)], c)


def curtain(x, w, lo, hi, d, light, dark):
    # Vertical folds, with highlights on the crests.
    n = round(w / 0.09)
    for i in range(n):
        a, b = x - w / 2 + w * i / n, x - w / 2 + w * (i + 1) / n
        z = d + 0.009 * rng.random()
        face([(a, lo, z), (b, lo, z + 0.041), (b, hi, z + 0.041), (a, hi, z)], light if i % 2 else dark)


def upper(holes, d=0, c=chalk, rail=False, transom=0.43):
    for x, w, lo, hi in holes:
        part("Upper")
        box(x, lo - 0.047, d - 0.022, w + 0.203, 0.103, 0.341, "827e77")
        box(x, hi + 0.057, d - 0.046, w + 0.176, 0.101, 0.136, "b9ae98")
        frame(x, w, lo, hi, d - 0.088, c)
        if transom:
            box(x, hi - transom, d - 0.087, w, 0.058, 0.081, c)
        box(x, (lo + hi - transom) / 2, d - 0.091, 0.047, hi - lo - transom, 0.087, c)
        box(x, (lo + hi) / 2, d - 0.57, w + 0.021, hi - lo, 0.061, "252633")
        if rng.random() < 0.84:
            curtain(
                x,
                w * 0.925,
                lo + 0.021,
                hi - transom - 0.046,
                d - 0.341,
                "d6d4cf",
                rng.choice(["bbb7ad", "9c9585", "858283"]),
            )
        if rail:
            for y in [lo + 0.123, lo + 0.26]:
                rod((x - w / 2, y, d + 0.011), (x + w / 2, y, d + 0.011), 0.019, "a8a6a0")
        screen(x, w, lo, hi, d - 0.104)


def plaque(x, y, d, label, width):
    part("Letters")
    box(x, y, d, width, 0.212, 0.046, "6a6964")
    box(x, y, d + 0.026, width - 0.022, 0.179, 0.012, "264568")
    sign(label, x, y, d + 0.035, width - 0.095, 0.067, chalk)


def pull(x, d, y=1.214):
    part("Doors")
    for h in [y - 0.17, y + 0.17]:
        rod((x, h, d - 0.026), (x, h, d + 0.091), 0.017, zinc)
    rod((x, y - 0.241, d + 0.092), (x, y + 0.241, d + 0.092), 0.019, black)


def roof(a, b, eaves, ridge, peak, back, front=0.18):
    part("Roof")
    for x in [a, b]:
        face([(x, eaves - 0.022, front), (x, ridge, peak), (x, eaves - 0.022, back)], "6b5b54")
    for end in [front, back]:
        face([(a, eaves, end), (b, eaves, end), (b, ridge, peak), (a, ridge, peak)], "504e51")
        for i in range(1, round((b - a) / 0.68)):
            x = a + (b - a) * i / round((b - a) / 0.68)
            rod((x, eaves, end), (x, ridge, peak), 0.012, "625f60", 5)
    box((a + b) / 2, ridge, peak, b - a, 0.087, 0.152, "48474b")


def level(x, d):
    # Ground mesh sampled every two metres about the model's (0, 1) anchor.
    u = max(0, min((x + 16) / 2, len(levels[0]) - 1.00001))
    v = max(0, min((d + 10) / 2, len(levels) - 1.00001))
    a, b = int(u), int(v)

    def row(j):
        return levels[j][a] * (a + 1 - u) + levels[j][a + 1] * (u - a)

    return (row(b) * (b + 1 - v) + row(b + 1) * (v - b)) * 0.001


def paving(a, b, lo, hi, m, n, colours, h=0.034, gap=0.004):
    part("Footway")
    for j in range(m):
        for k in range(n):
            pts = []
            for l, r in [(0, 0), (0, 1), (1, 1), (1, 0)]:
                x = a + (b - a) * (j + l) / m + (1 - 2 * l) * gap
                d = lo(x) + (hi(x) - lo(x)) * (k + r) / n + (1 - 2 * r) * gap
                pts.append((x, level(x, d) + h, d))
            face(pts, rng.choice(colours))


def path(a, b, kerb, start=lambda x: -0.06):
    n = round((b - a) / 0.416)
    paving(a, b, start, kerb, n, 6, ["68635b"], 0.022, 0)
    paving(a, b, start, kerb, n, 6, ["aaa697", "b0aa99", "b7b09e", "a9a599"])
    paving(a, b, kerb, lambda x: kerb(x) + 0.119, round((b - a) / 0.759), 1, ["90877c", "888481"], 0.032)


def cycle(x, y, paint, step, d):
    part("Bikes")
    display_bicycle.vertices = mesh.vertices
    display_bicycle.bicycle(x, y, paint, step, d)


# 220. The drive is 4.05 m wide. The next 12.19 m step back
# to a black shopfront behind six piers with splayed capitals.
levels = [
    [396, 356, 316, 275, 235, 194, 152, 105, 57, 10, -37, -84, -132],
    [383, 343, 302, 262, 221, 181, 141, 95, 48, 1, -46, -94, -141],
    [370, 329, 289, 249, 208, 168, 127, 86, 39, -8, -56, -103, -150],
    [356, 316, 276, 235, 195, 154, 114, 74, 30, -18, -65, -112, -159],
    [343, 303, 262, 222, 182, 141, 101, 60, 20, -27, -74, -121, -169],
    [330, 289, 249, 209, 168, 128, 87, 47, 7, -36, -83, -131, -178],
    [324, 276, 236, 195, 155, 114, 74, 34, -7, -47, -93, -140, -187],
    [338, 290, 243, 195, 148, 101, 61, 20, -20, -60, -102, -149, -197],
]
piers = [-7.38, -5.01, -2.64, -0.27, 2.1, 4.47]
windows = [(-9.557, 1.256, 4.402, 5.992)] + [(x, 1.217, 4.402, 5.992) for x in [-6.19, -3.82, -1.45, 0.92, 3.29]]
part("Brick")
wall(-11.591, 4.66, 3.183, 7.173, windows, red, -0.023)
slab(-11.971, -11.588, low, 7.159, -0.071, 9.41, "994837")
slab(4.302, 4.659, 3.19, 7.174, -0.086, 9.342, "984335")
slab(4.418, 4.655, low, 3.197, -1.793, 7.621, clay)
# Close the taper to the next garage, leaving the last bay open at its side.
slab(4.57, 4.775, low, 7.166, -2.438, 6.998, clay)
slab(-11.784, 4.656, 3.179, 7.171, -9.261, 0.21, clay)
for u in piers:
    box(u, 1.613, -0.194, 0.322, 2.57, 0.356, red)
part("ArcadeCaps")
for u in piers:
    box(u, -0.151, -0.194, 0.335, 1.027, 0.371, "949499")
    for s in [-1, 1]:
        pts = [(u, 2.79), (u + s * 0.163, 2.79), (u + s * 0.521, 3.127), (u + s * 0.521, 3.262), (u, 3.262)]
        add(
            [(x, y, d) for d in [-0.381, -0.002] for x, y in pts],
            [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3), (3, 8, 9, 4)],
            "c4b8a1" if s < 0 else "e5d7bd",
        )
for n in range(141):
    box(-11.53 + n * 0.115, 3.209, -0.019, 0.107, 0.166, 0.019, rng.choice(["9a513c", "b36248", "ab5b46"]))
slab(-11.613, 4.63, 3.127, 3.186, -0.042, 9.323, "776858")
for j in range(69):
    box(-3.467, 3.121, -0.119 - j * 0.134, 16.175, 0.017, 0.127, "93816c")
box(-3.451, 7.137, 0.158, 16.248, 0.197, 0.714, warm)
for j in range(39):
    box(-11.39 + j * 0.416, 7.019, 0.218, 0.048, 0.066, 0.401, "e6d9c4")
box(-3.453, 7.184, 0.509, 16.26, 0.105, 0.101, "827c71")
upper(windows, -0.024, black, False, 0)
part("Upper")
for x, w, lo, hi in windows:
    for s in [-1, 1]:
        u = x + s * (w / 2 + 0.299)
        box(u, 5.191, 0.017, 0.488, 1.604, 0.059, "34373c")
        frame(u, 0.485, lo, hi, 0.052, "47494c", 0.033)
        for y in [4.951, 5.491]:
            box(u, y, 0.052, 0.439, 0.032, 0.05, "4f5254")
        for y in [4.547, 5.801]:
            box(u - s * 0.209, y, 0.087, 0.07, 0.111, 0.032, black)
    for y in [lo - 0.042, hi + 0.057]:
        box(x, y, 0.066, w + 0.095, 0.091, 0.172, "e5d6bb")
roof(-11.608, 4.657, 7.222, 11.38, -4.793, -9.436, 0.415)
# The return along the drive has a second row of glass.
part("Brick")
slab(-7.542, -7.252, low, 3.141, -0.031, 1.739, red)
slab(-7.527, -7.182, 2.764, 3.141, -1.724, 7.814, red)
for d in [-1.837, -4.527, -7.177, -9.317]:
    box(-7.338, 1.439, d, 0.392, 3.36, 0.282, red)
for x in [-5.01, -2.64, -0.27, 2.1, 4.47]:
    box(x, 1.456, -1.816, 0.294, 3.416, 0.271, red)
part("Showroom")
slab(-7.261, 4.649, low, 0.343, -1.641, 0.523, "8e8f91")
slab(-7.271, 4.639, 2.757, 3.162, -1.703, 0.332, "8a4c38")
# Behind the glass a muted display wall, washstands and chrome samples.
# Keep the entire drive return enclosed on both sides of the rear divider.
slab(-7.274, 4.532, 0.146, 0.372, -1.811, 7.635, "8e8479")
slab(-7.321, 4.57, 0.337, 3.16, -9.276, 0.172, "665952")
slab(-6.809, 4.491, 0.342, 3.148, -5.467, 0.146, "615853")
for x in [-5.913, -4.423, -2.937, -1.444, 0.037, 1.509, 2.979]:
    box(x, 1.527, -5.359, 1.454, 2.198, 0.08, "807971")
    box(x, 2.257, -5.269, 0.966, 0.912, 0.073, "9ba4a3")
    for h in [0.772, 1.116]:
        box(x, h, -5.012, 1.164, 0.331, 0.667, "907364")
        box(x, h + 0.029, -4.663, 0.518, 0.026, 0.067, zinc)
    oval(x, 1.322, -5.067, 0.486, 0.142, 0.302, "e6ded2")
    line([(x, 1.39, -5.281), (x, 1.688, -5.281), (x, 1.699, -5.126), (x, 1.651, -5.115)], 0.021, "c4c6c5")
    box(x, 2.966, -3.466, 0.078, 0.049, 1.432, "ede2c2")
for d in [-5.912, -7.984]:
    box(-6.384, 1.602, d, 0.081, 2.436, 1.941, "81766e")
    box(-6.457, 1.613, d, 0.064, 1.391, 0.927, "9d9990")
    line([(-6.532, 1.079, d), (-6.532, 2.351, d), (-6.929, 2.351, d)], 0.019, zinc)
    oval(-6.937, 2.322, d, 0.162, 0.042, 0.163, "c6c0b9")
    box(-6.525, 1.024, d, 0.089, 0.059, 0.298, "b8b2a8")
slab(-7.537, -7.215, low, 0.353, -1.866, 7.673, stone)
for x in [-6.195, -3.825, -1.455, 0.915, 3.285]:
    frame(x, 2.125, 0.348, 2.806, -1.782, black, 0.064)
    box(x, 2.489, -1.785, 2.067, 0.037, 0.074, black)
    if x > -1:
        box(x, 1.047, -1.912, 2.138, 1.42, 0.022, "bcc4bb")
        box(x, 0.66, -2.367, 1.517, 0.583, 0.687, "a1866a")
    else:
        box(x, 0.376, -2.441, 2.36, 0.032, 1.373, "a9a092")
    screen(x, 2.121, 0.348, 2.801, -1.79, "6c8191")
    part("Showroom")
for d in [-3.197, -5.855, -8.224]:
    w = 2.461 if d > -7 else 1.909
    with plane(-7.541, d, -pi / 2):
        part("Showroom")
        frame(0, w, 0.354, 2.789, -0.095, black)
        box(0, 2.483, -0.095, w, 0.042, 0.062, black)
        screen(0, w, 0.35, 2.789, -0.101)
part("Doors")
frame(-4.023, 1.341, 0.364, 2.482, -1.754, black)
box(-3.18, 1.414, -1.841, 0.46, 2.109, 0.021, "2a2626")
slab(-4.903, -2.782, low, 0.224, -1.037, 0.812, "8d8c8a")
slab(-4.903, -2.782, 0.224, 0.36, -1.342, 0.488, "aaa9a8")
pull(-4.598, -1.723, 1.49)
part("Letters")
# Rotate the lettering within the plane, reading from bottom to top.
for label, x, y, w, h in [
    ("MAES", -3.198, 1.137, 0.802, 0.172),
    ("SANITAIR", -3.243, 1.906, 0.586, 0.071),
    ("VERWARMING", -3.131, 1.906, 0.734, 0.078),
]:
    first = len(mesh.vertices)
    sign(label, 0, 0, -1.768, w, h, "ece1c7")
    for j in range(first, len(mesh.vertices)):
        a, b, c = mesh.vertices[j]
        mesh.vertices[j] = (x - c, b, y + a)
with plane(-11.58, -1.573, pi / 2):
    part("Doors")
    box(0, 1.901, 0.052, 0.774, 0.328, 0.04, "343337")
    sign("PRIVAAT", 0, 1.932, 0.078, 0.561, 0.068)
    for y in [1.392, 1.581]:
        box(-0.902, y, 0.075, 0.296, 0.145, 0.134, "3c3937")
path(-11.59, 4.65, lambda x: 1.757 + 0.011 * x)
paving(-7.547, 4.652, lambda x: -1.796, lambda x: -0.055, 24, 5, ["bcb8b4", "b9b6b3", "b2afab"])
paving(-11.603, -7.536, lambda x: -9.453, lambda x: -0.063, 17, 42, ["96867a", "a39584", "a7957d"], 0.035, 0.003)
export("Maes")

# 202. The lettering continues over the splayed corner onto Riddersstraat.
# Each tuple runs from left to right as seen from outside its wall.
levels = [
    [210, 189, 167, 146, 124, 103, 81, 60, 39, 19, -1, -20, -40],
    [203, 182, 160, 139, 117, 96, 74, 52, 31, 9, -12, -33, -52],
    [196, 174, 153, 131, 110, 88, 67, 45, 24, 2, -19, -41, -62],
    [189, 167, 146, 124, 103, 81, 60, 38, 17, -5, -26, -48, -69],
    [182, 160, 139, 117, 96, 74, 53, 31, 10, -12, -33, -54, -74],
    [175, 153, 132, 110, 89, 67, 46, 24, 3, -18, -38, -57, -77],
    [168, 146, 125, 103, 82, 60, 39, 18, -2, -21, -41, -61, -81],
    [161, 139, 118, 96, 75, 54, 34, 14, -5, -25, -45, -64, -84],
]
fronts = [
    (-9.21, -5.785, -9.51, -1.32, [(2.145, 1.617, 0.735, 3.073)], [(2.143, 1.152)]),
    (-9.51, -1.32, -8.39, -0.11, [(0.825, 1.213, 0.147, 3.073)], [(0.826, 0.934)]),
    (-8.39, -0.11, -3.35, -0.01, [(2.66, 1.956, 0.811, 3.073)], [(2.64, 1.137)]),
    (
        -3.35,
        -0.01,
        3.31,
        0,
        [(1.279, 1.072, 0.106, 3.073), (3.36, 1.077, 0.796, 3.073), (5.476, 1.077, 0.081, 3.073)],
        [(1.271, 1.146), (3.351, 1.153), (5.446, 1.152)],
    ),
]


def doodle(x, y, d, r=0.111):
    pts = [(x + r * cos(k * pi / 9), y + r * sin(k * pi / 9), d) for k in range(19)]
    line(pts, 0.006, chalk)
    line([(x - r * 0.7, y + r * 0.73, d), (x - r * 0.78, y + r * 1.6, d), (x - r * 0.221, y + r, d)], 0.008, chalk)
    line([(x + r * 0.7, y + r * 0.73, d), (x + r * 0.78, y + r * 1.6, d), (x + r * 0.221, y + r, d)], 0.008, chalk)
    for side in [-1, 1]:
        oval(x + side * 0.37 * r, y + 0.196 * r, d, 0.009, 0.009, 0.004, chalk, 5)
    line([(x - 0.03, y - 0.026, d), (x, y - 0.041, d), (x + 0.03, y - 0.026, d)], 0.005, chalk)


def sprig(x, y, d):
    rod((x, y, d), (x + 0.031, y + 0.243, d), 0.006, chalk, 5)
    for n in range(5):
        a, b = x + 0.006 * n, y + 0.042 * n
        s = -1 if n % 2 else 1
        line([(a, b, d), (a + s * 0.067, b + 0.032, d), (a + s * 0.086, b + 0.074, d), (a, b, d)], 0.004, chalk)


for j, (x, d, x1, d1, holes, windows) in enumerate(fronts):
    w = sqrt((x1 - x) ** 2 + (d1 - d) ** 2)
    with plane(x, d, atan2(d - d1, x1 - x)):
        part("FineStone")
        wall(0, w, low, 3.821, holes, "dad4c9")
        base = 0
        for u, wid, lo, hi in holes:
            if lo > 0.44:
                continue
            slab(base, u - wid / 2, low, 0.678, 0.025, 0.113, "828188")
            base = u + wid / 2
        slab(base, w, low, 0.678, 0.025, 0.113, "828188")
        if j == 1:
            for u in [0.096, w - 0.096]:
                box(u, 1.549, 0.019, 0.182, 3.108, 0.091, "aaa7a1")
            slab(0, w, 3.07, 3.302, 0.067, 0.123, "a9a39c")
        part("Brick")
        for a, b, width in [(3.819, 6.564, 1), (6.564, 9.033, 0.966)]:
            upperholes = [(u, wid * width, a + 0.311, b - 0.491) for u, wid in windows]
            wall(0, w, a, b, upperholes, "935746" if j == 3 else "a3644b")
            upper(upperholes, 0, "c0bdb4", False, 0.46 if a < 5 else 0)
            part("Brick")
        part("Upper")
        box(w / 2, 9.115, 0.109, w, 0.211, 0.594, "3f3c3e")
        box(w / 2, 3.857, 0.085, w, 0.086, 0.211, "525052")
        for u in [w * 0.2, w * 0.5, w * 0.8]:
            box(u, 8.981, 0.166, 0.062, 0.137, 0.321, black)
        if j == 3:
            for u in [0.097, 2.293, 4.412, 6.434]:
                for k in range(3):
                    box(u, 7.487 + k * 0.071, 0.003, 0.258 if k == 1 else 0.141, 0.063, 0.029, "d5bea1")
                box(u, 6.035, 0.059, 0.028, 0.573, 0.052, "513e34", 0.06)
            for y in [4.036, 4.548, 5.384, 5.881, 7.345, 7.768]:
                for k in range(3):
                    box(0.05, y + 0.065 * k, 0.014, 0.194 if k % 2 else 0.098, 0.056, 0.022, "bfaf97")
        for u, wid, lo, hi in holes:
            part("Doors")
            frame(u, wid, lo, hi, -0.087, black, 0.058)
            box(u, 2.498, -0.089, wid, 0.081, 0.088, black)
            if lo < 0.411:
                box(u, lo - 0.068, -0.024, wid, 0.132, 0.373, stone)
                if j == 3:
                    pull(u + (0.439 if u < 2 else -0.439), -0.043, 1.158)
                else:
                    pull(u - 0.458, -0.039, 1.268)
            else:
                box(u, lo - 0.041, -0.015, wid + 0.151, 0.089, 0.313, "888781")
                box(u, 1.638, -0.083, 0.076, 1.676, 0.095, black)
            screen(u, wid, lo, hi, -0.103, "6c877e")
            part("Doors")
            box(u, (lo + hi) / 2, -0.662, wid + 0.097, hi - lo + 0.04, 0.091, "222229")
            box(u, 2.758, -0.229, wid, 0.499, 0.047, "343638")
            colour = "63716d" if j == 1 else "c7d4ca"
            curtain(u, wid - 0.047, lo + 0.073, 2.438, -0.337, colour, "a9baae" if j != 1 else "414744")
            for n in range(9):
                box(
                    u + wid * ((n + 0.5) / 9 - 0.5),
                    2.273,
                    -0.204,
                    wid / 9,
                    0.309 + 0.044 * cos(n * 1.4),
                    0.017,
                    colour,
                )
            part("Letters")
            sign("FIKA  LAB", u, 2.779, -0.074, min(wid * 0.731, 1.206), 0.205, "f4f3df")
            part("Drawings")
            if j == 1:
                sign("WELKOM", u, 1.351, -0.071, 0.439, 0.089, chalk)
                doodle(u - 0.16, 1.948, -0.078, 0.114)
                doodle(u + 0.224, 1.875, -0.078, 0.117)
                doodle(u - 0.184, 0.747, -0.078, 0.173)
                for k in range(7):
                    sprig(u - 0.446 + 0.146 * k, 0.244, -0.073)
            elif j == 3 and u < 2:
                for k in range(3):
                    y = 0.561 + k * 0.367
                    box(u, y, -0.079, 0.701, 0.012, 0.008, chalk)
                    for n in range(3):
                        center = u - 0.231 + n * 0.223
                        height = y + rng.uniform(0.076, 0.147)
                        line(
                            [
                                (center - 0.067, y, -0.078),
                                (center - 0.067, height, -0.078),
                                (center + 0.067, height, -0.078),
                                (center + 0.067, y, -0.078),
                            ],
                            0.005,
                            chalk,
                        )
                        line(
                            [
                                (center + 0.071, y + 0.026, -0.078),
                                (center + 0.1, y + 0.036, -0.078),
                                (center + 0.108, height - 0.021, -0.078),
                                (center + 0.064, height - 0.031, -0.078),
                            ],
                            0.005,
                            chalk,
                        )
                for k in range(5):
                    sprig(u - 0.363 + k * 0.17, 1.671 + 0.092 * cos(k * 1.73), -0.079)
            else:
                for s in [-1, 1]:
                    doodle(u + s * wid * 0.222, 1.39 + s * 0.247, -0.078, 0.091 if wid < 1.6 else 0.173)
                    sprig(u + s * wid * 0.32, lo + 0.173, -0.078)
                    sprig(u + s * wid * 0.173, lo + 0.147, -0.078)
        if j == 0:
            plaque(w - 0.527, 2.898, 0.038, "RIDDERSSTRAAT", 0.854)
        if j == 2:
            plaque(0.624, 3.102, 0.045, "BRUSSELSESTRAAT", 1.01)

# Step back to the ground floor next door. Keep the neighbour's balcony
# clear of both end panes and the pavement in front of the service box.
part("FineStone")
slab(2.952, 3.299, low, 3.83, -0.011, 1.805, "dad4c9")
box(3.28, 0.101, -0.932, 0.057, 1.191, 1.888, "85848b")
part("Brick")
slab(2.956, 3.303, 3.811, 9.044, -0.011, 5.771, clay)
holes = [(1.621, 2.691, 0.806, 2.727), (3.859, 0.921, 0.084, 2.734)]
with plane(3.268, -1.7, 0.1058):
    wall(0, 4.556, low, 3.221, holes, "946451")
    part("Doors")
    for x, w, lo, hi in holes:
        frame(x, w, lo, hi, -0.097, "4c3931")
        box(x, (lo + hi) * 0.5, -0.302, w, hi - lo, 0.069, "282629")
        if lo > 0.71:
            for s in [-1, 0, 1]:
                box(x + s * 0.659, 1.761, -0.081, 0.039, 1.889, 0.06, "493a31")
            screen(x, w, lo, hi, -0.114)
        else:
            pull(x - 0.307, -0.081)
    part("Brick")
    for lo, hi in [(3.221, 6.576), (6.576, 9.994)]:
        holes = [
            (1.559, 2.642, lo + 0.676, hi - 0.601),
            (3.863, 0.98, lo + 0.079 if lo < 4 else lo + 0.676, hi - 0.601),
        ]
        wall(0, 4.551, lo, hi, holes, "90604b")
        part("Upper")
        for u, w, a, b in holes:
            frame(u, w, a, b, -0.103, "463835")
            box(u, (a + b) / 2, -0.268, w, b - a, 0.04, "b9ada3" if w > 1 else "534841")
            if w > 1:
                for n in range(21):
                    box(u, a + 0.045 + n * (b - a - 0.09) / 20, -0.231, w, 0.013, 0.024, "867a73")
        part("Brick")
    part("Upper")
    slab(0, 4.595, 3.062, 3.254, 1.313, 1.799, "8b867e")
    for j in range(29):
        box(0.122 + j * 0.153, 3.688, 1.217, 0.028, 0.907, 0.027, black)
    box(2.269, 4.137, 1.215, 4.493, 0.051, 0.041, black)
    for u in [0.568, 1.621, 2.684]:
        box(u, 4.016, 1.077, 0.95, 0.18, 0.231, "ae8361")
        for n in range(7):
            oval(u - 0.401 + n * 0.127, 4.132 + rng.random() * 0.158, 1.079, 0.107, 0.116, 0.107, "647448", 6)
    box(2.254, 10.082, 0.041, 4.68, 0.209, 0.914, "544b45")
    roof(0, 4.564, 10.152, 12.803, -3.456, -7.244)

part("Upper")
# Thin paired cables clasp the change in brickwork.
for y in [3.934, 3.962]:
    line([(-8.391, y, -0.03), (-3.286, y - 0.067, 0.062), (-0.143, y, 0.075), (3.313, y - 0.055, 0.057)], 0.011, black)
rod((-3.338, 0.121, 0.046), (-3.338, 9.323, 0.046), 0.022, "625958")
for y in [3.013, 0.893]:
    box(-2.997, y, 0.025, 0.181, 0.251, 0.04, "49494a")
    for k in range(6):
        box(-2.996, y + 0.038 * k - 0.093, 0.055, 0.188, 0.014, 0.023, zinc)
part("Doors")
box(1.192, 1.416, 0.079, 0.289, 0.394, 0.174, "272324")
box(1.192, 1.539, 0.178, 0.225, 0.026, 0.037, zinc)
sign("202", 1.192, 1.448, 0.171, 0.187, 0.055)
sign("FIKA", 1.192, 1.355, 0.171, 0.193, 0.057)
box(3.586, 0.841, -0.534, 0.504, 1.877, 0.872, "807e7b")
box(3.586, 1.782, -0.534, 0.526, 0.075, 0.941, "aaa7a0")
box(3.587, 0.944, -0.074, 0.391, 1.419, 0.061, "969490")
cycle(5.061, level(5.061, -0.941) + 0.031, "554944", True, -0.941)
roof(-9.079, 3.31, 9.198, 12.603, -5.48, -9.956, 0.116)
part("Roof")
face([(-9.54, 9.147, -1.357), (-8.4, 9.147, -0.08), (-8.407, 9.147, -5.693), (-9.17, 9.147, -5.693)], "544d48")
# Continue the return and close the short section of Riddersstraat.
with plane(-9.21, -5.785, -1.637):
    part("FineStone")
    holes = [(-3.156, 0.944, 0.195, 2.826), (-1.178, 0.813, 0.731, 2.966)]
    wall(-4.213, 0, low, 3.819, holes, "dad4c9")
    part("Doors")
    for u, w, lo, hi in holes:
        frame(u, w, lo, hi, -0.106, black)
        box(u, (lo + hi) / 2, -0.333, w, hi - lo, 0.062, "383637")
        screen(u, w, lo, hi, -0.124)
    for lo in [3.819, 6.564]:
        holes = [(-3.114, 1.118, lo + 0.302, lo + 2.036), (-1.095, 1.012, lo + 0.302, lo + 2.036)]
        part("Brick")
        wall(-4.198, 0, lo, lo + (2.745 if lo < 5 else 2.469), holes, "a3644b")
        upper(holes)
    part("Upper")
    box(-2.097, 9.11, 0.101, 4.195, 0.221, 0.58, "393637")
    box(-2.097, 3.856, 0.085, 4.201, 0.086, 0.211, "525052")
part("Brick")
slab(-8.946, 3.051, low, 9.051, -9.741, 0.198, "a8654e")
path(-3.32, 3.354, lambda x: 2.227 - 0.019 * x)
path(3.354, 7.807, lambda x: 2.612 - 0.11 * x, lambda x: -1.705 - 0.107 * (x - 3.27))
path(-8.413, -3.32, lambda x: 4.273 + min(0, 0.15 * (x + 6.11)), lambda x: -0.082)
path(-10.499, -8.413, lambda x: 3.993 + 0.359 * (x + 8.41), lambda x: -1.306)
export("FikaLab")

# 182–184. The cycle shop steps forward at its second showroom.
# Verbrande Poort passes under the first sash on the left.
levels = [
    [363, 323, 282, 242, 201, 160, 120, 79, 39, -2, -34, -55, -77],
    [356, 316, 275, 235, 194, 153, 113, 72, 32, -9, -47, -69, -91],
    [346, 309, 268, 228, 187, 146, 106, 65, 25, -16, -57, -82, -104],
    [328, 293, 257, 221, 180, 139, 99, 58, 18, -23, -64, -96, -118],
    [311, 276, 240, 204, 168, 132, 92, 51, 11, -30, -70, -110, -131],
    [294, 258, 223, 187, 151, 116, 80, 44, 4, -37, -77, -118, -145],
    [277, 241, 206, 170, 134, 98, 63, 27, -9, -44, -84, -125, -159],
    [260, 224, 188, 153, 117, 81, 46, 10, -26, -61, -97, -133, -172],
]
part("Lime")
left = [
    (-14.277, 1.015, 3.951, 5.755),
    (-11.807, 1.021, 3.951, 5.755),
    (-9.492, 1.019, 3.951, 5.755),
    (-7.196, 1.005, 3.951, 5.755),
    (-5.677, 0.842, 3.951, 5.755),
]
right = [
    (-3.276, 1.151, 4.418, 6.45),
    (-0.611, 1.152, 4.418, 6.45),
    (2.043, 1.151, 4.418, 6.45),
    (4.795, 1.156, 4.418, 6.45),
]
wall(-15.548, -4.839, 3.354, 6.669, left, "e4dbcc", 0.531)
wall(-4.839, 6.577, 3.467, 7.212, right, "e1dccc", 0.017)
slab(-5.071, -4.838, low, 6.671, 0.532, 0.952, "ddd4c6")
slab(-15.839, -15.523, low, 6.693, 0.609, 6.56, "d3cebc")
slab(6.251, 6.584, low, 7.167, 0.005, 7.494, "d4cbbd")
slab(-15.822, 6.581, 3.346, 7.223, -5.921, 0.247, "dfd3bf")
upper(left, 0.54, "38393b", True, 0.422)
upper(right, 0.018, "4d5053", True, 0.437)
part("Upper")
for a, b, d, y in [(-15.55, -4.831, 0.659, 6.674), (-4.872, 6.579, 0.128, 7.247)]:
    box((a + b) / 2, y, d, b - a, 0.198, 0.703, "c2bbb3")
    box((a + b) / 2, y + 0.08, d + 0.364, b - a, 0.143, 0.151, "4d5058")
for y in [4.335, 3.534]:
    box(0.848, y, 0.063, 11.418, 0.085, 0.189, "96948a")
for y in [3.827, 3.323]:
    box(-10.16, y, 0.574, 10.644, 0.027, 0.063, "63544b")
box(0.812, 3.286, 0.035, 11.443, 0.019, 0.027, "504c45")
# Beyond the cornice the roof pitches up behind the party wall.
roof(-15.568, -4.847, 6.762, 11.643, -3.466, -6.286, 0.782)
roof(-4.85, 6.581, 7.334, 12.432, -5.386, -9.736, 0.401)
part("Roof")
slab(-4.871, 6.569, 4.141, 7.397, -9.479, 0.26, "7b6e60")

part("Arcade")
for u in [-15.523, -13.135]:
    box(u, 1.506, -2.678, 0.239, 4.103, 6.613, "78675a")
    box(u, 1.147, 0.604, 0.246, 2.528, 0.272, "736b65")
cx = -14.33


# Segmental arch cut through the wall, with a projecting stone ring.
def arch(x):
    return 2.327 + 0.924 * sqrt(max(0, 1 - ((x - cx) / 1.094) ** 2))


for n in range(24):
    a, b = cx - 1.094 + 2.188 * n / 24, cx - 1.094 + 2.188 * (n + 1) / 24
    y0, y1 = arch(a), arch(b)
    face([(a, y0, 0.567), (b, y1, 0.567), (b, 3.417, 0.567), (a, 3.417, 0.567)], "ded6ca")
    face([(a, y0, 0.568), (b, y1, 0.568), (b, y1, -0.076), (a, y0, -0.076)], "867c70")
part("Stone")
for n in range(11):
    pts = []
    for a, r in [
        (n * pi / 11 + 0.002, 0),
        ((n + 1) * pi / 11 - 0.002, 0),
        ((n + 1) * pi / 11 - 0.002, 0.176),
        (n * pi / 11 + 0.002, 0.176),
    ]:
        pts.append((cx + (1.094 + r) * cos(a), 2.327 + (0.924 + r) * sin(a), 0.744))
    add(
        pts + [(u, y, 0.553) for u, y, d in pts],
        [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)],
        "93877a" if n != 5 else "655c53",
    )
part("Doors")
box(cx, 3.329, -2.836, 2.352, 0.183, 6.14, "77716d")
for j in range(19):
    box(-13.282, 1.578, -5.791 + j * 0.103, 0.066, 2.645, 0.068, "513e34")
plaque(cx, 3.618, 0.617, "VERBRANDE POORT", 0.994)
# The arch has its own street sign, independent of the two shop logos.
part("Lime")
wall(-13.091, -4.835, low, 3.411, [(-9.193, 6.809, 0.217, 3.112)], "e0d9c9", 0.507)
wall(
    -4.839,
    6.582,
    low,
    3.537,
    [(-2.861, 3.46, 0.103, 2.99), (0.91, 3.327, 0.082, 2.99), (4.598, 2.873, -0.043, 3.22)],
    "e1d9cb",
    0.01,
)
part("FineStone")
for x, w, lo, hi, d in [
    (-9.193, 6.889, 0.198, 3.127, 0.534),
    (-1.021, 7.218, 0.066, 2.994, 0.017),
    (4.598, 2.862, -0.035, 3.223, 0.012),
]:
    for side in [-1, 1]:
        u = x + side * (w / 2 + 0.102)
        box(u, 1.391, d, 0.213, 3.534, 0.192, "8a8580")
        for j in range(6):
            box(u, j * 0.519 + 0.239, d + 0.102, 0.214, 0.009, 0.023, "535050")
    box(x, hi + 0.119, d, w + 0.446, 0.226, 0.221, "9b948b")
    for j in range(round(w / 0.981)):
        box(x - w / 2 + 0.631 + j * 0.98, hi + 0.12, d + 0.113, 0.01, 0.217, 0.015, "716d69")
# The stock sits behind the glazing. Keep deliveries off the pavement.
for x, w, lo, hi, d, count in [
    (-9.194, 6.791, 0.217, 3.11, 0.417, 4),
    (-3.516, 2.129, 0.105, 2.99, -0.076, 2),
    (0.905, 3.325, 0.082, 2.99, -0.082, 2),
]:
    part("Doors")
    frame(x, w, lo, hi, d, black, 0.069)
    for n in range(1, count):
        box(x + w * (n / count - 0.5), (hi + lo) / 2, d, 0.066, hi - lo, 0.077, black)
    screen(x, w, lo, hi, d - 0.013, "506476")
    part("Showroom")
    box(x, hi - 0.146, d - 0.39, w, 0.258, 0.387, "282424")
    for k in range(6):
        box(x, hi - 0.023 - 0.054 * k, d - 0.154, w - 0.036, 0.018, 0.112, "867d70")
    box(x, 1.537, d - 2.117, w + 0.202, 3.207, 0.182, "c4b998" if d > 0 else "beab97")
    box(x, lo + 0.048, d - 0.947, w, 0.095, 1.865, "725e4d")
    box(x, lo + 0.318, d - 0.638, w - 0.04, 0.477, 0.636, "ccc7b7" if d > 0 else "8f7761")
    for u in [x - w / 2, x + w / 2]:
        box(u, 1.581, d - 1.075, 0.061, 3.026, 1.963, "53473c")
    for n in range(round(w / 1.82)):
        u = x + w * ((n + 0.5) / round(w / 1.82) - 0.5)
        paint = ["313038", "253245", "a04636", "c7a361"] if d > 0 else ["c36b3f", "405943"]
        cycle(u, lo + 0.556, paint[n], n % 2, d - 0.631 - 0.112 * (n % 2))
        part("Showroom")
        box(u, 2.681, d - 1.09, 0.079, 0.047, 1.53, "fae3aa")
        if d > 0.1:
            sign("SPECIALIZED", u, 2.187, d - 1.987, 1.313, 0.12, "242125")
part("Doors")
frame(-1.793, 1.307, 0.104, 3.015, -0.089, black)
screen(-1.793, 1.271, 2.234, 2.99, -0.102)
part("Doors")
box(-1.798, 2.234, -0.107, 1.225, 0.097, 0.109, black)
box(-1.789, 2.234, -0.015, 0.208, 0.056, 0.091, zinc)
for x in [-2.114, -1.486]:
    frame(x, 0.643, 0.128, 2.201, -0.067, black, 0.048)
    screen(x, 0.644, 0.122, 2.214, -0.089)
part("Showroom")
box(-1.806, 2.912, -1.146, 1.363, 0.122, 2.1, "695849")
for n in range(5):
    box(-1.806, 2.899 - n * 0.052, -0.224, 1.263, 0.022, 0.097, "9a9284")
box(-1.806, 1.449, -2.211, 1.782, 3.146, 0.121, "332a29")
box(-1.801, 0.092, -1.113, 1.302, 0.137, 2.019, "a99578")
for j in range(3):
    box(-1.815, 1.882 + j * 0.391, -2.137, 1.453, 0.029, 0.339, "856851")
    for n in range(7):
        box(
            -2.413 + n * 0.202,
            2.001 + j * 0.391,
            -2.081,
            0.162,
            0.209,
            0.179,
            rng.choice(["986046", "baa065", "584e4d", "534831"]),
        )
part("Doors")
box(-0.951, 1.351, 0.108, 0.294, 0.437, 0.193, "444244")
box(-0.957, 1.511, 0.204, 0.177, 0.019, 0.03, black)
box(-1.473, 1.434, -0.026, 0.251, 0.166, 0.019, chalk)
for n in range(5):
    box(-1.474, 1.489 - 0.028 * n, -0.013, 0.216, 0.009, 0.012, "554c44")
box(-1.468, 0.383, -0.021, 0.535, 0.198, 0.017, "2184bd")
sign("SHIMANO", -1.466, 0.393, -0.009, 0.423, 0.064, chalk)
# Dark timber carriage doors and radial glazed fan at the far end.
frame(4.594, 2.855, -0.048, 3.226, -0.204, "49332b", 0.103)
box(4.604, 1.562, -0.263, 2.741, 3.214, 0.073, "2b2321")
for x in [3.924, 5.271]:
    frame(x, 1.35, 0.003, 2.509, -0.18, "4e3126", 0.089)
    for i in [-1, 1]:
        for y in [0.433, 1.251, 2.082]:
            u = x + 0.314 * i
            frame(u, 0.521, y - 0.326, y + 0.326, -0.121, "614337")
            box(u, y, -0.149, 0.419, 0.542, 0.094, "4b2c24")
for u in [3.277, 4.597, 5.931]:
    rod((4.598, 2.528, -0.141), (u, 3.151, -0.141), 0.031, "785645")
pull(4.746, -0.086)


# The glazed wordmark is outlined in white. Two original wire riders
# straddle each smaller repeat on the panes and the blade.
def mark(x, y, d, w):
    part("Letters")
    for text, offset, c in [("Inter", -0.255, "17569b"), ("Bikes", 0.236, "ce2243")]:
        for dx, dy in [(-0.007, 0), (0.007, 0), (0, 0.007), (0, -0.007)]:
            sign(text, x + w * (offset + dx), y + w * dy, d, w * 0.451, w * 0.144, chalk)
        sign(text, x + w * offset, y, d + 0.006, w * 0.451, w * 0.144, c)


def riders(x, y, d, w):
    part("Letters")
    for side, c in [(-1, "c63834"), (1, "28518b")]:
        u = x + side * w * 0.197
        for n in range(14):
            a = pi * n / 7
            b = pi * (n + 1) / 7
            rod(
                (u + w * 0.172 * cos(a), y + w * 0.172 * sin(a), d),
                (u + w * 0.172 * cos(b), y + w * 0.172 * sin(b), d),
                0.011,
                c,
                6,
            )
        line([(u, y, d), (x, y + w * 0.223, d), (u, y + w * 0.302, d), (u, y, d)], 0.012, c)
        oval(u, y + w * 0.413, d, 0.038, 0.038, 0.018, c, 7)


mark(-3.515, 2.452, -0.022, 1.935)
for u, v, z in [(-11.727, 2.116, 0.467), (2.012, 2.102, -0.017)]:
    mark(u, v, z, 0.811)
    riders(u, v + 0.235, z, 0.775)
part("Letters")
for h in [2.993, 3.519]:
    box(-1.723, h, 0.212, 0.054, 0.072, 0.417, black)
box(-1.723, 3.256, 0.561, 0.069, 0.669, 0.983, "252328")
for side in [-1, 1]:
    with plane(-1.723 + 0.036 * side, 0.564, side * pi / 2):
        mark(0, 3.041, 0.006, 0.812)
        riders(0, 3.211, 0.022, 0.641)
# A narrow fabric blade with a weighted foot beside the sliding doors.
part("Banner")
box(-2.599, 0.11, 0.32, 0.418, 0.047, 0.317, "313132")
rod((-2.599, 0.119, 0.32), (-2.582, 2.134, 0.32), 0.017, black)
for i in range(14):
    a, b = i / 14, (i + 1) / 14

    def hem(u):
        return (-2.572 + 0.114 * u * u, 0.214 + 2.161 * u, 0.331 + 0.041 * sin(9 * u))

    pts = [hem(a), hem(b)]
    for h in [b, a]:
        u, y, d = hem(h)
        pts.append((u - 0.388 * sqrt(1 - h**7), y, d + 0.075))
    face(pts, "483b46" if i % 2 else "51434f")
part("Letters")
start = len(mesh.vertices)
sign("SPECIALIZED", 0, 0, 0, 1.521, 0.095, chalk)
for i in range(start, len(mesh.vertices)):
    x, d, y = mesh.vertices[i]
    mesh.vertices[i] = (-2.759 - y + 0.049 * x, -0.459, x + 1.236)

path(-15.541, 6.585, lambda x: 2.141 - 0.0285 * x, lambda x: 0.459 if x < -4.84 else -0.076)
paving(
    -15.396, -13.225, lambda x: -6.166, lambda x: 0.531, 13, 35, ["7a6d61", "6d635b", "68605b", "877969"], 0.037, 0.003
)
export("InterBikes")
