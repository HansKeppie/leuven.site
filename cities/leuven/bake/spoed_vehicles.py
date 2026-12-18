"""Shared ambulance coachwork and a folding trolley for the level 00 bays."""

from math import cos, sin, pi
from blender_mesh import add, box, loft, move, oval, rod, sign, vertices

lemon, hi, green = "edec46", "eaff36", "067e56"
glass, reflection, metal, dark = "20384b", "416071", "b3bec2", "26303a"
black, red, blue, white, amber = "15191d", "e53430", "1a78d4", "e8f4f3", "f7a52f"


def tyre(side, z):
    start = len(vertices)
    # Axle along X. The radial section includes both sidewalls and the tread.
    x = side * 0.848
    loft(
        [
            (0, h, 0, r, r)
            for h, r in [
                (-0.134, 0.256),
                (-0.118, 0.323),
                (-0.091, 0.36),
                (0.091, 0.36),
                (0.118, 0.323),
                (0.134, 0.256),
            ]
        ],
        black,
        24,
    )
    loft(
        [
            (0, h * side, 0, r, r)
            for h, r in [(0.126, 0.243), (0.142, 0.236), (0.151, 0.192), (0.152, 0.078), (0.189, 0.067)]
        ],
        metal,
        24,
    )
    for k in range(8):
        a = k * pi / 4
        for radius, height, diameter in [(0.174, 0.152, 0.032), (0.098, 0.16, 0.012)]:
            p, q = radius * cos(a), radius * sin(a)
            rod((p, side * (height - 0.011), q), (p, side * (height + 0.004), q), diameter, dark)
    for i in range(start, len(vertices)):
        a, b, c = vertices[i]
        vertices[i] = (x + c, -z + b, 0.36 - a)


def body(*, moving=False):
    # Narrower roof with a swept windscreen and gently rounded corners.
    rings = [
        (0.785, 0.974, -2.87, 2.911),
        (1.034, 0.984, -2.886, 2.877),
        (1.314, 0.977, -2.889, 2.198),
        (1.45, 0.972, -2.887, 2.136),
        (2.126, 0.922, -2.87, 1.505),
        (2.391, 0.901, -2.859, 1.343),
        (2.547, 0.838, -2.805, 1.167),
        (2.619, 0.732, -2.72, 0.99),
    ]
    pts = []
    for h, w, a, b in rings:
        corners = [
            (-w + 0.118, a),
            (w - 0.118, a),
            (w, a + 0.123),
            (w, b - 0.16),
            (w - 0.123, b),
            (-w + 0.123, b),
            (-w, b - 0.16),
            (-w, a + 0.123),
        ]
        pts.extend((x, h, z) for x, z in corners)
    quads = []
    for i in range(len(rings) - 1):
        for j in range(1 if moving else 0, 8):
            k = i * 8 + j
            l = i * 8 + (j + 1) % 8
            quads.append((k, k + 8, l + 8, l))
    add(pts, quads + [tuple(range(56, 64))[::-1]], lemon, len(quads))
    box(0, 0.587, 0, 1.359, 0.576, 5.75, black)
    for side in (-1, 1):
        x = side * 0.911
        for a, b in [(-2.87, -2.32), (-1.39, 1.423), (2.347, 2.86)]:
            box(x, 0.547, (a + b) / 2, 0.146, 0.532, b - a, lemon)
            box(x, 0.671, (a + b) / 2, 0.175, 0.201, b - a + 0.022, dark)
        for z in (-1.857, 1.887):
            if not moving:
                tyre(side, z)
            for i in range(12):
                a, b = i * pi / 12, (i + 1) * pi / 12
                u, v = z + 0.468 * cos(a), z + 0.468 * cos(b)
                ya, yb = 0.357 + 0.462 * sin(a), 0.357 + 0.462 * sin(b)
                add(
                    [(x * 1.072, ya, u), (x * 1.072, yb, v), (x * 1.072, 0.831, v), (x * 1.072, 0.831, u)],
                    [(0, 1, 2, 3)],
                    lemon,
                )
                rod((side * 0.99, ya, u), (side * 0.99, yb, v), 0.036, dark)
    box(0, 0.501, 2.652, 1.92, 0.351, 0.536, dark)
    box(0, 0.465, -2.82, 1.973, 0.281, 0.312, dark)
    box(0, 0.296, -2.964, 1.568, 0.061, 0.31, metal)
    box(0, 0.307, -3.043, 1.499, 0.066, 0.132, black)


