"""Bel&Bo and Torfs, Retailpark N3 in Korbeek-Lo.

blender -b --factory-startup --python cities/leuven/bake/ridderstraat.py
"""

import sys
from itertools import pairwise
from math import atan2, ceil, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, save, sign, turned, vertices

rng = Random(247)
name = "BelBo"
coal, iron, ink, ash = "282632", "3b3b46", "18171e", "83838a"
stone, silver, pale, zinc = "bbb7b4", "c0c6ce", "d9dce2", "a6aebf"
ivory, chalk, sun = "ede8d9", "fcfcf6", "ffca28"
ruby, coral, jade, blue, lake = "c13249", "ef6e6c", "418176", "4a6697", "83c3be"
brick, rose = "bc8567", "be9178"
blacktop = "6a6970"

# Local sample of Leuven's 31.25 m terrain triangles in sixteenths of a metre.
# The pedestrian surface falls almost a metre along the two shops.
levels = [
    [861, 865, 862, 862, 863, 852],
    [866, 869, 864, 854, 849, 853],
    [862, 867, 865, 859, 855, 838],
    [850, 856, 861, 855, 843, 826],
    [843, 850, 851, 855, 845, 825],
]


def elevation(x, z):
    if name == "Torfs":
        x, z = -42.945 - x, 21.03 - z
    a = -0.3482
    u = (3553.36 + x * cos(a) + z * sin(a)) / 31.25
    d = (1675.59 - x * sin(a) + z * cos(a)) / 31.25
    i, j = int(u) - 110, ceil(d) - 51
    s, t = u - int(u), ceil(d) - d
    sw, se = levels[j][i : i + 2]
    nw, ne = levels[j - 1][i : i + 2]
    if (i, j) in [(2, 3), (4, 3)]:
        return (
            sw
            + (ne - sw) * min(s, t)
            + (se - sw) * max(0, s - t)
            + (nw - sw) * max(0, t - s)
        ) / 16
    if s + t < 1:
        return (sw * (1 - s - t) + se * s + nw * t) / 16
    return (ne * (s + t - 1) + se * (1 - t) + nw * (1 - s)) / 16


def grade(x, z):
    return elevation(x, z) - base


def finish(part):
    save(name + "_" + part)


def clear():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)


def export():
    for obj in bpy.context.scene.objects:
        if obj.data.validate():
            raise ValueError(f"Bad mesh {obj.name}")
    bpy.ops.export_scene.gltf(
        filepath=str(here.parent / ("static/game/" + name + ".glb")),
        export_format="GLB",
        export_yup=True,
        export_materials="NONE",
        export_vertex_color="ACTIVE",
    )


def face(a, b, low, high, front, col, t=0.15):
    box((a + b) / 2, (low + high) / 2, front - t / 2, b - a, high - low, t, col)


def edge(a, b, low, high, col):
    length = hypot(b[0] - a[0], b[1] - a[1])
    i = len(vertices)
    face(-0.027, length + 0.027, low, high, 0, col)
    move(i, a[0], 0, a[1], atan2(a[1] - b[1], b[0] - a[0]))


def paved(a, b, d, f, height, col, taper=0):
    # Split long strips over the grade changes at the centre of the access road.
    m, n = max(1, ceil((b - a) / 1.4)), max(1, ceil((f - d) / 1.4))
    pts = []
    for j in range(n + 1):
        for i in range(m + 1):
            x = a + i * (b - a - taper * j / n) / m
            z = d + j * (f - d) / n
            pts.append((x, grade(x, z) + height, z))
    faces = []
    for j in range(n):
        for i in range(m):
            k = j * (m + 1) + i
            faces += [(k, k + m + 1, k + 1), (k + m + 1, k + m + 2, k + 1)]
    add(pts, faces, col)


def coping(points, y):
    for a, b in zip(points, points[1:] + points[:1]):
        i = len(vertices)
        length = hypot(b[0] - a[0], b[1] - a[1])
        face(-0.04, length + 0.04, y - 0.13, y, 0.047, zinc, 0.241)
        face(-0.037, length + 0.037, y - 0.14, y - 0.103, 0.041, iron, 0.156)
        move(i, a[0], 0, a[1], atan2(a[1] - b[1], b[0] - a[0]))
    add([(x, y - 0.107, z) for x, z in points], [tuple(range(len(points)))], "67595a")


