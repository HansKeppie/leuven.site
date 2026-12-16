"""Het Kwadraat, Kortrijksebaan 41.

blender -b --factory-startup --python cities/leuven/bake/kwadraat.py

Metres relative to the original marker, with y up, x towards number 39
and positive z towards the kerb.
"""

import sys
from itertools import pairwise
from math import ceil, cos, pi, sin, tau
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(302)
left, right = -4.47, 5.11
k = 0.317
eaves = 7.136
lead = "42454a"
ink = "282630"
black = "202128"
white = "f3efe0"
cream = "e5e2d5"
sand = "c5bbaa"
slate = "696869"
steel = "a3a6a7"
zinc = "787c80"
plinth = "b2a791"
wood = "815436"
chestnut = "614331"
brown = "9f6b51"
red = "bd8060"
clay = "774f41"


def finish(name):
    save("Kwadraat_" + name)


def slab(a, b, lo, hi, d, t, c):
    box((a + b) * 0.5, (lo + hi) * 0.5, d, b - a, hi - lo, t, c)


def pane(a, b, lo, hi, d, c):
    add([(a, lo, d), (b, lo, d), (b, hi, d), (a, hi, d)], [(0, 1, 2, 3)], c)


def line(points, r, c, n=7):
    for a, b in pairwise(points):
        rod(a, b, r, c, n)


def ring(x, y, d, r, c, turn=0):
    line(
        [(x + r * cos(a + turn), y + r * sin(a + turn), d) for a in (i * tau / 16 for i in range(17))], r * 0.094, c, 5
    )


def crest(x, y, d, s):
    for dx, dy in [(-0.033, 0.043), (0.033, -0.043)]:
        ring(x + dx * s, y + dy * s, d, 0.073 * s, white)
        ring(x + dx * s, y + dy * s, d, 0.042 * s, white)
    sign("kwadraat", x, y - 0.208 * s, d, 0.852 * s, 0.119 * s, white)
    sign("stonefood", x, y - 0.322 * s, d, 0.379 * s, 0.043 * s, white)


# A narrow central opening sits directly below the narrow upper window.
# Only the wall facing the street and the court is limewashed.
upper = [(-1.967, 2.127), (k, 0.713), (2.596, 2.131)]
slab(left, -3.024, -0.78, 3.151, -0.132, 0.262, cream)
slab(3.684, right, -0.78, 3.151, -0.132, 0.262, cream)
for a, b in [(-3.037, -0.498), (1.116, 3.697)]:
    slab(a, b, -0.707, 0.904, -0.132, 0.262, cream)
slab(left, right, 3.142, 4.412, -0.132, 0.262, cream)
slab(left, right, 5.947, eaves, -0.132, 0.262, cream)
prev = left
for x, w in upper:
    slab(prev, x - w / 2, 4.412, 5.947, -0.13, 0.263, cream)
    prev = x + w / 2
slab(prev, right, 4.412, 5.947, -0.13, 0.263, cream)
box(left + 0.129, 3.28, -7.041, 0.258, 7.728, 14.061, cream)
slab(-12.82, -6.661, -0.652, 3.765, -9.569, 0.242, cream)
box(-12.713, 1.56, -11.793, 0.211, 4.387, 4.645, cream)
finish("Lime")

box(right - 0.128, 3.211, -6.987, 0.256, 7.84, 14.013, clay)
slab(left, right, -0.667, eaves, -13.968, 0.262, clay)
slab(-12.82, left, -0.662, 3.614, -14.016, 0.226, clay)
finish("Brick")
box(k, 7.124, -7.004, 9.592, 0.141, 14.031, "57565b")
box(-8.66, 3.715, -11.793, 8.395, 0.134, 4.666, "727373")
for d in [-5.429, -7.878]:
    box(-2.611, 7.536, d, 0.653, 0.891, 0.813, clay)
    for i in range(9):
        box(-2.611, 7.319 + i * 0.073, d, 0.659, 0.006, 0.819, "a88676")
    box(-2.611, 7.984, d, 0.748, 0.064, 0.883, lead)
