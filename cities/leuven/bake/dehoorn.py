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
from blender_mesh import add, box, rod, turned, sign, save, vertices, faces, colours, smooth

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
    # Party wall adjoining the offices.
    with finish("Artois"):
        box(-31.228, 12.087, -23.344, 0.169, 25.048, 25.287, BRICK)
        box(-32.485, 12.103, -10.943, 2.527, 24.896, 0.171, BRICK)
        box(-33.624, 12.103, -5.514, 0.171, 24.896, 11.03, BRICK)


def curtain():
    # The park façade was opened up in 2012. Preserve the stepped screen,
    # tall stair bay on its left and recessed doors below the canopy.
    with finish("Ramen"):
        glass(-12.505, 14.016, -0.263, 25.01, 21.346, "667988")
        glass(-29.368, 14.016, -0.244, 8.686, 21.346, "475a61")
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
            right, width, count, roof = (0, 25.01, 15, 24.8) if not k else (-25.01, 8.7, 6, 24.8)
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
            box(x, 14.016, -5.583, 0.158, 21.346, 10.862, "979b99")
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
        box(-29.407, 24.705, -5.487, 8.948, 0.225, 11.368, "9e9c92")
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


# 360 architecten, phase II. Separate office block on the north, skyboxes
# at the seam and the residential floors set across the old stair block.
RED = "a76950"
BRONZE = "554a42"


def light_frame(x, y, w, h, count=2):
    pane = w / count
    with finish("Torenramen"):
        for i in range(count):
            glass(x + (i + 0.5) * pane - w / 2, y, -0.164, pane, h,
                  rng.choice(["37424c", "4b5c68", "536579", "354251"]))
    with finish("Metaal"):
        for j in range(count + 1):
            box(x + (j - count / 2) * pane, y, -0.116, 0.082, h, 0.111, BRONZE)
        for side_y in [-1, 1]:
            box(x, y + side_y * h / 2, -0.109, w, 0.072, 0.111, BRONZE)
        box(x, y - h / 2 - 0.021, -0.068, w + 0.061, 0.039, 0.254, "807a76")
        if rng.random() < 0.275:
            drop = h * rng.uniform(0.13, 0.91)
            glass(x, y + (h - drop) / 2, -0.124, w - 0.082, drop, rng.choice(["929490", "b3aca2", "d3cdc2"]))


def screen(length, height, rows, ground=-0.52):
    # Split the outer skin around the windows, leaving open brick reveals.
    with finish("Torensteen"):
        bottom = ground
        for low, high, lights in rows:
            if low > bottom:
                box(length / 2, (low + bottom) / 2, -0.159, length, low - bottom, 0.318, RED)
            left = 0
            for x, w, panes in lights:
                edge = x - w / 2
                if edge < left - 0.001:
                    raise ValueError(f"Overlapping window at {x}")
                if edge > left:
                    box((edge + left) / 2, (low + high) / 2, -0.159, edge - left, high - low, 0.318, RED)
                light_frame(x, (low + high) / 2, w, high - low, panes)
                left = x + w / 2
            if left < length:
                box((left + length) / 2, (low + high) / 2, -0.159, length - left, high - low, 0.318, RED)
            bottom = high
        if bottom < height:
            box(length / 2, (height + bottom) / 2, -0.159, length, height - bottom, 0.318, RED)


def balcony(x, y, w, depth):
    with finish("Metaal"):
        box(x, y, depth / 2, w + 0.117, 0.169, depth, "a9a49a")
        for i in range(round(7 * w) + 1):
            box(x - w / 2 + w * i / round(7 * w), y + 0.598, depth - 0.055, 0.024, 1.153, 0.024, STEEL)
        box(x, y + 1.15, depth - 0.055, w, 0.045, 0.045, STEEL)
        for side_x in [-1, 1]:
            box(x + side_x * w / 2, y + 1.15, depth / 2, 0.045, 0.045, depth, STEEL)
            for i in range(1, 8):
                box(x + side_x * w / 2, y + 0.598, depth * i / 8, 0.024, 1.153, 0.024, STEEL)


