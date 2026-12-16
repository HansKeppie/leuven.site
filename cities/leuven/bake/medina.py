"""Medina Leuven, Blijde-Inkomststraat 31A.

blender -b --factory-startup --python cities/leuven/bake/medina.py
"""

import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

rng = Random(226)
left, right, depth = -15.447, 24.317, 6.248
window, bar, door, jamb = -10.346, -7.043, -6.531, -5.942
openings = [(-14.753, -11.851), (window, jamb)]
openings += [(-5.513 + i * 5.889, -0.053 + i * 5.889) for i in range(4)]
openings.append((21.343, 23.799))
ash, pewter, silver, iron, black = "b3aca4", "857e79", "c5c6c5", "434249", "191821"
stone, linen, cream, white = "d1c2ae", "eee8cf", "fff6d9", "f7f6ec"
brass, gold, copper, bronze = "ac9867", "f0c462", "aa6236", "80684c"
ruby, oxblood, blue, teal, ink = "963537", "5b212a", "2e6188", "197e7e", "0d2536"
indigo, nut, milk, sea = "524684", "654032", "ddddce", "bbd1d6"


def finish(part):
    save("Medina_" + part)


def face(a, b, y, h, d, col, t=0.15):
    box((a + b) / 2, (y + h) / 2, d - t / 2, b - a, h - y, t, col)


def frame(x, y, d, w, h, b, t, col):
    for s in (-1, 1):
        box(x + s * (w - b) / 2, y, d, b, h, t, col)
        box(x, y + s * (h - b) / 2, d, w - 2 * b, b, t, col)


def enamel(points, d, col):
    add([(x, y, d) for x, y in points], [tuple(range(len(points)))], col)


def rect(x, y, d, w, h, col):
    enamel(
        [
            (x + s * w / 2, y + t * h / 2)
            for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))
        ],
        d,
        col,
    )


def corner(start):
    # Positive x runs towards the corner on the returning wall.
    move(start, left, 0, 0, -pi / 2 + 0.0132)


def ashlar(a, b, base, top):
    # A shallow joint between individually cut cream slabs.
    n = max(1, round((b - a) / 0.509))
    for j in range(n):
        c = rng.choice(["d9cab9", "dacbb9", "d5c6b3", "dfd1c1", "d1c0ae"])
        x = a + (j + 0.5) * (b - a) / n
        rect(x, (base + top) / 2, 0.023, (b - a) / n - 0.009, top - base - 0.011, c)


def elevation(a, b, spans, windows):
    x = a
    for p, q in [*spans, (b, b)]:
        if p > x:
            face(x, p, -0.325, 2.526, 0.02, pewter, 0.307)
            face(x, p, -0.265, 0.36, 0.038, "a69f9c")
            for lo, hi in pairwise([0.36, 1.08, 1.39, 2.139, 2.526]):
                ashlar(x, p, lo, hi)
        x = q
    face(a, b, 2.526, 15.037, 0.019, "998d7e", 0.33)
    for lo, hi in pairwise([2.526, 2.954, 3.669]):
        ashlar(a, b, lo, hi)
    for level in range(4):
        sill = 3.669 + 3.038 * level
        start = a
        for x in windows:
            if x - 2.37 > start:
                for lo, hi in pairwise(
                    [sill, sill + 0.719, sill + 1.052, sill + 1.778]
                ):
                    ashlar(start, x - 2.37, lo, hi)
            start = x + 2.37
        ashlar(start, b, sill, sill + 1.778)
        y = sill + 1.778
        for lo, hi in pairwise([y, y + 0.51, y + 0.83, min(y + 1.26, 15.037)]):
            ashlar(a, b, lo, hi)
    # Continuous painted beam and rolled metal fascia.
    for y, h, d, c in [
        (2.921, 0.067, 0.324, ash),
        (3.001, 0.151, 0.366, white),
        (3.079, 0.023, 0.383, silver),
    ]:
        face(a, b, y - h / 2, y + h / 2, d, c, d + 0.041)


