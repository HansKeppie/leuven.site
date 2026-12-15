"""De Open Bakker / Au Flan Breton, Schoolstraat 18.

blender -b --factory-startup --python cities/leuven/bake/open_bakker.py
"""

import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(335)
brick, mortar, blue, paving = "dfc599", "b19c77", "48566b", "bab0a6"
silver, chalk, flint, zinc = "c4c6c2", "fffaf6", "636769", "929697"
coal, steel, shadow, night = "232932", "353b46", "413b39", "16171b"
pink, jam, butter, oak = "c31267", "a20b50", "f9d79c", "be8955"
left, stairs, right = -4.46, -2.83, 7.1
door, dispenser, blade = 2.365, -1.793, 1.004


def frame(x, y, z, w, h, d, c, t=0.058):
    for k in (-1, 1):
        box(x + k * (w - t) / 2, y, z, t, h, d, c)
        box(x, y + k * (h - t) / 2, z, w - 2 * t, t, d, c)


def floor(x, d):
    return 0.045 - 0.01641 * x - 0.002 * (d - 1)


# The shorter setback to the stair door separates the two blocks.
# The honey-coloured parapet runs up just past the rolled canvas.
box(2.135, 4.888, -0.164, right - stairs, 4.296, 0.379, brick)
box(-2.482, 1.208, -0.162, 0.696, 3.068, 0.375, brick)
box(5.875, 1.208, -0.162, 2.45, 3.068, 0.375, brick)
for a, b in ((-2.134, 1.759), (2.971, 4.65)):
    box((a + b) / 2, 0.135, -0.18, b - a, 0.935, 0.387, brick)
for u in (stairs + 0.086, right - 0.108):
    box(u, 4.978, -3.427, 0.213, 4.04, 6.627, brick)
save("OpenBakker_Brick")
box(2.135, 7.051, -0.006, 9.999, 0.072, 0.255, flint)
box(2.135, 6.904, -3.604, 9.789, 0.239, 7.166, shadow)
# Glazed box set back from the rail, soffit and two runs of handrail.
box(1.048, 7.495, -4.773, 6.708, 2.1, 5.336, flint)
box(1.048, 8.589, -4.765, 6.858, 0.096, 5.513, zinc)
for i in range(6):
    x = -1.695 + i * 1.093
    box(x, 7.824, -2.059, 1.031, 1.242, 0.091, blue)
    box(x - 0.546, 7.784, -2.021, 0.06, 1.406, 0.074, silver)
    rod((x, 7.026, -0.92), (x, 7.996, -0.92), 0.018, silver)
for h in (7.268, 7.598, 7.959):
    rod((-2.22, h, -0.92), (4.33, h, -0.92), 0.022, silver)
box(-3.645, 5.499, -3.402, 1.651, 2.092, 6.461, steel)
box(-3.645, 6.589, -3.313, 1.728, 0.096, 6.669, silver)
save("OpenBakker_Roof")

# Raised section over the building lobby and six letter slots.
box(-3.644, 3.246, -0.251, 1.646, 6.54, 0.289, flint)
frame(-3.645, 3.336, -0.062, 1.624, 6.366, 0.103, silver)
box(-4.072, 1.653, -0.077, 0.72, 2.917, 0.105, silver)
box(-3.666, 3.192, -0.053, 0.076, 6.334, 0.104, silver)
for h in (2.594, 3.087, 5.901):
    box(-3.645, h, -0.041, 1.572, 0.092, 0.119, silver)
box(-4.058, 4.021, -0.065, 0.723, 1.819, 0.081, silver)
for i in range(3):
    for x in (-4.238, -3.893):
        y = 0.962 + i * 0.244
        box(x, y, -0.008, 0.292, 0.112, 0.063, "dcdcd6")
        box(x, y + 0.021, 0.026, 0.219, 0.016, 0.012, shadow)
for x in (-3.453, -3.196):
    box(x, 1.044, 0.025, 0.029, 0.319, 0.036, zinc)
