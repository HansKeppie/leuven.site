"""Hoeveslagerij Ten Halve, Karrestraat 12, Herent.

blender -b --factory-startup --python cities/leuven/bake/ten_halve.py

Local metres, Y up. The house, vending hut,
road and information panel each face a different direction.
"""

import sys
from itertools import pairwise
from math import atan2, ceil, cos, hypot, pi, sin, tau
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(300)
white, ivory, milk, green, pine = "fafdf9", "e9e9dc", "f5f4e3", "168562", "1e6046"
lead, ink, walnut, zinc, steel, alloy = "4b4945", "242729", "624b3d", "7b8080", "a8b2b4", "d2d7d4"
bricks = ["b39d80", "c0a789", "b9a182", "b19b7c", "baa184", "c2a887"]
timber = ["925a3e", "975e42", "78492f", "865439", "965937"]
garage = -3.147
left, right = -5.10, 4.39
eaves = 5.39
shelter_angle = atan2(0.15, 6.15)
house_angle = atan2(0.05, 9.49)


def wall(name):
    move(0, -0.355, 0, 0.365, house_angle)
    save("TenHalve_" + name)


def hut(name):
    move(0, -13.015, 0, 6.915, shelter_angle)
    save("TenHalve_" + name)


def face(points, c):
    add(points, [tuple(range(len(points)))], c)


def slab(a, b, low, high, d, t, c):
    box((a + b) * 0.5, (low + high) * 0.5, d, b - a, high - low, t, c)


def pane(a, b, low, high, d, c):
    face([(a, low, d), (b, low, d), (b, high, d), (a, high, d)], c)


def disk(x, y, d, r, c, n=18):
    face([(x + r * cos(tau * i / n), y + r * sin(tau * i / n), d) for i in range(n)], c)


def legend(word, x, y, d, w, h, c, lean=0.0):
    start = len(vertices)
    sign(word, x, y, d, w, h, c)
    for i in range(start, len(vertices)):
        a, b, v = vertices[i]
        vertices[i] = (a + lean * (v - y), b, v)


def cow(x, y, d, r, c):
    # A bent ear, nose, jaw and long neck in a single stroke colour.
    for path in [
        [(-0.31, 0.45), (-0.54, 0.414), (-0.622, 0.248), (-0.604, 0.138)],
        [(-0.288, 0.336), (-0.261, 0.188), (-0.351, 0.026), (-0.516, -0.105), (-0.44, -0.177), (-0.303, -0.126)],
        [(-0.176, 0.352), (-0.034, 0.456), (0.057, 0.407), (0.026, 0.315), (-0.121, 0.186)],
        [(-0.188, -0.018), (-0.059, -0.142), (0.021, -0.327), (0.143, -0.412)],
    ]:
        pts = [(x + r * a, y + r * b, d) for a, b in path]
        for a, b in pairwise(pts):
            rod(a, b, 0.021 * r, c, 6)
    disk(x - r * 0.283, y + r * 0.121, d, 0.031 * r, c, 9)


def joint(x, y, d, c):
    disk(x, y, d, 0.013, c, 8)


def courses(a, b, lo, hi, vertical=False):
    # The panels between each pair of sills use upright bricks.
    if b - a < 0.014 or hi - lo < 0.005:
        return
    slab(a, b, lo, hi, -0.106, 0.201, "857664")
    xstep, ystep = (0.076, 0.211) if vertical else (0.211, 0.076)
    n = max(1, round((hi - lo) / ystep))
    for j in range(n):
        low = lo + j * (hi - lo) / n
        x = a - (0.5 * xstep if j % 2 else 0)
        while x < b:
            m, p = max(a, x + 0.005), min(b, x + xstep - 0.005)
            if p - m > 0.011:
                pane(m, p, low + 0.005, low + (hi - lo) / n - 0.005, 0.003, rng.choice(bricks))
            x += xstep


# Centre of this frame is the middle of the GRB house frontage.
bay = garage + 0.355
prev = -4.745
for x, w in [(bay, 2.566), (0.421, 1.187), (2.964, 1.158), (4.745, 0)]:
    a, b = x - w / 2, x + w / 2
    courses(prev, a, -0.223, eaves)
    if x == bay:
        courses(a, b, 2.432, 2.636, True)
        courses(a, b, 2.636, eaves)
    elif w:
        courses(a, b, -0.234, 0.986)
        courses(a, b, 2.352, 3.718, True)
        courses(a, b, 5.096, eaves)
    prev = b
