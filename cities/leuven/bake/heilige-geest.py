"""Heilige-Geeststraat 41 and 102 at Bankstraat.
blender -b --factory-startup --python cities/leuven/bake/heilige-geest.py
"""
from math import atan2, cos, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, vertices

rng = Random(235)
coal, iron, lead, pewter = "1b1b20", "343844", "53515a", "838187"
ivory, cream, white, zinc = "ebe2bd", "eae2d7", "fcf7ed", "a7a9ac"
teal, honey = "387875", "cc9344"
grey, stone, granite = "aaa6a4", "968e8b", "797274"
umber, ruby = "633d2c", "b63242"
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


def sill(x, y, width, colour=stone):
    box(x, y, .125, width+.145, .074, .288, colour)


def number(x, y, d, label):
    box(x, y, d, .181, .129, .016, white)
    sign(label, x, y, d+.011, .125, .075, coal)


def handle(x, y, d):
    disc(x,y,d,.055,iron,.019,13)
    disc(x,y,d+.046,.021,zinc,.085,10)
    box(x+.061,y,d+.091,.147,.024,.027,zinc)


def blinds(x, y, d, w, h, count, shades):
    box(x,y,d,w,h,.027,iron)
    for k in range(count):
        u = x+w*((k+.5)/count-.5)
        box(u,y,d+.023,w/count-.011,h-.019,.015,rng.choice(shades))


def paved(a, b, back, front, grade, n, rows, shades):
    for i in range(n):
        x1 = a+(b-a)*i/n
        x2 = a+(b-a)*(i+1)/n-.006
        for j in range(rows):
            d1 = back+(front-back)*j/rows
            d2 = back+(front-back)*(j+1)/rows-.006
            face([(x,grade(x,d),d) for x,d in [(x1,d2),(x2,d2),(x2,d1),(x1,d1)]],rng.choice(shades))


def slope(start, x, y, d, angle=0, shear=0):
    c, s = cos(angle), sin(angle)
    for k in range(start,len(vertices)):
        u,v,w = vertices[k]
        u += shear*w
        vertices[k] = (x+c*u-s*w, v-d, y+s*u+c*w)


def pane(x, y, d, w, h, parts=3, trim=zinc, shade="475464"):
    # Inset perimeter, narrow bead, fixed lights and an outer sill.
    box(x,y,d,w+.036,h+.034,.142,coal)
    for i in range(parts):
        u = x+w*((i+.5)/parts-.5)
        box(u,y,d+.079,w/parts-.045,h-.081,.024,shade if i else "647177")
        box(u-.019,y,d+.098,w/parts-.123,h-.177,.018,rng.choice([shade,"495862","394352"]))
        if i:
            box(u-w/(2*parts),y,d+.104,.069,h-.031,.093,trim)
    frame(x,y,d+.105,w,h,.051,.125,trim)
    box(x,y-h/2-.012,d+.141,w+.135,.074,.281,granite)


def glass(x, y, d, w, h, col):
    a,b = x-w/2+.033,x+w/2-.033
    c,e = y-h/2+.047,y+h/2-.038
    face([(a,c,d),(b,c,d),(b,e,d),(a,e,d)],col)


def cabinet(x, width, h, d):
    box(x,h/2-.141,d,width,h+.24,.373,"bbbabe")
    box(x,h-.014,d,width+.046,.059,.426,"dddedd")
    for k in [-1,1]:
        u=x+k*width*.249
        box(u,h*.441,d+.188,width*.49,h-.158,.023,"d6d6d6")
        disc(x+k*.039,h*.68,d+.215,.019,iron,.024)
        for j in range(3):
            box(u,h-.127+j*.022,d+.202,width*.43,.011,.007,pewter)
    face([(x-.11,h*.61,d+.204),(x-.018,h*.61,d+.204),(x-.065,h*.69,d+.204)],"d5b349")
    for i in range(14):
        box(x+width*rng.uniform(-.42,-.104),rng.uniform(.276,.534)*h,d+.204,.012,rng.uniform(.024,.18),.011,iron,rng.uniform(-1.28,1.3))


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


