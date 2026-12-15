"""Street lighting, dining furniture and the tasting menu on Muntstraat.
Run with Blender in background mode. Models are in metres, Y up. The top
of each table is at y=.772. Each course has its own origin under the plate.
"""

from pathlib import Path
from math import sin, cos, pi, sqrt
from random import Random
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import mykene
from blender_mesh import add, box, rod, loft, turned, oval, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(72)
metal, iron, bronze, steel = "343837", "23292b", "a27442", "bdc9cb"
milk, linen, white = "efe8d4", "e5dec8", "fffdf7"
green, leaf, tomato = "377944", "78ab3b", "da3625"

# Suspended lantern. Cable y=0, porcelain light at -.42 m.
turned(
    0,
    0,
    0,
    [
        (-0.33, 0.047),
        (-0.28, 0.116),
        (-0.22, 0.114),
        (-0.19, 0.071),
        (-0.08, 0.043),
        (-0.045, 0.067),
        (0, 0.021),
    ],
    iron,
)
turned(
    0,
    0,
    0,
    [(-0.28, 0.247), (-0.269, 0.288), (-0.253, 0.29), (-0.236, 0.221), (-0.158, 0.085), (-0.16, 0.024)],
    metal,
    24,
)
turned(
    0, 0, 0, [(-0.594, 0.041), (-0.57, 0.097), (-0.552, 0.107), (-0.549, 0.099), (-0.29, 0.129)], linen, 16
)
turned(0, 0, 0, [(-0.65, 0.018), (-0.607, 0.033), (-0.58, 0.08), (-0.56, 0.117), (-0.548, 0.118)], metal)
for i in range(5):
    u = 2 * pi * i / 5
    rod((0.135 * sin(u), -0.277, 0.135 * cos(u)), (0.096 * sin(u), -0.56, 0.096 * cos(u)), 0.006, iron)
save("Hanglamp")

# Woven bucket seat with separate runners, back cushion and sloping arms.
for s in [-1, 1]:
    for k in [-1, 1]:
        rod((s * 0.213, 0.003, k * 0.203), (s * 0.2, 0.425, k * 0.184), 0.015, iron)
    box(s * 0.222, 0.482, -0.036, 0.039, 0.301, 0.402, "856e57")
    rod((s * 0.221, 0.69, -0.226), (s * 0.221, 0.62, 0.176), 0.023, "614c39")
    for j in range(10):
        y = 0.36 + j * 0.029
        box(s * 0.222, y, -0.021, 0.049, 0.016, 0.379, "aa8f70" if j % 2 else "94775a")
box(0, 0.381, 0, 0.423, 0.127, 0.401, "755942")
box(0, 0.445, 0.012, 0.399, 0.052, 0.408, "524e45")
box(0, 0.625, -0.213, 0.458, 0.439, 0.052, "8e7158")
for j in range(15):
    box(0, 0.431 + j * 0.028, -0.216, 0.477, 0.015, 0.057, "ad9170" if j % 2 else "9d815e")
for j in range(7):
    box((j - 3) * 0.07, 0.63, -0.245, 0.009, 0.42, 0.009, "685642")
box(0, 0.834, -0.208, 0.489, 0.028, 0.082, "624937")
save("Rotan")

# Recessed cast iron feet and table edges. Both finishes take the same place settings.
for cloth in [True, False]:
    turned(
        0,
        0,
        0,
        [
            (0.008, 0.19),
            (0.032, 0.19),
            (0.06, 0.099),
            (0.08, 0.063),
            (0.15, 0.041),
            (0.668, 0.041),
            (0.707, 0.139),
            (0.73, 0.144),
        ],
        iron,
    )
    box(0, 0.733, 0, 0.77, 0.053, 0.695, "694730")
    if cloth:
        box(0, 0.766, 0, 0.785, 0.012, 0.715, linen)
        for side in [-1, 1]:
            box(0.389 * side, 0.706, 0, 0.008, 0.121, 0.706, milk)
            box(0, 0.71, side * 0.354, 0.767, 0.112, 0.006, linen)
    else:
        for i in range(7):
            box(0, 0.765, (i - 3) * 0.099, 0.771, 0.014, 0.096, ["926745", "a97a51", "956944"][i % 3])
    save("Tafellaken" if cloth else "Planken")