wall("House")

# Side walls and rear return, including the small opening on the north.
for side in [-1, 1]:
    idx = len(vertices)
    a, b = (-15.829, 0.054) if side == -1 else (-0.054, 15.829)
    slab(a, b, -0.361, eaves, -0.117, 0.214, "bc9e7f")
    move(idx, side * 4.745, 0, -0.021, side * pi * 0.5)
slab(-4.749, 4.749, -0.183, eaves, -15.782, 0.27, "b79d83")
wall("Brick")
for side in [-1, 1]:
    idx = len(vertices)
    for d, w, lo, hi in (
        [
            (1.911, 0.971, 3.787, 5.066),
            (7.617, 1.485, 3.792, 5.053),
            (5.539, 1.322, 1.105, 2.329),
            (11.81, 1.376, 3.776, 5.088),
        ]
        if side == -1
        else [
            (3.117, 0.923, 0.106, 2.385),
            (5.317, 0.619, 3.831, 5.018),
            (9.311, 1.774, 3.717, 5.051),
            (10.171, 1.012, 1.414, 2.259),
        ]
    ):
        x = side * d
        slab(x - 0.5 * w - 0.096, x + 0.5 * w + 0.096, lo - 0.067, hi + 0.09, 0.018, 0.155, "927c67")
        slab(x - 0.5 * w, x + 0.5 * w, lo, hi, 0.074, 0.093, lead)
        slab(
            x - 0.5 * w + 0.058,
            x + 0.5 * w - 0.058,
            lo + 0.077,
            hi - 0.07,
            0.122,
            0.043,
            "535960" if lo > 0.8 else "5d4d40",
        )
        if w > 1:
            box(x, (hi + lo) / 2, 0.151, 0.055, hi - lo, 0.077, ink)
        if lo < 0.8:
            rod((x - 0.335, 1.064, 0.199), (x - 0.335, 1.46, 0.199), 0.022, steel)
        slab(x - 0.5 * w - 0.069, x + 0.5 * w + 0.069, lo - 0.047, lo + 0.023, 0.14, 0.205, "817b72")
    move(idx, side * 4.745, 0, 0, side * pi * 0.5)
wall("Side")

# Low hip roof with four gutters, two chimneys and generous overhang.
a, b = -5.583, 5.583
near, far = 0.879, -16.611
hip, back = (0, 7.573, -4.705), (0, 7.573, -11.027)
lf, rf, rr, lr = (a, eaves, near), (b, eaves, near), (b, eaves, far), (a, eaves, far)
for points in [[lf, rf, hip], [rf, rr, back, hip], [rr, lr, back], [lr, lf, hip, back]]:
    face(points, "504842")
wall("Tile")
for x, y in [(lf, hip), (rf, hip), (lr, back), (rr, back), (hip, back)]:
    rod(x, y, 0.069, "524942", 9)
slab(a, b, eaves - 0.094, eaves - 0.009, (near + far) / 2, near - far, "493f3b")
for x, y in pairwise([lf, rf, rr, lr, lf]):
    rod(x, y, 0.093, "404645", 10)
for x in [a + 0.239, b - 0.239]:
    for z in [near - 0.139, far + 0.137]:
        bend = x * 0.899
        rod((x, eaves - 0.037, z), (bend, eaves - 0.336, z * 0.909 - 0.622), 0.041, "77736c")
        rod((bend, eaves - 0.336, z * 0.909 - 0.622), (bend, -0.203, z * 0.909 - 0.622), 0.041, "77736c")
for i in range(63):
    z = far + 0.206 + i * 0.274
    for side in (-1, 1):
        box(side * 5.158, eaves - 0.104, z, 0.801, 0.038, 0.024, "625149")
for d in [-5.372, -10.492]:
    box(0, 7.475, d, 0.605, 0.976, 0.704, "b49876")
    box(0, 7.958, d, 0.732, 0.103, 0.773, "554c47")
    for x in [-0.144, 0.144]:
        turned(x, 8.008, d, [(0, 0.073), (0.144, 0.073)], zinc, 9)
