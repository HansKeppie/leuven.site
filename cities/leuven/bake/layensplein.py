"""Both corners where Mathieu de Layensplein crosses Dirk Boutslaan.

blender -b --factory-startup --python cities/leuven/bake/layensplein.py
"""
from math import atan2, cos, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, turned, save, sign, vertices

rng = Random(243)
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



clay, deep, sand, pale = "b3644e","86412e","d5c2a6","dfd9cf"
slate, limestone = "474959","aaa5a4"


def swivel(name,x,d,a):
    move(0,x,0,d,a)
    save(name)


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


def coat(x,y,d,col):
    # A display form on a small wooden base.
    box(x,y+.051,d,.376,.064,.328,umber)
    rod((x,y+.068,d),(x,y+.781,d),.028,stone)
    oval(x,y+1.454,d,.104,.126,.095,"d4b28e")
    loft([(x,y+a,d,b,c) for a,b,c in [(.5,.197,.119),(.956,.174,.132),
        (1.246,.224,.128),(1.329,.082,.093)]],col,10)
    for k in [-1,1]:
        rod((x+.187*k,y+1.216,d),(x+.249*k,y+.634,d+.032),.073,col)
        box(x+k*.063,y+1.213,d+.123,.077,.195,.037,col,-k*.493)
    for j in range(5):
        disc(x,y+.613+j*.132,d+.136,.013,honey,.012,8)


def ceiling(x,w,y,depth):
    box(x,y,-depth/2,w,.119,depth,pale)
    for j in range(max(1,round(w/.577))):
        xx=x-w/2+.319+j*.577
        turned(xx,y-.151,-depth*.52,[(0,.062),(.073,.092),(.109,.041)],"ffe8b3",8)


def shop_light(x,w,low,top,base=stone):
    box(x,low,-.584,w,.119,1.377,base)
    frame(x,(low+top)/2,-.038,w,top-low,.063,.151,white)
    ceiling(x,w,top,1.459)


def bands(half,y,col=sand):
    box(0,y,.051,half*2,.104,.124,col)


def fanlight(x,y,w,h):
    pane(x,y,.031,w,h,2,white)
    yy=y+h*.284
    box(x,yy,.171,w,.062,.07,cream)
    for j in [-1,1]:
        rod((x,yy,.179),(x+w*j*.392,y+h*.482,.178),.019,white,6)
    arch(x,y+h/2,.132,w/2+.022,.196,.134,[clay,clay,clay,"a1573e"],21,.281)
    for j in [-1,0,1]:
        box(x+j*w*.521,y+h/2+.369-.192*abs(j),.116,.201,.292,.102,sand,-j*.639)
    box(x,y-h/2,.134,w+.289,.156,.223,sand)


def slate_cap(a,b,y,depth):
    for j in range(9):
        box((a+b)/2,y+.231*j,-depth/2-.121*j,b-a,.254,depth-.242*j,slate)
    for j in [-1,1]:
        box((a+b)/2,y-.042+j*.131,.005,b-a,.161,.606,pale if j<0 else stone)


def metal_rail(x,y,d,w,h,bars):
    for z in [y+.031,y+h]:
        box(x,z,d,w,.036,.038,iron)
    for j in range(bars+1):
        box(x+w*(j/bars-.5),y+h/2,d,.02,h,.019,iron)
    for j in range(bars):
        xx=x+w*((j+.5)/bars-.5)
        arch(xx,y+h*.57,d+.015,.077,.014,.025,iron,14,ry=.158,b=2*pi)


# Number 7. The returns turn slightly past ninety degrees. The inset
# shop door and the upper stone lintels face the square. A curved bay
# and two further clothing windows face the avenue.
half, end = 6.562,4.334
hc = (-6.54672,0,-4.33427,-1.574264)
hues = ["946a55","736054","856d57","7d836b","89665a","9c705a","977965","b68866"]
block(-6.526,half,3.719,11.794,-2.61,.011,"996149")
block(-4.003,half,-.381,3.721,-2.605,-1.414,"8a5847")
for a,b in [(-6.562,-6.116),(-1.912,-1.241),(2.074,2.669),(5.809,6.562)]:
    block(a,b,-.52,3.921,-.321 if a< -6 else -1.561,.019,"965941")
