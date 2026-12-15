"""Original Sint-Donatuspark sculptures, bandstand and piano.

Metres, Y up. The tower looks NW into the park and the bandstand
faces ENE. The game places the two assemblies on their survey axes.
"""

import sys
from pathlib import Path
from math import cos, sin, sqrt, pi, tau
from random import Random
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, turned, oval, loft, save, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(1898)
brass = "daa255"
pale = "e5d6bb"
stone = "acaa9d"
iron = "36413e"
green = "576a62"
wood = "966745"
black = "17191c"


def yaw(i, x, y, z, a):
    c, s = cos(a), sin(a)
    for k in range(i, len(vertices)):
        u, v, w = vertices[k]
        vertices[k] = (x + c * u - s * v, -z + s * u + c * v, y + w)


def ring(x, y, z, r, thick, c, n=18):
    for k in range(n):
        a, b = k * tau / n, (k + 1) * tau / n
        rod((x + r * cos(a), y + r * sin(a), z), (x + r * cos(b), y + r * sin(b), z), thick, c, 6)


# Distinct bands of dark iron sandstone and pale stone in the curved
# face of the old rampart. Vary individual widths and the broken edges.
limestone = ("c1bba4", "cac3a9", "d5c9ad", "afa890", "bfb196", "cbbda2")
rubble = ("9c9076", "a19876", "b0a381", "81775e", "95896d", "a39681")
dark = ("524236", "574336", "664c37", "694e41", "544739")


def rock(y):
    return rng.choice(limestone if y > 5.47 else dark if 2.8 < y < 5.4 and int(y / 0.32) % 2 == 0 else rubble)


def arcstone(x, z, y, r1, r2, h, a, b, color):
    points = [
        (x + r * cos(t), y + v, z + r * sin(t)) for v in (0, h) for t, r in [(a, r1), (a, r2), (b, r2), (b, r1)]
    ]
    add(points, [(0, 1, 2, 3), (7, 6, 5, 4), (1, 5, 6, 2), (3, 7, 4, 0), (0, 4, 5, 1), (2, 6, 7, 3)], color)


def coursed(x, z, r, lo, hi, top):
    for j in range(-4, top):
        y = j * 0.32
        outer = r + 0.25 * max(0, 1 - y / 3.3)
        count = round((hi - lo) * r / rng.uniform(0.52, 0.79))
        for k in range(count):
            a = lo + (k + (j % 2) * 0.5) * (hi - lo) / count
            b = a + (hi - lo) / count
            if j in [19, 20, 21, 24, 25, 26] and abs(a + 1.314) < 0.087:
                continue
            arcstone(
                x, z, y, outer - 0.87, outer + rng.uniform(-0.041, 0.051), 0.309, a + 0.0019, b - 0.0019, rock(y)
            )
        for k in range(12):
            arcstone(
                x,
                z,
                y,
                outer - 0.791,
                outer - 0.109,
                0.32,
                lo + (hi - lo) * k / 12,
                lo + (hi - lo) * (k + 1) / 12,
                "574f43",
            )
    for i in range(32):
        a = lo + (hi - lo) * i / 32
        arcstone(x, z, top * 0.32 - 0.023, r - 0.89, r + 0.005, 0.128, a, a + (hi - lo) / 32, "928b75")


def wall(x1, x2, z, y1, y2, depth):
    box((x1 + x2) / 2, (y1 + y2) / 2, z - depth * 0.5 - 0.108, x2 - x1, y2 - y1, depth, "776b57")
    rows = round((y2 - y1) / 0.32)
    for j in range(rows):
        dy = (y2 - y1) / rows
        y = y1 + j * dy
        count = max(1, round((x2 - x1) / rng.uniform(0.52, 0.83)))
        breaks = [x1] + [x1 + (x2 - x1) * (i + rng.uniform(-0.23, 0.23)) / count for i in range(1, count)] + [x2]
        for a, b in zip(breaks, breaks[1:]):
            box(
                (a + b) * 0.5,
                y + dy * 0.5,
                z - 0.138 + rng.uniform(-0.04, 0.046),
                b - a - 0.016,
                dy - 0.015,
                0.332,
                rock(y),
            )


