"""De Nieuw Route, Nijvelsebaan 118 and the corner entrance of 120.

blender -b --factory-startup --python cities/leuven/bake/nieuw_route.py

Model along the GRB street line in metres,
with the origin below the change of roof height. Export in the original
shop marker's coordinate system so the tile and the roamer share a pin.
"""

import sys
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin, tau
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(316)
angle = atan2(1.01, 7.26)
left, split, end, door = -9.41, -5.62, 7.33, -4.18
black, ink, white, silver, iron = "1c1e23", "30313a", "fffdf7", "bfc0bd", "4c4a4b"
mahogany, slate = "704434", "50545d"
ochre = ["ffb565", "f9af5d", "fdb265", "fcac5a", "ffb868", "ffb362"]
bricks = ["955a48", "985c4b", "83504a", "9d624c", "a46a57", "855246"]
coal = ["4e535a", "515961", "545c60", "464d54"]
high, low = 6.34, 4.89
cut = -atan2(2.42, 1.723)
corner_width = hypot(2.42, 1.723)


def finish(name):
    move(0, -3.71, 0, -0.03, angle)
    save("NieuwRoute_" + name)


def slab(a, b, lo, hi, z, t, c):
    box((a + b) / 2, (lo + hi) / 2, z, b - a, hi - lo, t, c)


def face(points, c):
    add(points, [tuple(range(len(points)))], c)


def pane(a, b, lo, hi, z, c):
    face([(a, lo, z), (b, lo, z), (b, hi, z), (a, hi, z)], c)


def stroke(path, r, c):
    for p, q in pairwise(path):
        rod(p, q, r, c, 6)


def ring(x, y, z, r, c, n=32):
    face([(x + r * cos(tau * i / n), y + r * sin(tau * i / n), z) for i in range(n)], c)


def on_wall(name, a, b):
    # Join the two horizontal points with the outward face at d=0.
    move(0, a[0], 0, a[1], atan2(a[1] - b[1], b[0] - a[0]))
    finish(name)


def section(a, b, lo, hi, palette, mortar):
    if b - a < 0.014 or hi - lo < 0.005:
        return
    slab(a, b, lo, hi, -0.157, 0.311, mortar)
    n = max(1, round((hi - lo) / 0.081))
    h = (hi - lo) / n
    for i in range(n):
        y = lo + i * h
        x = a - (0.096 if i % 2 else 0)
        while x < b:
            l, r = max(a, x + 0.004), min(b, x + 0.196)
            if r - l > 0.006:
                pane(l, r, y + 0.004, y + h - 0.004, 0.003, rng.choice(palette))
            x += 0.201


def elevation(a, b, height, openings, painted=True):
    # Keep one bond across the windows, including the upper blind lintels.
    cuts = sorted({-0.56, 0.61, height} | {v for _, _, lo, hi in openings for v in (lo, hi)})
    for low_y, high_y in pairwise(cuts):
        c, mortar = ochre, "e9a155"
        if not painted:
            c, mortar = bricks, "bb9981"
        elif high_y <= 0.61:
            c, mortar = coal, slate
        right = a
        for x, w, lo, hi in openings:
            if low_y >= hi or high_y <= lo:
                continue
            section(right, x - w / 2, low_y, high_y, c, mortar)
            right = x + w / 2
        section(right, b, low_y, high_y, c, mortar)
    for x, w, lo, hi in openings:
        # Flat soldier course with one projecting brick outline.
        n = round((w + 0.238) / 0.082)
        for j in range(n):
            box(
                x + (j - 0.5 * (n - 1)) * (w + 0.238) / n,
                hi + 0.094,
                0.015,
                (w + 0.238) / n - 0.006,
                0.188,
                0.043,
                rng.choice(ochre if painted else bricks),
            )
        box(x, hi + 0.202, 0.023, w + 0.301, 0.019, 0.046, ("cd8545" if painted else "734733"))
        bottom = max(lo, 0.61) if painted else lo
        for k in (-1, 1):
            box(
                x + k * (w / 2 + 0.065),
                (hi + bottom) / 2,
                0.017,
                0.114,
                hi - bottom,
                0.04,
                ("efa85e" if painted else "945443"),
            )


