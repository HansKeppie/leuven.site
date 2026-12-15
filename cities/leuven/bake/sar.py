"""Sar Minimarket, Gemeenteplein 10, Kessel-Lo.
blender -b --factory-startup --python cities/leuven/bake/sar.py
"""
from math import atan2, cos, sin, pi
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# Local X points north along the row. The brickwork fits the party
# walls of the 4.89 m house. The original survey pin is 3 cm off centre.
left, right = -2.417, 2.47
door, side, board = -1.713, 1.644, .923
white, trim, reveal, sill = "f1eeee", "d5d4ce", "a49d92", "8a8882"
brick, brown, dark, black = "b57b63", "753f35", "424044", "201f20"
metal, steel, lead, slate = "8d9190", "b3b0a8", "646669", "534f53"
wine, red, blue, warm = "803e43", "b22431", "327bab", "fff0bc"
rng = Random(284)
windows = []


def block(a, b, low, high, back, front, colour):
    box((a+b)/2, (low+high)/2, (back+front)/2, b-a, high-low, front-back, colour)


def disc(x, y, d, radius, colour):
    add([(x+radius*cos(i*pi/12), y+radius*sin(i*pi/12), d) for i in range(24)],
        [tuple(range(24))], colour)


def shutter(x, top, d, width, height):
    box(x, top-height/2, d, width, height, .033, dark)
    for i in range(round(height/.048)):
        box(x, top-.023-i*.048, d+.018, width-.016, .043, .018, slate)
    box(x, top-height, d+.021, width, .033, .027, black)
    box(x, top-height+.021, d+.038, .163, .014, .012, metal)


# The raised eaves, hip along the back of the house and red tile
# slope wrap the mapped ridge, including the small hip at the rear.
block(left, right, 2.412, 6.832, -.075, .066, brick)
for x in (left, right):
    add([(x, 6.75, .023), (x, 8.608, -1.902), (x, 6.869, -3.711)], [(0, 1, 2)], brick)
box(1.643, 8.166, -2.04, .786, 1.667, .682, "895645")
save("Sar_Brick")
rear = (.049, 8.61, -13.08)
for x, back in ((left, -2.467), (right, 2.507)):
    add([(x, 8.61, -1.902), (x, 6.869, -3.711), (.03, 8.61, -3.711),
         (.03, 8.61, -1.902), (back, 6.869, -14.971), rear],
        [(0, 1, 2, 3), (2, 1, 4, 5)], "a37054")
add([(-2.467, 6.869, -14.971), (2.507, 6.869, -14.971), rear], [(0, 1, 2)], "a8795c")
add([(x, y, z) for x in (left, right) for y, z in ((6.858, .289), (8.61, -1.902))],
    [(0, 1, 3, 2)], "b07959")
save("Sar_Tile")
rod((left, 8.614, -1.902), (right, 8.614, -1.902), .078, "ad826e")
for y, d, w, h, c in ((6.62, .279, .592, .219, "c4ae97"), (6.801, .469, .27, .188, "72524e"),
                     (6.902, .446, .371, .045, dark)):
    box(.026, y, d, 4.91, h, w, c)
box(1.643, 9.018, -2.04, .858, .114, .729, sill)
for x in (1.395, 1.643, 1.891):
    turned(x, 9.067, -2.047, [(0, .107), (.11, .11), (.13, .146)], dark, 9)
for x in (-1.229, .982):
    box(x, 4.548, .081, 1.524, 1.585, .113, "8c796e")
    box(x, 4.548, .142, 1.413, 1.508, .057, dark)
    box(x, 4.532, .175, 1.301, 1.411, .044, white)
    for dx in (-.299, .299):
        windows.append((x+dx, 4.523, .198, .542, 1.26, "717785"))
    box(x, 4.532, .221, .059, 1.28, .031, trim)
    box(x, 3.772, .19, 1.627, .093, .296, sill)
    box(x, 3.828, .237, 1.382, .034, .13, white)
    for dx in (-.678, .678):
        box(x+dx, 4.548, .225, .071, 1.542, .142, "92887e")
    shutter(x, 5.257, .228, 1.31, .49 if x < 0 else .397)
