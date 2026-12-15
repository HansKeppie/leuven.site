"""FØMAR on the corner of Waversebaan and Wijngaardlaan, Heverlee.
blender -b --factory-startup --python cities/leuven/bake/fomar.py
"""
from math import atan, atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(253)
left, join, right = -3.003, 2.998, 8.869
slope, south = .08845, .04752
side, garage = -5.377, -12.715
lo, high, ridge = -.382, 6.147, 8.852
paint, ivory, sand = "e9e9eb", "f9f8ee", "d9ba74"
edge, coal, iron = "30353d", "22242b", "505059"
navy, copper = "202438", "d37a52"
zinc, stone, slate = "8c8886", "b3aca5", "565762"
tint, pane, film = "354253", "516477", "9fb3bb"
oak, walnut = "452925", "654235"


def grade(x, d):
    # The yard drops over half a metre towards Wijngaardlaan.
    return min(.156+.05156*x-.00005*d, .0089-.00139*x-.00884*d)


def plane(points, colour):
    add(points, [tuple(range(len(points)))], colour)


def block(a, b, low, top, start, stop, colour):
    box((a+b)/2, (low+top)/2, (start+stop)/2, b-a, top-low, stop-start, colour)


def along_side(start):
    # Local X goes from the shutter at the back to the white corner.
    # Shear with the footprint to keep the sill and garage wall aligned.
    for i in range(start, len(vertices)):
        d, neg, y = vertices[i]
        vertices[i] = (left+slope*d+neg, -d, y)


def along_house(start):
    for i in range(start, len(vertices)):
        u, v, y = vertices[i]
        vertices[i] = (u, v+south*(u-join), y)


def disc(x, y, d, radius, colour):
    plane([(x+radius*cos(i*pi/20), y+radius*sin(i*pi/20), d) for i in range(40)], colour)


def bar(x1, y1, x2, y2, d, width, colour):
    box((x1+x2)/2, (y1+y2)/2, d, hypot(x2-x1, y2-y1), width, .019, colour, atan2(y2-y1, x2-x1))


def wordmark(x, y, d, r):
    # The orange stroke through the O is separate from the font.
    disc(x, y, d, r, navy)
    sign("FOMAR", x, y, d+.007, 1.66*r, .347*r, copper)
    bar(x-.618*r, y-.203*r, x-.211*r, y+.227*r, d+.016, .039*r, copper)


def frame(x, a, b, d, w, col, t=.059):
    for u in (-w/2, w/2):
        box(x+u, (a+b)/2, d, t, b-a+t, .094, col)
    for y in (a, b):
        box(x, y, d, w, t, .082, col)


def contact_bands(x, y, d, w):
    # The printed film has two rows of small icons and white type.
    # Omit phone numbers and personal details.
    for row in (-1, 1):
        for col in (-1, 1):
            u, h = x+col*w*.228, y+row*.081
            disc(u-w*.17, h, d, .056, ivory)
            disc(u-w*.17, h, d+.002, .033, stone)
            for k in range(4):
                box(u+w*(k-1.6)*.077, h, d, .064*w, .019, .008, ivory)


# White painted brick and a recessed opening in each street wall.
# The lateral wall grows wider at the rear of the plot.
back = -10.214
block(left+.269, join, lo, high, back, -.327, paint)
for a, b in [(left, -2.539), (.756, 1.349), (2.213, join)]:
    block(a, b, lo, 2.68, -.327, 0, paint)
for a, b in [(left, -2.475), (2.253, join)]:
    block(a, b, 3.218, high, -.327, 0, paint)
block(left, join, 2.671, 3.266, -.336, .001, paint)
block(left, join, 5.604, high, -.338, .002, paint)
block(-2.539, .756, lo, .441, -.331, -.013, stone)
block(1.349, 2.213, lo, .097, -.334, -.017, stone)
start = len(vertices)
block(back, -.302, lo, high, -1.277, -.218, paint)
for a, b in [(back, -9.61), (-6.697, -6.224), (-4.105, -3.595), (-.423, -.23)]:
    block(a, b, lo, 2.612, -.287, 0, paint)
