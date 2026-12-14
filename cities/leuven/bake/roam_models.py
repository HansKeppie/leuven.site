"""Blender -b -t 4 --factory-startup --python cities/leuven/bake/roam_models.py"""

from pathlib import Path
from math import cos, sin, pi
import bpy
import sys
from mathutils import Vector

out = Path(__file__).resolve().parents[1] / "static/game"


# Design in player coordinates (metres, Y up, forward -Z), mapped into Blender.
def point(x, y, z):
    return Vector((x, -z, y))


def material(colour):
    mat = bpy.data.materials.get(colour)
    if mat is None:
        mat = bpy.data.materials.new(colour)
        rgb = [(v / 255.0) ** 2.2 for v in bytes.fromhex(colour)]
        mat.diffuse_color = (*rgb, 1)
        mat.roughness = 0.36 if colour in (glass, chrome) else 0.65
        mat.metallic = 0.46 if colour == chrome else 0.06
        mat.use_nodes = True
        shader = mat.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Base Color"].default_value = (*rgb, 1)
        shader.inputs["Roughness"].default_value = mat.roughness
        shader.inputs["Metallic"].default_value = mat.metallic
        mat.use_backface_culling = False
    return mat


def finish(colour, bevel=0, smooth=False):
    obj = bpy.context.object
    obj.data.materials.append(material(colour))
    if bevel:
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        mod = obj.modifiers.new("Rolled edge", "BEVEL")
        mod.width, mod.segments = bevel, 3
        bpy.ops.object.modifier_apply(modifier=mod.name)
        obj.modifiers.new("Panel normals", "WEIGHTED_NORMAL")
        bpy.ops.object.modifier_apply(modifier=obj.modifiers[-1].name)
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True


def box(x, y, z, w, h, d, c, bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=point(x, y, z))
    bpy.context.object.dimensions = (w, d, h)
    finish(c, bevel)


def rod(start, end, r, c, n=10):
    a, b = point(*start), point(*end)
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=(b - a).length, location=(a + b) * 0.5)
    bpy.context.object.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    finish(c)


def clear():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)


def export(name):
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]
    bpy.ops.object.join()
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    bpy.context.object.name = name
    bpy.ops.export_scene.gltf(filepath=str(out / (name + ".glb")), export_format="GLB", export_yup=True)


white, yellow, glass, black, chrome = "f7f6ec", "ffbf08", "243947", "192027", "a2b1b8"
red, sea, coral = "c32e27", "047d93", "f05435"
clear()


# Closed ram-air cells. Rounded leading edge and elliptical planform with
# each rib lower at the tips. Stitch the two continuous skins at the nose.
def sail(t, v, side=1, bulge=0):
    w = (1 - 0.64 * t * t) ** 0.5
    x = t * 5.25
    z = 0.52 * t * t + 2.79 * w * (0.5 - cos(v * pi) * 0.5 - 0.52)
    y = (
        6.9
        - 2.02 * t * t
        - 0.44 * t**6
        + 0.28 * w * sin(v * pi)
        + side * w * (0.14 + 0.047 * bulge) * sin(v * pi) ** 0.65
    )
    return x, y, z


cells = 36
verts, faces, colours = [], [], []
for j in range(cells):
    for side in (-1, 1):
        for k in range(3):
            for i in range(16):
                face = []
                for a, b in ((0, 0), (1, 0), (1, 1), (0, 1)):
                    u = (k + a) / 3
                    face.append(len(verts))
                    verts.append(point(*sail(2 * (j + u) / cells - 1, (i + b) / 16, side, sin(u * pi))))
                faces.append(face if side < 0 else face[::-1])
                band = abs(j - 17.5)
                colours.append(
                    white
                    if 5 + band * 0.37 <= i < 7 + band * 0.37
                    else yellow
                    if i < 2 or band > 15
                    else coral
                    if i < 6 + band * 0.37
                    else sea
                )
mesh = bpy.data.meshes.new("Double skin")
mesh.from_pydata(verts, [], faces)
palette = [white, yellow, coral, sea]
for c in palette:
    mesh.materials.append(material(c))
for face, c in zip(mesh.polygons, colours):
    face.material_index = palette.index(c)
    face.use_smooth = True
