"""Interior for the Schrijnmakersstraat shop. Run schrijnmakersstraat.py."""

import json
import struct
import zlib

import numpy as np
from math import cos, sin, pi
from pathlib import Path
from random import Random

from blender_mesh import add, box, move, oval, rod, save, sign, turned, vertices

plan = json.loads(
    (Path(__file__).resolve().parents[3] / "shared/barboek.json").read_text()
)
rng = Random(606)
wood, dark, oak, edge, iron = "593633", "2f1e20", "a1653b", "c29253", "322728"
cream, linen, brass, honey, red = "ffefd3", "eee0c7", "c99a50", "cb862f", "82382e"
jackets = [
    "ddc18d",
    "e1dacc",
    "95373c",
    "378892",
    "e39b2e",
    "353447",
    "b45030",
    "8a9351",
    "637baa",
    "d3acb0",
    "e4e6d9",
]


# The shadow under each foot and the softer pool under its table
# share a single channel, aligned with the planks and the rug.
size = 640
xgrid = plan["left"] + (np.arange(size) + 0.5) * (plan["right"] - plan["left"]) / size
zgrid = (np.arange(size)[:, None] + 0.5) * plan["back"] / size
shade = np.zeros((size, size))


def pool(x, z, w, d, power):
    r2 = ((xgrid - x) / w) ** 2 + ((zgrid - z) / d) ** 2
    np.maximum(shade, power * np.exp(-r2), out=shade)


def foot(x, z):
    pool(x, z, 0.158, 0.17, 0.48)
    pool(x, z, 0.067, 0.067, 0.94)


def floor_mask():
    for x, z, w, d in [plan["bar"], *plan["shelves"]]:
        delta = np.maximum(
            0, np.maximum(abs(xgrid - x) - w / 2, abs(zgrid - z) - d / 2)
        )
        np.maximum(shade, 0.86 * np.exp(-delta / 0.16), out=shade)

    def chunk(tag, data):
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data))
        )

    raw = b"".join(
        bytes(1) + row.tobytes() for row in np.rint(shade * 255).astype(np.uint8)
    )
    header = struct.pack(">IIBBBBB", size, size, 8, 0, 0, 0, 0)
    png = (
        bytes.fromhex("89504e470d0a1a0a")
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )
    (
        Path(__file__).resolve().parents[1] / "static/game/materials/barboek-floor.png"
    ).write_bytes(png)


def panel(x, y, z, w, h, col):
    # Narrow book spines and foil lettering are flush with the shelf face.
    add(
        [
            (x - w / 2, y - h / 2, z),
            (x + w / 2, y - h / 2, z),
            (x + w / 2, y + h / 2, z),
            (x - w / 2, y + h / 2, z),
        ],
        [(0, 1, 2, 3)],
        col,
    )


def case(x, z, w, h=2.44, angle=0):
    start = len(vertices)
    count = max(1, round(w / 0.93))
    width = w / count
    rows = round((h - 0.124) / 0.336)
    box(0, h / 2, -0.067, w, h, 0.173, dark)
    for i in range(count + 1):
        box(-w / 2 + i * width, h / 2, 0, 0.044, h, 0.346, wood)
    for j in range(rows + 1):
        y = 0.088 + j * (h - 0.117) / rows
        box(0, y, 0.018, w, 0.042, 0.355, wood)
        box(0, y + 0.013, 0.197, w, 0.009, 0.006, oak)
        if j == rows:
            continue
        for i in range(count):
            u = -w / 2 + i * width + 0.041
            stop = u + width - 0.082
            while u < stop - 0.036:
                b = min(
                    stop - u, rng.choice([0.037, 0.048, 0.052, 0.066, 0.094, 0.185])
                )
                v = rng.uniform(0.208, 0.282)
                col = rng.choice(jackets)
                panel(u + b / 2, y + 0.021 + v / 2, 0.143, b - 0.003, v, col)
                panel(
                    u + b / 2,
                    y + 0.82 * v,
                    0.144,
                    b * 0.76,
                    0.019,
                    cream if col != "e4e6d9" else red,
                )
                if b > 0.13:
                    panel(
                        u + b / 2,
                        y + 0.48 * v,
                        0.145,
                        b * 0.53,
                        0.063,
                        rng.choice(jackets),
                    )
                u += b
    move(start, x, 0, z, angle)