wall("Roof")

for x, w in [(0.421, 1.187), (2.964, 1.158)]:
    for lo, hi in [(0.986, 2.352), (3.718, 5.096)]:
        slab(x - w / 2, x + w / 2, lo, hi, -0.177, 0.087, "353338")
        for j in [-1, 0, 1]:
            box(x + j * (w - 0.056) * 0.5, (lo + hi) / 2, -0.073, 0.059, hi - lo, 0.103, "4a4240")
        for y in [lo + 0.024, hi - 0.027]:
            box(x, y, -0.079, w, 0.054, 0.096, "463839")
        box(x, lo - 0.022, 0.022, w + 0.149, 0.063, 0.323, "716961")
        if lo < 2:
            for k in range(16):
                u = x - w / 2 + 0.065 + k * (w - 0.106) / 16
                slab(
                    u,
                    u + (w - 0.081) / 16,
                    lo + 0.103,
                    hi - 0.053,
                    -0.122,
                    0.013,
                    rng.choice(["d2d6d4", "bcbfba", "aab0af"]),
                )
        else:
            slab(x - w / 2 + 0.051, x + w / 2 - 0.05, lo + 0.664, hi - 0.053, -0.122, 0.013, "949899")
            slab(x - w / 2 + 0.054, x + w / 2 - 0.051, lo + 0.083, lo + 0.666, -0.117, 0.015, "53616a")
    box(x, 0.377, 0.171, 1.07, 0.753, 0.468, "927f6b")
    box(x, 0.768, 0.197, 1.139, 0.072, 0.525, "726d66")
    for i in range(8):
        box(x, 0.078 + i * 0.087, 0.403, 1.078, 0.011, 0.029, "786450")
wall("Frames")
for x, w in [(0.421, 1.187), (2.964, 1.158)]:
    for lo, hi in [(0.986, 2.352), (3.718, 5.096)]:
        pane(x - w / 2 + 0.039, x + w / 2 - 0.039, lo + 0.056, hi - 0.061, -0.062, "7a9aab")
wall("Screen")

# Garage, short sill and house number at the left of the panel.
slab(bay - 1.281, bay + 1.281, -0.052, 2.437, -0.206, 0.052, "342f31")
for i in range(5):
    box(bay, 0.307 + i * 0.463, -0.132, 2.546, 0.459, 0.084, "63595a")
    box(bay, 0.088 + i * 0.463, -0.087, 2.552, 0.016, 0.024, "4d4647")
for j in (-1, 1):
    box(bay + j * 1.257, 1.23, -0.074, 0.042, 2.366, 0.091, "453d3e")
slab(bay - 1.297, bay + 1.297, -0.072, 0.083, -0.018, 0.344, "847d72")
box(-4.482, 1.873, 0.042, 0.206, 0.243, 0.093, pine)
box(-4.482, 1.698, 0.037, 0.199, 0.063, 0.076, "d7ba3b")
legend("12", -4.482, 1.876, 0.096, 0.147, 0.112, white)
box(-4.482, 1.133, 0.059, 0.258, 0.321, 0.103, white)
disk(-4.482, 1.148, 0.116, 0.067, pine)
box(-4.403, 4.733, 0.077, 0.156, 0.246, 0.151, steel)
box(-4.405, 4.747, 0.152, 0.118, 0.123, 0.039, ink)
wall("Garage")

# White sign with the farm's two-line name and a drawn cattle profile.
box(bay, 3.638, 0.028, 1.556, 1.471, 0.047, "c1c6b6")
slab(bay - 0.761, bay + 0.761, 2.922, 4.354, 0.056, 0.025, white)
legend("Hoeveslagerij", bay - 0.301, 4.168, 0.078, 0.796, 0.122, pine, 0.189)
legend("Ten Halve", bay + 0.301, 4.029, 0.078, 0.716, 0.134, pine, 0.229)
cow(bay - 0.222, 3.684, 0.084, 0.602, green)
for i, (word, w) in enumerate([("Rundsvlees", 0.513), ("Eigen kweek", 0.518), ("Op bestelling", 0.558)]):
    legend(word, bay + 0.258, 3.779 - i * 0.127, 0.082, w, 0.066, lead)