box(-3.645, 0.093, -0.055, 1.671, 0.112, 0.369, flint)
# A single silver rainwater pipe and wall anchors at the north pier.
rod((6.668, -0.17, 0.186), (6.668, 6.413, 0.186), 0.079, zinc, 12)
for h in (0.418, 2.416, 4.196, 6.121):
    rod((6.668, h, 0), (6.668, h, 0.188), 0.031, flint)
    rod((6.668, h, 0.186), (6.668, h + 0.04, 0.186), 0.085, silver)
for a, b in ((-2.134, 1.759), (2.971, 4.65)):
    box((a + b) / 2, 0.631, -0.034, b - a + 0.126, 0.073, 0.334, flint)
    frame((a + b) / 2, 1.674, -0.133, b - a, 2.145, 0.119, zinc)
box(0.873, 1.674, -0.107, 0.055, 2.139, 0.106, silver)
box(1.258, 2.702, -0.068, 6.796, 0.099, 0.138, silver)
box(4.926, 1.517, 0.038, 0.267, 0.189, 0.021, silver)
save("OpenBakker_Frames")

windows = (
    (-0.761, 4.755, 2.428, 2.361, 0.538, 2),
    (3.093, 5.291, 2.663, 0.943, 0.26, 3),
    (5.148, 5.291, 1.399, 0.943, 0.161, 2),
)
for x, y, w, h, cover, n in windows:
    frame(x, y, 0.089, w, h, 0.118, silver, 0.07)
    for i in range(1, n):
        box(x - w / 2 + w * i / n, y, 0.104, 0.083, h - 0.067, 0.109, silver)
    box(x, y - h / 2, 0.147, w + 0.144, 0.062, 0.313, flint)
    box(x, y + h / 2 + 0.068, 0.133, w + 0.061, 0.125, 0.213, silver)
    box(x, y + h / 2 - cover / 2, 0.171, w - 0.031, cover, 0.055, "ddded9")
    for j in range(1, int(cover / 0.042) + 1):
        box(x, y + h / 2 - 0.042 * j, 0.201, w - 0.024, 0.007, 0.011, zinc)
    box(x, y + h / 2 - cover, 0.203, w - 0.025, 0.034, 0.023, flint)
for h in (3.836, 4.014, 4.22, 4.595):
    rod((-2.129, h, 0.339), (0.588, h, 0.339), 0.009 if h < 4.4 else 0.028, silver)
for x in (-1.992, -0.758, 0.478):
    rod((x, 3.582, 0.339), (x, 4.598, 0.339), 0.021, flint)
    for h in (3.61, 4.567):
        rod((x, h, 0.111), (x, h, 0.351), 0.023, flint)
save("OpenBakker_Shutters")
for x, y, w, h, _, _ in windows:
    box(x, y, 0.061, w - 0.087, h - 0.101, 0.044, blue)
box(-3.247, 3.31, -0.092, 0.699, 6.224, 0.068, blue)
box(-4.068, 5.415, -0.082, 0.723, 0.912, 0.042, blue)
save("OpenBakker_Glass")

# Automatic door between unequal windows and the opposite sill.
frame(door, 1.364, -0.095, 1.242, 2.651, 0.135, silver, 0.078)
box(door, 2.593, -0.088, 1.562, 0.156, 0.174, silver)
box(door, 2.539, 0.013, 0.162, 0.047, 0.031, night)
box(door, 0.011, -0.103, 1.252, 0.128, 0.419, flint)
box(door, 0.081, -0.182, 1.206, 0.018, 0.127, silver)
box(door, 0.08, -0.834, 1.184, 0.019, 1.117, night)
save("OpenBakker_Door")
for a, b, lo in ((-2.134, 1.759, 0.662), (1.759, 2.971, 0.083), (2.971, 4.65, 0.662)):
    box((a + b) / 2, (lo + 2.669) / 2, -0.161, b - a - 0.042, 2.669 - lo, 0.009, "a7c7d0")
box(dispenser - 0.122, 1.338, 0.826, 0.832, 1.275, 0.012, "93a3b6")
save("OpenBakker_Screen")

