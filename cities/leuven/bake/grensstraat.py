"""Grensstraat 14 and 16, Kessel-Lo.

blender -b --factory-startup --python cities/leuven/bake/grensstraat.py

x runs south along the wall from the old pin, y up, z to the street.
"""

import sys
from itertools import pairwise
from math import atan2, ceil, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(286)
white = "f9f8ef"
shell = "e6e5df"
soffit = "ebe8d9"
sash = "d8dfe0"
ink = "2d3034"
charcoal = "36373b"
coal = "272833"
steel = "69696d"
zinc = "92999b"
slate = "636567"
lead = "4f5056"
brown = "6d5445"
oak = "463734"
tile = "4b4c52"
gravel = "76716b"

join, left, right = -3.72, -11.41, 3.73
brick = "a96954"
trim = "aeaeba"
dark = "191d23"
glass = "536775"
shadow = "303942"
garage = -1.569


def finish(name):
    save("Grensstraat_" + name)


def face(points, c):
    add(points, [tuple(range(len(points)))], c)


def slab(a, b, lo, hi, d, t, c):
    box((a + b) * 0.5, (lo + hi) * 0.5, d, b - a, hi - lo, t, c)


def poly(points, r, c, n=8):
    for a, b in pairwise(points):
        rod(a, b, r, c, n)


def level(x, d):
    # Bilinear interpolation of terrain samples in millimetres.
    a, b = min(19.999, max(0, (x + 20) / 2)), min(11.999, max(0, (d + 16) / 2))
    u, v = int(a), int(b)

    def row(j):
        return levels[j][u] * (1 - a + u) + levels[j][u + 1] * (a - u)

    return (row(v) * (1 - b + v) + row(v + 1) * (b - v)) * 0.001


# fmt: off
levels = (
    (190, 284, 377, 471, 529, 547, 565, 583, 600, 618, 636, 654, 672, 690, 708, 800, 825, 929, 1033, 1137, 1241),
    (119, 212, 306, 399, 434, 452, 469, 487, 505, 523, 541, 559, 577, 595, 613, 653, 748, 852, 956, 1060, 1164),
    (47, 141, 234, 321, 339, 356, 374, 392, 410, 428, 446, 464, 482, 515, 550, 598, 671, 775, 879, 983, 1087),
    (-24, 69, 163, 225, 243, 261, 279, 297, 315, 333, 351, 383, 417, 452, 486, 543, 605, 698, 802, 906, 1010),
    (-96, -2, 91, 130, 148, 166, 184, 202, 220, 250, 285, 319, 354, 389, 427, 489, 550, 620, 725, 829, 933),
    (-167, -74, 17, 35, 53, 71, 89, 118, 152, 187, 221, 256, 291, 325, 372, 434, 495, 557, 647, 752, 856),
    (-227, -145, -78, -60, -42, -15, 20, 54, 89, 124, 158, 193, 227, 262, 317, 379, 440, 502, 570, 674, 779),
    (-267, -217, -173, -147, -113, -78, -43, -9, 26, 60, 95, 130, 164, 201, 262, 324, 386, 447, 509, 597, 701),
    (-307, -283, -245, -210, -176, -141, -107, -72, -38, -3, 32, 66, 101, 146, 208, 269, 331, 392, 454, 520, 624),
    (-380, -359, -308, -274, -239, -205, -170, -135, -101, -66, -32, 3, 38, 91, 153, 214, 276, 338, 399, 461, 547),
    (-470, -434, -378, -337, -302, -268, -233, -199, -164, -130, -95, -60, -25, 36, 98, 159, 221, 283, 344, 406, 470),
    (-559, -508, -452, -400, -366, -331, -297, -262, -227, -193, -158, -124, -80, -19, 43, 105, 166, 228, 289, 351, 413),
    (-639, -583, -527, -471, -429, -394, -360, -325, -291, -256, -221, -187, -135, -73, -12, 50, 111, 173, 235, 296, 358),
)
# fmt: on


