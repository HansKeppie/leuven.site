"""Bar Stan at the meeting of Frans Nensstraat and Constantin Meunierstraat."""

import json
import sys
from pathlib import Path
from math import atan2, cos, sin, pi, hypot
from random import Random

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from shop_elevation import begin, export

p = json.loads((here.parents[2] / "shared/stan.json").read_text())
front = p["front"]
left, a, b, right = front
depth = p["depth"]
edge = front + [
    (right[0] - p["taper"] * (depth + right[1]), -depth),
    (left[0] + p["taper"] * (depth + left[1]), -depth),
]
rng = Random(72)
cream, slate, black = "f0e2c9", "87888a", "28242a"
concrete, birch, edgewood, metal = "b4aa9d", "e7ba7e", "94542d", "9c9285"
ink, brick, ochre = "242327", "ad5b3e", "d3ac69"
lamps = []


def finish(kind):
    move(0, 0, p["floor"], 0)
    save("Stan_" + kind)


def prism(y, h, c):
    n = len(edge)
    points = [(x, t, z) for t in (y, y + h) for x, z in edge]
    faces = [list(range(n - 1, -1, -1)), list(range(n, n * 2))]
    faces.extend((j, i, i + n, j + n) for i in range(n) for j in [(i + 1) % n])
    add(points, faces, c)


def bay(start, end, draw):
    x, z = start
    u, d = end
    k = len(vertices)
    draw(hypot(u - x, d - z))
    move(k, (u + x) * 0.5, 0, (d + z) * 0.5, atan2(z - d, u - x))


def window(w):
    # Recess the panes behind the limestone jambs and a bluestone apron.
    box(0, 0.154, 0, w, 0.738, 0.24, slate)
    box(0, 0.534, 0, w, 0.067, 0.305, "595653")
    box(0, 3.226, 0.009, w, 0.247, 0.25, cream)
    for x in (-w / 2 + 0.088, w / 2 - 0.088):
        box(x, 1.54, 0, 0.197, 3.67, 0.31, cream)
    for y in (0.607, 2.52, 3.088):
        box(0, y, -0.007, w - 0.29, 0.088, 0.158, black)
    panes = 2 if w < 4 else 3
    for i in range(panes + 1):
        box((w - 0.426) * (i / panes - 0.5), 1.837, 0, 0.085, 2.536, 0.142, black)
    for x in [-w * 0.5 + 0.226, w * 0.5 - 0.226]:
        box(x, 1.83, -0.081, 0.031, 2.51, 0.02, metal)


def street():
    for start, end in ((left, a), (b, right)):
        bay(start, end, window)
    box(0, -0.116, 0.038, 2.287, 0.231, 0.4, slate)
    box(0, -0.016, 0.214, 1.275, 0.033, 0.075, metal)
    box(0, 3.22, 0.006, 2.305, 0.24, 0.286, cream)
    for x in (-1.09, 1.09):
        box(x, 1.55, 0, 0.21, 3.53, 0.39, cream)
        box(x, 1.868, 0.203, 0.096, 0.187, 0.055, metal)
        oval(x, 1.802, 0.252, 0.071, 0.089, 0.065, "f7d8ad", 7)
    for x in (-0.964, -0.68, 0.68, 0.964):
        box(x, 1.56, 0, 0.082, 3.12, 0.148, black)
    for y in (2.43, 3.093):
        box(0, y, 0, 1.958, 0.113, 0.154, black)
    for x in (-0.826, 0.826):
        box(x, 0.082, 0, 0.342, 0.167, 0.134, black)
    # Open leaf, steel pull and kick plate lie against the right jamb.
    for z in (-0.071, -1.167):
        box(0.688, 1.19, z, 0.069, 2.38, 0.096, black)
    for y in (0.102, 2.319):
        box(0.688, y, -0.621, 0.072, 0.15, 1.175, black)
    rod((0.58, 0.81, -1.107), (0.58, 1.25, -1.107), 0.018, metal)
    for y in (0.841, 1.221):
        box(0.623, y, -1.108, 0.109, 0.032, 0.029, metal)
    sign("BAR STAN", 0, 2.424, 0.082, 1.08, 0.089, "fff2de")
    box(0.197, 3.63, 0.133, 1.545, 0.24, 0.065, "1d477b")
    sign("Constantin Meunierstraat", 0.197, 3.636, 0.169, 1.425, 0.102, "fdf9f4")
    finish("Front")
    for start, end in ((left, a), (b, right)):
        bay(start, end, lambda w: box(0, 1.844, 0, w - 0.37, 2.442, 0.012, "b8d5d9"))
    for x in (-0.82, 0.82):
        box(x, 1.231, 0, 0.302, 2.4, 0.01, "bad0d4")
    box(0, 2.767, 0, 1.887, 0.559, 0.01, "bad0d4")
    box(0.687, 1.221, -0.613, 0.012, 2.153, 1.123, "b7cfc9")
    finish("ShopGlass")


