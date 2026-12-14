"""Batch metre-scale details into one coloured Blender mesh per named part."""

from math import sin, cos, pi
import bpy
from mathutils import Vector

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


def move(start, x, y, z, a=0):
    c, s = cos(a), sin(a)
    for k in range(start, len(vertices)):
        u, v, w = vertices[k]
        vertices[k] = (x + c * u - s * v, -z + s * u + c * v, y + w)


# Embossed lettering with Blender's built-in font. Cache each word in its
# own unit rectangle so the capitals sit on the appropriate fascia.
words = {}


def sign(word, x, y, z, width, height, col='f1e7d4', a=0):
    if word not in words:
        curve = bpy.data.curves.new("Letters", "FONT")
        curve.body = word
        curve.resolution_u = 3
        curve.space_character = 1.09
        obj = bpy.data.objects.new("Typeset", curve)
        bpy.context.collection.objects.link(obj)
        bpy.context.view_layer.update()
        mesh = obj.to_mesh()
        xs = [v.co.x for v in mesh.vertices]
        ys = [v.co.y for v in mesh.vertices]
        mx, my = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        words[word] = (
            [((u - mx) / (max(xs) - min(xs)), (v - my) / (max(ys) - min(ys))) for u, v in zip(xs, ys)],
            [tuple(p.vertices) for p in mesh.polygons],
        )
        obj.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
        bpy.data.curves.remove(curve)
    coords, polys = words[word]
    add([(x + width * u * cos(a), y + height * v, z - width * u * sin(a)) for u, v in coords], polys, col)
