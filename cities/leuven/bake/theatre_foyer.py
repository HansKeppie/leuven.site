"""Street-level interpretation of the 30CC foyer. Photo notes in ROAM.md."""

from math import cos, sin, pi
from blender_mesh import add, box, oval, rod, turned


def theatre_foyer(plan, part):
    w, d, f, gap = (plan[k] for k in ("halfWidth", "depth", "floor", "opening"))
    gilt, brass, dark = "ebc56d", "ac7337", "36211c"
    stone, trim, wood, rose = "854f3e", "b98462", "682a20", "a42037"
    ivory, glow = "ead9b9", "fff0b5"

    # Street-facing overlight, side panels, open double doors and threshold.
    box(0, 3.46, 0.321, 3.63, 1.21, 0.135, "354d5c")
    for x in (-1.768, -0.884, 0, 0.884, 1.768):
        box(x, 3.447, 0.412, 0.096, 1.184, 0.157, ivory)
    for s in (-1, 1):
        for x in (gap, 1.79):
            box(s * x, 1.498, 0.34, 0.095, 2.954, 0.21, ivory)
        box(s * 1.454, 1.548, 0.34, 0.56, 2.593, 0.082, "324659")
        box(s * 1.46, 0.38, 0.395, 0.637, 0.731, 0.127, "bcaf92")
        for z in (-0.79, 0.224):
            box(s * gap, 1.508, z, 0.135, 2.72, 0.117, wood)
        for y in (0.27, 0.715, 2.72):
            box(s * gap, y, -0.29, 0.135, 0.148, 1.02, wood)
        box(s * gap, 0.5, -0.29, 0.077, 0.384, 0.974, brass)
        rod((s * (gap - 0.08), 1.18, -0.687), (s * (gap - 0.08), 1.601, -0.687), 0.028, gilt)
    box(0, 2.947, 0.481, 3.622, 0.322, 0.175, dark)
    box(0, f - 0.247, 0.122, 2 * gap, 0.49, 1.446, "c1b196")
    box(0, f - 0.401, 1.155, 2.64, 0.5, 0.65, "b8ac92")
    part("T_Ingang")

    # The wall opposite the windows has three bays with small railed balconies.
    box(0, 3.568, -d, w * 2 + 0.2, 7.119, 0.251, stone)
    for s in (-1, 1):
        box(s * w, 3.568, -d / 2, 0.193, 7.119, d, stone)
        box(s * (w + gap) / 2, 3.568, -0.561, w - gap, 7.119, 0.169, stone)
    box(0, 4.938, -0.563, gap * 2, 4.2, 0.176, stone)
    box(0, 7.148, -d / 2, w * 2, 0.196, d, "e6bea4")
    for y, h, lip, col in ((0.31, 0.31, 0.19, dark), (0.5, 0.057, 0.213, brass),
                           (6.42, 0.14, 0.212, gilt), (6.55, 0.193, 0.32, brass), (6.85, 0.464, 0.73, "682536")):
        box(0, y, -d + lip / 2, w * 2, h, lip, col)
        for s in (-1, 1):
            box(s * (w - lip / 2), y, -d / 2, lip, h, d, col)
            box(s * (w + gap) / 2, y, -0.506 - lip / 2, w - gap, h, lip, col)
    for x in (-5.542, 0, 5.542):
        for y, high in ((1.63, 2.88), (4.729, 2.306)):
            box(x, y, -d + 0.185, 2.706, high, 0.124, dark)
            for s in (-1, 1):
                box(x + s * 1.412, y, -d + 0.209, 0.133, high + 0.239, 0.187, trim)
                box(x + s * 1.306, y, -d + 0.265, 0.037, high + 0.097, 0.102, brass)
            box(x, y + high / 2, -d + 0.239, 2.914, 0.126, 0.193, trim)
        for s in (-1, 1):
            a = x + s * 0.634
            box(a, 1.606, -d + 0.273, 1.229, 2.776, 0.114, wood)
            for y, h in ((0.649, 0.541), (1.946, 1.691)):
                box(a, y, -d + 0.334, 0.975, h, 0.072, brass)
                box(a, y, -d + 0.368, 0.919, h - 0.063, 0.04, "883d2a" if y < 1 else "513539")
            rod((x + s * 0.12, 1.289, -d + 0.462), (x + s * 0.12, 1.71, -d + 0.462), 0.028, gilt)
        box(x, 4.817, -d + 0.265, 2.45, 2.13, 0.044, "efc78e")
        box(x, 3.58, -d + 0.297, 2.854, 0.124, 0.536, trim)
        for i in range(-8, 9):
            box(x + 0.156 * i, 4.027, -d + 0.489, 0.026, 0.78, 0.026, brass)
        box(x, 4.441, -d + 0.49, 2.63, 0.062, 0.068, gilt)
    for s in (-1, 1):
        for x in (s * 2.769, s * 7.666):
            box(x, 3.198, -0.681, 0.414, 5.652, 0.111, trim)
        # Recessed screens on the window wall, facing the painted panels.
        x = s * 5.542
        box(x, 3.181, -0.69, 3.017, 5.646, 0.115, brass)
        box(x, 3.179, -0.752, 2.825, 5.428, 0.065, "8f7764")
        for a in range(-1, 2):
            box(x + a * 0.72, 3.177, -0.796, 0.091, 5.447, 0.093, dark)
        box(x, 3.204, -0.799, 2.815, 0.19, 0.087, wood)
        # Bronze-framed panels for the original decorative prints.
        box(s * 2.771, 4.012, -d + 0.212, 1.853, 4.486, 0.203, dark)
        box(s * 2.771, 4.012, -d + 0.323, 1.776, 4.395, 0.042, gilt)
        box(s * (w - 0.158), 4.191, -5.38, 0.164, 3.951, 7.297, dark)
        box(s * (w - 0.244), 4.191, -5.38, 0.036, 3.87, 7.215, gilt)
        for z in (-1.204, -9.649):
            box(s * (w - 0.164), 3.371, z, 0.389, 6.05, 0.516, dark)
            box(s * (w - 0.383), 3.621, z, 0.075, 4.78, 0.426, "ffb73f")
    part("F_Marmer")

    # Eight-point stars inlaid in oak parquet with a contrasting band at the edge.
    box(0, f - 0.242, -d / 2, w * 2, 0.474, d - 0.914, "845032")
    for s in (-1, 1):
        for offset, wide, col in ((0.0, 0.124, dark), (0.091, 0.058, "ebb67e"), (0.172, 0.101, dark)):
            box((7.092 + offset) * s, f, -5.554, wide, 0.007, 8.53 + 2 * offset, col)
            box(0, f, -5.554 + s * (4.221 + offset), 14.19, 0.007, wide, col)
    part("F_Rand")
    for i in range(8):
        def at(index, r):
            a = index * pi / 8
            return (cos(a) * r, 0, sin(a) * r)
        a, b, p = at(i * 2 - 1, 0.364), at(i * 2 + 1, 0.364), at(i * 2, 0.697)
        add([(0, 0, 0), a, p, b], [(0, 1, 2), (0, 2, 3)], "e7ad73" if i % 2 else "c58852")
    part("F_Ster", [(i * 1.404, f, -5.554 + j * 1.404, 0) for i in range(-4, 5) for j in range(-2, 3)])

    # Round café tables and curved beech chairs with red velvet seats.
    turned(0, 0, 0, [(0, 0.278), (0.039, 0.268), (0.1, 0.076), (0.691, 0.038), (0.754, 0.201)], dark)
    turned(0, 0, 0, [(0.749, 0.502), (0.781, 0.509), (0.81, 0.493)], "753f30", 32)
    part("F_Tafel", [(x, f, z, 0) for x, z in plan["tables"]])
    for s in (-1, 1):
        for k in (-1, 1):
            rod((s * 0.189, 0, k * 0.172), (s * 0.151, 0.414, k * 0.137), 0.021, dark, 6)
        rod((s * 0.154, 0.383, 0.14), (s * 0.181, 0.876, 0.199), 0.023, wood, 6)
    for i in range(-5, 5):
        def rail(j, y):
            return (0.25 * sin(j * 0.217), y, 0.252 * cos(j * 0.217))
        rod(rail(i, 0.87), rail(i + 1, 0.87), 0.026, wood, 6)
        rod(rail(i, 0.8), rail(i + 1, 0.8), 0.051, "8d4932", 6)
    turned(0, 0, 0, [(0.399, 0.218), (0.431, 0.233)], dark)
    oval(0, 0.456, 0, 0.222, 0.043, 0.222, rose, 15)
    part("F_Stoel", [(x + sin(a) * 0.76, f, z + cos(a) * 0.76, a)
                     for i, (x, z) in enumerate(plan["tables"]) for a in (i, i + pi * 2 / 3, i + pi * 4 / 3)])

    # Glass globes and brass bands, with three-ball sconces on each pier.
    for y in (-0.32, 0, 0.32):
        rod((0, y, 0), (0, y, 0.216), 0.047, brass)
        oval(0, y, 0.277, 0.144, 0.144, 0.144, glow)
    part("F_Wandlamp", [(s * x, 3.42, -d + 0.184, 0) for s in (-1, 1) for x in (1.732, 3.837, 7.389)])
    rod((0, 5.433, 0), (0, 7.089, 0), 0.056, brass)
    turned(0, 0, 0, [(4.161, 0.129), (4.756, 0.421), (4.82, 0.78), (5.382, 0.778), (5.457, 0.882)], brass, 36)
    for y, r in ((4.789, 0.811), (4.942, 0.806), (5.318, 0.804), (5.472, 0.931)):
        turned(0, y, 0, [(0, r), (0.062, r)], gilt, 36)
    for n, r, h in ((16, 0.885, 5.58), (9, 0.489, 4.607)):
        for i in range(n):
            x, z = r * cos(i * pi * 2 / n), r * sin(i * pi * 2 / n)
            oval(x, h, z, 0.149, 0.188, 0.149, glow, 9)
            rod((x, h + 0.104, z), (x, h + 0.469, z), 0.028, gilt, 6)
            rod((x, h + 0.458, z), (x * 0.37, h + 0.774, z * 0.37), 0.018, gilt, 6)
    oval(0, 3.958, 0, 0.359, 0.41, 0.359, glow, 20)
    turned(0, 0, 0, [(3.421, 0.041), (3.594, 0.134)], gilt)
    part("F_Kroonluchter", [(0, 0, -5.45, 0)])
