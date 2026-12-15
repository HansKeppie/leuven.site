"""Diestsestraat 1–23, August 2024. Run in Blender with --factory-startup.

+X runs towards the station. +Z faces the street. Each house has its own
origin between the pavement ends in shared/diestWest.json, in metres.
"""

import json
import sys
from contextlib import contextmanager
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import (
    add,
    box,
    colours,
    faces,
    move,
    rod,
    save,
    sign,
    smooth,
    turned,
    vertices,
)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(23)
chalk, limestone, sand = "fff4dd", "dacbb3", "bbaa90"
ink, iron, silver, lead = "171922", "303236", "a6abae", "605c58"
red, orange, rose, blue, gold = "ce2734", "f76522", "e6679a", "3169b6", "dfa546"
batches = {}


@contextmanager
def finish(key):
    # Collect one material at a time into the four instanced street batches.
    vs, fs, cs, ss = batches.setdefault(key, ([], [], [], []))
    start, first = len(vertices), len(faces)
    yield
    dx = len(vs) - start
    vs.extend(vertices[start:])
    fs.extend(tuple(i + dx for i in f) for f in faces[first:])
    cs.extend(colours[first:])
    ss.extend(smooth[first:])
    del vertices[start:], faces[first:], colours[first:], smooth[first:]


def plane(x, y, z, w, h, col):
    add(
        [(x + sx * w / 2, y + sy * h / 2, z) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))],
        [(0, 1, 2, 3)],
        col,
    )


def arc(x, y, z, r, h, t, col):
    pts = [(x + (r + v) * cos(i * pi / 16), y + (h + v) * sin(i * pi / 16), z) for i in range(17) for v in (0, t)]
    add(pts, [(a, a + 1, a + 3, a + 2) for a in range(0, 32, 2)], col)


def disc(x, y, z, r, col, n=14):
    add([(x + r * cos(a * 2 * pi / n), y + r * sin(a * 2 * pi / n), z) for a in range(n)], [list(range(n))], col)


def row(w, n):
    return [(i + 0.5 - n / 2) * w / n for i in range(n)]


def sash(x, y, w, h, n=2, bars=0, col=chalk, z=0.207):
    box(x, y, z, w + 0.14, h + 0.14, 0.105, col)
    for a in row(w, n):
        plane(x + a, y, z + 0.055, w / n - 0.066, h, rng.choice(["3e5765", "33465a", "465d6d", "374d5a"]))
        if bars:
            plane(x + a, y, z + 0.06, 0.027, h, col)
    for a in row(h, bars):
        plane(x, y + a, z + 0.065, w, 0.032, col)
    box(x, y + h * 0.228, z + 0.075, w, 0.079, 0.045, col)
    box(x, y - h / 2 - 0.093, z + 0.045, w + 0.34, 0.119, 0.205, sand)


def balusters(x, y, w, z=0.37):
    box(x, y, z, w, 0.11, 0.21, limestone)
    box(x, y + 0.57, z, w + 0.08, 0.105, 0.23, limestone)
    for a in row(w, max(4, round(w / 0.228))):
        turned(
            x + a,
            y,
            z,
            [(0.05, 0.072), (0.13, 0.078), (0.23, 0.05), (0.39, 0.038), (0.47, 0.067), (0.523, 0.066)],
            limestone,
            5,
        )


def railing(x, y, w, z):
    for h in (0, 0.12, 0.66):
        box(x, y + h, z, w, 0.042, 0.043, iron)
    for a in row(w, round(w / 0.16)):
        box(x + a, y + 0.33, z, 0.025, 0.66, 0.024, ink)
    for a in row(w, round(w / 0.32)):
        arc(x + a, y + 0.16, z + 0.018, 0.136, 0.34, 0.024, iron)


def cornice(w, y):
    for h, t, d, col in [(0, 0.18, 0.27, sand), (0.145, 0.118, 0.41, limestone), (0.245, 0.085, 0.48, lead)]:
        box(0, y + h, 0.135, w, t, d, col)


