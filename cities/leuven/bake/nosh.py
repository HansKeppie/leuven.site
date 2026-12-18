"""Nosh, Naamsestraat 14. Run in Blender from the repository root."""

import json
import sys
from pathlib import Path
from math import cos, sin, pi
from random import Random

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from shop_elevation import begin, export, pane

p = json.loads((here.parents[2] / "shared/nosh.json").read_text())
rng = Random(2872290)
w, depth, floor = p["halfWidth"], p["depth"], p["floor"]
steel, navy, coal, porcelain = "2b2525", "1d404a", "242428", "f5ebd7"
wood, oak, brick, brass = "c28a57", "b7825c", "c77650", "bb8346"
bulbs = []
glass = []


def street():
    # The grey service door at the north end is separate from the glazed entry.
    d, h = p["door"], p["opening"]
    for x, b in [(-4.81, 0.53), (3.386, 0.793), (4.937, 0.276)]:
        box(x, 1.35, 0.04, b, 3.54, 0.477, coal)
    box(4.291, 1.389, 0.01, 1.034, 3.07, 0.15, "47474a")
    box(4.596, 1.045, 0.132, 0.029, 0.354, 0.065, "808082")
    box(3.399, 1.53, 0.306, 0.205, 0.211, 0.051, coal)
    sign("14", 3.399, 1.53, 0.339, 0.128, 0.088, porcelain)
    for x, z in [(-4.567, d - h), (d + h, 3.015)]:
        glass.append(pane((x + z) / 2, 0.023, 2.921, z - x, navy, z=0.132, frame=0.084, mullions=2, transom=2.312))
        box((x + z) / 2, -0.146, 0.146, z - x, 0.355, 0.389, coal)
        for i in range(3):
            box(x + (i + 0.5) * (z - x) / 3, 1.778, 0.187, (z - x) / 3 - 0.09, 0.013, 0.019, "938774")
    glass.append(pane(d, 2.296, 2.924, 2 * h, navy, z=0.134, frame=0.082, mullions=0))
    for k in (-1, 1):
        box(d + k * (h - 0.039), 1.145, 0.134, 0.078, 2.29, 0.142, navy)
    # Leaf swung in to the right, with a brass handle and hinge plates.
    for y in (0.072, 2.224):
        box(d + h - 0.084, y, -0.502, 0.076, 0.109, 1.285, navy)
    for z in (0.094, -1.092):
        box(d + h - 0.084, 1.145, z, 0.077, 2.28, 0.108, navy)
    glass.append((d + h - 0.084, 1.14, -0.502, 0.026, 2.089, 1.088, "a4b8b2"))
    for y in (0.454, 1.893):
        rod((d + h - 0.12, y, 0.086), (d + h - 0.12, y + 0.118, 0.086), 0.023, navy)
    box(d + h - 0.203, 1.079, -1.086, 0.16, 0.034, 0.027, brass)
    box(d + h - 0.281, 1.079, -1.013, 0.028, 0.034, 0.162, brass)
    box(d, -0.129, 0.223, 1.435, 0.258, 0.49, "858182")
    box(0, 3.324, 0.077, 2 * w, 0.85, 0.523, coal)
    box(-0.741, 3.538, 0.526, 8.558, 0.139, 1.01, "17181d")
    for x in (-4.78, 3.29):
        rod((x, 3.022, 0.302), (x, 3.485, 0.984), 0.031, steel)
    box(-0.741, 3.424, 1.023, 8.564, 0.295, 0.052, "212227")
    sign("BAGELS & PANCAKES", -0.741, 3.435, 1.056, 2.165, 0.154, porcelain)
    for x in (-4.238, 2.716):
        sign("NOSH", x, 3.427, 1.056, 0.859, 0.193, porcelain)
    # Small tables against the windows. The boards and chairs stay on
    # either side of the walking line rather than in the sloped crossing.
    for x in (-3.82, -2.494, 0.764, 2.162):
        # Level surfaces with a shorter uphill leg. The street drops
        # 29 mm per metre along the line of the shop window.
        ground = -0.20 - 0.0288 * x
        box(x, ground + 0.737, 0.692, 0.613, 0.047, 0.546, "58585a")
        turned(x, ground - 0.032, 0.692, [(0, 0.207), (0.044, 0.211), (0.056, 0.05), (0.761, 0.051)], "464649", 9)
        for k in (-1, 1):
            u = x + 0.471 * k
            box(u, ground + 0.455, 0.691, 0.322, 0.042, 0.355, wood)
            for s in (-0.143, 0.143):
                rod(
                    (u - 0.159 * k, ground + 0.459, 0.691 + s),
                    (u + 0.159 * k, ground - 0.039, 0.691 + s),
                    0.013,
                    steel,
                    5,
                )
                rod(
                    (u + 0.172 * k, ground + 0.791, 0.691 + s),
                    (u - 0.16 * k, ground - 0.039, 0.691 + s),
                    0.013,
                    steel,
                    5,
                )
            box(u + 0.148 * k, ground + 0.733, 0.691, 0.034, 0.133, 0.352, wood)
    move(0, 0, floor, 0)
    save("Nosh_Front")
    for g in glass:
        box(*g)
    move(0, 0, floor, 0)
    save("Nosh_ShopGlass")