def vault(x, y, z, r, depth, top):
    # Tapered voussoirs around the soffit of each arch.
    for i in range(19):
        a, b = pi * i / 19, pi * (i + 1) / 19
        pts = []
        for zz in (z - depth, z):
            for t, rr in ((a + 0.005, r), (a + 0.005, r + 0.363), (b - 0.005, r + 0.363), (b - 0.005, r)):
                pts.append((x + rr * cos(t), y + rr * sin(t), zz))
        add(
            pts,
            [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)],
            rng.choice(["e3d6b7", "ede2c6", "f3e5c4", "e3d5b9"]),
        )
    for k in range(18):
        dx = (k - 8.5) * r / 9
        low = y + sqrt(max(0.001, (r + 0.27) ** 2 - dx**2))
        box(x + dx, (low + top) * 0.5, z - depth * 0.5 - 0.106, r / 9 + 0.001, top - low, depth, rock(low))


def recess(x, y, z, r, base, col):
    # Recessed inner arch lining, darkened below the soffit.
    for j in range(18):
        dx = (j - 8.5) * r / 9
        high = y + sqrt(max(0.001, r * r - dx * dx))
        box(x + dx, (base + high) * 0.5, z, r / 9 + 0.003, high - base, 0.114, col)


# Tall rounded projection on the pond side and its recessed loops.
# Leave the rear of the projecting cylinder open to the gallery.
for j in range(28):
    arcstone(-2.39, 0.014, -0.63, 0.02, 3.951, 5.755, pi + j * pi / 28, pi + (j + 1) * pi / 28, "796e5b")
coursed(-2.39, 0.014, 4.154, pi * 0.893, 2 * pi + 0.177, 32)
for y in (6.34, 7.99):
    box(-1.568, y, -4.031, 0.235, 0.938, 0.208, "302b27")
coursed(3.568, 0.29, 2.911, pi * 1.22, pi * 2.35, 15)
# The rear gallery has two round arches above a low passage.
wall(-6.34, 0.426, 2.596, -0.83, 5.04, 3.15)
wall(0.4, 1.725, 3.522, -0.83, 5.04, 3.264)
wall(4.467, 5.537, 3.522, -0.83, 5.04, 3.934)
vault(3.096, 2.348, 3.655, 1.371, 3.314, 5.04)
recess(3.096, 2.348, 3.019, 1.375, -0.297, "3e382f")
wall(-6.305, -5.73, 2.546, 5.04, 10.19, 1.552)
wall(-1.612, 1.124, 2.627, 5.04, 10.19, 1.63)
wall(4.833, 5.44, 2.68, 5.04, 9.425, 1.76)
vault(-3.671, 7.315, 2.689, 2.059, 1.53, 10.19)
vault(2.979, 6.657, 2.714, 1.855, 1.48, 9.425)
wall(1.046, 5.377, 0.676, 5.053, 9.403, 1.22)
recess(-3.671, 7.315, 0.517, 2.095, 5.08, "433e32")
recess(2.979, 6.657, 1.174, 1.857, 5.08, "7e7566")
wall(0.67, 1.285, 1.1, 5.04, 9.724, 3.473)
box(-3.481, 5.06, 1.348, 5.96, 0.21, 2.99, "8b836e")
for k in range(12):
    i = len(vertices)
    box(0, 0.15, 0, 0.607, 0.273, 1.23, rng.choice(rubble))
    yaw(i, -1.92 + k * 0.494, 4.994, 2.761 + 0.087 * k, -0.186)
for k in range(9):
    box(2.052 + k * 0.381, 9.41, 1.353, 0.37, rng.uniform(0.126, 0.38), 2.289, rng.choice(limestone))
for k in range(16):
    x = rng.uniform(-0.654, 0.481)
    box(x, 9.713 + rng.random() * 0.44, 2.705, 0.341, 0.311, 0.197, rng.choice(rubble))
# Slim conservation banner on the gallery pier.
box(-0.246, 7.44, 2.77, 0.981, 3.83, 0.106, "252439")
for y in [5.51, 9.37]:
    rod((-0.851, y, 2.791), (0.358, y, 2.791), 0.034, iron)
for y in [8.57, 8.77, 8.97]:
    box(-0.246, y, 2.841, 0.526, 0.082, 0.021, pale)
