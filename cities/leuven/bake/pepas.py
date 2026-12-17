"""Naamsestraat 36. Run Blender with --background --factory-startup --python-exit-code 1 --python cities/leuven/bake/pepas.py"""
from math import atan2, pi
from pathlib import Path
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, move, rod, save, sign, turned, vertices
from shop_elevation import begin, export, pane

begin()
rng = Random(36)
ink, charcoal, steel, zinc = "18191a", "29252a", "b3bec2", "8f989e"
white, warm, cream, red = "f5f2ea", "fff3dd", "e4d7c6", "bd2530"
door = (-0.625, -0.84375, -atan2(1.6875, 1.25))
alley = (-1.25, -1.6875, -atan2(14.6875, -4.25))
front = (0, 0, 0)
glass = []


def place(anchor, fn, *args):
    start = len(vertices)
    fn(*args)
    x, z, angle = anchor
    move(start, x, 0, z, angle)


# Wrap the rendered bevel rather than cutting a new opening behind the corner.
for at, middle, width in [(front, 1.59, 3.19), (door, 0, 2.11), (alley, -3.1, 6.22)]:
    place(at, box, middle, 6.42, 0.036, width + 0.06, 7.72, 0.154, white)
    place(at, box, middle, 10.214, 0.094, width + 0.078, 0.14, 0.226, "d2ccbf")
    for x in ([middle] if at != alley else [-1.4, -4.67]):
        for floor in range(2):
            start = len(vertices)
            bottom = 3.73 + floor * 3.13
            w = 1.36 if at == front else 1.19
            panel = pane(x, bottom, bottom + 1.86, w, "d4d0c3", z=0.16, transom=bottom+1.48)
            box(*panel)
            box(x, bottom - 0.066, 0.17, w + 0.19, 0.139, 0.233, zinc)
            move(start, at[0], 0, at[1], at[2])
    for end in (-1, 1):
        col = 0.39 if at == door else 0.325
        x = middle + end * (width - col) / 2
        place(at, box, x, 1.27, 0.021, col, 2.74, 0.23, cream)
        place(at, box, x, -0.05, 0.038, col + 0.01, 0.77, 0.24, "8f918e")
        for stripe in range(4):
            place(at, box, x + col*(stripe-1.5)/4, 1.47, 0.145, col/4-0.003, 2.27, 0.038, white)
# High narrow jambs, the dark window channel and blue stone sills.
for at, left, right in [(front, 0.134, 3.05), (alley, -3.74, -0.164)]:
    w = right - left
    mid = (right + left)/2
    for x in (left, right):
        place(at, box, x, 1.46, 0.067, 0.085, 2.31, 0.137, ink)
    place(at, box, mid, 0.028, 0, w, 0.77, 0.213, zinc)
    for y in (0.445, 2.55):
        place(at, box, mid, y, 0.077, w, 0.079, 0.158, ink)
    glass.append((at, mid, 1.5, 0.036, w - 0.05, 2.079, 0.011))
place(alley, box, -4.94, 1.1, 0, 2.46, 3.01, 0.238, white)
place(alley, box, -4.94, -0.08, 0.098, 2.46, 0.88, 0.126, zinc)
place(alley, box, -0.812, 2.86, 0.146, 1.04, 0.24, 0.058, "16385d")
place(alley, sign, "Collegeberg", -0.812, 2.86, 0.18, 0.925, 0.106, white)
for x in (-0.709, 0.709):
    place(door, box, x, 1.27, 0.12, 0.077, 2.63, 0.241, ink)
place(door, box, 0, 2.536, 0.123, 1.44, 0.094, 0.231, ink)
place(door, box, 0, -0.12, 0.16, 1.48, 0.228, 0.84, "777773")
place(door, box, 0, 3.011, 0.163, 2.102, 0.858, 0.143, white)
place(door, sign, "36", 0.885, 1.675, 0.189, 0.14, 0.102, ink)
place(door, sign, "VEGAN  FRITUUR", 0, 2.786, 0.245, 1.603, 0.125, red)
box(0.52, 2.96, 0.328, 0.053, 0.21, 0.61, ink)
place(door, box, 0, .009, -.35, 1.315, .016, .625, "383539")
for i in range(-9,10):
    place(door, box, i*.066, .018, -.35, .012, .003, .613, "514c51")

