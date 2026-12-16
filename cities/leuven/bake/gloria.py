"""Gloria and Excelsis at 50 and 56 Arnould Nobelstraat, Leuven.
blender -b --factory-startup --python cities/leuven/bake/gloria.py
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
rng = Random(263)
left, right = -19.836, 16.76
rear_l, rear_r = (-21.084, -14.566), (13.023, -16.296)
door, hall, column = -9.795, 3.509, -2.847
jamb, recess, lintel = .704, -1.87, 3.27
shell = [(left, 0), (right, 0), rear_r, rear_l]
black, lead, slate, ash = "211e25", "484954", "666774", "848492"
zinc, fog, ice, white = "a6a6af", "b6c3ca", "e6f1f5", "fffaf0"
gold, amber, oak, walnut = "e8b857", "aa7334", "956144", "48322e"
red, orange, teal = "d53543", "e76939", "466469"


def block(a, b, low, top, start, stop, colour):
    box((a+b)/2, (low+top)/2, (start+stop)/2, b-a, top-low, stop-start, colour)


def slab(points, lo, hi, colour):
    # Clockwise in (x,d), looking down from above.
    add([(x, y, d) for y in [lo, hi] for x, d in points],
        [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5),
         (2, 3, 7, 6), (3, 0, 4, 7)], colour)


def disc(x, y, d, r, colour, depth=.012, n=32):
    rod((x, y, d-depth/2), (x, y, d+depth/2), r, colour, n)


def stroke(coords, d, r, colour, n=5):
    for (x, y), (a, b) in zip(coords, coords[1:]):
        rod((x, y, d), (a, b, d), r, colour, n)


def front(x, y, d, width, height, colour):
    add([(x+s*width/2, y+t*height/2, d) for s, t in [(-1,-1),(1,-1),(1,1),(-1,1)]],
        [(0, 1, 2, 3)], colour)


def grade(x, d):
    return min(-.026+.00452*x-.045*d if x < -3.49 else .043+.0243*x-.043*d,
               .395-.0376*x+.0078*d, .462+.0375*x-.0046*d)


# Zinc rails connect both storeys right round the tapering block.
slab([(left-.846, .605), (right+.812, .605), (13.628, -17.121), (-21.87, -15.322)],
     3.864, 4.158, lead)
slab(shell, 4.156, 9.848, "4c565f")
slab([(left-.846, .605), (right+.812, .605), (13.628, -17.121), (-21.87, -15.322)],
     9.74, 9.926, "64626b")
save("Gloria_Slab")

faces = []
for k, (a, b) in enumerate(shell):
    c, e = shell[(k+1) % 4]
    faces.append((a, b, atan2(b-e, c-a), hypot(c-a, e-b)))


def storey(y, glass):
    for a, b, yaw, width in faces:
        first = len(vertices)
        count = round(width/.914)
        pitch = width/count
        if not glass:
            for h in [0, 2.814]:
                block(-.696, width+.69, h-.265, h+.044, -.093, .636, slate)
                block(-.694, width+.69, h-.282, h-.26, -.061, .632, black)
                for i in range(0, count, 3):
                    box(i*pitch, h-.109, .636, .009, .299, .006, lead)
        for i in range(count):
            x = pitch*(i+.5)
            if glass:
                if i % 7 in (2, 5):
                    block(x-pitch*.5, x+pitch*.5, 0, 2.68, .01, .081, "98adb9")
                continue
            if i % 7 in (2, 5):
                box(x, .598, .324, pitch, 1.176, .025, "8396a0")
                box(x, 1.194, .324, pitch, .019, .042, fog)
                box(x, 2.486, .112, pitch, .061, .043, ash)
            else:
                d = .538 if i % 3 != 1 else .371
                block(x-pitch*.5, x+pitch*.5, 0, 2.68, 0, d, fog)
                front(x, 1.319, d+.004, pitch-.023, 2.608, rng.choice([ice, "dce6ed", "e1ebee"]))
                front(x, .516, d+.009, pitch-.026, 1.012, "ced9e1")
            box(i*pitch, 1.319, .14, .035, 2.607, .246, slate)
        move(first, a, y, b, yaw)


for glass in [False, True]:
    for level in [4.191, 7.005]:
        storey(level, glass)
    save("Gloria_Glass" if glass else "Gloria_Panels")

# Cladding and canopy. The plinth disappears uphill beside 56.
block(left, right, lintel, 3.882, -.71, -.018, lead)
for k in range(26):
    box(left+(k+.5)*(right-left)/26, 3.574, .012, (right-left)/26-.014, .591, .085, slate)
for a, b, n in [(-13.435, door-jamb, 3), (door+jamb, -8.54, 1), (2.283, hall-jamb, 1),
                 (hall+jamb, 7.715, 4)]:
    block(a, b, -.68, .26, -1.96, .031, ash)
    block(a, b, .26, lintel, -1.96, -.055, lead)
    for k in range(n):
        box(a+(k+.5)*(b-a)/n, 1.759, -.016, (b-a)/n-.011, 3.004, .102, slate)
for a, b in [(left, -13.435), (-8.54, 2.283), (7.715, right)]:
    block(a+(.08 if a == left else 0), b-(.13 if b == right else 0), -.664, .475, -.909, .069, ash)
    block(a+(.08 if a == left else 0), b-(.13 if b == right else 0), .475, .494, -.61, .069, zinc)
    for k in range(1, round((b-a)/1.44)):
        x = a+(b-a)*k/round((b-a)/1.44)
        box(x, .267, .063, .011, .462, .019, lead)
    block(a, b, .49, .578, -.426, -.253, black)
block(left, right, lintel, lintel+.332, -6.325, -.081, lead)
for a, b in [(left, door-jamb), (door+jamb, hall-jamb), (hall+jamb, right-1.381)]:
    block(a, b, .217, .462, -5.678, -.4, "857468")
save("Gloria_Cladding")

# Numbered glass entrances. The left cheek of 56 opens into the salon.
for x, number in [(door, "50"), (hall, "56")]:
    floor = grade(x, 0) + .051
    block(x-jamb, x+jamb, -.57, floor, -2.104, .003, "777477")
    for k in range(6):
        for i in [-1, 0]:
            a, d = x+i*jamb, -.318*k
            tint = "42414a" if k >= 4 else ["aba7a6", "a29e9a"][(i+k) % 2]
            add([(u, floor-.05*t, t) for u, t in [(a,d), (a+jamb-.005,d),
                 (a+jamb-.005,d-.313), (a,d-.313)]], [(0,1,2,3)], tint)
    for t in [-1, 1]:
        a = x+t*jamb
        box(a, 1.612, -.929, .035, 3.311, 1.883, lead)
        box(a, 2.532, -.929, .043, .096, 1.883, black)
        box(a, 3.183, -.929, .041, .062, 1.883, black)
        box(a, .257, -.929, .045, .066, 1.883, black)
    if x == hall:
        box(x-jamb+.026, 1.413, -1.1, .028, 2.14, 1.211, teal)
        for t in [-1.636, -.492]:
            box(x-jamb+.038, 1.413, t, .076, 2.14, .078, black)
        box(x-jamb+.086, 1.411, -.592, .036, 1.816, .035, zinc)
    for t in [-.652, .211, .65]:
        box(x+t, 1.64, recess, .078, 3.241, .088, black)
    for h in [floor+.038, 2.478, 3.202]:
        box(x, h, recess, 1.395, .095, .076, black)
    box(x, 1.591, recess-.069, 1.409, 3.364, .097, "657575")
    for k in range(4):
        box(x-.492+k*.327, 1.934, recess-.018, .271, 1.151, .014, "839397")
    box(x, 1.438, recess-.011, 1.384, .566, .014, "7a8a8b")
    box(x+.118, 1.354, recess+.115, .034, 2.081, .042, zinc)
    for h in [.383, 2.327]:
        box(x+.118, h, recess+.05, .033, .031, .132, zinc)
    sign(number, x-.206, 1.353, recess+.011, .311, .245, white)
    box(x-.65, 1.167, -.605, .104, .223, .109, zinc)
    disc(x-.65, 1.189, -.542, .03, lead, .014, 12)
    save("Gloria_Door" if number == "50" else "Gloria_Hall")

# Original curved underline and contrasting letterforms, repeated on
# the double-sided perpendicular blade, board and easel.
def gloria(x, y, d, r):
    disc(x, y, d, r, white, .014, 44)
    disc(x, y, d+.007, r*.957, black, .014, 44)
    sign("Gloria", x, y+.086*r, d+.016, 1.506*r, .475*r, white)
    sign("Simply glorious food", x+.177*r, y-.179*r, d+.016, .867*r, .095*r, white)
    stroke([(x+a*r, y+b*r) for a, b in [(-.383, .042), (-.316, -.315), (-.372, -.448),
            (-.571, -.454), (-.632, -.367), (-.568, -.296), (-.432, -.312),
            (.084, -.449), (.38, -.477), (.603, -.447)]], d+.018, .028*r, white)


def excelsis(x, y, d, r):
    disc(x, y, d, r, black)
    disc(x, y, d+.008, .928*r, gold)
    for t in (-.726, -.304):
        box(x+t*r, y+.069*r, d+.016, .076*r, 1.236*r, .005, black)
    box(x, y+.101*r, d+.016, 1.93*r, .225*r, .005, black)
    box(x-.512*r, y-.27*r, d+.016, .413*r, .438*r, .005, teal)


x = -11.785
box(x, 1.932, .067, .943, 1.275, .061, black)
for i in range(6):
    a = x-.389+i*.15
    for j in range(3):
        box(a+.029*j, 2.496, .103, .034, .155, .009, [gold, amber, white][j], (-1)**i*.454)
gloria(x, 2.105, .11, .355)
for j, line in enumerate(["Food & drinks", "Garden terrace", "Meeting room"]):
    sign(line, x, 1.609-.109*j, .105, .386, .058, white)
save("Gloria_Board")

x = 6.38
box(x, 1.932, .067, .943, 1.275, .061, gold)
excelsis(x, 2.291, .107, .173)
sign("excelsis", x, 2.001, .103, .529, .125, black)
sign("by Gloria", x, 1.883, .103, .219, .054, black)
sign("Excellent for every occasion", x, 1.681, .103, .679, .043, black)
box(x, 1.394, .103, .344, .012, .004, amber)
save("Gloria_Plaque")

# Gilt spiral in the middle and a chequered return on the far corner.
for x in [column, right-.177]:
    turned(x, 0, -.101, [(-.29, .211), (lintel, .211)], gold, 32)
    for y in [2.786, 2.906, 3.084]:
        turned(x, y, -.101, [(0, .215), (.025, .215)], black, 32)
    if x == column:
        for i in range(61):
            a, b = 2*pi*i/20, 2*pi*(i+1)/20
            if (i % 20) < 11:
                rod((x-.215*cos(a), .047*i+.284, -.101+.215*sin(a)),
                    (x-.215*cos(b), .047*(i+1)+.284, -.101+.215*sin(b)), .013, white, 5)
        gloria(x, 1.753, .118, .168)
    else:
        for i, tint in enumerate([gold, ice, gold, teal, gold, ice]):
            turned(x, i*.51-.313, -.101, [(0, .216), (.485, .216)], tint, 26)
            turned(x, i*.51+.172, -.101, [(0, .22), (.025, .22)], black, 26)
    for h in [2.701, 2.952]:
        box(x, h, .226, .051, .043, .301, black)
    rod((x-.083, 2.826, .537), (x+.083, 2.826, .537), .259, black, 32)
    for s in [-1, 1]:
        first = len(vertices)
        if x == column:
            gloria(0, 0, 0, .249)
        else:
            excelsis(0, 0, 0, .248)
        move(first, x+s*.088, 2.826, .537, s*pi/2)
save("Gloria_Blade")

# Glazing with a low illustrated frieze. All drawings below are original
# geometry in the proportions and palette of the window transfers.
for a, b in [(left, -13.435), (-8.54, 2.283), (7.715, right)]:
    front((a+b)/2, 1.917, -.343, b-a, 2.69, "a4c5d5")
save("Gloria_Screen")
for x in [left+.191, -18.313, -16.724, -15.114, -13.462, -8.512, -6.99, -5.512,
          -3.968, -1.997, -.436, 1.102, 2.262, 7.739, 9.323, 11.146, 12.978, 14.834, right-.176]:
    box(x, 1.921, -.33, .045, 2.717, .111, black)
for a, b in [(left, -13.435), (-8.54, 2.283), (7.715, right)]:
    block(a, b, 3.141, 3.208, -.413, -.277, black)
    block(a, b, .362, 3.348, -5.652, -5.419, "382e2b")
    for k in range(round((b-a)*2)):
        box(a+.17+.473*k, 2.214, -5.377, .401, 1.892, .047, rng.choice([oak, walnut, "735048"]))
    for h in [1.223, 1.667, 2.141]:
        box((a+b)/2, h, -5.229, b-a, .053, .304, black)
        for k in range(13):
            box(rng.uniform(a, b), h+.181, -5.171, .115, .322, .142, rng.choice([amber, teal, zinc]))
save("Gloria_Mullions")

# Stella Artois at the jamb nearest the Gloria board.
x = -7.767
front(x, 1.861, -.309, 1.521, 2.626, "271e21")
sun = [(x, 2.089, -.297)]
for i in range(16):
    theta = pi*i/8
    rx, ry = (.453, .633) if i % 4 == 0 else ((.353, .355) if i % 2 == 0 else (.167, .167))
    sun.append((x+rx*cos(theta), 2.089+ry*sin(theta), -.297))
add(sun, [(0, 1+k, 1+(k+1)%16) for k in range(16)], "ed3445")
sign("STELLA   ARTOIS", x, .895, -.299, 1.349, .118, white)
for i in range(4):
    a = i*pi/4
    box(x+.015, .895, -.294, .016, .189 if i == 0 else .125, .015, white, a)
save("Gloria_Star")

# Street silhouettes, façades and cafe figures below the clear panes.
for i in range(15):
    x = -6.792+.394*i
    tint = rng.choice([fog, "999ca4", zinc, ice])
    front(x, 1.071, -.317, .397, 1.019, tint)
    for k in range(2):
        front(x-.091+k*.182, 1.347, -.311, .097, .226, ash)
    if i % 3 == 1:
        front(x, .92, -.311, .342, .631, lead)
    if i in (0, 3, 5, 6, 8, 11, 12, 14):
        h = rng.uniform(.589, .865)
        cloth = rng.choice([black, lead, ash])
        disc(x, .535+h, -.289, .079, slate, .014, 12)
        box(x, .392+h, -.28, .238, .239, .014, cloth)
        for s in [-1, 1]:
            box(x+s*.128, .366+h, -.266, .071, .297, .014, zinc, s*.367)
            box(x+s*.059, .417+h/2, -.269, .078, h-.291, .016, cloth, s*.071)
        box(x-.047, .372+h, -.259, .025, .216, .013, ice, .471)
front(-16.602, 1.39, -.325, 5.981, 1.619, "a9b2b1")
for k in range(14):
    x = -19.405+k*.303
    h = rng.uniform(.282, .97)
    front(x, .609+h/2, -.317, .246, h, slate)
    for j in range(2):
        front(x+j*.083-.039, .511+h, -.31, .038, .103, fog)
    disc(x, 1.391+.457*sin(k), -.297, .133, lead, .01, 12)
    disc(x, 1.391+.457*sin(k), -.288, .112, fog, .01, 12)
    box(x, 1.391+.457*sin(k), -.275, .032, .204, .014, lead, k)
    if k % 5 == 2:
        disc(x, 1.391+.457*sin(k), -.268, .045, red, .012, 12)
sign("Duvel", -14.27, .889, -.311, 1.194, .322, red)
save("Gloria_Frieze")

# Outline goblet on the black end pane. The adjacent gold drawing
# picks up the old brewery cart, the spoked wheels and timber hoard.
x = 8.512
front(x, 1.868, -.313, 1.566, 2.617, "24242d")
for s in [-1, 1]:
    stroke([(x+s*t, h) for t, h in [(0, 2.742), (.477, 2.713), (.513, 2.19), (.622, 1.753),
            (.612, 1.207), (.522, .964), (.321, .72), (.142, .606)]], -.29, .021, white)
    stroke([(x+s*t, h) for t, h in [(0, .791), (.472, 1.213), (.598, 1.114), (0, .619)]], -.283, .01, white)
disc(x, 2.171, -.291, .087, red)
sign("OMER.", x, 1.964, -.28, .881, .221, white)
sign("TRADITIONAL BLOND", x, 1.769, -.28, .771, .049, gold)
front(10.994, 1.184, -.318, 3.362, 1.233, gold)
for k in range(4):
    front(9.598+.194*k, 1.183, -.304, .104, 1.181, walnut)
front(11.461, 1.519, -.305, 2.265, .406, walnut)
sign("OMER VANDERGHINSTE", 11.461, 1.591, -.291, 2.109, .134, gold)
sign("TRIPLE   PILSEN", 11.461, 1.421, -.291, 1.895, .124, gold)
for x in (10.566, 12.033):
    disc(x, .819, -.293, .239, walnut, .009, 20)
    disc(x, .819, -.284, .213, amber, .009, 20)
    for k in range(6):
        box(x, .819, -.27, .014, .449, .011, walnut, k*pi/6)
box(11.273, 1.09, -.281, 2.103, .125, .018, walnut)
front(13.836, .802, -.319, 2.319, .469, gold)
front(13.221, .802, -.313, 1.089, .469, ice)
front(15.791, 1.184, -.323, 1.571, 1.233, teal)
save("Gloria_Goblet")

# Fittings visible through the top half of the glass.
for x in [-18.073, -15.153, -5.996, -3.86, -1.347, 1.365, 10.909, 13.384, 15.109]:
    for d in [-1.483, -3.646]:
        box(x, 1.217, d, 1.191, .062, .773, oak)
        box(x, .817, d, .107, .799, .104, black)
        for s in [-1, 1]:
            box(x+s*.637, .903, d, .406, .049, .468, lead)
            box(x+s*.796, 1.167, d, .054, .508, .468, lead)
            box(x+s*.638, .678, d, .061, .428, .062, black)
            turned(x+s*.285, 1.247, d, [(0, .121), (.022, .155)], white, 8)
        turned(x, 2.259, d, [(0, .177), (.151, .099), (.223, .028), (1.092, .009)], black, 10)
        turned(x, 2.235, d, [(0, .152), (.038, .153)], "ffe69d", 10)
for x in [.005, 1.581]:
    turned(x, 1.23, -1.398, [(0, .086), (.225, .163)], "9d9876")
    for i in range(15):
        a = i*pi*.763
        rod((x, 1.438, -1.398),
            (x+.222*cos(a), rng.uniform(1.524, 1.837), -1.398+.256*sin(a)), .032,
            rng.choice(["54704a", "87924b", "41533a"]), 5)
box(.376, .796, -.486, .633, .456, .071, walnut)
front(.376, .796, -.445, .601, .427, ice)
for i in range(3):
    for j in range(2):
        front(.181+i*.195, .692+j*.193, -.438, .146, .137, [amber, red, teal][(i+j)%3])
        disc(.181+i*.195, .692+j*.193, -.421, .05, white, .008, 10)
save("Gloria_Tables")

# Side doors and intercom panels. The two open ends of the court
# turn away from the street at different angles.
for k in [1, 2, 3]:
    a, b, yaw, width = faces[k]
    first = len(vertices)
    block(0, width, -.721, 3.931, -.256, -.031, lead)
    for i in range(round(width/1.26)):
        p = width/round(width/1.26)
        box((i+.5)*p, 1.723, -.004, p-.011, 4.377, .062, slate)
        box((i+.5)*p, 3.555, .034, p-.016, .564, .046, slate)
    if k != 2:
        s = 1 if k == 1 else -1
        def pos(u):
            return u if s == 1 else width-u
        box(pos(2.28), 1.545, .035, 4.56, 3.428, .074, black)
        for i in range(3):
            x = pos(.816+1.421*i)
            front(x, 1.561, .079, 1.365, 3.193, "36454e")
            front(x, 1.079, .091, 1.361, 2.071, "9aa7ad" if k == 3 else teal)
            front(x, 2.575, .096, 1.391, .089, black)
        for y in [.229, 1.961]:
            box(pos(2.791), y, .137, .042, .046, .111, zinc)
        box(pos(2.791), 1.093, .207, .042, 1.82, .043, zinc)
        box(pos(5.262), 1.419, .086, .475, 1.171, .093, fog)
        for i in range(7):
            for j in [-1, 1]:
                box(pos(5.262)+j*.106, .958+i*.154, .143, .143, .069, .026, ash)
        if k == 3:
            sign("46", pos(.698), 1.968, .105, .202, .162, black)
            for i in range(8):
                box(pos(3.66), 2.631+i*.072, .128, 1.342, .042, .093, lead)
        else:
            front(pos(3.658), 1.152, .118, 1.35, 1.414, amber)
            for i in range(11):
                front(pos(3.071+i*.118), 1.169, .131, .036, rng.uniform(.444, 1.33), walnut)
    move(first, a, 0, b, yaw)
turned(left+.147, -.555, -.086, [(0, .195), (3.839, .195)], slate, 24)
save("Gloria_Return")

# Menu easel. Front and back legs sit inside the landing by the right jamb.
first = len(vertices)
for s in [-1, 1]:
    for t in [-1, 1]:
        rod((s*.269, 0, .216*t), (s*.269, .963, .021*t), .022, oak, 6)
    box(0, .577, .127*s, .561, .721, .032, black)
    box(0, .935, .121*s, .57, .04, .048, oak)
gloria(0, .767, .157, .139)
disc(0, .438, .149, .115, amber, .014)
disc(0, .438, .163, .082, orange, .014)
sign("MENU", 0, .289, .148, .183, .058, white)
move(first, 2.393, grade(2.393, .365)+.046, .365, -.667)
save("Gloria_Menu")

# A single city cycle against the gold column.
first = len(vertices)
for x in [-.574, .574]:
    hoop = [(x+.338*cos(i*pi/12), .344+.338*sin(i*pi/12)) for i in range(25)]
    stroke(hoop, 0, .023, black)
    for j in range(0, 12, 2):
        rod((*hoop[j], 0), (*hoop[j+12], 0), .004, zinc, 4)
    disc(x+.173, .471, 0, .028, orange, .046, 8)
stroke([(-.574,.344),(-.401,.81),(-.286,.678),(.149,.707),(.572,.344),(-.064,.309),
        (-.286,.678),(-.064,.309),(.149,.707),(.174,.892)], .025, .023, slate)
rod((-.401, .807, 0), (-.369, .976, 0), .016, zinc)
box(-.369, .967, 0, .063, .031, .396, black)
box(.176, .923, 0, .237, .067, .141, black)
disc(-.064, .309, .036, .098, ash, .052, 12)
move(first, -3.286, grade(-3.286, .238)+.051, .238)
save("Gloria_Cycle")

# The parking signs face traffic. Lamp stand beside the black board.
for x in [-19.664, 16.368]:
    first = len(vertices)
    turned(0, 0, 0, [(-.194, .039), (3.577, .029)], orange, 10)
    box(0, 3.28, 0, .375, .034, .042, zinc)
    disc(.182, 3.28, .009, .299, orange, .036)
    disc(.182, 3.28, .037, .293, red)
    disc(.182, 3.28, .045, .251, "2c478f")
    box(.182, 3.28, .057, .044, .537, .019, red, .549)
    move(first, x, grade(x, .882), .882, pi/2)
x = -10.979
turned(x, 0, .85, [(-.361, .103), (1.376, .098), (1.456, .074), (5.873, .044)], zinc)
rod((x, 5.839, .85), (x, 6.228, 1.672), .044, zinc)
oval(x, 6.225, 1.793, .185, .091, .403, ash)
oval(x, 6.159, 1.792, .163, .063, .373, white)
for x in [-23.395, -21.224, 18.219, 20.547]:
    turned(x, grade(x, -.72), -.72, [(-.08, .107), (.632, .061), (.686, .034)], lead, 9)
for a, b in [(-27.913, -23.607), (18.672, 22.904)]:
    y = grade((a+b)/2, -8.294)
    for x in [a, b]:
        box(x, y+1.045, -8.294, .157, 2.351, .151, lead)
    for i in range(1, 27):
        box(a+(b-a)*i/27, y+1.147, -8.294, .052, 2.081, .085, slate)
    for h in [.146, 2.057]:
        box((a+b)/2, y+h, -8.302, b-a, .071, .108, lead)
save("Gloria_Metal")

# Staggered rectangular pavers and a low kerb following the local camber.
def flag(a, b, d, e, colour, lift):
    add([(x, grade(x, z)+lift, z) for x, z in [(a,e), (b,e), (b,d), (a,d)]], [(0,1,2,3)], colour)


for j in range(10):
    for i in range(92):
        x = -21.033+.441*(i-1)+.216*(j % 2)
        a, b = max(-21.033, x), min(19.098, x+.441)
        if b <= a+.01:
            continue
        d = j*.218-.019
        flag(a, b, d, d+.218, "7a7977", .031)
        flag(a+.004, b-.003, d+.004, d+.215, rng.choice(["afb0ac", "b6b5b4", "b3b0b0", "bcb7b3"]), .039)
        if j == 9:
            flag(a, b-.003, d+.219, d+.335, fog, .044)
            flag(a, b-.003, d+.336, d+.398, ash, .017)
for a, b in [(-26.835, left), (right-1.947, 22.831)]:
    for j in range(12):
        start = a if a < 0 else max(a, right-(.23*j*.7)-.16)
        stop = b if b > 0 else b-.061*j
        for i in range(9):
            p = (stop-start)/9
            flag(start+p*i, start+p*(i+1)-.006, -.7*(j+1), -.7*j-.006, "aeaba8", .037)
save("Gloria_Footway")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Gloria.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
