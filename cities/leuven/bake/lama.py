"""Lama Night Shop at the corner of Minderbroedersstraat and Parijsstraat.
blender -b --factory-startup --python cities/leuven/bake/lama.py

The daytime shutters are closed. Both illustrations are drawn here in
metres, separately from the ribs and the steel guides on either side.
"""

import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path

import bpy

root = Path(__file__).resolve().parent
sys.path.insert(0, str(root))
from blender_mesh import add, box, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right, depth = -2.265, 2.3, 3.93
front = (0, 0, 0)
side = (left, 0, -1.466)
bays = [(front, left, right, 0.418, 2.637), (side, -depth, 0, -2.086, 2.33)]
brick, shade, fired = "b76341", "90432a", "bf7351"
iron, steel, black = "4d5152", "8a8985", "20212a"
stone, white = "afa9a3", "f3ede4"


def place(start, wall):
    x, z, a = wall
    move(start, x, 0, z, a)


def strip(u, v, base, top, z, d, colour):
    box((u + v) / 2, (base + top) / 2, z, v - u, top - base, d, colour)


# A full-height brick pier beside each neighbour and a narrow corner
# stack set back under the two upper floors. The roof stays with the tile.
windows = []
for wall, a, b, x, w in bays:
    start = len(vertices)
    angle = wall == side
    strip(a, b, -0.228, 11.242, -0.077, 0.292, shade)
    for u, v in [(a, x - w / 2), (x + w / 2, b)]:
        strip(u, v, -0.172, 5.854, 0.123, 0.285, brick)
    strip(a, b, 2.878, 3.283, 0.138, 0.237, brick)
    strip(a, b, 5.625, 5.91, 0.083, 0.237, fired)
    for row, h in enumerate([3.251, 5.948, 8.589]):
        c = x if row == 0 else -1.45 if angle else -0.763
        width = w - 0.08 if row == 0 else 2.246 if angle else 2.323
        z = 0.242 if not row else 0.573
        strip(a, c - width / 2, h - 0.05, h + 2.335, z / 2, z, brick)
        strip(c + width / 2, b, h - 0.05, h + 2.335, z / 2, z, brick)
        strip(a, b, h + 2.268, h + (2.683 if row < 2 else 2.65), z / 2, z, fired if row == 1 else brick)
        windows.append((wall, c, h, width, z, row))
    place(start, wall)
# Bridge the two offset planes just beyond their common corner.
box(left - 0.058, 2.74, 0.116, 0.389, 6.229, 0.306, brick)
box(left - 0.168, 8.558, 0.239, 0.71, 5.361, 0.675, brick)
save("Lama_Brick")

for wall, c, h, w, z, row in windows:
    start = len(vertices)
    bars = 2 if not row and wall == side else 3
    box(c, h + 1.128, z - 0.117, w + 0.033, 2.304, 0.106, black)
    lows = 0.774 if row else 0.659
    for i in range(bars + 1):
        box(c - w / 2 + i * w / bars, h + 1.125, z - 0.044, 0.054 if 0 < i < bars else 0.084, 2.247, 0.084, "313139")
    for y in ([0, lows, 1.551, 2.258] if row else [0, lows, 2.258]):
        box(c, h + y, z - 0.045, w, 0.051 if y > 0 else 0.078, 0.086, "302d2d")
    box(c, h - 0.04, z - 0.015, w + 0.086, 0.042, 0.193, iron)
    for i in range(bars):
        x = c + ((i + 0.5) / bars - 0.5) * w
        if row:
            box(x, h + 0.396, z - 0.059, w / bars - 0.047, 0.725, 0.028, "49525c")
        elif wall == front and i == 1:
            # Faded red poster behind the centre of the first window.
            box(x, h + 1.485, z - 0.041, w / bars - 0.159, 1.084, 0.018, "923837")
            for j in range(5):
                box(x, h + 1.124 + j * 0.074, z - 0.026, 0.394, 0.021, 0.006, "c09b80")
            sign("LIVE", x, h + 1.645, z - 0.021, 0.375, 0.104, "c5ac8e")
    place(start, wall)
