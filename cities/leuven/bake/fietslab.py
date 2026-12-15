"""Het Fietslab, Rijdende Artillerielaan 1A and 3.
blender -b --factory-startup --python cities/leuven/bake/fietslab.py
"""
from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, join, right = -28.04, -4.25, 4.45
door, gate = -9.6, -0.55
brick, shadow, black = "9a513b", "773628", "181c20"
dark, steel, zinc = "252b31", "797d82", "a6a6a0"
white, limestone, ivory = "fdfdfa", "aca398", "e1d7c6"


def span(a, b, low, high, z, depth, colour):
    box((a+b)/2, (low+high)/2, z, b-a, high-low, depth, colour)


roofs = []


def shell(plan, base, top, colour):
    points = [(x, y, d) for y in (base, top) for x, d in plan]
    n = len(plan)
    add(points, [(i, (i+1) % n, (i+1) % n+n, i+n) for i in range(n)], colour)
    roofs.append(points[n:])


# The footprint narrows at the rear against the long brick block.
# A low roof terrace steps down to the next house on the east.
shell([(left, .078), (join, .078), (join, -12.043), (-28.41, -11.445)], -.29, 10.891, brick)
shell([(join, .078), (right, .078), (3.71, -8.74), (3.17, -12.055),
       (join, -12.055)], -.29, 5.302, "924938")
span(-21.413, -7.044, 5.113, 7.986, .254, .423, brick)
# A narrow divider returns along the terrace at the party line.
start = len(vertices)
box(0, 5.94, 0, .163, 1.37, 5.602, shadow)
move(start, 4.043, 0, -3.49, .084)
save("Fietslab_Brick")

for roof in roofs:
    add(roof, [tuple(range(len(roof)))], "726f6d")
    for i, a in enumerate(roof):
        rod(a, roof[(i+1) % len(roof)], .078, zinc, 6)
span(left, right, -.283, .328, .102, .058, limestone)
# Pale precast ribbons disappear around the two corners. Their
# vertical joints continue along the projecting first-floor bay.
for lo, hi in ((5.164, 6.079), (7.536, 8.096), (8.629, 8.902), (10.268, 10.921)):
    span(left, join, lo, hi, .122, .121, ivory)
    for x in (left, join):
        box(x, (lo+hi)/2, -3.173, .058, hi-lo, 6.71, ivory)
    if lo < 8:
        x0, width = -21.441, 14.428/12
        for i in range(12):
            span(x0+width*i, x0+width*(i+1)-.012, lo-.087, hi, .281, .529, ivory)
        span(x0, x0+width*12, lo-.116, lo-.087, .302, .51, "74685f")
for a, b, y in ((left, join, 10.953), (join, right, 5.304)):
    span(a-.041, b+.025, y-.054, y+.061, .031, .384, zinc)
    span(a, b, y-.121, y-.055, .14, .094, steel)
for i in range(18):
    x = join+.247+i*.45
    rod((x, 5.312, -.62), (x, 5.959, -.62), .022, dark, 6)
rod((join, 5.96, -.62), (3.972, 5.96, -.62), .032, dark)
for x in (-3.13, -2.046, -.962):
    turned(x, 5.29, -1.032, [(0, .22), (.37, .321), (.423, .32)], "656260", 8)
    oval(x, 5.751, -1.03, .269, .161, .239, "506538", 7)
for i in range(6):
    x = 1.113+i*.61
    rod((x, 5.312, -.68), (x, 5.928+.237*i, -.68), .032, steel)
rod((1.092, 5.914, -.68), (4.167, 7.115, -.68), .069, dark)
save("Fietslab_Caps")

# Four low windows and a second, frosted, entrance on the ground floor.
lights = [(x, 1.897, w, 1.405, .119) for x, w in
          ((-25.355, 2.42), (-22.221, 2.374), (-19.51, 2.319), (-17.167, 1.203))]
