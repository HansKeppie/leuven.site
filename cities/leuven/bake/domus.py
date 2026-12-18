"""Domus taproom. The green street joinery lives in leuvenTiensestraat.ts.

blender -b --factory-startup --python cities/leuven/bake/domus.py
"""

import json
import sys
from math import cos, sin, pi
from pathlib import Path
from random import Random

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from shop_elevation import begin, export

plan = json.loads((here.parents[2] / "shared/domus.json").read_text())
rng = Random(308)
oak, warm, honey, dark = "66432e", "885837", "b68950", "382824"
iron, brass, light, silver = "30282a", "c88e42", "f7cf80", "aea69c"
cream, linen, red, green = "eee0c7", "fff8e4", "943e33", "264437"
bulbs = []


def lamp(x, y, z, top):
    rod((x, y, z), (x, top, z), 0.012, iron)
    turned(x, y, z, [(0, 0.165), (0.094, 0.066), (0.18, 0.043)], brass)
    bulbs.append((x, y - 0.048, z, 0.101))


def lining():
    w, back = plan["halfWidth"], -plan["depth"]
    # The ground rises 25 cm under the rear wall. Bring the aisle up
    # to its level in two rises, leaving the terrace tables untouched.
    box(0, -0.167, (back + 0.51) / 2, 4.93, 0.334, 0.51 - back, "b78e66")
    box(plan["door"], -0.262, 0.699, 1.46, 0.226, 0.388, "8f877e")
    box(plan["door"], -0.015, 0.527, 1.29, 0.03, 0.048, "b39d72")
    box(0, 5.51, back / 2, 4.92, 0.16, -back, oak)
    box(0, 2.76, back - 0.04, 4.96, 5.54, 0.08, dark)
    # Upper wall overlooking the gallery, above the painted street fascia.
    box(0, 4.12, -0.071, 4.96, 2.79, 0.146, cream)
    for side in (-1, 1):
        box((w + 0.04) * side, 2.74, back / 2, 0.08, 5.56, -back, cream)
        for i in range(24):
            z = -0.254 - i * 0.512
            box(2.36 * side, 0.526, z, 0.085, 1.05, 0.509, oak)
            box(2.31 * side, 0.535, z, 0.032, 0.87, 0.43, warm)
            box(2.29 * side, 0.531, z, 0.019, 0.755, 0.33, oak)
        box(2.31 * side, 0.083, back / 2, 0.157, 0.163, -back, dark)
        box(2.31 * side, 1.078, back / 2, 0.17, 0.082, -back, honey)
        # Recessed display of framed hop prints, brewers' signs and portraits.
        for j in range(9 if side < 0 else 5):
            z = -1.032 - j * 1.167
            start = len(vertices)
            box(0, 0, 0, 0.88, 0.92, 0.062, dark)
            box(0, 0, 0.035, 0.797, 0.835, 0.021, brass)
            box(0, 0, 0.048, 0.76, 0.788, 0.011, cream)
            colour = [green, red, "563939"][j % 3]
            box(0, 0.055, 0.061, 0.652, 0.56, 0.01, colour)
            if j % 2:
                for a in range(7):
                    box(0.072 * (a - 3), -0.037, 0.072, 0.057, 0.198, 0.01, honey if a % 2 else warm)
                for y in (-0.11, 0.047):
                    box(0, y, 0.081, 0.514, 0.021, 0.01, brass)
                for x in (-0.105, 0, 0.105):
                    box(x, 0.155, 0.08, 0.045, 0.161, 0.009, cream)
            else:
                for t in range(3):
                    for a in (-1, 1):
                        box(
                            a * 0.079,
                            0.163 - t * 0.1,
                            0.075 + t * 0.004,
                            0.145,
                            0.083,
                            0.009,
                            honey,
                            0.54 * a,
                        )
                box(0, 0.061, 0.072, 0.012, 0.4, 0.013, cream)
            box(0, -0.28, 0.064, 0.39, 0.012, 0.009, colour)
            move(start, 2.341 * side, 1.812, z, -side * pi / 2)
    # The open green door folds inwards against the left jamb.
    x = plan["door"] - plan["opening"] + 0.026
    for z in (0.404, -0.741):
        box(x, 1.186, z, 0.097, 2.371, 0.103, green)
    for y in (0.11, 0.56, 1.97, 2.303):
        box(x, y, -0.167, 0.091, 0.093, 1.204, green)
    box(x, 0.314, -0.167, 0.074, 0.483, 1.203, green)
    box(x, 1.265, -0.167, 0.045, 1.311, 0.034, green)
    rod((x + 0.115, 0.93, -0.686), (x + 0.115, 1.245, -0.686), 0.021, brass)
    for y in (0.969, 1.214):
        box(x + 0.079, y, -0.686, 0.09, 0.026, 0.028, brass)


