"""Kleine Dijle bridge and the two door surrounds next to the Rechtestraat crossing."""

from math import cos, pi, sin, sqrt

from blender_mesh import add, box, rod, save, turned


def vault(rails, panel):
    # West and east ends of the two outer slab edges, in the same sixteenths
    # of a metre as the ground tile. The deck is both skewed and pitched.
    banks = [(-260.5625, 897.5625, -256.1875, 898.625), (-261.125, 900.125, -256.8125, 901.125)]

    def edge(side, t, y, out=0):
        x, z, u, v = banks[side]
        return (x + (u - x) * t, y + t / 16, z + (v - z) * t + (2 * side - 1) * out)

    # A shallow segmental arch. Run each stone's inner face through the
    # whole barrel so sunlight cannot leak between the upstream and downstream faces.
    def opening(t):
        return 18.91 + sqrt(3.55**2 - (4.48 * (t - 0.5)) ** 2)

    for i in range(19):
        t0, t1 = i / 19, (i + 1) / 19
        add(
            [edge(s, t, opening(t)) for s in (0, 1) for t in (t0, t1)],
            [(0, 1, 3, 2)],
            "72655b",
        )
        for side in (0, 1):
            # Spandrel and projecting voussoirs with splayed joints.
            add(
                [edge(side, t, y) for t in (t0, t1) for y in (opening(t), 22.71)],
                [(0, 1, 3, 2)],
                "948976",
            )
            points = []
            for t in (t0 + 0.001, t1 - 0.001):
                for top in (0, 1):
                    r = min(1, max(0, t + (t - 0.5) * 0.07 * top))
                    y = opening(r) + top * (0.32 if i == 9 else 0.225)
                    points.extend(edge(side, r, y, d) for d in (-0.012, 0.115 if i == 9 else 0.076))
            add(
                points,
                [(1, 3, 7, 5), (0, 1, 5, 4), (0, 2, 3, 1), (4, 5, 7, 6), (2, 6, 7, 3)],
                ("bcb5a2", "999387", "afa998", "a49d90")[i % 4],
            )
    for side in (0, 1):
        for t in (0, 1):
            x, _, z = edge(side, t, 0)
            box(x, 21.76, z, 0.32, 1.94, 0.31, "948675")
        # Projecting coping separates the stone from the shoe of the iron balustrade.
        for i in range(9):
            add(
                [
                    edge(side, t, y, d)
                    for t in (i / 9, (i + 1) / 9 - 0.001)
                    for d in (-0.44, 0.122)
                    for y in (22.616, 22.808)
                ],
                [(0, 4, 6, 2), (1, 3, 7, 5), (2, 6, 7, 3), (0, 1, 3, 2), (4, 6, 7, 5)],
                "bdb4a0" if i % 2 else "c5bca8",
            )
    # Stone returns support the landing all the way to the two garden walls.
    for x, z, u, v, y in (
        (-260.285, 896.86, -260.794, 898.51, 22.86),
        (-261.34, 896.66, -260.286, 896.86, 22.86),
        (-260.835, 899.63, -261.14, 900.998, 22.81),
        (-256.419, 898.27, -256.06, 898.965, 22.78),
        (-256.95, 900.763, -256.612, 901.283, 22.78),
    ):
        panel(x, z, u, v, 20.86, y - 0.075, 0.218, "867966")
        panel(x, z, u, v, y - 0.081, y, 0.255, "afa895")
    save("KleineDijle")

    for side in (0, 1):
        for t in (0.262, 0.738):
            for sign in (-1, 1):
                rod(
                    edge(side, t - 0.041, 22.28 - sign * 0.149, 0.119),
                    edge(side, t + 0.041, 22.28 + sign * 0.149, 0.119),
                    0.024,
                    "393936",
                    6,
                )
            rod(edge(side, t, 22.28, 0.08), edge(side, t, 22.28, 0.168), 0.051, "443f39", 8)
    # Continuous handrail and collared newels across the three curled panels.
    for x, z, y, u, v, h in rails[:2]:
        a, b = (u - x) / 3, (v - z) / 3
        for height, radius in [(0.986, 0.015), (1.087, 0.029)]:
            rod((x, y + height, z), (u, h + height, v), radius, "534e46")
        for i in range(4):
            px, py, pz = x + a * i, y + (h - y) * i / 3, z + b * i
            turned(
                px,
                py,
                pz,
                [
                    (0, 0.081),
                    (0.08, 0.081),
                    (0.158, 0.043),
                    (0.95, 0.043),
                    (0.99, 0.066),
                    (1.093, 0.066),
                    (1.121, 0.035),
                    (1.158, 0.055),
                    (1.2, 0.024),
                ],
                "343734",
                8,
            )
    save("Smeedwerk")


