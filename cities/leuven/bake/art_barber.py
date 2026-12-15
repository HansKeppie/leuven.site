"""Art Barber Shop and the apartment entrance at Tessenstraat 1A.
blender -b --factory-startup --python cities/leuven/bake/art_barber.py

Local metres, looking into the shop from positive z. Draw all graphics
here, including two little haircut profiles and crossed scissors.
"""

import sys
from itertools import pairwise
from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(342)
left, shop, right = -4.254, -2.129, 2.426
door = -0.829
graphite, black, iron = "39373b", "17161c", "545359"
ash, pewter, silver, porcelain = "9c9b95", "747b80", "c8c8c8", "ece8df"
oak, leather, cream = "be8855", "342a28", "eee4cb"


def slab(a, b, base, top, z, d, c):
    box((a + b) / 2, (top + base) / 2, z, b - a, top - base, d, c)


def pane(a, b, base, top, z, c):
    add([(a, base, z), (b, base, z), (b, top, z), (a, top, z)], [(0, 1, 2, 3)], c)


def line(path, r, c):
    for p, q in pairwise(path):
        rod(p, q, r, c)


def ellipse(x, y, z, rx, ry, c, r):
    line([(x + rx * cos(i * tau / 16), y + ry * sin(i * tau / 16), z) for i in range(17)], r, c)


# The short stack of balconies above the lobby ends at a separate
# column of windows with grey spandrels above the shop window.
pitch = 2.664
storeys = [3.094 + i * pitch for i in range(6)]
slab(left, right, 2.681, 19.118, -0.046, 0.28, "605f5a")
for h in storeys:
    for u, v in [(left, -3.246), (-0.311, 0.671), (1.802, right)]:
        slab(u, v, h - 0.043, h + 2.274, 0.099, 0.176, "868279")
save("ArtBarber_Brick")

for i, h in enumerate(storeys):
    for j in range(8):
        x = left + (right - left) * (j + 0.5) / 8
        box(x, h - 0.218, 0.109, 0.829, 0.453, 0.207, rng.choice(["e5decf", "d4cfc5", "dcd6c8"]))
    for a, b, n in [(-3.246, -0.311, 3), (0.671, 1.802, 1)]:
        slab(a, b, h, h + 2.272, 0.108, 0.019, black)
        for k in range(n + 1):
            box(a + (b - a) * k / n, h + 1.128, 0.175, 0.064, 2.281, 0.061, "b2b1ad")
        for y in [h + 0.02, h + 2.234]:
            box((a + b) / 2, y, 0.174, b - a, 0.056, 0.071, silver)
        if n == 1:
            slab(a + 0.031, b - 0.031, h + 0.044, h + 1.014, 0.158, 0.039, "9da5b3")
            box((a + b) / 2, h + 1.029, 0.184, b - a, 0.052, 0.039, silver)
        elif i in [0, 2, 3]:
            # Closed blind or blind partly down on individual floors.
            amount = [1.92, 0, 0.473, 0.983][i]
            box(-0.806, h + 2.192 - amount / 2, 0.176, 0.902, amount, 0.017, "bcb4aa")
            for k in range(int(amount / 0.083)):
                box(-0.806, h + 2.181 - k * 0.083, 0.187, 0.873, 0.009, 0.009, ash)
box(-0.914, 19.072, 0.106, 6.668, 0.147, 0.194, "c5c2bb")
save("ArtBarber_Casements")
for i, h in enumerate(storeys):
    for k in range(3):
        x = -3.246 + k * 0.978
        pane(x, x + 0.978, h + 0.024, h + 2.23, 0.14, ["3c3a37", "495968", "5b605e"][(i + k) % 3])
    pane(0.682, 1.797, h + 1.022, h + 2.221, 0.14, "53677e")
save("ArtBarber_Glass")

