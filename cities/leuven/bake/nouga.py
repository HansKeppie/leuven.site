"""Nouga Beauty, Jozef Pierrestraat × Kerkstraat, July 2022.

blender -b --factory-startup --python cities/leuven/bake/nouga.py
"""

import sys
from itertools import pairwise
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from display_bicycle import bicycle, ring

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(237)
rust, clay, blush = "b77459", "bb846e", "c58b74"
sill, white, ash, slate = "d3cdc4", "fffcf4", "96928f", "606169"
ink, smoke, coal, black = "11111b", "454348", "2b2829", "1a1920"
zinc, tin, ivory, blue = "bdbfbe", "8c9097", "eee8dc", "18639e"
oak, leather, brass, pink = "905c44", "572f2c", "d3aa67", "ecafbf"
window = "455c70"


def finish(name):
    save("Nouga_" + name)


def plane(a, b):
    return (*a, atan2(a[1] - b[1], b[0] - a[0]))


def length(a, b):
    return hypot(a[0] - b[0], a[1] - b[1])


def set_wall(i, wall):
    x, z, t = wall
    move(i, x, 0, z, t)


def bay(x0, x1, y0, y1, z, depth, col):
    box((x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, depth, col)


def frame(x, y, z, w, h, depth, t, col):
    for k in (-1, 1):
        box(x + k * (w - t) / 2, y, z, t, h, depth, col)
        box(x, y + k * (h - t) / 2, z, w - 2 * t, t, depth, col)


def slab(outline, y, h, col):
    n = len(outline)
    polys = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))]
    polys.extend((i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n))
    add([(x, t, z) for t in (y, y + h) for x, z in outline], polys, col)


def between(a, b, y0, y1, d, width, col):
    i = len(vertices)
    bay(0, length(a, b), y0, y1, d, width, col)
    set_wall(i, plane(a, b))


# The garage shares the address point's straight frontage. The upper
# rooms project over three faces above the cut-back customer entrance.
left = (-9.007, 0.005)
g = (-10.076, -4.295)
a, b, c, d, e = (-2.397, 0.004), (4.458, 0.002), (6.089, -2.087), (4.716, -7.744), (-3.302, -5.92)
upper = [a, (3.315, 0), (3.315, 0.166), (5.302, 0.166), (6.42, -1.269), (5.92, -3.334), (5.776, -3.382), d, e, a]
front = (0, 0, 0)
door = ((b[0] + c[0]) / 2, (b[1] + c[1]) / 2, plane(b, c)[2])
side = plane(c, d)
# Storefront, house windows and the single sash on the clipped corner.
main = 2.888
house = -0.346
display = [(front, main, 2.437, 0.665), (side, 1.975, 1.553, 0.71), (side, 3.535, 1.568, 0.71)]
sashes = [
    (front, house, 0.96, 2.67, 1.854, 2),
    (front, house, 4.056, 5.431, 1.686, 3),
    (plane(upper[2], upper[3]), 0.993, 4.056, 5.431, 1.274, 2),
    (plane(upper[3], upper[4]), 0.907, 4.056, 5.431, 0.797, 1),
    (plane(upper[4], upper[5]), 1.073, 4.056, 5.431, 1.454, 2),
    (plane(upper[6], upper[7]), 1.713, 4.056, 5.431, 2.027, 3),
]


# Construct exposed brick piers around real openings. Sills and lintels
# meet at the edges of the reveals. No brick behind a sheet of glass.
def course(wall, x0, x1, y0, y1, gaps, col=rust):
    i = len(vertices)
    x = x0
    for start, end, lo, hi in gaps:
        if start > x:
            bay(x, start, y0, y1, -0.108, 0.216, col)
        if lo > y0:
            bay(start, end, y0, lo, -0.108, 0.216, col)
        if hi < y1:
            bay(start, end, hi, y1, -0.108, 0.216, col)
        x = end
    if x1 > x:
        bay(x, x1, y0, y1, -0.108, 0.216, col)
    set_wall(i, wall)


