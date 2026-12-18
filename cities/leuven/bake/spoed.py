"""Public approach to Spoed, level 00, campus Gasthuisberg. Metres, street towards +Z."""

import json
import sys
from math import pi, cos, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, turned, move, oval, rod, save, sign, vertices
from shop_elevation import begin, export
from spoed_vehicles import ambulance, trolley
from spoed_visitors import visitors, part

plan = json.loads((here.parents[2] / "shared/spoed.json").read_text())
left, right = plan["centre"] - plan["halfWidth"], plan["centre"] + plan["halfWidth"]
pier = plan["divider"]
white, silver, blue, trim = "eef2ee", "a6b0b3", "354e5f", "435762"
green, leaf, red, yellow = "008579", "10b850", "bf2936", "f9be28"
charcoal, concrete, slab = "252b34", "abb3b4", "667578"


def finish(name):
    move(0, 0, plan["floor"], 0)
    save("Spoed_" + name)


def wall(a, b, low, high, z, depth, colour):
    box((a + b) * 0.5, (low + high) * 0.5, z, b - a, high - low, depth, colour)


def arrow(x, y, z, direction=1):
    for side in (-1, 1):
        rod((x - 0.095 * direction, y + side * 0.165, z), (x + 0.075 * direction, y, z), 0.046, white)


def ribbon(x, y, w, screens):
    # Recessed strips with a deep sill and slender sun screens.
    box(x, y, 0.143, w, 2.34, 0.055, trim)
    panes = round(w / 1.37)
    for i in range(panes):
        px = x - w * 0.5 + (i + 0.5) * w / panes
        box(px, y, 0.18, w / panes - 0.073, 2.19, 0.053, ("6287a0", "405663", "466a80", "29485c")[i % 4])
        box(px, y + 0.78, 0.223, w / panes - 0.092, 0.042, 0.039, silver)
        if screens:
            for n in range(13):
                box(px, y - 0.99 + n * 0.115, 0.237, w / panes - 0.097, 0.019, 0.031, "80939d")
    for i in range(panes + 1):
        box(x - w * 0.5 + i * w / panes, y, 0.26, 0.084, 2.37, 0.246, white)
    for edge in (-1, 1):
        box(x, y + edge * 1.193, 0.22, w + 0.16, 0.075, 0.31, silver)


def facade():
    # The long wall ends at the small dogleg of the actual tile.
    a, b = -55.95, 8.13
    wall(a, -6.69, -1.5, 3.54, 0.02, 0.17, white)
    wall(2.33, b, -1.5, 3.54, 0.02, 0.17, white)
    wall(a, b, 3.54, 16.67, 0.02, 0.17, white)
    wall(a, b, 16.58, 16.71, 0.075, 0.29, silver)
    for i in range(1, 32):
        y = i * 0.514
        for lo, hi in [(a, -6.69), (2.33, b)] if y < 3.54 else [(a, b)]:
            wall(lo, hi, y, y + 0.009, 0.108, 0.008, "c7d0cf")
    for x in range(-55, 9, 3):
        low = 3.54 if -7 < x < 3 else 0.03
        box(x, (16.59 + low) / 2, 0.108, 0.018, 16.59 - low, 0.013, "c1caca")
    # Split lanes. Low clearance strip, recessed return and green central pier.
    for x in [-6.74, 2.38]:
        box(x, 1.21, -0.37, 0.26, 4.91, 1.09, silver)
    box(pier, 1.58, -1.15, 0.59, 3.96, 2.68, leaf)
    box(pier, 0.16, 0.22, 0.71, 0.32, 0.28, trim)
    box(-4.51, 3.85, 0.161, 0.64, 0.64, 0.08, white)
    oval(-4.51, 3.85, 0.227, 0.28, 0.28, 0.037, red, 20)
    box(-4.51, 3.85, 0.27, 0.39, 0.093, 0.017, white)
    for i in range(21):
        box(0.05 + (i - 10) * 0.19, 3.49, 0.262, 0.19, 0.28, 0.105, white if i % 2 else red)
    for x in [-1.4, 1.54]:
        rod((x, 3.72, 0.13), (x, 3.26, 0.352), 0.016, charcoal)
    box(0.05, 3.188, 0.351, 3.66, 0.102, 0.107, white)
    for i in range(9):
        box(0.05 + (i - 4) * 0.398, 3.188, 0.351, 0.205, 0.107, 0.116, red)
    box(0.03, 3.683, 0.338, 1.39, 0.33, 0.13, charcoal)
    sign("2,60 m", 0.03, 3.686, 0.411, 0.921, 0.218, white)
    # Double-sided directional sign hung out from the wall above the approach.
    for z in [0.63, 2.96]:
        rod((5.59, 5.23, 0.12), (5.59, 5.23, z + 0.09), 0.056, trim)
        rod((5.59, 5.23, z), (5.59, 4.96, z), 0.035, trim)
    box(5.59, 4.51, 1.79, 0.179, 0.997, 2.984, white)
    for s in (-1, 1):
        start = len(vertices)
        box(0, 0, 0, 2.918, 0.922, 0.038, green)
        sign("Spoed", -0.34, 0, 0.027, 1.72, 0.55, white)
        for u in [0.805, 1.12]:
            arrow(u, 0, 0.046, s)
        move(start, 5.59 + s * 0.099, 4.51, 1.79, s * pi / 2)
    box(4.65, 2.44, 0.197, 3.55, 0.986, 0.127, green)
    sign("Spoed", 4.91, 2.46, 0.27, 2.13, 0.554, white)
    arrow(3.41, 2.44, 0.31, -1)
    arrow(3.72, 2.44, 0.31, -1)
    box(pier, 2.25, 0.236, 0.253, 0.66, 0.033, white)
    box(pier, 2.25, 0.24, 0.46, 0.206, 0.036, white)
    finish("Front")


