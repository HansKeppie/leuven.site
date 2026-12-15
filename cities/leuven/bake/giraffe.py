"""Prins-Regentplein 60, Kessel-Lo. The shop faces the court, the bus
shelter faces the street. Both sit under a low timber-clad roof.
blender -b --factory-startup --python cities/leuven/bake/giraffe.py
"""
from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, sign, save, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right, back = -4.31, 4.26, -7.78
side, front = -2.89, -1.58
charcoal, grey, stone = "565556", "82807d", "918d87"
black, iron, steel = "141619", "303236", "53575b"
silver, white, warm = "b9c1c3", "f7f5e9", "fae8c1"
yellow, gold, red = "ffca20", "f3b136", "bd2821"
pine, teak, walnut = "b08c64", "97734e", "745031"
slate, smoked = "394247", "829699"


def block(x1, x2, y1, y2, d1, d2, colour):
    box((x1+x2)/2, (y1+y2)/2, (d1+d2)/2, x2-x1, y2-y1, d2-d1, colour)


def shop_part(name):
    # Work in the shop's own frame. Looking in from the court, the
    # centre of the glazing lies to the left of the two bins.
    move(0, side, 0, (front+back)/2, -pi/2)
    save("Giraffe_"+name)


def disc(x, y, d, radius, colour):
    add([(x+radius*cos(i*pi/16), y+radius*sin(i*pi/16), d) for i in range(32)],
        [tuple(range(32))], colour)


# The solid core has a 1.58 m overhang at the street, and a 1.42 m
# canopy at the shop. The wall in between was the L-shaped map tile.
block(side, right, -.292, 2.691, front-.177, front, charcoal)
block(side, right, -.283, 2.687, back, back+.174, charcoal)
block(right-.211, right, -.282, 2.681, back, front, charcoal)
for a, b in ((back, -6.131), (-2.967, front)):
    block(side, side+.295, -.273, 2.681, a, b, charcoal)
block(side, side+.294, 2.21, 2.668, -6.14, -2.96, charcoal)
# Low wall between the court and street, ending beside the tree.
block(-13.23, -8.694, -.253, .763, -1.562, -1.317, charcoal)
save("Giraffe_Brick")

# Warm horizontal boards below dark metal edge trims.
block(left, right, 2.593, 3.107, back-.041, .057, iron)
for i in range(6):
    colour = ("957561", "7e6251", "947660", "987c64", "846959", "96785f")[i]
    y = 2.632+.081*i
    box(-.027, y, .064, 8.594, .077, .042, colour)
    box(left-.012, y, -3.878, .044, .077, 7.938, colour)
    box(-.03, y, back-.056, 8.601, .077, .041, colour)
box(-.027, 3.123, -3.882, 8.665, .071, 8.014, steel)
for i in range(16):
    box(-.031, 3.16, -7.672+i*.5, 8.451, .023, .485, "787774")
# Vent box, short duct and steel elbow seen from the road.
box(.237, 3.424, -5.813, 1.179, .547, .832, silver)
box(.237, 3.476, -5.394, .921, .341, .031, steel)
for i in range(5):
    box(.237, 3.321+.069*i, -5.358, .911, .013, .043, "a6abac")
box(1.307, 3.352, -5.891, 1.043, .261, .343, grey)
rod((1.643, 3.502, -5.892), (1.643, 3.852, -5.892), .092, steel)
rod((1.643, 3.852, -5.892), (2.878, 3.852, -5.892), .092, steel)
rod((2.878, 3.852, -5.892), (2.878, 3.161, -5.892), .092, steel)
for i in range(17):
    box(-.055, 2.58, -.178-.462*i, 8.502, .054, .454, "a19b8b")
save("Giraffe_Roof")

# Aluminium windbreak and rear notice case. The right end stays open.
block(side-.042, right+.006, -.158, .055, front-.043, .111, grey)
for x, d in ((-2.86, -1.52), (-2.86, -.126), (-1.883, -.126), (-.868, -.126)):
    box(x, 1.323, d, .056, 2.604, .059, silver)
for y in (.11, 2.524):
    box(-1.862, y, -.127, 2.021, .049, .066, silver)
    box(-2.861, y, -.822, .055, .048, 1.438, silver)
box(-1.854, 1.647, -.161, .758, 1.243, .041, "bfc2bd")
box(-1.855, 1.649, -.184, .692, 1.188, .016, white)
for i in range(8):
    box(-1.865, 1.976-.086*i, -.201, .519, .029, .028, "64696a")
box(3.263, 1.597, -1.487, 1.063, .884, .209, steel)
box(3.263, 1.597, -1.379, 1.027, .828, .037, "b09c77")
for i in range(3):
    x = 2.968+.286*i
    box(x, 1.603, -1.351, .264, .637, .029, white)
    box(x, 1.855, -1.328, .212, .035, .023, ("687f95", "bd9654", "61836d")[i])
    for j in range(7):
        box(x, 1.754-.056*j, -1.324, .176, .01, .011, steel)
