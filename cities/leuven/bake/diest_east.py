"""August 2024, the fronts on either side of Tweebronnen and beside INNO.
Run with Blender --factory-startup. Widths, grades and pavement stands use
the same stationward survey line as diest_junction.py.
"""

import json
import sys
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import box, move, oval, rod, sign, turned, vertices
from diest_fashion import (
    arch_head,
    bone,
    cream,
    display,
    door,
    dormer,
    extend_roof,
    navy,
    ochre,
    shoe_rack,
    slate,
    stone,
    window,
    window_model,
)
from diest_junction import fabric, mitre, shell
from diest_west import (
    arc,
    balusters,
    blade,
    case,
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
    red,
    row,
    sand,
    sash,
    silver,
    text,
)

plan = json.loads((here.parents[2] / "shared/diestEast.json").read_text())
sides = (-1, 1)
orange, marble, rust, terra, cherry = "fa6504", "e7e4dc", "a74d36", "b27050", "bb1526"


def pier(x, w, h, col=stone, fluted=False):
    box(x, h / 2 - 0.23, 0.278, w, h + 0.46, 0.558, col)
    box(x, 0.14, 0.278, w + 0.024, 0.404, 0.601, lead)
    if fluted:
        for u in row(w - 0.047, 4):
            box(x + u, h / 2 + 0.102, 0.568, 0.021, h - 0.53, 0.036, silver)
        for y in (0.4, h - 0.11):
            box(x, y, 0.344, w + 0.048, 0.123, 0.541, limestone)


def motif(x, y, z, s):
    for i in range(-3, 4):
        t = i * 0.317
        rod((x, y - 0.095 * s, z), (x + 0.142 * s * sin(t), y + 0.235 * s * cos(t), z), s * 0.034, limestone, 6)
    disc(x, y - 0.054 * s, z + 0.044 * s, 0.059 * s, sand)


def brow(x, y, w, r=0.22):
    arc(x, y, 0.337, w / 2, r, 0.112, limestone)
    arc(x, y, 0.341, w / 2 + 0.112, r + 0.112, 0.036, sand)
    motif(x, y + r + 0.029, 0.397, 1)


def number(x, n):
    box(x, 1.633, 0.558, 0.196, 0.163, 0.04, ink)
    text(str(n), x, 1.633, 0.582, 0.137, 0.094)


def label(word, x, y, w, h, slant=0):
    with finish("Counter"):
        a = len(vertices)
        sign(word, x, y, 0.575, w, h, bone)
        for i in range(a, len(vertices)):
            u, depth, height = vertices[i]
            vertices[i] = (u + slant * (height - y), depth, height)


def etam(w, H):
    shell(w, H, rust, 4.425, True, 3.319, stone)
    # Private stair on the left, then window, tall shop door, window.
    for x, width in [(-4.52, 0.24), (-3.17, 0.302), (-0.346, 0.334), (1.991, 0.377), (4.502, 0.276)]:
        pier(x, width, 4.425, stone, True)
    case(-3.858, 1.073, True, iron, 4.255)
    number(-3.17, 43)
    door(0.821, 2.104, 4.229, iron)
    with finish("Glas"):
        plane(0.821, 3.797, 0.524, 1.957, 0.864, "6f909f")
    for x, width, colours in [(-1.763, 2.535, (navy, red)), (3.256, 2.216, (ink, "d8b493"))]:
        display(x, width, 3.313, iron, True)
        box(x, 3.852, 0.457, width, 1.065, 0.194, ink)
        label("Etam", x, 3.937, 1.406, 0.487, 0.23)
        text("P A R I S", x, 3.56, 0.576, 0.619, 0.099)
        for side, cloth in zip(sides, colours):
            u = x + side * 0.483
            with finish("Counter"):
                window_model(u, 0.232, cloth, "d8bc9c")
                for k in sides:
                    rod((u + k * 0.192, 1.654, 0.348), (u + k * 0.279, 1.231, 0.354), 0.03, cloth, 6)
        if x > 0:
            with finish("Counter"):
                plane(x + 0.778, 0.82, 0.473, 0.431, 0.68, cherry)
            text("SALE", x + 0.778, 0.831, 0.48, 0.354, 0.139)
    blade(4.309, 3.867, 0.921, 0.623, ink, "Etam")
    for h in (4.491, 5.23, 7.88, 9.384, 10.22, 12.886, H - 0.7):
        box(0, h, 0.171, w, 0.121, 0.121, limestone)
    for y, h in ((7.041, 3.49), (11.837, 3.064)):
        sash(-3.838, y, 1.034, h, 1, 1)
        brow(-3.838, y + h / 2 + 0.078, 1.16, 0.128)
        for x in (-1.229, 2.606):
            for u, span in ((-1.071, 0.613), (0, 1.47), (1.071, 0.613)):
                sash(x + u, y, span, h, 1, 0, marble)
            brow(x, y + h / 2 + 0.066, 2.989, 0.346)
            balusters(x, y - h / 2 - 0.435, 2.986 if y < 9 else 1.512)
            for a in sides:
                box(x + a * 1.556, y, 0.214, 0.171, h + 0.31, 0.211, limestone)
        disc(0.676, y, 0.215, 0.239, limestone)
        disc(0.676, y, 0.218, 0.153, sand)
        motif(0.676, y, 0.25, 1)
    crest(2.586, H, 3.959, rust)
    for u in (-0.697, 0, 0.697):
        sash(2.586 + u, H + 0.635, 0.445, 0.806, 1, 0, cream, 0.248)
    turned(2.586, H + 1.949, 0.037, [(0, 0.092), (0.159, 0.113), (0.406, 0.053)], sand, 7)
    oval(2.586, H + 2.403, 0.037, 0.103, 0.119, 0.101, limestone, 7)


