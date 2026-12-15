"""Wieringstraat 14 in July 2023.
blender -b --factory-startup --python cities/leuven/bake/wiering.py
"""

import sys
from math import cos, pi, sin
from pathlib import Path

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, save, sign, turned

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right, door, bay = -4.35, 4.44, -0.63, 2.185
brick, red = "b07655", "a76649"
sand, cream, grey, shade = "bea990", "e2d4bd", "98918a", "665e56"
oak, white, iron, glass = "683a26", "ece8df", "272323", "353538"


def panel(a, b, y, h, z, depth, c):
    box((a + b) / 2, (y + h) / 2, z, b - a, h - y, depth, c)


def arc(x, r, y, h, z, c, base=None, trim=0):
    # A segmented reveal around an arched opening, or the glass inside it.
    for i in range(16):

        def p(j, dr):
            t = pi * (j / 16 - 0.5)
            return (x + (r + dr) * sin(t), y + (h + dr) * cos(t))

        a, b = p(i, 0), p(i + 1, 0)
        if base is not None:
            add([(a[0], base, z), (b[0], base, z), (*b, z), (*a, z)], [(0, 1, 2, 3)], c)
        if trim:
            pts = [(*v, d) for d in (z - 0.095, z) for v in (a, b, p(i + 1, trim), p(i, trim))]
            add(pts, [(4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6)], c)


def window(x, w, base, y, h, z, frame=white):
    arc(x, w / 2, y, h, z + 0.053, frame, trim=0.058)
    for s in (-1, 1):
        box(x + s * (w + 0.062) / 2, (base + y) / 2, z + 0.015, 0.069, y - base, 0.082, frame)
    box(x, y - 0.32, z + 0.035, w, 0.079, 0.077, frame)
    box(x, (base + y - 0.32) / 2, z + 0.035, 0.053, y - 0.32 - base, 0.064, frame)
    box(x, base, z + 0.032, w + 0.12, 0.102, 0.107, frame)


# Keep the aperture through the brick and stone behind the iron leaves.
for a, b in [(left, door - 0.69), (door + 0.69, right)]:
    panel(a, b, 0.99, 3.68, 0.016, 0.248, brick)
panel(left, right, 3.68, 12.41, 0.016, 0.248, brick)
panel(0.35, 4.1, 4.4, 12.35, 0.124, 0.142, red)
save("Wiering_Arcade")

for a, b in [(left, door - 0.7), (door + 0.7, right)]:
    panel(a, b, -0.32, 1.35, 0.123, 0.338, grey)
    for y, h, d, c in [(0.69, 0.069, 0.349, shade), (0.735, 0.072, 0.385, sand), (1.323, 0.12, 0.438, cream)]:
        box((a + b) / 2, y, d / 2, b - a, h, d, c)
    for i in range(1, round(b - a)):
        box(a + i, 0.26, 0.293, 0.015, 0.88, 0.01, shade)
    for i in range(round(4 * (b - a))):
        box(a + 0.12 + i * 0.25, 1.012, 0.309, 0.032, 0.49, 0.032, sand)

for x in (-3.09, 2.54):
    box(x, 0.34, 0.301, 0.71, 0.42, 0.032, iron)
    for i in range(8):
        box(x - 0.298 + i * 0.085, 0.34, 0.323, 0.015, 0.4, 0.034, shade)
    for y in (0.22, 0.36, 0.48):
        box(x, y, 0.328, 0.68, 0.018, 0.02, shade)
for y, h, d, c in [
    (4.76, 0.18, 0.295, sand),
    (5.16, 0.11, 0.375, cream),
    (8.736, 0.14, 0.319, sand),
    (9.05, 0.132, 0.376, cream),
    (12.147, 0.11, 0.355, sand),
    (12.361, 0.237, 0.543, cream),
    (12.55, 0.09, 0.611, white),
]:
    panel(left, right, y - h / 2, y + h / 2, d / 2, d, c)
