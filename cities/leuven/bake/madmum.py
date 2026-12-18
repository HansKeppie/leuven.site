"""Madmum, the Tiensestraat corner. Run with Blender from the repository root."""

import json
import sys
from math import atan, cos, hypot, pi, sin
from pathlib import Path
from random import Random

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, loft, move, oval, rod, save, sign, turned, vertices
from shop_elevation import begin, export, pane, valance

p = json.loads((here.parents[2] / "shared/madmum.json").read_text())
rng = Random(38)
w, depth, floor = p["halfWidth"], p["depth"], p["floor"]
angle = atan(1 / p["splay"])
side = hypot(depth, depth * p["splay"])
back = w + depth * p["splay"]
black, steel, brass, blue, teal = "221f1c", "a6adac", "c1905b", "114396", "15585c"
oak, walnut, cane, stone, ivory = "be804b", "754022", "d5a674", "aaa195", "efe1c9"
glass, pendants = [], []


def arch(x, window):
    a, b = 1.146, 0.643
    y = 2.433
    for i in range(24):
        l, r = pi * i / 24, pi * (i + 1) / 24
        ends = [(x + a * cos(t), y + b * sin(t)) for t in (l, r)]
        (l0, h0), (l1, h1) = ends
        add(
            [
                (l0, h0, 0.143),
                (l1, h1, 0.143),
                (l1, 3.713, 0.143),
                (l0, 3.713, 0.143),
                (l0, h0, -0.183),
                (l1, h1, -0.183),
                (l1, 3.713, -0.183),
                (l0, 3.713, -0.183),
            ],
            [(0, 1, 2, 3), (4, 5, 6, 7), (0, 4, 5, 1)],
            stone,
        )
        rod((l0, h0, 0.137), (l1, h1, 0.137), 0.063, black)
        rod(
            (x + (a + 0.11) * cos(l), y + (b + 0.11) * sin(l), 0.147),
            (x + (a + 0.11) * cos(r), y + (b + 0.11) * sin(r), 0.147),
            0.071,
            "cbc0a9",
        )
    box(x, y, 0.111, 2 * a, 0.105, 0.116, black)
    box(x, 3.211, 0.162, 0.225, 0.247, 0.098, stone)
    for k in (-1, 1):
        box(x + k * a, 1.31, 0.11, 0.119, 2.284, 0.132, black)
    if window:
        box(x, 0.207, 0.01, 2 * a, 0.752, 0.348, stone)
        box(x, 0.581, 0.104, 2.419, 0.116, 0.331, "c0b9a9")
        glass.append((x, 1.768, 0.099, 2.211, 2.331, 0.012, "3e5153"))
        sign("MADMUM", x, 1.265, 0.167, 1.404, 0.221, ivory)
    else:
        glass.append((x, 2.685, 0.099, 2.211, 0.516, 0.012, "232120"))
        box(x, 2.776, 0.055, 2.208, 0.635, 0.05, "191915")
        sign("Madmum", x, 2.751, 0.164, 1.326, 0.238, ivory)
        sign("COFFEE ROASTERS", x, 2.549, 0.164, 1.046, 0.072, cane)
        edge = p["door"] - p["opening"]
        box(edge, 1.26, 0.092, 0.083, 2.329, 0.128, black)
        glass.append(((edge + x - a) / 2, 1.279, 0.088, edge - x + a, 2.224, 0.012, teal))
        # One leaf stands open against the jamb.
        for z in (0.12, -0.996):
            box(2.643, 1.251, z, 0.091, 2.311, 0.088, black)
        for h in (0.18, 2.338):
            box(2.643, h, -0.442, 0.081, 0.126, 1.147, black)
        glass.append((2.643, 1.248, -0.432, 0.013, 2.094, 1.131, "354041"))
        rod((2.524, 0.998, -0.957), (2.524, 1.436, -0.957), 0.023, brass)
        box(x, 0.009, 0.328, 2.292, 0.186, 0.754, "938878")


