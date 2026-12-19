"""Bakkerij Vleugels, Mechelsesteenweg 543 in Herent.

blender -b --factory-startup --python cities/leuven/bake/vleugels_herent.py

Metres in the frame of the street wall: X from the north-west corner
(X = -6.2) to the south-east gable (X = 6.2), D out towards the road,
Y up from the pavement. The building follows the Mapillary sequences
of September 2022 and November 2023, when it was still a shoe shop.
The bakery opened on 10 October 2026. Its sign and window lettering
are estimates after the white lowercase lettering in the bakery's
own photographs. Heights and the roof pitch are estimates.
"""

import sys
from math import atan2
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, save, sign

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(543)

wall, reveal, cap, zinc = "5a605d", "d8ccb6", "4a3b31", "6e7276"
tile, glass, ink, white = "9c4c36", "2a3036", "141516", "f4f1ea"
oak, crust, pale, dark = "a87b4f", "c58a45", "e3c08a", "7d4c25"
L, R, D = -6.2, 6.2, 8.78
front_top, eave, ridge, back_eave = 4.3, 6.1, 9.1, 5.3
shelf = (-5.55, -3.25, 0.65, 3.0)
tall = (-2.35, -0.55, 1.25)
door = -0.55


def block(u0, u1, y0, y1, d0, d1, c):
    box((u0 + u1) / 2, (y0 + y1) / 2, (d0 + d1) / 2, u1 - u0, y1 - y0, d0 - d1, c)


# Front wall in pieces around the display window and three tall openings.
x0, x1, y0, y1 = shelf
block(L, x0, 0, front_top, -0.35, 0, wall)
block(x0, x1, 0, y0, -0.35, 0, wall)
block(x0, x1, y1, front_top, -0.35, 0, wall)
edge = x1
for c in tall:
    block(edge, c - 0.65, 0, front_top, -0.35, 0, wall)
    block(c - 0.65, c + 0.65, 3.1, front_top, -0.35, 0, wall)
    edge = c + 0.65
block(edge, R, 0, front_top, -0.35, 0, wall)
# Side and back walls up to the eaves, and the gable ends.
block(L, R, 0, back_eave, -D, -D + 0.3, wall)
block(L, R, front_top, eave, -1.9, -1.6, wall)
for x in (L, R):
    add([(x, 0, 0), (x, front_top, 0), (x, eave, -1.6), (x, ridge, -5.2), (x, back_eave, -D), (x, 0, -D)],
        [(5, 4, 3, 2, 1, 0)], wall)
save("VleugelsHerent_Render")

# Brown cap over the shopfront, then a short zinc slope up to the tiles.
block(L - 0.05, R + 0.05, front_top - 0.25, front_top + 0.12, -0.4, 0.18, cap)
add([(L - 0.05, front_top + 0.12, 0.05), (R + 0.05, front_top + 0.12, 0.05),
     (R + 0.05, eave + 0.05, -1.65), (L - 0.05, eave + 0.05, -1.65)], [(0, 1, 2, 3)], zinc)
save("VleugelsHerent_Zinc")

add([(L - 0.3, eave - 0.1, -1.45), (R + 0.3, eave - 0.1, -1.45), (R + 0.3, ridge + 0.05, -5.2), (L - 0.3, ridge + 0.05, -5.2),
     (L - 0.3, back_eave - 0.2, -D - 0.35), (R + 0.3, back_eave - 0.2, -D - 0.35)],
    [(0, 1, 2, 3), (3, 2, 5, 4)], tile)
save("VleugelsHerent_Tile")
block(L - 0.35, R + 0.35, ridge - 0.02, ridge + 0.14, -5.32, -5.08, "7e3b2a")
# A round steel flue behind the ridge.
oval(1.9, ridge + 0.4, -6.2, 0.32, 1.2, 0.32, "c9cccd")
save("VleugelsHerent_Ridge")

# Pale reveals around the tall openings, as on the 2022 photographs.
for c in tall:
    block(c - 0.78, c - 0.62, 0, 3.22, -0.35, 0.16, reveal)
    block(c + 0.62, c + 0.78, 0, 3.22, -0.35, 0.16, reveal)
    block(c - 0.78, c + 0.78, 3.1, 3.24, -0.35, 0.16, reveal)
block(x0 - 0.12, x1 + 0.12, y0 - 0.12, y0, -0.35, 0.14, reveal)
block(x0 - 0.12, x1 + 0.12, y1, y1 + 0.12, -0.35, 0.14, reveal)
block(x0 - 0.12, x0, y0, y1, -0.35, 0.14, reveal)
block(x1, x1 + 0.12, y0, y1, -0.35, 0.14, reveal)
save("VleugelsHerent_Frames")

# Recessed glass in the tall openings. The middle one is the door.
for c in tall:
    block(c - 0.62, c + 0.62, 0.02, 3.1, -0.3, -0.28, glass)
block(door - 0.06, door + 0.06, 0.02, 2.4, -0.27, -0.25, "1d1f22")
block(door - 0.62, door + 0.62, 2.35, 2.43, -0.27, -0.25, "1d1f22")
save("VleugelsHerent_Window")

# Display behind the large window: a warm wooden rack with loaves.
block(x0, x1, y0, y1, -0.9, -0.85, oak)
block(x0, x0 + 0.06, y0, y1, -0.85, -0.3, oak)
block(x1 - 0.06, x1, y0, y1, -0.85, -0.3, oak)
for k, y in enumerate((0.95, 1.55, 2.15)):
    block(x0, x1, y - 0.03, y, -0.85, -0.38, "8d6640")
    u = x0 + 0.2
    while u < x1 - 0.2:
        w = rng.uniform(0.16, 0.26)
        col = (crust, pale, dark)[rng.randrange(3)]
        oval(u + w / 2, y + 0.05, -0.6 + rng.uniform(-0.08, 0.08), w / 2, 0.07, 0.09, col, 10)
        u += w + 0.05
block(x0, x1, y0, y0 + 0.3, -0.85, -0.3, "6b4a2d")
save("VleugelsHerent_Display")

# Glass in front of the display.
block(x0, x1, y0, y1, -0.25, -0.24, "7d8b91")
save("VleugelsHerent_ShopGlass")

# Window lettering in white, after the bakery's own photographs.
sign("vleugels", (x0 + x1) / 2, 2.6, -0.235, 1.9, 0.42, white)
sign("ambachtelijke bakkerij", (x0 + x1) / 2, 2.2, -0.235, 1.6, 0.12, white)
sign("vleugels", (x0 + x1) / 2 + 0.4, front_top - 0.07, 0.19, 2.8, 0.34, white)
# A projecting sign at the south-east end of the fascia.
block(5.0, 5.06, 2.55, 3.75, 0.2, 1.0, ink)
sign("vleugels", 4.99, 3.15, 0.6, 0.7, 0.16, white, a=-1.5708)
sign("vleugels", 5.07, 3.15, 0.6, 0.7, 0.16, white, a=1.5708)
save("VleugelsHerent_Letters")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/VleugelsHerent.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
