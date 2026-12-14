"""Kasteelpark Arenberg. Local Y up, looking from the lawn along -Z.
The front wall is 74 metres long. The place() helper rotates pieces on
the actual courtyard and river walls. Repeated pieces are instanced at load.
"""

from pathlib import Path
from math import cos, sin, pi, atan2, hypot, sqrt
from random import Random
import sys, bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, loft, turned, oval, save, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
tau = pi * 2
rng = Random(1783)
clay = "a1553a"
rust = "904931"
buff = "d1bd98"
sand = "c2a883"
pale = "edd8b0"
dark = "3b3031"
grey = "776e62"
iron = "242e33"
glass = "364e5f"
oak = "593119"
slate = "374352"
ridge = "53606d"
gilt = "f6b83c"
placements = {}


def stamp(name, x, y, z, yaw=0, w=1, h=1, d=1):
    placements.setdefault(name, []).extend(round(q, 5) for q in (x, y, z, yaw, w, h, d))


def part(name):
    save(name)


def place(start, x, y, z, yaw):
    c, s = cos(yaw), sin(yaw)
    for i in range(start, len(vertices)):
        a, b, t = vertices[i]
        vertices[i] = (x + a * c - b * s, -z + a * s + b * c, y + t)


def block(x, y, z, w, h, d, col, turn=0):
    box(0, 0, 0, w, h, d, col)
    place(len(vertices) - 8, x, y, z, turn)


def spire(x, y, z, r, h, c, n=8):
    turned(x, y, z, [(0, r), (0.12 * h, r * 1.04), (0.94 * h, 0.032 * r), (h, 0.026 * r)], c, n)


def disc(x, y, z, r, t, col, n=14):
    rod((x, y, z - t / 2), (x, y, z + t / 2), r, col, n)


def arch(x, y, z, r, t, col, n=14, depth=0.16):
    for k in range(n):
        a, b = pi * k / n, pi * (k + 1) / n
        pts = [
            (x + rr * cos(w), y + rr * sin(w), zz)
            for zz in (z, z + depth)
            for w, rr in ((a, r), (a, r + t), (b, r + t), (b, r))
        ]
        add(pts, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], col)


def roof(x, y, z, w, d, h, hip, angle=0):
    i = len(vertices)
    a = w * 0.5
    b = d * 0.5
    add(
        [(-a, 0, b), (a, 0, b), (a, 0, -b), (-a, 0, -b), (-a + hip, h, 0), (a - hip, h, 0)],
        [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4), (3, 2, 1, 0)],
        slate,
    )
    box(0, h, 0, w - hip * 2 + 0.24, 0.185, 0.24, ridge)
    for side in (-1, 1):
        for s in (-1, 1):
            rod((a * side, 0, b * s), ((a - hip) * side, h, 0), 0.079, ridge, 6)
        box(0, -0.055, b * side, w, 0.19, 0.143, iron)
    place(i, x, y, z, angle)


# Split the main range at the passage. The asymmetric court wings follow
# the skew of the stonework in the surveyed building tile.
for lo, hi in [(-32, 5.13), (9.27, 32)]:
    x = (lo + hi) / 2
    box(x, 5.63, -4.51, hi - lo, 14.18, 13.16, clay)
for lo, hi in [(-37.45, -27.12), (27.12, 37.45)]:
    x = (lo + hi) / 2
    box(x, 9.37, -3.772, hi - lo, 23.82, 13.08, rust)
box(7.2, 8.94, -4.51, 4.14, 7.56, 13.16, clay)
# Additional wall at the court and wings. In each piece the first and
# last faces have their own windows following the angle of the stone.
wings = [
    (-33.52, -61.36, 51.57, 10.08, 9.49, -1.581, 12),
    (37.5, -9.81, 10.49, 7.52, 9.71, 1.57, 2),
    (37.8, -33.5, 23.6, 7.74, 9.71, 1.556, 5),
    (37.76, -56.9, 72.19, 8.48, 9.23, pi - 0.081, 16),
    (-35.61, -60.72, 22.64, 16.58, 10.71, -1.54, 5),
    (-38.78, -45.42, 20.8, 8.12, 7.96, -1.567, 5),
]


# A local wall starts at (u,d) with the exterior towards local +Z.
def wingpoint(u, d, a, x, z):
    return u + cos(a) * x + sin(a) * z, d - sin(a) * x + cos(a) * z


for j, (u, d, w, th, h, a, n) in enumerate(wings):
    x, z = wingpoint(u, d, a, w / 2, -th / 2)
    block(x, (h - 1.6) / 2, z, w, h + 1.6, th, clay if j % 2 == 0 else rust, a)
    for f in (0, 1):
        for k in range(n):
            t = (k + 0.5) * w / n
            xx, zz = wingpoint(u, d, a, t, 0.05 if not f else -th - 0.05)
            if j == 5 and not f:
                continue
            for y in (1.23, 5.21):
                stamp("Kruisraam", xx, y, zz, a + f * pi, 0.92, 0.79 if h > 8.5 else 0.65)
            if k % 2 == 0:
                xx, zz = wingpoint(u, d, a, t, -1.42 if not f else -th + 1.42)
                stamp("Dakraam", xx, h, zz, a + f * pi, 0.88, 0.92, 0.92)
