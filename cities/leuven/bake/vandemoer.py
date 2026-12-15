"""Benedenplein 1. Looking at the building, the station passage is to the right.
blender -b --factory-startup --python cities/leuven/bake/vandemoer.py
"""
from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, rod, save, sign, turned

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, join, right = -10.33, -3.64, 4.82
mid, span = (left + right) / 2, right - left
dark, steel, silver = "161e23", "414849", "c6c6bd"
slate, stone, ash = "2c373e", "cfc8ba", "9c9b95"
white, ebony = "fffaef", "161719"
ivory, maple = "ffecd5", "c79561"
panes = []


def disc(x, y, d, r, colour):
    add([(x + r*cos(i*pi/10), y + r*sin(i*pi/10), d) for i in range(20)], [tuple(range(20))], colour)


def rail(x, y, d, w):
    for h in (.18, .64, .89):
        box(x, y + h, d, w, .032, .047, steel)
    n = round(w / 1.05)
    for i in range(n + 1):
        box(x + (i/n - .5) * w, y + .44, d, .028, .87, .028, steel)


# The deep grey lintel over both units carries an open gallery.
box(mid, 6.05, .32, span, 1.02, .87, slate)
box(mid, 6.55, .407, span, .16, .78, ash)
box(mid, 7.72, .076, span, 2.45, .26, dark)
for i in range(16):
    panes.append((left + (i + .5)*span/16, 7.69, .234, .91, 2.09, .04, "34434b" if i % 2 else "283037"))
for x in (-9.94, -4.11, 1.49, 4.57):
    turned(x, 6.58, .576, [(0, .147), (2.38, .147)], "dbd4c9")
rail(mid, 6.62, .777, span)

# Shallow horizontal courses with alternating recessed windows and balconies.
box(mid, 11.68, .132, span, 5.61, .325, steel)
for row in range(2):
    sill = 9.91 + 2.79*row
    for edge, h in ((sill - 1.08, 1.08), (sill + 1.54, .17)):
        n = round(h/.17)
        box(mid, edge + h/2, .502, span, h, .44, ash)
        for k in range(n):
            box(mid, edge + (k + .5)*h/n, .72, span, h/n - .012, .04,
                ("cfc8ba", "d7d0c3", "d2ccbf")[k % 3])
    start = left
    for x, w in [(-8.98, 1.14), (-6.39, 2.22), (-3.81, 1.02), (-1.68, 1.02), (.92, 2.22), (3.47, 1.14)]:
        end = x - w/2
        box((start + end)/2, sill + .77, .522, end - start, 1.54, .44, stone)
        start = x + w/2
        d = .36 if w > 2 else .615
        box(x, sill + .77, d, w, 1.54, .08, dark)
        box(x, sill - .013, .544, w, .035, .46, ash)
        for side in (-1, 1):
            panes.append((x + side*w/4, sill + .77, d + .052, w/2 - .071, 1.41, .02,
                          "34404a" if w > 2 else ("516272" if side < 0 else "576877")))
        rail(x, sill, .704, w)
    box((start + right)/2, sill + .77, .522, right - start, 1.54, .44, stone)
box(mid, 14.45, .295, span, .09, 1.01, ash)
save("VanDeMoer_Gallery")

# Left-hand unit. Its entrance lies behind the white lintel beside the stairs.
box((left + join)/2, 2.7, .103, join - left, 5.78, .16, dark)
for i in range(7):
    x = left + (i + .5)*(join-left)/7
    panes.append((x, 4.14, .243, .944, 2.88, .082, "35454c" if i % 2 else "394a52"))
    panes.append((x, 1.31, .224, .943, 2.67, .06, "253236"))
    box(x - .475, 2.75, .315, .049, 5.66, .072, silver)
box((left + join)/2, 2.65, .34, join - left, .172, .173, "ece7df")
box(-4.031, 1.27, .293, .77, 2.55, .205, silver)
box(-4.043, 2.04, .411, .405, .78, .027, steel)
box(-4.12, 1.33, .408, .112, .23, .052, ash)
for x in (-6.39, -5.39, -4.39):
    box(x, 1.25, .389, .053, 2.54, .075, ash)