def glasses(x, y, z):
    for a in sides:
        disc(x + a * 0.053, y, z, 0.046, navy, 9)
        disc(x + a * 0.053, y, z + 0.004, 0.036, "a6babb", 9)
    plane(x, y + 0.008, z, 0.044, 0.014, ink)


def eyes(w, H):
    shell(w, H, "f2ebdf", 4.456, False, 3.126, bone)
    arch_head(0, w - 0.514, 2.966, 1.31, 4.447, stone)
    motif(0, 4.287, 0.662, 1.55)
    for side in sides:
        pier(side * (w / 2 - 0.121), 0.24, 4.43)
    pier(-1.844, 0.146, 3.146, cream)
    case(-2.39, 1.061, True, "e4b496", 3.09)
    with finish("Counter"):
        plane(-2.39, 1.528, 0.121, 0.978, 2.987, "d7af94")
    text("+", -2.39, 1.913, 0.151, 0.593, 0.59, orange)
    number(-1.844, 45)
    door(0.596, 2.374, 3.096, marble)
    for a in sides:
        x = 0.596 + a * 1.781
        display(x, 1.19, 3.096, marble, True)
        with finish("Counter"):
            plane(x, 1.501, 0.106, 1.052, 2.31, cream)
            for k in range(7):
                h = 0.485 + k * 0.272
                box(x, h, 0.259, 1.061, 0.026, 0.26, silver)
                for u in row(1, 4):
                    glasses(x + u, h + 0.063, 0.349)
            plane(x + a * 0.187, 1.93, 0.44, 0.574, 0.844, orange)
            text("3e", x + a * 0.187, 2.111, 0.46, 0.353, 0.201)
            text("GRATIS", x + a * 0.187, 1.788, 0.46, 0.51, 0.111)
    text("eyes", -0.957, 3.578, 0.553, 1.069, 0.394, iron)
    text("(+)", 0.063, 3.638, 0.554, 0.755, 0.677, orange)
    text("more", 1.215, 3.638, 0.555, 1.346, 0.32, iron)
    blade(2.932, 5.755, 0.736, 3.997, bone, "eyes+more", iron, True)
    box(0, 4.711, 0.259, w, 0.123, 0.456, limestone)
    for y, h in ((7.185, 3.505), (11.955, 3.179)):
        for x in row(w - 0.32, 3):
            sash(x, y, 1.348, h, 2, 2, marble)
            brow(x, y + h / 2 + 0.065, 1.501, 0.129)
            if y > 10:
                railing(x, y - h / 2 + 0.013, 1.594, 0.453)
            else:
                balusters(x, y - h / 2 - 0.51, 1.641)
    for y in (5.346, 9.672, 14.092):
        box(0, y, 0.163, w, 0.174, 0.323, limestone)
    for x in row(w - 0.229, 15):
        box(x, H - 0.509, 0.219, 0.172, 0.321, 0.316, sand)
    dormer(0, H, 1.489)