def side_details(side, number):
    x = side * 0.987
    for row in range(2):
        for n in range(10):
            box(x, 0.971 + row * 0.346, -2.475 + 0.505 * n, 0.023, 0.34, 0.496, hi if (row + n) % 2 else green)
    box(x, 0.813, -0.149, 0.03, 0.045, 5.303, white)
    for z in [-2.471, -1.381, -0.2, 1.353, 2.45]:
        box(side * 1.003, 0.678, z, 0.027, 0.063, 0.138, amber)
    # Sliding door rail and step.
    box(x, 1.447, -1.894, 0.019, 0.04, 1.52, metal)
    box(x, 1.467, -1.89, 0.025, 0.02, 1.52, dark)
    for z in [0.49, -1.097]:
        box(x, 1.408, z, 0.018, 1.876, 0.022, green)
    for z in [0.374, 0.625]:
        box(side * 1.007, 1.305, z, 0.047, 0.061, 0.143, black)
    for z in [-1.12, -0.031, 1.199]:
        box(side * 1.003, 0.315, z, 0.197, 0.041, 0.067, metal)
    box(side * 1.052, 0.343, 0.012, 0.16, 0.064, 2.413, metal)
    box(side * 1.052, 0.381, 0.012, 0.122, 0.021, 2.389, dark)
    # Glass and mirror stalks.
    pts = [(x, 1.39, 0.585), (x, 1.39, 1.99), (0.936 * side, 2.121, 1.36), (0.936 * side, 2.121, 0.585)]
    add(pts, [(0, 1, 2, 3)], glass)
    for a, b in zip(pts, pts[1:] + pts[:1]):
        rod(a, b, 0.022, black)
    rod((side * 0.99, 1.46, 1.757), (side * 1.173, 1.52, 1.823), 0.039, black)
    box(side * 1.175, 1.604, 1.829, 0.163, 0.327, 0.155, dark)
    box(side * 1.175, 1.629, 1.747, 0.13, 0.224, 0.017, reflection)
    box(side * 1.175, 1.568, 1.91, 0.127, 0.039, 0.014, amber)
    # Medical cross and service number, without operator branding.
    box(side * 0.962, 1.893, -0.323, 0.059, 0.55, 0.172, green)
    box(side * 0.962, 1.893, -0.323, 0.059, 0.169, 0.555, green)
    box(side * 0.956, 1.889, -2.165, 0.069, 0.471, 0.739, red)
    sign("112", side * 0.996, 1.888, -2.165, 0.528, 0.269, white, side * pi / 2)
    sign("AMBULANCE", side * 0.997, 1.906, -1.194, 1.026, 0.126, green, side * pi / 2)
    sign(number, side * 0.957, 2.279, -0.275, 0.372, 0.128, dark, side * pi / 2)