def balcony_windows(windows, glazing):
    for level in range(4):
        sill = 3.669 + 3.038 * level
        for i, x in enumerate(windows):
            y = sill + 0.889
            # The central pair of small opening lights over Medina sit
            # between two broad fixed panes and one narrow right sash.
            widths = (
                [1.13, 0.804, 0.861, 1.13, 0.815],
                [0.684, 1.858, 0.823, 0.710, 0.665],
                [0.79, 0.991, 1.271, 1.688],
            )[(i + 2 * level) % 3]
            if not glazing:
                box(x, sill, 0.077, 4.876, 0.068, 0.271, pewter)
                frame(x, y, 0.055, 4.762, 1.784, 0.057, 0.086, white)
            x0 = x - 2.37
            for j, width in enumerate(widths):
                u = x0 + width / 2
                if glazing:
                    c = rng.choice(["677480", "879199", "536471", "9298a6", "afb2b0"])
                    if level == 0 and i in (0, 2):
                        c = "bdcecf"
                    rect(u, y, 0.039, width, 1.77, c)
                else:
                    if j:
                        box(x0, y, 0.072, 0.062, 1.726, 0.066, white)
                    if width < 0.91:
                        frame(u, y, 0.095, width - 0.059, 1.671, 0.033, 0.036, "ebe9e6")
                        box(u, sill + 0.386, 0.129, width, 0.018, 0.019, silver)
                x0 += width


def block():
    windows = [-8.267 + i * 5.889 for i in range(6)]
    elevation(left, right, openings, windows)
    # Side and rear faces of the replacement, plus the first bay
    # round the corner. Keep the higher set-back building behind it.
    start = len(vertices)
    elevation(-depth - 0.081, 0, [(-5.831, -0.669)], [-3.13])
    corner(start)
    box(right - 0.066, 7.44, -3.12, 0.15, 15.19, 6.324, stone)
    face(left - 0.101, right, -0.322, 17.432, -depth + 0.069, stone, 0.266)
    face(left + 0.024, right, 14.883, 17.421, -4.13, stone, 2.112)
    finish("FineStone")
    for glazing, part in [(False, "Upper"), (True, "Glass")]:
        balcony_windows(windows, glazing)
        start = len(vertices)
        balcony_windows([-3.13], glazing)
        corner(start)
        if glazing:
            for a, b in openings[2:]:
                rect((a + b) / 2, 1.279, -0.198, b - a, 2.479, "6b737a")
        finish(part)
    face(left - 0.449, right, 14.989, 15.109, 0.978, "e5ded2", 7.36)
    face(left - 0.486, right + 0.013, 15.108, 15.173, 1.004, "78797c", 7.43)
    face(left - 0.065, right, 17.411, 17.492, -4.094, pewter, 2.51)
    # A second set-back on the upper part of the corner. This closes
    # the taller part of the two overlapping tile shells.
    face(left + 0.054, 14.011, 17.402, 20.278, -5.69, stone, 0.727)
    face(left - 0.014, 14.071, 20.271, 20.334, -5.646, pewter, 0.84)
    for x in windows[:4]:
        frame(x, 18.913, -5.679, 4.369, 1.792, 0.081, 0.099, white)
        rect(x, 18.913, -5.684, 4.217, 1.657, "758593")
        for a in [-1, 0, 1]:
            box(x + a, 18.913, -5.614, 0.049, 1.688, 0.061, milk)
    for x in windows:
        frame(x, 16.245, -4.117, 4.36, 1.67, 0.093, 0.092, white)
        rect(x, 16.245, -4.112, 4.194, 1.522, "727a84")
        for a in [-1, 0, 1]:
            box(x + a, 16.245, -4.052, 0.049, 1.522, 0.045, milk)
    finish("FlatRoof")


def base_panel(a, b):
    # Champagne ribbed skirt and the bronze glazing beads.
    x = (a + b) / 2
    box(x, 0.302, -0.223, b - a, 0.428, 0.071, "c6b681")
    n = round((b - a) / 0.037)
    for j in range(n):
        u = a + (j + 0.5) * (b - a) / n
        rect(u, 0.298, -0.185, 0.011, 0.384, "968659")
    for y in (0.101, 0.506):
        box(x, y, -0.172, b - a, 0.036, 0.087, "e1cf9d")