def dining(x, z, level=0):
    start = len(vertices)
    for i in range(5):
        box(0.211 * (i - 2), 0.751, 0, 0.209, 0.072, 1.022, rng.choice([warm, "a86838", "aa683b"]))
    for side in (-1, 1):
        box(0.428 * side, 0.659, 0, 0.064, 0.13, 0.934, oak)
        box(0, 0.661, 0.421 * side, 0.87, 0.125, 0.06, oak)
        for a in (-1, 1):
            box(0.418 * a, 0.351, side * 0.412, 0.076, 0.703, 0.076, oak)
        # Bent top rail, turned uprights and ladder back.
        box(0, 0.446, side * 0.729, 0.465, 0.054, 0.462, warm)
        for a in (-1, 1):
            box(0.194 * a, 0.218, side * 0.544, 0.046, 0.436, 0.047, dark)
            turned(
                0.194 * a,
                0,
                side * 0.927,
                [(0, 0.022), (0.725, 0.026), (0.86, 0.018), (0.92, 0.032), (0.954, 0.017)],
                oak,
                6,
            )
            box(0.193 * a, 0.192, side * 0.734, 0.027, 0.028, 0.408, oak)
            box(0.116 * a, 0.887, side * 0.928, 0.257, 0.084, 0.046, warm, -0.18 * a)
        for y in (0.265, 0.574, 0.684, 0.785):
            box(0, y, 0.925 * side, 0.398, 0.036, 0.037, oak)
        # Plate, knife, fork, folded napkin and an illustrated coaster.
        box(0, 0.792, 0.291 * side, 0.548, 0.009, 0.364, cream)
        turned(
            0,
            0.797,
            0.294 * side,
            [(0, 0.091), (0.022, 0.137), (0.028, 0.137), (0.029, 0.095)],
            linen,
            12,
        )
        for a in (-1, 1):
            box(a * 0.165, 0.803, 0.29 * side, 0.019, 0.011, 0.217, silver)
        box(0.217, 0.802, 0.303 * side, 0.073, 0.009, 0.21, red)
        turned(-0.349, 0.79, 0.142 * side, [(0, 0.056), (0.006, 0.056)], cream, 10)
        turned(-0.349, 0.796, 0.142 * side, [(0, 0.045), (0.002, 0.045)], red, 10)
    box(0.32, 0.844, 0, 0.18, 0.11, 0.092, oak)
    for i in range(3):
        turned(
            0.26 + 0.061 * i,
            0.88,
            0,
            [(0, 0.027), (0.086, 0.027), (0.11, 0.018)],
            [silver, cream, red][i],
            7,
        )
    move(start, x, level, z)