course(front, left[0], a[0], -0.305, 3.069, [(-8.865, -5.597, -0.305, 2.43), (-4.37, -3.368, 1.171, 2.209)], clay)
course(
    front,
    a[0],
    b[0],
    0.568,
    3.18,
    [(house - 1, house + 1, 0.928, 2.69), (main - 1.2185, main + 1.2185, 0.665, 2.947)],
)
course(side, 0, length(c, d), 0.568, 3.18, [(1.199, 4.319, 0.695, 2.947), (4.624, 5.703, 0.568, 2.792)])
for wall, x, start, top, w, n in sashes[1:]:
    if wall[:2] == upper[3]:
        continue
    end = 3.315 if wall == front else next(length(m, q) for m, q in pairwise(upper) if m == wall[:2])
    course(wall, a[0] if wall == front else 0, end, 3.18, 6.617, [(x - w / 2, x + w / 2, start, top)])
for edge in [1, 5, 7, 8]:
    between(upper[edge], upper[edge + 1], 2.985 if edge > 5 else 3.18, 6.607, -0.108, 0.216, rust)
for p, q in [(a, e), (e, g), (g, left)]:
    between(p, q, -0.281, 3.081, -0.107, 0.214, clay)
# Close the two exposed party walls above the flat garage. The tile
# uses a slightly different party line for its roof and its wall.
rear = (-10.163, -4.022)
flank = (-9.119, -0.011)
between(flank, rear, -0.228, 6.179, 0.018, 0.312, "975843")
between(rear, (-3.287, -5.757), 3.118, 6.927, -0.074, 0.233, "ac7159")
between(flank, rear, 6.171, 6.261, 0.026, 0.376, slate)
finish("Brick")
# The usual X+Z brick mapping collapses along a near-45° chamfer.
course(door, -1.326, 1.326, 0.571, 3.18, [(-0.934, 0.934, 0.571, 2.847)])
course(plane(upper[3], upper[4]), 0, length(upper[3], upper[4]), 3.18, 6.617, [(0.5085, 1.3055, 4.056, 5.431)])
finish("Diagonal")

for wall, x0, x1, y0 in [
    (front, a[0], b[0], 0.568),
    (side, 0, 4.624, 0.601),
    (side, 5.703, 5.825, 0.601),
    (door, -1.326, -0.934, 0.569),
    (door, 0.934, 1.326, 0.569),
]:
    i = len(vertices)
    bay(x0, x1, -0.293, y0, -0.091, 0.223, sill)
    for k in range(1, int((x1 - x0) / 1.103) + 1):
        box(x0 + k * 1.103, y0 - 0.329, 0.022, 0.009, 0.691, 0.006, ash)
    set_wall(i, wall)
for wall, x0, x1, y in [
    (front, main - 1.22, main + 1.22, 0.667),
    (side, 1.2, 4.32, 0.697),
    (front, house - 1, house + 1, 0.914),
]:
    i = len(vertices)
    top = 2.947 if x0 > 0 else 2.691
    for edge in [x0 + 0.067, x1 - 0.067]:
        bay(edge - 0.067, edge + 0.067, y, top, -0.077, 0.237, sill)
    bay(x0 + 0.134, x1 - 0.134, top - 0.128, top, -0.077, 0.237, sill)
    bay(x0 - 0.016, x1 + 0.016, y - 0.099, y, -0.066, 0.304, "c6bfb8")
    if wall == side:
        box(2.755, 1.732, -0.055, 0.168, 2.282, 0.215, sill)
    set_wall(i, wall)
for wall, x, start, top, w, n in sashes[1:]:
    i = len(vertices)
    box(x, start - 0.036, -0.052, w + 0.228, 0.085, 0.367, "cac6c2")
    set_wall(i, wall)
