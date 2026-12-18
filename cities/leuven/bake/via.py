"""Travel café across a pair of houses on Naamsesteenweg, Heverlee."""

import json
import sys
from pathlib import Path
from math import sin, cos, pi
from random import Random

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from shop_elevation import begin, export

p = json.loads((here.parents[2] / "shared/via.json").read_text())
w = p["halfWidth"]
door = p["door"]
pier = p["centre"]
depth = p["depth"]
bar = p["bar"]
rng = Random(81)
green, jade, leaf, moss = "166447", "219365", "4a802b", "95b345"
ink, black, brass, amber = "312524", "1b1b20", "bc894e", "fcbb62"
oak, wood, honey, red = "864626", "663c28", "cc8748", "923d32"
cream, lime, white = "f8dbab", "d4cc90", "faf1d5"
lamps = []


def finish(kind):
    move(0, 0, p["floor"], 0)
    save("ViaVia_" + kind)


def front():
    l, r = door - p["opening"], door + p["opening"]
    bays = ((-w, l, 2), (r, pier, 1), (pier, w, 2))
    for a, b, n in bays:
        x = (a + b) / 2
        box(x, 0.185, 0.021, b - a, 0.839, 0.199, "655750")
        box(x, 0.616, 0.014, b - a, 0.071, 0.302, oak)
        for i in range(n + 1):
            box(a + (b - a) * i / n, 1.825, 0.02, 0.119, 2.483, 0.136, wood)
        box(x, 2.556, 0.02, b - a, 0.105, 0.15, oak)
    for x in (-w + 0.057, pier, w - 0.057, l - 0.075, r + 0.075):
        box(x, 1.499, 0.009, 0.176, 3.519, 0.281, ink)
        box(x, 1.49, 0.162, 0.076, 3.434, 0.031, honey)
    for a in (l, r):
        box(a, 1.185, 0.033, 0.062, 2.389, 0.255, oak)
    box(door, 2.43, 0.04, r - l, 0.112, 0.269, oak)
    box(door, -0.111, 0.055, r - l, 0.221, 0.455, "645852")
    box(door, -0.012, 0.253, r - l, 0.025, 0.044, brass)
    box(0, 3.278, 0.036, w * 2, 0.613, 0.359, green)
    for h in (2.985, 3.53):
        box(0, h, 0.224, w * 2, 0.036, 0.044, brass)
    sign("ViaVia", door, 3.294, 0.232, 1.862, 0.387, white)
    sign("REISCAFÉ", 1.488, 3.274, 0.231, 1.872, 0.206, cream)
    sign("227 - 229", -3.969, 3.264, 0.232, 1.032, 0.165, cream)
    finish("Front")
    for a, b, _ in bays:
        box((a + b) * 0.5, 1.807, 0.028, b - a - 0.093, 2.331, 0.012, "b7c3c4")
    box(door, 2.73, 0.035, r - l, 0.482, 0.012, "bad6da")
    finish("ShopGlass")


def frame():
    box(0, -0.116, -depth / 2, w * 2, 0.232, depth, "cf9b65")
    box(0, 3.425, -depth / 2, w * 2, 0.221, depth, "aaac89")
    box(-2.693, 3.312, -3.747, 5.942, 0.035, 7.452, "225341")
    box(0, 1.67, -depth + 0.069, w * 2, 3.362, 0.14, lime)
    for side in (-1, 1):
        box(side * (w - 0.07), 1.656, -depth * 0.5, 0.14, 3.338, depth, green if side < 0 else lime)
        box(side * (w - 0.143), 0.086, -depth * 0.5, 0.048, 0.172, depth, wood)
    for z in p["posts"]:
        box(pier, 1.649, z, 0.354, 3.322, 0.381, "4b392a")
        for h in (0.172, 3.104):
            box(pier, h, z, 0.424, 0.255, 0.443, wood)
    box(pier, 3.151, -depth / 2, 0.34, 0.344, depth, ink)
    # A row of cone-shaped linen shades on the window ledge.
    for x in (-4.65, -3.615, -2.61, 1.322, 2.27, 3.48, 4.59):
        turned(x, 0.652, -0.059, [(0, 0.077), (0.099, 0.077), (0.175, 0.027)], red, 7)
    for x in (-5.35, -1.839, 0.66, 5.328):
        for j in range(5):
            box(x + j * 0.043, 1.795, -0.124 - 0.034 * (j % 2), 0.068, 2.309, 0.069, "412627" if j % 2 else ink)


