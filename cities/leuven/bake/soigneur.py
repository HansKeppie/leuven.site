"""Café Soigneur, Pater Damiaanplein 2. Run with
blender -b --factory-startup --python cities/leuven/bake/soigneur.py
"""
import sys
from math import cos, hypot, pi, sin
from pathlib import Path
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

width = hypot(11.875, 4.25)
eave = 8.23
bay = width / 5
centres = [i * bay for i in range(-2, 3)]
brick, stone, edge = "a65741", "989796", "bbb8b1"
iron, pane, cornice = "212427", "385571", "efe9d9"

box(0, eave / 2 - 0.3, 0.061, width, eave + 0.6, 0.181, brick)
save("Soigneur_Brick")


def course(x, y, w, rise, h, z, depth, colour):
    """Segmental stone or iron strip along a shallow curved lintel."""
    points = []
    for i in range(-6, 7):
        a = i / 6
        b = y + rise * (1 - a * a)
        for t in (z, z + depth):
            for v in (b, b + h):
                points.append((x + w * a / 2, v, t))
    add(points, [(j + a, j + b, j + c, j + d) for j in range(0, 48, 4)
                 for a, b, c, d in ((2, 6, 7, 3), (0, 4, 6, 2), (3, 7, 5, 1))], colour)


# Five black sashes above five shop openings. The right window and
# the central door come down to the paving. There is no fascia.
box(0, 0, 0.161, width, 0.97, 0.061, "ab9b88")
for s in (-1, 1):
    for i in range(15):
        box((width / 2 - 0.138) * s, -0.273 + i * 0.55, 0.152, 0.276, 0.545, 0.182, stone)
    rod((s * (width / 2 - 0.12), 0, 0.271), (s * (width / 2 - 0.12), 8, 0.271), 0.055, "706c6a")
    box(s * (width / 4 + 0.653), 4.464, 0.21, width / 2 - 1.302, 0.127, 0.221, stone)
course(0, 4.398, 2.62, 0.249, 0.121, 0.174, 0.198, stone)
course(0, 4.503, 2.62, 0.249, 0.044, 0.188, 0.238, edge)
for floor in (0, 1):
    for i, x in enumerate(centres):
        door = not floor and i == 2
        full = not floor and i in (2, 4)
        foot = 4.999 if floor else 0.126 if full else 0.961
        top = 7.387 if floor else 4.029
        w = 1.363 if floor else 1.381 if door else 1.513
        z = 0.205 if door else 0.288
        h = top - foot
        sill = 0.599 if door else 0.376 if not floor else 0.312
        box(x, foot - 0.049, sill / 2, w + 0.336, 0.137, sill, edge)
        back = z if floor else 0.172
        box(x, foot + h / 2 + 0.062, back, w + 0.058, h + 0.124, 0.024, iron)
        if floor:
            box(x, foot + h / 2 + 0.067, z + 0.024, w - 0.091, h - 0.018, 0.016, pane)
        box(x, top - (0.778 if floor else 1.27), z + 0.049, w, 0.118, 0.089, iron)
        for s in (-1, 1):
            box(x + s * (w / 2 + 0.091), foot + h / 2, 0.239, 0.163, h + 0.158, 0.222, stone)
            if door:
                box(x + s * (w / 2 + 0.161), 2.12, 0.341, 0.105, 4.196, 0.111, edge)
            box(x + s * (w / 2 - 0.015), foot + h / 2, z + 0.05, 0.083, h, 0.059, iron)
        course(x, top - 0.067, w + 0.054, 0.122, 0.082, z + 0.018, 0.071, iron)
        course(x, top, w + 0.337, 0.142, 0.177, 0.183, 0.19, stone)
        if door:
            course(x, top + 0.178, w + 0.496, 0.157, 0.074, 0.227, 0.171, edge)
            box(0, 4.218, 0.361, 0.153, 0.269, 0.092, stone)
            box(-0.561, 1.202, 0.349, 0.03, 0.672, 0.034, iron)
            for y in (0.87, 1.53):
                box(-0.561, y, 0.293, 0.03, 0.035, 0.12, iron)
            box(-1.177, 1.4, 0.242, 0.441, 0.726, 0.186, iron)
            box(-1.177, 1.608, 0.346, 0.319, 0.043, 0.052, "101113")

