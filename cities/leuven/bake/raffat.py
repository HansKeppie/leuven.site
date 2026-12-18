"""Naamsestraat 45. Run from the repository root with Blender."""

import json
import sys
from math import cos, sin, pi
from pathlib import Path
from random import Random

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from gallery_shadow import gallery_shadow
from blender_mesh import add, box, faces, loft, move, oval, rod, save, sign, turned, vertices
from shop_elevation import begin, export, pane

p = json.loads((here.parents[2] / "shared/raffat.json").read_text())
rng = Random(45)
stage = p["floor"] + p["step"] * 3
upper = p["gallery"]
rail, stair, lip = p["rail"], p["stair"], p["front"]
width, depth = p["halfWidth"], p["depth"]
iron, gold, walnut, oak, leather = "211817", "c18541", "482e21", "a47247", "864326"
cream, blue, teal, coal, bulb = "ead3a6", "183845", "176061", "1f2421", "ffdc94"
greens = ["465421", "4f7730", "245236", "62873c", "81813a"]
lights = []
casters = []


def blade(x, y, z, size, angle, colour):
    dx, dy = size * cos(angle), size * sin(angle)
    points = [
        (x, y, z),
        (x + dx * .43 - dy * .22, y + dy * .43 + dx * .22, z + .018),
        (x + dx, y + dy, z + .045),
        (x + dx * .43 + dy * .22, y + dy * .43 - dx * .22, z + .018),
        (x + dx * .46, y + dy * .46, z + .071),
    ]
    add(points, [(i, (i + 1) % 4, 4) for i in range(4)], colour)


def plant(x, y, z, length):
    turned(x, y, z, [(0, .107), (.18, .157), (.198, .166)], walnut, 9)
    for i in range(6):
        a = i * pi / 3
        rod((x+.116*cos(a), y+.18, z+.116*sin(a)), (x,y+.61,z), .005, gold, 4)
        for j in range(9):
            b = a + .09 * j
            blade(x + .145*cos(b), y+.226-length*j/9, z+.145*sin(b),
                  rng.uniform(.132, .254), -pi/2 + (-1)**j*rng.uniform(.25, 1.21), rng.choice(greens))


def frontage():
    # Open leaves folded back against the plaster reveals.
    for side in (-1, 1):
        box(side * 2.071, 2.319, -.031, 1.045, 4.985, .31, "dfcfb4")
        box(side * 1.526, 1.545, .16, .076, 2.953, .102, iron)
        for d in (.073, -1.164):
            box(side * 1.515, 1.571, d, .066, 2.717, .084, iron)
        for y in (.316, 2.887):
            box(side * 1.515, y, -.542, .066, .118, 1.245, iron)
        box(side * 1.456, 1.426, -1.036, .037, .569, .037, gold)
        x = side*2.04
        box(x, 1.771, .144, .48, .754, .058, coal)
        sign("RAFFAT", x, 2.037, .18, .381, .077, cream)
        for j in range(7):
            box(x, 1.871 - j*.058, .178, .309 - .06*(j%3), .011, .009, cream)
    # The street tile has a stone cornice beyond the window plane.
    # Return the two sides of the planted sign over this projection.
    box(0, 3.713, .055, 5.178, 1.546, .534, "c4a684")
    box(0, 3.713, .311, 3.151, 1.419, .104, "162b1c")
    for x in (-1.623,1.623):
        box(x,3.713,.332,.097,1.497,.137,walnut)
    box(0,3.713,-.224,3.081,1.368,.036,blue)
    for x in (-1.28,-.85,-.423,0,.423,.85,1.28):
        box(x,3.713,-.252,.029,1.367,.03,gold)
    for y in (3.11,4.286):
        box(0,y,-.248,3.072,.048,.036,gold)
    box(0, 5.579, -.034, 5.178, 2.278, .307, "b69d81")
    for x in (-1.077, 1.077):
        box(*pane(x, 4.889, 6.426, 1.354, walnut, z=.159, transom=5.983))
        box(x, 4.847, .176, 1.48, .084, .218, cream)
    for y in (2.976, 4.422, 6.661):
        box(0,y,.19,5.178 if y > 4 else 3.32,.097,.482,walnut)
        box(0,y+.034,.439,5.179 if y > 4 else 3.32,.014,.017,gold)
    # A shallow stone step follows the sloping kerb.
    box(0,.026,.566,3.109,.228,.48,"887562")
    badge = len(vertices)
    for i in range(760):
        blade(rng.uniform(-1.449,1.449),rng.uniform(3.147,4.241),.093,rng.uniform(.077,.204),
              rng.random()*2*pi,rng.choice(greens))
    # Hand-drawn strokes with individual warm bulbs.
    alphabet = {
        "R": [[(0,0),(0,1),(.67,1),(1,.79),(.86,.59),(.04,.51)],[(.46,.52),(1,0)]],
        "A": [[(0,0),(.49,1),(1,0)],[(.19,.39),(.8,.39)]],
        "F": [[(0,0),(0,1),(1,1)],[(0,.52),(.75,.52)]],
        "T": [[(.45,0),(.45,1)],[(0,1),(1,1)]],
    }
    bulbs = []
    for i, char in enumerate("RAFFAT"):
        for path in alphabet[char]:
            pts = [(-1.323 + i*.462 + x*.323 + y*.161,3.396+y*.624,.244) for x,y in path]
            for a,b in zip(pts,pts[1:]):
                rod(a,b,.044,"b65919",7)
                n = max(1, round(((a[0]-b[0])**2+(a[1]-b[1])**2)**.5/.127))
                for j in range(n):
                    bulbs.append((a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,.29))
            bulbs.append((*pts[-1][:2],.29))
    move(badge,0,0,.278)
    save("Raffat_Front")
    for x,y,z in bulbs:
        oval(x,y,z,.041,.041,.031,bulb,6)
    move(0,0,0,.278)
    save("Raffat_Sign_Led")


