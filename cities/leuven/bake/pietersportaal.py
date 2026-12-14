"""Sint-Pieterskerk, south transept seen across Grote Markt.

Origin and finished grades in shared/pieterskerk.ts. The south gable steps
back to the ridge of sint_pieterskerk.py. References in ROAM.md.
blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/pietersportaal.py
"""

from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, turned, oval, sign, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
stone, cream, grey, shade = "d4c6a9", "eadfc9", "b5a992", "998973"
iron, gilt, brass = "302e2c", "f5c858", "b98942"


# Stone joints follow a shallow crossfall at the foot of the approach.
def paving(x, d):
    return 0.256 + (0.058 + 0.0362 * x - 0.256) * (d - 1.96) / 4.14


for row in range(12):
    d = 1.96 + row * 0.345
    for i in range(-4, 5):
        a, b = max(-2.58, (i - 0.5) * 0.645), min(2.58, (i + 0.5) * 0.645)
        add(
            [(x, paving(x, v), v) for x, v in [(a, d), (a, d + 0.345), (b, d + 0.345), (b, d)]],
            [(0, 1, 2), (2, 3, 0)],
            ("97938a", "a6a199", "a09c91", "99968d")[(3 * i + row + row // 3) % 4],
        )
for d, h in [(1.96, 0.313), (1.54, 0.37)]:
    box(0, h - 0.101, (0.36 + d) / 2, 5.16, 0.202, d - 0.36, "89867d")
    box(0, h - 0.024, d - 0.005, 5.16, 0.046, 0.023, "b3ada3")
save("Dorpels")


def line(pts, r, col, n=6):
    for a, b in zip(pts, pts[1:]):
        rod(a, b, r, col, n)


def arch(x, spring, w, rise, z, base=None, pointed=True, n=16):
    pts = []
    if base is not None:
        pts.append((x + w, base, z))
    for i in range(n + 1):
        a = pi * i / n
        k = sin(a)
        h = k * (0.55 + 0.45 * (1 - abs(cos(a)))) if pointed else k
        pts.append((x + w * cos(a), spring + rise * h, z))
    if base is not None:
        pts.append((x - w, base, z))
    return pts


def panel(pts, col):
    add(pts, [list(range(len(pts)))], col)


def ring(x, y, z, r, thick, col, n=32):
    line(
        [(x + r * cos(2 * pi * i / n), y + r * sin(2 * pi * i / n), z) for i in range(n + 1)],
        thick,
        col,
    )


# Straight transept wall and the recessed, slightly off-centre gable.
box(0, 12.24, -0.83, 11.86, 25.24, 2.4, stone)
add(
    [(-6.43, 24.56, z) for z in (-1.84, -1.47)]
    + [(5.71, 24.56, z) for z in (-1.84, -1.47)]
    + [(-0.84, 36.46, z) for z in (-1.84, -1.47)],
    [(1, 3, 5), (0, 4, 2), (1, 5, 4, 0), (3, 2, 4, 5), (0, 2, 3, 1)],
    stone,
)
for x in (-6.43, 5.71):
    rod((x, 24.56, -1.435), (-0.84, 36.46, -1.435), 0.156, cream, 8)
    for i in range(1, 9):
        t = i / 9
        oval(x * (1 - t) - 0.84 * t, 24.56 + 11.9 * t, -1.43, 0.235, 0.234, 0.236, grey, 7)
for y in (10.84, 11.62, 23.98, 24.69, 24.87):
    box(0, y, 0.395, 11.84, 0.151, 0.239, cream)
for side in [-1, 1]:
    # The outer buttresses carry a tall blank niche under a pointed hood.
    x = side * 5.08
    for bottom, top, w, z in [
        (-0.29, 6.65, 1.71, 1.43),
        (6.65, 11.18, 1.58, 1.211),
        (11.18, 17.1, 1.42, 0.97),
        (17.1, 25.73, 1.21, 0.842),
    ]:
        box(x, (bottom + top) / 2, z / 2 - 0.14, w, top - bottom, z + 0.28, stone)
        for y in [bottom + 0.22, top - 0.12]:
            box(x, y, z / 2, w + 0.096, 0.134, z + 0.143, cream)
        box(x, top - 0.23, z / 2, w + 0.048, 0.09, z + 0.062, grey)
    panel(arch(x, 23.11, 0.361, 0.798, 0.872, 17.46), shade)
    line(arch(x, 23.11, 0.401, 0.821, 0.931, 17.46), 0.055, cream)
    for off in (-0.43, 0.43):
        turned(
            x + off,
            17.31,
            0.939,
            [(0, 0.11), (0.14, 0.14), (0.21, 0.081), (5.9, 0.081), (6.11, 0.15)],
            cream,
            8,
        )
    # Freestanding side walls, recessed panels and fluted jambs.
    x = side * 2.88
    box(x, 1.84, 3.202, 0.657, 4.24, 5.45, stone)
    box(x, 0.49, 3.2, 0.856, 0.535, 5.55, grey)
    for y in (0.806, 1.123, 3.95):
        box(x, y, 3.2, 0.799, 0.117, 5.55, cream)
    for i in range(7):
        d = 1.2 + 0.717 * i
        for sign_x in (-1, 1):
            box(x + 0.337 * sign_x, 2.504, d + 0.335, 0.024, 2.592, 0.508, grey)
            turned(
                x + 0.349 * sign_x,
                1.16,
                d,
                [
                    (0, 0.128),
                    (0.094, 0.128),
                    (0.197, 0.068),
                    (2.501, 0.068),
                    (2.6, 0.105),
                    (2.735, 0.095),
                ],
                cream,
                8,
            )
        box(x, 3.96, d, 0.93, 0.381, 0.258, cream)
    for d in (1.14, 5.75):
        box(x, 1.997, d, 0.914, 4.219, 0.463, stone)
        box(x, 0.99, d, 0.976, 0.14, 0.552, cream)
        box(x, 4.069, d, 1, 0.181, 0.558, cream)

# Four deep orders frame the two doors and blind tracery of the tympanum.
panel(arch(0, 6.43, 2.56, 3.31, 0.393, 0.11), grey)
for i in range(4):
    pts = arch(0, 6.43, 1.945 + i * 0.224, 2.521 + i * 0.255, 0.601 + 0.172 * i, 0.18)
    line(pts, 0.134, stone if i % 2 else cream, 8)
    if i:
        add(
            prev + pts,
            [(j, j + 1, j + 1 + len(pts), j + len(pts)) for j in range(len(pts) - 1)],
            shade if i == 1 else grey,
        )
    prev = pts
box(0, 4.704, 0.633, 0.504, 8.666, 0.498, stone)
for side in [-1, 1]:
    x = side * 1.04
    line(arch(x, 3.017, 0.828, 0.536, 0.823, 0.37, False), 0.109, cream, 8)
    box(x, 3.681, 0.657, 1.813, 0.206, 0.573, cream)
    box(x, 3.827, 0.581, 1.873, 0.085, 0.418, shade)
    for i in range(2):
        u = side * (0.654 + 0.827 * i)
        line(arch(u, 6.35, 0.394, 0.91 + 0.58 * (1 - i), 0.527, 3.87), 0.049, stone)
        box(u, 5.526, 0.471, 0.75, 3.301, 0.11, stone)
        box(u, 5.677, 0.534, 0.672, 0.42, 0.019, "9a725f")
        for a in range(4):
            for b in range(2):
                box(u + (a - 1.5) * 0.161, 5.586 + 0.18 * b, 0.55, 0.09, 0.09, 0.018, stone, pi / 4)
    line(arch(x, 6.35, 0.817, 2.11, 0.643, 3.89), 0.079, cream)
    ring(side * 0.851, 7.56, 0.618, 0.243, 0.043, stone, 12)
for side in (-1, 1):
    turned(
        side * 0.203,
        0.36,
        0.922,
        [(0, 0.097), (0.74, 0.097), (0.81, 0.057), (3.149, 0.057), (3.266, 0.091)],
        cream,
        8,
    )

# Six lights, cusped heads, three quatrefoils and a stone balustrade.
for i in range(3):
    line(
        arch(0, 17.22, 2.915 + i * 0.156, 4.73 + i * 0.19, 0.563 + i * 0.129, 11.78),
        0.083,
        cream if i != 1 else grey,
        8,
    )
box(0, 11.731, 0.628, 6.741, 0.177, 0.634, cream)
for i in range(-3, 4):
    x = 0.965 * i
    box(x, 14.61, 0.611, 0.113 if i else 0.183, 5.712, 0.289, cream)
    if i < 3:
        line(arch(x + 0.4825, 17.211, 0.4825, 0.81, 0.688), 0.053, cream)
        ring(x + 0.4825, 18.272, 0.669, 0.215, 0.041, stone, 12)
for x, y in [(-1.41, 19.147), (1.41, 19.147), (0, 20.687), (0, 18.228)]:
    ring(x, y, 0.703, 0.811, 0.069, cream, 20)
    for i in range(4):
        a = i * pi / 2
        ring(x + 0.393 * cos(a), y + 0.393 * sin(a), 0.69, 0.351, 0.041, stone, 12)
for side in (-1, 1):
    line(arch(side * 1.446, 17.247, 1.446, 3.159, 0.698), 0.059, cream)
for i in range(-7, 8):
    x = i * 0.611
    box(x, 25.371, 0.188, 0.104, 1.006, 0.386, stone)
    if i < 7:
        line(arch(x + 0.3055, 25.409, 0.31, 0.361, 0.29), 0.048, cream)
box(0, 25.922, 0.174, 9.562, 0.172, 0.536, cream)
save("Zuidportaal")

panel(arch(0, 17.22, 2.911, 4.73, 0.446, 11.798), "283e4a")
for i in range(-3, 3):
    for j in range(1, 4):
        box((i + j / 4) * 0.965, 14.585, 0.486, 0.015, 5.51, 0.018, "53616a")
for i in range(1, 19):
    box(0, 11.8 + 0.293 * i, 0.501, 5.79, 0.019, 0.021, "556066")
save("Maaswerkglas")

for side in [-1, 1]:
    x = 1.04 * side
    panel(arch(x, 3.012, 0.806, 0.542, 0.632, 0.299, False), "493029")
    for j in range(12):
        dx = (j - 5.5) * 0.126
        h = 2.633 + 0.517 * (1 - (dx / 0.8) ** 2) ** 0.5
        box(
            x + dx,
            0.37 + h / 2,
            0.661,
            0.119,
            h,
            0.044,
            ("673e27", "754a32", "62402b", "6e422b")[j % 4],
        )
    for h in [0.66, 1.279, 1.816, 2.326, 2.869]:
        for st in [-1, 1]:
            box(x + st * 0.388, h, 0.71, 0.741, 0.103, 0.057, iron)
            for i in range(3):
                oval(x + st * (0.097 + i * 0.26), h, 0.748, 0.019, 0.019, 0.02, "938173", 6)
    for dx in [-0.737, 0, 0.737]:
        box(x + dx, 1.713, 0.699, 0.038, 2.681, 0.018, iron)
    ring(x - 0.128, 1.493, 0.783, 0.088, 0.016, brass, 16)
    oval(x - 0.128, 1.582, 0.752, 0.048, 0.045, 0.086, gilt, 8)
save("Eiken_deuren")

# Black clock face with raised Roman numerals and gilded outlines.
cx, cy = -0.536, 29.835
rod((cx, cy, -1.55), (cx, cy, -1.084), 1.955, "25262b", 64)
for r, w, col in [
    (1.908, 0.076, brass),
    (1.796, 0.04, gilt),
    (1.681, 0.032, gilt),
    (1.123, 0.04, gilt),
    (0.993, 0.018, brass),
]:
    ring(cx, cy, -1.034, r, w, col, 48)
for i, numeral in enumerate(
    ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"]
):
    a = pi * i / 6
    sign(
        numeral,
        cx + 1.395 * sin(a),
        cy + 1.395 * cos(a),
        -1.026,
        0.111 * len(numeral) + 0.11,
        0.352,
        gilt,
    )
    a += pi / 12
    box(cx + 1.395 * sin(a), cy + 1.395 * cos(a), -1.02, 0.101, 0.101, 0.043, gilt, pi / 4)
for a, r, w in [(-1.169, 0.966, 0.072), (2.593, 1.656, 0.041)]:
    rod((cx, cy, -0.954), (cx + r * sin(a), cy + r * cos(a), -0.954), w, gilt, 8)
    box(cx + r * sin(a) * 0.839, cy + r * cos(a) * 0.839, -0.94, 0.163, 0.163, 0.074, gilt, pi / 4)
rod((cx, cy, -1.034), (cx, cy, -0.884), 0.164, gilt, 20)
save("Uurwerk")

# Meester Jan stands apart from the dial, on the western buttress.
box(-5.08, 25.788, 0.318, 1.65, 0.181, 1.254, cream)
turned(
    -4.659,
    25.84,
    0.422,
    [(0, 0.351), (0.116, 0.373), (0.167, 0.311), (0.484, 0.224), (0.603, 0.131)],
    "574d3a",
)
rod((-4.659, 26.402, 0.422), (-4.659, 26.57, 0.422), 0.061, brass)
for dx in [-0.103, 0.103]:
    rod((-5.443 + dx, 25.853, 0.498), (-5.438 + 0.45 * dx, 26.346, 0.498), 0.057, gilt)
turned(-5.44, 26.208, 0.489, [(0, 0.173), (0.256, 0.121), (0.501, 0.16), (0.571, 0.097)], gilt)
oval(-5.389, 26.901, 0.49, 0.113, 0.154, 0.119, gilt)
for z in [0.38, 0.6]:
    line([(-5.4, 26.682, z), (-5.253, 26.461, z), (-5.057, 26.602, 0.495)], 0.048, gilt)
rod((-5.138, 26.529, 0.49), (-4.897, 26.91, 0.49), 0.029, brass)
rod((-5.026, 26.963, 0.492), (-4.802, 26.843, 0.492), 0.061, gilt)
save("Meester_Jan")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Pietersportaal.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