def gallery():
    box(0, 2.752, -2.943, 4.815, 0.226, 6.05, oak)
    for z in (-1.09, -2.16, -3.39, -4.65, -5.88):
        box(0, 2.526, z, 4.846, 0.251, 0.202, dark)
        box(0, 2.428, z, 4.815, 0.068, 0.207, oak)
    for x in (-1.56, 1.56):
        for z in (-2.16, -4.65):
            dining(x, z, 2.865)
            lamp(x, 2.204, z, 2.42)
    # Inlaid brick band underneath a wrought iron balustrade.
    box(-0.635, 2.68, -6.018, 3.54, 0.455, 0.153, honey)
    for i in range(26):
        box(-2.307 + i * 0.131, 2.681, -6.101, 0.106, 0.315, 0.024, oak, 0.334)
    for y in (2.444, 2.911, 3.764):
        box(-0.625, y, -6.041, 3.564, 0.092, 0.202, warm)
    for x in (-2.25, 1.083):
        box(x, 2.698, -6.022, 0.215, 5.396, 0.228, oak)
        for y in (1.059, 2.267, 2.393, 2.982, 3.796, 5.031):
            box(x, y, -6.022, 0.27, 0.078, 0.28, honey)
    for i in range(7):
        x = -2.055 + i * 0.443
        rod((x, 2.974, -6.04), (x, 3.70, -6.04), 0.019, iron)
        for side in (-1, 1):
            p = (x, 2.984, -6.04)
            for k in range(12):
                a = k * 0.52
                r = 0.105 - 0.004 * k
                q = (x + side * (0.096 - r * cos(a)), 3.386 + r * 1.73 * sin(a), -6.04)
                rod(p, q, 0.013, iron, 5)
                p = q
    # The guest route passes the closed stair on its left.
    x, z, w, d = plan["stair"]
    for i in range(16):
        h = (i + 1) * 2.865 / 16
        b = z - d / 2 + (i + 0.5) * d / 16
        box(x, h / 2, b, w, h, d / 16, oak)
        box(x, h - 0.024, b, w + 0.048, 0.048, d / 16 + 0.044, warm)
        if i % 2 == 0:
            turned(x - w / 2, h, b, [(0, 0.028), (0.48, 0.025), (0.66, 0.039), (0.87, 0.026)], dark, 6)
    for a in (-0.051, 0.051):
        rod((x - w / 2 + a, 1.032, z - d / 2), (x - w / 2 + a, 3.878, z + d / 2), 0.052, warm)
    for z in (-6.04, -7.95, -10.07, -12.1):
        box(0, 5.264, z, 4.8, 0.309, 0.231, dark)
    for i in range(12):
        box(-2.19 + i * 0.398, 5.388, -9.084, 0.09, 0.133, 6.263, oak)
    # Brass ring and paired globe shades above the open stairwell.
    rod((-0.404, 3.34, -7.96), (-0.404, 5.271, -7.96), 0.029, iron)
    for i in range(8):
        a = i * pi / 4
        x, z = -0.404 + 0.657 * cos(a), -7.96 + 0.657 * sin(a)
        rod((-0.404, 3.34, -7.96), (x, 3.181, z), 0.02, brass)
        rod((x, 3.181, z), (x, 3.378, z), 0.032, brass)
        if i % 2 == 0:
            rod((x, 3.181, z), (-0.404, 4.076, -7.96), 0.009, iron)
        bulbs.append((x, 3.452, z, 0.107))
    bulbs.append((-0.404, 3.203, -7.96, 0.171))


