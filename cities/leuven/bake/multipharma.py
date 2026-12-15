"""Multipharma and its shared roof on Désiré Mellaertsstraat, Kessel-Lo.
blender -b --factory-startup --python cities/leuven/bake/multipharma.py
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
rng = Random(275)
west, joint, corner, door = -14.967, -5.053, 5.053, .673
kerb = 1.945
red, clay, skirt = "9a6047", "8f513a", "663831"
cream, snow, white = "d5d2c8", "f7f6f1", "efede3"
zinc, stone, iron, coal = "959694", "87867e", "535455", "242525"
wood, pale, night = "966f52", "f7edc1", "263038"
green, grass, leaf = "79b636", "639d28", "43962b"
glass = ("676f78", "515e6b", "434e57", "797f81")
panes = []


# The physical wall turns 1.21 degrees from the survey bearing. Work
# from its midpoint and bring each part back to the window pin for export.
def part(name):
    yaw = -.604
    a, b = 2425.28125-2425.6, -160.53125+160.42
    move(0, a*cos(yaw)-b*sin(yaw), 0, a*sin(yaw)+b*cos(yaw), atan2(-5.5625, 8.4375)-yaw)
    save("Multipharma_"+name)


def block(a, b, low, high, back, front, colour):
    box((a+b)/2, (low+high)/2, (back+front)/2, b-a, high-low, front-back, colour)


def disc(x, y, d, radius, colour):
    add([(x+radius*cos(i*pi/16), y+radius*sin(i*pi/16), d) for i in range(32)],
        [tuple(range(32))], colour)


def face(points, colour):
    add(points, [tuple(range(len(points)))], colour)


def setback(x):
    return min(x-joint, 0)*.0279


# Both halves have four paired windows and the same white eaves.
# Leave openings from floor level for the recessed displays and entrance.
left, right = (-4.265, -.353), (1.786, 4.326)
block(joint, corner, -.351, 2.64, -13.944, -1.085, red)
block(joint, corner, 2.638, 3.005, -13.944, 0, red)
for a, b in ((joint, left[0]), (left[1], door-.583), (door+.583, right[0]), (right[1], corner)):
    block(a, b, -.237, 2.691, -1.1, 0, clay)
    block(a, b, -.259, .445, -1.2, .009, skirt)
for a, b in (left, right):
    block(a, b, -.287, .548, -1.085, .001, red)
    block(a, b, -.289, .448, -1.095, .011, skirt)
    block(a, b, 2.481, 2.657, -1.093, -.003, clay)
block(door-.584, door+.584, 2.409, 2.67, -1.098, -.004, clay)
# Recess the north-west half slightly along the line of the tile.
first = len(vertices)
block(west, joint, -.328, 3.006, -10.913, 0, red)
for j in range(first, len(vertices)):
    x, d, y = vertices[j]
    if d < 1:
        vertices[j] = (x, d-setback(x), y)
# One brick gable ties the two upper rows together. The broad cheeks
# carry the sloping returns of the same tiled roof down to the drive.
for d in (-10.908, 0):
    face([(x, y, d+(setback(x) if not d else 0)) for x, y in
          ((west, 2.964), (corner, 2.964), (3.53, 5.813), (-13.444, 5.813))], red)
block(-13.42, 3.49, 2.983, 5.8, -10.903, -.343, clay)
block(joint, 4.99, 2.951, 3.256, -13.95, -10.89, red)
part("Brick")

# Skylights in the main slope behind the raised façade. The horizontal
# front eave conceals the first metre of tiles from the pavement.
ridge, peak, front_y, low_y = -4.958, 9.054, 5.768, 2.985
for end in (-10.981, .413):
    face([(-13.52, front_y, end), (3.62, front_y, end),
          (2.126, peak, ridge), (-12.026, peak, ridge)], "ba6544")
for end, high, top in ((-15.172, -13.52, -12.026), (5.272, 3.62, 2.126)):
    face([(end, low_y, .416), (end, low_y, -11.026), (top, peak, ridge)], "b3613f")
    for d in (.416, -11.026):
        face([(end, low_y, d), (high, front_y, d), (top, peak, ridge)], "ad5738")
    rod((end, low_y+.015, .42), (top, peak+.025, ridge), .068, "c9734f")
rod((-12.06, peak, ridge), (2.154, peak, ridge), .077, "c3764e")
part("Tile")

for end, high in ((-15.172, -13.52), (5.272, 3.62)):
    box(end, low_y-.089, -5.32, .196, .204, 11.368, white)
    for d in (.416, -11.024):
        box((end+high)/2, (front_y+low_y)/2-.076, d, 3.298, .184, .151,
            white, atan2(front_y-low_y, high-end))
        rod((end, low_y+.009, d+.055), (high, front_y+.009, d+.055), .025, iron)
for d in (.413, -10.99):
    block(-13.595, 3.674, 5.587, 5.782, d-.125, d+.106, white)
    block(-13.595, 3.674, 5.768, 5.808, d-.109, d+.12, iron)
    block(-13.484, 3.574, 5.591, 5.64, d-.839, d+.061, cream)
block(-5.178, 5.18, 3.136, 3.299, -14.063, -10.702, zinc)
block(-5.172, 5.168, 3.275, 3.332, -14.031, -10.951, iron)
for x in (-5.542, -4.95):
    box(x, peak-.125, ridge-.161, .448, 1.78, .534, stone)
    for i in range(3):
        box(x, peak+.758+i*.09, ridge-.161, .556, .046, .6, iron)
for x in (-9.8, -8.97, -3.72, -2.91, -1.588, -.778, .547, 1.357):
    for w, lift, edge, colour in ((.857, .041, 0, iron), (.742, .057, .055, "657580")):
        face([(x+u*w, front_y+(.413-v)*(peak-front_y)/(.413-ridge)+lift, v)
              for u, v in ((-.5, -1.211-edge), (.5, -1.211-edge),
                           (.5, -2.458+edge), (-.5, -2.458+edge))], colour)
for x in (joint, corner-.034):
    rod((x, -.133, .061), (x, 2.81 if x > 0 else 5.685, .061), .051, "44352f")
    rod((x, 2.62 if x > 0 else 5.421, .061), (x, 2.922 if x > 0 else 5.628, .366), .051, "44352f")
    for y in (.553, 1.855, 2.606):
        turned(x, y, .061, [(0, .057), (.045, .057)], iron)
part("Roof")


def casement(x, y, d, w, h, count=2):
    box(x, y, d+.021, w+.094, h+.085, .087, iron)
    box(x, y, d+.058, w, h, .088, white)
    box(x, y-h/2-.078, d+.093, w+.182, .139, .239, stone)
    box(x, y-h/2-.022, d+.122, w+.142, .047, .263, cream)
    span = (w-.046)/count
    for i in range(count):
        panes.append((x+(i-(count-1)/2)*span, y, d+.11, span-.064,
                      h-.114, .038, rng.choice(glass)))


for x in (-12.211, -10.402, -8.612, -6.783, -3.637, -1.923, -.19, 1.572):
    casement(x, 4.404, setback(x), 1.321, 1.365)
# The adjoining door and both windows are behind white roller blinds.
first = len(vertices)
block(-14.647, -5.442, -.23, 2.648, -.059, .082, cream)
for a, b, low in ((-14.4, -11.03, .668), (-10.76, -9.577, .349), (-9.29, -5.692, .668)):
    block(a, b, low, 2.45, .076, .118, stone)
    block(a+.086, b-.086, low+.044, 2.382, .108, .148, white)
    block(a-.014, b+.013, low-.032, low+.044, .079, .228, snow)
    for k in range(1, int((2.35-low)/.055)):
        block(a+.093, b-.093, low+k*.055, low+k*.055+.012, .145, .153, "c4c0b9")
for j in range(first, len(vertices)):
    x, d, y = vertices[j]
    vertices[j] = (x, d-setback(x), y)
part("Shutters")
for pane in panes:
    box(*pane)
part("Glass")

# The tall cream addition on the driveway has two lights running down
# through a deep stringcourse and a shallow barrel roof above.
block(3.018, 5.194, -.441, 7.562, -8.616, -3.448, "b3ab9d")
block(2.893, 5.303, 4.825, 5.067, -8.649, -3.401, "a69988")
block(4.62, 5.323, 5.046, 7.574, -8.621, -3.406, "baafa1")
part("Lime")
for i in range(18):
    a = -9.016+i*.329
    b = a+.329
    def top(d):
        return 8.295-.072*(d+6.055)**2
    face([(5.332, 7.488, a), (5.332, 7.488, b), (5.332, top(b), b), (5.332, top(a), a)], "c1b09c")
    face([(5.612, top(a)-.028, a), (5.612, top(b)-.028, b),
          (5.612, top(b)+.223, b), (5.612, top(a)+.223, a)], zinc)
    for h in (-.03, .217):
        face([(5.61, top(a)+h, a), (5.61, top(b)+h, b),
              (1.664, top(b)+h, b), (1.664, top(a)+h, a)], iron)
    rod((5.64, top(a)+.225, a), (5.64, top(b)+.225, b), .021, zinc)
first = len(vertices)
for x in (-1.95, 1.95):
    box(x, 6.985, .039, .618, 1.312, .081, iron)
    box(x, 6.985, .093, .521, 1.122, .036, night)
for x in (-.886, .886):
    box(x, 5.81, .028, .528, 4.497, .134, stone)
    box(x, 5.81, .112, .436, 4.352, .068, night)
    for y in (4.91, 6.295, 7.971):
        box(x, y, .168, .486, .072, .127, zinc)
box(0, 2.774, -.021, 4.371, .153, 1.04, zinc)
box(0, 2.858, .064, 4.413, .062, .984, white)
for x in (-1.643, -.531, .546, 1.637):
    box(x, 1.263, -.114, 1.032, 2.467, .127, stone)
    box(x, 1.267, -.032, .932, 2.305, .064, "5b6568")
    box(x, 1.683, .019, 1.003, .064, .074, cream)
move(first, 5.357, 0, -6.04, pi/2)
# Front display returns on the driveway, with two grey letterboxes.
first = len(vertices)
box(1.927, 1.575, .035, 1.451, 2.045, .113, stone)
box(1.927, 1.575, .096, 1.274, 1.942, .105, white)
box(1.927, 1.573, .159, 1.148, 1.814, .054, "303c42")
for i in range(3):
    box(1.927, .829+i*.478, .193, 1.109, .032, .027, iron)
    for k in range(4):
        box(1.549+k*.248, .949+i*.478, .196, .178, .207, .029,
            rng.choice(("657878", "535b5c", "496168")))
box(1.927, .581, .084, 1.577, .076, .307, cream)
for x in (.46, .842):
    box(x, 1.183, .134, .361, .389, .263, zinc)
    box(x, 1.204, .274, .276, .047, .044, coal)
    box(x, 1.281, .298, .321, .116, .063, "b4b1a8")
move(first, corner, 0, 0, pi/2)
part("Drive")
first = len(vertices)
box(1.927, 1.573, .236, 1.141, 1.817, .035, "627882")
move(first, corner, 0, 0, pi/2)
part("WestGlass")

# Glass entrance with four horizontal panels and a short recessed sill.
block(door-.614, door+.614, -.188, .061, -1.087, .122, stone)
block(door-.612, door+.612, .057, .078, -.328, .086, zinc)
for side in (-1, 1):
    x = door+side*.558
    box(x, 1.24, -.149, .104, 2.409, .443, "989387")
    box(x, 1.243, .041, .125, 2.421, .078, stone)
    box(door+side*.473, 1.224, -.199, .079, 2.289, .113, white)
for y in (.134, .679, 1.243, 1.809, 2.338):
    box(door, y, -.179, .921, .08, .104, cream)
box(door, 2.437, -.128, 1.272, .128, .394, stone)
box(door, 1.236, -.256, .961, 2.261, .081, night)
for y in (.405, .963, 1.53, 2.109):
    box(door, y, -.208, .873, .457, .016, "364044")
box(door-.297, 1.23, -.079, .325, .051, .059, zinc)
box(door-.114, .383, -.161, .322, .39, .027, snow)
disc(door+.16, .402, -.171, .082, cream)
box(door-.846, 1.524, .056, .267, .453, .095, iron)
box(door-.846, 1.524, .116, .235, .412, .034, white)
for k in range(5):
    box(door-.846, 1.633-k*.047, .137, .182, .016, .009, zinc)
box(door+.842, 1.507, .041, .363, 1.497, .084, grass)
box(door+.842, .917, .087, .359, .301, .011, white)
sign("Apotheek", door+.842, 2.072, .102, .284, .067, snow)
for k in range(6):
    box(door+.842, 1.934-k*.127, .092, .235, .022, .007, "cde890")
box(4.683, 2.133, .036, .273, .191, .054, cream)
sign("123", 4.683, 2.135, .068, .182, .099, coal)
box(4.646, .978, .049, .371, .226, .061, leaf)
box(4.646, 1.016, .087, .309, .019, .011, white)
box(4.611, .968, .087, .241, .019, .011, cream)
box(4.053, 3.042, .021, 1.032, .265, .087, "4769a0")
box(4.053, 3.042, .071, 1.003, .233, .022, cream)
box(4.053, 3.042, .089, .993, .221, .023, "3076a1")
sign("D. MELLAERTSSTRAAT", 4.053, 3.057, .106, .861, .081, "c0c5bb")
part("Door")

# The September 2025 image shows both awnings rolled up. The display
# stock and the small paper notices are original simplified stand-ins.
for a, b in (left, right):
    w, x = b-a, (a+b)/2
    box(x, 1.52, -.874, w, 2.013, .164, "323839")
    box(x, 2.45, -.472, w, .112, .843, stone)
    box(x, .562, -.362, w+.187, .131, 1.124, stone)
    box(x, .612, -.335, w+.103, .052, 1.072, cream)
    box(x, 2.646, .147, w+.252, .224, .269, iron)
    rod((a-.179, 2.661, .238), (b+.162, 2.661, .238), .109, white, 16)
    rod((a-.186, 2.583, .241), (b+.169, 2.583, .241), .046, zinc)
    for u in (a, b):
        box(u, 1.555, -.226, .095, 1.918, .552, stone)
        box(u, 1.575, -.059, .16, 1.834, .071, white)
        box(u, 2.673, .123, .064, .328, .173, zinc)
    for y in (.698, 2.359):
        box(x, y, -.048, w, .105, .092, white)
    box(a+.774 if x < 0 else b-.734, 1.542, -.04, .081, 1.672, .085, white)
    box(x, 2.324, -.456, w-.266, .044, .079, pale)
    for y in (.927, 1.306, 1.682, 2.058):
        box(x, y-.024, -.687, w-.079, .046, .245, wood)
        for k in range(int((w-.167)/.208)):
            u = a+.183+k*.207
            h = rng.uniform(.12, .261)
            tone = rng.choice(("958279", "8ba29c", "a6b0bd", "798c7e", "92836d"))
            box(u, y+h/2, -.689, .166, h, .133, tone)
    disc(a+1.231 if x < 0 else x-.324, 1.764, .032, .344, green)
    label = a+1.231 if x < 0 else x-.324
    sign("Welkom bij", label, 1.808, .043, .427, .067, snow)
    sign("Multipharma", label, 1.706, .043, .493, .073, snow)
for x, w, h, tone in [(-2.367, .51, 1.405, "92bebf"), (-1.229, .649, 1.18, "cecebe"),
                      (3.839, .416, 1.213, "a6b298")]:
    box(x, .644+h/2, -.463, w, h, .071, tone)
    box(x+.024, .517+h, -.401, w*.71, .045, .023, white)
    for i, t in enumerate((cream, "6893b1")):
        box(x+(i-.5)*.136, .905, -.287, .116, .526-i*.099, .109, t)
        box(x+(i-.5)*.136, 1.041, -.222, .079, .035, .023, white)
part("Display")
for a, b in (left, right):
    box((a+b)/2, 1.51, -.132, b-a-.031, 1.875, .017, "859cac")
part("Screen")

# The two-colour fascia only covers the left bay.
box(-2.304, 3.181, .093, 3.849, .576, .14, iron)
block(-4.222, -2.202, 2.906, 3.462, .111, .183, snow)
block(-2.202, -.391, 2.906, 3.462, .111, .182, "72b633")
for dx in (-.009, 0, .009):
    sign("Apotheek", -3.584+dx, 3.276, .201+dx/3, 1.118, .186, "121518")
sign("D. Mellaertsstraat", -3.569, 3.074, .197, 1.159, .118, leaf)
for dx in (-.005, .005):
    sign("Multipharma", -1.195+dx, 3.187, .204+dx, 1.163, .166, snow)
for i in range(-3, 4):
    for j in range(-3, 4):
        if abs(i) < 2 or abs(j) < 2:
            disc(-1.976+i*.047, 3.184+j*.047, .191, .015, snow)
part("Sign")

# Nine rows of LEDs, with the brighter diagonal cluster of dots
# repeated on both faces. Keep the slim edge green when seen head-on.
box(.639, 3.136, .082, .339, .443, .101, iron)
box(.639, 3.136, .379, .138, .166, .583, coal)
cross_depth = .889
box(.639, 3.145, cross_depth, .182, .411, 1.142, grass)
box(.639, 3.145, cross_depth, .188, 1.118, .401, green)
part("Cross")
for side in (-1, 1):
    for i in range(-4, 5):
        for j in range(-4, 5):
            if abs(i) > 1 and abs(j) > 1:
                continue
            x, y, d = .639+side*.096, 3.145+i*.121, cross_depth+j*.121
            rod((x, y, d), (x+.011*side, y, d), .038,
                "ebffd3" if abs(i+j) < 2 else "b8e889", 8)
part("Led")


def grade(x, d):
    # The terrain rises 7.6 cm along this pair of frontages.
    return -.01+.0038*x+.0094*d


def course(a, b, near, far, colour, lift):
    face([(x, grade(x, d)+lift, d) for x, d in
          ((a, near), (a, far), (b, far), (b, near))], colour)


for r in range(-2, 11):
    d = .19*r
    a = west
    end = corner if r >= 0 else (-11.87 if r == -2 else joint)
    while a < end-.009:
        b = min(a+(.184 if r % 2 and a == west else .368), end)
        course(a+.004, b-.004, d+.004, d+.186, rng.choice(("b4ad9e", "b3ae9f", "bcb4a6", "beb9aa")), .025)
        a = b
    course(west, end, d-.004, d+.194, "787465", .02)
for i in range(20):
    course(west+i*1.001, west+i*1.001+.992, 2.084, 2.236, "b8af9e", .028)
part("Footway")

for x in (-2.57, .471, 4.528):
    turned(x, grade(x, kerb), kerb, [(-.044, .079), (.057, .082), (.721, .071),
           (.768, .073), (.793, .068), (.815, .047), (.826, .013)], "53363c", 14)
    turned(x, grade(x, kerb), kerb, [(.712, .073), (.726, .074)], "997d73", 14)
part("Posts")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Multipharma.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