def paving(x0, x1, d0, d1, c, h=0.026, slope=0):
    n, m = ceil((x1 - x0) / 1.452), ceil((d1 - d0) / 1.361)
    for i in range(n):
        for j in range(m):
            points = []
            for a, b in [(0, 0), (0, 1), (1, 1), (1, 0)]:
                x = x0 + (x1 - x0) * (i + a) / n
                d = d0 + (d1 - d0) * (j + b) / m + slope * x
                points.append((x, level(x, d) + h, d))
            add(points, [(0, 1, 2), (2, 3, 0)], c)


# Cut the white masonry around the ground-floor ribbon window
# and three shallow segmental heads above it.
wide = (-0.167, 5.861, 1.272, 3.117)
upper = [(-1.616, 1.45, 4.76, 6.109), (0.818, 0.471, 4.766, 6.029), (1.639, 0.477, 4.766, 6.029)]
peak = -0.45
ridge = 10.347
shoulder = -2.693
front = [(join, 6.473), (shoulder, 6.473), (peak, ridge), (right, 4.62)]


def panels(a, b, base, hi, openings, c):
    for x, w, lo, top in openings:
        l = x - w * 0.5
        slab(a, l, base, hi, -0.137, 0.274, c)
        a = l + w
        slab(l, a, base, lo, -0.136, 0.273, c)
        slab(l, a, top, hi, -0.136, 0.273, c)
    slab(a, b, base, hi, -0.137, 0.274, c)


panels(join, right, 0.65, 4.623, [wide], shell)
panels(join, 2.369, 4.621, 6.344, upper, shell)
slab(join, shoulder, 6.344, 6.472, -0.14, 0.28, shell)
face([(shoulder, 6.344, 0), (2.369, 6.344, 0), (peak, ridge, 0), (shoulder, 6.473, 0)], shell)
face([(2.369, 4.621, 0), (right, 4.621, 0), (2.369, 6.478, 0)], shell)
slab(join, right, -0.771, 4.647, -11.82, 0.297, shell)
box(join + 0.126, 2.836, -5.982, 0.252, 7.303, 11.948, shell)
box(right - 0.159, 2.611, -5.978, 0.318, 4.024, 11.937, shell)
# Front and rear roof end walls of the cross gable.
cross = [(0, 4.62), (-2.328, 4.62), (-6.629, 9.816), (-11.98, 4.62)]
for d1, h1, d2, h2 in [(-2.328, 4.62, -6.629, 9.816), (-6.629, 9.816, -11.98, 4.62)]:
    face([(right, 4.617, d1), (right, 4.617, d2), (right, (max(h1, h2)), d2 if h2 > h1 else d1)], shell)
face([(join, 6.45, -11.953), (peak, ridge, -11.953), (right, 4.608, -11.953), (join, 4.609, -11.953)], shell)
finish("Lime")

# The neighbour shares the downpipe. Its lower hipped roof has red
# pantiles and a short canopy over a white entrance on the right.
pair = [(-9.244, 2.784, 3.541, 4.942), (-5.472, 1.613, 3.541, 4.942)]
panels(left, join, 2.928, 5.595, pair, brick)
panels(left, join, -0.807, 2.928, [(-9.179, 2.773, 0.523, 2.083), (-5.161, 1.115, -0.194, 2.083)], brick)
slab(left, join, -0.85, 5.593, -15.273, 0.281, brick)
for u in (left + 0.127, join - 0.127):
    box(u, 2.398, -7.698, 0.254, 6.376, 15.322, brick)
finish("Brick")


# Flashings and courses following the two intersecting ridges.
def roofline(edge):
    for (x, y), (u, v) in pairwise(edge):
        a = hypot(u - x, v - y)
        roll = atan2(v - y, u - x)
        for h, z, c in [(0.22, -0.01, steel), (0.171, 0.128, "a9a9a9"), (0.032, 0.221, "d2d3d4")]:
            box((x + u) / 2, (y + v) / 2, z, a + 0.109, h, 0.207, c, roll)


roofline(front)
j = len(vertices)
roofline([(-d, h) for d, h in cross])
move(j, right, 0, 0, pi / 2)
for u, d, h in [(join + 0.012, 0.108, 6.511), (right - 0.073, 0.089, 4.729), (left + 0.086, 0.083, 5.618)]:
    rod((u, -0.218, d), (u, h, d), 0.056, ink, 10)
    for y in (0.478, 2.536, 4.478):
        rod((u, y, d), (u, y + 0.055, d), 0.066, lead)
