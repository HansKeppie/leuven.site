"""Leuvense Kerstmarkt. One reusable Blender mesh per moving or repeated part.
Bulbs are stored as metre coordinates in the part so their glow follows the motion."""

from pathlib import Path
from math import sin, cos, pi, sqrt
import json
from random import Random
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, loft, turned, oval, save, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
layout = json.loads((here.parents[2] / "shared/kerstmarkt.json").read_text())
rng = Random(3112)
tau = 2 * pi
fir = "164329"
pine = "236045"
tip = "497351"
brass = "e8af46"
gold = "ffd881"
scarlet = "ca3036"
wine = "8c1f31"
ivory = "fff1c9"
steel = "d6dbcd"
dark = "302122"
coal = "1f292a"
boards = ["663522", "71422b", "71371d", "95542c", "864825"]
bark = "4e2f21"
bulbs = []


def bulb(x, y, z, r=0.13, tone=0):
    bulbs.extend((round(x, 4), round(y, 4), round(z, 4), r, tone))


def part(key):
    save(key)
    if bulbs:
        bpy.data.objects[key]["bulbs"] = bulbs.copy()
    bulbs.clear()


def line(a, b, n, scale=0.13, tone=0):
    for i in range(n):
        k = i / n
        bulb(*(u + (v - u) * k for u, v in zip(a, b)), scale, tone)


def stem(x, y, z, r, h, col, n=10):
    rod((x, y, z), (x, y + h, z), r, col, n)


def floral(x, y, z, r, col, n=8):
    for i in range(n):
        a = tau * i / n
        b = tau * (i + 0.48) / n
        t = tau * (i + 1) / n
        add(
            [
                (x, y, z),
                (x + r * 0.49 * cos(a), y + r * 0.49 * sin(a), z),
                (x + r * cos(b), y + r * sin(b), z),
                (x + r * 0.49 * cos(t), y + r * 0.49 * sin(t), z),
            ],
            [(0, 1, 2, 3)],
            col,
        )


def edge(a, b, w, col, n=6):
    rod(a, b, w, col, n)


def wood(x, y, z, w, h, d):
    box(x, y, z, w, h, d, rng.choice(boards))


wheel = layout["wheel"]
H = wheel["height"]
R = wheel["radius"]
S = wheel["seats"]
# The loading platform has stepped timber landings, a pair of A frames,
# low queue railings and a striped ticket hut.
box(0, 0.04, 0, 22.34, 0.83, 8.15, wine)
for j in range(40):
    box(0, 0.504, -3.9 + j * 0.2, 22.32, 0.102, 0.196, "a39277" if j % 2 else "b09c7d")
for j in range(3):
    box(0, 0.34 - j * 0.163, 4.22 + j * 0.38, 3.8, 0.26, 0.38, steel)
    box(0, 0.445 - j * 0.163, 4.417 + j * 0.38, 3.85, 0.048, 0.045, brass)
for side in [-1, 1]:
    z = side * 4.08
    for i in range(-14, 15):
        if side > 0 and abs(i) < 3:
            continue
        stem(i * 0.78, 0.43, z, 0.045, 1.08, brass)
        oval(i * 0.78, 1.55, z, 0.071, 0.071, 0.071, gold, 6)
        bulb(i * 0.78, 1.58, z, 0.155)
    for k in [-1, 1]:
        for y in [0.87, 1.46]:
            edge((k * (2.34 if side > 0 else 0), y, z), (k * 10.94, y, z), 0.045, ivory)
            edge((k * 10.94, y, 0), (k * 10.94, y, z), 0.046, ivory)
        a = (k * 6.86, 0.57, side * 3.25)
        b = (0, H, side * 1.95)
        edge(a, b, 0.30, scarlet, 10)
        edge((k * 7.42, 0.58, side * 3.24), b, 0.109, wine)
        line((k * 6.86, 0.57, side * 3.52), (0, H, side * 2.24), 65, 0.18)
        for t in range(1, 11):
            v = t / 11
            edge(
                (k * (6.86 * (1 - v)), 0.57 + (H - 0.57) * v, side * (3.25 - v * 1.3)),
                (k * (7.42 * (1 - v)), 0.57 + (H - 0.57) * v, side * (3.25 - v * 1.3)),
                0.085,
                brass,
            )
        box(k * 6.9, 0.78, side * 3.25, 1.61, 0.48, 0.92, scarlet)
    edge((-6.88, 0.75, side * 3.32), (6.88, 0.75, side * 3.32), 0.127, gold)
    edge((0, H, side * 1.32), (0, H, side * 2.51), 0.83, wine, 32)
    floral(0, H, side * 2.55, 1.99, gold, 16)
    floral(0, H, side * 2.58, 1.34, scarlet, 16)
    edge((0, H, side * 2.585), (0, H, side * 2.63), 0.64, brass, 24)
    for i in range(16):
        a = i * tau / 16
        b = a + pi / 16
        line(
            (0.32 * cos(b), H + 0.32 * sin(b), side * 2.66),
            (1.88 * cos(b), H + 1.88 * sin(b), side * 2.66),
            8,
            0.23,
            0,
        )
        bulb(0.86 * cos(a), H + 0.86 * sin(a), side * 2.66, 0.25, 1)