def basket(x, z, y, r):
    # Two families of crossing cane strips meet at the waist of the shade.
    rod((x, y + 0.26, z), (x, 3.319, z), 0.008, ink, 5)
    for h, t in ((-0.173, 0.67), (0.19, 0.62)):
        turned(x, y + h, z, [(0, t * r), (0.019, t * r)], wood, 16)
    for i in range(13):
        for turn in (-1, 1):
            points = []
            for j, scale in enumerate((0.66, 0.934, 1, 0.911, 0.603)):
                a = i * 2 * pi / 13 + turn * (j - 2) * 0.263
                for d in (-0.03, 0.03):
                    points.append((x + r * scale * cos(a + d), y - 0.169 + j * 0.092, z + r * scale * sin(a + d)))
            add(points, [(k, k + 1, k + 3, k + 2) for k in range(0, 8, 2)], honey if turn > 0 else oak)
    lamps.append((x, y, z, 0.067))


def chair(x, z, a):
    k = len(vertices)
    turned(0, 0.419, 0, [(0, 0.209), (0.051, 0.208)], ink, 10)
    for side in (-1, 1):
        for end in (-1, 1):
            rod((0.165 * side, 0.012, 0.162 * end), (0.123 * side, 0.429, 0.117 * end), 0.023, ink, 5)
        rod((0.151 * side, 0.458, -0.11), (0.212 * side, 0.813, -0.214), 0.022, black, 6)
    for i in (-1, 0, 1):
        rod((i * 0.065, 0.467, -0.166), (i * 0.09, 0.792, -0.213), 0.012, ink, 5)
    box(0, 0.793, -0.211, 0.451, 0.084, 0.039, ink)
    move(k, x, 0, z, a)


def table(x, z, a):
    k = len(vertices)
    box(0, 0.747, 0, 0.852, 0.056, 0.714, oak)
    turned(
        0,
        0,
        0,
        [(0, 0.28), (0.044, 0.27), (0.101, 0.069), (0.163, 0.041), (0.64, 0.041), (0.712, 0.186)],
        black,
        8,
    )
    turned(0, 0.776, -0.026, [(0, 0.065), (0.132, 0.065)], red, 8)
    lamps.append((x, 0.917, z, 0.026))
    for side in (-1, 1):
        turned(0.228 * side, 0.775, 0.046, [(0, 0.13), (0.017, 0.132), (0.028, 0.158)], cream, 11)
        turned(0.108 * side, 0.776, -0.167, [(0, 0.037), (0.091, 0.046)], "b8d3c7", 7)
        box(0.235 * side, 0.779, 0.233, 0.169, 0.005, 0.081, white, 0.0)
    chair(rng.uniform(-0.041, 0.041), 0.545, pi + rng.uniform(-0.12, 0.12))
    move(k, x, 0, z, a)


