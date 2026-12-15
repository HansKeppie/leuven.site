"""Naamsestraat 22. Run in Blender with --factory-startup -b -P cities/leuven/bake/lakenhal.py"""

from pathlib import Path
import sys
import json
from math import atan2, cos, sin, pi, sqrt
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, sign, save, turned

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
out = Path(__file__).resolve().parents[1]
# Along the front from Krakenstraat to Zeelstraat, y=0 at the central threshold.
chalk, cream, ochre, sand = "cec0a3", "e7dec9", "ae946d", "b19f7d"
lead, wood, dark, bronze = "48474a", "503928", "242320", "946c42"
oak, slate, pane, light = "785535", "494e59", "39434b", "657582"
mid = 29.86


def floor(u):
    # Fit the five gate sills to the rendered Naamsestraat slope along line 2.
    return 0.54 - 0.0158 * u - 0.0155 * max(0, u - 26.8)


def quad(points, col):
    add(points, [tuple(range(len(points)))], col)


def line(points, r, col, n=5):
    for a, b in zip(points, points[1:]):
        rod(a, b, r, col, n)


def band(u, y, w, h, d, col):
    box(u, y, 0.03 + d / 2, w, h, d, col)


# Wall and iron sandstone courses, with buried footings down the slope.
box(mid, 8.205, -0.105, 59.72, 20.13, 0.37, chalk)
# Stone returns wrap the two chamfered street corners.
for u, z, depth in [(-0.36, -0.42, 0.97), (59.797, -0.219, 0.41)]:
    box(u, 8.207, z, 0.839, 20.13, depth, chalk)
    for y in [2.41, 5.61, 8.77, 17.45]:
        box(u, y, z, 0.911, 0.139, depth + 0.07, sand)
for y, h, d, col in [
    (1.98, 0.11, 0.082, sand),
    (4.33, 0.115, 0.069, ochre),
    (5.92, 0.17, 0.13, ochre),
    (6.09, 0.153, 0.211, cream),
    (8.88, 0.18, 0.125, sand),
    (9.05, 0.14, 0.229, cream),
    (9.24, 0.19, 0.16, chalk),
    (17.36, 0.25, 0.195, sand),
    (17.58, 0.198, 0.28, cream),
    (17.83, 0.321, 0.394, chalk),
    (18.07, 0.139, 0.456, sand),
]:
    band(mid, y, 59.78, h, d, col)


def glazing(u, y, w, h, z):
    box(u, y, z, w, h, 0.064, lead)
    for k in [-1, 1]:
        box(u + k * w * 0.238, y, z + 0.04, w * 0.43, h - 0.13, 0.041, pane)
    box(u, y, z + 0.052, 0.066, h, 0.095, dark)
    for i in range(-2, 3):
        box(u, y + 0.185 * h * i, z + 0.079, w, 0.037, 0.039, dark)


def bay(u):
    # The long lower sill passes between the shutters and the two lights.
    bottom = floor(u) + 0.27
    band(u, (bottom + 1.94) / 2, 1.81, 1.94 - bottom, 0.116, sand)
    band(u, (bottom + 1.94) / 2, 1.584, 1.94 - bottom, 0.138, wood)
    for i in range(13):
        box(
            u + (i - 6) * 0.116,
            (bottom + 1.94) / 2,
            0.18,
            0.105,
            1.94 - bottom,
            0.042,
            [oak, "644936", "70513c"][i % 3],
        )
    for y in [bottom + 0.24, 1.72]:
        box(u, y, 0.221, 1.48, 0.065, 0.037, dark)
    box(u, (bottom + 1.94) / 2, 0.212, 0.064, 1.94 - bottom, 0.062, wood)
    band(u, bottom - 0.044, 1.74, 0.083, 0.194, sand)
    band(u, 2.139, 2.94, 0.165, 0.29, cream)
    for side in [-1, 1]:
        glazing(u + side * 0.413, 3.151, 0.707, 1.812, 0.146)
        box(u + side * 0.849, 3.151, 0.167, 0.134, 1.96, 0.14, cream)
    box(u, 3.151, 0.168, 0.104, 1.92, 0.183, chalk)
    band(u, 4.15, 1.98, 0.189, 0.171, cream)
    for i in range(-4, 5):
        box(u + i * 0.208, 4.355, 0.138, 0.196, 0.199, 0.091, cream, -i * 0.054)