box(4.202, 1.225, -1.508, .124, 2.738, .145, iron)
for x in (.064, 1.623):
    for d in (-1.371, -.996):
        box(x, .271, d, .06, .48, .068, iron)
    box(x, .651, -1.405, .061, .585, .07, iron)
    box(x, .483, -1.183, .058, .042, .527, iron)
for k in range(5):
    box(.863, .513, -1.398+.105*k, 2.019, .064, .096, "453b33")
for k in range(4):
    box(.863, .626+.097*k, -1.344, 2.013, .09, .064, "453b33")
save("Giraffe_Bench")
box(-1.864, 1.32, -.126, 1.971, 2.41, .016, smoked)
box(-2.86, 1.319, -.807, .017, 2.419, 1.395, smoked)
# The three panes on the court use the same transparent material.
start = len(vertices)
for x in (-.83, .195, 1.22):
    box(x, 1.157, -.026, .963, 2.048, .017, "9aa9ae")
move(start, side, 0, (front+back)/2, -pi/2)
save("Giraffe_Screen")

# Yellow pole on the bus lane side, clear of the line 3 boarding point.
rod((3.592, -.024, 1.957), (3.592, 3.125, 1.957), .042, yellow)
rod((3.592, .06, 1.957), (3.592, .137, 1.957), .084, steel)
for s in (-1, 1):
    start = len(vertices)
    box(0, 2.519, .031, .529, .888, .05, "eeeee1")
    box(0, 2.923, .083, .514, .114, .064, yellow)
    box(-.104, 2.671, .076, .213, .194, .031, black)
    sign("3", -.104, 2.669, .107, .073, .126, white)
    sign("Prins Regentlaan", 0, 2.456, .098, .448, .062, iron)
    for i in range(3):
        box(0, 2.348-.062*i, .066, .397, .028, .032, "808683")
    move(start, 3.592, 0, 1.957, s*pi/2)
save("Giraffe_Stop")

# A counter and warm display lights face the glass door on the left.
block(-2.992, 2.871, -.196, .059, -6.917, .056, "938477")
block(-2.941, 2.872, .052, 2.618, -6.979, -6.869, warm)
block(-2.884, -2.804, .049, 2.644, -6.86, -.187, "a96637")
block(2.795, 2.911, .049, 2.644, -6.86, -.223, "a96637")
for x in (-1.397, -.315, .705, 1.744):
    box(x, 1.159, .046, .078, 2.282, .126, "cbcbc0")
for h in (.101, 2.236):
    box(.172, h, .046, 3.219, .103, .096, white)
box(-.48, 1.148, .156, .035, .537, .073, silver)
for y in (.917, 1.382):
    box(-.48, y, .081, .038, .033, .142, iron)
box(-1.105, 1.727, -.011, .282, .233, .023, white)
for i in range(3):
    box(-1.105, 1.772-.046*i, .011, .212, .016, .033, iron)
block(-1.457, 2.013, -.187, .049, .026, .795, "524137")
for i in range(6):
    box(.294, .055, .25+.103*i, 3.451, .037, .083, "574539")
for x in (2.057, 2.54):
    box(x, .428, .153, .406, .864, .426, red)
    box(x, .825, .169, .467, .137, .486, black)
    box(x, .676, .365, .303, .161, .017, iron)
    disc(x, .354, .377, .127, white)
    disc(x, .354, .382, .098, red)
shop_part("Door")

# The view through the glass is a display. The counter, drink cabinet
# and trays of chips are solid shapes with no photographic textures.
box(.398, .433, -3.475, 4.048, .783, 1.052, steel)
box(.398, .478, -2.943, 3.965, .635, .066, "abaeaa")
box(.398, .855, -3.485, 4.121, .076, 1.161, silver)
for x in (-1.13, -.508, .115, .742, 1.366, 1.989):
    box(x, .897, -3.346, .568, .076, .794, steel)
    for i in range(17):
        box(x-.173+i%5*.086, .943+i%3*.008, -3.565+i//5*.117,
            .051, .059, .231, ("d79c32", "dfb25b", "c58127")[i%3], -.38+.036*i)
for x in (-1.605, .409, 2.403):
    box(x, 1.065, -2.926, .032, .52, .042, grey)
box(.409, 1.319, -3.147, 4.138, .031, .514, silver)
box(.409, .149, -2.895, 4.031, .082, .061, iron)
box(1.908, 1.36, -3.133, .228, .065, .201, iron)
box(1.908, 1.468, -3.132, .061, .197, .055, steel)
box(1.908, 1.571, -3.132, .411, .239, .071, black)
box(1.908, 1.571, -3.091, .369, .204, .027, "82998b")
for x in (-1.937, -2.466):
    rod((x, .058, -1.753), (x, .733, -1.753), .038, steel)
    rod((x, .668, -1.753), (x, .754, -1.753), .208, black)
    rod((x, .061, -1.753), (x, .113, -1.753), .189, iron)
