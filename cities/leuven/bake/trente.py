"""Trente, Kapucijnenvoer 48 and its Grasmushof entrance.
blender -b --factory-startup --python cities/leuven/bake/trente.py
"""

from math import atan2, pi
from pathlib import Path
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from trente_interior import interior, plan
from blender_mesh import box, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# Local X runs along each wall and Z projects onto its pavement.
# The returns diverge slightly from a square, as in the city mesh.
left, right, eave, door = -4.071, 4.032, 6.784, -4.1
main, back = 9.2, 20.334
brick, graphite, steel, pale = "34383c", "202328", "4f555b", "c4c6c2"
black, brass, pane, frost = "15191d", "d5ae6a", "202935", "9ea7a5"
front = (left, 0.0295, 0.00276)
lane = (left, 0.0295, -pi / 2 - atan2(0.345, 20.331))
north = (right, 0.0072, pi / 2 - atan2(0.577, 18.093))
rng = Random(48)


def place(start, wall):
    x, z, angle = wall
    move(start, x, 0, z, angle)


def strip(a, b, y, z, h, depth, colour):
    box((a + b) / 2, y, z, b - a, h, depth, colour)


def spans(wall, a, b):
    # The jambs and folded leaf leave the same clearance as the walk grid.
    if wall == lane:
        return [(a, door - plan["opening"]), (door + plan["opening"], b)]
    return [(a, b)]


# The charcoal brick continues around the gatehouse corner. Follow the
# Grasmushof wing as far as the existing rear joint.
runs = ((front, -0.084, 8.19), (lane, -back, 0.085), (north, -0.085, main))
for wall, a, b in runs:
    start = len(vertices)
    for lo, hi in spans(wall, a, b):
        strip(lo, hi, eave / 2 - 0.42, 0.018, eave + 0.84, 0.153, brick)
    if wall == lane:
        box(door, (eave + 3.03) / 2, 0.018, 2 * plan["opening"], eave - 3.03, 0.153, brick)
    place(start, wall)
save("Trente_Lime")

# Irregular courses of buff stone turn both corners. Leave the step clear.
for wall, a, b in runs:
    start = len(vertices)
    for lo, hi in spans(wall, a, b):
        strip(lo, hi, -0.052, 0.115, 1.486, 0.073, "635f54")
        strip(lo, hi, 0.69, 0.14, 0.042, 0.111, "87847a")
    for row in range(9):
        x = a
        while x < b:
            w = min(rng.uniform(0.235, 0.536), b - x)
            if b - x - w < 0.189:
                w = b - x
            if wall != lane or abs(x + w * 0.5 - door) > plan["opening"] + w / 2:
                tint = rng.choice(("96866f", "b6a78e", "b1a282", "9c917a", "a0967f", "c0b49a", "928f84"))
                box(x + w / 2, 0.601 - row * 0.163, 0.151, w - 0.009, 0.154, rng.uniform(0.025, 0.047), tint)
            x += w
    place(start, wall)
save("Trente_Base")

# Projecting roof with folded edge and a narrower rear cap. Vertical
# metal seams distinguish the rear extension from the older brickwork.
box(0.036, eave + 0.023, -4.38, 9.423, 0.204, 10.016, graphite)
box(0.036, eave + 0.096, -4.38, 9.451, 0.039, 10.045, steel)
box(0.036, eave - 0.068, -4.38, 9.467, 0.048, 10.058, "686c6c")
box(0.036, eave - 0.137, -4.38, 9.314, 0.102, 9.924, graphite)
for i in range(22):
    x = -4.516 + 0.43 * i
    box(x, eave + 0.042, 0.633, 0.012, 0.096, 0.012, "686c6c")
start = len(vertices)
strip(-back, -main, 5.075, 0.121, 3.377, 0.131, "535a5c")
strip(-back, -main, 3.412, 0.199, 0.108, 0.115, graphite)
strip(-back, -main, 6.76, 0.194, 0.117, 0.226, steel)
for i in range(26):
    box(-main - (back - main) * i / 25, 5.077, 0.197, 0.035, 3.289, 0.048, "353a3e")
for x in (-0.149, -main + 0.102):
    rod((x, 0.014, 0.207), (x, eave - 0.13, 0.207), 0.044, graphite)
    for y in (0.748, 3.366, 6.21):
        box(x, y, 0.209, 0.116, 0.037, 0.114, steel)
place(start, lane)
save("Trente_Metal")

