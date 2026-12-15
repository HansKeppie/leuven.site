"""The Provinciehuis seen from the station. The model's X axis runs west
along the windows, +Z looks towards Martelarenplein. Heights from the
Flemish surface survey, relative to the 37.7 m entrance landing.
"""

from pathlib import Path
from math import sin, cos, pi
import sys
import bpy

out = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(out / "bake"))
from blender_mesh import add, box, rod, sign, turned, save, vertices, move

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
stone, sill, shadow, trim = "a39b92", "c4c0b9", "444849", "abb4b6"
blue, sky, light = "243752", "3a516c", "dedfda"
# A deep stone wall on each return. Leave the first six courses above
# the glass lobby unsupported to give the entrance a level soffit.
box(19.45, 17.92, -8.22, 40.2, 51.58, 17.88, stone)
box(19.45, 23.93, 1.63, 40.2, 39.56, 1.82, stone)
box(32.01, -1.86, 1.69, 15.08, 12.02, 1.94, stone)
box(-0.125, -1.86, 1.69, 1.05, 12.02, 1.94, stone)
box(19.45, 43.72, -6.75, 40.35, 0.17, 19.05, sill)
# The mechanical floor is stepped in behind the parapet.
box(19.45, 46.07, -6.97, 35.86, 4.59, 14.18, "aaa9a1")
for i in range(6):
    x = 4.5 + 5.9 * i
    box(x, 46.13, 0.14, 4.71, 2.52, 0.18, shadow)
    for k in range(8):
        box(x, 45.05 + 0.31 * k, 0.25, 4.8, 0.095, 0.15, trim)
for v in (-15.55, 2.11):
    box(19.45, 44.01, v, 40.18, 0.59, 0.19, stone)
for x in (-0.48, 39.38):
    box(x, 44.01, -6.71, 0.19, 0.59, 17.68, stone)

# Ten strips of paired reflective panels. Set the stone spandrels ahead
# of the window recesses so the sills catch the sun at grazing angles.
for j in range(10):
    y = 8.24 + j * 3.46
    box(19.45, y, 2.573, 39.9, 1.525, 0.08, shadow)
    for i in range(20):
        x = 0.45 + i * 2
        box(x, y, 2.62, 1.92, 1.419, 0.045, [blue, sky, "344c61", "2d4258"][(i * 7 + j * j + i * j) % 4])
        box(x - 0.985, y, 2.654, 0.059, 1.51, 0.115, trim)
        if i % 2 == 0:
            box(x + 0.928, y, 2.654, 0.068, 1.51, 0.11, trim)
    box(19.45, y - 0.778, 2.642, 40.06, 0.072, 0.247, sill)
    box(19.45, y + 0.778, 2.586, 40.14, 0.087, 0.134, shadow)
    box(19.45, y, -16.19, 38.52, 1.47, 0.113, blue)
    for i in range(19):
        box(1.45 + i * 2, y, -16.29, 0.073, 1.46, 0.133, trim)
    if j < 9:
        box(19.45, y + 1.73, 2.594, 40.2, 1.868, 0.16, stone)
box(19.45, 5.78, 2.593, 40.2, 3.26, 0.16, stone)
box(19.45, 41.96, 2.593, 40.2, 3.49, 0.16, stone)

# The six-arm stone relief and projecting brass observation window.
for i in range(3):
    box(35.47, 41.88, 2.813, 3.09, 0.61, 0.255, "dedbcb", i * pi / 3 + 0.194)
for k in (-1, 1):
    box(40.386, 33.42 + k * 1.35, -10.07, 1.86, 0.24, 2.91, "c5a06c")
    box(40.386, 33.42, -10.07 + k * 1.35, 1.86, 2.76, 0.21, "b89564")
box(40.38, 33.42, -10.07, 1.4, 2.36, 2.56, "3d4349")
box(41.126, 33.42, -10.07, 0.1, 2.22, 2.51, "94825b")
box(41.2, 33.42, -10.07, 0.076, 1.69, 1.91, "486278")

