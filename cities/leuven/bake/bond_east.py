"""Bondgenotenlaan 108–126 and 127–139A, surveyed in April 2026 imagery.

The confectioner's shop is still a walk-in room. Only its upper wall and
iron guards are exported here. The other windows share the measured spans
and pavement levels used by the game and walking grid.
"""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import box, oval, rod
from bond_gallery import pier
from bond_square import lobby
from bond_station import (
    brown,
    curved_rail,
    house,
    lights,
    pale,
    sides,
    vent,
)
from diest_fashion import arch_head, cream, display, door, dormer, window_model
from diest_spar import brick, gold, oak, red, stone, white
from diest_west import (
    arc,
    balusters,
    blade,
    cornice,
    crest,
    disc,
    elevation,
    export,
    ink,
    iron,
    lead,
    limestone,
    plane,
    railing,
    row,
    sand,
    sash,
    silver,
    text,
)

plan = json.loads((here.parents[2] / "shared/bondEast.json").read_text())
navy = "183058"
blue = "2883c2"
russet = "a35139"
taupe = "968271"
pink = "da9486"
pearl = "e6dfce"
orange = "db6230"


def oriel(x, y, w, h, panes, frame=cream, depth=0.68):
    # Deeper centre lights and a sill that returns to the party wall.
    box(x, y, depth * 0.5, w, h, depth, sand)
    for dx in row(w - 0.19, panes):
        d = depth - 0.13 * (dx / (w / 2)) ** 2
        box(x + dx, y, d, w / panes - 0.037, h - 0.174, 0.214, limestone)
        sash(x + dx, y, (w - 0.21) / panes - 0.18, h - 0.538, 1, 1, frame, z=d + 0.163)
    for t in sides:
        box(x, y + t * h / 2, depth * 0.57, w + 0.181, 0.19, depth + 0.293, pale)
        box(x, y + t * h / 2 + t * 0.147, depth * 0.56, w + 0.295, 0.114, depth + 0.395, stone)


def mannequins(x, w, base, wardrobe):
    display(x, w, 3.546, iron, True)
    box(x, base / 2 - 0.078, 0.357, w, base + 0.126, 0.375, pale)
    for j, (u, (shirt, skirt)) in enumerate(zip(row(w - 0.166, len(wardrobe)), wardrobe, strict=True)):
        window_model(x + u, base + 0.023, shirt, skirt, j % 3 == 1)


def blanche(w, h):
    house(w, h, russet, 4.012, 3.554, stone, masonry=True)
    for y in (6.368, 10.837):
        sash(-1.813, y, 1.161, 2.669, 2, 1, brown)
        box(-1.813, y + 1.548, 0.236, 1.594, 0.181, 0.252, limestone)
        for u in sides:
            box(-1.813 + u * 0.698, y, 0.203, 0.134, 2.919, 0.177, sand)
    oriel(0.827, 6.32, 3.128, 3.876, 3)
    for u in row(3.24, 3):
        sash(0.827 + u, 10.906, 0.873, 2.716, 1, 1, brown)
        arc(0.827 + u, 12.266, 0.312, 0.452, 0.416, 0.086, pale)
    railing(0.827, 8.631, 3.326, 0.907)
    crest(-1.385, h - 0.251, 2.749, russet)
    door(-1.838, 1.307, 3.526, lead)
    mannequins(0.709, 3.438, 0.715, [(sand, cream), (taupe, brown), (white, pearl), (cream, iron)])
    vent(0.709, 3.391)
    pier(-1.115, 0.232, 3.657, limestone)
    box(0, 3.618, 0.634, w - 0.312, 0.369, 0.56, "655950")
    text("rue blanche", 0, 3.616, 0.924, 2.215, 0.201, white)


