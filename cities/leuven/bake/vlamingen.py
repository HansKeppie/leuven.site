"""Printing Shop at Vlamingenstraat 2.

blender -b --factory-startup --python cities/leuven/bake/vlamingen.py

X increases towards Tiensestraat, D towards the square and Y up.
Keep the shop, its two returns and the missing wing at 96 together.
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

rng = Random(219)
black, zinc, chalk, warm, stone = "1b1a20", "999b9b", "eeeae0", "ded1bc", "898580"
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
    [406, 376, 346, 315, 286, 278, 270, 262, 254, 246, 238, 228, 216, 203, 191, 178, 175, 173, 172, 159, 141, 123],
    [383, 353, 323, 292, 267, 259, 251, 243, 235, 227, 216, 203, 191, 178, 165, 153, 151, 150, 149, 147, 129, 111],
    [360, 330, 300, 270, 248, 240, 232, 224, 215, 203, 190, 178, 165, 153, 140, 129, 128, 127, 125, 124, 117, 99],
    [337, 307, 277, 247, 230, 222, 214, 202, 190, 177, 165, 152, 140, 127, 115, 106, 105, 103, 102, 101, 99, 87],
    [314, 284, 254, 224, 211, 202, 190, 177, 165, 152, 139, 127, 114, 102, 89, 83, 82, 80, 79, 77, 76, 74],
    [291, 261, 231, 201, 189, 177, 164, 152, 139, 127, 114, 102, 89, 77, 64, 60, 58, 57, 55, 54, 53, 51],
    [269, 238, 208, 176, 164, 151, 139, 126, 114, 101, 89, 76, 64, 51, 39, 36, 35, 34, 32, 31, 29, 28],
    [246, 213, 178, 151, 139, 126, 113, 101, 88, 76, 63, 51, 38, 26, 14, 13, 12, 10, 9, 7, 6, 5],
    [218, 183, 149, 126, 113, 101, 88, 76, 63, 51, 38, 26, 13, 0, -9, -10, -12, -13, -14, -16, -17, -19],
    [189, 154, 119, 100, 88, 75, 63, 50, 38, 25, 13, 0, -12, -25, -32, -33, -35, -36, -38, -39, -41, -42],
    [159, 124, 90, 75, 62, 50, 37, 25, 12, 0, -13, -25, -38, -50, -55, -57, -58, -60, -61, -62, -64, -65],
    [130, 95, 62, 50, 37, 25, 12, 0, -13, -26, -38, -51, -63, -76, -79, -80, -81, -83, -84, -86, -87, -88],
    [100, 65, 37, 24, 12, -1, -13, -26, -38, -51, -63, -76, -88, -101, -102, -103, -105, -106, -108, -109, -110, -111],
    [71, 36, 11, -1, -14, -26, -39, -51, -64, -76, -89, -101, -114, -124, -125, -127, -128, -129, -131, -132, -132, -131],
    [41, 6, -14, -26, -39, -52, -64, -77, -89, -102, -114, -127, -139, -147, -148, -150, -151, -153, -154, -153, -152, -151],
    [12, -23, -39, -52, -64, -77, -89, -102, -114, -127, -139, -152, -165, -170, -172, -173, -175, -175, -174, -173, -172, -171],
]
# fmt: on
@contextmanager
def edge(p, q):
    u, d = p
    v, e = q
    with plane(u, d, atan2(d - e, v - u)):
        yield hypot(v - u, e - d)


render, trim, wine, red = "d8d5c3", "f7f5eb", "74323c", "662934"
yellow, gold, navy, blue = "ffdf32", "f7cf28", "17203f", "39649a"
iron, shadow, slate, clay = "3b3b40", "635854", "4f4b4c", "b45b34"
front = [(-10.26, -8.35), (-7.90, -4.41), (-3.24, 0), (3.28, 0), (16.42, 0)]
turn = [front[-1], (17.29, -4.88), (17.99, -10.75)]


def lettering(word, x, y, d, w, h, c=navy, lean=0.039):
    # Sloped capitals on the print shop and the two faces of its vertical box.
    first = len(mesh.vertices)
    sign(word, x, y, d, w, h, c)
    for i in range(first, len(mesh.vertices)):
        u, v, t = mesh.vertices[i]
        mesh.vertices[i] = u + (t - y) * lean, v, t


def printer(x, y, d, w):
    # A fanned copy stack, raised lid, paper slot and a tiny control panel.
    def sheet(poly, c, t):
        face([(x + u * w, y + h * w, d + t * 0.0015) for u, h in poly], c)

    for i, col in enumerate([navy, trim, navy, "62cce3", navy]):
        t = i * 0.046
        sheet([(-0.49, -0.085 + t), (-0.052, -0.311 + t), (0.464, -0.161 + t), (0.056, 0.123 + t)], col, i)
    sheet([(-0.453, 0.108), (0.054, 0.301), (0.43, 0.198), (-0.041, -0.096)], "bfe5e7", 5)
    sheet([(-0.435, 0.157), (0.047, 0.356), (0.383, 0.247), (-0.086, 0.034)], navy, 6)
    sheet([(-0.398, 0.162), (0.042, 0.328), (0.329, 0.244), (-0.078, 0.062)], "47afda", 7)
    sheet([(-0.308, 0.165), (-0.185, 0.224), (-0.018, 0.162), (-0.141, 0.106)], trim, 8)
    sheet([(-0.037, -0.179), (0.417, -0.041), (0.417, 0.029), (-0.037, -0.103)], "55bed3", 9)
    for i in range(3):
        box(
            x + (0.227 + 0.047 * i) * w, y + (-0.058 + 0.016 * i) * w, d + 0.016, 0.021 * w, 0.021 * w, 0.003, gold
        )


def lightbox():
    part("Sign")
    box(0.036, 3.126, 0.093, 6.069, 0.919, 0.191, "bcb7aa")
    box(0.036, 3.13, 0.185, 5.984, 0.811, 0.038, yellow)
    for y, c in [(2.70, "d5d3c8"), (3.553, trim)]:
        box(0.036, y, 0.197, 6.041, 0.051, 0.056, c)
    box(0.036, 3.64, 0.173, 6.244, 0.113, 0.368, "9c9b95")
    box(0.036, 3.684, 0.329, 6.27, 0.048, 0.118, trim)
    lettering("PRINTING SHOP", -1.553, 3.142, 0.208, 2.597, 0.314)
    printer(0.145, 3.115, 0.21, 0.768)
    lettering("COPY CENTER", 1.745, 3.144, 0.208, 2.342, 0.297)

    # Blade perpendicular to the diagonal wall, just before the downpipe.
    with edge(front[1], front[2]) as w:
        with plane(w - 0.26, 0):
            part("Blade")
            for y in [4.091, 6.198]:
                box(0, y, 0.131, 0.099, 0.085, 0.276, iron)
                box(0, y, 0.029, 0.223, 0.171, 0.098, black)
            box(0, 5.141, 0.712, 0.186, 2.214, 1.173, "ada8a2")
            box(0, 5.141, 0.705, 0.177, 2.189, 1.212, "8b8481")
            for side in [-1, 1]:
                with plane(side * 0.096, 0.71, side * pi / 2):
                    box(0, 5.141, 0, 1.111, 2.14, 0.017, gold)
                    box(0, 4.167, 0.011, 1.108, 0.181, 0.009, navy)
                    printer(0, 5.826, 0.012, 0.849)
                    for text, y, h in [
                        ("PRINTING SHOP", 5.443, 0.105),
                        ("COPY", 5.08, 0.349),
                        ("CENTER", 4.643, 0.253),
                    ]:
                        lettering(text, 0, y, 0.015, 1.007, h)
                    for x in [-0.468, 0.468]:
                        for y in [4.156, 6.14]:
                            box(x, y, 0.021, 0.022, 0.023, 0.007, zinc)


def side_note(x):
    box(x, 1.455, -0.078, 0.764, 0.476, 0.014, gold)
    for j in range(2):
        text = "De beste service" if not j else "aan de laagste prijs"
        start = len(mesh.vertices)
        sign(text, x, 1.505 - j * 0.102, -0.068, 0.625 if j else 0.547, 0.073, navy)
        for k in range(start, len(mesh.vertices)):
            u, v, t = mesh.vertices[k]
            mesh.vertices[k] = u, v, t + (u - x) * 0.386


def display(x, w):
    # The photos show the rows of yellow lettering. The small copy
    # follows a selection of services from the operator's directory.
    screen(x, w, 0.783, 2.574, -0.055, "3d464a")
    part("Frames")
    frame(x, w, 0.749, 2.63, -0.066, iron, 0.042)
    frame(x, w + 0.085, 0.713, 2.671, 0.017, trim, 0.056)
    box(x, 0.744, 0.077, w + 0.094, 0.067, 0.1, trim)
    part("Sign")
    box(x, 1.043, -0.042, w - 0.095, 0.46, 0.014, gold)
    sign("De beste service", x, 1.119, -0.031, w * 0.752, 0.106, navy)
    sign("aan de laagste prijs", x, 0.966, -0.031, w * 0.849, 0.104, navy)
    lines = (
        ["KOPIËREN", "PRINTEN", "KLEUR", "ZWART-WIT", "SCANNEN"]
        if x < 0
        else ["EINDWERKEN", "INBINDEN", "BROCHURES", "A4 / A3", "PDF"]
    )
    for j, text in enumerate(lines):
        width = 0.087 * len(text)
        sign(text, x - w * 0.338 + width / 2, 2.351 - j * 0.169 - (j // 2) * 0.063, -0.042, width, 0.098, yellow)
    part("Inside")
    box(x, 1.39, -1.513, w + 0.771, 2.92, 0.109, "232222")
    for j in [-1, 1]:
        box(x + j * w * 0.687, 1.556, -1.014, 0.077, 2.981, 1.636, "3f3631")
    box(x, 0.928, -0.909, w + 0.159, 0.755, 0.543, "555353")
    box(x, 1.314, -0.885, w + 0.255, 0.069, 0.612, "8e7765")
    for i in range(4):
        box(x + 0.333, 1.37 + i * 0.065, -0.952, 0.35, 0.056, 0.282, ["887b5c", "766453"][i % 2])


def doorway():
    part("Stone")
    slab(-0.821, 0.821, -0.15, 0.146, 0.374, 0.563, "9b978f")
    slab(-0.836, 0.836, 0.125, 0.166, 0.393, 0.571, "b9b4a9")
    part("Inside")
    box(0, 0.122, -1.886, 2.03, 0.07, 3.6, "8e8a77")
    box(0, 1.371, -3.277, 2.41, 2.729, 0.082, "39332d")
    # Low counter, paper and near-black copier lid seen behind the door.
    box(0.324, 0.621, -2.163, 0.686, 0.945, 0.54, "887e71")
    for j in range(3):
        box(0.324, 0.327 + j * 0.216, -1.893, 0.642, 0.194, 0.029, "9e9886")
        box(0.324, 0.386 + j * 0.216, -1.873, 0.23, 0.033, 0.021, shadow)
    box(0.32, 1.125, -2.165, 0.707, 0.073, 0.571, iron)
    part("Doors")
    frame(0, 1.419, 0.164, 2.634, -0.139, trim, 0.076)
    box(0.003, 0.438, -0.142, 1.323, 0.478, 0.071, "dfdfd6")
    box(0.003, 2.446, -0.142, 1.323, 0.312, 0.071, "dfdfd6")
    box(-0.306, 1.437, -0.123, 0.081, 2.382, 0.102, trim)
    frame(0.155, 0.964, 0.179, 2.536, -0.096, trim, 0.07)
    frame(0.155, 0.863, 0.637, 2.321, -0.084, chalk, 0.054)
    screen(-0.502, 0.258, 0.671, 2.315, -0.133, "3c444b")
    screen(0.158, 0.795, 0.67, 2.281, -0.109, "3d424b")
    part("Doors")
    for y in [1.01, 1.347]:
        rod((-0.283, y, -0.074), (-0.283, y, 0.072), 0.016, zinc)
    rod((-0.283, 1.006, 0.076), (-0.283, 1.356, 0.076), 0.021, "a6abb0", 12)
    box(-0.283, 0.918, -0.052, 0.044, 0.086, 0.029, iron)
    for y in [0.279, 1.277, 2.348]:
        rod((0.628, y, -0.046), (0.628, y + 0.104, -0.046), 0.014, zinc)
    # Notice sheet clipped in the glass and a circular warning sticker.
    part("Sign")
    box(0.153, 1.698, -0.097, 0.513, 0.742, 0.009, "eaece0")
    box(0.153, 1.956, -0.09, 0.49, 0.147, 0.009, yellow)
    printer(-0.029, 1.954, -0.081, 0.129)
    sign("Printing Shop", 0.209, 1.96, -0.081, 0.332, 0.07, navy)
    for i in range(7):
        y = 1.829 - 0.061 * i
        for x, w in [(0.027, 0.124), (0.232, 0.173)]:
            box(x, y, -0.09, w, 0.011, 0.003, iron if i < 5 else "ad553a")
    box(0.153, 1.377, -0.093, 0.486, 0.023, 0.01, yellow)
    box(0.182, 1.093, -0.098, 0.214, 0.252, 0.011, chalk)
    for i in range(4):
        box(0.182, 1.159 - i * 0.035, -0.09, 0.164, 0.009, 0.006, stone)
    box(-0.502, 1.656, -0.118, 0.173, 0.282, 0.013, trim)
    rod((-0.502, 1.687, -0.114), (-0.502, 1.687, -0.1), 0.065, "b63832", 18)
    box(-0.502, 1.687, -0.098, 0.102, 0.016, 0.006, trim)
    for i in range(2):
        box(-0.502, 1.578 - i * 0.021, -0.107, 0.145, 0.011, 0.007, iron)


def shopfront():
    part("Lime")
    wall(-3.24, 3.28, -0.234, 0.724, [(0, 1.41, 0.039, 0.724)], wine)
    wall(
        -3.24,
        3.28,
        0.724,
        3.747,
        [(-1.967, 1.606, 0.779, 2.614), (0, 1.41, 0.724, 2.62), (1.953, 1.544, 0.779, 2.614)],
        render,
    )
    part("Frames")
    for a, b in [(-3.24, -0.753), (0.753, 3.28)]:
        slab(a, b, 0.607, 0.681, 0.094, 0.142, red)
        slab(a, b, 0.675, 0.745, 0.093, 0.132, wine)
    box(0.021, 2.64, 0.037, 5.871, 0.075, 0.142, trim)
    for x, w in [(-1.967, 1.606), (1.953, 1.544)]:
        display(x, w)
    doorway()
    lightbox()


def sash(x, w, lo, hi, decorated=False):
    # A shallow segmental head cuts through the front face of the reveal.
    part("Glass")
    box(x, (lo + hi) / 2, -0.178, w - 0.055, hi - lo - 0.061, 0.044, "84929b")
    part("Frames")
    frame(x, w, lo, hi, -0.125, "dedcd3", 0.062)
    box(x, (lo + hi) / 2, -0.091, 0.033, hi - lo - 0.092, 0.059, trim)
    for i in [1, 2, 3]:
        box(x, lo + (hi - lo) * i / 4, -0.092, w - 0.116, 0.028, 0.043, trim)
    for y, h, depth, c in [(lo - 0.04, 0.075, 0.239, wine), (lo - 0.085, 0.027, 0.161, red)]:
        box(x, y, 0.012, w + 0.203, h, depth, c)
    for j in range(10):

        def arc(i, y0, z):
            a = i / 5 - 1
            return x + a * w / 2, y0 - 0.069 * a * a, z

        a, b = arc(j, hi, 0.002), arc(j + 1, hi, 0.002)
        p, q = arc(j, hi, -0.145), arc(j + 1, hi, -0.145)
        face([a, b, (b[0], hi, 0.002), (a[0], hi, 0.002)], render)
        face([p, q, b, a], "8d887d")
        if decorated:
            rod((a[0], a[1] + 0.117, 0.035), (b[0], b[1] + 0.117, 0.035), 0.049, chalk, 5)
    if decorated:
        for i in [-1, 1]:
            box(x + i * 0.246, hi + 0.194, 0.025, 0.527, 0.051, 0.094, "cbc6b4", -0.089 * i)
            box(x + i * 0.176, hi + 0.281, 0.047, 0.349, 0.041, 0.087, render, -0.146 * i)
        box(x, hi + 0.208, 0.056, 0.127, 0.189, 0.124, chalk, 0.742)
        rod((x, hi + 0.204, 0.061), (x, hi + 0.204, 0.172), 0.057, render, 9)


def pipe(x):
    part("Frames")
    line([(x, -0.041, 0.039), (x, 6.311, 0.039), (x, 6.555, 0.162)], 0.043, "a49f94")
    for y in [0.439, 2.067, 3.54, 5.698]:
        box(x, y, 0.042, 0.113, 0.044, 0.116, "7e786e")


def upper(w, xs, window, ornament=False):
    part("Lime")
    wall(0, w, 3.747, 6.672, [(x, window, 3.919, 5.745) for x in xs], render)
    for x in xs:
        sash(x, window, 3.919, 5.745, ornament)
    part("Frames")
    if ornament:
        for y in [6.083, 6.156]:
            box(w / 2, y, 0.011, w, 0.061, 0.037, "c4c0af")
    line([(0, 3.782, 0.046), (0.281 * w, 3.758, 0.046), (0.741 * w, 3.719, 0.046), (w, 3.782, 0.046)], 0.017, iron)


def returns():
    with edge(front[0], front[1]) as w:
        upper(w, [0.922, 2.514], 0.919, True)
        pipe(0.016)
        windows = [(0.891, 0.774, 1.203, 2.683), (2.322, 0.844, 1.203, 2.683)]
        part("Lime")
        wall(0, w, -0.119, 1.133, [(3.882, 1.031, 0.15, 1.133)], wine)
        wall(0, w, 1.133, 3.747, [*windows, (3.882, 1.031, 1.133, 2.845)], "cbc7b5")
        for hole in windows:
            sash(*hole)
        part("Doors")
        box(3.882, 1.496, -0.189, 1.039, 2.677, 0.037, "43413f")
        box(3.882, 1.253, -0.091, 0.914, 2.192, 0.064, "dad9cf")
        frame(3.882, 1.07, 0.154, 2.867, -0.009, trim, 0.091)
        frame(3.882, 0.884, 0.193, 2.329, -0.044, chalk, 0.034)
        box(3.882, 2.337, -0.016, 0.944, 0.099, 0.063, trim)
        box(3.882, 1.038, -0.038, 0.251, 0.051, 0.032, stone)
        sign("2", 4.292, 1.841, 0.037, 0.055, 0.079, shadow)
        line(
            [(3.552, 1.129, -0.061), (3.552, 1.129, 0.032), (3.552, 1.407, 0.032), (3.552, 1.407, -0.061)],
            0.013,
            zinc,
        )
        box(3.882, 0.185, 0.021, 1.025, 0.089, 0.238, shadow)
        part("Glass")
        box(3.882, 2.587, -0.131, 0.949, 0.49, 0.038, "384149")
        part("Frames")
        box(3.181, 1.433, 0.034, 0.08, 0.14, 0.077, "b19b54")
        for x in [1.525, 2.965]:
            box(x, 0.887, 0.011, 0.197, 0.132, 0.031, "4d4043")
            for i in range(4):
                box(x, 0.841 + 0.029 * i, 0.031, 0.216, 0.013, 0.018, wine)
    with edge(front[1], front[2]) as w:
        upper(w, [1.423, 3.463, 5.313], 0.943)
        part("Lime")
        slab(0, w, -0.163, 1.137, 0, 0.341, wine)
        xs = [1.369, 3.42, 5.337]
        wall(0, w, 1.137, 3.747, [(x, 0.918, 1.153, 2.86) for x in xs], render)
        for i, x in enumerate(xs):
            sash(x, 0.918, 1.159, 2.86)
            part("Shutters")
            side_note(x)
            box(x, 2.748, -0.019, 0.946, 0.162, 0.13, "e3e1da")
            box(x, 2.66, -0.014, 0.921, 0.022, 0.097, "9b9285")
            if i < 2:
                box(x, 2.166, -0.044, 0.853, 0.981, 0.054, "928d83")
                for k in range(23):
                    box(x, 1.706 + k * 0.0419, -0.009, 0.863, 0.038, 0.03, "e4e0d9" if k % 4 else "dbd8d1")
                box(x, 1.682, -0.008, 0.879, 0.035, 0.041, "bcb6aa")
        part("Sign")
        box(0.566, 3.599, 0.022, 0.966, 0.208, 0.069, "33465e")
        box(0.566, 3.599, 0.063, 0.929, 0.181, 0.019, trim)
        box(0.566, 3.599, 0.078, 0.911, 0.164, 0.015, "184688")
        sign("VLAMINGENSTRAAT", 0.566, 3.593, 0.089, 0.796, 0.064, trim)
        part("Frames")
        box(0.022, 3.761, 0.046, 0.179, 0.154, 0.167, stone)
        line(
            [
                (0.024, 3.708, 0.132),
                (-0.052, 3.516, 0.109),
                (-0.029, 3.419, 0.08),
                (0.013, 3.451, 0.047),
                (0.013, 0.066, 0.047),
            ],
            0.014,
            iron,
        )
        box(w - 0.545, 3.713, 0.033, 0.116, 0.158, 0.099, iron)
    with edge(front[2], front[3]) as w:
        upper(w, [0.774, 2.407, 4.055], 1.007)
        pipe(0.057)


def windbreak(p, q):
    with edge(p, q) as w:
        part("Screen")
        box(w / 2, 1.264, 0, w, 1.654, 0.016, "96b4bf")
        part("Terrace")
        for x in [0, w]:
            box(x, 0.95, 0, 0.067, 2.292, 0.074, iron)
        for y in [0.026, 0.523, 1.043, 1.567, 2.096]:
            box(w / 2, y, 0, w, 0.054, 0.06, iron)
        box(w / 2, 0.27, 0, w - 0.044, 0.436, 0.027, "adae9c")
        for a in [0, pi]:
            with plane(w / 2, 0, a):
                box(0, 0.27, 0.019, 0.448, 0.144, 0.009, "a14036")
                sign("STELLA", 0, 0.276, 0.028, 0.397, 0.088, chalk)


def restaurant():
    # The unmodelled wing at 96 joins the print shop directly below the
    # skylight. Recesses in the wall are behind the rolled-up canopy.
    part("Lime")
    xs = [4.925, 8.243, 11.548, 15.383]
    c = "e4e0d3"
    wall(3.28, 16.42, -0.238, 3.718, [(x, 1.179, 0.712 if i < 3 else -0.095, 2.646) for i, x in enumerate(xs)], c)
    wall(3.28, 16.42, 3.718, 6.68, [(x, 1.136, 3.885, 5.728) for x in xs], c)
    for i, x in enumerate(xs):
        door = i == 3
        lo = -0.046 if door else 0.709
        part("Glass")
        box(x, (lo + 2.644) / 2, -0.153, 1.156, 2.64 - lo, 0.043, "384245")
        box(x, 4.806, -0.146, 1.135, 1.842, 0.042, "4c575c")
        part("Terrace")
        frame(x, 1.171, lo, 2.646, -0.088, black, 0.084)
        box(x, 2.019 if door else 1.65, -0.072, 1.104, 0.066, 0.08, black)
        if door:
            line(
                [
                    (x - 0.459, 1.06, -0.061),
                    (x - 0.459, 1.06, 0.091),
                    (x - 0.459, 1.449, 0.091),
                    (x - 0.459, 1.449, -0.061),
                ],
                0.023,
                zinc,
            )
        frame(x, 1.149, 3.874, 5.729, -0.083, black, 0.064)
        box(x, 4.802, -0.062, 0.056, 1.771, 0.061, black)
        box(x, 3.822, 0.006, 1.278, 0.113, 0.185, "868377")
        box(x, 2.734, 0.011, 1.524, 0.176, 0.133, "bcb6a6")
        box(x, 2.809, 0.054, 1.668, 0.058, 0.164, "ccc9ba")
        if not door:
            box(x, 0.676, 0.021, 1.348, 0.074, 0.134, zinc)
        for dx in [-0.84, 0.84]:
            for y in [1.696, 2.528, 5.858]:
                box(x + dx, y, 0.041, 0.041, 0.147, 0.079, zinc)
    part("Terrace")
    box(9.747, 3.244, 0.501, 12.888, 0.119, 1.079, iron)
    box(9.747, 3.18, 1.059, 12.922, 0.212, 0.126, black)
    box(9.747, 3.182, 1.127, 1.03, 0.168, 0.044, chalk)
    sign("GAINSBOURG", 9.747, 3.184, 1.155, 0.917, 0.097, iron)
    for x in [3.668, 7.011, 10.899, 14.861]:
        box(x, 2.84, 0.159, 0.138, 0.736, 0.189, iron)
        rod((x, 2.667, 0.25), (x, 3.173, 0.976), 0.044, iron)
    for x in [4.085, 6.864, 10.076, 12.895, 14.617]:
        box(x, 2.691, 0.307, 0.81, 0.161, 0.223, "3d3936")
        box(x, 2.651, 0.424, 0.649, 0.064, 0.03, "75635a")
        for dx in [-0.216, 0.216]:
            rod((x + dx, 2.748, 0.328), (x + dx, 3.167, 0.37), 0.023, black)
    # Continuous timber seat below the three panes.
    for i in range(3):
        box(8.013, 0.443, 0.116 + i * 0.169, 8.942, 0.054, 0.161, "765033")
    for i in range(5):
        box(8.013, 0.016 + i * 0.087, 0.462, 8.879, 0.075, 0.06, ["95633d", "845538"][i % 2])
    for u, v in [(3.42, 6.44), (16.23, 14.81)]:
        windbreak((u, 0), (u, 3.59))
        windbreak((u, 3.59), (v, 3.59))
    for x in [8.04, 8.96]:
        part("Terrace")
        box(x, 0.308, 3.68, 0.81, 0.793, 0.78, iron)
        box(x, 0.688, 3.68, 0.843, 0.081, 0.817, "4c4947")
        box(x, 0.729, 3.68, 0.761, 0.042, 0.758, "332621")
        for _ in range(19):
            u, v = x + rng.uniform(-0.278, 0.278), 3.68 + rng.uniform(-0.259, 0.259)
            end = (u + rng.uniform(-0.223, 0.223), rng.uniform(0.974, 1.541), v + rng.uniform(-0.241, 0.241))
            rod((u, 0.692, v), end, 0.013, "445129", 5)
            part("Topiary")
            mesh.oval(*end, 0.113, 0.168, 0.115, rng.choice(["4c6229", "6a8347", "5f7632"]), 5)
    # Return towards 94. The spacing past the corner is approximate.
    for p, q in pairwise(turn):
        with edge(p, q) as w:
            part("Lime")
            for lo, hi, base, top in [(0.713, 2.642, -0.31, 3.706), (3.882, 5.73, 3.706, 6.68)]:
                wall(0, w, base, top, [(x, 1.156, lo, hi) for x in [w * 0.25, w * 0.75]], c)
                for x in [w * 0.25, w * 0.75]:
                    part("Glass")
                    box(x, (lo + hi) / 2, -0.134, 1.117, hi - lo, 0.072, "414649")
                    part("Terrace")
                    frame(x, 1.156, lo, hi, -0.069, iron)
                    box(x, lo - 0.035, 0.013, 1.296, 0.087, 0.194, "a39e94")
                    box(x, (lo + hi) / 2, -0.04, 0.047, hi - lo, 0.038, iron)
                    box(x, hi - 0.613, -0.04, 1.079, 0.062, 0.047, iron)
                part("Lime")


def roof():
    # Keep one continuous ridge around the crooked roof. Blend the
    # individual slate runs into the fan at each change of direction.
    part("Roof")
    ridge = [(-7.503, -10.0), (-5.603, -6.73), (-2.038, -3.22), (3.44, -3.22), (13.71, -3.22)]
    back = [(-5.52, -11.19), (-3.85, -8.972), (-1.3, -6.192), (3.68, -6.197), (12.614, -6.224)]

    def at(p, y):
        return p[0], y, p[1]

    def panel(a, b, c, d, shade):
        lo, hi = 6.671, 8.886

        def p(x, y, h=0):
            return tuple(
                (1 - y) * (u * (1 - x) + v * x) + y * (s * (1 - x) + t * x) + bias
                for u, v, s, t, bias in zip(at(a, lo), at(b, lo), at(c, hi), at(d, hi), (0, h, 0))
            )

        face([p(0, 0), p(1, 0), p(1, 1), p(0, 1)], shade)
        n = round(hypot(a[0] - b[0], a[1] - b[1]) / 0.211)
        light, dark = ("625f61", "373638") if shade == slate else ("d17c4d", "8e412a")
        for i in range(n):
            x = (i + 0.5) / n
            face([p(x - 0.16 / n, 0), p(x, 0, 0.048), p(x, 1, 0.048), p(x - 0.16 / n, 1)], light)
            face([p(x, 0, 0.048), p(x + 0.16 / n, 0), p(x + 0.16 / n, 1), p(x, 1, 0.048)], dark)
        for i in range(13):
            y = (i + 0.2) / 13
            face([p(0, y, 0.003), p(1, y, 0.003), p(1, y + 0.012, 0.004), p(0, y + 0.012, 0.004)], dark)
        rod(p(0, 1), p(1, 1), 0.108, shade)
        rod(p(0, 0), p(0, 1), 0.064, shade)
        return p

    for j in range(len(ridge) - 1):
        a, b = front[j : j + 2]
        c, d = ridge[j : j + 2]
        colour = slate if j < 3 else clay
        p = panel(a, b, c, d, colour)
        panel(back[j], back[j + 1], c, d, colour)
        for x in [[], [0.52], [0.291, 0.713], [0.588]][j]:
            for delta, h, col in [(1, 0.093, iron), (0.935, 0.105, zinc), (0.847, 0.114, "617582")]:
                t = 0.55 * delta / hypot(b[0] - a[0], b[1] - a[1])
                y0, y1 = 0.495 - 0.145 * delta, 0.495 + 0.145 * delta
                face([p(x - t, y0, h), p(x + t, y0, h), p(x + t, y1, h), p(x - t, y1, h)], col)
    hip = at(ridge[-1], 8.886)
    for a, b in pairwise([front[-1], turn[1], (17.45, -6.224), back[-1]]):
        face([at(a, 6.671), at(b, 6.671), hip], clay)
        rod(at(a, 6.671), hip, 0.076, clay)
    for a, b in pairwise(front + [turn[1], (17.45, -6.224)]):
        with edge(a, b) as w:
            box(w / 2, 6.531, 0.067, w + 0.126, 0.211, 0.363, iron)
            box(w / 2, 6.672, 0.151, w + 0.168, 0.121, 0.262, black)
            rod((-0.048, 6.719, 0.245), (w + 0.076, 6.719, 0.245), 0.057, iron)
    part("Lime")
    face([at(front[0], 6.655), at(back[0], 6.655), at(ridge[0], 8.886)], render)
    for a, b in pairwise(back + [(17.45, -6.224)]):
        with edge(a, b) as w:
            slab(-0.082, w + 0.081, -0.187, 6.681, 0.013, 0.21, "b2ab9b")
    part("Roof")
    face(
        [
            at(v, 6.662)
            for v in [
                (12.614, -6.224),
                (17.45, -6.224),
                turn[2],
                (10.28, -11.51),
                (-1.93, -14.28),
                (-3.97, -8.79),
                (-1.3, -6.192),
            ]
        ],
        "716b65",
    )
    box(-6.619, 8.866, -8.829, 0.582, 0.859, 0.523, "906047")
    box(-6.619, 9.289, -8.829, 0.662, 0.09, 0.62, "aa9280")
    box(11.624, 8.733, -3.418, 0.691, 0.931, 0.647, "a7734b")
    box(11.624, 9.195, -3.418, 0.753, 0.137, 0.712, "754c35")


def sidewalk():
    # Keep the existing setts on both sides. Fit pale bands and
    # joints to WGO 4263282 / 4263279 as the street opens out.
    part("Footway")
    street = [
        (-12.49, -9.1),
        (-9.4, -4.57),
        (-1.38, 7.18),
        (-0.68, 7.91),
        (0.05, 8.59),
        (0.89, 9.12),
        (1.86, 9.38),
        (10.78, 10.67),
        (11.6, 11.06),
        (12.86, 11.04),
        (14.4, 10.69),
        (15.82, 10),
        (17.01, 8.96),
        (17.92, 7.67),
        (18.42, 6.17),
        (18.83, 3.19),
        (19.35, -0.7),
        (19.57, -2.1),
    ]

    def tangent(i):
        a, b = street[max(0, i - 1)], street[min(len(street) - 1, i + 1)]
        return atan2(b[1] - a[1], b[0] - a[0])

    for j, ((x, d), (x1, d1)) in enumerate(pairwise(street)):
        length = hypot(x1 - x, d1 - d)
        n = max(1, round(length / 0.926))

        def p(t, r, h):
            # Positive offsets run into the footway.
            a = tangent(j) * (1 - t) + t * tangent(j + 1)
            u = x + (x1 - x) * t + r * sin(a)
            v = d + (d1 - d) * t - r * cos(a)
            return u, level(u, v) + h, v

        face([p(0, -0.076, 0.016), p(1, -0.076, 0.016), p(1, 0.272, 0.016), p(0, 0.272, 0.016)], "776e61")
        for i in range(n):
            a, b = i / n + 0.006 / length, (i + 1) / n - 0.006 / length
            face(
                [p(a, -0.048, 0.025), p(b, -0.048, 0.025), p(b, 0.239, 0.045), p(a, 0.239, 0.045)],
                rng.choice(["b4afa3", "ada89f", "aba59c"]),
            )
            face([p(a, 0.24, 0.046), p(b, 0.24, 0.046), p(b, 0.267, 0.018), p(a, 0.267, 0.018)], "8f877d")
    # Flush drain and its parallel slots at the left of the step.
    for x, d, a in [(-2.509, 0.434, -0.73), (-8.916, -4.079, -0.96)]:
        with plane(x, d, a):
            y = level(x, d)
            box(0, y + 0.021, 0, 0.438, 0.03, 0.403, iron)
            box(0, y + 0.036, 0, 0.409, 0.008, 0.36, black)
            for i in range(11):
                box(-0.192 + i * 0.038, y + 0.041, 0, 0.021, 0.011, 0.384, "767067")
            box(0, y + 0.042, 0, 0.42, 0.009, 0.023, "938b7f")


def tree():
    # Flatten the metal grate to the local slope. Keep the low branch
    # fork above the player and leave the existing red planter in place.
    with plane(0.74, 5.29):
        y = level(0.74, 5.29)
        part("Footway")
        for j in range(36):

            def p(k, r):
                x, d = r * cos(k * pi / 18), r * sin(k * pi / 18)
                return x, level(x + 0.74, d + 5.29) + 0.029, d

            face([p(j, 0), p(j, 0.614), p(j + 1, 0.614)], "5b4b37")
            rod(p(j, 0.227), p(j, 0.632), 0.009, "837966", 5)
            for r in [0.244, 0.371, 0.492, 0.607]:
                rod(p(j, r), p(j + 1, r), 0.013, iron, 5)
        part("Tree")
        turned(
            0, y, 0, [(-0.048, 0.173), (0.264, 0.133), (0.619, 0.115), (2.391, 0.095), (4.008, 0.052)], "725a44"
        )
        for i in range(13):
            part("Tree")
            a = 0.68 + i * 2.39
            r = 1.086 + 0.372 * sin(i * 0.823)
            h = 3.381 + i * 0.195
            b = (r * cos(a) * 0.459, h - 0.652, r * sin(a) * 0.459)
            c = (r * cos(a), h, r * sin(a))
            line([(0, max(2.289, h - 1.621), 0), b, c], 0.038, "62503a")
            part("Topiary")
            for _ in range(7):
                x = c[0] + rng.uniform(-0.581, 0.581)
                d = c[2] + rng.uniform(-0.519, 0.519)
                t = h + rng.uniform(-0.196, 0.593)
                leaf = rng.choice(["4c712c", "517828", "55752f", "74973a", "476927", "355828"])
                mesh.oval(x, t, d, 0.608, 0.571, 0.493, leaf, 5)
                for _ in range(15):
                    angle = rng.uniform(0, 2 * pi)
                    elevation = rng.uniform(-1.3, 1.3)
                    u = x + 0.579 * cos(angle) * cos(elevation)
                    v = d + 0.443 * sin(angle) * cos(elevation)
                    height = t + 0.532 * sin(elevation)
                    span = rng.uniform(0.059, 0.107)
                    face(
                        [
                            (u - span, height, v),
                            (u, height + 0.093, v - 0.096),
                            (u + span, height + 0.035, v + 0.042),
                            (u, height - 0.053, v + 0.066),
                        ],
                        leaf,
                    )
        mesh.oval(0, 5.741, 0, 1.263, 1.412, 1.126, "477120", 8)


shopfront()
returns()
restaurant()
roof()
sidewalk()
tree()
export("PrintingShop")
