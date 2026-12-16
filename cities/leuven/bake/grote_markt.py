"""Grote Markt to Fonske. The city shell stays in place under the stonework.
Local +Z faces the street. Repeated tracery, bays and dormers are linked
Blender meshes, exported once and drawn as instances by the street renderer.
"""

import json
import sys
from pathlib import Path
from math import sin, cos, pi, tau, atan2, hypot
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, turned, oval, move, vertices, save, sign
from onthaal import entrance_hall

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
ivory, stone, shell, shade = "efeadb", "d2ccbb", "bdb7aa", "948f85"
slate, zinc, lead, sill, gold = "394558", "a19d92", "35373b", "666b6e", "dca957"
walnut, bronze, glass = "79442c", "463126", "40515a"


def building(name):
    group = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(group)
    return group


def copies(name, coords):
    save(name)
    src = bpy.data.objects[name]
    for i, (x, y, z, angle) in enumerate(coords):
        obj = src if i == 0 else src.copy()
        if i:
            bpy.context.collection.objects.link(obj)
        obj.parent = parent
        obj.location = x, -z, y
        obj.rotation_euler.z = angle


def link(name, x=0, y=0, z=0, a=0):
    copies(name, [(x, y, z, a)])


def line(x, y, a, b, z, w, d, col):
    box((x + a) / 2, (y + b) / 2, z, hypot(a - x, b - y), w, d, col, atan2(b - y, a - x))


def fan(x, y, z, r, h, c, count=14):
    pts = [(x + r * cos(i * pi / count), y + h * sin(i * pi / count), z) for i in range(count + 1)]
    add(pts, [list(range(count + 1))], c)


def band(x, y, z, r, h, w, c, depth=0.07, n=12):
    pts = []
    for i in range(n + 1):
        for v in (0, -depth):
            for delta in (0, w):
                pts.append((x + (r + delta) * cos(i * pi / n), y + (h + delta) * sin(i * pi / n), z + v))
    add(
        pts,
        [(k + a, k + b, k + b + 4, k + a + 4) for k in range(0, n * 4, 4) for a, b in [(0, 1), (1, 3), (2, 0)]],
        c,
    )


def post(x, y, z, h, r, c):
    turned(
        x,
        y,
        z,
        [(0, r * 1.25), (0.08 * h, r * 1.25), (0.12 * h, r), (0.88 * h, r), (0.94 * h, r * 1.21), (h, r * 1.21)],
        c,
        8,
    )


def courses(width, rows, z=0.15):
    for y, h, d, c in rows:
        box(0, y, z + d / 2, width, h, d, c)


