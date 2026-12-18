"""Rebuild both articulated motorbikes with Blender in background mode.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/motorcycles.py
The game uses metres, +X forward, +Y up, +Z rider's right.
"""

import sys
from pathlib import Path
from math import cos, sin, tau
import bpy
from mathutils import Vector

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, oval, rod, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()
black, rubber, steel, alloy, snow = "141a23", "23262a", "505968", "b8c5c7", "fcf4e3"
gold, orange, red = "df9c38", "ff631d", "f62834"


def pipe(points, r, color):
    for a, b in zip(points, points[1:]):
        rod(a, b, r, color, 10)


def circle(x, y, z, radius, thick, width, color, steps=48, rings=10):
    pts, faces = [], []
    for i in range(steps):
        a = i * tau / steps
        for j in range(rings):
            b = j * tau / rings
            r = radius + thick * cos(b)
            pts.append((x + r * cos(a), y + r * sin(a), z + width * sin(b)))
            k, l = i * rings, ((i + 1) % steps) * rings
            m = (j + 1) % rings
            faces.append((k + j, l + j, l + m, k + m))
    add(pts, faces, color, len(faces))


def wheel(x, y, mx):
    rear = x < 0
    width = (0.066 if rear else 0.048) if mx else (0.093 if rear else 0.069)
    rim = y - (0.084 if mx else 0.116)
    circle(x, y, 0, rim + (0.012 if mx else 0.031), 0.053 if mx else 0.085, width, rubber)
    circle(x, y, 0, rim, 0.021, width * 0.84, steel if mx else black)
    if mx:
        for i in range(32):
            for j in [-1, 0, 1]:
                a = tau * (i + 0.33 * (j % 2)) / 32
                r = y - 0.016 - 0.011 * abs(j)
                box(x + r * cos(a), y + r * sin(a), j * width * 0.7, 0.031, 0.043, width * 0.62, black, a)
    for s in [-1, 1]:
        circle(x, y, s * width * 0.81, rim, 0.005, 0.004, orange if mx else gold, 44, 5)
        for i in range(18 if mx else 6):
            a = tau * i / (18 if mx else 6)
            for da in [-0.27, 0.27]:
                rod(
                    (x + 0.043 * cos(a), y + 0.043 * sin(a), s * 0.052),
                    (x + rim * cos(a + da), y + rim * sin(a + da), s * 0.025),
                    0.003 if mx else 0.012,
                    alloy if mx else steel,
                    5,
                )
    rod((x, y, -0.084), (x, y, 0.084), 0.057, steel, 16)
    z = 0.083 if rear else -0.078
    r = 0.104 if mx else 0.135
    circle(x, y, z, r, 0.02, 0.006, alloy, 32, 6)
    for i in range(18):
        a = i * tau / 18
        u, v = x + r * cos(a), y + r * sin(a)
        rod((u, v, z - 0.007), (u, v, z + 0.007), 0.0045, black, 5)
        if i % 3 == 0:
            rod((x, y, z), (u, v, z), 0.012, steel)
    rod((x, y, -0.106), (x, y, 0.106), 0.021, alloy, 10)


