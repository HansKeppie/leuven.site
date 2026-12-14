"""Small garden buildings and boundaries for the street and aerial tiles.

blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/garden_parts.py
"""
import json
import sys
from pathlib import Path

import bpy
import bmesh

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, oval, save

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

# Units below fit a one-metre bounding box. Keep openings and projecting
# caps large enough to survive the 1/16 m position grid of the city tiles.
box(0, .35, 0, 1, 1.02, .83, "92533e")
box(0, .91, 0, 1, .18, 1, "b3aca0")
box(0, .067, 0, 1, .23, .95, "736f64")
export("wall")

box(0, .37, 0, .89, 1.09, .88, "86462f")
box(0, .96, 0, 1, .095, 1, "c4baaa")
box(0, .75, .48, .79, .228, .139, "66645b")
box(0, .76, .572, .635, .076, .066, "1e2728")
box(0, .12, 0, 1, .237, 1, "74746f")
export("pier")

box(0, .32, 0, .257, 1, .34, "44494a")
box(0, .82, 0, .97, .35, .9, "45504d")
box(0, .968, 0, 1.13, .077, 1.14, "78807e")
box(0, .842, .46, .83, .069, .26, "1c2322")
box(.13, .734, .488, .37, .054, .095, "d8cdad")
export("postbox")

for s in (-1, 1):
    box(.45*s, .43, 0, .092, 1.13, 1, "555752")
    box(.45*s, 1.018, 0, .124, .079, 1.15, "99988d")
for y in (.22, .824):
    box(0, y, 0, .84, .075, .49, "444843")
for i in range(-4, 5):
    box(.089*i, .53, .16, .051, .85-.016*abs(i), .55, "525451")
box(.316, .798, .53, .134, .081, .76, "aca188")
export("picket")

# Fixed railings share posts at the ends of each bay. Only the small
# pedestrian gates above have a latch and capped posts on both sides.
for y in (.22, .82):
    box(0, y, 0, 1, .074, .57, "39433c")
for i in range(-4, 5):
    box(i/9, .507, .16, .055, .866, .52, "4c594f")
box(-.48, .42, 0, .076, 1.09, .96, "354239")
box(-.48, .97, 0, .084, .06, 1.13, "697468")
export("rail")

oval(0, .397, 0, .49, .425, .498, "435c2d", 9)
for x,z,lift,tone in ((-.17,.13,.61,"617836"),(.13,-.126,.674,"748542"),(.15,.16,.49,"576c31")):
    oval(x, lift, z, .294, .335, .299, tone, 7)
export("shrub")

out = Path(__file__).resolve().parents[3] / "web/src/engine/gardenParts.json"
out.write_text(json.dumps(parts, separators=(",", ":")).replace("],[", "],\n[") + "\n")