# The Tafelrond occupies a 29.82 x 14.85 m footprint. The two gables
# return along Rector De Somerplein and the narrower Muntstraat.
parent = building("Tafelrond")
length, depth = 29.82, 14.85
end = length / 2
walls = [(0, 0, 0, 0, 12), (-end, 0, -depth / 2, -pi / 2, 6), (end, 0, -depth / 2, pi / 2, 6)]
ordinary, doors, upper, lace = [], [], [], []
for u, y, d, a, n in walls:
    i0 = len(vertices)
    w = length if n == 12 else depth
    box(0, 8.52, -0.092, w + 0.15, 19.41, 0.57, stone)
    courses(
        w + 0.23,
        [
            (0.29, 1.21, 0.154, sill),
            (0.92, 0.17, 0.268, shell),
            (5.63, 0.18, 0.22, shell),
            (5.8, 0.14, 0.336, ivory),
            (6.56, 0.25, 0.19, ivory),
            (11.64, 0.15, 0.23, shell),
            (11.83, 0.16, 0.29, ivory),
            (16.65, 0.21, 0.23, shade),
            (16.85, 0.17, 0.31, ivory),
            (17, 0.21, 0.43, stone),
            (18.24, 0.17, 0.423, ivory),
            (18.4, 0.15, 0.33, shade),
        ],
    )
    for k in range(n):
        x = (k - (n - 1) * 0.5) * (w - 1.11) / n
        center = (u + x * cos(a), 0, d - x * sin(a), a)
        if n == 12 and k in [5, 6]:
            doors.append(center)
        else:
            ordinary.append(center)
        for h in [6.91, 12.05]:
            upper.append((center[0], h, center[2], a))
        for t in [-0.5, 0.5]:
            lace.append((center[0] + t * cos(a) * 1.21, 17.1, center[2] - t * sin(a) * 1.21, a))
        if k % 2 == 1 and k < n - 1:
            pillar = x + (w - 1.11) / n * 0.5
            for b in [5.95, 11.06]:
                # Small canopied niches between the paired windows.
                turned(
                    pillar,
                    b + 0.21,
                    0.539,
                    [
                        (0, 0.075),
                        (0.21, 0.245),
                        (0.28, 0.225),
                        (0.31, 0.125),
                        (1.095, 0.109),
                        (1.18, 0.24),
                        (1.301, 0.19),
                        (1.74, 0.026),
                    ],
                    shell,
                    7,
                )
                oval(pillar, b + 1.031, 0.666, 0.103, 0.119, 0.099, ivory, 6)
                turned(
                    pillar, b + 0.32, 0.668, [(0, 0.146), (0.45, 0.088), (0.56, 0.134), (0.625, 0.05)], stone, 6
                )
    if n == 6:
        add([(-w / 2, 17, 0.19), (w / 2, 17, 0.19), (0, 28.4, 0.19)], [(0, 1, 2)], stone)
        for s in [-1, 1]:
            line(0, 28.54, s * w / 2, 18.16, 0.25, 0.4, 0.48, ivory)
            for k in range(1, 5):
                x = s * k * 1.468
                h = 28.43 - k * 2.045
                post(x, h - 0.63, 0.3, 2.38, 0.185, stone)
                turned(
                    x,
                    h + 1.72,
                    0.3,
                    [(0, 0.305), (0.19, 0.317), (0.26, 0.205), (0.47, 0.295), (0.81, 0.021)],
                    shell,
                    7,
                )
                line(x, h + 0.68, x - s * 1.27, h + 1.14, 0.299, 0.123, 0.19, ivory)
                if k < 4:
                    post(x - s * 0.151, h + 0.1, 0.305, 1.22, 0.065, ivory)
        for j in range(4):
            x = (j - 1.5) * 2.074
            h = 23.666 if j in [1, 2] else 21.012
            box(x, (h + 18.55) / 2, 0.217, 1.38, h - 18.55, 0.09, lead)
            fan(x, h, 0.277, 0.69, 0.65, lead)
            band(x, h, 0.477, 0.69, 0.65, 0.163, ivory, 0.209)
            for off in [-0.748, 0, 0.748]:
                box(x + off, (h + 18.5) * 0.5, 0.357, 0.113, h - 18.48, 0.21, ivory)
            for y0 in [h, h - 1.34, 19.66]:
                box(x, y0, 0.351, 1.49, 0.129, 0.19, stone)
        turned(
            0, 27.88, 0.244, [(0, 0.364), (1.16, 0.233), (1.354, 0.405), (1.48, 0.285), (2.112, 0.031)], stone, 8
        )
    move(i0, u, y, d, a)
link("StoneTafelrond")

box(0, 1.566, 0.202, 1.716, 3.257, 0.105, glass)
fan(0, 3.182, 0.271, 0.858, 0.804, glass)
copies("GlassPaired", upper)


# Scale changes between storeys but the stone arches share a mould.
def frame(low, height, ground=False):
    spring = height - 0.79
    band(0, spring, 0.389, 0.842, 0.776, 0.168, shell, 0.16)
    band(0, spring, 0.486, 0.829, 0.782, 0.088, ivory, 0.12)
    band(0, spring, 0.349, 0.771, 0.712, 0.068, shade, 0.081)
    for s in [-1, 1]:
        box(s * 0.917, (low + spring) / 2, 0.321, 0.18, spring - low, 0.25, stone)
        box(s * 0.82, (low + spring) / 2, 0.41, 0.068, spring - low, 0.124, ivory)
        box(s * 0.414, (low + spring) / 2, 0.28, 0.036, spring - low, 0.045, zinc)
        box(s * 0.88, spring, 0.37, 0.31, 0.138, 0.248, ivory)
        if ground:
            band(s * 0.383, spring, 0.407, 0.367, 0.398, 0.087, ivory, 0.1, 8)
            line(s * 0.701, spring + 0.285, s * 0.354, spring + 0.733, 0.394, 0.071, 0.104, stone)
    box(0, (low + spring) / 2, 0.383, 0.109, spring - low, 0.161, ivory)
    for y in [spring - 0.018, spring - 1.024]:
        box(0, y, 0.354, 1.72, 0.115, 0.176, stone)
    box(0, low, 0.368, 2.015, 0.143, 0.29, ivory)
    if not ground:
        for j in [-1, 1]:
            line(0, spring + 0.06, j * 0.425, spring + 0.62, 0.301, 0.053, 0.08, shell)
    box(0, spring + 0.82, 0.45, 0.141, 0.227, 0.162, ivory)


