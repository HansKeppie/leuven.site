"""Rijweg 93 and 91 in Herent.

blender -b --factory-startup --python cities/leuven/bake/rijweg.py

Metres in the survey frame of 93. X is east, D out towards Rijweg,
Y up. The two exports have distinct anchors on the sloping forecourt.
"""

import sys
from contextlib import contextmanager
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
import blender_mesh as mesh
from blender_mesh import add, box, oval, rod, sign, turned

rng = Random(249)
black, zinc, chalk, warm, stone = "1b1a20", "999b9b", "eeeae0", "ded1bc", "898580"
low = -2.57
batches = {}


def part(name):
    mesh.vertices, mesh.faces, mesh.colours, mesh.smooth = batches.setdefault(name, ([], [], [], []))


@contextmanager
def plane(x, d, yaw=0):
    saved = mesh.vertices, mesh.faces, mesh.colours, mesh.smooth
    before = {name: len(data[0]) for name, data in batches.items()}
    yield
    for name in batches:
        part(name)
        mesh.move(before.get(name, 0), x, 0, d, yaw)
    mesh.vertices, mesh.faces, mesh.colours, mesh.smooth = saved


def export(name, offset=(0, 0, 0)):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for k in batches:
        part(k)
        mesh.move(0, *offset)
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
    u = max(0, min((x + 12) / 2, len(levels[0]) - 1.00001))
    v = max(0, min((d + 8) / 2, len(levels) - 1.00001))
    a, b = int(u), int(v)

    def row(j):
        return levels[j][a] * (a + 1 - u) + levels[j][a + 1] * (u - a)

    return (row(b) * (b + 1 - v) + row(b + 1) * (v - b)) * 0.001


# Terrain in mm relative to 93 at (0, 1). Samples every two metres
# from (-12, -8) to (22, 10), covering the stairs and all three beds.
# fmt: off
levels = [
    [-320, -322, -323, -324, -325, -326, -327, -328, -329, -331, -332, -335, -363, -390, -418, -447, -476, -506],
    [-191, -197, -202, -208, -214, -219, -225, -231, -236, -242, -248, -263, -293, -322, -352, -382, -411, -441],
    [-127, -132, -138, -144, -149, -155, -161, -166, -172, -178, -183, -198, -228, -257, -287, -317, -346, -376],
    [-62, -68, -74, -79, -85, -91, -96, -102, -108, -113, -119, -133, -163, -192, -222, -251, -281, -311],
    [2, -4, -9, -15, -21, -26, -32, -38, -43, -49, -55, -68, -97, -127, -157, -186, -216, -246],
    [66, 60, 55, 49, 43, 38, 32, 26, 21, 15, 9, -3, -32, -62, -92, -121, -151, -181],
    [147, 125, 119, 113, 108, 102, 96, 91, 85, 79, 74, 62, 33, 3, -26, -56, -86, -115],
    [240, 208, 183, 178, 172, 166, 161, 155, 149, 144, 138, 128, 98, 68, 39, 9, -21, -50],
    [334, 301, 269, 242, 236, 231, 225, 219, 214, 208, 202, 193, 163, 133, 104, 74, 45, 15],
    [427, 394, 362, 329, 300, 295, 289, 283, 278, 272, 266, 258, 228, 199, 169, 139, 110, 80],
]
# fmt: on

light, lead = "eae7dd", "827f7b"
ice, steel, shadow = "cdd5d4", "79848c", "50595f"
orange = "f48b43"
white = "f4f3ef"
ink = "252b31"
wood = "b78559"
oak = "c49969"
first = -7.23
joint = 7.77
end = 17.78


def paving(a, b, d, e, h, c):
    # Break the steepest parts of the forecourt at one-metre intervals.
    w = max(1, round(b - a))
    n = max(1, round(e - d))
    for j in range(n):
        for i in range(w):
            l = a + (b - a) * i / w
            r = a + (b - a) * (i + 1) / w
            back = d + (e - d) * j / n
            front = d + (e - d) * (j + 1) / n
            face([(x, level(x, z) + h, z) for x, z in [(l, back), (l, front), (r, front), (r, back)]], c)


def forecourt():
    part("FineGravel")
    paving(-10.633, 20.72, -0.16, 6.51, 0.026, "716e6b")
    part("Footway")
    paving(-10.633, 20.72, 6.51, 9.623, 0.022, "777370")
    paving(-10.633, 20.72, 6.52, 7.166, 0.026, "908d88")
    for x in range(-10, 21):
        paving(x, x + 0.998, 9.451, 9.642, 0.033, "b9b2a1" if x % 2 else "dab041")
        paving(x, x + 0.009, 7.166, 9.45, 0.029, "665f59")
    for x, d in [(-8.613, 8.305), (15.739, 3.913)]:
        paving(x - 0.251, x + 0.251, d - 0.251, d + 0.251, 0.038, "514e4a")
        for i in range(10):
            paving(x - 0.237 + i * 0.049, x - 0.209 + i * 0.049, d - 0.229, d + 0.223, 0.044, "787065")
    for a, b, back in [(-6.71, -2.49, -2.574), (13.07, 17.36, -2.438)]:
        paving(a, b, back, 0.444, 0.035, "bbb5ad")
        for p in (a + 0.238, b - 0.238):
            paving(p, p + 0.019, back, 0.381, 0.042, "857e72")
    for a, b in [(-2.307, 2.453), (3.119, 7.422), (8.127, 12.722)]:
        paving(a, b, -0.201, 0.121, 0.046, "b4b1a3")


