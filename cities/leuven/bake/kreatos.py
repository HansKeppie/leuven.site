"""Kreatos at the corner of Diestsesteenweg and IJzerenwegstraat, July 2024.

blender -b --factory-startup --python cities/leuven/bake/kreatos.py

"""

import sys
from contextlib import contextmanager
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(45)

# The city's original wall is square to the party wall. The long
# window actually turns through 8.52 degrees towards the station.
tilt = 0.14878
face = (-4.522, -0.297, tilt)
side = (-6.811, 0, -pi / 2)
deep, end = 10.089, 12.589
base, step = 2.826, 0.456
roof = base + 17 * step
warm, linen, white = "d5c9b8", "dedfdb", "f9faf8"
cherry, red, burgundy = "e42e42", "ce2634", "942238"
alum, pewter, bronze = "acb8bb", "747f87", "776c5e"
seal, black, iron = "191b23", "24242a", "32333d"
zinc = ["555967", "525765", "505464", "585c6a", "535866"]
glass = ["505e6b", "73808c", "4b5a68", "536573", "637181"]
glazing = []


def finish(kind):
    save("Kreatos_" + kind)


@contextmanager
def facing(x, z, angle):
    start = len(vertices)
    yield
    move(start, x, 0, z, angle)


def quad(pts, col):
    add(pts, [list(range(len(pts)))], col)


def panel(a, b, y, h, z, col):
    quad([(a, y, z), (b, y, z), (b, h, z), (a, h, z)], col)


def wall(a, b, y, h, z, col, t=0.16):
    box((a + b) / 2, (y + h) / 2, z - t / 2, b - a, h - y, t, col)


def frame(a, b, y, h, z, col=iron, w=0.043, depth=0.074):
    for x in [a + w / 2, b - w / 2]:
        box(x, (y + h) / 2, z, w, h - y, depth, col)
    for v in [y + w / 2, h - w / 2]:
        box((a + b) / 2, v, z, b - a - 2 * w, w, depth, col)


def reveal(a, b, y, h, z, d, trim=iron):
    for u in (a, b):
        quad([(u, y, z), (u, h, z), (u, h, z - d), (u, y, z - d)], trim)
    for v, col in [(y, pewter), (h, trim)]:
        quad([(a, v, z), (b, v, z), (b, v, z - d), (a, v, z - d)], col)


def xy(u, d):
    return face[0] + cos(tilt) * u + sin(tilt) * d, face[1] - sin(tilt) * u + cos(tilt) * d


def edge(a, b):
    x, z = a
    return (x, z, atan2(z - b[1], b[0] - x)), hypot(x - b[0], z - b[1])


def skin(path, y, top, col, soft=False):
    pts = [(x, v, z) for x, z in path for v in (y, top)]
    fs = [(i, i + 2, i + 3, i + 1) for i in range(0, len(pts) - 2, 2)]
    add(pts, fs, col, len(fs) if soft else 0)


def lid(path, y, col):
    quad([(x, y, z) for x, z in path[::-1]], col)


# Rounded upper corner. Each zinc strip wraps around the bend and
# folds over the course below it. The glazing follows the ground survey.
radius = 1.834
bend = -0.284
arc = [tilt - (pi / 2 + tilt) * i / 28 for i in range(28, -1, -1)]
cx, cz = xy(bend, 0.067 - radius)


def curve(offset=0):
    return [(cx + (radius + offset) * sin(t), cz + (radius + offset) * cos(t)) for t in arc]


outer = curve()
sx, sz = outer[0]
flank = (sx, 0, side[2])
side_end = -5.984
entry = -0.303
back = [(7.957, -7.466), (-6.848, -7.466)]
crown = [(sx, side_end)] + outer + [xy(deep, 0.067), xy(deep, entry), xy(end, entry)] + back + [
    (-6.848, -5.984)]
lid(crown, base, iron)
lid(crown, roof, "70737b")
skin(crown[-4:-1], base, roof, "635f5f")
skin([xy(deep, 0.067), xy(deep, entry)], base, roof, iron)
# Cap the junctions with both separate rows of older houses.
wall(7.856, 8.075, -0.52, roof + 0.085, -1.997, "8c7c75", 5.486)
box(-6.759, (roof - 0.52) / 2, -7.226, 0.409, roof + 0.52, 0.261, "786d64")
skin([(-6.761, -7.365), (7.931, -7.365)], -0.65, base + 0.012, "817871")
finish("Shell")