# Awning cassette, rolled charcoal valance and two-sided blade.
box(2.306, 2.964, 0.211, 8.589, 0.311, 0.133, coal)
box(2.306, 2.815, 0.283, 8.586, 0.031, 0.027, night)
rod((-2.035, 3.124, 0.215), (6.641, 3.124, 0.215), 0.105, steel, 16)
for x in (-2.031, 6.638):
    rod((x - 0.017, 3.124, 0.215), (x + 0.017, 3.124, 0.215), 0.108, silver, 12)
for h in (3.483, 6.383):
    box(blade, h, 0.067, 0.155, 0.272, 0.072, flint)
    rod((blade, h, 0.089), (blade, h, 1.08), 0.024, zinc)
box(blade, 4.935, 0.605, 0.119, 2.884, 0.913, flint)
for k in (-1, 1):
    box(blade + k * 0.064, 4.935, 0.605, 0.014, 2.828, 0.884, chalk)
    rod((blade, 6.527, 0.54), (blade + k * 0.573, 6.451, 0.54), 0.017, flint)
    rod((blade + k * 0.603, 6.47, 0.54), (blade + k * 0.522, 6.309, 0.54), 0.071, silver)
box(5.725, 1.438, 0.044, 1.136, 1.693, 0.031, jam)
save("OpenBakker_Signs")

# Bread vending machine, timber sides and inset dispenser.
x = dispenser
box(x, 1.181, 0.382, 1.35, 2.167, 0.569, shadow)
box(x, 0.163, 0.46, 1.318, 0.306, 0.762, "827870")
box(x - 0.122, 1.338, 0.624, 0.911, 1.36, 0.124, night)
box(x, 0.497, 0.755, 1.176, 0.516, 0.158, "f1eeef")
box(x, 2.086, 0.751, 1.176, 0.12, 0.152, chalk)
box(x - 0.568, 1.351, 0.749, 0.065, 1.469, 0.172, chalk)
box(x + 0.441, 1.351, 0.749, 0.294, 1.469, 0.172, chalk)
frame(x, 1.197, 0.801, 1.226, 1.963, 0.062, coal, 0.029)
frame(x - 0.121, 1.357, 0.831, 0.85, 1.378, 0.018, steel, 0.024)
for i in range(6):
    box(x - 0.128, 0.762 + i * 0.204, 0.746, 0.764, 0.018, 0.155, zinc)
for h, c, w, t in (
    (1.978, zinc, 0.161, 0.088),
    (1.634, coal, 0.113, 0.254),
    (1.423, flint, 0.052, 0.064),
    (1.256, jam, 0.124, 0.068),
    (0.936, flint, 0.141, 0.069),
    (0.753, night, 0.131, 0.074),
):
    box(x + 0.448, h, 0.841, w, t, 0.014, c)
box(x + 0.448, 1.682, 0.852, 0.094, 0.062, 0.013, "92ae99")
box(x - 0.126, 0.621, 0.838, 0.49, 0.113, 0.017, jam)
for k in (-1, 1):
    box(x + k * 0.651, 1.216, 0.863, 0.057, 2.21, 0.088, "bfa586")
    for j in range(26):
        box(
            x + k * 0.677,
            0.188 + 0.079 * j,
            0.44,
            0.064,
            0.065,
            0.771,
            rng.choice(("ab8e6e", "ad957c", "c2ab92", "c4ae98")),
        )
    for j in range(4):
        for i in range(9):
            box(
                x - 0.497 + 0.118 * i + 0.01 * (j % 2),
                0.298 + 0.075 * j,
                0.839,
                0.022,
                0.022,
                0.008,
                "bda7a3",
                pi / 4,
            )
box(x, 2.275, 0.509, 1.529, 0.157, 0.928, pink)
box(x, 2.375, 0.509, 1.542, 0.045, 0.939, silver)
save("OpenBakker_Machine")