for k in [-1, 1]:
    for j in range(11):
        stem(k * 10.94, 0.45, j * 0.8 - 4, 0.046, 1.05, brass)
    stem(k * 2.45, 0.53, 3.94, 0.085, 2.77, wine)
    stem(k * 2.45, 3.22, 3.94, 0.106, 0.61, brass)
    oval(k * 2.45, 3.86, 3.94, 0.15, 0.19, 0.15, brass)
box(0, 3.34, 3.96, 5.21, 0.962, 0.185, wine)
for yy in [2.91, 3.77]:
    box(0, yy, 4.061, 5.26, 0.072, 0.054, brass)
    line((-2.54, yy, 4.1), (2.62, yy, 4.1), 40, 0.098)
for x in [-2.26, 2.26]:
    floral(x, 3.34, 4.066, 0.32, brass, 6)
part("Perron")


# The support and main spindle stay fixed. Bracing is offset half a
# segment from the gondola pins to keep the middle of the view open.
def rim(angle, r, z):
    return (r * sin(angle), -r * cos(angle), z)


for k in [-1, 1]:
    z = k * 1.39
    for j in range(S):
        a = tau * j / S
        b = tau * (j + 1) / S
        mid = (a + b) / 2
        edge(rim(mid, 0.28, z), rim(mid, R, z), 0.089, ivory)
        edge(rim(mid, 0.45, z), rim(mid, R, z + k * 0.15), 0.041, steel)
        line(rim(mid, 0.84, z + k * 0.109), rim(mid, R, z + k * 0.24), 47, 0.156, 1)
        for e in [a, b]:
            edge(rim(mid, 5.06, z), rim(e, R, z), 0.037, "82b28f")
            edge(rim(e, 8.72, z), rim(mid, R, z), 0.04, steel)
        for rad in [R, 8.72]:
            for i in range(5):
                p = rim(a + (b - a) * i / 5, rad, z)
                q = rim(a + (b - a) * (i + 1) / 5, rad, z)
                edge(p, q, 0.061 if rad == R else 0.038, "649880")
                if rad == R:
                    line(p, q, 4, 0.119)
        if k == 1:
            edge(rim(a, R, -z - 0.105), rim(a, R, z + 0.105), 0.078, steel)
            for s in [-1, 1]:
                edge(rim(a, R, s * z), rim(a, R, s * (z + 0.23)), 0.149, brass, 12)
                bulb(*rim(a, R, s * (z + 0.252)), 0.27)
edge((0, 0, -1.69), (0, 0, 1.69), 0.63, "b93033", 24)
part("Reuzenrad")