oval(-0.248, 7.625, 2.848, 0.229, 0.23, 0.015, "995547")
# Ivy trails down the parapet and gathers in the lower joints.
for x0, y0, z0, L in [
    (-5.84, 10.22, 2.73, 3.86),
    (-4.84, 4.84, 2.73, 3.84),
    (-1.26, 4.986, 2.76, 1.774),
    (0.786, 4.879, 3.687, 2.34),
    (5.09, 4.861, 3.658, 1.776),
]:
    for j in range(14):
        x = x0 + rng.uniform(-0.55, 0.55)
        z = z0 + rng.uniform(0.012, 0.065)
        y = y0
        for k in range(rng.randint(3, round(L * 10))):
            a = rng.uniform(-0.921, 0.921)
            x += 0.128 * sin(a)
            y -= 0.108
            col = rng.choice(["4c6125", "536e2b", "3e562c", "618538", "77953b", "598242"])
            add(
                [
                    (x, y, z),
                    (x + 0.114, y - 0.062, z - 0.043),
                    (x + 0.17 * sin(a), y - 0.251, z + 0.055),
                    (x - 0.127, y - 0.083, z - 0.037),
                ],
                [(0, 1, 2), (0, 2, 3)],
                col,
            )
save("Donatustoren")

# Plinth, seven splayed steps, a semicircular wooden sounding board
# and a deep roof cantilever. The centre of the proscenium is (0,0).
stage = 1.392
for j in range(30):
    a = pi + pi * j / 30
    b = pi + pi * (j + 1) / 30
    arcstone(0, 0, -1.27, 0.001, 7.918, stage + 1.27, a, b, stone)
    arcstone(0, 0, 0.186, 7.915, 8.012, 0.23, a, b, "84867f")
    arcstone(0, 0, 1.206, 7.854, 8.061, 0.213, a, b, pale)
    arcstone(0, 0, stage, 7.453, 7.918, 5.981, a, b, "d6d3bc")
    for h in (1.55, 2.03, 6.97, 7.155):
        arcstone(0, 0, h, 7.36, 7.935, 0.093, a, b, "c1bfa9")
    for i in range(4):
        t = a + (b - a) * i / 4
        rod((7.411 * cos(t), stage, 7.411 * sin(t)), (7.411 * cos(t), 7.293, 7.411 * sin(t)), 0.027, "adaba0", 5)
    arcstone(0, 0, 7.35, 0.001, 8.471, 0.322, a, b, "6d7773")
    arcstone(0, 0, 7.279, 0.001, 8.398, 0.081, a, b, "ded8bb")
    for k in range(7):
        r = k * 1.051 + 0.048
        arcstone(0, 0, 7.229, r, r + 0.055, 0.06, a, b, "b6b196")
    if j % 3 == 0:
        rod((0, 7.225, 0), (7.81 * cos(a), 7.225, 7.81 * sin(a)), 0.071, "c6bda8")
for k in range(60):
    z = -0.126 * k + 0.035
    box(
        0,
        stage,
        z,
        sqrt(max(0, 7.673**2 - z * z)) * 2,
        0.062,
        0.124,
        rng.choice(["a57b58", "b58561", "a77a57", "b78e64"]),
    )
box(0, stage - 0.411, 0.04, 15.863, 0.811, 0.247, stone)
for j in range(7):
    h = (j + 1) * 0.201
    d = (7 - j) * 0.314
    box(0, h * 0.5 - 0.447, d * 0.5, 5.575 + (7 - j) * 0.105, h + 0.89, d, "8a8782")
    box(0, h - 0.039, d - 0.132, 5.654 + (7 - j) * 0.105, 0.075, 0.36, "cbbea6")
for s in (-1, 1):
    for k in range(5):
        box(s * (3.452 + k * 0.981), 0.596, 0.211, 0.961, 1.376, 0.345, "c3bbac")
        box(s * (3.452 + k * 0.981), 0.788, 0.391, 0.722, 0.691, 0.048, "aea89b")
    for y, h in [(0.218, 0.195), (1.218, 0.09), (1.346, 0.12)]:
        box(s * 5.424, y, 0.209, 4.951, h, 0.54, pale)
box(0, 7.479, 0.873, 16.952, 0.392, 1.844, "7b8985")
box(0, 7.276, 0.834, 16.927, 0.095, 1.849, "dedbc6")
for k in range(62):
    box(k * 0.269 - 8.19, 7.233, 0.874, 0.039, 0.037, 1.752, "c2bfb1")
save("Muziekkiosk")

