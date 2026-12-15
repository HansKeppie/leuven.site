"""Think Chocolate, Leopold Vanderkelenstraat 43. Metres, street at +Z.
Run blender -b --factory-startup --python cities/leuven/bake/think_chocolate.py
"""
import sys
from math import cos, sin, sqrt, pi
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, sign, oval, save, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

width, eave = 7.45, 8.92
brick, stone, grey, ivory = "aa593f", "d3c4af", "a6a199", "fcf1d9"
brown, dark, iron, gold = "67473e", "332923", "4b5c61", "dba950"
green, ochre, white = "95a74b", "edb846", "fffaf1"
door = -1.753
radius, rise, spring = 1.509, 1.186, 2.682


def arch(cx, gap, z):
    return [(cx - (radius + gap) * cos(i * pi / 32),
             spring + (rise + gap) * sin(i * pi / 32), z) for i in range(33)]


def strip(p, q, colour):
    points = [v for a, b in zip(p, q) for v in (a, b)]
    add(points, [(i, i + 2, i + 3, i + 1) for i in range(0, len(points) - 2, 2)], colour)


# The surveyed wall stops at the tea shop on the left. Both arches and
# the bridge between them belong to number 43.
box(0, eave / 2 - 0.21, 0.009, width, eave + 0.42, 0.143, brick)
for x in (0, -3.496, 3.496):
    box(x, 1.83, 0.213, 0.452, 1.921, 0.336, brick)
save("ThinkChocolate_Brick")

for x in (0, -3.496, 3.496):
    box(x, 0.216, 0.211, 0.459, 1.421, 0.453, grey)
    for y in (1.065, 1.903, spring):
        box(x, y, 0.226, 0.451, 0.314, 0.367, stone)
    for s in (-1, 1):
        box(x + s * 0.187, 1.749, 0.207, 0.126, 2.114, 0.39, stone)
for x in (door, -door):
    strip(arch(x, -0.084, 0.347), arch(x, 0, 0.356), brown)
    strip(arch(x, 0, 0.425), arch(x, 0.212, 0.425), stone)
    strip(arch(x, 0.212, 0.101), arch(x, 0.212, 0.425), grey)
    strip(arch(x, 0, 0.331), arch(x, 0, 0.425), grey)
    box(x, 3.985, 0.416, 0.297, 0.304, 0.107, stone)
    box(x, spring, 0.361, radius * 2, 0.113, 0.127, brown)
    box(x, 3.202, 0.341, 2.538, 0.033, 0.068, brown)
    for i in range(-4, 5):
        u = 0.291 * i
        h = (rise - 0.066) * sqrt(1 - (u / (radius - 0.074)) ** 2)
        box(x + u, spring + h / 2, 0.337, 0.032, h, 0.073, brown)
    for s in (-1, 1):
        box(x + s * (radius - 0.041), 1.683, 0.312, 0.089, 1.997, 0.113, brown)
    box(x, 0.133, 0.081, 3.15, 1.242, 0.136, grey)
box(-door, 0.142, 0.218, 3.066, 1.291, 0.342, grey)
box(-door, 0.682, 0.384, 3.042, 0.129, 0.147, stone)
box(-door, 0.759, 0.341, 3.023, 0.075, 0.049, brown)
box(door, 0.028, 0.297, 3.056, 0.327, 0.479, grey)
box(door, 0.206, 0.264, 0.874, 0.028, 0.292, dark)
box(door, 0.416, 0.156, 0.961, 0.458, 0.119, brown)
box(door, 0.591, 0.23, 0.298, 0.062, 0.019, iron)
for s in (-1, 1):
    box(door + s * 0.473, 1.437, 0.169, 0.103, 2.431, 0.131, brown)
    box(door + s * 0.51, 1.583, 0.297, 0.032, 2.124, 0.327, dark)
    rod((door + 0.366 * s, 1.076, 0.289), (door + 0.366 * s, 1.483, 0.289), 0.016, iron)
box(door, 2.56, 0.236, 1.067, 0.134, 0.29, brown)


def bow(s, y, offset=0):
    # From the doorway recess, around the curved return to the outer pier.
    return [(door + s * (0.496 + (0.97 + offset) * (1 - cos(i * pi / 24))),
             y, 0.186 + (0.301 + offset) * sin(i * pi / 24)) for i in range(13)]