def mural():
    # Green wall, bench and a botanical panel with layered palm fronds.
    k = len(vertices)
    box(0, 0.221, 0, 6.677, 0.442, 0.492, wood)
    box(0, 0.443, 0, 6.704, 0.057, 0.51, honey)
    for i in range(4):
        box(0, 0.525 + i * 0.095, -0.189, 6.699, 0.092, 0.057, oak if i % 2 else wood)
    for u in (-2.23, -1.244):
        box(u, 1.874, -0.223, 0.873, 1.493, 0.047, wood)
        box(u, 1.879, -0.195, 0.81, 1.43, 0.017, ink)
    sign("KEUKEN", -2.23, 2.369, -0.179, 0.617, 0.131)
    for i in range(8):
        box(-2.51 + rng.uniform(0.134, 0.21), 2.16 - i * 0.114, -0.179, 0.393, 0.012, 0.006, cream)
        box(-1.949, 2.16 - i * 0.114, -0.179, 0.076, 0.013, 0.006, cream)
    oval(-1.245, 1.932, -0.173, 0.312, 0.31, 0.009, red)
    sign("LIMA", -1.242, 1.423, -0.174, 0.552, 0.152)
    box(1.233, 1.953, -0.208, 3.652, 2.1, 0.053, "9c9b52")
    for i in range(14):
        x = rng.uniform(-0.403, 2.953)
        a = rng.uniform(-1.032, 1.061)
        y = rng.uniform(1.243, 2.063)
        v = -0.162 + i * 0.006
        tip = min(0.878, (2.928 - y) / cos(a))
        rod((x, 0.952, v), (x + tip * sin(a), y + tip * cos(a), v), 0.012, wood, 5)
        for j in range(7):
            t = tip * j / 7
            xx, yy = x + sin(a) * t, y + cos(a) * t
            for side in (-1, 1):
                f = a + side * 1.028
                add(
                    [
                        (xx, yy, v),
                        (xx + 0.221 * sin(f), yy + 0.221 * cos(f), v + 0.001),
                        (xx + 0.258 * sin(f - 0.4 * side), yy + 0.258 * cos(f - 0.4 * side), v),
                        (xx + 0.085 * sin(a), yy + 0.085 * cos(a), v),
                    ],
                    [(0, 1, 2, 3)],
                    rng.choice([green, leaf, moss, "c8bb60", "384925"]),
                )
    move(k, -w + 0.391, 0, -3.87, pi / 2)
    for i, z in enumerate(p["greenTables"]):
        table(-4.547, z, pi / 2)
        basket(-4.418, z, 2.124 + 0.21 * (i % 2), 0.295 if i % 2 else 0.233)
    # Three blades set slightly below the duct.
    rod((-3.076, 3.263, -3.048), (-3.076, 2.91, -3.048), 0.039, ink)
    turned(-3.076, 2.848, -3.048, [(0, 0.101), (0.126, 0.169)], wood)
    for i in range(3):
        q = len(vertices)
        box(0.488, 2.925, 0, 0.812, 0.025, 0.146, white)
        move(q, -3.076, 0, -3.048, i * 2 * pi / 3 + 0.223)


continents = [
    [
        (3, 26),
        (1, 23),
        (5, 24),
        (9, 20),
        (11, 19),
        (14, 17),
        (17, 19),
        (19, 22),
        (22, 25),
        (19, 26),
        (17, 24),
        (15, 26),
        (11, 25),
        (7, 27),
    ],
    [
        (13, 17),
        (15, 15),
        (14, 13),
        (17, 10),
        (18, 4),
        (20, 2),
        (21, 6),
        (24, 10),
        (25, 13),
        (22, 14),
        (18, 17),
    ],
    [(20, 27), (22, 24), (26, 26), (26, 29), (22, 29)],
    [
        (30, 21),
        (33, 22),
        (32, 24),
        (34, 26),
        (35, 24),
        (40, 27),
        (44, 26),
        (49, 28),
        (58, 26),
        (62, 25),
        (59, 23),
        (57, 21),
        (54, 22),
        (54, 18),
        (51, 16),
        (50, 14),
        (47, 18),
        (44, 16),
        (43, 14),
        (41, 19),
        (38, 17),
        (36, 20),
        (33, 20),
        (32, 21),
        (29, 19),
    ],
    [
        (30, 19),
        (28, 17),
        (28, 15),
        (32, 14),
        (34, 8),
        (36, 9),
        (38, 13),
        (40, 16),
        (38, 16),
        (36, 19),
        (33, 20),
    ],
    [(52, 9), (55, 12), (57, 11), (58, 12), (60, 9), (59, 6), (57, 6), (55, 8), (51, 7)],
]


