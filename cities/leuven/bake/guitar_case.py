"""Grote Markt. An open, waist-shaped guitar case and two-tone change, in metres.
blender -b --factory-startup --python cities/leuven/bake/guitar_case.py
"""
from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, save, turned, vertices, move

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# Lower bout, waist, upper bout, fingerboard and flared headstock.
outline = [
    (-.559,.016), (-.556,.056), (-.543,.097), (-.518,.138), (-.482,.169),
    (-.441,.188), (-.4,.2), (-.353,.205), (-.287,.205), (-.245,.194),
    (-.207,.178), (-.173,.157), (-.145,.147), (-.116,.143), (-.089,.146),
    (-.046,.161), (-.008,.166), (.026,.164), (.056,.153), (.081,.134),
    (.1,.108), (.112,.085), (.123,.077), (.139,.075), (.359,.066),
    (.4,.075), (.506,.078), (.533,.074), (.55,.062), (.558,.044), (.56,.021)
]
black, leather, edge, piping = "191621", "342730", "634339", "ecbd72"
brass, gold = "b97932", "ffdc84"
plum, velvet, nap, blush = "45102c", "82203a", "bd394d", "ed6b66"
lip, bed = .113, .046


def half(x):
    for (a, r), (b, s) in zip(outline, outline[1:]):
        if a <= x <= b:
            return r + (x-a)*(s-r)/(b-a)
    return 0


def tray(bottom, floor):
    # A continuous section, from outside the board, through the rolled
    # binding, over the stuffed cushion and down into the lining.
    section = [
        (.01,bottom,black), (.002,bottom+.004,edge), (0,bottom+.011,leather),
        (0,lip-.012,edge), (-.0015,lip-.009,black), (-.0015,lip-.006,piping),
        (0,lip-.003,brass), (.003,lip,edge), (.009,lip,black),
        (.011,lip-.004,plum), (.014,lip-.004,nap), (.018,lip-.002,blush),
        (.022,lip-.003,nap), (.026,lip-.008,velvet), (.027,floor+.008,plum),
        (.034,floor+.002,velvet), (.047,floor,nap),
    ]
    n = len(outline)
    prev = []
    for pad, y, colour in section:
        # Keep the contour closed at the two ends of the instrument.
        side = [(x*(1-pad/.56), y, r*(1-pad/max(.063,r))) for x,r in outline]
        row = side + [(x,h,-z) for x,h,z in reversed(side)]
        if prev:
            # Follow both sides around the bends, including the two end caps.
            for i, p in enumerate(prev):
                j = (i+1) % (2*n)
                add([p,prev[j],row[j],row[i]], [(0,1,2,3)], colour)
        else:
            for i in range(n-1):
                add([row[i], row[i+1], row[-i-2], row[-i-1]], [(3,2,1,0)], black)
        prev = row
    for i in range(n-1):
        add([row[i],row[i+1],row[-i-2],row[-i-1]],[(0,1,2,3)], "a22d45")


tray(.003,bed)
# Neck support, accessory box with pull tab, leather strap.
box(.157,.071,0,.064,.053,.103,velvet)
box(.157,.098,0,.065,.008,.102,nap)
box(.306,.057,0,.213,.023,.082,plum)
box(.306,.071,0,.211,.005,.081,velvet)
box(.23,.075,0,.035,.003,.022,edge)
turned(.229,.076,0,[(0,.005),(.002,.003)],gold,10)
for x in [-.365,-.028,.476]:
    z = half(x)
    box(x,.079,z,.037,.063,.01,brass)
    box(x,.081,z+.006,.026,.037,.007,leather)
    box(x,.09,z+.011,.019,.035,.006,gold)
    rod((x-.017,.071,z+.016),(x+.017,.071,z+.016),.005,brass)
# Arched carrying handle.
for x in [.158,.343]:
    z = half(x)
    box(x,.06,z,.045,.047,.015,brass)
    box(x,.06,z+.012,.023,.027,.014,black)
    rod((x,.06,z+.01),(x,.06,.113),.007,gold)
    rod((x,.06,.113),(x+(.251-x)*.24,.06,.14),.012,edge)
rod((.18,.06,.14),(.321,.06,.14),.014,leather,12)
for x in [.181,.319]:
    rod((x-.004,.06,.14),(x+.004,.06,.14),.015,brass,12)