block(-1.263,2.119,-.417,.633,-1.554,.027,"905449")
save("HarvestClub_Brick")
block(-end,end,3.663,11.794,-2.562,.014,"a26346")
block(-end,2.248,-.636,3.742,-2.329,-1.359,"915339")
block(-end,-2.089,-.639,3.755,-1.59,.022,"955943")
block(3.559,end,-.651,3.731,-.323,.02,"9a674c")
swivel("HarvestClub_Diagonal",hc[0],hc[2],hc[3])

# Main cornice, stone base, arched heads and white fanlights.
for t in [0,1]:
    i=len(vertices)
    span=end if t else half
    for y in [4.337,4.713,6.946,8.231,10.572,11.534]:
        bands(span,y)
    bands(span,3.867,pale)
    bands(span,11.77,pale)
    bands(span,4.081,stone)
    box(0,11.666,.088,2*span,.258,.393,pale)
    box(0,3.946,.042,2*span,.301,.234,sand)
    for x in ([-3.134,.479,2.731] if t else [-4.117,-.098,1.647,4.998]):
        for y in [5.836,9.321]:
            if x==-4.117 and y<6:continue
            fanlight(x,y,1.152 if x<4 else 1.316,2.121 if y<6 else 2.273)
    if t:
        move(i,*hc)
slate_cap(-6.562,6.562,11.91,8.666)
for x in [-3.491,3.621]:
    box(x,12.611,-.553,1.341,1.498,1.55,slate)
    pane(x,12.589,.184,.814,1.214,2,cream)
    arch(x,13.191,.32,.509,.143,.182,pale,14,ry=.321)
for k in range(2):
    i=len(vertices)
    for x in ([-1.95,3.95] if k else [-6.273,-1.656,2.401,6.118]):
        box(x,1.823,.065,.515,4.183,.219,sand)
        for j in range(9):
            box(x,.241+.423*j,.171,.527,.025,.023,"a19181")
        box(x,3.623,.147,.611,.237,.245,limestone)
        box(x,.086,.129,.563,.793,.236,limestone)
    if k:
        move(i,*hc)
box(.41,.146,.086,3.657,.906,.247,sand)
box(.344,.297,.223,1.433,.312,.051,iron)
for j in range(18):
    box(-.321+.079*j,.302,.251,.023,.292,.046,lead)
arch(.431,3.228,.12,1.624,.188,.181,sand,31,.312)
pipe(6.408,11.559,.125)
save("HarvestClub_Stone")

# Projecting oriel and the iron guard above it.
for x in [-5.079,-3.15]:
    box(x,4.139,.439,.192,.226,.718,limestone)
    turned(x,3.845,.549,[(0,.081),(.047,.149),(.171,.164),(.356,.234)],sand,10)
box(-4.117,4.475,.293,3.307,.541,.817,sand)
box(-4.117,6.971,.311,3.38,.221,.902,pewter)
for s in [-1,1]:
    i=len(vertices)
    box(0,4.436,0,.957,.594,.281,pale)
    pane(0,5.876,.052,.918,2.222,1,pale)
    box(0,6.973,0,1.039,.225,.327,limestone)
    metal_rail(0,7.112,.022,.997,.876,4)
    move(i,-4.117+s*1.448,0,.389,s*.813)
pane(-4.117,5.874,.641,2.169,2.207,2,pale)
box(-4.117,6.545,.825,2.113,.069,.061,pale)
for j in [-1,1]:
    rod((-4.117,6.542,.811),(-4.117+j*.789,6.978,.793),.026,cream)
metal_rail(-4.117,7.105,.802,2.304,.891,11)
save("HarvestClub_Bay")

for t in [0,1]:
    i=len(vertices)
    for x in ([-3.134,.479,2.731] if t else [-4.117,-.098,1.647,4.998]):
        for y in [5.836,9.321]:
            if x==-4.117 and y<6:continue
            glass(x,y,.151,1.145 if x<4 else 1.31,2.114 if y<6 else 2.268,"4c575c")
    if t:move(i,*hc)
glass(-4.117,5.874,.752,2.168,2.196,"51595b")
save("HarvestClub_Glass")

