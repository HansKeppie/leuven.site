"""Brouwersstraat 5 and 7.

blender -b --factory-startup --python cities/leuven/bake/brouwers.py

The snapshot lies near the party wall. Local X runs westwards, positive
depth towards the kerb. Keep the two carriage gates on opposite ends.
"""

import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(272)
paint = "bc766e"
clay = "886651"
stucco = "e8e7df"
metal = "26292d"
black = "1b1c21"
trim = "37383a"
stone = "9e9a90"
grey = "878783"
leaf = "535c4b"
blue = "546477"
zinc = "aaa9ab"
chalk = "e6e1d6"


def finish(name):
    save("Brouwers_" + name)


def face(v, c):
    add(v, [tuple(range(len(v)))], c)


def slab(a, b, lo, hi, d, t, c):
    box((a + b) * 0.5, (lo + hi) * 0.5, d - t * 0.5, b - a, hi - lo, t, c)


def poly(v, r, c):
    for a, b in pairwise(v):
        rod(a, b, r, c, 6)


def level(x, d):
    # Bilinear interpolation of terrain samples in millimetres.
    a, b = min(19.999, max(0, (x + 20) / 2)), min(6.999, max(0, (d + 10) / 2))
    u, v = int(a), int(b)

    def row(j):
        return levels[j][u] * (1 - a + u) + levels[j][u + 1] * (a - u)

    return (row(v) * (1 - b + v) + row(v + 1) * (b - v)) * 0.001


# fmt: off
levels = (
    (165, 166, 168, 170, 171, 173, 175, 178, 184, 189, 194, 200, 205, 211, 216, 222, 227, 233, 233, 228, 223),
    (131, 132, 134, 136, 137, 139, 141, 143, 148, 154, 159, 165, 170, 176, 181, 186, 192, 197, 203, 208, 208),
    (96, 98, 100, 101, 103, 105, 106, 108, 113, 118, 124, 129, 135, 140, 146, 151, 157, 162, 167, 173, 178),
    (62, 64, 66, 67, 69, 71, 72, 74, 77, 83, 88, 94, 99, 105, 110, 116, 121, 127, 132, 138, 143),
    (46, 32, 32, 33, 35, 36, 38, 40, 42, 48, 53, 59, 64, 69, 75, 80, 86, 91, 97, 102, 108),
    (42, 28, 14, 0, 1, 2, 4, 6, 7, 12, 18, 23, 29, 34, 40, 45, 50, 56, 61, 68, 87),
    (38, 24, 10, -4, -18, -31, -30, -28, -27, -23, -18, -12, -7, -1, 4, 10, 18, 37, 56, 74, 93),
    (34, 20, 6, -8, -22, -35, -49, -63, -61, -59, -53, -48, -42, -32, -14, 5, 24, 43, 62, 81, 100),
)
# fmt: on

left = -12.48
join = 0.68
end = 15.03
garage = -16.647
low = -0.765
back = -11.712
eaves = 10.461
next_eaves = 10.036
portal = (-10.566, 2.915, 0.024, 4.163)
carriage = (12.415, 3.239, 0.068, 3.749)


# The left pier and tunnel lead the line of windows by a few centimetres.
def line(x):
    if x < left:
        return 0.02 + (x - left) * 0.0343
    if x < -8.95:
        return 0.02 + (x - left) * 0.01983
    return 0.09 - (x + 8.95) * 0.01543


def fit(i):
    # Apply the change of line to all the mouldings and inset joinery.
    for j in range(i, len(vertices)):
        x, d, y = vertices[j]
        vertices[j] = (x, d - line(x), y)


def bays(a, b, base, top, holes, c):
    mark = len(vertices)
    for x, w, y0, y1 in holes:
        l, r = x - w / 2, x + w / 2
        slab(a, l, base, top, 0, 0.423, c)
        slab(l, r, base, y0, 0, 0.423, c)
        slab(l, r, y1, top, 0, 0.423, c)
        a = r
    slab(a, b, base, top, 0, 0.423, c)
    fit(mark)


