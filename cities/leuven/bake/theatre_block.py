"""Bondgenotenlaan 17–25, fitted between the surveyed party walls of 30CC."""

from math import atan2, cos, hypot, pi, sin

from blender_mesh import add, box, rod, save, turned, vertices

cream, chalk, warm = "c9beab", "e4ddcb", "c4b397"
glass, iron, slate, shade = "324e65", "35322c", "4b535d", "867b68"
quad = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def along(edge, site, draw):
    """Build facing +Z locally, then bring all five fronts into the theatre frame."""
    x, z, a, b = edge
    start = len(vertices)
    draw(hypot(a - x, b - z))
    angle = atan2(z - b, a - x) - site["yaw"]
    u, d = (x + a) / 2 - site["x"], (z + b) / 2 - site["z"]
    c, s = cos(site["yaw"]), sin(site["yaw"])
    for i in range(start, len(vertices)):
        xx, yy, h = vertices[i]
        vertices[i] = (
            u * c - d * s + xx * cos(angle) - yy * sin(angle),
            -u * s - d * c + xx * sin(angle) + yy * cos(angle),
            h,
        )


def band(w, y, d, h, tone=chalk):
    box(0, y, d / 2 - 0.02, w + 0.062, h, d + 0.08, tone)


def archway(w, r):
    # The opening is cut through the whole depth, with a second ring of
    # radial stones framing it. The two jambs also appear in porticoFixtures.
    y = 3.92
    for side in (-1, 1):
        cx = side * (w / 2 + r) / 2
        box(cx, 1.77, -0.4, w / 2 - r + 0.02, 4.33, 0.94, shade)
        for k in range(9):
            box(cx, (k + 0.5) * y / 9, -0.36, w / 2 - r + 0.04, y / 9 - 0.02, 1.02, cream)
        box(cx, 0.26, -0.36, w / 2 - r + 0.16, 1, 1.13, shade)
        box(cx, 0.78, -0.36, w / 2 - r + 0.2, 0.12, 1.17, chalk)
    for k in range(21):
        a, b = k * pi / 21, (k + 1) * pi / 21

        def arc(t, radius):
            return radius * cos(t), y + radius * sin(t)

        x1, h1 = arc(a, r)
        x2, h2 = arc(b, r)
        path = [(x1, h1), (x1, 6.91), (x2, 6.91), (x2, h2)]
        add([(x, h, z) for z in (-0.87, 0.13) for x, h in path], quad, cream)
        outer = r + (0.87 if k == 10 else 0.49)
        path = [arc(a, r), arc(a + 0.009, outer), arc(b - 0.009, outer), arc(b, r)]
        add([(x, h, z) for z in (0.12, 0.34 if k == 10 else 0.236) for x, h in path], quad, chalk)
    for side in (-1, 1):
        for k in range(7):
            box(side * (w / 2 + r) / 2, y + (k + 0.5) * 0.428, -0.37, w / 2 - r + 0.02, 0.414, 1.02, cream)
    for h, d, thick, tone in [
        (6.86, 0.24, 0.14, shade),
        (7.02, 0.37, 0.22, chalk),
        (7.28, 0.26, 0.38, cream),
        (7.51, 0.43, 0.13, chalk),
        (8.42, 0.29, 0.12, cream),
        (8.54, 0.34, 0.08, chalk),
    ]:
        band(w, h, d, thick, tone)
    for x in (-w / 2 + 0.24, 0, w / 2 - 0.24):
        box(x, 7.99, -0.015, 0.487, 0.853, 0.608, cream)
        box(x, 8.52, -0.015, 0.569, 0.143, 0.683, chalk)
    for side in (-1, 1):
        for i in range(7):
            turned(
                side * (0.28 + (i + 0.5) * (w / 2 - 0.56) / 7),
                7.54,
                0.055,
                [(0, 0.106), (0.127, 0.081), (0.39, 0.127), (0.57, 0.059), (0.683, 0.071), (0.828, 0.118)],
                chalk,
                6,
            )
    turned(
        0,
        8.6,
        0,
        [(0, 0.207), (0.132, 0.154), (0.302, 0.091), (0.507, 0.25), (0.681, 0.192), (0.789, 0.083)],
        iron,
        8,
    )