# Window rails, hanging clothes, cuffed jackets and stands.
windows = [(-4.033,4.099,.196),(.424,3.396,.639),(4.257,3.204,.082)]
for x,w,b in windows:
    shop_light(x,w,b,3.47)
    # Shorten the first rail at the corner so it ends behind the
    # recessed doorway. Keep the glass full width along the avenue.
    rail=x+1.013 if x< -3 else x
    width=w-2.026 if x< -3 else w
    box(rail,1.839,-1.331,width,3.537,.089,"876a52")
    box(rail,1.898,-.982,width-.125,.054,.071,"b38768")
    n=round(width/.205)-2
    for j in range(n):
        xx=rail+(j-(n-1)/2)*.201
        col=rng.choice(hues+["d0bcb2","dcb288","644941","d6c477","9f4952"])
        box(xx,1.408,-.96,.169,1+rng.uniform(-.234,.163),.372,col)
        box(xx,1.386,-.773,.043,.819,.031,"746255")
    for j in [-1,1]:
        coat(x+j*.648,b+.074,-.395,rng.choice(hues))
    for j in range(1,3):
        box(x+(j-1.5)*w/3,1.789,-.001,.054,3.377,.075,white)
box(-1.529,.646,.247,.611,1.36,.391,"b7b7b2")
box(-1.529,1.33,.247,.653,.062,.46,stone)
box(-1.572,.783,.461,.353,.142,.046,granite)
for j in range(7):
    box(-1.589,.301+.032*j,.452,.347,.013,.028,pewter)
save("HarvestClub_Windows")
# Number 7 faces the square. A narrower black door is set to the left.
i=len(vertices)
box(-3.207,1.751,.071,1.077,3.142,.114,"394149")
arch(-3.207,3.239,.184,.582,.178,.134,sand,19,.25)
box(-3.207,1.367,.146,.659,.046,.048,stone)
box(-3.207,1.078,.167,.637,.123,.039,granite)
for x in [-3.822,-2.61]:
    box(x,1.725,.093,.149,3.307,.188,sand)
frame(-3.207,1.414,.119,1.017,2.184,.058,.094,iron)
for j in range(6):
    arch(-3.207,2.119-.153*j,.179,.425,.014,.026,lead,13,.44)
shop_light(.272,3.912,.311,3.47)
box(.173,1.847,-1.285,4.179,3.185,.169,"a78865")
box(-.597,1.828,-1.161,1.614,2.61,.224,"819492")
for j in range(23):
    box(-1.111+1.053*rng.random(),.784+1.741*rng.random(),-1.039,
        .119,.198,.04,rng.choice(["e3bec6","9f5d5a","7eb495","efd395"]),rng.random()*2)
for j,x in enumerate([-1.176,-.514,.527,1.377]):
    coat(x,.446,-.551,["b5a99b","74908c","ac7d77","826e61"][j])
for x in [.193,2.179]:
    box(x,1.883,.018,.049,3.174,.134,white)
for x in [2.242,3.593]:
    box(x,1.891,-.299,.17,3.215,.682,sand)
box(2.925,.197,-.251,1.327,.218,1.068,granite)
# Turn the shelves down the side of the entrance, leaving a clear
# sightline from the recessed glass door to the back of the display.
box(2.925,1.794,-2.465,1.679,3.328,.115,"876754")
box(2.925,.23,-1.562,1.329,.148,1.978,"ac9276")
box(2.925,3.445,-1.211,1.598,.208,2.546,"d2bda5")
box(2.214,1.844,-1.561,.153,3.193,1.896,"a58669")
box(3.627,1.821,-1.561,.153,3.253,1.896,"a58669")
for j in range(5):
    box(2.419,.452+.459*j,-1.784,.279,.054,1.213,"dfc8a9")
    box(2.406,.591+.459*j,-1.692,.215,.21,.494,rng.choice(hues))
frame(2.925,1.894,-.624,1.261,3.212,.074,.137,white)
box(2.925,2.726,-.576,1.243,.076,.065,white)
pull(3.351,1.451,-.542)
number(3.942,2.631,.202,"7")
move(i,*hc)
save("HarvestClub_Door")
for x,w,b in windows:
    glass(x,(b+3.455)/2,.027,w,3.455-b,"a5a58b")
i=len(vertices)
glass(.272,1.875,.048,3.917,3.121,"999685")
glass(2.925,1.899,-.591,1.286,3.156,"a59684")
move(i,*hc)
save("HarvestClub_Screen")
i=len(vertices)
for y,label,w in [(1.868,"SHOP ONLINE",1.184),(1.6,"HARVEST",1.333),(1.298,"CLUB",.874)]:
    sign(label,1.143,y,.093,w,.208 if y<1.864 else .126,white)
