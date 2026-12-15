"""Vissersstraat 2.
blender -b --factory-startup --python cities/leuven/bake/craquele.py
"""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
iron, ink, white = "302e2d", "1f2125", "f7f3e8"
red, ochre, cream, sand, grey = "8c432f", "d5a77b", "e7d8ba", "bcac93", "8c8885"
pine, oak, clay = "dca873", "995c38", "ba6746"
bays = [-2.09, 0, 2.09]
studio = [-4.06, -0.93, 2.20]
half = 3.456


def turn_end(start=0):
    # The long wall is the original display's coordinate frame.
    # Rotate the entrance onto the 6.91 m end of the baked block.
    move(start, 6.0276291, 0, -3.0769681, 1.0894605372)


def end(kind):
    turn_end()
    save("Craquele_" + kind)


def panel(a, b, y, h, d, t, c):
    box((a + b) / 2, (h + y) / 2, d, b - a, h - y, t, c)


def frame(x, w, y, h, d, r=0.075, c=ink):
    for k in (-1, 1):
        box(x + k * (w - r) / 2, (y + h) / 2, d, r, h - y, 0.096, c)
    for t in (y + r / 2, h - r / 2):
        box(x, t, d, w - 2 * r, r, 0.096, c)


def sheet(x, w, y, h, d, c):
    add([(x - w / 2, y, d), (x + w / 2, y, d), (x + w / 2, h, d), (x - w / 2, h, d)], [(0, 1, 2, 3)], c)


# Red brick and stepped limestone quoins on the face towards Vismarkt.
for a, b in [(-half, -2.81), (-1.37, -0.76), (0.76, 1.37), (2.81, half)]:
    panel(a, b, -0.32, 4.14, 0.043, 0.323, red)
panel(-half, half, 4.14, 10.19, 0.043, 0.323, red)
# Close the change in height above the adjoining alley roof.
add([(half, 7.88, 0), (3.55, 7.88, -4.24), (3.55, 10.19, -4.24), (half, 10.19, 0)], [(0, 1, 2, 3)], red)
box(0, 9.018, -4.21, 7.1, 2.34, 0.08, red)
turn_end()
# Buff brick return. The three tall studio lights share a projecting
# top floor with the neighbouring garages.
west, east = -20.19, 4.43
panel(west, -5.01, -0.4, 5.62, 0.023, 0.271, ochre)
for a, b in [(-3.11, -1.88), (0.02, 1.25), (3.15, 3.98)]:
    panel(a, b, -0.39, 5.62, 0.023, 0.271, ochre)
panel(3.98, east, -0.37, 10.15, 0.04, 0.32, red)
panel(-5.01, 3.98, 5.32, 5.62, 0.023, 0.271, ochre)
panel(west, 3.98, 5.62, 10.185, 0.173, 0.612, "d8b287")
save("Craquele_Arcade")

for k in [-1, 1]:
    panel(min(k * 0.76, k * half), max(k * 0.76, k * half), -0.39, 1.19, 0.068, 0.37, grey)
    for row in range(6):
        x = 0.76
        while x < half:
            b = min(half, x + (0.36 if row % 2 and x == 0.76 else 0.73))
            box(
                k * (x + b) / 2,
                row * 0.24 - 0.135,
                0.25,
                b - x - 0.014,
                0.226,
                0.083,
                [sand, "cbbba3", "c9b195"][int(x * 3 + row) % 3],
            )
            x = b
    box(k * 2.108, 1.197, 0.227, 2.705, 0.101, 0.21, cream)
for x in bays:
    w = 1.44 if x else 1.52
    for y, h in [(1.26 if x else -0.08, 4.14), (4.68, 7.59)]:
        for k in (-1, 1):
            box(x + k * (w + 0.118) / 2, (y + h) / 2, 0.203, 0.117, h - y, 0.163, cream)
            for i in range(4):
                t = h - 0.326 - i * 0.758
                if t > y + 0.086:
                    box(x + k * (w + 0.234) / 2, t, 0.214, 0.226, 0.175, 0.164, cream)
        if y > 0:
            box(x, y, 0.228, w + 0.29, 0.133, 0.252, iron)
            box(x, y - 0.075, 0.194, w + 0.25, 0.055, 0.176, sand)