displays = [(-2.048, 2.079, 1.173, 2.753), (1.426, 1.991, 1.173, 2.753)]
upper = [(-4.18, 1.14, 4.315, 5.51), (-2.048, 1.20, 4.315, 5.51), (1.113, 1.94, 3.951, 4.69)]
neighbour = [(-7.594, 1.064, 1.242, 3.069), (-7.594, 1.064, 4.312, 5.509)]
elevation(left, split, high, neighbour, False)
elevation(split, 0, high, [(door, 1.143, 0.307, 2.736), upper[0], displays[0], upper[1]])
elevation(0, end, low, [upper[2], displays[1], (5.37, 2.844, 0.064, 2.473)])
finish("Wall")


# The lower roof meets the exposed brick gable of the tall pair.
# The shallow rear sheds follow the baked adjoining buildings.
def gable(a, b, h, rise):
    w = hypot(a[0] - b[0], a[1] - b[1])
    slab(0, w, -0.61, h, -0.104, 0.219, "8a5244")
    face([(0, h, 0.011), (w, h, 0.011), (w * 0.5, h + rise, 0.011)], "8f5845")
    for x in [0, w]:
        rod((x, h + 0.012, 0.018), (w * 0.5, h + rise + 0.014, 0.018), 0.067, iron)
    move(0, a[0], 0, a[1], atan2(a[1] - b[1], b[0] - a[0]))


gable((end, 0), (8.478, -5.827), low, 2.104)
finish("BrickGable")
gable((0, -0.07), (0, -7.27), high, 2.189)
finish("Diagonal")


# Four planes meet above the chamfered corner. Tile caps follow the
# horizontal ridges, including the sweep just over the downpipe.
def roof(a, b, c, d):
    face([a, b, c, d], "955c4c")


roof((left, high, 0.144), (0.031, high, 0.144), (0.031, high + 2.251, -3.67), (-7.09, high + 2.251, -3.67))
roof((-11.221, high, -2.403), (left, high, 0.144), (-7.09, high + 2.251, -3.67), (-11.11, high + 2.251, -3.67))
roof((-11.11, high + 2.251, -3.67), (0.031, high + 2.251, -3.67), (0.031, high, -7.45), (-11.18, high, -7.45))
roof((-0.035, low, 0.182), (end + 0.083, low, 0.182), (7.992, low + 2.136, -2.913), (-0.035, low + 2.136, -2.913))
roof((-0.035, low + 2.136, -2.913), (7.992, low + 2.136, -2.913), (8.588, low, -5.949), (-0.035, low, -5.949))
finish("Tile")
for x1, x2, y, z in [(-11.111, 0.044, high + 2.25, -3.67), (-0.053, 8.021, low + 2.132, -2.913)]:
    rod((x1, y, z), (x2, y, z), 0.084, "80483b", 10)
for x1, x2, h, colour in [(left, 0, high, "bc925d"), (0, end, low, "59433f")]:
    for y, z, w, c in [
        (h - 0.011, 0.151, 0.221, colour),
        (h - 0.106, 0.12, 0.064, iron),
        (h + 0.052, 0.231, 0.058, "6a5a52"),
    ]:
        box((x1 + x2) / 2, y, z / 2, x2 - x1 + 0.105, w, z + 0.086, c)
for x in (-5.691, -0.27):
    box(x, 8.343, -3.69, 0.433, 1.255, 0.513, "854436")
    box(x, 8.948, -3.69, 0.508, 0.115, 0.59, "b6a48c")
    turned(x, 9.003, -3.69, [(0, 0.097), (0.192, 0.089)], iron)
turned(0.626, 5.875, -1.97, [(0, 0.094), (1.88, 0.094), (1.914, 0.114), (2.035, 0.112)], silver)
# The rear is an extrapolation. Close the block behind both ridges
# rather than leaving a gap where the original two tile roofs meet.
for x1, x2, d, back, h in [(-11.1, -0.124, -6.84, -18.54, 5.974), (-0.216, 8.474, -5.76, -16.452, 5.285)]:
    slab(x1, x2, -0.728, h, (d + back) / 2, d - back, "885647")
    slab(x1 - 0.011, x2 + 0.011, h, h + 0.073, (d + back) / 2, d - back + 0.048, "665950")
    slab(x1, x2, h - 0.203, h + 0.115, d - 0.445, 1.122, "6b483c")