# Thin shade and pairs of floodlights tucked below the copings.
for y, d, w, h, t, c in [
    (7.15, 0.152, 10.052, 0.238, 0.576, cream),
    (7.282, 0.174, 10.075, 0.056, 0.581, white),
    (7.053, 0.183, 10.057, 0.041, 0.533, white),
    (6.242, 0.168, 9.581, 0.038, 0.413, lead),
]:
    box(k, y, d, w, h, t, c)
    box(-4.431 - d, y, -4.649, t, h, 9.296, c)
for x in [-3.013, -0.639, 0.364, 3.702]:
    for j in [-1, 1]:
        a = (x + 0.089 * j, 6.845, 0.074)
        b = (x + 0.127 * j, 6.761, 0.251)
        rod(a, b, 0.072, ink, 9)
        rod(b, (b[0] + j * 0.006, 6.749, 0.275), 0.066, zinc, 9)
for d in [-1.226, -2.636, -5.398, -6.113]:
    for j in [-1, 1]:
        rod((-4.532, 6.857, d + 0.117 * j), (-4.716, 6.758, d + 0.136 * j), 0.063, ink)
finish("Roof")

for x, w in upper:
    box(x, 5.177, -0.18, w, 1.556, 0.096, "475264")
    panes = [0] if w < 1 else [-0.319, 0, 0.319]
    for i, t in enumerate(panes):
        box(x + w * t, 5.181, -0.105, w / len(panes) - 0.072, 1.394, 0.021, ["68727f", "808792", "6e7885"][i])
    for y in [4.446, 5.909]:
        box(x, y, -0.066, w, 0.079, 0.102, black)
    for i in range(len(panes) + 1):
        box(x + (w - 0.066) * (i / len(panes) - 0.5), 5.178, -0.068, 0.067, 1.539, 0.105, ink)
    box(x, 4.365, 0.029, w + 0.274, 0.096, 0.337, slate)
    box(x, 5.968, 0.016, w + 0.093, 0.064, 0.184, "7e7b77")
for a, b in [(left, -0.502), (1.113, right)]:
    for j in range(3):
        w = (b - a) / 3
        box(a + w * (j + 0.5), -0.025, 0.021, w - 0.012, 1.307, 0.073, rng.choice([plinth, "b6ad98", "b2aa9c"]))
box(k, 3.189, 0.028, 7.373, 0.094, 0.343, "827d77")
for x in [-2.317, -1.34, 0.53, 1.372, 2.628]:
    box(x, 3.189, 0.199, 0.008, 0.093, 0.017, lead)
box(-4.182, 1.178, 0.121, 0.386, 0.362, 0.224, ink)
box(-4.182, 1.259, 0.236, 0.332, 0.034, 0.033, black)
sign("41", -4.182, 1.135, 0.24, 0.167, 0.112, white)
finish("Upper")

# Centre door with fixed side pane, three stone treads and door mark.
for a, b, lo, hi, c in [
    (-0.498, 1.116, 2.534, 3.144, ink),
    (-0.477, 1.092, 0.571, 0.722, ink),
    (-0.474, 1.094, 0.698, 1.148, lead),
]:
    slab(a, b, lo, hi, -0.332, 0.184, c)
for x in [-0.498, 1.114]:
    box(x, 1.848, -0.181, 0.097, 2.546, 0.513, ink)
    for y in [0.846, 1.691, 2.437]:
        box(x, y, -0.167, 0.116, 0.048, 0.474, black)
for y in [2.611, 2.724, 2.839, 2.951]:
    box(k, y, 0.005, 0.432, 0.091, 0.063, steel)
for x in [-0.403, 0.101, 1.009]:
    box(x, 1.59, -0.378, 0.095, 1.993, 0.131, ink)
for y in [1.124, 2.493, 0.734]:
    box(k, y, -0.368, 1.475, 0.081, 0.149, black)
for i in range(9):
    box(0.191 + i * 0.094, 0.909, -0.271, 0.086, 0.328, 0.04, ink)
