"""Street elevations at 30CC and M, and a fictional exhibition inside M.

Run with blender -b --factory-startup --python-exit-code 1 --python this-file.
Positive Z faces the street. Repeated bays are instanced by the game. Dimensions
in shared/kunsten.json also locate the portal, plinth and framed works in play.
"""

import json
import sys
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, oval, rod, save, turned, vertices
from theatre_block import theatre_block
from theatre_foyer import theatre_foyer

layout = json.loads((here.parents[2] / "shared/kunsten.json").read_text())
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(2998)
dark, bronze, light, blue = "292923", "7c6236", "fff2c5", "345067"
chalk, shadow, limestone, ivory = "e8e1ce", "817869", "c9beab", "daceb5"
greys = ["b3aa99", "b6aFA2", "aaa492", "c1b6a2", "afa999"]
cream = ["d1c5ae", "cec5ae", "cfc0a7", "cec1ae", "c4b598"]
q = pi / 2


def part(name, poses=None):
    save(name)
    if poses:
        bpy.data.objects[name]["poses"] = [round(n, 6) for p in poses for n in p]


def rotate(start, x, z, yaw):
    c, s = cos(yaw), sin(yaw)
    for i in range(start, len(vertices)):
        a, b, y = vertices[i]
        vertices[i] = (x + a * c - b * s, -z + a * s + b * c, y)


def girder(a, b, z, rise, depth, colour):
    x, y = a
    u, v = b
    box((x + u) / 2, (y + v) / 2, z, hypot(u - x, v - y), rise, depth, colour, atan2(v - y, u - x))


def arch(y, z, r, outer, a, b, depth, colour):
    path = [(r, a), (outer, a), (outer, b), (r, b)]
    pts = [(u * cos(t), y + u * sin(t), v) for v in (z - depth / 2, z + depth / 2) for u, t in path]
    add(pts, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], colour)


# Portico. The historical pediment sits a little forward of the pale new volume.
def pediment(span, base, peak, front, depth, c):
    add(
        [(x, y, z) for z in [front - depth, front] for x, y in [(-span, base), (span, base), (0, peak)]],
        [(2, 1, 0), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)],
        c,
    )


for y, h, r in [(-0.26, 0.68, 0.59), (0.096, 0.062, 0.56), (0.163, 0.078, 0.515), (0.25, 0.095, 0.479)]:
    turned(0, y, 0, [(-h / 2, r), (h / 2, r)], rng.choice(greys), 24)
turned(0, 0.29, 0, [(0, 0.48), (0.04, 0.51), (0.11, 0.475), (0.15, 0.428)], limestone, 24)
for i in range(13):
    radius = 0.43 - 0.048 * (i / 13) ** 1.85
    turned(
        0,
        0.44 + i * 0.567,
        0,
        [(0, radius - 0.008), (0.012, radius), (0.548, radius - 0.003), (0.559, radius - 0.01)],
        rng.choice(greys),
        24,
    )
turned(
    0, 7.8, 0, [(0, 0.38), (0.07, 0.432), (0.14, 0.43), (0.19, 0.48), (0.27, 0.542), (0.325, 0.54)], "a59b8c", 24
)
box(0, 8.19, 0, 1.108, 0.14, 1.102, limestone)
part("M_Zuil", [(x, 0, layout["porticoDepth"], 0) for x in layout["columns"]])

for sign in [-1, 1]:
    box(sign * 4.06, -0.53, 0.735, 5.91, 1.18, 2.4, "827d74")
    box(sign * 4.06, 0.08, 0.8, 5.98, 0.112, 2.41, "99978e")
    for j in range(5):
        box(sign * (1.71 + 1.178 * j), -0.34, 1.969, 1.166, 0.72, 0.083, rng.choice(greys))
    box(sign * 4, 4.117, -0.061, 5.96, 8.28, 0.34, "f1eada")
    box(sign * 1.317, 1.953, 0.23, 0.337, 4.14, 0.36, "79766a")
    box(sign * 1.28, 1.881, 0.424, 0.21, 3.98, 0.085, "a9a495")
    box(sign * 1.12, 1.87, 0.183, 0.105, 3.75, 0.39, dark)
    box(sign * 1.46, 3.965, 0.357, 0.42, 0.34, 0.21, shadow)
    box(sign * 4.135, 1.879, 0.46, 5.615, 3.46, 0.079, "536467")
    for j in range(4):
        box(sign * (1.39 + j * 1.83), 1.928, 0.53, 0.046, 3.53, 0.09, "92948a")
    for y in [0.18, 3.631]:
        box(sign * 4.061, y, 0.519, 5.943, 0.053, 0.085, ivory)
    for y in [0.627, 0.914, 1.207, 1.675]:
        box(sign * 4.06, y, 0.529, 5.8, 0.009, 0.012, "b9bdaf")
    box(sign * 6.99, 4.1, 0.035, 0.15, 8.334, 0.35, ivory)