for bottom in (6.079, 8.902):
    bays = [(-27.177, 1.712), (-22.697, 1.612), (-19.681, 1.805),
            (-17.539, 1.854), (-15.183, .658), (-14.067, .647),
            (-12.017, 1.924), (-9.541, 1.942), (-6.145, 1.631)]
    if bottom > 8:
        bays = [(-27.177, 1.712), (-22.782, .678), (-20.453, 1.736),
                (-18.386, 1.758), (-14.694, 1.913), (-12.341, 1.936),
                (-8.74, 1.895), (-4.741, .896)]
    for x, w in bays:
        projected = bottom < 8 and -21 < x < -7.1
        lights.append((x, bottom, w, 1.461 if bottom < 8 else 1.368, .492 if projected else .119))
for i, (x, y, w, h, z) in enumerate(lights):
    box(x, y+h/2, z, w, h, .046, ("333234", "303841", "595150", "383d3a")[i % 4])
for side in (-1, 1):
    box(door+side*1.806, 1.645, .136, 1.895, 2.704, .057, "14191b")
    box(door+side*.451, 1.437, .136, .912, 2.847, .057, "1c2429")
    for row in range(3):
        box(-14.694+side*.408, .574+row*.88, .156, .777, .819, .047, "7a8a95")
save("Fietslab_Glass")

for x, y, w, h, z in lights:
    for s in (-1, 1):
        box(x+s*w/2, y+h/2, z+.038, .073, h, .055, dark)
        box(x, y+h*(s+1)/2, z+.038, w, .073, .055, dark)
    if w > 1.5:
        box(x+w*.109, y+h/2, z+.04, .052, h, .055, dark)
    if y < 2:
        box(x, y-.053, z+.044, w+.156, .073, .168, zinc)
for x in (door, -14.694):
    for u in (-.864, 0, .864):
        box(x+u, 1.627, .191, .082, 3.599, .073, black)
    box(x, .054, .186, 1.741, .17, .135, dark)
    box(x, 2.577, .182, 1.695, .469, .077, black)
    box(x, 3.101, .143, 1.795, .597, .095, black)
    box(x, 3.442, .182, 1.818, .092, .124, black)
    if x != door:
        box(x-.428, 1.279, .246, .288, .071, .052, steel)
        box(x+.148, 1.246, .251, .041, .313, .041, steel)
for side in (-1, 1):
    x = door+side*1.814
    box(x+side*.954, 1.867, .172, .102, 3.153, .098, black)
    box(x, 3.161, .139, 1.932, .625, .103, black)
    box(x, 2.812, .196, 1.927, .082, .075, dark)
    box(x, .388, .188, 1.936, .126, .141, steel)
for y in (.976, 1.856):
    box(-14.694, y, .188, 1.704, .087, .063, black)
box(-15.743, 1.446, .158, .185, .381, .064, steel)
box(-14.667, 4.713, .141, .053, .904, .071, shadow)
box(-11.237, 4.663, .183, .276, .18, .173, dark)
box(-11.237, 4.658, .288, .208, .117, .045, ivory)
save("Fietslab_Frames")

# The black workshop gate is taller than the glazed shop doorway.
box(gate, 2.094, .145, 5.804, 4.634, .063, "151619")
for i in range(-19, 20):
    box(gate+i*.145, 2.161, .179, .009, 4.31, .013, dark)
for x in (gate-2.914, gate+2.914):
    box(x, 2.133, .178, .134, 4.544, .191, black)
box(gate, 4.37, .168, 6.123, .17, .219, dark)
box(gate, .089, .201, 5.751, .195, .072, dark)
box(3.289, .632, .168, 1.091, 1.449, .163, "95563a")
box(3.289, 1.354, .17, 1.142, .052, .194, "bd8a61")
box(gate-3.314, 3.858, .115, .265, .15, .043, ivory)
save("Fietslab_Gate")


def ring(x, y, z, r, thickness, colour, start=0, stop=2*pi, count=24):
    points, faces = [], []
    for i in range(count+1):
        a = start+(stop-start)*i/count
        for radius, d in ((r-thickness, z-thickness), (r+thickness, z-thickness),
                          (r+thickness, z+thickness), (r-thickness, z+thickness)):
            points.append((x+radius*cos(a), y+radius*sin(a), d))
    for k in range(0, 4*count, 4):
        for j in range(4):
            i = k+(j+1) % 4
            faces.append((k+j, i, i+4, k+j+4))
    add(points, faces, colour)