for i, h in enumerate(storeys):
    a, b = -3.493, -0.034
    x = (a + b) / 2
    box(x, h - 0.148, 0.65, b - a, 0.234, 1.284, "a8a398")
    box(x, h - 0.121, 1.3, b - a, 0.185, 0.054, "cec9c0")
    # Streaks below the deck flashing.
    for j in range(22):
        w = rng.uniform(0.016, 0.09)
        height = rng.uniform(0.031, 0.158)
        box(
            rng.uniform(a + 0.044, b - 0.044),
            h - height / 2 - 0.034,
            1.328,
            w,
            height,
            0.005,
            rng.choice(["9d9a95", "b2ada3", "bab3a9"]),
        )
    box(x, h - 0.012, 1.297, b - a + 0.029, 0.049, 0.107, iron)
    for y in [h + 0.127, h + 1.04]:
        box(x, y, 1.231, b - a, 0.041, 0.046, graphite)
        for u in [a + 0.023, b - 0.023]:
            box(u, y, 0.719, 0.047, 0.046, 1.071, graphite)
    for u in [a + 0.031, x, b - 0.031]:
        box(u, h + 0.516, 1.237, 0.044, 1.034, 0.044, silver)
        for y in [h + 0.219, h + 0.947]:
            box(u, y, 1.262, 0.12, 0.034, 0.023, pewter)
    if i == 0:
        turned(-0.936, h + 0.009, 0.733, [(0, 0.149), (0.626, 0.187), (0.667, 0.197)], graphite)
        box(-0.936, h + 0.49, 0.915, 0.141, 0.054, 0.009, ash)
    if i in [1, 3]:
        pot = -2.987 if i == 1 else -0.732
        turned(pot, h, 0.701, [(0, 0.153), (0.286, 0.18), (0.317, 0.189)], "94614d")
        for k in range(13):
            v = pot + rng.uniform(-0.26, 0.26)
            y = h + rng.uniform(0.46, 0.79)
            z = rng.uniform(0.509, 0.901)
            rod((pot, h + 0.303, 0.7), (v, y, z), 0.009, "514e34", 5)
            oval(v, y, z, 0.079, 0.077, 0.047, rng.choice(["445437", "344631", "52663b"]), 5)
save("ArtBarber_Balconies")

# Recessed lobby and pale marble reveal. Keep this door separate from
# the black shop frame on its right.
slab(left, -3.809, -0.164, 2.707, -0.507, 1.306, pewter)
slab(-3.878, -3.789, -0.119, 2.751, -0.875, 1.72, silver)
slab(-2.218, shop, -0.118, 2.754, -0.847, 1.706, silver)
slab(-3.794, -2.202, -0.034, 0.098, -0.807, 1.831, "c6bdb0")
slab(-3.797, -2.189, 2.674, 2.717, -0.851, 1.791, cream)
slab(-3.808, -2.189, 0.028, 2.703, -1.653, 0.095, "373c40")
for x in [-3.764, -2.636, -2.27]:
    box(x, 1.36, -1.564, 0.074, 2.565, 0.079, pewter)
for y in [0.11, 0.24, 1.127, 2.422, 2.618]:
    box(-3.002, y, -1.568, 1.572, 0.105, 0.087, pewter)
for k in range(5):
    box(-2.445, 1.053 + 0.166 * k, -1.562, 0.298, 0.137, 0.087, ash)
box(-3.211, 1.122, -1.477, 0.993, 0.074, 0.098, black)
box(-2.318, 1.529, -0.061, 0.158, 0.278, 0.051, graphite)
for j in range(4):
    box(-2.317, 1.445 + 0.053 * j, -0.03, 0.095, 0.028, 0.023, silver)
box(-3.239, 2.671, -0.935, 0.573, 0.037, 0.175, cream)
save("ArtBarber_Lobby")

# The hair salon has three pale posts with the same pair of haircut
# graphics. A narrow sidelight sits just left of the glass door.
posts = [(-1.924, 0.41), (0.024, 0.432), (2.259, 0.31)]
for x, w in posts:
    box(x, 1.324, -0.016, w, 2.913, 0.264, "dbd8d6")
    for j in range(4):
        box(x - w * 0.366 + w * j * 0.251, 1.302, 0.117, 0.006, 2.631, 0.009, "c2bfbf")
for x in [-1.645, -1.427, -0.239, 0.264, 2.063]:
    box(x, 1.37, -0.04, 0.063, 2.62, 0.093, black)
for y in [0.11, 2.62]:
    box(0.129, y, -0.041, 4.347, 0.081, 0.111, black)
