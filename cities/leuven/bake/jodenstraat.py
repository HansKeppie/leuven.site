"""Jodenstraat 4 and the former Head Post Office on Smoldersplein.
blender -b --factory-startup --python cities/leuven/bake/jodenstraat.py
"""
from math import atan2, cos, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, turned, save, sign, vertices

rng = Random(236)
coal, iron, lead, pewter = "1b1b20", "343844", "53515a", "838187"
ivory, cream, white, zinc = "ebe2bd", "eae2d7", "fcf7ed", "a7a9ac"
teal, honey = "387875", "cc9344"
grey, stone, granite = "aaa6a4", "968e8b", "797274"
umber, ruby = "633d2c", "b63242"
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)


def export(name):
    for mesh in bpy.data.meshes:
        if mesh.users and mesh.validate():
            raise ValueError(f"Invalid mesh {mesh.name}")
    bpy.ops.export_scene.gltf(
        filepath=str(here.parent / f"static/game/{name}.glb"),
        export_format="GLB",
        export_yup=True,
        export_vertex_color="ACTIVE",
        export_materials="NONE",
    )
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)


def block(a, b, low, high, start, stop, colour):
    box((a+b)/2, (low+high)/2, (start+stop)/2, b-a, high-low, stop-start, colour)


def face(points, colour):
    add(points, [tuple(range(len(points)))], colour)


def disc(x, y, d, r, colour, depth=.012, n=22):
    rod((x, y, d-depth/2), (x, y, d+depth/2), r, colour, n)


def frame(x, y, d, width, height, rail, depth, colour):
    for s in [-1, 1]:
        box(x+s*(width-rail)/2, y, d, rail, height, depth, colour)
        box(x, y+s*(height-rail)/2, d, width-rail*2, rail, depth, colour)


def number(x, y, d, label):
    box(x, y, d, .181, .129, .016, white)
    sign(label, x, y, d+.011, .125, .075, coal)


def pane(x, y, d, w, h, parts=3, trim=zinc, shade="475464"):
    # Inset perimeter, narrow bead, fixed lights and an outer sill.
    box(x,y,d,w+.036,h+.034,.142,coal)
    for i in range(parts):
        u = x+w*((i+.5)/parts-.5)
        box(u,y,d+.079,w/parts-.045,h-.081,.024,shade if i else "647177")
        box(u-.019,y,d+.098,w/parts-.123,h-.177,.018,rng.choice([shade,"495862","394352"]))
        if i:
            box(u-w/(2*parts),y,d+.104,.069,h-.031,.093,trim)
    frame(x,y,d+.105,w,h,.051,.125,trim)
    box(x,y-h/2-.012,d+.141,w+.135,.074,.281,granite)


def glass(x, y, d, w, h, col):
    a,b = x-w/2+.033,x+w/2-.033
    c,e = y-h/2+.047,y+h/2-.038
    face([(a,c,d),(b,c,d),(b,e,d),(a,e,d)],col)


def pull(x, y, d):
    for j in [-1,1]:
        disc(x,y+j*.188,d+.036,.016,pewter,.103,10)
    rod((x,y-.293,d+.083),(x,y+.293,d+.083),.021,"c4c6bf",10)
    disc(x-.066,y-.063,d+.009,.023,lead)


def pipe(x, top, d):
    rod((x,-.531,d),(x,top,d),.047,zinc,10)
    for y in [.382,2.964,4.358,6.519]:
        if y < top:
            rod((x,y,d),(x,y+.065,d),.055,granite,10)



clay, deep, sand, pale = "b3644e","86412e","d5c2a6","dfd9cf"
slate, limestone = "474959","aaa5a4"


def swivel(name,x,d,a):
    move(0,x,0,d,a)
    save(name)


def arch(x,y,d,r,t,h,colour,n=20,ry=None,a=0,b=pi):
    # Extrude each voussoir between concentric ellipses.
    ry=ry if ry is not None else r
    for j in range(n):
        points=[]
        for z in [d-h,d]:
            for rad,q in [(t,j),(t,j+1),(0,j+1),(0,j)]:
                u=a+(b-a)*q/n
                points.append((x+(r+rad)*cos(u),y+(ry+rad)*sin(u),z))
        add(points,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],
            colour[j%len(colour)] if isinstance(colour,list) else colour)


def coat(x,y,d,col):
    # A display form on a small wooden base.
    box(x,y+.051,d,.376,.064,.328,umber)
    rod((x,y+.068,d),(x,y+.781,d),.028,stone)
    oval(x,y+1.454,d,.104,.126,.095,"d4b28e")
    loft([(x,y+a,d,b,c) for a,b,c in [(.5,.197,.119),(.956,.174,.132),
        (1.246,.224,.128),(1.329,.082,.093)]],col,10)
    for k in [-1,1]:
        rod((x+.187*k,y+1.216,d),(x+.249*k,y+.634,d+.032),.073,col)
        box(x+k*.063,y+1.213,d+.123,.077,.195,.037,col,-k*.493)
    for j in range(5):
        disc(x,y+.613+j*.132,d+.136,.013,honey,.012,8)


