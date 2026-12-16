"""Ravenstraat 17–25.

blender -b --factory-startup --python cities/leuven/bake/ravenstraat.py

X increases towards 25, D out into the street, Y up. The two shops use
their own baselines. Their shared pavement follows the ground mesh in
the first frame. All signs and menu illustrations are original geometry.
"""

import sys
from contextlib import contextmanager
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
import blender_mesh as mesh
from blender_mesh import add, box, oval, rod, sign

rng = Random(246)
black, zinc, chalk, warm, stone = "1b1a20", "999b9b", "eeeae0", "ded1bc", "898580"
low = -0.679
batches = {}


def part(name):
    mesh.vertices, mesh.faces, mesh.colours, mesh.smooth = batches.setdefault(name, ([], [], [], []))


@contextmanager
def plane(x, d, yaw=0):
    before = {name: len(data[0]) for name, data in batches.items()}
    yield
    for name in batches:
        part(name)
        mesh.move(before.get(name, 0), x, 0, d, yaw)


def export(name):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for k in batches:
        part(k)
        mesh.save(name + "_" + k)
    batches.clear()
    bpy.ops.export_scene.gltf(
        filepath=str(here.parent / ("static/game/" + name + ".glb")),
        export_format="GLB",
        export_yup=True,
        export_materials="NONE",
        export_vertex_color="ACTIVE",
    )


def slab(a, b, base, top, d, t, c):
    box((a + b) / 2, (base + top) / 2, d - t / 2, b - a, top - base, t, c)


def face(pts, c):
    add(pts, [tuple(range(len(pts)))], c)


def line(path, r, c):
    for p, q in pairwise(path):
        rod(p, q, r, c, 6)


def wall(a, b, base, top, holes, c, d=0, t=0.34):
    for x, w, y0, y1 in holes:
        left, right = x - w / 2, x + w / 2
        if left > a:
            slab(a, left, base, top, d, t, c)
        if base < y0:
            slab(left, right, base, y0, d, t, c)
        if top > y1:
            slab(left, right, y1, top, d, t, c)
        a = right
    if b > a:
        slab(a, b, base, top, d, t, c)


def frame(x, w, lo, hi, d, c, bar=0.054):
    for u in [x - w / 2 + bar / 2, x + w / 2 - bar / 2]:
        box(u, (lo + hi) / 2, d, bar, hi - lo, 0.077, c)
    for y in [lo + bar / 2, hi - bar / 2]:
        box(x, y, d, w - 2 * bar, bar, 0.077, c)


def screen(x, w, lo, hi, d, c="637d92"):
    part("ShopGlass")
    face([(x - w / 2, lo, d), (x + w / 2, lo, d), (x + w / 2, hi, d), (x - w / 2, hi, d)], c)


def level(x, d):
    # Ground mesh sampled every two metres about the model's (0, 1) anchor.
    u = max(0, min((x + 4) / 2, len(levels[0]) - 1.00001))
    v = max(0, min((d + 8) / 2, len(levels) - 1.00001))
    a, b = int(u), int(v)

    def row(j):
        return levels[j][a] * (a + 1 - u) + levels[j][a + 1] * (u - a)

    return (row(b) * (b + 1 - v) + row(b + 1) * (v - b)) * 0.001


# Terrain in mm relative to Tokio at (0, 1). Samples every two metres
# from (-4, -8) to (24, 2), including the gradient through the drive.
# fmt: off
levels = [
    [-349, -375, -401, -409, -413, -417, -421, -425, -428, -432, -446, -491, -536, -582, -602],
    [-259, -286, -312, -321, -325, -329, -333, -337, -340, -350, -395, -440, -486, -531, -553],
    [-170, -197, -223, -233, -237, -241, -245, -249, -253, -299, -344, -390, -435, -481, -504],
    [-81, -107, -134, -145, -149, -153, -157, -161, -203, -248, -294, -339, -385, -430, -455],
    [8, -18, -45, -57, -61, -65, -69, -107, -152, -198, -243, -289, -334, -380, -407],
    [97, 71, 45, 31, 27, 23, -11, -56, -102, -147, -193, -238, -284, -329, -358],
]
# fmt: on

red = "c7394c"
rose = "d94255"
lead = "524e54"
iron = "312f35"
light = "e5e0d1"


def floor_tile(a, b, d, e, h, c):
    face([(x, level(x, z) + h, z) for x, z in [(a, d), (a, e), (b, e), (b, d)]], c)


