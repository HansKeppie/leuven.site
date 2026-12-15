"""De Hoorn, Sluisstraat 79. Run in Blender with --factory-startup.

At the southeast corner of GRB 4976300. +X east, +Z into Sluispark, Y up.
The street placement and ground datum live in shared/deHoorn.ts.
"""

import sys
from contextlib import contextmanager
from math import atan, cos, sin, pi
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, sign, save, vertices, faces, colours, smooth

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
parts = {}
rng = Random(4976300)
BRICK = "865141"
STONE = "b2a898"
BLUE = "535556"
STEEL = "5f6261"
SILVER = "c4c6c3"
BLACK = "282927"


@contextmanager
def finish(name):
    """Group each finish for a single draw call, including on mobile."""
    v, f = len(vertices), len(faces)
    yield
    vs, fs, cs, ss = parts.setdefault(name, ([], [], [], []))
    offset = len(vs) - v
    vs.extend(vertices[v:])
    fs.extend(tuple(i + offset for i in polygon) for polygon in faces[f:])
    cs.extend(colours[f:])
    ss.extend(smooth[f:])
    del vertices[v:], faces[f:], colours[f:], smooth[f:]


@contextmanager
def side(u, d, angle):
    """Allow all wall elevations to be drawn facing the street, +Z out."""
    before = {name: len(buffers[0]) for name, buffers in parts.items()}
    yield
    c, s = cos(angle), sin(angle)
    for name, (vs, *_) in parts.items():
        for i in range(before.get(name, 0), len(vs)):
            x, z, y = vs[i]
            vs[i] = (u + x * c - z * s, d + x * s + z * c, y)


def glass(x, y, z, w, h, shade):
    a, b = x - w / 2, x + w / 2
    low, high = y - h / 2, y + h / 2
    add([(a, low, z), (b, low, z), (b, high, z), (a, high, z)], [(0, 1, 2, 3)], shade)


def fanlight(x, y, r, depth):
    # Recessed arch. The brick infill reaches up to the flat lintel,
    # leaving a real curved opening for the stone arch and glass below it.
    n = 20
    for j in range(n):
        a, b = pi * j / n, pi * (j + 1) / n
        with finish("Artois"):
            points = []
            for z in [0, -0.46]:
                for t in (a, b):
                    points.extend([(x + r * cos(t), y + h, z) for h in [r * sin(t), r + 0.255]])
            add(points, [(0, 1, 3, 2), (0, 2, 6, 4), (4, 6, 7, 5)], BRICK)
        with finish("Hardsteen"):
            stones = [(x + v * cos(t), y + v * sin(t), z)
                      for z in [0.081, -0.066] for v in [r - 0.019, r + 0.194] for t in (a, b)]
            add(stones, [(0, 2, 3, 1), (0, 1, 5, 4), (2, 6, 7, 3)], rng.choice([STONE, "a7a092", "968e82"]))
        with finish("Ramen"):
            add([(x, y, depth), (x + r * cos(a), y + r * sin(a), depth),
                 (x + r * cos(b), y + r * sin(b), depth)], [(0, 1, 2)], "4b5a62")
        with finish("Metaal"):
            def edge(t):
                return x + (r - 0.024) * cos(t), y + (r - 0.024) * sin(t), depth + 0.046
            rod(edge(a), edge(b), 0.045, STEEL, 6)
            if j in [5, 10, 15]:
                rod((x, y, depth + 0.039), edge(a), 0.033, STEEL, 6)
    with finish("Hardsteen"):
        box(x, y + r + 0.121, 0.092, 0.268, 0.342, 0.118, "cdc2ac")