# Tripartite windows on Kapucijnenvoer, a wider upstairs band on the
# side street and a pair of frosted lower panes beside the entrance.
windows = [
    (front, 6.047, 1.402, 2.934, 1.559, 3),
    (front, 6.047, 4.526, 2.934, 1.512, 3),
    (lane, -1.636, 1.402, 2.135, 1.559, 2),
    (lane, -2.591, 4.526, 4.044, 1.512, 5),
]
for wall, x, y, w, h, n in windows:
    start = len(vertices)
    box(x, y + h / 2, 0.134, w + 0.117, h + 0.116, 0.081, black)
    box(x, y - 0.093, 0.223, w + 0.285, 0.108, 0.302, "999b93")
    box(x, y + h + 0.091, 0.186, w + 0.153, 0.082, 0.16, steel)
    for side in (-1, 1):
        box(x, y + (0.5 + 0.5 * side) * h, 0.194, w + 0.064, 0.072, 0.081, graphite)
    for i in range(n + 1):
        box(x + w * (i / n - 0.5), y + h / 2, 0.204, 0.059, h, 0.081, graphite)
    place(start, wall)

start = len(vertices)
for y in (1.934, 5.3):
    box(-7.448, y, 0.134, 1.091, 1.091, 0.064, "727979")
    box(-7.448, y - 0.559, 0.176, 1.142, 0.053, 0.151, steel)
    for i in range(5):
        for j in range(5):
            x = -7.448 + (i - 2) * 0.207
            h = y + (j - 2) * 0.207
            box(x, h, 0.178, 0.195, 0.195, 0.047, "bbc8c6")
            box(x, h, 0.201, 0.157, 0.157, 0.018, rng.choice(("7f9394", "637376", "788889")))
            box(x, h + 0.065, 0.213, 0.103, 0.012, 0.009, "a9b5b4")
place(start, lane)
save("Trente_Frame")

for wall, x, y, w, h, n in windows:
    start = len(vertices)
    if y < 2:
        box(x, y + h * 0.247, 0.169, w, h * 0.494, 0.029, frost)
        box(x, y + h * 0.747, 0.171, w, h * 0.506, 0.028, pane)
    else:
        box(x, y + h / 2, 0.169, w, h, 0.029, pane)
    place(start, wall)
save("Trente_Glass")

# Four compact steps with a narrow sill, dark door and tall sidelight.
start = len(vertices)
for i in range(4):
    depth = 1.047 - i * 0.207
    h = 0.157 * (i + 1)
    box(door, h / 2 - 0.134, depth / 2, 1.33, h + 0.268, depth, "838481")
    box(door, h - 0.025, depth - 0.04, 1.341, 0.051, 0.121, "a7a69d")
for side in (-1, 1):
    box(door + side * 0.65, 1.813, 0.115, 0.076, 2.561, 0.32, black)
box(door - 0.674, 1.823, -0.52, 0.083, 2.386, 1.316, graphite)
box(door, 3.076, 0.183, 1.405, 0.117, 0.208, steel)
box(door + 0.77, 1.827, 0.18, 0.164, 2.378, 0.04, "3e494e")
for i in range(6):
    box(door + 0.702 + i * 0.026, 1.827, 0.202, 0.008, 2.339, 0.007, "5e7274")
rod((door - 0.55, 1.465, -0.982), (door - 0.55, 2.102, -0.982), 0.017, "9e8657")
for y in (1.526, 2.044):
    rod((door - 0.634, y, -0.982), (door - 0.55, y, -0.982), 0.013, brass)
place(start, lane)
save("Trente_Door")

# Only a small plaque is visible at the entrance. No commercial
# wordmark, hanging sign or awning on the main street.
start = len(vertices)
box(door - 0.975, 1.861, 0.132, 0.266, 0.337, 0.062, brass)
box(door - 0.975, 1.861, 0.171, 0.239, 0.309, 0.019, "b69b6b")
sign("T", door - 0.975, 1.864, 0.187, 0.118, 0.151, "252527")
sign("48", door + 0.971, 1.821, 0.143, 0.236, 0.15, brass)
for s in (-1, 1):
    for t in (-1, 1):
        box(door - 0.975 + 0.103 * s, 1.86 + 0.134 * t, 0.184, 0.012, 0.012, 0.012, "f0ddba")
for text, x, y, w in (("Kapucijnenvoer", -1.156, 3.442, 1.143), ("Grasmushof", -0.725, 3.208, 0.964)):
    box(x, y, 0.122, w, 0.216, 0.048, "e6e5d6")
    box(x, y, 0.151, w - 0.021, 0.197, 0.014, "224479")
    sign(text, x, y, 0.166, w * 0.875, 0.094, "f5f3e7")
place(start, lane)
save("Trente_Letters")

interior(lane, door)

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Trente.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