box(0, 5.922, -0.04, 3.1, 4.47, 0.294, "ede8d9")
box(0, 3.863, 0.225, 3.09, 0.312, 0.418, "969184")
box(0, 4.033, 0.212, 0.485, 0.613, 0.564, shadow)
box(0, 3.634, 0.232, 2.29, 0.138, 0.54, dark)
box(0, 3.55, 0.208, 1.84, 0.041, 0.09, light)
# Broad, shallow treads meet the sloping pedestrian street.
for k in range(5):
    box(0, -0.565 - 0.158 * k, 0.29 + 0.483 * k, 2.211, 1.12, 0.501, "a39e90")
    box(0, -0.031 - 0.158 * k, 0.523 + 0.483 * k, 2.216, 0.061, 0.054, "cec9b6")
part("M_Portiek")

for y, h, d, c in [
    (8.367, 0.214, 2.21, shadow),
    (8.86, 0.812, 2.164, "bcb3a6"),
    (9.282, 0.117, 2.282, shadow),
    (9.415, 0.173, 2.435, "c9c4b9"),
    (9.53, 0.089, 2.518, "91877c"),
]:
    box(0, y, d / 2 - 0.138, 14.31 + d * 0.17, h, d, c)
pediment(7.21, 9.54, 12.377, 1.946, 2.186, "ada496")
for s in [-1, 1]:
    for y, th, z, c in [
        (9.54, 0.257, 2.016, "776c62"),
        (9.756, 0.202, 2.063, "c5beb3"),
        (9.932, 0.128, 2.13, "d6ccb9"),
    ]:
        girder((0, y + 2.848), (s * 7.57, y - 0.163), z, th, 0.5, c)
    box(s * 1.23, 10.45, 1.986, 0.107, 1.72, 0.158, "b5ad9e")
    for j in range(15):
        box(s * (0.19 + j * 0.458), 9.14, 2.085, 0.06, 0.24, 0.057, "aaa193")
box(0, 10.469, 1.984, 2.27, 1.683, 0.169, "b9afa2")
box(0, 9.671, 2.071, 2.712, 0.109, 0.158, "d5c9b4")
part("M_Fronton")


# The two joined museum wings follow the 41.72 m and 30.24 m edges of the tile.
def wing(left, right, base, top, recess):
    w = right - left
    mid = (right + left) * 0.5
    box(mid, (base + top) * 0.5, 0.018, w, top - base, 0.216, "d4c6b0")
    box(mid, top, 0.021, w, 0.114, 0.487, "e4dbcb")
    box(mid, top - 0.189, 0.16, w, 0.084, 0.173, "a99880")
    for j in range(1, int(w / 1.82)):
        box(left + 1.82 * j, (base + top) * 0.5, 0.131, 0.018, top - base, 0.012, "ad9f89")
    if recess:
        box(mid, 1.382, 0.097, w, 4.921, 0.278, "314348")
        for j in range(int(w / 1.4) + 1):
            box(left + j * 1.4, 1.426, 0.259, 0.055, 4.91, 0.068, "4f5149")
        for y in [0.03, 2.937, 3.55]:
            box(mid, y, 0.28, w, 0.049, 0.097, "828576")
        box(mid, 3.85, 0.352, w, 0.312, 0.887, "efdfc3")
        box(mid, 3.682, 0.354, w - 0.08, 0.028, 0.074, light)
        box(mid, -0.553, 0.16, w, 1.216, 0.534, "928778")


wing(-26.86, -7, 3.864, 13.964, True)
wing(-7, 7, 8.085, 13.78, False)
wing(7, 14.882, -1.69, 13.47, False)
box(10.659, 1.105, 0.188, 4.19, 4.462, 0.191, "272a29")
for x in [8.52, 10.66, 12.8]:
    box(x, 1.101, 0.306, 0.045, 4.438, 0.104, "767b73")
for j in range(13):
    box(10.966, -0.84 + j * 0.612, 0.14, 7.86, 0.031, 0.034, "bba98e")
start = len(vertices)
wing(-30.28, 0, 3.873, 14.16, True)
rotate(start, -26.838, 0, 0.05994)
part("M_Vleugels")

# Fictional salon, inspired by M's moulded ceilings, tall doorways and roof lights.
r, depth = layout["halfWidth"], layout["depth"]
box(0, -0.091, -depth / 2, 2 * r + 0.23, 0.181, depth + 0.14, "a07b57")
part("Zaal_Parket")
for side in [-1, 1]:
    box((r + 0.11) * side, 2.77, -depth / 2, 0.22, 5.75, depth + 0.2, "f3e8d2")
    box(side * (r * 0.5 + 0.58), 2.79, -0.116, r - 1.11, 5.74, 0.34, "f3e8d2")
    box(side * 1.126, 1.763, -0.19, 0.075, 3.575, 0.521, "8b7865")
    for j in range(2):
        box((1.224 + 0.124 * j) * side, 1.842, -0.308, 0.155, 3.73, 0.182, ivory)
    for count in range(3):
        box((4.92 + 0.19 * count) * side, 5.423, -6.736, 0.162, 0.09, 0.062, "9b927f")
