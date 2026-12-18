"""Otomat, Tiensestraat 33. Dimensions in metres, local +Z faces the street."""

from math import cos, sin, pi
from random import Random
import json
from pathlib import Path
import sys

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from shop_elevation import begin, export, pane, valance

p = json.loads((here.parents[2] / "shared/otomat.json").read_text())
rng = Random(6926921)
w, depth, floor = p["halfWidth"], p["depth"], p["floor"]
steel, black, bottle, yellow = "282726", "15181b", "205142", "edaf20"
brick, green, leather, brass = "c57350", "4f7866", "644336", "b08751"
zinc, oak, ash, copper, china = "c2b9ae", "ad7048", "dba971", "c57f53", "fff4dd"
bulbs = []
glass = []


def facade():
    # Green folding panes, separate transom letters, number and striped masonry.
    d, h = p["door"], p["opening"]
    for x, b in [(-4.163, 0.58), (3.96, 0.94)]:
        box(x, 1.679, 0.053, b, 4.044, 0.378, "ddd3bb")
        for k in range(23):
            box(x, 0.123 + k * 0.166, 0.258, b - 0.017, 0.149, 0.05, "e4dcc7" if k % 2 else "d5c7ac")
    box(3.956, 1.476, 0.296, 0.834, 3.55, 0.105, steel)
    for k in range(11):
        box(3.956 + (k - 5) * 0.074, 1.549, 0.36, 0.052, 3.18, 0.039, "3b3d3f")
    for s in [-1, 1]:
        box(d + s * (h - 0.039), floor + 1.147, 0.111, 0.078, 2.294, 0.129, bottle)
    # Stack the leaf inside the right jamb. It is not a second path.
    for y in [0.066, 2.217]:
        box(d + h - 0.07, floor + y, -0.62, 0.085, 0.133, 1.40, bottle)
    for z in [0.055, -1.272]:
        box(d + h - 0.07, floor + 1.141, z, 0.084, 2.27, 0.086, bottle)
    glass.append((d + h - 0.07, floor + 1.14, -0.61, 0.02, 2.116, 1.342, "7a9a91"))
    rod((d + h - 0.148, 1.388, -1.126), (d + h - 0.148, 1.862, -1.126), 0.022, brass)
    x = (-3.889 + d - h) / 2
    span = d - h + 3.889
    glass.append(pane(x, 1.167, 2.85, span, bottle, frame=0.091, mullions=2, transom=2.103))
    box(x, 0.41, 0.059, span, 1.538, 0.224, bottle)
    for i in range(5):
        box(x, 0.59 + i * 0.104, 0.187, span - 0.075, 0.067, 0.041, "2e5747")
    for upper in [-3.883, d + h]:
        box(upper, 1.788, 0.113, 0.121, 3.58, 0.131, bottle)
    glass.append(pane(-0.195, 2.834, 3.578, 7.355, bottle, frame=0.086, mullions=5))
    for k, letter in enumerate("OTOMAT"):
        u = -0.195 + (k - 2.5) * 1.219
        sign(letter, u, 3.204, 0.226, 0.398, 0.446, "e8a34d")
    box(0, 3.649, 0.158, 8.94, 0.238, 0.48, "d7cdb5")
    # Three risers meet the uphill end of the pavement.
    for j in range(3):
        top = floor - j * 0.145
        z = 0.36 + j * 0.321
        box(d, (top - 0.098) / 2, z - 0.182, 1.64, top + 0.098, 0.365, "77746a")
        box(d, top - 0.023, z - 0.16, 1.666, 0.046, 0.335, "afa699")
    box(-4.172, 1.785, 0.313, 0.25, 0.226, 0.076, steel)
    sign("33", -4.172, 1.787, 0.357, 0.182, 0.128, china)
    # Black cloth with a short valance and folding arms.
    for k in range(12):
        start = len(vertices)
        box(0, 0, 0, 0.634, 0.047, 1.394, black if k % 3 else "1b1c20")
        for i in range(start, len(vertices)):
            a, b, c = vertices[i]
            vertices[i] = (a - 0.21 + (k - 5.5) * 0.634, b - 0.97, c + 3.395 + 0.205 * b)
    valance(-0.21, 3.265, 1.681, 7.602, 0.268, black)
    sign("O T O M A T", -3.039, 3.132, 1.692, 1.273, 0.129, china)
    sign("pizza   •   beer", -0.183, 3.125, 1.692, 1.445, 0.121, china)
    for u in (-3.81, 3.405):
        rod((u, 2.432, 0.263), (u, 3.183, 1.643), 0.022, steel)
        rod((u, 3.479, 0.299), (u, 3.189, 1.643), 0.022, steel)
    for x in [-3.27, -1.81, -0.32, 1.165, 2.67]:
        rod((x, 3.342, 0.752), (x, 3.161, 0.752), 0.054, brass)
        oval(x, 3.097, 0.752, 0.071, 0.091, 0.071, "fff2b0", 9)
    save("Otomat_Front")
    for q in glass:
        box(*q)
    save("Otomat_ShopGlass")