def travel_mark(x, y, z, scale):
    with finish("Counter"):
        for dx, col in [(-0.284, orange), (0.284, ochre)]:
            box(x + scale * dx, y, z, scale * 0.241, scale * 0.972, 0.031, col)
        box(x, y, z + 0.018, scale * 0.215, scale * 1.057, 0.029, "f38f21", 0.599)


def neckermann(w, H):
    extend_roof(w, H, 11.38, 4.77, "905b46")
    shell(w, H, "83503e", 4.198, True, 3.02, marble)
    pier(-w / 2 + 0.101, 0.204, 4.204, stone)
    pier(w / 2 - 0.101, 0.204, 4.204, stone)
    door(0, 1.628, 3.019, ink)
    for a in sides:
        x = a * 1.679
        display(x, 1.738, 3.019, ink)
        with finish("Counter"):
            plane(x, 1.573, 0.283, 1.527, 2.515, "f9c12b")
            plane(x, 1.573, 0.292, 1.389, 2.364, navy)
            for k in range(3):
                y = 0.859 + k * 0.718
                plane(x, y, 0.294, 1.272, 0.653, "274779")
                plane(x, y + 0.125, 0.303, 1.131, 0.314, "4ba6b7")
                plane(x, y + 0.037, 0.309, 1.135, 0.088, "ede0c1")
                plane(x + 0.299, y - 0.161, 0.308, 0.494, 0.172, ochre)
                for u in range(3):
                    plane(x - 0.271, y - 0.084 - u * 0.065, 0.308, 0.484 - 0.04 * u, 0.027, bone)
        if a == 1:
            with finish("Counter"):
                disc(x, 1.644, 0.447, 0.487, cherry, 19)
                for m in range(5):
                    box(x + 0.341, 2.052, 0.45, 0.053, 0.374, 0.019, ochre, pi * m / 5)
            text("LAST", x, 1.746, 0.471, 0.604, 0.141)
            text("MINUTES", x, 1.536, 0.471, 0.823, 0.151)
    box(0, 3.033, 0.412, w, 0.218, 0.976, ink)
    travel_mark(-1.76, 3.665, 0.566, 0.775)
    text("NECKERMANN", 0.573, 3.74, 0.547, 3.392, 0.38, ink)
    text("REIZEN", 1.819, 3.365, 0.547, 0.93, 0.153, ink)
    blade(-2.342, 3.879, 0.926, 0.919, marble, "N", orange)
    # The stone oriel projects through both upper storeys. The two
    # angled returns end flush against the brick jambs.
    for (a, b), (u, d) in pairwise([(-2.37, 0.104), (-1.585, 0.796), (1.585, 0.796), (2.37, 0.104)]):
        start = len(vertices)
        span = hypot(u - a, d - b)
        box(0, 8.925, 0, span, 8.823, 0.161, "96614e")
        for y, h in ((6.876, 3.085), (11.153, 2.968)):
            sash(0, y, span - 0.211, h, 3 if span > 2 else 1, 0, marble, 0.11)
            for dx in row(span - 0.22, 9 if span > 2 else 3):
                plane(dx, y + 0.371 * h, 0.183, 0.026, 0.248 * h, marble)
            for r in (0.341, 0.428):
                plane(0, y + r * h, 0.19, span - 0.155, 0.022, marble)
            box(0, y + h / 2 + 0.143, 0.087, span + 0.031, 0.147, 0.283, sand)
        for y in (4.517, 8.956, 13.178):
            box(0, y, 0.091, span + 0.069, 0.196, 0.411, limestone)
            box(0, y - 0.136, 0.126, span + 0.03, 0.084, 0.331, slate)
        move(start, (a + u) / 2, 0, (b + d) / 2, atan2(b - d, u - a))
    motif(0, 8.695, 1.029, 1.416)
    motif(0, 13.022, 1.028, 1.51)
    dormer(0, H, 1.744)