frame(0.023, 3.965)
copies("PairedWindows", upper)
box(0, 2.537, 0.202, 1.718, 3.061, 0.132, glass)
copies("GlassLower", ordinary)
fan(0, 4.063, 0.278, 0.858, 0.798, glass)
copies("GlassArches", ordinary + doors)
frame(1.02, 4.86, True)
copies("LowerWindows", ordinary)
frame(0.184, 4.86, True)
box(0, 1.985, 0.233, 1.618, 3.966, 0.133, bronze)
for s in [-1, 1]:
    for y in [0.853, 2.362, 3.532]:
        box(s * 0.396, y, 0.323, 0.622, 1.136 if y < 3 else 0.82, 0.096, walnut)
    post(s * 0.121, 1.228, 0.549, 0.512, 0.034, gold)
copies("Portals", doors)
box(0, 0.51, 0.352, 1.28, 1.117, 0.088, shade)
for s in [-1, 1]:
    line(-0.603, 0.5 + s * 0.431, 0.603, 0.5 - s * 0.431, 0.492, 0.115, 0.161, ivory)
box(0.62, 0.512, 0.49, 0.103, 1.137, 0.189, stone)
copies("Parapet", lace)
for x, word in [(-6.43, "THE FOURTH"), (6.43, "TAFELROND")]:
    sign(word, x, 6.158, 0.346, 4.311, 0.41, "806039")
link("Lettering")


# Raking slate, three staggered dormer rows and octagonal corner pinnacles.
for k in [-1, 1]:

    def roof(x, f):
        return (x, 17.796 + f * 9.671, -depth / 2 + k * (1 - f) * 7.616)

    pts = [roof(-end, 0), roof(end, 0), roof(end, 1), roof(-end, 1)]
    add(pts, [(0, 1, 2, 3)], slate)
    for x in [-end, end]:
        rod(roof(x, 0), roof(x, 1), 0.259, stone, 8)
box(0, 18.05, -depth, length, 0.912, 0.324, shade)
box(0, 27.47, -depth / 2, length, 0.243, 0.441, shell)
for x in [-7, 6]:
    box(x, 27.585, -depth / 2, 1.19, 2.525, 0.96, shell)
    box(x, 28.77, -depth / 2, 1.41, 0.295, 1.121, ivory)
link("SlateRoof")

box(0, 0.614, -0.574, 0.829, 1.25, 1.5, stone)
box(0, 0.689, 0.19, 0.527, 0.781, 0.043, lead)
box(0, 0.683, 0.234, 0.041, 0.831, 0.082, shell)
add(
    [
        (-0.547, 1.2, 0.181),
        (0.547, 1.2, 0.181),
        (0, 1.933, 0.181),
        (-0.547, 1.2, -1.815),
        (0.547, 1.2, -1.815),
        (0, 1.933, -1.815),
    ],
    [(0, 1, 2), (0, 2, 5, 3), (2, 1, 4, 5)],
    ivory,
)
for k in [-1, 1]:
    line(k * 0.541, 1.164, 0, 1.933, 0.244, 0.079, 0.13, zinc)
turned(0, 1.9, 0.155, [(0, 0.097), (0.082, 0.069), (0.355, 0.021)], gold, 6)
copies(
    "Dormer",
    [
        (x, 17.796 + f * 9.671, -depth / 2 + k * ((1 - f) * 7.616 + 0.025), 0 if k == 1 else pi)
        for f, n in [(0.102, 6), (0.389, 5), (0.667, 6)]
        for k in [-1, 1]
        for x in [(i - (n - 1) / 2) * 4.41 for i in range(n)]
    ],
)
post(0, 0.483, 0, 17.126, 0.367, stone)
turned(
    0,
    17.25,
    0,
    [
        (0, 0.52),
        (0.36, 0.6),
        (0.62, 0.834),
        (0.86, 0.814),
        (0.97, 0.617),
        (2.32, 0.617),
        (2.35, 0.839),
        (2.56, 0.764),
        (2.63, 0.623),
        (5, 0.066),
    ],
    shell,
    8,
)
for i in range(8):
    a = tau * i / 8
    post(0.585 * cos(a), 18.19, 0.585 * sin(a), 1.53, 0.129, ivory)
    for k in range(4):
        r = 0.619 - 0.123 * k
        turned(cos(a) * r, 20 + 0.48 * k, sin(a) * r, [(0, 0.126), (0.108, 0.081), (0.271, 0.017)], ivory, 5)
turned(0, 22.17, 0, [(0, 0.102), (0.379, 0.135), (0.585, 0.049), (1.39, 0.022)], gold, 6)
copies("Pinnacle", [(x, 0, d, 0) for x in [-end, end] for d in [0, -depth]])


