"""AS Hair Concept, Heerstraat 9 in Herent.
blender -b --factory-startup --python cities/leuven/bake/hairconcept.py
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(289)
left, corner, right = -2.996, 2.958, 8.969
inset, depth = -4.132, -15.942
west, east = -2.463, -.215
eave, ridge = 3.414, 6.784
cross = -7.413
brick, clay, zinc, lead = "b9a59a", "795756", "928f8b", "454042"
wood, umber, ink, linen = "805a4d", "462c26", "19181b", "e5e3dd"
blue, steel, teal, stone = "43485a", "bdc1bb", "366565", "888281"
headers = ["af9487", "83665b", "9e8178", "a68978", "76655c", "9f8875"]


def grade(x, d):
    return min(.174, max(.045+.00926*x-.01064*d, .031+.01552*x-.00528*d))


def block(a, b, low, top, start, stop, colour):
    box((a+b)/2, (low+top)/2, (start+stop)/2, b-a, top-low, stop-start, colour)


def face(points, colour):
    add(points, [tuple(range(len(points)))], colour)


def beam(a, b, d, h, depth, col):
    x, y = a
    u, v = b
    box((x+u)/2, (y+v)/2, d, hypot(x-u, y-v), h, depth, col, atan2(v-y, u-x))


def paving(plan, col, h=0):
    face([(x, grade(x, d)+h, d) for x, d in plan], col)


# The windows in the tile sit in one long wall. Only the salon and
# the garage project as far as the gable. Preserve the rear footprint.
block(left, corner, -.224, eave, inset, -2.345, brick)
block(left, west, -.224, 2.357, -2.345, 0, brick)
block(east, .281, -.224, 2.357, -2.345, 0, brick)
block(.281, 2.474, -.224, 2.357, -2.345, -.134, brick)
block(2.474, corner, -.224, 2.357, -2.345, 0, brick)
block(left, corner, 2.357, eave, -2.345, 0, brick)
block(west, east, -.225, .117, -2.345, 0, brick)
face([(left, eave, 0), (corner, eave, 0), (0, ridge, 0)], brick)
block(left, right, -.22, eave, -10.694, inset, brick)
for x in [left, right]:
    face([(x, eave, inset), (x, eave, -10.694), (x, ridge, cross)], brick)
block(left, right, -.176, 3.009, -14.68, -10.694, brick)
for x in [1.667, 5.816]:
    box(x, 5.722, -6.871, .541, 2.871, .656, brick)
# A shallow splayed end to the rear wing.
tail = [(1.485, -14.68), (2.628, depth), (7.785, depth), (right, -14.68)]
for (x, d), (u, v) in zip(tail, tail[1:]):
    face([(x, .068, d), (u, .068, v), (u, 3.008, v), (x, 3.008, d)], brick)
# The low square postbox is separate from the three timber posts.
box(5.977, .551, 5.248, .602, .949, .457, "a58d81")
save("HairConcept_Brick")

# The transverse ridge meets the gable over the parking bays.
# The short planes meet the continuous ridge down the valleys.
for s in [-1, 1]:
    x = 3.153*s
    face([(0, ridge, .164), (x, eave-.169, .164), (x, eave-.169, -3.952), (0, ridge, cross)], clay)
    beam((0, ridge), (x, eave-.169), .145, .101, .175, "583832")
    for j in range(1, 19):
        t = j/19
        rod((x*t, ridge-3.539*t, .131), (x*t, ridge-3.539*t, .271), .055, clay, 9)
for d in [-3.952, -10.874]:
    face([(-3.155, eave-.169, d), (9.119, eave-.169, d), (9.119, ridge, cross), (-3.155, ridge, cross)], clay)
rod((0, ridge+.029, .263), (0, ridge+.029, cross), .088, clay)
rod((-3.219, ridge+.026, cross), (9.164, ridge+.026, cross), .086, clay)
save("HairConcept_Tile")

# Thin lips at the lower edges of the overlapping courses.
for j in range(1, 21):
    t = j/21
    y = ridge-3.539*t
    front = cross+3.461*t
    rear = cross-3.461*t
    x = 3.153*t
    box(2.982, y, rear, 12.273, .033, .035, "65423a")
    box((x+9.119)/2, y, front, 9.119-x, .034, .039, "62413b")
    box(-(x+3.155)/2, y, front, 3.155-x, .034, .039, "5c423c")
    for u in [-x, x]:
        box(u, y, (front+.151)/2, .041, .032, .151-front, "60413b")
for x in [left-.09, corner+.132]:
    box(x, eave-.101, -1.891, .176, .131, 4.229, lead)
    rod((x+.056, .031, .021), (x+.056, eave-.098, .021), .044, zinc)
    for y in [.321, 1.655, 3.134]:
        turned(x+.056, y, .021, [(0, .051), (.054, .051)], lead)
for x in [left-.09, right+.092]:
    for d in [-3.952, -10.874]:
        rod((x, ridge-.026, cross), (x, eave-.183, d), .083, "684137")
box(5.923, eave-.166, -4.011, 6.356, .162, .153, lead)
box(2.963, eave-.152, -10.819, 12.117, .144, .159, lead)
rod((8.874, .038, inset+.065), (8.874, eave-.153, inset+.065), .051, zinc)
for x in [1.667, 5.816]:
    box(x, 7.188, -6.873, .628, .093, .759, lead)
    box(x, 5.919, -6.493, .682, .079, .148, steel)
    for t in [-.298, .298]:
        rod((x+t, 5.917, -6.472), (x+t, 6.608, -7.173), .037, zinc)
box(5.977, 1.034, 5.248, .708, .078, .532, stone)
box(5.977, .798, 5.481, .409, .279, .021, steel)
box(5.977, .889, 5.494, .314, .046, .009, ink)
box(2.976, 3.006, -12.722, 12.061, .082, 4.011, lead)
face([(x, 3.043, d) for x, d in tail], lead)
save("HairConcept_Eaves")

# Wood battens in the second bay, dark jambs and one central catch.
box(1.377, 1.219, -.119, 2.191, 2.329, .042, umber)
for j in range(19):
    box(.338+j*.1155, 1.217, -.085, .108, 2.244, .032,
        rng.choice([wood, "825a4b", "775349", "845748"]))
box(1.375, .746, -.061, .069, .209, .029, ink)
rod((1.375, .721, -.033), (1.375, .828, -.033), .018, lead)
box(1.375, .073, -.011, 2.22, .052, .241, stone)
save("HairConcept_Garage")


def lintel(x, y, w, h=.219):
    n = round(w/.072)
    box(x, y+h/2, .006, w, h, .019, "c4b8ac")
    for j in range(n):
        box(x-w/2+w*(j+.5)/n, y+h/2, .018, w/n-.013, h-.018, .013, rng.choice(headers))


def window(x, y, w, h, d=0, angle=0):
    start = len(vertices)
    box(0, 0, .023, w, h, .063, umber)
    for j in [-1, 1]:
        box(j*w*.232, 0, .057, w*.397, h-.102, .021, "bfc2c1")
        for k in range(6):
            box(j*w*.232+w*(k-2.5)*.064, 0, .072, .034, h-.106, .012, "f4f3f0")
        box(j*w*.232, -h*.311, .083, w*.397, h*.279, .006, "b3aca5")
    box(0, -h/2, .092, w+.191, .061, .199, lead)
    lintel(0, h/2, w+.067)
    move(start, x, y, d, angle)


lintel(0, 2.357, 5.084)
for x in [-2.496, 2.496]:
    box(x, 2.474, .026, .175, .227, .038, stone)
window(-.008, 4.494, 1.181, 1.208)
for x in [5.684, 7.633]:
    window(x, 1.812, 1.29, 1.229, inset)
for y in [1.771, 4.497]:
    for x, sign_ in [(left, -1), (right, 1)]:
        window(x, y, 1.095, 1.174, cross, sign_*pi/2)
window(left, 1.681, 1.057, 1.061, -2.217, -pi/2)
box(3.742, 1.319, inset+.039, .993, 2.271, .069, umber)
box(3.742, 1.293, inset+.088, .854, 2.064, .052, "663e33")
for y in [.494, 1.12, 1.59]:
    box(3.742, y, inset+.123, .823, .427, .053, "724339")
box(3.742, 2.073, inset+.137, .762, .362, .056, "412e27")
for x in [3.402, 3.742, 4.082]:
    beam((3.742, 1.867), (x, 2.254), inset+.178, .027, .031, wood)
box(3.742, 1.254, inset+.175, .065, .174, .058, ink)
box(3.742, .193, inset+.182, 1.141, .109, .463, stone)
box(4.516, 2.153, inset+.087, .108, .229, .131, ink)
turned(4.516, 1.943, inset+.211, [(0, .026), (.093, .083), (.239, .07)], linen, 6)
turned(4.516, 2.182, inset+.211, [(0, .109), (.092, .021), (.129, .017)], ink, 6)
sign("9", 4.587, 1.699, inset+.049, .072, .107, lead)
save("HairConcept_House")

for x in [west+.03, east-.03]:
    box(x, 1.242, -.069, .061, 2.236, .097, teal)
for y in [.132, 2.318]:
    box(-1.339, y, -.062, 2.231, .052, .116, lead)
box(-1.329, 1.239, -.061, .012, 2.191, .025, ink)
box(-1.418, 2.266, -.041, .082, .087, .047, teal)
for x, y in [(-2.223, 1.707), (-2.326, 1.476)]:
    rod((x, y, -.076), (x, y, -.029), .028, lead)
box(-1.339, .092, .068, 2.302, .067, .28, "79736e")
box(-1.339, .131, .036, 2.24, .034, .078, zinc)
save("HairConcept_Door")
face([(west, .127, -.084), (east, .127, -.084), (east, 2.358, -.084), (west, 2.358, -.084)], "6c8686")
save("HairConcept_Screen")

# A shallow display behind the glass. Keep the mat and the passage
# beside the chair clear. No large sign is visible on the frontage.
box(-1.339, .126, -1.239, 2.233, .043, 2.229, "ccc1a9")
box(-.808, .152, -.421, .617, .016, .412, ink)
box(-1.339, 2.299, -1.293, 2.233, .042, 2.108, linen)
box(west+.014, 1.197, -1.314, .046, 2.222, 2.143, "abac9e")
box(east-.014, 1.197, -1.314, .046, 2.222, 2.143, "9e9282")
box(-1.328, .556, -2.146, 2.162, .782, .378, "b18663")
box(-1.328, .964, -2.128, 2.171, .061, .473, ink)
for x in [-2.195, -1.627, -1.063, -.489]:
    box(x, .551, -1.943, .464, .697, .037, "ae8262")
    box(x, .838, -1.916, .194, .019, .027, steel)
for j in range(2):
    y = 1.353+j*.417
    box(-.572, y, -2.215, .616, .034, .191, "77583f")
    for k in range(4):
        x = -.809+k*.156
        h = rng.uniform(.194, .324)
        turned(x, y+.018, -2.178, [(0, .036), (h*.81, .039), (h*.879, .016), (h, .018)],
               rng.choice([wood, "658892", "ac8b5a", "ded6c9"]), 7)
        box(x, y+h*.41, -2.141, .049, .064, .011, linen)
turned(-1.366, .152, -1.613, [(0, .111), (.318, .103), (.333, .116), (.347, .103)], steel)
box(-1.366, .178, -1.496, .082, .026, .048, ink)
# Swivel chair with a small hydraulic base, polished arms and foot bar.
start = len(vertices)
turned(0, .151, 0, [(0, .236), (.031, .253), (.047, .073), (.386, .042)], zinc)
box(0, .511, 0, .497, .084, .488, umber)
box(0, .573, .012, .54, .102, .521, ink)
box(0, .827, -.236, .557, .427, .086, ink)
box(0, 1.034, -.237, .521, .059, .071, lead)
for x in [-.283, .283]:
    rod((x, .529, .147), (x, .776, .147), .016, steel)
    rod((x, .774, -.246), (x, .776, .156), .016, steel)
    box(x, .796, -.031, .041, .043, .325, ink)
    rod((x, .521, .159), (x, .307, .463), .012, zinc)
rod((-.303, .301, .461), (.303, .301, .461), .019, steel)
move(start, -1.991, 0, -.812, .776)
save("HairConcept_Salon")
box(-1.339, 1.231, -2.298, 2.217, 2.146, .044, "4c4744")
box(-1.625, 1.497, -2.247, 1.072, .928, .041, blue)
save("HairConcept_Glass")

# Timber gate behind the side path. The chain-link follows the
# clipped hedge out to the black railing at the pavement.
for i in range(17):
    x = -6.21+i*.189
    box(x, .554, -8.817, .149, 1.186, .061, rng.choice(["988c7e", "b2a593", "a79889"]))
for y in [.34, .857]:
    box(-4.661, y, -8.873, 3.32, .081, .081, lead)
box(-4.711, .766, -8.755, .081, .199, .067, lead)
for x in [-9.379, -7.869, -6.393]:
    turned(x, -.184, 5.017, [(0, .061), (1.365, .061), (1.442, .082), (1.483, .03)], ink)
for y in [.115, .887, 1.081]:
    box(-7.886, y, 5.017, 2.936, .028, .038, ink)
for i in range(19):
    x = -9.263+i*.153
    turned(x, -.161, 5.017, [(0, .012), (1.341, .012), (1.368, .041), (1.437, .002)], ink, 5)
for i in range(8):
    rod((-6.18, -.101, 5.037-1.971*i), (-6.18, .911, 5.037-1.971*i), .019, teal)
for i in range(113):
    d = -8.766+i*.115
    for s in [-1, 1]:
        rod((-6.163, -.063, d), (-6.163, .889, d+s*.452), .004, lead, 3)
for x, d in [(-2.733, 5.112), (6.453, 5.437), (8.347, 5.522), (10.251, 5.605)]:
    box(x, grade(x, d)+.305, d, .167, .684, .161, "776959")
    box(x-.056, grade(x, d)+.286, d+.081, .011, .571, .007, "655945")
turned(9.737, .022, 5.879, [(0, .103), (.589, .091), (6.534, .048)], zinc)
rod((9.736, 6.538, 5.879), (9.737, 6.653, 6.717), .083, lead)
box(9.735, 6.553, 6.421, .167, .049, .614, linen)
box(9.376, .356, 5.606, .323, .541, .281, "b2afa6")
save("HairConcept_Boundary")

box(-6.516, .791, -1.968, .617, 1.764, 13.892, "606135")
for i in range(27):
    oval(-6.513, 1.613, 4.712-i*.518, .319, rng.uniform(.084, .151), .387, "737d41", 6)
for i in range(25):
    x, d = rng.uniform(4.527, 5.438), rng.uniform(1.908, 2.601)
    oval(x, grade(x, d)+.314, d, .247, rng.uniform(.177, .312), .235, rng.choice(["48552f", "5a6f45"]), 6)
    if i % 2:
        oval(x, grade(x, d)+.585, d, .073, .079, .091, rng.choice(["b12043", "c52a58", "dd4164"]), 6)
for i in range(327):
    a = rng.random()*pi*2
    x, d = cos(a), sin(a)
    k = rng.uniform(.13, .947)
    y = grade(9.617, 4.478)
    h = y+1.547-k*.786+rng.uniform(-.149, .091)
    def blade(u, v, t):
        return 9.617+x*u-v*d, t, 4.478+d*u+v*x
    face([blade(k*.419, -.052, y), blade(k*.484, .051, y), blade(k, .038, h-.149),
          blade(k*1.23, .008, h-.283), blade(k, -.036, h-.137)], rng.choice(["8e8d5a", "9ea763", "637244", "737843"]))
save("HairConcept_Topiary")

# The concrete blocks of the drive are smaller than the running
# paving along Heerstraat. Follow the road's slight skew across the drive.
def edge(x):
    return 5.704+.037*x


def strip(a, b, near, far, col, h=0):
    paving([(a, near), (a, far), (b, far), (b, near)], col, h)


strip(-9.389, -3.003, -8.826, 5.14, "777b52")
strip(2.927, 11.521, inset, 5.994, "787949")
strip(4.58, 6.619, -3.921, 3.164, "8e7456", .014)
strip(-4.219, left, -8.816, 1.105, "a79a8d", .018)
strip(2.817, 4.422, inset, .334, "a69682", .024)
paving([(-4.219, -.173), (-4.219, 1.105), (-2.85, 1.593), (-2.85, edge(-2.85)),
        (5.884, edge(5.884)), (3.238, 1.042), (3.238, -.173)], "998f88", .025)
for j in range(35):
    d = -.061+.167*j
    a = -2.849 if d > 1.593 else -4.215+max(0, d-1.023)*2.59
    b = 3.19+max(0, d-1.168)*.531
    strip(a, b, d, d+.011, "675f59", .031)
    for i in range(23):
        x = a+i*.378+(j % 2)*.189
        if x+.011 < b:
            strip(x, x+.011, d, d+.164, "887f75", .031)
a, b = -9.728, 11.786
paving([(a, edge(a)), (a, edge(a)+1.312), (b, edge(b)+1.312), (b, edge(b))], "b4aca0", .037)
for j in range(6):
    d = .197+j*.191
    paving([(a, edge(a)+d), (a, edge(a)+d+.01), (b, edge(b)+d+.01), (b, edge(b)+d)], "948b81", .041)
for i in range(73):
    x = a+i*.295
    paving([(x, edge(x)), (x, edge(x)+1.155), (x+.011, edge(x)+1.155), (x+.011, edge(x))], "948b81", .042)
save("HairConcept_Footway")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/HairConcept.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
