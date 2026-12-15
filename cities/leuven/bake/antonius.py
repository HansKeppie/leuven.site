"""Former assembly hall of the Sint-Antoniusschool, Redingenstraat 4.
blender -b --factory-startup --python cities/leuven/bake/antonius.py
"""
from math import atan, cos, sin, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, join, right, door = -12.88, -1.39, 4.45, 1.43
centre = (left+join)/2
brick, shadow, grout = "914938", "643123", "603c2e"
stone, light, edge = "cab892", "dfcda9", "8f8067"
iron, zinc, glass = "413733", "b2b1ad", "1f262c"
red, dark = "c97646", "25251f"


def strip(a, b, y, z, h, depth, colour):
    box((a+b)/2, y, z, b-a, h, depth, colour)


def band(x, y, z, inner, outer, depth, colour, start=0, end=pi, n=24):
    points, faces = [], []
    for i in range(n+1):
        a = start+(end-start)*i/n
        for r, d in ((inner, z), (outer, z), (outer, z+depth), (inner, z+depth)):
            points.append((x+r*cos(a), y+r*sin(a), d))
    faces.extend([(3, 2, 1, 0), (4*n, 4*n+1, 4*n+2, 4*n+3)])
    for k in range(0, 4*n, 4):
        for j in range(4):
            i = k+(j+1) % 4
            faces.append((k+j, i, i+4, k+j+4))
    add(points, faces, colour)


# The hall runs perpendicular to the street. The low entrance beside it
# has a separate roof parallel to the street and an oblique party wall.
strip(left, join, 2.891, -0.035, 6.937, 0.248, brick)
strip(join, right, 1.812, -0.064, 4.214, 0.218, "994e39")
for x, side in ((left, -1), (join, 1)):
    start = len(vertices)
    box(0.004*side, 2.9, -6.219, 0.145, 6.952, 12.594, brick)
    move(start, x, 0, 0, atan(0.013))
strip(-1.54, 3.8, 1.846, -11.082, 4.242, 0.106, shadow)
# Lowering the wing reveals its party wall. Close the newly visible
# triangle exactly under the two slopes of the adjoining tiled roof.
party = [(4.428, 8.659, -0.028), (4.163, 10.161, -4.37), (3.905, 8.534, -9.1)]
add(party+[(x, 3.786, z) for x, y, z in party], [(0, 1, 4, 3), (1, 2, 5, 4)], "834938")
# Where the gable meets the eaves, one full brick riser masks the
# sloping tiles behind it. The top block straddles the ridge.
width = (join-left)/19
for i in range(-9, 10):
    top = 7.013+(9-abs(i))*0.615
    box(centre+i*width, (6.242+top)/2, -0.048, width, top-6.242, 0.274, brick)
save("Antonius_Brick")

# The long slopes meet the original city ridge beyond the short wing.
# The shared edge falls from 34.19 m to the 28.69 m eaves.
front = [(left-0.177, 6.334, -0.097), (centre, 11.946, -0.097), (join+0.173, 6.334, -0.097)]
rear = [(left-0.305, 6.258, -12.471), (centre-0.178, 11.79, -12.471),
        (join-0.124, 6.258, -12.471)]
add(front+rear, [(0, 1, 4, 3), (1, 2, 5, 4)], red)
# Side eaves follow the footprint, keeping the adjoining house clear.
wing = [(-1.431, 3.912, 0.327), (right+0.013, 3.912, 0.327),
        (4.124, 6.942, -5.534), (-1.463, 6.942, -5.534),
        (3.794, 3.908, -11.152), (-1.533, 3.908, -11.152)]
add(wing, [(0, 1, 2, 3), (3, 2, 4, 5)], "a85a40")
save("Antonius_Tile")

for i in range(-9, 10):
    top = 7.013+(9-abs(i))*0.615
    box(centre+i*width, top+0.036, -0.046, width+0.055, 0.072, 0.413, "70665c")
    if i:
        x = centre+i*width+(1 if i>0 else -1)*(width/2-0.026)
        box(x, top-0.296, -0.136, 0.077, 0.602, 0.097, stone)
for i in (0, 2):
    rod(front[i], rear[i], 0.09, zinc)
rod(front[1], rear[1], 0.098, red)
rod(wing[2], wing[3], 0.083, red)
strip(join, right, 3.798, 0.137, 0.191, 0.359, "d2d0c3")
strip(join, right, 3.904, 0.308, 0.056, 0.112, "656469")
strip(join-0.109, 3.78, 3.816, -11.103, 0.186, 0.166, "ada898")
# The limestone plinth drops with the pavement towards the CAW entrance.
for row in range(2):
    start = len(vertices)
    for i in range(23):
        x = left+0.379+0.752*i
        box(x, -0.116+row*0.252, 0.104, 0.747, 0.245, 0.049, stone)
    for i in range(start, len(vertices)):
        x, y, z = vertices[i]
        vertices[i] = (x, y, z+x*0.023)
start = len(vertices)
box(-0.078, -0.343, -6.158, 0.066, 0.677, 12.381, stone)
move(start, left, 0, 0, atan(0.013))
save("Antonius_Caps")

# Three cross windows, two mullioned attic windows, a small top light.
lower = [(centre+i*3.278, 1.972, 1.677, 3.203) for i in (-1, 0, 1)]
upper = [(centre+i*2.176, 6.321, 1.413, 1.539) for i in (-1, 1)]
windows = lower+upper+[(centre, 9.297, 0.671, 1.176)]
for x, y, w, h in windows:
    box(x, y+h/2, 0.111, w, h, 0.032, glass if y < 5 else "52514f")
