"""Naturel Haarstudio, Pleinstraat 8 in Holsbeek.
blender -b --factory-startup --python cities/leuven/bake/naturel.py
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
rng = Random(329)
ink, lead, pewter, zinc = "1b1b20", "3e424b", "8d9198", "a6a7a9"
brick, lintel, chalk, milk = "ac6e59", "935644", "e1e2de", "ecebe4"
silver, shell, blue, paint = "b9c0c2", "d7d2c7", "344353", "ebe8db"
trees = [(-5.054, .947, 1.363, 3.784), (4.526, .88, 1.029, 3.746), (9.911, 7.112, 1.047, 3.818)]
left, right, back = -3.228, 3.263, -3.018


def grade(x, d):
    return .047+.01033*x-.00963*d


def block(l, r, a, b, d, f, col):
    box((l+r)/2, (a+b)/2, (d+f)/2, r-l, b-a, f-d, col)


def face(points, col):
    add(points, [tuple(range(len(points)))], col)


def beam(a, b, d, h, depth, col):
    x, y = a
    u, v = b
    box((x+u)/2, (y+v)/2, d, hypot(x-u, y-v), h, depth, col, atan2(v-y, u-x))


def paving(plan, col, h=0):
    face([(x, grade(x, d)+h, d) for x, d in plan], col)


# Full-height panel to the left of the window, jointed below the
# horizontal cap. The window band sits behind a narrow dark reveal.
block(left, right, -.211, 3.19, back, -1.196, pewter)
block(left, -1.921, -.214, 3.19, -1.196, -.053, lead)
block(2.982, right, -.214, 3.19, -1.196, -.053, lead)
block(-1.921, 2.982, 2.612, 3.19, -1.196, -.053, lead)
block(-1.921, 2.982, -.223, .106, -1.196, -.053, lead)
block(left-.023, right+.023, 3.181, 3.236, back-.023, .033, ink)
block(left+.062, right-.062, 3.233, 3.251, back+.061, -.062, "53585b")
for a, b in [(left, -2.825), (-2.825, -1.921), (2.982, right)]:
    for low, high in [(.031, 1.343), (1.343, 2.62)]:
        block(a+.006, b-.006, low+.006, high-.006, -.055, .004, pewter)
edges = [left, -2.825, -1.921, -.776, -.423, -.18, .018, 1.437, 2.462, 2.982, right]
for a, b in zip(edges, edges[1:]):
    block(a+.006, b-.006, 2.627, 3.189, -.054, .003, "999ca4")
for x in [left, right]:
    for d in [-.947, -2.032]:
        box(x, 1.624, d, .011, 3.117, .011, lead)
    for y in [1.341, 2.622]:
        box(x, y, -1.51, .009, .013, 3.008, lead)
save("Naturel_Cladding")

# The silver lever is to the left of the last pane. Two shallow
# fanlights over the central windows line up above the poster.
panes = [-1.921, -.641, .552, 1.788, 2.984]
for x in panes:
    box(x, 1.345, -.048, .068, 2.559, .138, ink)
for y in [.115, 2.588]:
    block(-1.937, 3.006, y-.043, y+.043, -.126, .021, ink)
box(.57, 2.283, -.046, 2.423, .049, .103, ink)
for x in [1.861, 2.911]:
    box(x, 1.354, -.033, .059, 2.366, .099, "29292e")
for y in [.213, 2.491]:
    box(2.386, y, -.033, 1.064, .081, .097, ink)
for y in [.336, 1.309, 2.314]:
    turned(2.947, y, .024, [(0, .013), (.093, .013)], silver, 8)
box(1.861, 1.278, .024, .031, .313, .021, silver)
for y in [1.247, 1.391]:
    rod((1.861, y, .029), (1.861, y, .093), .012, silver)
rod((1.861, 1.176, .093), (1.861, 1.466, .093), .014, chalk)
rod((1.762, 1.346, .093), (1.861, 1.346, .093), .012, silver)
box(1.861, 1.008, .027, .022, .038, .017, silver)
box(2.386, .099, .071, 1.203, .031, .131, "99938f")
save("Naturel_Door")
for a, b in zip(panes, panes[1:]):
    face([(a, .13, -.043), (b, .13, -.043), (b, 2.575, -.043), (a, 2.575, -.043)], "a9b5b9")
save("Naturel_Screen")

# An original flat drawing of the pale product poster in bay two.
# Small print becomes lines of ink. No shop name above the front.
box(-.048, 1.495, -.096, 1.032, 1.511, .009, "dce6ec")
for i in range(4):
    for j in range(3):
        box(-.045, 2.091-i*.036-j*.014, -.087, .309-i*.016, .006, .002, "54718d")
for i in range(6):
    box(-.045, 1.905-i*.019, -.087, .656 if i < 5 else .419, .009, .002, "849199")
for i in range(6):
    box(-.326+i*.113, 1.696, -.086, .071, .042 if i % 2 else .025, .003, "445c73")
for x, y, scale, roll, shade in [(-.39, .998, .87, .34, "414972"), (-.175, 1.245, 1.1, .22, "9388ac"),
                                (.088, 1.145, .82, -.21, "7798a8"), (.301, 1.202, .88, .33, "d7ad64")]:
    first = len(vertices)
    w, h = .232*scale, .419*scale
    box(0, 0, -.081, w, h, .006, shade)
    box(0, h*.511, -.081, w*.606, h*.171, .005, "273948")
    box(0, .009, -.075, w*.803, h*.561, .006, "f6f1e7")
    for j in range(4):
        box(0, .041-j*.022, -.071, w*(.311 if j < 2 else .593), .007, .002, blue)
    move(first, x, y, 0)
save("Naturel_Poster")

# Lightly drawn blinds and the suggestion of products behind the
# clear part of the window. Keep this shallow display closed.
box(-1.274, 1.348, -.109, 1.255, 2.429, .015, "b8c5a5")
box(.578, 2.431, -.109, 2.431, .241, .019, "c1cfb1")
box(.511, .094, -.661, 5.041, .051, 1.076, "888179")
box(.668, .455, -.887, 2.715, .703, .373, "c1b6a4")
for y in [.823, 1.362, 1.917]:
    box(.424, y, -.819, 2.122, .036, .239, "885b43")
    for i in range(10):
        x = -.512+i*.206
        h = rng.uniform(.14, .273)
        turned(x, y+.021, -.816, [(0, .051), (h*.81, .049), (h*.9, .022), (h, .022)],
               rng.choice([shell, "9e865a", "787a6d", "b6a597", silver]), 7)
        box(x, y+.514*h, -.771, .067, h*.338, .008, "dedad3")
save("Naturel_Display")

# Number 8 has its own brick gable, white shutters and a sheltered
# door two steps up. Align the front to both corners of the tile.
L, R, roof = -3.661, 3.661, 6.258
dx, dd, angle = 9.8, .641, atan2(.12, 7.32)


def house(name):
    move(0, dx, 0, dd, angle)
    save("Naturel_"+name)


block(L, R, -.213, roof, -9.367, -.562, brick)
block(L, -2.146, -.216, 2.857, -.562, 0, brick)
block(-1.005, R, -.217, 2.857, -.562, 0, brick)
block(L, R, 2.857, roof, -.562, 0, brick)
house("Arcade")

block(-2.141, -1.013, .369, 2.846, -.567, -.491, ink)
box(-1.597, 1.611, -.446, .866, 2.224, .055, "433832")
box(-1.837, 1.584, -.402, .084, 2.018, .021, silver)
box(-1.316, 1.473, -.353, .021, .551, .028, zinc)
for j in range(2):
    block(-2.316+j*.043, -.847-j*.043, .048, .322+.154*j, -.491, .787-.351*j, "92887e")
box(-.762, 1.648, .032, .151, .158, .058, shell)
sign("8", -.762, 1.643, .063, .056, .098, lead)
box(-.681, 1.287, .031, .283, .138, .043, "b8aea6")
box(-2.378, 1.917, .062, .061, .343, .12, ink)
for x, y, w, h in [(-1.714, 4.971, 1.931, 1.194), (1.817, 4.971, 1.886, 1.194), (1.474, 2.016, 2.243, 1.664)]:
    box(x, y, .011, w+.064, h+.062, .034, lead)
    box(x, y-h/2, .073, w+.162, .068, .228, zinc)
    for j in range(16):
        box(x-w/2+w*(j+.5)/16, y+h/2+.102, .013, w/16-.012, .217, .033, lintel)
    opening = h if y > 3 else .461
    for j in range(15):
        box(x, y+h/2-(j+.5)*opening/15, .043, w, opening/15-.004, .031, chalk)
    if y < 3:
        for i in range(7):
            box(x+w*(i/6-.5), y-.219, .069, .044, 1.164, .059, milk)
        for v in [-.779, -.162, .299]:
            box(x, y+v, .075, w, .054, .055, chalk)
for x in [L+.059, R-.065]:
    rod((x, .119, .061), (x, roof-.079, .061), .049, pewter)
    rod((x, roof-.079, .061), (x*1.103, roof-.05, .061), .054, zinc)
house("House")
box(1.474, 1.793, .038, 2.184, 1.061, .017, blue)
box(0, 7.271, .056, .284, .714, .008, blue)
move(0, dx, 0, dd, angle)
box(.511, 1.332, -1.169, 5.041, 2.63, .031, "4b4d51")
save("Naturel_Glass")

# Sheet-metal seams either side of the small arched light.
ridge = 9.314
for d in [.016, -9.386]:
    face([(L-.22, roof, d), (R+.22, roof, d), (0, ridge, d)], "797f88")
for i in range(-9, 10):
    x = i*.382
    y = ridge-abs(x)*(ridge-roof)/(R+.22)
    if i:
        box(x, (y+roof)/2, .027, .024, y-roof, .041, lead)
box(0, 7.266, .038, .471, 1.071, .024, lead)
for x in [-.151, .151]:
    box(x, 7.263, .069, .034, .686, .041, shell)
for i in range(8):
    a, b = i*pi/8, (i+1)*pi/8
    beam((.151*cos(a), 7.593+.151*sin(a)), (.151*cos(b), 7.593+.151*sin(b)), .069, .034, .041, shell)
box(0, 6.918, .069, .351, .041, .081, shell)
for x in [-4.071, 4.071]:
    box(x*.946, roof-.054, -4.644, .464, .132, 9.697, shell)
    box(x, roof-.067, -4.644, .139, .154, 9.783, zinc)
    for d in [.156, -9.56]:
        beam((0, ridge), (x, roof-.081), d, .128, .163, chalk)
house("Gable")
for x in [-4.175, 4.175]:
    beam((0, ridge+.114), (x, roof-.087), -4.679, .126, 9.792, "525762")
rod((0, ridge+.165, .244), (0, ridge+.165, -9.579), .082, ink)
house("Tile")

# The lower return backs the tree between the two doors.
wing = [(4.535, -3.483), (8.088, -3.567), (7.832, -13.749), (4.485, -13.878)]
for (x, d), (u, v) in zip(wing, wing[1:]+wing[:1]):
    face([(x, .038, d), (u, .038, v), (u, 3.774, v), (x, 3.774, d)], lintel)
    rod((x, 3.778, d), (u, 3.778, v), .047, zinc)
face([(x, 3.792, d) for x, d in wing], lead)
save("Naturel_Wing")

# The driveway opens between a hedge on one side and a low
# grey fence on the other. The central planted island has a round end.
def edge(x):
    return 9.377-.009*x


paving([(-7.811, -1.441), (-7.811, edge(-7.811)), (17.841, edge(17.841)), (17.841, .364),
        (6.147, .553), (6.088, -1.44)], "666b70")
paving([(3.209, -1.442), (3.209, -3.475), (6.077, -3.475), (6.077, -1.442)], "5f6262")
save("Naturel_FineGravel")

# Taper the ochre cycle strip and pick out its broken pale lines.
a, b = -14.91, 17.882
for near, far, colour in [(0, .591, "aa9b90"), (.591, 1.736, "b67c74"), (1.736, 1.813, "c7bcb1")]:
    paving([(x, edge(x)+v) for x, v in [(a, near), (a, far), (b, far), (b, near)]], colour, .026)
for x in [a+.142+j*.987 for j in range(33)]:
    for dist in [.592, 1.669]:
        d = edge(x)+dist
        paving([(x, d), (x, d+.067), (x+.512, d+.067), (x+.512, d)], paint, .033)
for j in range(84):
    x = a+j*.39
    paving([(x, edge(x)), (x, edge(x)+1.751), (x+.009, edge(x)+1.751), (x+.009, edge(x))], "79635b", .029)
for j in range(1, 13):
    d = .139*j
    paving([(a, edge(a)+d), (a, edge(a)+d+.007), (b, edge(b)+d+.007), (b, edge(b)+d)], "8a6e66", .029)
path = [(15.477, 5.984), (9.071, 5.984)]
for i in range(1, 13):
    t = i*pi/12
    path.append((9.071-1.865*sin(t), 7.591-1.607*cos(t)))
path += [(15.477, 9.198)]
paving(path, "918765", .028)
for (x, d), (u, v) in zip(path, path[1:]):
    rod((x, grade(x, d)+.028, d), (u, grade(u, v)+.028, v), .047, shell, 6)
for x, d, w in [(-5.14, 1.077, 1.614), (4.842, 1.231, 1.343)]:
    paving([(x+w*cos(i*pi/10), d-1.184*sin(i*pi/10)) for i in range(20)], "514a38", .021)
save("Naturel_Footway")

for x, d, w, h in trees:
    y = grade(x, d)
    turned(x, y, d, [(-.079, .142), (.211, .109), (1.531, .068)], "716553", 9)
    for i in range(6):
        t = i*pi/3
        rod((x, y+(.163 if d < 2 else .827), d),
            (x+.551*w*cos(t), y+1.972, d+.551*w*sin(t)), .054, "776551", 6)
# Weathered horizontal rails in the hedge and in the right boundary.
for x in [-11.733, -10.598, -9.462, -8.327]:
    box(x, .683, 8.937, .088, 1.826, .108, lead)
for j in range(13):
    box(-10.031, -.149+j*.132, 8.988, 3.432, .101, .053, rng.choice(["93877a", "988e82", "a99c8b"]))
for j in range(5):
    box(17.846, .671, .49+j*2.081, .107, 1.534, .118, lead)
for j in range(9):
    box(17.846, .176+j*.139, 4.639, .087, .122, 8.33, rng.choice(["928777", "928a81", "a99e98"]))
for j in range(2):
    box(14.599+j*2.162, 1.256, .421, 2.141, 2.076, .109, "44464e")
for y in [1.124, 2.267]:
    box(15.67, y, .484, 4.316, .034, .047, pewter)
for x in [13.471, 15.678, 17.846]:
    box(x, 1.251, .425, .103, 2.256, .171, lead)
box(-4.144, .536, -1.066, .284, 1.186, .214, "a3ac94")
box(16.051, .633, 8.942, .306, 1.106, .357, pewter)
box(16.051, .992, 9.123, .251, .052, .026, ink)
save("Naturel_Boundary")

box(-7.831, .747, 2.498, .823, 1.928, 13.006, "697141")
box(-13.158, .694, 8.815, 2.973, 1.807, .671, "66733d")
box(-10.036, .74, 8.611, 3.457, 1.816, .389, "4c5838")
box(-5.511, .862, -1.571, 4.556, 1.982, .624, "526034")
for j in range(29):
    oval(-7.831, 1.592, -3.636+j*.444, .412, rng.uniform(.151, .248), .347, "78814b", 6)
# Small tilted leaves break up the clipped oval without billboards.
for x, d, w, h in trees:
    y = grade(x, d)+2.32
    ht = h-2.32
    oval(x, y, d, w, ht, w*.91, "656d46", 15)
    for j in range(360):
        t = j*2.39996+rng.uniform(-.114, .114)
        v = (j+rng.random())/180-1
        r = (1-v*v)**.5
        a = x+w*r*cos(t)
        b = y+ht*v
        c = d+w*.91*r*sin(t)
        k = rng.uniform(.029, .104)
        p = rng.uniform(-.132, .137)
        q = rng.uniform(-.084, .089)
        s = .087*sin(t)
        u = .087*cos(t)
        face([(a-s, b-p, c+u), (a+cos(t)*k*r, b+v*k+q, c+sin(t)*k*r), (a+s, b+p, c-u)],
             rng.choice(["677047", "777e55", "71794f", "89945b"]))
for x, d in [(5.631, 2.322), (6.282, 2.288), (8.457, 8.726), (9.812, 6.461), (14.611, 8.794)]:
    for i in range(8):
        u, v = x+rng.uniform(-.476, .487), d+rng.uniform(-.306, .317)
        oval(u, grade(u, v)+.191, v, .261, rng.uniform(.164, .347), .217, rng.choice(["87924b", "8ba04c", "a5aa64"]), 6)
save("Naturel_Topiary")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Naturel.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