def lightbox(x, y, z, w, h):
    box(x, y, z - 0.079, w, h, 0.159, "faf8f3")
    for s in (-1, 1):
        box(x + s * w / 2, y, z - 0.084, 0.041, h + 0.047, 0.191, pale)
        box(x, y + s * h / 2, z - 0.089, w, 0.04, 0.191, silver)
    # Individual colours, raised faces and shaded returns on the six characters.
    for k, (c, a, b) in enumerate(
        zip(
            "Bel&Bo",
            [0.179, 0.323, 0.424, 0.528, 0.684, 0.832],
            [0.139, 0.135, 0.042, 0.136, 0.135, 0.132],
        )
    ):
        v = (0.454 if k in (1, 5) else 0.653) * h
        cx = x + w * (a - 0.5)
        cy = y - 0.309 * h + v / 2
        for t, shade in [
            (0.01, iron),
            (0.036, ash),
            (0.082, ["96c642", "48b984", "2796d0", "b04182", "e83b88", "dd4476"][k]),
        ]:
            for dx in [-0.008, 0.008]:
                sign(c, cx + dx, cy, z + t, w * b, v, shade)


def bollard(x, z, col):
    h = grade(x, z)
    turned(
        x,
        h,
        z,
        [(0, 0.089), (0.11, 0.091), (0.113, 0.065), (0.954, 0.065), (0.973, 0.057)],
        col,
        10,
    )
    box(x, h + 0.852, z, 0.084, 0.046, 0.132, silver)


def mannequin(x, h, z, coat, trousers, skirt=False):
    for s in (-1, 1):
        k = s * 0.119
        loft(
            [
                (x + k * a, h + y, z, w, d)
                for a, y, w, d in [
                    (1.14, 0.077, 0.053, 0.079),
                    (1, 0.474, 0.074, 0.093),
                    (0.89, 0.913, 0.103, 0.128),
                ]
            ],
            trousers,
            8,
        )
        oval(x + k * 1.14, h + 0.066, z + 0.055, 0.074, 0.058, 0.149, ivory, 8)
        a = (x + s * 0.215, h + 1.366, z)
        b = (x + s * 0.307, h + 1.105, z - 0.04)
        c = (x + s * 0.278, h + 0.859, z + 0.114)
        rod(a, b, 0.093, coat)
        rod(b, c, 0.069, coat if not skirt else ivory)
        oval(c[0], c[1] - 0.048, c[2], 0.063, 0.096, 0.042, ivory, 7)
    if skirt:
        loft([(x, h + 0.534, z, 0.325, 0.224), (x, h + 1.01, z, 0.179, 0.113)], coat, 9)
    loft(
        [
            (x, h + y, z, w, d)
            for y, w, d in [
                (0.82, 0.232, 0.141),
                (1.041, 0.184, 0.12),
                (1.36, 0.252, 0.154),
                (1.433, 0.207, 0.129),
                (1.46, 0.08, 0.075),
            ]
        ],
        coat,
        9,
    )
    rod((x, h + 1.45, z), (x, h + 1.564, z), 0.069, ivory)
    oval(x, h + 1.664, z + 0.014, 0.108, 0.149, 0.132, chalk, 9)
    if not skirt:
        box(x, h + 1.17, z + 0.149, 0.012, 0.51, 0.017, silver)
        for k in range(5):
            box(x, h + 0.972 + k * 0.101, z + 0.164, 0.02, 0.021, 0.008, iron)


