"""Upper floors and roofs on the east side of Monseigneur Ladeuzeplein.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/ladeuze.py
"""

from pathlib import Path
import sys
import bpy
from random import Random

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
out = Path(__file__).resolve().parents[1]
rng = Random(1393)
zinc, slate, iron = "a6a7a5", "383746", "23232c"
limestone, brick, blind = "e1d3bb", "984d39", "645748"
day, glass = "7296b0", "273742"


# Coordinates use the game height datum. Z points out towards the square.
def offset(u):
    return max(0, u - 46.29) * 0.011


def plane(pts, col):
    add(pts, [list(range(len(pts)))], col)


def rooflight(u, y, w, h, side=False):
    def point(x, v, r):
        t = (v - 48.25) / 6.5
        if side:
            return (70.23 + 0.014 * x - 2.85 * t + r, v, -x)
        return (x, v, offset(x) - 3.04 * t + r)

    for border, col, depth in [(0.106, slate, 0.105), (0.068, zinc, 0.125), (0, day, 0.138)]:
        plane(
            [
                point(u + dx * (w * 0.5 + border), y + dy * (h * 0.5 + border), depth)
                for dx, dy in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
            ],
            col,
        )


for x in [5, 8, 11, 14, 32, 35, 38, 41, 44, 48, 64.9]:
    rooflight(x, 52.46, 1.04, 1.64)
for x in [5, 11, 14, 44, 53.35, 55.55, 57.75]:
    rooflight(x, 49.88, 1.15, 1.49)
for x in [2.83, 6.78, 10.72]:
    for y in [49.87, 52.52]:
        rooflight(x, y, 1.34, 1.58, True)

for x in [11.18, 49.89, 62.94]:
    z = offset(x) + 0.4
    w = 1.56
    plane([(x - w, 49.79, z), (x + w, 49.79, z), (x, 53.514, z)], slate)
    for side in (-1, 1):
        a = x + side * w
        plane([(x, 53.58, z + 0.113), (a, 49.7, z + 0.113), (a, 49.7, -2.61), (x, 53.58, -2.61)], slate)
        plane([(a, 49.8, z), (a, 49.8, -1.34), (x, 53.514, -2.55), (x, 53.514, z)], iron)
        rod((x, 53.58, z + 0.11), (a, 49.7, z + 0.11), 0.037, zinc)
        box(x + side * 0.36, 50.84, z + 0.022, 0.63, 1.29, 0.032, glass)
    box(x, 50.86, z + 0.05, 0.067, 1.4, 0.046, zinc)
    box(x, 50.88, z + 0.05, 1.48, 0.06, 0.045, zinc)
    box(x, 49.837, z + 0.036, 3.38, 0.133, 0.227, limestone)
    for side in (-1, 1):
        box(x + side * 1.51, 44.36, z - 0.38, 0.34, 10.76, 0.774, brick)
    for h in [40.47, 43.56, 46.65]:
        box(x, h + 1.47, z - 0.36, 2.875, 2.96, 0.28, iron)
        box(x, h + 1.47, z - 0.21, 2.67, 2.74, 0.06, glass)
        box(x, h, z, 3.14, 0.186, 0.851, limestone)
        for a in range(13):
            box(x + (a - 6) * 0.232, h + 0.52, z + 0.398, 0.033, 0.98, 0.043, iron)
        box(x, h + 1.02, z + 0.398, 2.97, 0.048, 0.045, zinc)

# Recessed balconies below the long horizontal dormer.
for x in [17.12, 21.64, 26.16, 30.68, 35.2, 39.72]:
    box(x, 43.704, 0.18, 4.52, 10.84, 0.422, iron)
    for j in range(3):
        y = 38.62 + 3.457 * j
        box(x, y, 0.6, 4.51, 0.412, 1.089, limestone)
        box(x, y + 0.448, 0.593, 4.43, 0.489, 1.042, blind)
        for k in range(8):
            box(
                x - 1.855 + k * 0.53,
                y + 1.93,
                0.435,
                0.451,
                2.32,
                0.074,
                glass if rng.random() < 0.77 else "43535c",
            )
        for k in range(14):
            box(x - 1.945 + k * 0.299, y + 0.91, 1.084, 0.038, 0.516, 0.051, iron)
        box(x, y + 1.18, 1.084, 4.41, 0.054, 0.072, iron)
    for k in [-1, 1]:
        box(x + k * 2.18, 43.6, 0.65, 0.16, 10.92, 1.12, limestone)
box(28.42, 49.1, 0.56, 27.22, 0.487, 1.312, limestone)
box(23.54, 50.03, -0.52, 13.66, 1.8, 2.551, iron)
box(23.54, 50.91, -0.8, 14.01, 0.22, 3.21, slate)
box(23.54, 51.016, -0.8, 14.04, 0.05, 3.232, zinc)
for x in [2.98, 7.23, 13.9, 45.21, 56.43, 66.55]:
    box(x, 48.20, offset(x) + 0.133, 3.68, 0.22, 0.438, limestone)
for a, b in [(2.45, 46.29), (46.29, 58.11), (58.11, 67.36)]:
    rod((a, 54.785, offset(a) - 3.05), (b, 54.785, offset(b) - 3.05), 0.089, zinc)
rod((67.36, 54.82, -2.78), (67.51, 54.82, -13.82), 0.089, zinc)
# Gravel roof, low skylights and brick ventilators.
for j in range(4):
    for k in range(22):
        box(
            3.976 + 2.928 * k,
            54.774,
            -4.556 - j * 2.606,
            2.922,
            0.037,
            2.6,
            rng.choice(["908375", "8d8073", "8f8276"]),
        )
for x, d in [(10, 12), (21, 8), (21, 12), (38, 12.8), (48, 7.6), (59, 9.43)]:
    box(x, 54.871, -d, 2.05, 0.256, 1.68, iron)
    box(x, 55.015, -d, 1.97, 0.092, 1.57, zinc)
    box(x, 55.09, -d, 1.726, 0.092, 1.321, "b1c0c5")
for x, d in [(6, 8), (16, 7), (17, 11), (26, 8), (39.5, 10), (42, 8), (45, 12), (58, 6), (62, 8), (65, 11)]:
    box(x, 55.27, -d, 1.173, 1.074, 0.89, blind)
    box(x, 55.8, -d, 1.34, 0.097, 1.043, slate)
    box(x, 55.862, -d, 1.24, 0.037, 0.985, zinc)
for x, d in [(30.82, 10.88), (53.54, 10.451)]:
    box(x, 55.55, -d, 5.1, 1.667, 3.912, blind)
    box(x, 56.33, -d, 5.56, 0.158, 4.322, slate)
    for i in [-1.6, 0, 1.6]:
        box(x + i, 55.62, -d + 1.969, 1.44, 0.95, 0.046, glass)
save("LadeuzeDaken")
bpy.ops.export_scene.gltf(
    filepath=str(out / "static/game/Ladeuze.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
