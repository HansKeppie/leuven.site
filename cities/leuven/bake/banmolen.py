"""Banmolen at the mill bridge, upstream of the castle's long south wing.

Local +Z follows the river towards the castle. The origin is the corner of
the GRB footprint at the bridge, with heights relative to Arenberg.glb.
"""

from math import cos, pi, sin, tau
from random import Random

from blender_mesh import add, box, move, rod, save, vertices

# Same origin and bearing as shared/arenberg.ts.
angle = 3 * pi / 4 - 2.137
dx, dz = -1261.125 + 1192.9, 1913 - 1814.55
u0 = dx * cos(2.137) - dz * sin(2.137)
d0 = dx * sin(2.137) + dz * cos(2.137)
iron, rim, lime, brass = "222b2e", "333b3d", "dbcdb4", "b48341"
stones = ["866849", "937b58", "785c40", "967559", "79634e"]
wheels = [(-1.91, 3.82), (-4.49, 8.44)]
axle = 1.277
rng = Random(389)


def fixed(name):
    move(0, u0, 0, d0, angle)
    save(name)


def instance(stamp, name, x, y, z, turn=0, *scales):
    a = u0 + x * cos(angle) + z * sin(angle)
    b = d0 - x * sin(angle) + z * cos(angle)
    stamp(name, a, y, b, angle + turn, *scales)


def window(x, y, z, yaw):
    start = len(vertices)
    box(0, 0, 0.029, 1.62, 1.58, 0.08, "25353f")
    for s in (-1, 1):
        for j in range(3):
            box(s * 0.84, 0.535 * (j - 1), 0.083, 0.173, 0.529, 0.179, lime)
        box(0, s * 0.879, 0.103, 2.032, 0.163, 0.284, lime)
        for k in range(-4, 5):
            lo, hi = max(-0.74, k * 0.32 - 0.73), min(0.74, k * 0.32 + 0.73)
            rod((lo, s * (lo - k * 0.32), 0.089), (hi, s * (hi - k * 0.32), 0.089), 0.014, "bfb9aa", 4)
    box(0, 0, 0.1, 0.162, 1.607, 0.144, lime)
    move(start, x, y, z, yaw)


