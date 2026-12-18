"""MOK, Diestsestraat 165. Build alongside diest_coffee.py from the repository root."""

import json
import sys
from math import cos, sin, pi
from pathlib import Path
from random import Random

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from shop_elevation import begin, export

p = json.loads((here.parents[2] / "shared/mok.json").read_text())
rng = Random(165)
w, floor, depth = p["halfWidth"], p["floor"], p["depth"]
front, rear, edge, arch = p["front"], p["rear"], p["edge"], p["arch"]
ink, rubber, steel, silver = "272322", "141619", "878e90", "d2d3cd"
oak, walnut, ply, top, stone = "b88856", "784b2d", "ceac7b", "3e3734", "aba29d"
bone, ivory, white, tea = "e8dfd4", "f7f1e7", "fffaf1", "432417"
glow = []


def cup(x, y, z, full=False, c=white):
    turned(
        x,
        y,
        z,
        [(0, 0.025), (0.011, 0.028), (0.033, 0.039), (0.061, 0.041), (0.062, 0.037), (0.048, 0.036)],
        c,
        14,
    )
    turned(x, y + 0.048, z, [(0, 0.036), (0.003, 0.036)], "ad602d" if full else "b9ac9d")
    a = (x + 0.034, y + 0.017, z)
    for k in range(1, 7):
        b = (x + 0.034 + 0.026 * sin(k * pi / 6), y + 0.034 - 0.017 * cos(k * pi / 6), z)
        rod(a, b, 0.005, c, 5)
        a = b


def bent(a, b, r, c, steps):
    for k in range(1, steps + 1):
        q = b(k * pi / steps)
        rod(a, q, r, c)
        a = q


def seat(x, z, face):
    start = len(vertices)
    for s in (-1, 1):
        for t in (-1, 1):
            rod((0.196 * s, 0.018, 0.193 * t), (0.133 * s, 0.718, 0.127 * t), 0.013, ink)
        rod((0.164 * s, 0.265, -0.164), (0.164 * s, 0.265, 0.164), 0.011, ink)
    rod((-0.165, 0.265, -0.16), (0.165, 0.265, -0.16), 0.014, ink)
    turned(0, 0.708, 0, [(0, 0.18), (0.028, 0.193), (0.04, 0.18)], oak, 20)
    rod((0, 0.711, 0.157), (0, 1.027, 0.221), 0.018, ink)
    for i in range(-5, 6):
        a = i * 0.098
        n = len(vertices)
        box(0, 0.972, 0.012, 0.046, 0.138, 0.025, oak if i % 3 else "b07a4d")
        move(n, 0.426 * sin(a), 0, 0.41 * cos(a) - 0.204, a)
    box(0, 0.961, 0.183, 0.081, 0.099, 0.009, ink)
    for s in (-1, 1):
        rod((s * 0.024, 0.963, 0.173), (s * 0.024, 0.963, 0.196), 0.006, silver)
    move(start, x, 0, z, face)


