"""Public rooms at Taste. Local +Z points from the threshold to Naamsestraat."""

import sys
import json
from pathlib import Path
from math import sin, cos, pi
from random import Random
import numpy as np

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, faces, move, oval, rod, save, sign, turned, vertices
from gallery_shadow import triangle, write_mask
from shop_elevation import begin, export, pane

p = json.loads((here.parents[2] / "shared/taste.json").read_text())
rng = Random(62)
w, level, door = p["halfWidth"], p["floor"], p["door"]
L, R, F, B = p["rearLeft"], p["rearRight"], -p["frontDepth"], -p["depth"]
black, coal, marble, linen = "161619", "333333", "d9cdb5", "fff3dc"
blue, olive, velvet, ochre = "214057", "626342", "af7951", "ae8f56"
brass, bronze, oak, walnut = "daad67", "815e35", "b38054", "502e24"
shell, trim, slate = "555859", "969380", "353130"
light = []
bulbs = []
ribbons = []
glass = []


def bead(a, b, r, c):
    rod(a, b, r, c, 6)


def frame(x, y, z, width, height, r, c):
    for k in [-1, 1]:
        box(x + k * width / 2, y, z, r, height, r, c)
        box(x, y + k * height / 2, z, width + r, r, r, c)


def flower(x, y, z, n):
    turned(x, y, z, [(0, 0.044), (0.135, 0.076), (0.212, 0.028), (0.236, 0.03)], bronze, 8)
    for i in range(n):
        theta = 2.4 * i
        end = (x + 0.149 * cos(theta), y + rng.uniform(0.419, 0.651), z + 0.135 * sin(theta))
        bead((x, y + 0.194, z), end, 0.004, olive)
        oval(*end, 0.034, 0.029, 0.045, rng.choice(["395497", "7190b1", "baa0a8", "d3af94"]), 5)