box(-0.159, 0.981, -0.287, 0.361, 0.438, 0.05, ink)
box(0.101, 1.562, -0.286, 0.065, 0.329, 0.064, zinc)
rod((0.104, 1.604, -0.213), (0.279, 1.628, -0.213), 0.018, steel)
for i in range(3):
    hi = 0.214 + i * 0.182
    end = 0.656 - 0.269 * i
    box(k, hi - 0.358, (end - 0.612) / 2, 1.945 - 0.115 * i, 0.716, end + 0.612, ["8b8681", "898687", "615e5d"][i])
    box(k, hi - 0.023, end, 0.017 + 1.945 - 0.115 * i, 0.057, 0.063, "aba89f")
box(k, 0.605, -0.142, 1.55, 0.059, 0.537, slate)
finish("Entrance")
crest(0.564, 1.965, -0.314, 0.718)
sign("INGANG", 0.573, 1.522, -0.309, 0.427, 0.071, white)
line([(0.299, 1.487, -0.305), (0.239, 1.516, -0.305), (0.299, 1.549, -0.305)], 0.006, white)
rod((0.243, 1.516, -0.305), (0.341, 1.516, -0.305), 0.006, white)
finish("Mark")

# The hanging square carries the same logo on both faces.
for y in [3.533, 4.161]:
    box(k, y, 0.167, 0.091, 0.058, 0.369, ink)
    box(k, y, 0.021, 0.219, 0.156, 0.064, lead)
box(k, 3.869, 0.791, 0.204, 1.112, 1.137, ink)
for y in [3.319, 4.411]:
    box(k, y, 0.791, 0.179, 0.033, 1.132, lead)
for d in [0.236, 1.346]:
    box(k, 3.864, d, 0.194, 1.089, 0.066, lead)
for a in [pi / 2, -pi / 2]:
    i = len(vertices)
    crest(0, 0.141, 0.109, 1.055)
    box(0, -0.483, 0.104, 1.036, 0.01, 0.006, steel)
    move(i, k, 3.862, 0.787, a)
finish("Blade")

# Wide sash windows and leaded fanlights, with three grasses per side.
for a, b in [(-3.024, -0.503), (1.117, 3.684)]:
    x = (a + b) * 0.5
    for u in [a + 0.039, b - 0.039]:
        box(u, 2.016, -0.026, 0.082, 2.257, 0.224, black)
    for y in [0.963, 1.731, 2.557, 3.083]:
        box(x, y, -0.013, b - a, 0.097, 0.208, ink)
    box(x, 0.918, 0.035, b - a + 0.206, 0.102, 0.392, slate)
    box(x, 0.995, 0.064, b - a + 0.126, 0.065, 0.233, ink)
    for j in range(10):
        w = (b - a - 0.156) / 10
        x1 = a + 0.078 + j * w
        x2 = x1 + w
        for direction in [-1, 1]:
            line(
                [
                    (x1 + 0.5 * w, 2.812 + direction * 0.198, 0.054),
                    (x2, 2.812, 0.054),
                    (x1 + 0.5 * w, 2.812 - direction * 0.198, 0.054),
                ],
                0.006,
                "adac9f",
                5,
            )
            rod((x1, 2.812, 0.054), (x1 + 0.5 * w, 2.812 + direction * 0.198, 0.054), 0.006, "87887e", 5)
    for u in [a + 0.122, b - 0.119]:
        for y in [2.641, 2.995]:
            ring(u, y, 0.061, 0.033, steel)
finish("Frames")
for a, b, lo, hi, d in [
    (-2.991, -0.551, 0.991, 3.052, -0.068),
    (1.166, 3.642, 0.998, 3.047, -0.067),
    (-0.411, 1.013, 1.143, 2.494, -0.34),
]:
    pane(a, b, lo, hi, d, "687588")
finish("Screen")
box(1.994, 2.139, -0.086, 1.545, 0.586, 0.015, "302f32")
for x in [1.257, 2.72]:
    for y in [1.882, 2.392]:
        rod((x, y, -0.041), (x, y, -0.017), 0.021, sand)
