"""Bondgenotenlaan 153 to 175 and two houses opposite, April 2026.

The entries at 140 and 169 share their clear widths and depths with the
walking grid. The model ends at the private court and the office back wall.
"""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod
from bond_east import blue, navy, oriel, pearl, stairs
from bond_gallery import pier
from bond_square import lobby
from bond_station import brown, curved_rail, house, lights, pale, sides, strip, vent
from diest_fashion import arch_head, cream, display, door, dormer, extend_roof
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
    finish,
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

plan = json.loads((here.parents[2] / "shared/bondEnd.json").read_text())
leaf = "436638"
lime = "83bc43"
bronze = "ab8745"
wine = "8b4536"
terra = "b56447"
grey = "737474"
sky = "2885bc"


def bookcase(x):
    display(x, 1.687, 2.139, stone, True)
    box(x, 0.119, 0.441, 1.842, 0.233, 0.295, limestone)
    colours = (navy, red, oak, blue, cream, "598691", "953827", sand, leaf)
    for k in range(3):
        y = 0.27 + 0.522 * k
        box(x, y, 0.291, 1.602, 0.047, 0.318, brown)
        for j, u in enumerate(row(1.539, 5)):
            height = 0.296 + 0.039 * ((j + k) % 4)
            box(x + u, y + 0.021 + height / 2, 0.346, 0.263, height, 0.079, colours[(j + 3 * k) % 9])
            for t in (0, 0.056):
                plane(x + u, y + height - 0.081 + t, 0.391, 0.151 + t, 0.017, white)
            disc(x + u, y + 0.121, 0.397, 0.048, gold)
    for s in sides:
        box(x + s * 0.945, 1.218, 0.329, 0.184, 2.468, 0.431, limestone)
    box(x, 2.237, 0.335, 2.056, 0.186, 0.503, pale)
    box(x, 2.451, 0.297, 1.883, 0.254, 0.413, stone)


def peeters(w, h):
    house(w, h, terra, 3.187, 2.967, limestone, masonry=True, eave=15.234)
    for i in range(13):
        box(0, 3.349 + i * 0.901, 0.144, w - 0.051, 0.095, 0.089, limestone)
    for x in (-4.051, -1.355, 1.355, 4.051):
        for y in (4.638, 8.729, 12.715):
            sash(x, y, 1.472, 2.446, 2, 1, white, 0.24)
            box(x, y + 1.348, 0.285, 1.918, 0.183, 0.243, limestone)
            if y > 8:
                railing(x, y - 1.228, 1.568, 0.433)
        if x == -1.355:
            continue
        bookcase(x)
        box(x, 3.289, 0.442, 1.721, 0.235, 0.355, iron)
        box(x, 3.518, 0.447, 1.668, 0.284, 0.317, leaf)
        for u in row(1.61, 11):
            oval(x + u, 3.661, 0.464, 0.143, 0.087, 0.157, "526d42")
    for x in (-2.681, 0, 2.681):
        box(x, 1.164, 0.255, 0.761, 3.644, 0.494, limestone)
        box(x, 6.458, 0.494, 0.332, 0.547, 0.787, stone)
        box(x, 6.593, 0.642, 0.431, 0.204, 0.964, pale)
    box(0, 6.841, 0.542, 5.691, 0.213, 1.125, pale)
    railing(0, 6.974, 5.569, 1.056)
    door(-1.355, 1.793, 2.954, cream)
    stairs(-1.355, 1.791, 2)
    box(-1.355, 3.297, 0.325, 2.027, 0.861, 0.409, limestone)
    text("PEETERS", -1.355, 3.304, 0.555, 1.703, 0.339, brown)
    for s in sides:
        rod((-1.355 + s * 1.117, 3.796, 0.507), (-1.355, 4.298, 0.507), 0.109, pale, 5)
    box(-1.355, 3.803, 0.495, 2.285, 0.138, 0.26, sand)