# Cast-iron posts, scroll brackets, rail panels and suspended lamps.
for x in (-7.813, -2.945, 2.945, 7.813):
    turned(
        x,
        stage,
        0.073,
        [
            (0, 0.283),
            (0.112, 0.283),
            (0.143, 0.239),
            (0.218, 0.185),
            (0.815, 0.157),
            (0.901, 0.204),
            (0.952, 0.194),
            (1.142, 0.177),
            (1.173, 0.115),
            (4.868, 0.107),
            (4.943, 0.162),
            (5.09, 0.163),
            (5.25, 0.211),
            (5.332, 0.251),
            (5.508, 0.243),
            (5.772, 0.288),
        ],
        green,
        16,
    )
    for k in range(10):
        a = k * tau / 10
        rod(
            (x + 0.114 * cos(a), 2.573, 0.073 + 0.114 * sin(a)),
            (x + 0.107 * cos(a), 6.296, 0.073 + 0.107 * sin(a)),
            0.016,
            iron,
            5,
        )
    for y, r in [(1.74, 0.184), (2.36, 0.231), (2.537, 0.202), (6.38, 0.175), (6.697, 0.273), (7.062, 0.314)]:
        turned(x, y, 0.073, [(0, r), (0.063, r)], iron, 12)
    for s in (-1, 1):
        for axis in (0, 1):
            if axis == 0 and s * x > 7:
                continue

            def scroll(u, y):
                return (x + s * u * (1 - axis), y, 0.077 + s * u * axis)

            for k in range(12):
                a = k * pi / 24
                b = (k + 1) * pi / 24
                rod(
                    scroll(1.245 - 1.11 * cos(a), 6.01 + 1.11 * sin(a)),
                    scroll(1.245 - 1.11 * cos(b), 6.01 + 1.11 * sin(b)),
                    0.052,
                    green,
                    5,
                )
            rod(scroll(0.139, 6.073), scroll(0.139, 7.182), 0.052, green, 5)
            if axis == 0:
                ring(x + s * 0.424, 6.856, 0.078, 0.199, 0.039, iron, 12)
                for k in range(5):
                    oval(
                        x + s * (0.373 + 0.136 * cos(k * tau / 5)),
                        6.91 + 0.136 * sin(k * tau / 5),
                        0.09,
                        0.069,
                        0.083,
                        0.045,
                        green,
                        6,
                    )
for s in (-1, 1):
    for y in [1.525, 2.288, 2.425]:
        rod((s * 2.965, y, 0.062), (s * 7.921, y, 0.062), 0.054, green)
    for k in range(7):
        x = s * (3.348 + k * 0.68)
        ring(x, 1.891, 0.087, 0.316, 0.025, green, 14)
        ring(x, 1.891, 0.092, 0.125, 0.027, iron, 10)
        for t in (1, -1):
            rod((x - 0.244, 1.891 + t * 0.233, 0.069), (x + 0.244, 1.891 - t * 0.233, 0.069), 0.022, green, 5)
            rod((x + 0.338 * t, 1.523, 0.069), (x + 0.338 * t, 2.354, 0.069), 0.018, green, 5)
        oval(x, 1.891, 0.115, 0.071, 0.071, 0.048, brass, 6)
for y in [7.239, 7.596, 7.687]:
    box(0, y, 1.811, 17.091, 0.055, 0.108, green)
for k in range(69):
    x = (k - 34) * 0.247
    box(x, 7.418, 1.803, 0.038, 0.291, 0.054, green)
    rod((x, 7.254, 1.807), (x + 0.203, 7.551, 1.807), 0.026, green, 5)
    rod((x, 7.551, 1.807), (x + 0.203, 7.254, 1.807), 0.026, green, 5)
for k in range(68):
    x = (k - 33.5) * 0.242
    turned(x, 7.225, 0.125, [(0, 0.078), (-0.084, 0.063), (-0.143, 0.021)], green, 6)
for x in [-5.934, -3.99, -1.437, 1.437, 3.99, 5.934]:
    for s in (-1, 1):
        rod((x, 7.186, 0.635), (x + s * 0.248, 5.935, 0.635), 0.016, iron, 5)
    turned(x, 5.855, 0.635, [(0, 0.29), (0.09, 0.27), (0.177, 0.083), (0.248, 0.062)], green)
    ring(x, 5.87, 0.635, 0.301, 0.02, green, 14)
save("Smeedwerk")
for x in [-5.934, -3.99, -1.437, 1.437, 3.99, 5.934]:
    oval(x, 5.76, 0.635, 0.144, 0.155, 0.144, "ffdf99")
save("Podiumlicht")


