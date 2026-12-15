"""De Washoek, Schapenstraat 134 at Tervuursevest.
blender -b --factory-startup --python cities/leuven/bake/washoek.py
"""
from math import atan2, cos, sin, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

corner = (-7.775, -1.3, -atan2(2.22, 1.57))
vest = (-7.695, -5.185, -atan2(5.55, -1.73))
amber, clay, tan = "c08357", "a86244", "af734e"
dark, steel, zinc = "1b1e22", "4d5358", "a4a8ae"
glass, milk, white = "273036", "94a4ae", "eeeae1"
slate, wood = "474c54", "553a31"


def locate(start, origin):
    x, z, angle = origin
    move(start, x, 0, z, angle)


def span(a, b, low, high, z, depth, colour):
    box((a+b)/2, (low+high)/2, z, b-a, high-low, depth, colour)


def shell(base, top, y, h, colour):
    points = [(a, y, b) for a, b in base] + [(a, h, b) for a, b in top]
    n = len(base)
    add(points, [(i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n)], colour)


def panes(x, y, z, w, h, colour=glass, divided=False):
    box(x, y, z, w, h, .032, colour)
    for s in (-1, 1):
        box(x+s*w/2, y, z+.032, .075, h+.085, .083, dark)
        box(x, y+s*h/2, z+.032, w+.04, .073, .082, dark)
    if divided:
        box(x, y, z+.039, .074, h, .083, dark)
    box(x, y-h/2, z+.063, w+.136, .047, .152, steel)


# The survey origin is over a garage. Both short arms of the laundry
# terminate at the chamfer, left open here for the glazed reveal.
span(-7.09, 10.384, -.212, 3.232, -.055, .271, tan)
start = len(vertices)
span(-2.919, 3.061, -.211, 3.231, -.062, .289, clay)
locate(start, vest)
start = len(vertices)
for s in (-1, 1):
    box(1.47*s, 1.486, .037, .594, 3.44, .285, clay)
span(-1.207, 1.207, 2.898, 3.24, .047, .239, clay)
locate(start, corner)

# The upper floors step out separately on each side of the main staircase.
base = [(-7.555, -8.152), (-9.329, -2.459), (-7.192, .538), (-4.089, .538),
        (-4.089, .11), (10.384, .11), (10.421, -3.523), (1.762, -3.99),
        (2.029, -5.078), (-6.858, -7.998)]
shell(base, base, 3.096, 11.492, amber)
add([(u, 3.096, d) for u, d in base], [tuple(reversed(range(len(base))))], tan)
span(-1.491, 1.087, 3.191, 11.47, .319, .61, amber)
span(3.233, 8.438, 3.182, 11.489, .337, .562, amber)
span(-.288, -.041, 3.777, 11.084, .639, .055, dark)
start = len(vertices)
span(-1.241, 1.241, 5.617, 6.884, .623, .079, tan)
locate(start, corner)
for x, w in ((-5.548, 2.211), (.784, 2.213), (5.316, 3.542)):
    box(x, 12.491, -.487, w, 2.177, 1.847, amber)
start = len(vertices)
box(.419, 12.448, -.334, 1.921, 2.112, 2.19, amber)
locate(start, vest)
box(-6.19, 13.824, -2.181, .709, 1.712, .682, clay)
save("Washoek_Brick")

# Grey mansard with one triangular dormer over the corner and four
# square-headed bays. The ridge follows the tapered rear boundary.
eaves = [(-7.694, -8.216), (-9.523, -2.438), (-7.237, .773), (10.412, .773),
         (10.421, -3.523), (1.762, -3.99), (2.029, -5.078), (-6.858, -7.998)]
ridge = [(-5.922, -6.539), (-7.471, -2.844), (-6.384, -1.356), (9.014, -1.356),
         (9.014, -2.308), (.417, -2.776), (.488, -4.087), (-5.672, -6.434)]
shell(eaves, ridge, 11.411, 14.052, slate)
save("Washoek_Tile")
add([(u, 14.052, d) for u, d in ridge], [tuple(range(len(ridge)))], steel)
for i, (x, z) in enumerate(eaves):
    a, d = eaves[(i+1) % len(eaves)]
    rod((x, 11.411, z), (a, 11.411, d), .106, steel)
add([(u, 11.397, d) for u, d in eaves], [tuple(reversed(range(len(eaves))))], "383737")
box(-6.19, 14.691, -2.181, .794, .136, .791, steel)
for x, w in ((-5.548, 2.211), (.784, 2.213), (5.316, 3.542)):
    box(x, 13.602, -.437, w+.212, .181, 2.273, steel)