def bay():
    depth = 12.8
    box(plan["centre"], -0.117, -depth / 2, 15.1, 0.234, depth + 0.08, slab)
    box(0.165, -0.23, 0.26, 4.17, 0.46, 0.46, slab)
    box(plan["centre"], 3.61, -depth / 2, 15.1, 0.24, depth, concrete)
    for x in [left, right]:
        box(x, 1.74, -depth / 2, 0.207, 3.54, depth, white)
        box(x, 1.03, -depth / 2, 0.217, 0.34, depth, green)
        box(x, 0.34, -depth / 2, 0.245, 0.21, depth, trim)
    for z in [-2.26, -5.27, -8.28, -11.29]:
        box(plan["centre"], 3.32, z, 15.1, 0.35, 0.29, concrete)
        for x in [-7.64, -0.25, 2.77]:
            box(x, 3.081, z, 1.81, 0.131, 0.32, trim)
    for x in [-8.21, 3.55]:
        for y in [2.91, 3.023]:
            rod((x, y, -0.185), (x, y, -12.56), 0.042, red if y > 3 else trim)
    box(pier, 1.71, -7.45, 0.56, 3.44, 0.58, leaf)
    for x in [pier - 0.23, pier + 0.23]:
        for i in range(7):
            box(x, 0.14 * i + 0.081, -7.133, 0.118, 0.139, 0.058, yellow if i % 2 else charcoal)
    # Bay markings and the pedestrian path on the right.
    for x in [-9.36, -6.58, -3.8, 1.67]:
        box(x, 0.008, -6.7, 0.085, 0.014, 8.48, "ede9d3")
    for x in [-8, -5.22]:
        box(x, 0.009, -10.93, 2.79, 0.018, 0.08, white)
    for i in range(10):
        box(2.07, 0.009, -2.14 - i * 0.901, 0.44, 0.017, 0.19, white)
    for z in [-2.42, -6.18, -9.41]:
        box(0.03, 0.009, z, 0.112, 0.018, 1.13, white)
        for x in [-0.27, 0.27]:
            rod((0, 0.012, z - 0.57), (x, 0.012, z - 0.154), 0.046, white)
    # Non-slip strip at the start of the right-hand lane.
    for i in range(23):
        box(-1.59 + 0.145 * i, 0.01, 0.355, 0.072, 0.018, 0.187, charcoal)

    # Herestraat climbs across the portals. Ease the exit lane upwards
    # inside the covered bay and tuck both aprons into the surveyed hill.
    def apron(a, b, near, far, intercept):
        def height(x):
            return intercept - 0.16 * x

        for i in range(16):
            u, v = a + (b - a) * i / 16, a + (b - a) * (i + 1) / 16
            add(
                [(u, 0, near), (v, 0, near), (v, height(v), far), (u, height(u), far)],
                [(0, 3, 2), (0, 2, 1)],
                slab,
            )
        for edge in (a, b):
            add(
                [(edge, 0, near), (edge, height(edge), far), (edge, -0.61, far), (edge, -0.61, near)],
                [(0, 1, 2), (0, 2, 3)],
                slab,
            )
        for x in [a + 0.137, b - 0.137]:
            rod((x, 0.018, near), (x, height(x) + 0.018, far), 0.032, white)

    apron(-6.66, -2.49, -3.20, 0.32, -0.28)
    apron(-1.92, 2.25, 0.49, 1.85, 0.055)
    for x in [-4.85, -4.29]:
        rod((-4.57, 0.316, -0.97), (x, 0.252 - 0.084 * (x + 4.57), -1.49), 0.047, white)
    rod((-4.57, 0.316, -0.97), (-4.57, 0.139, -2.36), 0.055, white)
    finish("Room")