def shop_light(x,w,low,top):
    box(x,(low+top)/2,-.674,w,top-low,.078,"382d26")
    frame(x,(low+top)/2,-.011,w,top-low,.067,.16,"564f48")
    box(x,low,.031,w+.06,.088,.257,stone)
    box(x,top-.084,-.303,w-.066,.059,.373,"dcc394")
    for k in [-1,1]:
        rod((x+.211*k,top-.08,-.28),(x+.211*k,top-.126,-.28),.046,"ffdca8",8)


def cloth(a,b,low,top,d,col):
    w=b-a
    pitch=atan2(top-low,d-.082)
    i=len(vertices)
    box(0,0,0,w,.066,((top-low)**2+(d-.082)**2)**.5,col)
    for k in range(i,len(vertices)):
        x,v,y=vertices[k]
        vertices[k]=((a+b)/2+x,-(d+.082)/2+cos(pitch)*v-sin(pitch)*y,
            (top+low)/2+v*sin(pitch)+y*cos(pitch))
    box((a+b)/2,low-.147,d,w,.336,.041,col)
    for x in [a+.142,b-.142]:
        rod((x,top-.516,.062),(x,low-.043,d-.046),.022,iron,7)


# De Blick spans two buildings. The corner window and the small side
# window meet the older stone base. The shop door is beside number 2.
left, join, right = -9.77,-1.61,1.61
side = -atan2(8.46,-1.08)
# Keep the two ground-floor displays open where the walls turn.
# The backs meet behind their glass, clear of the return's brick skin.
block(left+1.031,join,-.819,11.842,-3.04,-.717,clay)
block(left,join,3.719,11.842,-.272,.023,clay)
block(left+.681,join,3.719,11.842,-2.841,-.202,clay)
block(join,right,3.703,7.945,-3.184,.014,"a58164")
block(join,right,-.465,3.72,-2.948,-1.123,deep)
block(left,-9.438,-.593,3.798,-.302,.036,clay)
for a,b in [(-7.988,-7.428),(-5.824,-5.181),(-3.609,-3.1),(-2.328,-1.319),(1.305,right)]:
    block(a,b,-.593,3.798,-1.167,.036,clay)
block(left,join,3.171,3.829,-.284,.023,clay)
block(-7.988,join,-.639,.745,-.831,.035,clay)
save("DeBlick_Brick")
block(-8.539,-1.049,-.939,11.818,-1.987,-.738,"924b37")
block(-8.539,0,2.839,11.818,-.281,.026,"924c36")
block(-8.539,-.69,2.839,11.818,-1.479,-.267,"924c36")
block(-8.539,-1.652,-.941,2.845,-1.557,.022,"924c36")
block(-.384,0,-.911,2.845,-.268,.022,deep)
swivel("DeBlick_Diagonal",left,0,side)
# White bands and paired high windows on the older corner house.
for x in [-8.751,-6.676,-4.393,-2.641]:
    box(x,7.662,.046,.151,8.018,.116,sand)
    for y in [4.587,7.126,10.155,11.246]:
        box(x,y,.124,.324,.136,.096,stone)
        box(x,y+.043,.131,.193,.175,.094,cream)
for y in [4.197,7.883,10.783]:
    box(-5.693,y,.042,8.155,.111,.098,sand)
for x in [-6.643,-4.407]:
    pane(x,5.888,.018,1.331,2.572,2,lead)
    pane(x,9.394,.018,1.343,1.603,2,lead)
    for y in [4.598,7.239,8.584,10.262]:
        box(x,y,.128,1.443,.181,.113,sand)
    for j in [-1,1]:
        box(x+j*.726,7.62,.077,.141,7.942,.123,sand)
    box(x,7.884,.091,.309,.301,.073,pale,pi/4)
box(-5.689,11.746,.042,8.193,.168,.331,slate)
for j in range(18):
    box(left+.213+.454*j,11.603,.151,.117,.157,.168,umber)
box(.01,7.93,.043,3.256,.259,.365,slate)
for x in [-.594,.593]:
    pane(x,5.86,.014,.84,1.626,2,"cbc4c3")
box(0,6.771,.054,2.492,.47,.136,stone)
box(0,6.531,.142,2.43,.118,.181,granite)
for j in range(6):
    box(-5.646,11.856+.24*j,-2.046,8.315-j*1.392,.257,4.223-.577*j,slate)
    box(0,8.048+.275*j,-1.577,3.345,.294,3.311-.511*j,slate)
# Projecting attic under the small central pediment.
box(-5.681,12.475,-.153,2.419,1.268,.566,deep)
pane(-5.681,12.474,.096,1.143,1.155,2,lead)
for j in range(4):
    box(-5.681,13.139+j*.253,.036,2.92-.564*j,.283,.273,stone if j%2==0 else clay)
turned(-5.681,13.988,.026,[(0,.166),(.147,.166),(.358,.04)],lead,10)
pipe(-1.706,11.699,.137)
save("DeBlick_Eaves")
for y in [5.592,9.437]:
    for x in [-6.104,-1.457]:
        pane(x,y,.024,.991,2.104,2,"625755")
