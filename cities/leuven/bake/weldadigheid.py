"""Carrefour express, Weldadigheidsstraat 60, Leuven.
blender -b --factory-startup --python cities/leuven/bake/weldadigheid.py
"""
from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, turned, vertices
from display_bicycle import ring

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# Local X runs southeast. D = 0 along the face of the surveyed wall.
left, right, door = -6.42, 4.45, -3.455
a, b = door - 2.48, door + 2.48
house, depth, floor = 2.98, 3.38, .046
mid, span = (right + left)/2, right - left
brick, zinc, stone = "935346", "a6aaac", "c4bcb0"
dark, steel, ash, black = "303434", "54535a", "939391", "1a1b1a"
white, warm, cream, sand = "fffcf8", "fff0cf", "f7f3e7", "d9cdb6"
green, emerald, bottle = "007848", "008d52", "195d43"
glass, wood, maple = "414b50", "5a3830", "b98454"


def spanbox(x0, x1, y0, y1, d0, d1, c):
    box((x0+x1)/2, (y0+y1)/2, (d0+d1)/2, x1-x0, y1-y0, d1-d0, c)


# Preserve the long rear roof of the former depot. Only the street end
# has the extra height for the two full rows of apartment windows.
spanbox(left, right, 7.39, 10.278, -10.86, .111, brick)
spanbox(left, right, 3.274, 7.402, -.081, .114, brick)
spanbox(left, a, .334, 3.29, -.09, .118, brick)
spanbox(b, right, .334, 3.29, -.09, .118, brick)
save("Weldadigheid_Brick")

spanbox(left, right, 10.243, 10.374, -10.89, .441, "c4bdb3")
spanbox(left + .089, right - .089, 10.377, 10.405, -10.791, .235, "888681")
box(mid, 10.407, .387, span+.076, .217, .164, steel)
for x in (left+.024, right-.024):
    box(x, 10.403, -5.356, .157, .178, 10.91, "b3aca4")
for x0, x1 in ((left, a), (b, right)):
    spanbox(x0, x1, -.21, .493, -.04, .174, "bab5ad")

panes = []
for sill in (4.72, 7.586):
    for x, w in ((door, 4.33), (1.926, 3.617)):
        box(x, sill+.834, .139, w+.116, 1.736, .077, dark)
        box(x, sill-.041, .254, w+.196, .116, .242, ash)
        for k in range(4):
            u = x + w*((k+.5)/4-.5)
            panes.append((u, sill+.829, .189, w/4-.067, 1.552, .035,
                          ("505a64", "847c74", "625c55", "4f5c69")[k]))
            if k < 3:
                box(u+w/8, sill+.84, .212, .071, 1.654, .092, wood)
        for signum in (-1, 1):
            box(x+signum*w/2, sill+.84, .193, .058, 1.651, .079, wood)
            box(x, sill+.84+signum*.81, .206, w, .054, .081, wood)

# A narrow screened window and a distinct stepped double door to the right.
box(.775, 2.036, .153, 1.512, 1.795, .125, stone)
box(.775, 2.036, .212, 1.268, 1.608, .056, dark)
for k in range(19):
    box(.775, 1.303+.08*k, .246, 1.22, .058, .027, "6d6a64")
box(.775, 1.129, .235, 1.613, .093, .207, ash)
for k in range(3):
    box(house, .065+k*.135, .397-k*.086, 1.785, .136, .355, ash)
    box(house, .132+k*.135, .407-k*.086, 1.821, .031, .376, "b5afa2")
for side in (-1, 1):
    box(house+side*.936, 1.535, .205, .17, 3.415, .37, stone)
    x = house + side*.425
    box(x, 1.703, .152, .845, 2.678, .061, wood)
    box(x, 1.623, .181, .634, 1.785, .03, "373435")
    for j in range(5):
        box(x+(j-2)*.12, 1.632, .203, .014, 1.757, .014, ash)
    for j in range(3):
        box(x, .929+.685*j, .203, .621, .018, .014, zinc)
    for j in (-1, 1):
        for tilt in (-.731, .731):
            box(x, 1.618+j*.339, .216, .352, .023, .017, ash, tilt)
    box(x, .554, .183, .349, .065, .033, maple)
