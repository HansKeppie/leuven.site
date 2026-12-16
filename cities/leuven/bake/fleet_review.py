"""Blender contact sheet of the fleet. Run fleet-review.mjs first, then
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/fleet_review.py
"""

from pathlib import Path
from math import pi, ceil
from mathutils import Matrix, Vector
import bpy

game = Path(__file__).resolve().parent.parent / "static/game"
out = game.parents[3] / "shots/garage"
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()
scene = bpy.context.scene
groups = []


def read(file):
    names = set(bpy.data.objects.keys())
    bpy.ops.import_scene.gltf(filepath=str(file))
    return {o.name: o for o in scene.objects if o.name not in names}


def show(name, objects, angle=0):
    objects = list(objects)
    if not objects:
        raise ValueError(name)
    bpy.context.view_layer.update()
    rot = Matrix.Rotation(angle, 4, "Z")
    points = [rot @ o.matrix_world @ Vector(c) for o in objects for c in o.bound_box]
    low = Vector([min(p[k] for p in points) for k in range(3)])
    high = Vector([max(p[k] for p in points) for k in range(3)])
    print("ASSEMBLY", name, [round(q, 3) for q in high - low], "base", round(low.z, 3), flush=True)
    groups.append((name, objects, rot, low, high))


def copy(obj, x, y, z):
    item = obj.copy()
    scene.collection.objects.link(item)
    item.location = (x, -z, y)
    return item


fleet = read(out / "fleet.glb")
for name, o in fleet.items():
    if not o.parent:
        show(name, [m for m in o.children_recursive if m.type == "MESH"])
m = read(game / "Motorcycles.glb")
for key in ["Street", "MX"]:
    show(key, [obj for name, obj in m.items() if name.startswith(key)])
f = read(game / "Fiets.glb")
w = f["Wiel"]
p = f["Pedaal"]
f["Kruk"].location.z = 0.317
f["Vork"].location = (0, -0.55, 0.344)
w.location = (0, 0.53, 0.344)
p.location = (0.118, 0, 0.15)
show("Fiets", list(f.values()) + [copy(w, 0, 0.344, 0.55), copy(p, -0.118, 0.484, 0)], pi / 2)
l = read(game / "Longboard.glb")
deck = [l["Deck"], l["Tail"], l["Motors"]]
l["Motors"].location = (0, 0.3875, 0.055)
for s in (-1, 1):
    deck.append(copy(l["Truck"], 0, 0.055, s * 0.3875))
    deck.extend(copy(l["Wheel"], x, 0.055, s * 0.3875) for x in (-0.133, 0.133))
show("Longboard", deck, pi / 2)
bus = read(game / "Stadsbus.glb")
show("Stadsbus", bus.values(), pi / 2)
h = read(game / "Haven.glb")
for name in ["Sloep", "Dubbeltwee", "Jacht0", "Jacht1", "Jacht2"]:
    show(name, [h[name]], pi / 2)
train = read(game / "Perrons.glb")
train["Stuurpost"].location.x = 12.029
train["Cabineruit"].location.x = 12.029
carriage = [train[k] for k in ("Rijtuig", "Treinraam", "Stuurpost", "Cabineruit", "Zetel")]
for pivot in (-8.112, 8.112):
    carriage.append(copy(train["Draaistel"], pivot, 0, 0))
    for side in (-1, 1):
        carriage.append(copy(train["Wielas"], pivot + side * 1.104, 0.415, 0))
show("Train", carriage)
for o in scene.objects:
    o.hide_render = True
mat = bpy.data.materials.new("Review")
mat.use_nodes = True
nodes = mat.node_tree.nodes
bs = nodes.get("Principled BSDF")
bs.inputs["Roughness"].default_value = 0.55
col = nodes.new("ShaderNodeVertexColor")
col.layer_name = "Paint"
mat.node_tree.links.new(col.outputs["Color"], bs.inputs["Base Color"])
cols = 5
rows = ceil(len(groups) / cols)
for i, (name, obs, rot, lo, hi) in enumerate(groups):
    scale = min(3.35 / (hi.x - lo.x), 1.69 / (hi.y - lo.y), 1.54 / (hi.z - lo.z))
    loc = Vector(((i % cols) * 4 - (cols - 1) * 2, 0, (rows - 1) * 1.3 - (i // cols) * 2.6))
    transform = (
        Matrix.Translation(loc)
        @ Matrix.Rotation(0.25, 4, "X")
        @ Matrix.Rotation(-0.41, 4, "Z")
        @ Matrix.Scale(scale, 4)
        @ Matrix.Translation(-(lo + hi) * 0.5)
        @ rot
    )
    for o in obs:
        o.hide_render = False
        world = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = transform @ world
        mesh = o.data
        if mesh.validate():
            raise ValueError(o.name)
        if mesh.color_attributes:
            mesh.color_attributes[0].name = "Paint"
            mesh.materials.clear()
            mesh.materials.append(mat)
    bpy.ops.object.text_add(location=(loc.x, -1, loc.z - 1.11), rotation=(pi / 2, 0, 0))
    caption = bpy.context.object.data
    caption.body = name
    caption.size = 0.205
    caption.align_x = "CENTER"
bpy.ops.object.camera_add(location=(0, -32, 0), rotation=(pi / 2, 0, 0))
scene.camera = bpy.context.object
scene.camera.data.type = "ORTHO"
scene.camera.data.ortho_scale = 20
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.048, 0.072, 0.097, 1)
bpy.ops.object.light_add(type="SUN", rotation=(0.64, -0.6, 0.4))
bpy.context.object.data.energy = 4
scene.render.engine = "CYCLES"
scene.cycles.samples = 3
scene.cycles.use_denoising = True
scene.render.resolution_x = 2000
scene.render.resolution_y = 260 * rows
scene.render.resolution_percentage = 100
scene.render.filepath = str(out / "review.png")
bpy.ops.render.render(write_still=True)