for i, (txt, w) in enumerate([("WOOD FIRED PIZZA", 1.149), ("BLACK TIGER GAMBAS", 1.181), ("SOUVLAKI", 0.804)]):
    sign(txt, 1.439 + w / 2, 2.313 - i * 0.154, -0.036, w, 0.102, white)
for x in [1.273, 1.376, 2.711]:
    box(x, 2.136, -0.041, 0.01, 0.493, 0.012, white)
for y in [1.889, 2.385]:
    box(1.987, y, -0.041, 1.408, 0.013, 0.012, cream)
finish("Menu")

for x in [-2.51, -1.741, -0.992, 1.581, 2.391, 3.217]:
    box(x, 1.062, -0.299, 0.551, 0.128, 0.249, "77695f")
    box(x, 1.129, -0.298, 0.565, 0.018, 0.247, "403838")
    for j in range(34):
        u = x + rng.uniform(-0.234, 0.234)
        d = rng.uniform(-0.377, -0.214)
        line(
            [
                (u, 1.103, d),
                (u + rng.uniform(-0.031, 0.026), 1.312, d),
                (u + rng.uniform(-0.093, 0.085), rng.uniform(1.361, 1.71), d),
            ],
            0.007,
            rng.choice(["a79355", "77713c", "889252", "82a078"]),
            5,
        )
finish("Grasses")

# Dining room glimpsed through the glazing. Keep a clear centre aisle.
box(k, 0.518, -2.678, 9.331, 0.099, 5.118, wood)
box(k, 1.926, -5.22, 9.386, 3.126, 0.196, "624d43")
box(k, 3.272, -2.829, 9.366, 0.169, 5.398, lead)
for x in [-2.121, 2.447]:
    box(x, 1.176, -4.909, 3.801, 1.173, 0.252, "655248")
    for j in range(13):
        box(x + (j - 6) * 0.268, 1.387, -4.741, 0.249, 0.698, 0.142, rng.choice(["7a6654", "826959", "6a5751"]))
    for z in [-1.483, -3.626]:
        turned(x, 0.531, z, [(0, 0.283), (0.044, 0.276), (0.093, 0.066), (0.664, 0.055)], black)
        turned(x, 1.191, z, [(0, 0.57), (0.014, 0.63), (0.069, 0.631), (0.079, 0.591)], "b3845c", 18)
        for t in [-1, 1]:
            box(x + t * 0.704, 0.986, z, 0.353, 0.068, 0.39, "735e4e")
            box(x + t * 0.847, 1.243, z, 0.098, 0.507, 0.388, "816955")
            for dz in [-0.139, 0.139]:
                rod((x + t * 0.751, 0.551, z + dz), (x + t * 0.743, 1.021, z + dz), 0.017, black)
            turned(
                x + t * 0.357,
                1.264,
                z + 0.202,
                [(0, 0.048), (0.016, 0.047), (0.017, 0.011), (0.098, 0.009), (0.123, 0.047), (0.21, 0.055)],
                "c2b9a2",
                8,
            )
            box(x + t * 0.382, 1.276, z - 0.098, 0.182, 0.014, 0.249, "e5d7c9")
            rod((x + t * 0.478, 1.294, z - 0.016), (x + t * 0.478, 1.294, z - 0.173), 0.008, steel)
        for dx in [-0.136, 0.174]:
            rod((x + dx, 2.536, z), (x + dx, 3.247, z), 0.009, ink)
# Framed wall decorations visible through the left sash.
box(-1.741, 2.4, -5.072, 2.17, 1.08, 0.087, "494036")
for i in range(19):
    for j in range(9):
        box(
            -2.688 + i * 0.105,
            2.023 + j * 0.095,
            -5.019,
            0.098,
            0.091,
            0.022,
            rng.choice(["c38d68", "b2975c", "c67056", "526867", "6e8d8a", "9c7854", "5b645b"]),
        )
for j in range(3):
    x = 1.392 + j * 0.895
    box(x, 2.451, -5.069, 0.668, 0.611, 0.084, wood)
    box(x, 2.451, -5.011, 0.615, 0.546, 0.061, "ad9068")
    ring(x, 2.473, -4.973, 0.142, "885744")
    for h in [-0.19, 0.203]:
        box(x, 2.439 + h, -4.974, 0.41, 0.023, 0.013, "735045")
