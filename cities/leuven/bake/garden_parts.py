"""Small garden buildings and boundaries for the street and aerial tiles.

blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/garden_parts.py
"""
import json
import sys
from pathlib import Path

import bpy
import bmesh

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
parts = {}


def export(name):
    # The city tile shader uses vertex colours, in metres with Y up.
    # Store each reusable template once with its Blender triangle indices.
    save(name)
    mesh = bpy.data.objects[name].data
    # Weld the shared edges while retaining the per-face foliage colours.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.0001)
    bm.to_mesh(mesh)
    bm.free()
    mesh.calc_loop_triangles()
    v, indices, seen = [], [], {}
    for tri in mesh.loop_triangles:
        for i in tri.loops:
            x, z, y = mesh.vertices[mesh.loops[i].vertex_index].co
            colour = mesh.color_attributes["COLOR_0"].data[i].color_srgb
            key = (*[round(n, 3) for n in (x, y, -z)], *[round(c * 255) for c in colour[:3]])
            if key not in seen:
                seen[key] = len(v)
                v.append(key)
            indices.append(seen[key])
    parts[name] = dict(vertices=v, indices=indices)


def shed(pitched):
    # 3.5 by 4.6 m. The floor extends into the grade. The ridge stays level.
    wall = "946843" if pitched else "b0957b"
    trim = "533d30" if pitched else "5c6264"
    box(0, 0.79, 0, 3.5, 2.82, 4.6, wall)
    box(0, 0.03, 0, 3.54, 0.31, 4.64, "756f68")
    if pitched:
        for d in (-2.3, 2.3):
            add([(-1.75, 2.19, d), (1.75, 2.19, d), (0, 2.91, d)], [(0, 1, 2)], wall)
        for side in (-1, 1):
            box(side * 0.955, 2.586, 0, 2.098, 0.134, 4.95, "4b545a", -side * 0.39)
        box(0, 2.99, 0, 0.17, 0.127, 5, "676e71")
    else:
        box(0, 2.24, 0, 3.79, 0.18, 4.83, "555353")
        box(0, 2.32, 0, 3.59, 0.045, 4.69, "777574")
    for side in (-1, 1):
        box(side * 1.68, 1.13, 2.32, 0.132, 2.163, 0.099, trim)
    box(-0.49, 1.06, 2.33, 1.62, 2.061, 0.079, trim)
    for i in range(2):
        box(-0.88 + i * 0.78, 1.028, 2.38, 0.729, 1.919, 0.06, "665648" if pitched else "767b7c")
    box(0.94, 1.37, 2.34, 0.855, 0.781, 0.1, "dfd6c6")
    box(0.94, 1.37, 2.404, 0.723, 0.643, 0.047, "394f58")
    export("shed" if pitched else "garage")


shed(True)
shed(False)

# One bay between concrete posts. Keep the cap distinct in a high view.
box(0, 0.746, 0, 2.46, 1.7, 0.093, "99816b")
box(0, 0.016, 0, 2.46, 0.337, 0.146, "929085")
box(0, 1.613, 0, 2.486, 0.069, 0.14, "675343")
box(-1.198, 0.785, 0, 0.126, 1.863, 0.166, "b2b1aa")
export("panel")

# A clipped privet hedge has a wider, shaded skirt and a broken crown.
for shade, top, base in (("4d672f", "758b41", "48502c"), ("39532d", "607d39", "334423")):
    # Irregular shoulders and a trimmed but uneven crown. All the
    # connections share a profile so adjoining bays close on sloping plots.
    sections = []
    for x, lift, spread in ((-1.27, 0, 0), (-0.63, 0.065, .04), (.12, -.046, .022), (.68, .01, -.014), (1.27, 0, 0)):
        sections.extend([(x,y,z) for y,z in (
            (-.13,-.29),(.34,-.41-spread),(1.41+lift,-.37-spread),(1.64+lift,-.25),
            (1.7+lift,.12),(1.54+lift,.349+spread),(.36,.4+spread),(-.13,.31))])
    end = len(sections) - 8
    add(sections, [list(range(8)), list(range(end,end+8))],shade)
    for k in range(7):
        add(sections, [(i,i+1,i+9,i+8) for i in range(k,end,8)],
            base if k in (0,6) else top if k in (2,3,4) else shade)
    export("privet" if not parts.get("privet") else "yew")

out = Path(__file__).resolve().parents[3] / "web/src/engine/gardenParts.json"
out.write_text(json.dumps(parts, separators=(",", ":")).replace("],[", "],\n[") + "\n")