def house155(w, h):
    house(w, h, "b98f73", 3.429, 3.024, stone, masonry=True, eave=13.784)
    for x in (-5.346, 5.346):
        oriel(x, 7.36, 2.715, 7.702, 2, white, 0.647)
        railing(x, 3.641, 2.496, 0.861)
        balusters(x, 11.347, 2.432, 0.753)
    for y in (5.331, 9.253, 12.514):
        strip(0, y, 7.026, 2.477 if y < 11 else 1.229, 6, cream, True)
    box(0, 1.336, 0.194, w - 0.13, 3.583, 0.306, stone)
    # Sills of the outer panes return over the stone base.
    for x in (-5.346, 5.346):
        sash(x, 1.57, 2.421, 1.675, 3, 0, white, 0.423)
    box(0, 1.286, 0.377, 4.928, 2.854, 0.166, silver)
    for y in row(2.435, 4):
        for x in row(4.621, 4):
            plane(x, 1.311 + y, 0.468, 0.868, 0.321, iron)
            for s in sides:
                rod((x - 0.398, 1.311 + y + s * 0.138, 0.482), (x + 0.398, 1.311 + y - s * 0.138, 0.482), 0.019, stone)
    for s in sides:
        box(s * 2.636, 1.442, 0.424, 0.276, 3.054, 0.348, limestone)


def flats(w, h):
    house(w, h, cream, 3.455, 3.168, iron, eave=18.131)
    for y in (5.019, 8.584, 12.149, 15.714):
        strip(0, y, w - 0.534, 2.417, 5, white, True)
        for i in range(19):
            u = (i - 9) * (w - 0.324) / 19
            d = 1.168 - 0.131 * max(0, abs(i - 9) - 6) ** 2
            box(u, y - 0.971, d / 2, (w - 0.319) / 19, 0.984, d, lead)
            box(u, y - 0.974, d, 0.307, 0.912, 0.035, grey)
    box(-1.006, 1.415, 0.229, 4.154, 3.451, 0.291, "786f63")
    for i in range(17):
        plane(-1.006, 0.169 + 0.17 * i, 0.382, 4.111, 0.012, iron)
    pier(1.36, 0.573, 3.344, stone)
    lobby(2.447, 1.413, 3.16, lead)


def salon(w, h):
    house(w, h, "dcdcd7", 3.632, 3.217, cream, eave=16.867)
    for y in (5.217, 8.338, 11.459, 14.58):
        strip(0, y, w - 0.86, 2.284, 5, iron)
    display(-1.221, 4.266, 3.168, white, True)
    door(2.067, 1.934, 3.171, iron)
    for x in (-2.64, -1.193, 0.247):
        oval(x, 1.604, 0.197, 0.524, 0.935, 0.068, bronze, 18)
        oval(x, 1.604, 0.245, 0.463, 0.862, 0.031, silver, 18)
        box(x, 0.851, 0.286, 0.883, 0.09, 0.289, brown)
        box(x, 0.535, 0.382, 0.699, 0.721, 0.16, "724b39")
        for u in sides:
            box(x + u * 0.379, 0.591, 0.36, 0.078, 0.075, 0.22, bronze)
            box(x + u * 0.562, 1.431, 0.418, 0.041, 2.858, 0.064, gold)
    pier(1.037, 0.287, 3.331, white)
    box(0, 3.387, 0.516, w - 0.275, 0.394, 0.326, "988168")
    box(0, 3.661, 0.599, w - 0.186, 0.143, 0.849, lead)
    text("HAITI'S  HAIRGARDEN", 0, 3.378, 0.689, 5.273, 0.246, cream)
    blade(3.203, 4.258, 0.611, 1.354, iron, "HAITI", white, vertical=True)


def fintro(w, h):
    house(w, h, brick, 3.664, 3.146, pale, masonry=True, eave=14.026)
    crest(0, 13.775, 5.646, brick)
    for y in (5.475, 8.925, 12.326):
        sash(0, y, 3.527, 2.898, 4, 2, brown)
        for s in sides:
            for j in range(10):
                box(s * 2.087, y - 1.566 + j * 0.352, 0.206, 0.389 if j % 2 else 0.608, 0.351, 0.217, sand)
        if y > 6:
            balusters(0, y - 1.494, 3.725, 0.41)
    for s in sides:
        arc(s * 0.886, 13.715, 0.333, 0.914, 0.662, 0.157, limestone)
    for x in (-1.823, 0, 1.823):
        if x:
            lobby(x, 1.594, 3.141, cream)
        else:
            display(x, 1.571, 3.149, stone)
        arch_head(x, 1.583, 2.362, 0.739, 3.394, limestone)
    for x in row(w - 0.521, 4):
        pier(x, 0.294, 2.541, pale)
        box(x, 2.314, 0.425, 0.423, 0.172, 0.349, sand)
    text("FINTRO", 0, 3.462, 0.548, 2.636, 0.375, navy)
    for s in sides:
        box(s * 1.654, 3.453, 0.529, 0.438, 0.228, 0.184, navy)


