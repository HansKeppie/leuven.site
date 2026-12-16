"""Pharmanema, Albert Woutersstraat 9.
Run blender -b --factory-startup --python cities/leuven/bake/pharmanema.py
"""
from math import ceil, cos, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, vertices

rng = Random(223)
coal, iron, lead = "1b1b20", "343844", "53515a"
cream, white, zinc = "eae2d7", "fcf7ed", "a7a9ac"
teal = "387875"
granite = "797274"
umber = "633d2c"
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


def pipe(x, top, d):
    rod((x,-.531,d),(x,top,d),.047,zinc,10)
    for y in [.382,2.964,4.358,6.519]:
        if y < top:
            rod((x,y,d),(x,y+.065,d),.055,granite,10)




# Both upper balconies occupy the northern bay. The two rows of
# apartment windows continue beyond the shop and above the garage.
left,right,end=-5.06,6.4,2.126
brick,lintel,slip="917060","966f56","9c7058"
slate,blue="6e717e","888d9d"
silver,chrome="ced5d3","b2bcbf"
green,fern,leaf="197448","66a173","a2c859"
block(left,right,-.863,8.94,-12.32,-5.18,brick)
block(left,left+.172,-.719,8.94,-5.18,-.086,brick)
block(right-.17,right,-.72,8.94,-5.18,-.033,brick)
block(end,right,-.715,2.615,-5.2,-1.369,brick)
block(left,right,2.582,8.94,-5.2,-1.311,brick)
block(left,left+.355,2.595,8.94,-1.32,-.021,brick)
block(-1.688,right,3.349,8.94,-1.33,-.011,brick)
block(left,right,8.531,8.94,-1.33,-.011,brick)
for k in range(9):
    c=brick if k%2 else slip
    box(-1.745,3.682+k*.568,-.092,.056,.073,.102,c)
save("Pharmanema_Brick")
block(-5.323,6.649,8.89,9.092,-12.61,.337,"818780")
block(-5.375,6.707,8.932,9.041,-.183,.391,"b0b7af")
block(-5.318,6.669,9.092,9.136,-12.643,-.016,"646568")
box(2.283,9.201,-6.56,.636,.585,.543,"816453")
box(2.283,9.534,-6.56,.72,.093,.613,lead)
pipe(left-.06,8.954,-.052)
pipe(right+.052,8.91,-.071)
save("Pharmanema_Roof")
for level in [4.646,7.378]:
    for x in [-.288,3.816]:
        pane(x,level,-.003,2.481,1.391,1,silver,"667988")
        box(x-.581,level,.131,.066,1.334,.083,silver)
        box(x-.913,level,.135,.582,1.217,.024,"858f93")
        for j in range(33):
            box(x-1.176+j*.0164,level,.151,.009,1.211,.019,"9a9d9c")
        for i in range(24):
            box(x-1.202+i*.105,level+.817,.01,.095,.193,.054,
                rng.choice([brick,slip,lintel]))
        box(x,level+.703,.043,2.558,.028,.039,umber)
        if level>5 or x>0:
            for j in range(17):
                box(x+.163+j*.052,level,.13,.048,1.231,.032,
                    "b6c0c2" if j%2 else "b6b9b8")
    pane(-3.064,level-.294,-1.291,2.357,2.102,2,silver,"647781")
    for j in range(10):
        box(-3.443+j*.084,level-.295,-1.165,.079,1.996,.034,"b8b2ae")
save("Pharmanema_Joinery")
for level in [3.011,5.968]:
    box(-3.212,level,-.354,3.047,.182,1.977,"ad8e7c")
    box(-3.212,level-.087,.595,3.118,.046,.069,"756457")
    for y in [level+.203,level+1.013]:
        box(-3.212,y,.567,3.041,.039,.042,silver)
        for x in (-4.685,-1.744):
            box(x,y,.228,.039,.04,.711,chrome)
    for j in range(23):
        x=-4.674+j*.133
        t=.038 if j%11==0 else .024
        box(x,level+.534,.566,t,.969,t,chrome)
    for j in range(1,6):
        for x in (-4.683,-1.744):
            box(x,level+.535,.557-j*.108,.028,.94,.026,silver)
save("Pharmanema_Balconies")

# Fascia, counter and display. The outer wall includes a rectangular
# white door control on the right, distinct from the residents' door.
for a,b in [(left,-4.346),(-2.482,-2.208),(1.758,end)]:
    block(a,b,-.759,2.678,-.489,.083,blue)
    for y in [1.124,2.436]:
        box((a+b)/2,y,.084,b-a,.013,.012,slate)
