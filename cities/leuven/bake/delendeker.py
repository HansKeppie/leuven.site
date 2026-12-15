"""Pakenstraat 3–5, Heverlee. Bake with
blender -b --factory-startup --python cities/leuven/bake/delendeker.py
"""
from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, sign, save, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right, back = -5.65625, 5.65625, -12.875
garage, home, door = -3.94, -1.85, 2.43
brick, sand, clay = "908576", "b6a894", "7a6d61"
iron, black, steel = "282a2b", "111516", "555b60"
light, silver, lead = "b8b8b9", "8e9397", "707273"
white, cream, warm = "f9f9ff", "ebe8db", "f9ecd4"
glass, shade, brass = "657487", "334247", "cfb383"
panes = []


# Work in the tile wall frame. Shift and rotate each mesh back to the
# window survey frame before exporting so both ends touch the same tile.
def part(name):
    yaw = 3.1226
    dx, dz = 778.53125-778.51, 1913.1875-1913.28
    move(0, dx*cos(yaw)-dz*sin(yaw), 0, dx*sin(yaw)+dz*cos(yaw), pi-yaw)
    save("Delendeker_"+name)


def block(x1, x2, y1, y2, d1, d2, colour):
    box((x1+x2)/2, (y1+y2)/2, (d1+d2)/2, x2-x1, y2-y1, d2-d1, colour)


def disc(x, y, d, radius, colour):
    add([(x+radius*cos(i*pi/16), y+radius*sin(i*pi/16), d) for i in range(32)],
        [tuple(range(32))], colour)


# The original tile has only one storey above the shop and a low
# pitched roof. Wrap its ridge, leaving the neighbouring block untouched.
block(left, right, 2.937, 8.534, -.163, .097, brick)
block(left, right, 4.879, 8.535, back, -.144, brick)
block(left-.045, left+.087, -.376, 8.537, back, .098, brick)
part("Brick")

# Pale top floor behind the projecting cornice. The east party wall
# is visible down an open passage in this version of the city.
block(left, right, 8.494, 10.926, back, -.408, cream)
block(left-.032, right+.032, 8.479, 8.71, -.611, .776, "b7af9f")
block(left-.058, right+.046, 8.662, 8.742, -.477, .802, steel)
block(left-.045, right+.061, 10.893, 11.078, back, -.065, iron)
block(left-.054, right+.079, 11.053, 11.126, back, -.021, lead)
block(left-.056, left+.052, -.277, .469, back, .078, steel)
for level in (2.976, 5.927, 8.547):
    box(left-.054, level, -6.404, .062, .046, 12.813, clay)
for x in (left+.014, right-.082):
    rod((x, -.242, .149), (x, 8.549, .149), .058, iron)
    for y in (.525, 2.737, 5.331, 7.668):
        rod((x, y, .149), (x, y+.038, .149), .065, steel)
part("Roof")


def window(x, base, w, h, count, d):
    y = base+h/2
    box(x, y, d, w+.094, h+.085, .117, "575451")
    box(x, y, d+.071, w, h, .065, white)
    box(x, base-.025, d+.122, w+.203, .068, .327, light)
    cover = (w-.127)/count
    for i in range(count+1):
        box(x+(i-count/2)*cover, y, d+.129, .067, h-.027, .055, white)
    for i in range(count):
        u = x+(i-(count-1)/2)*cover
        panes.append((u, y, d+.11, cover-.058, h-.152, .033,
                      (glass, "677079", "88888b", "727b8e")[i]))
    if base < 8:
        # Short vertical bricks at the head of each opening.
        for i in range(round(w/.098)):
            box(x-w/2+.055+.098*i, base+h+.124, .113, .09, .166, .041,
                (sand, brick, "877963")[i%3])


for x in (-2.999, 2.731):
    window(x, 3.791, 3.662, 1.651, 4, .115)
for x in (-3.735, -.074, 3.573):
    window(x, 6.469, 2.697, 1.537, 3, .115)
    window(x, 9.037, 2.596, 1.417, 3, -.394)
part("Casements")

# Four coursed stone piers and a continuous lintel.
piers = ((left, -5.228), (-2.654, -2.418), (-1.285, -.599), (5.217, right-.052))
for a, b in piers:
    block(a, b, -.291, 2.978, -.271, .116, steel)
    for i in range(16):
        colour = ("817b77", "635f5d", "918880", "706d68", "7a7977")[(i+int(4*b))%5]
        start = -.321+.204*i
        block(a, b, start, start+.197, -.101, .152+.009*(i%3), colour)
