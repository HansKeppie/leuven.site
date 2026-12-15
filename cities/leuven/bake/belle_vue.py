"""Belle-Vue Shop at Willem Coosemansstraat 1A, Kessel-Lo.
blender -b --factory-startup --python cities/leuven/bake/belle_vue.py
"""
from math import atan2, cos, sin, pi
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# Local X follows the row facing the square. The short diagonal with
# the shop name bridges that front and the Karel Schurmansstraat side.
left, turn, corner, right = -3.27, -1.94, 8.01, 9.88
door = (-2.605, -.735, -atan2(1.47, 1.33))
depth = 9.16
brick, clay = "996251", "875948"
chalk, ivory, warm, cream = "faf9f2", "deded7", "f9eebf", "dbd1bb"
black, iron, lead, pewter = "1b1d21", "373943", "606268", "adaeae"
grey, aluminium = "909494", "c6c7c3"
rng = Random(351)
stones = ("817f78", "8f8b81", "8c8883", "767570", "898984", "9a968c")
outline = [(turn, 0), (corner, 0), (right, -1.03), (right, -depth),
           (-3.33, -depth), (left, -1.47)]


def block(a, b, low, high, back, front, colour):
    box((a+b)/2, (low+high)/2, (back+front)/2, b-a, high-low, front-back, colour)


def shell(base, top, ledge, colour):
    pts = [(x+(-1 if x < 0 else 1)*ledge, y, d+(-1 if d < -8 else 1)*ledge)
           for y in (base, top) for x, d in outline]
    # Convex chamfered footprint. Cap both faces under the projecting ledge.
    add(pts, [(i, (i+1) % 6, 6+(i+1) % 6, i+6) for i in range(6)] +
        [(5, 4, 3, 2, 1, 0), (6, 7, 8, 9, 10, 11)], colour)


def disc(x, y, d, radius, colour):
    add([(x+radius*cos(i*pi/16), y+radius*sin(i*pi/16), d) for i in range(32)],
        [tuple(range(32))], colour)


def plate(x, y, d, w, text):
    box(x, y, d, w, .278, .059, "31669c")
    box(x, y, d+.036, w-.046, .232, .019, ivory)
    box(x, y, d+.051, w-.064, .213, .017, "3867a0")
    sign(text, x+.024, y+.02, d+.065, w-.183, .092, chalk)
    box(x-w/2+.065, y+.048, d+.064, .038, .061, .008, "cd5254")


shell(-.288, 9.201, 0, brick)
save("BelleVue_Brick")
shell(9.178, 9.307, .194, "b9ac92")
shell(9.304, 9.427, .242, "899286")
shell(9.414, 9.493, .216, lead)
shell(9.479, 9.516, -.02, "666261")
for x in (left+.179, right-.177):
    box(x, 9.112, -5.33, .239, .161, 7.805, "c1b6a2")
for y in (3.668, 3.713):
    rod((turn-.02, y, .052), (corner, y, .052), .019, iron)
    rod((left-.076, y, -9.141), (left-.04, y, -1.472), .019, iron)
    rod((left-.047, y, -1.478), (turn-.02, y, .052), .019, iron)
save("BelleVue_Roof")


# Broken horizontal courses of bluestone, shared by the plinth,
# corners and inset panels between the upper window groups.
def masonry(a, b, low, high, d, rows, width):
    block(a, b, low, high, d-.063, d-.013, "595a55")
    step = (high-low)/rows
    for i in range(rows):
        x = a
        while x < b-.031:
            end = min(b, x+width*rng.uniform(.702, 1.314))
            if b-end < width*.29:
                end = b
            block(x+.007, end-.007, low+step*i+.007, low+step*(i+1)-.007,
                  d-.017, d+rng.uniform(.004, .022), rng.choice(stones))
            x = end


masonry(turn, corner, -.126, .549, .056, 1, .61)
masonry(turn, -1.102, .535, 2.67, .064, 3, .81)
masonry(5.821, 7.896, .439, 2.656, .063, 4, 1.91)
for y in (4.064, 6.888):
    masonry(.86, 2.247, y, y+1.414, .08, 4, .493)
    masonry(5.647, 7.607, y-.251, y+1.435, .062, 3, .597)
    first = len(vertices)
    masonry(-.963, .963, -.13, 1.799, .056, 5, .496)
    move(first, door[0], y-.199, door[1], door[2])
    first = len(vertices)
    masonry(-5.90, -4.439, y, y+1.414, .067, 4, .467)
    move(first, -3.335, 0, 0, -pi/2)