sign("www.harvestclub.be",1.149,1.069,.093,1.033,.089,white)
# Summer shade on the square, with its exposed hinges and folding arms.
box(.826,3.605,.113,5.691,.254,.198,white)
for j in range(17):
    x=-1.781+.327*j
    face([(x,3.59,.189),(x+.327,3.59,.189),(x+.327,3.04,1.753),(x,3.04,1.753)],
        "ecebe7" if j%2 else "e5dfcd")
box(.834,2.973,1.733,5.6,.184,.084,"e6dfd5")
for x in [-1.829,3.404]:
    rod((x,3.414,.171),(x,2.991,1.712),.029,zinc)
    rod((x,3.207,.182),(x,3.174,.994),.019,pewter)
box(1.672,4.385,.145,1.286,.384,.047,"395d93")
sign("MATHIEU DE",1.672,4.451,.181,1.005,.111,cream)
sign("LAYENSPLEIN",1.672,4.308,.181,1.115,.11,cream)
move(i,*hc)
box(-5.796,4.338,.186,1.132,.312,.049,"33547e")
sign("DIRK BOUTSLAAN",-5.796,4.339,.231,1.006,.113,cream)
save("HarvestClub_Awning")
export("HarvestClub")


# Dirk Boutslaan 3, with separate narrow doors and a lower roof.
w = 3.251
block(-w,w,3.226,10.659,-2.416,.027,"aa664d")
block(-w,w,-.569,3.258,-2.284,-1.335,"95573d")
for a,b in [(-w,-3.107),(-2.123,-1.691),(1.517,1.973),(3.124,w)]:
    block(a,b,-.356,3.284,-1.668,.04,"a0634b")
save("StyleTime_Brick")
for y in [3.65,6.634,9.862,10.56]:
    bands(w,y,pale)
for y in [5.072,8.35]:
    pane(-2.586,y,.043,.988,2.181,2,pale)
    pane(2.602,y,.033,.859,2.181,2,pale)
    box(-.061,y+.548,.211,1.951,.119,.433,sand)
    pane(-.061,y,.317 if y<6 else .018,1.963,2.228,2,pale)
    for x in [-1.087,.952]:
        box(x,y,.19,.157,2.424,.484,limestone)
box(-.049,3.923,.156,2.384,.273,.901,sand)
box(-.051,6.857,.171,2.469,.274,1.026,limestone)
metal_rail(-.019,7.004,.643,2.518,.891,12)
for k in [-1,1]:
    box(-.054+k*.796,3.646,.231,.151,.428,.431,sand)
slate_cap(-w,w,10.755,4.328)
for x in [-2.633,-1.901,1.748,2.516]:
    box(x,1.498,-.128,.663,3.563,.126,sand)
for x in [-1.912,1.735]:
    box(x,1.44,.113,.43,3.619,.188,sand)
    for j in range(8):
        box(x,.238+.376*j,.214,.428,.016,.027,limestone)
for x in [-2.606,2.537]:
    box(x,1.497,.033,1.069,2.939,.104,iron if x<0 else white)
    frame(x,1.268,.079,1.029,2.306,.038,.045,pewter)
    pull(x-.224,1.075,.086)
    for j in range(4):
        box(x+.219*(j-1.5),2.767,.089,.147,.366,.066,lead)
    arch(x,2.954,.106,.573,.118,.123,pale,14,.289)
shop_light(-.053,3.241,.154,2.928)
box(.491,.211,.041,2.235,.415,.288,sand)
box(.681,.175,.189,.874,.215,.062,coal)
frame(-1.119,1.495,.014,1.074,2.874,.066,.136,iron)
pull(-1.468,1.273,.073)
box(-.107,1.48,-1.301,3.328,3.119,.148,"514139")
for j in range(2):
    x=j*1.371-.163
    turned(x,.442,-.699,[(0,.349),(.062,.289),(.152,.078),(.363,.078),(.417,.39)],lead,10)
    box(x,.988,-.71,.754,.204,.739,"77635b")
    box(x,1.351,-.939,.755,.66,.125,"88746a")
    disc(x,1.904,-1.17,.515,pewter)
    disc(x,1.904,-1.152,.455,"a09178")
