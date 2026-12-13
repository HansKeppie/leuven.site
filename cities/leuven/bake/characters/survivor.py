"""Rebuild NPC male Steve's web rig, eyelids and materials from its original .blend."""

import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from compact import compact
from footwear import build_shoes, plant_walk
from survivor_head import build_portrait
from survivor_hands import build_hands
from survivor_coat import tailor, washed_trousers

src = Path(bpy.data.filepath).parent
dst = Path(__file__).resolve().parents[2] / "static/game/Survivor.glb"
rig = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
material = bpy.data.materials["manpants"]
material.use_nodes = True
nt = material.node_tree
nt.nodes.clear()
sh = nt.nodes.new("ShaderNodeBsdfPrincipled")
sh.inputs["Roughness"].default_value = 0.82
out = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(sh.outputs["BSDF"], out.inputs["Surface"])
tex = nt.nodes.new("ShaderNodeTexImage")
tex.image = bpy.data.images.load(str(src / "cargopantsuv.jpg"))
nt.links.new(tex.outputs["Color"], sh.inputs["Base Color"])

# One head-relative lid control blends the thin lid surface into the orbit.
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
blink = rig.data.edit_bones.new("Eyelid")
blink.parent = rig.data.edit_bones["head"]
blink.head = (0, -0.224, 3.141)
blink.tail = (0, -0.224, 3.166)
bpy.ops.object.mode_set(mode="OBJECT")

for ob in bpy.context.scene.objects:
    if ob.type != "MESH":
        continue
    for polygon in ob.data.polygons:
        polygon.use_smooth = True

# External artwork inputs are pinned in the character regeneration notes.
arguments = sys.argv[sys.argv.index("--") + 1 :]
portrait_source = Path(arguments[0])
if len(arguments) > 1:
    dst = Path(arguments[1])
build_portrait(rig, portrait_source)
build_hands(rig, portrait_source)
tailor(rig)
washed_trousers()

stock_shoes = bpy.data.objects["black fancy shoes"]
court_shoes = build_shoes(rig, stock_shoes)
bpy.data.objects.remove(stock_shoes, do_unlink=True)

rig.animation_data_clear()
for a in list(bpy.data.actions):
    if a.name in ("walk", "idol"):
        a.name = "Walk" if a.name == "walk" else "Idle"
        ad = rig.animation_data_create()
        ad.action = a
        ad.action_slot = a.slots[0]
        lid = rig.pose.bones["Eyelid"]
        closed = lid.bone.matrix_local.to_quaternion().inverted() @ Vector(
            (0, -0.0006, -0.017)
        )
        blinks = (77, 188, 284, 403, 512) if a.name == "Idle" else (41,)
        start, end = a.frame_range
        for frame, amount in [
            (start, 0),
            (end, 0),
            *[
                (t + k, v)
                for t in blinks
                for k, v in [(-3, 0), (0, 1), (2, 0.88), (5, 0)]
            ],
        ]:
            lid.location = closed * amount
            lid.keyframe_insert("location", frame=frame, group="Eyelid")
        if a.name == "Walk":
            frames = sorted(set(range(int(start), int(end) + 1, 2)) | {int(end)})
            plant_walk(rig, court_shoes, frames)
        ad.action = None
        tr = ad.nla_tracks.new()
        tr.name = a.name
        tr.strips.new(a.name, 0, a)
        tr.mute = True
    else:
        bpy.data.actions.remove(a)
bpy.ops.export_scene.gltf(
    filepath=str(dst),
    export_format="GLB",
    export_animation_mode="NLA_TRACKS",
    export_frame_step=2,
    export_image_format="JPEG",
    export_jpeg_quality=86,
)

compact(dst, share_vertex_streams=True)