def arrow(x, y, d, angle):
    i = len(vertices)
    box(0,0,0,.54,.674,.042,iron)
    box(0,0,.023,.527,.661,.007,"eaeaea")
    box(0,0,.029,.497,.626,.008,"254f90")
    box(0,-.071,.035,.086,.369,.008,white)
    face([(-.145,.077,.043),(.145,.077,.043),(0,.257,.043)],white)
    box(0,-.487,0,.365,.255,.033,white)
    for xx in [-.081,.081]:
        disc(xx,-.5,.02,.046,coal)
        disc(xx,-.5,.03,.037,white)
        box(xx*.674,-.478,.04,.009,.085,.013,coal,-xx*8)
    box(0,-.478,.04,.091,.012,.013,coal)
    box(-.043,-.446,.04,.049,.012,.013,coal)
    move(i,x,y,d,angle)


# Dewit, 41. The two broad windows and small diagonal light sit
# between brick piers. Keep the floor and display visible behind them.
pink, green, smoke, sillgrey = "cca994","174239","829797","9c9b9e"
side, cut = -atan2(9.89,-.81), -atan2(1.84,1.65)
facets = [
    (0,0,0,-1.94,1.95,-1.658,1.55),
    (-1.94,.02,cut,-2.472,0,-1.784,-.69),
    (-3.59,-1.82,side,-9.923,0,-3.36,-.232),
]
top, beam = 8.82, 2.936
for x,d,yaw,a,b,l,r in facets:
    block(a,b,beam,top,-.24,.037,pink)
    block(r,b,-.711,beam,-.247,.037,pink)
    block(l,r,-.711,.185,-.248,-.041,"837674")
    if yaw == side:
        # Bankstraat entrance steps in to the left of the window.
        block(a,-4.817,-.697,beam,-.227,.037,pink)
        block(-3.701,l,-.681,beam,-.239,.037,pink)
        block(-4.818,-3.701,-.716,beam,-.763,-.661,"917065")
        block(-4.821,-4.765,-.709,beam,-.71,.032,pink)
        block(-3.747,-3.694,-.71,beam,-.71,.029,pink)
        block(a,-6.111,3.126,top,-.02,.207,"b39787")
    else:
        block(a,l,-.714,beam,-.248,.037,pink)
    move(0,x,0,d,yaw)
    save("Dewit_" + ("Diagonal" if yaw == cut else "Brick" if yaw == 0 else "BrickSide"))
# Continue the upper mass over the covered rooms. The flat cap meets
# the pitched roof behind the adjoining brick house.
shell = [(-3.59,-1.82),(-1.94,.02),(1.95,0),(2.064,-11.55),(-2.78,-11.71)]
for (x1,d1),(x2,d2) in zip(shell[2:4],shell[3:]):
    face([(x1,-.743,d1),(x2,-.743,d2),(x2,top,d2),(x1,top,d1)],"ac8977")
