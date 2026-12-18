"""De Valck on Tiensestraat. Run in Blender from the repository root."""

import json
import sys
from pathlib import Path
from math import cos, sin, pi
from random import Random

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from shop_elevation import begin, export

p = json.loads((here.parents[2] / "shared/valck.json").read_text())
rng = Random(513)
w, depth, floor = p["halfWidth"], p["depth"], p["floor"]
plaster, cream, iron, navy = "eedac2", "e6c399", "302329", "2d2934"
nut, grain, oak, brass = "5c3122", "884327", "b9703e", "db983c"
stone, slab, glass = "dfbe96", "574942", "98a9af"
lamps = []


def shell():
    # The pale leaf folds in beside the first table. Leave the paving,
    # steps and frame square to the existing five lights on the street.
    mid = p["door"]
    for i in range(3):
        y = -0.14 * i
        z = 0.36 + 0.315 * i
        box(mid, y - 0.105, z - 0.187, 1.235, 0.208, 0.385, "84817a")
        box(mid, y - 0.013, z - 0.011, 1.246, 0.026, 0.043, "bab5a7")
    for z in (-1.132, -0.09):
        box(2.937, 0.998, z, 0.079, 2.067, 0.088, "ece0c9")
    for y in (0.072, 1.21, 1.987):
        box(2.936, y, -0.61, 0.08, 0.134, 1.035, "efddc9")
    rod((2.827, 0.842, -1.067), (2.827, 1.173, -1.067), 0.019, brass)
    for y in (0.869, 1.15):
        box(2.868, y, -1.067, 0.086, 0.023, 0.024, brass)
    box(0, -0.091, -depth / 2, w * 2, 0.182, depth, "efe2c4")
    box(0, 3.376, -depth / 2, w * 2, 0.15, depth, plaster)
    box(0, 2.793, 0.006, 2 * w, 1.225, 0.112, nut)
    box(-0.786, 0.165, 0.077, 4.935, 0.331, 0.254, nut)
    box(-0.786, 0.331, 0.109, 4.94, 0.054, 0.352, grain)
    box(3.151, 1.12, 0.03, 0.368, 2.33, 0.16, plaster)
    box(0, 1.64, -depth, 2 * w, 3.41, 0.148, plaster)
    for k in (-1, 1):
        box(k * w, 1.641, -depth / 2, 0.154, 3.42, depth, plaster)
    # Tongue-and-groove between the dark ceiling joists.
    for i in range(36):
        box((i - 17.5) * 0.181, 3.271, -4.044, 0.178, 0.06, 8.15, rng.choice(["87492e", "b76c3c", "995230"]))
    for i in range(12):
        box((i - 5.5) * 0.556, 3.159, -4.047, 0.118, 0.218, 8.173, "472b23")
    for z in (-1.052, -4.739, -7.816):
        box(0, 2.986, z, 6.59, 0.197, 0.224, "45271c")
        for k in (-1, 1):
            box(k * 3.108, 2.844, z, 0.385, 0.204, 0.167, nut)
    for i in range(10):
        z = -0.425 - i * 0.829
        box(3.211, 0.797, z, 0.132, 1.603, 0.831, nut)
        box(3.112, 1.304, z, 0.076, 0.412, 0.764, "673421")
        box(3.069, 1.304, z, 0.013, 0.368, 0.701, grain)
    for y in (0.135, 1.036, 1.564, 1.64):
        box(3.083, y, -4.078, 0.144, 0.069, 8.162, nut)
    # Mirror and smaller framed studies, made from geometric shapes.
    for z, y, b, h in [
        (-5.472, 2.227, 2.45, 0.99),
        (-2.127, 2.229, 0.688, 0.824),
        (-3.44, 2.314, 0.478, 0.478),
        (-7.396, 2.19, 0.44, 0.69),
    ]:
        box(3.195, y, z, 0.127, h, b, nut)
        box(3.118, y, z, 0.048, h - 0.063, b - 0.063, "bd8548")
        box(3.077, y, z, 0.04, h - 0.109, b - 0.109, glass if b > 1 else plaster)
        if b < 1:
            for j in range(3):
                box(
                    3.048 - j * 0.002,
                    y + (j - 1) * 0.056,
                    z + (1 - j) * 0.048,
                    0.008,
                    0.077,
                    b * 0.34,
                    [navy, oak, "aa4d32"][j],
                )
    for z in (-2.782, -7.031):
        rod((3.203, 1.976, z), (2.937, 2.121, z), 0.023, brass)
        turned(2.937, 2.111, z, [(0, 0.152), (0.185, 0.078)], cream, 10)
        lamps.append((2.937, 2.12, z, 0.081))


