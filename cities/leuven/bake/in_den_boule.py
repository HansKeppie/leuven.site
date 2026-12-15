"""In Den Boule, Augustijnenstraat 2 and its Vaartstraat return.
blender -b --factory-startup --python cities/leuven/bake/in_den_boule.py
"""

import sys
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
chalk, plaster, ivory, joint = "f1ece5", "e5dfd9", "f7f4e9", "b2aaa1"
dark, iron, black, lead = "302e2e", "39383b", "222125", "514e4a"
green, louvre, moss = "193531", "27433a", "335145"
oak, brass, bronze, copper = "826048", "dcb677", "97745a", "95705b"
red, ochre, slate = "b83327", "e9b64a", "514e50"
door = -0.194
# Each face follows the game footprint from left to right when viewed
# from the pavement. Ends are shared, including the painted bevel.
A, B, C, D, E, F = (-3.85, 0.052), (5.46, 0.052), (5.89, -6.4), (-4.82, -6.692), (-5.66, -1.35), (-9.09, -6.736)
front = (A, B)
side = (B, C)
bevel = (E, A)
end = (D, E)
garden = (F, E)


def span(face):
    (x, z), (q, d) = face
    return hypot(q - x, d - z)


def align(start, face):
    (x, z), (q, d) = face
    move(start, x, 0, z, atan2(z - d, q - x))


def slab(a, b, low, high, z, depth, c):
    box((a + b) / 2, (low + high) / 2, z, b - a, high - low, depth, c)


def frame(x, y, z, w, h, trim, d, c):
    for k in [-1, 1]:
        box(x + k * (w - trim) / 2, y, z, trim, h, d, c)
        box(x, y + k * (h - trim) / 2, z, w - 2 * trim, trim, d, c)


def patch(points, z, c):
    add([(x, y, z) for x, y in points], [tuple(range(len(points)))], c)


def disc(x, y, w, h, z, c, n=18):
    patch([(x + w * cos(i * 2 * pi / n), y + h * sin(i * 2 * pi / n)) for i in range(n)], z, c)


def tube(points, r, c, n=7):
    for a, b in pairwise(points):
        rod(a, b, r, c, n)


def spot(x, y, z=0.037):
    rod((x, y, z), (x, y + 0.108, z + 0.341), 0.013, iron)
    box(x, y + 0.09, z + 0.341, 0.132, 0.093, 0.083, black)
    box(x, y + 0.043, z + 0.341, 0.109, 0.012, 0.059, "e2d9be")


def anchor(x, y, h):
    box(x, y, 0.032, 0.026, h, 0.044, iron)
    box(x, y, 0.061, 0.041, 0.093, 0.027, black)
    rod((x, y, 0.054), (x, y, 0.092), 0.016, lead, 6)