def seating(x, z, a, wire):
    i = len(vertices)
    for s in (-1, 1):
        for t in (-1, 1):
            rod((0.204 * s, 0, 0.203 * t), (0.16 * s, 0.447, 0.142 * t), 0.013, steel, 6)
    if wire:
        turned(0, 0.433, 0, [(0, 0.204), (0.046, 0.22)], wood, 10)
        for n in range(7):
            theta = n * 0.413 - 1.239
            rod(
                (0.195 * sin(theta), 0.47, -0.195 * cos(theta)),
                (0.23 * sin(theta), 0.786, -0.23 * cos(theta)),
                0.014,
                steel,
                6,
            )
            if n:
                rod(
                    (0.23 * sin(theta - 0.413), 0.781, -0.23 * cos(theta - 0.413)),
                    (0.23 * sin(theta), 0.781, -0.23 * cos(theta)),
                    0.023,
                    wood,
                    7,
                )
    else:
        box(0, 0.451, 0, 0.412, 0.035, 0.406, wood)
        for s in (-1, 1):
            rod((s * 0.134, 0.442, -0.162), (s * 0.134, 0.808, -0.215), 0.015, "776758", 6)
        box(0, 0.752, -0.228, 0.414, 0.157, 0.028, wood)
        for s in (-1, 1):
            box(s * 0.134, 0.747, -0.211, 0.022, 0.021, 0.011, steel)
    move(i, x, 0, z, a)


def table(x, z, b=0.752, l=0.787):
    box(x, 0.75, z, b, 0.061, l, "cda17d")
    box(x, 0.708, z, b - 0.066, 0.028, l - 0.069, oak)
    turned(x, 0.006, z, [(0, 0.278), (0.034, 0.256), (0.063, 0.043), (0.667, 0.04), (0.699, 0.192)], steel, 10)
    # A teal or amber votive and a steel shaker.
    u = x + 0.093
    turned(u, 0.78, z - 0.213, [(0, 0.057), (0.09, 0.055), (0.11, 0.06)], rng.choice(["449793", "d69236"]), 9)
    bulbs.append((u, 0.889, z - 0.213, 0.042))
    turned(u - 0.142, 0.78, z - 0.183, [(0, 0.028), (0.073, 0.028), (0.085, 0.021)], "a89a87", 7)


def dining():
    for k in (-1, 1):
        box(k * 4.64, 0.226, -6.199, 0.603, 0.451, 10.986, "754932")
        box(k * 4.614, 0.476, -6.199, 0.618, 0.061, 10.986, oak)
        box(k * 4.899, 0.788, -6.199, 0.091, 0.59, 10.986, wood)
        for i, z in enumerate(p["tables"]):
            table(3.932 * k, z)
            seating(k * 3.189, z + rng.uniform(-0.127, 0.112), k * 1.52, i in (2, 4, 5))
    # One shared table in the window, with bent spindle backs.
    table(0.68, -2.923, 0.925, 1.857)
    for k in (-1, 1):
        for z in (-2.462, -3.381):
            seating(0.68 + k * 0.726, z, -k * 1.56, True)


def flowers(x, y, z):
    turned(x, y, z, [(0, 0.073), (0.151, 0.091), (0.224, 0.055)], "37565c", 9)
    for i in range(8):
        u, w = x + 0.139 * sin(i * 2.39), z + 0.146 * cos(i * 2.39)
        h = y + rng.uniform(0.396, 0.56)
        rod((x, y + 0.217, z), (u, h, w), 0.006, "5c6e2a", 5)
        for t in range(5):
            rod(
                (u, h, w),
                (u + 0.046 * cos(t * 1.257), h + 0.027, w + 0.046 * sin(t * 1.257)),
                0.022,
                ["ebaa2e", "c7482e", "ffb950"][i % 3],
                5,
            )
        oval(u, h + 0.025, w, 0.025, 0.02, 0.025, "52291f", 6)


