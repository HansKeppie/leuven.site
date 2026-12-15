"""Tiensestraat 17. One blue-stone frontage under a two-storey bow window.

Run blender -b --factory-startup --python cities/leuven/bake/pureto.py
The two neighbours and the existing city roof stay in place.
"""
import sys
from math import atan, cos, sin, pi
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, sign, oval, save, vertices, move

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

blue, pale, shadow = "87878a", "aaa9a5", "52555a"
brick, iron, glass = "a6573f", "252421", "36526a"
cream, tiles, brass = "ffeecc", "b44028", "dcaf57"
width = 5.89
outer = width / 2
door = 1.91


def ribbon(path, thickness, depth, colour):
    """Run a moulding along a list of front edges."""
    for (x, y, z), (u, v, w) in zip(path, path[1:]):
        points = [(a, b + j, c + k) for k in (0, depth) for j in (0, thickness)
                  for a, b, c in ((x, y, z), (u, v, w))]
        add(points, [(4, 5, 7, 6), (0, 2, 3, 1), (6, 7, 3, 2), (0, 1, 5, 4)], colour)


def scroll(x, y, z, w, h):
    # Opposed flat iron strips in the door grille and balcony.
    for s in (-1, 1):
        points = []
        for i in range(12):
            a = (i / 11) * 1.53 * pi
            r = 1 - i * 0.031
            for k in (-0.014, 0.014):
                points.append((x + s * (w - (w * r + k) * cos(a)), y + (h * r + k) * sin(a), z))
        add(points, [(j, j + 1, j + 3, j + 2) for j in range(0, 22, 2)], iron)


# A single flush backing covers the tiled city windows. The ground floor
# is divided into two separate shop windows and a narrower iron door.
box(0, 2.06, 0.027, width, 5.45, 0.139, shadow)
box(0, 4.494, 0.207, width, 0.536, 0.292, blue)
for x in (-2.72, -0.955, 0.955, 2.72):
    w = 0.45 if abs(x) > 2 else 0.49
    for i in range(10):
        box(x, -0.37 + 0.507 * i, 0.228, w, 0.5, 0.367, blue if i % 3 else "909091")
    box(x, 0.18, 0.278, w + 0.034, 0.803, 0.369, shadow)
    if abs(x) > 2:
        continue
    for i in range(6):
        y = 3.739 + 0.151 * i
        box(x, y, 0.41 + i * 0.039, 0.155 + 0.061 * i, 0.16, 0.147 + 0.084 * i, blue)
    for i in range(-3, 4):
        x1 = x + 0.086 * i
        x2 = x + 0.071 * i
        add([(x + i * 0.018, 3.61, 0.441), (x2 - 0.047, 4.222, 0.704),
             (x1, 4.423 - 0.023 * abs(i), 0.965), (x2 + 0.047, 4.222, 0.704),
             (x2, 4.211, 0.867)],
            [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], pale if i % 2 else blue)
    box(x, 4.489, 0.697, 0.596, 0.117, 0.573, pale)
for x in (-door, 0, door):
    w = 1.41 if x == 0 else 1.292
    for s in (-1, 1):
        box(x + s * w / 2, 2.046, 0.277, 0.081, 3.984, 0.118, iron)
    def arch(t):
        return 3.905 + 0.231 * (1 + cos(t * pi)) / 2
    path = [(x + i * w / 20, arch(i / 10), 0.233) for i in range(-10, 11)]
    ribbon(path, 0.051, 0.098, iron)
    ribbon([(a, b + 0.051, c) for a, b, c in path], 0.632, 0.164, blue)
    box(x, 4.264, 0.394, 0.178, 0.31, 0.101, pale)
    box(x, 2.979, 0.294, w, 0.089, 0.128, iron)
    for i in range(-2, 3):
        end = arch(i / 3)
        box(x + i * w / 6, (3 + end) / 2, 0.256, 0.021, end - 3, 0.038, iron)
    if x == door:
        continue
    box(x, 3.462, 0.245, w, 0.032, 0.062, iron)
    box(x, 0.037, 0.22, w + 0.172, 1.402, 0.286, blue)
    box(x, 0.699, 0.328, w + 0.132, 0.101, 0.313, pale)
    box(x, 0.294, 0.37, 0.806, 0.361, 0.032, shadow)
    for i in range(-6, 7):
        box(x + i * 0.059, 0.294, 0.391, 0.022, 0.358, 0.017, iron)
