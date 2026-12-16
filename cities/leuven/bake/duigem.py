"""Winksele, Duigemstraat 11 and 11A.

blender -b --factory-startup --python cities/leuven/bake/duigem.py

The farmstead bends around an open drive. Depth increases towards the
south end of the lane, with the older brick house on the survey pin.
"""

import sys
from itertools import pairwise
from math import atan2, ceil, cos, hypot, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(278)
clay = "815446"
fired = "9c5541"
slate = "525253"
dark = "3b3230"
chalk = "ebebdd"
zinc = "aaa9a1"
metal = "696e71"
sash = "a39f95"
ash = "918379"
moss = "364e41"


def finish(name):
    save("Duigem_" + name)


def face(v, c):
    add(v, [tuple(range(len(v)))], c)


def slab(a, b, lo, hi, d, t, c):
    box((a + b) * 0.5, (lo + hi) * 0.5, d - t * 0.5, b - a, hi - lo, t, c)


def poly(v, r, c):
    for a, b in pairwise(v):
        rod(a, b, r, c, 6)


def level(x, d):
    # Bilinear interpolation of terrain samples in millimetres.
    a, b = min(12.999, max(0, (x + 12) / 2)), min(22.999, max(0, (d + 42) / 2))
    u, v = int(a), int(b)

    def row(j):
        return levels[j][u] * (1 - a + u) + levels[j][u + 1] * (a - u)

    return (row(v) * (1 - b + v) + row(v + 1) * (b - v)) * 0.001


# fmt: off
levels = (
    (-462, -440, -419, -398, -376, -355, -333, -312, -291, -268, -237, -207, -176, -145),
    (-425, -403, -382, -361, -339, -318, -297, -275, -254, -233, -207, -176, -146, -115),
    (-388, -367, -345, -324, -303, -281, -260, -239, -217, -196, -175, -146, -115, -84),
    (-351, -330, -309, -287, -266, -245, -223, -202, -180, -159, -138, -115, -85, -54),
    (-334, -307, -280, -254, -229, -208, -186, -165, -144, -122, -101, -80, -54, -23),
    (-325, -298, -271, -244, -218, -191, -164, -138, -111, -86, -64, -43, -22, 3),
    (-315, -288, -262, -235, -208, -182, -155, -128, -102, -75, -48, -21, 5, 21),
    (-303, -279, -252, -226, -199, -172, -146, -119, -92, -65, -39, -12, 15, 22),
    (-288, -270, -243, -216, -190, -163, -136, -110, -83, -56, -29, -3, 24, 23),
    (-272, -255, -234, -207, -180, -154, -127, -100, -74, -47, -20, 7, 33, 25),
    (-257, -239, -222, -198, -171, -144, -118, -91, -64, -38, -11, 16, 40, 26),
    (-241, -224, -206, -189, -162, -135, -108, -82, -55, -28, -2, 25, 41, 27),
    (-225, -208, -191, -173, -153, -126, -99, -72, -46, -19, 8, 34, 43, 28),
    (-210, -192, -175, -158, -140, -117, -90, -63, -36, -10, 17, 44, 44, 30),
    (-194, -177, -160, -142, -125, -107, -81, -54, -27, 0, 26, 53, 45, 31),
    (-179, -161, -144, -127, -109, -92, -71, -45, -18, 9, 36, 61, 47, 32),
    (-163, -146, -128, -111, -94, -76, -59, -35, -9, 18, 45, 62, 48, 34),
    (-147, -130, -113, -95, -78, -61, -43, -26, 1, 27, 54, 63, 49, 35),
    (-132, -114, -97, -80, -62, -45, -28, -10, 10, 37, 63, 65, 50, 36),
    (-116, -99, -81, -64, -47, -29, -12, 5, 23, 46, 73, 66, 52, 38),
    (-119, -97, -75, -53, -31, -14, 3, 21, 38, 55, 81, 67, 53, 35),
    (-128, -106, -84, -62, -40, -18, 4, 26, 48, 70, 83, 62, 42, 21),
    (-120, -108, -93, -70, -48, -26, -4, 18, 40, 62, 66, 53, 46, 21),
    (-110, -98, -86, -74, -57, -35, -13, 9, 31, 53, 47, 31, 31, 31),
)
# fmt: on


