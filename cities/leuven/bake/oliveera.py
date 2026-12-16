"""Gezusters Grégoirestraat 13–19, Kessel-Lo.

blender -b --factory-startup --python cities/leuven/bake/oliveera.py

Local x runs southeast from the original pin. Positive depth faces the road.
"""

import sys
from itertools import pairwise
from math import ceil, cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, save, sign, turned

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(285)
clay = "7c5046"
grey = "69686a"
slate = "55585e"
seam = "35383a"
zinc = "a5a9ae"
steel = "83878b"
sash = "86898c"
chalk = "faf8ec"
white = "e2e4e6"
dark = "343238"
lead = "64676a"


def finish(name):
    save("Oliveera_" + name)


def face(v, c):
    add(v, [tuple(range(len(v)))], c)


def slab(a, b, lo, hi, d, t, c):
    box((a + b) * 0.5, (lo + hi) * 0.5, d - t * 0.5, b - a, hi - lo, t, c)


def poly(v, r, c):
    for a, b in pairwise(v):
        rod(a, b, r, c, 6)


def level(x, d):
    # Bilinear interpolation of terrain samples in millimetres.
    a, b = min(19.999, max(0, (x + 20) / 2)), min(14.999, max(0, (d + 16) / 2))
    u, v = int(a), int(b)

    def row(j):
        return levels[j][u] * (1 - a + u) + levels[j][u + 1] * (a - u)

    return (row(v) * (1 - b + v) + row(v + 1) * (b - v)) * 0.001


