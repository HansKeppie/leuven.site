"""Former Allure salon, Peter Benoitlaan 29 and Stijn Streuvelslaan.
blender -b --factory-startup --python cities/leuven/bake/allure.py
"""
from math import atan2, cos, pi, sin, sqrt
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(327)
wall, joint, dark = 'deb078', 'c99b69', '473f3e'
ivory, linen, zinc, lead = 'f7f4e3', 'eae5da', 'acaba5', '625d5d'
black, slate, blue, amber = '262132', '535059', '1d3971', 'c99453'
plum, berry, dawn = '7e3045', 'a74459', 'b55568'
W, D, C = 13.07685, 9.043, 1.554
H, arch, half = 6.513, 7.873, .578
A, B, E, F, G = (0,-D), (0,-C), (C,0), (W,0), (W,-D)
bevel = C*sqrt(2)


def flush(part):
    # The source record is 1.51 degrees off the surveyed corner.
    move(0,-6.0425883,0,-.0230939,atan2(8.5,9.9375)-.7339)
    save('Allure_'+part)


def face(p, c):
    add(p,[tuple(range(len(p)))],c)


def deck(plan, bottom, top, col):
    n = len(plan)
    add([(x,y,d) for y in (bottom,top) for x,d in plan],
        [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)] +
        [list(range(n-1,-1,-1)),list(range(n,2*n))], col)


def bevel_face(start):
    move(start,C/2,0,-C/2,-pi/4)


def side(start):
    move(start,0,0,0,-pi/2)


def corner_light(start, angle):
    if angle == 1:
        side(start)
    if angle == 2:
        bevel_face(start)


def ring(x,y,r,z,c):
    for i in range(14):
        def p(a):
            return (x+cos(a)*r,y+sin(a)*r,z)
        rod(p(i*pi/7),p((i+1)*pi/7),.015,c,5)


# The wall steps back twice, for the curved residential entrance and
# the shop door. Both are beneath a continuous storey of yellow brick.
deck([A,B,E,F,G],2.804,H,wall)
deck([A,B,(.324,-1.23),(.324,-1.808),(1.808,-.324),(1.23,-.324),E,
      (arch-half,0),(arch-half,-1.816),(arch+half,-1.816),(arch+half,0),F,G],-.32,2.833,wall)
for i in range(25):
    a,b = pi*i/25,pi*(i+1)/25
    def arc(t,r):
        return (arch+cos(t)*r,1.87+sin(t)*r)
    x,y = arc(a,half)
    u,v = arc(b,half)
    face([(x,y,0),(u,v,0),(u,2.821,0),(x,2.821,0)],wall)
    face([(x,y,0),(u,v,0),(u,v,-.243),(x,y,-.243)],joint)
    p,q = arc(a,.684)
    r,s = arc(b,.684)
    face([(x,y,.018),(u,v,.018),(r,s,.018),(p,q,.018)],rng.choice([joint,wall,'c6955f']))
flush('Diagonal')

# Low hipped roof, deep white eaves and two short capped stacks.
fascia = [(-.315,-D),(-.315,-C+.131),(C-.131,.315),(W,.315),(W,-D)]
deck(fascia,H,H+.154,'d8cfbc')
deck(fascia,H+.154,H+.216,ivory)
for p,q in zip(fascia,fascia[1:]):
    rod((p[0],H+.237,p[1]),(q[0],H+.237,q[1]),.058,zinc)
for x,z in [(5.916,-2.671),(8.945,-3.491)]:
    box(x,8.036,z,.427,1.311,.52,'a96241')
    box(x,8.721,z,.574,.113,.624,lead)
    for dz in [-.157,.112]:
        turned(x,8.772,z+dz,[(0,.079),(.139,.079),(.171,.094)],'765344',10)
flush('Eaves')
add([(x,H+.216,z) for x,z in fascia]+[(4.287,8.688,-4.237),(5.238,8.838,-4.38),(W,8.838,-4.38)],
    [(0,1,5),(1,2,5),(2,6,5),(2,3,7,6),(4,7,6),(4,6,0),(6,5,0)],'5a5248')