def corner():
    for x in (-3.042, 0, 3.042):
        for i in range(10):
            box(x, -0.107 + i * 0.401, 0.003, 0.669, 0.389, 0.484, stone)
        box(x, 0.096, 0.076, 0.688, 0.422, 0.537, "877e72")
        box(x, 3.678, 0.073, 0.723, 0.177, 0.566, ivory)
    for k in (-1, 1):
        arch(k * 1.521, k < 0)
    box(0, 3.762, 0.056, w * 2, 0.155, 0.625, "978573")
    save("Madmum_FineStone")

    # Two tall bays, wrought iron rails and a paired dormer on the cut corner.
    box(0, 8.107, 0.097, 6.724, 8.594, 0.186, "ba613c")
    save("Madmum_Brick")
    for x in (-3.112, 0, 3.112):
        box(x, 8.113, 0.212, 0.403, 8.641, 0.14, "ead8b4")
        for y in (4.021, 7.83, 11.754):
            box(x, y, 0.289, 0.543, 0.26, 0.226, "efdfbb")
    for y in (7.684, 11.694, 12.347):
        box(0, y, 0.201, 6.78, 0.149, 0.271, ivory)
    for x in (-1.52, 1.52):
        for y in (4.011, 8.337):
            for k in (-1, 1):
                box(x + k * 0.757, y + 1.343, 0.212, 0.15, 2.722, 0.186, "b7a187")
            box(x, y + 2.759, 0.273, 1.793, 0.193, 0.315, stone)
            box(x, y - 0.05, 0.269, 1.784, 0.143, 0.291, ivory)
            box(*pane(x, y, y + 2.713, 1.408, "dfd6bf", z=0.245, transom=y + 1.78))
        box(x, 3.972, 0.38, 1.843, 0.141, 0.682, "a5917f")
        for y in (4.073, 4.749):
            box(x, y, 0.717, 1.75, 0.032, 0.034, black)
        for k in range(-4, 5):
            box(x + k * 0.217, 4.416, 0.717, 0.021, 0.678, 0.034, black)
        for k in (-1, 1):
            for i in range(24):
                t = i * pi / 12
                spot = lambda t: (x + k * 0.431 + 0.278 * cos(t), 4.417 + 0.278 * sin(t), 0.724)
                rod(spot(t), spot(t + pi / 12), 0.018, black, 5)
    box(0, 13.631, 0.044, 6.682, 2.448, 0.302, "42464b")
    for j in range(11):
        box(0, 12.536 + j * 0.218, 0.209, 6.685, 0.038, 0.071, "606167")
    box(0, 13.952, 0.227, 3.071, 3.084, 0.378, ivory)
    for x in (-0.569, 0.569):
        box(*pane(x, 12.48, 14.444, 0.907, ivory, z=0.458, transom=13.692))
    for j in range(-9, 10):
        box(j * 0.155, 15.46 + 0.298 * cos(j * 0.243), 0.271, 0.161, 0.604, 0.476, ivory)
    box(0, 15.001, 0.456, 3.156, 0.128, 0.203, stone)
    save("Madmum_Front")


def street():
    start = len(vertices)
    # The existing Domus print (wall board -8) is 1.108 m from the
    # corner, 14.6 cm off its plane. Leave the stone backing in place.
    box(0.927, 1.416, -0.052, 1.998, 3.636, 0.312, stone)
    box(1.082, 1.552, -0.224, 1.424, 1.962, 0.058, "ded1ae")
    sign("ROASTED", 1.097, 1.821, -0.263, 1.074, 0.159, blue, pi)
    sign("IN LEUVEN", 1.097, 1.532, -0.263, 1.092, 0.133, blue, pi)
    for j in range(3):
        box(1.917 + (side - 1.917) * j / 2, 1.443, -0.016, 0.356, 3.74, 0.412, stone)
    box(side / 2, 0.061, -0.028, side, 0.912, 0.411, stone)
    box(side / 2, 3.026, -0.036, side, 0.442, 0.404, black)
    span = (side - 1.917) / 2
    for j in range(2):
        x = 1.917 + span * (j + 0.5)
        glass.append((*pane(x, 0.502, 2.871, span - 0.286, black, z=0.085, mullions=0, transom=2.407), True))
    # Retractable black canopy with three folding struts.
    for j in range(22):
        box(side / 2, 3.072 - j * 0.029, 0.161 + j * 0.086, side - 0.219, 0.052, 0.109, black)
    valance(side / 2, 2.4725, 2.042, side - 0.203, 0.163, black)
    sign("M A D M U M", 3.662, 2.391, 2.051, 1.427, 0.112, ivory)
    for x in (0.184, side / 2, side - 0.183):
        rod((x, 2.187, 0.176), (x, 2.457, 1.977), 0.023, black)
        rod((x, 2.779, 0.176), (x, 2.311, 1.06), 0.022, black)
    move(start, w, 0, 0, angle)
    save("Madmum_Awning")
    for g in glass:
        if len(g) == 7:
            box(*g)
        else:
            start = len(vertices)
            box(*g[:-1])
            move(start, w, 0, 0, angle)
    save("Madmum_ShopGlass")