def baluster(a, b, count, rise=.94):
    for i in range(count+1):
        x,y,z = [s+(e-s)*i/count for s,e in zip(a,b)]
        box(x, y+rise/2, z, .045, rise+.066, .045, walnut)
        if i%2 == 0:
            turned(x,y+.27,z,[(0,.042),(.065,.027),(.31,.027),(.36,.044)],gold,6)
    for y,h,c in [(.094,.036,oak),(rise,.068,walnut),(rise+.052,.033,gold)]:
        rod((a[0],a[1]+y,a[2]),(b[0],b[1]+y,b[2]),h,c,8)


def shell():
    box(0, .014, -1.083, width*2, .56, 2.854, walnut)
    for i in range(3):
        box(0,p["floor"]+(i+.5)*p["step"],p["first"]-i*.32-.16,width*2,.168,.321,oak)
        box(0,p["floor"]+(i+1)*p["step"]-.02,p["first"]-i*.32,width*2,.028,.021,gold)
    box(0,stage-.351,-(depth+3.263)/2,width*2,.702,depth-3.263,walnut)
    box(0,3.217,-depth,width*2,6.552,.124,teal)
    for s in (-1,1):
        box(s*(width+.029),3.29,-depth/2,.081,6.634,depth+.07,"924c32" if s==1 else "624132")
    box(0,6.585,-depth/2,width*2,.208,depth+.065,blue)
    # A strip on the left carries the return stairs. The dining aisle
    # runs under the right side of the gallery.
    end = stair+p["treads"]*p["run"]
    box((rail-width)/2,upper-.106,(lip+end)/2,width+rail,.212,lip-end,walnut)
    box((rail+width)/2,upper-.106,(lip+end)/2,width-rail,.212,lip-end,walnut)
    box((rail-width)/2,(stage+upper)/2,(lip+end)/2,width+rail,upper-stage,lip-end,teal)
    box((rail-width)/2,(stage+upper)/2,lip,width+rail,upper-stage,.089,walnut)
    box(0,upper-.18,lip+.036,4.867,.328,.108,walnut)
    for i in range(29):
        x = (i-14)*.162
        box(x,upper-.158,lip+.104,.112,.112,.033,oak,pi/4)
        box(x,upper-.158,lip+.133,.058,.058,.021,gold,pi/4)
    posts = len(faces)
    baluster((-2.39,upper,lip),(2.39,upper,lip),32)
    baluster((rail,upper,lip),(rail,upper,end),18)
    for i in range(p["treads"]):
        y = stage+(upper-stage)*(i+1)/p["treads"]
        z = stair + i*p["run"]
        box((rail-width)/2,y-.044,z+p["run"]/2,width+rail,.088,p["run"]+.009,oak)
        box((rail-width)/2,y-.032,z,width+rail,.022,.021,gold)
    for x in (-2.32,rail):
        rod((x,stage,stair),(x,upper-.086,end),.079,walnut,6)
        baluster((x,stage,stair),(x,upper,end),p["treads"])
    casters.append(range(posts, len(faces)))
    # Carved screen and a serving console under the landing.
    box(-1.685,2.246,lip+.071,1.268,2.561,.079,teal)
    for j in range(10):
        x = -2.251+j*.126
        box(x,2.564,lip+.124,.017,1.697,.036,gold)
        for k in range(6):
            box(x,1.987+k*.234,lip+.149,.063,.063,.027,oak,pi/4)
    box(-1.681,stage+.428,lip+.244,1.236,.852,.449,walnut)
    box(-1.681,stage+.883,lip+.244,1.283,.072,.46,gold)
    plant(-1.46,stage+.919,lip+.263,.337)
    for j in range(7):
        turned(-2.024,stage+.923+.024*j,lip+.231,[(0,.095),(.031,.137)],cream,10)
    for j in range(5):
        d = -7.281-j*1.413
        box(-2.365,4.953,d,.073,1.711,.892,walnut)
        box(-2.312,4.953,d,.038,1.531,.726,teal)
        box(-2.286,4.953,d,.025,1.435,.648,"322e24")
        for k in range(7):
            a = k*pi/7
            rod((-2.254,4.967-.526*sin(a),d-.26*cos(a)),
                (-2.254,4.967+.526*sin(a),d+.26*cos(a)),.009,gold,5)
    # The upper ceiling arch is visible from the street.
    for x in (-2.26,2.26):
        box(x,5.08,lip,.166,2.649,.229,oak)
    box(0,6.226,lip,4.756,.261,.247,walnut)
    for i in range(21):
        x=(i-10)*.215
        box(x,6.11,lip+.099,.155,.153,.127,oak,pi/4)
        lights.append((x,6.022,lip+.162,.033))
    leaves = len(faces)
    for x in (-1.94,-1.52,1.486,1.977):
        plant(x,5.845,lip+.139,rng.uniform(.56,1.034))
    casters.append(range(leaves, len(faces)))