def globe(x, turn):
    # Wrap the same seven seas around three differently oriented stands.
    def land(u, v):
        for shape in continents:
            inside = False
            a, b = shape[-1]
            for c, d in shape:
                if (b > v) != (d > v) and u < a + (v - b) * (c - a) / (d - b):
                    inside = not inside
                a, b = c, d
            if inside:
                return True
        return False

    def point(u, v):
        lat = (v / 32 - 0.5) * pi
        lon = (u / 64 - 0.5) * 2 * pi + turn
        return x + 0.216 * cos(lat) * sin(lon), 1.37 + 0.216 * sin(lat), -11.047 + 0.216 * cos(lat) * cos(lon)

    # Each latitude strip is smooth within a patch of land or water.
    for i in range(32):
        for j in range(16):
            u, v = i * 2, j * 2
            q = [point(u, v), point(u + 2, v), point(u + 2, v + 2), point(u, v + 2)]
            if j == 0:
                q = q[1:]
            if j == 15:
                q = q[:3]
            add(q, [list(range(len(q)))], "d2a461" if land(u + 1, v + 1) else "285864", 1)
    for v in (10, 16, 22):
        for u in range(0, 64, 2):
            rod(point(u, v), point(u + 2, v), 0.0025, brass, 4)
    for j in range(24):

        def arc(i):
            a = pi * i / 24
            return x - 0.239 * sin(a), 1.37 + 0.239 * cos(a), -11.047

        rod(arc(j), arc(j + 1), 0.008, brass, 5)
    rod((x, 1.116, -11.047), (x, 1.618, -11.047), 0.012, brass, 6)


def atlas():
    # A hand-drawn outline on a gridded field. Viewed from the window.
    k = len(vertices)
    box(3.302, 1.655, -5.911, 3.732, 3.319, 0.153, lime)
    box(3.302, 0.458, -5.742, 3.736, 0.916, 0.174, "e4ca78")
    box(3.222, 2.079, -5.812, 3.739, 1.804, 0.073, wood)
    box(3.222, 2.079, -5.767, 3.632, 1.701, 0.021, cream)
    box(3.222, 2.079, -5.75, 3.514, 1.588, 0.02, "176b64")
    for j in range(13):
        box(1.612 + j * 0.268, 2.079, -5.738, 0.004, 1.581, 0.002, "427b68")
    for j in range(6):
        box(3.222, 1.417 + j * 0.261, -5.738, 3.507, 0.004, 0.002, "427b68")
    for outline in continents:
        add(
            [(1.512 + x * 0.054, 1.295 + y * 0.053, -5.733) for x, y in outline],
            [list(range(len(outline)))],
            "d7b16e",
        )
    move(k, 0.48, 0, 0)
    for x, z in [(2.054, -5.231), (5.15, -5.231), (2.764, -1.288), (4.547, -1.288)]:
        rod((x, 3.33, z), (x, 2.148, z), 0.008, ink, 5)
        turned(x, 2.117, z, [(0, 0.162), (0.125, 0.038)], cream, 10)
        lamps.append((x, 2.114, z, 0.05))
    for xs, z, a in [(p["mapTables"], -5.203, 0), (p["windowTables"], -1.04, pi)]:
        for x in xs:
            table(x, z, a)
            chair(x, z - 0.49 * cos(a), a)
    # Pocket guides face into the gap behind the map.
    colours = [leaf, "41758a", amber, red, jade, cream, oak]
    box(4.929, 1.198, -8.993, 0.428, 2.388, 3.072, wood)
    for i in range(5):
        h = 0.186 + i * 0.404
        box(4.693, h, -8.994, 0.404, 0.051, 3.103, honey)
        z = -10.457
        while z < -7.559:
            d = rng.uniform(0.076, 0.124)
            t = rng.uniform(0.238, 0.37)
            box(4.616, h + 0.026 + t * 0.5, z + d * 0.5, 0.221, t, d - 0.009, rng.choice(colours))
            box(4.501, h + t * 0.72, z + d * 0.5, 0.006, 0.023, d - 0.023, white)
            z += d
    sign("REISGIDSEN", 4.69, 2.324, -8.994, 1.983, 0.164, white, -pi / 2)
    box(2.943, 0.346, -11.27, 5.201, 0.689, 1.428, oak)
    for i, x in enumerate((1.469, 2.762, 3.844)):
        basket(x, -10.984, 2.056, 0.269)
        for j in range(5):
            box(x, 0.719 + j * 0.06, -11.047, 0.474, 0.059, 0.342, rng.choice(colours))
        turned(x, 0.989, -11.047, [(0, 0.106), (0.023, 0.104), (0.165, 0.025)], brass)
        globe(x, (1.694, 0, -1.69)[i])


