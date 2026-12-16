"""Vanden Tymplestraat 12 on 6 July 2022.

blender -b --factory-startup --python cities/leuven/bake/footloose.py
"""

import sys
from itertools import pairwise
from math import cos, pi, sin, sqrt
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(344)
# Coordinates along GRB parcel 3281663 from the brick pier beside 16.
left, right, yaw = -8.522, 16.026, 0.025149
door, spring, half, rise = 9.282, 2.284, 1.453, 0.782
sill, gutter = 0.869, 4.185
blind = (2.849, 5.631)
window = 13.016
paint, light, shade, chalk = "e7deeb", "f3edf6", "b3acb0", "e7e5df"
mortar, dark, iron, rust = "c3b8aa", "352f30", "343033", "64463d"
brick = ["826661", "725957", "906056", "7c5b5c", "635151", "775957", "95665f", "87645f", "6e5455"]
stone = ["c3b292", "cbbfa6", "d7c6a9", "c1b59d", "c9bc9c", "d1c1a8"]
rock = ["827466", "807971", "aaa397", "8f8781", "9f9285", "aa9b85", "94816d"]
wood = ["b07570", "a47069", "b8807a", "c18277", "b06c67", "a16965", "c98b82"]
arches = [(x, 0.723, 0.716) for x in (*blind, window)] + [(door, half, rise)]


def finish(kind):
    move(0, left, 0, 0.026, yaw)
    save("Footloose_" + kind)


def quad(pts, col):
    add(pts, [list(range(len(pts)))], col)


def panel(a, b, y, h, z, col):
    if b > a and h > y:
        quad([(a, y, z), (b, y, z), (b, h, z), (a, h, z)], col)


def wall(a, b, y, h, z, col, t=0.16):
    box((a + b) / 2, (y + h) / 2, z - t / 2, b - a, h - y, t, col)


def arch_point(x, y, z, w, h, t):
    return x + w * cos(t), y + h * sin(t), z


def vault(x, y, z, w, h, border, rear, n, colour, start=0, stop=pi):
    # A continuous intrados between the wall and the recessed panel.
    p = [(x + rx * cos(t), y + ry * sin(t), d)
         for i in range(n + 1) for t in (start + (stop - start) * i / n,)
         for rx, ry, d in ((w, h, rear), (w, h, z), (w + border, h + border, z))]
    add(p, [(i + a, i + a + 1, i + a + 4, i + a + 3) for i in range(0, 3 * n, 3) for a in range(2)], colour)


def arch_blocks(x, y, d, w, h, width, count, palette, key=False):
    vault(x, y, d - 0.018, w, h, width + 0.018, d - 0.207, count * 2, mortar)
    # The pale keystone of each narrow ring is two brick widths.
    boundaries = [i * pi / count for i in range(count + 1)]
    if key and count == 29:
        boundaries[14] -= 0.046
        boundaries[15] += 0.046
    for k in range(count):
        central = key and k == count // 2
        a, b = boundaries[k] + 0.053 * pi / count, boundaries[k + 1] - 0.053 * pi / count
        z = d + (0.036 if central else rng.uniform(-0.005, 0.006))
        extra = 0.046 if central else 0
        pts = [arch_point(x, y, v, w + r, h + r, t)
               for v in (z, d - 0.039) for t, r in [(a, 0), (a, width + extra), (b, width + extra), (b, 0)]]
        add(pts, [(0, 1, 2, 3), (0, 3, 7, 4), (1, 5, 6, 2), (0, 4, 5, 1), (3, 2, 6, 7)],
            rng.choice(stone if central else palette))


def grooves(x, a, b, z, width, col):
    # Short irregular vertical streaks on the painted timber or limestone.
    w = rng.uniform(0.002, width)
    quad([(x, a, z), (x + w, a, z), (x + w * 0.9, b, z), (x + 0.001, b - 0.033, z)], col)


# Two blind bays are filled with darker bricks behind the reveals.
# Each course of the main face ends beneath its radial header bricks.
module, unit = 0.216, 0.071