def room():
    # The walls overlap the returns on the two stone piers of the shopfront.
    box(0, -0.116, (-depth + 0.496) / 2, 2 * w, 0.232, depth + 0.496, "cdc2af")
    box(0, 2.994, -depth / 2, 2 * w, 0.164, depth + 0.14, bone)
    for s in (-1, 1):
        box((w - 0.062) * s, 1.473, -depth / 2, 0.132, 3.01, depth + 0.07, ivory)
        box((w - 0.137) * s, 0.065, -depth / 2, 0.023, 0.13, depth, stone)
    box(0, 1.46, -depth + 0.071, w * 2, 3.02, 0.16, "d9d3c8")
    # Faceted arch leading into the small rear alcove.
    outline = [
        (-2.10, 1.88),
        (-1.85, 2.275),
        (-1.48, 2.49),
        (-1.11, 2.56),
        (-0.74, 2.49),
        (-0.37, 2.275),
        (-0.12, 1.88),
    ]
    for (a, y), (b, h) in zip(outline, outline[1:]):
        add(
            [(x, k, arch + t) for t in (-0.127, 0.127) for x, k in [(a, y), (b, h), (b, 2.95), (a, 2.95)]],
            [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4)],
            ivory,
        )
    box(0.994, 1.47, arch, 2.228, 2.94, 0.255, ivory)
    box(-1.114, 1.502, -depth + 0.181, 1.515, 1.746, 0.074, ply)
    box(-1.114, 1.502, -depth + 0.227, 1.455, 1.686, 0.032, "839898")
    box(-1.114, 1.797, -depth + 0.247, 1.449, 0.923, 0.012, "b8c5c6")
    box(-1.114, 0.637, -depth + 0.267, 1.61, 0.045, 0.183, walnut)
    box(1.122, 0.392, -8.785, 1.921, 0.766, 1.354, bone)
    box(1.122, 0.787, -8.785, 1.976, 0.037, 1.408, ply)
    for i in range(5):
        box(0.55 + i * 0.21, 0.827, -8.676, 0.172, 0.037, 0.251, ["31434b", "ba6644", walnut, ink, "a69b71"][i])
    # Thin timber breakfast shelf in the display window.
    box(0.562, 0.937, 0.195, 2.738, 0.057, 0.52, oak)
    for x in (-0.656, 1.778):
        box(x, 0.471, 0.152, 0.036, 0.892, 0.36, ply)
    for x in (-0.416, 0.212, 0.84, 1.468):
        seat(x, -0.34, pi)
    for x in p["stools"]:
        seat(x, rear - 0.37, 0)
    cup(0.487, 0.967, 0.199, True)
    cup(1.524, 0.967, 0.229)
    # Address on the reveal beside the open doorway.
    box(-2.093, 1.727, 0.556, 0.192, 0.16, 0.036, ink)
    sign("165", -2.093, 1.727, 0.576, 0.157, 0.069, white)


def cabinets():
    # The long workbench and two short returns, seen from opposite ends of the bar.
    box(1.731, 0.467, (front + rear) / 2, 0.713, 0.938, front - rear, stone)
    box(1.69, 0.955, (front + rear) / 2, 0.811, 0.045, front - rear, top)
    for i in range(8):
        z = front - 0.266 - i * 0.531
        box(1.359, 0.502, z, 0.044, 0.849, 0.526, bone)
        rod((1.327, 0.799, z), (1.344, 0.799, z), 0.023, walnut, 14)
    for end, side in [(front, 1), (rear, -1)]:
        z = end - side * 0.323
        box((1.31 + edge) / 2, 0.494, z, 1.31 - edge, 0.878, 0.594, bone)
        box((1.31 + edge) / 2, 0.949, z, 1.32 - edge, 0.057, 0.643, ply)
        box((1.31 + edge) / 2, 0.978, z, 1.321 - edge, 0.012, 0.644, top)
        box(edge + 0.022, 0.492, z, 0.051, 0.886, 0.619, ivory)
        for i in range(3):
            x = 0.185 + i * 0.443
            box(x, 0.494, z + side * 0.306, 0.436, 0.865, 0.026, ivory)
            rod((x, 0.797, z + side * 0.305), (x, 0.797, z + side * 0.323), 0.023, walnut, 12)
        box(0.604, 0.034, z, 1.147, 0.068, 0.502, ink)
        # Recessed pulls and plywood edges on the inward-facing drawers.
        for j in range(3):
            x = 0.182 + j * 0.443
            for y, h in ((0.391, 0.613), (0.811, 0.207)):
                box(x, y, z - side * 0.306, 0.435, h, 0.026, ivory)
                v = y + h / 2 - 0.084
                rod((x, v, z - side * 0.305), (x, v, z - side * 0.323), 0.023, walnut, 12)
    # Tablet, little card reader, pads and a cup on the pickup side.
    box(0.453, 1.004, front - 0.22, 0.21, 0.03, 0.13, ink)
    box(0.453, 1.076, front - 0.22, 0.031, 0.14, 0.054, steel)
    box(0.453, 1.161, front - 0.22, 0.275, 0.191, 0.026, rubber)
    box(0.453, 1.161, front - 0.204, 0.246, 0.158, 0.011, "84a6ac")
    for i in range(4):
        box(0.398, 1.194 - i * 0.021, front - 0.196, 0.105 - i * 0.011, 0.009, 0.006, white)
    box(0.139, 1.022, front - 0.153, 0.108, 0.077, 0.152, ink)
    box(0.139, 1.063, front - 0.153, 0.093, 0.009, 0.129, "83bbc2")
    for z in (front - 0.17, rear + 0.306):
        box(0.779, 0.993, z, 0.276, 0.014, 0.194, ply)
    cup(0.718, 0.999, rear + 0.27, True)
    # Rinsing sink, black high spout and stacked cups.
    box(1.717, 0.98, -4.786, 0.477, 0.014, 0.474, silver)
    box(1.717, 0.988, -4.786, 0.412, 0.009, 0.41, ink)
    rod((1.717, 0.98, -5.052), (1.717, 1.302, -5.052), 0.019, ink)
    bent(
        (1.717, 1.302, -5.052), lambda a: (1.717, 1.302 + 0.141 * sin(a), -4.911 - 0.141 * cos(a)), 0.018, ink, 14
    )
    rod((1.717, 1.302, -4.77), (1.717, 1.228, -4.77), 0.022, ink)
    for x in (1.483, 1.604, 1.782):
        for k in range(4):
            turned(x, 0.977 + k * 0.022, -5.217, [(0, 0.032), (0.103, 0.047), (0.106, 0.049)], ivory)