slab(shop, right, 2.613, 2.751, -0.017, 0.189, iron)
slab(0.174, 2.123, 0.038, 0.227, -0.026, 0.144, "26262a")
slab(shop, right, -0.126, 0.077, -0.122, 0.485, ash)
box(-0.816, 0.033, 0.279, 0.943, 0.037, 0.376, "795139")
box(-0.816, 0.056, 0.279, 0.822, 0.012, 0.292, "896442")
# A side-mounted pipe beside the valance. The cable loops sit under
# the balcony slab and the neighbouring junction.
for x in [left + 0.242, 2.166]:
    ellipse(x, 2.973, 0.286, 0.088, 0.101, graphite, 0.008)
    ellipse(x + 0.084, 2.946, 0.291, 0.097, 0.113, black, 0.009)
line([(left, 3.012, 0.215), (-2.74, 2.972, 0.22), (0.566, 3.012, 0.218), (2.428, 2.986, 0.218)], 0.012, black)
for y in [2.782, 3.032]:
    box(right - 0.036, y, 0.131, 0.043, 0.039, 0.365, iron)
save("ArtBarber_Frame")

# Lever, letter slot, door pull and the opening-hours decal.
for x in [door - 0.509, door + 0.509]:
    box(x, 1.35, -0.021, 0.067, 2.512, 0.112, "202129")
for y in [0.164, 1.257, 2.537]:
    box(door, y, -0.013, 1.114, 0.144 if y > 1 else 0.093, 0.102, black)
for y in [1.029, 1.408]:
    rod((-0.357, y, 0.022), (-0.357, y, 0.128), 0.022, iron)
rod((-0.357, 1.029, 0.128), (-0.357, 1.408, 0.128), 0.019, iron)
box(door, 1.147, 0.044, 0.436, 0.188, 0.019, "ad9573")
box(door, 1.193, 0.061, 0.36, 0.056, 0.021, graphite)
box(door, 1.207, 0.065, 0.364, 0.02, 0.026, pewter)
sign("ART BARBER", door, 2.219, 0.034, 0.728, 0.078, porcelain)
sign("OPENINGSTIJDEN", door, 2.105, 0.034, 0.523, 0.046, porcelain)
for i in range(3):
    box(door, 2.015 - i * 0.052, 0.032, 0.398 - 0.052 * i, 0.014, 0.006, porcelain)
save("ArtBarber_Door")

# Charcoal retractable canopy with alternating narrow seams and broad
# satin blue panels. The low rail clears the standing height at the bench.
box(0.12, 2.81, 0.211, 4.431, 0.125, 0.195, "333841")
for k in range(15):
    u = -1.98 + 0.28 * k
    c = ["364457", "40566a", "566c80"][k % 3]
    for j, w, shade in [(0, 0.255, c), (0.255, 0.025, "252a30")]:
        x = u + j
        p = [(x, 2.836, 0.242), (x + w, 2.836, 0.242), (x + w, 2.341, 1.676), (x, 2.341, 1.676)]
        add(p, [(0, 3, 2, 1)], shade)
        add([(a, y - 0.025, z) for a, y, z in p], [(0, 1, 2, 3)], "2e3439")
for x in [-1.964, 2.201]:
    line([(x, 2.707, 0.082), (x, 2.796, 0.244), (x, 2.357, 1.675)], 0.031, pewter)
    line([(x, 2.683, 0.109), (x + 0.338 * (1 if x < 0 else -1), 2.453, 0.873), (x, 2.333, 1.663)], 0.024, silver)
box(0.121, 2.329, 1.677, 4.277, 0.112, 0.129, silver)
box(0.121, 2.328, 1.744, 4.245, 0.02, 0.016, pewter)
box(0.121, 2.261, 1.694, 4.219, 0.026, 0.033, porcelain)
save("ArtBarber_Awning")


# Repeated black placards. Two stylised profiles are drawn in relief
# on each one, the upper cut swept back, the lower one closely cropped.
def silhouette(x, y, z, s, colour, outline):
    p = [(x + u * s, y + v * s, z) for u, v in outline]
    # Fan triangulation is avoided at the negative space under the chin.
    triangles = tessellate_polygon([[Vector(v) for v in p]])
    for i, j, k in triangles:
        a, b, c = p[i], p[j], p[k]
        cross = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        add([a, b, c], [(0, 1, 2) if cross > 0 else (0, 2, 1)], colour)