block(1.95,6.389,-.683,7.529,-11.736,.079,"8e5840")
save("Dewit_House_Brick")
face([(x,top,d) for x,d in shell],lead)
face([(x,.154,d) for x,d in shell],"594a44")
face([(x,beam,d) for x,d in reversed(shell)],"bcb19b")
block(1.947,6.392,7.526,7.598,-11.743,.146,"53525b")
for x,d,yaw,a,b,l,r in facets:
    for y in [4.966,7.564]:
        pane((l+r)/2,y,.018,1.028 if yaw == cut else 2.019,1.281,1 if yaw == cut else 3,sillgrey)
        if yaw == side:
            pane(-8.176,y,.198,2.552,1.388,3,sillgrey)
    # Metal fascia with folded seams and zinc upstand.
    box((a+b)/2,top-.011,.077,b-a+.187,.184,.324,granite)
    box((a+b)/2,top+.043,.246,b-a+.198,.032,.029,pewter)
    for j in range(int((b-a)*2)):
        box(a+.335+.5*j,top,.133,.023,.184,.229,iron)
    box((l+r)/2,.19,.012,r-l+.137,.081,.423,stone)
    box((l+r)/2,beam,.039,r-l+.071,.146,.028,"a78471")
    for i in range(round((r-l)/.084)):
        box(l+.035+i*.084,beam,.059,.061,.16,.026,rng.choice([pink,"ba9783","cea68f"]))
    frame((l+r)/2,(beam+.15)/2,-.058,r-l,beam-.211,.075,.144,sillgrey)
    move(0,x,0,d,yaw)
    save("Dewit_"+("Front" if yaw == 0 else "Corner" if yaw == cut else "Bank"))
for x,d,yaw,a,b,l,r in facets:
    i=len(vertices)
    for y in [4.966,7.564]:
        glass((l+r)/2,y,.134,1.028 if yaw == cut else 2.019,1.281,"47515c" if y>6 else "566268")
        if yaw == side:
            glass(-8.176,y,.318,2.552,1.388,"49565e")
    move(i,x,0,d,yaw)
for y,h in [(1.731,2.007),(5.344,1.899)]:
    glass(3.597,y,.184,1.143,h,"485565")
save("Dewit_Glass")
pipe(1.835,top,.108)
pipe(6.141,7.679,.201)
arrow(1.908,3.473,.453,-pi/2)
box(1.952,3.443,.249,.049,.079,.423,iron)
box(1.952,3.129,.374,.049,.047,.208,iron)
cabinet(2.574,1.143,1.341,.364)
box(-.111,.012,.416,.877,.02,.386,coal)
box(1.184,.015,.521,.183,.017,.247,"c5a268")
# Distinct neighbouring house with a pale shutter and the brass door knob.
box(4.137,.128,.132,4.446,.43,.128,grey)
pane(3.597,1.731,.064,1.143,2.007,1,white)
pane(3.597,5.344,.064,1.149,1.899,1,white)
for x,y,w,h in [(3.597,1.731,1.143,2.007),(3.597,5.344,1.149,1.899),(5.562,5.344,.926,1.901),(5.562,1.43,.939,2.829)]:
    box(x,y+h/2+.116,.136,w+.29,.198,.064,stone)
    for k in range(11):
        box(x+(k-5)*w/11,y+h/2+.111,.183,w/12,.231,.042,umber,(k-5)*-.073)
    if x < 5:
        box(x,y+h*.162,.201,w,.089,.065,white)
        box(x,y+h*.412,.217,w,.368,.086,cream)
box(5.562,1.347,.112,.994,2.914,.114,"e2dfdf")
frame(5.562,1.357,.166,1.088,2.933,.064,.136,stone)
box(5.562,2.023,.196,.968,.032,.067,zinc)
disc(5.849,1.082,.222,.056,honey,.092)
box(5.504,.86,.206,.334,.072,.054,"b9936a")
number(6.1,1.312,.248,"43")
box(4.158,7.55,.147,4.488,.245,.411,iron)
box(4.159,3.947,.158,4.346,.077,.123,granite)
box(4.159,3.808,.169,4.377,.042,.093,iron)
save("Dewit_Join")


# Side entrance, letter box bank and smaller apartment bay farther east.
box(-4.256,1.278,-.637,.979,3.019,.063,iron)
frame(-4.256,1.288,-.587,1.015,3.038,.072,.062,lead)
for j in range(3):
    box(-4.256,.932+j*.495,-.596,.867,.443,.071,"505258")
    box(-4.256,.921+j*.495,-.549,.733,.071,.024,coal)