def mill(stamp, roof):
    # Cover the stock windows and flat roof, including the angled end wall.
    box(-0.071, 3.49, 7.682, 0.29, 9.593, 15.693, "b58c68")
    start = len(vertices)
    box(5.41, 3.49, 0, 11.02, 9.593, 0.32, "a65c44")
    move(start, 0, 0, 15.492, -0.0374)
    fixed("Molenmuur")
    roof(5.996, 8.301, 7.79, 16.565, 13.575, 3.286, 4.26, -pi / 2)
    # Continue the roof over the wing along the upstream path (34.34 m).
    rake = 0.18377
    roof(10.47, 8.29, -16.092, 37.794, 11.74, 3.987, 4.12, pi / 2 - rake)
    for k in range(7):
        d = 2.71 + k * 4.61
        instance(
            stamp, "Dakraam", 3.34 + sin(rake) * d, 8.794, -1.17 - cos(rake) * d, -pi / 2 - rake, 0.83, 0.727, 0.81
        )
    fixed("Molenlei")

    # Returning plinth, coursed sandstone with a darker waterline.
    for width, x, z, yaw in [(15.75, -0.216, -0.155, -pi / 2), (11.081, -0.26, 15.669, -0.0374)]:
        start = len(vertices)
        for j in range(12):
            a = 0
            while a < width:
                b = min(width, a + rng.uniform(0.534, 1.083))
                if width - b < 0.287:
                    b = width
                col = rng.choice(stones if j > 2 else ["4c5136", "494234", "605537"])
                box((a + b) / 2, -1.133 + j * 0.28, 0.017, b - a - 0.012, 0.265, rng.uniform(0.096, 0.127), col)
                a = b
        for y in (0.125, 2.16):
            box(width / 2, y, 0.05, width + 0.1, 0.066, 0.137, lime)
        for s in (-1, 1):
            for i in range(13):
                w = 0.373 if i % 2 else 0.556
                box(width / 2 + s * (width - w) / 2, 2.406 + 0.413 * i, 0.037, w, 0.403, 0.146, lime)
        for k in range(int(width / 0.534)):
            box(0.29 + k * 0.534, 7.829, 0.207, 0.194, 0.437, 0.533, lime)
        for y, h, depth, col in [
            (7.29, 0.124, 0.181, "8c5239"),
            (7.5, 0.151, 0.298, "914a30"),
            (8.146, 0.33, 0.622, lime),
        ]:
            box(width / 2, y, 0.024, width + depth, h, depth, col)
        move(start, x, 0, z, yaw)
    for z in [1.73, 5.7, 9.7, 13.65]:
        window(-0.231, 5.1, z, -pi / 2)
    for x in [2.043, 5.287, 8.571]:
        window(x, 5.1, 15.679 + x * 0.0374, -0.0374)
    for z in [3.7, 7.78, 11.86]:
        instance(stamp, "Dakraam", 1.26, 8.729, z, -pi / 2, 0.805, 0.714, 0.714)
    instance(stamp, "Dakraam", 6.05, 8.77, 14.76, 0, 0.8, 0.74, 0.74)
    # Downpipes, bronze shaft sleeves and black bearing pedestals.
    for z in [0.382, 15.19]:
        rod((-0.407, -0.54, z), (-0.407, 8.29, z), 0.079, rim)
        for y in (0.3, 2.811, 5.52, 7.272):
            box(-0.343, y, z, 0.302, 0.072, 0.203, iron)
    for x, z in wheels:
        instance(stamp, "Waterrad", x, axle, z)
        rod((-0.427, axle, z), (-0.198, axle, z), 0.437, "483c33", 24)
        rod((x + 0.883, axle, z), (-0.332, axle, z), 0.125, brass, 16)
        for support in [x - 1.29, x + 1.29]:
            for s in (-1, 1):
                rod((support, 0.226, z + s * 0.511), (support, axle, z), 0.093, iron)
            box(support, 0.269, z, 0.585, 0.118, 1.26, rim)
            rod((support - 0.212, axle, z), (support + 0.212, axle, z), 0.238, rim, 16)

    fixed("Molenbeslag")
    # The shafts are staggered. One pier serves both bearing blocks.
    for x, end in [(-0.62, 7.02), (-3.2, 11.77), (-5.78, 11.77), (-10.277, 7.46)]:
        box(x, -0.5, end / 2, 0.632, 1.391, end - 0.027, "443b31")
        for j in range(5):
            for k in range(8):
                box(
                    x,
                    -1.091 + j * 0.281,
                    (k + 0.5) * end / 8,
                    0.667,
                    0.276,
                    end / 8 - 0.009,
                    rng.choice(["56543d", "424733", "4e513d"] if j < 3 else ["887f6e", "99907e", "726e65"]),
                )
        box(x, 0.194, end / 2, 0.706, 0.085, end, "b4a893")
    # The retaining wall steps in on the approach to the bridge.
    start = len(vertices)
    for j in range(19):
        for k in range(3):
            box(
                -0.02,
                -0.922 + 0.517 * k,
                (j + 0.5) * 1.138,
                0.287,
                0.51,
                1.126,
                rng.choice(["4d5739", "53613c", "4f583f"] if k < 2 else ["857763", "a08c73", "a39176"]),
            )
        box(-0.04, 0.431, (j + 0.5) * 1.138, 0.346, 0.151, 1.121, "ad9e89")
    move(start, -13.26, 0, 0.09, -0.19)
    fixed("Pijlers")
    # Gates and cross bracing below the two edges of the existing deck.
    for side in (-1, 1):

        def rail(x, h, side=side):
            y = 1.1375 + (x + 7.29) * (0.0101 if x < -7.29 else -0.0407)
            return x, y + h, -1.238 + 0.0284 * x + side * 1.448

        for j in range(13):
            x = -13.49 + j * 1.03
            rod(rail(x, -0.093), rail(x, 1.072), 0.038, iron)
            if j == 12:
                continue
            for y in [0.167, 0.838, 1.056]:
                rod(rail(x, y), rail(x + 1.03, y), 0.026 if y < 1 else 0.04, iron)
            for s in (-1, 1):
                rod(rail(x, 0.501 - 0.33 * s), rail(x + 1.03, 0.501 + 0.33 * s), 0.016, rim, 5)
    for x in [-12.83, -10.277, -5.78, -3.2, -0.62]:
        box(x, -0.29, -1.454, 0.578, 2.135, 3.481, "827568")
        box(x, 0.892, 0.347, 0.188, 2.624, 0.157, rim)
        rod((x - 0.137, 2.202, 0.347), (x + 0.137, 2.202, 0.347), 0.159, iron, 12)
    box(-6.716, 2.026, 0.353, 12.59, 0.182, 0.155, iron)
    # Small maintenance gangway over the bypass.
    for j in range(38):
        box(-10.52 + j * 0.134, 0.278, 2.486, 0.127, 0.088, 1.276, rng.choice(["885535", "9f7150", "947051"]))
    for z in [1.916, 3.056]:
        for y in (0.517, 1.174, 1.313):
            rod((-10.53, y, z), (-5.544, y, z), 0.028, iron)
        for j in range(6):
            rod((-10.53 + j, 0.196, z), (-10.53 + j, 1.341, z), 0.031, iron)
            if j < 5:
                for s in (-1, 1):
                    rod((-10.53 + j, 0.847 + s * 0.326, z), (-9.53 + j, 0.847 - s * 0.326, z), 0.014, iron, 5)
    fixed("Sluis")
    for j in range(72):
        z = rng.uniform(2.94, 21.11)
        instance(
            stamp,
            "Oeverriet",
            -12.978 - z * 0.191 + rng.uniform(-0.167, 0.073),
            -1.108,
            z,
            -pi / 2,
            1.16,
            rng.uniform(0.79, 1.81),
            1.2,
        )
    for j in range(30):
        x, z = rng.uniform(-0.292, 0.292), rng.uniform(-0.112, 0.112)
        h = rng.uniform(0.421, 1.176)
        lean = rng.uniform(-0.401, 0.39)
        tip = rng.uniform(-0.271, 0.275)
        add(
            [
                (x - 0.039, 0, z),
                (x + 0.039, 0, z),
                (x + 0.31 * lean + 0.029, 0.61 * h, z + 0.28 * tip),
                (x + lean, h, z + tip),
                (x + 0.31 * lean - 0.029, 0.61 * h, z + 0.28 * tip),
            ],
            [(0, 1, 2, 4), (2, 3, 4)],
            rng.choice(["779036", "768a38", "637b29", "a49855", "536b2d"]),
        )
        if j % 9 == 0:
            rod((x, 0.015, z), (x, h, z), 0.012, "899348", 4)
            rod((x, h - 0.208, z), (x, h - 0.032, z), 0.026, "814c25", 6)
    save("Oeverriet")