def footway():
    part("Footway")

    # WGO 4261687/6. Grey half-bond paving slopes down past the copy shop.
    def kerb(x):
        return 1.514 - 0.0126 * x

    shades = ["a6a296", "a19e92", "b0aba0", "a5a198", "a19d94", "9e9c94"]
    a = -2.84
    while a < 22.65:
        b = min(a + 0.805, 22.65)
        for i, j, h, c in [
            (-1.888, -0.171, 0.015, "736f6c"),
            (-0.16, 0, 0.033, "b9b4ac"),
            (0, 0.098, 0.013, "706969"),
        ]:
            face([(x, level(x, kerb(x) + v) + h, kerb(x) + v) for x, v in [(a, i), (a, j), (b, j), (b, i)]], c)
        a = b
    for j in range(9):
        x = -2.84 - (j % 2) * 0.182
        while x < 22.65:
            a = max(-2.84, x + 0.003)
            b = min(22.65, x + 0.358)
            if a < b:
                face(
                    [
                        (u, level(u, kerb(u) + v) + 0.024, kerb(u) + v)
                        for u, v in [
                            (a, -0.345 - j * 0.17),
                            (a, -0.181 - j * 0.17),
                            (b, -0.181 - j * 0.17),
                            (b, -0.345 - j * 0.17),
                        ]
                    ],
                    rng.choice(shades),
                )
            x += 0.364
    for x in [-1.46, 7.644, 18.124, 21.507]:
        floor_tile(x - 0.215, x + 0.215, 0.334, 0.775, 0.034, "6b6761")
        floor_tile(x - 0.19, x + 0.19, 0.359, 0.75, 0.039, "887c73")
        for i in range(-4, 5):
            floor_tile(x + i * 0.036, x + i * 0.036 + 0.007, 0.392, 0.715, 0.042, "716b65")


def window(x, w, y, h, c, n=2, transom=0.41, guard=None, trim=True):
    part("Glass")
    slab(x - w / 2, x + w / 2, y, y + h, -0.142, 0.022, rng.choice(["5c5961", "51535b", "706469", "4b5360"]))
    part("Upper")
    frame(x, w, y, y + h, -0.104, c, 0.066)
    for k in range(1, n):
        box(x + w * (k / n - 0.5), y + (h - transom) / 2, -0.091, 0.082, h - transom, 0.096, c)
    if transom:
        box(x, y + h - transom, -0.091, w, 0.056, 0.084, c)
    box(x, y - 0.033, 0.003, w + 0.139, 0.069, 0.286, "9c988e")
    if trim:
        for i in [-1, 1]:
            box(x + i * (w / 2 + 0.028), y + h / 2, -0.041, 0.055, h, 0.206, "cfc7b8")
        box(x, y + h + 0.037, -0.041, w + 0.143, 0.075, 0.206, "dad1bf")
    else:
        for j in range(16):
            box(
                x + (j - 7.5) * w / 16,
                y + h + 0.109 - 0.039 * ((j - 7.5) / 8) ** 2,
                0.007,
                w / 16 - 0.007,
                0.19,
                0.015,
                "935848",
            )
    if guard:
        part("Iron")
        box(x, y + 0.338, 0.126, w + 0.113, 0.024, 0.038, guard)
        box(x, y + 0.049, 0.126, w + 0.113, 0.022, 0.03, guard)
        count = round(w / 0.131)
        for j in range(count):
            u = x + w * ((j + 0.5) / count - 0.5)
            line(
                [(u, y + 0.048, 0.126), (u, y + 0.188, 0.165), (u, y + 0.272, 0.126), (u, y + 0.334, 0.126)],
                0.009,
                guard,
            )
        for i in [-1, 1]:
            rod((x + i * w / 2, y + 0.338, 0), (x + i * w / 2, y + 0.338, 0.126), 0.018, guard)


def wire(a, b, y, c=black):
    part("Iron")
    for j in range(3):
        line(
            [
                (a + (b - a) * i / 10, y + j * 0.025 - 0.097 * sin(i * pi / 10 + j * 0.13), 0.082 + j * 0.011)
                for i in range(11)
            ],
            0.011,
            c,
        )
    for i in range(5):
        box(a + (b - a) * (i + 0.2) / 5, y - 0.027, 0.057, 0.024, 0.162, 0.126, zinc)


def pipe(x, top):
    part("Iron")
    rod((x, low, 0.074), (x, top, 0.074), 0.05, lead, 12)
    line([(x, top, 0.074), (x, top + 0.121, 0.183), (x, top + 0.141, 0.296)], 0.05, lead)
    for i in range(round(top)):
        rod((x, i + 0.22, 0.074), (x, i + 0.25, 0.074), 0.057, zinc, 12)