# Draw each elevation along its own surveyed edge. Face the inside
# walls into the court and fold the side of the workshop to the lane.
def along(start, p, q):
    move(start, p[0], 0, p[1], atan2(p[1] - q[1], q[0] - p[0]))


def span(p, q):
    return hypot(p[0] - q[0], p[1] - q[1])


def wall(p, q, holes, top, colour, base=-0.901):
    marker = len(vertices)
    prev = 0
    for at, w, sill, head in holes:
        l, r = at - w * 0.5, at + w * 0.5
        slab(prev, l, base, top, 0, 0.353, colour)
        slab(l, r, base, sill, 0, 0.353, colour)
        slab(l, r, head, top, 0, 0.353, colour)
        prev = r
    slab(prev, span(p, q), base, top, 0, 0.353, colour)
    along(marker, p, q)


def gable(p, q, top, h, topColour):
    face([(p[0], top, p[1]), ((p[0] + q[0]) * 0.5, h, (p[1] + q[1]) * 0.5), (q[0], top, q[1])], topColour)


# Widths of openings are estimates. The two upper casements stop below
# the gutter, directly over the two arched windows on the left.
farm = (-9.94, -0.51)
bend = (4.46, 0.03)
corner = (5.12, -8.43)
gate = (-12.52, -9.76)
back = (-11.98, -18.15)
works = (6.16, -18.43)
end = (6.37, -40.44)
west = (-23.44, -40.7)
middle = (-23.63, -18.93)
elbow = (-10.1, 3.16)
barn = (-38.8, 1.93)
return_barn = (-38.01, -13.44)
store = (-26.17, -13)
house = [
    (2.12, 1.267, 0.793, 2.486),
    (6.641, 1.237, 0.793, 2.486),
    (8.941, 1.048, 0.042, 2.367),
    (11.777, 1.198, 0.793, 2.456),
]
high = [(x, 1.113, 3.185, 4.114) for x, *_ in house[:2]]
yard = [(2.415, 0.861, 1.323, 2.001), (5.329, 0.872, 1.321, 2.013), (8.044, 1.034, -0.017, 2.257)]
hatch = [(5.329, 0.891, 3.071, 3.948)]
store_bays = [(x, 0.693, 1.53, 2.178) for x in [20.294, 23.171, 26.232]]
shop = [
    (7.624, 5.48, -0.137, 4.393),
    (12.31, 1.039, -0.026, 2.249),
    (14.709, 1.858, 1.01, 2.176),
    (17.003, 1.701, 1.01, 2.176),
]
lane = [
    (5.643, 3.43, -0.151, 2.64),
    (12.044, 4.827, -0.216, 4.18),
    (16.726, 1.812, 0.899, 2.172),
    (19.312, 1.795, 0.899, 2.172),
]
loft = [(x, w, 3.101, 4.356) for x, w, *_ in lane[2:]]
wall(farm, bend, house, 2.886, clay)
wall(corner, gate, yard, 2.88, clay)
wall(farm, bend, high, 4.497, clay, 2.886)
wall(corner, gate, hatch, 4.497, clay, 2.88)
wall(bend, corner, [], 4.497, clay)
gable(bend, corner, 4.497, 7.144, clay)
wall(gate, farm, [], 4.497, clay)
gable(gate, farm, 4.497, 7.144, clay)
wall(barn, elbow, store_bays, 2.906, clay)
wall(elbow, farm, [], 2.906, clay)
wall(return_barn, barn, [], 2.906, clay)
gable(return_barn, barn, 2.906, 5.51, clay)
wall(store, return_barn, [], 2.906, clay)
wall((-25.8, -18.95), store, [], 4.71, clay)
wall(middle, (-25.8, -18.95), [], 4.71, clay)
wall(back, works, shop, 5.069, fired)
split = (6.306, -33.5)
wall(works, split, lane[:2], 5.069, fired)
for win, lo, hi in [(lane[2:], -0.9, 2.769), (loft, 2.769, 5.069)]:
    wall(split, end, [(x - span(works, split), w, y, h) for x, w, y, h in win], hi, fired, lo)
