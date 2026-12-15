"""Herckenrode, Muntstraat 44. Imported by muntstraat.py before the GLB export."""
from math import sin, pi
from blender_mesh import add, box, rod, sign, save, oval

sand, light, blue, trim = "ccb493", "e1cdae", "777270", "a49a90"
iron, oak, walnut, gold = "242525", "814422", "582b1a", "bf965a"
centre = -.5
# Five bays. Keep these coordinates in step with the four glazed cutouts.
bays = [-5.13, -2.83, centre, 2.19, 4.93]


def curve(y, w, rise, z, radius, colour):
    def p(i):
        u = (i - 8) / 8
        return (centre + w * u, y + rise * (1 - u * u), z)
    for i in range(16):
        rod(p(i), p(i+1), radius, colour, 7)


def surround(x, y, top, upper):
    h = top - y
    w = 1.33
    for s in [-1, 1]:
        for i in range(8):
            box(x + s*.765, y + (i+.5)*h/8, .14, .21, h/8-.005, .17, light if i%4==1 else sand)
        box(x+s*.636, y+h/2, .133, .071, h, .09, walnut)
        box(x+s*.323, y+h/2, .155, .602, h-.05, .027, "415060" if upper else "4e423a")
    box(x, top+.094, .159, w+.414, .188, .161, sand)
    box(x, y-.058, .182, w+.43, .115, .27, light)
    box(x, y+h/2, .185, .052, h, .065, oak)
    for v in [y+.031,top-.031,top-.735]:
        box(x,v,.185,w,.071,.061,oak)
    if upper:
        for i in range(8):
            u=x+(i-3.5)*.165
            rod((u,y,.25),(u,y+.286,.25),.014,iron,5)
        for v in [.22,.29]:
            box(x,y+v,.255,1.36,.033,.055,iron)
        for s in [-1,1]:
            box(x+s*.322,top-.386,.174,.555,.585,.008,'748496')
            box(x+s*.321,y+.514,.174,.562,.931,.008,'364355')


def entrance():
    x = centre
    # Solid panelled oak leaf, letter slot, star handle and number plate.
    box(x,1.142,.154,1.34,2.38,.136,walnut)
    for i in range(7):
        box(x+.186*(i-3),1.142,.229,.181,2.344,.041,['8c4a26','965533','884525'][i%3])
    for h in [.051,2.19]:
        box(x,h,.259,1.352,.111,.063,oak)
    box(x,1.02,.261,.374,.076,.048,gold)
    box(x,1.029,.288,.309,.032,.011,walnut)
    for i in range(5):
        box(x+.472,1.082,.266,.177,.019,.02,iron,pi*i/5)
    oval(x+.472,1.082,.316,.037,.037,.067,gold,8)
    box(x+.77,1.495,.362,.151,.117,.037,light)
    sign('44',x+.77,1.495,.383,.103,.071,walnut)
    # A shallow basket arch with six radial glazing bars.
    box(x,2.69,.176,1.344,.914,.065,'514035')
    for i in range(16):
        a,b = (i-8)/8,(i-7)/8
        add([(x,2.247,.219),(x+b*.665,2.927+.203*(1-b*b),.219),
             (x+a*.665,2.927+.203*(1-a*a),.219)],[(0,1,2)],'485862')
    for i in [-1,1]:
        for u,v in [(.65,2.57),(.646,2.92),(.315,3.073)]:
            rod((x,2.248,.242),(x+i*u,v,.242),.018,oak)
        box(x+i*.762,1.48,.207,.222,3.01,.229,blue)
        for u in [.697,.825]:
            box(x+i*u,1.528,.32,.034,2.898,.034,trim)
        box(x+i*.77,.106,.242,.292,.433,.237,blue)
        box(x+i*.852,3.222,.222,.241,.414,.247,trim)
        for k in range(3):
            oval(x+i*.834,3.01+k*.133,.351,.098,.069,.055,blue,7)
    for i in range(3):
        curve(2.954+i*.061,.7+i*.057,.194,.298,.047,[blue,trim,blue][i])
    # Dated tablet, garlands, keystone and cornice above the arch.
    for i in range(15):
        u=(i-7)/7
        box(x+u*.125,3.504,.185,.126,.42+.245*(1-u*u),.155,trim)
    for y in [3.345,3.605]:
        box(x,y,.289,1.998,.066,.175,blue)
    for i in [-1,1]:
        for j in range(12):
            t=j/11
            oval(x+i*(.109+.689*t),3.523-.109*sin(t*pi),.3,.047,.044,.035,blue,6)
    for i in range(5):
        box(x,3.211,.361,.048,.247,.083,light if i==2 else trim,(i-2)*.325)
    for i in range(2):
        curve(3.63+i*.075,1.042,.353,.331,.056,[blue,trim][i])
    box(x,3.794,.303,.63,.226,.083,sand)
    sign('1772',x,3.793,.349,.418,.133,'54463e')


def build():
    for s in [-1,1]:
        x=s*6.574
        rod((x,-.21,.223),(x,7.631,.223),.048,'514945')
        for h in [.2,2.5,4.96,7.22]:
            box(x,h,.199,.131,.071,.165,iron)
    for y,w,d,h,c in [(7.42,13.32,.217,.111,sand),(7.55,13.32,.316,.158,light),
                       (7.72,13.34,.425,.196,sand),(7.88,13.35,.61,.143,'eee1c5')]:
        box(0,y,.108,w,h,d,c)
    for x in bays:
        surround(x,4.75,7.012,True)
        if x!=centre:
            surround(x,.826,3.36,False)
    for x in [-5.984,-3.975,-1.664,.725,3.586,6.17]:
        rod((x,6.707,.162),(x,7.34,.162),.021,iron,6)
        rod((x-.133,6.917,.17),(x+.133,6.917,.17),.019,iron,6)
        for h in [3.036,4.39,6.593]:
            box(x,h,.209,.117,.129,.125,iron)
    # Uneven sandstone base, stopping either side of the door.
    for i in range(6):
        for j in range(25):
            x=-6.66+j*.548+(i%2)*.274
            a,b=max(-6.66,x-.272),min(6.66,x+.272)
            if x<centre:b=min(b,centre-.88)
            else:a=max(a,centre+.88)
            if b-a>.04:
                box((a+b)/2,.172*i-.162,.125,b-a,.166,.134,[sand,'b9a489','c7b192'][(i+j*2)%3])
    entrance()
    # Two retracted blinds. The centre of the cornice stays visible.
    for left,right in [(-6.43,-1.6),(.6,6.412)]:
        x=(left+right)*.5
        w=right-left
        box(x,3.672,.351,w,.21,.328,'282629')
        rod((left,3.72,.512),(right,3.72,.512),.077,'242427',10)
        box(x,3.532,.519,w,.261,.046,'231f25')
        sign('restaurant mykene',x,3.538,.549,2.23,.155,'efe8d5')
        for s in [-1,1]:
            u=x+s*(w/2-.397)
            sign('Duvel',u,3.538,.549,.543,.163,'b72b1e')
    for x in [-3.982,1.031]:
        box(x,1.618,.233,.614,.935,.123,'513828')
    save('Herckenrode')
