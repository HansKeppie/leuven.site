"""blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/koerier.py

Leuven parcel van. Sprung-frame metres, +X forward, +Y up, glass cab
and opening door supplied by van.ts. Axles are at +/- 1.68 m.
"""

from math import cos, sin, pi, sqrt
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, save, sign

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
cream, ink, enamel, brass = "dedbc6", "193a46", "155363", "f7b454"
orange, black, steel, tyre = "d26533", "19242b", "bac9ce", "25282d"


def skin(rows, colour):
    """Connect successive cross sections, wound looking down the bonnet."""
    n = len(rows[0])
    faces = []
    for i in range(len(rows) - 1):
        for j in range(n):
            a = i * n + j
            b = i * n + (j + 1) % n
            faces.append((a, b, b + n, a + n))
    faces += [list(range(n-1, -1, -1)), list(range(len(rows)*n-n, len(rows)*n))]
    add(sum(rows, []), faces, colour, len(faces) - 2)


def rounded(x, y, z, w, h, d, r, colour):
    # Vertical edge radii and a small shoulder at the folded cap.
    rows = []
    for u, inset in ((-w/2, r*.45), (-w/2+r*.45, 0), (w/2-r*.45, 0), (w/2, r*.45)):
        row = []
        for i in range(4):
            for j in range(3):
                angle = (i+j/2)*pi/2
                a = y + (h/2-r)*(1 if i in (0,3) else -1) + (r-inset)*cos(angle)
                b = z + (d/2-r)*(1 if i < 2 else -1) + (r-inset)*sin(angle)
                row.append((x+u,a,b))
        rows.append(row)
    skin(rows, colour)


# Separate front and rear wings. The gap retains the full driver door
# swing, step, seat and footwell of the street rig.
for side in [-1, 1]:
    sections = [1.27, 1.29]
    sections += [1.68 - .386*cos(i*pi/20) for i in range(21)]
    sections += [2.08, 2.19, 2.29, 2.36, 2.398]
    rows = []
    for u in sections:
        arch = abs(u-1.68)
        bottom = .326+sqrt(max(0,.387**2-arch**2)) if arch<=.387 else .20
        top = (1.01 if side<0 else 1.09 - max(0, u-1.49)*.232)
        end = max(0,u-2.19)/.21
        width = .91-.121*end**2
        ring = [(top,0),(top-.015,width-.095),(top-.059,width-.025),
                (top-.114,width),(bottom+.036,width),(bottom,width-.026),(bottom,0),
                (bottom,-width+.026),(bottom+.036,-width),(top-.114,-width),
                (top-.059,-width+.025),(top-.015,-width+.095)]
        rows.append([(u*side,y,z) for y,z in ring])
    skin(rows[::side],cream)

# Double-skin load bay, rolled roof shoulder and swage lines.
rounded(-1.345,1.467,0,1.962,1.297,1.841,.092,cream)
rounded(-.745,.517,0,1.117,.681,1.795,.037,cream)
rounded(-.54,2.095,0,3.535,.136,1.811,.061,cream)
for z in [-.69,-.47,-.235,0,.235,.47,.69]:
    rounded(-.597,2.164,z,3.21,.025,.052,.011,cream)
for s in [-1,1]:
    a = 0 if s==1 else pi
    # Deep blue recessed panel, warm double stripe and the spire over a parcel.
    z=s*.924
    box(-1.346,1.53,z,1.867,.969,.018,enamel)
    box(-1.346,1.129,s*.936,1.866,.148,.014,ink)
    box(-1.346,1.024,s*.936,1.868,.048,.014,orange)
    box(-1.346,1.218,s*.937,1.866,.011,.014,brass)
    x=-1.349-s*.612
    for i in range(3):
        box(x+s*(-.134+.104*i),1.575,s*.941,.07,.29+i*.085,.011,brass)
    rod((x+s*.074,1.87,s*.941),(x+s*.074,1.96,s*.941),.008,cream)
    for i in [-1,1]:
        rod((x,1.318,s*.947),(x+i*.204,1.416,s*.947),.026,orange)
    sign('VAART',-1.346+s*.245,1.716,s*.944,1.10,.244,'fff1d2',a)
    sign('KOERIER',-1.346+s*.245,1.423,s*.944,1.075,.154,'ffdb9e',a)
    sign('LEUVEN',-1.346,1.136,s*.947,.633,.082,'f7e9ca',a)
    # Split rear door pair, seam, hinges and handle recess.
    rounded(-2.328,1.459,s*.425,.044,1.146,.809,.031,cream)
    box(-2.356,1.323,s*.424,.015,.326,.807,enamel)
    box(-2.356,1.099,s*.424,.015,.065,.807,orange)
    for y in [1.171,1.822]:
        box(-2.366,y,s*.825,.052,.077,.131,ink)
    for z in [.72,.815]:
        box(-2.36,1.032,s*z,.029,.127,.046,brass)
    sign('VAART' if s<0 else 'KOERIER',-2.37,1.333,s*.426,.615,.134,'fff1d2',-pi/2)
    box(-2.366,1.635,s*.153,.056,.073,.22,black)
    box(2.397,.342,s*.79,.058,.164,.083,ink)
