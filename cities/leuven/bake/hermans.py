"""Fietsen Hermans, Kessel-Lo.

blender -b --factory-startup --python cities/leuven/bake/hermans.py
"""

import sys
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from display_bicycle import bicycle, ring

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(238)
brick, clay, warm, cream = "bd7960", "c98769", "ddd0bf", "efe2cf"
chalk, zinc, iron, coal = "fffcf6", "a6a7a4", "53545b", "21212a"
stone, sill, shadow, black = "adaaa5", "cac8c0", "65676a", "17181c"
blue, navy, flag, azure = "263c79", "191948", "1b65a3", "4286b0"
glass, oak, tin, sand = "4f6b7b", "976341", "717780", "c5a475"
# Measured local plan. The two leaves of the building meet along
# a bent party wall. The corner section has its own bearing.
a, b, c = (-3.455, -1.59), (-2.128, 0), (2.096, 0)
d, e, f = (2.38, -8.46), (4.42, -16.37), (-0.156, -17.45)
plan = (a, b, c, d, e, f)
side = (*a, atan2(f[1] - a[1], a[0] - f[0]))
front = (0, 0, 0)
door = ((a[0] + b[0]) / 2, a[1] / 2, atan2(a[1], b[0] - a[0]))
half = hypot(a[0] - b[0], a[1]) / 2
length = hypot(a[0] - f[0], a[1] - f[1])
walls = [(front, b[0], c[0]), (door, -half, half), (side, -length, 0)]