shop_light(-1.018,1.236,.051,2.819)
coat(-1.006,.118,-.377,"775333")
block(-1.689,-.311,-.816,.079,-.706,.062,granite)
box(-4.953,.123,.039,6.604,1.066,.098,"b1a69b")
for j in range(5):
    box(-4.953,-.222+.187*j,.09,6.604,.016,.018,pewter)
pipe(-.136,10.721,.081)
swivel("DeBlick_Return",left,0,side)


for x in [-6.643,-4.407]:
    glass(x,5.888,.135,1.331,2.572,"3c434b")
    glass(x,9.394,.135,1.343,1.603,"5d646c")
for x in [-.594,.593]:
    glass(x,5.86,.132,.84,1.626,"63717d")
i=len(vertices)
for y in [5.592,9.437]:
    for x in [-6.104,-1.457]:
        glass(x,y,.135,.991,2.104,"53515a")
move(i,left,0,0,side)
save("DeBlick_Glass")

windows = [(-8.713,1.45,-.304),(-6.626,1.594,.723),(-4.395,1.57,.721),(-2.713,.762,.724)]
block(-9.471,-7.973,-.84,-.295,-.687,.062,granite)
for x,w,b in windows:
    shop_light(x,w,b,3.151)
    if w>.9:
        coat(x,b+.136,-.331,rng.choice(["616046","956947","695548"]))
        for j in [-1,1]:
            box(x+w*.33*j,b+.227,-.304,.238,.171,.281,umber)
    else:
        for j in range(5):
            box(x,b+.373+j*.32,-.324,.567,.039,.423,sand)
            box(x,b+.45+j*.32,-.344,.323,.114,.308,"975244")
for x in [-9.693,-8.024,-1.657]:
    box(x,1.567,.07,.159,3.806,.151,granite)
for j in range(6):
    for k in range(10):
        box(-7.655+k*.621,-.322+.169*j,.076,.609,.162,.116,rng.choice(["a79378","ab9576","8d8272"]))
box(-4.331,.371,.159,.524,.227,.157,iron)
for j in range(7):
    box(-4.528+j*.069,.373,.241,.021,.185,.021,pewter)
box(-2.555,.426,.273,1.137,.083,.386,"a29a8c")
for k in [-1,1]:
    box(-2.555+k*.402,.126,.284,.121,.598,.368,"8d8272")
# A cream and charcoal cloth poster hangs above the corner light.
box(-8.695,6.572,.112,1.329,3.947,.113,"d0bfa4")
box(-8.695,4.809,.19,1.326,.416,.072,coal)
sign("Barbour",-8.695,4.819,.236,1.045,.174,cream)
for j in range(17):
    box(-9.296+.075*j,5.471,.174,.075,.879+.312*sin(j),.015,rng.choice(["656b54","8f7d64","a19375"]))
for k in [-1,1]:
    box(-8.702+k*.199,5.808,.188,.169,1.313,.019,iron,-k*.071)
    disc(-8.708+k*.237,6.58,.182,.097,"967660")
box(-8.711,8.084,.178,.317,.194,.036,umber)
sign("DE BLICK",-8.695,7.752,.219,.937,.115,iron)
box(-8.731,4.274,.183,.941,.24,.036,"285191")
sign("JODENSTRAAT",-8.731,4.274,.207,.819,.119,white)
box(-9.698,3.282,.204,.485,.592,.027,"325297")
box(-9.698,2.796,.204,.455,.338,.028,white)
disc(-9.701,2.338,.209,.204,ruby)
disc(-9.701,2.338,.223,.161,white)
for x in [-9.811,-9.613]:
    disc(x,3.446,.223,.051,white)
    box(x,3.253,.226,.069,.247,.026,white)
save("DeBlick_Trim")
cloth(-9.675,-1.626,3.303,3.909,1.622,"393637")
cloth(-1.523,1.477,3.331,3.751,1.364,"423d3c")
sign("DE BLICK",-5.649,3.159,1.647,2.565,.239,"f8f2e7")
save("DeBlick_Awning")
# The wider clothing display at the left of the glazed entrance.
shop_light(-.597,1.434,.083,2.964)
coat(-.827,.209,-.336,"674737")
coat(-.343,.222,-.383,"bf6851")
box(-.601,.134,-.353,1.523,.112,.735,"8c6841")
box(.038,3.318,.063,2.691,.675,.198,"5f5244")
sign("DE BLICK",.038,3.288,.191,2.23,.331,"18191d")
number(-1.436,1.756,.066,"4")
frame(.706,1.505,.006,1.167,2.946,.042,.063,iron)
box(.706,.036,-.338,1.16,.093,1.031,granite)
box(.706,1.548,-.318,1.171,3.021,.096,"392c27")
for j in range(5):
    box(.716,.361+.392*j,-.258,.879,.086,.103,"81603f")