def roof(a, b, y, rise, cornice, dormer=None):
    """The lower row steps down between two taller houses. Close both gables."""
    part("Roof")
    for x in (a, b):
        face([(x, y, -0.014), (x, y + rise, -4.76), (x, y, -9.52)], "754f48")
        slab(x - 0.023, x + 0.023, low, y, -0.31, 9.21, "9c6452")
    if a == 8.23:
        # Keep the south end of the courtyard visible through number 23.
        slab(a, 10.966, 2.411, y, -7.795, 0.25, "71534b")
        slab(10.966, b, low, y, -7.795, 0.25, "71534b")
    else:
        slab(a, b, low, y, -7.795, 0.25, "71534b")
    for i in range(36):
        d = -9.52 * i / 36
        e = -9.52 * (i + 1) / 36

        def z(d):
            return y + rise * (1 - abs(d + 4.76) / 4.76)

        intervals = [(a, b)]
        if dormer and i < 6:
            intervals = [(a, dormer[0]), (dormer[1], b)]
        for x, t in intervals:
            face(
                [(x, z(d), d), (t, z(d), d), (t, z(e), e), (x, z(e), e)],
                rng.choice(["4c4a4b", "534f4f", "555254"]),
            )
            box((x + t) / 2, z(d), d, t - x, 0.027, 0.059, "343237")
    slab(a, b, y - 0.145, y + 0.101, 0.372, 0.42, cornice)
    slab(a, b, y + 0.077, y + 0.168, 0.422, 0.47, cornice)
    slab(a, b, y - 0.186, y - 0.142, 0.266, 0.317, lead)
    if dormer:
        l, r = dormer
        part("Upper")
        slab(l, r, y, y + 1.663, -0.491, 2.52, cornice)
        slab(l - 0.093, r + 0.093, y + 1.643, y + 1.784, -0.178, 2.867, cornice)
        with plane(0, -0.224):
            window((l + r) / 2, r - l - 0.231, y + 0.327, 1.168, cornice, 3, 0, None, False)
            slab(l, r, y + 0.312, y + 1.581, -0.177, 0.12, black)


def upper():
    # Pair of triple windows over the takeaway. The cream spandrel sits
    # between the sills, behind a pair of bowed blue-grey balcony rails.
    part("Diagonal")
    wall(-2.84, 2.88, 3.257, 9.226, [(-1.586, 0.841, 3.892, 8.514), (0.974, 3.191, 3.642, 8.591)], "b58e78")
    slab(-2.017, -1.152, 5.673, 6.677, 0, 0.318, "b58e78")
    for y in (3.642, 6.486):
        window(-1.586, 0.841, y + 0.25, 1.781, "e0ded1", 1, 1.069)
        window(0.974, 3.191, y, 2.105, "f1ebdf", 3, 0, "587282")
    part("Upper")
    slab(-0.619, 2.568, 5.79, 6.456, 0, 0.291, "938b7c")
    for j in range(6):
        box(-0.352 + j * 0.531, 6.13, -0.014, 0.525, 0.65, 0.056, "e1d8be")
    wire(-2.837, 2.831, 6.393)
    roof(-2.84, 2.88, 9.226, 3.601, "e7dfd1", (-0.511, 2.411))
    part("Diagonal")
    wall(2.88, 8.23, 2.846, 6.791, [(3.987, 1.236, 3.707, 5.791), (6.457, 1.236, 3.707, 5.791)], "c87c5b")
    wall(8.23, 16.2, 2.681, 7.006, [(9.617, 1.243, 3.687, 5.914), (14.239, 1.243, 3.687, 5.914)], "b57356")
    for x in (3.987, 6.457):
        window(x, 1.236, 3.707, 2.084, iron, 1, 0.448, iron)
    for x in (9.617, 14.239):
        window(x, 1.243, 3.687, 2.227, red, 2, 0.459, "b5b2a1")
    roof(2.88, 8.23, 6.791, 3.003, "302f32", (4.936, 7.828))
    # The upper lip meets the existing pigeon perch at 44.13 m.
    roof(8.23, 16.2, 7.006, 3.177, "dfd4bf")
    part("Upper")
    for i in range(53):
        box(8.332 + i * 0.149, 6.881, 0.252, 0.07, 0.095, 0.15, "cdbfa9")
    wire(8.291, 16.174, 6.728)
    pipe(8.135, 6.686)
    pipe(16.129, 6.835)


def disc(x, y, d, r, c):
    rod((x, y, d), (x, y, d + 0.003), r, c, 20)


