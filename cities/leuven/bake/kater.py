"""De Blauwe Kater, corner of Mechelsestraat and Craenendonck."""

import sys
import json
from pathlib import Path
from math import sin, cos, pi
from random import Random

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices
from shop_elevation import begin, export

p = json.loads((here.parents[2] / "shared/kater.json").read_text())
w = p["halfWidth"]
bar = p["counter"]
post = p["post"]
lamp = []
rng = Random(5137)
black, iron, lead, sky = "211d22", "37333c", "817675", "465163"
nut, grain, oak, wood = "432e24", "69442f", "b06a31", "563726"
stone, lime, bone, white = "bbb0a0", "e6decf", "eee1c5", "fff3dc"
blue, amber, brass, scarlet = "254577", "ffbd64", "be8644", "ae3923"
sage = "8b9b7c"


def finish(mesh):
    move(0, 0, p["floor"], 0)
    save("Kater_" + mesh)


def ironwork(x, y, z, width, height, count):
    # Slender rails with paired returning curls between the uprights.
    for t in (0, 0.5, 1):
        box(x, y + t * height, z, width + 0.039, 0.034 if t < 1 else 0.056, 0.068, black)
    for i in range(count + 1):
        at = x + width * (i / count - 0.5)
        box(at, y + height / 2, z, 0.028, height, 0.031, black)
        if i == count:
            continue
        for direction in (-1, 1):
            a = at + width * 0.5 / count
            h = y + height * 0.5 + direction * 0.229

            def scroll(t):
                return (a + 0.105 * sin(t), h + 0.164 * cos(t), z)

            for k in range(8):
                rod(scroll(k * pi / 4), scroll((k + 1) * pi / 4), 0.011, iron, 4)


def balcony(x, y):
    # Recessed French windows, keys, outer brackets and balcony returns.
    box(x, y + 1.371, 0.188, 1.725, 2.793, 0.183, stone)
    box(x, y + 1.329, 0.287, 1.455, 2.667, 0.066, sky)
    for i in range(5):
        box(x + (i - 2) * 0.357, y + 1.343, 0.334, 0.036 if i % 2 else 0.081, 2.681, 0.081, white)
    for h in (0.077, 1.041, 2.028, 2.607):
        box(x, y + h, 0.352, 1.5, 0.072, 0.076, lime)
    for side in (-1, 1):
        box(x + side * 0.841, y + 1.392, 0.285, 0.134, 2.838, 0.233, bone)
        box(x + side * 0.787, y - 0.241, 0.432, 0.195, 0.499, 0.493, stone)
        box(x + side * 0.787, y - 0.432, 0.423, 0.244, 0.102, 0.437, bone)
        for t in range(5):
            box(x + side * 1.116, y + 0.494, 0.325 + t * 0.135, 0.031, 0.871, 0.032, iron)
        box(x + side * 1.116, y + 0.926, 0.638, 0.064, 0.05, 0.677, black)
    box(x, y - 0.025, 0.612, 2.419, 0.121, 1.082, stone)
    box(x, y - 0.094, 0.585, 2.461, 0.047, 1.11, bone)
    for j in range(3):
        box(
            x,
            y + 2.661 + j * 0.058,
            0.307,
            1.861 + j * 0.097,
            0.061,
            0.274 + j * 0.077,
            lime if j % 2 == 0 else stone,
        )
    box(x, y + 2.743, 0.49, 0.221, 0.329, 0.177, bone)
    ironwork(x, y + 0.051, 1.015, 2.214, 0.876, 8)


