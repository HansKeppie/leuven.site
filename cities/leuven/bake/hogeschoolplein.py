"""Timber seats along the former college walls, looking from Naamsestraat.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/hogeschoolplein.py
"""

from pathlib import Path
from random import Random
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, sign, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
out = Path(__file__).resolve().parents[1]
rng = Random(139)
pink, metal, zinc = "df8278", "55413a", "a8aaa4"
dark, light, cut = "5e3a26", "dfbc82", "663d28"
boards = ["a37350", "b58862", "ab805a", "b38154", "c09468", "9e704d", "a77a57"]


def timber():
    return rng.choice(boards)


def fastener(x, y, z):
    rod((x, y, z), (x, y, z + 0.011), 0.0095, metal, 6)


def base(name, length):
    box(length / 2, 0.154, 0, length - 0.041, 0.566, 0.603, dark)
    for side in (-1, 1):
        for j in range(4):
            x = 0.01
            while x < length - 0.01:
                left = length - 0.01 - x
                w = left if left < 2.52 else rng.uniform(1.34, 1.98)
                box(x + w / 2, 0.3225 - j * 0.153, side * 0.312, w - 0.006, 0.147, 0.045, timber())
                x += w
    for j in range(5):
        d = (j - 2) * 0.133
        for k in range(4):
            w = (length - 0.02) / 4
            x = 0.01 + (k + 0.5) * w
            box(x, 0.437, d, w - 0.004, 0.074, 0.129, timber())
            for edge in (-1, 1):
                box(x + edge * (w / 2 - 0.06), 0.4744, d, 0.013, 0.002, 0.013, metal)
    # Engraved name on the first planks and pink straps around the backs.
    sign(name.upper(), 1.336, 0.214, 0.336, 2.489, 0.254, cut)
    for x in [1.49, 2.25, length - 1.42, length - 0.68]:
        for j in range(3):
            box(x, 0.559 + j * 0.151, -0.261, 0.628, 0.145, 0.082, timber())
        for a in [-0.191, 0.191]:
            u = x + a
            box(u, 0.697, -0.324, 0.071, 0.542, 0.038, pink)
            box(u, 0.931, -0.26, 0.071, 0.023, 0.163, pink)
            for y in [0.531, 0.676, 0.818]:
                fastener(u, y, -0.217)
    for x in [1.04, 2.67]:
        for z in [-0.146, 0.182]:
            box(x, 0.571, z, 0.037, 0.234, 0.04, pink)
        box(x, 0.695, 0.018, 0.042, 0.034, 0.374, pink)


def chess(u):
    box(u, 0.477, 0, 0.605, 0.006, 0.605, metal)
    for j in range(8):
        for i in range(8):
            box(
                u + (i - 3.5) * 0.071,
                0.482,
                (j - 3.5) * 0.071,
                0.0708,
                0.005,
                0.0708,
                light if (i + j) % 2 else dark,
            )


def pipes():
    for k in range(8):
        x = 0.106 + k * 0.082
        bottom = 0.634 + 0.036 * k
        rod((x, bottom, -0.12), (x, 1.462, -0.12), 0.036, zinc, 10)
        rod((x, 1.463, -0.12), (x, 1.466, -0.12), 0.029, metal, 10)
    for y in [0.772, 1.21]:
        box(0.413, y, -0.213, 0.831, 0.071, 0.109, pink)
    for x in [0.032, 0.791]:
        box(x, 0.96, -0.223, 0.049, 1.067, 0.106, metal)


def frame():
    # Rectangular puppet theatre opening at the end of the last bench.
    for x in [0.068, 0.963]:
        box(x, 1.235, 0.042, 0.109, 1.539, 0.26, timber())
    for y in [1.011, 1.952]:
        box(0.515, y, 0.042, 0.837, 0.119, 0.264, timber())
    for j in range(4):
        box(0.515, 0.536 + j * 0.124, 0.042, 0.821, 0.119, 0.116, timber())
    box(0.515, 1.025, 0.055, 1.045, 0.055, 0.405, light)
    for x in [0.067, 0.96]:
        for y in [0.695, 0.87, 1.866]:
            fastener(x, y, 0.173)


def measure():
    box(0.27, 0.973, -0.204, 0.46, 1.101, 0.104, timber())
    for i in range(21):
        w = 0.213 if i % 5 == 0 else 0.094
        box(0.484 - w / 2, 0.492 + i * 0.05, -0.146, w, 0.009, 0.014, cut)
    sign("1 m", 0.168, 1.455, -0.143, 0.161, 0.081, cut)


for name, length in [("Geometria", 6.42), ("Aritmetica", 7.54), ("Musica", 5.26), ("Retorica", 7.57)]:
    base(name, length)
    if name == "Geometria":
        measure()
    if name == "Aritmetica":
        chess(3.437)
        chess(4.795)
    if name == "Musica":
        pipes()
    if name == "Retorica":
        frame()
    save(name)
bpy.ops.export_scene.gltf(
    filepath=str(out / "static/game/Hogeschoolplein.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