for x in (-2.436, -1.263):
    box(x, 1.46, -.483, .067, 2.996, 1.166, "676361")
    for i in range(14):
        box(x, .203*i+.159, -.423, .075, .196, 1.067, ("817b77", "706d68")[i%2])
box(0, 2.946, .11, 11.285, .127, .213, silver)
part("Stone")

# The pavement rises westwards. Let the panels run down behind the
# sill and keep the high frosted light above the white garage shutter.
block(-5.257, -2.621, -.344, 2.981, -.165, -.092, lead)
block(-5.251, -2.641, 2.211, 2.86, -.101, -.044, steel)
panes.append((garage, 2.512, -.023, 2.494, .569, .039, "707379"))
box(garage, 2.164, .014, 2.642, .087, .154, light)
for i in range(17):
    box(garage+(i-8)*.149, 1.012, -.012, .145, 2.246, .1, white)
box(garage, -.086, .071, 2.604, .078, .222, lead, .017)
box(garage, 1.081, .046, .078, .143, .03, steel)
box(garage+.024, 1.126, .069, .132, .024, .061, silver)
for y in (.776, .904, 1.032):
    box(-2.797, y, .055, .185, .046, .049, lead)
block(-5.396, -.679, 2.871, 2.978, -1.113, .124, "878683")
part("Garage")

# Two dressed steps and landing at the residential entrance.
for i in range(3):
    d = .139-.285*i
    block(home-.563, home+.563, -.234, .132+.143*i, -1.106, d, lead)
    box(home, .132+.143*i, d-.125, 1.134, .031, .286, light)
box(home, 1.637, -1.018, 1.183, 2.646, .118, iron)
panes.append((home, 1.692, -.938, 1.035, 2.251, .028, "394343"))
box(home-.401, 1.424, -.906, .027, .357, .041, brass)
box(home-.401, 1.424, -.881, .031, .291, .044, silver)
box(-1.184, 1.481, .176, .111, .138, .027, white)
sign("3", -1.184, 1.48, .199, .054, .091, steel)
part("Home")

# A shallow display behind two glazed bays flanks the recessed leaf.
block(-.633, 5.256, -.124, .298, -2.467, -.468, "9e9283")
block(-.636, 5.226, .298, 2.969, -2.466, -2.372, "72665c")
block(-.627, 5.235, 2.815, 2.955, -2.457, .116, "887f75")
for x in (-.588, 5.208):
    box(x, 1.549, -1.289, .093, 2.568, 2.558, sand)
for x in (0.267, 2.37, 4.472):
    box(x, 2.807, -1.172, .185, .046, 1.213, warm)
for i in range(6):
    y = .483+.32*i
    box(2.297, y, -2.141, 5.676, .039, .467, "d7c6a9")
    for j in range(24):
        x = -.218+.213*j
        h = .122+.023*((3*i+j)%5)
        box(x, y+.02+h/2, -2.095, .163, h, .117,
            ("dfcab3", "7c9a95", "e1dace", "b6c7d0", "b68a71", "938962")[(j*3+i*j+i)%6])
part("Shelves")

# Square black sections, a roller housing and stone window bases.
for a, b in ((-.579, door-.632), (door+.632, 5.221)):
    block(a, b, -.118, .342, -.783, .129, light)
    block(a, b, .341, .411, -.72, .153, lead)
    block(a, b, .401, .483, -.591, .124, iron)
    for x in (a+.044, (a+b)/2, b-.044):
        box(x, 1.617, .073, .082, 2.462, .123, iron)
    for h in (.475, 2.759):
        box((a+b)/2, h, .069, b-a, .067, .163, black)
    box((a+b)/2, 1.199, -.408, b-a-.324, 1.571, .12, "303539")
    for i in range(4):
        y = .527+.355*i
        box((a+b)/2, y, -.282, b-a-.296, .042, .257, sand)
        for j in range(8):
            x = (a+b)/2+.224*(j-3.5)
            h = .177+((i-j)%3)*.035
            box(x, y+h/2+.025, -.246, .153, h, .116,
                ("6b8477", "c4d2d3", "d2ab81", "d1c6b7", "7597b3")[(j+3*i)%5])
            box(x, y+.111, -.184, .133, .069, .019, "f0e2d4")
box(2.306, 2.817, .091, 5.819, .126, .248, steel)
box(door, 2.711, .162, 2.419, .237, .306, "3d4144")
box(door, 2.598, .241, 2.347, .053, .108, black)
for s in (-1, 1):
    x = door+s*.624
    box(x, 1.56, -.628, .093, 2.513, .122, iron)
    for y in (.378, 2.641):
        box(x, y, -.252, .089, .108, .637, iron)
