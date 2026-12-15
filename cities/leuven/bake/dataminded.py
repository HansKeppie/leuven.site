"""Vismarkt 17, built with vismarkt.py. Coordinates relative to the passage.

+X along the long wall to Vissersstraat, +Z into the street. The GRB outline
and eave levels extracted from b/-1_0 are described in the ROAM photo study.
"""

from math import atan2, cos, sin
from pathlib import Path
from random import Random

import bpy

from blender_mesh import add, box, rod, sign, turned

LEFT, RIGHT = -8.782, 24.2515
WIDTH = RIGHT - LEFT
CENTRE = (LEFT + RIGHT) / 2
PITCH = RIGHT / 20
ENTRY = 1.78
FRAME = "cbd1d2"
EDGE = "7e898c"
JOINT = "85847d"


def panel(x, y, z, width, height, colour):
    x0, x1 = x - width / 2, x + width / 2
    y0, y1 = y - height / 2, y + height / 2
    add([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], colour)


def limestone(rng, a, b, y, rows):
    # Cream blocks in a running bond. Each joint exposes the darker substrate.
    box((a + b) / 2, y + rows * 0.19, -0.084, b - a, rows * 0.38, 0.121, JOINT)
    for row in range(rows):
        x = a
        while x < b:
            end = min(b, x + (0.328 if row % 2 and x == a else 0.656))
            if b - end < 0.09:
                end = b
            shade = rng.choice(["e3e1da", "e6e3dd", "eae8e2", "e6e4df", "e4e3df"])
            box((x + end) / 2, y + 0.19 + row * 0.38, -0.017, end - x - 0.008, 0.372, 0.054, shade)
            x = end


def sill(rng, y):
    box(CENTRE, y, -0.016, WIDTH, 0.166, 0.542, "938f83")
    for j in range(23):
        w = WIDTH / 23
        x = LEFT + (j + 0.5) * w
        panel(x, y, 0.256, w - 0.01, 0.16, rng.choice(["bbb7ad", "b3b0a7", "a6a396"]))
        # Streaks below drip joints, longest near the joints.
        for k in range(11):
            depth = rng.uniform(0.035, 0.158) * (1 - 0.046 * k)
            dx = rng.uniform(-0.054, 0.054) * k
            panel(x - w / 2 + abs(dx), y + 0.08 - depth / 2, 0.258 + k * 0.0004,
                  0.012 + abs(dx) / 6, depth, rng.choice(["857f73", "736f65", "989688"]))
    box(CENTRE, y + 0.096, 0.191, WIDTH, 0.03, 0.16, FRAME)


def blind(x, y, height, count):
    # Stack of individual shutter leaves, perpendicular to the window wall.
    for i in range(count):
        u = x + (i - (count - 1) / 2) * 0.102
        box(u, y, 0.381, 0.084, height, 0.705, "a7b0b4")
        box(u, y, 0.737, 0.063, height, 0.029, "e3e7e9")
        for sign in (-1, 1):
            box(u, y + sign * (height / 2 - 0.077), 0.383, 0.099, 0.046, 0.746, EDGE)


