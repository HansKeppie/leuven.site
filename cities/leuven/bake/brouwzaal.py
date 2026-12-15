"""First floor of De Hoorn. Run via dehoorn.py.

The east entrance and the centre of the paired kettles share the axis
of the middle Sluisstraat arch. Dimensions are estimates in metres.
"""
from math import cos, sin, pi
from blender_mesh import add, box, rod, turned, oval, sign

CENTRE = 26.895
IVORY = "eee4c6"
COPPER = "ad704d"
RIM = "c18553"
DARK = "453328"
IRON = "323637"
CREAM = "d1c5ae"


def entrance(finish):
    # The doorway is recessed into the blue stone below the central arch.
    x = CENTRE
    with finish("Brouwzaal"):
        for dx in [-0.955, 0.955]:
            box(-0.239, 1.518, -x-dx, 0.195, 2.912, 0.09, IRON)
        for y in [2.523, 2.936]:
            box(-0.239, y, -x, 0.195, 0.124, 1.963, IRON)
        box(-0.325,2.726,-x,0.07,0.392,1.952,"2b3034")
        # Ramp to lobby. The low end meets the Sluisstraat terrain.
        add([(u,h,-x+k) for u,h in [(-0.004,0.09),(1.528,-0.121)] for k in [-0.944,0.944]],
            [(0,1,3,2)],"958c81")
        for d in [x-0.944,x+0.944]:
            add([(-0.004,0.09,-d),(1.528,-0.121,-d),(-0.004,-0.121,-d)],[(0,1,2)],"7f7568")
    for direction, name in [(1,"Noord"),(-1,"Zuid")]:
        d=x+direction*0.456
        with finish("Poort"+name):
            for dz in [-0.426,0.426]:
                box(-0.345,1.275,-d+dz,0.062,2.347,0.059,IRON)
            for y in [0.151,2.401]:
                box(-0.345,y,-d,0.073,0.112,0.91,IRON)
            for s in [-1,1]:
                a=-0.345+s*0.136
                b=-d+direction*0.322
                rod((a,0.949,b),(a,1.764,b),.022,"cbc4af")
                for y in [0.978,1.728]:
                    rod((-0.345,y,b),(a,y,b),.017,IRON)
        with finish("Poortglas"+name):
            add([(-0.345,y,-d+k) for k in [-0.433,0.433] for y in [0.121,2.429]],[(0,1,3,2)],"668082")