for z, y, h, col in ((0.342, 7.933, 0.083, edge), (0.432, 8.045, 0.185, cornice),
                     (0.569, 8.146, 0.078, edge), (0.621, 8.215, 0.087, cornice)):
    box(0, y, z / 2 - 0.05, width, h, z + 0.1, col)
save("Soigneur_Frame")

# The hipped tile roof rises about 0.93 m per metre behind its eave.
# Sink the cheeks into it so they meet the slope in the overhead view.
for x in (-2.68, 2.68):
    box(x, eave + 1.29, -1.623, 1.485, 1.667, 1.897, "737678")
    box(x, eave + 1.33, -0.64, 1.473, 1.569, 0.131, cornice)
    box(x, eave + 1.342, -0.567, 1.175, 1.355, 0.048, iron)
    box(x, eave + 1.361, -0.54, 1.016, 1.167, 0.025, pane)
    add([(x + u, eave + y, z) for z in (-0.557, -3.08)
         for u, y in ((-0.767, 2.069), (0.767, 2.069), (0, 2.674))],
        [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)], "6d6c6d")
    add([(x + u, eave + y, -0.536) for u, y in ((-0.729, 2.061), (0.729, 2.061), (0, 2.622))],
        [(0, 1, 2)], cornice)
    for s in (-1, 1):
        box(x + s * 0.391, eave + 2.367, -0.512, 1.031, 0.098, 0.103, edge, -s * 0.652)
save("Soigneur_Dormers")

# Shallow lit interiors behind the glazing. Keep the hanging road bike
# in the left window rather than adding an obstacle to the pavement.
for i, x in enumerate(centres):
    z = 0.244 if i == 2 else 0.328
    bottom = 0.213 if i in (2, 4) else 1.044
    w = 1.258 if i == 2 else 1.394
    box(x, (bottom + 4.075) / 2, z - 0.001, w, 4.075 - bottom, 0.009, "ffffff")
save("Soigneur_Glas")

for i, x in enumerate(centres):
    z = 0.196
    w = 1.26 if i == 2 else 1.397
    bottom = 0.209 if i in (2, 4) else 1.039
    box(x, (bottom + 4.079) / 2, z, w, 4.079 - bottom, 0.006, "9e7954" if i == 1 else "624736")
    box(x, 3.402, z + 0.004, w, 1.347, 0.002, "463630")
    if i == 3:
        for j in (0, 1):
            box(x, 1.369 + 0.438 * j, 0.219, w, 0.071, 0.021, "37261f")
            for k in range(6):
                col = ("ad8350", "857636", "442a19")[(i + j + k) % 3]
                box(x - 0.49 + k * 0.19, 1.5 + 0.438 * j, 0.213, 0.104, 0.188, 0.015, col)
                box(x - 0.49 + k * 0.19, 1.629 + 0.438 * j, 0.213, 0.044, 0.089, 0.013, col)
                box(x - 0.49 + k * 0.19, 1.5 + 0.438 * j, 0.224, 0.104, 0.065, 0.002, "c9ae85")
    elif i == 2:
        box(x, 0.719, 0.213, w, 1.009, 0.017, "392921")
        for j in range(9):
            box(x + (j-4)*0.141, 0.719, 0.224, 0.119, 1.009, 0.004, "5f3723")
        box(x, 1.234, 0.222, w, 0.068, 0.01, "b86f3e")
    elif i == 0:
        # Pale espresso machine and a stack of cups.
        box(x, 1.186, 0.235, w, 0.292, 0.027, "392921")
        box(x, 1.327, 0.249, w, 0.044, 0.041, "b78547")
        box(x - 0.04, 1.536, 0.241, 0.915, 0.394, 0.068, "aaa59d")
        box(x - 0.04, 1.508, 0.277, 0.828, 0.157, 0.029, "30211c")
        for j in range(5):
            box(x - 0.36 + j * 0.124, 1.789, 0.254, 0.083, 0.117, 0.041, "e3dbca")
    elif i == 4:
        box(x, 0.993, 0.243, w, 0.061, 0.068, "c4854a")
        for s in (-1, 1):
            box(x + s * 0.419, 0.58, 0.242, 0.085, 0.755, 0.028, "322119")
            box(x + s * 0.389, 0.662, 0.27, 0.441, 0.077, 0.054, "855133")
            for j in (-1, 1):
                box(x + s * 0.389 + j * 0.138, 0.41, 0.263, 0.04, 0.412, 0.022, "37261f")
    if i in (0, 3, 4):
        box(x, 2.608, 0.257, 0.013, 1.209, 0.013, "39231a")
        oval(x, 2.107, 0.257, 0.142, 0.084, 0.052, "ffde93")
