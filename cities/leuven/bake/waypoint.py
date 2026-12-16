"""Waypoint, Herestraat 1.

blender -b --factory-startup --python cities/leuven/bake/waypoint.py
"""

import sys
from contextlib import contextmanager
from itertools import pairwise
from math import atan2, cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(291)
pearl, alabaster, chalk = "d1cec6", "e6e5e0", "fafaf9"
joints, soffit, metal, sill = "989c9e", "c6c6bf", "909da2", "6e777c"
iron, black, smoke, sky = "28313a", "171a21", "475360", "486379"
blue, royal, navy, brass = "224586", "285b9f", "152745", "efc583"
shades = ["d4d1cb", "d3d1ca", "d8d5cf", "d1d1cb", "d9d7d1", "d4d4d1"]
left, right, hall = -3.662, 3.705, 5.993
corner, blade = -4.969, 1.237
storey = [0.063, 3.684, 6.563, 9.444, 12.322, 15.202, 18.112]
west = -pi / 2
turn = (-3.662, 0.007, west + 0.01588)
side = (-4.428, 0, west + 0.02089)
# Each storey has cut-outs for the window reveals. Glass and stone are
# saved separately so the engine can reflect the sky in the upper panes.
glass, rails = [], []


def finish(kind):
    save("Waypoint_" + kind)


@contextmanager
def facing(x, z, angle):
    start = len(vertices)
    yield
    move(start, x, 0, z, angle)


def quad(pts, col):
    add(pts, [list(range(len(pts)))], col)


def panel(a, b, y, h, z, col):
    if b > a and h > y:
        quad([(a, y, z), (b, y, z), (b, h, z), (a, h, z)], col)


def wall(a, b, y, h, z, col, t=0.16):
    box((a + b) / 2, (y + h) / 2, z - t / 2, b - a, h - y, t, col)


def frame(a, b, y, h, z, col=iron, w=0.043, depth=0.074):
    for x in [a + w / 2, b - w / 2]:
        box(x, (y + h) / 2, z, w, h - y, depth, col)
    for v in [y + w / 2, h - w / 2]:
        box((a + b) / 2, v, z, b - a - 2 * w, w, depth, col)


def panels(a, b, y, h, z):
    # Stagger the half-height limestone blocks round the corner.
    panel(a, b, y, h, z - 0.009, joints)
    row = -1
    while (lo := 0.043 + row * 0.576) < h:
        x = a - 0.543 * (row % 2)
        while x < b:
            panel(max(a, x + 0.005), min(b, x + 1.081), max(y, lo + 0.005),
                  min(h, lo + 0.571), z, rng.choice(shades))
            x += 1.086
        row += 1


def cladding(a, b, bottom, top, z, openings=()):
    # Cut the physical reveals out of the coursing. Multiple rows of
    # windows can start at different sills within the same stone wall.
    cuts = sorted({bottom, top, *(k for _, _, y, h in openings for k in (y, h))})
    for lo, hi in pairwise(cuts):
        start = a
        for x, end, y, h in sorted(openings):
            if y >= hi or h <= lo:
                continue
            if x > start:
                panels(start, x, lo, hi, z)
            start = end
        if start < b:
            panels(start, b, lo, hi, z)


def reveal(a, b, y, h, z, d, trim=pearl):
    for u in (a, b):
        quad([(u, y, z), (u, y, z - d), (u, h, z - d), (u, h, z)], trim)
    for v, col in [(y, sill), (h, soffit)]:
        quad([(a, v, z), (b, v, z), (b, v, z - d), (a, v, z - d)], col)


def glazing(a, b, y, h, z, count, colour=smoke):
    frame(a, b, y, h, z)
    panel(a, b, y, h, z - 0.039, colour)
    for col in range(1, count):
        x = a + (b - a) * col / count
        box(x, (y + h) / 2, z + 0.004, 0.042, h - y, 0.087, iron)


def balustrade(start, end, floor, z, thick=False):
    rail = floor + 1.096
    box((start + end) / 2, rail, z, end - start, 0.026, 0.026, metal)
    box((start + end) / 2, floor, z, end - start, 0.05, 0.056, sill)
    if thick:
        wall(start, end, floor - 0.149, floor + 0.133, z, "9aaeb0", 0.013)
    n = round((end - start) / 1.252)
    for i in range(n + 1):
        x = start + (end - start) * i / n
        box(x, floor + 0.551, z, 0.011, 1.102, 0.013, metal)
        if thick:
            for v in (-0.07, 0.064):
                for dx in (-0.086, 0.086):
                    if start < x + dx < end:
                        box(x + dx, floor + v, z + 0.018, 0.035, 0.04, 0.016, iron)


def apartments(axis, a, b, bottom, top, z, panes, decks=()):
    lights = [(x - 0.455, x + 0.455, storey[n] + 0.172,
               storey[n + 1] - 0.541) for x, n in panes]
    voids = [(u, v, storey[i], storey[j] - 0.422) for u, v, i, j, *_ in decks]
    with facing(*axis):
        cladding(a, b, bottom, top, z, lights + voids)
        for u, v, y, h in lights:
            reveal(u, v, y, h, z, 0.215)
            box((u + v) / 2, y + 0.012, z - 0.087, v - u, 0.024, 0.255, metal)
            glass.append((axis, u, v, y + 0.026, h, z - 0.183, 1, rng.choice([sky, smoke, "526272"])))
        for u, v, i, j, n, deep in decks:
            reveal(u, v, storey[i], storey[j] - 0.422, z, deep)
            for k in range(i, j):
                y = storey[k]
                h = storey[k + 1] - (0.422 if k == j - 1 else 0.239)
                if k > i:
                    wall(u, v, y - 0.239, y, z - 0.096, soffit, deep - 0.08)
                glass.append((axis, u, v, y, h, z - deep + 0.034, n, smoke))
                balustrade(u, v, y, z - 0.051, k != i)
                rails.append((axis, u, v, y, z - 0.051))