finish("Dining")
for x in [-2.121, 2.447]:
    for z in [-1.483, -3.626]:
        for dx in [-0.136, 0.174]:
            oval(x + dx, 2.566 + dx * 0.243, z, 0.106, 0.112, 0.105, "ffe3a2", 10)
finish("Led")

# Returning along the east wall, the long red plaque is mounted above
# the service pipe. The lamp stands just outside the utility box.
i = len(vertices)
box(0, 0, 0.033, 2.527, 0.468, 0.092, slate)
box(0, 0, 0.087, 2.469, 0.412, 0.046, "952833")
for y in [-0.188, 0.188]:
    box(0, y, 0.114, 2.423, 0.014, 0.017, "d5b776")
for t in [-1, 1]:
    oval(t * 1.229, 0, 0.073, 0.118, 0.217, 0.042, slate)
    ring(t * 1.129, 0, 0.124, 0.047, "d7ba79")
sign("STELLA ARTOIS", 0, 0, 0.124, 2.013, 0.219, white)
ring(0, 0.239, 0.109, 0.115, "c5a765")
ring(0, 0.239, 0.108, 0.073, "ceb887")
move(i, left, 3.913, -1.774, -pi / 2)
line(
    [
        (-4.551, 3.966, -3.622),
        (-4.551, 3.146, -3.622),
        (-4.551, 3.029, -3.745),
        (-4.551, 3.029, -9.327),
        (-4.551, 2.931, -9.391),
        (-4.551, 0.292, -9.391),
    ],
    0.062,
    lead,
)
for d in [-5.063, -6.838]:
    rod((-4.441, 3.308, d), (-4.714, 3.344, d), 0.101, zinc)
    rod((-4.689, 3.372, d), (-4.772, 3.267, d), 0.131, slate)
box(-4.824, 0.493, -0.886, 0.436, 0.943, 1.248, ink)
for j in range(15):
    box(-5.051, 0.514, -1.435 + 0.077 * j, 0.033, 0.838, 0.029, lead)
box(-4.831, 0.951, -0.886, 0.464, 0.052, 1.296, lead)
turned(
    -4.98, 0, -0.02, [(0, 0.115), (0.066, 0.117), (0.176, 0.081), (1.94, 0.075), (5.774, 0.053), (6.988, 0.047)], steel
)
rod((-4.98, 6.968, -0.02), (-4.98, 7.03, 0.451), 0.051, steel)
oval(-4.98, 7.036, 0.442, 0.159, 0.119, 0.351, zinc)
oval(-4.98, 6.964, 0.442, 0.157, 0.082, 0.336, "d8d8cf")
finish("Stella")
for x in [-11.837, -10.492, -9.122, -7.75]:
    box(x, 2.968, -9.387, 0.165, 0.161, 0.163, zinc)
    box(x, 2.968, -9.305, 0.129, 0.054, 0.021, sand)
slab(-6.722, -4.411, 3.113, 3.752, -9.405, 0.245, lead)
slab(-6.726, -4.421, 0.023, 3.267, -9.758, 0.153, ink)
for x in [-6.098, -5.091]:
    box(x, 1.634, -9.619, 0.934, 2.562, 0.131, "56615f")
    box(x, 2.917, -9.549, 0.931, 0.172, 0.07, "747d79")
    box(x, 1.653, -9.518, 0.891, 0.067, 0.088, ink)
    box(x, 1.536, -9.441, 0.062, 0.243, 0.069, steel)
for x in [-6.642, -5.6, -4.531]:
    box(x, 1.741, -9.537, 0.113, 2.829, 0.193, black)
slab(-6.719, -4.474, -0.191, 0.469, -9.437, 0.802, zinc)
slab(-6.719, -4.474, -0.153, 0.387, -8.938, 0.192, slate)
finish("Wing")


