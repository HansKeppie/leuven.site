"""Blender background bake for Leuven's shop windows and walk-in interiors.
Run blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/shop_models.py
"""

from math import sin, cos, pi
from pathlib import Path
from random import Random
import bpy
from mathutils import Vector

out = Path(__file__).resolve().parents[1] / "static/game/Etalage.glb"
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(3000)
vertices = []
faces = []
colours = []
smooth = []
palette = {}


def colour(hex):
    if hex not in palette:
        palette[hex] = tuple((n / 255) ** 2.2 for n in bytes.fromhex(hex)) + (1.0,)
    return palette[hex]


# Dimensions are in metres, with Y up and the customer at positive Z.
def add(points, polygons, c, round_sides=0):
    base = len(vertices)
    vertices.extend((x, -z, y) for x, y, z in points)
    for i, face in enumerate(polygons):
        faces.append(tuple(base + j for j in face))
        colours.append(c)
        smooth.append(i < round_sides)


def box(x, y, z, w, h, d, c, roll=0):
    points = []
    for a, b, t in (
        (-1, -1, -1),
        (1, -1, -1),
        (1, 1, -1),
        (-1, 1, -1),
        (-1, -1, 1),
        (1, -1, 1),
        (1, 1, 1),
        (-1, 1, 1),
    ):
        points.append(
            (
                x + (w * a * cos(roll) - h * b * sin(roll)) / 2,
                y + (w * a * sin(roll) + h * b * cos(roll)) / 2,
                z + t * d / 2,
            )
        )
    add(points, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], c)


def loft(rows, c, n=16):
    # horizontal sections (x,y,z, radius x, radius z)
    points = [
        (x + rx * cos(k * 2 * pi / n), y, z - rz * sin(k * 2 * pi / n))
        for x, y, z, rx, rz in rows
        for k in range(n)
    ]
    polys = []
    for j in range(len(rows) - 1):
        for i in range(n):
            a = j * n + i
            b = j * n + (i + 1) % n
            polys.append((a, b, b + n, a + n))
    polys.extend([list(range(n - 1, -1, -1)), list(range(len(points) - n, len(points)))])
    add(points, polys, c, len(polys) - 2)


def turned(x, y, z, profile, c, n=14):
    loft([(x, y + v, z, r, r) for v, r in profile], c, n)


def oval(x, y, z, w, h, d, c, n=12):
    loft(
        [
            (x, y + h * sin(k * pi / 6), z, w * max(0.025, cos(k * pi / 6)), d * max(0.025, cos(k * pi / 6)))
            for k in range(-3, 4)
        ],
        c,
        n,
    )


