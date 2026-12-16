"""Atelier Lotte Martens, Paternosterstraat 16.

blender -b --factory-startup --python cities/leuven/bake/martens.py

X increases north-west along the pavement. Z is positive out into the
street from the two projecting garage wings. Dimensions are in metres.
"""

import sys
from math import ceil, cos, pi, sin, tau
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(325)
left, right = -13.637, 13.637
sw, nw = -6.144, 6.007
eaves = 4.053
ridge = 6.413
court = -4.502
gates = (-3.878, -0.05, 3.8)
cream = "ede7da"
white = "faf6ec"
tile = "966352"
rust = "965639"
brick = "aa684f"
metal = "97938d"
lead = "5a5654"
grey = "aaa39a"
dark = "272a2c"
shutter = "225646"
edge = "173935"
oak = "78604d"
stone = "978d83"


def finish(name):
    save("Martens_" + name)


def slab(a, b, lo, hi, d, t, c):
    box((a + b) * 0.5, (lo + hi) * 0.5, d, b - a, hi - lo, t, c)


def face(p, c):
    add(p, [tuple(range(len(p)))], c)


def rib(a, b, r, c):
    rod(a, b, r, c, 7)


def pipe(x, z):
    for lo, hi, c in [(-0.56, 0.919, dark), (0.895, eaves, cream)]:
        rod((x, lo, z), (x, hi, z), 0.055, c)
    for y in (0.887, 1.96, 3.521):
        rod((x, y, z), (x, y + 0.036, z), 0.063, lead)


# The centre gate row sits a full return behind the end doorways.
# Keep the rear air well open to the sky on the original map footprint.
for a, b, d, span in ((left, sw, 0, 6.061), (nw, right, 0, 6.152), (-6.19, 6.055, court, 3.116)):
    xs = gates if d else [(a + b) * 0.5]
    start = a
    for x in xs:
        slab(start, x - span / 2, -0.829, eaves, d - 0.147, 0.294, brick)
        start = x + span / 2
        slab(x - span / 2, start, 3.148, eaves, d - 0.15, 0.299, brick)
    slab(start, b, -0.829, eaves, d - 0.147, 0.294, brick)
for x, w in ((-9.735, 8.018), (9.615, 8.046)):
    box(x, 1.609, -20.221, w, 4.882, 20.36, brick)
    side = 1 if x > 0 else -1
    box(x + side * 3.877, 1.61, -5.151, 0.25, 4.885, 10.273, brick)
    box(x - side * 3.877, 1.61, -7.521, 0.25, 4.885, 5.566, brick)
# Close the solid volumes behind the doors, leaving the left lane clear.
box(1.775, 1.775, -10.942, 7.953, 4.54, 12.231, brick)
slab(-5.947, 5.712, -0.654, eaves, -17.346, 0.258, brick)
box(-6.681, 4.803, -8.179, 0.576, 4.533, 0.676, brick)
finish("Brick")

# At this heading x + z is almost constant down the return.
# The diagonal brick material spaces the joints in world X instead.
for x in (sw - 0.141, nw + 0.141):
    box(x, 1.635, -2.324, 0.282, 4.836, 4.632, brick)
finish("Diagonal")

# Return windows and blank boards. The hanging fabric on the
# south return has a small two-colour print and asymmetric hems.
for side, x in [(1, sw), (-1, nw)]:
    first = len(vertices)
    box(0, 0.134, 0.009, 4.451, 0.739, 0.072, stone)
    box(0, 2.788, 0.037, 2.988, 0.836, 0.106, lead)
    for j in range(3):
        q = (j - 1) * 0.94
        box(q, 2.806, 0.105, 0.894, 0.633, 0.041, ["3f4446", "43454a", "373c42"][j])
        box(q, 2.517, 0.132, 0.796, 0.035, 0.038, "605d59")
    box(0, 2.347, 0.124, 3.104, 0.126, 0.243, stone)
    box(0, 3.266, 0.117, 3.201, 0.196, 0.239, cream)
    box(0, 3.166, 0.149, 3.197, 0.02, 0.217, lead)
    for t in (-1, 1):
        box(t * 1.471, 1.564, 0.046, 0.039, 1.278, 0.036, metal)
        box(0, 1.564 + t * 0.627, 0.044, 2.964, 0.039, 0.037, metal)
    if side == 1:
        for i in range(14):
            a, b = i * 0.081 - 1.189, (i + 1) * 0.081 - 1.189

            def fold(x, h):
                return (x, h + 0.044 * sin(x * 5), 0.179 + 0.024 * sin(x * 17))

            face(
                [fold(a, 0.792), fold(b, 0.792), fold(b, 2.173), fold(a, 2.173)],
                rng.choice([cream, "f4f0e2", "e8e4de"]),
            )
        for i in (-1, 1):
            box(-0.628 + i * 0.239, 1.511, 0.212, 0.267, 0.494, 0.015, "ce9d83", -0.37 * i)
            box(-0.628 + i * 0.093, 1.192, 0.214, 0.079, 0.477, 0.014, "62798c", i * 0.112)
        oval(-0.628, 1.882, 0.209, 0.118, 0.123, 0.009, oak, 8)
    move(first, x, 0, -2.218, side * pi / 2)
    pipe(x + 0.101 * side, -0.238)
    pipe(x + 0.101 * side, court + 0.133)
    pipe(x - 7.231 * side, 0.091)
