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
end = 48.26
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
for i in range(20):
    z=-8.18-i*2.076
    if i not in (1,2,4,5,10,11,12,14,15,16,17,18):box(-2.352,1.94,z,.086,3.48,.059,steel)
    box(.02,3.773,z,4.864,.076,2.046,shadow)
    for x in [-1.31,1.31]:
        turned(x,3.719,z,[(0,.066),(.033,.066)],light)
box(-2.32,3.26,-(end+7.4)/2,.095,.082,end-7.4,silver)
box(-2.32,.481,-(end+13.67)/2,.095,.082,end-13.67,silver)
for x in [-1.34,-.92,-.50]:
    for s in [-1,1]:
        rod((x,.013,-10.77+s*.202),(x-.224,.013,-10.77),.022,gold)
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

# The first window presents the gold trail of one batch. The three
# illustrated sections share a long glass-covered display case.
blue="253f49"
for z in [-8.241,-13.365]:
    for x in [-3.779,-4.29]:
        box(x,1.768,z,.081,3.54,.08,silver)
        box(x,.133,z,.201,.251,.201,black)
box(-4.37,1.801,-10.802,.127,3.412,5.201,blue)
for y in [.183,3.49]:box(-4.03,y,-10.803,.8,.087,5.217,silver)
for y in [.264,3.402]:box(-3.582,y,-10.802,.084,.085,5.168,gold)
for z,w,label in [(-9.096,1.621,"MOUT"),(-10.821,1.742,"WATER"),(-12.512,1.563,"WORT")]:
    box(-3.776,3.208,z,.28,.353,w,deep)
    plaque(label,-3.622,3.208,z,w*.63,.181,ivory,q)

# Mill hopper, paired drive axles, diagonal chute.
for z in [-8.693,-9.443]:
    box(-3.887,1.267,z,.239,2.184,.086,steel)
    box(-3.913,1.96,z,.141,.201,.676,black)
turned(-3.71,2.499,-9.078,[(0,.116),(.109,.116),(.38,.47),(.482,.47)],silver,24)
turned(-3.71,2.911,-9.078,[(0,.496),(.064,.496)],shadow,24)
for z in [-8.822,-9.335]:
    rod((-3.96,1.947,z),(-3.511,1.947,z),.075,silver)
box(-3.799,1.522,-9.085,.211,.108,.817,dark)
for x,col in [(-3.931,silver),(-3.611,shadow)]:
    rod((x,1.485,-9.079),(x,1.102,-10.29),.052,col,10)
for i in [0,1,2]:rod((-3.94,1.9-i*.217,-9.653),(-3.94,1.9-i*.217,-9.953),.041,gold)
# A blue feed ends above a transparent mixing cutaway.
for z in [-10.223,-11.316]:
    box(-3.795,1.226,z,.168,1.871,.074,steel)
for y in [.697,2.064]:
    turned(-3.735,y,-10.767,[(0,.629),(.093,.629)],silver,32)
for y in [.976,1.217,1.46,1.701,1.943]:
    box(-3.264,y,-11.159,.064,.03,.148,ivory)
rod((-4.196,2.793,-11.689),(-3.743,2.793,-10.741),.091,silver)
rod((-3.743,2.793,-10.741),(-3.743,2.526,-10.741),.107,silver)
rod((-3.743,2.598,-10.741),(-3.743,2.507,-10.741),.119,"68d7e5")
for side in [-1,1]:
    box(-3.731,1.069,-12.452+side*.562,.251,1.664,.093,silver)
    rod((-3.802,1.393,-12.451+side*.551),(-3.802,1.294,-12.451+side*.438),.091,steel)
# A riser keeps the amber stream attached to the cutaway as it empties.
rod((-3.75,.862,-11.284),(-3.75,1.674,-11.284),.071,gold)
rod((-3.75,1.674,-11.211),(-3.75,1.674,-11.389),.093,shadow)
# Basket with a visible screen and catchment below.
for i in range(13):
    z=-11.953-.083*i
    box(-3.756,1.188,z,.859,.067,.039,ivory)
for x in [-4.181,-3.323]:
    box(x,1.216,-12.45,.04,.098,1.13,silver)
    rod((x,1.807,-11.481),(x,1.797,-12.342),.035,steel)