def bay(x0, x1, bottom, top, sill, head, w, cols, rows, arch=False, base=False, bars=False):
    """One complete bay with solid piers, deep reveals, frame and muntins."""
    x = (x0 + x1) / 2
    h = head - sill
    mid = (sill + head) / 2
    pier = (x1 - x0 - w) / 2
    r = w / 2 if arch else 0
    lintel = head + r + 0.255 if arch else head
    depth = -0.296 if arch else -0.237
    with finish("Hardsteen" if base else "Artois"):
        wall = BLUE if base else BRICK
        for sign_x in [-1, 1]:
            box(x + sign_x * (w + pier) / 2, (bottom + top) / 2, -0.23, pier, top - bottom, 0.46, wall)
        box(x, (bottom + sill) / 2, -0.23, w, sill - bottom, 0.46, wall)
        box(x, (lintel + top) / 2, -0.23, w, top - lintel, 0.46, wall)
    with finish("Hardsteen"):
        box(x, sill - 0.065, -0.057, w + 0.231, 0.137, 0.402, "a7a097")
        if not arch:
            box(x, head + 0.062, -0.083, w + 0.189, 0.125, 0.254, STONE)
        for side_x in [-1, 1]:
            box(x + side_x * (w + 0.082) / 2, mid, -0.152, 0.083, h, 0.375, "a69b8c")
    if arch:
        fanlight(x, head, r, depth)
    with finish("Ramen"):
        glass(x, mid, depth, w, h, rng.choice(["46555c", "536169", "4f5c5e"]))
    with finish("Metaal"):
        for j in range(cols + 1):
            box(x - w / 2 + w * j / cols, mid, depth + 0.041,
                0.068 if j in (0, cols, cols / 2) else 0.034, h, 0.067, STEEL)
        for j in range(rows + 1):
            box(x, sill + j * h / rows, depth + 0.055, w,
                0.075 if j in (0, rows) else 0.034, 0.051, STEEL)
        if bars:
            for j in range(1, 14):
                box(x - w / 2 + w * j / 14, mid, -0.055, 0.032, h, 0.034, "444441")
            for y in [mid - h / 4, mid + h / 4]:
                box(x, y, -0.043, w, 0.042, 0.053, "5b5c5b")


def artois(width, count, entry):
    # Protected 1922 brewing hall. Three bays towards Sluisstraat and five
    # towards Burchtstraat. The two top rows belong to the postwar rebuild.
    step = width / count
    for i in range(count):
        a, b = i * step, (i + 1) * step
        x = (a + b) / 2
        if entry and i == 1:
            with finish("Hardsteen"):
                for side_x in [-1, 1]:
                    box(x + side_x * (step + 1.99) / 4, 1.641, -0.23, (step - 1.99) / 2,
                        4.018, 0.46, BLUE)
                box(x, 3.313, -0.23, 1.99, 0.674, 0.46, BLUE)
                box(x, -0.042, -0.024, 2.031, 0.284, 0.429, STONE)
            with finish("Ramen"):
                glass(x, 1.53, -0.34, 1.99, 2.912, "293438")
            with finish("Metaal"):
                for dx in [-0.955, 0, 0.955]:
                    box(x + dx, 1.258 if dx == 0 else 1.518, -0.239, 0.09, 2.392 if dx == 0 else 2.912, 0.195, BLACK)
                for y in [0.175, 2.415, 2.936]:
                    box(x, y, -0.239, 1.963, 0.13, 0.195, BLACK)
                for side_x in [-1, 1]:
                    box(x + side_x * 0.156, 1.187, -0.085, 0.04, 0.715, 0.062, SILVER)
                sign("79", x + 1.39, 1.84, 0.037, 0.332, 0.224)
                sign("DE HOORN", x, 2.705, -0.151, 1.235, 0.163)
        else:
            bay(a, b, -0.374, 3.65, 0.817, 2.99, 2.38, 4, 4, base=True, bars=True)
        bay(a, b, 3.65, 12.21, 4.034, 9.79, 3.694, 6, 9, arch=True)
        bay(a, b, 12.21, 16.78, 13.13, 15.765, 1.723, 3, 4)
        bay(a, b, 16.78, 20.95, 17.557, 20.021, 1.723, 3, 4)
        bay(a, b, 20.95, 24.638, 21.971, 23.776, 2.886, 5, 3)
    with finish("Hardsteen"):
        box(width / 2, 3.719, 0.024, width, 0.175, 0.267, STONE)
        if not entry:
            box(width / 2, 0.238, 0.035, width, 0.492, 0.132, "898477")