# The adjacent broad display follows a second wall bearing. Leave the party wall intact.
next_bay = (3.3125, -.3125, -atan2(.4375,4.5625))
place(next_bay, box, 2.288, 1.39, .061, 4.586, 3.98, .222, cream)
place(next_bay, box, 2.288, 1.477, .195, 4.155, 2.224, .067, "263036")
place(next_bay, box, 2.288, .03, .176, 4.58, .731, .157, "959697")
for y in (.398,2.597):
    place(next_bay, box, 2.288, y, .266, 4.21,.084,.144, ink)
for x in (.202,2.286,4.372):
    place(next_bay, box,x,1.49,.253,.061,2.24,.088,ink)
for j in range(4):
    x = .72 + 1.045*j
    place(next_bay, box,x,1.06,.233,.915,.28,.044,"59403a")
    place(next_bay, box,x,.952,.262,.652,.139,.034,"845d46")
    place(next_bay, box,x,1.161,.264,.678,.075,.035,"c3a47c")
glass.append((next_bay,2.288,1.49,.302,4.13,2.151,.009))
save("Pepas_Front")

# A continuous ink stroke for the script sign. The same tubing is lit above the bench.
def lettering(x, y, z, scale, colour, radius):
    paths = [
        [(0,0),(.09,.32),(.19,.62),(.31,.89)],
        [(-.08,.68),(.07,.82),(.31,.93),(.51,.96),(.65,.92),(.7,.82),(.64,.7),(.48,.57),(.14,.43)],
        [(.27,.16),(.61,.32),(.69,.46),(.6,.48),(.47,.37),(.4,.21),(.44,.12),(.6,.15),(.82,.34),
         (.9,.45),(.62,-.31),(.91,.34),(1.05,.46),(1.15,.45),(1.13,.31),(1,.19),(.86,.15),(.99,.1),
         (1.19,.24),(1.36,.41),(1.5,.45),(1.55,.37),(1.42,.22),(1.26,.12),(1.22,.19),(1.32,.34),
         (1.58,.46),(1.45,.14),(1.53,.1),(1.76,.29),(1.94,.5),(1.87,.33),(1.91,.15),(1.83,.07),(1.66,.08),(2.09,.24)]
    ]
    for path in paths:
        pts = [(x+scale*(a-1), y+scale*(b-.33), z) for a,b in path]
        for a,b in zip(pts, pts[1:]):
            rod(a,b,radius,colour,7)
        for a,b,c in pts:
            rod((a,b,c-radius*.72),(a,b,c+radius*.72),radius,colour,6)


place(door, lettering, 0, 3.131, 0.254, 0.404, ink, 0.021)
save("Pepas_Ink")
# The projecting roundel reads along both streets. A small fries pictogram
# is an original substitute for the illustrated character on the real blade.
for x0 in (0.52,):
    rod((x0-.058,3.015,.643),(x0+.058,3.015,.643),.372,ink,32)
    for side in (-1,1):
        at = (x0 + side*.06, .643, side*pi/2)
        for i in range(-2,3):
            place(at, box, i*.061,3.104,.01,.043,.245+.029*(i%2),.024,"ffd07b",-.09*i)
        place(at, box,0,2.964,.025,.338,.202,.019,red)
        place(at, sign,"P",0,2.965,.039,.096,.137,white)
save("Pepas_Blade")

# Floor and ceiling stop at the two street walls. The till is set back
# from the bevel, with a solid brick partition behind the banquette.
outline = [(-1.25,-1.6875),(0,0),(3.17,0),(3.17,-6.19),(0.053,-6.19)]
for y, colour in [(0,"aaa19a"),(2.694,"232127")]:
    add([(x,y,z) for x,z in outline], [list(range(5))], colour)