canopy = bpy.data.objects.new("Canopy", mesh)
bpy.context.collection.objects.link(canopy)
bpy.context.view_layer.objects.active = canopy
canopy.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.remove_doubles(threshold=0.0001)
bpy.ops.object.mode_set(mode="OBJECT")
# Join the upper fan to the sail. Store each lower junction in game
# coordinates so the moving risers can follow the seat independently.
def joined(parts, name):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.name = name
    return obj


junctions, brakes = [], []
for side in (-1, 1):
    for row in (0.29, 0.63):
        for t in (0.18, 0.51, 0.84):
            knot = (side * (t * 2.7 + 0.13), 3.7 - 0.41 * t, (row - 0.5) * 1.61)
            junctions.extend(knot)
            for i in (-0.11, 0, 0.11):
                rod(knot, sail((t + i) * side, row, -1), 0.008, black, 5)
    knot = (side * 1.97, 3.886, 0.637)
    brakes.extend(knot)
    for t in (0.3, 0.52, 0.71, 0.91):
        rod(knot, sail(t * side, 1, -1), 0.008, coral, 5)
wing = joined([canopy] + [o for o in bpy.context.scene.objects if o != canopy], "Canopy")
wing["junctions"] = junctions
wing["brakes"] = brakes

# Padded seat, waist belt, leg webbing, steel links and shoulder straps.
box(0, 1.121, 0.212, 0.426, 0.684, 0.241, sea, 0.105)
box(0, 0.943, 0.268, 0.436, 0.135, 0.173, yellow, 0.055)
box(0, 0.678, -0.084, 0.477, 0.114, 0.472, black, 0.052)
box(0, 0.723, -0.104, 0.469, 0.083, 0.424, sea, 0.04)
box(0, 0.957, -0.147, 0.409, 0.073, 0.065, black, 0.024)
box(0, 0.957, -0.182, 0.104, 0.066, 0.036, chrome, 0.011)
for side in (-1, 1):
    loop = (side * 0.248, 1.229, 0)
    for z in (-0.247, 0.113):
        rod((side * 0.211, 0.69, z), loop, 0.027, black, 8)
    rod((side * 0.167, 1.418, 0.025), (side * 0.143, 1.383, -0.13), 0.036, black)
    rod((side * 0.143, 1.383, -0.13), (side * 0.134, 0.955, -0.158), 0.031, black)
    rod((side * 0.239, 1.201, 0), (side * 0.25, 1.268, 0), 0.033, chrome)
    rod((side * 0.197, 0.771, -0.253), (side * 0.048, 0.784, -0.26), 0.028, black)
seat = joined([o for o in bpy.context.scene.objects if o != wing], "Suspension")
seat["riser"] = [0.248, 1.229, 0.0]
bpy.ops.export_scene.gltf(
    filepath=str(out / "Parapente.glb"), export_format="GLB", export_yup=True, export_extras=True
)
if "--wing-only" in sys.argv:
    sys.exit(0)

# Grote Markt. One reusable, 3.03 m Gothic bay in the surveyed market wall.
# The ornament projects towards -Z. Origin at the base of its window.
chalk, pale, shadow, oak = "d1bb9c", "f1dec0", "99846d", "563124"


def taper(x, y, z, lo, hi, h, c, n=8):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=lo, radius2=hi, depth=h, location=point(x, y, z))
    finish(c)


def globe(x, y, z, w, h, d, c):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=10, ring_count=7, radius=1, location=point(x, y, z))
    bpy.context.object.scale = (w, d, h)
    finish(c, smooth=True)


def arch(x, y, z, w, h, r, c):
    for side in (-1, 1):
        p = x + w * side, y, z
        for i in range(1, 9):
            t = i / 8
            q = x + w * side * (1 - t * t), y + h * (1.22 * t - 0.22 * t * t), z
            rod(p, q, r, c, 6)
            p = q


clear()
for y, h, d, c in (
    (0, 0.19, 0.46, chalk),
    (0.14, 0.08, 0.56, pale),
    (5.74, 0.19, 0.49, pale),
    (5.92, 0.1, 0.33, shadow),
    (7.07, 0.15, 0.45, pale),
    (6.96, 0.14, 0.36, chalk),
):
    box(0, y, -0.09, 3.032, h, d, c)