# A fluted red and cream tub with brass balustrade and scalloped canopy.
for i in range(12):
    a = tau * i / 12
    b = tau * (i + 1) / 12

    def p(t, r, h):
        return (r * cos(t), h, -r * sin(t))

    for h, v, r, q, col in [
        (-2.39, -2.27, 0.735, 0.81, wine),
        (-2.27, -1.81, 0.81, 1.018, ivory),
        (-1.81, -1.73, 1.018, 1.065, brass),
        (-1.73, -1.65, 1.065, 1.05, scarlet),
    ]:
        add([p(a, r, h), p(b, r, h), p(b, q, v), p(a, q, v)], [(0, 1, 2, 3)], col)
    edge(p(a, 1.035, -1.66), p(a, 0.99, -1.49), 0.017, brass)
    edge(p(a, 0.99, -1.49), p(b, 0.99, -1.49), 0.022, gold)
    edge(p(a, 0.84, -2.27), p(a, 1.038, -1.81), 0.024, gold)
    add([p(a, 1.17, -0.321), p(b, 1.17, -0.321), (0, -0.077, 0)], [(0, 1, 2)], scarlet if i % 2 else wine)
    edge(p(a, 1.17, -0.32), p(b, 1.17, -0.32), 0.053, brass)
    line(p(a, 1.185, -0.366), p(b, 1.185, -0.366), 5, 0.12)
    edge(p(a, 1.17, -0.32), (0, -0.077, 0), 0.018, brass)
    for j in range(3):
        t = a + (b - a) * (j + 0.5) / 3
        add(
            [p(t - 0.088, 1.16, -0.32), p(t + 0.088, 1.16, -0.32), p(t, 1.16, -0.48)],
            [(0, 1, 2)],
            ivory if j % 2 else wine,
        )
    if i in (1, 5, 7, 11):
        edge(p(a, 0.95, -1.68), p(a, 1.04, -0.29), 0.032, brass)
    bulb(*p((a + b) / 2, 0.951, -2.0), 0.156, 1)
stem(0, -2.41, 0, 0.756, 0.1, boards[0], 12)
for side in [-1, 1]:
    box(side * 0.536, -1.913, 0, 0.366, 0.14, 1.17, scarlet)
    for j in range(2):
        box(side * 0.716, -1.79, -0.44 + j * 0.88, 0.06, 0.33, 0.079, wine)
    floral(0, -2.022, side * 0.903, 0.205, "187961", 6)
    edge((0, -0.071, side * 0.81), (0, 0, side * 0.87), 0.086, wine)
part("Gondel")

# Timber chalets share a shell. Stock, fascia, curtains and occupants
# make it possible to distinguish the individual counters on foot.
box(0, 1.26, -1.47, 4.52, 3.01, 0.158, bark)
for k in [-1, 1]:
    box(k * 2.215, 1.14, 0, 0.123, 2.88, 3.12, bark)
    for i in range(13):
        y = 0.086 + i * 0.193
        wood(k * 2.27, y, 0, 0.064, 0.175, 3.18)
        wood(k * 1.1, y, -1.58, 2.19, 0.175, 0.064)
    for z in [1.525, -1.527]:
        wood(k * 2.167, 1.156, z, 0.2, 2.893, 0.2)
        box(k * 2.17, 1.677, z + 0.12, 0.08, 1.48, 0.05, brass)
    box(k * 1.17, 3.12, 0, 2.597, 0.165, 3.98, coal, -k * 0.439)
    for i in range(7):
        dx = (i + 0.5) * 0.331
        box(k * dx, 3.63 - dx * 0.47, 0, 0.035, 0.075, 4, "5d4434")
    for z in [1.938, -1.938]:
        box(k * 1.17, 3.071, z, 2.64, 0.204, 0.221, boards[2], -k * 0.439)
        line((k * 2.376, 2.59, z * 1.063), (0, 3.712, z * 1.063), 18, 0.151)
    for z in [-1.66, 1.74]:
        add([(0, 3.542, z), (k * 2.21, 2.5, z), (0, 2.5, z)], [(0, 1, 2)], boards[3])
    for i in range(3):
        wood(0, 1.51 + i * 0.42, -1.088, 4.27, 0.063, 0.382)
    line((k * 2.16, 1.066, 1.73), (k * 2.16, 2.47, 1.73), 11, 0.11)
    edge((k * 1.419, 2.52, 1.52), (k * 2.183, 1.81, 1.52), 0.084, bark)
    for dx in [-0.11, 0.11]:
        wood(k * (2 + dx), 1.81, 1.34, 0.056, 1.82, 0.043)
        box(k * (2 + dx), 1.04, 1.693, 0.071, 0.165, 0.04, brass)