slab(upper[:-1], 3.09, 0.125, smoke)
slab([a, b, c, d, e], 0.119, 0.115, "bdb5aa")
finish("FineStone")


# Soldier courses turn along the lower edge of the projecting bay.
def lintel(wall, x, y, w, h=0.201, z=0.012):
    i = len(vertices)
    n = round(w / 0.063)
    box(x, y + h / 2, z - 0.027, w, h, 0.043, "d3b39a")
    for j in range(n):
        box(
            x - w / 2 + w * (j + 0.5) / n,
            y + h / 2,
            z,
            w / n - 0.009,
            h - 0.007,
            0.018,
            rng.choice([rust, rust, clay, "a4634f"]),
        )
    set_wall(i, wall)


for wall, x, start, top, w, n in sashes:
    lintel(wall, x, top + 0.018, w + 0.057)
lintel(front, -3.869, 2.36, 1.131, 0.154)
lintel(door, 0, 2.853, 2.545)
lintel(side, 5.159, 2.811, 1.131)
for p, q in pairwise(upper[2:6]):
    lintel(plane(p, q), length(p, q) / 2, 3.083, length(p, q), 0.139)
for edge, (p, q) in enumerate(pairwise(upper[:8])):
    if edge in (1, 5):
        continue
    between(p, q, 3.901, 3.938, 0.017, 0.041, "814935")
finish("Courses")

# Glass sits behind the dark rebates. The salon leaves clear sight
# lines to the chair and the two mirrors across the open shop floor.
for wall, x, start, top, w, n in sashes:
    i = len(vertices)
    for k in range(n):
        xx = x + w * ((k + 0.5) / n - 0.5)
        box(xx, (top + start) / 2, -0.18, w / n, top - start, 0.022, "657182" if k % 2 else window)
    set_wall(i, wall)
box(-3.869, 1.688, -0.139, 0.935, 0.889, 0.022, window)
i = len(vertices)
bay(4.78, 5.576, 0.346, 2.77, -0.587, 0.063, window)
set_wall(i, side)
finish("Glass")

for wall, x, start, top, w, n in sashes:
    i = len(vertices)
    for k in range(n):
        xx = x + w * ((k + 0.5) / n - 0.5)
        frame(xx, (top + start) / 2, -0.136, w / n, top - start, 0.087, 0.047, coal)
        frame(xx, (top + start) / 2, -0.146, w / n - 0.101, top - start - 0.101, 0.032, 0.016, black)
    set_wall(i, wall)
frame(-3.869, 1.692, -0.089, 1.011, 1.055, 0.128, 0.071, coal)
box(-3.869, 2.28, -0.028, 1.177, 0.164, 0.243, tin)
for wall, x, w, y in display:
    i = len(vertices)
    frame(x, (y + 2.831) / 2, -0.112, w - 0.14, 2.831 - y, 0.157, 0.082, smoke)
    frame(x, (y + 2.831) / 2, -0.122, w - 0.304, 2.668 - y, 0.085, 0.023, coal)
    set_wall(i, wall)
i = len(vertices)
for k in [-1, 1]:
    x = k * 0.701
    box(x, 0.274, -0.123, 0.463, 0.616, 0.196, sill)
    frame(x, 1.695, -0.119, 0.471, 2.298, 0.162, 0.055, smoke)
    box(x, 2.304, -0.116, 0.412, 0.068, 0.125, coal)
    box(k * 0.454, 1.527, -0.221, 0.067, 2.626, 0.271, smoke)
box(0, 2.816, -0.241, 0.924, 0.074, 0.318, smoke)
box(0, 0.141, -0.167, 0.933, 0.221, 0.324, sill)
box(0, 0.257, -0.151, 0.942, 0.037, 0.348, coal)
box(0, 0.015, 0.18, 0.798, 0.084, 0.431, "886045")
for k in range(10):
    box(0, 0.059, 0.017 + 0.036 * k, 0.762, 0.003, 0.006, "714d35")