def blossom(x):
    disc(x, 2.833, 0.179, 0.269, "cd5479")
    disc(x, 2.833, 0.183, 0.254, black)
    box(x, 2.721, 0.189, 0.128, 0.145, 0.009, "c5c6bf")
    for j in range(7):
        a, b = x + 0.151 * sin(j * 2.7), 2.869 + 0.138 * cos(j * 2.7) ** 2
        rod((x, 2.714, 0.191), (a, b, 0.191), 0.008, light, 5)
        for k in range(5):
            disc(a + 0.034 * sin(1.257 * k), b + 0.034 * cos(1.257 * k), 0.192, 0.024, "f5e1dc")
        disc(a, b, 0.196, 0.025, "d8819b")


def script(text, x, y, d, w, h, c):
    # A gentle cursive slant on the lower line of each sign.
    first = len(mesh.vertices)
    sign(text, x, y, d, w, h, c)
    for i in range(first, len(mesh.vertices)):
        u, v, t = mesh.vertices[i]
        mesh.vertices[i] = u + 0.245 * (t - y), v, t


def plate(x, y, r):
    disc(x, y, 0.041, r, "312327")
    disc(x, y, 0.045, r * 0.923, "5a4239")
    for j in range(8):
        u = x + 0.641 * r * sin(j * pi / 4)
        v = y + 0.641 * r * cos(j * pi / 4)
        disc(u, v, 0.049, r * 0.238, "f7ead7")
        disc(u, v, 0.053, r * 0.139, ["e88446", "a2a052", "ca6651"][j % 3])
    box(x, y, 0.055, 0.784 * r, 0.428 * r, 0.008, "db8251", 0.43)
    for i in range(-1, 2):
        box(x + i * r * 0.176, y + i * r * 0.081, 0.061, 0.041 * r, 0.422 * r, 0.003, "fee1c4", 0.23)


def menu(left):
    part("Menu")
    box(0, 1.228, 0.015, 1.514, 2.063, 0.033, "eeeee7")
    if not left:
        sign("TOKIO", -0.401, 2.117, 0.04, 0.572, 0.124, black)
        sign("SUSHI BAR", -0.401, 1.936, 0.04, 0.626, 0.112, black)
        script("& Take away", -0.402, 1.773, 0.04, 0.56, 0.083, iron)
        plate(-0.409, 1.132, 0.318)
        for j in range(4):
            plate(0.546, 0.517 + j * 0.467, 0.174)
    for u in [-0.401, 0.136] if left else [0.146]:
        for i in range(39):
            w = rng.uniform(0.134, 0.261)
            box(
                u - 0.203 + w / 2,
                0.389 + 0.044 * i,
                0.041,
                w,
                0.014 if i % 7 else 0.029,
                0.009,
                black if i % 7 == 0 else lead,
            )
            box(u + 0.141, 0.389 + 0.044 * i, 0.041, 0.046, 0.017, 0.007, iron)
    for x, c in [(-0.365, "244575"), (0.365, "cb3b36")]:
        box(x, 0.263, 0.041, 0.723, 0.062, 0.007, c)


def tokio_sign():
    part("Sign")
    slab(-2.427, 2.444, 2.507, 3.126, 0.175, 0.149, "f4f3ef")
    for x in (-2.068, 2.093):
        blossom(x)
    for dx in (-0.016, 0.0, 0.016):
        sign("TOKIO SUSHI BAR", 0.006 + dx, 2.908, 0.182 + dx * 0.086, 3.332, 0.268, "111219")
    script("& Take away", 0.01, 2.662, 0.185, 1.029, 0.142, black)
    for x in (-1.129, 1.149):
        box(x, 2.653, 0.188, 1.079, 0.023, 0.012, black)
    for x in (-1.876, -0.568, 0.596, 1.893):
        part("Iron")
        line([(x, 3.177, 0.001), (x, 3.177, 0.411), (x - 0.106, 3.119, 0.533)], 0.024, iron)
        box(x - 0.104, 3.061, 0.547, 0.198, 0.136, 0.195, iron, 0.428)
        box(x - 0.07, 2.99, 0.547, 0.177, 0.024, 0.17, zinc, 0.428)
    # One-way plate bolted to the left jamb.
    with plane(-2.653, 0.236, -0.831):
        box(0, 2.918, 0, 0.373, 0.465, 0.038, "264981")
        frame(0, 0.348, 2.708, 3.124, 0.013, "dee3df", 0.014)
        box(0, 2.893, 0.035, 0.057, 0.237, 0.015, chalk)
        face([(-0.102, 2.969, 0.052), (0.102, 2.969, 0.052), (0, 3.082, 0.052)], chalk)
    line([(-2.634, 2.895, 0.001), (-2.634, 2.895, 0.24)], 0.029, zinc)