block(-4.839,-3.671,-.672,-.083,-.711,.011,lead)
block(-4.839,-3.671,-.672,-.151,-.12,.4,granite)
pane(-7.988,1.589,.031,2.597,1.786,3,granite)
box(-7.988,2.214,.209,2.614,.514,.074,cream)
move(0,-3.59,0,-1.82,side)
save("Dewit_Entry")
# Mirror, chair, baskets and bottles behind frosted glass. The door
# has its own rail pattern. It opens onto Heilige-Geeststraat.
block(-2.828,1.944,.119,beam,-5.343,-4.891,"453933")
block(-3.147,-2.712,.119,beam,-4.942,-4.799,"514542")
block(1.748,1.919,.139,beam,-4.909,-.12,"876f5f")
for x in [-1.583,.726]:
    box(x,1.627,-4.677,1.371,1.933,.123,"768488")
    frame(x,1.627,-4.56,1.414,1.992,.069,.157,umber)
    box(x,.98,-4.321,1.524,.083,.56,stone)
    for k in range(5):
        h=rng.uniform(.127,.263)
        u=x+.33+k*.088
        rod((u,1,-4.167),(u,1+h,-4.167),.038,rng.choice([zinc,cream,"d1b57c",teal]))
        box(u,1+h,-4.167,.04,.055,.04,iron)
    rod((x,.14,-3.596),(x,.213,-3.596),.37,iron,14)
    rod((x,.168,-3.596),(x,.637,-3.596),.055,pewter)
    box(x,.68,-3.596,.616,.151,.669,iron)
    box(x,1.008,-3.303,.591,.581,.112,"6b483b")
    for s in [-1,1]:
        box(x+s*.318,.785,-3.596,.066,.327,.556,iron)
for x,w,h,tone in [(-1.309,.239,.346,"b6c3a3"),(-.823,.309,.476,"d6dfd8")]:
    box(x,.249+h/2,-.186,w,h,.025,tone)
    for k in range(7):
        box(x,.295+k*.042,-.169,w*rng.uniform(.4,.886),.011,.012,pewter)
for j in range(26):
    rod((1.012,.176+j*.023,-.318),(1.012,.196+j*.023,-.318),.128,"b99965" if j%2 else "8d754f",11)
save("Dewit_Display")
for u in [-.632,.418]:
    box(u,1.543,-.071,.106,2.738,.197,granite)
for y in [.257,1.133,1.964,2.794]:
    box(-.107,y,-.041,.976,.104,.122,sillgrey)
frame(-.107,1.523,-.012,.964,2.634,.062,.1,sillgrey)
box(-.107,1.132,.028,.393,.065,.028,zinc)
pull(-.427,1.522,.046)
save("Dewit_Door")

# Gold ring and green plates on the clipped corner. Echo the dark
# salon advertisement with a high contrast abstract hair silhouette.
for u in [-2.112,-.326]:
    box(u,2.374,.059,.391,.38,.034,green)
    sign("FURTERER",u,2.374,.084,.279,.043,ivory)
    for j in [-1,1]:
        for k in [-1,1]:
            disc(u+.155*j,2.374+.146*k,.088,.012,honey,.009,7)
number(-.109,2.144,.062,"41")
for s in [-1,1]:
    for j in range(16):
        a = .142+j*.136
        x,y = -1.236+s*.303*sin(a),2.547-.338*cos(a)
        for r in [-1,1]:
            box(x+r*.023,y,-.021,.021,.081,.013,"c6a557",s*(a-pi/2)+r*.344)
    box(-1.236+s*.041,2.187,-.021,.016,.147,.011,"d8b576",s*1.017)