for y, h in [(1.41, 0.079), (2.76, 0.085), (4.173, 0.138), (4.598, 0.106), (6.13, 0.086), (7.63, 0.127)]:
    if y < 4:
        for a, b in [(-half, -2.81), (-1.37, -0.76), (0.76, 1.37), (2.81, half)]:
            panel(a, b, y - h / 2, y + h / 2, 0.196, 0.135, cream)
    else:
        box(0, y, 0.193, 6.922, h, 0.133, cream)
box(0, 0.028, 0.106, 1.61, 0.14, 0.437, grey)
box(0, 9.934, 0.157, 7.04, 0.22, 0.33, iron)
box(0, 10.103, 0.193, 7.1, 0.134, 0.528, "534e46")
box(0, 10.2, 0.397, 7.13, 0.091, 0.133, ink)
for i in range(21):
    box(-3.28 + i * 0.328, 9.764, 0.269, 0.094, 0.164, 0.156, iron)
end("Limestone")

# Hip, dormer cheeks and two lights just behind the dark cornice.
add(
    [
        (-3.54, 10.188, 0.38),
        (3.54, 10.188, 0.38),
        (3.58, 10.188, -4.28),
        (-5.43, 10.188, -4.28),
        (-0.86, 12.31, -4.28),
    ],
    [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)],
    "b4593a",
)
end("Tile")
box(0, 10.993, -1.897, 1.82, 1.606, 2.51, "4b4c51")
box(0, 11.798, -1.8, 2.07, 0.113, 2.692, ink)
box(0, 11.732, -0.601, 1.94, 0.054, 0.146, grey)
frame(0, 1.59, 10.616, 11.64, -0.594, 0.079, cream)
box(0, 11.128, -0.589, 0.067, 1.02, 0.08, cream)
for x in bays:
    w = 1.44 if x else 1.52
    frame(x, w, 1.29 if x else 0.076, 4.142, 0.134)
    frame(x, w, 4.702, 7.59, 0.279)
    for y in [2.44, 3.16, 5.614, 6.791]:
        box(x, y, 0.141 if y < 4 else 0.284, w - 0.13, 0.079, 0.102, iron)
    for k in (-1, 1):
        for j in range(3):
            box(
                x + k * (w / 2 - 0.117 - j * 0.045),
                6.144,
                0.306,
                0.046,
                2.7,
                0.023,
                ["c6baa2", "ab9e8d", "d7cdb5"][j],
            )
frame(0, 1.344, 0.121, 2.418, 0.077, 0.082)
box(0.53, 1.178, 0.215, 0.04, 0.66, 0.044, ink)
for y in (0.9, 1.462):
    box(0.53, y, 0.155, 0.05, 0.034, 0.127, ink)
for x in (-3.352, 3.372):
    rod((x, -0.21, 0.311), (x, 10.08, 0.311), 0.05, iron, 10)
    for y in (0.54, 3.92, 7.175):
        box(x, y, 0.294, 0.139, 0.057, 0.168, iron)
box(-3.289, 4.59, 0.573, 0.078, 0.073, 0.761, ink)
box(-3.289, 4.73, 0.901, 0.329, 0.367, 0.312, "ffe4ad")
for y in (4.516, 4.951):
    box(-3.289, y, 0.901, 0.417, 0.093, 0.438, iron)
for k in [-1, 1]:
    for j in [-1, 1]:
        box(-3.289 + k * 0.168, 4.73, 0.901 + j * 0.159, 0.046, 0.404, 0.048, iron)