# Freestanding Corten boxes flank the walk to the second doorway.
def level(x, d):
    # Bilinear interpolation of terrain samples in millimetres.
    a, b = min(19.999, max(0, (x + 20) / 2)), min(9.999, max(0, (d + 16) / 2))
    u, v = int(a), int(b)

    def row(j):
        return levels[j][u] * (1 - a + u) + levels[j][u + 1] * (a - u)

    return (row(v) * (1 - b + v) + row(v + 1) * (b - v)) * 0.001


levels = (
    (601, 584, 567, 551, 542, 537, 532, 527, 523, 518, 513, 508, 503, 498, 493, 489, 484, 479, 474, 470, 477),
    (540, 523, 507, 490, 482, 477, 472, 467, 462, 457, 453, 448, 443, 438, 433, 428, 423, 419, 414, 410, 417),
    (479, 462, 446, 429, 421, 416, 412, 407, 402, 397, 392, 387, 382, 378, 373, 368, 363, 358, 353, 350, 357),
    (418, 401, 385, 368, 361, 356, 351, 346, 342, 337, 332, 327, 322, 317, 312, 308, 303, 298, 293, 290, 298),
    (357, 340, 324, 307, 301, 296, 291, 286, 281, 276, 272, 267, 262, 257, 252, 247, 242, 238, 233, 231, 238),
    (296, 280, 263, 246, 240, 235, 231, 226, 221, 216, 211, 206, 201, 197, 192, 187, 182, 177, 172, 171, 178),
    (235, 219, 202, 185, 180, 175, 170, 165, 161, 156, 151, 146, 141, 136, 131, 127, 122, 117, 112, 111, 118),
    (174, 158, 141, 124, 120, 115, 110, 105, 100, 95, 91, 86, 81, 76, 71, 66, 61, 57, 52, 52, 59),
    (103, 97, 80, 64, 59, 54, 50, 45, 40, 35, 30, 25, 20, 16, 11, 6, 1, -4, -9, -8, -1),
    (27, 27, 19, 4, -1, -6, -11, -16, -20, -25, -30, -35, -40, -45, -50, -54, -59, -64, -69, -68, -61),
    (-49, -49, -49, -57, -61, -66, -71, -76, -81, -86, -91, -95, -100, -105, -110, -115, -120, -124, -129, -127, -120),
)
planters = [
    (-6.673, -1.329),
    (-7.326, -3.192),
    (-7.612, -5.324),
    (-7.683, -7.537),
    (-10.294, -7.863),
    (-13.612, -7.928),
]
for j, (x, d) in enumerate(planters):
    y = level(x, d)
    w, t = (0.312, 0.618) if j < 4 else (0.521, 0.361)
    box(x, y + 0.394, d, w * 2, 0.743, t * 2, "80503c")
    box(x, y + 0.761, d, w * 2 + 0.023, 0.043, t * 2 + 0.022, "91604b")
    box(x, y + 0.788, d, w * 2 - 0.073, 0.02, t * 2 - 0.071, "554435")
    if j % 2 == 0:
        rod((x, y + 0.77, d), (x + 0.012, y + 2.202, d), 0.036, "827465")
        for a in range(9):
            rod((x, y + 1.684, d), (x + 0.25 * cos(a), y + 2.234, d + 0.25 * sin(a)), 0.013, chestnut)
finish("Planters")
for j, (x, d) in enumerate(planters):
    y = level(x, d)
    if j % 2 == 0:
        for i in range(18):
            r = rng.uniform(0.064, 0.38)
            oval(
                x + r * cos(i * 2.35),
                y + rng.uniform(2.139, 2.517),
                d + r * sin(i * 2.35),
                0.215,
                rng.uniform(0.136, 0.274),
                0.196,
                rng.choice(["899058", "606d43", "919160", "7e8150"]),
                6,
            )
    for n in range(15):
        u, v = (0.241, 0.48) if j < 4 else (0.388, 0.276)
        oval(
            x + rng.uniform(-u, u),
            y + 0.919,
            d + rng.uniform(-v, v),
            0.172,
            rng.uniform(0.102, 0.323),
            0.213,
            rng.choice(["595d3b", "797e51", "605e48", "8e905b"]),
            5,
        )