# The door sits directly under the centre window. The upper tank
# occupies a blind opening above the middle window on Vaartstraat.
front_bays = [door - A[0] + 2.241 * i for i in [-1, 0, 1]]
side_bays = [1.404, 3.396, 5.386]
upper = (4.775, 6.617)
lower = (0.872, 3.084)
faces = [(front, front_bays), (side, side_bays), (bevel, []), (end, [2.481])]
for face, bays in faces:
    start = len(vertices)
    w = span(face)
    slab(0, w, -0.456, 7.233, -0.392, 0.437, joint)
    # Recesses in the ruled white render and a dark continuous dado.
    opening = []
    for j, x in enumerate(bays):
        opening.append((x - 0.581, x + 0.581, *upper))
        if face != end:
            if face == front and j == 1:
                opening.append((x - 0.654, x + 0.654, -0.46, 3.219))
            else:
                opening.append((x - 0.594, x + 0.594, *lower))

    def dress(a, b, y0, y1):
        if b - a > 0.002:
            slab(a, b, y0, y1, -0.078, 0.173, plaster if y0 >= 0.533 else dark)

    heights = {-0.457, 0.536, 7.224}
    for _, _, p, q in opening:
        heights.update([p, q])
    for low, high in pairwise(sorted(heights)):
        u = 0
        for a, b, p, q in opening:
            if p <= low and q >= high:
                dress(u, a, low, high)
                u = b
        dress(u, w, low, high)
    for i in range(1, 21):
        y = 0.533 + 0.322 * i
        u = 0
        for a, b, p, q in opening:
            if p - 0.016 <= y <= q + 0.016:
                slab(u, a, y - 0.008, y + 0.008, 0.009, 0.006, joint)
                u = b
        slab(u, w, y - 0.008, y + 0.008, 0.009, 0.006, joint)
    # Stone wedges around the high openings, sill, cables and iron ties.
    for i, x in enumerate(bays):
        for y in [upper[1]] + ([] if face == end else [3.219 if face == front and i == 1 else lower[1]]):
            for k in [-2, -1, 1, 2]:
                rod((x + 0.274 * k, y, 0.014), (x + 0.359 * k, y + 0.354, 0.014), 0.006, joint, 5)
        box(x, 4.729, 0.028, 1.281, 0.089, 0.133, ivory)
        if face != end and (face == side or i != 1):
            box(x, 0.826, 0.029, 1.307, 0.087, 0.139, ivory)
    for y, h, d, c in [
        (7.018, 0.092, 0.17, chalk),
        (7.13, 0.124, 0.324, ivory),
        (7.237, 0.103, 0.456, plaster),
        (7.325, 0.088, 0.479, lead),
    ]:
        box(w * 0.5, y, 0.068, w + 0.18, h, d, c)
    if face == front:
        for x in [0.381, 2.553, 4.763, 7.251, 8.953]:
            anchor(x, 3.389, 0.642)
        for x in [0.472, 4.943, 6.975]:
            anchor(x, 6.721, 0.518)
        for x in [0.36, 2.595, 6.663, 8.819]:
            spot(x, 7.066, 0.168)
    elif face == side:
        for x in [0.418, 2.368, 4.627, 6.242]:
            anchor(x, 3.561, 0.611)
            anchor(x, 6.333, 0.609)
    elif face == bevel:
        for x in [0.385, 1.911]:
            anchor(x, 3.068, 0.703)
    elif face == end:
        for x in [0.368, 1.321, 3.61, 4.917]:
            anchor(x, 6.362, 0.657)
        rod((4.146, 2.614, 0.091), (4.146, 7.216, 0.091), 0.067, "8d8c85")
    align(start, face)
# Dark framed doorway, horizontal transom, pane and diamond grille.
save("Boule_Render")
box(door, 1.102, 0.003, 1.299, 2.462, 0.144, green)
for i in range(11):
    box(door + (i - 5) * 0.096, 1.202, 0.078, 0.092, 2.215, 0.024, [louvre, green, green][i % 3])
for k in [-1, 1]:
    box(door + k * 0.598, 1.45, 0.131, 0.171, 3.188, 0.156, dark)
    box(door + k * 0.496, 1.157, 0.112, 0.053, 2.204, 0.083, moss)
for h, t, c in [(0.109, 0.192, bronze), (2.371, 0.197, green), (3.145, 0.162, dark)]:
    box(door, h, 0.127, 1.077, t, 0.109, c)
box(door, 3.244, 0.143, 0.122, 0.247, 0.172, iron)
box(door, 0.023, 0.163, 1.177, 0.074, 0.285, lead)
patch([(door, 1.306), (door + 0.156, 1.572), (door, 1.846), (door - 0.156, 1.572)], 0.102, "191e20")
for k in [-1, 1]:
    rod((door - k * 0.177, 1.348, 0.116), (door + k * 0.177, 1.806, 0.116), 0.014, brass)
for y in [1.046, 1.748]:
    oval(door + 0.406, y, 0.127, 0.036, 0.037, 0.023, brass, 8)
box(door + 0.603, 1.282, 0.232, 0.149, 0.322, 0.127, iron)
box(door + 0.603, 1.327, 0.304, 0.094, 0.017, 0.024, black)
sign("2", door + 0.604, 1.923, 0.218, 0.088, 0.135, brass)
save("Boule_Door")