def library(w, H):
    shell(w, H, "925238", 3.331, False, 2.911, stone)
    for x in row(w - 0.49, 13):
        for i in range(6):
            box(x, 3.588 + i * 0.476, 0.163, 0.448, 0.46, 0.082, terra if i % 2 else "b16b50")
    for a in sides:
        pier(a * (w / 2 - 0.157), 0.302, 3.292, slate)
        box(a * (w / 2 - 0.164), 4.813, 0.18, 0.312, 3.048, 0.232, limestone)
        box(a * 2.365, 1.29, 0.211, 1.239, 3.502, 0.456, "885640")
        for h in range(7):
            box(a * 2.365, 0.143 + h * 0.447, 0.459, 1.226, 0.43, 0.031, terra)
        for j in range(2):
            box(a * 1.72, 0.003 + j * 0.122, 0.679 - 0.135 * j, 0.548, 0.177, 0.689 - 0.219 * j, stone)
    door(0, 3.488, 2.938, "71292a")
    for u in (-1.677, -0.962, 0, 0.962, 1.677):
        box(u, 1.159 if u == 0 else 1.396, 0.222, 0.098, 2.437 if u == 0 else 2.978, 0.147, cherry)
    for y in (0.16, 2.358, 2.853):
        box(0, y, 0.248, 3.467, 0.122, 0.147, cherry)
    box(0, 3.056, 0.711, 4.421, 0.222, 1.664, lead)
    box(0, 3.198, 0.703, 4.484, 0.149, 1.713, limestone)
    text("TWEEBRONNEN", 0, 2.614, 0.255, 1.727, 0.141)
    for x in row(2.245, 3):
        box(x, 5.189, 0.251, 0.635, 1.878, 0.222, limestone)
        plane(x, 5.447, 0.372, 0.472, 1.093, window)
        plane(x, 5.448, 0.381, 0.472, 0.034, silver)
        plane(x, 4.585, 0.377, 0.441, 0.419, sand)
        motif(x, 4.592, 0.411, 0.954)
    box(0, 4.205, 0.225, 2.494, 0.136, 0.452, limestone)


def vacant(i, w, H, grade):
    # The blank fascia and door cross the bend at the party line.
    l = i == 4
    h = 29.79 - grade
    top = 30.738 - grade
    shell(w, H, "ac573d", top, True, h, marble)
    side = 1 if l else -1
    pier(-side * (w / 2 - 0.153), 0.303, top, marble)
    if not l:
        case(1.539, 1.042, True, "686c6c", h)
        pier(0.879, 0.238, top, marble)
    x = side * (w / 2 - 0.613)
    case(x, 1.217, True, ink, h)
    box(x, h - 0.272, 0.393, 1.207, 0.48, 0.171, ink)
    plane(x, h - 0.272, 0.486, 1.146, 0.404, "394448")
    edge = (w / 2 - 0.304) if l else 0.764
    span = edge + w / 2 - 1.228
    x = side * (w / 2 - 1.223 - span / 2)
    case(x, span, False, ink, h)
    plane(x, h / 2, 0.081, span, h, "202734")
    for offset in (-1, 1):
        plane(x + offset * span * 0.243, 1.365, 0.092, span * 0.451, 2.148, "2a3138")
    box(x, 1.535, 0.48, 0.048, 3.196, 0.099, ink)
    box(x, h - 0.549, 0.495, span, 0.06, 0.114, ink)
    for u in row(w, 4):
        box(u, top - 0.459, 0.53, 0.019, 0.89, 0.021, "aba69d")
    for x in row(w - 0.31, 2 if l else 1):
        for j, (y, height) in enumerate(((6.551, 3.097), (10.67, 2.849))):
            width = 1.462 if l else 1.971
            sash(x, y, width, height, 2, 0, marble)
            for a in sides:
                box(x + a * (width / 2 + 0.102), y, 0.202, 0.152, height + 0.287, 0.166, limestone)
            if j:
                box(x, y - height / 2 - 0.477, 0.208, width, 0.469, 0.094, sand)
                plane(x, y - height / 2 - 0.477, 0.269, width - 0.139, 0.314, cream)
            else:
                balusters(x, y - height / 2 - 0.513, width + 0.294)
    for y in (4.414, 8.272, 9.054, 12.286):
        box(0, y, 0.173, w, 0.171, 0.172, limestone)
    for x in row(w, 2):
        box(x * 1.914, (H + top) / 2, 0.172, 0.181, H - top, 0.149, limestone)
    crest(0, H, w - 0.339, "a65135")
    if not l:
        sash(0, H + 0.95, 1.018, 1.267, 2, 0, cream, 0.249)
    if l:
        mitre(-w / 2, 0.228, H, rust, marble, h, top)