for i in range(2):
    box(door, -0.075 + i * 0.113, 0.334, 1.39, 0.307, 0.571 - i * 0.202, pale)
for i in range(-2, 3):
    scroll(door + 0.213 * i, 3.599, 0.309, 0.054, 0.267)
for s in (-1, 1):
    for x in (0.023, 0.22, 0.459, 0.62):
        box(door + s * x, 1.586, 0.268, 0.031, 2.772, 0.073, iron)
    for y in (0.543, 2.585):
        box(door + 0.312 * s, y, 0.285, 0.613, 0.037, 0.064, iron)
        scroll(door + 0.344 * s, y, 0.327, 0.129, 0.244)
    rod((door + 0.122 * s, 1.174, 0.349), (door + 0.122 * s, 1.61, 0.349), 0.027, brass)
box(2.694, 1.831, 0.439, 0.221, 0.168, 0.03, shadow)
sign("17", 2.694, 1.831, 0.464, 0.142, 0.095, cream)
save("Pureto_Stone")

# A lit counter and a wall sign sit behind the middle pane. A low tiled
# return and pendant lights are also visible through the other window.
for x in (-door, 0, door):
    w = 1.417 if x == 0 else 1.331
    box(x, 2.119, 0.109, w, 4.118, 0.019, "c47953" if x == 0 else "cc9166")
    box(x, 3.541, 0.126, w, 1.172, 0.027, "f2cc98")
    if x != door:
        for i in range(8):
            for j in range(3):
                box(x + (i - 3.5) * w / 8, 1.39 + 0.146 * j, 0.132, w / 8, 0.145, 0.021,
                    cream if (i + j) % 2 else tiles)
        box(x, 1.021, 0.151, w, 0.601, 0.049, tiles)
        box(x, 1.329, 0.163, w, 0.06, 0.061, "ffe0aa")
        box(x, 0.986, 0.222, w, 0.052, 0.027, "44372a")
for x in (-2.303, 0.513, 2.292):
    box(x, 2.427, 0.2, 0.012, 1.074, 0.013, "39231a")
    oval(x, 1.905, 0.208, 0.061, 0.063, 0.018, "fff6da", 8)
# The small round window in the kitchen door, counter top and red
# panelling carry across the view from the left-hand street window.
box(0.103, 1.589, 0.147, 0.511, 0.399, 0.017, "96592f")
oval(0.103, 1.634, 0.156, 0.085, 0.087, 0.011, "f6d5aa", 8)
oval(0.103, 1.634, 0.167, 0.068, 0.069, 0.011, "56737a", 8)
for x in (-door, 0):
    for i in range(-6, 7):
        box(x + i * 0.095, 1.028, 0.18, 0.012, 0.515, 0.017, "8e311d")
box(-2.219, 1.811, 0.155, 0.654, 2.203, 0.039, "f1c48b")
box(-1.572, 1.565, 0.177, 0.452, 0.429, 0.026, "714738")
box(-1.456, 2.106, 0.139, 0.304, 0.148, 0.032, "b2321d")
for x in (-1.56, -1.425):
    for i in range(4):
        oval(x + sin(i) * 0.057, 2.174 + i * 0.087, 0.171, 0.083, 0.093, 0.041,
             "669043" if i % 2 == 0 else "93b44e", 6)
box(door, 1.574, 0.128, 1.191, 2.582, 0.015, "f2dcb2")
box(door + 0.151, 2.546, 0.161, 0.919, 0.719, 0.026, "a53c24")
box(door + 0.362, 1.641, 0.163, 0.291, 0.373, 0.031, "a54124")
for i in range(4):
    box(door + 0.362, 1.713 - 0.05 * i, 0.195, 0.187, 0.013, 0.017, cream)
box(0, 2.379, 0.139, 1.341, 1.19, 0.028, "a53c24")
box(0, 2.199, 0.161, 0.896, 0.136, 0.017, "852618")
save("Pureto_Counter")
sign("PURETO", -0.062, 2.523, 0.175, 1.041, 0.372, "ffdf68")
sign("SAMEN IN DE PUREE", 0, 2.2, 0.178, 0.749, 0.084, cream)
sign("REAL", -2.327, 1.306, 0.253, 0.331, 0.129, "53331a")
sign("BELGIAN", -2.247, 1.159, 0.253, 0.492, 0.129, "53331a")
save("Pureto_Letters")
for x in (-door, 0, door):
    w = 1.405 if x == 0 else 1.291
    add([(x - w / 2, 0.23, 0.244), (x + w / 2, 0.23, 0.244),
         (x + w / 2, 4.1, 0.244), (x - w / 2, 4.1, 0.244)], [(0, 1, 2, 3)], "7c8990")
