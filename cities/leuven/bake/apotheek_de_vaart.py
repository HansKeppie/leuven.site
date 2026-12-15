"""Havenkant 30, the brick row and its open carriage gate.
blender -b --factory-startup --python cities/leuven/bake/apotheek_de_vaart.py
"""
from math import cos, sin, pi, ceil
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right, door = -20.76, 4.43, 2.28
mid, span = (left + right) / 2, right - left
bays = [-19.45 + 2.1 * i for i in range(10)] + [door]
dormers = [bays[i] + 0.15 for i in (1, 2, 4, 6, 8, 9)]
brick, lime, white, stone = "a65743", "e5dfce", "f7f6f0", "b3b0a9"
blue, steel, lead, iron = "909497", "acaeae", "666463", "272728"

# Use the full length of the existing tile wall and its west return.
box(mid, 8.04, 0.43, span, 8.29, 1.31, brick)
for a, b in ((left, door - 1.45), (door + 1.45, right)):
    box((a+b)/2, 1.897, 0.43, b-a, 4.011, 1.31, brick)
for x in (left + 0.052, right - 0.052):
    box(x, 6, -2.54, 0.104, 12.31, 5.19, brick)
    add([(x, y, d) for y, d in ((12, 1.1), (12, -6.91), (17.52, -2.97))], [(0, 1, 2)], brick)
box(mid, 12.6, -5.14, span, 3.56, 0.118, brick)
save("Vaart_Brick")

# The original lidar ridge is at 36.19 m. Carry the pitched back slope
# through the join with the lower roof behind the five-metre return.
points = [(x, y, d) for x in (left - 0.065, right + 0.065)
          for y, d in ((12.075, 1.531), (17.54, -2.97), (12.715, -6.98))]
add(points, [(0, 3, 4, 1), (1, 4, 5, 2)], "76483b")
save("Vaart_Tile")

for y, d, h, depth, colour in (
    (11.818, 1.157, 0.108, 0.182, stone), (11.965, 1.194, 0.205, 0.329, white),
    (12.096, 1.22, 0.079, 0.491, lime), (12.159, 1.451, 0.127, 0.194, lead),
    (17.541, -2.974, 0.118, 0.194, "774134"),
):
    box(mid, y, d, span + 0.173, h, depth, colour)
for x in dormers:
    box(x, 13.59, -0.469, 1.309, 2.17, 3.166, lead)
    box(x, 14.695, -0.426, 1.501, 0.125, 3.424, "34363a")
    box(x, 14.623, 1.176, 1.372, 0.083, 0.109, white)
save("Vaart_Roof")

# Pale stone base, corner quoins and the three stepped door sills.
for a, b in ((left, bays[2] - 0.69), (bays[2]+0.69, bays[6]-0.823),
             (bays[6]+0.823, door-1.446), (door+1.446, right)):
    box((a+b)/2, 0.261, 1.1, b-a, 0.877, 0.148, "928f87")
    for row in range(4):
        for j in range(ceil((b-a)/0.671)+1):
            x = a+j*0.671-(row%2)*0.314
            l, r = max(a, x), min(b, x+0.671)
            if r-l > 0.015:
                colour = ("cbc5b7", "c0b9a6", "d5cebc", "bdb7aa")[(j*7 + row*3) % 4]
                box((l+r)/2, row*0.228-0.108, 1.17, r-l-0.012, 0.216, 0.039, colour)
for i in range(43):
    width = 0.219 if i % 2 else 0.137
    box(right - width/2, 0.138+i*0.274, 1.096, width + 0.025, 0.27, 0.082, lime)
    box(right, 0.138+i*0.274, 1.098-width/2, 0.046, 0.267, width, lime)
box(right, 0.276, -2.016, 0.196, 0.829, 6.143, "cbc3ab")
save("Vaart_Limestone")


def opening(x, y, w, h, d, upper=True):
    box(x, y, d, w, h, 0.035, "495564" if upper else "627070")


def frame(x, y, w, h, d):
    for side in (-1, 1):
        box(x + side*w/2, y, d, 0.074, h+0.053, 0.092, white)
        box(x, y + side*h/2, d, w+0.056, 0.069, 0.094, white)
    box(x, y + h*0.152, d+0.005, w, 0.073, 0.084, lime)
    box(x, y - h*0.174, d+0.006, 0.061, h*0.653, 0.088, white)
    box(x, y + h*0.326, d+0.001, 0.029, h*0.348, 0.062, white)


def lights(draw):
    for i, x in enumerate(bays):
        if i not in (2, 6, 10):
            draw(x, 2.224, 1.073, 2.52, 1.128)
        for y in (5.983, 9.537):
            draw(x, y, 1.036, 1.948, 1.119)
    for x in dormers:
        draw(x, 13.619, 0.945, 1.479, 1.185)
    start = len(vertices)
    for x in (1.69, 4.082):
        for y in (5.983, 9.537):
            draw(x, y, 1.039, 1.948, 0.071)
    move(start, right, 0, 1.088, pi/2)


