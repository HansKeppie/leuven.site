"""Visitor gallery on Aarschotsesteenweg. The tour runs along local -Z.
Blender --background --factory-startup --python cities/leuven/bake/stella.py
"""

import sys
from pathlib import Path
from math import cos, sin, pi
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(1366)
end = 24
brick, shadow, cocoa, ivory = "ac5239", "2c3034", "512825", "f8edd2"
steel, silver, dark = "8e999c", "c6cfd0", "24232a"
red, deep, black, light = "ba2938", "801f31", "141d25", "ffffde"
gold, lit, mint = "dea453", "ffe4a3", "7ee6ba"
q = pi / 2


def bar(x, y, z, w, h, d, colour):
    box(x, y, z, w, h, d, colour)


def plaque(word, x, y, z, width, height, ink=ivory, angle=0):
    sign(word, x, y, z, width, height, ink, angle)


# A silver silo between paired brick wings. Its lower shell is sunk into
# the western block, while the collar and sign rise above the parapet.
for x, w in [(-10.56, 12.62), (10.56, 12.62)]:
    box(x, 4.65, 0.075, w, 10.1, 0.236, brick)
    box(x, 0.15, 0.216, w, 1.04, 0.19, "856d5e")
    box(x, 9.72, 0.09, w, 0.23, 0.49, shadow)
for i in range(7):
    x = 5.41 + 1.71 * i
    box(x, 4.612, 0.25, 1.22, 7.24, 0.24, cocoa)
    box(x, 4.61, 0.391, 1.03, 7.06, 0.067, "33505d")
    for j in range(7):
        box(x, 1.43+j*1.056, 0.45, 1.14, 0.063, 0.081, red)
    box(x, 4.59, 0.449, 0.065, 7.1, 0.064, red)
for x in [-15.25, -5.93]:
    box(x, 7.08, -0.75, 1.46, 14.96, 2.26, "905240")
    for i in range(10):
        box(x, 0.64+i*1.453, 0.396, 1.47, 0.056, 0.06, cocoa)
    box(x, 14.61, -0.72, 1.61, 0.16, 2.46, dark)
for h, r, cap in [(-.42, 4.13, 15.26), (15.26, 2.12, 18.27)]:
    turned(-10.59, h, -3.51, [(0, r), (cap-h-.18, r), (cap-h, r-.13)], steel, 52)
    turned(-10.59, cap-.14, -3.51, [(0,r+.04),(.13,r+.04)], dark,52)
for i in range(14):
    turned(-10.59, .25+i*1.105, -3.51, [(0,4.145),(.031,4.145)], silver,52)
for x,y,z,angle in [(-10.59,16.76,-1.23,0),(-8.34,16.76,-3.51,q),(-12.84,16.76,-3.51,-q)]:
    k=len(vertices)
    box(0,0,0,3.98,1.98,.084,red)
    for t in [-.904,.904]:box(0,t,.048,3.98,.044,.026,gold)
    plaque("STELLA",0,.353,.06,3.23,.54)
    plaque("ARTOIS",0,-.339,.06,3.2,.53)
    move(k,x,y,z,angle)
save("Silo")

# The frame on the shop mask overlaps the intact edges of the city mesh.
for side in [-1,1]:
    box(side*4.04,4.43,.208,.51,9.95,.685,brick)
    box(side*2.83,1.67,.27,2.38,3.41,.23,"33505d")
    for i in [1.65,2.75,3.82]:
        box(side*i,1.68,.37,.11,3.38,.16,black)
    box(side*2.77,1.146,.421,2.27,.046,.045,ivory)
    box(side*2.77,2.511,.421,2.27,.071,.045,ivory)
    for i in range(7):
        box(side*2.77,1.279+i*.021,.421,2.27,.011,.041,ivory)
box(0,6.52,.045,8.52,6.294,.346,brick)
for x in [-2.7,-.9,.9,2.7]:
    box(x,7.53,.252,1.61,2.72,.167,cocoa)
    box(x,7.53,.351,1.43,2.51,.063,"466276")
    for y in [6.91,7.94]:box(x,y,.397,1.48,.064,.043,red)
