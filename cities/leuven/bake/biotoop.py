"""Biotoop and the entrance to De Dijlemolens, Zwartzustersstraat 16.
blender -b --factory-startup --python cities/leuven/bake/biotoop.py
"""
from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right, jamb, pier = -16.28, 5.49, -13.78, -5.85
clay, plaster, limestone = "a05740", "c6b59e", "97918a"
stone, sill, chocolate = "827e79", "625e58", "382a27"
ivory, glass, dark = "e9e7da", "243138", "242525"


def span(a, b, low, high, z, depth, colour):
    box((a+b)/2, (low+high)/2, z, b-a, high-low, depth, colour)


# On the saw-tooth footprint only this 21.77 m run is parallel to the street.
# Keep the brick piers and the concrete band behind the basement lights.
for a, b in ((left, jamb), (pier, right)):
    span(a, b, -0.24, 4.07, 0.045, 0.164, clay)
for x in (jamb-0.09, pier+0.09):
    box(x, 1.8, -2.94, 0.184, 3.78, 6.01, "783c30")
save("Biotoop_Brick")

bays = [-3.36, 0.015, 3.39]
span(left, jamb, -0.25, 1.42, 0.112, 0.116, stone)
span(pier, right, -0.25, 0.62, 0.112, 0.116, stone)
span(-5.07, 4.92, -0.31, 1.115, 0.208, 0.174, stone)
span(-5.13, 4.96, 1.115, 1.217, 0.243, 0.284, limestone)
for x in bays:
    for side in (-1, 1):
        box(x+side*1.126, 0.521, 0.321, 0.121, 1.184, 0.112, stone)
    box(x, 1.43, 0.166, 2.371, 0.097, 0.181, sill)
for x in (jamb-0.18, pier+0.18):
    box(x, 1.013, 0.007, 0.386, 2.306, 0.322, limestone)
    turned(x, 0, 0.215, [(-0.15, 0.185), (0.13, 0.185), (0.189, 0.143),
                         (0.613, 0.106), (0.65, 0.079)], "aaa49d")
# The two-panel lintel and the belt at the bottom of the rendered apartments.
span(jamb-0.305, pier+0.31, 3.637, 4.064, 0.004, 0.332, ivory)
span(left, right, 4.01, 4.135, 0.013, 0.362, ivory)
span(left, right, 4.135, 4.235, 0.076, 0.403, limestone)
save("Biotoop_Stone")

# Flat render with panel joints. The three square openings over the passage
# replace the usual row of paired panes on the first floor.
span(left, right, 4.226, 16.429, 0.074, 0.182, plaster)
span(left, right, 16.425, 16.48, 0.032, 0.416, "776f65")
for x in [-12.37, -6.21, -2.88, 0.49, 3.86]:
    box(x, 10.317, 0.166, 0.014, 12.211, 0.011, "af9d88")
for y in [7.23, 10.23, 13.23]:
    box(-5.395, y, 0.166, 21.769, 0.016, 0.011, "a89886")
save("Biotoop_Render")

windows = []
for i in range(4):
    y = 5.641+3*i
    for x in (-15.46, -13.81, -6.97, -5.12, -3.64, -1.72, -0.26, 1.69, 3.11, 4.71):
        windows.append((x, y, 0.837, 1.594, 0.191, 1))
    if i == 0:
        for x in (-11.134, -10.082, -9.03):
            windows.append((x, y+0.267, 0.5, 0.499, 0.191, 1))
    else:
        windows.append((-10.082, y, 2.882, 1.594, 0.191, 3))
for x in bays:
    windows.append((x, 2.643, 2.219, 2.331, 0.153, 3))
    for k in (-1, 0, 1):
        windows.append((x+k*0.71, 0.573, 0.627, 0.796, 0.317, 1))
for x, y, w, h, z, count in windows:
    box(x, y, z, w, h, 0.044, glass if y > 3 or x == bays[1] else "445962")
save("Biotoop_Glass")

for x, y, w, h, z, count in windows:
    frame = chocolate if y > 1 else dark
    for side in (-1, 1):
        box(x, y+side*h/2, z+0.031, w+0.071, 0.059, 0.111, frame)
        box(x+side*w/2, y, z+0.031, 0.071, h, 0.111, frame)
    if y > 4:
        box(x, y-h/2-0.043, z+0.035, w+0.115, 0.038, 0.158, sill)
    for k in range(1, count):
        box(x-w/2+w*k/count, y, z+0.042, 0.062, h, 0.068, frame)
    if 1.2 < y < 4:
        box(x, y+0.703, z+0.032, w, 0.075, 0.097, frame)
# Service opening by the water and its heavy stone sill.
box(-15.021, 1.901, 0.159, 1.074, 3.474, 0.102, dark)
for k in range(8):
    box(-15.461+k*0.126, 1.907, 0.211, 0.118, 3.362, 0.022, "5e5346")
box(-15.021, 0.173, 0.202, 1.181, 0.182, 0.308, stone)
save("Biotoop_Frame")

# The six risers turn through a quarter circle. The top landing comes
# up level with the plinth under the shop windows, not the street.
step = pier-0.007


def fan(inner, outer, low, high, colour):
    points = []
    for k in range(25):
        a = k*pi/48
        for radius, y in ((inner, low), (outer, low), (outer, high), (inner, high)):
            points.append((step-radius*cos(a), y, -2.312+radius*sin(a)))
    faces = [(0, 1, 2, 3), (96, 99, 98, 97)]
    for k in range(0, 96, 4):
        for j in range(4):
            i = k+(j+1) % 4
            faces.append((k+j, k+j+4, i+4, i))
    add(points, faces, colour)