def kokoro(w, h):
    house(w, h, brick, 4.26, 3.897, limestone, masonry=True)
    for y in (6.489, 10.806):
        sash(-1.78, y, 1.18, 2.719, 2, 1, white)
        box(-1.78, y + 1.502, 0.226, 1.562, 0.171, 0.29, limestone)
    oriel(0.782, 6.287, 3.339, 3.668, 3)
    sash(0.782, 10.685, 2.77, 2.49, 3, 1, cream)
    railing(0.782, 8.398, 3.098, 0.912)
    box(0, h + 0.64, -0.637, w - 0.178, 1.384, 1.31, lead)
    dormer(0.793, h, 1.53)
    door(-1.825, 1.602, 3.886, cream)
    for j in range(2):
        box(-1.825, 0.046 + j * 0.112, 0.514 - 0.194 * j, 1.604, 0.112, 0.351, stone)
    for x in (-0.009, 1.831):
        display(x, 1.549, 3.894, iron)
        box(x, 0.227, 0.425, 1.671, 0.557, 0.324, limestone)
        for j in range(4):
            y = 0.792 + j * 0.365
            box(x, y, 0.27, 1.32, 0.048, 0.347, oak)
            for k, dx in enumerate(row(1.233, 7)):
                colour = (sand, white, oak, cream)[(k + j) % 4]
                box(x + dx, y + 0.143, 0.329, 0.123, 0.233, 0.126, colour)
                box(x + dx, y + 0.278, 0.329, 0.073, 0.04, 0.063, iron)
        # White leaf outlines applied to the two curved panes.
        for n in range(3):

            def leaf(t, x=x, n=n):
                return (x - 0.453 + 0.884 * t + (0.075 + 0.114 * n) * sin(2 * pi * t), 1.944 + 1.403 * t, 0.522)

            for i in range(15):
                rod(leaf(i / 15), leaf((i + 1) / 15), 0.011, white, 5)
    for x in (-1.825, -0.009, 1.831):
        arch_head(x, 1.529, 3.039, 0.773, 4.087, pale)
    for x in (-0.918, 0.927):
        pier(x, 0.256, 4.061, stone)
    plane(1.831, 0.961, 0.534, 1.413, 0.864, "b6c1ba")
    oval(1.691, 0.924, 0.541, 0.492, 0.14, 0.012, "e0b69d", 12)
    text("KOKORO", 1.831, 1.24, 0.558, 0.981, 0.117, ink)
    blade(2.626, 3.795, 0.857, 0.601, iron, "KOKORO")


def liris(w, h):
    house(w, h, brick, 4.13, 3.612, limestone, masonry=True)
    oriel(-1.303, 6.178, 2.472, 3.532, 2)
    balusters(-1.303, 8.116, 2.49, 0.871)
    sash(-1.303, 10.667, 1.548, 2.859, 2, 1, cream)
    for y in (6.414, 10.667):
        for x in (0.749, 2.029):
            sash(x, y, 1.083, 2.632, 1, 1, cream)
    door(-2.023, 1.415, 3.599, ink)
    arch_head(-2.023, 1.398, 2.783, 0.729, 3.951, stone)
    plane(-2.023, 2.717, 0.527, 1.371, 0.332, ink)
    text("LiRIS", -2.023, 2.729, 0.537, 0.931, 0.211, white)
    pier(-1.09, 0.375, 3.876, stone)
    mannequins(0.834, 3.566, 0.218, [(red, cream), (pink, white), (ink, navy), (white, taupe)])
    text("LiRIS", 2.011, 2.728, 0.528, 0.683, 0.173, pale)
    box(0.854, 3.399, 0.733, 3.857, 0.322, 0.657, ink)
    for x in row(3.82, 22):
        box(0.854 + x, 3.251, 1.049, 0.142, 0.159, 0.074, iron)


