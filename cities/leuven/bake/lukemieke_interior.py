"""Street room and guest side of the buffet, built by lukemieke.py."""
from math import cos, sin, pi
from pathlib import Path
from random import Random
import json

from blender_mesh import box, move, oval, rod, save, turned, vertices

plan = json.loads((Path(__file__).resolve().parents[3] / "shared/lukemieke.json").read_text())
ivory, linen, charcoal = 'f7efe0', 'fff6ea', '454641'
walnut, bronze, black, oak = '734932', 'b08350', '282324', 'b08463'
rng = Random(217)
bulbs = []


def bulb(x, d, height, anchor):
    # A slack cable runs along the ceiling to each vertical drop.
    def cord(t):
        return (anchor + t * (x-anchor), 3.445 - .97*t*(1-t), d + .54*(1-t))
    for j in range(10):
        rod(cord(j/10), cord((j+1)/10), .006, black, 5)
    rod(cord(1), (x, height+.051,d), .006, black, 5)
    turned(x,height+.036,d,[(0,.033),(.06,.029),(.081,.015)],black,8)
    bulbs.append((x,height,d))


def chair(x,d,side):
    start=len(vertices)
    turned(0,.438,0,[(0,.215),(.035,.222),(.049,.206)],walnut,20)
    turned(0,.487,0,[(0,.185),(.003,.185)],'aa8257',20)
    for i in range(18):
        a=i*pi/18
        rod((-.182*cos(a),.49,-.182*sin(a)),(.182*cos(a),.49,.182*sin(a)),.0025,'745335',4)
    for u in (-1,1):
        for v in (-1,1):
            rod((.167*u,0,.159*v),(.142*u,.45,.135*v),.022,walnut)
        rod((.141*u,.45,.136),(.167*u,.872,.16),.017,walnut)
        rod((.16*u,.215,.156),(.16*u,.215,-.156),.014,walnut)
    for y,r in [(.619,.015),(.827,.032),(.864,.03)]:
        def curve(a):
            return (.212*sin(a), y, .225*cos(a))
        for i in range(-5,5):
            rod(curve(i*.179),curve((i+1)*.179),r,walnut)
    move(start,x,0,d,0 if side>0 else pi)


def dining(x,d):
    for i in range(6):
        box(x,.739,d+(i-2.5)*.136,1.428,.058,.135,rng.choice(['936e52','856347','956949','926648']))
    for offset in (-.439,.439):
        box(x+offset,.025,d,.121,.046,.64,black)
        rod((x+offset,0,d),(x+offset,.74,d),.043,black)
        box(x+offset,.676,d,.14,.08,.56,walnut)
    for side in (-1,1):
        for dx in (-.355,.355):
            chair(x+dx,d+.563*side,side)
    bulb(x,d,1.99,0)


def panel(x,y,d,angle,kind):
    # Original relief still lifes. Paint the vegetables with geometry,
    # including fine ribs on the squash and stems on the beets.
    start=len(vertices)
    wide=kind==3
    box(0,0,0,3.54 if wide else 1.10,1.01 if wide else 1.32,.052,'251d24')
    box(0,-.339,.031,3.46 if wide else 1.05,.014,.013,'9d7355')
    if wide:
        for i in range(9):
            a=(i-4)*.314
            tip=.22+.083*sin(1.7*i)
            green=rng.choice(['41634c','394e3d','3d6054'])
            oval(a,tip-.11,.048,.163,.183,.017,green)
            rod((a-.08,-.24,.081),(a,tip+.034,.081),.008,'99ac89')
            for j in range(4):
                for side in (-1,1):
                    level=tip-.223+.057*j
                    rod((a-.036+.01*j,level,.081),(a+side*(.14-.012*j),level+.081,.078),.005,'91a968')
    elif kind==0:
        for a,b,r in [(-.29,-.15,.167),(.188,-.118,.209),(-.084,.18,.139)]:
            rod((a,b,.054),(a+.048,b+r+.079,.053),.017,'72844f')
            for j in range(-2,3):
                oval(a+j*r*.405,b,.063-.007*abs(j),r*.36,r*(.96-.116*abs(j)),.017,
                     ['c4431d','e87228','f99b3a'][2-abs(j)],8)
    elif kind==1:
        for j in range(13):
            a,b = rng.uniform(-.392,.392),rng.uniform(-.34,.4)
            oval(a,b,.055+j*.003,.088,.085,.016,rng.choice(['843256','ce505e','cd685c','6d3862']),8)
            oval(a-.031,b+.041,.077+j*.003,.018,.015,.006,ivory,6)
    else:
        for j in range(3):
            a=(j-1)*.263
            b=-.18 if j==1 else -.07
            oval(a,b,.055,.127,.156,.036,'a55248',10)
            for k in (-1,0,1):
                rod((a,b+.09,.07),(a+.109*k,b+.407,.07),.011,'97ac6c')
                oval(a+.109*k,b+.428,.068,.054,.11,.015,'6a945c',7)
    move(start,x,y,d,angle)