def stonework():
    for x, width in [(-4.091, 0.836), (-1.899, 0.734), (0.368, 0.422), (2.422, 0.794), (4.261, 0.492)]:
        box(x, 1.683, 0.079, width, 3.669, 0.303, shell)
        box(x, 0.419, 0.253, width, 1.374, 0.086, black)
        if width > 0.55:
            frame(x, 0.702, 0.302, width - 0.155, 0.625, 0.018, trim)
    for x, span in [(-2.951, 1.461), (-0.687, 1.703), (3.431, 1.242)]:
        box(x, 0.461, 0.137, span, 1.335, 0.29, black)
        frame(x, 0.701, 0.3, span - 0.118, 0.631, 0.025, trim)
        box(x, 1.091, 0.197, span + 0.115, 0.093, 0.306, trim)
        glass.append(pane(x, 1.12, 3.13, span, "252322", z=0.134, frame=0.071, mullions=1, transom=2.371))
        box(x, 3.161, 0.179, span + 0.126, 0.093, 0.189, black)
        for k in [-1, 1]:
            box(x + k * span / 2, 2.095, 0.197, 0.082, 2.144, 0.103, black)
    box(0, 3.337, 0.047, w * 2, 0.383, 0.394, shell)
    box(0, 3.499, 0.178, 2 * w, 0.116, 0.292, trim)
    box(door, 3.089, 0.061, 1.536, 0.642, 0.306, black)
    for k in [-1, 1]:
        box(door + k * 0.708, 1.521, 0.115, 0.109, 2.553, 0.231, black)
        box(door + k * 0.71, 1.518, 0.232, 0.021, 2.549, 0.017, brass)
    # Stack the open glazed leaf inside the entrance.
    for y in [0.447, 2.156, 2.733]:
        box(door + 0.661, y, -0.619, 0.077, 0.124, 1.335, coal)
    for z in [-1.242, 0.011]:
        box(door + 0.661, 1.576, z, 0.079, 2.407, 0.112, coal)
    glass.append((door + 0.661, 1.591, -0.62, 0.02, 2.169, 1.196, "97b1af"))
    bead((door + 0.57, 1.06, -1.118), (door + 0.57, 1.66, -1.118), 0.019, brass)
    for j in [0, 1]:
        top = level - 0.158 * j
        box(door, (top - 0.331) / 2, 0.151 + 0.329 * j, 1.582, top + 0.331, 0.369, slate)
        box(door, top - 0.017, 0.167 + 0.329 * j, 1.59, 0.034, 0.337, "817c71")
    # The projecting blade faces approaching pedestrians in both directions.
    box(2.39, 2.471, 0.493, 0.069, 0.439, 0.601, coal)
    for k in [-1, 1]:
        sign("Taste", 2.39 + k * 0.037, 2.471, 0.499, 0.449, 0.162, brass, k * pi / 2)
    box(2.394, 1.766, 0.261, 0.434, 0.717, 0.077, black)
    box(2.394, 1.763, 0.302, 0.348, 0.572, 0.016, linen)
    sign("62", 2.398, 1.874, 0.313, 0.141, 0.122, coal)
    for j in range(5):
        box(2.39, 1.736 - 0.044 * j, 0.313, 0.21 - j % 2 * 0.056, 0.009, 0.009, bronze)
    sign("T A S T E", door, 2.974, 0.23, 1.014, 0.133, brass)
    # Hanging greenery at the transom.
    for j in range(28):
        x = door + rng.uniform(-0.857, 0.857)
        z = 0.283 + rng.random() * 0.246
        y = 3.276 + rng.random() * 0.128
        end = (x, y - rng.uniform(0.115, 0.649 if abs(x - door) > 0.58 else 0.213), z)
        bead((door + (x - door) * 0.79, 3.368, 0.265), end, 0.009, olive)
        for i in range(4):
            leaf = len(vertices)
            oval(0, 0, 0, 0.088, 0.035, 0.037, rng.choice(["526029", "6f803a", "425536", "849353"]), 5)
            move(leaf, x + 0.063 * cos(4 * i), end[1] + 0.077 * i, z + 0.058 * sin(3 * i), i * 2.15 + j * 0.521)
        if j % 2:
            oval(*end, 0.044, 0.069, 0.048, "d590ab" if j % 3 else "edd6c2", 6)
    save("Taste_Front")
    for q in glass:
        box(*q)
    save("Taste_ShopGlass")


def interior(name):
    for i, (u, v, y) in enumerate(vertices):
        vertices[i] = (u, v, y + level)
    save(name)


