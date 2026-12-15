"""Bakkerij Vleugels, Leuven.

blender -b --factory-startup --python cities/leuven/bake/vleugels.py
"""

import sys
from math import atan2, hypot, pi
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from display_bicycle import bicycle, ring

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
brick, stone, sill, shadow = "a96653", "aaa6a0", "cac7bb", "5d5a58"
white, ivory, zinc, steel = "fffdf6", "efeade", "b0b1ad", "696d6e"
ink, black, blue, glass = "191b1d", "1f2020", "006cb6", "647687"
oak, wood, dark, copper = "d6a26b", "a97649", "674124", "ad602b"
# GRB 5535606 in the local coordinates of the window survey.
left = (-4.4, -0.287)
a, b, c, d = (0.013, -0.254), (4.26, -0.19), (5.75, -1.58), (6.07, -5.66)
front, door, side = (a, b), (b, c), (c, d)
faces = (front, door, side)


def span(face):
    (u, v), (x, z) = face
    return hypot(x - u, z - v)


# Each assembly is built facing +Z with X along that section of wall.
def fit(face, start):
    (u, v), (x, z) = face
    move(start, (u + x) * 0.5, 0, (v + z) * 0.5, atan2(v - z, x - u))


def frame(x, y, z, w, h, d, c, t):
    for k in (-1, 1):
        box(x + k * (w - t) / 2, y, z, t, h, d, c)
        box(x, y + k * (h - t) / 2, z, w - 2 * t, t, d, c)


def slab(pts, y, h, col):
    # Clockwise in plan, +Y pointing up.
    n = len(pts)
    polys = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    polys.extend((i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n))
    add([(u, v, z) for v in (y, y + h) for u, z in pts], polys, col)


# Solid brick behind the cabinet wall. The other three faces span the
# shop from the lintel up. Use the diagonal bond on Van Monsstraat.
s = len(vertices)
box(0, 6.245, -0.12, span((left, a)) + 0.04, 13.49, 0.24, brick)
fit((left, a), s)
s = len(vertices)
box(0, 8.0, -0.12, span(front), 9.98, 0.24, brick)
fit(front, s)
box(5.547, 6.245, -5.824, 1.092, 13.49, 0.338, brick)
save("Vleugels_Diagonal")
for wall in (door, side):
    s = len(vertices)
    box(0, 8, -0.12, span(wall), 9.98, 0.24, brick)
    fit(wall, s)
save("Vleugels_Brick")

# The top floor is set back behind a shallow parapet. Close its left
# cheek and the short party wall beside the taller neighbouring block.
footprint = [left, b, c, d, (5.1, -5.98), (-4.4, -5.98)]
interior = [a, b, c, (6.006, -5.706), (0.012, -5.704)]
slab(interior, 2.973, 0.114, ivory)
slab(footprint, 12.88, 0.137, sill)
box(-4.386, 7.383, -2.889, 0.066, 15.77, 5.961, "99604a")
box(0.306, 7.364, -5.912, 9.413, 15.77, 0.13, "9a715f")
box(0.325, 14.119, -3.702, 9.38, 2.212, 4.355, "96604f")
box(0.325, 15.22, -3.714, 9.43, 0.101, 4.4, stone)
for x in (-3.026, 0.22, 3.456):
    frame(x, 14.206, -1.474, 1.945, 1.483, 0.158, ivory, 0.082)
    box(x, 14.207, -1.521, 1.842, 1.387, 0.066, glass)
    box(x, 14.207, -1.412, 0.053, 1.376, 0.093, white)
for wall in ((left, b), door, side):
    s = len(vertices)
    w = span(wall)
    box(0, 12.88, 0.063, w + 0.184, 0.213, 0.314, ivory)
    box(0, 13.04, 0.073, w + 0.18, 0.115, 0.318, "bbb7ae")
    box(0, 13.413, 0.132, w + 0.14, 0.034, 0.051, steel)
    for i in range(1 + round(w / 0.183)):
        box((i / round(w / 0.183) - 0.5) * w, 13.239, 0.123, 0.021, 0.34, 0.026, zinc)
    fit(wall, s)
