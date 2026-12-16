"""Weygenstraat, Bertem. Rebuilt pair at 21–23 and the former counters at 25.

blender -b --factory-startup --python cities/leuven/bake/xocolata.py

Local X heads north, D east towards the kerb, Y up.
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
from blender_mesh import add, box, oval, rod, sign

rng = Random(255)
black, zinc, chalk, warm, stone = "1b1a20", "999b9b", "eeeae0", "ded1bc", "898580"
red, clay = "a4755f", "b67d59"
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
    v = max(0, min((d + 10) / 2, len(levels) - 1.00001))
    a, b = int(u), int(v)

    def row(j):
        return levels[j][a] * (a + 1 - u) + levels[j][a + 1] * (u - a)

    return (row(b) * (b + 1 - v) + row(b + 1) * (v - b)) * 0.001


# Two-metre terrain samples in mm. SW corner (-12, -10), anchor (0, 1).
# fmt: off
levels = [
    [367, 344, 320, 297, 274, 257, 273, 290, 306, 322, 308, 288, 268, 248, 228, 208, 188, 168, 148, 128, 108],
    [318, 294, 271, 248, 225, 202, 218, 235, 251, 246, 226, 206, 186, 166, 146, 126, 106, 86, 66, 46, 26],
    [269, 245, 222, 199, 175, 152, 163, 180, 184, 164, 144, 124, 104, 84, 64, 44, 24, 4, -16, -36, -56],
    [219, 196, 173, 150, 126, 103, 109, 122, 102, 82, 62, 42, 22, 2, -18, -38, -58, -78, -98, -108, -116],
    [170, 147, 124, 100, 77, 54, 54, 40, 20, 0, -20, -40, -52, -59, -66, -74, -81, -88, -96, -103, -111],
    [121, 98, 75, 51, 28, 6, -3, -10, -17, -25, -32, -39, -47, -54, -61, -69, -76, -83, -91, -98, -116],
    [76, 55, 33, 11, -10, -15, 3, -5, -12, -19, -27, -34, -42, -49, -56, -64, -71, -78, -86, -100, -121],
    [39, 17, -4, -26, -44, -15, 8, 0, -7, -14, -22, -29, -36, -44, -51, -58, -66, -73, -84, -105, -126],
    [2, -20, -42, -63, -44, -15, 13, 5, -2, -9, -17, -24, -31, -39, -46, -53, -61, -68, -89, -110, -131],
    [-36, -57, -79, -72, -44, -15, 13, 11, 3, -4, -12, -19, -26, -34, -41, -48, -56, -74, -94, -115, -136],
]
# fmt: on


# The paired front runs 4 cm out from the old pin at the left corner,
# 8 cm at the party wall. Give each wall its own plane and real reveals.
def panes(x, w, lo, hi, n, guard=False, colour="334859"):
    part("Upper")
    frame(x, w, lo, hi, -0.079, chalk)
    for i in range(1, n):
        box(x - w / 2 + w * i / n, (lo + hi) / 2, -0.08, 0.061, hi - lo, 0.077, chalk)
    box(x, lo - 0.042, -0.041, w + 0.124, 0.084, 0.269, "c1b6a3")
    box(x, hi + 0.039, -0.055, w + 0.109, 0.076, 0.124, "9b7d61")
    for i in range(n):
        xx = x - w / 2 + w * (i + 0.5) / n
        box(xx, (lo + hi) / 2, -0.31, w / n, hi - lo, 0.051, colour)
        if guard:
            box(xx, lo + 0.447, 0.018, w / n - 0.021, 0.86, 0.036, "b2c8bc")
            for u in [-0.5, 0.5]:
                box(xx + u * (w / n - 0.031), lo + 0.447, 0.039, 0.013, 0.88, 0.015, "bcc7be")
        elif i % 2:
            box(xx, (lo + hi) / 2, -0.247, w / n, hi - lo, 0.016, "abb2ab")
    screen(x, w, lo, hi, -0.107, "60839b")


def shutter(x, w, y):
    # Retracted sunshade with rounded leading edge and recessed slot.
    part("Doors")
    box(x, y, 0.115, w, 0.175, 0.232, "ddd5ca")
    box(x, y - 0.085, 0.126, w, 0.033, 0.183, "675e57")
    rod((x - w / 2, y - 0.05, 0.218), (x + w / 2, y - 0.05, 0.218), 0.048, "efe4d5")
    for a in [-1, 1]:
        box(x + a * w / 2, y, 0.113, 0.044, 0.232, 0.247, "b7b0a7")


def private(x, w):
    part("Doors")
    frame(x, w, 0.082, 2.273, -0.088, chalk)
    slab(x - w / 2, x + w / 2, 0.055, 2.273, -0.127, 0.059, "77958c")
    box(x - w / 2 + 0.088, 1.203, -0.013, 0.028, 1.876, 0.065, "cacaca")
    box(x - w / 2 - 0.16, 1.27, 0.011, 0.08, 0.134, 0.033, stone)
    box(x - w / 2 - 0.16, 1.27, 0.031, 0.053, 0.045, 0.009, black)


def panel(x, w, door=False):
    part("Doors")
    frame(x, w, 0.071, 2.24, -0.098, "e2d9c9", 0.041)
    if door:
        rod((x + w / 2 - 0.112, 0.829, 0.064), (x + w / 2 - 0.112, 1.485, 0.064), 0.019, "c4c0b9")
        for y in [0.886, 1.418]:
            rod((x + w / 2 - 0.112, y, -0.101), (x + w / 2 - 0.112, y, 0.063), 0.018, zinc)
        box(x, 0.119, -0.052, w, 0.066, 0.059, zinc)
        box(x, 1.178, -0.042, 0.213, 0.197, 0.016, "aaa697")
        box(x, 1.178, -0.03, 0.187, 0.178, 0.009, "546260")
        for i in range(7):
            box(x, 1.237 - i * 0.019, -0.023, 0.139 - i % 3 * 0.023, 0.005, 0.006, "ece7d7")
    screen(x, w, 0.084, 2.237, -0.113, "416783")


def notices(x, y, w, h):
    part("Doors")
    box(x, y, -0.088, w, h, 0.014, "bed4bb")
    for j in range(7):
        box(x, y + h * (0.347 - j * 0.112), -0.077, w * (0.567 + 0.104 * (j % 3)), 0.008, 0.01, "59615e")


def bench(x, d, angle=0):
    part("Benches")
    y = level(x, d) + 0.039
    with plane(x, d, angle):
        for u in [-0.817, 0.817]:
            for z in [-0.247, 0.228]:
                box(u, y + 0.307, z, 0.056, 0.676, 0.059, "473d31")
            box(u, y + 0.653, 0, 0.068, 0.044, 0.572, "966344")
            box(u, y + 0.381, 0, 0.059, 0.065, 0.586, "574436")
        for j in range(5):
            box(0, y + 0.444, -0.191 + j * 0.093, 1.594, 0.046, 0.085, ["946146", "835640"][j % 2])
        for h in [0.479, 0.853]:
            box(0, y + h, -0.257, 1.682, 0.072, 0.062, "71503b")
        for j in range(23):
            u = (j - 11) * 0.069
            box(u, y + 0.672, -0.261, 0.045, 0.379, 0.049, ["996947", "936043", "8b5034"][j % 3])
            for h in [0.501, 0.843]:
                box(u, y + h, -0.223, 0.012, 0.012, 0.021, stone)
        for z in [-0.209, 0.181]:
            box(0, y + 0.389, z, 1.62, 0.077, 0.055, "604535")


def shrub(x, d, w, h, length):
    part("Garden")
    y = level(x, d)
    box(x, y + 0.168, d, w, 0.291, length, "5b5531")
    for j in range(int(length * 7)):
        z = d - length * 0.5 + (j + 0.5) / 7
        for u in [-0.12, 0.12]:
            rod((x + u, y + 0.09, z), (x + u * 1.41, y + h - 0.056, z), 0.012, "574334", 5)
            for i in range(7):
                xx = x + u + rng.uniform(-0.135, 0.135)
                cy = y + h - 0.077 - i * 0.055 + rng.uniform(-0.049, 0.029)
                zz = z + rng.uniform(-0.085, 0.085)
                face(
                    [
                        (xx - 0.11, cy + 0.031, zz - 0.029),
                        (xx, cy - 0.112, zz + 0.105),
                        (xx + 0.101, cy + 0.05, zz + 0.046),
                        (xx, cy + 0.082, zz - 0.108),
                    ],
                    rng.choice(["738033", "617127", "404d23", "89963c", "536727"]),
                )


def flag(x, d, angle, mirror=False):
    # The piping follows a bent pole. Both sides carry the orange ribbon.
    part("Letters")
    y = level(x, d) + 0.039
    with plane(x, d, angle):
        oval(0, y + 0.018, 0, 0.087, 0.022, 0.087, black, 8)
        border = [
            (0, 0),
            (0, 0.445),
            (0.119, 0.841),
            (0.378, 1.699),
            (0.413, 1.847),
            (0.412, 1.94),
            (0.382, 2.011),
            (0.331, 2.08),
            (0.248, 2.133),
            (0.146, 2.15),
            (0.043, 2.145),
            (-0.052, 2.107),
            (-0.128, 2.04),
            (-0.176, 1.958),
            (-0.188, 1.832),
            (0, 0.444),
        ]
        if mirror:
            border = [(-u, h) for u, h in border]
        line([(u, y + h, 0) for u, h in border], 0.014, "252432")
        face([(u, y + h, 0) for u, h in border[1:-1]], "4995d6")
        for side in [0, pi]:
            direction = (-1 if mirror else 1) * (1 if side == 0 else -1)
            with plane(0, 0, side):

                def pt(u, h, z, direction=direction):
                    return (u * direction, y + h, z)

                face([pt(a, h, 0.003) for a, h in [(0, 0.45), (0.347, 1.601), (-0.15, 1.559)]], "89d1de")
                face(
                    [pt(a, h, 0.006) for a, h in [(-0.134, 1.43), (0.381, 1.70), (0.413, 1.88), (-0.159, 1.613)]],
                    "ee5c13",
                )
                word = len(mesh.vertices)
                sign("IJSSALON", 0, 0, 0.009, 0.473, 0.088, chalk)
                for k in range(word, len(mesh.vertices)):
                    u, z, h = mesh.vertices[k]
                    a = 0.467 * direction
                    mesh.vertices[k] = (
                        direction * 0.121 + cos(a) * u - sin(a) * h,
                        z,
                        y + 1.655 + sin(a) * u + cos(a) * h,
                    )
                oval(*pt(0.086, 1.954, 0.004), 0.162, 0.109, 0.008, "db5c18", 10)
                sign("Xocolata", 0.086 * direction, y + 1.946, 0.017, 0.276, 0.066, chalk)
                face([pt(a, h, 0.005) for a, h in [(0.013, 0.707), (0.243, 1.161), (-0.053, 1.154)]], "d78527")
                for i in range(5):
                    h = 0.796 + i * 0.069
                    line([pt(0.011 - 0.008 * i, h, 0.007), pt(0.05 + 0.037 * i, h + 0.042, 0.007)], 0.006, "ffcb73")
                for u, h, c in [(0.037, 1.179, "f3958c"), (0.161, 1.197, "fff0bf"), (0.098, 1.314, "efb865")]:
                    oval(*pt(u, h, 0.009), 0.091, 0.084, 0.012, c, 9)


# Forecourt, drive and footway bend independently. Keep the two survey
# lines separate rather than extending a rectangle over the road.
def interpolate(knots, x):
    for (a, y), (b, z) in pairwise(knots):
        if x <= b:
            return y + (x - a) * (z - y) / (b - a)
    return knots[-1][1]


def boundary(x):
    return interpolate(
        [
            (-9.85, 2.01),
            (-5.63, 2.7),
            (-1.15, 3.31),
            (7.22, 3.87),
            (11.12, 4.13),
            (12.56, 4.16),
            (19.81, 4.25),
            (28.27, 4.35),
        ],
        x,
    )


def kerb(x):
    return interpolate(
        [
            (-9.84, 4.08),
            (-9.13, 4.41),
            (-8, 4.65),
            (-5.92, 4.85),
            (-3.32, 5.11),
            (2.37, 5.74),
            (7.07, 6.05),
            (12.31, 6.39),
            (16.79, 6.69),
            (18.46, 6.8),
            (19.78, 6.76),
            (32.76, 6.42),
        ],
        x,
    )


def pave(a, b, low, high, m, n, colours, h=0.046, gap=0.004):
    for i in range(m):
        for j in range(n):
            pts = []
            for l, r in [(0, 0), (0, 1), (1, 1), (1, 0)]:
                x = a + (b - a) * (i + l) / m + (1 - 2 * l) * gap
                d = low(x) + (high(x) - low(x)) * (j + r) / n + (1 - 2 * r) * gap
                pts.append((x, level(x, d) + h, d))
            face(pts, rng.choice(colours))


def edge(x):
    return -0.006


def back(x):
    return -9.367


def grass(x):
    return 1.163


part("Forecourt")
pave(-9.85, 27.54, edge, kerb, 44, 8, ["6e6964"], 0.03, 0)
pave(-9.85, -3.97, back, edge, 9, 13, ["706968"], 0.03, 0)
pave(-9.85, -3.97, back, grass, 14, 24, ["9a978e", "a19891", "99968e"])
pave(-9.85, -2.636, grass, boundary, 10, 5, ["708033", "778137", "687532"], 0.055, 0)
pave(-3.97, -2.636, edge, grass, 4, 3, ["827975", "89817a"])
pave(-2.636, 7.303, edge, boundary, 27, 13, ["837e7d", "8c8581", "877f7c", "8f8580"])
pave(7.303, 11.081, edge, boundary, 8, 6, ["747f38", "6c8038", "677932"], 0.047, 0)
pave(11.081, 27.54, edge, boundary, 37, 9, ["aaa59c", "9e9a93", "a9a198"])
part("Footway")
pave(-9.85, 27.54, boundary, lambda x: kerb(x) - 0.152, 124, 10, ["c2b9ae", "b7afa6", "bab1a6", "bcb3ab"])
pave(-9.85, 27.54, lambda x: kerb(x) - 0.15, kerb, 40, 1, ["a19d97", "b6afa4"], 0.05)
for i in range(40):
    a = -9.85 + i * 37.39 / 40
    b = a + 37.39 / 40
    face([(x, level(x, kerb(x)) + h, kerb(x)) for x, h in [(a, -0.138), (b, -0.138), (b, 0.05), (a, 0.05)]], "968e85")
for x, d, w in [(9.641, 2.763, 0.652), (3.313, 2.486, 0.241)]:
    y = level(x, d)
    box(x, y + 0.046, d, w, 0.03, w, "686661")
    box(x, y + 0.063, d, w - 0.039, 0.022, w - 0.039, "b7ac97")
    for j in range(8):
        box(x, y + 0.075, d + w * (j - 3.5) / 9, w - 0.092, 0.004, 0.008, stone)


def salon():
    # A shallow view through both sets of glazing. Freestanding black
    # café tables, high-backed orange and charcoal chairs, timber rail.
    part("Interior")
    box(4.102, 0.031, -2.032, 15.92, 0.048, 4.21, "948473")
    box(4.199, 2.743, -2.032, 15.92, 0.134, 4.21, "b9aaa0")
    for x in [-0.27, 7.889]:
        box(x, 1.389, -3.876, 6.812, 2.73, 0.087, "e8d4b8")
        box(x, 0.598, -3.715, 6.812, 1.09, 0.241, "676269")
        box(x, 1.122, -3.571, 6.812, 0.112, 0.058, "986340")
        for i in range(16):
            box(x + (i - 7.5) * 0.417, 1.932, -3.81, 0.193, 1.71, 0.072, "ef8944")
        for u in [-3.32, 3.32]:
            box(x + u, 1.385, -1.815, 0.073, 2.641, 3.592, "7c7068")
        for i in [-1, 1]:
            xx = 5.522 if x > 0 and i < 0 else x + i * 1.173
            for z in [-2.689, -1.022]:
                box(xx, 0.782, z, 0.724, 0.045, 0.737, "252229")
                rod((xx, 0.112, z), (xx, 0.758, z), 0.046, black)
                box(xx, 0.095, z, 0.436, 0.079, 0.436, black)
                for k in [-1, 1]:
                    c = "e07931" if (k * i > 0) == (z < -2) else "3d383a"
                    u = xx + k * 0.552
                    box(u, 0.499, z, 0.411, 0.069, 0.452, c)
                    box(u + k * 0.199, 0.683, z, 0.064, 0.466, 0.464, c)
                    for a in [-0.166, 0.166]:
                        for b in [-0.164, 0.164]:
                            rod((u + a, 0.076, z + b), (u + a * 0.814, 0.49, z + b * 0.852), 0.017, black, 5)
            rod((xx, 2.06, -2.685), (xx, 2.716, -2.685), 0.012, black)
            oval(xx, 2.011, -2.685, 0.099, 0.098, 0.099, "ffdb96")


salon()
with plane(-3.97, 0.04, -0.002433):
    part("Brick")
    windows = [(3.565, 2.51, 3.05, 4.831), (7.25, 0.68, 3.05, 4.831), (11.618, 2.397, 3.05, 4.831)]
    wall(
        0,
        16.45,
        low,
        2.832,
        [
            (0.79, 1, 0.056, 2.273),
            (3.704, 2.787, 0.065, 2.24),
            (11.894, 2.958, 0.065, 2.24),
            (15.61, 0.764, 0.056, 2.273),
        ],
        clay,
    )
    wall(0, 16.45, 2.832, 6.022, windows, clay)
    for i, p in enumerate(windows):
        panes(*p, 1 if i == 1 else 3, True)
    part("Garden")
    for i in range(19):
        u = (i - 9) / 15
        oval(11.618 + u, 3.674 + u * u, 0.094, 0.069, 0.083, 0.061, rng.choice(["4c5a27", "415224", "667137"]), 6)
    private(0.79, 1)
    private(15.61, 0.764)
    for i in range(3):
        panel(2.775 + i * 0.929, 0.929)
    panel(10.952, 1.074, True)
    panel(12.431, 1.884)
    part("Doors")
    for i in range(3):
        box(11.696 + i * 0.228, 0.31, -0.071, 0.199, 0.202, 0.012, "f0c248")
        oval(11.696 + i * 0.228, 0.32, -0.06, 0.061, 0.063, 0.006, "eee2c4", 7)
    for p in [(2.769, 1.238, 0.319, 0.18), (3.812, 1.351, 0.526, 0.301), (11.796, 1.273, 0.217, 0.279)]:
        notices(*p)
    for a, b in [(0.29, 1.29), (2.31, 5.098), (10.415, 13.373), (15.228, 15.992)]:
        slab(a, b, -0.109, 0.087, 0.089, 0.42, "a39e94")
    shutter(8.15, 12.58, 2.642)
    for x in [0.12, 16.302, 16.635]:
        rod((x, 0.047, 0.097), (x, 6.1, 0.097), 0.051, "b9b8b0")
        for y in [0.365, 3.059, 5.677]:
            rod((x, y, 0.097), (x, y + 0.067, 0.097), 0.061, zinc)

# South gable across the side drive. One narrow light and a wide
# return window, two timber screens under its short shade.
with plane(-3.97, 0.04, -pi / 2):
    part("Brick")
    wall(-9.449, 0, low, 2.931, [(-7.205, 2.817, 1.113, 2.273), (-1.519, 0.301, 0.109, 2.273)], clay)
    wall(-9.449, 0, 2.931, 6.022, [(-7.205, 2.764, 3.861, 4.812)], clay)
    # Cut through the gable. A full brick triangle hides the recessed light.
    wall(-5.4, -4.02, 6.022, 8.976, [(-4.71, 0.503, 6.773, 7.674)], clay)
    face([(-9.449, 6.022, 0), (-5.4, 6.022, 0), (-5.4, 8.976, 0)], clay)
    face([(-4.02, 6.022, 0), (0, 6.022, 0), (-4.02, 8.976, 0)], clay)
    face([(-5.4, 8.976, 0), (-4.02, 8.976, 0), (-4.724, 9.513, 0)], clay)
    panes(-7.205, 2.764, 3.861, 4.812, 3)
    panes(-4.71, 0.503, 6.773, 7.674, 1)
    panes(-1.519, 0.301, 0.109, 2.273, 1)
    panes(-7.205, 2.817, 1.113, 2.273, 3, False, "535a51")
    shutter(-7.205, 3.266, 2.65)
    part("Doors")
    for x in [-8.44, -6.152]:
        for a in [-0.544, 0.544]:
            box(x + a, 0.194, 0.46, 0.078, 0.171, 0.604, "544d48")
        box(x, 0.689, 0.47, 1.251, 0.903, 0.739, "696157")
        for i in range(13):
            box(x + (i - 6) * 0.096, 0.705, 0.852, 0.084, 0.947, 0.079, "cbb793")
        for u in [-0.63, 0.63]:
            box(x + u, 0.689, 0.46, 0.057, 0.917, 0.791, "e6d1b3")
        box(x, 1.181, 0.472, 1.351, 0.071, 0.862, "e4d7ba")

# Older grey-brown neighbour, with closed segmented doors where the
# 2022 approach still shows both counters open.
with plane(12.48, 0.08, 0.002656):
    part("Brick")
    wall(0, 15.06, low, 2.962, [(2.305, 2.79, 0, 2.591), (5.718, 1.57, 0.013, 2.962), (10.455, 3.674, 0, 2.591)], red)
    windows = [(2.305, 2.792, 3.894, 4.854), (5.718, 1.57, 2.962, 4.854), (10.456, 3.689, 3.894, 4.854)]
    wall(0, 15.06, 2.962, 5.931, windows, red)
    for i, p in enumerate(windows):
        if i != 1:
            panes(*p, 3)
    panes(5.718, 1.57, 0.013, 4.854, 1)
    part("Upper")
    for x in [5.218, 6.218]:
        box(x, 2.434, -0.009, 0.063, 4.841, 0.083, chalk)
        for h in [0.624, 1.279, 1.866, 2.912, 3.546, 4.198]:
            box(x + (0.143 if x > 5.718 else -0.143), h, -0.012, 0.269, 0.044, 0.058, chalk)
    for h in [3.116, 4.04]:
        box(5.718, h, -0.024, 1.003, 0.033, 0.04, "767577")
    box(6.033, 1.071, 0.041, 0.045, 0.58, 0.066, zinc)
    part("Doors")
    box(5.718, 2.181, -0.017, 1.57, 0.123, 0.099, chalk)
    for x, w in [(2.305, 2.79), (10.455, 3.674)]:
        frame(x, w, 0, 2.591, -0.074, "b9b0a7")
        for j in range(5):
            box(x, 0.26 + 0.517 * j, -0.099, w - 0.081, 0.499, 0.065, "ddd8d1")
    rod((13.48, 2.56, 0.078), (13.48, 2.983, 0.405), 0.026, zinc)
    oval(13.48, 3.07, 0.433, 0.353, 0.369, 0.111, "99938e")

part("Brick")
with plane(27.54, 0.04, pi / 2 + 0.1845):
    wall(0, 9.61, low, 5.931, [], red)
    face([(0, 5.931, 0), (9.61, 5.931, 0), (4.805, 9.441, 0)], red)
part("Brick")
for a, b, c in [(-3.966, 12.23, clay), (12.23, 25.78, red)]:
    slab(a, b, low, 5.941, -9.116, 0.31, c)
slab(17.53, 24.66, low, 3.4, -9.396, 0.97, red)


# Roof with two separate falls. Course battens under the photovoltaic
# field make visible rows where the modules step round the four lights.
def roof(left, right, backLeft, backRight, eave):
    high = eave + 3.496
    part("Roof")
    for d in [0.238, -9.558]:
        a, b = (left, right) if d > 0 else (backLeft, backRight)
        box((a + b) / 2, eave - 0.044, d, b - a, 0.173, 0.291, "514f53")
        rod((a, eave - 0.081, d), (b, eave - 0.081, d), 0.092, "686762", 10)
        m, n = (left + backLeft) / 2, (right + backRight) / 2
        face([(a, eave, d), (b, eave, d), (n, high, -4.66), (m, high, -4.66)], "4c505a")
        for j in range(1, 18):
            f = j / 18
            u = a + (m - a) * f
            v = b + (n - b) * f
            box((u + v) / 2, eave + 3.496 * f, d + (-4.66 - d) * f, v - u, 0.043, 0.075, "383d45")
    box((m + n) / 2, high, -4.66, n - m, 0.129, 0.19, "454347")


roof(-4.029, 12.48, -4.029, 12.23, 6.022)
roof(12.48, 27.631, 12.23, 25.841, 5.931)
part("Solar")


def onPitch(x, rise, h):
    return x, 6.022 + rise * 0.71376 + h, 0.238 - rise


def panelTop(x, w, r, b, y, c):
    face([onPitch(x + u * w / 2, v, y) for u, v in [(-1, r), (1, r), (1, b), (-1, b)]], c)


def skylight(x, dy=0):
    panelTop(x, 1.235, 0.397, 1.837, 0.178 + dy, "363740")
    panelTop(x, 1.126, 0.441, 1.783, 0.191 + dy, zinc)
    panelTop(x, 1.022, 0.505, 1.725, 0.203 + dy, "7891a1")
    panelTop(x, 1.019, 1.4 if x < 4 else 0.542, 1.724, 0.216 + dy, "908c85")
    rod(onPitch(x - 0.561, 1.805, 0.221 + dy), onPitch(x + 0.561, 1.805, 0.221 + dy), 0.052, "a2a3a2")


for i in range(9):
    x = 4.267 + (i - 4) * 1.681
    for j in range(3):
        if i % 2 and j == 0:
            skylight(x)
            continue
        a = 0.37 + j * 1.467
        panelTop(x, 1.657, a, a + 1.443, 0.174, "171c2b")
        for k in range(2):
            for m in range(2):
                r = a + 0.033 + m * 0.696
                panelTop(x + (k - 0.5) * 0.795, 0.781, r, r + 0.683, 0.188, rng.choice(["303853", "323b56", "333d5b"]))
        rod(onPitch(x - 0.826, a, 0.149), onPitch(x + 0.826, a, 0.149), 0.039, "242635", 5)
for x in [14.412, 23.776]:
    skylight(x, -0.097)

bench(2.927, 0.562)
bench(5.346, 0.558)
bench(0.342, 2.025, pi / 2)
part("Benches")
for x in [3.927, 4.364]:
    for d in [0.442, 0.835]:
        box(x, 0.274, d, 0.031, 0.491, 0.059, chalk)
    box(x, 0.64, 0.412, 0.037, 0.459, 0.048, chalk)
    box(x, 0.681, 0.629, 0.053, 0.041, 0.421, chalk)
box(4.151, 0.472, 0.631, 0.495, 0.046, 0.482, chalk)
box(4.151, 0.823, 0.413, 0.493, 0.218, 0.048, chalk)
box(1.088, 0.412, 0.641, 0.51, 0.765, 0.486, "473f3f")
box(1.088, 0.798, 0.661, 0.549, 0.092, 0.571, "22626a")
box(1.088, 0.863, 0.659, 0.433, 0.076, 0.443, "243339")
shrub(-0.213, 1.94, 0.412, 0.663, 2.504)
shrub(12.348, 2.143, 0.439, 0.602, 3.951)
part("Garden")
for x in [12.072, 12.623]:
    box(x, 0.085, 2.142, 0.103, 0.293, 4.056, "b3a68e")
for x, d, yaw, back in [
    (-7.397, 1.405, -0.457, True),
    (-5.511, 1.754, -0.545, True),
    (-3.784, 2.111, -0.507, False),
    (-0.074, 3.039, -0.641, False),
    (10.726, 3.61, 1.113, True),
]:
    flag(x, d, yaw, back)
# WPI 231542 at the corner of the drive. The wires outside
# the parcel continue beyond this model.
part("Pole")
rod((-9.6, -0.131, 2.48), (-9.6, 7.136, 2.48), 0.106, "706758", 10)
for h in [1.01, 1.523, 4.94, 5.859, 6.499, 6.914]:
    rod((-9.6, h, 2.48), (-9.6, h + 0.061, 2.48), 0.128, "605b55")
box(-9.593, 1.346, 2.599, 0.25, 0.487, 0.117, "615e56")
box(-9.593, 1.346, 2.665, 0.201, 0.431, 0.027, "514f48")
for h in [5.102, 6.694]:
    box(-9.601, h, 2.481, 0.075, 0.069, 0.818, "665b50")
    for d in [2.135, 2.828]:
        rod((-9.601, h, d), (-9.601, h + 0.171, d), 0.043, "474340")
export("Xocolata")