def walls():
    # Connected salons, with a narrower footprint behind the stair.
    for left, right, near, far in [(-w, w, 0, F), (L, R, F, B)]:
        x, z = (left + right) / 2, (near + far) / 2
        span, depth = right - left, near - far
        box(x, -0.298, z, span, 0.596, depth, "bd9469")
        box(x, 3.108, z, span, 0.146, depth, "d9d4c8")
        for side in [-1, 1]:
            u = x + side * (span / 2 - 0.078)
            box(u, 1.515, z, 0.156, 3.068, depth, blue if (side < 0 or far == B) else "a65832")
            box(u - side * 0.087, 0.067, z, 0.051, 0.134, depth, walnut)
            box(u - side * 0.156, 2.931, z, 0.15, 0.116, depth, marble)
            light.append((u - side * 0.119, 3.002, z, 0.104, 0.022, depth))
    box((R + w) / 2, 1.52, F + 0.093, w - R, 3.065, 0.186, "485438")
    box((-w + L) / 2, 1.52, F + 0.093, L + w, 3.065, 0.186, blue)
    box((L + R) / 2, 1.52, B + 0.084, R - L, 3.065, 0.168, "364034")
    # Painted casing around the two openings off the hall.
    for u in [0.445, 2.094]:
        rear = [(-2.772, 0.191), (-4.501, 0.801)] if u < door else [(-3.789, 2.222)]
        for z, depth in [(-0.449, 0.898), *rear]:
            box(u, 1.523, z, 0.163, 3.046, depth, marble)
            box(u, 0.144, z, 0.209, 0.288, depth, "e7dac0")
        box(u, 2.804, -1.785, 0.21, 0.458, 1.863, linen)
        for z in [-0.865, -2.698]:
            box(u, 1.324, z, 0.237, 2.648, 0.09, linen)
            box(u, 0.141, z, 0.282, 0.282, 0.142, marble)
    flower(0.761, 0.91, -4.387, 11)
    box(0.748, 0.881, -4.413, 0.431, 0.058, 0.564, black)
    for x in [0.563, 0.933]:
        for z in [-4.18, -4.65]:
            bead((x, 0.025, z), (x, 0.869, z), 0.014, black)
        bead((x, 0.11, -4.18), (x, 0.11, -4.65), 0.012, brass)
    # Fireplace and mirror between the windows.
    box(-1.896, 1.477, -0.187, 0.806, 2.966, 0.362, marble)
    box(-1.896, 0.424, -0.385, 0.615, 0.848, 0.049, walnut)
    box(-1.896, 0.383, -0.418, 0.436, 0.758, 0.051, black)
    box(-1.896, 0.891, -0.287, 0.883, 0.063, 0.409, oak)
    box(-1.896, 1.803, -0.391, 0.644, 1.39, 0.027, "776950")
    frame(-1.896, 1.803, -0.417, 0.698, 1.447, 0.05, bronze)
    for x in [-3.627, -2.318, -1.453, -0.005, 2.897, 3.968]:
        for k in [-1, 0, 1]:
            box(x + k * 0.064, 1.919, -0.061, 0.066, 2.135, 0.045 if k else 0.084, "efdabe" if k else "dfc8a9")
    # Travertine pier and alcove with blue flowers at the change of rooms.
    box(-0.142, 1.493, -4.709, 1.237, 2.986, 0.293, marble)
    box(-0.142, 0.497, -4.743, 1.237, 0.994, 0.461, marble)
    box(-0.142, 2.565, -4.743, 1.237, 0.88, 0.461, marble)
    for k in [-1, 1]:
        box(-0.142 + 0.558 * k, 1.544, -4.743, 0.122, 1.207, 0.461, marble)
    flower(-0.186, 0.996, -4.911, 11)
    box(0.422, 1.534, -5.039, 1.925, 3.068, 0.119, "717a25")
    box(0.929, 1.426, -7.123, 0.615, 2.85, 4.217, blue)
    box(-0.328, 2.923, -4.724, 7.452, 0.155, 0.261, linen)
    light.append((-1.848, 3.006, -0.179, 4.791, 0.028, 0.026))
    light.append((-1.465, 3.009, -4.875, 5.205, 0.03, 0.042))


def stairs():
    for k in [-1, 1]:
        box(door + k * 0.746, 1.021, -2.89, 0.129, 2.042, 0.23, ochre)
        box(door + k * 0.746, 1.989, -2.89, 0.209, 0.128, 0.319, brass)
    for j in range(19):
        a, b = pi * j / 19, pi * (j + 1) / 19
        rod(
            (door + 0.743 * cos(a), 2.02 + 0.743 * sin(a), -2.89),
            (door + 0.743 * cos(b), 2.02 + 0.743 * sin(b), -2.89),
            0.079,
            brass,
            9,
        )
    # Shadowed return at the top of the private stair.
    box(door, 1.513, -4.753, 1.503, 3.037, 0.063, "635c53")
    box(0.856, 1.306, -4.704, 0.637, 2.612, 0.041, marble)
    frame(0.87, 1.16, -4.666, 0.513, 2.229, 0.029, linen)
    box(1.59, 2.19, -4.697, 0.824, 1.586, 0.058, "35302d")
    for j in range(3):
        box(1.59, 1.341 + j * 0.142, -4.611, 0.814, 0.142, 0.139, walnut)
        box(1.59, 1.401 + j * 0.142, -4.609, 0.819, 0.029, 0.146, oak)
    light.append((1.59, 2.851, -4.6, 0.781, 0.018, 0.032))
    for j in range(7):
        y = 0.177 * (j + 1)
        z = -4.039 - 0.123 * j
        box(door + 0.301, y * 0.5, z, 0.829, y, 0.13, walnut)
        box(door + 0.301, y - 0.016, z, 0.836, 0.032, 0.134, oak)
        light.append((door + 0.68, y + 0.006, z, 0.047, 0.016, 0.124))
    bead((door - 0.121, 0.821, -3.98), (door - 0.121, 1.918, -4.731), 0.026, brass)
    for j in range(7):
        z = -4.018 - 0.118 * j
        bead((door - 0.12, 0.15 + j * 0.177, z), (door - 0.12, 0.895 + j * 0.16, z), 0.014, black)
    # Leaded transom over the hall.
    for j in range(5):
        z = -0.479 - 0.467 * j
        light.append((door, 3.011, z, 1.128, 0.029, 0.449))
        for k in [-1, 1]:
            for s in [-1, 1]:
                bead((door + 0.453 * k, 2.973, z), (door, 2.973, z + 0.209 * s), 0.013, black)
        oval(door, 2.968, z, 0.071, 0.014, 0.078, "43877c", 7)