def bricks(lo, hi, y, h, z):
    i = 0
    while y + unit * i < h:
        a = lo - (i % 2) * module / 2
        v = y + unit * i
        while a < hi:
            if min(hi, a + module) - max(lo, a) > 0.022:
                panel(max(lo, a + 0.007), min(hi, a + module - 0.007),
                      v + 0.006, min(v + unit - 0.006, h), z, rng.choice(brick))
            a += module
        i += 1


panel(0, right, 0.601, 4.169, -0.216, "75635c")
for x in blind:
    panel(x - 0.911, x + 0.911, 0.797, 3.171, -0.151, "a59c93")
    bricks(x - 0.806, x + 0.806, 0.866, 3.101, -0.135)

for row in range(50):
    y = 0.648 + row * unit
    segments = []
    edge = 0
    for x, w, h in sorted(arches):
        if y > spring + h + 0.06 or (x != door and y + unit <= 0.864):
            continue
        radius = (w + 0.077) * sqrt(1 - (max(0, y - spring) / (h + 0.079)) ** 2)
        segments.append((edge, x - radius))
        edge = x + radius
    segments.append((edge, right))
    for a, b in segments:
        panel(a, b, y - 0.001, y + unit, -0.014, mortar)
        if 20 <= row <= 22:
            continue
        start = (int(a / module) - (row % 2) * 0.5) * module
        while start < b:
            l, r = max(a, start + 0.008), min(b, start + module - 0.009)
            if r - l > 0.01:
                p, q = y + rng.uniform(0.005, 0.011), y + unit - rng.uniform(0.005, 0.011)
                z = rng.uniform(-0.003, 0.002)
                quad([(l, p, z), (r, p - 0.002, z), (r - 0.002, q, z), (l + 0.002, q + 0.001, z)], rng.choice(brick))
            start += module

# Lime band at impost level and lighter square blocks beside the openings.
for a, b in [(0, 2.126), (3.572, 4.908), (6.354, 7.763), (10.805, 12.293), (13.739, right)]:
    n = round((b - a) / 0.82)
    for j in range(n):
        wall(a + (b - a) * j / n + 0.003, a + (b - a) * (j + 1) / n - 0.003,
             2.068, 2.287, 0.019, rng.choice(stone))
for x in (*blind, window):
    for s in (-1, 1):
        a = x + s * 0.723
        for j in range(20):
            y = sill + j * 0.071
            wall(min(a, a + s * 0.111), max(a, a + s * 0.111), y + 0.006, y + 0.065, 0.004,
                 rng.choice(brick), 0.188)
        box(a + s * 0.128, 1.545, -0.075, 0.252, 0.221, 0.194, rng.choice(stone))
    wall(x - 0.811, x + 0.811, 0.799, 0.902, 0.078, "a2947c", 0.274)
    box(x, 0.796, 0.044, 1.667, 0.034, 0.049, "635c52")
finish("Masonry")

# Sandstone rubble at the foot of the wall, dressed blocks along the top.
for start, stop in ((0, door - half), (door + half, right)):
    wall(start, stop, -0.714, 0.657, -0.008, "7f7061", 0.218)
    for i in range(7):
        a = start
        while a < stop:
            w = min(stop - a, rng.uniform(0.152, 0.461))
            if w > 0.022:
                y = i * 0.144 - 0.343
                z = rng.uniform(0.021, 0.061)
                wall(a + 0.006, a + w - 0.008, y, y + rng.uniform(0.125, 0.141), z, rng.choice(rock), 0.082)
            a += w
    wall(start, stop, 0.661, 0.741, 0.071, "c4b799", 0.166)
    wall(start, stop, 0.744, 0.768, 0.056, "a89984", 0.17)
finish("Plinth")

for x in (*blind, window):
    arch_blocks(x, spring, 0.035, 0.723, 0.716, 0.213, 29, brick, True)
# Blind arcading under the gutter, with a stone corbel at every spring.
pitch = 0.778
for i in range(20):
    x = 0.223 + (i + 0.5) * pitch
    arch_blocks(x, 3.514, 0.114, 0.306, 0.297, 0.081, 15, brick)
    for j in range(5):
        h = 3.906 + 0.069 * j
        panel(x - pitch / 2, x + pitch / 2, h, h + 0.061, 0.071, rng.choice(brick))