def window(x, y, w, h, z=0.171, trim=chalk, curve=0.12, split=True):
    box(x, y + h / 2, z, w + 0.18, h + 0.178, 0.105, shade)
    box(x, y + h / 2, z + 0.076, w, h, 0.064, glass)
    for side in (-1, 1):
        box(x + side * (w + 0.049) / 2, y + h / 2, z + 0.119, 0.089, h + 0.036, 0.123, trim)
    if split:
        box(x, y + h / 2, z + 0.115, 0.049, h, 0.067, trim)
    box(x, y + h * 0.739, z + 0.116, w, 0.055, 0.073, trim)
    box(x, y - 0.05, z + 0.137, w + 0.32, 0.105, 0.264, cream)
    # Shallow segmental heads, flush rectangular transoms on the later building.
    n = 6 if curve else 1

    def top(j):
        t = j / n
        return (x + (t - 0.5) * (w + 0.119), y + h + curve * (4 * t * (1 - t) - 1))

    for i in range(n):
        a, b = top(i), top(i + 1)
        box(
            (a[0] + b[0]) / 2,
            (a[1] + b[1]) / 2,
            z + 0.143,
            hypot(b[1] - a[1], b[0] - a[0]) + 0.016,
            0.127,
            0.149,
            trim,
            atan2(b[1] - a[1], b[0] - a[0]),
        )


def rail(w, y, bow, center=0, depth=0.48):
    n = round(w / 0.165)
    for i in range(n + 1):

        def at(j, h):
            t = j / n - 0.5
            return center + t * w, y + h, depth + bow * (1 - 4 * t * t)

        x, _, z = at(i, 0)
        box(x, y + 0.466, z, 0.027, 0.91, 0.029, iron)
        if i % 2 == 0:
            box(x, y + 0.416, z, 0.112, 0.112, 0.044, iron, pi / 4)
        if i == n:
            continue
        for h in (0.114, 0.806, 0.925):
            rod(at(i, h), at(i + 1, h), 0.025 if h == 0.925 else 0.016, iron, 4)
        if i in (0, n - 1):
            rod((x, y + 0.925, 0.187), at(0 if i == 0 else n, 0.925), 0.027, iron, 5)


def decock(w):
    # Number 17. Mezzanine below a continuous balustrade on paired consoles.
    box(0, 10.06, 0.045, w, 13.12, 0.196, warm)
    for y in (3.64, 6.64, 7.36, 11.38, 11.62, 15.28, 15.67, 16.56):
        band(w, y, 0.356, 0.16)
    for x in (-2.991, -0.994, 0.994, 2.991):
        box(x, 9.34, 0.173, 0.434, 11.41, 0.18, cream)
        for h in (6.45, 7.02, 11.23, 14.962):
            box(x, h, 0.238, 0.526, 0.296, 0.298, chalk)
        box(x, 6.999, 0.509, 0.313, 0.602, 0.697, shade)
        box(x, 6.672, 0.369, 0.27, 0.39, 0.409, cream)
        box(x, 7.905, 0.876, 0.405, 0.903, 0.32, warm)
    for y, h in ((3.99, 2.232), (7.575, 3.151), (11.939, 2.795)):
        for x in (-1.994, 0, 1.994):
            window(x, y, 1.382, h, trim=iron, curve=0)
    band(w, 7.351, 1.071, 0.24)
    band(w, 8.287, 1.023, 0.139, warm)
    for i in range(19):
        turned(
            (i - 9) * 0.304, 7.466, 0.89, [(0, 0.093), (0.247, 0.114), (0.495, 0.051), (0.771, 0.092)], shade, 6
        )
    for i in range(12):
        box((i - 5.5) * 0.542, 16.092, 0.133, 0.372, 0.38, 0.106, cream, pi / 4)