# White casements, diamond leadwork and folded louvres. Both front
# shutters are open as on the operator's current exterior photograph.
windows = []
for face, bays in faces:
    for row, (base, head) in enumerate([lower, upper]):
        if not row and face == end:
            continue
        for i, x in enumerate(bays):
            if (face == front and not row and i == 1) or (face == side and row and i == 1):
                continue
            windows.append((face, i, x, base, head, row))


def diamonds(x, y, w, h, z, key):
    # Clip the lead cames to the perimeter of each sash.
    for k in [-1, 1]:
        for j in range(-9, 10):
            m = k * 1.382
            b = j * 0.349
            a, c = sorted([(-h / 2 - b) / m, (h / 2 - b) / m])
            lo, hi = max(a, -w / 2), min(c, w / 2)
            if hi - lo > 0.008:
                rod((x + lo, y + m * lo + b, z), (x + hi, y + m * hi + b, z), 0.008, lead, 5)
    for i in range(-4, 5):
        for j in range(-6, 7):
            if (i + j) % 2 or abs(i * 0.126) + 0.127 > w * 0.5 or abs(j * 0.1745) + 0.175 > h * 0.5:
                continue
            u, v = x + i * 0.126, y + j * 0.1745
            patch(
                [(u, v - 0.173), (u + 0.125, v), (u, v + 0.173), (u - 0.125, v)],
                z - 0.007,
                ["725341", "503b35", "896247", "314847", "59484a", "a57d45", "44474c", "505354"][
                    (i * 3 + j + key) % 8
                ],
            )


for face, i, x, y0, y1, row in windows:
    start = len(vertices)
    box(x, (y0 + y1) / 2, -0.114, 1.181, y1 - y0, 0.055, "474344" if row else "634539")
    align(start, face)
box(door, 2.768, 0.105, 0.998, 0.628, 0.071, "926849")
save("Boule_Glass")

for face, i, x, y0, y1, row in windows:
    start = len(vertices)
    height = y1 - y0
    bar = y1 - (0.499 if row else 0.667)
    frame(x, (y0 + y1) / 2, -0.033, 1.141, height, 0.058, 0.098, ivory)
    box(x, bar, -0.024, 1.08, 0.089, 0.117, chalk)
    box(x, (bar + y0) / 2, -0.029, 0.064, bar - y0, 0.132, ivory)
    for base, top in [(y0 + 0.032, bar - 0.037), (bar + 0.039, y1 - 0.033)]:
        diamonds(x, (base + top) / 2, 1.084, top - base, -0.061, i + 2 * row)
    if face == front and row:
        # Baskets on the three upper windows. Each iron has a bowed foot.
        for dx in [-0.605, 0.605]:
            box(x + dx, y0 + 0.11, 0.133, 0.032, 0.366, 0.029, black)
            rod((x + dx, y0 + 0.281, 0.038), (x + dx, y0 + 0.281, 0.334), 0.016, iron)
        box(x, y0 + 0.281, 0.325, 1.251, 0.039, 0.037, black)
        box(x, y0 - 0.043, 0.259, 1.251, 0.029, 0.234, black)
        for j in range(-4, 5):
            u = x + j * 0.14
            tube(
                [(u, y0 - 0.053, 0.249), (u, y0 + 0.039, 0.357), (u, y0 + 0.127, 0.36), (u, y0 + 0.281, 0.323)],
                0.012,
                iron,
                5,
            )
        box(x, y0 + 0.028, 0.194, 1.034, 0.139, 0.198, moss)
    if not row and (face == front or (face == side and i == 2)):
        for k in [-1, 1]:
            u = x + k * (0.875 if face == front else 0.287)
            frame(u, (y0 + y1) / 2, 0.095, 0.559, height, 0.045, 0.072, green)
            box(u, (y0 + y1) / 2, 0.068, 0.524, height - 0.064, 0.037, "162320")
            for t in range(23):
                box(u, y0 + 0.103 + t * 0.092, 0.122, 0.489, 0.048, 0.067, louvre)
                box(u, y0 + 0.084 + t * 0.092, 0.153, 0.483, 0.015, 0.022, moss)
            for y in [y0 + 0.17, y1 - 0.154]:
                box(u - k * 0.182, y, 0.171, 0.172, 0.028, 0.018, iron)
    align(start, face)