box(0,3.57,.82,8.79,.365,2.43,black)
box(0,3.51,2.07,8.8,.22,.11,gold)
box(0,4.38,2.025,8.01,1.39,.38,red)
plaque("STELLA ARTOIS",0,4.614,2.232,5.77,.407)
plaque("BROUWERIJ   /   BEZOEKERS",0,4.064,2.232,4.72,.229)
box(0,3.18,.094,3.17,.423,.271,deep)
plaque("WELKOM    20",0,3.18,.247,2.08,.209)
for side in [-1,1]:
    box(side*1.566,1.55,-.34,.115,3.1,1.43,black)
    box(side*1.507,1.55,-.34,.019,3.02,1.3,"37636b")
    for i in range(3):box(side*1.486,.99+.083*i,-.37,.019,.027,1.22,lit)
    rod((side*1.417,.93,-.7),(side*1.417,1.568,-.7),.027,gold)
    for h in [.93,1.568]:rod((side*1.417,h,-.7),(side*1.51,h,-.7),.023,gold)
    box(side*1.22,3.364,.882,1.51,.046,.084,light)
    # A blade sign readable along the footpath.
    box(side*3.93,2.58,1.154,.121,1.39,1.49,red)
    for face in [-1,1]:
        plaque("20",side*3.93+face*.069,2.74,1.154,.89,.54,light,face*q)
        plaque("BEZOEK",side*3.93+face*.069,2.184,1.154,1,.139,light,face*q)
# Low sloped sill between the mapped footway and the gallery.
add([(-1.59,0,0),(1.59,0,0),(1.59,-.153,1.43),(-1.59,-.153,1.43)],[(3,2,1,0)],"898477")
save("Bezoekers")

# Reception and the historic street mural. Use layered brick silhouettes
# for a stylised archival panorama, entirely drawn here.
box(0,-.056,-3.7,8.38,.112,7.4,"978977")
for i in range(13):
    box(0,.003,-.2-i*.58,8.34,.005,.012,"756859")
for side in [-1,1]:
    box(4.09*side,2,-3.73,.19,4.28,7.87,ivory)
    box(3.964*side,1.869,-3.85,.058,2.39,6.24,"ad997e")
    for i in range(14):
        z=-1.05-i*.428
        h=rng.uniform(.44,1.41)
        box(side*3.921,.779+h/2,z,.046,h,.414,rng.choice(["604e44","886f56","69584b"]))
        for u in [-.104,.104]:
            for n in range(int(h/.32)-1):
                box(side*3.885,.997+n*.28,z+u,.042,.163,.104,"c0af95")
    for i in range(3):
        box(side*3.861,1.776,-1.23-i*2.08,.041,2.023,.091,shadow)
    for i in [0,1]:
        box(side*3.847,.771+i*2.2,-3.85,.07,.07,6.31,cocoa)
    box(side*3.921,.115,-3.67,.16,.23,7.56,shadow)
    box(side*3.091,1.92,-7.39,2.076,4.04,.205,"d9d4c7")
    box(side*3.084,1.72,-7.242,1.64,1.981,.116,deep)
    plaque("1926" if side<0 else "LEUVEN",side*3.091,1.81,-7.16,1.26,.224)
box(0,3.51,-7.38,4.31,.739,.238,dark)
plaque("BROUWZAAL",0,3.45,-7.24,2.65,.336,lit)
box(0,3.714,-.176,8.12,.68,.119,deep)
plaque("UITGANG",0,3.685,-.25,2.1,.316,ivory,pi)
box(0,4.11,-3.67,8.28,.157,7.49,shadow)
for i in range(8):
    for x in [-2.61,0,2.61]:
        box(x,4.005,-.55-.91*i,2.573,.054,.881,black)
        if i%2==1: turned(x,3.941,-.55-.91*i,[(0,.097),(.056,.097)],light)
for x in [-1.12,1.12]:
    box(x,.008,-3.704,.046,.007,7.4,gold)
for z in [-2.3,-4.3,-6.3]:
    for s in [-1,1]:rod((s*.19,.012,z+.164),(0,.012,z-.069),.026,gold)
# Scarlet bench, welcome desk, guide vests and map.
box(-3.53,.456,-4.124,.142,.863,3.589,deep)
box(-3.21,.331,-4.124,.743,.282,3.583,red)
for i in range(6):box(-3.29,.706,-2.631-.6*i,.27,.54,.589,"de4439")
for z in [-2.32,-5.18]:
    box(3.04,.521,z,1.4,1.026,.108,cocoa)
box(3.146,.528,-3.75,1.673,1.078,2.934,red)
box(3.126,1.11,-3.75,1.84,.113,3.126,ivory)
plaque("ONTHAAL",2.287,.661,-3.75,1.86,.22,ivory,-q)
for i in range(9):box(2.536,1.185+i*.009,-2.734,.35,.008,.328,red if i%2 else ivory)
box(3.12,1.49,-4.06,.139,.653,.062,black)
box(3.12,1.721,-4.089,1.041,.583,.119,black)
for i in range(4):
    z=-2.56-i*.651
    box(3.846,1.663,z,.128,.817,.479,"d6df4c")
    for h in [1.448,1.584]:box(3.774,h,z,.031,.087,.494,ivory)
    rod((3.745,2.001,z),(3.745,2.111,z),.02,dark)
save("Onthaal")

