"""Café Groenveld, its meeting hall and the return along Tervuursesteenweg.
blender -b --factory-startup --python cities/leuven/bake/groenveld.py
"""

import sys
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
chalk, cream, stucco = "f1efdf", "e6decb", "e8e4d7"
stone, seam, shade, lintel = "c9b9a2", "a99982", "635849", "baab97"
black, iron, lead, pewter = "242528", "373637", "555451", "918e85"
pine, green, jade = "173634", "1f4542", "33645c"
red, darkred, gold = "ac302f", "772523", "ddb46f"
slate, ink, ash = "60707a", "242d2b", "8c9692"
door = 1.418
corner = ((6.75, 0), (8.01, -1.15))
side = (corner[1], (8.8, -13.24))


def align(start, face):
    (x, z), (q, d) = face
    move(start, x, 0, z, atan2(z - d, q - x))


def core(x1, x2, base, top, z, d, c):
    box((x1 + x2) / 2, (top + base) / 2, z, x2 - x1, top - base, d, c)


def frame(x, y, z, w, h, t, d, c):
    for k in [-1, 1]:
        box(x + k * (w - t) / 2, y, z, t, h, d, c)
        box(x, y + k * (h - t) / 2, z, w - 2 * t, t, d, c)


def plane(points, c):
    add(points, [tuple(range(len(points)))], c)


def stroke(points, depth, r, c):
    for (x, y), (q, h) in pairwise(points):
        rod((x, y, depth), (q, h, depth), r, c, 6)


def ring(x, y, z, rx, ry, r, c):
    stroke([(x + rx * cos(i * pi / 12), y + ry * sin(i * pi / 12)) for i in range(25)], z, r, c)


def lamp(x, y):
    # The wall lights are suspended from little scrolls below the canopy.
    rod((x, y + 0.216, 0.026), (x, y + 0.216, 0.257), 0.024, iron)
    ring(x, y + 0.166, 0.252, 0.047, 0.056, 0.009, black)
    turned(
        x,
        y,
        0.252,
        [(-0.183, 0.084), (-0.143, 0.071), (0.024, 0.093), (0.04, 0.137), (0.123, 0.038), (0.146, 0.016)],
        iron,
        6,
    )
    box(x, y - 0.054, 0.327, 0.105, 0.114, 0.023, "cdb276")
    box(x, y - 0.054, 0.342, 0.012, 0.124, 0.012, black)


# Ground floor from the lower brick hall to the bevel and along the
# main road. Cut individual rebates around the doors and shop panes.
def wall(width, openings, top=3.944):
    core(0, width, -0.368, top, -0.83, 0.169, shade)
    levels = {-0.35, 0.237, top}
    for _, _, b, t in openings:
        levels.update((b, t))
    for lo, hi in pairwise(sorted(levels)):
        a = 0
        for left, right, b, t in openings + [(width, width, -1, top)]:
            if b <= lo and t >= hi:
                if left > a:
                    core(a, left, lo, hi, -0.391, 0.832, stone if lo >= 0.237 else lintel)
                    # Cut stone around the reveals with fine vertical joints.
                    length = left - a
                    n = max(1, round(length / 1.056))
                    for i in range(n):
                        x = a + length * i / n
                        core(x, x + 0.009, lo, hi, 0.028, 0.007, seam)
                    if hi in [3.237, 2.733]:
                        core(a, left, hi - 0.009, hi, 0.028, 0.007, seam)
                a = right
    for y, t, d, c in [
        (3.791, 0.051, 0.157, lead),
        (3.943, 0.24, 0.207, lintel),
        (4.085, 0.067, 0.314, iron),
        (4.14, 0.043, 0.346, pewter),
    ]:
        box(width / 2, y, -0.014, width + 0.084, t, d, c)