for j in range(20):
    wood(-2.082 + j * 0.219, 0.33, 1.51, 0.207, 1.345, 0.155)
wood(0, 0.935, 1.485, 4.42, 0.091, 0.68)
box(0, 0.849, 1.609, 4.32, 0.031, 0.064, brass)
box(0, 0.179, 1.61, 4.45, 0.144, 0.082, bark)
box(0, 2.556, 1.87, 4.48, 0.55, 0.18, boards[0])
for h in [2.302, 2.813]:
    box(0, h, 1.964, 4.485, 0.023, 0.013, brass)
for j in range(16):
    x = -1.988 + j * 0.265
    edge((x, 2.228, 1.61), (x, 2.334, 1.61), 0.012, coal)
    bulb(x, 2.188, 1.614, 0.161 if j % 3 else 0.2)
    if j % 3 == 0:
        oval(x, 2.196, 1.614, 0.041, 0.068, 0.041, gold, 5)
for j in range(23):
    x = -2.09 + j * 0.19
    y = 2.914 + 0.091 * sin(j * 0.576 + 1.52)
    edge((x - 0.097, y, 1.877), (x + 0.11, y + 0.08, 1.877), 0.103, rng.choice([fir, tip, pine]), 5)
    if j % 3 == 0:
        oval(x, y - 0.05, 1.964, 0.071, 0.071, 0.071, scarlet if j % 2 else brass, 5)
    bulb(x, y + 0.008, 1.989, 0.091)
part("Kraam")
# The white peaked tents on the square have tied-back canvas panels,
# benches of pine and a strip of red felt under the eaves.
canvas = "f9ebce"
for side in [-1, 1]:
    box(side * 2.235, 1.05, 0, 0.074, 2.77, 3.15, "d6c6ab")
    for x in range(10):
        box((x + 0.5) * side * 0.225, 1.05, -1.502, 0.233, 2.77, 0.107, canvas if x % 2 == 0 else "e5d6ba")
    for y in (1.43, 1.85, 2.27):
        wood(side * 1.1, y, -1.08, 2.2, 0.093, 0.423)
    stem(side * 2.24, -0.29, 1.59, 0.055, 2.94, steel)
    for i in range(5):
        edge((side * (2.33 - 0.141 * i), 2.434, 1.748), (side * 2.08, 1.05, 1.728 + i * 0.052), 0.084, canvas)
        edge((side * 2.08, 1.05, 1.728 + i * 0.052), (side * (2.336 - 0.107 * i), -0.204, 1.773), 0.085, canvas)
    box(side * 2.084, 1.04, 1.839, 0.365, 0.105, 0.36, wine)
for i in range(4):

    def corner(j, y, f):
        return [
            (f * 2.39, y, f * 2.052),
            (-f * 2.39, y, f * 2.052),
            (-f * 2.39, y, -f * 2.052),
            (f * 2.39, y, -f * 2.052),
        ][j % 4]

    for (a, y), (b, h) in zip(
        [(1, 2.61), (0.51, 3.28), (0.154, 3.926)], [(0.51, 3.28), (0.154, 3.926), (0.008, 4.582)]
    ):
        p, q = corner(i, y, a), corner(i + 1, y, a)
        f, g = corner(i + 1, h, b), corner(i, h, b)
        add([p, q, f, g], [(0, 1, 2, 3)], canvas if i % 2 else "ead5a9")
        edge(p, g, 0.036, ivory)
    p, q = corner(i, 2.59, 1), corner(i + 1, 2.59, 1)
    edge(p, q, 0.064, ivory, 8)
    line(corner(i, 2.16, 1.02), corner(i + 1, 2.16, 1.02), 27, 0.117)
    add([p, q, corner(i + 1, 2.238, 1), corner(i, 2.238, 1)], [(0, 1, 2, 3)], canvas)
    for j in range(12):

        def mix(t, y):
            return p[0] + (q[0] - p[0]) * t, y, p[2] + (q[2] - p[2]) * t

        add([mix(j / 12, 2.239), mix((j + 1) / 12, 2.239), mix((j + 0.5) / 12, 2.043)], [(0, 1, 2)], canvas)
