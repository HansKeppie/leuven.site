"""Baracca at Tiensestraat 34. Run from the repository root with Blender."""

import json
import sys
from math import cos, sin, pi
from pathlib import Path
from random import Random

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, turned, vertices
from shop_elevation import begin, export

plan = json.loads((here.parents[2] / "shared/baracca.json").read_text())
rng = Random(34)
wood = ["966740", "87573a", "794b32", "b58559", "a5734e"]
charcoal, walnut, oak, reed = "211c1a", "482e21", "92623c", "be9368"
brass, zinc, red, ivory = "ba803f", "b2a398", "ab2a20", "fff0cf"
olive, leather, marble, brick = "7e8053", "ad6131", "ddc7ae", "99523a"
bulbs, flames = [], []


def pendant(x, y, z, shade=False):
    rod((x, y, z), (x, 2.71, z), 0.008, charcoal, 5)
    turned(x, y, z, [(0, 0.036), (0.092, 0.036)], brass, 8)
    if shade:
        turned(x, y, z, [(-0.09, 0.119), (0.035, 0.066), (0.061, 0.037)], red)
    bulbs.append((x, y - (0.104 if shade else 0.073), z, 0.058))


def shell():
    depth = plan["depth"]
    w = plan["halfWidth"]
    box(0, -0.164, (0.5 - depth) / 2, 2 * w + 0.14, 0.31, depth + 0.5, charcoal)
    # Stagger the board ends and leave the narrow dark joints open.
    for i in range(40):
        start = 0.52
        for j in range(9):
            end = max(-depth, start - (rng.uniform(0.61, 2.8) if not j else rng.uniform(2.42, 3.8)))
            box((i - 19.5) * 0.256, -0.012, (start + end) / 2, 0.253, 0.024, start - end - 0.004, rng.choice(wood[:3]))
            if end == -depth:
                break
            start = end
    box(0, 2.78, (0.52 - depth) / 2, 2 * w + 0.16, 0.16, depth + 0.52, walnut)
    box(0, 1.35, -depth - 0.026, 2 * w + 0.16, 2.72, 0.052, walnut)
    for side in (-1, 1):
        box((w + 0.033) * side, 1.34, (0.54 - depth) / 2, 0.072, 2.75, depth + 0.54, brick)
        box(w * side, 0.12, -depth / 2, 0.174, 0.24, depth, walnut)
    for i in range(41):
        box((i - 20) * 0.243, 1.37, -depth + 0.061, 0.234, 2.67, 0.089, rng.choice(wood))
    # Inside face of the pulled-open door and its tall brass grip.
    x = plan["door"] - plan["opening"] + 0.037
    for z in (0.407, -0.674):
        box(x, 1.14, z, 0.067, 2.28, 0.086, walnut)
    for y in (0.12, 0.69, 2.22):
        box(x, y, -0.118, 0.077, 0.107, 1.06, walnut)
    box(x, 0.37, -0.118, 0.055, 0.52, 1.02, oak)
    for y in (0.788, 1.201):
        box(x + 0.072, y, -0.58, 0.145, 0.024, 0.028, brass)
    box(x + 0.144, 0.99, -0.58, 0.028, 0.44, 0.028, brass)
    box(0, 2.54, 0.334, 10.2, 0.44, 0.32, walnut)


def stool(x, z, angle):
    start = len(vertices)
    turned(
        0,
        0,
        0,
        [(0, 0.231), (0.032, plan["stoolRadius"]), (0.069, 0.084), (0.118, 0.038), (0.64, 0.036), (0.684, 0.184)],
        charcoal,
        12,
    )
    box(0, 0.718, 0, 0.433, 0.115, 0.399, olive)
    for s in (-1, 1):
        rod((0, 0.28, 0), (0.16 * s, 0.28, -0.235), 0.015, zinc)
        box(s * 0.19, 0.843, 0.115, 0.045, 0.235, 0.132, olive)
    box(0, 0.28, -0.235, 0.35, 0.028, 0.028, zinc)
    box(0, 0.921, 0.202, 0.425, 0.345, 0.071, olive)
    box(0, 1.093, 0.201, 0.408, 0.011, 0.074, "a9a078")
    move(start, x, 0, z, angle)