# No joints through either large vehicle door.
wall(end, west, [], 5.069, fired)
wall(west, middle, [], 5.069, fired)
wall(middle, back, [], 5.069, fired)
gable(middle, works, 5.069, 7.491, fired)
gable(end, west, 5.069, 7.491, fired)
# Low wall along the drive leaves the workshop approach open at the rear.
wall((4.986, -12.86), (6.953, -12.86), [], 0.496, fired)
wall((5.121, -17.869), (5.031, -12.874), [], 0.497, fired)
finish("Brick")


def lintel(x, w, y):
    # Slight segmental arch with the stretchers set on edge.
    for i in range(-9, 10):
        r = i / 9
        box(
            x + r * w * 0.541,
            y + 0.087 + 0.054 * (1 - r * r),
            0.011,
            w * 0.054,
            0.201,
            0.048,
            rng.choice(["935a47", "885144", "704235", "754633"]),
            -0.153 * r,
        )


def frame(opening, shut=False, yellow=False):
    x, w, lo, hi = opening
    y = (lo + hi) * 0.5
    h = hi - lo
    box(x, y, -0.211, w, h, 0.067, "313739")
    if shut:
        box(x, y, -0.129, w - 0.055, h - 0.086, 0.058, "a9a7a4")
        for i in range(1, round(h / 0.052)):
            box(x, lo + i * 0.052, -0.096, w - 0.085, 0.011, 0.014, metal)
    else:
        for i in [-1, 1]:
            box(x + i * w * 0.232, y, -0.151, w * 0.44, h - 0.109, 0.046, rng.choice(["46535a", "5b666b", "39454b"]))
        box(x, y, -0.096, 0.041, h, 0.062, metal)
        if yellow:
            box(x + 0.351, y + 0.013, -0.118, 0.473, 0.338, 0.017, "edd376")
            for k in range(3):
                box(x + 0.351, y + 0.083 - 0.055 * k, -0.106, 0.371 - k * 0.026, 0.016, 0.006, "a9813c")
    for a in [-1, 1]:
        box(x + a * (w * 0.5 - 0.029), y, -0.098, 0.058, h, 0.067, sash)
        box(x, y + a * (h * 0.5 - 0.031), -0.096, w, 0.062, 0.083, sash)
    box(x, lo - 0.037, -0.031, w + 0.127, 0.079, 0.263, ash)


def person(opening, col):
    x, w, lo, hi = opening
    y = (lo + hi) * 0.5
    h = hi - lo
    box(x, y, -0.172, w, h, 0.121, dark)
    box(x, y, -0.095, w - 0.074, h - 0.076, 0.042, col)
    for i in range(1, 7):
        box(x + w * (i / 7 - 0.5), y, -0.069, 0.013, h - 0.106, 0.009, dark)
    for a in [-1, 1]:
        box(x + a * (w * 0.5 - 0.033), y, -0.084, 0.059, h, 0.085, col)
        box(x, y + a * (h * 0.5 - 0.034), -0.06, w, 0.071, 0.091, col)
    box(x + w * 0.327, lo + 1.025, -0.044, 0.051, 0.165, 0.041, metal)
    rod((x + w * 0.327, lo + 1.058, -0.044), (x + w * 0.327, lo + 1.058, 0.026), 0.019, zinc)
    rod((x + w * 0.327, lo + 1.058, 0.026), (x + w * 0.217, lo + 1.058, 0.026), 0.016, zinc)
    box(x, lo - 0.071, -0.011, w + 0.095, 0.174, 0.339, "83807a")