for i in range(21):
    x = 0.223 + i * pitch
    box(x, 3.493, 0.043, 0.182, 0.067, 0.198, "c5bba0")
    box(x, 3.449, 0.034, 0.156, 0.026, 0.152, "796858")
    box(x, 3.411, 0.023, 0.143, 0.056, 0.131, rng.choice(stone))
finish("Rings")

# The lower gate surround projects past the face and ends at two rounded guards.
arch_blocks(door, spring, 0.096, half, rise, 0.261, 15, stone, True)
vault(door, spring, 0.126, half + 0.267, rise + 0.269, 0.066, -0.096, 44, "c7b898")
vault(door, spring, 0.149, half + 0.313, rise + 0.317, 0.024, 0.101, 44, "a48f78")
for s in (-1, 1):
    x = door + s * half
    for i, (a, b) in enumerate(pairwise([-0.346, 0.622, 0.874, 1.139, 1.436, 1.761, 2.074, spring])):
        w = (0.362, 0.341, 0.303, 0.293, 0.296, 0.269, 0.28)[i]
        box(x + s * w / 2, (a + b) / 2, -0.046, w, b - a - 0.006, 0.266, rng.choice(stone))
        for k in range(6):
            grooves(x + s * rng.uniform(0.026, w - 0.025), a + 0.027,
                    min(b, a + rng.uniform(0.117, 0.246)), 0.094 + k * 0.001, 0.017, "b5a182")
    box(x + s * 0.292, spring - 0.042, 0.07, 0.217, 0.084, 0.177, "c4b99e")
    box(x + s * 0.272, spring - 0.105, 0.056, 0.145, 0.045, 0.158, "806f5e")
    # Wheel guards taper back into the jamb as they rise.
    loft([(x + s * 0.106, y, d, w, r) for y, d, w, r in (
        (-0.098, 0.23, 0.118, 0.171), (0.069, 0.234, 0.135, 0.192),
        (0.132, 0.234, 0.131, 0.182), (0.207, 0.219, 0.127, 0.162),
        (0.296, 0.184, 0.109, 0.119), (0.366, 0.142, 0.071, 0.075),
        (0.395, 0.101, 0.015, 0.041),
    )], "aba5a2", 16)
wall(door - half, door + half, -0.239, 0.081, 0.096, "827d77", 0.439)
finish("Arch")

# Pale paired doors behind the sandstone. The red shapes below are
# painted silhouettes on these solid leaves, with the original handle.
panel(door - half, door + half, 0.079, 2.384, -0.162, shade)
for i in range(32):
    a, b = i * pi / 32, (i + 1) * pi / 32
    quad([(door + half * cos(b), spring - 0.012, -0.139),
          (door + half * cos(a), spring - 0.012, -0.139),
          arch_point(door, spring, -0.139, half + 0.012, rise, a),
          arch_point(door, spring, -0.139, half + 0.012, rise, b)], paint if i >= 16 else "e8dceb")
for s in (-1, 1):
    x = door + s * half / 2
    box(x, 1.183, -0.159, half - 0.009, 2.21, 0.041, paint if s < 0 else "e8dceb")
    box(x, 0.142, -0.121, half - 0.018, 0.097, 0.026, light)
    box(x + s * 0.569, 0.201, -0.121, 0.277, 0.016, 0.024, shade)
box(door, 1.567, -0.117, 0.027, 2.962, 0.027, "8c7c75")
box(door + 0.014, 1.567, -0.104, 0.025, 2.962, 0.026, shade)
for dx in [-0.051, 0.064]:
    wall(door + dx - 0.018, door + dx + 0.018, 0.951, 1.284, -0.072, "767275", 0.039)
    rod((door + dx, 1.025, -0.052), (door + dx, 1.193, -0.052), 0.016, "a69383")
    for h in (1.025, 1.193):
        rod((door + dx, h, -0.105), (door + dx, h, -0.051), 0.014, iron)