for wall, a, b, x, w in bays:
    start = len(vertices)
    strip(a, b, 11.214, 11.277, 0.239, 0.705, iron)
    strip(a, b, 11.24, 11.29, 0.272, 0.688, "5b6062")
    strip(a, b, 5.784, 5.856, 0.218, 0.193, shade)
    strip(a, b, 5.84, 5.935, 0.291, 0.579, brick)
    # Folded metal hoods. A fluorescent tube sits just under each lip.
    box(x, 3.171, 0.424, w + 0.215, 0.17, 0.692, steel)
    box(x, 3.051, 0.427, w + 0.158, 0.106, 0.596, iron)
    box(x, 3.227, 0.745, w + 0.262, 0.074, 0.092, "a3a099")
    box(x, 2.934, 0.142, w + 0.081, 0.231, 0.197, black)
    box(x, 2.997, 0.527, w * 0.634, 0.057, 0.118, black)
    rod((x - 0.632, 2.968, 0.528), (x + 0.632, 2.968, 0.528), 0.023, "ddd8bd")
    for u in (-w / 2, w / 2):
        box(x + u, 1.501, 0.158, 0.061, 2.687, 0.145, iron)
        box(x + u, 1.501, 0.217, 0.024, 2.687, 0.049, "33363d")
    place(start, wall)
# The rear downpipe and cable clear the side poster frame.
start = len(vertices)
rod((-3.83, -0.18, 0.282), (-3.83, 10.859, 0.282), 0.045, iron, 10)
for h in (0.619, 3.117, 5.793, 8.292, 10.817):
    box(-3.83, h, 0.277, 0.137, 0.063, 0.149, black)
place(start, side)
save("Lama_Frames")

for wall, c, h, w, z, row in windows:
    start = len(vertices)
    box(c, h + 1.123, z - 0.058, w, 2.211, 0.008, "525966" if row else "793e3c")
    if row == 0 and wall == front:
        box(c, h + 0.308, z - 0.045, w, 0.596, 0.008, "34383e")
    place(start, wall)
save("Lama_Glass")

for wall, a, b, x, w in bays:
    start = len(vertices)
    step = 0.174 if wall == front else 0.167
    box(x, step - 0.243, 0.198, w + 0.083, 0.483, 0.362, stone)
    box(x, step - 0.043, 0.235, w + 0.091, 0.084, 0.368, "bdb5ac")
    box(x, step + 0.026, 0.145, w, 0.053, 0.133, "d1cbc2")
    place(start, wall)
save("Lama_Step")


def poster(x, y, w, h, base, word, ink):
    box(x, y, 0.294, w, h, 0.102, black)
    box(x, y, 0.342, w - 0.04, h - 0.04, 0.022, base)
    for i in range(4):
        box(
            x + (i - 1.5) * 0.069 * w,
            y + 0.087 * h,
            0.362,
            0.119 * w,
            (0.369 - i * 0.038) * h,
            0.01,
            ["7e4c69", "dc764d", "ddb85a", "78a9ad"][i],
            (2 - i) * 0.51,
        )
    sign(word, x, y - 0.189 * h, 0.367, w * 0.744, h * 0.071, ink)
    for j in range(3):
        box(x, y - (0.291 + j * 0.043) * h, 0.368, w * (0.484 - 0.066 * j), 0.008 * h, 0.005, ink)