def wheel():
    # Keep the timber buckets radial. Rolling a box alone leaves every
    # centre in one place, so rotate their offsets around the axle too.
    for i in range(32):
        a, b = i * tau / 32, (i + 1) * tau / 32
        start = len(vertices)
        box(
            2.323 * cos(a),
            2.323 * sin(a),
            0,
            0.466,
            0.079,
            1.53,
            rng.choice(["804227", "75422b", "854829", "8b5034"]),
            a,
        )
        for k in range(start, len(vertices)):
            xx, zz, yy = vertices[k]
            vertices[k] = (zz, -xx, yy)
        for s in (-1, 1):
            x = s * 0.702
            for r in (2.064, 2.401):
                rod((x, r * sin(a), r * cos(a)), (x, r * sin(b), r * cos(b)), 0.052, iron, 6)
            rod((x, 2.035 * sin(a), 2.035 * cos(a)), (x, 2.52 * sin(a), 2.52 * cos(a)), 0.052, rim, 5)
            if i % 4 == 0:
                for offset in (-0.12, 0.12):
                    rod(
                        (x, 0.494 * sin(a + offset * 1.65), 0.494 * cos(a + offset * 1.65)),
                        (x, 2.39 * sin(a + offset), 2.39 * cos(a + offset)),
                        0.076,
                        iron,
                        6,
                    )
                rod(
                    (x, 0.412 * sin(a), 0.412 * cos(a)),
                    (x + s * 0.126, 0.412 * sin(a), 0.412 * cos(a)),
                    0.049,
                    "635849",
                    6,
                )
    rod((-1.555, 0, 0), (1.54, 0, 0), 0.132, "705537", 16)
    for x in (-0.702, 0.702):
        for r, w in [(0.594, 0.159), (0.239, 0.277)]:
            rod((x - w / 2, 0, 0), (x + w / 2, 0, 0), r, rim if r > 0.3 else iron, 20)
    save("Waterrad")