def sushi():
    part("Piers")
    for x in (-2.615, 2.645):
        for j in range(5):
            box(x, 0.242 + 0.527 * j, -0.162, 0.446, 0.519, 0.372, "d2c8b7")
        box(x, -0.203, -0.162, 0.449, 0.431, 0.378, stone)
    slab(-2.84, 2.88, 2.41, 3.259, 0.019, 0.78, "d6cbbb")
    slab(-2.84, 2.88, 3.244, 3.347, 0.098, 0.254, stone)
    slab(-2.413, 2.424, 2.41, 2.588, -0.74, 2.29, "b5afa3")
    part("Iron")
    rod((-0.452, -0.119, -0.124), (-0.452, 2.424, -0.124), 0.073, "a5a5a3", 18)
    for y in (-0.011, 2.347):
        rod((-0.452, y, -0.124), (-0.452, y + 0.066, -0.124), 0.094, lead, 16)
    for x, n in [(-2.564, "17"), (2.567, "19")]:
        sign(n, x, 1.646, 0.029, 0.087, 0.059, iron)
    for x, j in [(-2.39, -1), (2.41, 1)]:
        part("Doors")
        box(x, 1.025, -0.219, 0.144, 2.778, 0.452, light)
        with plane(x - 0.208 * j, -0.394, 0.159 * j):
            box(0, 1.067, -0.084, 0.443, 2.692, 0.151, "d4cbb6")
            part("Menu")
            box(0, 1.379, 0.019, 0.396, 1.084, 0.029, "f7f5eb")
            for y in [1.124, 1.633]:
                plate(0, y, 0.168)
            disc(0, 1.993, 0.064, 0.141, black)
            oval(0, 1.991, 0.097, 0.097, 0.048, 0.077, zinc, 8)
    for a, d, b, e, left in [(-2.39, -0.43, -0.38, -2.46, True), (1.01, -2.46, 2.41, -0.43, False)]:
        w = hypot(a - b, d - e)
        with plane((a + b) / 2, (d + e) / 2, atan2(d - e, b - a)):
            part("Doors")
            slab(-w / 2, w / 2, -0.223, 2.429, 0, 0.137, "cfc6ac")
            slab(-w / 2, w / 2, low, 0.04, 0.019, 0.135, stone)
            with plane(0.889 - w / 2 if left else -0.127, 0):
                menu(left)
            if left:
                part("Doors")
                x = w / 2 - 0.549
                frame(x, 1.065, -0.076, 2.281, 0.049, light, 0.094)
                for y in (0.481, 1.564):
                    box(x, y, 0.033, 0.876, 0.915, 0.032, "6c6963")
                box(x, 1.012, 0.045, 0.93, 0.139, 0.048, light)
                box(x + 0.387, 0.987, 0.123, 0.161, 0.031, 0.067, "54493a")
    part("Doors")
    frame(0.315, 1.41, -0.124, 2.411, -2.426, iron)
    box(-0.054, 1.164, -2.413, 0.068, 2.448, 0.063, iron)
    rod((0.063, 0.842, -2.32), (0.063, 1.287, -2.32), 0.017, light)
    for y in (0.895, 1.226):
        rod((0.063, y, -2.42), (0.063, y, -2.32), 0.017, zinc)
    for j in range(6):
        box(-0.203, 1.947 - 0.207 * j, -2.382, 0.173, 0.155, 0.016, ["739479", "b8bebb", "935759"][j % 3])
    screen(0.313, 1.339, -0.133, 2.392, -2.441, "393139")
    part("Doors")
    slab(-0.49, 1.164, -0.331, 2.643, -3.117, 0.101, "2d2526")
    for j in range(15):
        box(-0.417 + 0.103 * j, 1.13, -3.007, 0.065, 2.571, 0.167, "443331")
    for x in (-0.413, 1.092):
        box(x, 1.137, -2.811, 0.214, 2.654, 0.808, iron)
    part("Footway")
    for i in range(16):
        for j in range(9):
            x = -2.544 + 0.32 * i
            d = -2.729 + 0.31 * j
            floor_tile(x, x + 0.313, d, d + 0.303, 0.036, rng.choice(["454345", "494748", "5c5753", "4d4a47"]))
    tokio_sign()