for side in (-1, 1):
    for a, c, r in ((1.075, chalk, 0.095), (1.2, pale, 0.067)):
        rod((side * a, 0.1, -0.14), (side * a, 3.91, -0.14), r, c, 8)
    for x in (0.45, 1.035):
        u = side * x
        rod((u, 5.75, -0.186), (u, 6.99, -0.186), 0.081, chalk, 6)
        taper(u, 6.88, -0.186, 0.125, 0.02, 0.4, pale)
    for y in (0.39, 3.87):
        box(1.14 * side, y, -0.11, 0.37, 0.19, 0.32, chalk)
    arch(0.48 * side, 3.92, -0.13, 0.48, 0.64, 0.049, pale)
    arch(0.78 * side, 6.41, -0.144, 0.269, 0.35, 0.052, chalk)
arch(0, 3.91, -0.13, 1.07, 1.5, 0.085, chalk)
arch(0, 3.91, -0.125, 1.205, 1.67, 0.054, pale)
for i in range(14):
    a = 2 * pi * i / 14
    b = 2 * pi * (i + 1) / 14
    rod(
        (0.27 * sin(a), 4.77 + 0.27 * cos(a), -0.13),
        (0.27 * sin(b), 4.77 + 0.27 * cos(b), -0.13),
        0.055,
        chalk,
        6,
    )
taper(0, 6.41, -0.19, 0.25, 0.07, 0.85, chalk)
for i in range(7):
    taper(-1.26 + i * 0.42, 7.19, -0.18, 0.08, 0.125, 0.145, pale)
export("Maaswerk")

clear()
# Two tiers of carved figures housed in crocketed niches on each pier.
box(0, 3.53, -0.154, 0.54, 7.25, 0.41, chalk)
for s in (-1, 1):
    rod((0.31 * s, 0.04, -0.23), (0.31 * s, 7.18, -0.23), 0.073, pale, 6)
for y in (0.08, 3.69):
    for h, lo, hi, d, c in (
        (0.05, 0.17, 0.48, 0.54, shadow),
        (0.33, 0.51, 0.51, 0.105, pale),
        (0.43, 0.46, 0.39, 0.11, chalk),
        (2.65, 0.53, 0.44, 0.17, pale),
        (2.79, 0.44, 0.47, 0.12, shadow),
        (3.1, 0.48, 0.19, 0.61, chalk),
    ):
        taper(0, y + h, -0.4, lo, hi, d, c)
    for s in (-1, 1):
        for j in range(3):
            taper(0.38 * s, y + 2.9 + j * 0.16, -0.51, 0.13, 0.06, 0.24, pale)
        taper(0.38 * s, y + 3.45, -0.51, 0.128, 0.004, 0.65, pale)
        rod((0.31 * s, y + 2.51, -0.78), (0, y + 2.95, -0.78), 0.052, chalk, 6)
    # Limestone robe, pleats, folded sleeves and face beneath the canopy.
    taper(0, y + 1.23, -0.52, 0.305, 0.19, 1.43, pale, 13)
    for j in range(5):
        a = (j - 2) * 0.52
        rod(
            (0.24 * sin(a), y + 0.51, -0.53 - 0.19 * cos(a)),
            (0.17 * sin(a), y + 1.61, -0.51 - 0.16 * cos(a)),
            0.044,
            chalk,
            6,
        )
    globe(0, y + 1.82, -0.53, 0.252, 0.214, 0.19, pale)
    for s in (-1, 1):
        rod((s * 0.193, y + 1.86, -0.57), (s * 0.232, y + 1.5, -0.69), 0.109, chalk)
        rod((s * 0.232, y + 1.5, -0.69), (-s * 0.055, y + 1.59 + s * 0.08, -0.767), 0.074, pale)
    taper(0, y + 1.99, -0.54, 0.103, 0.119, 0.23, chalk)
    globe(0, y + 2.179, -0.54, 0.18, 0.229, 0.18, chalk)
    globe(0, y + 2.13, -0.609, 0.145, 0.182, 0.148, pale)
    taper(0, y + 2.33, -0.54, 0.18, 0.15, 0.089, pale)
    taper(0, y + 2.126, -0.747, 0.03, 0.015, 0.069, chalk)
