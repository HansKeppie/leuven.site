"""Galerie Louis-Pierre and the Rijschoolstraat side of Tweebronnen.

blender -b --factory-startup --python cities/leuven/bake/rijschoolstraat.py
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, turned, save, sign, vertices

rng = Random(248)
coal, iron, lead, pewter = "1b1b20", "343844", "53515a", "838187"
ivory, cream, white = "ebe2bd", "eae2d7", "fcf7ed"
teal = "387875"
grey, stone, granite = "aaa6a4", "968e8b", "797274"
ruby = "b63242"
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


pale = "dfd9cf"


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


def ivy(x,y,d,w,h,n):
    # Fine curtains of heart-shaped leaves. The clusters trail below
    # the copings, alternating silver and green on the sunlit edges.
    for i in range(n):
        xx=x+w*(rng.random()-.5)
        height=h*(.24+.76*rng.random())
        depth=d+.114*rng.random()
        step=max(.159,height/12)
        for k in range(int(height/step)+1):
            a=xx+rng.uniform(-.064,.064)+.089*sin(i+1.8*k)
            z=depth+rng.uniform(-.039,.044)
            b=y-k*step
            r=rng.uniform(.129,.247)
            v=max(r,step*.82)
            hue=rng.choice(["35412b","434d29","6a7337","7f8844","425635","667b3f","73874a"])
            add([(a-r,b+.03,z),(a-.077,b+v,z+.065),(a+r,b+.117,z+.076),
                 (a+r*.77,b-v*.44,z+.103),(a+.017,b-v,z+.082),(a,b+.017,z+.137)],
                [(0,1,5),(1,2,5),(2,3,5),(3,4,5),(4,0,5)],hue)


# Labels over the windows and the narrow central rail between the two
# lower sashes repeat on the Vaartstraat return.
bronze,cast,trim,slate = "9e865a","22252c","beb9ab","45474d"
left,right,entry = -9.19,5.713,-6.941
side = (4.747605,0,-5.250454,1.751921)
gallery=[entry,-4.036,-1.272,1.482,4.259]
vaart=[-3.984,-1.345,1.286,3.911]
block(left,right-.613,4.187,12.197,-2.445,.029,"805349")
block(left,entry-1.208,-.839,4.19,-1.325,.028,"795248")
block(entry+1.212,right-.613,-.839,4.19,-1.325,.028,"795248")
# The angle here exceeds ninety degrees. Taper both wall ends so
# the thickness of one street does not cover the other's last window.
block(right-.613,right,-.839,12.197,-.107,.029,"805349")
# The footprint steps out again behind the balcony. The small
# garden-facing projection sits under the last part of the ivy.
block(-10.958,-8.029,-.839,12.321,-6.198,-2.324,"734d40")
block(-9.193,-7.032,-.739,12.269,-6.232,-1.318,"7a5042")
i=len(vertices)
block(-4.729,5.359,-.848,12.181,-2.173,.022,"80524a")
block(-5.359,-4.729,-.848,12.181,-.112,.022,"80524a")
move(i,*side)
save("LouisPierre_Brick")

for second in [False,True]:
    p=len(vertices)
    coords=vaart if second else gallery
    x,w=(0,10.718) if second else (-1.7385,14.903)
    for y,h,d,b,c in [(4.814,.149,.061,.159,trim),(9.071,.124,.058,.103,trim),
                      (12.027,.158,.066,.288,stone),(12.189,.137,.089,.439,pale),
                      (12.298,.122,.123,.561,granite)]:
        box(x,y,d,w,h,b,c)
    for k in range(round(w/.34)):
        box(x-w/2+.154+k*.337,11.971,.153,.106,.166,.233,pale)
    for j,u in enumerate(coords):
        is_door=not second and j==0
        if not is_door:
            box(u,1.336,.086,1.648,.149,.189,trim)
            for s in [-1,1]:
                box(u+s*.562,1.108,.104,.159,.319,.136,stone)
                box(u+s*.562,1.202,.157,.211,.116,.148,trim)
            box(u,.461,.086,1.136,.688,.073,cast)
            frame(u,.461,.139,1.173,.69,.059,.054,stone)
            for n in range(-4,5):
                box(u+.106*n,.453,.172,.028,.616,.038,lead)
        for r,(lo,hi) in enumerate([(1.462,4.162),(4.966,8.011),(9.218,11.062)]):
            if is_door and r==0: continue
            pale_lintel=1.734 if r<2 else 1.581
            box(u,hi+.119,.068,pale_lintel,.229,.194,trim)
            box(u,lo-.047,.097,pale_lintel-.066,.132,.227,grey)
            for s in [-1,1]:
                box(u+s*.756,(lo+hi)/2,.043,.194,.164,.053,pale)
                box(u+s*.652,hi-.114,.061,.133,.227,.098,stone)
            frame(u,(lo+hi)/2,.107,1.332,hi-lo,.077,.156,lead)
            box(u,(lo+hi-.572)/2,.143,.062,hi-lo-.571,.096,lead)
            for s in [-1,1]:
                colour=rng.choice(["4c5059","363f49","364453","646569","647481"])
                if not second and r==1 and j>2: colour="e6bb59"
                box(u+s*.321,(lo+hi)/2,.076,.577,hi-lo-.099,.047,colour)
            box(u,hi-.572,.152,1.271,.079,.095,lead)
            if r==0 or (r==1 and not second and j>2):
                box(u,hi-.297,.154,1.198,.455,.049,"9a9996" if second else "828688")
                ring(u,hi-.291,.184,.396,.175,.038,"514e4a")
                if second: sign("Galerie",u,hi-.283,.188,.456,.093,cast)
                else: sign("LP",u,hi-.289,.189,.241,.179,cast)
            if r==1 and not is_door:
                for yy in [lo+.068,lo+.361]:
                    box(u,yy,.285,1.274,.03,.042,cast)
                for s in [-1,1]:
                    box(u+s*.571,lo+.218,.281,.026,.29,.037,cast)
                    ring(u+s*.174,lo+.219,.288,.149,.122,.107,cast,s*.53,12)
    if second:
        block(-5.359,5.359,-.52,.981,-.102,.067,"a39c90")
    else:
        block(left,entry-1.181,-.52,.981,-.102,.067,"a39c90")
        block(entry+1.181,right,-.52,.981,-.102,.067,"a39c90")
    if second: move(p,*side)
save("LouisPierre_Sills")
for second in [False,True]:
    p=len(vertices)
    for j,u in enumerate(vaart if second else gallery):
        if second or j: glass(u,2.544,.207,1.344,2.194,"8a8386")
        glass(u,6.229,.207,1.355,2.516,"9d9484")
        glass(u,10.139,.207,1.349,1.846,"958d84")
    if second:move(p,*side)
save("LouisPierre_ShopGlass")


# Recessed, panelled double doors below a fanlight and iron balcony.
box(entry,2.426,-.358,2.503,4.126,.119,"302e2e")
box(entry,.076,-.073,1.951,.294,.922,granite)
box(entry,.212,.013,1.769,.241,.414,grey)
box(entry,.336,-.089,1.634,.157,.259,stone)
for s in [-1,1]:
    u=entry+s*.432
    box(u,1.956,-.298,.851,3.126,.103,"302f32")
    for j in range(5):
        h=.691+j*.631
        frame(u,h,-.229,.738,.539,.053,.046,"444142")
        frame(u,h,-.218,.622,.421,.041,.045,"252326")
        for a in [-1,1]:
            face([(u+a*.27,h+.164,-.217),(u+a*.27,h-.164,-.217),(u,h,-.134)],
                 "423c3a" if a<0 else "272527")
            face([(u-.27,h+a*.164,-.217),(u+.27,h+a*.164,-.217),(u,h,-.134)],
                 "565151" if a>0 else "232223")
        disc(u,h,-.107,.023,bronze,.058,8)
    box(u,1.514,-.157,.316,.044,.094,bronze)
    disc(u-s*.288,1.367,-.135,.035,bronze,.102,10)
    box(entry+s*1.034,2.157,-.102,.324,4.669,.561,granite)
    box(entry+s*.871,2.076,-.044,.088,4.291,.464,trim)
    box(entry+s*1.172,2.342,.091,.096,4.667,.239,stone)
    box(entry+s*1.051,.419,.072,.428,1.046,.412,grey)
    box(entry+s*1.086,4.476,.216,.322,.276,.422,granite)
    box(entry+s*1.074,4.371,.341,.198,.289,.309,stone)
box(entry,3.828,-.265,1.871,.647,.096,"8d8a81")
arch(entry,3.968,-.114,.864,.058,.107,cast,16,.129)
box(entry,3.513,-.181,1.824,.092,.078,cast)
sign("Galerie",entry,3.942,-.197,.656,.121,cast)
sign("Louis-Pierre",entry,3.727,-.196,1.176,.126,cast)
box(entry+1.516,1.248,.092,.301,.214,.055,"272938")
box(entry+1.516,1.454,.086,.368,.119,.065,"88453e")
number(entry+1.308,1.757,.107,"2")
save("LouisPierre_Door")

# Handrail and cast scrolls on the balcony.
box(entry,4.731,.347,3.036,.227,1.011,stone)
for y in [4.862,5.576]: box(entry,y,.729,2.711,.052,.054,cast)
for j in range(17):
    x=entry+(j-8)*.167
    box(x,5.221,.731,.021,.682,.035,cast)
    if j%2:
        for s in [-1,1]:
            ring(x,5.204+s*.116,.762,.113,.164,.124,cast,s*.644,10)
for s in [-1,1]:
    for y in [4.867,5.576]: box(entry+s*1.323,y,.427,.036,.034,.614,cast)
    box(entry+s*1.323,5.195,.394,.033,.682,.031,cast)
rod((5.313,-.262,.469),(5.313,4.93,.469),.041,lead,8)
for y,label,w in [(2.771,"VAARTSTRAAT",.819),(3.021,"RIJSCHOOLSTRAAT",.934)]:
    box(5.287,y,.143,.54,.161,.216,lead)
    box(5.18,y,.267,w,.216,.067,grey)
    box(5.18,y,.299,w-.025,.185,.021,"335e86")
    sign(label,5.18,y,.313,w-.121,.058,white)
box(5.305,2.125,.524,.203,.519,.019,"325a7d")
sign("P",5.305,2.243,.538,.117,.164,white)
rod((5.286,6.897,.08),(5.268,7.406,1.187),.037,cast,7)
oval(5.268,7.412,1.182,.297,.067,.392,iron,10)
oval(5.268,7.384,1.177,.272,.059,.322,pale,10)
save("LouisPierre_Iron")

# Hip over Vaartstraat. The two pitches meet at the oblique corner.
x1,z1,y1=.628,-4.217,15.912
x2,z2=-.301,-10.318
q=(right+.203,12.328,.243)
face([(left-.136,12.328,.243),q,(x1,y1,z1),(left-.104,y1,z1)],slate)
face([q,(4.074,12.328,-10.472),(x2,y1,z2),(x1,y1,z1)],"535563")
face([(left-.104,y1,z1),(x1,y1,z1),(x2,y1,z2),(left,y1,-9.736)],"4c505a")
face([(left-.136,12.328,.243),(left-.104,y1,z1),(left-.104,y1,-6),(left-.136,12.328,-6)],stone)
face([(-11.016,12.307,-2.219),(-9.033,12.307,-2.219),(-9.033,y1,z1),(-11.016,y1,z1)],slate)
face([(-11.016,y1,z1),(-9.034,y1,z1),(-9.034,12.304,-6.309),(-11.016,12.304,-6.309)],slate)
face([(-10.951,12.232,-2.327),(-10.951,12.232,-6.195),(-10.951,y1,z1)],"815946")
for u in [-6.001,-2.671,.629]:
    box(u,12.866,-.578,2.751,1.172,.777,"515465")
    box(u,12.851,-.174,2.553,.972,.031,iron)
    for s in [-1,1]:
        box(u+.647*s,12.861,-.152,1.217,.812,.031,"5a6472")
    box(u,13.418,-.713,2.921,.137,1.486,"545866")
save("LouisPierre_Roof")
# Garden wall, masonry gateposts, ribbed metal and overgrown coping.
gate=-25.724
for a,b in [(-28.957,-27.198),(-24.251,left)]:
    block(a,b,-.931,3.639,-.414,-.071,stone)
    block(a,b,-.773,.713,-.469,.021,grey)
    for r in range(8):
        box((a+b)*.5,.903+r*.359,-.047,b-a,.339,.128,
            rng.choice(["a29e8c","a29e91","aaa494"]))
    box((a+b)*.5,3.641,-.142,b-a,.184,.589,grey)
for s in [-1,1]:
    x=gate+s*.735
    box(gate+s*1.849,1.435,-.055,.726,4.402,.463,stone)
    for r in range(10):
        box(gate+s*1.849,.935+r*.274,.111,.711,.256,.152,rng.choice(["a39683","c2b9ae","b9a590"]))
    box(x,1.548,-.204,1.477,3.627,.156,cast)
    box(x,2.413,-.111,1.389,1.527,.036,"687685")
    for r in range(10): box(x+(r-4.5)*.136,2.413,-.078,.024,1.526,.038,lead)
    frame(x,1.568,-.082,1.466,3.438,.074,.136,iron)
    box(x,.334,-.112,1.341,.519,.032,granite)
box(gate+.716,1.593,-.046,.334,.199,.065,"7d5039")
rod((-10.792,-.271,.237),(-10.792,1.267,.237),.034,iron,8)
box(-10.792,1.038,.269,.408,.44,.038,cream)
box(-10.792,1.217,.291,.405,.095,.013,"4a6a41")
save("LouisPierre_Gate")
ivy(-19.07,3.924,-.017,19.74,1.419,147)
ivy(-8.931,12.476,.048,.883,9.428,28)
ivy(-8.342,12.344,.095,.598,5.337,12)
ivy(-7.197,5.658,.761,2.289,.819,14)
ivy(-28.665,6.483,-.083,.486,3.811,8)
ivy(-10.028,12.437,-2.257,1.692,8.644,36)
i=len(vertices)
ivy(0,12.483,0,2.284,9.214,28)
move(i,-9.207,0,-1.158,-pi/2)
i=len(vertices)
ivy(0,12.397,0,3.541,9.614,48)
move(i,-10.957,0,-4.251,-pi/2)
save("LouisPierre_Ivy")
export("GalerieLouisPierre")


# Former technical school. Granite piers and strip windows under three
# rows of terracotta panels. Set the tall glazed workshops behind the
# terrace. The separate cycle gate is beside the garden, on the right.
left,right,entry,cycle = -11.28,29.83,8.43,26.984
garage=-9.306
red,bordeaux = "8d3942","6c343a"
claytiles = ["b96f52","ca805e","c67658","bc7055","c47958","ba714d"]
wings=[(left,-7.36),(24.769,right)]
windows=[-4.702,-.257,4.188,12.672,17.117,21.562]

def tiles(a,b,y,rows):
    n=max(1,round((b-a)/1.522))
    width=(b-a)/n
    for j in range(rows):
        for k in range(n):
            box(a+(k+.5)*width,y+.371+j*.742,.056,width-.019,.726,.094,rng.choice(claytiles))


def bay(u,w,h,top,d,cols,rows,open_row=-1):
    # Recessed mullions around coloured glazing and occasional open lights.
    box(u,top-h/2,d-.177,w,h,.106,"4e4648")
    frame(u,top-h/2,d-.03,w,h,.062,.141,bordeaux)
    for k in range(cols):
        x=u-w/2+w/cols*(k+.5)
        for j in range(rows):
            col=rng.choice(["576a7a","4d6076","6a7785","728294","526173","758084"])
            yy=top-h/rows*(j+.5)
            if j==open_row and k==2: col="262932"
            box(x,yy,d-.131,w/cols-.041,h/rows-.051,.116,col)
            if (j==open_row and k==2):
                box(x,yy-h/(2*rows)+.091,d+.084,w/cols-.041,.076,.349,"58303a")
        if k:
            box(x-w/(2*cols),top-.5*h,d-.035,.039,h,.091,bordeaux)
    for j in range(1,rows):
        box(u,top-j*h/rows,d-.026,w,.044,.068,bordeaux)


# Street storey with two service gates. The lower window strips turn
# back towards the doors under the cantilever.
for a,b in [(left,garage-1.487),(garage+1.487,entry-2.071),
            (entry+2.071,cycle-1.644),(cycle+1.644,right)]:
    block(a,b,-.654,2.52,-2.682,-.264,"787470")
    block(a,b,-.683,1.08,-.356,.034,"a6a39d")
    n=max(1,round((b-a)/1.488))
    for j in range(n):
        xx=a+(j+.5)*(b-a)/n
        box(xx,.434,.031,(b-a)/n-.017,1.218,.09,rng.choice(["948d89","a29d97","9b9490"]))
for x in [-6.995,-2.479,1.965,14.894,19.339,23.849]:
    box(x,1.786,-.096,1.274,1.586,.322,"a09a97")
for a,b in [(left,garage-1.487),(cycle+1.644,right)]:
    block(a,b,.773,2.638,-.291,.076,"9d9990")
for j,x in enumerate(windows):
    width=3.149 if j in [0,1,4,5] else 4.332
    bay(x,width,1.354,2.403,.026,4 if width>4 else 3,1)
    box(x,1.045,.024,width+.109,.076,.137,red)
    if j in [0,3,5]:
        box(x-.942,1.886,.086,.328,.429,.027,cream)
        box(x-.942,1.951,.105,.293,.154,.039,teal)
save("Tweebronnen_Granite")
for j,x in enumerate(windows):
    glass(x,1.728,.073,3.149 if j in [0,1,4,5] else 4.332,1.354,"918c87")
save("Tweebronnen_ShopGlass")
block(left,right,3.178,5.392,-3.882,-.005,"a26551")
for a,b in [(left,garage-1.499),(garage+1.499,entry-2.116),
            (entry+2.116,cycle-1.762),(cycle+1.762,right)]:
    block(a,b,2.387,3.199,-2.703,-.031,"a66c55")
    tiles(a,b,2.406,1)
tiles(left,right,3.148,3)
for a,b in wings:
    block(a,b,5.311,7.596,-3.711,.006,"976351")
    tiles(a,b,5.374,3)
    box((a+b)*.5,7.612,-.239,b-a,.123,.794,granite)
box(8.705,5.403,-.141,32.161,.142,.524,"746f69")
box(8.702,5.288,-1.509,32.177,.202,2.598,grey)
for j in range(26):
    box(-7.202+j*1.262,5.743,-.186,.042,.685,.057,red)
box(8.709,6.061,-.186,32.274,.053,.066,red)
save("Tweebronnen_Tiles")

# Window rhythm measured between the end pavilions. Two dense bands
# with a pale concrete reveal, continuing up to the coping.
block(left,right,5.078,12.123,-5.911,-3.172,"c1ad9f")
for y in [5.722,8.522,11.882]:
    box(9.275,y,-2.961,41.113,.396,.506,"c0b9a7")
for j in range(10):
    box(-11.086+4.528*j,8.839,-2.913,.364,6.144,.423,"b3ae9f")
for j in range(9):
    u=-8.822+j*4.528
    for k,(h,top) in enumerate([(2.401,8.349),(2.921,11.699)]):
        bay(u,4.193,h,top,-2.836,4,3 if k else 2,1 if (j+k)%3==0 else -1)
        if j==0 or j==8: continue
        if k==0 and j in [2,3,4,6]:
            x=u+1.037
            face([(x-.376,top-.136,-2.727),(x+.371,top-.136,-2.727),
                  (x+.371,top-.855,-2.271),(x-.376,top-.855,-2.271)],"67767e")
block(left,right,12.054,12.983,-6.217,-2.804,"a6765e")
tiles_start=len(vertices)
tiles(left,right,12.093,1)
move(tiles_start,0,0,-2.846)
box(9.275,12.926,-3.018,41.245,.23,.948,"757373")
block(left,right,12.941,13.053,-6.42,-2.991,granite)
for x in [left+.057,right-.142]:
    box(x,6.11,-2.619,.323,13.462,5.493,"a2604b")
    for xh in [4.304,7.729,12.472]:
        box(x,xh,-2.588,.353,.229,5.586,"beb6a5")
save("Tweebronnen_Workshops")
for j in range(9):
    u=-8.822+j*4.528
    for h,top in [(2.401,8.349),(2.921,11.699)]:
        glass(u,top-h/2,-2.777,4.193,h,"92a0a9")
save("Tweebronnen_Screen")


# Four vertical signs alternate the archive and library colours.
for n,x in enumerate([-.743,5.363,11.459,17.565]):
    rod((x,5.411,-.516),(x,9.066,-.516),.033,bordeaux)
    for y in [6.207,8.981]: box(x,y,-.934,.054,.04,.961,bordeaux)
    colour="32797e" if n%2==0 else "b55443"
    box(x,7.595,-.927,.039,2.638,.791,colour)
    for s in [-1,1]:
        k=len(vertices)
        sign("de bib leuven" if n<2 else "stadsarchief leuven",0,0,0,1.492,.12,cream)
        for j in range(k,len(vertices)):
            a,b,c=vertices[j]
            vertices[j]=(x+s*.031,.921-s*c,7.272+a*s)
        for j in range(3):
            box(x+s*.031,8.491-j*.074,-.948,.024,.044,.318-.029*j,cream)
        for j in range(6):
            box(x+s*.032,8.429+.239*sin(j*pi/3),-.932+.247*cos(j*pi/3),.021,.067,.062,white)
save("Tweebronnen_Banners")

# Walk under the concrete canopy to the darker glazed door. A narrow
# standing noticeboard leaves the central approach free.
box(entry,3.124,-.419,6.311,.242,3.894,granite)
box(entry,3.204,1.491,6.35,.248,.187,"8d8a80")
for j in range(9): box(entry+(j-4)*.694,3.201,1.587,.011,.233,.014,lead)
box(entry,2.691,-1.347,4.279,.675,2.398,stone)
box(entry,2.616,-.701,4.258,.479,1.125,trim)
sign("TWEEBRONNEN",entry,2.568,-.128,2.226,.163,cast)
box(entry,.014,-1.091,4.452,.19,2.583,"635f5d")
for j in range(8):
    for k in range(4):
        box(entry+(j-3.5)*.51,.144,-.231-k*.574,.497,.023,.559,
            rng.choice(["746761","706964","777169"]))
for s in [-1,1]:
    box(entry+s*2.15,.423,-1.105,.223,1.283,2.32,grey)
    turned(entry+s*2.247,.01,-.166,[(0,.281),(1.033,.281),(1.091,.315)],"999692",12)
    box(entry+s*2.142,1.716,-1.113,.109,1.326,2.053,"585456")
    box(entry+s*2.058,1.063,-1.113,.112,.088,2.157,red)
    for j in [0,1,2]: box(entry+s*2.048,1.713,-.169-j*.933,.074,1.33,.058,red)
    box(entry+s*1.711,1.323,-2.324,.634,2.945,.361,grey)
    box(entry+s*.676,1.211,-2.311,1.363,2.462,.084,"6f6963")
    frame(entry+s*.676,1.196,-2.248,1.391,2.417,.078,.131,bordeaux)
    for k in range(4):
        box(entry+s*.676,.148+k*.457,-2.23,1.31,.054,.066,red)
    box(entry+s*.064,1.182,-2.118,.047,.639,.054,pewter)
box(entry+1.643,1.221,-2.117,.344,.841,.14,cast)
box(entry+1.643,1.449,-2.038,.311,.322,.051,ivory)
for k in range(3):
    for s in range(-1,2): disc(entry+1.64+s*.063,1.177-.076*k,-2.033,.021,pewter,.057,7)
disc(entry-1.304,1.112,-2.088,.076,"d87053")
disc(entry-1.304,1.112,-2.078,.044,cream)
box(7.116,.842,-.072,.079,1.635,.847,iron)
for s in [-1,1]:
    for j in range(4):
        box(7.116+s*.043,1.339-j*.254,-.1,.015,.031,.638,cream)
        box(7.116+s*.043,1.265-j*.254,-.178,.015,.022,.482,grey)
sign("TWEEBRONNEN",7.164,1.511,-.089,.738,.064,cream,pi/2)
sign("TWEEBRONNEN",7.068,1.511,-.089,.738,.064,cream,-pi/2)
rod((10.926,-.22,.265),(10.926,3.286,.265),.038,grey)
for j in range(7):
    box(10.926,.311+.281*j,.291,.052,.109,.032,"de973f")
box(10.926,2.689,.332,.417,.609,.048,"39699a")
sign("P",10.926,2.693,.363,.224,.426,white)
save("Tweebronnen_Canopy")


# Red two-leaf service door and the separate bicycle opening. Bound
# the service passage with a closed inner gate inside this block.
for x,width,h in [(garage,3.027,3.081),(cycle,3.338,3.149)]:
    frame(x,h/2,-.103,width+.229,h+.319,.139,.574,grey)
    box(x,h+.062,.112,width+.268,.197,.379,stone)
for x in [garage-.731,garage+.731]:
    for j in range(5):
        box(x,.117+.616*j,-.193,1.447,.608,.133,"853743")
disc(garage-.292,1.699,-.097,.199,ruby)
disc(garage-.292,1.699,-.083,.152,"345781")
for a in [.793,-.793]: box(garage-.292,1.698,-.062,.359,.034,.027,ruby,a)
box(garage+.176,1.697,-.111,.402,.163,.074,"292836")
number(entry+2.494,2.526,.117,"4")
for s in [-1,1]:
    box(cycle+s*1.713,1.425,-2.841,.186,3.714,5.619,"907963")
    box(cycle+s*1.618,.342,-2.791,.034,1.311,5.513,"515157")
    box(cycle+s*.836,1.413,-5.529,1.672,3.381,.104,iron)
    for k in range(11):
        box(cycle+s*.832+(k-5)*.136,1.419,-5.434,.099,3.18,.076,"52595b")
    box(cycle+s*.819,1.6,-5.366,1.663,.071,.11,lead)
box(cycle,3.12,-2.828,3.683,.209,5.892,stone)
box(cycle,-.032,-2.79,3.358,.162,5.604,"706a65")
box(cycle-1.583,1.691,-1.273,.048,.722,1.876,"256357")
for j in range(4):box(cycle-1.548,1.915-j*.142,-1.165,.026,.026,1.237-j*.059,cream)
disc(cycle+2.17,1.691,.133,.193,ruby)
disc(cycle+2.17,1.691,.151,.152,white)
sign("2",cycle+2.135,1.691,.164,.084,.144,cast)
sign("m",cycle+2.213,1.728,.164,.059,.044,cast)
sign("50",cycle+2.221,1.656,.164,.076,.057,cast)
for s in [-1,1]:
    y=1.691+.15*s
    face([(cycle+2.131,y,.166),(cycle+2.209,y,.166),(cycle+2.17,y-.045*s,.166)],cast)
box(cycle+2.17,1.389,.136,.404,.173,.027,"325a7d")
sign("UITGEZONDERD",cycle+2.17,1.422,.158,.332,.038,cream)
sign("LADEN EN LOSSEN",cycle+2.17,1.353,.158,.339,.035,cream)
for s in [-1,1]:
    box(29.347,.498,.509+s*.143,.481,.773,.043,cast)
    box(29.347,.891,.509,.492,.061,.346,iron)
    for j in range(4):box(29.347,.712-j*.127,.513+s*.172,.341-j*.022,.028,.017,grey)
save("Tweebronnen_Gates")
export("Tweebronnen")
