"""Facing brick rows at the junction with Ketelmakerij.

blender -b --factory-startup --python cities/leuven/bake/paswerkerij.py

x runs south from the snapshot marker on number 15, y up, z west across the lane.
"""

import sys
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, turned, vertices
from display_bicycle import bicycle

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(323)
fire = "a74b38"
base = "9c4636"
red = "a34835"
warm = "ac4f39"
char = "27262a"
ink = "19191c"
dark = "302d2e"
sill = "373337"
iron = "605e5c"
zinc = "949293"
concrete = "aea9a1"
clay = "945a3c"
shade = "39363b"
green = "6c814c"


def finish(name):
    save("Paswerkerij_" + name)


def level(x, d):
    # The terrain survey on both sides of the lane rises almost
    # linearly. Use the same slope for the paving, drain and fixtures.
    return 0.0008 + 0.00624 * x - 0.0011 * d


def interval(a, b, low, high, d, t, c):
    box((a + b) / 2, (low + high) / 2, d, b - a, high - low, t, c)


def lintel(x, w, low, high, d, t, c):
    interval(x - w / 2, x + w / 2, low, high, d, t, c)


def face(points, c):
    add(points, [tuple(range(len(points)))], c)


# Each wall is given in order as seen from the street. Openings
# measure along the wall from its start. The two rows therefore run
# in opposite directions, and the returns face across the porches.
walls = []


def wall(a, b, lo, hi, openings=(), colour=red):
    walls.append((a, b, lo, hi, openings, colour))


def door(x):
    return (x, 0.936, 0.072, 2.369, "door")


def lower(x, w=1.462, kind="fold"):
    return (x, w, 0.613, 2.365, kind)


def upper(x, w=1.327, kind="rail"):
    return (x, w, 3.535, 5.587, kind)


def narrow(x):
    return (x, 0.531, 3.764, 5.561, "dark")


low = -0.385
soffit = 2.721
cap = 3.176
roof = 6.166

# East row. The frosted door at the pin faces along the lane.
# The opening above it is a sheltered balcony.
wall((-16.30, -3.16), (-14.21, -3.16), low, soffit, [door(1.106)])
wall((-14.21, -3.16), (-14.21, -1.45), low, soffit)
wall((-14.21, -1.45), (-10.74, -1.45), low, soffit, [lower(1.591, 1.975, "split")])
wall((-10.74, -1.45), (-4.74, -1.45), low, soffit, [door(0.841), lower(2.897, 1.976, "split"), door(5.171)], fire)
wall((-4.74, -1.45), (-4.74, 0), low, soffit)
wall((-4.74, 0), (-1.68, 0), low, cap, [lower(1.42, 0.631, "dark")], warm)
wall((-1.68, 0), (-1.68, -1.464), low, cap, [door(0.836)], warm)
wall((-1.68, -1.464), (5.04, -1.484), low, soffit, [lower(1.97, 1.59), lower(4.826, 1.813, "screen")], fire)
wall((5.04, -1.484), (5.04, -0.02), low, cap, [door(0.748)], warm)
wall((5.04, -0.02), (7.60, -0.02), low, cap, [lower(1.154, 0.622, "dark")])
wall((7.60, -0.02), (7.60, -1.462), low, cap)
wall((-16.3, -1.45), (-8.19, -1.45), soffit, roof, [upper(1.51), narrow(3.393), upper(5.283, 1.777), narrow(7.401)])
wall((-8.19, -1.45), (-8.19, 0), soffit, roof, [narrow(0.786)])
wall((-8.19, 0), (-4.74, 0), soffit, roof, [upper(1.227, 1.463), narrow(2.853)], fire)
wall((-4.74, 0), (-4.74, -1.45), cap, roof)
wall((-4.74, -1.45), (-1.68, -1.45), soffit, roof, [narrow(1.835)], fire)
wall((-1.68, -1.45), (1.671, -1.45), soffit, 3.51)
wall((-1.68, -1.45), (-1.68, -2.973), 3.51, roof)
wall((-1.68, -2.973), (1.671, -2.973), 3.51, roof, [(1.578, 2.05, 3.531, 5.626, "split")])
wall((1.671, -2.973), (1.671, -1.45), 3.51, roof)
wall((-1.68, -1.45), (1.671, -1.45), 5.606, roof)
wall((1.671, -1.45), (7.60, -1.45), soffit, roof, [upper(1.716, 1.712, "split"), narrow(4.493)], warm)