finish("Roof")

# The angled door belongs to number 120. It is not part of the frituur.
elevation(-corner_width, 0, high, [(-1.417, 1.01, 0.102, 2.681), (-1.417, 1.217, 4.289, 5.477)], False)
for y, c, w, h in [
    (1.394, slate, 0.998, 2.562),
    (1.29, iron, 0.923, 1.716),
    (2.391, slate, 0.923, 0.389),
    (0.064, "a8a195", 1.138, 0.165),
    (4.873, iron, 1.187, 1.193),
    (4.872, "485568", 1.084, 1.081),
    (4.245, "948b85", 1.312, 0.113),
]:
    box(-1.417, y, -0.132, w, h, 0.148, c)
box(-1.786, 1.267, 0.022, 0.042, 0.489, 0.071, silver)
for y in [3.078, 3.831, 5.816]:
    box(-1.417, y, 0.056, 2.611, 0.067, 0.067, "74453b")
for x in [-1.89, -0.946]:
    box(x, 3.943, 0.089, 0.073, 0.639, 0.069, silver)
box(-1.482, high, 0.054, corner_width + 0.11, 0.18, 0.208, "b18a5c")
box(-1.482, high + 0.075, 0.143, corner_width + 0.11, 0.052, 0.095, "6a5a52")
move(0, left, 0, 0, cut)
finish("Corner")

# Brick side elevation with high casements, between the chamfer and
# the stepped rear roof. Close the triangular end up to the ridge.
face([(-11.206, high, -7.55), (-11.126, high, -2.324), (-11.11, high + 2.251, -3.67)], "8a5046")
for p in [(-11.183, high, -7.451), (-11.192, high, -2.408)]:
    rod(p, (-11.11, high + 2.251, -3.67), 0.081, iron)
finish("DiagonalEnd")
slab(0, 6.055, -0.633, high, -0.172, 0.324, "8d544b")
on_wall("Brick", (-11.196, -8.408), (-11.133, -2.415))
for u in [1.672, 4.119]:
    for lo, hi in [(1.241, 2.911), (4.323, 5.561)]:
        slab(u - 0.586, u + 0.586, lo - 0.064, hi + 0.057, 0.032, 0.093, "7a4538")
        slab(u - 0.485, u + 0.485, lo, hi, 0.097, 0.083, iron)
        slab(u - 0.442, u + 0.442, lo + 0.053, hi - 0.052, 0.122, 0.079, "505967")
        slab(u - 0.621, u + 0.621, lo - 0.119, lo - 0.043, 0.116, 0.216, "95867d")
box(3.017, high - 0.027, 0.025, 6.083, 0.174, 0.259, "9e7856")
on_wall("SideFrames", (-11.196, -8.408), (-11.133, -2.415))


# Glazed shop doors, display blinds, street reflections and etched panes.
def frame(x, w, lo, hi, c):
    for k in (-1, 1):
        slab(x + k * (w - 0.075) / 2 - 0.039, x + k * (w - 0.075) / 2 + 0.039, lo, hi, -0.141, 0.089, c)
        y = (hi + lo) / 2 + k * (hi - lo - 0.082) / 2
        box(x, y, -0.146, w, 0.086, 0.099, c)