for i in range(6):
    r, y = 2.44-0.331*i, 0.258+0.18*i
    fan(r-0.331, r, y-0.201, y-0.043, "716e67")
    fan(r-0.331, r+0.028, y-0.043, y, "99968c")
fan(0.001, 0.454, 0.994, 1.158, "87847d")
box(-7.12, 0.493, -4.203, 2.541, 1.33, 3.802, "746f65")
box(-8.366, 0.757, -4.008, 0.356, 1.714, 4.231, "4c4a44")
for i in range(6):
    for j in range(6):
        box(-8.366, 0.234+i*0.244, -2.215-j*0.667, 0.406, 0.226, 0.644,
            "73716a" if (i+j) % 3 else "88847a")
box(-8.366, 1.614, -4.079, 0.442, 0.107, 4.424, "aaa59d")
save("Biotoop_Steps")

# The covered entrance is scenery. Recede to a dark courtyard wall
# behind the stair, leaving the full street side of the arch open.
span(jamb, pier, 3.633, 3.87, -3.008, 6.117, "736f67")
span(jamb, pier, -0.15, 0.108, -3.097, 6.11, "575651")
span(jamb, pier, 0, 3.714, -6.063, 0.147, "363837")
for x in (-12.917, -11.643, -10.369, -9.095, -7.821):
    box(x, 2.186, -5.951, 1.164, 1.897, 0.114, "191e20")
    box(x, 2.235, -5.886, 0.052, 1.969, 0.031, "4a4741")
for x in (-12.69, -8.201):
    for z in (-1.166, -4.237):
        turned(x, 3.583, z, [(0, 0.092), (0.024, 0.137), (0.069, 0.136)], "45433e")
        turned(x, 3.538, z, [(0, 0.052), (0.051, 0.088)], "fff1c0")
for z in (-1.366, -3.201, -5.138):
    box(-13.595, 1.833, z, 0.408, 3.653, 0.385, "9e9282")
for y in (0.58, 0.891):
    rod((-13.107, y, -1.279), (-13.107, y, -5.879), 0.023, "514f4b")
for z in (-1.285, -3.597, -5.851):
    rod((-13.107, 0.04, z), (-13.107, 0.913, z), 0.023, "4e4c47")
save("Biotoop_Passage")

# Turn the glass door into the passage. Show the frame and long pull
# against a shaded pane, avoiding a bright sky reflection under the roof.
start = len(vertices)
box(0, 2.34, 0, 2.216, 2.397, 0.127, "1e2b28")
for x in (-1.1, -0.54, 0.594, 1.1):
    box(x, 2.346, 0.082, 0.077, 2.386, 0.066, "755641")
for y in (1.219, 3.217, 3.516):
    box(0, y, 0.084, 2.282, 0.083, 0.067, "775942")
box(-0.233, 2.603, 0.098, 0.327, 0.447, 0.019, "c1bca6")
for y in (1.931, 2.319):
    rod((0.473, y, 0.106), (0.473, y, 0.204), 0.015, "a39b85")
rod((0.473, 1.896, 0.204), (0.473, 2.354, 0.204), 0.015, "d3cbad")
box(0, 1.169, 0.368, 1.132, 0.019, 0.517, "35342f")
move(start, -5.976, 0, -3.37, -pi/2)
save("Biotoop_Door")

# Two produce strips, a notice on the middle pane and the small green
# shop board to the right of the shared entrance. Omit unverified hours.
for i, x in enumerate((-1.668, 1.714)):
    box(x, 2.516, 0.142, 1.069, 0.348, 0.026, "d6c6a9")
    for k, colour in enumerate(("5d6939", "8f5339", "769342", "993d28", "89412d", "c79247")):
        oval(x-0.383+k*0.114, 2.488+(k % 3)*0.041, 0.166, 0.109, 0.086,
             0.009, colour if i else ("7e4640", "965758", "c3ad94")[k % 3])
for k in range(2):
    box(-0.83+0.843*k, 1.974+k*0.178, 0.201, 0.284, 0.384, 0.012, "dedad0")
    for j in range(4):
        box(-0.83+0.843*k, 2.109+k*0.178-j*0.051, 0.213, 0.214, 0.008, 0.005, "857468")
box(-5.177, 2.572, 0.158, 1.092, 0.523, 0.045, "88a93b")
box(-5.512, 2.609, 0.188, 0.272, 0.197, 0.022, "f3efd8")
sign("bio", -5.512, 2.638, 0.207, 0.216, 0.091, "78963d")
sign("BIOTOOP", -5.028, 2.735, 0.193, 0.605, 0.103, "fff6da")
for j, width in enumerate((0.525, 0.454, 0.511, 0.358)):
    box(-5.315+width/2, 2.626-0.045*j, 0.19, width, 0.007, 0.01, "bfc78b")
box(-5.689, 1.846, 0.187, 0.177, 0.115, 0.046, ivory)
sign("16", -5.689, 1.846, 0.216, 0.121, 0.088, "313435")
start = len(vertices)
sign("De Dijlemolens", -8.643, 3.849, 0.192, 3.139, 0.274, "494139")
for j in range(start, len(vertices)):
    x, y, z = vertices[j]
    vertices[j] = (x+(z-3.849)*0.352, y, z)
save("Biotoop_Letters")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Biotoop.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