box(1.047, 0.941, 0.343, 0.397, 0.293, 0.154, white)
box(1.047, 0.996, 0.421, 0.319, 0.033, 0.014, iron)
box(3.054, 2.49, 0.288, 0.274, 0.242, 0.085, cream)
box(3.054, 2.439, 0.333, 0.207, 0.059, 0.011, grey)
end("Frames")
sheet(0, 1.55, 10.659, 11.613, -0.63, "41434a")
for x in bays:
    w = 1.432 if x else 1.51
    sheet(x, w, 3.127, 4.135, 0.098, "44433f")
    sheet(x, w, 4.745, 7.538, 0.25, "56504c")
turn_end()
for x in studio:
    sheet(x, 1.866, 2.859, 5.316, 0.099, "494440")
for x in [-16.785, -12.815, -8.845]:
    sheet(x, 1.869, 3.696, 5.313, 0.205, "3c3a37")
for x in studio + [-16.785, -12.815, -8.845]:
    sheet(x, 1.845, 6.212, 8.891, 0.509, "504d47")
save("Craquele_Glass")


# Three separate signs occupy the transoms, with matching pavement board.
def name(x, y, z, w):
    sign("Craquelé", x, y, z, w, 0.229 * w, white)
    sign("K E R A M I E K A T E L I E R", x, y - 0.199 * w, z, w * 0.798, 0.045 * w, white)


for x in bays:
    box(x, 2.799, 0.112, 1.334 if x else 1.398, 0.674, 0.073, "22242a")
    name(x, 2.849, 0.16, 1.03 if x else 1.11)
    box(x, 2.54, 0.157, 0.046, 0.031, 0.009, sand, 0.51)
box(-1.016, 1.031, 0.312, 0.145, 0.218, 0.048, ink)
sign("2", -1.016, 1.031, 0.341, 0.074, 0.127, white)
box(2.996, 3.224, 0.277, 0.664, 0.208, 0.046, "315a85")
sign("VISSERSSTRAAT", 2.996, 3.224, 0.308, 0.588, 0.066, white)
for x, y in [(-0.30, 1.52), (-0.3, 1.278)]:
    box(x, y, 0.123, 0.155, 0.182, 0.014, cream)
    for j in range(4):
        box(x, y + 0.046 - 0.022 * j, 0.135, 0.105 if j == 0 else 0.07, 0.009, 0.006, oak)
end("Signs")

for hand in (-1, 1):
    i = len(vertices)
    for k in (-1, 1):
        rod((k * 0.303, -0.113, 0.206), (k * 0.303, 0.957, 0), 0.021, iron)
    add(
        [(-0.308, 0.099, 0.172), (0.308, 0.099, 0.172), (0.308, 0.951, 0.006), (-0.308, 0.951, 0.006)],
        [(0, 1, 2, 3)],
        ink,
    )
    for k in (-1, 1):
        rod((k * 0.249, 0.166, 0.171), (k * 0.249, 0.876, 0.033), 0.005, white)
        box(0, 0.521 + k * 0.355, 0.102 - k * 0.069, 0.503, 0.009, 0.012, white)
        rod((k * 0.066, 0.691, 0.08), (0, 0.793, 0.065), 0.011, white)
    rod((0, 0.628, 0.091), (0, 0.789, 0.061), 0.01, white)
    name(0, 0.486, 0.154, 0.448)
    move(i, -1.16, 0, 0.856, 0 if hand == 1 else pi)
rod((-1.501, 0.946, 0.856), (-0.819, 0.946, 0.856), 0.026, iron)
end("Board")

# Use hollow profiles. The flared lips, bottle necks and partly nested
# bowls are visible on both sides of the glass.
glazes = ["e3cfb6", "587979", "c77849", "e1dac6", "5b5e46", "86a19e", "eae0cb"]