first = len(vertices)
masonry(-9.1, -1.443, -.165, .512, .066, 1, .557)
masonry(-2.163, -1.443, .501, 2.588, .066, 3, .731)
move(first, -3.335, 0, 0, -pi/2)
first = len(vertices)
masonry(-1.029, 1.026, -.158, .551, .062, 1, .58)
move(first, 8.945, 0, -.515, atan2(1.03, 1.87))
save("BelleVue_Stone")

# The shop and the upper flats wrap around the corner as one building.
# Mirror the off-centre casements on the two long faces.
def casement(x, y, w, h, count, d=.081):
    box(x, y, d-.034, w+.156, h+.152, .097, cream)
    box(x, y, d+.017, w+.076, h+.093, .081, lead)
    box(x, y, d+.058, w, h, .069, ivory)
    box(x, y-h/2-.05, d+.073, w+.215, .072, .186, iron)
    box(x, y-h/2-.015, d+.098, w+.136, .036, .153, grey)
    for i in range(count+1):
        box(x+(i-count/2)*(w-.044)/count, y, d+.141, .053, h, .054, chalk)


def panes(x, y, w, h, count, d=.081):
    span = (w-.042)/count
    for i in range(count):
        colour = ("777980", "5b636f", "aaa9ae", "616675", "a6a7ab")[rng.randrange(5)]
        box(x+(i-(count-1)/2)*span, y, d+.111, span-.042, h-.108, .034, colour)


def all_windows(make):
    for y in (4.785, 7.608):
        make(-.273, y, 2.134, 1.293, 3)
        make(3.43, y, 2.253, 1.293, 3)
        make(6.626, y-.13, 1.638, 1.538, 2, .127)
        first = len(vertices)
        make(-7.215, y, 2.347, 1.293, 3)
        make(-3.188, y, 2.236, 1.293, 3)
        move(first, -3.339, 0, 0, -pi/2)
        first = len(vertices)
        make(0, -.002, 1.352, 1.617, 2, .127)
        move(first, door[0], y-.11, door[1], door[2])
        first = len(vertices)
        make(0, y-.21, 1.286, 1.541, 2)
        make(2.612, y-.164, 2.198, 1.426, 2)
        move(first, right, 0, -3.341, pi/2)
        first = len(vertices)
        make(1.24, y, 2.19, 1.296, 3)
        make(5.12, y, 2.281, 1.296, 3)
        make(8.57, y, 1.763, 1.31, 2)
        move(first, 7.59, 0, -depth, pi)


all_windows(casement)
save("BelleVue_Frames")
all_windows(panes)
save("BelleVue_Glass")

# The 27 August 2025 images show all three white and grey shutters
# down. The door occupies the chamfer, with its narrow uprights in
# front of the adjacent display frames.
def roller(x, base, width, top, colour):
    h = top-base
    box(x, base+h/2, .091, width+.117, h+.036, .153, lead)
    for dx in (-width/2, width/2):
        box(x+dx, base+h/2, .148, .076, h, .173, aluminium)
        box(x+dx, base+h/2, .237, .068, h, .019, chalk)
    n = round(h/.061)
    for k in range(n):
        y = base+h*(k+.5)/n
        box(x, y, .177, width-.056, h/n-.003, .061, colour)
        box(x, y+h*.41/n, .211, width-.073, .006, .012, aluminium)
    box(x, base+.042, .209, width-.035, .066, .056, grey)
    box(x, top+.067, .198, width+.224, .226, .321, ivory)
    box(x, top-.032, .251, width+.173, .038, .209, pewter)
    box(x, base-.025, .134, width+.198, .082, .339, iron)


roller(.229, .029, 2.567, 2.419, "d3d4d7")
box(.253, .009, .449, 2.728, .046, .331, grey)
box(.24, .038, .448, 1.503, .024, .226, lead)
for k in range(13):
    box(-.467+.118*k, .054, .451, .032, .009, .199, black)
# A shallow blind with pale green bands in the next bay.
box(3.783, 1.757, .061, 2.432, 1.724, .135, cream)
box(3.783, 1.757, .127, 2.297, 1.571, .087, iron)
for i in range(4):
    box(3.783, 1.196+i*.374, .172, 2.193, .363, .034, ("b9bdac", "dee1c4", "879888", "c6c8b3")[i])
