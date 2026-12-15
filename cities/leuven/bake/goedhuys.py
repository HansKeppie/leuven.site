"""Recessed gate and lamp over Jan-Pieter Minckelersstraat 73.
blender -b --factory-startup --python cities/leuven/bake/goedhuys.py
"""
from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

brick, dark, iron = "a05740", "343232", "1a1b1b"
stone, base, white = "999a99", "636769", "f1f0e8"
cream, warm, metal = "ede4cf", "f7f0d7", "a7a4a0"

# The survey tile has 6.04 m between the party walls. Preserve the angle of
# the GRB reveals and the 1.38 m setback of the gate relative to the piers.
left, right, centre = -3.01, 3.03, -0.058
front, recess = 0.494, -0.886
box(0.01, 7.916, 0.086, 6.04, 7.841, 0.413, brick)
for x in (-1.52, 1.54):
    for y, h in ((6.037, 2.411), (9.621, 1.968)):
        for side in (-1, 1):
            box(x + side*0.842, y, 0.334, 0.191, h+0.539, 0.106, "574845")
            box(x, y + side*(h/2+0.132), 0.333, 1.502, 0.272, 0.099, "574845")
save("Goedhuys_Brick")

for x in (-1.52, 1.54):
    for y, h in ((6.037, 2.411), (9.621, 1.968)):
        box(x, y, 0.321, 1.521, h, 0.037, "536472")
for k in range(6):
    box(centre + (k-2.5)*0.811, 2.688, recess+0.017, 0.792, 1.061, 0.053, "5e6f73")
save("Goedhuys_Glass")

for x in (-1.52, 1.54):
    for y, h in ((6.037, 2.411), (9.621, 1.968)):
        for side in (-1, 1):
            box(x+side*0.735, y, 0.375, 0.076, h+0.081, 0.06, white)
            box(x, y+side*h/2, 0.376, 1.552, 0.083, 0.061, white)
        box(x, y-h/2-0.084, 0.401, 1.736, 0.087, 0.282, stone)
        if h > 2:
            box(x, y+0.419, 0.375, 1.502, 0.086, 0.061, white)
        box(x, y-0.191, 0.413, 1.499, 0.037, 0.027, white)
for y, d, h, depth, colour in (
    (11.538, 0.331, 0.096, 0.171, white),
    (11.705, 0.367, 0.299, 0.319, "e0dfd6"),
    (11.859, 0.418, 0.134, 0.533, white),
    (11.959, -0.163, 0.094, 1.832, "565a5c"),
):
    box(0.01, y, d, 6.082, h, depth, colour)
# A vacant iron bracket, two offset straps and the dark cable at the join.
box(0, 6.296, 0.339, 0.136, 0.688, 0.124, iron)
for y in (6.087, 6.539):
    box(0, y, 0.891, 0.036, 0.047, 1.164, dark)
rod((0, 6.087, 0.419), (0, 6.537, 1.421), 0.019, dark)


def wire(j, h):
    return (-3.01 + j*0.754, h - 0.081*sin(j*pi/8), 0.403)


for h in (4.146, 4.197):
    for i in range(8):
        rod(wire(i,h), wire(i+1,h), 0.012, iron)
box(2.921, 7.866, 0.349, 0.084, 7.609, 0.109, base)
save("Goedhuys_Joinery")

# Splayed side walls turn into the gate. The lintel carries on behind
# the cream name box, leaving a grey strip visible on both sides.
for side, outer in ((-1, left), (1, right)):
    edge = centre+side*2.636
    inner = centre+side*2.446
    points = [(x,y,z) for y in (-0.158,3.575)
              for x,z in ((outer,front),(edge,front),(inner,recess-0.046),(outer,recess-0.046))]
    add(points, [(0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)], stone)
    x = (edge+outer)/2
    box(x, 0.236, front+0.004, abs(outer-edge)+0.011, 0.762, 0.024, base)
    box(x, 1.64, front+0.024, 0.186, 0.132, 0.036, white)
    if side == 1:
        sign("73", x, 1.64, front+0.047, 0.116, 0.091, dark)
    else:
        for j in range(3):
            box(x, 1.668-j*0.031, front+0.048, 0.123, 0.009, 0.014, base)