pull(.264,1.479,.056)
box(.707,2.113,.011,1.133,.059,.022,"9c8660")
save("DeBlick_Door")
for x,w,b in windows+[(-.597,1.402,.14),(.706,1.151,.122)]:
    glass(x,(b+2.982)/2,.019,w,2.982-b,"8b948f")
i=len(vertices)
glass(-1.018,1.404,.031,1.139,2.664,"a2a19f")
move(i,left,0,0,side)
save("DeBlick_Screen")
export("DeBlick")


# Former head post office. The two portals share a corner pier and
# one open vestibule. Local coordinates of the second elevation run
# from the tower towards Smoldersplein.
turn = atan2(38.53,3.61)
portal = 2.118
across = 2.542
west, corner, end = -19.24,4.45,15.186
floor, ledge, crown = .128,5.709,11.46
plum, light, rust, cool = "735456","ddd7cb","b7533a","989894"
wall, trim = "b55941","d6ccc0"
post_red, bright = "ce122e","fcf9e9"


def rotate(start):
    move(start,corner,0,-.02,turn)


def pitch_roof(a,b):
    # The ridge returns to the tile roof behind the front.
    y=crown+.26
    face([(a,y,.245),(b,y,.245),(b,y+3.031,-4.793),(a,y+3.031,-4.793)],slate)
    face([(a,y+3.031,-4.793),(b,y+3.031,-4.793),(b,y-1.214,-9.173),(a,y-1.214,-9.173)],"494652")
    for x in [a,b]:
        face([(x,y-1.916,.245),(x,y,.245),(x,y+3.031,-4.793),(x,y-1.214,-9.173),(x,y-1.916,-9.173)],deep)
    for j in range(13):
        box((a+b)/2,y+.232*j,.245-.386*j,b-a,.046,.048,"585462")


# Wall shell. The upper block bridges both openings. Keep the two
# floor-level walls back behind the glass of the inner doors.
block(west,.856,-.974,crown,-5.511,.044,wall)
block(.853,4.47,4.046,crown,-5.458,.038,wall)
block(.692,4.898,-.428,4.094,-5.458,-3.873,clay)
block(3.287,4.532,-.364,4.19,-1.337,.076,wall)
block(-16.277,-7.858,0,crown,-5.516,.183,"b45840")
save("PostKruidvat_Brick")
block(0,end,4.033,crown,-4.83,.038,wall)
block(3.809,end,-.713,4.274,-4.81,.033,wall)
block(0,1.396,-.278,4.051,-1.081,.065,wall)
block(8.017,end,0,crown,-4.816,.153,rust)
swivel("PostKruidvat_Diagonal",corner,-.02,turn)

# Tiled floor just above the sloping entrance paving, two sliding
# panels and a glimpse of product shelves through the rear glass.
for j in range(10):
    for k in range(10):
        box(.99+j*.389,.075,-.204-k*.389,.388,.096,.388,rng.choice(["484849","46444a","3e4047"]))
box(2.612,4.076,-1.943,3.878,.117,3.941,pale)
box(2.878,2.035,-3.836,4.061,4.039,.078,"d6d1c5")
box(.857,2.052,-1.963,.046,4.114,3.911,light)
for x,z,angle in [(2.118,-3.778,0),(.884,-2.496,pi/2)]:
    i=len(vertices)
    box(0,1.321,-.024,2.161,2.417,.031,"474446")
    frame(0,1.361,.052,2.217,2.49,.065,.132,zinc)
    box(0,1.335,.092,.049,2.327,.055,zinc)
    for sx in [-.534,.534]:
        for j in range(4):
            box(sx,.397+.429*j,.012,.954,.043,.058,"b3ad9c")
            for k in range(7):
                box(sx+(k-3)*.131,.518+.429*j,.015,.096,.194,.044,
                    rng.choice(["e1b4ac","c57878","7ba8a7","a5baa2","dfd9d4"]))
        box(sx,1.343,.101,1.008,.101,.031,"bd3137")
        pull(sx*.319,1.23,.157)
    move(i,x,0,z,angle)
save("PostKruidvat_Door")
glass(2.118,1.331,-3.689,2.129,2.371,"8797a3")
i=len(vertices)
glass(0,1.331,.087,2.129,2.371,"8797a3")
move(i,.884,0,-2.496,pi/2)
save("PostKruidvat_Screen")


def band(a,b,y,h,d,col):
    box((a+b)/2,y,d,b-a,h,.129,col)


def key(x,y,z,scale):
    box(x,y,z,scale*.737,scale,.249,pale)
    box(x,y,z+.124,.482*scale,.482*scale,.187,sand,pi/4)


def crest(x,y,z):
    # Scrolls turn up around the post horn relief.
    for s in [-1,1]:
        box(x+s*.794,y-.666,z,1.774,.177,.498,stone,s*-.476)
        box(x+s*.789,y-.819,z-.024,1.611,.062,.409,light,s*-.477)
        arch(x+s*.481,y+.022,z+.077,.157,.093,.204,granite,15,a=-.811,b=4.62)
    disc(x,y,z,.551,limestone,.212,29)
    disc(x,y,z+.122,.468,granite,.077,30)
    disc(x,y,z+.168,.379,light,.046,30)
    arch(x-.059,y,z+.211,.153,.064,.061,stone,18,ry=.121,a=-2.83,b=2.898)
    box(x+.152,y+.041,z+.191,.314,.048,.077,stone,.649)
    box(x+.268,y+.129,z+.196,.033,.194,.077,stone,.666)
    key(x,y+.481,z+.083,.226)


