"""Rumba and Pop Club, Kiekenstraat 6, with the poster board to the west.
blender -b --factory-startup --python cities/leuven/bake/rumba.py
"""
from math import atan2, cos, sin, hypot, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right, cap = -3.59, 3.58, 13.223
chalk, ivory, white = "b9c1c8", "e0d9ce", "f9f9ee"
matte, steel, jamb = "3d3c41", "17181f", "57565d"
metal, edge, satin = "726963", "99918b", "bab0a6"
shadow, face = "13141b", "424247"
rainbow = ("ac574c","446292","52764f","bc8738","944d71")


def slab(a,b,base,top,z,thick,c):
    box((a+b)/2,(base+top)/2,z,b-a,top-base,thick,c)


def grade(x):
    return .03907*x-.0124


# Charcoal render under the stepped coping. Leave five dark openings
# below the roof. The neighbouring red brick is a little higher.
slab(left,right,3.54,cap,.023,.34,"474951")
for h,z,d,c in [(cap-.164,.188,.149,jamb),(cap-.059,.204,.169,steel),(cap+.004,.161,.285,metal)]:
    slab(left-.013,right+.012,h-.037,h+.037,z,d,c)
for i in range(-2,3):
    x=1.392*i
    box(x,11.774,.206,.92,.851,.046,steel)
    box(x,11.365,.254,.974,.066,.148,edge)
    for t in [-.5,.5]:
        box(x+.823*t,11.774,.248,.041,.818,.071,jamb)
        box(x,11.774+t*.764,.248,.839,.041,.071,jamb)
    for y in (11.501,11.806):
        box(x,y,.23,.772,.023,.042,matte)
save("Rumba_Face")
for i in range(-2,3):
    box(1.392*i,11.766,.231,.773,.713,.008,"252634")
save("Rumba_Glass")

# Three separate recessed doors. The first is a service door with
# a letter slot, the other two have metal pulls and narrow vision panels.
doors=[(-2.46,.994),(-1.27,1.034),(2.38,1.216)]
slab(left,right,-.624,3.881,.037,.13,shadow)
a=left
for i,(x,w) in enumerate(doors):
    y=grade(x)
    b=x-w/2
    slab(a,b,-.624,2.857,.162,.263,matte)
    a=x+w/2
    slab(x-w/2,x+w/2,y-.236,y+.061,.199,.284,metal)
    slab(x-w/2,x+w/2,y+.061,2.221,.121,.083,"575761")
    slab(x-w/2,x+w/2,2.221,2.819,.154,.207,"3f3f47")
    for s in [-1,1]:
        box(x+s*(w/2-.022),1.179,.188,.049,2.194,.197,steel)
    box(x,2.208,.197,w,.059,.207,steel)
    box(x,y+.122,.172,w-.102,.113,.021,jamb)
    box(x,1.721,.171,.132,.426,.022,"777983")
    box(x,1.721,.188,.094,.391,.021,"080916")
    if i==0:
        box(x,.661,.174,.314,.048,.045,steel)
        box(x,.671,.203,.307,.022,.021,metal)
    else:
        handle=x-w*.316
        rod((handle,.905,.285),(handle,1.498,.285),.024,satin,12)
        for h in (.941,1.463):
            rod((handle,h,.17),(handle,h,.285),.018,edge)
slab(a,right,-.624,2.857,.162,.263,matte)
slab(left,right,2.816,3.788,.161,.267,matte)
for a,b in [(left,-2.962),(-.744,1.763),(3.001,right)]:
    slab(a,b,-.584,.511,.315,.041,metal)
    slab(a,b,.483,.516,.338,.024,edge)
    for i in range(4):
        box(a+(b-a)*i/4+(.04 if i==0 else .015),.425,.341,.015,.015,.011,satin)
for x in [-1.878,3.081]:
    box(x,1.291,.307,.079,.153,.045,steel)
    box(x,1.34,.335,.039,.013,.012,"85aa8e")
for y in (.844,1.106):
    box(.51,y,.321,1.874,.177,.095,"171820")
    box(.51,y+.089,.34,1.901,.024,.073,face)
# The small monitor is dark during the day.
box(.51,2.434,.379,1.69,1.154,.187,"45454c")
box(.51,2.499,.485,1.404,.863,.041,steel)
box(.51,2.52,.519,1.329,.771,.045,"22212a")
box(.51,2.565,.547,1.263,.568,.021,"191925")
save("Rumba_Doors")

# Venue and information panels, with double rows of square markers
# over the main door and Pop Club's three parallel stripes at the right.
sign("info",-2.203,2.659,.281,.312,.164,chalk)
sign("private parties",-2.646,2.642,.28,.417,.047,ivory)
for j in range(4):
    box(-2.471,2.507-j*.034,.275,.826-.114*(j%2),.009,.013,"8e8d92")