save("Soigneur_Counter")


def line(points, stroke, colour):
    for (x, y), (a, b) in zip(points, points[1:]):
        dx, dy = a - x, b - y
        t = stroke / hypot(dx, dy)
        add([(u + s * dy * t, v - s * dx * t, 0.259) for s in (-1, 1)
             for u, v in ((x, y), (a, b))], [(0, 1, 3, 2)], colour)


for x in (-bay - 0.411, -bay + 0.389):
    line([(x + 0.249 * cos(i * pi / 14), 1.865 + 0.249 * sin(i * pi / 14)) for i in range(29)],
         0.012, "231e1a")
    for j in range(5):
        a, b = 0.242 * cos(j * pi / 5), 0.242 * sin(j * pi / 5)
        line([(x - a, 1.865 - b), (x + a, 1.865 + b)], 0.003, "786052")
for path in [[(-0.411, 1.865), (-0.141, 2.209), (0.219, 2.209), (0.389, 1.865)],
             [(-0.411, 1.865), (-0.043, 1.827), (-0.168, 2.302)],
             [(-0.043, 1.827), (0.242, 2.157)],
             [(-0.271, 2.292), (-0.086, 2.292)], [(0.221, 2.222), (0.312, 2.29),
                 (0.373, 2.256), (0.378, 2.177), (0.319, 2.148)]]:
    line([(x - bay, y) for x, y in path], 0.014, "30211c")
save("Soigneur_Bicycle")

# Italic white lettering, curled handlebars, little coffee cup on the
# left half of the glass. The door is shown closed.
white = "fffcef"
sign("SOIGNEUR", 0.033, 1.758, 0.258, 0.824, 0.139, white)
for i, (x, y, z) in enumerate(vertices):
    vertices[i] = (x + (z - 1.758) * 0.225, y, z)
for s in (-1, 1):
    x = -0.23 + s * 0.216
    points = [(x + s * 0.047 * cos(i * pi / 9), 1.936 - 0.062 * sin(i * pi / 9), 0.259)
              for i in range(-4, 5)]
    for a, b in zip(points, points[1:]):
        rod(a, b, 0.017, white)
        oval(*a, 0.016, 0.016, 0.012, white, 6)
    rod(points[0], (-0.23, 1.994, 0.259), 0.017, white)
rod((-0.076, 2.002, 0.259), (-0.076, 2.127, 0.259), 0.013, white)
oval(-0.076, 2.175, 0.259, 0.052, 0.045, 0.009, white)
rod((-0.131, 2.197, 0.259), (-0.025, 2.222, 0.259), 0.009, white)
save("Soigneur_Letters")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Soigneur.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