# Street enamel, a projecting name plate and poster cases at both jambs.
for wall, a, b, x, w in bays:
    start = len(vertices)
    if wall == front:
        poster(-1.568, 1.493, 1.035, 1.451, "dfd8d0", "ALBAST", black)
        poster(2.011, 1.131, 0.387, 0.61, "692a43", "CINE", white)
        poster(2.011, 1.837, 0.387, 0.61, "273849", "STAD", white)
        box(-1.534, 2.94, 0.309, 0.951, 0.195, 0.054, "2060a5")
        sign("Minderbroedersstraat", -1.534, 2.94, 0.343, 0.882, 0.061, white)
        for h in (2.86, 3.02):
            box(-1.534, h, 0.339, 0.926, 0.006, 0.003, white)
        box(-1.127, 5.138, 0.427, 0.394, 0.423, 0.389, "a5a29a")
        box(-1.127, 5.138, 0.629, 0.368, 0.401, 0.053, "ebe5cd")
        sign("EVEREST", -1.127, 5.241, 0.662, 0.323, 0.078, "99382a")
        for h, t in ((5.129, "NIGHT"), (5.031, "SHOP")):
            sign(t, -1.127, h, 0.661, 0.19, 0.041, iron)
    else:
        poster(-0.458, 1.498, 0.761, 1.402, "243248", "LIVE", white)
        poster(-3.552, 2.019, 0.442, 0.649, "ddd6c9", "MUZIEK", black)
        poster(-3.552, 1.027, 0.442, 0.646, "243849", "KLANK", white)
        box(-3.55, 1.511, 0.284, 0.277, 0.188, 0.095, steel)
    place(start, wall)
save("Lama_Posters")


# One bracket is turned towards the junction, the other is seen almost
# edge-on from Parijsstraat. The small symbols are simplified for scale.
red, blue, grey = "bf2e33", "154d92", "e0dcd2"


def disc(y, z, r, col):
    rod((0, y, z - 0.015), (0, y, z), r, col, 28)


def crossed(y, z, r):
    disc(y, z, r, red)
    disc(y, z + 0.008, 0.814 * r, blue)
    box(0, y, z + 0.014, 1.781 * r, 0.183 * r, 0.012, red, -pi / 4)


rod((left, 2.426, 0.162), (left, 4.421, 0.162), 0.033, iron)
for h in (2.714, 3.911):
    rod((left, h, 0.15), (left - 0.274, h, 0.408), 0.028, iron)
start = len(vertices)
box(0, 3.742, 0, 0.421, 1.457, 0.059, grey)
disc(4.151, 0.034, 0.151, "626568")
disc(4.151, 0.041, 0.132, grey)
sign("30", 0, 4.151, 0.046, 0.179, 0.147, iron)
box(0, 4.15, 0.053, 0.432, 0.042, 0.008, black, pi / 4)
sign("ZONE", 0, 3.854, 0.034, 0.342, 0.082, iron)
disc(3.616, 0.034, 0.149, red)
disc(3.616, 0.041, 0.126, grey)
crossed(3.251, 0.039, 0.135)
disc(2.726, 0.05, 0.215, red)
disc(2.726, 0.059, 0.172, white)
box(-0.043, 2.729, 0.065, 0.132, 0.093, 0.011, black)
box(0.068, 2.722, 0.065, 0.071, 0.074, 0.011, black)
for x in (-0.077, 0.072):
    rod((x, 2.671, 0.05), (x, 2.671, 0.084), 0.024, black, 12)
move(start, left - 0.274, 0, 0.408, -0.569)
rod((2.179, 2.345, 0.256), (2.179, 3.116, 0.438), 0.031, iron)
start = len(vertices)
disc(2.92, 0, 0.311, iron)
crossed(2.92, 0.025, 0.303)
box(0, 2.493, 0.001, 0.222, 0.189, 0.029, white)
box(0, 2.492, 0.019, 0.018, 0.14, 0.012, black)
for s in (-1, 1):
    box(s * 0.028, 2.533, 0.019, 0.014, 0.076, 0.011, black, s * 0.79)
move(start, 2.179, 0, 0.456, -0.54)
save("Lama_Street")


# Draw the two designs as flat layers just in front of the metal, keeping
# the imagery independent of the rib spacing and the material on the brick.
def shape(points, z, col):
    add([(x, y, z) for x, y in points], [tuple(range(len(points)))], col)


def ellipse(x, y, rx, ry, z, col, n=32):
    shape([(x + rx * cos(k * 2 * pi / n), y + ry * sin(k * 2 * pi / n)) for k in range(n)], z, col)


def outline(points, z, col, thick):
    for (x, y), (u, v) in pairwise(points):
        d = thick / ((u - x) ** 2 + (v - y) ** 2) ** 0.5
        a, b = (v - y) * d, (x - u) * d
        shape([(x + a, y + b), (u + a, v + b), (u - a, v - b), (x - a, y - b)], z, col)