for x in [join, right]:
    rod((x, 4.636 if x == right else 6.471, 0.227), (x, 4.636 if x == right else 6.471, -11.874), 0.082, zinc)
box(3.538, 1.698, 0.021, 0.181, 0.113, 0.034, white)
sign("14", 3.538, 1.698, 0.042, 0.113, 0.099, ink)
# White fascia wraps around the red hip of 16.
for y, d, h, c in [(5.536, 0.124, 0.213, soffit), (5.642, 0.154, 0.042, white)]:
    box(-7.594, y, d, 7.823, h, 0.132, c)
    box(left - d * 0.56, y, -7.649, 0.107, h, 15.662, c)
rod((left - 0.032, 5.448, 0.142), (join + 0.006, 5.448, 0.142), 0.027, zinc)
finish("Gable")


# The two creases run diagonally towards the main ridge. Triangulate
# only along those creases so no roof plane passes through the side light.
def roof(a, b, z1, z2, c):
    (x, y), (u, v) = a, b
    face([(x, y, z1), (u, v, z1), (u, v, z2), (x, y, z2)], c)


for a, b in pairwise(front[:3]):
    roof(a, b, 0.231, -12.063, tile)
a = (peak, ridge)
b = (right + 0.092, 4.62)
roof(a, b, 0.214, -2.328, tile)
ta = (peak, ridge, -2.328)
tb = (peak, ridge, -12.063)
ra = (right + 0.092, 4.62, -2.328)
rb = (right + 0.092, 4.62, -12.063)
r = (right + 0.147, 9.816, -6.629)
mid = (peak + 0.396, 9.816, -6.629)
for p in [[ta, ra, mid], [tb, ta, mid], [rb, tb, mid], [ra, mid, r], [mid, rb, r]]:
    face(p, tile)
for u, v in [(ra, mid), (rb, mid), (r, mid), (ta, tb), ((peak, ridge, 0.16), ta)]:
    rod(u, v, 0.072, slate)
for j in range(24):
    t = j / 24
    u = peak + (right + 0.092 - peak) * t
    y = ridge + (4.62 - ridge) * t
    rod((u, y, 0.226), (u, y, -2.326), 0.023, lead, 6)
for c, h, d in [(steel, 0.204, -1.367), (dark, 0.16, -1.355)]:
    u = 3.039
    box(u, 5.812, d, 0.835, 0.082, h * 3.69, c, -0.923)
turned(3.097, 5.738, -1.738, [(0, 0.089), (0.534, 0.088), (0.55, 0.114), (0.616, 0.114)], charcoal, 9)
a, b, c, d = (
    (left - 0.081, 5.65, 0.201),
    (join + 0.05, 5.65, 0.201),
    (join + 0.05, 5.65, -15.557),
    (left - 0.081, 5.65, -15.557),
)
f, g = (left + 3.625, 8.981, -5.648), (left + 3.625, 8.981, -10.511)
for p in [[a, b, f], [a, f, g, d], [f, b, c, g], [g, c, d]]:
    face(p, "8d5140")
for p, q in [(a, f), (b, f), (c, g), (d, g), (f, g)]:
    rod(p, q, 0.089, "99604f")
finish("Tile")


def sash_window(x, w, lo, hi, n, colour=sash, arch=False):
    a = x - w / 2
    box(x, (hi + lo) / 2, -0.164, w, hi - lo, 0.077, charcoal)
    for i in range(n):
        xx = a + w * (i + 0.5) / n
        box(xx, (hi + lo) / 2, -0.126, w / n - 0.051, hi - lo - 0.056, 0.05, colour)
        box(xx, (hi + lo) / 2, -0.097, w / n - 0.119, hi - lo - 0.148, 0.03, "94a2b3" if i % 2 else "76828d")
        box(xx, lo + 0.111, -0.073, w / n - 0.131, 0.043, 0.012, "b9bdbe")
    for sign_x in (-1, 1):
        box(x + sign_x * (w / 2 - 0.022), (lo + hi) / 2, -0.092, 0.058, hi - lo, 0.054, colour)
    box(x, lo - 0.037, 0.003, w + 0.111, 0.072, 0.296, trim)
    if arch:
        for i in range(17):
            t = (i - 8) / 8
            y = hi - 0.015 + 0.086 * (1 - t * t)
            box(x + t * w * 0.471, y, 0.014, w * 0.066, 0.097, 0.083, soffit, -t * 0.198)
        box(x, hi - 0.071, -0.065, w, 0.092, 0.066, zinc)