# Folded skirts alternate with thin bright lines on the front and return.
def courses(axis, z, a, b, opening, crossbars, lo, hi):
    gaps = [(a, opening[0]), (opening[1], b)] if lo in crossbars else [(a, b)]
    y = base + lo * step
    with facing(*axis):
        for x, end_x in gaps:
            if x >= end_x:
                continue
            wall(x, end_x, y, hi, z - 0.029, seal, 0.026)
            start = x
            for stop in sorted([v for v in (1.884, 5.337, 8.812) if x < v < end_x] + [end_x]):
                wall(start + 0.003, stop - 0.003, y + 0.012, hi - 0.006, z, rng.choice(zinc), 0.032)
                start = stop
            wall(x, end_x, y + 0.008, y + 0.025, z + 0.017, "656a76", 0.035)


front_open = (0.25, 8.302)
side_open = (-5.542, -3.114)
for row in range(17):
    y = base + row * step
    h = y + step
    courses(face, 0.067, bend, deep, front_open, (4, 5, 6, 11, 12, 13), row, h)
    courses(flank, 0, side_end, sz, side_open, (2, 3, 4, 5, 9, 10, 11, 12), row, h)
    skin(outer, y, h, rng.choice(zinc), True)
    skin(curve(0.005), y - 0.004, y + 0.01, seal, True)
    skin(curve(0.017), y + 0.008, y + 0.025, "656a76", True)
    lid(curve(0.017) + outer[::-1], y + 0.025, iron)

for axis, depth, bounds, levels, count in [
    (face, 0.067, front_open, [(4, 7), (11, 14)], 7),
    (flank, 0, side_open, [(2, 6), (9, 13)], 3),
]:
    a, b = bounds
    with facing(*axis):
        for i, j in levels:
            y, top = base + i * step, base + j * step
            reveal(a, b, y, top, depth, 0.233)
            wall(a - 0.052, b + 0.052, y - 0.024, y + 0.021, depth + 0.056, alum, 0.271)
            frame(a, b, y, top, depth - 0.107, black, 0.074)
            for k in range(count):
                x = a + 0.059 + (b - a - 0.118) * k / count
                right = x + (b - a - 0.118) / count
                frame(x, right, y + 0.04, top - 0.04, depth - 0.112, iron, 0.038)
                # The shallow tilt of the fourth casement breaks the lower row.
                tilt_in = i == 4 and k == 3
                if tilt_in:
                    frame(x + 0.031, right - 0.031, y + 0.067, top - 0.098, depth - 0.174, bronze, 0.037)
                    panel(x, right, top - 0.128, top, depth - 0.18, black)
                glazing.append((axis, x, right, y + 0.046, top - (0.118 if tilt_in else 0.046),
                                depth - (0.193 if tilt_in else 0.16), "999589" if tilt_in else rng.choice(glass)))
        for v in [roof, base]:
            wall(a, b, v - 0.009, v + 0.021, depth + 0.007, iron, 0.062)
        if count == 7:
            for x in (4.997, 9.634):
                box(x, 3.191, depth + 0.035, 0.087, 0.063, 0.088, linen)
        else:
            rod((a, 8.075, 0.044), (b, 8.075, 0.044), 0.025, iron)
            for k in range(19):
                x = a + 0.055 + k * (b - a - 0.11) / 18
                box(x, 7.486, 0.044, 0.015, 1.154, 0.016, black)
finish("Zinc")

# Recessed, dark bronze apartment bay over the entrance. Two Juliet rails.
with facing(*face):
    for level in (3.321, 6.511):
        sill, lintel = level + 0.155, level + 2.672
        wall(deep, end, level - 0.105, sill, entry, bronze)
        wall(deep, end, lintel, level + 3.098, entry, bronze)
        for y in (sill - 0.116, lintel + 0.057, lintel + 0.165, lintel + 0.27):
            box((deep + end) / 2, y, entry, end - deep, 0.013, 0.017, iron)
        for k in range(2):
            x = deep + (end - deep) * k / 2
            hi = x + (end - deep) / 2
            for a, b in [(sill, lintel - 0.508), (lintel - 0.508, lintel)]:
                frame(x, hi, a, b, entry - 0.015, bronze, 0.05)
                glazing.append((face, x, hi, a, b, entry - 0.058, rng.choice(glass)))
        for d in (0.065, 0.972):
            box((deep + end) / 2, d + sill, -0.169, end - deep, 0.04, 0.048, iron)
        for i in range(20):
            box(deep + 0.075 + 0.124 * i, sill + 0.516, -0.17, 0.011, 0.902, 0.014, iron)
    wall(deep, end, 9.608, roof, entry, bronze, 0.098)
    wall(deep, end, 9.942, roof, entry + 0.017, "686663", 0.046)