for x, z, w, d, h in [
    (-31, -65, 9.24, 10.52, 13),
    (-17.9, -57.2, 9.4, 13.4, 11.07),
    (-13.1, -48.9, 10.51, 6.17, 8.85),
]:
    box(x, h / 2 - 0.6, z, w, h + 1.2, d, clay)
for lo, hi in [(-24, 5.13), (9.27, 30.23)]:
    box((lo + hi) / 2, 5.77, -11.62, hi - lo, 13.89, 2.1, clay)
box(7.2, 8.94, -11.62, 4.14, 7.56, 2.1, clay)
# Church-like stepped gable and central clock turret behind it.
for i in range(7):
    box(-11.86, 13.23 + i * 1.08, 1.27, 8.73 - 1.21 * i, 1.13, 2.64, rust)
box(-11.86, 17.99, -9.6, 3.8, 11.0, 3.5, clay)
for u in (-26.5, -15.31, -8.39, 17.78, 25.89):
    box(u, 19.564, -5.01, 0.92, 3.42, 1.37, rust)
part("Baksteen")

# Slate roofs and caps. The corner towers change from a steep square
# hip to a narrow lantern neck, then the bulb and gilded vane.
roof(0, 12.76, -5.21, 58.47, 15.38, 7.89, 1.46)
for j, (u, d, w, th, h, a, n) in enumerate(wings):
    x, z = wingpoint(u, d, a, w / 2, -th / 2)
    roof(x, h, z, w + 0.68, th + 0.85, th * 0.59, min(w * 0.27, th * 0.38), a)
for x, z, w, d, h in [
    (-31, -65, 9.24, 10.52, 13),
    (-17.9, -57.2, 9.4, 13.4, 11.07),
    (-13.1, -48.9, 10.51, 6.17, 8.85),
]:
    roof(x, h, z, w + 0.55, d + 0.6, 5.54, w * 0.4)
roof(-11.86, 23.49, -9.6, 4.5, 4.34, 2.7, 2.20)
for s in (-1, 1):
    x = s * 32.285
    z = -3.77
    roof(x, 21.31, z, 10.98, 13.76, 8.54, 5.45)
    turned(
        x,
        28.27,
        z,
        [
            (0, 1.16),
            (0.54, 1.29),
            (0.78, 1.06),
            (1.6, 1.04),
            (1.72, 1.19),
            (2.07, 1.62),
            (2.72, 1.95),
            (3.62, 2.03),
            (4.33, 1.99),
            (5.15, 1.56),
            (5.94, 0.7),
            (6.12, 0.416),
            (6.56, 0.354),
        ],
        slate,
        24,
    )
    for i in range(12):
        a = i * tau / 12
        prev = None
        for y, r in [
            (30.01, 1.21),
            (30.39, 1.63),
            (31, 1.96),
            (31.89, 2.05),
            (32.6, 2.015),
            (33.42, 1.57),
            (34.21, 0.712),
        ]:
            p = (x + r * cos(a), y, z + r * sin(a))
            if prev:
                rod(prev, p, 0.043, ridge, 5)
            prev = p
    for j in (-1, 1):
        for k in (-1, 1):
            spire(x + j * 5.02, 21.22, z + k * 6.27, 0.33, 1.83, iron)
part("Leien")

# Cornices, plinths, alternating ashlar quoins and the gilded eagles.
for y, h in [(0, 0.69), (5.19, 0.128), (12.47, 0.24), (12.66, 0.25)]:
    for x, w in [(-12.2, 34.49), (19.39, 20.36)] if y < 5.2 else [(0, 57.56)]:
        box(x, y, 2.11, w, h, 0.29, buff)
    if y > 5.2:
        box(0, y, -12.734, 55.24, h, 0.31, buff)
for j, (u, d, w, th, h, a, n) in enumerate(wings):
    x, z = wingpoint(u, d, a, w / 2, -th / 2)
    for top, dh in [(h - 0.22, 0.39), (h - 0.56, 0.1), (4.68, 0.125), (0.16, 0.76)]:
        block(x, top, z, w + 0.16, dh, th + 0.31, buff, a)
for s in (-1, 1):
    x = s * 32.285
    for y, h in [(0.15, 0.83), (5.11, 0.22), (11.58, 0.22), (16.09, 0.22), (20.87, 0.31), (21.22, 0.19)]:
        box(x, y, -3.77, 10.76, h, 13.39, buff)
    for k in (-1, 1):
        for j in (-1, 1):
            stamp("Hoek", x + 5.16 * k, 0, -3.77 + 6.53 * j, 0)
    for k in range(4):
        a = k * pi * 0.5
        for j in (-1, 1):
            for y, h in [(1.07, 1.04), (6.05, 1.41), (12.25, 1.03), (16.84, 1.01)]:
                if y == 1.07 and j == -1:
                    continue
                xx, zz = wingpoint(x, -3.77, a, 1.73 * j, 6.59 if k % 2 == 0 else 5.23)
                stamp("Kruisraam", xx, y, zz, a, 1.14, h)
        xx, zz = wingpoint(x, -3.77, a, 0, 5.43 if k % 2 == 0 else 4.65)
        stamp("Dakkapel", xx, 21.08, zz, a, 1.18, 1.19, 1.24)
    # Pinions, open beak and forked tail of the two eagles.
    rod((x, 34.2, -3.77), (x, 36.16, -3.77), 0.082, gilt)
    oval(x, 34.98, -3.77, 0.359, 0.414, 0.36, gilt)
    oval(x, 35.86, -3.77, 0.25, 0.409, 0.22, gilt)
    for j in (-1, 1):
        for k in range(5):
            rod((x, 35.79, -3.76), (x + j * (0.44 + k * 0.093), 36.56 - k * 0.126, -3.77), 0.078, gilt)
        rod((x, 36.05, -3.78), (x + j * 0.22, 36.36, -3.77), 0.116, gilt)
        oval(x + j * 0.22, 36.36, -3.77, 0.161, 0.126, 0.112, gilt)
        rod((x, 35.64, -3.77), (x + j * 0.33, 35.32, -3.78), 0.081, gilt)