save("Boule_Casements")

# A continuous outline of the roof follows the chamfer around the west
# and returns across Vaartstraat. The taller house behind keeps its roof.
start = len(vertices)
g = span(garden)
slab(0, g, -0.362, 2.911, -0.184, 0.426, "ece9e1")
slab(0, g, -0.248, 0.52, 0.034, 0.045, iron)
for i in range(13):
    box(0.231 + i * 0.493, 2.646, 0.113, 0.132, 0.284, 0.154, ivory)
    box(0.231 + i * 0.493, 2.797, 0.141, 0.174, 0.071, 0.204, plaster)
for y, t, d, c in [(2.906, 0.089, 0.224, ivory), (3.001, 0.118, 0.368, lead)]:
    box(g * 0.5, y, 0.023, g + 0.087, t, d, c)
align(start, garden)
save("Boule_Lime")
start = len(vertices)
box(3.043, 1.235, 0.062, 1.133, 2.577, 0.109, green)
for i in range(8):
    box(3.043 + (i - 3.5) * 0.136, 1.177, 0.132, 0.129, 2.437, 0.039, moss)
frame(3.043, 1.251, 0.163, 1.214, 2.592, 0.076, 0.114, iron)
box(3.368, 1.01, 0.213, 0.095, 0.043, 0.09, brass)
align(start, garden)


# Low slate over the wall. Attach the roof to the foot of the west gable.
def plane(points, c):
    add(points, [tuple(range(len(points)))], c)


plane([(x, 3.027, z) for x, z in [F, E, D]], slate)
for j in range(3):
    start = len(vertices)
    face = (front, side, side)[j]
    x = (front_bays[1], 1.979, 4.478)[j]
    box(x, 7.828, 0.048, 1.153, 1.048, 0.237, plaster)
    box(x, 7.816, 0.194, 0.823, 0.971, 0.071, lead)
    frame(x, 7.816, 0.241, 0.791, 0.949, 0.072, 0.077, ivory)
    box(x, 7.817, 0.248, 0.041, 0.901, 0.051, chalk)
    box(x, 8.391, -0.746, 1.375, 0.154, 2.364, lead)
    box(x, 8.314, 0.323, 1.236, 0.079, 0.176, chalk)
    for k in [-1, 1]:
        box(x + k * 0.564, 7.783, -0.712, 0.082, 1.147, 1.552, slate)
    if not j:
        box(x, 7.424, 0.264, 1.079, 0.155, 0.258, green)
        for t in range(7):
            box(x + (t - 3) * 0.153, 7.524, 0.413, 0.023, 0.255, 0.04, black)
        box(x, 7.639, 0.417, 1.124, 0.022, 0.031, iron)
    align(start, face)
save("Boule_Dormers")
p, q, r, s, t = [(x, 7.328, z) for x, z in [A, B, C, D, E]]
tip = (-1.973, 10.279, -3.137)
back = (2.675, 10.279, -3.187)
for f in [[p, q, back, tip], [q, r, back], [r, s, tip, back], [s, t, tip], [t, p, tip]]:
    plane(f, slate)
for a, b in [(tip, p), (tip, s), (tip, t), (tip, back), (back, q), (back, r)]:
    rod(a, b, 0.055, lead)
save("Boule_Tile")


# Black channels on metal rails carry the bent green tubes. Letter
# paths describe their centrelines, including the open e and low n.
def curve(a, b):
    return [(0.309 + 0.289 * cos(a + (b - a) * i / 16), 0.307 + 0.289 * sin(a + (b - a) * i / 16)) for i in range(17)]


