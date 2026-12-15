"""Maakleerplek at the former Van Orshoven mills.
blender -b --factory-startup --python cities/leuven/bake/maakleerplek.py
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
left, right, door = -4.79, 4.44, -1.32
bays = [-3.554, door, .938, 3.202]
brick, umber, clay = "854437", "54332b", "914638"
sill, cap, zinc = "87817c", "a49d92", "797872"
plaster, cream, white = "e0dcd2", "d8ccba", "fbf9ed"
wood, dark, glass = "413734", "202225", "35373a"
mill_angle = -atan2(5.27, 7.87)
mill_w = 9.47


def span(a, b, low, high, z, depth, colour):
    box((a+b)/2, (low+high)/2, z, b-a, high-low, depth, colour)


def arch(x, y, z, radius, width, rise, depth, colour, count=16):
    points, faces = [], []
    for i in range(count+1):
        a = i*pi/count
        for r, h, d in ((radius, rise, z), (radius+width, rise+width, z),
                        (radius+width, rise+width, z+depth), (radius, rise, z+depth)):
            points.append((x+r*cos(a), y+h*sin(a), d))
    faces.extend([(3, 2, 1, 0), (4*count, 4*count+1, 4*count+2, 4*count+3)])
    for k in range(0, 4*count, 4):
        for j in range(4):
            i = k+(j+1) % 4
            faces.append((k+j, i, i+4, k+j+4))
    add(points, faces, colour)


def light(x, low, high, radius, rise, z, colour):
    points = [(x+radius, low, z)] + [
        (x+radius*cos(i*pi/16), high+rise*sin(i*pi/16), z) for i in range(17)
    ] + [(x-radius, low, z)]
    add(points, [tuple(range(len(points)))], colour)


# Four bays in white render. The roof ridge is parallel to the street.
span(left, right, -.283, 10.822, -.018, .248, plaster)
box(left-.034, 2.094, -4.742, .229, 4.715, 9.637, "d3cdc2")
save("Maakleerplek_Lime")

# The brick warehouse turns in towards the row of concrete grain bins.
# Wrap the east gable to the low workshop at the back of the house.
for x in (left, right):
    side = x-.032 if x == left else x
    box(side, 7.318, -4.713, .154, 6.998, 9.406, brick)
    add([(side, 10.772, .03), (side, 14.049, -4.717), (side, 10.772, -9.496)],
        [(0, 1, 2)], brick)
span(left, right, 7.539, 10.852, -9.416, .202, brick)
start = len(vertices)
span(-.048, mill_w, -.264, 15.478, -.066, .331, umber)
for i in range(4):
    x = 1.256+2.308*i
    box(x, 7.528, .126, 2.181, 15.322, .114, brick)
for i in range(5):
    x = .102+2.318*i
    box(x, 7.591, .139, .271, 15.252, .303, umber)
    box(x, 15.138, .164, .433, .484, .347, brick)
for i in range(37):
    box(.111+.255*i, 14.945, .197, .143, .39, .219, brick)
move(start, right, 0, .018, mill_angle)
back = [(right-.083, -.018), (right+7.86, 5.244), (15.766, -3.76),
        (11.189, -5.331), (10.72, -28.006), (right-.083, -27.989)]
add([(u, y, d) for y in (6.211, 15.419) for u, d in back],
    [(i, i+1, 7+i, 6+i) for i in range(1, 5)]+[(5, 0, 6, 11)], umber)
save("Maakleerplek_Brick")

points = [(x, y, z) for x in (left-.161, right+.081) for y, z in
          ((10.753, .329), (14.104, -4.717), (10.756, -9.558))]
add(points, [(0, 1, 4, 3), (1, 2, 5, 4)], "774337")
save("Maakleerplek_Tile")
add([(u, 15.412, d) for u, d in back], [tuple(range(len(back)))], "58534e")
for i in range(len(back)):
    a, b = back[i], back[(i+1) % len(back)]
    rod((a[0], 15.454, a[1]), (b[0], 15.454, b[1]), .091, zinc)
for side in (0, 3):
    for i in range(2):
        rod(points[i+side], points[i+side+1], .092, umber)
rod(points[1], points[4], .086, umber)
span(left-.167, right+.116, 10.61, 10.827, .174, .403, wood)
span(left, right, 4.067, 4.396, .132, .162, cream)
span(left, right, 4.362, 4.453, .192, .279, cap)
rod((left+.04, -.12, .176), (left+.04, 10.729, .176), .053, zinc)
for i in range(5):
    box(left+.04, 1.426+i*1.973, .19, .139, .077, .124, wood)
save("Maakleerplek_Caps")

for a, b in ((left, door-.609), (door+.609, right)):
    for i in range(2):
        span(a, b, -.311+i*.568, .241+i*.568, .132, .167, sill)
    span(a, b, .786, .907, .183, .225, cap)
for i, x in enumerate(bays):
    if i != 1:
        box(x, .92, .212, 1.408, .109, .26, sill)
    for y in (4.546, 7.943):
        box(x, y, .181, 1.481, .128, .319, cap)
box(door, .018, .191, 1.432, .159, .415, "77736d")
save("Maakleerplek_Plinth")

# Shallow segmental lights on both floors above the shuttered windows.
windows = [(x, .951, 3.378, .568) for i, x in enumerate(bays) if i != 1]
windows += [(x, y, top, .527) for x in bays for y, top in ((4.573, 7.016), (7.986, 10.019))]
for x, low, high, r in windows:
    light(x, low, high, r, .152, .14, glass if low > 1 else "242525")
save("Maakleerplek_Glass")
for x, low, high, r in windows:
    split = high-.617
    box(x, split, .166, 2*r, .077, .049, cream)
    box(x, (split+low)/2, .166, .068, split-low, .051, cream)
    for side in (-1, 1):
        box(x+r*side, (low+high)/2, .184, .097, high-low, .164, cream)
    arch(x, high, .128, r-.048, .11, .129, .151, cream)
    if low > 1:
        box(x, high+.271, .193, 1.314, .137, .182, cream)
        box(x, high+.399, .211, 1.486, .123, .299, white)
        for side in (-1, 1):
            box(x+side*.523, high+.151, .249, .139, .139, .181, cap, pi/4)
    box(x, high+.224, .269, .194, .211, .131, white, pi/4)
for x in (-2.689, .052, 1.801, 2.34):
    box(x, 2.147, .211, .497, 2.444, .099, wood)
    for y in (1.317, 2.94):
        for k in range(10):
            box(x, y-.317+k*.069, .276, .417, .046, .069, dark)
    for y in (1.041, 3.248):
        box(x, y, .277, .469, .058, .081, "29211e")
box(door+.898, 1.138, .205, .387, .477, .183, "5b5645")
box(door+.898, 1.387, .214, .416, .071, .214, wood)
save("Maakleerplek_Frames")

# A black panel reads downwards. The arrow points right towards the arch.
light(door, .069, 3.391, .59, .168, .143, "151619")
for side in (-1, 1):
    box(door+.621*side, 1.714, .192, .109, 3.481, .207, cream)
arch(door, 3.391, .133, .576, .111, .148, .188, white)
box(door, 3.661, .272, .198, .222, .162, white, pi/4)
start = len(vertices)
sign("maakleerplek", 0, 0, .164, 2.141, .312, white)
for i in range(start, len(vertices)):
    x, z, y = vertices[i]
    vertices[i] = (door+y, z, 1.322-x)
for y in (2.714, 3.003):
    rod((door+.035, y, .173), (door+.194, 2.858, .173), .017, white)
box(door-.012, 2.858, .174, .456, .028, .023, white)
box(-3.554, 6.795, .168, .429, .441, .047, "243141")
sign("D", -3.554, 6.784, .209, .231, .311, white)
save("Maakleerplek_Door")

# Sign on the exposed gable and timber cycle stands against the return.
start = len(vertices)
box(-1.811, 6.353, .195, 3.141, 2.009, .134, "e6e3df")
sign("INGANG", -1.811, 6.61, .277, 1.932, .368, dark)
box(-1.912, 5.999, .279, .921, .039, .026, dark)
for h in (5.819, 6.179):
    rod((-1.668, h, .282), (-1.397, 6.0, .282), .027, dark)
box(-1.683, 2.294, .183, .39, .382, .062, "246247")
box(-1.697, 1.261, .203, .632, .878, .122, wood)
box(-1.697, 1.261, .283, .572, .816, .076, "ddd8cb")
for i in range(8):
    box(-1.742, 1.546-.051*i, .331, .373, .019, .011, zinc)
for y, d in ((.043, .714), (.603, .245)):
    box(-1.674, y, d, 2.427, .114, .146, wood)
for i in range(6):
    x = -.61-i*.422
    rod((x, .051, .715), (x, .602, .241), .053, "98663b", 6)
    box(x, .348, .241, .086, .659, .071, "765235")
# Scaffold on the east approach, set behind the rack. The lettering on
# this tall sign reads up, the lettering on the entrance reads down.
for d in (.263, 1.427):
    for i in range(4):
        x = -3.426-i*1.791
        rod((x, -.181, d), (x, 8.847, d), .043, zinc, 8)
    for j in range(4):
        y = .123+j*2.169
        rod((-8.812, y, d), (-3.412, y, d), .046, zinc, 8)
        for i in range(3):
            x = -3.426-i*1.791
            left_y, right_y = (y, y+2.169) if (j+i) % 2 else (y+2.169, y)
            rod((x, left_y, d), (x-1.791, right_y, d), .032, zinc, 6)
box(-6.092, 7.842, .842, 5.436, .142, 1.233, dark)
box(-7.614, 4.449, .915, 1.355, 9.189, 1.27, zinc)
box(-7.614, 9.118, .915, 1.617, .168, 1.552, wood)
box(-4.818, 3.783, 1.536, 2.773, 7.286, .064, plaster)
letters = len(vertices)
sign("maakleerplek", 0, 0, 1.589, 6.373, .906, dark)
for i in range(letters, len(vertices)):
    x, z, y = vertices[i]
    vertices[i] = (-5.309-y, z, 3.816+x)
move(start, left, 0, 0, -pi/2)
save("Maakleerplek_Side")

# The loading arch is in the first of four bays in the brick warehouse.
start = len(vertices)
span(.063, 9.327, 4.172, 4.451, .189, .278, sill)
span(.063, 9.327, 4.441, 4.514, .241, .352, cap)
span(.063, 9.327, -.28, .523, .176, .298, sill)
span(.142, 2.423, -.122, 2.936, .262, .192, umber)
light(1.284, .018, 2.703, .942, .941, .387, "c4c0aa")
arch(1.284, 2.688, .236, .984, .208, .985, .207, "683728", 24)
box(1.284, 1.778, .393, .067, 3.554, .049, wood)
box(1.284, 2.476, .393, 1.879, .079, .062, wood)
box(1.284, 4.156, .341, 2.257, .368, .13, sill)
sign("G. VANORSHOVEN & Cie", 1.284, 4.152, .425, 1.933, .126, cream)
for i in range(4):
    x = 1.258+i*2.311
    for j in range(5):
        if not i and not j:
            continue
        low = 1.012 if j == 0 else 5.154+(j-1)*2.592
        high = low+(2.22 if j == 0 else 1.429)
        light(x, low, high, .536, .176, .201, "34302d")
        arch(x, high, .198, .549, .123, .182, .097, "602f24", 10)
        box(x, low, .235, 1.292, .104, .224, sill)
        box(x, (low+high)/2, .228, .068, high-low, .047, wood)
        for k in (1, 2):
            box(x, low+(high-low)*k/3, .219, 1.049, .057, .045, wood)
move(start, right, 0, .018, mill_angle)
save("Maakleerplek_Mill")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Maakleerplek.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