for y in (20.88, 21.17):
    for u in (-26.5, -15.31, -8.39, 17.78, 25.89):
        box(u, y, -5.01, 1.08, 0.14, 1.57, buff)
for i in range(7):
    box(-11.86, 13.733 + i * 1.08, 1.21, 8.937 - 1.21 * i, 0.168, 3.06, pale)
    for s in (-1, 1):
        box(-11.86 + s * (4.303 - 0.605 * i), 13.227 + i * 1.08, 2.62, 0.24, 1.092, 0.32, buff)
# Stair wing in the inner court. Pale string courses, glazed bays,
# a timber double door and a fanlight facing the passage.
for y, h in [(0.24, 0.52), (4.18, 0.19), (8.44, 0.14), (8.69, 0.325)]:
    box(-13.1, y, -48.9, 10.74, h, 6.48, buff)
for s in (-1, 1):
    for k in range(16):
        box(-13.1 + 5.073 * s, 0.637 + k * 0.489, -45.756, 0.497 + k % 2 * 0.389, 0.48, 0.221, buff)
    stamp("Kruisraam", -13.1 + s * 3.097, 0.99, -45.79, 0, 0.92, 0.886)
    stamp("Kruisraam", -13.1 + s * 3.097, 4.89, -45.79, 0, 0.92, 0.935)
    box(-13.1 + s * 1.224, 1.441, -45.711, 0.39, 2.947, 0.53, buff)
    for k in range(6):
        box(-13.1 + s * (0.088 + k * 0.17), 1.473, -45.627, 0.155, 2.624, 0.301, oak)
    for y in (0.649, 2.28):
        box(-13.1 + s * 0.572, y, -45.421, 0.898, 0.095, 0.102, iron)
    oval(-13.1 + s * 0.198, 1.466, -45.396, 0.089, 0.092, 0.084, gilt)
stamp("Kruisraam", -13.1, 4.89, -45.79, 0, 1.19, 0.935)
disc(-13.1, 2.788, -45.611, 1.079, 0.101, glass, 24)
arch(-13.1, 2.788, -45.896, 1.071, 0.358, buff, 19, 0.467)
for k in range(7):
    a = pi * k / 6
    rod((-13.1, 2.788, -45.47), (-13.1 + 1.062 * cos(a), 2.788 + 1.062 * sin(a), -45.47), 0.048, pale)
# Clock dial
for r, z, c in [(1.47, -7.76, buff), (1.28, -7.64, dark), (1.16, -7.6, pale)]:
    disc(-11.86, 22.02, z, r, 0.14, c, 32)
for k in range(12):
    a = tau * k / 12
    box(-11.86 + sin(a), 22.02 + cos(a), -7.5, 0.073, 0.194, 0.054, dark, -a)
for a in [0.908, -1.123]:
    rod((-11.86, 22.02, -7.463), (-11.86 + sin(a), 22.02 + cos(a), -7.463), 0.062, iron)
spire(-11.86, 25.71, -9.6, 0.295, 2.353, iron)
part("Kalksteen")
for i in range(40):
    box(0, 0.27 + i * 0.52, 0, 0.745 if i % 2 else 1.21, 0.494, 1.2 if i % 2 else 0.75, buff if i % 4 else sand)
part("Hoek")

# Glazed ranges with sandstone crosses. Ground floor windows are smaller
# than the double-height salons in the chapel wing.
for i, x in enumerate(
    [-25.51, -22.79, -20.01, -17.28, -7.04, -4.12, -1.21, 1.66, 7.2, 12.85, 15.77, 18.75, 22.26, 25.24]
):
    if i < 4:
        stamp("Kruisraam", x, 5.51, 2.088, 0, 0.92, 1.86)
        stamp("Kruisraam", x, 1.98, 2.087, 0, 0.73, 0.573)
    elif i != 8:
        stamp("Kruisraam" if i > 11 else "Rondboog", x, 6.57, 2.088, 0, 1.009, 1.23)
        stamp("Kruisraam", x, 1.92, 2.089, 0, 0.812, 0.878)
    else:
        stamp("Kruisraam", x, 6.45, 2.09, 0, 1.23, 1.36)
    if i == 8:
        continue
    stamp(
        "Dakkapel" if i >= 4 else "Dakraam",
        x,
        12.68,
        1.42 if i >= 4 else 1.24,
        0,
        0.932 if i >= 4 else 0.816,
        1.116 if i >= 4 else 0.94,
    )