with facing(*side):
    reveal(-7.262, side_end, base, roof, 0.091, 0.769)
    wall(-7.302, side_end, base, roof, -0.658, iron)
    for level in [base, 6.226]:
        frame(-7.115, -6.003, level + 0.294, level + 2.803, -0.581)
        glazing.append((side, -7.115, -6.003, level + 0.287, level + 2.793, -0.636, "354150"))
        box(-6.667, level + 0.043, -0.312, 1.329, 0.185, 0.674, bronze)
        box(-6.667, level + 1.163, -0.103, 1.244, 0.049, 0.06, iron)
        for k in range(10):
            box(-7.109 + k * 0.113, level + 0.627, -0.103, 0.016, 1.042, 0.013, iron)
finish("Galleries")

for axis, a, b, y, top, d, tone in glazing:
    with facing(*axis):
        panel(a, b, y, top, d, tone)
finish("Glass")

# The roof steps down to the lightwell towards the station. Copings
# follow the compound arc around IJzerenwegstraat.
lid(crown, roof + 0.004, "89898a")
skin(crown + [crown[0]], roof - 0.045, roof + 0.093, "676e7b")
for a, b in pairwise(crown + [crown[0]]):
    axis, w = edge(a, b)
    with facing(*axis):
        box(w / 2, roof + 0.097, -0.062, w + 0.018, 0.029, 0.18, alum)
for x, y, w, d in [(3.308, -3.311, 4.356, 1.907), (7.234, -2.614, 2.441, 1.805)]:
    with facing(*face):
        frame(w / -2 + x, w / 2 + x, roof + 0.021, roof + 0.245, y, "696b71", 0.028)
        box(x, roof + 0.123, y - d / 2, w, 0.184, d, "6c7077")
        for j in range(1, 5):
            box(x, roof + 0.222, y - d * j / 5, w, 0.015, 0.026, pewter)
finish("FlatRoof")

# Glass is transparent only at street level. The shop floor stays
# level inside while the lower frame rises around the corner.
bend_points = [(-6.811, -2.028), (-6.364, -0.795), (-6.096, -0.343), (-5.726, -0.089),
               (-5.275, 0), xy(0, 0)]
screens = []


def show(axis, x, end_x, y, d, width=0.071):
    with facing(*axis):
        frame(x, end_x, y, base, d, black, width, 0.114)
        wall(x, end_x, -0.607, y + 0.005, d + 0.024, seal, 0.263)
        box((x + end_x) / 2, y + 0.002, d + 0.018, end_x - x, 0.025, 0.138, pewter)
        wall(x, end_x, base - 0.035, base, d + 0.067, iron, 0.207)
    screens.append((axis, x, end_x, y, base, d, "9eb2be"))


for a, b in pairwise(bend_points):
    axis, w = edge(a, b)
    show(axis, -0.011, w + 0.011, 0.337, 0, 0.051)
show(side, side_end, -2.027, 0.454, 0)
for i, (a, b) in enumerate(pairwise([0, 3.448, 6.773, deep])):
    show(face, a, b, (0.257, 0.167, 0.073)[i], 0)