# The setback is beneath a deep lintel. The vestibule sits proud of the
# window wall, with a glazed band above the energy exhibition frieze.
box(12.41, 4.104, 1.67, 24.32, 0.108, 1.98, shadow)
box(12.42, 2.035, 0.768, 24.21, 4.086, 0.096, "172427")
for i in range(13):
    x = 0.44 + 1.84 * i
    box(x + 0.9, 2.046, 0.857, 1.774, 3.985, 0.078, ["304248", "2b3f42", "233337"][i % 3])
    box(x, 2.05, 0.916, 0.068, 4.1, 0.224, trim)
    box(x, 1.28, 1.083, 0.113, 2.56, 0.082, "c1c6bf")
    box(x + 0.9, 0.226, 0.92, 1.798, 0.446, 0.09, shadow)
    box(x + 0.9, 3.14, 0.962, 1.83, 0.053, 0.175, trim)
    box(x + 0.9, 1.175, 0.934, 1.854, 0.079, 0.03, light)
    box(x + 0.9, 3.986, 1.69, 0.756, 0.07, 0.45, "fff4d6")
box(19.2, 3.772, 3.77, 7.36, 0.174, 5.97, "747874")
box(19.2, 3.13, 6.65, 7.36, 1.188, 0.105, "476060")
box(19.2, 3.83, 6.794, 7.44, 0.026, 0.267, "dadad3")
for k in range(5):
    box(15.56 + k * 1.82, 3.187, 6.722, 0.052, 1.108, 0.116, trim)
    box(15.56 + k * 1.82, 3.542, 6.795, 0.115, 0.115, 0.066, shadow)
for side in [-1, 1]:
    x = 19.2 + side * 3.614
    box(x, 1.865, 3.77, 0.079, 3.736, 5.93, "3e555a")
    for k in range(4):
        box(x, 1.826, 0.943 + k * 1.913, 0.121, 3.64, 0.073, trim)
    for h in (0.18, 1.228, 2.604):
        box(x, h, 3.77, 0.147, 0.089, 5.93, light)
# Three sections of glass, twin doors, small hand rails, and a
# stylised energy mural on the train side.
for k in range(5):
    x = 15.6 + 1.44 * k
    box(x + 0.708, 1.282, 6.669, 1.43, 2.62, 0.08, "253839" if k in (2, 3) else "3b5357")
    box(x, 1.282, 6.739, 0.065, 2.61, 0.14, trim)
    box(x + 0.708, 1.168, 6.735, 1.425, 0.101, 0.038, light)
    if k in (2, 3):
        handle = x + (1.248 if k == 2 else 0.192)
        rod((handle, 0.811, 6.886), (handle, 1.501, 6.886), 0.032, trim)
        for h in (0.881, 1.431):
            rod((handle, h, 6.704), (handle, h, 6.89), 0.026, trim)
box(19.2, 0.152, 6.732, 7.32, 0.301, 0.107, trim)
box(19.2, 2.766, 6.784, 7.39, 0.42, 0.174, "303e3f")
sign("Provinciehuis   Vlaams-Brabant", 19.2, 2.764, 6.887, 4.823, 0.274, light)
start = len(vertices)
box(0, 1.326, 0, 5.63, 2.507, 0.105, "d9decf")
box(0, 0.569, 0.062, 5.61, 0.388, 0.058, "889f39")
for i in range(4):
    x = -2.094 + 1.083 * i
    y = 1.48 + 0.241 * sin(i * 1.79)
    box(x, (y + 0.73) / 2, 0.094, 0.035, y - 0.73, 0.039, "525754")
    for b in range(3):
        a = b * 2 * pi / 3 + i * 0.55
        box(x - 0.204 * sin(a), y + 0.204 * cos(a), 0.128, 0.05, 0.402, 0.034, "525754", a)
