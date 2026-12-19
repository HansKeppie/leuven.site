"""Optiek De Groeve, Mechelsesteenweg 478-480 in Herent.

blender -b --factory-startup --python cities/leuven/bake/groeve.py

Metres in the frame of the street wall. X runs from the south-east
corner of the white front (X = -10.5) towards Leuven-north, D out
towards Mechelsesteenweg, Y up from the pavement. The shop's own
Google Street View image (2026, about 80 pixels a metre at the
front) sets the positions and heights; the shop's own photograph and
the 2023 Mapillary sequence confirm the layout. Heights, depth and
the pitch of both roofs are estimates.
"""

import sys
from math import pi, tan
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, save, sign, turned

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

render, band, shade = "e8e4da", "f3f2ee", "d9d5cb"
alu, frame, ink, pink = "c9ccce", "eeeeec", "33353a", "d4336f"
glass, deep, slate, zinc = "33414d", "1c2127", "3b3e44", "666a70"
beige, plinth, boxwood, pot = "a89f8f", "54575c", "4f6b37", "9a9893"
clad = "9da1a5"
U0 = 10.5
depth, shallow = 9.05, 6.08
end, total = 22.2, 24.18
eave_left, eave_right, eave_next = 7.35, 7.6, 7.2
fascia_lo, fascia_hi = 2.75, 3.6
passage = (1.25, 4.7)
centre = (9.25, 14.4)
canopy = (8.1, 15.8)
stair = 20.4


def u(x):
    return x - U0


def block(u0, u1, y0, y1, d0, d1, c):
    box(u((u0 + u1) / 2), (y0 + y1) / 2, (d0 + d1) / 2, u1 - u0, y1 - y0, d0 - d1, c)


def gable(u0, u1, eave, d0, d1, pitch, c, overhang=0.3):
    # A pitched roof with its ridge parallel to the street.
    rise = (d0 - d1) / 2 * tan(pitch)
    a, b = u(u0) - 0.05, u(u1) + 0.05
    f, r, m = d0 + overhang, d1 - overhang, (d0 + d1) / 2
    lo = eave - overhang * tan(pitch)
    top = eave + rise
    t = 0.18
    pts = [
        (a, lo, f), (b, lo, f), (b, top, m), (a, top, m), (a, lo, r), (b, lo, r),
        (a, lo - t, f), (b, lo - t, f), (b, top - t, m), (a, top - t, m), (a, lo - t, r), (b, lo - t, r),
    ]
    add(pts, [(0, 1, 2, 3), (3, 2, 5, 4), (7, 6, 9, 8), (9, 10, 11, 8), (0, 6, 7, 1), (4, 5, 11, 10),
              (0, 3, 9, 6), (3, 4, 10, 9), (1, 7, 8, 2), (2, 8, 11, 5)], c)
    return top


def gable_end(uu, eave, d0, d1, pitch, c):
    # Fill the triangle between the eaves and the ridge at one end.
    rise = (d0 - d1) / 2 * tan(pitch)
    m = (d0 + d1) / 2
    x = u(uu)
    add([(x, eave, d0), (x, eave, d1), (x, eave + rise, m)], [(2, 1, 0)], c)


# Walls. The passage on the left runs right through to the yard.
block(0, passage[0], 0, eave_left, -depth, 0, render)
block(passage[0], passage[1], fascia_lo, eave_left, -depth, 0, render)


def holed(u0, u1, y1, hole, c):
    # A wall block with a display window niche 1.2 m deep.
    h0, h1, v0, v1 = hole
    block(u0, h0, 0, y1, -depth, 0, c)
    block(h1, u1, 0, y1, -depth, 0, c)
    block(h0, h1, 0, v0, -depth, 0, c)
    block(h0, h1, v1, y1, -depth, 0, c)
    block(h0, h1, v0, v1, -depth, -niche, c)