def street():
    # Keep the roof of the street tile and cover its standard windows
    # with two bays and two storeys above the broad black awning.
    box(0, 9.066, 0.136, 9.864, 10.695, 0.157, lime)
    for x in (-4.642, 0, 4.642):
        box(x, 8.871, 0.228, 0.221, 10.051, 0.105, "d9d0be")
    for y, h in ((3.926, 0.113), (4.161, 0.151), (12.833, 0.092), (13.806, 0.331), (14.131, 0.164)):
        box(0, y, 0.291, 9.901, h, 0.353, stone if h > 0.121 else bone)
    for i in range(49):
        box((i - 24) * 0.194, 13.591, 0.324, 0.09, 0.158, 0.147, bone)
    for s in (-1, 1):
        balcony(s * 2.351, 4.513)
        balcony(s * 2.351, 8.832)
    sign("Blauwe", -0.337, 7.127, 0.334, 1.137, 0.278, black)
    sign("Kater", 0.202, 6.639, 0.344, 1.383, 0.392, black)
    # A seated blue cat on an ochre shield.
    oval(0, 5.651, 0.363, 0.411, 0.557, 0.068, "c79236", 13)
    oval(0.047, 5.546, 0.429, 0.169, 0.259, 0.038, blue)
    oval(-0.034, 5.804, 0.441, 0.151, 0.137, 0.036, blue)
    for j in (-1, 1):
        a = -0.034 + 0.093 * j
        add(
            [(a - 0.074, 5.876, 0.452), (a + 0.069, 5.872, 0.452), (a + 0.033 * j, 6.027, 0.452)],
            [(0, 1, 2)],
            blue,
        )
        oval(-0.034 + j * 0.059, 5.843, 0.477, 0.02, 0.018, 0.009, amber, 5)
    for i in range(9):

        def tail(t):
            return 0.214 * cos(t), 5.554 + 0.221 * sin(t), 0.447

        rod(tail(3.018 + i * 0.291), tail(3.309 + i * 0.291), 0.038, blue, 5)
    for k in (-1, 1):
        sign("STELLA" if k < 0 else "ARTOIS", k * 2.351, 3.682, 0.244, 2.187, 0.317, "9c753b")
        box(k * 2.742, 0.281, 0.027, 4.11, 1.028, 0.24, "a79c8c")
        box(k * 2.742, 0.812, 0.059, 4.12, 0.091, 0.395, stone)
        box(k * 2.743, 3.005, 0.014, 4.123, 0.915, 0.291, lime)
        for x in (0.787, 2.771, 4.719):
            box(x * k, 1.644, 0.034, 0.127, 2.083, 0.154, nut)
        for y in (0.882, 2.221, 2.546):
            box(k * 2.751, y, 0.052, 4.037, 0.083, 0.167, wood)
        for x in (0.856, 4.764):
            box(k * x, 1.782, 0.118, 0.307, 3.804, 0.396, lime)
        box(k * 0.681, 1.278, 0.058, 0.099, 2.623, 0.187, nut)
    box(0, 3.52, 0.04, 9.808, 0.682, 0.283, lime)
    box(0, 2.863, 0.047, 1.413, 0.655, 0.302, grain)
    box(0, -0.116, 0.061, 1.43, 0.231, 0.496, lead)
    box(0, -0.014, 0.29, 1.396, 0.028, 0.049, stone)
    sign("51", 0.864, 1.811, 0.324, 0.187, 0.134, black)
    add(
        [(-4.913, 3.392, 0.198), (4.913, 3.392, 0.198), (4.963, 2.624, 1.946), (-4.963, 2.624, 1.946)],
        [(0, 1, 2, 3)],
        black,
    )
    box(0, 2.546, 1.936, 9.927, 0.186, 0.047, "171821")
    sign("DE BLAUWE KATER", 0, 2.55, 1.965, 2.013, 0.11, white)
    for u in (-4.725, -0.797, 0.797, 4.725):
        rod((u, 3.296, 0.277), (u, 2.582, 1.898), 0.032, iron, 6)
    finish("Front")
    for k in (-1, 1):
        box(k * 2.741, 1.702, 0.037, 3.641, 1.689, 0.015, "b9c9b9")
    finish("ShopGlass")


