"""Entrance on Brouwersstraat. Run Blender in background mode with -P cities/leuven/bake/bruul.py."""

from math import cos, sin, pi
from random import Random
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, save, sign, turned

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
steel, iron, yellow = "889298", "41484b", "f5c427"
box(0, 2.01, 0, 0.154, 4.22, 0.147, iron)
box(0, 2.104, 0.073, 0.135, 4.03, 0.014, steel)
box(-0.417, 4.053, 0, 0.99, 0.157, 0.147, iron)
box(-0.421, 4.064, 0.075, 0.976, 0.127, 0.014, steel)
box(-0.562, 3.973, 0, 0.617, 0.029, 0.112, "f5f1d8")
for height in (0.735, 0.822, 1.04):
    box(0, height, 0, 0.16, 0.069, 0.17, yellow)
box(0, 0.928, 0, 0.165, 0.129, 0.174, "edc338")
box(0, 0.038, 0, 0.218, 0.088, 0.235, "393b39")
for x in (-0.086, 0.086):
    for d in (-0.092, 0.092):
        turned(x, 0.08, d, [(0, 0.013), (0.015, 0.013)], steel, 6)
save("Parklicht")

for x in (-0.41, 0.41):
    turned(x, 0, -0.04, [(-0.09, 0.025), (2.205, 0.025), (2.23, 0.018)], steel, 10)
    for y in (1.525, 2.074):
        box(x, y, -0.04, 0.087, 0.033, 0.129, iron)
ivory, ink, orange = "fff8dd", "185637", "dd6937"
box(0, 1.802, 0.015, 1.34, 0.83, 0.052, ivory)
box(0, 1.802, 0.042, 1.308, 0.795, 0.017, "ffda47")
box(-0.41, 0.86, 0.012, 0.49, 0.48, 0.042, "d7e5df")
box(-0.41, 0.86, 0.034, 0.45, 0.44, 0.009, "f9f8e9")
blue = "3d7b87"
box(-0.41, 0.86, 0.043, 0.22, 0.076, 0.009, blue)
box(-0.32, 0.915, 0.043, 0.064, 0.125, 0.01, blue)
box(-0.27, 0.949, 0.043, 0.056, 0.046, 0.008, blue)
for x in (-0.506, -0.322):
    box(x, 0.8, 0.043, 0.033, 0.125, 0.01, blue)
rod((-0.52, 0.88, 0.054), (-0.565, 0.95, 0.054), 0.013, blue, 6)
rod((-0.562, 1.03, 0.054), (-0.315, 0.9, 0.054), 0.008, blue, 6)
# Original line drawings and directions for the two branches of this junction.
panels = [
    [
        [(15, 9), (30, 62), (42, 62), (67, 22), (87, 19)],
        [(35, 62), (35, 9)],
        [(22, 32), (35, 32)],
        [(26, 46), (35, 46)],
    ],
    [[(12, 21), (88, 55)], [(41, 9), (50, 38), (61, 9)], [(24, 27), (24, 38)], [(77, 51), (77, 63)]],
    [[(11, 34), (85, 34), (70, 10), (33, 10), (11, 34)], [(48, 34), (48, 65), (77, 40), (48, 40)]],
    [[(13, 9), (29, 65), (77, 65), (92, 9)], [(41, 65), (41, 26), (62, 26), (62, 65)]],
    [[(16, 9), (16, 61), (84, 61), (84, 9)], [(16, 44), (84, 44)], [(36, 61), (36, 44)], [(63, 61), (63, 44)]],
]
for i, panel in enumerate(panels):
    x = (i - 2) * 0.253
    box(x, 2.073, 0.052, 0.245, 0.21, 0.006, ink)
    box(x, 2.073, 0.058, 0.233, 0.198, 0.006, ivory)
    box(x, 2, 0.063, 0.233, 0.049, 0.004, orange)
    for line in panel:
        for (u, v), (s, t) in zip(line, line[1:]):
            rod(
                (x + (u - 50) * 0.0023, 2 + v * 0.0023, 0.069),
                (x + (s - 50) * 0.0023, 2 + t * 0.0023, 0.069),
                0.0047,
                iron,
                5,
            )