for i, (x, w, lo, hi) in enumerate(upper + neighbour + displays):
    frame(x, w, lo, hi, mahogany if i not in (3, 4) else iron)
    sash = i in (2, 5, 6)
    if sash:
        box(x, (lo + hi) / 2, -0.129, 0.105, hi - lo, 0.102, mahogany)
    box(x, lo - 0.035, 0.013, w + 0.321, 0.067, 0.278, "4d4b52")
    box(x, lo - 0.009, 0.152, w + 0.294, 0.016, 0.018, "989598")
    lower = (lo + hi) / 2
    if i < 5:
        box(x, lower, -0.207, w - 0.09, hi - lo - 0.12, 0.033, ["897571", "978580", "625a5b", "bad3d4", "655a59"][i])
    if i in (0, 1, 4, 5, 6, 2):
        a, b = x - w * 0.5 + 0.074, x - 0.051 if sash else x + w * 0.5 - 0.074
        slab(a, b, lo + 0.073, hi - 0.076, -0.189, 0.028, "817977" if i < 5 else "aaa6a8")
        for j in range(int((hi - lo - 0.14) / 0.041)):
            box((a + b) / 2, lo + 0.084 + j * 0.041, -0.168, b - a, 0.009, 0.014, "69636a" if i < 5 else "8c888a")
    elif i == 3:
        slab(x - w / 2 + 0.077, x + w / 2 - 0.078, lo + 0.534, hi - 0.068, -0.164, 0.041, "b2c7c7")
    if i >= 5:
        slab(x + 0.064, x + w * 0.5 - 0.075, lo + 0.073, hi - 0.43, -0.186, 0.038, "acb9b3")
    if i == 3:
        slab(x - 0.402, x + 0.402, 0.235, 0.556, -0.031, 0.118, "4c4747")
        for j in range(8):
            box(x, 0.247 + j * 0.04, 0.036, 0.784, 0.018, 0.024, "7e7973")
        box(x - 1.071, 2.515, 0.037, 0.693, 0.204, 0.069, "f1e8de")
        sign("NIJVELSEBAAN", x - 1.071, 2.514, 0.078, 0.592, 0.073, "55546b")
finish("Frames")
for x, w, lo, hi in upper + neighbour:
    pane(x - w / 2 + 0.068, x + w / 2 - 0.068, lo + 0.078, hi - 0.083, -0.113, "737177" if lo > 4 else "9bacc9")
finish("Glass")
for x, w, lo, hi in displays + [(door, 1.039, 0.347, 2.707)]:
    pane(x - w / 2 + 0.056, x + w / 2 - 0.056, lo + 0.062, hi - 0.075, -0.104 if x != door else -0.157, "a9c5be")
finish("Screen")

frame(door, 1.1, 0.358, 2.711, mahogany)
slab(door - 0.515, door + 0.515, 0.373, 0.713, -0.144, 0.097, mahogany)
slab(door - 0.435, door + 0.435, 0.754, 2.155, -0.221, 0.024, "9baea8")
slab(door - 0.465, door + 0.465, 2.308, 2.612, -0.211, 0.022, "50504f")
box(door + 0.396, 1.328, -0.065, 0.047, 0.245, 0.097, black)
rod((door + 0.405, 1.402, 0.007), (door + 0.281, 1.402, 0.007), 0.021, iron, 8)
for i, c in enumerate(["e86f53", white, "444485", "d3b86e"]):
    ring(door + 0.376, 2.461 - i * 0.107, -0.079, 0.041, c, 12)
slab(door - 0.36, door + 0.352, 0.456, 0.624, -0.067, 0.038, white)
for j in range(10):
    box(door - 0.269 + j * 0.043, 0.546, -0.041, 0.033, 0.069 + j % 2 * 0.017, 0.011, "b15332")
ring(door + 0.239, 0.547, -0.038, 0.052, "4f6361", 12)
for x in [door - 0.777, door + 0.774]:
    box(x, 2.028, 0.059, 0.098, 0.276, 0.106, ink)
    box(x, 1.892, 0.068, 0.071, 0.036, 0.071, "979085")
box(door + 0.86, 1.541, 0.055, 0.329, 0.464, 0.078, ink)
sign("OPEN", door + 0.86, 1.691, 0.104, 0.169, 0.049, white)
for i in range(5):
    for dx, w in [(-0.075, 0.069), (0.052, 0.126)]:
        box(door + 0.86 + dx, 1.613 - i * 0.053, 0.101, w, 0.016, 0.023, "b0b3b0")
finish("Door")
for a, b, y, z in [(-0.593, 0.593, 0.157, 0.341), (-0.56, 0.56, 0.303, 0.096), (-0.526, 0.526, 0.352, -0.071)]:
    slab(door + a, door + b, -0.107, y, (z - 0.36) * 0.5, z + 0.36, "9d9990")
    box(door, y - 0.027, z, b - a, 0.057, 0.032, "c5c3ba")
finish("Steps")