save("Antonius_Glass")

for x, y, w, h in windows:
    for side in (-1, 1):
        u = x+side*(w+0.124)/2
        box(u, y+h/2, 0.151, 0.14, h, 0.156, stone)
        for t in ((0.0, 0.38, 0.72, 1) if h > 2 else (0, 1)):
            box(u+0.051*side, y+h*t, 0.173, 0.237, 0.168, 0.154, light)
        box(x, y+h*(side+1)/2, 0.158, w+0.151, 0.119, 0.157, stone)
    box(x, y-0.075, 0.203, w+0.365, 0.062, 0.179, "b5a488")
    if w > 1:
        box(x, y+h/2, 0.159, 0.092, h, 0.144, light)
        for side in (-1, 1):
            box(x+w*side*0.25, y+h/2, 0.147, 0.021, h, 0.039, iron)
    if h > 2:
        box(x, y+0.72*h, 0.165, w+0.23, 0.129, 0.153, light)
    rows = 7 if h > 2 else 4
    for i in range(1, rows):
        box(x, y+i*h/rows, 0.142, w, 0.018, 0.021, iron)
    for i in range(round(w/0.098)):
        box(x-w/2+0.051+i*0.098, y+h+0.178, 0.095, 0.091, 0.179, 0.016, "854130")
# The small arched recess between the attic windows.
box(centre, 7.489, 0.113, 0.526, 0.621, 0.031, shadow)
band(centre, 7.8, 0.104, 0.001, 0.264, 0.025, shadow)
band(centre, 7.8, 0.117, 0.259, 0.357, 0.111, stone)
for side in (-1, 1):
    box(centre+0.308*side, 7.491, 0.162, 0.097, 0.623, 0.13, stone)
box(centre, 7.123, 0.197, 0.934, 0.105, 0.242, "776c5a")
save("Antonius_Windows")

# The closed wooden door follows the soffit of the arch. The sign above
# it in the 2023 panorama is absent from both May 2026 views.
spring, radius = 2.318, 0.561
box(door, 1.197, 0.049, 1.162, 2.275, 0.049, dark)
band(door, spring, 0.052, 0.001, radius, 0.024, dark)
for k in range(14):
    u = (k-6.5)*radius/7
    top = spring+(radius**2-u*u)**0.5
    box(door+u, (top+0.172)/2, 0.087, radius/7-0.003, top-0.172, 0.026,
        ("976341", "a46b43", "9c6640")[k % 3])
for side in (-1, 1):
    for i in range(6):
        w = 0.167 if i % 2 else 0.234
        box(door+side*(radius+w/2), 0.307+i*0.363, 0.092, w, 0.361, 0.187, stone if i % 2 else light)
    box(door+side*0.683, spring, 0.146, 0.283, 0.148, 0.201, light)
    box(door+side*0.59, 1.21, 0.186, 0.061, 2.111, 0.062, edge)
for i in range(13):
    band(door, spring, 0.061, radius, 0.734, 0.132, stone if i % 2 else light,
         pi*i/13+0.002, pi*(i+1)/13-0.002, 3)
band(door, spring, 0.112, 0.718, 0.794, 0.142, edge)
band(door, spring, 0.217, 0.738, 0.782, 0.052, light)
band(door, spring, 0.193, 0.628, 0.838, 0.079, light, pi/2-0.096, pi/2+0.096, 4)
box(door, 0.083, 0.181, 1.314, 0.178, 0.321, "77736b")
for i in range(3):
    box(door+0.405, 1.023+0.067*i, 0.119, 0.042, 0.054, 0.045, iron)
rod((door+0.411, 1.156, 0.172), (door+0.276, 1.156, 0.172), 0.017, "b09161")
box(door+0.922, 1.914, 0.07, 0.134, 0.154, 0.037, light)
sign("4", door+0.922, 1.914, 0.095, 0.077, 0.105, iron)
box(door, 3.125, 0.103, 0.111, 0.078, 0.11, "cac6b1")
save("Antonius_Arch")

# The cable bends down beside the commemorative plate. Small street
# fittings leave a clear line around the cabinet and up to the threshold.
rod((left+0.42, -0.224, 0.124), (left+0.42, 5.366, 0.124), 0.019, iron)
rod((left+0.42, 5.366, 0.124), (left+0.603, 5.633, 0.124), 0.019, iron)
rod((left+0.603, 5.633, 0.124), (join, 5.633, 0.124), 0.019, iron)
box(left+0.825, 2.146, 0.153, 0.724, 0.513, 0.053, "d7d4be")
for i in range(6):
    box(left+0.601+i*0.091, 2.167, 0.184, 0.047, 0.101+(i % 3)*0.051, 0.011, "979686")
box(left+0.825, 1.998, 0.184, 0.454, 0.023, 0.011, "817e71")
box(centre-1.42, 2.029, 0.136, 0.613, 0.4, 0.046, "b0904e")
for j in range(4):
    box(centre-1.42, 2.107-j*0.045, 0.164, 0.451, 0.013, 0.006, "886a3e")
box(-2.024, 1.891, 0.107, 0.149, 0.194, 0.043, "d9bc53")
box(-2.443, 0.408, 0.247, 0.891, 1.127, 0.32, "bdb8ae")
box(-2.443, 0.963, 0.239, 0.91, 0.045, 0.391, "e3dfd8")
for side in (-1, 1):
    x = -2.443+side*0.216
    box(x, 0.456, 0.414, 0.422, 0.957, 0.027, "d1cfc7")
    box(x-side*0.166, 0.589, 0.436, 0.024, 0.071, 0.024, iron)
save("Antonius_Plates")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Antonius.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
