"""Lo Rebost, Tervuursestraat 10. Run with
blender -b --factory-startup --python cities/leuven/bake/lo_rebost.py

The front elevation uses the GRB street bearing. A short brick return
on the north meets the recessed neighbour. U goes right, z towards us.
"""

import sys
from itertools import pairwise
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(341)
left, right = -2.644, 2.638
a, b = -2.398, 1.816
ash, slate, black = "a5a39a", "64636a", "242023"
brick, shade = "ad6449", "8a503e"
sand, cream, white = "c4b598", "e6d6b7", "f7f6eb"
pewter, silver, aluminium = "768082", "c7cccc", "aab0af"


def panel(u, v, y, h, z, d, c):
    box((u + v) / 2, (y + h) / 2, z, v - u, h - y, d, c)


def pane(u, v, y, h, z, c):
    add([(u, y, z), (v, y, z), (v, h, z), (u, h, z)], [(0, 1, 2, 3)], c)


def line(points, r, c, n=8):
    for p, q in pairwise(points):
        rod(p, q, r, c, n)


# Enclose the raised street end above the old two-storey shell. The
# roof over the deep rear plot is retained in the generated tile.
for x in [left + 0.066, right - 0.066]:
    box(x, 4.76, -0.793, 0.168, 9.856, 1.777, brick)
    box(x, 6.544, -5.226, 0.141, 6.166, 7.212, shade)
# The generated east edge leans north about 6 cm across the return.
# Carry the reveal to the neighbour rather than exposing the old jamb.
box(2.648, 4.712, -0.812, 0.136, 9.716, 1.779, brick)
box(0, 7.391, -8.746, 5.269, 4.416, 0.171, shade)
box(0, 6.967, -0.369, 5.199, 5.402, 0.308, shade)
for lo, hi, bottom, top in [
    (left, -1.685, 4.374, 9.519),
    (1.682, right, 4.374, 9.519),
    (-1.685, -1.121, 4.374, 6.987),
    (1.12, 1.682, 4.374, 6.987),
    (-1.121, 1.12, 4.374, 4.89),
]:
    panel(lo, hi, bottom, top, -0.072, 0.298, brick)
save("LoRebost_Brick")
# Shallow roof, lead flashings, box gutter and two brackets beneath it.
box(0, 9.482, -4.393, 5.278, 0.145, 8.815, "666363")
for x in [-2.603, 2.603]:
    box(x, 9.682, -4.408, 0.127, 0.044, 8.865, pewter)
for x in range(-2, 3):
    box(x, 9.559, -4.399, 0.024, 0.016, 8.724, "797774")
box(0, 9.586, -8.798, 5.26, 0.084, 0.085, pewter)
box(0, 9.492, 0.217, 5.244, 0.143, 0.615, white)
for y, z, h, d, c in [
    (9.42, 0.51, 0.066, 0.059, silver),
    (9.564, 0.512, 0.142, 0.077, aluminium),
    (9.631, 0.523, 0.036, 0.115, slate),
]:
    box(0, y, z, 5.313, h, d, c)
for x in [-1.958, 1.958]:
    box(x, 9.278, 0.141, 0.15, 0.476, 0.16, white)
    line([(x, 9.086, 0.164), (x, 9.318, 0.388), (x, 9.458, 0.388)], 0.067, silver)
save("LoRebost_Roof")

# Alternating limestone stretchers at the sides and shoulders of the
# casements. Their reveals stand proud of the two recessed brick bays.
for side in [-1, 1]:
    for j in range(9):
        x = side * 2.117
        y = 4.486 + 0.553 * j
        w = 0.727 if j % 2 == 0 else 0.437
        box(x + side * (0.78 - w) / 2, y, 0.083, w, 0.207, 0.035, cream)
        if j < 5:
            box(side * (1.12 + (0.499 if j % 2 else 0.26) / 2), y, 0.08, 0.499 if j % 2 else 0.26, 0.207, 0.038, cream)
    box(side * 1.686, 6.926, 0.098, 0.064, 5.039, 0.109, shade)
box(0, 7.188, -0.037, 3.407, 0.596, 0.311, "d2c49f")
for y in [6.902, 7.486]:
    box(0, y, 0.094, 3.402, 0.062, 0.141, sand)
    box(0, y - 0.041, 0.115, 3.402, 0.012, 0.109, "776653")