def chair(x, z, a):
    # The chair back follows a shallow arc between the steel uprights.
    start = len(vertices)
    for k in [-1, 1]:
        bead((k * 0.236, 0.012, 0.232), (k * 0.213, 0.75, 0.19), 0.013, black)
        bead((k * 0.234, 0.012, -0.24), (k * 0.21, 0.462, -0.171), 0.014, black)
        box(k * 0.212, 0.625, 0.041, 0.045, 0.036, 0.334, olive)
        bead((k * 0.212, 0.622, -0.098), (k * 0.212, 0.44, -0.13), 0.011, black)
    box(0, 0.448, 0, 0.446, 0.049, 0.424, olive)
    for j in range(-2, 3):
        i = len(vertices)
        box(0, 0.691, 0, 0.097, 0.225, 0.043, olive)
        move(i, 0.094 * j, 0, 0.225 - 0.009 * j * j, 0.17 * j)
    move(start, x, 0, z, a)


def place(x, z, a):
    start = len(vertices)
    turned(
        0.049, 0.769, 0.014, [(0, 0.054), (0.016, 0.093), (0.024, 0.094), (0.024, 0.079), (0.012, 0.06)], linen, 12
    )
    box(-0.127, 0.776, 0.019, 0.106, 0.011, 0.221, "eee4cf")
    box(-0.104, 0.783, 0.019, 0.026, 0.004, 0.217, "c1ac92")
    for k in [-1, 1]:
        u = 0.055 + k * 0.112
        box(u, 0.788, 0.067, 0.012, 0.009, 0.101, trim)
        box(u, 0.79, -0.014, 0.019, 0.006, 0.076, marble)
    move(start, x, 0, z, a)


def two(x, z, side):
    turned(x, 0, z, [(0, 0.292), (0.021, 0.284), (0.042, 0.072), (0.717, 0.049)], coal, 10)
    box(x, 0.738, z, 0.884, 0.06, 1.036, oak)
    for k in [-1, 1]:
        place(x + k * 0.263, z, k * pi / 2)
    chair(x + side * 0.719, z, side * pi / 2)


def round_table(x, z, angles):
    turned(x, 0, z, [(0, 0.328), (0.021, 0.324), (0.039, 0.071), (0.724, 0.052)], black, 16)
    turned(x, 0.715, z, [(0, 0.619), (0.041, 0.676), (0.054, 0.674)], oak, 36)
    for a in angles:
        place(x + 0.481 * sin(a), z + 0.481 * cos(a), a)
        chair(x + 0.946 * sin(a), z + 0.946 * cos(a), a)


