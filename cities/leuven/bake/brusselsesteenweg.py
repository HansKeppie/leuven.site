"""Brusselsesteenweg 174 and 168, Winksele.

blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/brusselsesteenweg.py
"""
from math import ceil, cos, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, turned, save, sign, vertices

rng = Random(228)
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




# Street height in millimetres relative to the model origin. Six-metre
# samples across each forecourt, three metres apart in depth from d=-3.
def level(x,d):
    a,b = min(len(levels)-1.001,max(0,(x+offset)/6)), min(4.999,max(0,d/3+1))
    u,v = int(a),int(b)
    def row(j):
        return levels[j][v]*(1-b+v)+levels[j][v+1]*(b-v)
    return (row(u)*(1-a+u)+row(u+1)*(a-u))*.001


def pave(x1,x2,d1,d2,col,d3=None,lift=.042):
    n,m = ceil((x2-x1)/1.8),ceil((max(d2,d3 or d2)-d1)/1.7)
    for i in range(n):
        for j in range(m):
            points=[]
            for a,b in [(0,0),(0,1),(1,1),(1,0)]:
                t=(i+a)/n
                x=x1+(x2-x1)*t
                d=d1+(d2*(1-t)+(d3 or d2)*t-d1)*(j+b)/m
                points.append((x,level(x,d)+lift,d))
            add(points,[(0,1,2),(2,3,0)],col)


# Number 174. Recessed winter garden with a short diagonal return,
# two rows of booths and a black sign suspended above the rollers.
offset=12
levels=[
    (-518,-400,-282,-165,-47,70),(-331,-220,-103,14,132,250),
    (-126,-31,76,194,312,430),(77,173,268,374,492,588),
    (277,375,472,568,670,742),(470,568,665,762,821,865),
]
pave(-10.8,11.38,-2.36,3.54,"b6ad9e")
pave(-10.8,-6.58,-3,-2.35,"b6ad9e")
pave(11.38,15.46,-3,3.54,"b9b1a1")
save("OrientHerent_FineGravel")
pave(6.39,7.77,-2.29,3.58,"ccba97",lift=.059)
for j in range(18):
    d=-2.21+j*.325
    rod((6.41,level(6.41,d)+.059,d),(7.74,level(7.74,d)+.059,d),.009,"928469",5)
save("OrientHerent_Footway")

# The white upper floor turns the corner above the glass return.
chalk="edece2"
block(-6.6,11.18,-.93,3.24,-13.67,-7.76,chalk)
block(9.42,11.18,-.45,3.24,-7.8,-4.97,chalk)
block(11.18,14.75,-.53,2.38,-13.67,-4.97,"c59087")
block(-6.41,9.43,3.23,6.35,-13.67,-6.27,chalk)
block(.79,5.08,3.24,6.75,-12.69,-5.27,chalk)
block(-6.41,.84,3.24,6.75,-12.69,-6.41,chalk)
block(-5.27,.84,3.24,6.75,-6.42,-5.27,chalk)
for i in range(12):
    a,b=pi*i/24,pi*(i+1)/24
    for y,h,r,col in ((3.24,6.75,1.14,chalk),(6.74,6.89,1.24,lead)):
        points=[(-5.27-r*cos(t),w,-6.41+r*sin(t)) for t,w in ((a,y),(b,y),(b,h),(a,h))]
        face(points,col)
        face([(-5.27,h,-6.41),points[2],points[3]],col)
save("OrientHerent_Limewash")
block(-6.51,9.58,6.35,6.49,-13.76,-6.19,lead)
block(-6.51,5.19,6.74,6.89,-12.81,-6.41,lead)
block(-5.27,5.19,6.74,6.89,-6.41,-5.17,lead)
block(-6.62,9.59,3.02,3.24,-8.22,-3.39,lead)
block(-5.45,9.59,3.02,3.24,-3.4,-2.16,lead)
block(11.15,14.79,2.38,2.46,-13.71,-4.93,lead)
save("OrientHerent_Roof")
for x,d,w,k in [(-4.84,-5.27,.69,1),(-2.51,-5.27,2.9,3),(3.23,-5.27,.98,1),
                (6.59,-6.27,2.17,2),(8.64,-6.27,1.16,1)]:
    pane(x,5.057,d,w,1.61,k,iron)