stem(0, 4.5, 0, 0.038, 0.44, gold)
oval(0, 4.94, 0, 0.083, 0.086, 0.083, gold)
bulb(0, 4.99, 0, 0.16)
box(0, 0.29, 1.475, 4.29, 1.302, 0.481, wine)
for y in (0.16, 0.64):
    box(0, y, 1.721, 4.29, 0.041, 0.045, brass)
wood(0, 0.941, 1.51, 4.36, 0.096, 0.691)
box(0, 2.53, 2.071, 3.92, 0.495, 0.053, "174132")
for x in [-1.77, -0.88, 0, 0.88, 1.77]:
    stem(x, 2.667, 1.254, 0.014, 0.343, brass)
    bulb(x, 2.322, 1.254, 0.23)
part("Feesttent")


def bottle(x, y, z, c):
    turned(x, y, z, [(0, 0.049), (0.189, 0.051), (0.226, 0.024), (0.28, 0.019)], c, 7)
    stem(x, y + 0.08, z, 0.052, 0.082, "ffe89c", 7)
    stem(x, y + 0.273, z, 0.023, 0.026, brass, 7)


for k in range(6):
    for j in range(3):
        for i in range(13):
            x = (i - 6) * 0.303
            y = 1.548 + j * 0.42
            col = rng.choice([scarlet, gold, "54acc2", "ccda81", ivory, wine])
            if k in [1, 3]:
                turned(
                    x,
                    y,
                    -1.044,
                    [(0, 0.052), (0.176, 0.071), (0.228, 0.041), (0.284, 0.023)],
                    rng.choice(["1c8668", "9e3f31", "451d24"]),
                    6,
                )
                stem(x, y + 0.08, -1.044, 0.076, 0.064, col, 6)
            elif k in [0, 2] or i % 3 == 1:
                box(x, y + 0.119, -1.034, 0.215, 0.233, 0.226, col)
                box(x, y + 0.136, -0.916, 0.041, 0.254, 0.017, brass)
            else:
                edge((x, y + 0.136, -0.989), (x, y + 0.348, -0.989), 0.013, brass)
                oval(x, y + 0.122, -0.989, 0.105, 0.118, 0.105, col, 6)
    for kx in [-1, 1]:
        x = 1.374 * kx
        if k in [1, 3]:
            for i in range(5):
                bottle(x + (i - 2) * 0.173, 0.983, 1.377, rng.choice(["336046", "712e22", "d6924c"]))
            for i in range(4):
                t = x + (i - 1.5) * 0.201
                turned(t, 0.984, 1.68, [(0, 0.035), (0.149, 0.061)], wine if k == 1 else scarlet, 9)
                stem(t, 1.119, 1.68, 0.062, 0.015, ivory, 9)
                floral(t, 1.065, 1.738, 0.037, ivory, 5)
        elif k in [0, 2]:
            wood(x, 1.011, 1.466, 1.17, 0.085, 0.594)
            for i in range(4):
                t = x + (i - 1.5) * 0.268
                if k == 0:
                    for m in range(2):
                        box(t, 1.106, 1.31 + m * 0.27, 0.226, 0.084, 0.232, "bf6428")
                        for n in range(4):
                            box(t + (n - 1.5) * 0.055, 1.153, 1.31 + m * 0.27, 0.014, 0.026, 0.228, "eea954")
                            box(t, 1.154, 1.31 + m * 0.27 + (n - 1.5) * 0.055, 0.23, 0.025, 0.014, "eea954")
                else:
                    for n in range(4):
                        turned(
                            t,
                            1.071 + n * 0.041,
                            1.435,
                            [(0, 0.109), (0.034, 0.12)],
                            "cd7739" if n % 2 else "edab58",
                            8,
                        )
        else:
            for i in range(6):
                t = x + (i - 2.5) * 0.178
                v = (i % 3) * 0.07
                if k == 4:
                    stem(t, 0.98, 1.61, 0.062, 0.12 + v, rng.choice([scarlet, wine, ivory]))
                    bulb(t, 1.138 + v, 1.61, 0.1)
                else:
                    oval(t, 1.1 + v, 1.465, 0.112, 0.105, 0.1, rng.choice([wine, gold, "57989a"]), 6)
                    stem(t, 1.206 + v, 1.465, 0.021, 0.027, gold, 5)
        for i in range(5):
            t = x + (i - 2) * 0.197
            line((t, 1.968, 1.51), (t, 2.25, 1.51), 3, 0.064)
    part("Waren" + str(k))