for q in upper:
    sash_window(*q, 2 if q == upper[0] else 1, arch=True)
for q in pair:
    sash_window(*q, 3 if q == pair[0] else 2)
sash_window(-9.179, 2.773, 0.523, 2.083, 3)
for j in range(11):
    box(-9.179, 2.048 - j * 0.066, 0.014, 2.759, 0.061, 0.053, "e6e2d9")
# The side windows are set into the flank beyond the drainpipe.
start = len(vertices)
for u, w, y, h in [
    (4.804, 1.26, 4.644, 5.833),
    (6.341, 0.372, 5.157, 5.681),
    (7.463, 0.302, 5.018, 5.736),
    (6.522, 0.476, 7.01, 8.27),
]:
    sash_window(u, w, y, h, 2 if w > 1 else 1, arch=w > 1)
move(start, right + 0.157, 0, 0, pi / 2)
finish("Frames")

# The lower glazing has a deep black lining, broad Venetian blind,
# and reflected silhouettes of the low brick row across Grensstraat.
x, w, lo, hi = wide
box(x, (lo + hi) * 0.5, -0.177, w, hi - lo, 0.047, "354b58")
for a, b in [(-3.089, 0.099), (1.467, 2.739)]:
    slab(a, b, 2.454, 3.039, -0.139, 0.021, "899eb9")
    slab(a, b, 1.537, 2.544, -0.13, 0.026, "947a6b")
    for p in (a + 0.33, a + 0.732, b - 0.446):
        box(p, 2.133, -0.106, 0.201, 0.481, 0.021, "574f51")
    for j in range(25):
        box((a + b) * 0.5, lo + 0.08 + j * 0.069, -0.064, b - a, 0.008, 0.017, shadow)
# Mute reflections of the trees on the other side of the road.
for u, h, radius in [(-0.334, 2.733, 0.358), (-1.161, 1.739, 0.252), (-2.831, 2.551, 0.174), (2.527, 2.009, 0.143)]:
    box(u, (1.338 + h) * 0.5, -0.091, 0.045, h - 1.338, 0.009, "4b4d46")
    for j in range(23):
        a = u + cos(2.396 * j) * rng.uniform(0.016, radius * 0.89)
        b = h + sin(2.396 * j) * rng.uniform(0.018, 0.213)
        face(
            [
                (a - 0.068, b, -0.083),
                (a, b + 0.081, -0.083),
                (a + 0.072, b + 0.033, -0.083),
                (a + 0.02, b - 0.105, -0.083),
            ],
            rng.choice(["485f56", "596550", "637566", "54604f"]),
        )
for u in (-3.051, 0.105, 1.468, 2.718):
    box(u, 2.189, -0.038, 0.079, 1.828, 0.16, ink)
for y in (lo + 0.041, hi - 0.041):
    box(x, y, -0.041, w, 0.085, 0.169, ink)
for j in range(32):
    box(0.788, lo + 0.103 + 0.053 * j, -0.015, 1.299, 0.047, 0.046, "6e7885")
box(x, lo - 0.041, 0.049, w + 0.014, 0.049, 0.186, ink)
finish("Blinds")
for a, b in [(-3.002, 0.066), (1.508, 2.675)]:
    face([(a, 1.36, -0.033), (b, 1.36, -0.033), (b, 3.015, -0.033), (a, 3.015, -0.033)], "69777d")
finish("Screen")