def kettle(finish):
    # Prototypes are instanced at the eight positions in shared/hoornVisit.ts.
    # Skirt radius 2.52 m, centre hatch facing +Z.
    with finish("Koepel"):
        turned(0,0,0,[(1.016,2.536),(1.099,2.551),(1.14,2.528),(1.309,2.321),
               (1.574,1.863),(1.824,1.234),(1.997,.701),(2.066,.539),(2.18,.385),
               (2.38,.321),(2.53,.317)],COPPER,48)
        turned(0,1.072,0,[(0,2.572),(.038,2.572),(.067,2.551)],RIM,48)
        turned(0,2.291,0,[(0,.349),(.071,.369),(.122,.321)],"83553d",28)
        for j in range(12):
            a=j*pi/6
            def pos(h,r):
                return r*cos(a),h,r*sin(a)
            for low,high in [((1.139,2.526),(1.578,1.864)),((1.578,1.864),(1.832,1.237)),
                             ((1.832,1.237),(2.006,.696))]:
                rod(pos(*low),pos(*high),.013,"925835",5)
    with finish("Mantel"):
        turned(0,0,0,[(-.07,2.364),(.06,2.437),(.43,2.504),(.719,2.487),
               (.951,2.413),(1.017,2.366)],"8d5b41",44)
        turned(0,.1,0,[(0,2.441),(.06,2.457),(.071,2.447)],RIM,44)
    with finish("Ketelsteen"):
        turned(0,0,0,[(0,2.52),(.93,2.52),(.978,2.461),(1.046,2.386)],"d5c3a2",48)
        # Red-brown tiled meander visible on the two east drums.
        for j in range(32):
            a,b=j*pi/16,(j+1)*pi/16
            y=.172 if j%2 else .748
            def p(t,h):
                return 2.533*cos(t),h,2.533*sin(t)
            add([p(t,h) for t,h in [(a,y),(b,y),(b,y+.091),(a,y+.091),(a,.173),
                                     (a+.03,.173),(a+.03,.834),(a,.834)]],
                [(0,1,2,3),(4,5,6,7)],"70352b")
    with finish("Beslag"):
        turned(0,-.021,0,[(0,2.659),(.119,2.659),(.164,2.592)],"b29a7d",48)
        # Inset service hatch, bead, six hinges, iron grab and brass plate.
        for h,r,w,colour in [(1.512,1.986,.602,"996440"),(1.539,2.004,.542,"463329"),
                             (1.579,2.028,.493,"653b29")]:
            add([(k,h+y,r-z) for k in [-w,w] for y,z in [(-.153,-.267),(.153,.267)]],[(0,2,3,1)],colour)
        for x in [-.613,.613]:
            rod((x,1.379,2.311),(x,1.745,1.719),.033,"d7a260")
            for h,z in [(1.415,2.273),(1.519,2.089),(1.679,1.811)]:
                rod((x-.057,h,z),(x+.057,h,z),.046,DARK)
        for x in [-.183,.183]:
            rod((x,1.459,2.238),(x,1.568,2.256),.024,IRON)
        rod((-.201,1.568,2.256),(.201,1.568,2.256),.023,IRON)
        for j in range(36):
            a=j*pi/18
            rod((2.513*cos(a),1.142,2.513*sin(a)),(2.513*cos(a),1.177,2.513*sin(a)),.024,DARK,5)
        for j in range(2):
            x=.928+j*.34
            rod((x,1.297,1.695),(x,1.979,1.695),.032,"ab834e")
            rod((x,1.981,1.621),(x,1.981,1.769),.118,DARK,14)
            rod((x,1.981,1.768),(x,1.981,1.774),.099,IVORY,14)
            rod((x,1.981,1.78),(x-.058,2.018,1.78),.008,"962e26",5)
        for a in [-1,1]:
            x=2.267*a
            rod((x,.36,.19),(x,1.477,.19),.089,IRON)
            turned(x,.137,.19,[(0,.195),(.145,.195),(.18,.086),(1.218,.072)],"28403f")
            turned(x,1.304,.19,[(0,.203),(.037,.203)],"9e2920",14)
    # Round vent, continuous from the cap to the underside of the gallery ceiling.
    with finish("Schouw"):
        turned(0,0,0,[(0,.311),(1,.311)],"87583f",28)
        for h in [.037,.492,.924]:
            turned(0,h,0,[(0,.313),(.003,.352),(.012,.351),(.014,.319)],"9d6f46",28)
    with finish("Voet"):
        turned(0,0,0,[(-2.217,1.521),(-2.02,1.981),(-1.606,2.227),
                         (-.327,2.409),(.057,2.37)],"573b2c",30)
        for h,r in [(-1.937,2.103),(-.773,2.438)]:
            turned(0,h,0,[(0,r),(.071,r)],IRON,30)
        for x in [-1.76,1.76]:
            for z in [-1.341,1.341]:
                turned(x,0,z,[(-3.783,.197),(-3.276,.161),(-1.38,.133),(-1.263,.283)],IRON,10)
                rod((x,-2.945,z),(x*.819,-1.34,z*1.49),.079,"454336")


def baluster(finish):
    # One metre repeat. Cast curls and small brass knuckles carry a wood handrail.
    with finish("Gietijzer"):
        box(.5,.057,0,1,.054,.058,IVORY)
        box(.5,.917,0,1,.044,.058,IVORY)
        box(.5,.97,0,1,.062,.087,"664329")
        for i in range(4):
            x=i*.25
            turned(x,0,0,[(0,.028),(.123,.025),(.173,.014),(.456,.015),(.478,.031),
                    (.502,.015),(.857,.013),(.898,.022),(.936,.028)],IVORY,6)
            for y,dy in [(.29,-.141),(.699,.14)]:
                for s in [-1,1]:
                    prev=(x,y-.087*(1 if dy<0 else -1),0)
                    for k in range(11):
                        angle=k*.483
                        r=.069-.0048*k
                        pt=(x+s*(.071-r*cos(angle)),y+dy+r*sin(angle)*(1 if dy<0 else -1),0)
                        rod(prev,pt,.011,IVORY,4)
                        prev=pt
        turned(0,.864,0,[(0,.037),(.123,.037),(.135,.06),(.17,.032)],RIM,9)