loop = curve(0, 2 * pi)
glyphs = {
    "i": (0.094, [[(0.024, 0), (0.024, 0.557)], [(0.024, 0.803), (0.024, 0.846)]]),
    "n": (
        0.558,
        [
            [(0.018, 0), (0.018, 0.582)],
            [(0.019, 0.41), (0.161, 0.558), (0.339, 0.584), (0.484, 0.526), (0.539, 0.371), (0.539, 0)],
        ],
    ),
    "d": (0.633, [loop, [(0.598, 0), (0.598, 1)]]),
    "e": (0.621, [[(0.02, 0.317), (0.596, 0.317)] + curve(0.022, 1.741 * pi)]),
    "b": (0.627, [loop, [(0.02, 0), (0.02, 1)]]),
    "o": (0.61, [loop]),
    "u": (
        0.544,
        [
            [
                (0.025, 0.58),
                (0.025, 0.205),
                (0.065, 0.092),
                (0.139, 0.021),
                (0.268, 0.015),
                (0.401, 0.052),
                (0.524, 0.184),
            ],
            [(0.524, 0), (0.524, 0.58)],
        ],
    ),
    "l": (0.071, [[(0.025, 0.018), (0.025, 1)]]),
    " ": (0.274, []),
}
label = "in den boule"
length = sum(glyphs[ch][0] + 0.207 for ch in label) - 0.207
scale = 3.423 / length
for lit in [False, True]:
    u = door - 1.7115
    for ch in label:
        w, lines = glyphs[ch]
        for line in lines:
            if lit:
                tube([(u + x * scale, 3.703 + y * scale, 0.329) for x, y in line], 0.0145, "78fa68", 6)
            else:
                tube([(u + x * scale, 3.694 + y * scale, 0.263) for x, y in line], 0.057, "25352e", 7)
                for x, y in line[0], line[-1]:
                    rod(
                        (u + x * scale, 3.703 + y * scale, 0.261),
                        (u + x * scale, 3.703 + y * scale, 0.338),
                        0.016,
                        green,
                        5,
                    )
        u += (w + 0.207) * scale
    if lit:
        save("Boule_Led")
    else:
        for y in [3.696, 3.871]:
            box(door, y, 0.197, 3.504, 0.014, 0.026, lead)
        for x in [door - 0.71, door + 0.72]:
            box(x, 3.614, 0.114, 0.139, 0.058, 0.259, iron)
            rod((x, 3.61, 0.251), (x, 3.812, 0.021), 0.019, iron)
        for x in [door - 0.421, door + 0.421]:
            rod((x, 3.388, 0.043), (x, 3.561, 0.227), 0.009, "857968")
        tube(
            [
                (door + 0.908, 3.69, 0.2),
                (door + 0.861, 3.516, 0.121),
                (door + 0.838, 3.496, 0.077),
                (door + 0.838, 3.203, 0.05),
            ],
            0.015,
            joint,
        )
        for dx in [0.823, 0.933]:
            box(door + dx, 3.217, 0.106, 0.096, 0.141, 0.102, ivory)
            disc(door + dx, 3.202, 0.028, 0.028, 0.161, bronze)
        save("Boule_Neon")


# Three vertical enamel panels above the name. The old bottle sign
# stands between the middle and right windows.
def upright(word, x, y, z, w, h, col):
    start = len(vertices)
    sign(word, 0, 0, z, h, w, col)
    for k in range(start, len(vertices)):
        a, b, c = vertices[k]
        vertices[k] = (x - c, b, a + y)


for x, col, word in [(-3.409, ochre, "ALKEN"), (-1.322, ochre, "Cristal"), (0.944, red, "Cristal")]:
    w = 0.282 if col == red else 0.396
    box(x, 5.977, 0.045, w + 0.028, 1.411, 0.075, iron)
    box(x, 5.977, 0.094, w, 1.393, 0.045, col)
    upright(word, x, 5.903, 0.124, w * 0.641, 1.054, ivory if col == red else black)
    disc(x, 6.522, w * 0.217, 0.083, 0.129, ivory)
    sign("A", x, 6.522, 0.134, 0.061, 0.084, green)
box(4.79, 3.493, 0.063, 1.266, 0.253, 0.061, ivory)
box(4.79, 3.493, 0.103, 1.218, 0.212, 0.032, "303951")
sign("Augustijnenstraat", 4.79, 3.494, 0.127, 1.127, 0.106, ivory)
# The street prop layer already supplies the corner lamp.
save("Boule_Enamel")

