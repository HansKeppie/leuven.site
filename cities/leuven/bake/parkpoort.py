"""Apotheek Parkpoort at 191 and the adjoining apartment at 193.
blender -b --factory-startup --python cities/leuven/bake/parkpoort.py
"""
from math import cos, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, sign, save, vertices
from display_bicycle import ring

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# Local X increases west along Erasme Ruelensvest, starting from
# the old shop pin at number 193. Both doors of 191 face the vest.
left, join, right = -2.76, 2.745, 9.16
steps, door = 4.13, 6.99
middle, span = (join + right) / 2, right - join
brick, russet, red = "ac6e53", "99432f", "b45b3e"
black, iron, steel = "15191b", "202228", "535357"
dark, grey, stone = "45494a", "83827e", "b1aca4"
white, cream, sand = "fffcf8", "f7f3e7", "d9cdb6"
bronze, brass, zinc = "605140", "d1aa68", "aba9a4"
panes = []


def block(x1, x2, y1, y2, d1, d2, colour):
    box((x1+x2)/2, (y1+y2)/2, (d1+d2)/2, x2-x1, y2-y1, d2-d1, colour)


def arch(x, y, d, r, h, width, colour):
    points = []
    for i in range(13):
        t = i/6-1
        ly = y+h*(1-t*t)
        points += [(x+t*r, ly, d), (x+t*r, ly+width, d)]
    add(points, [(i, i+2, i+3, i+1) for i in range(0, 24, 2)], colour)


# Number 193. Two windows beside its recessed door and three on each
# upper floor. A short rooftop dormer rises behind the dark drip course.
block(left, join, 2.158, 7.484, -.081, .134, russet)
block(left, join, 7.325, 8.361, -9.211, .131, russet)
block(1.034, 2.238, 2.154, 2.267, -.475, .087, russet)
block(left, 1.058, -.209, 2.164, -.157, .135, russet)
block(2.218, join, -.209, 2.164, -.157, .135, russet)
block(1.002, 1.069, -.186, 2.171, -.481, .139, russet)
block(2.21, 2.29, -.186, 2.171, -.481, .139, russet)
# The narrow brick piers carry through to the street. The brickwork
# on either side of the shop door has a shallow raised panel.
for x0, x1 in ((join, steps-.672), (steps+.672, door-.775), (door+.775, right)):
    block(x0, x1, .239, 3.389, -.256, .175, brick)
block(join, right, 3.36, 7.082, -.211, .165, brick)
block(door-.775, door+.775, 3.004, 3.415, -.212, .168, brick)
for x in (steps-.694, steps+.694):
    box(x, 1.627, -.16, .139, 3.486, .616, brick)
for x in (door-.811, door+.811):
    box(x, 1.42, -.162, .101, 3.266, .642, brick)
for x in (steps, door):
    box(x, 5.3, .174, 2.581, 2.792, .068, "b77656")
save("Parkpoort_Brick")

box(-.009, 8.369, -4.533, 5.532, .107, 9.535, grey)
box(-.009, 8.442, .157, 5.526, .082, .131, iron)
box(-.578, 8.783, -1.368, 1.685, 1.041, 1.529, steel)
box(-.578, 8.825, -.593, 1.191, .542, .036, black)
panes.append((-.578, 8.825, -.568, 1.097, .446, .018, "475466"))
for row, y in enumerate((1.164, 3.792, 6.382)):
    for i, x in enumerate((-1.696, -.011, 1.661)):
        if not row and i == 2:
            continue
        w, h = (.927, 1.552) if not row else (.932, 1.997)
        box(x, y, .146, w, h, .082, black)
        box(x, y-h/2, .22, w+.04, .056, .212, iron)
        panes.append((x, y, .193, w-.106, h-.137, .019, ("313740", "505663", "394145")[(i+2*row)%3]))
        if row:
            box(x, y-h*.286, .211, w-.061, .016, .012, grey)
box(1.641, 1.074, -.406, 1.205, 2.202, .111, iron)
panes.append((1.642, 1.136, -.34, .954, 1.918, .043, "252a2b"))
box(1.638, .001, -.101, 1.217, .054, .576, grey)
box(1.225, 1.036, -.299, .033, .441, .043, black)
box(.751, .996, .177, .393, .674, .089, black)
for i in range(4):
    box(.731, .784+.147*i, .229, .241, .045, .023, red)
save("Parkpoort_Flats")

# Glazed transom over the raised grey entrance. Keep the stairs,
# diamond lattice and rails clear of the lower pharmacy threshold.
for x0, x1 in ((join, steps-.632), (steps+.632, door-.772), (door+.772, right)):
    block(x0, x1, -.21, .493, -.226, .211, stone)
    block(x0, x1, .927, 1.043, .172, .233, zinc)
