"""Diestsestraat at Sint-Maartenstraat. Measure the pavement and the returns
in the tile frame. Each elevation is drawn from the walker's left to right.
"""

import json
import sys
from math import cos, pi, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, turned, vertices
from diest_arcade import fashion_form
from diest_fashion import (
    arch_head,
    bone,
    cream,
    display,
    door,
    dormer,
    extend_roof,
    navy,
    shoe_rack,
    slate,
    stone,
    window,
    window_model,
)
from diest_junction import palm, shell
from diest_west import (
    arc,
    balusters,
    blade,
    bottles,
    bow,
    crest,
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

plan = json.loads((here.parents[2] / "shared/diestSports.json").read_text())
sides = (-1, 1)
white, red, blue, brick, wine, amber = "f6f5eb", "d62332", "164698", "a76850", "572430", "ed9331"


def pier(x, w, c, y=3.48):
    box(x, (y - 0.38) / 2, 0.263, w, y + 0.38, 0.548, c)


def cap(x, y, w, r=0.23, col=limestone):
    # Segmental top and separate key block above a paired sash.
    pts = [(x + w * 0.5 * cos(j * pi / 16), y + r * sin(j * pi / 16), 0.283) for j in range(17)]
    add(pts, [list(range(17))], window)
    arc(x, y, 0.294, w / 2, r, 0.116, col)
    box(x, y + r + 0.04, 0.31, 0.152, 0.211, 0.12, col)


def high_light(x, y, w, h, frame=white, trim=limestone):
    box(x, y, 0.161, w + 0.32, h + 0.32, 0.049, trim)
    sash(x, y, w, h, 2, 0, frame)
    cap(x, y + h / 2, w + 0.12, 0.215, trim)


def course(w, y, c=cream, h=0.119):
    box(0, y, 0.145, w, h, 0.027, c)


def rituals(w, H):
    shell(w, H, white, 4.087, False, 3.126, bone)
    for x in row(w - 0.32, 5):
        high_light(x, 6.11, 1.311, 2.38, ink, limestone)
        high_light(x, 9.96, 1.275, 1.789, ink, white)
    for x in row(w - 0.32, 5)[:-1]:
        box(x + 1.174, 7.343, 0.182, 0.047, 0.55, 0.09, iron)
    for x in row(w, 21):
        box(x, H - 0.357, 0.23, 0.166, 0.201, 0.266, bone)
    for a in sides:
        pier(a * (w / 2 - 0.224), 0.456, bone, 3.15)
        pier(a * 3.771, 0.83, bone, 3.15)
        box(a * 3.771, 1.79, 0.596, 0.192, 0.172, 0.12, ink)
        plane(a * 3.771, 1.705, 0.665, 0.196, 0.036, gold)
        display(a * 4.974, 1.566, 3.15, ink)
        display(a * 2.166, 2.413, 3.15, ink)
        for x, span in ((a * 4.974, 1.56), (a * 2.166, 2.41)):
            box(x, 2.587, 0.513, span, 0.1, 0.049, ink)
            plane(x, 2.84, 0.49, span - 0.074, 0.428, "211e21")
        for u in (-0.349, 0.349):
            x = a * 4.974 + u
            h = 0.658 + u * 0.36
            box(x, h, 0.281, 0.495, 0.069, 0.29, "a57847")
            for t in sides:
                box(x + t * 0.192, h / 2, 0.281, 0.038, h, 0.037, "916d3d")
            for j in range(3):
                turned(
                    x + 0.118 * (j - 1),
                    h,
                    0.296,
                    [(0.033, 0.046), (0.226, 0.045), (0.228, 0.023), (0.261, 0.023)],
                    "39a9a0",
                    7,
                )
        plane(a * 4.974, 1.43, 0.101, 1.209, 1.208, "37675a")
        disc(a * 4.974, 2.03, 0.102, 0.604, "37675a", 22)
    bottles(-2.282, 1.674)
    fashion_form(2.368, 0.236, "398574", 0.162)
    door(0, 1.964, 3.157)
    box(0, 2.85, 0.448, 1.96, 0.551, 0.096, ink)
    box(0, 3.624, 0.569, 6.755, 0.844, 0.174, white)
    text("R I T U A L S . . .", 0, 3.63, 0.67, 2.984, 0.349, "986229")
    box(5.723, 3.415, 0.962, 0.107, 0.887, 0.889, "916839")
    for a in sides:
        box(5.723 + a * 0.058, 3.415, 0.962, 0.016, 0.8, 0.797, ink)
        for j, s in enumerate(("R I T", "U A L", "S ...")):
            text(s, 5.723 + a * 0.072, 3.634 - 0.219 * j, 0.962, 0.571, 0.135, white, a * pi / 2)


def wing(x, y, d, w):
    for a in sides:
        for j in range(3):
            box(
                x + a * w * (0.26 - 0.037 * j),
                y - j * w * 0.072,
                d,
                w * (0.454 - 0.102 * j),
                w * 0.044,
                0.014,
                amber,
                a * 0.231,
            )
    disc(x, y - 0.07 * w, d + 0.01, w * 0.093, amber)


def menswear(w, H, second):
    # No. 99 carries the large display. The ivory upper joins Mayerline.
    if second:
        extend_roof(w, 11.38, H - 0.15, 5.1, bone)
        H = 11.38
    shell(w, H, bone, 3.951, False, 3.106, iron)
    for a in sides:
        pier(a * (w / 2 - 0.137), 0.278, bone, 3.14)
    box(0, 3.55, 0.55, w, 0.816, 0.091, "252527")
    plane(0, 3.228, 0.601, w, 0.036, amber)
    if second:
        white_house(w, H, 2)
        display(0, w - 0.539, 3.11, ink)
        for j, c in enumerate(["995639", "edebe3"]):
            window_model(-1.36 + j * 0.789, 0.232, c, ["302d29", "84745c"][j])
        for a in row(0.557, 5):
            plane(-1.36 + a, 1.447, 0.461, 0.032, 0.491, navy)
            plane(-1.36, 1.447 + a, 0.464, 0.496, 0.031, navy)
        arc(1.544, 1.345, 0.508, 0.847, 0.883, 0.046, blue)
        text("PME", 1.341, 1.611, 0.519, 1.155, 0.37, amber)
        wing(1.347, 1.312, 0.529, 1.291)
        text("PME LEGEND", 1.454, 3.727, 0.616, 1.143, 0.106, amber)
        wing(1.454, 3.543, 0.611, 0.671)
        return
    for x in row(w, 2):
        for j in range(2):
            high_light(x, 5.862 + j * 3.21, 1.283, 2.414 - 0.4 * j, white, bone)
        disc(x, 7.419, 0.384, 0.106, sand)
    display(-1.185, 1.284, 3.121)
    window_model(-1.194, 0.218, lead, navy)
    text("PME", -1.191, 0.659, 0.518, 0.825, 0.244, amber)
    door(0.643, 2.372, 3.117)
    text("PME LEGEND", 0, 3.662, 0.611, 2.378, 0.285, amber)
    text("AMERICAN CLASSIC", 0, 3.413, 0.612, 1.693, 0.103, amber)
    blade(w / 2 - 0.163, 4.228, 0.94, 0.792, iron, "PME LEGEND", amber)
    box(-1.962, 1.199, 0.638, 0.313, 0.355, 0.193, iron)
    text("97", -1.964, 1.573, 0.561, 0.173, 0.115, ink)


def white_house(w, H, n):
    for x in row(w, n):
        for j in range(2):
            y = 5.986 + j * 3.27
            h = 2.411 - 0.613 * j
            box(x, y, 0.178, 1.9, h + 0.352, 0.071, limestone)
            sash(x, y, 1.545, h, 2, 0, white)
            if j:
                railing(x, y - h / 2, 1.579, 0.397)
    for x in row(w, n * 4):
        box(x, H - 0.34, 0.245, 0.178, 0.276, 0.245, bone)


def corner(x, head, H, col, upper):
    # Cover the exposed ends where the projecting shop frames turn a corner.
    turned(x, 0, 0, [(-0.411, 0.516), (head, 0.516), (head, 0.166), (H, 0.166)], upper, 16)
    turned(x, 0, 0, [(-0.411, 0.524), (head, 0.524)], col, 16)


def mayerline(w, H, side):
    if not side:
        extend_roof(w, 11.382, H - 0.16, 5.19, bone)
    H = 11.487 if side else 11.382
    shell(w, H, bone, 4.004, False, 3.112, cream)
    if not side:
        corner(w / 2, 4.004, H, cream, bone)
        white_house(w, H, 3)
        dormer(1.442, H, 1.237)
    else:
        for n in range(12):
            course(w, 4.362 + n * 0.57, sand, 0.018)
        box(0, H - 0.118, -0.42, w, 0.226, 1.214, slate)
    x = 0 if side else -1.733
    text("Mayerline", x, 3.668, 0.546, 2.327, 0.383, iron)
    text("B R U S S E L S", x + 0.608, 3.46, 0.546, 1.07, 0.079, iron)
    for a in sides:
        pier(a * (w / 2 - 0.114), 0.241, cream, 3.173)
    if not side:
        door(x, 1.904, 3.119, white)
        for a in sides:
            display(x + a * 1.418, 0.972, 3.086, white, True)
        box(x, 2.533, 0.516, 3.862, 0.146, 0.069, white)
        box(x, 2.622, 0.581, 0.352, 0.069, 0.061, iron)
        pier(0.356, 0.365, cream, 3.147)
        box(0.356, 1.262, 0.586, 0.285, 0.363, 0.153, silver)
    x = 0 if side else 2.101
    display(x, w - 0.458 if side else 3.147, 3.117, white, True)
    for j, c in enumerate(["c24270", "587493", "682d4b"]):
        u = x + (j - 1) * 0.774
        fashion_form(u, 0.227 + 0.039 * j, c, 0.197)
        rod((u, 2.142, 0.3), (u, 3.069, 0.3), 0.015, lead)
        oval(u, 2.145 + 0.088 * (j % 2), 0.3, 0.111, 0.169, 0.103, gold, 8)
    if side:
        box(-w / 2 + 0.799, 3.614, 0.543, 1.27, 0.232, 0.061, blue)
        text("SINT-MAARTENSTRAAT", -w / 2 + 0.799, 3.614, 0.582, 1.164, 0.106)


def sports(w, H, side):
    # The long fascia is the first floor of a car park. Six street bays
    # run from the square to the folded doors. The VR stairs are separate.
    shell(w, H, "8a4734", 3.916, True, 3.073, "994d32")
    count = 7 if side else 16
    messages = [
        "ESCAPE",
        "VR",
        "EVENTS",
        "TEAM",
        "PLAY",
        "R.A.V.E.N.",
        "VR",
        "VR BLUE",
        "SEMINARS",
        "SPORT",
        "PARTIES",
        "TEAM",
        "FRIENDS",
        "ENTRANCE",
        "VR",
        "INFO",
    ]
    for j, x in enumerate(row(w, count)):
        span = w / count
        box(x, 5.468, 0.258, span, 3.132, 0.36, silver)
        plane(x, 5.467, 0.459, span - 0.087, 3.018, window)
        for k in range(2):
            c = blue if k == 0 or j < 5 else iron
            plane(x, 4.758 + 1.42 * k, 0.469, span - 0.091, 1.457, c)
        if j < 5:
            for t in range(3):
                arc(x, 5.67, 0.477, 0.224 + t * 0.183, 0.426 + t * 0.184, 0.022, "6c92c3")
        text(messages[j], x, 4.884, 0.479, 1.171, 0.184 if j % 3 else 0.237)
        if j in (5, 7, 13):
            text("VR", x, 5.931, 0.479, 1.103, 0.551)
    box(0, 7.193, 0.235, w, 0.387, 0.51, bone)
    if not side:
        corner(-w / 2, 3.916, H, "aa5236", "8a4734")
        for i, x in enumerate(row(w - 1.42, 10)):
            for j in range(2):
                y = 12.201 + 4.4 * j
                sash(x, y, 1.627, 1.947, 1, 0, silver)
                word = ("CENTER", "PARKING")[j]
                if 2 <= i < len(word) + 2:
                    text(word[i - 2], x, y - 0.111, 0.303, 0.695, 0.766, white)
                elif j == 0 and i == 8:
                    plane(x, y, 0.287, 1.192, 1.192, blue)
                    text("P", x, y, 0.303, 0.695, 0.766, white)
            if i in (1, 3, 5, 7):
                box(x + 1.379, (H + 7.479) / 2, 0.202, 0.169, H - 7.479, 0.143, silver)
        for x in row(w - 1.43, 10):
            plane(x, 7.817, 0.199, 1.602, 0.781, lead)
    else:
        for j in range(2):
            sash(-w / 2 + 1.422, 12.201 + j * 4.4, 1.752, 1.921, 1, 0, silver)
        for x in row(2.31, 14):
            box(-w / 2 + 1.176 + x, 6.204, 0.493, 0.076, 5.746, 0.106, silver)
    # Striped masonry piers, dark metal lintels and exposed bolts.
    bays = [1.54, 3.656, 4.077, 1.844, 4.016, 3.245, 5.763] if not side else [1.785, 3.25, 1.497, 1.674]
    pier_width = (w - sum(bays)) / (len(bays) + 1)
    left = -w / 2
    for j in range(len(bays) + 1):
        x = left + pier_width / 2
        with finish("Brick"):
            pier(x, pier_width + 0.008, "aa5236", 3.916)
            for h in (1.162, 1.909, 2.656):
                box(x, h, 0.546, pier_width, 0.576, 0.051, "e2cdab")
        box(x, 0.071, 0.42, pier_width, 0.759, 0.359, lead)
        left += pier_width
        if j == len(bays):
            break
        span = bays[j]
        x = left + span / 2
        left += span
        if not side and j == 6:
            # Closed stair recess with the depth of the run compressed.
            box(x, 1.639, 0.075, span, 3.441, 0.012, "24252a")
            for k in range(11):
                box(x - 0.337, 0.054 + 0.16 * k, 0.485 - 0.034 * k, 1.824, 0.158, 0.078, lead)
                plane(x - 0.337, 0.104 + 0.16 * k, 0.529 - 0.034 * k, 1.824, 0.029, silver)
            for a in sides:
                rod((x - 0.337 + a * 0.914, 0.695, 0.518), (x - 0.337 + a * 0.914, 2.486, 0.146), 0.044, blue)
            box(x - 1.641, 1.46, 0.375, 0.748, 3.128, 0.275, navy)
            text("VR", x - 1.64, 1.294, 0.529, 0.592, 0.32)
            plane(x + 1.585, 1.56, 0.202, 1.371, 1.419, blue)
            text("P CENTER", x + 1.585, 1.883, 0.222, 1.186, 0.218)
            continue
        if not side and j == 5:
            door(x, span, 3.095, iron)
            box(x, 3.491, 0.561, span + 0.174, 0.903, 0.147, white)
            text("SPORTS", x, 3.691, 0.651, 2.491, 0.366, blue)
            text("DIRECT", x - 0.385, 3.311, 0.651, 1.681, 0.335, red)
            text(".COM", x + 0.861, 3.311, 0.651, 0.764, 0.224, blue)
            for k in sides:
                for t in range(3):
                    box(
                        x + k * (span / 2 - 0.078 - 0.082 * t),
                        1.348,
                        0.202 + t * 0.098,
                        0.055,
                        2.837,
                        0.178,
                        silver,
                    )
            text("70", left + 0.284, 2.705, 0.585, 0.135, 0.113, white)
            text("72", left + 0.284, 2.565, 0.585, 0.135, 0.113, white)
            continue
        display(x, span, 3.107, iron)
        box(x, 2.883, 0.486, span, 0.484, 0.159, iron)
        for u in row(span, max(2, round(span / 0.568))):
            disc(x + u, 2.874, 0.58, 0.04, silver, 7)
        if span > 3:
            shoe_rack(x, 1.312, True)
            for k in sides:
                window_model(x + span * 0.312 * k, 0.239, red if k > 0 else blue, ink)
        else:
            window_model(x, 0.232, navy, lead)
            text("OUTDOOR", x, 0.899, 0.512, 1.091, 0.139)
            text("STARTS HERE", x, 0.703, 0.512, 1.218, 0.133)
        for k in row(span - 0.185, round(span / 0.19)):
            disc(x + k, 1.587, 0.512, 0.018, cream, 6)
    if not side:
        blade(-w / 2 + 0.451, 7.632, 1.339, 1.85, navy, "P")
        blade(w / 2 - 0.185, 4.491, 0.904, 1.026, navy, "P")
        x = w / 2 - 0.197
        box(x, 5.727, 0.923, 0.135, 1.056, 1.163, white)
        for a in sides:
            for dy, label, c in ((0.108, "SPORTS", blue), (-0.084, "DIRECT", red)):
                text(label, x + 0.076 * a, 5.727 + dy, 0.923, 0.865, 0.152, c, a * pi / 2)


def bean(x, y, z, r, angle):
    # A bent slit in each golden window decal.
    start = len(vertices)
    oval(0, 0, 0, r * 0.618, r, 0.012, "eeb126", 10)
    for k in range(7):
        a, b = k / 7, (k + 1) / 7

        def path(t):
            return (r * 0.108 * sin(t * 2 * pi), (t - 0.5) * r * 1.94, 0.014)

        rod(path(a), path(b), 0.016, iron, 4)
    for j in range(start, len(vertices)):
        u, v, h = vertices[j]
        vertices[j] = (x + u * cos(angle) - h * sin(angle), v - z, y + h * cos(angle) + u * sin(angle))


def coffee(w, H, entrance, side):
    shell(w, H, brick, 4.51, True, 4.233, brick)
    for h in (4.651, 5.283, 6.572, 7.875, 9.103, 10.678, 11.917, 13.314):
        course(w, h, limestone, 0.101)
    if entrance:
        for a in sides:
            corner(a * w / 2, 4.51, H, brick, brick)
            turned(a * w / 2, 0, 0, [(-0.411, 0.562), (0.795, 0.562)], stone, 16)
    n = 1 if entrance else 3
    for i, x in enumerate(row(w - 0.29, n)):
        span = w / n - 0.638
        if entrance:
            door(x, span, 4.183)
        else:
            display(x, span, 4.183, iron)
            # Pendants, high counter and takeaway cups behind the bean transfers.
            for a in sides:
                lamp = x + a * span * 0.22
                box(lamp, 2.757, 0.204, 0.016, 0.576, 0.016, ink)
                turned(lamp, 2.326, 0.204, [(0, 0.152), (0.175, 0.048)], amber, 10)
                oval(lamp, 2.325, 0.204, 0.073, 0.064, 0.073, "ffe3b4", 8)
            box(x, 0.789, 0.213, span - 0.125, 0.54, 0.166, "76513b")
            box(x, 0.176, 0.399, span, 0.788, 0.232, stone)
            for u in row(span - 0.48, 4):
                turned(x + u, 1.105, 0.264, [(0, 0.066), (0.162, 0.092), (0.186, 0.095)], bone, 7)
            box(x, 1.058, 0.259, span, 0.085, 0.38, "7d4827")
        arch_head(x, span, 2.953, 1.118, 4.549, limestone)
        box(x, 2.963, 0.511, span, 0.112, 0.104, lead)
        for a in sides:
            box(x + a * (span / 2 + 0.207), 2.079, 0.232, 0.437, 4.861, 0.571, brick)
            box(x + a * (span / 2 + 0.207), 0.282, 0.282, 0.459, 1.026, 0.573, stone)
            bean(x + a * 0.722, 3.431, 0.556, 0.321, -a * 0.473)
            bean(x + a * 0.92, 1.565 + a * 0.56, 0.555, 0.389, -0.381)
        bean(x, 3.621, 0.558, 0.392, 0.773)
        z = 0.161 if entrance else 0.533
        text("izy", x, 1.712, z, 0.859, 0.5, white)
        text("C O F F E E", x, 1.366, z, 0.716, 0.081, white)
        if entrance:
            text("OPEN", x, 1.09, z, 0.378, 0.096, gold)
            railing(x, 5.412, 2.627, 0.886)
            box(x, 5.321, 0.418, 2.846, 0.179, 1.018, stone)
        sash(x, 7.216, 1.426, 2.337, 2, 0, white)
        sash(x, 11.099, 1.489, 2.126, 2, 2, white)
        if i == 1 and not side:
            bow(3.514, 4.93, 3.683, True)
            bean(x + 0.403, 6.363, 0.827, 0.295, 0.528)
            bean(x - 0.463, 7.355, 0.827, 0.311, -0.462)
        if i == 1 or entrance:
            crest(x, H - 0.159, 3.093, brick)
    for x in row(w, round(w / 0.54)):
        box(x, H - 0.401, 0.2, 0.187, 0.36, 0.25, cream)


def jott(w, H):
    shell(w, H, brick, 4.441, True, 3.988, stone)
    for h in (4.675, 5.627, 7.625, 8.527, 9.966, 11.172, 12.436):
        course(w, h, cream, 0.202)
    for x in (-4.213, 0.749, 3.623):
        sash(x, 6.818, 1.386, 2.528, 2, 0, wine)
        high_light(x, 10.741, 1.377, 2.007, wine)
    high_light(-1.724, 10.681, 2.195, 2.129, wine)
    start = len(vertices)
    bow(4.392, 4.564, 3.792, False, rail=False)
    balusters(0, 8.364, 2.286, 0.802)
    move(start, -1.724, 0, 0)
    crest(-1.724, H - 0.212, 3.183, brick)
    span = w - 3.492
    x = -1.426
    arch_head(x, span, 3.22, 0.733, 4.428, stone)
    door(x, 2.362, 3.958, ink)
    for a, c in zip(sides, [white, "c6d337"], strict=True):
        u = x + a * (span + 2.362) / 4
        display(u, (span - 2.362) / 2, 3.962, ink)
        window_model(u, 0.221, c, navy, True)
        for k in range(6):
            box(u, 1.103 + 0.098 * k, 0.398, 0.426, 0.089, 0.056, c)
        if a < 0:
            for j in range(10):
                box(u - 0.746, 0.422 + 0.166 * j, 0.277, 0.552, 0.149, 0.287, ["b83032", navy, sand][j // 4])
    box(x, 2.833, 0.512, 2.341, 0.091, 0.087, ink)
    text("JOTT", x - 0.273, 3.365, 0.539, 1.417, 0.384, red)
    disc(x + 0.813, 3.368, 0.537, 0.272, white)
    text("J", x + 0.813, 3.368, 0.556, 0.212, 0.31, navy)
    text("LAST CHANCE", x + 2.343, 1.39, 0.535, 1.384, 0.131)
    for u in row(w - 0.27, 19):
        box(u, 4.226, 0.558, 0.355, 0.117, 0.086, silver)
    pier(-w / 2 + 0.198, 0.416, stone, 4.53)
    # Private stair and letterbox to the right of the shop.
    x = w / 2 - 1.652
    pier(x, 3.322, stone, 4.439)
    arch_head(x, 2.54, 2.766, 0.938, 4.129, stone)
    box(x - 0.511, 1.308, 0.56, 1.163, 2.774, 0.094, "3c3438")
    plane(x - 0.511, 1.983, 0.612, 0.924, 1.143, lead)
    box(x + 0.671, 1.899, 0.587, 1.045, 1.401, 0.092, iron)
    for u in row(0.889, 6):
        box(x + 0.671 + u, 1.904, 0.649, 0.033, 1.361, 0.026, lead)
    box(x + 0.701, 0.944, 0.582, 0.583, 0.081, 0.114, ink)
    blade(x - 1.653, 3.594, 0.643, 0.6, navy, "JOTT")


def arch_store(w, H):
    shell(w, H, brick, 4.045, True, 3.851, brick)
    for y in (4.626, 6.339, 7.863, 8.755, 10.39):
        course(w, y, stone, 0.261)
    crest(0, H - 0.23, w - 0.038, brick)
    sash(-1.522, 6.124, 1.047, 2.092, 1, 0, stone)
    start = len(vertices)
    bow(2.389, 4.891, 2.851, False)
    move(start, 0.821, 0, 0)
    sash(0, 9.581, 3.422, 1.814, 3, 0, lead)
    for a in sides:
        pier(a * (w / 2 - 0.186), 0.389, stone, 4.11)
    arch_head(0, w - 0.697, 2.986, 0.858, 4.011, brick)
    display(-0.56, w - 1.851, 3.908, iron)
    door(1.756, 1.14, 3.732, ink)
    for a in sides:
        window_model(-0.555 + a * 0.55, 0.248, [navy, lead][int(a > 0)], ink)
    box(0, 2.897, 0.506, w - 0.72, 0.082, 0.094, ink)
    for j in range(4):
        box(2.192, 1.1 + j * 0.172, 0.227, 0.232, 0.088, 0.069, iron)


def lola(w, H, second):
    if not second:
        extend_roof(w, 12.193, H - 0.19, 5.49, brick)
        H = 12.193
    shell(w, H, "b26448", 4.211, True, 3.29, stone if second else cream)
    if second:
        sash(0, 6.288, w - 0.954, 2.611, 3, 0, cream)
        sash(0, 10.077, w - 0.985, 1.874, 3, 0, bone)
        cap(0, 11.014, w - 0.868, 0.523)
        for h in (4.713, 8.214):
            for x in row(w - 0.353, 4):
                box(x, h, 0.196, 0.79, 0.365, 0.071, bone)
        display(0, w - 0.479, 3.381, ink, True)
        for u in row(2.292, 3):
            box(u * 1.38, 1.687, 0.514, 0.064, 3.299, 0.054, ink)
        plane(0, 1.299, 0.135, 2.277, 2.177, "b77572")
        fashion_form(0, 0.224, "9e2538", 0.283)
        text("dress like you", 0, 1.596, 0.534, 2.356, 0.237)
        text("LOLA LIZA", 0, 0.542, 0.536, 1.424, 0.164)
        blade(-w / 2 + 0.121, 3.495, 0.778, 0.693, white, "LOLA LIZA", red)
    else:
        for x in row(w, 2):
            high_light(x, 6.282, 1.701, 2.209, bone)
            balusters(x, 4.826, 1.968)
            sash(x, 9.821, 1.384, 2.029, 2, 0, bone)
        door(0, w - 0.581, 3.282, ink)
        for a in sides:
            for k in range(3):
                box(a * (w / 2 - 0.326 - k * 0.093), 1.346, 0.198 + 0.117 * k, 0.071, 2.757, 0.112, ink)
        text("L O L A", -1.064, 3.784, 0.549, 1.977, 0.364, red)
        text("L I Z A", 1.022, 3.784, 0.549, 1.929, 0.364, iron)
    for a in sides:
        pier(a * (w / 2 - 0.132), 0.275, stone if second else cream, 3.299)


def cardshop(w, H):
    shell(w, H, "a3482e", 4.166, True, 3.857, lead)
    # The upper pair survived the change from Cassis and Paprika.
    for j, x in enumerate(row(w, 2)):
        for y in (6.191, 10.518):
            box(x, y, 0.147, 2.7, 3.249, 0.137, stone)
            sash(x, y, 2.293, 2.674, 3, 2, white, 0.235)
            if j and y > 9:
                cap(x, y + 1.336, 2.481, 0.568)
            balusters(x, y - 1.571, 2.35, 0.603)
            box(x, y - 1.708, 0.356, 2.559, 0.202, 0.787, lead)
            for a in sides:
                box(x + a * 0.919, y - 1.916, 0.311, 0.22, 0.314, 0.396, stone)
        crest(x, H - 0.221, w / 2 - 0.063, brick)
    for h in (4.407, 7.909, 8.53, 11.62):
        course(w, h, stone, 0.138)
    for x in (-w / 2 + 0.156, 0, w / 2 - 0.156):
        pier(x, 0.354, stone, 4.152)
        for j in range(10):
            box(x, 0.222 + 0.392 * j, 0.546, 0.382, 0.37, 0.09, silver)
        box(x, 3.854, 0.53, 0.535, 0.193, 0.227, cream)
    x = w / 4
    display(x, w / 2 - 0.523, 3.867, ink)
    door(-x, 2.24, 3.871, ink)
    for a in sides:
        display(-x + a * 1.396, 0.557, 3.881, ink)
    box(-x, 3.234, 0.531, 3.243, 1.121, 0.072, iron)
    # Upright packs, a glass cabinet and shelves of illustrated boxes.
    colours = ["983856", "1867a3", "e2b134", "bb4135", "315e47", "658695"]
    for k in range(4):
        y = 0.244 + 0.478 * k
        box(x, y, 0.282, 3.204, 0.052, 0.377, iron)
        for j, u in enumerate(row(3.13, 11)):
            h = 0.281 + ((j * 7 + k * 17) % 5) * 0.032
            c = colours[(j + 3 * k) % 6]
            box(x + u, y + 0.031 + h / 2, 0.27, 0.249, h, 0.208, c)
            plane(x + u, y + 0.196, 0.379, 0.189, 0.164, "edce90")
            disc(x + u, y + 0.197, 0.383, 0.062, navy, 6)
    for x0 in row(2.97, 6):
        for k in range(3):
            y = 2.28 + 0.318 * k
            box(x + x0, y, 0.252, 0.475, 0.288, 0.228, navy)
            plane(x + x0, y, 0.376, 0.43, 0.251, colours[(k + int(5 + x0)) % 6])
            plane(x + x0, y - 0.06, 0.383, 0.327, 0.038, bone)
    for y in (3.184, 3.638):
        box(x, y, 0.562, 3.561, 0.038, 0.057, ink)
    for j, c in enumerate("CGS"):
        u = x - 1.056 + 0.288 * (j - 1)
        box(u, 3.38, 0.607, 0.306, 0.531, 0.079, "569cec", 0.127 * (1 - j))
        text(c, u, 3.394, 0.656, 0.189, 0.332, ink)
    text("CARDGAMESHOP", x + 0.519, 3.459, 0.632, 2.112, 0.321, "4a80d9")
    blade(0.151, 3.616, 0.839, 0.782, ink, "CGS", "699fe6")
    text("84", w / 2 - 0.168, 1.479, 0.601, 0.14, 0.09, iron)


def pavement(i, x, d, h):
    if i == 0:
        box(x, 0.27, d, 0.919, 0.304, 0.415, white)
        for a in sides:
            for t in sides:
                oval(x + a * 0.363, 0.098, d + t * 0.143, 0.055, 0.064, 0.043, iron, 6)
        for u in row(0.81, 9):
            for j in range(3):
                oval(x + u, 0.511 + 0.062 * sin(22 * u + 8 * j), d + 0.106 * (j - 1), 0.072, 0.117, 0.077, white, 6)
        box(x, 0.956, d, 0.622, 1.079, 0.066, white)
        plane(x, 1.023, d + 0.04, 0.543, 0.785, "77493c")
        text("GIFT", x, 1.231, d + 0.05, 0.321, 0.088, white)
        disc(x, 0.919, d + 0.048, 0.142, cream)
    elif i == 1:
        box(x, 0.198, d, 0.491, 0.492, 0.426, iron)
        text("PME", x, 0.212, d + 0.218, 0.357, 0.113, amber)
        for a in sides:
            rod((x + a * 0.126, 0.388, d), (x + a * 0.127, 1.36, d), 0.014, ink)
            loft(
                [
                    (x + a * u, y, d, r, r * 0.801)
                    for u, y, r in ((0.152, 0.573, 0.078), (0.134, 1.088, 0.097), (0.102, 1.454, 0.12))
                ],
                sand,
                8,
            )
        box(x, 1.469, d, 0.46, 0.081, 0.229, lead)
    elif i == 7:
        y = -0.024
        turned(x, y, d, [(-0.13, 0.218), (0.056, 0.196), (0.091, 0.046), (0.687, 0.047), (0.714, 0.236)], ink, 8)
        box(x, y + 0.738, d, 0.694, 0.063, 0.673, iron)
        for j in range(4):
            start = len(vertices)
            c = "ebb232" if (j + round(x)) % 3 else ink
            for a in sides:
                for t in sides:
                    rod((a * 0.228, -0.093, t * 0.211), (a * 0.168, 0.425, t * 0.171), 0.017, c, 5)
                rod((a * 0.163, 0.426, -0.175), (a * 0.181, 0.88, -0.245), 0.021, c, 5)
            box(0, 0.439, 0, 0.402, 0.043, 0.402, c)
            for k in range(6):
                box(0, 0.575 + k * 0.055, -0.192 - k * 0.01, 0.379, 0.031, 0.024, c)
            a = j * pi / 2
            move(start, x - plan["chairOffset"] * sin(a), y, d - plan["chairOffset"] * cos(a), a)
    elif i == 8:
        start = len(vertices)
        palm(0)
        move(start, x, -0.021, d - 3.55)
    elif x > 0:
        box(x, 0.465, d, 0.469, 1.136, 0.334, stone)
        plane(x, 0.505, d + 0.171, 0.379, 0.898, cream)
    else:
        box(x, 0.001, d, 0.599, 0.127, 0.455, lead)
        box(x, 0.589, d, 0.604, h, 0.077, ink)
        text("CGS", x, 0.882, d + 0.056, 0.442, 0.165, "639de4")
        for j in range(4):
            plane(x, 0.642 - 0.065 * j, d + 0.055, 0.402, 0.02, white)


if __name__ == "__main__":
    for i, (_, _, a, b, u, d, grade, top) in enumerate(plan["fronts"]):
        with elevation(plan, (a, b), (u, d), grade) as w:
            H = top - grade
            if i in (1, 2):
                menswear(w, H, i == 2)
            elif i in (3, 4):
                mayerline(w, H, i == 4)
            elif i in (5, 6):
                sports(w, H, i == 6)
            elif i in (7, 8, 9):
                coffee(w, H, i == 8, i == 9)
            elif i in (12, 13):
                lola(w, H, i == 13)
            else:
                {0: rituals, 10: jott, 11: arch_store, 14: cardshop}[i](w, H)
            for idx, x, z, _, h in plan["stands"]:
                if i == idx:
                    pavement(i, x, z, h)
    export("DiestSports")