def panel():
    box(0, -0.106, -5.511, 9.685, 0.212, 11.221, "624630")
    box(0, 5.779, -5.518, 9.629, 0.222, 11.076, "ceb99a")
    box(0, 2.833, -10.984, 9.692, 5.711, 0.197, "ddd0bb")
    box(0, 4.704, -0.102, 9.632, 2.071, 0.171, "bea887")
    for s in (-1, 1):
        box(w * s, 2.823, -5.469, 0.176, 5.682, 11.026, "dac4a9")
        box((w - 0.129) * s, 0.535, -5.442, 0.101, 1.083, 10.741, sage)
        box((w - 0.218) * s, 1.089, -5.44, 0.197, 0.082, 10.85, wood)
        box((w - 0.142) * s, 0.087, -5.44, 0.121, 0.156, 10.852, nut)
        for z in p["beams"]:
            x = s * post
            box(x, 1.636, z, 0.204, 3.272, 0.221, wood)
            box(x, 0.148, z, 0.245, 0.313, 0.263, nut)
            rod((x, 2.393, z), (x + s * 0.78, 3.051, z), 0.077, grain, 6)
            rod((x, 2.389, z), (x - s * 0.677, 3.011, z), 0.071, nut, 6)
    for z in p["beams"]:
        box(0, 3.189, z, 9.631, 0.214, 0.221, nut)
    for i in range(13):
        box(0, 5.602, -0.526 - i * 0.836, 9.616, 0.213, 0.157, grain)
    for s in (-1, 1):
        box(s * 2.788, 5.49, -5.426, 0.189, 0.204, 10.837, nut)
    # The snug under the gallery looks back towards the street.
    box(0, 3.388, -9.984, 9.683, 0.187, 2.129, oak)
    box(0, 3.258, -8.937, 9.724, 0.294, 0.215, wood)
    for k in (-1, 1):
        box(k * 3.387, 3.386, -6.979, 2.556, 0.191, 4.257, grain)
        box(k * 2.064, 3.212, -6.969, 0.151, 0.22, 4.259, nut)
        i = len(vertices)
        ironwork(0, 3.501, 0, 4.091, 0.926, 13)
        move(i, 2.09 * k, 0, -6.901, pi / 2)
        ironwork(3.393 * k, 3.499, -4.841, 2.531, 0.927, 8)
    ironwork(0, 3.5, -8.877, 4.187, 0.926, 13)
    for side in (-1, 1):
        box(side * 1.704, 1.484, -9.073, 0.161, 3.082, 0.222, wood)
        # Curved timber knees in the opening beneath the balcony.
        for j in range(11):
            a = j * pi / 22
            b = (j + 1) * pi / 22

            def pos(t):
                return side * (0.692 + 0.989 * cos(t)), 1.794 + 1.288 * sin(t), -9.044

            rod(pos(a), pos(b), 0.105, grain, 6)
    for i in range(3):
        box(-0.71 + i * 0.617, 1.24, -10.756, 0.552, 1.815, 0.068, "814527")
        box(-0.71 + i * 0.617, 1.24, -10.699, 0.481, 1.694, 0.055, "486484")
        for dy in (-0.591, 0, 0.591):
            box(-0.71 + i * 0.617, 1.241 + dy, -10.649, 0.523, 0.048, 0.062, nut)
    for i in range(9):
        box(-2.024 + i * 0.477, 3.724, -10.628, 0.452, 0.414, 0.117, wood)
    for u in (-1, 1):
        box(u * 1.305, 3.823, -9.851, 0.117, 0.702, 0.524, nut)
        box(u * 1.305, 3.928, -9.783, 0.529, 0.081, 0.529, grain)
    # Side lamps and the centre chandelier.
    for z in (-1.382, -4.081, -7.111):
        rod((0, 5.688, z), (0, 3.474, z), 0.017, iron)
        turned(0, 3.424, z, [(0, 0.2), (0.091, 0.193), (0.126, 0.053)], "90633a", 10)
        lamp.append((0, 3.412, z, 0.129))
    z = -7.122
    turned(0, 3.603, z, [(0, 0.089), (0.13, 0.21), (0.373, 0.092), (0.87, 0.026)], brass, 10)
    for i in range(8):
        x = 0.602 * sin(i * pi / 4)
        d = 0.602 * cos(i * pi / 4)
        rod((0, 3.793, z), (x, 3.729, z + d), 0.022, brass)
        turned(x, 3.711, z + d, [(0, 0.037), (0.098, 0.079), (0.128, 0.041)], brass, 7)
        lamp.append((x, 3.929, z + d, 0.047))
        for j in range(3):
            t = (j + 1) * 0.233
            oval(x * t, 3.779 - 0.223 * sin(pi * t), z + d * t, 0.025, 0.071, 0.025, "f4bb78", 5)