for i in range(-7, 10):
    x = i * 2.99 - 0.3
    if abs(x - 7.2) > 2.58:
        stamp("Kruisraam", x, 1.08, -12.792, pi, 1, 1.07)
    stamp("Kruisraam", x, 6.759, -12.792, pi, 1.02, 1.35)
    if i % 2 == 0:
        stamp("Dakraam", x, 12.725, -11.93, pi)
for s in (-1, 1):
    stamp("Kruisraam", -11.86 + 2.687 * s, 13.43, 2.609, 0, 0.76, 0.98)
    stamp("Kruisraam", -11.86 + 2.687 * s, 6.201, 2.155, 0, 0.84, 1.55)
stamp("Kruisraam", -11.86, 15.773, 2.609, 0, 0.76, 0.97)
stamp("Kruisraam", -11.86, 1.292, 2.15, 0, 1.19, 0.96)


def opening(rnd):
    box(0, 1.461, 0.091, 1.548, 2.931, 0.207, dark)
    box(0, 1.469, 0.217, 1.396, 2.864, 0.066, glass)
    for s in (-1, 1):
        box(0.797 * s, 1.445, 0.171, 0.171, 3.012, 0.29, buff)
        box(0.705 * s, 1.458, 0.279, 0.062, 2.887, 0.062, dark)
        for k in range(3):
            box(0.888 * s, 0.434 + k * 1.03, 0.124, 0.189, 0.256, 0.242, sand)
    for y in (0.502, 1, 1.499, 2.39):
        box(0, y, 0.27, 1.395, 0.028, 0.03, pale)
    for x in (-0.335, 0.335):
        box(x, 1.423, 0.274, 0.021, 2.867, 0.035, pale)
    box(0, 1.919, 0.328, 1.561, 0.154, 0.191, buff)
    box(0, 1.46, 0.325, 0.135, 2.932, 0.169, buff)
    box(0, 0.004, 0.235, 1.979, 0.176, 0.481, buff)
    if rnd:
        arch(0, 2.836, 0.038, 0.679, 0.225, buff, 16, 0.22)
        box(0, 2.782, 0.319, 1.531, 0.142, 0.156, buff)
        disc(0, 2.836, 0.222, 0.706, 0.046, glass, 24)
        for k in range(1, 6):
            a = pi * k / 6
            rod((0, 2.836, 0.266), (0.703 * cos(a), 2.836 + 0.703 * sin(a), 0.266), 0.026, pale)
        box(0, 3.651, 0.208, 0.219, 0.31, 0.334, pale)
    else:
        box(0, 2.953, 0.202, 1.883, 0.211, 0.284, buff)
        box(0, 3.132, 0.131, 1.712, 0.113, 0.17, sand)


for name in ["Kruisraam", "Rondboog"]:
    opening(name == "Rondboog")
    part(name)


def dormer(carved):
    box(0, 0.982, -1.385, 1.563, 2.033, 3.085, rust if carved else ridge)
    box(0, 0.978, 0.179, 1.06, 1.657, 0.149, glass)
    for s in (-1, 1):
        box(0.596 * s, 1.044, 0.269, 0.158, 1.831, 0.206, buff)
        box(0.255 * s, 1.021, 0.285, 0.031, 1.633, 0.04, pale)
    for y in (0.53, 0.94, 1.43):
        box(0, y, 0.284, 1.063, 0.041, 0.045, pale)
    box(0, 0.924, 0.301, 0.109, 1.806, 0.113, pale)
    box(0, 1.951, 0.252, 1.943, 0.201, 0.433, buff)
    roof(0, 2.08, -1.33, 1.87, 3.379, 1.093, 0.912)
    if carved:
        box(0, 2.32, 0.113, 1.524, 0.739, 0.416, clay)
        box(0, 2.609, 0.337, 1.817, 0.069, 0.267, buff)
        for s in (-1, 1):
            box(s * 0.834, 2.293, 0.296, 0.238, 0.722, 0.27, buff)
            spire(s * 0.834, 2.623, 0.296, 0.122, 0.668, grey)
            disc(s * 0.533, 2.315, 0.396, 0.193, 0.163, pale)
            disc(s * 0.533, 2.315, 0.489, 0.119, 0.047, rust)
        disc(0, 2.916, 0.363, 0.389, 0.137, buff)
        disc(0, 2.916, 0.465, 0.246, 0.094, glass)
        spire(0, 3.196, 0.244, 0.117, 0.591, iron)


for name in ["Dakkapel", "Dakraam"]:
    dormer(name == "Dakkapel")
    part(name)
# Lunette in the roof, with radial glazing bars.
disc(7.2, 12.934, 1.43, 2.119, 0.16, glass, 36)
arch(7.2, 12.934, 1.566, 2.039, 0.137, pale, 22)
for k in range(1, 8):
    a = pi * k / 8
    rod((7.2, 12.934, 1.637), (7.2 + 2.04 * cos(a), 12.934 + 2.04 * sin(a), 1.637), 0.035, iron)
box(7.2, 12.89, 1.671, 4.355, 0.129, 0.247, buff)