box(-6.682, 7.096, -8.179, 0.715, 0.131, 0.827, grey)
turned(-6.685, 7.136, -8.177, [(0, 0.139), (0.227, 0.13), (0.23, 0.18), (0.269, 0.179)], lead, 10)
finish("Returns")

# Each of the two wide outer shutters has a row of translucent
# lights, unlike the three narrower shallow-arched courtyard bays.
for x, w, d in [((left + sw) / 2, 6.061, 0), ((nw + right) / 2, 6.152, 0)] + [(x, 3.116, court) for x in gates]:
    top = 3.302 if d else 3.386
    for side in (-1, 1):
        box(x + side * (w / 2 - 0.064), 1.277, d - 0.05, 0.143, 4.021, 0.285, grey)
        box(x + side * (w / 2 - 0.153), 1.461, d - 0.063, 0.042, 3.584, 0.049, lead)
        for h in (0.816, 1.98, 3.134):
            box(x + side * (w / 2 - 0.064), h, d + 0.093, 0.146, 0.008, 0.005, lead)
    if d:
        for i in range(29):
            f = (i - 14) / 14
            y = top - 0.098 * f * f
            box(x + f * 1.476, y + 0.131, d, 0.099, 0.272, 0.058, rng.choice([rust, brick, "aa654e"]), -0.118 * f)
            box(x + f * 1.476, y - 0.06, d + 0.006, 0.113, 0.153, 0.064, shutter, -0.118 * f)
    else:
        box(x, top, d, w, 0.172, 0.143, stone)
        box(x, top - 0.158, d - 0.014, w - 0.233, 0.165, 0.064, lead)
    for side in (-1, 1):
        box(x + side * (w / 2 + 0.24), -0.197, d + 0.019, 0.489, 1.054, 0.073, stone)
    if x == gates[0]:
        continue
    box(x, 1.174, d - 0.192, w - 0.166, 4.047, 0.082, edge)
    for i in range(27):
        y = 3.134 - 0.142 * i
        box(x, y, d - 0.129, w - 0.306, 0.135, 0.053, rng.choice([shutter, "255745", "245546"]))
        if i % 4 == 0:
            box(x, y - 0.067, d - 0.094, w - 0.314, 0.012, 0.017, edge)
    if not d:
        box(x, 2.651, -0.082, w - 0.481, 0.443, 0.062, edge)
        for i in range(6):
            q = x + (i - 2.5) * (w - 0.461) / 6
            box(q, 2.651, -0.049, (w - 0.696) / 6, 0.366, 0.022, rng.choice(["666963", "757471", "6b6c66"]))
            box(q, 2.507, -0.034, (w - 0.746) / 6, 0.041, 0.013, "77736d")
    # Small enamel labels, handles and parking decals.
    box(x, 1.733, d - 0.083, 0.368, 0.114, 0.032, "426490" if x > 0 else cream)
    for y in (1.714, 1.752):
        box(x, y, d - 0.061, 0.277, 0.012, 0.016, cream if x > 0 else stone)
    rod((x, 1.491, d - 0.087), (x, 1.491, d - 0.056), 0.127, "b9473d", 16)
    rod((x, 1.491, d - 0.056), (x, 1.491, d - 0.045), 0.1, cream, 16)
    sign("P", x, 1.49, d - 0.042, 0.062, 0.1, dark)
    box(x, 1.49, d - 0.035, 0.213, 0.023, 0.009, "a3332d", -0.789)
    box(x, 1.178, d - 0.06, 0.172, 0.038, 0.059, metal)