def booth():
    z = p["pay"]
    # Glazed enclosure with a small pitched roof. Each pane has a steel
    # channel, a different amber tint and a lit centre in the room shader.
    for k in (-1, 1):
        for j in range(5):
            t = z - j * 0.655
            box(k * 1.017, 1.28, t, 0.045, 2.56, 0.044, steel)
            if j < 4:
                box(k * 1.017, 0.482, t - 0.327, 0.025, 0.964, 0.624, navy)
                for y, h, c in [(1.31, 0.628, "968074"), (1.946, 0.625, "b69768"), (2.367, 0.189, "efb55d")]:
                    box(k * 1.017, y, t - 0.327, 0.019, h, 0.628, c)
        for y in (0.976, 1.638, 2.253, 2.489):
            box(k * 1.017, y, z - 1.316, 0.056, 0.031, 2.673, steel)
        roof = k * 0.544
        box(roof, 2.712, z - 1.31, 1.223, 0.022, 2.788, "d5ac71", -k * 0.438)
        for j in (0, 2, 4):
            box(roof, 2.712, z - j * 0.655, 1.256, 0.055, 0.052, steel, -k * 0.438)
        for end in (z, z - 2.62):
            box(k * 0.733, 1.237, end, 0.552, 2.478, 0.033, "b88d55" if k < 0 else "beaa88")
            box(k * 0.438, 1.237, end, 0.037, 2.478, 0.052, steel)
            box(k * 0.733, 1.285, end, 0.554, 0.044, 0.062, steel)
            box(0, 2.476, end, 2.03, 0.026, 0.057, steel)
            add([(-1.017, 2.486, end), (1.017, 2.486, end), (0, 2.947, end)], [(0, 1, 2)], "efbc6a")
    box(0, 2.476, z - 1.306, 0.917, 0.029, 2.573, "edbb57")
    box(0, 1.247, z - 2.62, 0.873, 2.494, 0.069, navy)
    box(-0.344, 0.496, z + 0.055, 1.246, 0.992, 0.636, navy)
    box(-0.344, 1.023, z + 0.05, 1.321, 0.058, 0.711, wood)
    box(-0.23, 1.089, z + 0.132, 0.229, 0.071, 0.241, steel)
    box(-0.23, 1.13, z + 0.132, 0.157, 0.021, 0.086, "7c9fa2")
    box(-0.738, 2.012, z + 0.059, 0.574, 0.435, 0.048, porcelain)
    for word, y in [("Please", 2.089), ("Pay here!", 1.95)]:
        sign(word, -0.738, y, z + 0.089, 0.431, 0.091, "ae3f2a")
    flowers(-0.746, 1.046, z + 0.161)
    for x in (-0.602, 0.67):
        box(x, 0.59, z - 2.898, 0.634, 1.18, 0.412, "994e31")
        box(x, 1.192, z - 2.898, 0.668, 0.036, 0.44, oak)
        for n in range(3):
            turned(x + 0.17 * (n - 1), 1.211, z - 2.926, [(0, 0.069), (0.128, 0.073), (0.144, 0.07)], porcelain, 9)
    for t in (-0.82, -2.16):
        bulbs.append((0, 2.309, z + t, 0.082))


def bagel(x, y, z, poppy=False):
    # A browned torus, a real opening and individual sesame seeds.
    pts = []
    n, m = 18, 8
    for i in range(n):
        a = i * 2 * pi / n
        for j in range(m):
            b = j * 2 * pi / m
            r = 0.055 + 0.031 * cos(b)
            pts.append((x + r * cos(a), y + 0.029 * sin(b), z - r * sin(a)))

    def v(i, j):
        return (i % n) * m + j % m

    for j in range(m):
        add(
            pts,
            [(v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)) for i in range(n)],
            "8f4223"
            if poppy
            else ["bc6b29", "d5893c", "dc9548", "ac5827", "b4632c", "d69b58", "d48b44", "b96425"][j],
            n,
        )
    for i in range(13):
        a = i * 2.4
        r = rng.uniform(0.04, 0.068)
        u, t = x + r * cos(a), z - r * sin(a)
        rod((u, y + 0.027, t), (u + 0.006, y + 0.029, t + 0.002), 0.0025, "211c2c" if poppy else "f4deb1", 4)


