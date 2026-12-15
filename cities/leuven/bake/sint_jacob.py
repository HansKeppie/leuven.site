"""Sint-Jacobskerk, viewed from Sint-Jacobsplein.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/sint_jacob.py
"""

import sys
import json
from pathlib import Path
from math import cos, sin, pi, atan2, hypot
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import blender_mesh as m
from blender_mesh import add, box, rod, move, save, turned

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

out = Path(__file__).resolve().parents[1]
# The GRB footprint, GBG 2231583. The two main roof ridges intersect
# at the local origin. Heights follow the one-metre Leuven DSM.
shell = {"x": -653, "z": -84.38, "yaw": 0.583, "y": 23.375, "vertices": [], "faces": []}
stone, light, weather, base = "b5a789", "d4c7a6", "918975", "7e796d"
slate, lead, shadow, glass = "434956", "666c72", "262626", "3d4a4b"


def mass(points, faces, colour, roof=False):
    # The unadorned volumes also supply the packed aerial and flight meshes.
    off = len(shell["vertices"])
    shell["vertices"].extend([[round(c * 100) for c in p] for p in points])
    # Packed maps and downward roof traces cull back faces. Orient both
    # sides of a pitched roof and all eight sides of the spire upwards.
    if roof:

        def upward(f):
            a, b, c = (points[k] for k in f[:3])
            return (b[2] - a[2]) * (c[0] - a[0]) > (b[0] - a[0]) * (c[2] - a[2])

        faces = [f if upward(f) else f[::-1] for f in faces]
    for f in faces:
        for i in range(2, len(f)):
            shell["faces"].append([off + f[0], off + f[i - 1], off + f[i], int(roof)])
    add(points, faces, colour)


