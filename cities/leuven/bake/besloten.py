"""Het Besloten Land. Run from the repository root with Blender."""

import json
import sys
from math import cos, sin, pi
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, faces, move, rod, save, turned, vertices
from shop_elevation import begin, export

plan = json.loads((here.parents[2] / "shared/comics.json").read_text())
rng = Random(16)
ink, charcoal, zinc = "18191a", "32302d", "817976"
oak, yellow, cream, red = "d49c59", "ffc217", "ffefcc", "c23325"
spines = ["a84533", "df7743", "3e7994", "629397", "dabb5e", "844d61", "29354e", "d1c6a9", "62805d"]
prints = {}
lights = []


def panel(x, y, z, w, h, color):
    add(
        [
            (x - w / 2, y - h / 2, z),
            (x + w / 2, y - h / 2, z),
            (x + w / 2, y + h / 2, z),
            (x - w / 2, y + h / 2, z),
        ],
        [(0, 1, 2, 3)],
        color,
    )


def album(x, y, z, w, h, issue, flat=False):
    # Start at the foot of the cover, facing the viewer on +Z.
    prints[len(faces)] = issue
    if flat:
        add(
            [
                (x - w / 2, y, z + h / 2),
                (x + w / 2, y, z + h / 2),
                (x + w / 2, y, z - h / 2),
                (x - w / 2, y, z - h / 2),
            ],
            [(0, 1, 2, 3)],
            "ffffff",
        )
    else:
        panel(x, y + h / 2, z, w, h, "ffffff")


def bind_covers():
    # Keep one draw for ink, pages, shelves and floor. Only the printed
    # polygons within the single room mesh use the illustration sheet.
    mesh = bpy.data.objects["Besloten_Room"].data
    uv = mesh.uv_layers.new(name="Issues", do_init=False)
    for index, issue in prints.items():
        x, y = issue % 8 * 128, issue // 8 * 176
        for loop, (u, v) in zip(mesh.polygons[index].loop_indices, [(2, 174), (126, 174), (126, 2), (2, 2)]):
            uv.data[loop].uv = ((x + u) / 1024, 1 - (y + v) / 704)


def stack(x, y, z, w=0.235):
    h = rng.uniform(0.034, 0.194)
    start = len(vertices)
    box(0, h / 2, 0, w, h, w * 1.35, rng.choice(["e3d3b8", "caba9b", "efe1c5"]))
    for j in range(1, 4):
        panel(0, h * j / 4, w * 0.675 + 0.001, w, 0.005, rng.choice(spines))
    album(0, h + 0.001, 0, w, w * 1.35, rng.randrange(32), True)
    move(start, x, y, z, rng.uniform(-0.049, 0.049))


def racks(x, z, count, angle, display=False, timber=False):
    start = len(vertices)
    finish = oak if timber else charcoal
    width = count * 1.04
    box(0, 1.274, -0.094, width, 2.548, 0.134, ink)
    for i in range(count + 1):
        box(-width / 2 + i * 1.04, 1.274, 0, 0.031, 2.548, 0.364, finish)
    for j in range(7):
        y = 0.11 + j * 0.388
        box(0, y - 0.019, 0, width, 0.038, 0.38, finish)
        if j == 6:
            continue
        for i in range(count):
            a = -width / 2 + i * 1.04 + 0.02
            if display:
                albums = rng.sample(range(32), 4)
                for k in range(4):
                    u = a + 0.13 + 0.248 * k
                    box(u, y + 0.162, 0.083, 0.231, 0.324, 0.138, rng.choice(spines))
                    album(u, y, 0.153, 0.231, 0.324, albums[k])
                box(a + 0.5, y + 0.021, 0.173, 1, 0.028, 0.018, finish)
                continue
            # Slightly different heights, gaps and lengths of gold type.
            end = a + 0.996
            tilt = rng.choice([0, 0, 0.09, -0.07, 0.047])
            a += max(0, -tilt)
            end -= max(0, tilt)
            while a < end - 0.046:
                w = min(end - a, rng.uniform(0.023, 0.071))
                h = rng.uniform(0.226, 0.361)
                f = rng.uniform(0.121, 0.182)
                first = len(vertices)
                spine = rng.choice(spines)
                panel(a + w / 2, y + h / 2, f, w - 0.002, h, spine)
                # The pages and one cover are visible from oblique views.
                add(
                    [(a, y + h, f), (a + w, y + h, f), (a + w, y + h, 0.005), (a, y + h, 0.005)],
                    [(0, 1, 2, 3)],
                    "cabaab",
                )
                add([(a, y, f), (a, y + h, f), (a, y + h, 0.012), (a, y, 0.012)], [(0, 1, 2, 3)], spine)
                panel(
                    a + w / 2,
                    y + h * 0.63,
                    f + 0.001,
                    w * 0.28,
                    h * rng.uniform(0.22, 0.58),
                    rng.choice([cream, ink]),
                )
                if w > 0.049:
                    panel(a + w / 2, y + 0.036, f + 0.001, w * 0.65, 0.015, cream)
                if tilt:
                    for k in range(first, len(vertices)):
                        u, v, t = vertices[k]
                        vertices[k] = (u + tilt * (t - y) / 0.361, v, t)
                a += w
    if display:
        box(0, 0.307, 0.323, width, 0.614, 0.405, ink)
        box(0, 0.619, 0.323, width, 0.023, 0.446, charcoal)
        for i in range(4 * count):
            stack(-width / 2 + 0.13 + i * 0.26, 0.632, 0.339)
    move(start, x, 0, z, angle)