# Place settings. Diners face each other along X, with a candle beside the wall.
for s in [-1, 1]:
    box(0.184 * s, 0.774, 0, 0.33, 0.003, 0.472, "51463e")
    for side in [-1, 1]:
        z = 0.193 * side
        box(0.242 * s, 0.778, z, 0.152, 0.004, 0.014, steel)
        if side * s > 0:
            rod((0.169 * s, 0.778, z), (0.136 * s, 0.784, z), 0.004, steel)
            for k in [-1, 0, 1]:
                rod((0.139 * s, 0.783, z + k * 0.006), (0.085 * s, 0.787, z + k * 0.006), 0.0017, steel, 5)
        else:
            box(s * 0.117, 0.78, z, 0.102, 0.003, 0.018, steel)
    box(0.219 * s, 0.778, 0.283, 0.211, 0.008, 0.067, "9b4536")
    box(0.231 * s, 0.783, 0.283, 0.18, 0.002, 0.058, "b35147")
    turned(
        0.188 * s,
        0.772,
        -0.277,
        [
            (0, 0.032),
            (0.007, 0.032),
            (0.011, 0.005),
            (0.073, 0.004),
            (0.082, 0.024),
            (0.097, 0.036),
            (0.134, 0.035),
            (0.149, 0.029),
            (0.149, 0.026),
            (0.096, 0.028),
        ],
        "a0b0af",
    )
    turned(0.188 * s, 0.772, -0.277, [(0.092, 0.029), (0.115, 0.033)], "853438")
turned(0, 0.772, -0.229, [(0, 0.042), (0.009, 0.049), (0.069, 0.048), (0.073, 0.041)], "bd472b")
turned(0, 0.845, -0.229, [(0, 0.037), (0.003, 0.036)], "ffde89")
oval(0, 0.855, -0.229, 0.005, 0.017, 0.005, "fffac8", 6)
save("Bestek")

# Pale stone surround, dark joinery and highlights on the upper panes.
for s in [-1, 1]:
    box(0.638 * s, 0, 0, 0.132, 1.98, 0.146, "d2bda5")
    box(0.554 * s, 0, 0.006, 0.064, 1.874, 0.081, "efe7d1")
    box(0, 0.928 * s, 0.041, 1.38, 0.128, 0.139, "e9d8bd")
    box(0, 0.846 * s, 0.011, 1.117, 0.061, 0.079, "f5e9d1")
    box(0.276 * s, 0, -0.013, 0.544, 1.76, 0.055, "435766")
    box(s * 0.275, 0.521, 0.02, 0.488, 0.54, 0.008, "577082")
    for n in [-1, 1]:
        box(0.272 * s, 0.414 * n - 0.15, 0.019, 0.507, 0.018, 0.024, "ad9c84")
box(0, 0, 0.032, 0.06, 1.689, 0.064, milk)
box(0, 0.241, 0.046, 1.14, 0.074, 0.082, linen)
box(0, -1, 0.081, 1.57, 0.098, 0.284, "a19481")
box(0, 0.999, 0.063, 1.455, 0.049, 0.206, "af9e87")
save("Verdieping")


def plate():
    turned(
        0,
        0,
        0,
        [
            (0, 0.088),
            (0.006, 0.092),
            (0.019, 0.149),
            (0.023, 0.155),
            (0.027, 0.149),
            (0.026, 0.143),
            (0.012, 0.103),
        ],
        white,
        40,
    )
    turned(0, 0.025, 0, [(0, 0.15), (0.002, 0.15), (0.002, 0.148), (0.001, 0.148)], "33555d", 40)
    turned(0, 0.027, 0, [(0, 0.147), (-0.001, 0.141), (-0.015, 0.104)], milk, 40)


def garnish(x, y, z, n):
    for j in range(n):
        oval(
            x + rng.uniform(-0.014, 0.014),
            y + 0.002 * j,
            z + rng.uniform(-0.014, 0.014),
            0.012,
            0.003,
            0.006,
            green if j % 2 else leaf,
            6,
        )


def chips(x, z):
    for i in range(24):
        t = rng.uniform(-0.31, 0.31)
        xx = x + rng.uniform(-0.036, 0.036)
        zz = z + rng.uniform(-0.031, 0.031)
        rod(
            (xx, 0.016, zz),
            (xx + 0.07 * sin(t), rng.uniform(0.079, 0.126), zz + rng.uniform(-0.02, 0.02)),
            0.0068,
            rng.choice(["eab64a", "d9942d", "f6c451", "fbd579"]),
            4,
        )


plate()
turned(
    0, 0, 0, [(0.018, 0.117), (0.026, 0.134), (0.036, 0.131), (0.041, 0.122), (0.034, 0.108)], "cc8339", 36
)
turned(0, 0, 0, [(0.033, 0.115), (0.037, 0.109)], "bc3923", 32)
for i in range(54):
    a = 2 * pi * i / 54
    d = 0.122 if i < 32 else rng.uniform(0.03, 0.105)
    oval(
        d * cos(a),
        0.04,
        d * sin(a),
        0.014,
        0.003,
        0.009,
        rng.choice(["a75f2a", "da984e", "ebbc72"]) if i < 32 else "f5dea3",
        6,
    )