box(0, 4.582, -0.142, 2.52, 2.09, 0.291, "f3e8d2")
box(0, 3.679, -0.326, 2.776, 0.157, 0.148, ivory)
box(0, 2.763, -depth - 0.11, 2 * r + 0.369, 5.757, 0.22, "efe3cb")
box(0, 5.68, -depth / 2, 2 * r + 0.17, 0.171, depth + 0.05, "f1e7d4")
for y, h, t, c in [
    (0.109, 0.251, 0.061, "e4d8c0"),
    (0.256, 0.042, 0.076, "d5c7ae"),
    (4.542, 0.033, 0.031, "afa593"),
    (4.651, 0.144, 0.069, "f4e3bf"),
    (4.748, 0.034, 0.134, "f8ebd3"),
    (5.196, 0.107, 0.041, "d2bfa4"),
    (5.323, 0.143, 0.117, ivory),
    (5.456, 0.117, 0.164, chalk),
    (5.541, 0.09, 0.293, ivory),
]:
    box(0, y, -depth, r * 2, h, t * 2, c)
    for s in [-1, 1]:
        box(s * r, y, -depth / 2, t * 2, h, depth, c)
        box(s * (r * 0.5 + 0.69), y, -0.264, r - 1.318, h, t * 2, c)
for side in [-1, 1]:
    box(0, 5.48, -6.7 + side * 4.85, 8.35, 0.17, 0.16, ivory)
    box(4.14 * side, 5.46, -6.7, 0.186, 0.23, 9.78, ivory)
    box(3.82 * side, 5.281, -6.7, 0.042, 0.092, 10.48, dark)
    box(0, 5.281, -6.7 + side * 4.254, 7.681, 0.092, 0.042, dark)
    for d in [2.44, 4.25, 7, 9.75, 11.38]:
        x = 3.82 * side
        rod((x, 5.281, -d), (x, 5.046, -d), 0.021, dark)
        rod((x, 5.097, -d), (x + 0.155 * side, 4.907, -d), 0.106, "483e32", 12)
        rod((x + 0.155 * side, 4.907, -d), (x + 0.164 * side, 4.896, -d), 0.087, light, 12)
    for x in [-2.4, -0.54, 0.54, 2.4]:
        rod((x, 5.281, -6.7 + side * 4.254), (x, 5.04, -6.7 + side * 4.254), 0.022, dark)
        rod((x, 5.048, -6.7 + side * 4.254), (x, 4.86, -6.7 + side * 4.413), 0.09, dark, 12)
for k in range(4):
    for j in range(5):
        box(-3.021 + k * 2.013, 5.55, -10.511 + 1.901 * j, 1.975, 0.081, 1.862, "fff8e4")
part("Zaal_Salon")

# Sightlines to each work from the centre of the room, with a folded brass label.
for s in [-1, 1]:
    box(s * 1.655, 0, 0, 0.074, 2.451, 0.111, "513322")
    box(0, s * 1.195, 0, 3.381, 0.07, 0.111, "513322")
    box(s * 1.613, 0, 0.045, 0.02, 2.344, 0.021, "bd9351")
    box(0, s * 1.149, 0.045, 3.235, 0.018, 0.021, "bd9351")
box(0, 0, -0.043, 3.266, 2.346, 0.046, "ede1ca")
box(1.989, -0.607, -0.071, 0.388, 0.246, 0.046, "f5efdf")
for k in range(6):
    w = rng.uniform(0.176, 0.319)
    box(1.826 + w / 2, -0.549 - k * 0.02, -0.046, w, 0.009, 0.009, "938572")
part("Zaal_Lijst", [(u, 1.989, d, t * q) for u, d, t in layout["frames"]])

v, radius = layout["mobile"], layout["plinth"]
turned(
    0,
    0,
    v,
    [(0, radius - 0.094), (0.074, radius - 0.094), (0.075, radius), (0.43, radius), (0.455, radius - 0.025)],
    "e9dec6",
    48,
)
turned(0, 0.448, v, [(0, 0.495), (0.037, 0.493), (0.059, 0.42)], "845a36", 36)
turned(0, 0.491, v, [(0, 0.202), (0.09, 0.132), (0.288, 0.059), (1.691, 0.032)], dark, 20)
part("Zaal_Sokkel")


# An original kinetic sculpture. Each lacquered blade has a curved, twisted skin.
def sail(x, y, z, length, w, angle, twist, colour):
    pts = []
    for i in range(23):
        t = i / 22
        for sign in [-1, 1]:
            a = (t - 0.5) * length
            b = (sign * w * 0.5 + (0.5 - t) * 0.32) * max(0.012, sin(pi * t)) ** 0.81
            pts.append(
                (
                    x + a * cos(angle) - b * sin(angle),
                    y + a * sin(angle) + b * cos(angle),
                    z + 0.13 * sin(t * pi) + twist * b * (t - 0.5),
                )
            )
    add(pts, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(22)], colour, 22)