for x, w in posts:
    scale = w * 0.953
    box(x, 1.451, 0.129, scale, 0.933 + scale * 1.72, 0.025, "cdc5c2")
    for j in [0, 1]:
        y = 1.207 + j * 0.543
        silhouette(
            x,
            y,
            0.144,
            scale,
            "827a7b",
            [
                (-0.307, -0.491),
                (0.23, -0.52),
                (0.201, -0.311),
                (0.31, -0.311),
                (0.358, -0.125),
                (0.413, -0.07),
                (0.328, 0.06),
                (0.311, 0.253),
                (0.138, 0.368),
                (-0.217, 0.339),
                (-0.401, 0.144),
                (-0.34, -0.16),
            ],
        )
        fringe = [
            (-0.404, 0.033),
            (-0.449, 0.29),
            (-0.35, 0.463),
            (-0.13, 0.495),
            (0.162, 0.427),
            (0.296, 0.513),
            (0.391, 0.44),
            (0.377, 0.297),
            (0.198, 0.225),
            (0.072, 0.252),
            (-0.071, 0.135),
        ]
        crew = [
            (-0.38, 0.054),
            (-0.409, 0.281),
            (-0.31, 0.418),
            (-0.073, 0.523),
            (0.224, 0.493),
            (0.371, 0.38),
            (0.39, 0.219),
            (0.175, 0.231),
            (0.083, 0.138),
        ]
        silhouette(x, y, 0.148, scale, "302a30", fringe if j else crew)
        silhouette(
            x,
            y,
            0.149,
            scale,
            "443b40",
            [
                (0.017, 0.069),
                (0.113, -0.14),
                (0.352, -0.122),
                (0.347, -0.262),
                (0.173, -0.402),
                (0.045, -0.312),
                (-0.078, -0.151),
            ],
        )
        oval(x - 0.061 * scale, y - 0.024 * scale, 0.154, 0.027, 0.039, 0.006, "b4a9a7", 6)
        # An eyebrow, ear, sideburn and pale diagonal fade line.
        box(x + 0.219 * scale, y + 0.077 * scale, 0.155, 0.121 * scale, 0.009, 0.006, graphite, 0.093)
        box(x + 0.231 * scale, y + 0.025 * scale, 0.155, 0.064 * scale, 0.01, 0.004, black)
        box(x - 0.216 * scale, y + 0.092 * scale, 0.155, 0.188 * scale, 0.009, 0.004, "ad9e98", 0.197)
        for k in range(3):
            box(
                x - 0.071 * scale,
                y + (0.247 + k * 0.075) * scale,
                0.152,
                0.456 * scale,
                0.009,
                0.004,
                "5a5053",
                -0.179 + 0.16 * k,
            )
    box(x, 0.782, 0.144, w * 0.997, 0.419, 0.03, "16151c")
    sign("ART", x, 0.899, 0.171, w * 0.629, 0.103, "ff4f45")
    sign("BARBER", x, 0.786, 0.171, w * 0.91, 0.084, porcelain)
    sign("SHOP", x, 0.692, 0.171, w * 0.479, 0.045, porcelain)
save("ArtBarber_Posters")

# Window decal. The scissor loops cross below the silhouette, with a
# comb to one side and a line of type following the horizontal top.
for direction in (-1, 1):
    x = 1.179 + direction * 0.202
    ellipse(x, 1.888, 0.026, 0.057, 0.048, porcelain, 0.01)
    line(
        [(x - direction * 0.036, 1.919, 0.026), (1.179, 2.01, 0.026), (1.179 - direction * 0.288, 2.218, 0.026)],
        0.011,
        porcelain,
    )
    for k in range(3):
        box(
            1.179 + direction * (0.314 - 0.037 * k),
            2.286 - 0.022 * k,
            0.031,
            0.174 - k * 0.046,
            0.013,
            0.008,
            porcelain,
            0.341 * direction,
        )