slab(bay - 0.748, bay + 0.748, 3.077, 3.266, 0.071, 0.016, green)
legend("Karrestraat 12", bay, 3.173, 0.094, 0.849, 0.103, milk)
legend("HERENT", bay, 2.995, 0.091, 0.414, 0.061, pine)
for x in [-0.715, 0.715]:
    for y in [2.979, 4.298]:
        joint(bay + x, y, 0.086, zinc)
wall("Sign")

# Vending hut. Its separate footprint is rotated with respect to the house.
half = hypot(6.15, 0.15) / 2
depth = hypot(0.07, 2.98)
slab(-half, half, 2.403, 2.489, -depth / 2, depth, "555957")
for k in range(29):
    box(-half + 0.071 + k * 0.214, 2.496, -depth / 2, 0.031, 0.023, depth, "6b706e")
slab(-half, half, 0.071, 2.438, -depth + 0.069, 0.144, "524733")
slab(-half, -half + 0.145, 0.095, 2.396, -depth / 2, depth, "434047")
slab(half - 0.112, half, 0.119, 2.45, -depth / 2, depth, "654f3f")
for i in range(15):
    box(half, 0.197 + i * 0.152, -depth / 2, 0.034, 0.146, depth - 0.024, rng.choice(timber))
for z in [-depth + 0.035, -depth / 2, -0.051]:
    box(half + 0.016, 1.289, z, 0.034, 2.339, 0.061, "a1a091")
slab(-half, half, 2.116, 2.526, -0.025, 0.138, white)
for x in [-half + 0.047, half - 0.054, -0.269, 0.911]:
    box(x, 1.309, -0.009, 0.057, 2.369, 0.082, alloy)
for x in [-1.612, 1.488]:
    box(x, 2.411, -1.498, 2.973, 0.038, 2.883, "bcbfb4")
    box(x, 2.377, -1.016, 1.649, 0.051, 0.098, "fff7cf")
cow(-2.772, 2.307, 0.059, 0.362, pine)
for x, y, w, h, t, c in [
    (-1.669, 2.316, 1.998, 0.176, "VLEESAUTOMAAT", pine),
    (-0.441, 2.377, 0.166, 0.142, "24", ink),
    (-0.236, 2.255, 0.165, 0.141, "24", ink),
    (0.307, 2.316, 0.666, 0.17, "BROOD", pine),
    (1.813, 2.316, 1.994, 0.176, "AARDAPPELAUTOMAAT", pine),
]:
    legend(t, x, y, 0.067, w, h, c)
box(-0.331, 2.312, 0.068, 0.018, 0.277, 0.012, ink, -0.401)
for x in [-half + 0.109, half - 0.102, -0.043, 0.788]:
    for y in [2.156, 2.487]:
        joint(x, y, 0.058, lead)
for x, y, r in [(2.927, 2.299, 0.094), (2.969, 2.371, 0.053), (2.862, 2.268, 0.038)]:
    disk(x, y, 0.069, r, "d8bf72")
    disk(x + 0.022, y + 0.016, 0.076, 0.008, "96772a", 8)
hut("Canopy")


# Locker doors continue around the internal corner. The first green
# vending machine faces the left aisle rather than the street.
def lockers(x, z, w, count):
    slab(x, x + w, 0.189, 2.186, z - 0.257, 0.515, "323938")
    for i in range(count):
        u = x + (i + 0.5) * w / count
        box(u, 1.219, z + 0.019, w / count - 0.033, 1.758, 0.029, "92a09c")
        for j in range(7):
            y = 0.484 + j * 0.235
            box(u, y, z + 0.055, w / count - 0.036, 0.223, 0.053, rng.choice(["abb3b0", "b2bcb7", "c7ccc7"]))
            box(u, y, z + 0.089, w / count - 0.123, 0.122, 0.029, "2e3b40")
            box(u + 0.016, y - 0.078, z + 0.112, 0.072, 0.016, 0.053, alloy)
            box(u - 0.036, y - 0.019, z + 0.104, 0.046, 0.039, 0.005, "8d5342" if (i + j) % 3 else "6b5150")
    for a in range(3):
        box(x + w / 2, 0.26 + a * 0.034, z + 0.053, w - 0.053, 0.012, 0.048, steel)