def counter():
    box(-2.87, 1.67, -9.957, 5.798, 3.346, 0.132, red)
    box(-2.809, 0.527, bar - 0.212, 4.498, 1.046, 0.725, black)
    box(-2.806, 1.074, bar - 0.184, 4.653, 0.086, 0.937, oak)
    box(-2.794, 0.922, bar + 0.166, 4.511, 0.015, 0.022, brass)
    for x in p["stools"]:
        z = bar + 0.554
        turned(x, 0.739, z, [(0, 0.173), (0.042, 0.179), (0.056, 0.155)], wood, 10)
        for j in range(4):
            q = len(vertices)
            rod((0.187, 0, 0), (0.103, 0.75, 0), 0.023, ink, 6)
            rod((0.161, 0.233, 0), (0, 0.233, -0.161), 0.013, brass, 5)
            move(q, x, 0, z, j * pi / 2 + 0.451)
    for j in range(4):
        h = 1.061 + j * 0.429
        box(-2.813, h, -9.68, 4.012, 0.045, 0.36, wood)
        box(-2.813, h - 0.023, -9.51, 3.984, 0.015, 0.022, amber)
        for i in range(21):
            x = -4.649 + i * 0.185
            if j < 2 or i < 4:
                turned(
                    x,
                    h + 0.023,
                    -9.621,
                    [(0, 0.054), (0.195, 0.054), (0.247, 0.025), (0.338, 0.021)],
                    rng.choice([ink, green, oak]),
                    7,
                )
                turned(x, h + 0.075, -9.621, [(0, 0.056), (0.084, 0.056)], rng.choice([cream, amber, red]), 7)
            else:
                turned(
                    x,
                    h + 0.024,
                    -9.609,
                    [(0, 0.06), (0.018, 0.021), (0.118, 0.012), (0.148, 0.061), (0.249, 0.052)],
                    "adc0bb",
                    7,
                )
                rod((x - 0.022, h + 0.18, -9.549), (x - 0.021, h + 0.249, -9.558), 0.01, white, 4)
    for x in (-4.213, -2.681, -1.133):
        rod((x, 3.35, bar), (x, 2.343, bar), 0.008, ink)
        turned(x, 2.222, bar, [(0, 0.172), (0.143, 0.046)], brass, 9)
        lamps.append((x, 2.211, bar, 0.072))
    for x in (-3.877, -3.724, -3.571, -3.418):
        turned(x, 1.118, bar, [(0, 0.051), (0.024, 0.043), (0.358, 0.029)], brass, 8)
        rod((x, 1.414, bar), (x, 1.414, bar - 0.126), 0.018, black)
        oval(x, 1.475, bar, 0.055, 0.053, 0.053, white, 7)
    for x in (-1.691, -1.538):
        for j in range(5):
            turned(x, 1.119 + j * 0.031, bar, [(0, 0.067), (0.04, 0.073)], cream, 8)
    box(-1.156, 1.289, bar, 0.438, 0.318, 0.188, ink)
    sign("BAR", -1.153, 1.296, bar + 0.097, 0.328, 0.109, amber)


begin()
front()
frame()
mural()
atlas()
counter()
finish("Room")
for x, y, z, r in lamps:
    oval(x, y, z, r, r * 1.175, r, "ffdc8c", 8)
finish("Led")
export("ViaVia")