start = len(vertices)
slab(0, 8.398, -0.343, 0.776, 0.013, 0.043, "94877b")
slab(9.482, 14.404, -0.343, 0.776, 0.013, 0.043, "94877b")
for i in [0, 1, 3]:
    x, w, lo, hi = hole = house[i]
    lintel(x, w, hi)
    # Partly lowered blinds and a fine net behind the two main sashes.
    frame(hole)
    box(x, 1.541, -0.063, w - 0.128, 1.382, 0.014, "a8a6a6")
    for k in range(-6, 7):
        box(x + 0.077 * k, 1.514, -0.053, 0.009, 1.321, 0.009, "c4c0be")
    for k in range(6):
        box(x, hi - 0.048 * k - 0.064, -0.046, w - 0.061, 0.043, 0.027, chalk)
for hole in high:
    frame(hole, True)
person(house[2], chalk)
box(house[2][0], 2.233, -0.03, 0.984, 0.208, 0.073, slate)
for j in range(1, 29):
    box(house[2][0], 0.059 + j * 0.071, -0.051, 0.91, 0.068, 0.064, "dedfdb")
along(start, farm, bend)
start = len(vertices)
for hole in store_bays:
    frame(hole)
along(start, barn, elbow)
start = len(vertices)
for hole in yard[:2] + hatch:
    frame(hole)
    lintel(hole[0], hole[1], hole[3])
person(yard[-1], moss)
along(start, corner, gate)
finish("Porch")


# Shallow reveals behind the three industrial shutters. Leave the court
# gate partly raised over an opaque shadow so the interior stays private.
def roller(opening, col, lift, depth):
    x, w, lo, hi = opening
    y = (lo + hi) * 0.5
    h = hi - lo
    box(x, y, -depth, w, h, 0.118, "302e2c")
    for a in [-1, 1]:
        box(x + a * (w * 0.5 - 0.046), y, -0.128, 0.099, h, 0.176, slate)
        box(x + a * (w * 0.5 - 0.109), y, -0.109, 0.031, h, 0.195, zinc)
    box(x, hi - 0.148, -0.135, w + 0.088, 0.264, 0.296, metal)
    n = ceil((hi - lo - lift) / 0.164)
    step = (h - lift) / n
    for i in range(n):
        box(x, lo + lift + (i + 0.5) * step, -0.117, w - 0.194, step * 0.988, 0.059, col)
        box(x, lo + lift + i * step, -0.082, w - 0.192, 0.022, 0.023, metal)
    box(x, lo + lift + 0.023, -0.082, w - 0.184, 0.046, 0.039, dark)
    box(x, lo - 0.139, -0.128, w + 0.133, 0.292, 0.641, "8c8478")


start = len(vertices)
roller(shop[0], "94958d", 2.998, 0.33)
person(shop[1], "684533")
for hole in shop[2:]:
    frame(hole, False, hole == shop[-1])
along(start, back, works)
start = len(vertices)
roller(lane[0], "dcdbd2", 0, 0.336)
roller(lane[1], "818278", 0, 0.36)
for hole in lane[2:] + loft:
    frame(hole)
along(start, works, end)

start = len(vertices)
L = span(gate, back)
box(L / 2, 2.193, -0.126, L, 6.081, 0.341, "a38c71")
for i in range(58):
    box(L * i / 58, 4.384, 0.049, 0.043, 1.739, 0.065, "c1a17f")
for i in [-1, 1]:
    box(L / 2 + i * 1.686, 1.631, 0.042, 3.349, 3.715, 0.143, "773538")
    for j in range(14):
        box(L / 2 + i * 1.686 + (j - 6.5) * 0.229, 1.633, 0.131, 0.041, 3.72, 0.048, "8c4244")
    box(L / 2 + i * 3.426, 1.595, 0.131, 0.12, 3.913, 0.164, metal)
box(L / 2, 3.581, 0.143, 7.143, 0.127, 0.143, zinc)
along(start, gate, back)
finish("Shed")


# Surfaces meet at the ridge halfway up each end wall. Run the gutter
# parallel to each eave even on the splayed south gable.
def mix(p, q, t):
    return tuple(a + (b - a) * t for a, b in zip(p, q))