niche = 1.2
shop_left, shop_right = (5.7, 8.1, 0.3, 2.4), (16.0, 19.0, 0.25, 2.3)
holed(passage[1], centre[0], eave_left, shop_left, render)
holed(centre[1], stair, eave_right, shop_right, render)
# The glazed centre: the shop floor glass sits 1.5 m back behind the
# columns, the upper glazing 0.9 m back under the canopy.
room = 4.6
block(centre[0], centre[1], 0, 2.7, -depth, -room, render)
block(centre[0], centre[1], 2.7, 3.65, -depth, 0, shade)
block(centre[0], centre[1], 3.65, eave_right, -depth, -0.95, render)
block(centre[0], centre[1], 6.15, eave_right, -0.95, 0, shade)
# The stair column at the north-west end, grey clad above the door.
block(stair, end, 0, eave_right, -shallow, 0, render)
block(stair + 0.05, end - 0.05, 2.6, 7.0, 0, 0.005, clad)
# The rear wing of number 478 behind the shop.
block(9.6, 15.4, 0, 3.4, -15.0, -depth + 0.1, shade)
# Pale grey panels on the garage side of the passage.
block(passage[1] - 0.06, passage[1] - 0.01, 0.08, 2.6, -6.2, -3.0, "b9bbbc")
for k in range(1, 4):
    block(passage[1] - 0.07, passage[1] - 0.05, 0.08, 2.6, -3.0 - k * 0.8, -3.0 - k * 0.8 + 0.03, "9fa2a4")
# The yard and fence seen through the passage.
block(passage[0], passage[1], -0.01, 0.02, -depth - 3.0, 0, "a7a29a")
block(passage[0] + 0.2, passage[1] - 0.2, 0, 1.85, -depth - 3.0, -depth - 3.06, "b08c5f")
save("Groeve_Render")

# Neighbouring brick house at the north-west end of the mapped block.
block(end, total, 0, eave_next, -shallow, 0, beige)
for y0, y1 in ((0.9, 2.3), (3.9, 5.5)):
    block(end + 0.4, total - 0.3, y0, y1, -0.05, 0.02, deep)
save("Groeve_Brick")

# Roofs: the house over the passage and the slightly taller shop wing.
split = (centre[0] + centre[1]) / 2
gable(-0.15, split, eave_left, 0, -depth, 35 * pi / 180, slate)
gable(split, end + 0.1, eave_right, 0, -depth, 30 * pi / 180, slate)
gable(end, total, eave_next, 0, -shallow, 34 * pi / 180, "4a3d36", 0.25)
save("Groeve_Tile")

gable_end(-0.0, eave_left, 0, -depth, 35 * pi / 180, render)
gable_end(end, eave_right, 0, -depth, 30 * pi / 180, render)
gable_end(total, eave_next, 0, -shallow, 34 * pi / 180, beige)
# Pale cornices, the clad box on the left roof and the flat canopy.
block(-0.15, canopy[0], eave_left - 0.3, eave_left, 0, 0.35, "dedcd6")
block(canopy[1], end + 0.1, eave_right - 0.45, eave_right, 0, 0.6, "dedcd6")
block(0.75, 2.3, 6.1, 9.2, -1.1, 0.06, clad)
block(0.7, 2.35, 9.2, 9.35, -1.2, 0.08, "5f6368")
# The canopy rises towards the street over the glazed centre.
c0, c1 = u(canopy[0]), u(canopy[1])
add([(c0, 6.2, 0), (c1, 6.2, 0), (c1, 6.8, 2.4), (c0, 6.8, 2.4),
     (c0, 6.5, 0), (c1, 6.5, 0), (c1, 7.1, 2.4), (c0, 7.1, 2.4)],
    [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], "e2e4e6")
for x in (10.4, 13.2):
    rod((u(x), 0, -0.35), (u(x), 6.15, -0.35), 0.11, "aeb1b3", 14)
# Dark stone floor of the entrance recess.
block(centre[0], centre[1], 0, 0.02, -1.55, 0, "4a4d52")
# A small chimney box behind the canopy.
block(13.4, 14.0, 7.6, 9.4, -2.6, -2.0, "dedcd6")
# Dark plinth, drainpipe and the sign band.
block(0, passage[0], 0, 0.22, 0, 0.04, plinth)
block(passage[1], stair, 0, 0.22, 0, 0.04, plinth)
rod((u(0.12), 0, 0.12), (u(0.12), eave_left - 0.3, 0.12), 0.05, zinc)
block(0.06, 19.9, fascia_lo, fascia_hi, 0, 0.13, band)
block(passage[0], passage[1], fascia_lo - 0.02, fascia_lo + 0.01, -depth, 0, "dddad2")
save("Groeve_Trim")


def window(u0, u1, y0, y1, cols, rows, d=0.03, t=0.07):
    x0, x1 = u(u0), u(u1)
    box((x0 + x1) / 2, (y0 + y1) / 2, d - 0.015, x1 - x0, y1 - y0, 0.01, glass)
    return x0, x1


panes = []