with facing(*face):
    wall(deep - 0.047, deep + 0.064, -0.581, base, 0.04, black, 0.472)
    wall(deep + 0.032, 10.539, -0.522, base, entry, iron, 0.212)
    for k in range(25):
        wall(deep + 0.047, 10.539, -0.146 + 0.119 * k, -0.139 + 0.119 * k, entry + 0.01, black, 0.033)
    wall(10.49, 12.57, -0.567, -0.152, entry + 0.063, black)
    wall(deep, end, 3.023, 3.263, entry, black)
    for a, b in [(10.527, 11.555), (11.555, 12.548)]:
        frame(a, b, -0.151, 2.195, entry, black, 0.051, 0.104)
        frame(a, b, 2.195, 3.131, entry, black, 0.043, 0.109)
        for y, h in [(-0.15, 2.195), (2.195, 3.11)]:
            screens.append((face, a, b, y, h, entry, "8c9da9"))
    wall(deep, 10.54, base - 0.062, 3.319, entry, black)
    # Frosted dots, a narrow slot and a small lever on the right leaf.
    for i in range(8):
        box(10.631 + i * 0.112, 1.259, entry + 0.021, 0.055, 0.071, 0.006, linen)
    wall(10.152, 10.461, 0.974, 1.049, entry + 0.025, alum, 0.017)
    wall(10.179, 10.432, 0.988, 1.01, entry + 0.027, black, 0.006)
    for y in (0.884, 0.804):
        rod((11.593, y, entry + 0.037), (11.593, y, entry + 0.074), 0.035, pewter, 12)
    rod((11.593, 0.884, entry + 0.047), (11.593, 0.884, entry + 0.138), 0.018, alum)
    rod((11.593, 0.884, entry + 0.138), (11.733, 0.884, entry + 0.138), 0.017, alum)
    for x in (11.983, 12.381):
        box(x, 0.001, entry + 0.031, 0.042, 0.068, 0.008, linen)
    # Dark condenser above the left pane with brackets, grille and cable.
    for x in (10.681, 11.327):
        box(x, 2.357, entry + 0.135, 0.047, 0.037, 0.389, iron)
        box(x, 2.515, entry + 0.057, 0.045, 0.309, 0.06, pewter)
    box(11, 2.699, entry + 0.213, 0.915, 0.644, 0.297, iron)
    panel(10.566, 11.32, 2.402, 3.001, entry + 0.373, seal)
    for i in range(12):
        box(10.939, 2.424 + i * 0.051, entry + 0.381, 0.749, 0.009, 0.015, "3f4146")
    for x in (10.572, 10.922, 11.28):
        box(x, 2.701, entry + 0.387, 0.009, 0.591, 0.01, black)
    rod((10.622, 2.475, -0.104), (10.285, 2.351, -0.202), 0.026, seal)
    rod((10.285, 2.351, -0.202), (10.288, 1.973, -0.233), 0.026, seal)
with facing(*side):
    # Separate recessed door to the upstairs flat.
    wall(-7.186, side_end, -0.139, base, -0.488, black)
    frame(-7.123, -6.082, 0.504, 2.712, -0.453, iron)
    panel(-7.067, -6.114, 0.597, 2.651, -0.447, "38404a")
    reveal(-7.181, side_end, 0.478, base, 0.013, 0.474, black)
    rod((-6.19, 1.323, -0.391), (-6.19, 1.709, -0.391), 0.023, alum)
    wall(side_end - 0.064, side_end + 0.058, -0.127, base, 0.037, black, 0.763)
finish("Entrance")

for axis, a, b, y, h, d, tint in screens:
    with facing(*axis):
        panel(a, b, y, h, d - 0.007, tint)
finish("Screen")


