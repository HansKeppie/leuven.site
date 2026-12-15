"""Krakenstraat 8 and the adjoining grid window at 10.
blender -b --factory-startup --python cities/leuven/bake/nachtuil.py
"""
from math import sin, cos, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, save, sign, turned

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right, west = -2.84, 2.85, -8.57
ivory, stone, plinth = "f1ead8", "d2be9e", "928271"
pearl, ash, chalk = "c1b9aa", "63574f", "f7f6ec"
oak, dark, black = "5e3926", "39251f", "211c21"
gilt, metal, navy = "edd067", "676560", "202d47"


def slab(a, b, low, high, z, depth, colour):
    box((a+b)/2, (low+high)/2, z, b-a, high-low, depth, colour)


def arch(x, width, base, spring, rise, z, colour, trim, rim):
    # A shallow segment over glass, or the infill of the restaurant sign.
    # Segments of the dressed stone return down both sides to the sill.
    for i in range(18):
        def edge(j, inset):
            t = (j/18-.5)*pi
            return (x + (width/2+inset)*sin(t), spring + (rise+inset)*cos(t))
        a,b = edge(i,0), edge(i+1,0)
        c,d = edge(i+1,rim), edge(i,rim)
        add([(a[0],base,z),(b[0],base,z),(*b,z),(*a,z)], [(0,1,2,3)], colour)
        points = [(*p,z+off) for off in (-.017,.041) for p in (a,b,c,d)]
        add(points, [(4,5,6,7),(0,1,5,4),(2,3,7,6)], trim)
    for s in (-1,1):
        box(x+s*(width+rim)/2,(spring+base)/2,z+.012,rim,spring-base,.058,trim)


def window(x, base, width, spring, rise, z):
    arch(x,width,base,spring,rise,z,"404044",ivory,.062)
    box(x,base-.059,z+.043,width+.38,.118,.24,pearl)
    box(x,spring-.491,z+.021,width,.07,.067,ivory)
    box(x,(spring+rise+base)/2,z+.021,.06,spring+rise-base,.074,ivory)


# Orange brick over a stone string course. The wider window projects
# slightly. The dates are on separate stones either side of the upper bay.
slab(left,right,3.664,11.169,-.027,.254,"c46e47")
slab(-.663,2.025,4.14,11.165,.125,.09,"c97850")
slab(west,left,2.709,4.612,.007,.184,"ac6040")
save("Nachtuil_Brick")
for h in (5.154,6.476,7.814,9.17,10.453):
    slab(left,right,h-.083,h+.083,.144,.085,stone)
    slab(-.666,2.026,h-.083,h+.083,.183,.076,stone)
for x,w,z in [(-1.872,.941,.222),(.676,1.821,.271)]:
    for row,h in enumerate((6.684,9.923)):
        sill = 8.043 if row else (4.39 if x>0 else 4.95)
        arch(x,w+.141,sill,h,.31,z-.056,ash,stone,.173)
        window(x,sill,w,h-.072,.288,z)
        box(x,h+.352,z-.006,.192,.295,.12,stone)
for x,num in [(-.969,"19"),(2.373,"20")]:
    box(x,7.814,.219,.46,.467,.185,stone)
    box(x,7.814,.32,.412,.419,.03,"dbc3a8")
    sign(num,x,7.814,.341,.306,.242,ash)
for h,t,d,col in [(4.049,.135,.57,pearl),(4.136,.056,.61,ash),(4.188,.081,.651,stone),
                  (10.929,.112,.44,stone),(11.125,.091,.534,ash),(11.214,.12,.688,pearl),(11.294,.062,.76,ivory)]:
    slab(left,right,h-t/2,h+t/2,.016,d,col)
for i in range(56):
    box(left+.063+.101*i,11.047,.179,.046,.169,.065,"e0cba6")
for i in range(9):
    x=left+.177+.668*i
    box(x,11.014,.204,.137,.203,.302,ivory)
    box(x,10.893,.171,.098,.101,.181,stone)
# Baluster loops and three horizontal rails above the double window.
for h in (4.267,4.372,5.08,5.158):
    box(.676,h,.482,2.11,.031,.061,ivory)
for i in range(14):
    x=-.313+i*.152
    rod((x,4.282,.482),(x,5.137,.482),.012,ivory)
    for h in (4.443,5.016):
        for j in range(8):
            def loop(k):
                return (x+.076+.063*cos(k*pi/4),h+.066*sin(k*pi/4),.482)
            rod(loop(j),loop(j+1),.008,pearl,5)