# A narrow return from the neighbouring garage closes the corner at 5.
brown = [(-15.657, 1.151, 4.249, 6.132), (-13.621, 1.16, 4.249, 6.132)]
garage_door = (-14.65, 3.179, 0.017, 3.437)
bays(garage, left, low, 3.909, [garage_door], clay)
for k in range(4):
    bays(garage, left, 3.909 + k * 3, 6.909 + k * 3, [(x, w, y + k * 3, h + k * 3) for x, w, y, h in brown], clay)
box(garage + 0.038, 7.573, -5.911, 0.087, 16.664, 11.629, clay)
box(left - 0.143, 7.577, -5.876, 0.226, 16.664, 11.774, clay)
finish("Brick")

# Four tall windows and a wider light over the carriage opening.
centres = [-7.238, -5.027, -2.899, -0.781]
lower = [(x, 1.224, 1.328, 3.694) for x in centres]
middle = [(-10.423, 1.767, 4.814, 7.071)] + [(x, 1.328, 4.828, 7.067) for x in centres]
upper = [(-10.423, 1.245, 7.993, 10.059)] + [(x, 1.247, 7.996, 10.044) for x in centres]
bays(left, join, low, 4.484, [portal] + lower, paint)
bays(left, join, 4.484, 7.637, middle, paint)
bays(left, join, 7.637, eaves, upper, paint)
i = len(vertices)
# A shallow hood and lintel pick out the entrance on both levels.
for y, w, d, h, c in [
    (4.222, 3.528, 0.121, 0.156, "ad635b"),
    (7.294, 2.384, 0.083, 0.162, "a65c58"),
    (7.413, 2.696, 0.184, 0.131, paint),
]:
    box(-10.493, y, d * 0.5, w, h, d, c)
for y in [3.774, 7.158, 10.107]:
    for x in centres:
        box(x, y, 0.014, 1.56, 0.116, 0.032, "b96b62")
for j in range(27):
    box(left + 0.084, 0.791 + 0.359 * j, 0.016, 0.208 + 0.086 * (j % 2), 0.347, 0.045, "ae6963")
fit(i)
finish("Lime")

# Four bays at the foot of number 7 and six across both upper levels.
sashes = [1.874, 4.183, 6.532, 8.832, 12.207, 14.105]
base7 = [(x, 1.347, 1.043, 3.684) for x in sashes[:4]]
middle7 = [(x, 1.312, 4.841, 7.433) for x in sashes]
top7 = [(x, 1.299, 8.456, 9.755) for x in sashes]
bays(join, end, low, 4.204, base7 + [carriage], stucco)
bays(join, end, 4.204, 8.046, middle7, stucco)
bays(join, end, 8.046, next_eaves, top7, stucco)
i = len(vertices)
for y in [4.526, 8.326]:
    box((join + end) / 2, y, 0.041, end - join, 0.038, 0.113, "b3ab9f")
    rod((join, y + 0.026, 0.074), (end, y + 0.026, 0.074), 0.011, metal)
fit(i)
finish("Render")


# Pale sandstone plinth at 5. Smaller weathered blocks and two stone
# guards drawn in front of the jambs at 7.
def courses(a, b, top, n, w, c, shade):
    slab(a, b, -0.452, top, 0.021, 0.036, shade)
    for j in range(n):
        l = a
        r = min(b, l + w * (0.484 if j % 2 else 1))
        while l < b:
            h = (top + 0.168) / n
            box((l + r) * 0.5, -0.168 + (j + 0.5) * h, 0.031, r - l - 0.013, h - 0.013, 0.038, rng.choice(c))
            l = r
            r = min(l + w, b)


i = len(vertices)
for a, b in [(left, -12.019), (-9.111, join)]:
    courses(a, b, 0.712, 4, 0.598, ["beb9ad", "b5b3ab", "c1bbb0", "bdb9ac"], "827d75")
for a, b in [(join, 10.796), (14.034, end)]:
    courses(a, b, 0.991, 8, 0.337, ["bab6ad", "b1aba0", "aba69d", "c1bdb5", "a9a495"], "6d6964")
    box((a + b) * 0.5, 1.003, 0.061, b - a, 0.082, 0.142, "dad3c6")
