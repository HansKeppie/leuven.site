"""Brabançonnestraat 117 and the oriel on Frederik Lintsstraat.
blender -b --factory-startup --python cities/leuven/bake/clubmet.py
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
rng = Random(271)
left, seam, right = -4.055, 4.059, 9.99
turn, side_length = -atan2(4.37, 2.864), hypot(4.37, 2.864)
door, houses = -2.717, [-1.017, 5.273]
sill, top, ledge, cap = 1.43, 4.009, 7.353, 10.692
brick, clay, umber, red = "af745d", "a56047", "694132", "c32d3f"
ink, iron, lead, pewter = "181920", "333442", "494957", "979399"
ivory, cream, white, zinc = "efe2bf", "ece5da", "fcf7ed", "9ea5a8"
sky, cobalt, teal, ochre = "83a2ae", "23458b", "3e565c", "cc9344"
grey, stone, granite = "aaa6a4", "968e8b", "796f72"


def block(a, b, low, high, start, stop, colour):
    box((a+b)/2, (low+high)/2, (start+stop)/2, b-a, high-low, stop-start, colour)


def face(points, colour):
    add(points, [tuple(range(len(points)))], colour)


def disc(x, y, d, r, colour, depth=.012, n=22):
    rod((x, y, d-depth/2), (x, y, d+depth/2), r, colour, n)


def side(start):
    move(start, left, 0, -.029, turn)


def front(x):
    return -.029+.028*(x-left)/(seam-left) if x < seam else -.001+.153*(x-seam)/(right-seam)


# An unbroken cornice across the two tile volumes. The return is
# exactly the first short wall of the long Frederik Lintsstraat row.
outline = [(-6.919, -4.399), (left, -.029), (seam, -.001), (right, .152),
           (10.347, -15.431), (4.485, -11.718)]
# On the Brabançonnestraat face, world X and Z change in opposite
# directions. Use the diagonal mortar grid to keep the courses legible.
for finish, edges in [("Diagonal", [1, 2]), ("Brick", [0, 3, 4, 5])]:
    for i in edges:
        x, z = outline[i]
        a, d = outline[(i+1) % len(outline)]
        face([(x, -.636, z), (a, -.636, d), (a, cap, d), (x, cap, z)], brick if i < 3 else clay)
    save("ClubMet_"+finish)

ridge = [(-1.841, 12.987, -4.349), (4.246, 13.346, -5.177), (10.128, 13.256, -5.818)]
lip = [(x, cap, d) for x, d in outline]
for i, nodes in enumerate([[ridge[0]], [ridge[1], ridge[0]], [ridge[2], ridge[1]], [ridge[2]],
                           [ridge[1], ridge[2]], [ridge[0], ridge[1]]]):
    face([lip[i], lip[(i+1) % 6], *nodes], "854e40")
for a, b in zip(ridge, ridge[1:]):
    rod(a, b, .081, umber)
save("ClubMet_Tile")

# Horizontal bands of cream bricks continue around the corner. Keep
# the first floor windows clear of the white headers and dentils.
for i in [0, 1, 2]:
    x, z = outline[i]
    a, d = outline[i+1]
    length = hypot(a-x, d-z)
    first = len(vertices)
    block(0, length, -.438, 1.288, -.026, .089, grey)
    for k in range(round(length/1.056)):
        w = length/round(length/1.056)
        box((k+.5)*w, .742, .095, w-.012, 1.067, .036, rng.choice([grey, stone, "b7b2af"]))
    for h, thickness, depth, tint in [
        (.161,.113,.137,granite), (1.277,.081,.174,granite), (1.373,.088,.152,grey),
        (4.237,.043,.063,umber), (4.491,.073,.102,cream), (7.611,.073,.088,cream),
        (10.219,.081,.085,cream), (10.289,.085,.173,ivory), (10.389,.147,.31,cream),
        (10.504,.114,.421,white), (10.591,.085,.507,cream), (10.674,.097,.509,lead),
    ]:
        block(-.018, length+.018, h-thickness/2, h+thickness/2, -.035, depth, tint)
    for h in [1.617, 2.738, 3.761, 4.69, 5.786, 6.969, 7.81, 8.782, 9.901]:
        for t in [-.065,.065]:
            box(length/2, h+t, .019, length, .071, .035, cream)
        n = round(length/.262)
        for k in range(n):
            box((k+.5)*length/n, h, .023, .079, .075, .032, ivory)
    for k in range(round(length/.371)):
        box(.133+k*.371, 10.237, .184, .084, .268, .242, ivory)
    move(first, x, 0, z, atan2(z-d, a-x))
save("ClubMet_Bands")

# A stone surround and a narrow brick arch, with a second segment
# of raised ornament above selected upper windows.
def arch(x, y, w, raised=False):
    for i in range(17):
        t = (i-8)/8
        box(x+t*w*.488, y+.159-.167*t*t, .094, w*.059-.008, .182, .103,
            [ivory, "a87258", "91654c"][i % 3], -.273*t)
    if raised:
        box(x, y-.014, .134, w+.156, .126, .124, ivory)
        for j in range(11):
            a = (j-5)/5
            box(x+w*a*.432, y+.177-.113*a*a, .148, w*.096, .172, .114, "d3c5b0", -.256*a)


def surround(x, width, lo, hi, trim, depth=.211):
    for s in [-1, 1]:
        box(x+s*(width/2+.043), (lo+hi)/2, depth-.093, .093, hi-lo+.159, .187, trim)
    box(x, hi+.043, depth-.093, width+.176, .093, .187, trim)
    box(x, lo-.047, depth-.076, width+.211, .095, .234, stone)


# Glazed openings, curtains, fanlights and raised lintels.
panes = []
for k, x in enumerate([-1.017, 1.998, 5.273, 8.308]):
    for floor, (lo, hi) in enumerate([(sill, 3.964), (4.707, 6.748), (7.791, 9.829)]):
        if not floor and x in houses:
            continue
        width = 1.62 if not floor else (1.257 if k == 3 else 1.073)
        if k == 3 and not floor:
            width = 1.728
        panes.append((x, lo, hi, width, not floor, k != 3 and floor != 2))

for x, lo, hi, width, low, raised in panes:
    first = len(vertices)
    block(x-width/2, x+width/2, lo, hi, .059, .099, "7b909a")
    move(first, 0, 0, front(x))
save("ClubMet_Glass")
for x, lo, hi, width, low, raised in panes:
    first = len(vertices)
    if raised or hi > ledge:
        arch(x, hi+.092, width+.188, raised)
    surround(x, width, lo, hi, "c1b6a6" if raised else zinc)
    h = hi-(.497 if low else .318)
    for s in [-1, 1]:
        a = x+s*(width/2-.157)
        box(a, (lo+h)/2, .114, .307, h-lo, .017, rng.choice(["c9c4c2", "b3afb2", "c2c1be"]))
        for j in [-1, 0, 1]:
            box(a+.099*j, (lo+h)/2, .121, .024, h-lo, .008, zinc)
        box(x+s*(width/2-.027), (lo+hi)/2, .138, .071, hi-lo, .064, white)
    for y in [lo+.023, hi-.022, h]:
        box(x, y, .141, width, .061, .082, cream)
    box(x, (lo+h)/2, .141, .077, h-lo, .08, white)
    if low:
        for s in [-1, 1]:
            box(x+s*width/4, 2.137, .133, width/2-.091, 1.173, .01, "abc0c3")
        if x > 7:
            sign("FLAVUS", x, hi-.266, .164, 1.241, .198, sky)
        else:
            for j in range(8):
                box(x-.417, 2.233, .149, .316, .015, .015, umber, j*pi/8)
    move(first, 0, 0, front(x))
save("ClubMet_Windows")

# Lower adjoining cornice and slate attic on Frederik Lintsstraat.
# Carry the cream courses round to the last stone pier.
far, near = -20.456, -side_length
block(far, near, -.444, 8.144, -.153, .031, brick)
side(0)
save("ClubMet_BrickSide")
for h in [1.617, 2.738, 3.761, 4.69, 5.786, 6.969, 7.81]:
    for t in [-.058, .058]:
        block(far, near, h+t-.022, h+t+.022, .032, .077, cream)
block(far,near,-.259,1.076,.012,.095,grey)
for i in range(15):
    a = near-(i+.5)*(near-far)/15
    box(a,.51,.099,.993,1.049,.057,stone)
    if i % 3 == 2:
        box(a,.424,.133,.395,.217,.022,iron)
        for j in range(7):
            box(a+.051*(j-3),.424,.143,.017,.222,.024,lead)
for i in range(49):
    box(far+.136+i*.31,7.931,.201,.068,.229,.232,cream)
block(far, near, 8.019,8.133,-.067,.39,cream)
block(far, near, 8.117,8.195,-.067,.415,lead)
block(far, near, 8.169,10.156,-2.548,-.099,lead)
block(far, near, 10.126,10.243,-2.545,-.068,granite)
for x in [-18.152,-14.989,-11.875,-8.836]:
    box(x,9.083,-.085,.926,1.392,.137,zinc)
    box(x,9.083,-.01,.805,1.297,.064,teal)
for x in [-18.335, -15.287, -12.248, -9.196, -6.692]:
    for y, h, width in [(1.224, 3.795, 1.749), (4.686, 7.038, 1.132)]:
        if x == -6.692:
            width = .889
            if y < 2:
                y = .449
        surround(x,width,y,h,zinc)
        arch(x,h+.102,width+.124)
        block(x-width/2,x+width/2,y,h,.09,.124,"7993a1")
        for t in [-1,1]:
            box(x+t*(width/2-.04),(h+y)/2,.155,.066,h-y,.067,cream)
            box(x+t*(width/2-.168),(h+y)/2-.266,.139,.223,h-y-.573,.017,"cec9c4")
        for t in [y+.031, h-.56, h-.025]:
            box(x,t,.165,width,.061,.071,cream)
        box(x,(h+y)/2-.266,.171,.055,h-y-.553,.059,white)
        if y < 2 and width > 1:
            sign("FLAVUS",x,h-.297,.173,1.157,.217,sky)
        if y < 1:
            box(x,.934,.198,width,.995,.064,cream)
            box(x,1.277,.241,.453,.082,.041,iron)
            for t in [-1,1]:
                box(x+.216*t,.838,.238,.322,.605,.057,white)
            for j in range(2):
                box(x,.087+.19*j,.189,1.295,.189,.601-.249*j,granite)
side(0)
save("ClubMet_Attic")

# Paired double doors. Each leaf has a separate letter slot, a
# recessed lower panel and a decorative iron grille.
for x in houses:
    first = len(vertices)
    arch(x, 4.011, 1.601)
    surround(x, 1.362, .632, 3.974, grey, .226)
    box(x, 2.339, .077, 1.355, 3.434, .093, iron)
    box(x, 3.616, .132, 1.226, .597, .042, "666669")
    for h in [3.286, 3.219, 3.951]:
        box(x, h, .139, 1.342, .069, .073, cream)
    for s in [-1, 1]:
        a = x+s*.331
        box(a, 1.918, .142, .649, 2.534, .066, white)
        box(a, 2.506, .191, .471, 1.184, .042, iron)
        box(a, 1.18, .181, .502, .871, .032, "c4c0bf")
        box(a, 1.18, .207, .422, .798, .033, cream)
        box(a, 1.347, .228, .312, .389, .027, white)
        box(a, .968, .228, .312, .235, .027, white)
        box(a, 1.706, .224, .335, .084, .057, umber)
        box(a, 1.722, .251, .29, .039, .015, pewter)
        disc(a-s*.248, 1.769, .249, .043, ochre, .095, 10)
        for t in [-1, 1]:
            box(a+.147*t, 2.498, .224, .023, 1.163, .031, ink)
            for k in range(3):
                y = 2.109+k*.389
                box(a+.081*t, y, .233, .023, .385, .032, ink, t*.623)
                box(a+.081*t, y, .233, .023, .385, .032, ink, -t*.623)
                disc(a, y, .241, .045, lead, .027, 8)
    for k in range(3):
        p = .58-.19*k
        block(x-.923+.054*k, x+.923-.054*k, -.113, .192*(k+1), -.12, p, granite)
        box(x, .192*(k+1), p-.058, 1.881-.108*k, .057, .192, stone)
    box(x+.919, 1.89, .154, .145, .232, .078, zinc)
    disc(x+.919, 1.896, .192, .035, iron, .016, 10)
    if x < 0:
        box(x+.788, 1.947, .236, .148, .091, .036, white)
        sign("117", x+.788, 1.947, .257, .116, .063, iron)
        box(x+1.079, 2.203, .068, .216, .214, .041, umber)
        box(x+1.079, 2.203, .091, .192, .189, .017, ivory)
        box(x+1.079, 2.212, .103, .136, .021, .009, iron)
    move(first, 0, 0, front(x))
save("ClubMet_Houses")

# Frederik Lintsstraat. Three bluestone steps up to a dark glazed
# entrance. The upper glass no longer carries the blue sandwich menu.
a = door
surround(a, 1.593, .482, 3.989, granite)
box(a, 2.239, .078, 1.594, 3.521, .077, ink)
for s in [-1, 1]:
    box(a+s*.363, 1.865, .123, .692, 2.527, .039, "3a3f45")
    box(a+s*.363, 1.608, .148, .697, .803, .013, "47484e")
    box(a+s*.724, 1.876, .148, .051, 2.633, .056, ink)
for h in [.574, 1.149, 2.06, 3.188, 3.927]:
    box(a, h, .153, 1.511, .074, .059, ink)
box(a, 3.559, .141, 1.427, .667, .031, "2e3033")
box(a, 1.902, .166, .068, 2.641, .077, ink)
for h in [1.223, 1.942]:
    box(a+.144, h, .247, .031, .031, .173, zinc)
box(a+.144, 1.589, .324, .039, .746, .037, zinc)
for k in range(3):
    p = .593-.167*k
    block(a-.965+.049*k, a+.965-.049*k, -.061, .165*(k+1), .004, p, granite)
    box(a, .159*(k+1), p-.028, 1.951-.098*k, .056, .135, stone)
side(0)
save("ClubMet_Door")

# Bay with chamfered cheeks and a narrow wrought iron balcony above.
for s in [-1, 1]:
    box(a+s*.472, 4.293, .304, .122, .138, .604, iron)
    rod((a+s*.472,4.075,.064), (a+s*.472,4.302,.506), .038, lead)
span = [(-.821,.027), (-.442,.706), (.442,.706), (.821,.027)]
for (u, d), (v, e) in zip(span, span[1:]):
    i = len(vertices)
    width = hypot(v-u,e-d)
    block(0,width,4.354,7.36,-.051,.022,cream)
    block(.067,width-.067,5.324,7.178,.026,.057,"5d7687")
    for x in [.043,width-.043]:
        box(x, 5.869, .074, .056, 2.938, .061, white)
    for h in [4.505,5.262,7.196]:
        box(width/2,h,.069,width,.072,.062,white)
    for h in [7.315,7.489]:
        box(width/2,h,.086,width+.134,.194,.163,iron)
    for j in range(6):
        box(width*j/5,7.909,.162,.024,.72,.027,ink)
    for h in [7.809, 8.016, 8.223]:
        box(width/2,h,.164,width+.047,.037,.036,iron)
    move(i, a+u,0,d,atan2(d-e,v-u))
for h, tint in [(4.364,granite),(7.324,iron),(7.554,lead)]:
    face([(a+u,h,d) for u,d in span],tint)
surround(a,1.123,7.614,9.829,grey)
block(a-.533,a+.533,7.658,9.826,.058,.116,"677a89")
for t in [-1, 1]:
    box(a+t*.462, 8.673, .164, .075, 2.037, .081, white)
box(a,9.427,.161,1.114,.061,.071,white)
side(0)
save("ClubMet_Oriel")

# The two blue enamel street plates meet above the plinth.
def plate(text, x, width):
    box(x, 3.287, .079, width, .262, .061, white)
    box(x, 3.287, .113, width-.034, .236, .018, cobalt)
    sign(text, x, 3.295, .129, width-.125, .111, white)


plate("Frederik Lintsstraat", -.901, 1.337)
side(0)
plate("Brabançonnestraat", -3.197, 1.315)
turned(-4.106, .025, 0, [(0, .057), (10.509, .057)], lead)
for h in [.586, 3.505, 6.603, 9.812]:
    turned(-4.106, h, 0, [(0, .065), (.049, .065)], iron)
rod((3.469, 7.397, .036), (3.469, 7.772, .875), .034, iron)
oval(3.469, 7.782, .88, .122, .124, .329, lead)
oval(3.469, 7.734, .88, .116, .079, .32, ivory)
save("ClubMet_Plates")

# Remaining projecting food board, separate from the traffic signs.
for h in [3.724,4.47]:
    box(-3.204,h,.266,.046,.039,.517,iron)
box(-3.204,4.097,.597,.085,.917,.658,cobalt)
for s in [-1,1]:
    first = len(vertices)
    for i, line in enumerate(["BROODJES", "HAMBURGERS", "PASTA'S", "SNACKS"]):
        sign(line, 0, .295-i*.185, 0, [.39,.53,.324,.361][i], .084, white)
    move(first, -3.204+s*.048,4.097,.597,s*pi/2)
save("ClubMet_Blade")

# No entry and contra-flow plates with cycle and bus symbols.
x, d = -4.449, .723
turned(x, -.12, d, [(0,.039),(3.321,.037)], "c86540", 9)
first = len(vertices)
disc(0,0,0,.298,iron,.076)
disc(0,0,.049,.289,red)
box(0,0,.067,.494,.071,.013,white)
box(0,-.469,.013,.444,.253,.027,white)
sign("UITGEZONDERD",0,-.39,.031,.358,.039,ink)
for t in [-1,1]:
    disc(t*.091,-.514,.039,.051,iron,.01,9)
    disc(t*.091,-.514,.048,.036,white,.01,9)
box(0,-.51,.06,.193,.018,.012,ink)
move(first,x,3.027,d,-.593)
side(0)
x, d = -4.721, .388
turned(x,-.116,d,[(0,.044),(3.36,.037)],lead,9)
box(x,3.044,d,.69,.76,.045,white)
box(x,3.044,d+.026,.662,.733,.023,cobalt)
sign("BUS",x-.167,3.314,d+.048,.231,.108,white)
for i in range(7):
    box(x,2.739+.095*i,d+.042,.011,.044,.008,white)
for t in [-1,1]:
    box(x+.154+t*.042,3.249,d+.043,.043,.151,.007,white,t*.717)
    box(x-.167+t*.033,2.823,d+.043,.032,.113,.007,white,-t*.674)
    disc(x-.162+t*.067,3.119,d+.045,.051,white,.011,9)
    disc(x-.162+t*.067,3.119,d+.055,.032,cobalt,.011,9)
box(x+.154,3.017,d+.045,.069,.506,.013,white)
box(x-.167,2.934,d+.045,.03,.254,.013,white)
box(x-.167,3.108,d+.064,.128,.018,.018,white)
box(x-.144,3.147,d+.064,.021,.082,.018,white,.553)
save("ClubMet_Signs")

# Three cycles on the building side of the footway.
def cycle(x, y, d, colour, yaw):
    start = len(vertices)
    for axle in [-.559, .559]:
        for i in range(23):
            a, b = 2*pi*i/23, 2*pi*(i+1)/23
            p = (axle+.349*cos(a), .359+.349*sin(a), 0)
            q = (axle+.349*cos(b), .359+.349*sin(b), 0)
            rod(p, q, .019, ink, 5)
            if i % 2:
                rod((axle,.359,0),p,.004,zinc,4)
        disc(axle+.175,.573,.011,.029,ochre,.021,8)
    path = [(-.559,.359),(-.363,.877),(.196,.768),(.559,.359),(-.071,.316),
            (-.363,.796),(-.071,.316),(.188,.777),(.253,.938)]
    for p, q in zip(path, path[1:]):
        rod((*p,.023),(*q,.023),.022,colour,6)
    box(.249,.971,.017,.24,.055,.137,ink)
    box(-.362,.923,.012,.073,.043,.384,lead)
    rod((-.371,.83,.021),(-.362,.923,.012),.019,zinc)
    disc(-.071,.316,.044,.094,pewter,.042,10)
    move(start,x,y,d,yaw)


cycle(-3.694,.054,.308,iron,-.067)
cycle(1.575,.043,.282,teal,.079)
cycle(2.897,.061,.434,lead,-.091)
save("ClubMet_Cycles")


def paving(x, d):
    return max(.003-.0041*x-.0019*d, -.011+.00964*x-.0133*d)+.037


# The slabs fan out across the corner. Alternating yellow stones mark
# the side kerb. Leave the existing asphalt and all travel lanes intact.
for j in range(5):
    for k in range(32):
        a = left+k*(right-left)/32
        b = a+(right-left)/32-.006
        coords = [(a,.402*(j+1)-.006), (b,.402*(j+1)-.006), (b,.402*j), (a,.402*j)]
        face([(x,paving(x,d),d+front(x)) for x,d in coords],rng.choice([grey,"aaa6a5","a7a4a4","a7a19e"]))
    for k in range(12):
        start = len(vertices)
        a = -side_length+k*side_length/12
        b = a+side_length/12-.006
        coords = [(a,.392*(j+1)-.006), (b,.392*(j+1)-.006), (b,.392*j), (a,.392*j)]
        face([(x,.061-.0017*x,d) for x,d in coords],rng.choice([grey, "b2b1ad","a4a1a0"]))
        if j == 4:
            box((a+b)/2,.023,2.01,b-a,.097,.117,"e8b735" if k % 2 else stone)
        side(start)
for j in range(8):
    a, b = turn*j/8, turn*(j+1)/8
    for i in range(4):
        face([(left+sin(t)*r,.059,cos(t)*r-.029) for t,r in
              [(a,.506*(i+1)), (b,.506*(i+1)), (b,.506*i+.008), (a,.506*i+.008)]],
             rng.choice([grey, "aaa6a5","b1b1ae"]))
save("ClubMet_Footway")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/ClubMet.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
