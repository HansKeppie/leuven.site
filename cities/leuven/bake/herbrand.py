"""Apotheek Herbrand, Middelweg 52, Heverlee.
blender -b --factory-startup --python cities/leuven/bake/herbrand.py
"""
from math import cos, sin, pi
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# Local X points north along the house. The snapshot's 8.8 m survey
# covers the main house, and the low wing continues another 5.51 m.
left, join, right = -9.93, -4.42, 4.45
door, post = 2.98, 9.17
white, render, trim = "e9e7e4", "e0dede", "bababb"
grey, aluminium, steel = "a5a7a9", "c6c8c8", "696b6b"
charcoal, shadow, black = "3b3e40", "5a5653", "191b1d"
fascia, bronze, tile = "54473f", "705e53", "82685d"
panes = []
rng = Random(52)


def block(x1, x2, y1, y2, d1, d2, colour):
    box((x1+x2)/2, (y1+y2)/2, (d1+d2)/2, x2-x1, y2-y1, d2-d1, colour)


def slope(x1, x2, y1, y2, low, back, front, colour):
    add([(x, y, d) for d in (front, back)
         for x, y in ((x1, low), (x2, low), (x2, y2), (x1, y1))],
        [(0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (1, 5, 6, 2),
         (3, 2, 6, 7), (0, 4, 5, 1)], colour)


# Rear steps beside the drive are a darker modern extension. The
# exterior wall behind the shutters is recessed to expose the reveals.
block(join, right, -.29, 5.64, -10.15, -.17, render)
block(join, right, 2.42, 5.64, -.18, .012, white)
block(join, -3.84, -.3, 2.43, -.18, .013, white)
slope(left, join, 2.73, 4.95, -.29, -10.15, 0, render)
for x, d in ((left, -5.075), (right, -1.72)):
    box(x, .097, d, .056, .557, -2*d, trim)
save("Herbrand_Render")

for x1, x2, d, y in ((4.4, 7.56, -3.47, 5.17), (7.55, 10.44, -7.01, 4.69)):
    block(x1, x2, -.18, y, -12.88, d, "756664")
    block(x1, x2+.017, y-.07, y+.042, -12.89, d+.031, charcoal)
block(4.44, 5.62, .78, 4.61, -3.49, -3.43, charcoal)
block(4.52, 5.53, .86, 4.53, -3.45, -3.42, "373e40")
save("Herbrand_Brick")

# The shallow overhang of the brown hip runs past the junction with
# the lean-to. Continue both roof planes all the way to the back wall.
block(-4.74, 4.78, 5.54, 5.869, -10.48, .392, fascia)
block(-4.778, 4.817, 5.784, 5.888, -10.511, .432, shadow)
slope(left-.31, join+.1, 2.878, 5.294, 2.666, -10.41, -.002, render)
for offset, y in ((.126, 2.865), (.07, 2.831)):
    rod((left-.34, y, offset), (join+.1, y+2.416, offset), .077, shadow, 10)
rod((left-.334, 2.829, -.23), (left-.334, 2.829, -10.4), .079, steel)
for x in (-4.699, 4.724):
    for d, end in ((.345, -4.392), (-10.37, -5.708)):
        rod((x, 5.895, d), (.012, 8.84, end), .076, bronze)
rod((.012, 8.84, -4.392), (.012, 8.84, -5.708), .094, bronze)
rod((-3.88, 6.09, -6.19), (-3.88, 7.14, -6.19), .09, steel)
rod((-3.88, 7.12, -6.19), (-3.88, 7.204, -6.19), .15, charcoal)
save("Herbrand_Eaves")

add([(-4.699, 5.895, .345), (4.724, 5.895, .345),
     (4.724, 5.895, -10.37), (-4.699, 5.895, -10.37),
     (.012, 8.84, -4.392), (.012, 8.84, -5.708)],
    [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)], tile)
add([(left-.34, 2.886, .166), (join+.1, 5.302, .166),
     (join+.1, 5.302, -10.43), (left-.34, 2.886, -10.43)], [(0, 1, 2, 3)], tile)
save("Herbrand_Tile")


def window(x, base, w, h, count, colour):
    y = base+h/2
    box(x, y, .031, w+.156, h+.165, .047, trim)
    box(x, y, .05, w+.054, h+.067, .055, shadow)
    box(x, y, .077, w-.018, h-.026, .035, aluminium)
    span = (w-.074)/count
    for i in range(count):
        u = x+(i-(count-1)/2)*span
        panes.append((u, y, .104, span-.058, h-.14, .03, colour))
        box(u, base+h-.069, .124, span-.056, .043, .035, grey)
    for i in range(count+1):
        box(x+(i-count/2)*span, y, .134, .05, h-.08, .046, aluminium)
    box(x, base-.045, .12, w+.226, .075, .222, trim)
    box(x, base-.078, .116, w+.229, .015, .225, steel)