parent = building("Onthaal")
plan = json.loads((here.parents[2] / "shared/onthaal.json").read_text())
gap = plan["opening"]
# Polished timber and limestone, five lunettes across the old police office.
for w, x, z, a in [
    (14.68, 0, 0, 0),
    (2.78, -7.312, -1.355, -pi / 2),
    (13.72, -6.59, -9.54, -1.678),
    (2.72, 7.36, -1.32, pi / 2),
    (2.84, 8.69, -2.62, 0),
]:
    first = len(vertices)
    if x == 0:
        # A flush double door in the central bay. Keep the four other arches
        # and both short street returns in their original positions.
        width = (w + 0.18) / 2 - gap
        for side in (-1, 1):
            box(side * (gap + width / 2), 4.281, -0.085, width, 11.156, 0.485, stone)
            for y, h, depth, col in [(0.413, 1.346, 0.058, sill), (1.16, 0.183, 0.16, shell)]:
                box(side * (gap + width / 2 + 0.035), y, 0.15 + depth / 2, width + 0.07, h, depth, col)
        box(0, 6.712, -0.085, 2 * gap, 6.294, 0.485, stone)
    else:
        box(0, 4.281, -0.085, w + 0.18, 11.156, 0.485, stone)
        courses(w + 0.32, [(0.413, 1.346, 0.058, sill), (1.16, 0.183, 0.16, shell)])
    courses(
        w + 0.32,
        [
            (4.572, 0.153, 0.127, shell),
            (6.341, 0.271, 0.194, shell),
            (6.566, 0.187, 0.33, ivory),
            (6.7, 0.105, 0.3, shade),
            (9.782, 0.319, 0.217, shell),
            (9.965, 0.167, 0.279, ivory),
        ],
    )
    move(first, x, 0, z, a)
box(0.825, 9.812, -7.11, 13.22, 0.364, 14.182, "585a5c")
link("StoneOffice")

bay_centers = [(x, 0, 0, 0) for x in [-5.59, -2.8, 0, 2.8, 5.59]]
side_centers = [(-7.307 + 0.107 * (f - 2.736), 0, -f, -1.678) for f in [4.23, 6.818, 9.432, 12.068, 14.689]]
fan(0, 4.444, 0.241, 0.875, 0.929, glass)
copies("GlassFan", bay_centers + side_centers)
box(0, 2.836, 0.213, 1.716, 3.27, 0.063, glass)
copies("GlassOffice", bay_centers[:2] + bay_centers[3:] + side_centers)
band(0, 4.444, 0.353, 0.853, 0.934, 0.255, shell, 0.143)
band(0, 4.444, 0.419, 1.068, 1.171, 0.067, ivory, 0.153)
band(0, 4.444, 0.337, 0.777, 0.82, 0.114, walnut, 0.065)
for s in [-1, 1]:
    box(s * 0.836, 2.841, 0.284, 0.111, 3.275, 0.096, walnut)
    box(s * 0.967, 2.88, 0.313, 0.138, 3.289, 0.233, shell)
    box(s * 0.993, 4.474, 0.379, 0.383, 0.252, 0.232, ivory)
    line(0, 4.453, s * 0.549, 5.105, 0.298, 0.061, 0.092, walnut)
for y in [4.433, 3.59]:
    box(0, y, 0.307, 1.683, 0.103, 0.08, walnut)
box(0, 5.47, 0.431, 0.273, 0.427, 0.207, ivory)
copies("OfficeSashes", bay_centers + side_centers)
box(0, 2.853, 0.284, 0.083, 3.18, 0.076, walnut)
copies("OfficeMullion", bay_centers[:2] + bay_centers[3:] + side_centers)
box(0, 3.977, 0.212, 1.689, 0.677, 0.06, glass)
box(0, 5.992, 0.341, 0.762, 0.652, 0.116, "215880")
sign("i", 0, 5.99, 0.407, 0.105, 0.463)
link("Welcome")
entrance_hall(plan, link, copies, line, fan, band)
# Draped flag strips on pitched poles. Leave the formal entrance clear.
for j, (x, cols) in enumerate(
    [
        (-4.085, ["153e86"]),
        (-1.368, ["a5222e", "ffffff", "a5222e"]),
        (1.386, ["edbd24", "b82738", "edbd24"]),
        (4.141, ["1d2022", "e7bb2e", "ba2e2e"]),
    ]
):
    rod((x, 6.607, 0.384), (x, 8.848, 1.832), 0.034, zinc)
    oval(x, 8.856, 1.835, 0.068, 0.068, 0.068, gold, 6)

    def drape(t, v):
        b = 1 - t
        return (
            x - 0.453 * v + 0.078 * sin(t * 9 + v * 5 + j) + 0.055 * t,
            8.787 - b * 1.196 - v * 1.899,
            1.805 - b * 0.787 + 0.135 * sin(b * 10 + v + j) * v,
        )

    for k, col in enumerate(cols):
        for h in range(6):
            t = (k + h / 6) / len(cols)
            dt = 1 / (6 * len(cols))
            for q in range(4):
                v = q / 4
                add(
                    [drape(t, v), drape(t + dt, v), drape(t + dt, v + 0.25), drape(t, v + 0.25)],
                    [(0, 1, 2, 3)],
                    col,
                )
    if not j:
        for i in range(12):
            q = list(drape(0.52 + 0.292 * cos(tau * i / 12), 0.524 + 0.124 * sin(tau * i / 12)))
            q[2] += 0.047
            oval(*q, 0.038, 0.038, 0.038, gold, 4)
