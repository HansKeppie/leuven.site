"""Entrance to the Kessel-Lo sports complex, from the N2 to the club gate.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/sportpleinpad.py
"""

import sys
from math import cos, sin, pi
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, save, sign

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
steel, zinc, green, white = "3b4748", "a7afa9", "006857", "f9f7e9"
red, dark, brick, tile = "a6202c", "243438", "ae4c31", "c79c54"


def arrow(x, y, z, angle, colour):
    points = [
        (-0.14, -0.037),
        (0.008, -0.037),
        (0.008, -0.107),
        (0.145, 0),
        (0.008, 0.107),
        (0.008, 0.037),
        (-0.14, 0.037),
    ]
    add(
        [
            (x + u * cos(angle) - v * sin(angle), y + u * sin(angle) + v * cos(angle), z)
            for u, v in points
        ],
        [(0, 1, 5, 6), (2, 3, 4)],
        colour,
    )


def posts(width, height):
    for side in (-1, 1):
        x = side * (width / 2 - 0.16)
        rod((x, -0.12, 0), (x, height, 0), 0.046, zinc, 10)
        box(x, 0.04, 0, 0.19, 0.15, 0.19, steel)
        box(x, 0.125, 0, 0.16, 0.03, 0.16, zinc)


# A two-sided street blade and a direction board, on the same pair of poles.
posts(2.18, 2.73)
box(0, 2.526, 0, 2.18, 0.4, 0.136, "1c476c")
box(0, 1.738, 0, 2.18, 1.024, 0.139, white)
box(0, 2.038, 0, 2.18, 0.424, 0.155, green)
for side, angle in ((1, 0), (-1, pi)):
    sign("Sportpleinpad", 0, 2.53, 0.071 * side, 1.83, 0.218, white, angle)
    sign("Sportcomplex", 0, 2.045, 0.082 * side, 1.79, 0.215, white, angle)
    sign("Kessel-Lo", -0.238, 1.555, 0.074 * side, 1.32, 0.219, dark, angle)
    arrow(0.765, 1.555, 0.076 * side, 0, green)
save("Sportpleinpad")

# Face the approaching cyclist. The hall and its bicycle stands are on the right.
posts(1.88, 2.65)
for i, (label, colour, direction) in enumerate(
    (
        ("Atletiekpiste", red, pi / 2),
        ("Sporthal", green, 0),
        ("Fietsen", green, 0),
        ("Sportpleinpad", "2c6292", pi),
    )
):
    y = 2.47 - i * 0.421
    box(0, y, 0, 1.88, 0.373, 0.122, colour)
    sign(label, -0.167 if direction != pi else 0.171, y, 0.066, 1.29, 0.168, white)
    arrow(0.715 if direction != pi else -0.715, y, 0.068, direction, white)
    for x in (-0.77, 0.77):
        box(x, y, -0.089, 0.154, 0.172, 0.07, zinc)
save("Wegwijzer")

posts(2.38, 2.82)
box(0, 1.797, 0, 2.38, 2.13, 0.14, steel)
box(0, 1.789, 0.073, 2.316, 2.061, 0.026, white)
box(0, 2.536, 0.087, 2.316, 0.573, 0.03, red)
sign("DCLA", 0, 2.536, 0.105, 1.31, 0.343, white)
sign("ATLETIEKARENA", 0, 2.011, 0.092, 2.01, 0.172, dark)
sign("GASTON ROELANTS", 0, 1.673, 0.092, 2.095, 0.197, red)
box(0, 1.126, 0.089, 2.316, 0.437, 0.028, green)
sign("De Elfkamper", -0.191, 1.135, 0.108, 1.581, 0.202, white)
arrow(0.907, 1.135, 0.11, pi / 2, white)
save("Atletiekarena")

# The open gate is modelled in two instances, with its hinge at the origin.
box(0, 1.01, 0, 0.16, 2.22, 0.16, green)
box(0, 2.12, 0, 0.173, 0.039, 0.173, steel)
for y in (0.22, 1.85):
    rod((0, y - 0.06, 0.127), (0, y + 0.06, 0.127), 0.041, zinc)
    box(0, y, 1.469, 0.076, 0.073, 2.718, green)
for j in range(22):
    box(0, 1.04, 0.186 + j * 0.124, 0.029, 1.632, 0.029, green)
for z in (0.186, 2.79):
    box(0, 1.04, z, 0.083, 1.714, 0.08, green)
rod((0, 0.256, 0.172), (0, 1.815, 2.796), 0.025, green)
box(0, 1.11, 2.781, 0.137, 0.242, 0.113, steel)
box(0, 1.128, 2.739, 0.16, 0.061, 0.084, white)
save("Toegangshek")

# Brick vestibule and ochre portal on the rack side of the hall.
box(0, 2.044, -0.19, 7.98, 4.59, 0.66, tile)
box(0, 4.331, -0.058, 7.974, 0.131, 0.693, zinc)
box(2.562, 2.033, 0.162, 2.794, 4.373, 0.514, brick)
for j in range(47):
    box(2.564, j * 0.09, 0.421, 2.78, 0.008, 0.005, "8e4834")
box(-1.398, 1.689, 0.164, 4.997, 3.407, 0.096, "375059")
for j in range(6):
    x = -3.878 + j * 0.994
    box(x, 1.681, 0.224, 0.059, 3.383, 0.059, steel)
    box(x, 1.704, 0.258, 0.021, 3.372, 0.022, zinc)
for y in (0.136, 2.291, 3.358):
    box(-1.394, y, 0.227, 5.032, 0.073, 0.06, steel)
for x in (-1.023, -0.785):
    rod((x, 0.913, 0.319), (x, 1.518, 0.319), 0.022, zinc)
    for y in (0.931, 1.502):
        rod((x, y, 0.256), (x, y, 0.321), 0.022, zinc)
for x in (-2.016, 0.226):
    box(x, 1.649, 0.399, 0.223, 3.692, 0.499, "dfb56c")
box(-0.895, 3.355, 0.362, 2.468, 0.318, 0.593, "e0b573")
box(-0.895, 2.836, 0.251, 1.954, 0.488, 0.089, dark)
sign("SPORTHAL", -0.895, 2.838, 0.3, 1.609, 0.196, white)
save("Sporthal")

bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Sportpleinpad.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