# The door folds into the salon from the right jamb.
j = len(vertices)
frame(0, 1.516, 0, 0.891, 2.494, 0.069, 0.069, coal)
for k in [-1, 1]:
    rod((-0.283, 1.072, 0.081 * k), (-0.283, 1.423, 0.081 * k), 0.018, tin)
    for h in [1.102, 1.392]:
        rod((-0.283, h, 0), (-0.283, h, 0.081 * k), 0.013, tin)
move(j, 0.362, 0, -0.661, -1.481)
set_wall(i, door)
# Recessed residential entry faces the side street.
i = len(vertices)
for k in [-1, 1]:
    box(5.164 + k * 0.519, 1.49, -0.356, 0.081, 2.694, 0.695, smoke)
    box(5.164 + k * 0.341, 1.363, -0.528, 0.276, 2.259, 0.118, coal)
box(5.164, 1.291, -0.518, 0.784, 2.112, 0.03, coal)
box(5.164, 1.318, -0.486, 0.233, 1.689, 0.039, slate)
box(5.164, 2.506, -0.526, 1.047, 0.149, 0.12, coal)
box(5.164, 0.242, -0.287, 1.116, 0.221, 0.683, ash)
rod((4.859, 1.251, -0.379), (4.859, 1.527, -0.379), 0.019, zinc)
set_wall(i, side)
finish("Frames")

for wall, x, w, y in display:
    i = len(vertices)
    box(x, (y + 2.823) / 2, -0.116, w - 0.262, 2.823 - y, 0.004, "738693")
    set_wall(i, wall)
i = len(vertices)
for k in [-1, 1]:
    box(k * 0.701, 1.693, -0.117, 0.423, 2.206, 0.004, "789297")
j = len(vertices)
box(0, 1.516, 0, 0.844, 2.417, 0.004, "759191")
move(j, 0.362, 0, -0.661, -1.481)
set_wall(i, door)
finish("Screen")


# A fine italic pen line with longer swashes on N and B. Units below
# are cap heights, with a rounder brush stroke on the downstrokes.
def pen(path, x, y, z, s):
    for _ in range(2):
        path = (
            [path[0]]
            + [(a + (c - a) * t, b + (d - b) * t) for (a, b), (c, d) in pairwise(path) for t in [0.25, 0.75]]
            + [path[-1]]
        )
    points = []
    for j, (u, v) in enumerate(path):
        a, b = path[max(j - 1, 0)]
        c, d = path[min(j + 1, len(path) - 1)]
        dx, dy = c - a + 0.175 * (d - b), d - b
        width = 0.044 if dy < 0 else 0.03
        radius = width / max(0.0001, hypot(dx, dy))
        for k in [-1, 1]:
            points.append((x + s * (u + v * 0.175 - k * dy * radius), y + s * (v + k * dx * radius), z))
    add(points, [(i, i + 2, i + 3, i + 1) for i in range(0, len(points) - 2, 2)], ink)