for i in range(31):
    box(left + 0.14 + 0.283 * i, 12.24, 0.354, 0.112, 0.183, 0.16, sand)

# The lower triple light stands below the curved first-floor bay.
lower = [
    (-2.968, 0.656, 3.484, 0.714),
    (door, 0.684, 3.65, 0.698),
    (1.014, 0.321, 3.573, 0.257),
    (bay, 0.736, 3.573, 0.349),
    (3.356, 0.321, 3.573, 0.257),
]
for x, r, y, h in lower:
    # The small arches spring from shared columns with narrower mouldings.
    rim = 0.058 if x > 0 else 0.142
    arc(x, r + 0.068, y, h, 0.349, sand, trim=rim)
    arc(x, r + 0.042 + rim, y, h, 0.389, cream, trim=0.044)
    for s in (-1, 1):
        lo = -0.202 if x == door else 1.314
        box(x + s * (r + 0.108), (lo + y) / 2, 0.217, 0.132, y - lo, 0.226, sand)
for x in (0.56, 1.395, 2.975, 3.81):
    turned(
        x,
        1.31,
        0.378,
        [
            (0, 0.091),
            (0.132, 0.108),
            (0.211, 0.075),
            (1.98, 0.068),
            (2.036, 0.096),
            (2.077, 0.129),
            (2.18, 0.118),
            (2.223, 0.154),
        ],
        sand,
        10,
    )
for x in (-2.968, door, bay):
    for y, h in [(7.588, 0.39), (11.214, 0.357)]:
        arc(x, 0.817, y, h, 0.326, sand, trim=0.096)
        arc(x, 0.901, y, h, 0.35, cream, trim=0.04)
        box(x, y + h + 0.064, 0.291, 0.156, 0.24, 0.14, cream)
        box(x, y - 2.443, 0.239, 1.957, 0.109, 0.307, cream)
save("Wiering_Limestone")

# Four rising treads disappear into the vestibule. One leaf sits open.
for i in range(4):
    box(door, 0.18 * i - 0.059, 0.277 - 0.278 * i, 1.419, 0.478, 0.294, grey)
    box(door, 0.18 * i + 0.166, 0.32 - 0.278 * i, 1.406, 0.052, 0.25, sand)
for s in (-1, 1):
    box(door + s * 0.72, 1.889, -0.401, 0.092, 3.91, 1.459, sand)
box(door, 2.24, -1.03, 1.495, 3.08, 0.14, "c2aa90")
# Recessed inner door. The light panels silhouette the wrought iron.
for s in (-1, 1):
    for y in (1.24, 2.38, 3.18):
        box(door + s * 0.327, y, -0.94, 0.552, 0.618 if y > 3 else 0.751, 0.035, "897762")
        box(door + s * 0.327, y, -0.916, 0.485, 0.538 if y > 3 else 0.66, 0.032, sand)
    for y in (1.72, 2.995):
        box(door + s * 0.327, y, -0.912, 0.601, 0.064, 0.06, cream)
box(door, 2.141, -0.883, 0.054, 2.824, 0.098, grey)
oval(door - 0.082, 1.715, -0.819, 0.05, 0.05, 0.054, "a77a31")
box(door, 3.687, -0.341, 1.405, 0.116, 1.16, shade)
box(door, 0.605, -0.782, 1.45, 0.242, 0.4, grey)
for s in (-1, 1):
    theta = 0.2 if s < 0 else 1.32

    def gate(u, y, s=s, theta=theta):
        return (door + s * (0.667 - u * cos(theta)), y, 0.283 - u * sin(theta))

    for u in (0.015, 0.135, 0.255, 0.375, 0.495, 0.645):
        rod(gate(u, 0.317), gate(u, 3.32), 0.025 if u < 0.03 or u > 0.63 else 0.014, iron, 6)
    for y in (0.39, 0.94, 2.533, 3.29):
        rod(gate(0, y), gate(0.662, y), 0.027, iron)
    for y0, size in [(1.12, 0.139), (2.899, 0.217)]:
        for flip in (-1, 1):
            last = None
            for i in range(21):
                t = i * pi / 9
                q = gate(0.313 + flip * (0.128 + 0.13 * (1 - i / 28) * cos(t)), y0 + size * (1 - i / 28) * sin(t))
                if last:
                    rod(last, q, 0.015, iron, 5)
                last = q
