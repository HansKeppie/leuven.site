"""De Smidse at Sluisstraat 10–12. Run with
blender -b --factory-startup --python cities/leuven/bake/smidse.py
"""

from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

concrete, sill, granite = "b3aca2", "aaa9a1", "888887"
brick, dark, green = "a05740", "212327", "344240"
board, gold, stamp = "212532", "e6ba58", "503021"
# Window survey frame. The west and north faces meet at the left corner.
# The built north return drifts 30 cm over its full run.
left, right, length = -9.82, 21.65, 32.7


def north(start):
    move(start, left, 0, 0.02, -pi / 2 + 0.0092)


def elevations(draw):
    draw(left, right, 5, False)
    start = len(vertices)
    draw(-length, 0, 7, True)
    north(start)


def bay(a, b, count):
    span = (b - a - 3.9) / count
    for i in range(count):
        yield i, b - 1.95 - (i + 0.5) * span, span


def masonry(a, b, count, court):
    box((a + b) / 2, 5.13, -0.02, b - a, 10.36, 0.22, brick)
    # The north roof survey dips at the ends. Close behind the parapet.
    if court:
        box((a + b) / 2, 10.30, -0.49, b - a, 0.09, 1.07, "70625a")


elevations(masonry)
save("Smidse_Brick")


def piers(a, b, count, court):
    w, mid = b - a, (a + b) / 2
    for x in (a, b):
        box(x, 4.51, 0.115, 0.34, 9.89, 0.35, concrete)
    for i, x, span in bay(a, b, count):
        box(x + span / 2, 4.5, 0.131, 0.307, 9.86, 0.326, concrete)
        if i == count - 1:
            box(x - span / 2, 4.5, 0.131, 0.307, 9.86, 0.326, concrete)
        doorway = court and i in (1, 2)
        if doorway:
            box(x, 4.694, 0.141, span - 0.285, 0.235, 0.219, concrete)
        else:
            box(x, 0.345, 0.103, span - 0.3, 1.535, 0.196, granite)
            for u in (-1, 1):
                box(x + u * span / 6, 0.531, 0.205, 0.014, 1.063, 0.01, "666361")
            box(x, 0.564, 0.205, span - 0.3, 0.012, 0.01, "666361")
            box(x, 1.128, 0.204, span - 0.288, 0.121, 0.237, sill)
    for x in (a + 0.975, b - 0.975):
        box(x, 0.331, 0.102, 1.65, 1.536, 0.201, granite)
        box(x, 1.128, 0.198, 1.65, 0.121, 0.235, sill)
    for y, h, z, depth, width, colour in (
        (5.749, 0.418, 0.118, 0.235, w, concrete),
        (6.974, 0.108, 0.123, 0.201, w, sill),
        (9.314, 0.335, 0.123, 0.331, w + 0.34, concrete),
        (10.05, 0.193, 0.14, 1.219, w + 1.5, granite),
        (10.274, 0.276, 0.168, 1.205, w + 1.54, concrete),
        (10.424, 0.054, 0.134, 1.343, w + 1.61, "514f4d"),
    ):
        box(mid, y, z, width, h, depth, colour)


elevations(piers)
save("Smidse_Concrete")