def shell():
    box(0, -0.353, -depth / 2, w * 2, 0.706, depth, "afa799")
    box(0, 3.049, -depth / 2, w * 2, 0.122, depth, "343336")
    for k in [-1, 1]:
        box(k * (w - 0.075), 1.497, -depth / 2, 0.15, 3.04, depth, brick)
        box(k * 4.25, 0.114, -7.5, 0.098, 0.225, 14.986, steel)
        for z in [-1.537, -4.105, -6.469]:
            u = k * 3.956
            rod((k * 4.281, 2.576, z), (u, 2.576, z), 0.015, brass)
            rod((u, 2.576, z), (u, 2.085, z), 0.012, black)
            for i in range(6):
                a = i * pi / 3
                rod(
                    (u + 0.091 * cos(a), 1.884, z + 0.091 * sin(a)),
                    (u + 0.091 * cos(a), 2.107, z + 0.091 * sin(a)),
                    0.007,
                    steel,
                    4,
                )
            bulbs.append((u, 2.012, z, 0.067))
    box(0, 1.486, -depth + 0.075, 2 * w, 3.04, 0.15, "464136")
    # Corrugated green enclosure behind the bar, with timber flooring.
    for k in [-1, 1]:
        box(k * 4.171, 1.39, -11.474, 0.167, 2.775, 7.047, green)
        for j in range(22):
            y = 0.141 + j * 0.115
            rod((k * 4.082, y, -8.011), (k * 4.082, y, -14.857), 0.061, "4f7968" if j % 2 else "668978", 7)
    for i in range(70):
        x = (i - 34.5) * 0.117
        rod((x, 2.72, -8.016), (x, 2.72, -14.952), 0.066, "8d9783" if i % 2 else "738c77", 7)
    box(0, 2.854, -8.04, 8.511, 0.342, 0.102, steel)
    for x in [-2.782, 0, 2.782]:
        box(x, 2.919, -4.03, 0.043, 0.083, 7.916, black)
        for z in [-1.24, -3.69, -5.58, -7.53]:
            rod((x, 2.914, z), (x, 2.719, z), 0.073, black)
            bulbs.append((x, 2.714, z, 0.052))
    for j in range(2):
        x = -1.342 + j * 2.821
        for z in [-8.933, -10.863, -12.315]:
            rod((x, 2.65, z), (x, 2.23, z), 0.014, black)
            turned(x, 2.188, z, [(0, 0.158), (0.133, 0.055), (0.191, 0.048)], steel, 10)
            bulbs.append((x, 2.148, z, 0.099))


def chair(x, z, a, tall=False):
    first = len(vertices)
    y = 0.732 if tall else 0.452
    if tall:
        turned(
            0,
            0.021,
            0,
            [(0, 0.06), (0.213, 0.038), (0.223, 0.047), (0.236, 0.027), (y - 0.078, 0.024), (y - 0.075, 0.149)],
            steel,
            9,
        )
        for i in range(4):
            t = pi * i / 2
            rod((0.289 * cos(t), 0.039, 0.289 * sin(t)), (0, 0.137, 0), 0.026, steel, 6)
            rod((0.289 * cos(t), 0.012, 0.289 * sin(t)), (0.289 * cos(t), 0.049, 0.289 * sin(t)), 0.03, black, 6)
        for j in range(10):
            t = j * pi / 5
            rod(
                (0.214 * cos(t), 0.24, 0.214 * sin(t)),
                (0.214 * cos(t + pi / 5), 0.24, 0.214 * sin(t + pi / 5)),
                0.014,
                steel,
                5,
            )
        for x1 in [-0.213, 0.213]:
            rod((0, 0.24, 0), (x1, 0.24, 0), 0.014, steel, 6)
    else:
        for i in [-1, 1]:
            for j in [-1, 1]:
                rod((i * 0.227, 0.01, j * 0.208), (i * 0.168, y, j * 0.152), 0.019, black, 6)
    for k in (-1, 1):
        rod((k * 0.196, y - 0.049, 0.182), (k * 0.196, y - 0.042, -0.209), 0.016, steel, 6)
        rod((k * 0.196, y - 0.042, -0.209), (k * 0.196, y + 0.252, -0.258), 0.015, steel, 6)
    box(0, y - 0.028, 0, 0.443, 0.045, 0.416, oak)
    box(0, y, 0, 0.425, 0.026, 0.407, "d39b66" if tall else leather)
    for j in [-1, 1]:
        a1 = len(vertices)
        box(0, 0, 0, 0.219, 0.163, 0.028, oak)
        for i in [-0.063, 0.073]:
            box(i, 0.006, 0.017, 0.014, 0.014, 0.01, zinc)
        move(a1, j * 0.107, y + 0.222, -0.248, -j * 0.193)
    move(first, x, 0, z, a)