def hearth():
    z = p["hearth"]
    box(-2.968, 2.367, z, 0.71, 1.91, 2.265, "a15d32")
    box(-3.116, 0.818, z, 0.335, 1.629, 2.286, "362627")
    box(-2.589, 0.087, z, 1.367, 0.161, 2.56, slab)
    box(-2.561, 0.176, z, 1.405, 0.062, 2.617, "807163")
    for k in (-1, 1):
        d = z + k * 0.984
        box(-2.675, 0.746, d, 1.111, 1.313, 0.34, stone)
        for y, b, h in [
            (0.236, 0.478, 0.174),
            (0.371, 0.424, 0.093),
            (1.207, 0.443, 0.071),
            (1.323, 0.507, 0.163),
        ]:
            box(-2.628, y, d, 1.163, h, b, "cfab88")
        turned(
            -2.113,
            0.43,
            d,
            [(0, 0.119), (0.04, 0.137), (0.125, 0.089), (0.678, 0.093), (0.729, 0.139), (0.816, 0.131)],
            "f4d5ab",
            9,
        )
        for j in range(7):
            a = 2 * pi * j / 7
            oval(-2.034, 1.333 + 0.081 * sin(a), d + 0.081 * cos(a), 0.038, 0.042, 0.042, stone, 5)
    for y, b, h, c in [(1.469, 2.451, 0.185, nut), (1.567, 2.561, 0.044, grain), (1.609, 2.658, 0.06, nut)]:
        box(-2.54, y, z, 1.234, h, b, c)
    box(-1.908, 1.476, z, 0.109, 0.147, 0.366, brass)
    box(-2.517, 2.32, z, 0.155, 0.949, 0.777, nut)
    box(-2.421, 2.32, z, 0.043, 0.841, 0.663, cream)
    for i in range(8):
        box(
            -2.385,
            2.229 + sin(i * 1.07) * 0.068,
            z + (i - 3.5) * 0.07,
            0.037,
            0.393,
            0.056,
            [nut, grain, "536762"][i % 3],
        )
    turned(-2.455, 0.2, z, [(0, 0.178), (0.331, 0.213), (0.387, 0.224)], "a6612d")
    for i in range(30):
        d = rng.uniform(-0.524, 0.524)
        tip = (-2.449 + rng.uniform(-0.18, 0.18), rng.uniform(0.884, 1.366), z + d)
        rod((-2.461, 0.348, z + d * 0.19), tip, 0.009, "bc8343", 4)
        oval(*tip, 0.023, 0.076, 0.022, rng.choice(["d4ae62", "f6b548", "99391f"]), 4)


def chair(x, z, side=1, h=0.458):
    for k in (-1, 1):
        for j in (-1, 1):
            rod((x + k * 0.216, 0, z + j * 0.209), (x + k * 0.162, h, z + j * 0.159), 0.023, iron, 5)
    box(x, h, z, 0.424, 0.093, 0.438, cream)
    box(x - 0.204 * side, h + 0.219, z, 0.071, 0.452, 0.436, cream, 0.103 * side)
    box(x - 0.212 * side, h + 0.42, z, 0.069, 0.061, 0.428, cream)
    if h > 0.6:
        box(x, 0.31, z + 0.189, 0.398, 0.026, 0.027, iron)


