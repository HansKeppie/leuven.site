"""Victor Broosplein and Vaartkom 1A–23. Local Y is above the 18.73 m quay.

The raised terrace on the warehouse uses its own frame. Everywhere else
X increases along the north bank and +Z looks towards the water.
"""

from math import pi
from blender_mesh import add, box, rod, sign, turned, move, vertices
from quay_shops import handle, panes

BRICK = "ad513d"
LIGHT = "eeeae0"
ALU = "b9c1be"
INK = "242528"
BLUE = "2055ae"


def terrace(x, y, d, fabric):
    # The rear two feet sit up the grade from the front pair.
    rod((x, y - 0.14, d), (x, y + 2.94, d), 0.029, "976342")
    edge = [(x + dx * 1.35, y + 2.37, d + dz * 1.35) for dx, dz in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
    for i, a in enumerate(edge):
        b = edge[(i + 1) % 4]
        add([a, b, (x, y + 2.88, d)], [(0, 1, 2)], fabric)
        rod(a, (x, y + 2.61, d), 0.014, "79533d", 5)
    turned(x, y, d, [(-0.09, 0.29), (0.05, 0.29), (0.16, 0.06), (0.677, 0.06), (0.701, 0.41), (0.749, 0.41)], INK)
    for s in [-1, 1]:
        a = x + s * 0.73
        for offset in [-0.11, 0, 0.11]:
            box(a + offset, y + 0.447, d, 0.103, 0.051, 0.435, INK)
        for dx in [-0.171, 0.171]:
            for dz in [-0.177, 0.177]:
                rod((a + dx, y + 0.432, d + dz), (a + dx * 1.19, y - 0.14, d + dz), 0.019, INK, 5)
        for dz in [-0.195, 0.195]:
            rod((a + s * 0.16, y + 0.43, d + dz), (a + s * 0.247, y + 0.862, d + dz), 0.016, INK, 6)
        for j in range(3):
            box(a + s * (0.205 + 0.017 * j), y + 0.69 + j * 0.073, d, 0.031, 0.06, 0.42, INK)


def cafe_entrepot():
    # Keep both loading bays to the right of the café clear.
    for x, ground in [(-4.83, 0.354), (-1.27, 0.383), (7.22, 0.43)]:
        terrace(x, ground, 4.24, "353436")
    for x in [-1.29, 3.08]:
        box(x, 0.642, 0.527, 4.18, 0.685, 0.18, "73675a")
        for i in range(4):
            box(x, 0.47 + i * 0.142, 1.719 - i * 0.334, 3.84, 0.149, 0.344, "9c9284")
        for side in [-1, 1]:
            for d, y in [(1.714, 0.49), (0.702, 0.917)]:
                rod((x + 1.754 * side, y, d), (x + 1.754 * side, y + 0.978, d), 0.023, INK)
            rod((x + 1.754 * side, 1.468, 1.714), (x + 1.754 * side, 1.895, 0.702), 0.028, INK)
    x = 7.45
    box(x, 2.1, 0.607, 3.82, 1.132, 0.081, "eee8db")
    box(x, 2.1, 0.657, 3.66, 1.017, 0.03, "33433e")
    sign("CAFÉ ENTREPOT", x, 2.232, 0.68, 3.08, 0.305, LIGHT)
    sign("VAARTKOM  4", x, 1.87, 0.68, 1.43, 0.134, LIGHT)


def hop():
    # The southwest corner is in the packed building tile. A deeper set
    # of doors at number 1 separates HOP from the next shop.
    x = -80.34
    box(x, 9.51, -25.362, 20.55, 19.65, 14.31, BRICK)
    box(x, 19.371, -25.362, 20.74, 0.178, 14.62, LIGHT)
    for a, width in [(-87.706, 4.59), (-82.19, 5.057)]:
        panes(a, -18.132, 0.492, 5.029, width, 5, ALU, 3.91, 0.052)
        box(a, 4.01, -18.009, width + 0.052, 0.584, 0.075, "c5c6bf")
        for i in [-2, -1, 0, 1, 2]:
            box(a + i * width / 5, 2.628, -18.089, width / 5 - 0.085, 2.044, 0.019, "828e80")
        for i in [-1, 0, 1]:
            box(a + 1.42 * i, 3.702, -17.968, 1.226, 0.036, 0.089, "ffe2ad")
    # Continue the casements along the west return of the brick block.
    start = len(vertices)
    for u in (-2.15, -6.24, -10.38):
        panes(u, 0.063, 6.18, 8.107, 3.142, 3, ALU, None, 0.051)
        for j in range(4):
            h = 9.677 + 2.535 * j
            panes(u, 0.063, h, h + 1.305, 1.534, 2, ALU, None, 0.043)
    move(start, -90.615, 0, -18.207, -pi / 2)
    # Keep the branding at eye level. The current word mark is blue.
    for s in [-1, 1]:
        start = len(vertices)
        handle(-82.19 + s * 0.361, -18.036, ALU)
        move(start, 0, 0.494, 0)
        box(-82.19 + s * 0.51, 1.726, -18.018, 0.054, 2.38, 0.065, ALU)
        box(-82.19 + s * 2.022, 1.195, -17.989, 0.91, 0.216, 0.043, INK)
    box(-82.19, 2.926, -18.018, 1.072, 0.052, 0.065, ALU)
    sign("1A", -79.239, 2.087, -18.115, 0.257, 0.153, LIGHT)
    sign("HOP", -87.707, 2.254, -18.046, 0.793, 0.378, "283bbe")
    sign("GASTROBAR", -87.707, 1.947, -18.046, 0.831, 0.101, INK)
    panes(-74.11, -18.139, 0.468, 4.88, 7.634, 7, ALU, 4.13, 0.061)
    for s in [-1, 1]:
        rod((-74.11 + s * 1.14, 0.36, -17.53), (-74.11 + s * 0.13, 5.013, -17.53), 0.201, LIGHT)
    box(-74.11, 5.054, -17.653, 7.942, 0.29, 1.191, LIGHT)
    for a, width in [(-87.706, 4.59), (-82.19, 5.057), (-77.772, 1.96), (-74.034, 3.352)]:
        panes(a, -18.136, 6.18, 8.107, width, 3 if width > 4 else 2, ALU, None, 0.052)
        box(a, 6.126, -18.052, width + 0.192, 0.044, 0.276, ALU)
    for i in range(4):
        y = 9.241 + i * 2.535
        for a, w in [(-85.036, 1.2), (-82.327, 1.272), (-76.743, 1.556), (-72.738, 1.216)]:
            panes(a, -18.14, y + 0.436, y + 1.741, w, 2, ALU, None, 0.042)
        for a in [-88.652, -79.366]:
            panes(a, -18.14, y + 0.079, y + 2.163, 3.11, 3, ALU, None, 0.052)
            box(a, y, -17.659, 3.576, 0.17, 1.381, LIGHT)
            for dx in [-1.68, 0, 1.68]:
                box(a + dx, y + 0.542, -17.013, 0.028, 0.97, 0.04, ALU)
            for h in [0.256, 0.534, 0.821, 0.998]:
                box(a, y + h, -17.013, 3.423, 0.032, 0.032, ALU)
    for a in [-88.431, -85.869, -79.986]:
        for dx in [-0.811, 0.811]:
            box(a + dx, 0.765, -17.62, 0.057, 0.665, 0.382, INK)
        for i in range(3):
            box(a, 1.079, -17.812 + 0.132 * i, 2.221, 0.056, 0.117, "bb8853")
            box(a, 1.214 + i * 0.117, -17.864, 2.221, 0.106, 0.064, "ab7547")


def arcade(left, right, d, bays):
    # The first floor sits behind a deep band of white concrete.
    w = (right - left) / bays
    x = (right + left) / 2
    box(x, 4.476, d + 0.881, right - left, 0.952, 1.56, LIGHT)
    box(x, 6.712, d + 0.884, right - left, 0.207, 1.85, LIGHT)
    for i in range(bays + 1):
        a = left + w * i
        box(a, 3.257, d + 1.231, 0.88, 7.03, 0.921, BRICK)
        if i < bays:
            for offset in [-1, 1]:
                turned(a + w * 0.5 + offset * 1.351, 3.98, d + 1.111, [(0, 0.095), (0.041, 0.107)], "ffe8ad", 8)


def emblem(x, y, z, arrow):
    r = 0.442
    rod((x, y, z - 0.015), (x, y, z), r, LIGHT, 28)
    if not arrow:
        sign("N", x, y, z + 0.016, 0.738, 0.666, INK)
        return
    box(x, y, z + 0.018, 0.604, 0.097, 0.022, INK)
    for s in [-1, 1]:
        box(x + arrow * 0.186, y + s * 0.117, z + 0.021, 0.368, 0.104, 0.022, INK, -s * arrow * 0.78)


def axon():
    arcade(-24.7, -11.97, -16.55, 2)
    x, d = -18.335, -16.451
    step = 1.273
    panes(x, d, 0.438, 6.61, 12.73, 10, ALU, 3.65, 0.054)
    # Mount the two blue panels just inside the arcade. A sign on the
    # rear glazing disappears behind the concrete from the pavement.
    for a in [-21.5175, -15.1525]:
        box(a, 5.782, -15.23, 5.485, 1.657, 0.036, BLUE)
    sign("Check-in", -21.5175, 5.913, -15.191, 4.491, 0.81, LIGHT)
    emblem(-15.1525, 5.913, -15.191, -1)
    sign("5", x + 4.46, 1.987, -16.307, 0.136, 0.178, LIGHT)
    for s in [-1, 1]:
        a = x + step * 4.5 * s
        box(a, 2.053, d + 0.055, 1.187, 3.162, 0.041, BLUE if s > 0 else "384654")
        emblem(a, 1.956, d + 0.095, -s)
        logo = x + step * (-3.5 if s < 0 else 1.5)
        for dx in [-0.522, 0.522]:
            box(logo + dx, 2.078, d + 0.071, 0.012, 1.027, 0.023, LIGHT)
        for dy in [-0.512, 0.512]:
            box(logo, 2.078 + dy, d + 0.071, 1.052, 0.012, 0.024, LIGHT)
        sign("UNIGLOBE", logo, 1.969, d + 0.086, 0.92, 0.16, LIGHT)
        sign("Axon Travel", logo + 0.155, 1.714, d + 0.087, 0.62, 0.094, LIGHT)
    for x1 in [-25.974]:
        box(x1, 3.278, -16.468, 2.604, 6.919, 0.089, "383838")
        for i in range(13):
            box(x1, 0.498 + i * 0.187, -16.389, 2.15 - i * 0.071, 0.036, 0.053, "817468")
    door = x + 3 * step
    box(door, 2.826, -16.335, step * 2, 0.056, 0.073, ALU)
    for s in [-1, 1]:
        a = door + s * step * 0.5
        for dx in [-0.501, 0.501]:
            rod((a + dx, 1.482, -16.391), (a + dx, 1.482, -16.226), 0.021, ALU)
        rod((a - 0.544, 1.482, -16.226), (a + 0.544, 1.482, -16.226), 0.024, ALU)
    for x1 in [-28.253, -11.001]:
        box(x1, 3.212, -16.404, 1.458, 6.87, 0.112, BRICK)


def noordoever():
    arcade(0.211, 27.071, -16.53, 4)
    for i in range(4):
        a = 3.5685 + i * 6.715
        panes(a, -16.43, 0.642 if i < 2 else 1.211, 6.635, 6.715, 6, INK, 3.895, 0.049)
    # Right-hand doors and the circular white N on the dark glazing.
    door = 22.594
    box(door, 3.612, -16.311, 2.268, 0.079, 0.092, ALU)
    for dx in [-1.12, 0, 1.12]:
        box(door + dx, 2.468, -16.308, 0.061, 2.346, 0.098, ALU)
    for s in [-1, 1]:
        a = door + 1.12 * s * 0.5
        box(a, 2.272, -16.227, 0.952, 0.036, 0.052, "b49262")
        for dx in [-0.421, 0.421]:
            box(a + dx, 2.272, -16.277, 0.026, 0.041, 0.127, ALU)
    sign("NOORDOEVER", door, 3.123, -16.219, 1.852, 0.238, LIGHT)
    for x in [14.2, 18.678, 26.511]:
        emblem(x, 3.061, -16.353, 0)
    for a in [13.641, 20.356]:
        for dx in [-0.191, 0.191]:
            x = a + dx
            box(x, 2.837, -14.814, 0.349, 0.517, 0.059, INK)
            box(x, 2.837, -14.776, 0.309, 0.47, 0.03, LIGHT)
            for i in range(5):
                box(x, 2.991 - i * 0.074, -14.751, 0.225 - (i % 2) * 0.049, 0.012, 0.021, INK)
    for x, ground in [(14.685, 1.097), (18.775, 1.055), (25.049, 0.992)]:
        terrace(x, ground, -13.303, "e8dfc7")
    # The two western bays are part of another unit.
    for a in [3.5685, 10.2835]:
        box(a, 1.196, -16.38, 6.61, 0.71, 0.027, "93b1cc")
    panes(-1.793, -16.401, 0.41, 6.541, 3.917, 3, ALU, 3.32, 0.06)


def office_row():
    # Keep a continuous row of narrow windows above 19, 21 and 23.
    box(65.406, 5.115, -16.147, 60.759, 3.375, 0.286, "924533")
    for j in range(15):
        panes(37.08 + 4.042 * j, -15.936, 4.746, 5.956, 3.096, 3, INK, None, 0.058)
    for a, w, n in [(47.103, 23.876, 10), (84.24, 22.94, 10)]:
        panes(a, -16.034, 0.112, 3.526, w, n, INK, 3.133, 0.06)
        for i in range(4):
            x = a + w * (i / 4 - 0.5)
            box(x, 1.713, -15.948, 0.67, 3.679, 0.645, "d7d1c5")
    for x in [60.358, 74.028]:
        box(x, 1.754, -16.052, 2.347, 3.522, 0.139, "433e39")
        panes(x, -15.965, 0.168, 3.241, 1.912, 2, INK, 2.583, 0.069)
    for a in [61.476, 70.218, 72.821]:
        box(a, 1.76, -15.887, 0.774, 3.531, 0.498, "d7d1c5")
    # The old shop point at 54.98 was in the adjoining property.
    panes(64.673, -16.033, 0.191, 3.48, 5.72, 3, INK, 3.126, 0.061)
    panes(68.699, -16.033, 0.191, 3.48, 2.33, 1, INK, 3.126, 0.061)
    panes(71.527, -16.033, 0.186, 3.48, 1.956, 1, INK, 3.126, 0.06)
    # June 2024, viewed from Havenkant. A strip of clear glass runs
    # between the upper and lower bands of green privacy film.
    for j in range(3):
        a = 62.766 + j * 1.907
        box(a, 1.139, -15.982, 1.834, 0.943, 0.025, "658984")
        box(a, 2.51, -15.982, 1.834, 0.988, 0.025, "82a9a0")
    box(71.527, 1.438, -15.979, 1.875, 1.708, 0.048, "658984")
    box(71.527, 2.675, -15.979, 1.875, 0.646, 0.048, "82a9a0")
    door = 68.58
    box(door, 2.604, -15.93, 2.093, 0.082, 0.076, INK)
    for dx in [-1.047, 0, 1.047]:
        box(door + dx, 1.423, -15.912, 0.071, 2.488, 0.118, INK)
    for dx in [-0.113, 0.113]:
        handle(door + dx, -15.921, ALU)
    sign("23", 68.056, 1.708, -15.916, 0.568, 0.451, LIGHT)
    box(61.476, 1.273, -15.572, 0.406, 0.396, 0.143, "67686a")
    box(61.476, 1.342, -15.491, 0.351, 0.036, 0.052, ALU)