def buffet():
    arch=plan['arch']
    # Pair of book shelves and the lintel above the passage.
    for x,w in [(-1.749,2.025),(2.117,1.29)]:
        box(x,1.738,arch,w,3.476,.197,ivory)
        box(x,.469,arch+.102,w,.938,.023,charcoal)
    box(.369,2.895,arch,2.22,1.17,.197,ivory)
    panel(.12,2.885,arch+.121,0,3)
    for x in (-2.616,-1.099):
        box(x,1.117,arch+.248,.057,2.234,.324,linen)
    for j in range(5):
        h=.53+.401*j
        box(-1.86,h,arch+.248,1.543,.036,.321,linen)
        if j==4: continue
        for i in range(21):
            b=rng.uniform(.211,.36)
            box(-2.542+.064*i,h+.019+b/2,arch+.26,.059,b,.213,
                rng.choice(['55706c','c2573c','ba9339','f0dec0','526286','7f555b']))
    counter=plan['buffet']
    box(counter+.586,.5,-9.41,1.169,1,2.82,walnut)
    box(counter+.586,1.01,-9.41,1.261,.108,2.87,oak)
    for j,c in enumerate(['719452','be6942','e0b553','913e50']):
        d=-8.413-.593*j
        turned(counter+.334,1.06,d,[(0,.124),(.12,.214),(.138,.214)],linen,14)
        for k in range(24):
            r=.034*k**.5
            oval(counter+.334+r*cos(2.4*k),1.236-r*.35,d+r*sin(2.4*k),.048,.033,.046,c,6)
    for i in range(4):
        h=1.32+.349*i
        box(2.589,h,-9.336,.372,.042,2.79,oak)
        for j in range(11):
            turned(2.576,h+.022,-8.139-.235*j,[(0,.057),(.175,.057),(.201,.043)],'c7d8d1',7)
    for d in (-8.41,-10.16):
        bulb(1.69,d,2.026,.317)
    # Light well over the serving counter, and shallow framing at its back.
    for i in range(3):
        for j in range(4):
            box(-1.098+i*1.092,3.407,-7.962-j*.787,1.041,.051,.741,'bcd2db')
    box(0,2.96,-10.888,5.51,.086,.092,linen)
    for x in (-1.38,1.38):
        box(x,1.48,-10.878,.102,2.96,.122,linen)
    panel(-.44,1.688,-10.868,0,2)


def interior():
    w=plan['halfWidth']
    depth=plan['depth']
    box(0,-.18,-depth/2,w*2,.36,depth+.07,'e5dcc9')
    box(0,3.53,-depth/2,w*2,.147,depth,'f2ebe1')
    box(0,1.73,-depth,w*2,3.5,.096,ivory)
    for side in (-1,1):
        box(side*w,1.723,-depth/2,.081,3.48,depth,ivory)
        box(side*(w-.045),.467,-depth/2,.03,.934,depth,charcoal)
        for y in (.057,3.315,3.372,3.413):
            box(side*(w-.075),y,-depth/2,.102,.056,depth,ivory)
        for i,d in enumerate((-1.47,-3.78,-6.09)):
            panel(side*(w-.077),1.781,d,-side*pi/2,(i+side)%3)
    for x,d in plan['tables']:
        dining(x,d)
    buffet()
    move(0,0,plan['floor'],0)
    save('Lukemieke_Room')
    for x,y,z in bulbs:
        oval(x,y+plan['floor'],z,.048,.061,.048,'ffe2a6',10)
    save('Lukemieke_Led')