def corrugated(a, b, y, t, d=0):
    part("Metal")
    slab(a, b, y, t, d - 0.023, 0.15, "939fa4")
    n = round((t - y) / 0.098)
    for i in range(n):
        lo = y + i * (t - y) / n
        h = (t - y) / n
        box((a + b) / 2, lo + h * 0.54, d - 0.019, b - a, h * 0.71, 0.051, ice)
        face(
            [
                (a, lo + h * 0.152, d - 0.025),
                (b, lo + h * 0.152, d - 0.025),
                (b, lo + h * 0.211, d + 0.007),
                (a, lo + h * 0.211, d + 0.007),
            ],
            "939896",
        )
    for x in (a, b):
        box(x, (y + t) / 2, d, 0.046, t - y, 0.089, "acb3b0")


def ribbon(x, w, y, h, n):
    part("Glass")
    slab(x - w / 2, x + w / 2, y, y + h, -0.142, 0.074, "6f7a82")
    part("Frames")
    frame(x, w, y, y + h, -0.064, "939d9e", 0.064)
    for i in range(1, n):
        box(x + w * (i / n - 0.5), y + h / 2, -0.057, 0.069, h, 0.097, zinc)
    box(x, y - 0.033, -0.027, w + 0.009, 0.067, 0.25, "c0c6c4")


def ceiling(a, b):
    part("Shell")
    slab(a, b, 3.204, 3.289, -0.041, 8.227, "959794")
    slab(a, b, low, 3.229, -7.788, 0.174, "9d9b8c")
    slab(a, b, low, 3.592, -29.812, 0.17, "adaba4")
    part("FlatRoof")
    slab(a, b, 3.497, 3.71, -7.939, 22.047, "898683")
    slab(a, b, 6.604, 6.753, 0.043, 8.377, "aaa9a1")
    slab(a, b, 6.747, 6.826, 0.056, 0.091, "929c9d")
    slab(a, b, 6.747, 6.826, -8.163, 0.086, steel)
    part("Metal")
    slab(a, b, 3.433, 6.729, -8.143, 0.136, "b8bdb9")
    corrugated(a, b, 3.223, 4.417)
    corrugated(a, b, 5.627, 6.707)
    for i in range(round((b - a) / 5) + 1):
        x = a + (b - a) * i / round((b - a) / 5)
        box(x, 1.399, -0.122, 0.156, 3.699, 0.235, "b7bebe")
    # Keep one continuous lid while the ground slopes away to the back.
    for i in range(6):
        z = -8.409 - i * 3.553
        box((a + b) / 2, 3.834, z, b - a - 0.271, 0.251, 0.681, "706e69")
        box((a + b) / 2, 3.974, z, b - a - 0.358, 0.053, 0.541, "8f9692")


def flank(x, side):
    with plane(x, 0, side * pi / 2):
        a, b = sorted((0, side * 8.116))
        part("Shell")
        slab(a, b, low, 3.317, -0.025, 0.193, "acaeab")
        corrugated(a, b, 3.27, 6.713)
        part("Metal")
        slab(a, b, 6.667, 6.79, 0.084, 0.162, "949d99")
        # Narrow side door onto the high landing.
        with plane(side * 3.736, 0.275):
            ribbon(0, 1.073, 3.327, 2.316, 1)
            part("Frames")
            box(0, 4.397, -0.051, 1.093, 0.082, 0.073, steel)
            box(-0.41, 4.321, 0.017, 0.127, 0.032, 0.081, zinc)
        a, b = sorted((side * 8.116, side * 29.974))
        part("Shell")
        wall(a, b, low, 3.611, [((a + b) / 2, b - a - 1.355, 1.282, 2.483)], "b3b7b4")
        ribbon((a + b) / 2, b - a - 1.355, 1.282, 1.201, 15)
        part("Metal")
        for i in range(7):
            box(a + 0.391 + i * 3.51, 1.656, 0.014, 0.032, 3.738, 0.047, steel)
        for i in range(5):
            box((a + b) / 2, -0.833 + 0.845 * i, 0.015, b - a, 0.016, 0.026, "90918d")