box(1.917, 1.668, 0.079, 0.664, 0.664, 0.069, "e9b64e", pi / 4)
move(start, 15.46, 0, 3.81, -pi / 2)
save("Provinciehuis")

# The plaza masts are instanced at the actual grade. The five western
# flags and three near the station path share the prevailing breeze.
for name, stripes in [
    ("Brabant", ["224571", "2c507d", "244775"]),
    ("Geel", ["e5ae2e", "e3b93a", "d6a52c"]),
    ("Driekleur", ["25242b", "f7ce40", "b93334"]),
    ("Europa", ["1c3e79"] * 3),
    ("Wit", ["e2e1d8"] * 3),
]:
    turned(
        0,
        -0.165,
        0,
        [(0, 0.16), (0.38, 0.16), (0.504, 0.094), (10.66, 0.054), (10.73, 0.078), (10.808, 0.016)],
        light,
        10,
    )
    rod((0, 10.36, 0), (1.54, 10.36, 0.1), 0.023, trim)

    def cloth(s, t):
        billow = sin(s * 8 - 2.1 * t) * (0.087 + 0.13 * t)
        return (
            0.096 + 1.414 * s + 0.382 * t * t,
            10.348 - 2.76 * t + 0.069 * sin(s * 9) * t,
            0.099 * s + billow * s + 0.25 * t,
        )

    for i in range(18):
        for j in range(10):
            add(
                [
                    cloth(i / 18, j / 10),
                    cloth(i / 18, (j + 1) / 10),
                    cloth((i + 1) / 18, (j + 1) / 10),
                    cloth((i + 1) / 18, j / 10),
                ],
                [(0, 1, 2, 3)],
                stripes[i // 6],
            )
    if name in ("Brabant", "Europa", "Wit"):
        for i in range(12):
            a = i * pi / 6
            x, y, z = cloth(0.5 + 0.264 * cos(a), 0.48 + 0.134 * sin(a))
            if name == "Europa":
                box(x, y, z, 0.067, 0.067, 0.067, "e8b82f", a)
            elif name == "Brabant" and i % 2 == 0:
                rod(cloth(0.5, 0.48), (x, y, z), 0.055, light, 6)
            elif name == "Wit" and i % 2 == 0:
                rod(cloth(0.5, 0.48), (x, y, z), 0.055, blue, 6)
    save(name)
# One span of the stainless-steel parapet above the tracks.
box(0, -2.36, 0, 2, 5.08, 0.32, stone)
box(0, 0.154, 0, 2, 0.119, 0.42, sill)
for i in range(10):
    rod((-0.96 + i * 0.2, 0.184, 0), (-0.96 + i * 0.2, 1.1, 0), 0.021, trim, 6)
for y in (0.264, 1.116):
    rod((-1, y, 0), (1, y, 0), 0.041, trim)
save("Spoorleuning")

# Clumps of fountain grass between the bare masts.
for i in range(84):
    a = 2.39996 * i
    r = 0.12 + 0.31 * ((i * 13) % 31) / 31
    length = 0.21 + 0.282 * (1 - r) + 0.111 * cos(a * 7)

    def blade(t, b):
        w = b * 0.042 * (1 - t * t)
        d = r * (0.78 + 0.73 * t * t)
        return (d * cos(a) - w * sin(a), -0.09 + length * (1.94 * t - 1.05 * t * t), d * sin(a) + w * cos(a))

    for j in range(3):
        add(
            [blade(j / 3, -1), blade(j / 3, 1), blade((j + 1) / 3, 1), blade((j + 1) / 3, -1)],
            [(0, 1, 2, 3)],
            ["657642", "92954e", "6c8139", "989747"][i % 4],
        )
    if not i % 4:
        rod(blade(0.9, 0), (r * 1.94 * cos(a), length + 0.129, r * 1.94 * sin(a)), 0.017, "c5ab6a", 4)
save("Pluimgras")
bpy.ops.export_scene.gltf(
    filepath=str(out / "static/game/Provinciehuis.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
