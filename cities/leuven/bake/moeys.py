"""Moeys at Paardenstraat 13, Bertem.
blender -b --factory-startup --python cities/leuven/bake/moeys.py
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(319)
left, right, door = -10.026, 10.511, .242
gate, directory = -7.313, 7.974
green, dark, pine = "10623d", "0e422e", "0f5844"
yellow, gold, ochre = "ffbc42", "e8a140", "ab6633"
blue, silver, chalk = "1b295a", "bbbabc", "edeef1"
coal, zinc, lead = "27232a", "686663", "494544"


def grade(x, d):
    # Three planes in the street height field. The car park falls
    # towards the last two spaces and the drive climbs to the gate.
    return max(.0199+.02318*x-.01985*d, -.1335+.01525*x+.0049*d, -.045+.0289*x-.0185*d)


def face(points, colour):
    add(points, [tuple(range(len(points)))], colour)


def panel(x, d, points, colour):
    face([(x+u, y, d) for u, y in points], colour)


def beam(a, b, d, w, depth, colour):
    x, y = a
    u, v = b
    box((x+u)/2, (y+v)/2, d, hypot(x-u, y-v)+.014, w, depth, colour, atan2(v-y, u-x))


def bold(word, x, y, d, width, height, colour):
    sign(word, x-.021*height, y, d, width, height, colour)
    sign(word, x+.021*height, y, d+.001, width, height, colour)


# Precast cladding. Stripes wrap around the corner but stop at the
# full-height piers. Keep the rear closed where it meets the yard.
for k in range(7):
    top = 7.467 - k*1.092
    box(door, top-.546, -6.406, right-left, 1.092, 11.18, "aeaeb2" if k % 2 == 0 else "e5e3db")
for x in (left+.297, right-.297):
    box(x, 3.449, -.421, .594, 8.034, .87, silver)
for side in (-1, 1):
    for x, w in [(door+side*6, .675), (door+side*1.983, .68)]:
        box(x, 3.449, -.414, w, 8.034, .85, silver)
    box(door+side*5.995, -.094, -.417, 7.381, 1.01, .842, "8f897e")
save("Moeys_Pebble")

# The top deck clears the shadow of the old 46.06 m ridge in the tile.
box(door, 7.613, -5.992, 20.549, .362, 12.031, "b8ae98")
box(door, 7.79, -5.992, 20.382, .028, 11.88, "736f67")
for x in (left+.037, right-.037):
    box(x, 7.811, -5.995, .134, .109, 12.069, "ac9b82")
for d in (-11.96, -.014):
    box(door, 7.808, d, 20.493, .11, .143, "cfac6d")
save("Moeys_Roof")

# One continuous glazing frame folded twice across each 3.36 m bay.
bays = [-8, -4, 4, 8]
fold = [(-1.68, .067), (-.56, .289), (.56, .289), (1.68, .067)]
for kind in ("Screen", "Frames"):
    for offset in bays:
        centre = door+offset
        for (u, a), (v, b) in zip(fold, fold[1:]):
            start = len(vertices)
            width = hypot(v-u, b-a)
            angle = atan2(a-b, v-u)
            if kind == "Screen":
                face([(-width/2, .421, 0), (width/2, .421, 0), (width/2, 2.718, 0),
                      (-width/2, 2.718, 0)], "277071")
                face([(-width/2, 2.712, 0), (width/2, 2.712, 0), (width/2, 7.41, 0),
                      (-width/2, 7.41, 0)], "598f85")
            else:
                for y in (.447, 2.722, 4.472, 6.167, 7.413):
                    box(0, y, .025, width, .111, .115, green)
                    box(0, y-.048, .056, width, .031, .092, dark)
                box(0, 7.513, -.123, width+.024, .093, .486, "d8bb83")
                box(0, .404, -.149, width, .07, .491, zinc)
            move(start, centre+(u+v)/2, 0, (a+b)/2, angle)
        if kind == "Frames":
            for u, d in fold:
                box(centre+u, 3.934, d+.044, .124, 7.05, .169, green)
                box(centre+u+.059, 3.934, d+.04, .023, 7.05, .151, dark)
    save("Moeys_"+kind)

box(door, 4.127, -.079, 3.336, 2.782, .095, "284356")
box(door, 6.467, -.079, 3.336, 1.924, .095, "7db3c3")
for side in (-1, 1):
    box(door+side*.495, 1.203, -.68, .978, 2.213, .042, "374868")
    start = len(vertices)
    box(0, 1.211, 0, .927, 2.345, .042, "335264")
    move(start, door+side*1.331, 0, -.307, -side*.749)
for offset in bays:
    box(door+offset, 1.588, -.772, 3.385, 2.385, .064, "182125")
save("Moeys_Glass")

# Window samples, worktops and blind swatches behind the lower panes.
for offset in bays:
    centre = door+offset
    box(centre, .426, -.322, 3.381, .051, .837, "736864")
    box(centre, 2.68, -.358, 3.381, .065, .831, "4c4a49")
    for z in (-.439, -.177):
        box(centre, 2.633, z, .938, .028, .047, "e3dfce")
    for side in (-1, 1):
        box(centre+side*1.647, 1.572, -.365, .054, 2.341, .812, "2b302e")
    for i, u in enumerate((-.981, .032, 1.022)):
        start = len(vertices)
        if i == (offset//4) % 3:
            box(0, .699, 0, .788, .503, .374, "45413b")
            box(0, .955, 0, .843, .053, .403, "bbb6a9")
            for j, swatch in enumerate(("b8c5c6", "5a615b", "95908d", "804525", "b3a776")):
                box(j*.124-.24, 1.074, 0, .099, .238, .138, swatch)
        else:
            colour = ["928b77", "485154", "b4b1a3"][(i+offset//4) % 3]
            box(0, 1.444, -.044, .743, 1.675, .049, "344548")
            for x in (-.367, .367):
                box(x, 1.444, 0, .054, 1.731, .096, colour)
            for y in (.607, 2.279, 1.75 if offset < 0 else 1.327):
                box(0, y, 0, .728, .062, .069, colour)
            if i % 2:
                box(0, 1.45, 0, .039, 1.661, .062, colour)
            box(.271, 1.446, .037, .127, .029, .042, silver)
            box(0, .511, 0, .841, .13, .277, "7d796c")
        move(start, centre+u, 0, -.322, (i-1)*.243)
save("Moeys_Samples")


def ellipse(x, y, rx, ry, d, colour):
    panel(x, d, [(rx*cos(i*pi/12), y+ry*sin(i*pi/12)) for i in range(24)], colour)


def portrait(side):
    # Original illustration for the mirrored campaign panels. Local
    # drawing coordinates face right, towards the scratch card.
    start = len(vertices)
    hair, curl, skin, shade = "24171f", "482f32", "f9be96", "bd7362"
    ellipse(-.213, 5.52, .598, .939, .013, hair)
    ellipse(-.57, 4.938, .391, .898, .013, curl)
    ellipse(-.649, 4.779, .259, .8, .014, hair)
    ellipse(.661, 4.59, .249, .67, .014, shade)
    panel(0, .015, [(-.617, 4.131), (-.606, 4.961), (.462, 4.95), (.82, 2.737), (-.894, 2.737)], "1f1b26")
    panel(0, .016, [(-.217, 5.417), (.087, 5.158), (.193, 4.831), (-.187, 4.637), (-.297, 4.924)], shade)
    ellipse(-.083, 5.695, .419, .573, .018, skin)
    ellipse(-.326, 6.071, .427, .341, .02, curl)
    ellipse(-.432, 5.839, .268, .448, .021, hair)
    for u in (-.11, .236):
        ellipse(u, 5.733, .074, .04, .022, chalk)
        ellipse(u+.021, 5.732, .032, .04, .023, hair)
        ellipse(u, 5.828, .099, .016, .023, curl)
    panel(0, .023, [(.073, 5.66), (.16, 5.55), (.053, 5.554)], shade)
    ellipse(.043, 5.417, .151, .099, .024, "953c44")
    ellipse(.043, 5.452, .126, .045, .025, "fff6f1")
    ellipse(-.741, 4.393, .206, .546, .02, skin)
    panel(0, .021, [(-.83, 4.198), (.073, 4.405), (.109, 4.217), (-.661, 3.9)], skin)
    ellipse(.077, 4.31, .178, .121, .022, skin)
    beam((.104, 4.378), (.451, 4.561), .023, .079, .005, skin)
    panel(0, .021, [(.553, 4.161), (.874, 4.136), (1.016, 5.211), (.854, 5.179)], skin)
    ellipse(.906, 5.307, .154, .209, .022, skin)
    box(1.13, 5.424, .025, .747, .995, .004, green, .209)
    box(1.188, 5.223, .031, .593, .301, .003, "c4cecc", .209)
    ellipse(1.079, 5.646, .278, .143, .033, yellow)
    ellipse(.786, 5.481, .124, .041, .034, skin)
    if side < 0:
        for i in range(start, len(vertices)):
            x, d, h = vertices[i]
            vertices[i] = (-x, d, h)


# Screen-printed wraps behind the upper panes, drawn without photographs.
for offset in bays:
    start = len(vertices)
    box(0, 5.023, -.018, 3.355, 4.81, .02, "282427")
    for j in range(36):
        def tip(t):
            dx, dy = cos(t*pi/18), sin(t*pi/18)
            r = min(1.67/max(abs(dx), .001), (1.882 if dy > 0 else 2.81)/max(abs(dy), .001))
            return dx*r, 5.529+dy*r
        panel(0, -.004, [(0, 5.529), tip(j), tip(j+1)], rng.choice(("443a32", "332c29", "534633", "2c2828")))
    for j in range(119):
        x, y = rng.uniform(-1.618, 1.618), rng.uniform(4.543, 7.375)
        box(x, y, 0, rng.uniform(.017, .045), rng.uniform(.03, .112), .002,
            rng.choice(("d4b775", "b19a65", "f0daa0")), rng.uniform(-pi, pi))
    if abs(offset) == 8:
        bold("50", 0, 5.985, .012, 2.951, 2.438, chalk)
        bold("JAAR", -1.087, 4.099, .012, .828, .241, "e3c781")
        bold("ANS", 1.081, 4.099, .012, .684, .241, "e3c781")
        bold("MOEYS", 0, 3.419, .012, 2.92, .697, chalk)
    else:
        portrait(1 if offset > 0 else -1)
        bold("KRAS" if offset > 0 else "GRATTEZ", 0, 3.933, .041, 2.177 if offset > 0 else 2.952, .445, chalk)
        bold("&", -.963, 3.366, .041, .383, .464, yellow)
        bold("WIN" if offset > 0 else "GAGNEZ", .38, 3.366, .041, 1.714 if offset > 0 else 2.169, .472, chalk)
        sign("MOEYS", -.99 if offset > 0 else .99, 2.932, .04, .639, .137)
    move(start, door+offset, 0, 0)
save("Moeys_Wraps")


def diamond(x, y, d, scale):
    # Green double V below the six-sided brand panel.
    start = len(vertices)
    corners = [(-1.966, 0), (-1.682, .337), (1.682, .337),
               (1.966, 0), (1.682, -.319), (-1.682, -.319)]
    panel(0, .018, corners, yellow)
    for a, b in zip(corners, corners[1:]+corners[:1]):
        beam(a, b, 0, .083, .161, green)
        beam(a, b, -.046, .159, .104, gold)
    for s in (-1, 1):
        panel(0, .011, [(0, -.307), (s*1.666, -.307), (s*.555, -1.533), (0, -.919)], yellow)
        for a, b in [((s*.555, -.307), (0, -.919)), ((s*1.666, -.307), (s*.555, -1.533)),
                     ((s*.555, -.307), (s*1.109, -.919)), ((0, -.919), (s*.555, -1.533))]:
            beam(a, b, 0, .081, .134, green)
    bold("MOEYS", 0, .004, .064, 3.147, .424, blue)
    for i in range(start, len(vertices)):
        a, b, c = vertices[i]
        vertices[i] = (x+a*scale, -d+b*scale, y+c*scale)


diamond(door, 7.319, .324, 1)
for s in (-1, 1):
    for u, low, high in [(.555, 2.709, 5.918), (1.649, 2.708, 7.443)]:
        box(door+s*u, (low+high)/2, .039, .106, high-low, .158, gold)
    beam((door+s*.545, 5.857), (door+s*1.637, 7.084), .057, .104, .122, gold)
    for y in (4.454, 5.748):
        box(door+s*1.104, y, .03, 1.099, .111, .155, gold)
for y in (3.609, 5.467):
    box(door, y, .042, 1.135, .111, .155, gold)
box(door, 2.788, .049, 3.337, .137, .232, gold)
# Four angled panes in the soffit of the entrance.
for u in (-1, -.335, .335, 1):
    rod((door+u, 2.311, -.623), (door+u*1.65, 2.774, .042), .056, gold, 8)
face([(door-1, 2.323, -.633), (door+1, 2.323, -.633), (door+1.664, 2.796, .041),
      (door-1.664, 2.796, .041)], "38433a")
save("Moeys_Portal")

for u in (-1, 0, 1):
    box(door+u, 1.208, -.623, .101, 2.301, .104, gold)
for y in (.127, 2.327):
    box(door, y, -.619, 2.028, .108, .108, gold)
for s in (-1, 1):
    u = door+s*.501
    box(door+s*1.646, 1.428, .018, .113, 2.707, .112, gold)
    for y in (.133, .984, 1.769, 2.327):
        start = len(vertices)
        box(0, y, 0, .934, .077, .118, gold)
        move(start, door+s*1.323, 0, -.298, -s*.761)
    # Printed door panels with a window illustration and handles.
    box(u, 1.116, -.651, .807, 1.713, .024, "244777")
    sign("MOEYS", u, 1.751, -.637, .655, .113)
    box(u, 1.154, -.635, .603, .799, .012, chalk)
    for du in (-.126, .126):
        for y in (.981, 1.333):
            box(u+du, y, -.622, .223, .316, .015, "83adbc")
    box(u, .429, -.631, .81, .251, .028, "96a34e")
    box(u, .609, -.629, .591, .064, .018, "e3dfbf")
    for y in (.825, 1.417):
        rod((door+s*.077, y, -.621), (door+s*.077, y, -.462), .015, silver)
    rod((door+s*.077, .761, -.462), (door+s*.077, 1.498, -.462), .018, silver)
    start = len(vertices)
    box(0, 1.396, .034, .238, .294, .01, chalk)
    box(0, 1.432, .042, .202, .123, .01, "b98431")
    move(start, door+s*1.331, 0, -.307, -s*.749)
box(door, .064, -.309, 3.211, .093, .727, "958b7e")
save("Moeys_Door")

# Double-sided arched directory. The outward cap is silver and the
# six bands read from the top in the same order in both directions.
base = grade(door, directory)
for k in range(19):
    u = (k-9)*.069
    top = 4.215-.328*u*u
    box(door, base+top/2, directory+u, .271, top, .069, silver)
for s in (-1, 1):
    mark = len(vertices)
    panel(0, .141, [(-.612, 0), (.612, 0), (.612, 3.624), (-.612, 3.624)], pine)
    panel(0, .142, [(-.612, 3.61), (.612, 3.61)]+[(u*.068, 4.206-.32*(u*.068)**2)
          for u in range(9, -10, -1)], yellow)
    box(0, 3.869, .145, .676, .216, .017, coal)
    for i, word in enumerate(("RAMEN", "DEUREN", "ROLLUIKEN", "SIERLUIKEN", "POORTEN", "VERANDA'S")):
        y = 3.423 - i*.409 - (i//2)*.395
        if i % 2:
            box(0, y, .145, 1.231, .409, .006, yellow)
        bold(word, 0, y, .155, 1.073, .213, blue if i % 2 else yellow)
    box(0, 1.608, .144, 1.231, .395, .006, yellow)
    for y, col in [(2.611, yellow), (1.608, pine)]:
        for i in range(32):
            def wave(k):
                return -.573+k*.036, y+.037*sin(k*pi/6)
            beam(wave(i), wave(i+1), .154, .011, .005, col)
    move(mark, door, base, directory, s*pi/2)
    box(door, base+3.717, directory+s*.661, .185, .229, .01, blue)
    sign("R", door, base+3.73, directory+s*.671, .12, .14, chalk, (s-1)*pi/2)
save("Moeys_Directory")

# Set the entrance, parking area and joints just above the sloping
# ground. Stagger the interlocking pavers by half a unit each row.
def paving(a, b, start, end, size, colour, lift):
    a, b = sorted((a, b))
    n = round((end-start)/size)
    m = round((b-a)/(2*size))
    for j in range(n):
        d, e = start+(end-start)*j/n, start+(end-start)*(j+1)/n
        for i in range(m+(j % 2)):
            f = i-.5*(j % 2)
            x, z = max(a, a+(b-a)*f/m), min(b, a+(b-a)*(f+1)/m)
            face([(u, grade(u, v)+lift, v) for u, v in [(x, d), (x, e), (z, e), (z, d)]],
                 rng.choice(colour))


def stripe(x, w, a, b, colour):
    for i in range(8):
        d, e = a+(b-a)*i/8, a+(b-a)*(i+1)/8
        face([(u, grade(u, v)+.027, v) for u, v in [(x, d), (x, e), (x+w, e), (x+w, d)]], colour)


paving(-10.241, 11.409, 3.479, 8.766, .177, ["a09b92", "a6a199", "99948a", "968e82"], .016)
paving(-.951, 1.434, 0, 3.479, .134, ["aaa59b", "b6ad9e", "b1aa9f", "b8afa4"], .016)
paving(-10.241, 11.409, 8.766, 10.232, .139, ["968f82", "a59e90", "b5a99e"], .014)
paving(-10.241, 16.718, 10.232, 10.406, .174, ["bbb4a7"], .017)
for u in (-7.074, -4.204, -1.334, 1.536, 4.406, 7.276, 10.146):
    stripe(u, .171, 4.102, 8.763, "ccaf8a")
save("Moeys_Footway")

paving(11.401, 16.848, gate-.27, 10.231, .592, ["767273"], .012)
save("Moeys_Forecourt")


def hedge(x, d, z, w, h, curve, colour):
    # Draw a rounded crown above two vertical, tightly clipped sides.
    sections = []
    for i in range(13):
        t = i/12
        v = d+(z-d)*t
        u = x+curve*sin(t*pi)
        top = grade(u, v)+h+rng.uniform(-.027, .027)
        sections.append([(u-w*.46, top-h-.088, v), (u-w*.5, top-.114, v),
                         (u-w*.412, top-.032, v), (u+.03, top, v), (u+w*.428, top-.036, v),
                         (u+w*.5, top-.115, v), (u+w*.47, top-h-.086, v)])
    face(sections[0], colour)
    face(list(reversed(sections[-1])), colour)
    for a, b in zip(sections, sections[1:]):
        for k in range(6):
            face([a[k], b[k], b[k+1], a[k+1]], colour)


for s in (-1, 1):
    for a, b in [(1.112, 1.616), (1.616, 9.881)]:
        paving(door+a*s, door+b*s, .012, 4.157 if a == 1.112 else 3.534, .191,
               ["646d45", "616138", "5a623b", "7c7f54", "595b3c"], .088)
    for x, bend in [(door+s*3.721, .917), (door+s*7.379, -.831)]:
        hedge(x, .637, 4.153, .671, .931, s*bend, "434926")
        turned(x, grade(x, 4.072), 4.072, [(-.081, .366), (.126, .366)], "635e51")
hedge(-9.823, .145, 4.527, .864, 1.241, .048, "71773d")
hedge(10.965, gate, 1.132, .924, 1.078, .015, "5e732e")
hedge(10.939, .994, 6.057, .984, 1.533, .011, "75813b")
hedge(16.927, gate, 6.166, .429, .533, .028, "6c7735")
save("Moeys_Privet")

# Kerbs, reserved parking plates, short white marker poles and the
# small metal bollard tucked alongside the right-hand door return.
for s in (-1, 1):
    for i in range(54):
        x = door+s*(1.71+i*.148)
        box(x, grade(x, 3.483), 3.483, .142, .268, .138, rng.choice((lead, zinc, "807867")))
    for i in range(29):
        d = .068+i*.143
        x = door+s*1.127
        box(x, grade(x, d), d, .128, .267, .139, rng.choice((lead, zinc, "726b5e")))
    x = door+s*8.796
    y = grade(x, 3.211)
    for side in (-1, 1):
        box(x+side*.388, y+.341, 3.206, .041, .717, .05, chalk)
    box(x, y+.612, 3.253, .943, .276, .045, yellow)
    bold("P", x-.327, y+.621, 3.281, .163, .191, blue)
    sign("BEZOEKERS", x+.101, y+.677, 3.281, .617, .077, blue)
    bold("MOEYS", x+.101, y+.552, 3.281, .571, .094, blue)
for x in (2.34, 3.02, 5.622, 6.317):
    box(x, grade(x, 3.412)+.362, 3.412, .063, .624, .061, chalk)
    box(x, grade(x, 3.412)+.57, 3.412, .073, .134, .071, gold)
turned(door+1.079, 0, .224, [(-.067, .144), (.153, .142), (.211, .097), (.801, .096),
                          (.873, .146), (.893, .143), (.894, .091), (.977, .086)], "8c877a")
save("Moeys_Parking")

# The service gate sits well behind the glazed bays. Its smaller
# diamond sits on the central two leaves facing the road.
fence = "416357"
for x in (10.681, 16.782):
    box(x, 1.615, gate, .143, 2.691, .144, fence)
for y in (.628, .881, 1.841, 2.408):
    box(13.745, y, gate, 6.056, .054, .061, fence)
for k in range(42):
    box(10.739+k*.147, 1.527, gate, .026, 1.834, .026, fence)
for k in range(9):
    d = gate+k*1.681
    box(16.781, grade(16.781, d)+.824, d, .075, 1.826, .065, fence)
    if k:
        for i in range(11):
            a, b = d-1.68, d
            y = .267+i*.132
            rod((16.781, grade(16.781, a)+y, a), (16.781, grade(16.781, b)+y, b),
                .024 if i in (0, 10) else .006, fence, 5)
diamond(13.746, 1.951, gate+.156, .574)
save("Moeys_Gate")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Moeys.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