oval(1.179, 2.007, 0.03, 0.021, 0.022, 0.009, porcelain, 6)
sign("BARBER", 1.179, 2.332, 0.033, 0.413, 0.085, porcelain)
sign("SHOP", 1.179, 1.803, 0.032, 0.265, 0.044, porcelain)
box(0.724, 1.991, 0.022, 0.029, 0.242, 0.009, porcelain)
for k in range(11):
    box(0.759, 2.091 - k * 0.02, 0.022, 0.072, 0.008, 0.009, porcelain)
save("ArtBarber_Decal")

# A black salon chair, a waiting bench, two mirrors and a few bottles
# are visible in layers through the glass. The salon is closed scenery.
box(0.14, 1.329, -2.631, 4.528, 2.785, 0.073, "67594c")
for x in [shop + 0.077, right - 0.071]:
    box(x, 1.309, -1.309, 0.149, 2.793, 2.689, "594d41")
# The tile rises into the shop. Seat the floor above the highest
# sample at the mirror wall, then close the joints between the boards.
box(0.126, 0.038, -1.336, 4.367, 0.116, 2.596, "472c23")
for i in range(20):
    box(-1.961 + i * 0.219, 0.061, -1.381, 0.217, 0.097, 2.604, rng.choice(["735443", "805c45", "775740"]))
box(0.155, 2.682, -1.366, 4.391, 0.141, 2.645, graphite)
for x in [-1.004, 1.162]:
    box(x, 1.641, -2.533, 1.516, 1.858, 0.122, "261d1e")
    box(x, 1.657, -2.462, 1.388, 1.753, 0.051, "697276")
    for dx in [-0.469, 0.23]:
        box(x + dx, 1.71, -2.433, 0.047, 1.56, 0.004, "778985")
    box(x, 0.933, -2.263, 1.745, 0.095, 0.509, oak)
    for k in range(4):
        t = x + 0.31 + k * 0.115
        turned(
            t,
            0.983,
            -2.205,
            [(0, 0.043), (0.172, 0.043), (0.195, 0.029), (0.211, 0.029)],
            rng.choice(["3b514c", "a36938", "333023"]),
            8,
        )
        turned(t, 1.192, -2.205, [(0, 0.029), (0.046, 0.029)], cream, 8)
    turned(x + 0.37, 2.453, -1.487, [(0, 0.158), (0.087, 0.115), (0.199, 0.043)], black, 10)

for k in range(7):
    box(0.478 + k * 0.245, 0.483, -0.462, 0.239, 0.155, 0.529, leather)
    box(0.478 + k * 0.245, 0.803, -0.718, 0.237, 0.614, 0.11, leather)
    box(0.478 + k * 0.245, 0.554, -0.469, 0.239, 0.016, 0.537, "796359")
for x in [0.495, 1.935]:
    for z in [-0.272, -0.658]:
        box(x, 0.274, z, 0.051, 0.365, 0.061, iron)
for x in [0.349, 2.072]:
    box(x, 0.666, -0.472, 0.051, 0.067, 0.577, "57433a")
save("ArtBarber_Salon")

for centre, turn in [(-1.332, 0.374), (0.924, -0.654)]:
    start = len(vertices)
    turned(0, 0.067, 0, [(0, 0.319), (0.046, 0.319), (0.079, 0.118), (0.391, 0.067), (0.463, 0.157)], silver)
    box(0, 0.587, 0, 0.531, 0.159, 0.548, black)
    box(0, 0.589, 0.27, 0.462, 0.086, 0.009, leather)
    box(0, 0.922, -0.196, 0.664, 0.603, 0.161, black)
    box(0, 1.263, -0.207, 0.083, 0.194, 0.051, silver)
    box(0, 1.384, -0.189, 0.351, 0.159, 0.137, black)
    for side in (-1, 1):
        for z in [-0.16, 0.183]:
            box(0.293 * side, 0.716, z, 0.049, 0.297, 0.049, silver)
        box(0.301 * side, 0.837, 0.003, 0.111, 0.061, 0.497, leather)
        line([(0.201 * side, 0.566, 0.144), (0.201 * side, 0.374, 0.41), (0.201 * side, 0.37, 0.605)], 0.018, silver)
    box(0, 0.396, 0.563, 0.468, 0.031, 0.136, iron)
    move(start, centre, 0.042, -1.487, turn)