lockers(-2.312, -2.032, 2.546, 8)
i = len(vertices)
lockers(0.719, 0, 1.396, 4)
slab(0.002, 0.731, 0.136, 2.224, -0.327, 0.663, "4d4a4b")
slab(0.023, 0.711, 0.211, 2.186, 0.026, 0.057, "87a245")
slab(0.124, 0.612, 0.662, 2.051, 0.071, 0.055, ink)
for j in range(5):
    for k in range(3):
        u = 0.209 + 0.152 * k
        box(u, 0.796 + j * 0.243, 0.114, 0.116, 0.201, 0.081, rng.choice(["88784b", "ad8850", "b09d57"]))
        box(u, 0.774 + j * 0.243, 0.159, 0.092, 0.057, 0.013, white)
box(0.357, 0.476, 0.089, 0.487, 0.183, 0.092, "434848")
box(0.667, 1.635, 0.102, 0.127, 0.412, 0.092, lead)
move(i, -2.335, 0, 0, pi / 2)
slab(-2.995, -2.301, 0.116, 2.251, 0.006, 0.056, "484448")
box(-2.531, 1.936, 0.041, 0.265, 0.146, 0.019, ivory, -0.053)
hut("Freezer")

# Timber-faced potato machine, collection slots, display and pay module.
slab(0.794, 3.012, 0.116, 2.211, -1.536, 2.087, "695140")
for k in range(13):
    box(1.862, 0.211 + k * 0.15, -0.476, 2.145, 0.145, 0.041, rng.choice(timber))
for u in [1.097, 1.867, 2.415, 2.912]:
    box(u, 1.174, -0.426, 0.037, 1.966, 0.097, alloy)
for y in [0.223, 2.112]:
    box(2.011, y, -0.412, 1.861, 0.037, 0.099, alloy)
slab(1.896, 2.397, 0.258, 2.099, -0.412, 0.097, lead)
for j in range(5):
    y = 0.432 + j * 0.363
    box(2.146, y, -0.338, 0.434, 0.316, 0.063, ink)
    box(2.134, y, -0.293, 0.297, 0.172, 0.051, "696e67")
    box(2.131, y + 0.048, -0.259, 0.214, 0.048, 0.036, ivory)
    box(2.14, y - 0.089, -0.258, 0.342, 0.023, 0.059, alloy)
for j in range(2):
    box(1.493, 1.168 + j * 0.367, -0.382, 0.607, 0.262, 0.064, white)
    for k in range(3):
        box(1.483, 1.218 + j * 0.367 - k * 0.055, -0.346, 0.436 - k * 0.066, 0.017, 0.007, zinc)
slab(2.47, 2.88, 0.644, 2.084, -0.217, 0.467, "eee9d9")
box(2.72, 1.863, 0.023, 0.216, 0.188, 0.051, lead)
box(2.72, 1.873, 0.055, 0.139, 0.081, 0.013, "739888")
for i in range(3):
    for j in range(4):
        box(2.638 + i * 0.075, 1.686 - j * 0.066, 0.029, 0.054, 0.042, 0.017, steel)
box(2.529, 1.129, 0.032, 0.051, 0.277, 0.072, zinc)
box(2.671, 0.557, -0.057, 0.128, 0.296, 0.14, white)
slab(0.784, 3.03, 0.099, 0.216, -0.406, 0.487, "6b6458")
hut("Potatoes")

# Product banner, divider, standing chalkboard and potato bucket.
slab(0.252, 0.799, 0.121, 2.41, -1.265, 2.448, walnut)
for u in [-2.204, -1.37, -0.652, 0.138]:
    turned(u, 0.081, -2.131, [(0, 0.054), (0.133, 0.054)], steel, 8)
for z in [-0.381, -1.36, -1.946]:
    turned(-2.486, 0.082, z, [(0, 0.054), (0.134, 0.054)], steel, 8)
for u in [-0.29, 0.24]:
    box(u, 0.122, 0.034, 0.054, 0.083, 0.189, steel)
    box(u, 0.207, 0.01, 0.031, 0.189, 0.044, zinc)
