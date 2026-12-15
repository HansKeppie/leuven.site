"""Station Leuven. X points out to Kessel-Lo, Z along the tracks to Heverlee.
Origin at the mouth of the station passage, 24.8 m survey datum.
"""

from pathlib import Path
from math import sin, cos, pi
import sys
import bpy

out = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(out / "bake"))
from blender_mesh import add, box, rod, sign, turned, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

iron, alu, slate = "404650", "a4acac", "313437"
enamel, white, cream = "164989", "f9f8ed", "e7e2d5"
granite, glass, night = "a4a19b", "567785", "183042"
# The portal and long concrete soffit. Butt the roof tight to the
# platform bed without letting the track ballast show in the tunnel.
box(-43, 4.039, 0, 86, 0.479, 6.88, "b1b2ac")
box(-43, 4.29, 0, 86, 0.075, 6.9, "7b786e")
for n in range(43):
    x = -1 - n * 2
    box(x, 3.789, 0, 1.976, 0.047, 6.54, "d0d0cc" if n % 2 else "c5c6c2")
    for side in (-1, 1):
        z = side * 1.815
        box(x, 3.733, z, 2, 0.106, 0.406, iron)
        box(x, 3.662, z, 1.836, 0.069, 0.29, "fffee4")
        if n % 2:
            box(x, 3.723, 0, 0.138, 0.074, 6.568, alu)
