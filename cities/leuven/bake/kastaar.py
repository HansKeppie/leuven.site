"""De Kastaar at Schoolbergenstraat 218 in Kessel-Lo.
blender -b --factory-startup --python cities/leuven/bake/kastaar.py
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
rng = Random(334)
brick, sandstone, plum, ash = "c57e69", "c4aea0", "482e31", "89817c"
oak, wine, black, paper, steel = "563c33", "87112f", "26242a", "efece0", "adaba5"
door = (-4.61, -1.018, -atan2(2.067, 2.045))
# Square-side windows centred on a line from (-6.021,-13.278)
# to (-5.633,-2.051). The last 2.91 m turn towards the street.
wall = (-5.827, -7.6645, -atan2(11.227, .388))
road = (-1.68, 0, -.0045)
bays = [-3.724, 0, 3.724]


def place(start, frame):
    x, d, angle = frame
    move(start, x, 0, d, angle)


def grade(x, d):
    # The square slopes down from the road to the electrical cabinet.
    upper = min(-.043-.0059*x+.0435*d, -.009+.00364*x+.04064*d)
    lower = max(.456+.0138*x+.0752*d, min(-.012+.0478*x+.013*d, -.216-.008*x+.0294*d))
    return min(upper, lower)


def surface(points, col):
    add(points, [tuple(range(len(points)))], col)


def edge(a, b, y, h, depth, col):
    x, d = a
    u, v = b
    i = len(vertices)
    box(0, 0, 0, hypot(x-u, d-v)+.006, h, depth, col)
    move(i, (x+u)/2, y, (d+v)/2, atan2(d-v, u-x))


def slab(plan, bottom, top, col, trim=None):
    n = len(plan)
    add([(x, y, d) for y in [bottom, top] for x, d in plan],
        [(i, (i+1) % n, (i+1) % n+n, n+i) for i in range(n)] +
        [list(range(n-1, -1, -1)), list(range(n, 2*n))], col)
    if trim:
        for i, a in enumerate(plan):
            edge(plan[i-1], a, top, .083, .066, trim)


# A two-storey café, the flat service wing with its own parapet and
# the single shutter which joins the gabled house next door.
upper = [(-6.021,-13.278),(-5.633,-2.051),(-3.588,.016),(.613,0),(.543,-15.545)]
slab(upper, 2.764, 6.404, brick)
slab([upper[0],upper[1],(-4.922,-2.513),(-3.01,-.633),upper[2],upper[3],upper[4]], -1, 2.77, brick)
annex = [(.56,-9.116),(.55,-.008),(3.573,-.016),(3.301,-8.865)]
slab(annex, -1, 3.462, "b47059")
gate = [(3.292,-8.855),(3.556,-.056),(6.899,.086),(4.757,-8.98)]
slab(gate, -1, 2.882, "b5755e")
box(-2.575, 7.044, -6.241, .537, 1.324, .53, "b57764")
save("Kastaar_Brick")

# The chimney breaks through a shallow hip behind the white soffit.
soffit = [(-6.443,-13.581),(-6.043,-1.873),(-3.771,.459),(1.034,.456),(.964,-16.091)]
slab(soffit, 6.356, 6.529, "e6dbc9", "e5dfd1")
peak = [(-2.762,7.263,-10.721),(-2.431,7.26,-3.095)]
rim = [(x,6.531,d) for x,d in soffit]
for i, j in enumerate([0,1,1,1,0]):
    k = (i+1) % 5
    l = 1 if k in [1,2,3] else 0
    surface([rim[i],rim[k],peak[l]] + ([peak[j]] if j != l else []), "725953")
box(-2.575, 7.702, -6.241, .601, .073, .594, "8c8787")
slab(annex, 3.46, 3.507, "605655", "403d3a")
slab(gate, 2.881, 2.937, "595054", "676362")
# Dark exposed party wall above the low wing.
surface([(.638,3.478,-.006),(.638,6.37,-.006),(.566,6.37,-15.534),(.566,-.93,-15.534),(.589,-.93,-9.02),(.589,3.478,-9.02)], "726b6b")
save("Kastaar_Roof")

# Pale stone block ends on the brick soldier courses. A striped curtain
# hangs behind the upper clear band of each frosted ground-floor pane.
windows = [(wall, u, 2.097) for u in bays] + [(road, 0, 2.181)]
for frame, u, w in windows + [(door, 0, 1.428)]:
    start = len(vertices)
    box(u, 4.888, .021, w-.108, 1.559, .059, "746c71")
    if frame != door:
        box(u, 1.811, .033, w, 2.006, .085, "564548")
    place(start, frame)
save("Kastaar_Glass")

for frame, width in [(wall,11.237),(road,4.197),(door,2.911)]:
    i = len(vertices)
    for y in [3.991,5.696]:
        box(.187 if frame == road else 0,y,.033,width-.018,.065,.037,sandstone)
    if frame != door:
        box(.187 if frame == road else 0,-.213,.028,width,.997,.065,ash)
        box(.187 if frame == road else 0,.304,.032,width,.063,.078,"a0958d")
    place(i,frame)
for frame, u, w in windows + [(door, 0, 1.428)]:
    start = len(vertices)
    for top, bottom, width in [(5.656, 4.115, w-.09)] + ([] if frame == door else [(2.782, .831, w)]):
        h = top-bottom
        for direction in [-1,1]:
            box(u+direction*width/2, bottom+h/2, .083, .086, h, .081, plum)
            box(u+direction*width/2, top+.079, .062, .211, .274, .088, sandstone)
        for y in [top,bottom]:
            box(u,y,.08,width,.078,.099,plum)
        box(u,bottom-.068,.078,width+.236,.106,.219,"b3a498")
        count = round((width-.21)/.091)
        for k in range(count):
            box(u+(k-(count-1)/2)*(width-.21)/count,top+.138,.052,
                (width-.21)/count-.008,.183,.043,rng.choice(["9c5247","a95c51","af6555"]))
        if top > 4:
            for direction in [-1,1]:
                box(u+direction*width/6,bottom+h/2,.081,.087,h,.092,plum)
            box(u,top-.134,.078,width,.185,.021,"382425")
        else:
            box(u,2.588,.088,width-.08,.075,.051,plum)
            box(u,1.311,.088,width-.084,.897,.018,"c4c6c4")
            box(u,1.308,.106,.338,.343,.017,"633232")
            sign("K",u,1.309,.119,.155,.209,paper)
            for k in range(32):
                box(u+(k-15.5)*(width-.088)/32,2.158,.085,(width-.088)/32,.776,
                    .01+(k%2)*.018,["683e42","4f2e36"][k%2])
    place(start, frame)
save("Kastaar_Frames")

for frame, u, w in windows:
    i = len(vertices)
    surface([(u+x,y,.135) for x,y in [(.5*w-.051,.86),(.5*w-.051,2.741),(-.5*w+.051,2.741),(-.5*w+.051,.86)]], "899fa6")
    place(i,frame)
save("Kastaar_Screen")

# Each half-round reveal has a concrete foot and cap with recessed
# vertical ribs around the outside. Three risers lead to paired leaves.
for t in [-1,1]:
    x = t*1.013
    turned(x,0,0,[(-.411,.316),(.731,.316),(.75,.302),(2.477,.301),(2.5,.329),(2.751,.329)],"aba097",26)
    for k in range(14):
        a = k*pi/13
        rod((x+.278*cos(a),.742,.278*sin(a)),(x+.278*cos(a),2.484,.278*sin(a)),.039,
            "a75e49" if k%2 else "985033",7)
    box(t*1.105,1.296,-.247,.69,2.994,.549,"724d42")
    box(.357*t,1.437,-.358,.707,2.184,.064,"342529")
    box(.357*t,1.493,-.319,.547,1.677,.035,"69616a")
    box(.357*t,1.251,-.298,.549,.827,.012,"bdbcb6")
    box(.357*t,1.152,-.289,.296,.243,.011,wine)
    sign("K",.357*t,1.15,-.281,.119,.162,paper)
    box(.078*t,1.292,-.268,.038,.449,.056,"b79559")
for y in [2.414, 2.672]:
    box(0,y,-.319,1.49,.059,.127,plum)
box(0,1.454,-.37,1.488,2.221,.036,"302728")
box(0,2.55,-.344,1.488,.238,.062,"302728")
box(0,2.732,-.163,1.761,.072,.46,"7b5c53")
box(0,.309,-.196,1.552,.146,.448,"9e9894")
box(0,.142,-.067,1.552,.201,.561,"b1a69b")
box(0,-.077,.019,1.552,.248,.707,"a29a8e")
for y,d in [(.372,.023),(.224,.219),(.029,.371)]:
    box(0,y,d,1.564,.035,.057,"c9bfb1")
box(-1.373,1.494,.086,.173,.224,.057,"263842")
sign("218",-1.373,1.494,.118,.139,.069,paper)
place(0,door)
save("Kastaar_Door")

# Wall-mounted neon is hand bent around the loops of the lower-case
# letters. The darker tubing and two rails stand behind each stroke.
strokes = {
    'o': [[(.54,.44),(.45,.6),(.27,.657),(.1,.573),(.019,.375),(.045,.157),(.14,.059),(.31,.038),(.465,.149),(.54,.44)]],
    'd': [[(.54,1.047),(.533,.074),(.634,.021)]],
    'e': [[(.014,.344),(.431,.389),(.533,.464),(.457,.59),(.29,.655),(.129,.612),(.032,.475),(.026,.241),(.117,.079),(.231,.036),(.414,.079),(.535,.165)]],
    'K': [[(.058,.034),(.058,.994),(-.013,1.035)],[(.753,.99),(.103,.459)],[(.297,.629),(.69,.069),(.796,.017)]],
    'a': [[(.545,.607),(.541,.068),(.62,.021)]],
    's': [[(.504,.532),(.413,.628),(.235,.649),(.097,.587),(.084,.467),(.196,.393),(.415,.31),(.49,.209),(.451,.094),(.29,.036),(.127,.058),(.03,.155)]],
    't': [[(.142,.934),(.142,.147),(.197,.044),(.313,.027),(.411,.095)],[(.01,.611),(.388,.611)]],
    'r': [[(.019,.61),(.019,.059)],[(.021,.39),(.112,.531),(.24,.62),(.362,.629),(.419,.563)]],
}
for y in [2.934,3.223]:
    box(0,y,.081,2.579,.032,.054,"61363b")
for z, r, col in [(.128,.026,"8d0d39"),(.151,.015,"ff4661"),(.166,.006,"fff1bb")]:
    x = -1.239
    for letter, width in zip("de Kastaar",[.73,.67,.316,.89,.73,.664,.499,.73,.73,.48]):
        for path in strokes.get(letter,[])+(strokes['o'] if letter in 'ad' else []):
            pts = [(x+.383*u,2.881+.418*v,z) for u,v in path]
            for a,b in zip(pts,pts[1:]):
                rod(a,b,r,col,6)
        x += .383*width
place(0, door)
save("Kastaar_Led")

# Stella cartouche on the square, and a round, double-faced light box
# cantilevered from the end pier of the road window.
def stella(w):
    outline = [(-.5,-.089),(-.449,-.266),(-.23,-.265),(0,-.339),(.23,-.265),(.449,-.266),
               (.5,-.089),(.466,.044),(.47,.185),(.119,.212),(0,.308),(-.119,.212),
               (-.47,.185),(-.466,.044)]
    for scale, d, col in [(1,.013,black),(.959,.025,paper),(.908,.036,"be2637")]:
        surface([(u*w*scale,y*w*.463*scale,d) for u,y in outline],col)
    sign("STELLA ARTOIS",0,-.008*w,.046,.795*w,.107*w,"fff4e3")
    for a in range(4):
        box(0,.154*w,.012,.013*w,.089*w,.009,"ffebc5",a*pi/4)


stella(2.339)
box(0,0,-.013,2.021,.441,.047,"6f3933")
move(0,-5.911,3.519,-7.6645,wall[2])
start = len(vertices)
rod((0,0,-.497),(0,0,-.109),.041,steel)
rod((-.087,0,0),(.087,0,0),.341,"81817e",28)
for t in [-1,1]:
    rod((t*.075,0,0),(t*.098,0,0),.323,"eae9d9",28)
    index = len(vertices)
    stella(.631)
    move(index, .098*t,0,0,t*pi/2)
move(start,.174,3.728,.458)
save("Kastaar_Brewery")

# Rolled awning, chalkboards, sconces, enamel street plate and boxes
# of red flowers. The striped upper curtains remain visible under it.
box(.187,3.032,.123,7.743,.207,.237,"423734")
rod((-3.654,2.966,.242),(4.044,2.966,.242),.088,"564743")
box(.198,2.856,.249,7.744,.158,.057,wine)
for u in [-1.822,1.888]:
    box(u,1.693,.08,1.231,1.236,.116,"bd9c6e")
    box(u,1.693,.152,1.146,1.155,.044,"343536")
    sign("de Kastaar",u,1.919,.177,.934,.174,paper)
    sign("BIERCAFE",u,1.561,.177,.589,.093,sandstone)
    box(u,1.743,.183,.892,.016,.028,ash)
    box(u,2.541,.132,.179,.251,.196,black)
    box(u,2.541,.238,.116,.174,.031,"ffe4a3")
    box(u,4.775,.136,.154,.313,.165,"423637")
    box(u,4.773,.226,.083,.176,.027,"e6d7b6")
for u in [-4.019,-3.218,.428]:
    box(u,.922,.231,.661,.196,.222,"995532")
    for n in range(9):
        x = u+(n-4)*.063
        y = 1.068+rng.uniform(-.041,.066)
        rod((x-.013,.983,.237),(x,y,.272),.042,"535832",5)
        turned(x,y,.273,[(0,.036),(.031,.055),(.063,.022)],"d6383f",5)
box(5.072,2.524,.083,.774,.239,.045,"f0e2d3")
box(5.072,2.524,.113,.746,.214,.038,"214477")
sign("Schoolbergenstraat",5.072,2.523,.138,.654,.083,paper)
place(0,wall)
# One white shutter joins the low wing and the adjoining house.
box(1.957,-.224,.013,3.222,1.119,.139,ash)
rod((2.84,2.184,.054),(2.84,2.184,.153),.085,"514944",9)
rod((2.84,2.184,.151),(2.84,2.184,.166),.055,"c3b4a4",9)
for y in [2.615,2.69,2.765]:
    box(1.963,y,.007,3.035,.035,.038,"d2bca7")
shutter = len(vertices)
box(5.205,1.046,.029,2.678,2.539,.149,plum)
for j in range(28):
    box(5.205,j*.085-.108,.111,2.439,.08,.096,"dbd8cb")
for x in [3.884,6.525]:
    box(x,1.071,.11,.163,2.484,.149,"b69485")
box(5.205,2.334,.08,2.838,.196,.226,"9b6552")
move(shutter,0,0,-.054,-.0398)
save("Kastaar_Details")


def ground(x, d, h=.032):
    return x, grade(x,d)+h, d


# The footway follows the changing fall of the ground, including
# the transition from narrow front pavement to the wide square.
for i in range(12):
    a = -.522+i*.172
    b = a+.169
    for j in range(55):
        x = -6.262+.239*j+.121*(i%2)
        surface([ground(x,a),ground(x+.234,a),ground(x+.234,b),ground(x,b)],
                rng.choice(["ae9f8c","ae9f8c","b7a89d","ae9b8d"]))
for i in range(10):
    a = -.522-i*.172
    for j in range(11-i):
        x = -6.262+.239*j+.121*(i%2)
        surface([ground(x,a-.172),ground(x+.234,a-.172),ground(x+.234,a-.003),ground(x,a-.003)],
                rng.choice(["b4a597","a69686","b7a89d"]))
for i in range(57):
    a = -14.325+.243*i
    b = a+.238
    for j in range(14):
        x = -9.812+.321*j+.124*(i%2)
        surface([ground(x,a),ground(x+.317,a),ground(x+.317,b),ground(x,b)],
                rng.choice(["b29f92","b4a094","ae9b88","beab95"]))
for i in range(12):
    d = -13.27+.949*i
    surface([ground(-9.861,d,.038),ground(-9.861,d+.949,.038),
             ground(-9.572,d+.949,.038),ground(-9.572,d,.038)],"d3c8b7")
save("Kastaar_Footway")

# The wedge of worn grass surrounds the existing tree at (-14.227,-5.766).
def border(d):
    return max(-10.128+3.327*(d+.868),-16.937-.53*(d+3.318))


def lawn(d, n):
    return border(d)+(n/7)*(-9.802-border(d))


for i in range(48):
    a, b = -.867-i*.233, -.867-(i+1)*.233
    for k in range(7):
        surface([ground(lawn(d,n),d,.041) for d,n in [(a,k),(a,k+1),(b,k+1),(b,k)]],
                rng.choice(["717945","747249","737343","74764a"]))
for i in range(839):
    d = rng.uniform(-12,-1.17)
    x = rng.uniform(border(d)+.047,-9.843)
    surface([ground(x-.041,d,.041),ground(x+.036,d+.016,.041),
             ground(x+.006,d-.037,rng.uniform(.058,.106))], rng.choice(["626531","787746","a0995d","978650"]))
for x,d in [(-10.152,-1.113),(-12.097,-1.411),(-14.062,-1.736),(-15.933,-2.146),
            (-16.702,-3.711),(-15.614,-5.654),(-14.57,-7.431)]:
    turned(x,grade(x,d),d,[(-.08,.063),(.52,.063),(.562,.05),(.58,.019)],"644a41",8)
save("Kastaar_Forecourt")

# Slatted grey chairs around square tables, leaving a clear path between
# the fixed seating and the grass. Each pair faces across its own table.
for d in [-3.868,-7.556,-11.383]:
    x = -6.942
    y = grade(x,d)
    turned(x,y,d,[(0,.283),(.047,.248),(.094,.049),(.712,.041)],"3e3533",10)
    box(x,y+.751,d,.698,.058,.695,"71655d")
    for t in [-1,1]:
        a = d+t*.673
        g = grade(x,a)
        box(x,g+.444,a,.501,.04,.474,"938c82")
        for u in [-.232,.232]:
            for v in [-.213,.213]:
                rod((x+u,g-.079,a+v),(x+u,g+.668,a+.903*v),.022,"c4c0b5",6)
            rod((x+u,g+.644,a-.217),(x+u,g+.666,a+.222),.026,"b5afa2",6)
        for k in range(7):
            box(x,g+.498+.058*k,a+t*(.21+k*.016),.509,.05,.058,"a49c93")
# Staggered trestle legs, tabletop boards and a dark café parasol
# over every other picnic table, with the remaining ones folded.
wood = ["ac7548","af804d","996a45","b87e46"]
for n,d in enumerate([-2.656,-5.514,-8.371,-11.228]):
    x = -10.883
    y = grade(x,d)+.022
    for t in [-1,1]:
        for v in [-1,1]:
            rod((x+.618*t,y-.072,d+.607*v),(x+.618*t,y+.731,d-.218*v),.068,"674331",4)
        box(x+t*.618,y+.369,d,.093,.122,1.713,"7c4c34")
        for j in [-1,1]:
            box(x,y+.443,d+t*.722+.072*j,1.807,.062,.141,rng.choice(wood))
    for j in range(6):
        box(x,y+.754,d+.134*(j-2.5),1.826,.058,.131,rng.choice(wood))
    rod((x,y,d),(x,y+2.617,d),.033,"493c39")
    if n%2 == 0:
        turned(x,y,d,[(2.119,1.251),(2.238,1.253),(2.562,.109),(2.607,.081)],"343338",8)
        for i in range(8):
            angle = i*pi/4
            rod((x,y+2.599,d),(x+1.251*cos(angle),y+2.24,d+1.251*sin(angle)),.012,"73635b",5)
    else:
        turned(x,y,d,[(.873,.193),(1.72,.085),(2.321,.211),(2.582,.037)],"693849",8)
        turned(x,y,d,[(1.69,.097),(1.749,.097)],"a2766b",9)
save("Kastaar_Terrace")

box(-7.055,.438,-14.684,2.088,2.412,1.252,"545b42")
box(-7.055,1.656,-14.684,2.156,.098,1.313,"35342f")
for x in [-7.507,-6.58]:
    box(x,.496,-14.044,.923,2.015,.035,"313127")
    box(x,.496,-14.018,.886,1.968,.033,"485039")
    for j in range(4):
        box(x,1.233-j*.042,-13.988,.589,.023,.027,"272826")
save("Kastaar_Cabinet")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Kastaar.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