def crest(x, y, w, col):
    # Bell gable with scrolls, oval light and a stone hood.
    profile = [
        (0, 0.5),
        (0.08, 0.5),
        (0.12, 0.42),
        (0.18, 0.37),
        (0.29, 0.34),
        (0.31, 0.38),
        (0.34, 0.38),
        (0.36, 0.3),
        (0.46, 0.22),
        (0.49, 0.12),
        (0.5, 0),
    ]
    for (a, l), (b, r) in pairwise(profile):
        add(
            [(x + k * w, y + v * w, z) for z in (-0.58, 0.154) for k, v in [(-l, a), (l, a), (r, b), (-r, b)]],
            [(4, 5, 6, 7), (0, 3, 2, 1), (4, 7, 3, 0), (5, 1, 2, 6)],
            col,
        )
        for side in (-1, 1):
            rod((x + side * w * l, y + a * w, 0.181), (x + side * w * r, y + b * w, 0.181), 0.063, limestone, 5)
    for a in [-1, 1]:
        disc(x + a * 0.35 * w, y + 0.125 * w, 0.19, 0.076 * w, sand)
        disc(x + a * 0.35 * w, y + 0.125 * w, 0.197, 0.046 * w, limestone)
        disc(x + a * 0.35 * w, y + 0.125 * w, 0.21, 0.019 * w, lead)
    disc(x, y + 0.24 * w, 0.19, 0.11 * w, limestone)
    disc(x, y + 0.24 * w, 0.208, 0.073 * w, "293b45")
    arc(x, y + 0.349 * w, 0.23, w * 0.275, w * 0.14, 0.087, sand)
    plane(x, y + 0.24 * w, 0.219, 0.04, w * 0.15, limestone)


def bow(w, base, step, white, *, rail=True):
    # Three faces of the oriel return into the stone jambs.
    half = w * 0.257
    for (a, b), (u, d) in pairwise([(-half - 0.434, 0.12), (-half, 0.598), (half, 0.598), (half + 0.434, 0.12)]):
        start = len(vertices)
        span = hypot(u - a, d - b)
        box(0, base + step * 0.5, 0, span, step, 0.23, limestone)
        box(0, base + 0.231, 0.135, span, 0.309, 0.056, "b88b69")
        sash(
            0,
            base + step * 0.527,
            span - 0.15,
            step * 0.638,
            3 if span > 1 else 1,
            3 if white else 0,
            chalk if white else iron,
            0.1,
        )
        for y in (base, base + step):
            box(0, y, 0, span + 0.066, 0.173, 0.345, sand)
        if rail:
            railing(0, base + step + 0.098, span, 0.17)
        move(start, (a + u) / 2, 0, (b + d) / 2, atan2(b - d, u - a))


