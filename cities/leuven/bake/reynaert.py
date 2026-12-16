"""De Reynaert, Frederik Lintsstraat 162 and the two neighbouring bays.
blender -b --factory-startup --python cities/leuven/bake/reynaert.py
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
rng = Random(233)
left, turn, door = -9.33, 3.439, 1.364
outline = [(left, .018), (turn, .018), (6.067, -.716), (8.509, -3.277), (12.578, -6.789),
           (2.68, -18.14), (-.163, -13.95), (-9.38, -13.54)]
red, rose, trim, seam = "be6554", "c27461", "984b40", "93493f"
coral, ruby = "c83338", "8b1d32"
ink, iron, lead, pewter = "16151a", "333442", "4d4d55", "81818a"
ivory, cream, white, zinc = "ebe2bd", "eae2d7", "fcf7ed", "a7a9ac"
sky, cobalt, teal, honey = "83a2ae", "23458b", "3e565c", "cc9344"
grey, stone, granite = "aaa6a4", "968e8b", "797274"
oak, bark, dark, walnut = "9a7359", "705043", "382a2a", "5c3a2a"


def block(a, b, low, high, start, stop, colour):
    box((a+b)/2, (low+high)/2, (start+stop)/2, b-a, high-low, stop-start, colour)


def face(points, colour):
    add(points, [tuple(range(len(points)))], colour)


def disc(x, y, d, r, colour, depth=.012, n=22):
    rod((x, y, d-depth/2), (x, y, d+depth/2), r, colour, n)


def facet(n):
    x, z = outline[n]
    u, d = outline[n+1]
    return x, z, atan2(z-d, u-x), hypot(u-x, d-z)


def fold(n, start=0):
    x, z, yaw, _ = facet(n)
    move(start, x if n else 0, 0, z, yaw)


def frame(x, y, d, width, height, rail, depth, colour):
    for s in [-1, 1]:
        box(x+s*(width-rail)/2, y, d, rail, height, depth, colour)
        box(x, y+s*(height-rail)/2, d, width-rail*2, rail, depth, colour)


# Low hip over the red block. The roof breaks where the cream house
# starts. Continue around the complete old volumes behind the cornices.
cap = 7.986
ridge = (-3.384, 11.023, -6.067)
end = (2.393, 10.858, -6.397)
hip = (1.406, 10.976, -11.614)
lip = [(x, cap, d) for x, d in outline]
for i, nodes in enumerate([[end, ridge], [end], [end], [end], [hip, end], [hip], [ridge, hip], [ridge]]):
    face([lip[i], lip[(i+1) % 8], *nodes], "875348" if i != 3 else "5d5049")
face([ridge, end, hip], "7d4738")
for p, q in [(ridge, end), (end, hip), (lip[0], ridge), (lip[1], end), (lip[2], end),
             (lip[3], end), (lip[4], end), (lip[-1], ridge)]:
    rod(p, q, .063, "694638")
save("Reynaert_Tile")

for i in [4, 5, 6, 7]:
    x, d = outline[i]
    u, v = outline[(i+1) % len(outline)]
    face([(x, -.55, d), (u, -.55, v), (u, cap, v), (x, cap, d)], cream if i == 4 else trim)
save("Reynaert_Lime")

# Recess the entrance and the two domestic doors behind the red render.
# Cut the ruled joints short of the reveals. No brick shader on this paint.
for n in range(4):
    x, z, yaw, length = facet(n)
    a, b = (left, turn) if not n else (0, length)
    first = len(vertices)
    tint = red if n != 3 else "ded6b7"
    line = seam if n != 3 else "a99e8a"
    opening = [(-8.92, -7.685), (door-.751, door+.751), None, (.448, 1.614)][n]
    spans = [(a, opening[0]), (opening[1], b)] if opening else [(a, b)]
    for l, r in spans:
        block(l, r, -.45, 3.717, -.216, .036, tint)
        block(l, r, -.39, .659, .011, .084, stone)
        pieces = max(1, round((r-l)/1.234))
        for j in range(pieces):
            box(l+(j+.5)*(r-l)/pieces, .331, .085, (r-l)/pieces-.012, .654, .026,
                rng.choice([grey, stone, "9e9998"]))
    block(a, b, 3.717, cap, -.215, .036, tint)
    for k in range(34):
        h = .679+k*.209
        for l, r in spans if h < 3.717 else [(a, b)]:
            face([(l, h, .037), (r, h, .037), (r, h+.009, .037), (l, h+.009, .037)], line)
            for j in range(round(2.26*(r-l))):
                u = l+(.224 if k % 2 else .429)+j*.445
                if u < r-.007:
                    face([(u, h, .037), (u+.006, h, .037), (u+.006, h+.209, .037), (u, h+.209, .037)], line)
    for y, h, depth, colour in [
        (4.208,.067,.111,line), (7.468,.081,.078,line), (7.561,.117,.127,tint),
        (7.669,.08,.173,cream), (7.756,.081,.352,ivory), (7.823,.082,.427,white),
        (7.873,.042,.447,zinc), (7.944,.112,.462,cream), (7.99,.034,.477,pewter),
    ]:
        over = .261*depth
        block(a-over, b+over, y-h/2, y+h/2, -.026, depth, colour)
    for k in range(round(length/.308)):
        box(a+.148+k*.308, 7.711, .209, .081, .092, .212, cream)
    # The cable jogs down around the top of the poster window.
    wire = [(a, 4.015), (b, 4.015)]
    if not n:
        wire = [(a, 4.015), (-3.645, 4.015), (-3.536, 4.217), (b, 4.217)]
    for p, q in zip(wire, wire[1:]):
        rod((*p,.152),(*q,.152),.026,iron)
    fold(n, first)
save("Reynaert_Render")


def surround(x, lo, hi, width, tint=trim, fancy=True):
    centre = (hi+lo)/2
    for s in [-1, 1]:
        box(x+s*(width+.126)/2, centre, .116, .126, hi-lo+.163, .19, tint)
        box(x+s*(width+.053)/2, centre, .204, .028, hi-lo+.083, .042, rose if tint == trim else cream)
    box(x, lo-.068, .136, width+.292, .136, .249, grey)
    box(x, hi+.065, .116, width+.264, .13, .194, tint)
    if fancy:
        for y, h, over, depth, c in [(.178,.131,.362,.224,tint), (.237,.049,.454,.256,tint),
                                      (.274,.053,.492,.28,seam if tint == trim else stone)]:
            box(x, hi+y, depth/2, width+over, h, depth, c)


# Sashed windows, two deep French openings and their black railings.
uppers = [(0,-8.231,1.128,False), (0,-5.684,1.612,True), (0,-1.246,1.247,False),
          (0,1.274,1.214,False), (1,door,1.443,True), (2,1.913,1.383,False),
          (3,1.03,1.018,False), (3,3.55,1.573,True), (3,3.55,1.969,False)]
for k, (n, x, w, deep) in enumerate(uppers):
    first = len(vertices)
    lo, hi = (1.218, 3.566) if k == 8 else (4.493 if deep else 4.883, 6.977)
    surround(x, lo, hi, w, trim if n != 3 else "c5bea4")
    y = (lo+hi)/2
    box(x, y, .064, w, hi-lo, .046, ink)
    glass = rng.choice(["5c5960", "72798a", "585766", "484959"])
    box(x, y, .097, w-.112, hi-lo-.137, .02, glass)
    for j in range(8):
        if j < 2 or j > 5 or k == 8:
            box(x+(j-3.5)*w/8, y-.251, .112, w/8-.012, hi-lo-.609, .018,
                rng.choice(["807d79", "a29d96", "8d9198"]) if k != 8 else "a9a389")
    frame(x, y, .128, w-.034, hi-lo-.032, .061, .044, white if n != 3 else pewter)
    box(x, hi-.536, .154, w-.073, .072, .077, cream if n != 3 else stone)
    box(x, y-.268, .154, .069, hi-lo-.557, .071, white if n != 3 else pewter)
    if deep:
        if n == 3:
            box(x, lo+.438, .247, w-.044, .808, .015, "a4b9b4")
        else:
            for j in range(12):
                u = x+w*(j/11-.5)
                rod((u,lo-.068,.307), (u,lo+.891,.307), .011, iron)
                disc(u, lo+.717, .307, .028, iron, .031, 7)
            for y in [lo-.042, lo+.884]:
                box(x, y, .311, w+.221, .039, .052, ink)
                for s in [-1,1]:
                    box(x+s*(w+.158)/2, y, .22, .029, .028, .212, iron)
    fold(n, first)
save("Reynaert_Upper")


# The broad bay has no central door. Fluted red pilasters, a timber
# kick panel and a radial leaded fanlight surround the name on the glass.
x, w = .094, 4.241
surround(x, .798, 3.829, w)
for t in [-1, 1]:
    u = x+t*(w+.207)/2
    box(u, 2.262, .237, .202, 2.983, .112, trim)
    for k in range(3):
        box(u+(k-1)*.059, 1.664, .306, .031, 1.685, .082, rose)
    for h in [.893, 1.443, 1.969, 2.376, 3.624]:
        for o, width in [(0,.255),(.042,.271),(.092,.239)]:
            box(u, h+o, .273, width, .039, .179, rose if o else seam)
    disc(u, 2.896, .316, .076, seam)
    disc(u, 2.896, .328, .051, rose)
for h, width, d, colour in [(3.872,4.87,.374,trim), (3.99,5.04,.449,seam), (4.059,5.127,.482,rose)]:
    box(x,h,d/2,width,.107,d,colour)
for k in range(57):
    box(x+w*((k+.5)/57-.5),1.116,.123,w/57-.006,.646,.121,rng.choice([bark,oak,"785b4b","664a39"]))
for h in [.809,1.449,2.822,3.349,3.817]:
    box(x,h,.151,w,.053,.141,honey if h>2.7 else bark)
box(x,3.087,.116,w,.477,.051,"97a29e")
box(x,3.594,.115,w,.416,.046,iron)
for i in range(18):
    a, b = x+w*(i/18-.5), x+w*((i+1)/18-.5)
    tint = ["adc3c1", "f7e9be", "59838b", "bc7d56", "d7c772", "778f91"][min(i,17-i) % 6]
    face([(x,3.392,.15), (b-.022,3.792,.15), (a+.022,3.792,.15)], tint)
for t in [-1,1]:
    for j in range(3):
        y = 3.412+j*.124
        face([(x,3.387,.151),(x+t*w*.494,y,.151),(x+t*w*.494,y+.103,.151)],["bac4bd","dfc999","a9bbbd"][j])
    for j in range(5):
        box(x+t*(.209+j*.411),3.593,.158,.012,.406,.01,lead)
disc(x,3.398,.162,.116,bark)
disc(x,3.398,.179,.088,honey)
# Keep the semi-circle wholly above the transom.
box(x,3.337,.199,.289,.106,.011,oak)
save("Reynaert_Fan")
box(x,2.134,.096,w-.03,1.368,.042,"261f1f")
for k in range(11):
    u = x+(k-5)*.381
    for i in range(3):
        box(u+i*.092,1.517,.121,.064,.148+.049*i,.014,"54473d")
    box(u,2.736,.124,.143,.125,.02,"564136")
save("Reynaert_Glass")


def italic(word, x, y, d, w, h, colour):
    first = len(vertices)
    sign(word, x, y, d, w, h, colour)
    for i in range(first, len(vertices)):
        a, b, t = vertices[i]
        vertices[i] = (a+(t-y)*(.313 if w > 0 else -.313),b,t)


italic("Café", x, 3.093, .163, 1.145, .337, "565355")
italic("De Reynaert", x, 2.246, .151, 2.863, .438, ivory)
for k in range(26):
    t = pi*(1.012+1.092*k/26)
    u = t+pi*1.092/26
    rod((x-.133+.462*cos(t),2.103+.365*sin(t),.163),
        (x-.133+.462*cos(u),2.103+.365*sin(u),.163),.013,ivory,5)
rod((x-.595,2.095,.163),(x-.639,2.229,.163),.017,ivory,5)
# Little seated fox in the upper frosted pane.
u = x+1.663
for p, q in [((0,-.183),(.087,-.112)), ((.087,-.112),(-.081,.115)), ((-.081,.115),(-.201,.163)),
             ((-.201,.163),(-.093,.138)), ((-.093,.138),(-.067,.203)), ((-.067,.203),(.074,.05)),
             ((.074,.05),(.166,-.089)), ((.166,-.089),(.319,.084)), ((.319,.084),(.251,-.124)),
             ((.251,-.124),(0,-.183))]:
    rod((u+p[0],3.082+p[1],.157),(u+q[0],3.082+q[1],.157),.011,lead,5)
save("Reynaert_Name")

# Two rows of posters behind the neighbour's sash. Suggest graphics and
# the central bird drawing without attributing individual events.
x = -5.648
surround(x, 1.241, 3.661, 2.323, trim, False)
box(x, 2.451, .093, 2.32, 2.42, .087, dark)
frame(x, 2.452, .149, 2.269, 2.396, .067, .082, bark)
box(x, 2.469, .152, 2.265, .061, .082, oak)
for k, shade in enumerate([ivory, "d68476", "c7c0a3", "7cbfce", cream, white]):
    a = x+(k % 3-1)*.706
    y = 2.938 if k < 3 else 1.768
    box(a, y, .162, .643, .789, .016, shade)
    if k == 1:
        box(a, y-.104, .177, .636, .571, .011, "7daeb8")
        for t in [-1, 1]:
            face([(a,y-.051,.188),(a+t*.227,y+.146,.188),(a+t*.169,y-.071,.188),(a,y-.183,.188)], ink)
    else:
        disc(a,y+.069,.186,.149,[ruby,coral,teal][k % 3],.019,15)
        for i in range(4):
            box(a,y-.176-i*.043,.193,.303+.106*(i % 3),.015,.01,iron)
        for j in range(4):
            box(a-.147+j*.093,y+.071,.201,.064,.124,.011,cream,j*.488)
    box(a, y+.315, .184, .49, .05, .01, iron)
save("Reynaert_Posters")

# Corner door and the white and grey domestic doors on either side.
for n, x, w, number, tint in [(0,-8.302,1.235,"128",cream), (3,1.031,1.166,"160",pewter)]:
    begin = len(vertices)
    box(x,1.992,-.141,w,3.542,.153,tint)
    box(x,3.241,-.056,w-.162,.604,.044,"5b5652")
    frame(x,2.004,-.043,w-.043,3.356,.088,.063,tint)
    frame(x,1.584,-.059,w-.226,2.309,.047,.048,zinc)
    box(x,2.877,-.027,w-.053,.079,.086,tint)
    box(x-.322,1.481,-.003,.037,.379,.079,lead)
    box(x+w/2+.189,1.433,.062,.197,.139,.029,ivory)
    sign(number,x+w/2+.189,1.433,.082,.141,.073,iron)
    box(x+w/2+.279,1.106,.151,.353,.331,.143,zinc)
    box(x+w/2+.279,1.175,.226,.261,.027,.014,ink)
    for i in range(2):
        block(x-w/2,x+w/2,-.134,.175+i*.154,-.254,.39-.182*i,grey if i else granite)
    fold(n, begin)
save("Reynaert_Houses")

x = door
block(x-.752,x+.752,.368,3.788,-.274,-.193,dark)
for k in range(3):
    block(x-.778,x+.778,-.185,.177+k*.157,-.38,.486-.188*k,stone if k == 1 else granite)
    box(x,.164+k*.157,.494-.188*k,1.607,.034,.064,grey)
for s in [-1, 1]:
    u = x+s*.337
    frame(u,1.652,-.116,.676,2.348,.092,.183,bark)
    box(u,1.993,-.155,.562,1.435,.032,"261f21")
    for y,h in [(.914,.502),(1.984,1.455)]:
        frame(u,y,-.061,.547,h,.051,.157,walnut)
        frame(u,y,.003,.469,h-.088,.023,.039,oak)
    box(u,.91,-.061,.356,.277,.112,bark)
    box(u,1.279,-.044,.48,.106,.101,oak)
    disc(u,2.43,-.122,.151,grey)
    disc(u,2.43,-.108,.136,lead)
    for j in range(4):
        box(u-.072+.049*j,2.446,-.096,.036,.13,.017,ivory,.13*j)
    box(u,2.881,-.127,.677,.758,.126,walnut)
box(x,3.261,-.122,1.28,.678,.051,"271e1e")
frame(x,3.261,-.088,1.368,.788,.051,.086,bark)
box(x,1.688,-.021,.067,2.348,.118,oak)
box(x+.361,1.366,-.004,.321,.082,.045,honey)
box(x+.361,1.364,.02,.262,.032,.011,dark)
disc(x+.142,1.611,.044,.059,honey,.104,16)
for t in [-1,1]:
    box(x+t*.769,2.128,.061,.041,3.326,.095,rose)
    box(x+.971,1.831+t*.086,.067,.141,.118,.049,honey if t == 1 else grey)
sign("162",x+.971,1.917,.094,.108,.056,ink)
fold(1)
save("Reynaert_Door")

# Smaller wooden sash on Frederik Lintsstraat, immediately above the
# cellar with a second, angled grate over the opening in the footway.
x = 1.923
surround(x,1.15,3.591,1.537,trim,False)
frame(x,2.369,.118,1.514,2.424,.087,.098,bark)
box(x,2.589,.156,1.424,.073,.096,oak)
box(x,2.37,.078,1.476,2.399,.047,"443733")
box(x,.426,.116,1.564,.744,.176,grey)
box(x,.368,.197,1.392,.627,.027,iron)
for j in range(16):
    u = x+(j-7.5)*.087
    box(u,.344,.239,.023,.583,.094,pewter)
    box(u,.079,.336,.021,.054,.369,lead)
for h in [.052,.628]:
    box(x,h,.247,1.409,.049,.107,pewter)
box(x,.068,.491,1.437,.063,.071,granite)
fold(2)
save("Reynaert_Cellar")


# Corner lanterns and two perpendicular enamel blades.
for t in [-1,1]:
    u = door+t*1.092
    box(u,2.978,.272,.076,.082,.473,ink)
    box(u,2.838,.527,.334,.423,.357,ruby)
    for y in [2.611,3.051]:
        box(u,y,.527,.416,.047,.441,iron)
    for k in range(4):
        first = len(vertices)
        frame(0,0,.184,.33,.41,.026,.036,ink)
        disc(0,.049,.186,.121,cream,.014,15)
        italic("Cristal",0,.055,.196,.219,.078,ruby)
        sign("1928",0,-.116,.189,.218,.071,white)
        move(first,u,2.838,.527,k*pi/2)
fold(1)
save("Reynaert_Lanterns")

for n, u, y in [(0,2.862,3.656), (2,3.147,3.743)]:
    first = len(vertices)
    box(0,.262,0,.971,.037,.036,iron)
    for t in [-1,1]:
        box(t*.222,.174,0,.022,.197,.025,iron)
    if n == 2:
        box(0,0,0,.829,.288,.099,ruby)
    else:
        oval(0,0,0,.408,.196,.057,iron,24)
        for t in [-1,1]:
            face([(.384*cos(j*pi/16), .174*sin(j*pi/16), .063*t) for j in range(32)], cream)
            for j in range(12):
                a, b = j*pi/12, (j+1)*pi/12
                rod((t*.271*cos(a),.265+.107*sin(a),0), (t*.271*cos(b),.265+.107*sin(b),0),.009,iron,5)
    for t in [-1,1]:
        if n == 2:
            italic("Cristal",0,0,t*.069,.683*t,.183,white)
        else:
            italic("S",-.227*t,0,t*.069,.091*t,.184,ruby)
            italic("egafredo",.061*t,0,t*.069,.471*t,.141,iron)
    move(first,u,y,.534,pi/2)
    fold(n,first)
save("Reynaert_Blade")


def cycle(x, y, d, colour, yaw, hanging=False):
    first = len(vertices)
    for axle in [-.552,.552]:
        for j in range(24):
            a,b = j*pi/12,(j+1)*pi/12
            p = (axle+.346*cos(a),.362+.346*sin(a),0)
            q = (axle+.346*cos(b),.362+.346*sin(b),0)
            rod(p,q,.021,pewter if hanging else ink,5)
            if hanging or j % 2:
                rod((axle,.362,0),p,.004,zinc,4)
        disc(axle,.362,0,.038,iron,.152,8)
        if not hanging:
            disc(axle+.175,.577,.017,.031,honey,.017,9)
    for path in [
        [(-.552,.362),(-.376,.724),(.194,.807),(.552,.362),(-.034,.292),(-.376,.724),(-.293,.921)],
        [(-.034,.292),(.221,.949)],
    ]:
        for p,q in zip(path,path[1:]):
            rod((*p,.023),(*q,.023),.021,colour,6)
    box(.221,.979,.021,.247,.057,.118,dark)
    rod((-.298,.922,-.196),(-.298,.922,.179),.019,zinc)
    for t in [-1,1]:
        rod((-.298,.922,t*.169),(-.189,.872,t*.208),.024,bark)
        rod((-.034,.292,.039),(-.034+.142*t,.292+.087*t,.042),.011,zinc)
        box(-.034+.142*t,.292+.087*t,.072,.089,.031,.099,iron)
    disc(-.034,.292,.05,.097,zinc,.022,14)
    disc(-.034,.292,.068,.071,lead,.019,13)
    for t in [-1,1]:
        rod((-.034,.292+.074*t,.039),(.552,.362+t*.019,.035),.007,iron)
    move(first,x,y,d,yaw)


cycle(door,2.743,.309,"cdc8ac",0,True)
for t in [-1,1]:
    rod((door+t*.622,4.118,.261),(door+t*.273,3.504,.319),.009,zinc)
    rod((door+t*.622,4.118,.261),(door+t*.622,4.529,.313),.009,zinc)
fold(1)
save("Reynaert_Bicycle")


def grade(x, d):
    return min(.0041*x+.0017*d,.016-.004*x+.0015*d)+.043


for x, d, colour, yaw in [(-6.119,.353,teal,.109),(-4.408,.34,lead,-.129),(-2.586,.342,ruby,.155),
                           (-.691,.331,cream,.139),(-1.77,.572,iron,-.031)]:
    cycle(x,grade(x,d),d,colour,yaw)
save("Reynaert_Cycles")

# The one-way plate presents its narrow edge at the café. The warning
# triangle projects above the grille and faces the white house.
x = 3.132
turned(x,-.116,.312,[(0,.044),(3.139,.037)],lead,9)
first = len(vertices)
box(0,0,0,.573,.66,.054,zinc)
box(0,0,.033,.552,.641,.018,cobalt)
box(.101,0,.049,.059,.472,.009,white)
sign("BUS",-.127,.214,.046,.183,.086,white)
for t in [-1,1]:
    box(.102+t*.039,.172,.051,.035,.149,.01,white,t*.736)
    disc(-.122+t*.057,.062,.047,.04,white,.011,10)
    disc(-.122+t*.057,.062,.058,.024,cobalt,.011,8)
for i in range(6):
    box(-.024,.223-.092*i,.049,.014,.048,.009,white)
move(first,x,2.818,.312,pi/2)
fold(0)
first = len(vertices)
box(0,0,0,.293,.051,.052,iron)
for r, tint, d in [(.352,iron,0),(.342,coral,.008),(.268,white,.016)]:
    face([(-r,-r*.52,d),(r,-r*.52,d),(0,r*1.128,d)],tint)
box(0,-.006,.023,.059,.242,.011,ink)
box(0,.022,.023,.162,.042,.011,ink)
move(first,3.327,2.284,.298,pi/2)
fold(2,first)
for n, u in [(0,-3.04), (1,2.682), (2,1.923)]:
    first = len(vertices)
    rod((u,4.19,.051),(u,4.31,.462),.018,iron)
    rod((u,4.31,.462),(u,4.201,.516),.018,iron)
    turned(u,4.119,.516,[(0,.123),(.062,.103),(.11,.062)],iron)
    fold(n,first)
save("Reynaert_Signs")

# Laid slabs fan out from the two changes of angle. Keep the existing
# carriageway on each street and follow the sampled change of grade.
def paver(coords):
    face([(x,grade(x,d),d) for x,d in coords],rng.choice([grey,"aaa6a5","aba7a3","b2afab","b2aca4"]))


for n in range(4):
    x, z, yaw, length = facet(n)
    c, s = cos(yaw), sin(yaw)
    count = round(length/.409)
    depth = [2.139,2.139,1.839,1.839][n]
    for j in range(5):
        h = j*depth/5
        for k in range(count):
            a = k*length/count
            b = a+length/count-.006
            paver([(x+c*u+s*d,z-s*u+c*d) for u, d in
                   [(a,h+depth/5-.006),(b,h+depth/5-.006),(b,h),(a,h)]])
            if j == 4:
                first = len(vertices)
                box((a+b)/2,grade(x+c*a+s*depth,z-s*a+c*depth)-.054,depth,
                    b-a,.113,.121,honey if n == 2 and k % 2 else stone)
                move(first,x,0,z,yaw)
    if n in [1,2]:
        prev = facet(n-1)[2]
        for j in range(6):
            a,b = prev+(yaw-prev)*j/6,prev+(yaw-prev)*(j+1)/6
            radius = depth+.3*(1-j/6) if n == 2 else depth
            x1, z1 = x+sin(a)*radius, z+cos(a)*radius
            x2, z2 = x+sin(b)*radius, z+cos(b)*radius
            first = len(vertices)
            box(0,grade(x1,z1)-.054,0,hypot(x2-x1,z2-z1),.113,.121,stone)
            move(first,(x1+x2)/2,0,(z1+z2)/2,atan2(z1-z2,x2-x1))
            for k in range(4):
                paver([(x+sin(t)*r,z+cos(t)*r) for t,r in
                       [(a,radius*(k+1)/4),(b,radius*(k+1)/4),(b,radius*k/4+.007),(a,radius*k/4+.007)]])
save("Reynaert_Footway")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Reynaert.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