def table(x, z, w, d, y=0.782):
    pool(x, z, w * 0.71, d * 0.72, 0.57)
    box(x, y - 0.027, z, w, 0.054, d, wood)
    box(x, y - 0.004, z, w - 0.027, 0.011, d - 0.027, oak)
    for a in [-1, 1]:
        for b in [-1, 1]:
            foot(x + a * (w / 2 - 0.078), z + b * (d / 2 - 0.078))
            box(
                x + a * (w / 2 - 0.078),
                y / 2,
                z + b * (d / 2 - 0.078),
                0.063,
                y,
                0.063,
                dark,
            )


def coffee(x, y, z):
    turned(x, y, z, [(0, 0.084), (0.018, 0.1)], cream, 12)
    turned(x, y, z, [(0.018, 0.039), (0.04, 0.053), (0.1, 0.065)], linen, 14)
    turned(x, y, z, [(0.1, 0.059), (0.102, 0.058)], "4c2514", 14)
    turned(x, y, z, [(0.102, 0.045), (0.103, 0.042)], "cb9151", 14)
    for a in [-1, 1]:
        oval(x + a * 0.012, y + 0.104, z, 0.015, 0.001, 0.019, cream, 8)
    for t in range(6):

        def at(i):
            return (
                x + 0.052 + 0.036 * sin(pi * i / 6),
                y + 0.067 + 0.026 * cos(pi * i / 6),
                z,
            )

        rod(at(t), at(t + 1), 0.006, linen, 5)


def fresh_coffee():
    # Keep the drink, porcelain and handle in the same draw. The top of
    # the liquid sits nine millimetres below the rounded lip.
    x, level, z, radius = plan["coffee"]
    y = level - 0.091
    turned(x, y, z, [(0, 0.084), (0.008, 0.102), (0.014, 0.102), (0.018, 0.067)], cream, 32)
    turned(x, y, z, [(0.018, 0.031), (0.025, 0.034), (0.042, 0.05), (0.071, 0.063),
                     (0.096, 0.065), (0.1, 0.063), (0.1, 0.061), (0.096, radius),
                     (0.076, radius)], linen, 32)
    # Sweep one continuous tube so the outside of the bend is closed.
    handle, quads = [], []
    for i in range(21):
        a = pi * i / 20
        cx = x + 0.054 + 0.008 * cos(a) + 0.037 * sin(a)
        cy = y + 0.062 + 0.022 * cos(a)
        dx, dy = 0.037 * cos(a) - 0.008 * sin(a), -0.022 * sin(a)
        length = (dx * dx + dy * dy) ** 0.5
        for k in range(10):
            t = k * pi / 5
            r = 0.006 * cos(t) / length
            handle.append((cx - r * dy, cy + r * dx, z + 0.006 * sin(t)))
            if i:
                j, h = i * 10 + k, i * 10 + (k + 1) % 10
                quads.append((j - 10, h - 10, h, j))
    add(handle, quads, linen, len(quads))

    # Concentric rings give the travelling crest geometry at shallow
    # angles. Shared vertex normals keep the reflected lights continuous.
    points = [(x, level, z)]
    faces = []
    n = 32
    for ring in range(1, 21):
        r = radius * ring / 20
        first = len(points)
        for i in range(n):
            angle = 2 * pi * i / n
            points.append((x + r * cos(angle), level, z - r * sin(angle)))
            a, b = first + i, first + (i + 1) % n
            faces.append((0, a, b) if ring == 1 else (a - n, a, b, b - n))
    add(points, faces, "af6635", len(faces))


def island(x, z, w, d):
    table(x, z, w, d)
    cols, rows = int(w / 0.249), int(d / 0.327)
    for i in range(cols):
        for j in range(rows):
            u = x + w * ((i + 0.5) / cols - 0.5)
            v = z + d * ((j + 0.5) / rows - 0.5)
            h = 0.031 * rng.randint(1, 6)
            a = len(vertices)
            box(0, h / 2, 0, 0.205, h, 0.283, rng.choice([cream, linen, "e5cba7"]))
            col = rng.choice(jackets)
            box(0, h, 0, 0.21, 0.009, 0.294, col)
            box(-0.103, h / 2, 0, 0.008, h, 0.293, col)
            ink = dark if col in ["e4e6d9", "ddc18d", "e1dacc", "e39b2e"] else cream
            for k in range(2):
                box(
                    0,
                    h + 0.006,
                    -0.087 + 0.021 * k,
                    0.16 - 0.035 * k,
                    0.003,
                    0.012,
                    ink,
                )
            box(0, h + 0.006, 0.04, 0.123, 0.004, 0.098, rng.choice(jackets))
            move(a, u, 0.783, v, rng.uniform(-0.116, 0.116))