# Curved door pull and a short row of accessories behind the glass.
ring(door-.384, 1.297, .295, .172, .017, zinc, -pi/2, pi/2, 14)
for y in (1.125, 1.469):
    rod((door-.384, y, .162), (door-.384, y, .3), .021, steel)
box(door-.612, 1.267, .179, .121, .272, .023, "777976")
for x, colour in ((-11.88, "385757"), (-8.357, "36434d"), (-7.145, "4c6169")):
    box(x, .654, .21, .563, .415, .069, colour)
    box(x, .864, .217, .599, .04, .088, dark)
    oval(x, .978, .212, .173, .111, .049, "c4c6bc", 10)
    for side in (-1, 1):
        oval(x+.073*side, 1.012, .253, .02, .059, .012, dark, 6)
    box(x+.147, .738, .249, .137, .083, .009, "a9b0a7")
save("Fietslab_Accessories")
for side in (-1, 1):
    box(door+side*1.814, 1.615, .268, 1.822, 2.329, .004, "152429")
save("Fietslab_Screen")

for x in (door-1.812, door+1.812):
    sign("FIETSLAB", x, 3.141, .203, 1.511, .188, white)
# The pin on the transom sits directly above the door mullion.
ring(door, 3.197, .259, .201, .021, white, -.245*pi, 1.245*pi, 19)
for side in (-1, 1):
    rod((door, 2.906, .259), (door+side*.145, 3.063, .259), .02, white)
sign("F", door+.014, 3.157, .266, .138, .186, white)
sign("FIETSLAB", gate+.231, 1.808, .205, 2.997, .38, white)
start = len(vertices)
sign("HET", 0, 0, .205, .371, .149, white)
for i in range(start, len(vertices)):
    x, z, y = vertices[i]
    vertices[i] = (gate-1.504-y, z, 1.808+x)
sign("3", gate-3.314, 3.857, .144, .068, .101, black)
save("Fietslab_Letters")


def bicycle(x, height, paint, step_through):
    start = len(vertices)

    def tube(a, b, r=.018, colour=paint):
        rod((*a, 0), (*b, 0), r, colour, 6)

    rear, front, saddle, axle = (-.517, .337), (.517, .337), (-.18, .804), (-.069, .284)
    for cx, y in (rear, front):
        ring(cx, y, 0, .317, .024, "181716")
        ring(cx, y, 0, .291, .009, steel)
        ring(cx, y, 0, .359, .009, dark, .213*pi, .889*pi, 12)
        for k in range(12):
            a = k*pi/6
            tube((cx, y), (cx+.289*cos(a), y+.289*sin(a)), .0047, zinc)
        rod((cx, y, -.043), (cx, y, .043), .033, steel, 8)
    neck = (.323, .799)
    for a, b in ((rear, axle), (axle, saddle), (saddle, rear), (axle, (.38, .677)),
                 ((-.101, .431) if step_through else saddle, neck), (front, (.378, .651)), ((.378, .651), neck)):
        tube(a, b)
    tube(saddle, (-.212, .931), .017, steel)
    oval(-.195, .923, 0, .137, .043, .092, "523324", 8)
    tube(neck, (.29, .996), .016, steel)
    rod((.29, .996, -.236), (.29, .996, .236), .017, steel)
    for side in (-1, 1):
        rod((.29, .996, side*.232), (.185, 1.027, side*.243), .024, black)
    rod((-.069, .284, .025), (-.069, .284, .071), .085, steel)
    rod((-.069, .284, .081), (.029, .173, .081), .019, dark)
    box(.036, .168, .129, .099, .031, .118, black)
    rod((-.125, .27, -.018), (-.18, 0, -.177), .013, dark)
    if step_through:
        box(-.48, .739, 0, .475, .032, .147, black)
        tube(rear, (-.686, .741), .011, dark)
        box(-.695, .692, .031, .048, .063, .068, "c93e27")
    move(start, x, height, .402, pi if step_through else 0)


bicycle(-13.17, .004, "8aa8a6", False)
bicycle(-5.38, -.033, "913e2f", True)
save("Fietslab_Bikes")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Fietslab.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
