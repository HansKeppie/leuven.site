"""One restaurant, two street walls. Each model takes its own pavement datum.
blender -b --factory-startup --python cities/leuven/bake/tajmahal.py
"""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

brick, fire, dark_red = "ad5e42", "9c5137", "88422a"
stone, sill, plinth = "d7c6a9", "b6aa9e", "928980"
milk, cream, gilt = "fff8e6", "ecdccc", "d2a460"
wood, oak, walnut = "805038", "70412e", "4b3027"
metal, ash, black = "504945", "373232", "17161a"


def export(file):
    for mesh in bpy.data.meshes:
        if mesh.users and mesh.validate():
            raise ValueError(f"Invalid mesh {mesh.name}")
    bpy.ops.export_scene.gltf(
        filepath=str(here.parent / ("static/game/" + file + ".glb")),
        export_format="GLB",
        export_yup=True,
        export_materials="NONE",
        export_vertex_color="ACTIVE",
    )
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)


def slab(a, b, low, high, z, depth, c):
    box((a + b) / 2, (low + high) / 2, z, b - a, high - low, depth, c)


def title(x, y, z, width, height, depth, slant=0):
    # Thick individual letters standing clear of the arch.
    curve = bpy.data.curves.new("Script", "FONT")
    curve.body = "Taj Mahal"
    curve.shear = slant
    curve.resolution_u = 4
    curve.offset = 0.015
    curve.extrude = 0.013
    obj = bpy.data.objects.new("Letters", curve)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    mesh = obj.to_mesh()
    lo, hi = [tuple(fn(v.co[i] for v in mesh.vertices) for i in range(3)) for fn in (min, max)]

    def place(v):
        a, b, d = [(v.co[i] - lo[i]) / (hi[i] - lo[i]) for i in range(3)]
        return x + width * (a - 0.5), y + height * (b - 0.5), z + depth * d

    add([place(v) for v in mesh.vertices], [tuple(p.vertices) for p in mesh.polygons], milk)
    obj.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