for x in (-2.77, -.31):
    window(x, 3.736, 1.736, 1.167, 2, "abaeaf")
window(2.94, 3.736, 1.932, 1.167, 3, "a4a8aa")
window(-5.71, 1.586, 1.036, .535, 1, "45505a")
# Inset bell and notice panel beside the small high window.
box(-4.811, 1.219, .046, .278, .56, .046, charcoal)
box(-4.811, 1.116, .072, .219, .278, .013, "c4ba9e")
for j in range(5):
    box(-4.811, 1.161-.025*j, .083, .156-.017*(j % 2), .01, .01, bronze)
for x in (-4.53, 1.319, 4.388):
    box(x, 2.114, .142, .077, .251, .099, grey)
    box(x, 2.146, .2, .064, .165, .049, white)
save("Herbrand_Frames")
for pane in panes:
    box(*pane)
save("Herbrand_Glass")

# Dressed stone surrounds, with each shutter set behind the arris.
for a, b in ((-3.84, -3.598), (.72, 1.95), (4.01, right)):
    block(a, b, -.29, 2.414, -.189, .077, grey)
    for j in range(4):
        block(a+.004, b-.004, -.04+j*.562, .512+j*.562, .071, .095, "cecbc9")
for i in range(8):
    block(-3.84+1.036*i, -2.812+1.036*i, 2.209, 2.421, -.18, .094, "c6c3c2")
for x, w in ((-1.439, 4.318), (door, 2.06)):
    box(x, 1.113, -.149, w+.043, 2.271, .039, charcoal)
    box(x, .038, .046, w+.029, .116, .35, steel)
    for u in (x-w/2+.033, x+w/2-.033):
        box(u, 1.126, -.029, .048, 2.167, .198, grey)
    for i in range(41):
        y = .123+.05*i
        box(x, y, -.1, w-.069, .05, .09, "a7aaad")
        box(x, y+.018, -.047, w-.068, .011, .018, "858a8f")
        box(x, y+.003, -.051, w-.07, .007, .015, "bec0c2")
    box(x, .115, -.048, w-.067, .046, .097, steel)
    box(x, 2.172, -.1, w-.069, .055, .09, steel)
box(-1.439, 1.126, -.019, .064, 2.137, .061, aluminium)
save("Herbrand_Shutters")


def height(x, d):
    # The yard falls away from the house, then flattens by the footway.
    return .065-.009*x-.013*d-.019*min(d, 1.8)


def paving(a, b, near, far, colour, drop=0):
    add([(x, height(x, z)-drop, z) for x, z in
         ((a, near), (a, far), (b, far), (b, near))], [(0, 1, 2, 3)], colour)


# Separate bands of greyer pavers and a cream path ending exactly at
# the narrower shutter. Stagger the short joints on alternate rows.
for a, b, shades in ((left, 1.95, ("a5a39f", "aca9a4", "aba7a3")),
                     (1.95, 4.01, ("d4ccbb", "dcd3c4", "d8ccbc")),
                     (4.01, 9.73, ("a5a39f", "aca9a4", "aba7a3"))):
    for j in range(31):
        d = .18*j
        x1 = a
        while x1 < b-.01:
            x2 = min(x1+(.139 if x1 == a and j % 2 else .278), b)
            if x2-x1 > .01:
                paving(x1+.003, x2-.003, d, d+.174, rng.choice(shades))
            x1 = x2
    for near, far in ((0, 1.8), (1.8, 5.58)):
        paving(a, b, near, far, "716f6d", .006)
for d in (0, 5.58):
    for a, b in ((left, 1.95), (1.95, 4.01), (4.01, 9.73)):
        add([(a, height(a, d), d), (a, -.28, d), (b, -.28, d), (b, height(b, d), d)],
            [(0, 1, 2, 3)], "a6a29c")
save("Herbrand_Yard")

# Tubular bicycle rails, rounded on both upper corners.
for x in (-2.46, -.3):
    for side in (-1, 1):
        cx = x+side*.466
        points = [(cx+side*.126, -.09, .67)]
        points.extend((cx+side*.126*cos(i*pi/12), .637+.126*sin(i*pi/12), .67) for i in range(7))
        for a, b in zip(points, points[1:]):
            rod(a, b, .021, aluminium, 10)
        rod(points[0], (points[0][0], .106, .67), .037, grey)
    rod((x-.466, .763, .67), (x+.466, .763, .67), .021, aluminium, 10)
# The photographic reference shows an empty black base by the threshold.
box(3.65, .073, 1.26, .425, .103, .319, black)
rod((3.65, .084, 1.26), (3.65, 1.089, 1.26), .024, charcoal)
save("Herbrand_Hoops")