# Tall glazing and the right-hand pair of door leaves. Leave the existing
# station retaining wall intact behind the shallow illuminated instrument bay.
box(.37, 2.68, .042, 8.04, 5.82, .166, slate)
box(-.64, .014, .388, 6.06, .251, .603, steel)
box(-.64, .15, .388, 6.06, .041, .593, maple)
box(-.64, 3.64, .398, 6.05, .112, .591, dark)
box(4.567, 2.71, .323, .496, 5.71, .765, stone)
for x in (join, 2.36):
    box(x, 2.77, .364, .09, 5.62, .626, steel)
for x in (2.85, 3.85):
    box(x, 1.27, .278, .982, 2.57, .067, dark)
    panes.append((x, 1.24, .349, .887, 2.427, .053, "2a3739"))
    box(x, .061, .483, 1, .128, .138, ash)
    box(x, 1.07, .49, .977, .033, .035, steel)
    box(x, 1.188, .43, .315, .061, .032, silver)
for x in (2.36, 3.35, 4.34):
    box(x, 1.26, .483, .078, 2.57, .158, silver)
for x in (3.234, 3.466):
    for y in (.806, 1.33):
        rod((x, y, .484), (x, y, .615), .017, ash)
    rod((x, .762, .615), (x, 1.371, .615), .022, silver)
box(3.35, 2.55, .537, 1.99, .138, .301, silver)
box(4.589, 4.667, .725, .15, .66, .064, ash)
for k in range(5):
    box(4.589, 4.45 + .105*k, .765, .128, .054, .03, steel)
for i in range(9):
    x = join + i
    box(x, 4.055, .696, .047, 3.024, .106, silver)
    if i != 7:
        box(x, 1.264, .696, .053, 2.567, .106, silver)
    if i < 6:
        box(x + .5, .091, .698, .97, .101, .089, silver)
save("VanDeMoer_Frames")

for pane in panes:
    box(*pane)
save("VanDeMoer_Glass")

# Hang acoustic and electric guitars on a lit timber slatwall.
for i in range(25):
    box(.87, .212 + .13*i, .148, 2.933, .119, .042, "74503c" if i % 2 == 0 else "795641")
for i in range(6):
    x = -.38 + i*.499
    y = .538 + (i % 2)*.255
    body = ("d98b42", "e4d7b8", "993d28", "ce472b", "edb357", "257581")[i]
    box(x, y + .936, .244, .146, .056, .177, ebony)
    loft([(x, y + h, .34, r, .065) for h, r in (
        (0, .057), (.027, .132), (.082, .175), (.16, .18), (.218, .156),
        (.274, .116), (.31, .116), (.37, .137), (.436, .124), (.476, .073), (.49, .03))], body)
    box(x, y + .629, .39, .061, .557, .051, "342726")
    box(x, y + .977, .387, .079, .166, .059, maple, -.047)
    box(x, y + .162, .408, .157, .027, .017, dark)
    if i % 2 == 0:
        disc(x, y + .292, .407, .061, ivory)
        disc(x, y + .292, .409, .053, dark)
    else:
        for dy in (.207, .308):
            box(x, y + dy, .413, .101, .034, .012, ivory)
        for dy in (.122, .172):
            disc(x + .112, y + dy, .397, .012, silver)
    for k in range(3):
        box(x, y + .973 + .054*(k - 1), .387, .113, .022, .027, silver)
        box(x + (k - 1)*.016, y + .534, .423, .003, .743, .004, silver)
    for k in range(12):
        box(x, y + .396 + (.503*k/12)**1.17, .417, .061, .005, .005, silver)
    box(x + .061, y - .056, .308, .129, .064, .01, white, -.147)