# The wing with the single enamel disc is on the left.
rod((-6.527, 1.841, 0.016), (-6.527, 1.841, 0.074), 0.205, "bd5540", 24)
rod((-6.527, 1.841, 0.074), (-6.527, 1.841, 0.084), 0.16, cream, 24)
box(-6.527, 1.827, 0.093, 0.173, 0.079, 0.012, dark)
box(-6.527, 1.887, 0.093, 0.117, 0.063, 0.012, dark)
box(-6.527, 1.88, 0.104, 0.087, 0.031, 0.011, cream)
for x in (-6.603, -6.451):
    box(x, 1.766, 0.094, 0.035, 0.062, 0.01, dark)
box(-6.554, 1.45, 0.036, 0.082, 0.14, 0.109, "c19545")
box(6.383, 1.328, 0.147, 0.454, 0.398, 0.242, "a7a5a1")
box(6.383, 1.531, 0.142, 0.491, 0.049, 0.294, lead)
box(6.383, 1.413, 0.274, 0.383, 0.037, 0.021, dark)
sign("16", 6.383, 1.297, 0.279, 0.136, 0.101, cream)
finish("Gates")


def level(x, d):
    # Bilinear interpolation of terrain samples in millimetres.
    a, b = min(19.999, max(0, (x + 20) / 2)), min(11.999, max(0, (d + 16) / 2))
    u, v = int(a), int(b)

    def row(j):
        return levels[j][u] * (1 - a + u) + levels[j][u + 1] * (a - u)

    return (row(v) * (1 - b + v) + row(v + 1) * (b - v)) * 0.001


levels = (
    (907, 844, 782, 719, 656, 594, 531, 468, 406, 343, 280, 218, 155, 92, 30, -29, -76, -123, -171, -218, -263),
    (869, 807, 744, 681, 619, 556, 493, 431, 368, 306, 243, 180, 118, 55, -6, -53, -101, -148, -195, -243, -290),
    (832, 769, 707, 644, 581, 519, 456, 393, 331, 268, 205, 143, 80, 17, -30, -78, -125, -172, -220, -267, -315),
    (794, 732, 669, 606, 544, 481, 419, 356, 293, 231, 168, 105, 43, -7, -55, -102, -150, -197, -244, -292, -339),
    (757, 694, 632, 569, 506, 444, 381, 318, 256, 193, 130, 68, 16, -32, -79, -127, -174, -221, -269, -316, -364),
    (713, 656, 594, 532, 469, 406, 344, 281, 218, 156, 93, 38, -9, -56, -104, -151, -199, -246, -293, -341, -388),
    (669, 612, 555, 494, 431, 369, 306, 244, 181, 118, 61, 14, -34, -81, -128, -176, -223, -271, -318, -365, -413),
    (626, 568, 511, 453, 394, 331, 269, 206, 143, 84, 37, -11, -58, -105, -153, -200, -248, -295, -342, -390, -437),
    (582, 525, 467, 410, 352, 294, 231, 169, 107, 60, 12, -35, -83, -130, -177, -225, -272, -320, -367, -414, -462),
    (539, 481, 424, 366, 309, 251, 194, 131, 83, 35, -12, -60, -107, -154, -202, -249, -297, -344, -391, -439, -486),
    (495, 438, 383, 328, 273, 219, 164, 107, 58, 11, -37, -84, -132, -179, -226, -274, -321, -369, -416, -463, -511),
    (482, 428, 373, 318, 264, 209, 152, 95, 37, -14, -61, -109, -156, -203, -251, -298, -346, -393, -441, -488, -535),
    (473, 418, 363, 309, 254, 198, 140, 82, 24, -33, -86, -133, -181, -228, -275, -323, -370, -418, -465, -512, -560),
)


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


# Open left gate. The visitor sees the shutter overhead, plaster at the
# foot of the brick and a dim lane. The covered drive ends in shadow.
x = gates[0]
box(x, 3.019, -6.12, 2.922, 0.097, 3.019, shutter)
for i in range(13):
    box(x, 2.956, -4.717 - 0.233 * i, 2.881, 0.048, 0.045, edge)