def entrance():
    wall(left, -1.57, 0, 3.55, -12.69, 0.195, white)
    wall(1.57, right, 0, 3.55, -12.69, 0.195, white)
    wall(-1.57, 1.57, 2.52, 3.55, -12.69, 0.195, white)
    for x in [-7.97, -4.01, 3.45]:
        box(x, 1.27, -12.557, 2.66, 2.55, 0.107, "8c9ea2")
        for i in range(11):
            box(x, 0.12 + 0.213 * i, -12.494, 2.61, 0.045, 0.009, concrete)
    for s in [-1, 1]:
        box(1.57 * s, 1.27, -12.64, 0.077, 2.54, 0.35, trim)
    box(0, 2.836, -12.53, 3.381, 0.648, 0.42, green)
    sign("Spoed", 0, 2.834, -12.31, 1.79, 0.372, white)
    box(0, 2.52, -12.41, 0.32, 0.11, 0.21, charcoal)
    box(0, 2.52, -12.294, 0.037, 0.023, 0.02, leaf)
    box(0, 0.009, -12.58, 3.07, 0.018, 0.38, silver)
    finish("Entry")
    for s, name in [(-1, "West"), (1, "East")]:
        x = s * 0.775
        for u in [-0.748, 0.748]:
            box(x + u, 1.27, -12.39, 0.054, 2.49, 0.082, trim)
        for y in [0.11, 2.45]:
            box(x, y, -12.39, 1.511, 0.13, 0.076, silver)
        box(x, 1.193, -12.39, 1.51, 0.157, 0.04, green)
        for u in [-0.54, -0.27, 0, 0.27, 0.54]:
            box(x + u, 1.345, -12.39, 0.141, 0.032, 0.04, white)
        finish(name + "_Lobby")
        box(x, 1.27, -12.39, 1.457, 2.32, 0.014, "a8e4ed")
        finish(name + "_Screen")


orange, azure, wood, cream = "e57325", "86bfd7", "cb9768", "fff5e0"


def seats(x, z, angle, n):
    start = len(vertices)
    span = (n - 1) * 0.674
    box(0, 0.316, 0, span + 0.389, 0.083, 0.08, trim)
    for t in [-1, 1]:
        a = t * span * 0.458
        rod((a, 0.04, 0), (a, 0.32, 0), 0.041, silver)
        box(a, 0.046, 0, 0.064, 0.043, 0.6, trim)
    for i in range(n):
        u = i * 0.674 - span * 0.5
        col = orange if i != 1 else "ef993c"
        # Curved polypropylene shell on a shared aluminium beam.
        seat = [
            (0.243, 0.412, 0.23),
            (0.186, 0.469, 0.251),
            (-0.082, 0.418, 0.247),
            (-0.18, 0.451, 0.236),
            (-0.22, 0.557, 0.228),
            (-0.278, 0.826, 0.227),
            (-0.299, 0.887, 0.197),
        ]
        points = []
        for d, h, w in seat:
            for a in [-1, 0, 1]:
                points.append((u + a * w, h + 0.041 * a * a, d))
        faces = []
        for t in range(len(seat) - 1):
            for a in (0, 1):
                k = t * 3 + a
                faces.append((k, k + 1, k + 4, k + 3))
        add(points, faces, col, len(faces))
        for side in (-1, 1):
            a = u + side * 0.153
            rod((a, 0.32, 0), (a, 0.425, -0.086), 0.021, trim)
        a = u - 0.313
        rod((a, 0.315, 0), (a, 0.617, 0.033), 0.021, silver)
        box(a, 0.628, 0.038, 0.057, 0.032, 0.363, trim)
    move(start, x, 0, z, angle)


