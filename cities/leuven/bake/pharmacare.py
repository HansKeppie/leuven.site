"""Termerestraat 2D in Winksele. The shop is entered from the south.
blender -b --factory-startup --python cities/leuven/bake/pharmacare.py
"""
from math import cos, sin, pi
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, turned, vertices, faces

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(340)
north, south, depth = -4.24, 9.277, 14.234
glass, end = -1.065, 6.947
front, back, door = -.307, -3.231, 7.397
lintel, canopy, high = 3.481, 4.458, 6.984
coal, black, iron = "1b1b20", "101215", "393837"
red, dark, clay = "954e3b", "6e392f", "985643"
silver, chalk, warm = "a39b95", "e6e5e0", "fff2c4"
stone, zinc, lead = "b9aca1", "686663", "494544"
greens = "13ce7e", "30ed94", "27e489"


def block(a, b, low, top, start, stop, colour):
    box((a+b)/2, (low+top)/2, (start+stop)/2, b-a, top-low, stop-start, colour)


def grade(x, d):
    # About a metre of fall across the building, with a steeper
    # crossfall at the back of the drive under the cantilever.
    street = min(.0175+.07963*x-.01757*d, .4302+.0376*x-.03403*d)
    return max(street, -.105+.07155*x-.03576*d)


def face(points, colour):
    add(points, [tuple(range(len(points)))], colour)


# Six glazed panels alternate with four opaque screens.
# The opening along the right return is a 1.88 m deep covered porch.
block(glass, door-.327, -.802, lintel, -depth, -1.223, dark)
block(end, door-.367, -.342, lintel, -1.274, 0, red)
block(door-.371, south, -.323, lintel, front, 0, red)
block(door-.339, south, -.411, canopy-.187, -depth, back, red)
block(glass, south, lintel, canopy, -depth, 0, red)
block(north, glass, -.59, canopy-.24, -depth, -6.86, clay)
block(glass, glass+.376, -.397, lintel, -7, -1.283, clay)
# The residential storey steps up to the face of the glass on the
# left, then recedes around a white-headed slit in the brickwork.
block(north, 3.666, lintel, high, -11.42, 0, clay)
block(3.63, south, canopy-.211, high-.197, -12.405, -2.482, red)
block(north+.868, 3.708, canopy-.265, high, -12.405, -11.413, red)
block(door-.316, south, lintel, high-.212, back, -2.483, red)
# The slim brick pier between the door and the glazing runs right
# through the return. The glass behind it is set back from the road.
block(door-.345, door-.252, .517, lintel, back, front, dark)
block(glass, end, -.36, .741, -1.306, -.047, red)
block(glass, glass+.092, .722, lintel, -1.355, -1.217, red)
block(end-.018, end+.11, .662, lintel, -1.347, -.029, red)
block(-6.834, glass, -.797, .38, -.141, .074, clay)
block(-7.892, north, -.676, .484, -6.989, -6.781, clay)
save("Pharmacare_Brick")

# Very flat dark metal caps, including the third, lower roof
# visible from above the domestic side of the property.
for a, b, level, rear, face_d in [
        (north, 3.678, high, -11.432, .004),
        (north+.843, 3.71, high, -12.428, -11.432),
        (3.667, south, high-.2, -12.42, -2.47),
        (3.671, south, canopy, -2.465, .016),
        (north, south, canopy, -depth, -12.403),
        (north, north+.875, canopy-.235, -12.454, -11.41)]:
    block(a-.019, b+.02, level-.024, level+.051, rear-.019, face_d+.022, lead)
    block(a+.06, b-.061, level+.05, level+.066, rear+.063, face_d-.061, "797571")
    for x in (a, b):
        block(x-.029, x+.029, level+.048, level+.116, rear-.034, face_d+.026, iron)
    for d in (rear, face_d):
        block(a-.022, b+.021, level+.049, level+.116, d-.029, d+.029, iron)
block(north-.019, glass+.012, lintel-.126, lintel+.006, -6.854, .024, stone)
for i in range(13):
    d = -.278-i*.532
    block(north+.014, glass-.013, lintel-.132, lintel-.12, d-.248, d+.248, "bfb9ae")
    if i % 4 == 2:
        box(-2.436, lintel-.142, d, .146, .031, .144, warm)