def place(x, y, z, offset):
    turned(x, y, z, [(0, 0.104), (0.005, 0.134), (0.02, 0.153), (0.023, 0.132), (0.016, 0.117)], china, 12)
    box(x, y + 0.008, z + offset, 0.178, 0.009, 0.085, "ead8bd")
    for s in (-1, 1):
        box(x, y + 0.016, z + offset + s * 0.017, 0.214, 0.011, 0.014, steel)
    turned(x - 0.075, y, z - offset, [(0, 0.057), (0.007, 0.057)], "bd8b52", 9)


def table(x, z):
    turned(x, 0, z, [(0, 0.306), (0.032, 0.306), (0.069, 0.045), (0.679, 0.045), (0.697, 0.207)], steel, 9)
    box(x, 0.727, z, 1.116, 0.068, 0.813, ash)
    for k in [-1, 1]:
        place(x + k * 0.292, 0.762, z, k * 0.226)
    box(x, 0.846, z - 0.202, 0.152, 0.168, 0.104, oak)
    box(x, 0.959, z - 0.202, 0.128, 0.077, 0.082, china)


def dining():
    # Long planked counter with clipped, nearly semicircular ends.
    z = p["table"]
    for k in (-1, 1):
        for d in (-1.887, 1.887):
            box(k * 0.51, 0.494, z + d, 0.065, 0.986, 0.051, black)
        box(k * 0.51, 0.184, z, 0.058, 0.053, 3.813, black)
    for d in (-1.887, 1.887):
        box(0, 0.176, z + d, 1.018, 0.059, 0.055, black)
    for j in range(11):
        u = (j - 5) * 0.131
        box(u, 0.991, z, 0.13, 0.087, 3.902 + 2 * (0.537 - u * u) ** 0.5, "c48854" if j % 3 else "cc8e59")
    for j, d in enumerate(p["stools"]):
        for k in (-1, 1):
            chair(k * 1.036, d, k * -pi / 2, True)
            if j in (1, 3, 4):
                place(k * 0.439, 1.035, d, k * 0.228)
    for d in (-3.81, -6.214):
        menu = len(vertices)
        box(0, 0.002, 0, 0.209, 0.004, 0.293, china)
        box(0, 0.005, -0.108, 0.178, 0.002, 0.033, bottle)
        for k in range(7):
            box(-0.022, 0.005, 0.107 - 0.029 * k, 0.131 - 0.009 * (k % 3), 0.002, 0.007, leather)
            box(0.074, 0.005, 0.107 - 0.029 * k, 0.029, 0.002, 0.007, leather)
        move(menu, -0.382, 1.036, d - 0.382, 1.486 if d < -4 else 1.695)
        box(0, 1.132, d, 0.131, 0.193, 0.254, "9b6641")
        box(0, 1.248, d, 0.107, 0.116, 0.221, china)
        for k in (-1, 1):
            turned(0, 1.036, d + 0.194 * k, [(0, 0.041), (0.093, 0.043), (0.12, 0.026)], "a6592e", 7)
    for x in [-2.526, -0.312]:
        table(x, -0.78)
        for k in [-1, 1]:
            chair(x + k * 0.812, -0.816, -k * 1.53)
        rod((x, 2.96, -0.881), (x, 1.994, -0.881), 0.009, black)
        turned(x, 1.91, -0.881, [(0, 0.249), (0.023, 0.248), (0.131, 0.061), (0.205, 0.051)], "923726")
        bulbs.append((x, 1.897, -0.881, 0.071))
    for k in [-1, 1]:
        box(k * 3.732, 0.234, -11.08, 0.656, 0.468, 3.984, leather)
        box(k * 3.981, 0.766, -11.08, 0.135, 0.696, 3.984, "513831")
        for j in range(19):
            box(k * 3.894, 0.755, -9.207 - j * 0.207, 0.063, 0.648, 0.188, "704838" if j % 2 else leather)
            box(k * 3.854, 0.819, -9.207 - j * 0.207, 0.016, 0.034, 0.034, brass)
        for d in p["booths"]:
            table(k * 2.965, d)
            chair(k * 2.132, d, k * 1.54)