front = (0, 0, 0)
flank = (corner, 0, west)
roof = storey[6]
# Six levels over the corner. The two deep side loggias open onto
# Tervuursesteenweg. The highest one turns back over Herestraat.
apartments(front, corner, 9.892, 6.232, roof, blade,
           [(0.007, 2), (3.578, 2), (3.541, 3), (4.675, 4), (7.653, 4), (4.627, 5)],
           [(6.468, 9.498, 2, 4, 3, 1.424), (-4.336, 0.083, 5, 6, 3, 1.532)])
apartments(flank, -11.451, blade, 6.232, roof, 0,
           [(-9.632, 2), (-9.617, 3), (-10.634, 4), (-7.81, 4), (-10.634, 5)],
           [(-4.701, 0.869, 2, 4, 4, 1.28), (-3.488, 1.241, 5, 6, 3, 0.584)])
# Side and rear walls stop on the adjoining flat roofs.
box(9.876, (roof + 6.22) / 2, -5.101, 0.105, roof - 6.22, 12.674, pearl)
wall(corner, 9.89, 6.227, roof, -11.298, pearl)
wall(corner, 9.89, 6.229, 6.263, blade, soffit, 12.69)
apartments(front, 9.891, 20.265, 3.092, 12.374, 0.248,
           [(x, k) for k in range(1, 4) for x in (11.128, 12.569, 15.767, 17.254)
            if (x, k) != (17.254, 3)])
apartments(side, -31.025, -11.456, 3.262, 9.727, 0,
           [(x, 1) for x in (-29.937, -27.603, -26.104, -23.461, -21.564, -20.104, -17.464, -15.977, -13.526, -12.158)] + [(-29.937, 2), (-28.43, 2)],
           [(-23.037, -11.456, 2, 3, 7, 1.28)])
# The stepped wing behind the corner has a parapet and an open terrace.
with facing(*side):
    balustrade(-31.015, -11.455, 9.73, -0.294)
    rails.append((side, -31.015, -11.455, 9.73, -0.294))
    wall(-16.482, -11.462, 9.758, 10.798, -0.33, smoke)
# The party wall lies behind the shared roof. The adjacent brick house
# projects about 2.3 m onto this pavement. Close the end of its parapet.
with facing(-5.075, -31.018, 0.01754):
    wall(-2.324, 15.09, -0.488, 9.731, 0.014, pearl)
    wall(-0.027, 15.05, 9.698, 10.802, -0.007, smoke)
    wall(-2.327, 0.014, 0.329, 7.063, 0.029, "a06f57")
    wall(-2.327, 0.014, 7.059, 7.155, 0.036, sill)
    box(-2.285, 3.809, -0.179, 0.099, 6.832, 0.408, sill)
with facing(*side):
    wall(-30.976, -22.337, 9.73, 10.798, -1.486, smoke)
    wall(-29.737, -22.318, 10.751, 10.892, -1.372, metal, 6.63)
    cladding(-31.025, -20.918, -0.383, 3.262, 0,
             [(-30.215, -25.918, 0.558, 3.143), (-24.534, -22.693, 0.514, 3.155)])
    reveal(-24.534, -22.693, 0.514, 3.155, 0, 1.494)
    glazing(-24.534, -22.693, 0.514, 3.155, -1.432, 2, iron)
    box(-23.611, 0.432, -0.677, 1.842, 0.153, 1.628, sill)
    box(-23.81, 1.82, -1.374, 0.028, 1.81, 0.036, pearl)
    sign("2a", -24.751, 1.78, 0.019, 0.148, 0.139, iron)
    reveal(-30.215, -25.918, 0.558, 3.143, 0, 0.19)
    glazing(-30.215, -25.918, 0.558, 3.143, -0.139, 2)
    sign("KAPP.R", -29.111, 2.783, -0.073, 1.903, 0.415, alabaster)
wall(9.848, 20.263, -0.417, 12.347, -14.528, "cccac6")
box(10.169, 4.808, -22.994, 0.17, 9.655, 16.986, "c6caca")
box(20.116, 5.913, -7.196, 0.24, 12.841, 14.888, "cdcac4")
finish("Stonework")

# Glazed corner over the display. The first balcony has no stone pier.
first, ceiling = storey[1], 6.232
apartments(front, right, 9.891, first - 0.021, 6.232, blade,
           [(7.126, 1), (8.926, 1)])
with facing(*side):
    cladding(-11.463, -4.859, -0.412, 3.693, 0)
apartments(side, -11.464, -4.859, 3.693, 6.232, 0, [(-9.593, 1), (-7.217, 1)])
glass.append((front, left, right, first, ceiling, 0.009, 4, sky))
glass.append((turn, -4.849, 0, first, ceiling, -0.028, 2, sky))
wall(right - 0.042, right, first, ceiling, blade, alabaster, 1.562)
wall(-4.528, -3.721, first, ceiling, -4.839, pearl, 0.084)
balustrade(corner, right, first, blade - 0.042)
rails.append((front, corner, right, first, blade - 0.042))
with facing(*flank):
    balustrade(-4.849, blade - 0.048, first, 0.037)
    rails.append((flank, -4.849, blade - 0.048, first, 0.037))