def front(a, b, lights=5):
    x = (a + b) / 2
    face(a, b, -0.206, 0.074, 0.09, "afa9a4", 0.41)
    frame(x, 1.305, -0.208, b - a, 2.464, 0.071, 0.137, brass)
    box(x, 2.126, -0.166, b - a, 0.074, 0.076, brass)
    box(x, 2.098, -0.128, b - a, 0.014, 0.028, linen)
    for j in range(1, lights):
        box(a + (b - a) * j / lights, 2.316, -0.183, 0.051, 0.341, 0.094, brass)


def neighbours():
    for k, (a, b) in enumerate(openings[2:6]):
        front(a, b)
        p = a
        if k % 2 == 0:
            frame(a + 0.525, 1.093, -0.159, 0.933, 1.984, 0.055, 0.069, brass)
            box(a + 0.949, 1.041, -0.083, 0.081, 0.172, 0.074, black)
            p += 1.008
            box(p + 0.334, 0.363, -0.141, 0.272, 0.058, 0.094, bronze)
        base_panel(p, b - 0.039)
        face(a + 0.062, b - 0.062, 0.743, 1.734, -0.173, sea, 0.021)
        if k == 2:
            rect(p + 0.824, 1.294, -0.14, 0.161, 1.571, ink)
    a, b = openings[-1]
    front(a, b, 3)
    x = (a + b) / 2
    frame(x, 1.09, -0.137, 1.042, 2, 0.079, 0.087, brass)
    box(x + 0.375, 1.128, -0.044, 0.034, 0.459, 0.084, iron)
    sign("31F", b + 0.137, 1.748, 0.053, 0.169, 0.087, iron)
    rect(x, 1.352, -0.121, 0.74, 0.512, "d9d4c7")
    for j in range(5):
        rect(x, 1.454 - 0.054 * j, -0.114, 0.443 - 0.041 * j, 0.016, pewter)
    finish("Privacy")