def pot(x, y, z):
    turned(x, y, z, [(0, 0.079), (0.183, 0.116), (0.216, 0.119)], "ac5433", 8)
    for k in range(7):
        a = k * 2.35
        u = x + 0.154 * cos(a)
        v = z + 0.158 * sin(a)
        h = y + rng.uniform(0.25, 0.462)
        rod((x, y + 0.19, z), (u, h, v), 0.006, "545c31", 4)
        oval(u, h, v, 0.062, 0.105, 0.038, rng.choice(["39582a", "638338", "789039"]), 5)


def taps():
    for k in [-1, 1]:
        box(k * 3.822, 0.477, -5.385, 0.909, 0.954, 5.171, black)
        box(k * 3.795, 0.994, -5.385, 1.012, 0.067, 5.181, zinc)
        for j in range(6):
            z = -3.254 - 0.854 * j
            box(k * 3.356, 0.497, z, 0.044, 0.866, 0.824, "373437")
            box(k * 3.325, 0.861, z, 0.034, 0.027, 0.311, zinc)
            if k < 0 and j >= 3:
                box(k * 3.322, 0.486, z, 0.032, 0.676, 0.691, "234249")
                for i in range(5):
                    for row in [0, 1]:
                        zz = z + (i - 2) * 0.132
                        box(k * 3.301, 0.286 + 0.312 * row, zz, 0.026, 0.188, 0.095, "31534c")
                        box(
                            k * 3.281,
                            0.267 + 0.312 * row,
                            zz,
                            0.015,
                            0.082,
                            0.097,
                            rng.choice(["b94938", "cf9e55", "759f9c"]),
                        )
    # Yellow bottle cooler with two glazed doors and stocked shelves.
    box(3.846, 1.13, -2.015, 0.742, 2.26, 1.461, yellow)
    for z in [-1.693, -2.344]:
        box(3.465, 1.086, z, 0.026, 1.802, 0.593, "3a4840")
        for j in range(5):
            box(3.439, 0.242 + 0.327 * j, z, 0.059, 0.022, 0.589, china)
            for i in range(4):
                zz = z - 0.209 + 0.14 * i
                turned(
                    3.42,
                    0.254 + 0.327 * j,
                    zz,
                    [(0, 0.043), (0.162, 0.044), (0.209, 0.021), (0.255, 0.02)],
                    "694426",
                    6,
                )
                turned(
                    3.42,
                    0.312 + 0.327 * j,
                    zz,
                    [(0, 0.046), (0.083, 0.046)],
                    rng.choice(["ecce83", "e28447", "eac89c"]),
                    6,
                )
        rod((3.357, 0.819, z - 0.192), (3.357, 1.35, z - 0.192), 0.017, zinc)
    # Shelves, crates and ladder to the left of the communal counter.
    for j in range(4):
        z = -1.321 - j * 1.243
        for u in (-4.221, -3.627):
            box(u, 1.394, z, 0.044, 2.788, 0.044, black)
    for j in range(3):
        h = 0.985 + j * 0.71
        box(-3.942, h, -3.18, 0.659, 0.055, 3.713, oak)
        for i in range(3):
            z = -1.886 - i * 1.244
            if (i + j) % 3 == 0:
                pot(-3.706, h + 0.028, z)
            else:
                for n in range(5):
                    box(-3.957, h + 0.066 + 0.089 * n, z, 0.543, 0.081, 0.876, "bd8549")
                    if n % 2:
                        box(-3.683, h + 0.066 + 0.089 * n, z, 0.018, 0.036, 0.275, steel)
    for k in [-1, 1]:
        rod((-3.279, 0.022, -3.093 + k * 0.297), (-3.656, 2.81, -3.093 + k * 0.297), 0.029, oak)
    for j in range(9):
        x = -3.281 - 0.044 * j
        rod((x, 0.173 + 0.31 * j, -3.39), (x, 0.173 + 0.31 * j, -2.796), 0.022, ash)
    for h in [1.476, 1.893]:
        box(4.076, h, -4.88, 0.372, 0.042, 3.825, oak)
        for j in range(14):
            z = -3.172 - 0.237 * j
            turned(
                3.998,
                h + 0.023,
                z,
                [(0, 0.057), (0.03, 0.049), (0.199, 0.069), (0.205, 0.063), (0.187, 0.055)],
                "b3aba1",
                7,
            )
    for j in range(10):
        z = -3.942 - 0.261 * j
        rod((3.494, 1.03, z), (3.494, 1.295, z), 0.034, zinc)
        rod((3.357, 1.25, z), (3.635, 1.25, z), 0.024, zinc)
        rod((3.375, 1.19, z), (3.375, 1.425, z), 0.022, steel)
        oval(3.375, 1.426, z, 0.039, 0.061, 0.039, "935731" if j % 2 else "b7a481", 6)
    # Smooth elbows at the service side. The lines pass over both
    # aisles and turn down at the table, clear of the seats.
    for j in range(5):
        d = -5.87 - j * 0.283
        x = -3.916 + j * 0.107
        end = -0.181 + j * 0.092
        h = 2.721 + (j % 2) * 0.123
        path = [(x, 1.031, d), (x, h - 0.196, d)]
        for i in range(1, 6):
            a = pi * 0.1 * i
            path.append((x + 0.196 * (1 - cos(a)), h - 0.196 + 0.196 * sin(a), d))
        path.append((end - 0.174, h, d))
        for i in range(1, 6):
            a = pi * 0.1 * i
            path.append((end - 0.174 + 0.174 * sin(a), h - 0.174 + 0.174 * cos(a), d))
        path.append((end, 1.812, d))
        for a, b in zip(path, path[1:]):
            rod(a, b, 0.048, zinc if j % 2 else copper, 10)
        rod((end, 1.789, d), (end, 1.865, d), 0.054, brass)
        bulbs.append((end, 1.78, d, 0.046))