for side in (-1, 1):
    u = x + side * 1.548
    box(u, 1.611, -10.774, 0.126, 3.664, 12.054, "674637")
    box(u - side * 0.065, 0.481, -10.774, 0.045, 0.882, 12.052, "696466")
    box(u - side * 0.137, 2.856, -6.144, 0.079, 0.161, 3.099, lead)
    box(u - side * 0.087, 1.583, -4.713, 0.093, 2.61, 0.111, metal)
    for d in (-5.672, -7.294, -8.916, -10.538):
        box(u - side * 0.065, 2.364, d, 0.044, 0.645, 1.358, "372f2e")
        for a in (-1, 1):
            box(u - side * 0.1, 2.378, d + 0.327 * a, 0.023, 0.55, 0.603, "696564")
box(x, 3.267, -10.696, 3.047, 0.139, 11.947, "443832")
box(x, 1.747, -16.762, 3.112, 3.227, 0.327, "2a2527")
for d in (-8.01, -10.429, -12.848, -15.267):
    box(x, 3.115, d, 3.002, 0.274, 0.211, "362b27")
    box(x, 2.963, d, 1.317, 0.059, 0.089, "aba394")

# The underlying cobbles climb toward the back wall. Darken the
# concrete lane in sections and carry the low courses into the shade.
for i in range(8):
    d = -4.517 - i * 1.52
    shade = ["82756a", "7d7066", "776a60", "706459", "685d55", "605449", "594f44", "544a41"][i]
    face(
        [
            (q, level(q, w) + 0.048 + (-4.517 - w) * 0.011, w)
            for q, w in [(-5.351, d), (-5.351, d - 1.52), (-2.401, d - 1.52), (-2.401, d)]
        ],
        shade,
    )
    for side in (-1, 1):
        for j in range(19):
            u = x + side * 1.48
            y = 1.006 + j * 0.085
            face([(u, y, d), (u, y, d - 1.52), (u, y + 0.008, d - 1.52), (u, y + 0.008, d)], "805746")
            for k in range(6):
                w = d - (0.07 + 0.24 * k + 0.12 * (j % 2))
                face(
                    [(u, y + 0.008, w), (u, y + 0.008, w + 0.009), (u, y + 0.085, w + 0.009), (u, y + 0.085, w)],
                    "805746",
                )
# Blue enamel address and fine white rim on the brick pier.
for z, w, h, c in [(0.029, 0.278, 0.193, cream), (0.046, 0.256, 0.171, "243974")]:
    box(-5.826, 1.924, court + z, w, h, 0.027, c)
sign("16", -5.826, 1.924, court + 0.064, 0.134, 0.106, white)
finish("Passage")

# Hipped roof sections around the courtyard. The three front dormers
# have paired lights, flared white sides and their own miniature hips.
lip = 4.124
for a, b in ((left - 0.096, sw + 0.168), (nw - 0.168, right + 0.096)):
    r = (a + b) * 0.5
    p, q = (r, ridge, -3.641), (r, ridge, -26.85)
    c, e = (a, lip, 0.177), (b, lip, 0.177)
    f, g = (a, lip, -30.479), (b, lip, -30.479)
    for points in [[c, e, p], [e, g, q, p], [g, f, q], [f, c, p, q]]:
        face(points, tile)
    for first, last in [(p, q), (p, c), (p, e), (q, f), (q, g)]:
        rib(first, last, 0.074, "a6765e")
    for j in range(1, 12):
        t = j / 12
        z = 0.177 - t * 3.818
        y = lip + t * (ridge - lip)
        rib((a + t * (r - a), y, z), (b - t * (b - r), y, z), 0.024, "895240")
for front, back in ((-4.308, -8.187), (-17.532, -13.775)):
    face([(-9.57, lip, front), (9.554, lip, front), (9.554, ridge, back), (-9.57, ridge, back)], tile)
    rib((-9.57, ridge, back), (9.554, ridge, back), 0.066, "ae7356")
    if front > back:
        for j in range(1, 12):
            t = j / 12
            d = front + (back - front) * t
            y = lip + (ridge - lip) * t
            rib((-5.973 - 3.698 * t, y, d), (5.837 + 3.777 * t, y, d), 0.023, "835341")
for x in gates:
    a = x - 0.706
    b = x + 0.706
    p = (x, 5.763, -5.716)
    for points in [
        [(a, 5.329, -4.855), (b, 5.329, -4.855), p],
        [(b, 5.329, -4.855), (b, 5.329, -6.946), (x, 5.763, -7.151), p],
        [(a, 5.329, -4.855), (a, 5.329, -6.946), (x, 5.763, -7.151), p],
    ]:
        face(points, "895540")
    for i in (-1, 1):
        rib((x + i * 0.706, 5.329, -4.855), p, 0.035, "845341")