def bread():
    # The bakery occupies both sides of the corner. The window on
    # Blijde-Inkomststraat only has a display, with a white cooler above.
    # The display surfaces sit above the grey counter. A solid slab
    # covers the bit of street paving under this part of the block.
    box(-13.431, 0.06, -3.165, 3.994, 0.072, 5.932, "84756b")
    box(-13.459, 2.489, -3.128, 3.782, 0.081, 5.99, stone)
    box(-12.046, 0.641, -0.986, 0.118, 0.968, 1.307, nut)
    a, b = openings[0]
    front(a, b, 3)
    base_panel(a + 0.04, b - 0.04)
    x = (a + b) / 2
    sign("vleugels", x, 1.533, -0.136, 0.653, 0.103)
    frame(x, 1.522, -0.138, 0.893, 0.362, 0.014, 0.006, white)
    sign("KOFFIE  /  ONTBIJT  /  BROODJES", x, 1.427, -0.131, 0.633, 0.032)
    box(x - 0.443, 2.552, 0.244, 0.837, 0.538, 0.414, white)
    box(x - 0.53, 2.552, 0.459, 0.535, 0.453, 0.019, pewter)
    for j in range(16):
        box(x - 0.531, 2.341 + j * 0.028, 0.477, 0.539, 0.012, 0.014, silver)
    box(x - 0.107, 2.638, 0.458, 0.133, 0.046, 0.023, blue)
    # Keep both the counter and the view around the corner continuous.
    box(b + 0.079, 1.287, -3.123, 0.171, 2.486, 5.984, stone)
    face(left, b + 0.122, 0.066, 2.553, -6.027, nut)
    for h in (0.963, 1.459, 1.939):
        box(-12.112, h, -3.743, 0.503, 0.048, 3.718, nut)
        for j in range(10):
            oval(
                -12.109,
                h + 0.114,
                -2.116 - 0.351 * j,
                0.187,
                0.094,
                0.141,
                "eeaf5d" if j % 2 else "ce9854",
                8,
            )
    face(a - 0.132, b + 0.133, 0.979, 1.031, -0.63, "b78d61", 0.57)
    for x0 in [a + 0.173, b - 0.154]:
        box(x0, 0.521, -0.912, 0.054, 0.913, 0.467, brass)
    face(a, b, 0.411, 0.699, -1.192, "c5b19a", 0.09)
    for j in range(5):
        oval(
            a + 0.31 + j * 0.376,
            1.098,
            -0.837,
            0.163,
            0.076,
            0.151,
            rng.choice(["edc37b", "dda66a", "cd9a65"]),
            8,
        )
    for j in range(5):
        turned(
            b - 0.419 - j * 0.125,
            1.033,
            -0.81,
            [(0, 0.043), (0.105, 0.045), (0.139, 0.021), (0.192, 0.02)],
            nut,
            9,
        )
        turned(
            b - 0.419 - j * 0.125, 1.059, -0.81, [(0, 0.046), (0.062, 0.046)], white, 9
        )
    for j in range(8):
        u = x + 0.267
        rod(
            (u, 0.669, -0.469),
            (u + rng.uniform(-0.234, 0.231), rng.uniform(0.769, 0.967), -0.468),
            0.009,
            "ac8737",
            5,
        )
    turned(
        x + 0.267, 0.482, -0.466, [(0, 0.097), (0.177, 0.133), (0.224, 0.083)], "ccad86"
    )
    # The orthogonal window has its own right-hand entrance.
    start = len(vertices)
    front(-5.831, -0.669)
    base_panel(-5.781, -1.757)
    frame(-1.269, 1.075, -0.115, 0.979, 2.026, 0.061, 0.084, brass)
    box(-1.659, 1.042, -0.067, 0.038, 0.34, 0.094, iron)
    face(-5.843, -1.768, 0.094, 0.267, -0.682, "836448", 0.493)
    face(-5.763, -1.814, 0.207, 0.975, -0.541, stone, 0.677)
    for j in range(8):
        oval(-5.347 + j * 0.419, 1.068, -0.816, 0.153, 0.092, 0.164, "edb464", 8)
    frame(-3.865, 1.496, -0.13, 1.27, 0.533, 0.026, 0.008, white)
    sign("vleugels", -3.865, 1.506, -0.121, 1.04, 0.154)
    face(-0.626, -0.142, 0.741, 1.982, 0.072, "3b3330", 0.064)
    sign("KOFFIE", -0.381, 1.85, 0.077, 0.38, 0.057)
    sign("BROODJES", -0.381, 1.323, 0.077, 0.381, 0.043)
    corner(start)
    face(left + 0.107, left + 0.572, 0.741, 1.982, 0.072, "3b3330", 0.064)
    sign("KOFFIE", left + 0.342, 1.85, 0.077, 0.38, 0.057)
    for side in [False, True]:
        x = -0.383 if side else left + 0.342
        start = len(vertices)
        for h in (1.59, 1.032):
            rect(x, h, 0.079, 0.359, 0.322, "cab598")
            oval(x, h, 0.089, 0.129, 0.072, 0.016, nut, 8)
        if side:
            corner(start)
    face(left + 0.14, left + 1.201, 3.126, 3.369, 0.066, "1b5388", 0.074)
    frame(left + 0.671, 3.248, 0.074, 1.01, 0.209, 0.009, 0.007, white)
    sign("BLIJDE-INKOMSTSTRAAT", left + 0.673, 3.246, 0.077, 0.911, 0.066)
    finish("Bakery")


def rosette(x, y, d, r, shade=blue):
    # Twelve pointed petals. Alternate colours around a separate star
    # centre. Cream gaps in the enamel form the connecting white lines.
    def point(a, k):
        return (x + cos(a * pi / 12) * r * k, y + sin(a * pi / 12) * r * k)

    for i in range(0, 24, 2):
        enamel(
            [
                point(i, 0.309),
                point(i + 0.909, 0.664),
                point(i, 0.99),
                point(i - 0.909, 0.664),
            ],
            d,
            shade if i % 4 else teal,
        )
    for i in range(1, 24, 2):
        enamel(
            [point(i, 0.731), point(i + 0.68, 0.985), point(i - 0.68, 0.985)],
            d,
            ink if i % 4 == 1 else blue,
        )
    enamel([point(i, 0.408 if i % 2 else 0.271) for i in range(24)], d, ink)


