"""Market day on De Becker Remyplein. Blender +Y in the scene maps to -Z
in the game. Stall lids, counters and the florist's workbench face local +Z.
A single mesh per commodity is shared by repeated stalls along the aisle.
"""

import sys
from pathlib import Path
from math import sin, cos, pi, tau, atan2, hypot
from random import Random
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, turned, oval, save, sign, move, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(3010)
iron = "252f34"
zinc = "c3c6c3"
oak = "ba8655"
ochre = "ebb840"
linen = "ffefce"
lead = "505458"
cream = "f5edda"
red = "bd3930"
green = "395e37"
leaves = ["426334", "94b343", "5a8b4c", "487236", "627b31"]
glass = ["37454d", "42515d", "52616c", "444c4d"]
coffee = "523426"
black = "202325"
sides = [-1, 1]
species = [
    ("F2AB16", "723c21", 18),
    ("c91d3f", "ff9c22", 7),
    ("fffcec", "f5b520", 15),
    ("5a69c3", "f9ba49", 9),
    ("f9779e", "fcd988", 11),
]


def leaf(x, y, z, a, h, r, c):
    ca, sa = cos(a), sin(a)
    add(
        [
            (x + ca * u + sa * v, y + t, z + sa * u - ca * v)
            for u, v, t in [
                (0, 0, 0),
                (0.48 * r, 0.26 * r, 0.7 * h),
                (0.54 * r, 0, 0.81 * h),
                (0.49 * r, -0.23 * r, 0.66 * h),
                (r, 0, h),
            ]
        ],
        [(0, 1, 2), (2, 1, 4), (2, 4, 3), (3, 0, 2)],
        c,
    )


def bloom(x, y, z, k, r, full=False):
    col, centre, n = species[k]
    if not full:
        n = 7 if k != 1 else 5
    for i in range(n):
        a = tau * i / n
        ca, sa = cos(a), sin(a)
        a1 = 0.42 if k in [1, 3, 4] else 0.205
        rise = rng.uniform(0.29, 0.48) if k != 1 else rng.uniform(0.72, 0.99)
        reach = rng.uniform(0.87, 1.08) if k != 1 else rng.uniform(0.46, 0.61)
        points = [
            (0.07, 0, 0),
            (0.47, a1, 0.12),
            (0.86, a1 * 0.77, rise * 0.89),
            (1, 0, rise),
            (0.86, -a1 * 0.77, rise * 0.89),
            (0.47, -a1, 0.12),
            (0.64, 0, rise * 0.34),
        ]
        if full:
            add(
                [
                    (x + r * (ca * u * reach + sa * v), y + r * h, z + r * (sa * u * reach - ca * v))
                    for u, v, h in points
                ],
                [(0, 1, 6), (6, 1, 2, 3), (3, 4, 5, 6), (0, 6, 5)],
                col,
            )
        else:
            add(
                [
                    (x + r * (ca * u + sa * v), y + r * h, z + r * (sa * u - ca * v))
                    for u, v, h in [
                        (0, 0, 0),
                        (0.63, 0.39, rise * 0.41),
                        (reach, 0, rise),
                        (0.63, -0.39, rise * 0.41),
                    ]
                ],
                [(0, 1, 2, 3)],
                col,
            )
    if full:
        oval(x, y + r * 0.17, z, r * 0.38, r * 0.223, r * 0.38, centre, 10)
        for k in range(13):
            a = k * 2.4
            d = 0.084 * (k + 1) ** 0.5 * r
            rod(
                (x + d * cos(a), y + 0.21 * r, z + d * sin(a)),
                (x + d * cos(a), y + r * (0.395 - 0.004 * k), z + d * sin(a)),
                0.044 * r,
                ochre if k % 3 else coffee,
                4,
            )
    else:
        rod((x, y, z), (x, y + 0.295 * r, z), r * 0.32, centre, 6)


# Individual cut flowers pivot around the point where the ribbon is tied.
for k in range(5):
    rod((0, -0.216, 0), (0, 0.369, 0), 0.0056, green)
    for i in range(5):
        leaf(0, 0.104 + i * 0.048, 0, k + i * 2.37, 0.092, 0.078, leaves[i])
    bloom(0, 0.37, 0, k, [0.102, 0.074, 0.081, 0.072, 0.089][k], True)
    save("Stem" + str(k))