for u in [6.63, 9.49, 17.27, 20.14, 23.01, 25.88]:
    bay(u)
    bay(2 * mid - u)


# Build both the pointed stone arch and the timber fanlight from the same
# two circular arcs. The opening gets narrower above the transom.
def portal(u, central=False):
    base = floor(u)
    w = 1.715 if central else 1.371
    sill = base + 2.091
    rise = 2.274 if central else 2.71
    inset = (rise * rise - w * w) / (2 * w)
    r = inset + w

    def rim(gap, z):
        a = atan2(sqrt((r + gap) ** 2 - inset**2), inset)
        half = [((r + gap) * cos(a * i / 12) - inset, sill + (r + gap) * sin(a * i / 12), z) for i in range(13)]
        return [(u - j, h, d) for j, h, d in half] + [(u + j, h, d) for j, h, d in half[-2::-1]]

    for gap, z, col in [(0.197, 0.185, ochre), (0.126, 0.207, cream), (0.032, 0.221, dark)]:
        path = rim(gap, z)
        quad([(u - w - gap, base - 0.25, z)] + path + [(u + w + gap, base - 0.25, z)], col)
    for gap, z, rad, col in [(0.208, 0.24, 0.086, chalk), (0.119, 0.27, 0.044, sand), (0.042, 0.254, 0.049, cream)]:
        line(rim(gap, z), rad, col)
        for side in [-1, 1]:
            box(u + side * (w + gap), (base + sill) / 2, z, rad * 2, sill - base + 0.13, rad * 2, col)
    for i in range(1, 12):
        y = rise * i / 12
        half = sqrt(r * r - y * y) - inset
        box(u, sill + y, 0.259, half * 2, 0.031, 0.024, bronze if central else sand)
    for i in range(-8, 9):
        x = i * w / 9
        h = sqrt(r * r - (abs(x) + inset) ** 2)
        box(u + x, sill + h * 0.5, 0.269, 0.032, h, 0.028, bronze)
    for i in range(-1, 2):
        x = i * w * 0.56
        h = sqrt(r * r - (abs(x) + inset) ** 2)
        box(u + x, sill + h * 0.5, 0.291, 0.167 if i == 0 else 0.094, h, 0.091, oak)
    for side in [-1, 1]:
        box(u + side * w / 2, base + 1.017, 0.243, w - 0.031, 2.129, 0.048, wood)
        for i in range(9):
            box(
                u + side * (i + 0.5) * w / 9,
                base + 1.032,
                0.267,
                w / 9 - 0.012,
                2.093,
                0.043,
                [oak, "644530", "704c33"][i % 3],
            )
        for h in [0.318, 1.776]:
            box(u + side * 0.73 * w, base + h, 0.309, w * 0.48, 0.067, 0.041, dark)
        rod((u + side * 0.134, base + 0.917, 0.322), (u + side * 0.134, base + 1.238, 0.322), 0.033, bronze)
    box(u, sill, 0.283, 2 * w, 0.102, 0.136, oak)
    box(u, base + 0.014, 0.211, 2 * w + 0.318, 0.081, 0.361, sand)
    for side in [-1, 1]:
        x = u + side * (w + 0.527)
        box(x, 4.024, 0.185, 0.217, 4.193, 0.328, chalk)
        box(x, 4.024, 0.318, 0.106, 4.193, 0.115, cream)
        for h in [1.961, 5.944]:
            box(x, h, 0.214, 0.348, 0.181, 0.358, sand)
            box(x, h + 0.108, 0.243, 0.391, 0.103, 0.38, cream)
        turned(x, 1.584, 0.245, [(0, 0.046), (0.095, 0.116), (0.31, 0.185), (0.373, 0.163)], sand, 8)
        if not central:
            turned(x, 6.124, 0.233, [(0, 0.184), (0.663, 0.183), (1.227, 0.025)], cream, 4)
    if not central:
        turned(u, sill + rise + 0.24, 0.249, [(0, 0.073), (0.244, 0.185), (0.41, 0.084), (0.603, 0.02)], cream, 6)