for y in [.362,1.054]:
    turned(-3.735,y,-12.45,[(0,.519),(.073,.519)],steel,28)
# Amber pipe to the next window.
for a,b in [
    ((-3.74,.584,-12.861),(-3.74,.584,-13.795)),
    ((-3.74,.584,-13.795),(-3.74,2.369,-13.795)),
    ((-3.74,2.369,-13.795),(-5.71,2.369,-13.795)),
    ((-5.71,2.369,-13.795),(-5.71,2.369,-14.873)),
    ((-5.71,2.369,-14.873),(-5.71,1.263,-14.873))
]:
    rod(a,b,.086,gold,14)
    oval(*b,.106,.106,.106,steel,10)
save("Moutzaal")

# Dynamic pieces are exported at the origin and rigged at runtime.
rod((-.18,0,0),(.18,0,0),.224,steel,28)
rod((.164,0,0),(.231,0,0),.181,red,28)
rod((.22,0,0),(.254,0,0),.087,gold,10)
for i in range(12):
    a=2*pi*i/12
    rod((-.181,.228*sin(a),.228*cos(a)),(.202,.228*sin(a),.228*cos(a)),.03,silver)
    if i%3==0:rod((.241,.07*sin(a),.07*cos(a)),(.241,.166*sin(a),.166*cos(a)),.021,lit)
save("Moutrol")
oval(0,0,0,.022,.031,.023,lit,6)
save("Moutkorrel")
turned(0,0,0,[(0,.53),(1,.53)],"de8b31",32)
save("Beslag")
turned(0,0,0,[(0,.458),(1,.458)],"ffaf24",32)
save("Wort")
turned(0,0,0,[(0,.052),(1,.052)],"7bdef1",12)
save("Water")

# Red-walled viewing aisle beside full-size kettles. This cross-section
# highlights the kettle nearest the first window and the cooler beside it.
for x in [-1.34,-.92,-.50]:
    for d in [15.72,18.901]:
        for s in [-1,1]:
            rod((x,.013,-d+s*.202),(x-.224,.013,-d),.022,gold)
for z in [-9.28,-17.87,-24.29]:
    for h in [3.579,4.039,4.49]:
        rod((-16.34,h,z),(-6.031,h,z),.107,silver)
        rod((-6.031,h,z),(-5.759,h,-15.71),.079,steel)
    for x in [-14.14,-8.781]:
        for signSide in [-1,1]:
            rod((x,3.396,z+signSide*.222),(x,5.47,z+signSide*.222),.043,steel)
        rod((x,3.435,z+.238),(x,3.435,z-.238),.041,steel)
# Small green chute, amber inspection light and steam vent.
rod((-5.506,3.812,-15.584),(-4.567,3.048,-15.584),.086,silver)
turned(-4.567,2.573,-15.584,[(0,.118),(.108,.118),(.375,.335),(.521,.335)],"4c6b37",18)
box(-4.279,2.996,-15.584,.25,.331,.864,deep)
plaque("HOP",-4.144,2.993,-15.584,.573,.177,ivory,q)
turned(-4.752,1.091,-16.443,[(0,.128),(.641,.128),(.7,.19),(.757,.19)],shadow,16)
turned(-4.752,1.818,-16.443,[(0,.199),(.075,.199)],steel,16)
# The cooler shows a winding copper path inside a blue frame.
cold="579eb1"
for side in [-1,1]:
    box(-4.429,1.524,-18.901+side*.799,.511,3.041,.121,steel)
    box(-4.137,1.476,-18.901+side*.788,.144,2.815,.107,cold)
box(-4.711,1.549,-18.901,.208,2.98,1.606,blue)
box(-4.233,2.941,-18.901,.432,.41,1.661,deep)
plaque("KOELING",-4.006,2.95,-18.901,1.223,.188,ivory,q)
for h in [.455,.716,1.145,1.574,2.003,2.433]:
    box(-4.584,h,-18.901,.09,.047,1.456,cold)