def pack(x, y, z, colour):
    loft(
        [(x, y + h, z, a, b) for h, a, b in [(0, 0.089, 0.056), (0.238, 0.086, 0.041), (0.284, 0.093, 0.017)]],
        colour,
        8,
    )
    box(x, y + 0.284, z, 0.182, 0.029, 0.024, colour)
    box(x, y + 0.147, z + 0.052, 0.09, 0.107, 0.012, ivory)
    box(x, y + 0.15, z + 0.059, 0.038, 0.03, 0.004, blue)


def cup(x, y, z, colour, full=False):
    turned(x, y, z, [(0, 0.029), (0.016, 0.039), (0.069, 0.052), (0.074, 0.05)], colour)
    turned(x, y + 0.073, z, [(0, 0.045), (0.002, 0.045)], walnut if full else black)
    for i in range(7):
        pt = lambda a: (x + 0.04 + 0.034 * sin(a), y + 0.041 + 0.022 * cos(a), z)
        rod(pt(i * pi / 7), pt((i + 1) * pi / 7), 0.006, colour, 5)


def brew_group(x, y, z, active):
    # Work from the barista side. The outlets share a centre with the cup.
    dark, silver = "1e262b", "b4bebe"
    box(x, y + 0.307, z + 0.161, 0.552, 0.455, 0.072, "293c45")
    box(x, y + 0.441, z + 0.098, 0.527, 0.133, 0.206, steel)
    box(x, y + 0.457, z - 0.009, 0.491, 0.072, 0.013, dark)
    for i in range(-2, 3):
        box(x + i * 0.078, y + 0.461, z - 0.022, 0.049, 0.032, 0.018, brass if i == 0 else silver)
        box(x + i * 0.078, y + 0.462, z - 0.032, 0.028, 0.004, 0.006, ivory)
    turned(
        x, y + 0.305, z, [(0, 0.077), (0.019, 0.084), (0.035, 0.076), (0.046, 0.089), (0.082, 0.083)], silver, 24
    )
    turned(x, y + 0.29, z, [(0, 0.064), (0.023, 0.077)], dark, 24)
    turned(x, y + 0.256, z, [(0, 0.026), (0.017, 0.044), (0.028, 0.062), (0.045, 0.065)], steel, 24)
    for side in (-1, 1):
        a = x + side * p["split"]
        rod((x, y + 0.268, z), (a, y + 0.248, z), 0.008, silver, 10)
        turned(a, y + 0.228, z, [(0, 0.005), (0.005, 0.007), (0.023, 0.007)], brass, 12)
        turned(a, y + p["outlet"], z, [(0, 0.0036), (0.002, 0.0036)], dark, 10)
    outward = 1 if active else -1
    rod((x, y + 0.311, z), (x + outward * 0.112, y + 0.298, z - 0.105), 0.019, steel)
    rod((x + outward * 0.094, y + 0.3, z - 0.087), (x + outward * 0.226, y + 0.275, z - 0.221), 0.026, walnut, 14)
    oval(x + outward * 0.226, y + 0.275, z - 0.221, 0.027, 0.027, 0.027, black, 10)
    box(x, y + 0.032, z, 0.541, 0.052, 0.319, steel)
    box(x, y + 0.06, z, 0.525, 0.01, 0.309, dark)
    for j in range(22):
        box(x + 0.023 * (j - 10.5), y + 0.066, z, 0.008, 0.01, 0.311, silver)
    if not active:
        return
    box(x, y + 0.083, z - 0.012, 0.191, 0.024, 0.185, dark)
    box(x, y + 0.096, z, 0.167, 0.006, 0.136, black)
    for s in (-1, 1):
        box(x + 0.082 * s, y + 0.096, z - 0.085, 0.013, 0.003, 0.012, brass)
    # Thick glazed porcelain and a recessed, open bowl.
    base = y + 0.099
    turned(
        x,
        base,
        z,
        [
            (0, 0.029),
            (0.006, 0.034),
            (0.019, 0.042),
            (0.049, 0.05),
            (0.068, 0.052),
            (0.071, 0.05),
            (0.071, 0.046),
            (0.069, 0.043),
            (0.068, p["radius"] + p["slope"] * (0.167 - p["bowl"])),
            (p["bowl"] - 0.099, p["radius"]),
        ],
        ivory,
        40,
    )
    turned(x, base + 0.009, z, [(0, 0.037), (0.008, 0.04)], blue, 36)

    def rim(k, h):
        a = pi * k / 20
        return x + 0.0521 * cos(a), base + h, z + 0.0521 * sin(a)

    for k in range(40):
        add([rim(k, 0.066), rim(k, 0.068), rim(k + 1, 0.068), rim(k + 1, 0.066)], [(0, 1, 2, 3)], brass)
    for i in range(12):

        def end(k):
            a = pi * k / 12
            return (x - 0.043 - 0.035 * sin(a), base + 0.038 + 0.022 * cos(a), z)

        rod(end(i), end(i + 1), 0.0062, ivory, 8)
    for i in range(7):
        a = pi + i * pi / 6
        rod(
            (x + 0.05 * sin(a), base + 0.035, z + 0.05 * cos(a)),
            (x + 0.051 * sin(a), base + 0.041 + 0.005 * (i % 2), z + 0.051 * cos(a)),
            0.0027,
            blue,
            6,
        )