def entrance(arch, wedge):
    # One recessed panelled door, one oak door with a semicircular fanlight.
    stone, wood, glass = "c1b19b", "693f2c" if arch else "294a40", "364a55"
    box(0, 1.09, 0.068, 1.29, 2.19, 0.13, "272525")
    box(0, 1.111, 0.148, 1.122, 2.034, 0.098, wood)
    for sign in (-1, 1):
        for base, height in ((0.26, 0.534), (0.913, 0.381), (1.418, 0.577)):
            x = sign * 0.259
            box(x, base + height / 2, 0.201, 0.434, height, 0.023, "322a22")
            box(x, base + height / 2, 0.216, 0.375, height - 0.067, 0.031, wood)
            for y in (base, base + height):
                box(x, y, 0.215, 0.445, 0.025, 0.036, "905e3e" if arch else "486757")
        for i in range(7):
            box(
                sign * 0.693, 0.16 + 0.311 * i, 0.132, 0.226, 0.305, 0.259, stone if i % 2 or not arch else "afa28f"
            )
        box(sign * 0.693, 0.188, 0.167, 0.292, 0.39, 0.331, "8c8375")
        box(sign * 0.693, 2.16, 0.147, 0.315, 0.107, 0.34, "d7c6a9")
    box(0, 0.033, 0.192, 1.29, 0.233, 0.46, "7f7970")
    box(0, 2.142, 0.148, 1.24, 0.096, 0.19, wood)
    box(0, 1.096, 0.232, 0.27, 0.062, 0.052, "bf904e")
    box(0.457, 1.065, 0.221, 0.079, 0.205, 0.048, "322e2b")
    rod((0.457, 1.09, 0.247), (0.457, 1.09, 0.332), 0.037, "d8aa61")
    rod((0.457, 1.09, 0.329), (0.343, 1.09, 0.329), 0.024, "d8aa61")
    if arch:
        for i in range(15):
            a, b = i * pi / 15, (i + 1) * pi / 15
            wedge(0, 2.16, 0.145, 0, 0.61, a, b, 0.047, glass)
            wedge(
                0,
                2.16,
                0.144,
                0.568,
                0.909 if i == 7 else 0.813,
                a,
                b - 0.007,
                0.326 if i == 7 else 0.256,
                "d9c9aa" if i % 2 else stone,
            )
        for i in range(1, 8):
            a = i * pi / 8
            rod((0, 2.16, 0.191), (0.59 * cos(a), 2.16 + 0.59 * sin(a), 0.191), 0.016, "a58b63", 6)
        rod((0, 2.195, 0.159), (0, 2.195, 0.232), 0.088, "755437")
    else:
        box(0, 2.421, 0.118, 1.219, 0.462, 0.073, glass)
        for i in range(-3, 4):
            box(i * 0.203, 2.421, 0.182, 0.065 if abs(i) == 3 else 0.027, 0.484, 0.106, wood)
        for y, w, h, d in ((2.696, 1.58, 0.164, 0.275), (2.816, 1.741, 0.087, 0.344), (2.911, 1.889, 0.119, 0.45)):
            box(0, y, 0.142, w, h, d, stone)
        for sign in (-1, 1):
            box(sign * 0.696, 2.404, 0.146, 0.193, 0.476, 0.295, "b4a28c")
            box(sign * 0.461, 3.14, 0.158, 1.066, 0.133, 0.443, "d1c2a8", -sign * 0.398)