def nameplate(x, y, d, width, height, underline=True):
    # The broad geometric K and the short rule beneath it repeat on
    # the red panel, transom and the smaller side-street square.
    size = width / 7.84
    def lettering(c, anchor, span):
        def stroke(edges):
            pts = [(anchor + u * span, y + v * height, d) for pair in edges for u, v in pair]
            add(pts, [(j, j + 1, j + 3, j + 2) for j in range(0, len(pts) - 2, 2)], white)

        if c == "O":
            stroke([[(r * cos(t * pi / 24), r * sin(t * pi / 24))
                     for r in (0.5, 0.317)] for t in range(49)])
        elif c == "S":
            def segment(a, b, q, e):
                for i in range(17):
                    t = i / 16
                    v = 1 - t
                    u, w = [v**3 * a[k] + 3 * v * v * t * b[k] + 3 * v * t * t * q[k] + t**3 * e[k]
                            for k in range(2)]
                    du, dw = [v * v * (b[k] - a[k]) + 2 * t * v * (q[k] - b[k]) + t * t * (e[k] - q[k])
                              for k in range(2)]
                    yield [(u + z * dw / hypot(du, dw), w - z * du / hypot(du, dw)) for z in (-0.093, 0.093)]

            stroke(list(segment((0.371, 0.309), (0.014, 0.51), (-0.366, 0.384), (-0.366, 0.211))))
            stroke(list(segment((-0.366, 0.211), (-0.366, -0.063), (0.372, 0.085), (0.372, -0.199))))
            stroke(list(segment((0.372, -0.199), (0.372, -0.44), (-0.101, -0.49), (-0.383, -0.284))))
        elif c == "R":
            panel(anchor - 0.454 * span, anchor - 0.256 * span, y - 0.497 * height, y + 0.5 * height, d, white)
            panel(anchor - 0.256 * span, anchor + 0.078 * span, y + 0.327 * height, y + 0.5 * height, d, white)
            stroke([[(0.078 + r * cos(t * pi / 24), 0.18 + h * sin(t * pi / 24))
                     for r, h in ((0.352, 0.32), (0.148, 0.147))] for t in range(-12, 13)])
            panel(anchor - 0.256 * span, anchor + 0.078 * span, y - 0.14 * height, y + 0.033 * height, d, white)
            stroke([[(-0.028, -0.112), (0.184, -0.112)], [(0.235, -0.497), (0.471, -0.497)]])
        else:
            sign(c, anchor, y, d, span, height, white)

    for i, char in enumerate("KREATOS"):
        centre = x + (i - 3) * size * 1.147
        lettering(char, centre, size * [0.87, 0.939, 0.814, 1.014, 0.917, 1, 0.933][i])
        if underline and not i:
            panel(centre - size * 0.442, centre + size * 0.438, y - 0.897 * height,
                  y - 0.758 * height, d, white)


with facing(*face):
    nameplate(4.731, 1.449, 0.062, 8.784, 0.811, False)
    for text, centre, y in (("MAANDAG OPEN", 1.959, 0.432), ("ZONDER AFSPRAAK", 8.455, 0.267)):
        sign(text, centre, y, 0.014, 1.897, 0.121, linen)
    wall(3.499, 6.727, 2.273, 2.775, 0.011, cherry, 0.032)
    nameplate(5.113, 2.557, 0.024, 1.879, 0.229)
    wall(11.813, 12.314, 2.332, 2.842, entry + 0.022, cherry, 0.032)
    nameplate(12.062, 2.526, entry + 0.028, 0.411, 0.059)
    sign("22", 10.316, 1.559, entry + 0.041, 0.162, 0.105, alum)
    # Omit the faces on the removable paper promotion.
    wall(9.229, 9.881, 0.915, 1.807, 0.011, linen, 0.019)
    panel(9.271, 9.84, 1.304, 1.731, 0.018, burgundy)
    nameplate(9.55, 1.524, 0.021, 0.473, 0.062)
    sign("APP", 9.55, 1.153, 0.024, 0.225, 0.119, cherry)
with facing(*side):
    wall(-4.846, -2.717, 0.986, 2.534, 0.016, cherry, 0.027)
    nameplate(-3.783, 1.565, 0.025, 1.856, 0.241)
finish("Letters")

# Dark mirrors between red station backs, with white foot cupboards,
# small bottles, metal rails and chairs on hydraulic pedestals.
def bottles(x, y, z, number):
    for i in range(number):
        h = rng.uniform(0.113, 0.202)
        w = rng.uniform(0.017, 0.028)
        u = x + 0.064 * i
        turned(u, y, z, [(0, w), (h - 0.041, w), (h - 0.019, 0.014), (h, 0.014)],
               rng.choice([white, "c4a575", bronze, linen, "c2837b", "578085"]), 7)
        turned(u, y + 0.026, z, [(0, w + 0.002), (0.054, w + 0.002)], linen, 7)


def chair(x, y, d):
    turned(x, y, d, [(0, 0.272), (0.027, 0.272), (0.064, 0.121), (0.075, 0.064), (0.384, 0.064)], alum)
    oval(x, y + 0.415, d, 0.337, 0.089, 0.336, black)
    box(x, y + 0.68, d - 0.289, 0.615, 0.422, 0.124, seal)
    for s in (-1, 1):
        box(x + s * 0.299, y + 0.55, d, 0.069, 0.253, 0.604, black)
        box(x + s * 0.299, y + 0.688, d, 0.056, 0.021, 0.586, alum)
        rod((x + s * 0.218, y + 0.374, d + 0.152), (x + s * 0.218, y + 0.169, d + 0.524), 0.017, alum)
    rod((x - 0.253, y + 0.169, d + 0.524), (x + 0.253, y + 0.169, d + 0.524), 0.021, alum)