for side in (-1, 1):
    x = steps+.721*side
    box(x, 1.572, .166, .13, 3.532, .166, "ada89e")
    box(steps+side*.574, .84, .091, .037, .861, .047, dark)
    rod((steps+side*.574, 1.227, .101), (steps+side*.574, 1.591, -.294), .021, iron)
    box(steps+side*.574, 1.532, -.296, .042, .141, .041, dark)
block(steps-.673, steps+.673, 3.236, 3.385, -.431, .171, dark)
box(steps, 3.29, .183, 1.579, .107, .184, stone)
arch(steps, 3.33, .237, .794, .098, .066, red)
for i in range(3):
    block(steps-.646, steps+.646, -.134, .116+i*.157, -.401, .266-i*.157, grey)
    box(steps, .113+i*.157, .202-i*.157, 1.304, .031, .172, zinc)
box(steps, 1.85, -.403, 1.338, 2.928, .085, iron)
for side in (-1, 1):
    x = steps+side*.311
    box(x, 1.543, -.349, .606, 2.24, .056, "525853")
    for h, ht in ((.824, .534), (1.862, 1.023)):
        box(x, h, -.308, .477, ht, .033, dark)
        box(x, h, -.287, .41, ht-.064, .028, "343b39" if h > 1 else "666964")
    # Crossed metal strips in the recessed panels.
    for tilt in (-.768, .768):
        for j in range(9):
            off = .108*(j-4)
            reach = min(.492, .891-abs(off)*1.503)
            box(x, 1.855+off*.829, -.262, reach, .011, .015, grey, tilt)
    box(x, 1.225, -.288, .314, .043, .053, brass)
    box(x, 1.211, -.253, .259, .014, .012, bronze)
box(steps, 2.937, -.339, 1.247, .504, .022, steel)
box(steps, 2.647, -.328, 1.261, .084, .136, "555952")
for x in (5.159, 5.483):
    box(x, 1.331, .2, .292, .424, .058, cream)
    for i in range(8):
        box(x, 1.232+.03*i, .233, .204, .007, .01, dark)
box(4.782, 1.452, .257, .131, .134, .034, white)
sign("191", 4.782, 1.45, .279, .116, .068, iron)
rod((2.796, -.145, .263), (2.796, 7.04, .263), .042, steel)
save("Parkpoort_Gate")

# The lower right opening has a striped stone threshold,
# a recessed glass leaf and a view of shelves along the sides.
block(door-.772, door+.772, -.192, .032, -.409, .256, dark)
for k in range(3):
    box(door, .034, .163-.195*k, 1.492, .012, .062, zinc)
box(door, 1.332, -1.835, 1.734, 2.794, .094, "54493b")
box(door, .013, -1.041, 1.61, .095, 1.523, "97836a")
box(door, 2.293, -1.021, 1.634, .092, 1.624, "a98e69")
for side in (-1, 1):
    box(door+side*.796, 1.143, -1.097, .102, 2.361, 1.729, bronze)
    box(door+side*.718, 1.156, -.328, .077, 2.399, .11, bronze)
    box(door+side*.673, 1.152, -.29, .023, 2.292, .03, brass)
    for k in range(6):
        box(door+side*.664, .357+.284*k, -1.177, .222, .049, 1.114, sand)
        for j in range(5):
            box(door+side*.619, .466+.284*k, -.788-.189*j, .088, .141, .109,
                ("dac6ab", "82968a", "ceb284", "fcf4e3")[(j+k)%4])
for k in range(6):
    y = .289+.284*k
    box(door, y, -1.713, 1.548, .047, .199, sand)
    for j in range(8):
        x = door+.132*(j-3.5)
        box(x, y+.108, -1.668, .111, .161, .093, ("ecdbc1", "718f73", "bd844e", "b3c5cd")[(j+k)%4])
        box(x, y+.068, -1.615, .106, .036, .01, "716551")
box(door, 2.287, -.224, 1.501, .082, .25, dark)
box(door, 2.428, -.135, 1.549, .244, .571, steel)
box(door, 2.768, .203, 1.564, .621, .122, "dfdfd6")
box(door, 3.105, .256, 1.637, .068, .137, dark)
box(door+.57, 1.112, -.214, .03, .571, .041, brass)
box(door+.486, 1.661, -.257, .26, .267, .024, sand)
for y in (1.598, 1.641, 1.684):
    box(door+.486, y, -.242, .203, .012, .012, steel)
save("Parkpoort_Display")
box(door, 1.154, -.322, 1.364, 2.179, .017, "536a72")
save("Parkpoort_Screen")

# Pale springers and keystones on the two slightly arched upper windows.
for x, sill in ((steps, 4.026), (door, 3.761)):
    h = 5.918 - sill
    box(x, sill+h/2, .222, 1.468, h, .044, iron)
    arch(x, 5.913, .229, .739, .136, .078, iron)
    arch(x, 5.815, .222, .734, .14, .118, dark)
    arch(x, 5.983, .215, .779, .129, .182, red)
    for t in (-1, 0, 1):
        box(x+t*.742, 6.145-.118*abs(t), .237, .178, .239, .071, stone, -.32*t)
    box(x, 5.445, .243, 1.442, .053, .049, black)
    box(x, sill, .253, 1.694, .095, .217, stone)
    panes.append((x, 5.662, .255, 1.321, .381, .022, "6e7985"))
    for s in (-1, 1):
        panes.append((x+s*.339, (5.417+sill)/2, .257, .632, 5.346-sill, .02, "606875"))