# Projecting oriel and tracery. The bay wraps around five faces and
# tapers into a tall octagonal spire in front of the stepped gable.
bx = -11.86
turned(
    bx,
    4.1,
    2.132,
    [
        (0, 0.36),
        (0.69, 1.03),
        (1.152, 2.105),
        (1.84, 2.468),
        (2.3, 2.521),
        (2.55, 2.404),
        (3.134, 2.409),
        (3.24, 2.57),
        (3.386, 2.422),
        (8.56, 2.318),
        (8.754, 2.56),
        (9.02, 2.53),
    ],
    buff,
    10,
)
spire(bx, 13.084, 2.132, 2.506, 6.486, slate, 10)
for k in range(5):
    a = (k - 2) * pi / 5
    i = len(vertices)
    box(0, 8.981, 2.34, 1.184, 3.08, 0.248, glass)
    for s in (-1, 1):
        box(0.612 * s, 9.156, 2.519, 0.144, 3.654, 0.238, pale)
        rod((0.625 * s, 10.899, 2.519), (0, 12.293, 2.519), 0.104, pale)
        rod((0.447 * s, 10.527, 2.517), (0, 11.424, 2.519), 0.049, pale)
        for j in range(4):
            oval(0.516 * s - j * 0.116 * s, 11.27 + 0.338 * j, 2.532, 0.142, 0.129, 0.115, pale, 7)
        rod((0.269 * s, 7.64, 2.516), (0.269 * s, 10.58, 2.516), 0.033, pale)
    disc(0, 10.729, 2.382, 0.546, 0.166, glass)
    disc(0, 11.544, 2.437, 0.208, 0.113, glass)
    box(0, 8.961, 2.518, 0.109, 3.067, 0.183, pale)
    for y in (8.33, 9.21, 10.225):
        box(0, y, 2.539, 1.229, 0.059, 0.095, pale)
    for y, r, t, col in [(6.33, 0.532, 2.509, sand), (6.33, 0.379, 2.629, buff), (6.38, 0.222, 2.753, pale)]:
        disc(0, y, t, r, 0.148, col)
    place(i, bx, 0, 2.132, a)
for k in range(6):
    a = (k - 2.5) * pi / 5
    x, z = bx + 2.504 * sin(a), 2.132 + 2.504 * cos(a)
    for y, r, h, col in [
        (4.959, 0.163, 7.97, buff),
        (7.062, 0.295, 0.25, pale),
        (11.77, 0.346, 0.26, pale),
        (12.225, 0.222, 1.297, buff),
    ]:
        rod((x, y, z), (x, y + h, z), r, col)
    spire(x, 13.088, z, 0.309, 2.512, grey)
    oval(x, 15.526, z, 0.103, 0.155, 0.103, gilt)
for x in [bx - 3.396, bx + 3.396, bx]:
    yy = 15.217 if x != bx else 20.628
    spire(x, yy, 2.766, 0.393, 2.814, grey)
    oval(x, yy + 2.731, 2.766, 0.143, 0.197, 0.143, gilt)
part("Erker")

# An open sandstone gate, portico balcony and vaulted carriageway.
for z in [2.089, -12.806]:
    i = len(vertices)
    for s in (-1, 1):
        for k in range(10):
            box(2.638 * s, 0.271 + k * 0.487, 0.343, 1.152, 0.469, 0.824, buff if k % 2 else sand)
            box(3.017 * s, 0.274 + k * 0.487, 0.797, 0.59, 0.471, 0.201, pale if k % 2 else buff)
        box(2.638 * s, 0.267, 0.441, 1.381, 0.564, 1.104, grey)
        box(2.638 * s, 4.134, 0.656, 1.387, 0.237, 0.882, pale)
        box(1.979 * s, 2.269, -0.22, 0.141, 5.271, 0.479, oak)
        for k in range(6):
            box(1.899 * s, 2.114, -0.244 - k * 0.27, 0.097, 4.282, 0.258, oak)
        for y in (0.81, 2.664, 3.971):
            box(1.839 * s, y, -0.883, 0.051, 0.107, 1.624, iron)
    for k in range(17):
        x = (k - 8) * 0.25
        y = 4.045 + 0.631 * sqrt(max(0, 1 - (x / 2.134) ** 2))
        box(x, (5.34 + y) / 2, 0.324, 0.255, 5.34 - y, 0.802, pale if k == 8 else buff if k % 2 else sand)
    for y, w, h, d in [
        (5.303, 6.953, 0.32, 1.51),
        (5.567, 7.304, 0.192, 1.766),
        (5.776, 7.054, 0.182, 1.657),
        (6.755, 6.837, 0.154, 0.234),
    ]:
        box(0, y, 1 if y > 6 else 0.399, w, h, d, buff)
    for j in range(-10, 11):
        turned(
            j * 0.32,
            5.82,
            1,
            [(0, 0.105), (0.219, 0.114), (0.406, 0.071), (0.651, 0.118), (0.794, 0.064), (0.88, 0.138)],
            buff,
            6,
        )
    place(i, 7.2, 0, z, 0 if z > 0 else pi)
box(7.2, -0.038, -4.991, 4.273, 0.721, 16.53, grey)
for s in (-1, 1):
    box(7.2 + 2.038 * s, 2.46, -5.274, 0.173, 5.468, 14.856, sand)
    for y in (0.66, 3.91):
        box(7.2 + 1.97 * s, y, -5.28, 0.201, 0.184, 14.88, buff)