def lettering():
    # Bound the face of each extrusion, independent of the installed font's
    # native baseline and bearings. Use the same proportions as the photograph.
    curve = bpy.data.curves.new("RaisedSerif", "FONT")
    curve.body = "dataminded"
    curve.resolution_u = 5
    curve.space_character = 1.026
    for path in [
        "/System/Library/Fonts/Supplemental/Georgia Bold.ttf",
        "/usr/share/fonts/truetype/liberation2/LiberationSerif-Bold.ttf",
        "C:/Windows/Fonts/georgiab.ttf",
    ]:
        if Path(path).exists():
            curve.font = bpy.data.fonts.load(path)
            break
    else:
        raise RuntimeError("Install Georgia Bold or Liberation Serif Bold to generate Vismarkt 17")
    curve.extrude = 0.045
    obj = bpy.data.objects.new("Dataminded", curve)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    mesh = obj.to_mesh()
    lo = [min(v.co[k] for v in mesh.vertices) for k in range(3)]
    hi = [max(v.co[k] for v in mesh.vertices) for k in range(3)]
    points = []
    for vertex in mesh.vertices:
        x, y, z = [(vertex.co[k] - lo[k]) / (hi[k] - lo[k]) for k in range(3)]
        points.append((5.211 + x * 2.946, 3.25 + y * 0.491, 0.012 + z * 0.059))
    polygons = [tuple(p.vertices) for p in mesh.polygons]
    add(points, polygons, "151416")
    # Ambient occlusion on the ashlar still reads at low shadow resolutions.
    front = [f for f in polygons if all(points[i][2] > 0.07 for i in f)]
    add([(x + 0.024, y - 0.031, 0.011) for x, y, z in points], front, "817f78")
    obj.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


def mark():
    # Chevron and separate kite. The dark edge wraps around the wall standoffs.
    for shape in [
        [(0, 0), (0.102, -0.141), (0.137, -0.122), (0.184, 0), (0.137, 0.122), (0.102, 0.141)],
        [(0.136, -0.181), (0.241, -0.305), (0.48, 0), (0.241, 0.305), (0.136, 0.181), (0.274, 0)],
    ]:
        ring = [(4.635 + x, 3.495 + y) for x, y in shape]
        n = len(ring)
        add([(x, y, z) for z in [0.012, 0.081] for x, y in ring],
            [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], "103453")
        add([(x, y, 0.081) for x, y in ring], [tuple(range(n))], "0366aa")
        add([(x + 0.026, y - 0.034, 0.011) for x, y in ring], [tuple(range(n))], "797b7a")


def entrance():
    # A thin stone pier, a recessed glass leaf, a narrow fixed pane to
    # the right, and the full-width grey transom above both.
    box(0.137, 1.442, -0.097, 0.263, 2.956, 0.23, "d8d6ca")
    for j in range(1, 8):
        box(0.135, -0.12 + j * 0.38, 0.02, 0.268, 0.009, 0.008, JOINT)
    box(0.148, 1.884, 0.029, 0.185, 0.167, 0.021, "223546")
    sign("17", 0.148, 1.888, 0.042, 0.131, 0.1, "fcf7ed")
    box(0.148, 1.259, 0.039, 0.136, 0.256, 0.044, "676e71")
    for j in range(4):
        box(0.148, 1.324 - j * 0.012, 0.064, 0.095, 0.006, 0.011, "29373a")
    rod((0.148, 1.202, 0.054), (0.148, 1.202, 0.073), 0.026, FRAME, 12)
    box(1.02, 2.621, -0.112, 1.508, 0.589, 0.077, "9aa3a7")
    for x in [0.291, 1.33, ENTRY]:
        box(x, 1.476, -0.112, 0.079, 2.882, 0.204, "788388")
    for y, h in [(0.113, 0.143), (2.34, 0.065), (2.884, 0.055)]:
        box(1.024, y, -0.108, 1.539, h, 0.092, "788388")
    for x in [0.356, 1.268]:
        box(x, 1.201, -0.152, 0.055, 2.215, 0.065, FRAME)
    for y in [0.211, 2.269]:
        box(0.807, y, -0.154, 0.921, 0.055, 0.066, FRAME)
    for y in [0.321, 1.16, 2.16]:
        rod((0.331, y - 0.051, -0.096), (0.331, y + 0.051, -0.096), 0.018, "657173")
    # Standoff fittings put the steel pull on the street face of the glass.
    for y in [0.534, 1.78]:
        rod((1.165, y, -0.178), (1.165, y, -0.027), 0.019, "808b91")
        rod((1.165, y, -0.174), (1.165, y, -0.158), 0.041, FRAME, 12)
    rod((1.165, 0.417, -0.027), (1.165, 1.898, -0.027), 0.024, "dae0e1", 12)
    box(1.017, -0.084, -0.116, 1.54, 0.26, 0.533, "bdb4a6")
    for z in [0.01, 0.043, 0.076]:
        box(0.813, 0.048, z, 0.963, 0.006, 0.009, "54544e")
    # Small enamel disc on the solid stone wall by the garage.
    for z, r, colour in [(0.043, 0.177, "d8dad2"), (0.052, 0.165, "b52632"), (0.061, 0.135, "245187")]:
        rod((-2.635, 1.691, z - 0.016), (-2.635, 1.691, z), r, colour, 24)
    box(-2.635, 1.691, 0.069, 0.029, 0.293, 0.009, "b52632", 0.785)