def panel(x, y, w, h, n, rows=1, weave=False):
    d = -0.115
    rect(x, y, d, w, h, cream)
    # A lattice in the middle panel breaks the floral rhythm.
    if weave:
        for i in range(2 * n - 1):
            for j in range(2 * rows - 1):
                if (i + j) % 2 == 1:
                    continue
                a = x + (i - n + 1) * w / (2 * n)
                b = y + (j - rows + 1) * h / (2 * rows)
                enamel(
                    [
                        (a + w * 0.384 * s / n, b + h * 0.407 * t / rows)
                        for s, t in ((-1, 0), (0, -1), (1, 0), (0, 1))
                    ],
                    d + 0.007,
                    teal if i % 2 else oxblood,
                )
        return
    r = min(h / rows, w / n) * 0.487
    for i in range(n):
        for j in range(rows):
            a = x + (i - (n - 1) / 2) * w / n
            b = y + (j - (rows - 1) / 2) * h / rows
            rosette(a, b, d + 0.007, r)
            if i < n - 1 and j < rows - 1:
                u, v = a + w / (2 * n), b + h / (2 * rows)
                enamel(
                    [
                        (u + s * 0.055, v + t * 0.055)
                        for s, t in ((-1, 0), (0, -1), (1, 0), (0, 1))
                    ],
                    d + 0.009,
                    ruby,
                )
            for s in [-1, 1]:
                for t in [-1, 1]:
                    u, v = a + s * 0.28 * w / n, b + t * 0.284 * h / rows
                    enamel(
                        [
                            (u + s * 0.036, v),
                            (u, v + t * 0.042),
                            (u + s * 0.04, v + t * 0.044),
                        ],
                        d + 0.008,
                        oxblood,
                    )


def tiles():
    # Four patterned toplights. The second tilts gently inwards.
    for i, (a, b) in enumerate(
        pairwise([window + 0.055, -9.084, -8.179, bar, jamb - 0.078])
    ):
        start = len(vertices)
        x = (a + b) / 2
        w = b - a - 0.097
        box(x, 2.311, -0.161, w + 0.081, 0.284, 0.037, oxblood)
        panel(x, 2.311, w, 0.212, round(w / 0.205))
        if i == 1:
            for j in range(start, len(vertices)):
                u, d, y = vertices[j]
                vertices[j] = (u, d + 0.76 * (2.455 - y), y + 0.229 * (2.455 - y))
    box((bar + window) / 2, 0.699, -0.162, bar - window - 0.118, 0.325, 0.059, ruby)
    for i, x in enumerate([-9.731, -8.716, -7.707]):
        panel(
            x,
            0.698,
            0.884 if i == 1 else 0.813,
            0.234,
            8 if i == 1 else 4,
            2 if i == 1 else 1,
            i == 1,
        )
    box(door, 0.529, -0.164, 0.778, 0.729, 0.064, oxblood)
    panel(door, 0.532, 0.704, 0.638, 3, 3)
    # Paired scalloped corners leave glass visible through the arch.
    for s in (-1, 1):
        a, b = door + s * 0.056, door + s * 0.381
        enamel(
            [
                (a, 2.042),
                (b, 2.042),
                (b, 1.582),
                (b - s * 0.057, 1.609),
                (b - s * 0.095, 1.701),
                (b - s * 0.146, 1.722),
                (b - s * 0.162, 1.804),
                (b - s * 0.27, 1.889),
            ],
            -0.129,
            ruby,
        )
        enamel(
            [(a + s * 0.04, 2.017), (b - s * 0.017, 2.017), (b - s * 0.017, 1.698)],
            -0.119,
            linen,
        )
        for u, y in [(0.194, 1.974), (0.305, 1.972), (0.315, 1.849)]:
            rosette(door + s * u, y, -0.106, 0.054)
    finish("Tiles")