def place(x, z, k):
    box(x, 0.791, z, 0.345, 0.007, 0.498, "ddc8a9")
    for j in (-1, 1):
        box(x, 0.803, z + 0.186 * j, 0.235, 0.011, 0.014, glass)
    turned(x, 0.794, z, [(0, 0.089), (0.017, 0.131), (0.024, 0.131), (0.025, 0.109), (0.014, 0.093)], "faecd9", 13)
    turned(
        x + k * 0.148,
        0.794,
        z + 0.194,
        [(0, 0.042), (0.009, 0.042), (0.013, 0.006), (0.08, 0.006), (0.109, 0.041), (0.172, 0.032)],
        "bdc8c0",
        7,
    )


def dining():
    box(2.863, 0.254, -5.24, 0.554, 0.408, 5.691, nut)
    box(2.816, 0.478, -5.24, 0.625, 0.102, 5.69, navy)
    box(3.018, 0.763, -5.24, 0.128, 0.554, 5.692, navy, -0.083)
    for i, z in enumerate(p["tables"]):
        # Crossed iron supports, a pair of place settings and a bud vase.
        x = 2.163
        box(x, 0.738, z, 1.077, 0.094, 0.854, oak)
        box(x, 0.676, z, 1.04, 0.045, 0.801, nut)
        for k in (-1, 1):
            for j in (-1, 1):
                rod((x + k * 0.399, 0, z + j * 0.249), (x - k * 0.374, 0.686, z + j * 0.249), 0.037, iron, 5)
            place(x - k * 0.291, z, k)
        turned(x, 0.785, z - 0.246, [(0, 0.049), (0.076, 0.056), (0.138, 0.027)], "527970", 8)
        # Four distinct ticket clues. Both colour and stem count identify a table.
        colour = ("ce2535", "f7b910", "fffaf0", "b963c5")[i]
        for j in range(i + 1):
            k = j - 0.5 * i
            tip = (x + 0.043 * (j % 2), 1.122 - 0.058 * (j % 2), z - 0.246 + 0.074 * k)
            rod((x, 0.891, z - 0.244), tip, 0.005, "30673a", 5)
            leaf = (x + 0.021 * (j % 2), 0.965 + j * 0.013, z - 0.246 + 0.035 * k)
            oval(*leaf, 0.031, 0.016, 0.019, "518734", 6)
            a, h, d = tip
            petals = 5 if i != 3 else 4
            for n in range(petals):
                angle = 2 * pi * n / petals
                oval(a + 0.019 * cos(angle), h, d + 0.019 * sin(angle), 0.023, 0.043 if i == 1 else 0.026, 0.022, colour, 6)
            oval(a, h + 0.019, d, 0.016, 0.021, 0.015, ("8c1414", "e89311", "f4b437", "f4cd72")[i], 6)
        chair(p["chairs"][i], z)
    for z in (-1.61, -3.308, -7.535):
        box(-2.528, 0.746, z, 1.227, 0.079, 0.882, oak)
        for k in (-1, 1):
            place(-2.528 - k * 0.315, z, k)
            for j in (-1, 1):
                box(-2.528 + k * 0.516, 0.361, z + j * 0.364, 0.067, 0.72, 0.066, nut)
        chair(-1.842, z, -1)
    # Front table across the windows leaves a gap for the open door.
    box(-0.593, 0.742, -0.587, 1.59, 0.086, 0.743, oak)
    for k in (-1, 1):
        box(-0.593 + 0.616 * k, 0.378, -0.58, 0.075, 0.756, 0.447, nut)
        place(-0.593 - 0.451 * k, -0.583, k)
        start = len(vertices)
        chair(0, 0)
        move(start, -0.593 - 0.465 * k, 0, -1.082, -pi / 2)