# Brown sectional door and its post box.
slab(3.964, 6.79, 0.019, 2.482, -0.289, 0.071, "392b2c")
for i in range(10):
    slab(3.977, 6.774, 0.063 + i * 0.234, 0.287 + i * 0.234, -0.201, 0.082, "825d56")
    box(5.375, 0.279 + i * 0.234, -0.156, 2.797, 0.016, 0.018, "98817c")
slab(3.975, 6.779, -0.074, 0.095, -0.025, 0.518, "827a6d")
box(3.679, 1.267, 0.132, 0.376, 0.498, 0.262, "383438")
box(3.679, 1.45, 0.266, 0.365, 0.061, 0.041, black)
ring(3.699, 1.264, 0.268, 0.012, silver)
for x in [7.136, left + 0.132]:
    box(x, 0.31, 0.139, 0.225, 0.878, 0.289, "e9e6d9")
    box(x, 0.434, 0.286, 0.123, 0.123, 0.02, "cf9e1d", pi / 4)
    rod((x, 0.137, 0.092), (x, (low if x > 0 else high) - 0.183, 0.092), 0.051, "898980")
    for j in range(4):
        turned(x, 0.903 + j * 1.12, 0.092, [(0, 0.058), (0.067, 0.058)], iron, 10)
finish("Garage")


# A hand-drawn cone of golden fries repeated at three different scales.
def chips(x, y, z, w, h, paint, edge, cone):
    for i in [0, 2, 4, 6, 8, 1, 3, 5, 7]:
        a = (4 - i) * 0.212
        t = (0.52, 0.68, 0.79, 0.69, 0.877, 0.918, 0.791, 0.734, 0.646)[i] * h
        # Stagger the strokes in depth so each fry has a dark edge behind
        # its yellow flat and a narrow, brighter face.
        relief = i * 0.0015 if paint != edge else 0
        for depth, bar, extent, c in [
            (0, 0.137, t + 0.072 * h, edge),
            (0.002, 0.116, t + 0.036 * h, "292624" if paint != edge else edge),
            (0.004, 0.087, t, paint),
            (0.008, 0.019, t * 0.946, "e4b535" if paint != edge else edge),
        ]:
            box(
                x + w * (i - 4) * 0.048 - 0.502 * t * sin(a),
                y + t * 0.473 * cos(a),
                z + depth + relief,
                bar * w,
                extent,
                0.006,
                c,
                a,
            )
    face([(x - w * 0.35, y, z + 0.014), (x + w * 0.37, y, z + 0.014), (x, y - h * 0.427, z + 0.014)], cone)
    face(
        [(x - w * 0.35, y, z + 0.016), (x - w * 0.13, y, z + 0.016), (x, y - h * 0.419, z + 0.016)],
        "dbbc85" if paint != edge else edge,
    )
    stroke(
        [(x - w * 0.351, y, z + 0.017), (x, y - h * 0.427, z + 0.017), (x + w * 0.371, y, z + 0.017)], 0.013 * h, edge
    )


def slanted(word, x, y, z, w, h, c):
    index = len(vertices)
    sign(word, x, y, z, w, h, c)
    for i in range(index, len(vertices)):
        a, b, v = vertices[i]
        vertices[i] = (a + 0.295 * (v - y), b, v)


def script(x, y, z):
    # Draw the linked strokes of Frituur rather than using plain capitals.
    ribbons = [
        [(0, 0.7), (0.075, 0.927), (0.177, 0.987), (0.287, 0.886)],
        [(0.195, 0.981), (0.086, 0.192), (0.032, 0.014), (0, 0.111), (0.019, 0.264), (0.071, 0.336), (0.199, 0.409)],
        [(0.161, 0.052), (0.221, 0.548), (0.204, 0.371), (0.258, 0.537), (0.287, 0.559)],
        [(0.319, 0.529), (0.264, 0.093), (0.31, 0.074), (0.354, 0.218)],
        [(0.417, 0.833), (0.351, 0.159), (0.38, 0.057), (0.445, 0.173)],
        [(0.341, 0.546), (0.466, 0.588)],
        [
            (0.489, 0.548),
            (0.438, 0.139),
            (0.474, 0.042),
            (0.554, 0.403),
            (0.566, 0.561),
            (0.533, 0.143),
            (0.557, 0.051),
            (0.608, 0.16),
        ],
        [
            (0.649, 0.536),
            (0.601, 0.139),
            (0.639, 0.052),
            (0.722, 0.403),
            (0.733, 0.535),
            (0.697, 0.151),
            (0.733, 0.096),
            (0.792, 0.164),
        ],
        [
            (0.785, 0.062),
            (0.865, 0.639),
            (0.818, 0.551),
            (0.823, 0.412),
            (0.913, 0.476),
            (0.881, 0.168),
            (0.973, 0.064),
            (1.982, 0.127),
        ],
    ]
    for line in ribbons:
        pts = [(x + 0.913 * u, y + 0.248 * v, z) for u, v in line]
        stroke(pts, 0.014, white)
        for p, q, _ in pts:
            ring(p, q, z + 0.01, 0.013, white, 8)
    ring(x + 0.295, y + 0.19, z, 0.021, white, 10)