def hanging(x, y, z, ceiling=6.48):
    rod((x,y+.16,z),(x,ceiling,z),.008,iron,5)
    for dy, r in [(-.175,.07),(.169,.071),(.024,.158)]:
        turned(x,y+dy,z,[(0,r),(.028,r)],gold,10)
    for i in range(8):
        a = i*pi/4
        for s in (-1,1):
            rod((x+.055*cos(a),y+s*.17,z+.055*sin(a)),
                (x+.156*cos(a+.34),y+.022,z+.156*sin(a+.34)),.009,gold,5)
    lights.append((x,y,z,.089))


def chair(x,y,z,side):
    base = len(vertices)
    for s in (-1,1):
        for t in (-1,1):
            rod((s*.19,0,t*.178),(s*.153,.442,t*.166),.018,iron,6)
    box(0,.448,0,.444,.081,.423,leather)
    box(0,.685,.199,.451,.473,.085,"6e3824")
    for a in range(3):
        for b in range(3):
            box((a-1)*.142,.706+(b-1)*.14,.152,.096,.096,.021,"985134",pi/4)
    rod((-.201,.916,.194),(.201,.916,.194),.021,gold,7)
    move(base,x,y,z,side)


def table(x,y,z):
    turned(x,y,z,[(0,.218),(.037,.214),(.086,.048),(.73,.043)],iron,10)
    box(x,y+.741,z,1.123,.067,.744,oak)
    box(x,y+.763,z,1.126,.008,.749,gold)
    for i in (-1,1):
        a = x + i*.27
        for j in (-1,1):
            chair(a,y,z+.567*j,0 if j>0 else pi)
            b = z + .196*j
            turned(a,y+.775,b,[(0,.087),(.023,.126),(.031,.129),(.022,.095)],teal,13)
            turned(a,y+.806,b,[(0,.129),(.003,.128)],"28403a",12)
            box(a+.166,y+.786,b,.061,.014,.206,cream)
            box(a+.166,y+.797,b,.014,.011,.197,gold)
            turned(a-.119,y+.775,z+.052*j,[(0,.032),(.084,.039)],"b49d68",7)
    turned(x,y+.775,z,[(0,.044),(.106,.038)],gold,8)
    lights.append((x,y+.89,z,.027))