lights(lambda x, y, w, h, d: opening(x, y, w, h, d, y > 3))
opening(door, 1.706, 2.691, 3.28, 0.155)
save("Vaart_Glass")

lights(lambda x, y, w, h, d: frame(x, y, w, h, d+0.046))
for i, x in enumerate(bays):
    if i not in (2, 6, 10):
        for side in (-1, 1):
            box(x + side*0.646, 2.211, 1.176, 0.151, 2.754, 0.149, lime)
        box(x, 3.589, 1.171, 1.441, 0.171, 0.166, lime)
        box(x, 0.841, 1.162, 1.508, 0.141, 0.254, stone)
        for y in (1.545, 2.137):
            box(x, y, 1.178, 1.058, 0.028, 0.056, white)
    for y in (5.983, 9.537):
        box(x, y - 1.069, 1.148, 1.422, 0.145, 0.211, stone)
        # Radial heads above the white upper sashes.
        for j in range(-7, 8):
            box(x + j*0.082, y+1.181-j*j*0.00142, 1.114,
                0.077, 0.184, 0.061, "ae5b43" if j % 3 else "8a4030", -j*0.033)
        if i < 10:
            box(x + 1.02, y+0.953, 1.144, 0.034, 0.72, 0.053, iron)
            box(x + 1.02, y+0.963, 1.16, 0.104, 0.12, 0.077, "474139")

# The shutter and the upper guard rails turn into the lane beside the silos.
start = len(vertices)
box(1.69, 2.224, 0.064, 1.29, 2.633, 0.118, stone)
for j in range(22):
    box(1.69, 1.089+j*0.108, 0.136, 1.152, 0.103, 0.055, "797b7c")
for x in (1.69, 4.082):
    for y in (5.983, 9.537):
        box(x, y-1.073, 0.129, 1.433, 0.159, 0.312, stone)
        for k in range(11):
            box(x-0.58+k*0.116, y-0.523, 0.188, 0.018, 0.907, 0.02, iron)
        for level in (-0.904, -0.076):
            box(x, y+level, 0.186, 1.261, 0.037, 0.036, iron)
move(start, right, 0, 1.088, pi/2)
save("Vaart_Joinery")

# A single leaf with fanlight and a separate solid double door.
for x, w in ((bays[2], 1.128), (bays[6], 1.478)):
    box(x, 1.863, 1.109, w, 3.433, 0.045, white)
    for side in (-1, 1):
        box(x+side*(w/2 + 0.059), 1.763, 1.171, 0.12, 3.752, 0.128, lime)
    box(x, 3.579, 1.175, w+0.259, 0.188, 0.125, lime)
    for j in range(2):
        box(x, 0.18-j*0.095, 1.204+j*0.161, w+0.203, 0.178+j*0.171, 0.263, stone)
    for k in range(12):
        box(x + (k-5.5)*w/12, 1.463, 1.136, 0.008, 2.393, 0.009, "cbc6ba")
    if x == bays[2]:
        box(x, 3.086, 1.145, w-0.085, 0.773, 0.043, "374049")
        for a in range(-2, 3):
            rod((x, 2.717, 1.176), (x + a*0.235, 3.441-abs(a)*0.051, 1.176), 0.017, lime)
    else:
        box(x, 1.872, 1.142, 0.026, 3.214, 0.018, stone)
    rod((x+w*0.277, 1.04, 1.11), (x+w*0.277, 1.04, 1.228), 0.039, lead)

# The door sits behind the open leaves of a carriage gate. Close off
# the space under the arch with a transom and the two folded shutters.
box(door, -0.035, 0.682, 2.972, 0.191, 1.302, stone)
box(door, 0.069, 0.485, 1.752, 0.025, 0.614, "484743")
box(door, 3.447, 0.693, 2.925, 0.192, 1.08, white)
for hand in (-1, 1):
    x = door+hand*1.391
    box(x, 1.72, 0.647, 0.099, 3.364, 1.061, white)
    for k in range(8):
        box(x-hand*0.049, 1.72, 0.202+0.121*k, 0.028, 3.361, 0.008, "ccc9bc")
    box(x+hand*0.139, 1.498, 1.136, 0.228, 3.217, 0.229, stone)
    loft([(x+hand*0.111, 0, 1.262, 0.167, 0.246),
          (x+hand*0.136, 0.784, 1.188, 0.12, 0.116)], blue, 8)
    box(door+hand*0.626, 1.154, 0.193, 0.072, 2.19, 0.098, iron)
    box(door+hand*1.313, 1.706, 0.182, 0.065, 3.321, 0.085, iron)
