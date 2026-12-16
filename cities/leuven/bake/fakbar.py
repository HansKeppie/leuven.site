"""Blijde-Inkomststraat 11, Leuven.
Run blender -b --factory-startup --python cities/leuven/bake/fakbar.py
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, save, sign, vertices

rng = Random(225)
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


def number(x, y, d, label):
    box(x, y, d, .181, .129, .016, white)
    sign(label, x, y, d+.011, .125, .075, coal)


def glass(x, y, d, w, h, col):
    a,b = x-w/2+.033,x+w/2-.033
    c,e = y-h/2+.047,y+h/2-.038
    face([(a,c,d),(b,c,d),(b,e,d),(a,e,d)],col)


def arch(x,y,d,r,t,h,colour,n=20,ry=None,a=0,b=pi):
    # Extrude each voussoir between concentric ellipses.
    ry=ry if ry is not None else r
    for j in range(n):
        points=[]
        for z in [d-h,d]:
            for rad,q in [(t,j),(t,j+1),(0,j+1),(0,j)]:
                u=a+(b-a)*q/n
                points.append((x+(r+rad)*cos(u),y+(ry+rad)*sin(u),z))
        add(points,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],
            colour[j%len(colour)] if isinstance(colour,list) else colour)


def ring(x,y,d,w,h,thick,c,turn=0,n=20):
    for k in range(n):
        xx=[]
        for j,r in [(k,1),(k+1,1),(k+1,1-thick),(k,1-thick)]:
            a = 2*pi*j/n
            u,v = w*r*cos(a),h*r*sin(a)
            xx.append((x+u*cos(turn)-v*sin(turn),y+u*sin(turn)+v*cos(turn),d))
        face(xx,c)


# Three-bay house of Louis Van Arenbergh. Coordinates in metres relative
# to the original pub pin. The right pair of bays form a shallow projection.
left, right, door = -5.29, 4.46, -3.64
windows = [-.411, 2.834]
divide = -1.98
blue, ash = "8d9198", "a8a6a4"
pale, leaf, shade = "d8cdba", "e1d8c6", "ac9d89"
creamstone, glint = "c9bba5", "f3e7d4"
cast, edge = "232329", "39373b"
oak, rich, knot, gold = "825037", "643925", "39231d", "ac784d"


def stroke(points, d, w, color):
    # Front-facing strips keep the curved ironwork light enough to
    # serve in a single mesh. Heavy balusters have full thickness.
    for (a,b),(x,y) in zip(points,points[1:]):
        length = ((a-x)**2+(b-y)**2)**.5
        u,v = (b-y)*w/length/2,(x-a)*w/length/2
        face([(a-u,b-v,d),(x-u,y-v,d),(x+u,y+v,d),(a+u,b+v,d)],color)


def curl(x,y,d,w,h,s=1,t=1,c=cast,weight=.021):
    path=[]
    for i in range(24):
        q=i/23
        a=q*pi*2.39
        path.append((x+s*w*cos(a)*(1-q*.94),y+t*h*sin(a)*(1-q*.94)))
    stroke(path,d,weight,c)


def blossom(x,y,d,r,c):
    for j in range(8):
        a=j*pi/4
        box(x+.56*r*cos(a),y+.56*r*sin(a),d,r*.62,r*.33,r*.29,c,a)
    disc(x,y,d+.011,r*.39,c,.047,10)


def shield(x,y,d,w):
    # Egg-shaped cartouche, paired palm leaves and a small rosette.
    for i in (-1,1):
        curl(x+i*w*.584,y+.016,d+.069,.117,.123,-i,1,shade,.039)
        for j in range(4):
            box(x+i*(.108+.05*j),y-.112+j*.052,d+.047,.239,.047,.108,
                leaf if j%2 else creamstone,i*(.472+.171*j))
    arch(x,y,d+.092,w*.361,.043,.125,pale,18,w*.461,0,2*pi)
    oval(x,y,d+.086,w*.309,w*.412,.079,glint,10)
    blossom(x,y-w*.529,d+.079,.093,pale)


def bracket(x,y,d,w=.261):
    # Volute consoles below each balcony and the large window hoods.
    box(x,y-.273,d+.043,w,.515,.152,shade)
    box(x,y-.109,d+.126,w+.051,.207,.273,creamstone)
    box(x,y-.432,d+.108,w*.72,.271,.141,pale,.011)
    box(x,y-.061,d+.183,w+.096,.123,.548,leaf)
    box(x,y-.26,d+.177,w*.719,.166,.338,creamstone)
    for s in (-1,1):
        x1=x+s*w*.463
        rod((x1-.019,y-.196,d+.31),(x1+.019,y-.196,d+.31),.126,creamstone,10)
    curl(x,y-.23,d+.394,.084,.144,c=shade,weight=.031)
    blossom(x,y-.426,d+.205,.11,pale)
    box(x,y-.572,d+.099,w+.039,.073,.255,leaf)


# Dark grey stone basement and alternating raised blocks. The openings
# retain the darker core behind the relief of the stone window surrounds.
block(left,right,-.614,13.418,-.875,-.411,"544843")
for a,b in [(left,door-1.153),(door+1.153,divide)]:
    block(a,b,-.567,5.847,-.462,.018,creamstone)
    box((a+b)/2,.161,.068,b-a,.694,.219,blue)
    box((a+b)/2,.49,.138,b-a+.022,.057,.089,ash)
block(left,divide,3.376,5.841,-.437,-.109,creamstone)
for x in [door-1.31,door+1.31]:
    box(x,.204,.077,.393,.56,.388,blue)
    for s in (-1,1):
        box(x+s*.115,1.959,.089,.073,2.947,.144,pale)
    box(x,1.923,.076,.226,2.911,.149,"d5cab2")
for a,b in [(divide,-1.078),(.254,2.164),(3.502,right)]:
    block(a,b,-.504,1.772,-.43,.101,blue)
    for k in range(3):
        y=.128+.544*k
        box((a+b)/2,y,.172,b-a,.513,.145,ash if k==1 else blue)
    box((a+b)/2,.392,.218,b-a,.102,.127,"999897")
    box((a+b)/2,.466,.239,b-a,.045,.147,ash)
block(divide,right,1.425,1.827,-.478,.269,ash)
block(divide,right,1.584,1.742,.23,.395,"b4b1ae")
block(divide,right,1.556,1.609,.225,.374,blue)
for x in windows:
    box(x,.728,-.016,1.363,1.53,.219,"414348")
    box(x,.651,.105,1.289,1.396,.081,"596065")
    arch(x,1.291,.314,.641,.194,.22,[blue,ash,blue],7,.081)
    for s in (-1,1):
        box(x+s*.722,.784,.168,.143,1.103,.157,blue)
        box(x+s*.766,1.117,.18,.227,.294,.206,"a6a6aa",-.297*s)
    blossom(x,1.418,.347,.128,pale)
save("Fakbar_Stone")
for x in windows:
    for s in (-1,1):
        for j in range(3):
            a=s*(.103+j*.228)
            box(x+a,.796,.224,.029,.939,.054,cast)
            box(x+a,.989,.234,.055,.079,.062,edge)
        curl(x+s*.401,.308,.249,.174,.187,-s,-1)
        curl(x+s*.398,1.172,.25,.174,.167,-s,1)
        curl(x+s*.187,.197,.263,.146,.119,-s,1)
        stroke([(x+.081*s,.241),(x+.226*s,.432),(x+.267*s,.718),
                (x+.421*s,.794),(x+.491*s,1.061)],.238,.026,cast)
        for i in (-1,1):
            box(x+.374*s+i*.049,.769+i*.066,.248,.037,.124,.027,cast,s*.526)
    box(x,.771,.24,.055,1.291,.029,cast)
    box(x,.764,.239,.22,.036,.038,cast)
    arch(x,1.202,.24,.576,.043,.052,cast,12,.082)
    blossom(x,.703,.284,.079,edge)
save("Fakbar_Grilles")

# Rustication on the raised first floor and archivolt around the door.
for a,b in [(divide,-1.065),(.249,2.185),(3.481,right)]:
    block(a,b,1.73,5.864,-.445,.143,creamstone)
    for j in range(9):
        y=1.986+.421*j
        box((a+b)/2,y,.178,b-a,.381,.081,pale if j%3 else creamstone)
        box((a+b)/2,y+.178,.188,b-a,.023,.101,leaf)
block(divide,right,4.569,5.911,-.463,.166,creamstone)
for j in range(3):
    block(divide,right,4.69+j*.39,5.052+j*.39,.147,.219,pale)
for a,b,d in [(left,divide,.071),(divide,right,.225)]:
    for y,h,depth,c in [(5.358,.061,.092,shade),(5.425,.112,.146,pale),
                        (5.554,.065,.132,leaf),(5.71,.257,.081,creamstone)]:
        box((a+b)/2,y,d,b-a,h,depth,c)
for r,t,d,c in [(1.112,.047,.048,shade),(1.159,.062,.104,pale),(1.221,.084,.146,leaf),
                (1.305,.047,.109,creamstone),(1.352,.183,.095,leaf),(1.535,.046,.071,pale)]:
    arch(door,3.382,d,r,t,.182,c,36)
for j in range(32):
    a=pi*(j+.512)/32
    box(door+1.451*cos(a),3.382+1.451*sin(a),.156,.116,.039,.037,creamstone,a+.767)
    disc(door+1.445*cos(a),3.382+1.445*sin(a),.154,.025,shade,.021,7)
for x in [door-1.435,door+1.435]:
    box(x,3.361,.115,.298,.092,.225,leaf)
    blossom(x,3.239,.168,.123,pale)
    for i in range(3):
        blossom(x,3.083-i*.109,.151,.078-.011*i,creamstone)
shield(door,4.855,.195,.634)
number(-2.342,1.513,.164,"11")
disc(-2.342,1.297,.166,.065,iron,.07,12)
disc(-2.342,1.297,.203,.039,coal,.022,12)
box(1.026,1.933,.249,.154,.201,.039,"b89756")
save("Fakbar_Mouldings")

# Carriage door. Two deep leaves, each with a panelled foot, central
# carved shield, paired drops, a fluted jamb and curved oak rails.
block(door-1.158,door+1.158,.02,3.385,-.415,-.183,rich)
block(door-1.164,door+1.154,-.389,.057,-.292,.032,granite)
box(door,3.28,-.109,2.336,.13,.154,knot)
for side in [-1,1]:
    box(door+side*1.148,1.709,-.074,.095,3.278,.242,oak)
    x=door+side*.573
    for j in range(15):
        box(x-.502+.072*j,1.686,-.176,.072,3.132,.033,rng.choice([rich,rich,"75442d","795039"]))
    frame(x,1.661,-.13,1.101,3.143,.083,.086,knot)
    frame(x,.543,-.12,.968,.928,.081,.099,oak)
    box(x,.466,-.089,.834,.053,.105,gold)
    frame(x,2.052,-.121,.944,1.948,.081,.102,gold)
    frame(x,2.039,-.085,.866,1.821,.067,.112,knot)
    frame(x,1.89,-.058,.602,1.459,.056,.06,rich)
    box(x,1.869,-.042,.474,1.247,.084,oak)
    for j in range(8):
        box(x-.195+j*.056,1.88,.003,.055,1.234,.014,rng.choice([oak,"87563a","8d5d3c"]))
    for y in [1.046,1.135,1.221]:
        box(x,y,-.021,.892-(y-1.042)*1.768,.046,.12,oak)
    for y,r,t,c in [(2.466,.225,.076,knot),(2.516,.181,.036,gold),(2.467,.309,.033,rich)]:
        arch(x,y,.031,r,t,.123,c,14,.195)
    for s in [-1,1]:
        box(x+s*.246,2.821,-.019,.518,.067,.157,gold,-.43*s)
        box(x+s*.239,2.74,-.023,.512,.083,.162,rich,-.43*s)
        for j in range(4):
            disc(x+s*.362,2.447-.098*j,.003,.043,knot,.066,8)
    blossom(x,2.871,.074,.183,knot)
    disc(x,2.873,.115,.091,iron,.046)
    arch(x,2.826,.142,.094,.021,.029,lead,13,.133,pi,2*pi)
    disc(x,1.205,.019,.058,knot,.063)
    for i in range(13):
        u=x-.208+i*.035
        segments=[(u+.006*sin(y*1.17+i),.126+y*.036) for y in range(36)]
        stroke([(a,b+1.141) for a,b in segments],.011,.0059,rich)
        stroke(segments[:19],-.083,.0054,"4f3026")
    # Knocker on a fluted medallion above the paired rails.
    for j in range(9):
        a=j*pi*2/9
        disc(x+.114*cos(a),2.869+.115*sin(a),.138,.027,edge,.035,6)
    disc(x,2.873,.146,.069,lead,.026,10)
box(door,1.685,-.079,.066,3.206,.271,oak)
for y in [1.074,1.186]:
    disc(door-.027,y,.048,.025,honey,.032)
box(door,1.179,.093,.149,.032,.078,"a57542")
save("Fakbar_Door")
# Oval transom and the two areas of fine pierced iron beside it.
for x,r,col,z in [(door,1.163,"292832",-.071),(door,1.107,"3e404c",-.039)]:
    for j in range(30):
        a,b=pi*j/30,pi*(j+1)/30
        face([(x,3.378,z),(x+r*cos(a),3.378+r*sin(a),z),(x+r*cos(b),3.378+r*sin(b),z)],col)
for r,t,c,d in [(.458,.058,rich,.011),(.397,.043,cast,.019),(.318,.03,edge,.026),(.271,.017,cast,.041)]:
    arch(door,3.89,d,r,t,.055,c,26,r*.962,0,2*pi)
for j in range(12):
    a=pi*j/6
    ring(door+.361*cos(a),3.89+.347*sin(a),.057,.069,.061,.207,cast,a,12)
for s in [-1,1]:
    curl(door+s*.783,3.576,.031,.167,.172,s,1)
    curl(door+s*.636,3.851,.035,.108,.122,-s,1)
    curl(door+s*.548,3.512,.037,.129,.072,s,-1)
disc(door,3.89,-.028,.263,"596271",.012,30)
box(door,3.37,-.012,2.31,.071,.118,knot)
save("Fakbar_Fan")

# Two tall windows above basement level. The pale joinery and the
# round Fak mark are visible through street reflections.
def roundel(x,y,d,r,c):
    ring(x,y,d,r,r,.06,c,n=28)
    ring(x,y,d+.001,.873*r,.873*r,.037,c,n=28)
    sign("FAK",x,y+.129*r,d+.004,r*1.295,.476*r,c)
    sign("LETTEREN",x,y-.321*r,d+.004,r*1.313,.205*r,c)


def surround(x,y,d,w,h,top=False):
    for i in [-1,1]:
        a=x+i*(w/2+.065)
        box(a,y,d,.174,h+.231,.173,creamstone)
        box(a+i*.052,y,d+.069,.053,h+.244,.092,leaf)
        box(a-i*.077,y,d+.061,.029,h+.251,.074,shade)
        box(a,y-h/2+.046,d+.046,.208,.114,.169,pale)
        if not top:
            blossom(a,y+h/2-.224,d+.156,.074,pale)
    box(x,y+h/2+.074,d,w+.332,.168,.175,pale)
    box(x,y-h/2-.066,d,w+.459,.098,.247,leaf)
    box(x,y+h/2+.172,d+.043,w+.516,.081,.27,leaf)
    box(x,y+h/2+.126,d+.041,w+.421,.037,.232,shade)
    arch(x,y+h/2-.076,d+.099,w/2,.067,.185,pale,14,.077)
    shield(x,y+h/2+.051,d+.194,.459)


def sash(x,y,d,w,h,head,split=False):
    frame(x,y,d,w,h,.074,.126,"e8e4d7")
    box(x,y+h/2-head,d+.019,w,.063,.149,cream)
    box(x,y-head/2,d+.015,.067,h-head,.113,"e7dfd1")
    if split:
        box(x,y+h/2-head-1.024,d+.054,w,.039,.096,white)
        for i in [-1,1]:
            box(x+i*w*.247,y-head/2,d+.04,.031,h-head,.079,white)
    else:
        box(x,y+h/2-head/2,d+.042,.043,head,.091,cream)


for x in windows:
    surround(x,3.187,.232,1.43,2.638)
    sash(x,3.187,.039,1.37,2.598,.771,True)
    box(x,3.212,-.326,1.454,2.687,.111,"665046")
    if x > 0:
        box(x,2.554,-.264,1.31,1.324,.008,"b5976c")
    for j in range(7):
        box(x-.609+j*.203,4.117,-.178,.143,.774,.064,"493c39")
save("Fakbar_Sash")
for x in windows:
    glass(x,3.188,.013,1.33,2.596,"849099")
save("Fakbar_ShopGlass")
roundel(2.834,2.471,-.247,.332,"211918")
save("Fakbar_Seal")

# Fired brick above the rustication, with the cornice broken forward
# above the two windows. Join the steep front slope to the tile ridge.
for a,b,d in [(left,divide,.018),(divide,right,.159)]:
    block(a,b,5.75,13.553,-.458,d,"b06751")
save("Fakbar_Brick")
for x,d in [(door,.031),(-.411,.172),(2.834,.172)]:
    surround(x,7.451,d+.064,1.415,2.762)
    sash(x,7.451,d+.034,1.327,2.751,.811)
    surround(x,11.632,d+.064,1.368,1.925,True)
    sash(x,11.632,d+.027,1.291,1.907,.48)
    if x==door:
        for i in (-1,1):
            box(x+i*.523,9.362,d+.097,1.19,.114,.236,leaf,-i*.298)
    else:
        arch(x,9.164,d+.238,1.04,.127,.263,leaf,18,.312)
    box(x,9.125,d+.056,2.134,.079,.173,shade)
    for i in (-1,1):
        a=x+i*.836
        for y in (8.514,12.284):
            box(a,y,d+.173,.195,.227,.162,pale)
            curl(a,y,d+.272,.075,.103,c=shade,weight=.02)
    # Small balustrade under the top windows.
    box(x,10.517,d+.121,1.754,.104,.261,shade)
    box(x,10.192,d+.088,1.695,.104,.212,leaf)
    for j in range(9):
        a=x+(j-4)*.169
        loft([(a,10.22,d+.151,.063,.062),(a,10.331,d+.151,.043,.041),
              (a,10.393,d+.151,.066,.059),(a,10.497,d+.151,.053,.054)],pale,6)
for a,b,d in [(left,divide,.066),(divide,right,.224)]:
    for y,h,depth,c in [(9.732,.064,.163,pale),(9.918,.237,.106,creamstone),
                         (10.075,.061,.161,pale),(10.171,.053,.198,leaf),
                         (12.961,.166,.179,creamstone),(13.085,.067,.252,leaf),
                         (13.288,.336,.187,pale),(13.494,.084,.364,creamstone),
                         (13.617,.156,.651,leaf),(13.746,.104,.803,"e8ddc8")]:
        box((a+b)/2,y,d,b-a,h,depth,c)
    for j in range(round((b-a)/.186)):
        box(a+.054+j*.186,13.548,d+.236,.104,.149,.124,creamstone)
    for j in range(round((b-a)/.547)):
        box(a+.261+j*.547,13.333,d+.173,.116,.324,.357,leaf)
        box(a+.261+j*.547,13.43,d+.228,.198,.139,.351,pale)
        blossom(a+.261+j*.547,13.251,d+.347,.073,pale)
save("Fakbar_Cornice")
for x,d in [(door,.028),(-.411,.172),(2.834,.172)]:
    glass(x,7.45,d+.024,1.398,2.746,"556878")
    glass(x,11.633,d+.024,1.368,1.907,"657883")
save("Fakbar_Glass")
block(left,right,13.511,13.803,-.952,.064,"635a52")
for x in (left,right):
    face([(x,13.64,.211),(x,16.261,-1.167),(x,16.261,-1.958),(x,13.64,-1.958)],"72696a")
face([(left,13.68,.209),(right,13.68,.209),(right,16.261,-1.167),(left,16.261,-1.167)],"575968")
block(left,right,16.143,16.268,-2.576,-1.165,"565660")
for i in range(16):
    x=left+.142+i*.632
    rod((x,13.684,.22),(x,16.292,-1.173),.021,lead,6)
save("Fakbar_Roof")
# Separate balcony on the left. The longer iron balcony bridges the two
# windows and rests on a paired console at each end.
for a,b,d in [(-4.883,-2.388,.81),(-1.967,4.451,.976)]:
    box((a+b)/2,5.804,d/2,b-a,.204,d,granite)
    box((a+b)/2,5.915,d/2,b-a+.027,.041,d+.025,"b1a897")
    for x in [a+.246,b-.253]:
        bracket(x,5.747,d-.604)
    if a>divide:
        for x in [a+.836,1.221,b-.847]:
            bracket(x,5.747,d-.604)
save("Fakbar_Consoles")
for a,b,d,n in [(-4.883,-2.388,.789,2),(-1.967,4.451,.951,5)]:
    for y in (5.996,6.072,6.763,6.831):
        box((a+b)/2,y,d,b-a,.037,.064,cast)
        for x in (a,b):
            box(x,y,d/2,.044,.036,d,cast)
    for x in (a,b):
        for j in range(6):
            box(x,6.388,d-.147*j,.034,.89,.038,cast)
    for i in range(n):
        x=a+(i+.5)*(b-a)/n
        box(x-(b-a)/n/2,6.39,d,.03,.881,.037,cast)
        ring(x,6.41,d+.034,.226,.261,.113,cast)
        for s in (-1,1):
            for t in (-1,1):
                curl(x+s*.369,6.416+t*.144,d+.053,.199,.173,s,t,cast,.023)
                ring(x+s*.131,6.417+t*.151,d+.059,.165,.052,.223,cast,s*t*.886,12)
        blossom(x,6.413,d+.062,.088,edge)
save("Fakbar_Iron")

# The red banner is suspended between two short black arms. Both
# sides have an upright roundel and two lines of vertical lettering.
for y in [2.251,5.102]:
    box(-1.881,y,.636,.064,.067,.933,cast)
    box(-1.881,y,.233,.175,.186,.061,iron)
box(-1.881,3.685,.738,.043,2.802,.681,"cd5144")
for s in (-1,1):
    start=len(vertices)
    roundel(0,.965,.042,.289,cream)
    for word,x,y,w in [("FAKBAR",.118,.088,1.079),("LETTEREN",-.104,-.659,1.193)]:
        k=len(vertices)
        sign(word,0,0,.042,w,.182,white)
        for i in range(k,len(vertices)):
            a,b,c=vertices[i]
            vertices[i]=(x+c,b,y-a)
    move(start,-1.881,3.685,.738,s*pi/2)
save("Fakbar_Banner")
export("Fakbar")