def mullions(u0, u1, y0, y1, cols, rows, t=0.07, d=0.04):
    x0, x1 = u(u0), u(u1)
    for i in range(cols + 1):
        x = x0 + (x1 - x0) * i / cols
        panes.append((x, (y0 + y1) / 2, d, t, y1 - y0 + t, 0.06))
    for j in range(rows + 1):
        y = y0 + (y1 - y0) * j / rows
        panes.append(((x0 + x1) / 2, y, d, x1 - x0 + t, t, 0.06))


openings = [
    (1.3, 4.4, 3.75, 5.75, 3, 3),
    (6.4, 7.3, 4.5, 6.1, 1, 2),
    (1.25, 2.05, 6.35, 8.7, 1, 2, 0.09),
    (9.25, 14.4, 3.65, 6.15, 4, 4, -0.9),
    (17.0, 18.2, 4.75, 6.7, 1, 2),
    (20.55, 21.45, 4.8, 6.7, 1, 2),
    # Glazed doors across the passage, 2.2 m in (2026 Street View).
    (passage[0], passage[1], 0.05, fascia_lo - 0.05, 3, 1, -2.2),
]
for o in openings:
    window(*o)
    mullions(*o[:6], d=o[6] + 0.01 if len(o) > 6 else 0.04)
save("Groeve_Window")

# See-through glass in front of the displays and the shop floor.
shop_glass = [
    (*shop_left, 1, 1),
    (9.25, 14.4, 0.02, 2.7, 4, 2, -1.5),
    (*shop_right, 1, 1),
]
for o in shop_glass:
    x0, x1 = u(o[0]), u(o[1])
    d = o[6] if len(o) > 6 else 0.03
    box((x0 + x1) / 2, (o[2] + o[3]) / 2, d - 0.015, x1 - x0, o[3] - o[2], 0.01, "7d8b91")
    mullions(*o[:6], d=d + 0.01)
save("Groeve_ShopGlass")


def shelves(u0, u1, y0, y1, d, rows, light):
    # Lit shelves with rows of spectacle frames, pale wood backing.
    block(u0, u1, y0, y1, d - 0.04, d, "2b2724")
    for j in range(rows):
        y = y0 + 0.15 + (y1 - y0 - 0.3) * j / max(1, rows - 1)
        block(u0 + 0.05, u1 - 0.05, y - 0.03, y, d, d + 0.22, "d9d2c4")
        light.append((u0 + 0.08, u1 - 0.08, y + 0.2, y + 0.23, d + 0.01, d + 0.04))
        n = int((u1 - u0 - 0.2) / 0.19)
        for k in range(n):
            x = u0 + 0.15 + k * 0.19
            col = ("202226", "6b3a2a", "2c3e55", "8a1f3a", "1c1c1c")[(k + j) % 5]
            block(x, x + 0.15, y + 0.02, y + 0.08, d + 0.1, d + 0.12, col)


def sculpture(x, base, d, h, w):
    # A white cut-out display stand, three soft lobes (estimated shape).
    # oval() takes half sizes.
    oval(u(x), base + h * 0.25, d, w / 2, h * 0.25, 0.04, "f4f3ef")
    oval(u(x + w * 0.35), base + h * 0.58, d, w * 0.45, h * 0.18, 0.04, "f4f3ef")
    oval(u(x - w * 0.3), base + h * 0.86, d, w * 0.35, h * 0.12, 0.04, "f4f3ef")


light = []
for h0, h1, v0, v1 in (shop_left, shop_right):
    back = -niche + 0.05
    # Floor, a lit shelf wall at the back and a white stand at the front.
    block(h0, h1, v0, v0 + 0.03, -niche, 0, "8a7f72")
    # Dark lining with a red panel, as in the 2019-2023 photos.
    block(h0 + 0.01, h1 - 0.01, v0, v1, -niche + 0.04, -niche + 0.01, "3a3330")
    block(h1 - 0.9, h1 - 0.05, v0 + 0.3, v1 - 0.05, -niche + 0.06, -niche + 0.04, "a8283c")
    for x in (h0 + 0.005, h1 - 0.005):
        block(x - 0.005, x + 0.005, v0, v1, -niche, -0.05, "3a3330")
    shelves(h0 + 0.1, h0 + (h1 - h0) * 0.55, v0 + 0.25, v1 - 0.1, back, 4, light)
    sculpture(h0 + (h1 - h0) * 0.75, v0 + 0.03, -0.6, v1 - v0 - 0.3, 0.6)
    for k in range(4):
        x = h0 + 0.25 + k * 0.32
        block(x, x + 0.03, v0, v0 + 0.25, -0.35, -0.32, "c9ccce")
        block(x - 0.06, x + 0.09, v0 + 0.25, v0 + 0.29, -0.37, -0.31, "202226")