box(door, 2.594, -.617, 1.23, .144, .124, iron)
box(door, .375, -.612, 1.243, .145, .128, iron)
box(door, 1.234, -.557, 1.185, .046, .05, black)
rod((door+.431, 1.178, -.446), (door+.431, 1.782, -.446), .021, brass)
for y in (1.263, 1.681):
    box(door+.431, y, -.501, .044, .044, .142, silver)
box(door-.079, 1.97, -.571, .287, .311, .041, cream)
for i in range(5):
    box(door-.081, 2.03-.033*i, -.546, .171, .011, .012, steel)
part("Shop")

# Keep the small ramp between paired metal rails, its slope rising
# from the pavement to the sill behind the glass returns.
profile = [(.393, .102), (.393, .125), (-.539, .312), (-.681, .312), (-.681, .044)]
add([(x, y, d) for x in (door-.605, door+.605) for d, y in profile],
    [(i, i+5, (i+1)%5+5, (i+1)%5) for i in range(5)]
    + [tuple(range(5)), tuple(reversed(range(5, 10)))], "818383")
for i in range(13):
    d = .336-.064*i
    box(door, .127+(.393-d)*.2, d, 1.133, .009, .013, "b4b1a6")
for s in (-1, 1):
    x = door+s*.582
    rod((x, .113, .328), (x, 1.194, .328), .028, lead)
    rod((x, .125, .328), (x, .163, .328), .071, steel)
    rod((x, 1.189, .346), (x, 1.189, -.485), .026, silver)
    rod((x, .918, -.483), (x, 1.189, -.483), .024, steel)
part("Ramp")

# Light from the street on the glazed returns and the entrance.
for a, b in ((-.575, door-.657), (door+.657, 5.163)):
    box((a+b)/2, 1.612, .061, b-a, 2.315, .019, "49697b")
for s in (-1, 1):
    box(door+s*.635, 1.527, -.282, .029, 2.311, .646, "475963")
box(door, 1.475, -.607, 1.148, 2.176, .019, "30434a")
part("Screen")

# Window signs sit inside the glazing. Keep the name from the current
# shopfront, using original shapes in place of product advertisements.
for x, colour in ((.04, "60788e"), (4.626, "8c5d58")):
    box(x, 1.612, -.081, .876, 2.071, .024, "dae0e0")
    add([(x-.434, .579, -.064), (x+.434, .579, -.064), (x+.434, 1.818, -.064),
         (x-.434, 1.303, -.064)], [(0, 1, 2, 3)], colour)
    add([(x-.434, .579, -.061), (x-.174, .579, -.061), (x+.434, 1.351, -.061),
         (x+.434, 1.71, -.061)], [(0, 1, 2, 3)], "354c64")
    disc(x-.057, 1.221, -.058, .226, "b78463")
    disc(x+.037, 1.222, -.054, .174, "d3cec2")
    disc(x, 2.16, -.048, .408, white)
    box(x, 2.249, -.027, .242, .077, .012, "49825d")
    box(x, 2.249, -.026, .077, .242, .012, "49825d")
    sign("DELENDEKER", x, 2.022, -.016, .656, .078, "2c4232")
part("Posters")

# A single projecting green cross on the masonry over the left bay.
# Narrow dark centres leave a bright double border from both approaches.
x, y, d = .19, 3.378, .812
box(x, y, .207, .244, .297, .194, steel)
box(x, y, .419, .117, .178, .434, black)
box(x, y, d, .128, .786, .319, black)
box(x, y, d, .128, .321, .785, black)
box(x+.441, 3.183, .157, .298, .213, .047, white)
disc(x+.441, 3.216, .186, .05, "365248")
sign("APOTHEEK", x+.441, 3.121, .189, .217, .033, iron)
part("Cross")
for u in (.267, 2.37, 4.472):
    box(u, 2.777, -1.172, .158, .019, 1.145, warm)
for s in (-1, 1):
    for offset, size, w, colour in ((.076, .718, .264, "32d97c"),
                                      (.088, .637, .183, "104a2c"),
                                      (.101, .583, .124, "1bb662")):
        box(x+s*offset, y, d, .012, size, w, colour)
        box(x+s*offset, y, d, .013, w, size, colour)
part("Led")
for pane in panes:
    box(*pane)
part("Glass")


for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Delendeker.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
