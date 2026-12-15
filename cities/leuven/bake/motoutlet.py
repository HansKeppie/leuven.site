"""Motoutlet Motor Fashion and the angled Selekt showroom on Neringenweg.
blender -b --factory-startup --python cities/leuven/bake/motoutlet.py
"""
from math import cos, sin, pi, atan2, hypot, ceil
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
left, end, south = -8.575, 8.575, -21.2275
roof, glass, door = 4.322, 2.682, -4.02
lead, dark, black, ink = "363840", "20222a", "171b21", "161f27"
white, warm, cream = "fafafa", "fff8dd", "ece7df"
steel, grey, alloy, zinc = "737b84", "b6bdc2", "d1d6d5", "828995"
green, lemon, blue, red, yellow = "239878", "d6ee44", "334557", "d12c42", "ffca17"


def block(a, b, low, high, start, stop, colour):
    box((a+b)/2, (low+high)/2, (start+stop)/2, b-a, high-low, stop-start, colour)


def face(points, colour):
    add(points, [tuple(range(len(points)))], colour)


def disk(x, y, d, r, colour, n=20):
    face([(x+r*cos(k*2*pi/n), y+r*sin(k*2*pi/n), d) for k in range(n)], colour)


def ring(x, y, d, r, width, colour, n=20):
    for k in range(n):
        face([(x+(r-w)*cos(i*2*pi/n), y+(r-w)*sin(i*2*pi/n), d)
              for i, w in ((k, 0), (k+1, 0), (k+1, width), (k, width))], colour)


def rider(x, y, d, size, colour):
    # The simple rider silhouette seen over the bench by the rental desk.
    def stroke(points, width):
        for (u, v), (a, b) in zip(points, points[1:]):
            box(x+(u+a)*size/2, y+(v+b)*size/2, d, size*hypot(a-u, b-v)+.014,
                size*width, .008, colour, atan2(b-v, a-u))
    for u in (-.349, .349):
        ring(x+u*size, y-.273*size, d, size*.144, size*.05, colour)
    disk(x-.076*size, y+.333*size, d, size*.098, colour)
    stroke([(-.1, .225), (-.226, .012), (.02, -.084), (.04, -.302)], .134)
    stroke([(-.129, .182), (.058, .057), (.207, .063), (.349, -.273)], .067)
    stroke([(-.43, -.047), (-.116, -.194)], .081)
    stroke([(.136, -.27), (.109, 0)], .079)


# 3106 and the orange rental counter share one roof. The taller
# warehouse starts at the 10 m step in the side of the mapped footprint.
block(south, end, -.345, roof, -10.156, -1.411, zinc)
block(south, left, -.312, roof, -1.441, -.145, lead)
block(left, end, glass, roof, -1.438, -.091, lead)
block(left, end, -.257, .078, -1.454, -.05, lead)
block(left, left+.07, .008, glass, -1.429, -.037, ink)
block(end-.117, end, -.306, glass, -1.434, -.019, grey)
block(south-.055, end+.063, roof, roof+.065, -10.139, .051, alloy)
for i in range(24):
    box(south+.46+i*1.25, roof+.078, -5.03, .061, .041, 10.126, grey)
block(-20.357, 7.505, -.31, 5.745, -10.171, -9.937, alloy)
block(-20.393, 7.558, 5.722, 5.79, -10.189, -9.897, grey)
for i in range(13):
    y = 4.397+i*.099
    box(-6.421, y, -9.923, 27.86, .032, .046, grey)
for i in range(7):
    x = -17.925+i*3.746
    box(x, 4.964, -9.87, 2.57, .942, .091, lead)
    for dx in (-.829, 0, .829):
        box(x+dx, 4.964, -9.813, .788, .849, .043, "556372")
# Long silver courses turn into the service lane from the right window.
for i in range(39):
    d = -5.048
    box(end+.012, .075+i*.109, d, .075, .047, 10.065, alloy)
    box(end+.038, .054+i*.109, d, .042, .017, 10.064, steel)