hall_edge = -6.684
start = len(vertices)
# Three little vents precede the long front window and menu board.
front_panes = [
    (-6.465, -5.962, 2.14, 2.781),
    (-5.812, -5.299, 2.14, 2.781),
    (-5.147, -4.624, 2.14, 2.781),
    (-3.493, -0.321, 0.698, 3.237),
    (0.114, 2.719, -0.351, 3.237),
    (3.167, 6.148, 0.698, 3.237),
]
wall(6.75 - hall_edge, [(a - hall_edge, b - hall_edge, s, t) for a, b, s, t in front_panes])
move(start, hall_edge, 0, 0)
for x in [-6.19, -5.482, -4.697, -3.638, -0.083, 2.949, 6.433]:
    if x in [-6.19, -5.482, -4.697]:
        box(x, 3.472, 0.047, 0.014, 0.257, 0.027, iron)
    else:
        lamp(x, 3.013)
for a, b, s, t in front_panes[:3]:
    box((a + b) / 2, (s + t) / 2, -0.073, b - a, t - s, 0.063, "283533")
    frame((a + b) / 2, (s + t) / 2, -0.02, b - a, t - s, 0.046, 0.078, lead)
    box((a + b) / 2, s, 0.062, b - a + 0.047, 0.054, 0.148, pewter)
for x in [-5.871, -5.204]:
    box(x, 1.79, 0.047, 0.48, 0.443, 0.045, iron)
    box(x, 1.79, 0.079, 0.436, 0.393, 0.018, "ddd9ca")
    for j in range(6):
        box(x, 1.923 - 0.053 * j, 0.092, 0.271 + 0.041 * (j % 3), 0.007, 0.006, lead)
start = len(vertices)
wall(1.706, [(0.356, 1.35, 0.107, 2.733)])
align(start, corner)
start = len(vertices)
wall(12.116, [(0.513, 5.096, 0.754, 3.237), (5.642, 6.64, -0.351, 2.733), (7.215, 11.547, 0.754, 3.237)])
align(start, side)
# Behind the hall, follow the stepped edges of building 2874458.
back = [side[1], (-0.68, -13.90), (-0.52, -16.43), (-2.09, -16.58), (-1.90, -19.16), (-7.71, -19.63), (-9.87, 0)]
outline = [back[-1], corner[0], corner[1], *back[:-1]]
for a, b in pairwise(back):
    start = len(vertices)
    core(0, hypot(b[0] - a[0], b[1] - a[1]), -0.4, 4.087, -0.085, 0.211, stone)
    align(start, (a, b))
for i in range(1, len(outline) - 1):
    plane([(x, 4.063, z) for x, z in (outline[0], outline[i], outline[i + 1])], lead)
save("Groenveld_Stone")

# Brick meeting hall at the south end. The adjacent cabinets stop
# short of the green double doors.
core(-9.87, hall_edge, -0.39, 4.211, -0.187, 0.322, "794c40")
core(-9.998, -9.769, -0.39, 4.176, 0.843, 1.818, "88574b")
box(-8.277, 4.215, 0.041, 3.271, 0.122, 0.384, lead)
save("Groenveld_Brick")
hall = -8.621
for step in [-1, 1]:
    x = hall + step * 0.397
    box(x, 1.602, 0.054, 0.792, 2.745, 0.106, pine)
    box(x, 1.901, 0.116, 0.651, 1.789, 0.049, "463e37")
    frame(x, 1.91, 0.146, 0.681, 1.824, 0.062, 0.047, green)
    for k in [-1, 1]:
        box(x, 0.682 + k * 0.117, 0.119, 0.552, 0.018, 0.023, jade)
    box(x - step * 0.158, 1.495, 0.187, 0.028, 0.372, 0.042, pewter)
frame(hall, 1.617, 0.097, 1.718, 2.91, 0.068, 0.181, iron)
box(hall, 0.267, 0.164, 1.834, 0.153, 0.369, pewter)
box(-8.273, 3.594, 0.073, 2.858, 0.526, 0.089, chalk)
sign("ZAAL GROENVELD", -8.273, 3.594, 0.123, 2.629, 0.257, "56342e")
for x, h in [(-7.502, 1.54), (-6.849, 1.512)]:
    box(x, h / 2, 0.271, 0.6, h, 0.454, "969791")
    box(x, h, 0.277, 0.633, 0.096, 0.502, "aeaea7")
    box(x, 0.363, 0.277, 0.623, 0.356, 0.493, "898982")
    box(x + 0.193, 1.124, 0.504, 0.023, 0.127, 0.039, iron)
    for i in range(6):
        box(x, 1.279 - 0.034 * i, 0.501, 0.231, 0.009, 0.012, lead)
