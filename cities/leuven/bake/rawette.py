"""Den Tempst 13 and the return along Sint-Barbarastraat.
blender -b --factory-startup --python cities/leuven/bake/rawette.py
Build in metres from the game survey point on the right-hand displays.
"""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, save, sign, turned, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right, door, depth = -12.35, 4.44, -3.955, 20.385
street = [door + n for n in (-7.111, -5.093, -3.075, 3.075, 5.093, 7.111)]
alley = [1.244 + 2.212 * n for n in range(6)]
garage = 17.937
brick, clay = "bc7957", "a36043"
iron, ink, lead = "453f3b", "252329", "555658"
pale, sand, stone = "cdc3af", "b7ae9f", "9d9b91"
dark, oak = "3d2c26", "8e5536"
cream, ivory = "fff9db", "f2e7d2"


def orient(start, side):
    if side:
        move(start, right, 0, 0, pi / 2)


def slab(a, b, base, top, z, d, col):
    box((a + b) * 0.5, (base + top) * 0.5, z, b - a, top - base, d, col)


def surround(x, w, base, top, z, r, d, col):
    for s in (-1, 1):
        box(x + s * (w - r) / 2, (base + top) / 2, z, r, top - base, d, col)
    for h in (base + r / 2, top - r / 2):
        box(x, h, z, w - 2 * r, r, d, col)


def pane(x, w, base, top, z, col):
    add([(x - w / 2, base, z), (x + w / 2, base, z), (x + w / 2, top, z), (x - w / 2, top, z)], [(0, 1, 2, 3)], col)


def railing(x, y, z, w, h, bars):
    for i in range(bars + 1):
        post = x + (i / bars - 0.5) * w
        box(post, y + h / 2, z, 0.031 if i in (0, bars) else 0.017, h, 0.023, ink)
    box(x, y + h, z, w + 0.041, 0.044, 0.061, iron)
    box(x, y + 0.051, z, w, 0.017, 0.024, ink)


# Resolve each opening separately. The short metal top rail wraps
# around both elevations at the same height as the neighbouring roof.
front = [(u, 1.191) for u in street] + [(door, 3.216)]
sides = [(u, 1.23) for u in alley] + [(14.526, 1.129), (garage, 3.195)]
walls = [(False, left, right, sorted(front)), (True, 0, depth, sides)]
piers = []
for side, a, b, openings in walls:
    start = len(vertices)
    slab(a, b, 3.074, 13.486, -0.088, 0.432, brick)
    edge = a
    for u, w in openings:
        piers.append((side, edge, u - w / 2))
        edge = u + w / 2
    piers.append((side, edge, b))
    for on_side, u, v in piers:
        if on_side != side:
            continue
        slab(u, v, 1.896, 3.147, -0.088, 0.593, brick)
        slab(u, v, 3.146, 3.564, 0.147, 0.206, brick)
    for u, w in openings:
        slab(u - w / 2, u + w / 2, 3.11, 3.557, 0.139, 0.167, brick)
    slab(a, b, 13.446, 13.547, -0.134, 0.851, clay)
    orient(start, side)
box(right + 0.094, 7.72, 0.094, 0.222, 11.603, 0.22, brick)
save("Rawette_Brick")

for side, u, v in piers:
    start = len(vertices)
    slab(u, v, -0.491, 1.922, -0.06, 0.53, "746f69")
    for i in range(5):
        h = -0.481 + 0.48 * i
        slab(u + 0.002, v - 0.002, h, h + 0.472, 0.197, 0.082, ["908882", "aaa598", "aca799", "ada99f", "b1aba0"][i])
    orient(start, side)
box(right + 0.108, 0.716, 0.119, 0.242, 2.425, 0.237, stone)
for side, a, b, openings in walls:
    start = len(vertices)
    for x, w in openings:
        # Only the display windows need stone sills.
        if x == door or x > 14:
            continue
        slab(x - w / 2, x + w / 2, -0.446, 0.089, -0.42, 1.383, stone)
        box(x, 0.087, -0.017, w + 0.053, 0.051, 0.568, pale)
        for s in (-1, 1):
            box(x + s * (w - 0.036) / 2, 1.609, -0.023, 0.036, 3.021, 0.503, stone)
        box(x, 3.082, -0.038, w, 0.055, 0.528, stone)
    orient(start, side)