for i in range(1,11):
    z = -i*.56
    left = max(z*.74,-1.25-(z+1.6875)*.2894)
    box((left+3.1)/2,.002,z,3.1-left,.003,.011,"746d6a")
for i in range(6):
    box(.56*i,.002,-3.04,.009,.002,6.08,"807770")
box(3.14,1.34,-3.08,.149,2.81,6.23,"b4a39a")
box(1.57,1.33,-6.12,3.12,2.84,.184,charcoal)
for i in range(21):
    for j in range(15):
        z = -.197-j*.405-(i%2)*.201
        if z < -6: continue
        box(3.054, .069+i*.127, z,.039,.113,.391,rng.choice(["834633","ad563b","7c4231","af7959","b18a72","c7ada2","904d3e"]))
for a,b in [((2.868,2.49,-5.95),(2.868,2.49,-.41)),((2.88,2.49,-.411),(.45,2.49,-.411))]:
    rod(a,b,.121,steel,16)
for z in (-.81,-2.36,-4.01,-5.62):
    rod((2.856,2.49,z),(2.856,2.49,z+.039),.133,zinc,16)
for z in (-1.19,-3.32):
    box(1.08,2.637,z,2.91,.073,.042,ink)
    for x in (.12,1.11,2.22):
        turned(x,2.435,z,[(0,.063),(.144,.063),(.151,.031),(.21,.027)],ink)
for z in (-.65,-1.43,-2.21,-2.99):
    box(2.775,.26,z,.51,.486,.771,"37232b")
    box(2.959,.719,z,.106,.488,.771,"28222a")
    box(2.719,.493,z,.567,.097,.771,"923542")
for z in (-.95,-2.39):
    box(2.054,.743,z,.73,.079,.634,"b8805c")
    box(2.054,.782,z,.72,.01,.627,"d6a780")
    turned(2.054,.012,z,[(0,.203),(.04,.19),(.066,.04),(.714,.039)],ink)
    for i,colour in enumerate(("b12c26","efe9d4")):
        turned(2.318,.781,z+i*.1,[(0,.039),(.134,.039),(.148,.022),(.19,.007)],colour,10)
    box(2.305,.84,z-.119,.106,.106,.076,cream)
save("Pepas_Room")

# Black service counter, stainless fry range, sauce bottles, paper cones and POS.
box(.356,.491,-4.574,1.315,.982,.783,"392f30")
box(.356,.949,-4.566,1.347,.094,.854,"635453")
box(1.971,.193,-4.574,1.937,.397,.783,"2d2526")
for i in range(16):
    box(-.252+i*.08,.465,-4.175,.044,.884,.027,"584344")
box(1.505,.521,-5.74,2.906,1.02,.68,zinc)
for x in (.41,.95,1.49):
    box(x,1.05,-5.721,.51,.07,.5,steel)
    box(x,1.092,-5.726,.455,.027,.421,"443227")
    rod((x,1.155,-5.64),(x,1.275,-5.293),.018,ink)
box(1.58,1.98,-5.845,2.82,.38,.48,steel)
for i in range(5):
    turned(2.231+i*.141,1.034,-5.57,[(0,.053),(.225,.053),(.263,.028),(.31,.016)], (red,cream,"e9a130")[i%3])
# A weighted stand holds the paper cones beside the till.
turned(-.113, .995, -4.55, [(0, .097), (.012, .097), (.019, .042),
                           (.128, .082), (.139, .082)], steel, 16)
for i in range(9):
    turned(-.113, 1.029 + i * .019, -4.55, [(0, .024), (.195, .109), (.2, .109)], warm, 10)
