"""INNO to the Veritas pair, August–September 2024. The INNO entrance and
fitting suite stay in winkelstraten.py. Metres relative to (319, -63).
"""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, oval, rod, sign, turned, vertices
from diest_east import brow, cherry, motif, number, pier
from diest_fashion import (
    arch_head,
    bone,
    cream,
    display,
    door,
    dormer,
    extend_roof,
    navy,
    slate,
    stone,
    window,
    window_model,
)
from diest_junction import canvas, fabric, mitre, shell, shirt, terrace
from diest_west import (
    arc,
    balusters,
    blade,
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

plan = json.loads((here.parents[2] / "shared/diestArcade.json").read_text())
sides = (-1, 1)
olive, lime, wood, bronze = "838840", "bdd22b", "a16c49", "ce9f55"


def round_top(x, y, w, h, frame):
    sash(x, y, w, h, 2, 0, frame)
    for r, c, z in [(w / 2 + 0.065, frame, 0.222), (w / 2 - 0.022, window, 0.233)]:
        disc(x, y + h / 2, z, r, c, 22)
    # A semicircular fanlight above the transom.
    plane(x, y + h / 2, 0.287, w + 0.142, 0.081, frame)
    for k in (-1, 0, 1):
        a = k * 0.735
        rod((x, y + h / 2, 0.249), (x + w * 0.48 * sin(a), y + h / 2 + w * 0.48 * cos(a), 0.249), 0.022, frame, 5)
    brow(x, y + h / 2, w + 0.124, w / 2 + 0.063)


def memling(w, H):
    # The gable stops before the private black door on the right.
    x = -1.047
    span = w + 2 * x
    brick = "82412c"
    box(0, 1.79, -0.025, w, 4.52, 0.184, bone)
    box(0, 3.575, 0.289, w, 1.066, 0.495, bone)
    box(0, 4.093, 0.261, w, 0.095, 0.646, lead)
    with finish("Brick"):
        box(x, 5.808, 0.048, span, 3.478, 0.197, brick)
        for j in range(6):
            width = span - 0.634 - 1.177 * j
            box(x, 7.914 + j * 0.79, -0.245, width, 0.801, 0.82, brick)
            box(x, 8.29 + j * 0.79, -0.239, width + 0.111, 0.108, 0.976, limestone)
    box(x, 7.325, -2.61, span, 0.53, 5.22, slate)
    for y in (4.38, 4.738, 6.724, 7.284):
        box(x, y, 0.173, span, 0.144, 0.069, limestone)
    for a in sides:
        for i in range(10):
            box(
                x + a * (span / 2 - 0.173), 4.362 + i * 0.319, 0.176, 0.328 if i % 2 else 0.249, 0.289, 0.076, cream
            )
        sash(x + a * 2.08, 8.475, 0.804, 1.55, 2, 1, cream, 0.229)
    for xx in row(span - 0.615, 3):
        sash(x + xx, 5.738, 1.63, 1.898, 3, 2, bone, 0.248)
        box(x + xx, 6.834, 0.244, 1.878, 0.251, 0.21, cream)
    round_top(x, 8.623, 1.292, 1.66, cream)
    disc(x, 10.719, 0.23, 0.382, cream)
    disc(x, 10.719, 0.235, 0.293, window)
    plane(x, 10.719, 0.25, 0.043, 0.584, cream)
    for a in sides:
        u = x + a * 2.343
        display(u, 2.127, 3.053, bone)
        box(u, 0.346, 0.34, 2.179, 0.759, 0.446, lead)
        box(u, 2.421, 0.502, 2.09, 0.104, 0.09, bone)
        for off in (-0.545, 0, 0.545):
            box(u + off, 2.727, 0.508, 0.054, 0.566, 0.074, cream)
        with finish("Counter"):
            for j in range(5):
                v = u - 0.71 + j * 0.354
                turned(
                    v,
                    0.84,
                    0.326,
                    [(0, 0.069), (0.227, 0.068), (0.272, 0.035), (0.347, 0.035)],
                    "686038" if j % 2 else bronze,
                    7,
                )
                plane(v, 0.976, 0.395, 0.097, 0.122, cream)
        for v in (x + a * 1.04, x + a * 3.721):
            pier(v, 0.503, 3.141, bone)
        plane(x + a * 1.04, 1.562, 0.572, 0.424, 0.74, ink)
        for j in range(8):
            plane(x + a * 1.04, 1.813 - j * 0.069, 0.581, 0.287 - 0.03 * (j % 3), 0.015, bone)
        for j in range(6):
            box(x + a * 0.762, 0.212 + j * 0.442, 0.369, 0.239, 0.429, 0.484, stone)
    door(x, 1.371, 2.648, lead)
    for j in range(3):
        box(x, 2.581 + 0.104 * j, 0.368, 1.819 - 0.156 * j, 0.109, 0.491, stone)
    for r, d, c in ((0.364, 0.615, slate), (0.31, 0.625, stone), (0.237, 0.632, lead)):
        disc(x, 2.998, d, r, c, 20)
    rod((x - span / 2 + 0.077, 3.185, 0.68), (x + span / 2 - 0.077, 3.185, 0.68), 0.113, ink)
    for j in sides:
        text("OMER.", x + j * 2.636, 3.195, 0.799, 0.838, 0.132, bone)
    start = len(vertices)
    sign("TAVERNE  MEMLING", x, 3.635, 0.559, 5.462, 0.337, ink)
    for k in range(start, len(vertices)):
        a, b, h = vertices[k]
        vertices[k] = (a + 0.235 * (h - 3.635), b, h)
    text("STELLA ARTOIS", x, 3.929, 0.563, 1.606, 0.119, cherry)
    for u, b in [(3.228, 0.381), (4.895, 0.367)]:
        pier(u, b, 3.124, bone)
    box(4.057, 1.381, 0.238, 1.311, 3.322, 0.239, ink)
    box(4.422, 1.194, 0.392, 0.052, 0.39, 0.061, bronze)
    number(3.233, 38)
    for d in plan["aisles"]:
        for u in plan["tables"]:
            terrace(u, d)


def jules(w, H):
    shell(w, H, bone, 4.206, True, 3.096, "272732")
    extend_roof(w, H, 7.482, 5.683, bone)
    for x in row(w - 0.59, 3):
        sash(x, 9.824, 2.591, 1.785, 3, 0, bone)
    sash(0.876, 6.203, 5.532, 2.74, 4, 0, bone)
    box(0.876, 4.706, 0.549, 6.183, 0.232, 1.326, iron)
    for x in row(6, 33):
        rod((0.876 + x, 4.778, 1.141), (0.876 + x, 5.741, 1.141), 0.022, silver, 5)
    for y in (4.937, 5.739):
        box(0.876, y, 1.144, 6.082, 0.041, 0.046, silver)
    for s in sides:
        box(0.876 + s * 3, 5.739, 0.647, 0.044, 0.043, 1.003, silver)
    for u in row(w - 0.08, 84):
        full = abs(u) > 4.485
        box(u, 1.999 if full else 3.654, 0.567, 0.054, 4.431 if full else 1.091, 0.108, iron)
    display(-2.919, 3.17, 3.126, ink, True)
    door(1.59, 3.623, 3.126)
    for a in sides:
        u = 1.59 + a * 2.337
        display(u, 1.072, 3.126, ink, True)
        shirt(u, 1.524, 0.272, cream if a < 0 else "48888b")
        for j in range(4):
            box(u, 0.487 + 0.127 * j, 0.31, 0.752, 0.119, 0.253, [cream, navy, stone, wood][j])
    box(1.59, 0.085, 0.381, 3.01, 0.021, 0.44, ink)
    for i, c in enumerate(["357272", bone, navy]):
        window_model(-4.002 + 0.906 * i, 0.29, c, [sand, navy, cream][i], i == 2)
    plane(-1.965, 2.32, 0.473, 0.878, 1.132, cherry)
    for j, t in enumerate(("MINI", "PRIJZEN")):
        text(t, -1.965, 2.476 - 0.285 * j, 0.486, 0.495 + 0.258 * j, 0.211)
    text("J U L E S", 1.568, 3.671, 0.636, 2.914, 0.446, bone)
    blade(-4.453, 3.638, 0.562, 1.821, "173b36", "JULES", bone, True)


def satchel(x, y, c, pack=False, depth=0.279):
    h = 0.433 if pack else 0.302
    loft(
        [(x, y + a * h, depth, r, 0.114) for a, r in [(0, 0.154), (0.116, 0.219), (0.798, 0.19), (1, 0.123)]], c, 8
    )
    for t in (0, 1):
        arc(x, y + h - 0.024, depth + 0.024 + t * 0.048, 0.112, 0.129, 0.024, c)
    box(x, y + h * 0.519, depth + 0.115, 0.33, h * 0.366, 0.019, wood if pack else c)
    box(x, y + h * 0.68, depth + 0.135, 0.061, 0.042, 0.016, bronze)


def bag_case(x, w, h, track):
    display(x, w, h, lead, True)
    swatches = ("875832", "284346", "ae8972", "b74325", "28232a", "b28a38", "415368")
    for j in range(3):
        y = 0.312 + 0.748 * j
        box(x, y, 0.278, w - 0.086, 0.043, 0.381, lead)
        for k, t in enumerate(row(w - 0.238, round(w / 0.766))):
            satchel(x + t, y + 0.022, swatches[(k + track + 3 * j) % 7], (j + k) % 3 == 0)
    canvas(x, w + 0.08, 1.754, h - 0.282, "556476")


def kamina(i, w, H, grade):
    # The band is level even as Vital Decosterstraat drops towards the canal.
    base, head = 30.61 - grade, 29.551 - grade
    brick = "984a38" if i != 2 else "847368"
    band = "515257"
    shell(w, H, brick, base, i != 2, head, band)
    if i == 2:
        # Rendered annex with just one upper floor. Set the top part back
        # visually under a dark coping at the edge of the survey block.
        sash(0, 6.807, w - 1.771, 2.528, 5, 0, lead)
        box(0, 8.52, 0.23, w, 0.139, 0.419, stone)
        box(0, (8.62 + H) / 2, 0.197, w, H - 8.62, 0.16, slate)
        for u in row(w, 20):
            box(u, (8.62 + H) / 2, 0.278, 0.047, H - 8.62, 0.046, lead)
    else:
        if i != 4:
            extend_roof(w, H, 37.46 - grade, 3.54, brick)
        else:
            box(0, H - 1.434, -1.421, w, 2.864, 2.982, brick)
            box(0, H - 0.033, -1.421, w + 0.057, 0.083, 2.97, slate)
        for h in (30.875, 31.349, 34.63, 35.516, 38.165, 39.682):
            box(0, h - grade, 0.145, w + 0.039, 0.122, 0.061, cream)
        for u in row(w - 0.299, 1 if i == 4 else 2):
            width = 1.579 if i == 4 else 1.438
            sash(u, 32.927 - grade, width, 2.654, 2, 0, bone)
            box(u, 34.436 - grade, 0.241, width + 0.324, 0.279, 0.212, limestone)
            motif(u, 34.434 - grade, 0.37, 0.904)
            round_top(u, 36.891 - grade, width, 2.152, bone)
        if i == 4:
            crest(0, H - 0.181, w + 0.211, brick)
            for y, width, d in [(31.48 - grade, w + 0.09, 1.184), (35.774 - grade, w - 0.474, 0.784)]:
                box(0, y, 0.5 * d, width, 0.194, d + 0.265, limestone)
                railing(0, y + 0.144, width, d)
                for a in sides:
                    rod((a * width * 0.47, y + 0.8, d), (a * width * 0.47, y + 0.8, 0.206), 0.022, ink)
                    rod(
                        (a * width * 0.385, y - 0.55, 0.153),
                        (a * width * 0.385, y - 0.084, d * 0.761),
                        0.069,
                        stone,
                    )
    if i == 4:
        door(0, w - 0.455, head, iron)
        text("KAMINA", 0, (base + head) / 2, 0.546, w - 0.403, 0.369, bone)
        for a in sides:
            mitre(a * w / 2, 0.567, H, brick, band, head, base)
    else:
        count = 1 if i == 5 else 2
        for j, u in enumerate(row(w - 0.206, count)):
            span = (w - 0.206) / count - 0.302
            bag_case(u, span, head, i + j)
            if i != 2:
                arc(u, base + 0.029, 0.224, span / 2, 0.644, 0.122, limestone)
                motif(u, base + 0.702, 0.259, 0.94)
        for j in range(count + 1):
            pier((w - 0.206) * (j / count - 0.5), 0.251, head, band)


def state(w, H):
    shell(w, H, "d5af74", 4.157, True, 3.682, cream)
    for x in row(w - 0.219, 3):
        for j, h in enumerate((6.839, 11.284)):
            height = 3.155 if j == 0 else 2.746
            sash(x, h, 1.298, height, 2, 1, bone)
            brow(x, h + height / 2 + 0.102, 1.459, 0.254)
            for s in sides:
                box(x + s * 0.763, h, 0.207, 0.142, height + 0.227, 0.145, limestone)
        dormer(x, H - 0.138, 1.233)
    for h in (4.856, 8.953, 13.553, H - 0.443):
        box(0, h, 0.218, w, 0.184, 0.324, limestone)
    for a in sides:
        pier(a * (w / 2 - 0.157), 0.314, 3.713, cream)
    display(-0.923, 3.246, 3.694, ink, True)
    door(1.63, 1.873, 3.691)
    for t, c in enumerate((navy, "c49872", "83a2bf")):
        window_model(-1.972 + t * 0.949, 0.337, c, cream if t == 0 else navy, True)
    box(-0.923, 0.257, 0.293, 3.099, 0.185, 0.366, wood)
    for u in row(1.72, 8):
        box(1.63 + u, 0.096, 0.337, 0.207, 0.038, 0.434, wood)
    text("State of Art", -0.923, 2.658, 0.52, 2.542, 0.372, bone)
    for t in (0, 1, 2):
        disc(-1.034 + t * 0.111, 3.094 + 0.062 * (t == 1), 0.533, 0.09, bone)
    blade(-2.506, 3.287, 1.162, 0.727, ink, "State of Art", bone)


def balcony(y):
    # Curved iron rail on Veritas's first floor.
    prev = None
    for j in range(19):
        t = j * pi / 18
        x = 1.094 * cos(t)
        z = 0.161 + 0.803 * sin(t)
        rod((x, y, z), (x, y + 0.946, z), 0.023, ink, 6)
        if prev:
            u, d = prev
            for h in (0, 0.156, 0.892, 0.954):
                rod((u, y + h, d), (x, y + h, z), 0.027, ink, 6)
            add(
                [(0, y, 0.147), (x, y, z), (u, y, d), (0, y - 0.126, 0.147), (x, y - 0.126, z), (u, y - 0.126, d)],
                [(0, 1, 2), (5, 4, 3), (1, 4, 5, 2)],
                limestone,
            )
            if j % 2:
                rod((x, y + 0.716, z), (u, y + 0.19, d), 0.017, iron, 5)
        prev = (x, z)


def fashion_form(x, y, cloth, hem=None):
    # The low platforms share one depth behind the glass. Use a tailored
    # silhouette for the dresses and swimwear instead of the jacket block.
    box(x, y + 0.021, 0.277, 0.474, 0.043, 0.322, stone)
    for a in sides:
        foot = x + a * 0.115
        loft(
            [
                (foot + a * offset, y + h, 0.253, rx, rz)
                for h, offset, rx, rz in (
                    (0.107, 0.031, 0.048, 0.061),
                    (0.349, 0.026, 0.076, 0.079),
                    (0.476, 0.018, 0.063, 0.071),
                    (0.828, -0.011, 0.101, 0.102),
                )
            ],
            bone,
            8,
        )
        oval(foot + 0.031 * a, y + 0.092, 0.301, 0.059, 0.053, 0.136, bone, 7)
        elbow = (x + a * 0.298, y + 1.092, 0.293)
        rod((x + a * 0.198, y + 1.362, 0.259), elbow, 0.058, bone, 7)
        rod(elbow, (x + a * 0.232, y + 0.856, 0.34), 0.043, bone, 7)
        oval(x + a * 0.224, y + 0.818, 0.343, 0.049, 0.075, 0.052, bone, 7)
        rod((x + a * 0.116, y + 1.226, 0.351), (x + a * 0.151, y + 1.409, 0.281), 0.017, cloth, 6)
    turned(x, y, 0.26, [(1.357, 0.066), (1.54, 0.063)], bone, 8)
    oval(x, y + 1.624, 0.268, 0.108, 0.151, 0.117, bone, 9)
    loft(
        [
            (x, y + h, 0.262, u, d)
            for h, u, d in [(1.224, 0.168, 0.104), (1.365, 0.218, 0.092), (1.425, 0.096, 0.073)]
        ],
        bone,
        10,
    )
    bottom = (
        [(0.789, 0.155, 0.091), (0.881, 0.199, 0.122)]
        if hem is None
        else [(hem, 0.332, 0.146), (0.874, 0.217, 0.132)]
    )
    profile = bottom + [(1.04, 0.148, 0.098), (1.226, 0.188, 0.132), (1.306, 0.188, 0.114)]
    loft([(x, y + h, 0.263, u, d) for h, u, d in profile], cloth, 12)
    if hem is None:
        for h in (0.936, 0.981, 1.176):
            loft(
                [(x, y + h + t, 0.264, 0.18 - 0.207 * (h - 0.936) if h < 1 else 0.185, 0.126) for t in (0, 0.021)],
                bone,
                12,
            )
    else:
        for j in range(5):
            u = (j - 2) * 0.124
            rod(
                (x + u, y + hem + 0.012, 0.377 - 0.049 * abs(j - 2)),
                (x + u * 0.512, y + 0.986, 0.359 - 0.019 * abs(j - 2)),
                0.009,
                cloth,
                5,
            )
        box(x, y + 1.034, 0.366, 0.319, 0.047, 0.029, bronze)
        box(x, y + 1.036, 0.385, 0.074, 0.061, 0.019, cream)


def veritas(w, H):
    shell(w, H, "774538", 4.528, True, 3.224, bone)
    for x in row(w - 0.398, 3):
        for h in (6.589, 10.655):
            round_top(x, h, 1.409, 2.215, cream)
            box(x, h - 1.312, 0.239, 1.867, 0.213, 0.256, limestone)
        dormer(x, H - 0.053, 1.274)
    balcony(5.374)
    for h in (4.596, 8.685, 12.784):
        box(0, h, 0.192, w, 0.158, 0.266, limestone)
    for x in (-3.576, -2.047, 3.585):
        pier(x, 0.422, 3.303, "868485")
    door(-2.812, 1.161, 3.27, bone)
    for j in range(3):
        box(-2.812, 0.503 + 0.224 * j, 0.194, 0.829, 0.189, 0.071, cream)
        plane(-2.812, 0.539 + 0.224 * j, 0.233, 0.519, 0.03, iron)
    display(0.765, 5.193, 3.247, silver, True)
    for x, c, hem in [(-0.565, "648455", 0.39), (0.63, "966395", 0.61), (1.964, "efd376", 0.26)]:
        fashion_form(x, 0.342, c, hem)
    box(0.765, 0.27, 0.273, 4.914, 0.143, 0.342, cream)
    box(0.765, 2.562, 0.421, 4.657, 0.343, 0.033, olive, 0.149)
    text("veritas", 0.579, 3.889, 0.544, 2.897, 0.714, iron)
    disc(2.346, 4.124, 0.545, 0.201, lime, 24)
    number(-2.049, 83)


def veritas_entry(w, H):
    brick = "98452e"
    shell(w, H, brick, 4.929, True, 4.657, limestone)
    for x in row(w - 0.378, 3):
        for y in (6.87, 10.659):
            sash(x, y, 1.575, 2.415, 2, 0, ink)
            for a in sides:
                box(x + a * 0.922, y, 0.194, 0.162, 2.69, 0.195, limestone)
            if x:
                box(x, y - 1.672, 0.185, 1.446, 0.431, 0.091, limestone)
                motif(x, y - 1.626, 0.272, 0.979)
            else:
                balusters(x, y - 1.914, 1.47)
        brow(x, 12.018, 1.691, 0.223)
    for y in (4.974, 5.49, 8.234, 9.174, 12.645):
        box(0, y, 0.211, w, 0.122, 0.275, cream)
    crest(0, H - 0.33, w - 0.297, brick)
    sash(0, H + 0.95, 1.229, 1.711, 2, 0, ink, 0.279)
    brow(0, H + 1.868, 1.348, 0.372)
    door(0, 3.087, 3.307, bone)
    for a in sides:
        pier(a * (w / 2 - 0.283), 0.578, 4.696, limestone, True)
        display(a * 2.087, 1.094, 3.335, bone, True)
        for j in range(5):
            box(a * 2.087, 0.531 + j * 0.438, 0.281, 0.978, 0.063, 0.323, wood)
            for u in row(0.806, 4):
                oval(
                    a * 2.087 + u, 0.699 + j * 0.438, 0.312, 0.095, 0.104, 0.114, (olive, cream, "975c64")[j % 3], 7
                )
    plane(0, 3.873, 0.38, 5.43, 1.477, "a6b0ac")
    for x in row(5.403, 6):
        box(x, 3.869, 0.431, 0.045, 1.511, 0.079, bone)
    box(0, 3.272, 0.485, 5.359, 0.133, 0.122, bone)
    arch_head(0, 5.402, 3.313, 1.191, 4.93, limestone)
    arc(0, 3.313, 0.613, 2.847, 1.357, 0.096, stone)
    motif(0, 4.681, 0.692, 1.413)
    text("veritas", -0.099, 3.838, 0.539, 2.409, 0.584, ink)
    disc(1.362, 4.022, 0.542, 0.15, lime, 22)
    number(2.97, 85)


def calzedonia(w, H):
    shell(w, H, "a45036", 4.216, True, 3.257, ink)
    for y in (4.454, 5.052, 8.527, 9.492, 13.191, 14.572):
        box(0, y, 0.147, w, 0.134, 0.069, cream)
    for y in (6.814, 11.337):
        for x, span in ((-1.239, 0.667), (0, 1.228), (1.239, 0.667)):
            box(x, y, 0.185, span + 0.27, 3.178, 0.113, limestone)
            sash(x, y, span, 2.823, 1 if x else 2, 0, bone, 0.293)
            box(x, y + 2.039, 0.23, 0.246, 0.246, 0.081, cream, pi / 4)
    for a in sides:
        pier(a * (w / 2 - 0.138), 0.283, 3.296, ink)
    door(-0.943, 1.496, 3.342)
    display(0.758, 1.897, 3.303, ink, True)
    box(0.758, 0.259, 0.297, 1.817, 0.284, 0.347, sand)
    for x, c in [(0.33, navy), (1.144, cherry)]:
        fashion_form(x, 0.394, c)
    text("CALZEDONIA", 0, 3.731, 0.535, 3.499, 0.428, bone)
    disc(1.249, 2.537, 0.524, 0.329, cherry, 22)
    text("SALE", 1.249, 2.537, 0.538, 0.508, 0.149, bone)


def stand(i, x, d, h):
    if i == 5:
        for a in sides:
            rod((x + a * 0.351, -0.134, d), (x + a * 0.351, h, d), 0.028, iron)
        for j in range(3):
            y = 0.163 + j * 0.518
            box(x, y, d - 0.129, 0.748, 0.054, 0.369, lead)
            satchel(x, y + 0.028, [navy, wood, cherry][j], depth=d - 0.129)
        return
    if i == 6 and x < 0:
        turned(x, -0.119, d, [(0, 0.259), (0.135, 0.242), (0.186, 0.079)], lead, 10)
        rod((x - 0.249, 0, d), (x - 0.249, h, d), 0.022, iron)
        pts = []
        for j in range(13):
            t = j / 12
            y = 0.358 + t * (h - 0.358)
            pts.extend(
                [(x - 0.236, y, d), (x + 0.328 + 0.042 * sin(t * 4 * pi), y - 0.052, d + 0.047 * sin(t * 4 * pi))]
            )
        fabric(pts, [(k, k + 1, k + 3, k + 2) for k in range(0, 24, 2)], bone)
        for j, c in enumerate("STATE OF ART"):
            if c != " ":
                text(c, x + 0.019, h - 0.178 - 0.172 * j, d + 0.073, 0.113, 0.129, ink)
        return
    box(x, 0.031, d, 0.683, 0.19, 0.427, lead)
    box(x, h / 2, d, 0.663, h, 0.093, iron)
    plane(x, h / 2 + 0.088, d + 0.058, 0.619, h - 0.215, "e44223" if i == 6 else cherry)
    text(
        "2=1" if i == 6 else "%",
        x,
        h * 0.614,
        d + 0.066,
        0.546 if i == 6 else 0.401,
        0.293 if i == 6 else 0.514,
        bone,
    )


if __name__ == "__main__":
    for i, (_, _, a, b, u, d, grade, top) in enumerate(plan["fronts"]):
        with elevation(plan, (a, b), (u, d), grade) as w:
            if 2 <= i <= 5:
                kamina(i, w, top - grade, grade)
            else:
                {0: memling, 1: jules, 6: state, 7: veritas, 8: veritas_entry, 9: calzedonia}[i](w, top - grade)
            for idx, x, z, _, h in plan["stands"]:
                if i == idx:
                    stand(i, x, z, h)
    export("DiestArcade")