def gateway(x):
    low, r = 2.824,1.189
    # The portal has a white stone ground floor. Only the thin brick
    # joints show between the horizontal courses on the corner pier.
    for j in range(13):
        y = .199+.424*j
        t = 1.516 if y < 4.068 else max(0,1.54-(y-4.068)*1.58)
        if t:
            for s in [-1,1]:
                box(x+s*(2.24+t)/2,y,.132,2.24-t,.346,.213,trim)
        else:
            box(x,y,.132,4.478,.346,.213,trim)
    for y,h,d,c in [(5.532,.176,.535,granite),(5.684,.141,.724,stone),
                    (5.825,.121,.684,light),(5.939,.077,.575,iron)]:
        band(x-2.324,x+2.324,y,h,d,c)
    for s in [-1,1]:
        box(x+s*(r+.1),1.481,-.143,.211,2.981,.649,light)
        box(x+s*(r+.271),1.52,.152,.246,3.111,.256,"a7a29a")
        box(x+s*(r+.319),.347,.154,.404,.831,.39,stone)
        for y in [2.717,2.899,3.814]:
            box(x+s*(r+.302),y,.156,.429,.117,.401,light)
        rod((x+s*(r+.288),2.864,.337),(x+s*(r+.288),3.744,.337),.108,limestone,10)
        disc(x+s*(r+.262),3.761,.387,.157,pale,.251)
    for j in range(15):
        a,b = pi*j/15,pi*(j+1)/15
        l,h = x+r*cos(b),x+r*cos(a)
        face([(l,low+r*sin(b),.042),(h,low+r*sin(a),.042),(h,4.14,.042),(l,4.14,.042)],limestone)
    arch(x,low,.182,r,.179,.581,light,29)
    arch(x,low,.269,r+.179,.153,.34,"aaa39c",26)
    key(x,low+r+.093,.272,.372)
    box(x,4.156,.289,3.429,.187,.648,"aaa59d")
    box(x,4.246,.307,3.363,.061,.612,light)
    crest(x,5.083,.362)
    for delta in [-.661,.661]:
        rod((x+delta,3.519,-.086),(x+delta,4.044,-.086),.023,iron)
    box(x,3.211,-.074,1.914,.581,.265,"ab1020")
    box(x,3.211,.062,1.907,.565,.025,post_red)
    sign("Kruidvat",x+.203,3.217,.092,1.284,.298,bright)
    arch(x-.645,3.221,.105,.18,.013,.024,bright,27,b=2*pi)
    for j in [-1,1]:
        for k in [-1,1]:
            disc(x-.645+j*.061,3.221+k*.061,.104,.037,bright,.019,8)


gateway(portal)
i=len(vertices)
gateway(across)
rotate(i)
for j in range(13):
    box(4.427,.197+.424*j,.023,.458,.36,.484,pale)
save("PostKruidvat_Portals")


# Stone crosses, pale lintels, wrought iron in the lower lights and
# rows of basement vents. The two fronts have different bay widths.
front_rows = [(-12.841,3,2.822),(-9.453,2,1.959),(-5.695,3,2.576),(-2.127,3,2.609)]
side_rows = [(6.726,2,1.913),(9.469,2,1.728),(11.492,2,1.739),(13.527,2,1.726)]


def cross(x,y,d,n,w,h,bars):
    col=limestone if bars else trim
    box(x,y,d,w,h,.197,"303645")
    for s in [-1,1]:
        box(x+s*(w/2+.065),y,d+.057,.168,h+.129,.206,col)
        box(x+s*(w/2+.165),y,d+.088,.062,h+.163,.186,light)
    for k in range(1,n):
        box(x+w*(k/n-.5),y,d+.122,.109,h+.051,.197,col)
    for a in [-.5,.141,.49]:
        box(x,y+h*a,d+.126,w+.396,.131,.284,col)
    box(x,y-h*.5-.064,d+.119,w+.557,.093,.384,cool)
    if bars:
        for i in range(n):
            u=x+w*((i+.5)/n-.5)
            for k in [-1,0,1]:
                box(u+k*w*.221/n,y,d+.218,.024,h,.024,"24232c")
            for j in [-.412,-.093,.261,.417]:
                box(u,y+h*j,d+.218,w/n-.077,.023,.032,coal)
            for s in [-1,1]:
                box(u,y-.163*h,d+.223,.026,h*.388,.039,iron,s*.41)
                disc(u,y+s*.377,d+.249,.054,iron,.041,7)
    else:
        arch(x,y+h*.495,d+.112,w*.501,.159,.18,[rust,sand],15,.487)
        key(x,y+h*.501+.47,d+.179,.286)
        box(x,y+h*.497+.194,d+.142,w*.6,.191,.122,sand)