def poster(x, y, z, i, yaw=0):
    k = len(vertices)
    a = [blue, "e3c181", scarlet, "2c6555", "75442a", black][i % 6]
    c = [bone, black, bone, "f3bd55", bone, "f49147"][i % 6]
    title = ["SWING", "JAZZ", "BLUES", "TRIO", "SOUL", "JAM"][i % 6]
    box(0, 0, 0, 0.631, 0.941, 0.024, a)
    sign(title, 0, 0.298, 0.021, 0.517, 0.139, c)
    if i % 3 == 0:
        for j in range(7):
            box(-0.184 + j * 0.061, -0.036, 0.022, 0.054, 0.341, 0.015, c)
            if j not in (2, 6):
                box(-0.153 + j * 0.061, 0.029, 0.036, 0.03, 0.212, 0.015, a)
    elif i % 3 == 1:
        oval(0, -0.041, 0.019, 0.214, 0.214, 0.012, c, 13)
        oval(0, -0.041, 0.033, 0.081, 0.081, 0.011, a, 12)
        oval(0, -0.041, 0.051, 0.023, 0.023, 0.011, c, 7)
        rod((0.238, 0.17, 0.052), (0.103, -0.113, 0.052), 0.009, a, 5)
    else:
        for j in (-1, 1):
            note_x = 0.134 * j
            oval(note_x - 0.048, -0.159 + j * 0.035, 0.021, 0.065, 0.044, 0.014, c, 8)
            box(note_x, -0.022 + j * 0.035, 0.023, 0.024, 0.274, 0.021, c)
        box(0, 0.079, 0.023, 0.281, 0.054, 0.022, c, 0.25)
    for j in range(3):
        box(0, -0.318 - 0.049 * j, 0.021, 0.424 - j * 0.038, 0.018, 0.009, c)
    move(k, x, y, z, yaw)


def board():
    k = len(vertices)
    box(0, 0, 0, 1.582, 1.398, 0.064, grain)
    box(0, 0, 0.037, 1.492, 1.284, 0.033, black)
    sign("LIVE", -0.18, 0.418, 0.061, 0.581, 0.146, bone)
    for i in range(6):
        box(-0.36, 0.205 - i * 0.128, 0.061, 0.404, 0.021, 0.008, bone)
        box(0.278, 0.205 - i * 0.128, 0.061, 0.579, 0.014, 0.008, amber)
    move(k, 4.651, 1.981, -4.176, -pi / 2)
    for s in (-1, 1):
        for i, z in enumerate((-1.661, -2.36, -5.61, -6.329, -7.069)):
            poster(s * 4.667, 1.896 + rng.random() * 0.242, z, i + int(s + 1), -s * pi / 2)
        for i in range(4):
            poster(s * 4.671, 4.668, -5.493 - i * 0.741, i + int(s + 2), -s * pi / 2)
    for i in range(7):
        poster(-2.111 + i * 0.711, 4.83, -10.797, i)


def chair(x, z, a):
    k = len(vertices)
    turned(0, 0.433, 0, [(0, 0.215), (0.042, 0.21)], nut, 12)
    for s in (-1, 1):
        for d in (-1, 1):
            rod((0.164 * s, 0, d * 0.151), (0.127 * s, 0.445, 0.13 * d), 0.019, wood, 5)
        rod((0.151 * s, 0.438, -0.119), (0.191 * s, 0.701, -0.192), 0.021, nut, 6)
    for r in (0.19, 0.121):
        for i in range(7):

            def arc(j):
                return (r * cos(j * pi / 7), 0.694 + 1.168 * r * sin(j * pi / 7), -0.196)

            rod(arc(i), arc(i + 1), 0.019 if r > 0.14 else 0.012, wood, 5)
    move(k, x, 0, z, a)