# Vaartstraat. The end of a copper tank projects from a blind upper
# opening. A tap and concentric rings sit above the long enamel board.
start = len(vertices)
mid = side_bays[1]
box(mid, 5.614, -0.038, 1.12, 2.011, 0.086, red)
slab(mid - 0.552, mid + 0.552, 5.517, 6.65, 0.016, 0.047, "e7d0ac")
sign("TANKBIER", mid, 6.389, 0.072, 0.941, 0.113, black)
sign("Cristal", mid, 4.899, 0.072, 0.93, 0.221, ivory)
rod((mid, 5.737, 0.029), (mid, 5.737, 0.328), 0.473, bronze, 28)
oval(mid, 5.737, 0.284, 0.487, 0.484, 0.293, copper, 22)
for z, r in [(0.313, 0.468), (0.553, 0.221)]:
    tube([(mid + r * cos(k * pi / 16), 5.737 + r * sin(k * pi / 16), z) for k in range(33)], 0.026, "baa18a", 6)
for i in range(12):
    oval(mid + 0.438 * cos(i * pi / 6), 5.737 + 0.438 * sin(i * pi / 6), 0.421, 0.028, 0.028, 0.028, brass, 6)
rod((mid, 5.736, 0.54), (mid, 5.736, 0.876), 0.071, brass, 12)
rod((mid, 5.619, 0.788), (mid, 5.957, 0.788), 0.052, iron, 10)
rod((mid - 0.129, 5.958, 0.788), (mid + 0.129, 5.958, 0.788), 0.041, brass, 9)
rod((mid, 5.723, 0.834), (mid, 5.416, 0.899), 0.048, brass, 8)
box(mid, 4.172, 0.081, 4.622, 0.584, 0.119, "8d332b")
box(mid, 4.172, 0.156, 4.544, 0.502, 0.041, ivory)
sign("DEN BOULE SERVEERT TANKBIER", mid - 0.569, 4.174, 0.187, 3.146, 0.146, dark)
box(mid + 1.708, 4.171, 0.184, 1.167, 0.502, 0.051, red)
sign("Cristal", mid + 1.708, 4.173, 0.222, 0.939, 0.203, ivory)
for x in [2.171, 3.89, 5.249]:
    spot(x, 4.568)
for y in [3.727, 4.044]:
    rod((6.114, y, 0), (6.114, y, 0.961), 0.026, iron)
box(6.114, 3.883, 0.629, 0.127, 0.427, 0.963, ivory)
for k in [-1, 1]:
    box(6.114 + k * 0.063, 3.883, 0.629, 0.03, 0.386, 0.929, red)
    sign("Cristal", 6.114 + k * 0.086, 3.881, 0.629, 0.802, 0.193, ivory, k * pi / 2)
align(start, side)
save("Boule_Tank")