def bottle(x, y, z, large=False):
    r = 0.04 if large else 0.028
    h = rng.uniform(0.259, 0.314) if large else rng.uniform(0.147, 0.186)
    turned(
        x,
        y,
        z,
        [(0, r), (h * 0.62, r), (h * 0.77, r * 0.417), (h, r * 0.417)],
        rng.choice(["383622", "414b28", "733321", "424f5a"]),
        7,
    )
    turned(x, y + h * 0.18, z, [(0, r + 0.002), (h * 0.292, r + 0.002)], rng.choice([ivory, red, reed]), 7)


def place(x, y, z):
    turned(x, y, z, [(0, 0.097), (0.019, 0.133), (0.025, 0.128), (0.018, 0.086)], ivory, 12)
    box(x + 0.014, y + 0.027, z, 0.115, 0.012, 0.177, "7b6754")
    for d in (-0.033, 0.017):
        box(x + d, y + 0.036, z, 0.012, 0.008, 0.164, zinc)


def dining():
    x = plan["screen"]
    # Bent timber ribs enclose the narrow aisle opposite the open kitchen.
    for i in range(36):
        z = -3.755 - i * 0.275
        box(x, 1.332, z, 0.118, 2.672, 0.082, rng.choice(wood))
        box(0.507, 2.577, z, 3.026, 0.137, 0.084, rng.choice(wood))
    for z in plan["shelves"]:
        box(x - 0.243, 1.013, z, 0.574, 0.102, 1.49, marble)
        for side in (-1, 1):
            box(x - 0.208, 0.807, z + side * 0.456, 0.423, 0.053, 0.048, charcoal)
            stool(x - plan["stoolInset"], z + side * 0.364, -pi / 2)
        pendant(x - 0.376, 1.881, z, True)
        for i in range(3):
            bottle(x - 0.16, 1.064, z + 0.083 * (i - 1))
        box(x - 0.152, 1.144, z + 0.272, 0.061, 0.16, 0.082, charcoal)
    # Reclaimed plank panels, tan leather armchairs, bench and dangling lamps.
    for i in range(47):
        z = 0.328 - i * 0.296
        box(5.039, 1.417, z, 0.124, 2.592, 0.291, rng.choice(wood + ["b5a079", "724034"]))
        if i % 4 == 2:
            box(4.945, 1.712, z, 0.078, 0.427, 0.676, walnut)
            box(4.896, 1.715, z, 0.024, 0.362, 0.613, oak)
    for z in plan["booths"]:
        box(4.675, 0.237, z, 0.614, 0.468, 2.378, oak)
        box(4.641, 0.476, z, 0.618, 0.122, 2.36, olive)
        box(4.876, 0.777, z, 0.135, 0.546, 2.36, olive)
        box(4.072, 0.767, z, 0.956, 0.081, 1.58, rng.choice(wood))
        for dz in (-0.418, 0.418):
            box(4.07, 0.356, z + dz, 0.084, 0.715, 0.084, charcoal)
            box(3.434, 0.448, z + dz, 0.484, 0.136, 0.546, leather)
            box(3.216, 0.704, z + dz, 0.097, 0.535, 0.546, leather)
            for s in (-1, 1):
                box(3.429, 0.613, z + dz + s * 0.253, 0.465, 0.258, 0.072, leather)
                for k in (-1, 1):
                    box(3.434 + k * 0.197, 0.222, z + dz + s * 0.22, 0.029, 0.444, 0.029, charcoal)
                place(4.06 + s * 0.223, 0.808, z + dz)
        for x in (4.064, 4.163):
            bottle(x, 0.808, z)
        pendant(4.037, 1.741, z - 0.237)
        pendant(4.106, 1.943, z + 0.295)