for d in (-7.15,-9.41,-12.13):
    pane3=len(vertices)
    pane(0,5.057,0,1.54,1.61,2,iron)
    move(pane3,-6.41,0,d,-pi/2)
pipe(4.867,6.74,-5.16)
for j in range(14):
    box(10.32,.247+j*.135,-2.29,1.68,.112,.076,["9d755c","b29176","b59781"][j%3])
    box(10.32,.247+j*.135,-2.363,1.69,.13,.033,umber)
    box(11.18,.247+j*.135,-3.61,.083,.12,2.74,"a67a5e")
for x in [9.47,11.16]:
    box(x,1.1,-2.24,.088,2.28,.116,lead)
save("OrientHerent_House")

# The centre post sits under the roundel. A menu case flanks the
# right-hand door, and narrow black mullions carry the roller blinds.
def bay(x,d,yaw,w,count,entry=False):
    for sheet in [False,True]:
        start=len(vertices)
        for i in range(count):
            u=(i+.5)*w/count-w/2
            door=entry and i==0
            if sheet:
                glass(u,1.736,0,w/count,1.334,"8daabe")
            else:
                box(u,.294,-.03,w/count,1.684,.106,"575a60")
                frame(u,1.734,.024,w/count,1.388,.062,.088,pewter)
                if door:
                    frame(u,1.316,.064,w/count,2.327,.072,.076,"aaa9a1")
                    pull(u+w/count/2-.138,1.33,.105)
                    disc(u+.42,1.912,.038,.053,white)
                box(u,.949,.044,w/count-.035,.027,.02,"6d7077")
        if not sheet:
            box(0,2.743,0,w,.664,.119,"585a62")
            for y in (2.43,2.51,2.59,2.67,2.75,2.83,2.91,2.99):
                box(0,y,.061,w,.009,.012,"3e4047")
            for u in (-w/2,w/2):
                box(u,1.265,.046,.128,3.8,.178,iron)
        move(start,x,0,d,yaw)
        save(("OrientHerent_%s_" % bay.n) + ("ShopGlass" if sheet else "Shutters"))
    bay.n+=1


bay.n=0
for a,b in zip([-5.42,-1.62,2.18,6.22],[-1.62,2.18,6.22,9.48]):
    bay((a+b)/2,-2.24,0,b-a,2,b==9.48)
bay(-6.01,-2.83,-pi/4,1.669,1)
bay(-6.6,-5.61,-pi/2,4.38,3)
block(9.45,9.54,-.48,3.11,-7.83,-2.23,lead)
block(-6.51,9.47,-.28,.111,-7.77,-3.45,"867565")
block(-5.37,9.47,-.28,.111,-3.45,-2.26,"867565")
block(6.206,9.49,.107,.248,-7.76,-2.21,"92816c")
box(5.96,1.245,-2.111,.357,.812,.126,iron)
for j in range(3):
    box(5.96,1.092+j*.246,-2.04,.302,.211,.024,cream)
    for i in range(4):
        box(5.94,1.026+j*.246+i*.042,-2.025,.218,.012,.007,umber if i else ruby)
number(5.96,1.829,-2.117,"174")
save("OrientHerent_Porch")
for i in range(7):
    x=-4.53+1.689*i
    for d in (-3.31,-5.22):
        box(x,.848,d,1.024,.071,.771,"b78457")
        rod((x,.156,d),(x,.847,d),.058,iron)
        for j in (-1,1):
            box(x+j*.639,.572,d,.436,.116,.52,"754039")
            box(x+j*.84,.769,d,.077,.597,.52,"613630")
            box(x+j*.639,.348,d,.114,.421,.38,coal)
        box(x,.962,d,.26,.155,.084,cream)
    rod((x,2.43,-3.59),(x,3.11,-3.59),.014,coal)
    loft([(x,2.33,-3.59,.189,.189),(x,2.554,-3.59,.069,.069)],"bc8045",10)
block(-6.21,6.21,.117,1.72,-7.75,-7.31,"5d3930")
for j in range(4):
    box(7.892,.419+j*.494,-5.99,2.321,.056,.511,iron)
    for i in range(8):
        x=6.89+.289*i
        box(x,.619+j*.494,-6,.226,.312,.24,[ruby,teal,honey][(j+i)%3])
save("OrientHerent_Dining")
box(2.03,3.609,-2.24,15.02,.928,.224,coal)
for y in (3.133,4.093):
    box(2.03,y,-2.24,15.098,.041,.243,iron)