block(left,right,2.603,3.411,-.669,.091,"edece7")
box(.671,2.632,.109,11.46,.079,.077,silver)
for a,b in [(-1.66,-1.076),(3.811,6.287)]:
    box((a+b)/2,2.878,.116,b-a,.033,.03,"60ab7d")
for j,c in enumerate("APOTHEEK"):
    sign(c,-.755+.605*j,3.024,.128,.369,.376,"4b9e65")
number(1.961,1.596,.102,"9")
box(1.929,1.264,.098,.192,.305,.078,chrome)
for j in range(4):
    box(1.938,1.288+j*.026,.141,.129,.012,.018,iron)
disc(1.946,1.176,.148,.037,lead,.026)
box(1.933,.82,.104,.121,.437,.048,slate)
save("Pharmanema_Fascia")

block(left+.046,end,-.613,.031,-5.184,-.024,"5a5455")
block(left+.046,end,2.542,2.681,-5.201,-.033,"d9d7c8")
for k in range(6):
    box(-4.4+k*1.099,2.521,-1.139,.471,.059,.414,white)
for x in [left+.26,end-.154]:
    box(x,1.289,-2.887,.147,2.602,4.657,cream)
for a,b in [(-4.346,-2.482),(-2.208,1.758)]:
    box((a+b)/2,.051,-.032,b-a,.137,.174,chrome)
    box((a+b)/2,2.441,-.017,b-a,.215,.146,chrome)
    frame((a+b)/2,1.319,-.036,b-a,2.517,.056,.113,"d7dee0")
for x in [-1.365,-.836,.524,1.471]:
    box(x,1.196,-.066,.028,2.357,.037,chrome)
box(-.159,2.427,.069,.256,.068,.064,coal)
for y in [1.016,1.142]:
    box(-.161,y,-.041,2.328,.022,.028,silver)
# Hours panel and counter-height frosting on the fixed pane.
box(1.293,1.314,-.011,.318,1.209,.027,"e1e2d9")
for j in range(9):
    box(1.269,1.663-j*.046,.009,.202-.034*(j%3),.015,.009,"5e7077")
box(-3.432,1.356,-.061,1.675,.638,.014,"e4e6d9")
box(-3.598,.724,-.056,.516,1.229,.025,silver)
for j in range(7):
    disc(-3.757+j*.051,1.143+j*.079,-.023,.053,fern,.014,9)
save("Pharmanema_Door")
for x,w in [(-3.414,1.864),(-1.531,1.354),(-.164,1.397),(1.14,1.277)]:
    glass(x,1.255,-.089,w,2.419,"8fa9ba")
save("Pharmanema_ShopGlass")
sign("Apotheek",.496,2.304,.014,.491,.084,white)
sign("Pharmanema",-.051,2.149,.018,1.741,.179,white)
disc(-1.081,2.161,.013,.132,green,.026,24)
for w,h in [(.053,.169),(.169,.053)]:
    box(-1.075,2.16,.037,w,h,.023,white)
oval(-1.017,2.214,.063,.071,.047,.012,leaf,9)
save("Pharmanema_Led")

# The operator's interior photograph shows light oak, pale shelving
# and a dark tiled floor. Package colours stand in for individual labels.
box(.621,.522,-2.91,1.712,.924,.941,"bfab90")
box(.621,1.018,-2.91,1.827,.045,1.016,iron)
box(.929,1.222,-2.843,.532,.332,.093,lead)
box(-.178,.374,-.779,1.272,.613,.414,"545456")
box(-.178,.649,-.779,1.298,.087,.434,chrome)
for j in range(5):
    box(-3.865+j*1.158,1.317,-4.985,1.092,2.346,.269,"c2c0b9")
for xc,depth,w,rows,count in [(-3.398,-1.044,1.625,4,8),(-1.829,-.529,.654,6,6),
                             (-.216,-.957,1.243,3,7),(.857,-4.672,1.57,6,10)]:
    y0=.214 if xc< -1.6 else .801 if depth> -2 else .241
    for s in [-1,1]:
        box(xc+s*w/2,y0+.14*rows,depth,.046,.31*rows,.398,cream)
    for j in range(rows):
        y=y0+.285*j
        box(xc,y,depth,w,.039,.387,"e8e5de")
        hue=rng.choice([teal,fern,"5972a3","e2a04b","a95576",silver])
        for i in range(count):
            x=xc+w*((i+.5)/count-.5)
            h=rng.uniform(.128,.233)
            box(x,y+h/2,depth+.024,w/count*.861,h,.16,rng.choice([cream,white,"e8e8ec"]))
            box(x,y+h*.747,depth+.11,w/count*.873,.044,.014,hue)