def plinth(a,b):
    band(a,b,.129,1.781,.146,cool)
    band(a,b,.982,.187,.246,granite)
    band(a,b,1.426,.791,.204,"b0aaa1")
    band(a,b,1.868,.166,.349,limestone)
    for k in range(round((b-a)/.391)):
        u=a+.311+.391*k
        box(u,.947,.206,.009,1.868,.018,stone)
        box(u,1.344,.277,.289,.419,.065,"c6bdb0",pi/4)
    for x in [a+.866,b-.971]:
        if b-a>3.317:
            box(x,.624,.247,1.294,.386,.092,iron)
            for j in range(11):
                box(x-.587+.117*j,.624,.313,.033,.377,.074,pewter)


def striation(a,b):
    for y in [2.858,4.669,5.527,6.472,7.976,9.918,10.893]:
        band(a,b,y,.146,.069,sand)
    band(a,b,5.731,.269,.183,granite)
    band(a,b,5.851,.087,.226,light)
    band(a,b,5.599,.084,.269,stone)
    band(a,b,11.156,.289,.212,light)
    band(a,b,11.346,.146,.267,granite)
    band(a,b,11.524,.182,.266,iron)
    for j in range(round((b-a)/.402)):
        box(a+.151+j*.402,11.051,.174,.134,.211,.292,pale)


def quoins(x,low=1.752,high=11.167):
    for j in range(round((high-low)/.387)):
        box(x,low+.182+.387*j,.113,.58 if j%2 else .364,.348,.278,light)


for rows,ends in [(front_rows,(west,corner)),(side_rows,(0,end))]:
    i=len(vertices)
    is_side = rows is side_rows
    striation(*ends)
    plinth(4.831,end) if is_side else plinth(-16.047,.489)
    for x,n,w in rows:
        d=.237 if x < -7.89 or x>8 else .167
        cross(x,3.407,d,n,w,2.887,True)
        cross(x,8.094,d,n,w,3.163,False)
        if x < -7.89 or 8 < x < 14:
            box(x,5.323,.281,w+.379,.518,.2,limestone)
    for x in ([.207,4.917,8.05,14.894] if is_side else [-18.996,-15.956,-7.889,-.204,4.238]):
        quoins(x,.136 if x in [.207,4.917,4.238,-.204] else 1.821)
    if is_side:
        box(11.469,5.321,.398,6.086,.523,.187,"8d7e71")
        sign("POSTERIJEN",11.468,5.347,.524,5.563,.306,"dbbd77")
        rotate(i)
save("PostKruidvat_Masonry")
for rows in [front_rows,side_rows]:
    i=len(vertices)
    for x,n,w in rows:
        d=.237 if x < -7.89 or x>8 else .167
        for y,h in [(3.407,2.887),(8.094,3.163)]:
            glass(x,y,d+.111,w,h,"71767d" if y>4 else "80888b")
    if rows is side_rows:
        rotate(i)
save("PostKruidvat_Glass")

# Separate white doors at number 2. Red and light wedges alternate
# inside the arch, with a fanlight and paired dark grilles below.
steps = -17.701
box(steps,1.389,.106,2.108,3.395,.102,white)
for k in [-1,1]:
    u=steps+k*.494
    frame(u,1.555,.203,.956,2.801,.092,.139,pale)
    frame(u,.821,.247,.73,.573,.052,.054,light)
    box(u,.821,.287,.264,.264,.047,cream,pi/4)
    box(u,1.244,.256,.532,.058,.044,coal)
    box(u,2.12,.201,.658,1.409,.114,iron)
    for j in [-1,0,1]:
        box(u+j*.129,2.131,.274,.026,1.389,.026,granite)
    disc(u-k*.276,1.239,.289,.049,iron,.121)
disc(steps,2.937,.128,.974,white,.164)
for j in range(-2,3):
    h=.703-.119*abs(j)
    box(steps+j*.271,2.994+h/2,.247,.162,h,.037,coal)
arch(steps,2.929,.354,.937,.198,.203,[rust,cream],19)
arch(steps,2.929,.449,1.135,.183,.326,cool,25)
for k in [-1,1]:
    box(steps+k*1.12,1.343,.221,.199,3.326,.383,limestone)
    disc(steps+k*1.212,2.914,.454,.157,limestone,.156)
for k in range(3):
    box(steps,.169-.143*k,.304+k*.178,2.253,.203,.258,granite)
number(steps+1.317,2.86,.349,"2")
box(steps-.488,1.689,.311,.612,.386,.041,cream)
sign("Clavis",steps-.488,1.712,.345,.481,.111,"642e2d")
cross(steps,8.093,.166,2,1.855,3.147,False)
save("PostKruidvat_Steps")


def finial(x,y,d=0):
    turned(x,y,d,[(0,.18),(.13,.21),(.28,.11),(.34,.16),(.454,.09),(.842,.013)],stone,8)