finish("Tile")
box(0, 6.395, -10.988, 19.584, 0.03, 5.599, "736966")
box(0, 3.973, -7.524, 27.295, 0.148, 5.59, lead)
for a, b in [(left, sw), (nw, right)]:
    box((a + b) / 2, 3.973, -2.465, b - a, 0.151, 4.943, lead)
    for y, h, d, w, c in [
        (4.007, 0.215, 0.066, 0.247, cream),
        (4.109, 0.064, 0.156, 0.096, white),
        (3.898, 0.033, 0.066, 0.229, metal),
    ]:
        box((a + b) / 2, y, d, b - a + 0.25, h, w, c)
        box((sw if b == sw else nw) + (1 if b == sw else -1) * d, y, -2.196, w, h, 4.681, c)
        if b == sw:
            box(-0.07, y, court + d, nw - sw, h, w, c)
for side, x in [(1, sw + 0.168), (-1, nw - 0.171)]:
    rib((x, lip + 0.04, -4.308), (x - side * 3.681, ridge + 0.063, -8.181), 0.093, metal)
for x in gates:
    box(x, 4.943, -5.765, 1.214, 0.786, 1.612, cream)
    box(x, 4.543, -4.981, 1.283, 0.078, 0.147, grey)
    box(x, 5.299, -4.893, 1.405, 0.074, 0.115, white)
    for i in (-1, 1):
        box(x + i * 0.268, 4.923, -4.968, 0.452, 0.541, 0.067, lead)
        box(x + i * 0.268, 4.923, -4.913, 0.41, 0.483, 0.042, "465663")
        box(x + i * 0.268, 5.024, -4.886, 0.391, 0.021, 0.022, "617583")
        box(x + i * 0.533, 4.936, -4.924, 0.086, 0.741, 0.079, white)
        box(x + i * 0.611, 5.258, -5.793, 0.063, 0.133, 1.758, cream)
    box(x, 4.929, -4.895, 0.054, 0.711, 0.069, white)
finish("Dormers")


# Red-grey herringbone clinker. Fit individual blocks to the slope.
def field(x0, x1, d0, d1, shade):
    paving(x0, x1, d0, d1, "786e67", 0.025)
    step = 0.154
    for i in range(-1, ceil((x1 - x0) / step)):
        for j in range(-1, ceil((d1 - d0) / step)):
            turn = (i - j) % 4
            if turn in (1, 2):
                continue
            a = x0 + step * i
            b = d0 + step * j
            x = max(x0, a) + 0.003
            d = max(d0, b) + 0.003
            u = min(x1, a + step * (2 if turn == 0 else 1)) - 0.003
            z = min(d1, b + step * (1 if turn == 0 else 2)) - 0.003
            if u > x and z > d:
                paving(x, u, d, z, rng.choice(shade), 0.032)


field(-6.146, 6.007, -4.517, 0.016, ["a28173", "9a7567", "a27c6d", "947568", "ab8673"])
field(-13.67, 13.67, 0.016, 4.181, ["b5a494", "c59479", "b1a092", "b7a99a", "c99e88", "ae9c8d", "b19e8e"])
field(-13.67, 13.67, 4.34, 7.55, ["b7a89d", "b99781", "b1a092", "b7a99a", "bf937d", "ae9c8d", "b19e8e"])
paving(-13.67, 13.67, 4.179, 4.342, "a39a8b", 0.035)
for x in (-7.397, -0.796, 7.596):
    paving(x - 0.162, x + 0.162, 4.151, 4.391, lead, 0.046)
    for j in range(9):
        u = x - 0.136 + j * 0.034
        paving(u, u + 0.017, 4.172, 4.374, dark, 0.053)
paving(-2.056, -1.421, -3.094, -2.445, lead, 0.042)
paving(-2.017, -1.46, -3.051, -2.496, "725951", 0.048)
for x in (-9, 2.14, 6.76, 12.64):
    d = 3.39
    paving(x - 0.74, x + 0.74, d - 0.749, d + 0.749, "7d776d", 0.044)
    paving(x - 0.68, x + 0.68, d - 0.685, d + 0.685, "454643", 0.05)
    for j in range(48):
        a = j * tau / 48
        p = []
        for r, t in ((0.196, -0.029), (0.635, -0.024), (0.635, 0.024), (0.196, 0.029)):
            u = x + r * cos(a + t)
            z = d + r * sin(a + t)
            p.append((u, level(u, z) + 0.057, z))
        face(p, "252828")
finish("Forecourt")

