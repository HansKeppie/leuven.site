"""Diestsevest 86 and 88, Leuven. Open workshop and cycle showroom.
Run blender -b --factory-startup --python cities/leuven/bake/diestsevest.py

"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, turned, save, sign, vertices
from display_bicycle import bicycle, ring

rng = Random(230)
coal, iron, lead, pewter = "1b1b20", "343844", "53515a", "838187"
ivory, cream, white, zinc = "ebe2bd", "eae2d7", "fcf7ed", "a7a9ac"
honey, umber = "cc9344", "633d2c"
stone, granite = "968e8b", "797274"
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)


def export(name):
    for mesh in bpy.data.meshes:
        if mesh.users and mesh.validate():
            raise ValueError(f"Invalid mesh {mesh.name}")
    bpy.ops.export_scene.gltf(
        filepath=str(here.parent / f"static/game/{name}.glb"),
        export_format="GLB",
        export_yup=True,
        export_vertex_color="ACTIVE",
        export_materials="NONE",
    )
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)


def block(a, b, low, high, start, stop, colour):
    box((a+b)/2, (low+high)/2, (start+stop)/2, b-a, high-low, stop-start, colour)


def face(points, colour):
    add(points, [tuple(range(len(points)))], colour)


def disc(x, y, d, r, colour, depth=.012, n=22):
    rod((x, y, d-depth/2), (x, y, d+depth/2), r, colour, n)


def frame(x, y, d, width, height, rail, depth, colour):
    for s in [-1, 1]:
        box(x+s*(width-rail)/2, y, d, rail, height, depth, colour)
        box(x, y+s*(height-rail)/2, d, width-rail*2, rail, depth, colour)


def number(x, y, d, label):
    box(x, y, d, .181, .129, .016, white)
    sign(label, x, y, d+.011, .125, .075, coal)



def glass(x, y, d, w, h, col):
    a,b = x-w/2+.033,x+w/2-.033
    c,e = y-h/2+.047,y+h/2-.038
    face([(a,c,d),(b,c,d),(b,e,d),(a,e,d)],col)


def pull(x, y, d):
    for j in [-1,1]:
        disc(x,y+j*.188,d+.036,.016,pewter,.103,10)
    rod((x,y-.293,d+.083),(x,y+.293,d+.083),.021,"c4c6bf",10)
    disc(x-.066,y-.063,d+.009,.023,lead)


def pipe(x, top, d):
    rod((x,-.531,d),(x,top,d),.047,zinc,10)
    for y in [.382,2.964,4.358,6.519]:
        if y < top:
            rod((x,y,d),(x,y+.065,d),.055,granite,10)


paper, chalk, warm = "f5f4ed", "dfdfde", "fbf2da"
pitch, ink, slate = "16161a", "292832", "50546a"
gold, purple = "ffbe0d", "67527a"


def lens(x, y, d, w, h, count, trim, tint):
    box(x,y,d-.082,w,h,.106,iron)
    for k in range(count):
        u=x+w*((k+.5)/count-.5)
        box(u,y,d-.04,w/count-.074,h-.045,.042,tint if k%3 else "78848a")
        if k:
            box(u-w/count/2,y,d+.02,.051,h,.074,trim)
    frame(x,y,d+.021,w,h,.061,.118,trim)
    box(x,y-h/2,d+.031,w+.113,.071,.213,granite)


# Lucien occupies the right-hand part of the continuous white frontage.
# The shared entrance to the flats has a gridded door and a clerestory.
left, right = -7.89, 7.17
a, b = -.472, 6.338
block(left,-2.047,-.867,4.812,-5.511,.026,"efeee9")
block(left,right,4.799,9.247,-5.512,.022,"efeee9")
block(6.564,right,-.783,4.811,-5.364,.021,"efeee9")
save("LucienVest_Lime")

# End returns cover the original tile change in level. The shallow
# slate mansard and its dormers sit on top of the strip of curtains.
block(left-.432,left+.155,-.82,9.251,-5.496,-.163,"d6d3c8")
block(right-.223,right,-.82,9.267,-5.564,-.341,"cdccc6")
for u,v in [(left-.425,left),(right,right)]:
    face([(v,9.18,.047),(u,9.18,-5.538),(u,14.848,-5.538),
          (v,12.343,-1.198)],"c1bdb4")
for i in range(24):
    y=9.198+i*.13
    d=.115-i*.053
    box(-.362,y,d,15.123,.164,.157,["535261","525465","565669"][i%3])
    for j in range(11):
        box(-7.448+j*1.351+.441*(i%2),y,d+.079,.014,.134,.009,iron)
face([(left-.427,14.881,-5.635),(right,14.881,-5.635),
      (right,12.25,-1.054),(left,12.25,-1.054)],"56525e")
block(left-.421,right,8.176,14.856,-5.606,-5.297,"686269")
for x in [-5.934,-2.239,1.456,5.151]:
    box(x,10.964,-.373,2.788,1.979,1.086,white)
    box(x,11.948,-.369,3.027,.192,1.236,paper)
    box(x,12.047,-.409,3.131,.064,1.347,stone)
box(2.517,13.71,-3.22,.581,1.522,.639,"856052")
box(2.517,14.499,-3.22,.701,.114,.73,granite)
for y,h,d in [(9.239,.118,.307),(9.114,.242,.241),(6.671,.118,.179)]:
    box(-.36,y,d*.52,15.117,h,d,white)
pipe(6.992,9.24,.088)
save("LucienVest_Attic")

# Two rows of paired windows. The lower band crosses the entire house.
for x in [-5.934,-2.239,1.456,5.151]:
    lens(x,10.946,.223,2.612,1.695,2,white,"93969e")
for i in range(4):
    x=-5.515+i*3.438
    lens(x,7.931,.148,3.332,2.169,2,pewter,"a3a19e")
    if i<3:
        box(x+1.723,7.931,.13,.166,2.203,.198,"8a7b71")
for x in [-4.254,-3.036]:
    lens(x,1.841,.121,1.051,1.835,2,zinc,"484948")
for j in range(7):
    lens(-7.159+j*.675,4.029,.106,.553,1.127,1,zinc,"565354")
save("LucienVest_Glass")

box(-5.123,3.374,.122,4.939,.091,.224,granite)
for x,w,h,y in [(-6.548,1.246,2.613,1.342),(-4.254,1.036,1.805,1.849),(-3.036,1.036,1.805,1.849)]:
    if x < -6:
        box(x,y,.069,w,h,.12,lead)
        frame(x,y,.167,w,h,.084,.144,paper)
        pull(x+.476,1.179,.205)
        block(x-w/2,x+w/2,-.144,.122,.025,.278,stone)
    for j in range(4):
        box(x+(j-1.5)*w/4,y,.203,.024,h-.078,.045,chalk)
    for j in range(4):
        box(x,y+(j-1.5)*h/5,.201,w-.043,.029,.045,chalk)
box(-5.501,1.505,.094,.194,.204,.107,pewter)
for j in range(5):
    box(-5.5,1.43+j*.026,.157,.129,.013,.022,iron)
number(6.684,5.041,.079,"88")
save("LucienVest_Stair")

# Recessed overhead door and side leaf, tiling and track details.
block(-2.047,a,-.795,4.847,-5.461,-.091,"d9d8d1")
block(b,6.564,-.779,4.789,-5.454,-.092,"dedbd2")
block(a,b,-.391,.166,-5.46,.012,"b49c82")
block(a,b,.137,.229,-5.463,-4.199,"b29b7f")
block(-2.058,a,-.529,.111,-.291,.048,stone)
for x in [a+.061,b-.062]:
    box(x,2.386,-.321,.072,4.744,.148,pewter)
    box(x,4.622,-2.192,.076,.084,4.036,iron)
for i in range(8):
    box(-1.294,.346+.579*i,-.028,1.432,.568,.096,paper)
frame(-1.291,1.309,.047,1.207,2.431,.034,.054,"bbbdba")
pull(-.851,1.164,.041)
for i in range(11):
    box(2.947,4.604,-.36-i*.387,6.721,.131,.376,"dedbdd")
for i in range(7):
    box(2.917,.171,-.183-i*.626,6.817,.014,.012,"837568")
for i in range(10):
    box(-.193+i*.685,.171,-2.052,.011,.014,4.104,"8f7e71")
for x in [.68,4.976]:
    for d in [-.941,-3.399]:
        box(x,4.375,d,.236,.137,1.019,iron)
        box(x,4.298,d,.173,.027,.953,"ffefc9")
        for s in [-1,1]:
            rod((x,4.469,d+s*.381),(x,4.611,d+s*.381),.011,coal)
save("LucienVest_Forecourt")

# The original Lucien lettering used on the other Leuven location.
def word(x, y, z, width, colour):
    # Fine italic lettering inside the round frame.
    start = len(vertices)
    sign("Lucien", 0, 0, z, width, .262*width, colour)
    for i in range(start, len(vertices)):
        u, v, h = vertices[i]
        vertices[i] = (x+u+.25*h, v, y+h+.076*u)
    rod((x-.46*width, y-.197*width, z), (x+.445*width, y-.151*width, z), width*.012, colour)


def lucien(x, y, d, w):
    word(x,y,d,w,ink)
    u,v=x+w*.608,y+w*.102
    disc(u,v,d-.014,w*.092,ink,.028)
    ring(u,v,d+.009,w*.064,w*.006,paper,0,1.22*pi,12)
    rod((u-.021,v-.034,d+.014),(u+.039,v+.049,d+.014),.012,paper)


lucien(2.694,5.628,.072,2.127)
sign("Soigneert fietsers",5.672,5.453,.079,1.683,.186,ink)
box(6.682,4.252,.376,.178,.133,.744,ink)
for s in [-1,1]:
    i=len(vertices)
    disc(0,0,.033,.462,ink,.078,32)
    disc(0,0,.081,.423,paper,.029,32)
    lucien(-.049,0,.109,.564)
    move(i,6.682,4.183,.843,s*pi/2)
save("LucienVest_Letters")

for x,s in [(-2.526,1),(6.212,-1)]:
    turned(x,.013,.451,[(-.126,.236),(.074,.236),(.116,.191)],stone,10)
    rod((x,0,.451),(x,2.384,.451),.018,ink)
    i=len(vertices)
    for k in range(13):
        y=.427+k*.199
        q=.427+(k+1)*.199
        w=.471 if k<=9 else .471-.038*(k-9)**2
        t=.471 if k<9 else .471-.038*(k-8)**2
        face([(0,y,0),(-s*w,y,.014),(-s*t,q,.014),(0,q,0)],purple if k%4 else "695683")
        rod((-s*w,y,.014),(-s*t,q,.014),.016,ink,6)
    st=len(vertices)
    word(0,0,.029,1.22,paper)
    for k in range(st,len(vertices)):
        a1,d1,h=vertices[k]
        vertices[k]=(-s*.237-h,d1,1.622+a1)
    move(i,x,0,.451,-s*.537)
save("LucienVest_Flags")

# Open showroom threshold with two display rows behind the glass.
block(a,b,.137,4.686,-5.529,-5.421,"64544c")
for i in range(5):
    u=.181+i*1.351
    frame(u,2.321,-4.174,1.363,4.451,.071,.104,ink)
    box(u,2.546,-4.114,1.315,.096,.137,ink)
    if i == 2:
        box(u,3.535,-4.071,1.298,1.774,.054,cream)
        lucien(u-.078,3.535,-4.023,.844)
        pull(u-.458,1.37,-4.064)
    else:
        for j in range(4):
            box(u,.56+j*.864,-5.282,1.337,.057,.484,umber)
            for k in [-1,0,1]:
                oval(u+k*.375,.714+j*.864,-5.143,.161,.117,.204,
                     rng.choice([honey,ink,purple,stone,"943619","559baa"]),7)
# Bike parking icon on the right reveal.
i=len(vertices)
frame(-1.428,1.514,.039,.41,.602,.025,.048,ink)
sign("P",-1.428,1.509,.07,.224,.367,ink)
sign("Bike parking",.29,1.519,.07,2.743,.291,ink)
move(i,b,0,-2.116,-pi/2)
save("LucienVest_Showroom")
for j in range(5):
    glass(.181+j*1.351,2.354,-4.163,1.336,4.327,"566171")
save("LucienVest_Screen")

# Two cargo cycles flank the walk to the inner doors.
for u,d,angle,c in [(.554,-1.873,.425,"456675"),(4.44,-1.747,.735,"70856c"),
                    (5.161,-2.135,1.112,"b44932"),(5.742,-1.699,1.385,ink)]:
    i=len(vertices)
    bicycle(0,.171,c,u>5,0)
    if u<4.8:
        box(.39,.788,0,.871,.433,.515,ink)
        frame(.39,.788,.267,.844,.398,.018,.036,pewter)
        word(.39,.798,.299,.512,cream)
    move(i,u,0,d,angle)
save("LucienVest_Bikes")
export("LucienVest")


# Midas. Low white panelled head over a single open workshop, office
# glazing to the left behind the grey pavement cabinet.
left,right,a,b = -4.35,4.35,-1.367,3.677
shell="e5e8eb"
block(left,right,3.393,6.382,-.549,.031,shell)
block(left,left+.336,-.721,3.4,-7.612,.031,shell)
block(a-.387,a,-.721,3.4,-7.601,.031,shell)
block(b,right,-.771,3.422,-7.601,.033,shell)
block(left,right,5.661,6.382,-7.658,-.329,"dddedf")
block(right-.418,right+.526,-.772,6.376,-7.663,-.448,"d0d1cb")
block(left,right,3.298,5.69,-7.483,-.451,"434149")
# The street rises 2 cm per metre towards the back of the shop.
i=len(vertices)
block(a,b,-.387,.095,-7.512,.073,"905449")
for k in range(i,len(vertices)):
    u,v,h=vertices[k]
    vertices[k]=(u,v,h+.021*v)
block(left,right,-.687,5.863,-7.704,-7.146,"4e4c47")
box(.017,6.439,-.069,8.771,.126,.344,white)
for x in [-2.808,-.997,.989,2.978]:
    box(x,4.904,.034,.01,2.924,.012,"b3b6b9")
for x in [-4.247,4.193]:
    disc(x,3.178,.106,.064,"903634",.135,10)
box(3.964,1.399,.177,.316,.391,.328,ink)
oval(3.963,1.4,.344,.127,.069,.019,gold)
box(3.963,2.956,.167,.214,.287,.18,"a3372f")
box(3.963,2.918,.264,.216,.098,.03,paper)
save("Midas_Panels")

frame(-2.885,1.624,-.059,2.314,3.452,.082,.141,"dbd7c1")
block(-4.079,-1.733,-.419,.614,-2.486,.017,chalk)
box(-2.881,2.914,-.071,2.344,.903,.153,shell)
box(-2.889,1.647,-.047,.082,2.274,.137,zinc)
for j in range(2):
    box(-3.456+j*1.126,1.499,-.272,1.115,1.923,.047,lead)
for x in [-3.731,-2.904,-2.119]:
    box(x,1.446,-.169,.59,.429,.083,"242d3d")
    box(x,1.458,-.124,.473,.315,.019,"526479")
box(-2.833,1.039,-.106,2.241,.077,.124,honey)
for y in [1.01,1.328,1.646,1.964,2.282]:
    disc(-1.551,y,.063,.078,ink,.027,10)
    box(-1.551,y,.081,.099,.022,.021,paper)
save("Midas_Office")
glass(-2.888,1.537,-.105,2.215,1.976,"a9c2cc")
save("Midas_ShopGlass")

# Two hinged utility panels with a vent and a freestanding board
# stand between the office and the cycle track.
box(-2.486,.764,.541,1.074,1.424,.562,"c1c1bd")
box(-2.486,.157,.539,1.014,.344,.481,granite)
box(-2.486,1.493,.541,1.122,.048,.604,"d1d1cb")
for x in [-2.751,-2.218]:
    box(x,.841,.831,.517,1.144,.023,"cbcaca")
    frame(x,.841,.841,.521,1.165,.013,.024,"a5a2a3")
    for j in range(6):
        box(x,1.235-j*.033,.864,.271,.014,.026,granite)
    box(x+.188,.841,.876,.025,.166,.031,iron)
for x in [-3.892,-3.353]:
    box(x,.109,.61,.163,.077,.592,stone)
box(-3.623,.827,.617,.841,1.398,.128,iron)
box(-3.623,.827,.692,.795,1.357,.042,"28405a")
box(-3.623,1.159,.733,.804,.168,.044,gold)
sign("AIRCO",-3.623,1.156,.767,.635,.103,ink)
sign("SERVICE",-3.623,.425,.724,.677,.106,cream)
for j in range(7):
    x=-3.631+.109*cos(2*pi*j/7)
    y=.791+.112*sin(2*pi*j/7)
    disc(x,y,.727,.051,stone,.022,8)
save("Midas_Cabinet")

# Hand-cut yellow lettering. The small crown sits above the i.
def cut(path,x,y,d,w,h,c):
    face([(x+u*w,y+v*h,d) for u,v in path],c)


def letter(path,x,w):
    for y,d,c in [(4.428,.109,"5d4628"),(4.449,.134,gold)]:
        cut(path,x,y,d,w,.932,c)


stem=[(0,.841),(.128,1),(.284,.84),(.284,.204),(.354,.116),(.191,0),(.085,.117),(.085,.728)]
for x in [-1.469,-1.156,-.843]:
    letter(stem,x,.963)
    if x < -1:
        box(x+.287,5.096,.131,.189,.143,.029,gold,.588)
letter(stem,-.399,.975)
letter([(.167,1.093),(.039,1.32),(.236,1.32),(.293,1.17),(.367,1.32),
        (.513,1.32),(.589,1.17),(.65,1.32),(.841,1.32),(.74,1.093)],-.437,.565)
letter([(0,.843),(.211,1),(.627,.979),(.895,.756),(.834,.281),(.534,.064),
        (0,0),(.143,.208),(.381,.252),(.548,.44),(.551,.695),(.35,.801)],.087,.906)
letter([(.064,.906),(.319,.844),(.299,.281),(.077,.127)],.087,.906)
letter([(0,.046),(.134,.214),(.481,.798),(.227,.791),(.422,.995),
        (.987,.992),(.839,.831),(.971,.211),(1.095,.132),(.844,.012),
        (.692,.176),(.535,.669),(.198,0)],.82,.782)
letter([(.173,.399),(.725,.399),(.747,.279),(.149,.279)],.82,.782)
letter([(1,.919),(.854,.733),(.508,.82),(.277,.736),(.787,.489),(.956,.287),
        (.743,.046),(.395,-.021),(.014,.061),(.167,.25),(.522,.163),(.698,.25),
        (.166,.515),(.071,.737),(.326,.974),(.727,1.023)],1.779,.809)
disc(-2.192,4.967,.097,.545,ink,.156,40)
disc(-2.192,4.967,.193,.505,paper,.055,40)
ring(-2.192,4.967,.233,.474,.013,lead,count=34)
ring(-2.192,5.083,.247,.081,.039,pitch,count=16)
box(-2.192,4.899,.248,.082,.295,.043,pitch)
for y in [4.782,4.908]:
    box(-2.149,y,.243,.177,.061,.041,pitch)
for arc,text in [(1,"Laat ons je sleutels"),(-1,"Wij zorgen voor alles")]:
    for k,char in enumerate(text):
        if char==" ":
            continue
        angle=arc*(.5-k/(len(text)-1))*2.912
        x,y=-2.192-arc*.38*sin(angle),4.967+arc*.38*cos(angle)
        i=len(vertices)
        sign(char,0,0,.238,.048,.077,ink)
        for j in range(i,len(vertices)):
            u,v,h=vertices[j]
            vertices[j]=(x+u*cos(angle)-h*sin(angle),v,y+u*sin(angle)+h*cos(angle))
box(4.163,4.915,.228,.108,.184,.441,iron)
for s in (-1,1):
    i=len(vertices)
    disc(0,0,.033,.316,ink,.076)
    disc(0,0,.077,.293,white,.033)
    sign("m",0,0,.099,.409,.293,gold)
    move(i,4.163,4.933,.654,s*pi/2)
save("Midas_Key")

# Open service bay. The vehicle stays just inside the building line.
# The path beside the bumper ends at the workshop equipment.
block(a-.036,a+.013,.069,3.319,-7.161,-.309,"86827c")
block(b-.013,b+.088,.069,3.319,-7.184,-.319,lead)
for x in [a+.035,b-.035]:
    box(x,.531,-3.612,.062,.166,6.873,"c99837")
    box(x,2.073,-3.612,.029,.074,6.873,"343133")
for x in [-1.183,2.079,3.544]:
    box(x,3.239,-3.683,.097,.163,7.011,iron)
for d in [-.477,-2.729,-5.151,-6.849]:
    box(1.145,3.237,d,4.987,.112,.112,zinc)
    for x in [-.443,1.932]:
        box(x,3.121,d,1.065,.113,.191,iron)
        box(x,3.057,d,.987,.026,.153,"fff4d1")
for x in [-.998,1.907]:
    box(x,1.497,-4.019,.138,2.863,.175,"d69a19")
    box(x,.365,-4.017,.224,.44,.395,iron)
    box(x,1.62,-3.916,.145,.264,.04,"aa3134")
box(2.184,.717,-2.57,.79,1.156,.767,"a5342e")
for j in range(7):
    box(2.184,.379+j*.13,-2.175,.677,.091,.044,"643230")
    box(2.184,.392+j*.13,-2.149,.612,.027,.039,zinc)
for j in range(4):
    box(3.342,.227+j*.758,-3.407,.713,.079,6.037,pewter)
for d in [-.426,-3.771,-6.366]:
    for x in [3.054,3.605]:
        box(x,1.341,d,.071,2.709,.055,zinc)
for j in range(3):
    for k in range(11):
        u=3.329
        d=-.708-k*.412
        y=.578+j*.758
        rod((u,y,d-.165),(u,y,d+.16),.301,"222226",12)
        disc(u,y,d+.166,.204,lead,.026,10)
        disc(u,y,d+.189,.148,coal,.023,10)
save("Midas_Workshop")

# Compact white hatchback. Sections run from bumper to roof.
x=.329
for y,w,lo,hi,c in [(.537,1.719,-6.32,-2.229,"45474c"),(.724,1.762,-6.344,-2.198,"d6d9d9")]:
    box(x,y,(lo+hi)/2,w,.326,hi-lo,c)
loft([(x,.859,-4.231,.878,2.018),(x,1.031,-4.328,.864,1.895),
      (x,1.098,-4.25,.857,1.031)],chalk,12)
box(x,1.033,-2.862,1.525,.072,1.221,shell)
for s in [-1,1]:
    face([(x+s*.833,.883,-3.039),(x+s*.687,1.521,-3.746),
          (x+s*.672,1.487,-5.465),(x+s*.823,.932,-5.799)],"34404a")
    rod((x+s*.862,1.005,-3.008),(x+s*.684,1.567,-3.692),.05,white)
    rod((x+s*.684,1.567,-3.692),(x+s*.689,1.513,-5.482),.055,white)
    rod((x+s*.728,1.512,-4.372),(x+s*.837,.977,-4.372),.041,coal)
    for d in [-3.109,-5.619]:
        y=.421-.021*d
        rod((x+s*.63,y,d),(x+s*.889,y,d),.317,coal,18)
        rod((x+s*.887,y,d),(x+s*.912,y,d),.216,zinc,16)
    oval(x+s*.906,1.164,-3.571,.145,.079,.13,white,8)
    box(x+s*.56,.88,-2.155,.447,.144,.087,"e8e7d8",.119*s)
    box(x+s*.568,.572,-2.182,.271,.096,.081,iron)
    disc(x+s*.579,.586,-2.127,.039,cream,.041)
face([(x-.884,1.013,-3.008),(x+.884,1.013,-3.008),
      (x+.694,1.586,-3.737),(x-.694,1.586,-3.737)],"323e49")
box(x,1.57,-4.552,1.378,.095,1.766,white)
box(x,.789,-2.163,.667,.215,.089,coal)
disc(x,.834,-2.11,.087,zinc,.042)
box(x,.603,-2.121,.496,.121,.041,ivory)
save("Midas_Car")
export("Midas")