def kitchen():
    x, z = plan["counter"], plan["crossbar"]
    # Turn the stone top around the end of the bar. Leave room for
    # three seats underneath the short return.
    box(x - 0.412, 0.488, -9.121, 0.626, 0.967, 8.702, walnut)
    box(x - 0.385, 0.983, -9.19, 0.77, 0.154, 8.601, marble)
    box(-2.358, 0.473, z - 0.469, 2.657, 0.928, 0.554, oak)
    box(-2.38, 0.983, z - 0.365, 2.88, 0.154, 0.73, marble)
    for i in range(3):
        stool(-3.30 + i * 0.846, z + 0.436, 0)
    for i in range(9):
        d = -5.23 - 0.931 * i
        stool(x + 0.412, d, pi / 2)
        box(x - 0.086, 0.453, d, 0.042, 0.684, 0.862, oak)
        if i % 2:
            for j in range(3):
                bottle(x - 0.593, 1.061, d + 0.085 * j)
        else:
            place(x - 0.233, 1.061, d)
    # Steel frame over the stone counter. Cross braces catch the light.
    for i in range(9):
        d = -4.768 - i * 0.996
        pendant(x - 0.459, 1.995, d)
        for k in (-1, 1):
            box(x - 0.382 + k * 0.418, 2.411, d, 0.038, 0.608, 0.038, charcoal)
        if i < 8:
            for k in (-1, 1):
                rod((x + 0.036, 2.408 + k * 0.253, d), (x + 0.036, 2.408 - k * 0.253, d - 0.996), 0.012, walnut, 6)
    for y in (2.116, 2.657):
        box(x - 0.382, y, -8.892, 0.891, 0.057, 8.906, walnut)
        box(-2.46, y, -4.531, 2.959, 0.063, 0.821, walnut)
    for i in range(4):
        a = -3.921 + i * 0.98
        box(a, 2.361, -4.131, 0.04, 0.586, 0.046, charcoal)
        if i < 3:
            for k in (-1, 1):
                rod((a, 2.374 + k * 0.244, -4.131), (a + 0.986, 2.374 - k * 0.244, -4.131), 0.015, walnut, 6)
            pendant(a + 0.488, 1.989, -4.491)
            place(a + 0.488, 1.061, -4.411)
    # Bottles, taps and two stacks of crockery.
    for i in range(5):
        a = -3.427 + i * 0.114
        rod((a, 1.061, -4.644), (a, 1.428, -4.644), 0.023, brass)
        rod((a, 1.418, -4.644), (a, 1.389, -4.782), 0.018, brass)
        box(a, 1.492, -4.692, 0.035, 0.113, 0.041, charcoal)
    for j in range(9):
        bottle(-2.424 + j * 0.116, 1.061, -4.717, True)
    for d in (-8.05, -8.35):
        for i in range(8):
            turned(-1.505, 1.064 + i * 0.019, d, [(0, 0.077), (0.019, 0.131)], ivory, 12)
    # The red slicer stands behind the pass. Position the blade between
    # the red guard and a smaller polished hub.
    box(-1.82, 1.089, -6.266, 0.437, 0.071, 0.626, red)
    for a, r, c in [(-1.85, 0.251, red), (-1.806, 0.209, zinc), (-1.775, 0.068, red)]:
        rod((a, 1.353, -6.246), (a + 0.045, 1.353, -6.246), r, c, 24)
    box(-1.696, 1.192, -6.316, 0.219, 0.035, 0.395, zinc)
    # The oven is an interpretation of the end of the open kitchen.
    box(-4.306, 0.121, -8.404, 1.58, 0.248, 9.034, oak)
    furnace()
    box(-4.331, 0.632, -9.6, 1.28, 1.239, 7.143, zinc)
    for j in range(3):
        y = 1.264 + 0.436 * j
        box(-4.596, y, -9.506, 0.816, 0.053, 6.74, oak)
        for i in range(21):
            bottle(-4.278, y + 0.027, -6.493 - i * 0.303, True)
    for d in (-6.85, -9.36, -11.94):
        pendant(-3.539, 2.231, d)