def chandelier():
    d = -4.739
    turned(
        0,
        2.053,
        d,
        [
            (0, 0.043),
            (0.073, 0.086),
            (0.118, 0.058),
            (0.181, 0.166),
            (0.222, 0.167),
            (0.264, 0.085),
            (0.406, 0.071),
            (0.459, 0.105),
            (0.511, 0.033),
            (0.841, 0.022),
        ],
        brass,
        12,
    )
    # Two tiers of hooked arms, with turned drip trays under each candle.
    for n, r, y in [(10, 0.72, 2.284), (6, 0.44, 2.54)]:
        for i in range(n):
            angle = 2 * pi * (i + 0.22) / n
            start = len(vertices)
            last = (0.05, y + 0.041, 0)
            for j in range(1, 13):
                t = j * pi / 12
                u = (0.078 + (r - 0.078) * j / 12, y + 0.109 * sin(2 * t) - 0.102 * sin(t) + 0.041, 0)
                rod(last, u, 0.012, brass, 5)
                last = u
            turned(
                r,
                y + 0.037,
                0,
                [(0, 0.032), (0.043, 0.087), (0.053, 0.081), (0.059, 0.034), (0.114, 0.033)],
                brass,
                8,
            )
            turned(r, y + 0.149, 0, [(0, 0.018), (0.097, 0.018), (0.106, 0.011)], cream, 7)
            move(start, 0, 0, d, angle)
            lamps.append((r * cos(angle), y + 0.276, d - r * sin(angle), 0.031))


def archway():
    d = p["arch"]
    for k in (-1, 1):
        box(2.549 * k, 1.619, d, 1.492, 3.319, 0.246, plaster)
        box(2.549 * k, 0.773, d + 0.132, 1.492, 1.504, 0.078, nut)
        box(1.746 * k, 1.632, d, 0.207, 3.297, 0.333, nut)
        box(1.742 * k, 2.306, d, 0.288, 0.128, 0.385, grain)
        box(1.742 * k, 0.187, d, 0.293, 0.375, 0.385, nut)
    box(0, 3.099, d, 3.642, 0.481, 0.295, nut)
    box(0, 2.835, d, 3.764, 0.121, 0.379, grain)
    for i in range(18):
        x = (i - 8.5) * 0.182
        low = 2.415 - 0.216 * (x / 1.704) ** 2
        for y, h in [(low, 0.054), ((low + 2.55) / 2, 2.55 - low - 0.052), (2.659, 0.167)]:
            if y == low:
                box(x, y, d, 0.191, h, 0.183, nut)
            else:
                box(x, y, d, 0.17, h, 0.025, rng.choice(["a39b88", "8d968a", "8a9ca3", "ceb787"]))
        box(x - 0.091, (low + 2.81) / 2, d, 0.018, 2.81 - low, 0.067, iron)
    box(0, 2.558, d, 3.375, 0.021, 0.063, iron)
    # Leaf tips falling from a planter on the bar side of the transom.
    box(1.927, 2.025, d - 0.428, 0.549, 0.083, 0.714, nut)
    turned(1.927, 2.066, d - 0.486, [(0, 0.124), (0.249, 0.203)], nut, 9)
    for i in range(28):
        a = rng.uniform(0, 2 * pi)
        r = rng.uniform(0.261, 0.622)
        u = 1.927 + r * cos(a)
        z = d - 0.486 + 0.351 * sin(a)
        a1 = (1.926, 2.291, d - 0.486)
        a2 = (u, 2.523, z)
        a3 = (u + 0.081 * cos(a), rng.uniform(1.41, 2.176), z - 0.086)
        rod(a1, a2, 0.013, "4b6127", 4)
        l = (u - 0.036, 2.325, z - 0.043)
        h = (u + 0.036, 2.325, z + 0.043)
        add(
            [a2, l, a3, h],
            [(0, 1, 2), (2, 3, 0)],
            rng.choice(["6b8937", "83a445", "365326"]),
        )