def steps(x, side):
    # Cross-braced, double-flight galleries. The flights are scenery,
    # separated from the pavement by fencing beneath the first landing.
    part("Stair")
    outer = x + side * 2.886
    middle = (outer + x) / 2
    dark = "60686c"
    for u in (x + 0.09 * side, outer):
        for d in (-0.122, -3.558, -6.583):
            box(u, 2.335, d, 0.111, 5.344, 0.131, dark)
            box(u, 0.012, d, 0.191, 0.898, 0.189, "7b8081")
        for j in range(2):
            line([(u, -0.091, -0.122 - j * 3.228), (u, 3.118, -3.355 - j * 3.228)], 0.024, steel)
            line([(u, 3.118, -0.122 - j * 3.228), (u, -0.091, -3.355 - j * 3.228)], 0.024, steel)
    for i in range(2):
        line([(x + side * 0.112, 0.012 + i * 2.321, -0.084), (outer, 2.326 + i * 2.321, -0.084)], 0.026, steel)
        line([(x + side * 0.112, 2.326 + i * 2.321, -0.084), (outer, 0.012 + i * 2.321, -0.084)], 0.026, steel)
    for high, lo, hi in [(1.674, -1.301, -0.1), (3.314, -6.648, -4.592)]:
        box(middle, high, (lo + hi) / 2, 2.783, 0.127, hi - lo, "707b81")
        for k in range(3):
            box(middle, high + 0.452 + 0.249 * k, (lo if high > 2 else hi), 2.783, 0.035, 0.038, steel)
    for i in range(2):
        u = x + side * (0.789 + 1.317 * i)
        start = -1.24 if i == 0 else -4.629
        direction = -1 if i == 0 else 1
        y = 1.69 if i == 0 else -0.154
        h = (3.294 - y) / 11 if i == 0 else (1.671 - y) / 11
        for j in range(11):
            d = start + direction * (j + 0.5) * 0.309
            box(u, y + (j + 1) * h, d, 1.174, 0.062, 0.285, "939fa1")
            if j % 2 == 0:
                for a in (-0.57, 0.57):
                    box(u + a, y + (j + 1) * h + 0.453, d, 0.029, 0.941, 0.028, dark)
        for a in (-0.57, 0.57):
            for h0, r in [(0, 0.057), (0.619, 0.015), (0.941, 0.023)]:
                rod((u + a, y + h0, start), (u + a, y + h0 + 11 * h, start + direction * 3.399), r, steel, 6)
    box(middle, 3.326, -3.646, 1.47, 0.097, 2.184, "7e868a")
    for d in (-0.122, -3.558, -6.583):
        box(middle, 4.918, d, 2.883, 0.108, 0.122, steel)
    for u in (x + 0.09 * side, outer):
        for h in (3.321, 4.292, 4.913):
            box(u, h, -3.352, 0.083, 0.086, 6.465, steel)
    if side > 0:
        # The east landing rises above the return to the flat roof.
        for j in range(11):
            box(outer - 1.207, 3.611 + j * 0.219, -0.65 - j * 0.328, 2.164, 0.063, 0.293, "90969a")
        for u in [x + 0.671, outer - 0.154]:
            for k in range(6):
                d = -0.65 - 2 * k * 0.328
                box(u, 4.092 + k * 0.438, d, 0.039, 1.19, 0.039, dark)
            for d in (-3.765, -4.751):
                box(u, 5.163, d, 0.084, 3.717, 0.091, dark)
                rod((u, 3.35, d), (u, 6.039, -8.501 - d), 0.031, steel)
            for y in (6.538, 7.011):
                box(u, y, -4.264, 0.042, 0.044, 1.061, steel)
            for h in (3.616, 4.103, 4.593):
                rod((u, h, -0.5), (u, h + 2.436, -4.029), 0.043, dark)
        for h in (6.538, 7.011):
            box(outer - 1.181, h, -4.751, 2.122, 0.044, 0.042, steel)
        box(outer - 1.181, 6.035, -4.254, 2.122, 0.088, 1.063, dark)
    part("Fence")
    if side < 0:
        for i in range(13):
            box(middle, -0.111 + i * 0.153, 0.056, 2.781, 0.143, 0.091, rng.choice(["614e42", "786355", "6b5b54"]))
    else:
        for i in range(18):
            box(
                x + 0.129 + i * 0.151,
                0.381,
                0.047,
                0.128,
                1.151,
                0.053,
                rng.choice(["bea481", "c0ae97", "8a7b61"]),
            )
        for y in (0.142, 0.751):
            box(middle, y, -0.021, 2.779, 0.07, 0.07, "948066")