def upper(i, w, H):
    base = 3.96 if i < 8 else 3.68
    # The roof at 19 in tile 0_0 only reaches the first floor. Close the
    # missing volume back to the first courtyard, inside the party walls.
    if i == 8:
        box(0, (4.44 + H) / 2, -4.26, w - 0.12, H - 4.44, 8.52, "7d503f")
        box(0, H, -4.26, w, 0.15, 8.66, "56504b")
    if i >= 8:
        with finish("Brick"):
            box(0, (base + H) / 2, 0.031, w, H - base, 0.236, ["865342", "a3674f", "895541"][i - 8])
        n = [2, 3, 2][i - 8]
        step = (H - base - 0.32) / n
        for j in range(n):
            y = base + (j + 0.5) * step
            if i == 8:
                for x in row(w - 0.27, 3):
                    sash(x, y, 1.58, step * 0.576, 1, 0, iron)
                    if j == 0:
                        plane(x, y, 0.27, 1.55, step * 0.552, ink)
                        sign("ICI", x, y + 0.05, 0.279, 0.29, 0.12, rose)
                    box(x + 0.884, y, 0.217, 0.138, step * 0.719, 0.247, sand)
            else:
                sash(0, y, w * 0.736, step * 0.52, 3, 0, chalk if i == 9 else iron)
            box(0, y + step * 0.313, 0.19, w, 0.14, 0.23, sand)
        for a in (-1, 1):
            box(a * (w / 2 - 0.1), (H + base) / 2, 0.148, 0.194, H - base, 0.21, limestone if i == 9 else sand)
        cornice(w, H - 0.23)
        return
    col = ["d4c6ac", "ede0c9", "9e4632", "ad4d33", "944130", "b55238", "ad4d36", "a76649"][i]
    with finish("Frame" if i < 2 else "Brick"):
        box(0, (base + H) / 2, 0.021, w, H - base, 0.198, col)
    n = [3, 3, 1, 4, 2, 2, 3, 1][i]
    # The high tile cap at the church end is screened by the gable and
    # a shallow lead-covered attic. Keep the two tall rows of casements.
    top = H - [3.69, 1.43, 2.52, 1.51, 2.3, 2.21, 1.89, 2.51][i]
    step = (top - base) / 2
    box(0, (top + H) / 2, 0.111, w, H - top, 0.073, "575858")
    for x in row(w - 0.39, n):
        span = (w - 0.39) / n
        fw = span * (0.715 if n == 1 else 0.798)
        for j in range(2):
            y = base + step * (0.54 + j)
            h = step * (0.635 if j else 0.714)
            if i in (2, 7) and j == 0:
                bow(w, base, step, i == 7)
                continue
            frame = iron if i in (0, 1, 2) else chalk
            box(x, y, 0.164, fw + 0.38, h + 0.36, 0.117, limestone)
            sash(x, y, fw, h, 3 if n == 1 or i == 3 else 2, 5 if i >= 5 or i == 0 else 0, frame, 0.212)
            if i != 3:
                arc(x, y + h / 2 - 0.024, 0.304, fw / 2 + 0.033, 0.21, 0.129, sand)
                arc(x, y + h / 2 - 0.017, 0.317, fw / 2 + 0.029, 0.22, 0.05, limestone)
                box(x, y + h / 2 + 0.177, 0.261, 0.224, 0.383, 0.169, limestone)
            if (i, j) in ((0, 0), (1, 1), (3, 1), (4, 1), (6, 0)):
                balusters(x, y - h / 2 - 0.695, fw + 0.24)
            if i == 5 and not j:
                railing(x, y - h / 2, fw + 0.135, 0.39)
            if i in (5, 6, 7):
                box(x, y - h / 2 - 0.491, 0.182, fw * 0.76, 0.493, 0.122, limestone if j else col)
                disc(x, y - h / 2 - 0.484, 0.251, 0.169, sand)
    for x in [-1, 1]:
        for j in range(10):
            box(
                x * (w / 2 - 0.105),
                base + step * (j + 0.5) / 5,
                0.171,
                0.224 if j % 2 else 0.366,
                step / 5 - 0.019,
                0.135,
                limestone if i < 2 or j % 2 == 0 else col,
            )
    cornice(w, base - 0.12)
    cornice(w, base + step - 0.15)
    cornice(w, top - 0.125)
    if i in (0, 2, 4, 5):
        extra = H - top - 1.83
        if extra > 0.48:
            box(0, top + extra / 2, 0.132, w * 0.917, extra, 0.096, col)
            sash(0, top + extra * 0.514, w * 0.578, extra * 0.69, 3, 2, iron, 0.214)
        crest(0, top + max(0.11, extra), w - 0.143, col)
    elif i in (1, 7):
        box(0, top + 0.85, 0.176, w * 0.634, 1.675, 0.191, limestone)
        sash(0, top + 0.904, w * 0.507, 1.27, 3, 2, chalk, 0.246)
        arc(0, top + 1.53, 0.357, w * 0.322, 0.52, 0.159, sand)
    else:
        crest(0, top + 0.147, min(w * 0.48, 4.38), col)
        for side in (-1, 1):
            x = side * w * 0.348
            box(x, top + 0.92, 0.116, 1.423, 1.46, 0.262, sand)
            sash(x, top + 0.856, 1.112, 1.08)
            box(x, top + 1.679, 0.161, 1.661, 0.19, 0.758, lead)