def pot(x, y, z, index, r=0.116):
    kind = index % 4
    profiles = [
        [(0, 0.46), (0.16, 0.56), (0.36, 0.86), (0.81, 1), (0.81, 0.89), (0.36, 0.67), (0.19, 0.28)],
        [(0, 0.61), (0.99, 0.74), (1.32, 0.68), (1.32, 0.57), (0.15, 0.55)],
        [(0, 0.58), (0.6, 0.9), (1.16, 0.83), (1.7, 0.32), (2.18, 0.34), (2.18, 0.22), (1.69, 0.2)],
        [(0, 0.54), (0.08, 0.58), (0.21, 0.98), (0.32, 1), (0.28, 0.92), (0.12, 0.5)],
    ]
    # At the back of the workshop only the outside silhouette is visible.
    back = z < -1.32
    c = glazes[index % len(glazes)]
    profile = profiles[kind]
    if back:
        profile = profile[: [4, 3, 5, 4][kind]]
    turned(x, y, z, [(a * r, b * r) for a, b in profile], c, 7 if back else 10)
    if kind == 1 and not back:
        loop = []
        for i in range(7):
            a = pi * i / 6
            for scale in (0.83, 1.17):
                loop.append((x + r * (0.61 + 0.56 * scale * sin(a)), y + r * (0.71 + 0.412 * scale * cos(a)), z))
        add(loop, [(j, j + 1, j + 3, j + 2) for j in range(0, 12, 2)], c)


def shelf(x, y, z, w, index):
    box(x, y, z, w, 0.049, 0.356, pine)
    box(x, y - 0.025, z + 0.161, w, 0.023, 0.042, oak)
    for k in (-1, 1):
        box(x + k * w * 0.38, y - 0.135, z - 0.127, 0.042, 0.25, 0.048, oak)
    n = round(w / (0.432 if z < -1.3 else 0.33))
    for i in range(n):
        pos = x + w * ((i + 0.5) / n - 0.5)
        pot(pos, y + 0.024, z, index + i, 0.092 + 0.018 * ((i + index) % 3))
        if (index + i) % 4 == 3 and z > -1.3:
            for t in (1, 2):
                pot(pos, y + 0.024 + 0.021 * t, z, index + i + t * 4, 0.103)


def light(x, z, h):
    rod((x, h + 0.36, z), (x, h, z), 0.009, ink)
    turned(x, h - 0.087, z, [(0, 0.163), (0.09, 0.086), (0.15, 0.043)], clay)
    oval(x, h - 0.078, z, 0.077, 0.055, 0.077, "ffebc1")


# Keep the shallow display at the corner clear of the workbench on the return.
for x in bays:
    if x:
        box(x, 1.796, -0.887, 1.62, 1.646, 0.09, "cba88a")
        for k in (-1, 1):
            box(x + k * 0.761, 1.796, -0.39, 0.057, 1.642, 1.082, oak)
        box(x, 1.213, -0.376, 1.563, 0.093, 1.014, oak)
        for i in range(3):
            shelf(x, 1.29 + 0.405 * i, -0.468, 1.45, i * 7 + (2 if x > 0 else 0))
    else:
        box(0, 1.28, -2.163, 1.895, 2.966, 0.074, "e1d1b3")
        for k in (-1, 1):
            box(k * 0.891, 1.3, -1.065, 0.105, 2.823, 2.214, "be9475")
        box(0, 0.039, -1.13, 1.731, 0.054, 2.336, oak)
        for i in range(4):
            shelf(0, 0.521 + 0.43 * i, -1.913, 1.717, i * 5)
        box(-0.213, 0.841, -0.898, 1.048, 0.081, 0.651, pine)
        for k in (-1, 1):
            box(-0.213 + k * 0.436, 0.392, -0.647, 0.074, 0.841, 0.075, oak)
        pot(-0.38, 0.882, -0.861, 6, 0.138)
        pot(0.013, 0.882, -0.914, 5)
        light(0.171, -1.264, 2.202)
    box(x, 2.48, -0.981, 1.739, 0.091, 2.158, oak)
