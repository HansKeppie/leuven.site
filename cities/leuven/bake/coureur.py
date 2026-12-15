"""Borstelsstraat 20, Kessel-Lo.

blender -b --factory-startup --python cities/leuven/bake/coureur.py
"""

import sys
from itertools import pairwise
from math import cos, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from display_bicycle import bicycle, ring

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
brick, clinker, stone, granite = "a65745", "954b3b", "c5bdb1", "98918b"
cream, mint, ash, ivory = "f9eed1", "72a895", "a49d92", "fffaf0"
ink, iron, zinc, glass = "151c24", "30323a", "83837f", "526173"
red, sky, amber, leaf = "ee4034", "007cca", "ffc629", "50b55c"
a, b, depth = -4.01, -1.01, 6.32
gate = (a + b) / 2
house, pane = -0.051, 2.161
left, right = -4.31, 4.27
lights = [(gate, 1.175), (house, 1.017), (pane, 1.195)]


def rect(x, y, z, w, h, d, c, t=0.066):
    for k in (-1, 1):
        box(x + k * (w - t) / 2, y, z, t, h, d, c)
        box(x, y + k * (h - t) / 2, z, w - 2 * t, t, d, c)


def poly(xy, z, c):
    add([(x, y, z) for x, y in xy], [list(range(len(xy)))], c)


# The roof above the street runs across the long pitched shed.
# Keep the rear edge deep enough to overlap the original roof.
for x0, x1, y0, y1 in [
    (left, right, 6.477, 6.817),
    (left, right, 3.239, 4.436),
    (left, a, -0.137, 3.239),
    (b, -0.531, -0.139, 3.239),
    (0.429, 1.366, 0.55, 3.239),
    (2.956, right, 0.55, 3.239),
    (1.366, 2.956, 0.55, 0.939),
]:
    box((x0 + x1) / 2, (y0 + y1) / 2, -0.038, x1 - x0, y1 - y0, 0.279, brick)
edge = left
for x, w in lights:
    lo = x - w / 2
    box((edge + lo) / 2, 5.457, -0.038, lo - edge, 2.042, 0.279, brick)
    edge = x + w / 2
box((edge + right) / 2, 5.457, -0.038, right - edge, 2.042, 0.279, brick)
for u in (left + 0.082, right - 0.079):
    box(u, 3.315, -4.571, 0.166, 7.021, 9.239, clinker)
    add([(u, 6.792, 0), (u, 9.625, -4.389), (u, 6.792, -9.116)], [(0, 1, 2)], clinker)
box(-0.02, 3.248, -9.037, 8.56, 7.088, 0.12, clinker)
for u in (-3.095, 3.164):
    box(u, 9.784, -4.792, 0.427, 1.31, 0.793, clinker)
save("Coureur_Brick")
for x in (-3.095, 3.164):
    box(x, 10.43, -4.792, 0.49, 0.089, 0.859, iron)
for z in [0.396, -9.177]:
    add(
        [(u, y, d) for u in (-4.375, 4.334) for y, d in ((6.796, z), (9.733, -4.394))], [(0, 1, 3, 2)], "935449"
    )
rod((-4.39, 9.7, -4.394), (4.36, 9.7, -4.394), 0.089, "773f33")
save("Coureur_Tile")


# Mint and ivory glazed headers follow a shallow arch above every opening.
def arch(x, y, width, count, rise):
    w = width / 2

    def corner(index, h):
        k = index * 2 / count - 1
        return (x + k * (w + 0.34 * h), y + rise * (1 - k * k) + h, 0.131)

    for i in range(count):
        add(
            [corner(i + t, h) for t, h in [(0, 0), (0.959, 0), (0.959, 0.204), (0, 0.204)]],
            [(0, 1, 2, 3)],
            mint if i % 2 else cream,
        )


for x, w in lights:
    arch(x, 6.221, w, 13, 0.061)
    box(x, 4.445, 0.155, w + 0.168, 0.118, 0.333, granite)
    rect(x, 5.452, -0.004, w + 0.011, 2.08, 0.122, ink)
    box(x, 5.451, 0.045, 0.059, 2.041, 0.083, iron)
    box(x, 6.367, 0.018, w, 0.303, 0.145, brick)
    box(x, 6.19, 0.027, w, 0.061, 0.116, ink)
arch(gate, 3.417, 3.1, 39, 0.32)
arch(house, 3.432, 0.886, 11, 0.055)
arch(pane, 3.432, 1.539, 19, 0.085)
box(-0.02, 6.815, 0.204, 8.691, 0.235, 0.537, iron)
box(-0.02, 6.923, 0.463, 8.736, 0.039, 0.037, zinc)
for x in (-4.29, 4.236):
    rod((x, 3.952, 0.169), (x, 4.029, 0.178), 0.043, iron)