# Open folded butcher paper and bow.
for i in range(24):
    coords = []
    for j in [i, i + 1]:
        a = tau * j / 24
        for r, y in [(0.043, -0.119), (0.031, 0), (0.112, 0.141), (0.196, 0.221 + 0.059 * sin(a * 3))]:
            coords.append((r * cos(a), y, r * sin(a)))
    add(coords, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6)], ["e9c191", "dbb582", "f4d0a6", "dfb888"][i % 4])
turned(0, -0.019, 0, [(0, 0.041), (0.029, 0.04)], red)
for s in sides:
    for j in range(13):

        def tip(t):
            a = t * tau / 13
            return (0.051 * s * (1 - cos(a)), 0.024 * sin(a), 0.046 + 0.022 * (1 - cos(a)))

        rod(tip(j), tip(j + 1), 0.008, red, 5)
    box(0.036 * s, -0.067, 0.049, 0.022, 0.149, 0.007, red, 0.41 * s)
save("Papier")


def flowers(x, y, z, r, h, k):
    turned(
        x,
        y,
        z,
        [(0, 0.72 * r), (0.89 * h, 0.91 * r), (0.9 * h, r), (h, r)],
        rng.choice(["988c71", "b96743", "53473e", "bbb8a6"]),
        9,
    )
    for j in range(9):
        leaf(x, y + h, z, tau * j / 9, rng.uniform(0.37, 0.99) * r, 1.61 * r, leaves[j % 5])
    for j in range(5):
        a = j * 2.4
        reach = r * 0.29 * j
        p = (x + reach * cos(a), y + h + r * rng.uniform(1, 1.91), z + reach * sin(a))
        rod((x, y + h, z), p, 0.014, green, 4)
        for h1 in range(3):
            leaf(
                x + reach * cos(a) * 0.69,
                y + h + h1 * 0.173 * r,
                z + reach * sin(a) * 0.72,
                a + 2.4 * h1,
                0.948 * r,
                0.898 * r,
                leaves[(h1 + j) % 5],
            )
        bloom(*p, (k + j // 4) % 5, r * 0.57)
        q = (p[0] + r * 0.549, p[1] - 0.191 * r, p[2] + r * 0.584)
        bloom(*q, (k + j % 3) % 5, r * 0.41)


def stand(name, col, ink, truck=False):
    # The long trading trailers open both sides of their roof. The raised
    # cover shades the vendor and a second canvas blind projects over the aisle.
    if truck:
        box(0, 0.093, -0.56, 7.53, 0.151, 2.38, lead)
        box(0, 0.448, -1.774, 7.53, 0.81, 0.082, col)
        box(0, 0.527, 0.602, 7.53, 0.781, 0.077, "796555")
        box(0, 1.59, -1.73, 7.64, 2.25, 0.126, "b9b29d")
        for s in sides:
            for x in [-2.49, -1.73, 2.073]:
                rod((x, 0.346, s * 1.148 - 0.56), (x, 0.346, s * 1.372 - 0.56), 0.364, black, 20)
                rod((x, 0.346, s * 1.369 - 0.56), (x, 0.346, s * 1.393 - 0.56), 0.208, zinc, 14)
            box(3.77 * s, 1.527, -0.748, 0.086, 2.392, 2.11, col)
            box(3.774 * s, 1.823, 0.41, 0.107, 1.596, 0.118, zinc)
        box(0, 2.643, -0.623, 7.812, 0.118, 2.558, cream)
        for i in range(4):
            box(0, 1.336 + 0.341 * i, -1.456, 7.327, 0.057, 0.434, zinc)
        if name in ("TUINPLANTEN", "BLOEMEN   &   PLANTEN"):
            for i in range(11):
                x = (i - 5) * 0.622
                flowers(x, 1.37, -1.391, 0.166, 0.251, i % 5)
                for j in range(2):
                    box(
                        x,
                        2.13 + j * 0.345,
                        -1.334,
                        0.49,
                        0.314,
                        0.144,
                        rng.choice(["e3cb96", "919557", "cc8779", "f2e7cb"]),
                    )
                    box(x, 2.217 + j * 0.345, -1.252, 0.391, 0.024, 0.024, coffee)
                    box(x, 2.147 + j * 0.345, -1.252, 0.254, 0.017, 0.024, coffee)
        for i in range(17 if name not in ("TUINPLANTEN", "BLOEMEN   &   PLANTEN") else 0):
            x = -3.48 + i * 0.437
            for j in range(3):
                turned(
                    x,
                    1.37 + 0.341 * j,
                    -1.38,
                    [(0, 0.097), (0.163, 0.097), (0.212, 0.062), (0.24, 0.065)],
                    rng.choice([red, ochre, coffee, green, oak]),
                    7,
                )
                box(x, 1.484 + 0.341 * j, -1.274, 0.139, 0.069, 0.014, linen)
    else:
        for x in [-3.762, 0, 3.762]:
            for z in [-1.76, 1.47]:
                rod((x, -0.136, z), (x, 2.684, z), 0.041, zinc)
            rod((x, 2.69, -1.79), (x, 3.439, -0.287), 0.038, iron)
            rod((x, 3.439, -0.287), (x, 2.712, 1.72), 0.037, zinc)
        box(0, 1.295, -1.754, 7.59, 2.598, 0.033, col)
        box(0, 2.507, -1.721, 7.598, 0.445, 0.062, ink)
        for i in range(20):
            x = -3.96 + 0.396 * i
            add(
                [(u, y, z) for u in [x, x + 0.396] for y, z in [(2.621, -1.98), (3.511, -0.283), (2.62, 1.94)]],
                [(0, 1, 4, 3), (1, 2, 5, 4)],
                col if i % 2 else cream,
            )
    for i in range(20):
        x = -3.96 + 0.396 * i
        add(
            [(u, y, z) for u in [x, x + 0.396] for y, z in [(2.694, 0.395), (2.761, 2.997), (2.595, 3.015)]],
            [(0, 1, 4, 3), (1, 2, 5, 4)],
            col if truck or i % 2 else cream,
        )
        oval(x + 0.198, 2.552, 3.023, 0.199, 0.122, 0.019, col if truck or i % 2 else cream, 7)
    for x in [-3.754, 3.754]:
        rod((x, 1.969, 0.427), (x, 2.689, 2.924), 0.026, zinc)
        rod((x, 2.611, -1.66), (x, 2.707, 2.981), 0.025, lead)
    box(0, 2.717, 3.063, 8.006, 0.39, 0.148, col)
    box(0, 2.881, 3.16, 7.918, 0.019, 0.018, ink)
    sign(name, 0, 2.699, 3.148, min(5.58, len(name) * 0.295), 0.223, ink)
    for x in [-3.57, 3.57]:
        rod((x, 2.692, 3.129), (x, 2.692, 3.17), 0.129, ink, 14)
        rod((x, 2.692, 3.17), (x, 2.692, 3.184), 0.091, col, 12)
    box(0, 0.445, 1.376, 7.607, 0.928, 1.176, col)
    box(0, 0.896, 1.375, 7.762, 0.099, 1.196, oak)
    for y in [0.123, 0.726, 0.789]:
        box(0, y, 1.97, 7.66, 0.036, 0.034, cream)
    sign(name, 0, 0.439, 1.975, min(4.86, len(name) * 0.254), 0.245, ink)
    for j in range(7):
        x = (j - 3) * 1.163
        rod((x, 2.615, 1.944), (x, 2.507, 1.944), 0.019, iron)
        turned(x, 2.426, 1.944, [(0, 0.077), (0.071, 0.064), (0.082, 0.035)], linen, 8)


def ticket(x, y, z, price):
    rod((x, y - 0.269, z), (x, y, z), 0.013, iron)
    box(x, y, z, 0.526, 0.232, 0.034, black)
    sign(price, x, y, z + 0.024, 0.416, 0.142, "fff0a6")


for k in range(2):
    stand(
        "BLOEMEN   &   PLANTEN" if not k else "TUINPLANTEN",
        "efe044" if not k else "487b4b",
        "7c411a" if not k else linen,
        True,
    )
    for i in range(9):
        x = (i - 4) * 0.785
        for z, y in [(1.076, 0.956), (2.267, 0.057)]:
            if abs(x) < 0.97 and not k:
                continue
            flowers(x, y, z, 0.241, 0.34, (i + k) % 5)
        if i % 3 == 0:
            ticket(x, 1.487, 1.714, ["4,50", "2,95", "6,00"][i // 3])
    if not k:
        for i in [-1, 1]:
            for j in range(4):
                x = i * (1.281 + j * 0.695)
                flowers(x, -0.026, 2.698, 0.188, 0.243, j + 1)
                flowers(x, 0.953, 1.646, 0.179, 0.251, 4 - j)
            for x in [i * 3.351, i * 2.34]:
                for b in sides:
                    rod((x, 2.63, 2.079), (x + b * 0.205, 1.987, 2.079), 0.008, iron, 4)
                flowers(x, 1.833, 2.079, 0.208, 0.148, 2)
        # Keep a clear tabletop for composing bouquets.
        box(0, 0.961, 1.439, 1.93, 0.035, 1.021, "925a34")
        for j in range(9):
            box(0, 0.983, 1.048 + j * 0.098, 1.89, 0.014, 0.091, "c2905d")
        for i in range(5):
            bloom(-0.53 + i * 0.218, 1.071, 0.982, i, 0.077, True)
    save(["Bloemen", "Planten"][k])


for k in range(2):
    stand("FRUIT  VAN  HET  SEIZOEN" if k else "VERSE  GROENTEN", "b03233" if k else "237864", linen)
    for i in range(10):
        x = (i - 4.5) * 0.731
        for j in range(2):
            z = 1.681 - j * 0.626
            y = 0.96 + j * 0.232
            c = "367fac" if not k else "bc8750"
            box(x, y - 0.039, z, 0.712, 0.117, 0.59, c)
            for s in sides:
                box(x + s * 0.343, y + 0.074, z, 0.031, 0.18, 0.611, c)
                for h in range(2):
                    box(x, y + h * 0.104, z + s * 0.294, 0.703, 0.067, 0.028, c)
            col = (
                ["7a9d36", "e1ce94", "ea6131", "9b2947", "3f7944", "b3c151"][i % 6]
                if not k
                else ["c92e2b", "ebcf38", "ce6b29", "7eaa33", "ad4246", "e99b26"][i % 6]
            )
            for a in range(4):
                for b in range(3):
                    px = x + (a - 1.5) * 0.156 + rng.uniform(-0.021, 0.021)
                    pz = z + (b - 1) * 0.177
                    py = y + 0.158 + rng.uniform(0, 0.06)
                    oval(px, py, pz, 0.085, 0.091, 0.091, col, 5)
                    if a % 2:
                        leaf(px, py + 0.079, pz, a + j, 0.036, 0.068, green)
        if i % 2 == 0:
            ticket(x, 1.674, 1.44, ["2,95", "1,50", "1,95", "3,15", "4,20"][i // 2])
    save("Fruit" if k else "Groenten")
for k in range(3):
    stand(
        ["AMBACHTELIJK  BROOD", "KOFFIE  &  THEE", "BELGISCHE  KAZEN"][k],
        ["873f26", "34404d", "f6cf60"][k],
        coffee if k == 2 else linen,
        True,
    )
    for i in range(9):
        x = (i - 4) * 0.789
        if not k:
            box(x, 1.042, 1.366, 0.761, 0.184, 0.814, oak)
            for j in range(3):
                px = x + (j - 1) * 0.225
                oval(px, 1.252, 1.364, 0.116, 0.111, 0.387, ["b9692a", "995028", "da9049"][i % 3], 8)
                for h in range(4):
                    z = 1.131 + h * 0.154
                    rod((px - 0.058, 1.337, z), (px + 0.031, 1.351, z + 0.055), 0.012, linen, 5)
        elif k == 1:
            if i in (0, 1, 7, 8):
                box(x, 1.312, 1.161, 0.636, 0.595, 0.406, zinc)
                for side in sides:
                    turned(x + side * 0.156, 0.948, 1.612, [(0, 0.073), (0.159, 0.102), (0.161, 0.083)], linen, 9)
                    rod((x + side * 0.156, 1.18, 1.57), (x + side * 0.156, 1.41, 1.57), 0.028, iron)
                    rod((x + side * 0.156, 1.41, 1.57), (x + side * 0.156, 1.41, 1.22), 0.028, iron)
            else:
                for a in range(3):
                    px = x + (a - 1) * 0.236
                    for j in range(2):
                        z = 1.631 - j * 0.326
                        box(px, 1.134, z, 0.204, 0.378, 0.186, [coffee, "965225", "dbb779"][a])
                        box(px, 1.116, z + 0.095, 0.119, 0.172, 0.022, cream)
                        box(px, 1.329, z, 0.21, 0.057, 0.063, "996638")
        else:
            for j in range(3):
                turned(
                    x,
                    0.953 + j * 0.147,
                    1.376,
                    [(0, 0.311), (0.017, 0.336), (0.132, 0.335), (0.146, 0.319)],
                    ["f3c071", "eb9335", "ce4234"][(i + j) % 3],
                    15,
                )
                turned(x, 0.989 + j * 0.147, 1.378, [(0, 0.337), (0.042, 0.337)], linen, 15)
            for u in [-0.368, 0.368]:
                rod((x + u, 0.987, 1.828), (x + u, 1.496, 1.91), 0.015, zinc)
        if i % 2 == 1:
            ticket(x, 1.618, 1.934, ["3,60", "2,50", "6,95"][k])
    save(["Brood", "Koffie", "Kaas"][k])
stand("TEXTIEL", "415f92", linen)
for i in range(20):
    x = (i - 9.5) * 0.366
    for j in range(4):
        box(
            x,
            1.002 + j * 0.073,
            1.37,
            0.351,
            0.066,
            0.552,
            rng.choice([zinc, linen, green, red, "5b6481", "80536e"]),
        )
    x = (i - 9.5) * 0.329
    box(x, 1.85, -0.596, 0.304, 0.731, 0.092, rng.choice([red, "46799a", zinc, ochre, linen, "7f5543"]))
    for s in sides:
        box(x + s * 0.143, 2.1, -0.595, 0.118, 0.218, 0.088, cream, s * 0.784)
    rod((x, 2.174, -0.595), (x, 2.291, -0.595), 0.017, iron)
rod((-3.381, 2.275, -0.595), (3.381, 2.275, -0.595), 0.031, zinc)
save("Kleding")


panes = []
brickwork = []


def window(x, y, w, h, frame, z=0.235):
    box(x, y, z, w + 0.14, h + 0.17, 0.219, frame)
    for s in sides:
        px = x + s * w * 0.25
        panes.append((px, y, z + 0.124, w * 0.5 - 0.045, h, 0.064, rng.choice(glass)))
        panes.append((px, y + 0.352 * h, z + 0.164, w * 0.5 - 0.063, h * 0.25, 0.021, "687886"))
        if rng.random() < 0.25:
            box(px, y - 0.173 * h, z + 0.159, w * 0.5 - 0.062, 0.603 * h, 0.033, "b9ac96")
    box(x, y + 0.182 * h, z + 0.167, w, 0.054, 0.054, frame)
    box(x, y - h * 0.5 - 0.087, z, w + 0.362, 0.141, 0.477, zinc)


def shop(x1, d1, x2, d2, y, h, n, style=""):
    start = len(panes)
    w = hypot(x2 - x1, d2 - d1)
    first = len(vertices)
    frame = iron if style in ("tempo", "pharmacy") else cream
    brick = (
        "aa4e33"
        if style == "tempo"
        else "c5d5f2"
        if style == "ice"
        else rng.choice(["c28565", "af6852", "a75535", "e4e0d1", "cac1b3", "884b3a"])
    )
    wall = (0, h * 0.5 - 0.22, 0.047, w + 0.019, h + 0.44, 0.262, brick)
    frame_at = ((x1 + x2) / 2, y, (d1 + d2) / 2, atan2(d1 - d2, x2 - x1))
    if brick[0] in "abc8" and style != "ice":
        brickwork.append((wall, frame_at))
    else:
        box(*wall)
    box(0, h - 0.106, 0.174, w + 0.152, 0.241, 0.453, lead)
    box(0, 0.15, 0.169, w, 0.805, 0.173, "79766e")
    for s in sides:
        rod((s * (w * 0.5 - 0.08), -0.119, 0.29), (s * (w * 0.5 - 0.08), h, 0.29), 0.058, lead)
    if style not in ("pharmacy", "audit"):
        for j in range(2 if h > 8.3 else 1):
            for i in range(n):
                xx = (i - (n - 1) * 0.5) * w / n
                window(xx, 4.729 + j * 2.888, w / n * 0.662, 1.58, frame)
    if style == "tempo":
        # The tall hipped roof replaces the low survey eave behind the pub.
        box(0, h * 0.5, -4.32, w - 0.036, h - 0.138, 8.94, "a04c36")
        add(
            [(x, t, d) for x in [-w * 0.52, w * 0.52] for t, d in [(h, 0.357), (h + 2.787, -4.42), (h, -9.07)]],
            [(0, 1, 4, 3), (1, 2, 5, 4), (0, 1, 2), (3, 4, 5)],
            "434148",
        )
        for i in range(43):
            x = (i - 21) * w / 42
            rod((x, h, 0.369), (x, h + 2.799, -4.415), 0.038, "545459", 5)
        for i in [-1, 0, 1]:
            window(i * 2.877, 1.408, 2.614, 2.637, iron)
        box(0, 2.871, 0.496, w, 0.152, 0.807, "a19e92")
        box(0, 2.701, 0.849, w, 0.341, 0.118, "706a64")
        sign("CAFE TEMPO", 0, 2.71, 0.922, 1.925, 0.182)
        sign("CAFE TEMPO", 0, 3.396, 0.221, 3.746, 0.407)
        for s in sides:
            for r, z, col in [(0.321, 0.247, "b9682e"), (0.269, 0.281, cream)]:
                rod((s * 3.23, 3.412, z - 0.062), (s * 3.23, 3.412, z), r, col, 22)
            sign("STELLA", s * 3.23, 3.422, 0.295, 0.461, 0.104, red)
            box(s * 4.354, 1.348, 0.354, 0.337, 2.806, 0.539, "a29a8c")
    elif style == "ice":
        for i in [-1, 1]:
            window(i * 1.194, 1.432, 1.41, 2.81, iron)
            for s in sides:
                x = i * 1.194 + s * 0.786
                for j in range(14):
                    oval(x + rng.uniform(-0.041, 0.051), 0.134 + 0.199 * j, 0.474, 0.092, 0.146, 0.114, green, 5)
                    if j % 2 == 0:
                        bloom(x, 0.154 + 0.199 * j, 0.553, 4, 0.136)
        rod((0, 2.665, 0.364), (0, 2.665, 0.452), 0.554, linen, 36)
        sign("MEMORIJS", 0, 2.849, 0.467, 0.866, 0.156, "8d4a36")
        sign("KESSEL - LO", 0, 2.42, 0.468, 0.677, 0.082, "a55b42")
        for s in sides:
            rod((s * 0.106, 2.674, 0.471), (0, 2.477, 0.471), 0.014, "c38a53")
        rod((0, 2.678, 0.438), (0, 2.678, 0.486), 0.113, "dc9478", 14)
        box(-1.216, 0.728, 0.709, 1.59, 0.583, 0.521, "adc0ce")
        for i in range(6):
            oval(
                -1.86 + i * 0.251,
                1.054,
                0.763,
                0.116,
                0.119,
                0.119,
                ["c65a5d", "f6c37c", cream, "924e3c", "ef8480", "99b06b"][i],
                7,
            )
        for s in sides:
            flowers(2.212 * s, -0.073, 0.747, 0.216, 0.464, 4)
    elif style in ("pharmacy", "audit"):
        box(0, h * 0.5, 0.204, w, h, 0.066, iron)
        window(0, 1.284, w - 0.613, 2.42, iron, 0.343)
        if style == "pharmacy":
            box(0, 4.713, 0.318, w, 2.456, 0.197, "292a2b")
            for s in sides:
                box(0, 4.66, 0.541, 1.941 if s == 1 else 0.741, 0.738 if s == 1 else 1.94, 0.118, "30ac52")
            box(0, 3.015, 0.519, w, 0.916, 0.522, cream)
            sign("Apotheek", -0.714, 3.021, 0.797, 2.522, 0.327, green)
        else:
            box(0, 3.655, 0.493, w, 1.591, 0.447, "89c430")
            sign("Multipharma", 0.468, 3.691, 0.727, 4.325, 0.483)
            box(0, 2.482, 0.664, 2.962, 0.584, 0.237, linen)
            sign("Audika", 0, 2.497, 0.79, 1.647, 0.291, "274177")
    else:
        for i in range(n):
            x = (i - (n - 1) * 0.5) * w / n
            window(x, 1.497, w / n * 0.718, 2.536 if i == 0 or style else 1.872, frame)
        if style:
            box(0, 3.114, 0.516, w - 0.062, 0.842, 0.537, red)
            sign(style, 0, 3.123, 0.797, w * 0.603, 0.397)
    move(first, *frame_at)
    for i in range(start, len(panes)):
        panes[i] = (panes[i], frame_at)


shop(53.63, 47.25, 44.91, 43.8, 24.49, 9.391, 4, "tempo")
shop(61.42, 50.32, 53.6, 47.31, 24.54, 6.12, 3)
shop(44.91, 43.8, 41.15, 42.26, 24.47, 3.561, 2)
shop(-34.37, 38.58, -39.96, 38.51, 25.253, 6.213, 2, "ice")
for x1, x2, h in [
    (-0.15, -4.68, 7.27),
    (-4.55, -8.86, 5.83),
    (-8.92, -13.18, 7.22),
    (-13.1, -17.58, 5.93),
    (-17.5, -21.87, 6.02),
    (-21.85, -25.8, 6.68),
    (-25.83, -30.11, 6.364),
    (-29.98, -34.65, 6.431),
]:
    shop(x1, 38.53, x2, 38.511, 24.759 - x1 * 0.015, h, 2)
shop(-6.44, -53.53, 1.08, -56.05, 23.28, 6.02, 2, "pharmacy")
shop(1.08, -56.05, 8.75, -56.48, 23.314, 4.748, 2, "audit")
shop(-13.5, -50.01, -6.44, -53.53, 23.29, 9.117, 3)
shop(8.75, -57.39, 14.4, -57.4, 23.25, 5.951, 2)
shop(14.07, -57.4, 20.44, -57.28, 23.24, 6.251, 2)
shop(20.5, -57.26, 26.61, -57.18, 23.224, 6.31, 2, "Pizza Hut")
shop(26.61, -57.08, 32.93, -56.94, 23.271, 6.096, 2)
save("Pleinwand")
for name, group in [("Ramen", panes), ("Gevelsteen", brickwork)]:
    for args, frame_at in group:
        first = len(vertices)
        box(*args)
        move(first, *frame_at)
    save(name)

# Terrace furniture and the yellow parasols by Cafe Tempo.
turned(0, -0.099, 0, [(0, 0.293), (0.17, 0.285), (0.216, 0.04), (0.78, 0.04)], lead, 10)
turned(0, 0.763, 0, [(0, 0.516), (0.068, 0.516)], oak, 24)
rod((0, 0.681, 0), (0, 2.991, 0), 0.032, zinc)
for j in range(10):
    add(
        [(0, 2.995, 0)]
        + [
            (r * cos(a * pi / 5), y, r * sin(a * pi / 5))
            for a in [j, j + 1]
            for r, y in [(0.847, 2.759), (1.777, 2.486), (1.777, 2.249)]
        ],
        [(0, 1, 4), (1, 2, 5, 4), (2, 3, 6, 5)],
        "efb715" if j % 2 else "fed22e",
    )
    a = j * pi / 5
    rod((0, 2.987, 0), (1.772 * cos(a), 2.479, 1.772 * sin(a)), 0.016, linen, 5)
    if j % 4 == 0:
        turned(
            0.326 * cos(a), 0.842, 0.326 * sin(a), [(0, 0.041), (0.139, 0.052)], cream if j == 4 else "a47721", 7
        )
for s in sides:
    box(s * 0.823, 0.46, 0, 0.444, 0.054, 0.457, green)
    for t in sides:
        for b in sides:
            rod((s * 0.823 + t * 0.174, -0.086, b * 0.176), (s * 0.823 + t * 0.174, 0.467, b * 0.176), 0.024, iron)
    for j in range(4):
        box(s * 1.047, 0.582 + j * 0.096, 0, 0.056, 0.076, 0.502, green)
save("Parasol")

# Trailing branches below the willow's crown in the street tree layer.
for i in range(151):
    a = i * 2.39
    r = rng.uniform(1.76, 3.664)
    x, z = cos(a) * r, sin(a) * r
    y = rng.uniform(6.11, 8.52) - 0.223 * r
    if i % 4 == 0:
        rod((0, 3.5 + i % 5 * 0.32, 0), (x, y, z), 0.053, "695a41", 5)
    c = rng.choice(leaves)
    for k in range(rng.randrange(16, 31)):
        t = k * 0.162
        leaf(x + 0.075 * sin(t + x), y - t, z + 0.081 * cos(t + z), k * 2.43 + a, -0.417, 0.176, c)
save("Wilg")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Woensdag.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