sign("75",-1.236,2.55,-.024,.355,.318,"cfae66")
move(0,-1.94,0,.02,cut)
save("Dewit_Plates")
for x,d,yaw,a,b,l,r in facets:
    u=(l+r)/2
    w=r-l-.153
    if yaw:
        box(u,.628,-.094,w,.841,.033,"413c42")
        disc(u,.781,-.069,.183,"bf9780",.019)
        for k in range(15):
            box(u+(k-7)*.033,.708,-.042,.082,.334+abs(k-7)*.04,.01,
                rng.choice(["262328","534048","7b625c"]),(k-7)*.093)
        for k in [-1,1]:
            box(u+k*.077,.474,-.037,.117,.301,.021,"b39282",k*.47)
    if yaw == side:
        box(l+.404,2.54,-.093,.361,.441,.041,"d2d5ce")
        for j in range(5):
            box(l+.409,2.442+.047*j,-.069,.245,.009,.016,pewter)
        sign("FURTERER",u-.947,.643,-.041,.829,.111,cream)
        for j in range(3):
            box(u+.947,.545+j*.067,-.069,.51+j*.072,.012,.021,cream)
    if not yaw:
        for aa,bb in [(l+.06,-.674),(-.555,.339),(.466,r-.073)]:
            box((aa+bb)/2,1.539,-.137,bb-aa,.863,.017,smoke)
    else:
        box(u,1.539,-.137,w,.972,.017,smoke)
    if yaw != cut:
        centre = u if yaw else -.107
        width = 2.337 if yaw else .601
        for txt,y,ww,h in [("Coiffeur Dewit",1.686,1,.116),("Michel & Tamara",1.384,.733,.083)]:
            i=len(vertices)
            sign(txt,0,0,0,width*ww,h*(1.913 if yaw else .745),coal)
            slope(i,centre+(0 if yaw else .035),y if yaw else 1.574+(y-1.535)*.406,-.103,0,.264)
    move(0,x,0,d,yaw)
    save("Dewit_"+("Lettering" if yaw == side else "Frost" if yaw == cut else "Name"))
for x,d,yaw,a,b,l,r in facets:
    i=len(vertices)
    for aa,bb in ([(l+.061,-.65),(-.598,.382),(.428,r-.066)] if not yaw else [(l+.068,r-.072)]):
        face([(aa,.247,-.087),(bb,.247,-.087),(bb,2.821,-.087),(aa,2.821,-.087)],"81999b")
    move(i,x,0,d,yaw)
save("Dewit_Screen")


def salon_grade(x,d):
    return min(.003*x+.038*d-.036,.012-.008*x+.038*d)+.029


# Continue the square paving over the two runs of light tactile tiles.
shades = [grey,stone,"9b928d","a69d97"]
paved(-3.513,6.436,-.062,2.353,salon_grade,29,7,shades)
paved(-5.41,-3.511,-10.297,2.354,salon_grade,6,36,shades)
paved(-3.512,-2.048,-2.311,0,salon_grade,4,7,shades)
for a,b,c,d in [(-4.261,-3.744,-1.762,1.719),(-4.254,-.562,1.199,1.719)]:
    paved(a,b,c,d,lambda x,z:salon_grade(x,z)+.011,round((b-a)*4),round((d-c)*4),[cream,"d1ceca"])
save("Dewit_Footway")
export("Dewit")


# Frituur Het Grotteke. The mint roller blind is behind the glass.
# The separate entrance on the right has plain frosted glazing.
start, left, right, end = -7.559, -2.54, 2.51, 9.44
beam, roof = 3.08, 6.812
block(left,right,beam,roof,-3.221,.193,"f5f4ed")
save("Grotteke_Lime")
block(left,right,-.527,beam,-2.945,-.144,"69675f")
block(left,-1.364,-.531,beam,-.214,.157,"77766f")
block(2.297,right,-.531,beam,-.203,.193,"f1eae4")
block(1.121,1.399,-.525,beam,-.217,.164,"656565")
box(-1.986,1.523,.16,.012,3.126,.013,iron)
box(-1.986,2.875,.179,.062,.374,.041,lead)
box(-1.986,1.58,.173,.347,.889,.113,iron)
for j in range(2):
    y=1.392+.379*j
    box(-1.986,y,.241,.287,.357,.031,lead)
    box(-1.986,y+.021,.265,.164,.082,.021,white)
    box(-1.986,y-.046,.269,.183,.029,.019,coal)
    if j:
        sign("102",-1.986,y+.025,.281,.146,.043,coal)
