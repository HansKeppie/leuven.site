"""Frisador, Kerkstraat 28 in Bertem.

blender -b --factory-startup --python cities/leuven/bake/frisador.py

Local X heads downhill, D out towards the road, Y up. The GRB front is
rotated 1.66 degrees from the old window pin. Coordinates in metres.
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

rng = Random(239)
black, zinc, chalk, warm, stone = "1b1a20", "999b9b", "eeeae0", "ded1bc", "898580"
red, clay = "844f40", "92573e"
low = -0.703
batches = {}


def part(name):
    # Keep one draw per finish, including both sides of the house.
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
    part("Screen")
    face([(x - w / 2, lo, d), (x + w / 2, lo, d), (x + w / 2, hi, d), (x - w / 2, hi, d)], c)


def level(x, d):
    # Ground mesh sampled every two metres about the model's (0, 1) anchor.
    u = max(0, min((x + 12) / 2, len(levels[0]) - 1.00001))
    v = max(0, min((d + 16) / 2, len(levels) - 1.00001))
    a, b = int(u), int(v)

    def row(j):
        return levels[j][a] * (a + 1 - u) + levels[j][a + 1] * (u - a)

    return (row(b) * (b + 1 - v) + row(b + 1) * (v - b)) * 0.001


# Two-metre terrain samples in mm. SW corner (-12, -16), anchor (0, 1).
# fmt: off
levels = [
    [1092, 970, 848, 725, 603, 481, 358, 251, 134, 13, -104, -220, -337, -453, -570],
    [1031, 908, 786, 664, 541, 419, 297, 216, 137, 4, -129, -262, -379, -496, -612],
    [969, 847, 725, 602, 480, 358, 235, 180, 129, 7, -126, -259, -392, -525, -655],
    [908, 785, 663, 541, 418, 296, 196, 145, 94, 9, -123, -256, -389, -522, -655],
    [846, 724, 601, 479, 357, 234, 160, 109, 58, 7, -121, -254, -387, -520, -653],
    [784, 662, 540, 417, 295, 175, 124, 74, 23, -28, -118, -251, -384, -517, -650],
    [723, 600, 478, 356, 234, 140, 89, 38, -13, -64, -115, -248, -381, -514, -647],
    [661, 539, 417, 294, 172, 104, 53, 2, -48, -99, -150, -246, -379, -512, -645],
    [600, 477, 355, 233, 120, 69, 18, -33, -84, -135, -186, -243, -376, -509, -642],
    [538, 416, 293, 171, 84, 33, -18, -69, -120, -170, -221, -272, -373, -506, -639],
    [476, 354, 232, 110, 48, -2, -53, -104, -155, -206, -257, -308, -371, -504, -637],
    [422, 293, 170, 64, 13, -38, -89, -140, -191, -242, -293, -343, -394, -501, -634],
    [387, 231, 109, 28, -23, -74, -124, -175, -226, -277, -328, -379, -430, -498, -631],
    [352, 173, 47, -7, -58, -109, -160, -211, -262, -313, -364, -415, -465, -516, -629],
]
# fmt: on


# The white pointing and irregular stone apron are distinctive, especially
# from uphill. Subdivide the apron into fitted stones, leaving mortar between.
def flags(a, b, base, top):
    part("FineStone")
    slab(a, b, base, top, 0.048, 0.118, "dfd7c6")
    centres = [(rng.uniform(a, b), rng.uniform(base, top)) for _ in range(round(22 * (b - a) * (top - base)))]
    for x, y in centres:
        pts = [(a, base), (b, base), (b, top), (a, top)]
        for u, v in centres:
            dx, dy = u - x, v - y
            if (dx == 0 and dy == 0) or not pts:
                continue
            val = [dx * (px - (x + u) / 2) + dy * (py - (y + v) / 2) + 0.0075 * hypot(dx, dy) for px, py in pts]
            shape = []
            for j, (xx, yy) in enumerate(pts):
                if (val[j] > 0) != (val[j - 1] > 0):
                    f = val[j] / (val[j] - val[j - 1])
                    shape.append((xx + (pts[j - 1][0] - xx) * f, yy + (pts[j - 1][1] - yy) * f))
                if val[j] <= 0:
                    shape.append((xx, yy))
            pts = shape
        if len(pts) >= 3:
            d = rng.uniform(0.052, 0.059)
            face(
                [(xx, yy, d) for xx, yy in pts],
                rng.choice(["827567", "877964", "8e7c68", "705e51", "907d65", "7c7261", "716757"]),
            )


clays = ["825c4b", "946046", "894d42", "906051", "9f6150", "885648", "825347", "965b48", "6c4b40"]
mortar = "e3d5bf"


def courses(a, b, base, top, holes):
    part("FineStone")
    wall(a, b, base, top, holes, mortar)
    n = round((top - base) / 0.079)
    for i in range(n):
        y = base + (top - base) * i / n
        h = (top - base) / n
        x = a
        spans = [(a, b)]
        for u, w, y0, y1 in holes:
            if y >= y1 or y + h <= y0:
                continue
            xa, xb = spans.pop()
            spans.extend([(xa, u - w / 2), (u + w / 2, xb)])
        for xa, xb in spans:
            x = xa
            k = 0
            while x < xb - 0.016:
                w = rng.uniform(0.19, 0.239)
                if (k == 0 and i % 2) or rng.random() < 0.067:
                    w *= 0.542
                if x + w > xb - 0.075:
                    w = xb - x
                d = rng.uniform(0.003, 0.008)
                face(
                    [
                        (x + 0.008, y + 0.007, d),
                        (x + w - 0.007, y + 0.005, d),
                        (x + w - 0.006, y + h - 0.008, d),
                        (x + 0.005, y + h - 0.006, d),
                    ],
                    rng.choice(clays),
                )
                k += 1
                x += w
    # Radial heads with pale joints and a real recess at the jambs.
    for u, w, y0, y1 in holes:
        for i in range(15):
            points = []
            for end, t in [(i, 0), (i + 1, 0), (i + 1, 1), (i, 1)]:
                q = 2 * (end / 15) - 1
                points.append((u + q * (w / 2 + t * 0.049), y1 + 0.055 * (1 - q * q) + t * 0.207, 0.02))
            face(points, mortar)
            for k, (x, y, d) in enumerate(points):
                points[k] = (x + (0.006 if k in [0, 3] else -0.006), y + (0.004 if k < 2 else -0.005), 0.025)
            face(points, rng.choice(clays))
        for signX in [-1, 1]:
            x = u + signX * (w / 2 - 0.002)
            for i in range(round((y1 - y0) / 0.079)):
                y = y0 + i * 0.079
                face([(x, y, 0), (x, y, -0.185), (x, y + 0.067, -0.185), (x, y + 0.067, 0)], rng.choice(clays))


def window(x, w, base, top, shutter=0):
    part("Upper")
    frame(x, w, base, top, -0.151, "d4d1cb")
    box(x, base - 0.043, -0.063, w + 0.198, 0.089, 0.42, "958f91")
    box(x, base - 0.082, 0.05, w + 0.149, 0.049, 0.142, "777373")
    box(x, (base + top) / 2, -0.357, w + 0.044, top - base, 0.023, "626772")
    for j in range(14):
        xx = x + (j - 6.5) * w / 14
        c = rng.choice(["8e8a82", "888489", "696874", "727282"])
        if base > 3:
            continue
        face(
            [
                (xx - w / 28, base, -0.32),
                (xx + w / 28, base, -0.28),
                (xx + w / 28, top, -0.28),
                (xx - w / 28, top, -0.32),
            ],
            c,
        )
    if base > 3:
        # Pale glass, the opposing roofline and a pair of cable reflections.
        left, right = x - w / 2, x + w / 2
        y = base + 0.19 + x * 0.032
        face([(left, y, -0.217), (right, y + 0.231, -0.217), (right, top, -0.217), (left, top, -0.217)], "8b8b92")
        for t in [0.0, 0.031]:
            line([(left, y + 0.393 + t, -0.21), (right, y + 0.286 + t, -0.21)], 0.006, "4d5059")
    if shutter:
        n = round((top - base) * shutter / 0.051)
        box(x, top - 0.084, -0.062, w, 0.168, 0.126, "e2dfd8")
        for j in range(n):
            box(x, top - 0.191 - j * 0.051, -0.071, w - 0.039, 0.049, 0.056, "d9d9db")
        box(x, top - 0.176 - n * 0.051, -0.059, w - 0.034, 0.049, 0.086, "b8b6b5")
    screen(x, w, base, top, -0.168, "546378")


def ring(x, y, r, z, t, c):
    line([(x + cos(i * pi / 12) * r, y + sin(i * pi / 12) * r, z) for i in range(25)], t, c)


def door(x, w):
    part("Doors")
    # Two shallow stone steps. White wooden leaf with four narrow lights
    # separated by a round boss. Letterbox and services on the right pier.
    slab(x - 0.612, x + 0.612, -0.394, 0.048, 0.489, 0.59, "737071")
    slab(x - 0.633, x + 0.633, 0.025, 0.073, 0.51, 0.574, "918e8c")
    slab(x - 0.542, x + 0.542, 0.041, 0.201, 0.205, 0.501, "888481")
    slab(x - 0.563, x + 0.563, 0.176, 0.235, 0.234, 0.544, "a39e9b")
    frame(x, w, 0.236, 2.786, -0.161, "f0eee3", 0.061)
    slab(x - w / 2, x + w / 2, 0.247, 2.784, -0.233, 0.051, "252529")
    box(x, 1.295, -0.161, w - 0.079, 2.066, 0.072, "e3e1dc")
    box(x, 2.312, -0.104, w - 0.082, 0.052, 0.084, chalk)
    for u in [-0.159, 0.159]:
        for y, h in [(0.861, 0.727), (1.691, 0.878)]:
            frame(x + u, 0.231, y - h / 2, y + h / 2, -0.095, chalk, 0.019)
            box(x + u, y, -0.108, 0.199, h - 0.039, 0.021, "383437")
            box(x + u - 0.066, y, -0.093, 0.031, h - 0.056, 0.008, "525053")
    rod((x, 1.229, -0.128), (x, 1.229, -0.041), 0.181, chalk, 32)
    ring(x, 1.229, 0.171, -0.034, 0.012, "bdbbb6")
    rod((x, 1.229, -0.045), (x, 1.229, 0.012), 0.044, "574432")
    oval(x, 1.229, 0.027, 0.063, 0.063, 0.056, "957144")
    oval(x - 0.021, 1.248, 0.072, 0.013, 0.012, 0.008, "f6d794", 6)
    box(x + 0.705, 1.643, 0.034, 0.146, 0.11, 0.041, "d2b88e")
    sign("28", x + 0.705, 1.644, 0.057, 0.118, 0.077, black)
    box(x + 1.031, 0.941, 0.177, 0.416, 0.412, 0.341, "e8e2d9")
    box(x + 1.031, 1.074, 0.344, 0.379, 0.049, 0.019, "373333")
    box(x + 1.031, 1.132, 0.36, 0.404, 0.048, 0.142, "d1cdc8", -0.019)
    box(x + 1.031, 0.864, 0.349, 0.203, 0.072, 0.016, "c4bbb0")
    box(x + 1.031, 0.861, 0.362, 0.154, 0.034, 0.011, chalk)
    box(x + 1.079, 0.081, 0.205, 0.201, 0.552, 0.179, "ded6c9")
    box(x + 1.079, 0.163, 0.296, 0.079, 0.114, 0.011, "d2aa4d")


def salon(x, y):
    # The outer grey tube and the thin printed border are separate.
    part("Letters")
    for k in [-1, 1]:
        rod((x - 0.619, y + 0.623 * k, 0.095), (x + 0.619, y + 0.623 * k, 0.095), 0.017, zinc)
        rod((x + 0.614 * k, y - 0.612, 0.095), (x + 0.614 * k, y + 0.612, 0.095), 0.017, zinc)
        for t in [-0.533, 0, 0.533]:
            line(
                [(x + t, y + 0.524 * k, 0.086), (x + t, y + 0.567 * k, 0.141), (x + t, y + 0.633 * k, 0.108)],
                0.006,
                "c7c0b9",
            )
            line(
                [(x + 0.524 * k, y + t, 0.086), (x + 0.567 * k, y + t, 0.141), (x + 0.633 * k, y + t, 0.108)],
                0.006,
                "c7c0b9",
            )
    box(x, y, 0.096, 1.13, 1.13, 0.027, "1b1b20")
    for label, offset, width, h in [
        ("Dames & Heren", 0.468, 0.576, 0.06),
        ("Kinderkapsalon", 0.387, 0.538, 0.054),
        ("Op afspraak", 0.303, 0.406, 0.047),
    ]:
        sign(label, x, y + offset, 0.114, width, h, chalk)
    frame(x, 0.671, y - 0.476, y + 0.217, 0.086, chalk, 0.009)
    sign("F", x - 0.188, y - 0.103, 0.121, 0.159, 0.216, "fffdf1")
    sign("RISADOR", x + 0.086, y - 0.171, 0.121, 0.372, 0.081, "fffdf1")
    sign("KAPSALON", x, y - 0.323, 0.121, 0.391, 0.061, chalk)
    gold = "d4b16a"
    for k in [-1, 1]:
        ring(x - 0.115, y + 0.103 + 0.049 * k, 0.034, 0.119, 0.006, gold)
        line(
            [
                (x - 0.091, y + 0.103 + 0.031 * k, 0.119),
                (x - 0.013, y + 0.103, 0.119),
                (x + 0.142, y + 0.103 - 0.045 * k, 0.119),
            ],
            0.007,
            gold,
        )
    oval(x - 0.013, y + 0.103, 0.133, 0.012, 0.012, 0.009, chalk, 6)


def sale(x, y):
    # Both leaves of a temporary V board above the centre sash.
    part("Sale")
    for s in [-1, 1]:
        with plane(x + s * 0.254, 0.291, s * 0.811):
            box(0, y, 0, 0.744, 0.836, 0.032, chalk)
            box(0, y - 0.111, 0.02, 0.738, 0.179, 0.01, "272627")
            box(0, y - 0.309, 0.018, 0.738, 0.205, 0.01, "164334")
            sign("GVE", 0, y + 0.178, 0.023, 0.529, 0.167, "194338")
            sign("TE KOOP", 0, y - 0.109, 0.03, 0.537, 0.08, chalk)
            for i in [-1, 1]:
                rod((s * 0.343, y + i * 0.369, 0.028), (s * 0.343, y + i * 0.369, -0.121), 0.013, zinc)


# Number 28. Front and both gables follow the measured corners.
front = atan2(0.26, 8.97)
span = hypot(0.26, 8.97)
eaves = 5.732
peak = 8.656
with plane(-3.11, 1.12, front):
    c1, c2, c3 = 1.227, 4.432, 7.536
    courses(0, span, low, 3.281, [(c1, 1.024, 0.802, 2.786), (c2, 1.024, 0.802, 2.786), (c3, 0.994, 0.201, 2.786)])
    courses(0, span, 3.281, eaves, [(x, 1.05, 3.824, 5.305) for x in [c1, c2, c3]])
    for x in [c1, c2, c3]:
        window(x, 1.05, 3.824, 5.305)
    window(c1, 1.024, 0.802, 2.786, 0.56)
    window(c2, 1.024, 0.802, 2.786)
    flags(0, c3 - 0.497, -0.275, 0.539)
    flags(c3 + 0.497, span, -0.275, 0.539)
    door(c3, 0.994)
    salon(5.985, 1.907)
    sale(c2, 3.387)
    part("Iron")
    for x in [0.246, 2.061, 3.572, 5.328, 7.017, 8.679]:
        for y, h in [(3.287, 0.531), (5.539, 0.255)]:
            box(x, y, 0.031, 0.026, h, 0.039, "393332")
            for t in [-0.129, 0.129]:
                rod((x, y + h * t, 0.034), (x, y + h * t, 0.064), 0.021, "4b3932", 6)
    rod((0.039, -0.014, 0.147), (0.039, eaves, 0.147), 0.049, "b5b3ab")
    for h in [0.48, 2.867, 4.88]:
        rod((0.039, h, 0.148), (0.039, h + 0.052, 0.148), 0.061, zinc)
    part("Roof")
    for d in [0.153, -9.538]:
        box(span / 2, eaves - 0.064, d, span + 0.174, 0.137, 0.236, "5f5b5c")
        rod((-0.046, eaves - 0.051, d), (span + 0.046, eaves - 0.051, d), 0.108, "847c77", 8)
        face(
            [(-0.107, eaves, d), (span + 0.107, eaves, d), (span + 0.107, peak, -4.691), (-0.107, peak, -4.691)],
            "4c494a",
        )
        for j in range(22):
            rise = j / 22
            box(span / 2, eaves + rise * (peak - eaves), d + (-4.691 - d) * rise, span + 0.21, 0.039, 0.078, "67625e")
        for i in range(48):
            x = -0.071 + i * (span + 0.142) / 47
            rod((x, eaves + 0.02, d), (x, peak + 0.021, -4.691), 0.035, "656562", 6)
    rod((-0.138, peak, -4.691), (span + 0.139, peak, -4.691), 0.103, "5e5d60")
    box(1.891, peak - 0.349, -5.192, 0.567, 1.642, 0.481, "7a4d39")
    box(1.891, peak + 0.489, -5.192, 0.609, 0.098, 0.523, "898380")

for x, d, yaw, direction in [(-3.11, 1.12, front - pi / 2, -1), (5.86, 0.86, front + pi / 2, 1)]:
    with plane(x, d, yaw):
        part("Brick")
        box(4.708 * direction, (low + eaves) / 2, -0.179, 9.416, eaves - low, 0.376, "935540")
        face([(0, eaves, 0), (9.416 * direction, eaves, 0), (4.69 * direction, peak, 0)], "886251")
        if direction == 1:
            # One vent and the low stone facing, returning with the wall.
            flags(0, 9.316, -0.27, 0.539)
            part("Iron")
            box(2.634, 0.285, 0.081, 0.294, 0.168, 0.039, "332f2e")
            for i in range(5):
                box(2.634, 0.222 + i * 0.033, 0.106, 0.277, 0.011, 0.029, "655f56")
            rod((0.059, 4.613, 0.078), (0.059, 0.512, 0.077), 0.018, black)
        else:
            # Faded paint on the old party wall visible above the garden fence.
            face(
                [(-9.374, 0.655, 0.014), (-0.235, 0.655, 0.014), (-0.235, 2.846, 0.014), (-9.374, 2.854, 0.014)],
                "383636",
            )
            for i in range(9):
                box(-0.273 - 0.089 * i, 2.674 - 0.031 * i, 0.012, 0.074, 0.318, 0.018, "4f4742")
part("Brick")
with plane(-3.47, -8.77, -0.039):
    slab(0, 9.112, low, eaves, -0.012, 0.338, red)
slab(-3.53, -0.34, low, 3.372, -8.571, 3.034, clay)
part("Roof")
box(-1.949, 3.381, -10.045, 3.275, 0.073, 3.182, "4a4645")


# WPI 230906. Run paired cables to the iron hooks above the right
# doorway and on to the recessed gable across the drive.
def cable(a, b, sag):
    path = []
    for j in range(15):
        t = j / 14
        x, y, d = [(1 - t) * u + t * v for u, v in zip(a, b)]
        path.append((x, y - sag * 4 * t * (1 - t), d))
    line(path, 0.012, black)


part("Iron")
box(-9.01, 3.815, 6.64, 0.173, 7.417, 0.181, "898172")
for s in [-1, 1]:
    box(-9.01 + s * 0.091, 3.766, 6.64, 0.048, 7.439, 0.242, "999185")
for i in range(14):
    box(-9.01, 1.971 + i * 0.371, 6.522, 0.078, 0.199, 0.027, "514f48")
for i in range(3):
    x = 5.684 + i * 0.046
    y = 4.872 + i * 0.082
    rod((x, y, 0.834), (x, y, 1.236), 0.022, "423633")
    ring(x, y, 0.089, 1.239, 0.011, black)
    cable((-9.014, 7.254 + i * 0.079, 6.637), (x, y, 1.222), 0.393 + i * 0.064)
    if i < 2:
        cable((x, y, 1.222), (8.163, 5.481 + i * 0.092, -8.662), 0.643)

# Brown timber rising gently towards the adjacent house.
with plane(-9.422, -0.413, -0.164):
    part("Fence")
    slab(0, 6.381, -0.141, 0.522, 0, 0.181, "56483a")
    for j in range(9):
        box(3.21, 0.581 + 0.153 * j, -0.027, 6.42, 0.144, 0.066, rng.choice(["604a3d", "6c5243", "534337"]))
    for i in range(5):
        box(0.029 + i * 1.578, 1.049, 0.011, 0.084, 1.771, 0.061, "493832")
        for j in range(9):
            rod(
                (0.029 + i * 1.578, 0.581 + 0.153 * j, 0.029),
                (0.029 + i * 1.578, 0.581 + 0.153 * j, 0.052),
                0.012,
                stone,
                6,
            )


with plane(-9.422, -0.413, pi / 2):
    part("Fence")
    slab(0, 0.801, -0.141, 0.522, 0, 0.126, "56483a")
    for j in range(9):
        box(0.402, 0.581 + 0.153 * j, -0.027, 0.811, 0.144, 0.066, "604a3d")


# Setback of number 26. Black window frames in the painted gable.
def neighbourPane(x, w, lo, hi, div=False):
    part("Upper")
    frame(x, w, lo, hi, -0.094, "2d3034", 0.071)
    if div:
        box(x, (hi + lo) / 2, -0.078, 0.049, hi - lo, 0.077, "313033")
    box(x, lo - 0.066, -0.071, w + 0.116, 0.136, 0.359, "827e7e")
    box(x, (hi + lo) / 2, -0.363, w, hi - lo, 0.056, "48484a")
    for i in range(10):
        xx = x + (i - 4.5) * w / 10
        if i < 3 or i > 7:
            face(
                [
                    (xx - w / 20, lo, -0.211),
                    (xx + w / 20, lo, -0.258),
                    (xx + w / 20, hi, -0.258),
                    (xx - w / 20, hi, -0.211),
                ],
                "b9b6b0",
            )
    screen(x, w, lo, hi, -0.106, "656981")


with plane(8.17, -8.69, 0.00967):
    tint = "c2c2bf"
    windows = [(0.898, 0.933, 3.229, 4.658), (2.404, 0.912, 3.229, 4.658), (5.139, 1.022, 3.229, 4.658)]
    part("Lime")
    wall(0, 7.241, -0.901, 2.601, [(2.618, 1.557, 0.504, 2.113), (5.408, 1.638, -0.213, 2.113)], tint)
    wall(0, 7.241, 2.601, 5.227, windows, tint)
    wall(2.961, 4.28, 5.227, 7.444, [(3.618, 0.483, 5.807, 6.735)], tint)
    for a, b in [(0, 2.961), (7.241, 4.28)]:
        face([(a, 5.227, 0), (b, 5.227, 0), (b, 7.444, 0)], tint)
    face([(2.961, 7.444, 0), (4.28, 7.444, 0), (3.618, 7.952, 0)], tint)
    for x in [0.121, 7.118]:
        box(x, 2.149, -2.841, 0.241, 6.154, 5.672, tint)
    slab(0, 7.241, -0.961, 5.23, -5.592, 0.195, tint)
    face([(0, 5.226, -5.731), (7.241, 5.226, -5.731), (3.619, 7.952, -5.731)], tint)
    part("FineStone")
    slab(4.524, 6.293, -0.647, -0.19, 0.237, 0.461, "746f70")
    slab(4.489, 6.328, -0.654, -0.331, 0.438, 0.487, "6c6967")
    for a, b in [(0, 4.589), (6.227, 7.241)]:
        slab(a, b, -0.813, 0.218, 0.048, 0.118, "686563")
    for row in windows + [(3.618, 0.483, 5.807, 6.735)]:
        neighbourPane(*row)
    neighbourPane(2.618, 1.557, 0.504, 2.113, True)
    part("Doors")
    frame(5.408, 1.638, -0.226, 2.113, -0.093, "272a2e")
    box(5.161, 0.951, -0.143, 1.062, 2.248, 0.064, "444345")
    box(5.959, 0.951, -0.147, 0.478, 2.279, 0.064, "3d4349")
    box(5.588, 0.979, -0.059, 0.028, 0.642, 0.087, zinc)
    box(5.418, 2.174, -0.046, 1.798, 0.126, 0.118, "535155")
    rod((0.071, -0.149, 0.057), (0.071, 5.214, 0.057), 0.046, zinc)
    part("Roof")
    for x in [-0.158, 7.396]:
        face([(x, 5.196, 0.157), (x, 5.196, -5.779), (3.619, 7.976, -5.779), (3.619, 7.976, 0.157)], "474549")
        rod((x, 5.16, 0.128), (3.619, 7.977, 0.128), 0.076, "555252")
    box(1.276, 6.427, -2.624, 1.989, 1.526, 1.896, "4d4d4e")
    box(1.176, 7.206, -2.624, 2.027, 0.149, 2.071, "464344")
    box(0.267, 6.749, -2.624, 0.058, 0.748, 1.739, "484f58")
    box(3.611, 7.987, -2.77, 0.167, 0.126, 6.041, "575050")


# WGO 5463123. A narrow uphill footway widens to a patchwork of
# poured slabs, black repairs and cobbles at the entrance to number 26.
def kerb(x):
    for (a, y), (b, z) in pairwise(
        [
            (-10.55, 0.39),
            (-3.67, 2.11),
            (1.57, 3.22),
            (3.84, 3.70),
            (6.55, 4.33),
            (8.83, 4.86),
            (11.03, 5.37),
            (11.16, 6.59),
            (13.57, 7.05),
            (16.47, 7.59),
        ]
    ):
        if x <= b:
            return y + (x - a) * (z - y) / (b - a)
    return 7.59


def paving(a, b, low, high, m, n, colours, h=0.046, gap=0.004, jitter=0):
    for i in range(m):
        for j in range(n):
            pts = []
            for l, r in [(0, 0), (0, 1), (1, 1), (1, 0)]:
                x = a + (b - a) * (i + l) / m + (1 - 2 * l) * gap
                k = (j + r) / n
                d = low(x) + (high(x) - low(x)) * k + (1 - 2 * r) * gap
                if k > 0 and k < 1:
                    d += jitter * sin((i + l) * 0.467 + (j + r) * 0.786)
                pts.append((x, level(x, d) + h, d))
            face(pts, rng.choice(colours))


def edge(x):
    return min(0.951 - 0.029 * x, -0.331 + (x + 9.422) * 0.164) if x < -3.11 else 0.988 - 0.029 * x


part("Forecourt")
paving(-9.43, 6.481, edge, kerb, 24, 7, ["6d6661", "686660", "6e6862"], 0.031, 0)
paving(
    -9.43,
    6.481,
    edge,
    lambda x: edge(x) + 0.43 * (kerb(x) - edge(x)),
    16,
    1,
    ["777271", "7a7571", "79746f"],
    0.043,
    0.002,
)
paving(
    -9.43,
    6.481,
    lambda x: edge(x) + 0.433 * (kerb(x) - edge(x)),
    kerb,
    25,
    2,
    ["99918a", "9e9892", "928c85", "9b968f"],
    0.045,
    0.003,
    0.042,
)
part("FineGravel")
paving(5.613, 6.481, lambda x: -8.63, lambda x: 0.992 - 0.029 * x, 3, 14, ["625f5a", "716963"], 0.042, 0)
paving(6.481, 8.166, lambda x: -8.635, kerb, 6, 36, ["797266", "807564", "73685c"], 0.049, 0)
part("Footway")
for a, b in [(8.166, 11.029), (11.029, 11.16), (11.16, 14.31)]:
    paving(a, b, lambda x: -8.75, kerb, max(1, round((b - a) * 2)), 8, ["6e6862"], 0.031, 0)
    paving(a, b, lambda x: -8.75, kerb, max(1, round((b - a) / 0.277)), 64, ["9b958c", "999188", "a29b95", "97938d"])
for a, b in [(-9.43, -3.67), (-3.67, 1.57), (1.57, 6.481), (6.481, 11.029)]:
    paving(a, b, lambda x: kerb(x) - 0.098, kerb, round(b - a), 1, ["beb3a3", "b7aa97"], 0.061, 0.003)
for a, b in [(-9.43, 2.673), (2.673, 5.937)]:
    for j in range(19):
        x = a + (b - a) * (j + 0.5) / 19
        z = kerb(x) - 0.127
        if rng.random() < 0.54:
            box(x, level(x, z) + 0.049, z, 0.086, 0.009, 0.032, "4d4946")

part("Topiary")
for k in range(11):
    d = -8.381 + k * 1.221
    x = 14.32 - 0.031 * d
    h = level(x, d)
    rod((x, h - 0.074, d), (x, h + 1.414, d), 0.029, "3d513a")
    if k == 10:
        break
    box(x, h + 0.633, d + 0.62, 0.374, 1.338, 1.231, "455331")
    for j in range(18):
        xx = x - rng.uniform(0.064, 0.241)
        z = d + rng.random() * 1.23
        y = h + 0.203 + rng.random() * 1.149
        oval(xx, y, z, 0.144, 0.174, 0.194, rng.choice(["4c6437", "46562b", "5e743c", "2d452b"]), 5)
    for y in [0.192, 0.659, 1.141, 1.321]:
        rod((x - 0.312, h + y, d), (x - 0.347, h + y, d + 1.221), 0.009, "4e7051", 5)

export("Frisador")