def breakfast(x, z):
    turned(x, 0.782, z, [(0, 0.092), (0.024, 0.149), (0.032, 0.15), (0.022, 0.115)], porcelain, 18)
    for i in range(4):
        turned(x, 0.809 + i * 0.021, z, [(0, 0.088), (0.009, 0.091), (0.02, 0.086)], "c68036", 15)
    for i in range(6):
        oval(
            x + 0.052 * sin(i * 2.4),
            0.894,
            z + 0.048 * cos(i * 2.4),
            0.018,
            0.017,
            0.02,
            "be3730" if i % 2 else "4c3859",
            7,
        )


def counter():
    z = p["counter"]
    box(-0.59, 0.523, z - 0.453, 6.973, 1.046, 0.906, "4c4344")
    box(-0.59, 1.051, z - 0.453, 7.049, 0.081, 0.982, steel)
    for i in range(13):
        x = -3.668 + i * 0.514
        for j in range(2):
            box(x, 0.296 + j * 0.449, z + 0.014, 0.119, 0.621, 0.022, "786a61", (-1) ** i * 0.973)
    for i in range(8):
        x = -2.937 + i * 0.406
        turned(x, 1.093, z - 0.22, [(0, 0.184), (0.039, 0.191)], wood, 10)
        for k in (-1, 1):
            bagel(x + 0.086 * k, 1.164, z - 0.203, k > 0)
    for x in (-3.421, 0.348):
        for t in (-0.42, -0.036):
            box(x, 1.316, z + t, 0.034, 0.479, 0.03, brass)
    box(-1.536, 1.556, z - 0.198, 3.862, 0.035, 0.489, brass)
    for i in range(5):
        bulbs.append((-3.033 + i * 0.724, 1.541, z - 0.038, 0.036))
    box(-1.537, 1.985, z - 0.467, 2.67, 0.445, 0.024, navy)
    sign("FRESH BAGELS", -1.537, 1.987, z - 0.446, 1.781, 0.186, porcelain)
    for x in (-2.634, -0.441):
        rod((x, 2.194, z - 0.473), (x, 3.406, z - 0.473), 0.009, steel)
    for i in range(3):
        x = 1.008 + i * 0.417
        turned(x, 1.083, z - 0.343, [(0, 0.109), (0.365, 0.104), (0.369, 0.111), (0.397, 0.106)], "a6aea5", 11)
    flowers(2.621, 1.089, z - 0.416)
    box(-1.46, 0.501, -15.126, 6.59, 1, 0.953, navy)
    for h in (1.096, 1.721, 2.305):
        box(-1.46, h, -15.558, 6.59, 0.032, 0.483, wood)
        for j in range(17):
            x = -4.357 + j * 0.351
            turned(
                x,
                h + 0.022,
                -15.461,
                [(0, 0.114), (0.213, 0.116), (0.252, 0.091)],
                rng.choice([porcelain, wood, "a19076", "6e9998"]),
                8,
            )
    box(3.21, 1.418, -15.627, 2.264, 2.834, 0.238, "767779")
    for h in (0.774, 1.49, 2.206):
        box(3.21, h, -15.464, 2.15, 0.648, 0.201, "28272a")
        box(3.21, h + 0.186, -15.291, 2.01, 0.036, 0.16, "acabad")
    for a in range(5):
        x = -3.34 + a * 1.417
        rod((x, 3.406, z + 0.356), (x, 2.448, z + 0.356), 0.012, steel)
        turned(x, 2.425, z + 0.356, [(0, 0.208), (0.141, 0.094), (0.237, 0.055)], steel, 12)
        bulbs.append((x, 2.416, z + 0.356, 0.098))