def lobby(a, b, d, y, west):
    part("Doors")
    for x in (a, b):
        box(x, 1.412, -0.119, 0.09, 3.633, 0.271, steel)
    if west:
        slab(a, b, low, 3.211, d - 0.021, 0.147, shadow)
        slab(a + 0.191, b - 0.604, y, 2.831, d + 0.038, 0.146, "9e9d99")
        for i in range(7):
            box((a + b) / 2 - 0.216, y + 0.226 + i * 0.406, d + 0.052, b - a - 0.836, 0.388, 0.031, "bdc0bd")
        disc(a + 1.85, 1.509, d + 0.089, 0.157, "814a46")
        disc(a + 1.85, 1.509, d + 0.094, 0.139, "777f94")
        box(a + 1.85, 1.509, d + 0.103, 0.032, 0.269, 0.012, "b35c53", 0.759)
    else:
        # Continue past the side entrance to the two dark rear panels.
        with plane((a + b) / 2, d):
            ribbon(0, b - a - 0.204, y, 3.141 - y, 2)
            part("Doors")
            for x in (-0.082, 0.082):
                rod((x, 0.674, 0.012), (x, 1.404, 0.012), 0.019, ink)
                for h in (0.794, 1.293):
                    rod((x, h, -0.149), (x, h, 0.012), 0.012, ink)
        slab(a, b, low, y, d, 0.27, "858785")
    with plane(b if west else a, d / 2, -pi / 2 if west else pi / 2):
        part("Doors")
        frame(0, -d, y, 3.166, -0.044, "a4b1b2", 0.104)
        box(0, 2.338, -0.025, -d, 0.081, 0.075, steel)
        frame(0.008, 1.171, y, 2.346, 0.024, "b1bcb9", 0.068)
        for x in [-0.815, 0.815]:
            box(x, 1.071, -0.056, 0.167, 2.482, 0.076, shadow)
        rod((0.426, 0.738, 0.088), (0.426, 1.467, 0.088), 0.021, "d5d5c8")
        for h in (0.832, 1.368):
            rod((0.426, h, -0.103), (0.426, h, 0.091), 0.019, zinc)
        screen(0, -d - 0.083, y + 0.022, 3.111, -0.093)
        part("Doors")
        slab(d / 2, -d / 2, low, y, -0.004, 0.247, shadow)


def upper():
    for a, b in [(2.391, 3.282), (4.939, 5.413), (6.975, 7.77)]:
        part("Frames")
        slab(a, b, 4.409, 5.687, -0.056, 0.179, "bec5c4")
    for x, w, n in [(0.127, 4.527, 4), (4.118, 1.675, 2), (6.194, 1.565, 2)]:
        ribbon(x, w, 4.421, 1.206, n)
    # Dark upper bay over the loading door, with its own horizontal rail.
    with plane(-4.77, -1.061):
        ribbon(0, 4.17, 4.421, 1.206, 2)
    part("Frames")
    for l, r in [(first, -6.785), (-2.683, -2.129)]:
        slab(l, r, 4.386, 5.671, 0, 1.291, "b2bab9")
    slab(first, -2.129, 4.422, 4.493, -0.026, 1.278, "878a8b")
    slab(first, -2.129, 5.512, 5.643, -0.04, 1.282, "676e6a")


def disc(x, y, d, r, c):
    rod((x, y, d), (x, y, d + 0.003), r, c, 16)


def mailbox(x, d, n, c):
    part("Post")
    y = level(x, d)
    box(x, y + 0.488, d, 0.043, 1.075, 0.052, steel)
    box(x, y + 0.916, d, 0.372, 0.409, 0.168, c)
    box(x, y + 1.106, d, 0.398, 0.041, 0.219, steel)
    box(x, y + 1.046, d + 0.088, 0.264, 0.021, 0.017, ink)
    sign(n, x, y + 0.918, d + 0.094, 0.226 if len(n) > 2 else 0.153, 0.091, white if c == shadow else ink)


leaves = Random(213)


def clipped(a, b, d, e, h):
    # Sloped clipped-hedge surface with leaves on its upper edges.
    part("Privet")
    palette = ["85904e", "70804a", "73843d", "798644", "77883f", "7b813d"]

    def point(u, v):
        x, z = a + (b - a) * u, d + (e - d) * v
        return x, level(x, z) + h + leaves.uniform(-0.041, 0.041), z

    cols, rows = round((b - a) * 5), round((e - d) * 5)
    hedge = [[point(i / cols, j / rows) for i in range(cols + 1)] for j in range(rows + 1)]
    for j in range(rows):
        for i in range(cols):
            face([hedge[j][i], hedge[j + 1][i], hedge[j + 1][i + 1], hedge[j][i + 1]], leaves.choice(palette))
    for edge in [hedge[0], hedge[-1], [row[0] for row in hedge], [row[-1] for row in hedge]]:
        for p, q in pairwise(edge):
            face([p, q, (q[0], q[1] - h, q[2]), (p[0], p[1] - h, p[2])], "677440")
    for _ in range(350):
        u, y, z = point(leaves.random(), leaves.random())
        t = leaves.uniform(0, 2 * pi)
        du, dz = 0.091 * cos(t), 0.091 * sin(t)
        face(
            [(u - du, y - 0.058, z - dz), (u + du, y + 0.116, z + dz), (u + dz, y + 0.022, z - du)],
            leaves.choice(palette),
        )