def iron_gate(w, h):
    house(w, h, brick, 4.582, 4.134, pale, masonry=True)
    lights(w, h, 4.582, 4, rounded=True)
    for y in (4.729, 9.799):
        balusters(0.568, y, w - 1.383, 0.42)
    oriel(0.667, 7.068, 3.818, 3.946, 3)
    x = -3.579
    lobby(x, 3.034, 4.094, ink)
    arch_head(x, 2.929, 2.698, 1.365, 4.402, limestone)
    for dx in row(2.814, 17):
        box(x + dx, 1.321, 0.552, 0.029, 2.765, 0.035, iron)
    for y in (0.162, 2.186, 2.671):
        box(x, y, 0.574, 2.935, 0.075, 0.068, ink)
    for dx in row(2.621, 5):
        arc(x + dx, 2.252, 0.61, 0.21, 0.349, 0.029, ink)
    for r in (0.432, 0.513):
        for j in range(24):

            def ring(a, r=r):
                return (x + r * cos(a), 3.263 + r * sin(a), 0.592)

            rod(ring(j * pi / 12), ring((j + 1) * pi / 12), 0.018, ink, 5)
    for x in (-0.748, 1.654, 4.037):
        display(x, 1.904, 4.115, white, True)
        vent(x, 1.922)
        arch_head(x, 1.879, 3.057, 0.971, 4.36, pale)
        plane(x, 2.934, 0.531, 1.847, 0.349, cream)
        for j, c in enumerate((silver, blue, orange)):
            rod((x - 0.265 + 0.163 * j, 2.84, 0.546), (x - 0.126 + 0.163 * j, 3.012, 0.546), 0.046, c)
    plane(4.037, 1.775, 0.524, 1.776, 2.054, "a1a39e")
    oval(4.037, 1.628, 0.529, 0.589, 0.673, 0.026, pale, 14)
    disc(4.037, 2.209, 0.562, 0.399, lead)
    disc(4.037, 2.186, 0.565, 0.313, cream)


def patio(w, h):
    top = 13.461
    house(w, h, cream, 4.155, 3.488, white, eave=top)
    lights(w, top, 4.155, 5)
    oriel(-0.683, 6.568, 5.336, 4.101, 4, brown, 0.865)
    for x in (-2.505, 1.139):
        for j in range(3):
            box(x, 4.419 - 0.166 * j, 0.542 - 0.132 * j, 0.293, 0.194, 0.858 - 0.224 * j, stone)
    lobby(-4.306, 2.524, 3.454, white)
    mannequins(-0.724, 4.223, 0.299, [(brown, taupe), (cream, white), (pink, white), (silver, ink)])
    door(2.248, 1.69, 3.457, white)
    box(2.248, 0.092, 0.524, 1.586, 0.039, 0.717, "8e2625")
    mannequins(4.482, 2.663, 0.253, [(cream, taupe), (navy, white)])
    pier(-2.941, 0.278, 3.872, limestone)
    text("PATIO", -0.809, 3.803, 0.541, 2.515, 0.483, "79674c")
    blade(-2.944, 3.659, 0.922, 0.585, "baab89", "PATIO", white)
    for u in row(w - 0.553, 50):
        box(u, 3.426, 0.575, 0.211, 0.09, 0.16, pale)


def stairs(x, w, n):
    for j in range(n):
        box(x, 0.046 + j * 0.112, 0.593 - 0.094 * j, w, 0.112, 0.385 - 0.034 * j, stone)


def mansion(w, h):
    house(w, h, "c5aa8b", 4.884, 4.418, limestone, eave=14.75)
    lights(w, 14.75, 4.884, 4, rounded=True)
    for x in row(w - 0.234, 4):
        dormer(x, 14.72, 1.411)
        if x < -4:
            continue
        box(x, 2.095, 0.203, 2.987, 4.737, 0.21, sand)
        for t in range(10):
            plane(x, 0.501 + t * 0.414, 0.315, 2.978, 0.028, taupe)
        sash(x, 2.711, 1.623, 2.846, 2, 1, white, 0.386)
        vent(x, 1.81)
        for s in sides:
            box(x + s * 0.952, 2.771, 0.373, 0.172, 3.193, 0.218, pale)
            disc(x + s * 0.943, 4.321, 0.512, 0.163, limestone)
            disc(x + s * 0.943, 4.321, 0.521, 0.096, stone)
        box(x, 4.307, 0.415, 1.811, 0.251, 0.364, pale)
    x = -4.387
    lobby(x, 2.504, 4.397, brown)
    arch_head(x, 2.473, 3.138, 1.176, 4.648, cream)
    for s in sides:
        pier(x + s * 1.351, 0.301, 4.587, pale)
        box(x + s * 0.593, 1.51, 0.231, 1.123, 3.11, 0.119, brown)
        for y in (0.785, 2.218):
            box(x + s * 0.593, y, 0.308, 0.875, 1.21, 0.081, taupe)
            box(x + s * 0.593, y, 0.364, 0.783, 1.132, 0.049, brown)
        disc(x + s * 0.092, 1.37, 0.401, 0.052, gold)
    text("116", x, 3.288, 0.418, 0.371, 0.156, cream)


