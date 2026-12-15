"""Haute Coiffure Sizoo, Louis Melsensstraat 10 at Lepelstraat.
blender -b --factory-startup --python cities/leuven/bake/sizoo.py
"""
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# Local X goes right along each elevation. The three exterior faces meet
# just outside the original tile, where the bevel only spans one metre.
left, right, cap = -8.06, 4.25, 14.37
front = (left, .47, 0)
cut = (right, .47, atan2(1.67,1.52))
side = (5.77, -1.2, pi/2 + atan2(.36,5.3))
width = hypot(1.52,1.67)
length = hypot(.36,5.3)
walls = [(front, right-left), (cut,width), (side,length)]
stone, shadow, trim = "d7c3a7", "806859", "f2e6d7"
white, dark, sill, steel = "e8e4de", "1a1b22", "938980", "544941"
plum, wine = "422330", "794352"
gold = "f5cd7a"
cornice = "eee9df"


def place(start, wall):
    x,z,a = wall
    move(start,x,0,z,a)


def arch(x,y,w,h,z,col):
    # Half elliptical infill, from the spring line to the crown.
    pts=[(x+w*.5*cos(j*pi/24),y+h*sin(j*pi/24),z) for j in range(25)]
    add(pts,[list(range(25))],col)


def course(x,y,w,h,z,thick,colour,segments=22):
    for j in range(segments):
        a,b = (j+.018)*pi/segments, (j+.982)*pi/segments
        pts = [(x+(.5*w+t)*cos(p),y+(h+t)*sin(p),q)
               for q in (z-.105,z) for t,p in [(0,a),(thick,a),(thick,b),(0,b)]]
        col = colour if isinstance(colour,str) else colour[j%len(colour)]
        add(pts, [(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],col)


def plaque(x,y,z,w,word):
    box(x,y,z,w,.209,.037,"28385f")
    box(x,y,z+.022,w-.018,.191,.013,"526e9e")
    sign(word,x,y,z+.031,w-.058,.097,"f5f2e6")


for i,(wall,w) in enumerate(walls):
    start = len(vertices)
    box(w/2,cap/2-.37,-.385,w,cap+.74,.77,"b45637" if i!=1 else "b75939")
    place(start,wall)
    if i == 0:
        # The x+z coordinate is nearly constant along Lepelstraat.
        save("Sizoo_Diagonal")
save("Sizoo_Brick")

for wall,w in walls:
    start=len(vertices)
    box(w/2,-.164,.017,w+.02,1.228,.069,"98908a")
    box(w/2,.446,.039,w+.03,.052,.082,"b6afa4")
    for y,h in [(.75,.134),(2.62,.178),(4.53,.125),(7.16,.116),(9.132,.12),(12.133,.117),(13.433,.148)]:
        box(w/2,y,.012,w+.012,h,.038,stone)
    for y,z,h,d,col in [(13.53,.012,.074,.15,shadow),(13.65,.042,.113,.211,stone),
                        (14.084,.141,.15,.644,trim),(14.198,.138,.093,.704,sill),
                        (14.29,.155,.137,.773,cornice),(14.381,.172,.074,.814,steel)]:
        box(w/2,y,z,w+max(.04,z*2.7),h,d,col)
    n=round(w/.528)
    for j in range(n):
        x=(j+.5)*w/n
        box(x,13.858,.121,.094,.344,.302,cornice)
        box(x,13.951,.291,.102,.136,.182,stone)
    place(start,wall)
save("Sizoo_Bands")

# Three upper bays in the lane, a single pair on the cut, two over
# the shop windows along Louis Melsensstraat. The middle window of
# the narrow house starts lower and has a high fanlight.
bays=[(front,1.38,1.37),(front,4.104,1.386),(front,9.023,1.629),(cut,width/2,1.274),
      (side,1.349,1.425),(side,3.994,1.439)]
glazing=[]
for wall,x,w in bays:
    start=len(vertices)
    staggered = wall==front and x==4.104
    for level,y in enumerate([4.536,9.15]):
        if staggered:
            y-=1.085
        h=3.106 if not level else 2.946
        box(x,y+h/2,.062,w+.218,h+.127,.062,dark)
        box(x,y-.04,.143,w+.354,.132,.308,sill)
        box(x,y+.019,.175,w+.365,.039,.249,stone)
        for t in [-.5,0,.5]:
            off=0 if t!=0 else .646
            box(x+t*w,y+(h-off)/2,.132,.074,h-off,.097,white)
        for b in [.055,h-.691,h-.041]:
            box(x,y+b,.132,w,.083,.093,white)
        if level==0 or staggered:
            arch(x,y+h,w+.17,.171,.098,dark)
            course(x,y+h,w+.142,.162,.126,.177,["843e2a","a95836","984d2d"])
            box(x,y+h+.254,.129,.19,.207,.089,stone)
        else:
            box(x,y+h+.119,.068,w+.237,.144,.171,stone)
        glazing.append((wall,x,y,w,h))
    if staggered:
        box(x,12.075,.079,w+.153,.501,.09,steel)
        for s in [-1,1]:
            box(x+.25*s*w,12.075,.137,w*.471,.388,.031,"5d646f")
    place(start,wall)
for wall,w in walls:
    start=len(vertices)
    xs = [4.996,.105] if wall==front else [.095] if wall==side else []
    for x in xs:
        rod((x,-.52,.092),(x,14.078,.092),.051,steel,10)
        for y in (.63,3.514,6.851,10.774,13.564):
            box(x,y,.081,.168,.085,.168,"705443")
    place(start,wall)
save("Sizoo_Upper")

for wall,x,y,w,h in glazing:
    start=len(vertices)
    box(x,y+h/2,.099,w-.026,h-.05,.023,"546375")
    place(start,wall)
for wall,x,w in [(front,9.023,1.766),(side,3.994,1.652)]:
    start=len(vertices)
    box(x,1.254,.111,w,1.369,.012,"222630")
    place(start,wall)
save("Sizoo_Glass")

# Ground floor. Reveal depth increases from the pane out to the cream
# stone hood. The diamond-cut knuckles and keystones span both streets.
door_width = 1.324
lights=[
    (front,1.34,1.32,.014,.657), (front,9.023,1.788,.576,.809),
    (cut,width/2,door_width,-.09,.631),
    (side,1.349,1.695,.524,.776), (side,3.994,1.671,.523,.768)
]
for wall,x,w,y,rise in lights:
    start=len(vertices)
    y0 = 2.621
    box(x,(y0+y)/2,.056,w+.081,y0-y,.102,dark)
    arch(x,y0,w+.089,rise,.111,dark)
    course(x,y0,w+.071,rise,.158,.205,["914126","ae5431","a44b2a","964829"])
    course(x,y0,w+.467,rise+.192,.191,.057,stone,36)
    box(x,y0+rise+.152,.202,.211,.266,.103,stone)
    for s in [-1,1]:
        a=x+s*(w/2+.247)
        box(a,y0,.128,.145,.186,.155,stone)
        turned(a,y0-.151,.181,[(0,.026),(.086,.073),(.141,.058),(.211,.081)],stone,9)
        box(x+s*(w/2+.086),(y0+y)/2,.084,.085,y0-y,.069,"703321")
    box(x,y-.033,.143,w+.161,.104,.32,stone if wall!=cut else sill)
    if y>.22:
        box(x,.15,.062,.64,.242,.043,dark)
        for j in range(9):
            box(x+(j-4)*.068,.15,.091,.014,.238,.04,steel)
    place(start,wall)
save("Sizoo_Arches")

start=len(vertices)
x=width/2
box(x,-.307,.109,door_width+.163,.319,.364,sill)
for s in [-1,1]:
    box(x+.604*s,1.237,.156,.121,2.729,.121,white)
for y in [-.012,2.573]:
    box(x,y,.156,door_width,.147,.122,white)
box(x,1.284,.111,1.1,2.47,.049,"201822")
for j in range(15):
    box(x+(j-7)*.069,.764,.139,.069,1.435,.012,plum if j%2==0 else "542d39")
for y in [1.029,1.543]:
    rod((x+.493,y,.177),(x+.493,y,.312),.022,steel)
rod((x+.493,1.012,.311),(x+.493,1.56,.311),.022,trim,10)
box(x-.362,1.511,.164,.186,.295,.017,"d7d2ca")
for i in range(5):
    box(x-.361,1.574-i*.033,.174,.129,.01,.004,"776871")
box(x,3.948,.039,.47,.3,.072,"d8b497")
place(start,cut)
save("Sizoo_Entrance")

# Glazed side entrance, stair window and the second arch further west.
start=len(vertices)
x=4.104
box(x,1.312,.067,1.376,2.638,.125,steel)
box(x,1.238,.142,1.244,2.547,.067,"9eb4b9")
for t in [-.588,0,.588]:
    box(x+t,1.238,.184,.049,2.541,.042,white)
for y in [.447,2.48]:
    box(x,y,.185,1.239,.068,.064,white)
box(x,.194,.204,1.196,.438,.057,"bdc6c7")
box(x-.252,.276,.239,.36,.065,.044,steel)
arch(x,2.623,1.34,.198,.124,dark)
course(x,2.623,1.341,.198,.166,.146,"873a25")
box(x,2.89,.187,.18,.154,.055,stone)
for dx in [-.51,0,.51]:
    box(1.34+dx,1.361,.138,.073,2.489,.098,white)
box(1.34,.447,.122,1.062,.799,.036,"603d2e")
box(1.34,1.608,.122,1.071,1.472,.036,"474444")
for y in [.813,2.366]:
    box(1.34,y,.16,1.084,.079,.077,white)
place(start,front)
save("Sizoo_Wing")

# Red pleated curtains, shampoo bottles and a row of copper-topped jars.
for wall,x,w in [(front,9.023,1.788),(side,3.994,1.671)]:
    start=len(vertices)
    for i in range(24):
        u=x+(i-11.5)*w/24
        top=2.588+.753*max(0,1-((u-x)/(.5*w))**2)**.5
        box(u,(1.94+top)/2,.118,w/24,top-1.94,.014,[plum,"7a444a","985e57","6b3b40"][i%4])
    for y in ([1.726] if wall==front else [.69,1.068,1.45,1.82]):
        box(x,y,.138,w-.077,.036,.105,steel)
        for j in range(11):
            a=x+(j-5)*.136
            h=.119+(j%3)*.039
            jar=["eee1cd","c27d60","ddd7c1","8faec2","76959d","ae6876","ecdfbf"][(j//2+round(y*6))%7]
            turned(a,y+.016,.159,[(0,.038),(h-.025,.039),(h,.026)],jar,9)
            turned(a,y+h+.015,.159,[(0,.023),(.026,.021)],gold,8)
    place(start,wall)
save("Sizoo_Shelves")

# An original gold-on-black fashion illustration on the first Louis
# Melsensstraat pane. Sweep the locks as ribbons over the figure.
start=len(vertices)


def paint(shape,z,col):
    add([(x,y,z) for x,y in shape],[tuple(range(len(shape)))],col)


def lock(a,b,c,d,thickness,z,col):
    def cubic(t):
        return [a[i]*(1-t)**3+3*b[i]*(1-t)**2*t+3*c[i]*(1-t)*t*t+d[i]*t**3 for i in [0,1]]
    pts=[]
    for i in range(17):
        t=i/16
        x,y=cubic(t)
        x1,y1=cubic(t+.001)
        radius=thickness*(.02+sin(pi*t)**.7)
        scale=radius/max(.000001,hypot(x1-x,y1-y))
        pts.extend([(x+s*(y-y1)*scale,y+s*(x1-x)*scale,z) for s in [-1,1]])
    add(pts, [(i,i+1,i+3,i+2) for i in range(0,32,2)],col)


paint([(-.775,.56),(-.715,.755),(-.362,.96),(-.089,1.011),(.211,1.409),
       (.326,1.014),(.644,.944),(.782,.756),(.804,.561)],.123,"b77132")
paint([(-.361,.96),(.211,1.41),(.326,1.014),(.644,.944),(.256,.84),(-.127,.787)],.124,"e6a650")
paint([(.014,1.474),(.079,1.253),(-.045,1.119),(.225,1.216),(.353,1.593)],.125,"92462a")
for i in range(13):
    x=-.691+.115*i
    curl=.417*sin(i*1.417)
    tip=(x+curl*.32,2.557+.49*cos(x*2.15)+.215*sin(i*2.3))
    lock((.154,1.621),(x*1.78+curl,1.76),(x*.39-curl,2.698+.028*i),
         tip,.095,.126+i*.0006,
         ["945120","bd6d23","edb24d","ffdb8d","d98c35"][i%5])
    lock((.123,1.649),(x*1.79+curl,1.946),(x*.39-curl,2.71+.028*i),
         tip,.015,.136+i*.0006,"ffda74")
paint([(-.412,1.859),(-.302,2.052),(-.1,2.185),(.153,2.167),(.348,1.963),
       (.336,1.674),(.123,1.419),(-.091,1.287),(-.27,1.369),(-.303,1.481),
       (-.396,1.503),(-.372,1.567),(-.407,1.578),(-.405,1.624),(-.502,1.677),
       (-.386,1.783)],.148,"ffca69")
paint([(-.38,1.815),(-.221,1.974),(.139,2.028),(.137,1.798),(-.208,1.642),
       (-.31,1.677)],.15,"e6a24d")
paint([(-.417,1.581),(-.316,1.571),(-.396,1.509),(-.363,1.559)],.151,"7e302b")
lock((-.402,1.873),(-.281,1.946),(-.198,1.931),(-.102,1.841),.021,.151,"59301b")
lock((-.393,1.83),(-.354,1.737),(-.19,1.775),(-.124,1.797),.017,.151,"422218")
for i in range(6):
    lock((.017,2.276),(.008+.177*i,1.987),(-.282+.146*i,1.316),(.467+.064*i,.716+.121*i),
         .066,.156+i*.001,["98511c","c8782b","e6972a","ffc758","edaf41","ffe896"][i])
move(start,1.349,0,0)
place(start,side)
save("Sizoo_Poster")

# The name is stacked in the dark transom. Leave the corner entrance
# clear of the two pots and the portable winter decorations.
start=len(vertices)
for word,y,w in [("HAUTE",3.092,.471),("COIFFURE",2.953,.726),("SIZOO",2.813,.469)]:
    sign(word,width/2,y,.16,w,.129,"f8ede6")
sign("Great Lengths",width/2,1.261,.167,.708,.111,"dddad1")
place(start,cut)
start=len(vertices)
plaque(11.286,3.575,.079,1.031,"Lepelstraat")
place(start,front)
start=len(vertices)
plaque(.917,3.819,.071,1.239,"Louis Melsensstraat")
place(start,side)
save("Sizoo_Sign")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Sizoo.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