def cab(number):
    # Sloped glass and hood follow the body rings.
    glass_edge = [(-0.872, 1.351, 2.216), (0.872, 1.351, 2.216), (0.776, 2.105, 1.551), (-0.776, 2.105, 1.551)]
    add(glass_edge, [(0, 1, 2, 3)], glass)
    for a, b in zip(glass_edge, glass_edge[1:] + glass_edge[:1]):
        rod(a, b, 0.026, dark)
    for x in [-0.709, 0.051]:
        rod((x, 1.382, 2.213), (x + 0.648, 1.447, 2.16), 0.014, dark)
    for side in [-1, 1]:
        side_details(side, number)
        box(0.743 * side, 0.933, 2.854, 0.417, 0.212, 0.118, dark, 0.201 * side)
        box(0.754 * side, 0.947, 2.919, 0.364, 0.158, 0.014, metal, 0.201 * side)
        for u in [-0.092, 0.047]:
            oval(side * (0.76 + u), 0.95 + u * 0.19, 2.94, 0.054, 0.048, 0.021, white)
        box(0.764 * side, 0.547, 2.93, 0.232, 0.088, 0.034, black)
        box(0.764 * side, 0.555, 2.959, 0.143, 0.044, 0.026, white)
        box(side * 0.531, 2.623, 0.683, 0.267, 0.119, 0.243, blue)
    box(0, 0.815, 2.902, 1.088, 0.47, 0.084, dark)
    for i in range(5):
        box(0, 0.671 + i * 0.078, 2.958, 0.967, 0.019, 0.014, "606f77")
    for x in [-0.36, 0.36]:
        box(x, 0.845, 2.969, 0.138, 0.059, 0.017, blue)
    box(0, 2.632, 0.744, 1.419, 0.121, 0.232, dark)
    for i in range(8):
        box((i - 3.5) * 0.167, 2.654, 0.873, 0.154, 0.087, 0.052, blue if i not in (3, 4) else white)
    start = len(vertices)
    sign("AMBULANCE", 0, 0, 0, 1.133, 0.163, green)
    for i in range(start, len(vertices)):
        x, _, y = vertices[i]
        vertices[i] = (x, -2.508 + 0.917 * y, 1.229 + 0.399 * y)
    for s in [-1, 1]:
        box(0, 0.466, 2.952 if s == 1 else -2.985, 0.54, 0.127, 0.021, white)
        sign("UZ " + number, 0, 0.464, 2.967 if s == 1 else -3.001, 0.386, 0.088, red, 0 if s == 1 else pi)


def tail():
    for s in [-1, 1]:
        x = s * 0.412
        box(x, 1.518, -2.896, 0.808, 1.837, 0.052, lemon)
        box(x, 1.853, -2.93, 0.683, 0.653, 0.03, dark)
        box(x, 1.853, -2.948, 0.628, 0.593, 0.023, glass)
        box(x, 1.719, -2.966, 0.622, 0.073, 0.018, reflection)
        for i in range(3):
            y = 0.613 + i * 0.237
            u, v = s * 0.017, s * 0.811
            add(
                [(u, y + 0.217, -2.937), (u, y + 0.339, -2.937), (v, y + 0.128, -2.937), (v, y + 0.006, -2.937)],
                [(0, 1, 2, 3)],
                red,
            )
        for y in [0.795, 2.243]:
            box(0.811 * s, y, -2.97, 0.115, 0.051, 0.056, dark)
        for i, col in enumerate((red, white, amber, red)):
            box(s * 0.895, 0.707 + 0.134 * i, -2.886, 0.112, 0.129, 0.054, col)
        box(0.571 * s, 2.49, -2.858, 0.309, 0.129, 0.124, blue)
    box(0, 1.519, -2.926, 0.023, 1.813, 0.019, dark)
    sign("112", 0.398, 1.876, -2.97, 0.384, 0.215, white, pi)
    sign("AMBULANCE", 0, 2.326, -2.943, 1.33, 0.149, green, pi)
    box(0.106, 1.414, -2.963, 0.154, 0.068, 0.064, dark)


def ambulance(x, z, reverse, number):
    start = len(vertices)
    body()
    cab(number)
    tail()
    move(start, x, 0, z, pi if reverse else 0)


def trolley(x, z):
    # A transport cot parked with its legs scissored down.
    start = len(vertices)
    for s in [-1, 1]:
        a = 0.237 * s
        rod((a, 0.217, -0.788), (a, 0.217, 0.788), 0.025, metal)
        for t in [-1, 1]:
            d = t * 0.713
            rod((a, 0.202, d), (a, 0.111, d), 0.03, metal)
            rod((a - 0.035, 0.087, d), (a + 0.035, 0.087, d), 0.087, black, 14)
            rod((a - 0.038, 0.087, d), (a + 0.038, 0.087, d), 0.046, metal)
            rod((a, 0.219, d), (a, 0.527, -d), 0.021, amber)
            rod((a, 0.537, d), (a, 0.727, d), 0.02, metal)
        rod((a, 0.727, -0.713), (a, 0.727, 0.713), 0.018, metal)
        rod((a, 0.55, -0.953), (a, 0.55, 0.953), 0.03, amber)
    box(0, 0.582, 0, 0.443, 0.071, 1.79, blue)
    box(0, 0.645, -0.615, 0.364, 0.088, 0.333, white)
    for d in [-0.334, 0.311]:
        box(0, 0.628, d, 0.466, 0.016, 0.076, dark)
    move(start, x, 0, z)