# Small table and a pair of steel folding chairs behind the railing.
for x in (1.732, 2.92):
    for dx in (-0.194, 0.194):
        for s in (-1, 1):
            rod((x + dx, first, 0.618 + 0.195 * s),
                (x + dx, first + 0.462, 0.618 - 0.198 * s), 0.013, iron)
        rod((x + dx, first + 0.373, 0.746), (x + dx, first + 0.888, 0.904), 0.014, iron)
    for i in range(4):
        box(x, first + 0.452, 0.467 + i * 0.102, 0.453, 0.027, 0.086, sill)
        box(x, first + 0.652 + i * 0.068, 0.828 + i * 0.023, 0.442, 0.05, 0.022, sill)
box(2.346, first + 0.681, 0.674, 0.621, 0.04, 0.597, iron)
turned(2.346, first, 0.674, [(0, 0.224), (0.08, 0.04), (0.681, 0.036)], iron)
finish("Balconies")

for axis, a, b, y, h, z, n, tint in glass:
    with facing(*axis):
        glazing(a, b, y, h, z, n, tint)
finish("Glass")

for a, b, back, z, y in [(corner, 9.89, -11.46, blade, roof),
                          (9.89, 20.265, -14.68, 0.239, 12.374),
                          (-4.971, 10.239, -31.441, -11.452, 9.728)]:
    wall(a, b, y - 0.195, y, z, "888785", z - back)
    for d in (z, back):
        box((a + b) / 2, y + 0.022, d, b - a + 0.096, 0.05, 0.096, metal)
    for x in (a, b):
        box(x, y + 0.022, (z + back) / 2, 0.101, 0.05, z - back, metal)
    for i in range(2):
        x = a + 2.332 + i * 1.876
        box(x, y + 0.092, back + 2.123, 1.065, 0.217, 1.235, sill)
        box(x, y + 0.216, back + 2.123, 0.926, 0.052, 1.087, sky)
    for i in range(38):
        x = rng.uniform(a, b)
        high = rng.uniform(0.052, 0.245)
        panel(x - 0.02, x + 0.004, y - high, y, z + 0.014, "bfbdb7")
finish("FlatRoof")

# The sign band steps out over the glass on two sides. The return is
# slightly oblique so it meets the next section of wall without a gap.
wall(corner, 9.891, 3.084, first, blade - 0.02, soffit, 2.118)
wall(9.869, 9.891, 3.095, 6.232, blade, pearl, 1.074)
panels(corner, 9.89, 3.102, first - 0.021, blade)
wall(corner, left + 0.242, 3.083, first, -0.846, soffit, 4.014)
with facing(*flank):
    panels(-4.865, blade, 3.108, first - 0.021, 0.011)
    box(-1.806, 3.081, 0.008, 6.119, 0.041, 0.061, metal)
box(2.462, 3.076, blade, 14.864, 0.034, 0.061, metal)
# Herestraat hall, adjacent green office window and the grille over
# the residents' parking. Only the shop has the athlete graphics.
cladding(right, 20.265, -0.442, 3.105, 0.248,
         [(5.398, 6.778, 0.061, 3.081), (10.13, 14.412, 0.008, 3.087),
          (16.606, 19.836, 0.024, 2.913)])
reveal(5.398, 6.778, 0.061, 3.081, 0.248, 0.747)
glazing(5.398, 6.778, 0.061, 3.081, -0.46, 1, iron)
box(hall + 0.302, 1.459, -0.363, 0.034, 2.133, 0.046, metal)
box(6.088, 0.001, 0.048, 1.38, 0.124, 0.817, metal)
box(6.978, 1.37, 0.278, 0.129, 0.24, 0.044, iron)
for x in (4.38, 4.516):
    box(x, 0.96, 0.262, 0.016, 0.387, 0.019, iron)
sign("1", 4.421, 1.473, 0.264, 0.043, 0.114, iron)
reveal(10.13, 14.412, 0.008, 3.087, 0.248, 0.153)
glazing(10.13, 14.412, 0.008, 3.087, 0.132, 3)
wall(10.198, 14.357, 0.126, 0.753, 0.152, "48836b", 0.026)
wall(10.212, 14.343, 0.875, 1.876, 0.15, "98afac", 0.026)
reveal(16.606, 19.836, 0.024, 2.913, 0.248, 0.28)
panel(16.606, 19.836, 0.024, 2.913, -0.033, black)
for i in range(34):
    box(16.631 + i * 0.0964, 1.47, 0.102, 0.036, 2.874, 0.049, metal)
box(18.22, 1.285, 0.069, 3.23, 0.048, 0.031, sill)
finish("Cladding")

# The head of the door lines up with the field of fixed glass, but the
# marble threshold rises as the pavement climbs towards the west.
with facing(*turn):
    wall(-4.848, 0, -0.388, 0.137, 0, sill, 0.155)
    frame(-4.848, 0, 0.131, 3.084, 0, iron, 0.045)
    for x in (-3.128, -1.484, -0.274):
        box(x, 1.6, 0.019, 0.049, 2.943, 0.117, black)
    frame(-1.451, -0.304, 0.161, 3.052, 0.021, black, 0.081, 0.101)
    box(-0.88, 0.121, 0.094, 1.232, 0.051, 0.28, metal)
    for h in (0.532, 2.408):
        rod((-0.591, h, 0.04), (-0.591, h, 0.193), 0.018, metal, 9)
    rod((-0.591, 0.237, 0.191), (-0.591, 2.811, 0.191), 0.024, alabaster, 11)
    box(-1.422, 1.42, 0.091, 0.061, 0.123, 0.028, metal)
    for i, u in enumerate((0.534, 0.432, 0.502, 0.314)):
        box(-0.982, 1.847 - 0.074 * i, 0.032, u, 0.019, 0.011, pearl)
    sign("LEUVEN", -0.981, 1.962, 0.041, 0.484, 0.071, alabaster)