save("Groenveld_Hall")

# Green transoms, frosted name strips and vertical drapes behind
# reflective panes. The small corner light sits above a recessed panel.
window_bays = [
    (None, -3.493, -0.321, 0.698, 3.237),
    (None, 3.167, 6.148, 0.698, 3.237),
    (corner, 0.356, 1.35, 0.107, 2.733),
    (side, 0.513, 5.096, 0.754, 3.237),
    (side, 7.215, 11.547, 0.754, 3.237),
]
for face, a, b, s, t in window_bays:
    start = len(vertices)
    core(a, b, s, t, -0.644 if face != corner else -0.144, 0.052, "4c514d" if face else "374741")
    if face:
        align(start, face)
for x, w in [(door, 1.146), (0.447, 0.631), (2.391, 0.627)]:
    box(x, 1.976, -0.039, w, 2.59, 0.055, "524940")
start = len(vertices)
box(6.141, 2.146, -0.091, 0.929, 1.119, 0.053, "38413b")
align(start, side)
save("Groenveld_Glass")

for face, a, b, s, t in window_bays:
    start = len(vertices)
    x, w, h = (a + b) / 2, b - a, t - s
    frame(x, (s + t) / 2, -0.013, w, h, 0.083, 0.167, pine)
    core(a - 0.035, b + 0.035, s - 0.064, s, 0.011, 0.203, lintel)
    if face == corner:
        core(a, b, s, 0.684, -0.032, 0.094, green)
        core(a, b, 0.668, 0.741, 0.026, 0.057, jade)
        ring(x, 3.318, 0.067, 0.422, 0.151, 0.018, stone)
        core(a - 0.034, b + 0.034, -0.213, s, 0.123, 0.368, pewter)
    else:
        box(x, 2.721, -0.026, w - 0.14, 0.083, 0.131, green)
        for k in [-1, 1]:
            box(x + k * w * 0.248, 2.978, -0.022, 0.069, 0.454, 0.131, pine)
        if face == side and a > 6:
            box(a + 0.972, 1.967, -0.014, 0.078, h - 0.1, 0.139, green)
            core(a + 0.063, a + 0.927, 0.761, 1.177, -0.036, 0.135, pine)
        # Screen-printed bands sit in front of the glass, below eye level.
        band = a + 0.993 if face == side and a > 6 else a
        box((band + b) / 2, 1.214, -0.017, b - band - 0.197, 0.617, 0.033, "8b9895")
        sign("CAFÉ GROENVELD", (band + b) / 2, 1.214, 0.007, min(2.694, (b - band) * 0.774), 0.238, ink)
        for k in [-1, 1]:
            box(x + k * (w * 0.5 - 0.289), 2.129, -0.119, 0.369, 1.161, 0.041, "293d39")
            for j in range(5):
                box(x + k * (w * 0.5 - 0.152 - 0.069 * j), 2.132, -0.09, 0.017, 1.117, 0.021, "384b45")
    if face:
        align(start, face)
start = len(vertices)
box(1.141, 3.332, 0.042, 1.89, 0.238, 0.082, "395574")
sign("TERVUURSESTEENWEG", 1.141, 3.333, 0.09, 1.71, 0.105, cream)
align(start, side)
save("Groenveld_Windows")

