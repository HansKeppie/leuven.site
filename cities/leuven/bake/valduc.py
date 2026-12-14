"""Refugiehuis van Valduc at Naamsestraat 46. Built with winkelstraten.py.

X runs towards Sint-Antoniusberg. The gable follows the splayed party line.
The 2009 view shows two kinds of upper windows and four roof lights. The
pale piers at pavement level still frame the entrance to Bar Bao.
"""

from blender_mesh import add, box, rod, save, sign


def valduc():
    brick, stone, chalk = "a3553d", "c6b8a7", "f0e9dc"
    zinc, slate, lead = "727776", "414c56", "343c44"
    glass, iron = "324961", "29302f"
    half, eave, depth, peak = 5.79, 9.54, 4.65, 13.42

    def right(d):
        return half + 0.308 * d

    def left(d):
        return -half + 0.213 * d

    def corner(edge, d, h):
        return (edge(d), h, -d)

    # A continuous face behind the reveals, returned down the hill into
    # the existing roof. Set the front beyond the 8 cm kink in the map.
    box(0, 6.625, 0.032, 2 * half, 5.83, 0.172, brick)
    for edge in (left, right):
        low = -0.52 if edge == right else 4.14
        add(
            [
                corner(edge, d, y)
                for d, y in [
                    (0, low),
                    (0, eave),
                    (depth, peak),
                    (depth * 2, eave),
                    (depth * 2, low),
                ]
            ],
            [(4, 3, 2, 1, 0) if edge == right else (0, 1, 2, 3, 4)],
            brick,
        )
    add(
        [
            corner(edge, depth * 2, y)
            for edge, y in [(left, 4.14), (left, eave), (right, eave), (right, 4.14)]
        ],
        [(0, 1, 2, 3)],
        brick,
    )
    save("ValducSteen")

    # Blue-grey ceramic tiles, stepped leading edges, folded flashing and
    # a ridge cap. The two ends diverge towards the rear of the parcel.
    for side in (-1, 1):
        for i in range(19):
            a = depth + side * depth * i / 19
            b = depth + side * depth * (i + 1) / 19
            top = peak - (peak - eave) * i / 19
            bottom = peak - (peak - eave) * (i + 1) / 19
            add(
                [
                    (left(a) - 0.05, top, -a),
                    (right(a) + 0.05, top, -a),
                    (right(b) + 0.05, bottom + 0.043, -b),
                    (left(b) - 0.05, bottom + 0.043, -b),
                    (left(b) - 0.05, bottom, -b),
                    (right(b) + 0.05, bottom, -b),
                ],
                [(0, 1, 2, 3), (3, 2, 5, 4)],
                (slate, "414953", "474e57", "3e4954")[i % 4],
            )
        for edge in (left, right):
            rod(
                corner(edge, depth, peak + 0.05),
                corner(edge, depth * (1 + side), eave + 0.04),
                0.084,
                zinc,
            )
    rod(corner(left, depth, peak + 0.074), corner(right, depth, peak + 0.074), 0.111, lead, 10)

    def skylight(x, d):
        def frame(w, l, lift, col):
            pts = []
            for signx, side in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
                t = d + side * l
                pts.append((x + signx * w, eave + t * (peak - eave) / depth + lift, -t))
            add(pts, [(0, 1, 2, 3)], col)

        frame(0.48, 0.521, 0.063, lead)
        frame(0.418, 0.471, 0.077, zinc)
        frame(0.359, 0.411, 0.088, "7291a5")

    for x in (-3.81, -2.14, -0.38):
        skylight(x, 0.9)
    skylight(3.21, 2.44)
    for y, h, d, col in [
        (3.782, 0.26, 0.374, stone),
        (3.948, 0.101, 0.48, chalk),
        (7.406, 0.113, 0.292, stone),
        (9.114, 0.168, 0.401, stone),
        (9.345, 0.293, 0.47, chalk),
        (9.51, 0.121, 0.614, zinc),
    ]:
        box(0, y, 0.144, 11.67, h, d, col)
    for i in range(-23, 24):
        box(i * 0.241, 9.164, 0.331, 0.111, 0.145, 0.116, chalk)
    for edge in (-1, 1):
        for i in range(20):
            box(
                edge * (5.669 - 0.061 * (i % 2)),
                4.12 + i * 0.25,
                0.145,
                0.242 + 0.12 * (i % 2),
                0.218,
                0.083,
                stone,
            )
    rod((5.682, -0.34, 0.238), (5.682, 9.44, 0.238), 0.069, zinc)
    for y in (1, 3.54, 5.08, 7.383, 8.94):
        box(5.682, y, 0.218, 0.173, 0.051, 0.172, iron)

    for i in range(-2, 3):
        x = i * 2.186
        for y, h in [(5.683, 2.394), (8.319, 0.986)]:
            box(x, y, 0.139, 1.42, h + 0.256, 0.136, stone)
            box(x, y, 0.216, 1.174, h, 0.028, iron)
            box(x, y, 0.241, 1.1, h - 0.109, 0.032, glass)
            for s in (-1, 1):
                box(x + s * 0.561, y, 0.283, 0.073, h, 0.088, chalk)
                box(x, y + s * (h / 2 - 0.039), 0.282, 1.159, 0.078, 0.086, chalk)
            box(x, y - h / 2 - 0.091, 0.29, 1.509, 0.112, 0.324, zinc)
            box(x, y + h / 2 + 0.108, 0.182, 1.544, 0.121, 0.202, stone)
            if h > 2:
                for j in range(7):
                    box(
                        x + (j - 3) * 0.199, y + h / 2 + 0.261, 0.129, 0.117, 0.218, 0.044, "79452f"
                    )
                for dy in (-0.714, 0.468):
                    box(x, y + dy, 0.286, 1.134, 0.071, 0.089, chalk)
            else:
                box(x, y, 0.29, 0.066, h, 0.095, chalk)

    # Limestone pilasters and recessed display windows. The fourth bay
    # from the left is the door with two lines of white lettering.
    box(0, 1.61, 0.043, 11.573, 4.14, 0.239, stone)
    for i in range(-2, 3):
        x = i * 2.186
        door = i == 1
        box(x, 1.818, 0.173, 1.86, 3.42, 0.056, iron)
        box(x, 1.853, 0.207, 1.769, 3.334, 0.04, "293031")
        box(x, 2.574, 0.236, 1.859, 0.083, 0.086, stone)
        if door:
            for a in (-1, 1):
                box(x + a * 0.657, 1.123, 0.284, 0.064, 2.756, 0.113, chalk)
            box(x, 2.478, 0.283, 1.34, 0.098, 0.114, chalk)
            box(x + 0.515, 1.026, 0.373, 0.04, 0.606, 0.063, iron)
        else:
            box(x, 0.008, 0.252, 1.899, 0.962, 0.203, stone)
            box(x, 0.523, 0.296, 1.944, 0.127, 0.326, chalk)
            # Shallow interior behind glass, with an oak counter and warm pendant lamps.
            box(x, 1.03, 0.242, 1.744, 0.084, 0.118, "a76b43")
            for j in (-1, 1):
                u = x + j * 0.498
                box(u, 2.26, 0.24, 0.017, 0.55, 0.017, iron)
                box(u, 2.015, 0.251, 0.233, 0.107, 0.064, "b77f44")
                box(u, 1.943, 0.251, 0.195, 0.052, 0.058, "ffe0ac")
                box(u, 0.74, 0.241, 0.093, 0.515, 0.058, "714831")
                box(u, 0.815, 0.27, 0.381, 0.072, 0.077, "c98650")
        if i in (-2, 1):
            y = 3.032 if door else 1.955
            sign("BAR", x, y + 0.193, 0.311, 1.03, 0.276, chalk)
            sign("BAO", x, y - 0.16, 0.311, 1.06, 0.273, chalk)
    for i in range(6):
        x = (i - 2.5) * 2.186
        box(x, 1.594, 0.228, 0.337, 4.086, 0.242, stone)
        box(x, 3.526, 0.257, 0.432, 0.224, 0.37, chalk)
        box(x, 3.391, 0.26, 0.414, 0.076, 0.386, zinc)
        for j in range(9):
            box(x, 0.183 + j * 0.35, 0.344, 0.331, 0.012, 0.02, "938779")
    save("Valduc")
    for i in range(-2, 3):
        x = i * 2.186
        add(
            [
                (x - 0.89, 0.17, 0.305),
                (x + 0.89, 0.17, 0.305),
                (x + 0.89, 3.519, 0.305),
                (x - 0.89, 3.519, 0.305),
            ],
            [(0, 1, 2, 3)],
            glass,
        )
    save("ValducGlas")
