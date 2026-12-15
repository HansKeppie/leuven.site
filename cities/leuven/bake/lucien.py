"""Lucien Leuven (King), Werkhuizenstraat 1.
blender -b --factory-startup --python cities/leuven/bake/lucien.py
"""
from math import atan, ceil, cos, hypot, pi, sin
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, vertices
from display_bicycle import bicycle, ring

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# X increases along Werkhuizenstraat away from Diestsesteenweg.
# Rotate a batch of vertices to place it on the short, north elevation.
left, right, door = -4.81, 15.44, -2.16
stone, concrete, zinc = "9a968c", "bfbcac", "afafaa"
ink, steel, wood, glass = "161e24", "43464a", "bd8e57", "475366"
cream, white, magenta = "eee4d3", "fffaf1", "c15f7a"


def north(start):
    move(start, left, 0, 0, -pi/2)


def rail(x, h, z, end, top, length, height=1.031, spacing=.146):
    n = ceil(hypot(length-z, end-x)/spacing)
    for i in range(n+1):
        t = i/n
        box(x+(end-x)*t, h+(top-h)*t+height*.5, z+(length-z)*t, .034, height, .038, zinc)
    for y in (.14, height):
        rod((x, h+y, z), (end, top+y, length), .028, zinc)


# Five risers on the corner. A long ramp reaches the same landing
# from the square. Rails follow the floor heights of fittedFrontSteps.
box(-5.985, .037, -1.93, 2.329, 1.266, 4.197, concrete)
for i in range(5):
    y = -.155+.165*(i+1)
    x = -8.89+.35*(i+.5)
    box(x, (y-.46)/2, -1.93, .35, y+.46, 4.197, stone)
    box(x-.152, y-.018, -1.931, .069, .037, 4.18, zinc)
start = len(vertices)
box(-11.034, .128, 1.149, 14.06, .192, 2.296, concrete, atan(.887/14.012))
north(start)
rail(-7.11, -.217, -18.04, -7.11, .67, -4.028)
for d in (-4.028, .167):
    rail(-8.89, -.143, d, -7.14, .682, d)
rail(-7.14, .68, .167, left, .68, .167)
for d in (-4.028, .167):
    for y in (.347, .784):
        rod((-8.927, y-.135, d), (-7.149, y+.703, d), .031, zinc)
# The side service strip descends behind a concrete parapet.
box(5.33, .033, .872, 20.171, 1.268, 1.72, stone)
rail(left, .687, 1.692, right, .687, 1.692)
for i in range(4):
    x = 4.713+i*2.801
    box(x, .427, 1.731, 2.4, .363, .043, steel)
    for j in range(6):
        box(x, .294+j*.056, 1.764, 2.407, .017, .024, zinc)
rail(left, .687, .167, left, .687, 1.692)
save("LucienKing_Steps")

# A deep concrete canopy runs across the showroom and the landing.
box(3.128, 5.263, -8.132, 24.717, .303, 19.906, "bfb7a5")
box(3.128, 5.411, -8.132, 24.746, .048, 19.942, "878375")
box(3.128, 5.089, -8.132, 24.588, .051, 19.789, "d3cbbb")
box(5.372, .046, -8.991, 20.36, 1.248, 18.117, "b4a894")
box(15.427, 2.676, -8.936, .176, 5.78, 17.942, cream)
box(5.357, 8.407, -8.945, 20.287, 6.135, 17.967, steel)
box(5.357, 11.51, -8.945, 20.43, .132, 18.129, zinc)
# The third storey is set back from the corner balcony.
box(5.347, 13.119, -13.468, 20.261, 3.124, 9.036, steel)
box(5.347, 14.714, -13.468, 20.438, .091, 9.158, zinc)
for y in (8.468, 11.445):
    box(5.331, y, -8.961, 20.463, .067, 18.238, zinc)
box(4.637, 14.933, -11.9, 2.34, .934, 1.638, concrete)
save("LucienKing_Shell")

# Vertical coloured strips surround the narrow windows on each side.
colours = {"B": "23539a", "W": "dce6e6", "C": "85d3e2", "G": "7ebf59",
           "T": "2398a7", "R": "d34149", "Y": "f4cc4b", "A": "5b9cc9"}
lights = []


def band(a, b, y, sequence, d, angle=0):
    scale = (b-a)/sum(.29 if code in "RY" else 1 for code in sequence)
    first = len(vertices)
    for code in sequence:
        width = scale*(.29 if code in "RY" else 1)
        x = a+width/2
        box(x, y+1.505, d, width-.014, 3.008, .124, colours.get(code, "e0dfd5"))
        if code == "w":
            lights.append((x, y+.078, width-.146, d+.096, angle))
            box(x, y+2.716, d+.092, width-.078, .094, .117, zinc)
            for dx in (-1, 1):
                box(x+dx*(width-.083)/2, y+1.365, d+.109, .057, 2.691, .088, white)
            if angle != pi or -13.1 < x < 2.4:
                rail(x-width*.46, y+.09, d+.224, x+width*.46, y+.09, d+.224)
        a += width
    if angle == pi:
        move(first, 0, 0, 0, pi)
    elif angle:
        north(first)