def machine():
    # Build facing +Z, then turn the groups towards the customer aisle.
    start = len(vertices)
    for x in (-0.332, 0.332):
        for z in (-0.194, 0.194):
            turned(x, 0, z, [(0, 0.035), (0.059, 0.026)], rubber)
    box(0, 0.097, 0, 0.817, 0.092, 0.567, steel)
    box(0, 0.232, -0.081, 0.834, 0.273, 0.309, rubber)
    box(0, 0.264, 0.081, 0.773, 0.244, 0.034, silver)
    box(0, 0.154, 0.172, 0.747, 0.018, 0.23, silver)
    for i in range(-16, 17):
        box(i * 0.021, 0.164, 0.174, 0.011, 0.003, 0.198, ink)
    for s in (-1, 1):
        box(0.404 * s, 0.291, -0.042, 0.05, 0.411, 0.468, steel)
        box(0.404 * s, 0.32, 0.196, 0.05, 0.328, 0.017, silver)
        box(0.429 * s, 0.394, -0.04, 0.011, 0.018, 0.447, "bf4d41")
        x = 0.176 * s
        turned(
            x,
            0.292,
            0.191,
            [(0, 0.058), (0.013, 0.072), (0.066, 0.065), (0.074, 0.042), (0.127, 0.047)],
            steel,
            18,
        )
        turned(x, 0.305, 0.191, [(0, 0.075), (0.014, 0.075)], silver)
        rod((x, 0.313, 0.207), (x + s * 0.018, 0.322, 0.316), 0.021, silver)
        rod((x + s * 0.018, 0.322, 0.316), (x + s * 0.045, 0.34, 0.463), 0.023, ink)
        for t in (-1, 1):
            rod((x, 0.301, 0.188), (x + 0.028 * t, 0.266, 0.188), 0.008, steel)
            cup(x + 0.05 * t, 0.167, 0.197, False, "c6d9d4")
        rod((0.35 * s, 0.359, 0.176), (0.36 * s, 0.229, 0.308), 0.008, silver)
        rod((0.36 * s, 0.229, 0.308), (0.316 * s, 0.151, 0.302), 0.008, silver)
        rod((s * 0.344, 0.431, 0.204), (s * 0.344, 0.431, 0.316), 0.036, ink)
    box(0, 0.431, -0.018, 0.865, 0.114, 0.514, silver)
    box(0, 0.497, -0.019, 0.872, 0.032, 0.527, steel)
    box(0, 0.514, -0.013, 0.839, 0.011, 0.489, ink)
    for x in (-0.177, 0.177):
        box(x, 0.421, 0.241, 0.179, 0.062, 0.007, ink)
        for i in range(-2, 3):
            rod((x + 0.033 * i, 0.422, 0.243), (x + 0.033 * i, 0.422, 0.256), 0.011, "ef6644", 12)
    rod((0, 0.427, 0.233), (0, 0.427, 0.258), 0.032, rubber, 16)
    rod((0, 0.427, 0.259), (0, 0.427, 0.262), 0.024, white, 16)
    box(0, 0.433, 0.266, 0.024, 0.004, 0.005, ink, 0.813)
    for i in range(-3, 4):
        for j in range(2):
            cup(i * 0.109, 0.519, 0.102 - j * 0.136)
    move(start, 1.677, 0.982, p["espresso"], -pi / 2)