# A little candle pyramid with a brass fan and green galleries.
for h, r, t, col in [
    (0, 3.5, 1.12, wine),
    (1, 3.65, 0.128, boards[0]),
    (2.92, 3.8, 0.22, fir),
    (4.92, 2.31, 0.203, wine),
    (6.68, 1.73, 0.19, wine),
    (8.2, 1.237, 0.21, wine),
]:
    stem(0, h, 0, r, t, col, 12)
for h, r, top in [(3.12, 3.85, 2.15), (5.09, 2.48, 1.566), (6.871, 1.85, 1.083), (8.41, 1.31, 0.24)]:
    turned(0, h, 0, [(0, r), (0.78, top)], boards[3], 12)
    for i in range(12):
        a = tau * i / 12
        b = tau * (i + 1) / 12
        p = (cos(a) * r, h, sin(a) * r)
        q = (cos(a) * top, h + 0.78, sin(a) * top)
        edge(p, q, 0.061, brass)
        line(p, q, 10, 0.137)
        line(p, (cos(b) * r, h, sin(b) * r), 12, 0.13)
        stem(cos(a) * r * 0.87, h - 1.82, sin(a) * r * 0.87, 0.088, 1.77, boards[1], 8)
        bulb(cos(a) * r * 0.85, h - 0.49, sin(a) * r * 0.85, 0.35)
        line(
            (cos(a) * r * 0.9, h - 1.771, sin(a) * r * 0.9),
            (cos(a) * r * 0.9, h - 0.131, sin(a) * r * 0.9),
            11,
            0.165,
        )
        if h > 4:
            n = a + pi / 12
            x, z = cos(n) * r * 0.72, sin(n) * r * 0.72
            turned(x, h - 1.42, z, [(0, 0.152), (0.376, 0.105), (0.511, 0.055)], scarlet if i % 2 else brass, 7)
            oval(x, h - 0.844, z, 0.119, 0.136, 0.111, ivory, 6)
            turned(x, h - 0.727, z, [(0, 0.13), (0.295, 0.01)], wine, 6)
for i in range(32):
    a = tau * i / 32
    bottle(cos(a) * 3.313, 1.13, sin(a) * 3.313, "771522")
stem(0, -0.3, 0, 1.455, 4.213, "5c251d", 12)
stem(0, 3.83, 0, 0.552, 5.51, scarlet, 12)
part("Kersttoren")
for i in range(12):
    a = tau * i / 12
    start = len(vertices)
    box(1.724, 0, 0, 3.45, 0.073, 0.687, gold)
    for k in range(start, len(vertices)):
        x, z, y = vertices[k]
        vertices[k] = (cos(a) * x - sin(a) * z, sin(a) * x + cos(a) * z, y + z * 0.55)
    line((cos(a) * 0.3, 0.179, -sin(a) * 0.3), (cos(a) * 3.39, 0.179, -sin(a) * 3.39), 17, 0.18)
stem(0, -0.21, 0, 0.37, 0.633, wine, 16)
turned(0, 0.41, 0, [(0, 0.436), (0.912, 0.02)], brass, 16)
part("Wieken")


# Archway of woven evergreen swags. The last three ribs open onto the wheel.
arch = layout["tunnel"]
width = arch["width"] / 2
span = arch["span"] / 2


def archpoint(t, z):
    return width * cos(t), 1.87 + width * 0.91 * sin(t), z