save("Vleugels_Terrace")

# Three stacked corner lights and the broad window over the bin.
upper = (
    ((left, a), 1.552, 2.389, 3),
    (front, 1.266, 1.719, 2),
    (door, 0, span(door), 2),
    (side, -1.218, 1.675, 2),
)
levels = (5.19, 8.03, 10.87)
for wall, u, w, n in upper:
    s = len(vertices)
    for y in levels:
        box(u, y, 0.048, w + 0.202, 1.881, 0.122, stone)
        frame(u, y, 0.125, w + 0.12, 1.821, 0.098, shadow, 0.097)
        frame(u, y, 0.148, w + 0.05, 1.78, 0.106, ivory, 0.067)
        for i in range(1, n):
            box(u - w / 2 + w * i / n, y, 0.159, 0.072, 1.689, 0.089, white)
        box(u, y - 0.941, 0.108, w + 0.273, 0.107, 0.316, "85807a")
        box(u, y + 0.923, 0.092, w + 0.222, 0.085, 0.263, sill)
    fit(wall, s)
for x, z in (b, c):
    for y in levels:
        turned(x, y - 0.922, z, [(0, 0.182), (1.857, 0.182)], stone, 10)
save("Vleugels_Frames")
for wall, u, w, n in upper:
    s = len(vertices)
    for j, y in enumerate(levels):
        for i in range(n):
            x = u + w * ((i + 0.5) / n - 0.5)
            palette = ("909eaa", "a1aaad", "6d7982", "bec1be")
            shade = palette[(j + i + (1 if wall == side else 0)) % len(palette)]
            box(x, y, 0.147, w / n - 0.015, 1.666, 0.037, shade)
            if (i + j) % 3 != 2:
                for k in range(6):
                    v = x + (w / n - 0.11) * ((k + 0.5) / 6 - 0.5)
                    box(v, y, 0.167, 0.045, 1.62, 0.007, "bac0c0")
    fit(wall, s)
save("Vleugels_Glass")

# Low continuous stone ledge, white display frames and limestone piers.
for wall in faces:
    s = len(vertices)
    w = span(wall)
    box(0, 2.983, 0.033, w + 0.135, 0.114, 0.243, sill)
    box(0, 2.894, -0.056, w, 0.091, 0.094, steel)
    box(0, -0.136, -0.005, w + 0.134, 0.598, 0.426, stone)
    box(0, 0.162, 0.09, w + 0.123, 0.032, 0.221, sill)
    if wall != door:
        box(0, 0.376, -0.047, w, 0.403, 0.19, "b3ada3")
        for i in range(1, 4):
            box(w * (i / 4 - 0.5), 0.38, 0.053, 0.011, 0.384, 0.016, steel)
        frame(0, 1.709, -0.083, w - 0.308, 2.343, 0.138, white, 0.069)
        box(0, 0.58, -0.019, w - 0.284, 0.072, 0.089, ivory)
        box(0, 2.842, -0.061, w - 0.311, 0.069, 0.132, sill)
    fit(wall, s)
for x, z, r in ((*a, 0.195), (*b, 0.209), (*c, 0.209), (*d, 0.162)):
    turned(x, -0.407, z, [(0, r), (0.578, r), (0.591, r * 0.916), (3.34, r * 0.916), (3.43, r)], stone, 12)
    for y in (0.17, 1.031, 2.03):
        turned(x, y, z, [(0, r * 0.926), (0.009, r * 0.926)], "797574", 12)
box(-2.194, 0.01, -0.295, 4.414, 0.823, 0.183, sill)
save("Vleugels_Stonework")