# West row. The ground wall at 12 is continuous while the upper
# room projects 1.44 m over a bicycle recess. The low front wall
# immediately to the south belongs to 14.
wall((-4.4, 6.83), (-8.35, 6.855), low, soffit, [lower(1.966, 2.031, "screen")])
wall((-8.35, 6.855), (-8.35, 5.42), low, cap, [door(0.688)], fire)
wall((-8.35, 5.42), (-10.77, 5.43), low, cap, (), fire)
wall((-10.77, 5.43), (-10.77, 6.86), low, soffit)
wall(
    (-10.77, 6.86), (-16.65, 6.89), low, soffit, [door(0.764), lower(2.329, 1.251), lower(4.704, 0.678, "dark")], base
)
wall((-16.65, 6.89), (-19.69, 6.89), low, soffit, [lower(1.403, 1.511)])
wall((-19.69, 6.89), (-19.69, 5.43), low, cap, [door(0.735)])
wall((-19.69, 5.43), (-22.78, 5.43), low, cap, [lower(1.547, 0.686, "dark")])
wall((-4.40, 6.83), (-8.35, 6.855), soffit, roof, [upper(1.19, 1.242), narrow(2.91)])
wall((-8.35, 6.855), (-10.77, 6.86), soffit, roof, [upper(1.13, 1.536, "split")], fire)
wall((-10.77, 6.86), (-10.77, 5.43), cap, roof, [narrow(0.717)], fire)
wall((-10.77, 5.43), (-14.20, 5.44), soffit, roof, [upper(1.595, 1.297)], fire)
wall((-14.20, 5.44), (-14.20, 6.88), soffit, roof, [(0.654, 0.629, 3.926, 5.534, "shade")], fire)
wall((-14.20, 6.88), (-19.69, 6.89), soffit, roof, [narrow(1.153), upper(3.708, 1.622, "split")])
wall((-19.69, 6.89), (-22.78, 6.89), cap, roof, [narrow(1.23)])
# Along Ketelmakerij a plain red side wall turns above the low railing.
wall((-4.4, 17.98), (-4.4, 6.83), low, roof, [narrow(5.376), upper(9.838, 1.182)])
# Outside edges of both runs close against the retained roofs.
wall((-22.78, 5.43), (-22.78, 17.98), low, roof)
wall((-16.3, -12.56), (-16.3, -1.45), low, roof)
wall((7.60, -1.45), (7.60, -12.56), low, roof)
wall((7.60, -12.56), (-16.30, -12.56), low, roof)
wall((-22.78, 17.98), (-4.40, 17.98), low, roof)


def panels(part):
    for (x, d), (u, z), lo, hi, bays, c in walls:
        w = hypot(u - x, z - d)
        start = len(vertices)
        pos = 0
        for centre, width, b, t, kind in bays:
            p, q = centre - width / 2, centre + width / 2
            assert pos <= p < q <= w and lo <= b < t <= hi
            if part == "Brick":
                for left, right, l, h in [(pos, p, lo, hi), (p, q, lo, b), (p, q, t, hi)]:
                    if left < right and l < h:
                        interval(left, right, l, h, -0.127, 0.254, c)
            else:
                pane(part, centre, width, b, t, kind)
            pos = q
        if part == "Brick" and pos < w:
            interval(pos, w, lo, hi, -0.127, 0.254, c)
        move(start, x, 0, d, atan2(d - z, u - x))


panels("Brick")
lids = [(-16.3, 7.60, -12.56, -1.45), (-22.78, -4.40, 6.83, 17.98)]
upper_rooms = [
    (-9.468, -6.348, 3.411, 2.273, 4.809),
    (-13.187, 12.148, 3.749, 2.2, 4.701),
    (-6.62, 10.217, 4.436, 2.606, 5.792),
    (4.483, -7.591, 5.896, 2.773, 6.711),
]
for a, b, d, z in lids:
    interval(a, b, -0.214, low + 0.471, (z + d) * 0.5, z - d, dark)
for x, d, w, h, t in upper_rooms:
    box(x, roof + h * 0.5 - 0.058, d, w, h, t, fire)
finish("Brick")
# Flat caps on the two facing rows. The old pitched tile roofs
# still cast shadows at this level, so the caps have a separate finish.
for a, b, d, z in lids:
    interval(a, b, roof - 0.12, roof, (z + d) * 0.5, z - d, "595654")
    for j in range(1, round((b - a) / 1.51)):
        u = a + j * 1.51
        box(u, roof + 0.008, (z + d) / 2, 0.031, 0.023, z - d, "4a4647")
    for depth in [d + 0.094, z - 0.094]:
        box((a + b) * 0.5, roof + 0.022, depth, b - a, 0.08, 0.157, iron)