def alcove():
    x = 4.151
    box(x, 0.673, -2.43, 0.224, 1.129, 4.212, "603e25")
    box(3.894, 0.207, -2.43, 0.64, 0.412, 4.204, walnut)
    box(3.887, 0.432, -2.43, 0.729, 0.102, 4.196, "788056")

    # A continuous ridge sweeps over the quilted backrest. Keep the
    # light strip tangent to it, including where the straight ends meet.
    def crown(z):
        return 1.302 + 0.313 * (1 + cos(pi * min(1, abs(z + 2.43) / 1.438)))

    for i in range(12):
        z = -0.505 - i * 0.35
        for j in range(4):
            y = 0.478 + 0.35 * j
            if y >= crown(z):
                break
            h = min(0.349, crown(z) - y)
            box(4.099, y + h / 2, z, 0.177, h, 0.345, velvet)
            box(4.017, y + h / 2, z, 0.039, h * 0.944, 0.329, "ac835b")
    for j in range(48):
        z = -0.33 - 0.0875 * j
        a, b = crown(z), crown(z - 0.0875)
        box(x, (a + 0.43) / 2, z - 0.04375, 0.289, a - 0.412, 0.088, velvet)
        bead((4.02, a, z), (4.02, b, z - 0.0875), 0.03, ochre)
        ribbons.append(((4.175, a + 0.034, z), (4.175, b + 0.034, z - 0.0875)))
    for z in p["alcove"]:
        two(3.244, z, -1)


def chandelier(x, z):
    bead((x, 2.284, z), (x, 3.027, z), 0.018, bronze)
    turned(
        x,
        1.926,
        z,
        [(0, 0.022), (0.143, 0.086), (0.279, 0.065), (0.336, 0.128), (0.507, 0.027), (0.811, 0.048)],
        bronze,
        11,
    )
    for j in range(10):
        theta = pi * 0.2 * j

        def radial(r, h):
            return (x + r * cos(theta), h, z + r * sin(theta))

        for r, y, size in [(0.458, 2.233, 1), (0.296, 2.465, 0.67)]:
            last = radial(0.04, y + 0.095)
            for d, h in [(0.17, 0.024), (0.366, -0.082), (0.44, -0.059), (0.462, 0.035)]:
                end = radial(size * d, y + size * h)
                bead(last, end, 0.012, bronze)
                last = end
            turned(*radial(r, y + 0.017), [(0, 0.022), (0.017, 0.05), (0.027, 0.018), (0.097, 0.015)], brass, 7)
            bulbs.append((*radial(r, y + 0.144), 0.018))
            for n in range(3):
                oval(
                    *radial(size * (0.12 + n * 0.101), y - 0.081 - sin(n * 1.41) * 0.036),
                    0.014,
                    0.041,
                    0.016,
                    brass,
                    5,
                )
        a = radial(0.064, 2.778)
        for d, h in [(0.194, 2.682), (0.224, 2.537), (0.247, 2.422), (0.413, 2.255)]:
            b = radial(d, h)
            bead(a, b, 0.011, coal)
            a = b
        # A fine chain links each arm to the central pendant. Alternate
        # champagne and clear cuts and stagger their facets along the chain.
        a = radial(0.366, 2.151)
        for n in range(4):
            u, h, v = radial(0.357 - 0.069 * n, 2.074 - 0.049 * n)
            bead(a, (u, h, v), 0.003, brass)
            a = (u, h, v)
            ring = [
                (
                    u + 0.021 * cos(k * pi / 3 + theta + n * 0.37),
                    h + 0.009,
                    v - 0.021 * sin(k * pi / 3 + theta + n * 0.37),
                )
                for k in range(6)
            ]
            tips = [(u, h - 0.039, v), (u, h + 0.031, v)]
            add(
                ring + tips,
                [(6, (k + 1) % 6, k) for k in range(6)] + [(7, k, (k + 1) % 6) for k in range(6)],
                "dcbda0" if (n + j) % 2 else "94bdce",
            )
        bead(a, radial(0.04, 1.919), 0.003, brass)
    oval(x, 1.919, z, 0.061, 0.092, 0.057, brass, 8)