for y in (3.399, 4.021):
    box(middle, y, .197, span, .097, .124, stone)
save("Parkpoort_Frames")

# Stone consoles carry the bowed wrought-iron railing above the shop.
for s in (-1, 1):
    x = door+s*1.013
    box(x, 3.233, .26, .261, .656, .205, grey)
    for i in range(6):
        end = .38+.423*(1-cos(i*pi/10))
        block(x-.113, x+.113, 2.946+i*.098, 3.473+i*.012, .19, end, zinc)
    rod((x-.127, 3.474, .741), (x+.127, 3.474, .741), .094, stone)
box(door, 3.594, .589, 2.412, .164, .872, grey)
box(door, 3.705, .589, 2.477, .075, .952, zinc)


def railing(x, d, length, count, angle):
    start = len(vertices)
    for h in (.04, .227, .699, .814):
        box(0, h, .117 if h == .227 else 0, length, .027, .035, iron)
    for i in range(count+1):
        t = length*(i/count-.5)
        bow = [(t, h, r) for h, r in ((0, 0), (.115, .079), (.232, .121),
                                        (.365, .109), (.604, 0), (.817, 0))]
        for a, b in zip(bow, bow[1:]):
            rod(a, b, .014, iron, 5)
        if i < count:
            u = t+length/(2*count)
            ring(u, .528, .042, .073, .012, iron, count=10)
            ring(u, .37, .1, .073, .012, iron, count=10)
            box(u, .69, .003, .042, .043, .048, bronze)
    move(start, x, 3.729, d, angle)


railing(door, .982, 2.273, 12, 0)
for s in (-1, 1):
    railing(door+s*1.134, .579, .805, 4, s*pi/2)
    box(door+s*1.134, 4.139, .982, .047, .857, .047, iron)
save("Parkpoort_Balcony")

# The projecting blade reads from both approaches. A second small
# luminous cross occupies the transom above the raised left door.
x, y, d = 5.347, 5.292, .916
box(x, y, .341, .128, .148, .425, steel)
box(x, y, .234, .277, .302, .131, iron)
box(x, y, d, .128, .873, .329, dark)
box(x, y, d, .128, .329, .873, dark)
box(x, y+.532, d, .114, .122, .968, steel)
box(x, y+.455, d, .076, .13, .095, iron)
save("Parkpoort_Cross")
for s in (-1, 1):
    box(x+s*.069, y, d, .022, .806, .255, "2fbb4b")
    box(x+s*.073, y, d, .021, .255, .806, "2fbb4b")
box(steps, 2.937, -.313, .435, .139, .023, "45cb6f")
box(steps, 2.937, -.31, .139, .434, .023, "45cb6f")
box(door, 2.768, .267, 1.536, .591, .009, "dcdfdd")
sign("APOTHEEK", door, 2.751, .292, 1.458, .281, "55a51d")
save("Parkpoort_Led")

# Folded mansard over the surveyed gable. The rear plane runs back
# down to the original eaves and leaves the rest of the ridge intact.
profile = [(6.581, .087), (6.912, .414), (8.447, .014), (8.447, -1.237),
           (5.931, -3.382), (5.63, -.524)]
add([(x, y, d) for x in (join, right) for y, d in profile],
    [(i, i+6, (i+1)%6+6, (i+1)%6) for i in range(6)]
    + [tuple(range(6)), tuple(reversed(range(6, 12)))], "8a8b86")
for i in range(-2, 14):
    for slope in (-1, 1):
        x1 = join+i*.586
        x2 = x1+slope*1.432
        if max(x1, x2) <= join or min(x1, x2) >= right:
            continue
        def end(u):
            x = max(join, min(right, u))
            t = (x-x1)/(x2-x1)
            return (x, 6.912+1.535*t, .423-.4*t)
        rod(end(x1), end(x2), .009, dark, 4)
for x in (steps, door):
    box(x, 7.618, .218, 1.055, 1.008, .409, sand)
    box(x, 7.618, .424, .924, .889, .053, steel)
    panes.append((x, 7.618, .456, .829, .793, .021, "63737a"))
    box(x, 8.136, .224, 1.154, .096, .528, zinc)
box(middle, 6.871, .358, span+.059, .273, .478, zinc)
box(middle, 7.023, .36, span+.094, .087, .581, cream)
box(middle, 8.412, .029, span, .098, .137, zinc)
for i in range(21):
    box(join+.157+i*.304, 6.688, .306, .111, .14, .261, stone)
save("Parkpoort_Mansard")

for pane in panes:
    box(*pane)
save("Parkpoort_Glass")


for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Parkpoort.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