finish("Privet")
# Number 39 adjoins the upper storey now. The two brick tones
# distinguish the new entrance from the retained three arched bays.
for x, w in [(5.231, 0.242), (10.69, 0.526)]:
    box(x, 1.166, -5.871, w, 3.943, 11.86, red)
slab(8.546, 10.578, -0.611, 3.065, -2.506, 0.331, red)
box(8.667, 1.47, -4.1, 0.24, 3.283, 3.532, red)
box(9.313, 1.473, -8.845, 0.265, 3.422, 6.016, red)
slab(8.52, 9.376, -0.387, 2.971, -5.921, 0.154, red)
slab(5.11, 10.962, 2.95, 5.899, -0.033, 0.267, red)
box(8.022, 4.349, -11.72, 5.839, 3.018, 0.151, red)
# Keep the rear pitched roof beyond the front block.
slab(10.937, 19.83, -0.971, 5.89, -0.061, 0.274, "805949")
slab(10.937, 19.83, -0.874, 5.887, -11.739, 0.151, clay)
for x in [10.968, 19.738]:
    box(x, 2.572, -5.84, 0.184, 6.611, 11.738, clay)
add([(19.814, 5.851, 0.043), (19.814, 8.398, -5.799), (19.814, 5.851, -11.846)], [(0, 1, 2)], clay)
finish("Next_Brick")
for d in [0.183, -11.99]:
    add(
        [(5.046, 5.872, d), (19.991, 5.872, d), (19.991, 8.428, -5.786), (5.046, 8.428, -5.786)],
        [(0, 1, 2, 3)],
        "55585d",
    )
add([(5.065, 5.812, 0.032), (5.065, 8.406, -5.799), (5.065, 5.812, -11.846)], [(0, 1, 2)], "796455")
rod((5.03, 8.426, -5.786), (19.96, 8.426, -5.786), 0.097, "646367")
finish("Tile")
box(8.087, 2.967, -5.769, 5.783, 0.197, 11.772, "918372")
for x in [5.36, 8.631]:
    rod((x, 2.853, -3.375), (x, 2.831, -9.287), 0.014, lead)
for x in [5.31, 7.103, 9.161]:
    for z in [-2.345, -4.432, -7.287, -10.318]:
        box(x, 2.858, z, 0.149, 0.032, 0.386, "a89e91")
for x in [5.309, 10.835, 19.732]:
    rod((x, -0.081, 0.146), (x, 5.948, 0.146), 0.052, "4f4741")
box(5.254, 1.595, 0.117, 0.192, 0.216, 0.164, ink)
for i in range(3):
    box(5.393, 1.354, -2.241 - 0.407 * i, 0.11, 0.271, 0.378, ink)
    box(5.458, 1.407, -2.241 - 0.407 * i, 0.038, 0.028, 0.239, zinc)
slab(8.491, 10.557, -0.144, 0.215, -1.849, 1.838, slate)
box(9.476, 1.408, -2.306, 1.043, 2.382, 0.107, ink)
box(9.856, 1.399, -2.215, 0.041, 0.684, 0.063, black)
box(10.393, 1.402, -1.562, 0.111, 2.389, 0.972, ink)
box(10.332, 1.398, -1.893, 0.072, 0.647, 0.04, zinc)
box(8.593, 0.431, -0.994, 0.403, 0.529, 0.456, brown)
oval(8.593, 0.716, -0.994, 0.296, 0.243, 0.331, "7c8a47", 7)
for x in [6.975, 8.906]:
    box(x, 4.444, 0.137, 1.258, 1.427, 0.117, ink)
    for s in [-0.29, 0.29]:
        box(x + s, 4.444, 0.204, 0.506, 1.289, 0.022, "636e79")
    box(x, 3.724, 0.194, 1.286, 0.067, 0.221, "b39370")