def apparel(x, length, h, z):
    rod((x, h, z), (x + length, h, z), 0.018, zinc)
    for u in (x, x + length):
        rod((u, h - 1.595, z), (u, h, z), 0.021, silver)
    cloth = [ivory, sun, blue, lake, iron, ruby, ivory, coral]
    for j in range(int(length / 0.128)):
        u = x + j * 0.128 + 0.074
        rod((u, h, z), (u, h - 0.128, z), 0.012, silver, 5)
        loft(
            [
                (u, h - y, z, w, d)
                for y, w, d in [
                    (0.898, 0.05, 0.286),
                    (0.236, 0.053, 0.277),
                    (0.11, 0.027, 0.11),
                ]
            ],
            cloth[(j // 4 + round(x)) % 8],
            6,
        )


def threshold(x, y, width, top):
    # A shallow black top rail, paired panes and a recessed mat.
    face(x - width / 2, x + width / 2, y + 2.45, y + top, -0.033, iron, 0.154)
    face(
        x - width / 2, x + width / 2, y + 2.553, y + top - 0.082, -0.023, "464958", 0.04
    )
    box(x, y + 2.46, -0.03, 0.341, 0.156, 0.155, ink)
    for s in (-1, 1):
        for u in (0.986, width * 0.5 - 0.051):
            box(x + s * u, y + 1.231, -0.127, 0.096, 2.422, 0.192, iron)
        box(x + s * 0.036, y + 1.241, -0.097, 0.063, 2.42, 0.067, iron)
        box(x + s * width * 0.25, y + 0.056, -0.11, width / 2, 0.111, 0.134, ash)
    box(x, y + 0.006, -0.546, 2.226, 0.012, 1.111, coal)


def entry_glass(x, y, width):
    for a, b in [(-width / 2, -1), (-1, 0), (0, 1), (1, width / 2)]:
        add(
            [
                (x + a, y + 0.078, -0.108),
                (x + b, y + 0.078, -0.108),
                (x + b, y + 2.438, -0.108),
                (x + a, y + 2.438, -0.108),
            ],
            [(0, 1, 2, 3)],
            "35414c",
        )


def room(x, y, width, height, light=False):
    back, floor = ("b68f65", "b28558") if light else ("413632", "857d78")
    box(x, y + height / 2, -3.76, width, height, 0.127, back)
    box(x, y - 0.045, -1.912, width, 0.082, 3.84, floor)
    box(x, y + height + 0.02, -1.92, width, 0.046, 3.84, "49464a")
    for s in (-1, 1):
        box(
            x + s * (width / 2 - 0.04),
            y + height / 2,
            -1.932,
            0.08,
            height,
            3.776,
            back,
        )
    for k in range(int(width)):
        for d in (-1.174, -2.976):
            box(
                x - width / 2 + 0.717 + k,
                y + height - 0.025,
                d,
                0.186,
                0.046,
                0.118,
                "ffde93",
            )


def bush(x, z, w, h):
    y = grade(x, z)
    loft(
        [
            (x, y + h * j, z, w * k, w * k)
            for j, k in [(-0.15, 0.65), (0.37, 1.05), (0.91, 0.94), (1, 0.69)]
        ],
        rng.choice(["465e20", "576828", "60682f", "6c7531"]),
        9,
    )


def tree(x, z, h):
    y = grade(x, z)
    turned(
        x,
        y,
        z,
        [(-0.203, 0.252), (0.383, 0.18), (h * 0.57, 0.137), (h * 0.814, 0.054)],
        "64554b",
        8,
    )
    for k in range(6):
        a = k * 2.39
        u = x + 1.316 * sin(a)
        d = z + 1.416 * cos(a)
        rod(
            (x, y + h * (0.374 + 0.052 * k), z),
            (u, y + h * (0.576 + 0.057 * k), d),
            0.076,
            "735c50",
            6,
        )
        for j in range(3):
            oval(
                u + rng.uniform(-0.8, 0.8),
                y + h * (0.58 + 0.053 * k) + rng.uniform(-0.47, 0.281),
                d + rng.uniform(-0.72, 0.71),
                rng.uniform(1, 1.936),
                rng.uniform(1.52, 2.214),
                rng.uniform(1.159, 1.861),
                rng.choice(["446222", "6e7836", "5b6935", "656b2a", "697634"]),
                7,
            )


def park(a, slots, length=5.1):
    for i in range(slots + 1):
        x = a + 2.501 * i
        paved(x - 0.044, x + 0.044, 1.871, length + 1.911, 0.068, ivory)
    paved(a, a + 2.501 * slots, length + 1.864, length + 1.955, 0.068, ivory)


clear()
base = elevation(0, 1)
bevel = (-24.594, -1.771)
a = -atan2(4.513, 4.491)


def turn(i):
    move(i, bevel[0], 0, bevel[1], a)


# Bel&Bo, Ridderstraat 2. The doorway sits in the bevel, separate
# from the long display. Follow the stepped brick and metal along the east.
bb = [
    (-26.33, -24.967),
    (-26.348, -4.517),
    (-26.839, -4.028),
    (-22.348, 0.485),
    (-21.858, 0.003),
    (4.453, 0.01),
    (4.457, -12.02),
    (21.572, -12.009),
    (21.579, -24.902),
]
h = 6.222
for j in (0, 1, 3, 5, 6, 7):
    edge(bb[j], bb[j + 1], -0.981, h - 0.092, brick)
face(-21.946, -20.916, -0.184, h - 0.074, 0.028, brick)
face(-1.215, 4.514, -0.662, h - 0.077, 0.034, brick)
edge(bb[8], bb[0], -0.632, h - 0.048, brick)
i = len(vertices)
for s in (-1, 1):
    face(s * 2.83 - 0.376, s * 2.83 + 0.376, -0.145, h - 0.08, 0.027, rose, 0.331)
turn(i)
finish("Brick")
coping(bb, h)
for x, d in [(-8.66, -8.824), (-3.81, -17.219), (-16.924, -18.214), (-18.507, -9.141)]:
    box(x, h + 0.012, d, 1.236, 0.268, 1.227, ash)
    box(x, h + 0.166, d, 1.132, 0.103, 1.177, pale)
box(-10.363, h + 0.159, -13.46, 3.776, 0.53, 1.581, silver)
for x, d in [(-3.976, -14.786), (-16.012, -22.739), (-8.135, -10.21)]:
    turned(
        x, h, d, [(-0.15, 0.217), (0.735, 0.173), (0.763, 0.218), (0.847, 0.219)], zinc
    )
finish("FlatRoof")


def ribbon(plain, end, reverse=False):
    for j in range(ceil(end - plain)):
        x = plain + j
        last = min(x + 1, end)

        def cut(u):
            return (
                2.997 + min(0, (end - u - 1.19) * 0.859, u - plain - 1.08)
                if not reverse
                else 2.968 + min(0, end - u - 1.24)
            )

        for offset, lo, hi, col in [(0.064, 0, h, silver), (0.084, -0.105, 0, ivory)]:
            p = [(u, cut(u) + lo, offset) for u in (x, last - 0.009)]
            q = [(u, h - 0.075 if hi else cut(u), offset) for u in (last - 0.009, x)]
            add(p + q, [(0, 1, 2, 3)], col)
    face(
        plain - 0.038, plain + 0.031, cut(plain) - 0.096, h - 0.128, 0.09, ivory, 0.057
    )
    face(end - 0.038, end + 0.031, cut(end) - 0.096, h - 0.128, 0.091, ivory, 0.057)


ribbon(0.657, 4.283)
i = len(vertices)
ribbon(0, 11.971)
move(i, 4.456, 0, -0.013, pi / 2)
i = len(vertices)
ribbon(-21.497, 10.798, True)
move(i, 0, 0, -24.987, pi)
i = len(vertices)
ribbon(0.32, 17.016)
move(i, 4.421, 0, -12.026)
i = len(vertices)
for j in range(19):
    face(j + 0.013, j + 0.997, 3.115, h - 0.084, 0.071, silver, 0.081)
face(18.9, 20.411, 0.46, h - 0.089, 0.096, iron, 0.16)
move(i, -26.351, 0, -24.976, -pi / 2)
finish("Sheet")

# Seven vertical panels around the white sign and three divided display bays.
face(-20.959, -1.208, 3.331, h - 0.091, 0.095, iron, 0.323)
for j in range(11):
    x = -20.955 + j * 1.795
    face(x + 0.014, x + 1.784, 3.422, h - 0.131, 0.13, "545660", 0.044)
face(-20.967, -17.628, -0.12, 3.334, 0.008, ink)
for j in range(2):
    face(-20.932 + 1.642 * j, -19.313 + 1.642 * j, 0.59, 3.277, 0.053, "666b76")
face(-17.634, -1.204, -0.133, 0.553, 0.019, stone)
for x in [-11.925, -6.834]:
    box(x, 1.901, 0.052, 0.445, 2.989, 0.309, silver)
for x in [
    -17.572,
    -15.805,
    -13.994,
    -12.159,
    -11.701,
    -10.165,
    -8.622,
    -7.064,
    -6.608,
    -4.808,
    -3.015,
    -1.276,
]:
    box(x, 1.928, -0.027, 0.078, 2.845, 0.129, coal)
for y in [0.566, 3.299]:
    box(-9.419, y, -0.04, 16.461, 0.088, 0.14, iron)
face(-17.637, -1.19, 3.344, 3.434, 0.193, coal, 0.365)
# The rear faces the N3 cycle track. Opaque blinds sit beneath the third sign.
i = len(vertices)
face(10.745, 25.343, 0.398, h - 0.072, 0.096, iron, 0.227)
for j in range(7):
    face(10.863 + j * 2.056, 12.856 + j * 2.056, 0.538, 3.669, 0.172, pale, 0.081)
move(i, 0, 0, -25.011, pi)
finish("Panels")
i = len(vertices)
threshold(0, 0.654, 4.932, 2.997)
face(-2.486, 2.486, 3.569, h - 0.071, 0.068, iron, 0.19)
face(-2.498, 2.498, 0.021, 0.659, 0.01, stone, 0.32)
box(2.81, 1.771, 0.161, 0.404, 0.467, 0.324, "746361")
box(2.81, 1.859, 0.325, 0.322, 0.047, 0.039, coal)
for x in [-2.117, 2.117]:
    box(x, 1.511, -0.057, 0.11, 0.334, 0.124, pale)
turn(i)
finish("Entry")

lightbox(-10.083, 4.958, 0.318, 8.361, 2.149)
i = len(vertices)
lightbox(0, 5.075, 0.253, 4.032, 1.856)
turn(i)
i = len(vertices)
lightbox(18.17, 4.949, 0.298, 8.535, 2.161)
move(i, 0, 0, -25.011, pi)
finish("Name")

room(-9.424, 0.546, 16.465, 2.847)
for x, w in [(-16.741, 4.661), (-11.51, 3.763), (-5.901, 4.11)]:
    apparel(x, w, 2.174, -2.302)
i = len(vertices)
room(0, 0.659, 4.985, 2.984)
for x in [-2.182, 0.718]:
    apparel(x, 1.325, 2.38, -2.031)
    box(x + 0.653, 0.773, -2.056, 1.461, 0.216, 0.57, "a69079")
for x in [-0.31, 0.31]:
    box(x, 2.29, -0.035, 0.298, 0.384, 0.009, chalk)
    for k in range(4):
        box(x, 2.388 - k * 0.051, -0.027, 0.19, 0.014, 0.008, ash)
box(0, 0.693, -0.757, 2.146, 0.019, 1.273, coal)
box(0, 1.578, -3.461, 1.075, 1.826, 0.244, "6e3d3d")
for j in range(4):
    box(0, 1.037 + j * 0.339, -3.219, 1.077, 0.037, 0.416, ivory)
    for k in range(3):
        box(
            0.081,
            1.081 + j * 0.339 + k * 0.047,
            -3.196,
            0.631,
            0.044,
            0.291,
            [jade, ivory, coral, lake][(j + k) % 4],
        )
turn(i)
finish("Stock")
for x, c, pants, skirt in [
    (-16.271, lake, blue, False),
    (-15.142, ruby, ivory, False),
    (-13.349, sun, ivory, True),
    (-10.813, ivory, jade, False),
    (-9.604, blue, ivory, True),
    (-4.571, coral, blue, False),
    (-2.315, ink, ivory, True),
]:
    box(x, 0.688, -0.629, 1.103, 0.28, 0.684, pale)
    mannequin(x, 0.833, -0.612, c, pants, skirt)
finish("Dresses")
for x in [-7.812, -5.823]:
    box(x, 1.984, -1.084, 1.499, 2.237, 0.061, ruby)
    sign("SOLDEN", x, 2.273, -1.039, 1.296, 0.227, chalk)
    sign("%", x, 1.579, -1.039, 0.784, 0.715, ivory)
for k in range(13):
    box(-17.023 + k * 1.215, 3.264, -0.569, 0.107, 0.047, 0.106, "fff4db")
finish("Promo")
i = len(vertices)
entry_glass(0, 0.663, 4.96)
turn(i)
for x, w in [(-14.941, 5.411), (-9.383, 4.555), (-3.901, 5.331)]:
    face(x - w / 2, x + w / 2, 0.551, 3.301, -0.059, "40616b", 0.012)
finish("ShopGlass")

# The parking spaces turn north at the western end of the island.
paved(-65.356, 5.71, 0.012, 10.504, 0.047, blacktop)
paved(-45.281, -25.98, -24.955, 0.012, 0.047, blacktop)
paved(-39.397, -31.092, -39.417, -24.955, 0.047, blacktop)
paved(-31.091, 8.688, -37.134, -25.199, 0.053, "798047")
paved(-21.444, 5.71, 10.504, 21.003, 0.047, blacktop, 12.987)
paved(-21.629, 4.457, -0.031, 1.731, 0.066, stone)
paved(-21.629, 4.457, 1.731, 1.871, 0.068, pale)
paved(-29.73, -21.629, -4.791, 2.985, 0.067, stone)
paved(-27.875, -26.352, -24.975, -4.791, 0.069, stone)
finish("Forecourt")
park(-18.094, 7)

for j in range(8):
    z = -24.496 + j * 2.508
    paved(-32.882, -27.918, z, z + 0.091, 0.066, ivory)
    paved(-43.928, -38.941, z, z + 0.091, 0.066, ivory)
paved(-38.941, -38.85, -24.496, -6.847, 0.069, ivory)
park(-64.927, 7)
paved(-32.972, -32.881, -24.496, -6.847, 0.069, ivory)
finish("Footway")
for u in [-3.086, -1.47, 1.786, 2.609]:
    bollard(
        bevel[0] + u * cos(a) + 1.121 * sin(a),
        bevel[1] + 1.121 * cos(a) - u * sin(a),
        ivory,
    )
for x in [-31.032, -30.36, -29.688, -29.016]:
    y = grade(x, 3.981)
    for s in (-1, 1):
        q = x + s * 0.047
        rod((q, y + 0.079, 4.332), (q, y + 0.515, 3.927), 0.021, zinc)
        rod((q, y + 0.515, 3.927), (q, y + 0.082, 3.695), 0.021, zinc)
        rod((q, y + 0.508, 3.927), (x, y + 0.514, 3.927), 0.021, zinc)
for z in [3.69, 4.338]:
    rod(
        (-31.29, grade(-31.29, z) + 0.08, z),
        (-28.839, grade(-28.839, z) + 0.08, z),
        0.033,
        ash,
    )
# Short striped direction board next to the hedge, angled toward the drive.
i = len(vertices)
for x in [-0.571, 0.571]:
    box(x, 0.89, 0, 0.051, 1.756, 0.059, zinc)
for j, c in enumerate(["83b54b", jade, lake, blue, "b24685", ruby]):
    box(-0.454 + 0.181 * j, 1.045, 0, 0.181, 1.311, 0.052, c)
sign("Bel&Bo", 0, 1.306, 0.031, 1.05, 0.212, chalk)
move(i, 1.576, grade(1.576, 5.082), 5.082, 0.529)
finish("Street")
for x in [-31.42, -30.47, -29.444]:
    oval(x, grade(x, 2.003) + 0.312, 2.008, 1.119, 0.388, 1.016, "596425", 8)
for x in [1.435, 2.662, 3.997]:
    for z in [2.223, 3.532]:
        oval(x, grade(x, z) + 0.166, z, 1.325, 0.236, 1.147, "697a3e", 9)
for i in range(9):
    u = rng.uniform(2.72, 3.21)
    oval(
        u,
        grade(u, 3.318) + 1.155,
        3.318,
        rng.uniform(0.496, 0.831),
        1.406,
        0.913,
        "536724",
        7,
    )
for j in range(19):
    bush(
        -29.312 + j * 1.954,
        -33.961,
        rng.uniform(0.87, 1.184),
        rng.uniform(1.052, 1.369),
    )
for x in [-24.64, -11.16, 4.55]:
    tree(x, -30.83, rng.uniform(7.21, 8.35))
finish("Topiary")
export()


def torfs_name(x, y, depth, k):
    box(x - 1.658 * k, y, depth + 0.091, k * 1.357, k * 1.36, 0.23, "d79124")
    box(x - 1.658 * k, y, depth + 0.209, k * 1.335, k * 1.342, 0.023, sun)
    for d, c in [(0.019, coal), (0.057, "969499"), (0.117, zinc), (0.178, chalk)]:
        for i in [-1, 0, 1]:
            sign(
                "TORFS",
                x + (0.785 + i * 0.026) * k,
                y,
                depth + d,
                3.151 * k,
                0.736 * k,
                c,
            )


def sneaker(x, y, z, c, k=1):
    i = len(vertices)
    loft([(0, 0, 0, 0.147, 0.051), (0, 0.033, 0, 0.152, 0.054)], ivory, 8)
    loft(
        [
            (0, 0.033, 0, 0.151, 0.05),
            (0, 0.064, 0, 0.144, 0.049),
            (0.059 * k, 0.123, 0, 0.081, 0.049),
            (0.082 * k, 0.13, 0, 0.062, 0.044),
        ],
        c,
        8,
    )
    box(0.081 * k, 0.129, 0, 0.084, 0.007, 0.048, coal)
    for u in range(3):
        box(
            (-0.052 + 0.029 * u) * k,
            0.087 + 0.014 * u,
            0.007,
            0.017,
            0.011,
            0.088,
            ivory,
        )
    move(i, x, y, z, rng.uniform(-0.219, 0.224))


def shoes(x, h, z, count, rows=4):
    colours = [ruby, coal, blue, "b47239", jade, coral, "845340"]
    for row in range(rows):
        y = h + row * 0.378
        box(x, y, z, count * 0.42, 0.042, 0.373, "c09061")
        for j in range(count):
            u = x + (j - count / 2 + 0.5) * 0.42
            sneaker(u, y + 0.021, z + 0.028, rng.choice(colours), 1 if j % 3 else -1)


clear()
name = "Torfs"
base = elevation(0, 1)
# The left end meets the trees along Ridderstraat. The former game
# window was at the back on the short side of the service extension.
outline = [
    (-21.405, 0),
    (21.408, 0),
    (21.46, -29.196),
    (-0.517, -29.115),
    (-9.194, -18.868),
    (-11.423, -20.795),
    (-15.455, -16.118),
    (-13.168, -14.179),
    (-21.377, -4.492),
]
top = 6.525
for a, b in zip(outline[1:], outline[2:] + outline[:1]):
    edge(a, b, -1.454, top - 0.091, "74717a")
    length = hypot(b[0] - a[0], b[1] - a[1])
    i = len(vertices)
    n = round(length / 1.24)
    for j in range(n):
        face(
            length * j / n + 0.012,
            length * (j + 1) / n,
            2.11,
            top - 0.114,
            0.061,
            "b5bac6",
            0.066,
        )
    face(-0.024, length + 0.019, 1.976, 2.116, 0.083, zinc, 0.118)
    move(i, a[0], 0, a[1], atan2(a[1] - b[1], b[0] - a[0]))
finish("Shell")
coping(outline, top)
for x, d in [(-11.054, -6.91), (11.406, -5.313), (2.213, -16.079), (1.632, -24.193)]:
    box(x, top + 0.025, d, 1.166, 0.284, 1.319, zinc)
    box(x, top + 0.223, d, 1.046, 0.114, 1.201, silver)
for x, d in [(-14.902, -4.66), (-9.779, -11.231), (16.748, -9.533)]:
    turned(
        x,
        top,
        d,
        [(-0.158, 0.184), (0.722, 0.166), (0.734, 0.223), (0.798, 0.222)],
        iron,
    )
finish("FlatRoof")

# The charcoal panel sizes come from the grid of fasteners and the
# horizontal courses above the display window.
for a, b in [(-21.428, -3.913), (4.392, 9.248)]:
    face(a, b, -0.544, top - 0.088, 0.036, "212430")
    n = round((b - a) / 0.617)
    for j in range(n):
        face(
            a + j * (b - a) / n,
            a + (j + 1) * (b - a) / n - 0.011,
            -0.437,
            top - 0.124,
            0.063,
            rng.choice(["2f3343", "303240", "303342", "303241"]),
            0.036,
        )
for a, b, n in [(-3.913, 4.392, 6), (9.248, 21.408, 9)]:
    face(a, b, 3.041, top - 0.083, 0.011, ink)
    for j in range(n):
        for k in range(3):
            face(
                a + j * (b - a) / n,
                a + (j + 1) * (b - a) / n - 0.015,
                3.043 + 1.12 * k,
                4.149 + 1.12 * k,
                0.061,
                "464551",
                0.071,
            )
for a, b in [(-3.913, -2.539), (3.014, 4.392), (9.248, 10.221), (20.128, 21.417)]:
    face(a, b, -0.291, 3.041, 0.054, "484654", 0.419)
for a, b in [(-2.539, 3.015), (10.18, 20.146)]:
    face(a, b, -0.556, 0.178, 0.024, ash, 0.417)
    face(a, b, 2.977, 3.087, 0.069, ink, 0.463)
for x in [-3.418, 3.75, 9.671, 19.738]:
    box(x, 4.076, 0.155, 0.138, 0.146, 0.247, coal)
    box(x, 4.051, 0.279, 0.089, 0.073, 0.019, silver)
finish("Panels")

door = 13.305
# Fifty-six full-height and short timber battens around the sliding pair.
for a, b in [(10.222, 11.036), (15.574, 16.386)]:
    face(a, b, -0.067, 3.126, 0.071, "39363d", 0.471)
face(10.222, 16.386, 3.116, 6.471, 0.071, "514342", 0.173)
for k in range(56):
    x = 10.277 + 0.11 * k
    low = 0.167 if x < 11.036 or x > 15.574 else 3.086
    box(
        x,
        (6.513 + low) / 2,
        0.144,
        0.071,
        6.513 - low,
        0.152,
        rng.choice(["856856", "8c7160", "8c705d", "927967", "997a65"]),
    )
for y in [0.341, 1.122, 1.983, 2.932, 3.941, 4.84, 5.921]:
    for s in (-1, 1):
        box(door + s * 2.691, y, 0.103, 0.784, 0.027, 0.049, iron)
finish("Battens")
torfs_name(-7.988, 4.698, 0.093, 0.881)
torfs_name(door, 4.794, 0.236, 0.906)
finish("Name")
threshold(door, 0.202, 4.56, 2.846)
for x in [-2.471, -0.885, 1.393, 2.933, 16.448, 18.002, 20.081]:
    box(x, 1.611, -0.176, 0.074, 2.947, 0.144, iron)
for x, w in [(0.244, 5.56), (18.231, 3.782)]:
    box(x, 0.192, -0.04, w, 0.091, 0.364, ink)
for s in (-1, 1):
    box(door + s * 1.87, 0.941, -0.069, 0.214, 0.306, 0.009, chalk)
    for j in range(3):
        box(door + s * 1.87, 1.016 - 0.077 * j, -0.063, 0.166, 0.013, 0.009, ash)
finish("Entry")
room(door, 0.209, 4.714, 2.838, True)
room(0.251, 0.176, 5.706, 2.917)
room(18.261, 0.176, 3.91, 2.903)
for u in [11.397, 12.695, 14.302, 15.201]:
    box(u, 1.543, -3.522, 0.057, 2.699, 0.331, "875a45")
for j in range(5):
    box(door, 0.642 + j * 0.379, -3.41, 4.33, 0.044, 0.453, "e6b778")
box(14.913, 0.294, -1.997, 0.923, 0.177, 1.077, "664735")
for j in range(11):
    for k in range(2):
        box(
            11.869 + j * 0.249,
            0.209,
            -1.389 - k * 1.24,
            0.244,
            0.009,
            1.236,
            ["c19a74", "d8ae83", "cba67a"][(j + k) % 3],
        )
for x in [-1.559, 0.117, 1.778]:
    box(x, 1.811, -1.833, 1.426, 1.589, 0.04, ruby)
    sign("SOLDEN!", x, 2.117, -1.786, 1.217, 0.211, ivory)
    sign("%", x, 1.581, -1.786, 0.536, 0.532, chalk)
for k in range(6):
    x = -2.013 + k * 0.934
    box(x, 0.388, -0.746, 0.559, 0.423, 0.484, pale)
finish("Counter")
for k in range(6):
    sneaker(-2.013 + k * 0.934, 0.609, -0.694, [ruby, jade, blue, coal, coral, iron][k])
shoes(door, 0.621, -3.253, 8, 4)
i = len(vertices)
shoes(0, 0.522, 0, 4, 4)
move(i, 11.319, 0, -2.279, pi / 2)
shoes(18.405, 0.454, -1.127, 6, 3)
for j in range(3):
    for k in range(2):
        box(
            14.913, 0.427 + j * 0.299, -1.687 - k * 0.616, 1.038, 0.295, 0.589, "daaf6f"
        )
        sneaker(14.813, 0.585 + j * 0.299, -1.548 - k * 0.616, blue)
finish("Shoes")
for x, w in [(0.235, 5.447), (18.288, 3.743)]:
    face(x - w / 2, x + w / 2, 0.22, 3.026, -0.171, "344355", 0.012)
entry_glass(door, 0.208, 4.554)
finish("ShopGlass")
for k in range(10):
    box(11.247 + 0.449 * k, 2.934, -1.542, 0.136, 0.058, 0.146, "ffe9ad")
for j in range(4):
    box(door, 0.826 + j * 0.377, -3.583, 3.317, 0.054, 0.064, "ffd679")
finish("Led")

paved(-21.501, 22.411, -0.041, 10.526, 0.047, blacktop)
paved(-21.456, 21.531, -0.079, 1.864, 0.068, stone)
paved(-21.456, 21.531, 1.737, 1.901, 0.086, pale)
finish("Forecourt")
park(-21.079, 13)
park(16.438, 2)
paved(11.469, 16.445, 6.964, 7.044, 0.069, ivory)
finish("Footway")
for x in [11.178, 12.488, 14.153, 15.404]:
    bollard(x, 0.941, "505561")
finish("Posts")


def pennant(x, z, c, label, angle):
    i = len(vertices)
    box(0, 0.098, 0, 0.463, 0.059, 0.441, coal)
    rod((0, 0.088, 0), (0, 2.893, 0), 0.018, zinc)
    pts = [
        (0, 0.689, 0),
        (0, 2.876, 0),
        (0.151, 2.869, 0),
        (0.386, 2.714, 0),
        (0.557, 2.424, 0),
        (0.642, 2.061, 0),
        (0.648, 0.821, 0),
        (0.358, 0.816, 0),
    ]
    add(pts, [tuple(reversed(range(8)))], c)
    for p, q in pairwise(pts[1:]):
        rod(p, q, 0.014, coal, 5)
    i0 = len(vertices)
    sign(label, 0, 0, 0.011, 1.433, 0.284, "635532" if c == sun else chalk)
    for k in range(i0, len(vertices)):
        u, v, t = vertices[k]
        vertices[k] = (0.258 + t, v, 1.68 - u)
    move(i, x, grade(x, z), z, angle)


pennant(10.951, 1.398, sun, "actie", -0.244)
pennant(15.601, 1.384, "665264", "TORFS", 0.329)
finish("Flags")
# Ridderstraat runs diagonally behind the building. A dense hedge
# screens the return where the map originally placed the display.
for j in range(21):
    t = j / 20
    bush(
        -33.542 + 26.132 * t,
        -0.788 - 27.662 * t,
        rng.uniform(1.169, 1.452),
        rng.uniform(1.461, 2.211),
    )
for j in [1, 6, 9, 14, 18, 20]:
    t = j / 20
    tree(-33.542 + 26.132 * t, -0.788 - 27.662 * t, rng.uniform(6.7, 9.118))
finish("Topiary")
export()