box(-1.733, 1.037, -4.619, .794, 1.972, .856, iron)
box(-1.733, 1.1, -4.163, .708, 1.647, .046, "484c4e")
box(-1.733, 1.984, -4.182, .728, .144, .078, red)
for i in range(4):
    for j in range(4):
        box(-1.965+.156*j, .503+.317*i, -4.107, .112, .241, .123, (red, "81999e", gold, "6c8c69")[(i+j)%4])
for x in (-.64, .442, 1.525):
    box(x, 1.189, -6.708, 1.028, 2.278, .161, silver)
    box(x, 2.061, -6.61, 1.021, .504, .087, black)
    box(x, 1.243, -6.51, 1.017, .631, .296, steel)
    box(x, 1.234, -6.346, .942, .527, .096, iron)
shop_part("Counter")

# Yellow lettering on a black board, separated by an original small
# giraffe medallion. Three downlights face the court.
box(0, 2.857, 1.506, 6.241, .734, .113, white)
box(0, 2.857, 1.572, 6.177, .697, .037, "17191c")
for x in (-2.153, 0, 2.153):
    box(x, 3.269, 1.503, .071, .053, .482, black)
    box(x, 3.247, 1.757, .279, .091, .197, iron)
disc(0, 2.868, 1.612, .308, red)
disc(0, 2.868, 1.62, .279, "b4bc61")
box(-.034, 2.814, 1.636, .076, .279, .012, yellow, -.12)
oval(.015, 2.977, 1.621, .111, .078, .032, yellow)
oval(.097, 2.937, 1.635, .076, .053, .028, "fce5a2")
for i in range(3):
    disc(-.047+.012*i, 2.743+.065*i, 1.651, .018, walnut)
for x in (-.051, .009):
    box(x, 3.056, 1.628, .012, .062, .013, yellow)
    disc(x, 3.083, 1.637, .016, walnut)
disc(.057, 2.99, 1.662, .015, black)
shop_part("Sign")
sign("FRITUUR", -1.728, 2.855, 1.622, 2.543, .424, yellow)
sign("GIRAFFE", 1.728, 2.855, 1.622, 2.541, .422, yellow)
for x in (-2.153, 0, 2.153):
    box(x, 3.195, 1.757, .231, .024, .158, warm)
for i, word in enumerate(("FRIET", "SNACKS", "SAUS")):
    x = -.64+1.082*i
    box(x, 2.061, -6.544, .931, .417, .047, "f9eed6")
    sign(word, x, 2.062, -6.511, .667, .095, "674030")
for i in range(6):
    box(-1.111+.493*i, 2.568, -.716, .096, .028, .129, warm)
shop_part("Led")

# Timber picnic tables and folded parasols between the existing trees.
block(-13.299, -8.637, .762, .813, -1.591, -1.29, stone)
block(-13.154, -8.571, -.271, -.052, -8.611, -1.593, walnut)
for i in range(32):
    box(-10.863, -.066, -8.532+i*.22, 4.609, .105, .21, (teak, "a28058", pine)[i%3])
for d in (-3.61, -6.68):
    for k in range(5):
        box(-10.866, .819, d+.172*(k-2), 2.491, .07, .165, (teak, pine)[k%2])
    for s in (-1, 1):
        for k in range(2):
            box(-10.866, .472, d+s*(.602+.151*k), 2.48, .064, .147, (pine, teak)[k])
        x = -10.866+s*.902
        box(x, .387, d, .107, .117, 1.601, walnut)
        for t in (-1, 1):
            rod((x, .73, d+t*.215), (x, -.133, d+t*.571), .082, teak, 4)
        box(x, .748, d, .141, .088, .763, walnut)
    box(-10.842, .373, d, 1.914, .084, .132, teak)
for d in (-7.67, -2.181):
    x = -8.61
    box(x, -.081, d, .454, .267, .494, iron)
    rod((x, -.071, d), (x, 2.705, d), .032, iron)
    loft([(x, y, d, r, r) for y, r in ((.681, .337), (.799, .348), (2.281, .11),
          (2.362, .107), (2.497, .134), (2.619, .023))], red, 12)
    for k in range(12):
        c, s = cos(k*pi/6), sin(k*pi/6)
        rod((x+.338*c, .695, d+.338*s), (x+.112*c, 2.342, d+.112*s), .013, "8c2121", 5)
    rod((x, 2.244, d), (x, 2.289, d), .132, "8e181a")
save("Giraffe_Terrace")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Giraffe.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