def text(label, x, y, z, w, h, col=chalk, angle=0):
    with finish("Counter"):
        sign(label, x, y, z, w, h, col, angle)


def blade(x, y, w, h, col, word, tint=chalk, vertical=False):
    for a in [-1, 1]:
        box(x, y + a * 0.28 * h, 0.475, 0.06, 0.058, 0.607, iron)
    box(x, y, 0.779, 0.124, h, w, col)
    for a in [-1, 1]:
        if vertical:
            for j, c in enumerate(word):
                text(
                    c,
                    x + 0.065 * a,
                    y + h * (0.37 - 0.74 * j / (len(word) - 1)),
                    0.779,
                    w * 0.57,
                    h * 0.67 / len(word),
                    tint,
                    a * pi / 2,
                )
        else:
            text(word, x + 0.065 * a, y, 0.779, w * 0.82, h * 0.33, tint, a * pi / 2)


def case(x, w, door, col, head=3.04, lit=False):
    # Closed glass at the setback. The narrow frames return to the wall
    # either side of the door. Stock can sit between the back and glazing.
    d = 0.125 if door else 0.502
    with finish("Glas"):
        plane(x, head / 2 - 0.063, d, w - 0.028, head + 0.126, "a2b9c9")
    box(x, -0.035, d / 2, w, 0.167, d + 0.05, col)
    if not door:
        box(x, 0.127, d - 0.145, w, 0.171, 0.312, col)
        box(x, head - 0.054, d - 0.15, w, 0.115, 0.319, col)
    else:
        plane(x, head / 2, 0.081, w, head, "202431")
        if lit:
            # Warm back wall, lit shelf ends and recessed spots visible
            # beyond the dark glass. The door itself stays closed.
            with finish("Counter"):
                plane(x, 1.34, 0.084, w - 0.061, 2.68, "483934")
                plane(x, 1.23, 0.085, w * 0.67, 1.99, "302729")
                plane(x, 0.165, 0.086, w - 0.06, 0.33, "846c58")
                for k in range(3):
                    for u in row(w * (0.895 - 0.128 * k), 3):
                        plane(x + u, 2.531 - 0.153 * k, 0.096, 0.073 - 0.013 * k, 0.035, "ffe6be")
                for a in [-1, 1]:
                    for k in range(5):
                        u = x + a * w * 0.383
                        y = 0.47 + k * 0.329
                        plane(u, y, 0.097, w * 0.17, 0.037, "c39d7d")
                        for l in range(3):
                            plane(
                                u + 0.044 * (l - 1),
                                y + 0.096,
                                0.1,
                                0.036,
                                0.139,
                                ["9c6f4a", "7c483a", "c5b495"][(k + l) % 3],
                            )
            if w > 2:
                box(x, 1.2, 0.152, 0.04, 2.4, 0.046, iron)
        box(x, 2.4, 0.15, w, 0.052, 0.045, col)
        for a in (-1, 1):
            box(x + w * 0.434 * a, 1.18, d + 0.065, 0.028, 0.62, 0.045, silver)
        plane(x, 1.51, 0.132, w - 0.125, 0.015, silver)
    for side in (-1, 1):
        box(x + side * (w / 2 - 0.018), head / 2 - 0.074, d / 2, w * 0.013 + 0.036, head + 0.148, d + 0.078, col)