# Recess the counter and lamps behind the printed pane. The low shelf
# and suspended shades suggest the bar rather than a playable interior.
for face, a, b, s, t in window_bays:
    if face == corner:
        continue
    start = len(vertices)
    x, w = (a + b) / 2, b - a
    box(x, 1.497, -0.438, w - 0.242, 0.097, 0.284, "583722")
    box(x, 1.446, -0.322, w - 0.232, 0.038, 0.061, "8b6445")
    for j in range(7):
        u = x + (j - 3) * 0.131
        turned(
            u,
            1.536,
            -0.43,
            [(0, 0.045), (0.17, 0.043), (0.19, 0.024), (0.251, 0.021)],
            ["60402c", "35453b", "58382c"][j % 3],
            7,
        )
        turned(u, 1.596, -0.43, [(0, 0.046), (0.076, 0.046)], ["af8356", "875c47", "977b57"][j % 3], 7)
    for k in [-1, 1]:
        u = x + k * (w * 0.229)
        rod((u, 2.411, -0.341), (u, 2.973, -0.341), 0.013, iron)
        turned(u, 2.282, -0.341, [(0, 0.186), (0.045, 0.17), (0.112, 0.064), (0.172, 0.033)], "795a3a", 12)
    if face:
        align(start, face)
save("Groenveld_Bar")
for face, a, b, s, t in window_bays:
    if face == corner:
        continue
    start = len(vertices)
    for k in [-1, 1]:
        oval((a + b) / 2 + k * ((b - a) * 0.229), 2.277, -0.341, 0.152, 0.025, 0.152, "c2945a", 9)
    if face:
        align(start, face)
save("Groenveld_Led")

# Central glazed door with green louvred kick boards, a long dark
# pull and paper notices. Keep the two sidelights separate.
for x, w in [(door, 1.193), (0.46, 0.693), (2.373, 0.691)]:
    frame(x, 1.648, 0.031, w, 3.168, 0.069, 0.115, pine)
    box(x, 2.759, 0.043, w - 0.112, 0.09, 0.111, green)
    box(x, 0.442, 0.017, w - 0.069, 0.77, 0.097, pine)
    for i in range(7):
        box(x, 0.166 + 0.098 * i, 0.076, w - 0.131, 0.079, 0.043, green)
box(door, 1.756, 0.073, 0.042, 1.86, 0.057, green)
box(door, 1.71, 0.178, 0.054, 1.214, 0.059, lead)
box(door - 0.014, 1.71, 0.208, 0.011, 1.193, 0.007, "7a7773")
for y in [1.124, 2.284]:
    box(door, y, 0.132, 0.042, 0.044, 0.147, iron)
box(door - 0.42, 1.288, 0.097, 0.083, 0.106, 0.064, pewter)
box(door - 0.42, 1.288, 0.132, 0.021, 0.042, 0.011, black)
box(door, 0.017, 0.106, 2.692, 0.098, 0.337, lead)
for x, y, c in [(0.42, 1.576, "e2d763"), (0.381, 1.232, cream), (1.154, 1.992, ash), (2.344, 1.266, cream)]:
    box(x, y, 0.037, 0.295, 0.382, 0.018, c)
    for j in range(5):
        box(x, y + 0.105 - j * 0.052, 0.05, 0.187 + 0.019 * (j % 3), 0.009, 0.008, lead)
box(-0.097, 1.933, 0.085, 0.38, 0.593, 0.128, pewter)
box(-0.097, 1.933, 0.166, 0.343, 0.468, 0.036, chalk)
sign("GROENVELD", -0.097, 1.955, 0.189, 0.276, 0.042, black)
sign("2", 2.905, 2.263, 0.043, 0.102, 0.136, cream)
start = len(vertices)
frame(6.141, 1.406, -0.048, 0.991, 2.61, 0.086, 0.173, pine)
core(5.701, 6.586, 0.109, 1.541, -0.063, 0.127, green)
for i in range(6):
    box(6.141, 0.288 + i * 0.217, 0.006, 0.814, 0.019, 0.019, pine)
box(6.141, 1.565, 0.012, 0.843, 0.063, 0.071, jade)
box(6.141, 0.09, 0.139, 1.154, 0.154, 0.37, lintel)
stroke([(5.779, 3.186), (5.94, 3.087), (6.141, 3.01), (6.346, 3.091), (6.501, 3.186)], 0.052, 0.017, lintel)
align(start, side)
save("Groenveld_Door")