def table(x, z):
    turned(
        x,
        0,
        z,
        [(0, 0.286), (0.028, 0.302), (0.076, 0.097), (0.15, 0.049), (0.607, 0.049), (0.73, 0.231)],
        iron,
        9,
    )
    turned(x, 0.723, z, [(0, 0.468), (0.051, 0.468), (0.061, 0.441)], oak, 21)
    for j in (-1, 1):
        chair(x, z + j * 0.694, (pi if j > 0 else 0) + rng.uniform(-0.234, 0.234))
        a = x + rng.uniform(-0.069, 0.069)
        d = z + j * 0.224
        turned(a, 0.783, d, [(0, 0.076), (0.008, 0.075)], bone, 8)
        turned(
            a, 0.791, d, [(0, 0.051), (0.016, 0.038), (0.053, 0.017), (0.091, 0.059), (0.162, 0.053)], "b78646", 9
        )
        turned(a, 0.951, d, [(0, 0.054), (0.016, 0.053)], bone, 8)
    turned(x + 0.187, 0.783, z, [(0, 0.049), (0.087, 0.054)], scarlet, 7)
    lamp.append((x + 0.187, 0.878, z, 0.02))


def saloon():
    # Green panelling and a line of bentwood stools.
    box(-2.866, 0.547, bar - 0.233, 3.535, 1.097, 0.691, sage)
    for i in range(31):
        box(-4.537 + i * 0.112, 0.54, bar + 0.118, 0.016, 1.045, 0.013, "5f725a")
    box(-2.862, 1.103, bar - 0.183, 3.623, 0.099, 0.882, wood)
    box(-2.872, 1.137, bar + 0.268, 3.642, 0.057, 0.032, oak)
    box(-2.871, 1.602, bar - 2.117, 3.601, 3.207, 0.128, "46322a")
    for j in range(4):
        h = 0.951 + j * 0.382
        box(-2.887, h, bar - 1.942, 3.362, 0.045, 0.346, wood)
        box(-2.887, h + 0.031, bar - 1.76, 3.348, 0.016, 0.028, brass)
        for i in range(19):
            x = -4.426 + i * 0.17
            z = bar - 1.86
            if (i + j * 2) % 11 == 2:
                continue
            if j < 2:
                turned(
                    x,
                    h + 0.027,
                    z,
                    [(0, 0.05), (0.166, 0.05), (0.223, 0.021), (0.298, 0.022)],
                    rng.choice([nut, "345548", "603d24"]),
                    7,
                )
                turned(x, h + 0.073, z, [(0, 0.053), (0.079, 0.052)], rng.choice([blue, scarlet, bone, amber]), 7)
            else:
                turned(x, h + 0.027, z, [(0, 0.036), (0.13, 0.046), (0.15, 0.059), (0.202, 0.063)], "99aeb0", 7)
    box(-2.885, 2.707, bar - 1.833, 3.407, 0.389, 0.137, black)
    sign("BLUES", -3.584, 2.71, bar - 1.748, 0.819, 0.137, bone)
    sign("JAZZ", -2.153, 2.71, bar - 1.748, 0.674, 0.137, amber)
    for x in (-4.541, -2.889, -1.23):
        box(x, 1.684, bar - 1.815, 0.068, 1.675, 0.146, wood)
    for i, x in enumerate(p["stools"]):
        z = bar + 0.669
        turned(x, 0.764, z, [(0, 0.164), (0.046, 0.167)], nut, 10)
        for j in range(4):
            k = len(vertices)
            rod((0.2, 0, 0), (0.116, 0.761, 0), 0.021, iron, 5)
            rod((0.164, 0.267, 0), (0, 0.267, -0.164), 0.012, brass, 5)
            move(k, x, 0, z, j * pi / 2 + 0.63)
        turned(x, 1.153, bar - 0.128, [(0, 0.054), (0.284, 0.029), (0.434, 0.034)], brass, 8)
        turned(x, 1.149, bar - 0.128, [(0, 0.068), (0.016, 0.067), (0.041, 0.045)], lead, 10)
        rod((x, 1.556, bar - 0.054), (x, 1.482, bar + 0.017), 0.018, lead, 7)
        rod((x, 1.524, bar - 0.237), (x, 1.524, bar - 0.034), 0.021, black)
        oval(x, 1.596, bar - 0.097, 0.056, 0.055, 0.041, (blue, scarlet, bone, blue)[i], 6)
        turned(
            x + 0.187,
            1.153,
            bar + 0.031,
            [(0, 0.051), (0.024, 0.043), (0.073, 0.021), (0.096, 0.048), (0.189, 0.054)],
            "879c99",
            9,
        )
        rod((x + 0.161, 1.264, bar + 0.078), (x + 0.166, 1.325, bar + 0.081), 0.004, bone, 5)
    for i in range(5):
        turned(-3.597, 1.153 + i * 0.01, bar + 0.042, [(0, 0.093), (0.011, 0.096)], bone if i % 2 else blue, 8)
    for x in (-3.453, -2.163):
        rod((x, 2.918, bar), (x, 3.462, bar), 0.013, iron)
        turned(x, 2.653, bar, [(0, 0.214), (0.123, 0.172), (0.271, 0.047)], "335a46", 10)
        lamp.append((x, 2.641, bar, 0.079))