def scale_art(start, x, w, wall):
    for i in range(start, len(vertices)):
        p, q, r = vertices[i]
        vertices[i] = (x + (w - 0.049) * p, -0.153 + q, 0.207 + 2.622 * r)
    place(start, wall)


def base(wall, x, w):
    start = len(vertices)
    box(x, 1.507, 0.098, w, 2.635, 0.095, "111320")
    for j in range(45):
        h = 0.21 + j * 0.0581
        box(x, h, 0.208, w - 0.022, 0.003, 0.003, "14191f")
    place(start, wall)


for wall, a, b, x, w in bays:
    base(wall, x, w)
save("Lama_Shutters")

# Blue sky lettering across a cratered moon on Minderbroedersstraat.
# Each glyph is a separate contour. The baseline arches up in the middle.
midnight, navy, frost = "101422", "112547", "afecfb"
L = [(0.18, 1), (0.72, 0.973), (0.476, 0.314), (0.974, 0.453), (0.804, 0.076), (0.067, -0.057), (0.03, 0.169)]
A = [
    (0.14, 0.949),
    (0.695, 1.02),
    (0.879, 0.42),
    (0.987, 0.119),
    (0.921, -0.021),
    (0.55, 0.048),
    (0.51, 0.227),
    (0.363, 0.252),
    (0.305, 0.033),
    (-0.012, 0.12),
    (0.068, 0.576),
]
M = [
    (0.037, 0.968),
    (0.309, 1.01),
    (0.504, 0.668),
    (0.689, 0.996),
    (0.916, 1.03),
    (0.989, 0.034),
    (0.683, 0.11),
    (0.598, 0.382),
    (0.479, 0.199),
    (0.312, 0.412),
    (0.279, 0.034),
    (0.026, 0.002),
]
letters = [L, A, M, A]
start = len(vertices)
for i, (r, col) in enumerate(
    [(0.411, "101f31"), (0.383, "12314a"), (0.369, "325679"), (0.358, "0b131e"), (0.346, "728091"), (0.332, "a1a5ab")]
):
    ellipse(0, 0.516, r, r, 0.001 + i * 0.001, col, 48)
for j, (x, y, r) in enumerate(
    [
        (-0.086, 0.769, 0.048),
        (0.123, 0.802, 0.018),
        (0.199, 0.699, 0.035),
        (-0.062, 0.236, 0.026),
        (0.104, 0.275, 0.046),
    ]
):
    ellipse(x, y, r, r * 0.696, 0.007, "5b606b", 12)
    ellipse(x + 0.006, y + 0.002, r * 0.84, r * 0.539, 0.008, "92959c", 12)
for i in range(32):
    x = 0.444 * sin(i * 7.41)
    y = 0.522 + 0.408 * cos(i * 3.86)
    if x * x + (y - 0.5) ** 2 < 0.152:
        continue
    r = 0.006 + 0.005 * ((i * 7) % 4) / 4
    ellipse(x, y, r * 1.59, r * 1.59, 0.004, "147390", 8)
    ellipse(x, y, r, r, 0.005, frost, 8)
    if i % 3 == 0:
        shape([(x - r * 0.36, y), (x, y + 3 * r), (x + r * 0.36, y), (x, y - 3 * r)], 0.006, white)
sign("NIGHT SHOP", -0.366, 0.955, 0.003, 0.218, 0.042, "83a3b8")
for level, (scale, dy, col) in enumerate(
    [(1.29, -0.019, frost), (1.236, -0.02, navy), (1.075, -0.026, "235890"), (1.05, 0.006, navy), (1, 0.006, "5cbded")]
):
    for i, letter in enumerate(letters):
        x0 = -0.416 + i * 0.209

        def glyph(x, y, x0=x0, scale=scale, dy=dy, i=i):
            tilt = (x - 0.5) * 0.043 * (-1 if i > 1 else 1)
            return x0 + 0.209 * (0.5 + (x - 0.5) * scale), 0.453 + (
                0.044 if i in (1, 2) else 0.01
            ) + tilt + dy + 0.262 * (0.5 + (y - 0.5) * scale)

        z = 0.011 + level * 0.004 + i * 0.0008
        shape([glyph(x, y) for x, y in letter], z, col)
        if level == 4:
            # Angular highlights and the two counters in the A's.
            outline([glyph(x, y) for x, y in letter[:3]], z + 0.004, frost, 0.004)
            if letter is A:
                shape([glyph(0.342, 0.428), glyph(0.497, 0.433), glyph(0.432, 0.72)], z + 0.003, navy)
            if letter is L:
                shape(
                    [glyph(0.206, 0.94), glyph(0.67, 0.928), glyph(0.569, 0.691), glyph(0.166, 0.675)],
                    z + 0.002,
                    "4d91c6",
                )