block(-6.89, glass+.004, .379, .447, -.155, .093, lead)
block(-7.905, north+.042, .474, .533, -7.009, -6.768, lead)
save("Pharmacare_Roof")


# Recessed dark frames with white brow panels on the private storey.
def fixed(x, y, d, w, h, count, angle=0):
    first = len(vertices)
    box(0, 0, .018, w+.094, h+.085, .064, black)
    box(0, 0, .035, w-.034, h-.057, .059, iron)
    for i in range(count):
        u = (i-(count-1)/2)*(w-.07)/count
        box(u, 0, .074, (w-.074)/count-.057, h-.164, .059,
            rng.choice(("313c44", "64727a", "3e484f", "454c50")))
    move(first, x, y, d, angle)


for d, w in [(-1.449, .837), (-4.265, .497), (-4.971, .412), (-6.955, .838)]:
    fixed(north-.015, 5.076, d, w, 2.299, 1, -pi/2)
for d, length in ((-2.745, 3.586), (-6.338, 3.611)):
    box(north-.058, 6.606, d, .082, .659, length, chalk)
fixed(3.686, 5.488, -1.419, 2.033, 1.864, 2, pi/2)
box(3.741, 6.69, -1.419, .096, .549, 2.174, chalk)
fixed(north+.002, 2.149, -8.621, 3.257, 2.898, 3, -pi/2)
fixed(south+.015, 2.151, -8.092, .856, 2.604, 1, pi/2)
# In the rear garden the long glass wall runs beneath a shorter
# white-headed window group. Keep the corner on the east solid.
fixed(3.839, 2.597, -depth-.009, 10.214, 2.987, 4, pi)
for x, w, n in [(6.442, 3.536, 3), (3.933, .687, 1), (.063, .652, 1)]:
    fixed(x, 5.473, -12.417, w, 1.772, n, pi)
    box(x, 6.721, -12.485, w+.109, .627, .087, chalk)
save("Pharmacare_Glass")

# Separate downhill drive to the left of the shop. The underside of
# the cantilever is high enough to pass beneath on the way to the house.
fixed(-2.596, 1.515, -6.841, 3.007, 2.938, 3)
fixed(glass-.013, 1.506, -5.601, 1.384, 2.775, 1, -pi/2)
box(glass-.121, 1.529, -5.907, .112, 1.162, .064, zinc)
box(glass-.053, 1.444, -4.584, .084, .31, .178, iron)
box(glass-.108, 1.418, -4.584, .054, .091, .093, silver)
save("Pharmacare_House")

# The street face alternates dark screens with reflective panes.
# Small returns at the left corner look through the first shelves.
span = (end-glass)/10
block(glass, end, .706, .811, -.329, .042, iron)
block(glass, end, 3.374, lintel, -.386, .031, black)
for i in range(11):
    x = glass+i*span
    box(x, 2.095, .002, .069, 2.634, .119, coal)
    if i in (2, 3, 4, 6):
        block(x+.013, x+span-.012, .79, 3.418, -.123, -.027, "30313a")
        block(x+.055, x+span-.051, .797, 3.412, -.041, -.012, "55565c")
for d in (-1.245, -.574):
    box(glass, 2.088, d, .092, 2.642, .054, black)
for y in (.771, 3.423):
    box(glass, y, -.641, .126, .087, 1.313, black)
block(glass-.027, end+.023, .667, .708, -.066, .118, zinc)
save("Pharmacare_Frames")

for i in (0, 1, 5, 7, 8, 9):
    x = glass+(i+.5)*span
    box(x, 2.118, -.652, span-.074, 2.66, .186, "37404c")
    for j in range(5):
        h = 1.002+j*.421
        box(x, h, -.425, span-.061, .041, .174, "877966")
        for k in range(4):
            tone = rng.choice(("d4cbb9", "8ca0a3", "b6bdcc", "968e76", "aca290"))
            u = x+(k-1.5)*.167
            box(u, h+.161, -.413, .113, .271, .128, tone)
            box(u, h+.218, -.336, .109, .032, .021, "d2ceb4")
    box(x, 3.247, -.272, .491, .029, .091, warm)
save("Pharmacare_Stock")
for i in (0, 1, 5, 7, 8, 9):
    x = glass+(i+.5)*span
    box(x, 2.087, -.038, span-.031, 2.662, .04, "9aa9b9")