def historic_walls():
    # The two tall rectangular openings between the curtain wall and the
    # three arched bays belong to the younger, park-side wing.
    with side(0, 0, pi / 2):
        for i in range(2):
            a, b = 1.98 + i * 8.055, 10.035 + i * 8.055
            bay(a, b, 3.65, 12.21, 4.011, 10.158, 3.737, 5, 9)
            for y in [12.21, 16.379, 20.548]:
                bay(a, b, y, y + 4.169, y + 1.088, y + 3.26, 3.737, 5, 3)
        with finish("Artois"):
            box(1.476, 14.142, -0.142, 1.008, 20.978, 0.282, BRICK)
        with finish("Metaal"):
            for x in [1.035, 8.592, 17.901, 35.241]:
                rod((x, 0, 0.148), (x, 24.73, 0.148), 0.068, "878780")
                for y in [2, 6, 10, 14, 18, 22]:
                    box(x, y, 0.109, 0.173, 0.041, 0.252, STEEL)
            box(9.047, 3.652, 0.184, 18.122, 0.193, 0.653, SILVER)
            box(8.484, -0.165, -0.034, 17.014, 0.708, 0.095, STEEL)
            for j in range(9):
                box(1.006 + 2.01 * j, 1.634, -0.136, 0.107, 3.981, 0.245, BLACK)
            box(17.551, 1.634, -0.136, 1.049, 3.981, 0.272, BLACK)
            for y in [0.184, 3.385]:
                box(8.484, y, -0.034, 17.014, 0.137, 0.095, STEEL)
            box(10.726, 3.386, 0.114, 7.955, 0.509, 0.319, BLACK)
            sign("GRAND CAFÉ   DE HOORN", 10.726, 3.398, 0.28, 6.717, 0.293)
        with finish("Ramen"):
            glass(8.521, 1.738, -0.125, 17.056, 3.868, "394345")
    with side(0, 18.09, pi / 2):
        artois(17.61, 3, True)
    with side(0, 35.7, pi - atan(0.29 / 31.27)):
        artois(31.27, 5, False)
    # Blind party wall and the return to the park wing.
    with finish("Artois"):
        box(-31.228, 12.087, -23.344, 0.169, 25.048, 25.287, BRICK)
        box(-32.485, 13.835, -10.943, 2.527, 28.36, 0.171, BRICK)
        box(-33.624, 13.835, -5.514, 0.171, 28.36, 11.03, BRICK)


def curtain():
    # The park façade was opened up in 2012. Preserve the stepped screen,
    # tall stair bay on its left and recessed doors below the canopy.
    with finish("Ramen"):
        glass(-12.505, 14.016, -0.263, 25.01, 21.346, "667988")
        glass(-29.368, 15.704, -0.244, 8.686, 24.872, "475a61")
        glass(-16.855, 1.54, -0.113, 33.71, 3.969, "34434a")
    with finish("Metaal"):
        for j in range(18):
            x = -j * 33.71 / 17
            box(x, 1.58, -0.052, 0.132, 3.951, 0.226, "393a37")
        for y in [0.118, 3.312]:
            box(-16.855, y, -0.012, 33.71, 0.146, 0.168, BLACK)
        for x in [-19.831, -19.638]:
            box(x, 1.28, 0.117, 0.042, 0.86, 0.054, SILVER)
        box(-16.855, 3.534, 0.222, 33.71, 0.161, 0.977, "adb2af")
        box(-16.855, -0.233, -0.041, 33.71, 0.642, 0.141, "554e43")
        for k in range(2):
            right, width, count, roof = (0, 25.01, 15, 24.8) if not k else (-25.01, 8.7, 6, 28.179)
            for i in range(count + 1):
                x = right - i * width / count
                box(x, (roof + 3.595) / 2, 0.029, 0.134, roof - 3.595, 0.549, SILVER)
                if i < count:
                    for y in [5.89, 8.156, 10.381, 12.311, 14.509, 16.474, 18.618, 20.708, 22.913]:
                        box(x - width / count / 2, y, -0.13, width / count, 0.083, 0.171, SILVER)
                        if y in (14.509, 18.618, 22.913) and rng.random() < 0.61:
                            glass(x - width / count / 2, y + 0.121, -0.215, width / count - 0.1, 3.482, "d8d9d4")
            for y in [3.592, 12.311, 16.474, 20.708, roof]:
                box(right - width / 2, y, 0.033, width, 0.115, 0.59, SILVER)
        for j in range(13):
            box(-j * 1.663, 7.996, 0.514, 0.161, 8.91, 0.384, "afb3ad")
        box(-9.978, 12.402, 0.511, 20.108, 0.154, 0.401, SILVER)
        for x in [-25.01, -33.71]:
            box(x, 15.778, -5.583, 0.158, 24.872, 10.862, "979b99")
    with side(0, 0, pi / 2):
        with finish("Ramen"):
            glass(0.527, 14.085, -0.113, 1.062, 21.026, "738390")
        with finish("Metaal"):
            for x in [0.028, 0.985]:
                box(x, 14.083, 0.034, 0.116, 21.047, 0.346, SILVER)
            for y in [3.592, 5.89, 8.156, 10.381, 12.311, 14.509, 16.474, 18.618, 20.708, 22.913, 24.624]:
                box(0.522, y, 0.022, 1.104, 0.115, 0.329, SILVER)