# A shallow double-pitch pediment stands behind the flat stone fascia.
# Its long eaves follow the slight splay of Tervuursesteenweg.
start = len(vertices)
facade = ((-4.934, -1.741), (7.996, -1.139))
length = hypot(12.93, 0.602)
peak = length * 0.518
profile = [
    (0, 6.753),
    (0.321, 6.729),
    (peak - 1.583, 9.108),
    (peak, 10.431),
    (peak + 1.559, 9.108),
    (length - 0.331, 6.729),
    (length, 6.753),
]


def ridge(x):
    for (a, y), (b, h) in pairwise(profile):
        if a <= x <= b:
            return y + (h - y) * (x - a) / (b - a)
    return 6.75


run = 12.181
for d in [0, -run]:
    for (x, y), (q, h) in pairwise(profile):
        plane([(x, 4.021, d), (q, 4.021, d), (q, h, d), (x, y, d)], stucco)
        rod((x, y, d), (q, h, d), 0.114, cream, 6)
    for k in [-1, 1]:
        pole = peak + k * (length * 0.438)
        box(pole, 5.505, d + 0.039, 0.012, 1.836, 0.009, "c1c0b8")
for i in range(19):
    h = 4.356 + 0.296 * i
    # fine horizontal lines in the painted render, clipped at both rakes
    for (x, y), (q, t) in pairwise(profile):
        if max(y, t) <= h:
            continue
        fraction = (h - y) / (t - y)
        a, b = (x if y > h else x + fraction * (q - x)), (q if t > h else x + fraction * (q - x))
        box((a + b) / 2, h, 0.004, b - a, 0.009, 0.009, "c0bdb4")
for x in [0.041, length - 0.036]:
    box(x, 5.411, 0.058, 0.116, 2.768, 0.131, cream)
    box(x, 5.361, -run / 2, 0.132, 2.739, run, stucco)
    for y, h, depth, c in [(6.493, 0.126, 0.203, cream), (6.606, 0.129, 0.288, chalk), (6.721, 0.086, 0.351, lead)]:
        box(x, y, -run / 2, depth, h, run + 0.041, c)
for (x, y), (q, h) in pairwise(profile):
    r = hypot(q - x, h - y)
    box((x + q) / 2, (y + h) / 2, 0.043, r + 0.027, 0.275, 0.21, cream, atan2(h - y, q - x))
    rod((x, y + 0.161, 0.02), (q, h + 0.161, 0.02), 0.043, lead)
align(start, facade)
# Upper side windows and downpipe. Opaque blinds sit behind paired sashes.
start = len(vertices)
for x in [2.474, 6.163, 9.784]:
    box(x, 5.33, 0.047, 1.654, 2.166, 0.177, lintel)
    box(x, 5.33, 0.166, 1.58, 2.102, 0.067, shade)
    frame(x, 5.33, 0.201, 1.46, 2.057, 0.106, 0.099, cream)
    for j in [-1, 1]:
        box(x + j * 0.338, 5.331, 0.211, 0.604, 1.902, 0.042, "9b9c94" if x < 4 else "acaba0")
        for i in range(16):
            box(x + j * 0.338, 4.493 + 0.107 * i, 0.235, 0.599, 0.009, 0.009, "98978e")
    box(x, 5.33, 0.246, 0.071, 2.048, 0.068, cream)
    box(x, 4.312, 0.188, 1.696, 0.118, 0.282, chalk)
for x in [0.137, 11.961]:
    rod((x, -0.185, 0.071), (x, 6.763, 0.071), 0.063, pewter)
    for y in [0.571, 3.025, 4.833, 6.31]:
        turned(x, y, 0.071, [(0, 0.077), (0.059, 0.077)], lead, 10)
align(start, side)
save("Groenveld_Gable")
start = len(vertices)
for (x, y), (q, h) in pairwise(profile):
    plane([(x, y, 0), (q, h, 0), (q, h, -run), (x, y, -run)], "8a8278")
    rod((x, y, 0), (x, y, -run), 0.045, lead)
    if q - x > 1:
        for i in range(1, 11):
            a = x + i * (q - x) / 11
            rod((a, ridge(a) + 0.002, 0), (a, ridge(a) + 0.002, -run), 0.014, "93887b", 5)