# Door and open scrolls on the adjoining entrance hood.
box(-5.161, 1, -0.116, 1.088, 2.245, 0.074, white)
box(-5.182, 1.411, -0.067, 0.803, 1.022, 0.03, glass)
box(-4.814, 0.807, -0.023, 0.048, 0.224, 0.029, steel)
box(-4.731, 2.191, -0.025, 2.082, 0.141, 0.750, shell)
box(-4.731, 2.257, 0.358, 2.086, 0.072, 0.071, lead)
for j in range(13):
    p = -5.66 + 0.153 * j
    poly([(p + 0.067 * cos(t * 0.314), 2.376 + 0.071 * sin(t * 0.314), 0.358) for t in range(21)], 0.009, ink, 5)
box(-4.731, 2.471, 0.361, 2.086, 0.023, 0.023, ink)
finish("Porch")

# Rough blue-black plinth and the arched basement door. The opaque
# centre light carries a pale insert with no legible trading name.
slab(join, garage - 1.567, -1.983, 0.656, -0.118, 0.286, coal)
slab(garage + 1.567, right, -1.983, 0.656, -0.118, 0.286, coal)
box(right - 0.152, 0.086, -5.988, 0.345, 1.141, 11.971, coal)
box(garage, -0.638, -0.221, 3.126, 2.117, 0.067, "1e1920")
for j in range(41):
    t = (j - 20) / 20
    h = 0.425 - 0.221 * t * t
    slab(garage + (t - 0.026) * 1.534, garage + (t + 0.026) * 1.534, h, 0.656, -0.105, 0.253, coal)
    box(garage + 1.529 * t, h + 0.039, 0.021, 0.074, 0.173, 0.077, rng.choice([ink, "39393e", "38383f"]), -0.29 * t)
for i in (-1, 0, 1):
    u = garage + 0.978 * i
    box(u, -0.681, -0.154, 0.941, 1.968, 0.068, "312428")
    for y, h in ((-0.056, 0.572), (-0.705, 0.476), (-1.207, 0.413)):
        box(u, y, -0.101, 0.817, h, 0.067, "1d1b20")
        box(u, y, -0.072, 0.766, h - 0.077, 0.038, "615864" if y > -0.228 else "38292a")
    if i:
        for j in range(-1, 2):
            box(u + j * 0.184, -0.055, -0.046, 0.028, 0.532, 0.015, ink, 0.417 * j)
    else:
        box(u, -0.044, -0.048, 0.689, 0.537, 0.012, "d8d9dc")
    box(u, -0.371, -0.04, 0.179, 0.037, 0.036, zinc)
    box(u, -0.982, -0.058, 0.214, 0.026, 0.072, lead)
box(garage + 0.438, -0.468, -0.042, 0.059, 0.244, 0.056, zinc)
finish("Garage")


# The 4.68 m drive undercuts the ground. All three seams terminate
# behind the retaining walls or below the sill instead of on the kerb.
def side_x(u, d):
    return u - 0.059 * d


def slope(u, d):
    return -1.527 + (level(u, 4.68) + 1.566) * max(0, d) / 4.68


for u in (join + 0.033, 0.564):
    for j in range(2):
        a, b = [-0.256, 0.018, 4.682][j : j + 2]
        p, q = side_x(u, a), side_x(u, b)
        h, k = 0.637 - 0.085 * a, 0.637 - 0.085 * b
        for sign_u in (-1, 1):
            t = 0.111 * sign_u
            face([(p + t, -1.714, a), (q + t, -1.714, b), (q + t, k, b), (p + t, h, a)], shell)
        face([(p - 0.111, h, a), (p + 0.111, h, a), (q + 0.111, k, b), (q - 0.111, k, b)], white)
        if b > 4:
            box(q, k * 0.5 - 0.238, b, 0.222, k + 0.476, 0.016, soffit)
            for i in range(26):
                y = 0.535 - i * 0.078
                for sign_u in (-1, 1):
                    t = 0.113 * sign_u
                    end = min(4.648, (0.632 - y) / 0.085)
                    u2 = side_x(u, end)
                    face([(p + t, y, a), (p + t, y + 0.008, a), (u2 + t, y + 0.008, end), (u2 + t, y, end)], "a4a39d")