# The shop floor: shelves left and right, a counter and a display table.
block(centre[0], centre[1], 0.02, 0.04, -room, -1.55, "8a7f72")
block(centre[0] + 0.01, centre[1] - 0.01, 0.04, 2.69, -room + 0.04, -room + 0.01, "3a3330")
shelves(centre[0] + 0.1, centre[0] + 2.4, 0.3, 2.5, -room + 0.05, 5, light)
shelves(centre[1] - 2.4, centre[1] - 0.1, 0.3, 2.5, -room + 0.05, 5, light)
block(11.2, 12.4, 0.04, 1.0, -room + 0.3, -room + 0.9, "f4f3ef")
block(10.2, 11.0, 0.04, 0.85, -2.9, -2.3, "f4f3ef")
for k in range(4):
    block(10.28 + k * 0.18, 10.4 + k * 0.18, 0.86, 0.9, -2.65, -2.6, "202226")
sculpture(13.6, 0.04, -2.6, 2.0, 0.55)
save("Groeve_Display")
for x0, x1, y0, y1, d0, d1 in light:
    block(x0, x1, y0, y1, d0, d1, "ffd96a")
save("Groeve_Led")

for x, y, d, w, h, dd in panes:
    box(x, y, d, w, h, dd, frame)
# Sills and the white side door of the stair column.
for u0, u1, y in ((5.6, 8.2, 0.3), (15.9, 19.1, 0.25), (6.3, 7.4, 4.5), (16.9, 18.3, 4.75)):
    block(u0, u1, y - 0.06, y, 0, 0.1, "d6d3cc")
block(20.6, 21.5, 0.15, 2.4, 0.04, 0.1, frame)
save("Groeve_Frames")

# Lettering on the band. One pink O in the name.
z = 0.142
sign("LOW VISION", u(2.9), 3.17, z, 3.55, 0.4, ink)
sign("OPTIEK", u(6.9), 3.17, z, 2.25, 0.4, ink)
sign("DE GR", u(10.68), 3.17, z, 2.25, 0.46, ink)
sign("O", u(12.12), 3.17, z, 0.5, 0.46, pink)
sign("EVE", u(13.25), 3.17, z, 1.5, 0.46, ink)
sign("LENZEN", u(17.44), 3.17, z, 2.6, 0.4, ink)


def banner(x, y0, y1, word):
    # A black banner hung square to the wall from an arm, with the
    # letters stacked on both faces and two floodlights on the arm.
    d0, d1 = 0.3, 1.05
    block(x - 0.03, x + 0.03, y0, y1, d0, d1, "141518")
    arm = y1 + 0.12
    rod((u(x), arm, 0.0), (u(x), arm, d1 + 0.05), 0.025, zinc)
    for d in (d0 + 0.05, d1 - 0.05):
        rod((u(x), arm, d), (u(x), y1, d), 0.008, zinc)
    step = (y1 - y0 - 0.5) / len(word)
    m = (d0 + d1) / 2
    for side in (-1, 1):
        xs = u(x) + side * 0.032
        for i, ch in enumerate(word):
            sign(ch, xs, y1 - 0.15 - (i + 0.5) * step, m, 0.06 if ch == "I" else 0.38, step * 0.72, "f2f2f0", a=side * pi / 2)
        sign("DE GROEVE", xs, y0 + 0.12, m, 0.5, 0.07, "f2f2f0", a=side * pi / 2)
    for d in (0.35, 0.95):
        box(u(x), arm + 0.12, d, 0.22, 0.14, 0.28, "202226")


banner(7.75, 3.9, 6.6, "OPTIEK")
banner(15.95, 4.1, 6.8, "LENZEN")
save("Groeve_Letters")


# Two grey pots with clipped box balls beside the entrance.
for x in (8.7, 14.95):
    turned(u(x), 0, 0.55, [(0, 0.2), (0.45, 0.26), (0.5, 0.27)], pot, 16)
    turned(u(x), 0.5, 0.55, [(0, 0.12), (0.1, 0.26), (0.28, 0.27), (0.45, 0.2), (0.55, 0.05)], boxwood, 14)
save("Groeve_Pots")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Groeve.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