def phones(x, y, w):
    for k in range(5):
        h = y + 0.348 * k
        box(x, h, 0.277, w, 0.04, 0.325, "76777a")
        for a in row(w - 0.11, round(w / 0.175)):
            col = rng.choice([rose, orange, blue, silver, chalk, gold, ink])
            box(x + a, h + 0.134, 0.24, 0.135, 0.224, 0.056, col)
            plane(x + a, h + 0.146, 0.27, 0.112, 0.162, ink)
            plane(x + a, h + 0.16, 0.272, 0.098, 0.091, rng.choice([blue, rose, "4eafb1", "af75de"]))


def shoes(x, w):
    for y in (0.39, 0.875, 1.36):
        box(x, y, 0.246, w, 0.052, 0.406, "caaf82")
        for a in row(w - 0.174, round(w / 0.481)):
            u = x + a
            col = rng.choice(["e3d6c3", "aa3223", "9d7154", "415176"])
            box(u, y + 0.064, 0.313, 0.324, 0.058, 0.115, chalk)
            box(u - 0.069, y + 0.127, 0.299, 0.172, 0.095, 0.117, col)
            box(u + 0.08, y + 0.105, 0.299, 0.155, 0.05, 0.106, col)
            plane(u - 0.014, y + 0.124, 0.36, 0.076, 0.029, chalk)
    if abs(x) > 4:
        plane(x, 2.28, 0.275, w * 0.568, 0.81, red)
        text("SALE", x, 2.286, 0.281, w * 0.407, 0.286)
    else:
        plane(x, 2.284, 0.185, w * 0.934, 1.22, "544135")
        for a in row(w * 0.83, 4):
            box(x + a, 2.523, 0.232, 0.36, 0.069, 0.086, "e4cfaf")


def watch(x, y, z, r, col):
    plane(x, y, z, r * 1.14, r * 4.06, col)
    disc(x, y, z + 0.004, r, silver)
    disc(x, y, z + 0.008, r * 0.826, ink)
    box(x - 0.204 * r, y + 0.166 * r, z + 0.014, r * 0.61, r * 0.085, 0.011, chalk, -0.65)
    box(x + 0.219 * r, y + 0.213 * r, z + 0.014, r * 0.692, r * 0.081, 0.011, chalk, 0.754)


def jewels(x, w, count):
    for j in range(count):
        y = 0.54 + j * 0.476
        box(x, y, 0.22, w, 0.053, 0.364, sand)
        for a in row(w - 0.168, round(w / 0.31)):
            box(x + a, y + 0.137, 0.252, 0.239, 0.237, 0.135, "443738")
            watch(x + a, y + 0.158, 0.329, 0.064, rng.choice([gold, rose, silver]))


def bottles(x, w):
    for j in range(4):
        h = 0.526 + j * 0.417
        box(x, h, 0.289, w, 0.073, 0.323, "d5c1a8")
        for a in row(w - 0.1, round(w / 0.168)):
            col = rng.choice([rose, "efbdd1", "ece3b3", silver, "db9052", "7a3989"])
            height = rng.uniform(0.133, 0.227)
            box(x + a, h + 0.057 + height / 2, 0.208, 0.13, height, 0.114, col)
            plane(x + a, h + 0.112, 0.269, 0.092, 0.057, chalk)
            box(x + a, h + 0.08 + height, 0.208, 0.069, 0.069, 0.074, gold)