cabinet(-2.635,.417,.984,.426)
box(-.031,roof-.09,.302,5.144,.21,.53,"cdc9c1")
box(-.031,roof+.023,.374,5.18,.047,.438,granite)
block(left,right,roof,roof+.067,-2.899,.131,"605958")
pane(-.011,5.368,.173,2.588,1.393,2,iron,"68727d")
box(-.617,5.369,.291,1.13,1.216,.025,"abb6b3")
for j in range(10):
    box(-.134+j*.029,5.37,.32,.022,1.19,.015,rng.choice([zinc,grey]))
pipe(2.488,6.879,.287)
arrow(2.615,2.99,.599,pi/2)
box(2.571,2.909,.394,.049,.048,.449,lead)
box(2.571,2.641,.53,.049,.047,.189,lead)
save("Grotteke_Trim")
for x,w in [(-.609,1.591),(.678,.931),(1.83,.914)]:
    frame(x,1.697,.047,w,2.806,.081,.166,lead)
    frame(x,1.696,.021,w-.153,2.662,.017,.106,iron)
    if x < 1:
        for i in range(55):
            box(x,.391+i*.0489,-.041,w-.181,.05,.034,"a5bba9" if i < 50 else "809487")
            box(x,.404+i*.0489,-.016,w-.194,.009,.014,"c7d7c6")
    else:
        box(x,1.717,-.051,w-.172,2.727,.036,"99acaf")
block(-1.399,2.291,-.139,.181,-.171,.318,lead)
block(-1.399,2.291,.181,.319,-.153,.209,iron)
for y,d in [(.181,.323),(.322,.211)]:
    box(.445,y,d,3.709,.037,.039,granite)
save("Grotteke_Shutter")
for x in [.678,1.83]:
    pull(x-.338,1.52,.146)
    box(x,1.661,.112,.896,.019,.016,pewter)
    frame(x,1.689,.122,.921,2.77,.035,.057,granite)
save("Grotteke_Door")
for a,b in [(-1.308,.094),(.315,1.049),(1.474,2.181)]:
    face([(a,.373,.046),(b,.373,.046),(b,2.998,.046),(a,2.998,.046)],"99aaad")
save("Grotteke_Screen")


def chips(x, y, d, scale):
    i=len(vertices)
    lime = "80b43b"
    disc(0,0,.01,.267,"433933",.023,36)
    disc(0,.012,.029,.263,ruby,.024,36)
    disc(0,.017,.048,.226,"f4e3b2",.017,36)
    disc(0,.022,.066,.209,lime,.024,36)
    for k in range(-4,5):
        h=.193 + .045*cos(k*2)
        box(k*.045,.188,.09,.047,h,.029,"a7a93b",-.116*k)
        box(k*.045,.192,.106,.031,h-.011,.016,"edc838",-.116*k)
    for z,col,w in [(.12,lime,.205),(.124,white,.186)]:
        face([(-w,.18,z),(.017,-.282,z),(w,.18,z)],col)
        disc(-w*.479,.141,z,.105 if w>.19 else .09,col,.001,21)
        disc(w*.512,.15,z,.101 if w>.19 else .09,col,.001,21)
    for k in range(i,len(vertices)):
        a,b,c=vertices[k]
        vertices[k]=(x+a*scale,-d+b*scale,y+c*scale)