for name, mx in [("Street", False), ("MX", True)]:
    paint, accent = (orange, snow) if mx else ("d82036", "f69a29")
    r, f = (0.332, 0.36) if mx else (0.315, 0.31)
    wheel(-0.68, r, mx)
    save(name + "Rear")
    wheel(0.7, f, mx)
    save(name + "Front")
    # The sliders and calliper follow the axle. Leave enough tube inside
    # each sleeve to stay connected when the wheel drops off a kerb.
    for s in [-1, 1]:
        z = s * 0.104
        rod((0.7, f, z), (0.559, 0.746, z), 0.023, alloy)
        if mx:
            box(0.683, 0.5, z, 0.052, 0.247, 0.057, snow, 0.36)
    box(0.587, f + 0.069, -0.088, 0.071, 0.11, 0.053, red, 0.31)
    if not mx:
        for i in range(13):
            a = 0.57 + i * 0.167
            box(0.7 + 0.352 * cos(a), f + 0.352 * sin(a), 0, 0.027, 0.064, 0.159, paint, a)
    save(name + "Slider")
    # Upper fork, grips and levers.
    h = 1.14 if mx else 1.035
    for s in [-1, 1]:
        z = s * 0.104
        rod((0.594, 0.643, z), (0.461, 1.012, z), 0.032, gold, 14)
        rod((0.605, 0.617, z), (0.581, 0.688, z), 0.034, black)
        pipe([(0.46, 0.961, z), (0.4, h - 0.015, s * 0.2), (0.29, h, s * 0.34)], 0.016, steel)
        rod((0.36, h, s * 0.25), (0.286, h, s * 0.353), 0.023, black)
        rod((0.392, h + 0.01, s * 0.22), (0.345, h + 0.015, s * 0.349), 0.008, alloy)
        box(0.37, h, s * 0.229, 0.043, 0.049, 0.043, black)
        box(0.371, h + 0.026, s * 0.229, 0.018, 0.006, 0.02, red)
        if not mx:
            rod((0.448, 1, s * 0.14), (0.47, 1.19, s * 0.328), 0.009, black)
            oval(0.469, 1.19, s * 0.328, 0.03, 0.046, 0.078, black)
            oval(0.457, 1.19, s * 0.328, 0.024, 0.034, 0.069, "98b4be")
        else:
            box(0.391, 1.149, s * 0.292, 0.045, 0.085, 0.168, paint)
    box(0.47, 0.956, 0, 0.063, 0.133, 0.252, black)
    box(0.44, 1.064, 0, 0.089, 0.059, 0.16, black, 0.44)
    box(0.398, 1.081, 0, 0.016, 0.034, 0.134, "6be7dc", 0.44)
    if mx:
        box(0.566, 0.987, 0, 0.048, 0.253, 0.254, snow, 0.19)
        box(0.732, 0.831, 0, 0.54, 0.04, 0.166, paint, -0.033)
        box(0.979, 0.838, 0, 0.168, 0.034, 0.149, paint, 0.165)
        for z in [-0.054, 0.054]:
            box(0.6, 0.993, z, 0.015, 0.15, 0.035, black, 0.19)
    else:
        oval(0.561, 0.899, 0, 0.105, 0.147, 0.175, black)
        for s in [-1, 1]:
            oval(0.627, 0.923, s * 0.078, 0.043, 0.043, 0.073, "c7f7ff")
            box(0.648, 0.962, s * 0.078, 0.024, 0.014, 0.126, snow)
            box(0.556, 0.915, s * 0.187, 0.061, 0.027, 0.046, orange)
        box(0.533, 1.074, 0, 0.032, 0.162, 0.226, "304454", 0.37)
    save(name + "Fork")
    # Alloy swingarm, frame rails, cooling fins, drive chain and brake lines.
    for s in [-1, 1]:
        z = s * 0.118
        rod((-0.68, r, z), (-0.088, 0.448, z), 0.039, steel)
        pipe(
            [
                (-0.65, 0.85, z),
                (-0.315, 0.706, z),
                (-0.15, 0.42, z),
                (0.078, 0.276, z),
                (0.257, 0.304, z),
                (0.43, 0.88, z),
            ],
            0.023,
            paint,
        )
        rod((-0.31, 0.704, z), (0.357, 0.805, z), 0.027, paint)
        rod((-0.1, 0.38, z), (0.291, 0.783, z), 0.022, steel)
        rod((0.062, 0.295, z), (0.062, 0.295, s * 0.227), 0.018, alloy)
        rod((-0.056, 0.425, 0), (-0.056, 0.425, s * 0.148), 0.128, steel, 24)
        rod((-0.056, 0.425, s * 0.148), (-0.056, 0.425, s * 0.154), 0.091, black, 24)
        for i in range(6):
            a = i * tau / 6
            oval(-0.056 + 0.103 * cos(a), 0.425 + 0.103 * sin(a), s * 0.151, 0.009, 0.009, 0.008, alloy, 6)
        for i in range(7):
            box(0.099, 0.515 + i * 0.026, z, 0.17, 0.011, 0.029, alloy, -0.19)
        box(0.297, 0.552, z, 0.071, 0.232, 0.057, black, 0.328)
        for i in range(6):
            box(0.347 - i * 0.011, 0.475 + i * 0.031, z, 0.028, 0.012, 0.044, steel, 0.328)
        box(-0.42, 0.75, z, 0.285, 0.158, 0.057, accent, 0.293)
        box(-0.42, 0.747, z * 1.25, 0.25, 0.031, 0.009, black, 0.321)
        if mx:
            box(0.198, 0.78, z, 0.338, 0.209, 0.092, paint, 0.37)
            box(0.216, 0.771, z * 1.4, 0.258, 0.049, 0.014, snow, 0.613)
        else:
            box(0.172, 0.706, z, 0.255, 0.112, 0.076, black, 0.24)
            box(0.21, 0.694, z * 1.33, 0.16, 0.017, 0.011, paint, 0.34)
    for dy in [-0.059, 0.059]:
        rod((-0.68, r + dy, -0.11), (-0.112, 0.386 + dy, -0.11), 0.009, "907752")
    box(0.063, 0.469, 0, 0.32, 0.377, 0.222, steel, 0.16)
    box(0.056, 0.287, 0, 0.383, 0.064, 0.25, black)
    rod((-0.405, 0.395, 0), (-0.272, 0.723, 0), 0.044, gold)
    for i in range(9):
        rod((-0.395 + i * 0.013, 0.425 + i * 0.032, 0), (-0.388 + i * 0.013, 0.443 + i * 0.032, 0), 0.055, red)
    pipe(
        [
            (0.173, 0.544, 0.092),
            (0.263, 0.37, 0.09),
            (0.205, 0.225, 0.09),
            (-0.208, 0.214, 0.139),
            (-0.398, 0.359, 0.151),
        ],
        0.032,
        "a58a69",
    )
    if mx:
        rod((-0.39, 0.36, 0.15), (-0.539, 0.72, 0.166), 0.036, steel)
        rod((-0.45, 0.699, 0.159), (-0.863, 0.84, 0.159), 0.065, alloy, 16)
        rod((-0.852, 0.835, 0.159), (-0.914, 0.856, 0.159), 0.038, black)
    else:
        rod((-0.293, 0.28, 0.175), (-0.711, 0.478, 0.175), 0.079, alloy, 16)
        rod((-0.379, 0.319, 0.175), (-0.663, 0.456, 0.175), 0.082, steel, 16)
        rod((-0.711, 0.478, 0.175), (-0.731, 0.488, 0.175), 0.052, black, 16)
    loft(
        [
            (0.12, 0.687, 0, 0.213, 0.116),
            (0.148, 0.802, 0, 0.238, 0.192),
            (0.15, 0.923, 0, 0.191, 0.181),
            (0.185, 0.996 if not mx else 0.953, 0, 0.123, 0.123),
            (0.189, 1.014 if not mx else 0.972, 0, 0.059, 0.066),
        ],
        paint,
        18,
    )
    box(0.193, 1.016 if not mx else 0.973, 0, 0.075, 0.015, 0.075, steel)
    oval(-0.185, 0.854 if mx else 0.818, 0, 0.298, 0.058, 0.132, black, 18)
    box(-0.536, 0.866, 0, 0.36, 0.094, 0.239, black, 0.168)
    box(-0.637, 0.821, 0, 0.364, 0.088, 0.232, paint, 0.177)
    box(-0.838, 0.89, 0, 0.36 if mx else 0.16, 0.042, 0.183, paint, 0.173)
    box(-0.817, 0.843, 0, 0.023, 0.042, 0.161, red, 0.176)
    box(-0.868, 0.744, 0, 0.026, 0.153, 0.202, black, 0.47)
    box(-0.884, 0.745, 0, 0.018, 0.111, 0.163, snow, 0.47)
    for i in [-2, -1, 0, 1, 2]:
        box(-0.898, 0.753, i * 0.025, 0.006, 0.043, 0.012, "be3346", 0.47)
    if not mx:
        for s in [-1, 1]:
            rod((-0.762, 0.795, 0), (-0.79, 0.786, s * 0.197), 0.009, black)
            oval(-0.789, 0.786, s * 0.197, 0.026, 0.02, 0.034, orange)
    save(name + "Body")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(mesh.name)
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Motorcycles.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
)

