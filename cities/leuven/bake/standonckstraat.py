"""Standonckstraat 2 and 4, Leuven. Dimensions in metres, looking south.
Run blender -b --factory-startup --python cities/leuven/bake/standonckstraat.py

"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, turned, save, sign, vertices

rng = Random(252)
coal, iron, lead, pewter = "1b1b20", "343844", "53515a", "838187"
ivory, cream, white, zinc = "ebe2bd", "eae2d7", "fcf7ed", "a7a9ac"
honey, umber = "cc9344", "633d2c"
stone, granite = "968e8b", "797274"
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



def roof(a, b, low, high, shade):
    # Replace the leading slope only. The skirt behind the mask
    # closes the joint against the irregular triangulated tile roof.
    for u in (a, b):
        face([(u,low-.18,.026),(u,low,.026),(u,high,-3.381),(u,low-.18,-3.381)], shade)
    face([(a,low,.026),(b,low,.026),(b,high,-3.381),(a,high,-3.381)], "584844")
    block(a,b,low-.15,high,-3.401,-3.109,shade)
    box((a+b)/2,low,.056,b-a,.14,.317,iron)
    for k in range(round((b-a)/.201)):
        u = a+.062+k*.201
        rod((u,low,-.019),(u,high,-3.385),.039,"705a54",5)


lights = []


def casement(x, y, w, h, frame_colour, transom=.59):
    box(x,y,.031,w,h,.067,coal)
    for s in (-1,1):
        box(x+s*w/4,y,.067,w/2-.078,h-.076,.038,"586775")
        lights.append((x+s*w/4,y,.092,w/2-.011,h-.017))
        box(x+s*w/4,y+h/2-.073,.101,w/2-.088,.092,.032,"323139")
    frame(x,y,.106,w,h,.059,.127,frame_colour)
    box(x,y,.113,.079,h,.132,frame_colour)
    box(x,y+h/2-transom,.112,w,.079,.119,frame_colour)
    box(x,y-h/2-.028,.115,w+.139,.081,.256,granite)


def reflections(shop):
    for pane in lights:
        glass(*pane,rng.choice(["4c575c","5c625e","36434c","44494f"]))
    lights.clear()
    save(shop+"_Glass")


# Number 2. Five full-height first-floor lights with low guards above
# the single folded awning. The common stair has its own door at left.
blue, ink, light = "1b387a", "1f283e", "c6c7c2"
brick = "875441"
left, right, door = -4.13, 4.17, .076
block(left,right,3.239,9.824,-3.377,.028,brick)
block(left,right,-.681,3.242,-3.374,-2.524,brick)
save("Rossi_Brick")

roof(left,right,9.831,12.074,brick)
box(.02,9.734,.071,8.314,.191,.596,light)
box(.02,9.427,.059,7.86,.091,.205,stone)
box(.02,3.724,.11,7.904,.112,.329,stone)
for x in [-3.187,-1.583,.021,1.625,3.229]:
    for y,h in [(5.026,2.447),(8.331,1.611)]:
        casement(x,y,1.236,h,light,.094)
        box(x-.482,y+h/2-.221,.106,.207,.169,.034,iron)
        box(x,y+h/2+.088,.057,1.289,.123,.082,"684437")
    for s in [-1,1]:
        rod((x+s*.551,3.77,.277),(x+s*.551,4.049,.277),.019,light)
    rod((x-.605,4.049,.277),(x+.605,4.049,.277),.022,light)
    box(x+.739,6.818,.055,.071,.172,.12,stone)
    box(x+.739,6.808,.117,.091,.054,.072,pewter)
pipe(4.079,9.811,.097)
save("Rossi_Join")
reflections("Rossi")

# Recesses in grey stone, a lower rolling blind over two framed menus
# and a deep blue display sill. The right window looks onto the chairs.
block(left,right,-.739,3.239,-2.538,-2.399,"715141")
block(left,right,-.557,.039,-2.48,-.112,"766157")
block(left,right,2.875,3.301,-2.49,.024,"524741")
for u in [left+.049,right-.049]:
    box(u,1.377,-1.318,.086,3.176,2.485,"7e6a56")
for a,b in [(left,-3.928),(-2.898,-2.533),(-.807,-.473),(.625,.974),(3.817,right)]:
    block(a,b,-.711,3.203,-.527,.036,"8b867f")
    for y in [.441,1.346,2.298,3.086]:
        block(a,b,y-.006,y+.006,.036,.042,"676262")
for a,b in [(-2.53,-.805),(.974,3.817)]:
    x,w=(a+b)/2,b-a
    block(a,b,-.628,.453,-.317,.054,stone)
    frame(x,1.643,-.068,w,2.444,.059,.118,blue)
    box(x,.465,.023,w,.058,.151,blue)
    box(x,2.796,-.007,w,.066,.136,lead)
for x,w in [(-3.415,1.019),(door,1.102)]:
    block(x-w/2,x+w/2,-.63,.151,-.672,.149,granite)
    box(x,1.541,-.281,w,2.815,.053,ink)
    frame(x,1.562,-.22,w,2.713,.072,.118,blue)
    for y,h in [(.459,.407),(1.478,1.343)]:
        box(x,y,-.206,w-.159,h,.055,"39434e")
        frame(x,y,-.159,w-.13,h+.045,.055,.072,blue)
    box(x,.737,-.165,w-.073,.123,.102,blue)
    pull(x-.337,1.16,-.157)
number(-2.724,2.032,.067,"2")
for x in [-2.808,-2.653]:
    box(x,1.414,.054,.129,.222,.087,lead)
    box(x,1.462,.1,.085,.038,.011,light)
    disc(x,1.367,.099,.016,light)
save("Rossi_Door")

# Chairs, set places, lamps and foreground basil behind the glazing.
for x in [-1.796,1.493,2.467,3.404]:
    box(x,.793,-1.586,.839,.077,.821,"d1b690")
    for d in [-.988,-2.194]:
        box(x,.469,d,.417,.058,.432,honey)
        for s in [-1,1]:
            box(x+s*.18,.544,d+.172,.045,.984,.043,"bf9b75")
        for y in [.745,.962]:
            box(x,y,d+.172,.386,.084,.042,"af8f69")
    for d in [-1.345,-1.756]:
        turned(x,.837,d,[(0,.106),(.028,.134)],cream,12)
    rod((x,1.864,-1.584),(x,2.91,-1.584),.012,iron)
    turned(x,1.687,-1.584,[(0,.207),(.128,.152),(.196,.061)],honey)
    oval(x,1.683,-1.584,.101,.054,.098,"fff2da")
for j in range(10):
    x=1.171+.276*j
    turned(x,.521,-.304,[(0,.079),(.115,.101)],rng.choice([stone,umber,cream]),9)
    for k in range(5):
        a,b=rng.uniform(-.127,.127),rng.uniform(.087,.268)
        rod((x,.623,-.294),(x+a,.623+b,-.322),.024,rng.choice(["4c7041","617849","304d2c"]),5)
save("Rossi_Dining")

for x,w in [(-1.669,1.716),(2.391,2.799)]:
    glass(x,1.663,-.027,w,2.422,"8da0af")
save("Rossi_ShopGlass")

box(-1.67,.996,-.006,1.574,1.034,.022,cream)
for j in range(9):
    box(-1.666,2.456+j*.045,.008,1.677,.042,.034,light)
for x,word in [(-2.012,'MENU'),(-1.354,'ROSSI')]:
    frame(x,.968,.032,.563,.855,.038,.025,ink)
    sign(word,x,1.269,.052,.281,.067,umber)
    for j in range(8):
        box(x,1.139-j*.055,.043,rng.uniform(.224,.409),.012,.013,lead)
for x,y,c in [(-.642,1.827,honey),(.789,2.055,honey),(.827,1.705,white),(.767,1.387,honey)]:
    box(x,y,.067,.196,.181,.045,c)
    disc(x,y,.096,.037,ink)
sign("Slow Food",2.378,1.408,.023,1.132,.144,"d2b37d")
box(door,2.534,-.094,1.099,.662,.152,cream)
disc(door,2.531,.007,.339,ink,.039,32)
for i,letter in enumerate("ROSSI"):
    x=door-.409+i*.229
    sign(letter,x,2.506,.037,.209 if i<4 else .066,.228,ink)
    sign(letter,x,2.522,.046,.179 if i<4 else .036,.201,white if 0<i<4 else "292c3e")
for x in [-3.841,-1.749,.043,2.016,3.798]:
    box(x,3.204,.171,.172,.268,.368,coal)
    box(x,3.21,.379,.451 if abs(x)>3 else 1.569,.078,.152,iron)
for x in [-1.604,1.404,3.104]:
    box(x,2.979,.184,.917,.062,.371,zinc)
    box(x,2.941,.193,.814,.015,.169,ivory)
box(.009,3.392,.263,8.182,.13,.556,ink)
box(.009,3.251,.528,8.182,.291,.051,ink)
box(.009,3.418,.541,8.217,.021,.061,"475467")
sign("Ristorante Rossi",.171,3.256,.561,2.471,.164,cream)
save("Rossi_Canopy")
export("RistoranteRossi")


# Thomas Stapleton. A three-window house, a lower link above the
# entrance and a taller blind bay above the second timber storefront.
left, right, door = -5.81, 9.39, 3.712
sashes = [-4.399,-1.593,1.203]
green, bottle, wood = "304a42","223933","543b30"
brick, pale = "93503b","b27c5e"
block(left,4.889,-.895,7.316,-3.39,.018,brick)
block(4.889,right,-.893,9.221,-3.39,.017,"a45d43")
for j,w in enumerate([2.779,2.142,1.441,.719]):
    block(1.203-w/2,1.203+w/2,7.307+j*.539,7.851+j*.539,-.451,.027,"aa7053")
# Irregular pale brick repairs, relieving courses and two blind lights.
for x in [5.977,7.908]:
    for y,h in [(4.937,1.602),(7.657,1.697)]:
        for i in [-1,1]:
            box(x+i*.731,y,.039,.096,h,.131,"974e39")
        box(x,y-h/2,.055,1.519,.103,.15,"96553d")
        box(x,y+h/2,.042,1.537,.128,.146,"a05e48")
        if x < 7:
            box(x,y,.031,1.413,h-.118,.019,"985643")
for x in sashes:
    for y in [3.318,6.527]:
        for i in range(-8,9):
            box(x+i*.086,y-.0021*i*i,.066,.081,.193,.054,
                rng.choice([brick,"8b4e3e",pale,"a56c4a"]),-.027*i)
for j in range(268):
    x=rng.uniform(-5.747,4.833)
    y=.069*round(rng.uniform(.458,7.206)/.069)
    if min(abs(x-u) for u in sashes)<.747 and (y<3.413 or 4.01<y<6.697):
        continue
    box(x,y,.023,rng.uniform(.065,.187),.061,.012,rng.choice([pale,"b57855","84533d","b08969"]))
save("Stapleton_Brick")

roof(left,4.889,7.336,11.284,brick)
roof(4.889,right,9.232,11.881,"97513a")
face([(-.158,7.214,-.283),(1.205,9.232,-.283),(1.205,9.232,-1.789),(-.158,7.214,-1.789)],"6b4941")
face([(2.585,7.214,-.283),(1.205,9.232,-.283),(1.205,9.232,-1.789),(2.585,7.214,-1.789)],"6b4941")
for j,w in enumerate([2.779,2.142,1.441,.719]):
    width=.212 if j < 2 else w+.072
    for x in [1.203-w/2+.102,1.203+w/2-.102] if j < 2 else [1.203]:
        box(x,7.851+j*.539,-.057,width,.081,.396,"8b6254")
for i in [-1,1]:
    pipe(1.193+i*1.418,7.316,.174)
    for y in [3.924,6.589]:
        u=1.203+i*1.121
        box(u,y,.051,.041,.593,.102,iron)
        box(u,y-.065,.079,.152,.04,.113,iron)
    for y in [4.035,5.859,7.115,8.209]:
        box(7.138+i*1.873,y,.096,.033,.41,.109,iron)
for x in sashes:
    casement(x,5.184,1.383,2.143,green)
    for i in [-1,1]:
        box(x+i*.71,5.18,.06,.073,2.111,.108,"af8d72")
casement(1.203,7.923,1.046,1.015,green,.076)
casement(7.908,5.326,1.192,.681,bottle,.073)
casement(7.908,7.603,1.327,1.588,bottle,.147)
box(7.117,6.478,.077,3.825,.091,.156,"975744")
save("Stapleton_Gable")

# Three pairs of louvred shutters on the older part of the pub.
block(left,4.863,-.718,.457,-.17,.071,"353131")
for x in sashes:
    casement(x,2.018,1.382,2.231,bottle,.639)
    for s in [-1,1]:
        u=x+s*1.027
        box(u,2.01,.108,.621,2.276,.082,"16211f")
        frame(u,2.01,.169,.658,2.299,.047,.077,green)
        frame(u,1.612,.174,.555,1.336,.043,.049,"22302e")
        for y in range(11):
            box(u,2.432+.059*y,.173,.576,.034,.064,"31413e")
        for y in [1.046,2.354,3.034]:
            box(u+s*.171,y,.219,.254,.038,.053,iron)
    box(x,3.2,.085,1.557,.094,.291,stone)
    box(x,.826,.072,1.513,.093,.198,"8f826d")
    box(x,2.038,.226,1.428,.042,.026,iron)
save("Stapleton_Shutters")

# Dark double doors, a monogram on the transom and the plank ramp.
for x,w,h,d,c in [(door,2.143,3.021,.096,coal),(door,1.782,2.258,.156,wood)]:
    block(x-w/2,x+w/2,-.741,h,.024,d,c)
for s in [-1,1]:
    x=door+s*.432
    box(x,1.513,.162,.713,1.344,.083,"24292c")
    lights.append((x,1.513,.209,.721,1.343))
    frame(x,1.513,.208,.775,1.433,.061,.071,"40261f")
    frame(x,.524,.203,.762,.512,.051,.059,"553222")
    box(x,2.031,.235,.651,.151,.032,"786048")
    box(door+s*.095,1.151,.256,.039,.428,.059,"b28b5b")
    box(door+s*.946,1.269,.207,.158,2.649,.267,wood)
    for y in [.192,2.339,2.712]:
        box(door+s*.946,y,.216,.239,.133,.323,"2d201d")
box(door,2.669,.144,1.76,.481,.136,"583825")
sign("TS",door+.657,2.676,.219,.239,.227,"c39561")
for y in [2.326,2.952]:
    box(door,y,.197,2.035,.112,.369,wood)
box(door,3.035,.199,2.137,.062,.409,coal)
block(door-.882,door+.882,-.419,.096,.135,.405,stone)
number(4.886,1.698,.091,"4")
for j in range(8):
    # The terrain rises towards the left end of the pub. Run the
    # planks just above that surface at the foot of the ramp.
    d=.459+j*.121
    h=.089-.022*j
    box(door,h-.081,d,1.728,.159,.119,"755540" if j%2 else "69503d",-.022)
    for s in [-1,1]:
        box(door+s*.723,h+.002-s*.016,d,.016,.009,.017,iron)
save("Stapleton_Entry")

# Right hand bay, recessed green panels, fanlights and the red legend.
block(5.036,9.076,-.678,3.318,.023,.167,bottle)
for i in range(4):
    x=5.614+i*.951
    box(x,1.643,.181,.876,1.35,.043,"374146")
    lights.append((x,1.643,.209,.897,1.352))
    frame(x,1.643,.218,.916,1.475,.081,.107,green)
    box(x,.453,.183,.82,.643,.081,green)
    frame(x,.453,.239,.819,.649,.047,.053,"38443e")
    box(x,2.145,.211,.803,.043,.084,bottle)
    box(x,.943,.231,.897,.094,.158,green)
    if i < 2:
        box(x,.056,.195,.934,.131,.219,granite)
for x in [5.156,8.941]:
    box(x,1.524,.219,.246,3.496,.276,bottle)
    frame(x,1.335,.362,.158,1.845,.023,.033,green)
    for y in [.253,2.621,3.145]:
        box(x,y,.266,.318,.138,.294,green)
# The two leaves on the left of the green bay have their own step.
for x in [5.328,6.108,6.957]:
    box(x,1.212,.237,.067,2.231,.123,green)
for y in [1.046,1.231]:
    disc(6.218,y,.271,.029,"977952",.089,10)
rod((6.218,1.015,.319),(6.218,1.276,.319),.019,"c7a263",8)
box(6.106,-.031,.277,1.804,.133,.216,stone)
box(7.044,1.737,.248,.181,1.263,.109,green)
number(7.044,1.737,.31,"4A")
box(7.047,2.938,.207,3.552,.602,.089,bottle)
frame(7.047,2.938,.268,3.571,.568,.034,.063,green)
sign("a Taste of Ireland",7.048,2.936,.281,3.134,.236,"c95045")
for y,w,h in [(2.442,4.013,.231),(2.599,4.07,.062),(3.259,4.183,.138)]:
    box(7.047,y,.197,w,h,.337,green)
save("Stapleton_Saloon")
reflections("Stapleton")

# Wall lanterns and the round, projecting Guinness sign.
for x in [5.077,9.047]:
    for y in [3.495,3.892]:
        rod((x,y,.039),(x,3.892,.678),.026,coal)
    rod((x,3.361,.116),(x,3.966,.116),.028,iron)
    for y,r in [(3.639,.069),(3.765,.093)]:
        oval(x,y,.328,.017,r,r,iron,8)
    turned(x,3.862,.684,[(0,.091),(.113,.149),(.178,.115)],coal,6)
    turned(x,4.039,.684,[(0,.124),(.304,.203)],"e5be80",4)
    for i in [-1,1]:
        for s in [-1,1]:
            rod((x+i*.084,4.037,.684+s*.084),(x+i*.147,4.354,.684+s*.147),.013,coal)
    turned(x,4.349,.684,[(0,.264),(.146,.086),(.217,.012)],coal,4)
box(-.213,3.259,.486,.074,.084,.783,iron)
rod((-.213,3.756,.163),(-.213,3.259,.79),.027,iron)
for s in [-1,1]:
    i=len(vertices)
    disc(0,2.911,.033,.358,iron,.072,32)
    disc(0,2.911,.079,.335,coal,.023,32)
    sign("GUINNESS",0,2.902,.096,.579,.085,cream)
    sign("1759",0,2.779,.096,.139,.034,honey)
    for n in range(6):
        box(-.068+.021*n,3.031+.005*n,.096,.011,.077+.009*n,.011,honey,.173)
    move(i,-.213,0,.811,s*pi/2)
save("Stapleton_Lamps")

for u,h in [(-5.334,.147),(2.279,-.044)]:
    turned(u,h,.566,[(-.227,.286),(.052,.286),(.061,.246)],stone,12)
    rod((u,h,.566),(u,2.818,.566),.031,wood,10)
    for j in range(8):
        start=len(vertices)
        loft([(.163,.671+.051*(j%3),0,.129,.082),(.136,1.311,0,.116,.067),
              (.098,2.347,0,.095,.061),(.013,2.846,0,.061,.036)],
             "232533" if j%2 else "191a21",6)
        move(start,u,0,.566,pi*j/4)
    sign("G",u,1.764,.791,.148,.176,cream)
    sign("Guinness",u,1.023,.832,.387,.068,"c8b487")
save("Stapleton_Parasol")

# The off-white return above the mailbox carries a small bird badge,
# visible when looking east from number 2.
block(9.225,9.422,-.895,8.493,-1.482,-.037,"c4b8a4")
block(9.211,9.449,-.62,.386,-1.464,-.31,granite)
for y in [.641,1.329]:
    box(9.486,y,-.568,.231,.341,.438,"482824" if y<1 else coal)
    box(9.61,y+.073,-.568,.034,.029,.342,pewter)
    box(9.611,y,-.552,.023,.049,.112,cream)
i=len(vertices)
oval(0,3.825,.079,.48,.171,.067,bottle,16)
oval(-.031,3.852,.149,.352,.102,.018,"a86740",16)
oval(.226,4.061,.079,.094,.113,.053,coal,10)
rod((.227,4.028,.097),(.136,3.904,.097),.068,bottle)
disc(.246,4.087,.133,.018,cream)
box(.34,4.018,.081,.139,.042,.043,iron,-.213)
for a in [.126,-.28]:
    box(-.414,3.884,.091,.353,.059,.058,green,a)
move(i,9.425,0,-.771,pi/2)
save("Stapleton_Return")
export("ThomasStapleton")