def storefront(i, w):
    base = 3.96 if i < 8 else 3.68
    head = [3, 2.7, 2.976, 3.187, 3.35, 3.48, 3.14, 3.055, 2.85, 3.47, 2.921][i]
    col = [iron, blue, ink, ink, iron, ink, "45474e", chalk, "241e23", sand, ink][i]
    box(0, (base - 0.43) / 2, -0.057, w, base + 0.43, 0.243, ink)
    box(0, (base + head) / 2, 0.249, w - 0.013, base - head, 0.553, col)
    for a in (-1, 1):
        box(
            a * (w / 2 - 0.084),
            base / 2 - 0.174,
            0.227,
            0.157,
            base + 0.348,
            0.484,
            limestone if i < 3 or i in (4, 7, 8, 9) else col,
        )
    # Centre and width of door measured relative to this particular span.
    x, width = [
        (0.731, 1.244),
        (-0.151, 1.48),
        (0.037, 1.102),
        (0, 3.51),
        (0.566, 1.714),
        (0, 0),
        (-1.087, 1.3),
        (-0.013, 1.564),
        (-0.43, 2.447),
        (1.085, 1.12),
        (1.346, 1.803),
    ][i]
    left, right = x - width * 0.5, x + width * 0.5
    rim = w / 2 - 0.15
    bays = []
    if i != 5:
        for a, b in [(-rim, left), (right, rim)]:
            if b - a < 0.08:
                continue
            mid = (a + b) * 0.5
            case(mid, b - a, False, col, head)
            bays.append((mid, b - a))
            if i in (0, 1):
                phones(mid, 0.503, b - a)
            if i == 3:
                for u in row(b - a, 2):
                    shoes(mid + u, (b - a) * 0.49)
                box(mid, head * 0.5, 0.515, 0.102, head, 0.056, ink)
        case(x, width, True, col, head, i not in (4, 9))
    if i == 0:
        text("4TS", -0.185, 3.623, 0.533, 1.353, 0.428, orange)
        text("TELECOMSHOP", -0.185, 3.244, 0.534, 1.281, 0.123, orange)
        for k in range(3):
            plane(0.696 + k * 0.125, 3.567, 0.535, 0.113, 0.309 + k * 0.092, orange)
        for a, v in bays:
            plane(a, 0.387, 0.508, v - 0.077, 0.271, orange)
            text("REPAIR", a, 0.387, 0.513, (v - 0.13) * 0.53, 0.145, ink)
        for a in (-1.158, -0.442):
            arc(a, 2.51, 0.51, 0.294, 0.294, 0.031, "bd99e3")
            arc(a, 2.51, 0.51, -0.293, -0.293, -0.031, "bd99e3")
    elif i == 1:
        box(0, 3.459, 0.539, w - 0.26, 0.917, 0.055, "f5f5f0")
        text("Phone", -0.147, 3.474, 0.573, 2.088, 0.574, ink)
        arc(-0.149, 3.464, 0.58, 0.178, 0.158, 0.035, blue)
        for u in (-1.59, 1.574):
            box(u, 3.438, 0.575, 0.318, 0.652, 0.045, iron)
            plane(u, 3.471, 0.598, 0.272, 0.468, "eeece6")
        plane(-0.17, 2.522, 0.196, width + 0.27, 0.35, "492d41")
        text("WELKOM", -0.151, 2.524, 0.206, 1.143, 0.182)
        blade(-1.642, 3.478, 0.351, 1.752, ink, "REPAIR", vertical=True)
    elif i == 2:
        box(0, 3.382, 0.56, w - 0.17, 0.923, 0.152, limestone)
        arc(0, 3.047, 0.648, 1.65, 0.568, 0.153, sand)
        plane(0, 3.242, 0.654, 3.256, 0.427, "edbdbe")
        text("Elisa Nails & Beauty Salon", 0, 3.25, 0.662, 2.949, 0.239, "8c2f42")
        for u in (-1.185, 0, 1.185):
            plane(u, 2.638, 0.54, 1.106, 0.546, "e49889")
            for j in range(4):
                box(u - 0.335 + j * 0.21, 2.658, 0.561, 0.152, 0.345, 0.027, "fae0c3", -0.432)
                box(u - 0.284 + j * 0.21, 2.767, 0.58, 0.118, 0.123, 0.021, red, -0.432)
        text("Nails Salon", -1.19, 2.113, 0.525, 0.796, 0.145)
        for a, v in bays:
            bottles(a, v - 0.06)
    elif i == 3:
        for a in [-1, 1]:
            box(a * 1.864, 1.557, 0.333, 0.311, 3.53, 0.687, ink)
            blade(a * 5.887, 6.778, 1.095, 4.573, red, "BR!STOL", vertical=True)
        box(0, 3.623, 0.541, 3.022, 1.428, 0.234, red)
        text("BR!STOL", 0, 3.758, 0.664, 2.497, 0.394)
        text("it's fun to find", 0, 3.323, 0.664, 1.246, 0.143)
        plane(0, 2.482, 0.196, 3.338, 0.263, ink)
    elif i == 4:
        box(0, 3.636, 0.533, w - 0.152, 0.545, 0.064, sand)
        for u in (-1.04, -0.23, 0.618):
            box(u, 1.68, 0.527, 0.064, 3.423, 0.05, iron)
        text("9", 1.58, 1.724, 0.495, 0.093, 0.149, ink)
    elif i == 5:
        # The August panorama shows the blind shut within a printed surround.
        box(0, 1.656, 0.324, w - 0.56, 3.72, 0.23, "7a8584")
        for k in range(41):
            box(0, 0.01 + k * 0.085, 0.445, w - 0.596, 0.016, 0.018, "4f5c60")
        text("Sugar Rush", 0, 3.691, 0.533, 1.56, 0.331, "fa9c8c")
        for side in (-1, 1):
            u = side * (w / 2 - 0.195)
            box(u, 1.62, 0.414, 0.406, 3.74, 0.243, ink)
            for k in range(9):
                y = 0.278 + k * 0.37
                tint = rng.choice([gold, rose, red, "f28f64", "72a6e2"])
                disc(u, y, 0.549, 0.113, tint, 10)
                for a in (-1, 1):
                    box(u + a * 0.126, y, 0.543, 0.089, 0.118, 0.015, tint, 0.58)
                if k % 3 == 0:
                    text("POP", u, y, 0.561, 0.189, 0.07, ink)
                disc(u + 0.123, y + 0.155, 0.547, 0.027, chalk, 6)
            for k in range(4):
                disc(side * (1.027 + k * 0.298), 3.7, 0.54, 0.092, [gold, blue, red, rose][k], 8)
    elif i == 6:
        text("Time 2", -1.584, 3.657, 0.535, 1.403, 0.29)
        text("Juwelen    Horloges", -1.584, 3.328, 0.535, 2.797, 0.166)
        blade(-3.05, 3.39, 0.656, 0.625, iron, "Time 2")
        a, v = bays[0]
        jewels(a, v, 4)
        a, v = bays[1]
        box(a, 1.554, 0.523, 0.1, 3.108, 0.061, col)
        plane(a, 2.492, 0.544, v - 0.122, 1.057, "cf5689")
        disc(a - 1.304, 2.504, 0.552, 0.285, ink)
        text("ice", a - 1.304, 2.522, 0.557, 0.382, 0.154)
        for u in (-0.457, 0.267, 1.004):
            watch(a + u, 2.493, 0.554, 0.242, ink)
        jewels(a, v, 2)
    elif i == 7:
        text("claire's", 0, 3.493, 0.536, 2.348, 0.526, "682858")
        for (u, v), tint, label in zip(bays, ["89af83", "cd5094"], ["PIERCING", "SALE"]):
            bottles(u, v)
            plane(u, 1.839, 0.51, v - 0.133, 0.832, tint)
            text(label, u, 1.84, 0.522, v - 0.283, 0.18)
    elif i == 8:
        text("ICI PARIS XL", 0, 3.269, 0.534, 4.07, 0.416, rose)
        for u, v in bays:
            bottles(u, v)
        plane(2.093, 1.364, 0.504, 1.098, 2.592, "ddc4ab")
        text("BURBERRY", 2.096, 2.353, 0.511, 0.947, 0.165, ink)
        plane(2.088, 1.341, 0.519, 0.713, 0.913, "e1a98a")
        plane(2.088, 1.922, 0.522, 0.513, 0.25, ink)
        text("GODDESS", 2.096, 1.414, 0.526, 0.599, 0.102, ink)
        plane(-2.161, 1.68, 0.508, 0.72, 0.949, "38202c")
        text("BEAUTY", -2.161, 1.669, 0.519, 0.59, 0.131)
    elif i == 9:
        plane(-0.555, 1.65, 0.514, 2.123, 0.614, "f1eadb")
        plane(-0.555, 1.754, 0.516, 2.122, 0.347, "d4552c")
        text("TE KOOP", -0.555, 1.759, 0.519, 1.562, 0.236)
        text("FACTUM", -0.555, 1.458, 0.519, 0.894, 0.133, "c4482a")
        blade(0.465, 5.513, 1.106, 0.95, "d4552c", "TE KOOP")
    else:
        box(0.029, 3.329, 0.544, 4.154, 0.58, 0.056, "eeece7")
        text("LagoMkind", 0, 3.252, 0.58, 1.092, 0.153, ink)
        plane(0, 3.126, 0.583, 1.116, 0.016, ink)
        for side in (-1, 1):
            box(side * 0.106, 3.43, 0.585, 0.014, 0.29, 0.012, ink, -side * 0.812)
            for k in range(3):
                box(side * (0.076 + 0.054 * k), 3.49, 0.586, 0.012, 0.143, 0.01, ink, side * (0.525 - k * 0.183))
        arc(0, 3.417, 0.588, 0.232, 0.164, 0.009, ink)
        for k in range(3):
            box(-1.727 + k * 0.798, 2.635, 0.174, 0.017, 0.571, 0.021, iron)
            turned(-1.727 + k * 0.798, 2.251, 0.174, [(0, 0.149), (0.186, 0.056)], gold, 7)
        text("Special", -1.19, 1.994, 0.517, 1.368, 0.236, rose)
        box(1.98, 1.318, 0.227, 0.727, 1.675, 0.431, iron)
        for k in range(7):
            plane(1.981, 0.699 + k * 0.203, 0.445, 0.529, 0.053, lead)
            plane(2.116, 0.74 + k * 0.203, 0.447, 0.104, 0.047, chalk)
        # The green trestle bench sits just below the shop window.
        for u in (-1.747, 0.224):
            for d in (0.596, 0.845):
                box(u, 0.173, d, 0.061, 0.551, 0.058, "335744")
            box(u, 0.378, 0.72, 0.059, 0.068, 0.398, "335744")
        for j in range(3):
            box(-0.769, 0.443, 0.598 + j * 0.125, 2.43, 0.078, 0.115, "b57e52")