for x in (-5.382,-1.62,2.18,6.22,9.46):
    box(x,3.584,-2.379,.124,1.143,.104,iron)
for x in (-4.084,4.173):
    for j,w in enumerate(["GRILL","PIZZA","KEBAB"]):
        sign(w,x+j*2.013,3.611,-2.114,1.248 if j==2 else 1.114,.316,"ee6574")
# Slanted white lettering with a pair of swashes and matching sign on
# the side elevation. Rebuild the script as shapes in vertex colours.
def orient(y,d,x,angle=0):
    first=len(vertices)
    sign("Orient",0,0,0,1.713,.51,white)
    for i in range(first,len(vertices)):
        a,b,c=vertices[i]
        vertices[i]=(a+.291*c,b,c)
    pts=[(-1.04+.103*j,.261+.104*sin(j*.267)) for j in range(21)]
    for (a,b),(c,e) in zip(pts,pts[1:]):
        rod((a,b,0),(c,e,0),.021,white,6)
    move(first,x,y,d,angle)


orient(3.606,-2.108,2.061)
for r,c,d in [(.988,"29282e",0),(.936,white,.016),(.915,coal,.035)]:
    face_start=len(vertices)
    disc(0,0,d,r,c,.023,42)
    move(face_start,9.451,4.876,-9.74,pi/2)
orient(4.876,-9.74,9.512,pi/2)
save("OrientHerent_Signs")
export("OrientHerent")

# Number 168. The west wing is shallower and set back. Vertical
# steelwork carries two roof pitches above the showroom and gallery.
offset=24
levels=[
    (-358,-282,-219,-181,-143,-104),(-268,-182,-61,-24,12,49),
    (-243,-136,-6,124,176,213),(-218,-90,39,170,300,377),
    (-174,-44,85,216,346,476),(-128,1,132,262,392,522),
    (-44,73,191,310,438,568),(84,224,343,461,579,698),
]
pave(-22.15,16.75,.532,4.52,"908f95",10.091)
pave(-4.39,16.75,-.13,.54,"908f95")
pave(-22.14,-4.39,-2.62,.55,"8a9665")
pave(11.98,16.77,9.43,12.59,"ada394",12.84,.058)
save("MesAmis_FineGravel")

# Roof panels overlap the eaves. Long continuous runs of ribs meet
# above the gallery, with two raised skylights over the double doors.
slate,alloy="737e92","b4bfc7"
for a,b,d,e,h,peak in [(-22.1,-4.44,-2.5,-8.82,2.964,4.362),
                        (-4.44,16.51,0,-15.08,2.864,5.313)]:
    ridge=(e+d)/2
    for end in (d+.447,e-.193):
        face([(a,h,end),(b,h,end),(b,peak,ridge),(a,peak,ridge)],slate)
        box((a+b)/2,h,end,b-a,.113,.115,"a9b5c3")
        n=ceil((b-a)/.239)
        for j in range(n+1):
            x=a+j*(b-a)/n
            rod((x,h+.019,end),(x,peak+.019,ridge),.029,"979faf",5)
    box((a+b)/2,peak+.027,ridge,b-a+.11,.108,.188,alloy)
    for x in (a,b):
        face([(x,h,d+.437),(x,h,e-.193),(x,peak,ridge)],"848790")


def slope(d):
    return 2.934+(.447-d)*.307


for x in (9.13,11.947):
    for i,c in [(.69,alloy),(.551,"5b7382")]:
        face([(x+u,slope(d)+(.69-i)*.32,d) for u,d in
              [(-i,-5.12+i),(i,-5.12+i),(i,-5.12-i),(-i,-5.12-i)]],c)
rod((8.173,4.411,-6.15),(8.173,5.488,-6.15),.143,alloy)
save("MesAmis_Roof")
block(-22.14,-4.44,-.84,2.964,-8.82,-8.68,cream)
for x in (-22.1,-4.44):
    box(x,1.278,-5.66,.111,3.396,6.32,"a3a4a8")
block(-4.44,16.51,-.66,2.864,-15.08,-5.15,"aaaeb3")
for x in (-4.44,16.51):
    box(x,1.17,-2.575,.107,3.388,5.15,slate)
    for j in range(19):
        box(x,.08+j*.154,-2.575,.133,.037,5.15,pewter)