def kids():
    # Reading nook and a bead maze on a child-height table.
    box(-8.1, 0.015, -15.27, 2.93, 0.023, 3.37, "418b9c")
    box(-8.1, 0.475, -13.117, 2.64, 0.94, 0.421, wood)
    for i in range(2):
        box(-8.1, 0.225 + i * 0.432, -13.338, 2.46, 0.33, 0.041, trim)
        for n in range(17):
            box(
                -9.236 + n * 0.141,
                0.204 + 0.433 * i,
                -13.394,
                0.131,
                0.206 + 0.035 * ((n + 2 * i) % 3),
                0.15,
                [yellow, green, cream, red, azure][(n + 3 * i) % 5],
            )
            box(-9.236 + n * 0.141, 0.2 + 0.433 * i, -13.473, 0.077, 0.023, 0.007, cream)
    # A paper town with pitched roofs, clouds and a sun on the recess wall.
    start = len(vertices)
    box(0, 1.31, 0, 2.38, 1.26, 0.033, "b9e2f5")
    oval(0.686, 1.677, 0.022, 0.142, 0.142, 0.016, yellow, 18)
    for x, y in [(-0.713, 1.657), (-0.143, 1.498)]:
        for i in [-1, 0, 1]:
            oval(x + 0.114 * i, y + 0.048 * (1 - i * i), 0.027, 0.12, 0.064, 0.013, white)
    for i, col in enumerate([green, red, orange, azure, green, red, wood]):
        x = (i - 3) * 0.332
        y = 0.983 + 0.067 * ((2 * i) % 4)
        wall(x - 0.15, x + 0.15, 0.68, y, 0.027, 0.02, col)
        add([(x - 0.161, y, 0.04), (x + 0.161, y, 0.04), (x, y + 0.175, 0.04)], [(0, 1, 2)], trim)
        for j in [-1, 1]:
            box(x + 0.067 * j, y - 0.081, 0.043, 0.063, 0.078, 0.012, cream)
        box(x, 0.76, 0.043, 0.068, 0.16, 0.012, blue)
    move(start, -9.699, 0, -15.73, pi / 2)
    x, z = -8.075, -15.17
    turned(
        x,
        0,
        z,
        [(0.03, 0.29), (0.056, 0.311), (0.09, 0.084), (0.446, 0.084), (0.462, 0.51), (0.50, 0.51)],
        cream,
        24,
    )
    for a, d, col in [(-0.93, 0, orange), (0.9, 0.26, yellow), (-0.04, -0.94, azure)]:
        turned(x + a, 0, z + d, [(0.03, 0.196), (0.296, 0.22), (0.324, 0.19)], col)
    for i, col in enumerate((orange, green, azure)):
        d = z - 0.117 + 0.117 * i
        for k in range(11):
            a = pi * k / 10
            here = (x + 0.323 * cos(a), 0.512 + (0.207 + 0.061 * i) * sin(a), d)
            if k:
                rod(prev, here, 0.012, col)
            if 1 <= k <= 3 or k == i + 6:
                oval(*here, 0.042, 0.042, 0.043, [orange, green, azure, yellow][(i + k) % 4], 8)
            prev = here
    sign("Kinderen", -8, 1.584, -12.81, 1.63, 0.244, green, pi)


def staff(x, z):
    # Seated employee in teal scrubs at the lowered check-in counter.
    skin, teal = "c98c6c", "14847f"
    start = len(vertices)
    box(0, 0.454, -0.014, 0.455, 0.09, 0.43, trim)
    box(0, 0.737, -0.213, 0.449, 0.526, 0.086, trim)
    rod((0, 0.042, 0), (0, 0.445, 0), 0.059, charcoal)
    for s in [-1, 1]:
        rod((s * 0.115, 0.54, 0.028), (s * 0.124, 0.502, 0.396), 0.088, blue)
        rod((s * 0.124, 0.50, 0.397), (s * 0.111, 0.093, 0.379), 0.062, blue)
        oval(s * 0.111, 0.066, 0.427, 0.07, 0.061, 0.123, white)
    loft(
        [
            (0, 0.489, 0.03, 0.179, 0.119),
            (0, 0.781, 0.028, 0.147, 0.108),
            (0, 0.956, 0.028, 0.201, 0.117),
            (0, 1.012, 0.03, 0.083, 0.085),
        ],
        teal,
    )
    rod((0, 0.951, 0.046), (0, 1.106, 0.054), 0.057, skin)
    for s in [-1, 1]:
        rod((s * 0.066, 0.982, 0.12), (0, 0.884, 0.143), 0.009, cream)
        rod((s * 0.16, 0.917, 0.029), (s * 0.21, 0.781, 0.082), 0.067, teal)
        rod((s * 0.21, 0.78, 0.08), (s * 0.138, 0.81, 0.324), 0.037, skin)
        oval(s * 0.13, 0.812, 0.35, 0.041, 0.025, 0.062, skin)
    box(0.113, 0.878, 0.14, 0.069, 0.043, 0.008, white)
    move(start, x, 0, z)