start = len(vertices)
box(.419, 13.534, -.247, 2.109, .164, 2.475, steel)
locate(start, vest)
for x in (-1.634, 1.223, 8.61):
    rod((x, -.077, .213), (x, 11.364, .213), .052, steel)
start = len(vertices)
tri = [(-1.594, 11.445, .867), (1.594, 11.445, .867), (0, 13.916, .867)]
add(tri+[(x, y, -1.04) for x, y, z in tri], [(0, 1, 2), (0, 2, 5, 3), (2, 1, 4, 5)], steel)
for side in (-1, 1):
    rod((0, 13.95, .939), (1.618*side, 11.443, .939), .069, dark)
    rod((0, 13.478, .956), (1.124*side, 11.697, .956), .053, dark)
rod((0, 13.418, .967), (0, 11.699, .967), .046, dark)
rod((-.656, 12.437, .967), (.656, 12.437, .967), .053, dark)
rod((-1.139, 11.697, .967), (1.139, 11.697, .967), .054, dark)
locate(start, corner)
save("Washoek_Caps")

start = len(vertices)
add([(-1.109, 11.701, .899), (1.109, 11.701, .899), (0, 13.465, .899)], [(0, 1, 2)], "636f78")
panes(0, 4.993, .612, 2.322, 1.308, glass, True)
panes(0, 9.078, .612, 2.307, 4.554, "4c5860", True)
for y in (8.221, 9.751):
    box(0, y, .655, 2.292, .087, .069, dark)
locate(start, corner)
for row, y in enumerate((4.828, 7.596, 10.303)):
    if row < 2:
        panes(-5.662, y, .574, 1.307, 1.431)
    for x in (-2.779, 2.141, 9.369):
        panes(x, y, .144, .783, 1.074, "39444c")
    for x in (4.412, 7.035):
        panes(x, y, .66, 1.041, 1.525)
    start = len(vertices)
    if row < 2:
        panes(1.317, y, .766, 1.311, 1.419)
    panes(-1.779, y, .766, .73, 1.062)
    locate(start, vest)
for x, w in ((-5.548, .926), (.784, .872), (5.316, 2.841)):
    panes(x, 12.559, .479, w, 1.393, "5b6366", w > 2)
start = len(vertices)
panes(.419, 12.51, .806, .974, 1.398)
locate(start, vest)
save("Washoek_Glass")

# Window on Schapenstraat, then the private entrance to number 134.
panes(-5.693, 1.779, .118, 1.836, 2.155, "93a6ae")
for i in range(10):
    box(-5.693, 2.511+i*.057, .195, 1.865, .051, .056, dark)
box(-5.693, .292, .128, 1.853, .786, .115, "d2ccbf")
box(-3.048, 1.313, .13, 2.648, 2.701, .084, dark)
for i in range(4):
    box(-3.176, .419+i*.609, .187, .882, .522, .044, milk)
    box(-3.997, .76+i*.207, .195, .298, .047, .058, zinc)
box(-2.187, 1.687, .189, .773, 1.771, .036, milk)
box(-2.188, .344, .181, .818, .811, .103, "d4cec1")
box(-3.982, 1.683, .194, .211, .317, .06, zinc)
rod((-2.791, .651, .276), (-2.791, 2.057, .276), .025, steel)
for y in (.746, 1.891):
    rod((-2.791, y, .178), (-2.791, y, .276), .021, steel)
# The garage doors continue towards the low red brick houses.
for x, w in ((.152, 2.89), (2.796, 1.967), (5.874, 3.64), (9.056, 2.115)):
    box(x, 1.229, .131, w, 2.742, .072, "392921")
    for s in (-1, 1):
        box(x+s*w*.246, 1.241, .191, w*.485, 2.608, .056, wood)
    for k in range(1, 9):
        box(x, k*.285, .218, w-.082, .012, .012, "352820")
    box(x-.167, 1.242, .231, .114, .048, .037, dark)
    box(x+.302, 1.782, .236, .292, .147, .025, "336987")
start = len(vertices)
for x, w in ((-1.602, 1.996), (1.087, 2.302)):
    panes(x, 1.648, .124, w, 2.041, glass)
    box(x, .247, .157, w, .713, .085, white)
    if x > 0:
        edge = [(x-w/2+w*i/12, 1.832-1.003*cos(i*pi/24), .161) for i in range(13)]
        add([(u, .632, z) for u, y, z in edge]+edge,
            [(i, i+1, 14+i, 13+i) for i in range(12)], "d3d4d7")