finish("FlatRoof")


def pane(part, x, w, b, t, kind):
    door = kind == "door"
    split = kind in ["fold", "split", "rail", "screen"]
    k = 3 if kind in ["split", "screen"] else 2 if split else 1
    if part == "Frames":
        lintel(x, w, b, t, -0.204, 0.074, ink)
        for j in range(k + 1):
            u = x + (w - 0.066) * (j / k - 0.5)
            lintel(u, 0.067, b, t, -0.109, 0.112, char)
        for h in [b + 0.048, t - 0.045]:
            box(x, h, -0.104, w, 0.092, 0.118, char)
        if not door:
            box(x, b - 0.009, -0.064, w + 0.044, 0.049, 0.248, sill)
            box(x, b - 0.048, 0.046, w + 0.049, 0.055, 0.022, char)
        if kind == "rail":
            for y in [b + 0.13, b + 0.59]:
                box(x, y, -0.021, w, 0.027, 0.039, dark)
    if part == "Frosted" and door:
        lintel(x, w - 0.151, b + 0.087, t - 0.09, -0.145, 0.077, "829199")
        box(x - 0.053, t - 0.129, -0.099, w - 0.26, 0.053, 0.013, "99a1a0")
        # No names or labels. A dark grab bar and a grey stone sill.
        for h in [0.872, 1.353]:
            box(x + w * 0.396, h, -0.017, 0.043, 0.039, 0.155, sill)
        rod((x + w * 0.396, 0.795, 0.057), (x + w * 0.396, 1.411, 0.057), 0.021, dark)
        lintel(x, w + 0.008, -0.199, b + 0.008, -0.049, 0.318, iron)
    if part == "Windows" and not door:
        for j in range(k):
            u = x + w * ((j + 0.5) / k - 0.5)
            col = ["414145", "484954", "514748", "484948"][(j + int(x * 2)) % 4]
            lintel(u, w / k - 0.054, b + 0.062, t - 0.065, -0.142, 0.042, col if kind != "dark" else "313039")
            if kind == "fold" and j == 0:
                for s in range(8):
                    v = u - w / (2 * k) + 0.098 + s * 0.041
                    lintel(
                        v, 0.041, b + 0.112, t - 0.086, -0.111, 0.014, ["999e97", "757c7b", "666c68", "939389"][s % 4]
                    )
            if kind in ["rail", "screen", "shade"]:
                l, h = {
                    "rail": (b + 0.161, b + 0.579),
                    "screen": (b + 0.638, b + 1.028),
                    "shade": (t - 0.661, t - 0.143),
                }[kind]
                lintel(u, w / k - 0.069, l, h, -0.102, 0.017, "737f81")
            # Reflected sky in the dark upper panes.
            if t > 4:
                p = u - w / (2 * k) + 0.039
                q = u + w / (2 * k) - 0.039
                face(
                    [(p, t - 0.106, -0.112), (q, t - 0.106, -0.112), (q, t - 0.559, -0.112), (p, t - 0.968, -0.112)],
                    "65707b",
                )


for part in ["Windows", "Frames", "Frosted"]:
    panels(part)
    finish(part)

# Projecting rooms, dark soffits and the recessed balcony overhead.
for x, u, a, d in [(-8.19, -4.74, -1.45, 0), (-14.2, -10.77, 5.43, 6.88), (-16.3, -14.21, -3.16, -1.45)]:
    interval(x, u, soffit - 0.029, soffit + 0.065, (a + d) / 2, d - a, ink)
    interval(x, u, roof - 0.099, roof + 0.022, (a + d) / 2, d - a, shade)
interval(-1.68, 1.671, 3.393, 3.533, -2.211, 1.614, shade)
interval(-1.68, 1.671, 5.614, 5.735, -2.211, 1.614, dark)
for a, b, d, z in [
    (-4.74, -1.68, -1.45, 0),
    (5.04, 7.60, -1.45, -0.02),
    (-10.77, -8.35, 5.426, 6.88),
    (-22.78, -19.69, 5.43, 6.89),
]:
    interval(a - 0.017, b + 0.017, cap - 0.045, cap + 0.014, (z + d) / 2, z - d + 0.073, iron)
    interval(a - 0.014, b + 0.014, cap - 0.098, cap - 0.037, (z + d) / 2, z - d + 0.051, char)
for j in range(20):
    box(-1.596 + j * 0.166, 3.965, -1.612, 0.024, 0.923, 0.03, ink)