def planter(x, z, rng):
    box(x, 0.137, z, 0.408, 0.137, 0.426, "796348")
    turned(x, 0.205, z, [(0, 0.113), (0.329, 0.172), (0.344, 0.181), (0.383, 0.181)], "e7d2a7", 12)
    turned(x, 0.591, z, [(0, 0.157), (0.008, 0.157)], "474332", 10)
    for i in range(21):
        a = i * 2.39
        spread = rng.uniform(0.091, 0.397)
        dx, dz = spread * cos(a), spread * sin(a)
        h = rng.uniform(0.94, 1.36) - spread * 0.55
        add([(x, 0.586, z),
             (x + dx * 0.37 + 0.032 * sin(a), h, z + dz * 0.37 - 0.032 * cos(a)),
             (x + dx, h - 0.081, z + dz),
             (x + dx * 0.34 - 0.032 * sin(a), h, z + dz * 0.34 + 0.032 * cos(a))],
            [(0, 1, 3), (3, 1, 2)], rng.choice(["527648", "85a45c", "a7b86b", "3e6544"]))


def reception(finish):
    rng = Random(1963567)
    span = RIGHT - ENTRY
    bay = span / 19
    middle = ENTRY + span * 0.5
    with finish("OfficeEntry"):
        entrance()
        for i in range(20):
            x = ENTRY + i * bay
            box(x, 1.552, -0.067, 0.159, 2.739, 0.176, "a9b5b9")
            box(x, 1.552, 0.027, 0.121, 2.739, 0.017, "c4cbd0")
            for side in [-1, 1]:
                box(x + side * 0.084, 1.552, -0.059, 0.012, 2.739, 0.044, "34434b")
        for y in [0.226, 0.526, 2.875]:
            box(middle, y, -0.034, span, 0.067, 0.109, FRAME)
    with finish("OfficePanes"):
        panel(0.808, 1.221, -0.173, 0.918, 2.066, "b4c9d2")
        panel(1.54, 1.221, -0.143, 0.398, 2.207, "a6bbc9")
        for i in range(19):
            panel(ENTRY + bay * (i + 0.5), 1.551, -0.066, bay, 2.714, "adbdc5")
    with finish("OfficeInterior"):
        # Shallow, fully modelled display bay. Furniture placement behind the
        # shades is an interpretation, only the exterior is playable.
        box(RIGHT / 2, 1.421, -2.054, RIGHT, 3.015, 0.085, "51473c")
        box(RIGHT / 2, 0.037, -1.033, RIGHT, 0.079, 1.972, "766756")
        box(RIGHT / 2, 2.872, -1.06, RIGHT, 0.111, 1.977, "817968")
        box(ENTRY, 1.451, -1.135, 0.125, 2.907, 1.913, "8c8a83")
        for i in range(19):
            x = ENTRY + bay * (i + 0.5)
            if i % 4 == 1:
                box(x, 1.398, -1.967, 0.891, 2.418, 0.065, "263134")
                for v in [0.568, 1.091, 1.507, 1.981, 2.498]:
                    box(x, v, -1.8, 0.891, 0.04, 0.305, "91643d")
            if i % 5 == 0:
                turned(x - 0.246, 0.068, -1.27, [(0, 0.16), (2.781, 0.16)], "c7c3b9", 12)
            if i % 3 == 1:
                box(x, 0.781, -1.373, 1.643, 0.064, 0.396, "ae8053")
                for side in [-1, 1]:
                    box(x + side * 0.594, 0.421, -1.373, 0.047, 0.685, 0.168, "282d30")
            if i in (0, 3, 4, 5, 6, 9, 12, 14, 17):
                planter(x + 0.245, -0.576, rng)
            # Pale vertical blinds, a dark weighted hem and separate low glass.
            width = rng.uniform(0.475, 0.577)
            box(x - 0.23, 1.721, -0.196, width, 2.21, 0.026, rng.choice(["abc4bf", "b6c8c0", "b1c6c5"]))
            box(x - 0.23, 0.608, -0.196, width, 0.023, 0.037, "7a9490")
            panel(x, 0.357, -0.277, bay, 0.316, "7b9394")
        # Warm oak slats seen through the entrance.
        for i in range(14):
            box(0.135 + i * 0.092, 1.409, -1.932, 0.061, 2.722, 0.109, "99623b")
    with finish("OfficeLight"):
        for i in range(20):
            x = PITCH * (i + 0.5)
            for z in [-0.487, -1.459]:
                box(x, 2.769, z, 0.903, 0.022, 0.042, "ffeaca")
        for i in [3, 6, 11]:
            box(0.17 + i * 0.092, 1.512, -1.957, 0.011, 1.859, 0.015, "ffcc88")


