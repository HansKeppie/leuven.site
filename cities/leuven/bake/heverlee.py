"""Station exit to Naamsesteenweg, world metres transformed to the platform frame."""

from math import cos, pi, sin

from blender_mesh import add, box, move, rod, sign, vertices

slate, brick, ivory, blue, glass = "434d59", "a45338", "e5d7b8", "243956", "344550"
stone, steel, zinc = "a39b8b", "303938", "757e7e"


def window(x, y, z, width, height):
    box(x, y, z, width + 0.229, height + 0.197, 0.151, stone)
    box(x, y, z + 0.071, width, height, 0.129, glass)
    for s in (-1, 1):
        box(x + s * (width - 0.053) / 2, y, z + 0.154, 0.063, height, 0.075, ivory)
        box(x, y + s * height / 2, z + 0.14, width, 0.062, 0.109, ivory)
    box(x, y, z + 0.15, 0.066, height, 0.11, ivory)
    box(x, y + height * 0.207, z + 0.147, width, 0.075, 0.104, ivory)
    box(x, y - height / 2 - 0.086, z + 0.153, width + 0.381, 0.172, 0.367, "bfb7a5")


def roof(w, depth, eaves, ridge, color):
    # Street-facing pitch with a brick return on each party wall.
    for s in (-1, 1):
        edge = depth / 2 * (s - 1)
        add(
            [(x, y, z) for x in (-w / 2, w / 2) for y, z in [(eaves, edge), (ridge, -depth / 2)]],
            [(0, 1, 3, 2)],
            brick,
        )
        add(
            [
                (x, y, z)
                for x in (-w / 2 - 0.18, w / 2 + 0.18)
                for y, z in [(eaves - 0.081, edge + s * 0.302), (ridge + 0.117, -depth / 2)]
            ],
            [(0, 1, 3, 2)],
            color,
        )
        box(0, eaves - 0.107, edge + 0.236 * s, w + 0.42, 0.221, 0.183, steel)
        x = s * w / 2
        add([(x, eaves, 0), (x, ridge, -depth / 2), (x, eaves, -depth)], [(0, 1, 2)], brick)
        for t in (1, -1):
            rod(
                (x, eaves - 0.073, -depth / 2 + t * (depth / 2 + 0.326)),
                (x, ridge + 0.107, -depth / 2),
                0.103,
                stone,
            )
    box(0, ridge + 0.118, -depth / 2, w + 0.476, 0.122, 0.217, color)


def corner():
    # The long low shell north of the tracks is a row of townhouses.
    # Split the frontage into three, following the changes in ridge height.
    offset = -10.957
    for i, (w, h, r, wall) in enumerate(
        [(7.483, 44.271, 47.41, "ad603f"), (7.434, 44.16, 47.34, "984931"), (6.991, 43.53, 46.84, "b46e4c")]
    ):
        first = len(vertices)
        box(0, (h + 32) / 2, -4.823, w, h - 32, 9.653, wall)
        box(0, 33.487, 0, w, 2.067, 0.147, "786854")
        roof(w, 9.65, h, r, slate if i != 1 else "924633")
        for j in (0, 1, 2):
            x = (j - 1) * w * 0.304
            for y in (38.92, 42.103):
                window(x, y, 0.047, 1.289, 1.962)
            if j < 2:
                window(x, 35.516, 0.071, 1.544, 2.281)
            else:
                box(x, 34.715, 0.06, 1.512, 4.582, 0.166, "263c36")
                box(x, 35.886, 0.157, 1.266, 1.568, 0.077, glass)
                box(x, 34.851, 0.176, 1.482, 0.116, 0.091, ivory)
                box(x + 0.413, 34.658, 0.198, 0.058, 0.341, 0.096, "bd9560")
        for y in (37.23, h - 0.283):
            box(0, y, 0.025, w, 0.177, 0.273, ivory)
        for j in range(12):
            box((j - 5.5) * w / 12, h - 0.175, 0.157, 0.114, 0.413, 0.266, ivory)
        box(-w / 2 + 0.267, r - 0.201, -3.69, 0.622, 1.724, 0.859, wall)
        box(-w / 2 + 0.267, r + 0.693, -3.69, 0.776, 0.135, 1.039, stone)
        rod((-w / 2 + 0.103, 32, 0.234), (-w / 2 + 0.103, h - 0.128, 0.234), 0.078, zinc)
        move(first, offset + w / 2, 0, 0, 0)
        offset += w
    start = len(vertices)
    for x in (2.307, 5.1, 7.89):
        window(x, 38.796, 0.05, 1.38, 1.942)
        window(x, 41.872, 0.05, 1.38, 1.942)
    box(4.79, 37.23, 0.02, 9.809, 0.164, 0.174, ivory)
    move(start, 10.965, 0, 0, pi / 2)