for y in [3.592, 4.401]:
    box(-0.007, y, -1.612, 3.325, 0.039, 0.05, ink)
box(-0.006, 3.799, -1.631, 3.31, 0.418, 0.025, "373237")
finish("Portico")

# Light boxes, flush mail slots and buzzer plates. Only the form
# of the fittings survives here, without lettering.
for x, d, s in [
    (-1.391, -1.464, 1),
    (4.769, -1.47, 1),
    (-7.997, 6.852, -1),
    (-11.009, 6.867, -1),
    (-10.398, -1.45, 1),
]:
    box(x, 2.273, d + 0.071 * s, 0.169, 0.192, 0.172, char)
    box(x, 2.182, d + 0.073 * s, 0.136, 0.024, 0.141, "c2b9a2")
    box(x, 1.116, d + 0.02 * s, 0.072, 0.097, 0.046, sill)
    box(x, 1.122, d + 0.047 * s, 0.044, 0.024, 0.018, zinc)
for x, d, s in [(-2.379, 0, 1), (5.864, -0.02, 1), (-9.421, 5.422, -1), (-20.313, 5.43, -1), (-14.53, 6.878, -1)]:
    box(x, 1.229, d + s * 0.019, 0.296, 0.127, 0.039, ink)
    box(x, 1.241, d + s * 0.048, 0.226, 0.043, 0.027, iron)
    box(x, 1.212, d + s * 0.053, 0.193, 0.018, 0.019, zinc)
for x, d, w, h, t in upper_rooms:
    box(x, roof + h - 0.048, d, w + 0.099, 0.11, t + 0.067, iron)
    for i in [-1, 1]:
        turned(
            x + 0.348 * i,
            roof + h - 0.074,
            d + 0.397,
            [(0, 0.104), (0.362, 0.105), (0.362, 0.141), (0.444, 0.138)],
            zinc,
            9,
        )
    s = -1 if d > 0 else 1
    box(x, roof + h * 0.542, d + s * t / 2, 1.736, 1.613, 0.104, char)
    for j in [-1, 1]:
        box(x + j * 0.409, roof + h * 0.542, d + s * (t / 2 + 0.067), 0.752, 1.442, 0.035, "5b6167")
# Low attached railings at the side of Ketelmakerij and on the loggia.
for x, d, w, b, h in [(-5.64, 6.079, 2.303, -0.054, 1.108), (-9.461, 5.602, 2.238, cap, 1.014)]:
    for j in range(14):
        box(x - w / 2 + w * j / 13, b + h / 2, d, 0.025, h, 0.031, ink)
    for y in [b + 0.104, b + h]:
        box(x, y, d, w, 0.036, 0.047, char)
for x, z, s in [(-4.58, 6.054, 1), (-10.582, 5.612, 1), (-8.394, 5.612, 1)]:
    h = 0 if x > -5 else cap
    box(x, h + 1.031, z + 0.345 * s, 0.034, 0.056, 0.758, char)
finish("Fittings")

# Dated photographs show parked bikes beneath the projecting room
# and one against the curtain at the old marker.
for x, d, paint, step in [
    (-13.185, 6.304, "443b32", True),
    (-13.552, 5.865, "253545", False),
    (0.422, -1.073, "4a5053", False),
]:
    bicycle(x, level(x, d) + 0.039, paint, step, d)
finish("Bikes")

# A timber planter beside the side turning and a terracotta pot.
x, d = -5.511, 5.773
y = level(x, d) + 0.038
for u in [x - 0.841, x + 0.841]:
    box(u, y + 0.053, d, 0.113, 0.139, 0.649, dark)
box(x, y + 0.32, d, 2.167, 0.482, 0.68, "493731")
for j in range(8):
    h = y + 0.137 + j * 0.068
    for s in [-1, 1]:
        c = rng.choice(["806f5e", "867764", "83715b", "897863"])
        box(x, h, d + 0.366 * s, 2.222, 0.064, 0.052, c)
        box(x + 1.091 * s, h, d, 0.061, 0.064, 0.701, c)
        for t in [-1, 1]:
            box(x + t * 1.038, h, d + 0.397 * s, 0.017, 0.017, 0.013, dark)
for j in range(4):
    box(x + (j - 1.5) * 0.686, y + 0.374, d + 0.395, 0.046, 0.563, 0.032, iron)
turned(
    -0.849, level(-0.849, -1.227) + 0.031, -1.227, [(0, 0.122), (0.261, 0.178), (0.265, 0.194), (0.305, 0.192)], clay
)
finish("Timber")