box(9.177,8.844,-4.38,7.88,.085,.141,lead)
flush('Tile')

# Two two-pane windows on Stijn Streuvelslaan and three groups facing
# Peter Benoitlaan. The single light above the red hood turns 45 degrees.
upper = [(0,4.538,2.518,3),(0,7.831,1.226,1),(0,11.232,2.287,3),
         (1,-7.069,1.852,2),(1,-3.322,2.468,2),(2,0,1.167,1)]
lower = [(0,4.531,2.656),(1,-7.068,1.881),(1,-3.318,2.531)]
for angle,x,w,n in upper:
    start = len(vertices)
    for k in range(n):
        box(x+w*((k+.5)/n-.5),4.746,.014,w/n,1.436,.024,rng.choice(['777482','5f6170','898589']))
    corner_light(start,angle)
for angle,x,w in lower:
    start = len(vertices)
    box(x,1.535,.013,w,1.949,.024,'37353e')
    corner_light(start,angle)
flush('Glass')
for angle,x,w,n in upper:
    start = len(vertices)
    for k in range(n+1):
        box(x+w*(k/n-.5),4.756,.059,.055,1.482,.069,linen)
    for y in [4.043,5.471]:
        box(x,y,.056,w+.081,.056,.073,linen)
    box(x,3.966,.044,w+.22,.106,.23,'bcb8b3')
    box(x,3.918,.051,w+.228,.028,.205,lead)
    for j in range(int(w/.061)):
        t = j*.061/w
        if .346<t<.573 or (x<0 and t<.187):
            continue
        box(x-w/2+.033+j*.061,4.733,.036,.049,1.343,.006,rng.choice(['b6b0ae','b9b8bf','8f8e98','c6c2c2']))
    corner_light(start,angle)
for angle,x,w in lower:
    start = len(vertices)
    for t in [-1,1]:
        box(x+t*w/2,1.517,.05,.074,1.965,.11,ivory)
        box(x,1.517+t*.952,.051,w,.062,.105,linen)
    box(x,.518,.044,w+.196,.147,.179,'c4c0b9')
    box(x,.461,.109,w+.166,.012,.055,zinc)
    corner_light(start,angle)
for angle,a,b in [(0,C,arch-half),(0,arch+half,9.993),(0,12.454,W),(1,-D,-C)]:
    start = len(vertices)
    count = max(1,round((b-a)/1.238))
    for k in range(count):
        step = (b-a)/count
        box(a+step*(k+.5),.09,.025,step-.012,.681,.071,rng.choice(['b8b2aa','c0b8ad','bab5ae']))
    corner_light(start,angle)
flush('Trim')

# The arch opens into a small cream stair lobby. A letter slot in the
# wall distinguishes it from the salon. Preserve the fluted garage door.
for side_sign in [-1,1]:
    box(arch+side_sign*.542,1.046,-1.005,.071,2.271,1.532,'e7dac2')
box(arch,2.33,-1.028,1.081,.716,1.549,ivory)
box(arch,.089,-.862,1.113,.086,1.706,'c9b8a7')
box(arch,1.067,-1.796,1.073,2.038,.063,'4a3c39')
for j in range(6):
    box(arch+.207,.227+j*.159,-1.031-j*.125,.637,.159,.168,'a68d75')
box(arch+.466,.516,-1.334,.136,.793,.879,ivory)
box(arch,.117,-.301,.637,.025,.36,'9b7849')
box(9.113,1.148,.062,.333,.244,.114,lead)
box(9.113,1.255,.122,.39,.056,.112,zinc)
box(11.218,1.143,.029,2.511,2.693,.068,black)
for t in [-1,1]:
    x = 11.218+t*.593
    box(x,1.127,.075,1.165,2.296,.063,'e1dfd7')
    for j in range(9):
        box(x-.49+j*.123,1.127,.116,.013,2.204,.024,'9f9992')
    box(x,2.212,.126,1.155,.061,.041,ivory)
    box(x,2.343,.083,1.139,.199,.043,'454349')