def pour():
    # Green tags the liquid surface, red the threads, blue the last drops.
    # A single mesh follows the cup volume and disappears between shots.
    lip, bed = p["outlet"], p["bowl"]
    n = 64
    add(
        [(0.043 * cos(i * 2 * pi / n), bed, -0.043 * sin(i * 2 * pi / n)) for i in range(n)],
        [list(range(n))],
        "00ff00",
    )
    for u in (-p["split"], p["split"]):
        profile = [((bed - lip) * i / 12, 0.0024 + 0.0009 * (i / 12) ** 4) for i in range(12, -1, -1)]
        turned(u, lip, 0, profile, "ff0000", 10)
        oval(u, lip, 0, 0.0028, 0.0045, 0.0028, "0000ff", 10)
    move(0, p["machine"] + p["group"], floor + p["worktop"], p["counter"] - p["tray"])
    save("Madmum_Shot")


def espresso(x, y, z):
    # Curved blue body, chrome rails, two groups, three rows of cups.
    box(x, y + 0.042, z, 1.283, 0.084, 0.646, black)
    box(x, y + 0.109, z, 1.252, 0.081, 0.651, steel)
    loft(
        [
            (x, y + h, z, a, b)
            for h, a, b in [
                (0.136, 0.624, 0.325),
                (0.263, 0.666, 0.366),
                (0.496, 0.665, 0.37),
                (0.566, 0.61, 0.337),
            ]
        ],
        blue,
        24,
    )
    box(x, y + 0.551, z, 1.263, 0.059, 0.642, steel)
    box(x, y + 0.593, z, 1.17, 0.029, 0.577, black)
    for k in (-1, 1):
        for d in (-0.269, 0.269):
            rod((x + k * 0.591, y + 0.557, z + d), (x + k * 0.591, y + 0.691, z + d), 0.012, steel)
        rod((x + k * 0.591, y + 0.686, z - 0.274), (x + k * 0.591, y + 0.686, z + 0.274), 0.013, steel)
        brew_group(x + k * p["group"], y, p["counter"] - p["tray"], k == 1)
    rod((x - 0.59, y + 0.688, z + 0.275), (x + 0.59, y + 0.688, z + 0.275), 0.013, steel)
    for j in range(3):
        for i in range(6):
            cup(x - 0.447 + i * 0.172, y + 0.606, z - 0.169 + j * 0.169, teal if j == 0 else blue)
    for a in (-1, 1):
        for j in range(6):
            box(x + a * (0.331 + j * 0.023), y + 0.381, z + 0.322 - 0.017 * j, 0.012, 0.124, 0.021, brass)
    sign("ESPRESSO", x, y + 0.389, z + 0.384, 0.483, 0.064, ivory)
    for i in (-1, 1):
        a = x + i * 0.836
        turned(a, y, z, [(0, 0.109), (0.334, 0.09), (0.395, 0.128), (0.453, 0.064)], black)
        turned(a, y + 0.45, z, [(0, 0.067), (0.225, 0.135), (0.272, 0.127)], "573729")
        turned(a, y + 0.713, z, [(0, 0.14), (0.034, 0.137)], black)