save("StyleTime_Door")
glass(-.053,1.527,.044,3.242,2.829,"79817f")
save("StyleTime_Screen")
box(-.086,3.224,.117,3.631,.608,.348,sand)
sign("Kapsalon",-.288,2.737,.084,1.027,.149,cream)
sign("STYLE",-.106,2.488,.102,1.297,.257,"d2b88b")
sign("TIME",.568,2.243,.102,1.087,.257,"d2b88b")
number(-1.873,1.487,.231,"3")
save("StyleTime_Sign")
export("StyleTime")


# GVE Immo. The black shop joins two long walls across a short
# chamfer. The apartment block sits on top of the three faces.
long_wall=(-5.1129,0,-6.37958,-1.581785)
angle=(-4.19718,0,-1.00482,-.80626)
front=(0,0,0,0)
faces=[(long_wall,4.37,7),(angle,1.392,2),(front,3.233,5)]
levels=[4.857,7.916,10.974,14.033,17.093]
beige,ash="e1d6c6","bcb8b1"
for where,span,n in faces:
    i=len(vertices)
    block(-span,span,2.821,18.897,-2.323,.026,beige)
    for k in range(n):
        xx=span*(2*(k+.5)/n-1)
        for j in range(10):
            box(xx,3.641+j*1.602,.039,span*2/n-.017,1.58,.11,
                rng.choice(["e3dbcd","e4dccf","e1d6c6","e2d9cb"]))
    for h in [3.02,18.79]:
        box(0,h,.08,2*span+.109,.157,.325,granite)
    if where==long_wall:
        lights=[(-2.082,3.111),(1.379,2.723),(3.477,1.039)]
    elif where==angle:
        lights=[(.065,1.244)]
    else:
        lights=[(-2.115,.892),(-.084,2.357),(2.071,.978)]
    for x,w in lights:
        for j,h in enumerate(levels):
            if where==angle:
                pane(x,h-.092,.082,w,2.428,2,ash)
                for k in range(10):
                    box(x+.147*(k-4.5),h-.815,.311,.024,.978,.024,lead)
                for k in [0,1]:
                    box(x,h-1.304+k*.966,.312,1.478,.041,.046,lead)
            else:
                pane(x,h,.087,w,1.583,max(1,round(w)),white)
                box(x,h-.287,.243,w,.042,.032,ash)
    move(i,*where)
save("ImmoGve_Wall")

for where,span,n in faces:
    i=len(vertices)
    if where==angle:lights=[(.065,1.244)]
    elif where==long_wall:lights=[(-2.082,3.111),(1.379,2.723),(3.477,1.039)]
    else:lights=[(-2.115,.892),(-.084,2.357),(2.071,.978)]
    for x,w in lights:
        for h in levels:
            glass(x,h-.092 if where==angle else h,.203,w,2.427 if where==angle else 1.583,"747b81")
    move(i,*where)
save("ImmoGve_Glass")

for where,span,n in faces:
    i=len(vertices)
    block(-span,span,-.474,2.974,-2.336,-.593,coal)
    box(0,.011,.036,2*span,.459,.187,granite)
    box(0,2.949,.101,2*span+.111,.639,.282,"19191c")
    box(0,3.274,.082,2*span+.116,.046,.319,lead)
    if where==angle:
        frame(0,1.358,.014,2.084,2.587,.089,.147,coal)
        box(0,1.367,.084,.093,2.557,.139,"17171b")
        for s in [-1,1]:
            pull(.178*s,1.391,.099)
            box(.556*s,1.341,-.171,.924,2.406,.067,"39474b")
        box(0,.11,.056,2.174,.083,.392,ash)
        sign("GVE",0,1.96,.14,1.013,.27,white)
        for k in range(4):
            box(0,1.449-.083*k,.142,.5+.18*sin(k),.026,.018,cream)
        disc(-.949,2.997,.276,.143,teal)
        sign("GVE",-.596,2.988,.314,1.042,.388,white)
        sign("IMMO",.584,2.992,.298,1.171,.365,white)
    else:
        frame(0,1.441,.007,span*2-.206,2.465,.074,.094,iron)
        box(0,.49,.038,span*2-.249,.528,.065,"161b1f")
        mark=1 if where==front else -1
        disc((1.011-span)*mark,.539,.095,.349,"17604d")
        sign("G",(1.011-span)*mark,.477,.12,.566,.536,"171820")
        sign("www.immogve.be",-.131,.428,.114,1.817,.181,white)
        sign("LEUVEN",1.687,.432,.114,.885,.132,white)
        if where==long_wall:
            sign("GVE IMMO",2.591,2.984,.263,2.344,.382,white)
    for s in [-1,1]:
        box((span-.132)*s,1.349,.023,.274,2.749,.229,coal)
    move(i,*where)