# The green wreath spans the two elevations. Lay out around the fold,
# then turn only the right-hand half onto the Vaartstraat wall.
teal = "275949"
for face, edge in [(front, span(front)), (side, 0)]:
    start = len(vertices)
    for k in range(18):
        theta = 0.774 + k * 0.122
        x = -0.394 + 1.179 * cos(theta)
        y = 5.588 - 1.339 * sin(theta)
        if (x >= 0) != (face == side):
            continue
        for signum in [-1, 1]:
            a = -theta + signum * 0.489
            dx, dy = 0.101 * sin(a), 0.128 * cos(a)
            u = edge + x
            patch(
                [
                    (u - dx, y - dy),
                    (u - 0.041 * cos(a), y + 0.041 * sin(a)),
                    (u + dx, y + dy),
                    (u + 0.041 * cos(a), y - 0.041 * sin(a)),
                ],
                0.024,
                teal,
            )
    if face == front:
        sign("HOOGSTE", edge - 0.876, 6.661, 0.024, 1.311, 0.173, teal)
        sign("ANNO", edge - 1.182, 4.217, 0.026, 0.723, 0.158, teal)
        for k in range(3):
            for j in range(4 - k):
                disc(edge - 0.814 + j * 0.139 + k * 0.069, 4.062 - k * 0.111, 0.066, 0.059, 0.03, teal, 8)
        # A simplified painted heraldic beast, laurel and hop cone.
        cx = edge - 0.612
        patch(
            [
                (cx - 0.231, 5.693),
                (cx + 0.146, 5.299),
                (cx + 0.264, 5.52),
                (cx + 0.147, 6.027),
                (cx - 0.095, 6.324),
                (cx - 0.241, 6.263),
                (cx - 0.392, 6.137),
                (cx - 0.341, 6.062),
                (cx - 0.192, 6.047),
            ],
            0.026,
            teal,
        )
        for delta in [0, 0.297]:
            for dx in [-1, 1]:
                tube(
                    [
                        (cx + 0.013, 5.817 - delta, 0.031),
                        (cx + dx * 0.273, 5.692 - delta, 0.031),
                        (cx + dx * 0.423, 5.916 - delta, 0.031),
                    ],
                    0.056,
                    teal,
                    6,
                )
        disc(cx - 0.181, 6.187, 0.036, 0.027, 0.037, ivory)
        disc(cx, 4.719, 0.134, 0.139, 0.043, teal)
        sign("A", cx, 4.72, 0.053, 0.133, 0.157, ivory)
        # Thick red edge letters on a support fixed to the painted wall.
        sign("Cristal", edge - 1.211, 5.31, 0.054, 2.273, 0.562, "7e302b")
        sign("Cristal", edge - 1.232, 5.342, 0.078, 2.263, 0.552, red)
        for x in [6.979, 8.781]:
            rod((x, 5.376, 0.019), (x, 5.376, 0.131), 0.017, iron)
    else:
        sign("KLAS", 0.363, 6.602, 0.026, 0.617, 0.158, teal)
        sign("1928", 0.381, 4.329, 0.026, 0.632, 0.173, teal)
        for i in range(6):
            a = 0.253 + i * 0.238
            disc(0.181 + 0.148 * cos(a), 5.528 + 0.616 * sin(a), 0.053, 0.086, 0.029, teal, 8)
    align(start, face)

# Gold scroll and an original barrel-and-tankard motif on the bevel.
start = len(vertices)
x = span(bevel) * 0.5
for h, w, text in [(6.234, 0.806, "CAFE"), (5.831, 1.553, "in den boule")]:
    box(x, h, 0.021, w, 0.317, 0.011, "eacd7b")
    for k in [-1, 1]:
        patch(
            [
                (x + w * 0.49 * k, h + 0.046),
                (x + w * 0.633 * k, h - 0.011),
                (x + w * 0.536 * k, h - 0.211),
                (x + w * 0.569 * k, h - 0.329),
                (x + w * 0.399 * k, h - 0.141),
            ],
            0.023,
            ochre,
        )
    sign(text, x, h, 0.032, w * 0.89, 0.158, oak)
for k in range(-4, 5):
    u = x - 0.038 + k * 0.108
    width = 0.116
    h = 0.393 - 0.007 * k * k
    box(u, 4.308, 0.028, width, h * 2, 0.011, [oak, "89573a", "77452f"][k % 3])
for v in [4.085, 4.548]:
    box(x - 0.038, v, 0.041, 0.986, 0.063, 0.017, iron)
for dx in [-0.251, 0.182]:
    box(x + dx, 4.955, 0.025, 0.278, 0.476, 0.017, red if dx < 0 else "456179")
    box(x + dx, 5.184, 0.037, 0.296, 0.079, 0.011, ivory)
    for u in [-0.079, 0.004, 0.094]:
        disc(x + dx + u, 5.212, 0.076, 0.059, 0.047, ivory, 9)
    tube(
        [
            (x + dx + 0.125, 5.1, 0.046),
            (x + dx + 0.226, 5.085, 0.046),
            (x + dx + 0.226, 4.898, 0.046),
            (x + dx + 0.128, 4.856, 0.046),
        ],
        0.021,
        iron,
        6,
    )
align(start, bevel)
save("Boule_Murals")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/InDenBoule.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