band(-18.018, .072, 5.431, "CBWTRCwBwCYwAGB", .203, -pi/2)
band(-18.018, .072, 8.481, "TBYCwGwYCwAWRwwC", .203, -pi/2)
band(-18.028, -8.901, 11.563, "GYCwAwCG", .203, -pi/2)
band(left-.216, right, 5.431, "BCwGRCwBGTwYAwCwB", .097)
band(left-.216, right, 8.481, "BTwBRGCwACwBwYCGA", .097)
band(left-.216, right, 11.563, "GWCwGTBwYCwTBAWC", -8.896)
for y, seq in ((5.431, "wwCBwBGYCwBGTwTRww"), (8.481, "wwGBwCTAwGTBCwYAGww"),
               (11.563, "wwYACwGCwBTAwCGww")):
    band(-15.437, 4.903, y, seq, 18.023, pi)
save("LucienKing_Panels")
for x, y, width, d, angle in lights:
    start = len(vertices)
    box(x, y+1.293, d, width, 2.587, .041, glass)
    if angle == pi:
        move(start, 0, 0, 0, pi)
    elif angle:
        north(start)
save("LucienKing_Glass")

for y, x, solid in ((5.473, -4.216, True), (8.514, -2.15, False)):
    box(-5.743, y, x, 1.484, .178, 2.981, concrete)
    if solid:
        box(-6.457, y+.56, x, .134, .961, 2.951, stone)
    else:
        rail(-6.434, y+.075, x-1.42, -6.434, y+.075, x+1.42)
    for signum in (-1, 1):
        rail(-6.41, y+.075, x+signum*1.42, -5.05, y+.075, x+signum*1.42)
save("LucienKing_Balconies")

# Blauwputplein. Align the entrance apron with the height of the shop
# floor and let its other three sides taper down to the packed square.
add([(-.5, .67, -18.04), (14.55, .67, -18.04), (14.55, .67, -20.95), (-.5, .67, -20.95),
     (-4.86, -.25, -18.04), (18.81, -.25, -18.04), (18.81, -.25, -26.34), (-4.86, -.25, -26.34)],
    [(0, 1, 2, 3), (3, 2, 6, 7), (0, 3, 7, 4), (2, 1, 5, 6)], concrete)
for x in (-3.57, 14.22):
    for y in (5.483, 8.534, 11.573):
        box(x, y, -18.677, 2.381, .167, 1.286, concrete)
        rail(x-1.159, y+.059, -19.288, x+1.159, y+.059, -19.288)
        for side in (-1, 1):
            rail(x+side*1.142, y+.068, -19.291, x+side*1.142, y+.068, -18.022)
save("LucienKing_Plaza")

# The upper show bikes hang over a second row in the deep front window.
for d in (-4.2, -10.6, -16.3):
    for x in (-2.718, 6.304 if d < -15 else 4.52, 11.84):
        box(x, 2.894, d, .291, 4.445, .29, wood)
    box(5.444, 4.879, d, 19.927, .205, .152, steel)
# A service bench with tool drawers sits behind the front display.
for x in (2.31, 4.05, 5.79):
    box(x, 1.181, -6.712, 1.656, 1.048, 1.183, steel)
    box(x, 1.743, -6.717, 1.752, .092, 1.336, wood)
    for j in range(4):
        box(x, .858+j*.233, -6.108, 1.553, .215, .035, "476476")
        box(x, .918+j*.233, -6.074, 1.398, .038, .046, zinc)
for x in (2.47, 5.612):
    box(x, 2.13, -6.971, .072, .733, .074, ink)
    box(x, 2.398, -6.872, .585, .421, .074, ink)
    box(x, 2.398, -6.821, .508, .347, .027, "a9b5b4")
for x in (8.766, 12.856):
    for j in range(5):
        box(x, 1.091+j*.666, -14.935, 3.903, .081, .683, wood)
        for i in range(6):
            paint = ("913d27", "26646a", "917054", "e1b748", "314348")[(i+j*3) % 5]
            box(x-1.534+i*.618, 1.363+j*.666, -14.972, .513, .437, .554, paint)
for d in (-15.679, -12.56, -9.375, -6.614):
    box(-3.677, 1.947, d, .582, .133, 2.047, zinc)
    for i in (-1, 1):
        rod((-3.731, 1.978, d+.783*i), (-3.731, 5.174, d+.783*i), .022, steel)
save("LucienKing_Showroom")
for d in (-4.2, -10.6, -16.3):
    for x in (-3.83, .67, 5.318, 9.94, 14.16):
        box(x, 4.77, d, 2.69, .047, .159, "f9dea5")