box(11.218,2.371,.072,.054,.21,.128,zinc)
box(11.219,.933,.163,.064,.148,.082,lead)
box(11.156,.963,.205,.168,.044,.036,black)
box(10.572,1.218,.148,.061,.067,.038,lead)
box(W-.055,3.188,.044,.084,6.569,.077,zinc)
flush('Garage')

# The entrance has metal kick plates, a broad milky band and a small
# round decal. Recess the frame behind the returns of the brickwork.
start = len(vertices)
box(0,.01,-.188,1.203,.244,.648,zinc)
box(0,.132,-.196,1.212,.047,.663,'cbc3b7')
box(0,1.177,-.336,1.103,2.104,.087,'423834')
for t in [-1,1]:
    box(t*.539,1.156,-.268,.079,2.165,.133,'d4cfc5')
    box(t*.413,1.389,-.27,.086,.084,.085,zinc)
for y,h in [(.268,.23),(1.044,.246),(2.146,.121)]:
    box(0,y,-.244,1.09,h,.092,linen)
box(-.369,1.278,-.149,.119,.122,.127,black)
box(-.453,1.302,-.094,.203,.029,.041,lead)
box(0,1.787,-.224,.834,.082,.021,'8e735a')
for x in [-.283,-.178,.028,.29]:
    box(x,1.909,-.209,.067,.196,.05,linen)
for x,y in [(.324,1.371),(-.19,1.513)]:
    box(x,y,-.181,.244,.308,.011,ivory if x>0 else black)
    for k in range(3):
        box(x,y-.054*k,-.172,.169,.012,.008,slate if x>0 else zinc)
ring(.023,.668,.109,-.184,zinc)
box(.739,1.625,-.028,.137,.139,.058,amber)
sign('29',.739,1.625,.008,.102,.069,black)
box(.775,1.094,-.023,.102,.138,.059,'d9d4c6')
box(.775,1.084,.011,.036,.031,.018,black)
bevel_face(start)
flush('Door')

# Quarter dome folded in five ribs, and a scalloped skirt running
# around the full projection. The wall is the straight back edge.
def canopy(a, b, scale=1):
    return (.837*scale*cos(a),2.184+.886*scale*sin(a)*sin(b),1.019*scale*sin(a)*cos(b))