def chair(x, z, angle, colour):
    pool(x, z, 0.44, 0.49, 0.59)
    for i in [-0.296, 0.296]:
        for j in [-0.279, 0.279]:
            foot(
                x + cos(angle) * i + sin(angle) * j, z - sin(angle) * i + cos(angle) * j
            )
    start = len(vertices)
    for a in [-1, 1]:
        for b in [-1, 1]:
            rod(
                (a * 0.296, 0, b * 0.279), (a * 0.239, 0.422, b * 0.224), 0.029, dark, 7
            )
        box(a * 0.303, 0.485, 0, 0.103, 0.31, 0.627, colour)
    box(0, 0.333, 0, 0.612, 0.182, 0.62, wood)
    box(0, 0.461, -0.047, 0.541, 0.102, 0.626, colour)
    box(0, 0.687, 0.24, 0.658, 0.56, 0.14, colour)
    for a in [-1, 0, 1]:
        oval(0.169 * a, 0.733, 0.169, 0.022, 0.023, 0.011, wood, 6)
    move(start, x, 0, z, angle)


def lamp(x, z, y):
    rod((x, 0, z), (x, y, z), 0.014, brass, 7)
    turned(x, 0, z, [(0, 0.168), (0.02, 0.17), (0.047, 0.054)], iron, 12)
    turned(x, y, z, [(0, 0.227), (0.288, 0.141)], "be3b21", 14)
    for d in [0, 0.28]:
        turned(
            x, y + d, z, [(0, 0.232 - d * 0.29), (0.014, 0.232 - d * 0.29)], brass, 14
        )


def led(x, y, z):
    oval(x, y, z, 0.073, 0.085, 0.073, "ffdd95", 8)