align(start, facade)


# The tile’s deep synthetic ridge overlaps two slopes of the adjoining
# red roof. Continue those slopes under the cut, ending just past the
# rear of the hall. Values follow the ridge and eaves on b/-2_-1.
def rear_roof(fraction, along):
    return (
        7.99 - 14.9 * along + 2.403 * fraction,
        7.743 - abs(fraction) * 2.313,
        -14.63 - 9.43 * along - 3.784 * fraction,
    )


for direction in (-1, 1):
    for i in range(10):
        row = []
        for j in (i, i + 1):
            t = direction * j / 10
            a, _, b = rear_roof(t, 0)
            start = max(0, (a - 8.896) / 14.9, (b + 13.076) / 9.43)
            end = (b + 19.921) / 9.43
            row.extend([rear_roof(t, start), rear_roof(t, end)])
        plane([row[0], row[1], row[3], row[2]], "975b43")
save("Groenveld_Tile")

# Hand-drawn brush capitals of the blue-grey banner. A laced frame,
# two narrow rules and an older brewery plate are visible above the awning.
letters = {
    "C": [
        [
            (0.97, 0.811),
            (0.78, 0.97),
            (0.38, 0.982),
            (0.136, 0.831),
            (0.072, 0.55),
            (0.143, 0.208),
            (0.358, 0.04),
            (0.673, 0.017),
            (0.967, 0.184),
        ]
    ],
    "A": [[(0.053, 0.042), (0.475, 0.981), (0.946, 0.038)], [(0.187, 0.394), (0.827, 0.449)]],
    "F": [[(0.121, 0.017), (0.151, 0.962), (0.947, 0.982)], [(0.142, 0.498), (0.827, 0.528)]],
    "E": [
        [(0.955, 0.912), (0.145, 0.988), (0.092, 0.119), (0.282, 0.022), (0.969, 0.079)],
        [(0.1, 0.514), (0.814, 0.539)],
    ],
    "G": [
        [
            (0.942, 0.816),
            (0.743, 0.947),
            (0.353, 0.973),
            (0.108, 0.699),
            (0.102, 0.351),
            (0.304, 0.087),
            (0.597, 0.031),
            (0.887, 0.207),
            (0.923, 0.492),
            (0.5, 0.457),
        ]
    ],
    "R": [
        [
            (0.084, 0.042),
            (0.153, 0.967),
            (0.63, 0.973),
            (0.882, 0.821),
            (0.824, 0.589),
            (0.137, 0.437),
            (0.54, 0.42),
            (0.94, 0.01),
        ]
    ],
    "O": [
        [
            (0.543, 0.977),
            (0.216, 0.927),
            (0.067, 0.578),
            (0.128, 0.207),
            (0.474, 0.024),
            (0.768, 0.117),
            (0.974, 0.491),
            (0.861, 0.848),
            (0.543, 0.977),
        ]
    ],
    "N": [[(0.072, 0.053), (0.117, 0.979), (0.929, 0.039), (0.912, 0.954)]],
    "V": [[(0.084, 0.976), (0.487, 0.049), (0.954, 0.967)]],
    "L": [[(0.145, 0.984), (0.112, 0.063), (0.93, 0.042)]],
    "D": [
        [
            (0.108, 0.008),
            (0.132, 0.984),
            (0.582, 0.933),
            (0.904, 0.687),
            (0.882, 0.302),
            (0.582, 0.079),
            (0.108, 0.008),
        ]
    ],
}


def name(word, x, y, z, width, h, r, c):
    step = width / len(word)
    for i, letter in enumerate(word):
        if letter == " ":
            continue
        for line in letters[letter]:
            stroke(
                [
                    (
                        x - width / 2 + step * (i + 0.079 + 0.842 * u + 0.045 * v * sin(i * 2)),
                        y + h * (v - 0.5 + 0.04 * sin(3 * i)),
                    )
                    for u, v in line
                ],
                z,
                r,
                c,
            )