save("ArtBarber_Chairs")

# Use narrow helical quads on a short, illuminated barber pole.
x, z = 1.913, -0.167
for h in [1.737, 2.401]:
    turned(x, h, z, [(0, 0.078), (0.036, 0.104), (0.083, 0.084)], silver, 12)
    box(x + 0.103, h + 0.031, z, 0.204, 0.039, 0.037, black)
save("ArtBarber_Pole")


def spiral(j, k):
    angle = tau * k / 12
    return (x + 0.074 * cos(angle), 1.817 + j * 0.0195, z - 0.074 * sin(angle))


for i in range(30):
    for k in range(12):
        c = ["f7f5ea", "344acf", "fffcf0", "d62136"][(i - k) % 12 // 3]
        add([spiral(i, k), spiral(i, k + 1), spiral(i + 1, k + 1), spiral(i + 1, k)], [(0, 1, 2, 3)], c, 1)
for x in [-1.004, 1.162]:
    turned(x + 0.37, 2.428, -1.487, [(0, 0.113), (0.026, 0.135)], "ffe8b6", 10)
    for dx in [-0.676, 0.676]:
        box(x + dx, 1.656, -2.426, 0.016, 1.667, 0.019, "ffdc9b")
save("ArtBarber_Led")

# Reflections are drawn as muted highlights. The balcony glass uses
# the same transparent surface, with a second low strip at the railing.
for a, b, lo in [(-1.691, -1.429, 0.163), (-1.415, -0.264, 0.173), (0.245, 2.065, 0.219)]:
    pane(a, b, lo, 2.604, -0.059, "637584")
    for x in [a + 0.047, b - 0.089]:
        pane(x, x + 0.016, lo + 0.021, 2.571, -0.054, "a1b3be")
    pane(a, b, 1.384, 1.498, -0.057, "aeb6bd")
for i, h in enumerate(storeys):
    pane(-3.451, -0.057, h + 0.125, h + 1.021, 1.204, "616774")
    pane(-3.451, -0.057, h + 0.17, h + 0.844, 1.202, "393d46" if i == 0 else "737689")
    for x in [-3.45, -0.069]:
        add(
            [(x, h + 0.122, 0.221), (x, h + 0.122, 1.223), (x, h + 1.011, 1.223), (x, h + 1.011, 0.221)],
            [(0, 1, 2, 3)],
            "686775",
        )
save("ArtBarber_Screen")

# Timber bench on two squared steel frames. Keep the end of the seat
# clear of both the door swing and the orange signpost.
for j in range(4):
    box(1.122, 0.511, 0.197 + j * 0.106, 2.109, 0.046, 0.099, ["b18b67", "c4986c", "ae835e", "ca9f73"][j])
for x in [0.223, 2.021]:
    for z in [0.196, 0.511]:
        box(x, 0.192, z, 0.042, 0.546, 0.041, black)
        box(x, 0.027, z, 0.084, 0.03, 0.081, iron)
        oval(x, 0.536, z, 0.012, 0.003, 0.012, iron, 6)
    for y in [0.223, 0.466]:
        box(x, y, 0.353, 0.045, 0.045, 0.374, black)
box(1.122, 0.434, 0.355, 1.841, 0.039, 0.042, iron)
save("ArtBarber_Bench")

# The parking plate faces along the street. Mount it close to the
# right-hand post, just beyond the end of the canopy.
start = len(vertices)
rod((0, -0.116, 0), (0, 2.942, 0), 0.044, "b55e3c")
for y in [2.212, 2.674]:
    box(0, y, 0.021, 0.336, 0.045, 0.061, pewter)
box(0, 2.439, 0.064, 0.412, 0.559, 0.042, silver)
box(0, 2.439, 0.088, 0.379, 0.518, 0.013, "254072")
sign("P", 0, 2.45, 0.108, 0.223, 0.348, porcelain)
box(0, 1.918, 0.044, 0.338, 0.287, 0.019, "b6afa4")
move(start, 2.492, 0, 0.395, pi / 2)
save("ArtBarber_Parking")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/ArtBarber.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