for x in [-0.382, 0.382]:
    box(x, 4.675, 0.113, 0.2, 0.238, 0.053, sand)
    rod((x, 4.669, 0.125), (x, 4.669, 0.174), 0.079, "9f8c70", 16)
    for k in range(8):
        t = tau * k / 8
        oval(x + 0.047 * cos(t), 4.669 + 0.047 * sin(t), 0.176, 0.022, 0.024, 0.012, cream, 6)
    oval(x, 4.669, 0.186, 0.022, 0.022, 0.012, cream, 6)
for y in [4.479, 4.525]:
    box(-0.037, y, 0.104, 5.104, 0.089, 0.169, "b4aa9f")
# Small variations between the limestone blocks, including the two
# reveals which turn into the recessed entrance.
for u, v, low, high in [(left, a, -1, 18), (a, b, 14, 18), (b, 2.467, -1, 18)]:
    panel(u, v, 0.241 * low, 0.241 * high, -0.202, 0.479, "867e74")
    for j in range(low, high):
        x = u
        while x < v - 0.005:
            end = min(x + (0.237 if x == u and j % 2 else 0.481), v)
            if v - end < 0.135:
                end = v
            panel(
                x + 0.004,
                end - 0.004,
                j * 0.241 + 0.004,
                (j + 1) * 0.241 - 0.004,
                0.04,
                0.055 + rng.uniform(-0.003, 0.003),
                rng.choice(["e1d6c3", "ddd3c4", "e2d9ca", "d9d1c4", "d2c9b7", "e9e1d1"]),
            )
            x = end
    if u != a:
        edge = a - 0.01 if u == left else b + 0.01
        for j in range(14):
            box(edge, j * 0.241 + 0.12, -0.17, 0.029, 0.234, 0.445, "c2b9ae")
for j in range(3):
    box(2.128, 0.72 + 0.047 * j, 0.081, 0.625, 0.029, 0.043, cream)
panel(a, b, 3.352, 3.376, -0.169, 0.469, "bbb1a2")
box(-0.094, 4.394, 0.006, 5.113, 0.124, 0.309, ash)
save("LoRebost_Masonry")

# The lower triple sash and wider four-light window have independent
# stone sills and recessed metal glazing beads.
sashes = [(1.121, 4.877, 6.889, 3), (1.666, 7.502, 9.427, 4)]
for w, y, h, count in sashes:
    box(0, y - 0.037, 0.034, 2 * w + 0.132, 0.106, 0.339, ash)
    box(0, y - 0.085, 0.142, 2 * w + 0.132, 0.02, 0.094, slate)
    panel(-w, w, y, h, -0.153, 0.086, black)
    for i in range(count + 1):
        x = -w + i * 2 * w / count
        box(x, (y + h) / 2, -0.019, 0.077, h - y, 0.12, white)
        box(x - 0.032, (y + h) / 2, 0.043, 0.012, h - y, 0.013, aluminium)
    for level in [y + 0.031, h - 0.033]:
        box(0, level, -0.017, w * 2, 0.067, 0.129, silver)
save("LoRebost_Casements")
for w, y, h, count in sashes:
    for i in range(count):
        x = -w + i * 2 * w / count
        pane(x, x + 2 * w / count, y, h, -0.047, ["706760", "495766", "525967", "566169"][i])
save("LoRebost_Glass")

# Two dressed stone treads with alternating joints. Leave the dark
# gaps between the supports under the lower projecting slab.
for x in [a + 0.067, -1.422, -0.172, 0.934, b - 0.067]:
    box(x, -0.018, 0.025, 0.113, 0.295, 0.321, slate)
panel(a, b, -0.162, 0.246, -0.228, 0.499, "454248")
for i in [0, 1]:
    y = 0.168 * (i + 1)
    z = 0.187 - i * 0.218
    cuts = [a, -1.217 + 0.251 * i, 0.656 - 0.226 * i, b]
    for lo, hi in pairwise(cuts):
        panel(lo + 0.004, hi - 0.004, y - 0.061, y, z - 0.19, 0.424, "86848a" if i else "7a7982")
        panel(lo + 0.005, hi - 0.005, y - 0.164 if i else y - 0.082, y - 0.059, z - 0.197, 0.37, "676970")
        panel(lo + 0.005, hi - 0.005, y - 0.015, y - 0.007, z + 0.023, 0.005, "b8b7b2")
save("LoRebost_Steps")

# The left door leads elsewhere. Frosted glass distinguishes it from
# the shop door, which has a lever beside the display on its left.
for x, w in [(-2.307, 0.109), (-1.114, 0.193), (0.371, 0.09), (1.726, 0.111)]:
    box(x, 1.844, -0.344, w, 3.018, 0.122, silver)