rod((-1.534, 1.953, 0.12), (1.399, 2.329, -0.147), 0.031, bronze, 14)
rod((-0.304, 2.106, 0.02), (0.58, 3.673, -0.17), 0.029, dark, 14)
rod((-0.04, 2.165, 0), (0.927, 1.345, 0.311), 0.026, bronze, 14)
for x, y, z in [(0, 2.15, 0), (-1.38, 1.98, 0.11), (0.93, 1.35, 0.31), (0.49, 3.515, -0.157)]:
    oval(x, y, z, 0.082, 0.082, 0.082, bronze)
sail(-1.14, 1.855, 0.032, 1.187, 0.784, 0.872, 1.13, "123e79")
sail(1.085, 2.538, -0.23, 1.36, 0.741, 0.734, -1.23, "db3f1e")
sail(0.747, 1.389, 0.186, 1.02, 0.52, -0.439, 1.33, "f1a61f")
sail(0.092, 3.506, -0.255, 1.84, 0.618, -0.279, -1.51, "147674")
oval(-0.248, 2.22, 0, 0.179, 0.179, 0.179, "db8834", 20)
part("Zaal_Omloop")

# Schouwburg. A projecting central bay with three arches and matching returns,
# smaller bays on the wings, and an attic with swags and portrait medallions.
bays = [(x, 0, 0, 0) for x in (-5.542, 0, 5.542)]
returns = [(s * 9.013, 0, -2.564, s * q) for s in [-1, 1]]
sides = [(s * 11.863, 0, -5.11, 0) for s in [-1, 1]]


# Rusticated stone, rising to the level of the stamped urban roof tile.
def fabric(x, z, w, yaw, opening=0):
    start = len(vertices)

    def course(y, z, h, depth, colour):
        if not opening or y - h / 2 >= 2.85:
            box(0, y, z, w, h, depth, colour)
            return
        width = w / 2 - opening
        for side in (-1, 1):
            box(side * (opening + width / 2), y, z, width, h, depth, colour)
        above = y + h / 2 - 2.85
        if above > 0:
            box(0, 2.85 + above / 2, z, 2 * opening, above, depth, colour)

    course(9.112, -0.16, 18.901, 0.61, "b8ae98")
    for i in range(15):
        course(0.208 + i * 0.454, 0.159, 0.433, 0.117, rng.choice(cream))
    for y, h, d, c in [
        (0.219, 0.704, 0.389, "8b8070"),
        (0.621, 0.078, 0.439, "aca392"),
        (6.874, 0.145, 0.598, shadow),
        (7.009, 0.143, 0.683, ivory),
        (7.247, 0.328, 0.72, limestone),
        (7.471, 0.113, 0.793, chalk),
        (13.828, 0.192, 0.362, ivory),
        (14.128, 0.33, 0.449, limestone),
        (14.37, 0.153, 0.484, chalk),
        (16.228, 0.148, 0.448, ivory),
        (16.462, 0.211, 0.583, limestone),
        (16.88, 0.159, 0.728, ivory),
        (17.107, 0.197, 0.943, chalk),
        (17.352, 0.288, 0.582, shadow),
        (18.46, 0.249, 0.627, ivory),
        (18.66, 0.142, 0.798, "b5aa94"),
    ]:
        course(y, d * 0.39, h, d, c)
    for i in range(round(w / 0.329)):
        box(-w / 2 + 0.167 + i * 0.329, 16.693, 0.532, 0.132, 0.239, 0.246, ivory)
    rotate(start, x, z, yaw)


fabric(0, 0, 18.124, 0, layout["foyer"]["opening"])
for x, y, z, a in returns:
    fabric(x, z, 5.348, a)
for x, y, z, a in sides:
    fabric(x, z, 5.913, a)
fabric(-14.721, -12.848, 15.719, -q)
fabric(14.676, -7.21, 4.362, q)
part("T_Gevel")

# Round-headed glazed door leaves, fans of radial iron bars, arched masonry.
for i in range(26):
    a, b = pi * i / 26, pi * (i + 1) / 26
    arch(4.144, 0.279, 0.016, 1.836, a, b, 0.039, "233641")
    arch(4.144, 0.421, 1.826, 1.914, a, b, 0.318, chalk)
    arch(4.144, 0.356, 1.917, 2.26, a + 0.005, b - 0.005, 0.259, rng.choice(cream))
    arch(4.144, 0.46, 2.262, 2.327, a, b, 0.324, "ac9e85")
    if i % 2 == 0:
        girder((0, 4.139), (1.82 * cos(a), 4.144 + 1.82 * sin(a)), 0.333, 0.027, 0.063, dark)
