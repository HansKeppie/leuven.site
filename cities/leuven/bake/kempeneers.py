"""Bakkerij Kempeneers, Blandenstraat 60.

blender -b --factory-startup --python cities/leuven/bake/kempeneers.py
"""

import sys
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from display_bicycle import ring

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(267)
chalk, cream, stucco, paint = "faf9ef", "f7e9c6", "e9e1c8", "dfdccf"
tin, zinc, grey, base = "777b82", "9a9da0", "c1c3c4", "77747b"
iron, dark, black, shutter = "54535c", "32313a", "191923", "7e838d"
oak, walnut, gold, honey = "ac7542", "68422b", "f2bc54", "ebc895"
sage, mint, ivory, burgundy = "748363", "c5d5b9", "ffe8be", "724254"
left, right, door = -4.46, 9.365, 1.84
eave, ridge = 5.864, 8.52
upper = (-2.613, -0.636, 2.573, 6.389)


def bay(x0, x1, y0, y1, z, depth, colour):
    box((x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, depth, colour)


def frame(x, y, z, w, h, depth, t, colour):
    for k in (-1, 1):
        box(x + k * (w - t) / 2, y, z, t, h, depth, colour)
        box(x, y + k * (h - t) / 2, z, w - 2 * t, t, depth, colour)


def face(points, colour):
    add(points, [tuple(range(len(points)))], colour)


def right_at(d):
    return right - d * 0.046


def left_at(d):
    return left + d * 0.019


# The shop and garage share a shallow pitched roof. The lower
# workshop continues behind the gable on the side of the drive.
bay(left, right, 3.376, eave, -0.118, 0.236, stucco)
bay(left, 5.903, 2.628, 3.411, -0.143, 0.286, stucco)
for x0, x1 in [(left, -3.629), (0.288, 1.328), (4.938, 5.903), (8.945, right)]:
    bay(x0, x1, 0.581, 3.375, -0.197, 0.394, cream)
    bay(x0, x1, -0.18, 0.59, -0.185, 0.388, base)
# The garage return flares slightly. It has no openings at street level.
for edge, colour in [(left_at, paint), (right_at, "dfdddb")]:
    for z0, z1, h in [(0, -9.613, eave), (-9.613, -15.34, 3.81)]:
        x0 = edge(z0) if edge == right_at or z0 == 0 else -4.647
        x1 = edge(z1) if edge == right_at or z1 > -10 else -3.702
        face([(x0, 0.683, z0), (x1, 0.683, z1), (x1, h, z1), (x0, h, z0)], colour)
        face([(x0, -0.19, z0), (x1, -0.19, z1), (x1, 0.683, z1), (x0, 0.683, z0)], base)
    face([(edge(0), eave, 0), (edge(-4.81), ridge, -4.81), (edge(-9.613), eave, -9.613)], colour)
bay(left_at(-9.613), right_at(-9.613), -0.151, eave, -9.534, 0.158, paint)
bay(-3.706, right_at(-15.34), -0.079, 3.809, -15.296, 0.09, paint)
save("Kempeneers_Lime")

# Slates, ridge caps and a shallow rear roof. Keep the gutter in
# front of the upper wall, with a continuous run to both downpipes.
face(
    [
        (-4.647, 3.807, -9.613),
        (right_at(-9.613), 3.807, -9.613),
        (right_at(-15.34), 3.807, -15.34),
        (-3.704, 3.807, -15.34),
    ],
    "686362",
)
for z0, z1, h0, h1 in [(0, -4.81, eave, ridge), (-4.81, -9.613, ridge, eave)]:
    face(
        [(left_at(z0), h0, z0), (right_at(z0), h0, z0), (right_at(z1), h1, z1), (left_at(z1), h1, z1)], "68605b"
    )
    for j in range(1, 21):
        z = z0 + (z1 - z0) * j / 21
        y = h0 + (h1 - h0) * j / 21
        bay(left_at(z), right_at(z), y - 0.005, y + 0.031, z, 0.058, "585254")
    for edge in (left_at, right_at):
        rod((edge(z0), h0, z0), (edge(z1), h1, z1), 0.065, iron, 6)
rod((left_at(-4.81), ridge, -4.81), (right_at(-4.81), ridge, -4.81), 0.09, iron)
rod((left - 0.019, eave, 0.072), (right + 0.026, eave, 0.072), 0.089, tin, 10)
for j in range(14):
    x = left + 0.14 + j * 1.038
    rod((x, eave, 0.072), (x + 0.023, eave, 0.072), 0.096, iron, 10)
for x in (left + 0.04, right - 0.034):
    rod((x, -0.026, 0.049), (x, eave, 0.049), 0.056, zinc)
    for y in (0.979, 2.164, 4.939):
        rod((x, y, 0.049), (x, y + 0.039, 0.049), 0.065, tin)
save("Kempeneers_Roof")

# Pale roller shutters stop halfway down the first three panes.
# The warmer patch of paint round the third sash is visible from both ends.
for x in upper:
    box(x, 4.781, 0.021, 0.763, 1.184, 0.02, "6e7885")
save("Kempeneers_Glass")
for x, n in zip(upper, (16, 17, 13, 16)):
    if x == upper[2]:
        box(x, 4.792, 0.007, 1.419, 1.709, 0.011, "f7ebbf")
    frame(x, 4.772, 0.045, 0.831, 1.287, 0.081, 0.069, iron)
    frame(x, 4.772, 0.085, 0.973, 1.416, 0.176, 0.09, stucco if x != upper[2] else cream)
    box(x, 4.083, 0.086, 1.024, 0.061, 0.272, zinc)
    for j in range(n):
        box(x, 5.319 - 0.045 * j, 0.083, 0.734, 0.043, 0.046, "dedfdb" if j % 3 else "d6d7d4")
    box(x, 5.318 - 0.045 * n, 0.087, 0.747, 0.044, 0.057, tin)
# Garage door with integral wicket and three short overlights.
bay(5.903, 8.945, -0.072, 3.383, -0.063, 0.094, tin)
frame(7.424, 1.478, 0.022, 3.013, 2.782, 0.097, 0.06, iron)
for j in range(24):
    box(7.424, 0.185 + 0.111 * j, 0.01, 2.926, 0.106, 0.045, shutter)
for x in (6.461, 7.424, 8.387):
    box(x, 3.082, 0.006, 0.779, 0.287, 0.055, "797c88")
    frame(x, 3.082, 0.023, 0.853, 0.355, 0.065, 0.041, dark)
frame(7.424, 1.272, 0.058, 0.909, 2.236, 0.057, 0.046, iron)
box(7.424, 0.272, 0.071, 0.819, 0.173, 0.035, iron)
box(7.07, 1.102, 0.094, 0.049, 0.237, 0.069, grey)
rod((7.07, 1.131, 0.114), (7.215, 1.131, 0.114), 0.017, chalk)
box(9.128, 1.129, 0.123, 0.297, 0.253, 0.196, iron)
box(9.128, 1.187, 0.226, 0.203, 0.041, 0.017, black)
# The city lamp is already beside this cabinet.
box(9.109, 0.447, 0.319, 0.415, 0.769, 0.271, "e6e5d8")
box(9.109, 0.819, 0.319, 0.454, 0.039, 0.306, grey)
box(9.109, 0.735, 0.462, 0.16, 0.055, 0.014, gold)
for j in range(7):
    box(9.217, 0.209 + 0.021 * j, 0.459, 0.114, 0.01, 0.013, tin)
# Small metal bracket on the otherwise blank side wall.
box(9.49, 1.876, -2.628, 0.047, 0.164, 0.198, iron)
rod((9.49, 1.88, -2.628), (9.793, 1.88, -2.628), 0.027, tin)
rod((9.791, 1.863, -2.691), (9.791, 1.863, -2.565), 0.028, tin)
save("Kempeneers_Trim")


# Stone aprons and raised shop floor. The front of the left glass
# bay steps out towards the pillar, then back alongside the machine.
for a, b, d in [(-3.629, 0.288, 1.56), (1.328, 3.467, 0.864)]:
    bay(a, b, -0.036, 0.136, (0.172 - d) / 2, d + 0.172, iron)
    bay(a, b, 0.136, 0.166, (0.172 - d) / 2, d + 0.172, tin)
for a, b, d, h in [(-2.424, -0.86, 1.56, 1.106), (-0.86, 0.288, 1.56, 0.55), (1.328, 3.467, 0.864, 0.321)]:
    bay(a, b, 0.166, 0.286, -(d + h) / 2, d - h, "94959f")
    bay(a, b, 0.286, 0.313, -(d + h) / 2, d - h, "acacb0")
bay(-3.692, 4.997, 0.127, 0.312, -3.621, 4.09, "99938a")
bay(-0.846, 4.997, 0.136, 0.311, -1.229, 0.706, "99938a")
bay(-0.845, 0.287, 0.286, 0.314, -0.518, 0.092, zinc)
save("Kempeneers_Steps")
# Door surrounds, aluminium pull and small cards on the inside.
for x, w, d in [(-1.643, 1.559, -1.556), (-0.284, 1.15, -0.748), (1.84, 1.024, -0.864), (2.901, 1.129, -0.864)]:
    frame(x, 1.462, d + 0.023, w, 2.303, 0.12, 0.057, zinc)
    box(x, 0.385, d + 0.03, w - 0.09, 0.107, 0.118, tin)
for x, z, w in [(-2.52, -0.875, 0.207), (0.216, -0.446, 0.166), (1.397, -0.434, 0.143)]:
    box(x, 1.414, z, w, 2.439, -2 * z, cream)
    box(x, 0.291, z, w + 0.012, 0.236, -2 * z + 0.031, base)
for x, y in [(-1.126, 1.361), (2.257, 1.363)]:
    d = -1.556 if x < 0 else -0.864
    for v in (y - 0.192, y + 0.192):
        rod((x, v, d + 0.033), (x, v, d + 0.161), 0.019, grey)
    rod((x, y - 0.186, d + 0.161), (x, y + 0.186, d + 0.161), 0.023, grey)
    box(x - 0.064, y + 0.386, d + 0.038, 0.162, 0.238, 0.018, chalk)
    for k in range(3):
        for j in range(2):
            box(
                x - 0.102 + 0.078 * j,
                y + 0.323 + 0.064 * k,
                d + 0.049,
                0.06,
                0.033,
                0.009,
                (burgundy, tin, "577c97")[k],
            )
for x, d, h in [(-0.86, -1.152, 0.808), (3.467, -0.452, 0.824)]:
    for y in (0.353, 2.578):
        box(x, y, d, 0.048, 0.053, h, grey)
# Framed notices on the middle pier.
box(0.873, 0.812, 0.017, 0.415, 0.588, 0.017, chalk)
for j in range(8):
    box(0.879, 0.973 - 0.054 * j, 0.034, 0.313 - j % 3 * 0.042, 0.014, 0.007, tin)
for i, col in enumerate(("466d98", "7d925f", "c5a85e")):
    box(0.485 + i * 0.304, 0.389 + i * 0.047, 0.037, 0.281, 0.247, 0.017, chalk)
    box(0.485 + i * 0.304, 0.389 + i * 0.047, 0.052, 0.236, 0.208, 0.021, col)
    for j in (-1, 0, 1):
        box(0.485 + i * 0.304, 0.383 + i * 0.047 + j * 0.043, 0.069, 0.149 - 0.023 * j, 0.014, 0.012, cream)
save("Kempeneers_Door")
for x0, x1, d, y in [
    (-2.425, -0.86, -1.556, 0.377),
    (-0.86, 0.288, -0.748, 0.377),
    (1.328, 3.467, -0.864, 0.377),
    (3.467, 4.938, -0.053, 1.066),
]:
    bay(x0 + 0.013, x1 - 0.01, y, 2.647, d, 0.007, "658191")
for x, d, h, y in [(-0.86, -1.152, 0.806, 0.36), (3.467, -0.452, 0.824, 1.065)]:
    box(x, (y + 2.647) / 2, d, 0.006, 2.647 - y, h, "738696")
box(-3.219, 1.429, 0.071, 0.748, 1.376, 0.008, "587587")
save("Kempeneers_Screen")

# Black bread machine sits just inside the opening. The bright edge
# of its metal hood returns into the recess at both ends.
bay(-3.629, -2.61, 0.169, 2.477, -0.552, 0.885, black)
frame(-3.219, 1.429, -0.009, 0.781, 1.417, 0.18, 0.049, dark)
box(-3.21, 0.532, -0.057, 0.654, 0.271, 0.092, dark)
box(-3.21, 0.642, 0.002, 0.574, 0.032, 0.042, tin)
for j in range(4):
    box(-3.212, 0.821 + j * 0.32, -0.022, 0.696, 0.027, 0.132, tin)
    box(-3.208, 0.855 + j * 0.32, 0.049, 0.181, 0.041, 0.009, cream)
box(-2.732, 1.636, -0.071, 0.125, 0.181, 0.064, "3e6678")
for k in range(3):
    for j in range(3):
        box(-2.765 + j * 0.035, 1.362 + k * 0.034, -0.046, 0.025, 0.022, 0.031, grey)
box(-2.727, 1.231, -0.033, 0.097, 0.022, 0.033, tin)
box(-3.044, 2.423, 0.237, 1.221, 0.091, 0.819, zinc)
box(-3.044, 2.421, 0.651, 1.236, 0.127, 0.031, grey)
for x in (-3.627, -2.474):
    rod((x, 2.411, 0.587), (x, 2.653, 0.014), 0.023, grey)
    box(x, 2.475, 0.195, 0.061, 0.109, 0.846, tin)
save("Kempeneers_Machine")

# Four silver sign panels, six separate lamps and the shallow drip rail.
bay(-4.412, 5.898, 2.635, 3.446, 0.103, 0.213, "bac5d1")
bay(-4.447, 5.914, 2.601, 2.727, 0.112, 0.294, zinc)
bay(-4.442, 5.909, 3.406, 3.462, 0.114, 0.236, tin)
for x in (-4.41, -1.934, 0.641, 3.224, 5.887):
    box(x, 3.066, 0.214, 0.012, 0.678, 0.015, tin)
for x in (-3.441, -2.217, -0.831, 1.961, 3.396, 4.831):
    box(x, 3.528, 0.042, 0.138, 0.123, 0.079, iron)
    rod((x, 3.541, 0.045), (x, 3.721, 0.597), 0.018, dark)
    rod((x, 3.716, 0.596), (x, 3.635, 0.631), 0.026, black)
    box(x, 3.599, 0.638, 0.191, 0.127, 0.158, dark)
    box(x, 3.527, 0.627, 0.152, 0.021, 0.126, chalk)
save("Kempeneers_Signs")


# Draw the loose, sloping capitals from the silver fascia. Wider
# downstrokes and small loops distinguish them from the contact cards.
capitals = {
    "K": [
        [(-0.04, 0.74), (0.18, 0.946), (0.403, 0.985), (0.204, 0.009), (0.061, -0.065)],
        [(0.282, 0.412), (0.758, 0.904), (1.017, 1.02)],
        [(0.433, 0.577), (0.603, 0.371), (0.784, 0.008), (1.119, -0.121)],
    ],
    "E": [
        [(-0.044, 0.891), (0.16, 1.006), (0.844, 0.945), (0.786, 0.834)],
        [(0.361, 0.968), (0.194, 0.095)],
        [(-0.005, 0.051), (0.228, 0.082), (0.731, 0.031), (0.865, 0.174)],
        [(0.129, 0.489), (0.545, 0.535), (0.68, 0.598)],
    ],
    "M": [
        [(0, 0.826), (0.258, 1.031), (0.274, 0.857), (0.146, 0.119), (0.031, 0.01)],
        [(0.273, 0.929), (0.396, 0.061), (0.851, 0.997), (0.928, 0.996), (0.836, 0.004), (1.029, 0.064)],
    ],
    "P": [
        [(-0.039, 0.693), (0.297, 0.98), (0.739, 0.988), (0.858, 0.761), (0.681, 0.513), (0.316, 0.435)],
        [(0.378, 0.959), (0.202, 0.142), (0.067, 0.029), (0.43, 0.079)],
    ],
    "N": [
        [(0.023, 0.832), (0.239, 0.956), (0.277, 0.711), (0.113, -0.022)],
        [(-0.06, 0.061), (0.178, 0.033), (0.337, 0.102)],
        [(0.247, 0.922), (0.568, 0.389), (0.743, -0.058), (0.87, 0.916), (1.12, 1.092)],
    ],
    "R": [
        [(-0.04, 0.739), (0.263, 0.979), (0.755, 0.968), (0.822, 0.696), (0.624, 0.512), (0.332, 0.462)],
        [(0.368, 0.986), (0.207, 0.146), (0.068, 0.001), (0.364, 0.039)],
        [(0.411, 0.474), (0.634, 0.21), (0.846, -0.026), (1.11, -0.057)],
    ],
    "S": [
        [
            (0.888, 0.827),
            (0.873, 1.043),
            (0.423, 1.078),
            (0.165, 0.809),
            (0.623, 0.499),
            (0.774, 0.264),
            (0.543, 0.002),
            (0.13, 0.006),
            (-0.012, 0.21),
            (0.156, 0.279),
        ]
    ],
}


def flourish(controls, x, y, w, h):
    pts = [controls[0], *controls, controls[-1]]
    curve = []
    for i in range(len(controls) - 1):
        for j in range(6):
            t = j / 6

            def cubic(a, b, c, d, t=t):
                return b + 0.5 * (
                    (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * (b - c) + d - a) * t * t * t
                )

            curve.append(tuple(cubic(*v) for v in zip(*pts[i : i + 4])))
    curve.append(controls[-1])
    points, faces = [], []
    for i, (u, v) in enumerate(curve):
        p, q = curve[max(0, i - 1)], curve[min(len(curve) - 1, i + 1)]
        dx, dy = (q[0] - p[0]) * w, (q[1] - p[1]) * h
        size = 0.009 + 0.014 * max(0, -dy) / hypot(dx, dy)
        for k in (-size, size):
            points.append((x + u * w + k * dy / hypot(dx, dy), y + v * h - k * dx / hypot(dx, dy), 0.237))
        if i:
            faces.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
    add(points, faces, burgundy)


for i, ch in enumerate("KEMPENEERS"):
    for path in capitals[ch]:
        flourish(path, 1.212 + i * 0.371, 2.896, 0.368, 0.347)
i = len(vertices)
sign("ambachtelijke bakkerij", -1.823, 3.073, 0.242, 3.824, 0.421, burgundy)
for k in range(i, len(vertices)):
    x, z, y = vertices[k]
    vertices[k] = (x + 0.174 * (y - 3.073), z, y)
sign("Kempeneers", 0.872, 1.048, 0.038, 0.359, 0.048, burgundy)
sign("60", -2.511, 1.623, 0.015, 0.104, 0.093, dark)
sign("BROOD", -3.198, 2.173, -0.05, 0.342, 0.071, grey)
save("Kempeneers_Letters")

# The glass on the right follows the corner of the curved counter.
# The shallow mint display continues behind the hanging flowers.
bay(3.467, 4.938, 0.002, 1.079, -0.519, 0.963, "9b9ba2")
bay(3.423, 4.949, 1.071, 1.132, -0.537, 1.012, iron)
bay(4.858, 4.951, 1.121, 2.72, -1.092, 2.153, stucco)
bay(-3.886, 5.189, 0.277, 2.672, -5.624, 0.117, "706050")
bay(-3.977, 5.23, 2.637, 2.721, -2.899, 5.781, stucco)
for x in (-3.82, 5.024):
    box(x, 1.392, -3.246, 0.147, 2.693, 4.881, paint)
for x0, x1, z in [(-3.712, 0.642, -3.379), (2.702, 4.871, -3.111)]:
    bay(x0, x1, 0.274, 1.064, z, 0.67, mint)
    bay(x0, x1, 1.064, 1.121, z, 0.761, walnut)
    bay(x0, x1, 1.287, 1.321, z, 0.569, grey)
    for x in (x0 + 0.043, x1 - 0.037):
        box(x, 1.314, z + 0.298, 0.042, 0.446, 0.041, tin)
    bay(x0, x1, 1.491, 1.529, z, 0.723, grey)
for j in range(4):
    bay(-3.729, 4.918, 0.553 + j * 0.461, 0.623 + j * 0.461, -5.313, 0.546, oak)
    bay(-3.721, 4.903, 0.611 + j * 0.461, 0.623 + j * 0.461, -5.019, 0.034, honey)
for j in range(5):
    box(-3.635 + 2.106 * j, 1.386, -5.391, 0.072, 2.314, 0.418, walnut)
for k in (0, 1):
    for j in range(4):
        box(4.686, 1.249 + j * 0.263, -0.574 - k * 0.806, 0.327, 0.034, 0.724, oak)
save("Kempeneers_Room")
for x0, x1, z in [
    (-3.554, 0.474, -3.737),
    (2.894, 4.669, -3.69),
    (-1.169, 0.3, -1.471),
    (2.071, 4.429, -1.356),
]:
    bay(x0, x1, 2.502, 2.544, z, 0.096, "fff6ce")
for j in range(3):
    bay(-3.672, 4.865, 1.036 + j * 0.461, 1.062 + j * 0.461, -5.025, 0.034, "fac791")
save("Kempeneers_Led")


def loaf(x, y, z, r):
    oval(x, y + 0.498 * r, z, r, 0.501 * r, r * 0.573, rng.choice(("b26538", "de9345", "cc8332", "cf7632")), 7)
    for s in (-1, 1):
        box(x + 0.342 * r * s, y + 0.955 * r, z, 0.139 * r, 0.093 * r, 0.708 * r, honey, -s * 0.216)


for row in range(4):
    for col in range(20):
        loaf(-3.392 + col * 0.419, 0.622 + row * 0.461, -5.201, rng.uniform(0.144, 0.186))
    for k in range(3):
        loaf(-3.437 + 0.222 * k, 0.838 + row * 0.32, -0.002, 0.101)
    for k in range(4):
        loaf(4.604, 1.269 + row * 0.263, -0.292 - 0.337 * k, 0.124)
for x0, count, z in [(-3.55, 13, -3.267), (2.889, 6, -3.064), (3.646, 5, -0.282)]:
    for row in range(2 if z < -1 else 1):
        for j in range(count):
            x = x0 + j * 0.287
            y = 1.124 + 0.197 * row
            turned(x, y, z, [(0, 0.109), (0.052, 0.132), (0.067, 0.119)], oak, 10)
            turned(x, y + 0.067, z, [(0, 0.107), (0.01, 0.107)], ivory, 10)
            for k in range(3):
                oval(
                    x + 0.058 * cos(k * 2 * pi / 3),
                    y + 0.083,
                    z + 0.054 * sin(k * 2 * pi / 3),
                    0.036,
                    0.023,
                    0.032,
                    "ab3034" if j % 2 else gold,
                    6,
                )
save("Kempeneers_Bread")


# Two suspended sunflowers, an ivory chef in the right pane.
for x, y in [(-0.216, 1.295), (-0.651, 1.758)]:
    z = -0.976
    rod((x, 2.669, z), (x, y, z), 0.006, sage)
    for k in range(3):
        s = (-1) ** k
        box(x + 0.036 * s, y + 0.161 + 0.146 * k, z, 0.051, 0.159, 0.015, sage, -s * 0.473)
    for k in range(12):
        t = k * pi / 6
        box(x + 0.093 * cos(t), y + 0.093 * sin(t), z, 0.089, 0.031, 0.017, gold, t)
    rod((x, y, z - 0.019), (x, y, z + 0.022), 0.062, walnut, 12)
x, z = 2.919, -1.254
for s in (-1, 1):
    rod((x + s * 0.051, 0.365, z), (x + s * 0.037, 0.527, z), 0.046, ivory)
    oval(x + s * 0.051, 0.348, z + 0.033, 0.061, 0.026, 0.071, walnut, 7)
    rod((x + s * 0.094, 0.624, z), (x + s * 0.124, 0.565, z + 0.054), 0.043, ivory)
oval(x, 0.573, z, 0.123, 0.159, 0.096, honey)
oval(x, 0.747, z, 0.073, 0.084, 0.073, "e7ba8d")
turned(x, 0.778, z, [(0, 0.071), (0.081, 0.069), (0.093, 0.104), (0.153, 0.102), (0.169, 0.025)], chalk, 10)
for s in (-1, 1):
    oval(x + s * 0.026, 0.756, z + 0.071, 0.009, 0.01, 0.008, walnut, 6)
rod((x - 0.107, 0.504, z + 0.117), (x + 0.158, 0.671, z + 0.117), 0.036, oak)
save("Kempeneers_Display")

# The school crossing sign faces north. Its plain metal reverse
# faces travellers arriving from the brick houses to the south.
i = len(vertices)
rod((0, -0.119, 0), (0, 3.319, 0), 0.031, tin)
for y in (2.351, 2.721, 3.197):
    box(0, y, -0.03, 0.619, 0.034, 0.046, zinc)
frame(0, 2.547, 0.048, 0.677, 0.799, 0.028, 0.025, black)
box(0, 2.547, 0.043, 0.651, 0.775, 0.032, chalk)
box(0, 2.547, 0.019, 0.671, 0.786, 0.016, tin)
red = "bc302a"
ring(0, 2.47, 0.081, 0.219, 0.029, red, count=20)
sign("ZONE", 0, 2.832, 0.089, 0.382, 0.089, black)
sign("30", 0, 2.459, 0.088, 0.244, 0.144, black)
for y, z, w, h, col in [
    (3.01, 0.031, 0.403, 0.699, tin),
    (3.01, 0.055, 0.403, 0.699, red),
    (3.064, 0.061, 0.301, 0.531, chalk),
]:
    face([(-w, y, z), (w, y, z), (0, y + h, z)], col)
for x, y, s in [(-0.086, 3.257, 1), (0.083, 3.234, 0.81)]:
    rod((x, y + 0.068 * s, 0.073), (x, y + 0.068 * s, 0.091), 0.032 * s, black)
    box(x + 0.017, y - 0.018, 0.087, 0.059 * s, 0.101 * s, 0.014, black, 0.191)
    for n in (-1, 1):
        rod((x, y, 0.086), (x + n * 0.091 * s, y - 0.052 * s, 0.086), 0.014, black, 6)
        rod(
            (x + 0.017, y - 0.057 * s, 0.086),
            (x + 0.017 + n * 0.076 * s, y - 0.149 * s, 0.086),
            0.016,
            black,
            6,
        )
move(i, -4.986, 0, 1.842, 1.543)
save("Kempeneers_Post")

# The drive rises into the block. The close-clipped hedge stops
# short of the pavement, leaving the corner by the lamp clear.
for j in range(8):
    z = -0.673 - j * 0.821
    box(13.023, 0.101 - 0.028 * z, z, 0.612, 0.201, 0.819, zinc)
    box(13.023, 1.116 - 0.028 * z, z, 0.581, 1.935, 0.857, rng.choice(("596340", "5b5e3b", "4c5738")))
    # Small sprays instead of regularly spaced square protrusions.
    for k in range(64):
        side = rng.choice((-1, 1))
        x = 13.023 + side * 0.292
        h = rng.uniform(0.344, 2.089) - 0.028 * z
        t = z + rng.uniform(-0.386, 0.386)
        for s in (-1, 1):
            v = rng.uniform(0.021, 0.095)
            w = rng.uniform(0.019, 0.045)
            face(
                [
                    (x, h, t),
                    (x + side * w, h + v * 0.568, t + s * v * 0.597 - w),
                    (x + side * w * 1.56, h + v, t + s * v),
                    (x + side * w, h + v * 0.568, t + s * v * 0.597 + w),
                ],
                rng.choice(("5c6e4a", "758458", "586139", "4f5533")),
            )
# A short planted strip by the sign, above the gutter.
for k in range(74):
    x = rng.uniform(-7.984, -4.622)
    z = rng.uniform(1.75, 1.919)
    y = -0.039 + 0.004 * x
    for j in range(5):
        h = rng.uniform(0.07, 0.221)
        face(
            [
                (x - 0.017, y, z),
                (x + 0.017, y, z),
                (x + rng.uniform(-0.091, 0.091), y + h, z + rng.uniform(-0.087, 0.087)),
            ],
            rng.choice(("65764c", "839160", "b4b37a", "8c914b")),
        )
save("Kempeneers_Privet")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Kempeneers.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
