"""Bandagisterie, Vlinderlaan 18.
Run blender -b --factory-startup --python cities/leuven/bake/bandagisterie.py
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, save, sign, vertices

rng = Random(221)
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




# The 16 m frontage contains five bays. A gable projects over the
# recessed shop entrance. The two outer windows each hold one poster.
left,right,door=-8.73,7.27,-3.624
a,b=-4.568,-2.68
brick,grey,metal="a6897b","ada8a7","958f8e"
tile,red,trim="997e70","7c4641","723e38"
sill,blue,black="b1ada7","7b94a0","252326"
outer=(-6.536,4.262)
eave=6.308
ridge=9.413
block(left,right,-.638,eave,-9.04,-3.836,brick)
block(left,left+.324,-.438,eave,-3.85,-.016,brick)
block(right-.422,right,-.461,eave,-3.85,-.004,brick)
block(left,right,3.456,eave,-3.844,-.008,brick)
block(left,a,.417,3.457,-3.836,-.048,brick)
block(b,-1.685,.452,3.497,-3.838,-.064,brick)
block(.364,right,.421,3.483,-3.841,-.042,brick)
block(a,b,.413,3.451,-3.846,-3.694,brick)
for x in [a-.153,b+.153]:
    box(x,1.976,-.567,.302,3.013,1.146,brick)
for u,v in [(left,-7.568),(-5.511,a),(b,-1.681),(.36,1.361),(2.291,3.254),(5.273,right)]:
    block(u,v,.404,3.521,-.316,.015,brick)
    if v!=a and u!=b:
        x=(u+v)*.5
        for j in range(6):
            box(x,1.342+j*.284,.015,min(v-u-.066,.216),.062,.019,
                rng.choice(["956d5d","966b58","957463"]))
block(-1.719,.393,.491,1.07,-.187,.041,brick)
for x in outer:
    for i in range(18):
        box(x-.942+i*.111,.879,.018,.104,.324,.084,rng.choice([brick,"8c7564","957463"]))
for s in (-1,1):
    x=left if s==-1 else right
    face([(x,eave,-4.52+4.52*s),(x,eave,-4.52-4.52*s),(x,ridge,-4.52)],brick)


# First floor, upper gable and tiles. End walls remain blind except
# for a small high light and the service unit beside the hedge.
block(-5.558,-1.69,3.896,eave,-.327,.469,brick)
face([(-5.558,eave,.469),(-1.69,eave,.469),(door,8.845,.469)],brick)
save("Bandagisterie_Diagonal")
for x,w in [(-6.481,1.994),(-.662,2.025),(1.751,.87),(4.221,2.039)]:
    pane(x,5.324,.008,w,1.379,2 if w>1 else 1,trim,blue)
pane(door,5.548,.471,1.379,1.121,1,trim,blue)
for x in (left+.829,right-.835):
    box(x,4.908,.016,.028,2.716,.044,"876857")
save("Bandagisterie_Gable")

for s in [-1,1]:
    z=-4.52+s*4.876
    face([(left-.211,6.225,z),(right+.211,6.225,z),(right+.211,ridge,-4.52),
          (left-.211,ridge,-4.52)],tile)
    for j in range(15):
        t=j/15
        h=6.235+t*(ridge-6.225)
        d=z+(-4.52-z)*t
        rod((left-.224,h,d),(right+.224,h,d),.023,"806b5e",5)
    x=door+s*2.016
    face([(x,6.242,.677),(x,6.242,-.468),(door,8.897,-4.233),(door,8.897,.677)],tile)
    rod((x,6.231,.682),(door,8.897,.682),.086,"d6d3cf",6)
    x=left if s<0 else right
    for side in (-1,1):
        rod((x+.167*s,6.235,-4.52+side*4.866),(x+.167*s,ridge,-4.52),.088,grey,6)
rod((left-.24,ridge,-4.52),(right+.24,ridge,-4.52),.083,grey,7)
rod((door,8.893,-4.233),(door,8.893,.725),.091,grey,7)
save("Bandagisterie_DiagonalTile")

for u,v in [(left-.3,-5.585),(-1.664,right+.307)]:
    block(u,v,5.919,6.278,-.158,.547,grey)
    box((u+v)/2,6.274,.557,v-u,.047,.061,"d1cbc3")
box(-.73,6.09,-9.207,16.55,.29,.357,grey)
for u in [left+.096,right-.086]:
    pipe(u,6.183,.074)
for x in (left-.019,right+.026):
    box(x,6.945,-4.487,.051,.837,.756,red)
    box(x,6.945,-4.487,.061,.738,.668,"4f6269")
    box(x,3.274,-1.973,.483,1.067,1.024,"d8d6cb")
    for j in range(13):
        box(x,2.862+j*.061,-1.974,.499,.026,.909,"807e7b")
def rooflevel(d):
    return 6.29+(.356-d)*(ridge-6.225)/4.876
for x,w,c,h in [(.127,.979,lead,.051),(.127,.838,"c5d4de",.077)]:
    p,q=-2.285,-1.281
    if w<.91:
        p+=.06
        q-=.06
    face([(x-w/2,rooflevel(q)+h,q),(x+w/2,rooflevel(q)+h,q),
          (x+w/2,rooflevel(p)+h,p),(x-w/2,rooflevel(p)+h,p)],c)
save("Bandagisterie_Roof")

# Continuous concrete band below the corbelled brickwork.
for u,v in [(left,a),(b,right)]:
    block(u+.008,v-.008,.367,.722,-.162,.095,sill)
block(-7.614,6.311,2.964,3.456,-.181,.123,"d6d1cb")
for x in [-5.289,-3.609,-1.662,.292,2.29,4.244]:
    box(x,3.239,.121,.023,.447,.014,"9b928d")
block(-5.596,-1.651,3.409,3.953,-1.36,.511,"c5bdb4")
block(-5.674,-1.62,3.826,3.973,.463,.635,"d9d4cd")
box(door,3.521,.554,.061,.398,.036,"857e75")
box(door,3.319,-.485,.848,.049,.186,white)
for x in [-6.536,-.66,4.262]:
    box(x,2.929,.011,2.095,.174,.19,red)
    box(x,2.797,.053,2.069,.037,.124,"a15a4f")
    box(x,1.065,.085,2.078,.047,.149,grey)
    frame(x,1.96,.008,2.036,1.935,.063,.151,trim)
save("Bandagisterie_Fascia")

# Walk under the gable up to the shop door. The pale door to its
# right is in the plane of the brickwork, with its own transom.
block(a,b,2.978,3.472,-1.342,.026,grey)
block(a,b,.334,.487,-1.318,.032,"786b63")
block(a,b,.487,2.985,-3.597,-3.492,"918379")
block(a,b,.321,.482,-3.605,-1.23,"68615f")
block(a,b,2.906,3.068,-3.598,-1.26,"a39c96")
for x in [a+.069,b-.069]:
    box(x,1.719,-2.253,.138,2.473,2.228,"b8b2a1")
for i in range(4):
    y=1.125+.327*i
    box(door+.211,y,-3.278,1.103,.026,.419,"e5ded2")
    for j in range(5):
        c=["9a7660","6c7d80","998e7c","836a63","887767"][j]
        box(door-.197+.193*j,y+.127,-3.242,.171,.221,.208,c)
for y in [2.231,2.234]:
    box(door-.061,y,-.983,.029 if y>2.232 else .126,.146 if y>2.232 else .028,.009,white)
box(door+.038,1.876,-.989,.526,.296,.009,"c6c5ba")
for i in range(4):
    box(door+.036,1.922-i*.04,-.982,.251+.098*(i%2),.019,.008,lead)
frame(door,1.753,-1.144,1.848,2.477,.076,.133,trim)
frame(door+.149,1.755,-1.071,1.296,2.424,.099,.085,"804948")
box(door+.149,2.452,-1.004,1.293,.082,.107,trim)
box(door-.714,1.744,-1.116,.201,2.218,.04,blue)
box(door+.119,.814,-1.088,1.137,.342,.067,"94857c")
for y in [1.223,1.728]:
    rod((door+.578,y,-1.074),(door+.578,y,-.883),.021,metal)
rod((door+.578,1.166,-.892),(door+.578,1.773,-.892),.035,"c1b6a3")
box(a+.148,1.634,-1.014,.141,.205,.117,"a5a198")
box(a+.148,1.637,-.946,.069,.074,.039,iron)
box(b+.102,1.931,.052,.143,.153,.083,grey)
number(b+.108,1.921,.103,"18")
box(1.828,1.699,-.019,1.063,2.565,.119,"d4d0d2")
box(1.831,1.621,.045,.597,1.047,.042,"b7b2b4")
frame(1.822,2.59,.046,.928,.821,.078,.099,red)
box(1.814,2.582,.063,.817,.694,.041,"586468")
save("Bandagisterie_Door")

# Centre display. Simple mannequins, orthoses and a small shoe shelf.
block(-1.69,.374,.469,1.043,-3.899,-.033,"9a8680")
block(-1.688,.344,2.893,3.519,-3.845,-.034,grey)
box(-.682,1.928,-3.669,2.032,2.874,.098,"cec7b6")
for i in range(3):
    y=1.179+i*.463
    box(-1.345,y,-.754,.504,.034,.447,white)
    for k in range(2):
        x=-1.482+.164*k
        oval(x,y+.094,-.775,.088,.083,.167,["eae3da","5a4b41"][k],7)
        oval(x,y+.086,-.614,.087,.063,.121,["eae3da","5a4b41"][k],7)
box(-.301,1.29,-.628,1.039,.419,.519,cream)
for x,s in [(-.581,-1),(-.193,1)]:
    rod((x-.063*s,2.245,-.642),(x,1.927,-.694),.106,"dec6b6",10)
    rod((x,1.953,-.694),(x+.028*s,1.562,-.751),.083,cream,10)
    oval(x,1.809,-.707,.101,.153,.097,"b3a091",7)
    oval(x+.028*s,1.573,-.649,.082,.073,.164,"a19086",8)
    for y in [1.761,1.872,2.012]:
        oval(x,y,-.691,.117,.043,.114,"58626f",8)
for x in [-1.242,-.627,-.104]:
    box(x,2.801,-.91,.198,.033,.466,white)
save("Bandagisterie_Display")
glass(-.662,1.963,.035,1.968,1.901,blue)
glass(door+.151,1.846,-1.017,1.196,2.187,blue)
save("Bandagisterie_ShopGlass")

# The two dark bands read BANDAGISTERIE LEUVEN. Hand and stocking
# motifs are original, simplified silhouettes. Fine print is abstracted.
for i,x in enumerate(outer):
    box(x,1.955,.041,1.931,1.759,.044,"e3e1e3")
    box(x,2.626,.068,1.937,.397,.033,"2c3b42")
    sign("BANDAGISTERIE",x,2.674,.097,1.864,.158,white)
    sign("L E U V E N",x,2.505,.094,.712,.078,white)
    for y in [1.163,2.403]:
        box(x,y,.069,1.936,.028,.021,"ac8079")
    side=1-i*2
    for j in range(10):
        w=rng.uniform(.36,.618)
        box(x+side*(.183+w*.5),2.006-j*.079,.077,w,.028,.018,"787477")
    for j,word in enumerate([("MEDISCHE","COMPRESSIE"),("KLASSIEKE","ORTHOPEDIE")][i]):
        sign(word,x+.501*side,2.267-j*.099,.086,.694,.071,"494b53")
x=outer[0]-.36
oval(x,1.712,.082,.249,.293,.029,"796b6b",10)
box(x-.117,1.418,.077,.359,.396,.028,"7e7378",-.414)
for dx,y,w,l,t in [(-.197,2.065,.153,.541,.04),(.092,2.031,.127,.308,-.668),
                    (.274,1.907,.127,.341,-1.088),(.312,1.747,.106,.291,-1.666),
                    (.266,1.625,.098,.279,-1.961)]:
    box(x+dx,y,.098,w,l,.023,"9b847a",t)
for j in range(4):
    box(x-.071,1.471+.069*j,.124,.416,.061,.021,"616b79",-.418)
x=outer[1]+.446
for s in [-1,1]:
    knee=x+.166*s
    box(knee+.119,2.111,.087,.184,.517,.028,"594d54",-.51)
    box(knee-.036,1.648,.091,.138,.509,.027,"393d46",-.179)
    box(knee-.162,1.359,.094,.284,.096,.031,"5f5c5b",-.021)
    for k in range(4):
        box(knee+.013*k,1.793+.053*k,.114,.189,.029,.019,"90949c",-.153)
save("Bandagisterie_Posters")

# The threshold is raised by three broad steps. On the right the
# sloping, marked parking surface runs up to the same level.
top,ledge,toe=.482,2.329,7.352
start,stop=-6.397,-2.248
block(left,right,-.314,top,-.088,ledge,"b5aa98")
for i in range(3):
    d=ledge+.354*i
    y=top-.153*i
    block(start,stop,-.311,y,d-.036,d+.058,"8b8679")
    box((start+stop)/2,y,d+.029,stop-start,.027,.059,"ded6c9")
    if i<2:
        block(start,stop,-.251,y-.153,d+.05,d+.356,"b4a992")
block(left,start,-.294,.529,ledge-.171,ledge+.084,"847e75")
block(start-.127,start+.074,-.271,.521,ledge-.02,ledge+1.164,"76716d")
box(start-.036,.528,ledge+.571,.215,.043,1.22,"aba8a0")
box(-7.317,.223,ledge+.087,.496,.193,.038,cream)
for j in range(10):
    for i in range(16):
        x=left+i+.5
        d=.128+j*.228
        y=top+.004
        box(x,y,d,1,.008,.221,rng.choice(["b4ab99","bcb19e","c0b7a3","bcaf9a"]))
save("Bandagisterie_Steps")


def ground(u,d):
    return .0169*u+.02829*(d-1)


def grade(u,d):
    if d<ledge:
        return top
    if d>toe:
        t=(d-toe)/(7.72-toe)
        return (.21+.017*u)*(1-t)+(ground(u,d)+.019)*t
    return top+(.21+.017*u-top)*(d-ledge)/(toe-ledge)


def panel(a,b,c,d,fn,col,h=0):
    face([(x,fn(x,z)+h,z) for x,z in (a,b,c,d)],col)


def quad(p,q,d,e,fn,col,h=0):
    panel((p,e),(q,e),(q,d),(p,d),fn,col,h)


for i in range(29):
    d=ledge+(toe-ledge)*i/29
    e=ledge+(toe-ledge)*(i+1)/29
    for j in range(8):
        u=stop+(right-stop)*j/8
        v=stop+(right-stop)*(j+1)/8
        quad(u,v,d,e,grade,rng.choice(["ac8982","a98581","ad8882","ac8781"]))
    for u in (-2.179,.191,2.561,4.931,7.201):
        quad(u-.038,u+.038,d,e,grade,"ede6d7",.006)
quad(stop,right,toe,7.72,grade,"a6877a")
for j in range(3):
    d=ledge+j*.354
    face([(stop,ground(stop,d),d),(stop,ground(stop,d+.354),d+.354),
          (stop,grade(stop,d+.354),d+.354),(stop,grade(stop,d),d)],grey)
face([(stop,ground(stop,ledge+1.062),ledge+1.062),(stop,ground(stop,toe),toe),
      (stop,grade(stop,toe),toe),(stop,grade(stop,ledge+1.062),ledge+1.062)],grey)
save("Bandagisterie_Forecourt")
quad(-11.337,stop,ledge,7.719,ground,"aea392",.027)
for j in range(24):
    z=ledge+.216*j
    quad(-11.337,stop,z,z+.016,ground,"998e82",.031)
quad(-12.613,11.284,7.719,8.981,ground,"c2bdb2",.025)
for j in range(7):
    z=7.733+j*.177
    quad(-12.613,11.284,z,z+.011,ground,"a9a49a",.031)
save("Bandagisterie_Footway")

# Shrubs flank the driveway. Keep the top and bottom of the steps clear.
block(7.21,7.54,-.185,.733,-1.617,6.17,"766b62")
block(7.21,10.007,.131,.793,5.977,6.306,"877c68")
save("Bandagisterie_Wall")
for k in range(48):
    u=7.52+2.231*rng.random()
    v=5.94-7.64*rng.random()
    b=1.106+(6-v)*.099
    oval(u,b,v,.539,.785,.556,rng.choice(["527233","49632a","52652c","616f30"]),6)
for k in range(22):
    u=7.476+rng.random()*2.309
    v=6.028-rng.random()*.319
    oval(u,1.04,v,.317,.451,.297,rng.choice(["5d7430","627e36","676f2b"]),5)
for u,v in [(8.977,-.317),(-10.253,-.824)]:
    rod((u,-.157,v),(u,3.319,v),.099,umber)
    for k in range(22):
        t=k*.71
        p=u+1.41*sin(t)
        d=v+1.546*cos(t)
        h=2.664+k*.095
        rod((u,1.419+h*.363,v),(p,h,d),.043,"614936",5)
        oval(p,h,d,.921,1.051,.912,rng.choice(["405821","697533","597233","4a602a"]),6)
save("Bandagisterie_Topiary")
export("Bandagisterie")