def instruments():
    # Drum kit on a low carpeted platform beside the microphone.
    box(2.94, 0.104, -9.097, 3.508, 0.208, 2.851, grain)
    box(2.916, 0.219, -9.093, 3.468, 0.026, 2.82, "6e2326")
    for x in (1.698, 4.173):
        box(x, 0.614, -9.991, 0.542, 0.806, 0.405, black)
        for h in (0.512, 0.834):
            oval(x, h, -9.769, 0.177, 0.176, 0.045, "403c32", 10)
            oval(x, h, -9.722, 0.084, 0.085, 0.014, iron, 8)
    for x, y, z, r in [
        (2.952, 0.586, -8.238, 0.331),
        (2.445, 0.934, -8.631, 0.208),
        (3.386, 0.975, -8.537, 0.193),
    ]:
        if r > 0.25:
            rod((x, y, z - 0.341), (x, y, z), r, nut, 16)
            rod((x, y, z), (x, y, z + 0.041), r, iron, 18)
            rod((x, y, z + 0.045), (x, y, z + 0.063), r - 0.026, bone, 18)
            sign("BK", x, y, z + 0.068, 0.291, 0.163, iron)
            for s in [-1, 1]:
                rod((x + s * 0.186, y, z), (x + s * 0.289, 0.242, z + 0.079), 0.016, lead)
        else:
            rod((x, 0.23, z), (x, y, z), 0.022, lead)
            turned(x, y - 0.131, z, [(0, r), (0.217, r)], scarlet, 13)
            turned(x, y + 0.084, z, [(0, r + 0.01), (0.043, r + 0.01)], bone, 13)
    for x, z, h in [(2.081, -8.619, 1.485), (3.684, -8.315, 1.698), (3.191, -9.061, 1.546)]:
        rod((x, 0.219, z), (x, h + 0.061, z), 0.016, lead)
        turned(x, h, z, [(0, 0.259), (0.023, 0.152), (0.041, 0.062), (0.073, 0.021)], brass, 16)
        for j in range(3):
            a = 2 * pi * j / 3
            rod((x, 0.481, z), (x + 0.221 * cos(a), 0.238, z + 0.221 * sin(a)), 0.009, lead)
    rod((1.68, 0.243, -8.222), (1.68, 1.789, -8.222), 0.019, black)
    rod((1.586, 1.861, -8.222), (1.907, 1.814, -8.222), 0.037, iron)
    oval(1.557, 1.865, -8.222, 0.074, 0.061, 0.061, lead, 9)
    turned(1.68, 0.235, -8.222, [(0, 0.167), (0.041, 0.125)], black, 8)


begin()
street()
panel()
board()
table(-2.912, -1.641)
for z in p["tables"]:
    table(3.393, z)
saloon()
instruments()
finish("Room")
for x, y, z, r in lamp:
    oval(x, y, z, r, 1.233 * r, r, "ffe19d", 8)
finish("Led")
export("Kater")