rod((left, 4.022, 0.146), (right, 4.022, 0.146), 0.019, iron)
rod((-4.238, -0.188, 0.192), (-4.238, 6.839, 0.192), 0.051, ash)
rod((-4.238, -0.118, 0.192), (-4.238, 1.495, 0.192), 0.055, iron)
for y in (1.469, 4.038, 6.549):
    rod((-4.238, y - 0.051, 0.192), (-4.238, y + 0.017, 0.192), 0.069, zinc)
for x in (a - 0.124, b + 0.238):
    box(x, 1.568, 0.032, 0.271 if x < a else 0.487, 3.434, 0.261, granite)
box(gate, 3.312, 0.078, 3.624, 0.167, 0.246, ash)
box(gate, 3.254, 0.206, 3.793, 0.089, 0.053, iron)
for ox in (-1.592, -0.562, 0.462, 1.516):
    rod((gate + ox, 3.338, 0.193), (gate + ox, 3.338, 0.246), 0.054, iron)
    rod((gate + ox, 3.338, 0.246), (gate + ox, 3.338, 0.269), 0.032, stone, 6)
for x, w in ((house, 1.138), (pane, 1.762)):
    box(x, 3.321, 0.072, w, 0.158, 0.225, stone)
box(2.35, 0.175, 0.057, 3.841, 0.763, 0.196, stone)
box(pane, 0.912, 0.148, 1.843, 0.137, 0.363, stone)
box(pane, 0.194, 0.167, 0.706, 0.375, 0.047, zinc)
for j in (-1, 0, 1):
    for k in (0, 1):
        box(pane + j * 0.216, 0.111 + k * 0.173, 0.196, 0.183, 0.141, 0.04, "556360")
for j in range(4):
    box(pane, 0.247 + j * 0.034, 0.219, 0.679, 0.013, 0.028, iron)
save("Coureur_Arches")

rect(house, 1.687, -0.006, 0.968, 3.139, 0.083, ink, 0.096)
box(house, 0.087, 0.089, 1.104, 0.198, 0.48, granite)
box(house, 0.621, -0.053, 0.925, 0.857, 0.125, ink)
box(house, 2.389, 0.013, 0.907, 0.137, 0.087, ink)
rod((house + 0.317, 1.174, 0.093), (house + 0.317, 1.675, 0.093), 0.017, stone)
for y in (1.21, 1.638):
    rod((house + 0.317, y, 0.018), (house + 0.317, y, 0.095), 0.019, ash)
box(0.602, 1.884, 0.147, 0.122, 0.179, 0.047, amber)
box(0.602, 1.859, 0.179, 0.066, 0.054, 0.03, iron)
rect(pane, 2.103, 0.026, 1.605, 2.331, 0.148, ink, 0.072)
box(pane, 2.529, 0.042, 1.549, 0.088, 0.14, ink)
box(pane, 2.09, -0.193, 1.611, 2.312, 0.03, "635f54")
for j in range(27):
    box(
        pane - 0.741 + j * 0.057,
        2.096,
        -0.153,
        0.038,
        2.3,
        0.063,
        ["c1b6a2", "a09788", "958574", "d7d0bc"][j % 4],
    )
box(-0.747, 1.424, 0.232, 0.274, 0.646, 0.13, iron)
for y in (1.21, 1.53):
    box(-0.747, y, 0.304, 0.177, 0.035, 0.017, ash)
    box(-0.747, y + 0.15, 0.303, 0.235, 0.054, 0.015, ink)
box(-0.748, 1.93, 0.183, 0.467, 0.237, 0.054, iron)
save("Coureur_House")
for x, w in lights:
    for s in (-1, 1):
        box(
            x + s * (w / 4 - 0.013), 5.372, -0.011, w / 2 - 0.078, 1.697, 0.036, "405364" if s < 0 else "57626a"
        )
for y, h in ((1.675, 1.279), (2.801, 0.703)):
    box(house, y, -0.021, 0.792, h, 0.036, glass)
save("Coureur_Glass")
poly(
    [(pane + u, y) for u, y in [(-0.755, 0.989), (0.755, 0.989), (0.755, 3.215), (-0.755, 3.215)]],
    0.028,
    "83939e",
)
for x in (gate - 0.5, gate + 0.5):
    poly(
        [(x + u, y) for u, y in [(-0.465, 0.314), (0.465, 0.314), (0.465, 2.658), (-0.465, 2.658)]],
        -depth,
        "88a1ad",
    )
