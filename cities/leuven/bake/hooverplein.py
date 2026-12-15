"""Herbert Hooverplein. Original seat, fence, light and four plant meshes.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/hooverplein.py
"""

from math import cos, sin, pi
from pathlib import Path
from random import Random
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, turned, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
out = Path(__file__).resolve().parents[1]
iron, cap, stone, trim = "202729", "363a37", "9a9386", "615d54"
wood = ["926143", "78462e", "946341", "825033", "855438", "724529"]
for j in range(6):
    box(0, 0.433, (j - 2.5) * 0.084, 2.24, 0.048, 0.077, wood[j])
for j in range(4):
    box(0, 0.538 + 0.093 * j, -0.229 - 0.02 * j, 2.24, 0.084, 0.049, wood[5 - j])
for x in [-0.839, 0.839]:
    for d in [-0.17, 0.179]:
        rod((x, -0.08, d * 1.35), (x, 0.422, d), 0.039, iron)
        box(x, 0.008, d * 1.35, 0.124, 0.027, 0.12, cap)
    box(x, 0.381, 0.016, 0.083, 0.057, 0.52, iron)
    rod((x, 0.379, -0.231), (x, 0.851, -0.332), 0.032, iron)
    rod((x, 0.389, 0.181), (x, 0.624, 0.181), 0.021, iron)
    rod((x, 0.626, 0.181), (x, 0.626, -0.252), 0.021, iron)
    for i in range(6):
        box(x, 0.458, (i - 2.5) * 0.084, 0.014, 0.003, 0.014, cap)
save("Hooverbank")

box(0, 0.004, 0, 2.025, 0.217, 0.138, stone)
box(0, 0.099, 0, 2.026, 0.017, 0.155, trim)
for y in [0.315, 0.602]:
    box(0, y, 0, 2.018, 0.032, 0.025, iron)
box(-0.991, 0.354, 0, 0.052, 0.569, 0.052, iron)
box(-0.991, 0.12, 0, 0.104, 0.038, 0.102, cap)
turned(-0.991, 0.636, 0, [(0, 0.035), (0.021, 0.048), (0.057, 0.041), (0.078, 0.012)], iron, 8)
save("Perkhek")

turned(0, 0, 0, [(-0.13, 0.124), (0.17, 0.124), (0.24, 0.091), (4.55, 0.064), (4.88, 0.047)], "686761", 10)
for side in [-1, 1]:
    x = side * 1.166
    rod((0, 4.39, 0), (x * 0.22, 5.75, 0), 0.048, trim)
    rod((x * 0.22, 5.75, 0), (x * 0.65, 7.36, 0), 0.039, trim)
    rod((x * 0.443, 6.6, 0), (x, 6.77, 0), 0.03, trim)
    box(x * 1.14, 6.78, 0, 0.69, 0.072, 0.278, iron)
    box(x * 1.16, 6.733, 0, 0.566, 0.034, 0.219, "ffefba")
save("Dubbellicht")

# Blades bend away from a central crease. Separate the tips to let the
# sky show through the flowering heads even from a low seat.
rng = Random(601)
for name, colours in [
    ("Zonnehoed", ["d26788", "da909c", "bb537f"]),
    ("Aster", ["896db7", "a08bce", "6d5aa9"]),
    ("Duizendblad", ["e8e2c6", "f6edda", "f4d57c"]),
    ("Pijpenstrootje", ["c89956", "dbbb7b", "b89758"]),
]:
    grass = name == "Pijpenstrootje"
    greens = (
        ["344c22", "536929", "879448", "869a46", "5d7928", "6b8736"]
        if not grass
        else ["656e2a", "817c2c", "969445", "a69c43"]
    )
    for j in range(6):
        a = j * 2.39
        r = 0.44 if j else 0
        x, z = r * cos(a), r * sin(a)
        for k in range(11):
            t = k * 2.4 + j * 0.79
            u, v = cos(t), sin(t)
            h = rng.uniform(0.28, 0.65) * (1.24 if grass else 1)
            reach = rng.uniform(0.19, 0.42)
            mid, half = reach * 0.39, 0.043 if grass else 0.085
            add(
                [
                    (x, -0.063, z),
                    (x + mid * u + v * half, h * 0.7, z + mid * v - u * half),
                    (x + mid * u, h * 0.78, z + mid * v),
                    (x + mid * u - v * half, h * 0.7, z + mid * v + u * half),
                    (x + reach * u, h * 0.88, z + reach * v),
                ],
                [(0, 1, 2), (2, 1, 4), (2, 3, 0), (4, 3, 2)],
                rng.choice(greens),
            )
        for k in range(4 if grass else 3):
            a = 2 * pi * k / 3 + j * 1.13
            u = x + 0.19 * cos(a)
            v = z + 0.19 * sin(a)
            h = rng.uniform(0.61, 0.96) * (1.17 if grass else 0.86 if name == "Duizendblad" else 1)
            add(
                [
                    (x - 0.009, 0.12, z),
                    (x + 0.009, 0.12, z),
                    (u + 0.004, h, v),
                    (u - 0.004, h, v),
                    (x, 0.12, z + 0.009),
                    (u, h, v + 0.005),
                ],
                [(0, 1, 2, 3), (0, 4, 5, 3)],
                rng.choice(greens),
            )
            if grass:
                add(
                    [
                        (u - 0.012, h - 0.064, v),
                        (u + 0.014, h, v),
                        (u + 0.045 * cos(a), h + 0.192, v + 0.052 * sin(a)),
                        (u, h, v + 0.017),
                    ],
                    [(0, 1, 2), (1, 3, 2), (3, 0, 2)],
                    rng.choice(colours),
                )
                continue
            n = 7
            size = rng.uniform(0.052, 0.085)
            rim = [
                (u + size * cos(i * 2 * pi / n), h - 0.042 + 0.023 * (i % 2), v + size * sin(i * 2 * pi / n))
                for i in range(n)
            ]
            add([(u, h, v), *rim], [(0, 1 + (i + 1) % n, i + 1) for i in range(n)], rng.choice(colours))
            if name == "Zonnehoed":
                turned(u, h - 0.011, v, [(0, 0.026), (0.034, 0.009)], "984028", 5)
    save(name)
bpy.ops.export_scene.gltf(
    filepath=str(out / "static/game/Hooverplein.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