link("Flags")
for x in [-4.33, 4.33]:
    box(x, 0.274, 0.689, 3.625, 0.671, 0.691, shell)
    box(x, 0.628, 0.689, 3.697, 0.132, 0.737, sill)
    post(x, 0.66, 0.691, 1.192, 0.076, bronze)
    oval(x, 1.921, 0.711, 0.746, 0.854, 0.673, "486538")
    for j in range(28):
        xx = x + j * 0.124 - 1.6
        oval(xx, 0.701 + 0.11 * cos(j * 71), 0.868, 0.175, 0.203, 0.397, ["6d853a", "536637", "547341"][j % 3], 6)
        oval(
            xx,
            0.852 + 0.15 * sin(j * 87),
            1.086,
            0.096,
            0.109,
            0.167,
            ["f4dad1", "d63930", "b32532", "ef4135"][j % 4],
            5,
        )
link("Bloemen")


parent = building("Brouwershuis")
# Brouwershuis at the corner. Both street faces have two polygonal oriels.
arches, panes, oriels = [], [], []
for idx, width in enumerate([19.914, 21.291]):
    i0 = len(vertices)
    span = width / 5
    box(0, 7.78, -0.04, width + 0.091, 16.743, 0.489, "dfd6bf")
    courses(
        width + 0.231,
        [
            (0.379, 1.516, 0.181, sill),
            (4.13, 0.207, 0.28, shell),
            (4.33, 0.242, 0.53, ivory),
            (4.58, 0.121, 0.386, shade),
            (5.21, 0.167, 0.361, shell),
            (12.348, 0.178, 0.245, shade),
            (12.5, 0.197, 0.692, ivory),
            (15.936, 0.222, 0.428, lead),
        ],
    )
    box(0, 14.308, 0.178, width + 0.027, 3.322, 0.151, slate)
    # Diestsestraat follows the second face at an oblique angle.
    a = 0 if not idx else -1.43150
    cx, cz = (0, 0) if not idx else (-19.90 / 2 - cos(a) * width / 2, sin(a) * width / 2)
    for k in range(-2, 3):
        x = span * k
        pos = (cx + cos(a) * x, 0, cz - sin(a) * x, a)
        if k:
            arches.append(pos)
        else:
            box(0, 1.788, 0.279, 1.736, 3.625, 0.101, lead)
            for s in [-1, 1]:
                box(s * 0.384, 1.622, 0.348, 0.688, 2.822, 0.095, glass)
                post(s * 0.115, 1.169, 0.446, 0.423, 0.034, zinc)
            box(0, 3.466, 0.317, 1.327, 0.749, 0.135, lead)
            sign("BURGER KING", 0, 3.478, 0.404, 1.159, 0.176, "fff3d4")
        if abs(k) == 1:
            oriels.append(pos)
        else:
            for y in [5.417, 9.531, 13.259]:
                panes.append((pos[0], y, pos[2], a))
            box(x, 8.729, 0.326, 1.665, 1.121, 0.175, shell)
            for s in [-1, 1]:
                line(x - s * 0.69, 8.465, x + s * 0.69, 9.003, 0.461, 0.11, 0.083, ivory)
            oval(x, 8.765, 0.476, 0.357, 0.329, 0.123, ivory, 8)
        if k < 2:
            post(x + span * 0.5, 0.752, 0.366, 3.187, 0.263, stone)
            box(x + span * 0.5, 8.741, 0.357, 0.392, 7.066, 0.385, stone)
            box(x + span * 0.5, 12.126, 0.443, 0.629, 0.273, 0.469, ivory)
    for y in [4.026, 12.524]:
        box(0, y, 0.708, width - 0.441, 0.497, 0.766, "292a2c")
        sign("BURGER KING", 0, y, 1.098, 4.31, 0.298, "fff3da")
    move(i0, cx, 0, cz, a)
