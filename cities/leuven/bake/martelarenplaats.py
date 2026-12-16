"""Nuu. and De Frietverslinder, Linden.

blender -b --factory-startup --python cities/leuven/bake/martelarenplaats.py

X increases from 3 to 5, D out towards the lime trees, Y up. Both fronts
use a common survey frame and separate pavement heights at load time.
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
from blender_mesh import add, box, oval, rod, sign, turned

rng = Random(242)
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
    v = max(0, min((d + 4) / 2, len(levels) - 1.00001))
    a, b = int(u), int(v)

    def row(j):
        return levels[j][a] * (a + 1 - u) + levels[j][a + 1] * (u - a)

    return (row(b) * (b + 1 - v) + row(b + 1) * (v - b)) * 0.001


# Terrain heights in millimetres relative to the anchor at (0, 1).
# Two-metre intervals from (-12, -4) to (16, 12).
# fmt: off
levels = [
    [643, 545, 447, 349, 251, 156, 101, 47, -8, -63, -117, -172, -213, -241, -268],
    [597, 498, 400, 302, 204, 115, 61, 6, -49, -103, -158, -189, -217, -245, -272],
    [550, 451, 353, 255, 157, 75, 20, -34, -89, -138, -166, -193, -221, -249, -277],
    [503, 404, 306, 208, 110, 34, -20, -75, -114, -142, -170, -198, -225, -253, -281],
    [456, 358, 259, 161, 63, -6, -61, -91, -119, -146, -174, -202, -229, -257, -285],
    [407, 311, 212, 114, 16, -40, -67, -95, -123, -150, -178, -206, -233, -261, -289],
    [348, 252, 155, 59, -17, -45, -72, -100, -127, -155, -182, -210, -238, -265, -293],
    [289, 193, 97, 32, -26, -53, -81, -108, -135, -162, -189, -216, -243, -270, -297],
    [231, 144, 82, 19, -34, -61, -89, -116, -143, -170, -197, -224, -251, -278, -305],
]
# fmt: on

aluminium = "cabaa1"
limestone = "d5cabc"
dark = "30343d"
glass = "7790a3"
teal = "92c8cf"
grass = "748353"
pink = "d68974"


def pitch(x1, x2, y, d, height, length, shift, c, tiles=False):
    """Two sloping faces with a shared ridge and a skew at the party wall."""
    part("Roof")

    def point(x, t):
        return x + t * shift, y + height * min(t, 2 - t), d - length * t

    # Stop the lower slate courses at both dormer cheeks. The second
    # one encloses a walk-out balcony in front of the upper glass.
    intervals = [(x1, x2)]
    if not tiles:
        intervals = [(x1, -6.86), (-4.263, -0.228), (4.683, x2)]
    for i in range(32):
        t = i / 16
        b = t + 1 / 16
        for l, r in intervals if i < 6 else [(x1, x2)]:

            def at(x, t):
                return point(x if x in (x1, x2) else x - t * shift, t)

            face([at(l, t), at(r, t), at(r, b), at(l, b)], c)
            if i % 16:
                line([at(l, t), at(r, t)], 0.017, "754433" if tiles else "424446")
    line([point(x1, 1), point(x2, 1)], 0.087, "955949" if tiles else dark)
    for x in [x1, x2]:
        face([point(x, 0), point(x, 1), point(x, 2)], c)
    if tiles:
        for i in range(round((x2 - x1) * 5)):
            x = x1 + 0.1 + i * 0.2
            line([point(x, 0), point(x, 1)], 0.034, rng.choice(["90604e", "a86853", "aa7053", "a0604a"]))
    for l, r in intervals:
        slab(l, r, y - 0.164, y, d + 0.079, 0.298, limestone)
        line([(l, y, d + 0.092), (r, y, d + 0.092)], 0.058, zinc)


def pane(a, b, base, top, d, divisions=2, finish=aluminium, transom=None):
    """Flush frames with recessed reflective upper glass and a pressed sill."""
    part("Glass")
    slab(a, b, base, top, d - 0.052, 0.065, glass)
    part("Upper")
    frame((a + b) / 2, b - a, base, top, d, finish)
    for i in range(1, divisions):
        box(a + (b - a) * i / divisions, (base + top) / 2, d, 0.064, top - base, 0.069, finish)
    if transom:
        slab(a, b, transom - 0.023, transom + 0.023, d + 0.044, 0.071, finish)
    slab(a - 0.048, b + 0.048, base - 0.077, base, d + 0.151, 0.223, stone)


def rain(x, base, top, d):
    part("Iron")
    line(
        [(x, base, d + 0.067), (x, top - 0.25, d + 0.067), (x, top - 0.11, d + 0.226), (x, top, d + 0.226)],
        0.045,
        dark,
    )
    for y in [base + 0.36, base + 2.194, top - 1.071]:
        box(x, y, d + 0.053, 0.114, 0.036, 0.153, zinc)


def retail(width, base, top, lines, door, finish, centre=False):
    """The glazing lies along local d=0. Each interval is a real pane."""
    part("Doors")
    frame(width / 2, width, base, top, -0.072, finish, 0.078)
    slab(-0.025, width + 0.025, base - 0.156, base, 0.058, 0.361, stone)
    for x in lines[1:-1]:
        box(x, (base + top) / 2, -0.067, 0.063, top - base, 0.115, finish)
    for i, (l, r) in enumerate(pairwise(lines)):
        part("Doors")
        if i == door:
            frame((l + r) / 2, r - l - 0.055, base + 0.026, top - 0.049, -0.049, finish, 0.045)
            x = r - 0.143 if centre else l + 0.149
            line(
                [
                    (x, base + 0.83, 0.018),
                    (x, base + 0.83, 0.095),
                    (x, base + 1.361, 0.095),
                    (x, base + 1.361, 0.018),
                ],
                0.018,
                "c3bfb9",
            )
            box(x, base + 0.98, 0.002, 0.063, 0.181, 0.036, zinc)
        elif centre:
            for y in [base + 0.736, base + 1.493]:
                slab(l, r, y - 0.022, y + 0.022, -0.007, 0.085, finish)
        elif i == 1:
            slab(l, r, base + 0.852, base + 0.909, 0.004, 0.087, finish)
        screen((l + r) / 2, r - l - 0.054, base + 0.048, top - 0.05, -0.094)
    part("Iron")
    slab(0, width, top - 0.097, top, -0.021, 0.067, "9f998e")


def slope(a, b, base, top, c, t=0.193):
    x, d = a
    u, v = b
    with plane(x, d, atan2(d - v, u - x)):
        part("Brick")
        slab(0, hypot(u - x, v - d), base, top, 0, t, c)


def table(x, d, y, angle, outside=True):
    # Central pedestal tables and curved-back chairs.
    with plane(x, d, angle):
        part("Terrace" if outside else "Cafe")
        turned(
            0,
            y,
            0,
            [(0, 0.208), (0.026, 0.193), (0.044, 0.064), (0.071, 0.034), (0.703, 0.034), (0.724, 0.203)],
            "635547",
            12,
        )
        turned(0, y, 0, [(0.723, 0.344), (0.753, 0.348), (0.763, 0.337)], "e0d2b8", 18)
        for side in [-1, 1]:
            x0 = side * 0.571
            paint = grass if side < 0 and outside else pink
            for u in [-1, 1]:
                for v in [-1, 1]:
                    line(
                        [
                            (x0 + u * 0.181, y - (0.049 if outside else 0), 0.174 * v),
                            (x0 + u * 0.154, y + 0.437, 0.145 * v),
                        ],
                        0.013,
                        "545f4e",
                    )
            turned(x0, y, 0, [(0.426, 0.202), (0.457, 0.215)], paint, 10)
            for v in [-1, 1]:
                line(
                    [(x0 + side * 0.151, y + 0.43, 0.147 * v), (x0 + side * 0.236, y + 0.788, 0.169 * v)],
                    0.012,
                    "576450",
                )
            rim = [
                (x0 + side * (0.178 + 0.077 * cos(k * pi / 8)), y + 0.8, 0.206 * sin(k * pi / 8))
                for k in range(-4, 5)
            ]
            for l, r in pairwise(rim):
                face(
                    [l, r, (r[0] - 0.041 * side, y + 0.579, r[2]), (l[0] - 0.041 * side, y + 0.579, l[2])],
                    paint if outside else "b3865e",
                )
            line(rim, 0.014, paint)
    part("Terrace" if outside else "Cafe")
    turned(x, y + 0.76, d, [(0, 0.047), (0.114, 0.032)], "f6ebd9", 8)
    for _ in range(4):
        q = x + rng.uniform(-0.071, 0.071), y + rng.uniform(0.935, 1.016), d + rng.uniform(-0.064, 0.064)
        line([(x, y + 0.83, d), q], 0.004, grass)
        oval(*q, 0.025, 0.023, 0.023, rng.choice(["e9946f", "ebc366", "bd5e65"]), 6)


def cafe():
    part("Cafe")
    slab(-3.444, 4.319, low, 0.193, -1.647, 5.71, "cdbda8")
    slab(-3.444, -1.306, low, 0.433, -2.127, 4.14, "cdbda8")
    slab(-7.523, -3.444, low, 0.594, -2.029, 5.162, "cdbda8")
    # Line the reading nook. The brick shell steps outward behind the
    # angled window, leaving a wedge of bare terrain outside this room.
    slab(-7.363, -7.208, 0.319, 2.786, -1.02, 5.321, "ded0b8")
    slab(-3.623, -3.385, 0.305, 2.786, -2.037, 1.174, "d1aa8d")
    slab(-3.648, -3.369, 0.193, 0.594, -3.175, 3.14, "c4ae96")
    slab(-7.241, -7.193, 0.547, 0.71, -1.025, 5.323, "94704f")
    for x in [-5.073, -3.875]:
        box(x, 0.59, -4.202, 0.024, 0.015, 4.316, "ad9c84")
    slab(-7.523, 4.319, 0.193, 2.833, -6.18, 0.21, "e2c2a8")
    slab(-7.523, 4.319, 2.739, 2.923, -1.372, 5.18, "d7b797")
    for x in [-5.961, -4.002]:
        # Arched peach niches and open shelves along the rear wall.
        slab(x - 0.676, x + 0.676, 0.258, 1.85, -6.16, 0.038, "aa533a")
        face(
            [(x + 0.676 * cos(t * pi / 16), 1.843 + 0.637 * sin(t * pi / 16), -6.16) for t in range(17)], "aa533a"
        )
        for y in [0.728, 1.234, 1.729]:
            slab(x - 0.677, x + 0.677, y, y + 0.036, -5.988, 0.234, "cca873")
            for j in range(4):
                h = rng.uniform(0.137, 0.304)
                box(
                    x - 0.46 + j * 0.078,
                    y + 0.037 + h / 2,
                    -6.063,
                    0.073,
                    h,
                    0.124,
                    rng.choice(["dbc4ac", "966959", "93967c", "a37c58"]),
                )
        table(x, -3.324, 0.594, 0.162, False)
    # The tiled counter is just behind the glass door.
    part("Cafe")
    slab(-0.772, 3.54, 0.192, 1.144, -4.676, 1.075, "629ba4")
    for k in range(38):
        x = -0.713 + k * 0.113
        for y in [0.318, 0.544, 0.77, 0.996]:
            box(x, y, -4.656, 0.108, 0.216, 0.038, rng.choice([teal, "8abbc5", "91c3cd"]))
    slab(-0.82, 3.59, 1.124, 1.193, -4.594, 1.235, "e9e3ce")
    for x in [0.12, 1.38, 2.64]:
        line([(x, 2.731, -4.99), (x, 2.321, -4.99)], 0.009, dark)
        part("Led")
        oval(x, 2.156, -4.99, 0.19, 0.19, 0.19, "ffedc9", 12)
        part("Cafe")
    box(0.884, 1.439, -4.888, 1.947, 0.039, 0.517, "bdb5a8")
    for k in range(9):
        x = 0.056 + k * 0.207
        box(x, 1.262, -4.834, 0.184, 0.128, 0.267, zinc)
        oval(x, 1.341, -4.834, 0.082, 0.041, 0.117, rng.choice(["e39988", "8b5137", "ddc680", "9aaf75"]), 7)
    for x in [-0.058, 1.828]:
        box(x, 1.334, -4.762, 0.019, 0.303, 0.023, zinc)
    screen(0.884, 1.869, 1.181, 1.436, -4.747)


def rail(a, b, y, d, n):
    part("Iron")
    for i in range(n + 1):
        x = a + (b - a) * i / n
        box(x, y + 0.484, d, 0.032, 0.968, 0.032, zinc)
        if i == n:
            continue
        r = a + (b - a) * (i + 1) / n
        for j in [0, 1]:
            line([(x, y + 0.116 + j * 0.623, d + 0.009), (r, y + 0.739 - j * 0.623, d + 0.009)], 0.011, "acadaf")
    for h in [0.116, 0.739, 0.967]:
        line([(a, y + h, d), (b, y + h, d)], 0.021 if h > 0.9 else 0.012, "c1bdb5")


def clad(a, b, base, top, n, m, d=-0.811):
    part("FineStone")
    slab(a, b, base, top, d - 0.032, 0.215, "756e6b")
    w = (b - a) / n
    h = (top - base) / m
    for i in range(n):
        for j in range(m):
            box(
                a + (i + 0.5) * w,
                base + (j + 0.5) * h,
                d - 0.017,
                w - 0.012,
                h - 0.013,
                0.038,
                rng.choice(["d5cfc4", "dbd6cd", "d7d0cd"]),
            )


def dormer(a, b, depth, head):
    part("Roof")
    for x in [a, b]:
        box(x, head - 0.643, depth - 1.408, 0.121, 1.286, 2.887, dark)
        for j in range(7):
            box(x, head - 0.067 - j * 0.16, depth - 1.495, 0.134, 0.138, 2.976, "52545a")
    box((a + b) * 0.5, head, depth - 1.46, b - a + 0.182, 0.181, 3.071, "44484f")
    slab(a - 0.089, b + 0.089, head - 0.219, head + 0.064, depth + 0.106, 0.088, dark)


def nuu():
    # The left glazing and the right entrance recede at different angles.
    wheat = "b69c87"
    slope((-10.943, -12.568), (-7.41, -0.81), low, 6.472, wheat)
    slope((-7.41, -0.81), (-7.147, -0.889), low, 2.822, wheat)
    slope((-3.52, -1.96), (-3.15, -0.86), low, 2.822, wheat)
    slope((-0.15, -0.9), (-0.36, -1.63), low, 2.822, wheat)
    slope((4.09, -2.91), (4.58, -1), low, 5.646, wheat)
    slope((5.57, -1), (2.14, -12.6), low, 6.482, wheat)
    part("Brick")
    slab(-10.94, 2.14, low, 6.472, -12.328, 0.263, wheat)
    # The return is angled. Keep the centre pier from obscuring the
    # narrow sidelight and the interior menu at the café entrance.
    slab(-3.15, -0.15, low, 2.857, -0.862, 0.588, wheat)
    slab(-3.15, -0.436, low, 2.857, -1.45, 0.521, wheat)
    slab(4.58, 5.57, low, 6.474, -1, 1.346, wheat)
    slab(-7.41, -0.15, 2.749, 6.406, -0.823, 0.447, wheat)
    slab(-7.41, -0.15, 2.674, 2.766, -0.803, 1.61, "b8a089")
    # Brick soldier course carried across the recessed shop window.
    for j in range(53):
        box(-7.34 + j * 0.136, 2.839, -0.807, 0.126, 0.188, 0.041, rng.choice([wheat, "ba9280", "bb9883"]))
    part("FineStone")
    slab(-3.15, -0.15, low, 0.359, -0.84, 0.086, stone)
    slab(4.58, 5.57, low, 0.182, -0.98, 0.11, stone)
    with plane(-7.147, -0.889, atan2(1.071, 3.627)):
        retail(3.782, 0.435, 2.668, [0, 0.949, 1.897, 2.846, 3.782], -1, aluminium)
        part("FineStone")
        slab(-0.025, 3.819, low, 0.449, -0.017, 0.256, stone)
    with plane(-0.36, -1.63, atan2(1.28, 4.45)):
        retail(2.069, 0.191, 2.674, [0, 0.588, 1.541, 2.069], 1, aluminium, True)
        clad(2.064, 3.395, low, 2.684, 1, 5, -0.043)
        with plane(3.395, 0):
            retail(1.234, 0.169, 2.684, [0, 0.805, 1.234], 0, aluminium, True)
            part("Doors")
            slab(0.768, 1.235, 0.173, 2.64, -0.004, 0.157, dark)
            for h in [0.946, 1.086, 1.229]:
                box(0.99, h, 0.007, 0.317, 0.053, 0.041, zinc)
        part("FineStone")
        slab(2.062, 4.648, 0.176, 2.722, -0.212, 1.137, "574b45")
        part("Doors")
        box(2.927, 1.302, -0.015, 0.169, 0.337, 0.099, zinc)
        box(2.926, 1.348, 0.04, 0.109, 0.133, 0.018, dark)
        sign("3", 2.932, 1.658, 0.014, 0.091, 0.119, black)
    part("Upper")
    box(2.221, 2.682, -2.025, 4.78, 0.154, 2.464, "d0c3ad")
    for x in [0.645, 3.468]:
        part("Led")
        turned(x, 2.596, -1.412, [(0, 0.076), (0.014, 0.081)], "fff1c8", 12)
    # Continuous spine behind both balconies and an open dormer at the top.
    part("Brick")
    slab(-0.331, 4.89, 2.73, 7.518, -2.869, 0.303, "938676")
    for y in [2.695, 5.623]:
        clad(-0.162, 4.618, y, y + 0.827, 4, 1, -0.853)
        part("Upper")
        box(2.221, y + 0.77, -1.936, 4.834, 0.114, 2.053, "726b62")
    pane(0.013, 4.455, 3.508, 5.643, -2.762, 4)
    rail(-0.147, 4.583, 3.511, -0.864, 4)
    for a, b in [(-0.166, 1.022), (3.403, 4.611)]:
        clad(a, b, 6.451, 7.249, 1, 1, -0.853)
    for x in [1.046, 3.375]:
        part("Iron")
        line([(x, 6.417, -0.89), (x, 7.675, -0.89)], 0.031, zinc)
    pane(0.328, 4.033, 6.442, 7.688, -2.734, 4)
    rail(1.037, 3.397, 6.454, -0.842, 2)
    clad(-6.784, -4.347, 2.751, 3.851, 2, 2, -0.769)
    pane(-6.772, -4.347, 3.853, 5.042, -0.765, 2, aluminium, 4.521)
    clad(-6.784, -4.347, 5.041, 6.392, 2, 2, -0.769)
    pane(-6.801, -4.324, 6.388, 7.624, -0.944, 2, aluminium, 7.051)
    pitch(-7.421, 5.569, 6.511, -0.76, 3.678, 5.936, -1.754, "68686b")
    dormer(-6.86, -4.263, -0.657, 7.816)
    dormer(-0.228, 4.683, -0.617, 7.827)
    part("Roof")
    for a, b in [(-6.789, -4.326), (1.044, 3.374)]:
        # Keep the mouths of the dormers in front of the slate slope.
        slab(a, b, 6.388, 6.495, -0.672, 0.296, stone)
    rain(-7.031, 0.278, 6.532, -0.797)
    rain(-0.29, 0.168, 6.519, -0.826)
    cafe()
    for i, x in enumerate([-6.43, -4.17, -1.894]):
        table(x, 0.328, level(x, 0.328) + 0.049, (-0.078, 0.084, -0.139)[i])
    # Interior menu card for identification. The photographs establish
    # removal of the bank signs but do not resolve any new exterior decal.
    part("Sign")
    with plane(-0.36, -1.63, atan2(1.28, 4.45)):
        box(0.312, 1.306, -0.143, 0.433, 0.606, 0.034, "935041")
        box(0.312, 1.306, -0.124, 0.401, 0.574, 0.011, "fff6de")
        sign("Nuu.", 0.312, 1.468, -0.115, 0.308, 0.112, "974833")
        box(0.312, 1.368, -0.115, 0.273, 0.007, 0.004, "c19e67")
        for k, word in enumerate(["KOFFIE", "GEBAK", "IJS"]):
            sign(word, 0.312, 1.282 - k * 0.087, -0.115, 0.031 * len(word), 0.037, "593d2e")


def fries():
    part("Sign")
    slab(0.278, 3.746, 2.553, 3.166, 0.164, 0.133, "171b26")
    slab(0.294, 3.731, 2.571, 3.149, 0.173, 0.016, "232731")
    sign("DE FRIETVERS", 1.341, 2.87, 0.178, 1.815, 0.188, "f6f5ea")
    sign("LINDER", 2.714, 2.87, 0.178, 0.895, 0.188, "8fc245")
    # Layered paper cone pokes above the right-hand end of the fascia.
    for i in range(19):
        x = 3.499 + rng.uniform(-0.135, 0.121)
        a = (3.47 - x) * 2.59 + rng.uniform(-0.313, 0.291)
        box(
            x,
            3.178,
            0.194 + 0.004 * i,
            0.036,
            rng.uniform(0.185, 0.39),
            0.035,
            rng.choice(["e3ac37", "efc250", "ffe0a2", "e1a245"]),
            a,
        )
    face([(3.275, 3.113, 0.292), (3.59, 2.551, 0.292), (3.504, 3.026, 0.321)], "b3b6b5")
    face([(3.415, 3.055, 0.33), (3.59, 2.551, 0.32), (3.727, 3.198, 0.319)], chalk)
    line([(3.275, 3.113, 0.331), (3.415, 3.055, 0.331), (3.727, 3.198, 0.332)], 0.009, black)


def arch(x, y, w, c):
    part("Brick")
    for i in range(17):
        t = i / 16 - 0.5
        box(x + t * w, y + 0.051 - 0.262 * t * t, 0.009, w / 16 - 0.005, 0.181, 0.027, c, -0.29 * t)


def fryshop():
    # Coal-black painted brick at 4. A single transom under the roof light.
    a = atan2(0.85, 4.13)
    w = hypot(0.85, 4.13)
    with plane(5.57, -1, a):
        part("Lime")
        wall(0, w, low, 3.633, [(2.021, 2.841, -0.029, 2.266)], "25262c")
        wall(0, w, 3.633, 6.419, [(2.102, 1.237, 3.943, 5.817)], "25262c")
        part("FineStone")
        slab(0, 0.583, low, 0.125, 0.013, 0.149, stone)
        slab(3.442, w, low, 0.127, 0.013, 0.149, stone)
        slab(0.594, 3.445, low, 0.001, 0.031, 0.326, stone)
        pane(1.489, 2.72, 3.94, 5.812, -0.063, 2, dark, 5.238)
        arch(2.106, 5.881, 1.353, "323236")
        with plane(0.6, 0):
            retail(2.842, -0.029, 2.258, [0, 0.473, 1.783, 2.842], 2, "e6e5df")
        part("Doors")
        for x, y, c in [(0.313, 1.217, "a5acb2"), (3.879, 1.221, dark)]:
            box(x, y, 0.119, 0.377, 0.44, 0.218, c)
            box(x, y + 0.086, 0.234, 0.29, 0.036, 0.027, black)
        sign("4", 0.335, 1.556, 0.009, 0.086, 0.108, chalk)
        fries()
        # Stainless counter and warming lamps seen through the left panes.
        part("Counter")
        slab(0.11, w - 0.156, -0.091, 2.396, -3.74, 0.178, "949188")
        slab(0.11, w - 0.156, -0.156, 0.003, -0.11, 3.877, "776f64")
        slab(0.09, w - 0.072, 2.191, 2.337, -0.068, 3.914, "8c877f")
        for u in [0.129, w - 0.145]:
            slab(u - 0.043, u + 0.043, -0.063, 2.211, -0.066, 3.913, "b6aea2")
        slab(0.342, 2.575, -0.07, 0.883, -1.228, 1.15, "8c9295")
        for i in range(6):
            box(0.546 + i * 0.355, 0.906, -1.417, 0.315, 0.056, 0.182, "b1b9bd")
            box(0.546 + i * 0.355, 0.949, -1.417, 0.282, 0.043, 0.144, rng.choice(["d28947", "dca763", "b27045"]))
        for x in [0.415, 2.508]:
            box(x, 1.083, -1.302, 0.023, 0.386, 0.033, zinc)
        slab(0.313, 2.632, 1.283, 1.349, -1.219, 0.63, "c0c6c7")
        slab(0.54, 3.825, 1.405, 2.057, -3.693, 0.079, dark)
        for k in range(4):
            for j in range(5):
                box(0.958 + k * 0.781, 1.92 - 0.091 * j, -3.645, 0.525, 0.023, 0.012, "bdbba8")
        part("Led")
        for x in [0.722, 1.568, 2.411, 3.269]:
            box(x, 2.157, -1.744, 0.461, 0.021, 0.194, "fff1cb")
        pitch(-0.016, w + 0.044, 6.408, 0.013, 2.715, 4.508, -0.067, "935949", True)
        part("Roof")
        # Set the skylight parallel to the slope.
        for r, z, c in [(0.386, 0.115, dark), (0.34, 0.157, "6e7885")]:
            face(
                [
                    (2.004 + i * r, 6.408 + t * 2.715 + z, 0.013 - 4.508 * t)
                    for i, t in [(-1, 0.372), (1, 0.372), (1, 0.559), (-1, 0.559)]
                ],
                c,
            )
        box(4.083, 8.981, -4.008, 0.278, 0.992, 0.438, red)
        rain(w - 0.029, -0.183, 6.404, 0)
        part("Brick")
        slab(0.018, w, low, 6.416, -8.746, 0.264, red)
        for x in [0.008, w - 0.092]:
            box(x, 2.879, -4.617, 0.173, 7.021, 8.786, "734b40")


def house():
    # The game formerly put the fast food counter across this private house.
    w = hypot(4.25, 0.9)
    with plane(9.7, -1.85, atan2(0.9, 4.25)):
        part("Brick")
        wall(0, w, low, 3.349, [(1.578, 1.572, 0.627, 2.468), (3.426, 0.956, 0.25, 2.637)], red)
        wall(0, w, 3.349, 6.366, [(1.61, 1.193, 3.987, 5.769)], red)
        slab(0, w, low, 6.374, -8.765, 0.281, red)
        for x in [0.007, w - 0.067]:
            box(x, 2.878, -4.531, 0.142, 7.01, 8.819, "795240")
        part("FineStone")
        slab(0, 2.928, low, 0.45, 0.033, 0.128, "cbc4b7")
        slab(3.918, w, low, 0.45, 0.033, 0.128, "cbc4b7")
        arch(1.61, 5.854, 1.326, "995d41")
        arch(3.426, 2.728, 1.089, "95593c")
        pane(0.808, 2.348, 0.633, 2.469, -0.099, 2, limestone, 2.071)
        pane(1.021, 2.207, 3.989, 5.766, -0.098, 2, limestone, 5.461)
        part("Doors")
        frame(3.426, 0.961, 0.214, 2.639, -0.067, limestone, 0.081)
        slab(3.007, 3.846, 0.215, 2.194, -0.091, 0.118, "cdc3ab")
        slab(3.025, 3.824, 2.213, 2.603, -0.118, 0.062, "726d62")
        for x in [3.23, 3.6]:
            box(x, 2.383, -0.09, 0.043, 0.428, 0.059, limestone)
        box(3.43, 1.039, -0.051, 0.38, 0.037, 0.086, zinc)
        line([(3.739, 1.202, -0.081), (3.739, 1.202, 0.024), (3.609, 1.202, 0.024)], 0.014, "594333")
        box(2.66, 1.076, 0.071, 0.335, 0.436, 0.136, zinc)
        box(2.658, 1.18, 0.15, 0.273, 0.045, 0.03, dark)
        for j in range(3):
            slab(2.911, 3.937, low, -0.043 + 0.142 * j, 0.827 - 0.268 * j, 0.955, "777270")
        pitch(0, w - 0.017, 6.367, 0.012, 2.728, 4.496, -0.091, "985f4d", True)
        rain(w - 0.041, -0.117, 6.38, 0)


def edge(x):
    # Outer curve of the red strip beyond the herringbone pavement.
    if x < 1.2:
        return 4.9 + 0.067 * (1.2 - x)
    if x < 8.29:
        return 4.9 + 0.2454 * (x - 1.2)
    if x < 11.24:
        return 6.64 - 0.66 * (x - 8.29)
    return 4.69 - 0.563 * (x - 11.24)


def paving():
    part("Forecourt")

    def tile(pts, c, h=0.046):
        face([(x, level(x, d) + h, d) for x, d in pts], c)

    # Alternating pairs of pavers at right angles, rotated by 45 degrees.
    for i in range(-73, 104):
        for j in range(-88, 88):
            k = (i + j) % 4
            if k not in [0, 2]:
                continue
            w, r = (2, 1) if k == 0 else (1, 2)
            v = 0.106
            x, d = (i - j) * v, (i + j) * v
            if x < -9.127 or x > 14.11 or d < -3.58 or d > edge(x):
                continue
            c = rng.choice(["998879", "af9e8d", "ab9b88", "a89886", "b09e8a"])
            if d > edge(x) - 1.594:
                c = rng.choice(["96584f", "964b42", "954a42", "8b534b"])
            tile(
                [
                    (x + (m - n) * v, d + (m + n) * v)
                    for m, n in [(0.012, 0.012), (0.012, r - 0.012), (w - 0.012, r - 0.012), (w - 0.012, 0.012)]
                ],
                c,
            )
    # Dark joints below the bricks.
    for i in range(24):
        for j in range(11):
            a = -9.094 + i * 0.971
            tile(
                [
                    (x, -3.674 + (edge(x) + 3.674) * k / 11)
                    for x, k in [(a, j), (a, j + 1), (a + 0.971, j + 1), (a + 0.971, j)]
                ],
                "786d63",
                0.033,
            )
    # Add a little ambient occlusion below the feet, following the slope.
    for x in [-6.43, -4.17, -1.894]:
        for u, w in [(x - 0.58, 0.31), (x, 0.42), (x + 0.58, 0.31)]:
            tile([(u + w * cos(i * pi / 9), 0.328 + 0.243 * sin(i * pi / 9)) for i in range(18)], "837465", 0.051)
    part("Drain")
    for x, d in [(-5.372, 1.386), (1.611, 1.944), (12.817, -0.814)]:
        y = level(x, d)
        box(x, y + 0.045, d, 0.433, 0.026, 0.354, dark)
        for k in range(13):
            box(x - 0.192 + k * 0.032, y + 0.061, d, 0.016, 0.009, 0.328, "686766")
    part("Iron")
    y = level(-5.65, 10.94)
    turned(-5.65, y - 0.008, 10.94, [(0, 0.108), (0.522, 0.093), (0.571, 0.072), (5.583, 0.047)], "506b71", 8)
    box(-5.65, y + 5.584, 10.99, 0.313, 0.089, 0.549, "526368")
    # Keep the existing city trees. Plant a low verge beneath them.
    part("Topiary")
    for i in range(183):
        x = rng.uniform(-7.3, 6.324)
        d = rng.uniform(edge(x) + 0.387, min(11.22, 12.85 - 0.848 * x))
        if d < edge(x) + 0.185:
            continue
        y = level(x, d)
        h = rng.uniform(0.25, 0.68)
        c = rng.choice(["737638", "556445", "89944d", "65693c", "849455"])
        for j in range(9):
            a = rng.uniform(0, 2 * pi)
            u, v = cos(a), sin(a)
            t = rng.uniform(0.32, 0.54)
            tip = (x + u * t, y + h * rng.uniform(0.65, 1.13), d + t * v)
            face([(x + 0.06 * v, y, d - 0.06 * u), (x - 0.06 * v, y, d + 0.06 * u), tip], c)
        if i % 2 == 0:
            line([(x, y, d), (x, y + h + 0.24, d)], 0.008, "957e42")
            oval(x, y + h + 0.25, d, 0.04, 0.143, 0.044, "ab8761" if i % 3 else "a3648d", 5)


nuu()
paving()
export("Nuu")
fryshop()
house()
# Move the second front to its corrected pin at the centre of number 4.
export("Frietverslinder", (-7.635, 0.159815, 1.425))