# The stone steps forward 25 cm where the picture window ends. Close
# that reveal so the bare floor of the block cannot show past the jamb.
wall(right - 0.009, right + 0.097, -0.421, 3.084, 0.242, pearl, 0.372)
wall(left, right, -0.448, 0.091, 0, sill, 0.231)
frame(left, right, 0.085, 3.083, 0.012, iron, 0.047, 0.118)
for x in [-3.319, -1.657, 1.051]:
    box(x, 1.573, 0.005, 0.043, 2.946, 0.112, iron)
wall(left, -3.322, 0.124, 3.068, -0.021, "aec1c3", 0.109)
wall(-4.543, -3.718, -0.401, 3.692, -4.834, pearl)
wall(-3.696, right, 3.064, 3.156, 0.321, soffit, 6.311)
finish("Entrance")

with facing(*side):
    cladding(-20.918, -11.455, -0.414, 3.262, 0, [(-20.866, -11.664, 0.386, 3.176)])
    reveal(-20.866, -11.664, 0.386, 3.176, 0, 0.108)
    frame(-20.865, -11.663, 0.388, 3.174, -0.057, iron)
    for i in range(1, 5):
        box(-20.866 + 1.841 * i, 1.787, -0.053, 0.058, 2.786, 0.079, iron)
    for y in (0.393, 3.15):
        box(-16.261, y, -0.083, 9.146, 0.044, 0.109, metal)
    box(-20.122, 3.436, 0.114, 0.216, 0.257, 0.185, alabaster)
    box(-20.122, 3.398, 0.211, 0.16, 0.068, 0.034, "ca5552")
    box(-7.728, 1.638, 0.015, 1.334, 0.422, 0.019, "c4c0b9")
    for i in range(5):
        panel(-8.133 + i * 0.028, -7.29, 1.762 - i * 0.063, 1.787 - i * 0.063, 0.026, joints)
    box(-10.483, 1.426, 0.073, 0.121, 0.163, 0.123, brass)
finish("Annex")

for axis, a, b, y, z in rails:
    with facing(*axis):
        panel(a, b, y + 0.03, y + 1.092, z - 0.004, "99c9d6")
panel(left, right, 0.093, 3.07, 0.022, "83a2ae")
with facing(*turn):
    panel(-4.846, -0.018, 0.161, 3.067, 0.001, "7a93a0")
with facing(*side):
    panel(-20.864, -11.665, 0.397, 3.132, -0.051, "8ea8aa")
finish("Screen")


# A small road curving into the sign. Sweep the white field in strips
# between the outline and the two edges of the road.
def emblem(x, y, z, r, col):
    stripes = [(-0.899, -0.542, 0.435), (-0.853, -0.607, 0.303), (-0.663, -0.779, 0.48),
               (-0.464, -0.919, 0.608), (-0.315, -0.955, 0.643), (-0.213, -0.542, 0.639),
               (-0.141, -0.157, 0.624), (-0.096, -0.204, 0.591), (0.018, -0.393, 0.468),
               (0.139, -0.486, 0.159), (0.224, -0.467, -0.013), (0.281, -0.383, -0.044),
               (0.376, -0.233, 0.014), (0.488, 0.027, 0.151), (0.561, 0.245, 0.245),
               (0.687, 0, 0), (0.788, 0, 0), (0.879, 0, 0), (0.952, 0, 0), (0.999, 0, 0)]
    for i, (v, a, b) in enumerate(stripes):
        radius = (1 - v * v) ** 0.5
        row = [-radius, max(-radius, min(radius, a)), max(-radius, min(radius, b)), radius]
        if i:
            for j in (0, 2):
                if not j and i < 5:
                    continue
                quad([(x + r * prev[j], y + r * last, z), (x + r * prev[j + 1], y + r * last, z),
                      (x + r * row[j + 1], y + r * v, z), (x + r * row[j], y + r * v, z)], col)
        last, prev = v, row


def lettering(x, y, z, length, col):
    u = length / 4.017
    emblem(x - 1.622 * u, y, z, 0.341 * u, col)
    sign("WAYPOINT", x + 0.417 * u, y, z, 3.192 * u, 0.423 * u, col)


def raised(x, y, z, length):
    for i in range(4):
        lettering(x, y - 0.021 + i * 0.007, z + i * 0.014, length, iron)
    for dx, dy in [(0.01, 0), (-0.008, 0), (0, 0.009), (0, -0.009)]:
        lettering(x + dx, y + dy, z + 0.056, length, chalk)


raised(-2.362, 3.388, 1.289, 3.974)
with facing(*flank):
    raised(-1.398, 3.386, 0.066, 3.913)
lettering(-0.121, 1.641, 0.113, 3.185, chalk)
sign("LEUVEN", 1.151, 1.919, 0.116, 0.641, 0.112, chalk)
sign("Running | Cycling | Triathlon | Nutrition | Motor | Communication", 0.301, 0.549, 0.111, 3.575, 0.091, chalk)
with facing(*side):
    lettering(-12.981, 1.986, 0.008, 1.924, chalk)
    sign("LEUVEN", -12.222, 2.157, 0.013, 0.371, 0.081, chalk)
    for i in range(2):
        panel(-13.774, -12.174, 1.185 + 0.213 * i, 1.369 + 0.213 * i, 0.017, blue)
    sign("WELKOM", -12.968, 1.489, 0.024, 1.119, 0.109, chalk)
    sign("WAYPOINT LEUVEN", -12.965, 1.274, 0.024, 1.345, 0.079, alabaster)