for i in range(4):
    a=1 if i%2==0 else -1
    y=2.465-i*.496
    rod((-3.992,y,-18.901+a*.519),(-3.992,y,-18.901-a*.519),.086,"a95f32")
    rod((-3.992,y,-18.901-a*.519),(-3.992,y-.496,-18.901-a*.519),.086,"a95f32")
    for h in [y,y-.496]:
        oval(-3.992,h,-18.901-a*.519,.11,.11,.11,silver,10)
for a,b in [
    ((-4.771,.629,-17.323),(-3.992,.629,-17.742)),
    ((-3.992,.629,-17.742),(-3.992,2.465,-17.742)),
    ((-3.992,2.465,-17.742),(-3.992,2.465,-18.382)),
    ((-3.992,.481,-18.382),(-3.992,.481,-20.061)),
    ((-3.992,.481,-20.061),(-3.127,.481,-20.061)),
    ((-3.127,.481,-20.061),(-3.127,.481,-24.883))
]:
    rod(a,b,.086,gold,14)
    oval(*b,.106,.106,.106,steel,10)
save("Koeler")
oval(0,0,0,.065,.132,.075,"7fac49",8)
for i in range(6):
    a=2*pi*i/6
    oval(.047*sin(a),.024,.053*cos(a),.044,.076,.039,"c3d76f" if i%2==0 else "89ad35",7)
save("Hopbel")
oval(0,0,0,.124,.124,.124,light,9)
save("Batch")

# The next room has two rows of tall, jacketed vessels, with one
# illustrated section facing visitors. The darker teal alcove frames it.
for x in [-1.34,-.92,-.50]:
    for s in [-1,1]:
        rod((x,.013,-30.41+s*.202),(x-.224,.013,-30.41),.022,gold)
box(-6.951,-.01,-30.77,9.296,.086,10.32,"223441")
box(-6.951,5.459,-30.77,9.296,.086,10.32,blue)
box(-11.56,2.77,-30.77,.091,5.48,10.32,"bbced2")
box(-6.951,2.77,-35.89,9.296,5.48,.078,blue)
for j in range(10):
    z=-26.17-j
    box(-6.971,.042,z,9.012,.013,.012,"739099")
    box(-11.48,2.779,z,.092,5.47,.077,deep)
    box(-6.984,5.381,z,9.012,.074,.122,light)
for z in [-27.343,-30.41,-33.54]:
    for x in [-5.287,-8.746]:
        r=1.256
        turned(x,.34,z,[(0,.162),(.622,r),(4.121,r),(4.429,r*.87),(4.574,.426)],silver,32)
        for h in [1.046,1.169,3.985,4.412]:
            turned(x,h,z,[(0,1.281),(.056,1.281)],steel,32)
        for i in [-1,1]:
            for j in [-1,1]:
                rod((x+i*.74,.032,z+j*.731),(x+i*.74,1.212,z+j*.731),.071,steel,10)
        rod((x,4.716,z),(x,5.131,z),.075,silver)
        rod((x,5.131,z),(x,5.131,z-1.482),.074,silver)
        if x>-6 and z!=-30.41:
            rod((x+1.23,1.638,z),(x+1.365,1.638,z),.394,shadow,22)
            rod((x+1.32,1.638,z),(x+1.381,1.638,z),.304,steel,22)
            for i in [-1,1]:
                box(x+1.391,1.638,z+i*.195,.046,.276,.044,black)
for y in [4.76,5.079]:
    rod((-3.44,y,-26.003),(-3.44,y,-35.728),.057,silver)
# Run the line below the display and around its edge, so neither the
# clock nor the liquid is masked when seen from the walking height.
rod((-3.127,.501,-25.836),(-3.127,.501,-35.738),.073,gold,12)
for side in [-1,1]:
    z=-30.41+1.577*side
    rod((-3.127,.501,z),(-3.127,1.367,z),.065,gold,12)
    rod((-3.127,1.367,z),(-4.751,1.367,z),.066,gold,12)
    for y in [.501,1.367]:
        oval(-3.127,y,z,.089,.089,.089,silver,10)