def counter():
    x, z, w, d = plan["bar"]
    front = z + d / 2
    box(x, 0.518, z, w, 1.036, d, dark)
    for i in range(6):
        a = x + (i - 2.5) * 0.58
        box(a, 0.536, front + 0.024, 0.522, 0.793, 0.048, warm)
        box(a, 0.536, front + 0.051, 0.447, 0.716, 0.036, oak)
        box(a, 0.536, front + 0.077, 0.368, 0.614, 0.027, warm)
    rod((x - w / 2, 0.196, front + 0.236), (x + w / 2, 0.196, front + 0.236), 0.035, brass)
    for i in range(5):
        a = x + (i - 2) * 0.815
        rod((a, 0.196, front), (a, 0.196, front + 0.236), 0.019, brass)
    box(x, 1.046, z, w + 0.14, 0.108, d + 0.224, warm)
    box(x, 1.114, z, w + 0.161, 0.031, d + 0.239, "392e2b")
    box(x, 1.092, front + 0.124, w + 0.142, 0.021, 0.022, brass)
    for a in (-1.196, 2.218):
        box(a, 1.804, z, 0.129, 1.43, 0.178, oak)
    # Backlit rows of glassware and bottles behind the draught tower.
    box(x, 1.478, -12.24, w, 2.87, 0.089, "af865b")
    for j in range(4):
        b = 1.008 + j * 0.31
        box(x, b, -12.058, w, 0.048, 0.347, warm)
        for i in range(23):
            a = x + (i - 11) * 0.143
            if j == 0 or i > 17:
                turned(
                    a,
                    b + 0.026,
                    -12.015,
                    [(0, 0.04), (0.159, 0.04), (0.181, 0.018), (0.25, 0.017)],
                    rng.choice([green, dark, oak]),
                    7,
                )
                turned(
                    a,
                    b + 0.066,
                    -12.015,
                    [(0, 0.041), (0.082, 0.041)],
                    rng.choice([cream, red, honey]),
                    7,
                )
            else:
                turned(
                    a,
                    b + 0.024,
                    -12.068,
                    [
                        (0, 0.031),
                        (0.009, 0.031),
                        (0.015, 0.009),
                        (0.079, 0.009),
                        (0.114, 0.049),
                        (0.199, 0.043),
                    ],
                    "cec6ac",
                    7,
                )
                box(a - 0.018, b + 0.17, -12.022, 0.008, 0.072, 0.005, linen)
    # Inverted glasses hang below a projecting rack.
    box(-0.056, 2.238, -11.04, 1.73, 0.094, 0.045, warm)
    for i in range(12):
        a = -0.832 + 0.141 * i
        # The flared foot rests across two rails. The stem fits between.
        for xrail in (a - 0.026, a + 0.026):
            rod((xrail, 2.234, -11.042), (xrail, 2.234, -10.492), 0.009, brass)
            rod((xrail, 2.234, -10.744), (xrail, 2.283, -10.744), 0.008, brass)
    box(x, 2.518, z, w + 0.23, 0.49, 0.332, dark)
    box(x, 2.493, z + 0.192, w + 0.23, 0.372, 0.088, oak)
    sign("DOMUS", x, 2.492, z + 0.245, 1.29, 0.21, light)
    for a in (-0.797, 1.85):
        for radius, col, off in (
            (0.245, brass, 0.237),
            (0.226, red, 0.259),
            (0.181, cream, 0.272),
            (0.151, red, 0.286),
        ):
            rod((a, 2.539, z + off), (a, 2.539, z + off + 0.018), radius, col, 18)
        sign("D", a, 2.549, z + 0.312, 0.126, 0.184, light)
    # A row of brass taps, each with a ceramic handle and a coloured medallion.
    for a in (-0.617, 0.546):
        turned(
            a,
            1.13,
            z,
            [(0, 0.107), (0.043, 0.107), (0.059, 0.066), (0.399, 0.066), (0.493, 0.096)],
            brass,
        )
    rod((-0.81, 1.566, z), (0.727, 1.566, z), 0.097, brass, 12)
    box(-0.04, 1.139, z + 0.226, 1.574, 0.017, 0.302, silver)
    for i in range(24):
        box(-0.767 + i * 0.063, 1.15, z + 0.224, 0.019, 0.008, 0.274, dark)
    for i, c in enumerate([red, green, "2c4965", "a44831", "cd852c", dark]):
        a = -0.669 + i * 0.252
        rod((a, 1.57, z), (a, 1.57, z + 0.192), 0.033, silver)
        rod((a, 1.57, z + 0.157), (a, 1.456, z + 0.201), 0.018, brass)
        rod((a, 1.57, z + 0.107), (a, 1.807, z + 0.081), 0.017, brass)
        oval(a, 1.779, z + 0.081, 0.037, 0.082, 0.037, iron, 7)
        for r, off, col in ((0.083, 0.185, light), (0.072, 0.201, c)):
            rod((a, 1.606, z + off), (a, 1.606, z + off + 0.02), r, col, 12)
        sign("D", a, 1.608, z + 0.224, 0.047, 0.067, cream)
    for a in (1.14, 1.395):
        turned(
            a,
            1.135,
            z + 0.166,
            [(0, 0.061), (0.013, 0.061), (0.027, 0.039), (0.181, 0.056)],
            "df8c24",
            12,
        )
        turned(a, 1.315, z + 0.166, [(0, 0.056), (0.029, 0.059), (0.036, 0.054)], linen, 12)
        box(a - 0.021, 1.25, z + 0.218, 0.01, 0.131, 0.009, light)
    for a in (-0.78, 1.82):
        lamp(a, 2.204, -10.241, 5.206)


def glassware():
    # Build the open lip from the inside out. Leave the mouth uncapped
    # so the view from below sees the stem and the brass rail behind it.
    profile = [
        (0.008, 0.044), (0.000, 0.044), (0.000, 0.047), (0.005, 0.047),
        (0.068, 0.053), (0.089, 0.051), (0.111, 0.039), (0.127, 0.019),
        (0.135, 0.009), (0.143, 0.006), (0.207, 0.006), (0.215, 0.009),
        (0.221, 0.029), (0.224, 0.036), (0.229, 0.036), (0.231, 0.003),
    ]
    n = 14
    faces = []
    for row in range(len(profile) - 1):
        for k in range(n):
            a = row * n + k
            b = row * n + (k + 1) % n
            faces.append((a, b, b + n, a + n))
    faces.append(tuple(range(len(profile) * n - n, len(profile) * n)))
    # Draw the farthest row first, batching all 36 glasses into one mesh.
    for j in (2, 1, 0):
        for i in range(12):
            x = -0.832 + 0.141 * i
            z = -10.576 - j * 0.181
            points = [
                (x + r * cos(2 * pi * k / n), 2.022 + y, z - r * sin(2 * pi * k / n))
                for y, r in profile for k in range(n)
            ]
            add(points, faces, "dceae9", len(faces) - 1)


begin()
lining()
for a, b in plan["tables"]:
    dining(a, b)
gallery()
counter()
move(0, 0, plan["floor"], 0)
save("Domus_Room")
for x, y, z, r in bulbs:
    oval(x, y + plan["floor"], z, r, r, r, "ffedc4", 10)
save("Domus_Led")
glassware()
move(0, 0, plan["floor"], 0)
save("Domus_Goblets")
export("Domus")