for j in range(-2, 25):
    a = j * 0.188
    b = (j + 1) * 0.188
    for i in range(7):
        x = join + 0.636 * i
        points = []
        for u, d in [(x, a), (x, b), (x + 0.636, b), (x + 0.636, a)]:
            p = side_x(u, d)
            points.append((p, slope(p, d), d))
        face(points, rng.choice(["7c7977", "777776", "7e7c7a", "81807e"]))
        face(
            [(x, y + 0.006, z) for x, y, z in (points[0], points[3])]
            + [(x, y + 0.012, z + 0.009) for x, y, z in (points[3], points[0])],
            "585658",
        )
for j in range(82):
    x = -3.738 + j * 0.046
    box(x, slope(x, 4.554) + 0.011, 4.554, 0.027, 0.02, 0.111, charcoal)
finish("Ramp")

# Short piers in line with the public sidewalk. One carries the
# letterbox. The path between them climbs alongside number 14.
for x in (3.415, 6.114):
    y = level(x, 4.352)
    box(x, y + 0.153, 4.36, 0.588, 0.394, 0.57, coal)
    for i in range(10):
        box(x, y + 0.39 + 0.068 * i, 4.36, 0.561, 0.064, 0.552, shell)
    box(x, y + 1.067, 4.36, 0.684, 0.091, 0.664, white)
box(6.114, 0.621, 4.715, 0.364, 0.417, 0.173, lead)
box(6.114, 0.734, 4.806, 0.321, 0.042, 0.022, dark)
box(6.114, 0.611, 4.819, 0.04, 0.031, 0.023, steel)
for i in range(7):
    box(1.745, -0.193 + i * 0.063, 4.497, 2.851, 0.058, 0.202, shell)
box(1.774, 0.227, 4.497, 2.835, 0.061, 0.219, white)
box(3.681, 0.013, 2.07, 0.103, 0.38, 4.085, oak)
box(6.052, 0.133, 1.701, 0.063, 0.436, 4.785, oak)
# The planted strip between the side window and path.
for x, d, h, r in [(2.343, 1.775, 1.663, 0.083), (3.957, -1.854, 1.735, 0.056)]:
    turned(x, 0.125, d, [(0, r * 1.17), (0.37, r), (h, r * 0.723)], brown, 9)
    for i in range(13):
        t = i * 2.391
        rod((x, h - 0.273, d), (x + 0.488 * cos(t), h + 0.341 + 0.108 * sin(t), d + 0.523 * sin(t)), 0.023, oak, 6)
finish("Trees")

# Discreet stone path below the upper side window. It continues out
# of view along the hedge. Neither garage nor house is accessible.
paving(3.622, 6.251, -6.011, 4.716, "696969")
for j in range(38):
    a = 4.68 - j * 0.271
    for i in range(8):
        x = 3.786 + i * 0.286
        paving(x, x + 0.269, a - 0.259, a, rng.choice(["908e83", "868478", "978d82", "9c9587", "978e80"]), 0.037)
paving(left, -3.708, 4.68, 6.522, "7a7874")
paving(-3.708, 7.785, 4.68, 6.522, "7a7874")
for i in range(74):
    u = left + 0.258 * i
    for j in range(7):
        d = 4.68 + 0.262 * j
        paving(u, u + 0.251, d, d + 0.253, rng.choice(["a29c96", "a39f9b", "9c9792", "a49f98"]), 0.038)
paving(left, 7.755, 6.522, 6.657, "aba699", 0.048)
for x in (-7.916, 3.794):
    paving(x - 0.24, x + 0.24, 6.617, 6.84, lead, 0.019)
    for i in range(12):
        t = x - 0.213 + 0.037 * i
        paving(t, t + 0.021, 6.629, 6.828, dark, 0.028)
paving(-11.432, -10.07, 0, 4.68, gravel, 0.033)
paving(-16.039, -11.432, -8.982, 4.614, "999794", 0.03)
finish("Forecourt")

face([(0.48, 0.202, 4.431), (3.68, 0.176, 4.431), (3.68, 0.211, 0), (0.48, 0.422, 0)], "605344")
paving(-9.985, -3.913, -0.037, 4.669, "647039", 0.041)
paving(6.063, 7.356, -11.691, 4.521, "71684d", 0.042)
paving(7.356, 9.593, -11.691, 4.625, "988c80", 0.039)
paving(3.783, 6.145, -11.671, -5.474, "5a5646", 0.045)
box(-7.121, -0.114, 4.432, 5.914, 0.492, 0.133, "c4c0af")
box(-7.121, 0.141, 4.432, 5.914, 0.047, 0.168, shell)
finish("Beds")
foliage = ["506334", "56713e", "435a39", "6a7942", "617138", "476341"]