save("Lagertanks")
# Frame and clock rendered over the nearest tank.
box(-4.121,1.767,-30.41,.481,3.04,2.912,shadow)
box(-3.876,1.76,-30.41,.164,2.889,2.779,blue)
for s in [-1,1]:
    box(-3.739,1.76,-30.41+s*1.351,.177,2.919,.089,gold)
    box(-3.61,1.696,-30.41+s*.512,.117,2.009,.122,silver)
for h in [.68,2.698]:
    box(-3.638,h,-30.41,.153,.102,1.102,silver)
box(-3.778,3.089,-30.41,.187,.404,2.671,deep)
plaque("TIJDSPRONG",-3.667,3.081,-30.41,2.031,.207,ivory,q)
for h in [.98,1.45,1.92,2.39]:
    box(-3.532,h,-30.821,.046,.028,.169,light)
for i in [-1,1]:
    rod((-3.755,1.702,-30.41+i*.937),(-3.592,1.702,-30.41+i*.937),.328,ivory,24)
for i in range(12):
    a=2*pi*i/12
    rod((-3.58,1.702+.24*cos(a),-29.473+.24*sin(a)),(-3.58,1.702+.293*cos(a),-29.473+.293*sin(a)),.016,deep)
# Right-hand illustration of the same golden batch.
for i in range(3):
    for s in [-1,1]:
        oval(-3.564,1.542+i*.128,-31.347+s*.076,.05,.077,.04,gold,7)
rod((-3.561,1.477,-31.347),(-3.561,1.933,-31.347),.019,"a06631")
save("Tijdsprong")
box(0,0,0,.115,1.979,.972,silver)
box(.101,0,0,.102,.447,.946,deep)
plaque("KIJK",.166,0,0,.673,.208,light,q)
save("Tankluik")
box(0,.5,0,.066,1,.944,"ffffff")
save("Tankinhoud")
rod((0,0,0),(0,.224,0),.024,deep)
rod((-.022,0,0),(.03,0,0),.044,gold)
save("Wijzer")

# Bottling gallery. Exaggerate a single bottle and cut its front away so
# that the liquid, cap, paper label and the grip at the neck remain legible.
for x in [-1.34,-.92,-.50]:
    for s in [-1,1]:
        rod((x,.013,-41.41+s*.202),(x-.224,.013,-41.41),.022,gold)
box(-8.212,-.025,-42.341,11.685,.101,13.07,"425049")
box(-8.213,5.411,-42.341,11.683,.165,13.07,blue)
box(-8.213,2.724,-48.777,11.683,5.482,.099,black)
box(-13.978,2.719,-42.341,.14,5.438,13.07,"9fb9bb")
for i in range(7):
    z=-36.626-1.859*i
    box(-8.203,5.238,z,11.396,.074,.117,light)
    box(-13.83,2.738,z,.24,5.421,.089,dark)
    for h in [1.32,2.74,4.14]:box(-13.82,h,z,.221,.112,1.816,shadow)
for x in [-8.161,-10.141,-11.376]:
    for y in [3.62,4.272,4.661]:
        rod((x,y,-35.92),(x,y,-48.759),.098,steel)
    box(x,.869,-42.489,1.081,.281,12.338,blue)
    for j in range(17):
        z=-36.803-j*.681
        if j%5:turned(x,1.011,z,[(0,.111),(.397,.111),(.455,.071),(.603,.043)],"46684c",8)
        else:box(x,.481,z,.111,.821,.151,steel)
for z in [-36.348,-46.273]:
    box(-5.559,2.223,z,.221,4.427,.207,dark)
    box(-4.014,2.223,z,.105,4.427,.207,dark)
    for h in [.248,2.78,4.271]:box(-4.778,h,z,1.682,.096,.264,steel)
box(-4.712,3.396,-41.31,1.044,.269,9.98,steel)
box(-5.556,.608,-41.31,.151,1.377,9.98,"28484c")
for i in range(5):box(-5.548,2.074,-37.381-i*2.013,.152,2.518,.086,shadow)
for h in [1.341,2.836]:
    box(-5.535,h,-41.31,.184,.076,9.978,steel)
# Shadow-side casing, paused belt rollers and labelled stations.
box(-4.742,.866,-41.395,1.339,.229,9.992,black)
box(-4.015,.827,-41.395,.119,.162,9.991,silver)
for i in range(33):
    z=-36.565-i*.302
    rod((-5.419,.994,z),(-4.045,.994,z),.141,steel,10)
    rod((-4.093,.994,z),(-3.995,.994,z),.078,dark)