# Small grand. Keyboard faces the lawn, the raised lid opens to the left.
# Coordinates for the keybed and animated octave are relative to the stage.
def deck(y, tilt, thickness, color):
    shape = [
        (-0.764, -1.805),
        (-0.764, -3.504),
        (-0.709, -3.722),
        (-0.572, -3.837),
        (-0.21, -3.882),
        (0.016, -3.745),
        (0.192, -3.42),
        (0.234, -3.103),
        (0.408, -2.945),
        (0.623, -2.842),
        (0.764, -2.693),
        (0.764, -1.805),
    ]
    pts = [(x, y + tilt * (0.764 - x) + d, z) for d in (0, thickness) for x, z in shape]
    n = len(shape)
    add(
        pts,
        [[0, k, k + 1] for k in range(1, n - 1)]
        + [[n, k + 1 + n, k + n] for k in range(1, n - 1)]
        + [[i, i + n, (i + 1) % n + n, (i + 1) % n] for i in range(n)],
        color,
    )


deck(2.013, 0, 0.309, black)
deck(2.328, 0, 0.022, "955928")
deck(2.37, 0.432, 0.048, "14191b")
rod((-0.615, 2.319, -2.22), (-0.593, 2.949, -2.41), 0.021, wood)
for k in range(49):
    x = (k - 24) * 0.027
    rod((x, 2.36, -1.851), (x - 0.15, 2.36, -3.57 + (x + 0.65) * 0.59), 0.0027, brass, 4)
for x, z in [(-0.677, -2.086), (0.677, -2.086), (-0.348, -3.64)]:
    turned(x, stage + 0.054, z, [(0, 0.053), (0.057, 0.066), (0.525, 0.08), (0.608, 0.105)], black, 8)
    oval(x, stage + 0.055, z, 0.044, 0.055, 0.051, brass, 8)
box(0, 2.054, -1.787, 1.551, 0.108, 0.532, black)
box(0, 2.107, -1.518, 1.538, 0.012, 0.008, brass)
box(0, 2.222, -1.791, 1.524, 0.176, 0.057, "352820")
for y in (2.172, 2.299):
    box(0, y, -1.757, 1.486, 0.006, 0.009, brass)
for k in range(5):
    box((k - 2) * 0.012, 2.241, -1.754, 0.006, 0.031 - abs(k - 2) * 0.007, 0.011, brass)
ring(0, 2.24, -1.758, 0.039, 0.004, brass, 24)
for s in (-1, 1):
    for k in range(4):
        rod((s * 0.062, 2.235, -1.754), (s * (0.184 - 0.025 * k), 2.242 - 0.003 * k, -1.755), 0.0014, brass, 5)

for i in range(52):
    x = (i - 25.5) * 0.027
    # The playable octave is fitted with individual moving keys at runtime.
    if not 23 <= i <= 30:
        box(x, 2.109, -1.647, 0.025, 0.042, 0.221, "faf0d9")
    if i % 7 not in [1, 4] and i < 51 and not 23 <= i < 30:
        box(x + 0.013, 2.142, -1.685, 0.017, 0.041, 0.133, black)
for s in (-1, 1):
    box(0.744 * s, 2.133, -1.628, 0.084, 0.093, 0.237, black)
    rod((0.023 * s, 1.584, -1.996), (0.04 * s, 2.026, -1.956), 0.019, black, 6)
    for j in (-1, 1):
        box(0.301 * s, 1.658, -0.978 + j * 0.131, 0.057, 0.469, 0.056, wood)
for x in (-0.05, 0, 0.05):
    rod((x, 1.566, -2.016), (x, 1.481, -1.768), 0.018, brass, 6)
box(0, 1.913, -0.978, 0.718, 0.131, 0.38, "422d21")
for k in range(6):
    box(-0.295 + 0.118 * k, 1.983, -0.978, 0.115, 0.024, 0.369, "65362b")
# Open music book and engraved stave lines.
box(0, 2.414, -1.902, 0.687, 0.332, 0.027, wood)
for s in (-1, 1):
    box(0.151 * s, 2.428, -1.877, 0.294, 0.259, 0.009, "fff1ce")
    for j in range(3):
        for n in range(5):
            box(0.151 * s, 2.336 + 0.069 * j + 0.006 * n, -1.871, 0.266, 0.001, 0.002, "746754")
        for i in range(9):
            box(
                0.151 * s + 0.026 * (i - 4),
                2.341 + 0.069 * j + rng.randrange(5) * 0.005,
                -1.869,
                0.013,
                0.008,
                0.003,
                "3a3331",
            )