def counter():
    z = p["counter"]
    box(2.435, 0.519, z - 0.451, 6.42, 1.038, 0.836, ivory)
    for j in range(64):
        box(-0.712 + j * 0.1, 0.529, z - 0.028, 0.068, 1.018, 0.081, rng.choice([oak, cane, "b47437"]))
    box(2.442, 1.039, z - 0.448, 6.472, 0.093, 0.947, "cbb297")
    espresso(p["machine"], p["worktop"], z - 0.447)
    for i in range(4):
        pack(1.47 + 0.217 * i, 1.086, z - 0.196, ["e19082", "faac9b", "d55c46", "618493"][i])
    # Two shelves, a row of buns and a cut cake in the pastry case.
    for y in (1.097, 1.476, 1.861):
        box(3.646, y, z - 0.348, 2.139, 0.038, 0.631, steel)
        for i in range(6):
            box(2.779 + 0.33 * i, y + 0.031, z - 0.022, 0.152, 0.068, 0.018, ivory)
        if y > 1.8:
            break
        for i in range(6):
            x = 2.825 + i * 0.331
            turned(x, y + 0.021, z - 0.33, [(0, 0.14), (0.025, 0.153)], ivory)
            if i in (0, 3):
                # Fruit tarts with berries on the cream.
                turned(x, y + 0.046, z - 0.33, [(0, 0.108), (0.054, 0.128)], "b56729")
                turned(x, y + 0.1, z - 0.33, [(0, 0.117), (0.018, 0.11)], ivory)
                for k in range(9):
                    theta = 2 * pi * k / 9
                    oval(
                        x + 0.081 * cos(theta),
                        y + 0.136,
                        z - 0.33 + 0.08 * sin(theta),
                        0.024,
                        0.028,
                        0.023,
                        "ba2032" if (i == 0) == (y < 1.4) else "39254b",
                        7,
                    )
            elif i == 4:
                for j in range(5):
                    turned(
                        x,
                        y + 0.046 + 0.043 * j,
                        z - 0.33,
                        [(0, 0.122), (0.043, 0.122)],
                        ivory if j % 2 else walnut,
                    )
            else:
                for j in range(3):
                    oval(
                        x,
                        y + 0.087,
                        z - 0.163 - 0.153 * j,
                        0.111,
                        0.057,
                        0.071,
                        ["c67223", "e7a54c", "c68739"][j],
                        9,
                    )
                    if i == 2:
                        for k in range(4):
                            rod(
                                (x - 0.093 + k * 0.048, y + 0.143, z - 0.171 - 0.153 * j),
                                (x - 0.069 + k * 0.048, y + 0.143, z - 0.134 - 0.153 * j),
                                0.006,
                                ivory,
                                5,
                            )
    for x in (2.594, 4.698):
        for d in (-0.632, -0.051):
            box(x, 1.452, z + d, 0.047, 0.829, 0.047, black)
    # Back wall shelving and handwritten menu blocks.
    for y in (1.05, 1.486):
        box(2.26, y, -6.544, 6.236, 0.058, 0.332, oak)
        for i in range(25):
            x = -0.68 + 0.245 * i
            if i % 7 < 3:
                pack(x, y + 0.033, -6.494, rng.choice(["d29b72", "d87961", "e7d6a8", "548487"]))
            else:
                turned(
                    x,
                    y + 0.036,
                    -6.499,
                    [(0, 0.059), (0.194, 0.063), (0.244, 0.037), (0.316, 0.038)],
                    rng.choice([walnut, teal, steel]),
                )
                box(x, y + 0.161, -6.437, 0.072, 0.077, 0.016, ivory)
    for i, name in enumerate(["COFFEE", "FILTER", "BREAKFAST"]):
        x = 1.327 + i * 1.286
        box(x, 2.326, -6.608, 1.262, 1.039, 0.111, oak)
        box(x, 2.326, -6.547, 1.201, 0.968, 0.022, blue)
        sign(name, x, 2.642, -6.529, 0.699, 0.098, ivory)
        for j in range(6):
            y = 2.491 - 0.109 * j
            box(x - 0.17, y, -6.532, rng.uniform(0.361, 0.702), 0.026, 0.018, ivory)
            box(x + 0.436, y, -6.532, 0.129, 0.026, 0.018, cane)
    for x in (0.12, 1.805, 3.567, 5.024):
        lamp(x, 2.356, z - 0.236, 0.198)