def shell():
    box(0, -0.196, -depth / 2, w * 2, 0.392, depth, "d5c7ae")
    box(0, 3.396, -depth / 2, w * 2, 0.125, depth, "92857a")
    box(0, 1.674, -depth + 0.075, w * 2, 3.46, 0.136, brick)
    for k in (-1, 1):
        box(k * (w - 0.087), 1.68, -depth / 2, 0.171, 3.45, depth, "9c9b8d" if k < 0 else brick)
        box(k * (w - 0.168), 1.692, -7.11, 0.032, 1.133, 6.176, "a5a095" if k < 0 else brick)
        for t in (1.84, 4.52, 7.2, 9.88):
            z = -t
            rod((k * 4.841, 2.426, z), (k * 4.364, 2.426, z), 0.014, brass)
            rod((k * 4.365, 2.426, z), (k * 4.365, 2.295, z), 0.017, steel)
            bulbs.append((k * 4.365, 2.247, z, 0.089))
        rod((k * 4.874, 2.426, -1.03), (k * 4.874, 2.426, -10.835), 0.016, brass)
    for h in (1.094, 2.273):
        box(-4.867, h, -7.11, 0.039, 0.037, 6.213, navy)
    for z in (-4.026, -10.193):
        box(-4.867, 1.685, z, 0.039, 1.18, 0.041, navy)
    # Porthole and shelves on the brick side.
    rod((4.806, 1.825, -8.351), (4.919, 1.825, -8.351), 0.664, steel, 28)
    rod((4.79, 1.825, -8.351), (4.806, 1.825, -8.351), 0.581, "506063", 28)
    for z in (-2.46, -6.221):
        for j in range(2):
            h = 1.546 + j * 0.461
            box(4.786, h, z - 0.323 * j, 0.213, 0.033, 1.136, steel)
            for k in (-1, 1):
                u = z - 0.323 * j + k * 0.379
                rod((4.667, h, u), (4.907, h - 0.263, u), 0.012, steel)
                turned(4.772, h + 0.02, u, [(0, 0.078), (0.126, 0.096), (0.148, 0.089)], wood, 8)
                for i in range(6):
                    rod(
                        (4.772, h + 0.155, u),
                        (4.806 - 0.194 * rng.random(), h + rng.uniform(0.211, 0.38), u + 0.149 * sin(i * 1.94)),
                        0.024,
                        "66823a",
                        5,
                    )
    for z in (-6.756, -11.786):
        box(0, 3.136, z, w * 2, 0.445, 0.299, "9b8778")
    for x in (-3.82, -1.93, 0.038, 1.975, 3.876):
        rod((x, 3.231, -0.083), (x, 3.231, -11.893), 0.014, brass)
        for j in range(8):
            z = -0.751 - j * 1.445
            turned(x, 3.136, z, [(0, 0.034), (0.108, 0.047)], steel, 7)
            bulbs.append((x, 3.066, z, 0.056))
    for j in range(4):
        for z, l in [(-1.681, 2.674), (-4.825, 2.817), (-9.174, 3.949)]:
            box(-2.906 + j * 1.925, 3.233, z, 1.432, 0.087, l, "e3d8c8")


# In Blender coordinates +Y points down the aisle. Preserve the street
# line while skewing the long walls to fit the mapped party walls.
def finish_room(name):
    for i, (u, v, y) in enumerate(vertices):
        vertices[i] = (u + p["skew"] * v, v, y + floor)
    save(name)