def name(x, y, z, s):
    def draw(at, *path):
        pen(path, x + at * s, y, z, s)

    def loop(at):
        draw(
            at,
            (0.323, 0.384),
            (0.234, 0.541),
            (0.012, 0.455),
            (-0.027, 0.1),
            (0.104, -0.041),
            (0.323, 0.156),
            (0.321, 0.533),
        )

    def u(at):
        draw(
            at,
            (0, 0.495),
            (-0.024, 0.048),
            (0.13, -0.05),
            (0.316, 0.185),
            (0.316, 0.517),
            (0.307, -0.023),
            (0.558, 0.113),
        )

    draw(
        -3.38,
        (0.182, 0.512),
        (-0.049, 0.491),
        (-0.212, 0.166),
        (0.071, -0.141),
        (0.324, 0.06),
        (0.266, 0.84),
        (0.141, 1.003),
        (0.327, 0.923),
        (0.646, -0.047),
        (0.578, 0.856),
        (0.759, 1.062),
        (0.896, 0.851),
        (0.712, 0.614),
    )
    loop(-2.518)
    u(-2.057)
    loop(-1.581)
    draw(-1.581, (0.325, 0.511), (0.326, -0.407), (0.062, -0.486), (0.103, -0.261), (0.574, 0.066))
    loop(-1.092)
    draw(-1.092, (0.323, 0.503), (0.307, -0.027), (0.753, -0.062), (0.854, 0.142), (0.774, 0.232))
    draw(
        0.333,
        (0.127, 0.661),
        (-0.137, 0.651),
        (-0.173, 0.969),
        (0.446, 1.066),
        (0.67, 0.756),
        (0.21, 0.56),
        (0.684, 0.438),
        (0.721, 0.021),
        (0.087, -0.121),
        (-0.052, 0.011),
        (0.146, 0.051),
        (0.221, 0.993),
    )
    draw(
        1.194,
        (-0.065, 0.194),
        (0.326, 0.308),
        (0.312, 0.515),
        (0.071, 0.451),
        (-0.064, 0.05),
        (0.185, -0.049),
        (0.506, 0.185),
    )
    loop(1.648)
    draw(1.648, (0.325, 0.517), (0.309, -0.09), (0.571, 0.154))
    u(2.121)
    draw(2.66, (0.078, 0.85), (0.041, 0.032), (0.163, -0.045), (0.367, 0.151))
    draw(2.66, (-0.093, 0.486), (0.356, 0.548))
    draw(
        3.045,
        (0.002, 0.486),
        (0.008, -0.064),
        (0.312, 0.095),
        (0.327, 0.489),
        (0.321, -0.396),
        (0.049, -0.46),
        (0.051, -0.288),
        (0.647, 0.079),
    )
    # Cup and saucer between the names.
    box(x + 0.043 * s, y + 0.028 * s, z, 0.507 * s, 0.051 * s, 0.006, ink)
    oval(x + 0.043 * s, y + 0.189 * s, z, 0.182 * s, 0.125 * s, 0.012, ink, 8)
    draw(-0.204, (0.074, 0.304), (0.421, 0.304), (0.589, 0.349), (0.547, 0.201), (0.345, 0.172))
    draw(0, (0.046, 0.34), (0.115, 0.422), (0.003, 0.533), (0.019, 0.621))
    # Comb and scissors sit at opposite ends of the strip.
    j = len(vertices)
    box(0, 0, 0, 0.088 * s, 1.148 * s, 0.008, ink)
    for k in range(10):
        box(0.129 * s, (k * 0.082 - 0.244) * s, 0, 0.239 * s, 0.029 * s, 0.007, ink)
    for k in range(j, len(vertices)):
        a, b, t = vertices[k]
        vertices[k] = (a * 0.78 - t * 0.626, b, a * 0.626 + t * 0.78)
    move(j, x - 4.204 * s, y + 0.388 * s, z)
    for k in [-1, 1]:
        ring(x + 4.109 * s, y + (0.247 + k * 0.165) * s, z, 0.122 * s, 0.025 * s, ink, count=11)
        box(x + 4.555 * s, y + (0.267 - k * 0.042) * s, z, 0.851 * s, 0.049 * s, 0.006, ink, -k * 0.384)


for wall, x, w, y, scale in [(front, main, 1.987, 1.839, 0.184), (side, 1.975, 1.177, 1.703, 0.107)]:
    i = len(vertices)
    box(x, y, -0.101, w, scale * 1.611, 0.006, "d8d1c6")
    name(x - 0.013, y - scale * 0.333, -0.091, scale)
    set_wall(i, wall)
finish("Script")