def pizza(x, y, z):
    turned(x, y, z, [(0, 0.184), (0.013, 0.201), (0.034, 0.197), (0.042, 0.181), (0.032, 0.163)], "d89949", 19)
    turned(x, y + 0.033, z, [(0, 0.167), (0.008, 0.169)], "aa311b", 18)
    # Bubbles on the rim, pockets of melted cheese and fresh basil.
    for j in range(19):
        a = j * 2 * pi / 19
        t = rng.uniform(0.007, 0.019)
        u, v = x + 0.181 * cos(a), z + 0.181 * sin(a)
        turned(
            u,
            y + 0.038,
            v,
            [(0, t * 1.35), (0.007, t), (0.011, t * 0.56)],
            rng.choice(["c97c35", "df9e4e", "e3a456"]),
            6,
        )
        turned(u, y + 0.049, v, [(0, t * 0.53), (0.001, t * 0.54)], rng.choice(["6d3819", "93411a", "452717"]), 5)
    phase = rng.random() * pi
    for i in range(13):
        a = 2.41 * i + phase
        r = 0.136 * (i / 13) ** 0.5
        u, v = x + r * cos(a), z + r * sin(a)
        t = rng.uniform(0.018, 0.035)
        turned(u, y + 0.041, v, [(0, t * 1.2), (0.006, t * 0.82), (0.008, t * 0.31)], "ffdf9a", 8)
        oval(u - 0.009, y + 0.045, v + 0.006, t, 0.006, t * 0.74, china, 5)
    for i in range(6):
        a = i * 2.4 + phase
        leaf = len(vertices)
        oval(0, 0, 0, 0.013, 0.004, 0.024, "53742a" if i % 2 else "749239", 5)
        move(leaf, x + 0.022 * i * cos(a), y + 0.052, z + 0.022 * i * sin(a), a)