# Frame the actual models for the two Explore entries after exporting,
# so the turntable lights and ground never ship in the vehicle mesh.
scene = bpy.context.scene
parts = list(scene.objects)
material = bpy.data.materials.new("Paint")
material.use_nodes = True
nodes = material.node_tree.nodes
bs = nodes.get("Principled BSDF")
bs.inputs["Roughness"].default_value = 0.41
col = nodes.new("ShaderNodeVertexColor")
col.layer_name = "COLOR_0"
material.node_tree.links.new(col.outputs["Color"], bs.inputs["Base Color"])
for obj in parts:
    obj.data.materials.append(material)
bpy.ops.mesh.primitive_plane_add(size=200)
ground = bpy.data.materials.new("Stage")
ground.use_nodes = True
bpy.context.object.data.materials.append(ground)
bpy.ops.object.camera_add(location=(2.84, -5.3, 1.94))
scene.camera = bpy.context.object
scene.camera.rotation_euler = (Vector((0, 0, 0.58)) - scene.camera.location).to_track_quat("-Z", "Y").to_euler()
scene.camera.data.lens = 79
for pos, power in [((3, -3, 4), 460), ((-2, 2, 3), 355)]:
    bpy.ops.object.light_add(type="AREA", location=pos)
    lamp = bpy.context.object
    lamp.data.energy = power
    lamp.data.size = 3
    lamp.rotation_euler = (-lamp.location).to_track_quat("-Z", "Y").to_euler()
scene.render.engine = "CYCLES"
scene.cycles.samples = 10
scene.cycles.use_denoising = True
scene.render.resolution_x = 384
scene.render.resolution_y = 216
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.quality = 93
for key, shade in [("Street", (0.105, 0.18, 0.24, 1)), ("MX", (0.24, 0.18, 0.1, 1))]:
    for obj in parts:
        obj.hide_render = not obj.name.startswith(key)
    ground.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = shade
    scene.render.filepath = str(here.parent / "static/game" / ("motor-" + key.lower() + ".webp"))
    bpy.ops.render.render(write_still=True)