for y, h in [(0.366, 0.071), (2.685, 0.099), (3.305, 0.096)]:
    box(-0.29, y, -0.342, 4.156, h, 0.125, silver)
panel(-2.352, -1.163, 0.358, 3.32, -0.394, 0.053, "7e8a8c")
panel(-2.352, -1.163, 2.599, 3.3, -0.354, 0.024, "606c70")
for x in [-2.199, -1.29]:
    box(x, 1.499, -0.303, 0.082, 2.235, 0.109, aluminium)
for y in [0.438, 2.565]:
    box(-1.754, y, -0.299, 0.956, 0.092, 0.119, aluminium)
for y in [1.223, 1.665]:
    rod((-1.291, y, -0.259), (-1.291, y, -0.145), 0.024, slate)
rod((-1.291, 1.223, -0.145), (-1.291, 1.665, -0.145), 0.021, silver)
save("LoRebost_Frame")
door = 1.027
for x in [door - 0.556, door + 0.556]:
    box(x, 1.497, -0.314, 0.09, 2.225, 0.097, aluminium)
    box(x, 1.497, -0.251, 0.089, 2.215, 0.041, silver)
for y in [0.429, 2.566]:
    box(door, y, -0.292, 1.041, 0.079, 0.123, silver)
for y in [0.569, 1.472, 2.356]:
    rod((1.636, y, -0.251), (1.636, y + 0.098, -0.251), 0.016, pewter)
box(0.472, 1.466, -0.219, 0.055, 0.228, 0.027, pewter)
rod((0.471, 1.506, -0.222), (0.471, 1.506, -0.115), 0.023, slate)
rod((0.471, 1.506, -0.114), (0.644, 1.506, -0.114), 0.017, silver)
oval(0.473, 1.415, -0.199, 0.016, 0.025, 0.011, black)
save("LoRebost_Door")

# Recess the cabinet and second bank of shelves behind a single sheet
# of clear glass. The view along the right aisle opens through the door.
for x in [-1.093, 1.771]:
    box(x, 1.851, -1.693, 0.092, 3.038, 2.794, "624835")
for y in [0.335, 3.328]:
    box(0.341, y, -1.701, 2.84, 0.053, 2.791, "3c3331")
for i in range(7):
    for j in range(6):
        box(-0.845 + i * 0.399, 0.362, -0.573 - 0.458 * j, 0.394, 0.021, 0.453, "5a5451" if (i + j) % 3 else "675f59")
box(0.357, 1.813, -3.072, 2.866, 3.002, 0.09, "312521")
oak, beech = "b78554", "ddae74"
# Two by four timber wine boxes with chamfered inside corners.
box(-0.385, 0.405, -0.752, 1.179, 0.109, 0.357, "785233")
for x in [-0.841, 0.051]:
    box(x, 1.371, -0.983, 0.062, 2.012, 0.161, beech)
for i in range(2):
    for j in range(4):
        x = -0.687 + 0.598 * i
        y = 0.457 + 0.446 * j
        box(x, y + 0.213, -0.939, 0.569, 0.426, 0.025, "37271d")
        for t in [-1, 1]:
            box(x + t * 0.287, y + 0.211, -0.741, 0.021, 0.435, 0.409, oak)
            box(x + t * 0.287, y + 0.211, -0.532, 0.023, 0.438, 0.013, beech)
            for s in [-1, 1]:
                box(x + t * 0.245, y + 0.211 + s * 0.175, -0.724, 0.095, 0.028, 0.399, oak, t * s * pi / 4)
        for v in [y, y + 0.428]:
            box(x, v, -0.74, 0.591, 0.016, 0.421, beech)
        box(x + 0.174, y + 0.012, -0.503, 0.141, 0.038, 0.007, cream)
        box(x + 0.161, y + 0.014, -0.497, 0.084, 0.009, 0.006, shade)
for y in [0.423, 0.929, 1.438, 1.937, 2.449]:
    box(1.546, y, -2.16, 0.411, 0.043, 1.575, beech)
    box(0.228, y, -2.829, 2.365, 0.037, 0.302, oak)
for x in [1.378, 1.679]:
    for z in [-2.938, -1.386]:
        box(x, 1.476, z, 0.042, 2.308, 0.054, oak)
save("LoRebost_Shelves")