save("Rawette_Plinth")

# The top floor has short openings. Beneath it are two levels of taller
# French windows. The third display on the return has a solid wall over it.
windows = []
for side, a, b, openings in walls:
    start = len(vertices)
    for row, h in enumerate([4.063, 7.272, 10.983]):
        y = 2.274 if row != 2 else 1.221
        for i, x in enumerate(alley if side else street):
            if side and i == 2:
                continue
            w = 1.04
            surround(x, w + 0.072, h - 0.027, h + y + 0.025, 0.222, 0.064, 0.209, stone)
            surround(x, w - 0.046, h, h + y, 0.183, 0.053, 0.083, iron)
            box(x, h - 0.014, 0.241, w + 0.084, 0.038, 0.226, lead)
            if row != 2:
                railing(x, h + 0.027, 0.347, w, 0.697, 9)
            windows.append((side, x, h, w - 0.122, y, "455461" if (i + row) % 3 else "505961"))
    slab(a, b, 13.483, 13.607, -0.108, 0.918, lead)
    slab(a, b, 13.552, 13.616, 0.183, 0.389, iron)
    orient(start, side)
save("Rawette_Frames")
for side, x, h, w, y, col in windows:
    start = len(vertices)
    box(x, h + y / 2, 0.168, w, y - 0.088, 0.021, col)
    orient(start, side)
box(door, 1.391, -0.157, 1.061, 2.101, 0.061, "333a3e")
save("Rawette_Glass")


# Two three-high stacks of open balconies. Each has a solid soffit
# behind the railing and dark sliding glass set against the old tile.
def plant(x, y, z, r, col):
    turned(x, y, z, [(0, r * 0.78), (r * 1.295, r), (r * 1.321, r * 1.082), (r * 1.46, r * 1.074)], col, 12)
    for i in range(26):
        angle = i * 2.399
        curve = 1.45 if i % 2 else 1.064
        u, v = curve * cos(angle), curve * sin(angle)
        h = 2.673 + 0.362 * sin(i * 0.88)
        a = (x, y + r * 1.297, z)
        b = (x + r * u * 0.61, y + r * h, z + r * v * 0.61)
        c = (x + r * u, y + r * (h - 0.458), z + r * v)
        d = (x + r * u * 1.18, y + r * (h - 1.024), z + r * v * 1.18)
        green = ["4b633e", "607c48", "76954a", "5b733e"][i % 4]
        rod(a, b, 0.021 * r, green, 5)
        for j, (p, q) in enumerate([(b, c), (c, d)]):
            edge = 0.233 * r * (1 - j * 0.4)
            middle = tuple((s + t) / 2 for s, t in zip(p, q))
            add(
                [
                    p,
                    (middle[0] + edge * v, middle[1] + 0.026, middle[2] - edge * u),
                    q,
                    (middle[0] - edge * v, middle[1] + 0.018, middle[2] + edge * u),
                ],
                [(0, 1, 2, 3)],
                green,
            )


for side, x in [(False, door), (True, garage)]:
    start = len(vertices)
    for i, h in enumerate((3.898, 7.141, 10.388)):
        w = 3.276
        box(x, h + 1.31, 0.158, w, 2.662, 0.046, "29252a")
        for s in (-1, 1):
            u = x + s * (w - 0.082) / 2
            box(u, h + 1.39, 0.309, 0.092, 2.802, 0.351, stone)
            box(x + s * 0.736, h + 1.293, 0.195, 1.365, 2.387, 0.036, "3d434a" if i != 1 else "323137")
        box(x, h + 2.756, 0.317, w, 0.126, 0.388, stone)
        box(x, h - 0.074, 0.534, w + 0.029, 0.22, 0.935, stone)
        box(x, h + 0.014, 0.961, w + 0.063, 0.047, 0.107, sand)
        railing(x, h + 0.037, 0.98, w - 0.062, 1.021, 22)
        for s in (-1, 1):
            rod((x + s * (w / 2 - 0.022), h + 1.054, 0.973), (x + s * (w / 2 - 0.022), h + 1.054, 0.393), 0.023, iron)
        if not side and not i:
            for j in range(4):
                plant(x - 1.098 + j * 0.645, h + 0.045, 0.631, 0.131, sand if j % 2 else iron)
    orient(start, side)
