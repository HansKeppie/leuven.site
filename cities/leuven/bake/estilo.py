"""Estilo, Mezenlaan 1 and the return onto Naamsesteenweg in Heverlee.
blender -b --factory-startup --python cities/leuven/bake/estilo.py
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(311)
cream, sand, clay = 'e9d8bd', 'd4b895', 'c5a888'
ink, black, frame, slate = '25212e', '1d1b20', '414754', '696877'
zinc, pale, steel, wood = '9c9b9e', 'eae8df', '656772', '9c8168'
pearl, lilac, rose = 'fff6ed', 'cfbfdf', 'e7acc7'
A, B = (-7.854,-2.801), (-6.252,-.413)
C, D = (-4.769,-1.455), (-3.988,-.018)
E, F = (11.032,-.022), (11.108,-15.821)
shop, garage, drive = .937, 3.954, 10.647
road, corner, door = -atan2(2.388,1.602), atan2(1.042,1.483), -atan2(1.437,.781)
fronts = [(-7.053,-1.607,2.876,road), (-5.51,-.934,1.812,corner), (-4.379,-.737,1.636,door)]
floors = (2.979,5.896)


def deck(plan, bottom, top, col):
    n = len(plan)
    add([(x,y,d) for y in (bottom,top) for x,d in plan],
        [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)] +
        [list(range(n-1,-1,-1)),list(range(n,2*n))], col)


def panel(x, y, d, points, col):
    add([(x+u,y+v,d) for u,v in points], [tuple(range(len(points)))], col)


def face(i, start):
    u,d,_,a = fronts[i]
    move(start,u,0,d,a)


def sill(x, y, length, col):
    box(x,y,-.021,length,.062,.197,col)
    box(x,y-.016,.077,length,.011,.021,pale)


def rail(a, b, y, n):
    x,d = a
    u,v = b
    start = len(vertices)
    w = hypot(u-x,v-d)/n
    for i in range(n):
        k = (i+.5)*w
        for signum in [-1,1]:
            box(k,y+.51+signum*.396,0,w-.017,.035,.038,steel)
            box(k+signum*(w/2-.024),y+.51,0,.033,.82,.039,steel)
            box(k,y+.51,0,hypot(w-.086,.758),.023,.022,steel,signum*atan2(.758,w-.086))
        box(k,y+.927,0,w-.025,.008,.046,zinc)
    for i in range(n+1):
        box(i*w,y+.465,-.056,.035,.958,.052,frame)
    move(start,x,0,d,-atan2(v-d,u-x))


# The front two columns of windows overlook the carport. Wrap the
# corner with two open loggias, floored through to the rear wall.
back = (-7.631,-2.779)
turn = (-4.04,-1.889)
deck([A, back,turn,D,E,F],2.96,8.743,sand)
deck([A,(-7.401,-2.12),(-4.013,-2.138),(garage,-2.131),
      (garage,-5.854),(drive,-5.854),(drive,-3.69),(11.014,-3.69),F],-.58,3.006,clay)
for h in floors:
    deck([A,B,D,turn,back],h-.412,h,sand)
    deck([(-7.851,-2.802),(-7.487,-2.26),(-6.457,-2.951)],h,h+2.704,sand)
for i in range(3):
    start = len(vertices)
    width = fronts[i][2]
    box(0,1.083,-.231,width,3.221,.228,sand)
    face(i,start)
box(-4.712,1.103,-1.575,.297,3.124,.345,sand)
box(-3.901,1.135,-.168,.217,3.114,.288,sand)
box((garage+D[0])/2,1.243,-.368,garage-D[0],3.531,.687,sand)
box(3.82,1.335,-2.893,.268,3.55,5.747,sand)
box(10.842,1.283,-2.91,.39,3.477,5.782,sand)
box(7.31,2.983,-2.858,6.753,.192,5.69,clay)
# Raised lintels over the two panes, then the parking court.
for x,w,mid,height in [(-1.435,5.414,2.731,.603),(7.318,6.653,2.976,.385)]:
    box(x,mid,-.041,w,height,.078,cream)
save("Estilo_Brick")

# The original tile ridge stays fully below the new grey cap.
deck([A,B,D,E,F],8.547,8.794,sand)
deck([A,B,D,E,F],8.763,8.859,frame)
peak = [(-1.961,-4.321),(6.14,-4.323),(6.16,-10.841)]
add([(x,8.844,d) for x,d in [A,B,D,E,F]] + [(x,11.115,d) for x,d in peak],
    [(0,1,5),(1,2,5),(2,3,6,5),(3,4,7,6),(4,0,5,7),(5,6,7)],'454345')
save("Estilo_Tile")
box(-1.462,10.629,-3.509,.974,2.023,.51,cream)
box(-1.462,11.657,-3.509,1.068,.117,.639,steel)
for x,z in [(-3.913,-.003),(10.913,.016)]:
    turned(x,-.354,z,[(0,.054),(9.057,.054),(9.185,.11),(9.274,.115)],zinc,10)
    for y in [2.774,5.395,8.281]:
        turned(x,y,z,[(0,.064),(.031,.064)],frame,10)
rod((D[0],8.796,.018),(E[0],8.796,.014),.083,steel)
save("Estilo_Zinc")

# Under the eaves the left four lights are paired, the right three
# overlook the carport. The narrow windows flank two ventilation slots.
windows = [(-1.365,3.857,4),(2.049,.921,1),(4.492,.941,1),(8.102,3.945,3)]
for h in floors:
    for x,w,n in windows:
        for i in range(n):
            col = rng.choice(['565467','424355','747081','50515a'])
            box(x+w*((i+.5)/n-.5),h+1.484,.012,w/n-.023,1.342,.038,col)
    box(0,h+1.133,.043,2.788,2.084,.025,ink)
    move(len(vertices)-8,-5.715,0,-2.323,-atan2(.89,3.591))
save("Estilo_Glass")
for h in floors:
    for x,w,n in windows:
        for i in range(n+1):
            box(x+w*(i/n-.5),h+1.484,.04,.081 if i==n/2 else .057,1.423,.089,frame)
        for t in [-1,1]:
            box(x,h+1.484+t*.692,.04,w+.062,.072,.089,frame)
            if n>1:
                box(x,h+1.484+t*.231,.048,w,.039,.037,frame)
        sill(x,h+.733,w+.257,zinc)
        for dx in [-.058,.061]:
            box(x+dx,h+2.281,-.004,.095,.135,.039,sand)
    for x in [3.18,3.423]:
        box(x,h+1.961,.031,.106,.106,.108,steel)
        for b in [-.025,0,.025]:
            box(x,h+1.961+b,.088,.088,.009,.009,black)
    start = len(vertices)
    for x in [-1.39,-.481,.481,1.39]:
        box(x,h+1.121,.078,.063,2.137,.065,frame)
    for y in [.081,1.811,2.178]:
        box(0,h+y,.076,2.81,.061,.071,frame)
    move(start,-5.715,0,-2.323,-atan2(.89,3.591))
    rail((-7.552,-2.389),(-6.284,-.495),h,3)
    rail((-6.241,-.454),(-4.073,-.064),h,3)
    for x in range(10):
        box(-6.274+x*.229,h+2.493,-1.392,.223,.09,1.668,wood)
    turned(B[0],h,B[1],[(0,.144),(2.635,.144)],'b3a997')
turned(B[0],-.426,B[1],[(0,.172),(3.077,.172)],'c7bdaf')
save("Estilo_Rails")

# The corner window has a second pane set perpendicular to the first.
# The step and pull handle sit in the short return beside Mezenlaan.
for i,(_,_,w,_) in enumerate(fronts):
    start = len(vertices)
    span = [2.209,1.418,1.046][i]
    x = [.086,.027,-.02][i]
    for side in [-1,1]:
        box(x+side*span/2,1.273,-.041,.072,2.273,.068,ink)
        box(x,1.269+side*1.126,-.041,span+.081,.069,.069,ink)
    box(0,2.482,-.068,w,.215,.105,sand)
    if i<2:
        box(0,-.139,-.04,w,.569,.134,'a0a1a1')
        box(x,.096,.014,span+.198,.047,.142,steel)
    else:
        box(x,.072,-.038,span+.061,.183,.068,ink)
        box(x,.942,-.02,span,.058,.068,frame)
        box(x,2.181,-.027,span,.096,.074,ink)
        box(x,-.145,.067,span+.035,.256,.269,slate)
        box(x,-.024,.088,span+.039,.039,.287,zinc)
        box(x,1.589,-.061,.96,1.119,.021,'5c605f')
        box(x,1.168,-.041,.86,.265,.022,'727378')
        box(x,1.945,-.021,.535,.184,.023,cream)
        sign('Estilo',x,1.945,-.003,.444,.108,ink)
        for word,y in [('OPENINGSUREN',1.731),('DI  WO  DO',1.558),('VR   ZA',1.367)]:
            sign(word,x,y,-.008,.561,.044,pearl)
        arc = [(x+.451+.157*cos(j*pi/16),.977+.157*sin(j*pi/16),.111) for j in range(8,25)]
        for a,b in zip(arc,arc[1:]):
            rod(a,b,.013,zinc,6)
        for p in (arc[0],arc[-1]):
            rod((p[0],p[1],.009),p,.014,zinc)
    face(i,start)
save("Estilo_Door")

for i,(_,_,w,_) in enumerate(fronts):
    start = len(vertices)
    box([.086,.027,-.02][i],1.263,-.084,[2.209,1.418,1.046][i],2.273,.019,ink if i==0 else '554d4c')
    face(i,start)
for x in [-2.496,-.265]:
    box(x,1.318,-.016,2.176,2.189,.028,'404852')
save("Estilo_WestGlass")

# Two product shelves and a row of mirrors behind the lightly
# screened side window. A broad frosted band covers the uphill pane.
for x in [-3.61,-1.386,.894]:
    box(x,1.305,.021,.081,2.262,.094,frame)
for y in [.194,2.404]:
    box(-1.355,y,.021,4.582,.069,.094,frame)
for k in range(4):
    x = -3.482 + k*1.095
    box(x,-.135,-.034,1.091,.617,.131,'a9a7a5')
sill(-1.356,.143,4.717,zinc)
for x in [-2.915,-2.163]:
    box(x,1.442,.023,.585,1.739,.018,steel)
    box(x,1.437,.039,.538,1.669,.014,'9f9992')
    box(x,1.428,.052,.485,1.62,.009,'676971')
    for y in [.975,1.577,2.197]:
        box(x,y,.067,.532,.021,.051,wood)
        for k in range(4):
            h = rng.uniform(.132,.234)
            u = x-.149+k*.096
            box(u,y+.012+h/2,.081,.064,h,.048,rng.choice([cream,rose,black,pearl]))
            box(u,y+h+.031,.081,.034,.036,.041,steel)
for x,col in [(-1.713,'adc3c3'),(-1.506,'d4c699'),(-1.286,'a2c6c5')]:
    box(x,1.295,.073,.189,2.118,.008,col)
box(-.159,.788,.056,1.985,1.104,.011,'99a8a5')
for j,(x,c) in enumerate([(-.82,pearl),(-.11,'bcb297'),(.493,'e0dcce')]):
    box(x,1.382,.05,.389,.053,.051,c)
    for t in [-.13,.032,.141]:
        box(x+t,1.526,.054,.096,.241,.046,c)
save("Estilo_Salon")
for x in [-2.514,-.246]:
    panel(x,1.319,.113,[(-1.069,-1.087),(1.069,-1.087),(1.069,1.087),(-1.069,1.087)],'c7e1e2')
for i in [1,2]:
    start = len(vertices)
    w = .642 if i==1 else .451
    panel(0,1.262,.007,[(-w,-1.049),(w,-1.049),(w,1.049),(-w,1.049)],'a6becb')
    face(i,start)
save("Estilo_Screen")

# Flower spray, profile and pale lettering in the 2026 road display.
start = len(vertices)
for t in [-1,1]:
    for k in range(10):
        y = .482+k*.176
        x = .079+t*(.906-.103*sin(2.62*y+.53)+rng.uniform(-.041,.049))
        r = rng.uniform(.061,.144)
        for j in range(6):
            a = pi*j/3
            col = rng.choice([lilac,pearl,rose,cream])
            panel(x+r*.515*cos(a),y+r*.515*sin(a),.009+j*.0008,
                  [(r*.463*cos(v*pi/3),r*.463*sin(v*pi/3)) for v in range(6)],col)
        box(x,y,.021,.051,.056,.008,'e5ad68',.372)
panel(.045,1.489,.002,[(-.523,.083),(-.416,.339),(-.113,.471),(.217,.391),(.408,.21),
                       (.31,.068),(.421,-.025),(.325,-.069),(.27,-.239),(.057,-.245),
                       (.142,-.414),(-.275,-.273),(-.111,.087)],rose)
sign('SINCE  2001',.046,.947,.015,.712,.091,pearl)
sign('ESTILO',.046,.649,.015,1.269,.265,pearl)
face(0,start)
start = len(vertices)
for x,h,c in [(-.368,.289,cream),(-.033,.522,pearl),(.302,.318,pearl)]:
    turned(x,.194,-.026,[(0,.091),(h*.61,.099),(h,.049)],c)
    for k in range(4):
        dx = rng.uniform(-.137,.191)
        rod((x,.177+h,.002),(x+dx,.617+h,.002),.008,wood)
        box(x+dx,.708+h,.017,.041,.217,.022,'d0c19e',-dx*2.7)
face(1,start)
save("Estilo_Flowers")

# The hanging blade straddles the party line. Both faces are read
# down the street, with the six individual letters stacked vertically.
start = len(vertices)
for h in [3.371,4.876]:
    box(-1.223,h,.446,.048,.045,.926,frame)
    box(-1.223,h,-.007,.122,.217,.073,zinc)
box(-1.223,4.121,.506,.101,1.467,.591,steel)
for t in [-1,1]:
    box(-1.223+t*.052,4.121,.506,.013,1.395,.537,ink)
    for i,letter in enumerate('ESTILO'):
        sign(letter,-1.223+t*.063,4.657-.211*i,.506,.042 if i==3 else .137,.155,pearl,t*pi/2)
face(0,start)
save("Estilo_Blade")

# The flats have five letterboxes and a separate entrance behind the
# first column. Both parking lanes end at the ribbed black doors.
for k in range(5):
    x = 1.601 + .433*k
    box(x,1.116,.12,.427,.407,.286,frame)
    box(x,1.239,.274,.388,.031,.023,black)
    box(x,1.21,.279,.377,.018,.02,zinc)
    box(x+.099,1.083,.27,.112,.061,.013,cream)
for j in range(3):
    for k in range(4):
        x,y = 1.678+k*.446,1.596+j*.383
        box(x,y,.024,.213,.216,.038,'ccc6b8')
        box(x,y,.052,.186,.186,.033,steel)
for i in [-1,1]:
    box(1.462+i*.166,2.411,.038,.203,.207,.062,zinc)
    rod((1.462+i*.166,2.411,.067),(1.462+i*.166,2.411,.184),.081,steel)
    rod((1.462+i*.166,2.411,.184),(1.462+i*.166,2.411,.194),.056,black)
box(2.795,2.205,.078,.611,.529,.097,slate)
for j in range(9):
    box(2.795,1.979+j*.055,.133,.572,.018,.023,black)
box(3.841,1.939,.027,.161,.225,.067,'e1bc53')
sign('1',3.841,1.938,.068,.047,.115,black)
for x in [5.176,7.847]:
    turned(x,-.29,-.179,[(0,.155),(3.214,.155)],'cac2bc')
    turned(x,-.179,-.179,[(0,.169),(.712,.169)],'b3aca3')
for x in [5.772,9.069]:
    box(x,1.561,-5.746,2.929,2.436,.102,black)
    for k in range(25):
        box(x-1.397+k*.116,1.561,-5.686,.099,2.381,.046,'373338')
    box(x,1.385,-5.659,.187,.041,.046,zinc)
    for d in [-1.03,-3.85]:
        box(x,2.851,d,.342,.071,.139,cream)
box(4,1.458,-2.317,.086,2.358,1.011,black)
for j in [1.451,2.08]:
    box(4.047,j,-2.317,.024,.561,.896,'494049')
box(4.089,1.307,-1.942,.115,.033,.183,zinc)
box(4.017,1.581,-1.611,.068,.297,.157,steel)
save("Estilo_Porch")

# The stop plate faces downhill traffic. The name above it is square
# to the road. Keep the existing street lamp beside the corner pier.
turned(-1.315,-.159,.405,[(0,.04),(3.284,.04)],steel)
box(-1.315,3.051,.406,1.011,.287,.058,pearl)
box(-1.315,3.051,.439,.976,.25,.016,'194a8c')
sign('Mezenlaan',-1.315,3.05,.454,.861,.136,pearl)
start = len(vertices)
for z,r,c in [(-.047,.375,zinc),(.042,.375,pale),(.045,.353,'b72a35')]:
    panel(0,0,z,[(r*cos((i+.5)*pi/4),r*sin((i+.5)*pi/4)) for i in range(8)],c)
sign('STOP',0,0,.052,.542,.167,pearl)
move(start,-1.315,2.494,.405,1.189)
yellow = 'efc337'
box(-8.315,.264,-2.675,.366,1.121,.335,'bbbaba')
start = len(vertices)
turned(0,-.478,0,[(0,.103),(.917,.103),(.976,.052),(3.89,.052)],yellow)
for j in range(7):
    turned(0,.446+j*.36,0,[(0,.058),(.176,.058)],black)
box(0,2.127,0,.575,.977,.169,ink)
for side in [-1,1]:
    for r,col,h in [(.435,'a92a32',.073),(.312,pearl,.076)]:
        panel(0,2.88,side*h,[(r*cos(k*pi/3+pi/2),r*sin(k*pi/3+pi/2)) for k in [0,2,4]],col)
    for x,s in [(-.078,.827),(.047,.621)]:
        def mark(dx,y):
            return (x+s*dx,2.779+s*y,side*.082)
        for a,b,w in [((0,.121),(.063,.214),.035),((0,.121),(-.084,.033),.018),
                      ((0,.121),(.102,.019),.019),((.044,.181),(.13,.14),.017),
                      ((.073,.279),(.071,.274),.036)]:
            rod(mark(*a),mark(*b),w*s,black,6)
move(start,-8.704,0,-3.09,road+pi/2)
save("Estilo_Street")

# Ground heights rise towards the uphill gate. Continue the narrow
# band of paving to the bend without covering the traffic lane.
def level(x,d):
    return .062 + .0384*x - .0249*d + max(0,.0137*(x-2.831)-.009*d) + max(0,-d-2)*.036


def paving(a,b,r,t,c,offset=0):
    points = [(a,r),(b,r),(b,t),(a,t)]
    add([(x,level(x,d)+offset,d) for x,d in points],[(0,1,2,3)],c)


for k in range(10):
    a = 3.931+.674*k
    for j in range(9):
        r = -5.79+j*.639
        paving(a,a+.669,r,r+.632,rng.choice(['827971','78706a','716b6b']))
save("Estilo_Forecourt")
for j in range(9):
    d = -.041 + j*.197
    for i in range(39):
        a = -4.046 + i*.391 - (j%2)*.1955
        paving(max(a,-4.046),min(a+.389,11.148),d,d+.194,rng.choice(['a59e95','a79f94','b2aaa0','9c9791']))
for i in range(20):
    a = -4.045+i*.756
    paving(a,a+.748,1.748,1.869,'9a9790')
add([(x,level(x,d),d) for x,d in [B,C,D]],[(0,1,2)],'828288')
# Stripes across the mouth of Mezenlaan, clear of the main carriageway.
for k in range(8):
    x,d = -3.58+k*.291,3.647+k*.891
    quad = [(x+u+.3*v,d-.3*u+v) for u,v in [(-1.32,-.234),(1.32,-.234),(1.32,.234),(-1.32,.234)]]
    add([(u,level(u,v)+.025,v) for u,v in quad],[(0,1,2,3)],'e8e4d7')
save("Estilo_Footway")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Estilo.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