def essenciel(w, h):
    house(w, h, white, 4.011, 3.649, cream)
    lights(w, h, 4.011, 3, rounded=True)
    box(0, 4.325, 0.513, 3.144, 0.197, 1.014, limestone)
    railing(0, 4.441, 3.034, 0.962)
    for s in sides:
        box(s * 1.483, 4.751, 0.564, 0.038, 0.663, 0.774, iron)
        box(s * 1.303, 4.132, 0.416, 0.193, 0.303, 0.562, pale)
    lobby(-2.32, 1.606, 3.603, ink)
    stairs(-2.32, 1.595, 3)
    for x in (-0.084, 2.072):
        display(x, 2.114, 3.616, ink)
        box(x, 0.136, 0.407, 2.134, 0.383, 0.317, stone)
        box(x, 0.893, 0.312, 1.593, 0.054, 0.271, brown)
        for s in sides:
            u = x + s * 0.527
            box(u, 0.619, 0.208, 0.441, 0.711, 0.113, oak)
            box(u, 0.647, 0.283, 0.364, 0.557, 0.071, taupe)
            rod((u, 0.934, 0.36), (u, 1.058, 0.36), 0.012, white)
            oval(u, 1.103, 0.36, 0.038, 0.054, 0.034, cream)
        for dx in row(1.803, 12):
            plane(x + dx, 2.846, 0.527, 0.12, 0.021, stone)
    text("EssenCiel", 2.239, 2.617, 0.532, 1.139, 0.203, cream)
    for x in (-1.293, 3.329):
        pier(x, 0.354, 3.736, stone)
        box(x, 2.367, 0.614, 0.127, 0.37, 0.31, ink)
        box(x, 2.367, 0.767, 0.141, 0.227, 0.098, "ffe7ad")
        for t in sides:
            box(x, 2.367 + t * 0.133, 0.759, 0.186, 0.047, 0.171, ink)
    plane(-1.301, 1.534, 0.563, 0.309, 0.434, brown)
    plane(-1.301, 1.534, 0.574, 0.274, 0.388, pale)
    for k in range(6):
        plane(-1.301, 1.652 - 0.045 * k, 0.579, 0.171, 0.011, brown)


def office(w, h):
    house(w, h, russet, 4.426, 3.784, white, masonry=True, eave=13.7)
    lights(w, 13.7, 4.426, 3, rounded=True)
    box(0, 4.461, 0.463, w - 0.219, 0.177, 0.909, limestone)
    railing(0, 4.583, w - 0.388, 0.883)
    for dx in row(w - 0.943, 4):
        for j in range(3):
            box(dx, 4.318 - 0.132 * j, 0.497 - 0.113 * j, 0.233, 0.156, 0.736 - 0.195 * j, sand)
    lobby(-2.089, 1.634, 2.948, iron)
    stairs(-2.089, 1.644, 4)
    box(-2.089, 3.301, 0.364, 1.791, 0.919, 0.376, white)
    for x in (-0.158, 1.923):
        display(x, 2.024, 3.766, ink)
        box(x, 0.364, 0.328, 2.031, 0.761, 0.441, iron)
        for dx in row(1.739, 9):
            plane(x + dx, 1.172, 0.281, 0.186, 0.821, stone)
        for j in range(4):
            plane(x, 2.122 - 0.08 * j, 0.521, 1.193 - 0.138 * j, 0.021, "b29859")
    for s in sides:
        rod((1.602, 2.841, 0.539), (2.205, 2.841 + 0.303 * s, 0.539), 0.035, gold)
    pier(-1.214, 0.172, 3.789, stone)