def gable(x,w,y):
    # Stepped shoulders with stone finials, a tall central light
    # and a curved crest above the attic.
    for j in range(10):
        span=w*(1-.073*j)
        for k in [-1,1]:
            box(x+k*span*.5,y+.207+.404*j,.209,.204,.405,.206,pale)
            if j in [0,5]:
                finial(x+k*span*.5,y+.409+.404*j,.243)
    band(x-w/2,x+w/2,y+.264,.159,.315,pale)
    pane(x,y+1.926,.194,1.187,2.081,2,light)
    arch(x,y+2.921,.349,.726,.134,.193,[light,stone],19,.381)
    key(x,y+3.368,.356,.277)
    arch(x,y+3.977,.314,.928,.233,.245,sand,17,.47)
    box(x,y+3.941,.191,2.041,.168,.346,light)
    for k in [-1,1]:
        arch(x+k*(w*.329),y+1.001,.347,.429,.106,.183,light,17,a=-1.876,b=2.991)
    finial(x,y+4.593,.177)
    rod((x,y+5.33,.166),(x,y+5.911,.166),.023,iron)


gables = [(-11.955,7.732,11.311),(11.489,6.818,11.423)]
pitch_roof(west,-.221)
gable(*gables[0])
i=len(vertices)
pitch_roof(4.971,end)
gable(*gables[1])
rotate(i)
for x in [-16.617,-6.149,-2.262]:
    box(x,12.437,-.882,.97,1.171,.789,iron)
    pane(x,12.421,-.596,.586,.795,1,light)
    turned(x,12.909,-.911,[(0,.923),(.815,.046)],slate,4)
    finial(x,13.687,-.911)
for x in [-15.631,-4.144]:
    box(x,13.59,-3.065,.848,3.126,.811,clay)
    for y in [13.167,14.821,15.159]:
        box(x,y,-3.065,.992,.108,1.042,light)
    box(x,15.327,-3.065,1.049,.135,1.127,iron)
save("PostKruidvat_Roof")
# Tall square opening bay, paired upper lights, a blind roundel where
# the former clock was and a narrow octagonal lantern above the eaves.
cx,cz=2.256,-2.403
box(cx,13.751,cz,4.61,5.684,4.898,clay)
box(portal,11.468,.318,4.524,12.026,.295,wall)
for s in [-1,1]:
    box(cx+s*1.737,13.639,cz,.447,5.493,4.991,wall)
for x,w,y in gables:
    if x > 0:
        save("PostKruidvat_Drum_Brick")
        box(2.475,13.756,-.388,4.849,5.631,.821,clay)
        box(across,11.468,.318,4.524,12.026,.295,wall)
    for j in range(10):
        box(x,y+.205+.404*j,-1.882,w*(1-.073*j),.408,4.16,clay)
swivel("PostKruidvat_Drum_Diagonal",corner,-.02,turn)


def clock_face(x):
    cross(x,8.084,.444,2,2.277,3.481,False)
    arch(x,10.753,.605,1.24,.203,.196,[light,cool],16)
    arch(x,10.753,.596,.037,1.131,.132,"494e58",25,.016)
    arch(x,10.753,.697,1.114,.088,.14,cream,21,.968)
    for xx in [-.773,-.271,.271,.773]:
        h=.61 if abs(xx)>.52 else .971
        box(x+xx,10.706+h/2,.661,.08,h,.102,light)
    for y in [6.179,9.332,10.709,12.392,14.83,16.817]:
        band(x-2.27,x+2.27,y,.182,.493,trim)
    for s in [-1,1]:
        for j in range(28):
            box(x+s*2.091,6.031+.389*j,.476,.538 if j%2 else .32,.317,.153,light)
        box(x+s*1.568,12.161,.466,.06,2.791,.108,iron)
        box(x+s*1.571,13.29,.49,.539,.051,.081,iron)
    disc(x,13.599,.481,.989,stone,.113,36)
    disc(x,13.599,.551,.806,light,.088,36)
    disc(x,13.599,.593,.684,"888387",.064,36)
    for j in range(12):
        a=j*pi/6
        box(x+.974*sin(a),13.599+.974*cos(a),.559,.104,.239,.138,pale,-a)
    key(x,14.572,.492,.417)
    pane(x,15.943,.449,.992,1.279,2,trim)
    for k in range(7):
        box(x-1.771+k*.591,17.119,.533,.159,.496,.511,stone)


clock_face(portal)
i=len(vertices)
clock_face(across)
rotate(i)
for j in range(29):
    box(4.501,6.032+.387*j,.118,.709 if j%2 else .534,.338,.71,trim)
box(cx,17.118,cz,5.021,.739,5.023,wall)
box(cx,17.451,cz,5.402,.264,5.708,stone)
box(cx,17.667,cz,5.754,.181,5.934,light)
for k in [-1,1]:
    for j in [-1,1]:
        finial(cx+k*2.494,17.773,cz+j*2.61)