def kitchen():
    # Open pass with mise en place, pans and a two-deck oven.
    z = p["counter"]
    box(0, 0.481, z - 0.39, 5.638, 0.962, 0.78, "2a3633")
    for j in range(34):
        box((j - 16.5) * 0.164, 0.513, z, 0.131, 0.867, 0.027, green)
    box(0, 0.985, z - 0.377, 5.839, 0.09, 0.897, "aea498")
    for k in [-1, 1]:
        box(k * 2.9, 1.321, z - 0.136, 0.176, 2.642, 0.224, "44423c")
        pot(k * 2.511, 1.032, z - 0.448)
        for j in range(5):
            turned(1.919 * k, 1.033 + j * 0.023, z - 0.263, [(0, 0.131), (0.022, 0.174)], china, 10)
    for x in [-1.416, 0.143]:
        turned(x, 1.032, z - 0.324, [(0, 0.212), (0.033, 0.219)], oak, 18)
        rod((x, 1.05, z - 0.409), (x + 0.436, 1.05, z - 0.697), 0.032, oak)
        pizza(x, 1.067, z - 0.324)
    for j in range(3):
        x = 0.618 + 0.333 * j
        box(x, 1.07, z - 0.476, 0.307, 0.106, 0.346, zinc)
        box(x, 1.127, z - 0.476, 0.266, 0.013, 0.302, ["ae4925", "e4c081", "54833c"][j])
    box(0, 2.346, z - 0.152, 5.842, 0.617, 0.342, black)
    sign("P I Z Z A", 0, 2.347, z + 0.024, 1.479, 0.266, china)
    for k in [-1, 1]:
        for j in range(4):
            box(k * 1.82, 2.197 + 0.095 * j, z + 0.024, 0.837 - 0.11 * (j % 3), 0.015, 0.009, ash)
    for j in range(6):
        x = (j - 2.5) * 0.868
        turned(x, 1.918, z - 0.305, [(0, 0.135), (0.111, 0.084), (0.174, 0.049)], copper, 10)
        bulbs.append((x, 1.918, z - 0.305, 0.076))
    box(-0.851, 1.021, -14.518, 2.857, 2.041, 1.002, "6a6b69")
    for j in range(2):
        y = 0.93 + 0.6 * j
        box(-0.846, y, -13.955, 2.739, 0.542, 0.191, zinc)
        box(-0.991, y, -13.851, 2.312, 0.349, 0.041, black)
        box(-0.991, y, -13.825, 2.137, 0.223, 0.022, "ae4519")
        rod((-1.982, y - 0.206, -13.73), (-0.138, y - 0.206, -13.73), 0.023, steel)
        for k in range(2):
            cy = y + 0.11 - k * 0.21
            rod((0.366, cy, -13.911), (0.366, cy, -13.772), 0.049, steel)
            rod((0.366, cy, -13.769), (0.389 - 0.047 * k, cy + 0.03, -13.769), 0.006, china)
            box(0.229, cy, -13.846, 0.093, 0.076, 0.026, black)
            sign("287" if k else "302", 0.229, cy, -13.831, 0.081, 0.037, "ffac40")
        for k in (-1, 1):
            u = -1.06 + k * 0.91
            rod((u, y - 0.206, -13.867), (u, y - 0.206, -13.731), 0.022, steel)
    for j in range(8):
        box(-0.863, 0.21 + j * 0.043, -14.005, 2.447, 0.018, 0.052, steel)
    box(2.139, 1.102, -14.551, 2.211, 0.064, 0.992, zinc)
    for k in range(6):
        x = 1.177 + k * 0.13
        turned(
            x,
            1.134,
            -14.29,
            [(0, 0.047), (0.195, 0.058), (0.237, 0.026), (0.306, 0.02)],
            rng.choice([bottle, green, leather]),
            7,
        )
        turned(x, 1.187, -14.29, [(0, 0.055), (0.098, 0.058)], china, 7)
        turned(x, 1.44, -14.29, [(0, 0.023), (0.021, 0.022)], brass, 7)
    box(2.139, 0.548, -14.549, 2.192, 1.097, 0.967, "394743")
    for j in range(6):
        box(2.279, 1.152 + j * 0.065, -14.257, 0.461, 0.057, 0.465, "c4986b")
    for j in range(3):
        a = 1.419 + j * 0.642
        rod((a, 2.294, -14.677), (a, 1.953, -14.677), 0.032, copper)
        rod((a, 1.844, -14.705), (a, 1.844, -14.592), 0.165, copper, 16)


def interior(name):
    for i, (u, v, y) in enumerate(vertices):
        vertices[i] = (u + p["skew"] * v, v, y + floor)
    save(name)


begin()
facade()
shell()
dining()
taps()
kitchen()
pizza(0.21, 1.036, -4.752)
pizza(-0.421, 1.036, -7.161)
interior("Otomat_Room")
for x, y, z, r in bulbs:
    oval(x, y, z, r, r * 1.151, r, "ffdb92", 7)
interior("Otomat_Led")
export("Otomat")