link("StoneBrouwershuis")
box(0, 1.475, 0.248, 3.188, 2.484, 0.12, glass)
fan(0, 2.704, 0.32, 1.588, 1.306, glass)
copies("GlassCafe", arches)
band(0, 2.704, 0.417, 1.571, 1.301, 0.165, lead, 0.128)
for j in range(-2, 3):
    box(j * 0.781, 1.502, 0.355, 0.072, 2.616, 0.077, lead)
box(0, 2.742, 0.361, 3.202, 0.148, 0.113, lead)
box(0, 0.277, 0.315, 3.332, 0.941, 0.178, lead)
for x in [-1.104, -0.172, 0.76]:
    rod((x, 2.709, 0.389), (x, 2.365, 0.389), 0.019, lead)
    turned(x, 2.224, 0.389, [(0, 0.155), (0.102, 0.102), (0.161, 0.041)], "db9446", 6)
copies("Arcade", arches)
box(0, 1.231, 0.32, 1.406, 2.433, 0.072, glass)
copies("GlassCasement", panes)


def casement(x, y, z, w, h):
    for k in range(-2, 3):
        box(x + k * w / 4, y + h / 2, z, 0.085 if k % 2 == 0 else 0.03, h, 0.083, lead)
    for k in [0, 0.252, 0.498, 0.784, 1]:
        box(x, y + k * h, z, w, 0.087 if k in [0, 0.784, 1] else 0.03, 0.076, lead)
    box(x, y - 0.07, z, w + 0.281, 0.121, 0.181, ivory)


casement(0, 0, 0.412, 1.434, 2.425)
copies("Casement", panes)

for x, z, w, a in [(0, 1.129, 1.968, 0), (-1.32, 0.754, 1.05, -0.854), (1.32, 0.754, 1.05, 0.854)]:
    first = len(vertices)
    box(0, 10.167, -0.31, w, 10.917, 0.778, stone)
    for y in [5.424, 9.532, 13.264]:
        box(0, y + 1.21, 0.105, w - 0.18, 2.395, 0.067, "39474b")
        casement(0, y, 0.181, w - 0.158, 2.431)
    for y in [5.128, 9.324, 12.254, 15.718]:
        box(0, y, 0.095, w + 0.156, 0.2, 0.377, ivory)
    for j in range(5):
        post((j - 2) * w * 0.186, 8.141, 0.135, 1.084, 0.07, ivory)
    move(first, x, 0, z, a)
copies("Oriel", oriels)

# Red brick corner across from the hotel. The two faces follow the
# measured change of direction at the start of Eikstraat.
parent = building("Hoekhuis")
# W231. The final two bays on Eikstraat are set back and modelled
# separately in eikstraat.py. Preserve the corner, roof and bay pitch.
pitch = 12.38 / 5
turn = -1.535
fronts = [(0, 0, 0, 9.95, 4), (-4.84 + pitch * cos(turn), -6.16 - pitch * sin(turn), turn, pitch * 3, 3)]
for cx, cz, a, w, n in fronts:
    start = len(vertices)
    box(0, 5.095, -0.074, w + 0.11, 11.541, 0.424, "9e5942")
    move(start, cx, 0, cz, a)
link("BrickHoek")
rows = []
for cx, cz, a, w, n in fronts:
    start = len(vertices)
    courses(
        w + 0.126,
        [
            (0.165, 0.921, 0.146, sill),
            (0.812, 0.487, 0.117, stone),
            (1.095, 0.13, 0.257, ivory),
            (4.603, 0.164, 0.19, shell),
            (8.343, 0.087, 0.146, stone),
            (10.624, 0.371, 0.431, lead),
            (10.914, 0.103, 0.461, "273038"),
        ],
    )
    for k in range(n):
        x = (k - (n - 1) * 0.5) * w / n
        entry = n == 4 and k == 1
        for y, h in [((0.177 if entry else 1.2), 3.955 if entry else 2.92), (4.984, 2.788), (8.791, 1.321)]:
            if entry and y < 1:
                box(x, 2, 0.271, 1.272, 4.14, 0.113, lead)
                for yy in [1.124, 2.922]:
                    box(x, yy, 0.391, 1.008, 1.368, 0.131, "373839")
                rod((x - 0.386, 1.272, 0.529), (x - 0.386, 1.753, 0.529), 0.027, gold)
                for s in [-1, 1]:
                    box(x + s * 0.747, 2.23, 0.246, 0.243, 4.454, 0.258, stone)
            else:
                rows.append((cx + x * cos(a), y, cz - x * sin(a), h, a))
                for v in [-0.696, 0, 0.696]:
                    box(x + v, y + h / 2, 0.27, 0.078, h, 0.068, lead)
                for v in [0, h] + ([h - 0.58] if h > 2 else []):
                    box(x, y + v, 0.301, 1.434, 0.083, 0.086, lead)
                box(x, y - 0.111, 0.274, 1.658, 0.15, 0.289, stone)
            if y > 8:
                for s in [-1, 1]:
                    box(x + s * 0.973, 10.06, 0.192, 0.197, 0.191, 0.116, stone, pi / 4)
    move(start, cx, 0, cz, a)
