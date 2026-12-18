"""Schrijnmakersstraat, Leuven.

blender -b --factory-startup --python cities/leuven/bake/schrijnmakersstraat.py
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

rng = Random(250)
name = "Barboek"
ink, coal, iron, zinc, silver = "141319", "25242a", "35353b", "858583", "bdc1c1"
paper, cream, ochre, copper, clay = "fffcf4", "e2d5b9", "bc8953", "b55c37", "bd7652"
ash, blue, slate, gold = "736a5f", "3a638b", "535055", "dea76c"
birch, teal, green = "ba8b5a", "509792", "759040"
reds = ["a74229", "a57244", "c69754"]


def grade(x, z):
    # Local slopes of the game pavement, relative to the terrain sample 1m out.
    if name == "Barboek":
        return max(
            0.0294 * (z - 1) - 0.00844 * x, 0.0035 * (x - 9) + 0.009 * (z - 1) - 0.075
        )
    return max(0.013 * (z - 1) - 0.00537 * x, 0.0145 * (z - 1) - 0.0082 * x - 0.005)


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


def jamb(x, y, z, w, h, col):
    for s in (-1, 1):
        box(x + s * w / 2, y, z, 0.067, h + 0.07, 0.11, col)
        box(x, y + s * h / 2, z, w, 0.071, 0.11, col)


def pin(x, y, z, h=0.38):
    rod((x, y - h / 2, z), (x, y + h / 2, z), 0.015, silver)
    for s in [-1, 1]:
        rod((x, y + s * h * 0.39, z), (x, y + s * h * 0.39, z - 0.093), 0.012, iron)


def furniture(x, z, angle, sunny=False):
    # Slatted bistro chairs folded from two independent crossing frames.
    i = len(vertices)
    for s in [-1, 1]:
        rod((0.253 * s, 0.004, -0.21), (-0.246 * s, 0.71, -0.198), 0.016, iron)
        rod((0.253 * s, 0.004, 0.21), (-0.246 * s, 0.71, 0.198), 0.016, iron)
    for k in range(7):
        box(
            0,
            0.733,
            (k - 3) * 0.082,
            0.616,
            0.039,
            0.073,
            reds[(k // 2) % 3] if sunny else "966640",
        )
    for s in [-1, 1]:
        for d in [-0.186, 0.186]:
            rod((0.88 * s, 0.001, d), (0.533 * s, 0.437, d), 0.014, ink)
            rod((0.519 * s, 0.001, d), (0.918 * s, 0.516, d), 0.015, iron)
            rod((0.918 * s, 0.516, d), (0.963 * s, 0.843, d), 0.012, iron)
        for k in range(5):
            box(
                (0.7 + 0.079 * (k - 2)) * s,
                0.461,
                0,
                0.071,
                0.029,
                0.42,
                reds[k % 3] if sunny else "9d754b",
            )
        for k in range(2):
            box(
                (0.927 + 0.01 * k) * s,
                0.731 + 0.087 * k,
                0,
                0.033,
                0.074,
                0.417,
                reds[k] if sunny else "ae794f",
                -0.125 * s,
            )
    move(i, x, grade(x, z) - 0.018, z, angle)


def panel(x, z, a):
    i = len(vertices)
    for s in [-1, 1]:
        for k in [-0.343, 0.343]:
            rod((k, -0.012, s * 0.274), (k, 1.148, 0), 0.029, iron)
        add(
            [
                (-0.32, 0.132, s * 0.244),
                (0.32, 0.132, s * 0.244),
                (0.32, 1.142, 0),
                (-0.32, 1.142, 0),
            ],
            [(0, 1, 2, 3)],
            coal,
        )
        sign("OPEN", 0, 0.938, s * 0.092, 0.476, 0.124, paper, (1 - s) * pi / 2)
        for k, w in enumerate([0.339, 0.413, 0.382, 0.312, 0.411, 0.379, 0.313, 0.403]):
            y = 0.714 - 0.053 * k
            box(0, y, s * (0.291 - y * 0.24), w, 0.014, 0.017, cream)
        for x0 in [-0.115, 0, 0.115]:
            box(x0, 0.219, 0.245 * s, 0.072, 0.054, 0.01, copper)
    rod((-0.36, 1.14, 0), (0.36, 1.14, 0), 0.029, ink)
    move(i, x, grade(x, z), z, a)


def ties(x, y):
    rod((x, y - 0.35, 0.108), (x, y + 0.39, 0.108), 0.019, iron)
    rod((x, y, 0.03), (x, y, 0.159), 0.041, coal)


def plant(x, z, height):
    b = grade(x, z)
    turned(
        x,
        b,
        z,
        [(-0.037, 0.143), (0.248, 0.215), (0.253, 0.23), (0.295, 0.231)],
        "783f2a",
    )
    turned(x, b + 0.295, z, [(0, 0.195), (0.012, 0.193)], ash)
    for k in range(9):
        a = k * 2.39
        y = b + 0.25 + height * rng.uniform(0.36, 1)
        u = x + 0.19 * sin(a)
        d = z + 0.19 * cos(a)
        rod((x, b + 0.308, z), (u, y, d), 0.009, "4d6229", 5)
        for j in range(3):
            oval(
                u + 0.039 * j * sin(a),
                y - j * 0.055,
                d + 0.048 * j * cos(a),
                0.067,
                0.07,
                0.058,
                rng.choice([green, "47602c", "a7b65f"]),
                5,
            )


def library(x, y, z):
    # Books face out on narrow ledges with a row of smaller paperbacks behind.
    for j in range(4):
        h = y + j * 0.346
        box(x, h, z, 1.194, 0.036, 0.264, "926235")
        for k in range(5):
            a = x - 0.491 + 0.238 * k
            high = rng.uniform(0.183, 0.288)
            col = rng.choice(
                [
                    paper,
                    "b9342d",
                    gold,
                    "377f8b",
                    "ab96c7",
                    iron,
                    teal,
                    blue,
                    cream,
                    "d57b51",
                ]
            )
            line = coal if col in [paper, cream, gold] else cream
            box(a, h + high / 2 + 0.02, z + 0.014, 0.167, high, 0.055, col)
            box(
                a,
                h + high / 2 + 0.02,
                z + 0.05,
                0.124,
                0.049,
                0.009,
                rng.choice([line, ash, copper]),
            )
            for b in [0.77, 0.853]:
                box(a, h + 0.019 + high * b, z + 0.047, 0.114, 0.008, 0.01, line)
            box(a, h + 0.029, z + 0.087, 0.184, 0.023, 0.021, ochre)


def arch(x):
    # Pale segmental stone arch over a walkable passage. Extrude the
    # curved intrados instead of putting a dark shape on the brickwork.
    r = 1.311
    for s in [-1, 1]:
        box(x + s * 1.436, 1.53, 0.036, 0.25, 3.396, 0.228, "96928d")
        for j in range(5):
            box(x + s * 1.436, 0.544 + j * 0.529, 0.153, 0.247, 0.012, 0.014, "63605c")
        box(x + s * 1.375, 1.484, -2.576, 0.145, 3.284, 5.17, "807664")
        box(x + s * 1.282, 0.108, -2.41, 0.054, 0.236, 4.95, slate)
        for d in [-0.13, -1.05]:
            box(x + s * 1.195, 1.276, d, 0.043, 2.553, 0.036, ink)
        for j in range(7):
            box(x + s * 1.192, 1.294, -0.201 - j * 0.131, 0.024, 2.565, 0.021, iron)
        for h in [0.15, 1.978, 2.346]:
            box(x + s * 1.196, h, -0.592, 0.039, 0.041, 0.991, ink)
    for a, b in pairwise([k / 9 - 1 for k in range(19)]):
        p, q = x + a * r, x + b * r
        low, high = 2.877 - 0.361 * a * a, 2.877 - 0.361 * b * b
        add(
            [
                (p, low, 0.146),
                (q, high, 0.146),
                (q, 3.23, 0.146),
                (p, 3.23, 0.146),
                (p, low, -0.41),
                (q, high, -0.41),
            ],
            [(0, 1, 2, 3), (4, 5, 1, 0)],
            "898581",
        )
        rod((p, low + 0.068, 0.149), (q, high + 0.068, 0.149), 0.027, "b4afa7")
    box(x, 3.061, -2.713, 2.847, 0.285, 4.795, "69645b")
    box(x, -0.074, -2.61, 2.653, 0.188, 5.392, slate)
    for k in range(8):
        box(
            x, 0.022, -0.21 - 0.613 * k, 2.576, 0.014, 0.59, ["7e7873", "908c83"][k % 2]
        )
    for k in range(4):
        box(x, 2.872, -0.787 - k * 1.19, 0.224, 0.165, 0.271, iron)
        box(x, 2.78, -0.787 - k * 1.19, 0.181, 0.024, 0.233, "ffda8e")
    # Open leaf against the left reveal, with a clear 1.23 m opening.
    for side in (-1, 1):
        box(x + side * 0.975, 1.452, -5.015, 0.658, 3.13, 0.223, "472f26")
    box(x, 2.849, -5.015, 1.366, 0.471, 0.223, "493e34")
    for s in (-1, 1):
        box(x + s * 0.651, 1.334, -4.897, 0.068, 2.66, 0.111, ink)
    box(x - 0.731, 1.348, -5.647, 0.063, 2.6, 1.194, "63412e")
    box(x - 0.691, 1.642, -5.647, 0.027, 1.64, 0.976, "4a3731")
    pin(x - 0.642, 1.275, -6.091, 0.52)
    for s in [-1, 1]:
        for j in range(6):
            box(x + s * 0.894, 0.278 + j * 0.356, -4.685, 0.47, 0.031, 0.311, "91643d")
            for k in range(7):
                h = rng.uniform(0.161, 0.285)
                box(
                    x + s * 0.894 + 0.06 * (k - 3),
                    0.302 + j * 0.356 + h / 2,
                    -4.664,
                    0.052,
                    h,
                    0.117,
                    rng.choice([teal, cream, copper, blue, gold]),
                )
    sign("BARBÓÉK", x, 2.842, -4.89, 0.856, 0.157)
    box(x + 1.723, 1.294, 0.126, 0.184, 0.317, 0.046, silver)
    sign("17", x + 1.723, 1.342, 0.152, 0.113, 0.091, coal)
    for i in range(3):
        box(x + 1.723, 1.249 - 0.04 * i, 0.153, 0.127, 0.016, 0.011, coal)
    finish("Entry")


def bookshop():
    clear()
    left, right = -4.579, 9.33
    # The first floor has toothed dressings, the second has much
    # shallower plain reveals under the white eaves.
    up = [-2.612, -0.167, 2.413, 4.957, 7.665]
    windows = [0.293, 2.814, 5.418]
    face(left, right, 3.202, 9.818, 0.053, clay, 0.44)
    for a, b in [
        (-1.457, -0.36),
        (0.946, 2.161),
        (3.467, 4.765),
        (6.071, 7.746),
        (8.98, right),
    ]:
        face(a, b, -0.238, 3.322, 0.046, "ab6747", 0.355)
    for x in windows:
        face(x - 0.653, x + 0.653, -0.218, 0.781, 0.051, clay, 0.387)
        face(x - 0.653, x + 0.653, 2.891, 3.337, 0.051, clay, 0.387)
    for x in [left + 0.11, right - 0.11]:
        box(x, 4.79, -2.7, 0.215, 10.19, 5.458, clay)
    finish("Brick")
    # The tile window straddles the party line. Complete the first bay
    # of the limestone house beside the black door, stepping back with
    # the adjoining wall and leaving the next opening clear.
    for i in range(32):
        face(
            9.302,
            11.132,
            -0.196 + i * 0.313,
            0.111 + i * 0.313,
            -0.008,
            "d6bd99",
            0.354,
        )
    for y in [0.196, 3.291, 6.574, 9.779]:
        box(10.211, y, 0.029, 1.862, 0.117, 0.208, "bfa885")
    for y in [1.731, 4.939, 8.094]:
        jamb(10.207, y, 0.024, 1.135, 2.095, cream)
        box(10.207, y, 0.047, 0.067, 2.083, 0.113, cream)
        box(10.207, y + 0.51, 0.053, 1.157, 0.081, 0.114, cream)
        box(10.207, y - 1.144, 0.049, 1.427, 0.113, 0.158, "c2b190")
    finish("Stonework")
    for y in [1.731, 4.939, 8.094]:
        box(10.207, y, 0.012, 1.112, 2.091, 0.02, "313e46")
    finish("WestGlass")
    face(left, right, 2.994, 10.09, -5.05, ash, 0.194)
    for x in windows:
        for i in range(3):
            box(x, 0.157 + 0.24 * i, 0.078, 1.613, 0.232, 0.116, "c9b394")
        for s in [-1, 1]:
            box(x + s * 0.687, 1.869, 0.049, 0.117, 2.145, 0.139, "ceb998")
            box(x + s * 0.672, 1.837, -0.445, 0.061, 2.247, 1.049, "917451")
        box(x, 2.919, 0.081, 1.596, 0.145, 0.151, "d4bd9b")
        box(x, 0.796, 0.082, 1.528, 0.093, 0.203, "b7a481")
    for a, b in [
        (-1.36, -0.501),
        (0.98, 2.12),
        (3.502, 4.743),
        (6.103, 7.671),
        (9, right),
    ]:
        for k in range(3):
            face(a, b, -0.111 + 0.283 * k, 0.16 + 0.283 * k, 0.111, "c7ac87")
    for j, x in enumerate(up):
        for h, w, v in [(5.07, 1.398, 1.991), (8.093, 1.282, 1.814)]:
            jamb(x, h, 0.13, w, v, iron)
            box(x, h + 0.564, 0.154, w, 0.075, 0.11, coal)
            box(x, h - 0.207, 0.161, 0.071, v - 0.402, 0.097, coal)
            box(x, h - v / 2 - 0.07, 0.165, w + 0.293, 0.105, 0.27, "b9a784")
            if h < 6:
                box(x, 6.151, 0.103, 1.761, 0.161, 0.17, "d6bd93")
                for s in [-1, 1]:
                    for k in range(10):
                        u = 0.122 if k % 2 else 0.297
                        box(
                            x + s * (w / 2 + 0.035 + u / 2),
                            4.144 + 0.2 * k,
                            0.089,
                            u,
                            0.192,
                            0.106,
                            rng.choice(["ba9a73", "cbac82", "cdaf85"]),
                        )
        if j:
            ties(x - 1.21, 6.507)
    for y, d, t, c in [
        (9.391, 0.12, 0.184, cream),
        (9.488, 0.21, 0.062, "a69784"),
        (9.58, 0.44, 0.155, "f1e4d4"),
        (9.78, 0.492, 0.201, paper),
        (9.908, 0.523, 0.05, zinc),
    ]:
        face(left - 0.027, right + 0.04, y - t / 2, y + t / 2, d, c, d + 0.197)
    for k in range(35):
        box(left + 0.164 + k * 0.397, 9.462, 0.211, 0.072, 0.164, 0.338, "dfd4c3")
    for x in [-4.477, 9.151]:
        rod((x, -0.13, 0.203), (x, 9.682, 0.203), 0.064, zinc)
        for i in range(4):
            turned(x, i * 2.4 + 0.394, 0.203, [(0, 0.081), (0.046, 0.081)], iron, 10)
    finish("Trim")
    for x in up:
        for h, w, v in [(5.07, 1.398, 1.991), (8.093, 1.282, 1.814)]:
            box(x, h, 0.095, w, v, 0.039, "2e3842" if h < 6 else "505362")
    finish("Glass")
    # The original house was rebuilt with five bays and a flat roof.
    # A row of four skylights faces the street on the Flemish orthophoto.
    box(2.375, 9.731, -6.216, 14.028, 0.187, 12.816, "96918b")
    for x in [left, right]:
        box(x, 7.154, -8.765, 0.204, 5.509, 7.693, "926754")
        box(x, 9.864, -6.221, 0.133, 0.123, 12.668, "baaea3")
    face(left, right, 4.282, 9.917, -12.407, "967463", 0.214)
    for x in [-2.814, 0.524, 3.813, 6.686]:
        box(x, 9.884, -2.681, 1.076, 0.184, 0.959, zinc)
        box(x, 9.998, -2.681, 0.933, 0.076, 0.812, "b8c2c1")
        box(x, 10.031, -2.681, 0.736, 0.061, 0.639, "c9d7de")
    for x in [0.67, 1.032, 1.394]:
        for d in [-5.214, -5.671]:
            turned(
                x,
                9.807,
                d,
                [(0, 0.119), (0.305, 0.103), (0.351, 0.15), (0.39, 0.159)],
                zinc,
                8,
            )
    finish("FlatRoof")
    arch(-2.968)
    for x in windows:
        library(x, 0.856, -0.265)
        jamb(x, 1.832, -0.017, 1.22, 2.047, ink)
        box(x, 1.814, -0.006, 0.053, 2.018, 0.108, ink)
        for y in [1.525, 2.216]:
            box(x, y, 0.012, 1.218, 0.054, 0.112, ink)
        box(x, 2.514, -0.146, 1.244, 0.501, 0.103, coal)
        sign("BARBÓÉK", x, 2.544, -0.084, 0.831, 0.12, copper)
    jamb(8.363, 1.442, -0.047, 1.231, 3.247, ink)
    face(7.742, 8.981, -0.168, 3.297, -0.091, coal)
    for i in range(20):
        box(7.795 + i * 0.059, 1.233, -0.082, 0.018, 2.534, 0.029, ink)
    pin(8.814, 1.122, 0.017, 0.504)
    finish("Books")
    for x in windows:
        box(x, 1.846, -0.023, 1.222, 2.047, 0.015, "536272")
    finish("ShopGlass")
    face(left, right, 3.216, 3.969, 0.23, "363436", 0.286)
    for y in [3.233, 3.946]:
        box(2.382, y, 0.242, 13.964, 0.064, 0.125, ink)
    box(-2.984, 3.612, 0.249, 2.707, 0.426, 0.049, "bd7253")
    sign("BARBÓÉK", -2.984, 3.611, 0.286, 2.262, 0.289, "372827")
    # Rolled black awning with a low valance and two small red shields.
    box(5.403, 3.08, 0.318, 7.536, 0.151, 0.407, coal)
    box(5.403, 2.963, 0.504, 7.424, 0.264, 0.039, ink)
    for x in [2.272, 8.542]:
        box(x, 2.954, 0.543, 0.133, 0.154, 0.034, "b4382f")
        sign("OMER.", x + 0.428, 2.955, 0.568, 0.613, 0.132, paper)
    sign("BARBÓÉK", 5.381, 2.971, 0.547, 1.405, 0.206, paper)
    for s in [-1, 1]:
        box(4.504 + s * 0.058, 2.961, 0.547, 0.126, 0.021, 0.014, paper, 0.331 * s)
    finish("Name")
    furniture(2.948, 1.161, -0.526, True)
    furniture(5.469, 1.163, -0.541, True)
    plant(4.23, 0.486, 0.513)
    plant(1.569, 0.371, 1.112)
    panel(-4.979, 1.266, 0.984)
    panel(9.611, 1.62, -1.227)
    # Hoop rack with a narrow double sided board across the top.
    for d in [0.433, 1.522]:
        rod((-0.113, grade(-0.113, d) - 0.02, d), (-0.113, 1.122, d), 0.02, coal)
    box(-0.113, 0.97, 0.984, 0.046, 0.33, 1.071, iron)
    for s in [-1, 1]:
        sign(
            "BARBÓÉK", -0.113 + s * 0.033, 0.966, 0.985, 0.761, 0.129, cream, s * pi / 2
        )
    for k in range(6):
        d = 0.471 + 0.181 * k
        for r in [-0.026, 0.026]:
            z = d + r
            h = grade(-0.113, z)
            line = [
                (-0.411, h + 0.013),
                (-0.344, h + 0.162),
                (-0.221, h + 0.243),
                (0.046, h + 0.243),
                (0.197, h + 0.01),
                (-0.411, h + 0.013),
            ]
            for a, b in pairwise(line):
                rod((*a, z), (*b, z), 0.012, coal, 5)
    finish("Terrace")
    from barboek_interior import interior

    interior()
    export()


bookshop()


def giant_tea():
    x, z = -1.24, 2.08
    y = grade(x, z)
    turned(
        x,
        y,
        z,
        [
            (-0.021, 0.429),
            (0.057, 0.438),
            (0.077, 0.397),
            (0.139, 0.344),
            (0.183, 0.346),
        ],
        coal,
        26,
    )
    turned(
        x,
        y,
        z,
        [(0.142, 0.307), (0.406, 0.332), (0.996, 0.394), (1.17, 0.411)],
        "e19277",
        32,
    )
    turned(
        x,
        y,
        z,
        [
            (1.033, 0.399),
            (1.134, 0.415),
            (1.159, 0.443),
            (1.219, 0.444),
            (1.228, 0.386),
        ],
        cream,
        32,
    )
    for k in range(14):
        a = k * 2 * pi / 14
        oval(
            x + 0.341 * sin(a),
            y + 1.018,
            z + 0.341 * cos(a),
            0.067,
            0.123,
            0.068,
            "db886c",
            6,
        )
    turned(x, y, z, [(0.162, 0.319), (0.434, 0.337)], "392b31", 26)
    for k in range(17):
        a = k * 2 * pi / 17
        oval(
            x + 0.281 * sin(a),
            y + rng.uniform(0.346, 0.503),
            z + 0.281 * cos(a),
            0.071,
            0.084,
            0.073,
            "372831",
            7,
        )
    turned(x, y, z, [(1.228, 0.37), (1.302, 0.302), (1.364, 0.135)], ink, 22)
    for k in range(34):
        a = k * 2.39
        d = 0.319 * (k / 34) ** 0.5
        oval(
            x + d * sin(a),
            y + 1.386 - 0.446 * d,
            z + d * cos(a),
            0.067,
            0.059,
            0.067,
            rng.choice([coal, ink, "302631"]),
            7,
        )
    rod((x, y + 1.282, z), (x - 0.103, y + 1.718, z + 0.02), 0.051, paper, 12)
    rod(
        (x - 0.103, y + 1.718, z + 0.02),
        (x - 0.104, y + 1.721, z + 0.02),
        0.041,
        ash,
        12,
    )
    finish("Cup")


def vaart():
    # The residential entrance returns around the corner beneath a
    # square canopy. Recess the open galleries behind the red brick.
    face(1.382, 2.331, -0.33, 9.089, 0, "a75f44", 0.367)
    face(0.001, 1.39, 3.555, 9.089, 0, "423639", 0.211)
    face(2.324, 3.454, -0.33, 9.089, 0, "a75f44", 0.368)
    face(3.453, 8.48, 2.617, 3.349, 0, "a75f44")
    face(3.453, 8.48, 5.324, 6.273, 0, "a75f44")
    face(3.453, 8.48, 7.976, 9.089, 0, "a75f44")
    face(3.453, 4.573, 3.349, 5.324, 0, "a75f44")
    face(3.453, 4.019, -0.2, 2.617, 0, "a75f44")
    face(6.54, 6.941, 6.273, 7.976, 0, "a75f44")
    face(7.936, 8.48, -0.339, 8.472, 0, "a75f44")
    move(0, 4.486, 0, 0.066, pi / 2 + 0.033)
    finish("BrickSide")
    face(0.006, 1.38, -0.373, 3.555, -0.222, iron)
    face(0.17, 1.206, -0.173, 2.357, -0.163, coal)
    face(0.508, 1.136, -0.071, 2.164, -0.154, "86908e", 0.045)
    jamb(0.695, 1.11, -0.104, 1.087, 2.403, ink)
    pin(0.276, 1.104, -0.041, 0.41)
    box(1.272, 1.391, -0.041, 0.143, 0.29, 0.127, silver)
    box(1.839, 1.112, 0.043, 0.418, 0.374, 0.131, iron)
    box(1.839, 1.168, 0.112, 0.311, 0.018, 0.041, ink)
    box(1.126, 3.429, 0.278, 2.43, 0.234, 0.988, slate)
    box(1.053, 3.279, 0.364, 0.194, 0.069, 0.154, paper)
    face(3.387, 8.582, -0.268, 8.371, -1.279, coal)
    for a, b, y, h in [
        (4.019, 7.936, -0.21, 2.62),
        (4.573, 7.936, 3.349, 5.324),
        (3.451, 6.54, 6.273, 7.976),
        (6.941, 7.936, 6.273, 7.976),
    ]:
        for x in [a, b]:
            box(x, (y + h) / 2, -0.726, 0.093, h - y, 1.454, ash)
        box((a + b) / 2, y, -0.619, b - a, 0.09, 1.279, "aa9182")
        box((a + b) / 2, h, -0.622, b - a, 0.091, 1.294, ash)
        high = 2.026 if y < 0 else 1.014
        for t in [0.14, high - 0.208, high]:
            box((a + b) / 2, y + t, -0.046, b - a, 0.042, 0.063, cream)
        for k in range(round((b - a) / 0.162)):
            x = a + 0.089 + 0.162 * k
            box(x, y + high / 2, -0.052, 0.023, high + 0.139, 0.041, paper)
    box(4.541, 1.312, -0.045, 0.243, 2.691, 0.293, cream)
    box(5.306, 1.309, -0.041, 0.237, 2.732, 0.313, cream)
    move(0, 4.486, 0, 0.066, pi / 2 + 0.033)
    finish("Vaart")


def logo(x, y, z, r, col):
    for k in range(18):
        a, b = k * pi / 9, (k + 1) * pi / 9
        rod(
            (x + r * sin(a), y + r * cos(a), z),
            (x + r * sin(b), y + r * cos(b), z),
            r * 0.021,
            col,
            5,
        )
    sign("T'more", x, y, z + 0.004, r * 1.487, r * 0.382, col)
    sign("enjoy", x, y - r * 0.346, z + 0.004, r * 0.982, r * 0.186, col)
    for k in [-1, 0, 1]:
        oval(
            x + r * k * 0.213,
            y + r * 0.453 + (0.028 if k == 0 else 0),
            z,
            r * 0.055,
            r * 0.059,
            0.006,
            col,
            5,
        )


def teashop():
    clear()
    left, right = -3.556, 4.491
    face(left, right, 6.062, 9.089, 0.099, "40373a", 0.254)
    face(left, -3.172, -0.307, 6.063, 0.099, "40373a", 0.254)
    face(2.611, right, -0.307, 6.063, 0.099, "40373a", 0.234)
    box(left + 0.095, 4.51, -4.41, 0.197, 9.323, 8.899, "40373a")
    # The survey line crosses half of the last generated window of
    # no. 23. Include its white shutter and restore a continuous jamb.
    face(-5.43, -3.546, -0.388, 9.354, 0.075, "b37253", 0.213)
    finish("Brick")
    box(-4.537, 0.215, 0.11, 1.792, 0.556, 0.181, "b4a492")
    for y in [1.691, 4.626, 7.621]:
        jamb(-4.539, y, 0.134, 1.05, 1.849, cream)
        box(-4.539, y - 0.982, 0.159, 1.309, 0.119, 0.242, "cebba3")
        box(-4.539, y + 0.991, 0.152, 1.317, 0.123, 0.193, "cfb997")
        if y > 3:
            box(-4.539, y, 0.18, 0.054, 1.807, 0.099, cream)
            box(-4.539, y + 0.334, 0.18, 1.041, 0.051, 0.098, cream)
    for i in range(24):
        box(-4.539, 0.842 + 0.074 * i, 0.137, 1.072, 0.072, 0.062, "e5ded4")
    box(-3.591, 4.673, 0.168, 0.113, 9.468, 0.135, zinc)
    finish("Shutter")
    for y in [4.626, 7.621]:
        box(-4.539, y, 0.11, 1.049, 1.85, 0.039, "4c575c")
    finish("WestGlass")
    face(left, right, -0.398, 9.136, -8.359, slate)
    box(0.419, 9.174, -4.17, 8.206, 0.184, 8.669, "715e58")
    box(0.396, 9.236, 0.118, 8.143, 0.161, 0.233, iron)
    box(4.346, 9.234, -4.13, 0.233, 0.158, 8.526, slate)
    box(0.38, 9.922, -4.036, 2.433, 1.427, 2.619, slate)
    for k in range(10):
        box(-0.824 + 0.265 * k, 9.942, -2.712, 0.024, 1.451, 0.074, iron)
    finish("FlatRoof")
    vaart()
    for x in [-2.149, -0.895]:
        jamb(x, 7.634, 0.142, 1.035, 2.056, ink)
        box(x, 6.539, 0.178, 1.201, 0.067, 0.175, silver)
    finish("Top")
    for x in [-2.149, -0.895]:
        box(x, 7.634, 0.114, 1.038, 2.057, 0.039, "4d5057")
    finish("Glass")
    # Three tall shop lights. The central double door has solid
    # kick panels. The mezzanine screen is set back behind the glass.
    face(-3.321, 2.898, -0.297, 6.338, -3.029, "82684d")
    box(-0.216, 0.001, -1.478, 6.207, 0.117, 3.121, "806550")
    for x in [-3.198, 2.678]:
        box(x, 3.101, -1.468, 0.122, 6.14, 3.17, "bcaf98")
    for y in [2.945, 6.076]:
        box(-0.248, y, -2.081, 6.129, 0.159, 2.014, "44392e")
    for k in range(12):
        box(-0.969, 3.098 + 0.093 * k, -1.042, 4.432, 0.079, 0.056, "d0bfa1")
    for k in range(15):
        box(
            -2.992 + 0.236 * k,
            0.501,
            -2.177,
            0.194,
            0.893,
            0.42,
            rng.choice(["b7815e", "a77452"]),
        )
    box(-1.329, 1.019, -2.133, 3.729, 0.127, 0.757, cream)
    box(-1.384, 2.044, -2.93, 2.843, 1.019, 0.133, "2d2521")
    sign("T'more", -1.39, 2.353, -2.832, 1.103, 0.224, cream)
    for k in range(7):
        x = -2.56 + k * 0.391
        box(x, 1.928, -2.832, 0.22, 0.191, 0.069, rng.choice([teal, copper, birch]))
        for y in [1.678, 1.729]:
            box(x, y, -2.843, 0.234, 0.013, 0.024, cream)
        d = -1.956
        turned(
            x,
            1.084,
            d,
            [(0, 0.046), (0.134, 0.061), (0.156, 0.051)],
            rng.choice([birch, copper, teal]),
            8,
        )
        box(x, 1.27, d, 0.011, 0.078, 0.014, paper, 0.226)
    for x, y, z in [
        (1.736, 3.41, -0.663),
        (2.024, 4.113, -0.437),
        (2.241, 3.077, -0.921),
        (-1.221, 2.079, -1.339),
    ]:
        rod((x, 6 if y > 3 else 2.954, z), (x, y, z), 0.008, iron, 5)
        oval(x, y, z, 0.157, 0.157, 0.157, "c3c4b8")
        oval(x, y - 0.067, z + 0.095, 0.092, 0.057, 0.091, "ede1a6")
    for d in [-0.722, -1.617]:
        box(1.893, 0.773, d, 0.79, 0.068, 0.66, birch)
        box(1.893, 0.389, d, 0.057, 0.738, 0.057, iron)
        box(1.893, 0.06, d, 0.454, 0.03, 0.454, iron)
    finish("Room")
    for x in [-3.14, -1.242, 0.681, 2.578]:
        box(x, 2.983, -0.042, 0.118, 6.202, 0.21, ink)
    for h in [0.051, 2.834, 5.972, 6.084]:
        box(-0.279, h, -0.052, 5.911, 0.091, 0.215, iron)
    for x in [-0.731, 0.17]:
        jamb(x, 1.301, -0.085, 0.891, 2.591, coal)
        box(x, 0.496, -0.129, 0.921, 0.953, 0.067, iron)
        box(x, 0.968, -0.079, 0.921, 0.052, 0.082, ink)
    pin(-0.169, 1.139, 0.067, 0.433)
    pin(-0.392, 1.139, 0.067, 0.433)
    box(-0.843, 1.671, -0.001, 0.433, 0.493, 0.012, cream)
    for k in range(7):
        box(-0.84, 1.836 - k * 0.052, 0.014, 0.335, 0.014, 0.006, ash)
    finish("Entry")
    for x in [-2.197, -0.277, 1.626]:
        box(x, 3.018, -0.133, 1.876, 5.933, 0.013, "496572")
    finish("ShopGlass")
    # The small box sign hangs above the right edge of the awning.
    for y in [3.331, 3.619]:
        box(3.022, y, 0.278, 0.046, 0.039, 0.334, coal)
    box(3.022, 3.462, 0.579, 0.091, 0.491, 0.496, iron)
    for s in [-1, 1]:
        box(3.022 + s * 0.047, 3.462, 0.579, 0.018, 0.459, 0.465, "ece4d1")
        i = len(vertices)
        logo(0, 0, 0.062, 0.197, coal)
        move(i, 3.022, 3.462, 0.579, s * pi / 2)
    logo(-2.226, 1.594, -0.115, 0.429, paper)
    sign("T'more", 1.563, 1.978, -0.114, 0.832, 0.212, paper)
    sign("enjoy", 1.563, 1.794, -0.114, 0.552, 0.101, paper)
    box(3.653, 4.152, 0.142, 1.408, 0.251, 0.057, "1d3265")
    sign("Schrijnmakersstraat", 3.646, 4.163, 0.183, 1.203, 0.104, paper)
    finish("Name")
    box(-0.191, 2.811, 0.139, 5.969, 0.172, 0.347, iron)
    add(
        [
            (-3.132, 2.806, 0.202),
            (2.745, 2.806, 0.202),
            (2.745, 2.384, 2.29),
            (-3.132, 2.384, 2.29),
        ],
        [(0, 1, 2, 3)],
        "e5dfd3",
    )
    box(-0.196, 2.301, 2.288, 5.882, 0.19, 0.021, "d6cdbf")
    rod((-3.157, 2.381, 2.302), (2.762, 2.381, 2.302), 0.044, silver)
    for x in [-2.967, 2.549]:
        m = x * 0.676
        rod((x, 2.739, 0.124), (m, 2.549, 1.216), 0.024, zinc)
        rod((m, 2.549, 1.216), (x, 2.317, 2.29), 0.021, zinc)
    finish("Cloth")
    giant_tea()
    for x in [-2.329, 1.841]:
        furniture(x, 1.111, pi * 0.488)
    finish("Terrace")
    export()


name = "TMore"
teashop()