save("Rawette_Balconies")

# Black glass door recessed between two fern tubs. The two small notices
# and round handle are concentrated on the left half, mailbox to the right.
box(door, 1.553, -0.387, 3.258, 3.396, 0.118, "aea89e")
for s in (-1, 1):
    x = door + s * 1.559
    box(x, 1.585, -0.017, 0.102, 3.243, 0.536, stone)
    for j in range(5):
        box(door + s * 1.047, 0.236 + j * 0.507, -0.306, 0.913, 0.499, 0.094, "c6bfb1")
box(door, 2.864, -0.286, 3.104, 0.666, 0.085, "b0aaa0")
box(door, 3.119, -0.062, 3.264, 0.128, 0.641, stone)
box(door, 0.007, -0.087, 3.189, 0.093, 0.847, iron)
box(door, 1.301, -0.219, 1.176, 2.489, 0.083, ink)
for h in (0.771, 1.817):
    box(door, h, -0.115, 1.106, 0.013, 0.024, "73797b")
for i in range(3):
    box(door - 0.356, 1.187 + 0.228 * i, -0.107, 0.254, 0.198, 0.019, ivory if i != 1 else "b8d5d9")
    for j in range(3):
        box(door - 0.356, 1.133 + 0.228 * i + 0.039 * j, -0.092, 0.166, 0.008, 0.006, lead)


def handle(j):
    return (door + 0.258 + 0.167 * cos(j * pi / 14), 1.158 + 0.167 * sin(j * pi / 14), 0.006)


for i in range(28):
    rod(handle(i), handle(i + 1), 0.016, "28282a", 7)
for h in (0.992, 1.323):
    rod((door + 0.258, h, -0.137), (door + 0.258, h, 0.006), 0.018, iron)
box(door + 0.971, 1.357, -0.196, 0.362, 0.38, 0.157, lead)
box(door + 0.971, 1.414, -0.104, 0.281, 0.027, 0.063, ink)
sign("13", door + 0.971, 1.274, -0.105, 0.121, 0.064, ivory)
for s in (-1, 1):
    plant(door + s * 1.139, 0.058, 0.304, 0.244, iron)
save("Rawette_Door")

# Sint-Barbarastraat slopes down towards the dark service door and garage.
start = len(vertices)
for x, w in sides[-2:]:
    box(x, 1.438, 0.049, w, 3.469, 0.106, iron)
    for s in (-1, 1):
        box(x + s * (w - 0.057) / 2, 1.454, 0.128, 0.077, 3.419, 0.196, stone)
    box(x, 3.135, 0.103, w, 0.155, 0.243, stone)
    if x == garage:
        for i in range(7):
            box(x, -0.007 + i * 0.416, 0.113, w - 0.166, 0.411, 0.07, "46413d")
        box(x, 2.924, 0.149, 0.267, 0.048, 0.077, cream)
        oval(x, 1.284, 0.154, 0.121, 0.121, 0.019, "ad333a", 16)
        oval(x, 1.284, 0.165, 0.099, 0.099, 0.017, ivory, 16)
        rod((x - 0.08, 1.204, 0.191), (x + 0.08, 1.364, 0.191), 0.009, "ad333a", 6)
        sign("P", x, 1.284, 0.185, 0.054, 0.083, lead)
    else:
        box(x, 1.361, 0.115, w - 0.13, 2.712, 0.035, "282527")
        box(x, -0.124, 0.135, w - 0.08, 0.129, 0.294, lead)
        rod((x - 0.343, 0.782, 0.182), (x - 0.343, 1.293, 0.182), 0.021, lead)
        box(x - 0.671, 1.074, 0.243, 0.122, 0.166, 0.037, lead)
        sign("10", x - 0.671, 1.074, 0.266, 0.084, 0.043, ivory)