finish("Letters")

# Window illustrations. Build the print from flat, overlapping coloured
# sections so it stays sharp up close and needs no external images.
def strip(rows, z, col):
    for (a, b, y), (c, d, h) in pairwise(rows):
        quad([(a, y, z), (b, y, z), (d, h, z), (c, h, z)], col)


def disk(x, y, z, rx, ry, col, n=20):
    quad([(x + rx * cos(2 * pi * i / n), y + ry * sin(2 * pi * i / n), z) for i in range(n)], col)


def stroke(a, b, z, w, col, end=None):
    angle = atan2(b[1] - a[1], b[0] - a[0])
    x, y = -sin(angle) * 0.5, cos(angle) * 0.5
    k = end if end is not None else w
    quad([(a[0] + x * w, a[1] + y * w, z), (a[0] - x * w, a[1] - y * w, z),
          (b[0] - x * k, b[1] - y * k, z), (b[0] + x * k, b[1] + y * k, z)], col)


def wash(a, b, y, h, z, width, colours):
    # A curved cut in the film leaves the middle of the shop transparent.
    for i, col in enumerate(colours):
        lo, hi = i / len(colours), (i + 1) / len(colours)
        quad([(a, y + lo * (h - y), z), (a + (b - a) * width(lo), y + lo * (h - y), z),
              (a + (b - a) * width(hi), y + hi * (h - y), z), (a, y + hi * (h - y), z)], col)


def runner(sprint=False):
    skin, shadow, lit = "bc7657", "814636", "efaf79"
    fabric, shorts = ("d6dbd6", "162538") if sprint else ("b54d25", "20283b")
    shoe = "ff5d21" if sprint else "1a1e2b"
    # Back arm, far calf and extended foot.
    stroke((0.993, 2.128), (1.277, 1.793), 0.012, 0.191, shadow, 0.097)
    stroke((1.277, 1.793), (1.537, 2.026), 0.012, 0.125, shadow, 0.078)
    disk(1.502, 2.077, 0.013, 0.048, 0.091, skin)
    for i in range(4):
        stroke((1.48 + i * 0.022, 2.064), (1.482 + i * 0.027, 2.206 - i * 0.013), 0.014, 0.016, skin)
    stroke((0.937, 1.415), (0.606, 0.899), 0.012, 0.283, shadow, 0.159)
    stroke((0.609, 0.918), (0.014, 0.588), 0.013, 0.187, shadow, 0.094)
    stroke((0.087, 0.631), (0.009, 0.402), 0.015, 0.134, shoe, 0.091)
    stroke((-0.013, 0.387), (0.016, 0.645), 0.016, 0.025, pearl)
    stroke((0.409, 0.707), (0.146, 0.61), 0.014, 0.038, skin, 0.024)
    # Forward knee and a bright stripe at the ankle.
    stroke((0.861, 1.378), (1.365, 1.117), 0.017, 0.296, skin, 0.185)
    stroke((1.362, 1.144), (1.268, 0.419), 0.017, 0.172, shadow, 0.071)
    stroke((1.393, 1.128), (1.298, 0.574), 0.019, 0.117, skin, 0.022)
    stroke((1.287, 0.56), (1.253, 0.376), 0.02, 0.115, alabaster)
    stroke((1.222, 0.371), (1.501, 0.312), 0.023, 0.138, shoe, 0.079)
    stroke((1.197, 0.315), (1.546, 0.267), 0.024, 0.034, pearl)
    stroke((1.328, 0.369), (1.399, 0.331), 0.025, 0.02, "eca039")
    disk(0.867, 1.402, 0.026, 0.224, 0.201, shorts)
    stroke((0.841, 1.449), (0.607, 1.118), 0.026, 0.342, shorts, 0.269)
    stroke((0.865, 1.379), (1.101, 1.248), 0.027, 0.338, shorts, 0.259)
    # Jersey, hydration vest and strap.
    strip([(0.667, 0.997, 1.419), (0.756, 1.044, 1.763), (0.715, 1.192, 1.979),
           (0.731, 1.148, 2.152), (0.864, 1.054, 2.25)], 0.029, fabric)
    stroke((1.008, 1.528), (1.139, 2.052), 0.03, 0.023, pearl, 0.061)
    if not sprint:
        strip([(0.626, 0.761, 1.654), (0.605, 0.879, 2.053), (0.689, 0.894, 2.19),
               (0.782, 0.897, 2.239)], 0.031, iron)
        stroke((0.851, 2.228), (1.007, 1.689), 0.032, 0.064, navy, 0.084)
        stroke((0.714, 1.787), (1.083, 1.728), 0.033, 0.063, smoke)
        stroke((0.878, 2.199), (0.938, 1.972), 0.034, 0.019, brass)
    # Small profile under a peaked cap and mirrored glasses.
    stroke((0.953, 2.149), (1.037, 2.37), 0.036, 0.148, skin)
    disk(1.085, 2.422, 0.037, 0.133, 0.181, skin)
    strip([(1.159, 1.205, 2.375), (1.179, 1.248, 2.39), (1.173, 1.198, 2.437)], 0.038, lit)
    disk(1.012, 2.476, 0.039, 0.108, 0.115, "4c332d")
    stroke((0.915, 2.477), (0.744, 2.341), 0.04, 0.131, "68453b", 0.067)
    stroke((0.768, 2.352), (0.597, 2.4), 0.04, 0.075, shadow, 0.012)
    strip([(0.921, 1.238, 2.496), (0.954, 1.193, 2.614), (1.064, 1.166, 2.637)], 0.042, navy)
    stroke((1.064, 2.504), (1.347, 2.498), 0.044, 0.034, black)
    stroke((1.018, 2.447), (1.241, 2.449), 0.046, 0.041, iron, 0.065)
    stroke((1.153, 2.437), (1.205, 2.46), 0.048, 0.019, "64b5bf")
    # Foreground arm and poles.
    stroke((0.864, 2.135), (0.356, 1.945), 0.049, 0.178, skin, 0.139)
    stroke((0.329, 1.994), (0.837, 2.209), 0.05, 0.024, lit)
    stroke((0.37, 1.967), (0.447, 1.624), 0.051, 0.151, skin, 0.083)
    stroke((0.444, 1.716), (0.47, 1.625), 0.054, 0.128, navy)
    if not sprint:
        for i in (0, 0.028):
            stroke((-0.373, 1.55 + i), (1.184, 1.628 + i), 0.055, 0.016, iron)
            stroke((1.133, 1.63 + i), (1.332, 1.611 + i), 0.056, 0.035, black)
    disk(0.474, 1.584, 0.058, 0.061, 0.075, skin)