def maple(x, d):
    y = level(x, d)
    part("Trunk")
    turned(x, y, d, [(0.008, 0.173), (0.519, 0.107), (1.591, 0.092), (2.581, 0.069)], "786350")
    for i in range(8):
        r = i * 2.351
        rod((x, y + 1.523, d), (x + 0.894 * cos(r), y + 2.797, d + 0.838 * sin(r)), 0.042, "5b5145", 6)
    part("Topiary")
    palette = ["849444", "667a43", "8a984b", "829247", "728444", "778744", "92a452"]
    for i in range(34):
        r = i * 2.391
        dx = rng.uniform(0.48, 1.037)
        oval(
            x + dx * cos(r),
            y + rng.uniform(2.121, 3.126),
            d + dx * sin(r),
            0.547,
            0.623,
            0.549,
            rng.choice(palette),
            7,
        )
    for i in range(314):
        a, b = i * 2.399, rng.uniform(-1.184, 1.198)
        u = x + 1.54 * cos(a) * cos(b)
        v = d + 1.504 * sin(a) * cos(b)
        h = y + 2.597 + 1.231 * sin(b)
        t = leaves.uniform(0, 2 * pi)
        du, dz = 0.205 * cos(t), 0.205 * sin(t)
        face(
            [
                (u - du, h, v - dz),
                (u + dz, h + 0.105, v - du),
                (u + du, h - 0.077, v + dz),
                (u - dz, h - 0.125, v + du),
            ],
            rng.choice(palette),
        )


def lavender(a, b, d, e):
    part("Flowers")
    paving(a, b, d, e, 0.043, "6f6752")
    for j in range(round(23 * (b - a) * (e - d))):
        x = leaves.uniform(a + 0.132, b - 0.132)
        z = leaves.uniform(d + 0.14, e - 0.14)
        y = level(x, z) + 0.041
        for k in range(9):
            dx, dz = 0.137 * cos(k * 2.39), 0.137 * sin(k * 2.39)
            h = y + leaves.uniform(0.253, 0.418)
            face(
                [(x + dz * 0.44, y, z - dx * 0.44), (x - dz * 0.44, y, z + dx * 0.44), (x + dx, h - 0.05, z + dz)],
                leaves.choice(["748164", "858369", "767a64", "8a8e7c"]),
            )
            if k % 2:
                continue
            q, v = x + dx * 0.65, z + dz * 0.65
            face(
                [
                    (q - 0.012, h - 0.133, v - 0.011),
                    (q + 0.012, h - 0.133, v + 0.011),
                    (q + 0.024, h, v + 0.012),
                    (q + 0.007, h, v - 0.012),
                ],
                leaves.choice(["9e7ab6", "ad84ab", "826189"]),
            )


def utilities():
    part("Post")
    x, d = 11.75, 6.21
    y = level(x, d)
    turned(x, y, d, [(0, 0.158), (0.254, 0.157), (7.816, 0.113), (8.019, 0.105)], "796f63", 10)
    for h in (0.06, 2.13, 4.76, 6.89, 7.56, 7.826):
        turned(x, y + h, d, [(0, 0.147), (0.046, 0.146)], steel)
    box(x + 0.124, y + 1.233, d + 0.091, 0.049, 2.384, 0.047, "cacfca")
    # Drop to each measured WPI support rather than ending the wires
    # in the sky over the two neighbours.
    for a, v in [(-23.5, 0.482), (46.55, -0.32)]:
        turned(a, v, 7.16, [(0, 0.131), (7.996, 0.092)], "696a61", 8)
        for k in range(3):
            points = []
            for j in range(17):
                t = j / 16
                points.append(
                    (
                        x + (a - x) * t,
                        y + 7.49 + 0.146 * k + (v - y) * t - 0.651 * sin(pi * t),
                        d + (7.16 - d) * t + (k - 1) * 0.063,
                    )
                )
            line(points, 0.014, ink)
    rod((x, y + 6.741, d), (x, y + 7.17, d + 2.13), 0.04, steel)
    box(x, y + 7.19, d + 2.224, 0.27, 0.11, 0.681, steel)
    box(x, y + 7.127, d + 2.224, 0.245, 0.023, 0.541, light)


def tree_logo(x, y, r):
    # A geometric leaf canopy and forked trunk on the shop glass.
    part("Sign")

    def point(u, v):
        return x + u * r, y + v * r, -0.066

    face([point(-0.099, -1), point(0.106, -1), point(0.054, 0.278), point(-0.032, 0.094)], orange)
    for t in (-1, 1):
        for j in range(3):
            h = j * 0.309 - 0.51
            face([point(0, h), point(0.42 * t, h + 0.341), point(0, h + 0.155)], orange)
    for j in range(35):
        a = j * 2.399
        radius = 0.993 * (j / 35) ** 0.5
        u = radius * cos(a)
        v = radius * sin(a)
        if v < -0.569 and abs(u) < 0.323:
            continue
        tilt = 0.541 * sin(a * 3.1)
        w, h = 0.072 * r, 0.139 * r
        face(
            [
                (
                    x + u * r + w * cos(z) * cos(tilt) - h * sin(z) * sin(tilt),
                    y + v * r + w * cos(z) * sin(tilt) + h * sin(z) * cos(tilt),
                    -0.062,
                )
                for z in [k * pi / 4 for k in range(8)]
            ],
            orange,
        )


def glass(a, b, y):
    # Every bay has a pair of tall panes, independent from the ribbon above.
    x = (a + b) / 2
    part("Frames")
    frame(x, b - a, y, 3.204, -0.058, "b3bebc", 0.057)
    box(x, (3.201 + y) / 2, -0.051, 0.059, 3.214 - y, 0.092, "a7aaa6")
    slab(a, b, low, y + 0.033, -0.027, 0.179, "979996")
    screen(x, b - a - 0.071, y + 0.009, 3.178, -0.146, "728694")