def xyz(p, y):
    return p[0], y, p[1]


def roof(p, q, r, s, h, y, c, metallic=False):
    a = xyz(mix(p, s, 0.5), y)
    b = xyz(mix(q, r, 0.5), y)
    rod(a, b, 0.102, metal if metallic else "aa5a3d")
    for P, Q, A, B in [(p, q, a, b), (r, s, b, a)]:
        side = mix(A, xyz(P, h), 1.032)
        end = mix(B, xyz(Q, h), 1.032)
        add([side, end, B, A], [(0, 1, 2), (2, 3, 0)], c)
        for u, v in [(A, side), (B, end), (side, end)]:
            rod(u, v, 0.069, slate if metallic else "833f2f", 6)
        rod(mix(side, A, 0.013), mix(end, B, 0.013), 0.097, metal)
        n = ceil(span(P, Q) / (0.457 if metallic else 0.213))
        for i in range(1, n):
            rod(
                mix(side, end, i / n),
                mix(A, B, i / n),
                0.017 if metallic else 0.028,
                rng.choice(["484747", "5a5957", "535959"] if metallic else ["a35438", "b45f3e", "a95133"]),
                5,
            )


roof(farm, bend, corner, gate, 4.497, 7.144, "ad5c40")
roof(barn, elbow, (-13.187, -13.21), return_barn, 2.906, 5.51, "7c4c3a")
finish("Tile")
roof(works, end, west, middle, 5.069, 7.491, "514f4c", True)
# Patch the short central link between both wings.
face(
    [(-25.799, 4.738, -18.942), (-26.183, 4.738, -4.855), (-12.521, 4.738, -4.819), (-12.37, 4.738, -18.171)],
    "5d5a56",
)
box(-12.156, 4.894, -13.927, 0.461, 0.691, 8.429, "897968")
face(
    [(-12.156, 5.245, -18.729), (-12.156, 5.245, -9.173), (-25.888, 4.695, -9.179), (-25.812, 4.692, -18.926)],
    "736964",
)
finish("Roof")

for p in [bend, corner, works, end, gate]:
    x, d = p
    y = 4.414 if p in [bend, corner, gate] else 4.941
    poly([(x + 0.061, -0.466, d), (x + 0.061, y - 0.46, d), (x + 0.193, y - 0.208, d), (x + 0.193, y, d)], 0.065, zinc)
    for k in [0.541, 1.918, 3.737]:
        rod((x + 0.061, k, d), (x + 0.061, k + 0.08, d), 0.079, metal)
poly([(4.534, 0.403, 0.118), (4.577, 1.744, -0.024), (4.927, 3.496, -3.491), (5.27, 4.437, -8.603)], 0.068, zinc)
for p, q in [((4.577, 1.744, -0.024), (4.927, 3.496, -3.491)), ((4.927, 3.496, -3.491), (5.27, 4.437, -8.603))]:
    for t in (0.27, 0.73):
        x, y, d = mix(p, q, t)
        box(x - 0.071, y, d, 0.194, 0.058, 0.068, metal)
        rod(mix(p, q, t - 0.01), mix(p, q, t + 0.01), 0.075, metal)
box(-4.311, 6.874, -4.311, 0.439, 1.453, 0.529, clay)
box(-4.311, 7.607, -4.311, 0.535, 0.096, 0.604, "726864")
box(-4.311, 7.666, -4.311, 0.416, 0.032, 0.491, "322f2c")
# Green box near the inner corner of the roadside gable.
start = len(vertices)
box(7.823, 1.344, 0.123, 0.446, 0.411, 0.229, moss)
box(7.823, 1.551, 0.123, 0.496, 0.047, 0.263, "576855")
box(7.823, 1.438, 0.245, 0.29, 0.037, 0.033, "282c23")
box(7.823, 1.292, 0.242, 0.183, 0.072, 0.022, "946f4a")
along(start, bend, corner)
finish("Gutters")