for j in range(13):
    x = (j - 6) * 0.32
    box(7.2 + x, 4.997 - 0.184 * x * x, -5.32, 0.346, 0.531, 14.927, grey)
for z in [-11.66, -7.06, -2.46, 1.21]:
    for s in (-1, 1):
        box(7.2 + 1.836 * s, 2.048, z, 0.157, 3.856, 0.273, buff)
        box(7.2 + 1.834 * s, 3.812, z, 0.258, 0.234, 0.374, pale)
        box(7.2 + 1.745 * s, 2.583, z, 0.231, 0.463, 0.265, iron)
        box(7.2 + 1.745 * s, 2.634, z, 0.259, 0.297, 0.292, "ffd481")
    for j in range(13):
        x = (j - 6) * 0.303
        box(7.2 + x, 4.831 - 0.184 * x * x, z, 0.351, 0.271, 0.33, buff)
part("Poort")

# The rear turret faces the court, with a gilded dial and two hands.
for y in [19.268, 22.991, 23.397]:
    box(-11.86, y, -9.6, 4.012, 0.153, 3.763, buff)
disc(-11.86, 21.21, -11.418, 1.359, 0.167, buff, 36)
disc(-11.86, 21.21, -11.574, 1.211, 0.154, slate, 36)
for k in range(12):
    a = k * pi / 6
    rod(
        (-11.86 + 0.92 * sin(a), 21.21 + 0.92 * cos(a), -11.71),
        (-11.86 + 1.12 * sin(a), 21.21 + 1.12 * cos(a), -11.71),
        0.054,
        "ffd364",
    )
for a, r in [(0.968, 0.741), (-1.073, 0.968)]:
    rod((-11.86, 21.21, -11.71), (-11.86 + r * sin(a), 21.21 + r * cos(a), -11.71), 0.052, "ffd364")
# Front moat with a bridge leading into the passage. Keep the two
# approaches at grade. Surface height is matched to the terrain at load.
for lo, hi in [(-37.39, 5.067), (9.333, 37.34)]:
    x = (lo + hi) * 0.5
    for z in [4.23, 11.31]:
        box(x, -0.238, z, hi - lo, 1.284, 0.457, grey)
        box(x, 0.419, z, hi - lo, 0.149, 0.56, sand)
    for u in [lo, hi]:
        box(u, 0.04, 7.77, 0.385, 0.817, 7.19, grey)
        box(u, 0.468, 7.77, 0.496, 0.102, 7.32, buff)
    for j in range(int((hi - lo) / 0.886)):
        stamp(
            "Haag", lo + 0.453 + j * 0.886, 0.459, 11.249, rng.random() * 0.212, 1, rng.uniform(0.72, 1.11), 0.758
        )
    for j in range(int((hi - lo) / 1.53)):
        stamp(
            "Haag",
            lo + 0.767 + j * 1.53,
            0.027,
            3.719,
            rng.uniform(-0.24, 0.24),
            1.58,
            rng.uniform(0.78, 1.6),
            1.18,
        )
    for j in range(int((hi - lo) / 2.6)):
        stamp("Lis", lo + 1.1 + j * 2.6, 0.211, 10.719, rng.random() * tau)
for end, sgn in [(11.71, 1), (-13.29, -1)]:
    for i in range(3):
        box(7.2, 0.145 - 0.132 * i, end + sgn * 0.326 * i, 4.16 + i * 0.166, 0.354, 0.331, buff)
box(7.2, 0.093, 7.432, 4.173, 0.484, 9.127, "8d8174")
for z in [i * 0.408 + 3.073 for i in range(22)]:
    box(7.2, 0.319, z, 4.166, 0.06, 0.381, "b1a393")
for s in (-1, 1):
    x = 7.2 + s * 2.056
    for y, r in [(0.499, 0.052), (1.138, 0.029), (1.462, 0.061)]:
        rod((x, y, 3.001), (x, y, 11.62), r, iron)
    for k in range(17):
        z = 3.012 + k * 0.537
        rod((x, 0.34, z), (x, 1.478, z), 0.053 if k % 4 == 0 else 0.024, iron)
        if k % 4 == 0:
            oval(x, 1.538, z, 0.079, 0.113, 0.079, iron, 8)
    for k in range(8):
        z = 3.55 + k * 1.074
        for sign in (-1, 1):
            rod((x, 0.514, z + 0.517 * sign), (x, 1.137, z - 0.517 * sign), 0.022, iron, 6)
    for z in (3.258, 11.593):
        box(x, 0.696, z, 0.463, 1.203, 0.462, buff)
        box(x, 1.261, z, 0.544, 0.169, 0.542, pale)
        turned(x, 1.343, z, [(0, 0.214), (0.123, 0.101), (0.331, 0.151), (0.404, 0.017)], iron)
# The river wall and wing at the Banmolen. There is a second footbridge
# in the city mesh here, with its deck at 24.9 m.
for k in range(27):
    z = -51.94 + k * 1.692
    block(-36.27, -1.512, z, 1.86, 3.665, 4.04, grey, -pi * 0.5)
    block(-36.27, 0.361, z, 1.86, 0.132, 4.147, buff, -pi * 0.5)