def flank_sign(x, w, vertical=False):
    part("Sign")
    slab(x - w / 2, x + w / 2, low, 3.213, 0.022, 0.243, "dfe3dd")
    box(x, 3.122, 0.023, w, 0.146, 0.038, orange)
    if vertical:
        first = len(mesh.vertices)
        sign("fremozia.be", 0, 0, 0.039, 2.236, 0.273, ink)
        for i in range(first, len(mesh.vertices)):
            a, b, c = mesh.vertices[i]
            mesh.vertices[i] = x - c, b, 1.494 + a


def parquet():
    part("Parquet")
    colors = ["c08f58", "ce9f66", "97683f", "c5a16b", "b99565", "916641"]
    # Alternating blocks under the entrance and display racks.
    for i in range(16):
        for j in range(11):
            x = -1.944 + 0.611 * i
            d = -0.565 - 0.61 * j
            for n in range(4):
                if (i + j) % 2:
                    box(x, -0.036, d + (n - 1.5) * 0.151, 0.606, 0.037, 0.149, rng.choice(colors))
                else:
                    box(x + (n - 1.5) * 0.151, -0.036, d, 0.149, 0.037, 0.606, rng.choice(colors))
    for x in [-1.903, 1.258, 4.442, 7.113]:
        box(x, 1.558, -4.119, 0.133, 3.334, 0.147, ice)
        box(x, 3.098, -4.012, 0.179, 0.172, 7.658, "a2a3a1")
        for d in (-1.9, -4.581, -6.84):
            box(x, 2.97, d, 0.124, 0.092, 2.141, "e4e6d5")
            part("Led")
            box(x, 2.914, d, 0.081, 0.027, 2.114, "fff8e4")
            part("Parquet")
    for x, d, a, n in [
        (-0.714, -2.678, -0.411, 4),
        (2.932, -4.288, 0.336, 5),
        (5.797, -2.272, -0.612, 4),
        (6.968, -4.681, -0.333, 3),
    ]:
        with plane(x, d, a):
            part("Parquet")
            box(0, 1.022, 0, n * 0.346 + 0.13, 2.087, 0.102, "535648")
            for j in range(n):
                u = (j - (n - 1) / 2) * 0.345
                box(u, 1.116, 0.074, 0.311, 1.656, 0.069, rng.choice(colors))
                for k in (-1, 0, 1):
                    box(u + 0.076 * k, 1.125, 0.111, 0.007, 1.577, 0.004, "a47651")
                box(u, 0.172, 0.074, 0.163, 0.072, 0.054, warm)
            box(0, 0.068, 0.024, n * 0.34 + 0.13, 0.179, 0.561, "675e51")
    for k in range(11):
        x = 0.351 + 0.607 * k
        box(x, 1.297, -6.141, 0.559, 2.522, 0.078, rng.choice(colors))


def woodshop():
    ceiling(first, joint)
    flank(first, -1)
    steps(first, -1)
    upper()
    lobby(-6.71, -2.49, -2.57, -0.061, True)
    parquet()
    part("Shell")
    slab(7.633, 7.77, low, 3.186, -0.177, 7.765, shadow)
    glass(-1.989, 2.432, 0.018)
    glass(3.127, 7.423, 0.004)
    flank_sign(-6.97, 0.519, True)
    flank_sign(-2.234, 0.514, True)
    flank_sign(2.779, 0.695)
    flank_sign(7.596, 0.348)
    part("Sign")
    sign("Ingang", 2.781, 0.625, 0.053, 0.488, 0.103, ink)
    box(2.782, 0.424, 0.057, 0.317, 0.043, 0.027, ink)
    face([(2.538, 0.423, 0.066), (2.686, 0.513, 0.066), (2.686, 0.332, 0.066)], ink)
    sign("Toonzaal", 2.779, 1.747, 0.04, 0.48, 0.081, ink)
    sign("op afspraak", 2.779, 1.555, 0.04, 0.492, 0.073, ink)
    box(2.779, 1.375, 0.041, 0.396, 0.013, 0.008, orange)
    sign("fremozia.be", 1.349, 2.746, -0.061, 1.886, 0.259, white)
    sign("Ons bewijs ligt er", 1.355, 2.448, -0.061, 1.396, 0.119, white)
    tree_logo(-0.546, 1.102, 1.057)
    tree_logo(6.946, 0.667, 0.546)
    for x, w, name in [(3.811, 0.642, "Parket"), (4.786, 0.756, "Bamboe")]:
        disc(x - w / 2 - 0.117, 2.705, -0.067, 0.057, orange)
        sign(name, x, 2.705, -0.069, w, 0.132, white)
    for j, (name, w) in enumerate(
        [("Verkoop", 0.706), ("Plaatsing", 0.807), ("Schuren", 0.739), ("Onderhoud", 0.937)]
    ):
        y = 1.94 - 0.212 * j
        disc(3.382, y, -0.066, 0.038, orange)
        sign(name, 3.486 + w / 2, y, -0.066, w, 0.116, white)
    lavender(-2.63, -0.83, 1.94, 6.51)
    mailbox(-2.016, 6.14, "93", ice)
    mailbox(-1.611, 6.14, "93A", ice)