def sandoz(w):
    # Number 19 turns through 43 degrees. Three glazed leaves follow the
    # curve of each projecting bay, directly below the bowed balcony rail.
    box(0, 8.04, 0.018, w + 0.113, 9.047, 0.204, "ddd5c5")
    for h in (3.667, 4.282, 7.736, 11.601, 12.129, 12.479):
        band(w, h, 0.357, 0.167)
    for side in (-1, 1):
        box(side * (w / 2 - 0.133), 8.125, 0.144, 0.268, 8.822, 0.15, cream)
        if w > 5:
            window(side * 2.35, 4.414, 1.083, 2.833)
            window(side * 2.35, 8.19, 1.083, 2.64)
    if w > 5:
        # The display continues around the bevel. Leave the existing mapped
        # shopfront beneath the shorter, street-facing bay untouched.
        box(0, 1.748, 0.05, w, 3.8, 0.192, shade)
        for x in (-2.514, -1.257, 0, 1.257, 2.514):
            window(x, 0.467, 1.151, 2.615, trim=iron, curve=0, split=False)
        # The blue awning folds past the display glazing, with a slim valance.
        add(
            [
                (side * (w / 2 - 0.48), h, z)
                for z, h in [(0.19, 3.546), (1.37, 2.921), (1.37, 2.847), (0.19, 3.461)]
                for side in (-1, 1)
            ],
            [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6), (0, 2, 4, 6), (1, 7, 5, 3)],
            "273c60",
        )
        box(0, 2.854, 1.37, w - 0.96, 0.179, 0.052, "293d64")
        box(0, 2.79, 1.405, w - 0.963, 0.021, 0.021, chalk)
        for i in (-1, 0, 1):
            x = i * (w / 2 - 0.514)
            rod((x, 3.548, 0.194), (x, 2.921, 1.376), 0.017, cream, 5)
            rod((x, 2.416, 0.182), (x, 2.842, 1.349), 0.024, iron, 5)
        for side in (-1, 1):
            box(side * (w / 2 - 0.223), 1.653, 0.145, 0.403, 3.763, 0.331, cream)
    window(0, 7.988, 2.137, 2.944, curve=0.18)
    for x in (-0.736, 0.736):
        box(x, 9.372, 0.32, 0.067, 2.85, 0.077, chalk)
    for i in (-1, 0, 1):
        start = len(vertices)
        box(0, 5.864, 0.1, 1.134, 3.806, 0.383, cream)
        window(0, 4.463, 0.886, 2.907, 0.309)
        for y in (4.144, 7.658):
            box(0, y, 0.307, 1.206, 0.17, 0.576, chalk)
        for j in range(start, len(vertices)):
            a, b, h = vertices[j]
            yaw = i * 0.461
            vertices[j] = (
                i * 1.019 + a * cos(yaw) - b * sin(yaw),
                -0.376 + abs(i) * 0.235 + a * sin(yaw) + b * cos(yaw),
                h,
            )
    box(0, 4.045, 0.768, 0.272, 0.25, 0.06, "9d3828")
    box(0, 4.045, 0.806, 0.171, 0.051, 0.035, chalk)
    box(0, 4.045, 0.806, 0.051, 0.172, 0.035, chalk)
    rail(3.296, 7.745, 0.604, depth=0.427)


def minit(w):
    # Three tall French doors open above a single swept balcony. The next
    # storey has individual iron guards. The roof starts below the tile's cap.
    box(0, 7.676, 0.04, w + 0.113, 8.333, 0.215, "c5bdae")
    band(w, 3.873, 0.668, 0.17, shade)
    band(w, 4.018, 0.881, 0.14)
    band(w, 11.671, 0.393, 0.18)
    for x in (-2.041, 0, 2.041):
        window(x, 4.131, 1.123, 2.738)
        window(x, 7.693, 1.123, 2.631)
        rail(1.362, 7.67, 0.054, x)
        for side in (-1, 1):
            box(x + side * 0.483, 7.469, 0.269, 0.113, 0.309, 0.361, shade)
            box(x + side * 0.483, 3.749, 0.399, 0.132, 0.376, 0.544, shade)
    rail(w - 0.643, 4.068, 0.183, depth=0.696)
    for side in (-1, 1):
        x = side * (w / 2 - 0.192)
        box(x, 7.849, 0.181, 0.341, 7.562, 0.224, cream)
        for h in (10.681, 10.95, 11.242):
            box(x, h, 0.19, 0.497, 0.176, 0.315, chalk)