centre = -0.31
box(centre, 3.546, 0.131, 3.128, 0.773, 0.169, white)
slab(-1.861, 1.241, 3.175, 3.911, 0.219, 0.014, ink)
for x in [-1.47, 0.873]:
    box(x, 3.095, 0.116, 0.087, 0.108, 0.142, iron)
    box(x, 3.142, 0.105, 0.139, 0.029, 0.216, silver)
for x, y in [(-1.06, 4.267), (0.893, 3.951)]:
    rod((x, 3.92, 0.166), (x, y, 0.044), 0.009, silver)
box(-0.306, 3.031, 0.076, 0.122, 0.089, 0.129, silver)
box(-0.306, 3.031, 0.144, 0.103, 0.071, 0.016, "dedbcf")
# Small supplier badge simplified to light rules at the upper left.
for i in range(7):
    box(-1.738 + i * 0.051, 3.819, 0.236, 0.038, 0.03 + (i % 2) * 0.018, 0.01, "b9bdbe")
box(-1.58, 3.766, 0.239, 0.39, 0.009, 0.011, "d2d3d4")
chips(-1.146, 3.389, 0.242, 1.154, 0.454, "ffdb39", white, white)
script(-0.651, 3.593, 0.254)
for shift in (-0.009, 0.009):
    slanted("De Nieuw Route", 0.312 + shift, 3.389, 0.247 + shift * 0.2, 1.674, 0.235, white)
finish("Sign")

hanger = -4.432
for x, y, w, h, d, c in [(hanger, 3.69, 0.122, 0.155, 0.557, slate), (hanger, 3.72, 0.238, 0.32, 0.053, silver)]:
    box(x, y, d / 2, w, h, d, c)
# Edge of the deep round projecting sign with a radial seam.
i = len(vertices)
axis = (-1, 1)
for k in range(36):
    a = tau * k / 36
    box(0.482 * cos(a), 0.482 * sin(a), 0, 0.035, 0.086, 0.221, ink, a)
move(i, hanger, 3.723, 0.724, pi * 0.5)
for k in axis:
    i = len(vertices)
    ring(0, 0, 0.101, 0.485, black, 44)
    ring(0, 0, 0.114, 0.445, ink, 44)
    ring(0, 0, 0.119, 0.431, black, 44)
    chips(0, -0.099, 0.123, 0.493, 0.395, "ffce27", "d19334", white)
    for j, ch in enumerate("De Nieuw Route"):
        if ch == " ":
            continue
        a = 1.317 - j * 0.191
        start = len(vertices)
        sign(ch, 0, 0, 0.169, 0.042, 0.058, white)
        for m in range(start, len(vertices)):
            u, v, h = vertices[m]
            vertices[m] = (u * cos(a) - (h + 0.369) * sin(a), v, u * sin(a) + (h + 0.369) * cos(a))
    box(0, -0.446, 0.129, 0.534, 0.104, 0.041, white)
    sign("FRITUUR", 0, -0.445, 0.154, 0.446, 0.062, black)
    move(i, hanger, 3.723, 0.724, k * pi * 0.5)
finish("Blade")