for x in [-.344,-.291]:
    box(x,.091,-.205,.039,.043,.007,brass)
    rod((x-.021,lip,-.208),(x+.021,lip,-.208),.006,gold)
# Two leather checks prevent the lid falling all the way open.
for x in [.007,.434]:
    z = half(x)
    a, b = (.086,-z), (lip+(.205-z)*.966, -.209-(.205-z)*.259)
    # A folded check with stitched edges and a brass rivet at the base.
    mid = ((a[0]+b[0])/2-.028, (a[1]+b[1])/2)
    for (y0,z0),(y1,z1) in [(a,mid),(mid,b)]:
        add([(x-.014,y0,z0),(x+.014,y0,z0),(x+.014,y1,z1),(x-.014,y1,z1)],[(0,1,2,3)],edge)
        for t in [-.013,.013]:
            rod((x+t,y0,z0),(x+t,y1,z1),.001,piping,5)
    turned(x,.111,-z+.006,[(0,.006),(.004,.003)],gold,10)

start = len(vertices)
tray(.074,.096)
# Tufting on the lid with shaded diamond-shaped pillows and recessed studs.
for j in range(-4,5):
    for i in range(-7,8):
        x,z = .075*(i+.5*(j%2)), .0375*j
        if abs(z)+.0375 > min(half(x+dx) for dx in [-.038,0,.038])-.031:
            continue
        p = [(x+.0375*cos(t*pi/2),.0965,z+.0375*sin(t*pi/2)) for t in range(4)]
        p.append((x,.104,z))
        for t, colour in enumerate(["af3141","be3d50","aa2b42","94213d"]):
            add(p,[(t,4,(t+1)%4)],colour)
        if j%2 == 0:
            turned(x+.0375,.097,z,[(0,.003),(.002,.002)],brass,7)
# Fold away from the tips about the body-side piano hinge.
angle = 1.309
for i in range(start,len(vertices)):
    u,v,w = vertices[i]
    dy, dz = w-lip,-v-.205
    vertices[i] = (u, .205-sin(angle)*dy-cos(angle)*dz, lip+cos(angle)*dy-sin(angle)*dz)
save("Koffer")

# At pavement scale a little extra diameter keeps the two alloys and the
# raised numeral distinct even in the follow camera.
def coin(r, rim, centre, n=20):
    turned(0,0,0,[(-.0022,r-.001),(-.0014,r),(.0014,r),(.0022,r-.001)],rim,n)
    turned(0,0,0,[(-.0024,r*.67),(.0024,r*.67)],centre,n)


for x,z,r,ring,centre in [
    (-.428,-.03,.019,brass,"fff3cc"), (-.39,-.06,.016,"ed9b66","ffbc7b"),
    (-.36,-.026,.022,gold,"e5edfe"), (-.447,.066,.015,"da7950","ef936d"),
    (-.409,.049,.021,"d4d7e1",gold), (-.266,.106,.019,gold,"fff4b7"),
    (-.272,-.119,.022,"fee682","edf6fa"), (-.076,-.084,.018,brass,gold),
    (-.047,.015,.022,gold,"fff7ca"), (-.013,.044,.014,"e49051","fbb275"),
    (.039,-.042,.02,"efe9eb",gold),
]:
    turned(x,bed+.0002,z,[(0,r+.004),(.0005,r)],plum,16)
    start = len(vertices)
    coin(r,ring,centre)
    move(start,x,bed+.003,z)
save("Wisselgeld")

coin(.023,"ffc74a","e5efff",32)
# Reeding in groups of four and raised relief on both faces.
for j in range(32):
    if j%8 >= 4:
        continue
    start = len(vertices)
    box(0,0,.0229,.001,.0035,.0006,gold)
    move(start,0,0,0,j*pi/16)
for side in [-1,1]:
    y = side*.0026
    box(.001,y,0,.003,.0006,.02,brass)
    box(0,y,.009,.012,.0006,.002,brass)
    rod((.001,y,-.009),(-.005,y,-.005),.0014,brass)
    for j in range(12):
        a = j*pi/6
        turned(.018*cos(a),side*.002,.018*sin(a),[(-.0005,.0011),(.0005,.0011)],"fff8c4",6)
save("Munt")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/GitaarKoffer.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
