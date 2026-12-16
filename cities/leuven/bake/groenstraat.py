"""Groenstraat 97–99 and 127–129, Heverlee.
blender -b --factory-startup --python cities/leuven/bake/groenstraat.py
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, colours, faces, move, rod, save, sign, vertices

rng = Random(234)
coal, iron, lead, pewter = "1b1b20", "343844", "53515a", "838187"
ivory, cream, white, zinc = "ebe2bd", "eae2d7", "fcf7ed", "a7a9ac"
sky, cobalt, teal, honey = "83a2ae", "23458b", "387875", "cc9344"
grey, stone, granite = "aaa6a4", "968e8b", "797274"
brick, rose, umber = "9c6046", "eae1df", "633d2c"
navy, blue, ruby = "242440", "395171", "b63242"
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


def sill(x, y, width, colour=stone):
    box(x, y, .125, width+.145, .074, .288, colour)


def number(x, y, d, label):
    box(x, y, d, .181, .129, .016, white)
    sign(label, x, y, d+.011, .125, .075, coal)


def handle(x, y, d):
    disc(x,y,d,.055,iron,.019,13)
    disc(x,y,d+.046,.021,zinc,.085,10)
    box(x+.061,y,d+.091,.147,.024,.027,zinc)


def blinds(x, y, d, w, h, count, shades):
    box(x,y,d,w,h,.027,iron)
    for k in range(count):
        u = x+w*((k+.5)/count-.5)
        box(u,y,d+.023,w/count-.011,h-.019,.015,rng.choice(shades))


def paved(a, b, back, front, grade, n, rows, shades):
    for i in range(n):
        x1 = a+(b-a)*i/n
        x2 = a+(b-a)*(i+1)/n-.006
        for j in range(rows):
            d1 = back+(front-back)*j/rows
            d2 = back+(front-back)*(j+1)/rows-.006
            face([(x,grade(x,d),d) for x,d in [(x1,d2),(x2,d2),(x2,d1),(x1,d1)]],rng.choice(shades))


# Excelsior. The office window reaches the pavement. The two steel doors
# and shutter stand one full bay back, behind the line of three columns.
a, b, bay, inset = -8.824, 5.083, -4.911, -1.552
floor, beam, top = .153, 3.072, 6.137
block(a,bay,-.512,beam,-2.61,.043,brick)
block(bay,-2.401,-.512,floor,-2.61,inset+.047,granite)
block(-2.401,-.224,-.458,beam,-2.61,inset,brick)
block(-.224,b,-.458,beam,-2.61,inset,brick)
block(b-.159,b,-.458,beam,-2.61,.042,brick)
block(-.179,b,beam,top,-2.61,.039,"a26650")
save("Excelsior_Brick")
block(a,-.179,beam,top,-2.61,.039,rose)
save("Excelsior_Lime")

# A shallow pitched roof follows the long ridge in the tile. The
# replacement front extends back to the existing eaves at the rear.
lip, high = top+.173, 7.763
face([(a,lip,.473),(b,lip,.473),(b,high,-5.725),(a,high,-5.725)],"615756")
face([(b,high,-5.725),(b,lip,-11.52),(a,lip,-11.52),(a,high,-5.725)],"615756")
for x in [a,b]:
    face([(x,top-.229,.344),(x,lip,.473),(x,high,-5.725),(x,lip,-11.52),(x,top-.229,-11.52)],umber)
block(a,b,top-.392,top,-11.53,-2.609,brick)
save("Excelsior_Tile")

block(a,b,top-.071,top+.121,-11.526,.437,cream)
block(a,b,top+.065,top+.181,.417,.499,lead)
block(a,b,beam-.046,beam+.106,-.097,.121,"596274")
block(a,b,beam-.057,beam-.017,inset,.047,cream)
for x in [-1.794,1.391,4.857]:
    box(x,beam/2-.121,-.034,.201,beam+.242,.202,"353b46")
    box(x,.063,-.034,.238,.052,.25,iron)
    box(x,beam-.083,-.034,.242,.043,.249,lead)
box(bay+.02,1.077,-.891,.065,.117,.448,iron)
number(bay-.102,1.47,.061,"97")
number(1.784,1.659,inset+.031,"99")
box(1.728,2.284,inset+.052,.102,.136,.021,honey)
box(1.728,2.241,inset+.071,.091,.032,.03,iron)
for x,y,width,height in [(-6.893,4.667,1.893,1.311),(2.066,4.665,2.184,1.315),(-6.907,1.488,2.313,2.721)]:
    frame(x,y,.108,width,height,.068,.134,white)
    lower = .5 if y<3 else 0
    blinds(x,y+lower/2,.067,width-.096,height-.1-lower,18,
           ["827c79","a9a39c","aaa5a2"] if y<3 else ["777988","8f8e98","707281"])
    box(x,y+lower/2,.144,.069,height-.07-lower,.05,white)
    sill(x,y-height/2,width)
    if y<3:
        box(x,y+.762,.144,width,.046,.069,cream)
        box(x,.404,.119,width-.046,.555,.108,"c3c0c4")
    else:
        box(x,y+height/2+.033,.164,width+.048,.09,.158,cream)
save("Excelsior_Office")

# Thick glass blocks with moulded borders and alternating grey cores.
def glass_blocks(left, right, bottom, upper, back, columns, rows, shades):
    w, h = (right-left)/columns, (upper-bottom)/rows
    box((left+right)/2,(bottom+upper)/2,back,right-left,upper-bottom,.054,granite)
    for i in range(columns):
        for j in range(rows):
            x = left+(i+.5)*w
            y = bottom+(j+.5)*h
            box(x,y,back+.023,w-.009,h-.009,.061,"94928e")
            box(x,y,back+.052,w-.038,h-.044,.039,rng.choice(shades))
            box(x,y+h/2-.02,back+.073,w-.043,.011,.007,"c2bfb4")
            box(x-w/2+.019,y,back+.073,.008,h-.044,.007,"b5b2ab")


for x1,x2,count in [(bay+.02,-2.401,10),(-.224,1.604,7)]:
    glass_blocks(x1,x2,floor,beam-.054,inset+.011,count,12,["797773","696869","888382","7b766e"])
glass_blocks(-2.418,-.171,3.985,top-.034,.058,9,8,["858891","919296","6e767e","808592"])
box(-1.294,3.819,.081,2.248,.323,.127,"363951")
save("Excelsior_Blocks")

for i,x in enumerate([-4.182,.815]):
    box(x,1.279,inset+.128,1.069,2.239,.071,"567291" if i else "495a72")
    frame(x,1.279,inset+.159,1.166,2.306,.094,.156,cream)
    handle(x+.382*(1-2*i),1.287,inset+.186)
    box(x,.089,inset+.132,1.312,.182,.576,granite)
    box(x,.174,inset+.147,1.313,.032,.583,grey)
    box(x,.215,inset+.184,1.041,.039,.037,lead)
x = 3.282
block(1.898,4.661,-.182,beam,inset+.011,inset+.059,stone)
for j in range(24):
    box(x,.042+j*.126,inset+.085,2.721,.121,.055,"dbd1c2")
for t in [-1,1]:
    box(x+t*1.392,1.511,inset+.102,.055,3.109,.121,iron)
box(x,1.548,inset+.131,.332,.155,.031,navy)
box(x,1.548,inset+.155,.154,.034,.023,zinc)
box(x,.047,inset+.113,2.725,.038,.045,iron)
save("Excelsior_Doors")

# Hand-built purple e on the dark two-sided projecting box.
def emblem():
    disc(0,-.024,.12,.19,"84b545",.006,24)
    for radius, width, d, tint in [(.305,.103,.135,"261B35"),(.305,.062,.157,"85428b")]:
        for j in range(32):
            a,b = j*1.808*pi/32,(j+1)*1.808*pi/32
            rod((radius*cos(a),radius*sin(a)-.024,d),(radius*cos(b),radius*sin(b)-.024,d),width/2,tint,6)
        rod((radius,-.024,d),(-.101,-.024,d),width/2,tint,6)
        rod((-.084,.144,d),(-.084,-.174,d),width/2,tint,6)


def plate():
    box(0,-.024,.109,.791,.933,.021,white)
    emblem()
    for word,y,width,h in [("drukkerij",.805,.671,.185),("uitgeverij",.574,.677,.177),
                          ("excelsior",-.687,.708,.256),("n.v.",-.907,.206,.091)]:
        first = len(vertices)
        sign(word,.244 if word=="n.v." else 0,y,.126,width,h,white)
        for k in range(first,len(vertices)):
            u,v,t = vertices[k]
            vertices[k] = (u+.093*(t-y),v,t)


box(0,0,0,.837,1.978,.215,navy)
for angle in [0,pi]:
    first = len(vertices)
    plate()
    move(first,0,0,0,angle)
for y in [-.916,.916]:
    box(.521,y,0,.218,.048,.077,iron)
move(0,-5.037,3.703,.627,pi/2)
save("Excelsior_Blade")

# The two tile fronts overlap by 1.21 m at number 101. One narrow
# stone door sits beside the blind, under the same line of eaves.
end = 9.83
block(b,end,-.366,top,-2.381,.035,"945b46")
save("Excelsior_House_Brick")
block(b,end,2.384,beam,-.045,.117,rose)
block(b,end,beam-.046,beam+.106,-.097,.121,"596274")
block(b,end,top-.071,top+.121,-2.394,.437,cream)
block(b,end,top+.065,top+.181,.416,.499,lead)
box(5.773,1.21,.074,1.031,2.312,.122,granite)
frame(5.773,1.21,.111,1.045,2.342,.052,.11,lead)
for i in range(13):
    p = (5.321,.187+.166*i,.139)
    for j in range(6):
        q = (5.321+.15*(j+1),.187+.166*i+rng.uniform(-.116,.088),.139)
        rod(p,q,rng.uniform(.005,.021),rng.choice([grey,stone,iron,lead]),5)
        p = q
number(6.441,1.671,.053,"101")
for x,y,w,h in [(8.082,1.246,2.893,2.118),(7.289,4.662,1.604,1.319)]:
    blinds(x,y,.067,w,h,19,["8c8987","878180","9e9a9a"])
    frame(x,y,.133,w+.088,h+.083,.078,.115,cream)
    box(x,y+h/2,.154,w+.125,.209,.131,zinc)
    sill(x,y-h/2,w)
rod((a+.047,0,.116),(a+.047,top,.116),.054,pewter)
save("Excelsior_Neighbour")


def grade(x,d):
    return max(.0097*x+.0031*d-.023, -.022*x-.224)+.042


paved(bay,b,inset,.074,grade,44,9,["4c3b35","423632","5e4d44","56473c"])
paved(a,end,.074,1.477,grade,51,4,["a19a91","aba199","a49f99","9f9998"])
for i in range(21):
    x = a+(i+.5)*(end-a)/21
    box(x,grade(x,1.512)-.058,1.512,(end-a)/21-.009,.127,.121,grey)
save("Excelsior_Footway")
export("Excelsior")


# Mr. EcoWash occupies only the left-hand bay of the grey building.
# A second entrance under the neighbouring academy sign and a third
# door serve the rest of the block. The white floor steps back above all.
a, b, depth = -4.065, 7.705, 41.101
wash, academy, flat = -2.296, 3.779, 6.559
high, deck, cap = 3.284, 7.214, 9.921
paint, slate, sand = "969399", "514d50", "b3aca5"
# Continue around the deep tile shell, with actual openings for the
# glass doors so the view from either approach reaches the interior.
block(a,b,high,deck,-depth,.035,paint)
for lo, hi in [(a,-3.891),(-.701,1.008),(4.351,6.019),(7.102,b)]:
    block(lo,hi,-.567,high,-depth,.035,paint)
for lo,hi in [(-3.891,-.701),(1.008,4.351),(6.019,7.102)]:
    block(lo,hi,2.911,high,-2.163,.035,paint)
block(1.008,3.257,-.567,1.023,-1.045,.035,paint)
block(a,b,-.567,high,-depth,-2.163,paint)
save("EcoWash_Lime")
block(a,b,deck,cap,-depth,-1.471,"e4e0de")
block(a,b,cap,cap+.091,-depth,-1.382,"66656a")
block(a,b,deck-.149,deck+.038,-1.49,.288,white)
block(a,b,deck+.038,deck+.096,-1.49,.294,lead)
block(a,b,deck-.236,deck-.146,-.045,.213,zinc)
for j in range(10):
    box(a+(j+.5)*(b-a)/10,deck-.332,.129,.072,.213,.197,stone)
for j in range(8):
    box(a+j*(b-a)/8,8.589,-1.448,.016,2.674,.031,stone)
for x,w in [(-2.482,1.021),(2.702,2.83)]:
    frame(x,8.086,-1.405,w,1.573,.087,.104,lead)
    box(x,8.083,-1.428,w-.088,1.478,.055,"4b5355")
    if w>2:
        box(x,8.087,-1.331,.112,1.571,.127,lead)
save("EcoWash_Roof")
for x1,x2 in [(a,-3.891),(-.701,3.253),(4.351,6.019),(7.102,b)]:
    block(x1,x2,-.567,.332,.031,.083,granite)
for y in [4.069,6.617]:
    box((a+b)/2,y,.079,b-a,.056,.127,"858085")
for x in [-.614,4.141]:
    rod((x,3.359,.072),(x,6.986,.072),.014,lead,6)
    box(x,3.918,.084,.106,.114,.048,stone)
# Shallow segmental heads under the cornice.
for i, (x,w) in enumerate([(wash,1.465),(1.552,1.319),(4.462,1.311)]):
    frame(x,5.305,.114,w,2.264,.086,.129,lead)
    box(x,5.296,.086,w-.107,2.147,.064,["514e5a","585466","46444f"][i])
    box(x,5.968,.139,w-.06,.063,.071,slate)
    sill(x,4.127,w,granite)
    for k in range(13):
        t = (k-6)/6
        box(x+t*w*.463,6.477+.066*(1-t*t),.093,w*.079,.179,.17,paint,-.142*t)
    if i != 1:
        # The dark notices fill the two outer upper windows.
        first = len(vertices)
        box(0,0,.226,.76,.898,.021,coal)
        for t in [-1,1]:
            box(0,t*.329,.248,.649,.047,.018,ruby)
        sign("BRASA",0,.125,.246,.608,.151,white)
        sign("JIU JITSU",0,-.116,.246,.577,.102,white)
        move(first,x,5.195,0,(-1 if i else 1)*.201)
save("EcoWash_Upper")

# The door is a four-leaf sliding screen under a single enamel box.
# The large board spells WASSALON, with the smaller name on the glass.
box(wash,3.501,.106,3.214,.789,.161,white)
for x in [wash-1.446,wash,wash+1.446]:
    for y in [3.164,3.834]:
        disc(x,y,.192,.019,pewter)
first = len(vertices)
sign("WASSALON",wash,3.501,.191,2.766,.382,"274662")
# The type changes from blue at the feet to green near the top.
for i in range(len(faces)-1,-1,-1):
    if min(faces[i])<first:
        break
    if sum(vertices[k][2] for k in faces[i])/len(faces[i])>3.548:
        colours[i] = "2f7363"
save("EcoWash_Board")

for i in range(4):
    x = wash+(i-1.5)*.775
    d = .096 if i in [0,3] else .031
    frame(x,1.499,d,.795,2.775,.063,.083,white)
    box(x,.185,d,.785,.132,.093,cream)
box(wash,2.868,.065,3.162,.109,.147,cream)
box(wash,2.838,.159,.248,.087,.067,coal)
box(wash,.071,.058,3.191,.134,.366,granite)
for t in [-1,1]:
    box(wash+1.566*t,1.497,.112,.061,2.819,.135,cream)
for j,line in enumerate(["Alle dagen","open","van","7u - 22u"]):
    sign(line,wash-1.162,2.318-.107*j,.159,[.586,.348,.266,.505][j],.082,white)
for j,line in enumerate(["Mr.","Eco","Wash"]):
    sign(line,wash+1.167,2.437-.177*j,.159,[.301,.368,.528][j],.144,"56a5a7")
for t in [-1,1]:
    x = wash+.389*t
    disc(x,1.973,.104,.125,ruby)
    disc(x,1.973,.116,.103,white)
    box(x,1.973,.124,.191,.021,.011,ruby,-.829)
box(wash+1.167,1.692,.155,.354,.527,.021,cream)
for k in range(6):
    box(wash+1.167,1.877-.066*k,.177,.289,.008,.01,lead)
number(-.463,1.693,.079,"127")
box(-.463,2.103,.073,.118,.176,.041,honey)
disc(.667,2.287,.102,.107,lead)
disc(.667,2.287,.117,.091,iron)
save("EcoWash_Door")
for x,w,y,h,d in [(wash,3.081,1.503,2.663,-.03),(2.145,2.172,1.963,1.865,-.013),
                  (academy,1.078,1.496,2.782,.011),(flat,1.059,1.516,2.721,.043)]:
    box(x,y,d,w,h,.014,"949fa5")
save("EcoWash_Screen")

# Machines behind the glass, a tiled floor and the metal folding bench.
# The operator confirms professional front loaders. The internal layout
# is approximate and seen only from the public footway.
block(-3.891,-.701,-.154,.066,-2.165,.006,"c2b9ae")
for j in range(3):
    x = wash+(j-1)*.927
    box(x,.791,-1.654,.883,1.426,.844,cream)
    box(x,1.263,-1.216,.816,.192,.065,"989ba2")
    box(x,1.263,-1.176,.321,.112,.032,coal)
    for i in range(3):
        disc(x+.219+i*.056,1.273,-1.165,.017,[teal,white,ruby][i])
    disc(x,.767,-1.213,.366,zinc,.093,23)
    disc(x,.767,-1.137,.308,iron,.069,21)
    disc(x,.767,-1.089,.247,"3b5055",.045,19)
    disc(x-.109,.837,-1.053,.066,sky,.021,12)
for i in range(5):
    box(wash,1.699+i*.136,-2.128,3.188,.126,.039,"cdccc3")
box(wash,2.61,-2.107,3.121,.092,.057,teal)
box(wash,.94,-.691,2.877,.066,.358,"b3b0aa")
for t in [-1,1]:
    box(wash+1.319*t,.544,-.691,.058,.933,.243,zinc)
box(wash,.095,-.321,1.787,.027,.369,lead)
save("EcoWash_Machines")

# Separate window, entrance, sign and mailboxes at the academy.
frame(2.139,1.949,.044,2.227,1.916,.061,.101,slate)
frame(academy,1.49,.044,1.131,2.861,.072,.123,iron)
sill(2.141,1.012,2.254)
box(academy,.132,.059,1.149,.119,.351,granite)
box(academy+.418,1.394,.129,.048,.414,.061,zinc)
box(2.658,3.481,.096,2.971,.747,.135,white)
sign("WIM DEPUTTER",1.992,3.694,.174,1.129,.085,lead)
sign("BRASA BELGIUM",3.382,3.694,.174,1.127,.085,lead)
sign("BRAZILIAN JIU JITSU",2.658,3.488,.176,2.669,.171,coal)
sign("Academy",3.383,3.28,.176,1.092,.147,coal)
sign("www.brasateam.be",1.995,3.258,.176,1.153,.076,coal)
for x in [1.328,3.962]:
    box(x,3.968,.141,.064,.192,.183,iron)
box(2.688,1.495,-1.639,3.416,3.111,.832,"272326")
for j in range(8):
    x = 1.292+j*.343
    box(x,1.914,-1.17,.303,1.057,.123,["37363e","33303a","4b5648","3d4c55"][j%4])
box(2.194,1.323,-.643,1.815,.077,.434,pewter)
frame(flat,1.519,.061,1.097,2.88,.082,.177,lead)
box(flat,1.463,-.063,1.069,2.909,.079,"646362")
box(flat,1.977,-.009,1.051,.045,.069,pewter)
box(flat,.129,.059,1.139,.137,.451,granite)
handle(flat+.353,1.272,.099)
number(7.368,1.666,.076,"129")
for i,(x,y) in enumerate([(4.816,1.481),(5.562,1.553),(5.562,2.038)]):
    box(x,y,.169,.516,.452,.226,["aba7a3","979898","c2bdb2"][i])
    box(x,y+.126,.289,.412,.035,.034,coal)
    box(x,y-.047,.289,.191,.067,.034,white)
save("EcoWash_Brasa")

# The old gable at 125 and the brown house at the crossing share
# parts of the laundry footprint. Follow both changes of colour up
# to the eaves and retain the pitched roofs beyond the front wall.
start,end = -8.191,13.223
block(start,a,-.546,7.043,-1.524,.219,"d2ae76")
save("EcoWash_Ochre_Lime")
block(b,end,-.548,7.083,-1.526,.158,"8a5846")
save("EcoWash_Corner_Brick")
for lo,hi in [(start,a),(b,end)]:
    box((lo+hi)/2,7.073,.063,hi-lo,.149,.637,cream)
    box((lo+hi)/2,7.157,.081,hi-lo,.041,.687,pewter)
    box((lo+hi)/2,.072,.237,hi-lo,.476,.063,granite)
    face([(lo,7.178,.385),(hi,7.178,.385),(hi,8.084,-1.515),(lo,8.084,-1.515)],"805140")
    for x in [lo,hi]:
        face([(x,7.178,.385),(x,8.084,-1.515),(x,7.028,-1.515)],"805140")
for x,y,width,h in [(-6.762,1.832,1.462,2.184),(-6.716,5.331,1.283,2.044),
                    (10.395,1.708,3.669,2.167),(10.409,5.204,3.446,1.759)]:
    blinds(x,y,.242,width,h,23,["6b6161","5b555a","817f82"])
    frame(x,y,.299,width+.079,h+.093,.069,.157,iron)
    sill(x,y-h/2-.063,width)
    box(x,y-h/2-.063,.297,width+.126,.091,.229,stone)
    if x>0:
        for t in [-1,1]:
            box(x+t*width*.217,y,.332,.078,h,.094,iron)
    else:
        box(x,y+.477,.318,width,.056,.117,lead)
    if (y>3) == (x<0):
        for j in range(13):
            box(x,y+h/2-.069*j,.389,width,.066,.059,"c0b9b8")
box(-4.846,1.451,.276,.976,2.803,.082,"524d4e")
frame(-4.846,1.471,.327,.988,2.826,.056,.096,iron)
box(-4.846,2.553,.319,.876,.573,.028,"767170")
box(-4.846,.087,.309,1.137,.212,.485,granite)
handle(-5.176,1.314,.333)
rod((-5.412,-.089,.347),(-5.412,7.074,.347),.061,lead)
box(-5.706,1.478,.347,.419,.516,.213,iron)
box(-5.706,1.577,.462,.33,.041,.018,zinc)
number(-4.232,1.689,.248,"125")
save("EcoWash_Houses")


def wash_grade(x,d):
    return min(.0143*x+.0032*d-.004, .138-.0021*d)+.042


paved(start,end,.016,1.448,wash_grade,56,4,["a19a91","aba199","a49f99","9f9998"])
for i in range(27):
    x = start+(i+.5)*(end-start)/27
    box(x,wash_grade(x,1.512)-.058,1.512,(end-start)/27-.009,.126,.132,stone)
save("EcoWash_Footway")
export("EcoWash")