def fitness(w, h):
    house(w, h, "bdbbb3", 4.212, 3.407, lead, eave=15.6)
    lights(w, 15.6, 4.212, 3, levels=3, rounded=True)
    for y in (4.442, 8.164, 11.917):
        box(0, y, 0.19, w, 0.167, 0.351, pale)
    balusters(0, 4.631, 2.702, 0.421)
    lobby(-2.773, 1.217, 3.381, lead)
    stairs(-2.773, 1.203, 2)
    pier(-1.981, 0.354, 3.771, stone)
    lobby(0.621, 1.383, 3.394, ink)
    for x, wid in ((-0.953, 1.699), (2.451, 2.104)):
        display(x, wid, 3.397, ink)
        plane(x, 1.217, 0.518, wid - 0.07, 1.878, navy)
        for i, col in enumerate((white, blue, blue)):
            u = x - 0.539 + 0.309 * i
            rod((u, 0.865, 0.536), (u + 0.449, 1.611, 0.536), 0.072, col)
    box(0.643, 3.731, 0.562, 5.673, 0.623, 0.181, ink)
    text("BODY TRAINING", 0.103, 3.741, 0.669, 3.847, 0.318, white)
    text("STUDIO", 2.728, 3.741, 0.669, 1.087, 0.173, blue)


def bittersweet(w, h):
    # The playable room supplies both windows, door and lintel.
    # No backing plane or base plinth across the chocolate shop.
    edge = 3.728
    box(0, (h + edge) / 2, 0.023, w, h - edge, 0.21, "ad693f")
    cornice(w, h - 0.24)
    for y in (4.083, 8.785, 13.185):
        box(0, y, 0.186, w, 0.178, 0.296, sand)
    for x in row(w - 0.251, 3):
        for y in (6.478, 10.966):
            sash(x, y, 1.182, 2.964, 2, 1, cream)
            arc(x, y + 1.481, 0.336, 0.632, 0.248, 0.096, limestone)
        curved_rail(x, 4.94, 1.504)
    for j in range(16):
        box(0, 13.478 + 0.241 * j, 0.181 - j * 0.014, w - 0.093, 0.246, 0.199 + j * 0.03, lead if j % 2 else "575964")
    dormer(0, 13.493, 1.985)


