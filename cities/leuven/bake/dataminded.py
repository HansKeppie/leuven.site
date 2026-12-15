"""Vismarkt 17, built with vismarkt.py. Coordinates relative to the passage.

+X along the long wall to Vissersstraat, +Z into the street. The GRB outline
and eave levels extracted from b/-1_0 are described in the ROAM photo study.
"""

from math import atan2, cos, sin
from random import Random

from blender_mesh import add, box, rod

LEFT, RIGHT = -8.782, 24.2515
WIDTH = RIGHT - LEFT
CENTRE = (LEFT + RIGHT) / 2
PITCH = RIGHT / 20
FRAME = "cbd1d2"
EDGE = "7e898c"
JOINT = "85847d"


def panel(x, y, z, width, height, colour):
    x0, x1 = x - width / 2, x + width / 2
    y0, y1 = y - height / 2, y + height / 2
    add([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], colour)


def limestone(rng, a, b, y, rows):
    # Cream blocks in a running bond. Each joint exposes the darker substrate.
    box((a + b) / 2, y + rows * 0.19, -0.084, b - a, rows * 0.38, 0.121, JOINT)
    for row in range(rows):
        x = a
        while x < b:
            end = min(b, x + (0.328 if row % 2 and x == a else 0.656))
            if b - end < 0.09:
                end = b
            shade = rng.choice(["e3e1da", "e6e3dd", "eae8e2", "e6e4df", "e4e3df"])
            box((x + end) / 2, y + 0.19 + row * 0.38, -0.017, end - x - 0.008, 0.372, 0.054, shade)
            x = end


def sill(rng, y):
    box(CENTRE, y, -0.016, WIDTH, 0.166, 0.542, "938f83")
    for j in range(23):
        w = WIDTH / 23
        x = LEFT + (j + 0.5) * w
        panel(x, y, 0.256, w - 0.01, 0.16, rng.choice(["bbb7ad", "b3b0a7", "a6a396"]))
        # Streaks below drip joints, longest near the joints.
        for k in range(11):
            depth = rng.uniform(0.028, 0.155) * (1 - 0.046 * k)
            dx = rng.uniform(-0.027, 0.027) * k
            panel(x - w / 2 + abs(dx), y + 0.08 - depth / 2, 0.258 + k * 0.0004,
                  0.012 + abs(dx) / 4, depth, rng.choice(["857f73", "736f65", "989688"]))
    box(CENTRE, y + 0.096, 0.191, WIDTH, 0.03, 0.16, FRAME)


def blind(x, y, height, count):
    # Stack of individual shutter leaves, perpendicular to the window wall.
    for i in range(count):
        u = x + (i - (count - 1) / 2) * 0.102
        box(u, y, 0.381, 0.084, height, 0.705, "a7b0b4")
        box(u, y, 0.737, 0.063, height, 0.029, "e3e7e9")
        for sign in (-1, 1):
            box(u, y + sign * (height / 2 - 0.077), 0.383, 0.099, 0.046, 0.746, EDGE)