for z,label in [(-38.631,"VULLEN"),(-40.261,"DOP"),(-41.946,"ETIKET"),(-44.618,"KRAT")]:
    for x in [-4.159,-5.284]:box(x,.426,z,.131,.816,.143,steel)
    box(-4.699,3.054,z,.532,.421,1.598,deep)
    plaque(label,-4.409,3.043,z,1.04,.183,light,q)
for z in [-38.631,-40.261]:
    turned(-4.602,2.521,z,[(0,.108),(.098,.108),(.141,.239),(.341,.239)],silver,18)
    turned(-4.602,2.708,z,[(0,.242),(.064,.242)],mint,18)
# Paper spool and second roller drive.
for z in [-41.417,-42.415]:
    turned(-5.041,1.233,z,[(0,.34),(.456,.34)],ivory,18)
    for h in [1.216,1.686]:
        turned(-5.041,h,z,[(0,.364),(.069,.364)],steel,18)
box(-4.925,2.911,-44.121,.234,.198,2.448,dark)
for i in range(5):box(-4.419,2.761,-43.254-i*.445,.256,.068,.071,gold)
save("Bottelarij")
# Reusable components at their natural pivots.
bottle="365638"
profile=[(0,.162),(.04,.188),(.566,.188),(.683,.149),(.747,.082),(.924,.063),(.941,.078),(.983,.078)]
turned(0,0,0,profile,bottle,22)
for h,r in [(.063,.192),(.573,.192),(.937,.083)]:
    turned(0,h,0,[(0,r),(.028,r)],"59805e",22)
save("Fles")
turned(0,0,0,[(0,.164),(.05,.178),(.579,.178),(.685,.126),(.766,.058)],"fda327",20)
save("Bier")
turned(0,0,0,[(0,.084),(.042,.087),(.058,.079)],red,16)
for i in range(12):
    a=2*pi*i/12
    box(.083*cos(a),.018,.083*sin(a),.018,.041,.018,gold)
save("Dop")
turned(0,0,0,[(0,.192),(.311,.192)],ivory,22)
for h in [.026,.251]:
    turned(0,h,0,[(0,.195),(.024,.195)],deep,22)
box(.197,.155,0,.022,.142,.239,red)
plaque("STELLA",.214,.157,0,.213,.047,light,q)
save("Etiket")
turned(0,0,0,[(0,.043),(.073,.051),(.081,.096),(.496,.096)],silver,14)
save("Vulkop")
turned(0,0,0,[(0,.117),(.094,.117),(.112,.052),(.493,.052)],"b9c9cd",14)
save("Dopkop")
for s in [-1,1]:
    box(0,.196,s*.113,.133,.306,.054,dark)
    box(0,.068,s*.096,.134,.066,.049,mint)
box(0,.366,0,.259,.108,.334,steel)
box(0,.618,0,.119,.518,.095,steel)
save("Klem")
# One empty front slot receives the tracked bottle.
box(-.221,.044,0,1.067,.086,1.551,red)
for s in [-1,1]:
    box(-.221,.239,.746*s,1.066,.378,.087,red)
    for h in [.13,.399]:box(-.221+.484*s,h,0,.087,.076,1.513,red)
    for i in [-1,0,1]:
        box(-.221+.484*s,.254,i*.703,.087,.291,.071,red)
for u in [-.443,0]:
    for z in [-.464,0,.464]:
        if not (u==0 and z==.464):
            turned(u,.087,z,profile,"395035",12)
            turned(u,1.06,z,[(0,.088),(.064,.088)],red,12)
            turned(u,.239,z,[(0,.191),(.291,.191)],ivory,12)
save("Krat")
turned(0,0,0,[(0,.264),(.032,.264)],"ffcb55",22)
save("Volglicht")
box(0,0,0,.019,.092,.032,ivory)
save("Bandnok")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Stella.glb"),
    export_format="GLB",export_yup=True,export_vertex_color="ACTIVE",
    export_materials="NONE",
)