for x in [13.66, 46.06, 56.31]:
    portal(x)
portal(mid, True)

# Carved cartouche, garland swags, tassels and cuffs above the central arch.
for side in [-1, 1]:

    def swag(t, i):
        return mid + side * (0.45 + 1.23 * t), 5.41 - 0.33 * t - 0.271 * sin(t * pi) + 0.083 * i, 0.231 + 0.013 * i

    for i in range(3):
        line([swag(k / 8, i) for k in range(9)], 0.06, sand if i == 0 else cream, 6)
    x, y, _ = swag(1, 0)
    turned(x, y - 0.39, 0.26, [(0, 0.102), (0.11, 0.141), (0.21, 0.036), (0.36, 0.085), (0.43, 0.066)], cream, 8)
    for a in range(5):
        h = a * pi / 4
        rod((x, y, 0.26), (x + 0.189 * cos(h), y + 0.192 * sin(h), 0.34), 0.067, chalk)
    for a in range(9):
        h = (a - 4) * pi / 8
        rod(
            (mid + 0.48 * cos(h) * side, 5.344 + 0.312 * sin(h), 0.365),
            (mid + 0.62 * cos(h) * side, 5.344 + 0.451 * sin(h), 0.331),
            0.094,
            cream,
            6,
        )
for i, (w, h, d, col) in enumerate(
    [(0.612, 0.4, 0.267, sand), (0.561, 0.348, 0.318, cream), (0.505, 0.291, 0.345, ochre)]
):
    quad([(mid + w * cos(j * pi / 12), 5.352 + h * sin(j * pi / 12), d) for j in range(24)], col)
for j, word in enumerate(["SAPIENTIA", "AEDIFICAVIT", "SIBI DOMUM"]):
    sign(word, mid, 5.477 - j * 0.119, 0.354, 0.692 if j != 1 else 0.813, 0.081, dark)
# The south doorway has a rectangular head with three blind niches.
band(3.43, 3.22, 3.44, 5.8, 0.133, sand)
band(3.43, 2.067, 2.604, 3.5, 0.185, wood)
for k in range(18):
    box(2.24 + 0.14 * k, 2.09, 0.239, 0.131, 3.475, 0.045, "483429" if k % 3 else wood)
for y in [1.057, 2.202, 3.55]:
    band(3.43, y, 2.55, 0.087, 0.266, dark)
for x in [1.88, 4.98]:
    band(x, 3.28, 0.25, 5.68, 0.22, cream)
for y in [3.91, 5.8]:
    band(3.43, y, 3.34, 0.182, 0.238, cream)
for x in [2.51, 3.43, 4.35]:
    band(x, 4.86, 0.788, 1.56, 0.166, chalk)
    line([(x - 0.372, 5.15, 0.231), (x, 5.58, 0.231), (x + 0.372, 5.15, 0.231)], 0.045, cream)