# fmt: off
levels = (
    (-1014, -935, -855, -780, -709, -638, -567, -496, -425, -354, -282, -211, -140, -69, 2, 73, 144, 215, 286, 349, 402),
    (-987, -907, -828, -748, -673, -602, -531, -460, -389, -318, -246, -175, -104, -33, 38, 109, 180, 251, 314, 368, 422),
    (-959, -880, -800, -721, -641, -566, -495, -424, -353, -281, -210, -139, -68, 3, 74, 145, 216, 279, 333, 387, 441),
    (-932, -852, -773, -693, -614, -534, -459, -388, -317, -245, -174, -103, -32, 39, 110, 181, 244, 298, 352, 406, 460),
    (-904, -825, -745, -666, -586, -507, -427, -352, -281, -209, -138, -67, 4, 75, 146, 210, 264, 318, 372, 425, 479),
    (-877, -797, -718, -638, -559, -480, -400, -321, -244, -173, -102, -31, 40, 111, 175, 229, 283, 337, 391, 445, 499),
    (-849, -770, -690, -611, -532, -452, -373, -293, -214, -137, -66, 5, 76, 140, 194, 248, 302, 356, 410, 464, 518),
    (-822, -743, -663, -584, -504, -425, -345, -266, -186, -107, -30, 41, 106, 160, 214, 267, 321, 375, 429, 483, 537),
    (-795, -715, -636, -556, -477, -397, -318, -238, -159, -79, 0, 71, 125, 179, 233, 287, 341, 395, 449, 503, 557),
    (-792, -713, -634, -555, -476, -396, -317, -238, -159, -80, 0, 79, 150, 204, 258, 312, 366, 420, 474, 528, 582),
    (-793, -714, -635, -556, -476, -397, -318, -239, -160, -80, -1, 78, 157, 229, 283, 337, 391, 445, 499, 553, 607),
    (-794, -715, -636, -556, -477, -398, -319, -240, -160, -81, -2, 77, 156, 236, 308, 362, 416, 470, 524, 578, 632),
    (-795, -716, -636, -557, -478, -399, -320, -240, -161, -82, -3, 76, 156, 235, 314, 387, 441, 495, 549, 603, 657),
    (-796, -716, -637, -558, -479, -400, -320, -241, -162, -83, -4, 76, 155, 234, 313, 392, 465, 519, 573, 627, 681),
    (-796, -717, -638, -559, -480, -400, -321, -242, -163, -84, -4, 75, 154, 233, 312, 391, 471, 544, 598, 652, 706),
    (-797, -718, -639, -560, -480, -401, -322, -243, -164, -84, -5, 74, 153, 232, 311, 391, 470, 549, 623, 677, 731),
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


# The lower pair shares one projecting, dark brick volume. In the next
# pair this same brick runs across the entire ground floor.
def panels(start, end, lo, hi, d, c, holes):
    for x, w, y, h in holes:
        a, b = x - w * 0.5, x + w * 0.5
        slab(start, a, lo, hi, d, 0.34, c)
        slab(a, b, lo, y, d, 0.34, c)
        slab(a, b, h, hi, d, 0.34, c)
        start = b
    slab(start, end, lo, hi, d, 0.34, c)


join = 4.02
door = 2.062
gable = -3.294
left = -10.42
right = 18.136
rear = -15.731
drive = -1.74
sill = 0.104
entry = -2.216
north = -2.345
next_d = -1.896
lower_edge = 5.443
higher_edge = 5.83
porch = 2.986
upper_left = [(-5.09, 1.128, 3.015, 5.064), (-1.552, 1.128, 3.015, 5.064)]
upper_right = [
    (5.805, 1.136, 3.942, 5.373),
    (9.285, 1.118, 3.359, 5.361),
    (12.861, 1.112, 3.359, 5.361),
    (16.474, 1.111, 3.942, 5.373),
]
panels(left, -7.067, -0.993, 2.911, north, clay, [(-8.593, 1.023, -0.231, 2.033)])
panels(left, -7.067, 2.911, lower_edge, north, clay, [(-8.604, 1.061, 3.722, 5.139)])
panels(0.502, join, -0.723, 2.931, entry, clay, [(door, 1.094, sill, 2.334)])
panels(0.502, join, 2.931, lower_edge, entry, clay, [(2.054, 1.093, 3.868, 5.142)])
panels(-7.09, 0.508, -0.927, porch, drive, grey, [(gable, 5.932, -0.144, 2.337)])
panels(-7.09, 0.508, porch, 6.071, drive, grey, upper_left)
for x in (-7.067, 0.501):
    box(x, 2.528, -2.16, 0.098, 7.063, 0.828, grey)
    box(x, 5.731, -2.475, 0.087, 0.638, 0.923, grey)
slab(-7.08, 0.508, 5.395, 6.067, -2.929, 0.142, grey)
panels(
    join,
    right,
    -0.719,
    3.064,
    next_d,
    grey,
    [(5.806, 1.66, 0.251, 2.587), (11.041, 5.957, 0.39, 2.685), (16.474, 1.641, 0.609, 2.862)],
)
panels(join, right, 3.064, higher_edge, -2.428, clay, upper_right)
slab(left, join, -1.082, lower_edge, rear + 0.267, 0.267, clay)
slab(join, right, -1.082, higher_edge, rear + 0.267, 0.267, clay)
finish("Brick")

# On the return the two horizontal world coordinates almost cancel.
# Project the mortar courses along a single axis.
for l, r, y, depth in [(left, join, lower_edge, -2.315), (join, right, higher_edge, -2.427)]:
    box(l + 0.132, y * 0.5 - 0.512, (rear + depth) * 0.5, 0.264, y + 1.024, depth - rear, clay)
    box(r - 0.132, y * 0.5 - 0.512, (rear + depth) * 0.5, 0.264, y + 1.024, depth - rear, clay)
for u, h in [(join, 8.963), (right, 8.963)]:
    face([(u, 5.384, -2.425), (u, h, -9.041), (u, 5.384, rear)], clay)
# Turn the party wall under the short open ends of the projections.
box(4.024, 1.231, -2.27, 0.193, 3.63, 0.744, grey)
box(18.038, 1.231, -2.266, 0.201, 3.623, 0.739, grey)
finish("Diagonal")

# Main roof ridges run parallel to the street, hipped beside the garden.
edge = -1.951
ridge = -9.041
end = -16.054
a, b, c, d = (left - 0.289, 5.51, edge), (join, 5.51, edge), (join, 5.51, end), (left - 0.289, 5.51, end)
p, q = (-4.537, 8.592, ridge), (join, 8.592, ridge)
for points in [[a, b, q, p], [b, c, q], [c, d, p, q], [d, a, p]]:
    face(points, slate)
for point in (a, d, q):
    rod(p, point, 0.081, "61646a", 9)
for i in range(1, 21):
    t = i / 21
    u = a[0] + t * (p[0] - a[0])
    y = 5.51 + t * 3.082
    z = edge + (ridge - edge) * t
    rod((u, y, z), (join, y, z), 0.015, lead, 6)
    rod((u, y, z), (u, y, end + (ridge - end) * t), 0.016, lead, 6)
for x in (join, right):
    poly([(x, 5.898, edge), (x, 8.963, ridge), (x, 5.898, end)], 0.083, slate)
for start in (edge, end):
    face([(join, 5.898, start), (right, 5.898, start), (right, 8.963, ridge), (join, 8.963, ridge)], "696b70")
rod((join, 8.997, ridge), (right, 8.997, ridge), 0.08, lead, 9)
for i in range(1, 21):
    t = i / 21
    z = edge + (ridge - edge) * t
    y = 5.91 + t * 3.065
    rod((join, y, z), (right, y, z), 0.016, "76777a", 6)
finish("Tile")


def flashing(x, w, z, t, y, colour):
    def pt(x, d):
        return (x, 5.912 + (edge - d) * 3.065 / (edge - ridge) + y, d)

    face(
        [pt(x - w / 2, z - t / 2), pt(x + w / 2, z - t / 2), pt(x + w / 2, z + t / 2), pt(x - w / 2, z + t / 2)],
        colour,
    )


for w, t, y, c in [(1.168, 1.467, 0.037, seam), (1.034, 1.349, 0.05, zinc), (0.941, 1.189, 0.057, "7f98b2")]:
    flashing(6.175, w, -4.839, t, y, c)
for a, b, h, d in [
    (left - 0.216, join, 5.435, edge),
    (join, right, 5.831, edge),
    (join, right, 3.073, next_d),
    (-7.152, 0.55, 6.085, drive),
]:
    box((a + b) / 2, h - 0.029, d - 0.269, b - a, 0.139, 0.564, zinc)
    box((a + b) / 2, h - 0.109, d - 0.211, b - a, 0.024, 0.437, white)
    rod((a, h + 0.024, d + 0.026), (b, h + 0.024, d + 0.026), 0.053, steel)
    rod((a, h + 0.067, d + 0.06), (b, h + 0.067, d + 0.06), 0.018, white)
for x, h, d in [(left + 0.099, 5.461, north), (3.895, 5.455, entry), (4.18, 5.854, next_d), (17.927, 5.873, next_d)]:
    base = level(x, d)
    poly([(x, base, d + 0.097), (x, h - 0.333, d + 0.097), (x, h - 0.149, edge), (x, h, edge)], 0.053, steel)
    turned(x, base, d + 0.097, [(0, 0.069), (0.468, 0.069), (0.493, 0.062)], lead)
    for y in [1.029, 2.856, 4.918]:
        turned(x, y, d + 0.097, [(0, 0.068), (0.031, 0.068)], "d8d8d6")
        box(x, y + 0.017, d, 0.044, 0.031, 0.157, steel)
box(gable, 4.169, drive + 0.009, 0.012, 3.631, 0.019, seam)
finish("Eaves")


# Garage panels turn inwards at the sides. The bottom-mounted square
# vents are paired on the wide shared seam below two small air grilles.
def garages(x, d, w, bottom, h):
    slab(x - w / 2, x + w / 2, bottom, h, d - 0.145, 0.073, seam)
    slab(x - 0.544, x + 0.544, bottom, h - 0.018, d - 0.071, 0.145, "c5c6c7")
    for sign_x in (-1, 1):
        a, b = sorted((x + sign_x * 0.569, x + sign_x * (w / 2 - 0.033)))
        for j in range(5):
            y = bottom + j * (h - bottom - 0.018) / 5
            slab(a, b, y + 0.009, y + (h - bottom - 0.019) / 5, d - 0.089, 0.081, "c1c3c6" if j % 2 else "bfc3c8")
            slab(a, b, y + 0.003, y + 0.011, d - 0.084, 0.042, "9a9da0")
        u = x + 0.266 * sign_x
        box(u, bottom + 0.291, d - 0.036, 0.233, 0.236, 0.102, sash)
        box(u, bottom + 0.287, d + 0.012, 0.182, 0.183, 0.034, lead)
        for j in range(7):
            box(u, bottom + 0.218 + j * 0.023, d + 0.029, 0.168, 0.013, 0.009, zinc)
        box(u, h + 0.263, d + 0.014, 0.211, 0.218, 0.048, dark)
        for j in range(4):
            box(u - 0.071 + j * 0.047, h + 0.263, d + 0.041, 0.014, 0.206, 0.014, steel)
    slab(x - w * 0.5, x + w * 0.5, h - 0.038, h + 0.012, d + 0.016, 0.191, steel)
    slab(x - w * 0.5, x + w * 0.5, bottom - 0.191, bottom + 0.028, d - 0.056, 0.217, lead)


garages(gable, drive, 5.932, -0.144, 2.337)
garages(11.041, next_d, 5.957, 0.39, 2.685)
finish("Garages")


# Pale translucent panels, curtain folds and slim white frames.
def window(x, w, lo, hi, d, folds=False):
    a = x - w * 0.5

    def inlay(t, gap, c):
        slab(a + gap, a + w - gap, lo + gap, hi - gap, d - t, 0.045, c)

    inlay(0.152, 0, seam)
    inlay(0.112, 0.024, sash)
    inlay(0.078, 0.074, "7e8d9f")
    slab(a + 0.086, a + w - 0.086, lo + 0.079, lo + (hi - lo) * 0.438, d - 0.068, 0.018, "7d8791")
    if folds:
        for j in range(11):
            box(
                a + 0.118 + j * (w - 0.226) * 0.1,
                (lo + hi) * 0.5,
                d - 0.057,
                (w - 0.187) / 11.5,
                hi - lo - 0.172,
                0.016,
                "abb7c4" if j % 2 else "a2adbc",
            )
    box(x, lo + 0.064, d - 0.052, w - 0.074, 0.047, 0.052, steel)
    box(x, lo - 0.019, d + 0.008, w + 0.082, 0.058, 0.298, zinc)
    box(x, hi - 0.067, d - 0.041, w - 0.016, 0.117, 0.047, lead)
    box(x, hi + 0.011, d + 0.004, w + 0.077, 0.037, 0.119, seam)


for h in upper_left:
    window(*h, drive, folds=h[0] > -4)
for h in upper_right:
    window(*h, -2.428, folds=h[0] > 11)
window(2.054, 1.093, 3.868, 5.142, entry)
window(-8.593, 1.023, -0.231, 2.033, north, True)
window(-8.604, 1.061, 3.722, 5.139, north)
finish("Windows")

rails = [(-5.09, drive, 3.06), (-1.552, drive, 3.06), (9.285, -2.428, 3.396), (12.861, -2.428, 3.396)]
for x, d, y in rails:
    for side in (-1, 1):
        u = x + side * 0.624
        for k in (0.097, 0.896):
            box(u, y + k, d + 0.019, 0.094, 0.093, 0.042, zinc)
            rod((u, y + k, d + 0.02), (u, y + k, d + 0.194), 0.014, steel)
        rod((u, y + 0.055, d + 0.194), (u, y + 0.952, d + 0.194), 0.021, "d6d9d9")
    for k in (0.067, 0.489, 0.937):
        rod((x - 0.682, y + k, d + 0.194), (x + 0.682, y + k, d + 0.194), 0.023, "e2e3e1")
finish("Rails")
for x, d, y in rails:
    slab(x - 0.602, x + 0.602, y + 0.092, y + 0.916, d + 0.171, 0.013, "9ab5bd")
finish("Screen")


# The entrance to 15 has three frosted panes, a tall pull on the
# left and a small wall light centred on the two-line nameplate.
def pull(u, y, d):
    for h in (y - 0.142, y + 0.142):
        box(u, h, d - 0.012, 0.038, 0.061, 0.055, lead)
        rod((u, h, d), (u, h, d + 0.111), 0.014, zinc)
    rod((u, y - 0.219, d + 0.109), (u, y + 0.219, d + 0.109), 0.016, white, 10)


slab(1.515, 2.609, sill, 2.334, entry - 0.207, 0.092, seam)
slab(1.548, 2.576, sill + 0.016, 2.312, entry - 0.134, 0.081, steel)
for j in range(3):
    lo = sill + 0.089 + j * 0.697
    for gap, d, c in [(0, 0.106, "545f67"), (0.014, 0.092, "8a979f"), (0.041, 0.086, "98a1aa")]:
        slab(1.628 + gap, 2.506 - gap, lo + gap, lo + 0.606 - gap, entry - d, 0.037, c)
    box(door, lo + 0.029, entry - 0.081, 0.831, 0.012, 0.021, zinc)
    box(door, lo + 0.569, entry - 0.084, 0.825, 0.021, 0.022, "adb6bc")
for x in (1.561, 2.563):
    box(x, 1.233, entry - 0.094, 0.064, 2.142, 0.091, sash)
pull(1.632, 1.189, entry - 0.075)
box(2.539, 1.103, entry - 0.036, 0.028, 0.058, 0.019, lead)
box(2.539, 1.106, entry - 0.021, 0.017, 0.032, 0.019, dark)
box(door, sill - 0.022, entry + 0.016, 1.189, 0.081, 0.303, "b5b2aa")
box(door, sill + 0.029, entry - 0.028, 1.066, 0.022, 0.207, zinc)
box(door, sill + 0.003, entry + 0.222, 1.161, 0.067, 0.175, "afa9a7")
box(door, 0.111, entry + 0.478, 0.774, 0.031, 0.366, "464548")
for j in range(20):
    box(1.717 + j * 0.036, 0.129, entry + 0.478, 0.022, 0.006, 0.328, "605e57")
u = 2.911
box(u, 2.138, entry + 0.043, 0.083, 0.162, 0.109, slate)
turned(u, 2.015, entry + 0.167, [(0, 0.079), (0.018, 0.079), (0.047, 0.069), (0.186, 0.029), (0.211, 0.026)], "73767e")
turned(u, 2.012, entry + 0.167, [(0, 0.067), (0.012, 0.067)], white)
box(u, 1.219, entry + 0.022, 0.093, 0.069, 0.056, "292b32")
rod((u, 1.219, entry + 0.052), (u, 1.219, entry + 0.064), 0.016, white)
for x, y, hi, side in [(5.806, 0.251, 2.587, -1), (16.474, 0.609, 2.862, 1)]:
    w = 1.635
    slab(x - w / 2, x + w / 2, y, hi, next_d - 0.212, 0.067, seam)
    slab(x - 0.789, x + 0.789, y + 0.041, hi - 0.039, next_d - 0.149, 0.077, zinc)
    a, b = sorted((x + side * 0.738, x + side * 0.263))
    slab(a, b, y + 0.078, hi - 0.084, next_d - 0.084, 0.087, "768891")
    a, b = sorted((x - side * 0.731, x + side * 0.217))
    slab(a, b, y + 0.078, hi - 0.084, next_d - 0.095, 0.086, "c0c6ce")
    pull(x + side * 0.176, y + 1.106, next_d - 0.091)
    box(x, y - 0.027, next_d + 0.061, w + 0.053, 0.107, 0.476, "b6b5b5")
    box(x, y - 0.106, next_d + 0.299, w + 0.053, 0.087, 0.148, "918c89")
    rod((x - side * 1.193, hi - 0.128, next_d + 0.014), (x - side * 1.193, hi - 0.128, next_d + 0.172), 0.062, steel)
    rod((x - side * 1.193, hi - 0.128, next_d + 0.172), (x - side * 1.193, hi - 0.128, next_d + 0.203), 0.064, white)
finish("Porch")

# A small light plate with narrow capitals above sloping script.
# Letterforms are drawn here, without any imported artwork.
plaque = 2.911
box(plaque, 1.647, entry + 0.019, 0.434, 0.328, 0.039, lead)
box(plaque, 1.647, entry + 0.044, 0.415, 0.314, 0.024, "f8f6f3")
for i in (-1, 1):
    for j in (-1, 1):
        a, b = plaque + i * 0.189, 1.647 + j * 0.137
        rod((a, b, entry + 0.054), (a, b, entry + 0.062), 0.004, zinc)
for du in (0, 0.001):
    sign("OLIVEERA", plaque + du, 1.709, entry + 0.058 + du, 0.226, 0.036, "292b32")

# Local letter widths and strokes in units of one capital height.
letters = {
    "W": (1.22, [[(0, 0.96), (0.13, 1.04), (0.24, 0.02), (0.59, 0.87), (0.724, 0.039), (1.169, 1.026)]]),
    "h": (
        0.62,
        [
            [
                (0, 0.01),
                (0.052, 1.017),
                (0.11, 1.04),
                (0.141, 0.897),
                (0.046, 0.452),
                (0.017, 0.041),
                (0.258, 0.496),
                (0.391, 0.543),
                (0.431, 0.05),
                (0.557, 0.017),
                (0.667, 0.15),
            ]
        ],
    ),
    "i": (0.36, [[(0.019, 0.518), (0.022, 0.082), (0.098, 0.014), (0.34, 0.199)], [(0.016, 0.826), (0.04, 0.788)]]),
    "t": (0.54, [[(0.207, 0.928), (0.166, 0.089), (0.251, 0.012), (0.558, 0.167)], [(0, 0.562), (0.481, 0.594)]]),
    "e": (
        0.65,
        [
            [
                (0, 0.233),
                (0.349, 0.273),
                (0.466, 0.43),
                (0.381, 0.549),
                (0.128, 0.477),
                (0.054, 0.278),
                (0.078, 0.132),
                (0.235, 0.009),
                (0.389, 0.01),
                (0.623, 0.163),
            ]
        ],
    ),
    "C": (
        1.1,
        [
            [
                (0.926, 0.713),
                (0.961, 0.931),
                (0.873, 1.016),
                (0.578, 1.021),
                (0.172, 0.82),
                (0.036, 0.488),
                (0.092, 0.224),
                (0.264, 0.041),
                (0.503, 0.005),
                (0.761, 0.089),
                (0.978, 0.331),
            ]
        ],
    ),
    "o": (
        0.687,
        [
            [
                (0.444, 0.521),
                (0.212, 0.513),
                (0.043, 0.302),
                (0.056, 0.136),
                (0.159, 0.019),
                (0.318, 0.01),
                (0.484, 0.14),
                (0.513, 0.383),
                (0.408, 0.527),
                (0.322, 0.524),
                (0.492, 0.414),
                (0.712, 0.426),
            ]
        ],
    ),
    "u": (
        0.726,
        [
            [
                (0, 0.507),
                (0.041, 0.138),
                (0.109, 0.015),
                (0.297, 0.054),
                (0.456, 0.503),
                (0.457, 0.126),
                (0.512, 0.014),
                (0.718, 0.117),
            ]
        ],
    ),
    "r": (
        0.597,
        [
            [
                (0.019, 0.01),
                (0.045, 0.569),
                (0.075, 0.261),
                (0.169, 0.429),
                (0.291, 0.542),
                (0.432, 0.513),
                (0.508, 0.431),
            ]
        ],
    ),
    " ": (0.521, []),
}
line = "White Couture"
a = -0.5 * sum(letters[c][0] for c in line)
for ch in line:
    span, strokes = letters[ch]
    for stroke in strokes:
        coords = [(plaque + (a + u + 0.205 * y) * 0.0371, 1.568 + 0.053 * y, entry + 0.061) for u, y in stroke]
        # Wide two-sided strokes keep the script legible at arm's length.
        for (x, y, z), (u, v, d) in pairwise(coords):
            length = ((u - x) ** 2 + (v - y) ** 2) ** 0.5
            dx, dy = (v - y) * 0.00186 / length, (x - u) * 0.00186 / length
            face([(x + dx, y + dy, z), (x - dx, y - dy, z), (u - dx, v - dy, d), (u + dx, v + dy, d)], "3a383d")
    a += span
finish("Plaque")

# Four compact letterboxes. The number sits on the plate and the
# street-facing opening runs across the top of the case.
for u, n in [(-6.548, "13"), (3.121, "15"), (5.466, "17"), (16.364, "19")]:
    y = level(u, 2.887)
    d = 2.887
    for k in (-1, 1):
        box(u + 0.166 * k, y + 0.514, d, 0.052, 1.048, 0.349, "bebebd")
    box(u, y + 1.036, d, 0.387, 0.057, 0.351, "d5d4ce")
    box(u, y + 0.762, d, 0.324, 0.492, 0.331, "7f8587")
    box(u, y + 0.966, d + 0.169, 0.307, 0.063, 0.024, "303235")
    box(u, y + 0.718, d + 0.174, 0.189, 0.081, 0.025, "cccbca")
    sign(n, u - 0.029, y + 0.72, d + 0.191, 0.071, 0.052, dark)
    rod((u + 0.066, y + 0.718, d + 0.182), (u + 0.066, y + 0.718, d + 0.197), 0.011, steel)
finish("Boxes")


# The paved strip follows the rising street. Darker setts lie between
# the walking strip and carriageway. Keep them out of the flowerbeds.
def blocks(a, b, lo, hi, w, t, cols, base=0.038, stagger=False):
    m, n = ceil((b - a) / w), ceil((hi - lo) / t)
    for j in range(n):
        d = lo + j * (hi - lo) / n
        for i in range(-1 if stagger else 0, m):
            x = a + (i + (0.5 if j % 2 and stagger else 0)) * (b - a) / m
            if x + (b - a) / m < a + 0.018:
                continue
            paving(
                max(x, a),
                min(b, x + (b - a) / m - 0.011),
                d,
                d + (hi - lo) / n - 0.009,
                rng.choice(cols),
                base + rng.random() * 0.003,
            )


paving(-14.647, 18.061, 3.226, 6.771, "635f59", 0.026, 0.004)
blocks(-14.617, 18.031, 3.297, 4.963, 0.329, 0.367, ["aa9e94", "a69887", "a39b92", "b8aea6"], 0.039)
paving(-14.61, 18.04, 4.948, 5.073, "767477", 0.044)
blocks(-14.607, 18.017, 5.077, 6.714, 0.235, 0.215, ["908880", "9c9486", "988d7e", "aa9f87", "9c9585"], 0.037, True)
paving(-14.607, 18.027, 6.716, 6.831, "776f69", 0.044, 0.004)
for x in (-7.81, 7.23):
    paving(x - 0.224, x + 0.224, 6.438, 6.837, "605f5d", 0.063)
    for i in range(10):
        u = x - 0.197 + 0.041 * i
        paving(u, u + 0.023, 6.472, 6.821, "383735", 0.067)

# Pavers to the garage doors, with a central drain and a thin strip
# of aggregate. The entrance path on the right is finer and lighter.
for a, b, d in [(-6.323, -0.289, drive), (8.031, 14.078, next_d)]:
    mid = (a + b) * 0.5
    paving(a, b, d - 0.059, 3.292, "776f67")
    blocks(a, b, d - 0.059, 3.284, 0.284, 0.297, ["aba69d", "aba79a", "a19892", "a39c96"], 0.036, True)
    paving(mid - 0.322, mid + 0.314, d - 0.068, 3.291, "5f5c59", 0.044)
    paving(mid - 0.159, mid + 0.166, d - 0.064, 3.279, "838183", 0.049)
    for j in range(79):
        x = mid + rng.uniform(-0.135, 0.135)
        v = rng.uniform(d + 0.067, 3.264)
        box(x, level(x, v) + 0.054, v, 0.034, 0.014, 0.029, rng.choice(["b9b7b2", "514d49", "989484"]))
for a, b, d in [(-9.221, -7.926, north), (1.398, 2.733, entry), (5.096, 6.482, next_d), (15.783, 17.177, next_d)]:
    paving(a, b, d - 0.014, 3.292, "847764", 0.029)
    blocks(a, b, d, 3.283, 0.281, 0.246, ["beb8a3", "b7af9b", "b4ae9e", "aba692"], 0.039, True)
    for x in (a, b):
        paving(x - 0.023, x + 0.024, d, 3.25, "999188", 0.047)
finish("Forecourt")

for a, b, d in [
    (-14.479, -9.214, north),
    (-7.93, -6.315, north),
    (-0.302, 1.395, drive),
    (2.711, 5.097, entry),
    (6.472, 8.018, next_d),
    (14.059, 15.791, next_d),
    (17.176, 18.039, next_d),
]:
    paving(a, b, d, 3.267, "82865b", 0.036)
paving(-14.467, -10.318, -15.82, -2.337, "798146", 0.029)
for a, b, d in [(-10.799, -6.711, 1.149), (-0.111, 1.372, 0.234), (2.769, 4.154, -1.898), (9.801, 10.837, 0.43)]:
    paving(a, b, d, 3.201, "705443", 0.047)
finish("Beds")

# Fine springy canes emerging from the narrow bed on the left of
# the entrance. Small leaves cluster at the tips.
shoots = []
for j in range(11):
    t = j * 2.39
    x = 0.819 + 0.102 * cos(t)
    z = -1.876 + 0.207 * sin(t)
    y = rng.uniform(1.51, 2.793)
    top = (x + 0.36 * cos(t), y, z + 0.269 * sin(t))
    poly(
        [
            (x, -0.06, z),
            (x + 0.065 * cos(t), 0.648, z + 0.085 * sin(t)),
            (x + 0.223 * cos(t), y * 0.748, z + 0.166 * sin(t)),
            top,
        ],
        0.013,
        "795d48",
    )
    for k in range(4):
        a, b, d = x + 0.167 * cos(t), y * rng.uniform(0.518, 0.972), z + 0.23 * sin(t)
        tip = (a + rng.uniform(-0.127, 0.247), b + 0.303, d + rng.uniform(-0.107, 0.145))
        rod((a, b, d), tip, 0.006, "77664d", 5)
        shoots.append(tip)
finish("Stems")

leaves = ["708144", "7b8b4e", "65733f", "546639", "737942", "849455"]


def blade(a, b, d, r, h, c):
    angle = rng.random() * 6.283
    x, z = r * cos(angle), r * sin(angle)
    face(
        [
            (a - x, b, d - z),
            (a + z * 0.44, b + h * 0.68, d - x * 0.44),
            (a + x, b + h, d + z),
            (a - z * 0.55, b + h * 0.46, d + x * 0.55),
        ],
        c,
    )


for x, y, d in shoots:
    for j in range(14):
        blade(
            x + rng.uniform(-0.105, 0.105),
            y + rng.uniform(-0.174, 0.043),
            d + rng.uniform(-0.095, 0.095),
            0.071,
            0.068,
            rng.choice(leaves),
        )


def bush(x, d, w, h, b, n, cols):
    y = level(x, d)
    oval(x, y + h * 0.343, d, w, h * 0.66, b, rng.choice(cols), 9)
    for j in range(n):
        angle = j * 2.389
        t = rng.uniform(-0.22, 0.984)
        r = (1 - t * t) ** 0.5
        a = x + cos(angle) * w * r * 0.968
        z = d + sin(angle) * b * r * 0.967
        blade(a, y + (0.339 + t * 0.627) * h, z, 0.091, 0.145, rng.choice(cols))


for j in range(7):
    x = -10.371 + j * 0.506
    bush(x, 2.517, 0.438, 0.502, 0.622, 85, ["758069", "656744", "808359", "79785b"])
    for k in range(31):
        a = x + rng.uniform(-0.33, 0.327)
        d = 2.544 + rng.uniform(-0.387, 0.396)
        y = level(a, d) + 0.419
        face(
            [
                (a - 0.012, y - 0.285, d),
                (a + 0.009, y - 0.285, d + 0.013),
                (a + 0.004, y + 0.016, d),
                (a - 0.004, y, d - 0.004),
            ],
            "6f755d",
        )
        blade(a, y, d, 0.028, rng.uniform(0.121, 0.245), rng.choice(["948aa4", "a39bb3", "9d939a"]))

for x, d, w, h, t in [
    (-10.166, 0.149, 0.654, 0.61, 1.176),
    (-11.319, 1.833, 1.032, 0.878, 0.876),
    (-12.259, 0.804, 1.288, 0.644, 0.749),
    (-7.279, 0.681, 0.483, 0.548, 0.934),
    (-0.012, 2.641, 0.512, 0.377, 0.481),
    (0.562, 2.693, 0.677, 0.456, 0.471),
    (0.347, 0.222, 0.816, 0.412, 0.559),
    (3.511, -1.107, 0.641, 0.971, 0.778),
    (3.69, -0.209, 0.518, 0.823, 0.717),
    (3.364, 1.154, 0.455, 0.54, 1.266),
    (3.611, 2.508, 0.437, 0.327, 0.614),
    (10.303, 1.818, 0.46, 0.441, 1.367),
]:
    bush(x, d, w, h, t, 126, leaves)

# Pink coneflowers and red annuals between the shrubs.
for origin, depth, colour in [(3.381, 0.918, "d885a2"), (0.728, 1.422, "c45a56")]:
    for j in range(24):
        x = origin + rng.uniform(-0.353, 0.391)
        d = depth + rng.uniform(-0.571, 0.713)
        y = level(x, d)
        h = rng.uniform(0.552, 0.776) if origin > 2 else rng.uniform(0.329, 0.492)
        rod((x, y, d), (x, y + h, d), 0.009, "627741", 5)
        for k in range(6):
            blade(x, y + 0.122 + k * 0.041, d, 0.107, 0.173, rng.choice(leaves))
        for k in range(7):
            t = 2 * pi * k / 7
            a, b = 0.062 * cos(t), 0.062 * sin(t)
            face(
                [
                    (x, y + h, d),
                    (x + a * 0.61 - b * 0.38, y + h - 0.018, d + b * 0.61 + a * 0.38),
                    (x + a, y + h - 0.032, d + b),
                    (x + a * 0.61 + b * 0.38, y + h - 0.018, d + b * 0.61 - a * 0.38),
                ],
                colour,
            )
        oval(x, y + h, d, 0.027, 0.023, 0.027, "a67439", 5)
# Tufts in the narrow lawn strips, thicker at the foot of the house.
for a, b, d in [
    (-14.462, -10.51, -4.635),
    (-9.994, -9.244, -1.944),
    (-7.878, -6.381, -2.116),
    (-0.231, 1.337, -1.588),
    (2.841, 4.987, -1.497),
    (6.522, 7.939, -1.748),
    (14.107, 15.724, -1.721),
    (17.212, 17.956, -1.413),
]:
    for j in range(ceil((b - a) * 67)):
        u = rng.uniform(a, b)
        z = rng.uniform(d, 3.126)
        y = level(u, z) + 0.034
        for k in range(4):
            blade(
                u + 0.067 * cos(k * 2.39),
                y,
                z + 0.046 * sin(k * 2.39),
                0.035,
                rng.uniform(0.034, 0.091),
                rng.choice(["6d733c", "696c40", "80814e", "848c47"]),
            )
finish("Privet")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Oliveera.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