def orange_shop(w, H):
    shell(w, H, "decbb0", 4.299, False, 3.126, ink)
    door(0, 1.982, 3.116)
    with finish("Counter"):
        plane(0, 1.411, 0.106, 1.267, 1.822, "715444")
        plane(0, 0.851, 0.108, 1.207, 0.38, "ae845f")
        plane(0, 0.991, 0.11, 1.219, 0.11, "e5c097")
        for u in row(1.088, 4):
            plane(u, 1.154, 0.113, 0.132, 0.197, ink)
            plane(u, 1.158, 0.115, 0.109, 0.131, "618599")
    for a in sides:
        x = a * 1.531
        display(x, 1.073, 3.123, ink, True)
        pier(a * 2.206, 0.271, 4.291, limestone)
        with finish("Counter"):
            plane(x, 1.52, 0.118, 0.982, 2.482, "786353")
            box(x, 0.62, 0.289, 0.845, 0.703, 0.284, "bc8758")
            box(x, 1.015, 0.285, 0.947, 0.086, 0.312, "f0cd99")
            for j, u in enumerate(row(0.87, 4)):
                box(x + u, 1.199, 0.295, 0.141, 0.257, 0.069, ink)
                plane(x + u, 1.214, 0.335, 0.106, 0.192, ("47679b", orange, "ca5364", "66adb6")[j])
            plane(x, 2.116, 0.232, 0.657, 0.851, ink)
            plane(x, 2.191, 0.238, 0.451, 0.401, orange)
        text("5G", x, 2.191, 0.249, 0.369, 0.221)
    with finish("Counter"):
        box(-1.399, 3.691, 0.533, 0.886, 0.886, 0.075, orange)
    text("orange", -1.397, 3.428, 0.581, 0.785, 0.161, bone)
    text("Orange", 0.598, 3.694, 0.577, 2.458, 0.623, orange)
    for y in (4.412, 5.264, 8.925, 9.455, 10.058, 13.269, H - 0.56):
        box(0, y, 0.169, w, 0.141, 0.258, limestone)
    for u in (-2.133, 0, 2.133):
        box(u, 9.475, 0.198, 0.267, 9.966, 0.19, limestone)
        for h in (4.671, 8.481, 9.828, 13.513):
            box(u, h, 0.239, 0.417, 0.238, 0.276, sand)
    for u in (-1.077, 1.077):
        disc(u, 7.554, 0.223, 0.807, marble, 22)
        disc(u, 7.554, 0.23, 0.69, window, 22)
        sash(u, 6.574, 1.413, 2.031, 2, 0, bone)
        plane(u, 7.913, 0.287, 0.056, 0.654, marble)
        brow(u, 7.584, 1.586, 0.732)
        balusters(u, 5.122, 1.764, 0.537)
        sash(u, 11.59, 1.42, 2.603, 2, 0, marble)
        brow(u, 12.974, 1.441, 0.292)
        motif(u, 13.673, 0.251, 1.662)
    crest(0, H, w - 0.16, "d2bfa5")
    sash(0, H + 1.068, 0.923, 1.356, 2, 0, marble, 0.238)


def second_window(w, H):
    shell(w, H, "a64936", 4.263, True, 3.229, iron)
    for x in (-2.311, 2.311):
        pier(x, 0.237, 4.25, "beb9aa")
    pier(0.845, 0.204, 3.221, iron)
    case(1.577, 1.217, True, ink, 3.238)
    number(0.845, 63)
    for k in range(5):
        box(0.852, 1.053 + 0.066 * k, 0.588, 0.118, 0.037, 0.052, silver)
    case(-0.736, 2.927, False, ink, 3.22)
    plane(-0.736, 1.518, 0.117, 2.874, 2.849, "222128")
    for u in row(2.77, 3):
        plane(-0.737 + u, 1.534, 0.147, 0.872, 2.559, "2d3034")
    # One dark reflective bay and the small orange blade at its right.
    blade(0.786, 3.715, 0.832, 0.837, orange, "orange")
    with finish("Counter"):
        plane(-0.703, 3.721, 0.54, 2.924, 0.964, "333239")
        box(-1.563, 3.737, 0.555, 0.68, 0.682, 0.05, orange)
    text("orange", -1.564, 3.546, 0.587, 0.591, 0.125, bone)
    for y in (4.313, 4.891, 8.655, 9.26, 9.887, 12.767, H - 0.315):
        box(0, y, 0.175, w, 0.155, 0.224, slate)
    sash(0, 6.765, 3.778, 3.201, 3, 0, iron)
    for x in row(4.241, 3):
        sash(x, 11.229, 1.107, 2.397, 1, 1, iron)
        brow(x, 12.508, 1.142, 0.203)
        balusters(x, 9.511, 1.209)
    for i, span in enumerate((4.537, 3.664, 2.671, 1.792, 0.865)):
        box(0, H + 0.511 * i + 0.228, -0.286, span, 0.525, 0.908, rust)
        box(0, H + 0.511 * i + 0.488, -0.247, span + 0.123, 0.096, 1.034, slate)
    sash(0, H + 0.901, 1.093, 1.316, 2, 0, iron, 0.281)