start = len(vertices)
x = peak
y = 6.052
w = 5.29
h = 2.442
box(x, y, 0.079, w, h, 0.101, slate)
frame(x, y, 0.137, w + 0.219, h + 0.219, 0.046, 0.054, lead)
for k in [-1, 1]:
    for i in range(13):
        box(x + k * w * 0.504, y + 1.196 - i * 0.198, 0.147, 0.142, 0.022, 0.026, black)
    for i in range(26):
        box(x - 2.574 + i * 0.206, y + k * h * 0.524, 0.146, 0.022, 0.193, 0.026, iron)
for y1 in [5.159, 5.516]:
    box(x, y1, 0.137, w - 0.077, 0.023, 0.013, "c5c6bf")
name("CAFE", x, 6.758, 0.152, 1.464, 0.431, 0.027, cream)
name("GROENVELD", x, 6.156, 0.151, 3.26, 0.449, 0.028, cream)
sign("MET ZAALTJE VOOR VERGADERINGEN, FEESTJES, DRINKS, ...", x, 5.337, 0.148, 4.736, 0.122, cream)
plate = 8.386
box(x, plate, 0.119, 3.104, 0.478, 0.172, iron)
box(x, plate, 0.219, 3.059, 0.405, 0.055, red)
frame(x, plate, 0.253, 3.061, 0.421, 0.028, 0.042, gold)
for k in [-1, 1]:
    oval(x + k * 1.516, plate, 0.196, 0.102, 0.194, 0.071, red)
    for j in range(4):
        rod(
            (x, plate + 0.215, 0.166),
            (x + k * (0.066 + 0.093 * j), plate + 0.427 - 0.032 * j, 0.161),
            0.013,
            "697053",
            6,
        )
sign("STELLA ARTOIS", x, plate, 0.283, 2.76, 0.248, chalk)
stroke(
    [(x, plate + 0.216), (x, plate + 0.728), (x - 0.234, plate + 0.787), (x - 1.983, plate + 0.787)],
    0.034,
    0.012,
    pewter,
)
move(start, 0, 0.184, 0)
align(start, facade)
save("Groenveld_Banner")

# Long, light-coloured enamel strip on Tervuursesteenweg. The sign
# changed from a dark brewer's board between 2019 and 2023.
start = len(vertices)
box(6.142, 3.98, 0.146, 10.916, 0.588, 0.241, iron)
box(6.142, 3.98, 0.286, 10.843, 0.542, 0.086, "e4e0da")
for j in [-1, 1]:
    box(6.142, 3.98 + j * 0.263, 0.348, 10.923, 0.027, 0.169, pewter)
    sign("STELLA  ARTOIS", 6.142 + j * 3.836, 3.962, 0.341, 2.216, 0.146, "3c3330")
    for a in range(4):
        box(6.142 + j * 3.836, 3.962, 0.343, 0.142, 0.017, 0.017, red, pi * a / 4)
name("CAFE GROENVELD", 6.142, 3.979, 0.346, 4.534, 0.321, 0.018, ink)
for y in [4.677, 5.359]:
    box(5.115, y, 0.582, 0.062, 0.047, 0.929, lead)
    box(5.115, y, 0.201, 0.154, 0.174, 0.059, iron)
align(start, side)
save("Groenveld_Fascia")

# Retracted canvas and triangular folding arms. A dark valance runs
# above the three front openings. No flags or freestanding lottery signs.
x = 1.293
for k in [-1, 1]:
    box(x + k * 2.581, 3.649, 0.397, 5.152, 0.097, 0.868, "706e63" if k < 0 else "807c72", 0)
    box(x + k * 2.581, 3.598, 0.772, 5.17, 0.145, 0.165, "655e53")
    sign("Duvel", x + k * 4.692, 3.427, 0.873, 0.637, 0.133, "b55e54")
    for u in [x + k * 0.216, x + k * 4.915]:
        rod((u, 3.549, 0.054), (u, 3.513, 0.803), 0.024, lead)
        rod((u, 3.279, 0.049), (u, 3.513, 0.803), 0.026, iron)