block(back, -.314, 2.613, 3.481, -.271, 0, paint)
block(-4.113, -.284, 3.465, high, -.284, 0, paint)
block(back, -9.578, 3.456, high, -.291, 0, paint)
block(-6.753, -6.317, 3.446, high, -.287, 0, paint)
block(back, -.318, 5.201, high, -.292, 0, paint)
block(back, -.291, lo, .189, -.32, -.003, "c4c0bc")
# Small flat-roofed extension and recessed garage shutter.
block(-14.972, back, lo, 3.341, -7.129, .023, paint)
for a, b in [(-14.972, -14.287), (-11.129, back)]:
    block(a, b, lo, 3.319, -.046, .544, paint)
block(-14.972, back, 2.735, 3.334, -.054, .544, paint)
along_side(start)
save("Fomar_Lime")


def gable(a, b, y, top, d, peak, end, skew, col):
    # Each roof runs parallel to the street, with the ridge between
    # the side gables. There is a separate setback at the narrow house.
    vertices3d = [(u+skew*v, h, v) for u, skew in ((a, skew), (b, 0))
                  for h, v in ((y, d), (top, peak), (y, end))]
    add(vertices3d, [(0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (0, 3, 4, 1), (1, 4, 5, 2)], col)


gable(left, join, high-.016, ridge, 0, -5.172, back, slope, paint)
# The ochre neighbour has its own bearing and leads back to a
# lower projecting wing behind the gate.
start = len(vertices)
block(join, right, -.323, 6.322, -7.919, -.173, sand)
block(join, right+.021, -.319, .517, -7.946, -.03, "928b81")
block(join, right+.032, .49, .531, -.181, .011, "bda776")
block(join, right, .543, .779, -.168, .003, sand)
block(join, right, 2.978, 3.866, -.184, .003, sand)
block(join, right, 5.676, 6.336, -.196, .003, sand)
for a, b in [(join, 3.314), (4.356, 5.145), (6.241, 7.106), (8.218, right)]:
    block(a, b, .537, 5.687, -.182, .007, sand)
gable(join, right, 6.311, 8.931, 0, -4.11, -7.923, 0, sand)
along_house(start)
block(2.518, 10.798, -.263, 3.726, -13.468, -8.077, "96765d")
block(2.554, 8.723, -.301, 5.571, -14.914, -7.851, sand)
save("Fomar_House")

# The dark roof on the corner overhangs its side gable.
def roof(a, b, eave, top, peak, end, skew, colour):
    for outer in (.265, end-.207):
        plane([(u+s*v, h, v) for u, s, h, v in (
            (a, skew, eave, outer), (b, 0, eave, outer), (b, 0, top, peak), (a, skew, top, peak)
        )][::1 if outer > peak else -1], colour)


roof(left-.282, join, high, ridge+.118, -5.172, back, slope, "47484c")
start = len(vertices)
roof(join, right+.14, 6.342, 9.024, -4.11, -7.923, 0, "615558")
along_house(start)
save("Fomar_Tile")

for y, d, w, h, col in [(6.029, .042, .441, .228, edge), (6.176, .226, .098, .093, iron)]:
    box(-.127, y, d, 6.287, h, w, col)
start = len(vertices)
for d in (.247, -10.396):
    bar(d, 6.112, -5.172, ridge+.024, .274, .187, edge)
    for k in range(1, 5):
        h = 6.112+(ridge-6.112)*k/5
        box(d+(-5.172-d)*k/5, h-.137, .119, .124, .169, .285, coal)
box(-12.595, 3.341, .342, 4.953, .182, .574, edge)
along_side(start)
block(-4.31, join, 3.264, 3.382, -15.113, back, slate)
start = len(vertices)
for h, w, colour in [(6.098, .281, "c5b9a2"), (6.215, .328, ivory), (6.324, .372, zinc)]:
    box(5.961, h, .065, 5.978, .116, w, colour)
along_house(start)
block(8.09, 10.919, 3.685, 3.806, -13.514, -8.017, zinc)
block(2.446, 8.822, 5.493, 5.683, -14.958, -7.878, slate)
rod((left-.665, ridge+.091, -5.172), (join, ridge+.091, -5.172), .099, coal)
rod((join, 8.99, -4.11), (right+.115, 8.99, -4.39), .103, "5a4944")
save("Fomar_Roof")

# Window glass. The office panes have a band of etched film at the
# bottom, with opaque dark panels below the windows on the upper floor.
box(-.891, 1.524, -.137, 3.343, 2.313, .031, tint)
box(1.781, 1.36, -.133, .892, 2.572, .044, "8699a4")
box(-.113, 4.397, -.114, 4.794, 2.493, .036, pane)
start = len(vertices)
for x, w in [(-8.144, 2.973), (-5.146, 2.179), (-2.016, 3.223)]:
    box(x, 1.35, -.119, w, 2.562, .029, "455465")
for x, w in [(-8.158, 2.891), (-5.207, 2.294)]:
    box(x, 4.312, -.121, w, 1.891, .041, pane)
box(-12.696, 2.499, .436, 3.224, .542, .036, tint)
along_side(start)
start = len(vertices)
for u in (3.832, 5.69, 7.656):
    box(u, 4.771, -.133, 1.171, 1.932, .03, "5f5557")
    box(u, 1.884, -.127, 1.179, 2.262, .032, "241d26")
along_house(start)
save("Fomar_Glass")

frame(-.891, .442, 2.61, -.061, 3.263, edge)
box(-.891, 1.526, -.063, .083, 2.18, .082, edge)
frame(-.113, 3.266, 5.558, -.065, 4.644, edge)
box(-.113, 3.784, -.063, 4.625, 1.011, .047, "44434b")
for u in (-1.597, 1.467):
    box(u, 4.437, -.048, .076, 2.256, .082, edge)
box(-.113, 3.239, .006, 4.825, .053, .199, zinc)
box(-.891, .431, -.019, 3.377, .061, .197, slate)
for u in (-1.696, -.071):
    box(u, .872, -.097, 1.557, .742, .022, film)
contact_bands(-.071, .908, -.079, 1.567)
wordmark(-.071, 1.881, -.079, .599)
save("Fomar_Window")

# The separate entrance numbered 199 has diagonal black lines in
# its glazing, a narrow pull and an intercom on the white pier.
frame(1.781, .132, 2.621, -.062, .826, edge)
for a, b, low, top in [(1.394, 2.17, .831, .471), (1.394, 2.17, 1.431, .396),
                       (1.394, 2.06, 1.832, 2.579), (1.511, 2.17, 2.579, 1.799)]:
    bar(a, low, b, top, -.076, .015, coal)
rod((1.443, .811, .074), (1.443, 1.542, .074), .018, zinc)
for y in (.882, 1.467):
    rod((1.443, y, -.074), (1.443, y, .074), .017, zinc)
box(1.039, 1.437, .039, .135, .227, .081, edge)
disc(1.039, 1.427, .084, .023, zinc)
sign("199", 1.039, 1.702, .019, .209, .123, edge)
box(2.681, 1.198, .111, .407, .46, .187, iron)
box(2.681, 1.303, .214, .347, .092, .019, zinc)
box(2.681, 1.313, .225, .215, .034, .013, coal)
box(2.663, 1.947, .018, .096, .138, .031, "c69036")
box(1.78, .074, -.021, .928, .109, .329, stone)
box(-2.741, .242, .153, .313, .43, .279, ivory)
box(-2.741, .039, .153, .348, .095, .294, zinc)
for x, col, r in [(2.886, zinc, .039), (3.003, "99654d", .047)]:
    rod((x, -.014, .091), (x, 6.046, .091), r, col, 10)
    for y in (.441, 2.931, 5.72):
        box(x, y, .063, 2.3*r, .041, .17, col)
save("Fomar_Door")

# Side gable above the parking area. Three narrow panes next to
# two larger ones. The lamp projects over a round dark sign.
start = len(vertices)
for a, b, count in [(-9.539, -6.79, 3), (-6.267, -4.156, 2)]:
    frame((a+b)/2, 3.497, 5.16, -.073, b-a, edge)
    box((a+b)/2, 3.473, .009, b-a+.123, .065, .18, zinc)
    for i in range(1, count):
        box(a+(b-a)*i/count, 4.326, -.053, .072, 1.649, .073, edge)
disc(-2.077, 4.312, .043, 1.048, edge)
wordmark(-2.077, 4.312, .056, 1.021)
rod((-2.077, 5.422, .023), (-2.077, 5.651, .432), .025, coal)
box(-2.077, 5.619, .455, .339, .057, .182, coal)
box(-2.077, 5.582, .455, .271, .028, .131, ivory)
frame(-2.001, .188, 2.554, -.054, 3.095, edge)
box(-2.765, 1.377, -.047, .078, 2.367, .083, edge)
for u, w in [(-3.166, .657), (-1.625, 2.191)]:
    box(u, .627, -.081, w, .781, .019, film)
contact_bands(-1.625, .664, -.053, 2.148)
sign("Brandcompartimentering, vochtbestrijding", -1.625, 1.844, -.063, 1.931, .079, ivory)
sign("en passieve brandbeveiliging", -1.625, 1.717, -.063, 1.311, .078, ivory)
frame(-8.157, .189, 2.553, -.053, 2.881, edge)
box(-8.923, 1.348, -.054, .081, 2.342, .078, edge)
box(-8.157, .617, -.066, 2.819, .828, .044, edge)
box(-7.851, 1.758, -.082, 2.057, 1.45, .023, "acb7bd")
along_side(start)
save("Fomar_Sign")

start = len(vertices)
frame(-5.174, .174, 2.552, -.047, 2.056, edge)
box(side, 1.364, -.043, 1.49, 2.308, .077, "36353f")
box(-4.614, 1.372, -.061, .111, 2.323, .108, coal)
box(-4.831, 1.102, .023, .074, .289, .065, iron)
box(-4.788, 1.141, .084, .127, .043, .071, zinc)
box(-5.224, 1.711, -.001, .082, .079, .042, coal)
box(-3.787, 1.151, .099, .34, .472, .164, zinc)
box(-3.787, 1.248, .189, .287, .031, .026, edge)
sign("2C", -3.787, 1.704, .031, .128, .087, edge)
# Dark landing with a small diamond-plate wedge at its right end.
block(-10.271, -4.069, -.42, .16, -.107, 1.357, "484546")
block(-6.191, -4.142, .152, .193, -.133, .217, zinc)
bottom = grade(left+slope*side-2.17, side)+.028
for x in (-5.619, -4.541):
    plane([(x, .167, 1.348), (x, bottom, 1.348), (x, bottom, 2.17)], zinc)
plane([(-5.619, .167, 1.348), (-5.619, bottom, 2.17), (-4.541, bottom, 2.17),
       (-4.541, .167, 1.348)], "bfc1c0")
for i in range(13):
    d = 1.375+.061*i
    box(-5.08, .17+(bottom-.167)*(d-1.348)/.822, d, 1.062, .009, .011, zinc)
along_side(start)
save("Fomar_Entry")

# Panelled garage door beyond the entrance. The four narrow top
# windows share the pitch of the flat roof above this low wing.
start = len(vertices)
frame(garage, .041, 2.71, .462, 3.061, edge)
for k in range(4):
    for i in range(3):
        box(garage+(i-1)*1.013, .316+k*.558, .399, 1.011, .551, .091, "41444d")
        box(garage+(i-1)*1.013, .316+k*.558, .461, .967, .509, .054, "555862")
for i in range(1, 4):
    box(-14.243+i*.767, 2.491, .48, .048, .42, .041, iron)
box(-12.71, 2.273, .478, 3.101, .044, .079, edge)
box(-12.71, .033, .314, 3.213, .269, .643, "84817d")
box(-12.733, 2.979, .616, .212, .117, .143, coal)
along_side(start)
save("Fomar_Garage")

# Distinct yellow house at 201. Three shallow arched upper openings
# above a timber door and two gridded, leaded windows.
start = len(vertices)
for i, u in enumerate((3.832, 5.69, 7.656)):
    for y, h, top in [(3.857, 5.31, 5.703), (.795, 2.213, 2.994)]:
        frame(u, .288 if not i and y < 1 else y, top, -.067, 1.033, oak)
        box(u, h, -.024, 1.037, .081, .085, oak)
        if i or y > 1:
            box(u, y, .025, 1.191, .058, .149, zinc)
        for k in range(12):
            a, b = -.576+k*.096, -.48+k*.096
            plane([(u+a, top+.04, .011), (u+a, top-.274*a*a, .011),
                   (u+b, top-.274*b*b, .011), (u+b, top+.04, .011)], sand)
    box(u, 4.603, -.044, .056, 1.436, .067, oak)
    for k in range(1, 7):
        box(u-.525+k*.15, 2.605, -.066, .009, .696, .011, zinc)
    box(u, 2.733, -.065, 1.001, .011, .009, zinc)
    if i:
        for k in range(1, 6):
            box(u-.518+k*.173, 1.503, -.07, .013, 1.383, .009, zinc)
        for k in range(1, 6):
            box(u, .812+k*.229, -.063, 1.006, .018, .013, zinc)
        for direction in (-1, 1):
            disc(u+direction*.108, 2.467, -.043, .115, "57726e")
            disc(u+direction*.108, 2.467, -.039, .1, "33323b")
        disc(u, 2.437, -.031, .057, "cf9d51")
        box(u, .242, -.024, .457, .199, .048, "51463d")
        for a in range(5):
            box(u-.159+.079*a, .247, .008, .015, .187, .024, zinc)
    else:
        box(u, 1.237, -.023, .997, 1.975, .084, oak)
        for h in (.641, 1.381):
            for dx in (-.211, .211):
                box(u+dx, h, .023, .372, .626, .034, walnut)
                box(u+dx, h, .048, .319, .562, .029, oak)
        for a, b, col in [(-.159, 1.92, "699278"), (.087, 1.978, "557292"), (.044, 1.874, "ae6b3f")]:
            disc(u+a, b, .044, .114, col)
        sign("201", u+.693, 1.737, .023, .152, .084, ivory)
        box(u, 1.022, .068, .387, .07, .051, "9e7956")
        turned(u, 1.391, .074, [(-.058, .048), (0, .076), (.061, .041)], "705747")
        box(u, .101, .154, 1.374, .278, .596, "87807a")
        box(u, .234, .031, 1.112, .073, .321, stone)
along_house(start)
box(8.887, 1.243, -2.251, .065, 2.472, 1.101, walnut)
box(8.935, 1.217, -2.251, .047, 2.213, .892, oak)
box(8.99, 1.162, -1.866, .091, .043, .137, zinc)
box(9.043, .043, -2.251, .474, .19, 1.149, stone)
box(8.887, 2.296, -4.441, .065, 1.028, 1.005, oak)
box(8.936, 2.296, -4.441, .042, .915, .917, tint)
save("Fomar_Neighbour")

# Herringbone pavers. Repeat horizontal and vertical rectangles
# on alternating diagonals and trim the pattern along both streets.
earth = ("887667", "916f5d", "946b55", "866757", "a08068", "917760")
for i in range(70):
    for j in range(99):
        horizontal = (i-j) % 4 == 0
        if not horizontal and (i-j) % 4 != 3:
            continue
        x, d = -13.173+i*.15, -14.978+j*.15
        a, b = x+(.298 if horizontal else .148), d+(.148 if horizontal else .298)
        a, b = min(a, -2.991+slope*d), min(b, -.064)
        if a <= x or b <= d or d-x > 12.209:
            continue
        plane([(u, grade(u, v)+.024, v) for u, v in ((x, d), (x, b), (a, b), (a, d))], rng.choice(earth))
for j in range(6):
    for i in range(49):
        u, d = -13.219+i*.531, -.058+j*.351
        if u < -12.56 and d > .157:
            continue
        plane([(x, grade(x, z)+.027, z) for x, z in
               [(u, d), (u, d+.345), (u+.525, d+.345), (u+.525, d)]],
              rng.choice(("958f87", "97918a", "a7a097", "a39b91")))
for i in range(21):
    u = -12.335+i*.703
    y = grade(u, 2.07)
    box(u, y+.014, 2.056, .697, .069, .177, "e3b646" if i % 2 else zinc)
for u in (.023, -1.139, -2.438, 4.092):
    box(u, grade(u, .297)+.029, .328, .501, .032, .449, "79746e")
    box(u, grade(u, .297)+.048, .328, .406, .007, .387, "4c433c")
save("Fomar_Footway")

# Chamfered pale wheel stops on the paving. They never cross the
# ramp or the narrow run of grey tiles along Waversebaan.
def stop(x, d, angle=0):
    start = len(vertices)
    for y, w, h in [(.071, .896, .134), (.148, .795, .064)]:
        box(0, y, 0, w, h, .244, "c4c0af")
    for u in (-.367, .367):
        box(u, .163, 0, .023, .043, .213, "a9a495")
    move(start, x, grade(x, d)+.019, d, angle)


for d in (-1.479, -3.86, -6.241, -8.622):
    stop(-7.136+slope*d, d, atan(slope)-pi/2)
for u in (-4.396, -6.591, -8.786):
    stop(u, -.298)
stop(-12.18, -1.22, .877)
for i in range(8):
    x = -13.46+i*1.301
    box(x, grade(x, -15)+.417, -15.21, .049, .863, .052, "374638")
for y in (.16, .423, .766):
    rod((-13.46, grade(-13.46, -15)+y, -15.21), (-4.346, grade(-4.346, -15)+y, -15.21), .014, "49563e")
# Low chain between two yellow markers on the Wijngaardlaan side.
for x, d in [(-12.873, -2.943), (-12.971, -10.543)]:
    turned(x, grade(x, d), d, [(0, .089), (.12, .04), (.502, .04), (.539, .057)], "f0b22b")
for i in range(40):
    def link(k):
        x, d = -12.873-.098*k/40, -2.943-.19*k
        return x, grade(x, d)+.494-.346*sin(k*pi/40), d
    rod(link(i), link(i+1), .013, ivory if i % 2 else "b53f38", 5)
save("Fomar_Parking")

# Yellow kerb runs past a double-faced pole. A no-entry disc faces
# across the junction and the street lamp sits clear of the house step.
for u, d, col in [(-10.89, .072, "be5729"), (-13.093, -1.947, iron)]:
    y = grade(u, d)
    rod((u, y, d), (u, y+2.911, d), .041, col)
    start = len(vertices)
    disc(0, 2.576, .047, .355, ivory)
    if d > 0:
        disc(0, 2.576, .052, .323, "b04439")
        disc(0, 2.576, .057, .239, "1b407d")
        bar(-.19, 2.766, .19, 2.386, .073, .061, "b04439")
        for s, z, colour in [(1, -.081, "ac3933"), (.716, -.088, ivory)]:
            plane([(a*s, 2.577+b*s, z) for a, b in [(-.429, -.27), (0, .42), (.429, -.27)]], colour)
        box(0, 2.505, -.096, .039, .284, .011, coal)
        box(-.07, 2.539, -.097, .127, .043, .012, coal)
    else:
        disc(0, 2.576, .058, .323, "bd342f")
        box(0, 2.576, .071, .521, .116, .012, ivory)
        box(0, 2.039, .057, .509, .316, .041, ivory)
        sign("UITGEZONDERD", 0, 2.114, .087, .451, .049, edge)
        for x in (-.092, .092):
            disc(x, 1.976, .081, .059, edge)
            disc(x, 1.976, .084, .048, ivory)
        bar(-.101, 1.981, .103, 1.989, .089, .014, edge)
    move(start, u, y, d, -pi/2 if d > 0 else -.311)
turned(8.688, -.055, .028, [(0, .102), (.641, .093), (1.141, .076), (6.974, .048)], "697268")
box(8.688, 6.911, .307, .269, .113, .651, iron)
box(8.688, 6.847, .391, .225, .029, .427, "ece7d7")
save("Fomar_Posts")

for k in range(13):
    x = 11.29+k*.46
    top = 2.445+rng.uniform(-.135, .162)
    box(x, top/2, -.882, .619, top+.286, 1.275, rng.choice(("475937", "485735", "374931")))
box(-8.713, .427, -15.701, 9.323, 1.791, .794, "405033")
save("Fomar_Privet")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Fomar.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