# Paint the heart and tiered cake on the sign and on the windows.
def seal(x, y, z, r, ink, surface):
    rod((x, y, z), (x, y, z + 0.005), r, ink, 28)
    rod((x, y, z + 0.005), (x, y, z + 0.008), 0.933 * r, surface, 28)
    for k in (-1, 1):
        cx = x + k * 0.293 * r
        rod((cx, y + 0.139 * r, z + 0.008), (cx, y + 0.139 * r, z + 0.011), r * 0.362, ink, 16)
    add(
        [
            (x + r * u, y + r * v, z + 0.012)
            for u, v in ((-0.567, -0.099), (0, -0.524), (0.567, -0.099), (0, 0.297))
        ],
        [(0, 1, 2, 3)],
        ink,
    )
    for j in range(5):
        box(x, y + (0.428 - j * 0.136) * r, z + 0.013, r * (0.208 + j * 0.104), 0.093 * r, 0.004, surface)
    box(x, y - 0.209 * r, z + 0.014, 1.008 * r, 0.056 * r, 0.006, surface)
    box(x, y - 0.596 * r, z + 0.016, r * 0.765, r * 0.045, 0.003, ink)


def script(word, x, y, z, w, h, col=chalk):
    i = len(vertices)
    sign(word, 0, 0, 0, w, h, col)
    for j in range(i, len(vertices)):
        a, b, v = vertices[j]
        vertices[j] = (a + v * 0.329, b, v + a * 0.069)
    move(i, x, y, z)


for k in (-1, 1):
    i = len(vertices)
    seal(0, 5.181, 0.074, 0.322, pink, chalk)
    sign("BROOD", 0, 6.025, 0.077, 0.548, 0.093, coal)
    sign("BANKET", 0, 5.859, 0.077, 0.641, 0.097, coal)
    sign("AU FLAN BRETON", 0, 3.934, 0.077, 0.687, 0.038, steel)
    move(i, blade, 0, 0.605, k * pi / 2)
    sign("BROODAUTOMAAT 24/7", dispenser + k * 0.767, 2.275, 0.509, 0.819, 0.071, chalk, k * pi / 2)
sign("AU FLAN BRETON", dispenser, 2.275, 0.977, 0.993, 0.078, chalk)
sign("VERS BROOD", dispenser - 0.126, 0.621, 0.851, 0.359, 0.048, chalk)
sign("18", 4.926, 1.517, 0.054, 0.161, 0.116, coal)
seal(5.725, 1.974, 0.061, 0.15, pink, chalk)
for word, dx, y, w, h in (
    ("happiness", 0, 1.697, 0.637, 0.139),
    ("coffee", 0.146, 1.44, 0.584, 0.226),
    ("pastry", 0.021, 1.091, 0.631, 0.171),
):
    script(word, 5.725 + dx, y, 0.068, w, h)
sign("is a cup of", 5.431, 1.482, 0.07, 0.22, 0.034, chalk)
sign("and your favourite", 5.628, 1.269, 0.07, 0.463, 0.044, chalk)
for u in (1.318, 3.751):
    seal(u, 1.865, -0.152, 0.193, chalk, steel)
sign("AU FLAN BRETON", 3.751, 1.618, -0.146, 0.583, 0.042)
for word, x, y, w in (
    ("Lekker", -0.52, 2.126, 0.894),
    ("ruikt", -0.48, 1.876, 0.714),
    ("beter.", 0.261, 1.613, 0.673),
):
    script(word, x, y, -0.151, w, 0.213)
for u, y in ((0.465, 2.23), (-0.15, 1.568), (0.643, 1.792)):
    for a in (0.271, 1.842):
        box(u, y, -0.15, 0.115, 0.023, 0.006, chalk, a)
save("OpenBakker_Letters")

# Glazed shop with warm ceiling lights. Leave the tiled route behind
# the sliding entrance free, from the black mat to the counter.
box(1.235, 1.441, -4.238, 7.618, 3.456, 0.118, "815239")
for x in (-2.396, 4.846):
    box(x, 1.427, -2.184, 0.212, 3.253, 4.112, "96715c")