# Fresh tray on the customer side of the stack. The warm air in
# chipSteam.ts starts just above the top layer of fries.
x, z = 0.19, -4.269
box(x, 1.001, z, .284, .009, .149, warm)
for side in (-1, 1):
    box(x, 1.023, z + side * .073, .288, .046, .005, cream)
    box(x + side * .141, 1.023, z, .005, .046, .146, warm)
for row in range(4):
    for i in range(9-row):
        start = len(vertices)
        box(0, 0, 0, .013, .013, rng.uniform(.066, .116),
            rng.choice(("df892f", "eeab41", "efa234", "ffca60", "fab24e")))
        move(start, x + (i - 4 + .5*row)*.027, 1.012+row*.014, z + rng.uniform(-.012, .012),
             rng.uniform(-1.04, 1.04))
box(.644,1.006,-4.57,.304,.036,.204,ink)
box(.644,1.087,-4.57,.068,.142,.08,charcoal)
box(.644,1.187,-4.57,.316,.196,.035,ink)
box(.62,1.014,-4.282,.14,.044,.208,ink)
for x in (1.04,2.901):
    box(x,1.124,-4.577,.057,1.464,.803,ink)
box(1.971,1.125,-4.944,1.86,1.454,.073,"2d302f")
for i in range(4):
    y = .402+i*.476
    box(1.966,y,-4.556,1.866,.045,.749,steel)
    box(1.966,y,-4.173,1.876,.051,.035,ink)
    if i==3: continue
    for j in range(4):
        x = 1.289+j*.455
        box(x,y+.045,-4.54,.425,.046,.591,cream)
        for k in range(5):
            savoury = ["bc7043","e2b26c","b57537","bb8c65","f6ce89","a05830","d08437"][(j+3*i)%7]
            for l in range(2):
                a, b = x+(k-2)*.077, -4.405-.268*l
                if (i+j)%3 == 0:
                    box(a,y+.11,b,.069,.078,.221,savoury)
                else:
                    rod((a,y+.111,b-.116),(a,y+.111,b+.116),.041,savoury,8)
                if (i+j)%2 and k < 4:
                    rod((a+.039,y+.181,b-.102),(a+.039,y+.181,b+.101),.039,savoury,7)
        box(x,y-.011,-4.143,.161,.064,.006,warm)
        box(x,y-.012,-4.138,.108,.013,.004,charcoal)
for i in range(3):
    box(.293+i*1.1,2.191,-4.843,1.09,.674,.082,ink)
save("Pepas_Counter")
for i, title in enumerate(("FRIETEN","SNACKS","BURGERS")):
    x = .293+i*1.1
    box(x,2.191,-4.796,1.034,.612,.018,"fff1dc")
    sign(title,x,2.392,-4.784,.492,.088,"8c1f24")
    for j,name in enumerate([("Klein","Groot","Speciaal"),("Kroket","Bitterballen","Viandel"),("Classic","Crispy","BBQ")][i]):
        sign(name,x-.175,2.26-j*.105,-4.784,len(name)*.047,.062,"291b1e")
        box(x+.324,2.261-j*.105,-4.782,.108,.012,.003,"682622")
for y in (.402,.878,1.354,1.83):
    box(1.971,y-.036,-4.193,1.842,.019,.02,"c7f2ff")
for z in (-1.19,-3.32):
    for x in (.12,1.11,2.22):
        turned(x,2.43,z,[(0,.056),(.013,.06)],"ffe8bf")
box(.644,1.191,-4.551,.275,.146,.007,"90c5bd")
save("Pepas_Light")
# Accent tubing is seen both through the corner window and from the till.
wall = (3.006,-1.674,-pi/2)
place(wall, lettering, 0, 1.91, 0, .575, "fff6ef", .015)
place(wall, sign, "VEGAN  FRITUUR",0,1.416,.016,1.304,.106,"ff3241")
save("Pepas_Neon")
for at,*panel in glass:
    place(at, box,*panel,"9ec3d4")
box(1.969,1.128,-4.174,1.818,1.38,.009,"c5ebf8")
save("Pepas_Glass")
export("Pepas")