def residences(length, bays, terrace):
    pitch = length / bays
    levels = [(24.88, 28.327, [(3, 5.056, 2), (10.13, 6.812, 3), (19.488, 8.937, 3)])] if length > 21 else [
        (24.88, 28.327, [(length / 2, length - 0.37, 5)])]
    for j in range(3):
        sill = 29.4 + j * 3.987
        levels.append((sill, sill + 2.765, [((i + 0.5) * pitch, pitch - 1.015, 2) for i in range(bays)]))
        if j in [0, 2]:
            balcony((terrace + 0.5) * pitch, sill - 0.04, pitch - 0.756, 1.617)
    screen(length, 41.92, levels, 24.638)


def extension():
    # The GRB survey follows the skewed west wall to the kerb.
    with side(-49.12, -0.36, atan(0.36 / 15.41)):
        slim = [(7.81, 1.893, 1), (10.802, 1.886, 1)]
        wide = [(3.456, 4.672, 2)]
        screen(15.41, 24.759, [
            (0.057, 3.298, [(3.093, 3.863, 2), (13.414, 1.473, 1)]),
            (4.146, 7.371, [(4.562, 1.711, 1), (9.582, 4.433, 2), (13.414, 1.473, 1)]),
            (8.447, 11.524, slim + [(13.414, 1.473, 1)]),
            (12.499, 15.59, wide + [(13.414, 1.473, 1)]),
            (16.435, 19.906, wide + slim),
            (20.809, 23.737, slim),
        ])
    # South-west gallery, brick vents below the overhang.
    with side(-49.024, 16.176, -pi / 2 - 0.006):
        bays = [(1.736 + 3.253 * j, 1.91, 1) for j in range(5)]
        screen(16.517, 24.745, [(4.248 + j * 3.494, 6.826 + j * 3.494, bays) for j in range(6)], 3.8)
        balcony(8.265, 3.808, 16.497, 1.035)
        with finish("Torensteen"):
            box(8.227, 1.602, -0.891, 16.54, 4.49, 0.348, RED)
            for u in [0.23, 16.307]:
                box(u, 1.602, -0.362, 0.462, 4.492, 0.892, RED)
        with finish("Metaal"):
            box(2.226, 1.381, -0.648, 1.978, 3.052, 0.179, BRONZE)
            for j in range(4):
                vent(5.176 + j * 2.662, -0.709)
    with side(-50.23, 34.259, -pi / 2 - 0.005):
        lights = [(1.858 + 3.612 * j, 2.599, 1) for j in range(5)]
        screen(18.105, 24.776, [(0.117, 3.252, [(3.762, 5.417, 3), (13.079, 7.271, 4)])] +
               [(4.275 + j * 3.475, 6.831 + j * 3.475, lights) for j in range(6)])
    with side(-49.02, 16.173, pi):
        screen(1.32, 24.752, [])
    # North end. Three staggered windows above the tall painted wordmark.
    with side(-37.63, 34.038, pi - 0.0175):
        screen(12.63, 24.809, [
            (13.628, 16.517, [(8.932, 4.35, 1)]),
            (17.175, 20.513, [(6.756, 4.35, 1)]),
            (21.349, 23.956, [(8.932, 4.35, 1)]),
        ])
        with finish("Metaal"):
            sign("DE HOORN", 6.296, 10.593, 0.031, 9.765, 1.969, "eee4d0")
            vent(10.321, 0.018)
    with finish("Torensteen"):
        box(-37.782, 12.194, -32.589, 0.391, 25.151, 3.132, RED)
        box(-34.397, 12.194, -31.092, 6.699, 25.151, 0.329, RED)
        box(-34.649, 2.896, -34.924, 6.718, 6.745, 1.974, RED)
        box(-37.651, 15.37, -32.551, 0.208, 18.463, 2.973, RED)
    # Outdoor steel fire escape in the recess by the older building.
    with finish("Metaal"):
        for i in range(9):
            y = 6.268 + i * 1.997
            x = -36.793 if i % 2 else -34.108
            box(x, y, -32.854, 1.392, 0.104, 2.82, "929590")
            for dx in [-0.551, 0.551]:
                box(x + dx, y + 0.521, -34.21, 0.055, 1.067, 0.055, STEEL)
            if i == 8:
                break
            direction = 1 if i % 2 else -1
            for j in range(10):
                box(x + (j + 0.5) * 0.2685 * direction, y + 0.195 * j, -33.529,
                    0.285, 0.094, 1.081, "858884")
            for h in [0, 1.07]:
                rod((x, y + h, -34.161), (x + 2.685 * direction, y + h + 1.997, -34.161), 0.037, STEEL, 6)
    # Seventh-floor sky rooms, three floors of flats and offset balconies.
    with side(-49.12, 0, 0):
        residences(24.642, 4, 1)
    with side(-24.478, 0, pi / 2):
        residences(16.173, 3, 1)
    with side(-24.478, 16.173, pi):
        residences(24.642, 4, 2)
    with side(-49.12, 16.173, -pi / 2):
        residences(16.173, 3, 0)
    with finish("Dak"):
        box(-36.798, 41.91, -8.077, 24.736, 0.18, 16.274, "ada89e")
        box(-44.027, 24.72, -25.12, 12.657, 0.17, 18.166, "ada89e")
        box(-34.465, 24.722, -23.649, 6.598, 0.17, 15.022, "a6a397")
        box(-41.395, 24.736, -8.04, 15.565, 0.202, 16.775, "bfb9ad")
        box(-32.71, 24.705, -13.617, 3.877, 0.154, 5.501, "acaca3")
        box(-22.66, 28.52, -7.993, 3.668, 0.157, 16.032, "b5b4ac")
    with finish("Metaal"):
        for i in range(15):
            box(-24.38 + i * 0.25, 28.386, -8.026, 0.06, 0.16, 15.83, STEEL)
        for x in [-47.82, -25.534]:
            box(x, 42.464, -8.02, 0.046, 0.048, 13.844, STEEL)
            for j in range(9):
                box(x, 42.237, -1.237 - j * 1.708, 0.033, 0.471, 0.036, STEEL)