def bicycle(x, z, c):
    part("Cycle")
    y = level(x, z)
    for d in (-0.551, 0.551):
        rim = [(x, y + 0.382 + 0.329 * cos(i * pi / 12), z + d + 0.329 * sin(i * pi / 12)) for i in range(25)]
        line(rim, 0.029, ink)
        for p in rim[::3]:
            rod((x, y + 0.382, z + d), p, 0.005, zinc, 5)
    p = (x, y + 0.337, z - 0.089)
    q = (x, y + 0.846, z - 0.241)
    t = (x, y + 0.874, z + 0.446)
    r = (x, y + 0.381, z - 0.551)
    for a, b in [(r, p), (p, q), (q, r), (q, t), (p, t), (t, (x, y + 0.381, z + 0.551))]:
        rod(a, b, 0.021, c)
    box(x, y + 0.957, z - 0.272, 0.148, 0.063, 0.242, black)
    rod(q, (x, y + 0.961, z - 0.27), 0.017, steel)
    rod(t, (x, y + 1.131, z + 0.394), 0.017, steel)
    rod((x - 0.244, y + 1.131, z + 0.394), (x + 0.244, y + 1.131, z + 0.394), 0.017, black)
    rod((x - 0.047, p[1], p[2]), (x + 0.047, p[1], p[2]), 0.094, lead)
    rod((x, y + 0.567, z - 0.43), (x + 0.114, y + 0.031, z - 0.211), 0.009, black)


def plant(x, y, d):
    part("Plants")
    turned(x, y, d, [(0, 0.131), (0.332, 0.173), (0.344, 0.161)], "c6ac87")
    for j in range(16):
        t = j * pi * 2 / 7
        a = x + 0.143 * cos(t)
        b = d + 0.132 * sin(t)
        h = y + 0.336 + rng.uniform(0.064, 0.209)
        face(
            [
                (x, y + 0.296, d),
                (a - 0.037, h, b + 0.051),
                (x + 0.337 * cos(t), h + 0.178, d + 0.239 * sin(t)),
                (a + 0.044, h, b - 0.053),
            ],
            rng.choice(["6d8650", "4c653a", "778139"]),
        )


def east_upper():
    ribbon(10.276, 4.657, 4.422, 1.195, 4)
    part("Frames")
    for a, b in [(7.77, 7.953), (12.611, 13.063), (17.397, 17.78)]:
        slab(a, b, 4.362, 5.664, 0.02, 0.391, "c3cdc9")
    slab(13.037, 17.401, 4.14, 4.427, -0.041, 2.788, "666c65")
    slab(13.037, 17.401, 5.608, 6.014, -0.041, 2.792, "333738")
    for x in (13.046, 17.419):
        box(x, 4.943, -1.534, 0.147, 1.491, 2.818, shadow)
    with plane(0, -2.682):
        ribbon(15.221, 4.376, 4.329, 1.391, 3)
    for x in (13.541, 14.116, 16.932):
        plant(x, 4.438, -0.242)
    for x in (14.196, 16.336):
        part("Frames")
        rod((x, 5.173, -0.861), (x, 5.741, -0.861), 0.009, black)
        oval(x, 5.138, -0.861, 0.113, 0.124, 0.113, "ccc3b2")
    part("Sign")
    for x in (15.064, 15.934):
        rod((x, 4.964, -1.367), (x, 5.625, -1.367), 0.009, ink)
    box(15.502, 4.758, -1.367, 1.041, 0.442, 0.057, "362c26")
    sign("ST MICHEL", 15.502, 4.784, -1.326, 0.851, 0.143, "cf6f37")