def roaster(x, z):
    # Drum, cyclone, hopper and the low round cooling tray.
    for k in (-1, 1):
        box(x + k * 0.347, 0.331, z, 0.121, 0.661, 0.749, teal)
    rod((x - 0.52, 0.81, z), (x + 0.47, 0.81, z), 0.448, teal, 24)
    rod((x + 0.41, 0.81, z), (x + 0.5, 0.81, z), 0.376, black, 24)
    for r in (0.19, 0.117, 0.052):
        rod((x + 0.498, 0.81, z), (x + 0.533 - r * 0.16, 0.81, z), r, brass if r != 0.117 else black, 16)
    turned(x, 1.192, z, [(0, 0.103), (0.204, 0.083), (0.56, 0.378), (0.597, 0.388)], teal, 24)
    turned(x - 0.492, 1.018, z, [(0, 0.103), (1.834, 0.114)], steel)
    rod((x - 0.49, 2.831, z), (x - 1.024, 2.831, z), 0.114, steel)
    turned(x + 0.676, 0, z, [(0, 0.326), (0.486, 0.341), (0.532, 0.397), (0.653, 0.397)], teal, 24)
    turned(x + 0.676, 0.65, z, [(0, 0.391), (0.032, 0.39)], brass, 24)
    for i in range(65):
        t = rng.random() * 2 * pi
        r = rng.random() ** 0.5 * 0.318
        oval(x + 0.676 + r * cos(t), 0.695, z + r * sin(t), 0.032, 0.014, 0.021, walnut, 5)
    for j in range(3):
        a = x - 0.49 + j * 0.361
        loft(
            [
                (a, y, z - 0.577, rx, d)
                for y, rx, d in [(0, 0.162, 0.204), (0.391, 0.214, 0.19), (0.581, 0.157, 0.041)]
            ],
            cane,
            9,
        )
        box(a, 0.288, z - 0.385, 0.148, 0.131, 0.013, walnut)


def lamp(x, y, z, r):
    rod((x, y, z), (x, 3.061, z), 0.011, black)
    turned(x, y + r * 0.92, z, [(0, 0.046), (0.094, 0.046)], brass)
    pendants.append((x, y, z, r))