for s in (-1, 1):
    shape(
        [(s * x, y) for x, y in [(0.237, 0.367), (0.316, 0.335), (0.269, 0.257), (0.301, 0.128), (0.225, 0.216)]],
        0.027,
        navy,
    )
    shape(
        [(s * x, y) for x, y in [(0.244, 0.324), (0.296, 0.32), (0.259, 0.26), (0.289, 0.169), (0.238, 0.222)]],
        0.029,
        "c38759",
    )
for i in range(23):

    def ribbon(t, h):
        return t, 0.352 + h - t * t * 0.571

    a, b = (i - 11.5) * 0.0262, (i - 10.5) * 0.0262
    for z, col, h in [(0.032, navy, 0.059), (0.033, "d4a675", 0.049)]:
        shape([ribbon(a, -h), ribbon(b, -h), ribbon(b, h), ribbon(a, h)], z, col)
for i, ch in enumerate("NIGHT SHOP"):
    if ch == " ":
        continue
    u = (i - 4.5) * 0.055
    sign(ch, u, 0.352 - u * u * 0.571, 0.036, 0.034 if ch != "I" else 0.012, 0.047, midnight)
scale_art(start, 0.418, 2.637, front)
save("Lama_Moon")

# The return shows a llama with blue headphones and an orange sky.
# The composition, facial expression and strokes are original.
start = len(vertices)
ink, tan, warm, cream = "241719", "a6532b", "bc6941", "ecb67e"
for i, color in enumerate(
    ["f79432", "e9812f", "d76d24", "c85c23", "a64722", "80331d", "55211b", "381e1c", "201b1a", "17191a"]
):
    bottom = i * 0.101
    shape([(-0.5, bottom), (0.5, bottom), (0.5, bottom + 0.102), (-0.5, bottom + 0.102)], i * 0.0004, color)
# Fleece, neck and cheeks, with a folded collar.
shape(
    [
        (-0.445, 0),
        (-0.418, 0.236),
        (-0.355, 0.362),
        (-0.307, 0.63),
        (-0.047, 0.611),
        (0.024, 0.433),
        (-0.038, 0.232),
        (-0.012, 0.043),
        (-0.019, 0),
    ],
    0.005,
    ink,
)
shape(
    [
        (-0.423, 0),
        (-0.395, 0.233),
        (-0.336, 0.364),
        (-0.303, 0.609),
        (-0.062, 0.611),
        (0.001, 0.429),
        (-0.06, 0.233),
        (-0.034, 0.029),
        (-0.033, 0),
    ],
    0.006,
    tan,
)
shape([(-0.396, 0), (-0.378, 0.23), (-0.3, 0.499), (-0.219, 0.383), (-0.267, 0.034)], 0.007, warm)
for i in range(7):
    outline(
        [(-0.256, 0.295 - 0.043 * i), (-0.19, 0.259 - 0.043 * i), (-0.103, 0.291 - 0.043 * i)], 0.008, "813922", 0.004
    )
