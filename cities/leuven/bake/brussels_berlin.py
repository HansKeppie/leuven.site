"""Brusselsestraat at Bar Berlin, September 2024. All dimensions in metres.

The three shelters on the south pavement have independent pillars.
One baked tile spans the café, the service office and the hair salon.
"""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import box, oval, rod, turned
from diest_fashion import display, door
from diest_spar import oak, red, stone, white
from diest_terrace import table
from diest_west import (
    arc,
    cornice,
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

plan = json.loads((here.parents[2] / "shared/brusselsBerlin.json").read_text())
sides = (-1, 1)
rust = "a44f35"
brick = "ac6647"
wood = "513327"
cream = "f0e2c9"
grey = "787675"
green = "307c4d"
blue = "235792"
mint = "a8efd1"


def upper(w, h, colour, bays, frame=iron, *, base=3.63, floors=2, guards=False, raw=True, wide=0.56):
    with finish("Brick" if raw else "Frame"):
        box(0, (h + base) / 2, 0.049, w - 0.018, h - base, 0.18, colour)
    dy = (h - base - 0.28) / floors
    for j in range(floors):
        y = base + (j + 0.47) * dy
        for x in row(w - 0.19, bays):
            ww = min((w - 0.19) / bays * wide, 2.52)
            hh = min(2.36, dy * (0.637 if j == 0 else 0.54))
            sash(x, y, ww, hh, 2 if ww > 1.46 else 1, 0, frame, 0.212)
            if guards and j == 0:
                railing(x, y - hh / 2, ww + 0.12, 0.427)
            if raw:
                box(x, y + hh / 2 + 0.188, 0.163, ww + 0.31, 0.216, 0.063, colour)
                for u in row(ww + 0.28, round(ww * 7)):
                    plane(x + u, y + hh / 2 + 0.191, 0.201, 0.014, 0.214, sand)
    cornice(w, h - 0.32)
    for s in sides:
        x = s * (w / 2 - 0.078)
        box(x, h / 2, 0.207, 0.086, h, 0.112, lead)
        for y in range(1, int(h), 3):
            box(x, y, 0.213, 0.141, 0.058, 0.165, iron)


def cover(index, w):
    _, l, r, depth, h = next(a for a in plan["passages"] if a[0] == index)
    x = (l + r) / 2
    for a, b in [(-w / 2, l), (r, w / 2)]:
        with finish("Brick" if index in (0, 2, 3) else "Frame"):
            box((a + b) / 2, h / 2 - 0.097, 0.019, b - a, h + 0.21, 0.249, brick if index in (0, 2, 3) else limestone)
    box(x, -0.107, -depth / 2, r - l, 0.201, depth + 0.462, grey)
    box(x, h + 0.033, -depth / 2, r - l, 0.136, depth + 0.381, cream)
    # The grade varies across the open fronts. Tile joints run across the soffit too.
    for j in range(round(depth / 0.548)):
        z = -j * 0.548 - 0.245
        box(x, h - 0.041, z, r - l, 0.016, 0.018, stone)
        box(x, 0.002, z, r - l, 0.012, 0.02, lead)
    for s in sides:
        u = x + s * ((r - l) / 2 + 0.057)
        box(u, h / 2, -depth / 2, 0.114, h + 0.322, depth + 0.296, stone if index == 0 else cream)
        for y in row(h, 8):
            box(u - s * 0.059, y + h / 2, -depth / 2, 0.012, 0.018, depth, stone)
    for u in row(r - l, max(1, round((r - l) / 2.13))):
        box(x + u, h - 0.066, -0.953, 0.247, 0.037, 0.27, iron)
        with finish("Counter"):
            box(x + u, h - 0.093, -0.953, 0.202, 0.028, 0.207, "ffe7bd")
    for i, px, d, radius, height in plan["stands"]:
        if i != index:
            continue
        if radius < 0.15:
            rod((px, 0, d), (px, h, d), 0.079, iron)
            for y in [0.18, 1.12, h - 0.24]:
                box(px, y, d, 0.191, 0.076, 0.193, lead)
        else:
            box(px, h / 2 - 0.09, d, radius * 1.72, h + 0.2, radius * 1.96, stone if i == 2 else limestone)
            box(px, 0.126, d, radius * 1.85, 0.352, radius * 2.08, grey)
            if i == 2:
                for v in range(1, 5):
                    box(px, v * 0.547, d, 0.747, 0.019, 0.856, lead)
    return x, r - l, -depth, h


def portal(x, w, z, h, col, door_x, label):
    # Shop floor, mirrors, waiting seats and the doors behind each colonnade.
    box(x, h / 2 - 0.091, z - 0.636, w, h + 0.288, 0.127, wood)
    with finish("Counter"):
        plane(x, h / 2, z - 0.561, w, h, "705345")
        for u in row(w, round(w / 0.69)):
            plane(x + u, h - 0.281, z - 0.548, 0.358, 0.048, "ffe3b6")
    for a, b in [(x - w / 2, door_x - 0.57), (door_x + 0.57, x + w / 2)]:
        length = b - a
        if length < 0.1:
            continue
        n = max(1, round(length / 1.94))
        for dx in row(length, n):
            u = (a + b) / 2 + dx
            if label == "APOTHEEK":
                for y in [0.54, 1.32, 2.13]:
                    box(u, y, z - 0.32, 0.51, 0.061, 0.477, sand)
            else:
                plane(u, 1.674, z - 0.531, length / n * 0.649, 1.32, "928371")
                plane(u, 1.675, z - 0.524, length / n * 0.581, 1.186, "858b8a")
                box(u, 0.229, z - 0.291, 0.122, 0.48, 0.139, silver)
                box(u, 0.064, z - 0.283, 0.465, 0.064, 0.378, iron)
                box(u, 0.5, z - 0.316, 0.638, 0.123, 0.436, wood)
                box(u, 0.841, z - 0.136, 0.635, 0.496, 0.104, "33262a" if label == "Alpha" else oak)
                for s in sides:
                    box(u + s * 0.346, 0.693, z - 0.296, 0.074, 0.095, 0.34, iron)
            with finish("Glas"):
                plane(u, h / 2, z, length / n - 0.022, h, "afbbc6")
            for s in sides:
                box(u + s * length / n / 2, h / 2, z + 0.01, 0.066, h + 0.045, 0.106, col)
            if label == "Alpha":
                for j in range(2):
                    arc(u, 1.294, z + 0.057, 0.344 + j * 0.032, 0.472 + j * 0.026, 0.016, cream)
                text(label, u, 1.397, z + 0.078, 0.717, 0.184, white)
            elif label == "ILLUMINA":
                text(label, u, 1.382, z + 0.063, min(1.34, length / n * 0.85), 0.171, cream)
                text("HAIR SALON", u, 1.197, z + 0.064, 0.568, 0.072, cream)
            elif label == "PLUS":
                disc(u, 1.383, z + 0.059, 0.192, "d35a2e")
                text("PLUS", u, 1.384, z + 0.072, 0.294, 0.071, white)
    with finish("Glas"):
        plane(door_x, h / 2, z, 1.13, h, "8a9da7")
    for s in sides:
        box(door_x + s * 0.543, h / 2, z, 0.085, h, 0.184, col)
        box(x, h / 2 + s * (h / 2 - 0.051), z, w, 0.134, 0.172, col)
    box(door_x, 2.322, z + 0.019, 1.093, 0.106, 0.161, col)
    box(door_x + 0.367, 1.204, z + 0.138, 0.049, 0.52, 0.06, silver)
    box(x, 0.067, z, w, 0.199, 0.113, col)


def apothecary(w, h):
    upper(w, h, "a4664b", 3, wood, base=4.163, wide=0.71)
    x, span, z, head = cover(0, w)
    portal(x, span, z, head, wood, x + 0.486, "APOTHEEK")
    box(0, 3.567, 0.104, w, 1.273, 0.137, brick)
    display(1.568, 3.52, 2.998, wood, True)
    box(1.561, 0.154, 0.365, 3.59, 0.377, 0.349, stone)
    for j in range(5):
        y = 0.481 + 0.462 * j
        box(2.22, y, 0.237, 1.965, 0.059, 0.26, cream)
        for k, dx in enumerate(row(1.895, 11)):
            box(
                2.219 + dx,
                y + 0.162,
                0.237,
                0.136,
                0.244 + 0.021 * (k % 4),
                0.117,
                [white, mint, cream, "dfa18a"][k % 4],
            )
    for u, c in [(0.236, "efa99f"), (0.855, "f7c997")]:
        plane(u, 1.172, 0.457, 0.603, 1.274, c)
        disc(u, 1.362, 0.463, 0.197, cream)
        text("SOINS", u, 0.79, 0.465, 0.459, 0.093, white)
    text("APOTHEEK", 1.559, 3.518, 0.291, 3.131, 0.401, mint)
    for y in (3.882, 4.274):
        box(-0.49, y, 0.479, 0.106, 0.07, 0.718, iron)
    for sy, sz in [(1.031, 0.382), (0.383, 1.036)]:
        box(-0.49, 4.139, 0.883, 0.149, sy, sz, iron)
        for s in sides:
            box(-0.49 + s * 0.08, 4.139, 0.883, 0.018, sy - 0.093, sz - 0.092, green)
    for s in sides:
        box(-0.49 + s * 0.096, 4.139, 0.883, 0.017, 0.081, 0.651, mint)
        box(-0.49 + s * 0.096, 4.139, 0.883, 0.017, 0.649, 0.082, mint)
    text("121", -0.58, 1.261, 0.211, 0.317, 0.103, white)


def bear(x):
    # Folded line bear on the glass, made of individual painted strokes.
    pts = [
        (-1.04, 0),
        (-0.873, 0.419),
        (-0.219, 0.739),
        (0.34, 0.722),
        (0.623, 0.602),
        (0.76, 0.67),
        (0.927, 0.424),
        (1.091, 0.337),
        (0.97, 0.243),
        (0.634, 0.29),
        (0.558, 0.023),
        (0.346, 0),
        (0.186, 0.323),
        (-0.379, 0.269),
        (-0.53, 0),
        (-0.774, 0.058),
        (-0.708, 0.293),
    ]
    for i, j in [(i, (i + 1) % len(pts)) for i in range(len(pts))] + [
        (1, 16),
        (2, 13),
        (2, 16),
        (2, 12),
        (3, 12),
        (3, 9),
        (4, 9),
        (6, 9),
        (9, 12),
        (13, 15),
    ]:
        rod(*[(x + pts[n][0], 1.227 + pts[n][1], 0.532) for n in (i, j)], 0.013, white, 5)
    text("BAR BERLIN", x, 1.059, 0.536, 2.041, 0.217, white)
    box(x, 0.896, 0.536, 2.104, 0.026, 0.026, cream)


def cafe(w, h, side=False):
    upper(w, h, brick, 6 if side else 4, ink, base=3.436, guards=not side, wide=0.49)
    with finish("Brick"):
        box(0, 1.658, -0.096, w, 3.608, 0.21, brick)
    if side:
        for x, d, y in plan["tables"]:
            table(x, d, y)
        _, x, d, _, top = next(a for a in plan["stands"] if a[0] == 5)
        turned(x, 0, d, [(-0.123, 0.351), (0.097, 0.351), (0.135, 0.059), (top, 0.052)], iron, 10)
        turned(x, 0, d, [(1.026, 0.251), (1.834, 0.174), (2.047, 0.17), (2.386, 0.272), (top, 0.054)], ink, 12)
        for k in range(10):
            a = pi * k / 5
            rod(
                (x + 0.274 * cos(a), 2.386, d + 0.274 * sin(a)),
                (x + 0.056 * cos(a), top, d + 0.056 * sin(a)),
                0.013,
                lead,
                5,
            )
        turned(x, 0, d, [(1.875, 0.193), (1.96, 0.193)], grey, 12)
        panes = [(-6.465, 3.058), (-1.971, 2.65), (2.206, 2.616), (6.067, 2.52)]
    else:
        panes = [(-1.893, 4.694), (3.147, 2.183)]
        door(1.231, 1.357, 2.956, lead)
        arc(1.231, 2.955, 0.485, 0.744, 0.222, 0.125, stone)
        box(0, 3.374, 0.321, w, 0.186, 0.421, lead)
        for s in sides:
            for j in range(9):
                box(1.237 + s * 0.768, j * 0.338 + 0.18, 0.332, 0.213, 0.331, 0.396, stone)
        text("115", 1.245, 2.664, 0.165, 0.271, 0.102, white)
        box(0.428, 0.495, 0.773, 0.519, 0.886, 0.101, oak)
        plane(0.428, 0.51, 0.831, 0.46, 0.772, ink)
        text("MENU", 0.428, 0.735, 0.841, 0.353, 0.081, white)
        for j in range(5):
            plane(0.428, 0.584 - j * 0.079, 0.848, 0.29 - 0.025 * (j % 3), 0.015, cream)
    for j, (x, span) in enumerate(panes):
        display(x, span, 2.912, iron)
        box(x, 0.19, 0.272, span + 0.128, 0.355, 0.546, stone)
        for dx in row(span - 0.066, round(span / 1.423)):
            for y in (0.524, 0.988):
                box(x + dx, y, 0.244, 0.837, 0.062, 0.36, oak)
                for t in range(4):
                    box(x + dx - 0.231 + t * 0.142, y + 0.131, 0.26, 0.085, 0.199, 0.12, (green, wood, sand, wood)[t])
            rod((x + dx, 2.889, 0.231), (x + dx, 2.244, 0.231), 0.018, ink)
            oval(x + dx, 2.167, 0.229, 0.106, 0.14, 0.112, "ffd193", 7)
        if j == 0 or side and j == 1:
            bear(x)
        if not side and not j:
            box(x, 0.488, 0.697, 4.256, 0.112, 0.351, oak)
            for s in sides:
                box(x + s * 1.638, 0.231, 0.737, 0.112, 0.477, 0.139, iron)


def arcade(w, h, i):
    col = (brick, rust, "dbccae")[i - 2]
    upper(w, h, col, 4 if i == 2 else 3, wood if i != 4 else ink, base=3.64, wide=0.625)
    x, span, z, head = cover(i, w)
    box(0, (3.661 + head) / 2, 0.048, w, 3.661 - head, 0.227, col)
    portal(x, span, z, head, wood, 1.336 if i == 2 else 0, ["PLUS", "ILLUMINA", "Alpha"][i - 2])
    if i == 2:
        box(0, 3.279, 0.316, w - 0.34, 0.643, 0.442, "735969")
        text("PLUS HOME SERVICES", 0.49, 3.277, 0.564, 4.918, 0.264, cream)
        disc(-2.586, 3.312, 0.586, 0.466, "f47435")
        arc(-2.586, 3.295, 0.607, 0.198, 0.176, 0.041, cream)
        plane(-2.586, 3.21, 0.608, 0.083, 0.192, white)
    elif i == 3:
        for x in [-2.197, 2.197]:
            box(x, 2.925, 0.063, 2.422, 0.24, 0.319, limestone)
        text("109", -1.11, 1.559, 0.178, 0.192, 0.088, wood)
    else:
        for u in (-1.927, 0, 1.927):
            arc(u, 2.489, 0.202, 0.846, 0.279, 0.134, limestone)
            for s in sides:
                box(u + s * 0.904, 2.546, 0.035, 0.194, 0.343, 0.315, sand)
        for y in (3.219, 3.521, 6.613):
            box(0, y, 0.145, w, 0.136, 0.172, stone)
        # Diagonal red, white and blue stripes around the lit barber pole.
        for j in range(13):
            y = 1.811 + j * 0.055
            for k in range(12):
                a = k * pi / 6
                box(
                    -0.636 + 0.061 * cos(a),
                    y,
                    -1.364 + 0.061 * sin(a),
                    0.038,
                    0.057,
                    0.036,
                    (white, red, white, blue)[(j + k // 3) % 4],
                )
        for y in (1.747, 2.551):
            box(-0.636, y, -1.364, 0.177, 0.09, 0.19, iron)
        box(-0.636, 2.594, -1.607, 0.082, 0.062, 0.561, ink)


def market(w, h):
    upper(w, h, cream, 2, white, base=3.423, raw=False)
    box(0, 1.541, 0.088, w, 3.816, 0.209, lead)
    box(0, 1.429, 0.269, w - 0.254, 3.142, 0.127, "46515f")
    for j in range(32):
        box(0, 0.044 + 0.081 * j, 0.336, w - 0.224, 0.019, 0.065, grey)
    for s in sides:
        box(s * (w / 2 - 0.078), 1.361, 0.392, 0.139, 3.046, 0.347, stone)
    box(0, 3.102, 0.304, w, 0.865, 0.396, "efc451")
    for s, labels in zip(sides, [["Voeding", "Dranken", "Brood"], ["Groenten", "Tabak", "Frisdrank"]], strict=True):
        x = s * 1.472
        plane(x, 3.102, 0.511, 0.591, 0.847, green)
        for j, label in enumerate(labels):
            text(label, x, 3.292 - j * 0.195, 0.531, 0.498, 0.121, "f7cc54")
    text("NACHTWINKEL", 0, 3.301, 0.517, 1.99, 0.148, "a6382f")
    text("CAPPADOCIË", 0, 2.998, 0.523, 2.272, 0.29, "296b69")
    for j, x in enumerate(row(w - 0.11, 26)):
        colour = blue if j % 2 == 0 else "7893b0"
        box(x, 2.562, 0.55, 0.133, 0.226, 0.452, colour)
        box(x, 2.418, 0.752, 0.129, 0.124, 0.047, colour)
    for x in row(w - 0.094, 2):
        railing(x, 4.142, 1.531, 0.33)


def drive(w, h):
    upper(w, h, cream, 3, white, base=3.435, raw=False)
    x, span, z, head = cover(7, w)
    box(0, 3.233, 0.129, w, 0.444, 0.285, sand)
    box(x, head / 2, z, span, head + 0.32, 0.114, lead)
    for u in row(span - 0.205, 16):
        box(x + u, 1.394, z + 0.111, 0.213, 2.872, 0.108, wood)
    box(x, 2.376, z + 0.166, span, 0.122, 0.079, oak)
    for j in range(3):
        u = 0.998 + 1.092 * j
        box(u, 1.467, 0.209, 1.097, 3.09, 0.168, white)
        plane(u, 1.165, 0.301, 0.937, 2.153, "b3b7b7")
        plane(u, 2.656, 0.303, 0.937, 0.51, grey)
    text("158B", 0.532, 1.422, 0.332, 0.31, 0.102, iron)
    for y in (6.903, 9.441):
        box(0, y, 0.189, w, 0.14, 0.196, limestone)


def storefront(w, h):
    upper(w, h, rust, 3, white, guards=True)
    box(0, 1.702, -0.055, w, 3.941, 0.219, ink)
    door(-1.857, 1.091, 2.675, white)
    display(0.363, 3.227, 2.674, white, True)
    box(0.361, 2.516, 0.514, 3.211, 0.386, 0.088, cream)
    text("156", 2.409, 1.531, 0.078, 0.437, 0.141, white)
    box(1.621, 4.642, 0.376, 1.206, 1.306, 0.076, white)
    text("TE HUUR", 1.621, 4.173, 0.428, 0.961, 0.156, ink)
    plane(1.621, 4.791, 0.428, 1.018, 0.22, "739b9d")


def kebap(w, h):
    upper(w, h, brick, 3, white, guards=True)
    box(0, 1.679, 0.022, w, 3.922, 0.097, limestone)
    door(-2.189, 1.148, 2.92, iron)
    display(0.181, 3.486, 2.902, ink)
    door(2.824, 0.865, 2.847, iron)
    box(-0.441, 3.208, 0.394, 5.668, 0.831, 0.431, "28252f")
    text("CAPPADOCIA", -1.551, 3.215, 0.627, 3.017, 0.327, white)
    text("KEBAP", 1.561, 3.215, 0.626, 1.318, 0.336, white)
    disc(0.447, 3.218, 0.622, 0.421, "d2b345")
    disc(0.447, 3.218, 0.636, 0.392, ink)
    text("STAR", 0.447, 3.218, 0.663, 0.596, 0.187, white)
    plane(0.169, 1.501, 0.408, 3.387, 1.985, cream)
    for j, x in enumerate((-1.021, 0.096, 1.199)):
        plane(x, 1.052, 0.517, 1.038, 0.764, blue)
        text(["PITA", "CAPPADOCIA", "DURUM"][j], x, 1.295, 0.531, 0.923, 0.111, white)
        for s in sides:
            disc(x + s * 0.249, 0.955, 0.536, 0.196, cream)
            disc(x + s * 0.249, 0.955, 0.548, 0.161, "ba652f")
            for k in range(5):
                disc(
                    x + s * 0.249 + 0.089 * cos(k * 1.26),
                    0.955 + 0.09 * sin(k * 1.26),
                    0.56,
                    0.045,
                    green if k % 2 else red,
                    7,
                )
    for x in (-0.731, 0.987):
        box(x, 0.492, 0.702, 1.684, 0.099, 0.411, oak)
        for s in sides:
            box(x + s * 0.61, 0.233, 0.679, 0.069, 0.521, 0.214, white)
    for y in row(1.762, 4):
        box(2.147, y + 1.422, 0.295, 0.289, 0.394, 0.174, ink)


def neighbours(w, h, cladding):
    colour = limestone if cladding else "888177"
    upper(w, h, colour, 3, white if cladding else iron, raw=False, wide=0.708 if cladding else 0.395)
    box(0, 1.64, 0.046, w, 4.026, 0.117, colour)
    if cladding:
        for x in row(w, 33):
            plane(x, 2.977, 0.149, 0.023, 1.281, sand)
        for x in (-1.961, -0.389, 0.974):
            sash(x, 1.317, 1.268, 1.791, 1, 0, white)
            for u in row(1.209, 11):
                plane(x + u, 1.138, 0.284, 0.048, 1.151, grey)
        door(2.143, 1.094, 2.365, wood)
    else:
        for x in row(w, 3):
            door(x, 0.933, 2.544, iron)
            plane(x, 1.399, 0.143, 0.816, 2.143, "9ea29c")
            for s in sides:
                box(x + s * 0.59, 1.316, 0.171, 0.264, 2.811, 0.254, colour)


def butcher(w, h):
    upper(w, h, "91543d", 3, white, wide=0.716)
    box(0, 1.529, -0.034, w, 4.207, 0.142, white)
    display(-0.631, 3.842, 2.938, iron)
    door(1.949, 1.306, 2.871, wood)
    for x in (1.277, 2.583):
        box(x, 1.468, 0.193, 0.108, 2.966, 0.447, white)
    box(1.942, 2.936, 0.178, 1.409, 0.165, 0.463, white)
    for j in range(4):
        box(2.683, 0.934 + j * 0.24, 0.162, 0.209, 0.166, 0.089, grey)
    for y in (0.831, 1.492, 2.153):
        box(-0.631, y, 0.247, 3.712, 0.082, 0.286, limestone)
        for j, x in enumerate(row(3.553, 8)):
            box(x - 0.631, y + 0.183, 0.214, 0.326, 0.256, 0.142, (cream, green, "c77445", sand)[j % 4])
    box(-0.634, 0.423, 0.433, 3.923, 0.797, 0.216, white)
    for y in (0.168, 0.434, 0.691):
        plane(-0.634, y, 0.554, 3.811, 0.013, sand)
    plane(-0.634, 0.965, 0.552, 3.849, 0.44, red)
    disc(-0.634, 0.959, 0.579, 0.286, green)
    disc(-0.634, 0.959, 0.594, 0.237, cream)
    for s in sides:
        x = -0.634 + s * 1.054
        text("Slagerij - Boucherie", x, 1.037, 0.571, 1.346, 0.112, white)
        for u in row(1.422, 4):
            oval(x + u, 0.873, 0.578, 0.117, 0.052, 0.025, ink, 6)
            for a in sides:
                plane(x + u + a * 0.071, 0.796, 0.586, 0.021, 0.081, ink)
            disc(x + u + 0.103, 0.921, 0.589, 0.046, ink, 7)
    text("AMIN", -0.634, 0.96, 0.621, 0.377, 0.11, green)
    box(1.853, 4.343, 0.365, 1.377, 1.038, 0.072, cream)
    plane(1.853, 4.172, 0.414, 1.33, 0.629, blue)
    text("TE KOOP", 1.853, 4.159, 0.427, 0.928, 0.151, white)


def foodbar(w, h):
    upper(w, h, "854b3d", 3, wood, wide=0.541)
    box(0, 1.699, 0.023, w, 4.027, 0.058, brick)
    display(-1.346, 5.194, 2.911, ink)
    door(1.946, 1.253, 2.931, ink)
    sash(3.393, 1.434, 1.128, 2.376, 1, 1, white)
    for x in (-2.391, -0.683):
        box(x, 1.372, 0.512, 0.073, 2.978, 0.074, ink)
    box(-0.712, 2.498, 0.515, 6.525, 0.064, 0.091, iron)
    box(-0.718, 3.291, 0.264, 6.724, 0.724, 0.512, "794438")
    text("FOODBAR", -1.544, 1.882, 0.543, 1.413, 0.169, cream)
    text("PASTA   WRAPS   CROQUES", -1.544, 1.614, 0.543, 1.475, 0.087, white)
    for x in row(4.679, 5):
        box(x - 1.287, 0.769, 0.228, 0.821, 0.092, 0.408, oak)
        box(x - 1.287, 0.371, 0.181, 0.074, 0.812, 0.14, iron)
        box(x - 1.525, 0.571, 0.377, 0.325, 0.425, 0.073, ink)


def mauro(w, h):
    upper(w, h, "aca991", 4, silver, base=3.045, floors=5, wide=0.623)
    for k in range(5):
        y = 3.112 + k * (h - 3.318) / 5
        box(0, y, 0.229, w, 0.369, 0.247, cream)
        for x in (-3.977, 4.102):
            box(x, y, 0.598, 2.502, 0.172, 1.292, stone)
            for s in sides:
                box(x + s * 1.151, y + 0.48, 0.695, 0.05, 0.875, 1.071, lead)
            for t in (0, 0.418, 0.842):
                box(x, y + 0.122 + t, 1.212, 2.332, 0.042, 0.044, iron)
            for dx in row(2.301, 13):
                box(x + dx, y + 0.559, 1.213, 0.024, 0.902, 0.033, iron)
    for x, span in ((-3.929, 2.899), (-1.218, 2.406), (1.403, 2.793)):
        display(x, span, 2.791, iron, True)
        plane(x, 1.026, 0.524, span - 0.076, 1.578, "888988")
        for s in sides:
            box(x + s * 0.561, 0.393, 0.249, 0.077, 0.746, 0.079, lead)
            box(x + s * 0.561, 0.681, 0.263, 0.529, 0.412, 0.243, wood)
    door(3.47, 1.229, 2.817, iron)
    display(4.719, 1.241, 2.797, lead)
    box(0, 2.956, 0.354, w, 0.567, 0.489, "c02933")
    box(0.315, 2.961, 0.609, 1.977, 0.553, 0.068, ink)
    text("MAURO'S", 0.315, 3.026, 0.656, 1.638, 0.166, cream)
    text("HAIRDRESSERS", 0.315, 2.837, 0.659, 0.929, 0.092, white)
    text("MAURO'S", 4.037, 2.958, 0.632, 1.793, 0.217, cream)


if __name__ == "__main__":
    builders = [
        apothecary,
        cafe,
        lambda w, h: arcade(w, h, 2),
        lambda w, h: arcade(w, h, 3),
        lambda w, h: arcade(w, h, 4),
        lambda w, h: cafe(w, h, True),
        market,
        drive,
        storefront,
        kebap,
        lambda w, h: neighbours(w, h, False),
        lambda w, h: neighbours(w, h, True),
        butcher,
        foodbar,
        mauro,
    ]
    for build, (_, _, a, b, u, d, grade, top) in zip(builders, plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("BrusselsBerlin")