save("Vleugel")
# Pond life. Local +Z points along the swimming direction.
for name in ["Woerd", "Eend", "Kuiken"]:
    young = name == "Kuiken"
    head = "195044" if name == "Woerd" else "835d38" if not young else "f1c547"
    flank = "ada693" if name == "Woerd" else "846443" if not young else "e5b344"
    oval(0, 0.067, 0, 0.136, 0.123, 0.319, flank)
    oval(0, 0.076, 0.147, 0.122, 0.129, 0.15, "6d4029" if name == "Woerd" else flank)
    for s in (-1, 1):
        oval(s * 0.105, 0.12, -0.056, 0.043, 0.083, 0.194, "514e43" if not young else "896135")
        for j in range(5):
            rod(
                (s * 0.115, 0.121 + j * 0.008, -0.199),
                (s * 0.142, 0.106 + j * 0.011, -0.09),
                0.009,
                "374968" if j < 4 else "dfdfcf",
                5,
            )
        rod((s * 0.057, 0.113, -0.156), (s * 0.021, 0.163, -0.334), 0.043, "36291e", 6)
    save(name)
    # The joint is embedded in the chest so looking through a bend
    # never opens a gap below the white collar.
    turned(0, 0, 0, [(-0.02, 0.082), (0.069, 0.06), (0.153, 0.064)], head)
    if name == "Woerd":
        turned(0, 0.057, 0, [(0, 0.071), (0.024, 0.07)], "f8efe2")
    oval(0, 0.149, 0.023, 0.082, 0.084, 0.093, head)
    oval(0, 0.133, 0.124, 0.054, 0.021, 0.081, "df9d32")
    for s in (-1, 1):
        oval(s * 0.075, 0.164, 0.051, 0.011, 0.014, 0.013, black, 7)
        if young:
            rod((s * 0.075, 0.163, 0.046), (s * 0.06, 0.161, -0.04), 0.012, "714226", 7)
    save(name + "kop")
# A webbed foot pivots under each flank.
rod((0, 0, 0), (0, -0.113, -0.01), 0.015, "df8e27")
for s in (-1, 1):
    rod((0, -0.113, -0.01), (0.056 * s, -0.183, 0.025), 0.006, "db8627", 6)
    add([(0, -0.113, -0.01), (0.056 * s, -0.183, 0.025), (0, -0.211, 0.032)], [(0, 1, 2)], "eb962d")
rod((0, -0.113, -0.01), (0, -0.211, 0.032), 0.006, "d47724", 6)
save("Zwemvoet")
# Pond side seats and the black shepherd's crook lights.
for x in (-0.806, 0.806):
    for s in (-1, 1):
        rod((x, -0.334, 0.182 * s), (x, 0.422, 0.163 * s), 0.038, iron)
    rod((x, 0.414, -0.181), (x, 0.883, -0.273), 0.036, iron)
    rod((x, 0.412, -0.212), (x, 0.412, 0.234), 0.044, iron)
    rod((x, 0.649, -0.213), (x, 0.644, 0.159), 0.024, iron)
    rod((x, 0.644, 0.159), (x, 0.418, 0.191), 0.026, iron)
for k in range(5):
    box(0, 0.471, 0.196 - 0.098 * k, 1.942, 0.054, 0.088, wood)
for k in range(3):
    box(0, 0.602 + 0.109 * k, -0.186 - 0.022 * k, 1.944, 0.095, 0.044, wood)
save("Parkbank")
turned(0, -0.41, 0, [(0, 0.101), (0.448, 0.119), (0.53, 0.109), (0.591, 0.067), (3.748, 0.057)], iron)
for j in range(16):
    a = pi * j / 16
    b = pi * (j + 1) / 16
    rod(
        (0.49 - 0.49 * cos(a), 3.336 + 0.572 * sin(a), 0),
        (0.49 - 0.49 * cos(b), 3.336 + 0.572 * sin(b), 0),
        0.044,
        iron,
    )
turned(0.98, 3.124, 0, [(0, 0.324), (0.06, 0.31), (0.143, 0.086), (0.232, 0.055)], iron)
oval(0.98, 3.104, 0, 0.231, 0.093, 0.231, "ffdf99")
save("Lantaarn")
# A willow carries a fan of independently hung sprays.
loft(
    [
        (0, -1.42, 0, 0.87, 0.79),
        (0.03, 0.54, 0, 0.628, 0.574),
        (0.21, 2.14, 0.051, 0.572, 0.531),
        (-0.29, 3.984, 0.112, 0.419, 0.43),
        (-0.384, 6.237, 0.188, 0.35, 0.29),
        (0.046, 8.916, -0.191, 0.157, 0.179),
    ],
    "645341",
)
for j in range(11):
    a = j * 2.399
    rod((0, 0.445, 0), (1.42 * cos(a), -0.13, 1.42 * sin(a)), 0.229, "655849", 6)
