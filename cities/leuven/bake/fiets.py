"""Blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/fiets.py

Leuven city bicycle. Local +Z points forward on both bicycle and player.
Wheel and crank origins line up with the riding pose in survivorRun.ts.
"""

from pathlib import Path
from math import sin, cos, pi
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import box, rod, oval, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
blue, dark, iron, chrome = "1976c1", "145892", "303236", "c0c6c7"
orange, amber, white = "ed7a25", "ffc254", "f7f0dd"


def line(points, radius, colour, sides=10):
    for a, b in zip(points, points[1:]):
        rod(a, b, radius, colour, sides)
    for p in points[1:-1]:
        oval(*p, radius, radius, radius, colour, 8)


def ring(x, y, z, r, thickness, c, start=0, end=2 * pi, n=48):
    pts = [
        (x, y + r * cos(start + (end - start) * i / n), z + r * sin(start + (end - start) * i / n))
        for i in range(n + 1)
    ]
    for a, b in zip(pts, pts[1:]):
        rod(a, b, thickness, c, 8)


# Two instanced, independently rotating wheels. Offset spoke pairs from the
# left and right hub flanges so they cross before reaching the rim.
ring(0, 0, 0, 0.319, 0.025, "25282b", n=64)
ring(0, 0, 0, 0.293, 0.012, orange)
for s in (-1, 1):
    ring(0.019 * s, 0, 0, 0.312, 0.0031, white)
    for i in range(16):
        t = (2 * i + (s + 1) / 2) * pi / 16
        b = t + (0.54 if i % 2 else -0.54)
        rod((s * 0.039, 0.043 * cos(b), 0.043 * sin(b)), (0, 0.29 * cos(t), 0.29 * sin(t)), 0.0024, chrome, 5)
    box(0, 0.18 * s, 0, 0.021, 0.081, 0.017, amber)
rod((-0.048, 0, 0), (0.048, 0, 0), 0.044, "898f93", 20)
save("Wiel")

# Low step-through frame, chainguard and satin grey mudguards.
line(
    [
        (0, 0.894, -0.164),
        (0, 0.311, 0),
        (0, 0.314, 0.087),
        (0, 0.358, 0.169),
        (0, 0.514, 0.295),
        (0, 0.897, 0.389),
    ],
    0.039,
    blue,
    16,
)
rod((0, 0.761, 0.35), (0, 1.016, 0.428), 0.057, blue, 16)
rod((0, 0.644, -0.097), (0, 0.915, -0.171), 0.026, chrome)
for s in (-1, 1):
    x = 0.065 * s
    line([(0, 0.737, -0.117), (x, 0.345, -0.53), (x, 0.303, 0)], 0.017, blue)
    line(
        [(x, 0.341, -0.53), (s * 0.155, 0.753, -0.676), (s * 0.15, 0.754, -0.321), (x, 0.341, -0.53)],
        0.012,
        dark,
    )
    rod((x, 0.344, -0.53), (x, 0.51, -0.85), 0.006, chrome)
ring(0, 0.344, -0.53, 0.39, 0.029, blue, -1.62, 1.17, 31)
oval(0, 0.848, -0.169, 0.087, 0.039, 0.159, "262326", 18)
oval(0, 0.85, -0.094, 0.047, 0.03, 0.118, "302d30", 14)
rod((-0.084, 0.317, 0), (-0.052, 0.317, 0), 0.12, dark, 28)
for y in (0.238, 0.408):
    rod((-0.067, y, 0), (-0.067, 0.345 + (y - 0.32) * 0.65, -0.53), 0.011, iron)
box(-0.074, 0.421, -0.253, 0.034, 0.064, 0.571, blue)
for s in (-1, 1):
    x = s * 0.133
    box(x, 0.682, -0.54, 0.034, 0.172, 0.475, white)
    box(s * 0.151, 0.706, -0.54, 0.006, 0.097, 0.434, blue)
    box(s * 0.151, 0.633, -0.54, 0.006, 0.029, 0.434, orange)
    for j in range(5):
        box(s * 0.155, 0.705, -0.54 + (j - 2) * 0.034, 0.006, 0.05 - 0.006 * j, 0.013, white)
# Basket with a spring bar, rear reflector and open wire mesh.
box(0, 0.775, -0.543, 0.37, 0.025, 0.507, dark)
for y in [0.795, 0.904, 1.013]:
    w = 0.178 + (y - 0.775) * 0.125
    for s in (-1, 1):
        rod((s * w, y, -0.793), (s * w, y, -0.302), 0.008, blue)
        rod((-w, y, -0.547 + s * 0.246), (w, y, -0.547 + s * 0.246), 0.009, blue)
for s in [-1, 1]:
    for j in range(10):
        z = -0.793 + j * 0.0545
        rod((s * 0.18, 0.787, z), (s * 0.208, 1.014, z), 0.005, blue)
    for j in range(7):
        z = -0.547 + s * 0.246
        rod(((j - 3) * 0.06, 0.784, z), ((j - 3) * 0.069, 1.012, z), 0.005, blue)
rod((-0.21, 1.018, -0.53), (0.21, 1.018, -0.53), 0.015, orange)
box(0, 0.731, -0.806, 0.161, 0.069, 0.021, iron)
box(0, 0.732, -0.821, 0.137, 0.048, 0.014, "f43927")
save("Kader")

# Swept-back bars and curved front fork, pivot at the front axle.
for s in [-1, 1]:
    rod((s * 0.053, 0, 0), (s * 0.033, 0.537, -0.169), 0.017, blue)
    rod((s * 0.048, 0.013, 0), (s * 0.033, 0.19, 0.319), 0.006, chrome)
    line(
        [(0, 0.779, -0.122), (s * 0.146, 0.79, -0.127), (s * 0.223, 0.813, -0.182), (s * 0.272, 0.81, -0.24)],
        0.013,
        chrome,
    )
    rod((s * 0.216, 0.813, -0.181), (s * 0.292, 0.808, -0.275), 0.021, iron, 14)
    oval(s * 0.196, 0.801, -0.162, 0.018, 0.021, 0.03, iron)
    rod((s * 0.189, 0.819, -0.16), (s * 0.299, 0.814, -0.181), 0.006, chrome)
    line(
        [
            (s * 0.19, 0.797, -0.153),
            (s * 0.173, 0.691, 0.027),
            (s * 0.084, 0.567, 0.048),
            (0.017, 0.432, -0.097),
        ],
        0.0037,
        iron,
        6,
    )
rod((0, 0.625, -0.144), (0, 0.784, -0.122), 0.023, chrome)
ring(0, 0, 0, 0.389, 0.029, blue, -1.087, 0.687, 24)
oval(-0.165, 0.821, -0.14, 0.033, 0.026, 0.034, chrome)
rod((0, 0.53, -0.147), (0, 0.476, -0.014), 0.018, iron)
rod((0, 0.476, -0.037), (0, 0.476, 0.017), 0.051, iron)
rod((0, 0.476, 0.018), (0, 0.476, 0.028), 0.045, white, 16)
save("Vork")

rod((-0.105, 0, 0), (0.105, 0, 0), 0.023, chrome)
for s in (-1, 1):
    rod((s * 0.097, 0, 0), (s * 0.097, s * 0.153, 0), 0.014, chrome)
    rod((s * 0.097, s * 0.153, 0), (s * 0.182, s * 0.153, 0), 0.008, iron)
save("Kruk")
box(0, 0, 0, 0.106, 0.022, 0.086, iron)
for z in [-0.043, 0.043]:
    box(0, 0, z, 0.074, 0.013, 0.004, orange)
save("Pedaal")
bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Fiets.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