# Tilted name strip and payment decal on the large blind. The chip
# cone sits above it, repeated on both faces of the triangular blade.
chips(-.61,2.344,.068,1)
i=len(vertices)
box(0,-.013,.009,1.391,.173,.027,"37442d")
box(0,.011,.036,1.383,.168,.026,"87ad40")
box(0,.029,.057,1.359,.143,.017,"f0e2b9")
sign("HET GROTTEKE",0,.028,.074,1.323,.119,"a62c28")
box(.081,-.14,.056,.934,.102,.018,"9c4540")
sign("zot van mijn fritkot!",.081,-.134,.076,.898,.09,white)
sign("FRITUUR",.27,.155,.069,.364,.058,"af4238")
slope(i,-.602,1.812,.112,.174)
box(-.577,.432,.071,.746,.052,.013,cream)
for j in range(10):
    box(-.889+j*.061,.432,.084,.049,.021,.022,rng.choice(["bd8073","796858"]))
save("Grotteke_Logo")
for y in [4.617,5.566]:
    box(2.011,y,.412,.092,.063,.409,iron)
box(2.012,5.113,.299,.087,1.273,.068,lead)
for k in [-1,1]:
    i=len(vertices)
    for z,w,h,col in [(0,.515,1.094,lead),(.037,.464,1.008,"f6e8cd")]:
        face([(-w,.514,z),(0,.514-h,z),(w,.514,z)],col)
    box(0,.513,.014,1.038,.052,.126,granite)
    for j in [-1,1]:
        box(j*.26,-.033,.013,.047,1.208,.113,"676561",j*-.445)
    chips(0,.144,.046,1.011)
    move(i,2.012,5.141,.879,k*pi/2)
save("Grotteke_Blade")

# Number 104. A diamond above the ground-floor window, brick lintels,
# black joinery and the steps up to the recessed front door.
block(start,left,-.591,6.814,-3.184,.198,"c37856")
save("Grotteke_South_Brick")
box(-5.029,.141,.216,5.066,.773,.123,stone)
box(-5.956,.273,.298,1.588,.231,.068,iron)
box(-5.956,.291,.344,1.431,.194,.079,granite)
pane(-5.937,2.044,.194,1.996,1.767,4,"29252a","342f36")
box(-5.937,2.491,.29,1.981,.074,.134,coal)
pane(-4.922,5.137,.202,3.119,1.546,3,"261f24")
box(-3.773,1.533,.202,1.081,2.832,.159,coal)
frame(-3.773,1.57,.29,1.039,2.846,.067,.098,iron)
box(-3.773,1.362,.281,.829,2.152,.061,"332831")
box(-3.773,1.313,.329,.401,.064,.043,stone)
handle(-3.414,1.363,.294)
box(-3.773,.249,.268,1.117,.287,.419,stone)
box(-3.773,.16,.411,1.116,.149,.213,granite)
box(-5.033,6.814,.265,5.127,.211,.358,cream)
box(-5.033,3.681,.224,5.072,.078,.117,iron)
number(-3.147,1.56,.251,"104")
pipe(-7.431,6.877,.286)
for col in range(-3,4):
    for row in range(-2,3):
        if abs(col)+abs(row)<4:
            box(-4.954+col*.116,4.031+row*.079,.201,.106,.069,.014,"d5a878")
for x,w,y in [(-3.773,1.081,3.105),(-5.937,1.996,3.105),(-4.922,3.119,6.061)]:
    n=int(w/.076)
    for j in range(n):
        box(x+w*((j+.5)/n-.5),y,.206,w/n-.008,.193,.022,rng.choice(["ad654f","ae684c","bf7954"]))
save("Grotteke_Neighbour")


# Number 100. Brick bands and a rounded cream bay turn onto Bankstraat
# beside the recessed corner door. The windows are set behind the band.
clay, sand = "ba735a","dbc092"
block(right,6.893,.918,8.984,-3.051,.246,clay)
block(6.822,8.396,3.027,8.984,-3.048,.107,clay)
block(6.826,end,3.081,8.984,-3.052,-.953,clay)
block(right,end,-.596,3.031,-3.027,-.293,clay)
save("Grotteke_Brick")
block(right,6.803,-.622,1.103,-.469,.29,"564747")
block(right,6.803,-.137,.529,-.471,.327,"b9aaa0")
blinds(4.749,1.996,.268,3.954,1.779,32,["aabcb8","b7c7c2","cad5ce"])
frame(4.749,1.997,.319,4.031,1.831,.081,.114,cream)
sill(4.749,1.075,4.167)
box(5.641,.688,.346,1.093,.611,.084,iron)
for j in range(18):
    box(5.151+j*.058,.687,.394,.021,.583,.043,stone)