for i in range(13):
    z = (i / 6 - 1) * span
    for side in [-1, 1]:
        stem(width * side, -0.26, z, 0.085, 2.14, pine)
        for j in range(11):
            bulb((width - 0.09) * side, 1.88 * j / 11, z, 0.13)
            if j % 3 == 0:
                edge(
                    (side * width, j * 0.17, z - 0.12),
                    (side * (width - 0.17), j * 0.17 + 0.39, z + 0.07),
                    0.129,
                    fir,
                    5,
                )
    for k in range(28):
        t = k * pi / 28
        p = archpoint(t, z)
        q = archpoint(t + pi / 28, z)
        edge(p, q, 0.064, brass if i % 6 == 0 else fir)
        line(p, q, 3, 0.146 if i % 6 == 0 else 0.109)
        if i < 12:
            end = archpoint(t, z + span / 6)
            edge(p, end, 0.058, fir, 5)
            for j in range(6):
                x, y, v = archpoint(t + rng.uniform(-0.041, 0.041), z + j * span / 36)
                edge(
                    (x, y, v - 0.076),
                    (x + rng.uniform(-0.13, 0.13), y + rng.uniform(-0.27, 0.116), v + 0.299),
                    rng.uniform(0.061, 0.108),
                    rng.choice([fir, tip, pine]),
                    5,
                )
                if j % 2 == 0:
                    bulb(x * 0.941, y - 0.19, v, 0.113 if j == 2 else 0.143)
            if i % 2 == 1 and k % 3 == 0:
                x, y, v = archpoint(t, z + 0.49)
                edge((x, y, v), (x, y - 0.338, v), 0.011, brass)
                oval(x, y - 0.354, v, 0.108, 0.13, 0.108, brass if k % 2 else scarlet, 7)
                bulb(x, y - 0.368, v + 0.102, 0.155)
for side in [-1, 1]:
    box(side * width, 0.25, 0, 0.395, 0.72, span * 2 + 0.24, boards[1])
    for h in [0.036, 0.58]:
        box(side * width, h, 0, 0.437, 0.056, span * 2 + 0.26, brass)
    for i in range(41):
        x = width * side
        z = (i / 20 - 1) * span
        edge((x, 0.568, z), (x + rng.uniform(-0.19, 0.19), 1.336, z + 0.158), 0.153, fir)
        bulb(x * 0.929, 0.75 + rng.uniform(-0.05, 0.23), z, 0.154)
part("Lichttunnel")
stem(0, -0.224, 0, 0.221, 4.87, bark, 8)
box(0, 0.27, 0, 1.18, 0.783, 1.18, boards[0])
for j in range(9):
    h = 0.854 + j * 0.42
    r = 1.382 - 0.117 * j
    for k in range(16):
        a = tau * (k + j * 0.441) / 16
        b = a + tau / 16

        def leaf(t, r, y):
            return (cos(t) * r, y, -sin(t) * r)

        v = r * rng.uniform(0.85, 1.16)
        p = leaf(a, v, h + rng.uniform(-0.122, 0.117))
        q = leaf(b, r, h)
        top = leaf(a, 0, h + r * 0.64 + 0.516)
        add([p, q, top], [(0, 1, 2)], rng.choice([fir, pine, "093f28"]))
        add(
            [p, leaf(b + 0.07, r * 0.56, h + 0.33), leaf(a - 0.077, r * 0.86, h - 0.15)],
            [(0, 1, 2)],
            rng.choice([fir, tip, "32734a"]),
        )
        if k % 3 == 1:
            oval(*leaf(a, v, h - 0.064), 0.086, 0.096, 0.086, rng.choice([brass, scarlet, wine]), 5)
        for t in (a, (a + b) * 0.5):
            bulb(*leaf(t, r * 1.013, h + 0.122 * sin(t * 3)), 0.139)
for i in range(2):
    if i:
        first = len(vertices)
    floral(0, 5.013, 0, 0.325, brass, 5)
    if i:
        for k in range(first, len(vertices)):
            x, z, y = vertices[k]
            vertices[k] = (z, x, y)
bulb(0, 5.01, 0, 0.457)
part("Spar")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Kerstmarkt.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
    export_extras=True,
)