box(-0.009, 1.176, 0.063, 0.831, 1.922, 0.037, "f6edce")
pane(-0.418, 0.4, 0.641, 1.761, 0.085, "a9c7d4")
pane(-0.418, 0.4, 0.641, 1.304, 0.089, "829c38")
legend("Quinoa", -0.011, 2.016, 0.087, 0.445, 0.087, "708534")
legend("Lokaal geteeld", -0.011, 1.893, 0.087, 0.641, 0.059, walnut)
for i in range(-5, 6):
    face(
        [(0.073 * i - 0.061, 0.641, 0.093), (0.073 * i - 0.023, 0.641, 0.093), (0.026 * i + 0.117, 1.304, 0.093)],
        "bbc454",
    )
for i in range(7):
    x = rng.uniform(-0.234, 0.137)
    a = rng.uniform(-0.145, 0.162)
    h = rng.uniform(1.057, 1.562)
    rod((x, 0.654, 0.098), (x + a, h, 0.098), 0.009, pine, 6)
    for j in range(9):
        disk(x + a + (-1) ** j * 0.024, h + 0.019 * j, 0.108, 0.034, rng.choice(["e3cb70", "f5e69c", "bda553"]), 7)
cow(-0.159, 0.443, 0.096, 0.324, pine)
legend("Ten Halve", 0.131, 0.428, 0.096, 0.416, 0.068, pine, 0.16)
for u in [0.457, 0.985]:
    rod((u, 0.093, 0.017), (u - 0.02, 1.732, 0.16), 0.017, steel)
box(0.721, 1.188, 0.141, 0.624, 1.021, 0.067, alloy, -0.073)
box(0.721, 1.188, 0.183, 0.596, 0.991, 0.036, "3d5653", -0.073)
for i in range(5):
    for j in range(8):
        x = 0.534 + 0.051 * j
        y = 1.557 - i * 0.16 - 0.045 * j / 8
        if rng.random() < 0.85:
            box(x, y, 0.206, 0.041, 0.013, 0.004, ivory, rng.uniform(-0.39, 0.49))
turned(1.236, 0.091, 0.046, [(0, 0.114), (0.252, 0.161), (0.259, 0.179), (0.284, 0.178), (0.296, 0.158)], "388b7d", 12)
for i in range(8):
    oval(
        1.236 + rng.uniform(-0.088, 0.088),
        0.404 + 0.074 * i / 8,
        0.041 + rng.uniform(-0.06, 0.06),
        0.067,
        0.044,
        0.059,
        rng.choice(["c3905c", "c69953", "b08542"]),
        7,
    )
hut("Produce")

# The education sign sits obliquely to the house and shows the layout
# of a farm. Small pictograms stand in for the fine, illegible print.
for x in [-0.62, 0.62]:
    box(x, 0.719, 0, 0.063, 1.524, 0.083, "887a68")
    box(x, 1.482, 0, 0.069, 0.021, 0.089, steel)
for y in [0.607, 1.416]:
    box(0, y, -0.007, 1.196, 0.065, 0.067, walnut)
box(0, 1.012, 0, 1.193, 0.749, 0.041, "edf2eb")
pane(-0.597, 0.597, 0.647, 0.731, 0.024, "39748a")
pane(-0.57, -0.031, 1.232, 1.362, 0.024, "b0b456")
legend("De hoeve", -0.301, 1.302, 0.031, 0.431, 0.073, white)
legend("Boeren met Klasse", -0.238, 0.69, 0.031, 0.631, 0.054, white)
for i in range(6):
    x = -0.412 + 0.158 * i
    box(x, 1.071 + 0.128 * x, 0.027, 0.161, 0.14, 0.006, ["aabeba", "819e94", "668b84"][i % 3], 0.127)
    box(x, 1.069 + 0.128 * x, 0.034, 0.074, 0.061, 0.006, "cdd9d0", 0.127)
for i in range(5):
    x = -0.479 + 0.225 * i
    box(x, 0.866, 0.027, 0.119, 0.039, 0.006, "639580")
    box(x - 0.026, 0.897, 0.028, 0.05, 0.077, 0.005, pine)
    for a, r in [(-0.042, 0.035), (0.054, 0.022)]:
        disk(x + a, 0.835, 0.034, r, lead, 9)
        disk(x + a, 0.835, 0.036, r * 0.51, ivory, 8)
    for j in range(3):
        box(x, 0.787 - 0.017 * j, 0.028, 0.112 + rng.uniform(0.021, 0.072), 0.007, 0.005, zinc)