box(.594,1.041,-.446,.533,1.712,.038,"d4c7a6")
box(.594,.426,-.421,.533,.487,.024,leaf)
for j in range(5):
    oval(.581+.101*sin(j),.876+j*.159,-.414,.102,.127,.039,fern,6)
save("Pharmanema_Shelves")

# Recessed residential entry with wall box, black roller door and
# folding chair. The timber edging follows the rising garden steps.
block(end,6.394,2.38,2.605,-1.479,.089,slate)
block(end,2.179,.053,2.61,-1.413,.068,blue)
block(6.217,6.399,.047,2.61,-1.413,.056,blue)
block(end,6.3,.014,2.392,-1.437,-1.379,slate)
frame(2.701,1.291,-1.303,.889,2.215,.077,.142,iron)
box(2.704,1.279,-1.334,.756,2.162,.11,"545761")
box(2.83,1.283,-1.241,.347,.441,.16,"aaaaa4")
box(2.826,1.401,-1.154,.248,.041,.039,coal)
box(2.375,1.174,-1.221,.041,.24,.086,chrome)
box(2.706,2.085,-1.229,.617,.426,.062,"495c67")
frame(4.366,1.27,-1.329,2.48,2.204,.091,.133,slate)
for j in range(8):
    box(4.366,.318+j*.267,-1.369,2.286,.267,.081,"29292f")
    box(4.366,.209+j*.267,-1.314,2.286,.027,.02,"363740")
box(4.366,.153,-1.264,2.329,.039,.037,lead)
save("Pharmanema_Garage")
frameStart=len(vertices)
for s in (-1,1):
    for t in (-1,1):
        rod((s*.219,.124,t*.271),(s*.219,.602,-t*.229),.023,chrome)
    rod((s*.219,.578,-.193),(s*.219,1.011,-.286),.027,chrome)
rod((-.195,.992,-.279),(.195,.992,-.279),.029,chrome)
box(0,.587,0,.427,.054,.442,cream)
for j in range(5):
    box(0,.706+j*.057,-.226-j*.016,.407,.049,.043,silver)
move(frameStart,5.947,0,.01,-.836)
save("Pharmanema_Chair")
for j in range(9):
    d=-.173-.331*j
    block(7.434,8.589,-.053,.325+.176*j,d-.333,d+.003,"a19784")
    box(8.012,.319+.176*j,d,.981,.037,.036,"b2aaa0")
for a,b in [(6.338,7.491),(8.565,9.643)]:
    for j in range(9):
        x=a+(b-a)*j/9
        box(x,.377,.128,(b-a)*.107,.608,.134,rng.choice(["786457","877162","685951"]))
    box((a+b)/2,.661,.119,b-a,.044,.189,"7b6e61")
    block(a,b,.016,1.014,-3.18,.027,"584e45")
save("Pharmanema_Steps")

# Roadside cross on a white pole, extending parallel to the street
# normal so its two bright faces are visible on both approaches.
pole,base=9.18,3.998
rod((pole,.152,base),(pole,4.343,base),.068,white,12)
box(pole,4.054,base+.43,.144,.247,1.13,silver)
box(pole,4.054,base+.944,.173,1.117,.399,"11462d")
box(pole,4.054,base+.944,.174,.391,1.106,"11462d")
for j in (-1,1):
    x=pole+j*.091
    for h,w in ((.991,.285),(.287,.976)):
        box(x,4.054,base+.944,.011,h,w,"28ad5b")
        box(x+j*.012,4.054,base+.944,.014,h-.064,w-.069,"185634")
save("Pharmanema_Cross")
for j in (-1,1):
    for h,w in ((.858,.113),(.113,.858)):
        box(pole+j*.12,4.054,base+.944,.017,h,w,"7def95")
save("Pharmanema_Cross_Led")

# Yard falls towards the kerb, and rises more steeply by the hedge.
def level(x,d):
    basic=.0036+.0072*x-.0034*d
    side=.024+.039*x-.0185*d-.108
    return max(basic,side,.0009+.087*(x-7.98)+.139-.0034*d)


def paving(a,b,d,e,c,bias):
    nx,nz=ceil((b-a)/.467),ceil((e-d)/.674)
    for i in range(nx):
        for j in range(nz):
            points=[]
            for u,v in [(0,0),(0,1),(1,1),(1,0)]:
                x=a+(b-a)*(i+u)/nx
                z=d+(e-d)*(j+v)/nz
                points.append((x,level(x,z)+bias,z))
            add(points,[(0,1,2),(2,3,0)],c)