block(-22.1,-4.44,-.68,-.103,-8.79,-2.46,"b7ab9e")
block(-22.1,-4.44,2.83,2.963,-8.79,-2.46,cream)
block(-4.44,16.49,-.48,.204,-5.16,.093,"b49a7d")
block(-4.44,16.49,2.71,2.864,-5.16,.129,cream)
for i in range(43):
    box(-4.38+.482*i,.208,-2.467,.013,.012,5.113,"997654")
save("MesAmis_Gallery")
panes=[]
for a,b,d,h,k in [(-22.1,-4.44,-2.5,2.94,15),(-4.44,4.55,0,2.84,7),
                   (4.55,12.3,0,2.84,6),(14.78,16.51,0,2.84,2)]:
    for i in range(k):
        x=a+(i+.5)*(b-a)/k
        box(x-(b-a)/k/2,1.281,d+.067,.111,3.214,.196,"979fae")
        box(x-(b-a)/k/2,2.754,d+.168,.168,.184,.023,pewter)
        y0=.217 if d==0 else -.098
        panes.append((x,(y0+h)/2,d,(b-a)/k,h-y0,"88a9bd"))
    box((a+b)/2,h-.063,d,b-a,.1,.152,alloy)
    box((a+b)/2,y0+.022,d,b-a,.086,.165,alloy)
box(-4.491,1.269,-2.441,.104,3.27,.145,alloy)
for x,d in ((-22,-2.35),(-4.24,.13),(4.55,.13),(16.44,.13)):
    pipe(x,2.834,d)
for s in (-1,1):
    x=13.54+s*.62
    frame(x,1.361,.038,1.241,2.335,.092,.146,alloy)
    box(x,1.11,.062,1.136,.16,.098,"b2c0ce")
    pull(13.54+s*.143,1.099,.129)
    panes.append((x,1.361,-.011,1.217,2.31,"92acb9"))
box(13.54,2.646,.054,2.502,.258,.133,slate)
number(14.773,1.685,.15,"168")
sign("Close to your body",13.54,2.643,.134,1.79,.139,white)
sign("mes",12.968,1.114,.122,.429,.106,"354151")
sign("amis",14.174,1.114,.122,.535,.106,"354151")
pave(11.798,15.129,.116,1.86,"c7bca9",lift=.078)
for j in range(7):
    x=11.84+j*.535
    rod((x,level(x,.1)+.079,.1),(x,level(x,1.86)+.079,1.86),.011,granite,6)
save("MesAmis_Door")
for values in panes:
    glass(*values)
save("MesAmis_ShopGlass")

# Interior suggested by the operator's rose walls, wood flooring,
# dress forms and summer clothing rails. All cloth uses solid colour.
for j in range(4):
    box(-19.817+4.411*j,1.353,-8.452,3.97,2.933,.307,"d8cebf")
for x in (-19.13,-13.31,-8.59):
    box(x,.359,-4.29,1.922,.831,.946,cream)
    box(x,.787,-4.29,2.058,.061,.992,"c6996d")
    rod((x-.83,.819,-4.38),(x+.83,.819,-4.38),.052,teal)
for i in range(19):
    box(-3.834+i*1.092,1.477,-5.072,1.063,2.485,.197,"dcad9e")
    box(-3.834+i*1.092,2.674,-2.371,.136,.047,3.911,white)
colours=["de7967","7bb8ae","417ca1","f1dacc","deaf47","ce525a","7c5484"]
for x in (-3.46,.49,4.97,8.94,15.55):
    for dx in (-.793,.793):
        rod((x+dx,.223,-1.92),(x+dx,2.043,-1.92),.031,honey)
        box(x+dx,.246,-1.92,.166,.064,.723,lead)
    rod((x-.878,2.041,-1.92),(x+.878,2.041,-1.92),.024,honey)
    for j in range(9):
        u=x-.657+j*.167
        rod((u,1.787,-1.92),(u,2.054,-1.92),.014,honey,5)
        c=rng.choice(colours)
        loft([(u,.546+rng.random()*.286,-1.92,.093,.422),
              (u,1.653,-1.92,.054,.303),(u,1.861,-1.92,.052,.134)],c,6)