def bay(x0, x1, y0, y1, z, depth, colour):
    box((x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, depth, colour)


def fit(wall, start):
    x, z, yaw = wall
    move(start, x, 0, z, yaw)


def slab(outline, y, height, colour):
    n = len(outline)
    polys = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    polys.extend((i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n))
    add([(x, t, z) for t in (y, y + height) for x, z in outline], polys, colour)


def frame(x, y, z, w, h, depth, t, colour):
    for k in (-1, 1):
        box(x + k * (w - t) / 2, y, z, t, h, depth, colour)
        box(x, y + k * (h - t) / 2, z, w - 2 * t, t, depth, colour)


# Brick courses on the ground floor stop short of the three panes,
# the diagonal entrance and the service door on Patroonschapstraat.
for wall, x0, x1 in walls:
    i = len(vertices)
    bay(x0, x1, 2.822, 5.984, -0.151, 0.302, brick)
    fit(wall, i)
    if wall == front:
        # Project the bonds along this diagonal instead of across
        # it. The two world-space axes nearly cancel on this wall.
        save("Hermans_Diagonal")
i = len(vertices)
for x0, x1 in ((-length, -15.255), (-14.46, -7.271), (-5.238, -4.256)):
    bay(x0, x1, 0.094, 2.828, -0.157, 0.314, brick)
bay(-7.271, -5.238, 0.098, 1.023, -0.157, 0.314, clay)
bay(-15.27, -14.45, 2.574, 2.828, -0.159, 0.32, clay)
bay(-7.286, -5.221, 2.558, 2.827, -0.159, 0.32, clay)
fit(side, i)
for (x1, z1), (x2, z2) in pairwise([c, d, e, f]):
    i = len(vertices)
    box(0, 2.916, -0.076, hypot(x1 - x2, z1 - z2), 6.132, 0.159, "a77057")
    move(i, (x1 + x2) / 2, 0, (z1 + z2) / 2, atan2(z1 - z2, x2 - x1))
save("Hermans_Brick")

# The cream fascia and roof overhang return only as far as the
# shuttered side window. A lower coping continues to the back.
slab(plan, 5.946, 0.134, "555459")
slab(plan, 2.665, 0.149, cream)
slab(plan, 0.171, 0.141, "95867d")
for wall, x0, x1 in walls:
    i = len(vertices)
    x0 = max(x0, -8.016)
    bay(x0 - 0.144, x1 + 0.151, 5.88, 6.115, 0.104, 0.475, cream)
    bay(x0 - 0.15, x1 + 0.154, 6.115, 6.167, 0.104, 0.494, zinc)
    fit(wall, i)
i = len(vertices)
bay(-length, -8.134, 5.965, 6.101, 0.026, 0.225, shadow)
fit(side, i)
# Shallow ridge behind the white eaves.
for i in range(3):
    start = len(vertices)
    box(0, 6.184, 0, 4.23, 0.217, 1.528, "51505a")
    box(0, 6.309, 0, 4.081, 0.056, 1.442, iron)
    move(start, 0.209 + 0.286 * i, 0, -4.444 - 1.602 * i, -0.178)
save("Hermans_Roof")

# Pale stone surrounds and two thin dark borders on the plinth.
displays = [(front, -1.687, 1.708, 0.661), (side, -3.817, -0.442, 0.701), (side, -7.271, -5.238, 1.023)]
for wall, x0, x1 in walls:
    i = len(vertices)
    if wall == front or wall == side:
        start, end = (x0, x1) if wall == front else (-4.256, 0)
        bay(start, end, -0.152, 0.664 if wall == front else 0.7, -0.107, 0.237, stone)
        for edge in (start, end - 0.426):
            bay(edge, edge + 0.426, 0.647 if wall == front else 0.694, 2.828, -0.084, 0.205, warm)
        for j in range(3):
            box(start + 0.065 + j * 1.429, 0.361, 0.019, 0.005, 0.59, 0.005, "989792")
    if wall == door:
        for edge in (-half, 0.594):
            bay(edge, edge + half - 0.594, -0.106, 0.682, -0.096, 0.241, stone)
            bay(edge, edge + half - 0.594, 0.681, 2.831, -0.096, 0.241, warm)
    fit(wall, i)
i = len(vertices)
bay(-length, -4.242, 0.026, 0.681, -0.058, 0.158, "989790")
bay(-7.378, -5.127, 0.969, 1.034, 0.012, 0.183, sill)
fit(side, i)
for wall, x0, x1, y in displays:
    i = len(vertices)
    frame((x0 + x1) / 2, (y + 2.66) / 2, -0.076, x1 - x0, 2.66 - y, 0.136, 0.053, coal)
    fit(wall, i)
ring(0.012, 0.361, 0.026, 0.102, 0.015, tin)
rod((0.012, 0.361, 0.011), (0.012, 0.361, 0.021), 0.089, iron, 14)
for k in range(-2, 3):
    box(0.012, 0.361 + k * 0.024, 0.026, 0.139, 0.008, 0.004, zinc)
box(1.909, 1.934, 0.022, 0.284, 0.188, 0.036, "71382e")
box(1.909, 1.934, 0.044, 0.261, 0.169, 0.013, cream)
save("Hermans_Casings")


# Side entrance, white door and two shortened lower windows with
# brickwork filling the space below their high horizontal panes.
i = len(vertices)
box(-14.857, 1.576, -0.078, 0.784, 1.981, 0.085, sill)
frame(-14.857, 1.576, -0.013, 0.799, 1.981, 0.077, 0.054, chalk)
box(-14.857, 1.96, 0.037, 0.385, 0.204, 0.034, iron)
box(-14.857, 1.96, 0.059, 0.311, 0.143, 0.019, "f5c74b")
box(-14.594, 1.514, 0.043, 0.123, 0.026, 0.063, coal)
bay(-15.27, -14.442, 0.374, 0.638, 0.012, 0.226, shadow)
low = [(-13.119, 1.281), (-10.022, 1.944)]
for x, w in low:
    frame(x, 2.273, 0.045, w + 0.094, 0.692, 0.085, 0.07, coal)
    if w > 1.5:
        box(x, 2.273, 0.081, 0.068, 0.621, 0.056, coal)
    box(x, 1.049, 0.042, w + 0.226, 0.064, 0.198, sill)
    for k in (-1, 1):
        box(x + k * (w + 0.035) / 2, 1.501, 0.041, 0.041, 0.831, 0.073, "86513f")
fit(side, i)
# The main leaf is set into the clipped corner. Thin treads reach the
# footway. There is a return on each side under the bicycle crest.
i = len(vertices)
for s in (-1, 1):
    box(s * 0.557, 1.474, -0.15, 0.079, 2.324, 0.338, warm)
frame(0, 1.484, -0.196, 1.081, 2.302, 0.143, 0.08, black)
box(0, 0.873, -0.147, 0.973, 0.058, 0.034, coal)
box(0.438, 1.282, -0.089, 0.077, 0.287, 0.031, shadow)
for y in (1.189, 1.389):
    rod((0.438, y, -0.071), (0.438, y, 0.045), 0.018, zinc)
rod((0.438, 1.166, 0.045), (0.438, 1.415, 0.045), 0.019, chalk)
# Three small notices and a transfer on the glass.
for x, y, w, h in [(-0.219, 1.276, 0.316, 0.243), (-0.25, 1.791, 0.317, 0.144), (0.064, 1.328, 0.181, 0.139)]:
    box(x, y, -0.169, w, h, 0.012, cream)
    for j in range(4):
        box(x, y + (1 - j) * h * 0.163, -0.159, w * 0.721 - j % 2 * 0.027, 0.007, 0.004, tin)
ring(0.103, 1.7, -0.166, 0.086, 0.01, chalk, count=14)
box(-0.836, 1.471, 0.035, 0.349, 0.284, 0.045, "094767")
fit(door, i)
save("Hermans_Door")

i = len(vertices)
box(0, 0.101, 0.197, 1.208, 0.112, 0.874, shadow)
box(0, 0.176, 0.197, 1.208, 0.032, 0.874, "929292")
box(0, 0.242, 0.06, 1.208, 0.1, 0.592, shadow)
box(0, 0.306, 0.06, 1.208, 0.028, 0.6, "929292")
fit(door, i)
save("Hermans_Steps")
for wall, x0, x1, y in displays + [(door, -0.501, 0.501, 0.367)]:
    i = len(vertices)
    bay(x0 + 0.027, x1 - 0.027, y + 0.033, 2.632, -0.199 if wall == door else -0.084, 0.007, "6e8596")
    fit(wall, i)
save("Hermans_Screen")

# Brick soldiers, dark shade housings, cream roller slats and white
# sashes. The lower pane on the side shows through a half-drawn blind.
lights = [
    (front, 0.024, 1.929, 0.69, 0.025),
    (door, 0, 1.112, 0, 0),
    (side, -2.14, 1.997, 0.296, 0.061),
    (side, -6.27, 2.016, 0.697, 0.627),
    (side, -10.07, 1.972, 0.342, 0.012),
    (side, -13.471, 1.633, 0.62, 0.094),
]
for wall, x, w, split, blind in lights:
    i = len(vertices)
    box(x, 3.789, 0.041, w + 0.226, 0.067, 0.198, sill)
    frame(x, 4.478, 0.055, w + 0.022, 1.339, 0.087, 0.074, cream)
    frame(x, 4.478, 0.012, w + 0.113, 1.421, 0.042, 0.063, "774137")
    if split:
        box(x + (split - 0.5) * w, 4.478, 0.066, 0.079, 1.21, 0.071, chalk)
        box(x, 5.171, 0.108, w + 0.167, 0.159, 0.213, coal)
        if blind > 0.1:
            for j in range(13):
                box(x, 5.074 - (j + 0.5) * blind / 13, 0.111, w - 0.068, blind / 13 - 0.004, 0.026, sill)
    else:
        for j in range(23):
            box(x - 0.802 + j * 0.073, 5.278, 0.018, 0.061, 0.19, 0.045, brick if j % 3 else clay)
    fit(wall, i)
for wall, x0, x1 in walls:
    i = len(vertices)
    if wall == door or wall == front:
        bay(x0, x1, 3.748, 3.786, 0.042, 0.072, stone)
    else:
        bay(x0, x1, 3.756, 3.774, 0.041, 0.047, iron)
    fit(wall, i)
save("Hermans_Trim")
for wall, x, w, _, _ in lights:
    i = len(vertices)
    box(x, 4.478, 0.029, w - 0.052, 1.287, 0.017, glass)
    fit(wall, i)
i = len(vertices)
for x, w in low:
    box(x, 2.273, 0.03, w - 0.04, 0.631, 0.015, "728196")
fit(side, i)
save("Hermans_Glass")


# Three joined sections of blue fascia. The name panels have line
# drawings running off the sides and a central roundel over the door.
def crest(x, y, z, scale, colour):
    def bar(x1, y1, x2, y2):
        rod((x + x1 * scale, y + y1 * scale, z), (x + x2 * scale, y + y2 * scale, z), 0.007 * scale, colour, 5)

    ring(x, y, z, 0.198 * scale, 0.006 * scale, colour, count=26)
    for s in (-1, 1):
        ring(x + s * 0.093 * scale, y - 0.032 * scale, z, 0.056 * scale, 0.006 * scale, colour, count=14)
    for p, q in pairwise([(-0.093, -0.032), (-0.036, 0.047), (0.061, 0.052), (0, -0.033), (-0.093, -0.032)]):
        bar(*p, *q)
    bar(0, -0.033, -0.046, 0.084)
    bar(-0.079, 0.084, -0.023, 0.084)
    bar(0.093, -0.032, 0.052, 0.083)
    bar(0.052, 0.083, 0.096, 0.103)


for wall, x0, x1 in walls:
    i = len(vertices)
    bay(x0 - 0.059, x1 + 0.058, 2.638, 3.257, 0.079, 0.211, navy if wall == door else blue)
    bay(x0 - 0.056, x1 + 0.055, 2.638, 2.667, 0.084, 0.224, "151c39")
    if wall == door:
        crest(0, 2.949, 0.198, 1.098, chalk)
        for k in (-1, 1):
            ring(k * 0.368, 2.871, 0.195, 0.072, 0.005, sill, count=14)
            ring(k * 0.492, 2.902, 0.195, 0.047, 0.006, sill, count=14)
            for dx in (0.25, 0.383):
                ring(k * dx, 2.841, 0.195, 0.094, 0.005, sill, 0, pi, 9)
            rod((k * 0.519, 2.89, 0.195), (k * 0.416, 2.817, 0.195), 0.006, sill, 6)
    else:
        shift = -2.167 if wall == side else 0
        bay(-2.141 + shift, 2.076 + shift, 2.656, 3.235, 0.181, 0.019, "17295b")
        for j in (-1, 1):
            x = shift + j * 1.814
            y = 2.942 + j * 0.082
            ring(x, y, 0.204, 0.197, 0.011, azure, count=21)
            ring(x - 0.306 * j, y - 0.029 * j, 0.204, 0.104, 0.012, azure, count=16)
            rod((x, y, 0.2), (x - 0.253 * j, y + 0.1 * j, 0.2), 0.011, azure, 6)
            rod((x - 0.307 * j, y - 0.026 * j, 0.2), (x - 0.239 * j, y + 0.113 * j, 0.2), 0.011, azure, 6)
        if wall == side:
            for x in (-15.803, -11.729):
                crest(x, 2.951, 0.202, 0.929, sill)
    fit(wall, i)
# Blue Koga banners on two projecting steel frames.
for wall, x in ((front, -1.681), (side, -0.532)):
    i = len(vertices)
    box(x, 4.632, 0.489, 0.035, 1.848, 0.637, flag)
    for y in (3.66, 5.602):
        box(x, y, 0.052, 0.133, 0.164, 0.107, tin)
        rod((x, y, 0.015), (x, y, 0.927), 0.021, zinc)
        for z in (0.21, 0.766):
            rod((x, y, z), (x, y + (4.63 - y) * 0.103, z), 0.012, chalk)
    for dx in (-0.175, 0.175):
        box(x + dx, 5.657, 0.691, 0.042, 0.056, 0.347, tin)
        box(x + dx, 5.613, 0.826, 0.151, 0.072, 0.073, sill)
    fit(wall, i)
save("Hermans_Boards")

for wall, x in ((front, 0.012), (side, -2.147)):
    i = len(vertices)
    for n in (-1, 0, 1):
        sign("Fietsen Hermans", x + n * 0.011, 2.947, 0.222 + n * 0.001, 3.241, 0.317, chalk)
    fit(wall, i)
i = len(vertices)
sign("fietsenhermans.be", -13.752, 2.946, 0.212, 3.154, 0.297, chalk)
sign("Tel. 016/72.06.50", -7.738, 2.946, 0.212, 3.266, 0.297, chalk)
sign("Wij aanvaarden ook", -2.89, 2.361, -0.056, 1.274, 0.107, sill)
sign("Ecocheques", -2.89, 2.164, -0.056, 1.302, 0.179, chalk)
box(-2.899, 2.039, -0.057, 1.273, 0.016, 0.014, chalk, 0.043)
fit(side, i)
i = len(vertices)
sign("OPEN", -0.838, 1.515, 0.064, 0.272, 0.064, chalk)
sign("Fietsen Hermans", -0.838, 1.414, 0.064, 0.287, 0.038, sill)
fit(door, i)
sign("68", 1.909, 1.934, 0.056, 0.19, 0.126, "6c372c")
# Rotate the lettering to read up the mast from either side.
for wall, x in ((front, -1.681), (side, -0.532)):
    i = len(vertices)
    for s in (-1, 1):
        start = len(vertices)
        for n in (-1, 0, 1):
            sign("KOGA", n * 0.016, 0, 0, 1.382, 0.334, chalk)
        for j in range(start, len(vertices)):
            u, _, v = vertices[j]
            vertices[j] = (x + s * 0.025, -0.489 - s * v, 4.632 + u)
    fit(wall, i)
save("Hermans_Letters")


# Fit the counters and displays in the wedge behind the door. The
# raised sill on Patroonschapstraat carries its own light city bike.
for wall, x0, x1, y in displays:
    i = len(vertices)
    bay(x0 - 0.032, x1 + 0.032, 0.301, y + 0.103, -0.632, 1.012, "73634f")
    bay(x0 - 0.049, x1 + 0.049, y + 0.073, y + 0.116, -0.632, 1.04, sand)
    for k in range(3):
        box((x0 + x1) / 2, y + 0.119, -0.272 - 0.333 * k, x1 - x0, 0.014, 0.009, oak)
    box((x0 + x1) / 2, 2.597, -0.71, x1 - x0 - 0.372, 0.106, 0.158, sill)
    fit(wall, i)
# The workshop is screened off behind the small window.
i = len(vertices)
bay(-7.527, -7.404, 0.292, 2.683, -2.066, 4.069, iron)
for x in (-5.645, -3.791):
    box(x, 0.735, -3.854, 1.727, 0.819, 0.682, oak)
    box(x, 1.167, -3.817, 1.813, 0.076, 0.785, sand)
    for j in range(6):
        box(x - 0.719 + 0.288 * j, 0.801, -3.497, 0.263, 0.597, 0.044, "6d5943")
    for j in range(3):
        z = -3.825
        y = 1.381 + 0.326 * j
        box(x, y - 0.154, z, 1.721, 0.038, 0.382, tin)
        for k in range(5):
            box(
                x - 0.654 + 0.327 * k,
                y,
                z,
                0.311,
                0.27,
                0.369,
                rng.choice(("a2824b", "37333a", "555467", "913628")),
            )
            box(x - 0.654 + 0.327 * k, y + 0.048, z + 0.193, 0.137, 0.047, 0.022, sill)
# A narrow stack of bicycle helmets at the right edge of the display.
box(-0.766, 1.49, -0.526, 0.072, 1.28, 0.072, tin)
for j, col in enumerate(("9da8a0", "28789b", "ebcf88", "25262d", "603739")):
    y = 1.135 + j * 0.208
    oval(-0.766, y, -0.398, 0.148, 0.087, 0.109, col, 9)
    for k in (-1, 0, 1):
        oval(-0.766 + k * 0.053, y + 0.031, -0.313, 0.014, 0.037, 0.018, black, 7)
fit(side, i)
# Repair stand and three spare wheels on the right wall. The two
# lower bikes sit behind the front display, facing the aisle.
i = len(vertices)
for j in range(3):
    x = -3.991 + j * 0.783
    ring(x, 1.966, 0, 0.327, 0.032, black)
    ring(x, 1.966, 0, 0.281, 0.015, tin)
    rod((x, 1.966, -0.23), (x, 1.966, 0.121), 0.032, zinc)
    for k in range(12):
        rod((x, 1.966, 0), (x + 0.281 * cos(pi * k / 6), 1.966 + 0.281 * sin(pi * k / 6), 0), 0.005, zinc, 5)
box(-3.43, 1.252, -0.03, 3.55, 0.088, 0.422, sand)
for j in range(10):
    x = -4.89 + j * 0.322
    box(x, 0.766, -0.061, 0.306, 0.875, 0.346, oak)
    box(x, 1.063, 0.114, 0.129, 0.044, 0.03, tin)
move(i, 1.74, 0, 0, -1.604)
save("Hermans_Room")
for wall, x0, x1, y in displays:
    i = len(vertices)
    box((x0 + x1) / 2, 2.539, -0.71, x1 - x0 - 0.412, 0.024, 0.126, "fff7d7")
    fit(wall, i)
save("Hermans_Led")

# Two bikes on Jozef Pierrestraat, one facing into the room.
bicycle(-0.669, 0.791, "394052", False, -0.747)
i = len(vertices)
bicycle(0, 0, "59827b", True, 0)
move(i, 0.784, 0.791, -0.719, 0.649)
i = len(vertices)
bicycle(-2.358, 0.831, "de3827", True, -0.473)
bicycle(-6.238, 1.153, "ded1b1", True, -0.57)
fit(side, i)
bicycle(0.332, 0.318, "b06e41", False, -3.449)
bicycle(-0.219, 0.318, "458698", True, -2.889)
# One parked bike on the rising pavement.
i = len(vertices)
bicycle(-4.765, 0.237, "514d4d", True, 0.324)
for j in range(i, len(vertices)):
    u, v, y = vertices[j]
    vertices[j] = (u, v, y - 0.0254 * (u + 4.765))
fit(side, i)
save("Hermans_Cycles")

# One-way plate beside the raised display. The plate faces traffic
# coming from Jozef Pierrestraat and its brackets show on the reverse.
i = len(vertices)
rod((-7.819, 0.24, 0.483), (-7.819, 3.763, 0.483), 0.032, zinc)
for y, h, col in ((3.473, 0.483, flag), (3.069, 0.263, sill)):
    box(-7.819, y, 0.483, 0.052, h, 0.488, zinc)
    box(-7.776, y, 0.483, 0.044, h - 0.028, 0.459, col)
box(-7.748, 3.464, 0.483, 0.009, 0.241, 0.071, chalk)
add([(-7.741, 3.638, 0.483), (-7.741, 3.488, 0.381), (-7.741, 3.488, 0.585)], [(0, 1, 2)], chalk)
for z in (0.413, 0.553):
    box(-7.744, 3.069, z, 0.011, 0.037, 0.111, iron)
fit(side, i)

# Yellow school-street marker. The pink silhouette and its sign are
# drawn from the approach views. Fine print is left abstract.
i = len(vertices)
turned(
    0, 0.134, 0, [(-0.091, 0.145), (0.061, 0.154), (0.584, 0.137), (1.918, 0.121), (1.989, 0.138)], "f4be21", 14
)
for y, h, col in (
    (0.247, 0.384, "bb3278"),
    (0.879, 0.047, tin),
    (1.216, 0.041, tin),
    (1.649, 0.051, tin),
    (1.972, 0.058, "bc457d"),
):
    turned(0, y, 0, [(0, 0.152), (h, 0.152)], col, 14)
pink = "d95192"
oval(0, 2.379, 0, 0.207, 0.212, 0.023, pink, 16)
for s in (-1, 1):
    oval(s * 0.044, 2.389, 0, 0.017, 0.033, 0.029, iron, 8)
    for k in range(3):
        u = (0.175 + 0.072 * k) * s
        rod((0, 2.216, 0), (u, 2.169 + 0.041 * k, 0), 0.041, pink)
        ring(
            u,
            2.086 + 0.041 * k,
            0,
            0.082,
            0.034,
            pink,
            (0 if s == 1 else 0.5 * pi),
            (pi * 0.5 if s == 1 else pi),
            6,
        )
box(0, 2.295, 0, 0.097, 0.025, 0.053, coal)
box(0, 1.908, 0.156, 0.477, 0.513, 0.052, cream)
box(0, 1.849, 0.189, 0.428, 0.104, 0.016, flag)
for y in (1.977, 1.944):
    box(0, y, 0.19, 0.317, 0.012, 0.012, iron)
sign("Schoolstraat", 0, 2.072, 0.202, 0.407, 0.061, coal)
move(i, -5.746, 0, -0.738, -0.454)
save("Hermans_Posts")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Hermans.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