def rod(a, b, r, c, n=8):
    a = Vector(a)
    b = Vector(b)
    axis = (b - a).normalized()
    u = axis.orthogonal().normalized() * r
    v = axis.cross(u)
    points = [p + u * cos(2 * pi * i / n) + v * sin(2 * pi * i / n) for p in (a, b) for i in range(n)]
    add(
        points,
        [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
        + [list(range(n - 1, -1, -1)), list(range(n, 2 * n))],
        c,
        n,
    )


def save(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    attr = mesh.color_attributes.new(name="COLOR_0", type="BYTE_COLOR", domain="CORNER")
    for poly, hex, soft in zip(mesh.polygons, colours, smooth):
        poly.use_smooth = soft
        for j in poly.loop_indices:
            attr.data[j].color = colour(hex)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    vertices.clear()
    faces.clear()
    colours.clear()
    smooth.clear()


oak = "af7848"
light = "e4b578"
dark = "38251f"
steel = "aeb7b5"
cream = "f6edda"
ink = "202726"
brass = "cc914a"
covers = [
    ink,
    "322953",
    "326176",
    "507c63",
    "8b3e32",
    "e3b640",
    "d76646",
    "983654",
    "282938",
    "d0ccc1",
    "618bac",
    "cc6356",
    "5c5246",
    cream,
]
# A metre-wide bay of books, including inset paper, headbands and stamped spines.
for variant in range(2):
    wood = oak if not variant else "37312b"
    box(0, 1.23, -0.145, 1, 2.46, 0.025, dark)
    for s in (-1, 1):
        box(s * 0.486, 1.23, 0, 0.028, 2.46, 0.345, wood)
    for level in range(8):
        y = 0.078 + level * 0.335
        box(0, y, 0, 1, 0.031, 0.351, wood)
        if level == 7:
            break
        x = -0.463
        while x < 0.413:
            w = rng.uniform(0.028, 0.073)
            if variant and rng.random() < 0.30:
                w = 0.161
            if x + w > 0.475:
                break
            h = rng.uniform(0.209, 0.291)
            z = 0.116 + rng.uniform(-0.021, 0.028)
            c = rng.choice(covers)
            box(x + w / 2, y + 0.016 + h / 2, z - 0.104, w - 0.002, h, 0.208, c)
            box(x + w / 2, y + 0.016 + h, z - 0.111, w - 0.012, 0.001, 0.192, cream)
            band = brass if rng.random() < 0.55 else cream
            for v in (0.18, 0.72, 0.79):
                box(x + w / 2, y + 0.016 + h * v, z + 0.0008, w * 0.74, 0.007, 0.002, band)
            if w > 0.15:
                box(x + w / 2, y + 0.016 + h * 0.44, z + 0.0015, 0.127, h * 0.375, 0.002, rng.choice(covers))
                box(x + w / 2, y + 0.016 + h * 0.41, z + 0.004, 0.048, h * 0.27, 0.002, cream, 0.52)
            x += w
    save("Albums" if variant else "Boeken")
# Raised baking trays with slashed loaves, rolls, chocolate buns and tarts.
box(0, 0.01, 0, 1, 0.019, 0.48, "534238")
for x in [-0.493, 0.493]:
    box(x, 0.028, 0, 0.014, 0.042, 0.49, brass)
for k in range(4):
    x = -0.37 + k * 0.245
    for j in range(3):
        z = 0.155 - j * 0.155
        if k == 0:
            oval(x, 0.059, z, 0.108, 0.043, 0.061, "bf732a")
            for t in [-0.05, 0, 0.05]:
                rod((x + t - 0.012, 0.094, z - 0.026), (x + t + 0.012, 0.096, z + 0.023), 0.006, "f0c77c", 6)
        elif k == 1:
            for t in range(-3, 4):
                oval(
                    x + t * 0.024,
                    0.055,
                    z + 0.006 * t * t,
                    0.031,
                    0.041 - 0.005 * abs(t),
                    0.056 - 0.009 * abs(t),
                    ["df902f", "c57225"][t % 2],
                    9,
                )
        elif k == 2:
            turned(x, 0.017, z, [(0, 0.048), (0.037, 0.067), (0.042, 0.065)], "ca7a31")
            turned(x, 0.058, z, [(0, 0.055), (0.006, 0.053)], "fee1a2")
            for r in range(5):
                oval(
                    x + 0.03 * cos(1.257 * r),
                    0.072,
                    z + 0.03 * sin(1.257 * r),
                    0.014,
                    0.012,
                    0.014,
                    "ac2320",
                    7,
                )
        else:
            oval(x, 0.051, z, 0.09, 0.033, 0.039, "cc8e48")
            oval(x, 0.077, z, 0.082, 0.014, 0.032, "4b291b")
save("Patisserie")

# Chocolate rows. Small pleated paper cases, dark ganache and coloured pralines.
box(0, 0.008, 0, 1, 0.016, 0.425, "311d1c")
for col, c in enumerate([cream, "77412d", "e7a620", "98b757", "391d16", "a53f32", "63321e", "899abe"]):
    x = (col - 3.5) * 0.122
    box(x, 0.02, 0, 0.117, 0.012, 0.414, "915a32")
    for j in range(6):
        for t in [-1, 1]:
            z = (j - 2.5) * 0.066
            u = x + 0.028 * t
            turned(u, 0.025, z, [(0, 0.019), (0.018, 0.026)], "422924", 8)
            if col % 2:
                box(u, 0.049, z, 0.038, 0.023, 0.042, c)
                box(u, 0.062, z, 0.007, 0.002, 0.037, brass, 0.3)
            else:
                turned(u, 0.036, z, [(0, 0.021), (0.013, 0.021), (0.025, 0.013), (0.027, 0.005)], c, 9)
save("Pralines")

# Twin-group lever machine with a warming tray, cup stacks and steam wands.
box(0, 0.037, 0, 0.769, 0.071, 0.507, ink)
box(0, 0.259, -0.13, 0.731, 0.38, 0.225, steel)
box(0, 0.405, 0.016, 0.748, 0.17, 0.431, "e2d9bf")
for t in (-1, 1):
    x = t * 0.354
    box(x, 0.249, -0.023, 0.053, 0.445, 0.393, "4c655c")
    box(x, 0.448, 0.192, 0.053, 0.118, 0.123, "4c655c")
    rod((x, 0.489, -0.16), (x, 0.489, 0.22), 0.009, brass)
    x = t * 0.14
    turned(x, 0.268, 0.127, [(0, 0.031), (0.027, 0.074), (0.06, 0.074)], steel)
    rod((x, 0.289, 0.144), (x + 0.012, 0.289, 0.365), 0.018, ink)
    rod((t * 0.279, 0.357, 0.199), (t * 0.31, 0.128, 0.241), 0.009, steel)
    for j in range(4):
        box(x + j * 0.026 - 0.039, 0.412, 0.234, 0.019, 0.024, 0.01, ink)
        box(x + j * 0.026 - 0.039, 0.416, 0.24, 0.008, 0.004, 0.002, "e2b355")
    for z in [0.119, -0.031]:
        for j in range(3):
            turned(x, 0.49 + j * 0.025, z, [(0, 0.046), (0.044, 0.027), (0.053, 0.028)], cream)
            oval(x + 0.045, 0.51 + j * 0.025, z, 0.015, 0.013, 0.008, cream)
for i in range(25):
    box((i - 12) * 0.028, 0.075, 0.117, 0.009, 0.009, 0.214, steel)
rod((-0.331, 0.525, -0.117), (0.331, 0.525, -0.117), 0.009, brass)
save("Espresso")

# Tailored jackets hanging from individual triangular hangers.
for i, c in enumerate(["385c5a", "c38b63", "e9ddc9", "323d5c", "a74735", "e2c34b", "565647", "729aad"]):
    x = (i - 3.5) * 0.119
    rod((x, 1.57, 0), (x, 1.71, 0), 0.005, brass)
    for s in (-1, 1):
        rod((x, 1.59, 0), (x, 1.493, s * 0.216), 0.012, oak)
        loft(
            [
                (x + 0.014, 0.94, s * 0.24, 0.048, 0.054),
                (x, 1.26, s * 0.211, 0.047, 0.07),
                (x, 1.48, s * 0.174, 0.044, 0.059),
            ],
            c,
            9,
        )
        rod((x + 0.05, 1.493, s * 0.094), (x + 0.054, 1.29, 0.0), 0.009, cream)
    loft(
        [
            (x, 0.833, 0, 0.057, 0.237),
            (x, 1.184, 0, 0.042, 0.187),
            (x, 1.459, 0, 0.055, 0.216),
            (x, 1.52, 0, 0.05, 0.127),
            (x, 1.54, 0, 0.032, 0.069),
        ],
        c,
        12,
    )
for side in [-0.527, 0.527]:
    rod((side, 0.025, 0), (side, 1.75, 0), 0.016, brass)
    box(side, 0.018, 0, 0.057, 0.033, 0.64, ink)
rod((-0.54, 1.703, 0), (0.54, 1.703, 0), 0.018, brass)
save("Kleding")
# Hand thrown tulip cups on dark wood saucers.
for i in range(4):
    x = (i - 1.5) * 0.194
    turned(x, 0, 0, [(0, 0.053), (0.007, 0.082), (0.013, 0.082), (0.012, 0.036)], cream)
    turned(x, 0.013, 0, [(0, 0.027), (0.026, 0.046), (0.067, 0.051), (0.07, 0.048)], cream)
    turned(x, 0.079, 0, [(0, 0.046), (0.002, 0.047)], "85451c")
    for j in range(4):
        oval(x, 0.082, -0.02 + j * 0.011, 0.016 + 0.003 * j, 0.001, 0.003, "f5d6ae", 10)
    path = [(x + 0.046 + 0.022 * sin(j * pi / 8), 0.05 + 0.021 * cos(j * pi / 8), 0) for j in range(9)]
    for a, b in zip(path, path[1:]):
        rod(a, b, 0.005, cream)
save("Koffie")

bpy.ops.export_scene.gltf(
    filepath=str(out),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