def furnace():
    x = -4.284
    # Deep hearth with individual arch stones, a dark throat and a
    # low fire behind the oven mouth. The shelf meets the cook's peel.
    box(x, 1.37, -5.375, 1.469, 2.628, 1.24, "4b3935")
    box(x, 0.598, -4.446, 1.469, 1.197, 0.661, "534841")
    box(x, 1.207, -4.256, 1.371, 0.096, 1.348, "8f826e")
    box(x, 2.32, -4.448, 1.469, 0.759, 0.658, "765947")
    for a in range(10):
        box(x + (a - 4.5) * 0.144, 2.306, -4.11, 0.139, 0.725, 0.035, rng.choice(["6e5346", "64483c", "80614a"]))
    for s in (-1, 1):
        box(x + s * 0.638, 1.602, -4.447, 0.186, 0.74, 0.657, "875645")
        box(x + s * 0.518, 1.36, -4.425, 0.131, 0.225, 0.66, "8d4a36")
    for i in range(18):
        theta = (i + 0.5) * pi / 18
        box(
            x + 0.517 * cos(theta),
            1.473 + 0.47 * sin(theta),
            -4.41,
            0.138,
            0.087,
            0.73,
            rng.choice([brick, "904133", "773429", "b06950"]),
            theta,
        )
    for i in range(5):
        d = -4.384 - i * 0.071
        rod((x - 0.357, 1.275, d), (x + 0.338, 1.275, d - 0.034), 0.034, "392125")
    for i in range(14):
        a = x - 0.357 + i * 0.054
        d = -4.567 + rng.uniform(-0.135, 0.121)
        h = rng.uniform(0.093, 0.31)
        flames.append((a, d, h))
    # Iron handle on the front panel, a small round gauge and a
    # wood peel on the stone ledge.
    for a in (-0.43, 0.43):
        box(x + a, 0.867, -4.079, 0.054, 0.054, 0.117, charcoal)
    rod((x - 0.473, 0.866, -4.022), (x + 0.473, 0.866, -4.022), 0.025, charcoal)
    rod((x, 2.249, -4.104), (x, 2.249, -4.059), 0.114, brass, 24)
    rod((x, 2.249, -4.059), (x, 2.249, -4.046), 0.092, ivory, 24)
    rod((x, 2.249, -4.04), (x + 0.046, 2.302, -4.04), 0.008, red)
    for i in range(9):
        a = i * pi / 8
        box(x + 0.073 * cos(a), 2.249 + 0.073 * sin(a), -4.038, 0.017, 0.007, 0.008, charcoal, a)
    # All moving vertices fit within the recess above the ledge. Keep
    # the handle joint outside the dough so the pie can rotate freely.
    z = -3.82
    turned(x, 1.255, z, [(0, 0.216), (0.014, 0.216), (0.018, 0.209)], "b67840", 46)
    rod((x, 1.262, z + 0.201), (x - 0.196, 1.263, z + 0.623), 0.016, oak)
    fresh_pie(x, 1.273, z)


def fresh_pie(x, y, z):
    # Slightly uneven folded rim. Use the same wave around adjoining
    # rings to preserve the edge as it rises out of the tomato base.
    n = 72
    points = []
    faces = []
    for j, (h, r) in enumerate([(0, .155), (.009, .173), (.028, .174), (.044, .16), (.039, .15), (.02, .131)]):
        for i in range(n):
            angle = i * 2 * pi / n
            radius = r + .003 * cos(7 * angle) + .002 * sin(11 * angle)
            puff = .005 * sin(9 * angle) + .003 * cos(17 * angle)
            points.append((x + radius * cos(angle), y + h + puff * (j in (2, 3, 4)), z - radius * sin(angle)))
            if j:
                a = (j - 1) * n + i
                b = (j - 1) * n + (i + 1) % n
                faces.append((a, b, b + n, a + n))
    add(points, faces, "f3bc75", len(faces))
    turned(x, y + .019, z, [(0, .142), (.006, .142)], "b8331b", 48)
    dough = Random(82)
    for i in range(10):
        a = i * 2 * pi / 10
        r = .099 if i % 2 else .052
        cx, cz = x + r * cos(a), z + r * sin(a)
        for k in range(3):
            oval(cx + .012 * cos(a + k), y + .026, cz + .012 * sin(a + k), .027, .005, .021, ivory, 8)
        if i % 2:
            start = len(vertices)
            oval(0, 0, 0, .023, .004, .011, "418132", 8)
            rod((-.023, .003, 0), (.02, .003, 0), .0008, "849d48", 4)
            move(start, cx, y + .033, cz, a)
        else:
            oval(x + .111 * cos(a), y + .028, z + .111 * sin(a), .017, .011, .017, red, 10)
    for i in range(26):
        a = dough.uniform(0, 2 * pi)
        h = .043 + .005 * sin(9 * a) + .003 * cos(17 * a)
        size = dough.uniform(.002, .008)
        oval(x + .16 * cos(a), y + h, z - .16 * sin(a), size, .0025, size, "a16539", 6)


