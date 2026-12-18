"""Kritieke diensten 1. Local x follows the long northeast elevation uphill."""

import sys
from math import atan2, hypot, pi, tan
from pathlib import Path
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, move, save, turned, vertices, faces
from shop_elevation import begin, export

# Measured on the quantised city walls. Keep the recessed connector and
# the angled end of the shorter wing, including on the roof.
plan = [
    (0, 0),
    (152.066, 0),
    (152.176, -23.851),
    (70.482, -24.04),
    (70.186, -14.868),
    (55.073, -14.938),
    (54.917, -23.116),
    (4.801, -24.095),
]
brick, chalk, plinth, trim, silver = "bd5334", "e9e9df", "848787", "38464d", "b7bfc0"
top = 17.41
skin = 0.214
begin()


def panel(x0, x1, y0, y1, d, c):
    if x1 > x0 and y1 > y0:
        add([(x0, y0, d), (x1, y0, d), (x1, y1, d), (x0, y1, d)], [(0, 1, 2, 3)], c)


def window(x0, x1, y0, y1, stair):
    if batch == "Glass":
        count = 4 if stair else 1
        for i in range(count):
            height = (y1 - y0) / count
            pane(x0, x1, y0 + i * height, y0 + (i + 1) * height, 0.067, stair)
    elif batch == "Metal":
        # Four return faces, a deep top shadow and an aluminium sill.
        for x, dx in [(x0, 0.045), (x1, -0.045)]:
            face = (0, 1, 2, 3) if dx > 0 else (3, 2, 1, 0)
            add([(x, y0, 0.06), (x, y1, 0.06), (x, y1, skin), (x, y0, skin)], [face], "714338")
            panel(min(x, x + dx), max(x, x + dx), y0, y1, 0.081, trim)
        add([(x0, y1, skin), (x0, y1, 0.06), (x1, y1, 0.06), (x1, y1, skin)], [(0, 1, 2, 3)], "492c27")
        add(
            [
                (x0, y0, 0.246),
                (x1, y0, 0.246),
                (x1, y0 + 0.065, 0.246),
                (x0, y0 + 0.065, 0.246),
                (x1, y0 + 0.065, 0.06),
                (x0, y0 + 0.065, 0.06),
            ],
            [(0, 1, 2, 3), (3, 2, 4, 5)],
            silver,
        )
        panel(x0, x1, y1 - 0.078, y1, 0.082, trim)
        if stair:
            for i in range(1, 4):
                y = y0 + (y1 - y0) * i / 4
                panel(x0, x1, y - 0.39, y + 0.03, 0.083, "434f56")
                panel(x0, x1, y - 0.04, y + 0.014, 0.087, silver)
            mid = (x0 + x1) / 2
            panel(mid - 0.027, mid + 0.027, y0, y1, 0.085, trim)


def pane(a, b, low, high, d, continuous):
    # Stable occupancy encoded per opening. The ribbon glass stays cool.
    seed = (int(a * 219 + low * 601) + wall * 113) % 251
    panel(a, b, low, high, d, f"{seed:02x}" + ("ff00" if continuous else "0000"))


def bay(start, end, count, d=1.38):
    low, high = 12.78, 15.92
    step = (end - start) / count
    if batch == "Glass":
        for i in range(count):
            pane(start + i * step, start + (i + 1) * step, low, high, d, True)
        for x, direction in [(start, -1), (end, 1)]:
            mark = len(vertices)
            pane(-0.61, 0.61, low, high, 0, True)
            move(mark, x, 0, (d + 0.16) / 2, direction * pi / 2)
    if batch == "Metal":
        mid = (start + end) / 2
        for y in [low, high]:
            box(mid, y, d * 0.5, end - start + 0.24, 0.17, d + 0.3, silver)
            box(mid, y - 0.096, d + 0.05, end - start + 0.23, 0.045, 0.095, trim)
        for i in range(count + 1):
            box(start + i * step, 14.35, d + 0.006, 0.069, 3.05, 0.094, trim)
        for x in [start, end]:
            box(x, 14.35, skin + 0.02, 0.088, 3.05, 0.084, trim)


def elevation(a, b, count, stairs, projections, white=False):
    colour = chalk if white else brick
    body = batch == ("Metal" if white else "Brick")
    if batch == "Metal":
        panel(a, b, -2, 0.54, skin - 0.032, plinth)
        box((a + b) / 2, 0.54, 0.127, b - a, 0.068, 0.201, silver)
        box((a + b) / 2, top, 0.048, b - a + 0.02, 0.103, 0.42, trim)
    step = (b - a) / count
    for i in range(count):
        x = a + (i + 0.5) * step
        stair = i in stairs
        width = 2.18 if stair else 0.84 if white else 0.8
        left, right = x - width / 2, x + width / 2
        if body:
            panel(x - step / 2, left, 0.54, top, skin, colour)
            panel(right, x + step / 2, 0.54, top, skin, colour)
        if white and batch == "Metal":
            panel(x - step / 2, x - step / 2 + 0.033, 0.54, top, skin + 0.01, "909796")
        levels = []
        if stair:
            levels = [(2.42, 15.86)]
        else:
            for floor in range(5):
                if floor == 0 and (wall != 0 or x > 105):
                    continue
                if floor == 4 and any(l <= i < r for l, r in projections):
                    continue
                bottom = 0.91 + 3.26 * floor
                levels.append((bottom, bottom + 1.93))
        base = 0.54
        for y0, y1 in levels:
            if body:
                panel(left, right, base, y0, skin, colour)
            window(left, right, y0, y1, stair)
            base = y1
        if body:
            panel(left, right, base, top, skin, colour)
    for l, r in projections:
        bay(a + l * step + 0.21, a + r * step - 0.21, round((r - l) * step / 1.82))
    if white and batch == "Metal":
        for j in range(1, 5):
            y = 0.44 + 3.26 * j
            panel(a, b, y, y + 0.042, skin + 0.016, "9ea8ab")