for side in [-1, 1]:
    for j in range(41):
        x = -1 - j * 2
        z = side * 3.307
        box(x, 1.87, z, 1.993, 3.812, 0.118, cream if j % 3 else "d5d4cb")
        box(x, 0.215, z - side * 0.069, 2, 0.455, 0.049, "595b61")
        box(x, 3.55, z - side * 0.084, 2, 0.308, 0.125, alu)
        if side < 0 and j % 7 in (0, 1, 2, 3) and j > 2:
            # Glazed kiosks, display case mullions and stacked shelves.
            box(x, 1.638, z + 0.072, 1.94, 2.42, 0.09, night)
            box(x, 2.986, z + 0.123, 1.996, 0.409, 0.184, ("86462d", "095e76", "334e70")[(j // 7) % 3])
            for yy in [0.675, 1.25, 1.824]:
                box(x, yy, z + 0.142, 1.826, 0.063, 0.078, alu)
                for k in range(6):
                    box(
                        x - 0.71 + 0.284 * k,
                        yy + 0.138,
                        z + 0.13,
                        0.173,
                        0.205,
                        0.048,
                        ["bab196", "8e7872", "54767d", "c59251"][(k + j) % 4],
                    )
            for xx in [-0.96, 0, 0.96]:
                box(x + xx, 1.58, z + 0.173, 0.05, 2.43, 0.071, iron)
            box(x, 2.537, z + 0.156, 1.847, 0.039, 0.043, cream)
        elif j % 5 == 1:
            box(x, 1.592, z - side * 0.103, 1.198, 1.8, 0.087, slate)
            box(x, 1.59, z - side * 0.15, 1.143, 1.735, 0.015, white)
            box(x, 2.21, z - side * 0.173, 1.157, 0.267, 0.015, enamel)
            for k in range(11):
                box(
                    x - 0.03 * (k % 3),
                    1.958 - 0.105 * k,
                    z - side * 0.172,
                    0.899 - 0.06 * (k % 3),
                    0.038,
                    0.017,
                    alu,
                )
        else:
            box(x, 1.1, z - side * 0.073, 2, 0.068, 0.07, alu)


def board(u, mid, legend, width=3.48, level=3.02, reverse=None):
    for s in [-1, 1]:
        rod(
            (u, level + 0.16, mid + s * (width * 0.5 - 0.25)),
            (u, 3.798, mid + s * (width * 0.5 - 0.25)),
            0.024,
            iron,
        )
    box(u, level, mid, 0.148, 0.566, width, alu)
    for s in [-1, 1]:
        box(u + s * 0.079, level, mid, 0.033, 0.516, width - 0.05, enamel)
        sign(
            legend if s == 1 or not reverse else reverse,
            u + s * 0.098,
            level,
            mid,
            width - 0.384,
            0.271,
            white,
            s * pi / 2,
        )


board(-79.81, 0, "Leuven  /  Centrum", 4.04, 3.03, "Kessel-Lo  /  Sporen")
board(-6.38, 0, "Leuven  /  Sporen", 4.14, 3.03, "Kessel-Lo  /  Uitgang")
for k, x in enumerate([-78.971, -65.288, -51.322, -37.752, -23.945]):
    label = str(1 + k * 2) + "  -  " + str(2 + k * 2) if k < 4 else "9"
    board(x, 1.786, label, 1.446)
    box(x, 1.6, 3.16, 2.39, 3.192, 0.134, "455361")
    box(x, 2.893, 3.059, 2.264, 0.488, 0.07, enamel)
    sign("Spoor  " + label, x, 2.9, 3.008, 1.752, 0.243, white, pi)
    for t in range(12):
        box(x, 0.108 + t * 0.176, 3.038, 1.954, 0.144, 0.069, "77828c" if t % 2 else "acaa99")
    for s in [-1, 1]:
        box(x + s * 1.11, 1.338, 3.036, 0.103, 2.67, 0.184, alu)
# Handrails down the city-side ramp.
for v in [-3.21, 1.953]:
    for i in range(17):
        u = -114.6 + 1.754 * i
        y = (-86 - u) * 0.135
        rod((u, y - 0.16, v), (u, y + 0.992, v), 0.036, alu)
        if i:
            for dh in [0.74, 1]:
                rod((u - 1.754, y + dh + 0.237, v), (u, y + dh, v), 0.034, alu)
# Glass stair frontage, slate fascia and four coloured sweeps in the
# east elevation. Sweeps stay flush with the solid wall above the doors.
box(-0.19, 4.994, -5.24, 0.434, 2.55, 17.58, slate)
box(-0.19, 2.327, -8.697, 0.433, 4.773, 10.64, slate)
box(-0.079, 3.04, 3.442, 0.582, 6.092, 0.339, iron)
for i in range(11):
    v = 3.142 - i * 0.611
    box(0.068, 5.092, v, 0.124, 2.256, 0.59, glass)
    box(0.149, 5.092, v, 0.075, 2.305, 0.047, alu)
box(0.137, 6.207, -5.2, 0.281, 0.189, 17.58, iron)
for i in range(7):
    v = -14 + 0.208 + i * 0.748
    box(0.162, 3.144, v, 0.134, 6.09, 0.698, glass if i % 2 else night)
    box(0.26, 3.144, v, 0.115, 6.249, 0.063, alu)
    box(0.256, 3.218, v, 0.091, 0.088, 0.765, alu)
for i, (col, end, rise) in enumerate(
    [("85bf20", -13.59, 4.609), ("f06d19", -11.67, 5.092), ("c91d75", -9.769, 5.594), ("1683cb", -7.815, 6.014)]
):

    def point(t, h):
        v = 3.266 + (end - 3.266) * t
        return (0.285 + i * 0.014, (rise * (1 - ((t - 0.315) / 0.685) ** 2)) + h, v)

    for k in range(40):
        t = k / 40
        add(
            [point(t, -0.156), point(t, 0.156), point(t + 0.025, 0.156), point(t + 0.025, -0.156)],
            [(0, 1, 2, 3)],
            col,
        )
box(0.185, 3.61, 0, 0.262, 0.44, 6.646, slate)
sign("Station   Leuven", 0.326, 3.633, 0, 3.14, 0.28, white, pi / 2)
# Stainless balustrade on the railway side.
for n in range(83):
    v = -14.01 + n * 0.212
    box(0.082, 6.804, v, 0.058, 1.127, 0.053, alu)
rod((0.086, 7.36, -14.12), (0.086, 7.36, 3.59), 0.078, alu)
# Two parapets above the lower square, fitted to the sides of the three
# adjoining road, footway and cycleway meshes. Each has a solid low sill.
for side, edge in enumerate(
    [
        [
            (31.38, -35.44, 29.56),
            (32.56, -28.17, 30),
            (33.7, -20.99, 30.50),
            (34.83, -13.74, 30.44),
            (36.03, -6.53, 30.25),
            (37.16, 0.72, 30.69),
        ],
        [
            (44.49, -40.11, 30.13),
            (45.78, -32.49, 30),
            (47.13, -24.86, 31.06),
            (48.42, -17.25, 30.81),
            (49.72, -9.63, 30.63),
            (51.07, -2, 30.81),
        ],
    ]
):
    for (x, z, h), (u, v, k) in zip(edge, edge[1:]):

        def along(t, r):
            return (x + t * (u - x) + (0.04 if side else -0.044), h + t * (k - h) + r - 24.8, z + t * (v - z))

        add([along(0, -0.344), along(1, -0.344), along(1, 0.182), along(0, 0.182)], [(0, 1, 2, 3)], "ad9c84")
        for j in range(39):
            t = j / 39
            rod(along(t, 0.171), along(t, 1.227), 0.028, alu, 5)
        for dh in [0.194, 1.235]:
            rod(along(0, dh), along(1, dh), 0.053, "d4d7d2")

# The south return climbs to the Martelarenlaan abutment.
for i in range(37):
    x = 16.09 + i * 0.497
    y = 0.14 + (i + 1) * 0.153
    box(x, y / 2, 1.993, 0.498, y, 4.31, "c6b69b")
    box(x - 0.204, y + 0.006, 1.993, 0.05, 0.024, 4.29, cream)
    if i % 2 == 0:
        rod((x, y, -0.106), (x, y + 0.973, -0.106), 0.034, alu)
rod((16.04, 1.251, -0.106), (34.064, 6.807, -0.106), 0.054, alu)
# Tapered pots and spreading palm leaves, away from the straight walking line.
for x, y, z in [(7.52, 0.03, -9.72), (16.46, 0.136, -14.13), (27.3, 0.692, -20.14)]:
    turned(x, y - 0.054, z, [(0, 0.466), (0.764, 0.579), (0.852, 0.579)], iron)
    turned(x, y + 0.778, z, [(0, 0.514), (0.04, 0.514)], "564735")
    turned(x, y + 0.764, z, [(0, 0.176), (1.2, 0.142), (1.5, 0.22)], "715539")
    for j in range(29):
        a = j * 2.4
        length = 1.86 - j * 0.041

        def leaf(t, b):
            v = length * t
            r = b * 0.118 * sin(pi * t)
            return (
                x + v * cos(a) + r * sin(a),
                y + 2.097 + (1.71 + j * 0.032) * t - (2.425 - 0.055 * j) * t * t - 0.078 * abs(b),
                z + v * sin(a) - r * cos(a),
            )

        for k in range(7):
            for b in (-1, 1):
                t = k / 7
                add(
                    [leaf(t, 0), leaf(t, b), leaf(t + 1 / 7, b), leaf(t + 1 / 7, 0)],
                    [(0, 1, 2, 3)],
                    ["506630", "30472b", "577438"][j % 3],
                )
# Free-standing cycle parking sign.
box(57.34, 3.319, -6.94, 0.09, 2.833, 0.09, alu)
box(57.34, 4.604, -6.94, 0.101, 0.718, 1.51, enamel)
for side in [-1, 1]:
    sign("P  Fietsen", 57.34 + side * 0.052, 4.604, -6.94, 1.27, 0.233, white, side * pi / 2)

save("Onderdoorgang")
bpy.ops.export_scene.gltf(
    filepath=str(out / "static/game/Benedenplein.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