def pie(x, y, z):
    turned(x, y, z, [(0, 0.154), (0.016, 0.175), (0.037, 0.168), (0.044, 0.144), (0.024, 0.135)], "e5a159", 26)
    turned(x, y + 0.025, z, [(0, 0.141), (0.007, 0.141)], "bf3e21", 22)
    for i in range(9):
        a = i * 2 * pi / 9
        r = 0.103 if i % 2 else 0.072
        oval(x + r * cos(a), y + 0.034, z + r * sin(a), 0.038, 0.008, 0.026, ivory, 7)
        oval(x + 0.053 * cos(a), y + 0.043, z + 0.053 * sin(a), 0.016, 0.005, 0.009, "427631", 6)
        oval(x + 0.158 * cos(a), y + 0.042, z + 0.158 * sin(a), 0.008, 0.004, 0.012, walnut, 6)


def decoration():
    # A trail of herbs along the wall below the black light cords.
    for i in range(6):
        x, z = 4.8, -0.4 - 2.37 * i
        box(x, 2.461, z, 0.216, 0.204, 0.279, "8b4e33")
        for j in range(4):
            a = x - 0.113 + 0.05 * j
            pos = (a, 2.55, z)
            for k in range(5 + j):
                end = (a - 0.183 - 0.052 * sin(k), 2.533 - 0.092 * k, z + 0.104 * cos(j + k))
                rod(pos, end, 0.007, "3b4025", 5)
                oval(*end, 0.047, 0.061, 0.033, rng.choice(["586536", "354d32", "6c8035"]), 6)
                pos = end
    # Return corner of the bar next to the entrance.
    box(-4.937, 1.461, -1.92, 0.17, 0.086, 1.682, oak)
    for i in range(11):
        bottle(-4.897, 1.504, -1.212 - i * 0.143, True)
    # Let the kitchen read as a working pass, with utensils on a rail.
    rod((-3.963, 2.16, -7.11), (-3.963, 2.16, -11.93), 0.021, zinc, 8)
    for i in range(8):
        d = -7.371 - 0.577 * i
        r = 0.141 + 0.012 * (i % 3)
        rod((-3.963, 2.157, d), (-3.963, 1.779, d), 0.023, charcoal)
        rod((-3.97, 1.726, d), (-3.903, 1.726, d), r, "bc6b39" if i % 3 else charcoal, 16)
        rod((-3.904, 1.726, d), (-3.897, 1.726, d), r - 0.021, "715243", 16)
    pie(-1.32, 1.061, -5.424)


begin()
shell()
dining()
kitchen()
decoration()
move(0, 0, plan["floor"], 0)
save("Baracca_Room")
for x, y, z, r in bulbs:
    oval(x, y + plan["floor"], z, r * 0.76, r, r * 0.76, "ffe8bd", 8)
for x, z, h in flames:
    for size, colour, offset in [(1, "ff611c", 0), (0.63, "ffce56", 0.031)]:
        turned(
            x,
            1.305 + plan["floor"],
            z + offset,
            # Extra rings for the flame to curl above its fixed base.
            [(h * size * rise, width * size) for rise, width in (
                (0, 0.052), (0.25, 0.048), (0.47, 0.034),
                (0.65, 0.022), (0.84, 0.012), (1, 0.0015),
            )],
            colour,
            7,
        )
save("Baracca_Led")
export("Baracca")