save("ImmoGve_Door")


def listing(x,y,w,h):
    box(x,y,-.132,w,h,.067,iron)
    box(x,y,-.087,w-.063,h-.055,.039,rng.choice(["9ab4d8","d1cfca","b5c3cb","bec5cc"]))
    box(x,y-.391*h,-.056,w-.063,.139*h,.035,white)
    box(x,y-.052*h,-.046,w*.573,h*.467,.019,rng.choice(hues+["a8b8c2","a5a395"]))
    face([(x-w*.337,y+.14*h,-.03),(x+w*.324,y+.14*h,-.03),(x,y+.381*h,-.03)],"747678")
    for j in [-1,0,1]:
        box(x+j*w*.164,y+.024*h,-.026,.086*w,.164*h,.024,"425368")


for where,span,n in faces:
    if where==angle:continue
    i=len(vertices)
    dx=(2*span-.938)/(n+1)
    for j in range(n+1):
        for k in range(2):
            listing((j-n/2)*dx,1.198+.713*k,dx-.055,.632)
    move(i,*where)
save("ImmoGve_Listings")
for where,span,n in faces:
    i=len(vertices)
    glass(0,1.513,.055,2*span-.366,2.491,"6e7885")
    move(i,*where)
save("ImmoGve_Screen")
export("ImmoGve")


# Moochie, number 8. Grey slab joints and four pairs of upper
# windows end just beyond the recessed residential entrance.
w=3.957
pink, pink_dark = "bc3466","862447"
block(-w,w,2.881,17.89,-2.327,.016,"797a7d")
block(-w,w,-.488,2.954,-2.281,-1.453,cream)
levels=[5.095,8.489,11.882,15.277]
for j in range(10):
    for k in range(5):
        box((k-2)*1.581,4.056+j*1.452,.029,1.574,1.435,.119,
            rng.choice(["a09f9c","aaa9a5","a7a5a1","9e9d99"]))
for s in [-1,1]:
    box(s*3.646,10.41,.054,.632,14.8,.107,"8c8a86")
for j,y in enumerate(levels):
    box(0,y+.144,.158,6.467,2.248,.186,"47474b")
    for s in [-1,1]:
        x=s*1.728
        if s==1 and j==0:
            box(x,y+.109,.239,2.79,1.991,.081,"c1bdb7")
            for k in range(32):
                box(x,y-.848+k*.062,.287,2.776,.012,.021,"96928f")
            continue
        pane(x,y+.104,.241,2.814,1.966,2,iron)
        for k in range(4):
            box(x,y-.806+k*.209,.512,2.931,.048,.077,iron)
        for a in [-1,1]:
            box(x+a*1.442,y-.617,.507,.064,1.059,.063,iron)
    box(0,y+1.141,.272,6.496,.094,.341,lead)
box(0,17.852,.083,w*2+.089,.19,.367,zinc)
save("Moochie_Wall")
for j,y in enumerate(levels):
    for s in [-1,1]:
        if s<0 or j>0:
            glass(1.728*s,y+.104,.352,2.798,1.955,"727d85")
save("Moochie_Glass")
for a,b in [(-w,-3.212),(-1.061,-.964),(.343,.433),(2.071,2.478),(3.478,w)]:
    block(a,b,-.496,3.138,-1.526,.113,white)
box(-.59,2.721,.029,5.448,.153,.211,white)
for x,width in [(-2.139,2.201),(1.216,1.713)]:
    box(x,.058,.031,width,.784,.168,pink)
    box(x,.461,.097,width,.119,.257,white)
    frame(x,1.556,.029,width,2.328,.097,.147,white)
for x,ww,d in [(-.316,1.313,-.083),(2.996,1.039,-.193)]:
    frame(x,1.381,d,ww,2.708,.067,.077,white if x<0 else coal)
    box(x,.025,d-.173,ww+.127,.079,.946,granite)
    pull(x+ww*.335,1.272,d+.033)