for x in [-2.155, 2.155]:
    box(x, 2.075, 0.328, 0.453, 4.163, 0.343, limestone)
    for j in range(8):
        box(x, 0.723 + j * 0.442, 0.519, 0.468, 0.025, 0.089, "82796a")
    box(x, 4.046, 0.412, 0.576, 0.192, 0.424, chalk)
    box(x, 0.193, 0.426, 0.541, 0.85, 0.448, "8d8376")
box(0, 4.064, 0.383, 3.68, 0.176, 0.261, chalk)
box(0, 6.273, 0.497, 0.57, 0.721, 0.338, "d1c5aa")
box(0, 6.625, 0.492, 0.75, 0.098, 0.441, ivory)
part("T_Poort", bays + returns)

# Leave the central bay open, keeping its fanlight and both through arches.
box(0, 2.065, 0.24, 3.776, 4.22, 0.077, "302f28")
for x in [-1.768, -0.884, 0, 0.884, 1.768]:
    box(x, 2.028, 0.413, 0.094, 4.074, 0.146, "d9d4c2")
for x in [-1.325, -0.442, 0.442, 1.325]:
    box(x, 1.966, 0.311, 0.814, 3.895, 0.049, blue)
    box(x, 0.366, 0.417, 0.81, 0.659, 0.126, "b4aea0")
    box(x, 3.411, 0.386, 0.817, 1.163, 0.09, "304658")
    for y in [0.349, 2.891, 3.902]:
        box(x, y, 0.442, 0.874, 0.123, 0.123, "d8d3c4")
    rod((x + 0.236, 1.103, 0.598), (x + 0.236, 1.608, 0.598), 0.027, bronze)
    for y in [1.128, 1.591]:
        rod((x + 0.236, y, 0.442), (x + 0.236, y, 0.603), 0.024, dark)
part("T_Deuren", [bays[0], bays[2], *returns])
theatre_foyer(layout["foyer"], part)

# Deep mullions, paired consoles and stone balconies.
box(0, 10.507, 0.298, 2.911, 4.647, 0.36, shadow)
box(0, 10.406, 0.487, 2.64, 4.621, 0.083, "304951")
for x in [-1.214, 0, 1.214]:
    box(x, 10.463, 0.582, 0.108, 4.59, 0.138, chalk)
for y in [8.207, 9.847, 12.639]:
    box(0, y, 0.576, 2.59, 0.148, 0.143, chalk)
for s in [-1, 1]:
    box(s * 1.516, 10.482, 0.508, 0.26, 4.921, 0.418, ivory)
    box(s * 1.623, 10.482, 0.702, 0.061, 4.921, 0.148, "b3a68f")
    turned(
        s * 1.943,
        7.595,
        0.508,
        [
            (0, 0.33),
            (0.37, 0.33),
            (0.459, 0.268),
            (0.548, 0.305),
            (0.621, 0.226),
            (5.09, 0.216),
            (5.249, 0.274),
            (5.311, 0.29),
            (5.601, 0.398),
        ],
        "cbbfa7",
        16,
    )
    box(s * 1.943, 13.254, 0.517, 0.761, 0.215, 0.937, ivory)
    for k in range(6):
        oval(
            s * 1.943 + 0.26 * cos(k * pi / 3),
            12.989,
            0.508 + 0.26 * sin(k * pi / 3),
            0.103,
            0.222,
            0.098,
            "bfb198",
        )
    box(s * 1.319, 7.944, 0.856, 0.333, 0.994, 0.507, limestone)
    box(s * 1.319, 8.514, 0.856, 0.431, 0.167, 0.631, chalk)
    for k in range(5):
        box(s * 1.329, 6.818 + k * 0.133, 0.643 + k * 0.056, 0.362, 0.158, 0.288 + k * 0.082, ivory)
    oval(s * 1.329, 6.756, 0.777, 0.179, 0.182, 0.169, limestone)
for y, h, w, d, c in [
    (13.446, 0.153, 4.853, 0.916, ivory),
    (13.276, 0.098, 4.658, 0.806, limestone),
    (12.817, 0.201, 3.376, 0.842, ivory),
    (12.97, 0.071, 3.591, 0.91, chalk),
    (7.411, 0.182, 3.478, 1.356, chalk),
    (7.562, 0.127, 3.218, 1.281, ivory),
]:
    box(0, y, d * 0.529, w, h, d, c)
for n in range(10):
    turned(
        -1.06 + n * 0.235,
        7.633,
        1.073,
        [
            (0, 0.089),
            (0.127, 0.083),
            (0.217, 0.061),
            (0.318, 0.096),
            (0.392, 0.103),
            (0.581, 0.044),
            (0.705, 0.088),
            (0.778, 0.092),
        ],
        "aea08a",
        9,
    )