for x in [6.905,8.785]:
    box(x,1.493,.126,.803,3.192,.463,"5c4740")
    for j in range(16):
        box(x,.119+j*.191,.358,.799,.011,.014,grey)
    for k in range(4):
        box(x-.273+k*.179,1.489,.364,.014,3.015,.022,grey)
block(7.268,8.41,-.321,.283,-.457,.267,stone)
box(7.855,1.603,-.228,1.087,2.638,.198,"362b2d")
frame(7.855,1.603,-.089,1.056,2.657,.043,.151,"513b37")
box(7.855,1.661,-.123,.677,1.327,.037,"576463")
box(7.855,1.49,-.034,.962,.059,.055,zinc,-.426)
number(7.111,1.61,.398,"100")
for y in [4.93,7.764]:
    box(4.794,y,.26,2.976,1.966,.075,sand)
    pane(4.794,y,.252,2.707,1.696,3,cream)
    for j in [-1,0,1]:
        box(4.837+j*.117,y-1.189,.292,.061,.377,.039,sand)
    pane(7.733,y,.109,1.167,1.716,2,cream)
    i=len(vertices)
    pane(0,y,.001,1.34,1.723,2,cream)
    move(i,9.44,0,-1.827,pi/2)
box(5.403,3.065,.271,5.808,.122,.263,sand)
box(4.839,9.014,.221,4.653,.229,.676,cream)
box(4.749,3.284,.292,4.583,.041,.086,granite)
save("Grotteke_Corner")


def arc(radius, bottom, top, colour):
    points=[(6.872,.319+radius-1.117)]
    for j in range(11):
        a=j*pi/20
        points.append((8.331+radius*sin(a),-.798+radius*cos(a)))
    points.append((8.331+radius,-3.088))
    for (x1,d1),(x2,d2) in zip(points,points[1:]):
        face([(x1,bottom,d1),(x2,bottom,d2),(x2,top,d2),(x1,top,d1)],colour)
        face([(x1,top,d1),(x2,top,d2),(7.329,top,-1.137)],colour)
        face([(x2,bottom,d2),(x1,bottom,d1),(7.329,bottom,-1.137)],colour)


for y in [3.124,5.961]:
    arc(1.121,y,y+.907,sand)
    arc(1.178,y-.074,y+.016,stone)
    arc(1.166,y+.908,y+.971,stone)
    arc(.913,y+.958,y+2.768,clay)
arc(1.206,8.841,9.164,"e4dbcb")
save("Grotteke_Bay_Brick")
glass(-.011,5.368,.29,2.588,1.393,"647282")
glass(-5.937,2.044,.311,1.996,1.767,"313036")
glass(-4.922,5.137,.32,3.119,1.546,"4b4c58")
for y in [4.93,7.764]:
    glass(4.794,y,.37,2.707,1.696,"798086")
    glass(7.733,y,.225,1.167,1.716,"636972")
    i=len(vertices)
    glass(0,y,.121,1.34,1.723,"4b4c59")
    move(i,9.44,0,-1.827,pi/2)
save("Grotteke_Glass")


def shop_grade(x,d):
    return min(.038-.002*x-.038*d,.065+.01*x-.039*d)+.027


paved(-7.614,9.423,.092,2.054,shop_grade,51,6,["b8afa6","afa49d","aaa29e","b3aba1"])
save("Grotteke_Footway")
export("Grotteke")