# Pale ribbed garage beside the awning window. A fan unit and a
# glazed dormer are visible on the approach from the cycle shop.
# The two narrow folded returns close the jamb against the brick flank.
box(-8.995, 1.384, -0.084, 0.241, 3.319, 0.268, "cdcac1")
box(-7.23, 1.127, -0.127, 3.257, 2.658, 0.116, "e6e5e3")
for k in range(24):
    box(-7.23, 0.019 + k * 0.103, -0.063, 3.218, 0.009, 0.014, "a7a5a2")
for x in (-8.876, -5.585):
    box(x, 1.254, -0.031, 0.163, 2.844, 0.164, "dbdbdd")
box(-7.328, 2.776, 0.021, 3.368, 0.688, 0.112, white)
for k in range(30):
    box(-8.942 + k * 0.112, 2.776, 0.085, 0.014, 0.668, 0.017, "c5c6ca")
box(-7.227, 1.868, -0.041, 0.181, 0.076, 0.044, coal)
slab([left, a, e, g], 3.05, 0.121, slate)
for p, q in pairwise([g, left, a]):
    between(p, q, 3.139, 3.217, 0, 0.131, tin)
    between(p, q, 3.204, 3.247, 0, 0.153, smoke)
for k in [-1, 1]:
    box(-3.156 + 0.384 * k, 3.243, -0.817, 0.085, 0.138, 0.562, tin)
box(-3.156, 3.647, -0.817, 1.002, 0.744, 0.423, "dfdcd0")
ring(-3.297, 3.647, -0.594, 0.269, 0.012, ash)
for j in range(10):
    t = j * pi / 5
    box(-3.297 + 0.148 * cos(t), 3.647 + 0.148 * sin(t), -0.594, 0.206, 0.068, 0.018, slate, t + 0.221)
for j in range(9):
    box(-3.297, 3.409 + j * 0.058, -0.567, 0.542, 0.015, 0.013, zinc)
finish("Garage")

# Dark wraparound soffit under the rearward hipped roof. Extend the
# party wall up to the tiled slopes behind the two small dormers.
lip = [
    (-2.575, 0.392),
    (3.119, 0.392),
    (3.119, 0.548),
    (5.548, 0.548),
    (6.818, -1.088),
    (6.227, -3.546),
    (6.116, -3.546),
    (5.116, -7.788),
    (-3.435, -5.955),
]
slab(lip, 6.531, 0.224, smoke)
for p, q in pairwise(lip + [lip[0]]):
    between(p, q, 6.564, 6.71, 0.012, 0.046, "43454b")
    between(p, q, 6.719, 6.762, 0.019, 0.079, tin)
    if length(p, q) > 0.43:
        i = len(vertices)
        for k in range(int(length(p, q) / 0.155)):
            box(0.051 + k * 0.155, 6.527, -0.233, 0.007, 0.012, 0.443, coal)
        set_wall(i, plane(p, q))
for p, q in [
    ((-2.374, 6.571, 0.316), (-2.374, 6.28, 0.316)),
    ((-2.374, 6.28, 0.316), (-2.408, 6.113, 0.068)),
    ((-2.408, 6.113, 0.068), (-2.401, 3.112, 0.068)),
]:
    rod(p, q, 0.049, zinc)
finish("Eaves")

ridge = (1.705, 8.921, -3.413)
tail = (1.077, 8.749, -6.947)
tiles = [(x, 6.738, z) for x, z in lip] + [ridge, tail]
add(tiles, [(j, j + 1, 9) for j in range(4)] + [(4, 5, 6, 9), (6, 7, 10, 9), (7, 8, 10), (8, 0, 9, 10)], "ac6347")
for k in [0, 3, 4]:
    rod(tiles[k], ridge, 0.073, "be7556")