save("LucienKing_Led")
start = len(vertices)
for i, d in enumerate((-15.679, -12.56, -9.375, -6.614)):
    bicycle(d, 2.018, ("e9794c", "4997a1", "edb52e", "95b46b")[i], i % 2, -1.133)
    bicycle(d+.158, .684, ("577ca9", "ead4a6", "ad5549", "86b2bf")[i], (i+1) % 2, -1.053)
north(start)
for x, colour in ((-3.432, "dd8439"), (7.071, "c4cce1"), (11.231, "3b9491")):
    bicycle(x, .683, colour, False, -.987)
for x, colour in ((-.62, "91c48a"), (8.723, "d49d63")):
    bicycle(x, .683, colour, True, -16.789)
save("LucienKing_Bicycles")

# Black glazing bars, double doors near the corner, and white panels
# around the service room on the long side.
for a, b, count, turn in ((-18.0, .084, 18, True), (left-.211, right, 21, False)):
    start = len(vertices)
    for i in range(count+1):
        x = a+(b-a)*i/count
        if turn and -3.2 < x < -1.14:
            continue
        box(x, 2.853, .156, .068 if i % 6 else .151, 4.477, .123, ink)
    for h in (.727, 5.014):
        box((a+b)/2, h, .137, b-a+.095, .137, .142, ink)
    if turn:
        north(start)
for x in (-.43, 7.112):
    box(x, 2.278, .161, 3.809, 3.132, .137, "939da1")
    for i in range(4):
        box(x-1.422+.948*i, 2.28, .23, .933, 3.092, .053, "d7d9d3")
box(12.217, 2.287, .155, 6.477, 3.146, .129, "d8d8d3")
start = len(vertices)
for x in (door-1.016, door, door+1.016):
    box(x, 2.878, .179, .119, 4.464, .181, ink)
for h in (.741, 3.153):
    box(door, h, .174, 2.129, .169, .182, ink)
for side in (-1, 1):
    x = door+side*.151
    rod((x, 1.519, .352), (x, 2.061, .352), .023, zinc)
    for h in (1.533, 2.045):
        rod((x, h, .212), (x, h, .352), .021, zinc)
north(start)
for i in range(-8, 12):
    x = 3.82+i*1.041
    box(x, 2.849, -18.018, .081 if i else .117, 4.449, .113, ink)
for y in (.711, 5.011):
    box(5.244, y, -18.045, 20.429, .101, .132, ink)
box(3.82, 3.165, -18.027, 2.122, .131, .146, ink)
for x in (3.645, 3.995):
    rod((x, 1.716, -18.146), (x, 2.279, -18.146), .025, steel)
save("LucienKing_Frames")

box(5.212, 2.851, .105, 20.498, 4.424, .019, "334c56")
box(5.209, 2.851, -18.007, 20.486, 4.424, .019, "334c56")
start = len(vertices)
box(-8.964, 2.851, .214, 18.169, 4.424, .019, "2b4961")
north(start)
save("LucienKing_Screen")

# Heem strips and Lucien lettering are separate on the glass. The
# round projecting sign reads from either approach on Diestsesteenweg.
def heem(x):
    box(x, 2.859, .235, .697, 4.204, .043, magenta)
    start = len(vertices)
    sign("Heem", 0, 0, .271, 1.674, .47, cream)
    for i in range(start, len(vertices)):
        u, v, h = vertices[i]
        vertices[i] = (x-h, v, 2.631+u)
    for i in range(5):
        box(x, 1.394+.081*i, .263, .476, .049, .022, cream)


def word(x, y, z, width, colour):
    # Fine italic lettering inside the round frame.
    start = len(vertices)
    sign("Lucien", 0, 0, z, width, .262*width, colour)
    for i in range(start, len(vertices)):
        u, v, h = vertices[i]
        vertices[i] = (x+u+.25*h, v, y+h+.076*u)
    rod((x-.46*width, y-.197*width, z), (x+.445*width, y-.151*width, z), width*.012, colour)


heem(-3.68)
start = len(vertices)
for x in (-17.462, -.475):
    heem(x)
word(-9.585, 2.923, .267, 2.519, white)
box(door+.5, 1.617, .237, .568, .374, .019, "252623")
sign("1", door+.495, 1.607, .253, .118, .195, white)
north(start)
rod((-8.79, 4.836, -13.27), (-8.79, 5.127, -13.27), .066, ink)
for angle in (0, pi):
    start = len(vertices)
    # The disc and its text share the same plane on both sides.
    ring(0, 0, .041, .531, .027, ink, count=48)
    add([(.511*cos(i*pi/24), .511*sin(i*pi/24), .054) for i in range(48)],
        [tuple(range(48))], white)
    word(0, 0, .064, .832, ink)
    move(start, -8.79, 4.331, -13.27, angle)
save("LucienKing_Letters")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/LucienKing.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