wall(door + 1.168, door + 1.415, 1.643, 1.681, -0.081, dark, 0.053)
box(door + 1.382, 1.689, -0.087, 0.024, 0.097, 0.065, iron)
wall(door + 1.769, door + 1.894, 1.514, 1.603, 0.043, chalk, 0.059)
sign("12", door + 1.831, 1.556, 0.055, 0.087, 0.061, dark)
finish("Gate")

for s in (-1, 1):
    def paint_stroke(a, b, y, h, d, colour):
        l, r = door + s * a, door + s * b
        quad([(l, y - 0.001, d), (r, y + rng.uniform(-0.02, 0.012), d),
              (r, h + rng.uniform(-0.009, 0.017), d), (l, h, d)], colour)

    # Seven slats. A little of the pale undercoat shows through the brush marks.
    for i in range(7):
        y = 0.657 + i * 0.122
        paint_stroke(0.021, 1.422, y, y + 0.098, -0.122, rng.choice(wood))
        for j in range(8):
            a = rng.uniform(0.043, 1.166)
            v = y + rng.uniform(0.007, 0.083)
            paint_stroke(a, min(a + rng.uniform(0.028, 0.614), 1.377), v, v + 0.006,
                         -0.119 + j * 0.001, rng.choice([wood[j % 6], "d6a69e", "cf9d98", "e4c4bf"]))
        if i in (0, 4, 6):
            paint_stroke(0.727, 1.321, y - 0.009, y + 0.018, -0.109, "a5645e")
    # Twin peaked scrolls at the top. Uprights taper near the sill.
    for i in range(13):
        x = i * 0.054
        p = door + s * x
        q = door + s * (x + 0.054)
        top = 1.573 + 0.083 * cos(pi * i / 13)
        nxt = 1.573 + 0.083 * cos(pi * (i + 1) / 13)
        quad([(p, top - 0.071, -0.119), (q, nxt - 0.071, -0.119),
              (q, nxt, -0.119), (p, top, -0.119)], rng.choice(wood))
    for pos, width, lo, hi in [(0.064, 0.073, 0.593, 1.761), (0.798, 0.147, 0.093, 1.593),
                               (1.318, 0.107, 0.589, 1.595), (1.416, 0.083, 0.199, 1.868)]:
        d = -0.097 if pos > 0.1 else -0.092
        x = door + s * pos
        panel(x - width / 2, x + width / 2, lo, hi, d, "a3655f")
        for i in range(12):
            grooves(x + rng.uniform(-width * 0.44, width * 0.38),
                    lo + rng.uniform(0.008, 0.232), hi - rng.uniform(0.018, 0.239),
                    d + (i + 1) * 0.0007, 0.013, rng.choice(wood))
    for j in range(28):
        x, y = door + s * rng.uniform(0.165, 1.286), rng.uniform(0.157, 1.683)
        panel(x, x + rng.uniform(0.004, 0.041), y, y + rng.uniform(0.006, 0.019),
              -0.067 + j * 0.0004, rng.choice([light, shade, "765451"]))
wall(door - 0.035, door + 0.031, 0.128, 1.898, -0.088, "a7665d", 0.014)
finish("Paint")

# Recessed white window with spearheads and two rows of crossed bows.
panel(window - 0.781, window + 0.781, 0.86, 2.361, -0.16, "505361")
for i in range(20):
    a, b = i * pi / 20, (i + 1) * pi / 20
    quad([(window + 0.751 * cos(b), spring - 0.022, -0.172),
          (window + 0.751 * cos(a), spring - 0.022, -0.172),
          arch_point(window, spring, -0.172, 0.751, 0.744, a),
          arch_point(window, spring, -0.172, 0.751, 0.744, b)], "434348")
finish("Glass")

for x in [window - 0.671, window - 0.531, window + 0.31, window + 0.672]:
    box(x, 1.592, -0.131, 0.057, 1.461, 0.045, "bfbaba")
for j in range(9):
    x = window + 0.144 * (j - 4)
    h = 2.252 + 0.694 * sqrt(1 - ((x - window) / 0.743) ** 2)
    box(x, (h + 2.259) / 2, -0.108, 0.027, h - 2.259, 0.032, chalk)