for dx in (-.433, .466):
    box(3.783+dx, 1.757, .211, .059, 1.507, .041, "b69f55")
box(3.783, .924, .183, 2.418, .089, .287, grey)
box(1.575, 2.749, .216, 6.928, .195, .203, ivory)
rod((turn+.002, 2.78, .275), (5.038, 2.78, .275), .083, chalk)
for x in (-1.116, 1.902):
    box(x, 2.514, .091, .184, .108, .144, black)
    rod((x, 2.668, .146), (x, 2.541, .159), .024, iron)
save("BelleVue_Front")

# The separate gate at 1A sits behind the metal grille.
box(6.787, 1.267, .104, 1.318, 2.628, .161, black)
box(6.786, 1.35, .19, 1.159, 2.306, .031, "394143")
for i in range(12):
    box(6.268+.095*i, 1.418, .224, .022, 2.133, .049, black)
for y in (.238, 1.194, 2.481):
    box(6.786, y, .231, 1.207, .062, .05, black)
box(7.46, 1.229, .234, .076, .111, .028, "ceb180")
box(7.717, 1.412, .135, .111, .197, .075, ivory)
box(7.717, 1.438, .182, .048, .068, .02, lead)
sign("1 A", 7.676, 1.745, .147, .226, .133, black)
box(6.786, .071, .298, 1.411, .089, .277, lead)
box(5.489, 1.872, .088, .473, .197, .053, chalk)
for i in range(2):
    box(5.49, 1.896-.068*i, .118, .304+.083*i, .017, .011, iron)
save("BelleVue_Gate")

# The return to Karel Schurmansstraat. Two dark side doors, a pale
# utility cabinet and a leftover yellow arrow strip above the roller.
first = len(vertices)
roller(-4.207, .021, 3.357, 2.379, "b2b4bb")
box(-7.829, 1.262, .142, 2.098, 2.612, .108, "24242a")
for x in (-8.333, -7.326):
    box(x, 1.246, .197, .968, 2.471, .075, "38363c")
    box(x, 2.463, .234, .927, .072, .023, cream)
box(-7.804, 1.16, .251, .158, .036, .051, lead)
box(-7.821, .031, .253, 2.148, .096, .294, iron)
box(-4.144, 2.878, .208, 5.341, .207, .207, grey)
box(-4.144, 2.878, .317, 5.247, .148, .022, "e3c330")
for k in range(20):
    for a in (-1, 1):
        box(-6.573+k*.249, 2.878+a*.024, .333, .082, .023, .009, lead, a*.54)
for x in (-6.108, -3.067):
    rod((x, 3.111, .071), (x, 3.142, .533), .016, black)
    box(x, 3.122, .519, .238, .127, .116, lead)
plate(-2.272, 3.291, .091, 1.506, "Karel Schurmansstraat")
move(first, -3.329, 0, 0, -pi/2)
box(-3.523, .328, -6.367, .334, .863, .596, grey)
box(-3.694, .402, -6.367, .034, .648, .524, ivory)
box(-3.541, .762, -6.367, .372, .056, .629, lead)
save("BelleVue_Return")

first = len(vertices)
block(-.986, .986, -.104, 2.794, -.066, .102, "353544")
for x in (-.734, .741):
    box(x, 1.359, .109, .436, 2.747, .037, "444454")
roller(.031, .059, 1.091, 2.463, "ededea")
box(.03, .028, .247, 1.379, .086, .358, lead)
box(-.947, 1.384, .149, .063, 2.826, .052, "252534")
box(.712, 1.274, .148, .097, .069, .019, chalk)
sign("2", .712, 1.275, .162, .027, .046, iron)
box(0, 2.779, .198, 2.004, .069, .252, cream)
box(0, 3.229, .098, 1.944, .703, .112, "262433")
box(0, 3.228, .161, 1.886, .664, .033, "1a1928")
move(first, door[0], 0, door[1], door[2])
save("BelleVue_Door")