def receptionist():
    skin, hair = "c98c6c", "472e26"
    oval(0, 1.155, 0.054, 0.096, 0.134, 0.103, skin, 16)
    oval(0, 1.214, 0.019, 0.106, 0.101, 0.112, hair)
    oval(0.018, 1.245, -0.077, 0.06, 0.073, 0.065, hair)
    for s in [-1, 1]:
        oval(s * 0.037, 1.164, 0.148, 0.009, 0.007, 0.006, charcoal, 8)
        oval(s * 0.093, 1.143, 0.051, 0.016, 0.029, 0.019, skin, 8)
    oval(0, 1.14, 0.155, 0.014, 0.021, 0.015, skin)
    oval(0, 1.107, 0.145, 0.024, 0.004, 0.005, "8d4c43")
    move(0, 0, -1.05, -0.05)
    part("StaffHead", -0.859, plan["floor"] + 1.05, -20.011)


def desk():
    for x, w, h in [(-1.06, 1.88, 0.77), (1.2, 2.62, 1.015)]:
        box(x, h / 2, -19.35, w, h, 0.784, wood)
        box(x, h, -19.35, w + 0.059, 0.063, 0.906, cream)
        box(x, 0.063, -18.938, w, 0.124, 0.049, trim)
        for i in range(int(w / 0.052)):
            box(
                x - w / 2 + 0.033 + 0.052 * i,
                h / 2 + 0.048,
                -18.935,
                0.035,
                h - 0.156,
                0.047,
                "e1b580" if i % 4 else "d6aa7c",
            )
    box(1.14, 0.69, -18.892, 2.181, 0.419, 0.056, green)
    sign("Onthaal", 1.14, 0.696, -18.855, 1.45, 0.239, white)
    for x, h in [(-1.604, 0.798), (0.46, 1.041)]:
        box(x, h + 0.014, -19.445, 0.332, 0.027, 0.207, trim)
        box(x, h + 0.133, -19.462, 0.061, 0.226, 0.083, trim)
        box(x, h + 0.292, -19.462, 0.513, 0.333, 0.053, charcoal)
        box(x, h + 0.292, -19.421, 0.21, 0.115, 0.033, blue)
    box(-0.895, 0.805, -19.65, 0.42, 0.015, 0.151, trim)
    for i in range(3):
        box(-1.15, 0.823 + 0.032 * i, -19.154, 0.186, 0.031, 0.194, [azure, cream, green][i])
    # Glass partitions between the staff stations.
    for x in [-0.074, 2.435]:
        box(x, 1.388, -19.343, 0.041, 0.767, 0.807, azure)
        box(x, 1.389, -18.932, 0.047, 0.764, 0.046, silver)
    for x in [-1.12, 1.15]:
        box(x, 2.5, -19.02, 2.0, 0.38, 0.096, green)
        sign("Inschrijvingen" if x < 0 else "Informatie", x, 2.51, -18.959, 1.5 if x < 0 else 1.09, 0.185, white)
        for side in [-0.86, 0.86]:
            rod((x + side, 2.67, -19.02), (x + side, 3.239, -19.02), 0.013, trim)
    for i in range(6):
        x = -1.582 + i * 0.675
        box(x, 0.535, -21.96, 0.663, 1.07, 0.48, white)
        box(x + 0.25, 0.827, -21.698, 0.022, 0.158, 0.036, trim)
    box(0.08, 1.091, -21.941, 4.087, 0.052, 0.552, wood)
    box(0.08, 1.862, -22.189, 4.145, 1.46, 0.071, azure)
    sign("Spoed", 0.08, 1.958, -22.116, 1.43, 0.347, white)