turned(cx,17.7,cz,[(0,3.221),(.154,3.317),(.621,2.728),(1.318,1.691),(1.538,1.551)],slate,8)
turned(cx,19.146,cz,[(0,1.87),(.21,1.941),(.364,1.729)],stone,8)
for j in range(8):
    a=j*pi/4
    x,z=cx+1.581*cos(a),cz+1.581*sin(a)
    turned(x,19.422,z,[(0,.198),(.184,.206),(.321,.148),(1.464,.161),(1.642,.244)],trim,8)
    rod((x,19.691,z),(cx+1.674*cos(a+.572),20.987,cz+1.674*sin(a+.572)),.052,iron)
turned(cx,21.05,cz,[(0,1.946),(.204,2.04),(.557,1.439),(.954,.86),(1.225,.711),
    (1.478,.861),(1.821,.803),(2.495,.521),(3.778,.036)],slate,8)
turned(cx,24.806,cz,[(0,.172),(.184,.224),(.36,.055),(1.258,.022)],iron,10)
box(cx+.376,25.815,cz,.841,.217,.071,honey)
save("PostKruidvat_Tower")


def cart(x,d):
    box(x,.264,d,1.093,.115,.484,zinc)
    for k in [-1,1]:
        for j in [-1,1]:
            disc(x+k*.444,.181,d+j*.166,.086,iron,.121,9)
            box(x+k*.497,.962,d+j*.218,.028,1.453,.029,pewter)
    for k in range(3):
        box(x,.351+k*.361,d,.987,.042,.426,post_red if k==1 else white)
        for j in range(8):
            box(x+(j-3.5)*.117,.491+.361*k,d,.103,.257,.337,
                rng.choice(["e3cbcf","ae9894","857e86","75687c","eae0df"]))
    box(x,1.507,d,1.085,.319,.536,post_red)
    for s in [-1,1]:
        sign("Kruidvat",x,1.497,d+s*.276,.759,.175,bright,0 if s==1 else pi)


def pavement(cart_x,board,flag):
    cart(cart_x,.672)
    box(board,.65,.661,.746,1.056,.114,post_red)
    frame(board,.65,.713,.751,1.094,.043,.063,iron)
    box(board,.622,.726,.628,.586,.038,"e4b75c")
    sign("PROMO",board,1.005,.741,.561,.126,bright)
    for s in [-1,1]:
        box(board+s*.279,.101,.651,.044,.282,.076,lead)
        box(board+s*.279,.081,.651,.072,.064,.583,iron)
        box(board+s*.114,.611,.768,.13,.411,.042,white,s*.233)
    box(flag,.043,.512,.434,.161,.46,iron)
    rod((flag,.122,.514),(flag,3.271,.514),.022,lead)
    i=len(vertices)
    box(0,2.025,0,.512,2.573,.042,post_red)
    disc(0,3.294,0,.257,post_red,.042)
    j=len(vertices)
    sign("Kruidvat",0,0,.035,1.931,.307,bright)
    for k in range(j,len(vertices)):
        u,v,w=vertices[k]
        vertices[k]=(-w,v,u+2.151)
    move(i,flag,0,.521,-.505)


pavement(3.93,-.553,.408)
i=len(vertices)
pavement(.609,5.104,4.129)
rotate(i)
rod((4.444,-.124,.277),(4.444,3.953,.277),.039,lead)
for j,(width,angle) in enumerate([(1.163,-.17),(.868,.039),(1.329,.072),(1.113,-1.815)]):
    i=len(vertices)
    box(-width/2,0,0,width,.124,.044,"383537")
    for k in range(4):
        box(-width/2+width*(k-1.5)*.187,0,.024,.154,.027,.014,light)
    move(i,4.444,3.631-j*.216,.277,angle)
save("PostKruidvat_Displays")


# Parked bicycles stay along the ironwork and out of the doorway.
def bicycle(x,d,yaw,colour):
    i=len(vertices)
    for k in [-1,1]:
        arch(.531*k,.343,.017,.302,.027,.037,"24262c",22,b=2*pi)
        arch(.531*k,.343,.012,.287,.014,.028,pewter,22,b=2*pi)
        for j in range(6):
            a=pi*j/6
            box(.531*k,.343,0,.009,.576,.01,pewter,a)
        disc(.531*k,.343,0,.044,lead,.096,9)
    for a,b,c,e in [(-.531,.343,-.148,.854),(-.531,.343,-.041,.336),
            (-.148,.901,-.041,.338),(-.041,.338,.331,.73),(-.148,.829,.339,.767),(.531,.343,.314,.901)]:
        rod((a,b,0),(c,e,0),.023,colour,6)
    box(-.147,.943,0,.245,.061,.17,iron)
    disc(-.023,.332,.033,.107,lead,.045,10)
    rod((.314,.893,0),(.349,1.116,0),.022,pewter)
    box(.348,1.108,0,.039,.037,.481,iron)
    box(-.557,.716,0,.403,.024,.193,lead)
    move(i,x,.016*x+.013,d,yaw)


bicycle(-2.379,.619,-.162,"354754")
bicycle(-3.762,.683,pi+.172,"835249")
bicycle(-4.973,.541,.038,"373534")
bicycle(-6.273,.609,pi-.221,"646369")
save("PostKruidvat_Bikes")
export("PostKruidvat")