def houses():
    # 21 is the narrower house. Its mailboxes are mounted on the brick
    # pier by the door. Red double leaves occupy the last bay of 23.
    part("Diagonal")
    wall(2.88, 8.23, low, 2.846, [(3.982, 1.083, -0.101, 2.587), (6.458, 1.947, 0.649, 2.587)], "c87c5b")
    wall(10.95, 16.2, low, 2.683, [(11.913, 1.012, -0.207, 2.551), (14.746, 2.187, -0.264, 2.551)], "b57356")
    window(6.458, 1.947, 0.649, 1.938, iron, 2, 0.438)
    part("Piers")
    for a, b in [(2.88, 3.396), (4.566, 8.198)]:
        slab(a, b, low, 0.286, 0.031, 0.13, "b6aea0")
    for x, w, y, col, cnt in [
        (3.982, 1.08, -0.097, iron, 1),
        (11.913, 1.02, -0.209, red, 1),
        (14.746, 2.191, -0.267, red, 2),
    ]:
        part("Doors")
        frame(x, w, y, 2.587, -0.112, col, 0.079)
        for j in range(cnt):
            u = x + w * ((j + 0.5) / cnt - 0.5)
            frame(u, w / cnt, y, 2.038, -0.109, col, 0.066)
            box(u, y / 2 + 1, -0.169, w / cnt, 2.046 - y, 0.039, col)
            if cnt == 1:
                box(x, 1.037, -0.047, 0.298, 0.078, 0.079, zinc)
                box(x, 1.045, -0.002, 0.247, 0.043, 0.027, black)
                box(x - 0.392, 0.931, -0.013, 0.129, 0.034, 0.137, zinc)
        part("Glass")
        box(x, 2.311, -0.163, w, 0.674, 0.034, "494043")
    part("Iron")
    for i in range(2):
        box(4.977, 1.288 - 0.268 * i, 0.084, 0.364, 0.24, 0.137, iron)
        box(4.977, 1.321 - 0.268 * i, 0.166, 0.291, 0.031, 0.021, black)
        box(4.968, 1.247 - 0.268 * i, 0.159, 0.117, 0.037, 0.014, light)
    for x in (4.693, 11.233):
        box(x, 1.315, 0.026, 0.153, 0.334, 0.083, zinc)
        for j in range(6):
            box(x, 1.187 + j * 0.048, 0.077, 0.102, 0.03, 0.021, light)
    box(11.203, 1.735, 0.044, 0.456, 0.33, 0.041, "586781")
    sign("Privé parking", 11.203, 1.808, 0.072, 0.401, 0.071, chalk)
    for x, n in [(4.833, "21"), (12.633, "23")]:
        box(x, 1.613, 0.024, 0.088, 0.116, 0.044, chalk)
        sign(n, x, 1.612, 0.056, 0.067, 0.059, iron)
    part("Passage")
    slab(8.23, 10.95, 2.318, 2.681, 0.018, 7.652, "92877a")
    for i in range(31):
        box(8.274 + 0.087 * i, 2.532, 0.027, 0.077, 0.281, 0.021, "ad664c")
    for d in (-0.249, -1.826, -3.276, -5.284):
        box(9.607, 2.247, d, 2.769, 0.145, 0.12, lead)
        box(9.607, 2.182, d, 2.799, 0.033, 0.223, "645f5c")
    for x in (8.289, 10.904):
        box(x, 1.124, 0.043, 0.087, 2.455, 0.132, zinc)
        box(x, 0.016, -3.681, 0.147, 0.798, 7.416, stone)
        part("Diagonal")
        box(x, 1.046, -3.754, 0.119, 2.847, 7.487, "854c3b")
        part("Passage")
    # Just beyond the drive the sight line opens to the parked car and
    # pale blockwork. They are scenery beyond the playable arch.
    slab(6.735, 11.538, -0.912, 2.283, -14.506, 0.171, "c2b9a2")
    for j in range(16):
        box(9.177, -0.645 + 0.186 * j, -14.491, 4.745, 0.014, 0.028, "a39380")
    face(
        [(8.19, -0.379, -7.21), (10.978, -0.386, -7.21), (11.54, -0.672, -14.49), (6.691, -0.651, -14.49)],
        "bcb19e",
    )
    with plane(10.931, -8.416, -1.496):
        box(0, 0.655, 0.052, 0.846, 2.168, 0.069, "9f4338")
        box(0, 1.145, 0.096, 0.691, 0.741, 0.028, "444345")
        box(-0.321, 0.552, 0.11, 0.041, 0.199, 0.06, light)
    with plane(9.448, -9.421):
        # A compact hatchback in the private lot, with no brand or plate details.
        for x in (-0.726, 0.726):
            for d in (-1.47, 1.481):
                rod((x - 0.093, -0.126, d), (x + 0.093, -0.126, d), 0.297, "28282a", 14)
        box(0, -0.061, 0, 1.668, 0.367, 3.966, "464546")
        box(0, 0.214, 0.014, 1.701, 0.472, 3.984, "b4b5b4")
        face(
            [(-0.829, 0.437, 1.994), (0.829, 0.437, 1.994), (0.672, 1.015, 1.528), (-0.672, 1.015, 1.528)],
            "43515d",
        )
        for side in (-1, 1):
            box(side * 0.652, 0.312, 2.016, 0.366, 0.138, 0.049, "9e3833")
            box(side * 0.652, 0.312, 2.051, 0.235, 0.034, 0.027, "e3d3ba")
            line([(side * 0.822, 0.389, 1.995), (side * 0.681, 1.041, 1.528)], 0.046, "a7a5a1")
        box(0, 1.039, 0.111, 1.421, 0.086, 3.058, "bab9b4")
        box(0, 0.246, 2.021, 0.514, 0.116, 0.018, "d1ccc1")
        box(0, 0.023, 2.017, 1.623, 0.038, 0.041, lead)
    for i in range(3):
        for j in range(9):
            floor_tile(
                8.243 + 0.907 * i, 9.142 + 0.907 * i, -7.268 + j * 0.819, -6.459 + j * 0.819, 0.029, "78716a"
            )