box(0.01, 3.751, -0.254, 6.04, 0.581, 1.493, stone)
box(centre, 3.366, -0.271, 5.283, 0.222, 1.425, "696c69")
box(centre, -0.048, -0.191, 5.271, 0.191, 1.586, stone)
for i in range(10):
    box(centre+(i-4.5)*0.515, 0.051, -0.201, 0.012, 0.009, 1.525, base)
for k in range(4):
    box(centre, 0.051, 0.504-k*0.371, 5.242, 0.009, 0.012, base)
save("Goedhuys_Reveal")

# Closed sectional gate. Split the two opaque rows and the glazed row with
# the same six narrow black frames. Both handles lean inwards.
box(centre, 1.643, recess-0.067, 4.986, 3.26, 0.085, dark)
for k in range(6):
    x = centre+(k-2.5)*0.811
    for j in range(2):
        y = 0.603+j*1.044
        box(x, y, recess+0.009, 0.793, 1.027, 0.054, cream)
        box(x, y, recess+0.039, 0.729, 0.965, 0.012, "e6decb" if j else "e3dac6")
        box(x, y-0.472, recess+0.051, 0.729, 0.014, 0.013, white)
for k in range(7):
    box(centre+(k-3)*0.811, 1.652, recess+0.043, 0.059, 3.253, 0.075, dark)
for k in range(4):
    box(centre, 0.079+k*1.044, recess+0.052, 4.972, 0.057, 0.091, iron)
for side in (-1, 1):
    x = centre+side*2.267
    p, q = (x, 0.534, recess+0.118), (x-side*0.108, 0.842, recess+0.118)
    for u,y,d in (p,q):
        rod((u,y,d-0.079),(u,y,d),0.027,iron)
    rod(p,q,0.021,iron)
save("Goedhuys_Gate")

# The right bank has six letterboxes. The opposite reveal carries two.
for side in (-1, 1):
    start = len(vertices)
    count = 3 if side == 1 else 1
    for i in range(count):
        u = (i-(count-1)/2)*0.359
        for y in (1.094, 1.382):
            box(u, y, 0.042, 0.353, 0.281, 0.128, "28282a")
            box(u, y+0.054, 0.116, 0.313, 0.04, 0.026, metal)
            box(u, y+0.021, 0.119, 0.274, 0.009, 0.029, "d79054")
            rod((u+0.108, y-0.068, 0.111), (u+0.108, y-0.068, 0.127), 0.015, metal)
    move(start, centre+side*2.535, 0, -0.214, -side*(pi/2-0.133))
save("Goedhuys_Boxes")

# A shallow curved rain shield above the projecting name box.
box(centre, 3.603, 0.568, 2.949, 0.527, 0.187, base)
box(centre, 3.604, 0.655, 2.883, 0.472, 0.034, warm)
for k in range(16):
    points = []
    for j in (k,k+1):
        a = (j-8)*pi/38
        for d in (0.445, 1.056):
            points.append((centre+1.995*sin(a), 2.284+1.774*cos(a), d))
    add(points, [(0,1,3,2)], "303236")
    rod(points[1], points[3], 0.023, iron)
for side in (-1, 1):
    rod((centre + side*0.893, 3.858, 0.487), (centre+side*0.893, 3.868, 1.029), 0.021, iron)
    rod((centre + side*0.069, 3.968, 1.026), (centre+side*0.069, 3.893, 1.021), 0.051, dark)
    rod((centre + side*0.069, 3.893, 1.021), (centre+side*0.069, 3.886, 1.021), 0.044, warm)
box(centre, 4.024, 0.707, 0.106, 0.123, 0.799, iron)
save("Goedhuys_Hood")

# The fifth letter is a ladder, taller than the adjacent lettering.
x = centre+0.123
sign("GOED", centre-0.478, 3.603, 0.679, 0.889, 0.297, iron)
sign("UYS", centre+0.589, 3.603, 0.679, 0.656, 0.297, iron)
for side in (-1,1):
    box(x+side*0.073, 3.602, 0.681, 0.028, 0.38, 0.017, iron)
for k in range(5):
    box(x, 3.477+0.063*k, 0.681, 0.146, 0.018, 0.014, iron)
save("Goedhuys_Letters")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Goedhuys.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