for s in (-1, 1):
    strip(bow(s, 0.149), bow(s, 0.593), grey)
    strip(bow(s, 0.593), bow(s, 0.704), stone)
    strip(bow(s, 0.704), bow(s, 0.807), brown)
    strip(bow(s, 2.55), bow(s, 2.644), brown)
    box(door + s * 1.439, 1.672, 0.426, 0.068, 1.854, 0.166, brown)
    box(door + s * 0.976, 0.76, 0.247, 0.903, 0.029, 0.258, stone)
box(0, 1.812, 0.421, 0.161, 0.115, 0.017, ivory)
sign("43", 0, 1.812, 0.432, 0.096, 0.069, dark)

# Stone foliage and mask above the pier.
box(0, 4.634, 0.109, 0.981, 0.599, 0.113, stone)
box(0, 4.216, 0.108, 0.233, 0.451, 0.116, stone)
for i in range(16):
    a = pi * i / 8
    box(0.274 * cos(a), 4.632 + 0.176 * sin(a), 0.218,
        0.226, 0.093, 0.079, stone if i % 2 else grey, a)
oval(0, 4.654, 0.263, 0.121, 0.162, 0.091, stone, 8)
for s in (-1, 1):
    box(0.05 * s, 4.686, 0.342, 0.055, 0.02, 0.02, "574131", s * 0.112)
oval(0, 4.57, 0.342, 0.055, 0.057, 0.019, grey, 8)

# Two groups of tall metal windows over a continuous sandstone sill.
for x in (-1.077, 1.077):
    box(x, 6.473, 0.161, 1.581, 2.665, 0.076, iron)
    for s in (-1, 1):
        box(x + s * 0.378, 6.462, 0.218, 0.681, 2.537, 0.056, "385571")
        for y in (5.316, 6.429, 7.647):
            box(x + s * 0.918, y, 0.15, 0.253, 0.271, 0.19, stone)
    box(x, 6.911, 0.252, 1.541, 0.089, 0.052, iron)
    box(x, 7.839, 0.176, 1.942, 0.192, 0.197, stone)
box(0, 5.115, 0.158, width, 0.125, 0.271, stone)
box(0, 8.753, 0.169, width, 0.203, 0.269, stone)
box(0, 8.896, 0.249, width, 0.074, 0.379, iron)
save("ThinkChocolate_Frame")

# A partly rolled-up taupe awning shows the arched fanlights behind it.
box(0, 3.931, 0.398, 7.217, 0.102, 0.193, iron)
for s in (-1, 1):
    rod((3.387 * s, 3.851, 0.313), (3.387 * s, 3.693, 0.997), 0.027, iron)
add([(-3.59, 3.947, 0.388), (3.59, 3.947, 0.388),
     (3.59, 3.714, 1.029), (-3.59, 3.714, 1.029)], [(0, 1, 2, 3)], "bcac9a")
box(0, 3.597, 1.018, 7.18, 0.266, 0.057, "857468")
rod((-3.601, 3.738, 1.027), (3.601, 3.738, 1.027), 0.033, grey)
box(door, 4.655, 0.167, 0.183, 0.619, 0.134, grey)
box(door, 4.726, 0.52, 0.055, 0.726, 0.765, ivory)
for y in (4.356, 5.103):
    rod((door, y, 0.098), (door, y, 0.936), 0.029, iron)
save("ThinkChocolate_Awning")

# Shelves, paper-wrapped gifts and small seasonal displays.
for x in (door, -door):
    box(x, 1.439, 0.102, 3.001, 2.393, 0.026, "564339")
    arc = arch(x, -0.022, 0.171)
    strip([(u, spring, z) for u, _, z in arc], arc, "473429")
    for y in (1.176, 1.786, 2.396):
        box(x, y, 0.123, 2.932, 0.023, 0.013, "c1a17f")
        for i in range(-6, 7):
            h = 0.171 + 0.076 * (i % 3)
            a = x + i * 0.205
            box(a, y + h / 2, 0.125, 0.172, h, 0.022,
                ["835748", "6e6857", "917262", "9a7e4f", "745844"][i % 5])
            box(a, y + h, 0.128, 0.183, 0.039, 0.03, "b78c5c")
            box(a, y + h * 0.52, 0.143, 0.112, 0.053, 0.009, "d7c299")
    for i in range(-3, 4):
        u = 0.115 * i
        h = 2.852 + 0.055 * abs(i)
        rod((x, 3.441, 0.235), (x + u, h, 0.241), 0.013, gold, 4)
        oval(x + u, h, 0.252, 0.034, 0.064, 0.026, "fff4cc", 6)