for i in range(3):
    cow(0.077 + i * 0.188, 1.309, 0.032, 0.141, pine)
move(0, 0.237, 0, 8.837, 0.681)
save("TenHalve_Notice")
for u in [-1.752, -1.37]:
    box(u, 0.441, 10.557, 0.067, 0.931, 0.338, "8b8679")
box(-1.561, 0.707, 10.557, 0.374, 0.358, 0.316, "817e76")
box(-1.561, 0.812, 10.721, 0.305, 0.044, 0.041, ink)
box(-1.561, 0.912, 10.557, 0.479, 0.054, 0.392, "aaa9a1")
save("TenHalve_Mail")

# Local terrain mesh heights in mm at 2 m intervals relative to the
# facade origin. Rows start at d=-18, columns at u=-18.
levels = (
    (-26, -10, 5, 20, 12, 0, -12, -21, -30, -39, -48, -58, -67, -76, -85),
    (-19, -4, 11, 26, 15, 4, -5, -15, -24, -33, -42, -51, -60, -69, -78),
    (-13, 2, 17, 29, 19, 10, 1, -8, -17, -26, -35, -44, -53, -62, -71),
    (-3, 12, 27, 33, 24, 16, 7, -1, -10, -19, -28, -37, -46, -55, -64),
    (8, 21, 32, 35, 27, 18, 10, 1, -7, -15, -24, -32, -41, -49, -58),
    (15, 27, 38, 38, 30, 21, 13, 4, -4, -13, -21, -30, -38, -47, -55),
    (21, 32, 44, 41, 33, 24, 16, 7, -1, -10, -18, -27, -35, -44, -52),
    (27, 38, 49, 44, 35, 27, 18, 10, 1, -7, -16, -24, -33, -41, -49),
    (32, 44, 55, 47, 38, 30, 21, 13, 4, -4, -13, -21, -30, -38, -48),
    (38, 49, 58, 50, 41, 33, 24, 16, 7, -1, -10, -18, -27, -38, -49),
    (44, 55, 61, 52, 44, 35, 27, 18, 10, 1, -7, -16, -27, -39, -51),
    (49, 61, 64, 55, 47, 38, 30, 21, 13, 4, -5, -17, -29, -41, -53),
    (55, 66, 66, 58, 49, 41, 33, 24, 16, 5, -7, -19, -31, -43, -55),
    (61, 72, 69, 61, 52, 44, 35, 27, 15, 3, -9, -21, -33, -44, -56),
    (66, 78, 72, 64, 55, 47, 37, 25, 13, 1, -11, -22, -34, -46, -58),
    (72, 83, 75, 66, 58, 47, 35, 23, 11, 0, -12, -24, -36, -48, -60),
    (78, 86, 78, 69, 57, 45, 34, 22, 10, -2, -14, -26, -38, -50, -61),
    (83, 89, 79, 67, 56, 44, 32, 20, 8, -4, -16, -28, -39, -51, -63),
    (88, 89, 78, 66, 54, 42, 30, 18, 6, -6, -17, -29, -41, -53, -65),
)


def level(x, d):
    a, b = min(13.999, max(0, (x + 18) / 2)), min(17.999, max(0, (d + 18) / 2))
    u, v = int(a), int(b)

    def row(j):
        return levels[j][u] * (1 - a + u) + levels[j][u + 1] * (a - u)

    return (row(v) * (1 - b + v) + row(v + 1) * (b - v)) * 0.001


def patch(left, right, start, end, c, h=0.021):
    n, m = ceil((right - left) / 1.375), ceil(((end if end is not None else 10.399 - 0.517 * left) - start) / 1.375)
    for i in range(n):
        for j in range(m):
            points = []
            for a, b in [(0, 0), (0, 1), (1, 1), (1, 0)]:
                x = left + (right - left) * (i + a) / n
                d = start + ((end if end is not None else 10.399 - 0.517 * x) - start) * (j + b) / m
                points.append((x, level(x, d) + h, d))
            add(points, [(0, 1, 2), (2, 3, 0)], c)


patch(-16.415, -1.785, -0.28, None, "666569")
patch(-9.848, -5.028, -15.937, -0.28, "666569")
save("TenHalve_Forecourt")
patch(-12.28, -9.93, 6.965, 9.955, "b1aca1", 0.032)
slab(-16.132, -9.887, -0.124, 0.097, 5.48, 3.051, "aca799")
save("TenHalve_Footway")