save("Nachtuil_Stone")
for x,w,z in [(-1.872,.941,.222),(.676,1.821,.271)]:
    for row,h in enumerate((6.684,9.923)):
        sill = 8.043 if row else (4.39 if x>0 else 4.95)
        for side in (-1,1):
            box(x+w*.245*side,(sill+h)/2,z+.006,w*.462,h-sill-.03,.007,"3c434b")
save("Nachtuil_Glass")

# The shallow white dormer in front of the existing pitched roof.
box(0,11.859,-1.314,3.404,1.292,1.774,pearl)
box(0,12.555,-1.276,3.579,.119,1.986,ivory)
box(0,12.648,-1.265,3.654,.082,2.091,metal)
for x in (-.793,.793):
    box(x,11.953,-.406,1.445,.865,.09,ivory)
    box(x,11.947,-.357,1.314,.754,.02,"65707b")
    box(x,12.212,-.323,1.338,.044,.061,chalk)
    box(x,11.621,-.317,1.296,.108,.088,pearl)
save("Nachtuil_Dormer")

# Pavement falls almost 1.05 m between 8 and the far end of 10.
# Match the 2026 three large panes at no. 8 and the smaller panes
# under the shared awning at 10. Only the former has the owl.
for a,b,lo in [(-1.654,right,.721),(west,-4.203,.107)]:
    slab(a,b,-1.116,lo,.197,.49,plinth)
    slab(a,b,lo-.111,lo-.078,.453,.039,ash)
    slab(a,b,lo-.078,lo+.018,.349,.415,pearl)
    for n in range(1,4):
        box(a+(b-a)*n/4,lo-.28,.446,.01,.371,.015,ash)
for a,b in [(left,-2.576),(-1.69,-1.224),(2.576,right)]:
    slab(a,b,-.84,3.908,.182,.593,stone)
for a,b in [(west,-8.351),(-4.419,-4.167),(-3.17,left)]:
    slab(a,b,-1.002,3.623,.171,.555,pearl)
slab(left,right,3.537,4.031,.176,.577,stone)
slab(-1.252,2.589,2.94,3.583,.288,.24,stone)
slab(-8.384,-4.374,2.151,2.91,.158,.288,stone)
slab(-4.263,left,2.025,2.692,.127,.237,"ba9b79")
slab(-4.264,left,2.688,2.789,.184,.491,"ba9b79")
slab(-4.206,-3.171,1.966,2.062,.172,.347,pearl)
for x in (-2.603,-1.544,2.511):
    box(x,3.97,.493,.213,.308,.162,stone)
    box(x,4.063,.529,.24,.086,.209,pearl)
    for k in (-1,0,1):
        box(x+k*.043,3.929,.581,.013,.198,.013,plinth)
arch(.676,3.8,2.159,2.936,.58,.416,ivory,stone,.113)
arch(-6.381,3.939,1.973,2.168,.711,.336,"d8caba",pearl,.101)
slab(-2.575,-1.685,2.063,3.528,.276,.143,ivory)
box(.675,2.194,.421,3.857,.08,.102,"fdf9f1")
save("Nachtuil_Surround")

for a,b,lo,hi,n in [(-1.217,2.568,.748,2.145,3),(-8.341,-4.424,.143,1.985,9)]:
    for i in range(n+1):
        box(a+(b-a)*i/n,(lo+hi)/2,.417,.047 if n==3 else .028,hi-lo+.057,.081,ivory)
    for y in [lo,hi]:
        box((a+b)/2,y,.419,b-a,.055,.091,ivory)
    if n==9:
        for i in (1,2):
            box((a+b)/2,lo+(hi-lo)*i/3,.417,b-a,.026,.067,ivory)
    # Curtain folds and a dark oak dado behind the glazing.
    slab(a,b,lo,hi,.074,.056,"b47547" if n==3 else "775947")
    slab(a,b,lo,lo+.499,.11,.056,dark)
    for s in (-1,1):
        for i in range(7):
            x=(b if s>0 else a)-s*(.043+i*.026)
            box(x,(lo+hi)/2,.304+i%2*.016,.03,hi-lo,.018,("b2a288","847765")[i%2])
# A small suggestion of the brightly lit back bar.
box(.668,1.652,.131,1.246,.743,.042,"44372b")
for x in (-.708,1.793):
    box(x,1.538,.137,.448,.401,.047,"634334")
    box(x,1.538,.165,.367,.343,.026,"eed5ab")
    box(x,1.538,.185,.294,.259,.023,"7e6a51")
    for j in range(5):
        h=.051+(j%3)*.033
        box(x+(j-2)*.054,1.411+h/2,.203,.053,h,.012,"b69272")
