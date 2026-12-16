"""Het Vertier, Kapelstraat 20, Herent.
blender -b --factory-startup --python cities/leuven/bake/vertier.py
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(299)
post, iron, lead, pewter = "8f8779", "2e2729", "494748", "9a968f"
sun, straw, cream, plum, claret = "e0b163", "eed198", "efe2be", "421e2a", "a62e44"
slate, indigo, black, paper, door = "54515c", "2c2947", "2e2a2a", "f7f3e7", -2.874
left, bend, join, right = -14.388, -4.435, -.51, 7.708
north = -atan2(3.471, 9.953)
east = atan2(17.467, 1.032)
run = hypot(3.471, 9.953)


def grade(x, d):
    return min(.18+.013*x+.003*d, max(.0058-.0014*x-.0058*d, -.015+.0063*x-.0077*d))


def face(points, col):
    add(points, [tuple(range(len(points)))], col)


def panel(x, d, outline, col):
    face([(x+u,y,d) for u,y in outline], col)


def beam(a, b, d, h, depth, col):
    x, y = a
    u, v = b
    box((x+u)/2,(y+v)/2,d,hypot(x-u,y-v),h,depth,col,atan2(v-y,u-x))


def shell(plan, height, col):
    n = len(plan)
    add([(x,y,d) for y in [-.477, height] for x,d in plan],
        [(i, (i+1) % n, (i+1) % n+n, n+i) for i in range(n)] +
        [list(range(n-1,-1,-1)),list(range(n,2*n))], col)


def barn(start):
    move(start,bend,0,-.015,north)


def side(start):
    move(start,right,0,-.023,east)


# The northern wing and entrance share a low eave. Leave an opening
# in the straight portion to recess the red door and fixed side light.
brick, house = "9c685f", "876965"
shell([(left,-3.486),(bend,-.015),(-3.692,-5.783),(-12.88,-8.473)],2.993,brick)
shell([(bend,-.015),(door-.695,-.015),(door-.695,-.375),(door+.69,-.375),
       (door+.69,-.015),(join,-.015),(-.19,-5.655),(-3.692,-5.782)],2.992,brick)
box(door,2.786,-.101,1.425,.409,.172,brick)
shell([(join,-.028),(right,-.023),(8.74,-17.49),(.492,-17.32)],4.563,house)
gable = (join+right)/2
for x,d in [(gable,-.024),(gable+1.013,-17.401)]:
    panel(x,d,[(-4.11,4.545),(0,7.284),(4.109,4.545)],house)
save("Vertier_Arcade")

# Three connected ridges. Clay pantiles on the bent stable, a high
# charcoal roof on the house and a row of panels along the south pitch.
for t in [-1,1]:
    face([(gable,7.36,.117),(gable+1.033,7.36,-17.688),
          (gable+1.033+t*4.321,4.506,-17.688),(gable+t*4.321,4.506,.117)],"544f55")
ridge = [(-13.642,-5.938),(-4.018,-2.841),(-.257,-2.841)]
for edge in [[(-14.627,-3.243),(-4.489,.254),(-.341,.254)],
             [(-12.935,-8.721),(-3.721,-5.987),(-.098,-5.907)]]:
    for k in [0,1]:
        a, b = edge[k:k+2]
        p, q = ridge[k:k+2]
        face([(a[0],3.199,a[1]),(b[0],3.199,b[1]),(q[0],4.471,q[1]),(p[0],4.471,p[1])],
             "c3805d" if k == 0 else "b67557")
save("Vertier_Tile")

# Weathered wooden fascia changes direction above the last floral roundel.
i = len(vertices)
box(-run/2,3.027,.073,run+.221,.273,.314,"856b55")
for k in range(3):
    for j in range(5):
        box(-run+(j+.5)*run/5,2.948+k*.088,.242,run/5-.019,.081,.017,
            rng.choice(["876954","ac8970","70594a","907763"]))
for k in range(54):
    rod((-k*.197,3.216,.282),(-k*.197+.082,4.483,-2.674),.031,"a96b51",6)
for x in [-8.157,-5.572,-3.151,-.228]:
    box(x,2.402,.046,.036,.426,.046,black)
    box(x,2.429,.043,.066,.059,.059,iron)
barn(i)
box((join+bend)/2,3.016,.093,join-bend+.063,.276,.296,"816757")
for k in range(34):
    box(bend+(k+.5)*.117,3.042,.243,.114,.293,.059,rng.choice(["a58a74","867365","8e7967"]))
for k in range(19):
    rod((join-k*.207,3.216,.247),(join-k*.207+.214,4.48,-2.831),.028,"ba7459",6)
for k in range(2):
    a,b = ridge[k:k+2]
    rod((a[0],4.45,a[1]),(b[0],4.45,b[1]),.081,"bd8060",8)
# Ochre render closes the north end of the stable. The side shield
# and tie strap sit well back from the edge of the road.
i = len(vertices)
panel(0,.044,[(-5.229,-.258),(0,-.258),(0,3.149),(-2.586,4.439),(-5.229,3.152)],"ccb397")
beam((-2.635,2.711),(-2.631,.442),.072,.053,.041,"926f5c")
box(-1.186,1.667,.096,.173,.197,.038,"446081",.076)
move(i,left,0,-3.486,-1.865)
for t in [-1,1]:
    beam((gable+t*4.247,4.472),(gable,7.309),.086,.164,.184,"acaa9d")
rod((gable,7.332,.081),(gable+1.032,7.332,-17.638),.084,lead)
box(gable,.076,.008,8.209,.583,.114,"afa398")
# Four flush roof panels. The opposite pitch has a single roof light.
i = len(vertices)
for k in range(4):
    a = 1.586+k*2.186
    def roof_panel(x,w,h,top,d,col):
        face([(x+u,4.747+(d+v)*.66+h,.045-(d+v)) for u,v in
              [(-w/2,0),(w/2,0),(w/2,top),(-w/2,top)]],col)
    roof_panel(a,2.121,0,1.455,.341,"252932")
    for j in [-1,1]:
        roof_panel(a+.522*j,1.003,.022,1.394,.371,"596070")
rod((0,4.497,.166),(17.65,4.497,.166),.104,"39373b")
rod((.071,-.12,.131),(.071,4.521,.131),.079,"545353")
box(8.749,.072,.036,17.521,.521,.098,"bcae9e")
side(i)
for trim, relief, col in [(.084,.02,"313139"),(0,.039,"a0afb4")]:
    # Follow the same skew and slope as the northern face of the roof.
    face([(gable+t*1.033-u,7.36-u*2.854/4.321+relief,.117-17.805*t) for u,t in
          [(3.49+trim,.15-trim/17.805),(3.49+trim,.213+trim/17.805),
           (2.31-trim,.213+trim/17.805),(2.31-trim,.15-trim/17.805)]],col)
save("Vertier_Timber")

# A blue side door and two narrow windows on the gravel drive.
blue, sill = "53678c","b7a688"
for x,w in [(2.032,.941),(4.347,.98),(5.642,.98)]:
    box(x,1.424,.049,w,1.383,.091,"697585")
side(0)
save("Vertier_Glass")
for x,w in [(2.032,.941),(4.347,.98),(5.642,.98)]:
    colour = blue if x < 3 else "716051"
    for t in [-1,1]:
        box(x+t*w/2,1.189,.109,.089,2.024,.108,colour)
    box(x,2.151,.110,w,.096,.098,colour)
    box(x,1.251,.11,w,.068,.106,colour)
    if x < 3:
        for j in range(6):
            box(x,j*.158+.314,.113,w-.06,.152,.093,blue)
        box(x-.337,1.066,.183,.092,.032,.039,iron)
        box(x,.214,.146,w+.088,.136,.383,sill)
    else:
        box(x,.702,.137,w+.133,.114,.324,sill)
        box(x,.921,.125,w-.071,.349,.067,"9f9691")
box(4.99,2.271,.112,2.793,.215,.149,sill)
for t in [-1,1]:
    box(4.99+t*1.287,1.431,.079,.127,1.519,.151,sill)
box(4.99,1.428,.085,.244,1.541,.187,sill)
# A shallow relieving arch over both stone lintels.
for j in range(25):
    a = (j-12)*.053
    box(4.99+2.169*sin(a),.648+2.169*cos(a),.037,.103,.191,.051,
        rng.choice(["ad7966","966d5c","c18b7c"]),-a)
box(9.751,1.36,.048,1.262,2.551,.063,plum)
box(9.751,2.697,.147,1.751,.141,.327,"99563e")
box(10.03,3.743,.074,.746,1.038,.056,black)
side(0)
save("Vertier_Drive")

# Recess, paired grey stone steps and hand-finished cream reveal.
for t in [-1,1]:
    box(door+.716*t,1.397,-.094,.202,2.623,.326,"e1c798")
    beam((door+.815*t,2.541),(door+.643*t,2.736),-.05,.094,.216,"eed2a4")
box(door,2.628,-.075,1.446,.223,.327,"ead1a2")
box(door,.091,.156,1.306,.127,.411,"766f6c")
box(door,.189,-.062,1.296,.167,.388,"938b7f")
for k in range(4):
    box(door+(k-1.5)*.328,.157,.234,.324,.039,.334,"827b76")
    box(door+(k-1.5)*.324,.286,-.021,.319,.035,.311,"918a7f")
box(door,1.375,-.24,1.285,2.156,.136,"671d2d")
for x,w in [(-.434,.296),(.214,.617)]:
    box(door+x,1.377,-.156,w,2.029,.065,"353236")
    for t in [-1,1]:
        box(door+x+t*(w+.081)/2,1.367,-.133,.089,2.108,.097,claret)
    for y in [.352,2.378]:
        box(door+x,y,-.132,w,.083,.101,claret)
box(door-.457,1.344,-.048,.309,.347,.214,"2c2020")
box(door-.457,1.529,-.007,.339,.056,.182,"34292a")
box(door-.457,1.568,.032,.227,.028,.091,"544647")
box(door-.206,1.732,-.081,.059,.149,.045,iron)
box(door-.129,1.295,-.055,.046,.241,.069,"b18a57")
box(door-.061,1.331,-.008,.172,.028,.038,"ccc1ac")
for j,n in enumerate("20"):
    x = door-.785+j*.096
    box(x,1.36,.087,.094,.146,.039,"ac724d")
    sign(n,x,1.359,.112,.071,.104,"f7cc85")
# A checkerboard of muted coloured inserts with tiny bottle silhouettes.
for i in range(5):
    for j in range(6):
        x,y = door-.024+i*.119, .569+.258*j
        box(x,y,-.111,.116,.252,.023,rng.choice(["788179","798578","727481","645664","9f997f"]))
        if (j*7+i*2)%4 != 0:
            pts = [(-.019,-.096),(-.023,-.067),(-.015,.013),(-.006,.043),(-.005,.098),
                   (.006,.098),(.008,.04),(.017,.018),(.021,-.085),(.013,-.096)]
            panel(x,-.097,[(u,v+y) for u,v in pts],rng.choice([black,"515959","c6ba96"]))
            box(x,y-.028,-.091,.028,.053,.003,"b4a988")
save("Vertier_Door")
for x,w in [(-.434,.296),(.214,.617)]:
    panel(door+x,-.085,[(-w/2,.403),(w/2,.403),(w/2,2.333),(-w/2,2.333)],"789199")
save("Vertier_Screen")

# Broken-tile rosettes. The narrow dark gaps between shards are mortar.
def shard(points,d,col):
    x = sum(u for u,y in points)/len(points)
    y = sum(v for u,v in points)/len(points)
    panel(0,d,[(x+.93*(u-x),y+.93*(v-y)) for u,v in points],col)


def band(a,b,n):
    span = (b-a)/n
    box((a+b)/2,.454,.014,b-a,.493,.045,"9e8d75")
    for j in range(n):
        x = a+(j+.5)*span
        box(x,.119,.017,span-.005,.391,.052,slate)
        def p(k,r):
            angle = 2*pi*k/16
            return x+r*cos(angle),.517+r*sin(angle)
        panel(x,.053,[(.063*cos(k*pi/6),.517+.063*sin(k*pi/6)) for k in range(12)],sun)
        for k in range(16):
            tip = p(k,.198/max(abs(cos(k*pi/8)),abs(sin(k*pi/8))))
            tip2 = p(k+1,.198/max(abs(cos((k+1)*pi/8)),abs(sin((k+1)*pi/8))))
            shard([p(k,.064),p(k+.813,.071),p(k+.43,.128)],.058,plum if k%2 else paper)
            shard([p(k,.083),tip,tip2,p(k+1,.09)],.051,rng.choice([sun,straw,cream,paper]))
            if k in [3,4,5]:
                shard([tip,tip2,(x+.034,.75+rng.uniform(-.021,.034))],.049,straw)


band(-7.659,0,19)
barn(0)
band(bend,door-.723,2)
band(door+.728,join,4)
# White figures on both jambs, with a round dark blue centre, ochre
# edging and a thin red stripe near the top.
for t in [-1,1]:
    def figure(x,y):
        return door+t*(.787+x),y
    levels = [(0,.331),(.341,.34),(.723,.151),(1.028,.319),(1.227,.215),
              (1.423,.308),(1.768,.224),(1.951,.177),(2.208,.006)]
    for k in range(1,len(levels)):
        a,w = levels[k-1]
        b,v = levels[k]
        corners = [figure(0,a),figure(w,a),figure(v,b),figure(0,b)]
        centre = figure((v+w)*.255,(a+b)/2)
        panel(0,.067,corners,"a1a1a6")
        for j in range(4):
            col = "606372" if k == 7 else rng.choice([paper,"f7f5f1","e6e5ec","e4e6f4"])
            shard([corners[j-1],corners[j],centre],.071,col)
    for k in range(16):
        a,b = k*pi/8,(k+1)*pi/8
        def arc(angle,r):
            return figure(.121+r*cos(angle),.981+r*sin(angle))
        shard([figure(.121,.981),arc(a,.209),arc(b,.209)],.083,rng.choice([indigo,"272638","242235"]))
        shard([arc(a,.209),arc(b,.209),arc(b,.245),arc(a,.245)],.079,"dfc483")
    box(door+.898*t,1.779,.087,.237,.025,.021,claret)
    shard([figure(.164,1.411),figure(.239,1.337),figure(.196,1.327)],.079,claret)
save("Vertier_Mosaic")

# Two wrought-iron brackets face both approaches. The red one bears
# the name. The narrower dark board hangs to the left of the lantern.
for t in [-1,1]:
    x = door+1.172*t
    box(x,2.553,.069,.061,.552,.057,iron)
    rod((x,2.356,.081),(x,2.356,.965),.022,iron,7)
    for u,v,r in [(.328,2.585,.182),(.623,2.473,.106),(.803,2.439,.075)]:
        def curl(i):
            a = i*pi/9
            return x,v+r*sin(a),u+r*cos(a)
        for k in range(18):
            rod(curl(k),curl(k+1),.012,iron,5)
    rod((x,2.818,.08),(x,2.376,.881),.016,iron)
    for z in [.314,.802]:
        rod((x,2.251,z),(x,2.387,z),.012,black)
    h = .327 if t == 1 else .185
    y = 2.273-h/2
    box(x,y,.556,.056,h+.037,.687,"574237")
    for s in [-1,1]:
        i = len(vertices)
        box(0,0,.033,.669,h,.021,"934c41" if t == 1 else "63554f")
        if t == 1:
            sign("Het",-.118,.081,.05,.182,.067,cream)
            sign("Vertier",0,-.013,.051,.572,.116,"f7e4c9")
            beam((-.279,-.112),(.264,-.099),.052,.011,.009,straw)
        else:
            sign("eet- & praatcafé",0,0,.052,.584,.068,cream)
        move(i,x,y,.556,s*pi/2)
# Tapered lamp high enough to pass underneath.
box(door,2.591,.147,.072,.191,.316,iron)
turned(door,2.577,.311,[(0,.046),(.047,.076),(.181,.117),(.21,.117)],"cbb381",6)
turned(door,2.759,.311,[(0,.148),(.026,.146),(.099,.047),(.141,.026)],iron,6)
for a in range(6):
    c,s = cos(a*pi/3),sin(a*pi/3)
    rod((door+.076*c,2.615,.311+.076*s),(door+.113*c,2.778,.311+.113*s),.009,black)
save("Vertier_Brackets")

# Pole at the centre of the blank gable. Two service cables meet the
# wall. The two reflective red bands repeat on the short verge posts.
x = 3.809
box(x,3.713,.512,.227,7.751,.237,"988978")
rod((x-.128,.316,.617),(x-.128,7.509,.617),.017,iron)
for y in [1.238,2.637,4.251,5.651,6.771]:
    box(x,y,.512,.257,.034,.256,pewter)
for u,h in [(.372,4.119),(2.516,5.674)]:
    rod((x,h+.271,.512),(u,h,.091),.017,lead)
    rod((u,h,.091),(u-.103,h+.178,.032),.017,lead)
rod((x,7.472,.581),(x,7.602,1.663),.036,"888680")
box(x,7.568,1.748,.216,.132,.634,pewter)
box(x,7.492,1.789,.176,.041,.526,"e9e9d8")
for x,d in [(-12.596,-1.193),(-8.941,.145),(-5.204,1.073),(6.778,1.514)]:
    y = grade(x,d)
    box(x,y+.326,d,.146,.792,.146,post)
    for h in [.558,.637]:
        box(x,y+h,d,.149,.029,.149,"b54140")
    turned(x,y+.715,d,[(0,.104),(.039,.065)],post,4)
save("Vertier_Verge")

# The little apron of cobbles runs out through ground cover. Only
# the section aligned with the door is paved through to the street.
def ground(x, d, h=.031):
    return x,grade(x,d)+h,d


for k in range(9):
    d = .186*k+.087
    for j in range(12):
        x = door-1.228+.179*j+.056*(k%2)
        face([ground(x,d),ground(x+.174,d),ground(x+.174,d+.181),ground(x,d+.181)],
             rng.choice(["938882","a49b8b","908579","a2968a"]))
for x in [door-1.112,door-.696]:
    d = .618
    box(x,grade(x,d)+.04,d,.351,.019,.369,"b8b0a7")
    box(x,grade(x,d)+.052,d,.299,.014,.311,lead)
    turned(x,grade(x,d)+.058,d,[(0,.023),(.012,.023)],black,7)
save("Vertier_Footway")


def brink(x):
    return 1.362+.294*(x-bend) if x < bend else 1.362+.044*(x-bend)


def front(x):
    return min(-.037,-.015+(x-bend)*.3487)


for a,b in [(left,door-1.195),(door+.971,right)]:
    for i in range(45):
        x = a+(b-a)*i/45
        u = a+(b-a)*(i+1)/45
        face([ground(x,front(x)),ground(u,front(u)),ground(u,brink(u)),ground(x,brink(x))],"566035")
    for i in range(308):
        x = rng.uniform(a+.074,b-.074)
        d = rng.uniform(front(x)+.096,brink(x)-.079)
        v = rng.uniform(.097,.236)
        w = rng.uniform(.089,.207)
        loft([(x,grade(x,d),d,w,w*.861),(x+.029,grade(x,d)+v*.707,d,w*.756,w*.747),
              (x,grade(x,d)+v,d,w*.297,w*.314)],rng.choice(["6d763b","687243","5b693c","546333"]),5)
        for j in range(3):
            dx = rng.uniform(-.156,.156)
            face([ground(x,d,v*.466),ground(x+.019,d+.053,v*.627),
                  ground(x+dx,d+.078,v+.107)],rng.choice(["6d7944","879136","515431"]))
# Separate gravel drive along the south side. A clipped hedge and a
# green waste bin stand beside the two wheel tracks.
box(10.964,.949,-9.211,5.832,2.032,1.119,"536340")
box(13.716,.212,-4.866,.547,.539,7.543,"626b42")
for i in range(39):
    box(8.309+i*.14,rng.uniform(1.862,1.903),-9.212,.179,.214,1.108,"566640")
save("Vertier_Privet")

for i in range(18):
    d = -9.587+i*.604
    for a,b,col in [(7.853,13.512,"baa686"),(13.512,17.704,"758249"),(14.316,14.971,"a49c81"),(16.054,16.709,"9d957d")]:
        h = .041 if b-a < 1 else .026
        face([ground(x,z,h) for x,z in [(a,d),(b,d),(b,d+.606),(a,d+.606)]],col)
save("Vertier_Forecourt")

box(13.042,.606,-1.724,.739,.977,.676,"46644c")
box(13.042,1.126,-1.724,.82,.096,.767,"365240")
for t in [-1,1]:
    x = 13.042+t*.266
    rod((x-.054,.154,-1.915),(x+.054,.154,-1.915),.139,iron)
    box(x,.866,-1.376,.113,.111,.063,black)
save("Vertier_Bin")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Vertier.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