sign("www.rumba.be",-2.279,2.313,.28,.411,.052,chalk)
sign("rumba",-1.27,2.684,.283,.633,.124,white)
sign("popclub",2.38,2.684,.283,.748,.124,white)
for i in range(13):
    for h in [2.427,2.497]:
        box(-1.27+(i-6)*.064,h,.274,.047,.047,.021,"aea9a2")
for h in [2.395,2.457,2.519]:
    box(2.38,h,.276,.921,.019,.016,ivory)
sign("RUMBA TV",.269,1.97,.489,.791,.076,chalk)
for i in range(5):
    box(.862+i*.088,1.966,.483,.054,.072,.022,chalk)
save("Rumba_Labels")

# A narrow black maintenance gallery on brackets, a gated section
# and a short ladder. A line of coloured panels sits under its apron.
slab(left+.097,right-.096,3.772,3.884,.543,.749,steel)
slab(left+.058,right-.06,3.824,3.941,.921,.067,jamb)
for i in range(15):
    box(-3.2+i*.454,3.738,.406,.448,.064,.188,rainbow[i%5])
for x in [-3.437,-2.697,-1.923,-.953,.012,.961,1.93,2.816,3.45]:
    box(x,4.413,.918,.051,1.081,.051,steel)
    box(x,3.748,.554,.061,.14,.739,steel)
for h in [4.248,4.591,4.94]:
    for a,b in [(-3.462,-2.696),(-1.929,3.472)]:
        slab(a,b,h-.022,h+.022,.916,.05,steel)
    for x in [-3.43,3.45]:
        box(x,h,.546,.049,.048,.77,steel)
for x in [-2.687,-1.958]:
    box(x,4.541,.89,.075,1.29,.076,steel)
box(-2.323,4.535,.886,.716,1.264,.038,"484851")
# Two cantilever beams carry the overhead ladder, seen from Oude Markt.
for x in [-2.676,-1.961]:
    box(x,6.457,.806,.051,.056,1.222,steel)
    rod((x,6.071,.243),(x,6.457,.878),.02,steel)
    box(x,6.44,.222,.179,.257,.069,jamb)
for j in range(5):
    rod((-2.676,6.46,.433+j*.244),(-1.961,6.46,.433+j*.244),.018,steel)
for x in (-3.283,-1.015,1.197,3.219):
    box(x,3.746,.814,.103,.057,.118,metal)
    box(x,3.711,.814,.071,.02,.086,ivory)
save("Rumba_Gallery")


# Slab serifs, a tilted U and a turned B. Build the letters from
# extruded strokes so their edges remain visible from either end.
def letter(word,x,y,z,w,h,d,c):
    def stroke(a,b,p,q,t):
        slope = (q-b)*h
        length = (p-a)*w
        angle = atan2(slope,length)
        box(x+(a+p-1)*w/2,y+(b+q-1)*h/2,z,hypot(length,slope),t*h,d,c,angle)
    if word in "RB":
        for v in (.11,.532,.89):
            if word=="R" and v==.11:
                stroke(.013,v,.483,v,.207)
                stroke(.687,v,.995,v,.207)
            else:
                stroke(.011,v,.745,v,.207)
        stroke(.247,.101,.247,.898,.262)
        for u,v in [(.745,.715)] + ([(.745,.314)] if word=="B" else []):
            stroke(u-.055,v+.194,u+.096,v+.101,.194)
            stroke(u+.092,v-.104,u+.092,v+.111,.219)
            stroke(u+.097,v-.103,u-.035,v-.195,.182)
        if word=="R":
            stroke(.567,.53,.81,.099,.206)
    elif word=="M":
        for v in (.11,.89):
            stroke(.005,v,.39,v,.207)
            stroke(.61,v,.995,v,.207)
        for u in (.186,.814):
            stroke(u,.101,u,.899,.206)
            stroke(u,.882,.5,.443,.208)
        stroke(.419,.386,.582,.386,.116)
    elif word=="U":
        for u in (.162,.838):
            stroke(u-.198,.887,u+.194,.887,.214)
            stroke(u,.187,u,.911,.219)
            stroke(u,.253,.5,.079,.223)
        stroke(.363,.093,.644,.093,.197)
    else:
        stroke(.235,.89,.76,.89,.209)
        stroke(.175,.089,.42,.911,.221)
        stroke(.825,.089,.58,.911,.221)
        stroke(.284,.386,.713,.386,.173)
        stroke(.004,.109,.409,.109,.214)
        stroke(.591,.109,.997,.109,.214)