@contextmanager
def elevation(plan, start, end, grade):
    """Anchor a façade between two wall ends, including its glass and letters."""
    a, b = start
    u, d = end
    offsets = {k: len(v[0]) for k, v in batches.items()}
    with finish("Frame"):
        yield hypot(u - a, d - b)
    for key, (vs, _, _, _) in batches.items():
        first = offsets.get(key, 0)
        vertices.extend(vs[first:])
        move(0, (a + u) / 2 - plan["centre"], grade - plan["grade"], (b + d) / 2, atan2(b - d, u - a))
        vs[first:] = vertices
        vertices.clear()


def export(file):
    for key, (vs, fs, cs, ss) in batches.items():
        vertices.extend(vs)
        faces.extend(fs)
        colours.extend(cs)
        smooth.extend(ss)
        save(file + "_" + key)

    for mesh in bpy.data.meshes:
        if mesh.users and mesh.validate():
            raise ValueError(f"Invalid mesh {mesh.name}")

    bpy.ops.export_scene.gltf(
        filepath=str(here.parent / f"static/game/{file}.glb"),
        export_format="GLB",
        export_yup=True,
        export_vertex_color="ACTIVE",
        export_materials="NONE",
    )


if __name__ == "__main__":
    survey = json.loads((here.parents[2] / "shared/diestWest.json").read_text())
    for i, (start, end) in enumerate(pairwise(survey["joints"])):
        _, _, grade, eave = survey["fronts"][i]
        with elevation(survey, start, end, grade) as w:
            upper(i, w, eave - grade)
            storefront(i, w)
    export("DiestWest")