box(glass+.031, 2.097, -.651, .064, 2.638, 1.226, "474d50")
save("Pharmacare_Screen")

# Black raised letters with separate returns. There is no fascia that
# crosses the glass, nor a tenant name below the cantilever.
for i, glyph in enumerate("APOTHEEK"):
    x = 4.158+i*.646
    first = len(faces)
    sign(glyph, x, 3.981, .109, .418 if glyph in "AO" else .359, .389, coal)
    edges = set()
    for poly in faces[first:]:
        for a, b in zip(poly, poly[1:]+poly[:1]):
            if (b, a) in edges:
                edges.remove((b, a))
            else:
                edges.add((a, b))
    for a, b in sorted(edges):
        u, _, y = vertices[a]
        v, _, z = vertices[b]
        face([(u, y, .109), (v, z, .109), (v, z, .026), (u, y, .026)], black)
    box(x, 3.961, .023, .054, .05, .047, iron)
save("Pharmacare_Sign")

# The cross projects from the upper left corner. Its narrow edge and
# low metal bracket are visible when looking straight up the drive.
box(-4.097, 6.359, .116, .203, .355, .24, black)
box(-4.097, 6.359, .246, .087, .094, .335, coal)
box(-4.097, 6.359, .881, .125, 1.144, .414, "089552")
box(-4.097, 6.359, .881, .128, .416, 1.144, "10a75d")
save("Pharmacare_Cross")
for side in (-1, 1):
    for i in range(-4, 5):
        for j in range(-4, 5):
            if min(abs(i), abs(j)) > 1:
                continue
            box(-4.097+side*.069, 6.359+i*.123, .881+j*.123, .018, .117, .117, rng.choice(greens))
save("Pharmacare_Led")

# Look into the recessed pharmacy entrance from the right-hand path.
# Frame sizes, front notices and automatic door details are estimates.
box(8.367, 3.489, -1.769, 1.913, .133, 2.908, stone)
box(8.297, 3.406, -1.769, .157, .046, .806, warm)
first = len(vertices)
block(-1.424, 1.424, .653, 3.35, -.273, -.118, "172228")
for u in (-1.409, -.739, .739, 1.409):
    box(u, 2.007, .01, .071, 2.64, .117, black)
for y in (.774, 3.12, 3.295):
    box(0, y, .036, 2.787, .099, .173, coal)
for u in (-1.067, 1.067):
    box(u, 1.943, -.024, .592, 2.252, .063, "394143")
for u in (-.351, .351):
    box(u, 1.922, .002, .657, 2.269, .067, "344144")
    box(u, 1.411, .044, .661, .102, .017, "9aabb0")
    box(u, .805, .038, .663, .126, .088, iron)
box(0, 1.924, .047, .054, 2.307, .082, black)
box(0, 3.19, .136, .323, .116, .116, iron)
box(0, 3.162, .204, .087, .048, .042, "001913")
box(.992, 1.981, .025, .391, .518, .046, "c4c6be")
for i in range(5):
    box(.989, 2.132-.065*i, .066, .194 if i else .268, .029, .011, zinc)
for u in (-.322, .322):
    box(u, 1.723, .064, .188, .061, .013, "b5ccc1")
    box(u, 1.723, .065, .061, .186, .01, "b5ccc1")
box(-1.096, 1.904, .022, .393, .733, .053, "9dbca9")
box(-1.098, 2.026, .058, .216, .071, .047, "738f80")
box(-1.098, 2.026, .059, .071, .219, .046, "738f80")
box(0, .705, .055, 2.697, .086, .275, iron)
move(first, door, 0, (front+back)/2, pi/2)
save("Pharmacare_Door")

# Forecourt and burnt red path. Drape every strip on both faces of
# the road slope so the incline does not swallow the uphill pavers.
def pad(a, b, near, far, colour, lift=.028):
    face([(x, grade(x, d)+lift, d) for x, d in
          ((a, near), (a, far), (b, far), (b, near))], colour)


def area(a, b, near, far, colour, lift=.028):
    x = a
    while x < b-.001:
        d = near
        while d < far-.001:
            pad(x, min(x+1.092, b), d, min(d+1.127, far), colour, lift)
            d += 1.127
        x += 1.092