for x in (left+.011, right-.037):
    rod((x, .011, .133), (x, 6.678, .133), .043, lead)
    for y in (.63, 2.43, 3.738, 6.174):
        rod((x, y, .133), (x, y+.037, .133), .049, steel)
save("Sar_Casements")

# Recessed white shop door on the left. A dark roller covers the
# other entrance in the 4 August photograph with the blue awning.
for x, w in ((-2.293, .258), (2.286, .369)):
    box(x, 1.134, .026, w, 2.748, .178, "c9c1b6")
    box(x, .203, .08, w, .439, .119, "aea799")
    for y in (.453, .975, 1.51, 2.045):
        box(x, y, .12, w, .013, .018, sill)
box(.018, 2.529, .033, 4.893, .322, .178, reveal)
box(.018, 2.431, .138, 4.912, .067, .163, trim)
for x in (-1.245, 1.184):
    box(x, 1.184, .032, .088, 2.434, .144, "925d52")
    box(x, 1.237, .115, .034, 2.283, .056, brown)
box(door, .055, -.038, .97, .148, .709, black)
box(door, .134, .084, .928, .025, .11, sill)
box(door, .049, .489, .768, .036, .379, slate)
for i in range(10):
    box(door, .069, .329+i*.035, .722, .008, .015, dark)
for x in (door-.432, door+.432):
    box(x, 1.246, -.057, .072, 2.213, .291, trim)
    box(x, 1.246, -.096, .09, 2.132, .089, white)
for y, h in ((.203, .119), (.776, .08), (2.293, .124)):
    box(door, y, -.109, .82, h, .087, white)
for y in (.943, 1.27):
    rod((door+.303, y, -.069), (door+.303, y, .014), .017, metal)
rod((door+.303, .914, .013), (door+.303, 1.303, .013), .022, steel)
box(door+.304, 1.11, -.061, .041, .459, .027, metal)
for x in (-1.171, -.057, 1.086):
    box(x, 1.475, .007, .082, 1.813, .136, white)
for y, h in ((.614, .152), (2.265, .148)):
    box(-.04, y, .009, 2.335, h, .125, white)
box(-.042, .241, -.018, 2.327, .631, .126, "807974")
for i in range(3):
    for j in range(2):
        box(-.811+.771*i, .093+.285*j, .055, .761, .274, .034, "b5a99e")
box(-.039, .538, .092, 2.371, .054, .131, sill)
box(side, .031, .093, .931, .103, .468, lead)
box(side, 1.24, .047, .946, 2.313, .103, black)
shutter(side, 2.339, .101, .867, 2.25)
box(1.229, 1.313, .153, .045, .12, .028, "d3b282")
box(2.293, .457, .214, .308, .354, .237, "775644")
box(2.293, .612, .236, .343, .055, .292, "684538")
box(2.293, .574, .339, .222, .028, .014, black)
save("Sar_Entrance")

# Two-line fascia with the worn mark on the left, its three angle
# lights, folded side arms and the fabric awning above the window.
box(-.103, 3.073, .16, 4.605, .647, .167, "d2ccca")
box(-.103, 3.073, .249, 4.593, .628, .024, "faf5ef")
sign("SAR MINIMARKET", .266, 3.201, .264, 3.137, .221, wine)
sign("ALGEMENE VOEDING - GROENTEN & FRUIT", -.009, 2.922, .264, 4.117, .132, wine)
for i in range(14):
    box(-1.672+rng.uniform(-.256, .22), 3.197+rng.uniform(-.084, .093), .266,
        rng.uniform(.013, .046), rng.uniform(.013, .043), .006, "927973")