def branch_shadow(start):
    # Project the twigs and teardrops onto a 4.4-metre ceiling patch.
    # The broad uplight below the branches gives a slightly spreading cone.
    size = 512
    clear = np.ones((size, size), dtype=np.float32)
    for face in faces[start:]:
        outline = []
        for k in face:
            x, back, y = vertices[k]
            scale = size / 4.4 * (3.035 - 1.11) / (y - 1.11)
            outline.append((size / 2 + (x + 1.437) * scale, size / 2 + (back - 6.566) * scale))
        for a, b in zip(outline[1:-1], outline[2:]):
            triangle(clear, outline[0], a, b)
    # Feather both the opaque wood and the thin leaf edges.
    for axis in (0, 1):
        for _ in range(12):
            clear = (np.roll(clear, -1, axis) + 2 * clear + np.roll(clear, 1, axis)) * 0.25
    write_mask(1 - clear.reshape(256, 2, 256, 2).mean(axis=(1, 3)), "taste-branches.png")


def dining():
    box(-3.948, 0.212, -3.58, 0.519, 0.422, 6.496, walnut)
    box(-3.945, 0.437, -3.58, 0.559, 0.078, 6.503, "247488")
    box(-4.068, 0.593, -3.58, 0.113, 0.871, 6.502, walnut)
    for j in range(10):
        box(-3.997, 0.497 + 0.059 * j, -3.581, 0.046, 0.048, 6.498, "543322")
    for j, z in enumerate(p["banquette"]):
        two(-3.272, z, 1)
        for k in range(7):
            box(
                -3.894, 0.505 + 0.042 * k, z - 0.254, 0.113, 0.041, 0.404, [linen, "ce975d", "618984"][k % 3], 0.19
            )
    round_table(-1.164, -1.582, [0.412, 1.947, 3.519, 5.04])
    # Moss insert between blue-painted returns.
    box(0.581, 1.521, -7.034, 0.095, 2.978, 3.463, "707f25")
    for j in range(152):
        z = -5.408 - rng.random() * 3.24
        oval(0.529, rng.uniform(0.39, 2.8), z, 0.041, 0.128, 0.139, rng.choice(["728027", "7e922e", "5a7222"]), 4)
    round_table(-0.237, -7.582, [0, pi])
    # Preserved branches above the centre aisle.
    start = len(faces)
    for j in range(3):
        bead((-1.663 + 0.184 * j, 3.044, -6.431), (-1.658 + 0.213 * j, 2.561, -6.533), 0.007, black)
    for i in range(19):
        theta = i * 2.39
        y = rng.uniform(2.232, 2.792)
        origin = (-1.446, 2.617, -6.566)
        for j in range(4):
            t = 0.251 * (j + 1)
            end = (
                -1.437 + t * cos(theta) * 0.917,
                2.617 + t * (y - 2.617) + rng.uniform(-0.067, 0.067),
                -6.566 + t * sin(theta) * 0.806,
            )
            bead(origin, end, 0.034 - 0.0085 * j, oak if i % 2 else walnut)
            if j > 1:
                twig = (end[0] + sin(theta) * 0.172, end[1] - 0.079, end[2] - 0.162 * cos(theta))
                bead(end, twig, 0.007, bronze)
                if i % 3 == 0:
                    bulbs.append((*twig, 0.014))
                else:
                    # Folded metal leaf, curling outwards from the fork.
                    def tip(t, s, h):
                        return (
                            twig[0] + t * cos(theta) - s * sin(theta),
                            twig[1] + h,
                            twig[2] + t * sin(theta) + s * cos(theta),
                        )

                    add(
                        [
                            twig,
                            tip(0.079, 0.039, -0.055),
                            tip(0.186, 0.012, -0.066),
                            tip(0.079, -0.039, -0.052),
                            tip(0.11, 0, -0.076),
                        ],
                        [(k, (k + 1) % 4, 4) for k in range(4)],
                        ochre if i % 2 else bronze,
                    )
            origin = end
    branch_shadow(start)