save("Coureur_Screen")


# A new drawing for the gate. The upright bicycle climbs a diagonal
# through a broken wheel. The second leaf turns into the passage.
def gate_panel(right_panel):
    def patch(points, col, z=0.005):
        poly(points, z, col)

    def line(points, w=0.012, c=ink, z=0.014):
        for p, q in pairwise(points):
            rod((*p, z), (*q, z), w, c, 6)

    def disk(x, y, r, c, z=0.014):
        patch([(x + r * cos(a * pi / 8), y + r * sin(a * pi / 8)) for a in range(16)], c, z)

    box(0, 1.63, -0.048, 1.486, 3.141, 0.089, ink)
    patch([(-0.72, 0.083), (0.72, 0.083), (0.72, 3.166), (-0.72, 3.166)], ivory, 0.001)
    patch([(-0.72, 0.083), (0.72, 0.083), (0.72, 0.617), (-0.72, 0.31)], amber)
    patch([(-0.72, 3.166), (0.72, 3.166), (0.72, 2.273), (-0.72, 2.965)], leaf)
    line([(-0.72, 0.31), (0.72, 0.617)], 0.023)
    line([(-0.72, 2.965), (0.72, 2.273)], 0.023)
    if right_panel:
        patch([(-0.72, 0.668), (0.72, 1.186), (0.72, 2.266), (-0.72, 2.949)], sky)
        for cx, cy, r in ((-0.336, 1.924, 0.324), (0.365, 0.944, 0.226), (0.258, 2.385, 0.141)):
            for k in range(14):
                a = k * pi / 7
                box(cx + r * cos(a), cy + r * sin(a), 0.018, r * 0.24, r * 0.23, 0.017, ink, a)
            disk(cx, cy, r, ink, 0.021)
            disk(cx, cy, r * 0.769, ivory, 0.024)
            for k in range(5):
                a = k * 2 * pi / 5
                line([(cx, cy), (cx + r * 0.913 * cos(a), cy + r * 0.913 * sin(a))], 0.055 * r, z=0.027)
            disk(cx, cy, r * 0.251, ink, 0.037)
    else:
        patch([(-0.72, 0.31), (-0.47, 0.365), (-0.242, 2.738), (-0.72, 2.963)], red)
        patch([(0.21, 1.076), (0.72, 1.341), (0.72, 2.272)], red)
        line([(-0.47, 0.365), (-0.242, 2.738)], 0.021)
        line([(0.72, 1.341), (0.21, 1.076), (0.72, 2.272)], 0.021)
        for x, y in ((-0.14, 1.293), (0.085, 2.278)):
            ring(x, y, 0.026, 0.338, 0.023, ink, count=32)
            disk(x, y, 0.039, ink, 0.04)
        rear, crank, seat, neck, front = (
            (-0.14, 1.293),
            (-0.026, 1.72),
            (0.405, 1.524),
            (0.51, 2.066),
            (0.085, 2.278),
        )
        line([rear, seat, neck, front], 0.021, z=0.03)
        line([(0.49, 2.106), crank, seat, (0.554, 1.462)], 0.022, z=0.03)
        line([rear, crank], 0.012, z=0.03)
        line([(0.491, 1.379), (0.549, 1.603)], 0.034, z=0.03)
        line([neck, (0.601, 2.06), (0.614, 2.116), (0.559, 2.188), (0.467, 2.166)], 0.019, z=0.03)
        disk(*crank, 0.078, ink, 0.045)
        disk(*crank, 0.055, amber, 0.049)
        line([(-0.114, 1.812), (0.063, 1.629)], 0.013, z=0.05)
        for x in (-0.542, -0.293, -0.048, 0.195, 0.444):
            y = 0.76 + x * 0.352 + 0.038 * cos(x * 15)
            line([(x - 0.086, 0.21), (x, y + 0.132)], 0.012)
            for n in range(4):
                v = y - 0.079 * n
                u = x - 0.013 * n
                for s in (-1, 1):
                    dx = 0.103 * s
                    patch(
                        [(u, v - 0.109), (u + dx * 0.92, v - 0.052), (u + dx, v + 0.015), (u, v - 0.068)],
                        ink,
                        0.018,
                    )
    # Hop cone and bubbles on the top rail.
    for i in range(4):
        for j in range(4 - i):
            x = 0.31 + (j - 1.5 + 0.5 * i) * 0.146
            y = 3.123 - i * 0.113
            for w, h, c, z in ((0.09, 0.178, ink, 0.019), (0.064, 0.135, ivory, 0.022)):
                patch(
                    [(x - w, y), (x + w, y), (x + w * 0.91, y - 0.068), (x, y - h), (x - w * 0.91, y - 0.068)],
                    c,
                    z - i * 0.002,
                )
    for x, y, r in (
        (-0.596, 1.87, 0.058),
        (-0.479, 2.53, 0.026),
        (0.008, 0.91, 0.047),
        (0.409, 1.142, 0.031),
        (-0.052, 2.744, 0.044),
        (0.559, 0.24, 0.048),
        (-0.303, 0.165, 0.027),
    ):
        disk(x, y, r, ink, 0.02)
        disk(x, y, r * 0.747, sky if right_panel else red, 0.024)
    for k in range(1, 8):
        box(-0.72 + 0.18 * k, 1.63, 0.011, 0.003, 3.063, 0.004, "5a6568")
    box(0, 1.05, 0.011, 1.435, 0.008, 0.004, "8b9094")
    box(0, 2.43, 0.011, 1.435, 0.008, 0.004, "8b9094")