for k in range(11):
    for y in (0.63, 1.93, 3.14):
        box(-38.91, y, -44.12 + k * 1.703, 0.321, 0.121, 1.728, buff)
for j in range(4):
    stamp("Kruisraam", -39.082, 3.599, -43.117 + 4.169 * j, -pi * 0.5, 0.763, 0.712)
for k in range(26):
    box(-39.541, 7.591, -44.78 + 0.751 * k, 1.553, 0.298, 0.234, pale)
box(-39.74, 7.837, -35.118, 1.87, 0.354, 20.86, pale)
for z in [-22.38, -17.61, -12.84]:
    stamp("Kruisraam", -34.169, 1.169, z, -pi * 0.5, 1.136, 1.056)
    stamp("Kruisraam", -34.169, 5.13, z, -pi * 0.5, 1.136, 1.056)
for u in (-41.772, -47.174):
    for s in (-1, 1):
        x = u + s * 1.243
        for k in range(7):
            box(x, -0.574, -38.254 + k * 1.222, 0.671, 2.98, 1.21, grey if k % 2 else "8d8174")
        for y in [-0.519, 0.796]:
            box(x, y, -34.613, 0.714, 0.161, 8.56, sand)
        for k in range(5):
            z = -38.76 + 2.071 * k
            rod((x, 1.004, z), (x, 1.978, z), 0.033, iron)
        for y in (1.486, 1.958):
            rod((x, y, -38.755), (x, y, -30.46), 0.032, iron)
        box(u + s * 1.243, 0.997, -34.613, 0.784, 0.185, 8.63, buff)
        box(u + s * 1.243, 1.264, -34.653, 0.557, 0.557, 0.581, iron)
    stamp("Waterrad", u, 1.486, -34.653)
# Timber grilles between the mill piers at the head of the weir.
for u in (-41.772, -47.174):
    for k in range(12):
        box(u - 0.869 + k * 0.158, -0.247, -38.379, 0.092, 2.38, 0.175, oak)
    for y in (-0.68, 0.639):
        box(u, y, -38.486, 2.348, 0.141, 0.184, iron)
for z in [-29.681, -24.361]:
    for y in (1.376, 1.791, 2.104):
        rod((-50.183, y, z), (-37.811, y, z), 0.048, iron)
    for j in range(13):
        x = -49.95 + j * 0.999
        rod((x, 1.07, z), (x, 2.171, z), 0.053, iron)
        for s in (-1, 1):
            rod((x, 1.372, z), (x + s * 0.491, 1.778, z), 0.024, iron)
    for j in range(4):
        box(-39.521 - j * 3.059, -0.049, z, 2.998, 1.951, 0.273, grey)
part("Brug")
for lo, hi in [(-37.28, 5.015), (9.385, 37.17)]:
    box((lo + hi) / 2, 0.195, 7.782, hi - lo, 0.042, 6.99, "215344")
part("Gracht")
# A river wheel about the local x axis.
for s in (-1, 1):
    x = s * 0.867
    for i in range(32):
        a, b = i * tau / 32, (i + 1) * tau / 32
        for r in (2.31, 2.69):
            rod((x, r * sin(a), r * cos(a)), (x, r * sin(b), r * cos(b)), 0.054, iron, 6)
        if not i % 2:
            rod((x, 0, 0), (x, 2.663 * sin(a), 2.663 * cos(a)), 0.067, iron, 6)
        if s == 1:
            j = len(vertices)
            box(2.478, 0, 0, 0.528, 0.135, 1.887, "564437", a)
            for k in range(j, len(vertices)):
                xx, zz, yy = vertices[k]
                vertices[k] = (zz, -xx, yy)
rod((-1.769, 0, 0), (1.769, 0, 0), 0.188, iron, 12)
for x in (-0.87, 0.87):
    rod((x - 0.139, 0, 0), (x + 0.139, 0, 0), 0.434, "504332", 16)
part("Waterrad")
# Clipped hedges, reeds and dots of yellow iris.
for i in range(6):
    oval(
        rng.uniform(-0.255, 0.256),
        0.246,
        rng.uniform(-0.172, 0.163),
        0.372,
        rng.uniform(0.234, 0.386),
        0.321,
        rng.choice(["395a27", "447136", "517839", "597436"]),
        7,
    )
part("Haag")
for i in range(22):
    a = tau * rng.random()
    x, z = rng.uniform(-0.366, 0.378), rng.uniform(-0.112, 0.145)
    h = rng.uniform(0.267, 0.783)
    add(
        [(x - 0.04, 0, z), (x + 0.04, 0, z), (x + 0.28 * sin(a), h, z + 0.263 * cos(a))],
        [(0, 1, 2)],
        rng.choice(["6b8639", "5e7134", "93a94f"]),
    )
    if i % 5 == 0:
        oval(x + 0.28 * sin(a), h, z + 0.263 * cos(a), 0.06, 0.076, 0.06, "ffe630", 6)
part("Lis")