def windows(a, b, count, court, frames):
    cols = 6 if court else 9
    for i, x, span in bay(a, b, count):
        doorway = court and i in (1, 2)
        w = span - 0.32
        for bottom, top, rows in [(7.018, 9.19, 3), (3.594, 4.578, 2) if doorway else (1.149, 5.547, 6)]:
            height, y = top - bottom, (top + bottom) / 2
            if frames:
                for j in range(cols + 1):
                    edge = j % 3 == 0
                    box(x + w * (j / cols - 0.5), y, 0.192, 0.063 if edge else 0.029, height,
                        0.089 if edge else 0.064, green)
                for j in range(rows + 1):
                    box(x, bottom + height * (j / rows), 0.191, w, 0.046 if j % 3 else 0.071, 0.082, green)
                if rows == 6:
                    # Operable central sash.
                    for k in (-1, 1):
                        box(x + k * 0.159 * w, bottom + 1.099, 0.231, 0.043, 2.118, 0.054, green)
                    box(x, bottom + 2.156, 0.231, 0.326 * w, 0.045, 0.054, green)
            else:
                for j in range(cols // 3):
                    colour = ("475355", "525f62", "3e4646", "495659")[(i + j + int(bottom)) % 4]
                    box(x + w * ((3 * j + 1.5) / cols - 0.5), y, 0.118, 3 * w / cols, height, 0.039, colour)


elevations(lambda *args: windows(*args, False))
save("Smidse_Glass")
elevations(lambda *args: windows(*args, True))
save("Smidse_Frames")

# Two service doors along the court, each under a two-row transom.
# Stage the right leaf of 12 open to a deep shadow inside the hall.
start = len(vertices)
for i, x, span in bay(-length, 0, 7):
    if i not in (1, 2):
        continue
    box(x, 1.67, 0.108, span - 0.295, 3.942, 0.028, "1a1412")
    for hand in (-1, 1):
        u = x + hand * (span / 2 - 0.354)
        box(u, 1.649, 0.148, 0.384, 3.809, 0.043, "434847")
        for y in (0.66, 1.43, 2.2, 2.97):
            box(u, y, 0.188, 0.384, 0.032, 0.043, green)
        box(u - hand * 0.203, 1.649, 0.174, 0.044, 3.814, 0.129, dark)
        if i == 2 and hand == 1:
            box(x + 1.409, 1.681, 0.172, 0.244, 3.773, 0.086, "353934")
            box(x + 0.693, 3.376, 0.146, 1.378, 0.321, 0.028, "201e1e")
        else:
            box(x + hand * 0.771, 1.643, 0.182, 1.523, 3.813, 0.079, "48514f")
            rod((x + hand * 0.084, 1.15, 0.221), (x + hand * 0.084, 1.15, 0.282), 0.035, "888179")
    box(x, 3.577, 0.195, span - 0.28, 0.104, 0.14, green)
    box(x, -0.046, 0.176, span - 0.30, 0.158, 0.285, sill)
    sign("10" if i == 1 else "12", x + span / 2, 1.55, 0.312, 0.224, 0.187, dark)
for x in (-10.37, -14.57):
    turned(x, 0, 0.5, [(-0.2, 0.201), (0.592, 0.16), (0.65, 0.11)], granite, 12)
north(start)
save("Smidse_Doors")


def badge(x, y, z, radius):
    # Model the workshop emblem in relief. The forge, mallet and sparks
    # are strokes in the dark metal on the gold ground.
    start = len(vertices)
    rod((0, 0, -0.012), (0, 0, 0.006), radius, gold, 56)

    def stroke(points, thickness=0.012):
        for (u, v), (s, t) in zip(points, points[1:]):
            rod((u * radius, v * radius, 0.011), (s * radius, t * radius, 0.011), radius * thickness, stamp, 4)

    stroke([(-0.84, -0.19), (0.69, -0.19), (0.69, -0.27), (0.34, -0.31), (0.19, -0.44),
            (0.21, -0.57), (0.43, -0.69), (0.44, -0.83), (0.24, -0.83), (0, -0.757),
            (-0.23, -0.83), (-0.44, -0.83), (-0.43, -0.73), (-0.203, -0.576), (-0.203, -0.435),
            (-0.58, -0.389), (-0.84, -0.19)])
    stroke([(-0.135, 0.492), (0.017, 0.548), (0.122, 0.259), (-0.024, 0.207), (-0.135, 0.492)])
    stroke([(0.053, 0.439), (0.572, 0.643), (0.611, 0.56), (0.074, 0.373)])
    for i in range(23):
        angle = pi * (i + 1) / 24
        r = 0.72 if i % 2 else 0.83
        if i not in (4, 5, 6, 7):
            stroke([(r * cos(angle), r * sin(angle)), (0.955 * cos(angle), 0.955 * sin(angle))], 0.008)
    sign("De", -radius * 0.229, radius * 0.292, 0.013, radius * 0.195, radius * 0.183, stamp)
    sign("Smidse", 0, radius * 0.013, 0.013, radius * 0.919, radius * 0.295, stamp)
    move(start, x, y, z)


def bracket(x, y):
    box(x, y + 0.42, 0.163, 0.072, 0.923, 0.116, dark)
    box(x, y + 0.863, 1.136, 0.068, 0.081, 2.033, dark)
    rod((x, y, 0.186), (x, y + 0.863, 2.011), 0.029, dark)
    box(x, y + 0.722, 1.764, 0.803, 0.054, 0.083, dark)
    for a in (-1, 1):
        box(x + a * 0.329, y + 0.662, 1.764, 0.099, 0.098, 0.122, dark)


# The street wall carries the tenant list. Do not invent a salon fascia.
x = left + 0.97
box(x, 3.33, 0.129, 1.33, 4.244, 0.049, board)
for i, text in enumerate(("Acco", "Caffee Coiffee", "Floxx", "In The Pocket", "Rossi", "Saja Yoga")):
    sign(text, x, 4.821 - i * 0.432, 0.164, len(text) * 0.071, 0.168, "eccd83")
for k in range(14):
    for side in (-1, 1):
        rod((x + side * 0.623, 1.272 + k * 0.318, 0.151), (x + side * 0.623, 1.272 + k * 0.318, 0.166), 0.016, sill)
badge(x, 1.759, 0.167, 0.474)
bracket(x, 6.074)
save("Smidse_Directory")

# Two readable sides to the disc over number 12.
start = len(vertices)
x = -12.438
bracket(x, 5.364)
for d in (1.306, 1.858):
    rod((x, 5.416, d), (x, 6.18, d), 0.018, dark)
rod((x - 0.059, 4.866, 1.581), (x + 0.059, 4.866, 1.581), 0.676, stamp, 56)
for side in (-1, 1):
    face = len(vertices)
    badge(0, 0, 0, 0.655)
    move(face, x + side * 0.07, 4.866, 1.581, side * pi / 2)
box(-28.698, 6.249, 0.14, 3.498, 1.269, 0.095, board)
sign("De Smidse", -28.698, 6.243, 0.201, 2.279, 0.613, gold)
north(start)
save("Smidse_Anvil")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/DeSmidse.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