def pharmacy(w, h):
    house(w, h, terra, 3.821, 3.193, pale, masonry=True, eave=15.025)
    oriel(0, 7.823, 2.431, 7.726, 3, cream, 0.849)
    for s in sides:
        for y in (5.843, 9.814, 13.289):
            sash(2.093 * s, y, 1.039, 2.636, 1, 1, cream)
            box(2.093 * s, y + 1.424, 0.271, 1.378, 0.167, 0.264, pale)
    sash(0, 13.395, 1.517, 2.189, 2, 1, cream)
    balusters(0, 11.774, 2.523, 0.876)
    door(0.115, 1.324, 3.169, ink)
    for x, wid in ((-1.751, 2.344), (1.852, 2.074)):
        display(x, wid, 3.171, iron, True)
        for j in range(5):
            y = 0.238 + 0.456 * j
            box(x, y, 0.27, wid - 0.142, 0.057, 0.342, oak)
            for k, dx in enumerate(row(wid - 0.238, 10)):
                col = (blue, leaf, bronze, red, navy, lime)[(k // 3 + j) % 6]
                box(x + dx, y + 0.198, 0.321, 0.155, 0.31, 0.141, white)
                plane(x + dx, y + 0.171, 0.397, 0.134, 0.088, col)
                plane(x + dx, y + 0.29, 0.397, 0.095, 0.023, lead)
    box(0, 3.427, 0.492, w - 0.706, 0.449, 0.233, "645541")
    text("A P O T H E E K", 0, 3.428, 0.618, 4.936, 0.322, lime)
    text("De Bond", 0.115, 1.872, 0.163, 1.051, 0.235, cream)
    x = -2.847
    box(x, 3.685, 0.641, 0.084, 0.093, 0.814, iron)
    for size, col in ((0.179, iron), (0.186, lime)):
        t = 0.338 if col == iron else 0.216
        length = 0.924 if col == iron else 0.826
        box(x, 3.781, 1.081, size, length, t, col)
        box(x, 3.781, 1.081, size + 0.002, t, length, col)


def hobo(w, h):
    house(w, h, "c8ad84", 3.41, 2.828, sand, masonry=True, eave=13.84)
    for i, y in enumerate((5.121, 8.348, 11.647)):
        strip(0, y, w - 0.598, 2.391, 4, cream)
        if i > 0:
            box(0.296, y + 0.183, 0.399, 4.356, 1.907, 0.136, pearl)
            for j in range(13):
                plane(0.296, y - 0.676 + j * 0.15, 0.474, 4.336, 0.015, stone)
    lobby(-2.127, 1.039, 2.803, cream)
    display(0.121, 3.199, 2.812, white)
    lobby(2.187, 0.899, 2.812, white)
    plane(0.121, 1.286, 0.516, 3.078, 2.391, white)
    plane(0.121, 0.318, 0.524, 3.078, 0.457, "b55e4d")
    for x in (-1.273, 1.273):
        text("HOBO", x, 3.102, 0.533, 2.271, 0.353, "c4634d")


def fanlight(x, y, r, rise, d, col):
    for j in range(13):
        t = (j + 0.5) * pi / 13
        rod((x, y, d), (x + r * cos(t), y + rise * sin(t), d), 0.021, col, 5)
    arc(x, y, d, r, rise, 0.058, col)
    box(x, y, d, r * 2, 0.087, 0.072, col)


def arch(w, h):
    house(w, h, cream, 6.311, 5.978, white, eave=14.721)
    lights(w, 14.721, 6.311, 3)
    balusters(0, 6.374, 4.621, 0.386)
    strip(0, 4.486, 4.679, 2.423, 6, white)
    arch_head(0, 4.581, 3.565, 2.053, 6.039, pale)
    box(0, 3.329, 0.465, w, 0.312, 0.447, white)
    pier(-2.139, 1.186, 3.277, limestone)
    lobby(0.582, 3.788, 3.216, ink)
    for x in row(3.592, 23):
        box(0.582 + x, 0.794, 0.529, 0.039, 1.587, 0.051, iron)
        oval(0.582 + x, 1.609, 0.529, 0.031, 0.067, 0.033, iron)
    for y in (0.127, 1.366):
        box(0.582, y, 0.532, 3.729, 0.065, 0.061, iron)
    for j in range(6):
        plane(-1.689, 0.89 + j * 0.156, 0.561, 0.135, 0.117, ink)
        plane(-1.689, 0.89 + j * 0.156, 0.567, 0.093, 0.027, bronze)


def passage(index, w, h, top, base, colour):
    # Build only the two solid piers around the opening. The upper wall
    # spans the drive, but no shop backing runs across the entrance.
    _, left, right, depth, height = next(item for item in plan["passages"] if item[0] == index)
    x = (left + right) / 2
    span = right - left
    extend_roof(w, top, h - 0.145, 7.28, colour)
    with finish("Brick" if index == 8 else "Frame"):
        box(0, (top + base) / 2, 0.023, w, top - base, 0.21, colour)
    cornice(w, top - 0.24)
    box(0, (height + base) / 2, 0.044, w, base - height, 0.173, lead)
    for a, b in ((-w / 2, left), (right, w / 2)):
        box((a + b) / 2, height / 2 - 0.155, -0.075, b - a, height + 0.31, 0.251, lead)
    box(x, -0.073, -depth / 2, span, 0.17, depth + 0.56, grey)
    box(x, height + 0.051, -depth / 2, span, 0.163, depth + 0.24, pale)
    for j in range(round(depth)):
        z = -j - 0.31
        box(x, 0.013, z, span, 0.006, 0.02, lead)
        box(x, height - 0.037, z, span, 0.021, 0.024, stone)
        if j % 2 == 0:
            box(x, height - 0.069, z, 0.426, 0.056, 0.346, lead)
            with finish("Counter"):
                box(x, height - 0.101, z, 0.331, 0.033, 0.246, "ffe6be")
    for s in sides:
        u = x + s * (span / 2 + 0.059)
        box(u, height / 2 - 0.047, -depth / 2, 0.132, height + 0.177, depth + 0.277, stone if index == 8 else pearl)
        box(u, 0.179, -depth / 2, 0.198, 0.371, depth + 0.397, lead)
        for v in (0.87, 1.754, 2.641):
            box(u, v, -depth / 2, 0.154, 0.018, depth + 0.122, sand)
    box(x, height / 2, -depth - 0.039, span, height + 0.296, 0.121, wine if index == 8 else leaf)
    return x, span, depth, height


def information(w, h):
    x, span, depth, _ = passage(8, w, h, 18.784, 6.427, "b86a4b")
    for y in (8.263, 12.116, 15.942):
        for s in sides:
            sash(s * 5.512, y, 1.413, 2.243, 2, 0, white)
            strip(s * 1.961, y, 3.512, 2.372, 3, cream)
        box(0, y - 1.316, 0.337, 8.092, 0.194, 0.421, limestone)
    for s in sides:
        box(s * 4.141, 12.47, 0.208, 0.369, 11.91, 0.331, limestone)
    box(0, 5.854, 0.29, w, 1.186, 0.631, silver)
    pier(-6.841, 0.453, 5.423, silver)
    pier(6.831, 0.475, 5.423, silver)
    for u in (-2.362, 1.277, 3.948, 6.11):
        box(u, 2.61, 0.425, 0.108, 5.301, 0.21, iron)
    for u, wid in ((-0.597, 4.442), (5.106, 2.847)):
        display(u, wid, 5.258, iron)
        for j in range(7):
            plane(u + wid * (j - 3) / 8, 1.027, 0.239, wid * 0.118, 1.91, (navy, lead, sky)[j % 3])
    lobby(2.615, 1.894, 2.943, silver)
    # The upper sheet runs above the door transom.
    with finish("Glas"):
        plane(2.615, 4.089, 0.502, 1.934, 2.337, "a2b9c9")
    plane(2.615, 4.089, 0.084, 1.951, 2.337, "4a3730")
    box(2.619, 2.901, 0.495, 2.096, 0.152, 0.216, silver)
    text("Defensie Rekruteert", 1.852, 3.521, 0.567, 8.436, 0.534, white)
    for j, (r, c) in enumerate(((0.917, navy), (0.702, red), (0.574, bronze), (0.422, iron))):
        disc(1.849, 4.643, 0.541 + j * 0.005, r, c, 28)
    for i in range(12):
        t = i * pi / 6
        disc(1.849 + 0.781 * sin(t), 4.643 + 0.781 * cos(t), 0.559, 0.033, gold)
    for u in (-1.047, 5.273):
        plane(u, 1.381, 0.521, 1.419, 2.162, navy)
        for j in range(6):
            plane(u, 2.251 - 0.178 * j, 0.537, 1.083 - 0.081 * (j % 3), 0.038, cream)
    for s in sides:
        box(x + s * 0.636, 1.276, -depth + 0.054, 0.041, 2.528, 0.075, stone)
    box(x, 2.542, -depth + 0.061, 1.31, 0.044, 0.08, silver)
    box(x + 0.483, 1.096, -depth + 0.086, 0.042, 0.398, 0.116, silver)
    box(x, 4.127, -depth + 0.135, span, 1.529, 0.317, ink)
    for u in row(span, 4):
        plane(x + u, 4.124, -depth + 0.299, span / 4 - 0.066, 1.394, "443733")


def depot(w, h):
    house(w, h, cream, 3.763, 3.338, stone, eave=17.36)
    for y in (5.352, 8.514, 11.676, 14.838):
        strip(0, y, w - 0.389, 2.067, 4, white)
    box(0, 1.617, 0.206, w - 0.384, 3.548, 0.264, cream)
    for j in range(19):
        plane(0, 0.141 + j * 0.173, 0.342, w - 0.364, 0.017, stone)
    text("171", 0, 1.779, 0.351, 2.22, 0.675, iron)
    text("HET DEPOT", 0, 1.184, 0.352, 2.31, 0.31, lead)
    for s in sides:
        disc(0.774 * s, 2.283, 0.36, 0.127, lead)
        disc(0.774 * s, 2.283, 0.37, 0.056, white)
        rod((1.153 * s, 2.362, 0.36), (0.674 * s, 2.401, 0.36), 0.033, lead)
        rod((0.674 * s, 2.401, 0.36), (0.367 * s, 2.677, 0.36), 0.037, lead)
    box(0, 2.684, 0.351, 0.776, 0.079, 0.049, iron)


def corfou(w, h):
    # Keep the existing restaurant room and its blue valance at 173.
    # A narrow return closes the gap to the private stair next door.
    extend_roof(w, 17.36, h - 0.145, 7.28, cream)
    box(0, 10.376, 0.023, w, 13.968, 0.21, cream)
    cornice(w, 17.12)
    box(-w / 2 + 0.227, 1.576, 0.153, 0.454, 3.819, 0.322, stone)
    for y in (5.352, 8.514, 11.676, 14.838):
        strip(0, y, w - 0.41, 2.067, 4, white)


def repair(w, h):
    house(w, h, terra, 3.617, 3.114, lead, masonry=True, eave=15.614)
    oriel(0, 7.823, 3.064, 7.757, 3, iron, 0.81)
    for y in (4.219, 7.969, 11.73):
        box(0, y, 0.477, 3.133, 0.203, 1.061, limestone)
        railing(0, y + 0.142, 2.916, 0.923)
    sash(0, 13.722, 2.81, 2.301, 3, 1, iron)
    lobby(-1.912, 0.933, 3.111, iron)
    display(-0.428, 1.946, 3.105, lead, True)
    door(1.291, 1.491, 3.111, ink)
    pier(2.21, 0.372, 3.419, stone)
    for k in range(5):
        for j in range(7):
            x = -1.167 + 0.244 * j
            y = 0.577 + k * 0.398
            box(x, y, 0.289, 0.188, 0.332, 0.091, (white, navy, blue, red, leaf)[(j + 2 * k) % 5])
            plane(x, y + 0.019, 0.339, 0.132, 0.231, ink)
            plane(x, y + 0.013, 0.348, 0.112, 0.166, stone)
    disc(-0.792, 0.672, 0.524, 0.536, sky, 21)
    text("iFixers", -0.792, 0.685, 0.543, 0.892, 0.237, white)
    for k in range(3):
        plane(-0.429, 1.726 + k * 0.133, 0.528, 1.328 - k * 0.093, 0.039, white)
    text("iFixers.be", -1.303, 3.363, 0.545, 1.962, 0.396, white)
    text("REPAIR SHOP", 1.138, 3.271, 0.547, 2.063, 0.237, white)
    text("smartphone tablet computer", 1.138, 3.515, 0.547, 2.061, 0.123, cream)


def dormers(w, h, n):
    box(0, h + 0.716, -0.916, w - 0.293, 1.62, 1.894, lead)
    for x in row(w - 0.647, n):
        dormer(x, h, 1.547)
        arc(x, h + 1.183, 0.519, 0.812, 0.638, 0.147, pale)


def merit(w, h):
    house(w, h, brick, 4.353, 4.037, stone, masonry=True, eave=13.714)
    dormers(w, 13.714, 5)
    box(0, 1.801, 0.166, w - 0.248, 4.655, 0.159, "968c7e")
    for j in range(10):
        plane(0, 0.321 + j * 0.395, 0.252, w - 0.251, 0.024, lead)
    for x in row(w - 0.274, 5):
        if abs(x) < 0.01:
            continue
        sash(x, 2.341, 1.547, 2.214, 2, 2, ink, 0.318)
        for j in range(5):
            plane(x, 1.633 + j * 0.374, 0.406, 1.538, 0.049, iron)
        vent(x, 1.358)
        for y in (6.525, 10.899):
            sash(x, y, 1.753, 3.141, 2, 2, white)
            arc(x, y + 1.587, 0.311, 0.931, 0.392, 0.199, sand)
            railing(x, y - 1.566, 1.873, 0.434)
    oriel(0, 6.603, 2.878, 4.019, 3, cream, 0.698)
    railing(0, 4.764, 2.694, 0.933)
    sash(0, 10.836, 1.742, 3.173, 2, 1, cream)
    curved_rail(0, 9.135, 2.468)
    for s in sides:
        box(s * 0.793, 1.528, 0.367, 1.574, 3.346, 0.156, "3d3533")
        box(s * 0.793, 1.341, 0.465, 1.333, 1.971, 0.078, brown)
        box(s * 0.793, 1.342, 0.515, 1.202, 1.809, 0.037, "382d28")
        disc(s * 0.307, 1.596, 0.561, 0.097, bronze)
        for j in range(4):
            arc(s * 0.786, 2.765, 0.519, 0.159 + 0.137 * j, 0.511 + 0.089 * j, 0.038, iron)
    arch_head(0, 3.124, 2.466, 1.524, 4.339, stone)
    for s in sides:
        box(s * 1.666, 1.214, 0.357, 0.236, 2.486, 0.502, stone)


def delen(w, h):
    x, span, depth, height = passage(13, w, h, 11.633, 5.126, pearl)
    dormers(w, 11.633, 3)
    crest(x, 11.49, 3.59, sand)
    for s in sides:
        box(x + s * 1.607, 2.527, 0.289, 0.348, 5.687, 0.495, pale)
    box(-1.681, 2.253, 0.187, 8.848, 5.692, 0.237, pearl)
    for j in range(10):
        plane(-1.683, 0.258 + 0.501 * j, 0.311, 8.853, 0.017, stone)
    for u in (-4.626, -1.741, 1.118):
        box(u, 0.586, 0.263, 2.898, 1.291, 0.323, stone)
        vent(u, 1.573)
        sash(u, 2.909, 1.493, 3.055, 2, 0, white, 0.387)
        railing(u, 1.423, 1.547, 0.533)
        arc(u, 4.454, 0.471, 0.772, 0.181, 0.116, pale)
        disc(u, 4.763, 0.459, 0.203, limestone)
    for u in (-4.626, -1.741, 1.118, x):
        sash(u, 7.932, 1.642, 3.563, 2, 0, white)
        arc(u, 9.713, 0.315, 0.873, 0.543, 0.179, limestone)
        if u != x:
            railing(u, 6.14, 1.787, 0.466)
    for y in (5.197, 5.512, 10.763):
        box(0, y, 0.259, w, 0.153, 0.552, limestone)
    curved_rail(x, 5.719, 3.326)
    # The fanlight and inscription hang above head level.
    plane(x, 4.093, 0.372, span, 1.988, ink)
    arch_head(x, span, height, 1.143, 5.169, limestone)
    fanlight(x, height, span / 2, 1.133, 0.487, brown)
    text("DELEN", x, 3.714, 0.526, 1.533, 0.332, "f4ce81")
    text("PRIVATE BANK", x, 3.306, 0.526, 1.842, 0.175, "f4ce81")
    disc(x, 4.792, 0.554, 0.277, sand)
    for s in sides:
        arc(x + s * 0.651, 4.629, 0.573, 0.352, 0.223, 0.057, sand)
        for j in range(13):
            z = -0.213 - 0.182 * j
            box(x + s * (span / 2 - 0.078), 1.512, z, 0.047, 3.074, 0.039, iron)
        for y in (0.192, 1.267, 2.714):
            box(x + s * (span / 2 - 0.078), y, -1.216, 0.061, 0.084, 2.413, iron)
        for j in range(6):
            for k in range(2):
                v = 0.678 + k * 1.229
                z = -0.327 - 0.362 * j
                ring = [
                    (x + s * (span / 2 - 0.121), v + (0.364 + r) * cos(m * pi / 6), z + (0.155 + r) * sin(m * pi / 6))
                    for m in range(13)
                    for r in (-0.016, 0.016)
                ]
                faces = [(m, m + 1, m + 3, m + 2) for m in range(0, 24, 2)]
                add(ring, [q if s < 0 else q[::-1] for q in faces], iron)
    box(x - 1.657, 1.702, 0.574, 0.397, 0.264, 0.098, sand)
    text("140", x - 1.657, 1.702, 0.629, 0.281, 0.154, iron)
    # Ivy and the private court beyond the open doors.
    for j in range(18):
        for k in range(6):
            v = 0.281 + 0.457 * k + 0.123 * sin(j * 4 + k)
            z = -6.271 - 0.237 * j + 0.077 * cos(2 * k)
            tint = ("56733a", leaf, "68823c", "365037", "749447")[(j * 3 + k * k) % 5]
            oval(x + span * 0.428, v, z, 0.115 + 0.041 * sin(j + k), 0.432, 0.234, tint, 7)
            # Fold a pair of facets along the midrib of each leaf.
            for m in range(3):
                u = x + span * 0.387 + 0.021 * cos(m + k)
                y = v - 0.2 + 0.159 * m
                d = z + 0.112 * sin(j + k + m)
                add(
                    [
                        (u, y + 0.095, d),
                        (u, y + 0.021, d - 0.083),
                        (u, y - 0.121, d + 0.031),
                        (u, y + 0.038, d + 0.078),
                        (u - 0.045, y, d),
                    ],
                    [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)],
                    tint if m else "91a761",
                )
    box(x, 1.351, -depth + 0.193, span - 0.116, 2.714, 0.327, stone)
    for i in range(9):
        plane(x, 0.19 + i * 0.29, -depth + 0.361, span - 0.114, 0.018, grey)
    for u in row(span, 8):
        oval(x + u, 2.755, -depth + 0.238, 0.354, 0.482, 0.321, leaf, 9)


def pavement(i, x, d, h):
    if i == 3:
        for s in sides:
            for t in sides:
                rod((x + s * 0.22, 0, d + t * 0.181), (x + s * 0.22, h, d), 0.023, iron, 5)
        box(x, h * 0.563, d, 0.484, 0.889, 0.086, iron)
        text("HAITI", x, 0.884, d + 0.052, 0.399, 0.103, white)
        for j in range(6):
            plane(x, 0.726 - j * 0.065, d + 0.056, 0.284 - 0.011 * j, 0.016, pearl)
    else:
        box(x, 0.197, d, 0.329, 0.463, 0.334, grey)
        box(x, 0.416, d, 0.384, 0.078, 0.379, stone)
        oval(x, h - 0.229, d, 0.251, 0.237, 0.251, leaf, 12)
        for j in range(10):
            t = j * pi / 5
            oval(x + 0.176 * cos(t), h - 0.167, d + 0.176 * sin(t), 0.096, 0.113, 0.09, "587739", 7)


if __name__ == "__main__":
    builders = (
        peeters,
        house155,
        flats,
        salon,
        fintro,
        pharmacy,
        hobo,
        arch,
        information,
        depot,
        corfou,
        repair,
        merit,
        delen,
    )
    for i, (build, (_, _, a, b, u, d, grade, top)) in enumerate(zip(builders, plan["fronts"], strict=True)):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
            for index, x, depth, _, height in plan["stands"]:
                if index == i:
                    pavement(i, x, depth, height)
    export("BondEnd")