box(house, 2.879, .193, 1.626, .294, .081, dark)
box(house, 3.153, .216, 2.039, .182, .36, stone)
box(house-.073, 1.338, .214, .054, .218, .054, maple)

# Stone reveals, roller shutter guides, projecting blade and lightbox.
for x in (a-.098, b+.098):
    box(x, 1.643, .171, .196, 3.486, .334, stone)
    box(x, 1.778, .302, .082, 3.175, .104, ash)
    box(x, 1.77, .348, .039, 3.179, .059, steel)
box(door, 3.319, .201, 5.346, .163, .267, stone)
box(door, 3.152, .114, 5.017, .338, .354, dark)
box(door, 2.963, .267, 4.959, .085, .087, zinc)
box(door, 2.88, .264, 4.933, .221, .103, green)
box(door, 3.929, .193, 5.31, .931, .174, ash)
box(door, 3.929, .303, 5.281, .9, .063, cream)
for side in (-1, 1):
    box(door+side*1.942, 3.91, .349, 1.268, .069, .037, emerald)
    for h in (3.77, 4.14):
        box(a+.113, h, .432, .073, .082, .457, steel)
box(a+.113, 3.95, .983, .136, .796, .791, green)
# Keep the mailbox, number plate and information panel on the shop pier.
box(b+.586, .789, .219, .446, .394, .215, steel)
box(b+.586, .917, .331, .37, .027, .026, dark)
box(b+.586, 1.601, .166, .572, .969, .072, emerald)
box(b+.096, 1.637, .403, .13, .154, .019, cream)
save("Weldadigheid_Front")

for pane in panes:
    box(*pane)
save("Weldadigheid_Glass")

# Recess, floor and shallow aisle beyond the sliding doors.
spanbox(a-.09, b+.09, -.113, floor, -5.27, .218, "cfc5b2")
for i in range(-8, 9):
    box(door+.294*i, floor+.001, -1.623, .007, .003, 3.504, ash)
for i in range(11):
    box(door, floor+.001, -.312*i, 4.971, .003, .008, ash)
box(door, floor+.004, .161, 4.963, .014, .123, steel)
box(door, floor+.009, -3.08, 2.251, .016, .588, steel)
for x in (a-.062, b+.062):
    box(x, 1.654, -2.617, .126, 3.48, 5.448, cream)
    box(x, .285, -1.688, .15, .469, 3.594, stone)
box(door, 3.3, -2.553, 5.037, .247, 5.457, white)
for i in range(6):
    box(door, 3.168, -.512*i, 4.963, .026, .016, steel)
box(door, 1.627, -5.253, 4.967, 3.282, .161, "b9a585")
for side in (-1, 1):
    for k in range(3):
        x = door+side*(1.751 + .265*k)
        box(x, 1.08, -3.754-.377*k, .086, 2.071, .759, wood)
    box(door+side*1.682, .813, -depth, 1.556, 1.52, .073, green)
    box(door+side*1.688, 1.919, -depth, 1.543, .679, .087, "414244")
for x in (a, door-.881, door+.881, b):
    box(x, 1.562, -depth+.026, .071, 3.113, .141, steel)
box(door, 1.167, -depth+.026, .071, 2.266, .141, steel)
box(door, 2.687, -depth, 4.969, .94, .107, steel)
for k in (-1, 0, 1):
    box(door+1.631*k, 2.806, -depth+.046, 1.563, .623, .042, "e3dfd8")
box(door+1.227, 1.917, -depth+.078, .489, .704, .042, green)
for y in (1.789, 1.879, 2.011):
    box(door+1.227, y, -depth+.107, .345, .027, .013, cream)
box(door+.576, 1.144, -depth+.069, .416, .491, .039, sand)
box(door-.489, 1.232, -depth+.069, .435, .597, .039, cream)
for k in range(5):
    box(door-.489, 1.097+.041*k, -depth+.093, .31, .013, .011, green)