def paving(a, b, near, far, colours, w, h):
    area(a, b, near, far, "71625d", .021)
    for i in range(round((far-near)/h)):
        x = a
        d = near+i*h
        while x < b-.011:
            y = min(x+(.5*w if i % 2 and x == a else w), b)
            if y-x > .012:
                pad(x+.005, y-.005, d+.005, d+h-.005, rng.choice(colours), .037)
            x = y


area(-1.156, south, .355, 6.876, "52565d")
area(-1.165, south, 0, .35, "726454", .022)
area(-1.175, south, .34, .403, "bfb9ab", .046)
area(-5.537, -1.156, .083, 6.876, "7f8b50")
area(-7.529, -5.537, .083, 6.876, "82705b")
area(-8.57, glass, -6.822, 0, "484b50")
for x in (-1.133, 1.431, 3.995, 6.559, 9.123):
    for j in range(5):
        d = 1.285+j*1.14
        s = .049 if j < 4 else .081
        pad(x-s, x+s, d-s, d+s, "e6dcc4" if j < 4 else "f5cf6e", .052)
for x, d in ((3.928, 2.757), (-3.384, 5.184)):
    pad(x-.328, x+.328, d-.328, d+.328, "514c47", .055)
    pad(x-.282, x+.282, d-.282, d+.282, "765c4f", .064)
    for j in range(-4, 5):
        a = x+j*.057
        pad(a-.009, a+.009, d-.274, d+.274, iron, .07)
pavers = ("866363", "796265", "8f6961", "786063", "855f5a")
paving(9.262, 11.298, -5.16, 6.876, pavers, .274, .137)
paving(7.357, 9.297, -3.231, -.307, pavers, .272, .133)
paving(-7.514, 11.312, 6.866, 8.332, ("c78675", "bf8578", "b67c74"), .409, .209)
area(-7.516, 11.313, 8.326, 8.488, "c4c0af", .033)
save("Pharmacare_Forecourt")

# Thin retaining course at the lower end of the forecourt.
for i in range(10):
    a = glass-.066+i*1.019
    b = a+1.017
    lo = min(grade(a, .12), grade(b, .12))
    if lo < .561:
        block(a, b, lo-.186, .616, .198, .342, stone)
for i in range(36):
    x = rng.uniform(glass+.029, end-.016)
    y = max(.561, grade(x, .16))
    box(x, y+.059, .143, .035, .126, .024, "919053", rng.uniform(-.635, .747))
for x in (-4.431, -3.739, -3.047, -2.355, -1.663):
    for d in (3.238, 3.659):
        h = grade(x, d)
        box(x, h+.062, d, .109, .073, .149, coal)
        box(x, h+.428, d, .054, .769, .055, black)
    box(x, grade(x, 3.447)+.793, 3.447, .054, .069, .472, black)
save("Pharmacare_Racks")

# Triangular roadside sign opposite the front display and the slotted
# concrete lamp post on the other side of the parking bays.
x, d = -5.463, 6.307
h = grade(x, d)
turned(x, h, d, [(-.133, .043), (2.766, .043)], zinc)
first = len(vertices)
for z, r, colour in ((0, .462, "bd342b"), (.01, .35, chalk), (-.034, .475, zinc)):
    face([(r*cos(i*pi*2/3+pi/2), r*sin(i*pi*2/3+pi/2), z) for i in range(3)], colour)
box(0, .012, .023, .149, .077, .021, iron)
move(first, x, h+2.333, d-.063, -pi/2)
x, d = 11.314, 7.082
h = grade(x, d)
for u in (-.094, .094):
    box(x+u, h+4.048, d, .065, 8.255, .161, stone)
for i in range(17):
    box(x, h+.134+i*.485, d, .189, .205, .155, stone)
box(x, h+.785, d, .262, 1.833, .184, "9e9285")
rod((x, h+1.175, d+.135), (x, h+8.374, d+.135), .017, coal, 6)
rod((x, h+8.032, d+.056), (x, h+8.351, d+1.08), .036, iron)
box(x, h+8.371, d+1.171, .308, .109, .648, iron)
box(x, h+8.311, d+1.196, .273, .048, .542, warm)
box(x+.232, h+1.066, d, .459, .286, .203, black)
box(x+.286, h+1.366, d, .328, .338, .028, "777168")
sign("2D", x+.354, h+1.073, d+.118, .106, .067, chalk)
save("Pharmacare_Posts")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Pharmacare.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