def tables():
    for z in plan["islands"]:
        w, d = plan["width"], plan["length"]
        box(0, 0.37, z, w - 0.16, 0.72, d - 0.14, ink)
        box(0, 0.741, z, w, 0.072, d, charcoal)
        for side in (-1, 1):
            box(side * (w / 2 - 0.052), 0.387, z, 0.072, 0.58, d - 0.16, "423c3a")
            for j in range(6):
                for i in range(2):
                    start = len(vertices)
                    stack(0, 0, 0, 0.248)
                    move(start, side * (0.206 + i * 0.352), 0.778, z - 0.675 + 0.27 * j, side * pi / 2)
        for j in range(3):
            y = 2.022
            depth = z + 0.5 * (j - 1)
            rod((0, y, depth), (0, 2.89, depth), 0.009, ink)
            turned(0, y, depth, [(0, 0.236), (0.157, 0.141), (0.18, 0.054), (0.252, 0.05)], charcoal, 18)
            lights.append((0, y, depth, 0.232))


def sales():
    z = plan["checkout"]
    box(-1.04, 0.488, z, 2.48, 0.976, 0.802, oak)
    box(-1.04, 0.993, z, 2.56, 0.061, 0.864, "e0b676")
    box(-1.04, 0.874, z + 0.407, 2.44, 0.04, 0.02, ink)
    for i in range(13):
        lights.append((-2.21 + i * 0.194, 0.864, z + 0.423, 0.023))
    for j in range(4):
        stack(-1.936 + j * 0.297, 1.025, z + 0.058)
    # Till, display arm and card reader.
    box(-0.4, 1.049, z, 0.38, 0.05, 0.242, charcoal)
    box(-0.4, 1.225, z, 0.054, 0.38, 0.044, ink)
    box(-0.4, 1.373, z, 0.552, 0.315, 0.07, ink)
    box(-0.4, 1.378, z + 0.037, 0.482, 0.253, 0.012, "344756")
    box(0.038, 1.072, z + 0.167, 0.131, 0.096, 0.213, ink)
    for i in range(3):
        for j in range(4):
            box(i * 0.033 + 0.005, 1.123, z + 0.12 + j * 0.038, 0.025, 0.009, 0.027, cream)
    x, z = plan["stool"]
    turned(x, 0, z, [(0, 0.201), (0.062, 0.196), (0.204, 0.151), (0.22, 0.18)], red, 18)
    for y, r in [(0.01, 0.206), (0.215, 0.151), (0.398, 0.128)]:
        turned(x, y, z, [(0, r), (0.016, r)], ink, 18)
    for i in range(3):
        a = i * 2 * pi / 3
        rod(
            (x + 0.16 * sin(a), 0.21, z + 0.16 * cos(a)),
            (x + 0.112 * sin(a), 0.39, z + 0.112 * cos(a)),
            0.031,
            red,
        )
    turned(x, 0.356, z, [(0, 0.141), (0.042, 0.14)], red, 18)


