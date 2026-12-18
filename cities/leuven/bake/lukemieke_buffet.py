"""Four illustrative dishes. Batch the food and utensils into the dining room."""

from math import cos, sin, pi
from random import Random

from blender_mesh import add, box, loft, move, rod, turned, vertices


def plate(x, z):
    # White stoneware over a narrow foot, with two fine blue rings.
    turned(
        x,
        1.064,
        z,
        [
            (0, 0.119),
            (0.012, 0.124),
            (0.025, 0.124),
            (0.049, 0.17),
            (0.105, 0.207),
            (0.117, 0.213),
            (0.13, 0.211),
            (0.132, 0.202),
            (0.108, 0.193),
            (0.044, 0.144),
        ],
        "f8f1e4",
        28,
    )
    for y, r in [(1.173, 0.21), (1.188, 0.213)]:
        turned(x, y, z, [(0, r), (0.004, r + 0.0008), (0.004, r - 0.005), (0, r - 0.005)], "466885", 28)


def spoon(x, z):
    # Lay the spoon beside the dish on a folded linen napkin. Its bowl
    # sits in a clear strip between neighbouring rims.
    pewter = "788790"
    box(x - 0.022, 1.068, z, 0.364, 0.008, 0.088, "ece1c3")
    for s in (-1, 1):
        box(x - 0.022, 1.0723, z + s * 0.033, 0.364, 0.001, 0.006, "567b86")
    loft(
        [
            (x + 0.083, h, z, rx, rz)
            for h, rx, rz in [
                (1.073, 0.022, 0.013),
                (1.083, 0.053, 0.028),
                (1.092, 0.064, 0.034),
                (1.094, 0.06, 0.03),
                (1.082, 0.031, 0.016),
            ]
        ],
        pewter,
        14,
    )
    rod((x - 0.156, 1.076, z), (x + 0.028, 1.089, z), 0.007, "aeb7bd", 7)
    box(x - 0.118, 1.081, z, 0.119, 0.012, 0.026, "93603a", 0.074)
    for t in (0, 0.056):
        turned(x - 0.151 + t, 1.085 + t * 0.074, z, [(0, 0.0036), (0.003, 0.0036)], "ece3cd", 6)


def chip(x, y, z, rx, rz, a, col):
    # A tiny bevel on a leaf, grain or seed. Only the top is visible.
    dx, dz = cos(a) * rx, sin(a) * rx
    nx, nz = -sin(a) * rz, cos(a) * rz
    add(
        [
            (x - dx, y, z - dz),
            (x + nx, y, z + nz),
            (x + dx, y, z + dz),
            (x - nx, y, z - nz),
            (x, y + rz * 0.75, z),
        ],
        [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)],
        col,
    )


def centre(y, radius, colour):
    # The pith and rings are on the top face, sharing the slice beneath.
    circle = [(radius * cos(i * pi / 6), y, -radius * sin(i * pi / 6)) for i in range(12)]
    add(circle, [tuple(range(12))], colour)


def slices(x, z, beets, rng):
    # Cucumber rounds and marbled beet slices sit in overlapping rings.
    for n, r, y in [(11, 0.137, 1.194), (6, 0.079, 1.215), (2, 0.031, 1.238)]:
        for i in range(n):
            angle = 2 * pi * i / n + rng.uniform(-0.041, 0.041)
            start = len(vertices)
            turned(0, 0, 0, [(0, 0.047), (0.017, 0.048)], "732947" if beets else "48702a", 12)
            if beets:
                for j, colour in enumerate(["b72c58", "eb7286", "9d2046", "c74c71", "821738"]):
                    centre(0.0176 + j * 0.0006, 0.043 - 0.007 * j, colour)
            else:
                centre(0.018, 0.041, "a6c554")
                centre(0.019, 0.027, "d3db76")
                for k in range(6):
                    a = k * pi / 3
                    chip(0.018 * cos(a), 0.019, 0.018 * sin(a), 0.006, 0.0025, a, "fff5bd")
            # Tip the slice around its local X axis before placing it.
            slope = rng.uniform(-0.27, -0.13)
            for k in range(start, len(vertices)):
                u, v, w = vertices[k]
                vertices[k] = (u, v * cos(slope) - w * sin(slope), v * sin(slope) + w * cos(slope))
            move(start, x + r * cos(angle), y, z + r * sin(angle), -angle)
    for i in range(13):
        a = i * 2.4
        r = 0.02 * i**0.5
        chip(x + r * cos(a), 1.267 - r * 0.29, z + r * sin(a), 0.023, 0.01, a + 0.73, "4b722e" if i % 2 else "75963a")