for i in range(9):
    a = 2 * pi * i / 9
    x, z = 0.082 * sin(a), 0.082 * cos(a)
    oval(x, 0.043, z, 0.018, 0.005, 0.018, tomato, 8)
    oval(x, 0.047, z, 0.013, 0.002, 0.013, "f26b39", 8)
    garnish(x * 0.71, 0.047, z * 0.68, 2)
garnish(0, 0.045, 0, 6)
save("Pizza")

plate()
chips(0.071, 0)
for i, (y, r, c) in enumerate(
    [
        (0.031, 0.066, "d28940"),
        (0.048, 0.074, leaf),
        (0.054, 0.068, tomato),
        (0.071, 0.07, "653923"),
        (0.088, 0.067, "f8ae2c"),
        (0.096, 0.067, "713521"),
        (0.115, 0.065, green),
    ]
):
    oval(-0.047, y, 0, r, 0.017 if i in [0, 3, 5] else 0.006, r, c, 18)
    if i == 4:
        box(-0.047, y, 0, 0.131, 0.006, 0.129, "edad2b")
    if i == 1:
        for k in range(14):
            a = k * pi / 7
            oval(
                -0.047 + 0.066 * cos(a),
                y + 0.005 * sin(4 * a),
                0.066 * sin(a),
                0.016,
                0.005,
                0.014,
                green if k % 3 else leaf,
                6,
            )
turned(
    -0.047,
    0.118,
    0,
    [(0, 0.071), (0.024, 0.068), (0.043, 0.051), (0.05, 0.024), (0.052, 0.009)],
    "c87930",
    24,
)
for k in range(27):
    a = k * 2.39
    r = 0.058 * sqrt(k / 27)
    oval(-0.047 + r * sin(a), 0.171 - 0.021 * (r / 0.058) ** 2, r * cos(a), 0.0025, 0.0013, 0.0013, linen, 5)
save("Burger")

box(0, 0.014, 0, 0.235, 0.026, 0.29, "996032")
for k in range(6):
    x, z = (k % 2 - 0.5) * 0.069, (k // 2 - 1) * 0.067
    turned(x, 0.03, z, [(0, 0.029), (0.039, 0.03), (0.041, 0.029)], "19312d")
    turned(x, 0.071, z, [(0, 0.025), (0.002, 0.025)], white)
    box(x, 0.074, z, 0.02, 0.004, 0.016, "ed7045")
    box(x + 0.009, 0.075, z + 0.007, 0.011, 0.004, 0.014, "8bb13e")
for s in [-1, 1]:
    rod((-0.074 + 0.013 * s, 0.033, -0.126), (-0.087 + s * 0.008, 0.032, 0.12), 0.0032, "e4b475")
garnish(0.084, 0.032, -0.089, 7)
save("Maki")

plate()
chips(0.086, 0.004)
turned(
    -0.034,
    0,
    0,
    [
        (0.012, 0.051),
        (0.018, 0.069),
        (0.039, 0.079),
        (0.099, 0.086),
        (0.105, 0.092),
        (0.112, 0.092),
        (0.112, 0.084),
        (0.094, 0.082),
    ],
    iron,
    28,
)
for s in [-1, 1]:
    box(-0.034, 0.093, 0.092 * s, 0.067, 0.017, 0.033, metal)
for i in range(28):
    a = i * 2.4
    r = 0.062 * sqrt(i / 28)
    x, z = -0.034 + r * cos(a), r * sin(a)
    y = 0.143 - 0.031 * (i / 28)
    oval(x, y, z, 0.014, 0.017, 0.022, "2d3549" if i % 2 else "1a2129", 8)
    oval(x, y + 0.012, z, 0.01, 0.006, 0.018, "b19b7c", 7)
    oval(x, y + 0.016, z, 0.007, 0.006, 0.012, "ed8c3c", 7)
    oval(x + 0.009, y + 0.023, z, 0.004, 0.017, 0.02, "242732", 7)
garnish(-0.034, 0.16, 0, 5)
save("Mosselen")

plate()
box(0, 0.03, 0, 0.17, 0.028, 0.206, "aa5821")
for i in range(7):
    box((i - 3) * 0.028, 0.047, 0, 0.009, 0.017, 0.208, "e8a648")
for i in range(8):
    box(0, 0.047, (i - 3.5) * 0.029, 0.17, 0.017, 0.009, "eab966")
for i in range(7):
    a = i * pi * 2 / 7
    oval(0.043 * sin(a), 0.064, 0.06 * cos(a), 0.018, 0.015, 0.02, "be2333", 10)
    oval(0.043 * sin(a), 0.075, 0.06 * cos(a), 0.013, 0.005, 0.015, "f24546", 8)
oval(0, 0.081, 0, 0.045, 0.033, 0.044, "fff1ca", 18)
garnish(0.017, 0.113, 0, 3)
save("Wafel")

mykene.build()

bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Muntstraat.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