save("Wilg")
rod((-0.1, 3.72, 0), (1.775, 6.74, -0.31), 0.209, "554638")
rod((1.775, 6.74, -0.31), (3.672, 8.265, 0.015), 0.124, "584d39")
for sign in (-1, 1):
    rod((3.57, 8.201, 0), (4.793, 8.526, sign * 0.679), 0.081, "615841", 6)
    rod((4.793, 8.526, sign * 0.679), (5.761, 7.926, sign * 1.117), 0.044, "675839", 6)
save("Tak")
# Slender paired leaves with a folded midrib on hanging shoots.
for i in range(14):
    u, v = rng.uniform(-0.524, 0.533), rng.uniform(-0.487, 0.451)
    top = rng.uniform(0.25, 0.791)

    def shoot(t):
        return (u + 0.181 * sin(t * 4.34 + i), top - 5.73 * t, v + 0.205 * cos(t * 4 + i))

    for j in range(5):
        rod(shoot(j / 5), shoot((j + 1) / 5), 0.011, "777843", 4)
    for j in range(52):
        x, y, z = shoot(j / 54)
        a = j * 2.4 + i
        l = rng.uniform(0.12, 0.287)
        end = (x + l * cos(a), y - rng.uniform(0.194, 0.389), z + l * sin(a))
        mid = ((x + end[0]) * 0.5, y - 0.076, (z + end[2]) * 0.5)
        col = rng.choice(["89993e", "5b792e", "7b932b", "91a948", "67832c", "536f23"])
        add(
            [
                (x, y, z),
                (mid[0] + 0.053 * sin(a), mid[1], mid[2] - 0.053 * cos(a)),
                end,
                (mid[0] - 0.053 * sin(a), mid[1], mid[2] + 0.053 * cos(a)),
            ],
            [(0, 1, 2), (0, 2, 3)],
            col,
        )
save("Bladeren")

# Follow the survey edge of the pond. Dressed stone along the path,
# rougher blocks with low iris clumps along the high north bank.
bank = [
    (146.88, 40.45, 521.875),
    (148.12, 40.45, 521.375),
    (150.06, 40.42, 520.69),
    (152.62, 40.39, 519.13),
    (154.25, 40.41, 517.5),
    (156.25, 40.46, 515.25),
    (158.69, 40.46, 512.88),
    (161.25, 40.46, 511.125),
    (163.63, 40.45, 510),
    (166, 40.33, 509.875),
    (168.125, 40.26, 510.25),
    (170.31, 40.12, 510.81),
    (172.25, 39.99, 512.38),
    (173.5, 39.93, 514.19),
    (174.375, 39.8, 516.312),
    (174.56, 39.75, 518.56),
    (174.06, 39.71, 520.375),
    (173.44, 39.63, 522.375),
    (172.25, 39.61, 524.375),
    (171.06, 39.64, 525.31),
    (169.81, 39.64, 525.5),
    (168.19, 39.68, 525.06),
    (166.06, 39.78, 524.19),
    (164.31, 39.85, 523.81),
    (159.94, 39.94, 523.88),
    (156.25, 39.98, 524.69),
    (152.62, 40.05, 526.44),
]
for k, (a, b) in enumerate(zip(bank, bank[1:])):
    dx, dy, dz = (q - p for p, q in zip(a, b))
    length = sqrt(dx * dx + dz * dz)
    nx, nz = dz / length, -dx / length

    def along(t, h=0, r=0):
        return (a[0] + dx * t + nx * r, a[1] + dy * t + h, a[2] + dz * t + nz * r)

    def course(n, lo, hi, r, colors):
        for j in range(n):
            l = (j + 0.008) / n
            u = (j + 0.992) / n
            pts = [along(t, h, d) for h in (lo, hi) for d in (-r, 0.15) for t in (l, u)]
            add(pts, [(0, 1, 5, 4), (2, 6, 7, 3), (4, 5, 7, 6), (0, 4, 6, 2), (1, 3, 7, 5)], rng.choice(colors))

    course(max(2, round(length * 1.72)), -0.129, 0.044, 0.116, ("847d6b", "99917c", "8f8878", "948879"))
    for j in range(5):
        course(
            round(length * 1.521) + j % 2,
            -0.435 - 0.306 * j,
            -0.134 - 0.306 * j,
            0.093 + rng.random() * 0.05,
            ("605f49", "71684f", "797260", "787257", "6a6859"),
        )
    if k >= 19:
        a1 = along(0, 0.696, 0.118)
        rod(along(0, -0.12, 0.118), a1, 0.032, iron)
        rod(a1, along(1, 0.696, 0.118), 0.027, iron)
        oval(*a1, 0.052, 0.079, 0.052, iron, 7)
        if length > 2.9:
            rod(along(0.5, -0.12, 0.118), along(0.5, 0.696, 0.118), 0.03, iron)
    if k in (3, 4, 8, 9, 10, 12, 22, 23):
        for j in range(8):
            x, y, z = along(rng.random(), -0.036, rng.uniform(0.064, 0.41))
            for ii in range(13):
                angle = ii * 2.399
                sx, sz = sin(angle), cos(angle)
                r = rng.uniform(0.108, 0.32)
                h = rng.uniform(0.156, 0.68)
                add(
                    [
                        (x, y, z),
                        (x + r * sx * 0.39 + 0.022 * sz, y + h * 0.68, z + r * sz * 0.39 - 0.022 * sx),
                        (x + r * sx, y + h, z + r * sz),
                        (x + r * sx * 0.39 - 0.022 * sz, y + h * 0.68, z + r * sz * 0.39 + 0.022 * sx),
                    ],
                    [(0, 1, 2), (0, 2, 3)],
                    rng.choice(["3e6021", "4d812e", "648230", "8a9e3f"]),
                )
            if j % 2 == 0:
                bud = (x, y + rng.uniform(0.52, 0.75), z)
                rod((x, y, z), bud, 0.008, "568739", 4)
                for ii in range(3):
                    a2 = ii * tau / 3
                    oval(
                        x + 0.031 * sin(a2),
                        bud[1],
                        z + 0.031 * cos(a2),
                        0.042,
                        0.059,
                        0.044,
                        "e6bc42" if k % 2 else "ac8bcd",
                        5,
                    )