end("Pottery")


for a, b in [
    (west, -19.88),
    (-18.65, -17.91),
    (-14.76, -13.94),
    (-10.79, -9.97),
    (-6.82, -5.01),
    (-3.11, -1.88),
    (0.02, 1.25),
    (3.15, east),
]:
    panel(a, b, -0.42, 1.152, 0.125, 0.211, grey)
    panel(a, b, 1.123, 1.174, 0.161, 0.163, sand)
for x in [-16.335, -12.365, -8.395]:
    box(x, 1.189, 0.177, 3.15, 2.819, 0.154, ink)
    for i in range(17):
        box(x, 0.008 + 0.147 * i, 0.241, 3.003, 0.139, 0.058, "454447")
    frame(x, 3.158, -0.214, 2.623, 0.277, 0.072, ink)
    for k in (-1, 1):
        box(x + k * 1.704, 1.137, 0.203, 0.256, 2.945, 0.162, grey)
    box(x, 2.876, 0.229, 0.234, 0.108, 0.174, cream)
    frame(x - 0.45, 1.92, 3.661, 5.36, 0.231)
    for i in range(4):
        box(x - 0.45, 3.779 + i * 0.184, 0.376, 2.017, 0.026, 0.043, iron)
box(-19.265, 1.07, 0.214, 1.23, 2.978, 0.079, ink)
for i in range(9):
    box(-19.797 + i * 0.133, 1.117, 0.261, 0.127, 2.755, 0.042, "494443")
box(-18.829, 1.114, 0.324, 0.034, 0.51, 0.077, grey)
box(-5.936, 1.699, 0.24, 0.816, 0.387, 0.105, sand)
sign("RESIDENTIE", -5.936, 1.779, 0.303, 0.611, 0.074, ink)
sign("CARPE DIEM", -5.936, 1.625, 0.303, 0.656, 0.077, ink)
for x in studio:
    frame(x, 1.91, -0.16, 5.322, 0.129)
    box(x, 2.856, 0.131, 1.811, 0.146, 0.104, ink)
    for k in (-1, 1):
        box(x + k * 0.826, 3.481, 0.289, 0.032, 1.147, 0.031, iron)
    for i in range(4):
        box(x, 3.225 + i * 0.261, 0.297, 2.016, 0.031, 0.048, iron)
for x in studio + [-16.785, -12.815, -8.845]:
    frame(x, 1.912, 6.182, 8.925, 0.556)
    box(x, 7.56, 0.566, 0.061, 2.719, 0.097, iron)
    box(x, 6.839, 0.72, 2.014, 0.042, 0.048, iron)
    for k in (-1, 1):
        box(x + k * 0.885, 6.57, 0.711, 0.034, 0.574, 0.042, iron)
        box(x + k * 0.885, 6.296, 0.618, 0.035, 0.041, 0.217, iron)
    box(x, 6.153, 0.531, 2.004, 0.095, 0.361, grey)
for y, h, z, w, c in [
    (5.614, 0.108, 0.264, 0.571, grey),
    (10.086, 0.164, 0.312, 0.571, iron),
    (10.201, 0.111, 0.465, 0.482, grey),
]:
    panel(west, 4.445, y - h / 2, y + h / 2, z, w, c)
for x in (-18.175, -6.473):
    rod((x, -0.26, 0.339), (x, 5.582, 0.339), 0.054, iron)
    rod((x, 5.63, 0.583), (x, 10.17, 0.583), 0.056, iron)
save("Craquele_Shutters")


box(-0.93, 1.368, -1.76, 8.584, 3.16, 0.125, "d7ba98")
for k in [-1, 1]:
    box(-0.93 + 4.185 * k, 1.38, -0.815, 0.088, 3.114, 1.783, sand)
for y in (0.013, 2.913):
    box(-0.93, y, -0.825, 8.37, 0.067, 1.812, oak)