def worktop():
    # Keep the cut faces circular on the angled counter. The lid rests
    # beside the bottom half until the cook wraps the order.
    z = p["counter"] - 0.229

    def part(name):
        move(0, 0.625 - p["skew"] * z, 1.109 + floor, z)
        save("Nosh_Bagel" + name + "_Room")

    box(0.625, 1.1, z, 0.464, 0.018, 0.28, oak)
    for k in (-1, 1):
        for i in range(2):
            box(0.625, 1.1091, z + k * (0.116 + 0.009 * i), 0.443, 0.0008, 0.004, navy)
    finish_room("Nosh_BagelBoard_Room")

    def ring(x, y, r, profile, n=36):
        for (r0, h0, c), (r1, h1, _) in zip(profile, profile[1:]):
            verts = []
            for j in range(n):
                theta = 2 * pi * j / n
                radius = r * (1 + 0.024 * cos(theta * 3) + 0.011 * sin(theta * 7))
                for d, h in ((r0, h0), (r1, h1)):
                    verts.append((x + (radius + d) * cos(theta), y + h, -(radius + d) * sin(theta)))
            add(verts, [(i, (i + 2) % (2 * n), (i + 3) % (2 * n), i + 1) for i in range(0, n * 2, 2)], c, n)

    x = -0.098
    for dark, name in [(False, "Sesame"), (True, "Poppy")]:
        crust = "823818" if dark else "bc6025"
        toast = "a65728" if dark else "d68637"
        ring(
            x,
            0,
            0.055,
            [
                (0.014, 0, crust),
                (0.026, 0.007, toast),
                (0.031, 0.017, crust),
                (0.031, 0.029, "ffdc99"),
                (-0.031, 0.029, toast),
                (-0.029, 0.013, crust),
                (-0.014, 0, crust),
            ],
        )
        ring(
            -x,
            0,
            0.055,
            [
                (0.030, 0, crust),
                (0.032, 0.009, toast),
                (0.027, 0.021, crust),
                (0.017, 0.029, toast),
                (-0.014, 0.03, crust),
                (-0.028, 0.018, toast),
                (-0.03, 0, crust),
            ],
        )
        speck = Random(87)
        for i in range(58):
            a = i * 2.399
            r = speck.uniform(0.042, 0.069)
            u, v = r * cos(a), r * sin(a)
            rod(
                (-x + u, 0.030, v),
                (-x + u + 0.005 * sin(3 * a), 0.031, v + 0.005 * cos(3 * a)),
                0.0018,
                "222339" if dark else "fff4c6",
                5,
            )
            if i % 2 == 0:
                rod((x + u, 0.029, v), (x + u, 0.0296, v), speck.uniform(0.0006, 0.0023), "e3b46d", 5)
        part(name)

    for name, c, edge in [("Cheese", "fff4df", "e7cda2"), ("Avocado", "b7d641", "79a127")]:
        ring(
            x,
            0.029,
            0.056,
            [
                (0.03, 0, edge),
                (0.032, 0.006, c),
                (0.026, 0.012, c),
                (0.015, 0.009, edge),
                (0.011, 0.011, c),
                (-0.008, 0.01, c),
                (-0.022, 0.013, edge),
                (-0.028, 0.006, edge),
                (-0.028, 0, edge),
            ],
        )
        for i in range(15):
            a = i * 2.4
            u, v = x + 0.057 * cos(a), 0.057 * sin(a)
            rod((u, 0.04, v), (u + 0.004, 0.042, v - 0.006), 0.0014, "446e33" if name == "Cheese" else "47882d", 4)
        part(name)

    for name, peel, flesh, juice, seed in [
        ("Tomato", "b62a1e", "ef4733", "f9783f", "ffbf67"),
        ("Cucumber", "346234", "c9e672", "9cc14c", "fff0ac"),
    ]:
        for i in range(5):
            a = i * pi * 0.4 + 0.24
            u, v = x + 0.053 * cos(a), 0.053 * sin(a)
            y = 0.042 + 0.0007 * i
            turned(u, y, v, [(0, 0.033), (0.008, 0.033)], peel, 20)
            turned(u, y + 0.0081, v, [(0, 0.030), (0.0006, 0.030)], flesh, 20)
            for k in range(3):
                b = a + 2 * pi * k / 3
                t, s = u + 0.016 * cos(b), v + 0.016 * sin(b)
                turned(t, y + 0.0088, s, [(0, 0.009), (0.00045, 0.009)], juice, 8)
                for side in (-1, 1):
                    end = (t + side * 0.004 * cos(b), y + 0.0094, s + side * 0.004 * sin(b))
                    rod(end, (end[0] + sin(b) * 0.003, y + 0.0095, end[2] - cos(b) * 0.003), 0.0018, seed, 4)
        part(name)

    # A paper sleeve with folded ends, a teal band and a round seal.
    box(0, 0.0015, 0, 0.405, 0.002, 0.233, "efdcb9")
    box(0, 0.046, 0, 0.191, 0.092, 0.183, "eee0bb")
    for k in (-1, 1):
        add(
            [
                (k * 0.095, 0.003, 0.091),
                (k * 0.095, 0.091, 0.091),
                (k * 0.106, 0.047, 0.003),
                (k * 0.095, 0.091, -0.091),
                (k * 0.095, 0.003, -0.091),
            ],
            [(0, 1, 2), (2, 3, 4)],
            "c5986b",
        )
        add([(k * 0.095, 0.092, 0.09), (k * 0.106, 0.045, 0), (k * 0.095, 0.092, -0.09)], [(0, 1, 2)], "fff4de")
    box(0, 0.046, 0, 0.062, 0.093, 0.185, navy)
    turned(0, 0.093, 0, [(0, 0.041), (0.002, 0.041)], "db7637", 28)
    ring(0, 0.095, 0.023, [(0.004, 0, "ffe2a5"), (0.004, 0.001, "ffe2a5"), (-0.004, 0.001, "ffe2a5")], 24)
    part("Wrapped")


begin()
street()
shell()
dining()
booth()
counter()
breakfast(0.621, -2.841)
breakfast(-3.914, -3.446)
bagel(-3.937, 0.822, -1.724)
bagel(3.91, 0.822, -5.144)
finish_room("Nosh_Room")
worktop()
for x, y, z, r in bulbs:
    oval(x, y, z, r, r * 1.087, r, "ffe6a5", 7)
finish_room("Nosh_Led")
export("Nosh")
