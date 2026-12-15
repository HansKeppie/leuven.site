"""Small garden buildings and boundaries for the street and aerial tiles.

blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/garden_parts.py
"""
from math import cos, sin
import json
import sys
from pathlib import Path

import bpy
import bmesh

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, loft, oval, rod, save, turned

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

# The white capped wall and matching gateposts at Oudebaan 33. Only the
# eastern post carries the green letterbox. The drive stays open.
for name in ("whiteWall", "whitePier", "mailPier"):
    box(0, .35, 0, 1, 1.12, .83, "e3dfd4")
    box(0, .948, 0, 1, .104, 1, "595b59")
    box(0, .05, 0, 1, .17, .9, "aaa9a1")
    if name == "mailPier":
        box(0, .71, .55, .81, .38, .36, "275843")
        box(0, .897, .56, .89, .048, .44, "3a7555")
        box(0, .796, .74, .66, .05, .06, "172826")
    export(name)

# Arching fans with sparse seed heads above the hedge at 32.
for i in range(31):
    a = i * 2.4
    radius = .32 + .16 * sin(i * 4)
    h = .32 + .12 * cos(i * 5)
    x, z = radius * cos(a), radius * sin(a)
    add([(0,-.08,0), (.55*x-.062*sin(a),h,.55*z+.062*cos(a)),
         (.55*x+.062*sin(a),h,.55*z-.062*cos(a)), (x,h*.67,z)],
        [(0,1,2),(1,3,2)], ("627137","8c914c","949455")[i % 3])
for i in range(11):
    x, z = .31 * sin(i * 2.4), .31 * cos(i * 2.4)
    y = .71 + .15 * sin(i * 5)
    rod((0,.03,0), (x,y,z), .014, "a79c60", 4)
    loft([(x*.8,y-.1,z*.8,.012,.012), (x,y,z,.048,.045),
          (x*1.12,y+.148,z*1.12,.016,.018)], "efe0b3" if i%2 else "cdb689", 5)
export("plumes")

turned(0,0,0,[(-.13,.49),(.08,.49),(.11,.18),(.4,.1),(.48,.16),(.51,.32),(.73,.38),(.81,.37)],"b9b6aa")
oval(0,.82,0,.32,.18,.32,"60733b",8)
export("urn")

out = Path(__file__).resolve().parents[3] / "web/src/engine/gardenParts.json"
out.write_text(json.dumps(parts, separators=(",", ":")).replace("],[", "],\n[") + "\n")

# Street mesh details use the full metre-space export, separate from the
# garden kit which is rescaled and quantised to sixteenths of a metre.
parts = {}
# Narrow pine-clad garage between 22 and 24, origin on the front plane.
box(0, 1.32, -2.63, 2.125, 3.04, 5.26, "735337")
box(0, 2.88, -2.6, 2.125, .093, 5.51, "555354")
for side in (-1, 1):
    for i in range(19):
        box(.996*side, .072+.148*i, .066, .13, .142, .131, "bd8c58" if i%3 else "d3a26b")
    box(.913*side, 1.145, .077, .042, 2.34, .15, "98633d")
for i in range(4):
    box(0, 2.35+i*.136, .068, 1.861, .13, .135, ("c49767","daa876","c19664","cea06c")[i])
    box(0, .268+.558*i, .015, 1.807, .549, .079, "363b3e")
box(0, 2.828, .153, 2.125, .075, .096, "dbb588")
box(.54, 1.027, .076, .175, .035, .05, "959c99")
export("pineGarage")

box(0,0,0,.347,.327,.134,"aaaead")
# Softly arched lid in brushed metal with a shaded slot below.
for i in range(-4,5):
    box(.043*i,.196-.046*(i/4)**2,0,.053,.026,.188,"c5c6bf",-.104*i)
box(0,.102,.069,.271,.027,.014,"333534")
rod((.11,-.084,.07),(.11,-.084,.084),.014,"5a5955")
export("letterbox")

for name in ("whiteFlowers", "lilacFlowers"):
    clay = name == "whiteFlowers"
    box(0,.083,0,.8,.165,.183,"ac512f" if clay else "565354")
    box(0,.149,0,.854,.056,.217,"cd6e43" if clay else "6b6865")
    box(0,.176,0,.793,.02,.165,"423224")
    for i in range(9):
        x, y = (i-4)*.092, .209+.038*sin(i*4)
        loft([(x,.14,0,.039,.037),(x,y,.04,.092,.096),(x,y+.055,.02,.043,.041)],
             "3f652c" if i%2 else "607c3a", 5)
        for t in (0,1):
            u,v,z = x+.046*t, y+.059-.044*t, .069+.039*t
            loft([(u,v-.023,z,.01,.01),(u,v,z,.032,.033),(u,v+.031,z,.012,.01)],
                 "f9f5d9" if clay else ("c3a1db" if i%2 else "9365ac"), 5)
    export(name)
out = out.with_name("korbeekDetails.json")
out.write_text(json.dumps(parts, separators=(",", ":")).replace("],[", "],\n[") + "\n")