def entry():
    front(window, jamb, 4)
    base_panel(window + 0.071, bar)
    box(bar, 1.12, -0.17, 0.085, 2.108, 0.126, brass)
    frame(door, 1.095, -0.151, 0.89, 2.021, 0.067, 0.067, "b09f76")
    for h in [0.958, 1.107]:
        rod((door - 0.358, h, -0.126), (door - 0.358, h, -0.017), 0.017, iron)
    box(door - 0.358, 1.04, -0.015, 0.083, 0.234, 0.041, "28222a")
    box(door - 0.423, 0.802, -0.099, 0.022, 0.04, 0.031, black)
    for j in range(3):
        box(door + 0.457, 0.343 + j * 0.729, -0.116, 0.034, 0.101, 0.063, bronze)
    box(-7.262, 0.367, -0.107, 0.369, 0.069, 0.061, pewter)
    box(-7.262, 0.396, -0.071, 0.351, 0.012, 0.035, silver)
    for i, c in enumerate([blue, white, ruby, gold, "2b6f4f"]):
        x = door + 0.247
        y = 0.972 + i * 0.118
        rect(x, y, -0.119, 0.129, 0.104, c)
        rect(x, y, -0.11, 0.074, 0.02, linen if c != white else blue)
    rect(door - 0.016, 1.514, -0.117, 0.181, 0.091, milk)
    sign("MEDINA", door - 0.017, 1.513, -0.109, 0.158, 0.046, ink)
    rod((door - 0.175, 1.119, -0.135), (door - 0.175, 1.119, -0.115), 0.073, blue, 16)
    # Oval cast plate above a brushed steel box on the stone pier.
    x = jamb + 0.21
    rod((x, 1.679, 0.021), (x, 1.679, 0.077), 0.155, iron, 26)
    rod((x, 1.679, 0.076), (x, 1.679, 0.083), 0.141, "817566", 26)
    rod((x, 1.679, 0.078), (x, 1.679, 0.088), 0.128, "564e45", 26)
    # A shallow relief on the oval plaque, too small to transcribe.
    for i in (-1, 0, 1):
        oval(x + 0.052 * i, 1.695, 0.091, 0.031, 0.023, 0.009, "98876d", 6)
    box(x, 1.649, 0.096, 0.178, 0.018, 0.012, "b69c7b")
    box(x, 1.287, 0.09, 0.342, 0.397, 0.141, pewter)
    box(x, 1.431, 0.163, 0.361, 0.099, 0.063, silver)
    box(x, 1.302, 0.162, 0.188, 0.024, 0.021, iron)
    box(door, 0.071, -0.069, 0.999, 0.014, 0.317, "817c77")
    finish("Entry")


def signs():
    # The cream pendant hangs from the transom. Leave its faded emblem
    # low in contrast. The three lines of small type face the street.
    x = -8.66
    for s in (-1, 1):
        rod(
            (x + s * 0.431, 1.919, -0.151),
            (x + s * 0.431, 2.139, -0.159),
            0.005,
            bronze,
        )
    box(x, 1.896, -0.159, 1.133, 0.3, 0.042, "d8dac9")
    frame(x, 1.896, -0.131, 1.131, 0.301, 0.014, 0.028, "b3b5ab")
    sign("Medina", x - 0.259, 1.938, -0.121, 0.427, 0.094, "b99860")
    sign("MOROCCAN FOOD LOUNGE", x + 0.242, 1.94, -0.122, 0.451, 0.034, ink)
    sign(
        "Breakfast   *   Lunch   *   Afternoon tea   *   Dinner",
        x,
        1.846,
        -0.119,
        0.913,
        0.04,
        "383735",
    )
    sign("31A", bar - 0.119, 1.756, -0.11, 0.149, 0.112, "ece1be")
    # Colour blocks stand in for the little menu by the latch.
    x = bar - 0.185
    rect(x, 1.431, -0.119, 0.254, 0.419, cream)
    rect(x, 1.545, -0.114, 0.218, 0.14, sea)
    sign("Medina", x, 1.55, -0.106, 0.151, 0.049, ink)
    for i in range(6):
        rect(x - 0.048, 1.268 + 0.032 * i, -0.107, 0.097, 0.012, ink)
        rect(
            x + 0.069, 1.268 + 0.032 * i, -0.109, 0.054, 0.024, blue if i % 2 else ruby
        )
    finish("Name")