# The mitred arcade has a continuous spring line and alternating joints.
step = 59.72 / 31
for j in range(31):
    u = step * (j + 0.5)
    quad(
        [
            (u - step * 0.48, 6.17, 0.102),
            (u - step * 0.48, 7.53, 0.102),
            (u, 8.65, 0.102),
            (u + step * 0.48, 7.53, 0.102),
            (u + step * 0.48, 6.17, 0.102),
        ],
        sand,
    )
    for side in [-1, 1]:
        a = u + side * (step / 2 - 0.056)
        rod((u, 8.74, 0.176), (a, 7.522, 0.176), 0.113, cream, 6)
        rod((u, 8.42, 0.175), (a, 7.26, 0.175), 0.063, ochre, 6)
    if j > 0:
        a = u - step * 0.5
        box(a, 7.153, 0.183, 0.156, 1.906, 0.19, chalk)
        box(a, 7.51, 0.224, 0.321, 0.176, 0.266, cream)
        turned(a, 7.6, 0.184, [(0, 0.131), (0.7, 0.117), (1.2, 0.015)], cream, 4)


def window(u, bottom, top, w):
    # Half-ellipse upper light with a darker reveal set inside two mouldings.
    h = 0.695

    def rim(gap, z):
        return [
            (u - (w * 0.5 + gap) * cos(t * pi / 14), top - h + (h + gap) * sin(t * pi / 14), z) for t in range(15)
        ]

    for gap, z, col in [(0.325, 0.146, sand), (0.21, 0.178, cream), (0.044, 0.211, lead), (0, 0.228, pane)]:
        path = rim(gap, z)
        quad([(u - w * 0.5 - gap, bottom, z)] + path + [(u + w * 0.5 + gap, bottom, z)], col)
    for side in [-1, 1]:
        x = u + side * (w * 0.5 + 0.164)
        box(x, (bottom + top - h) * 0.5, 0.229, 0.264, top - h - bottom, 0.234, cream)
        box(x, top - h, 0.229, 0.349, 0.197, 0.327, chalk)
    for gap, z, r, col in [(0.172, 0.25, 0.124, cream), (0.337, 0.262, 0.064, ochre)]:
        line(rim(gap, z), r, col, 5)
    band(u, bottom, w + 0.55, 0.154, 0.318, cream)
    for i in range(-2, 3):
        a = i / 3
        high = top + h * (sqrt(1 - a * a) - 1)
        box(u + w * a / 2, (bottom + high) * 0.5, 0.259, 0.055, high - bottom, 0.084, dark)
    count = round((top - h - bottom) / 0.632)
    for j in range(1, count + 1):
        box(u, bottom + (top - h - bottom) * j / count, 0.261, w, 0.081, 0.073, dark)


for j in range(-5, 6):
    x = mid + j * 5.38
    window(x, 9.52, 16.63, 3.126)
    if j != 5:
        band(x + 2.69, 13.176, 1.201, 7.227, 0.113, cream)
        band(x + 2.69, 13.176, 0.947, 6.975, 0.132, chalk)
        band(x + 2.69, 16.225, 1.375, 0.192, 0.192, cream)
        band(x + 2.69, 9.623, 1.375, 0.177, 0.221, cream)
    if abs(j) >= 2:
        box(x, 18.963, 0.097, 5.396, 0.152, 0.338, cream)
        for k in range(-3, 4):
            turned(
                x + 0.726 * k,
                18.125,
                0.105,
                [(0, 0.116), (0.131, 0.091), (0.253, 0.121), (0.446, 0.069), (0.68, 0.079), (0.802, 0.112)],
                chalk,
                6,
            )
        box(x + 2.69, 18.495, 0.056, 0.48, 0.865, 0.422, chalk)
        box(x - 2.69, 18.495, 0.056, 0.48, 0.865, 0.422, chalk)

# The surface survey puts the ridge at 57.8 m. The existing city mesh
# reaches only 52.9 m. Follow the front two tiers of dormers in OMW 2025.
surfaces = []


def roof(points, colour=slate):
    quad(points, colour)
    for i in range(2, len(points)):
        surfaces.append([round(c * 1000) for pt in (points[0], points[i - 1], points[i]) for c in pt])