for d in (-.04, -5.117, -10.028):
    box(end+.045, 2.135, d, .096, 4.458, .109, grey)
box(end+.09, 1.277, -5.632, .117, 2.58, 2.285, alloy)
box(end+.168, 1.299, -5.632, .045, 2.442, 2.141, blue)
box(end+.195, 1.299, -5.632, .057, 2.509, .054, grey)
for d in (-5.069, -6.158):
    box(end+.203, 1.733, d, .036, .627, .98, cream)
for d in (-.548, -7.536):
    box(end+.071, 3.736, d, .16, .248, .224, lead)
    box(end+.16, 3.728, d, .017, .195, .178, warm)
save("Motoutlet_Shell")

# A black, ribbed canopy with a pair of white lines above the doors.
block(-6.646, -1.337, 2.621, 4.363, -.216, 1.052, dark)
for i in range(11):
    for x in (-6.639, -1.342):
        box(x, 3.474, .011+.097*i, .044, 1.679, .036, lead)
for u, w, d in ((-3.99, 4.639, 1.108), (3.635, 9.379, .074)):
    box(u, 3.49, d, w+.156, 1.534, .104, steel)
    box(u, 3.49, d+.069, w, 1.319, .068, black if d>1 else white)
    for j in range(ceil(w/.294)):
        for y in (2.792, 4.185):
            box(u-w/2+.102+.294*j, y, d+.092, .019, .125, .032, ink)
    for v in (-.723, .723):
        box(u, 3.49+v, d+.059, w+.113, .026, .035, alloy)
    for dx in (-w*.375, 0, w*.375):
        rod((u+dx, 4.239, d), (u+dx, 4.384, d+.401), .021, lead)
        box(u+dx, 4.384, d+.395, .255, .115, .163, lead)
        box(u+dx, 4.319, d+.396, .213, .014, .124, cream)
for i in (-1, 1):
    box(door+i*1.24, 2.613, .41, 1.778, .023, .079, warm)
save("Motoutlet_Canopy")

# Broad square bends and narrow spaces in the black MOTOUTLET word.
# The gallery now shows a white field and a two-line black return sign.
def letters(word, x, y, d, w, h, colour):
    sizes = [(.313 if g in "Il" else 1) for g in word]
    pitch = w/sum(sizes)
    at = x-w*.5
    for glyph, size in zip(word,sizes):
        mid = at + pitch*size*.5
        high = .764*h if glyph in "oes" else h
        for k in (-1, 0, 1):
            sign(glyph,mid+.041*h*k,y+(high-h)*.5,d+.0006*k,.802*pitch*size,high,colour)
        at += pitch*size


def title(x, y, d):
    # A continuous square-cut stroke around the paired O's and U.
    for i, glyph in enumerate("MOTOUTLET"):
        start = len(vertices)
        if glyph in "MOULE":
            box(-.266,0,0,.177,1.095,.009,ink)
        if glyph in "MOU":
            box(.266,0,0,.177,1.095,.009,ink)
        if glyph in "OULE":
            box(0,-.469,0,.656,.156,.009,ink)
        if glyph in "OTE":
            box(0,.468,0,.703,.156,.009,ink)
        if glyph == "M":
            for side in (-1,1):
                box(side*.122,.195,0,.156,.675,.009,ink,-side*.343)
        if glyph == "T":
            box(0,0,0,.179,1.092,.009,ink)
        if glyph == "E":
            box(-.025,.014,0,.565,.159,.009,ink)
        move(start,x+(i-4)*.847,y,d)


title(3.625,3.491,.185)
letters("MOTOR", -5.161, 3.731, 1.224, 1.582, .471, white)
letters("FASHION", -3.148, 3.731, 1.224, 2.217, .471, white)
sign("OPEN 7/7", -3.99, 3.183, 1.224, 1.89, .373, white)
box(-7.584, 2.516, -.01, 1.986, 3.176, .099, dark)
box(-7.58, 3.006, .053, 1.891, 1.749, .069, white)
rider(-7.587, 3.005, .103, 1.698, black)
letters("MMF", -7.56, 1.698, .091, 1.196, .45, white)
save("Motoutlet_Sign")