box(1.232, 2.833, -2.2, 7.548, 0.159, 4.178, "68463a")
box(1.244, 0.009, -2.251, 7.397, 0.127, 4.162, "9a8b7f")
for i in range(10):
    box(-1.938 + i * 0.68, 0.072, -2.243, 0.006, 0.009, 3.819, flint)
for i in range(6):
    box(1.152, 0.073, -0.694 - i * 0.64, 6.852, 0.009, 0.006, flint)
for i in range(4):
    box(1.176, 0.493 + 0.524 * i, -3.844, 6.231, 0.055, 0.683, oak)
    box(1.176, 0.519 + 0.524 * i, -3.496, 6.231, 0.083, 0.04, "cd9d72")
for x in (-1.899, 0.13, 2.299, 4.221):
    box(x, 1.315, -3.87, 0.097, 2.271, 0.681, "7c4c33")
for x, w in ((-0.037, 3.247), (3.778, 1.437)):
    box(x, 0.456, -0.906, w, 0.794, 0.934, shadow)
    for i in range(2):
        box(x, 0.856 + 0.315 * i, -0.899, w + 0.013, 0.031, 0.903, oak)
        box(x, 0.883 + 0.315 * i, -0.46, w + 0.016, 0.057, 0.018, silver)
        for k in (-1, 1):
            box(x + k * (w - 0.024) / 2, 1.159, -0.451, 0.028, 0.628, 0.04, zinc)
    box(x, 1.492, -0.866, w + 0.025, 0.04, 0.831, silver)
    box(x, 1.477, -0.388, w - 0.013, 0.069, 0.132, coal)
for x in (-0.743, 1.035, 2.756, 4.014):
    rod((x, 2.34, -2.012), (x, 2.822, -2.012), 0.012, night)
    turned(x, 2.289, -2.012, [(0, 0.167), (0.139, 0.057), (0.203, 0.034)], steel, 12)
save("OpenBakker_Counter")
for x in (-0.743, 1.035, 2.756, 4.014):
    oval(x, 2.296, -2.012, 0.116, 0.061, 0.116, "ffe9bc", 8)
for x, w in ((-0.037, 3.247), (3.778, 1.437)):
    box(x, 1.455, -0.311, w - 0.058, 0.029, 0.068, "facf96")
for i in range(4):
    box(1.171, 0.501 + 0.524 * i, -3.466, 6.117, 0.029, 0.02, "efb47d")
save("OpenBakker_Led")


def loaf(x, y, z, r):
    oval(
        x,
        y + 0.636 * r,
        z,
        r,
        0.631 * r,
        rng.uniform(0.78, 1.11) * r,
        rng.choice(("bb7138", "d89142", "b15e2c", "e29b56")),
        7,
    )
    for k in (-1, 1):
        box(x + 0.275 * r * k, y + 1.151 * r, z, 0.128 * r, 0.102 * r, 0.867 * r, butter, -k * 0.144)


for col in range(3):
    for row in range(6):
        if (row, col) not in ((1, 1), (3, 2), (4, 2), (5, 0)):
            loaf(dispenser - 0.374 + col * 0.243, 0.773 + 0.204 * row, 0.703, 0.108)
for col in range(15):
    for row in range(4):
        if col % 5 == 1 and row % 2:
            continue
        loaf(-1.686 + 0.411 * col, 0.527 + 0.524 * row, -3.779, 0.177)