def brick(w):
    # Number 25 has four continuous bands of glazing in a red brick frame.
    box(0, 9.488, 0.044, w + 0.384, 12.952, 0.227, "8d5442")
    for i in range(4):
        x = (i - 1.5) * 1.367
        for h in (3.714, 6.84, 9.969, 13.104):
            window(x, h, 1.308, 1.981, curve=0, split=False)
    for h in (3.387, 15.791):
        band(w, h, 0.501, 0.225)
    for side in (-1, 1):
        box(side * (w / 2 - 0.268), 9.604, 0.197, 0.482, 12.256, 0.161, "855241")


def attic(w, name):
    if name == "23":
        # The survey tile contains a flat parapet. Fold the slated front over
        # it, rather than leaving a vertical wall above the last window.
        add(
            [
                (s * (w / 2 + 0.065), h, z)
                for h, z in [(11.713, 0.48), (14.493, 0.047), (14.493, -0.31), (11.713, -0.31)]
                for s in (-1, 1)
            ],
            [(0, 1, 3, 2), (2, 3, 5, 4), (0, 2, 4, 6), (1, 7, 5, 3)],
            slate,
        )
        for j in range(1, 14):
            box(0, 11.713 + 0.197 * j, 0.49 - 0.03069 * j, w + 0.114, 0.026, 0.036, "777b79")
        for side in (-1, 1):
            rod((side * w / 2, 11.712, 0.467), (side * 1.552, 14.495, 0.07), 0.054, cream, 6)
        box(0, 12.079, 0.45, 1.041, 0.442, 0.1, glass)
        return
    tall = name == "17"
    h = 16.56 if tall else 12.51
    deep = 5.2 if tall else 3.93
    # Fold the slate at the mansard break. Shorten both legs at the
    # splayed joint so the slopes meet without intersecting the next dormer.
    left = 0 if name != "19return" else 1.57
    right = 0 if name != "19" else 1.57
    sections = [(0, 0.224, 0), (2.991, -0.901, 0.28), (5.09, -deep, 1)]
    points = [(x, h + y, z) for y, z, f in sections for x in (-w / 2 + left * f, w / 2 - right * f)]
    points += [(x, h - 0.28, -deep) for x in (-w / 2 + left, w / 2 - right)]
    add(points, [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6), (0, 2, 4, 6), (1, 7, 5, 3)], slate)
    for i in range(1, 14):
        box(0, h + i * 0.209, 0.224 - i * 0.0786, w - (left + right) * i * 0.019, 0.022, 0.038, "656975")
    span = 2.71 if tall else (2.43 if name == "19" else 3.6)
    box(0, h + 1.231, -0.124, span, 2.791, 1.136, cream)
    window(0, h + 0.197, span - 0.882, 2.074, 0.44, trim=iron if tall else chalk, curve=0.192)
    for i in range(12):

        def crown(j):
            t = j / 12
            return span * (t - 0.5), h + 2.55 + 0.41 * (4 * t * (1 - t))

        a, b = crown(i), crown(i + 1)
        add([(x, y, z) for z in (-0.911, 0.489) for x, y in [(a[0], h + 2.5), (b[0], h + 2.5), b, a]], quad, cream)
        box(
            (a[0] + b[0]) / 2,
            (a[1] + b[1]) / 2,
            0.518,
            hypot(b[0] - a[0], b[1] - a[1]) + 0.026,
            0.16,
            0.297,
            chalk,
            atan2(b[1] - a[1], b[0] - a[0]),
        )
    for side in (-1, 1):
        x = side * (span / 2 - 0.156)
        box(x, h + 1.338, 0.438, 0.27, 2.691, 0.39, chalk)
        turned(x, h + 2.67, 0.37, [(0, 0.16), (0.119, 0.089), (0.298, 0.147), (0.492, 0.046)], shade, 8)


def theatre_block(layout):
    site = layout["theatre"]
    for edge in layout["passages"]:
        along(edge, site, lambda w: archway(w, layout["radius"]))
    save("T_Doorgangen")
    for name, edge in layout["neighbours"].items():
        along(edge, site, {"17": decock, "19": sandoz, "19return": sandoz, "23": minit, "25": brick}[name])
    save("T_Buren")
    for name, edge in layout["neighbours"].items():
        if name != "25":
            along(edge, site, lambda w, name=name: attic(w, name))
    save("T_Dakrand")