arc(door, 0.691, 3.639, 0.692, 0.229, iron, 3.27)
for i in range(9):
    t = (i / 8 - 0.5) * pi
    rod((door, 3.357, 0.245), (door + 0.626 * sin(t), 3.58 + 0.681 * cos(t), 0.245), 0.017, shade)
box(0.136, 1.51, 0.358, 0.16, 0.135, 0.05, white)
sign("14", 0.136, 1.51, 0.388, 0.112, 0.087, iron)
save("Wiering_Gate")


# A fan of facets gives the oriel and both rails a shared sweep.
def bow(t, y, offset=0):
    return (bay + 1.665 * sin(t), y, 0.164 + (0.915 + offset) * cos(t))


for x, r, y, h in lower:
    if x == door:
        continue
    arc(x, r, y, h, 0.186, glass, 1.37)
for x in (-2.968, door, bay):
    if x != bay:
        arc(x, 0.726, 7.588, 0.39, 0.2, glass, 5.21)
    arc(x, 0.726, 11.214, 0.357, 0.227, glass, 9.12)
arc(bay, 0.717, 13.984, 0.509, 0.633, glass, 12.82)
for i in range(9):
    a, b = [pi * (j / 9 - 0.5) for j in (i, i + 1)]
    add([bow(t, y, -0.066) for t, y in ((a, 5.56), (b, 5.56), (b, 8.556), (a, 8.556))], [(0, 1, 2, 3)], glass)
save("Wiering_Glass")

for x, r, y, h in lower:
    if x == door:
        continue
    arc(x, r, y, h, 0.242, oak, trim=0.071)
    for s in (-1, 1):
        box(x + s * (r - 0.014), (1.375 + y) / 2, 0.217, 0.071, y - 1.375, 0.084, oak)
    box(x, 1.399, 0.224, 2 * r, 0.084, 0.093, oak)
    box(x, y - 0.399, 0.221, 2 * r, 0.082, 0.084, oak)
for x in (-2.968, door, bay):
    if x != bay:
        window(x, 1.427, 5.234, 7.573, 0.392, 0.216)
    window(x, 1.431, 9.174, 11.203, 0.35, 0.231)
save("Wiering_Joinery")


def belt(y, h, d, c):
    for i in range(18):
        a, b = [pi * (j / 18 - 0.5) for j in (i, i + 1)]
        points = [p for elev in (y, y + h) for p in ((bay, elev, 0.121), bow(a, elev, d), bow(b, elev, d))]
        add(points, [(0, 1, 2), (5, 4, 3), (1, 4, 5, 2)], c)


for x in (0.873, 3.497):
    box(x, 4.405, 0.382, 0.27, 0.754, 0.485, sand)
    box(x, 4.774, 0.433, 0.343, 0.215, 0.581, cream)
    oval(x, 4.162, 0.625, 0.135, 0.158, 0.085, grey)
for y in (4.72, 8.514):
    belt(y, 0.185, 0.049, shade)
    belt(y + 0.175, 0.094, 0.099, cream)
    belt(y + 0.343, 0.043, 0.039, sand)
    for i in range(17):
        t = (i / 16 - 0.5) * pi * 0.924
        turned(
            *bow(t, y + 0.267),
            [
                (0, 0.062),
                (0.089, 0.058),
                (0.158, 0.033),
                (0.297, 0.072),
                (0.38, 0.057),
                (0.45, 0.032),
                (0.491, 0.058),
            ],
            sand,
            7,
        )
    belt(y + 0.748, 0.074, 0.057, sand)
    belt(y + 0.817, 0.075, 0.097, cream)