for u in [x - 5.174, x + 5.174]:
    box(u, 3.719, 0.096, 0.178, 0.296, 0.209, iron)
for i in range(65):
    box(x + (i - 32) * 0.159, 3.422, 0.815, 0.161, 0.252, 0.073, ["484944", "4c4c48", "454743", "494944"][i % 4])
box(x, 3.561, 0.809, 10.41, 0.039, 0.096, "aba18b")
box(-4.031, 2.117, 0.076, 0.825, 1.364, 0.086, darkred)
frame(-4.031, 2.117, 0.131, 0.866, 1.409, 0.049, 0.107, "8c5133")
for i, word in enumerate(["BILJART", "CAFÉ", "KOFFIE", "SPAGHETTI", "DRINKS"]):
    sign(word, -4.031, 2.576 - i * 0.225, 0.15, 0.574, 0.084, "d7ad78")
save("Groenveld_Canvas")

# Four green steel supports under the continuous bench. The stone
# pavement rises 12 cm from the door end to the meeting hall.
mid = -3.021
for x, b in [(-5.704, 0.104), (-3.936, 0.071), (-2.082, 0.047), (-0.32, 0.006)]:
    for z in [0.182, 0.662]:
        box(x, (0.537 + b) / 2, z, 0.088, 0.537 - b, 0.088, green)
        box(x, b, z, 0.125, 0.061, 0.123, lead)
    box(x, 0.49, 0.411, 0.079, 0.086, 0.593, pine)
    rod((x, 0.391, 0.225), (x, 1.186, 0.104), 0.037, pine)
    for j in [-1, 1]:
        rod((x, 0.219, 0.663), (x + j * 0.265, 0.485, 0.665), 0.018, iron)
for i in range(5):
    box(mid, 0.55, 0.219 + i * 0.105, 5.859, 0.058, 0.091, jade if i == 4 else green)
    box(mid, 0.68 + 0.107 * i, 0.236 - 0.017 * i, 5.846, 0.093, 0.069, ["245140", "315e50", "2a5648"][i % 3])
for x in [-5.788, -0.248]:
    box(x, 0.77, 0.482, 0.065, 0.037, 0.578, pine)
    rod((x, 0.571, 0.729), (x, 0.771, 0.729), 0.026, green)
    for k in range(5):
        oval(x, 0.68 + 0.107 * k, 0.273 - 0.017 * k, 0.015, 0.013, 0.008, pewter, 6)
save("Groenveld_Bench")

# Fixed aluminium windbreak. Both feet follow the falling pavement.
screen = 6.328
for z in [0.116, 1.246, 2.411]:
    box(screen, 0.673, z, 0.069, 1.761, 0.062, pewter)
    box(screen, -0.081, z, 0.117, 0.127, 0.121, lead)
    box(screen, 1.568, z, 0.083, 0.061, 0.072, lead)
for y in [0.031, 0.711, 1.537]:
    box(screen, y, 1.271, 0.071, 0.061, 2.338, pewter)
box(screen, -0.082, 1.27, 0.138, 0.211, 2.432, lintel)
start = len(vertices)
sign("Duvel", 0, 0.357, 0.042, 0.474, 0.118, red)
move(start, screen, 0, 1.78, -pi / 2)
save("Groenveld_Frame")
for face, a, b, s, t in window_bays:
    if face == corner:
        continue
    start = len(vertices)
    plane([(a + 0.062, s, -0.061), (b - 0.062, s, -0.061), (b - 0.062, t, -0.061), (a + 0.062, t, -0.061)], "85979b")
    if face:
        align(start, face)
for z in [0.681, 1.829]:
    for y, h, c in [(0.37, 0.623, "738185"), (1.122, 0.761, "b1bdbb")]:
        box(screen, y, z, 0.021, h, 1.086, c)
save("Groenveld_Screen")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Groenveld.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
