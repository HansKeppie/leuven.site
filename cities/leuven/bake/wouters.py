"""Albert Woutersstraat 13B, Wilsele.

blender -b --factory-startup --python cities/leuven/bake/wouters.py

X runs south along the footway, D west to the road and Y up.
Draw the building 1.285 m above the local datum, facing obliquely
out of the court. Use the actual terrain at the rim of the site.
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
from blender_mesh import add, box, rod, sign, turned

rng = Random(224)
black, zinc, chalk, warm, stone = "1b1a20", "999b9b", "eeeae0", "ded1bc", "898580"
court = 1.285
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
    u = max(0, min((x + 20) / 2, len(levels[0]) - 1.00001))
    v = max(0, min((d + 18) / 2, len(levels) - 1.00001))
    a, b = int(u), int(v)

    def row(j):
        return levels[j][a] * (a + 1 - u) + levels[j][a + 1] * (u - a)

    return (row(b) * (b + 1 - v) + row(b + 1) * (v - b)) * 0.001


# Terrain in millimetres from (-20, -18), 2 m between samples.
# fmt: off
levels = [
    [-994, -956, -917, -879, -841, -802, -764, -726, -687, -649, -611, -576, -545, -514, -483, -444, -405, -367, -328, -290, -251, -227],
    [-923, -884, -846, -808, -769, -731, -693, -654, -616, -578, -540, -501, -463, -427, -396, -360, -322, -283, -255, -234, -213, -192],
    [-851, -813, -775, -736, -698, -660, -622, -583, -545, -507, -468, -430, -392, -353, -315, -283, -262, -241, -220, -199, -178, -157],
    [-780, -742, -703, -665, -627, -589, -550, -512, -474, -435, -397, -359, -321, -287, -253, -246, -227, -206, -185, -164, -143, -122],
    [-709, -671, -632, -594, -556, -517, -479, -441, -402, -364, -330, -296, -261, -227, -202, -203, -192, -171, -150, -129, -108, -87],
    [-638, -599, -561, -523, -484, -446, -408, -373, -338, -304, -270, -236, -201, -167, -159, -160, -157, -136, -115, -94, -73, -52],
    [-566, -528, -490, -451, -415, -381, -347, -313, -278, -244, -210, -176, -141, -114, -116, -117, -119, -101, -80, -59, -38, -17],
    [-495, -458, -424, -390, -355, -321, -287, -253, -218, -184, -150, -116, -81, -71, -73, -74, -76, -66, -45, -24, -3, 18],
    [-432, -398, -364, -330, -295, -261, -227, -193, -158, -124, -90, -56, -26, -28, -30, -31, -33, -31, -10, 11, 32, 53],
    [-372, -338, -304, -270, -235, -201, -167, -133, -98, -64, -30, 4, 17, 15, 13, 12, 10, 9, 25, 46, 67, 88],
    [-313, -278, -244, -210, -176, -141, -107, -73, -39, -4, 30, 61, 60, 58, 57, 55, 53, 52, 59, 81, 102, 123],
    [-253, -218, -184, -150, -116, -81, -47, -13, 21, 56, 90, 104, 103, 101, 100, 98, 96, 95, 94, 115, 137, 158],
    [-193, -158, -124, -90, -56, -21, 13, 47, 81, 116, 149, 147, 146, 144, 143, 141, 140, 138, 136, 150, 171, 192],
    [-133, -98, -64, -30, 4, 39, 73, 107, 141, 176, 192, 190, 189, 187, 186, 184, 183, 181, 179, 185, 206, 227],
    [-73, -38, -4, 30, 64, 99, 133, 167, 201, 236, 235, 233, 232, 230, 229, 227, 226, 224, 223, 221, 241, 262],
    [-13, 22, 56, 90, 124, 159, 193, 227, 261, 280, 278, 276, 275, 273, 272, 270, 269, 267, 266, 264, 276, 301],
]
# fmt: on
brick, iron, trim = "d4c393", "373941", "72797b"
blue, green, yellow = "196ba1", "07965c", "ffd738"
white = "f9f8f6"


def grade(u, d, garage=False):
    # Also used for the player's feet. See wilseleLevel in shared/fittedFronts.
    factor = min(1, (8.2 - d) / 6.6) if garage else min(1, (8.2 - d) / 4.3, (20 - u) / 12, (d + 9) / 5)
    y = level(u, d)
    return y + max(0, factor) * ((-1.06 if garage else court) - y)


@contextmanager
def edge(p, q):
    u, d = p
    v, e = q
    with plane(u, d, atan2(d - e, v - u)):
        yield hypot(v - u, e - d)


def badge(x, y, d, w):
    # Three tapered leaves above the name.
    for j, c in enumerate([yellow, "abc945", green]):
        y0 = y + (j - 1) * w * 0.199
        for i in range(13):

            def ribbon(t, side):
                return x + w * (t - 0.5), y0 + w * (0.23 * t * t - 0.078 + side * (0.172 - 0.139 * t)), d

            a, b = i / 13, (i + 1) / 13
            face([ribbon(a, 0), ribbon(b, 0), ribbon(b, 1), ribbon(a, 1)], c)


def logo(x, y, d, w):
    badge(x, y + 0.107 * w, d, w * 0.42)
    sign("crelan", x, y - 0.21 * w, d, w, 0.225 * w, iron)


def knob(x, lo, hi, d):
    for y in [lo + 0.041, hi - 0.041]:
        rod((x, y, d), (x, y, d + 0.124), 0.017, trim)
    rod((x, lo, d + 0.124), (x, hi, d + 0.124), 0.022, "adb4b5", 12)


def leaflet(d):
    part("Sign")
    box(0, 1.203, d, 0.899, 2.073, 0.022, white)
    logo(0, 1.58, d + 0.014, 0.721)
    for i, c in enumerate([yellow, "abd437", green]):
        for j in range(16):

            def p(t, bottom=False):
                h = 0.174 if bottom else 0.481 + 0.17 * (2 - i) + 0.284 * t * t
                return (t - 0.5) * 0.892, h, d + 0.015 + 0.001 * i

            a, b = j / 16, (j + 1) / 16
            face([p(a, True), p(b, True), p(b), p(a)], c)


def entrance():
    # Build behind the panes as well. The left poster faces the road
    # while the central double frame holds a single opening leaf.
    part("Inside")
    box(-1.047, 1.209, -2.841, 3.98, 2.621, 0.13, "403e36")
    box(-1.112, 2.386, -1.34, 2.844, 0.123, 2.459, "999287")
    box(-1.09, 0.009, -1.39, 3.267, 0.047, 3.311, "a8a095")
    for u in [-2.646, 0.334]:
        box(u, 1.117, -1.612, 0.13, 2.348, 2.414, "716857")
    box(-0.526, 0.823, -1.721, 1.749, 0.079, 0.646, "decfb2")
    box(-0.435, 0.415, -1.724, 1.411, 0.781, 0.499, "807051")
    box(-0.883, 1.07, -1.667, 0.47, 0.309, 0.073, iron)
    rod((-0.883, 0.843, -1.667), (-0.883, 1.07, -1.667), 0.023, black)
    for x in [-1.643, -0.103]:
        box(x, 0.491, -0.88, 0.512, 0.073, 0.513, green)
        box(x, 0.741, -0.663, 0.512, 0.433, 0.061, "4e875c")
        for u in [x - 0.202, x + 0.202]:
            for d in [-0.694, -1.076]:
                rod((u, 0.04, d), (u, 0.513, d), 0.014, iron)
    part("Led")
    for u in [-1.81, -0.32]:
        box(u, 2.315, -1.921, 0.532, 0.022, 0.319, "efdfa9")
    front = [(-2.51, -0.30), (-1.60, 0.29), (-0.55, 0.29), (0.32, -0.31)]
    for i, (p, q) in enumerate(pairwise(front)):
        with edge(p, q) as w:
            with plane(0.5 * w, 0):
                screen(0, w, 0.039, 2.339, -0.024, "748e8f")
                part("Doors")
                frame(0, w + 0.011, 0.019, 2.37, 0, trim)
                box(0, 0.098, 0.007, w, 0.131, 0.086, iron)
                box(0, 2.374, -0.033, w + 0.061, 0.078, 0.271, "585e5f")
                if i == 0:
                    leaflet(-0.081)
                if i == 1:
                    frame(0, w - 0.114, 0.061, 2.311, 0.008, iron, 0.049)
                    knob(-0.371, 0.72, 1.606, 0.031)
                    box(-0.379, 1.026, 0.061, 0.084, 0.162, 0.062, trim)
                    part("Sign")
                    for y, h, c in [(1.531, 0.319, white), (1.205, 0.139, green)]:
                        box(0.063, y, -0.004, 0.321, h, 0.012, c)
                    sign("D&D Wilsele", 0.063, 1.633, 0.004, 0.232, 0.029, iron)
                    for j in range(5):
                        box(0.063, 1.562 - j * 0.031, 0.004, 0.224 if j < 4 else 0.179, 0.008, 0.003, trim)
                    sign("crelan", 0.063, 1.209, 0.004, 0.243, 0.058, white)
    part("Inside")
    box(-0.046, 1.569, -2.681, 0.457, 0.793, 0.048, "e4d8ac")
    logo(-0.046, 1.634, -2.652, 0.362)
    box(-0.046, 1.342, -2.641, 0.431, 0.073, 0.013, green)
    part("Stone")
    slab(-1.661, -0.495, 0.009, 0.071, 0.491, 0.261, "757576")
    # The GRB survey resolves the upper masonry as a round return,
    # even though there are only three planar pieces of glass.
    points = [
        (-2.51, -0.3),
        (-2.32, -0.10),
        (-2.09, 0.07),
        (-1.82, 0.22),
        (-1.52, 0.32),
        (-1.2, 0.36),
        (-0.88, 0.35),
        (-0.57, 0.29),
        (-0.28, 0.17),
        (-0.02, 0.01),
        (0.32, -0.31),
    ]
    for p, q in pairwise(points):
        cap(p, q, 2.369)
        part("Frames")
        rod((p[0], attic(sum(p)), p[1]), (q[0], attic(sum(q)), q[1]), 0.052, trim)
        with edge(p, q) as w:
            slab(-0.017, w + 0.017, 2.359, 2.411, 0.026, 0.329, trim)
    part("Sign")
    box(-1.08, 2.816, 0.406, 0.594, 0.59, 0.109, white)
    logo(-1.08, 2.821, 0.465, 0.465)
    with edge((0.32, -0.31), (2.12, -2.14)) as w:
        part("Lime")
        wall(0, w, -0.098, 2.603, [(1.968, 0.921, 0, 2.234)], brick)
        part("Lime")
        slab(0, w, 2.597, 3.073, -0.044, 0.28, brick)
        part("Doors")
        frame(1.968, 0.92, 0.026, 2.219, -0.08, iron)
        box(1.968, 1.097, -0.162, 0.931, 2.193, 0.064, "282930")
        knob(1.713, 0.88, 1.275, -0.116)
        part("Sign")
        box(w / 2, 2.658, 0.065, w + 0.028, 0.549, 0.165, white)
        badge(0.443, 2.618, 0.153, 0.415)
        sign("crelan", 1.506, 2.663, 0.154, 1.543, 0.323, iron)
        # Broker's projecting check mark.
        box(0.114, 2.652, 0.409, 0.078, 0.598, 0.598, "235299")
        for yaw in [-pi / 2, pi / 2]:
            with plane(0.114, 0.409, yaw):
                line([(-0.207, 2.668, 0.054), (-0.062, 2.486, 0.054), (0.195, 2.833, 0.054)], 0.036, white)
                box(0, 2.397, 0.051, 0.591, 0.05, 0.024, "e94e35")
    with edge((2.12, -2.14), (2.93, -1.4)) as w:
        part("Lime")
        face([(0, -0.55, 0), (w, -0.55, 0), (w, 2.048, 0), (0, 3.13, 0)], brick)


def attic(s):
    if s < -10.8:
        return 7.882 + (10.8 + s) * 0.342
    return 5.57 + (-4 - s) * (0.34 if s < -4 else 0.619)


def cap(p, q, y, c=brick):
    part("Lime")
    a, b = sum(p), sum(q)
    steps = [0] + sorted((s - a) / (b - a) for s in [-10.8, -4] if min(a, b) < s < max(a, b)) + [1]
    with edge(p, q) as w:
        for i, j in pairwise(steps):

            def top(k):
                return k * w, attic(a + k * (b - a)) + 0.009, 0

            face([(i * w, y, 0), (j * w, y, 0), top(j), top(i)], c)


def window(x, w, lo, hi):
    part("Glass")
    box(x, (lo + hi) / 2, -0.141, w, hi - lo, 0.039, "587185")
    part("Frames")
    frame(x, w, lo, hi, -0.086, iron)
    box(x, lo, -0.078, w + 0.056, 0.057, 0.257, "94978e")


def left_wing():
    # The V-shaped opening wraps around the fold in the front wall.
    planes = [(-10.54, 2.19), (-9.02, 0.66), (-5.81, 0.64)]
    for i, (p, q) in enumerate(pairwise(planes)):
        with edge(p, q) as w:
            part("Lime")
            if i == 0:
                slab(0, w - 0.801, -0.63, 2.244, 0, 0.209, brick)
                lo, hi = w - 0.801, w
            else:
                wall(0.95, w, -0.63, 2.244, [(1.971, 0.74, 0.087, 2.218)], brick, t=0.201)
                window(1.971, 0.74, 0.087, 2.218)
                lo, hi = 0, 0.95
            lower = (1.017, 0.328) if i == 0 else (0.328, 1.017)
            part("Lime")
            face([(lo, -0.61, 0), (hi, -0.61, 0), (hi, lower[1], 0), (lo, lower[0], 0)], brick)
            part("Glass")
            face(
                [(lo, lower[0], -0.064), (hi, lower[1], -0.064), (hi, 2.22, -0.064), (lo, 2.22, -0.064)], "435360"
            )
            part("Frames")
            line(
                [
                    (lo, 2.21, -0.031),
                    (lo, lower[0], -0.031),
                    (hi, lower[1], -0.031),
                    (hi, 2.21, -0.031),
                    (lo, 2.21, -0.031),
                ],
                0.038,
                iron,
            )
            part("Lime")
            holes = (
                [(1.23, 0.624, 3.19, 4.683)]
                if i == 0
                else [(0.62, 0.468, 3.19, 4.683), (1.813, 0.786, 3.19, 4.683)]
            )
            wall(0, w, 2.223, 4.704, holes, brick, t=0.195)
            for args in holes:
                window(*args)
        cap(p, q, 4.702)
    p, q = (-5.81, 0.64), (-3.74, -1.42)
    with edge(p, q) as w:
        part("Lime")
        wall(0, w, -0.482, 3.496, [(1.448, 1.979, 0.035, 2.343)], brick, t=0.257)
        for k in range(35):
            box(0.099, 0.083 + k * 0.164, 0.031, 0.18, 0.072, 0.118, "c5b689")
        part("Doors")
        box(1.448, 1.189, -0.335, 2.059, 2.368, 0.193, "292a30")
        frame(1.448, 1.994, 0.05, 2.355, -0.182, iron)
        for u in [0.957, 1.946]:
            frame(u, 0.948, 0.075, 2.308, -0.144, black)
            knob(u + (0.32 if u < 1 else -0.32), 0.799, 1.247, -0.102)
        box(0.318, 1.536, 0.035, 0.177, 0.129, 0.047, iron)
        sign("13B", 0.318, 1.536, 0.061, 0.142, 0.078, white)
        box(1.44, 0.05, 0.016, 2.082, 0.071, 0.419, stone)
        part("Glass")
        triangle = [(0.434, 4.591, 0.005), (1.451, 3.553, 0.005), (2.492, 4.591, 0.005)]
        face(triangle, "516375")
        part("Frames")
        line(triangle + triangle[:1], 0.049, iron)
    cap(p, q, 3.495)
    p, q = (-3.74, -1.42), (-2.51, -0.3)
    with edge(p, q) as w:
        part("Lime")
        wall(0, w, -0.31, 4.53, [(0.664, 0.771, 3.17, 4.481)], brick)
        window(0.664, 0.771, 3.17, 4.481)
    cap(p, q, 4.53)
    part("FineStone")
    for x, d in [(-5.351, 1.204), (-3.297, -0.849)]:
        box(x, 0.24, d, 0.313, 0.44, 0.313, stone)
        mesh.oval(x, 0.593, d, 0.165, 0.161, 0.165, "ddd3b1")


rear = [
    (6.51, -5.03),
    (2.95, -8.55),
    (2.92, -12.83),
    (-5.93, -12.77),
    (-9.49, -16.28),
    (-12.72, -13),
    (-12.01, -12.3),
    (-16.05, -8.27),
    (-13.86, -6.12),
    (-14.49, -5.48),
    (-15.48, -5.47),
    (-15.48, -4.48),
    (-16.38, -3.57),
]


def balcony():
    p, q = (-16.38, -3.57), (-10.54, 2.19)
    with edge(p, q) as w:
        part("Lime")
        wall(0, w, -0.076, 4.533, [(4.089, 3.669, 0, 4.531)], "c7ba99")
        part("Glass")
        for lo, hi in [(0.098, 2.433), (2.816, 4.551)]:
            for j in range(5):
                x = 2.2545 + 0.7338 * (j + 0.5)
                box(x, (lo + hi) / 2, 0.431, 0.735, hi - lo, 0.077, "465966")
                frame(x, 0.741, lo, hi, 0.479, iron, 0.043)
            for x in [2.251, 5.934]:
                face([(x, lo, -0.063), (x, lo, 0.476), (x, hi, 0.476), (x, hi, -0.063)], "4c6173")
            part("Frames")
            for x in [2.251, 5.934]:
                rod((x, lo, 0.507), (x, hi, 0.507), 0.044, iron)
            face(
                [(2.214, hi, 0.53), (5.971, hi, 0.53), (5.971, hi + 0.391, -0.012), (2.214, hi + 0.391, -0.012)],
                "6c7d80",
            )
            for j in range(6):
                x = 2.245 + j * 0.743
                rod((x, hi, 0.528), (x, hi + 0.388, -0.016), 0.021, iron)
            part("Glass")
        part("Frames")
        box(4.09, 0.018, 0.25, 3.71, 0.211, 0.544, trim)
        box(4.09, 2.649, 0.211, 3.71, 0.416, 0.368, iron)
        part("Frames")
        face([(4.55, 7.043, 0.061), (w, 7.043, 0.061), (6.462, 7.885, 0.061)], iron)
        # Upper guard folded round the glass. Lower guard follows
        # the edge of the projecting drive canopy.
        lo, start, end, d = 2.798, 2.123, 6.044, 0.891
        railing(start, end, lo, d)
        for x in [start, end]:
            for y in [lo + 0.11, lo + 0.364, lo + 0.614, lo + 0.867]:
                rod((x, y, 0), (x, y, d), 0.023, "827f53")
    cap(p, q, 4.529)
    part("FineStone")
    # Drive ceiling up to the first storey. A skirt closes the rear
    # beneath the projecting northern window.
    for y, c in [(-0.201, "646058"), (-0.016, stone)]:
        face(
            [
                (-16.414, y, -3.601),
                (-16.414, y, 0.877),
                (-11.459, y, 2.016),
                (-10.515, y, 2.203),
                (-12.091, y, -3.601),
            ],
            c,
        )
    path = [(-16.414, -3.601), (-16.414, 0.877), (-11.459, 2.016), (-10.515, 2.203)]
    for p, q in pairwise(path):
        with edge(p, q) as w:
            part("FineStone")
            slab(-0.032, w + 0.027, -0.202, -0.012, 0.037, 0.157, stone)
            if w > 1:
                railing(0, w, -0.016, 0)
    part("Lime")
    slab(-16.39, -16.116, -1.92, -0.139, -0.722, 2.876, brick)


def railing(a, b, base, d):
    part("Frames")
    n = round(b - a)
    for j in range(n + 1):
        x = a + (b - a) * j / n
        rod((x, base, d), (x, base + 0.886, d), 0.029, "777249")
    for dy in [0.126, 0.328, 0.522, 0.706, 0.889]:
        rod((a, base + dy, d), (b, base + dy, d), 0.021, "999359")


def back():
    # The GRB footprint includes a short rear extension set at 45 degrees.
    for p, q in pairwise(rear):
        cap(p, q, -2.16, "baa986")
    p, q = (2.93, -1.4), (6.51, -5.03)
    with edge(p, q) as w:
        part("Lime")
        slab(0, w, -0.421, 2.227, 0, 0.33, brick)
        part("Doors")
        box(0.309, 0.869, 0.134, 0.436, 0.91, 0.284, "bbb6aa")
        box(0.309, 0.869, 0.279, 0.398, 0.865, 0.029, "908f87")
        box(0.243, 0.754, 0.298, 0.137, 0.063, 0.029, black)
        part("Sign")
        # No copy on this faded campaign panel is legible in 2026.
        box(2.782, 1.083, 0.081, 4.121, 1.366, 0.091, "e7dac4")
        frame(2.782, 4.239, 0.361, 1.813, 0.117, trim)
        box(2.782, 1.591, 0.131, 4.102, 0.154, 0.009, "c97564")
        box(2.782, 0.532, 0.131, 4.102, 0.144, 0.009, "c97564")
        for j in range(3):
            x = 1.433 + 1.31 * j
            mesh.oval(x, 1.061, 0.132, 0.368, 0.376, 0.009, "d6bea0", 20)
            line(
                [
                    (x - 0.243, 1.002, 0.154),
                    (x - 0.11, 1.105, 0.154),
                    (x + 0.09, 0.969, 0.154),
                    (x + 0.224, 1.135, 0.154),
                ],
                0.033,
                white,
            )
        part("Frames")
        rod((w - 0.101, -0.129, 0.09), (w - 0.101, 2.21, 0.09), 0.052, zinc)
        rod((-0.117, 2.064, 0.079), (w + 0.11, 2.064, 0.079), 0.078, zinc)


def roof():
    # s runs down the double pitched roof, t along the ridge.
    # Split the outline at the two pitches and lap successive tile courses.
    outline = [(x + d, x - d) for x, d in rear] + [
        (-7.93, -12.97),
        (-7.76, -9.27),
        (-2.51, -2.131),
        (0.246, 0.161),
        (0.247, 4.219),
        (1.699, 4.271),
        (1.699, 11.739),
    ]

    def clipped(poly, s, sign):
        result = []
        a, b = poly[-1]
        for x, t in poly:
            if (a - s) * (x - s) < 0:
                result.append((s, b + (t - b) * (s - a) / (x - a)))
            if (x - s) * sign >= 0:
                result.append((x, t))
            a, b = x, t
        return result

    def p(s, t, h=0):
        return ((s + t) / 2, attic(s) + h, (s - t) / 2)

    part("Roof")
    for lo, hi in [(-25.77, -10.8), (-10.8, -4), (-4, 1.71)]:
        n = round((hi - lo) / 0.372)
        for j in range(n):
            a = lo + (hi - lo) * j / n
            b = lo + (hi - lo) * (j + 1) / n
            poly = clipped(clipped(outline, a, 1), b, -1)
            if len(poly) < 3:
                continue

            def tile(s, t):
                return p(s, t, 0.041 + 0.034 * ((s - a) / (b - a) if lo >= -10.8 else (b - s) / (b - a)))

            face([tile(*v) for v in poly], rng.choice(["534d48", "5a514a", "625a50", "58524b", "56534e"]))
            for v, w in pairwise(poly + poly[:1]):
                face([p(*v, -0.022), p(*w, -0.022), tile(*w), tile(*v)], "383638")
            if lo >= -10.8:
                ta, tb = min(v[1] for v in poly), max(v[1] for v in poly)
                for k in range(76):
                    t = -12.94 + 0.335 * k
                    if ta + 0.43 < t < tb - 0.44:
                        face(
                            [p(a, t, 0.092), p(b, t, 0.092), p(b, t + 0.018, 0.092), p(a, t + 0.018, 0.092)],
                            "605c55",
                        )
    part("Frames")
    rod(p(-10.8, -12.91, 0.068), p(-10.8, 13.61, 0.068), 0.092, iron)
    for (s, t), (q, v) in pairwise(outline[12:]):
        if s < -10.8 < q:
            pairs = [((s, t), (-10.8, -12.905)), ((-10.8, -12.905), (q, v))]
        elif s < -4 < q:
            mid = (-4, t + (v - t) * (-4 - s) / (q - s))
            pairs = [((s, t), mid), (mid, (q, v))]
        else:
            pairs = [((s, t), (q, v))]
        for start, end in pairs:
            rod(p(*start, 0.036), p(*end, 0.036), 0.063, trim)
    # Pairs of high and low roof lights, the long one split in two.
    for s, t, w, h in [
        (-6.48, -2.63, 1.529, 1.341),
        (-6.41, 6.66, 1.769, 1.519),
        (-2.41, 3.274, 1.677, 1.217),
        (-2.228, 8.981, 1.477, 2.351),
    ]:
        pts = [p(s + a * h / 2, t + b * w / 2, 0.132) for a, b in [(1, -1), (1, 1), (-1, 1), (-1, -1)]]
        part("Glass")
        face(pts, "647488")
        part("Frames")
        line(pts + pts[:1], 0.059, iron)
        for i, j in pairwise(pts + pts[:1]):
            face([i, j, (j[0], j[1] - 0.124, j[2]), (i[0], i[1] - 0.124, i[2])], trim)
        if h > 2:
            rod(p(s, t - w / 2, 0.149), p(s, t + w / 2, 0.149), 0.036, iron)


def furniture():
    part("Sign")
    with plane(8.4, 6.9, -pi / 2):
        slab(-0.516, 0.516, 0.422, 3.911, 0.089, 0.178, white)
        slab(-0.523, 0.523, 0.171, 0.782, 0.094, 0.188, "777775")
        for yaw in [0, pi]:
            with plane(0, 0, yaw):
                logo(0, 3.421, 0.096, 0.855)
                sign("D&D Wilsele", 0, 2.733, 0.096, 0.773, 0.113, iron)
                box(0, 2.175, 0.094, 0.361, 0.367, 0.009, "32638f")
                sign("P", 0, 2.18, 0.104, 0.179, 0.252, white)
                box(0, 1.614, 0.095, 0.361, 0.362, 0.008, "1e3971")
                sign("AXA", 0, 1.566, 0.103, 0.317, 0.103, white)
                rod((0.022, 1.634, 0.106), (0.177, 1.791, 0.106), 0.009, "e03946")
                sign("Allianz", 0, 1.156, 0.098, 0.512, 0.123, "36629d")
    part("Doors")
    box(9.62, 0.767, 7.54, 0.373, 1.074, 0.391, "424144")
    box(9.62, 1.341, 7.54, 0.398, 0.086, 0.416, iron)
    box(9.62, 1.247, 7.743, 0.292, 0.061, 0.034, black)
    part("Frames")
    # WPI 877057, with a white outreach arm.
    turned(6.22, 0.177, 8.53, [(0, 0.13), (5.11, 0.107), (7.816, 0.072)], "aaa89e", 10)
    line([(6.22, 7.227, 8.53), (6.22, 7.943, 9.037), (6.22, 8.213, 9.773), (6.22, 8.213, 10.288)], 0.039, zinc)
    box(6.22, 8.211, 10.294, 0.282, 0.127, 0.724, trim)
    part("Led")
    box(6.22, 8.144, 10.294, 0.249, 0.041, 0.691, white)
    part("Frames")
    # Terminate the two wires at the next WPI post either side.
    for u, d in [(-29.65, 8.69), (40.18, 8.16)]:
        turned(u, -0.586, d, [(0, 0.13), (5.11, 0.107), (8.331, 0.072)], "aaa89e", 9)
        for offset in [-0.049, 0.049]:
            points = []
            for j in range(9):
                t = j / 8
                points.append((6.22 + (u - 6.22) * t, 7.416 - 0.282 * sin(t * pi), 8.53 + offset + (d - 8.53) * t))
            line(points, 0.013, "302f33")


def rack():
    part("Rack")
    line(
        [
            (5.311 + 0.2218 * j / 16, court + 0.337 + 0.299 * sin(j * pi / 8), 2.39 + 0.299 * cos(j * pi / 8))
            for j in range(161)
        ],
        0.018,
        "b9c1c6",
    )
    for d in [2.242, 2.54]:
        box(6.42, court + 0.066, d, 2.287, 0.073, 0.063, trim)
    # Dark step-through commuter, front wheel in the fifth slot.
    with plane(6.261, 2.838, pi / 2):
        for x in [-0.594, 0.594]:
            for r, c, t in [(0.326, black, 0.029), (0.294, zinc, 0.012)]:
                line(
                    [(x + r * cos(j * pi / 14), court + 0.379 + r * sin(j * pi / 14), 0) for j in range(29)], t, c
                )
            for i in range(12):
                a = i * pi / 6
                rod((x, court + 0.379, 0), (x + 0.294 * cos(a), court + 0.379 + 0.294 * sin(a), 0), 0.005, zinc, 4)

        def tube(points, c="253638", r=0.021):
            line([(x, court + y, 0.013) for x, y in points], r, c)

        tube([(-0.594, 0.381), (-0.176, 0.762), (-0.029, 0.336), (-0.594, 0.381), (-0.521, 0.421)])
        tube([(-0.18, 0.788), (-0.092, 0.524), (0.181, 0.507), (0.402, 0.804), (0.594, 0.381)])
        tube([(-0.029, 0.336), (0.141, 0.364), (0.461, 0.662)])
        tube([(-0.171, 0.754), (-0.229, 0.936)], zinc, 0.013)
        tube([(0.39, 0.837), (0.33, 1.063), (0.281, 1.108)], zinc, 0.017)
        mesh.oval(-0.248, court + 0.948, 0.01, 0.139, 0.043, 0.081, black)
        rod((0.292, court + 1.106, -0.262), (0.292, court + 1.106, 0.266), 0.017, iron)
        rod((-0.029, court + 0.336, -0.06), (-0.029, court + 0.336, 0.062), 0.074, trim)
        for side in [-1, 1]:
            line(
                [
                    (-0.029, court + 0.336, 0.061 * side),
                    (-0.029 + 0.058 * side, court + 0.336 + 0.14 * side, 0.083 * side),
                    (-0.029 + 0.058 * side, court + 0.336 + 0.14 * side, 0.168 * side),
                ],
                0.016,
                black,
            )


def path(a, b, lo, hi, palette, spacing=0.534, garage=False, bias=0.023):
    nx = max(1, round((b - a) / spacing))
    nz = max(1, round((hi - lo) / spacing))
    for j in range(nz):
        d = lo + (hi - lo) * j / nz
        f = lo + (hi - lo) * (j + 1) / nz
        for i in range(nx):
            x = a + (b - a) * i / nx
            u = a + (b - a) * (i + 1) / nx
            face(
                [(t, grade(t, z, garage) + bias, z) for t, z in [(x, d), (x, f), (u, f), (u, d)]],
                rng.choice(palette),
            )


def garage():
    part("Footway")
    path(-17.688, -11.346, -0.829, 8.214, ["726c65", "898780", "85827d", "827f79", "79756c"], 0.307, True)
    part("Lime")
    slab(-17.66, -11.331, -1.16, 1.171, -0.782, 0.317, "aa9d79")
    part("Doors")
    for x in [-16.07, -12.927]:
        frame(x, 2.801, -1.031, 1.07, -0.661, "665f5a", 0.087)
        for k in range(9):
            box(x, -0.855 + k * 0.214, -0.714, 2.689, 0.209, 0.081, "404143")
        box(x, -0.203, -0.649, 0.28, 0.051, 0.056, black)
    for x in [-17.57, -11.445]:

        def top(d):
            if x < -16:
                return level(x, d) + 0.139 + 1.291 * max(0, min(1, (8.21 - d) / 5.71))
            return grade(x, d) + 0.127

        part("Lime")
        for a, b in pairwise([-0.831, 2.5, 3.9, 5.21, 6.78, 8.19]):
            for side in [-0.125, 0.125]:
                face([(x + side, h, d) for h, d in [(-1.145, a), (-1.145, b), (top(b), b), (top(a), a)]], "bfad89")
            face([(x + side, top(d), d) for side, d in [(-0.128, a), (0.128, a), (0.128, b), (-0.128, b)]], stone)
        face(
            [
                (x + side, y, 8.19)
                for side, y in [(-0.125, -0.312), (0.125, -0.312), (0.125, top(8.19)), (-0.125, top(8.19))]
            ],
            stone,
        )
    part("Topiary")
    for u in [-18.33, -19.046]:
        for i in range(10):
            d = -2.211 + 0.943 * i
            mesh.oval(
                u,
                level(u, d) + 0.516,
                d,
                0.647,
                rng.uniform(1.11, 1.676),
                0.902,
                rng.choice(["395630", "4a602d", "57663b"]),
                7,
            )


def garden():
    part("FineGravel")
    path(-11.445, 20, -9, 8.183, ["574234", "65503d", "634837"], 0.584, False, 0.018)
    part("Footway")
    path(-17.57, 19.34, 8.211, 9.815, ["96938a", "a09f95", "a19f96", "a19d95"], 0.391)
    path(-17.57, 19.34, 9.816, 9.933, ["c3bbab"], 0.641)
    path(11.781, 18.47, -2.841, 8.199, ["6b6964", "797473", "75716a", "827e77"], 0.315, False, 0.036)
    sand = ["bda990", "b29e88", "c0ae97", "c3b19d"]
    part("FineGravel")
    path(2.952, 11.762, -2.99, 4.212, ["825c4c", "795845", "795340"], 0.445, False, 0.035)
    part("Footway")
    path(-2.635, 2.951, -2.143, 2.887, sand, 0.318, False, 0.042)
    path(-5.952, -2.635, -1.84, 1.926, sand, 0.31, False, 0.038)
    path(8.723, 11.1, -3.04, 4.197, sand, 0.348, False, 0.046)
    path(10.211, 11.78, 4.197, 8.184, sand, 0.304, False, 0.049)
    # Path flares out to meet the street beyond the sign.
    for i in range(34):
        x = -0.641 + 0.323 * i
        y = x + 0.323
        for j in range(5):

            def corner(u, v):
                d = 2.131 + 0.269 * u + 0.293 * v
                return u, grade(u, d) + 0.054, d

            face([corner(x, j), corner(x, j + 1), corner(y, j + 1), corner(y, j)], rng.choice(sand))
    part("Lawn")
    path(-11.442, -6.018, 0.657, 4.093, ["718632", "758832", "718631", "7a8a43"], 0.455, False, 0.035)
    path(-11.421, -0.655, 2.937, 4.043, ["65832f", "678737", "708c32"], 0.498, False, 0.046)
    path(-5.917, -2.634, 1.936, 2.923, ["698737", "778c3f", "7a8e43"], 0.419, False, 0.033)
    for j in range(39):
        u = -11.421 + j * 0.527
        t = u + 0.527

        def strip(x):
            return 3.92 + max(0, x + 0.655) * 0.241

        for i in range(3):

            def turf(x, v):
                d = strip(x) + v * 0.197
                return x, grade(x, d) + 0.063, d

            face(
                [turf(u, i), turf(u, i + 1), turf(t, i + 1), turf(t, i)],
                rng.choice(["6b8731", "688033", "708933"]),
            )
    # Wedge of grass parallel to the path, with a timber edge.
    for j in range(34):
        a, b = -0.641 + 0.323 * j, -0.641 + 0.323 * (j + 1)
        for v in range(3):

            def verge(x, i):
                d = (2.131 + 0.269 * x + 0.293 * 5) + (
                    3.92 + max(0, x + 0.655) * 0.241 - 2.131 - 0.269 * x - 0.293 * 5
                ) * i / 3
                return x, grade(x, d) + 0.039, d

            face([verge(a, v), verge(a, v + 1), verge(b, v + 1), verge(b, v)], "718532")
    # Stipple the sloping bank with coloured chips and small tufts.
    part("Frames")
    for j in range(1010):
        x = rng.uniform(-11.241, 9.33)
        d = rng.uniform(strip(x) + 0.65, 8.08)
        y = grade(x, d) + 0.028
        size = rng.uniform(0.012, 0.065)
        face(
            [(x - size, y + 0.005, d), (x + size, y - 0.002, d + 0.017), (x + 0.012, y + 0.024, d - 0.043)],
            rng.choice(["9d7657", "412f22", "a1866a", "573726"]),
        )
    for j in range(580):
        x = rng.uniform(-11.241, 8.983)
        d = strip(x) + rng.uniform(0.02, 0.574)
        y = grade(x, d) + 0.056
        h = rng.uniform(0.041, 0.107)
        face(
            [(x - 0.024, y, d), (x + 0.026, y, d), (x + 0.028, y + h, d + 0.02)],
            rng.choice(["7a943a", "778232", "999841"]),
        )
    for j in range(188):
        x = -11.282 + j * 0.113
        turned(
            x,
            grade(x, 8.077) - 0.036,
            8.077,
            [(0, 0.059), (0.172, 0.054)],
            rng.choice(["4a3428", "573e30", "624433"]),
            7,
        )
    part("Doors")
    with edge((6.51, -5.03), (8.71, -3.01)) as w:
        for i in range(16):
            box(w / 2, 1.276 + i * 0.109, 0, w, 0.108, 0.143, iron)
        box(w / 2, 2.1, -0.104, w, 1.77, 0.093, black)
        box(0.317, 2.122, 0.086, 0.216, 0.046, 0.078, zinc)
    with edge((8.71, -3.01), (15.376, -2.752)) as w:
        part("Brick")
        slab(0, w, -0.33, 2.703, 0, 0.343, "7c5044")
        part("Topiary")
        for i in range(20):
            mesh.oval(
                0.152 + i * 0.335,
                2.638,
                -0.214,
                rng.uniform(0.271, 0.431),
                rng.uniform(0.53, 0.81),
                0.361,
                rng.choice(["547236", "35482f", "6e8137"]),
                7,
            )


left_wing()
entrance()
balcony()
back()
roof()
for name in batches:
    part(name)
    mesh.move(0, 0, court, 0)
garage()
garden()
rack()
furniture()
export("CrelanDD")