# The glass in the entrance and two flanking lights sits behind the
# projecting sign. Keep a single pair of doors between the two rails.
for x in (-6.55, -5.225, -2.815, -1.476):
    box(x, 1.314, -.119, .077, 2.658, .147, alloy)
for x in (-5.899, -2.129):
    box(x, 1.337, -.126, 1.309, 2.602, .04, "374253")
for x in (door-.592, door+.592):
    box(x, 1.318, -.18, 1.174, 2.55, .064, "242d36")
    for dx in (-.573, .573):
        box(x+dx, 1.343, -.127, .043, 2.515, .084, steel)
    box(x, 1.004, -.143, 1.165, .042, .038, grey)
    box(x, 1.39, -.13, .229, .073, .021, cream)
for x in (-5.313, -2.723):
    box(x, 1.072, -.035, .159, .197, .098, ink)
    box(x, 1.079, .02, .108, .125, .022, steel)
box(door, .058, -.094, 2.409, .069, .329, grey)
box(door, 2.524, -.101, 2.431, .17, .086, lead)
box(door, 2.476, -.037, .247, .092, .087, black)
box(-1.809, 1.488, -.087, .382, .298, .037, cream)
for j in range(5):
    box(-1.803, 1.553-.033*j, -.062, .283, .01, .018, steel)
save("Motoutlet_Door")

# Four window bays. Set the jacket rails, shells and helmet visors
# behind the panes so they separate at an angle from the sales decals.
block(-1.387, end, .009, .173, -.141, .076, ink)
for i in range(5):
    box(-1.375+i*2.466, 1.356, -.015, .096 if i!=2 else .198, 2.625, .129, lead)
for y in (.16, 2.626):
    box(3.553, y, -.033, 9.911, .106, .164, black)
block(-1.421, end, .043, 2.687, -1.443, -1.386, ink)
block(-1.387, end, .14, .272, -1.423, -.094, "595b60")
for n in range(4):
    x = -.142+2.466*n
    box(x, 2.565, -.718, 1.911, .04, .129, warm)
    if n==1:
        for i in range(3):
            y = .324+.524*i
            box(x, y, -.631, 2.257, .051, .536, steel)
            for k, colour in enumerate((cream, "e3c629", "a53c35", "464d5d")):
                u = x+(k-1.5)*.505
                loft([(u, y+t, -.569, r, r*1.13) for t, r in (
                    (.024, .142), (.172, .186), (.296, .152), (.361, .062))], colour, 10)
                box(u, y+.192, -.383, .29, .109, .057, "1f2834")
                box(u, y+.227, -.352, .237, .013, .011, grey)
        continue
    rod((x-1.111, 1.967, -.608), (x+1.111, 1.967, -.608), .023, grey)
    for k in range(4):
        u = x+(k-1.5)*.526
        tone = (("56685e", "b8cd37", red, steel), (lead,)*4,
                (dark, "bc5951", steel, "3c465b"), (cream, alloy, white, "bfc9c2"))[n][k]
        rod((u, 1.759, -.609), (u, 1.962, -.611), .013, grey, 5)
        loft([(u, y, -.598, w, t) for y,w,t in (
            (.676,.158,.104), (1.478,.194,.126), (1.719,.21,.122), (1.789,.073,.089))], tone, 6)
        for side in (-1, 1):
            box(u+side*.207, 1.302, -.554, .091, .716, .152, tone, side*.117)
            box(u+side*.245, .971, -.557, .093, .074, .161, black, side*.117)
            box(u+side*.211, 1.231, -.561, .103, .061, .167, grey, side*.117)
            box(u+side*.102, 1.486, -.485, .124, .042, .039, cream if n!=3 else ink)
            box(u+side*.085, .906, -.488, .077, .012, .055, ink, side*.491)
        box(u,.716,-.604,.326,.086,.223,lead)
        box(u,1.773,-.592,.179,.104,.172,ink)
        box(u, 1.188, -.486, .015, 1.074, .059, black)