save("Pureto_Glas")

# The segmental bow spans both upper floors. Short straight sections
# follow a single arc, including the stone rails and the balcony above.
def depth(t):
    return 0.967 - 0.687 * t * t


def bow(y, thick, lip, colour):
    ribbon([(i * 2.53 / 12, y, depth(i / 12) - 0.211) for i in range(-12, 13)], thick, 0.211 + lip, colour)


box(0, 10.589, 0.026, width, 12.633, 0.199, brick)
for y in (4.76, 8.527):
    bow(y, 3.768, -0.056, brick)
save("Pureto_Brick")
for y in (4.76, 8.527, 12.294):
    bow(y - 0.173, 0.141, 0.021, shadow)
    bow(y - 0.032, 0.139, 0.099, pale)
    for x in (-2.728, 2.728):
        box(x, y, 0.126, 0.418, 0.196, 0.219, pale)
    if y > 12:
        continue
    bow(y + 0.694, 0.127, 0.042, pale)
    for i in range(-2, 3):
        t = i * 0.455
        x = t * 2.53
        a = atan(1.374 * t / 2.53)
        start = len(vertices)
        box(0, 2.179, 0, 1.159, 2.722, 0.067, iron)
        box(0, 2.051, 0.046, 0.986, 2.222, 0.038, glass)
        box(0, 2.672, 0.077, 1.102, 0.072, 0.041, iron)
        box(0, 3.329, 0.036, 1.024, 0.215, 0.04, "403b36")
        for j in (-1, 1):
            box(j * 0.547, 2.164, 0.075, 0.117, 2.747, 0.196, pale)
        move(start, x, y, depth(t), a)
    for x in (-2.721, 2.721):
        for h in (0.792, 2.536):
            box(x, y + h, 0.126, 0.418, 0.163, 0.212, pale)

# Recessed paired balcony doors. The top rail follows the bow below.
for x in (-0.81, 0.81):
    box(x, 13.674, 0.166, 1.271, 2.747, 0.093, iron)
    box(x, 13.674, 0.219, 1.072, 2.451, 0.032, glass)
    box(x, 14.233, 0.242, 1.11, 0.07, 0.038, iron)
    for s in (-1, 1):
        box(x + s * 0.741, 13.738, 0.228, 0.223, 2.737, 0.215, pale)
    box(x, 15.184, 0.196, 1.58, 0.225, 0.281, pale)
box(0, 15.241, 0.119, width, 0.161, 0.103, pale)
for y in (12.557, 13.247, 13.421):
    bow(y, 0.042, 0.06, iron)
for i in range(-12, 13):
    x, z = 2.403 * i / 12, depth(0.95 * i / 12)
    box(x, 12.931, z, 0.022, 1.072, 0.029, iron)
    if i % 2 == 0:
        scroll(x, 12.9, z, 0.091, 0.199)
    if abs(i) == 12:
        box(x, 12.952, z, 0.223, 1.132, 0.261, pale)
        oval(x, 13.507, z, 0.17, 0.16, 0.155, pale, 8)
for s in (-1, 1):
    box(s * 2.728, 16.169, 0.167, 0.435, 1.437, 0.112, pale)
path = [(outer * i / 22, 16.826 + 0.571 * cos(i * pi / 44) ** 4, 0.084) for i in range(-22, 23)]
ribbon([(x, y - 0.579, z) for x, y, z in path], 0.579, 0.079, brick)
ribbon(path, 0.115, 0.259, pale)

# Small owl above the curved parapet.
oval(0, 17.731, 0.274, 0.186, 0.279, 0.184, pale)
oval(0, 17.971, 0.296, 0.182, 0.168, 0.175, pale)
for s in (-1, 1):
    oval(0.072 * s, 17.987, 0.453, 0.044, 0.049, 0.026, shadow, 8)
    for i in range(4):
        box(s * (0.33 + i * 0.026), 17.708 + i * 0.052, 0.252, 0.539, 0.073, 0.119, pale, -0.315 * s)
save("Pureto_Balcony")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Pureto.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