box(-1.713, 3.196, .268, .068, .18, .009, "84564b")
box(-1.895, 3.202, .268, .233, .025, .009, wine)
for x in (-1.435, -.127, 1.21):
    box(x, 3.529, .111, .078, .132, .086, dark)
    rod((x, 3.539, .091), (x, 3.594, .643), .018, black)
    box(x, 3.567, .663, .242, .132, .164, black)
    box(x, 3.493, .674, .218, .022, .124, "bab4a2")
for x in (-2.209, 1.219):
    rod((x, 2.442, .124), (x, 2.329, .796), .024, steel)
    rod((x, 2.329, .796), (x, 2.37, 1.195), .019, trim)
    box(x, 2.636, .18, .122, .16, .221, metal)
rod((-2.317, 2.734, .258), (1.319, 2.734, .258), .076, metal)
add([(x, y, d) for x in (-2.291, 1.265) for y, d in ((2.759, .24), (2.392, 1.206))],
    [(0, 1, 3, 2)], blue)
box(-.513, 2.374, 1.205, 3.58, .053, .072, trim)
box(-.513, 2.405, 1.196, 3.567, .031, .037, "558bb6")
for y in (3.189, 3.902):
    rod((-2.273, y, .099), (-2.273, y, .438), .026, black)
box(-2.282, 3.574, .736, .176, 1.027, .839, trim)
for i in (-1, 1):
    x = -2.282+i*.092
    box(x, 3.657, .736, .018, .807, .794, red)
    box(x, 3.168, .736, .018, .137, .793, "284782")
    for word, w, h, y in (("MINI", .461, .127, 3.856), ("MARKET", .704, .121, 3.542),
                          ("OPEN", .503, .082, 3.173)):
        sign(word, x+i*.013, y, .736, w, h, white, i*pi/2)
save("Sar_Fascia")

# Stock seen through the glass. Leave the left aisle free to the back
# wall. The shelving and crates are representative of the photographs.
block(-2.256, 1.231, -.06, .124, -3.468, -.05, "b7ad9c")
block(-2.256, 1.231, 2.342, 2.494, -3.468, .02, trim)
for x in (-2.214, 1.158):
    box(x, 1.204, -1.783, .094, 2.487, 3.55, "b8ac9a")
box(-.492, 1.24, -3.381, 3.421, 2.447, .138, "ad9f8c")
colours = ("d98b42", "f7d297", "7caa8c", "dbc1a5", "566e91", "cd6652", "949346", "bd9671")
for i in range(5):
    y = .317+i*.361
    box(-.43, y, -3.117, 3.162, .045, .34, "988a79")
    box(-.43, y+.026, -2.937, 3.161, .036, .023, trim)
    box(-1.906, y, -1.934, .441, .049, 1.865, metal)
    for k in range(17):
        h = rng.uniform(.164, .277)
        box(-1.924+k*.183, y+h/2+.033, -3.091, .164, h, .173, rng.choice(colours))
    for k in range(10):
        box(-1.895, y+.141, -1.153-k*.181, .29, .21, .161, rng.choice(colours))