def blade():
    part("Sign")
    box(0.011, 3.532, 0.407, 0.088, 0.624, 0.641, "a09a99")
    for y in (3.292, 3.765):
        box(0.011, y, 0.035, 0.041, 0.046, 0.179, iron)
    for side in (-1, 1):
        with plane(0.011 + side * 0.044, 0.407, side * pi / 2):
            box(0, 3.532, 0, 0.625, 0.606, 0.013, "f5eee7")
            # A perched raven, thin branch, hooked beak and a script wordmark.
            box(0.003, 3.49, 0.013, 0.456, 0.011, 0.007, iron, -0.028)
            box(-0.032, 3.519, 0.013, 0.013, 0.072, 0.007, iron, -0.283)
            box(0.008, 3.519, 0.013, 0.011, 0.072, 0.007, iron, 0.112)
            box(-0.085, 3.544, 0.012, 0.055, 0.162, 0.01, black, -0.593)
            oval(-0.006, 3.628, 0.016, 0.063, 0.109, 0.009, black)
            disc(0.039, 3.714, 0.015, 0.045, black)
            disc(0.054, 3.724, 0.021, 0.006, warm)
            face([(0.059, 3.731, 0.021), (0.137, 3.694, 0.021), (0.062, 3.698, 0.021)], black)
            box(-0.038, 3.614, 0.025, 0.048, 0.137, 0.004, "343139", -0.402)
            script("Copy De Raaf", 0, 3.399, 0.017, 0.521, 0.092, iron)
            sign("LEUVEN", 0, 3.301, 0.017, 0.247, 0.044, iron)
            for x in (-0.29, 0.29):
                for y in (3.264, 3.801):
                    disc(x, y, 0.017, 0.009, zinc)


def printers():
    part("Printers")
    slab(-3.027, 3.071, low, 3.349, -4.571, 0.274, "aea387")
    slab(-3.027, 3.071, -0.208, 0.002, -0.228, 4.633, "915e4c")
    slab(-3.027, 3.071, 3.106, 3.276, -0.207, 4.675, "cac4b6")
    for side in (-1, 1):
        box(side * 2.844, 1.552, -2.433, 0.136, 3.326, 4.549, "bdaf90")
        for i in range(7):
            box(side * 2.758, 0.386 + i * 0.339, -2.643, 0.035, 0.023, 3.841, "877c6d")
        for j in range(4):
            box(side * 1.633, 3.082, -0.802 - j, 0.174, 0.071, 0.79, "f6fff3")
    for x, d, c in [
        (-2.064, -1.197, lead),
        (1.857, -1.112, "c5c6be"),
        (0.174, -3.693, "cdcdc4"),
        (2.093, -3.522, zinc),
    ]:
        box(x, 0.489, d, 0.936, 0.898, 0.692, c)
        box(x, 1.009, d, 0.926, 0.163, 0.674, iron)
        box(x, 1.146, d, 0.935, 0.117, 0.698, c)
        box(x - 0.052, 1.257, d, 0.664, 0.101, 0.529, light)
        box(x + 0.172, 1.315, d, 0.289, 0.036, 0.509, c)
        for y in (0.238, 0.449, 0.66, 0.864):
            box(x, y, d + 0.357, 0.893, 0.018, 0.01, iron)
            box(x, y - 0.048, d + 0.372, 0.293, 0.051, 0.041, lead)
        box(x + 0.372, 1.069, d + 0.342, 0.218, 0.153, 0.087, iron)
        box(x + 0.372, 1.069, d + 0.392, 0.177, 0.104, 0.018, "78a9ab")
    for x in (-0.987, 1.023):
        box(x, 0.836, -1.143, 0.587, 0.089, 0.836, light)
        box(x, 0.442, -1.488, 0.541, 0.873, 0.104, lead)
        box(x, 1.072, -1.164, 0.089, 0.427, 0.051, zinc)
        box(x, 1.219, -1.158, 0.445, 0.311, 0.081, iron)
        box(x, 1.215, -1.094, 0.12, 0.166, 0.056, zinc)
    for i in range(9):
        for j in range(4):
            box(
                -2.328 + i * 0.306,
                0.52 + j * 0.485,
                -4.319,
                0.276,
                0.416,
                0.532,
                ["697880", "deb678", warm, light][(i + j) % 4],
            )
            box(-2.328 + i * 0.306, 0.51 + j * 0.485, -4.046, 0.182, 0.057, 0.032, "e5ded2")