# The keyboards are stacked to the left. A cream piano stands in front.
def keyboard(x, y, d, colour):
    box(x, y, d, 1.275, .118, .189, colour)
    box(x, y + .022, d + .089, 1.15, .076, .042, ebony)
    for i in range(49):
        u = x + (i - 24)*.023
        box(u, y + .021, d + .117, .022, .06, .058, white)
        if i % 7 not in (2, 6):
            box(u + .011, y + .043, d + .139, .013, .043, .047, ebony)


for i in range(4):
    x = -3.48 + i*.871
    box(x, 1.33, .189, .058, 2.35, .074, steel)
for x in (-2.835, -1.529):
    for j in range(4):
        y = .723 + j*.446
        keyboard(x, y, .261, ebony if j != 2 else "603b35")
        box(x, y + .114, .244, 1.254, .119, .106, steel)
        box(x + .448, y + .11, .305, .147, .078, .01, ivory)
for x in (-2.735, -1.579):
    box(x, .451, .484, .067, .578, .113, ivory)
box(-2.154, .744, .432, 1.31, .18, .148, ivory)
box(-2.154, .996, .388, 1.31, .36, .141, white)
box(-2.154, 1.201, .396, 1.334, .063, .19, ivory)
keyboard(-2.154, .863, .468, white)
box(-.638, 1.859, .286, .189, 3.407, .301, steel)
for x in (-2.14, .856):
    box(x, 3.054, .329, 2.832, .054, .098, ebony)
    for i in (-1, 0, 1):
        turned(x + .891*i, 2.873, .328, [(0, .075), (.149, .063)], steel)
save("VanDeMoer_Instruments")

for i in range(6):
    box(join + .995*i + .513, 2.875, .329, .113, .029, .116, "ffe3af")
save("VanDeMoer_Led")

# The four illustrated panels and spaced capitals sit behind the mullions.
box(-.14, 4.586, .299, 6.99, 1.934, .096, "143043")
for k, shade in enumerate(("226385", "205378", "1a466a", "1a3e59")):
    box(-.14, 3.735 + k*.214, .358, 6.99, .216, .013, shade)
for i, word in enumerate(("VAN", "DE", "MOER", "INS", "TRU", "MEN", "TS")):
    sign(" ".join(word), join + .5 + i, 4.026, .375, min(.8, .238*len(word)), .305, white)
for x in (-2.14, -1.14, -.14, .86):
    box(x, 4.85, .368, .77, .77, .034, "00a4bc")
# Drums, piano keys, strings and a microphone with loudspeaker.
for x, y, r in [(-2.314, 4.925, .129), (-1.953, 5.031, .105), (-2.081, 4.722, .211)]:
    disc(x, y, .393, r, white)
disc(-2.081, 4.722, .396, .165, "62c3d1")
for i in range(6):
    box(-1.14 + (i - 2.5)*.11, 4.802, .393, .097, .474, .012, white)
    if i not in (2, 5):
        box(-1.085 + (i - 2.5)*.11, 4.927, .404, .052, .294, .012, "008dad")
for i in range(-2, 3):
    off = i*.061
    box(-.14 + off, 4.85 - off, .393, .029, .899 - abs(off)*2.828, .01, white, -pi/4)
box(1.029, 4.9, .397, .327, .539, .015, white)
for y, r in [(4.833, .147), (5.096, .055)]:
    disc(1.029, y, .411, r, "4abecf")
    disc(1.029, y, .415, r*.51, "028ca7")
box(.686, 4.93, .394, .18, .291, .012, white, -.312)
box(.709, 4.703, .396, .037, .317, .015, white, .529)
for i in range(4):
    box(.657 + .018*i, 4.845 + .055*i, .409, .123, .021, .015, "0096aa", -.312)
move(0, 0, 0, .224)
save("VanDeMoer_Letters")

for i in range(8):
    x = join + i + .5
    bottom = .137 if i < 6 else 2.594
    box(x, (5.56 + bottom)/2, .668, .969, 5.56 - bottom, .01, "40545f" if i % 2 else "485963")
    if i >= 6:
        box(x, 1.26, .464, .927, 2.441, .009, "426172")
save("VanDeMoer_Screen")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/VanDeMoer.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