def bottle(x, y, z, detail=False):
    colour = rng.choice(["202b1b", "463123", "2a3330", "31411d", "24201e"])
    cap = rng.choice(["ae7957", "932f35", "cfab65", "3d3843", "bd5540", "eee1be"])
    label = rng.choice(["c2aa81", "ece8d6", "d9d4bf", "f0e2ba", "87696a", "eddab2"])
    h = rng.uniform(0.276, 0.335)
    turned(x, y, z, [(0, 0.04), (h * 0.613, 0.04), (h * 0.725, 0.018), (h, 0.014)], colour, 8)
    turned(x, y + h * 0.835, z, [(0, 0.0165), (h * 0.171, 0.017)], cap, 8)
    if detail:
        turned(x, y + 0.045, z, [(0, 0.041), (0.092, 0.041)], label, 9)
        box(x, y + 0.106, z + 0.042, 0.041, 0.013, 0.004, cap)
        box(x, y + 0.071, z + 0.042, 0.035, 0.005, 0.004, colour)
    else:
        box(x, y + 0.088, z, 0.081, 0.094, 0.082, label)


for j in range(5):
    for i in range(2):
        for k in range(4):
            x = -0.881 + i * 0.598 + k * 0.126 + rng.uniform(-0.019, 0.019)
            y = 0.469 + j * 0.446
            z = -0.683 + rng.uniform(-0.054, 0.041)
            if j == 1:
                turned(x, y, z, [(0, 0.05), (0.153, 0.05), (0.169, 0.039)], "975239", 8)
                turned(x, y, z, [(0.033, 0.052), (0.126, 0.052)], cream, 8)
                turned(x, y, z, [(0.166, 0.047), (0.186, 0.047)], "c59440", 8)
                box(x, y + 0.083, z + 0.051, 0.054, 0.047, 0.005, "3e666b")
            elif j < 4 or i:
                bottle(x, y, z, True)
    for k in range(6):
        bottle(1.444, 0.448 + 0.506 * j, -1.482 - k * 0.247)
        bottle(-0.84 + 0.391 * k, 0.446 + 0.506 * j, -2.818)
save("LoRebost_Stock")
for x, z in [(-0.358, -1.174), (1.051, -1.318), (0.118, -2.438)]:
    turned(x, 3.246, z, [(0, 0.061), (0.084, 0.103)], "ffdfab")
save("LoRebost_Led")

for u, v, low, high, z in [
    (-1.028, 0.347, 0.385, 2.658, -0.309),
    (-1.043, 1.725, 2.718, 3.27, -0.32),
    (0.508, 1.569, 0.441, 2.554, -0.288),
]:
    pane(u, v, low, high, z, "677785")
    # Pale traces of the opposite windows reflected across the display.
    for j in range(4):
        x = u + 0.045 + j * (v - u) / 4
        pane(x, x + 0.016, low + 0.049, high - 0.018, z + 0.003, "aeb7b6")
save("LoRebost_Screen")


# Vinyl letters on the shop window, a smaller mark and a paper notice
# on the opening leaf. Draw both copies of the broken R in local metres.
def monogram(x, y, z, s):
    box(x - 0.337 * s, y, z, 0.287 * s, s, 0.007, white)
    for t1, t2 in pairwise([pi / 2 - i * pi / 12 for i in range(13)]):
        p = [
            (x + s * (0.037 + r * cos(t)), y + s * (0.179 + r * sin(t)), z + 0.004)
            for r, t in [(0.321, t1), (0.126, t1), (0.126, t2), (0.321, t2)]
        ]
        add(p, [(0, 1, 2, 3)], white)
    box(x - 0.178 * s, y + 0.402 * s, z, 0.451 * s, 0.197 * s, 0.007, white)
    box(x - 0.091 * s, y + 0.004 * s, z, 0.288 * s, 0.177 * s, 0.007, white)
    box(x + 0.142 * s, y - 0.234 * s, z, 0.271 * s, 0.559 * s, 0.008, white, 0.465)


monogram(-0.714, 1.815, -0.283, 0.328)
sign("Lo Rebost", -0.171, 1.834, -0.281, 0.675, 0.132, white)
sign("authentieke Spaanse delicatessen", -0.17, 1.714, -0.28, 0.678, 0.041, white)
for i, w in enumerate([0.371, 0.583, 0.528, 0.49, 0.535, 0.319]):
    box(-0.544, 1.521 - i * 0.063, -0.281, w, 0.013, 0.005, white)
