"""Boekhandelstraat 3 and 5, Leuven.

blender -b --factory-startup --python cities/leuven/bake/boekhandel.py

Metres in the frame of the travel agency. X goes south along the
street, D out towards the cobbles and Y up. Export 5 with a separate
origin 23 cm higher up the street, including the first bend at Cera.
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
from blender_mesh import add, box, rod, sign, turned

rng = Random(227)
black, zinc, chalk, warm, stone = "1b1a20", "999b9b", "eeeae0", "ded1bc", "898580"
low = -0.91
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


def export(name, offset=(0, 0, 0), yaw=0):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for k in batches:
        part(k)
        mesh.move(0, *offset)
        if yaw:
            mesh.move(0, 0, 0, 0, yaw)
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
    u = max(0, min((x + 14) / 2, len(levels[0]) - 1.00001))
    v = max(0, min((d + 14) / 2, len(levels) - 1.00001))
    a, b = int(u), int(v)

    def row(j):
        return levels[j][a] * (a + 1 - u) + levels[j][a + 1] * (u - a)

    return (row(b) * (b + 1 - v) + row(b + 1) * (v - b)) * 0.001


# Ground mesh in mm from (-14, -14) to (22, 8), spacing 2 m.
# fmt: off
levels = [
    [-147, -113, -80, -46, -13, 21, 97, 161, 199, 237, 278, 343, 407, 471, 535, 600, 664, 728, 792],
    [-169, -136, -102, -69, -35, -2, 52, 104, 143, 207, 272, 336, 400, 464, 529, 593, 657, 721, 783],
    [-191, -158, -124, -91, -57, -24, 10, 72, 136, 200, 265, 329, 393, 458, 522, 586, 650, 715, 763],
    [-214, -180, -147, -113, -80, -51, -9, 65, 129, 194, 258, 322, 386, 451, 515, 579, 644, 708, 742],
    [-236, -202, -169, -139, -111, -83, -25, 56, 123, 187, 251, 315, 380, 444, 508, 572, 637, 701, 722],
    [-258, -228, -200, -172, -144, -116, -42, 40, 116, 180, 244, 309, 373, 437, 501, 566, 630, 681, 702],
    [-289, -261, -233, -205, -177, -140, -58, 24, 106, 173, 238, 302, 366, 430, 495, 559, 623, 661, 682],
    [-321, -294, -266, -238, -210, -156, -74, 8, 90, 166, 231, 295, 359, 424, 488, 552, 616, 641, 662],
    [-354, -326, -298, -271, -243, -172, -90, -8, 74, 156, 224, 288, 352, 417, 481, 545, 600, 621, 642],
    [-387, -359, -331, -303, -270, -188, -106, -24, 58, 140, 217, 281, 346, 410, 474, 538, 580, 601, 622],
    [-420, -392, -364, -336, -286, -204, -122, -40, 42, 124, 205, 275, 339, 403, 467, 532, 559, 580, 601],
    [-453, -425, -397, -369, -302, -220, -138, -56, 25, 107, 189, 268, 332, 396, 461, 518, 539, 560, 581],
]
# fmt: on

white, lead, iron = "f1efeb", "777278", "333035"
wood = "473330"
cream, lintel = "e9d8b7", "8f9295"


def cornice(a, b, y, c):
    part("Frames")
    for h, t, v, col in [
        (-0.112, 0.113, 0.211, c),
        (-0.012, 0.086, 0.306, c),
        (0.067, 0.084, 0.357, c),
        (0.113, 0.026, 0.376, lead),
    ]:
        slab(a, b, y + h - t / 2, y + h + t / 2, v, v + 0.451, col)


def roof(a, b, y, rise, c=white):
    for x in (a, b):
        part("BrickSide")
        face([(x, y, 0), (x, y + rise, -4.1), (x, y, -8.2)], "a06b53")
        slab(x - 0.023, x + 0.023, low, y, -0.217, 8.016, "986650")
    part("Upper")
    slab(a, b, low, y, -8.037, 0.203, "99715f")
    part("Roof")
    for i in range(32):
        d, e = -8.2 * i / 32, -8.2 * (i + 1) / 32

        def z(t):
            return y + rise * (1 - abs(t + 4.1) / 4.1)

        face(
            [(a, z(d), d), (b, z(d), d), (b, z(e), e), (a, z(e), e)],
            rng.choice(["6d5044", "614a42", "68514b"]),
        )
        box((a + b) / 2, z(d), d, b - a, 0.029, 0.045, "4e3e39")
    cornice(a, b, y, c)


def paving():
    # The two surveyed stone gutters turn at different points. Small
    # mossy setts in the narrow side strip run flush with both thresholds.
    part("Footway")

    def right(x):
        if x < -10.22:
            return 1.94 - (x + 10.22) * 0.12634
        if x < -1.73:
            return 0.72 - (x + 1.73) * 0.143698
        if x < -0.85:
            return 0.63 - (x + 0.85) * 0.10227
        return 0.63 + (x + 0.85) * 0.025496

    def left(x):
        if x < -9.11:
            return 6.28 - (x + 9.11) * 0.19519
        return 3.51 + (x - 3.22) * (-0.22465 if x < 3.22 else 0.02356)

    def tile(edge, a, b, c, d, h, col):
        pts = []
        for x, t in ((a, c), (a, d), (b, d), (b, c)):
            z = edge(x) + t
            pts.append((x, level(x, z) + h, z))
        face(pts, col)

    for k in range(-10, 31):
        a = -5.87 + k * 0.77
        for edge in [left, right]:
            if edge == left and a < -12.85:
                continue
            tile(edge, a, a + 0.764, -0.089, 0.091, 0.032, rng.choice(["b1a69b", "b4a195", "a7978e", "a8998f"]))
    for j in range(9):
        for i in range(-50, 90):
            a = -5.89 + (i + 0.49 * (j % 2)) * 0.154
            z = -0.092 - j * 0.125
            if right(a) + z < max(0, (-4.18 - a) * 0.126) or a > 7.87:
                continue
            tile(
                right,
                a,
                a + 0.149,
                z - 0.121,
                z,
                0.025 + rng.uniform(-0.002, 0.002),
                rng.choice(["777668", "8c8a7a", "797969", "757269", "77796f", "807e75"]),
            )
    # The small radial iron drain below the central door.
    x = 5.978
    tile(right, x - 0.257, x + 0.255, -0.477, -0.046, 0.043, stone)
    tile(right, x - 0.194, x + 0.194, -0.464, -0.071, 0.048, iron)
    d = right(x) - 0.27
    h = level(x, d)
    turned(x, h + 0.056, d, [(0, 0.176), (0.005, 0.176)], "565555", 28)
    for i in range(18):
        a = i * pi / 9
        rod(
            (x + 0.087 * sin(a), h + 0.062, d + 0.087 * cos(a)),
            (x + 0.153 * sin(a), h + 0.062, d + 0.153 * cos(a)),
            0.009,
            black,
            5,
        )


def upper(x, w, y, h, col, transom, brick):
    part("Glass")
    box(x, y + h / 2, -0.166, w, h, 0.032, rng.choice(["625f64", "77767c", "676574", "777574"]))
    part("Upper")
    frame(x, w, y, y + h, -0.104, col, 0.058)
    if transom:
        box(x, y + h - transom, -0.084, w, 0.083, 0.086, col)
    box(x, y + (h - transom) / 2, -0.073, 0.089, h - transom, 0.088, col)
    box(x, y - 0.037, 0.004, w + 0.115, 0.087, 0.311, stone)
    if brick:
        for i in range(17):
            box(
                x + w * ((i + 0.5) / 17 - 0.5),
                y + h + 0.096,
                0.009,
                w / 17 - 0.004,
                0.187,
                0.041,
                rng.choice(brick),
            )


def logotype():
    green = "183d31"

    def stroke(x, y, w, h, angle=0):
        box(x, y, 0.084, w, h, 0.008, green, angle)

    def bend(x, y, w, h, lo, hi):
        for j in range(14):
            pts = []
            for k, thick in [(j, 0), (j + 1, 0), (j + 1, 1), (j, 1)]:
                t = lo + (hi - lo) * k / 14
                pts.append((x + (w - 0.057 * thick) * cos(t), y + (h - 0.059 * thick) * sin(t), 0.089))
            face(pts, green)

    # J
    stroke(-0.507, 0.054, 0.057, 0.275)
    bend(-0.579, -0.083, 0.100, 0.108, pi, 2 * pi)
    # O
    for u in [-0.394, -0.239]:
        stroke(u, 0, 0.057, 0.178)
    bend(-0.3165, 0.089, 0.106, 0.102, 0, pi)
    bend(-0.3165, -0.089, 0.106, 0.102, pi, 2 * pi)
    # K
    stroke(-0.117, 0, 0.057, 0.38)
    stroke(-0.035, 0.069, 0.059, 0.269, -0.547)
    stroke(-0.017, -0.077, 0.059, 0.23, 0.523)
    # E
    stroke(0.156, 0, 0.057, 0.38)
    for y in [-0.161, 0.161]:
        stroke(0.248, y, 0.147, 0.058)
    stroke(0.238, 0.002, 0.131, 0.054)
    # R
    stroke(0.417, 0, 0.057, 0.38)
    for y in [0.161, -0.012]:
        stroke(0.479, y, 0.104, 0.058)
    bend(0.531, 0.0745, 0.096, 0.1155, -pi / 2, pi / 2)
    stroke(0.557, -0.091, 0.066, 0.195, 0.479)


def wall_sign():
    # One blade, held off the brickwork on two metal arms with a
    # separate wash light on either side. Read upwards on both faces.
    part("Iron")
    x = -1.928
    for y in [4.103, 5.559]:
        box(x, y, 0.043, 0.115, 0.237, 0.088, iron)
        box(x, y, 0.205, 0.048, 0.052, 0.439, black)
    for k in [-1, 1]:
        t = x + k * 0.372
        line([(t, 4.099, 0.028), (t, 4.078, 0.173), (t, 4.146, 0.196)], 0.019, iron)
        box(t, 4.17, 0.186, 0.184, 0.128, 0.145, black)
        box(t, 4.237, 0.188, 0.132, 0.007, 0.097, "d6d5bf")
    box(x, 5.895, 0.282, 0.052, 0.047, 0.571, iron)
    box(x, 5.842, 0.606, 0.165, 0.118, 0.181, black)
    line([(x, 4.17, 0.056), (x, 3.713, 0.139), (x + 0.037, 3.576, 0.061), (x + 0.17, 3.503, 0.07)], 0.009, iron)
    box(x + 0.216, 3.512, 0.062, 0.105, 0.103, 0.071, chalk)
    part("Sign")
    box(x, 4.84, 0.662, 0.137, 1.746, 0.749, "767675")
    for direction in [-1, 1]:
        with plane(x, 0.662, direction * pi / 2):
            box(0, 4.84, 0.07, 0.718, 1.714, 0.012, "f9f9ee")
            for side in [-1, 1]:
                box(side * 0.271, 4.84, 0.081, 0.017, 1.51, 0.007, "303b32")
                box(0, 4.84 + side * 0.746, 0.081, 0.544, 0.017, 0.007, "303b32")
            first = len(mesh.vertices)
            logotype()
            for i in range(first, len(mesh.vertices)):
                u, z, v = mesh.vertices[i]
                mesh.vertices[i] = (-v, z, 4.84 + u)


def agency():
    a, b = -4.187, 4.071
    bays = [-2.861, -0.952, 0.957, 2.87]
    part("Brick")
    wall(a, b, low, 3.315, [(x, 1.401, 1.216 if x != bays[-1] else low, 3.315) for x in bays], "b78676")
    part("FineStone")
    for k in range(7):
        start = a + k * 0.952
        slab(start, min(start + 0.946, 2.13), low, 1.148, 0.036, 0.059, rng.choice(["aca9a4", "a9a7a1", "b3b0ac"]))
    # The plinth stops short of the portal.
    slab(3.55, b, low, 1.148, 0.036, 0.059, "aca9a4")
    slab(a, b, 3.315, 3.451, 0.066, 0.401, lintel)
    slab(a, b, 3.451, 3.785, 0.028, 0.362, warm)
    for j in range(8):
        box(a + 0.57 + j * 0.999, 3.621, 0.033, 0.009, 0.331, 0.017, stone)
    cornice(a, b, 3.829, warm)
    for x in bays[:-1]:
        part("FineStone")
        for t in [-1, 1]:
            box(x + 0.756 * t, 2.225, -0.13, 0.124, 2.164, 0.387, lintel)
        box(x, 1.177, -0.018, 1.635, 0.144, 0.364, "969491")
        part("Frames")
        frame(x, 1.402, 1.239, 3.318, -0.117, chalk, 0.071)
        box(x, 1.996, -0.095, 0.099, 1.487, 0.116, white)
        box(x, 2.755, -0.089, 1.376, 0.098, 0.123, white)
        box(x, 1.323, -0.086, 1.366, 0.026, 0.115, white)
        screen(x, 1.389, 1.234, 3.315, -0.162)
        part("Led")
        turned(x, 3.095, -0.789, [(0, 0.084), (0.019, 0.087)], "ffe2b1")
    # Thin jambs continue into the right-hand recess. A pull, small
    # call plate, rubber mat and sill catch the light from the street.
    part("FineStone")
    for x in [2.129, 3.611]:
        box(x, 1.665, -0.577, 0.124, 3.328, 1.274, "919397")
        box(x, 1.677, -0.573, 0.147, 0.009, 1.24, lead)
    box(2.87, 3.296, -0.771, 1.36, 0.129, 1.49, "777575")
    slab(2.187, 3.553, low, 0.239, 0.088, 1.729, "7f7e7d")
    slab(2.358, 3.384, 0.24, 0.253, -0.483, 0.582, "383735")
    part("Doors")
    frame(2.87, 1.363, 0.237, 3.261, -1.167, chalk, 0.066)
    frame(2.87, 1.258, 0.251, 2.583, -1.114, warm, 0.078)
    box(2.87, 2.59, -1.172, 1.335, 0.106, 0.107, white)
    box(2.87, 0.39, -1.118, 1.157, 0.175, 0.094, lead)
    box(2.87, 1.291, -1.109, 1.147, 0.075, 0.09, white)
    line(
        [(2.443, 1.06, -1.108), (2.443, 1.06, -0.966), (2.443, 1.504, -0.966), (2.443, 1.504, -1.108)], 0.023, lead
    )
    box(3.529, 1.485, -0.32, 0.051, 0.23, 0.112, "bfafa1")
    box(3.514, 1.494, -0.319, 0.072, 0.089, 0.092, iron)
    screen(2.87, 1.244, 0.363, 3.201, -1.215)
    part("Doors")
    box(3.824, 1.342, 0.111, 0.389, 0.39, 0.188, "2c3030")
    box(3.824, 1.548, 0.124, 0.417, 0.027, 0.221, "202323")
    box(3.824, 1.465, 0.21, 0.23, 0.013, 0.012, black)
    box(3.824, 1.371, 0.21, 0.083, 0.027, 0.013, "b6975b")
    part("Inside")
    slab(a, b, low, 3.452, -3.837, 0.218, "64534b")
    box(-0.025, 3.184, -2.627, 8.266, 0.091, 2.585, warm)
    box(-1.011, 3.157, -0.743, 6.32, 0.075, 1.228, warm)
    box(-0.029, 0.146, -2.656, 8.188, 0.182, 2.67, wood)
    for i in range(13):
        box(2.87, 0.246, -1.471 - i * 0.185, 1.368, 0.022, 0.18, "73483a")
    for x in bays[:-1]:
        # Hints of counters, chairs and stacked travel leaflets visible
        # through reflective glazing. No posters added to the windows.
        box(x, 1.07, -1.671, 1.475, 0.081, 0.708, "b6896a")
        box(x, 0.715, -1.72, 1.251, 0.705, 0.388, "754a35")
        box(x - 0.255, 1.269, -2.208, 0.502, 0.536, 0.098, "43403f")
        box(x + 0.329, 1.219, -1.867, 0.056, 0.301, 0.056, black)
        box(x + 0.329, 1.494, -1.871, 0.573, 0.371, 0.073, "2d2a2a")
        for j in range(5):
            box(
                x - 0.377,
                1.125 + j * 0.024,
                -1.557,
                0.307,
                0.023,
                0.255,
                ["d8c6a9", "a95c46", "b0a081", "a3b2b1", "648272"][j],
            )
    part("Brick")
    base = 3.884
    for y, h, transom in [(4.342, 1.971, 0.412), (7.399, 1.742, 0.329), (10.414, 1.231, 0)]:
        part("Brick")
        top = y + h + 0.804 if y < 10 else 12.453
        wall(a, b, base, top, [(x, 1.313, y, y + h) for x in bays], "be9080")
        base = top
        part("FineStone")
        for j in range(9):
            end = a + (b - a) * j / 9
            left = end
            for x in bays:
                if left < x - 0.656 and x - 0.656 < end + 0.91:
                    slab(left, x - 0.656, y - 0.064, y + 0.022, 0.011, 0.071, warm)
                if left < x + 0.656 and end + 0.91 > x - 0.656:
                    left = x + 0.656
            if left < end + 0.91:
                slab(left, end + 0.91, y - 0.064, y + 0.022, 0.011, 0.071, warm)
        for x in bays:
            upper(x, 1.313, y, h, white, transom, ["915946", "9f6857", "875544"])
    wall_sign()
    roof(a, b, 12.453, 3.969, warm)


def fanlight(x, w, base, high, dy):
    # The upper fascia follows the three arches. Fanlights share
    # a four-column grid but the central transom is higher.
    def arc(u):
        return high + dy * (1 - u * u)

    part("Arch")
    for j in range(18):
        a, b = j / 9 - 1, (j + 1) / 9 - 1
        left, right = x + a * w / 2, x + b * w / 2
        y, z = arc(a), arc(b)
        for l, r, l2, r2, d, e, c in [
            (y, z, y + 0.067, z + 0.067, 0.052, -0.085, cream),
            (y + 0.067, z + 0.067, 3.813, 3.813, 0.094, -0.119, "302e2e"),
        ]:
            add(
                [
                    (left, l, d),
                    (right, r, d),
                    (right, r2, d),
                    (left, l2, d),
                    (left, l, e),
                    (right, r, e),
                    (right, r2, e),
                    (left, l2, e),
                ],
                [(0, 1, 2, 3), (0, 4, 5, 1), (3, 2, 6, 7)],
                c,
            )
    for dx in [-0.5, 0, 0.5]:
        top = arc(dx)
        box(x + dx * w / 2, (base + top) / 2, -0.028, 0.034, top - base + 0.035, 0.083, cream)
    n = 2 if base > 2.317 else 4
    for i in range(n):
        box(x, base + i * (high + 0.1 - base) / n, -0.022, w, 0.033 if i else 0.073, 0.093, cream)


def bracket(x):
    part("Iron")
    box(x, 5.627, 0.061, 0.116, 0.281, 0.123, iron)
    line([(x, 5.651, 0.034), (x, 5.651, 0.885), (x, 5.599, 0.886)], 0.021, iron)
    line([(x, 5.472, 0.104), (x, 5.465, 0.195), (x, 5.65, 0.578)], 0.018, iron)
    for offset in [0.244, 0.678]:
        line(
            [(x, 5.563 + 0.086 * sin(i * pi / 8), offset + 0.085 * cos(i * pi / 8)) for i in range(17)],
            0.011,
            iron,
        )
    rod((x, 5.611, 0.855), (x, 5.274, 0.855), 0.008, iron)
    # A small pale pendant on the empty sign arm, not a hanging board.
    turned(x, 5.063, 0.855, [(0, 0.023), (0.087, 0.091), (0.156, 0.065), (0.214, 0.018)], chalk)
    line([(x, 4.399, 0.047), (x, 4.231, 0.538), (x, 4.049, 0.493), (x, 3.878, 0.46)], 0.011, lead)
    turned(x, 3.755, 0.46, [(0, 0.027), (0.046, 0.065), (0.127, 0.023)], black)


def librije():
    a, b = 4.07, 7.88
    mid = 5.975
    part("FineStone")
    for i in range(9):
        y = 0.16 + i * 0.416
        for start, end in [(a, 4.359), (7.591, b)]:
            slab(start, end, y, y + 0.411, 0.064, 0.466, rng.choice(["bfa78f", "c6af96", "b39f89"]))
    slab(a, b, low, 0.309, 0.068, 0.529, "ada191")
    slab(a, b, 3.811, 4.198, 0.066, 0.519, "b9a591")
    for j in range(12):
        box(a + 0.161 + j * 0.318, 3.991, 0.071, 0.011, 0.37, 0.017, "8c7b6c")
    for j, x in enumerate([4.898, mid, 7.052]):
        center = j == 1
        base = 2.734 if center else 2.013
        part("FineStone")
        if not center:
            slab(x - 0.591, x + 0.591, 0.271, 0.824, 0.083, 0.423, "a99a88")
            slab(x - 0.607, x + 0.607, 0.717, 0.811, 0.144, 0.492, "b4a694")
            slab(x - 0.613, x + 0.613, 0.811, 0.906, 0.233, 0.572, "beb1a1")
        else:
            slab(x - 0.637, x + 0.637, low, 0.421, 0.238, 0.579, "b0aaa4")
        # No projecting name board or stock lettering on this frontage.
        fanlight(x, 1.077, base, 3.102 if center else 3.042, 0.243)
        screen(x, 1.069, 0.453 if center else 0.919, 3.369, -0.12, "625c59")
        part("Arch")
        if j == 0:
            box(x - 0.542, 2.017, -0.008, 0.061, 2.24, 0.15, cream)
        bottom = 0.416 if j < 2 else 0.895
        box(x + 0.538, (bottom + 3.16) / 2, -0.012, 0.084, 3.16 - bottom, 0.137, cream)
        if not center:
            frame(x, 0.998, 0.917, 1.976, -0.067, cream, 0.041)
            box(x, 0.962, -0.011, 0.979, 0.031, 0.079, chalk)
            part("Screen")
            box(x, 1.395, -0.103, 0.941, 0.121, 0.005, "b5bdbe")
            for k in range(14):
                box(x - 0.431 + k * 0.066, 1.398, -0.099, 0.028, 0.028, 0.003, chalk, pi / 4)
    part("Doors")
    frame(mid, 0.977, 0.432, 2.692, -0.032, cream, 0.084)
    box(mid, 0.57, -0.024, 0.891, 0.208, 0.099, cream)
    for t in [-0.201, 0.201]:
        box(mid + t, 1.112, -0.043, 0.038, 0.897, 0.083, cream)
    box(mid, 0.642, 0.043, 0.269, 0.079, 0.057, lead)
    box(mid, 0.642, 0.074, 0.224, 0.015, 0.013, black)
    rod((mid - 0.469, 1.566, 0.141), (mid + 0.469, 1.566, 0.141), 0.022, "bea879", 12)
    for t in [-0.439, 0.439]:
        rod((mid + t, 1.566, -0.006), (mid + t, 1.566, 0.159), 0.023, "afa288")
        for y in [0.783, 2.444]:
            box(mid + t, y, 0.024, 0.044, 0.093, 0.027, "9a8566")
    box(5.502, 1.438, 0.066, 0.041, 0.093, 0.046, lead)
    box(7.739, 1.996, 0.081, 0.133, 0.087, 0.015, white)
    sign("5", 7.739, 1.996, 0.093, 0.05, 0.058, "414048")
    box(4.283, 1.444, 0.09, 0.062, 0.157, 0.068, zinc)
    box(4.283, 1.448, 0.13, 0.052, 0.054, 0.035, black)
    # Deep, quiet glazing. Keep the obscured room in shadow.
    part("Inside")
    slab(a, b, 0.284, 3.877, -2.445, 0.267, "433b32")
    box(mid, 0.395, -1.336, 3.412, 0.048, 2.615, "797065")
    box(mid, 3.461, -1.339, 3.516, 0.15, 2.551, "655548")
    for t in [-1, 1]:
        box(mid + t * 1.704, 1.959, -1.319, 0.148, 3.376, 2.461, "6c6057")
        box(mid + t * 1.075, 1.277, -1.553, 0.823, 0.109, 0.474, "90785d")
        box(mid + t * 1.075, 1.942, -1.788, 0.643, 1.074, 0.042, "514941")
        box(mid + t * 1.075, 1.942, -1.751, 0.592, 1.021, 0.067, "65615d")
    # Two masonry bays, paired sash lights and the 1614 stone.
    for y, h, transom, p, q, col in [
        (4.597, 2.066, 0.389, 4.195, 7.557, cream),
        (8.036, 1.314, 0, 7.557, 11.925, iron),
    ]:
        part("Brick")
        wall(a, b, p, q, [(u, 1.216, y, y + h) for u in [5.033, 6.917]], "994f38")
        for x in [5.033, 6.917]:
            upper(x, 1.216, y, h, col, transom, ["813f2f", "74392b"])
            part("Upper")
            box(x, y + (h - transom) * 0.567, -0.087, 1.193, 0.053, 0.077, col)
            box(x, y + h + 0.196, -0.057, 1.409, 0.049, 0.153, "a99377")
    part("Stone")
    box(mid, 6.171, 0.018, 0.327, 0.196, 0.122, "baab94")
    box(mid, 6.171, 0.079, 0.281, 0.131, 0.021, "766457")
    sign("1614", mid, 6.171, 0.096, 0.219, 0.069, "d3bfa8")
    box(mid, 4.502, 0.126, 3.553, 0.084, 0.307, "9f9380")
    cornice(a, b, 4.263, iron)
    bracket(mid)
    roof(a, b, 11.925, 4.151, "d3c5a6")
    # Narrow attic light on the tiled pitch.
    part("Upper")
    box(mid, 13.245, -1.582, 1.277, 1.216, 1.34, "5f4b39")
    box(mid, 13.869, -1.58, 1.446, 0.089, 1.513, "514036")
    frame(mid, 1.183, 12.668, 13.797, -0.882, iron)
    part("Glass")
    box(mid, 13.199, -0.891, 1.119, 1.031, 0.025, "464548")


def cera():
    # Stop at the first GRB bend. The light masonry overhangs a fluted
    # service wall and the glazed return turns back to the pavement.
    a, b = 7.878, 18.103
    part("FineStone")
    for j in range(19):
        x = a + j * 0.538
        e = x + 0.537

        def back(t):
            return -0.747 - (t - a) * 0.046 if t < 15.573 else -1.098 + (t - 15.573) * 0.403

        face([(t, level(t, d) + 0.039, d) for t, d in [(x, 0), (e, 0), (e, back(e)), (x, back(x))]], "c6b8ad")
    with plane(a, -0.739, 0.046):
        part("Inside")
        slab(0, 7.743, low, 3.994, 0, 0.225, "232225")
        for i in range(141):
            box(i * 0.055, 1.882, 0.021, 0.027, 4.224, 0.058, "373435")
        box(4.333, 1.497, 0.073, 1.72, 0.298, 0.059, "525052")
        box(4.691, 1.511, 0.115, 0.692, 0.053, 0.042, "2b292a")
        box(3.603, 1.49, 0.114, 0.115, 0.213, 0.038, "b5a26b")
    with plane(15.573, -1.094, -0.385):
        part("Glass")
        slab(0, 2.733, low, 3.994, 0, 0.114, "29403e")
        part("Iron")
        for x in [0.034, 1.55, 2.684]:
            box(x, 2.099, 0.028, 0.044, 3.869, 0.094, "213d39")
    part("Iron")
    box(7.997, 0.506, 0.063, 0.251, 0.398, 0.224, "585354")
    box(7.997, 0.718, 0.064, 0.271, 0.039, 0.232, "797573")
    box(7.971, 0.721, 0.011, 0.106, 0.039, 0.061, "beaf99")
    box(7.789, 0.523, 0.096, 0.112, 0.354, 0.162, zinc)
    box(13, 3.956, -0.924, 10.223, 0.174, 1.86, "353232")
    part("Lime")
    slab(a, b, 3.964, 5.869, 0.024, 0.502, "dac5b9")
    windows = [10.775, 13.43, 16.085]
    for y in [5.869, 9.069, 12.269]:
        part("Lime")
        wall(a, b, y, y + 3.2, [(x, 1.466, y, y + 2.091) for x in windows], "dbc5bb", 0.024, 0.421)
        part("Glass")
        for x in windows:
            box(x, y + 1.037, -0.389, 1.46, 2.085, 0.087, "494844")
    # Small dark recesses in the perforated bond. Use two triangles
    # per slot rather than building six faces for every opening.
    part("Holes")

    def slot(x, y, w, h, c):
        face(
            [
                (x - w / 2, y - h / 2, 0.032),
                (x + w / 2, y - h / 2, 0.032),
                (x + w / 2, y + h / 2, 0.032),
                (x - w / 2, y + h / 2, 0.032),
            ],
            c,
        )

    for j in range(7):
        for i in range(47):
            if i % 7 == (j % 2) and j in [1, 3, 5]:
                continue
            x = 8.021 + 0.211 * i + 0.104 * (j % 2)
            slot(x, 4.102 + 0.086 * j, 0.101, 0.052, "75625e")
    for x in [9.557, 12.097, 14.758]:
        for y in [5.869, 9.069, 12.269]:
            for i in range(18):
                for j in range(4):
                    slot(
                        x + (j - 1.5) * 0.167 + 0.087 * (i % 2),
                        y + 0.081 + i * 0.107,
                        0.088,
                        0.053,
                        "7a6862",
                    )
    part("Iron")
    sign("cera", 9.657, 5.279, 0.059, 1.647, 0.349, "685853")
    for i, colour in enumerate(["463c37", "51453e", "b8aaa5"]):
        sign("cera", 9.657, 5.279, 0.066 + i * 0.016, 1.647, 0.349, colour)
    rod((15.2, 5.311, 0.003), (15.2, 5.311, 0.394), 0.033, iron)
    rod((15.149, 5.311, 0.572), (15.251, 5.311, 0.572), 0.358, stone, 24)
    for k in [-1, 1]:
        rod((15.2 + 0.051 * k, 5.311, 0.572), (15.2 + 0.059 * k, 5.311, 0.572), 0.301, warm, 24)
    for x in [a, b]:
        box(x, 9.652, -3.994, 0.081, 11.632, 8.05, "d1bcb0")
    box(12.99, 9.652, -8.123, 10.233, 11.632, 0.237, "c2b2ad")
    part("Roof")
    box(12.99, 15.532, -3.997, 10.246, 0.129, 8.171, "aca49d")


def cable(x, y, end):
    part("Iron")
    line(
        [(x, y, 0.054), (x, y - 0.109, end / 4), (x, y - 0.148, end / 2), (x, y - 0.109, end * 0.75), (x, y, end)],
        0.012,
        "413d39",
    )
    box(x, y, 0.072, 0.126, 0.099, 0.149, iron)
    turned(
        x,
        y - 0.473,
        end / 2,
        [(0, 0.079), (0.208, 0.091), (0.239, 0.352), (0.271, 0.35), (0.344, 0.149), (0.362, 0.048)],
        "585558",
        24,
    )
    part("Led")
    turned(x, y - 0.583, end / 2, [(0, 0.058), (0.009, 0.076), (0.109, 0.079)], "eddcb9")


agency()
paving()
cable(-2.358, 5.823, 6.392)
export("Joker")
librije()
cera()
cable(11.57, 5.293, 4.949)
export("PureHair", (-5.993666, -0.227626, 0.021586), -0.0123)