def bar():
    z = p["counter"]
    box(0, 0.554, z - 0.398, 5.977, 1.108, 0.785, "c9ab8e")
    for i in range(-4, 5):
        box(i * 0.656, 0.413, z, 0.627, 0.737, 0.049, "d5b393")
    for y, h, b, col in [
        (0.084, 0.159, 0.079, slab),
        (0.79, 0.055, 0.068, cream),
        (1.142, 0.081, 0.132, "fff5d8"),
    ]:
        box(0, y, z - 0.35, 6.019, h, 0.755 + b, col)
    for k in (-1, 1):
        start = len(vertices)
        chair(0, 0, 1, 0.752)
        move(start, k * 1.911, 0, z + 0.518, pi / 2)
        for i in range(2):
            u = k * (2.791 - i * 1.632)
            turned(
                u,
                1.181,
                z - 0.446,
                [(0, 0.092), (0.114, 0.077), (0.193, 0.047), (0.563, 0.039), (0.689, 0.089), (0.929, 0.095)],
                cream,
                10,
            )
        rod((k * 1.069, 1.178, z - 0.37), (k * 1.069, 1.619, z - 0.37), 0.049, brass)
        for j in (-1, 1):
            x = k * 1.069 + 0.096 * j
            rod((x, 1.527, z - 0.427), (x, 1.527, z - 0.183), 0.022, brass)
            rod((x, 1.548, z - 0.182), (x, 1.694, z - 0.209), 0.014, iron)
        box(k * 1.069, 1.534, z - 0.348, 0.279, 0.055, 0.072, brass)
    box(0, 2.184, z - 0.467, 6.211, 0.26, 1.158, "926c53")
    box(0, 2.298, z - 0.467, 6.243, 0.053, 1.214, "ebbe87")
    box(0, 2.056, z - 0.467, 6.255, 0.032, 1.201, cream)
    sign("DE VALCK", 0, 2.168, z + 0.123, 1.004, 0.112, plaster)
    box(0, 1.796, -12.24, 5.91, 2.033, 0.191, "46302b")
    for i in range(-9, 10):
        x = i * 0.302
        if i % 4 == 0:
            lamps.append((x, 2.038, z - 0.229, 0.069))
        turned(
            x,
            2.331,
            z - 0.172,
            [(0, 0.054), (0.009, 0.058), (0.016, 0.01), (0.102, 0.009), (0.14, 0.059), (0.216, 0.048)],
            "b4c4bf",
            7,
        )
        for y in (1.109, 1.578, 2.042):
            r = rng.uniform(0.042, 0.065)
            c = rng.choice(["ab6928", "515433", "90402a", "355853", "6b3225"])
            h = rng.uniform(0.157, 0.208)
            turned(x, y, -11.987, [(0, r), (h, r), (h + 0.045, 0.023), (h + 0.124, 0.021)], c, 6)
            turned(x, y + 0.046, -11.987, [(0, r + 0.002), (0.077, r + 0.002)], cream, 6)
    for y in (1.071, 1.541, 2.005):
        box(0, y, -11.986, 6.044, 0.067, 0.441, grain)
    # A dark enamel mussel pot, with its inverted lid beside it.
    for u, h in [(-0.279, 0.152), (0.129, 0.066)]:
        turned(
            u,
            1.181,
            z - 0.315,
            [(0, 0.089), (0.025, 0.121), (h, 0.141), (h + 0.008, 0.129), (h - 0.022, 0.106)],
            "202432",
            16,
        )
        turned(u, 1.181 + h, z - 0.315, [(0, 0.143), (0.009, 0.144)], glass, 16)
        for k in (-1, 1):
            box(u + k * 0.149, 1.16 + h, z - 0.315, 0.059, 0.02, 0.081, iron)
    for i in range(18):
        a = i * 2.39
        r = 0.098 * (i / 18) ** 0.5
        x = -0.279 + r * cos(a)
        d = z - 0.315 + r * sin(a)
        y = 1.398 - r * 0.916
        oval(x, y, d, 0.023, 0.042, 0.032, "222533", 5)
        oval(x + 0.016, y, d + 0.019, 0.012, 0.024, 0.014, "f3a332", 5)


def finish(name):
    for i, (u, v, y) in enumerate(vertices):
        vertices[i] = (u + p["skew"] * max(v, 0), v, y + floor)
    save(name)


begin()
shell()
hearth()
dining()
chandelier()
archway()
bar()
finish("Valck_Room")
for x, y, z, r in lamps:
    oval(x, y, z, r, r * 1.49, r, "ffe6a5", 7)
finish("Valck_Led")
export("Valck")