# Narrow sidelight, letter slot, glazed door leaf with pull and tilt light.
s = len(vertices)
frame(0, 1.51, -0.092, 1.673, 2.682, 0.128, ivory, 0.069)
box(-0.566, 0.71, -0.088, 0.455, 1.048, 0.107, white)
box(-0.57, 1.09, -0.022, 0.297, 0.069, 0.039, zinc)
box(-0.57, 1.114, 0.011, 0.309, 0.047, 0.056, ivory)
box(-0.333, 1.514, -0.069, 0.074, 2.643, 0.111, white)
frame(0.231, 2.609, -0.077, 1.147, 0.417, 0.108, white, 0.063)
box(0.234, 2.356, -0.077, 1.151, 0.059, 0.12, sill)
box(0.221, 0.231, -0.059, 1.109, 0.061, 0.101, steel)
for y in (0.346, 2.248):
    box(0.735, y, -0.055, 0.097, 0.097, 0.136, zinc)
for y in (0.831, 1.659):
    rod((-0.177, y, -0.074), (-0.177, y, 0.028), 0.015, steel)
rod((-0.177, 0.736, 0.028), (-0.177, 1.741, 0.028), 0.019, "e4e6df")
box(-0.561, 1.718, -0.053, 0.331, 0.164, 0.025, ink)
sign("vleugels", -0.561, 1.747, -0.037, 0.277, 0.068, white)
for i, col in enumerate(("97c8bc", "a32d48", "fff6d8", "409870")):
    box(-0.66 + (i % 2) * 0.178, 1.33 + 0.141 * (i // 2), -0.048, 0.134, 0.112, 0.015, col)
    box(-0.66 + (i % 2) * 0.178, 1.316 + 0.141 * (i // 2), -0.036, 0.095, 0.019, 0.013, white)
box(0.057, 1.928, -0.048, 0.266, 0.319, 0.013, ivory)
for i in range(5):
    box(0.057, 1.866 + i * 0.035, -0.038, 0.183, 0.008, 0.01, "6a6964")
fit(door, s)
save("Vleugels_Door")
for wall in faces:
    s = len(vertices)
    if wall == door:
        box(0, 1.51, -0.134, 1.574, 2.598, 0.009, "92aba9")
    else:
        box(0, 1.707, -0.102, span(wall) - 0.364, 2.272, 0.009, "92a7ad")
    fit(wall, s)
save("Vleugels_Screen")

# Three separate black panels, tensioned on silver tubes. The two
# longer panels stop short of the blue street names on the brickwork.
boards = ((front, -0.526, 3.124), (door, 0, 1.836), (side, 0.516, 2.894))
for wall, x, w in boards:
    s = len(vertices)
    box(x, 3.658, 0.161, w - 0.234, 0.831, 0.038, black)
    half = w / 2
    for k in (-1, 1):
        xt = x + k * half
        y = 3.658 + k * 0.536
        rod((xt, 3.119, 0.177), (xt, 4.197, 0.177), 0.03, zinc)
        rod((x - half, y, 0.177), (x + half, y, 0.177), 0.03, zinc)
        for t in (3.119, 4.197):
            oval(xt, t, 0.177, 0.04, 0.04, 0.04, zinc, 6)
            rod((xt, t, 0.008), (xt, t, 0.177), 0.023, steel)
        for i in range(1, 4):
            yd = 3.218 + i * 0.216
            rod((xt, yd, 0.207), (xt - k * 0.152, yd, 0.186), 0.009, ink, 5)
        for i in range(1, 7):
            xd = xt - k * i * w / 7
            rod((xd, y, 0.211), (xd, y - k * 0.151, 0.188), 0.009, ink, 5)
    rod((x, 4.162, 0.184), (x, 4.321, 0.759), 0.019, steel)
    box(x, 4.309, 0.772, 0.21, 0.059, 0.148, ink)
    if wall != door:
        xp = 1.619 if wall == front else -1.532
        box(xp, 3.679, 0.042, 0.832, 0.231, 0.063, blue)
        frame(xp, 3.679, 0.079, 0.812, 0.212, 0.009, ivory, 0.009)
        name = "J. B. VAN MONSSTRAAT" if wall == front else "DIESTSEVEST"
        sign(name, xp, 3.693, 0.086, 0.746 if wall == front else 0.562, 0.074, white)
    fit(wall, s)
save("Vleugels_Signs")


# Geometric single-storey g with an open, round descender. The same
# line lettering is reversed out of black vinyl in both display panes.
def lettering(x, y, z, scale):
    def line(x1, y1, x2, y2):
        p = (x + x1 * scale, y + y1 * scale, z)
        q = (x + x2 * scale, y + y2 * scale, z)
        rod(p, q, 0.0091 * scale, white, 6)

    def arc(xc, yc, r, start=0, end=2 * pi, n=18):
        ring(x + xc * scale, y + yc * scale, z, r * scale, 0.0081 * scale, white, start, end, n)

    frame(x, y - 0.018 * scale, z, 1.153 * scale, 0.491 * scale, 0.012, white, 0.014 * scale)
    line(-0.426, 0.078, -0.379, -0.015)
    line(-0.379, -0.015, -0.333, 0.078)
    for u in (-0.299, 0.282):
        line(u, -0.015, u, 0.154)
    for u in (-0.205, 0.195):
        arc(u, 0.033, 0.049, 0, 1.785 * pi)
        line(u - 0.049, 0.037, u + 0.049, 0.037)
    line(-0.114, 0.08, -0.114, 0.023)
    arc(-0.072, 0.022, 0.042, pi, 2 * pi, 11)
    line(-0.03, 0.08, -0.03, 0.023)
    arc(0.06, 0.033, 0.049)
    arc(0.06, -0.061, 0.046, pi, 2.4 * pi, 13)
    arc(0.359, 0.055, 0.028, 0.14 * pi, 1.5 * pi, 10)
    arc(0.359, 0.002, 0.028, -0.86 * pi, 0.5 * pi, 10)
    sign(
        "BAKKERIJ  |  CHARCUTERIE  |  BROODJES", x, y - 0.181 * scale, z, 0.852 * scale, 0.042 * scale, "ecd5a3"
    )


for wall, x, w in boards:
    s = len(vertices)
    lettering(x, 3.728, 0.189, 1.01)
    sign("www.bakkerijvleugels.be", x, 3.374, 0.191, 0.898, 0.058, white)
    if wall != door:
        box(0, 1.75, -0.081, 1.081, 0.617, 0.012, ink)
        lettering(0, 1.814, -0.063, 0.842)
        sign("www.bakkerijvleugels.be", 0, 1.519, -0.062, 0.802, 0.047, white)
    fit(wall, s)
save("Vleugels_Letters")

# Interior visible through both displays. Alternate oak boards with
# dark end grain on the left. Shelves hang from rods in the right pane.
box(0.061, 1.491, -3.058, 0.169, 2.955, 5.673, "734734")
box(3.094, 1.494, -5.549, 5.964, 3.003, 0.21, "593a2d")
slab(interior, 0.098, 0.083, "ac8562")
for i in range(1, 11):
    z = -0.315 - i * 0.464
    width = min(5.73, 4.04 - (z + 0.19) * 1.072)
    box(0.103 + width / 2, 0.183, z, width, 0.007, 0.008, dark)
s = len(vertices)
box(0.14, 0.191, -0.811, 1.151, 0.011, 0.907, "393732")
fit(door, s)
s = len(vertices)
box(-0.211, 0.609, -1.05, 3.16, 0.838, 0.87, dark)
for i in range(18):
    box(-1.677 + i * 0.172, 0.661, -0.598, 0.168, 0.744, 0.043, ("c4996a", "bd8853", "a7714a")[i % 3])
box(-0.195, 1.042, -1.017, 3.235, 0.066, 0.969, oak)
box(-0.195, 1.302, -0.981, 3.148, 0.033, 0.654, zinc)
box(-0.195, 1.564, -0.981, 3.181, 0.042, 0.683, steel)
for i in (-1.763, -0.175, 1.366):
    for j in (-1.285, -0.669):
        box(i, 1.312, j, 0.019, 0.53, 0.019, zinc)
    box(i, 1.321, -0.988, 0.016, 0.018, 0.633, zinc)
for j in range(2):
    for i in range(4):
        box(-1.376 + i * 0.746, 1.099 + j * 0.251, -0.897, 0.724, 0.022, 0.448, "865536")
        box(-1.31 + i * 0.746, 1.126 + j * 0.251, -0.646, 0.142, 0.061, 0.016, ivory)
fit(front, s)
s = len(vertices)
for k in range(3):
    y = 0.714 + 0.472 * k
    box(0.983, y, -0.572, 1.504, 0.061, 0.457, oak)
    box(-1.042, y + 0.298, -0.511, 1.063, 0.037, 0.316, "e6d7b4")
    box(0.994, y + 0.046, -0.37, 1.452, 0.048, 0.045, wood)
    box(-1.031, y + 0.293, -0.37, 1.041, 0.048, 0.045, wood)
for x in (-1.526, -0.554):
    for v in (-0.409, -0.634):
        rod((x, 0.994, v), (x, 2.979, v), 0.009, ink, 5)
for x in (0.265, 1.709):
    box(x, 1.078, -0.571, 0.079, 1.722, 0.46, wood)
for j in range(3):
    for i in range(4):
        box(-0.312, 0.236 + 0.359 * j + i * 0.087, -0.314, 0.405, 0.071, 0.036, oak)
    for u in (-0.169, 0.169):
        box(-0.312 + u, 0.365 + 0.359 * j, -0.397, 0.049, 0.359, 0.188, wood)
fit(side, s)
for y in (0.644, 1.124, 1.604, 2.084):
    box(2.84, y, -5.014, 4.647, 0.061, 0.588, wood)
for x in (0.529, 1.64, 2.839, 4.038, 5.151):
    box(x, 1.337, -5.06, 0.074, 2.351, 0.706, oak)
box(2.837, 0.394, -5.071, 4.647, 0.481, 0.616, wood)
for i in range(2):
    for j in range(3):
        box(0.795 + 2.641 * i, 2.916, -1.113 - j * 1.521, 0.129, 0.114, 0.125, ink)
save("Vleugels_Counter")

# Sliced fruit tarts, iced buns, stone-baked loaves and preserve jars.
s = len(vertices)
for j in range(2):
    for i in range(4):
        for k in range(4):
            x = -1.639 + i * 0.746 + k * 0.174
            y = 1.11 + j * 0.251
            if (i + j) % 2 == 0:
                turned(x, y, -0.776, [(0, 0.064), (0.039, 0.077), (0.062, 0.066)], copper, 8)
                turned(x, y + 0.062, -0.776, [(0, 0.062), (0.017, 0.048)], "fff0bf", 8)
                for t in (-1, 1):
                    oval(x + t * 0.021, y + 0.084, -0.776, 0.016, 0.017, 0.024, "ad2732", 5)
            else:
                oval(x, y + 0.033, -0.781, 0.077, 0.057, 0.086, "e0934c", 7)
                oval(x - 0.008, y + 0.075, -0.781, 0.053, 0.019, 0.055, "553328", 6)
            oval(x, y + 0.052, -1.016, 0.078, 0.057, 0.089, "ce7534", 6)
fit(front, s)
s = len(vertices)
for j in range(3):
    y = 0.741 + j * 0.472
    for k in range(7):
        x = 0.404 + k * 0.192
        oval(x, y + 0.097, -0.551, 0.104, 0.101, 0.168, ("cf843e", "a2592a", "e1a34d")[(j + k) % 3], 8)
        for n in (-1, 1):
            box(x + n * 0.034, y + 0.186, -0.523, 0.011, 0.015, 0.122, "ffdd95", 0.15)
    for k in range(6):
        x = -1.439 + k * 0.158
        turned(
            x,
            y + 0.291,
            -0.515,
            [(0, 0.051), (0.017, 0.063), (0.142, 0.063), (0.157, 0.054)],
            ("854325", "632734", "948e50")[j],
            7,
        )
        box(x, y + 0.37, -0.452, 0.082, 0.076, 0.008, ivory)
        turned(x, y + 0.446, -0.515, [(0, 0.056), (0.024, 0.056)], "dfba6a", 7)
fit(side, s)
for j in range(4):
    for k in range(16):
        x = 0.72 + k * 0.28
        y = 0.766 + j * 0.48
        if j == 3:
            tip = (x + 0.137, y + 0.418 + (k % 3) * 0.035, -5.141)
            rod((x, y - 0.115, -5.038), tip, 0.079, ("e1a355", "d18c48", "ce9653")[k % 3], 7)
            oval(*tip, 0.078, 0.09, 0.078, ("e1a355", "d18c48", "ce9653")[k % 3], 6)
        else:
            oval(x, y, -4.885, 0.148, 0.115, 0.213, ("c18048", "b97234", "cf9a61")[(k + j) % 3], 7)
save("Vleugels_Loaves")

for wall, x, w in boards:
    s = len(vertices)
    box(x, 4.281, 0.765, 0.183, 0.013, 0.132, "fff9df")
    fit(wall, s)
for i in range(2):
    for j in range(3):
        oval(0.795 + 2.641 * i, 2.857, -1.113 - j * 1.521, 0.052, 0.017, 0.052, "ffebb8", 7)
for y in (1.091, 1.571, 2.051):
    box(2.835, y, -4.712, 4.642, 0.017, 0.041, "ffc66f")
s = len(vertices)
for y in (1.278, 1.538):
    box(-0.195, y, -0.641, 3.123, 0.013, 0.02, "ffe9ac")
fit(front, s)
save("Vleugels_Led")


# Green wheelie bin and the pair of cabinets on the sloping pavement.
for x, w, h, y in ((-1.727, 1.065, 1.268, -0.097), (-0.903, 0.556, 1.542, -0.043)):
    box(x, y + 0.167, 0.211, w, 0.415, 0.453, stone)
    box(x, y + (h + 0.323) / 2, 0.212, w - 0.029, h - 0.323, 0.411, "b2b4ac")
    box(x, y + h, 0.211, w, 0.042, 0.442, "c8c8c1")
    for k in (-1, 1):
        u = x + k * (w - 0.061) / 4
        frame(u, y + (h + 0.323) / 2, 0.422, (w - 0.083) / 2, h - 0.387, 0.008, "737875", 0.006)
        for i in range(3):
            box(u, y + h - 0.103 - 0.034 * i, 0.429, 0.173, 0.013, 0.012, steel)
    box(x - 0.056, y + h * 0.581, 0.439, 0.018, 0.107, 0.026, steel)
x = -2.552
turned(x, -0.139, 0.206, [(0, 0.202), (0.875, 0.275), (0.893, 0.283)], "456047", 8)
box(x, 0.771, 0.206, 0.569, 0.071, 0.526, "38533a")
box(x, 0.819, 0.183, 0.433, 0.049, 0.485, "546952")
for k in (-1, 1):
    rod((x + k * 0.147, -0.046, 0.043), (x + k * 0.243, -0.046, 0.043), 0.089, ink, 9)
rod((-3.266, -0.271, -0.143), (-3.266, 12.875, -0.143), 0.056, steel)
for y in (0.616, 2.088, 4.311, 6.972, 9.739, 12.431):
    turned(-3.266, y, -0.143, [(0, 0.071), (0.064, 0.071)], zinc, 9)

# Parking restriction on the left of the door. Its face looks along
# Van Monsstraat rather than back into the left-hand display.
s = len(vertices)
turned(0, 0.047, 0, [(0, 0.044), (3.173, 0.044)], "616a6c", 9)
rod((0, 2.934, 0), (0, 2.934, 0.054), 0.227, "c43132", 22)
rod((0, 2.934, 0.054), (0, 2.934, 0.063), 0.173, "195891", 22)
box(0, 2.934, 0.067, 0.041, 0.392, 0.009, "c43132", 0.716)
box(-0.246, 3.019, 0.044, 0.118, 0.307, 0.022, ivory)
box(-0.246, 3.025, 0.06, 0.021, 0.232, 0.009, ink)
for k in (-1, 1):
    box(-0.246 + k * 0.017, 3.107, 0.062, 0.015, 0.083, 0.01, ink, k * 0.543)
move(s, 3.966, 0, 0.272, -0.982)
s = len(vertices)
bicycle(0, 0.022, "2a3840", True, 0)
move(s, 6.53, 0, -6.384, 1.493)
save("Vleugels_Street")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Vleugels.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