orient(start, True)
save("Rawette_Garage")

# Behind each transparent pane is an individual shallow display case.
# Keep the corner pair shallower so the cases never occupy the same space.
cases = []
for side, bays in [(False, street), (True, alley)]:
    start = len(vertices)
    for i, x in enumerate(bays):
        w = 1.23 if side else 1.191
        back = 0.616 if (side and i == 0) or (not side and i == 5) else 1.27
        cases.append((side, x, i, w, back))
        box(x, 1.581, -back, w + 0.043, 3.124, 0.049, "59433a")
        for s in (-1, 1):
            box(x + s * (w / 2 - 0.022), 1.534, -back / 2, 0.048, 3.16, back + 0.063, "786961")
            box(x + s * 0.398, 1.39, -back + 0.046, 0.016, 2.503, 0.07, "49372b")
        box(x, 3.096, -back / 2, w, 0.127, back, "675145")
        box(x, 0.157, -back / 2, w, 0.149, back, "755847")
        surround(x, w, 0.093, 3.054, -0.082, 0.041, 0.092, iron)
        box(x, 0.276, -0.06, w - 0.032, 0.263, 0.024, "383738")
        for j in range(3):
            box(x, 0.747 + j * 0.743, -back + 0.072, w - 0.109, 0.046, 0.138, oak)
        rod((x, 2.65, -0.316), (x, 3.08, -0.316), 0.008, iron)
        turned(x, 2.762, -0.316, [(0, 0.049), (0.082, 0.045), (0.097, 0.024)], lead, 10)
    orient(start, side)
save("Rawette_Cases")


def bag(x, y, z, tone):
    # A tapered leather bag and an arched handle.
    loft([(x, y, z, 0.189, 0.078), (x, y + 0.131, z, 0.177, 0.084), (x, y + 0.25, z, 0.13, 0.06)], tone, 10)

    def loop(j):
        return (x + 0.094 * cos(j * pi / 10), y + 0.24 + 0.126 * sin(j * pi / 10), z + 0.003)

    for i in range(10):
        rod(loop(i), loop(i + 1), 0.012, tone, 6)
    box(x, y + 0.189, z + 0.086, 0.034, 0.033, 0.014, "eac671")


def boots(x, y, z, tone):
    for s in (-1, 1):
        u = x + s * 0.091
        oval(u, y + 0.041, z + 0.024, 0.081, 0.043, 0.157, ink, 8)
        oval(u, y + 0.073, z + 0.034, 0.074, 0.061, 0.137, tone, 8)
        turned(u, y + 0.074, z - 0.017, [(0, 0.081), (0.099, 0.077), (0.191, 0.069)], tone, 8)
        turned(u, y + 0.258, z - 0.017, [(0, 0.07), (0.017, 0.072)], iron, 8)


def garment(x, y, z, tone, hem):
    # Long dress on a matte black display form. The waist seam sits
    # beneath a fitted bodice with tapered sleeves.
    turned(x, y - 0.201, z, [(0, 0.072), (0.149, 0.061), (0.196, 0.054)], ink, 10)
    loft(
        [
            (x, y - hem, z, 0.294, 0.136),
            (x, y - 0.725, z, 0.196, 0.113),
            (x, y - 0.529, z, 0.159, 0.094),
            (x, y - 0.283, z, 0.226, 0.139),
            (x, y - 0.163, z, 0.232, 0.111),
            (x, y - 0.119, z, 0.085, 0.085),
        ],
        tone,
        18,
    )
    for seam in (-1, 1):
        loft(
            [
                (x + seam * 0.341, y - 0.827, z, 0.064, 0.057),
                (x + seam * 0.279, y - 0.449, z, 0.071, 0.071),
                (x + seam * 0.225, y - 0.232, z, 0.085, 0.078),
                (x + seam * 0.204, y - 0.167, z, 0.042, 0.041),
            ],
            tone,
            10,
        )
        rod((x + seam * 0.298, y - 0.824, z + 0.048), (x + seam * 0.381, y - 0.824, z + 0.048), 0.009, dark, 5)
    loft([(x, y - 0.561, z, 0.175, 0.1), (x, y - 0.509, z, 0.169, 0.11)], "622c2d", 14)
    box(x, y - 0.526, z + 0.112, 0.035, 0.038, 0.007, "dda96e")
    for j in range(4):
        oval(x, y - 0.21 - j * 0.069, z + 0.133, 0.009, 0.009, 0.007, sand, 6)
    rod((x, 0.214, z), (x, y - hem + 0.12, z), 0.015, lead)
    box(x, 0.247, z, 0.363, 0.042, 0.241, ink)