gate_panel(False)
move(0, -3.26, 0, 0.013)
start = len(vertices)
gate_panel(True)
move(start, -1.067, 0, -0.766, -pi / 2)
for i in range(10):
    box(-3.92 + i * 0.146, 1.633, -0.089, 0.141, 3.012, 0.025, "756856")
for y in (0.187, 1.555, 3.051):
    box(-3.265, y, -0.132, 1.452, 0.081, 0.075, ash)
for y, roll in ((0.847, 0.783), (2.315, -0.806)):
    box(-3.265, y, -0.121, 1.89, 0.086, 0.055, ash, roll)
save("Coureur_Mural")

# Room for bicycles behind the gate, with a second glazed entrance.
# A low frieze, the painted stripes and the fixtures lead to the door.
box(gate, -0.062, -3.154, 3.018, 0.252, 6.52, "97543e")
box(gate, 3.244, -3.149, 3.075, 0.071, 6.44, "b7ab95")
for x in (-4.084, -0.942):
    box(x, 1.612, -3.218, 0.146, 3.194, 6.422, "d8cebb")
    box(x, 0.475, -3.213, 0.154, 0.824, 6.397, "716c64")
for j, c in enumerate([sky, red, ink, amber, leaf]):
    box(-2.586 + 0.057 * j, 0.066, -3.126, 0.049, 0.004, 6.29, c)
for y in (0.16, 3.17):
    box(gate, y, -depth, 3.022, 0.177, 0.237, iron)
for x in [a + 0.24, b - 0.24]:
    box(x, 1.684, -depth, 0.488, 3.199, 0.204, "9b8973")
for x in (gate - 0.5, gate + 0.5):
    rect(x, 1.406, -depth, 1.034, 2.626, 0.17, iron, 0.082)
    box(x, 1.31, -depth + 0.042, 0.995, 0.096, 0.137, iron)
    box(x, 0.231, -depth + 0.039, 0.905, 0.181, 0.099, iron)
    handle = x + (0.391 if x < gate else -0.391)
    rod((handle, 0.929, -depth + 0.152), (handle, 1.264, -depth + 0.152), 0.026, ash)
    for y in (0.979, 1.215):
        rod((handle, y, -depth + 0.05), (handle, y, -depth + 0.162), 0.02, zinc)

box(gate, 2.903, -depth, 2.018, 0.39, 0.066, "60442c")
for i in range(40):
    box(gate - 0.985 + 0.05 * i, 2.903, -depth + 0.06, 0.02, 0.376, 0.05, "94653f")
for z in (-1.815, -4.536):
    box(gate, 3.174, z, 2.995, 0.076, 0.156, iron)
    rod((gate, 3.21, z), (gate, 2.947, z), 0.012, ink)
    turned(gate, 2.812, z, [(0, 0.159), (0.061, 0.144), (0.112, 0.051), (0.164, 0.038)], iron)
for n in range(4):
    z = -0.244 - n * 0.348
    box(-1.288, 2.652, z, 0.416, 0.065, 0.067, ash)
    rod((-1.352, 2.656, z), (-1.076, 2.91, z), 0.019, zinc)
# Medal rings on the boards behind two parked bicycles.
for i in range(4):
    box(-3.976, 1.461 + i * 0.207, -2.208, 0.067, 0.175, 2.236, "965d36")
for j in range(5):
    start = len(vertices)
    ring(0, 0, 0, 0.219, 0.02, [sky, amber, ink, leaf, red][j], count=32)
    move(start, -3.91, 1.861 - (j % 2) * 0.238, -2.989 + j * 0.389, pi / 2)