for i in range(9):
    a, b = [pi * (j / 9 - 0.5) for j in (i, i + 1)]
    for y in (5.652, 7.351, 8.289):
        rod(bow(a, y, -0.028), bow(b, y, -0.028), 0.043, white)
for i in range(10):
    t = (i / 9 - 0.5) * pi
    rod(bow(t, 5.583, -0.026), bow(t, 8.514, -0.026), 0.062 if i % 3 == 0 else 0.03, cream if i % 3 == 0 else white)
save("Wiering_Oriel")

# Mansard apron over the eaves. The generated roof continues behind it.
slate = "59565a"
for i in range(17):
    y, z = 12.52 + 0.146 * i, 0.451 - 0.024 * i
    add(
        [
            (x, Y, Z)
            for x, Y, Z in [(left, y, z), (right, y, z), (right, y + 0.16, z - 0.032), (left, y + 0.16, z - 0.032)]
        ],
        [(0, 1, 2, 3)],
        slate if i % 2 else "635e61",
    )
for x in (left, right):
    add([(x, 12.51, 0.46), (x, 15.013, 0.044), (x, 15.013, -0.356), (x, 12.51, -0.356)], [(0, 1, 2, 3)], red)
panel(left, right, 14.959, 15.086, -0.311, 0.796, slate)
panel(bay - 1.39, bay + 1.39, 12.33, 14.34, 0.193, 0.725, red)
arc(bay, 1.39, 14.31, 0.864, 0.552, red, 14.23)
arc(bay, 1.396, 14.31, 0.864, 0.597, cream, trim=0.131)
for s in (-1, 1):
    box(bay + s * 1.342, 13.417, 0.553, 0.116, 1.925, 0.192, sand)
    box(bay + s * 1.368, 14.347, 0.575, 0.247, 0.122, 0.247, cream)
window(bay, 1.434, 12.82, 13.984, 0.509, 0.633)
box(bay, 12.776, 0.639, 1.849, 0.137, 0.371, cream)
save("Wiering_Dormer")

# Surviving glass transfer and two empty menu holders below it.
sign("LUST", bay - 0.214, 2.095, 0.233, 0.452, 0.172, "38c3cc")
sign("TUINTERRAS", 0.995, 1.993, 0.234, 0.405, 0.063, white)
oval(bay, 1.778, 0.232, 0.478, 0.181, 0.009, "c9e6d6", 20)
oval(bay, 1.775, 0.242, 0.413, 0.125, 0.006, "68a589", 18)
for dx, y, r, c in [
    (-0.261, 1.854, 0.054, cream),
    (0.079, 1.782, 0.113, white),
    (0.259, 1.73, 0.063, glass),
    (-0.084, 1.695, 0.071, white),
]:
    oval(bay + dx, y, 0.254, r, r * 0.75, 0.007, c, 9)
for x in (1.143, 1.99):
    box(x, 1.003, 0.357, 0.604, 0.426, 0.074, iron)
    box(x, 1.003, 0.401, 0.541, 0.366, 0.022, white)
# The vacant left window and two board edges on the first floor.
box(-2.968, 2.248, 0.248, 0.917, 0.588, 0.048, "627fa0")
for s in (-1, 1):
    box(-2.968, 2.248 + s * 0.245, 0.278, 0.927, 0.064, 0.019, "de925a")
sign("TE HUUR", -2.968, 2.328, 0.295, 0.701, 0.11, white)
for x, c in [(-3.886, "bf4637"), (3.794, "6786a9")]:
    box(x, 5.944, 0.592, 0.038, 0.72, 0.865, c)
    for s in (-1, 1):
        for y in (5.67, 6.21):
            box(x + s * 0.021, y, 0.592, 0.011, 0.035, 0.851, white)
        sign("TE HUUR", x + s * 0.031, 5.992, 0.599, 0.631, 0.12, white, s * pi / 2)
save("Wiering_Decal")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Wiering14.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