for x, z, a in [(-4.816, 0.39, 0), (-5.146, -0.56, -pi / 2)]:
    first = len(vertices)
    box(0, 8.904, 0, 1.194, 1.011, 0.133, "a92024")
    sign("Stella", -0.044, 9.118, 0.077, 0.862, 0.281, ivory)
    sign("Artois", 0.043, 8.723, 0.077, 0.942, 0.286, ivory)
    move(first, x, 0, z, a)
box(-4.577, 4.738, 0.373, 1.409, 0.34, 0.113, "254a70")
sign("BOEKHANDELSTRAAT", -4.577, 4.741, 0.437, 1.228, 0.128, ivory)
# W231. Official name and dialect plate on the return to Eikstraat.
for y, word, col in [(4.742, "Eikstraat", ivory), (4.393, "Oëkestroike", gold)]:
    first = len(vertices)
    box(0, y, 0, 1.192, 0.335, 0.084, "215186")
    for s in (-1, 1):
        box(0.048, y + s * 0.143, 0.044, 1.022, 0.011, 0.006, ivory)
        box(s * 0.565, y - 0.04, 0.044, 0.011, 0.158, 0.006, ivory)
    for i, c in enumerate(("a32231", ivory, "a32231")):
        box(-0.49, y + 0.116 - i * 0.04, 0.045, 0.127, 0.04, 0.007, c)
    sign(word, 0.056, y, 0.047, 0.826 if col == gold else 0.677, 0.132, col)
    move(first, -5.331, 0, -0.688, -pi / 2)
link("CornerTrim")
for x, y, z, h, a in rows:
    first = len(vertices)
    box(0, h * 0.5, 0.204, 1.403, h, 0.059, "50392b" if y < 2 else "283339")
    move(first, x, y, z, a)
link("GlassHoek")
add(
    [
        (-5.227, 10.817, 0.367),
        (5.27, 10.817, 0.367),
        (5.82, 10.817, -12.486),
        (-4.87, 10.817, -12.486),
        (-3.727, 13.119, -1.35),
        (3.77, 13.119, -1.35),
        (4.093, 13.119, -11.277),
        (-3.207, 13.119, -11.277),
    ],
    [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)],
    slate,
)
link("SlateHoek")

parent = None
# Linen canopies and pairs of small tables facing out into the square.
# Each parasol is graded separately against the local paving in Three.
wood = "92674b"
turned(0, -0.045, 0, [(0, 0.34), (0.136, 0.274), (0.159, 0.053), (3.228, 0.053), (3.321, 0.031)], bronze)
for j in range(12):

    def corner(i):
        a, b = cos(i * tau / 12), sin(i * tau / 12)
        return a / max(abs(a), abs(b)) * 2.121, b / max(abs(a), abs(b)) * 1.937

    x, z = corner(j)
    u, d = corner(j + 1)
    rod((0, 3.164, 0), (x, 2.42, z), 0.023, wood, 5)
    add(
        [(0, 3.237, 0), (x, 2.455, z), (u, 2.455, d), (x, 2.276, z), (u, 2.276, d)],
        [(0, 1, 2), (1, 3, 4, 2)],
        ["fff9e9", "eee8da", "f7f4e3"][j % 3],
    )
    rod((x, 2.287, z), (u, 2.287, d), 0.014, "c0ae8d", 4)
