"""Small playable interpretation of Leuven's proposed reception hall.

Coordinates follow the existing five arches on Grote Markt. The floor,
fanlight, benches and counter are shared with pedestrian navigation.
"""

from math import cos, sin, pi, tau
from blender_mesh import add, box, rod, turned, oval, sign, move, vertices


def entrance_hall(plan, link, copies, line, fan, band):
    w, d, f, gap, street = (plan[k] for k in ("halfWidth", "depth", "floor", "opening", "pavement"))
    oak, side, pale, dark = "c28f5b", "99623a", "efc78e", "764427"
    wall, chalk, stone, floor = "e8decc", "fcf4e3", "c4b8a1", "ddd5c5"
    metal, brass, light = "5a4a39", "cc9944", "fff0ce"
    blue, red, glass = "21447c", "b33137", "b8d2dc"

    # Replace the four entrance steps with a gently inclined limestone apron.
    # A thin lip sinks into the paving to leave no vertical edge at the toe.
    for i in range(6):
        a, b = i / 6, (i + 1) / 6
        pts = [(s * (1.095 + 0.41 * t), f * (1 - t) - 0.018 * t, 0.46 + (street - 0.46) * t)
               for t, s in ((a, -1), (a, 1), (b, 1), (b, -1))]
        add(pts + [(x, -0.43, z) for x, y, z in pts],
            [(0, 3, 2, 1), (0, 1, 5, 4), (0, 4, 7, 3), (2, 3, 7, 6), (1, 2, 6, 5)], "ada89e" if i % 2 else "b5afa3")
    for s in (-1, 1):
        for z in (-0.636, 0.278):
            box(s * gap, 1.755, z, 0.102, 3.285, 0.13, dark)
        for y in (0.201, 0.94, 3.298):
            box(s * gap, y, -0.164, 0.127, 0.141, 1.043, dark)
        box(s * gap, 0.592, -0.164, 0.093, 0.619, 0.96, side)
        rod((s * (gap - 0.073), 1.124, -0.527), (s * (gap - 0.073), 1.671, -0.527), 0.026, brass)
    box(0, 3.308, 0.377, 1.797, 0.433, 0.144, blue)
    sign("STADHUIS", 0, 3.329, 0.468, 1.461, 0.222)
    link("Toegang")

    # A pale entrance hall with exposed timber joists framing a circular opening.
    box(0, f - 0.316, -(d + 0.4) / 2, w * 2, 0.632, d - 0.4, floor)
    box(0, f - 0.316, 0.03, gap * 2, 0.632, 0.86, floor)
    box(0, 4.231, -d, w * 2, 8.608, 0.225, wall)
    box(0, 8.506, -d / 2, w * 2, 0.218, d, chalk)
    for s in (-1, 1):
        box(s * w, 4.218, -d / 2, 0.187, 8.647, d, wall)
        box(s * (w + gap) / 2, 4.204, -0.421, w - gap, 8.619, 0.194, wall)
        for x in (-1.88, 1.88):
            z = -5.84 + x * 1.63
            box(s * (w - 0.116), 4.524, z, 0.134, 4.405, 2.346, stone)
            box(s * (w - 0.19), 4.524, z, 0.048, 4.124, 2.079, glass)
            for t in (-1, 0, 1):
                box(s * (w - 0.227), 4.524, z + t, 0.087, 4.158, 0.048, metal)
            box(s * (w - 0.231), 4.827, z, 0.084, 0.055, 2.067, metal)
            box(s * (w - 0.227), 2.421, z, 0.432, 0.113, 2.314, chalk)
    box(0, 5.991, -0.421, gap * 2, 4.964, 0.194, wall)
    for x in (-5.35, -1.99, 1.99, 5.35):
        box(x, 4.816, -d + 0.156, 0.173, 7.311, 0.245, pale)
    # A framed glazed passage leading towards the historic wing.
    box(0, 2.377, -d + 0.221, 3.741, 4.852, 0.297, stone)
    for s in (-1, 1):
        box(s * 0.816, 2.292, -d + 0.373, 1.623, 4.297, 0.086, oak)
        box(s * 0.816, 2.419, -d + 0.416, 1.417, 3.817, 0.081, "89a5ad")
        rod((s * 0.206, 1.243, -d + 0.591), (s * 0.206, 1.769, -d + 0.591), 0.033, brass)
    for x in (-3.82, 3.82):
        box(x, 2.516, -d + 0.209, 1.381, 1.93, 0.129, blue)
        for y in (2.281, 2.613, 2.946):
            box(x, y, -d + 0.278, 1.02, 0.076, 0.031, pale)
        box(x - 0.176, 1.934, -d + 0.278, 0.667, 0.076, 0.031, pale)
    link("Inkom_Zaal")

    for i in range(48):
        a, b = i * tau / 48, (i + 1) * tau / 48
        for y, r, h, col in ((6.59, 2.817, 0.178, oak), (6.86, 2.817, 0.419, pale), (7.128, 2.817, 0.124, side)):
            pts = [(cos(t) * radius, y + off * h / 2, -5.813 + sin(t) * radius)
                   for t in (a, b) for off in (-1, 1) for radius in (r - 0.12, r + 0.12)]
            add(pts, [(0, 4, 6, 2), (1, 3, 7, 5), (0, 1, 5, 4), (2, 6, 7, 3)], col)
        if i % 2 == 0:
            end = min((w - 0.1) / max(0.01, abs(cos(a))), 5.28 / max(0.01, abs(sin(a))))
            line_len = end - 2.905
            # Radial members run from the ring out to the enclosing walls.
            start = len(vertices)
            box(2.905 + line_len / 2, 6.884, 0, line_len, 0.504, 0.158, pale)
            move(start, 0, 0, -5.813, -a)
        def ring(t):
            return (1.638 * cos(t), 4.906, -5.813 + 1.638 * sin(t))
        rod(ring(a), ring(b), 0.062, light, 6)
        if i % 12 == 0:
            x, y, z = ring(a)
            rod((x, y, z), (x, 8.48, z), 0.012, metal, 5)
    link("Inkom_Ring")

    # The window closest to the hall counter has the same focal point
    # as the F inspection view. Two concentric mouldings surround the fan.
    _, y, z = plan["fanlight"]
    box(0, 2.721, z + 0.061, 1.71, 3.377, 0.089, glass)
    fan(0, y - 0.22, z + 0.067, 0.879, 0.942, glass, 32)
    for r, col, width in ((0.829, dark, 0.069), (0.895, oak, 0.065), (0.949, stone, 0.082), (1.029, chalk, 0.033)):
        band(0, y - 0.219, z - 0.012, r, r * 1.069, width, col, 0.143, 28)
        for s in (-1, 1):
            box(s * (r + width / 2), 2.755, z - 0.059, width, 3.38, 0.191, col)
    for h in (1.147, 3.559, 4.407):
        box(0, h, z - 0.076, 1.871, 0.105, 0.186, dark)
    box(0, 2.796, z - 0.07, 0.065, 3.214, 0.124, dark)
    for i in range(1, 8):
        a = i * pi / 8
        x1, y1 = 0.851 * cos(a), y - 0.22 + 0.916 * sin(a)
        line(0, y - 0.221, x1, y1, z - 0.114, 0.049, 0.089, side)
        oval(x1, y1, z - 0.172, 0.033, 0.033, 0.019, brass, 8)
    band(0, y - 0.216, z - 0.164, 0.311, 0.343, 0.043, brass, 0.039, 28)
    fan(0, y - 0.214, z - 0.205, 0.125, 0.122, brass)
    box(0, 1.041, z - 0.099, 2.135, 0.132, 0.34, stone)
    copies("Inkom_Bovenlicht", [(x, 0, 0, 0) for x in (-4.96, -2.8, 2.8, 4.96)])

    # Low counter, a place for leaflets and two round upholstered benches.
    x, z = plan["reception"]
    box(x, f + 0.431, z, 1.047, 0.858, 4.608, oak)
    box(x, f + 0.931, z, 1.199, 0.143, 4.674, pale)
    for i in range(42):
        box(x + 0.533, f + 0.452, z - 2.232 + 0.109 * i, 0.039, 0.793, 0.067, pale)
    for i, col in enumerate((red, blue, "328774", "f9be28")):
        box(x + 0.169, f + 1.038, z + 0.46 * i, 0.28, 0.071, 0.196, chalk)
        box(x + 0.169, f + 1.078, z + 0.46 * i, 0.284, 0.012, 0.201, col)
    box(x + 0.186, f + 1.381, z - 1.265, 0.294, 0.763, 0.214, blue)
    sign("i", x + 0.184, f + 1.401, z - 1.149, 0.084, 0.342)
    link("Inkom_Balie")
    turned(0, 0, 0, [(0, 0.711), (0.441, 0.718), (0.469, 0.68)], red, 36)
    for i in range(42):
        a = i * tau / 42
        turned(0.717 * cos(a), 0, 0.717 * sin(a), [(0.04, 0.053), (0.416, 0.053)], "932735", 6)
    copies("Inkom_Bank", [(x, f, z, 0) for x, z in plan["benches"]])