for i, x in enumerate(studio):
    light(x, -1.014, 2.544)
    if i == 0:
        # Tall leaves over a low bench at the garage end of the workshop.
        box(x, 0.419, -0.785, 1.806, 0.093, 0.691, pine)
        for k in (-1, 1):
            box(x + k * 0.723, 0.213, -0.781, 0.104, 0.422, 0.62, oak)
        pot(x - 0.443, 0.466, -0.82, 1, 0.273)
        for j in range(10):
            a = j * 2.4
            base = (x - 0.443, 0.753, -0.82)
            tip = (x - 0.443 + 0.489 * cos(a), 1.45 + 0.162 * (j % 5), -0.82 + 0.41 * sin(a))
            mid = tuple(0.52 * b + 0.48 * t for b, t in zip(base, tip))
            rod(base, mid, 0.012, "596038", 5)
            add(
                [
                    mid,
                    (tip[0] - 0.088, tip[1] - 0.22, tip[2] - 0.064),
                    tip,
                    (tip[0] + 0.084, tip[1] - 0.313, tip[2] + 0.018),
                ],
                [(0, 1, 2, 3)],
                ["768856", "405f38", "6a8444"][j % 3],
            )
        pot(x + 0.164, 0.466, -0.779, 2, 0.19)
        pot(x + 0.562, 0.466, -0.58, 4, 0.193)
        shelf(x + 0.101, 2.1, -1.45, 1.928, 7)
        continue
    for j in range(3):
        shelf(x, 1.034 + 0.466 * j, -1.451, 1.987, i * 2 + j * 3)
    box(x, 0.82, -0.663, 1.784, 0.104, 0.729, pine)
    for k in [-1, 1]:
        box(x + k * 0.734, 0.366, -0.416, 0.116, 0.855, 0.116, oak)
        box(x + k * 0.734, 0.366, -0.906, 0.116, 0.855, 0.116, oak)
    box(x, 0.301, -0.665, 1.536, 0.075, 0.546, oak)
    for j in range(4):
        pot(x - 0.49 + 0.31 * j, 0.338, -0.568, i * 4 + j, 0.143)
    if i == 2:
        # The drying board carries two bottles and three bowls.
        box(x, 0.909, -0.728, 1.53, 0.074, 0.551, oak)
        for j in range(5):
            pot(x - 0.587 + j * 0.303, 0.946, -0.769, [4, 2, 2, 0, 8][j], 0.115 + 0.023 * (j % 3))
        turned(x - 0.532, 0.031, -0.182, [(0, 0.127), (0.509, 0.092), (0.546, 0.211), (0.594, 0.221)], oak, 10)
        continue
    # A bat on the wheel, a pot taking shape and a crock of tools.
    turned(x - 0.322, 0.873, -0.65, [(0, 0.17), (0.144, 0.149), (0.15, 0.252), (0.179, 0.252)], grey)
    turned(
        x - 0.322,
        1.054,
        -0.65,
        [(0, 0.064), (0.082, 0.127), (0.138, 0.111), (0.182, 0.113), (0.18, 0.087), (0.061, 0.067)],
        clay,
    )
    pot(x + 0.392, 0.872, -0.565, 1)
    for j in range(5):
        rod((x + 0.391, 0.924, -0.566), (x + 0.268 + 0.058 * j, 1.219 + 0.042 * (j % 3), -0.542), 0.013, oak)
    pot(x + 0.685, 0.872, -0.66, 4 + i)
save("Craquele_Workshop")

for x in studio:
    sheet(x, 1.862, -0.11, 2.846, 0.107, "8ca6b7")
first = len(vertices)
for x in bays:
    sheet(x, 1.366, 1.31 if x else 0.115, 2.425, 0.034 if x == 0 else 0.109, "9db6bf")
turn_end(first)
save("Craquele_Screen")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Craquele.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