for x in [-1.03, 1.03]:
    turned(x, -0.072, 0, [(0, 0.257), (0.148, 0.224), (0.182, 0.054), (0.79, 0.054), (0.815, 0.235)], lead, 10)
    box(x, 0.779, 0, 0.787, 0.068, 0.784, wood)
    for j in [-1, 1]:
        z = j * 0.831
        for a in [-1, 1]:
            for b in [-1, 1]:
                box(x + a * 0.211, 0.216, z + b * 0.199, 0.043, 0.522, 0.046, lead)
            box(x + a * 0.223, 0.724, z + j * 0.222, 0.043, 0.581, 0.042, lead)
        box(x, 0.456, z, 0.493, 0.065, 0.515, "af8658")
        for b in range(4):
            box(x, 0.655 + b * 0.099, z + j * 0.242, 0.442, 0.079, 0.062, "a57348")
        # Glazed crockery, a teaspoon, folded napkin and speculoos biscuit.
        start = len(vertices)
        turned(
            0,
            0.813,
            0,
            [
                (0, 0.054),
                (0.004, 0.064),
                (0.016, 0.09),
                (0.019, 0.09),
                (0.021, 0.083),
                (0.009, 0.058),
                (0.009, 0.017),
            ],
            ivory,
            24,
        )
        turned(
            0,
            0.821,
            0,
            [
                (0, 0.033),
                (0.008, 0.033),
                (0.023, 0.042),
                (0.049, 0.051),
                (0.082, 0.055),
                (0.084, 0.051),
                (0.073, 0.05),
            ],
            "faf6e9",
            24,
        )
        turned(0, 0.894, 0, [(0, 0.05), (0.002, 0.05)], "aa6937", 24)
        turned(0, 0.896, 0, [(0, 0.046), (0.001, 0.043)], "583122", 24)
        for k in range(5):
            oval(0.001 * k, 0.898, 0.014 - 0.006 * k, 0.019 - 0.002 * k, 0.0007, 0.0042, "efc489", 9)

        def handle(t):
            return (0.046 + sin(pi * t) * 0.038, 0.866 - 0.027 * cos(pi * t), 0)

        for k in range(9):
            rod(handle(k / 9), handle((k + 1) / 9), 0.0055, ivory, 6)
        rod((0.003, 0.846, 0.067), (0.017, 0.84, 0.151), 0.0032, "c0c3c4", 6)
        oval(0.001, 0.845, 0.061, 0.009, 0.002, 0.015, "c0c3c4", 10)
        box(-0.127, 0.816, 0, 0.089, 0.004, 0.157, "ebe3d0")
        box(-0.129, 0.822, -0.011, 0.052, 0.01, 0.095, "b1612b")
        for a in range(5):
            box(-0.129, 0.828, -0.047 + 0.0173 * a, 0.044, 0.004, 0.012, "d78943")
        move(start, x + 0.108 * j, 0, 0.186 * j, 0 if j > 0 else pi)
    for k in range(-4, 5):
        box(x + k * 0.087, 0.812, 0, 0.0013, 0.001, 0.784, "6c4938")
link("Linnen")
box(0, 0.324, 0, 0.772, 0.794, 0.743, wood)
for j in range(4):
    start = len(vertices)
    for s in [-1, 1]:
        line(-0.379, 0.34 - s * 0.35, 0.379, 0.34 + s * 0.35, 0.388, 0.058, 0.043, bronze)
        box(s * 0.349, 0.334, 0.396, 0.063, 0.804, 0.048, bronze)
        box(0, 0.36 + s * 0.328, 0.396, 0.722, 0.06, 0.044, "684731")
        oval(s * 0.321, 0.644, 0.423, 0.016, 0.016, 0.015, lead, 6)
    move(start, 0, 0, 0, j * pi / 2)
box(0, 0.716, 0, 0.719, 0.035, 0.688, "41342a")
oval(0, 0.918, 0, 0.431, 0.359, 0.431, "405931", 14)
for j in range(900):
    h = (j + 0.5) / 600 - 0.5
    a = j * 2.399963
    r = (0.411 + 0.021 * sin(733 * j)) * (1 - h * h) ** 0.5
    x, z = r * cos(a), r * sin(a)
    y = 0.917 + 0.367 * h
    w = 0.047 + 0.009 * cos(j * 51)
    add(
        [
            (x + w * cos(a) * 1.44, y + 0.773 * w, z + w * sin(a) * 1.44),
            (x - w * sin(a), y + 0.008, z + w * cos(a)),
            (x - w * cos(a), y - w, z - w * sin(a)),
            (x + w * sin(a), y - 0.006, z - w * cos(a)),
        ],
        [(0, 1, 2), (2, 3, 0)],
        ["36522d", "6c8037", "526a31", "405e38", "658546"][j % 5],
    )
link("Buxus")

# Raised letters on the fountain plinth.
for y, word in [(0.539, "FONS"), (0.423, "SAPIENTIAE")]:
    sign(word, 0, y, 0.301, 0.438 if y < 0.5 else 0.22, 0.076, "c2b591")
link("Plate")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/GroteMarkt.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