def shell():
    w, depth = plan["halfWidth"], plan["depth"]
    box(0, -0.159, (0.565 - depth) / 2, 2 * w + 0.044, 0.318, depth + 0.565, "a79c8e")
    box(0, 2.95, (0.565 - depth) / 2, 2 * w + 0.066, 0.106, depth + 0.565, "b5afa3")
    box(0, 1.45, -depth, 2 * w + 0.086, 2.916, 0.144, charcoal)
    for side in (-1, 1):
        box((w + 0.027) * side, 1.43, (0.526 - depth) / 2, 0.066, 2.914, depth + 0.526, "9e7957")
        box(1.59 * side, 2.813, -4.91, 0.127, 0.153, 9.822, zinc)
        for j in range(6):
            z = -0.91 - j * 1.59
            x = side * 1.59
            rod((x, 2.774, z), (x + side * 0.23, 2.657, z), 0.012, ink)
            turned(x + side * 0.23, 2.546, z, [(0, 0.071), (0.157, 0.054)], charcoal, 9)
            lights.append((x + side * 0.23, 2.546, z, 0.069))
    for j in range(5):
        box(0, 2.84, -0.39 - j * 2.045, 2 * w, 0.146, 0.16, "736861")
    racks(-2.741, -3.137, 5, pi / 2, True)
    racks(-2.741, -7.873, 4, pi / 2)
    racks(2.741, -2.593, 3, -pi / 2, False, True)
    racks(2.741, -6.793, 5, -pi / 2, True)
    racks(-0.133, -9.945, 5, 0)


def entrance():
    # The window has two stepped rows. Leave the top half transparent.
    box(-0.502, 0.206, 0.269, 2.956, 0.412, 0.46, "524e49")
    for row in range(2):
        z, y = 0.408 - row * 0.208, 0.446 + row * 0.338
        box(-0.502, y - 0.017, z - 0.071, 2.962, 0.036, 0.201, charcoal)
        for i in range(10):
            x = -1.821 + i * 0.294
            h = rng.uniform(0.297, 0.358)
            box(x, y + h / 2, z - 0.031, 0.247, h, 0.06, rng.choice(spines))
            album(x, y, z, 0.249, h, (i * 3 + row * 7) % 32)
    # A poster beside the glass and a second one over the low passage seat.
    box(-2.484, 1.305, 0.187, 0.93, 2.608, 0.519, charcoal)
    for y, issue in [(0.265, 13), (1.39, 1)]:
        album(-2.484, y, 0.449, 0.812, 1.11, issue)
    right = plan["door"] + plan["opening"]
    box(right + 0.281, 1.41, -0.274, 0.548, 2.83, 1.436, yellow)
    x = plan["door"] - plan["opening"] + 0.042
    for z in (0.316, -0.872):
        box(x, 1.153, z, 0.072, 2.306, 0.093, yellow)
    for y in (0.108, 0.718, 2.241):
        box(x, y, -0.28, 0.082, 0.112, 1.18, yellow)
    box(x, 0.363, -0.28, 0.057, 0.586, 1.17, "ca8c19")
    rod((x + 0.125, 0.824, -0.761), (x + 0.125, 1.224, -0.761), 0.023, zinc)
    for y in (0.824, 1.224):
        box(x + 0.068, y, -0.761, 0.142, 0.028, 0.028, zinc)
    start = len(vertices)
    album(0, 1.047, 0, 0.754, 1.009, 12)
    move(start, right - 0.007, 0, -0.28, -pi / 2)
    box(right - 0.119, 0.153, -0.274, 0.235, 0.306, 1.384, "665957")
    box(right - 0.119, 0.323, -0.274, 0.237, 0.037, 1.392, "dfb856")
    box(0, 2.757, 0.122, 5.82, 0.353, 0.641, yellow)


begin()
shell()
tables()
sales()
entrance()
move(0, 0, plan["floor"], 0)
save("Besloten_Room")
bind_covers()
for x, y, z, r in lights:
    turned(x, y + plan["floor"], z, [(-0.009, r), (0, r)], "ffedbf", 12)
save("Besloten_Led")
export("Besloten")