box(0, 8.433, 1.058, 2.507, 0.146, 0.351, chalk)
# Garlands and cameos above each column.
oval(0, 15.191, 0.264, 0.436, 0.495, 0.193, ivory, 22)
oval(0, 15.198, 0.404, 0.337, 0.421, 0.141, "a39887", 22)
oval(0.049, 15.236, 0.533, 0.192, 0.249, 0.121, ivory)
oval(0.019, 14.994, 0.537, 0.263, 0.093, 0.119, ivory)
for s in [-1, 1]:
    for j in range(15):
        u = j / 14
        oval(
            s * (0.408 + u * 2.35),
            15.494 - 0.61 * sin(pi * u),
            0.297,
            0.14,
            0.132 + 0.036 * cos(j * pi),
            0.11,
            rng.choice(cream),
            7,
        )
    for k in range(7):
        oval(s * (2.552 + 0.087 * sin(k)), 15.391 - 0.102 * k, 0.333, 0.089, 0.092, 0.084, ivory, 7)
for j in range(16):
    x = -2.469 + j * 0.33
    turned(
        x,
        17.356,
        0.203,
        [
            (0, 0.14),
            (0.144, 0.088),
            (0.303, 0.123),
            (0.457, 0.078),
            (0.656, 0.061),
            (0.862, 0.117),
            (0.998, 0.109),
        ],
        "ded4b9",
        8,
    )
part("T_Balkon", bays + sides + [(-14.721, 0, -8.126, -q), (-14.721, 0, -13.775, -q)])

for i in range(14):
    box(0, 0.27 + i * 0.468, 0.282, 1.247, 0.436, 0.436, "ccbfaa")
for i in range(17):
    box(0, 7.741 + i * 0.5, 0.221, 1.169, 0.468, 0.488, "d1c7b1")
for h in [7.084, 7.339, 16.528, 17.186, 18.429]:
    box(0, h, 0.368, 1.339, 0.179, 0.638, chalk)
box(0, 17.946, 0.224, 1.157, 1.117, 0.519, limestone)
box(0, 17.946, 0.511, 0.889, 0.844, 0.104, "b9ab97")
box(0, 18.788, 0.211, 0.738, 0.351, 0.713, "aca594")
turned(
    0,
    18.93,
    0.176,
    [
        (0, 0.356),
        (0.096, 0.392),
        (0.21, 0.175),
        (0.304, 0.208),
        (0.553, 0.428),
        (0.657, 0.476),
        (0.816, 0.45),
        (0.923, 0.389),
        (1.003, 0.455),
        (1.089, 0.281),
        (1.188, 0.18),
    ],
    "413f37",
    18,
)
oval(0, 20.176, 0.176, 0.157, 0.15, 0.15, dark)
pillars = [(x, 0, 0, 0) for x in [-8.671, -2.77, 2.77, 8.671]]
pillars += [(s * x, 0, -5.11, 0) for x in [9.522, 14.314] for s in [-1, 1]]
pillars += [(-14.721, 0, z, -q) for z in [-5.536, -11.03, -16.55, -20.3]]
part("T_Steen", pillars)

for x in [-8.19, -2.771, 2.771, 8.19]:
    box(x, 2.167, 0.578, 0.987, 1.558, 0.189, "353432")
    box(x, 2.983, 0.591, 1.01, 0.058, 0.245, bronze)
    box(x, 2.937, 0.702, 0.882, 0.042, 0.084, light)
for x, y, z, a in sides + [(-14.721, 0, -8.126, -q), (-14.721, 0, -13.775, -q)]:
    start = len(vertices)
    box(0, 3.939, 0.349, 2.988, 3.652, 0.327, "ad9e88")
    box(0, 3.939, 0.517, 2.745, 3.433, 0.072, ivory)
    box(0, 5.812, 0.446, 3.142, 0.131, 0.506, ivory)
    rotate(start, x, z, a)
# Bronze figures on the side niches.
for x, y, z, a in returns:
    start = len(vertices)
    box(0, 10.453, 0.218, 2.009, 3.561, 0.222, "81745f")
    for s in [-1, 1]:
        turned(s * 1.095, 7.6, 0.341, [(0, 0.263), (0.237, 0.215), (4.9, 0.215), (5.04, 0.267)], ivory)
    for j in range(22):
        arch(12.13, 0.345, 1.003, 1.247, j * pi / 22, (j + 1) * pi / 22, 0.297, ivory)
        arch(12.13, 0.2, 0.031, 1.002, j * pi / 22, (j + 1) * pi / 22, 0.279, "81745f")
    box(0, 8.494, 0.598, 1.545, 0.541, 0.727, limestone)
    loft(
        [
            (0, 8.767, 0.644, 0.447, 0.321),
            (-0.118, 9.716, 0.658, 0.245, 0.224),
            (0.022, 10.241, 0.674, 0.293, 0.204),
            (0, 10.692, 0.664, 0.402, 0.229),
            (0, 10.81, 0.66, 0.132, 0.124),
        ],
        "454336",
    )
    oval(0, 11.027, 0.69, 0.189, 0.256, 0.207, "454336")
    for s in [-1, 1]:
        rod((s * 0.286, 10.631, 0.689), (s * 0.476, 10.135, 0.712), 0.103, "454336")
        rod((s * 0.476, 10.135, 0.712), (s * 0.212, 10.289 + 0.25 * s, 0.91), 0.082, "454336")
    rotate(start, x, z, a)