def arch(x, w, base, spring, rise, z, frame, rim, d, face, blocks=False):
    # Stone or radial brick arch with returned inner edge and a separate
    # curved pane beneath. Keep the centre of a doorway open below base.
    n = 21
    for i in range(n):

        def at(j, r):
            t = (j / n - 0.5) * pi
            return x + (w / 2 + r) * sin(t), spring + (rise + r) * cos(t)

        a, b = at(i, 0), at(i + 1, 0)
        if face:
            add([(a[0], base, z), (b[0], base, z), (*b, z), (*a, z)], [(0, 1, 2, 3)], face)
        c, e = at(i + 1, rim), at(i, rim)
        colour = (
            frame if not blocks else stone if i in (0, 1, 5, 6, 10, 14, 15, 19, 20) else [fire, brick, dark_red][i % 3]
        )
        add(
            [(*v, p) for p in (z - 0.018, z + d) for v in (a, b, c, e)],
            [(4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (0, 4, 7, 3), (1, 2, 6, 5)],
            colour,
        )
    for s in (-1, 1):
        box(x + s * (w + rim) / 2, (spring + base) / 2, z + d / 2, rim, spring - base, d, frame)


def emblem(x, y, z, scale, ring):
    # A small golden dome flanked by four minarets.
    start = len(vertices)
    if ring:
        for i in range(32):

            def edge(j):
                return 0.224 * cos(j * pi / 16), 0.224 * sin(j * pi / 16), 0

            rod(edge(i), edge(i + 1), 0.005, cream, 6)
        sign("Taj Mahal", 0, 0.088, 0.001, 0.293, 0.059, cream)
    box(0, -0.099, 0, 0.314, 0.014, 0.006, gilt)
    box(0, -0.057, 0, 0.155, 0.077, 0.006, gilt)
    box(0, -0.059, 0.004, 0.046, 0.069, 0.004, black)
    oval(0, -0.005, 0, 0.052, 0.043, 0.005, gilt, 8)
    for s in (-1, 1):
        rod((s * 0.026, 0.024, 0), (0, 0.055, 0), 0.005, gilt, 6)
        for u in (0.096, 0.151):
            box(s * u, -0.039, 0, 0.009, 0.124, 0.006, gilt)
            box(s * u, -0.011, 0, 0.019, 0.007, 0.006, gilt)
            oval(s * u, 0.023, 0, 0.011, 0.014, 0.006, gilt, 6)
    for k in range(start, len(vertices)):
        vertices[k] = tuple(t * scale for t in vertices[k])
    move(start, x, y, z)


# Lakenweversstraat 1. Three bays separated by banded piers. The upper
# three arches are blind, set back behind the projecting brickwork.
left, right = -3.56, 3.64
bays = (-2.296, 0.04, 2.376)
piers = (left, -1.128, 1.208, right)
slab(left, right, 3.539, 7.867, -0.103, 0.371, brick)
for x in bays:
    slab(x - 1.071, x + 1.071, 2.866, 3.577, 0.093, 0.132, fire)
    slab(x - 1.036, x + 1.036, 4.228, 7.113, 0.101, 0.101, "91472f")
    for s in (-1, 1):
        box(x + s * 0.953, 5.407, 0.209, 0.198, 2.319, 0.245, brick)
    for i in range(4):
        h = 7.231 + 0.033 * (i // 2)
        box(x + (i - 1.5) * 0.454, h, 0.223, 0.326, 0.137, 0.187, dark_red)
        box(x + (i - 1.5) * 0.454, h + 0.091, 0.274, 0.379, 0.077, 0.203, brick)
        box(x + (i - 1.5) * 0.454, h + 0.175, 0.31, 0.422, 0.056, 0.186, fire)
for i, x in enumerate(piers):
    w = 0.417 if i in (1, 2) else 0.323
    x = min(right - w / 2, max(left + w / 2, x))
    box(x, 4.199, 0.204, w, 6.937, 0.325, brick)
    for n in range(3):
        box(x, 7.569 + 0.105 * n, 0.259, w + 0.083 * n, 0.103, 0.261 + n * 0.048, fire)
    box(x, 7.872, 0.174, w + 0.118, 0.284, 0.584, dark_red)
for x in bays[1:]:
    box(x, 0.861, 0.164, 2.087, 0.39, 0.272, brick)
slab(left, right, 7.632, 7.862, 0.027, 0.539, dark_red)
save("TajMahal_Brick")
for x in bays:
    arch(x, 1.797, 0.978, 2.804, 0.594, 0.156, brick, 0.187, 0.219, None, True)
    arch(x, 1.549, 4.27, 6.306, 0.543, 0.172, brick, 0.201, 0.182, None, True)
    box(x, 4.236, 0.273, 1.846, 0.071, 0.328, plinth)
    box(x, 4.291, 0.307, 1.872, 0.032, 0.272, "998d7e")
save("TajMahal_Arches")
for i, x in enumerate(piers):
    w = 0.539 if i in (1, 2) else 0.355
    x = min(right - w / 2, max(left + w / 2, x))
    for k in range(4):
        box(x, 1.086 + 0.525 * k, 0.288, w, 0.117, 0.192, stone)
    for k in range(4):
        box(x, 4.478 + 0.52 * k, 0.251, w, 0.134, 0.246, stone)
    box(x, 0.146, 0.15, w, 0.986, 0.428, plinth)
    box(x, 0.661, 0.184, w, 0.115, 0.417, sill)
    box(x, 7.993, 0.172, w + 0.118, 0.078, 0.643, ash)
for x in bays[1:]:
    box(x, 0.154, 0.181, 1.986, 0.978, 0.332, plinth)
    for n in (-1, 0, 1):
        box(x + 0.596 * n, 0.307, 0.357, 0.012, 0.548, 0.027, ash)
    box(x, 0.65, 0.272, 2.011, 0.089, 0.224, sill)
    box(x, 1.01, 0.248, 1.968, 0.117, 0.386, sill)
slab(left, right, 3.944, 4.054, 0.155, 0.535, stone)
slab(left, right, 7.853, 7.906, 0.138, 0.562, metal)
save("TajMahal_Stone")

# Two timber leaves and a letter slot on the right. The adjoining
# window sills rise just above the lower panels of the doors.
for i, x in enumerate(bays):
    w = 1.782
    slab(x - 0.902, x + 0.902, 1.062, 2.806, 0.093, 0.052, "392824")
    arch(x, w, 2.462, 2.80, 0.592, 0.19, oak, 0.049, 0.074, "746d65")
    for j in range(3):
        u = x + (j - 1) * 0.517
        sign(("Indian", "&", "Nepalese")[j], u, 2.701, 0.209, 0.382 if j != 1 else 0.071, 0.052, ash)
    for y in (1.094, 2.481):
        box(x, y, 0.228, w, 0.078, 0.099, wood)
    for s in (-1, 1):
        box(x + s * 0.858, 1.797, 0.22, 0.077, 1.403, 0.106, oak)
    for j in ([-0.436, 0.436] if i else [0]):
        box(x + j, 2.884, 0.221, 0.041, 0.812, 0.062, oak)
    if i:
        for s in (-1, 1):
            box(x + s * 0.43, 1.79, 0.215, 0.044, 1.383, 0.113, oak)
    if not i:
        box(x - 0.731, 1.336, 0.201, 0.133, 0.227, 0.006, "b5ad99")
        for j in range(7):
            box(x - 0.731, 1.403 - 0.023 * j, 0.206, 0.109 if j else 0.069, 0.007, 0.004, "554d42")
save("TajMahal_Frames")
x = bays[0]
box(x, -0.036, 0.161, 1.868, 0.128, 0.502, plinth)
box(x, -0.005, 0.183, 1.824, 0.034, 0.467, sill)
for u in (-0.441, 0.441):
    slab(x + u - 0.442, x + u + 0.442, -0.051, 1.076, 0.164, 0.108, oak)
    for n in range(8):
        box(x + u + (n - 3.5) * 0.098, 0.524, 0.227, 0.091, 0.971, 0.021, wood if n % 3 else oak)
    for h in (0.057, 1.059):
        box(x + u, h, 0.245, 0.878, 0.064, 0.043, walnut)
    box(x + u, 1.055, 0.279, 0.864, 0.022, 0.03, sill)
    box(x + u, 1.013, 0.301, 0.852, 0.021, 0.022, wood)
box(x, 1.258, 0.241, 0.077, 2.419, 0.093, oak)
box(x + 0.49, 0.915, 0.269, 0.352, 0.079, 0.053, sill)
box(x + 0.49, 0.917, 0.301, 0.316, 0.023, 0.013, ash)
rod((x - 0.093, 0.902, 0.273), (x - 0.093, 0.979, 0.273), 0.014, gilt)
sign("1", -1.098, 1.477, 0.385, 0.069, 0.114, black)
save("TajMahal_Doors")
for x in bays:
    box(x, 1.789, 0.184, 1.724, 1.322, 0.008, "3f322e")
save("TajMahal_Glass")
for x in (bays[0] + 0.434, bays[2]):
    emblem(x, 1.826, 0.198, 0.826, True)
title(-2.163, 3.684, 0.386, 2.38, 0.384, 0.059, 0.19)
save("TajMahal_Name")

# Black vertical sign between the two windows. The curved street light
# reaches above it towards the lane, with small spots above each bay.
for x in (-3.384, -1.128, 1.208, 3.422):
    rod((x, 2.811, 0.299), (x, 2.811, 0.518), 0.047, black, 10)
    rod((x, 2.813, 0.508), (x, 2.657, 0.583), 0.068, ash, 10)
    rod((x, 2.672, 0.577), (x, 2.644, 0.589), 0.049, cream, 10)
for h in (3.923, 5.726):
    box(1.196, h, 0.658, 0.061, 0.066, 1.046, metal)
    box(1.196, h, 0.386, 0.168, 0.182, 0.046, black)
box(1.196, 4.821, 0.949, 0.102, 1.871, 0.661, black)
for s in (-1, 1):
    start = len(vertices)
    sign("RESTAURANT", 0, 0.824, 0.058, 0.481, 0.062, cream)
    for i, ch in enumerate("TAJ MAHAL"):
        if ch != " ":
            sign(ch, 0, 0.694 - i * 0.172, 0.059, 0.164 if ch != "J" else 0.102, 0.134, milk)
    emblem(0, 0.202, 0.064, 0.966, False)
    for h, word in ((-0.789, "Indian & Nepalese"), (-0.862, "Restaurant")):
        sign(word, 0, h, 0.059, 0.532 if h > -0.8 else 0.366, 0.043, cream)
    move(start, 1.196, 4.821, 0.949, s * pi / 2)
rod((-0.608, 4.269, 0.433), (-0.608, 5.367, 0.433), 0.038, metal)
for i in range(8):

    def bend(k):
        a = pi * k / 16
        return (-0.608, 5.367 + 0.295 * sin(a), 0.728 - 0.295 * cos(a))

    rod(bend(i), bend(i + 1), 0.037, metal)
rod((-0.608, 5.662, 0.727), (-0.608, 5.662, 1.391), 0.036, metal)
oval(-0.608, 5.642, 1.516, 0.109, 0.063, 0.382, metal)
oval(-0.608, 5.601, 1.542, 0.091, 0.031, 0.321, cream)
save("TajMahal_Blade")
export("TajMahal")

# Muntstraat 10B. The shallow stone band frames a signed walk-through.
# Keep the visual corridor self-contained behind the two stone jambs.
limestone, grey = "c1bdb7", "a6a199"
for s in (-1, 1):
    x = s * 0.955
    box(x, 1.219, 0.068, 0.39, 3.291, 0.218, grey)
    for k in range(10):
        box(x, 0.186 + 0.285 * k, 0.155, 0.39, 0.278, 0.131, limestone)
    box(x, 0.086, 0.165, 0.391, 0.914, 0.199, grey)
    box(x, 0.536, 0.171, 0.396, 0.043, 0.198, sill)
    box(x, 2.669, 0.23, 0.397, 0.05, 0.162, grey)
    box(x, 2.911, 0.21, 0.182, 0.047, 0.19, grey)
slab(-1.15, 1.15, 2.605, 4.981, 0.043, 0.161, grey)
for k in range(8):
    slab(-1.15, 1.15, 2.625 + k * 0.288, 2.908 + k * 0.288, 0.129, 0.072, limestone)
arch(0, 1.537, 2.565, 2.706, 0.519, 0.176, grey, 0.116, 0.107, walnut)
arch(0, 1.517, 2.592, 2.71, 0.499, 0.193, walnut, 0.044, 0.058, black)
arch(0, 1.831, 2.913, 2.914, 0.589, 0.215, grey, 0.061, 0.084, None)
box(0, 3.646, 0.181, 1.218, 0.059, 0.298, grey)
box(0, 3.678, 0.209, 1.242, 0.036, 0.296, limestone)
box(0, 4.566, 0.169, 1.103, 0.204, 0.169, grey)
box(0, 4.696, 0.149, 1.147, 0.052, 0.223, limestone)
slab(-1.15, 1.15, 4.938, 5.035, 0.157, 0.293, metal)
save("TajPassage_Stone")
box(0, 4.075, 0.177, 1.048, 0.788, 0.094, walnut)
box(0, 4.079, 0.229, 0.062, 0.77, 0.024, grey)
for s in (-1, 1):
    box(s * 0.248, 4.114, 0.246, 0.432, 0.661, 0.043, oak)
    box(s * 0.248, 4.091, 0.262, 0.376, 0.609, 0.014, ash)
    box(s * 0.946, 2.388, 0.263, 0.102, 0.164, 0.113, ash)
    box(s * 0.946, 2.317, 0.277, 0.088, 0.036, 0.096, cream)
box(0, 2.577, 0.194, 1.539, 0.055, 0.153, wood)
box(0, 2.554, 0.223, 1.548, 0.018, 0.112, walnut)
rod((0, 3.292, 0.174), (0, 3.292, 0.417), 0.044, ash)
rod((0, 3.299, 0.409), (0, 3.237, 0.472), 0.069, metal)
box(-0.916, 3.849, 0.229, 0.431, 0.135, 0.062, "295993")
save("TajPassage_Frames")
for s in (-1, 1):
    box(s * 0.248, 4.091, 0.271, 0.357, 0.596, 0.007, "413c37")
save("TajPassage_Glass")
title(0, 2.908, 0.207, 1.056, 0.243, 0.027, 0.265)
sign("Indian & Nepalese Restaurant", 0, 2.681, 0.215, 1.048, 0.059, milk)
sign("Muntstraat", -0.916, 3.849, 0.267, 0.393, 0.068, milk)
for y in (3.912, 4.116):
    box(0.937, y, 0.393, 0.087, 0.078, 0.487, black)
rod((0.855, 4.011, 0.686), (1.019, 4.011, 0.686), 0.356, black, 44)
for s in (-1, 1):
    start = len(vertices)
    emblem(0, 0, 0.088, 1.418, True)
    move(start, 0.937, 4.011, 0.686, s * pi / 2)
save("TajPassage_Name")

# Warm, patterned floor and pendant lights receding behind the sign.
# The inner door is a backdrop, not a second play area or a shortcut.
for s in (-1, 1):
    box(s * 0.779, 1.32, -2.323, 0.071, 2.93, 4.983, "c79966")
    box(s * 0.735, 0.117, -2.243, 0.053, 0.29, 4.819, walnut)
    box(s * 0.729, 0.305, -2.243, 0.046, 0.069, 4.823, wood)
    for j in range(3):
        z = -1.047 - 1.304 * j
        box(s * 0.728, 1.581, z, 0.042, 0.583, 0.442, walnut)
        box(s * 0.701, 1.581, z, 0.018, 0.534, 0.393, gilt)
        box(s * 0.687, 1.581, z, 0.017, 0.508, 0.366, fire if j % 2 else "6e7562")
        add(
            [(s * 0.676, 1.581 + y, z + v) for y, v in ((0.1, 0), (0, 0.1), (-0.1, 0), (0, -0.1))],
            [(0, 1, 2, 3)],
            cream,
        )
box(0, 2.671, -2.339, 1.567, 0.166, 4.984, "bd9c7d")
for j in range(3):
    z = -0.704 - 1.406 * j
    turned(0, 2.182, z, [(0, 0.149), (0.042, 0.137), (0.121, 0.048), (0.122, 0.012), (0.479, 0.012)], ash)
save("TajPassage_Hall")
for j in range(3):
    oval(0, 2.158, -0.704 - 1.406 * j, 0.076, 0.061, 0.076, "ffca8b")
save("TajPassage_Led")
box(0, 1.278, -4.702, 1.587, 2.717, 0.154, walnut)
for s in (-1, 1):
    box(s * 0.351, 1.223, -4.606, 0.633, 2.246, 0.065, wood)
    box(s * 0.351, 1.546, -4.564, 0.524, 1.391, 0.027, "51433d")
    box(s * 0.351, 1.559, -4.538, 0.052, 1.388, 0.029, walnut)
    box(s * 0.351, 1.559, -4.535, 0.517, 0.049, 0.048, walnut)
    box(s * 0.351, 0.481, -4.561, 0.477, 0.497, 0.033, walnut)
    rod((s * 0.092, 0.912, -4.514), (s * 0.092, 1.148, -4.514), 0.016, gilt)
save("TajPassage_Door")
# The underlying paving climbs towards the left and rear of the hall.
# Rise at 2% from the front step, clearing all four corners of the apron.
start = len(vertices)
box(0, -0.015, -2.274, 1.565, 0.202, 4.995, "cfab7a")
for i in range(-2, 3):
    for j in range(16):
        x, z = i * 0.295, -j * 0.296
        add(
            [(x - 0.123, 0.09, z), (x, 0.09, z + 0.123), (x + 0.123, 0.09, z), (x, 0.09, z - 0.123)],
            [(0, 1, 2, 3)],
            "9c6039" if (i + j) % 2 else "ad754c",
        )
for k in range(start, len(vertices)):
    x, d, y = vertices[k]
    vertices[k] = (x, d, y + 0.02 * d)
box(0, -0.026, 0.218, 1.587, 0.218, 0.129, grey)
save("TajPassage_Tile")
export("TajPassage")