def footprint(loop, h, colour=stone):
    n = len(loop)
    points = [(x, y, z) for y in (-1.6, h) for x, z in loop]
    faces = [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    faces.append(tuple(reversed(range(n, n * 2))))
    mass(points, faces, colour)


def slab(x, u, z, v, h, colour=stone):
    footprint([(x, z), (u, z), (u, v), (x, v)], h, colour)


def pitched(x, u, z, v, h, ridge, across=False, colour=stone):
    slab(x, u, z, v, h, colour)
    # From the south the transept gable faces the viewer.
    if across:
        pts = [(x, h, z), (u, h, z), ((x + u) / 2, ridge, z), (x, h, v), (u, h, v), ((x + u) / 2, ridge, v)]
    else:
        pts = [(x, h, v), (x, h, z), (x, ridge, (z + v) / 2), (u, h, v), (u, h, z), (u, ridge, (z + v) / 2)]
    mass(pts, [(0, 2, 1), (3, 4, 5)], colour)
    mass(pts, [(0, 3, 5, 2), (1, 2, 5, 4)], slate, True)
    rod(pts[2], pts[5], 0.097, lead, 6)


# Nave, crossing, choir, and the low vestry next to the choir.
pitched(-28.5, 2.4, -5.17, 5.17, 20.44, 28.59)
pitched(-4.75, 7.53, -19.09, 18.75, 20.44, 28.59, True)
pitched(7.46, 21, -4.99, 5, 14.76, 21.18)
slab(7.42, 23.29, 4.83, 9.95, 6.32, weather)
slab(7.44, 12.12, -18.95, -4.68, 9.89, weather)
apse = [(20.96, -4.99), (23.28, -4.99), (26.2, -2.16), (26.2, 2.3), (23.28, 5), (20.96, 5)]
footprint(apse, 14.76)
mass([(21, 21.18, 0)] + [(x, 14.76, z) for x, z in apse], [(0, i + 1, i + 2) for i in range(5)], slate, True)
for side in [-1, 1]:
    z = side * 11.22
    slab(-34.51, -4.61, min(0, z), max(0, z), 8.83)
    mass(
        [(-34.51, 8.83, z), (-4.61, 8.83, z), (-4.61, 12.31, side * 4.22), (-34.51, 12.31, side * 4.22)],
        [(0, 1, 2, 3)],
        slate,
        True,
    )
    for x in [-34.51, -4.61]:
        mass([(x, 8.83, z), (x, 8.83, side * 4.22), (x, 12.31, side * 4.22)], [(0, 1, 2)], weather)
    # The two shallow side chapels have their own gables.
    far = 18.76 if side > 0 else -19.84
    pitched(-11.77, -4.7, min(far, 0), max(far, 0), 11.23, 16.9, True, weather)
    pitched(-26.84, -20.3, min(12.54 * side, 9.82 * side), max(12.54 * side, 9.82 * side), 7.26, 10.38, True, light)
# Romanesque west tower. A short square skirt makes the transition to
# the steep eight-sided spire and its four open dormers.
tx = -30.46
slab(tx - 4.18, tx + 4.18, -4.32, 4.32, 22.58)
ring = [
    (tx + x, 22.58, z)
    for x, z in [
        (-4.52, -4.58),
        (0, -4.58),
        (4.52, -4.58),
        (4.52, 0),
        (4.52, 4.58),
        (0, 4.58),
        (-4.52, 4.58),
        (-4.52, 0),
    ]
]
top = [(tx + 3.45 * cos(k * pi / 4 - 3 * pi / 4), 26.32, 3.45 * sin(k * pi / 4 - 3 * pi / 4)) for k in range(8)]
mass(
    ring + top + [(tx, 41.69, 0)],
    [(i, (i + 1) % 8, (i + 1) % 8 + 8, i + 8) for i in range(8)] + [(8 + i, 8 + (i + 1) % 8, 16) for i in range(8)],
    slate,
    True,
)
(out.parents[1] / "shared/sintJacob.json").write_text(json.dumps(shell, separators=(",", ":")) + "\n")


def face(x, z, yaw, build, *args):
    start = len(m.vertices)
    build(*args)
    move(start, x, 0, z, yaw)


def arch(x, sill, width, height, columns=2, rounded=False, fill=glass):
    # Recessed paired lights inside a pointed stone archivolt. For the
    # belfry use round heads and open horizontal louvres instead.
    w = width / 2
    lift = w if rounded else w * 1.52
    y = sill + height - lift

    def rim(r):
        if rounded:
            return [(x - r * cos(pi * j / 14), y + r * sin(pi * j / 14)) for j in range(15)]
        inset = (lift * lift - w * w) / (2 * w)

        a = atan2(lift, inset)
        arc = [
            (r * cos(a * j / 8) + inset * (cos(a * j / 8) - 1), y + (r + inset) * sin(a * j / 8)) for j in range(9)
        ]
        return [(x - u, v) for u, v in arc] + [(x + u, v) for u, v in arc[-2::-1]]

    arc = rim(w)
    opening = [(x - w, sill, 0.035)] + [(u, v, 0.035) for u, v in arc] + [(x + w, sill, 0.035)]
    add(opening, [tuple(reversed(range(len(opening))))], fill)

    def bead(path, r, d, col):
        for (u, v), (q, t) in zip(path, path[1:]):
            rod((u, v, d), (q, t, d), r, col, 5)

    bead(arc, 0.109, 0.081, weather)
    bead(rim(w + 0.146), 0.078, 0.159, light)
    for side in (-1, 1):
        a = x + side * (w + 0.067)
        box(a, (sill + y) / 2, 0.105, 0.271, y - sill + 0.067, 0.22, weather)
        box(a + side * 0.093, (sill + y) / 2, 0.196, 0.118, y - sill, 0.091, light)
        box(a, y, 0.153, 0.369, 0.223, 0.318, light)
    box(x, sill - 0.022, 0.135, width + 0.55, 0.204, 0.31, light)
    if rounded:
        for i in range(12):
            b = sill + (i + 0.63) * (y - sill) / 12
            box(x, b, 0.059, width - 0.13, 0.094, 0.084, iron)
    elif columns:
        for i in range(1, columns):
            a = x - w + i * width / columns
            box(a, (y + sill) / 2, 0.088, 0.083, y - sill, 0.104, lead)
        for i in range(1, round(y - sill) + 1):
            box(x, sill + i * (y - sill) / (round(y - sill) + 0.85), 0.088, width - 0.1, 0.042, 0.054, lead)
        for i in range(columns):
            a = x - w + (i + 0.5) * width / columns
            for side in (-1, 1):
                rod((a + side * w / columns, y, 0.088), (a, y + w * 0.42, 0.09), 0.041, lead, 5)
        for i in range(8):
            a = i * pi / 4
            b = (i + 1) * pi / 4
            rod(
                (x + w * 0.31 * cos(a), y + w * (0.7 + 0.31 * sin(a)), 0.11),
                (x + w * 0.31 * cos(b), y + w * (0.7 + 0.31 * sin(b)), 0.11),
                0.056,
                light,
                5,
            )


def buttress(x, h, depth=1.05):
    for y, top, w, d in [
        (0, h * 0.36, 0.95, depth),
        (h * 0.36, h * 0.77, 0.81, 0.76 * depth),
        (h * 0.77, h, 0.68, 0.52 * depth),
    ]:
        box(x, (y + top) / 2, d * 0.48, w, top - y, d, stone)
        box(x, top, d * 0.48, w + 0.09, 0.226, d + 0.08, light)
        box(x, top - 0.172, d * 0.48, w + 0.035, 0.115, d + 0.028, weather)
    box(x, h + 0.184, 0.26 * depth, 0.694, 0.18, 0.61 * depth, lead)


def gable(x, w, h, top):
    for side in (-1, 1):
        rod((x + side * w, h, 0.143), (x, top, 0.143), 0.17, light, 6)
    box(x, top + 0.443, 0.14, 0.12, 1.22, 0.118, weather)
    box(x, top + 0.557, 0.14, 0.749, 0.107, 0.116, weather)


def end_wall():
    for side in (-1, 1):
        a = 1.39 + side * 3.86
        box(a, 0.72, 0.035, 4.52, 2.14, 0.186, base)
        box(a, 2, 0.19, 4.61, 0.229, 0.278, light)
    for x in (-3.82, 6.6):
        buttress(x, 20.18, 1.38)
    arch(1.39, 5.42, 6.93, 15.48, 5)
    arch(1.39, 0.05, 2.54, 4.73, 0, False, "634537")
    for x in range(-5, 6):
        box(1.39 + x * 0.231, 1.4, 0.083, 0.026, 2.77, 0.037, shadow)
    for h in [0.66, 2.16]:
        for side in [-1, 1]:
            box(1.39 + side * 0.731, h, 0.13, 0.98, 0.134, 0.073, iron)
    for x in [-1, 0, 1]:
        box(1.39 + x * 0.34, 23.01, 0.023, 0.24, 1.11, 0.087, shadow)
    gable(1.39, 6.18, 20.43, 28.59)
    for x in (-2.67, 5.45):
        box(x, 12.05, 0.157, 0.21, 17.42, 0.24, light)


iron = "36393a"
face(0, 18.75, 0, end_wall)
face(2.78, -19.09, pi, end_wall)


def nave():
    for x in [-23.61, -18.96, -14.31, -9.66, -5.01]:
        arch(x, 12.87, 3.55, 7.01, 3)
    for i in range(6):
        x = -25.94 + i * 4.65
        box(x, 16.76, 0.06, 0.47, 7.35, 0.17, stone)
        box(x, 19.93, 0.115, 0.59, 0.31, 0.234, light)
    box(-15.53, 12.76, 0.09, 21.72, 0.232, 0.321, light)
    box(-15.53, 20.41, 0.09, 21.72, 0.27, 0.39, lead)


def chapel():
    arch(0, 0.3, 2.66, 4.79, 0, False, "46535c")
    for j in range(9):
        box(-1.06 + j * 0.263, 2.05, 0.09, 0.024, 3.43, 0.04, shadow)
    for h in [1.01, 3.21]:
        box(0, h, 0.14, 2.55, 0.089, 0.133, shadow)
    gable(0, 3.29, 7.26, 10.38)


def tower_side(n):
    count = 3 if n == 1 else 2
    for i in range(count):
        x = (i - (count - 1) * 0.5) * 2.22
        arch(x, 17.09, 1.27, 4.518, 0, True, shadow)
    for y in [10.26, 16.66, 22.26]:
        box(0, y, 0.07, 8.48, 0.224, 0.36, weather)
        box(0, y + 0.142, 0.123, 8.53, 0.1, 0.414, light)
    for i in range(15):
        box((i - 7) * 0.55, 22.02, 0.134, 0.24, 0.348, 0.237, light)
    if n == 1:
        arch(0, 1.53, 3.95, 6.68, 0, True, shadow)
        for x in [-3.84, 3.84]:
            buttress(x, 14.9, 0.35)
        for y in [8.77, 13.67]:
            box(0, y, 0.07, 8.52, 0.218, 0.36, weather)
            box(0, y + 0.142, 0.123, 8.52, 0.1, 0.414, light)
    for x in (-3.98, 3.98):
        box(x, 19.297, 0.103, 0.344, 5.56, 0.235, light)


for side in [-1, 1]:
    face(0 if side > 0 else -29.02, side * 5.17, 0 if side > 0 else pi, nave)
    face(-23.57, side * 12.54, 0 if side > 0 else pi, chapel)
    z = side * 11.22
    box(-22.96, 1.22, z, 23.16, 2.87, 0.24, base)
    box(-22.96, 2.71, z, 23.27, 0.237, 0.424, light)
    box(-22.96, 8.79, z, 23.26, 0.19, 0.34, lead)
    for x in [-30.03, -17.61, -13.73]:
        face(x, z, 0 if side > 0 else pi, arch, 0, 2.87, 3.11, 5.36, 0, False, "aa967a")
    face(-8.27, 18.76 if side > 0 else -19.84, 0 if side > 0 else pi, arch, 0, 3.12, 3.32, 7.54, 2)
    for x in [-34.12, -27.58, -19.85, -15.58, -11.83]:
        face(x, z, 0 if side > 0 else pi, buttress, 0, 8.68, 0.56)
    for i in range(3):
        face(10.43 + 4.49 * i, side * 5, 0 if side > 0 else pi, arch, 0, 7.73, 2.76, 6.78, 2)
    for x in [-22.38, -13.51]:
        box(x, 21.04, side * 4.74, 1.06, 1.07, 1.69, slate)
        box(x, 21.12, side * 5.61, 0.62, 0.75, 0.057, shadow)
        box(x, 21.59, side * 4.71, 1.29, 0.165, 2.07, lead)

# Blind side arches below the nave, and three tall lights in the apse.
for side in [-1, 1]:
    face(-8.235, 18.76 if side > 0 else -19.84, 0 if side > 0 else pi, gable, 0, 3.54, 11.23, 16.9)
    face(-11.77, side * 15.42, -pi / 2, arch, 0, 2.17, 3.29, 7.89, 0, False, "934e37")
    for x in [-11.31, -5.27]:
        face(x, 18.76 if side > 0 else -19.84, 0 if side > 0 else pi, buttress, 0, 10.96, 0.79)
    for a in [6.08, 10.31]:
        face(-34.51, a * side, -pi / 2, buttress, 0, 8.4, 0.48)
    face(-34.51, 7.92 * side, -pi / 2, arch, 0, 0.98, 2.26, 5.6, 0, False, "aa967a")
    face(7.53, side * 14.21, pi / 2, arch, 0, 10.62, 3.88, 8.85, 3)
    for u in [12.49, 17.05, 21.78]:
        face(u, 5 * side, 0 if side > 0 else pi, buttress, 0, 14.32, 0.81)
for (x, z), (q, t) in zip(apse[1:4], apse[2:5]):
    a = atan2(t - z, x - q)
    face((x + q) / 2, (z + t) / 2, a, arch, 0, 6.12, hypot(q - x, t - z) - 1.5, 8, 2)
    face(x, z, a, buttress, 0, 14.34, 0.9)
for x in [9.58, 13.43, 17.32, 21.19]:
    face(x, 9.95, 0, arch, 0, 1.9, 1.65, 3.07, 2)
box(15.355, 6.37, 7.39, 16.14, 0.29, 5.37, lead)
box(15.355, 1.04, 9.95, 15.87, 0.15, 0.29, light)
for n in [0, 1, 2, 3]:
    a = n * pi / 2
    if n != 3:
        face(tx - 4.18 * sin(a), 4.32 * cos(a), -a, tower_side, n)

    def dormer():
        box(0, 33.11, 1.89, 1.53, 2.25, 1.29, slate)
        box(0, 33.07, 2.55, 1.03, 1.77, 0.091, shadow)
        box(0, 34.23, 1.94, 1.79, 0.168, 1.63, lead)
        for i in range(6):
            box(0, 32.42 + 0.248 * i, 2.62, 1, 0.083, 0.045, lead)

    face(tx, 0, a, dormer)
turned(tx, 41.01, 0, [(0, 0.14), (0.76, 0.15), (0.93, 0.235), (1.19, 0.114), (2.47, 0.038)], lead, 9)
box(tx, 42.96, 0, 1.01, 0.071, 0.091, iron)
save("SintJacob")
bpy.ops.export_scene.gltf(
    filepath=str(out / "static/game/SintJacob.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