def skyline():
    # DHMV II DSM gives a principal roof near 44 m TAW, a lower atrium,
    # a glazed ventilation monitor near 49 m and a park tower near 48 m.
    with finish("Dak"):
        for x, d, w, depth in [(-15.582, 27.01, 32.322, 18.922), (-6.39, 8.945, 13.887, 17.972),
                                (-19.167, 5.621, 12.245, 11.412), (-28.618, 14.561, 6.049, 7.121)]:
            box(x, 24.707, -d, w, 0.225, depth, "a9a599")
        box(-19.57, 11.931, -14.452, 13.064, 0.222, 6.149, "6c7575")
        box(-29.407, 28.215, -5.487, 8.948, 0.225, 11.368, "9e9c92")
        box(-13.912, 29.305, -26.486, 20.766, 0.258, 7.119, "a29e94")
        for d in [22.982, 30.012]:
            box(-13.912, 27.036, -d, 20.449, 4.327, 0.169, "637070")
        for x in [-24.156, -3.68]:
            box(x, 27.036, -26.486, 0.166, 4.327, 6.956, "b0ac9e")
        for x in [-12.894, -25.719]:
            box(x, 17.829, -14.452, 0.251, 13.765, 6.429, "847663")
        for d in [11.087, 17.726]:
            box(-19.57, 17.829, -d, 13.064, 13.886, 0.298, "8c8577")
    with finish("Metaal"):
        for d in [22.891, 30.079]:
            for i in range(16):
                box(-24.129 + i * 1.359, 27.036, -d, 0.105, 4.327, 0.135, "aaa89d")
            for j in range(3):
                box(-13.906, 25.713 + j * 1.275, -d, 20.449, 0.081, 0.171, "a4a599")
        for i in range(9):
            box(-25.768 + i * 1.55, 12.076, -14.452, 0.122, 0.165, 6.292, "99988c")
        for j in range(7):
            x = -1.403 - j * 1.413
            box(x, 26.167, -0.794, 0.078, 2.671, 0.081, STEEL)
            rod((x, 24.851, -2.356), (x, 26.885, -0.794), 0.033, STEEL)
            box(x, 26.507, -0.727, 1.041, 1.864, 0.102, BLACK)
            with finish("Licht"):
                for side_x in [-1, 1]:
                    box(x + side_x * 0.453, 26.507, -0.654, 0.061, 1.735, 0.042, "f3efdf")
                    box(x, 26.507 + side_x * 0.841, -0.654, 0.942, 0.066, 0.042, "f3efdf")
                    box(x, 26.507, -0.65, 0.046, 1.895, 0.044, "f3efdf", side_x * 0.494)
                box(x, 26.507, -0.64, 0.943, 0.056, 0.043, "f3efdf")


historic_walls()
curtain()
skyline()

for name, (vs, fs, cs, ss) in parts.items():
    vertices.extend(vs)
    faces.extend(fs)
    colours.extend(cs)
    smooth.extend(ss)
    save(name)
    if bpy.data.objects[name].data.validate():
        raise ValueError(f"Invalid mesh {name}")

bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/DeHoorn.glb"), export_format="GLB",
    export_yup=True, export_vertex_color="ACTIVE", export_materials="NONE",
)