wall(-6.641, 7.901, -0.39, 3.011, -7.068, warm, 0.161)
# Use the actual curve for both the soffit and the diagonal skirting.
# A rectangular ceiling pokes through the return above the side flag.
inside = [(-6.775, -5.977), *bend_points, xy(deep, -0.041), xy(deep, entry - 0.089),
          xy(end, entry - 0.089), (7.891, -7.058), (-6.756, -7.058)]
lid(inside, 2.792, linen)
lid([inside[0], *bend_points, (-3.877, -1.368), (-4.882, -5.984)], 0.449, warm)
skin([bend_points[-1], (-3.877, -1.368), (-4.882, -5.984)], -0.077, 0.449, bronze)
with facing(*face):
    # A shallow oak step behind the window and a lower level at the door.
    for i in range(20):
        z = -0.191 - i * 0.246
        box(4.828, 0.171, z, 10.194, 0.095, 0.244, rng.choice(["ad8c73", "b99781", "b49176"]))
    wall(-0.029, 10.028, -0.523, 0.122, -0.078, bronze, 4.758)
    # The terrace rises towards the station backs. The mat at the
    # right-hand leaf meets a shallow lip under the reception desk.
    wall(10.006, 12.723, -0.552, -0.127, entry - 0.018, "827771", 1.191)
    wall(10.006, 12.803, -0.549, 0.029, -1.451, "796956", 3.325)
    wall(10.005, 12.678, -0.474, 0.194, -2.983, "77695c", 1.579)
    box(11.436, -0.118, -0.854, 1.914, 0.013, 0.845, "48464a")
    wall(10.001, 12.799, -0.157, 2.844, -4.159, "92887a", 0.22)
    box(10.212, 0.064, -1.113, 0.306, 0.148, 1.559, bronze)
    box(10.365, -0.064, -1.162, 0.373, 0.15, 1.46, bronze)
    for x in [0.038, 3.725, 6.474, 9.794]:
        turned(x, 0.134, -0.359, [(0, 0.119), (2.686, 0.119)], linen)
    for x in [0.959, 2.448, 4.344, 5.822]:
        wall(x - 0.475, x + 0.475, 0.217, 1.994, -0.501, burgundy)
        wall(x - 0.457, x + 0.457, 0.232, 1.984, -0.482, red, 0.025)
        wall(x - 0.474, x + 0.474, 1.991, 2.027, -0.477, alum)
        chair(x, 0.216, -1.774)
        box(x, 2.649, -1.013, 0.924, 0.043, 0.19, white)
        for dx in [-0.366, 0.366]:
            rod((x + dx, 2.654, -1.013), (x + dx, 2.873, -1.013), 0.01, iron)
    for x in [1.764, 3.122, 5.075]:
        wall(x - 0.199, x + 0.199, 0.211, 0.988, -0.592, bronze)
        for i in range(4):
            box(x, 0.332 + i * 0.182, -0.572, 0.377, 0.171, 0.055, warm)
            box(x, 0.35 + i * 0.182, -0.521, 0.103, 0.023, 0.047, iron)
        bottles(x - 0.137, 0.989, -0.694, 4)
    for x in [0.303, 2.241, 4.192, 6.132, 8.106]:
        wall(x - 0.804, x + 0.802, 0.15, 2.631, -3.839, "4a4645")
        frame(x - 0.657, x + 0.657, 1.126, 2.492, -3.773, alum)
        panel(x - 0.627, x + 0.627, 1.15, 2.459, -3.787, "686c70")
        wall(x - 0.692, x + 0.693, 1.072, 1.134, -3.453, "baa280", 0.381)
        bottles(x - 0.496, 1.134, -3.611, 3)
    for x in [7.481, 8.288, 9.096]:
        with facing(x, -1.759, pi * 0.914):
            chair(0, 0.216, 0)
    wall(7.857, 9.919, 0.194, 2.411, -2.642, linen, 0.194)
    for i in range(4):
        wall(7.952, 9.802, 0.492 + i * 0.406, 0.537 + i * 0.406, -2.391, warm, 0.281)
        bottles(8.012, 0.538 + i * 0.406, -2.497, 7)
        bottles(9.079, 0.538 + i * 0.406, -2.504, 8)
    wall(11.949, 12.581, -0.152, 1.082, -1.543, linen, 1.986)
    for i in range(3):
        box(12.266, 0.248 + i * 0.313, -1.528, 0.596, 0.293, 0.036, "c9cdc9")
        box(12.273, 0.342 + i * 0.313, -1.493, 0.113, 0.014, 0.038, pewter)
    box(12.272, 1.084, -2.543, 0.701, 0.027, 2.069, white)
    bottles(11.997, 1.082, -1.816, 6)
    box(10.903, 0.449, -2.793, 1.379, 1.177, 0.66, white)
    box(10.905, 1.064, -2.796, 1.42, 0.066, 0.718, alum)
    box(11.174, 1.169, -2.818, 0.039, 0.177, 0.079, black)
    box(11.174, 1.362, -2.806, 0.381, 0.232, 0.046, black)
    box(11.174, 1.355, -2.776, 0.347, 0.188, 0.017, "43505a")
    wall(10.328, 11.401, 0.098, 0.871, -2.447, red)
    nameplate(10.877, 0.461, -2.438, 0.817, 0.103)