def sport(w, h):
    house(w, h, brick, 4.173, 3.368, ink, masonry=True, eave=13.6)
    lights(w, 13.6, 4.173, 3, rounded=True, guards=True)
    for y in (4.257, 7.922, 8.953, 12.284):
        box(0, y, 0.147, w, 0.182, 0.142, pale)
    lobby(-2.127, 1.581, 3.342, ink)
    display(0.842, 4.207, 3.342, iron)
    for k in range(3):
        y = 1.547 + k * 0.471
        box(0.839, y, 0.279, 3.914, 0.051, 0.365, iron)
        for j, dx in enumerate(row(3.887, 12)):
            col = (red, blue, white, orange, ink)[(j // 2 + k) % 5]
            box(0.839 + dx, y + 0.203, 0.292, 0.266, 0.331, 0.24, col)
            box(0.839 + dx, y + 0.379, 0.292, 0.226, 0.06, 0.212, ink)
            plane(0.839 + dx, y + 0.228, 0.418, 0.191, 0.044, cream if col != white else ink)
    plane(0.853, 0.669, 0.524, 4.183, 1.389, navy)
    for j in range(9):
        x = -1.148 + 0.399 * j
        rod((x, 0.123, 0.541), (x + 0.552, 1.253, 0.541), 0.087, (red, orange, "52acbb")[j % 3], 6)
    plane(0.886, 0.688, 0.633, 2.904, 0.51, ink)
    text("SPORT NUTRITION", 0.879, 0.684, 0.642, 2.621, 0.173, white)
    text("SPORT NUTRITION", 0, 3.769, 0.543, 5.563, 0.414, white)
    blade(-2.878, 3.782, 0.903, 0.658, ink, "SPORT")


def salon(w, h):
    house(w, h, brick, 4.123, 3.268, white, masonry=True, eave=13.4)
    lights(w, 13.4, 4.123, 3, rounded=True)
    for y in (4.234, 8.103, 9.046, 12.127):
        box(0, y, 0.146, w, 0.132, 0.143, sand)
    box(1.057, 4.367, 0.548, 3.897, 0.192, 1.084, limestone)
    railing(1.057, 4.486, 3.856, 1.037)
    for x in (-0.533, 2.638):
        box(x, 4.177, 0.513, 0.271, 0.328, 0.829, stone)
    door(-2.291, 1.426, 3.253, iron)
    stairs(-2.291, 1.473, 2)
    pier(-1.379, 0.377, 3.688, stone)
    plane(-1.379, 1.538, 0.557, 0.324, 0.419, silver)
    text("124", -1.379, 1.615, 0.565, 0.224, 0.103, ink)
    display(1.029, 4.336, 3.258, cream, True)
    box(1.029, 0.208, 0.377, 4.343, 0.497, 0.381, pale)
    for x in (-0.249, 1.245):
        oval(x, 1.987, 0.162, 0.543, 0.827, 0.061, oak, 20)
        oval(x, 1.987, 0.215, 0.487, 0.787, 0.042, silver, 20)
        box(x, 1.157, 0.266, 1.277, 0.112, 0.365, brown)
        box(x, 0.876, 0.389, 0.681, 0.763, 0.156, "604435")
        for a in sides:
            box(x + 0.341 * a, 0.861, 0.349, 0.075, 0.123, 0.243, iron)
    plane(2.237, 1.067, 0.523, 1.571, 1.176, "504542")
    for x, c in ((1.904, oak), (2.581, brown)):
        oval(x, 1.197, 0.534, 0.319, 0.381, 0.021, c, 14)
        oval(x + 0.043, 1.142, 0.554, 0.207, 0.274, 0.021, "dcb6a1", 14)
        oval(x - 0.067, 1.388, 0.574, 0.229, 0.127, 0.013, c)
    text("HAARFINESSE", 2.237, 0.667, 0.539, 1.346, 0.136, white)
    text("H A A R F I N E S S E", 0.763, 3.627, 0.539, 4.008, 0.215, lead)


def cards(w, h):
    house(w, h, pearl, 4.827, 4.433, limestone, eave=14.8)
    lights(w, 14.8, 4.827, 4, rounded=True)
    for y in (4.901, 9.639, 13.984):
        box(0, y, 0.214, w, 0.238, 0.314, white)
    box(0.359, 4.935, 0.643, 6.212, 0.211, 1.252, limestone)
    railing(0.359, 5.068, 6.144, 1.217)
    for x in (-2.375, 0.359, 3.096):
        for j in range(4):
            box(x, 4.731 - 0.143 * j, 0.613 - 0.113 * j, 0.337, 0.165, 1.031 - 0.238 * j, pale)
    for x, wid in ((-3.631, 2.717), (-1.154, 1.558)):
        lobby(x, wid, 4.417, ink)
        for dx in row(wid - 0.146, round(wid / 0.137)):
            box(x + dx, 1.572, 0.242, 0.029, 3.217, 0.063, iron)
        for y in (0.308, 2.876, 3.164):
            box(x, y, 0.278, wid, 0.097, 0.083, ink)
        for s in sides:
            rod((x + s * 0.031, 0.366, 0.284), (x + s * (wid / 2 - 0.022), 1.131, 0.284), 0.032, "eec144")
        box(x, 0.423, 0.318, wid, 0.162, 0.091, red)
    arch_head(-3.631, 2.703, 3.068, 1.284, 4.694, pale)
    for x in (-2.112, -0.115, 2.576):
        pier(x, 0.317, 4.632, pale)
    blade(-0.121, 3.461, 0.901, 0.647, navy, "TCG")
    # Two independent star fields and original card designs.
    for i, x in enumerate((1.208, 3.911)):
        display(x, 2.289, 4.396, iron)
        box(x, 0.334, 0.376, 2.333, 0.753, 0.38, stone)
        plane(x, 2.265, 0.414, 2.161, 3.316, ("2a1e51", navy)[i])
        for j in range(32):
            a = 2 * pi * j * 0.381966
            disc(x + 1.03 * cos(a), 2.266 + 1.558 * sin(a * 3), 0.424, 0.019 + 0.009 * (j % 3), cream, 6)
        for j, c in enumerate((orange, "56cdd1", pink)):
            u = x - 0.517 + 0.523 * j
            y = 1.819 + 0.371 * (j % 2)
            plane(u, y, 0.433, 0.464, 0.757, c)
            plane(u, y, 0.441, 0.403, 0.682, navy)
            disc(u, y + 0.061, 0.452, 0.153, c)
            arc(u, y + 0.024, 0.462, 0.18, 0.096, 0.018, cream)
            plane(u, y - 0.224, 0.456, 0.279, 0.027, c)
        text(("SUPER", "TCG")[i], x, 3.16, 0.474, 1.843, 0.51, ("efb832", "82cfed")[i])
        text("SUPER TCG", x, 1.064, 0.472, 1.627, 0.195, white)


def pavement(index, x, d, h):
    if index == 8:
        box(x, 0.057, d, 0.383, 0.119, 0.377, lead)
        box(x, 0.5 * h, d, 0.03, h, 0.03, iron)
        for i in range(18):
            r = i / 18
            span = 0.439 * (1 - 0.79 * r**8)
            box(
                x + 0.5 * span,
                0.42 + (h - 0.42) * (i + 0.5) / 18,
                d,
                span,
                (h - 0.42) / 18 + 0.001,
                0.036,
                blue if i < 4 else navy,
            )
        for j, word in enumerate(("BODY", "TRAINING", "STUDIO")):
            text(word, x + 0.214, 1.741 - 0.147 * j, d + 0.026, 0.364, 0.088, white)
        return
    frame = white if index == 11 else oak if index == 1 else iron
    panel = ink if index == 1 else white
    tint = white if index == 1 else iron
    for s in sides:
        for t in sides:
            rod((x + s * 0.219, 0.011, d + t * 0.167), (x + s * 0.219, h, d), 0.023, frame, 5)
    box(x, h * 0.578, d, 0.491, h * 0.821, 0.081, frame)
    plane(x, h * 0.579, d + 0.044, 0.433, h * 0.754, panel)
    text({1: "KOKORO", 2: "LiRIS", 11: "HAARFINESSE"}[index], x, h * 0.819, d + 0.051, 0.39, 0.066, tint)
    for j in range(4):
        plane(x, h * (0.472 - j * 0.061), d + 0.051, 0.304 - 0.029 * j, 0.015, tint)
    if index == 2:
        plane(x, 0.641, d + 0.052, 0.373, 0.241, lead)
    else:
        for j in range(3):
            arc(x, 0.58, d + 0.055, 0.087 - j * 0.027, 0.145 - j * 0.029, 0.013, tint)


if __name__ == "__main__":
    builders = (
        blanche,
        kokoro,
        liris,
        iron_gate,
        patio,
        mansion,
        essenciel,
        office,
        fitness,
        bittersweet,
        sport,
        salon,
        cards,
    )
    for i, (build, (_, _, a, b, u, d, grade, top)) in enumerate(zip(builders, plan["fronts"], strict=True)):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
            for index, x, depth, _, height in plan["stands"]:
                if index == i:
                    pavement(index, x, depth, height)
    export("BondEast")