def hall(finish):
    entrance(finish)
    kettle(finish)
    baluster(finish)
    z=-CENTRE
    with finish("Brouwzaal"):
        # An exposed hall beam and checkerboard floor turn around the stair well.
        box(-15.53,-.006,z,31.065,.192,17.598,"918673")
        box(-15.58,12.068,z,31.08,.175,17.756,"bab3a5")
        box(-15.648,5.984,-18.111,30.998,12.216,.164,"a29a8d")
        box(-31.073,6.021,z,.138,12.098,17.7,"777163")
        for x in [-7.93,-15.193,-22.67]:
            box(x,11.571,z,.447,.933,17.587,"a19784")
            for k in [-1,1]:
                box(x,7.53,z+8.321*k,.448,7.426,.33,"958978")
        # Dark steel windows of the plant enclosure beyond the upper
        # gallery. Keep the ironwork and services on that back wall.
        box(-30.976,8.678,z,.096,5.646,16.527,"4e4b45")
        for j in range(28):
            box(-30.91,8.758,z-8.1+.6*j,.076,5.541,.044,IRON)
        for j in range(9):
            box(-30.904,6.127+j*.612,z,.083,.05,16.493,IRON)
        for side in [-1,1]:
            rod((-30.814,6.357,z+side*7.61),(-30.814,10.672,z+side*7.61),.129,"79543b")
            rod((-30.814,10.672,z+side*7.61),(-30.814,10.672,z+side*.133),.129,"79543b")
            for h in [7.409,9.613]:
                turned(-30.814,h,z+side*7.61,[(0,.176),(.114,.176)],"50463a",10)
            box(-30.913,7.199,z+side*1.15,.087,3.027,2.211,"342e2a")
        box(-30.709,9.101,z,.082,2.073,3.994,"3d3128")
        box(-30.651,9.101,z,.041,1.959,3.841,"aea79b")
        # Limestone nosing continues along each exposed gallery edge.
        for side in [-1,1]:
            box(-23.293,5.588,z+side*4.947,.171,.143,7.404,"b59467")
            box(-23.332,4.548,z+side*4.947,.073,1.327,7.404,"857461")
        for i in range(13):
            box(-15.606,11.797,z-7.922+i*1.318,30.811,.384,.18,"a49c8b")
        for x in [-4.78,-11.961,-18.935,-26.537]:
            for k in range(3):
                d=z+(k-1)*5.418
                for dx in [-1.07,1.07]:
                    rod((x+dx,11.942,d),(x+dx,10.917,d),.014,IRON,5)
                box(x,10.931,d,2.495,.102,.26,IRON)
        # Tall stained service wall on the south side. Match the tiled
        # dado and window breaks on the opposite masonry wall.
        for j in range(5):
            x=-3.131-j*6.249
            box(x,7.742,-18.224,4.041,6.95,.104,"776962")
            for i in range(7):
                box(x+(.5-i/6)*3.846,7.767,-18.29,.043,6.86,.079,IRON)
            for i in range(10):
                box(x,4.412+i*.732,-18.308,3.911,.043,.063,IRON)
        for k in [-1,1]:
            box(-15.823,3.623,z+k*5.045,30.985,.294,7.617,"b3a68e")
        box(-19.453,3.622,z,23.126,.296,2.491,"b9a98e")
        # Gallery across the full width and the split entrance stair from below.
        box(-27.217,4.668,z,7.734,1.984,17.363,"b5aa99")
        for x,y,n,rise,run in [(-1.35,.09,20,.184,.327),(-20.3,3.77,10,.189,.305)]:
            for i in range(n):
                box(x-(i+.5)*run,y+(i+.5)*rise-.04,z,run+.009,rise+.08,2.467,"c6bbaa")
                box(x-i*run-.006,y+(i+1)*rise-.025,z,.054,.051,2.474,"d8cbb1")
            for side_z in [-1,1]:
                a=z+side_z*1.236
                for i in range(n):
                    box(x-(i+.5)*run,y+rise*i/2,a,run+.006,(i+1)*rise,.071,"b6a48a")
        # Frame the glazed exit with two shallow jambs and twin arrow panels.
        for k in [-1,1]:
            box(-.526,1.62,z+k*1.743,.201,3.261,1.421,"8a7460")
            box(-.668,1.724,z+k*1.743,.089,.455,1.077,"19473e")
            for i in [-1,1]:
                rod((-.725,1.724,z+1.516*k),(-.725,1.724+.113*i,z+1.808*k),.023,IVORY)
        # Broad red brick piers and warm tiled dados behind the flues.
        for j in range(5):
            x=-3.134-j*6.254
            for wall in [-18.38, -35.143-j*.057]:
                box(x,3.968,wall,6.252,.322,.069,"886043")
                for side_x in [-1,1]:
                    box(x+side_x*2.519,4.761,wall,1.202,1.464,.066,CREAM)
            for side_x in [-1,1]:
                for height in [4.118,5.368]:
                    box(x+side_x*2.519,height,-35.086-j*.057,1.088,.097,.083,"6e3626")
    with finish("Brouwlicht"):
        for x in [-4.78,-11.961,-18.935,-26.537]:
            for k in range(3):
                box(x,10.869,z+(k-1)*5.418,2.357,.031,.194,"fff6ce")
        for i in range(5):
            x=-3.131-i*6.249
            box(x,7.742,-18.271,3.858,6.783,.022,"64564a")