save("Oever")


# Two planes meet on a shallow ridge through the forecourt.
# Match their surveyed gradients so the paving follows the grass.
def paving_level(x, z):
    return min(-0.03 - 0.016 * x + 0.009 * z, 0.062 - 0.054 * x - 0.015 * z)


def paver(x, z):
    scale = min(1, 8.48 / max(0.001, sqrt(x * x + z * z)))
    x, z = x * scale, z * scale
    return (x, paving_level(x, z) + 0.04, z)


for row in range(22):
    for col in range(44):
        x, z = col * 0.4 - 8.8, row * 0.4
        if max(0, abs(x + 0.2) - 0.2) ** 2 + z * z > 8.48**2 or (z < 1.6 and abs(x) < 2.57):
            continue
        band = (abs(col - 21.5) + row) % 8 < 1 or (abs(col - 21.5) - row) % 8 < 1
        color = (
            rng.choice(("c6bfaa", "c0bba9", "bcb7a1"))
            if band
            else rng.choice(("928b77", "a19c87", "9b9784", "99947e", "9f9981", "918d7e"))
        )
        add(
            [paver(x, z), paver(x, z + 0.4), paver(x + 0.4, z + 0.4), paver(x + 0.4, z)],
            [(0, 1, 2), (0, 2, 3)],
            color,
        )
for j in range(90):
    rim = []
    for t, r in [(j, 8.435), (j + 1, 8.435), (j + 1, 8.72), (j, 8.72)]:
        a = t * pi / 90
        x, z = r * cos(a), r * sin(a)
        rim.append((x, paving_level(x, z) + 0.062, z))
    add(rim, [(0, 1, 2), (0, 2, 3)], rng.choice(limestone))
    add(
        [rim[2], rim[3], (rim[3][0], rim[3][1] - 0.16, rim[3][2]), (rim[2][0], rim[2][1] - 0.16, rim[2][2])],
        [(0, 1, 2), (0, 2, 3)],
        stone,
    )
save("Voorplein")

# Trimmed hedges flank the iron posts.
for side in [-1, 1]:
    for j in range(21):
        a = (-0.61 + 0.037 * j) if side == 1 else pi + 0.61 - 0.037 * j
        x, z = 8.67 * cos(a), 8.67 * sin(a)
        for k in range(3):
            oval(
                x + rng.uniform(-0.305, 0.305),
                -0.31 + 0.46 * k,
                z + 0.104,
                0.67,
                0.68,
                0.6,
                rng.choice(("3e5828", "394c25", "55673a", "446137", "505d28")),
                7,
            )
save("Haag")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Stadspark.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