# Single post in the yellow border. Only the sale notice (no invented
# trading name, logo, contact or opening times) faces the south bend.
start = len(vertices)
box(0, 0.448, -0.076, 0.091, 1.602, 0.091, "7d7b6d")
box(0, 1.123, -0.034, 1.03, 0.602, 0.062, "646153")
box(0, 1.123, 0, 1.049, 0.598, 0.034, "fcf9e9")
for x in [-0.477, 0.477]:
    for y in [0.864, 1.379]:
        rod((x, y, 0.015), (x, y, 0.023), 0.013, metal, 6)
for s, y, w, h, c in [
    ("AARDAPPELEN", 1.293, 0.896, 0.106, "b72019"),
    ("TE KOOP", 1.119, 0.533, 0.086, "676055"),
    ("TOMATEN", 0.947, 0.771, 0.118, "302c26"),
]:
    sign(s, 0, y, 0.02, w, h, c)
move(start, 6.282, 0, -12.715, 0.765)
finish("Plaque")


# Brick aprons and concrete panels. Use the actual terrain profile,
# including the small fall under the barn on the west.
def paving(p, q, r, s, n, m, col, gap=0, h=0.029):
    for i in range(n):
        for j in range(m):
            points = []
            for a, b in [(0, 0), (0, 1), (1, 1), (1, 0)]:
                t = (i + gap + a * (1 - 2 * gap)) / n
                x, d = mix(mix(p, q, t), mix(s, r, t), (j + gap + b * (1 - 2 * gap)) / m)
                points.append((x, level(x, d) + h, d))
            add(points, [(0, 1, 2), (2, 3, 0)], rng.choice(col))


paving(farm, (-0.783, -0.231), (-0.841, 3.151), elbow, 8, 4, ["676a40", "6e6c45", "66693b"], h=0.034)
apron = ((-1.033, -0.316), bend, (1.89, 3.217), (-0.923, 3.217))
paving(*apron, 5, 4, ["74675d"], h=0.019)
paving(*apron, 21, 24, ["a07967", "aa826f", "936f5e", "987864", "b08c78"], 0.033)
finish("Footway")
concrete = ["aa9e8d", "aba18f", "a99f8d", "afa593", "aea491"]
paving((-12.284, -18.215), (4.835, -18.478), (4.804, -8.393), gate, 14, 9, concrete)
paving((4.796, -12.466), (9.287, -12.337), (8.165, -8.41), (4.79, -8.393), 4, 4, concrete)
paving((4.764, -18.487), (9.983, -18.428), (9.293, -12.338), (4.765, -12.467), 5, 6, concrete)
paving(end, (13.651, -40.302), (10.448, -18.459), works, 5, 19, concrete)
for i in range(4):
    a = 1.285 - 3.404 * i
    for j in range(6):
        d = -9.287 - 0.46 * i - 1.583 * j
        rod((a, level(a, d) + 0.022, d), (a, level(a, d - 1.583) + 0.022, d - 1.583), 0.011, "61594d", 5)
# Soil under the two flower borders.
paving((4.849, -12.969), (7.034, -12.948), (7.038, -12.438), (4.847, -12.427), 5, 1, ["584730", "574934"], h=0.045)
paving((5.277, -17.789), (5.896, -17.784), (5.886, -13.125), (5.246, -13.125), 2, 7, ["614c37", "594633"], h=0.049)
paving((5.064, -8.222), (5.614, -8.268), (5.345, -6.29), (4.899, -6.236), 2, 5, ["524331", "625038"], h=0.043)
finish("Forecourt")

# Garden side. The stepped wire fence ends before the house door.
for p, q in [((-10.113, 3.265), (-0.842, 3.151)), ((-0.842, 3.151), (-0.782, -0.062))]:
    n = ceil(span(p, q) / 2.322)
    for i in range(n + 1):
        x, d = mix(p, q, i / n)
        rod((x, -0.232, d), (x, level(x, d) + 1.126, d), 0.039, moss)
    for y in [0.16, 0.574, 0.912, 1.019]:
        rod(xyz(p, level(*p) + y), xyz(q, level(*q) + y), 0.014, "565641", 5)
    for i in range(n * 10):
        x, d = mix(p, q, i / (n * 10))
        rod((x, level(x, d) + 0.055, d), (x, level(x, d) + 1.009, d), 0.007, "675f53", 4)