for x in [-4.844, -0.721, 1.894, 4.169, 6.523, 8.841]:
    box(x, 0.297, 0.049, 0.432, 0.174, 0.026, trim)
    for k in range(4):
        box(x, 0.243 + k * 0.037, 0.069, 0.401, 0.018, 0.018, grey)
fit(i)
for x in [10.84, 14.004]:
    oval(x, 0.246, line(x) + 0.186, 0.142, 0.355, 0.183, stone, 10)
finish("Plinth")


# Depth behind the glazing, opaque curtains in the old salon and
# cooler glints of the opposite tree line in the neighbouring windows.
def sash(hole, n=2, bars=0, transom=0.712, curtain=False, wide=False):
    x, w, lo, hi = hole
    y, h = (lo + hi) * 0.5, hi - lo
    i = len(vertices)
    box(x, y, -0.374, w, h, 0.101, "303334")
    step = (w - 0.084) / n
    for j in range(n):
        u = x + (j - (n - 1) * 0.5) * step
        if curtain:
            for k in range(8):
                box(
                    u + step * ((k + 0.5) / 8 - 0.5),
                    y,
                    -0.276 + 0.015 * cos(k * 2.821),
                    step * 0.129,
                    h - 0.056,
                    0.032,
                    rng.choice(["e2ded1", "d9d4ce", "e4e1d8", "c6c1b6"]),
                    0.002 * (k - 4),
                )
        else:
            box(u, y, -0.281, step - 0.041, h - 0.072, 0.033, rng.choice(["687480", "616e79", "737a80", "5e6872"]))
            box(u, y + 0.317 * h, -0.251, step - 0.021, h * 0.286, 0.026, rng.choice(["84909c", "87949d", "738088"]))
            if not wide:
                # A warm band along the lower panes suggests the other
                # side of the street, interrupted by trees at the park.
                box(
                    u,
                    y - 0.271 * h,
                    -0.249,
                    step - 0.023,
                    h * 0.374,
                    0.025,
                    rng.choice(["5d5954", "655c54", "5b605e"]),
                )
                # Broken silhouettes of the roof and the tree crowns.
                breaks = [rng.uniform(-0.085, 0.085) for _ in range(4)]
                canopy = [
                    y + h * (breaks[min(t // 4, 3)] + 0.075 * sin(t * 0.812) - 0.037 * sin(t * 7.251))
                    for t in range(15)
                ]
                for k in range(14):
                    u1 = u + (k / 14 - 0.5) * (step - 0.027)
                    u2 = u + ((k + 1) / 14 - 0.5) * (step - 0.027)

                    face(
                        [
                            (u1, y - 0.218 * h, -0.195),
                            (u2, y - 0.218 * h, -0.195),
                            (u2, canopy[k + 1], -0.195),
                            (u1, canopy[k], -0.195),
                        ],
                        "50564e",
                    )
                box(u, y - 0.212 * h, -0.194, step - 0.013, 0.038, 0.029, "494c48")
                for k in range(2):
                    box(u + (k - 0.5) * step * 0.43, y - 0.273 * h, -0.209, step * 0.207, 0.13 * h, 0.021, "475058")
        if j:
            box(u - step * 0.5, y, -0.095, 0.079, h, 0.105, black)
    for a in [-1, 1]:
        box(x + a * (w * 0.5 - 0.031), y, -0.117, 0.067, h, 0.127, metal)
        box(x, y + a * (h * 0.5 - 0.033), -0.118, w, 0.066, 0.123, metal)
    if transom:
        box(x, lo + transom * h, -0.086, w, 0.083, 0.102, black)
    for k in range(1, bars + 1):
        box(x, lo + h * (transom or 1) * k / (bars + 1), -0.101, w, 0.024, 0.044, metal)
    box(x, lo - 0.041, -0.052, w + 0.168, 0.091, 0.318, stone if curtain else "aaa79f")
    fit(i)


for k in range(4):
    for x, w, y, h in brown:
        sash((x, w, y + k * 3, h + k * 3), transom=None, wide=True)
for hole in lower + middle + upper:
    sash(hole, n=3 if hole == middle[0] else 2, transom=0.742, curtain=hole in lower)
for hole in base7 + middle7:
    sash(hole, bars=2, transom=0.752)
for hole in top7:
    sash(hole, transom=0.5)
finish("Joinery")


def screen(x, y, d, w, h, c):
    face(
        [(x - w / 2, y - h / 2, d), (x + w / 2, y - h / 2, d), (x + w / 2, y + h / 2, d), (x - w / 2, y + h / 2, d)], c
    )


i = len(vertices)
for x, w, lo, hi in lower + middle + upper + middle7 + base7 + top7:
    screen(x, (lo + hi) / 2, -0.146, w - 0.075, hi - lo - 0.084, "576578" if lo < 4 else "939dad")
for x, w, lo, hi in middle + upper:
    screen(x, lo + 0.454, 0.021, w - 0.028, 0.813, "98a8b4")
fit(i)
finish("Screen")

i = len(vertices)
for x, w, lo, hi in middle + upper:
    for s in [-1, 1]:
        box(x + s * (w / 2 - 0.022), lo + 0.46, 0.02, 0.031, 0.846, 0.037, trim)
        for k in [0.191, 0.721]:
            box(x + s * (w / 2 - 0.025), lo + k, 0.014, 0.063, 0.071, 0.104, zinc)
    rod((x - w / 2, lo + 0.881, 0.023), (x + w / 2, lo + 0.881, 0.023), 0.013, zinc, 6)
# Low pierced metal guards in the small attic windows of the white house.
for x, w, lo, hi in top7:
    for y in [lo + 0.11, lo + 0.434]:
        box(x, y, -0.021, w, 0.033, 0.044, trim)
    for j in range(5):
        u = x + (j - 2) * 0.241
        poly(
            [
                (u - 0.121, lo + 0.18, -0.019),
                (u, lo + 0.437, -0.024),
                (u + 0.121, lo + 0.18, -0.019),
                (u, lo + 0.076, -0.023),
                (u - 0.121, lo + 0.18, -0.019),
            ],
            0.012,
            metal,
        )
        rod((u, lo + 0.201, -0.017), (u, lo + 0.281, -0.017), 0.02, metal)
fit(i)
finish("Rails")

# Close the two streetside volumes above the tile cut. Keep the left
# garage at its higher original height, with a parapet step over 5.
for a, b, h, d in [(garage, left, 15.913, -0.071), (left, join, eaves, -0.011), (join, end, next_eaves, -0.221)]:
    for x in [a + 0.069, b - 0.069]:
        box(x, (h + low) * 0.5, (back + d) * 0.5, 0.137, h - low, d - back, clay if a == garage else grey)
    slab(a, b, low, h, back + 0.253, 0.255, clay)
    i = len(vertices)
    for y, thick, t, c in [
        (h - 0.103, 0.268, 0.122, metal),
        (h - 0.034, 0.467, 0.078, trim),
        (h + 0.068, 0.519, 0.136, metal),
    ]:
        slab(a - 0.014, b + 0.014, y - t * 0.5, y + t * 0.5, thick, t + thick, c)
    fit(i)
slab(garage, left, 15.764, 15.954, 0.066, 11.826, "555454")
finish("Cornice")


def hip(a, b, h, y, d, depth, cut, c):
    # Hipped ridge at 5, with a short triangular end wall below.
    pts = [(a, h, d), (b, h, d), (b, h, depth), (a, h, depth)]
    ridge = (d + depth) * 0.5
    high = [(a + cut, y, ridge), (b - cut, y, ridge)]
    shoulder = 0.48 if a == left else 0.137
    corners = [(x, h + (y - h) * shoulder, z + (ridge - z) * shoulder) for x, _, z in pts]
    for j, k, p, q in [(0, 1, 0, 1), (2, 3, 1, 0)]:
        face([pts[j], pts[k], corners[k], corners[j]], c)
        face([corners[j], corners[k], high[q], high[p]], c)
    for j, k, index in [(3, 0, 0), (1, 2, 1)]:
        face([pts[j], pts[k], corners[k], corners[j]], "9a7c6d" if a == left else "9b9691")
        face([corners[j], corners[k], high[index]], c)
        for l in [j, k]:
            rod(corners[l], high[index], 0.083, c)
    rod(high[0], high[1], 0.104, c)
    for i in range(1, 36):
        f = i / 36
        u = a + (b - a) * f
        t = shoulder + (1 - shoulder) * max(0, min(1, (u - a) / cut, (b - u) / cut))
        rod((u, h, d), (u, h + (y - h) * t, d + (ridge - d) * t), 0.022, c, 5)


hip(left, join, eaves + 0.064, 14.174, 0.043, back, 2.81, "a15435")
hip(join, end, next_eaves + 0.041, 13.653, -0.104, back, 0.669, "515055")
finish("Tile")

# A short white carriage passage at 5. The left gate leaf is nearly
# shut while the right one folds back against the wall.
pale = "ddd9cb"
for x in [-12.166, -8.981]:
    box(x, 1.916, -4.251, 0.286, 4.479, 8.231, pale)
    box(x, 0.123, -4.253, 0.356, 0.458, 8.293, grey)
    for k in range(5):
        box(x, 2.073, -1.021 - 1.534 * k, 0.291, 4.163, 0.057, "bebcaf")
box(portal[0], 4.287, -4.314, 3.271, 0.248, 8.112, pale)
box(portal[0], 1.927, -8.419, 3.373, 4.751, 0.139, "696868")
box(portal[0], 1.113, -8.327, 2.196, 2.174, 0.115, "4d4f4f")
for d in [-1.873, -4.797, -7.544]:
    box(portal[0], 4.104, d, 0.71, 0.12, 0.19, "90908b")
    box(portal[0], 4.027, d, 0.67, 0.037, 0.153, "f2e7ca")
finish("Tunnel")


# Black steel gate leaves and their hinges.
def gate(x, d, angle, sign):
    i = len(vertices)
    w = 1.397
    for j in range(3):
        box(sign * w * 0.5, 0.561 + j * 1.061, 0, w, 1.051, 0.051, "49484a")
    for j in range(4):
        box(sign * w * 0.5, 0.034 + j * 1.067, 0.002, w + 0.038, 0.061, 0.092, black)
    for u in [0, w]:
        box(sign * u, 1.653, 0, 0.063, 3.213, 0.094, black)
    for y in [0.34, 1.536, 2.835]:
        rod((0, y, 0), (0, y + 0.112, 0), 0.059, trim)
    box(sign * 1.293, 1.051, 0.051, 0.056, 0.183, 0.026, grey)
    poly([(sign * 1.293, 1.061, 0.063), (sign * 1.293, 1.061, 0.11), (sign * 1.163, 1.061, 0.11)], 0.014, zinc)
    move(i, x, 0.082, d, angle)


gate(-11.989, -0.116, 0.122, 1)
gate(-9.161, -0.087, -1.487, -1)

# Number 7 has a full-height slatted gate behind a shallow white reveal.
i = len(vertices)
box(12.415, 1.875, -0.31, 3.24, 3.775, 0.139, "18191d")
for j in range(17):
    x = 10.918 + j * 0.187
    box(x, 1.811, -0.203, 0.166, 3.459, 0.094, "424145" if j % 2 else "3f4043")
    box(x, 1.803, -0.144, 0.027, 3.423, 0.032, trim)
    for y in [0.392, 2.987]:
        rod((x, y, -0.132), (x, y, -0.115), 0.017, grey, 6)
for x in [10.854, 12.41, 13.982]:
    box(x, 1.816, -0.151, 0.081, 3.482, 0.071, black)
box(12.411, 3.612, -0.115, 3.231, 0.249, 0.149, trim)
rod((12.411, 3.59, -0.068), (12.411, 3.59, 0.04), 0.108, black, 12)
for side in [-1, 1]:
    x = 12.427 + side * 0.131
    poly([(x, 0.994, -0.156), (x, 0.994, -0.018), (x, 1.328, -0.018), (x, 1.328, -0.156)], 0.019, grey)
# A small no-parking disc and the brass plate beside the gate.
red = "d14c44"
for d, radius, colour in [(-0.109, 0.136, chalk), (-0.098, 0.131, red), (-0.087, 0.108, "354f9e")]:
    rod((11.282, 1.75, d - 0.015), (11.282, 1.75, d), radius, colour, 24)
rod((11.205, 1.827, -0.085), (11.359, 1.673, -0.085), 0.015, red)
box(10.536, 1.565, 0.018, 0.183, 0.133, 0.03, "bea064")
for s in [-1, 1]:
    rod((10.536 + s * 0.074, 1.565, 0.031), (10.536 + s * 0.074, 1.565, 0.035), 0.006, trim)
# Beside 5 the garage is a dark rolling shutter.
box(garage_door[0], 1.724, -0.243, 3.179, 3.425, 0.111, metal)
for i0 in range(22):
    box(garage_door[0], 0.139 + i0 * 0.151, -0.165, 3.167, 0.14, 0.053, "39393c")
box(garage_door[0], 3.286, -0.071, 3.189, 0.294, 0.131, "333338")
fit(i)
finish("Gates")

# Eleven individual letter flaps under the first sash. Keep all personal
# names and the small paper labels illegible.
i = len(vertices)
for n, y in [(6, 1.128), (5, 0.847)]:
    for j in range(n):
        x = -7.287 + (j - 2.5) * 0.212
        box(x, y, 0.116, 0.205, 0.274, 0.196, black)
        box(x, y, 0.214, 0.19, 0.249, 0.011, trim)
        box(x, y + 0.051, 0.228, 0.166, 0.037, 0.026, "17191d")
        box(x, y + 0.068, 0.244, 0.174, 0.011, 0.021, "45464a")
        box(x - 0.036, y - 0.051, 0.224, 0.069, 0.021, 0.01, "b1ae9f")
        rod((x + 0.061, y - 0.051, 0.225), (x + 0.061, y - 0.051, 0.234), 0.011, zinc)
# Call unit, number and vertical drain on the pier between gate and bank.
box(-8.599, 1.609, 0.029, 0.291, 0.291, 0.058, black)
sign("5", -8.599, 1.609, 0.064, 0.126, 0.184, "f7f5e6")
box(-8.601, 1.308, 0.028, 0.123, 0.241, 0.054, metal)
box(-8.601, 1.308, 0.061, 0.108, 0.216, 0.018, grey)
for j in range(3):
    box(-8.601, 1.358 - 0.021 * j, 0.073, 0.064, 0.007, 0.008, black)
rod((-8.601, 1.261, 0.062), (-8.601, 1.261, 0.084), 0.023, trim)
for x, h in [(-8.324, 10.452), (0.728, 10.037), (14.909, 10.081)]:
    poly([(x, -0.116, 0.074), (x, h - 0.466, 0.074), (x, h - 0.212, 0.352), (x, h, 0.352)], 0.061, metal)
    for j in range(6):
        y = 0.383 + j * 1.691
        rod((x, y, 0.074), (x, y + 0.068, 0.074), 0.074, trim)
fit(i)
finish("Letters")


# Two parked city bicycles in the visible part of the private passage.
# Align their wheels to the same grade as the paving under them.
def cycle(x, d, frame):
    i = len(vertices)

    def loop(cx, cy, z, r, c, radius):
        poly([(cx + r * cos(k * pi / 13), cy + r * sin(k * pi / 13), z) for k in range(27)], radius, c)

    for j in [-1, 1]:
        u = j * 0.523
        loop(u, 0.345, 0, 0.327, black, 0.018)
        loop(u, 0.345, 0, 0.299, zinc, 0.009)
        for k in range(7):
            a = k * pi / 7
            rod(
                (u + cos(a) * 0.292, 0.345 + sin(a) * 0.292, 0),
                (u - cos(a) * 0.292, 0.345 - sin(a) * 0.292, 0),
                0.003,
                grey,
                4,
            )
        rod((u, 0.345, -0.062), (u, 0.345, 0.062), 0.033, grey)
    chain = (-0.091, 0.337, 0)
    seat = (-0.249, 0.842, 0)
    bars = (0.399, 0.851, 0)
    poly([(-0.523, 0.345, 0), seat, chain, bars, (0.523, 0.345, 0)], 0.024, frame)
    poly([seat, bars], 0.019, frame)
    poly([(-0.523, 0.345, 0), chain], 0.021, metal)
    loop(-0.091, 0.337, 0.064, 0.12, "86817b", 0.011)
    rod((-0.195, 0.421, 0.064), (0.013, 0.253, 0.064), 0.019, grey)
    for u, y in [(-0.195, 0.421), (0.013, 0.253)]:
        box(u, y, 0.112, 0.064, 0.031, 0.128, trim)
    rod(seat, (-0.291, 0.966, 0), 0.017, zinc)
    oval(-0.281, 0.977, 0, 0.126, 0.033, 0.08, "413032", 9)
    rod(bars, (0.366, 1.065, 0), 0.018, zinc)
    poly([(0.27, 1.106, -0.274), (0.365, 1.062, -0.134), (0.365, 1.062, 0.134), (0.27, 1.106, 0.274)], 0.014, zinc)
    for s in [-1, 1]:
        rod((0.27, 1.106, 0.274 * s), (0.295, 1.099, 0.213 * s), 0.021, black)
        poly(
            [
                (-0.598, 0.359, 0.042 * s),
                (-0.773, 0.736, 0.054 * s),
                (-0.412, 0.736, 0.054 * s),
                (-0.497, 0.336, 0.042 * s),
            ],
            0.011,
            grey,
        )
    box(-0.738, 0.718, 0, 0.076, 0.049, 0.097, "95342c")
    rod((-0.165, 0.295, 0), (-0.397, 0, 0.19), 0.013, metal, 6)
    move(i, x, 0, d, pi * 0.5)
    for j in range(i, len(vertices)):
        a, b, v = vertices[j]
        vertices[j] = (a, b, v + level(a, -b) + 0.034)


cycle(-10.376, -3.246, "466b76")
cycle(-11.218, -3.923, "ac7648")
finish("Cycles")


# Pale slabs at the walls, a dashed line down the red cycle strip,
# and the pale stone edge before the street's parking bays.
def surface(a, b, d0, d1, m, n, c, h=0.034, gap=0):
    for i in range(m):
        for j in range(n):
            pts = []
            for k, l in [(0, 0), (0, 1), (1, 1), (1, 0)]:
                x = a + (b - a) * (i + k) / m + (1 - 2 * k) * gap
                d = line(x) + d0 + (d1 - d0) * (j + l) / n + (1 - 2 * l) * gap
                pts.append((x, level(x, d) + h, d))
            add(pts, [(0, 1, 2), (2, 3, 0)], rng.choice(c))


surface(-12.025, -9.108, -8.46, 0.014, 4, 9, ["8b8680", "928c85", "888179"])
surface(10.764, 14.074, -0.39, 0.013, 4, 2, ["8e8474", "807972"])
surface(garage, end, -0.027, 3.017, 25, 4, ["6d695f"], 0.021)
surface(garage, end, 0, 1.598, 59, 4, ["9e9a90", "9c9587", "99948a", "aaa498", "908b82"], gap=0.006)
for i in range(8):
    surface(
        garage,
        end,
        1.61 + i * 0.136,
        1.61 + (i + 1) * 0.136,
        102 + i % 2,
        1,
        ["8b6a60", "896357", "956e62", "98766c"],
        gap=0.005,
    )
surface(garage, end, 2.711, 3.022, 44, 1, ["a19f96", "a6a296"], gap=0.005)
for i in range(31):
    surface(-16.389 + i, -16.014 + i, 1.587, 1.658, 1, 1, ["e0ddca"], 0.041)
# Contact shading under the parked tyres.
for x, d in [(-10.376, -3.246), (-11.218, -3.923)]:
    for s in [-1, 1]:
        t = d + s * 0.523
        oval(x, level(x, t) + 0.034, t, 0.085, 0.007, 0.19, "665f56", 8)
finish("Footway")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Brouwers.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
