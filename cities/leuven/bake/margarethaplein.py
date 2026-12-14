"""Wind screens and stainless steel canopy beside the Vrijheidsboom.
+X runs up the slope towards Diestsestraat. Benches and paving are placed
in the game. Dimensions estimated from the winter aerial and Infosteel.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/margarethaplein.py
"""

from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, turned, sign, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
steel, edge, white, grey = "839395", "b8c5c6", "f3ede0", "424b4c"


def screen(u):
    return -1.304 + 0.0095 * u * u


def h(u):
    return 0.046 * u


def roof(u, v):
    # Shallow twist and swept ends, set back from the bus lane.
    return (u, h(u) + 3.426 + 0.07 * v + 0.066 * cos(u * 0.317), screen(u) + v)


def wall(u, y):
    return (u, h(u) + y, screen(u))


for s in (-1, 1):
    for k in (2.5, 7.5):
        u = s * k
        d = screen(u) + 0.181
        turned(
            u,
            h(u),
            d,
            [(-0.23, 0.158), (0.154, 0.158), (0.187, 0.119), (2.425, 0.119), (2.858, 0.08)],
            steel,
            12,
        )
        for v in [-0.58, 2.795]:
            for dx in [-1.25, 1.25]:
                rod((u, h(u) + 2.53, d), roof(u + dx, v), 0.048, steel)
                rod((u, h(u) + 2.122, d), roof(u + dx, 0.41), 0.033, edge)
        for y in (1.078, 2.35, 2.52):
            turned(u, h(u) + y, d, [(0, 0.13), (0.057, 0.13)], edge)
    for i in range(9):
        u = s * (1.25 + i * 1.042)
        rod(wall(u, 0.105), wall(u, 2.412), 0.029, steel)
        if i == 8:
            continue
        w = u + s * 1.042
        for y in (0.16, 2.408):
            rod(wall(u, y), wall(w, y), 0.04, edge)
        for y in (1.08, 1.48):
            for j in range(5):
                x = u + s * (j + 0.5) * 0.2084
                rod(wall(x - 0.055, y), wall(x + 0.055, y), 0.018, white)
for i in range(19):
    u = -11.25 + i * 1.25
    rod(roof(u, -0.58), roof(u, 2.943), 0.033, edge)
    if i == 18:
        continue
    for v in (-0.58, 0.41, 1.675, 2.943):
        rod(roof(u, v), roof(u + 1.25, v), 0.047 if v in (-0.58, 2.943) else 0.027, steel)
save("Luifel")
for i in range(18):
    u = -11.25 + i * 1.25
    for a, b in [(-0.58, 0.41), (0.41, 1.675), (1.675, 2.943)]:
        add(
            [roof(u, a), roof(u, b), roof(u + 1.25, b), roof(u + 1.25, a)],
            [(0, 1, 2), (2, 3, 0)],
            "b9e8ef",
        )
for s in (-1, 1):
    for i in range(8):
        u = s * (1.25 + i * 1.042)
        w = u + s * 1.042
        add([wall(u, 0.16), wall(w, 0.16), wall(w, 2.41), wall(u, 2.41)], [(0, 1, 2, 3)], "99c4ca")
save("Windscherm")

# Double-sided platform name under the canopy.
for u in [-7.5, 7.5]:
    y = h(u) + 2.787
    d = screen(u) + 1.909
    for off in (-1.68, 1.68):
        rod((u + off, y + 0.13, d), roof(u + off, d - screen(u + off)), 0.023, grey)
    box(u, y, d, 4.082, 0.514, 0.116, grey)
    for s in (-1, 1):
        a = 0 if s == 1 else pi
        box(u - s * 1.752, y, d + 0.066 * s, 0.471, 0.447, 0.021, "f9c632")
        sign("B", u - s * 1.752, y, d + 0.089 * s, 0.193, 0.292, grey, a)
        sign("Rector De Somerplein", u + s * 0.253, y, d + 0.079 * s, 3.015, 0.255, white, a)
save("Perron_B")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Margarethaplein.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