with facing(*side):
    wall(-5.947, -2.176, -0.137, 0.462, -0.083, warm, 1.791)
    wall(-5.956, -2.747, 0.433, 2.84, -1.657, bronze)
    wall(-5.986, -5.256, 0.442, 1.431, -0.187, linen, 0.635)
    bottles(-5.876, 1.431, -0.456, 6)
    chair(-4.753, 0.456, -0.974)
finish("Salon")

# Reuse the game's crossing and its live signal. Place only the two
# signs and the pair of cabinets against the side pane.
with facing(-8.513, -2.19, side[2]):
    turned(0, 0, 0, [(0.136, 0.045), (2.955, 0.044)], pewter)
    for s in (1, -1):
        turn = 0 if s == 1 else pi
        box(0, 2.757, s * 0.046, 1.116, 0.266, 0.02, alum)
        box(0, 2.757, s * 0.056, 1.085, 0.244, 0.013, "225498")
        sign("IJZERENWEGSTRAAT", 0, 2.758, s * 0.069, 0.975, 0.087, white, turn)
    box(0, 2.147, 0.056, 0.192, 0.213, 0.035, linen)
    frame(-0.079, 0.079, 2.056, 2.24, 0.081, red, 0.012, 0.013)
with facing(*side):
    for x, w, top in [(-6.049, 0.452, 1.713), (-5.548, 0.478, 1.507)]:
        box(x, (top + 0.251) / 2, 0.303, w, top - 0.213, 0.433, "999b9b")
        wall(x - w / 2, x + w / 2, top - 0.065, top, 0.536, "c4c6c6", 0.468)
        frame(x - w * 0.454, x + w * 0.454, 0.569, top - 0.118, 0.521, pewter, 0.009, 0.009)
        box(x + w * 0.36, 0.943, 0.531, 0.024, 0.099, 0.033, black)
    for q, z, col in [(0.121, 0.532, black), (0.094, 0.54, "e3b846")]:
        quad([(-6.049, 1.332 + q, z), (-6.049 - q, 1.332 - q, z), (-6.049 + q, 1.332 - q, z)], col)
    sign("!", -6.049, 1.304, 0.553, 0.027, 0.081, iron)
with facing(-5.426, 1.973, tilt):
    turned(0, 0, 0, [(-0.02, 0.044), (3.024, 0.044)], pewter)
    for y, msg, w, tone, ink in [(2.328, "Andere richtingen", 1.614, "2368a1", white),
                                 (2.644, "Centrum", 1.614, linen, iron)]:
        for i, col in enumerate([alum, white, tone]):
            a, h, z = w / 2 - 0.017 * i, 0.153 - 0.015 * i, 0.071 + i * 0.006
            quad([(-a, y - h, z), (a - 0.169, y - h, z), (a, y, z),
                  (a - 0.169, y + h, z), (-a, y + h, z)], col)
        sign(msg, -0.084, y, 0.094, 1.243 if ink == white else 0.892, 0.138, ink)
    box(0, 2.954, 0.059, 0.47, 0.267, 0.022, white)
    panel(-0.217, 0.217, 2.834, 3.074, 0.079, "21598b")
    sign("N2", 0, 2.957, 0.089, 0.319, 0.173, white)
finish("Signs")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Kreatos.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