save("Motoutlet_Stock")
for i in range(4):
    box(-.142+2.466*i, 1.389, -.056, 2.425, 2.5, .04, "b6c0c6")
save("Motoutlet_Screen")
for x in (.557, 4.982):
    disk(x, 1.63, -.015, .232, white)
    disk(x, 1.63, -.013, .217, red)
    sign("SALE", x, 1.693, -.01, .237, .071, white)
    sign("10%" if x<1 else "30%", x, 1.568, -.01, .278, .112, white)
for x, slope in ((-.732,.362),(2.648,.12),(6.717,-.368)):
    a = len(vertices)
    box(x, 1.952, -.02, .724, .195, .009, red)
    sign("SALE", x, 1.952, -.011, .658, .148, white)
    for i in range(a, len(vertices)):
        u,v,w = vertices[i]
        vertices[i] = (x+(u-x)*cos(slope)-(w-1.952)*sin(slope),v,
                       1.952+(u-x)*sin(slope)+(w-1.952)*cos(slope))
save("Motoutlet_Decals")

# Forecourt level relative to the shop origin. Interpolate the street
# terrain samples at 3 m intervals in depth and 6 m across the site.
levels = (
    (85,80,74,68,70,95,137,178),
    (80,75,70,64,94,135,176,217),
    (75,70,65,91,132,174,214,252),
    (70,65,88,130,167,200,232,265),
    (63,84,114,147,180,213,246,278),
    (74,97,125,157,191,226,259,292),
    (94,116,139,170,201,232,263,301),
    (115,137,157,184,215,246,277,309),
)


def level(x, d):
    a = min(6.999, max(0, (x+21)/6))
    b = min(6.999, max(0, d/3))
    u, v = int(a), int(b)
    def row(j):
        return levels[j][v]*(1-b+v)+levels[j][v+1]*(b-v)
    return (row(u)*(1-a+u)+row(u+1)*(a-u))*.001-.065


def paving(a, b, near, far, colour, lift=.031):
    n, m = ceil((b-a)/2.75), ceil((far-near)/2.87)
    for i in range(n):
        for j in range(m):
            points = []
            for t, q in ((0, 0), (0, 1), (1, 1), (1, 0)):
                x, z = a+(b-a)*(i+t)/n, near+(far-near)*(j+q)/m
                points.append((x,level(x,z)+lift,z))
            add(points, [(0,1,2),(2,3,0)], colour)


paving(south, -8.851, -.169, 18.977, "817e77")
paving(-8.851, 13.925, -.208, 18.977, "616166")
paving(13.925, 17.749, -.214, 16.644, "777779")
paving(8.503, 13.924, -10.096, -.208, "67676b")
for i in range(5):
    u = -1.132+i*2.39
    paving(u, u+.052, .969, 5.263, cream, .044)
paving(-1.133, 8.476, 5.242, 5.303, cream, .044)
paving(6.462, 7.112, 8.809, 9.469, grey, .051)
paving(6.503, 7.072, 8.852, 9.423, "59433b", .056)
save("Motoutlet_Forecourt")

# The parallel safety rails guide the approach. Both have a square
# foot on each end and curved corners beneath the top rail.
for u in (-4.987, -3.053):
    for d, s in ((1.207,1), (2.265,-1)):
        box(u,.049,d,.172,.037,.179,yellow)
        for k in range(5):
            rod((u,.057+.168*k,d),(u,.225+.168*k,d),.043,yellow if k%2==0 else ink,10)
        for k in range(4):
            def bend(j):
                a = pi*j/8
                return u,.897+.097*sin(a),d+s*.097*(1-cos(a))
            rod(bend(k),bend(k+1),.043,yellow,10)
    for k in range(5):
        d = 1.304+.1728*k
        rod((u,.994,d),(u,.994,d+.1728),.043,black if k%2==0 else yellow,10)