def vent(x, z):
    for j in range(10):
        for k in range(4):
            box(x + (k - 1.5) * 0.242 + (j % 2) * 0.116, 0.743 + j * 0.229,
                z, 0.139, 0.17, 0.026, "403731")


def terrace():
    # The protected side beside the historic glazing has retractable canvas.
    # Keep one awning extended and the two red parasols furled.
    with finish("Metaal"):
        a, b = -30.58, -20.43
        x, w = (a + b) / 2, b - a
        shade = "d1c5af"
        box(x, 3.319, 0.297, w, 0.167, 0.31, STEEL)
        box(x, 2.869, 3.461, w, 0.097, 0.131, SILVER)
        add([(a,3.376,0.381),(a,2.911,3.497),(b,2.911,3.497),(b,3.376,0.381)],[(0,1,2,3)],shade)
        box(x, 2.772, 3.526, w, 0.277, 0.021, shade)
        sign("GRAND CAFÉ   DE HOORN", x, 2.769, 3.541, 3.914, 0.169, "866e49")
        for u in [a + 0.17, x, b - 0.17]:
            rod((u,3.22,0.415),(u,2.848,3.46),0.032,SILVER)
            rod((u,2.98,0.146),(u,2.957,2.19),0.027,STEEL)
    # Repeated objects ride the terrain separately, including the waterfront rail.
    with finish("Kade"):
        box(0,0.021,0,2,0.218,0.241,"afa797")
        box(0,1.046,0,2,0.052,0.109,"9d9990")
        box(0,0.217,0,2,0.031,0.036,STEEL)
        for i in range(16):
            thick = 0.047 if i == 0 else 0.017
            box(i/8-0.98,0.559,0,thick,0.929,thick,"575854")
    with finish("Tafel"):
        for j in range(6):
            box(j*0.118-0.295,0.736,0,0.115,0.046,0.719,["ac7960","bb8663","b37d55"][j%3])
        turned(0,0,0,[(-0.02,0.274),(0.019,0.274),(0.076,0.048),(0.68,0.044),(0.72,0.251)],"34302e")
        box(0.211,0.8,0.157,0.123,0.086,0.109,"8a553b")
        for j in range(4):
            box(0.211+j*0.004,0.851,0.168+j*0.007,0.103,0.068+j*0.003,0.005,"ebdace")
    for name, colour in [("Stoel","e4e0ce"),("RodeStoel","b52c1a")]:
        with finish(name):
            box(0,0.447,0,0.445,0.043,0.432,colour)
            for x in [-0.189,0.189]:
                for z in [-0.19,0.19]:
                    rod((x*1.14,-0.018,z*1.12),(x,0.429,z),0.016,colour,6)
                rod((x,0.437,-0.19),(x,0.815,-0.266),0.016,colour)
            for j in range(7):
                box(0,0.641+0.032*j,-0.234-j*0.006,0.423,0.028,0.027,colour)
            box(0,0.852,-0.275,0.416,0.022,0.038,colour)
    with finish("Parasol"):
        turned(0,0,0,[(-0.04,0.29),(0.061,0.29),(0.177,0.055),(3.10,0.029)],"e3dfd1")
        for j in range(24):
            rings = [(0.873+0.124*(j%3),0.202),(1.57,0.072),(2.483,0.186),(3.08,0.033)]
            pts = []
            for h,radius in rings:
                for k in [j,j+1]:
                    a = k*pi/12 + 0.29*h
                    r = radius*(1-0.41*(k%2))
                    pts.append((r*cos(a),h,r*sin(a)))
            add(pts, [(0,1,3,2),(2,3,5,4),(4,5,7,6)],["a6151b","dc2832"][j%2])
        for h in [1.53,1.571]:
            turned(0,h,0,[(0,0.085),(0.039,0.085)],"f4ded1")
    with finish("Olijf"):
        for x in [-0.424,0.424]:
            for z in [-0.424,0.424]:
                box(x,0.363,z,0.086,0.797,0.086,"514337")
        for j in range(5):
            for side in [-1,1]:
                timber = rng.choice(["93775d","a78e71","92816b"])
                box(0,0.155+j*0.143,side*0.469,0.972,0.137,0.046,timber)
                box(side*0.468,0.155+j*0.143,0,0.046,0.137,0.89,timber)
        box(0,0.698,0,0.929,0.127,0.929,"443826")
        for j in range(9):
            a = j*2.39
            r = rng.uniform(0.23,0.67)
            x,z = r*cos(a),r*sin(a)
            y = rng.uniform(1.81,2.54)
            rod((x*0.12,0.72,z*0.12),(x*0.68,y-0.379,z*0.68),0.037,"86715c",7)
            for k in range(4):
                u,v = x+rng.uniform(-0.23,0.23),z+rng.uniform(-0.23,0.23)
                rod((x*0.68,y-0.379,z*0.68),(u,y,v),0.013,"73644d",5)
                for leaf in range(16):
                    angle = rng.random()*2*pi
                    b,c = cos(angle),sin(angle)
                    p,q = u+b*rng.random()*0.19, v+c*rng.random()*0.19
                    h = y+rng.uniform(-0.215,0.199)
                    add([(p,h,q),(p+0.117*b-0.043*c,h+0.07,q+0.117*c+0.043*b),
                         (p+0.192*b,h+0.18,q+0.192*c),(p+0.117*b+0.043*c,h+0.09,q+0.117*c-0.043*b)],
                        [(0,1,2),(0,2,3)],rng.choice(["6c763d","879654","969e65","484f31","78894e"]))
    with finish("Riet"):
        for j in range(63):
            x,z = rng.uniform(-0.38,0.38),rng.uniform(-0.38,0.38)
            h = rng.uniform(0.24,0.62)
            add([(x-0.015,-0.061,z),(x+0.015,-0.061,z),(x*1.28+0.011,h*0.81,z*1.34),
                 (x*1.69,h,z*1.79),(x*1.28-0.011,h*0.81,z*1.34)],
                [(0,1,2,4),(2,3,4)],rng.choice(["6e743d","8e813d","b8ae68","73824a"]))


historic_walls()
curtain()
skyline()
extension()
terrace()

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