def pot(x, y, d):
    turned(
        x,
        y,
        d,
        [
            (0, 0.056),
            (0.014, 0.059),
            (0.033, 0.039),
            (0.051, 0.092),
            (0.097, 0.107),
            (0.144, 0.088),
            (0.16, 0.049),
            (0.177, 0.051),
            (0.202, 0.021),
            (0.231, 0.011),
        ],
        silver,
        16,
    )
    turned(x, y + 0.164, d, [(0, 0.054), (0.009, 0.058), (0.013, 0.054)], gold)
    for a, b in pairwise(
        [(0.064, 0.068), (0.135, 0.076), (0.158, 0.159), (0.216, 0.195)]
    ):
        rod((x + a[0], y + a[1], d), (x + b[0], y + b[1], d), 0.012, silver)
    for i in range(7):
        a, b = i * pi / 7, (i + 1) * pi / 7
        rod(
            (x - 0.073 - 0.079 * sin(a), y + 0.113 + 0.051 * cos(a), d),
            (x - 0.073 - 0.079 * sin(b), y + 0.113 + 0.051 * cos(b), d),
            0.01,
            silver,
        )
    for j in range(2):
        u = x - 0.223 - 0.087 * j
        turned(
            u, y, d, [(0, 0.027), (0.077, 0.037), (0.094, 0.034)], teal if j else ruby
        )
        turned(u, y + 0.073, d, [(0, 0.038), (0.011, 0.037)], gold)


def dining():
    face(window, jamb, -0.035, 2.553, -4.114, "634237", 0.196)
    for x in [window - 0.05, jamb + 0.05]:
        box(x, 1.336, -2.163, 0.139, 2.442, 4.059, "ddc5a5")
    for y, c in [(0.014, "9a8775"), (2.53, nut)]:
        box(-8.144, y, -2.146, 4.421, 0.141, 4.208, c)
    for j in range(4):
        x = window + 0.611 + j * 1.043
        frame(x, 1.365, -4.09, 0.877, 1.613, 0.091, 0.088, copper)
        rect(x, 1.365, -4.096, 0.731, 1.435, ink)
        for k in range(3):
            box(x, 0.732 + k * 0.437, -4.008, 0.847, 0.037, 0.119, brass)
    # A violet cloth, the bench and wall lights show up through the
    # glass. Arrange a small tea service and two low tables behind.
    box(-8.714, 0.721, -0.553, 3.18, 0.148, 0.593, indigo)
    for i in range(3):
        box(-8.714, 0.708 + i * 0.028, -0.251, 3.18, 0.012, 0.013, "9489ab")
    box(-8.713, 0.619, -1.272, 3.128, 0.781, 0.165, indigo)
    for i in range(6):
        box(
            -9.968 + i * 0.496,
            0.914,
            -1.243,
            0.441,
            0.244,
            0.139,
            rng.choice([blue, indigo, ruby]),
            rng.uniform(-0.207, 0.207),
        )
    for j in range(2):
        x = -9.522 + j * 1.518
        turned(
            x,
            0.097,
            -2.15,
            [
                (0, 0.219),
                (0.052, 0.22),
                (0.077, 0.053),
                (0.594, 0.053),
                (0.625, 0.325),
                (0.676, 0.335),
            ],
            nut,
        )
        turned(x, 0.773, -2.15, [(0, 0.339), (0.028, 0.346)], brass)
        turned(
            x,
            0.801,
            -2.15,
            [(0, 0.124), (0.069, 0.14), (0.225, 0.039), (0.247, 0.034), (0.267, 0.043)],
            copper,
        )
        turned(x, 0.869, -2.15, [(0, 0.14), (0.009, 0.135)], gold)
        turned(x, 0.092, -2.833, [(0, 0.217), (0.424, 0.24), (0.473, 0.199)], ruby)
        turned(
            x,
            1.854,
            -2.091,
            [(0, 0.06), (0.081, 0.128), (0.232, 0.111), (0.31, 0.031), (0.629, 0.009)],
            bronze,
        )
    # Short table lamp, silver candlestick, narrow vase with twigs.
    rod((-10.11, 0.791, -0.682), (-10.11, 1.203, -0.682), 0.021, brass)
    turned(-10.11, 1.092, -0.682, [(0, 0.119), (0.184, 0.088)], cream)
    u = -9.898
    turned(
        u,
        0.795,
        -0.431,
        [(0, 0.078), (0.053, 0.052), (0.096, 0.022), (0.155, 0.019), (0.196, 0.027)],
        silver,
    )
    for s in (-1, 0, 1):
        rod((u, 0.953, -0.432), (u + s * 0.093, 1.039, -0.432), 0.011, silver)
        turned(
            u + s * 0.093,
            1.026,
            -0.432,
            [(0, 0.022), (0.035, 0.013), (0.058, 0.024)],
            silver,
        )
    turned(-8.393, 0.783, -0.442, [(0, 0.054), (0.078, 0.06), (0.137, 0.031)], bronze)
    for i in range(12):
        a, b = -8.394, -0.444
        top = rng.uniform(1.239, 1.478)
        spread = rng.uniform(-0.061, 0.066)
        for j in range(4):
            x = a + spread + rng.uniform(-0.027, 0.023)
            rod(
                (a, 0.893 + (top - 0.893) * j / 4, b),
                (x, 0.893 + (top - 0.893) * (j + 1) / 4, b),
                0.004,
                "b99775" if i % 2 else "8c6c56",
                4,
            )
            a = x
    pot(-7.688, 0.792, -0.497)
    finish("Dining")
    for j in range(2):
        x = -9.522 + j * 1.518
        for k in range(8):
            a = k * pi / 4
            box(
                x + 0.124 * cos(a),
                2.014,
                -2.091 + 0.124 * sin(a),
                0.037,
                0.123,
                0.037,
                "ffc272",
            )
        for i in range(3):
            rect(x, 1.157 + i * 0.056, -4.054, 0.369, 0.019, "f2ca89")
    finish("Led")
    for a, b in openings[:2]:
        rect((a + b) / 2, 1.304, -0.193, b - a - 0.073, 2.389, "545664")
    start = len(vertices)
    rect(-3.25, 1.304, -0.193, 5.093, 2.389, "53586a")
    corner(start)
    finish("ShopGlass")