for i in range(3):
    y=1.332+i*.227
    box(.668,y,.176,1.19,.027,.063,"ce9965")
    for j in range(9):
        x=.144+j*.128
        turned(x,y,.177,[(.014,.031),(.123,.032),(.141,.014),(.188,.014)],
               ("8a5d37","5a5844","b68955","537578")[(j*3+i)%4],6)
        box(x,y+.068,.211,.041,.046,.006,"ffe1a0")
for x in (-.651,1.798):
    box(x,1.046,.221,.754,.064,.221,oak)
    for u in (-.238,.238):
        box(x+u,.917,.284,.211,.25,.035,dark)
        box(x+u,.876,.182,.047,.318,.053,oak)
        turned(x+u,1.074,.243,[(0,.033),(.009,.007),(.071,.006),(.088,.029),(.133,.034)],pearl,8)
for x in (-.733,-.281,1.399,1.873):
    rod((x,2.139,.277),(x,1.957,.277),.005,black)
    turned(x,1.944,.277,[(-.113,.081),(-.035,.059),(.013,.029)],"ffd79d")
turned(.674,.778,.29,[(0,.082),(.122,.111),(.174,.057),(.217,.051)],"6c7d72")
for i in range(7):
    x=.678+.231*cos(i*2.7)
    y=1.264+.196*sin(i*2.28)
    rod((.676,.964,.288),(x,y,.304),.008,"496436",6)
    oval((x+.676)/2,1.099,.304,.065,.037,.021,"657f51",7)
    oval(x,y,.313,.052,.043,.031,("ead8ca","be7864","e2ca95")[i%3],7)
save("Nachtuil_Dining")
for x,y,w,h in [(.674,1.448,3.791,1.405),(-6.382,1.055,3.912,1.826)]:
    box(x,y,.399,w,h,.008,"525b6a")
save("Nachtuil_Screen")

# Wooden door under a blank white transom, with the menu to the right.
# The separate entrance at no. 10 has a plain arch and timber panels.
for x,w,foot,top in [(-2.132,.904,-.17,2.095),(-3.69,1.016,-.3,1.979)]:
    box(x,foot-.088,.191,w,.235,.556,ash)
    box(x,foot+.015,.234,w,.061,.498,pearl)
    slab(x-w/2,x+w/2,foot+.044,top,.131,.096,oak)
    for s in (-1,1):
        box(x+s*(w/2-.022),(foot+top)/2,.217,.071,top-foot,.19,dark)
    box(x,top,.207,w,.068,.142,dark)
    for i in range(10):
        box(x+(i-4.5)*(w-.13)/10,.393,.189,.012,1.072,.013,dark)
    box(x,1.461,.182,w-.163,.946,.042,"4b4442")
    for h in (.955,1.271,1.602,1.953):
        box(x,h,.217,w-.123,.045,.062,dark)
    box(x,1.463,.219,.039,.991,.055,dark)
    rod((x-.29,.799,.267),(x-.29,1.044,.267),.021,"c2975d",10)
    for h in (.829,1.014):
        rod((x-.29,h,.185),(x-.29,h,.267),.018,metal)
arch(-3.69,.975,2.035,2.072,.586,.269,"594941",stone,.113)
box(-1.446,1.481,.532,.421,.614,.123,black)
box(-1.446,1.437,.604,.365,.466,.034,"e8e1cd")
box(-1.446,1.753,.605,.431,.073,.198,"48403a")
for i in range(13):
    for j in (-1,1):
        box(-1.446+j*.089,1.621-i*.032,.623,.136-.016*(i%3),.007,.003,"8a7662")
sign("8",-1.466,1.994,.509,.068,.107,dark)
box(-1.466,1.991,.49,.109,.138,.027,ivory)
save("Nachtuil_Doors")

# Draw an original owl with a bow tie on the light sign. The heater
# bracket runs between the rows of condensed black block letters.
def line(points, radius=.008):
    for a,b in zip(points,points[1:]):
        rod((-.731+a[0],2.837+a[1],.435),(-.731+b[0],2.837+b[1],.435),radius,black,6)