def office(finish, batches):
    rng = Random(2877618)
    with finish("OfficeStone"):
        # Slightly raised limestone plinth. The front pavement ranges from
        # 19.89 to 20.09. Sink the foundation under the highest and lowest tiles.
        for a, b in [(LEFT, -2.215), (ENTRY, RIGHT)]:
            box((a + b) / 2, -0.105, -0.056, b - a, 0.57, 0.265, "c4bcad")
        limestone(rng, LEFT, RIGHT, 2.92, 3)
        limestone(rng, LEFT, -2.215, -0.12, 8)
        # Recess. Keep the two stone returns and the rear door behind the façade.
        for x in [-2.215, 0]:
            box(x, 1.37, -1.02, 0.056, 3.08, 2.03, JOINT)
            for i in range(8):
                box(x, 0.07 + 0.38 * i, -1.017, 0.076, 0.37, 2.041, "c7c4b8")
        box(-1.107, 2.851, -1.016, 2.215, 0.138, 2.051, "b8b2a1")
        box(-1.107, 1.355, -2.066, 2.221, 3.12, 0.127, "2b3333")
        box(-1.107, -0.081, -1, 2.215, 0.252, 2, "958f84")
        # A solid floor behind the windows replaces the coarse diagonal
        # eave triangles up to the point where they meet the flat roof.
        box(CENTRE, 6.247, -3.84, WIDTH, 13.41, 3.47, "acaba6")
        box(RIGHT - 0.095, 6.247, -1.038, 0.19, 13.41, 2.125, "dbd8cb")
        box(CENTRE, 12.869, -1.077, WIDTH, 0.198, 2.262, "ada998")
        box(LEFT - 0.011, 11.344, -2.35, 0.028, 3.28, 4.635, "cbcabf")
        box(LEFT + 0.07, 6.247, -1.038, 0.14, 13.41, 2.125, "dbd8cb")
        box(CENTRE, 14.485, -4.69, WIDTH, 3.115, 2.932, "cccac3")
        box(CENTRE, 16.053, -4.72, WIDTH, 0.093, 3.106, "d3cec2")
        # Narrow return where the building survey projects beyond the tile.
        box(RIGHT - 1.091, 6.238, -7.929, 2.182, 13.414, 5.444, "d7d2c4")
        box(RIGHT - 1.091, 14.485, -7.97, 2.182, 3.112, 5.531, "c4c0b9")
        box(RIGHT, 6.243, -5.312, 0.09, 13.428, 10.625, "d6d3c8")
        box(RIGHT, 14.485, -6.977, 0.092, 3.102, 7.62, "bdbdb7")
        for y in [4.146, 7.082, 12.962]:
            sill(rng, y)
            box(RIGHT + 0.033, y, -5.312, 0.141, 0.162, 10.625, "b3afa3")
    with finish("OfficeGlass"):
        for k, y in enumerate([5.62, 8.55, 11.49, 14.52]):
            for i in range(27):
                x = LEFT + WIDTH / 27 * (i + 0.5)
                colour = rng.choice(["99aeba", "a5b7c1", "98aebd"] if k == 1 else ["50646f", "546572", "627583"])
                panel(x, y, -3.155 if k == 3 else 0.043, WIDTH / 27, 2.811, colour)
    with finish("OfficeMetal"):
        # The reveal and end coping turn the corner towards Vissersstraat.
        for j in range(1, 10):
            box(RIGHT + 0.048, 6.362, -j * 1.063, 0.016, 13.008, 0.021, JOINT)
        box(RIGHT + 0.065, 16.114, -6.933, 0.169, 0.116, 7.688, EDGE)
        for i in range(6):
            box(-1.107, 0.16 + i * 0.47, -1.992, 2.131, 0.023, 0.054, "454c4a")
        for k, y in enumerate([5.62, 8.55, 11.49, 14.52]):
            z = -3.102 if k == 3 else 0.106
            for i in range(28):
                x = LEFT + WIDTH * i / 27
                box(x, y, z, 0.107 if i % 3 else 0.172, 2.805, 0.187, FRAME)
            for offset in ([-1.337, 1.349] if k else [-1.337, -1.044, 1.349]):
                box(CENTRE, y + offset, z, WIDTH, 0.058, 0.162, FRAME)
            if k == 0:
                for i in [10, 15, 20, 25]:
                    blind(LEFT + i * WIDTH / 27, y, 2.663, 5)
                for i in range(12):
                    # Partially extended screens over the solid left wall.
                    x = LEFT + i * 0.612
                    a, b = (0.193, 0.538) if i % 2 else (0.538, 0.193)
                    add([(u, y + h, v) for u, v in [(x, a), (x + 0.612, b)] for h in [-1.322, 1.322]],
                        [(0, 2, 3, 1)], "c1cbd2" if i % 2 else "adb8be")
                    box(x, y, a, 0.049, 2.701, 0.051, FRAME)
            if k == 1:
                for i in range(0, 28, 3):
                    x = LEFT + i * WIDTH / 27
                    box(x, 10.024, 0.412, 0.122, 5.707, 0.722, "65727a")
                    box(x, 10.024, 0.769, 0.126, 5.707, 0.037, "93a0a9")
                for j in [0, 1, 2]:
                    rod((LEFT, y - 1.12 + j * 0.232, 0.227), (RIGHT, y - 1.12 + j * 0.232, 0.227),
                        0.012, EDGE, 5)
        box(CENTRE, 16.137, -3.197, WIDTH + 0.1, 0.11, 0.39, EDGE)

    with finish("OfficeSign"):
        lettering()
        mark()
    reception(finish)
    # Same survey origin as shared/vismarkt.ts officeSpot(). Blender stores
    # (x, -z, y), before the glTF exporter converts to Y up.
    angle = atan2(37.879179 - 37.327383, -73.908634 + 49.663403)
    for name, (vs, *_) in batches.items():
        if not name.startswith("Office"):
            continue
        for i, (x, z, y) in enumerate(vs):
            vs[i] = (-49.663403 + x * cos(angle) - z * sin(angle),
                     -37.879179 + x * sin(angle) + z * cos(angle), 19.951 + y)