# Galvanised guard rail and seven rounded wheel stops along the glass.
for y,z,w,h in ((.457,.373,.068,.254),(.548,.416,.059,.058),(.383,.416,.058,.068)):
    box(3.564,y,z,9.37,h,w,grey)
for u in (-1.006, .842, 2.69, 4.536, 6.382, 8.199):
    box(u,.296,.278,.102,.592,.121,steel)
    box(u,.466,.42,.045,.054,.072,lead)
for u in (-.579, .785, 2.149, 3.513, 4.877, 6.241, 7.605):
    box(u,.092,.748,1.121,.122,.396,"9b9286")
    rod((u-.532,.162,.719),(u+.532,.162,.719),.135,"82796f",12)
for u in (-8.26, -6.695):
    box(u,.268,.368,.084,.524,.436,steel)
box(-7.489,.481,.337,1.898,.092,.443,grey)
for i in range(3):
    box(-7.49,.603+i*.109,.226,1.886,.086,.061,zinc)
save("Motoutlet_Rails")

# Boels is the immediate neighbour. The fence separates the hire
# yard from the asphalt in front of the shop and stops at the verge.
orange, rust = "db682f", "b04621"
block(south,left,2.673,4.087,-.158,.085,orange)
for i in range(13):
    box(-14.915,2.726+i*.11,.101,12.663,.033,.066,rust)
for x in (south+.047, -17.087,-12.874,left-.043):
    box(x,1.348,.046,.16,2.74,.206,orange)
for i in range(11):
    box(-20.604+i*1.143,1.427,-.061,1.083,2.425,.106,"485963")
block(-17.499,-12.031,2.376,5.489,.083,.696,orange)
for i in range(22):
    box(-14.764,2.485+i*.139,.701,5.452,.057,.032,rust)
box(-14.764,4.223,.738,4.492,1.074,.042,white)
letters("Boels",-14.764,4.225,.783,3.994,.854,ink)
sign("RENTAL",-13.43,3.263,.756,1.757,.398,white)
for i in range(4):
    x = -17.95+i*2.383
    box(x,.584,5.513,1.571,.804,2.784,orange)
    for z in (4.38,6.497):
        for dx in (-.776,.776):
            rod((x+dx-.09,.376,z),(x+dx+.091,.376,z),.31,ink)
    for j in range(3):
        box(x,1.197+j*.204,5.51,1.473,.094,2.63,steel)
    for dx in (-.678,.678):
        box(x+dx,1.962,5.504,.061,.055,2.655,orange)
        for z in (4.196,6.854):
            box(x+dx,1.504,z,.079,.961,.076,orange)


def fence(x, z, width, angle=0):
    start = len(vertices)
    for j in range(ceil(width/2)+1):
        a = width*j/ceil(width/2)
        box(a,1,0,.079,2.223,.081,steel)
    for j in range(ceil(width/.182)):
        box(.088+j*.182,1.055,0,.011,1.913,.016,grey)
    for y in (.212, .504, 1.461, 1.975):
        box(width/2,y,0,width,.034,.052,grey)
    move(start,x,level(x,z),z,angle)


fence(-19.1,18.614,10.21)
for z in (.508,6.542,12.577):
    fence(-8.89,z,6.037,-pi/2)
box(-8.829,1.278,16.912,.052,1.243,5.194,black)
sign("MOTOUTLET",-8.798,1.544,16.912,4.542,.516,lemon,pi/2)
sign("YOUR RIDE, YOUR STYLE",-8.798,1,16.912,4.622,.332,white,pi/2)
for x in (-17.84,-15.103,-12.364):
    first = len(vertices)
    turned(x,0,19.37,[(0,.048),(6.986,.043)],grey,8)
    box(x+.449,5.461,19.377,.811,2.889,.039,orange)
    box(x+.449,6.55,19.41,.733,.326,.047,white)
    sign("Boels",x+.449,6.549,19.443,.583,.199,black)
    move(first,0,0,-1.471)