# Roadside cross over the driveway. On the other side of the pole,
# the red collection box has a small panel and a short silver slot.
rod((post, -.285, 5.42), (post, 3.405, 5.42), .044, aluminium, 12)
for h in (2.901, 3.302):
    rod((post, h, 5.42), (post, h, 5.812), .027, steel)
for span, width, colour in ((.93, .437, white), (.837, .35, shadow)):
    for w, h in ((width, span), (span, width)):
        box(post, 3.106, 6.103, .138 if span > .9 else .151, h, w, colour)
rod((9.56, -.281, 5.57), (9.56, .832, 5.57), .024, steel)
box(9.56, .956, 5.57, .457, .402, .351, "b52f44")
box(9.56, 1.162, 5.58, .465, .039, .402, "dc3e4f")
box(9.56, 1.088, 5.749, .304, .038, .025, charcoal)
box(9.56, .92, 5.749, .293, .21, .03, bronze)
box(9.56, .924, 5.769, .248, .168, .015, render)
for j in range(4):
    box(9.56, .964-.03*j, 5.781, .184-.027*(j % 2), .012, .012, grey)
save("Herbrand_Cross")
for side in (-1, 1):
    for j in range(-10, 11):
        width = .358 if abs(j) > 4 else .789
        for offset, h, start, w, colour in [(.078, .034, 0, width, "00c871")]+[
            (.086, .019, i*.047, .025, "22ef96") for i in range(-3, 4)
        ]:
            add([(post+side*offset, 3.106+j*.038+h*u, 6.103+start+w*v) for u, v in
                 ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5))], [(0, 1, 2, 3)], colour)
save("Herbrand_Led")

# Sapling from the tree layer in a low bed at the near end of the drive.
box(5.41, -.074, -.126, 1.927, .263, 2.814, "5e4d44")
for x in (4.584, 6.302):
    box(x, .054, -.126, .099, .089, 2.814, trim)
for z in (-1.516, 1.244):
    box(5.41, .049, z, 1.893, .096, .092, trim)
save("Herbrand_Bed")

# A tuft with sloping sides supports the clipped leaf colour. A few
# individual tips sit proud of the surface at the edge of the hedge.
def tuft(x, y, d, size, colour):
    a = rng.uniform(-.121, .121)
    add([(x+size*cos(i*pi/3+a), y+.037*sin(i*2), d+size*sin(i*pi/3+a)) for i in range(6)]
        + [(x, y+size*.81, d), (x, y-size*.98, d)],
        [(i, 6, (i+1) % 6) for i in range(6)]+[(i, (i+1) % 6, 7) for i in range(6)], colour)


for i in range(117):
    x, d = rng.uniform(4.683, 6.159), rng.uniform(-1.36, 1.131)
    tuft(x, rng.uniform(.066, .219), d, rng.uniform(.1, .216),
         rng.choice(("657048", "736349", "565d38", "454832", "767749")))


def hedge(x, d, length, angle):
    start = len(vertices)
    # Round off the shoulders instead of extending a sharp box right up
    # to the light. The short branch tips break up both ends of each run.
    profile = [(-.363, -.212), (.363, -.212), (.389, 1.312), (.311, 1.606),
               (.223, 1.687), (-.223, 1.687), (-.311, 1.606), (-.389, 1.312)]
    steps = round(length/.31)
    points = []
    for i in range(steps+1):
        u = length*(i/steps-.5)
        for z, h in profile:
            points.append((u, h+rng.uniform(-.037, .037), z+rng.uniform(-.039, .039)))
    sides = [(i*8+j, i*8+(j+1) % 8, i*8+(j+1) % 8+8, i*8+j+8) for i in range(steps) for j in range(8)]
    add(points, sides+[tuple(range(8)), tuple(range(steps*8, steps*8+8))], "647147")
    colours = ("656842", "646f45", "647442", "4e5e37", "737949")
    for end in (-1, 1):
        for i in range(32):
            tuft(end*(length/2-.022), rng.uniform(.015, 1.576), rng.uniform(-.314, .314),
                 rng.uniform(.069, .13), rng.choice(colours))
    for i in range(round(37*length)):
        u = rng.uniform(-length/2, length/2)
        y = rng.uniform(-.09, 1.492)
        z = rng.choice((-.373, .373))
        if i % 4 == 0:
            y, z = 1.665, rng.uniform(-.229, .229)
        width = rng.uniform(.049, .134)
        add([(u-width/2, y, z), (u, y+.057, z-.064), (u+width/2, y, z+.015),
             (u+.027, y-.054, z+.059)], [(0, 1, 2), (0, 2, 3)], rng.choice(colours))
    move(start, x, -.009*x, d, angle)


for x in (-10.49, 10.1):
    hedge(x, 2.547, 6.142, pi/2)
    hedge(x+(2.19 if x > 0 else -2.19), 5.23, 3.657, 0)
save("Herbrand_Privet")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Herbrand.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