patch(-1.785, 9.33, 0.23, None, "747d46")
patch(4.18, 9.33, -15.912, 0.23, "778746")
patch(-16.415, -9.848, -15.77, -0.28, "75824b")
for a, b in [((-1.785, 2.116), (1.793, 2.152)), ((1.793, 2.152), (4.781, 0.125))]:
    for j in range(16):
        points = []
        for t, y in [(j, -0.335), (j, 0.335), (j + 1, 0.335), (j + 1, -0.335)]:
            x = a[0] + (b[0] - a[0]) * t / 16
            d = a[1] + (b[1] - a[1]) * t / 16 + y
            points.append((x, level(x, d) + 0.039, d))
        add(points, [(0, 1, 2), (2, 3, 0)], "878179")


# Low blades near the boundary and stems through the front bed.
def leaf(x, z, y, h, dx, dz, w, c):
    points = [
        (x - w, y, z),
        (x + w, y, z),
        (x + dx * 0.6 + w * 0.75, y + h * 0.68, z + dz * 0.37),
        (x + dx, y + h, z + dz),
        (x + dx * 0.6 - w * 0.75, y + h * 0.68, z + dz * 0.37),
    ]
    add(points, [(0, 1, 2, 4), (2, 3, 4)], c)


grass = Random(311)
for i in range(354):
    x = grass.uniform(-1.56, 8.52)
    z = 10.4 - 0.517 * x - grass.uniform(0.05, 1.821)
    for k in range(3):
        leaf(
            x,
            z,
            level(x, z) + 0.012,
            grass.uniform(0.037, 0.099),
            grass.uniform(-0.041, 0.041),
            grass.uniform(-0.047, 0.047),
            0.012,
            grass.choice(["748446", "6d723d", "9c9b57", "606f38"]),
        )
for x, start, end, h, w in [(9.04, -14.75, 4.36, 1.99, 0.74), (-10.447, -15.09, 2.376, 1.838, 0.56)]:
    box(x, h * 0.472, (start + end) / 2, w, h * 1.092, end - start, "495327")
    for j in range(25):
        d = start + 0.29 + (end - start - 0.58) * j / 24
        oval(
            x,
            h - 0.313,
            d,
            w * rng.uniform(0.493, 0.552),
            rng.uniform(0.331, 0.435),
            0.508,
            rng.choice(["52612f", "615f31", "5e6a32", "536032"]),
            6,
        )

for i in range(59):
    x = -1.321 + 4.404 * i / 58
    d = rng.uniform(0.73, 1.146)
    h = rng.uniform(0.103, 0.211)
    oval(x, h + 0.056, d, 0.183, h + 0.057, 0.168, rng.choice(["475924", "5b622a", "4d5626"]), 5)
    for j in range(10):
        leaf(
            x,
            d,
            0.096,
            rng.uniform(0.251, 0.735),
            rng.uniform(-0.194, 0.194),
            rng.uniform(-0.212, 0.233),
            rng.uniform(0.011, 0.026),
            rng.choice(["738636", "737f3d", "656b2a", "485829", "8d934b"]),
        )
for i in range(27):
    d = -0.064 - 0.077 * i
    h = rng.uniform(0.432, 1.029)
    oval(-5.325, h * 0.392, d, 0.224, 0.49 * h, 0.183, "45522b", 5)
    for j in range(8):
        leaf(
            -5.493,
            d,
            0.065,
            rng.uniform(0.25, h + 0.11),
            rng.uniform(-0.161, 0.171),
            rng.uniform(-0.14, 0.16),
            0.024,
            rng.choice(["657139", "495725", "536330"]),
        )
    if i % 2:
        rod((-5.366, 0.155, d), (-5.484, h, d), 0.012, "485324", 5)
        for k in range(3):
            oval(
                -5.498 + rng.uniform(-0.022, 0.025),
                h + 0.024 * k,
                d + 0.016 * cos(k * 2),
                0.034,
                0.027,
                0.039,
                rng.choice(["b44040", "a54139", "e08e7a"]),
                5,
            )
save("TenHalve_Privet")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/TenHalve.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