locate(start, vest)
box(-6.202, 3.443, .613, 1.592, .288, .084, "1a559e")
for y in (3.306, 3.581):
    box(-6.202, y, .664, 1.59, .018, .013, white)
save("Washoek_Doors")


def disk(x, y, z, r, colour, start=0, stop=2*pi, n=32):
    v = [(x+r*cos(start+(stop-start)*i/n), y+r*sin(start+(stop-start)*i/n), z) for i in range(n+1)]
    add([(x, y, z)]+v, [(0, i+1, i+2) for i in range(n)], colour)


# Stacked drums behind the door, with dark rubber surrounds and
# controller strips. The pavement finishes at the aluminium sill.
start = len(vertices)
box(0, 1.411, -1.089, 2.675, 3.22, .163, "726b63")
for y in (.011, 2.903):
    box(0, y, -.4, 2.444, .123, 1.228, "716f6c")
for side in (-1, 1):
    box(side*1.217, 1.458, -.487, .115, 2.914, 1.157, steel)
    box(side*.845, .277, .191, .669, .722, .081, white)
    for u in (side*.524, side*1.14):
        box(u, 1.436, .194, .074, 2.869, .106, dark)
    box(side*.83, .667, .195, .614, .057, .121, dark)
for i in range(3):
    x = (i-1)*.753
    for j in range(2):
        y = .655+1.168*j
        box(x, y, -.806, .737, 1.159, .321, "abaeac")
        box(x, y+.405, -.632, .702, .213, .069, "45515a")
        box(x+.174, y+.409, -.584, .206, .065, .032, "429592")
        disk(x-.236, y+.406, -.588, .049, white, n=12)
        for k, (r, colour) in enumerate(((.332, steel), (.303, dark), (.266, zinc), (.233, "212b34"))):
            disk(x, y-.091, -.619+k*.009, r, colour)
        disk(x, y-.125, -.576, .183, "475f6d", .15*pi, .83*pi)
box(0, 2.821, .19, 2.379, .18, .111, dark)
box(0, .079, .188, 1.057, .054, .15, zinc)
box(-.456, 1.408, .261, .043, .463, .067, zinc)
locate(start, corner)
save("Washoek_Drums")
start = len(vertices)
box(0, 1.449, .137, 2.283, 2.777, .012, "35434d")
locate(start, corner)
save("Washoek_Screen")


def lettering(text, x, y, z, r, step, upper):
    for i, letter in enumerate(text):
        if letter == " ":
            continue
        a = (i-(len(text)-1)/2)*step
        angle = -a if upper else a
        start = len(vertices)
        sign(letter, 0, 0, z, .044, .062, dark)
        for j in range(start, len(vertices)):
            u, d, h = vertices[j]
            vertices[j] = (x+r*sin(a)+u*cos(angle)-h*sin(angle), d,
                           y+(1 if upper else -1)*r*cos(a)+u*sin(angle)+h*cos(angle))


# Circular turquoise wave mark on the side window and lettering running
# down the two narrow panes at the corner.
cx, cy = -5.693, 1.638
for i, (radius, colour) in enumerate(((.391, dark), (.378, white), (.277, dark))):
    disk(cx, cy, .177+i*.004, radius, colour, n=48)
disk(cx, cy, .195, .246, "67c6bc", -.42*pi, .43*pi)
for i in range(3):
    disk(cx+.041, cy+.149-.103*i, .198, .061, "67c6bc", n=14)
    disk(cx-.106-i*.037, cy+.16-.084*i, .199, .024, white, n=12)
    box(cx-.159, cy-.039-i*.046, .194, .229, .017, .006, milk)
lettering("DE WASHOEK", cx, cy, .204, .328, .245, True)
lettering("NAAMSEPOORT", cx, cy, .204, .328, .239, False)
sign("Schapenstraat", -6.193, 3.447, .667, 1.342, .173, white)
sign("134", -3.985, 2.042, .217, .306, .123, white)
start = len(vertices)
for x, word in ((-.833, "DE WASHOEK"), (.837, "OPEN 7/7")):
    for i, char in enumerate(word):
        if char != " ":
            sign(char, x, 2.572-i*.187, .223, .207, .145, white)
locate(start, corner)
save("Washoek_Letters")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Washoek.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