# Draw the script in the plane of the black sign. Each centre line
# follows a pen stroke. Round the corners and vary the downstroke width.
letters = {
    'B': (1.24, [
        [(.334, .964), (.143, .295), (.04, .113), (-.062, .093)],
        [(-.117, .699), (-.083, .937), (.342, 1.063), (.824, .98), (.757, .721), (.4, .534),
         (.239, .582), (.638, .613), (.876, .41), (.647, .075), (.246, -.039), (-.062, .069), (.047, .217)],
    ]),
    'e': (.59, [[(0, .057), (.297, .279), (.354, .481), (.184, .547), (-.056, .305), (.015, .034),
                 (.239, -.006), (.539, .198)]]),
    'l': (.407, [[(-.084, .116), (.23, .705), (.227, 1.013), (.052, .847), (-.048, .331),
                  (.006, .014), (.172, .002), (.372, .228)]]),
    '-': (.608, [[(.041, .373), (.421, .373)]]),
    'V': (1.078, [[(-.051, .629), (-.154, .87), (.191, 1.028), (.396, 1.026), (.237, .61),
                   (.124, -.067), (.269, -.057), (.846, .669), (.846, .937), (.723, 1.09),
                   (.504, .853), (.566, .446), (.954, .159)]]),
    'u': (.678, [[(-.086, .382), (.042, .559), (-.072, .051), (.054, -.039), (.363, .187), (.437, .596),
                  (.285, .061), (.428, -.01), (.658, .257)]]),
    'S': (1.043, [[(.591, .683), (.84, .871), (.554, 1.07), (.036, .964), (-.061, .7), (.612, .398),
                   (.76, .115), (.364, -.048), (-.058, .042), (.034, .301), (.289, .286)]]),
    'h': (.685, [[(-.058, .053), (.074, .925), (.253, 1.049), (.113, .568), (-.032, .027),
                  (.247, .536), (.474, .584), (.313, .021), (.446, .004), (.631, .251)]]),
    'o': (.666, [[(.213, .554), (-.008, .409), (-.037, .098), (.113, -.074), (.402, .119),
                  (.431, .486), (.212, .583), (.261, .305), (.627, .353)]]),
    'p': (.644, [[(-.061, .398), (.093, .601), (.01, -.439), (-.055, -.434), (.092, .341),
                  (.357, .587), (.536, .493), (.375, .067), (.094, -.033), (.052, .103)]]),
}
name = "Belle-Vue Shop"
advance = sum(letters[ch][0] if ch != ' ' else .386 for ch in name)
x = -advance/2+.121
for ch in name:
    if ch == ' ':
        x += .386
        continue
    width, strokes = letters[ch]
    for line in strokes:
        for i in range(2):
            line = [line[0]] + [(.25*a+.75*c, .25*b+.75*d) for p, q in zip(line, line[1:])
                                for (a, b), (c, d) in ((q, p), (p, q))] + [line[-1]]
        strip = []
        for i, (u, v) in enumerate(line):
            a, b = line[max(i-1, 0)]
            c, d = line[min(i+1, len(line)-1)]
            dx, dy = c-a+.286*(d-b), d-b
            norm = max(.001, (dx*dx+dy*dy)**.5)
            r = (.041+.027*abs(dy)/norm)/norm
            for t in (1, -1):
                strip.append(((x+u+.286*v+t*r*dy)*1.667/advance, 3.157+.211*(v-t*r*dx), .19))
        add(strip, [(i, i+1, i+3, i+2) for i in range(0, len(strip)-2, 2)], chalk)
    x += width
move(0, door[0], 0, door[1], door[2])
save("BelleVue_Lettering")

# Kerb light, street nameplate and the wall-mounted no-parking sign.
pole = 5.518
turned(pole, 0, 2.273, [(-.196, .097), (.241, .103), (1.839, .073),
       (2.062, .064), (3.716, .052), (3.744, .126)], "464955")
for a in (0, 2*pi/3, 4*pi/3):
    rod((pole, 3.711, 2.273), (pole+.268*cos(a), 4.227, 2.273+.268*sin(a)), .016, grey)
turned(pole, 4.195, 2.273, [(0, .345), (.067, .363), (.121, .267), (.154, .086)], pewter, 18)
plate(pole, 2.631, 2.37, 1.751, "Willem Coosemansstraat")
first = len(vertices)
rod((0, 3.145, .046), (0, 3.145, .459), .023, lead)
disc(0, 3.144, .461, .297, "b13837")
disc(0, 3.144, .472, .245, "2f5596")
box(0, 3.144, .48, .518, .045, .018, "b13837", -.785)
move(first, 8.407, 0, -.214, atan2(1.03, 1.87))
save("BelleVue_Lamp")
turned(pole, 4.161, 2.273, [(0, .205), (.045, .321)], warm, 20)
save("BelleVue_Led")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/BelleVue.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
