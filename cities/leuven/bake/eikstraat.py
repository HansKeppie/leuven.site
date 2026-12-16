"""Eikstraat 2–12, Leuven.

blender -b --factory-startup --python cities/leuven/bake/eikstraat.py

Metres in the frame of the Ter Eycken pin. X goes west along the
street, D out towards the cobbles and Y up. Number 2 turns at the stone
carriage gate and anchors separately, 54 cm lower along the lane.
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
import display_bicycle
from blender_mesh import add, box, oval, rod, sign, turned

rng = Random(231)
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
    u = max(0, min((x + 12) / 2, len(levels[0]) - 1.00001))
    v = max(0, min((d + 14) / 2, len(levels) - 1.00001))
    a, b = int(u), int(v)

    def row(j):
        return levels[j][a] * (a + 1 - u) + levels[j][a + 1] * (u - a)

    return (row(b) * (b + 1 - v) + row(b + 1) * (v - b)) * 0.001


# Ground mesh in mm from (-12, -14) to (42, 6), spacing 2 m.
# fmt: off
levels = [
    [825, 764, 703, 641, 580, 519, 458, 396, 338, 307, 276, 245, 214, 184, 153, 122, 91, 60, 30, -1, -32, -63, -107, -156, -205, -218, -214, -209],
    [752, 691, 630, 569, 507, 446, 385, 324, 262, 224, 193, 163, 132, 101, 70, 39, 9, -22, -53, -84, -115, -145, -176, -207, -252, -283, -278, -274],
    [694, 619, 557, 496, 435, 373, 312, 251, 190, 142, 111, 80, 49, 18, -12, -43, -74, -105, -136, -166, -197, -228, -259, -290, -320, -346, -351, -353],
    [652, 575, 498, 423, 362, 301, 240, 178, 117, 59, 28, -2, -33, -64, -95, -126, -156, -187, -218, -249, -280, -310, -334, -350, -366, -382, -406, -434],
    [609, 532, 456, 379, 302, 228, 167, 106, 44, -17, -54, -85, -116, -147, -177, -208, -239, -270, -301, -323, -339, -355, -371, -387, -403, -419, -439, -467],
    [567, 490, 413, 336, 260, 183, 106, 33, -28, -90, -137, -167, -198, -229, -260, -291, -311, -327, -343, -359, -376, -392, -408, -424, -440, -456, -473, -500],
    [524, 447, 371, 294, 217, 141, 64, -13, -90, -162, -219, -250, -281, -300, -316, -332, -348, -364, -380, -396, -412, -428, -445, -461, -477, -493, -509, -533],
    [482, 405, 328, 251, 175, 98, 21, -55, -132, -209, -285, -305, -321, -337, -353, -369, -385, -401, -417, -433, -449, -465, -481, -497, -514, -530, -546, -566],
    [439, 362, 286, 209, 132, 55, -21, -97, -172, -248, -323, -363, -366, -374, -390, -406, -422, -438, -454, -470, -486, -502, -518, -534, -550, -566, -583, -600],
    [397, 320, 243, 167, 91, 16, -60, -135, -211, -286, -362, -425, -428, -431, -434, -443, -459, -475, -491, -507, -523, -539, -555, -571, -587, -603, -619, -635],
    [354, 279, 203, 128, 52, -23, -99, -174, -250, -325, -401, -476, -490, -493, -496, -499, -502, -512, -528, -544, -560, -576, -592, -608, -624, -640, -656, -672],
]
# fmt: on

white, lead, iron = "f1efeb", "777278", "333035"
wood, lightwood, gold = "473330", "674a3a", "ddc083"
cream, clay, brass = "e2d3af", "a3553e", "bda271"


def window(x, w, y, h, colour=chalk, n=2, bars=2, guard=0):
    part("Glass")
    slab(x - w / 2, x + w / 2, y, y + h, -0.142, 0.022, rng.choice(["626371", "534e54", "696877", "66696e"]))
    part("Upper")
    frame(x, w, y, y + h, -0.084, colour, 0.059)
    for k in range(1, n):
        box(x + w * (k / n - 0.5), y + h / 2, -0.067, 0.064, h, 0.097, colour)
    for k in range(1, bars + 1):
        box(x, y + h * k / (bars + 1), -0.061, w, 0.058, 0.103, colour)
    box(x, y - 0.039, 0.002, w + 0.129, 0.078, 0.306, zinc)
    if guard:
        part("Iron")
        for t in (0, guard):
            box(x, y + 0.051 + t, 0.133, w + 0.017, 0.035, 0.038, iron)
        if guard > 0.4:
            for j in range(17):
                box(x + w * (j / 16 - 0.5), y + 0.051 + guard / 2, 0.132, 0.019, guard, 0.022, iron)


def pipe(x, top):
    part("Iron")
    rod((x, low, 0.074), (x, top, 0.074), 0.05, lead, 12)
    line([(x, top, 0.074), (x, top + 0.121, 0.183), (x, top + 0.141, 0.296)], 0.05, lead)
    for i in range(round(top)):
        rod((x, i + 0.22, 0.074), (x, i + 0.25, 0.074), 0.057, zinc, 12)


def cornice(a, b, y, c):
    part("Frames")
    for h, t, v, col in [
        (-0.112, 0.113, 0.211, c),
        (-0.012, 0.086, 0.306, c),
        (0.067, 0.084, 0.357, c),
        (0.113, 0.026, 0.376, lead),
    ]:
        slab(a, b, y + h - t / 2, y + h + t / 2, v, v + 0.451, col)


def roof(a, b, y, rise, c=white, flat=False):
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
            rng.choice(["6d5044", "614a42", "68514b"]) if not flat else "777476",
        )
        if not flat:
            box((a + b) / 2, z(d), d, b - a, 0.029, 0.045, "4e3e39")
    if not flat:
        cornice(a, b, y, c)


def paving():
    # WGO 2716678. The footway is flush, edged in long pink-grey blocks.
    part("Footway")

    def kerb(u):
        return 1.17 + (u - 4.25) * (0.01276 if u < 4.25 else 0.069426)

    def wall_line(u):
        if u < 9.12:
            return 0.06
        if u < 30.23:
            return 0.07 + (u - 9.12) * 0.081
        if u < 34.59:
            return 1.78 + (u - 30.23) * 0.22248
        return 2.75 + (u - 34.59) * 0.108

    def tile(a, b, c, d, h, col):
        vertices = []
        for x, t in ((a, c), (a, d), (b, d), (b, c)):
            z = kerb(x) + t
            vertices.append((x, level(x, z) + h, z))
        face(vertices, col)

    for k in range(63):
        a = -11.68 + k * 0.81
        tile(a, a + 0.808, -0.115, 0.076, 0.031, rng.choice(["ae9990", "a4978e", "baaaa1"]))
    for j in range(11):
        for i in range(274):
            a = -11.68 + (i + 0.49 * (j % 2)) * 0.186
            z = -0.119 - j * 0.13
            if kerb(a) + z < wall_line(a) - 0.128:
                continue
            tile(
                a,
                a + 0.18,
                z - 0.125,
                z,
                0.023 + rng.uniform(-0.002, 0.002),
                rng.choice(["857e77", "908e89", "736f6d", "87867b", "827f74", "858789"]),
            )
    for u in (-3.81, 10.81, 17.254, 26.541):
        tile(u, u + 0.421, -0.135, 0.098, 0.039, iron)
        for k in range(11):
            a = u + 0.014 + k * 0.036
            tile(a, a + 0.019, -0.115, 0.082, 0.043, lead)


def ellipse(x, y, d, w, h, r, c):
    line([(x + w * cos(j * pi / 9), y + h * sin(j * pi / 9), d) for j in range(19)], r, c)


def arch(x, w, y, dy, depth, c, alternate=None, count=15):
    # A shallow segment with radial joints and a solid underside.
    for j in range(count):
        left, right = (j + 0.017) / count, (j + 0.979) / count

        def arc(t, outer):
            u = t * 2 - 1
            return (x + u * (w / 2 + 0.065 * outer), y + dy * (1 - u * u) + 0.176 * outer)

        pts = [(*arc(t, k), d) for d in (depth, -0.237) for t, k in ((left, 0), (right, 0), (right, 1), (left, 1))]
        add(
            pts,
            [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)],
            alternate if alternate and j % 2 else c,
        )


def lantern(x, y):
    part("Iron")
    box(x, y - 0.296, 0.074, 0.144, 0.51, 0.117, black)
    rod((x, y - 0.287, 0.067), (x, y - 0.287, 0.748), 0.026, black)
    for j in range(14):
        a, b = j * pi / 13, (j + 1) * pi / 13
        rod(
            (x, y - 0.282 - 0.17 * sin(a), 0.351 + 0.227 * cos(a)),
            (x, y - 0.282 - 0.17 * sin(b), 0.351 + 0.227 * cos(b)),
            0.015,
            iron,
            5,
        )
    for dx in [-1, 1]:
        for dz in [-1, 1]:
            rod(
                (x + dx * 0.127, y - 0.248, 0.731 + dz * 0.127),
                (x + dx * 0.211, y + 0.251, 0.731 + dz * 0.211),
                0.017,
                black,
            )
    pts = [
        (x + sx * r, y + t, 0.731 + sz * r)
        for r, t in ((0.128, -0.245), (0.207, 0.246), (0.049, 0.379))
        for sx, sz in ((-1, -1), (-1, 1), (1, 1), (1, -1))
    ]
    sides = [(j, j + 4, (j + 1) % 4 + 4, (j + 1) % 4) for j in range(4)]
    box(x, y - 0.257, 0.731, 0.271, 0.045, 0.271, iron)
    box(x, y + 0.244, 0.731, 0.47, 0.042, 0.47, black)
    add(pts[4:], sides, black)
    turned(x, y + 0.372, 0.731, [(0, 0.04), (0.081, 0.036), (0.107, 0.008)], iron)
    part("Led")
    add(pts[:8], sides, "ffdfae")


def bikes():
    part("Cycles")
    # Keep both model batches isolated while using the shared bicycle builder.
    saved = display_bicycle.vertices
    display_bicycle.vertices = mesh.vertices
    for u, d, yaw, colour in [
        (-7.93, 0.461, 0.031, "803b33"),
        (-7.79, 0.815, 0.139, "35485f"),
        (5.362, 0.928, 1.31, "354758"),
        (5.986, 0.994, 1.17, "28262c"),
        (6.622, 0.945, 1.393, "738776"),
        (7.199, 0.998, 1.41, "683736"),
        (7.778, 0.986, 1.264, "363940"),
    ]:
        with plane(u, d, yaw):
            display_bicycle.bicycle(0, level(u, d) + 0.022, colour, u in [-7.93, 5.986, 7.199], 0)
    display_bicycle.vertices = saved


def balcony(x, y):
    part("FineStone")
    box(x, y - 0.069, 0.412, 2.573, 0.157, 0.932, "726b64")
    for a in [-1, 1]:
        t = x + 1.052 * a
        box(t, y - 0.205, 0.333, 0.231, 0.151, 0.669, stone)
        line([(t, y - 0.577, 0.004), (t, y - 0.343, 0.281), (t, y - 0.303, 0.483)], 0.089, stone)
    part("Iron")
    for h in (0.05, 0.226, 0.721, 0.925):
        box(x, y + h, 0.846, 2.503, 0.028, 0.034, iron)
        for a in [-1, 1]:
            box(x + 1.236 * a, y + h, 0.412, 0.035, 0.034, 0.877, iron)
    for i in range(13):
        t = x - 1.239 + 0.2065 * i
        box(t, y + 0.457, 0.846, 0.021, 0.936, 0.022, black)
        if i % 2 == 1:
            for a in [-1, 1]:
                line(
                    [
                        (t, y + 0.142, 0.85),
                        (t + a * 0.148, y + 0.373, 0.85),
                        (t + a * 0.109, y + 0.593, 0.85),
                        (t, y + 0.803, 0.85),
                    ],
                    0.016,
                    iron,
                )
                ellipse(t + a * 0.077, y + 0.502, 0.853, 0.055, 0.089, 0.012, iron)
    for side in (-1, 1):
        for i in range(5):
            box(x + side * 1.229, y + 0.467, 0.059 + i * 0.159, 0.021, 0.935, 0.019, black)


def pair():
    # 10 and 8 meet at the central brick pier. The steps climb within
    # the reveals, up to doors set almost a metre behind the face.
    doors = [(2.184, 1.244, 0.385), (3.821, 1.255, 0.316)]
    windows = [(-0.539, 1.832), (6.738, 1.842)]
    openings = [(x, w, low, 3.664) for x, w, _ in doors] + [(x, w, 1.119, 3.664) for x, w in windows]
    upper = [(-0.539, 1.756), (2.188, 1.216), (3.821, 1.216), (6.738, 1.778)]
    part("Brick")
    wall(-2.87, 9.12, low, 4.264, sorted(openings), clay)
    for y, h, top in [(4.264, 2.343, 7.497), (7.497, 1.907, 10.524)]:
        holes = []
        for x, w in upper:
            base = y + (0.253 if y > 7 or w < 1.6 else 0.081)
            holes.append((x, w, base, base + h))
            window(x, w, base, h, black if x < 3 else "a99b87", 2, 0)
            part("Upper")
            box(x, base + h - 0.517, -0.058, w, 0.071, 0.097, black if x < 3 else warm)
            arch(x, w, base + h - 0.122, 0.126, 0.019, cream, "7b4235")
        part("Brick")
        wall(-2.87, 9.12, y, top, holes, clay)
        part("Upper")
        box(3.125, y - 0.171, 0.057, 11.98, 0.088, 0.127, "805644")
    for x, w, base in doors:
        part("FineStone")
        for a in [-1, 1]:
            box(x + a * (w + 0.084) / 2, 1.577, -0.407, 0.091, 4.094, 0.894, "716d69")
            box(x + a * (w + 0.152) / 2, 0.202, -0.053, 0.14, 1.042, 0.236, stone)
        arch(x, w, 3.527, 0.139, 0.016, cream, "6a4637")
        slab(x - w / 2, x + w / 2, 3.676, 3.841, -0.052, 0.904, lead)
        for i in range(3):
            slab(
                x - w / 2,
                x + w / 2,
                base - 0.728,
                base - 0.304 + 0.152 * i,
                0.086 - i * 0.266,
                0.31,
                ["78716d", "615958", "706765"][i],
            )
        part("Doors")
        box(x, 1.997, -0.819, w, 3.366, 0.152, "231d21")
        frame(x, w, base, 3.63, -0.717, black, 0.093)
        for y, h in [(base + 0.589, 0.639), (base + 1.614, 1.11)]:
            for a in [-1, 1]:
                t = x + a * 0.216
                frame(t, 0.36, y - h / 2, y + h / 2, -0.704, "3c3031", 0.034)
                box(t, y, -0.715, 0.277, h - 0.081, 0.087, "302426")
        box(x, base + 0.998, -0.631, 0.339, 0.067, 0.041, zinc)
        oval(x + 0.378, base + 1.096, -0.616, 0.048, 0.048, 0.071, brass)
        box(x, 3.248, -0.693, w - 0.132, 0.623, 0.037, "57504c")
        for j in range(7):
            t = x - 0.454 + j * 0.151
            line([(t, 2.957, -0.644), (t + 0.075, 3.243, -0.644), (t, 3.542, -0.644)], 0.016, iron)
        rod((x - w / 2 + 0.062, 0.993, 0.026), (x - w / 2 + 0.062, 1.445, -0.653), 0.023, zinc)
    for x, w in windows:
        window(x, w, 1.119, 2.545, black, 3, 0)
        box(x, 3.013, -0.054, w, 0.071, 0.112, black)
        arch(x, w, 3.506, 0.16, 0.024, cream, "7b4336")
        if x > 0:
            part("Slats")
            for j in range(51):
                box(x, 1.153 + j * 0.048, -0.011, w - 0.034, 0.043, 0.054, "515253")
    part("FineStone")
    for a, b in [(-2.87, 1.486), (4.531, 9.12)]:
        holes = [(-0.549, 1.03, 0.22, 0.632)] if a < 0 else []
        wall(a, b, low, 0.812, holes, lead, 0.065, 0.515)
        slab(a, b, 0.812, 0.899, 0.1, 0.325, stone)
        for j in range(2):
            for i in range(9):
                x = a + 0.347 + i * 0.452 + 0.219 * (j % 2)
                if x > b - 0.213 or a < 0 and abs(x + 0.549) < 0.737:
                    continue
                box(
                    x,
                    0.092 + j * 0.398,
                    0.069,
                    0.271,
                    0.271,
                    0.029,
                    rng.choice(["797167", "8d8071", "716c66"]),
                    pi / 4,
                )
    part("Iron")
    box(-0.549, 0.424, 0.078, 1.032, 0.408, 0.059, black)
    frame(-0.549, 1.06, 0.213, 0.637, 0.123, lead)
    box(-0.549, 0.407, 0.132, 0.985, 0.037, 0.106, zinc)
    for i in range(4):
        x = 0.601 + i * 0.204
        box(x, 1.588, 0.084, 0.2, 0.361, 0.153, "2c2a2a")
        box(x, 1.679, 0.164, 0.16, 0.021, 0.015, black)
        oval(x + 0.034, 1.56, 0.171, 0.011, 0.011, 0.009, zinc)
    # The pale curtained pane on the east side of the pair.
    part("Upper")
    for j in range(26):
        box(
            -1.372 + j * 0.066,
            1.825,
            -0.117,
            0.063,
            1.218 - 0.06 * cos(0.41 * j),
            0.023,
            "beb3a4" if j % 2 else "cec6b8",
        )
    for x, w in windows:
        balcony(x, 4.341)
    pipe(-2.746, 10.524)
    pipe(8.983, 10.524)
    roof(-2.87, 9.12, 10.524, 3.746, white)


def number_twelve():
    part("Brick")
    wall(
        -11.68,
        -2.87,
        low,
        3.856,
        [(-10.031, 2.628, low, 3.388), (-6.537, 3.141, 1.066, 3.388), (-3.945, 1.503, 0.313, 3.388)],
        "7b4839",
    )
    for x, w in [(-10.031, 2.628), (-6.537, 3.141), (-3.945, 1.503)]:
        part("Brick")
        arch(x, w, 3.227, 0.163, 0.018, "9d5238")
    part("FineStone")
    slab(-8.738, -4.763, low, 1.067, 0.053, 0.382, stone)
    part("Doors")
    box(-3.945, 1.836, -0.269, 1.493, 3.049, 0.109, black)
    slab(-4.711, -3.16, low, 0.327, 0.122, 0.429, lead)
    frame(-3.945, 1.49, 0.332, 3.342, -0.183, iron)
    box(-3.385, 1.819, -0.159, 0.31, 2.816, 0.034, "555154")
    slab(-11.36, -8.712, low, 3.437, -0.247, 0.111, "262327")
    for i in range(18):
        box(-11.285 + i * 0.149, 1.849, -0.079, 0.044, 2.998, 0.064, "383338")
    for i in range(5):
        box(-8.569, 1.391 + i * 0.198, 0.079, 0.327, 0.186, 0.139, black)
    window(-6.537, 3.141, 1.066, 2.303, black, 3, 0)
    box(-6.537, 2.921, -0.058, 3.142, 0.092, 0.146, black)
    for y in (3.856, 7.186):
        upper = [(x, 1.421, y + 0.317, y + 2.439) for x in (-10.074, -7.244, -4.174)]
        part("Brick")
        wall(-11.68, -2.87, y, y + 3.33, upper, "804b3b")
        for x, w, b, h in upper:
            window(x, w, b, h - b, iron, 1, 1)
    roof(-11.68, -2.87, 10.516, 2.384)


def portal(x, w, large):
    part("Doors")
    top = 3.172 if large else 2.996
    base = -0.36 if large else 0.017
    c = "203636"
    slab(x - w / 2, x + w / 2, low, top, -0.199, 0.204, c)
    for i in [-1, 1]:
        t = x + i * w * 0.245
        frame(t, w * 0.47, base + 0.101, top - 0.073, -0.166, "152727", 0.084)
        for y, h in ((base + 0.463, 0.435), (base + 1.058, 0.48), (base + 2.123, 1.426)):
            frame(t, w * 0.396, y - h / 2, y + h / 2, -0.141, "324443", 0.032)
    box(x, (base + top) / 2, -0.122, 0.086, top - base, 0.1, c)
    oval(x + 0.164, base + 0.962, -0.076, 0.079, 0.077, 0.098, brass)
    part("FineStone")
    for a in [-1, 1]:
        box(x + a * (w + 0.207) / 2, 1.66, 0.018, 0.208, 4.496, 0.187, stone)
        box(x + a * (w + 0.151) / 2, 1.731, 0.115, 0.077, 4.327, 0.101, "a09d97")
    if large:
        slab(x - w / 2, x + w / 2, low, -0.352, 0.109, 0.507, lead)
        box(x + w / 2 - 0.117, 0.785, 0.069, 0.154, 0.701, 0.103, "5c5b55")
    else:
        for i in range(3):
            slab(x - 1.071, x + 1.071, low, base - i * 0.127, 0.081 + 0.226 * i, 0.397, stone)
    part("Glass")
    box(x, 3.519, -0.189, w, 0.998, 0.084, "726b67")
    part("Iron")
    arch(x, w, 3.482, 0.509, 0.158, "9b928c")
    ellipse(x, top + 0.386, -0.094, w * 0.152, 0.286, 0.034, iron)
    for a in [-1, 1]:
        for j in range(3):
            ellipse(
                x + a * w * (0.186 + 0.119 * j),
                top + 0.279 - j * 0.04,
                -0.103,
                w * 0.074,
                0.186 - j * 0.032,
                0.018,
                iron,
            )
        line(
            [
                (x, top + 0.114, -0.065),
                (x + a * w * 0.211, top + 0.008, -0.064),
                (x + a * w * 0.416, top + 0.148, -0.064),
                (x + a * w / 2, top + 0.017, -0.064),
            ],
            0.03,
            c,
        )
    part("FineStone")
    for i in [-1, 1]:
        oval(x + i * 0.152, 4.032, 0.137, 0.164, 0.132, 0.093, "938b81")
    box(x, 4.047, 0.138, 0.222, 0.421, 0.206, "a39e97")


def eynatten():
    # 1760 elevation. Two windows, a stepped pedestrian door, three
    # windows, then the wider carriage arch against the west gable.
    span = 21.179
    bays = [1.525, 4.279, 7.049, 9.813, 12.531, 15.237, 18.901]
    holes = [(x, 1.612, 1.015, 3.831) for x in bays if x not in [7.049, 18.901]]
    portal(7.049, 1.774, False)
    portal(18.901, 3.167, True)
    part("FineStone")
    wall(0, span, low, 4.435, sorted(holes + [(7.049, 1.774, low, 4.014), (18.901, 3.167, low, 4.014)]), "938e8b")
    upper = [(x, 1.68 if i != 6 else 2.06, 4.961, 7.841) for i, x in enumerate(bays)]
    wall(0, span, 4.435, 8.589, upper, "a49c93")
    for x, w, b, h in holes + upper:
        window(x, w, b, h - b, "dbd8cb", 2, 0)
        part("Upper")
        box(x, h - 0.582, -0.041, w, 0.103, 0.119, chalk)
        for j in range(1, 5):
            box(x, b + j * (h - 0.578 - b) / 5, -0.029, w, 0.027, 0.063, chalk)
        for t in (-1, 1):
            box(x + w * 0.234 * t, (b + h - 0.618) / 2, -0.046, 0.028, h - b - 0.618, 0.066, chalk)
        ellipse(x, h - 0.301, -0.012, 0.261, 0.209, 0.029, chalk)
        for a in (-1, 1):
            box(x + a * 0.471, h - 0.316, -0.032, 0.034, 0.513, 0.064, chalk)
            box(x + a * (w - 0.557) * 0.25 + a * 0.26, h - 0.316, -0.028, (w - 0.557) * 0.5, 0.034, 0.061, chalk)
        part("FineStone")
        arch(x, w + 0.104, h - 0.117, 0.132, 0.113, "b1aaa0")
        for a in (-1, 1):
            box(x + a * (w + 0.102) / 2, (b + h) / 2, 0.057, 0.118, h - b + 0.113, 0.124, "aba59f")
        if b < 2:
            box(x, 0.471, 0.014, w, 0.447, 0.088, "8c8580")
            for j in [-1, 1]:
                box(x, 0.465 + j * 0.218, 0.071, w, 0.056, 0.055, "a59f9a")
                oval(x + j * w * 0.5, 0.48, 0.042, 0.121, 0.203, 0.073, "9b938d")
            oval(x, -0.027, 0.058, 0.133, 0.132, 0.034, "3b3739")
    for x in (0.249, 2.911, 5.668, 8.437, 11.169, 13.881, 16.613, 21.003):
        part("FineStone")
        box(x, 4.137, 0.053, 0.379, 8.586, 0.164, "a09991")
        for j in range(19):
            y = 0.967 + j * 0.391
            box(x, y, 0.131, 0.483, 0.363, 0.071, rng.choice(["a29a94", "9b9490", "aaa199"]))
        box(x, 2.587, 0.136, 0.268, 3.196, 0.118, "a29a91")
        box(x, 4.024, 0.224, 0.37, 0.277, 0.112, "aea89e")
        for sign_x in [-1, 1]:
            line(
                [
                    (x, 0.796, 0.189),
                    (x + 0.114 * sign_x, 0.54, 0.189),
                    (x + 0.167 * sign_x, 0.362, 0.189),
                    (x + 0.126 * sign_x, 0.25, 0.189),
                ],
                0.023,
                "afa498",
            )
    for a, b in [(0, 6.102), (7.996, 17.245)]:
        slab(a, b, 0.846, 1.023, 0.203, 0.421, "b0aaa3")
        slab(a, b, 0.779, 0.854, 0.144, 0.358, "a59e95")
    for h, t, d in [(4.451, 0.174, 0.198), (4.57, 0.087, 0.257), (4.342, 0.091, 0.13), (8.031, 0.137, 0.17)]:
        slab(0, span, h, h + t, d, d + 0.211, "a59f99")
    for x in (0.311, 2.897, 5.708, 8.411, 11.14, 13.842, 16.593, 20.911):
        box(x, 8.286, 0.141, 0.233, 0.333, 0.261, "b0a599")
        oval(x, 8.211, 0.246, 0.115, 0.104, 0.096, "aba49e")
    part("Iron")
    box(18.901, 4.623, 0.337, 3.075, 0.141, 0.812, "8c8787")
    for h in [4.749, 5.457, 5.574]:
        box(18.901, h, 0.672, 2.979, 0.035, 0.038, black)
    for j in range(17):
        x = 17.451 + j * 0.181
        box(x, 5.149, 0.672, 0.021, 0.847, 0.027, black)
        if j % 2 == 1:
            ellipse(x, 5.123, 0.673, 0.124, 0.258, 0.019, iron)
    for x in [17.451, 20.351]:
        for j in range(5):
            box(x, 5.148, j * 0.136, 0.024, 0.848, 0.023, iron)
        box(x, 5.577, 0.34, 0.041, 0.039, 0.693, iron)
    roof(0, span, 8.589, 3.743, "999591")
    for x in (4.28, 15.241):
        part("FineStone")
        box(x, 10.278, -1.839, 1.482, 1.862, 1.757, "b4aea7")
        box(x, 11.213, -1.871, 1.732, 0.143, 2.128, "dad6ca")
        with plane(x, -0.828):
            window(0, 1.133, 9.723, 1.193, chalk, 2, 1)
    pipe(0.081, 8.589)
    lantern(0.392, 3.412)
    lantern(20.993, 3.474)


paving()
with plane(0, 0.067):
    number_twelve()
    pair()
bikes()
export("TerEycken")


def pastry(x, y, d, w, h):
    # Twisted dough on the hanging board and the window notice.
    for i in range(19):
        for a in (-1, 1):
            u = x + a * 0.115 * w * sin(i * 0.88)
            oval(
                u,
                y + h * (i / 19 - 0.471),
                d + 0.007 * (1 + a * cos(i * 0.88)),
                0.363 * w,
                h * 0.055,
                0.013,
                ("df873e" if a == 1 else "cf7136"),
                7,
            )


def blade():
    part("Sign")
    with plane(1.926, 0.628, pi / 2):
        box(0, 3.201, 0, 0.722, 2.079, 0.062, "291e22")
        for y in (2.158, 4.254):
            box(0.051, y, 0, 0.963, 0.036, 0.048, black)
        for a in (-1, 1):
            with plane(0, 0.033 * a, 0 if a == 1 else pi):
                sign("Ma Hua", 0, 4.072, 0.009, 0.533, 0.142, "ef9973")
                pastry(-0.131, 3.199, 0.013, 0.224, 1.334)
                for j in range(7):
                    y = 3.786 - j * 0.198
                    oval(0.144, y, 0.012, 0.09, 0.09, 0.009, chalk, 9)
                    oval(
                        0.144,
                        y,
                        0.021,
                        0.063,
                        0.063,
                        0.012,
                        rng.choice(["957341", "c89368", "a1aa63", "805036"]),
                        7,
                    )
                    for i in range(6):
                        t = i * pi / 3
                        oval(
                            0.144 + 0.04 * sin(t),
                            y + 0.04 * cos(t),
                            0.037,
                            0.013,
                            0.014,
                            0.007,
                            rng.choice(["e0b955", "779035", "ae5034", "efe1b5"]),
                            5,
                        )
                sign("Chinese Street Food", 0, 2.261, 0.008, 0.603, 0.049, cream)
                # Four simplified characters drawn as strokes, shared
                # on both faces. Tiny text beneath the pastries is omitted.
                mahua(-0.217, 2.416, 0.009, 0.12, "ea967e")


def mahua(x, y, d, h, c):
    words = [
        ["50 62", "18 22 92", "42 87", "23 94", "34 68", "74 28", "27 54 89", "55 59", "75 98"],
        ["02 92", "31 33", "71 73", "44 17", "36 39", "64 68 98 97", "55 85"],
        ["50 58 38", "34 16", "74 96"],
        ["29 22 82 84 24", "26 96", "56 47 77", "76 97", "58 59", "28 88", "19 99"],
    ]
    for j, char in enumerate(words):
        for path in char:
            line(
                [
                    (x + h * (j * 1.193 + int(p[0]) / 10 - 0.45), y + h * (0.5 - int(p[1]) / 10), d)
                    for p in path.split()
                ],
                h * 0.04,
                c,
            )


def menu():
    part("Menu")
    for u in (-1.461, -0.848, -0.251):
        box(u, 0.629, -0.267, 0.237, 0.024, 0.185, iron)
        box(u, 0.718, -0.273, 0.043, 0.194, 0.033, zinc)
    x = -0.848
    box(x, 1.081, -0.248, 0.537, 0.596, 0.059, "e7dfc9")
    sign("Ma Hua", x, 1.292, -0.211, 0.376, 0.074, "462f31")
    pastry(x - 0.199, 1.009, -0.205, 0.072, 0.347)
    mahua(x - 0.066, 1.166, -0.209, 0.067, "9f4338")
    for j in range(6):
        y = 1.073 - j * 0.046
        box(x + 0.029, y, -0.211, rng.uniform(0.193, 0.24), 0.012, 0.009, iron)
        box(x + 0.176, y, -0.209, 0.033, 0.011, 0.009, "a93c30")
    for x in (-1.461, -0.251):
        box(x, 0.931, -0.26, 0.445, 0.311, 0.044, "eae7d9")
        for j in range(3):
            for i in range(3):
                u = x + 0.124 * (j - 1)
                y = 0.94 + (i - 1) * 0.081
                oval(u, y, -0.232, 0.044, 0.031, 0.009, rng.choice(["907947", "c98352", "82614e", "a8996b"]), 7)
                box(u, y - 0.033, -0.223, 0.071, 0.006, 0.008, iron)


def tea_room():
    part("Doors")
    # Open black door, a matching fixed service panel and a tiled passage.
    slab(0.662, 1.941, low, -0.401, 0.144, 0.826, lead)
    frame(1.301, 1.254, -0.4, 1.983, -0.177, black, 0.084)
    box(1.724, 0.801, -0.181, 0.396, 2.369, 0.098, "262629")
    for h in (0.271, 0.609):
        box(1.713, h, -0.126, 0.369, 0.084, 0.048, "141318")
        box(1.718, h, -0.101, 0.258, 0.019, 0.012, "b8b2a1")
    with plane(0.721, -0.2, 1.449):
        frame(0.413, 0.829, -0.398, 1.927, 0, black, 0.093)
        box(0.411, 0.787, 0, 0.687, 2.141, 0.053, "414241")
        box(0.652, 0.717, 0.102, 0.049, 0.221, 0.106, zinc)
    for x in (0.732, 1.482):
        box(x, 0.698, -0.547, 0.097, 2.209, 0.033, "b32b19")
        for i in range(7):
            box(x, 0.134 + 0.204 * i, -0.525, 0.067, 0.067, 0.013, "ecd590", pi / 4)
    part("Room")
    for x in [-2.008, 1.962]:
        box(x, 1.15, -2.576, 0.193, 3.668, 5.121, "a89478")
    slab(-2.082, 1.992, -0.52, 2.827, -4.978, 0.131, "655345")
    slab(-2.08, 1.997, 2.685, 2.802, -0.106, 5.044, "bcab90")
    for j in range(11):
        for k in range(13):
            box(
                -1.765 + 0.371 * j,
                -0.461,
                -0.421 - k * 0.369,
                0.367,
                0.117,
                0.365,
                "c7b49c" if (k + j) % 2 else "cdb697",
            )
    for y in [0.571, 1.257, 1.97]:
        box(-0.146, y, -4.695, 3.372, 0.064, 0.412, wood)
        for k in range(11):
            turned(
                -1.573 + k * 0.292,
                y + 0.032,
                -4.653,
                [(0, 0.077), (0.177, 0.077), (0.214, 0.047), (0.243, 0.042)],
                rng.choice([white, clay, cream, iron]),
                7,
            )
    for d in (-1.121, -2.879):
        box(-1.173, 0.392, d, 0.893, 0.084, 0.691, lightwood)
        box(-1.173, -0.014, d, 0.107, 0.82, 0.133, iron)
        for i in [-1, 1]:
            turned(
                -1.173 + i * 0.584,
                -0.393,
                d,
                [(0, 0.147), (0.327, 0.109), (0.389, 0.181), (0.452, 0.181)],
                "8f583d",
                8,
            )
            turned(-1.173 + i * 0.244, 0.434, d, [(0, 0.08), (0.092, 0.123), (0.113, 0.12)], chalk, 8)
        rod((-0.863, 2.657, d), (-0.863, 2.213, d), 0.014, black)
        part("Led")
        oval(-0.863, 2.212, d, 0.183, 0.199, 0.183, "ffc988")
        part("Room")
    part("Frames")
    frame(-0.821, 1.937, 0.578, 2.887, -0.162, black, 0.071)
    box(-0.821, 2.086, -0.126, 1.902, 0.074, 0.124, black)
    slab(-1.86, 0.221, 0.48, 0.619, -0.065, 0.461, stone)
    screen(-0.821, 1.859, 0.578, 2.878, -0.132)
    menu()


def ma_hua():
    a, b = -2.107, 2.361
    part("Brick")
    fronts = [(-0.821, 1.937, 0.578, 2.887), (1.301, 1.259, low, 1.983)]
    upper = [(-1.147, 1.265), (1.135, 1.248)]
    wall(a, b, low, 3.172, fronts, "994f39", t=0.224)
    for y, h, top in [(3.172, 1.598, 5.54), (5.54, 1.017, 7.166)]:
        holes = [(x, w, y + 0.258, y + 0.258 + h) for x, w in upper]
        part("Brick")
        wall(a, b, y, top, holes, "a56148")
        for x, w, base, end in holes:
            window(x, w, base, end - base, iron, 2, 0)
            part("FineStone")
            box(x, base - 0.077, 0.016, w + 0.147, 0.149, 0.153, cream)
            box(x, end + 0.061, 0.012, w + 0.15, 0.128, 0.145, "bbad92")
            for side in (-1, 1):
                for i in range(3):
                    box(
                        x + side * (w + 0.136) / 2,
                        base + 0.199 + i * h * 0.343,
                        0.008,
                        0.14,
                        0.132,
                        0.066,
                        "b49673",
                    )
    part("Lime")
    wall(a, b, low, 0.542, [(1.301, 1.259, low, 0.542)], "dbc99f", 0.055, 0.277)
    part("FineStone")
    for x, w, y0, y1 in fronts:
        box(x, y1 + 0.087, 0.025, w + 0.277, 0.184, 0.128, "bca886")
        for sign_x in (-1, 1):
            box(x + sign_x * (w + 0.138) / 2, (y0 + y1) / 2, -0.067, 0.142, y1 - y0, 0.232, "c1a982")
            for i in range(4):
                box(x + sign_x * (w + 0.152) / 2, y1 - 0.381 - i * 0.427, 0.057, 0.168, 0.017, 0.012, "907656")
    for m, n in [(a, 0.673), (1.931, b)]:
        slab(m, n, 0.539, 0.613, 0.132, 0.42, "948d85")
    for t in (1.016, 1.686, 2.553, 3.055, 5.319, 6.927):
        spans = fronts if t < 2.991 else []
        wall(a, b, t, t + 0.096, [p for p in spans if p[3] > t], "ceb791", 0.018, 0.036)
    part("Iron")
    line([(2.229, 6.65, 0.064), (2.229, 2.199, 0.064), (2.02, 2.036, 0.064)], 0.03, lead)
    for y in (2.546, 5.254):
        box(2.222, y, 0.067, 0.126, 0.041, 0.117, iron)
    for y in (2.341, 5.209):
        rod((0.29, y, 0.048), (0.29, y + 0.277, 0.048), 0.022, black)
        box(0.29, y + 0.151, 0.042, 0.111, 0.067, 0.039, iron)
    roof(a, b, 7.166, 1.864, "795239")
    blade()
    tea_room()


def next_door():
    part("Brick")
    navy = "222834"
    wall(0, 4.847, low, 3.106, [(1.081, 1.308, 0.29, 2.871), (3.779, 1.333, low, 2.823)], "8d5442")
    window(1.081, 1.308, 0.29, 2.581, navy, 2, 0)
    box(1.081, 2.099, -0.059, 1.301, 0.084, 0.138, navy)
    part("Doors")
    box(3.779, 1.123, -0.193, 1.331, 3.41, 0.148, navy)
    frame(3.779, 1.358, -0.461, 2.811, -0.126, navy)
    slab(3.087, 4.478, low, -0.447, 0.127, 0.464, lead)
    for i in range(8):
        box(4.012, 2.208 + 0.054 * i, -0.09, 0.437, 0.028, 0.125, lead)
    box(3.782, 1.371, -0.081, 1.043, 0.532, 0.076, "4d4641")
    for i in range(4):
        box(3.433 + i * 0.236, 1.371, -0.046, 0.048, 0.525, 0.068, navy)
    for y in [3.106, 6.264]:
        part("Brick")
        wall(0, 4.847, y, y + 3.156, [(x, 1.295, y + 0.46, y + 2.617) for x in (1.171, 3.608)], "955340")
        for x in (1.171, 3.608):
            window(x, 1.295, y + 0.46, 2.157, navy, 2, 1)
    roof(0, 4.847, 9.42, 2.817, black)
    part("Utility")
    box(0.106, -0.023, 0.211, 0.357, 1.107, 0.369, "b8b5ae")
    box(0.106, 0.513, 0.211, 0.377, 0.043, 0.402, "cbc6bc")
    box(0.106, 0.029, 0.404, 0.302, 0.799, 0.034, "b0aaa3")
    box(0.096, 0.35, 0.426, 0.11, 0.027, 0.016, "903c31")


with plane(9.12, 0.071, -0.08083):
    eynatten()
with plane(32.301679, 2.165367, -0.2144):
    with plane(0, 0.074):
        ma_hua()
with plane(34.59, 2.75, -0.10747):
    next_door()
export("MaHua", (-32.301679, 0.539996, -2.165367), 0.2144)