part("T_Beeld")

# The ridge reaches 30 m above the avenue 14 m behind the central doors.
# The returns start their own hip five metres back. The two valleys finish
# on the long slopes above the auditorium. See the centre DSM in ROAM.md.
peak = (0, 30.27, -14.27)
rear = (0, 30.27, -21.14)
for side in [-1, 1]:
    corner = (side * 9.02, 18.45, -0.123)
    hip = (side * 9.02, 22.896, -5.462)
    valley = (side * 9.02, 22.896, -10.51)
    low = (side * 9.02, 18.48, -5.186)
    outer = (side * 14.43, 18.48, -5.186)
    back = (side * 14.43, 18.48, -21.14)
    add(
        [(0, 18.45, -0.123), corner, hip, peak, valley, low, outer, back, rear],
        [(0, 1, 2, 3), (2, 4, 3), (2, 5, 4), (5, 6, 4), (4, 6, 7, 8, 3)],
        "545657",
    )
    for a, b in [(corner, hip), (hip, peak), (hip, valley), (valley, outer), (outer, back)]:
        rod(a, b, 0.063, "89887d", 6)
    # Close the rear edge where the two surveyed roof meshes overlap.
    add([rear, back, (0, 17.98, rear[2])], [(0, 1, 2)], "555653")
rod(peak, rear, 0.108, "908e84", 8)
# The eastern wing projects over a chamfered bay behind the arch. Its
# short, sloping ridge runs into the main roof at the back of the valley.
return_roof = [
    (7.47, 24.066, -12.15),
    (12.36, 22.618, -10.893),
    (17.18, 18.59, -8.621),
    (17.18, 18.59, -13.063),
    (14.49, 18.59, -15.617),
    (7.47, 18.59, -16.721),
    (7.47, 18.59, -5.57),
    (14.49, 18.59, -5.57),
]
add(return_roof, [(0, 1, 7), (0, 7, 6), (1, 2, 7), (1, 3, 2), (1, 4, 3), (0, 4, 1), (0, 5, 4)], "545657")
for i in [0, 2, 3, 4, 7]:
    rod(return_roof[1], return_roof[i], 0.057, "89887d", 6)
box(0, 18.395, -13.07, 28.812, 0.171, 15.799, "787872")
part("T_Dak")
theatre_block(layout)
# Dakterras • the tiled terrace faces the university library on Ladeuzeplein.
deck = layout["deck"]
L, R, F, B, H = (deck[k] for k in ("left", "right", "front", "back", "floor"))
H -= layout["museum"]["y"]
W, D, C, A = R - L, F - B, (R + L) / 2, (F + B) / 2
box(C, H - 1.42, A, W, 2.733, D, "caba9e")
for i in range(24):
    for j in range(16):
        box(
            L + W * (i + 0.5) / 24,
            H - 0.046,
            B + D * (j + 0.5) / 16,
            W / 24 - 0.01,
            0.092,
            D / 16 - 0.011,
            rng.choice(["e6e1d5", "dfddd1", "e9e3d8", "dcd9d0", "e4e0d9"]),
        )
# Low terrace edge, brushed steel top rail, slim cable net.
steel = "6d7675"
for x, z, u, d in [(L, F, R, F), (L, B, R, B), (L, B, L, F), (R, B, R, F)]:
    start = len(vertices)
    span = hypot(u - x, d - z)
    box(0, H - 0.075, 0, span + 0.16, 0.32, 0.282, "c6bda8")
    box(0, H + 1.092, 0, span + 0.077, 0.052, 0.082, steel)
    box(0, H + 1.124, 0, span + 0.09, 0.018, 0.091, "c4c6b9")
    for j in range(7):
        box(0, H + 0.193 + j * 0.135, 0, span, 0.012, 0.014, "656e69")
    for j in range(12):
        box((j / 11 - 0.5) * span, H + 0.57, 0, 0.053, 1.071, 0.068, steel)
    rotate(start, (x + u) / 2, (z + d) / 2, atan2(z - d, u - x))
# The white tensile canopy arcs up to a single high point.
for x, d in deck["posts"]:
    turned(x, H, d, [(0, 0.149), (0.153, 0.149), (0.189, 0.056), (3.298, 0.056)], steel)
    oval(x, H + 3.311, d, 0.083, 0.086, 0.083, bronze)
