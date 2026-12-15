"""Both sides of the Vaartstraat crossing, August 2024. Run in Blender with --factory-startup."""

import json
import sys
from math import cos, pi, sin
from pathlib import Path
from random import Random

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, rod, turned, vertices
from diest_west import (
    arc,
    balusters,
    blade,
    case,
    chalk,
    cornice,
    disc,
    elevation,
    export,
    finish,
    gold,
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

plan = json.loads((here.parents[2] / "shared/diestJunction.json").read_text())
rng = Random(27)
navy, brass, bone, scarlet = "152443", "b68438", "f9efd6", "bf3024"
both = (-1, 1)


def shell(w, top, colour, base=3.95, brick=True, head=2.98, band=ink):
    with finish("Brick" if brick else "Frame"):
        box(0, (base + top) / 2, 0.023, w, top - base, 0.21, colour)
    box(0, (base - 0.46) / 2, -0.057, w, base + 0.46, 0.243, ink)
    box(0, (base + head) / 2, 0.245, w - 0.009, base - head, 0.554, band)
    cornice(w, top - 0.24)


def blind(x, w, col=iron):
    box(x, 1.446, 0.188, w, 3.376, 0.318, col)
    for u in row(w - 0.15, 2):
        plane(x + u, 1.43, 0.355, (w - 0.18) * 0.47, 2.52, ink)
        box(x + u, 1.27, 0.39, 0.027, 0.41, 0.035, brass)
    box(x, 2.87, 0.295, w, 0.07, 0.208, lead)


def fabric(pts, faces, c):
    add(pts, faces, c)
    add(pts, [face[::-1] for face in faces], c)


def canvas(x, w, depth, h, col):
    # Sloped fabric with a valance and folding arms, pitched away from the transom.
    for a in both:
        u = x + a * (w * 0.5 - 0.106)
        rod((u, h - 0.5, 0.44), (u, h - 0.043, depth), 0.029, iron)
        rod((u, h + 0.398, 0.44), (u, h - 0.043, depth), 0.027, iron)
    fabric(
        [(x + v * w / 2, h + y, d) for v in both for y, d in ((0.42, 0.414), (0, depth), (-0.183, depth))],
        [(0, 1, 4, 3), (1, 2, 5, 4)],
        col,
    )
    box(x, h - 0.179, depth, w, 0.026, 0.03, bone)


def palm(x):
    z = 3.55
    turned(x, 0, z, [(-0.23, 0.206), (0.445, 0.284), (0.506, 0.29), (0.506, 0.248), (0.446, 0.235)], iron, 10)
    rod((x, 0.4, z), (x, 1.094, z), 0.055, "88623e", 6)
    for j in range(13):
        a = j * 2.39
        pts = []
        for t, r, v in ((0, 0.002, 0), (0.38, 0.052, 0.25), (0.71, 0.061, 0.274), (1, 0.001, 0.04)):
            d = t * (0.418 + 0.056 * (j % 3))
            for s in both:
                pts.append(
                    (
                        x + d * cos(a) - s * r * sin(a),
                        0.83 + v + t * (j % 4) * 0.193,
                        z + d * sin(a) + s * r * cos(a),
                    )
                )
        fs = [(i, i + 1, i + 3, i + 2) for i in [0, 2, 4]]
        fabric(pts, fs, rng.choice(["3d6939", "659045", "638035", "446e42"]))


def terrace(x, d):
    y = -0.034 * (d - 0.72)
    turned(
        x,
        y,
        d,
        [(-0.08, 0.209), (0.06, 0.206), (0.11, 0.061), (0.68, 0.045), (0.686, 0.344), (0.74, 0.344)],
        iron,
        10,
    )
    turned(x, y, d, [(0.742, 0.34), (0.752, 0.341)], "cba06c", 12)
    turned(x, y + 0.75, d, [(0, 0.056), (0.086, 0.045), (0.092, 0.066)], bone, 8)
    for a in both:
        start = len(vertices)
        for side in both:
            for t in both:
                rod((side * 0.194, -0.08, t * 0.189), (side * 0.154, 0.424, t * 0.158), 0.019, iron, 5)
            rod((side * 0.154, 0.41, -0.162), (side * 0.18, 0.882, -0.231), 0.023, brass, 6)
        box(0, 0.433, 0, 0.371, 0.064, 0.369, "856039")
        for j in range(4):
            box(0, 0.636 + 0.067 * j, -0.196 - 0.009 * j, 0.356, 0.059, 0.041, ["473229", "c39861"][j % 2])
        move(start, x + 0.563 * a, y, d, -a * pi / 2 + rng.uniform(-0.29, 0.29))


def deauville(w, H):
    shell(w, H, "a45036", 4.174, True, 3.363, "7e3020")
    for x in row(w - 0.416, 7):
        for j, (y, h) in enumerate([(5.78, 2.089), (8.832, 1.969), (11.376, 1.345)]):
            sash(x, y, 1.243, h, 2, 1, "403734")
            box(x, y + h / 2 + 0.11, 0.207, 1.612, 0.164, 0.186, limestone)
            if j < 2:
                for a in both:
                    box(x + a * 0.797, y, 0.169, 0.086, h + 0.513, 0.113, "84402e")
    for y in (4.233, 7.239, 10.312):
        box(0, y, 0.19, w, 0.14, 0.23, limestone)
    box(-5.958, 3.781, 0.529, 3.348, 0.791, 0.046, "953f2b")
    blind(-5.96, 2.964, "494239")
    for x in (-6.657, -5.263):
        for y, h in ((0.63, 0.69), (1.887, 1.467)):
            box(x, y, 0.361, 1.114, h, 0.026, "484237")
            box(x, y, 0.378, 1.037, h - 0.097, 0.011, "26211c")
    box(-4.312, 1.424, 0.562, 0.171, 0.312, 0.061, brass)
    for h in row(0.204, 4):
        plane(-4.312, 1.424 + h, 0.596, 0.125, 0.027, silver)

    text("2C", -5.95, 2.89, 0.412, 0.194, 0.133)
    for x in (-7.505, -4.311, 7.545):
        box(x, 1.811, 0.254, 0.281, 4.522, 0.577, sand)
    for i, x in enumerate((-2.224, 1.636, 5.496)):
        case(x, 3.827, i == 1, ink, 3.375, True)
        if i != 1:
            with finish("Counter"):
                plane(x, 1.71, 0.075, 3.76, 3.332, "432c1d")
                for a in row(3.43, 4):
                    plane(x + a, 1.72, 0.083, 0.696, 2.591, "241a16")
                    for y in (0.63, 0.836, 1.17):
                        plane(x + a, y, 0.091, 0.694, 0.029, "975e2b")
                    disc(x + a, 2.168, 0.109, 0.096, "ffcd6b")
                    plane(x + a, 2.57, 0.108, 0.015, 0.643, "cd8b47")
        arc(x, 2.322, 0.539, 1.793, 0.76, 0.045, brass)
        for a in both:
            box(x + a * 1.795, 1.157, 0.517, 0.049, 2.33, 0.047, brass)
        box(x, 2.339, 0.534, 3.586, 0.047, 0.032, brass)
    for x in (-3.937, -0.268, 3.542, 7.273):
        box(x, 1.519, 0.561, 0.127, 3.027, 0.149, ink)
        box(x, 2.163, 0.667, 0.192, 0.455, 0.154, brass)
        with finish("Counter"):
            plane(x, 2.163, 0.75, 0.112, 0.368, "ffde99")
    for x in (-2.066, 5.302):
        text("STELLA ARTOIS", x, 3.807, 0.541, 1.887, 0.212, "ebbb65")
    text("Brasserie Deauville", 1.635, 3.807, 0.541, 4.481, 0.393, "ffcf72")
    canvas(1.633, 11.632, 2.971, 2.812, "e44125")
    for x in row(11.57, 5):
        text("STELLA ARTOIS", x + 1.633, 2.727, 2.982, 1.132, 0.109)
    for x in plan["tables"]:
        for d in plan["aisles"]:
            terrace(x, d)
    for x in plan["palms"]:
        palm(x)
    box(0.019, 1.42, 0.611, 0.509, 0.71, 0.065, brass)
    plane(0.019, 1.42, 0.651, 0.463, 0.664, bone)
    text("MENU", 0.019, 1.675, 0.665, 0.266, 0.063, ink)
    for a in row(0.398, 9):
        plane(0.019, 1.363 + a, 0.667, 0.307, 0.014, "4c291e")


def vacant(w, H):
    shell(w, H, "854333", 3.73, True, 3.345, lead)
    for j in range(3):
        y = 5.417 + 3.285 * j
        sash(0, y, w - 0.792, 1.959, 4)
        box(0, y + 1.19, 0.184, w, 0.23, 0.244, limestone)
    for a in both:
        box(a * (w / 2 - 0.133), 1.656, 0.183, 0.264, 4.084, 0.618, sand)
        box(a * (w / 2 - 0.103), 8.804, 0.157, 0.203, 10.212, 0.126, limestone)
    box(0, 4.173, 0.429, w, 0.137, 0.818, sand)
    railing(0, 4.238, w - 0.201, 0.742)
    blade(-1.29, 5.66, 1.178, 0.742, scarlet, "TE HUUR")
    case(-1.068, 2.31, False, iron, 3.355)
    case(0.757, 1.315, True, iron, 3.355)
    blind(1.843, 0.803)
    for x, y, d in [(-1.062, 1.52, 0.509), (-1.285, 4.81, 0.779)]:
        box(x, y, d - 0.007, 1.442, 0.766, 0.014, chalk)
        plane(x, y + 0.106, d + 0.008, 1.366, 0.417, scarlet)
        text("TE HUUR", x, y + 0.106, d + 0.015, 1.112, 0.244)
        text("HANDELSPAND", x, y - 0.224, d + 0.018, 0.878, 0.109, iron)


def shirt(x, y, z, c):
    # The shoulders taper into a V-neck. The small placket sits above the folded stock.
    loft(
        [
            (x, y + h, z, w, d)
            for h, w, d in ((0, 0.208, 0.088), (0.322, 0.184, 0.078), (0.575, 0.248, 0.111), (0.654, 0.109, 0.086))
        ],
        c,
        8,
    )
    for a in both:
        box(x + a * 0.257, y + 0.413, z, 0.142, 0.361, 0.129, c, a * 0.41)
        box(x + a * 0.057, y + 0.608, z + 0.095, 0.098, 0.124, 0.027, bone, -a * 0.576)
    plane(x, y + 0.286, z + 0.117, 0.016, 0.536, bone)
    for k in range(4):
        disc(x, y + 0.152 + 0.109 * k, z + 0.119, 0.011, lead, 6)


def mavico(w, H):
    shell(w, H, "343335", 3.83, False, 3.301, "292827")
    sash(0, 5.616, w - 0.413, 3.141, 6, 0, iron)
    box(0, 7.421, 0.19, w, 0.767, 0.498, limestone)
    for u in row(w - 0.666, 4):
        for a in both:
            box(u + a * 0.113, 7.757, 0.394, 0.156, 0.651, 0.634, chalk)
    case(0, 1.926, True, ink, 3.301, True)
    for a in both:
        x = a * 2.404
        case(x, 2.846, False, iron, 3.301)
        with finish("Counter"):
            plane(x, 1.582, 0.073, 2.766, 3.116, "594437")
        box(x, 0.818, 0.306, 2.502, 0.076, 0.324, limestone)
        for u in row(2.338, 2):
            box(x + u, 0.426, 0.303, 0.066, 0.799, 0.068, sand)
            arc(x + u, 1.715, 0.221, 0.502, 0.521, 0.02, brass)
            for s in both:
                box(x + u + 0.502 * s, 1.317, 0.221, 0.022, 0.81, 0.019, brass)
            if a < 0:
                for k in range(3):
                    v = x + u + (k - 1) * 0.264
                    loft(
                        [
                            (v, 0.872, 0.292, 0.116, 0.061),
                            (v, 1.265, 0.292, 0.134, 0.072),
                            (v, 1.326, 0.292, 0.066, 0.058),
                        ],
                        "ebd8b7",
                        8,
                    )
                    for s in both:
                        rod((v + s * 0.098, 1.268, 0.376), (v, 1.049, 0.379), 0.011, brass, 5)
                    disc(v, 1.044, 0.389, 0.036, gold)
            else:
                shirt(x + u, 1.273, 0.22, bone if u < 0 else "ac8471")
                box(x + u, 1.028, 0.304, 0.373, 0.296, 0.14, "b67740")
                arc(x + u, 1.15, 0.356, 0.118, 0.112, 0.014, brass)
    text("MAVICO", 1.519, 1.486, 0.52, 0.925, 0.218)
    text("concept store", 1.519, 1.292, 0.52, 0.924, 0.103)
    text("MAVICO", 0, 3.56, 0.548, 2.16, 0.245, "a69a82")


def products(x, w, cosmetics=False):
    colours = (
        ["b65f51", "e4aa59", "a26382", "b1ba59", "dad0b9"]
        if cosmetics
        else ["988658", "7c9a4f", "eca94a", "c5bebe"]
    )
    with finish("Counter"):
        plane(x, 1.58, 0.075, w - 0.059, 2.875, "433729")
    for j in range(4):
        y = 0.398 + 0.441 * j
        box(x, y, 0.231, w - 0.213, 0.068, 0.302, "ab875a")
        for i, u in enumerate(row(w - 0.319, max(2, round(w / 0.236)))):
            h = 0.163 + 0.032 * ((j + i // 3) % 4)
            col = colours[(i // 3 + j) % len(colours)]
            box(x + u, y + 0.04 + h / 2, 0.247, 0.155, h, 0.121, col)
            plane(x + u, y + 0.047 + h / 2, 0.316, 0.123, 0.062, chalk)
            if cosmetics or j == 0:
                box(x + u, y + h + 0.064, 0.247, 0.086, 0.051, 0.08, iron if cosmetics else chalk)


def health(w, H):
    shell(w, H, "d1b88f", 4.174, False, 3.073, "1e2224")
    # A continuous fascia conceals two distinct party walls and heights.
    for j in range(3):
        y = 5.647 + 2.886 * j
        for u in row(3.964, 3):
            sash(u - 2.04, y, 0.883, 1.81, 2, 0, chalk)
        box(-2.04, y + 1.123, 0.192, 4.338, 0.193, 0.263, chalk)
        if j < 2:
            box(-2.04, y - 1.11, 0.417, 4.153, 0.146, 0.735, sand)
            railing(-2.04, y - 1.05, 4.085, 0.754)
    with finish("Brick"):
        box(2.17, 10.884, 0.123, 4.079, 13.43, 0.141, "784336")
    for j in range(3):
        y = 6.112 + 3.978 * j
        sash(2.17, y, 3.281, 2.269, 4, 0, chalk, 0.246)
        box(2.17, y + 1.274, 0.239, 4.086, 0.199, 0.284, limestone)
    box(2.17, 17.465, 0.231, 4.079, 0.314, 0.411, chalk)
    railing(2.17, 5.021, 3.421, 0.459)
    rod((-3.87, 4.369, 0.441), (-3.87, 12.803, 1.45), 0.039, lead)
    blind(-3.689, 1.025)
    case(-1.322, 3.695, False, iron, 3.074)
    products(-1.322, 3.695)
    case(1.761, 2.446, True, iron, 3.074, True)
    case(3.603, 1.199, False, iron, 3.074)
    products(3.603, 1.19)
    text("Holland", -0.931, 3.593, 0.534, 2.228, 0.456)
    text("&", 0.533, 3.593, 0.534, 0.498, 0.501, "a6ce44")
    text("Barrett", 2.064, 3.593, 0.534, 2.213, 0.456)
    blade(-2.918, 3.643, 0.807, 0.843, "769739", "H&B")


def stijlhuis(w, H):
    shell(w, H, "a35532", 3.621, True, 2.793, ink)
    for j in range(3):
        y = 4.703 + 2.131 * j
        sash(0, y, w - 0.625, 1.287, 4, 0, iron)
        box(0, y + 0.804, 0.162, w, 0.16, 0.17, limestone)
    for h in (2.86, 3.56):
        plane(0, h, 0.532, w - 0.15, 0.032, chalk)
    text("STIJLHUIS", 0.118, 3.185, 0.53, 2.886, 0.42)
    case(-1.875, 0.915, False, ink, 2.789)
    case(-0.637, 1.532, True, ink, 2.789, True)
    case(1.253, 2.196, False, ink, 2.789)
    for x, span in [(-1.875, 0.895), (1.256, 2.196)]:
        with finish("Counter"):
            plane(x, 1.388, 0.075, span - 0.04, 2.731, "665343")
        for k in range(3):
            y = 0.286 + 0.561 * k
            box(x, y, 0.246, span - 0.168, 0.065, 0.37, limestone)
            for i, u in enumerate(row(span - 0.284, round(span / 0.294))):
                col = rng.choice([chalk, "7c9195", "dbae72", "878341", "bb7267"])
                box(x + u, y + 0.216, 0.218, 0.193, 0.348, 0.066, col, 0.065 * (i % 3 - 1))
                plane(x + u, y + 0.232, 0.272, 0.118, 0.053, bone)
    text("PAPIER", 1.244, 2.083, 0.095, 1.013, 0.191)


def formen(w, H):
    shell(w, H, "943928", 3.813, True, 2.932, navy)
    for j in range(2):
        y = 5.701 + 3.251 * j
        for x in row(w - 0.431, 3):
            sash(x, y, 1.286, 2.406 if not j else 2.163, 2, 1, iron)
            for a in both:
                box(x + a * 0.762, y, 0.228, 0.113, 2.624, 0.169, limestone)
            box(x, y + 1.317, 0.255, 1.737, 0.21, 0.206, limestone)
            if x:
                balusters(x, y - 1.125, 1.39)
        box(0, y + 1.546, 0.167, w, 0.165, 0.369, sand)
    for j in range(3):
        box(0, 4.023 + 0.119 * j, 0.53, 2.444 + 0.271 * j, 0.123, 0.684 + 0.205 * j, limestone)
    balusters(0, 4.367, 2.8, 1.005)
    for a in both:
        box(a * 1.419, 4.653, 0.611, 0.131, 0.626, 0.894, sand)
        box(a * 1.463, 4.686, 1.025, 0.196, 0.831, 0.177, limestone)
    box(0, 12.078, 0.164, w, H - 10.62, 0.079, "504848")
    sash(0, 11.771, 1.539, 1.616, 2, 1)
    arc(0, 12.383, 0.317, 0.887, 0.718, 0.173, limestone)
    rod((-2.803, 6.293, 0.349), (-2.803, 8.107, 1.98), 0.029, iron)
    fabric(
        [(-2.81, y, d) for y, d in ((7.087, 1.06), (8.064, 1.921), (6.453, 1.943), (5.763, 1.066))],
        [(0, 1, 2, 3)],
        navy,
    )
    case(0, 1.764, True, navy, 2.926, True)
    for a in both:
        x = 1.992 * a
        case(x, 2.175, False, navy, 2.926)
        canvas(x, 2.18, 1.694, 2.605, navy)
        text("FORMEN", x, 2.514, 1.704, 0.678, 0.086)
        with finish("Counter"):
            plane(x, 1.406, 0.076, 2.112, 2.84, "705549")
        for i, u in enumerate(row(1.896, 3)):
            box(x + u, 0.497, 0.246, 0.524, 0.574, 0.321, "775338")
            shirt(x + u, 1.181, 0.239, [chalk, navy, "d69b93"][i])
            for j in range(4):
                box(x + u, 0.822 + 0.069 * j, 0.255, 0.431, 0.066, 0.288, [navy, limestone, "837567", "466079"][j])
    text("FORMEN", 0.194, 3.363, 0.549, 2.411, 0.368)
    # Gold horse head on the navy fascia.
    add(
        [
            (-1.425 + u, 3.323 + y, 0.54)
            for u, y in [
                (-0.238, 0.01),
                (-0.116, 0.143),
                (-0.104, 0.263),
                (0.011, 0.184),
                (0.144, 0.163),
                (0.24, -0.194),
                (-0.115, -0.194),
                (0.015, 0.006),
                (-0.196, -0.077),
            ]
        ],
        [(0, 1, 2, 3, 4, 5, 6, 7, 8)[::-1]],
        "e3c18c",
    )


def mitre(x, w, H, col, band, head, base):
    # Return the projecting frames around convex corners. Cover the triangular
    # gaps between successive panes without putting a seam down their faces.
    box(x, (head - 0.46) / 2, 0.256, w, head + 0.46, 0.585, iron)
    box(x, (head + base) / 2, 0.258, w + 0.012, base - head, 0.541, band)
    box(x, (base + H) / 2, 0.07, w * 0.612, H - base, 0.192, col)


def rocher(i, w, H, grade):
    # Maintain a common absolute lintel over the climb up Vanderkelenstraat.
    head, base = 28.863 - grade, 29.746 - grade
    green = "729430"
    shell(w, H, "cabb9e", base, False, head, green)
    if i < 9:
        mitre(w / 2, 0.371, H, "cabb9e", green, head, base)
    if i > 6:
        mitre(-w / 2, 0.383, H, "cabb9e", green, head, base)
    for j in range(3):
        y = 31.728 + 3.688 * j - grade
        if i == 9:
            sash(-0.331, y, 3.979, 2.114, 3)
            with finish("Brick"):
                box(2.419, y, 0.175, 0.818, 3.694, 0.127, "995641")
            sash(2.419, y, 0.454, 1.86, 1, 0, chalk, 0.279)
        elif i == 6:
            for x in row(w - 0.446, 3):
                sash(x, y, 2.594, 2.112, 3)
        else:
            sash(0, y, w - 0.332, 2.045, 1)
        box(0, y + 1.49, 0.129, w + 0.098, 0.195, 0.264, limestone)
    if i == 6:
        case(1.57, 2.309, True, iron, head, True)
        sections = [(-3.825, 2.34), (-1.131, 3.029), (3.778, 2.037)]
    elif i == 9:
        sections = [(u, w / 2 - 0.022) for u in row(w, 2)]
    else:
        sections = [(0, w - 0.017)]
    for x, span in sections:
        case(x, span, False, iron, head)
        if i in (6, 9):
            products(x, span, True)
        else:
            box(x, 0.49, 0.242, w - 0.273, 0.557, 0.303, "9aa257")
            turned(x, 0.772, 0.269, [(0, 0.163), (0.452, 0.16), (0.499, 0.086), (0.589, 0.089)], chalk, 10)
            plane(x, 1.01, 0.437, 0.159, 0.124, green)
    if i in (6, 9):
        x = 1.361 if i == 6 else -0.073
        text("YVES ROCHER", x, 29.321 - grade, 0.542, 3.358, 0.367)
        disc(x - 2.062, 29.321 - grade, 0.543, 0.26, "456322")
        arc(x - 2.061, 29.213 - grade, 0.549, 0.131, 0.201, 0.032, chalk)


def cookware(x, w):
    with finish("Counter"):
        plane(x, 1.44, 0.076, w - 0.043, 2.77, "5e4637")
    for j in range(3):
        h = 0.472 + 0.584 * j
        box(x, h, 0.277, w - 0.146, 0.074, 0.354, "b98457")
        for i, u in enumerate(row(w - 0.348, round(w / 0.454))):
            col = rng.choice([silver, bone, "b43c28", "c87235", "b3c9c4"])
            a = x + u
            if (i + j) % 3 == 0:
                disc(a, h + 0.235, 0.192, 0.191, bone)
                disc(a, h + 0.235, 0.203, 0.151, col)
                disc(a, h + 0.235, 0.207, 0.142, bone)
                for k in range(3):
                    box(a, h + 0.05 + 0.035 * k, 0.356, 0.249, 0.029, 0.168, bone)
            elif (i + j) % 3 == 1:
                turned(
                    a,
                    h,
                    0.293,
                    [(0.039, 0.111), (0.062, 0.146), (0.221, 0.144), (0.243, 0.15), (0.284, 0.035)],
                    col,
                    8,
                )
                box(a, h + 0.3, 0.293, 0.074, 0.045, 0.089, ink)
                box(a, h + 0.19, 0.287, 0.399, 0.046, 0.048, iron)
            else:
                turned(a, h, 0.286, [(0.038, 0.079), (0.197, 0.131), (0.312, 0.039), (0.446, 0.05)], col, 9)


def cook(i, w, H, grade):
    head, base = 28.619 - grade, 29.514 - grade
    shell(w, H, "b69772", base, True, head, ink)
    if i != 10:
        mitre(-w / 2, 0.447, H, limestone, ink, head, base)
    if i != 12:
        mitre(w / 2, 0.425, H, limestone, ink, head, base)
    for j in range(4):
        y = 31.013 - grade + j * 2.868
        for u in row(w - 0.321, [4, 1, 5][i - 10]):
            sash(u, y, 1.623 if i == 10 else 1.819, 1.732, 2, 0, chalk)
        box(0, y + 1.316, 0.165, w + 0.032, 0.163, 0.244, limestone)
    if i != 12:
        n = 3 if i == 10 else 1
        for x in row(w, n):
            case(x, w / n, False, iron, head)
            cookware(x, w / n)
        if i == 11:
            for a in both:
                box(a * 1.262, (head - 0.46) / 2, 0.49, 0.092, head + 0.46, 0.215, silver)
        return
    for j in range(3):
        h = 30.012 - grade + j * 2.868
        box(3.621, h, 0.621, 5.193, 0.148, 1.073, limestone)
        for k in range(4):
            y = h + 0.213 + k * 0.203
            box(3.621, y, 1.132, 4.421, 0.048, 0.045, bone)
            for a in both:
                for l in range(4):
                    p, q = [t * pi / 8 for t in (l, l + 1)]
                    rod(
                        (3.621 + a * (2.211 + 0.382 * sin(p)), y, 0.75 + 0.382 * cos(p)),
                        (3.621 + a * (2.211 + 0.382 * sin(q)), y, 0.75 + 0.382 * cos(q)),
                        0.022,
                        bone,
                        5,
                    )
                box(3.621 + a * 2.593, y, 0.494, 0.048, 0.046, 0.512, bone)
        for u in row(4.745, 9):
            box(3.621 + u, h + 0.423, 1.132, 0.028, 0.798, 0.033, limestone)
    box(-1.812, 8.489, 0.436, 4.21, 6.818, 0.096, "77757b")
    for x in (-3.848, 0.224):
        box(x, 8.489, 0.486, 0.044, 6.796, 0.043, limestone)
    for y in (5.136, 11.842):
        box(-1.812, y, 0.489, 4.21, 0.06, 0.044, limestone)
    for label, y, wid, ht in [
        ("Studiôme.", 10.751, 3.273, 0.649),
        ("FOR RENT", 8.875, 3.421, 0.592),
        ("STUDENT ROOMS", 7.816, 3.386, 0.357),
        ("& STUDIOS", 7.185, 2.618, 0.366),
    ]:
        text(label, -1.812, y, 0.507, wid, ht)
    for x in (-4.906, -1.993, 0.92):
        case(x, 2.913, False, iron, head)
        cookware(x, 2.913)
    case(3.388, 1.999, True, iron, head, True)
    case(5.413, 2.013, False, iron, head)
    for u in row(1.924, 16):
        box(5.39 + u, 1.438, 0.521, 0.063, 3.172, 0.153, "c2a079")
    box(3.68, (base + head) / 2, 0.552, 5.376, base - head - 0.038, 0.14, chalk)
    for label, x, wid, col in [
        ("Cook", 2.442, 1.452, ink),
        ("&", 3.583, 0.593, "df6727"),
        ("Serve", 4.826, 1.697, ink),
    ]:
        text(label, x, 3.32, 0.633, wid, 0.481, col)
    blade(0.53, 3.348, 0.727, 0.797, ink, "&", "f7792e")


if __name__ == "__main__":
    for i, (_, _, a, b, u, d, grade, eave) in enumerate(plan["fronts"]):
        with elevation(plan, (a, b), (u, d), grade) as w:
            H = eave - grade
            if i < 6:
                [deauville, vacant, mavico, health, stijlhuis, formen][i](w, H)
            elif i < 10:
                rocher(i, w, H, grade)
            else:
                cook(i, w, H, grade)
    export("DiestJunction")