def mural():
    # An original peacock painting built from layers of flat, coloured
    # polygons. Its tail spreads along the wall behind the first tables.
    start = len(vertices)

    def disc(x,y,w,h,t,z,c):
        pts = [(x+w*cos(a)*cos(t)-h*sin(a)*sin(t), y+w*cos(a)*sin(t)+h*sin(a)*cos(t), z)
               for a in (i*pi/9 for i in range(18))]
        add(pts, [tuple(range(18))], c)

    box(0,1.32,-.031,4.677,2.567,.043,"1b372a")
    for j in range(20):
        a = (j+.5)*pi/20
        sx, sy = cos(a), sin(a)
        h = 2.084 if j%2 else 1.622
        x,y = sx*h,.367+.87*sy*h
        z = .001*j
        for k,r in enumerate((.119,.092,.059,.038)):
            disc(x,y,r,r*1.6,a-pi/2,z+.004*k,["b58b3e","659643","245683","131e32"][k])
        for k in range(8):
            f=.26+k*.077
            u,v=x*f,.367+(y-.367)*f
            for s in (-1,1):
                disc(u-sy*.068*s,v+sx*.068*s,.013,.172,a-pi/2+s*.58,z-.002,rng.choice(greens))
        disc(x*.49,.367+(y-.367)*.49,.008,h*.428,a-pi/2,z,"b9ac58")
    for j in range(9):
        x,y=.083+.096*cos(j*.63),.562+j*.123
        disc(x,y,.176-j*.012,.328,.016,.045+j*.003,"184270")
    for i in range(7):
        disc(-.174+.105*i,.619-.23*(i%2),.162,.395,.57,.084+i*.003,"846023" if i%2 else "b88c32")
    disc(.111,1.786,.207,.158,.22,.11,"19496b")
    disc(.194,1.805,.056,.042,.14,.12,cream)
    disc(.193,1.806,.024,.027,0,.13,iron)
    add([(.289,1.808,.121),(.484,1.711,.121),(.287,1.737,.121)],[(0,1,2)],gold)
    for k in (-1,0,1):
        disc(.08+.058*k,2.005,.014,.129,-.45*k,.102,"407185")
        disc(.08+.12*k,2.134,.034,.04,.18,.108,teal)
    move(start,2.398,stage,-5.993,-pi/2)


def dining():
    for z in p["tables"]:
        table(1.562,stage,z)
    mural()
    for z in (-1.87,-7.4,-9.6,-12.45):
        hanging(1.726,3.319 if z>-3 else 3.08,z,3.556 if z==-7.4 else 6.46)
    for i in range(7):
        x = -.724+i*.476
        box(x,upper-.25,(lip-6.64)*.5,.072,.089,2.903,oak)
        for j in range(7):
            lights.append((x,upper-.343,lip-.211-.399*j,.033))
    for j in range(7):
        box(.74,upper-.279,lip-.211-.399*j,3.245,.029,.03,iron)
    for x,y,z in [(-.88,4.681,-1.47),(.074,5.177,-2.16),(.914,4.174,-2.824),
                  (-1.747,5.98,-8.179),(1.54,5.887,-5.42)]:
        hanging(x,y,z)
    box(2.139,.621,-1.229,.51,.728,1.426,walnut)
    plant(2.12,1.032,-1.211,.488)
    plant(-2.127,3.227,-1.674,.843)
    box(-2.107,3.155,-1.676,.569,.077,.59,oak)
    for y in (1.025,1.446,1.846):
        box(.056,y,-14.15,4.464,.066,.401,oak)
        for i in range(17):
            x=-1.935+i*.241
            turned(x,y+.031,-14.09,[(0,.057),(.186,.062),(.24,.028),(.31,.026)],
                   rng.choice(["625326","3b533e","943526","694425"]),7)
            turned(x,y+.082,-14.09,[(0,.064),(.082,.064)],cream,7)
    box(.11,1.283,-13.867,4.506,1.059,.626,walnut)
    for j in range(37):
        box(-2.076+j*.121,1.298,-13.544,.047,.941,.044,oak)
    for j in range(11):
        x = -1.787+j*.363
        turned(x,1.911,-13.923,[(0,.064),(.188,.071),(.238,.03),(.324,.024)],
               rng.choice(["41261d","45331b","273a28"]),8)
        turned(x,1.954,-13.923,[(0,.073),(.088,.073)],cream,8)
    box(.11,1.854,-13.813,4.578,.104,.784,teal)
    box(.11,2.763,-14.306,4.605,1.078,.228,walnut)
    sign("RAFFAT",.061,2.714,-14.162,2.321,.512,gold)
    table(.59,upper,-5.179)
    box(2.069,upper+.502,-5.245,.586,1.052,2.548,teal)
    for i in range(4):
        plant(2.077,upper+1.052,-4.322-.607*i,.454)


def finish(name):
    for i,(x,back,y) in enumerate(vertices):
        vertices[i]=(x+max(0,back)*p["skew"],back,y)
    save(name)


begin()
frontage()
shell()
dining()
gallery_shadow(p, casters)
finish("Raffat_Room")
for x,y,z,r in lights:
    oval(x,y,z,r,r*1.11,r,bulb,6)
finish("Raffat_Led")
export("Raffat")