def present(x, y, z, w, h, colour):
    box(x, y + h / 2, z, w, h, 0.085, colour)
    box(x, y + h / 2, z + 0.046, 0.027, h, 0.021, gold)
    box(x, y + h * 0.766, z + 0.046, w, 0.022, 0.012, gold)
    for s in (-1, 1):
        box(x + 0.041 * s, y + h + 0.025, z, 0.113, 0.031, 0.041, ivory, s * 0.464)


for s in (-1, 1):
    x = door + 0.976 * s
    box(x, 1.68, 0.173, 0.908, 1.922, 0.029, "d3bd8f")
    box(x, 0.942, 0.214, 0.142, 0.266, 0.063, white)
    for i in (-1, 0, 1):
        rod((x, 1.047, 0.211), (x + i * 0.211, 2.177 - 0.311 * abs(i), 0.241), 0.011, "474a32", 4)
        for j in range(6):
            sgn = (-1) ** j
            u = x + 0.031 * i * (j + 1) + sgn * 0.063
            h = 1.334 + 0.138 * j - 0.197 * abs(i)
            add([(u + a * 0.101, h + b * 0.063 * sgn, 0.244)
                 for a, b in ((-1, -1), (-0.327, 0.49), (0.25, 0.86), (1, 1),
                              (0.327, -0.49), (-0.25, -0.86))],
                [(0, 1, 2, 3, 4, 5)], "435731" if sgn > 0 else "697634")
            if j == 2:
                oval(u, h, 0.289, 0.039, 0.041, 0.023, ochre, 6)
    present(x - s * 0.203, 0.782, 0.231, 0.213, 0.266, ochre)
    present(x + s * 0.154, 0.782, 0.252, 0.213, 0.157, "9e795c")
box(2.537, 1.216, 0.176, 1.275, 0.84, 0.029, green)
box(2.537, 0.827, 0.225, 1.275, 0.095, 0.161, "bada69")
for i, col in enumerate(("75533c", "a37c60", "81594a", "bf965b", "5a4034", "b08461", "825843")):
    present(0.52 + i * 0.39, 0.893 if i > 3 else 0.79, 0.249, 0.278, 0.172 + (i % 3) * 0.036, col)
save("ThinkChocolate_Counter")

# A pale round window transfer. Lettering is drawn with the Blender font.
def transfer(x, y, z, r):
    ring = [(x + r * cos(i * pi / 24), y + r * sin(i * pi / 24), z) for i in range(48)]
    add(ring, [tuple(range(48))], ivory)
    start = len(vertices)
    sign("Think", x - r * 0.131, y + 0.012, z + 0.006, r * 1.239, r * 0.461, dark)
    for j in range(start, len(vertices)):
        px, py, pz = vertices[j]
        vertices[j] = (px + 0.291 * (pz - y), py, pz)
    for i, letter in enumerate("CHOCOLATE"):
        a = 1.629 - 0.367 * i
        u, h = x + r * 0.824 * cos(a), y + r * 0.824 * sin(a)
        start = len(vertices)
        sign(letter, 0, 0, z + 0.007, r * 0.183, r * 0.196, brown)
        for j in range(start, len(vertices)):
            px, py, pz = vertices[j]
            vertices[j] = (u + px * sin(a) + pz * cos(a), py, h - px * cos(a) + pz * sin(a))


transfer(1.687, 1.967, 0.356, 0.374)
transfer(door, 1.711, 0.201, 0.186)
sign("HANDMADE BELGIAN CHOCOLATES & SWEETS", 0, 3.598, 1.054, 5.974, 0.155, white)
for s in (-1, 1):
    sign("Think", door + s * 0.034, 4.769, 0.53, 0.581, 0.142, dark, s * pi / 2)
    sign("CHOCOLATE", door + s * 0.034, 4.621, 0.53, 0.528, 0.057, brown, s * pi / 2)
save("ThinkChocolate_Letters")

for s in (-1, 1):
    strip(bow(s, 0.793)[::s], bow(s, 2.617)[::s], "6a8795")
for x, w, z in ((door, 0.897, 0.182), (-door, 2.993, 0.324)):
    add([(x - w / 2, 0.576, z), (x + w / 2, 0.576, z), (x + w / 2, spring, z),
         (x - w / 2, spring, z)], [(0, 1, 2, 3)], "6a8795")
    arc = arch(x, -0.076, 0.263)
    strip([(u, spring, d) for u, _, d in arc], arc, "6a8795")
save("ThinkChocolate_Glas")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/ThinkChocolate.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