def grinder(z, body):
    x = 1.65
    box(x, 0.996, z, 0.372, 0.038, 0.211, ink)
    turned(
        x + 0.033, 1.01, z, [(0, 0.083), (0.038, 0.088), (0.12, 0.068), (0.371, 0.09), (0.403, 0.114)], body, 18
    )
    turned(x + 0.033, 1.403, z, [(0, 0.12), (0.038, 0.12), (0.054, 0.103)], rubber, 18)
    turned(x + 0.033, 1.46, z, [(0, 0.043), (0.109, 0.121), (0.211, 0.13)], "644d3e", 18)
    turned(x + 0.033, 1.668, z, [(0, 0.13), (0.017, 0.131)], ink, 18)
    for i in range(35):
        a = i * 2.39
        y = 0.024 + 0.167 * rng.random()
        r = min(0.129, 0.043 + y * 0.7)
        oval(
            x + 0.034 + r * cos(a),
            1.46 + y,
            z + r * sin(a),
            0.008,
            0.005,
            0.006,
            rng.choice([tea, "6a4532", ink]),
            6,
        )
    box(1.564, 1.33, z, 0.136, 0.11, 0.14, body)
    box(1.492, 1.337, z, 0.011, 0.049, 0.097, "679295")
    rod((1.556, 1.285, z), (1.462, 1.191, z), 0.034, steel)
    box(1.482, 1.109, z, 0.134, 0.021, 0.088, silver)


def shelves():
    box(1.948, 1.891, -4.43, 0.294, 0.046, 4.105, walnut)
    box(1.797, 1.875, -4.43, 0.014, 0.078, 4.123, ink)
    for i in range(17):
        z = -2.56 - i * 0.234
        if i % 4 == 0:
            for j in range(6):
                turned(1.937, 1.916 + j * 0.014, z, [(0, 0.057), (0.016, 0.09), (0.02, 0.09)], white, 14)
        elif i % 4 == 1:
            for j in range(3):
                cup(1.927, 1.916 + j * 0.044, z)
        elif i % 4 == 2:
            box(1.935, 2.025, z, 0.088, 0.224, 0.141, ply)
            box(1.933, 2.142, z, 0.035, 0.021, 0.155, walnut)
            box(1.889, 2.028, z, 0.009, 0.094, 0.084, white)
            sign("MOK", 1.881, 2.033, z, 0.064, 0.021, ink, -pi / 2)
        else:
            turned(1.955, 1.914, z, [(0, 0.082), (0.034, 0.083), (0.085, 0.042), (0.169, 0.071)], steel, 12)
    for z in (-3.03, -4.46, -5.89):
        rod((2.036, 2.466, z), (2.106, 2.466, z), 0.055, ink, 16)
        rod((2.038, 2.466, z), (1.758, 2.466, z), 0.011, ink)
        turned(1.758, 2.352, z, [(0, 0.041), (0.117, 0.041)], ink)
        glow.append((1.758, 2.352, z, 0.031))
    for k, z in enumerate(p["lights"]):
        x = -0.82 if k != 3 else -0.44
        rod((x, 2.263, z), (x, 2.936, z), 0.006, ink, 6)
        turned(x, 2.169, z, [(0, 0.031), (0.064, 0.034), (0.108, 0.029)], ink)
        glow.append((x, 2.126, z, 0.053))
    # Thin tier of greenery in the alcove, visible through the arch.
    for i in range(3):
        z = -8.117 - 0.558 * i
        turned(0.776, 0.807, z, [(0, 0.095), (0.21, 0.141)], walnut)
        for k in range(17):
            a = k * 2.39
            y = 1.12 + rng.random() * 0.324
            x, d = 0.776 + 0.16 * cos(a), z + 0.16 * sin(a)
            rod((0.776, 1, z), (x, y, d), 0.004, "546439", 5)
            oval(x, y, d, 0.061, 0.099, 0.063, rng.choice(["415d35", "697742", "334d39"]), 7)


if __name__ == "__main__":
    begin()
    room()
    cabinets()
    machine()
    grinder(-2.774, bone)
    grinder(-4.167, ink)
    grinder(-5.693, steel)
    shelves()
    move(0, 0, floor, 0)
    save("Mok_Room")
    for x, y, z, r in glow:
        oval(x, y + floor, z, r, r * 1.17, r, "fff0bd")
    save("Mok_Led")
    export("Mok")