box(-2.347,1.47,0,.021,1.184,.028,ink)
save("Coachwork")

# Protective mouldings, inset grille, lamp housings and wheel arch seals.
for s in [-1,1]:
    rounded(s*2.381,.32,0,.152,.227,1.69,.06,black)
    for q in [-1,1]:
        for i in range(18):
            def lip(j):
                a=j*pi/18
                return s*1.68+.386*cos(a),.326+.386*sin(a),q*.905
            rod(lip(i),lip(i+1),.019,black,6)
        rounded(s*2.378,.674,q*.598,.109,.195,.402,.047,ink)
        box(s*2.381,.378,q*.597,.15,.058,.226,"38434a")
rounded(2.396,.683,0,.104,.263,.733,.072,black)
rounded(-2.405,.68,0,.051,.172,.72,.034,black)
save("Bumpers")

for i in range(4):
    box(2.455,.602+.053*i,0,.017,.012,.649,steel)
for s in [-1,1]:
    box(s*2.466,.45,0,.014,.113,.487,"ecedda")
    box(s*2.475,.45,s*.222,.01,.111,.042,"3b5796")
    sign('1-KVR-072',s*2.481,.45,0,.351,.061,'84222d',s*pi/2)
    for q in [-1,1]:
        box(s*2.435,.73,q*.601,.012,.027,.337,steel)
save("Trim")

for s in [-1,1]:
    for q in [-1,1]:
        lens="f7f3d9" if s>0 else "dc202f"
        box(s*2.446,.69,q*.60,.018,.034,.331,lens)
        box(s*2.446,.654,q*.751,.018,.089,.026,lens)
        box(s*2.446,.63,q*.575,.018,.037,.204,lens)
        if s<0:
            box(-2.363,1.973,q*.698,.026,.057,.217,lens)
    save("Headlamps" if s>0 else "Taillights")

# One reusable wheel with a rolled sidewall, six stud holes and hubcap.
def tyre_ring(r0,r1,z0,z1,col):
    rows = []
    for z,r in [(z0,r0),(z1,r1)]:
        rows.append([(r*cos(i*pi/20),r*sin(i*pi/20),z) for i in range(40)])
    skin(rows,col)


tyre_ring(.292,.326,-.111,-.085,tyre)
tyre_ring(.326,.326,-.085,.085,tyre)
tyre_ring(.326,.286,.085,.112,tyre)
tyre_ring(.214,.202,.111,.127,steel)
tyre_ring(.174,.169,.128,.132,"79838a")
tyre_ring(.102,.083,.132,.153,steel)
tyre_ring(.058,.058,.153,.157,ink)
for i in range(12):
    a=pi*i/6
    x=.143*cos(a)
    y=.143*sin(a)
    rod((x,y,.131),(x,y,.136),.018,black,8)
    if i%2:rod((x*.55,y*.55,.14),(x*.55,y*.55,.157),.011,black,6)
save("Wheel")
wheel=bpy.data.objects["Wheel"]
for x in [-1.68,1.68]:
    for z in [-.766,.766]:
        obj=wheel if x<0 and z<0 else wheel.copy()
        if obj!=wheel:bpy.context.collection.objects.link(obj)
        obj.name=("Front" if x>0 else "Rear")+("Right" if z>0 else "Left")
        obj.location=(x,-z,.326)
        obj.rotation_euler.z=0 if z>0 else pi

bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Koerier.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