def office(finish, batches):
    rng = Random(2877618)
    with finish("OfficeStone"):
        # Slightly raised limestone plinth. The front pavement ranges from
        # 19.89 to 20.09. Sink the foundation under the highest and lowest tiles.
        for a, b in [(LEFT, -2.215), (0, RIGHT)]:
            box((a + b) / 2, -0.105, -0.056, b - a, 0.57, 0.265, "c4bcad")
        limestone(rng, LEFT, RIGHT, 2.92, 3)
        limestone(rng, LEFT, -2.215, -0.12, 8)
        # Recess. Keep the two stone returns and the rear door behind the façade.
        for x in [-2.215, 0]:
            box(x, 1.37, -1.02, 0.056, 3.08, 2.03, JOINT)
            for i in range(8):
                box(x, 0.07 + 0.38 * i, -1.017, 0.076, 0.37, 2.041, "c7c4b8")
        box(-1.107, 2.851, -1.016, 2.215, 0.138, 2.051, "b8b2a1")
        box(-1.107, 1.355, -2.066, 2.221, 3.12, 0.127, "2b3333")
        box(-1.107, -0.081, -1, 2.215, 0.252, 2, "958f84")
        # A solid floor behind the windows replaces the coarse diagonal
        # eave triangles up to the point where they meet the flat roof.
        box(CENTRE, 6.247, -3.84, WIDTH, 13.41, 3.47, "acaba6")
        box(RIGHT - 0.095, 6.247, -1.038, 0.19, 13.41, 2.125, "dbd8cb")
        box(CENTRE, 12.869, -1.077, WIDTH, 0.198, 2.262, "ada998")
        box(LEFT - 0.011, 11.344, -2.35, 0.028, 3.28, 4.635, "cbcabf")
        box(LEFT + 0.07, 6.247, -1.038, 0.14, 13.41, 2.125, "dbd8cb")
        box(CENTRE, 14.485, -4.69, WIDTH, 3.115, 2.932, "cccac3")
        box(CENTRE, 16.053, -4.72, WIDTH, 0.093, 3.106, "d3cec2")
        # Narrow return where the building survey projects beyond the tile.
        box(RIGHT - 1.091, 6.238, -7.929, 2.182, 13.414, 5.444, "d7d2c4")
        box(RIGHT - 1.091, 14.485, -7.97, 2.182, 3.112, 5.531, "c4c0b9")
        box(RIGHT, 6.243, -5.312, 0.09, 13.428, 10.625, "d6d3c8")
        box(RIGHT, 14.485, -6.977, 0.092, 3.102, 7.62, "bdbdb7")
        for y in [4.146, 7.082, 12.962]:
            sill(rng, y)
            box(RIGHT + 0.033, y, -5.312, 0.141, 0.162, 10.625, "b3afa3")
    with finish("OfficeGlass"):
        for i in range(20):
            x = (i + 0.5) * PITCH
            panel(x, 1.556, -0.076, PITCH, 2.736, rng.choice(["4d6062", "435353", "4c6066"]))
            panel(x - 0.25, 1.612, -0.069, 0.504, 2.425, "92aeab")
        for k, y in enumerate([5.62, 8.55, 11.49, 14.52]):
            for i in range(27):
                x = LEFT + WIDTH / 27 * (i + 0.5)
                colour = rng.choice(["99aeba", "a5b7c1", "98aebd"] if k == 1 else ["50646f", "546572", "627583"])
                panel(x, y, -3.155 if k == 3 else 0.043, WIDTH / 27, 2.811, colour)
    with finish("OfficeMetal"):
        # The reveal and end coping turn the corner towards Vissersstraat.
        for j in range(1, 10):
            box(RIGHT + 0.048, 6.362, -j * 1.063, 0.016, 13.008, 0.021, JOINT)
        box(RIGHT + 0.065, 16.114, -6.933, 0.169, 0.116, 7.688, EDGE)
        for j in range(21):
            box(j * PITCH, 1.55, -0.05, 0.169, 2.736, 0.142, "aeb5ba")
        for y in [0.226, 0.536, 2.87]:
            box(RIGHT / 2, y, -0.034, RIGHT, 0.067, 0.107, FRAME)
        for i in range(6):
            box(-1.107, 0.16 + i * 0.47, -1.992, 2.131, 0.023, 0.054, "454c4a")
        for k, y in enumerate([5.62, 8.55, 11.49, 14.52]):
            z = -3.102 if k == 3 else 0.106
            for i in range(28):
                x = LEFT + WIDTH * i / 27
                box(x, y, z, 0.107 if i % 3 else 0.172, 2.805, 0.187, FRAME)
            for offset in ([-1.337, 1.349] if k else [-1.337, -1.044, 1.349]):
                box(CENTRE, y + offset, z, WIDTH, 0.058, 0.162, FRAME)
            if k == 0:
                for i in [10, 15, 20, 25]:
                    blind(LEFT + i * WIDTH / 27, y, 2.663, 5)
                for i in range(12):
                    # Partially extended screens over the solid left wall.
                    x = LEFT + i * 0.612
                    a, b = (0.193, 0.538) if i % 2 else (0.538, 0.193)
                    add([(u, y + h, v) for u, v in [(x, a), (x + 0.612, b)] for h in [-1.322, 1.322]],
                        [(0, 2, 3, 1)], "c1cbd2" if i % 2 else "adb8be")
                    box(x, y, a, 0.049, 2.701, 0.051, FRAME)
            if k == 1:
                for i in range(0, 28, 3):
                    x = LEFT + i * WIDTH / 27
                    box(x, 10.024, 0.412, 0.122, 5.707, 0.722, "65727a")
                    box(x, 10.024, 0.769, 0.126, 5.707, 0.037, "93a0a9")
                for j in [0, 1, 2]:
                    rod((LEFT, y - 1.12 + j * 0.232, 0.227), (RIGHT, y - 1.12 + j * 0.232, 0.227),
                        0.012, EDGE, 5)
        box(CENTRE, 16.137, -3.197, WIDTH + 0.1, 0.11, 0.39, EDGE)

    # Same survey origin as shared/vismarkt.ts officeSpot(). Blender stores
    # (x, -z, y), before the glTF exporter converts to Y up.
    angle = atan2(37.879179 - 37.327383, -73.908634 + 49.663403)
    for name in ("OfficeStone", "OfficeMetal", "OfficeGlass"):
        vs = batches[name][0]
        for i, (x, z, y) in enumerate(vs):
            vs[i] = (-49.663403 + x * cos(angle) - z * sin(angle),
                     -37.879179 + x * sin(angle) + z * cos(angle), 19.951 + y)