for z in (-0.579, -2.642, -4.749):
    box(-3.578, 0.094, z, 0.606, 0.059, 0.067, iron)
    for offset in (-0.069, 0.069):
        rod((-3.559 + offset, 0.092, z), (-3.559 + offset, 0.572, z), 0.019, iron)
    rod((-3.626, 0.572, z), (-3.487, 0.572, z), 0.019, iron)
save("Coureur_Passage")
for z, c, low in ((-1.438, "53ab9c", False), (-3.838, "e5aa28", True)):
    start = len(vertices)
    bicycle(0, 0.068, c, low, 0)
    move(start, -3.529, 0, z, pi / 2)
save("Coureur_Cycles")

# A glimpse through the glass. The bar is scenery behind the inner doors.
box(gate, 1.487, -8.697, 3.194, 3.258, 0.172, "9d7262")
for x in (a, b):
    box(x, 1.518, -7.471, 0.101, 3.22, 2.537, "b59777")
for y, c in [(-0.012, "995342"), (3.045, "86705c")]:
    box(gate, y, -7.471, 3.134, 0.163, 2.528, c)
box(gate, 0.561, -8.199, 2.88, 0.973, 0.289, "774729")
for j in range(24):
    box(gate + (j - 11.5) * 0.117, 0.594, -8.02, 0.108, 0.976, 0.091, ["9e6748", "b1784a", "92593c"][j % 3])
box(gate, 1.078, -8.114, 2.95, 0.099, 0.621, "d79a5b")
box(gate, 1.129, -8.118, 2.97, 0.034, 0.623, iron)
for x in (gate - 1, gate - 0.19, gate + 0.629):
    turned(x, 0.065, -7.321, [(0, 0.195), (0.034, 0.175), (0.056, 0.067), (0.638, 0.034), (0.657, 0.145)], iron)
    oval(x, 0.779, -7.321, 0.174, 0.059, 0.19, amber)
    rod((x - 0.133, 0.336, -7.171), (x + 0.133, 0.336, -7.171), 0.014, zinc)
    rod((x, 0.336, -7.171), (x, 0.336, -7.321), 0.016, zinc)
for x in (gate - 0.786, gate + 0.768):
    rod((x, 2.366, -7.842), (x, 3.01, -7.842), 0.009, ink)
    turned(x, 2.306, -7.842, [(0, 0.182), (0.043, 0.178), (0.184, 0.057), (0.24, 0.023)], "ca8037")
box(gate - 0.811, 1.881, -8.527, 1.045, 1.054, 0.051, "274440")
rect(gate - 0.811, 1.881, -8.516, 1.107, 1.139, 0.125, "624a39")
for j in range(6):
    box(gate - 0.844, 2.031 - 0.096 * j, -8.494, 0.628 - j * 0.037, 0.022, 0.007, cream)
    box(gate - 0.463, 2.031 - 0.096 * j, -8.494, 0.081, 0.023, 0.007, cream)
for j, c in enumerate([leaf, sky, red, amber]):
    x = gate + 0.021 + j * 0.383
    rod((x, 2.117, -8.596), (x, 2.117, -8.298), 0.024, zinc)
    for k in (-1, 1):
        rod((x, 2.117, -8.31), (x + 0.103 * k, 2.234, -8.31), 0.019, iron)
        rod((x + 0.103 * k, 2.234, -8.31), (x + 0.11 * k, 2.346, -8.296), 0.019, c)
    for k in (-0.05, 0.05):
        turned(
            x + k,
            1.149,
            -7.979,
            [(0, 0.031), (0.021, 0.017), (0.036, 0.024), (0.146, 0.041), (0.155, 0.043)],
            "eddbb6",
            8,
        )
save("Coureur_Bar")
for x in (gate - 0.786, gate + 0.768):
    oval(x, 2.304, -7.842, 0.143, 0.059, 0.143, "ffe4aa", 10)
for z in (-1.815, -4.536):
    oval(gate, 2.811, z, 0.135, 0.05, 0.135, "ffe1af", 10)
save("Coureur_Led")
sign("Taproom", gate - 0.811, 2.196, -8.49, 0.619, 0.134, cream)
sign("Brouwerij", -0.748, 1.971, 0.217, 0.289, 0.039, cream)
sign("de Coureur", -0.748, 1.896, 0.217, 0.387, 0.061, ivory)
sign("20", -0.752, 2.162, 0.18, 0.088, 0.074, ink)
sign("DE COUREUR", -0.748, 1.676, 0.316, 0.172, 0.021, cream)
sign("de Coureur", gate + 0.506, 1.855, -depth + 0.039, 0.744, 0.145, cream)
save("Coureur_Letters")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Coureur.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