def lobby():
    z = -17.57
    box(plan["centre"], -0.09, z, 15.1, 0.18, 9.94, "aeb9bd")
    box(plan["centre"], 3.31, z, 15.1, 0.2, 9.89, white)
    box(plan["centre"], 1.62, -22.378, 15.1, 3.24, 0.2, white)
    for a in [left, right]:
        box(a, 1.604, z, 0.223, 3.21, 9.95, white)
        box(a, 0.06, z, 0.276, 0.12, 9.95, trim)
        for d in [-14.04, -17.481, -20.921]:
            box(a, 1.619, d, 0.316, 3.238, 0.703, azure)
    for i in range(16):
        d = -12.89 - i * 0.601
        box(plan["centre"], 3.2, d, 14.96, 0.017, 0.013, concrete)
        box(plan["centre"], 0.001, d, 14.96, 0.002, 0.005, "99a5a9")
    for i in range(13):
        x = -9.57 + i * 1.206
        box(x, 3.197, z, 0.017, 0.012, 9.73, concrete)
        box(x, 0.001, z, 0.005, 0.002, 9.73, "99a5a9")
    for x in [-8.32, -4.55, 3.833]:
        box(x, 1.607, -22.194, 2.41, 3.2, 0.181, azure if x < -7 else "ef9e3b")
        box(x, 1.15, -22.067, 1.629, 2.301, 0.102, silver)
        for s in [-1, 1]:
            box(x + s * 0.392, 1.137, -21.991, 0.761, 2.227, 0.079, white)
            box(x + s * 0.39, 1.491, -21.941, 0.176, 0.779, 0.034, blue)
            box(x + s * 0.38, 1.01, -21.91, 0.713, 0.082, 0.043, silver)
    sign("Kinderen", -8.32, 2.594, -22.083, 1.37, 0.213, white)
    sign("Wachtzaal", -4.55, 2.594, -22.083, 1.42, 0.214, blue)
    sign("Personeel", 3.833, 2.594, -22.083, 1.514, 0.214, blue)
    box(0, 0.013, -13.567, 3.17, 0.022, 1.61, trim)
    for i in range(26):
        box(0, 0.028, -12.807 - 0.06 * i, 3.07, 0.009, 0.018, slab)
    box(0, 2.816, -12.849, 2.883, 0.482, 0.149, green)
    sign("Uitgang", 0, 2.824, -12.941, 1.242, 0.251, white, pi)
    seats(4.361, -16.31, -pi / 2, 7)
    # Direction board above the side row, matching the overhead desk signs.
    start = len(vertices)
    box(0, 1.973, 0, 2.41, 0.63, 0.043, green)
    sign("Wachtzaal", -0.21, 1.968, 0.029, 1.638, 0.241, white)
    arrow(0.901, 1.974, 0.035)
    move(start, 4.994, 0, -15.754, -pi / 2)
    kids()
    desk()
    finish("Lobby")


def lights():
    for z in [-2.26, -5.27, -8.28, -11.29]:
        for x in [-7.64, -0.25, 2.77]:
            box(x, 3.002, z, 1.734, 0.043, 0.271, "e1f8ff")
    box(0.02, 3.007, -1.132, 1.82, 0.33, 0.109, green)
    sign("Spoed", 0.02, 3.007, -1.069, 1.127, 0.211, white)
    for x in [-8.076, -4.425, -0.87, 2.733]:
        for d in [-14.45, -16.852, -19.255, -21.658]:
            box(x, 3.185, d, 1.153, 0.037, 0.532, "fff8e9")
    finish("Led")


def repeated(name, positions):
    # Blender emits linked copies as one EXT_mesh_gpu_instancing batch.
    finish(name + "_Template")
    source = bpy.data.objects["Spoed_" + name + "_Template"]
    group = bpy.data.objects.new("Spoed_" + name, None)
    bpy.context.collection.objects.link(group)
    for i, (x, y, z) in enumerate(positions):
        obj = source
        if i:
            obj = source.copy()
            bpy.context.collection.objects.link(obj)
        obj.parent = group
        obj.location = x, -z, y


begin()
facade()
bay()
entrance()
lobby()
lights()
bays = [-50.6, -40.3, -30, -19.7, -9.4, 0.75]
ribbon(0, 0, 8.54, True)
repeated("Slats_Front", [(x, 5.47, 0) for x in bays])
ribbon(0, 0, 5.41, False)
repeated("Windows_Front", [(x, y, 0) for y in [9.43, 13.43] for x in bays])
seats(-4.53, 0, pi, 4)
repeated("Seats_Lobby", [(0, 0, d) for d in plan["rows"]])
export("Spoed", instances=True)

begin()
staff(-0.859, -20.061)
finish("Staff_Visitor")
receptionist()
visitors(plan)
export("SpoedVisitors")

begin()
for i, x in enumerate(plan["ambulances"]):
    ambulance(x, plan["vehicleDepth"], i == 1, str(21 + i))
    finish("Unit" + str(i + 1) + "_Fleet")
trolley(*plan["trolley"])
finish("Trolley_Fleet")
export("SpoedFleet")