box(0.174, 1.931, -0.354, 0.231, 0.082, 0.01, cream)
sign("GESLOTEN", 0.174, 1.931, -0.345, 0.202, 0.04, "314b37")
monogram(0.953, 1.956, -0.254, 0.139)
sign("Lo Rebost", 0.954, 1.841, -0.251, 0.25, 0.056, white)
for i, w in enumerate([0.25, 0.296, 0.236, 0.297]):
    box(0.96, 1.677 - 0.041 * i, -0.253, w, 0.009, 0.006, white)
box(1.283, 1.816, -0.241, 0.271, 0.283, 0.006, "e3e3d9")
save("LoRebost_Sign")

# The curved zinc letter box is on the limestone pier. The pipe steps
# around the plinth and the string course before turning into the gutter.
x = 2.061
box(x, 1.218, 0.169, 0.416, 0.418, 0.191, aluminium)
for i in range(9):
    t = (i - 4) * 0.154
    box(x, 1.221 + 0.319 * sin(t), 0.039 + 0.321 * cos(t), 0.424, 0.052, 0.016, silver)
box(x, 1.373, 0.334, 0.423, 0.033, 0.031, pewter)
box(x, 1.405, 0.333, 0.423, 0.028, 0.021, white)
box(x, 1.31, 0.362, 0.151, 0.049, 0.008, ash)
sign("10", x, 1.311, 0.371, 0.05, 0.035, black)
oval(1.911, 1.319, 0.345, 0.015, 0.015, 0.009, black)
x = 2.463
line(
    [
        (x, -0.151, 0.179),
        (x, 1.66, 0.179),
        (x, 1.74, 0.139),
        (x, 4.181, 0.139),
        (x, 4.368, 0.276),
        (x, 4.531, 0.276),
        (x, 4.681, 0.145),
        (x, 9.098, 0.145),
        (x, 9.304, 0.365),
        (x, 9.51, 0.366),
    ],
    0.052,
    aluminium,
    12,
)
turned(x, -0.171, 0.179, [(0, 0.066), (1.752, 0.066), (1.796, 0.075)], "4c4845")
for y in [1.579, 1.742, 3.592, 4.937, 6.724, 8.904]:
    turned(x, y, 0.179 if y < 1.6 else 0.141, [(0, 0.061), (0.047, 0.061)], pewter)
    box(x, y + 0.026, 0.092, 0.183, 0.026, 0.037, slate)
# A short oblique street lamp above the left pier, and black service
# wire continuing from the neighbour below the first window.
line([(-2.586, 8.601, 0.081), (-2.586, 8.807, 0.357), (-2.586, 8.879, 0.682)], 0.034, slate)
box(-2.581, 8.862, 0.807, 0.204, 0.088, 0.437, "444449")
box(-2.581, 8.813, 0.853, 0.15, 0.035, 0.29, cream)
line(
    [
        (-2.667, 4.612, 0.151),
        (-1.682, 4.563, 0.215),
        (-0.207, 4.56, 0.212),
        (1.364, 4.581, 0.205),
        (2.342, 4.567, 0.215),
        (2.621, 4.521, 0.261),
        (2.696, 3.192, 0.185),
    ],
    0.015,
    black,
)
# The warning sign and the short lamp are mounted to the brickwork.
box(2.689, 3.205, -0.093, 0.083, 0.061, 0.066, slate)
box(-1.957, 3.911, 0.107, 0.079, 0.161, 0.1, pewter)
box(-1.957, 3.851, 0.155, 0.091, 0.057, 0.091, black)
save("LoRebost_Fittings")

# Triangular junction sign mounted on the brick return, facing north.
start = len(vertices)
box(0, 2.798, 0.076, 0.045, 0.882, 0.042, slate)
for d, scale, c in [(0.099, 1.02, pewter), (0.111, 1, "a43232"), (0.117, 0.749, white)]:
    p = [
        (-0.337 * scale, 2.342 - 0.2 * scale, d),
        (0.337 * scale, 2.342 - 0.2 * scale, d),
        (0, 2.342 + 0.384 * scale, d),
    ]
    add(p, [(0, 1, 2)], c)
    if c == pewter:
        add([(x, y, d - 0.008) for x, y, d in p], [(2, 1, 0)], c)
for angle in [-0.79, 0.79]:
    box(0, 2.315, 0.123, 0.048, 0.213, 0.007, black, angle)
move(start, 2.659, 0, -0.093, pi / 2)
save("LoRebost_Junction")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/LoRebost.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