for x in [12.397, 15.417, 18.336]:
    for y, h in [(1.812, 1.894), (4.428, 1.37)]:
        w = 1.673 if y < 3 and x != 15.417 else 0.963
        box(x, y, 0.115, w, h, 0.134, ink)
        for n in [-1, 1]:
            box(x + w * 0.234 * n, y, 0.192, w * 0.407, h - 0.163, 0.019, "616873")
            box(x + n * (w / 2 + 0.102), y + h / 2 - 0.063, 0.212, 0.224, 0.348, 0.092, sand)
        for n in range(-5, 6):
            box(
                x + n * (w + 0.136) / 11,
                y + h / 2 + 0.136 - 0.117 * (n / 5) ** 2,
                0.19,
                w / 11 + 0.006,
                0.212,
                0.058,
                cream if n == 0 else brown,
                0.071 * -n,
            )
        box(x, y - h / 2, 0.132, w + 0.14, 0.077, 0.288, zinc)
slab(10.974, 19.843, -0.539, 0.674, 0.119, 0.135, plinth)
box(15.417, 1.305, 0.246, 1.016, 2.47, 0.125, ink)
box(15.417, 1.081, 0.323, 0.876, 1.776, 0.042, "5b473b")
box(15.417, 1.719, 0.356, 0.564, 0.049, 0.034, ink)
box(15.072, 1.272, 0.378, 0.051, 0.281, 0.064, zinc)
for x in [9.476, 9.061]:
    box(x, 1.422, -2.241, 0.013, 2.316, 0.012, lead)
box(9.843, 1.413, -2.189, 0.028, 0.647, 0.034, zinc)
for x in [5.965, 8.286]:
    box(x, 2.846, -5.388, 0.023, 0.032, 10.614, "73716b")
box(15.417, 0.028, 0.347, 1.241, 0.324, 0.583, slate)
box(12.534, 5.863, 0.133, 14.843, 0.137, 0.531, "644c3e")
finish("Passage")


# Kerb from WGO 2790491. The courtyard and underpass are separate
# surfaces. Their levels follow the same terrain triangles.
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


paving(-16.336, -4.41, -9.562, 0.04, "bcaa8f")
paving(-16.336, -12.806, -12.681, -9.562, "a8977c")
paving(5.022, 10.81, -12.287, 0.127, "6d7074")
paving(-16.34, 5.111, -0.046, 2.127, "9d8b83", 0.037, 0.006)
paving(5.111, 19.86, -0.046, 2.127, "965f57", 0.037, 0.006)
paving(-16.34, 19.86, 2.127, 2.313, "ada59a", 0.048, 0.006)
finish("Forecourt")
for x in [-2.895, 4.082, 10.768]:
    d = 2.127 + 0.006 * x
    v = level(x, d) + 0.022
    turned(x, v, d, [(0, 0.108), (0.054, 0.103), (0.067, 0.041), (0.761, 0.044), (0.772, 0.037)], ink, 10)
    turned(x, v + 0.606, d, [(0, 0.045), (0.073, 0.045)], "ba5551", 10)
    turned(x, v + 0.693, d, [(0, 0.045), (0.056, 0.045)], white, 10)
for j in range(12):
    d = 0.159 + j * 0.166
    paving(-16.337, 5.11, d, d + 0.008, "887972", 0.042, 0.006)
    for i in range(54):
        x = -16.312 + i * 0.393 + 0.161 * (j % 2)
        paving(x, x + 0.009, d + 0.009, d + 0.166, "8e7c74", 0.043, 0.006)
for j in range(48):
    x = -16.164 + j * 0.762
    paving(x, x + 0.015, 2.13, 2.312, "7f7970", 0.055, 0.006)
for j in range(8):
    x = -5.981 + j * 0.048
    box(x, level(x, 2.171) + 0.054, 2.163, 0.031, 0.023, 0.163, lead)
for j in range(20):
    d = 0.127 + j * 0.099
    paving(5.123, 19.831, d, d + 0.005, "86564d", 0.044, 0.006)
# Joint lines in the brick paving through the arch.
for j in range(47):
    d = -0.072 - j * 0.196
    paving(5.362, 8.613, d, d + 0.009, "55585d", 0.034)
    for i in range(10):
        x = 5.376 + i * 0.319 + j % 2 * 0.16
        paving(x, x + 0.008, d + 0.009, d + 0.196, "606366", 0.034)
finish("Footway")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Kwadraat.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