frontL = (0, 18.232, 0)
frontR = (59.72, 18.232, 0)
rearL = (3.91, 18.23, -20.3)
rearR = (63.01, 18.23, -20.3)
low = (11.82, 27.32, -10.15)
high = (51.49, 27.32, -10.15)
roof([frontL, frontR, high, low])
roof([rearL, low, high, rearR])
roof([frontL, low, rearL])
roof([rearR, high, frontR])
for a, b in [(low, high), (low, frontL), (low, rearL), (high, frontR), (high, rearR)]:
    rod(a, b, 0.091, lead, 6)


def dormer(u, d):
    y = 18.232 - d * (27.32 - 18.232) / 10.15
    box(u, y + 0.322, d - 0.735, 1.202, 1.267, 1.47, lead)
    box(u, y + 0.398, d + 0.014, 1.039, 1.073, 0.099, cream)
    box(u, y + 0.408, d + 0.081, 0.841, 0.861, 0.073, pane)
    box(u, y + 0.408, d + 0.149, 0.063, 0.87, 0.053, cream)
    box(u, y + 0.408, d + 0.148, 0.849, 0.077, 0.057, cream)
    for side in (-1, 1):
        a = u + side * 0.747
        roof([(u, y + 1.48, d + 0.22), (a, y + 0.952, d + 0.22), (a, y + 0.952, d - 1.09), (u, y + 1.48, d - 1.77)])
    quad([(u - 0.734, y + 0.942, d + 0.071), (u + 0.734, y + 0.942, d + 0.071), (u, y + 1.483, d + 0.071)], chalk)


for u in [7.03, 12.41, 17.79, 41.93, 47.31, 52.69]:
    dormer(u, -1.951)
for u in [10.33, 15.71, 44.01, 49.39]:
    dormer(u, -5.51)

# Break in the stone parapet. The front pediment sits over the three
# central lights. Its return dies into the surveyed hip behind the wall.
left = mid - 8.166
right = mid + 8.166
for z in [0.051, -10.15]:
    quad([(left, 17.4, z), (right, 17.4, z), (right, 24.501, z), (mid, 27.184, z), (left, 24.501, z)], chalk)
for a, b, h, g in [(left, mid, 24.501, 27.184), (mid, right, 27.184, 24.501)]:
    roof([(a, h, 0.051), (b, g, 0.051), (b, g, -10.15), (a, h, -10.15)], slate)
    rod((a, h, 0.21), (b, g, 0.21), 0.178, cream, 6)
    rod((a, h - 0.394, 0.171), (b, g - 0.394, 0.171), 0.113, sand, 6)
for a in [left, right]:
    quad([(a, 17.4, 0.051), (a, 24.501, 0.051), (a, 24.501, -10.15), (a, 17.4, -10.15)], chalk)
    band(a, 21.103, 0.54, 6.228, 0.291, cream)
    band(a, 24.083, 0.894, 0.446, 0.423, cream)
for j in [-1, 0, 1]:
    window(mid + j * 5.38, 18.491, 23.354, 2.896)
for j in [-1, 1]:
    band(mid + j * 2.69, 21.101, 0.831, 5.89, 0.237, cream)
band(mid, 24.439, 16.886, 0.216, 0.419, cream)
band(mid, 24.151, 16.572, 0.242, 0.303, sand)
for j in range(-1, 2):
    u = mid + j * 8.15
    turned(
        u,
        (27.184 if not j else 24.501),
        0.055,
        [(0, 0.214), (0.226, 0.172), (0.319, 0.068), (0.449, 0.113), (0.72, 0.18), (0.892, 0.106), (1, 0.028)],
        cream,
        8,
    )
(out.parents[1] / "shared/lakenhalRoof.json").write_text(json.dumps(surfaces, separators=(",", ":")) + "\n")
save("Lakenhal")
bpy.ops.export_scene.gltf(
    filepath=str(out / "static/game/Lakenhal.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