for j in range(11):
    x = window + 0.136 * (j - 5)
    box(x, 1.647, -0.015, 0.023, 1.394, 0.023, chalk)
    turned(x, 2.35, -0.015, [(0, 0.012), (0.035, 0.027), (0.057, 0.014),
                           (0.092, 0.026), (0.152, 0.003)], chalk, 7)
    if j == 10:
        continue
    for v in (1.126, 2.167):
        for s in (-1, 1):
            rod((x, v + s * 0.069, -0.021), (x + 0.136, v - s * 0.069, -0.023), 0.009, chalk, 6)
for h in (0.986, 1.046, 1.193, 2.094, 2.245, 2.312):
    box(window, h, -0.028, 1.417, 0.027, 0.036, chalk)
finish("Grille")

# Iron wall ties at spring level. Each arm ends in a forged spiral.
for x in (4.132, 7.116):
    box(x, 2.544, 0.035, 0.028, 0.434, 0.046, iron)
    for y in (2.398, 2.573):
        rod((x, y, 0.012), (x, y, 0.088), 0.036, rust)
    for s in (-1, 1):
        path = []
        for i in range(23):
            t = i / 22
            r = 0.089 - 0.069 * t
            path.append((x + s * (0.089 - r * cos(2.36 * pi * t)), 2.728 + r * sin(2.36 * pi * t), 0.074))
        for a, b in pairwise(path):
            rod(a, b, 0.012, iron, 6)
box(7.347, 3.121, 0.042, 0.11, 0.102, 0.118, chalk)
wall(11.376, 11.63, 2.532, 2.792, 0.075, chalk, 0.092)
for j in range(9):
    box(11.503, 2.559 + j * 0.025, 0.079, 0.211, 0.011, 0.011, "858383")
for x in (0.234, 15.394):
    turned(x, 0, 0.056, [(-0.354, 0.029), (0.447, 0.029), (0.451, 0.018), (3.879, 0.018)], iron, 8)
    for j in range(6):
        box(x, 0.541 + j * 0.632, 0.043, 0.074, 0.014, 0.077, rust)
finish("Iron")

# Side walls follow the old city tile to its rear boundary. The eaves
# run parallel to the street, the two long roof lights run back from it.
north = [(0.007, -0.022), (0.694, -27.731)]
south = [(16.446, -0.449), (17.032, -27.306)]
for a, b in (north, south, (north[1], south[1])):
    quad([(u, y, d) for (u, d), y in [(a, -1.019), (b, -1.019), (b, 4.274), (a, 4.274)]], "935e50")
wall(right - 0.01, 16.461, -0.614, 4.251, 0.019, "89665e", 0.539)
wall(0, 0.056, -0.677, 4.205, 0.009, "986351", 0.331)
finish("Brick")

rear_a, rear_b = north[1], south[1]
quad([(-0.027, gutter, 0.239), (16.473, gutter, 0.239),
      (16.539, 5.566, -3.404), (0.092, 5.566, -3.404)], "a06b58")
quad([(0.092, 5.566, -3.404), (16.539, 5.566, -3.404),
      (16.671, 4.236, -6.936), (0.11, 4.236, -6.936)], "946350")
for x in (0.008, 16.42):
    quad([(x, gutter, 0.217), (x + 0.097, 5.561, -3.43),
          (x + 0.207, 4.237, -6.971), (x + 0.207, 4.105, -6.968), (x, 4.105, 0.211)], "865648")
finish("Tile")
quad([(0.081, 4.241, -6.711), (16.556, 4.241, -6.711), (rear_b[0], 4.241, rear_b[1]),
      (rear_a[0], 4.241, rear_a[1])], "62595b")
for i in range(90):
    x = 0.084 + i * 0.182
    rod((x, 5.544, -3.32), (x + 0.173, 5.544, -3.32), 0.093, "87574c", 8)
    rod((x, gutter, 0.268), (x + 0.088, 5.572, -3.395), 0.023, "ae7460", 6)