def upper():
    # Two horizontal rows of dark casements between golden brick spandrels.
    prism(3.313, 6.18, ochre)
    finish("Brick")
    for start, end in zip(front, front[1:]):

        def trim(w):
            for y in (3.319, 6.446, 9.487):
                box(0, y, 0.034, w + 0.073, 0.115, 0.248, cream)
            for y in (4.651, 7.79):
                box(0, y, 0.042, w - 0.09, 1.798, 0.178, black)
                box(0, y - 0.908, 0.083, w + 0.014, 0.057, 0.234, "494248")
                for i in range(1, round(w) + 1):
                    box(
                        (i - 0.5 - round(w) / 2) * (w - 0.114) / round(w),
                        y,
                        0.119,
                        (w - 0.114) / round(w) - 0.041,
                        1.691,
                        0.048,
                        rng.choice(["52616b", "867e71", "55616b"]),
                    )

        bay(start, end, trim)
    finish("FrontTrim")
    prism(9.504, 0.078, "4f4742")
    finish("Roof")


def room():
    prism(-0.175, 0.175, "c4bbac")
    prism(3.182, 0.14, "efe6d6")
    # Beyond the second table the shared party wall tapers more
    # sharply than the outside corner in the simplified street tile.
    bay(edge[5], left, lambda w: box(0, 1.602, -0.155, w + 0.059, 3.281, 0.249, cream))
    bay(edge[4], edge[5], lambda w: box(0, 1.602, 0, w + 0.124, 3.281, 0.177, brick))

    def gallery(w):
        box(0, 1.602, 0, w + 0.124, 3.281, 0.177, brick)
        box(0, 0.067, -0.104, w - 0.032, 0.133, 0.036, "533524")
        for i in range(4):
            x = 0.83 + (i % 2) * 0.478
            y = 1.644 + 0.487 * (i // 2)
            box(x, y, -0.132, 0.374, 0.39, 0.072, ink)
            box(x, y, -0.174, 0.328, 0.347, 0.018, "f6edd5")
            c = ["3a525c", "ae5f34", "8a813c", "683e43"][i]
            for k in (-1, 1):
                oval(x + k * 0.039, y + 0.017, -0.186, 0.042, 0.083 - 0.017 * k, 0.003, c, 7)
            oval(x, y - 0.025, -0.191, 0.06, 0.044, 0.003, "d7ad64", 7)
        for i in range(3):
            x = -1.876 + 0.574 * i
            box(x, 1.827, -0.106, 0.446, 0.641, 0.022, ["e9c47b", "82b9b8", "f1d7b6"][i])
            oval(x + 0.034, 1.91, -0.127, 0.129, 0.129, 0.012, ["b74524", "26545b", "c18b26"][i], 13)
            for k in range(4):
                box(x - 0.022 * k, 1.732 - 0.039 * k, -0.142, 0.318 - 0.039 * k, 0.018, 0.006, ink)

    bay(right, edge[4], gallery)
    plant(4.708, 0, -5.015, 1.367)
    box(-0.13, 3.014, -4.24, 6.52, 0.371, 0.305, "eadfcb")
    box(0.36, 1.564, -4.723, 0.491, 3.23, 0.522, "999181")
    # Brick reveals and four little prints beside the back bar.
    for i in range(4):
        x = 0.073 + 0.555 * (i % 2)
        y = 1.625 + 0.521 * (i // 2)
        box(x, y, -7.816, 0.428, 0.442, 0.064, ink)
        box(x, y, -7.776, 0.38, 0.394, 0.021, "f9ead7")
        oval(x, y, -7.757, 0.105, 0.104, 0.016, ["ae643c", "345e70", "98783c", "43684e"][i], 6)
    for z in (-2.32, -5.61):
        box(0.12, 3.116, z, 6.29, 0.046, 0.039, ink)


def pendant(x, z, y, r, tint):
    rod((x, 3.14, z), (x, y + 0.107, z), 0.008, ink, 6)
    turned(x, y, z, [(0.012, r), (0.051, r * 0.883), (0.248, r * 0.44), (0.271, r * 0.395)], tint, 14)
    turned(x, y, z, [(-0.002, r * 0.964), (0.011, r)], "fff0ae")
    lamps.append((x, y - 0.008, z, r))


def plant(x, y, z, h):
    turned(x, y, z, [(0, 0.15 * h), (0.303 * h, 0.188 * h), (0.354 * h, 0.192 * h)], "936249", 9)
    for i in range(11):
        t = i * 2.39
        v = h * (0.123 + 0.217 * (i % 3) * 0.51)
        y0 = y + h * 0.324
        tip = y + h * (1.12 - 0.154 * (i % 4))
        mid = x + v * cos(t) * 0.67, z + v * sin(t) * 0.67
        points = [
            (x, y0, z),
            (mid[0] + 0.057 * h * sin(t), tip - 0.129 * h, mid[1] - 0.057 * h * cos(t)),
            (mid[0], tip - 0.058 * h, mid[1]),
            (mid[0] - 0.061 * h * sin(t), tip - 0.129 * h, mid[1] + 0.061 * h * cos(t)),
            (x + v * cos(t), tip, z + v * sin(t)),
        ]
        add(
            points,
            [(0, 1, 2), (2, 1, 4), (2, 4, 3), (0, 2, 3)],
            rng.choice(["6e853b", "566535", "384c2d", "48683a"]),
        )


def cup(x, y, z, c):
    turned(x, y, z, [(0, 0.047), (0.014, 0.093), (0.021, 0.091)], c, 12)
    turned(x, y + 0.017, z, [(0, 0.036), (0.061, 0.062), (0.073, 0.061)], c, 12)
    turned(x, y + 0.09, z, [(0.001, 0.055), (0.002, 0.055)], "834026", 12)
    oval(x - 0.004, y + 0.093, z, 0.033, 0.002, 0.025, "fbd9a1", 8)
    rod((x + 0.05, y + 0.078, z), (x + 0.09, y + 0.064, z), 0.008, c, 6)
    rod((x + 0.09, y + 0.064, z), (x + 0.047, y + 0.034, z), 0.008, c, 6)


def table(x, z, yaw, i):
    base = len(vertices)
    for t in (-1, 1):
        for s in (-1, 1):
            rod((t * 0.39, 0.024, s * 0.269), (t * 0.32, 0.728, s * 0.223), 0.019, ink, 6)
            rod((t * 0.47, 0.019, s * 0.217), (t * 0.519, 0.458, s * 0.162), 0.012, metal, 6)
            rod((t * 0.831, 0.019, s * 0.217), (t * 0.774, 0.793, s * 0.177), 0.012, metal, 6)
            rod((t * 0.519, 0.433, s * 0.165), (t * 0.805, 0.433, s * 0.165), 0.014, metal, 6)
        c = ["873d24", "494541", "ad673a", "562c21"][(i + t + 1) % 4]
        box(0.629 * t, 0.455, 0, 0.373, 0.031, 0.405, c)
        box(0.809 * t, 0.742, 0, 0.031, 0.196, 0.411, c, t * 0.108)
    box(0, 0.733, 0, 0.932, 0.039, 0.709, edgewood)
    box(0, 0.756, 0, 0.936, 0.013, 0.712, "9eb7a1" if i != 1 else "f5e1c4")
    cup(-0.226, 0.763, -0.036, ["812a25", "efe6d2", "345944", "385668"][i])
    if i % 2:
        plant(0.254, 0.763, 0.145, 0.286)
    else:
        turned(0.16, 0.763, 0.117, [(0, 0.148), (0.026, 0.154)], cream, 16)
        for k in range(5):
            oval(
                0.154 + (k - 2) * 0.034,
                0.837 - abs(2 - k) * 0.009,
                0.12,
                0.038,
                0.03,
                0.069 - 0.012 * abs(2 - k),
                ["ba6423", "db943f"][k % 2],
                7,
            )
    move(base, x, 0, z, yaw)
    pendant(x, z, 2.127, 0.211, black)


def rack():
    for y in (1.51, 1.923, 2.336, 2.75):
        box(2.42, y, -7.625, 3.027, 0.037, 0.39, birch)
        if y > 2.7:
            continue
        for i in range(17):
            x = 1.117 + 0.159 * i
            h = rng.uniform(0.232, 0.361)
            z = -7.613 + rng.uniform(-0.041, 0.033)
            if y > 2 or i % 3 == 2:
                turned(
                    x,
                    y + 0.028,
                    z,
                    [(0, 0.053), (0.68 * h, 0.053), (0.76 * h, 0.022), (h, 0.019)],
                    rng.choice(["3f422a", "713528", "395043", "9f4b24"]),
                    7,
                )
                turned(
                    x, y + 0.087, z, [(0, 0.054), (0.088, 0.054)], rng.choice(["d09951", "f0deaa", "ae4c31"]), 7
                )
            else:
                turned(x, y + 0.019, z, [(0, 0.045), (0.117, 0.056)], "d5c8ae", 7)
                turned(x, y + 0.132, z, [(0, 0.042), (0.053, 0.046)], "efe6d2", 7)
    for x in (1.0, 3.85):
        rod((x, 1.313, -7.505), (x, 3.16, -7.505), 0.017, ink, 6)
    box(1.503, 0.523, -7.483, 5.156, 1.046, 0.712, "71523e")
    box(1.503, 1.069, -7.483, 5.156, 0.052, 0.728, black)
    # Espresso group, portafilters, two cups and a grinder.
    box(2.446, 1.342, -7.377, 1.221, 0.503, 0.451, ink)
    box(2.446, 1.482, -7.127, 1.236, 0.238, 0.287, metal)
    box(2.446, 1.153, -7.031, 1.232, 0.057, 0.509, "635548")
    for x in (2.14, 2.71):
        turned(x, 1.309, -7.012, [(0, 0.069), (0.088, 0.073)], metal)
        rod((x, 1.327, -7.012), (x - 0.142, 1.327, -6.855), 0.017, ink)
        cup(x, 1.181, -7.02, cream)
        cup(x, 1.618, -7.349, cream)
    turned(
        3.399, 1.087, -7.211, [(0, 0.119), (0.324, 0.11), (0.394, 0.073), (0.616, 0.145), (0.642, 0.145)], "473128"
    )


def counter():
    z = p["counter"]
    u = p["shelf"]
    box(1.969, 0.521, z - 0.383, 2.764, 1.042, 0.778, birch)
    box(1.97, 1.068, z - 0.394, 2.929, 0.06, 0.915, "855030")
    box(1.96, 1.103, z - 0.389, 2.948, 0.019, 0.931, "42494a")
    box(1.972, 0.759, z + 0.081, 2.876, 0.047, 0.224, birch)
    for x in p["stools"]:
        turned(x, 0.669, z + 0.53, [(0, 0.164), (0.037, 0.189), (0.069, 0.184)], "af6835")
        for i in range(4):
            t = i * pi / 2
            foot = (x + 0.21 * cos(t), 0.007, z + 0.53 + 0.21 * sin(t))
            for side in (-1, 1):
                rod(
                    foot,
                    (x + 0.135 * cos(t + side * 0.63), 0.682, z + 0.53 + 0.135 * sin(t + side * 0.63)),
                    0.01,
                    black,
                    5,
                )
    # Open end of the bar with a low book exchange.
    box(u + 0.208, 0.494, -4.64, 0.976, 0.988, 1.622, birch)
    for x in (u + 0.193, u + 0.79):
        box(x, 0.481, -4.561, 0.037, 0.962, 1.974, "b98349")
    for j in range(4):
        y = 0.061 + j * 0.29
        box(u + 0.491, y, -3.903, 0.612, 0.029, 0.713, birch)
        if j == 3:
            continue
        for i in range(2 + j):
            c = rng.choice(["ae473a", "345e70", "98783c", "43684e"])
            box(u + 0.496 + 0.039 * sin(i), y + 0.033 + i * 0.036, -3.693, 0.371, 0.032, 0.222, c)
            box(u + 0.496 + 0.039 * sin(i), y + 0.033 + i * 0.036, -3.579, 0.337, 0.018, 0.009, cream)
    box(u + 0.268, 1.019, -4.554, 1.184, 0.061, 2.07, "ca9762")
    box(u + 0.333, 1.375, -3.89, 0.478, 0.648, 0.047, birch)
    box(u + 0.333, 1.374, -3.86, 0.449, 0.62, 0.019, ink)
    for i, word in enumerate(("STAN", "KOFFIE", "BRUNCH", "SOEP")):
        sign(word, u + 0.333, 1.578 - 0.124 * i, -3.847, 0.315, 0.069 if i == 0 else 0.046, "fcf0d7")
    plant(u - 0.138, 1.054, -3.824, 0.473)
    # Taps, a jar of beans and a stack of saucers under the pendants.
    rod((1.433, 1.106, z - 0.294), (1.433, 1.544, z - 0.294), 0.041, metal)
    rod((1.099, 1.516, z - 0.294), (1.787, 1.516, z - 0.294), 0.043, metal)
    for i in range(3):
        x = 1.177 + i * 0.239
        rod((x, 1.482, z - 0.256), (x, 1.396, z - 0.178), 0.019, metal)
        oval(x, 1.54, z - 0.24, 0.074, 0.083, 0.024, ["a74122", "faf3d1", "3c6b65"][i], 9)
    for i in range(5):
        turned(2.965, 1.114 + i * 0.026, z - 0.211, [(0, 0.104), (0.022, 0.137)], cream)
    turned(2.414, 1.113, z - 0.314, [(0, 0.091), (0.234, 0.091), (0.261, 0.059), (0.294, 0.06)], "422d20")
    for x in (1.04, 1.987, 2.934):
        pendant(x, z - 0.235, 2.241, 0.115, "ffdeae")


begin()
street()
upper()
room()
for i, site in enumerate(p["tables"]):
    table(*site, i)
plant(-3.946, 0, -1.779, 1.315)
plant(5.944, 0, -2.496, 1.091)
plant(-1.417, 0, -1.051, 0.592)
rack()
counter()
finish("Room")
for x, y, z, r in lamps:
    oval(x, y - 0.009, z, r * 0.692, 0.041, r * 0.692, "ffedb3", 9)
finish("Led")
export("Stan")