with facing(-3.157, 0.06, 0):
    wash(-0.141, 1.555, 0.137, 3.033, 0.007, lambda v: 0.509 + 0.489 * sin(v * pi),
         ["483128", "614436", "806548", "907557", "bbaa82", "4e709b", "5383af",
          "89a0bb", "d2d1c5", "c4c8c0", "b6c8c9", "a6bcc4", "91a6b0"])
    for i in range(48):
        x = rng.uniform(-0.133, 0.712)
        stroke((x, 0.155), (x + rng.uniform(-0.084, 0.108), rng.uniform(0.393, 0.927)), 0.009,
               0.017, rng.choice(["cda759", "a6975e", "bc9e6d"]), 0.006)
    runner()
with facing(*side):
    with facing(-18.718, 0, 0):
        wash(-0.2, 1.651, 0.427, 3.106, -0.024, lambda v: 0.657 + 0.343 * sin(v * pi),
             ["394538", "536146", "557148", "7c9056", "778759", "515747",
              "80958d", "cabeb6", "d1c6b8", "b5b4b2", "939da2"])
        k = len(vertices)
        runner(True)
        move(k, -0.042, 0.265, -0.014)
    panel(-20.424, -19.117, 0.449, 3.123, 0.045, blue)
    lettering(-19.776, 2.876, 0.056, 1.027, chalk)
    for i in range(7):
        for j in range(2):
            z = 2.478 - i * 0.285
            x = -20.039 + 0.553 * j
            panel(x - 0.249, x + 0.246, z - 0.113, z + 0.115, 0.067, alabaster)
            stroke((x - 0.142, z - 0.035), (x + 0.14, z + 0.012), 0.073,
                   0.035, [iron, royal, navy][i % 3])
            stroke((x - 0.13, z - 0.044), (x - 0.025, z + 0.078), 0.076, 0.039, iron)

# Road cyclist viewed head on, leaning forward over the drops.
with facing(2.675, 0.066, 0):
    wash(0.969, -0.716, 0.137, 3.03, 0.004, lambda v: 0.516 + 0.483 * sin(v * pi),
         ["34302c", "4b443d", "303626", "414d2d", "64753b", "808b52", "afb46d",
          "ccd3b3", "cbd2bd", "d6d3bb", "e7dfc8", "e2dfd0", "d7d9d4"])
    for s, knee, pedal in [(-1, 1.324, 0.513), (1, 1.767, 0.936)]:
        stroke((0.014, 1.953), (0.244 * s, knee), 0.009, 0.282, black, 0.244)
        stroke((0.232 * s, knee), (0.161 * s, pedal), 0.011, 0.149, "aa765e", 0.091)
        stroke((0.191 * s, pedal + 0.354), (0.171 * s, pedal + 0.066), 0.014, 0.124, alabaster)
        disk(0.17 * s, pedal, 0.015, 0.091, 0.13, chalk)
        for i in range(3):
            stroke((0.141 * s, pedal + i * 0.025), (0.209 * s, pedal + 0.023 + i * 0.025), 0.018, 0.016, smoke)
        # Fork and dropped bar.
        stroke((0, 1.667), (0.035 * s, 0.726), 0.022, 0.058, chalk, 0.028)
        stroke((0, 1.811), (0.438 * s, 1.767), 0.023, 0.051, metal)
        stroke((0.438 * s, 1.783), (0.486 * s, 1.453), 0.024, 0.062, black)
        stroke((0.478 * s, 1.491), (0.416 * s, 1.451), 0.026, 0.068, black)
        stroke((0, 1.716), (0.471 * s, 1.392), 0.029, 0.011, iron)
    disk(0, 0.831, 0.031, 0.054, 0.68, black, 27)
    stroke((-0.036, 0.417), (-0.016, 1.477), 0.032, 0.009, sill)
    disk(0, 2.177, 0.034, 0.356, 0.343, black)
    for s in (-1, 1):
        stroke((0.204 * s, 2.357), (0.517 * s, 2.008), 0.038, 0.285, iron, 0.151)
        stroke((0.518 * s, 2.038), (0.43 * s, 1.769), 0.039, 0.169, navy, 0.115)
        stroke((0.525 * s, 2.132), (0.384 * s, 2.322), 0.041, 0.027, alabaster)
        disk(0.448 * s, 1.783, 0.042, 0.077, 0.094, "a66e54")
        for i in range(3):
            stroke(((0.436 + i * 0.026) * s, 1.799), ((0.431 + i * 0.026) * s, 1.713), 0.043, 0.012, "643c34")
    disk(0, 2.416, 0.047, 0.167, 0.194, "ab6e54")
    disk(0, 2.451, 0.048, 0.173, 0.056, black)
    stroke((-0.114, 2.448), (0.068, 2.473), 0.049, 0.034, "3879ac")
    stroke((-0.043, 2.316), (0.046, 2.319), 0.051, 0.017, alabaster)
    disk(0, 2.654, 0.052, 0.202, 0.167, "d7d7d3")
    for s in (-2, -1, 0, 1, 2):
        stroke((0.084 * s, 2.723), (0.052 * s, 2.509 + 0.02 * abs(s)), 0.056, 0.044, iron, 0.023)