def facade(length):
    global grille
    if wall == 0:
        elevation(0, 55, 18, [14], [(1, 7), (8, 13)])
        elevation(55, 70.3, 6, [], [], True)
        elevation(70.3, length, 27, [4, 22], [(7, 13), (14, 20)])
    elif wall == 1:
        elevation(0, length, 8, [5], [(0, 4)])
    elif wall == 2:
        elevation(0, length, 27, [5, 22], [(8, 14), (15, 21)])
    elif wall == 4:
        elevation(0, length, 6, [], [], True)
    elif wall == 6:
        elevation(0, length, 16, [2], [(4, 9), (10, 15)])
    elif wall == 7:
        elevation(0, length, 8, [1], [(3, 8)])
        if batch == "Metal":
            # The low ventilation bank steps into the rising street.
            first = len(faces)
            panel(13.45, 23.2, 0.52, 3.55, 0.235, trim)
            for i in range(28):
                y = 0.60 + i * 0.102
                panel(13.5, 23.15, y, y + 0.067, 0.257, "8e9898")
            grille = range(first, len(faces))
            for j in range(7):
                x = 13.45 + j * 1.61
                box(x + 0.045, 2.035, 0.25, 0.088, 3.03, 0.095, silver)
            box(18.325, 3.53, 0.237, 9.81, 0.097, 0.126, silver)
    else:
        elevation(0, length, 3, [], [])


def roof():
    # A single concave, gravelled roof with the open light court cut out.
    add([(x, 17.31, z) for x, z in plan], [tuple(range(len(plan)))], "797879")
    for x, n in [(8, 6), (75, 11)]:
        box(x + 3.3 * n, 17.82, -10, n * 6.6, 1.04, 6.6, "c7c7bf")
        box(x + 3.3 * n, 18.36, -10, n * 6.6 + 0.24, 0.093, 6.86, "606d70")
        for i in range(n):
            u = x + 3.3 + i * 6.6
            box(u, 18.79, -10, 3.64, 0.8, 2.52, "b5bfc2")
            for j in range(4):
                box(u, 18.54 + j * 0.16, -8.728, 3.48, 0.085, 0.075, "485259")
            for j in [-0.84, 0.84]:
                turned(u + j, 0, -10, [(19.19, 0.76), (19.36, 0.74), (19.36, 0.61)], "838e93", 12)
                turned(u + j, 0, -10, [(19.29, 0.62), (19.34, 0.62)], "374145", 12)
    for j in range(5):
        d = -16 - j * 1.28
        box(31, 17.43, d, 35, 0.105, 1.18, silver)
        for i in range(16):
            box(14.65 + i * 2.18, 17.51, d, 2.11, 0.04, 1.1, "35485c")


# Continue the veneer to the bisector of each corner, including the
# sloping end. At the two inward corners the surfaces already intersect.
angles = [atan2(d - z, u - x) for (x, d), (u, z) in zip(plan, plan[1:] + plan[:1])]


def joint(edge):
    return max(0, tan((angles[edge % len(plan)] - angles[edge - 1]) / 2))


for batch in ("Brick", "Metal", "Glass"):
    for wall, (x, d) in enumerate(plan):
        u, z = plan[(wall + 1) % len(plan)]
        start = len(vertices)
        length = hypot(u - x, z - d)
        facade(length)
        for end, overhang in [(0, -joint(wall)), (length, joint(wall + 1))]:
            if batch == "Metal":
                extra = (skin - 0.032) * overhang
                panel(end + min(0, extra), end + max(0, extra), -2, 0.54, skin - 0.032, plinth)
            if batch == "Brick":
                panel(end + min(0, skin * overhang), end + max(0, skin * overhang), 0.54, top, skin, brick)
        move(start, x, 0, d, atan2(d - z, u - x))
    if batch == "Metal":
        roof()
    save("K1_" + batch)

# Mark the backing sheet and the 28 blades in the unused alpha channel
# of the opaque metal finish. No extra UV set on the window frames.
metal = bpy.data.meshes["K1_Metal"]
rgba = metal.color_attributes["COLOR_0"].data
for index in grille:
    for j in metal.polygons[index].loop_indices:
        rgba[j].color[3] = 0.5

# UVs describe each pane separately, even across a single continuous bay.
mesh = bpy.data.meshes["K1_Glass"]
uv = mesh.uv_layers.new(name="Pane")
for face in mesh.polygons:
    for j, p in zip(face.loop_indices, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[j].uv = p
export("Kritieke")