def copy_shop():
    part("Diagonal")
    wall(-3.22, 3.24, 4.015, 10.261, [(-1.619, 1.344, 4.046, 9.395), (1.621, 1.344, 4.046, 9.395)], "925e4e")
    for x in (-1.619, 1.621):
        part("Diagonal")
        slab(x - 0.688, x + 0.688, 6.476, 7.515, 0, 0.314, "925e4e")
        window(x, 1.344, 4.046, 2.43, red, 2, 0.482, None, False)
        window(x, 1.344, 7.515, 1.88, red, 2, 0.397, None, False)
    roof(-3.22, 3.24, 10.261, 4.161, "e8e1d1")
    part("Upper")
    for y in (4.026, 7.482):
        box(0.01, y, -0.014, 6.46, 0.092, 0.218, "b3ad9c")
    wire(-3.16, 3.225, 4.079)
    part("Iron")
    line([(2.627, 6.961, -0.091), (2.627, 7.268, 1.022), (2.627, 7.268, 1.499)], 0.041, lead)
    box(2.627, 7.26, 1.436, 0.283, 0.091, 0.613, lead)
    box(2.627, 7.194, 1.435, 0.243, 0.047, 0.542, light)
    for j in range(3):
        x = 2.862 + j * 0.061
        line(
            [(x + 0.163 * cos(i * pi / 8), 4.298 + 0.162 * sin(i * pi / 8), 0.137 + j * 0.018) for i in range(17)],
            0.012,
            iron,
        )
    box(2.911, 4.443, 0.101, 0.317, 0.234, 0.217, "9a958b")
    part("Doors")
    slab(-3.22, 3.24, 3.129, 3.991, 0.058, 0.447, rose)
    for a, b in [(-3.22, -2.85), (2.87, 3.24)]:
        slab(a, b, low, 3.127, 0.057, 0.474, red)
    for x in (-1.728, 1.748):
        slab(x - 1.128, x + 1.128, low, 0.013, -0.009, 0.489, stone)
        box(x, 0.472, -0.256, 2.248, 0.935, 0.146, "b93649")
        box(x, 0.472, -0.162, 0.059, 0.931, 0.061, red)
        frame(x, 2.251, 0.015, 3.13, -0.182, red, 0.062)
        box(x, 0.927, -0.17, 2.245, 0.071, 0.071, rose)
        screen(x, 2.189, 0.957, 3.076, -0.217)
        part("Doors")
    box(0.011, -0.103, -0.187, 1.228, 0.227, 0.437, "928d88")
    frame(0.011, 1.219, 0.011, 3.128, -0.185, red, 0.076)
    box(0.011, 2.071, -0.172, 1.143, 0.106, 0.106, rose)
    sign("25", -0.785, 0.919, -0.13, 0.087, 0.063, black)
    box(-0.793, 0.805, -0.163, 0.257, 0.081, 0.073, iron)
    box(-0.793, 0.814, -0.114, 0.206, 0.037, 0.027, black)
    rod((0.515, 0.745, -0.047), (0.515, 1.301, -0.047), 0.016, zinc)
    for y in (0.853, 1.227):
        rod((0.515, y, -0.196), (0.515, y, -0.047), 0.019, zinc)
    script("Copy De Raaf", 0.013, 1.104, -0.158, 0.572, 0.063, light)
    for x, y, w, h in [(-0.767, 1.217, 0.224, 0.463), (0.017, 1.546, 0.244, 0.314), (0.84, 1.077, 0.202, 0.24)]:
        box(x, y, -0.179, w, h, 0.014, "f1e1b5")
        for j in range(4):
            box(x, y + (j - 1.5) * h * 0.211, -0.16, w * 0.828, h * 0.133, 0.011, "395384" if j % 2 else red)
    screen(0.011, 1.107, 0.046, 3.062, -0.213, "6b727b")
    blade()
    printers()


footway()
sushi()
houses()
upper()
export("Tokio")
copy_shop()
export("DeRaaf")