finish("Athletes")

# Outer pane on the return. A runner in a black windbreaker beside
# the cobalt list of sports. The next pane is the actual entrance.
with facing(*turn):
    panel(-4.812, -3.155, 0.165, 3.027, 0.027, "a79e92")
    panel(-3.103, -1.512, 0.165, 3.027, 0.027, blue)
    lettering(-3.951, 2.798, 0.051, 1.312, chalk)
    disk(-4.082, 2.26, 0.057, 0.217, 0.289, "a37460")
    stroke((-4.08, 2.287), (-4.105, 1.962), 0.053, 0.251, "73483a")
    strip([(-4.764, -3.224, 0.178), (-4.541, -3.421, 1.605), (-4.298, -3.534, 1.913),
           (-4.108, -3.719, 2.024)], 0.054, navy)
    stroke((-3.862, 1.97), (-3.215, 1.168), 0.056, 0.343, iron, 0.133)
    stroke((-3.843, 1.753), (-3.258, 1.435), 0.058, 0.184, black)
    stroke((-4.346, 1.873), (-4.762, 0.752), 0.059, 0.239, iron, 0.103)
    stroke((-4.128, 1.757), (-4.284, 0.267), 0.062, 0.016, metal)
    stroke((-4.15, 2.189), (-3.987, 2.206), 0.061, 0.021, "63392f")
    stroke((-4.009, 2.32), (-3.891, 2.265), 0.061, 0.071, "bd8c70")
    stroke((-4.327, 2.36), (-3.788, 2.327), 0.063, 0.113, black)
    stroke((-3.971, 2.326), (-3.824, 2.364), 0.064, 0.043, royal)
    disk(-4.116, 2.494, 0.064, 0.228, 0.128, black)
    stroke((-4.063, 2.485), (-3.673, 2.428), 0.066, 0.063, navy)
    sign("LEUVEN", -3.953, 1.639, 0.072, 0.268, 0.052, chalk)
    for i, line in enumerate(["loopschoenen", "sporthorloges", "fietscomputers", "loopkledij",
                              "motornavigatie", "outdoor gps", "accessoires", "sportvoeding",
                              "indoor fietstrainers"]):
        sign(line, -2.302, 2.743 - i * 0.241, 0.046, len(line) * 0.068, 0.098, chalk)
    lettering(-2.307, 0.389, 0.051, 0.843, alabaster)
# Two black and white silhouettes mark the transition to the salon.
with facing(*side):
    panel(-28.14, -25.953, 0.59, 3.099, -0.033, "cdcbca")
    for x, s in [(-27.611, -1), (-26.518, 1)]:
        disk(x, 2.581, 0.007, 0.357, 0.462, iron)
        disk(x + s * 0.082, 2.541, 0.011, 0.256, 0.359, "9e9b9a")
        stroke((x, 2.366), (x, 1.968), 0.013, 0.181, "a8a8a8")
        strip([(x - 0.489, x + 0.518, 0.61), (x - 0.516, x + 0.504, 1.982),
               (x - 0.148, x + 0.263, 2.181)], 0.016, "3a3b3d" if s < 0 else chalk)
        stroke((x + 0.416 * s, 1.918), (x + 0.219 * s, 1.346), 0.018, 0.155, sill)
        stroke((x + 0.219 * s, 1.346), (x - 0.196 * s, 1.616), 0.019, 0.113, metal)
        for k in range(7):
            stroke((x - s * (0.166 + k * 0.023), 2.783), (x - s * 0.376, 1.804 + 0.077 * k),
                   0.027, 0.041, smoke if k % 2 else iron)
finish("Sports")

# Shoe wall and a low counter visible through the gaps between decals.
# Use simple, anonymous pairs in contrasting colours on timber battens.
wall(-3.666, 3.724, 0.082, 3.099, -5.666, "8f6653")
wall(-3.729, 3.731, -0.307, 0.133, -0.032, "686860", 5.784)
box(3.666, 1.597, -2.826, 0.151, 3.07, 5.678, "8c8981")
for i in range(84):
    box(-3.614 + 0.087 * i, 1.65, -5.633, 0.069, 2.974, 0.074, rng.choice(["bf8659", "b98459", "ab744e"]))
for k in range(6):
    x = -2.838 + k * 1.083
    box(x, 2.884, -5.552, 0.802, 0.227, 0.033, black)
    for j in range(6):
        y = 0.692 + j * 0.319
        box(x, y, -5.268, 0.786, 0.047, 0.353, pearl)
        for dx in (-0.188, 0.195):
            tint = rng.choice(["d44f31", royal, "bba743", iron, "39ae9f", "b5a090", "c3cc60"])
            box(x + dx, y + 0.058, -5.176, 0.281, 0.042, 0.121, chalk)
            box(x + dx - 0.041, y + 0.119, -5.182, 0.201, 0.089, 0.107, tint, -0.122)
            box(x + dx + 0.082, y + 0.096, -5.166, 0.113, 0.046, 0.111, tint, -0.162)