def service():
    d = p["service"]
    box(-2.024, 0.532, d - 0.409, 3.956, 1.064, 0.818, "ddd3b1")
    box(-2.029, 1.075, d - 0.385, 4.041, 0.066, 0.949, oak)
    for y in [0.346, 0.741]:
        box(-2.043, y, d, 3.886, 0.012, 0.014, trim)
    for x in [-2.711, -1.371]:
        box(x, 0.518, d, 0.014, 1.023, 0.014, trim)
    flower(-3.413, 1.107, d - 0.47, 17)
    box(-1.431, 2.747, d - 0.079, 5.378, 0.585, 0.427, marble)
    for i in range(10):
        box(-1.31, 2.656 + i * 0.017, d + 0.143, 1.356, 0.009, 0.013, coal)
    for x in [-3.634, -2.698, -1.714, -0.668, 0.371]:
        light.append((x, 2.449, d - 0.069, 0.066, 0.029, 0.071))
    box(-1.397, 0.498, B + 0.447, 5.191, 0.996, 0.773, coal)
    box(-1.397, 1.022, B + 0.457, 5.217, 0.063, 0.804, marble)
    for j in range(2):
        y = 1.156 + 0.521 * j
        box(-1.556, y, B + 0.38, 4.788, 0.052, 0.439, oak)
        light.append((-1.55, y + 0.029, B + 0.253, 4.761, 0.024, 0.021))
        for i in range(22):
            x = -3.719 + i * 0.202
            turned(
                x,
                y + 0.025,
                B + 0.422,
                [(0, 0.063), (0.205, 0.063), (0.267, 0.024), (0.361, 0.021)],
                rng.choice(["6b7337", "38252a", "874a26"]),
                7,
            )
            turned(x, y + 0.073, B + 0.422, [(0, 0.065), (0.113, 0.065)], linen if i % 3 else ochre, 7)
            turned(x, y + 0.347, B + 0.422, [(0, 0.024), (0.041, 0.024)], bronze, 7)
    for i in range(3):
        for j in range(6 - i):
            turned(-2.012 + 0.372 * i, 1.108 + 0.028 * j, d - 0.498, [(0, 0.063), (0.022, 0.114)], linen, 10)


def trolley(x, z):
    for k in [-1, 1]:
        for s in [-1, 1]:
            a, b = x + k * 0.346, z + s * 0.528
            rod((a - 0.035, 0.095, b), (a + 0.035, 0.095, b), 0.082, black, 12)
            bead((a, 0.093, b), (a, 0.871, b), 0.016, brass)
        bead((x - 0.347, 0.881, z + k * 0.528), (x + 0.347, 0.881, z + k * 0.528), 0.016, brass)
    for y in [0.226, 0.741]:
        box(x, y, z, 0.704, 0.058, 1.069, walnut)
        box(x, y + 0.037, z, 0.669, 0.017, 1.021, "e7cda7")
    for i in range(4):
        turned(x, 0.274 + i * 0.032, z, [(0, 0.148), (0.026, 0.216)], marble, 11)
    for i in range(3):
        for j in [-1, 1]:
            a, b = x + 0.165 * j, z - 0.316 + i * 0.319
            h = 0.071 + i * 0.018
            turned(
                a,
                0.784,
                b,
                [(0, 0.107), (0.009, 0.117), (h, 0.117), (h + 0.009, 0.107)],
                rng.choice(["d18841", "dfaf4d", "e5d6b1"]),
                14,
            )
            turned(a, 0.782 + h, b, [(0, 0.101), (0.014, 0.104)], "fee7a5", 14)
            bead((a, 0.784 + h, b), (a, 0.864 + h, b), 0.005, bronze)
            box(a, 0.856 + h, b, 0.012, 0.039, 0.127, linen)


begin()
stonework()
walls()
stairs()
alcove()
chandelier(3.193, -2.379)
dining()
service()
trolley(-3.365, -8.129)
interior("Taste_Room")
for q in light:
    box(*q, "ffda89")
for a, b in ribbons:
    bead(a, b, 0.021, "ffe58a")
for x, y, z, r in bulbs:
    oval(x, y, z, r, r * 1.871, r, "ffdd9c", 7)
interior("Taste_Led")
export("Taste")
