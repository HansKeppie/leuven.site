"""Optiek De Groeve, Mechelsesteenweg 478-480 in Herent, from a supplied model.

python cities/leuven/bake/groeve_chatgpt.py

sources/OptiekDeGroeve.blend is a street elevation study made with ChatGPT
from photographs of the shop (Hans Keppens, December 2026). Its street
faces -Y with the pavement at Z = 0 and the 20.425 m front centred on
X = 0. This script drops the paving, the studio and the cameras, thins
the tiles and the topiary, bakes each material's base colour into vertex
colours, groups the faces into the game's named parts and adds the brick
neighbour that fills the rest of the mapped block. Dimensions in the
supplied model are estimates.
"""

import sys
from pathlib import Path

import bpy
import bmesh

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))

SHIFT = -0.29  # the left edge of the white front at u = -10.5
DROP = ("Footway", "Drive", "Foundation", "Kerb", "Studio", "Backdrop", "Floor", "Ground plane")

KIND = {
    "Ivory mineral render": "Render",
    "Linen blind": "Trim",
    "Insulated glass": "Window",
    "Display glass": "ShopGlass",
    "Smoked glass": "Window",
    "Warm LED": "Led",
    "Opal lens": "Led",
    "Display diffuser": "Led",
    "Sign letters": "Letters",
    "Woven banner": "Letters",
    "White enamel": "Display",
    "Dark oak": "Display",
    "Oak": "Display",
    "Porcelain": "Display",
    "Raspberry lacquer": "Display",
    "Tinted lenses": "Display",
    "Satin brass": "Display",
    "Glazed pantile": "Tile",
    "Boxwood": "Pots",
    "Planter": "Pots",
}


def kind(name):
    for k, v in KIND.items():
        if name.startswith(k):
            return v
    return "Trim"


def hexof(mat):
    c = mat.diffuse_color
    if mat.node_tree:
        for n in mat.node_tree.nodes:
            if n.type == "BSDF_PRINCIPLED":
                c = n.inputs["Base Color"].default_value
    return "".join(f"{round(255 * max(0.0, min(1.0, v)) ** (1 / 2.2)):02x}" for v in c[:3])


bpy.ops.wm.open_mainfile(filepath=str(here / "sources/OptiekDeGroeve.blend"))
for o in list(bpy.data.objects):
    if o.type in ("CAMERA", "LIGHT") or o.name.startswith(DROP):
        bpy.data.objects.remove(o, do_unlink=True)
for o in bpy.data.objects:
    if o.type == "MESH":
        for m in list(o.modifiers):
            if m.type == "BEVEL":
                o.modifiers.remove(m)
    if o.type in ("CURVE", "FONT"):
        o.data.resolution_u = min(o.data.resolution_u, 3)
        if o.type == "CURVE":
            o.data.bevel_resolution = min(o.data.bevel_resolution, 1)
    # Thin the pantiles, the topiary and the banner lettering.
    for prefix, ratio in (("Pantiles", 0.012), ("Clipped boxwood", 0.04), ("Blade", 0.15), ("Pot • turned", 0.35)):
        if o.name.startswith(prefix):
            o.modifiers.new("thin", "DECIMATE").ratio = ratio

parts = {}
frames = []
depsgraph = bpy.context.evaluated_depsgraph_get()
for o in bpy.data.objects:
    if o.type not in ("MESH", "CURVE", "FONT") or not o.visible_get():
        continue
    if o.name.startswith(("Hinged arm", "Nose bridge", "Soffit vent", "Cable tie", "Downpipe band", "Pull ferrule", "Cowl", "Flue", "Blade • mark")):
        continue
    ev = o.evaluated_get(depsgraph)
    mesh = ev.to_mesh()
    if not mesh or not mesh.polygons:
        ev.to_mesh_clear()
        continue
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.transform(o.matrix_world)
    bm.verts.index_update()
    if o.name.startswith(("Spectacles", "Sunglass lens")):
        # Each pair of frames or lens becomes one flat plate facing the street.
        xs, ys, zs = zip(*(v.co[:] for v in bm.verts))
        mat = mesh.materials[0] if mesh.materials else None
        frames.append(((min(xs), max(xs)), (min(ys), max(ys)), (min(zs), max(zs)), hexof(mat) if mat else "202226"))
        bm.free()
        ev.to_mesh_clear()
        continue
    mats = [m for m in (ev.data.materials if hasattr(ev.data, "materials") else [])]
    # One chunk per material, sharing the object's vertices.
    points = [(v.co.x + SHIFT, v.co.z, -v.co.y) for v in bm.verts]
    groups = {}
    for f in bm.faces:
        mat = mats[f.material_index] if f.material_index < len(mats) and mats[f.material_index] else None
        groups.setdefault(mat, []).append(tuple(v.index for v in f.verts))
    for mat, polys in groups.items():
        k = kind(mat.name if mat else "")
        parts.setdefault(k, []).append((points, polys, hexof(mat) if mat else "cccccc"))
    bm.free()
    ev.to_mesh_clear()

for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

from blender_mesh import add, box, save  # noqa: E402  (after the scene is cleared)

for k, chunks in sorted(parts.items()):
    for points, polys, c in chunks:
        # blender_mesh.add takes (x, up, towards the street).
        used = sorted({i for f in polys for i in f})
        remap = {i: j for j, i in enumerate(used)}
        add([points[i] for i in used], [tuple(remap[i] for i in f) for f in polys], c)
    if k == "Display":
        for (x0, x1), (y0, y1), (z0, z1), c in frames:
            y = -y0
            add([(x0 + SHIFT, z0, y), (x1 + SHIFT, z0, y), (x1 + SHIFT, z1, y), (x0 + SHIFT, z1, y)], [(0, 1, 2, 3)], c)
    if k == "Render":
        # The brick house that fills the mapped block up to u = 13.68.
        x0, x1 = 10.21 + SHIFT, 13.68
        box((x0 + x1) / 2, 3.6, -3.04, x1 - x0, 7.2, 6.08, "a89f8f")
        # The low rear wing of number 478 (estimated, as in groeve.py).
        box(2.0, 1.7, -12.15, 5.8, 3.4, 5.8, "d9d5cb")
        for y0, y1 in ((0.9, 2.3), (3.9, 5.5)):
            box((x0 + x1) / 2, (y0 + y1) / 2, 0.005, x1 - x0 - 0.9, y1 - y0, 0.04, "1c2127")
    save("Groeve_" + k)

# Decimated tiles leave a few doubled faces. Let Blender drop them.
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        print("cleaned", mesh.name)
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Groeve.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
