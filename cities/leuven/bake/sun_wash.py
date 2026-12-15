"""Slachthuislaan 1, east entrance, laundry passage and covered market walk.
blender -b --factory-startup --python cities/leuven/bake/sun_wash.py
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

# The brick gateway lies south of the old, lawn-facing survey pin.
# X follows the glass gallery north, Z goes through the arch to the east.
arch, gallery = -19.2, -26.12
south, north = -25.21, 25.29
brick, clay, dark = "ae725b", "965746", "804938"
stone, sill, trim = "b9ac9d", "958c81", "d7c8b7"
iron, frame, black = "29443d", "373c3d", "1a1e20"
white, warm, cream = "faf9ef", "fff2c6", "e2d5bf"
steel, silver = "686967", "bbbeba"


def part(name):
    move(0, arch, 0, 0)
    save("SunWash_"+name)


def block(a, b, low, high, back, front, colour):
    box((a+b)/2, (low+high)/2, (back+front)/2, b-a, high-low, front-back, colour)


def disc(x, y, d, r, colour, start=0, end=2*pi, n=20):
    points = [(x+r*cos(start+(end-start)*i/n), y+r*sin(start+(end-start)*i/n), d)
              for i in range(n+1 if end-start < 2*pi else n)]
    add(points, [tuple(range(len(points)))], colour)


def band(x, y, d, radius, width, colour, start=0, end=pi, n=15):
    add([(x+r*cos(a), y+r*sin(a), d)
         for i in range(n+1) for a in [start+(end-start)*i/n] for r in (radius, radius+width)],
        [(i, i+1, i+3, i+2) for i in range(0, n*2, 2)], colour)


def arch_window(x, y, d, w, h):
    # Dark iron lights under a round brick arch.
    r = w/2
    box(x, y+h/2, d, w, h, .055, black)
    disc(x, y+h, d+.031, r, black, 0, pi)
    band(x, y+h, d+.033, r, .133, dark)
    box(x, y+h/2, d+.03, w-.114, h-.102, .028, "506063")
    disc(x, y+h, d+.044, r-.07, "465358", 0, pi)
    box(x, y+h, d+.06, w, .054, .03, frame)
    box(x, y-.053, d, w+.208, .093, .219, sill)


# Eastern screen wall. Both wings flank the recessed public passage.
for a, b in ((south-.11, -4.72), (4.72, north+.17)):
    block(a, b, -.44, 11.391, -.22, .185, brick)
    # Narrow returns and the two raised end bays.
    x = a+1.744 if a < 0 else b-1.744
    box(x, 10.321, .167, 3.482, 2.358, .494, brick)
    for k in range(4):
        u = (5.17+4.4*k) * (1 if b > 0 else -1)
        box(u, 5.341, .207, .422, 7.785, .254, clay)
for side in (-1, 1):
    x = 3.536*side
    box(x, 1.431, 2.426, 2.46, 4.062, 5.48, brick)
    box(4.241*side, 5.27, 4.747, .817, 6.319, 1.14, clay)
    box(3.13*side, 5.312, 4.79, .69, 6.333, .915, brick)
block(-4.768, 4.768, 3.19, 9.223, -.51, 5.168, brick)
block(-4.538, 4.538, 9.17, 11.409, -.49, 4.872, brick)
block(-3.78, 3.78, 11.335, 14.063, -.48, -.282, clay)
for x in (-3.82, -2.943, 2.943, 3.82):
    box(x, 10.454, 4.89, .443, 2.329, .613, brick)
# Gallery walls run along the two sides of the replica roof. Leave
# the central portal free all the way through to the entrance hall.
for a, b in ((south, -1.019), (1.019, north)):
    block(a, b, -.342, 7.688, -20.557, -20.093, clay)
block(-1.026, 1.026, 3.562, 7.688, -20.557, -20.089, clay)
block(south, north, -.32, 7.693, -32.225, -31.688, clay)
part("Arcade")

# Three runs of upper lights above arched ground-floor windows.
for side in (-1, 1):
    for k in range(4):
        x = (7.38+4.4*k)*side
        arch_window(x, 1.031, .236, 1.072, 1.345)
        for dx in (-1.018, 0, 1.018):
            w = .616 if dx else .938
            box(x+dx, 5.654, .216, w+.079, 2.371, .133, frame)
            box(x+dx, 6.386, .309, w, .052, .04, black)
            box(x+dx, 4.531, .243, w+.146, .066, .212, sill)
            box(x+dx, 6.866, .265, w+.12, .161, .152, trim)
        for dx in (-.762, .762):
            d = .451 if k == 3 else .237
            box(x+dx, 8.664, d, .719, 1.32, .114, frame)
            box(x+dx, 8.664, d+.061, .624, 1.231, .037, "54656c")
        box(x, 10.37, .426, 1.221, 1.184, .133, frame)
        box(x, 10.37, .499, 1.116, 1.032, .027, "54656c")
        box(x, 10.37, .521, .057, 1.13, .026, frame)
    for y, h, d, c in ((.462, 1.047, .253, sill), (2.095, .137, .266, stone),
                       (3.41, .168, .308, trim), (3.704, .167, .362, stone),
                       (4.316, .19, .36, trim), (7.227, .158, .339, stone),
                       (7.576, .232, .512, trim), (9.484, .184, .515, stone),
                       (11.413, .192, .538, frame)):
        box(side*15.016, y, d/2, 20.513, h, d, c)
    # The projecting gateway is carried on pairs of stone piers.
    for y in (.03, 1.162, 2.788, 3.211):
        box(3.56*side, y, 4.966, 2.49, .177, .734, stone)
    for x in (3.09, 4.247):
        for y in (4.219, 5.553, 6.887, 8.221):
            box(side*x, y, 5.217, .811, .109, .335, trim)
    box(side*3.59, 8.895, 5.187, 2.237, .261, .369, stone)
    box(side*3.59, 9.16, 5.16, 2.459, .25, .593, sill)
    for k in range(2):
        a = side*(2.306+1.312*k)
        b = side*(3.618+1.312*k)
        rod((a, 9.367, 5.264), (b, 9.367+.496*(1-2*k), 5.264), .096, trim)
    rod((side*3.986, 11.431, 4.79), (side*3.986, 12.561, 4.79), .043, black)
    rod((side*3.986, 11.411, 4.79), (side*3.986, 11.763, 4.79), .132, steel)
for y, h, d in ((3.265, .212, 5.53), (3.536, .24, 5.708), (7.582, .225, 5.394),
                (8.18, .211, 5.442), (11.391, .278, 5.197)):
    box(0, y, d-.529, 9.636, h, 1.058, stone)
disc(0, 3.707, 5.18, 1.714, black, 0, pi)
disc(0, 3.707, 5.194, 1.615, "65757b", 0, pi)
band(0, 3.707, 5.249, 1.723, .792, dark, n=32)
band(0, 3.707, 5.26, 2.472, .134, stone, n=32)
for i in range(7):
    a = pi*i/6
    band(0, 3.707, 5.287, 1.693, .925, trim, max(0, a-.059), min(pi, a+.059), 2)
for i in range(1, 6):
    a = pi*i/6
    rod((0, 3.707, 5.214), (1.65*cos(a), 3.707+1.65*sin(a), 5.214), .024, black, 5)
for x in (-1.506, 0, 1.506):
    box(x, 10.09, 4.889, .946, 1.113, .159, sill)
    box(x, 10.09, 4.987, .779, .983, .063, "515153")
# The flanks have blind brick arches between projecting string courses.
for side in (-1, 1):
    first = len(vertices)
    for y, h in ((.475, 1.039), (2.095, .137), (3.291, .219), (3.585, .161),
                 (7.59, .168), (8.167, .218), (9.184, .188)):
        box(0, y, .069, 5.196, h, .137, stone)
    for x in (-2.32, 2.32):
        for y in (4.219, 5.553, 6.887, 8.221):
            box(x, y, .161, .592, .109, .208, trim)
    band(0, 3.775, .047, 1.609, .851, dark)
    band(0, 3.775, .063, 2.418, .127, sill)
    for i in range(7):
        a = i*pi/6
        band(0, 3.775, .083, 1.63, .938, trim, max(0, a-.059), min(pi, a+.059), 2)
    move(first, side*4.771, 0, 2.689, side*pi/2)
part("Gateway")

for side in (-1, 1):
    for k in range(4):
        x = (7.38+4.4*k)*side
        for dx in (-1.018, 0, 1.018):
            w = .616 if dx else .938
            box(x+dx, 5.654, .286, w-.052, 2.247, .04, "506067")
        box(x, 1.704, .271, .948, 1.205, .026, "516469")
part("Glass")


def grade(d):
    return .094-.021*d if d > -8 else .262-.004*(d+8)


def paving(a, b, d1, d2, colour):
    add([(x, grade(d), d) for x, d in ((a, d1), (a, d2), (b, d2), (b, d1))],
        [(0, 1, 2, 3)], colour)


# Interior of the east-west passage. At the eastern end the paving
# continues between the clipped hedges to the public road.
for a, b in ((-20.67, -8), (-8, 2.45), (2.45, 5.34)):
    paving(-2.39, 2.39, a, b, "9e9282")
    for x in (-2.06, 2.06):
        xa = x-.045
        add([(u, grade(d)+.009, d) for u, d in
             ((xa, a), (xa, b), (xa+.09, b), (xa+.09, a))], [(0, 1, 2, 3)], frame)
for j in range(35):
    d = -20.429+.743*j
    box(0, grade(d)+.003, d, 4.65, .006, .018, "756955")
block(-2.424, 2.424, 3.169, 3.652, -20.295, 4.986, "c4bcad")
block(-2.527, -2.302, -.18, 3.322, -20.459, 5.101, "bdab96")
for a, b in ((-20.451, -10.42), (-4.66, 5.131)):
    block(2.294, 2.512, -.18, 3.327, a, b, "cabbab")
for side in (-1, 1):
    for d in (-19.78, -16.19, -13.096, -10.531, -4.571, -1.192, 1.91):
        rod((side*2.293, -.24, d), (side*2.293, 3.226, d), .138, stone, 12)
    box(side*1.713, 1.733, -20.278, 1.406, 3.663, .229, trim)
for d in (-18.898, -14.344, -10.14, -5.38, -.941, 3.502):
    box(0, 3.162, d, 4.63, .144, .316, sill)
    box(0, 3.078, d, 1.657, .088, .346, frame)
part("Passage")

# Both rows of gallery windows and the iron canopy. Leave the narrow
# centre portal opposite the supermarket open onto the passage.
for side in (-1, 1):
    depth = -20.592 if side == 1 else -31.65
    first = len(vertices)
    for k in range(-5, 6):
        x = k*4.575
        if k:
            arch_window(x, 1.335, .113, 1.064, 1.132)
            for dx in (-.964, 0, .964):
                box(x+dx, 5.482, .092, .572, 1.897, .073, black)
                box(x+dx, 5.482, .135, .47, 1.767, .024, "526462")
                for y in (5.147, 5.981):
                    box(x+dx, y, .154, .507, .057, .044, frame)
        if abs(k) > 1:
            for y, h, c in ((.612, 1.098, sill), (2.021, .133, stone)):
                box(x, y, .039, 4.579, h, .132, c)
    for y in (4.11, 6.891):
        box(0, y, .074, 50.501, .199, .162, stone)
    for dx in (-2.103, 2.103):
        arch_window(dx, .391, .113, 1.128, 2.152)
    if side == -1:
        box(0, 1.886, .089, 2.791, 3.108, .269, sill)
        box(0, 1.856, .238, 2.199, 2.996, .195, black)
        for x in (-.519, .519):
            box(x, 1.859, .343, .96, 2.845, .033, "465052")
        # Angled blue entrance marker on the opposite wall.
        for x in (2.025, 2.137, 2.246):
            rod((x-.619, 2.165, .349), (x+.298, 4.118, .349), .061, "316592")
        rod((2.113, 3.299, .342), (3.324, 2.385, .342), .119, "376399")
    else:
        for x in (-1.132, 1.132):
            box(x, 1.857, .065, .198, 3.343, .199, dark)
        box(0, 3.674, .044, 2.446, .241, .198, dark)
        disc(-1.459, 2.16, .221, .213, "a53428")
        disc(-1.459, 2.16, .229, .171, white)
    move(first, 0, 0, depth, pi if side == 1 else 0)
part("Gallery")

for side in (-1, 1):
    d = gallery + side*5.536
    for i in range(12):
        x = south+i*50.5/11
        rod((x, 4.37, d), (x, 7.739, d), .068, iron, 6)
        rod((x, 5.491, d), (x, 7.686, d-side*1.385), .058, iron, 6)
        rod((x, 7.46, d), (x, 7.46, gallery), .053, iron, 5)
        rod((x, 7.44, d), (x, 9.472, gallery), .073, iron, 6)
        for k in range(3):
            a = d-side*1.844*k
            b = a-side*.922
            rod((x, 7.47+.668*k, a), (x, 7.46, b), .031, iron, 5)
            rod((x, 7.46, b), (x, 8.127+.668*k, a-1.844*side), .031, iron, 5)
    for i in range(55):
        x = south+i*50.5/55
        rod((x, 7.548, d), (x, 9.543, gallery), .023, iron, 5)
    for k in range(8):
        d1, y = d-side*.692*k, 7.544+.249*k
        box(.04, y, d1, 50.512, .043, .049, iron)
    for x in (south, north):
        for offset in (1.44, 4.18):
            z = gallery+side*offset
            rod((x, .131, z), (x, 1.084, z), .076, black)
            rod((x, 1.033, z), (x, 1.107, z), .083, silver)
part("Trusses")

for side in (-1, 1):
    d = gallery + side*5.84
    add([(south, 7.527, d), (north, 7.527, d),
         (north, 9.571, gallery), (south, 9.571, gallery)], [(0, 1, 2, 3)], "a6bbb7")
part("Screen")


def shop(name):
    # Work in the shop's own frame, facing south across the tunnel.
    move(0, 2.32, .264, -7.54, -pi/2)
    part(name)


# Four glazed sections, two hinged leaves in the middle. Interior and
# lettering follow the photographic sequence in STOREFRONTS.md.
block(-2.914, 2.914, -.135, -.013, -8.674, .048, "c4bcac")
block(-2.886, 2.886, 2.81, 3.03, -8.626, .017, "c3b9a6")
block(-2.887, 2.887, -.091, 2.851, -8.731, -8.605, "dfcdb9")
for side in (-1, 1):
    box(side*2.822, 1.407, -4.314, .14, 2.912, 8.682, "e3d4b8")
    rod((side*2.703, -.166, .044), (side*2.703, 3.021, .044), .175, cream, 16)
    for x in (1.347, 2.479):
        box(side*x, 1.449, .026, .116, 2.98, .131, frame)
    box(side*.055, 1.13, .073, .099, 2.269, .117, frame)
    box(side*.706, .057, .057, 1.248, .143, .117, frame)
    for y in (.831, 1.266):
        rod((.196*side, y, .064), (.196*side, y, .213), .024, steel)
    rod((.196*side, .821, .213), (.196*side, 1.286, .213), .027, silver)
    for u in (-.87, .87):
        x = .494*side+.135*u
        band(x, 1.189, .157, .067, .015, dark, end=2*pi)
        rod((x-.054, 1.135, .162), (x+.054, 1.243, .162), .009, dark, 5)
for y in (2.246, 2.884):
    box(0, y, .038, 5.166, .099, .148, black)
# Palm, sun and hammock in the right pane.
band(1.916, 1.896, .103, .202, .033, "bb982d", end=2*pi)
rod((1.808, .224, .104), (1.955, 1.443, .104), .038, "81572d")
for j in range(7):
    a = j*pi/3.5
    add([(1.95, 1.441, .114), (1.942+.233*cos(a+.53), 1.494+.251*sin(a+.53), .115),
         (1.942+.411*cos(a), 1.425+.334*sin(a), .113),
         (1.942+.211*cos(a-.31), 1.473+.257*sin(a-.31), .112)], [(0, 1, 2, 3)], "34813e")
band(1.496, .542, .101, .481, .026, "7a4538", 1.47*pi, 1.843*pi)
for i, word in enumerate(("WASSEN", "DROGEN", "STRIJKEN")):
    sign(word, -1.912, 1.762-.162*i, .134, .841, .116, "868779")
shop("Door")

for a, b in ((-2.465, -1.349), (-1.35, -.052), (.052, 1.35), (1.349, 2.465)):
    box((a+b)/2, 1.131, .03, b-a, 2.197, .021, "bfc9bf")
shop("Lobby_Screen")

# Painted lettering and luminous glazing. The small cat and key are an
# original simplification of the emblem at the right of the lightbox.
box(0, 2.562, .067, 2.596, .555, .081, warm)
box(-1.912, 2.562, .043, 1.074, .566, .079, cream)
box(1.912, 2.562, .043, 1.074, .566, .079, "45423f")
for i in range(14):
    box(1.462+i*.069, 2.344, .101, .046, .035, .022, "d95d40")
disc(-1.027, 2.62, .118, .195, "f8c335")
for i in range(5):
    box(-.112, 2.566-.031*i, .126, 2.118, .012, .012, "4bac70")
sign("SUN - WASH - CENTER", -.139, 2.691, .145, 1.964, .113, "4566a1")
sign("DE GOUDEN SLEUTEL", -.157, 2.369, .138, 1.969, .086, "365f95")
for j, word in enumerate(("VOLAUTOMATISCH", "WASSALON")):
    sign(word, -1.912, 2.663-.154*j, .097, .972-.222*j, .079, "63676a")
for x, y, r in ((1.041, 2.683, .088), (1.007, 2.543, .077), (1.009, 2.705, .047),
                (.933, 2.47, .049), (1.091, 2.47, .046)):
    disc(x, y, .131 if y < 2.7 else .136, r, black if y < 2.7 else warm)
for x in (.994, 1.082):
    add([(x-.04, 2.731, .131), (x-.012, 2.802, .131), (x+.04, 2.731, .131)], [(0, 1, 2)], black)
box(1.063, 2.366, .135, .289, .027, .023, "cd9339")
band(.881, 2.366, .142, .045, .023, "cf9237", end=2*pi)
for d in (-1.12, -3.72, -6.21, -7.973):
    for x in (-1.094, 1.094):
        box(x, 2.783, d, 1.042, .046, .316, white)
shop("Led")

for d in (-18.898, -14.344, -10.14, -5.38, -.941, 3.502):
    box(0, 3.028, d, 1.566, .018, .277, warm)
part("Hall_Led")


def machine(x, y, d, angle, large=False):
    first = len(vertices)
    w, h = (1.134, 1.095) if large else (.785, 1.342)
    box(0, h/2, -.357, w-.013, h-.022, .778, "e3dfd9" if large else "a4a19b")
    box(0, h-.127, .043, w-.018, .215, .049, black)
    box(.11, h-.124, .085, .178, .076, .046, "ce4545")
    for j in range(3):
        box(-.184+.04*j, h-.124, .079, .02, .021, .042, white)
    disc(0, .529, .067, .363, black)
    disc(0, .529, .081, .304, "534f4e")
    disc(0, .529, .089, .255, "25292b")
    band(0, .529, .104, .273, .011, "b5a999", .17*pi, .83*pi)
    move(first, x, y, d, angle)


for i in range(10):
    machine(-1.967, .127, -.851-.785*i, pi/2)
box(-2.342, .076, -4.434, .885, .183, 8.127, "655954")
for i in range(4):
    for y in (.136, 1.237):
        machine(-1.524+1.134*i, y, -7.831, 0, True)
# Grey soap dispenser, long folding tables and green waiting chairs.
box(2.223, 1.041, -3.568, .854, 2.094, 1.471, "8c9393")
box(1.782, 1.244, -3.568, .113, 1.033, 1.337, "447798")
for i in range(4):
    for j in range(4):
        box(1.713, .978+.183*i, -3.992+.281*j, .076, .099, .176, warm if i == 1 else "83b8dd")
for d in (-2.119, -5.312):
    box(.165, .856, d, 1.153, .091, 2.699, white)
    for x in (-.341, .653):
        for z in (d-1.164, d+1.164):
            box(x, .41, z, .065, .82, .065, steel)
for x in (-2.025, -1.469, 1.726):
    box(x, .463, -.517, .489, .086, .433, "91b435")
    box(x, .672, -.707, .481, .392, .079, "86a336")
    for side in (-1, 1):
        box(x+side*.203, .213, -.517, .06, .446, .058, black)
shop("Machines")

# Glass-hall paving and short iron rails at the end of the bike bays.
paving(south, north, -31.89, -20.388, "8d8171")
for k in range(85):
    box(south+.594*k, .343, gallery, .012, .012, 11.024, "716351")
for x in (south, north):
    box(x, .163, gallery, .178, .376, 11.54, steel)
for x in (-15.61, -12.91, -10.21, -7.51, 7.59, 10.29, 12.99, 15.69):
    for u in (-.52, .52):
        rod((x+u, .221, -21.043), (x+u, 1.095, -21.043), .028, steel)
    rod((x-.52, 1.095, -21.043), (x+.52, 1.095, -21.043), .028, steel)
part("Paving")

for side in (-1, 1):
    for x in (1.01, 2.04):
        rod((side*x, -.613, 16.97), (side*x, .562, 16.97), .093, steel)
        rod((side*x, .538, 16.97), (side*x, .657, 16.97), .091, silver)
part("Bollards")

# Clipped beech flanking the garden path
for side in (-1, 1):
    for k in range(57):
        d = 5.511+.196*k
        top = (2.628 if k < 10 else .871)+grade(d)+.036*sin(k*7.31)
        box(side*2.206, (top-.43)/2, d, .807+.045*cos(3.43*k), top+.43, .2,
            ("556633", "5a6a39", "566438")[k % 3])
        for i in range(5):
            x = side*2.206+.343*sin(i*3.82+k*2.38)
            add([(x-.112, top-.074, d), (x, top+.063, d-.055), (x+.096, top-.046, d+.101)],
                [(0, 1, 2)], "78834e")
part("Privet")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/SunWash.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