save("Motoutlet_Boels")

# At the parking boundary a green shipping container with a two-bike
# banner faces the shop. The pitched timber hut sits behind it.
container = len(vertices)
box(16.43,1.448,11.86,2.408,2.642,6.074,"39534a")
for i in range(24):
    box(17.623,1.447,9.064+.246*i,.094,2.626,.127,"48685d")
for d in (8.839,14.894):
    for i in range(4):
        box(15.487+i*.62,1.449,d,.077,2.458,.082,grey)
box(15.222,1.426,11.87,.06,2.559,5.856,cream)
sign("MOTOR FASHION",15.175,2.232,11.87,5.426,.596,black,-pi/2)
for j,d in enumerate((10.405,13.31)):
    box(15.148,1.011,d,.032,1.621,2.87,"b5b461" if j==0 else "83aeb1")
    start = len(vertices)
    rider(0,0,.01,1.645,ink)
    move(start,15.123,1.037,d,-pi/2)
box(16.429,1.22,16.811,2.443,2.094,2.453,"65493d")
for i in range(14):
    y = .267+i*.144
    box(16.429,y,18.042,2.446,.134,.043,"8c6451")
    box(15.194,y,16.813,.043,.134,2.445,"795849")
for s in (-1,1):
    box(16.43+s*.661,2.509,16.812,1.443,.116,2.733,"659456",-s*.352)
    box(16.43+s*.661,2.512,18.178,1.477,.123,.069,"b74033",-s*.352)
face([(15.221,2.249,18.055),(17.638,2.249,18.055),(16.43,2.763,18.055)],"8c6451")
box(16.431,1.685,18.081,2.371,.971,.037,"c13f43")
box(15.155,1.687,16.811,.046,1.005,2.371,"c13f43")
for y,line in ((1.892,"MOTOUTLET"),(1.47,"MOTOR FASHION")):
    sign(line,16.43,y,18.106,2.262,.354,white)
    sign(line,15.118,y,16.811,2.217,.354,white,-pi/2)
move(container,0,-.045,-2.05)
box(15.814,.661,3.282,2.071,1.148,.848,alloy)
sign("MOTOUTLET",15.812,.971,3.716,1.837,.247,ink)
ring(15.811,.543,3.716,.217,.024,ink)
sign("M",15.811,.542,3.721,.283,.227,ink)
flags = len(vertices)
for u in (14.96,17.76,20.56):
    turned(u,.061,7.028,[(0,.047),(5.391,.044)],cream,8)
    box(u+.386,5.356,7.028,.831,.039,.036,grey)
    box(u+.429,4.195,7.028,.694,2.228,.038,cream)
    for side in (-1,1):
        sign("VOLVO",u+.429,5.019,7.028+side*.029,.572,.124,ink,pi if side<0 else 0)
        sign("SELEKT",u+.429,4.825,7.028+side*.029,.579,.117,ink,pi if side<0 else 0)
move(flags,0,0,-1.007)
save("Motoutlet_Yard")

# The old marker at 3102 is about 39 m from the new window. Follow
# the three edges of the narrow apron and set the higher hall back.
showroom = len(vertices)