def foot(w, H):
    shell(w, H, "925745", 4.412, True, 3.825, "928c89")
    door(0, 1.966, 3.712, iron)
    with finish("Counter"):
        plane(0, 1.483, 0.111, 1.823, 2.658, "c1a790")
        plane(0, 1.468, 0.114, 1.396, 1.911, "776251")
        for side in sides:
            for j in range(5):
                y = 0.808 + j * 0.303
                plane(side * 0.437, y, 0.116, 0.467, 0.031, cream)
                for k, colour in enumerate((navy, cherry)):
                    u = side * (0.317 + 0.214 * k)
                    plane(u, y + 0.056, 0.117, 0.157, 0.058, colour if j % 2 else ink)
                    plane(u - 0.028, y + 0.094, 0.118, 0.074, 0.035, colour)
        for x in row(1.603, 4):
            plane(x, 2.66, 0.119, 0.176, 0.052, "fff2d6")
    for a in sides:
        x = a * 1.592
        display(x, 1.245, 3.752, iron, True)
        pier(a * (w / 2 - 0.186), 0.371, 4.405, stone)
        with finish("Counter"):
            plane(x, 1.682, 0.096, 1.151, 2.955, "d7bc91")
            for j in range(6):
                h = 0.518 + 0.426 * j
                plane(x, h, 0.106, 1.144, 0.063, ink)
                for u, k in zip(row(1.087, 3), (0, 1, 2)):
                    plane(x + u, h + 0.087, 0.116, 0.289, 0.083, (navy, red, cream)[(k + j) % 3])
                    plane(x + u - 0.047, h + 0.139, 0.118, 0.123, 0.093, iron)
            box(x, 0.386, 0.267, 0.894, 0.314, 0.371, "b78659")
            window_model(x, 0.548, bone, cream)
            for k in sides:
                box(x + k * 0.116, 1.238, 0.268, 0.226, 0.389, 0.253, "528973" if a == 1 else "3f62a4")
                box(x + k * 0.192, 1.234, 0.398, 0.025, 0.324, 0.012, bone)
        for y in (0.63, 1.434, 2.237, 3.041, 3.846):
            box(a * (w / 2 - 0.186), y, 0.563, 0.371, 0.024, 0.021, slate)
    # The red letters sit just proud of their pale edge on the transom.
    with finish("Glas"):
        plane(0, 3.351, 0.524, w - 0.683, 0.831, "77909b")
    for a in sides:
        for dx, dy in ((0.021 * a, 0), (0, 0.021 * a)):
            text("Foot Locker", dx, 3.366 + dy, 0.56, 3.622, 0.561, bone)
    text("Foot Locker", 0, 3.366, 0.571, 3.622, 0.561, cherry)
    blade(w / 2 - 0.224, 3.894, 1.132, 0.444, ink, "Foot Locker", red)
    for y in (4.442, 4.805, 5.318, 7.636, 8.654, 9.069, 9.574, 11.798, 12.301):
        box(0, y, 0.169, w, 0.119, 0.193, limestone)
    for x in row(w - 0.451, 3):
        sash(x, 6.792, 1.177, 2.797, 2, 0, marble)
        brow(x, 8.278, 1.264, 0.24)
    for a in sides:
        sash(a * 0.596, 10.813, 0.929, 2.207, 1, 0, marble)
        for r, z, c in ((0.473, 0.208, limestone), (0.368, 0.218, sand), (0.305, 0.228, window)):
            disc(a * 1.764, 10.97, z, r, c, 21)
        plane(a * 1.764, 10.973, 0.256, 0.603, 0.037, marble)
        plane(a * 1.764, 10.971, 0.262, 0.036, 0.602, marble)
    crest(0, H, w - 0.114, "8f5036")
    box(0, H + 0.969, 0.229, 1.082, 1.461, 0.091, limestone)
    box(0, H + 0.969, 0.285, 0.87, 1.222, 0.041, sand)
    motif(0, H + 1, 0.366, 1.966)
    for x, h in [(-2.127, 0.329), (-1.502, 1.62), (0, 2.497), (1.502, 1.62), (2.127, 0.329)]:
        turned(
            x,
            H + h,
            0.087,
            [(0, 0.124), (0.106, 0.146), (0.183, 0.092), (0.353, 0.076), (0.393, 0.124)],
            limestone,
            7,
        )
        oval(x, H + h + 0.528, 0.087, 0.146, 0.167, 0.146, sand, 7)