sign("DE BRUUL", -0.304, 1.886, 0.059, 0.605, 0.085, ink)
box(0, 1.8, 0.055, 1.209, 0.009, 0.006, orange)
for i, name in enumerate(("Brouwersstraat", "Speelterrein", "Sportplein")):
    y = 1.724 - i * 0.118
    sign(str(i + 1), -0.56, y, 0.06, 0.029, 0.048, ink)
    sign(name, -0.482 + len(name) * 0.013, y, 0.06, len(name) * 0.026, 0.041, "544330")
    box(-0.05, y - 0.046, 0.055, 0.848, 0.004, 0.006, "d2a838")
    u, v = [(0, -1), (1, 0), (-1, 0)][i]
    tip = (0.233 + u * 0.039, y + v * 0.039, 0.059)
    rod((0.233 - u * 0.039, y - v * 0.039, 0.059), tip, 0.004, ink, 5)
    for s in (-1, 1):
        rod(tip, (0.233 + 0.009 * u + 0.026 * v * s, y + 0.009 * v + 0.026 * u * s, 0.059), 0.004, ink, 5)
box(0.53, 1.528, 0.054, 0.17, 0.176, 0.01, "bc4431")
sign("Leuven", 0.53, 1.528, 0.062, 0.137, 0.03, ivory)
save("Bruulbord")

rng = Random(38)
greens = ["436e26", "31552b", "537828", "63893d", "81a53f", "759839"]


# Clumps of leaves with a solid core and folded blades around the outer crown.
def crown(x, y, z, w, h):
    rings = []
    for i in range(6):
        lat = pi * (i / 5 - 0.5)
        for j in range(9):
            a = 2 * pi * j / 9 + 0.23 * i
            r = w * cos(lat) * rng.uniform(0.66, 0.93)
            rings.append((x + r * cos(a), y + h * sin(lat) * rng.uniform(0.68, 0.92), z + r * sin(a)))
    for i in range(5):
        for j in range(9):
            k = i * 9 + j
            n = i * 9 + (j + 1) % 9
            color = greens[rng.randrange(1 if i > 2 else 0, 6 if i > 2 else 4)]
            add([rings[k], rings[k + 9], rings[n + 9], rings[n]], [(0, 1, 2), (0, 2, 3)], color)
    for j in range(68):
        a = j * 2.399
        t = rng.uniform(-0.88, 0.97)
        r = w * (1 - t * t) ** 0.5
        u = x + r * cos(a) * 0.69
        v = y + h * t * 0.83
        d = z + r * sin(a) * 0.69
        f = rng.uniform(0.09, 0.2)
        points = [
            (u, v, d),
            (u + f * 0.42 * sin(a), v + f * 0.51, d - f * 0.42 * cos(a)),
            (u + f * cos(a), v + f * t, d + f * sin(a)),
            (u - f * 0.42 * sin(a), v + f * 0.12, d + f * 0.42 * cos(a)),
        ]
        add(points, [(0, 1, 2), (0, 2, 3)], rng.choice(greens))


for j in range(6):
    a = 2.4 * j
    r = 0.19 * (j**0.5)
    crown(r * cos(a), 0.34 + 0.1 * sin(a), r * sin(a), 0.47, 0.5)
save("Struik")
bark = "695443"
turned(0, 0, 0, [(-0.1, 0.07), (1.72, 0.048), (3.9, 0.016)], bark, 8)
for side in (-1, 1):
    turned(0.225 * side, 0, 0, [(-0.064, 0.033), (1.25, 0.029)], "95795b", 6)
    rod((0.225 * side, 1.18, 0), (0, 1.24, 0), 0.017, iron, 6)
for i in range(11):
    a = i * 2.39
    r = 0.91 - i * 0.053
    u = r * cos(a)
    d = r * sin(a)
    y = 2.46 + i * 0.164
    rod((0, y - 0.92, 0), (u, y, d), 0.024, bark)
    crown(u, y, d, 0.595, 0.723)
crown(0, 4.27, 0, 0.43, 0.58)
save("JongeBoom")

bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Bruul.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