def tavern():
    # Two blue display windows with the entrance recessed between them.
    box(0, 38.20, -5.918, 8.071, 9.471, 11.86, brick)
    roof(8.071, 11.86, 42.932, 45.223, "985039")
    box(0, 35.628, 0.069, 8.106, 3.892, 0.224, "75828a")
    box(0, 35.541, 0.226, 1.312, 3.535, 0.092, blue)
    box(0, 36.039, 0.283, 1.087, 2.201, 0.067, glass)
    box(0.413, 35.28, 0.342, 0.064, 0.458, 0.096, ivory)
    for s in (-1, 1):
        x = s * 2.345
        box(x, 35.761, 0.171, 2.817, 3.436, 0.274, blue)
        box(x, 35.752, 0.322, 2.539, 3.102, 0.05, "485361")
        box(x, 36.873, 0.36, 2.678, 0.139, 0.093, blue)
        box(x, 34.53, 0.368, 2.614, 0.461, 0.084, "bcb39e")
        sign("RESTAURANT" if s == 1 else "TAVERNE", x, 34.545, 0.429, 1.825, 0.248, blue)
        box(s * 0.837, 36.086, 0.302, 0.197, 0.403, 0.168, "fff4d1")
        for k in (-1, 1):
            box(x + k * 0.739, 36.112, 0.381, 0.47, 0.061, 0.03, "7e6a51")
            rod((x + k * 0.739, 36.11, 0.379), (x + k * 0.739, 36.709, 0.379), 0.021, "d4ab73")
        rod((s * 3.93, 33.9, 0.152), (s * 3.93, 42.81, 0.152), 0.086, steel)
    box(0, 37.618, 0.216, 8.146, 0.133, 0.25, steel)
    sign("Nat King Cole", 0, 38.333, 0.147, 3.825, 0.525, "a1dfff")
    for x in (-2.556, 0, 2.556):
        window(x, 40.838, 0.073, 1.566, 2.457)
    box(0, 42.691, 0.031, 8.224, 0.157, 0.266, ivory)
    start = len(vertices)
    for x in (-9.336, -5.674, -2.16):
        window(x, 40.77, 0.046, 1.341, 2.254)
        window(x, 35.98, 0.046, 1.582, 2.423)
    move(start, -4.036, 0, 0, -pi / 2)


def frituur():
    box(0, 35.564, -2.139, 8.373, 4.014, 4.428, "d7d0bc")
    box(0, 37.495, -2.147, 8.505, 0.364, 4.538, "444d52")
    box(0, 34.385, 0.058, 8.411, 1.446, 0.219, "7e7b70")
    for j in [-1, 0, 1]:
        x = j * 2.567
        box(x, 36, 0.127, 2.416, 1.839, 0.131, steel)
        box(x, 36, 0.193, 2.24, 1.681, 0.063, glass)
        box(x, 35.116, 0.281, 2.486, 0.129, 0.616, "c0b799")
        if j == 0:
            box(0, 35.874, 0.214, 2.234, 1.371, 0.11, "442f24")
            for k in range(4):
                box(-0.77 + k * 0.511, 36.21, 0.282, 0.446, 0.469, 0.092, "ebdec3")
                for i in range(4):
                    box(-0.77 + k * 0.511, 36.071 + i * 0.093, 0.335, 0.355, 0.021, 0.04, "c97646")
    box(0, 37.092, 0.181, 8.539, 0.69, 0.88, "902124")
    sign("FRITUUR  STATION  HEVERLEE", 0, 37.105, 0.651, 6.826, 0.348, "fff8e4")
    start = len(vertices)
    box(0, 36.105, 0.074, 2.516, 1.372, 0.144, "902124")
    sign("FRITUUR", 0, 36.103, 0.165, 2.116, 0.431, ivory)
    move(start, -4.18, 0, -2.15, -pi / 2)


def build_approach(link):
    for draw, x, z, a in [
        (corner, -314.541, 1899.562, -pi / 2 - 0.0114),
        (tavern, -313.527, 1948.76, -pi / 2 + 0.0186),
        (frituur, -340.097, 1920.669, -pi + 0.124),
    ]:
        first = len(vertices)
        draw()
        move(first, x, 0, z, a)
    # Transform all three world-space façades back into Perrons.glb.
    yaw = 3.007
    move(0, 385.87 * cos(yaw) - 1943.52 * sin(yaw), -35.394, -385.87 * sin(yaw) - 1943.52 * cos(yaw), yaw)
    link("Naamsesteenweg")