# Festooned modern hot air balloon in burgundy, gold and parchment.
# Each gore bulges between the seams. Profile is measured from the basket floor.
navy = "142f49"
wine = "a31d30"
red = "d33636"
gold = "f5ae37"
linen = "ffe2a5"
profile = [
    (3.92, 1.612),
    (4.36, 1.787),
    (5.09, 2.157),
    (5.77, 2.534),
    (6.63, 3.117),
    (7.406, 3.737),
    (8.254, 4.508),
    (9.269, 5.493),
    (10.412, 6.517),
    (11.384, 7.27),
    (12.401, 7.927),
    (13.477, 8.484),
    (14.59, 8.87),
    (15.77, 9.103),
    (16.929, 9.22),
    (18.178, 9.204),
    (19.39, 9.074),
    (20.67, 8.697),
    (21.725, 8.137),
    (22.694, 7.467),
    (23.681, 6.468),
    (24.406, 5.419),
    (25.079, 4.041),
    (25.539, 2.344),
    (25.739, 0.842),
    (25.78, 0.036),
]


def cloth(i, j, k, bias=0):
    y, r = profile[k]
    a = tau * (i + j / 4) / 24
    r = r * (0.976 + 0.024 * sin(pi * j / 4)) + bias
    return (r * cos(a), y, -r * sin(a))


for i in range(24):
    for k in range(len(profile) - 1):
        for j in range(4):
            color = [wine, red, linen, wine, red, linen][i % 6]
            if k in (0, 1, 5, 6, 13, 14, 20, 21, 24):
                color = navy
            if k in (2, 4, 7, 12, 15, 19, 22, 23):
                color = gold
            if k in (8, 9, 10, 11) and i % 2 == 0:
                color = navy if k in (9, 10) or j in (1, 2) else wine
                if k in (9, 10) and j in (1, 2):
                    color = linen
            if k in (16, 17, 18) and i % 3 == 1:
                color = gold if k == 16 and j in (1, 2) else navy
            add(
                [cloth(i, j, k), cloth(i, j + 1, k), cloth(i, j + 1, k + 1), cloth(i, j, k + 1)],
                [(0, 1, 2, 3)],
                color,
            )
        rod(cloth(i, 0, k), cloth(i, 0, k + 1), 0.019, dark, 5)
    if i % 2 == 0:
        q = cloth(i, 0, 0)
        rod(q, (q[0] * 0.457, 2.545, q[2] * 0.457), 0.017, iron, 5)
part("Ballon")
# Woven basket, leather trim, stitched rim, tanks, load tapes and burner.
box(0, 0, 0, 2.677, 0.164, 2.112, "704229")
for s in (-1, 1):
    for i in range(22):
        for axis in (0, 1):
            y = 0.078 + i * 0.0435
            w = 2.531 if not axis else 1.94
            d = 1.006 if not axis else 1.284
            j = len(vertices)
            box(0, y, s * d, w, 0.048, 0.118, rng.choice(["a96032", "b97c41", "d1944e", "996036"]))
            if not i % 2:
                for k in range(15 if not axis else 12):
                    box(
                        -w * 0.455 + (k + 0.5 * (i % 4 == 0)) * 0.162,
                        y,
                        s * (d + 0.009),
                        0.098,
                        0.041,
                        0.135,
                        "e2ad68",
                    )
            if axis:
                place(j, 0, 0, 0, pi / 2)
    for y, r, col in [(0.164, 0.065, oak), (0.963, 0.081, oak), (1.051, 0.109, "4b281e")]:
        rod((-1.294, y, s * 0.994), (1.294, y, s * 0.994), r, col, 12)
        rod((s * 1.289, y, -0.997), (s * 1.289, y, 0.997), r, col, 12)
    for j in (-1, 1):
        rod((s * 1.226, 0.114, j * 0.927), (s * 0.864, 2.575, j * 0.741), 0.045, iron)
        rod((s * 1.22, 0.139, j * 0.934), (s * 1.048, 1.73, j * 0.819), 0.094, navy)
        rod((s * 1.047, 1.729, j * 0.818), (s * 1.033, 1.832, j * 0.805), 0.095, gold)
        rod((s * 0.864, 2.575, j * 0.741), (s * 1.14, 3.984, j * 1.139), 0.027, iron)
        rod((s * 1.264, 0.081, j * 1.01), (s * 1.264, 1.02, j * 1.01), 0.076, oak)
    turned(
        s * 0.935,
        0.063,
        0.713,
        [(0, 0.214), (0.707, 0.214), (0.774, 0.16), (0.809, 0.079), (0.898, 0.079)],
        "627384",
        16,
    )
    for y in (0.239, 0.604, 0.837):
        turned(s * 0.935, y, 0.713, [(0, 0.221), (0.052, 0.221)], iron)
    rod((s * 0.86, 2.534, -0.762), (s * 0.86, 2.534, 0.762), 0.046, iron)
    rod((-0.861, 2.534, s * 0.745), (0.861, 2.534, s * 0.745), 0.046, iron)
    rod((s * 0.279, 2.63, -0.692), (s * 0.279, 2.63, 0.686), 0.053, iron)
    turned(s * 0.281, 2.51, 0, [(0, 0.109), (0.161, 0.233), (0.592, 0.192), (0.68, 0.216)], iron, 16)
    for k in range(7):
        turned(s * 0.281, 2.689 + k * 0.066, 0, [(0, 0.227), (0.039, 0.227)], "995537", 16)
part("Mand")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
for name, poses in placements.items():
    bpy.data.objects[name]["placements"] = poses
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Arenberg.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
    export_extras=True,
)