rod(ridge, tail, 0.084, "c07850")
finish("Tile")
for wall in [(-2.611, -2.047, -1.722), (5.573, -4.953, 1.807)]:
    i = len(vertices)
    box(0, 7.218, -0.956, 2.183, 1.071, 1.85, "807a74")
    box(0, 7.742, -0.901, 2.294, 0.129, 2.143, tin)
    for k in (-1, 1):
        box(k * 0.486, 7.274, -0.018, 0.923, 0.736, 0.094, "4d6576")
        frame(k * 0.486, 7.274, 0.036, 1.003, 0.838, 0.078, 0.055, ivory)
    set_wall(i, wall)
finish("Dormers")

# Residential mail slot, blue enamel plates and small number on the
# return pier. Keep the 2022 tenant lettering on the windows only.
box(4.264, 1.416, 0.059, 0.401, 0.332, 0.164, "e5ded2")
box(4.264, 1.518, 0.149, 0.346, 0.023, 0.019, slate)
box(4.264, 1.411, 0.152, 0.147, 0.033, 0.012, "b43736")
box(4.264, 1.314, 0.156, 0.105, 0.041, 0.017, smoke)
for wall, x, w, text in [
    (plane(upper[2], upper[3]), 1.254, 0.898, "Jozef Pierrestraat"),
    (plane(upper[4], upper[5]), 0.843, 0.692, "Kerkstraat"),
]:
    i = len(vertices)
    box(x, 3.351, 0.026, w, 0.208, 0.052, blue)
    frame(x, 3.351, 0.057, w - 0.022, 0.186, 0.007, 0.008, ivory)
    box(x - w / 2 + 0.065, 3.36, 0.063, 0.071, 0.018, 0.006, "f44940")
    sign(text, x + 0.041, 3.36, 0.067, w - 0.157, 0.069, white)
    set_wall(i, wall)
i = len(vertices)
box(1.175, 1.703, 0.016, 0.083, 0.061, 0.031, ivory)
sign("48", 1.175, 1.703, 0.035, 0.071, 0.046, coal)
box(-0.701, 0.817, -0.099, 0.248, 0.251, 0.049, ivory)
ring(-0.701, 0.816, -0.069, 0.093, 0.009, "bc443c")
box(-0.701, 0.816, -0.058, 0.214, 0.018, 0.008, "bc443c", -0.817)
set_wall(i, door)
finish("Plates")

# The chair, workstation and bottles suggest the shallow interior
# seen between reflections. No playable interior behind the step.
box(1.021, 1.713, -5.211, 7.882, 2.997, 0.252, "bbad99")
box(-1.345, 1.641, -2.619, 0.174, 2.889, 5.117, "ccb6a2")
box(1.477, 2.994, -2.488, 6.268, 0.091, 4.611, "efe4cf")
for x in [0.653, 2.659]:
    box(x, 1.917, -5.033, 1.127, 1.592, 0.106, "79939a")
    frame(x, 1.917, -4.977, 1.177, 1.642, 0.094, 0.041, oak)
    box(x, 0.697, -4.769, 1.438, 1.006, 0.509, "6d4a3c")
    box(x, 1.227, -4.732, 1.472, 0.099, 0.621, "d8bf9f")
    turned(x, 0.217, -3.66, [(0, 0.323), (0.041, 0.312), (0.063, 0.092), (0.512, 0.064)], tin)
    box(x, 0.775, -3.661, 0.621, 0.177, 0.648, leather)
    box(x, 1.069, -3.384, 0.638, 0.589, 0.165, leather)
    for k in [-1, 1]:
        box(x + k * 0.346, 0.947, -3.653, 0.086, 0.222, 0.557, coal)
    for j in range(4):
        turned(
            x + 0.277 + 0.088 * j,
            1.276,
            -4.583,
            [(0, 0.037), (0.144, 0.039), (0.181, 0.032), (0.201, 0.022)],
            rng.choice([brass, white, smoke, pink]),
            8,
        )
    for k in (-1, 1):
        box(x + k * 0.462, 1.924, -4.882, 0.019, 1.211, 0.027, ivory)
    box(x, 0.742, -4.479, 1.314, 0.016, 0.101, oak)
    for k in range(3):
        box(x, 0.521 + k * 0.224, -4.484, 0.162, 0.042, 0.147, brass)
    box(x, 1.139, -3.29, 0.544, 0.022, 0.028, oak)
    for k in [-1, 1]:
        box(x + k * 0.089, 1.346, -3.346, 0.022, 0.189, 0.022, tin)
    box(x, 1.454, -3.354, 0.353, 0.152, 0.096, leather)