# The door and right half of each window carry small dark decals.
for x, y in [(door, 1.669), (-1.523, 1.926), (1.918, 1.921)]:
    z = -0.063
    box(x, y + 0.246, z, 0.456, 0.086, 0.009, slate)
    sign("FRITUUR", x, y + 0.245, z + 0.012, 0.407, 0.055, "d8dfdf")
    chips(x, y - 0.016, z + 0.014, 0.298, 0.186, ink, ink, slate)
    slanted("De Nieuw Route", x, y - 0.163, z + 0.035, 0.507, 0.064, ink)
finish("Print")
# A shallow room glimpsed above the frosted band. Furniture and small
# wall notices are interpretations, not a reconstruction of a menu.
slab(-5.537, 3.557, 0.278, 3.146, -2.852, 0.123, "604e40")
for x in [-5.515, 3.514]:
    box(x, 1.689, -1.43, 0.12, 3.013, 2.77, "9c8060")
box(-0.94, 3.087, -1.623, 9.192, 0.076, 2.653, "766455")
for x in [-3.784, -0.258, 1.973]:
    box(x, 2.238, -2.744, 1.143, 0.778, 0.078, black)
    for i in range(6):
        box(x - 0.071, 2.469 - i * 0.099, -2.7, 0.825, 0.021, 0.017, "ccac88")
        box(x + 0.463, 2.469 - i * 0.099, -2.7, 0.094, 0.021, 0.017, "e8b86c")
for x in [-1.733, 1.529]:
    turned(x, 2.651, -1.937, [(0, 0.146), (0.064, 0.149), (0.209, 0.047), (0.382, 0.009)], iron)
    turned(x, 2.623, -1.937, [(0, 0.082), (0.037, 0.135)], "ffde91")
finish("Room")

# Number 118 and the faded utility labels by the side of the road.
box(door - 0.838, 1.652, 0.038, 0.165, 0.099, 0.063, "d59350")
sign("118", door - 0.838, 1.652, 0.079, 0.114, 0.059, iron)
x = 7.529
box(x, 4.078, 1.845, 0.244, 8.264, 0.216, "86847e")
box(x, 1.112, 1.845, 0.268, 2.348, 0.247, "494b49")
# The FRITUUR lettering runs down the traffic-facing corner.
for j, ch in enumerate("FRITUUR"):
    sign(ch, x, 1.371 - j * 0.155, 1.976, 0.085, 0.118, "dfdccc")
box(x, 1.811, 1.977, 0.178, 0.128, 0.021, "85565a")
for h in [2.364, 5.55, 7.276, 7.93]:
    box(x, h, 1.852, 0.272, 0.059, 0.255, iron)
for y, h in [(6.169, 7.207), (5.878, 6.977)]:
    stroke(
        [
            (x, h, 1.833),
            (3.145, y - 0.241, 0.966),
            (-0.132, y, 0.105),
            (-5.54, y - 0.306, 0.144),
            (-9.24, y - 0.371, 0.126),
        ],
        0.011,
        black,
    )
finish("Pole")

slab(end, 12.888, -0.266, 0.918, -0.117, 0.344, "a6917a")
slab(end, 12.911, 0.899, 0.964, -0.115, 0.38, "b5a28a")
for i in range(7):
    for j in range(34):
        box(
            end + 0.089 + j * 0.162,
            0.109 + i * 0.116,
            0.063,
            0.151,
            0.105,
            0.022,
            rng.choice(["a3987a", "b0a38b", "a4967e", "96866d"]),
        )
finish("Garden")
slab(end + 0.221, 12.822, 0.69, 1.445, -0.903, 1.258, "53732c")
for j in range(26):
    x = 7.927 + j * 0.178
    h = 1.169 + 1.489 * sin(pi * j / 25) + rng.uniform(-0.135, 0.418)
    z = rng.uniform(-1.81, -1.242)
    stroke([(x, 0.933, z), (x + 0.078, h + 0.381, z + 0.045)], 0.048, "655646")
    for k in range(5):
        a = tau * k / 5 + j * 3.09
        oval(
            x + 0.387 * sin(a),
            h + rng.uniform(-0.418, 0.52),
            z + 0.41 * cos(a),
            rng.uniform(0.289, 0.672),
            rng.uniform(0.359, 0.892),
            rng.uniform(0.273, 0.53),
            rng.choice(["4d6029", "546633", "536327", "526437", "486033"]),
            7,
        )
finish("Privet")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/NieuwRoute.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