for i in range(3):
    y = .884+i*.359
    box(-.092, y, -1.345, 2.164, .047, .456, dark)
    box(-.092, y+.02, -1.103, 2.163, .048, .032, trim)
    for k in range(12):
        x = -1.062+k*.175
        h = rng.uniform(.132, .184)
        if i != 1:
            box(x, y+h/2+.04, -1.259, .158, h, .164, colours[(k//2+i)%8])
            box(x, y+h/2+.032, -1.17, .124, .052, .017, warm)
        else:
            turned(x, y+.036, -1.258, [(0, .069), (h, .069), (h+.044, .026),
                   (h+.093, .026)], colours[k//2], 7)
            box(x, y+.116, -1.198, .105, .078, .024, trim)
for i in range(3):
    x = -.789+i*.708
    box(x, .654, -.421, .644, .139, .438, "695643")
    for j in range(7):
        oval(x+(j%4-1.5)*.136, .741+(j//4)*.085, -.389-(j//4)*.076, .081, .091, .092,
             ("72a249", "d58131", "ad3532")[i], 7)
    for y in (.656, .719):
        box(x, y, -.198, .648, .041, .023, "ac8556")
for d in (-.738, -2.451):
    box(-.492, 2.31, d, 1.553, .06, .18, metal)
save("Sar_Stock")

for d in (-.738, -2.451):
    box(-.492, 2.27, d, 1.46, .022, .142, warm)
box(-.592, 1.785, -.09, .514, .197, .038, "311920")
sign("OPEN", -.592, 1.79, -.066, .394, .103, "fc7065")
save("Sar_Led")

for x in (-.612, .497):
    box(x, 1.438, -.015, 1.041, 1.529, .025, "8295a1")
for y, h in ((.5, .513), (1.526, 1.421)):
    box(door, y, -.13, .817, h, .025, "8396a3")
save("Sar_Screen")

# Small window stickers and the leaned ice cream board. The lettering
# on the two small posters is illustrative at pavement distance.
box(-.941, 1.404, .068, .348, .403, .021, white)
for i in range(2):
    for j in range(3):
        x, y = -1.048+j*.107, 1.315+i*.177
        disc(x, y, .082, .043, "b55c59")
        disc(x, y, .084, .032, trim)
        box(x, y, .087, .079, .008, .005, "b55c59", -.67)
disc(-.312, .881, .079, .156, red)
sign("Cola", -.31, .887, .083, .253, .061, white)
box(.868, 1.327, .068, .393, .517, .018, white)
box(.868, 1.327, .081, .373, .477, .013, "6488b1")
sign("LOTTO", .868, 1.355, .091, .31, .066, white)
for x in (board-.205, board+.205):
    rod((x, .051, .399), (x, 1.059, .162), .021, steel)
    rod((x, .051, .399), (x, .051, .126), .023, lead)
    rod((x, 1.059, .162), (x, .048, .126), .017, lead)


def panel(x, y, w, h, col, offset=0):
    add([(x+u, y+v, .418-.231*(y+v)+offset)
         for u, v in ((-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2))],
        [(0, 1, 2, 3)], col)


panel(board, .55, .407, 1, "503041")
panel(board, .984, .407, .018, warm, .008)
for i in (-1, 1):
    x = board+.098*i
    panel(x, .432, .028, .256, "dfa875", .009)
    panel(x, .591, .139, .302, "693c32" if i < 0 else "ccae8f", .016)
    for n in range(13):
        panel(x+rng.uniform(-.055, .056), rng.uniform(.455, .728), .019, .025, "bc8853", .024)
sign("IJS", board, .882, .253, .155, .065, warm)
save("Sar_Posters")

# The immediate joins. Number 11 turns back from the line of the shop
# and ends beside a timber double door. Number 9 has a narrow brick
# bay before the white upper storey steps out over the paving.
angle = -atan2(1.307, 7.225)
block(-7.339, -4.822, -.252, 7.336, -.24, .061, "ae6b51")
move(0, left, 0, -.019, angle)
block(right, 7.729, -.235, 6.647, -.13, .091, "905d4c")
save("Sar_Joins_Brick")


def frame(x, y, d, w, h, col):
    box(x, y, d, w+.164, h+.187, .094, reveal)
    box(x, y, d+.05, w+.049, h+.051, .067, dark)
    box(x, y, d+.084, w, h, .052, col)
    box(x, y-h/2-.064, d+.077, w+.229, .085, .234, sill)
    box(x, y, d+.113, w-.127, h-.14, .032, "56626d")


def fan(x, y, d, w, col):
    add([(x+w*cos(i*pi/20), y+.471*sin(i*pi/20), d) for i in range(21)], [tuple(range(21))], col)


# White render, pale green window surrounds and a lintel above each.
block(-4.825, 0, -.281, 7.007, -.208, .082, "e8e4da")
for y, h, d, col in ((.233, .702, .113, "cbcaba"), (2.96, .081, .101, trim),
                     (3.499, .094, .141, "c1beae"), (5.841, .057, .141, trim),
                     (6.615, .123, .178, "d7d0bc"), (6.959, .244, .42, white)):
    box(-2.409, y, d/2+.061, 4.837, h, d, col)
# A short slate slope joins the raised cornice to the old roof.
add([(x, y, d) for x in (-4.825, 0) for y, d in ((6.921, -.029), (7.752, -1.389))],
    [(0, 1, 3, 2)], "64676d")
for x in (-4.825, 0):
    add([(x, 6.916, -.028), (x, 7.752, -1.389), (x, 5.61, -1.389), (x, 5.61, -.028)],
        [(0, 1, 2, 3)], "beb7ab")
for x in (-3.217, -1.023):
    frame(x, 4.479, .134, 1.058, 1.6, white)
    for dx in (-.646, .646):
        box(x+dx, 4.532, .193, .097, 1.811, .11, "babfad")
        box(x+dx, 5.268, .247, .128, .18, .111, trim)
    box(x, 5.444, .192, 1.417, .124, .165, "adb39f")
    for dx in (-.163, .163):
        oval(x+dx, 5.537, .201, .23, .079, .062, "aab09b", 9)
    box(x, 5.458, .254, .162, .283, .13, reveal)
frame(-3.217, 1.679, .127, 1.323, 1.919, white)
box(-3.217, 2.094, .269, 1.31, .092, .035, white)
frame(-1.017, 1.452, .128, .916, 2.455, white)
box(-1.017, 1.159, .277, .803, 1.999, .066, white)
box(-1.017, 1.521, .311, .522, .918, .036, trim)
box(-1.017, 1.521, .333, .472, .872, .027, white)
box(-1.017, .884, .314, .365, .059, .037, metal)
oval(-1.017, 1.051, .364, .045, .045, .045, black, 8)
for y, w in ((6.63, .34), (7.252, .399)):
    box(-6.081, y, w/2, 2.531, .134, w, trim)
x = -6.052
box(x, 1.281, .11, 1.959, 2.754, .157, "573427")
fan(x, 2.64, .19, .983, brown)
fan(x, 2.62, .211, .882, "363138")
for dx in (-.477, .477):
    box(x+dx, 1.3, .219, .84, 2.318, .044, "714537")
    box(x+dx, 1.289, .248, .786, 2.212, .036, "603929")
box(x, 1.543, .247, .058, 3.06, .058, "4c2b26")
oval(x-.124, 1.312, .291, .041, .073, .038, "ad7c38", 7)
frame(x, 4.479, .128, 1.099, 1.394, "684333")
fan(x, 5.133, .246, .573, "66392d")
fan(x, 5.149, .263, .484, "65707b")
move(0, left, 0, -.019, angle)
save("Sar_South")

box(5.1, 6.701, .019, 5.251, .277, .489, dark)
box(3.296, 6.518, -1.199, 1.711, .203, 2.779, slate)
block(4.102, 7.73, 2.409, 7.963, -1.626, .637, "d7d7de")
box(5.92, 7.922, .409, 3.694, .087, .539, lead)
for x in (3.264, 4.267, 5.278, 6.298, 7.265):
    frame(x, 1.221, .138, .514, 2.044, "938c8a")
for x, d, y in ((3.264, .146, 4.059), (4.829, .689, 4.059), (4.829, .689, 6.561)):
    frame(x, y, d, .709, 2.06, metal)
    box(x, y-.803, d+.245, .966, .41, .033, "afb2b4")
    for dx in (-.483, .483):
        rod((x+dx, y-1.026, d+.263), (x+dx, y-.141, d+.263), .015, steel)
    for h in (.145, .317, .495):
        rod((x-.49, y-h, d+.266), (x+.49, y-h, d+.266), .021, steel)
for y in (4.351, 6.828):
    frame(6.513, y, .689, 1.398, 1.207, metal)
    box(6.869, y, .833, .056, 1.219, .046, steel)
save("Sar_North")

for x, y, d, w, h, colour in windows:
    box(x, y, d, w, h, .025, colour)
save("Sar_Glass")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Sar.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