# Slatted wood seats and rectangular planters between the last two trees.
for x in (8.874, 10.148):
    first = len(vertices)
    for i in range(8):
        box(0, 0.468, (i - 3.5) * 0.084, 1.235, 0.06, 0.073, rng.choice([oak, "866c55", "90765a"]))
    for s in (-1, 1):
        for t in (-1, 1):
            box(0.49 * s, 0.207, 0.25 * t, 0.06, 0.459, 0.067, dark)
        box(s * 0.476, 0.407, 0, 0.068, 0.071, 0.695, lead)
    move(first, x, level(x, 3.443) + 0.047, 3.443)
for x in (7.857, 11.154):
    y = level(x, 3.443) + 0.026
    box(x, y + 0.376, 3.443, 0.723, 0.696, 0.762, dark)
    for j in range(9):
        box(x, y + 0.078 + j * 0.082, 3.443, 0.762, 0.069, 0.802, "908a7c")
    box(x, y + 0.745, 3.443, 0.681, 0.025, 0.707, oak)
    for i in range(28):
        t = rng.random() * tau
        a = x + 0.241 * cos(t)
        d = 3.443 + 0.244 * sin(t)
        rib((x, y + 0.732, 3.443), (a, y + rng.uniform(0.872, 1.211), d), 0.021, "626540")
for x, d, r in [(-6.859, 0.557, 0.45), (2.695, 3.289, 0.357), (12.072, 3.393, 0.451)]:
    y = level(x, d) + 0.022
    turned(
        x,
        y,
        d,
        [(0, r * 0.64), (0.212, r * 0.932), (0.436, r), (0.601, r * 0.914), (0.634, r * 0.841), (0.643, r * 0.706)],
        "706959",
        16,
    )
    turned(x, y + 0.636, d, [(0, 0.699 * r), (0.009, 0.697 * r)], "463a32", 16)
    for i in range(20):
        t = rng.random() * tau
        a = x + 0.275 * cos(t)
        z = d + 0.275 * sin(t)
        top = y + rng.uniform(0.735, 0.958)
        rib((x, y + 0.646, d), (a, top, z), 0.013, "577039")
        oval(a, top, z, 0.064, 0.043, 0.041, rng.choice(["a5b266", "727d43", "bd534b", "b89c58"]), 5)
finish("Seats")

# Four maple pits follow the cadastral changes in the paving line.
tips = []
for j, (x, h) in enumerate([(-9, 5.379), (2.14, 3.675), (6.76, 3.834), (12.64, 4.387)]):
    d = 3.39
    y = level(x, d)
    turned(x, y, d, [(0, 0.102), (0.216, 0.084), (1.777, 0.068), (h - 0.299, 0.023)], oak, 8)
    if not j:
        for i in (-1, 1):
            rib((x + i * 0.501, y, d), (x + i * 0.501, y + 1.473, d), 0.047, "957658")
        box(x, y + 1.361, d, 1.119, 0.107, 0.079, "ad906c")
    for i in range(19):
        t = i * 2.401 + j
        a = 1.793 if not j else 1.218
        l = a + (h - a) * (i + 0.32) / 19
        r = (1 - 0.41 * i / 19) * rng.uniform(0.544, 0.81) if i < 17 else 0.211
        end = (x + r * cos(t), y + l, d + r * sin(t))
        rib((x, y + l - 0.671, d), end, 0.031 if i < 10 else 0.019, oak)
        tips.append(end)
finish("Trees")
greens = ["738b4b", "8ba34d", "567841", "61793b", "799144", "6c8a3c", "486334"]
for u, h, d in tips:
    # Irregular clusters of folded leaves. Denser towards each branch,
    # open at the tips so the shutters stay visible through the gaps.
    for i in range(51):
        t = i * 2.401 + rng.random()
        v = rng.uniform(-0.478, 0.558)
        radius = rng.uniform(0.058, 0.414) * (1.08 - abs(v) * 0.82)
        x = u + radius * cos(t)
        z = d + radius * sin(t)
        a, b = 0.101 * sin(t), 0.101 * cos(t)
        size = rng.uniform(0.082, 0.24)
        points = [
            (x, h + v, z),
            (x + b - a, h + v + 0.045, z + a + b),
            (x + b + a, h + v - 0.006, z + a - b),
            (x + b * 1.92, h + v + size, z + a * 1.92),
        ]
        add(points, [(0, 1, 2), (2, 1, 3)], rng.choice(greens))
finish("Privet")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Martens.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