# Visitors see the lower tiled hall through transparent panels from a
# timber promenade. The warm lights sit in round recesses above the flues.
wood=["b58150","c89255","c79661","b38a5f","d4a875"]
for i in range(29):box(-2.401+i*.169,-.069,-(end+7.4)/2,.167,.138,end-7.4,rng.choice(wood))
for i in range(13):box(-2.435+i*.39,.002,-7.48,.295,.004,.119,ivory)
box(2.413,1.95,-(end+7.4)/2,.177,4.075,end-7.4,ivory)
box(2.379,2.967,-(end+7.4)/2,.188,.77,end-7.4,"5a4638")
box(2.178,.269,-(end+7.4)/2,.396,.565,end-7.4,deep)
box(-2.362,.194,-(end+7.4)/2,.195,.462,end-7.4,black)
for i in range(8):
    z=-8.18-i*2.076
    box(-2.352,1.94,z,.086,3.48,.059,steel)
    box(.02,3.773,z,4.864,.076,2.046,shadow)
    for x in [-1.31,1.31]:
        turned(x,3.719,z,[(0,.066),(.033,.066)],light)
for y in [1.06,3.26]:box(-2.32,y,-(end+7.4)/2,.095,.082,end-7.4,silver)
box(0,1.94,-end,4.88,4.014,.163,deep)
plaque("STELLA",0,2.31,-end+.093,2.77,.52)
plaque("ARTOIS",0,1.643,-end+.093,2.68,.535)
box(-9.45,-.04,-16.49,14.4,.136,18.42,"3c434b")
for i in range(24):box(-9.548,.035,-7.561-i*.766,14.241,.009,.019,"86858a")
for i in range(19):box(-2.193-i*.757,.035,-16.49,.018,.009,18.42,"86858a")
box(-9.45,5.49,-16.49,14.4,.115,18.42,dark)
for z in [-7.323,-25.655]:box(-9.46,2.74,z,14.383,5.54,.169,ivory)
box(-16.53,2.74,-16.5,.15,5.52,18.48,ivory)
for j in range(6):
    z=-8.91-j*3.01
    box(-16.39,2.77,z,.167,4.86,2.399,"bbced2")
    for h in [.411,1.848,3.37,5.14]:box(-16.281,h,z,.157,.085,2.473,red)
    for t in [-1,0,1]:box(-16.277,2.773,z+t*1.186,.161,4.822,.095,red)
for x in [-5.71,-11.346]:
    for z in [-15.72,-21.849]:
        turned(x,5.338,z,[(0,1.963),(.089,1.998)],light,32)
        turned(x,5.233,z,[(0,2.095),(.104,2.164)],ivory,32)
        turned(x,5.198,z,[(0,1.93),(.036,1.964)],light,32)
save("Bezoekersgang")

for x in [-5.71,-11.346]:
    for z in [-15.72,-21.849]:
        turned(x,.03,z,[(0,1.812),(.079,1.915),(.59,1.915),(.721,1.852),(1.692,.319),(1.81,.247),(5.4,.247)],silver,48)
        for h,r in [(.121,1.945),(.615,1.946),(1.791,.291),(4.13,.263)]:
            turned(x,h,z,[(0,r),(.063,r)],steel,48)
        # Angled inspection cover with paired hinge pins.
        p=(x+1.275,1.173,z)
        rod(p,(p[0]+.114,p[1]+.22,z),.421,shadow,28)
        rod((p[0]+.061,p[1]+.214,z),(p[0]+.115,p[1]+.28,z),.32,"633727",24)
        for i in range(12):
            a=2*pi*i/12
            sx,sy,sz=x+1.447-.309*cos(a),1.411+.161*cos(a),z+.35*sin(a)
            rod((sx-.113,sy-.124,sz),(sx+.016,sy+.015,sz),.037,silver,6)
        for side in [-1,1]:
            rod((x+1.203,1.398,z+side*.408),(x+1.413,1.381,z+side*.408),.041,steel)
        rod((x,1.226,z-1.144),(x,2.38,z-1.144),.056,shadow)
        for i,col in enumerate([red,gold,mint]):
            turned(x,2.026+i*.117,z-1.144,[(0,.093),(.102,.093)],col,12)
        for y in [.544,1.025]:
            rod((x-2.084,y,z+1.7),(x-2.084,y,z-3.192),.075,silver)
            rod((x-2.084,y,z+1.7),(x,y,z+1.7),.075,silver)
save("Brouwzaal")
# Signal ring around each viewing cover, driven in the game.
rod((-.041,0,0),(.011,0,0),.244,"d99737",24)
for i in range(3):
    a=2*pi*i/3
    rod((.023,.039*sin(a),.039*cos(a)),(.023,.203*sin(a+.45),.203*cos(a+.45)),.029,lit)
rod((.011,0,0),(.063,0,0),.066,"774224",12)
save("Kijkglas")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Stella.glb"),
    export_format="GLB",export_yup=True,export_vertex_color="ACTIVE",
    export_materials="NONE",
)