for x in (4.123, 12.154):
    for s in (-1, 1):
        a, b = x + s * 3.712, x + s * 0.701
        quad([(a, 4.279, -6.566), (b, 5.762, -6.566), (b + 0.382, 5.762, -25.347),
              (a + 0.382, 4.279, -25.347)], "77605b")
    for d, shift in [(-6.566, 0), (-25.347, 0.382)]:
        quad([(x + shift + u, h, d) for u, h in [(-3.712, 4.238), (-0.701, 5.762),
             (0.701, 5.762), (3.712, 4.238)]], "665b56")
    quad([(x - 0.702, 5.765, -6.566), (x + 0.702, 5.765, -6.566),
          (x + 1.084, 5.765, -25.347), (x - 0.32, 5.765, -25.347)], "969396")
    for j in range(19):
        box(x + j * 0.021, 5.784, -6.613 - j * 1.033, 1.451, 0.039, 0.055, "686058")
for j in range(38):
    x = 0.149 + j * 0.433
    # Cut rafter tails, rolled gutter and fascia.
    quad([(x - 0.033, 3.912, 0.042), (x - 0.033, 4.011, 0.258),
          (x - 0.033, 4.162, 0.276), (x - 0.033, 4.16, 0.041)], "d3cdc1")
    box(x, 4.097, 0.161, 0.063, 0.141, 0.274, "c4bcaf")
    box(x, 3.981, 0.119, 0.061, 0.103, 0.152, "b7ad9c")
box(8.194, 4.154, 0.281, 16.435, 0.137, 0.094, "c6c3ba")
rod((0.002, 4.251, 0.281), (16.429, 4.251, 0.281), 0.047, "aaa59d", 12)
box(8.201, 4.091, 0.303, 16.448, 0.03, 0.071, chalk)
finish("Eaves")

# The street rises by about half a metre between the two party walls.
# The shallow cabinet and lamp foot sit at different ground heights.
wall(0.096, 0.916, -0.431, -0.037, 0.349, "aca295", 0.321)
wall(0.086, 0.931, -0.062, 0.791, 0.33, "a6a7a5", 0.291)
for i in range(24):
    box(0.118 + i * 0.034, 0.369, 0.333, 0.015, 0.723, 0.016, "bab9b4")
wall(0.071, 0.94, 0.776, 0.836, 0.36, "c5c6c4", 0.346)
wall(0.296, 0.644, 0.577, 0.677, 0.351, "a6a7a5", 0.022)
box(0.871, 0.199, 0.351, 0.031, 0.128, 0.024, "655e59")
turned(15.887, 0, 0.266, [(0.069, 0.093), (0.663, 0.089), (0.756, 0.063), (5.701, 0.038)], "72777b", 12)
for i in range(4):
    a, b = pi * i / 8, pi * (i + 1) / 8
    rod((15.887, 5.7 + 0.243 * sin(a), 0.51 - 0.244 * cos(a)),
        (15.887, 5.7 + 0.243 * sin(b), 0.51 - 0.244 * cos(b)), 0.039, "737c81")
oval(15.887, 5.923, 0.68, 0.148, 0.068, 0.303, iron)
oval(15.887, 5.875, 0.711, 0.112, 0.041, 0.244, "bab6ad")
start = len(vertices)
box(0, 2.821, 0.091, 0.397, 0.422, 0.041, chalk)
panel(-0.182, 0.182, 2.625, 3.019, 0.119, "22558d")
panel(-0.042, 0.042, 2.67, 2.915, 0.129, chalk)
quad([(-0.104, 2.881, 0.129), (0.104, 2.881, 0.129), (0, 2.988, 0.129)], chalk)
for r, z, col in [(0.193, 0.067, iron), (0.187, 0.119, "b43131"), (0.142, 0.123, "214e80")]:
    rod((0, 2.361, z - 0.029), (0, 2.361, z), r, col, 24)
box(0, 2.36, 0.129, 0.042, 0.333, 0.016, "b43131", 0.795)
move(start, 15.887, 0, 0.266, 1.098)
finish("Street")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Footloose.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