for i in range(34):
    u = x + rng.uniform(-1.021, 1.021)
    z = d + rng.uniform(-0.255, 0.233)
    h = y + rng.uniform(0.602, 0.822)
    oval(u, h, z, 0.162, rng.uniform(0.126, 0.229), 0.138, rng.choice(["596637", "626c3b", "425432", "768152"]), 7)
for j in range(28):
    u = x - 0.569 + rng.uniform(-0.274, 0.263)
    z = d + rng.uniform(-0.237, 0.15)
    h = y + rng.uniform(0.776, 0.989)
    oval(u, h, z, 0.055, 0.042, 0.053, rng.choice(["777291", "958bac", "6466ac", "aeaccb"]), 5)
for j in range(12):
    a = j * pi / 6
    u = -0.849 + 0.137 * cos(a)
    z = -1.227 + 0.117 * sin(a)
    rod((-0.849, 0.314, -1.227), (u, 0.511, z), 0.014, green, 5)
    oval(u, 0.459, z, 0.064, 0.056, 0.048, green, 6)
    if j % 3 == 0:
        oval(u, 0.528, z, 0.034, 0.027, 0.039, "af753d", 6)
finish("Privet")


# The concrete lane has a dark central channel and a branch into
# Ketelmakerij. Raise both just clear of the existing road paint.
def paving(x0, x1, d0, d1, col, h=0.034):
    coords = [(x, level(x, d) + h, d) for x, d in [(x0, d0), (x0, d1), (x1, d1), (x1, d0)]]
    face(coords, col)


for a, b in [(-23.509, -16.3), (-16.3, -10.77), (-10.77, -4.4), (-4.4, 1.25), (1.25, 7.598)]:
    paving(a, b, -0.021, 5.459, concrete)
for a, b, d, z in [
    (-16.285, -14.191, -3.16, 0),
    (-14.212, -4.729, -1.459, 0),
    (-1.691, 5.042, -1.498, 0),
    (-19.691, -10.769, 5.459, 6.911),
    (-8.353, -4.4, 5.459, 6.887),
    (-4.4, 1.25, 5.459, 12.288),
]:
    paving(a, b, d, z, "aaa49d")
for j in range(14):
    u = -22.619 + j * 2.293
    paving(u, u + 0.009, 0.016, 5.443, "837e79", 0.038)
for d in [0.092, 5.382, 1.346, 4.096]:
    paving(-23.511, 7.599, d, d + 0.014, "8e887f", 0.038)
finish("Footway")
paving(-23.527, 7.611, 2.593, 2.834, "393837", 0.043)
paving(-1.774, -1.638, 2.834, 12.293, "42413f", 0.042)
for j in range(243):
    u = -23.512 + j * 0.128
    paving(u, u + 0.036, 2.603, 2.823, "585654", 0.051)
for j in range(66):
    d = 2.93 + j * 0.141
    paving(-1.767, -1.643, d, d + 0.026, "615d5b", 0.048)
for x, d in [(-1.343, 2.397), (-1.343, 3.006), (-10.898, 2.346)]:
    paving(x - 0.162, x + 0.162, d - 0.136, d + 0.136, "686460", 0.041)
    paving(x - 0.141, x + 0.141, d - 0.115, d + 0.115, "4d4946", 0.047)
    for j in range(6):
        u = x - 0.111 + j * 0.043
        paving(u, u + 0.016, d - 0.103, d + 0.103, "67625c", 0.049)
finish("Drain")

# Pendant street lamp on a sagging wire.
for x, a, u, b in [(-12.111, -1.45, -11.511, 5.431), (-3.345, -1.45, -4.724, 6.834)]:
    for attachment, d in [(x, a), (u, b)]:
        box(attachment, 5.37, d, 0.123, 0.123, 0.192, char)
        rod((attachment, 5.37, d), (x, 4.987, 2.711), 0.012, iron, 6)
    turned(x, 4.793, 2.711, [(0, 0.151), (0.133, 0.146), (0.162, 0.091), (0.203, 0.078)], char, 10)
    turned(x, 4.564, 2.711, [(0, 0.089), (0.222, 0.119)], "c2c3bd", 10)
    for j in range(6):
        a = j * pi / 3
        rod(
            (x + 0.102 * cos(a), 4.543, 2.711 + 0.102 * sin(a)),
            (x + 0.131 * cos(a), 4.796, 2.711 + 0.131 * sin(a)),
            0.009,
            char,
            5,
        )
    turned(x, 4.512, 2.711, [(0, 0.109), (0.033, 0.112)], ink, 10)
finish("Lamps")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Paswerkerij.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