for start, n in ((-1.493, 15), (3.184, 6)):
    for i in range(n):
        for j in range(2):
            x, y, z = start + i * 0.209, 0.875 + j * 0.315, -0.603
            if (i // 3 + j) % 2:
                turned(x, y, z, [(0, 0.081), (0.058, 0.093), (0.08, 0.083)], "be6c34", 9)
                turned(x, y + 0.074, z, [(0, 0.085), (0.024, 0.072)], butter, 8)
                for k in (-1, 1):
                    oval(x + k * 0.037, y + 0.108, z, 0.031, 0.026, 0.038, "c22947", 5)
            else:
                oval(x, y + 0.067, z, 0.094, 0.074, 0.133, "d28c4c", 7)
                oval(x, y + 0.107, z, 0.084, 0.043, 0.117, "854228" if j else chalk, 7)
save("OpenBakker_Bread")


# The terrace sits on the slope of Schoolstraat. Planter and board
# stand on either side of the entrance with an open path past both.
# Ease the extra apron into the existing kerb. Leave the near
# cycle line clear at the bend south of the shop.
def edge(u):
    return 3.654 - max(0, -2.275 - u, u - 5.261) * 0.593


def tile(x, z, w, d, t, col):
    add(
        [
            (u, floor(u, min(edge(u), v)) + t, min(edge(u), v))
            for u, v in ((x, z), (x, z + d), (x + w, z + d), (x + w, z))
        ],
        [(0, 1, 2, 3)],
        col,
    )


for i in range(34):
    tile(left + 0.34 * i, -0.062, 0.34, 3.748, -0.004, "938e83")
for j in range(20):
    z = -0.062 + 0.1868 * j
    for i in range(35):
        x = left + (i - 0.5 * (j % 2)) * 0.34
        a, b = max(x, left), min(x + 0.34, right)
        if b > a + 0.015 and min(edge(a), edge(b)) > z + 0.006:
            tile(
                a + 0.003,
                z + 0.004,
                b - a - 0.007,
                0.179,
                0,
                rng.choice(("c0b9ab", "b8b2a7", "c7c0b5", "c1b9b1", "bab3a9")),
            )
for i in range(17):
    a = left + 0.68 * i + 0.003
    b = a + 0.674
    pts = [
        (x, floor(x, edge(x)) + t, edge(x) + d)
        for t, d in ((-0.058, 0.058), (0.006, 0.058), (0.006, -0.063))
        for x in (a, b)
    ]
    add(pts, [(0, 1, 3, 2), (2, 3, 5, 4)], "aca7a0")
save("OpenBakker_Paving")


# Splayed steel chairs with curved backs and small outdoor tables.
def chair(x, d, a):
    i = len(vertices)
    for k in (-1, 1):
        for m in (-1, 1):
            rod((k * 0.224, -0.009, m * 0.218), (k * 0.149, 0.427, m * 0.148), 0.012, coal, 6)
    turned(0, 0.411, 0, [(0, 0.191), (0.018, 0.232), (0.041, 0.228)], steel, 12)
    rim = []
    for j in range(13):
        t = -1.569 + 0.2615 * j
        p = (0.293 * sin(t), 0.667 + 0.216 * cos(t), -0.302 * cos(t))
        rim.append(p)
        rod((0.201 * sin(t), 0.449, -0.198 * cos(t)), p, 0.008, coal, 5)
    for p, q in pairwise(rim):
        rod(p, q, 0.014, steel, 6)
    move(i, x, floor(x, d), d, a)


for x in (0.084, 5.061):
    d = 0.713
    y = floor(x, d)
    chair(x - 0.634, d, 1.333)
    chair(x + 0.634, d, -1.272)
    for k in (-1, 1):
        rod((x - 0.323, y - 0.009, d + k * 0.262), (x + 0.299, y + 0.728, d + k * 0.262), 0.015, zinc)
        rod((x + 0.323, y - 0.009, d + k * 0.271), (x - 0.299, y + 0.728, d + k * 0.271), 0.015, zinc)
    box(x, y + 0.728, d, 0.784, 0.045, 0.754, steel)
    turned(x, y + 0.75, d, [(0, 0.081), (0.131, 0.107)], "896b59", 8)
    for i in range(9):
        a = 2 * pi * i / 9
        rod(
            (x, y + 0.859, d),
            (x + 0.087 * cos(a), y + 0.957 + 0.052 * sin(a * 3), d + 0.084 * sin(a)),
            0.026,
            "54703c",
            5,
        )
save("OpenBakker_Tables")


# Freestanding chalk-white board. The coffee and crescent are made
# from solid colours and fixed to the two outward faces.
bx, bd = 3.874, 1.62
for k in (-1, 1):
    i = len(vertices)
    for dx in (-0.388, 0.388):
        box(dx, 0.575, 0.087, 0.052, 1.173, 0.052, "e5ded2")
        rod((dx, -0.01, 0.292), (dx, 0.911, 0.087), 0.018, zinc)
    box(0, 0.664, 0.064, 0.765, 0.971, 0.048, chalk)
    sign("KOFFIE + CROISSANT", 0, 1.016, 0.092, 0.578, 0.041, steel)
    rod((0.139, 0.528, 0.09), (0.139, 0.528, 0.096), 0.155, oak, 14)
    rod((0.139, 0.528, 0.096), (0.139, 0.528, 0.103), 0.118, shadow, 14)
    rod((0.139, 0.528, 0.104), (0.139, 0.528, 0.107), 0.081, "e2b583", 12)
    for j in range(7):
        a = (j - 3) * 0.4
        box(
            -0.109 + 0.171 * sin(a),
            0.723 + 0.114 * cos(a),
            0.097,
            0.079,
            0.066 + 0.087 * cos(a),
            0.015,
            rng.choice(("efb459", "d6853d", "f6c973")),
            -a,
        )
    rod((-0.159, 0.624, 0.108), (-0.159, 0.624, 0.116), 0.135, pink, 16)
    sign("koffie", -0.159, 0.663, 0.118, 0.139, 0.044, chalk)
    sign("croissant", -0.159, 0.592, 0.118, 0.183, 0.043, chalk)
    move(i, bx, floor(bx, bd), bd, k * pi / 2 - 0.607)
save("OpenBakker_Board")
px, pd = 0.024, 1.653
base = floor(px, pd)
for x in (px - 0.821, px + 0.821):
    box(x, base + 0.017, pd, 0.147, 0.116, 0.467, shadow)
box(px, base + 0.285, pd, 2.236, 0.442, 0.557, flint)
for h in (0.181, 0.414):
    box(px, base + h, pd, 2.275, 0.217, 0.6, "c9c6bb")
box(px, base + 0.523, pd, 2.205, 0.011, 0.534, shadow)
box(px - 1.139, base + 0.433, pd + 0.208, 0.013, 0.086, 0.147, "c03a29")
save("OpenBakker_Trough")
# Layered foliage, lobed leaves and small flowers in the long planter.
for i in range(10):
    x = px - 1 + 0.217 * i
    h = base + 0.681 + 0.052 * sin(i * 2.81)
    oval(x, h, pd, 0.216, 0.182, 0.232, rng.choice(("445634", "5d643a", "566439")), 6)
    for j in range(79):
        a = rng.uniform(-pi, pi)
        b = rng.uniform(-0.49, 1.534)
        u = x + 0.261 * sin(a) * cos(b)
        y = h + 0.227 * sin(b) + rng.uniform(-0.024, 0.037)
        d = pd + 0.307 * cos(a) * cos(b)
        i0 = len(vertices)
        s = rng.uniform(0.026, 0.058)
        t = rng.uniform(-0.056, 0.041)
        add(
            [(-s, t, 0), (0, 0.062, -0.022), (s, -t, 0), (0, -0.057, 0.05), (0, 0.012, 0.029)],
            [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)],
            rng.choice(("838e51", "597340", "4c652e", "707d39", "414d37")),
        )
        if j % 8 == 3:
            for k in range(5):
                t = k * 2 * pi / 5
                dx, dy = 0.018 * cos(t), 0.018 * sin(t)
                add(
                    [
                        (0, 0, 0.034),
                        (dx - dy, dy + dx, 0.043),
                        (dx * 2, dy * 2, 0.047),
                        (dx + dy, dy - dx, 0.043),
                    ],
                    [(0, 1, 2, 3)],
                    rng.choice(("f0ddd3", "ffeee2", "d991a4")),
                )
            box(0, 0, 0.044, 0.017, 0.017, 0.012, "ecb141")
        move(i0, u, y, d, a)
save("OpenBakker_Privet")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/OpenBakker.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