for j, (x, d) in enumerate(deck["posts"]):
    u, v = deck["posts"][(j + 1) % 4]
    pts = []
    for row in range(10):
        f = row / 10
        for i in range(17):
            t = i / 16
            pull = 1 - 0.069 * sin(pi * t)
            a = (x + (u - x) * t + 42.9) * (1 - f) * pull
            b = (d + (v - d) * t + 11.7) * (1 - f) * pull
            pts.append((-42.9 + a, H + 3.27 + 1.64 * f**2 - 0.16 * sin(pi * t) * (1 - f), -11.7 + b))
    pts.append((-42.9, H + 4.91, -11.7))
    faces = [(k, k + 1, k + 18, k + 17) for k in range(153) if k % 17 < 16] + [
        (k, k + 1, 170) for k in range(153, 169)
    ]
    add(pts, faces, "fff6de", len(faces))
    for k in range(16):
        rod(pts[k], pts[k + 1], 0.017, ivory)
    for k in range(9):
        rod(pts[k * 17], pts[k * 17 + 17], 0.016, ivory)
    for k in range(1, 16, 2):
        a, b, c = pts[k]
        rod((a, b, c), (a, b - 0.158, c), 0.011, dark)
        oval(a, b - 0.206, c, 0.062, 0.077, 0.062, light, 8)
# Upper volumes and skylights beyond the terrace.
for x, z, w, d, h in [
    (-14, -16, 15, 12, 4.35),
    (-44, -27, 11, 12, 1.825),
    (4, -9, 12, 14, 2.182),
    (-2, -24, 8, 7, 1.724),
]:
    box(x, 11.67 + h * 0.5, z, w, h, d, "cdbfa9")
    box(x, 11.79 + h, z, w + 0.17, 0.219, d + 0.17, "e3d6c3")
    for j in range(4):
        box(x - w * 0.35 + j * w * 0.233, 11.962 + h, z, w * 0.176, 0.246, d * 0.578, "5a7376")
        for t in range(5):
            box(
                x - w * 0.35 + j * w * 0.233,
                12.101 + h,
                z - d * 0.29 + t * d * 0.145,
                w * 0.182,
                0.052,
                0.058,
                "b2b7ae",
            )
part("M_Dakterras")
for side in (-1, 1):
    for sign in (-1, 1):
        rod((side * 0.331, 0, sign * 0.314), (side * 0.314, 0.741, sign * 0.307), 0.024, dark)
for j in range(6):
    box(-0.403 + 0.161 * j, 0.768, 0, 0.156, 0.061, 0.9, "bc9160")
for j in range(2):
    x = 0.268 * (-1) ** j
    turned(x, 0.797, 0.211, [(0, 0.063), (0.108, 0.076), (0.117, 0.076)], "f4ebe0")
    turned(x, 0.91, 0.211, [(0, 0.059), (0.009, 0.059)], "4c2714")
turned(0, 0.801, 0, [(0, 0.074), (0.128, 0.067), (0.17, 0.032), (0.192, 0.032)], "206957")
for k in range(3):
    rod((0, 0.963, 0), (0.05 * k - 0.05, 1.155, 0.034), 0.006, "526438")
    oval(0.05 * k - 0.05, 1.165, 0.034, 0.037, 0.034, 0.028, "f0aa37", 7)
part("M_Tafel", [(u, H, d, 0) for u, d in deck["tables"]])
for j, colour in enumerate(["af3824", "127f81", "c5b439"]):
    for s in [-1, 1]:
        rod((s * 0.205, 0.035, 0.224), (s * 0.205, 0.454, -0.19), 0.022, colour)
        rod((s * 0.205, 0.035, -0.229), (s * 0.205, 0.459, 0.171), 0.022, colour)
        rod((s * 0.205, 0.454, 0.19), (s * 0.205, 0.901, 0.239), 0.018, colour)
    for i in range(5):
        box(0, 0.457, -0.192 + i * 0.091, 0.47, 0.036, 0.076, colour)
    for i in range(3):
        box(0, 0.656 + 0.102 * i, 0.217 + 0.012 * i, 0.483, 0.088, 0.034, colour)
    seats = []
    for i, (u, d) in enumerate(deck["tables"]):
        for k in range(3):
            a = 0.21 * i + k * 2 * pi / 3
            if (i + k) % 3 == j:
                seats.append((u + 0.842 * sin(a), H, d + 0.842 * cos(a), a))
    part("M_Stoel" + str(j), seats)
turned(0, 0, 0, [(0, 0.334), (0.55, 0.414), (0.576, 0.436), (0.625, 0.436)], "daccaf", 18)
turned(0, 0.61, 0, [(0, 0.382), (0.024, 0.382)], "483021")
rod((0, 0.625, 0), (0.051, 1.561, 0), 0.043, "65462d")
for i in range(9):
    a = 2 * pi * i / 9
    x, z, y = 0.314 * sin(a), 0.314 * cos(a), 1.473 + rng.random() * 0.55
    rod((0.039, 1.105, 0), (x, y, z), 0.015, "64513a")
    for j in range(14):
        s, t = rng.uniform(-0.189, 0.189), rng.uniform(-0.189, 0.189)
        oval(
            x + s,
            y + rng.uniform(-0.102, 0.213),
            z + t,
            0.103,
            0.069,
            0.083,
            rng.choice(["485f2d", "81933a", "597333", "52622a"]),
            6,
        )
part("M_Olijf", [(u, H, d, 0) for u, d in deck["pots"]])


for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Kunsten.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
    export_extras=True,
)