def cafe():
    part("Cafe")
    slab(7.81, 13.07, -0.34, -0.034, -0.174, 7.664, "ac9277")
    slab(13.07, 17.72, -0.34, -0.034, -2.61, 5.23, "ac9277")
    slab(7.759, 7.861, -0.311, 3.223, -0.222, 7.656, "dcd0bb")
    for x in (8.442, 10.32, 12.266):
        box(x, 3.109, -3.882, 0.172, 0.191, 7.61, ice)
        for d in (-1.885, -4.145):
            rod((x, 2.419, d), (x, 3.16, d), 0.014, ink)
            turned(x, 2.213, d, [(0, 0.181), (0.048, 0.179), (0.227, 0.043)], "a06b41")
            part("Led")
            oval(x, 2.209, d, 0.082, 0.041, 0.082, "ffe3a2", 8)
            part("Cafe")
    # Café tables under the logo. Pale timber backed chairs,
    # light flecked counter and dark menu rails beside the till.
    for x, d in [(9.149, -1.523), (11.596, -1.314), (10.51, -3.623)]:
        part("Cafe")
        turned(x, -0.034, d, [(0, 0.256), (0.037, 0.252), (0.064, 0.049), (0.658, 0.042)], shadow)
        turned(x, 0.597, d, [(0, 0.423), (0.081, 0.42)], "d7b48a", 18)
        for j in range(3):
            u = x + 0.21 * sin(j * 2.094)
            v = d + 0.19 * cos(j * 2.094)
            turned(u, 0.684, v, [(0, 0.032), (0.088, 0.047)], white, 8)
            with plane(x + 0.694 * sin(j * 2.094), d + 0.694 * cos(j * 2.094), j * 2.094):
                for i in (-1, 1):
                    for k in (-1, 1):
                        rod((i * 0.187, -0.037, k * 0.175), (i * 0.147, 0.341, k * 0.156), 0.018, ink)
                    rod((i * 0.136, 0.338, 0.156), (i * 0.189, 0.825, 0.222), 0.019, ink)
                box(0, 0.348, 0, 0.423, 0.061, 0.406, oak)
                box(0, 0.731, 0.204, 0.417, 0.212, 0.064, "c98e58")
    box(11.636, 0.374, -5.326, 4.961, 0.947, 0.608, "d1b798")
    box(11.636, 0.878, -5.326, 5.036, 0.132, 0.677, "ece4d3")
    for j in range(84):
        box(
            rng.uniform(9.25, 14.017),
            rng.uniform(0.053, 0.761),
            -5.007,
            0.043,
            0.039,
            0.037,
            rng.choice([zinc, "90745c", "b38375"]),
            rng.random(),
        )
    for y in range(5):
        box(10.362, 2.419 - y * 0.147, -7.521, 3.652, 0.043, 0.192, ink)
    box(11.213, 1.138, -5.357, 0.536, 0.406, 0.113, black)
    for j in range(9):
        turned(12.271 + 0.136 * j, 0.952, -5.231, [(0, 0.039), (0.181, 0.044), (0.25, 0.023)], "7b6849", 8)
    plant(8.314, -0.034, -0.893)
    plant(12.391, -0.034, -2.797)


def health():
    ceiling(joint, end)
    flank(end, 1)
    steps(end, 1)
    east_upper()
    cafe()
    lobby(13.07, 17.36, -2.43, -0.211, False)
    glass(8.114, 12.626, -0.031)
    part("Frames")
    for a, b in [(7.77, 8.114), (12.626, 13.07), (17.36, 17.78)]:
        slab(a, b, low, 3.229, 0.028, 0.369, "c5c7bf")
    part("Sign")
    for j, word in enumerate(("BAR", "FIT")):
        sign(word, 9.341, 1.975 - j * 0.664, -0.065, 1.297, 0.539, white)
    box(9.351, 1.63, -0.059, 1.318, 0.032, 0.016, white)
    for i in range(14):
        disc(9.66 + 0.586 * cos(i * 0.118), 1.883 + 0.694 * sin(i * 0.118), -0.061, 0.028, "f26c52")
    box(11.544, 1.357, -0.09, 0.486, 0.688, 0.013, "dedac5")
    # Original illustration on the paper window notice.
    sign("BAR FIT", 11.544, 1.596, -0.079, 0.317, 0.057, ink)
    sign("KOFFIEBAR", 11.544, 1.115, -0.079, 0.373, 0.046, ink)
    for y in (1.189, 1.519):
        box(11.544, y, -0.079, 0.378, 0.009, 0.006, "ae5d43")
    line(
        [
            (11.468, 1.336, -0.078),
            (11.499, 1.258, -0.078),
            (11.579, 1.258, -0.078),
            (11.61, 1.336, -0.078),
            (11.468, 1.336, -0.078),
        ],
        0.007,
        ink,
    )
    line(
        [(11.611, 1.33, -0.078), (11.644, 1.33, -0.078), (11.643, 1.296, -0.078), (11.596, 1.283, -0.078)],
        0.006,
        ink,
    )
    box(11.538, 1.235, -0.077, 0.199, 0.012, 0.008, ink)
    for i in (-1, 0, 1):
        line(
            [(11.532 + 0.039 * i + 0.01 * sin(k * 0.78), 1.361 + 0.013 * k, -0.078) for k in range(8)],
            0.005,
            "ae5d43",
        )
    part("Cafe")
    for x in (16.337, 16.802):
        rod((x, -0.225, -1.481), (x, 0.714, -1.481), 0.019, zinc)
    rod((16.337, 0.714, -1.481), (16.802, 0.714, -1.481), 0.02, zinc)
    bicycle(16.427, -1.193, "704342")
    bicycle(16.886, -1.228, "57686b")
    lavender(7.61, 8.417, 1.77, 6.47)
    clipped(8.437, 11.619, 1.77, 6.47, 0.473)
    clipped(17.46, 20.48, 0.41, 6.44, 0.36)
    for x, d in [(9.45, 3.74), (18.68, 3.23)]:
        maple(x, d)
    for x, n, c in [(17.947, "91", shadow), (18.427, "91A", ice), (19.161, "91B", shadow)]:
        mailbox(x, 6.109, n, c)
    utilities()


forecourt()
woodshop()
export("Fremozia")
health()
export("BarFit", (-10.456907, 0.042042, 0.001593))