def interior():
    start = len(vertices)
    # The long arch is a separate part of the existing façade.
    box(2.35, -0.061, -8.705, 13.61, 0.111, 7.435, oak)
    box(3.75, -0.061, -2.712, 10.81, 0.111, 4.78, oak)
    for row in range(56):
        z = -0.437 - row * 0.213
        left = -1.52 if z > -5.06 else -4.4
        box(
            (9.11 + left) / 2,
            -0.009,
            z,
            9.11 - left,
            0.018,
            0.21,
            rng.choice(["99633d", "b37949", "a77046", "ab734b"]),
        )
    box(2.35, 3.126, -6.27, 13.676, 0.152, 12.28, linen)
    for z in [-3.98, -8.97]:
        box(2.36, 2.964, z, 13.47, 0.224, 0.19, cream)
    box(2.34, 1.52, -12.289, 13.638, 3.06, 0.139, honey)
    for x, col in [(-4.428, red), (9.179, honey)]:
        box(x, 1.513, -8.73, 0.143, 3.08, 7.269, col)
    box(3.1, 1.52, -11.99, 4.89, 3.04, 0.061, red)
    for i, (x, z, w, d) in enumerate(plan["shelves"]):
        angle = pi / 2 if i in (0, 3) else -pi / 2 if i == 2 else 0
        case(x, z, max(w, d), 1.57 if i >= 4 else 2.45, angle)
        if i >= 4:
            case(x, z - 0.247, w, 1.57, pi)
    for spec in plan["books"]:
        island(*spec)
    # Interior plaster covers the brick party wall behind the reading lamps.
    box(9.068, 1.52, -2.682, 0.084, 3.051, 4.907, red)
    box(9.011, 0.089, -2.682, 0.041, 0.178, 4.907, wood)
    # A row of small original prints at the street piers.
    for a, b in [(-1.46, -0.37), (0.96, 2.14), (3.48, 4.75), (6.09, 7.7)]:
        u = (a + b) / 2
        box(u, 1.52, -0.349, b - a, 3.04, 0.112, honey)
        box(u, 0.091, -0.417, b - a, 0.182, 0.047, wood)
        box(u, 1.854, -0.44, 0.731, 1.037, 0.069, wood)
        box(u, 1.854, -0.48, 0.665, 0.962, 0.026, linen)
        index = int(u + 1) % 4
        field = ["873f2a", "567044", "484459", "36686d"][index]
        box(u, 1.854, -0.495, 0.557, 0.816, 0.012, field)
        oval(u - 0.118 + index * 0.081, 2.035, -0.508, 0.104, 0.104, 0.005, edge, 16)
        for i in range(7):
            h = 0.108 + 0.043 * (((i + index) ** 2 + 2 * index) % 7)
            box(u + (i - 3) * 0.07, 1.446 + h / 2, -0.516, 0.066, h, 0.008, dark)
    for u in [0.293, 2.814, 5.418]:
        box(u, 0.38, -0.364, 1.33, 0.761, 0.138, "c5823d")
        box(u, 0.769, -0.525, 1.33, 0.069, 0.564, wood)
        box(u, 2.964, -0.391, 1.329, 0.172, 0.182, cream)
        for i in range(4):
            box(u, 0.907 + i * 0.344, -0.417, 1.18, 0.047, 0.061, wood)
    # Ochre wall and black chalkboard beside the counter.
    box(7.315, 1.841, -12.163, 2.72, 1.369, 0.083, wood)
    box(7.315, 1.841, -12.109, 2.621, 1.27, 0.032, "292f2c")
    for x, label, drinks in [
        (6.70, "KOFFIE", ["Espresso", "Cappuccino", "Latte"]),
        (7.94, "THEE", ["Munt", "Jasmijn", "Earl Grey"]),
    ]:
        sign(label, x, 2.261, -12.081, 0.724, 0.129, linen)
        for k, drink in enumerate(drinks):
            sign(drink, x, 1.993 - k * 0.238, -12.08, len(drink) * 0.079, 0.115, cream)
    x, z, w, d = plan["bar"]
    box(x, 0.496, z, w, 0.99, d, dark)
    for j in range(7):
        a = x + (j - 3) * w / 7
        box(a, 0.498, z + d / 2, 0.716, 0.815, 0.027, "442729")
        for b in [-1, 1]:
            box(a + 0.32 * b, 0.502, z + 0.443, 0.018, 0.709, 0.02, wood)
    box(x, 1.015, z, w + 0.105, 0.067, d + 0.094, "795243")
    box(x, 1.053, z, w + 0.166, 0.019, d + 0.113, "b17c4a")
    box(x, 0.094, z + 0.452, w, 0.037, 0.04, brass)
    # Mirrored recesses, bottles, rows of cups and suspended stemware.
    for j in range(3):
        box(1.11 + j * 1.613, 1.68, -11.848, 1.47, 2.36, 0.097, "715751")
    for j in range(4):
        y = 0.976 + j * 0.473
        box(2.8, y, -11.54, 5.057, 0.042, 0.54, wood)
        for k in range(23):
            u = 0.579 + k * 0.204
            if (j + k) % 7 == 0:
                continue
            if j == 2:
                for q in range(3):
                    turned(
                        u,
                        y + 0.023 + q * 0.079,
                        -11.446,
                        [(0, 0.062), (0.082, 0.08)],
                        cream,
                        8,
                    )
            else:
                col = rng.choice(["5f4930", "313227", "86381f", "343036", "486245"])
                turned(
                    u,
                    y + 0.023,
                    -11.46,
                    [(0, 0.064), (0.215, 0.062), (0.254, 0.024), (0.324, 0.022)],
                    col,
                    8,
                )
                turned(
                    u,
                    y + 0.085,
                    -11.46,
                    [(0, 0.065), (0.117, 0.065)],
                    rng.choice(jackets),
                    8,
                )
    rod((0.512, 2.413, -10.318), (2.484, 2.413, -10.318), 0.021, iron, 8)
    for i in range(10):
        u = 0.592 + i * 0.194
        if i in [0, 9]:
            rod((u, 2.41, -10.318), (u, 3.071, -10.318), 0.008, iron, 6)
        turned(
            u,
            2.403,
            -10.318,
            [
                (-0.237, 0.088),
                (-0.127, 0.074),
                (-0.081, 0.011),
                (-0.012, 0.011),
                (0, 0.061),
            ],
            "caab87",
            8,
        )
    # Espresso machine, pressure gauges, grinder and a small till.
    box(1.124, 1.289, -10.277, 0.859, 0.444, 0.496, "aa9c8b")
    box(1.124, 1.22, -10.015, 0.807, 0.204, 0.053, iron)
    for u in [0.922, 1.323]:
        oval(u, 1.401, -10, 0.055, 0.055, 0.021, linen, 10)
        rod((u, 1.312, -9.984), (u + 0.092, 1.308, -9.865), 0.017, iron, 6)
        coffee(u, 1.119, -9.94)
    box(1.882, 1.226, -10.24, 0.241, 0.326, 0.298, iron)
    turned(
        1.882, 1.388, -10.24, [(0, 0.065), (0.174, 0.132), (0.18, 0.132)], "503224", 10
    )
    box(3.67, 1.096, -10.163, 0.321, 0.072, 0.297, iron)
    box(3.67, 1.24, -10.21, 0.34, 0.23, 0.041, iron)
    sign("KOFFIE", 3.67, 1.237, -10.186, 0.235, 0.047, cream)
    for k in range(7):
        box(4.29 + 0.137 * k, 1.223, -10.176, 0.126, 0.319, 0.189, jackets[k])
    # Reading lounge with a patterned rug and the three lights in a row.
    for i, (x, z, w, d) in enumerate(plan["tables"]):
        if not i:
            for j, col in enumerate(
                [dark, "8c3433", edge, "6d2123", "ac684c", "773433"]
            ):
                box(
                    x,
                    0.003 + j * 0.002,
                    z,
                    3.068 - j * 0.092,
                    0.003,
                    2.945 - j * 0.092,
                    col,
                )
            table(x, z, w, 1.013)
            for s in [-1, 1]:
                for j in [-1, 1]:
                    chair(x + j * 0.574, z + s * 0.855, 0 if s == 1 else pi, "594347")
            for j in [-1, 1]:
                coffee(x + j * 0.522, 0.787, z - 0.221 * j)
                box(
                    x + j * 0.462,
                    0.793,
                    z + 0.182 * j,
                    0.272,
                    0.024,
                    0.281,
                    jackets[3 + j],
                    0.015,
                )
        else:
            turned(
                x,
                0,
                z,
                [
                    (0, 0.243),
                    (0.04, 0.211),
                    (0.056, 0.037),
                    (0.606, 0.036),
                    (0.612, 0.31),
                    (0.657, 0.31),
                ],
                wood,
                16,
            )
            coffee(x, 0.66, z)
    for i, (x, z, w, d) in enumerate(plan["chairs"]):
        chair(x, z, [-0.74, 0.69, -0.07][i], ["bb8736", "7a843e", "a84332"][i])
    lamp(2.839, -1.075, 1.413)
    lamp(8.421, -1.185, 1.58)
    for i in [-1, 0, 1]:
        x = 4.92 + i * 0.769
        rod((x, 3.061, -2.14), (x, 2.195, -2.14), 0.012, iron, 6)
        turned(x, 2.172, -2.14, [(0, 0.19), (0.107, 0.141), (0.182, 0.049)], cream, 12)
    # Fan open the book at the middle of the reading table.
    for side in (-1, 1):
        for j in range(5):
            box(
                4.92 + 0.094 * side,
                0.806 + 0.003 * j,
                -2.14,
                0.186,
                0.004,
                0.279,
                cream if j % 2 else "dbbd96",
                -0.13 * side,
            )
        for k in range(10):
            box(
                4.92 + 0.094 * side,
                0.823,
                -2.251 + k * 0.023,
                0.094 if k in [0, 5] else 0.144,
                0.002,
                0.005,
                wood,
                -0.13 * side,
            )
    # A scrolled chandelier over the front book table.
    rod((2.67, 3.06, -7.41), (2.67, 2.191, -7.41), 0.02, iron, 7)
    for i in range(7):
        a = i * pi * 2 / 7
        last = (2.67, 2.255, -7.41)
        for k in range(1, 9):
            b = k * pi / 8
            r = 0.483 * k / 8
            at = (
                2.67 + cos(a) * r,
                2.255 - 0.182 * sin(b) + 0.03 * k / 8,
                -7.41 + sin(a) * r,
            )
            rod(last, at, 0.013, iron, 6)
            last = at
    # Printed bands on the bags by the till.
    for i in range(7):
        box(4.29 + 0.137 * i, 1.225, -10.078, 0.092, 0.121, 0.011, linen)
        for d in (-1, 0, 1):
            box(4.29 + 0.137 * i, 1.225 + 0.021 * d, -10.07, 0.067, 0.006, 0.003, dark)
    floor_mask()
    move(start, 0, plan["floor"], 0)
    save("Barboek_Room")
    for i in range(7):
        a = i * pi * 2 / 7
        led(2.67 + cos(a) * 0.483, 2.372, -7.41 + sin(a) * 0.483)
    for x in [4.151, 4.92, 5.689]:
        led(x, 2.18, -2.14)
    for x in [-2.95, 0.25, 5.25, 7.48]:
        for z in [-6.19, -9.67]:
            box(x, 3.054, z, 0.205, 0.06, 0.215, "ffdf99")
    save("Barboek_Led")
    fresh_coffee()
    save("Barboek_Order")