export("Nissen")

clear()
# Twin oak entrance, landing, facing stair flights, cross-cut stone rails.
for s in (-1, 1):
    x = 1.515 * s
    box(x, 1.35, -0.19, 1.95, 2.7, 0.165, oak)
    for i in range(11):
        box(x + (i - 5) * 0.167, 1.41, -0.283, 0.155, 2.62, 0.043, "733c1e")
    for y in (0.31, 1.54, 2.55):
        box(x, y, -0.327, 1.94, 0.085, 0.064, black)
    rod((x, 0, -0.339), (x, 2.69, -0.339), 0.03, black)
    arch(x, 2.66, -0.317, 0.99, 0.69, 0.085, pale)
    for j in range(6):
        w = 1.93 * (1 - (j / 6) ** 2)
        box(x, 2.68 + j * 0.102, -0.201, w, 0.111, 0.166, oak)
step = "81786c"
box(0, -1.23, -1.53, 7.01, 2.49, 3.13, step, 0.04)
for i in range(4):
    box(0, -1.87 + i * 0.157, -3.55 + i * 0.21, 9, 0.31, 0.52, step)
for s in (-1, 1):
    for i in range(12):
        box(s * (3.655 + i * 0.311), -1.23 - i * 0.086, -1.45, 0.32, 2.42 - i * 0.172, 2.88, step)
    for h in (0.04, 1.03):
        rod((3.41 * s, h, -2.81), (7.22 * s, h - 2.02, -2.81), 0.115, step, 8)
    for j in range(9):
        x = (j - 4) * 0.79
        rod((x - 0.394 * s, 0.063, -3.02), (x + 0.39 * s, 1.02, -3.02), 0.073, step, 7)
        x = 3.51 + j * 0.42
        rod(
            ((x - 0.197 * s) * s, -j * 0.224, -2.81),
            ((x + 0.197 * s) * s, 1 - j * 0.224, -2.81),
            0.062,
            step,
            7,
        )
    for x in (3.45, 7.15):
        box(x * s, 0.53 if x < 5 else -1.51, -2.91, 0.37, 1.35, 0.485, step, 0.026)
        globe(x * s, 1.31 if x < 5 else -0.71, -2.91, 0.153, 0.17, 0.153, step)
for h in (0.04, 1.03):
    box(0, h, -3.02, 6.96, 0.163, 0.22, step, 0.025)
# Cloth banners on inclined flagstaffs. Strips taper and fold in the breeze.
for j, cols in enumerate(
    (
        ("ffcc14", "181916", "ffcc14"),
        ("181916", "ffcc14", "c52823"),
        ("114396",) * 3,
        ("cf2733", "eeeeee", "cf2733"),
        ("ee413f", "ffffff", "ee413f"),
    )
):
    x = (j - 2) * 3.03
    rod((x, 9.73, -0.51), (x, 12.37, -3.39), 0.044, chrome)
    globe(x, 12.37, -3.39, 0.082, 0.084, 0.082, yellow)
    vtx, polys = [], []
    for i in range(12):
        for k in range(12):
            q = []
            for a, b in ((0, 0), (1, 0), (1, 1), (0, 1)):
                u, t = (i + a) / 12, (k + b) / 12
                q.append(len(vtx))
                vtx.append(
                    point(
                        x + u * (1.28 + 0.18 * sin(3 * t + 4 * u + j)),
                        12.25 - 1.37 * t - 1.35 * u,
                        -3.27 + 1.49 * t - 0.3 * u + 0.19 * u * sin(j + 9 * u + 3 * t),
                    )
                )
            polys.append(q)
    mesh = bpy.data.meshes.new("Banner")
    mesh.from_pydata(vtx, [], polys)
    for c in cols:
        mesh.materials.append(material(c))
    for i, p in enumerate(mesh.polygons):
        p.material_index = i // 48
    flag = bpy.data.objects.new("Flag", mesh)
    bpy.context.collection.objects.link(flag)
    flag.select_set(True)
export("Bordes")