ellipse(-0.149, 0.572, 0.248, 0.225, 0.009, ink)
ellipse(-0.139, 0.574, 0.228, 0.209, 0.010, cream)
shape([(-0.072, 0.583), (-0.046, 0.947), (0.076, 0.841), (0.082, 0.577)], 0.011, ink)
shape([(-0.054, 0.592), (-0.028, 0.906), (0.057, 0.834), (0.065, 0.591)], 0.012, "b37450")
# Sloping muzzle, two nostrils, a crooked smile and an ear.
ellipse(0.156, 0.568, 0.259, 0.139, 0.014, ink)
ellipse(0.151, 0.578, 0.253, 0.123, 0.015, "daa26d")
ellipse(0.243, 0.596, 0.153, 0.092, 0.016, cream)
ellipse(0.328, 0.643, 0.024, 0.021, 0.017, ink, 12)
ellipse(0.322, 0.65, 0.01, 0.006, 0.018, "775544", 12)
outline([(0.039, 0.541), (0.16, 0.486), (0.278, 0.49), (0.372, 0.531)], 0.018, ink, 0.006)
shape([(-0.279, 0.644), (-0.243, 0.956), (-0.113, 0.876), (-0.107, 0.694)], 0.012, ink)
shape([(-0.264, 0.66), (-0.225, 0.923), (-0.137, 0.859), (-0.128, 0.694)], 0.013, cream)
shape([(-0.218, 0.71), (-0.207, 0.867), (-0.153, 0.819), (-0.14, 0.694)], 0.014, "c27a5a")
shape(
    [
        (-0.245, 0.722),
        (-0.173, 0.812),
        (-0.006, 0.866),
        (-0.031, 0.814),
        (0.091, 0.799),
        (0.059, 0.763),
        (0.094, 0.694),
        (-0.091, 0.687),
    ],
    0.015,
    ink,
)
shape(
    [
        (-0.223, 0.724),
        (-0.164, 0.801),
        (-0.036, 0.844),
        (-0.057, 0.803),
        (0.063, 0.789),
        (0.038, 0.753),
        (0.067, 0.712),
        (-0.103, 0.704),
    ],
    0.016,
    tan,
)
ellipse(-0.116, 0.617, 0.063, 0.056, 0.017, ink, 16)
ellipse(-0.116, 0.617, 0.055, 0.048, 0.018, "efdcc4", 16)
ellipse(-0.088, 0.616, 0.026, 0.037, 0.019, ink, 14)
ellipse(-0.086, 0.626, 0.009, 0.012, 0.02, white, 10)
outline([(-0.194, 0.667), (-0.112, 0.649), (-0.037, 0.657)], 0.021, ink, 0.013)
# Headband, padded ear cup and loose lead.
curve = [(-0.437 + 0.291 * (1 - cos(t * pi / 20)), 0.53 + 0.342 * sin(t * pi / 20)) for t in range(10)]
outline(curve, 0.022, ink, 0.045)
outline(curve, 0.023, "477b90", 0.032)
outline([(x - 0.009, y + 0.009) for x, y in curve], 0.024, "96c8c8", 0.007)
for r, c in [(0.106, ink), (0.093, "275570"), (0.076, "50889d"), (0.046, "18475c"), (0.032, "92c2c7")]:
    ellipse(-0.376, 0.528, r, r * 1.267, 0.039 - r * 0.1, c)
outline(
    [
        (-0.381, 0.427),
        (-0.378, 0.338),
        (-0.287, 0.244),
        (-0.143, 0.256),
        (-0.102, 0.213),
        (-0.121, 0.132),
        (-0.091, 0.001),
    ],
    0.04,
    ink,
    0.007,
)
for i, letter in enumerate(letters):
    shape([(0.006 + i * 0.111 + x * 0.112, 0.198 + 0.143 * y + (x + i) * 0.011) for x, y in letter], 0.024, ink)
    if letter is A:
        shape(
            [
                (0.006 + i * 0.111 + x * 0.112, 0.198 + 0.143 * y + (x + i) * 0.011)
                for x, y in [(0.341, 0.452), (0.491, 0.439), (0.424, 0.694)]
            ],
            0.026,
            "dc7628",
        )
sign("Nightshop", 0.226, 0.146, 0.027, 0.378, 0.062, ink)
outline([(0.044, 0.094), (0.261, 0.106), (0.412, 0.104)], 0.027, tan, 0.004)
scale_art(start, -2.086, 2.33, side)
save("Lama_Llama")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(root.parent / "static/game/Lama.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