paving(-5.141,9.128,-.123,4.214,"807774",.034)
paving(2.126,6.412,-1.429,-.119,"8d8680",.038)
save("Pharmanema_Forecourt")
paving(-6.811,9.044,4.221,6.452,"b3aead",.038)
for j in range(7):
    d=4.235+j*.361
    for x,z in [(-6.81,2.65),(2.65,7.31),(7.31,9.05)]:
        rod((x,level(x,d)+.039,d),(z,level(z,d)+.039,d),.009,"928e8b",5)
for u,v in [(5.451,2.311),(4.084,3.618)]:
    box(u,level(u,v)+.041,v,.481,.019,.502,iron)
    for i in range(10):
        box(u-.194+i*.043,level(u,v)+.059,v,.024,.021,.411,"797478")
save("Pharmanema_Footway")

# The summer vine covers the edge of the opening. The hedge line
# keeps the pavement passable all the way to number 11.
for i in range(10):
    t=i/9
    box(9.335+t*3.257,level(9.335+t*3.257,4)+.428,3.892+t*1.026,
        .498,.893,.756,rng.choice(["4c6126","596d27","63753a"]))
    box(8.944+.391*t,.578,.163+3.729*t,.699,.831,.501,rng.choice(["576724","465921","526832"]))
for x in [6.943,9.123]:
    box(x,.911,-1.514,1.096,.738,3.242,"687536")
for j in range(3):
    oval(8.06,1.711+.349*j,-3.11,.913,.598,.871,rng.choice(["4b6629","546c2b","415624"]),9)
for a,b in [(-5.246,1.913),(-5.246,1.024),(-5.246,.173),(-6.21,1.912),(-6.863,1.912)]:
    box(a,.264,b,.597 if b<1.6 else 1.116,.731,1.04 if b<1.6 else .418,"7a6f5f")
    oval(a,1.146,b,.657,.986,.619,"5c772c",8)
# Round the exposed hedge corners with small leaf clusters.
colours=["5a7334","597a29","537238","768848","6f843e","48662e"]
for i in range(40):
    t=i/39
    for x,d in [(8.944+.391*t,.163+3.729*t),(9.335+t*3.257,3.892+t*1.026)]:
        side=rng.choice([-1,1])
        y=.915 if x<9.335 else level(x,d)+.809
        oval(x+.263*side,y+rng.uniform(-.041,.051),d,.214,.172,.213,rng.choice(colours),5)
        oval(x-.127*side,y-.217,d+.294,.232,.311,.237,rng.choice(colours),5)
for i in range(31):
    t=i/30
    oval(-7.04+1.879*t,1.71+sin(t*3)*.51,1.792+rng.uniform(-.154,.271),.481,.442,.413,
         rng.choice(colours),6)
# The tree behind the pole grows out of the steps' right planter.
base=(9.126,.297,.098)
rod(base,(9.381,7.907,.009),.161,"785f4a",8)
for i in range(20):
    y=2.216+i*.281
    t=i*pi*.718
    length=1.768-.067*i
    x,d=9.271+length*sin(t),length*cos(t)
    end=(x,y+1.407,d)
    rod((9.126+.031*y,y,.024),end,.048,"675549",5)
    for k in range(5):
        h=y+.781+.152*k
        u=x+.396*sin(t+pi*.851*k)
        v=d+.473*cos(t+pi*.851*k)
        rod((9.35+(x-9.35)*.664,y+.948,d*.664),(u,h+.108,v),.028,"604e42",5)
        oval(u,h+.194,v,.574,.547,.579,rng.choice(colours),5)
save("Pharmanema_Topiary")
for j in range(7):
    x=2.17+j*.681
    oval(x,2.531,.229,.554,.207,.226,"456128",8)
for i in range(42):
    x=2.053+4.614*i/41
    y=2.671-.036*cos(i*.391)
    depth=.427+.144*sin(i*.36)
    drop=.288+.354*rng.random()+(1.376 if x>6.233 else 0)
    n=ceil(drop/.132)
    for k in range(n):
        xx=x+rng.uniform(-.061,.061)
        yy=y-.122*k+rng.uniform(-.059,.063)
        d=depth+.159*rng.random()
        r=rng.uniform(.076,.147)
        hue=rng.choice(["54752b","55762b","5e7527","72913e","8e9949","819256","416026"])
        add([(xx-r,yy,d),(xx-r*.42,yy+r*.738,d+.031),(xx,yy+r*.416,d+.016),
             (xx+r*.61,yy+r*.797,d-.016),(xx+r,yy,d),(xx,yy-r*1.35,d+.047),
             (xx,yy,d+.076)],[(0,1,6),(1,2,6),(2,3,6),(3,4,6),(4,5,6),(5,0,6)],hue)
save("Pharmanema_Privet")
export("Pharmanema")