for side, x, i, w, back in cases:
    start = len(vertices)
    z = -0.481 if back > 1 else -0.341
    if i in (0, 3, 4):
        # Vary the colours and stock between streets.
        for j, h in enumerate((0.519, 1.073, 1.732)):
            box(x, h, z, w - 0.132, 0.052, 0.364, dark)
            if j == 0 or (side and j == 2):
                for s in (-1, 1):
                    boots(x + s * 0.226, h + 0.028, z, ink if s == 1 else "66382c")
            else:
                for s in (-1, 1):
                    bag(x + s * 0.227, h + 0.028, z, ["b67441", "edcf9f", "8c423e", "847464"][(i + j + s) % 4])
    else:
        dress = ["a17045", "8b6156", "cf3641", "9e383d", "917346", "771e2b"][i]
        if side and i in (1, 2):
            dress = "d32930" if i == 2 else "ac2540"
        garment(x, 2.197, z, dress, 1.562 if i == 2 else 1.311)
    orient(start, side)
save("Rawette_Clothes")

for side, x, i, w, back in cases:
    start = len(vertices)
    oval(x, 2.59, -0.316, 0.177, 0.177, 0.177, "ffdc99", 14)
    orient(start, side)
save("Rawette_Led")
for side, x, i, w, back in cases:
    start = len(vertices)
    pane(x, w - 0.054, 0.157, 3.004, -0.027, "78959f")
    orient(start, side)
save("Rawette_Screen")

for side, x, i, w, back in cases:
    start = len(vertices)
    sign("RAWETTE", x, 0.277, -0.024, 0.848, 0.132, ivory)
    orient(start, side)
save("Rawette_Words")

for side, x in [(False, 4.118), (True, 0.301)]:
    start = len(vertices)
    for y in (3.741, 7.452):
        box(x, y, 0.315, 0.151, 0.215, 0.221, iron)
        rod((x, y, 0.246), (x, y, 1.332), 0.026, lead)
        oval(x, y, 1.353, 0.034, 0.034, 0.034, stone, 8)
    box(x, 5.584, 0.836, 0.034, 3.616, 0.892, "373036")
    for s in (-1, 1):
        glyph = len(vertices)
        for j, ch in enumerate("RAWETTE"):
            h = 7.075 - j * 0.446
            sign(ch, 0, h, 0.024, 0.476 if ch != "A" else 0.505, 0.386, ivory)
            if ch in "ERT":
                if ch == "T":
                    box(0, h - 0.19, 0.023, 0.174, 0.022, 0.004, ivory)
                else:
                    for yy in (h - 0.19, h + 0.19):
                        box(-0.201, yy, 0.023, 0.136, 0.021, 0.004, ivory)
        sign("2DEHANDS", 0, 3.982, 0.023, 0.782, 0.098, ivory)
        for y in (3.849, 7.326):
            box(0, y, 0.024, 0.877, 0.018, 0.006, sand)
        move(glyph, x, 0, 0.836, s * pi / 2)
    u = 0.683 if side else 3.864
    box(u, 2.956, 0.285, 1.071, 0.241, 0.077, "264579")
    box(u, 2.956, 0.331, 1.026, 0.211, 0.024, "385794")
    sign("Sint-Barbarastraat" if side else "Den Tempst", u, 2.956, 0.346, 0.941 if side else 0.791, 0.089, cream)
    orient(start, side)
save("Rawette_Flags")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Rawette.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