box(2.993,1.372,-.328,.981,2.742,.158,"756e68")
box(3.69,1.662,.143,.264,.436,.089,pewter)
for j in range(6):
    box(3.691,1.508+.044*j,.191,.164,.015,.022,iron)
box(3.697,.986,.176,.392,.261,.142,granite)
number(-3.701,1.993,.122,"8")
save("Moochie_Door")
for x,ww,d in [(-2.139,2.201,.071),(1.216,1.713,.071),(-.316,1.31,-.069),(2.996,.992,-.188)]:
    glass(x,1.554 if d>0 else 1.382,d,ww,2.288 if d>0 else 2.657,"aa917c")
save("Moochie_Screen")

# White fascia, narrow timber sign, owl on the right pane.
box(0,3.126,.074,w*2,.911,.142,white)
box(0,3.49,.117,w*2,.328,.318,white)
for k in range(4):
    box(-.073,2.994+.151*k,.276,4.569,.153,.255,hues[k+4])
for k in range(27):
    box(rng.uniform(-1.765,1.682),2.941+.0213*k,.408,
        rng.uniform(.199,1.137),.008,.012,rng.choice(hues))
sign("moochie",-1.302,3.231,.459,1.726,.361,white)
sign("fabulous frozen yogurt",.767,3.19,.449,2.175,.166,white)
sign("moochie",-2.258,.939,.088,1.071,.211,white)
sign("moochie",1.149,.924,.093,1.083,.209,white)
for x in [.931,1.359]:
    arch(x,1.997,.113,.202,.036,.023,white,25,b=2*pi)
    disc(x,1.988,.111,.077,white)
face([(1.039,1.821,.123),(1.269,1.821,.123),(1.161,1.674,.123)],white)
save("Moochie_Sign")

ceiling(-.589,5.48,2.744,1.388)
for k in range(6):
    x=-2.914+.882*k
    rod((x,2.679,-.68),(x,2.381,-.68),.018,lead)
    turned(x,2.192,-.683,[(0,.131),(.158,.191),(.273,.067)],"ffe2aa",12)
box(-.596,1.364,-1.401,5.604,2.963,.127,"805544")
box(-2.141,.713,-.866,2.047,.815,.751,cream)
box(-2.138,1.151,-.825,2.155,.145,.818,"bef1e8")
box(1.256,.935,-.944,1.766,1.118,.641,stone)
for j in range(6):
    x=-2.842+.292*j
    turned(x,1.228,-.704,[(0,.113),(.219,.129)],white,12)
    turned(x,1.279,-.704,[(0,.123),(.066,.123)],pink,12)
    turned(x,1.443,-.704,[(0,.129),(.105,.077),(.166,.094),(.237,.01)],"ffeacd",10)
for x in [-2.808,-.177,1.192]:
    box(x,2.092,-1.271,.709,.649,.127,pink)
    for k in range(6):
        box(x,1.899+.068*k,-1.197,.512-.016*k,.012,.018,cream)
box(-2.917,1.667,.092,.464,.835,.016,white)
for j in range(3):
    for k in [-1,1]:
        disc(-2.917+k*.109,1.443+.223*j,.104,.079,hues[2*j+k+1])
save("Moochie_Counter")

# Freestanding easel and bin stay away from both doors.
turned(-3.135,-.094,.38,[(0,.151),(.583,.181),(.639,.171)],white,15)
turned(-3.135,.529,.38,[(0,.198),(.064,.207),(.116,.178)],coal,15)
sign_start=i=len(vertices)
for s in [-1,1]:
    box(0,.565,s*.136,.665,1.172,.042,umber)
    box(0,.572,s*.166,.639,1.143,.031,white)
    box(0,.493,s*.191,.578,.746,.018,pink)
    for j in range(3):
        disc(-.151+j*.151,.493+.074*j,s*.222,.108,cream)
    for k in range(6):
        box(.03,.135+.041*k,s*.229,.427-.019*k,.014,.017,white)
    for k in range(i,len(vertices)):
        u,v,w=vertices[k]
        vertices[k]=(u,v+s*(w-.61)*.294,w)
    i=len(vertices)
# Turn both sign leaves together. The menu faces the approach from GVE.
move(sign_start,1.147,0,.599,-.651)
save("Moochie_Markers")
export("Moochie")