def tuft(x, y, z, r, h, n):
    for j in range(n):
        t = j * 2.39
        p = x + r * cos(t)
        q = z + r * sin(t)
        face(
            [
                (x, y, z),
                (p - 0.037, y + h * 0.718, q + 0.03),
                (p, y + h * rng.uniform(0.804, 1.16), q),
                (p + 0.035, y + h * 0.65, q - 0.024),
            ],
            rng.choice(foliage),
        )


for i in range(93):
    x = rng.uniform(0.861, 3.486)
    d = rng.uniform(0.377, 3.992)
    h = 0.155 + 0.184 * (3.68 - x) / 3.2 * (1 - d / 4.44)
    tuft(x, h, d, 0.169, rng.uniform(0.134, 0.253), 8)
for side in (-1, 1):
    for j in range(16):
        d = 3.861 - j * 0.347
        x = 4.838 + side * 1.054
        tuft(x, level(x, d), d, 0.137, 0.196, 9)
# Alternating heads and pointed leaves along the garden edge.
for i in range(35):
    x = rng.uniform(6.095, 6.322)
    d = 3.654 - i * 0.173
    y = level(x, d)
    h = rng.uniform(0.407, 0.768)
    rod((x, y, d), (x, y + h, d), 0.013, "5a783e", 5)
    tuft(x, y, d, 0.211, h * 0.722, 10)
    tuft(x, y + h * 0.347, d, 0.216, h * 0.542, 9)
    for t in (0, 2.14, 4.28):
        oval(
            x + 0.047 * cos(t),
            y + h + rng.uniform(-0.031, 0.03),
            d + 0.051 * sin(t),
            0.073,
            0.078,
            0.084,
            rng.choice(["e3c9c1", "d1b2b9", "cfb4bc", "dfcfbf"]),
            5,
        )


def shrub(x, y, d, w, h, b, count):
    oval(x, y, d, w, h, b, rng.choice(foliage), 9)
    for j in range(count):
        v = rng.uniform(-0.847, 0.982)
        r = (1 - v * v) ** 0.5 * 0.972
        a = x + cos(2.389 * j) * w * r
        z = d + sin(2.389 * j) * b * r
        p = y + v * h
        t = rng.uniform(-pi, pi)
        dx, dz = 0.132 * cos(t), 0.133 * sin(t)
        c = rng.choice(foliage)
        face([(a - dx, p, z - dz), (a, p + 0.101, z), (a + dx, p - 0.033, z + dz), (a, p - 0.081, z)], c)
        face([(a - dz, p, z + dx), (a, p + 0.149, z), (a + dz, p - 0.064, z - dx), (a, p - 0.073, z)], c)


# The thin side hedge runs back towards trees screening the private door.
for i in range(16):
    d = 3.393 - i * 0.949
    y = level(6.712, d)
    shrub(6.722, y + 0.922, d, 0.484, 1.231, 0.852, 118)
for x, y, d, w, h, b in [
    (4.791, 1.656, -6.589, 1.319, 1.54, 1.014),
    (5.654, 2.318, -8.712, 1.773, 2.616, 1.86),
    (4.849, 2.039, -9.659, 1.526, 1.933, 1.823),
    (-8.904, 0.512, 1.948, 1.213, 0.998, 1.276),
    (-6.752, 0.501, 2.524, 1.712, 1.113, 1.826),
    (-5.553, 0.718, 2.214, 1.079, 1.348, 1.242),
    (2.343, 2.086, 1.775, 0.791, 0.618, 0.769),
    (3.957, 2.094, -1.854, 0.517, 0.534, 0.517),
]:
    shrub(x, y, d, w, h, b, 232)
for i in range(6):
    shrub(-9.502 + i * 0.961, 0.524, 3.719, 0.682, rng.uniform(0.602, 0.815), 0.681, 146)
finish("Privet")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Grensstraat.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