def seating():
    box(-2.906, 0.224, -4.478, 0.621, 0.448, 4.332, walnut)
    box(-2.867, 0.473, -4.478, 0.648, 0.085, 4.294, "824725")
    for j in range(5):
        box(-3.119, 0.574 + j * 0.126, -4.478, 0.109, 0.114, 4.291, oak)
    for z in p["tables"]:
        x = -2.119
        turned(x, 0, z, [(0, 0.259), (0.041, 0.236), (0.078, 0.06), (0.745, 0.044)], black)
        box(x, 0.762, z, 0.727, 0.062, 1.239, oak)
        for k in (-1, 1):
            cup(x, 0.795, z + k * 0.367, teal, True)
        lamp(x, 2.102, z, 0.163)
    # Books, beans and enamel cups on the white shelves.
    for j in range(4):
        y = 1.334 + j * 0.307
        box(-3.118, y, -4.334, 0.313, 0.037, 3.216, ivory)
        for i in range(12):
            z = -5.773 + i * 0.261
            if (i + j) % 5 < 3:
                pack(-3.069, y + 0.019, z, ["dc7974", "ebaa71", teal, blue][j])
            else:
                cup(-3.064, y + 0.019, z, teal)
    start = len(vertices)
    box(2.704, 0.253, -0.482, 3.395, 0.506, 0.629, oak)
    box(2.704, 0.532, -0.482, 3.421, 0.097, 0.638, "1e6264")
    box(2.704, 0.778, -0.19, 3.412, 0.521, 0.096, "275b55")
    move(start, w, 0, 0, angle)
    for j in range(3):
        a = 1.622 + j * 1.101
        x = w + a * cos(angle) - 1.106 * sin(angle)
        z = -a * sin(angle) - 1.106 * cos(angle)
        turned(x, 0, z, [(0, 0.254), (0.046, 0.228), (0.052, 0.043), (0.726, 0.041)], black)
        turned(x, 0.726, z, [(0, 0.362), (0.062, 0.364)], ivory, 24)
        cup(x, 0.789, z, blue, True)
        lamp(x, 2.059, z, 0.116)


def shell():
    corners = [(-w, 0), (w, 0), (back, -depth), (-w, -depth)]
    for y, c in ((0, "ecd19a"), (3.045, "14345c")):
        add([(x, y, z) for x, z in corners], [(0, 1, 2, 3)], c)
    box(-w + 0.048, 1.343, -depth / 2, 0.143, 3.546, depth, "eadfc9")
    box((back - w) / 2, 1.339, -depth + 0.051, w + back, 3.562, 0.171, "a75337")
    box(-2.057, 1.541, -depth + 0.163, 2.34, 3.038, 0.226, ivory)
    box(-0.973, 1.536, -depth + 0.148, 0.244, 3.065, 0.651, stone)
    box(0, 3.329, -0.216, w * 2, 0.68, 0.481, "13364d")
    for x in (-1.432, 1.511):
        box(x, 2.981, -3.231, 0.059, 0.069, 5.711, black)
        for j in range(5):
            turned(x, 2.886, -0.991 - j * 1.014, [(0, 0.048), (0.108, 0.048)], black)
    # A trailing plant above the seating nook.
    for j in range(3):
        x, z = -2.692, -2.613 - 1.383 * j
        turned(x, 2.566, z, [(0, 0.127), (0.196, 0.164)], teal)
        for i in range(5):
            a = 2 * pi * i / 5
            dx, dz = 0.163 * cos(a), 0.163 * sin(a)
            rod((x + dx, 2.762, z + dz), (x, 3.05, z), 0.004, brass, 4)
            for k in range(rng.randint(5, 11)):
                b = a + (-1) ** k * 0.382
                oval(
                    x + dx + 0.065 * cos(b),
                    2.745 - k * 0.059,
                    z + dz + 0.065 * sin(b),
                    0.061,
                    0.071,
                    0.04,
                    rng.choice(["345938", "5c8436", "638f50", "283e1d"]),
                    5,
                )


begin()
corner()
street()
shell()
counter()
roaster(*p["roaster"])
seating()
move(0, 0, floor, 0)
save("Madmum_Room")
pour()
for x, y, z, r in pendants:
    oval(x, y + floor, z, r, r, r, "ffdc94", 14)
save("Madmum_Led")
box(3.639, 1.468 + floor, p["counter"] - 0.058, 2.082, 0.741, 0.013, "7da2a8")
save("Madmum_Screen")
export("Madmum")