for s in (-1,1):
    line([(0,.342),(s*.142,.393),(s*.274,.407),(s*.218,.299),
          (s*.19,.112),(s*.118,.05),(0,.03)])
    line([(s*.195,.147),(s*.283,.104),(s*.325,.018),(s*.329,-.148),
          (s*.263,-.309),(s*.177,-.264),(s*.134,-.198),(s*.141,-.035)])
    line([(s*.257,-.302),(s*.113,-.357),(0,-.339)])
    for i in range(3):
        line([(s*(.226-.039*i),-.311),(s*(.195-.039*i),-.264)])
    line([(s*.019,.209),(s*.097,.275),(s*.214,.267)],.013)
    line([(s*.032,.202),(0,.119),(0,.069),(s*.046,.137)])
    line([(s*.046,.084),(s*.098,.115),(s*.101,.057),(s*.062,.03)])
    line([(s*.085,.054),(s*.069,.0),(0,-.032),(s*.09,-.061),(s*.084,.0)],.014)
    line([(s*.144,-.015),(s*.105,-.162),(0,-.175)],.016)
    line([(s*.025,.083),(s*.056,.071),(s*.085,.087)],.012)
    line([(s*.102+.074*cos(j*pi/9),.164+.071*sin(j*pi/9)) for j in range(19)])
    oval(-.731+s*.084,3.004,.442,.029,.036,.009,black,9)
    oval(-.731+s*.072,3.014,.453,.009,.009,.003,chalk,7)
    add([(-.731,2.79,.433),(-.731+s*.116,2.842,.433),
         (-.731+s*.166,2.698,.433),(-.731,2.648,.433)],[(0,1,2,3)],black)
for dx in (-.006,.006):
    sign("DE",.657+dx,3.186,.437,.529,.298,black)
    sign("NACHTUIL",.643+dx,2.682,.437,1.918,.325,black)
save("Nachtuil_Owl")

# Folded dark blue awning above both houses, two lanterns and two heaters.
for a,b in [(west,left),(left,right)]:
    box((a+b)/2,3.729,.625,b-a,.113,.382,navy)
    box((a+b)/2,3.791,.79,b-a,.054,.092,ivory)
    box((a+b)/2,3.642,.788,b-a,.144,.082,navy)
    for x in (a+.171,b-.171):
        rod((x,3.434,.363),(x,3.72,.749),.024,metal)
for x in (-2.711,-1.431,2.676):
    rod((x,3.201,.445),(x,3.326,.714),.016,black)
    turned(x,3.131,.68,[(-.147,.019),(-.107,.023),(-.094,.068),(-.064,.057)],black,6)
    turned(x,3.131,.68,[(-.066,.051),(.059,.09)],"f8dfa7",6)
    turned(x,3.131,.68,[(.052,.107),(.071,.113),(.159,.019),(.196,.023)],black,6)
    for j in range(6):
        def tip(h,r):
            return (x+r*cos(j*pi/3),3.131+h,.68+r*sin(j*pi/3))
        rod(tip(-.072,.055),tip(.055,.094),.006,black,5)
box(1.015,2.949,.467,3.067,.049,.043,"a79985")
for x in (-.187,2.031):
    box(x,2.957,.527,.576,.103,.119,ash)
    box(x,2.957,.599,.524,.071,.029,black)
    for j in range(20):
        box(x+(j-9.5)*.026,2.957,.616,.003,.067,.004,metal)
rod((2.797,.2,.524),(2.797,11.233,.524),.051,pearl,12)
for h in (.836,2.377,3.982,7.362,10.788):
    box(2.797,h,.283,.071,.046,.387,ash)
    turned(2.797,h,.524,[(-.021,.067),(.021,.067)],metal)
save("Nachtuil_Fittings")

# A two-sided vertical sign between the entrances. Its west face uses
# the same lettering as the clearer Naamsestraat view of the east face.
x=-2.911
for h in (4.257,6.826):
    box(x,h,.621,.074,.073,1.243,metal)
    box(x,h,.281,.227,.234,.104,ash)
box(x,5.548,1.016,.134,2.526,.646,black)
for s in (-1,1):
    box(x+s*.07,5.548,1.016,.011,2.46,.618,navy)
    face=x+s*.079
    sign("RESTAURANT",face,6.634,1.016,.497,.072,ivory,s*pi/2)
    sign("DE",face,6.432,1.016,.304,.177,gilt,s*pi/2)
    for i,ch in enumerate("NACHTUIL"):
        sign(ch,face,6.184-i*.184,1.016,.046 if ch=='I' else .142,.148,gilt,s*pi/2)
    box(x+s*.077,4.562,1.016,.011,.245,.452,"963828")
    for h,t in [(4.613,"STELLA"),(4.516,"ARTOIS")]:
        sign(t,x+s*.085,h,1.016,.351,.069,chalk,s*pi/2)
save("Nachtuil_Blade")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Nachtuil.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