def mano(w, H):
    shell(w, H, "95614e", 4.292, True, 3.064, "8e929b")
    for side in sides:
        x = side * 2.293
        pier(side * (w / 2 - 0.257), 0.509, 4.278, "62616a")
        display(x, 1.504, 3.051, iron, True)
        with finish("Counter"):
            shoe_rack(x, 1.409, True)
        box(side * 1.887, 3.672, 0.53, 0.013, 1.194, 0.024, lead)
    door(0, 3.062, 3.064)
    for y in (3.098, 4.251):
        box(0, y, 0.514, w, 0.114, 0.166, silver)
    label("MANO", 0, 3.713, 3.762, 0.527)
    for x in row(w - 0.589, 3):
        for y, h in ((6.611, 3.369), (11.305, 3.256)):
            sash(x, y, 1.332, h, 2, 0, "dfdcd2")
            box(x, y + h / 2 + 0.116, 0.164, 1.556, 0.191, 0.177, "804c38")
    for y in (H - 0.691, H - 0.356):
        box(0, y, 0.165, w, 0.129, 0.232, marble)


def stand(i, x, d, h):
    if i == 9 and h > 2:
        # Flexible spar in a weighted base, folded cloth toward the door.
        box(x, -0.027, d, 0.436, 0.242, 0.415, ink)
        rod((x, -0.116, d), (x, h, d), 0.021, iron, 6)
        a = 1 if x < 0 else -1
        pts = []
        for j in range(13):
            t = j / 12
            y = 0.293 + t * (h - 0.313)
            z = d + 0.045 * sin(t * 4 * pi)
            pts.extend([(x, y, d), (x + a * (0.484 + 0.126 * sin(t * pi)), y - 0.067 + 0.093 * t, z)])
        fabric(pts, [(k, k + 1, k + 3, k + 2) for k in range(0, 24, 2)], "393147")
        for k, c in enumerate("MANO"):
            text(c, x + 0.253 * a, h - 0.415 - 0.448 * k, d + 0.067, 0.229, 0.297, bone)
        return
    box(x, 0.017, d, 0.637, 0.133, 0.434, iron)
    box(x, 0.13, d, 0.079, 0.346, 0.081, lead)
    box(x, h / 2 + 0.091, d, 0.605, h - 0.18, 0.096, iron)
    with finish("Counter"):
        plane(x, h / 2 + 0.093, d + 0.053, 0.553, h - 0.249, bone)
        col = orange if i == 1 else navy if i == 2 else cherry
        plane(x, h / 2 + 0.121, d + 0.057, 0.502, h - 0.412, col)
    for j, word in enumerate(
        {1: ("3e", "BRIL", "GRATIS"), 2: ("LAST", "MINUTE", "-30%"), 9: ("-70%", "-50%", "SALE")}[i]
    ):
        text(word, x, h - 0.213 - j * 0.221, d + 0.069, min(0.462, len(word) * 0.118), 0.129)


if __name__ == "__main__":
    for i, (_, _, a, b, u, d, grade, top) in enumerate(plan["fronts"]):
        with elevation(plan, (a, b), (u, d), grade) as w:
            if i in (4, 5):
                vacant(i, w, top - grade, grade)
            else:
                {0: etam, 1: eyes, 2: neckermann, 3: library, 6: orange_shop, 7: second_window, 8: foot, 9: mano}[
                    i
                ](w, top - grade)
            for idx, x, z, _, height in plan["stands"]:
                if i == idx:
                    stand(i, x, z, height)
    export("DiestEast")