for x in [1.317, 2.554]:
    box(x, 0.204, 1.016, 0.087, 0.441, 0.437, "513e34")
for i in range(4):
    for d in [0.833, 1.202]:
        box(1.938, 0.127 + i * 0.071, d, 1.207, 0.065, 0.031, "734633")
box(1.938, 0.183, 1.016, 1.211, 0.265, 0.359, "463532")
box(6.018, 0.518, -12.97, 2.117, 0.066, 0.379, ash)
box(5.246, 0.531, -15.413, 0.369, 0.075, 4.996, ash, 0.014)
finish("Fences")


def flowers(x, y, d, n, colour):
    for i in range(n):
        q = 2.394 * i
        px, pd = x + 0.193 * sin(q), d + 0.143 * cos(q)
        y1 = y + rng.uniform(0.133, 0.329)
        rod((x, y - 0.052, d), (px, y1, pd), 0.006, "59612d", 4)
        # Fold the leaf faces away from the stem. Vary their heights,
        # then add two small whorls of petals over a dark orange disc.
        for k in range(5):
            a = q + k * 2.399
            u, v = sin(a), cos(a)
            x0, y0, d0 = mix((x, y, d), (px, y1, pd), 0.314 + k * 0.095)
            x1, d1 = x0 + 0.082 * u, d0 + 0.082 * v
            add(
                [
                    (x0, y0, d0),
                    (x1 + 0.038 * v, y0 + 0.03, d1 - 0.038 * u),
                    (x0 + 0.151 * u, y0 + 0.052, d0 + 0.151 * v),
                    (x1 - 0.038 * v, y0 + 0.03, d1 + 0.038 * u),
                    (x1, y0 + 0.055, d1),
                ],
                [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)],
                rng.choice(["56612d", "646934", "636d33", "51572d"]),
            )
        shade = rng.choice(colour)
        rod((px, y1 - 0.009, pd), (px, y1 + 0.015, pd), 0.022, "de7e28", 6)
        for k in range(9):
            a = k * 2.399
            u, v = sin(a), cos(a)
            h = 0.014 + 0.013 * (k % 2)
            face(
                [
                    (px, y1, pd),
                    (px + 0.031 * u - 0.021 * v, y1 + h * 0.529, pd + 0.031 * v + 0.021 * u),
                    (px + 0.053 * u, y1 + h, pd + 0.053 * v),
                    (px + 0.031 * u + 0.021 * v, y1 + h * 0.529, pd + 0.031 * v - 0.021 * u),
                ],
                shade,
            )


for k in range(127):
    x = rng.uniform(-9.4, -1.131)
    d = rng.uniform(0.19, 2.877)
    y = level(x, d)
    for i in range(6):
        u, v = sin(2.4 * i), cos(2.4 * i)
        face(
            [
                (x - 0.009 * v, y, d + 0.009 * u),
                (x + 0.009 * v, y, d - 0.009 * u),
                (x + 0.065 * u, y + rng.uniform(0.06, 0.17), d + 0.065 * v),
            ],
            rng.choice(["666d3b", "797d45", "5e673b"]),
        )
for i in range(6):
    flowers(1.471 + 0.18 * i, 0.303, 1.021, 5, ["d56547", "f7e0b0", "923937"])
for i in range(11):
    flowers(5.097 + 0.181 * i, level(6, -12.73) + 0.038, -12.656, 6, ["fac743", "ffca36", "eabe27"])
for i in range(14):
    flowers(5.578 + 0.006 * i, 0.056, -13.293 - 0.32 * i, 5, ["f5c52f", "e2ae2d", "e5c252"])
for i in range(7):
    flowers(5.147 + 0.021 * i, 0.078, -6.661 - 0.215 * i, 4, ["ffcb56", "e3b534", "e3ba27"])
finish("Privet")
for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Duigem.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