start = len(vertices)
for k in range(22):
    a,b = k*pi/22,(k+1)*pi/22
    for j in range(12):
        t,u = j*pi/24,(j+1)*pi/24
        c = [berry,dawn,'b24b61','ae4c63'][j//3]
        p,q,r,s = canopy(a,t),canopy(b,t),canopy(b,u),canopy(a,u)
        face([p,q,r] if k==0 else [p,q,s] if k==21 else [p,q,r,s],c)
    for j in range(5):
        rod(canopy(a,j*pi/8,1.004),canopy(b,j*pi/8,1.004),.013,plum)
for k in range(90):
    p,q = canopy(k*pi/90,0), canopy((k+1)*pi/90,0)
    def skirt(p,i):
        return (p[0],p[1]-.064-.082*abs(sin(i*pi/9)),p[2])
    face([p,q,skirt(q,k+1),skirt(p,k)],berry)
bevel_face(start)
flush('Canopy')

# Retracted blinds as in the letting photographs, with a second
# projecting case across both windows facing Stijn Streuvelslaan.
for angle,x,w,z in [(0,4.531,3.271,4.534),(1,-4.982,7.011,-3.381)]:
    start = len(vertices)
    box(x,2.676,.159,w,.202,.311,'c2c1bb')
    rod((x-w/2,2.654,.266),(x+w/2,2.654,.266),.091,linen,10)
    box(x,2.575,.245,w-.116,.044,.127,lead)
    if angle==0:
        box(x,2.57,.304,w-.183,.061,.084,plum)
    box(z,2.994,.124,2.631,.414,.216,lead)
    box(z,3.012,.224,2.612,.395,.039,ivory)
    sign('Kapsalon',z-.792,3.059,.248,.858,.155,'502638')
    box(z-.792,2.919,.249,.758,.017,.007,plum)
    for dx in [-.007,.007]:
        sign('ALLURE',z+.468+dx,3.009,.249,1.363,.257,plum)
    corner_light(start,angle)
start = len(vertices)
box(-1.961,3.643,.042,.823,.239,.084,'b7b9b8')
box(-1.961,3.643,.094,.797,.219,.027,blue)
sign('Stijn Streuvelslaan',-1.947,3.669,.111,.707,.069,ivory)
box(-1.961,3.603,.111,.397,.012,.006,ivory)
box(-5.347,2.191,.191,.863,.525,.37,'d4d0c8')
box(-5.076,2.282,.384,.167,.074,.017,lead)
for k in range(14):
    y = (k-6.5)*.026
    box(-5.444,2.191+y,.383,2*sqrt(.184**2-y**2),.019,.028,slate)
ring(-5.444,2.191,.185,.411,zinc)
side(start)
flush('Signs')

# Compact display furniture and the house-shaped white screens.
# Cut the side view of the haircut poster from plain coloured planes.
def graphic(x,y,z,coords,c):
    face([(x+u,y+v,z) for u,v in coords],c)


for angle,x,w in lower:
    start = len(vertices)
    box(x,1.528,.061,w-.116,1.854,.027,'554d49')
    for y in [1.297,1.963]:
        box(x,y,.091,w-.167,.048,.045,'977f68')
        for k in range(10):
            u = x+(k/9-.5)*(w-.324)
            h = rng.uniform(.097,.205)
            box(u,y+.027+h/2,.136,.067,h,.046,rng.choice([zinc,plum,amber,linen,black]))
            box(u,y+.038+h,.14,.037,.021,.036,ivory)
    u = x+w*(-.244 if angle==0 else .233)
    graphic(u,.608,.179,[(-.39,0),(.39,0),(.39,1.439),(0,1.805),(-.39,1.439)],ivory)
    for i in range(20):
        a = i*pi/10
        box(u+.172*cos(a),1.416+.172*sin(a),.196,.083,.05,.024,
            rng.choice(['4a6546','827350','756541']),a+.853)
    if angle==0:
        box(x+.695,1.487,.178,.961,1.747,.018,'c7c7c5')
        graphic(x+.742,1.132,.203,[(-.22,-.498),(.351,-.498),(.204,.171),(.179,.467),
                                  (.238,.54),(.096,.876),(-.17,.805),(-.227,.627),(-.211,.561),
                                  (-.297,.483),(-.241,.448),(-.248,.402),(-.229,.367),(-.211,.301),
                                  (-.096,.311),(-.067,.174)],'cb997b')
        graphic(x+.742,1.132,.221,[(-.47,-.498),(.421,-.498),(.345,-.116),(.164,.188),
                                  (-.061,.203),(-.184,.062)],'cfdae0')
        graphic(x+.742,1.132,.225,[(-.421,-.498),(-.343,-.157),(-.057,.196),(-.188,-.498)],'7991a2')
        graphic(x+.742,1.132,.225,[(.366,-.498),(.334,-.157),(.152,.193),(.232,-.498)],'8ca2ad')
        graphic(x+.737,1.132,.212,[(-.356,.59),(-.431,.955),(-.256,1.145),(.056,1.169),(.308,1.064),
                                  (.413,.834),(.369,.387),(.246,.219),(.12,.328),(.057,.683),(-.109,.842)],'4e3640')
        for dx in [-.11,.023,.163]:
            graphic(x+.737+dx,1.132,.22,[(-.201,.637),(-.234,.759),(-.188,.989),
                                         (-.142,1.052),(-.168,.933),(-.171,.801)],'79555c')
        box(x+.565,1.728,.222,.082,.018,.009,black,-.167)
        box(x+.518,1.533,.222,.068,.017,.007,plum,.104)
    for i in range(start,len(vertices)):
        u,d,h = vertices[i]
        vertices[i] = (u,d*.419,h)
    corner_light(start,angle)
flush('Display')
for angle,x,w in lower:
    start = len(vertices)
    face([(x-w/2+.033,.613,.103),(x+w/2-.033,.613,.103),
          (x+w/2-.033,2.434,.103),(x-w/2+.033,2.434,.103)],'afc6c6')
    corner_light(start,angle)
start = len(vertices)
box(0,1.236,-.188,.964,1.754,.003,'b0ccdb')
bevel_face(start)
flush('Screen')

# Two tapered planters by the door, a clipped hedge along the
# neighbouring terrace and two burgundy bollards on the bend.
def grade(x,z):
    return .053-.00389*x+.00739*z+.0028*max(0,-x-2)


for x,z in [(-.276,-1.185),(1.185,.276)]:
    h = grade(x,z)
    loft([(x,h-.092,z,.262,.262),(x,h+.363,z,.326,.326),(x,h+.381,z,.324,.324)],'817e79',4)
    loft([(x,h+.384,z,.285,.285),(x,h+.386,z,.285,.285)],dark,4)
for x,z in [(-2.384,.618),(-.074,2.597)]:
    h = grade(x,z)
    turned(x,h,z,[(-.09,.1),(.829,.068),(.904,.055),(.941,.023)],'693340',12)
    turned(x,h,z,[(.768,.072),(.787,.072)],zinc,12)
box(-2.714,.398,-9.769,.467,.899,.543,zinc)
box(-2.889,.419,-9.769,.136,.781,.45,'81817c')
box(-2.987,.502,-13.492,.071,2.676,.063,'b87136')
box(-3.006,1.982,-13.492,.514,.661,.074,ivory)
box(-3.006,1.982,-13.447,.466,.611,.036,blue)
sign('P',-3.006,2.015,-13.422,.237,.384,ivory)
flush('Street')
for x,z in [(-.276,-1.185),(1.185,.276)]:
    h = grade(x,z)
    oval(x,h+.56,z,.296,.278,.301,'525e31',14)
    for k in range(31):
        a,b = k*2.391,rng.uniform(-.581,1.314)
        oval(x+.256*cos(a)*cos(b),h+.579+.235*sin(b),z+.257*sin(a)*cos(b),
             .062,.061,.064,rng.choice(['505833','546333','768143']),5)
box(-1.333,.343,-9.143,2.649,1.025,.516,'384324')
box(-2.655,.339,-11.89,.529,1.027,5.697,'434d2e')
flush('Privet')


def pave(x,z,w,d,c,offset=.003):
    face([(a,grade(a,b)+offset,b) for a,b in [(x,z),(x+w,z),(x+w,z+d),(x,z+d)]],c)


# The grey walk wraps around the diagonal to meet the paving at
# the hedge. A darker line outlines the approach to the garage.
for j in range(41):
    z = -8.824+j*.304
    left = -2.874+max(0,z-1.6)**2*.425
    end = W if z>-.06 else max(.061,min(1.528,z+C)+.119)
    for i in range(36):
        x = left+.477*i-.223*(j%2)
        a,b = max(x,left),min(x+.474,end)
        if b>a:
            pave(a,z,b-a,.301,rng.choice(['c8bfb2','c2baae','b6aea2','beb4a5']),0)
for j in range(10):
    pave(7.244,.092+j*.355,.104,.351,'918776')
pave(7.251,3.456,5.805,.091,'807a70')
for x in [9.476,10.03]:
    for k in range(8):
        pave(x+k*.056,.177,.045,.237,'555151')
flush('Footway')

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Allure.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