wall(-1.265, 1.255, 0.133, 0.957, -2.65, iron, 0.788)
wall(-1.284, 1.273, 0.952, 1.007, -2.616, "cd9e6d", 0.868)
for i in range(6):
    x = -1.064 + i * 0.415
    box(x, 1.082, -3.006, 0.123, 0.156, 0.078, sill, 0.086)
    box(x, 1.119, -2.946, 0.136, 0.142, 0.026, black)
    disk(x, 1.126, -2.927, 0.048, 0.048, royal if i % 2 else "6eb9a3", 9)
for i in range(4):
    x = -2.883 + 1.827 * i
    box(x, 2.994, -2.533, 0.058, 0.086, 4.738, iron)
    for j in range(3):
        z = -0.631 - j * 1.824
        turned(x, 2.79, z, [(0, 0.081), (0.149, 0.076), (0.166, 0.033)], iron, 8)
        box(x, 2.781, z, 0.113, 0.017, 0.116, "ffe9b2")
with facing(*side):
    wall(-20.866, -11.661, -0.257, 3.174, -2.19, smoke)
    for y in (0.39, 3.132):
        box(-16.278, y, -1.174, 9.327, 0.098, 2.183, iron)
    for i in range(8):
        x = -19.983 + i * 1.058
        for j in range(4):
            y = 0.716 + j * 0.49
            box(x, y, -1.647, 0.947, 0.035, 0.654, metal)
            for k in range(3):
                box(x - 0.294 + 0.298 * k, y + 0.161, -1.534,
                    0.249, 0.286, 0.332, rng.choice([navy, blue, "bf7c42", iron, sill]))
finish("Shop")

# Curved feather flag outside number 1. The writing follows the bent
# pole, with a matching readable face on the reverse.
def sail(y):
    return y * 0.307 + 0.159 * max(0, y - 3.148) ** 2


with facing(4.699, 1.185, -0.326):
    box(0.01, 0.013, 0, 0.422, 0.145, 0.337, black)
    box(0.01, 0.089, 0, 0.35, 0.033, 0.233, iron)
    for j in range(18):
        y = 0.096 + j * 0.22
        rod((sail(y), y, 0), (sail(y + 0.22), y + 0.22, 0), 0.013, black)
    strip([(sail(y), sail(y) + w, y) for y, w in [
        (0.257, 0.011), (0.536, 0.978), (1.237, 0.962), (2.616, 0.931),
        (3.239, 0.883), (3.623, 0.761), (3.867, 0.557), (4.031, 0.298), (4.116, 0.021)]], 0, black)
    for orient in (1, -1):
        start = len(vertices)
        lettering(0, 0, 0.013 * orient, 3.207, chalk)
        sign("LEUVEN", 1.185, 0.276, 0.013 * orient, 0.702, 0.098, chalk)
        for k in range(start, len(vertices)):
            x, d, y = vertices[k]
            level = 2.103 + orient * x
            vertices[k] = (sail(level) + 0.409 - y * orient, d, level)
finish("Flag")

# The original road in the tile is narrow. Fit the crossing furniture to
# its inside edge. Keep both walking lines between the posts and the glass.
for x in (-3.649, -1.683, 0.287):
    ground = 0.022 - x * 0.01555 - 0.02233 * 2.612
    turned(x, ground, 2.612, [(-0.15, 0.089), (0.018, 0.086), (0.746, 0.064),
                               (0.787, 0.061), (0.816, 0.036), (0.832, 0.012)], "523d41")
    turned(x, ground, 2.612, [(0.662, 0.069), (0.683, 0.069)], "6c4a49")
turned(2.095, -0.075, 2.663, [(-0.111, 0.049), (2.803, 0.042)], sill)
with facing(2.095, 2.663, pi):
    box(0, 2.459, 0.053, 0.969, 0.234, 0.042, metal)
    panel(-0.45, 0.45, 2.367, 2.556, 0.084, "234b78")
    sign("Herestraat", 0, 2.467, 0.099, 0.817, 0.13, chalk)
    for s in (-1, 1):
        box(0.22 * s, 2.017, 0, 0.039, 0.751, 0.078, metal, -s * 0.62)
    box(0, 2.316, 0, 0.478, 0.045, 0.078, metal)
    quad([(-0.432, 2.32, 0.061), (0.432, 2.32, 0.061), (0, 1.697, 0.061)], "ba3831")
    quad([(-0.321, 2.266, 0.063), (0.321, 2.266, 0.063), (0, 1.808, 0.063)], pearl)
    quad([(-0.432, 2.32, -0.058), (0.432, 2.32, -0.058), (0, 1.697, -0.058)], sill)
    sign("Herestraat", 0, 2.471, -0.055, 0.844, 0.124, alabaster, pi)
with facing(-6.507, 0.655, west):
    turned(0, 0, 0, [(-0.151, 0.122), (1.116, 0.118), (1.19, 0.071), (3.155, 0.069)], "e7ae2a")
    for j in range(5):
        h = 1.213 + j * 0.371
        turned(0, h, 0, [(0, 0.074), (0.183, 0.074)], iron)
    box(-0.14, 2.682, 0.153, 0.273, 0.693, 0.147, iron)
    for i in range(2):
        y = 2.537 + i * 0.282
        disk(-0.137, y, 0.235, 0.108, 0.108, black)
        box(-0.137, y + 0.118, 0.258, 0.262, 0.032, 0.144, black)
    box(0.041, 1.085, 0.136, 0.147, 0.274, 0.16, iron)
finish("Crossing")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Waypoint.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