def services():
    for x in [-11.573, 0.158, 11.938]:
        for a, b, c in [
            (0, 0.865, black),
            (0.865, 2.831, silver),
            (3.127, 14.993, silver),
        ]:
            rod((x, a - 0.074, 0.114), (x, b, 0.114), 0.046, c)
        rod((x, 2.827, 0.114), (x, 2.978, 0.351), 0.048, silver)
        rod((x, 3.127, 0.114), (x, 2.978, 0.351), 0.048, silver)
        for y in [0.855, 2.196, 4.619, 7.838, 11.281, 14.357]:
            turned(x, y, 0.115, [(0, 0.055), (0.048, 0.055)], iron)
    for y in [2.767, 2.824]:
        rod((left, y, 0.041), (-5.641, y, 0.041), 0.009, black)
    rod((-11.273, 2.486, 0.085), (-11.273, 2.486, 0.262), 0.021, pewter)
    for k, c in enumerate([ruby, white]):
        lo, hi = 2.296 + 0.067 * k, 2.824 - 0.129 * k
        w = 0.238 - 0.085 * k
        enamel(
            [(-11.273 - w, lo), (-11.273 + w, lo), (-11.273, hi)], 0.243 + k * 0.009, c
        )
    for w, h in [(0.18, 0.036), (0.038, 0.188)]:
        rect(-11.273, 2.481, 0.261, w, h, iron)
    rect(-10.944, 1.873, 0.042, 0.112, 0.156, gold)
    rect(-10.944, 1.873, 0.053, 0.054, 0.039, iron)
    # Iron grates in the original pavement, flush to its changing grade.
    for x, h in [
        (-10.024, -0.014),
        (-7.855, -0.011),
        (-4.473, -0.003),
        (22.151, 0.025),
    ]:
        box(x, h - 0.014, 0.311, 0.827, 0.025, 0.401, black)
        for i in range(27):
            box(x + (i - 13) * 0.03, h, 0.311, 0.014, 0.01, 0.367, iron)
        box(x, h + 0.002, 0.311, 0.829, 0.013, 0.017, iron)
    finish("Services")


bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
block()
neighbours()
bread()
entry()
tiles()
signs()
dining()
services()
for obj in bpy.context.scene.objects:
    if obj.data.validate():
        raise ValueError(f"Bad mesh {obj.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Medina.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