def selekt(u, v, w, d, panels, names, entrance=None):
    start = len(vertices)
    span, angle = hypot(w-u,d-v), atan2(v-d,w-u)
    box(span/2,1.623,.049,span+.089,3.664,.123,steel)
    box(span/2,2.966,.168,span+.177,.946,.279,white)
    for y in (2.498,3.446):
        box(span/2,y,.199,span+.191,.041,.271,zinc)
    box(span/2,.132,.149,span+.088,.194,.154,grey)
    for i in range(panels+1):
        if entrance is not None and abs(span*i/panels-entrance)<1.17:
            continue
        box(span*i/panels,1.334,.143,.045,2.394,.074,alloy)
    if entrance is not None:
        for x in (entrance-1.09,entrance,entrance+1.09):
            box(x,1.245,.203,.11,2.462,.09,alloy)
        box(entrance,2.255,.204,2.231,.124,.099,alloy)
        box(entrance,.106,.198,2.251,.13,.115,alloy)
        for x in (entrance-.135,entrance+.135):
            box(x,1.054,.27,.031,.391,.046,zinc)
    for x in names:
        for dy in (-.015,0,.015):
            for dx in (-.018,.018):
                sign("VOLVO",x-1.419+dx,2.965+dy,.337+dy*.013+dx*.012,2.686,.413,"192435")
        sign("S E L E K T",x+1.305,2.964,.337,1.993,.368,"192435")
        ring(x+2.826,2.981,.339,.321,.034,ink)
        sign("VOLVO",x+2.826,2.971,.344,.518,.117,ink)
        box(x+3.095,3.24,.343,.193,.039,.017,ink,pi/4)
    if not names:
        box(span-1.145,.817,.239,.729,.232,.029,white)
        sign("3102",span-1.145,.819,.267,.508,.139,black)
    move(start,u,.034,v,angle)


selekt(-17.187,-9.471,-10.497,.009,5,[7.948])
selekt(-10.497,.009,5.822,.007,7,[3.941,12.102],4.301)
selekt(5.822,.007,11.029,-3.72,3,[],2.526)
# The tall tile wall sits inside the low glass wing. Stop it at the
# end of the left return. Cover the apron and both mitres.
low = [(-17.187,-9.471),(-10.497,.009),(5.822,.007),(11.029,-3.72),
       (10.56,-4.417),(10.56,-10.015),(-16.548,-10.015)]
add([(u,3.398,d) for u,d in low],[(0,1,6),(1,2,6),(2,5,6),(2,4,5),(2,3,4)],grey)
for u,d,a,b in ((-16.545,-9.969,10.556,-9.969),(10.556,-9.969,10.556,-4.416),
                 (10.563,-4.416,16.312,3.81)):
    start = len(vertices)
    span = hypot(a-u,b-d)
    box(span/2,2.511,.057,span+.092,5.613,.145,grey)
    for j in range(ceil(span/.31)):
        box(.105+j*.31,2.589,.158,.085,5.423,.089,alloy)
    box(span/2,5.309,.119,span+.178,.071,.206,steel)
    move(start,u,.033,d,atan2(d-b,a-u))
# The metal return along the access lane hides the generic brickwork.
first = len(vertices)
box(16.81,1.612,.041,33.672,3.592,.137,grey)
for j in range(108):
    box(.153+j*.311,1.641,.141,.064,3.481,.071,alloy)
for u in (23.55,28.27):
    box(u,1.53,.174,3.419,2.161,.097,black)
    box(u,1.53,.227,3.302,2.032,.039,"34414a")
for u in (4.72,13.16):
    box(u,1.594,.185,4.87,3.354,.085,zinc)
    for i in range(16):
        box(u,.162+i*.194,.236,4.737,.17,.041,grey)
move(first,11.009,.095,-29.255,atan2(-19.286,-27.554))
first = len(vertices)
box(.406,1.65,.022,.868,3.535,.183,alloy)
move(first,-16.545,.043,-9.969,atan2(-.498,-.642))
move(showroom,37.4131,0,-9.9209,2.0874-1.128721356)
save("Motoutlet_Selekt")

showroom = len(vertices)
for u,v,w,d in ((-17.187,-9.471,-10.497,.009),(-10.497,.009,5.822,.007),(5.822,.007,11.029,-3.72)):
    first = len(vertices)
    width = hypot(w-u,d-v)
    box(width/2,1.332,.124,width-.041,2.356,.033,"354757")
    move(first,u,.033,v,atan2(v-d,w-u))
move(showroom,37.4131,0,-9.9209,2.0874-1.128721356)
save("Motoutlet_Glass")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Motoutlet.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
