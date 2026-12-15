"""Victor Broosplein side of the Openbaar Entrepot. Metres above the north quay.
The coordinates follow the wall in tile -1_0. The slant and curved rear return
keep the raised roof inside the same footprint as the existing warehouse.
"""

from blender_mesh import add, box, rod, turned


def entrepot():
    frame = "c9c4b1"
    steel = "444340"
    dark = "28282a"
    brick = "935c49"
    glow = "fff4cb"
    rim = [
        (-19.626, 0),
        (19.626, 0),
        (19.624, -24.343),
        (18.363, -28.792),
        (-3.649, -55.286),
        (-7.579, -56.663),
        (-11.873, -56.803),
        (-15.981, -54.763),
        (-18.806, -50.29),
    ]
    for (x, z), (a, b) in zip(rim, rim[1:] + rim[:1]):
        add([(x, 9.47, z), (a, 9.47, b), (a, 12.73, b), (x, 12.73, z)], [(0, 1, 2, 3)], brick)
        add([(x, 12.73, z), (a, 12.73, b), (0, 12.73, -12)], [(0, 1, 2)], "555351")
        rod((x, 12.75, z), (a, 12.75, b), 0.095, frame, 6)
    # The 2025 orthophoto shows a pair of long PV fields and two shorter
    # banks beside the mechanical room. Stop at the diagonal parapet.
    for left, right, depth, rows in [(-16.5, -9, 3.2, 20), (9, 16.5, 3.2, 11), (-8, 8, 18.7, 9)]:
        for i in range(rows):
            z = -depth - 1.93 * i
            width = right - left
            box((left + right) / 2, 12.881, z, width, 0.121, 1.857, "a3a29f")
            count = round(width / 1.09)
            for k in range(count):
                x = left + (k + 0.5) * width / count
                box(x, 12.95, z, width / count - 0.051, 0.043, 1.768, "283349" if k % 3 else "2c3548")
    box(0, 13.42, -12, 14.6, 1.4, 6.7, steel)
    box(0, 14.18, -12, 14.91, 0.13, 6.91, "6a6b69")
    for j in range(52):
        box(-7.23 + j * 0.282, 13.44, -8.63, 0.044, 1.37, 0.073, dark)

    box(0, 6.35, 0.087, 39.25, 12.72, 0.29, brick)
    box(0, 12.76, 0.12, 39.45, 0.139, 0.63, frame)
    box(0, 0.52, 0.248, 39.24, 0.81, 0.046, "73716a")
    # Three double-height office bays and their small square attic lights.
    for x in [-16.95, -13.78, -10.61]:
        box(x, 11.02, 0.27, 0.77, 0.77, 0.12, frame)
        box(x, 11.02, 0.342, 0.59, 0.59, 0.034, dark)
        box(x, 5.32, 0.296, 2.66, 6.75, 0.145, frame)
        for y in [3.27, 7.31]:
            box(x, y, 0.38, 2.43, 2.51, 0.056, "415966")
            for dx in [-0.46, 0.46]:
                box(x + dx, y, 0.439, 0.056, 2.55, 0.079, frame)
            box(x, y + 0.43, 0.435, 2.48, 0.064, 0.08, frame)
            box(x, y - 1.28, 0.386, 2.76, 0.099, 0.34, "a8a499")
    for x in [-18.93, -8.35, 18.93]:
        rod((x, 0.43, 0.31), (x, 12.7, 0.31), 0.067, "89867c")
        for y in [1.32, 5.21, 9.63]:
            box(x, y, 0.32, 0.21, 0.07, 0.2, steel)
    # Loading canopy, copper fascia and six openings including the roller door.
    box(5.43, 5.36, 0.81, 26.75, 0.22, 1.78, steel)
    box(5.43, 5.41, 1.72, 26.86, 0.075, 0.085, frame)
    for i in range(6):
        x = -5.66 + 4.37 * i
        box(x, 2.83, 0.3, 4.34, 4.81, 0.131, dark)
        box(x, 4.89, 0.64, 4.3, 0.49, 0.71, steel)
        box(x, 4.55, 0.93, 2.12, 0.041, 0.081, glow)
        if i == 4:
            for j in range(25):
                box(x, 0.49 + j * 0.168, 0.411, 3.83, 0.16, 0.066, "abaeaa")
            box(x, 0.47, 0.485, 3.88, 0.09, 0.12, steel)
        else:
            box(x, 2.46, 0.41, 3.96, 4.07, 0.07, ["40565f", "314858", "3e5363"][i % 3])
            for dx in [-1.97, -0.95, 0, 0.95, 1.97]:
                box(x + dx, 2.46, 0.48, 0.064, 4.12, 0.109, "878d87")
            box(x, 3.11, 0.49, 4.01, 0.065, 0.117, frame)
            if i in (1, 2, 5):
                h = 1.82 if i in (1, 2) else 1.2
                for sign in [-1, 1]:
                    rod((x + sign * 0.124, h, 0.59), (x + sign * 0.124, h + 0.67, 0.59), 0.029, frame)
            if i == 0:
                for sign in [-1, 1]:
                    a = x + sign * 1.46
                    box(a, 2.14, 0.506, 0.762, 1.19, 0.02, "ede3c2")
                    ink = "af4350" if sign == 1 else "17605d"
                    box(a, 2.24, 0.524, 0.62, 0.66, 0.025, ink)
                    for j in range(3):
                        box(a, 1.65 + j * 0.082, 0.522, 0.57 - 0.08 * j, 0.031, 0.013, dark)
    # Cables drape across the square above the canopy. Each pendant has
    # a black hood and a separate warm diffuser that lights after dusk.
    for row in [0, 1]:
        last = None
        for j in range(17):
            x = -19.2 + j * 2.4
            y = 9.01 - row * 0.83 - (0.82 + row * 0.69) * (1 - (x / 19.2) ** 2)
            p = (x, y, 1.33 + row * 1.95)
            if last:
                rod(last, p, 0.021, dark, 5)
            if j == 0 or j == 16:
                rod((x, y, 0.195), p, 0.033, steel, 6)
            if j % 2 == row:
                turned(x, y - 0.43, p[2], [(0, 0.124), (0.28, 0.115), (0.38, 0.041), (0.43, 0.03)], dark, 8)
                turned(x, y - 0.5, p[2], [(0, 0.071), (0.073, 0.095)], glow, 8)
            last = p