box(door, 1.148, 0.219, 0.056, 2.176, 0.096, "272c30")
for y in (0.114, 2.281, 3.289):
    box(door, y, 0.185, 2.613, 0.155, 0.111, "242527")
for x in (door-0.371, door+0.371):
    box(x, 1.355, 0.201, 0.229, 0.333, 0.012, lime)
    box(x, 1.42, 0.212, 0.179, 0.073, 0.011, "499684")
    for j in range(4):
        box(x, 1.341-j*0.03, 0.212, 0.149, 0.01, 0.01, "817f72")
# Faint shelving in the outer panels, below the reflective transom.
for hand in (-1, 1):
    for j in range(4):
        y = 0.431+j*0.452
        box(door + hand*0.979, y, 0.186, 0.63, 0.025, 0.013, "787465")
        for i in range(6):
            colour = ("726f60", "666657", "8c7c60", "706456", "646f6a")[(j+i*3)%5]
            h = 0.119+((i-j)%3)*0.055
            box(door+hand*(0.716+i*0.104), y+h/2+0.015, 0.185, 0.086, h, 0.011, colour)
save("Vaart_Gate")
add([(door+x, y, 0.198) for x, y in ((-1.304, 0.113), (1.304, 0.113), (1.304, 2.273), (-1.304, 2.273))],
    [(0, 1, 2, 3)], "7c9aab")
save("Vaart_Screen")

# Profile the low segmental arch and its two stepped stone mouldings.
def shoulder(step, w, h, z):
    a = step*pi/32
    return (door+w*cos(a), 3.095+h*sin(a), z)


for k in range(32):
    for w1, h1, w2, h2, depth, colour in (
        (1.413, 0.512, 1.651, 0.786, 1.21, stone),
        (1.401, 0.482, 1.471, 0.573, 1.269, "dfddd1"),
        (1.614, 0.74, 1.692, 0.825, 1.262, "888787"),
        (1.651, 0.754, 1.729, 0.864, 1.106, brick),
    ):
        add([shoulder(k+j, w, h, z) for z in (1.049, depth) for j in (0, 1)
             for w, h in ((w1, h1), (w2, h2))],
            [(4, 5, 7, 6), (0, 4, 6, 2), (1, 3, 7, 5)], colour)
    # White spandrel behind the stonework.
    add([shoulder(k, 1.458, 0.539, 1.182), shoulder(k+1, 1.458, 0.539, 1.182),
         (door, 3.085, 1.182)], [(0, 1, 2)], white)
box(door, 3.726, 1.245, 0.241, 0.39, 0.145, "9d9e9c")
box(door, 3.941, 1.239, 0.291, 0.064, 0.171, blue)

# Drainpipe and a rounded letterbox with the street number on its lid.
rod((4.039, 0.068, 1.191), (4.039, 11.925, 1.191), 0.058, "4c4140")
for j in range(6):
    rod((4.039, 1.72+j*1.89, 1.191), (4.039, 1.77+j*1.89, 1.191), 0.074, iron)
box(4.205, 1.066, 1.194, 0.342, 0.275, 0.217, steel)
rod((4.029, 1.176, 1.204), (4.381, 1.176, 1.204), 0.117, "bfc2c0", 22)
box(4.205, 1.085, 1.312, 0.296, 0.027, 0.024, iron)
sign("30", 4.205, 1.177, 1.328, 0.126, 0.079, iron)
save("Vaart_Arch")

# The bracket, box and lit faces project across the footway.
x, y, d = 3.939, 4.351, 2.113
box(x, y, 1.187, 0.133, 0.441, 0.201, steel)
box(x, y, 1.405, 0.068, 0.087, 0.52, "29332f")
for w, h in ((0.332, 1.037), (1.037, 0.332)):
    box(x, y, d, 0.151, h, w, "11513f")
    box(x, y, d, 0.169, h-0.032, w-0.032, "101f24")
save("Vaart_Cross")

for side in (-1, 1):
    start = len(vertices)
    for axis in (-1, 1):
        box(0, axis*0.462, 0, 0.249, 0.022, 0.009, "3df381")
        for k in (-1, 1):
            box(k*0.114, axis*0.329, 0, 0.021, 0.28, 0.009, "3df381")
    sign("DE VAART", 0, 0.005, 0.004, 0.895, 0.146, "59ff71")
    move(start, x+side*0.09, y, d, side*pi/2)
save("Vaart_Led")

for i in (5, 7, 8, 9):
    for dx in ((-0.318, 0, 0.318) if i == 5 else (0.263,)):
        size = 0.24 if i == 5 else 0.336
        box(bays[i]+dx, 3.032, 1.227, size, size/3, 0.009, "5be676")
        box(bays[i]+dx, 3.032, 1.229, size/3, size, 0.009, "5be676")
save("Vaart_Decals")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/ApotheekDeVaart.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