for i in range(7):
    y = .368+i*.293
    for side in (-1, 1):
        x = door+side*1.095
        box(x, y, -4.951, 1.177, .051, .214, "67513e")
        for j in range(6):
            colour = ("b45329", "e2bd82", "65944a", "855127", "d78825")[(i*2+j//2)%5]
            box(x+.174*(j-2.5), y+.111, -4.974, .157, .174, .128, colour)
box(door, .55, -4.233, .827, .978, .551, maple)
box(door, 1.076, -4.233, .904, .087, .611, cream)
for k in (-1, 0, 1):
    turned(door+.218*k, 1.123, -4.211, [(0, .073), (.22, .08), (.253, .028), (.304, .028)], bottle, 7)
for i in range(3):
    box(b-.032, 1.579, -1.044-.786*i, .066, 1.014, .628, ash)
    box(b-.074, 1.579, -1.044-.786*i, .022, .947, .577, (green, sand, "c59549")[i])
    for h in (1.344, 1.412, 1.48):
        box(b-.09, h, -1.044-.786*i, .015, .017, .43, white)
save("Weldadigheid_Vestibule")

for x in (door-1.844, door+1.844):
    box(x, 3.137, -1.773, .091, .061, 2.553, "eee7d9")
for x in (door-.78, door+.78):
    box(x, 2.735, -4.236, .158, .066, 1.508, warm)
save("Weldadigheid_Led")
for side in (-1, 1):
    box(door+side*.43, 1.16, -depth+.017, .823, 2.171, .019, "7b9798")
save("Weldadigheid_Screen")

# Original canal scene for the artwork above the rack in the left reveal.
start = len(vertices)
box(0, 1.796, .011, 2.869, 1.411, .022, "669ab8")
box(0, 1.334, .024, 2.852, .451, .01, "4c858c")
for i in range(8):
    x = -1.226 + .346*i
    color = ("d5ac71", "a24d35", "ede2c2", "bb7152")[i%4]
    h = (.382, .524, .43)[i%3]
    box(x, 1.561+h/2, .039, .343, h, .012, color)
    add([(x-.164, 1.561+h, .045), (x+.164, 1.561+h, .045),
         (x, 1.737+h, .045)], [(0, 1, 2)], "814336")
    for dx in (-.066, .066):
        for j in (0, 1):
            box(x+dx, 1.66+j*.158, .053, .067, .099, .013, "645343")
    box(x, 1.421-.12*(i%2), .045, .231, .014, .01, "b5af85")
box(.08, 1.509, .087, 2.004, .102, .017, ash)
for k in range(3):
    x = -.58+.657*k
    add([(x+.285*cos(j*pi/12), 1.472+.114*sin(j*pi/12), .101)
         for j in range(13)], [tuple(range(13))], "305c60")
for x in (-1.24, 1.243):
    box(x, 1.743, .073, .027, .657, .017, "695947")
    for k in range(3):
        add([(x+.086*(k-1)+.096*cos(j*pi/6), 2.094-.1*(k%2)+.184*sin(j*pi/6), .101+k*.01)
             for j in range(12)], [tuple(range(12))], ("45723f", "559852", "679947")[k])
move(start, a+.032, 0, -1.643, pi/2)
save("Weldadigheid_Mural")

# Shopping trolleys nested beside a low bicycle rack.
for i in range(6):
    x, d = -5.519, -1.447-.176*i
    for side in (-1, 1):
        u = x + side*.249
        rod((u, .216, d-.063), (u, 1.012, d+.123), .021, zinc, 5)
        rod((u, .235, d+.033), (u, .231, d-.672), .019, ash, 5)
        rod((u, .583, d), (u, .605, d-.663), .014, zinc, 5)
        rod((u, .916, d+.094), (u, .829, d-.677), .017, zinc, 5)
        rod((u, .605, d-.663), (u, .829, d-.677), .014, ash, 5)
        for k in range(6):
            rod((u, .587, d-.11*k), (u, .904-.011*k, d+.05-.11*k), .007, ash, 4)
        for v in (d, d-.639):
            rod((u-.027, .117, v), (u+.027, .117, v), .069, dark, 9)
            rod((u, .164, v), (u, .225, v), .018, ash, 6)
    for h in (.586, .692, .788, .904):
        box(x, h, d+(h-.59)*.269, .502, .018, .014, ash)
    rod((x-.26, 1.021, d+.126), (x+.26, 1.021, d+.126), .027, "bacc49")
for i in range(3):
    ring(-5.693, .118, -.441-i*.286, .183, .016, zinc, 0, pi, 12)
box(-5.53, .096, -.727, .021, .068, .91, ash)
save("Weldadigheid_Trolleys")

# Two fabric banners and a freestanding price board along the edge of the opening.
def fabric(side, v, t):
    return (door + side*(2.764+.284*v-.228*t), .977+2.439*v-.199*t*v**4,
            .369+.248*v+t*(.508+.204*sin(v*pi)))


for side in (-1, 1):
    x = door+side*2.7
    rod((x, .512, .31), (x+side*.35, 3.414, .654), .014, steel)
    for k in range(8):
        pts = [fabric(side, j/8, t) for j, t in ((k, 0), (k, 1), (k+1, 1), (k+1, 0))]
        add(pts, [(0, 1, 2, 3)], "188259" if k%2 else "168059")
box(-1.281, .09, .314, .431, .138, .687, steel)
box(-1.281, .219, .314, .071, .298, .243, ash)
box(-1.281, .747, .314, .093, .944, .63, zinc)
for side in (-1, 1):
    x = -1.281 + .051*side
    box(x, .745, .314, .012, .857, .566, cream)
    box(x+.012*side, 1.061, .314, .013, .186, .571, green)
    box(x+.012*side, .806, .314, .012, .169, .171, "c0803a", -.18)
    for y in (.469, .529):
        box(x+.017*side, y, .314, .017, .024, .305, steel)
save("Weldadigheid_Banners")


def emblem(x, y, d, h, c):
    # The gap between the arrowheads forms the C.
    arrow = [(-.51, 0), (-.209, .284), (-.27, .146), (-.286, 0),
             (-.27, -.146), (-.209, -.284)]
    top = [(.204, .292), (.216, .157), (.185, .091), (.121, .084),
           (.066, .111), (.068, .177), (.124, .258), (.098, .302),
           (.026, .32), (-.063, .304), (-.133, .228), (-.155, .12)]
    for shape in (arrow, [(.483, 0), *top, (-.166, 0), *[(u, -v) for u, v in reversed(top)]]):
        add([(x+u*h, y+v*h, d) for u, v in shape], [tuple(range(len(shape)))], c)


def wordmark(x, y, z, w, c):
    sign("Carrefour", x-.142*w, y+.043*w, z, .718*w, .151*w, c)
    sign("express", x-.142*w, y-.104*w, z, .445*w, .084*w, c)
    emblem(x+.368*w, y+.017*w, z, .237*w, c)


wordmark(door, 3.941, .365, 2.284, green)
wordmark(door, 2.752, -depth+.105, 1.743, emerald)
wordmark(door+1.691, .945, -depth+.058, 1.141, white)
for side in (-1, 1):
    start = len(vertices)
    emblem(0, .084, 0, .417, white)
    sign("Carrefour", 0, -.188, 0, .635, .083, white)
    sign("express", 0, -.277, 0, .379, .056, white)
    move(start, a+.113+side*.078, 3.95, .983, side*pi/2)
    # Follow the bend of the banner on both faces.
    for face in (-1, 1):
        start = len(vertices)
        wordmark(0, 0, 0, 1.734, white)
        for i in range(start, len(vertices)):
            u, _, h = vertices[i]
            x, y, d = fabric(side, .506+u/2.44, .5+face*h/.621)
            vertices[i] = x+face*.018, -d, y
sign("Welkom", door, 2.881, .328, .769, .133, white)
sign("60", b+.096, 1.637, .415, .113, .082, dark)
sign("Carrefour", b+.586, 1.947, .211, .459, .069, white)
sign("express", b+.586, 1.843, .211, .257, .056, white)
for y in (1.322, 1.412, 1.566, 1.648):
    box(b+.586, y, .213, .391, .018, .013, white)
save("Weldadigheid_Letters")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Weldadigheid.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