for i,x in enumerate((-1.524,2.418,3.27,6.811,11.173)):
    rod((x,.198,-.69),(x,.281,-.69),.293,cream)
    rod((x,.26,-.69),(x,.88,-.69),.024,iron)
    loft([(x,.629,-.69,.325,.247),(x,1.31,-.69,.195,.16),
          (x,1.776,-.69,.281,.164),(x,1.869,-.69,.087,.094)],colours[i],9)
    rod((x,1.839,-.69),(x,1.99,-.69),.086,"d6b38d")
# A small display table against the rose back wall.
for x in (11.57,12.86):
    rod((x,.21,-3.84),(x,1.031,-3.84),.067,honey,8)
box(12.216,1.061,-3.84,1.621,.091,.679,cream)
for i,col in enumerate((cream,"d48b67",teal)):
    x=11.687+.532*i
    box(x,1.274,-3.847,.408,.362,.28,col)
    for d in (-3.945,-3.746):
        for j in (-1,1):
            rod((x+.073*j,1.427,d),(x+.073*j,1.56,d),.011,cream)
        rod((x+.073,1.56,d),(x-.073,1.56,d),.011,cream)
save("MesAmis_Racks")
for x in (12.26,14.82):
    y=level(x,.58)+.086
    loft([(x,y,.58,.128,.128),(x,y+.226,.58,.204,.204)],cream,10)
    oval(x,y+.259,.58,.222,.079,.226,"446541",7)
    for i in range(9):
        oval(x+.137*cos(i*2.39),y+.317+rng.random()*.044,.58+.139*sin(i*2.39),
             .073,.069,.078,rng.choice(["e45e9c","eeaaba","b83461"]),6)
save("MesAmis_Flowers")

# Picket fence with gate slid left behind the last panels. The two
# aluminium rails follow the rise toward Leuven.
for j in range(14):
    a,b=-22.1+34.06*j/14,-22.1+34.06*(j+1)/14
    d,e=4.5+4.9*j/14,4.5+4.9*(j+1)/14
    for x,z in [(a,d),(b,e)]:
        box(x,level(x,z)+.988,z,.081,2.04,.086,"899593")
    for t in (.184,1.867):
        rod((a,level(a,d)+t,d),(b,level(b,e)+t,e),.041,"a7b3b0",5)
    for k in range(14):
        x,z=a+(b-a)*(k+.5)/14,d+(e-d)*(k+.5)/14
        box(x,level(x,z)+1.068,z,.032,1.836,.035,"afbab7")
for j in (0,1):
    rod((7.236,.624+j*1.607,8.583),(11.961,.735+j*1.607,9.283),.056,alloy)
for y in (.877,1.441):
    box(11.96,y,9.485,.437,.531,.275,"47525b")
box(11.96,1.472,9.611,.466,.389,.266,alloy)
box(11.96,1.588,9.75,.341,.033,.014,coal)
save("MesAmis_Fence")

# Open sign cage facing both directions above the blockwork plinth.
# Represent the advertising panels with the two trading names.
block(16.536,17.366,.318,1.093,7.47,10.1,"aba090")
for x in (16.59,17.31):
    for d in (7.55,8.786,10.029):
        box(x,3.343,d,.092,4.607,.084,alloy)
    for y in (1.13,2.32,4.991,5.561):
        box(x,y,8.774,.092,.084,2.62,alloy)
        for d in (7.55,10.029):
            box(16.95,y,d,.724,.089,.092,alloy)
    rod((x,1.171,7.565),(x,2.327,8.752),.043,pewter)
    rod((x,2.327,8.752),(x,1.171,9.977),.043,pewter)
for s in (-1,1):
    start=len(vertices)
    box(0,0,0,2.29,2.639,.082,"393744")
    frame(0,0,.056,2.329,2.677,.035,.063,alloy)
    for j in range(9):
        a=j*2*pi/9
        disc(.385*cos(a),.313+.385*sin(a),.063,.177,"c19e9a",.012,10)
    disc(0,.313,.067,.267,"ebd6c3")
    sign("mes amis",0,-.582,.068,1.719,.319,"fee3d5")
    sign("Close to your body",0,-.981,.067,1.638,.142,cream)
    move(start,16.95+.446*s,3.67,8.791,s*pi/2)
save("MesAmis_Board")
for i in range(10):
    d=.418+i*.732
    box(16.95,level(16.95,d)+.47,d,.68,.921,.77,rng.choice(["687741","737839","747d48"]))
save("MesAmis_Topiary")
export("MesAmis")