def squash(x, z, rng):
    # Segments of the same ribbed squash as the panel by the door.
    for n, r, y in [(9, 0.129, 1.18), (5, 0.066, 1.212), (1, 0, 1.239)]:
        for i in range(n):
            a = i * 2 * pi / n + 0.29
            start = len(vertices)
            for j in range(4):
                t = (j - 1.5) * 0.331
                u, v = 0.076 * cos(t) - 0.05, 0.076 * sin(t)
                b = len(vertices)
                box(0, 0.022, 0, 0.056, 0.045, 0.026, rng.choice(["db6521", "de7e28", "ef8831"]))
                add(
                    [(0.029, h, z) for h, z in [(0, -0.013), (0.045, -0.013), (0.045, 0.013), (0, 0.013)]],
                    [(0, 1, 2, 3)],
                    "994025",
                )
                add(
                    [(x, 0.046, z) for x, z in [(-0.025, 0.012), (0.025, 0.012), (0.025, -0.012), (-0.025, -0.012)]],
                    [(0, 1, 2, 3)],
                    "f69b3a",
                )
                move(b, u, 0, v, -t)
            # Rotate and stagger each wedge independently so the cut faces
            # catch different amounts of the overhead light.
            angle = a + rng.uniform(-0.74, 0.74)
            dist = r + rng.uniform(-0.016, 0.004)
            u, v = x + dist * cos(a), z + dist * sin(a)
            h = y + rng.uniform(-0.015, 0.004)
            move(start, u, h, v, -angle)
            for k in (-1, 1):
                chip(
                    u + 0.027 * cos(angle),
                    h + 0.048,
                    v + 0.027 * sin(angle) + 0.013 * k,
                    0.013,
                    0.006,
                    a + 0.61 * k,
                    "546128",
                )
    for j in range(5):
        a = j * 2.4
        chip(x + 0.017 * cos(a), 1.284, z + 0.017 * sin(a), 0.024, 0.012, a, "486926")


def rice(x, z, rng):
    for k in range(287):
        r = 0.0105 * k**0.5
        a = k * 2.4
        u, v = x + r * cos(a), z + r * sin(a)
        h = 1.271 - r * 0.431 + rng.uniform(-0.003, 0.004)
        chip(u, h, v, 0.016, 0.008, rng.uniform(0, pi), rng.choice(["f8e4ae", "fff1c8", "cc9c42", "f6b44a"]))
        if k % 11 == 0:
            chip(u, h + 0.008, v, 0.009, 0.006, a, "544525" if k % 2 else "657c34")


def dishes(plan):
    rng = Random(55)
    x = plan["buffet"] + 0.408
    for i, z in enumerate(plan["dishes"]):
        plate(x, z)
        spoon(x, z + 0.263)
        # Fill the lower part to the inside of the rim.
        colour = ["849f3e", "ac511e", "d4a654", "822044"][i]
        turned(x, 1.105, z, [(0, 0.142), (0.078, 0.19), (0.092, 0.173), (0.136, 0.04)], colour, 22)
        if i == 1:
            squash(x, z, rng)
        elif i == 2:
            rice(x, z, rng)
        else:
            slices(x, z, i == 3, rng)