def wordmark(x,y,z,scale,colour,angle=0,yaw=0):
    start=len(vertices)
    for j,ch in enumerate("RUMBA"):
        first=len(vertices)
        letter(ch,0,0,0,.91*scale,.923*scale,.061*scale,colour)
        r=.632 if ch=="U" else 0
        for k in range(first,len(vertices)):
            u,v,h=vertices[k]
            if ch=="B":
                u=-u
            lateral=(u+.109*h)*cos(r)-h*sin(r)+(j-2)*1.02*scale
            height=(u+.109*h)*sin(r)+h*cos(r)
            vertices[k]=(lateral*cos(angle)-height*sin(angle),v,lateral*sin(angle)+height*cos(angle))
    move(start,x,y,z,yaw)


wordmark(-.069,8.118,.257,1.012,white)
save("Rumba_Letters")

# Projecting blade, with independent lettering on each face.
x=3.054
for y in (5.285,9.061):
    box(x,y,.822,.094,.069,1.18,steel)
    box(x,y,.227,.249,.25,.094,jamb)
box(x,7.166,1.077,.152,3.598,.889,steel)
for t in [-1,1]:
    box(x+t*.084,7.166,1.077,.026,3.507,.83,white)
    wordmark(x+t*.123,6.989,1.077,.569,"262331",t*pi/2,t*pi/2)
    for j,c in enumerate(rainbow):
        box(x+t*.109,8.675,.758+j*.159,.038,.405,.153,c)
    for u in (-1,1):
        box(x+t*.128,8.672,1.05,.023,.211 if u==1 else .074,.064 if u==1 else .201,"fdf6e1")
save("Rumba_Blade")

# The poster case sits on the next wall, past the stickered drainpipe.
# Its sign identifies this display as part of the same club.
slab(-9.008,left,-.815,3.588,.103,.288,"35333b")
slab(-8.945,-8.401,-.291,2.847,.277,.067,"394452")
slab(-9.021,-8.95,-.612,3.53,.279,.199,metal)
slab(-8.94,-8.405,.371,.416,.316,.025,edge)
for i in range(2):
    for j in range(12):
        box(-3.741-.117*i,-.277+.337*j,.263,.111,.329,.074,"bcb3a6")
slab(-9.036,left,3.422,3.591,.324,.498,steel)
slab(-9.04,left,3.564,3.806,.136,.317,"b8b2a1")
for i in range(36):
    box(-8.972+i*.15,3.68,.301,.009,.246,.021,"8e8477")
slab(-5.257,-3.922,-.196,2.669,.266,.103,"34343b")
box(-4.494,.918,.324,.069,2.13,.043,shadow)
box(-4.548,1.005,.354,.053,.29,.066,satin)
for i in range(5):
    box(-5.087,1.532-i*.039,.341,.074,.025,.065,chalk)
slab(-8.408,-5.27,.33,2.79,.253,.122,jamb)
slab(-8.408,-5.27,2.881,3.279,.301,.08,"232024")
sign("RUMBA&CO",-6.808,3.081,.365,2.542,.328,"a69b90")
for j in range(5):
    x=-7.946+j*.546
    box(x,.73,.331,.511,.298,.092,matte)
    box(x,.772,.388,.303,.028,.022,"b3ada3")
    for row in range(3):
        y=2.284-.513*row
        box(x,y,.328,.522,.492,.053,rainbow[(j+1)%5])
        if row==0 and j%2==0:
            letter("RUM"[j//2],x,y,.369,.27,.273,.014,white)
        elif row==1 and j in [1,3]:
            letter("B" if j==1 else "A",x,y,.369,.27,.273,.014,ivory)
        elif row==1 and j==4:
            sign("POP",x,y+.069,.367,.389,.136,white)
            sign("CLUB",x,y-.087,.367,.347,.082,ivory)
        elif row==2 and j==0:
            sign("RUMBA",x,y,.367,.403,.108,white)
        else:
            n=1+(j+row)%3
            for b in range(n):
                for a in range(n):
                    for r in [-1,1]:
                        box(x+(b-.5*(n-1))*.391/n,y+(a-.5*(n-1))*.383/n,.37,
                            (.076 if r==1 else .275)/n,(.076 if r==-1 else .275)/n,.021,white)
save("Rumba_Board")

rod((-3.581,-.456,.319),(-3.581,3.771,.319),.073,steel,12)
for i in range(24):
    h=.158+.129*i
    box(-3.581+.031*cos(i*4.1),h,.386,.088,.087,.015,rainbow[i%5],.26*sin(i*1.7))
    box(-3.581+.031*cos(i*4.1),h,.397,.036,.03,.011,ivory,.26*sin(i*1.7))
rod((3.481,-.383,.244),(3.481,3.833,.244),.062,jamb,12)
for i in range(8):
    box(3.478,.841+.212*i,.305,.078,.115,.013,rainbow[i%5],.293*sin(i))
save("Rumba_Pipes")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Rumba.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