for wall, x in [(front, 2.361), (side, 3.606)]:
    i = len(vertices)
    y = 0.723 if wall == front else 0.755
    box(x + 0.082, y - 0.029, -0.363, 1.095, 0.071, 0.478, ivory)
    for j in (-1, 0, 1):
        top = y + 0.233 + 0.041 * (1 + j)
        xx = x + j * 0.192
        turned(
            xx,
            y,
            -0.398,
            [(0, 0.073), (0.041, 0.078), (top - y - 0.048, 0.074), (top - y, 0.038)],
            ivory if j else pink,
            10,
        )
        turned(xx, top, -0.398, [(0, 0.039), (0.04, 0.04)], brass, 10)
        box(xx, y + 0.116, -0.321, 0.094, 0.069, 0.007, "ba9078")
        for r in (-1, 1):
            box(xx, y + 0.115 + 0.011 * r, -0.316, 0.064, 0.006, 0.003, ivory)
    box(x + 0.417, y + 0.144, -0.253, 0.183, 0.291, 0.022, ivory)
    for k in range(6):
        box(x + 0.417, y + 0.211 - k * 0.025, -0.235, 0.123 - 0.016 * (k % 2), 0.008, 0.005, smoke)
    set_wall(i, wall)
i = len(vertices)
turned(-0.566, 0.235, -1.402, [(0, 0.176), (0.421, 0.242), (0.436, 0.249)], ivory)
for k in range(17):
    t = k * 2.39
    r = rng.uniform(0.193, 0.414)
    top = 0.971 + rng.random() * 0.412
    rod((-0.565, 0.661, -1.402), (-0.565 + r * cos(t), top, -1.402 + r * sin(t)), 0.016, "48643b", 5)
    oval(
        -0.565 + r * cos(t),
        top,
        -1.402 + r * sin(t),
        0.082,
        0.159,
        0.069,
        rng.choice(["4c682e", "658540", "355331"]),
        6,
    )
set_wall(i, door)
finish("Studio")

# Slim one-way post with cyclists' exception on the pier between the
# windows. A single road bicycle stands against the low stone base.
i = len(vertices)
rod((0, -0.106, 0), (0, 3.962, 0), 0.034, tin)
box(0, 3.612, 0.03, 0.644, 0.661, 0.068, white)
box(0, 3.612, 0.068, 0.612, 0.629, 0.011, blue)
box(0, 3.56, 0.078, 0.089, 0.37, 0.012, white)
add([(-0.151, 3.691, 0.084), (0, 3.862, 0.084), (0.151, 3.691, 0.084)], [(0, 2, 1)], white)
box(0, 3.01, 0.021, 0.554, 0.471, 0.067, white)
for y in [2.919, 3.109]:
    for k in [-1, 1]:
        ring(k * 0.081, y, 0.063, 0.044, 0.008, black, count=12)
    box(0, y + 0.024, 0.061, 0.119, 0.067, 0.011, coal)
for k in [-1, 1]:
    box(0.208 * k, 3.004, 0.064, 0.012, 0.284, 0.008, coal)
    for j in [-1, 1]:
        box(0.209 * k + 0.016 * j, 3.122, 0.064, 0.014, 0.074, 0.009, coal, 0.483 * j)
move(i, 1.435, 0, 0.443, pi / 2)
i = len(vertices)
bicycle(0, -0.001, "36383e", False, 0)
move(i, 3.839, 0, 0.362, pi)
finish("Street")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Nouga.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
