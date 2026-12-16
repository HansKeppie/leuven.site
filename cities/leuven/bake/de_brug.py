"""Frituur and Restaurant De Brug.

blender -b --factory-startup --python cities/leuven/bake/de_brug.py
"""

import sys
from itertools import pairwise
from math import atan2, cos, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(257)
cream, old, edge, stone, pale = "ede8d9", "d1c5b2", "b9aaa0", "8f9092", "e7e6df"
lead, zinc, blue, glass, sky = "35323a", "797c85", "243758", "566073", "738198"
shade, black, umber, wood, honey = "262226", "16181c", "4b3531", "74544a", "ac745a"
rust, brick, brick2, mortar = "965c4c", "843e31", "6d3932", "c29378"
white, dark, green = "eeeef2", "173933", "175449"
left, shop, split, end, bend = -19.968, -5.937, -1.146, 10.386, 13.4
level, back = -0.944, -10.711
side = (15.3, -2.219)
angle = atan2(13.704, 6.024)
eave, ridge, peak = 5.471, 8.084, -5.771


def finish(kind):
    # The long wall is .57 degrees off the old marker.
    move(0, 0, 0, 0, -0.01)
    save("DeBrug_" + kind)


def quad(pts, col):
    add(pts, [list(range(len(pts)))], col)


def wall(a, b, low, top, col, d=level, t=0.194):
    box((a + b) * 0.5, (low + top) * 0.5, d - t * 0.5, b - a, top - low, t, col)


def edge_wall(a, b, y, h, c):
    quad([(a[0], y, a[1]), (b[0], y, b[1]), (b[0], h, b[1]), (a[0], h, a[1])], c)


def frame(x, y, d, w, h, b, t, col):
    for k in (-1, 1):
        box(x + k * (w - b) / 2, y, d, b, h, t, col)
        box(x, y + k * (h - b) / 2, d, w - 2 * b, b, t, col)


def turn(u, v=0):
    return side[0] + u * cos(angle) + v * sin(angle), side[1] - u * sin(angle) + v * cos(angle)


def ray(a, b, y, r, col):
    rod((a[0], y, a[1]), (b[0], y, b[1]), r, col, 7)


# Keep the rear tile. The replacement top floors end just inside its flat roof.
# At this low elevation the brick needs the dry variant of the city's masonry.
wall(left, -10.406, -0.24, 2.904, brick2)
wall(left, -10.406, 2.904, 5.749, "c7926e")
wall(-10.406, -10.003, -0.241, 2.74, mortar)
wall(-8.955, shop, -0.241, 2.74, mortar)
wall(-10.406, shop, 2.74, 5.554, mortar)
wall(split, 2.534, -0.24, eave, "866052")
wall(3.522, end, -0.24, eave, "866052")
wall(2.534, 3.522, 2.243, eave, "866052")
wall(end, bend, -0.24, 5.923, rust)
for x, h, c in [(left, 5.749, "ba8868"), (shop, 5.799, "bd947c"), (split, eave, brick), (end, eave, rust)]:
    edge_wall((x, level), (x, back), -0.24 if x == left else 3.494, h, c)
for a, b, h, c in [(left, shop, 5.565, "936659"), (shop, split, 5.82, "997963"), (split, end, eave, brick)]:
    wall(a, b, 3.262, h, c, back, 0.14)
# Rounded brick return onto Vaartdijk. The first large opening in the
# curve is recessed below an inset upstairs window.
arc = [
    (bend, level),
    (13.917, -1.01),
    (14.245, -1.124),
    (14.49, -1.256),
    (14.853, -1.55),
    (15.162, -1.946),
    side,
]
for i, (a, b) in enumerate(pairwise(arc)):
    edge_wall(a, b, 2.411, 3.72, rust)
    edge_wall(a, b, 5.062, 6.411, rust)
    if i in (0, 5):
        edge_wall(a, b, -0.237, 2.411, rust)
        edge_wall(a, b, 3.72, 5.062, rust)
    for y in (2.415, 3.745, 5.08):
        ray(a, b, y, 0.033, "b9aaa0")
for a in [arc[1], arc[-2]]:
    b = (a[0] - 0.612, a[1] - 0.377)
    edge_wall(a, b, -0.17, 2.411, rust)
    edge_wall(a, b, 3.71, 5.141, rust)
edge_wall(turn(0), turn(11.997), -0.176, 5.931, rust)
edge_wall(turn(11.997), turn(14.971), -0.176, 3.73, rust)
edge_wall(turn(14.971), (18.367, -18.233), -0.15, 3.731, brick)
edge_wall((18.367, -18.233), (13.784, -14.634), -0.15, 3.731, brick)
edge_wall((13.784, -14.634), (end, back), 3.327, 5.931, brick)
# Higher red party wall meets the lower pitched restaurant roof.
for x, h in [(split, eave), (end, 5.934)]:
    quad([(x, h, level), (x, ridge + (x == end) * 0.712, peak), (x, h, back)], rust)
# The garage begins at the end of the angled gable.
a, b = turn(11.997), turn(11.997, -6.376)
edge_wall(a, b, 3.536, 5.927, brick)
q = turn(11.997, -3.19)
quad([(a[0], 5.927, a[1]), (q[0], 8.066, q[1]), (b[0], 5.927, b[1])], brick)
edge_wall(b, (end, back), 3.51, 5.933, brick)
finish("Arcade")

# The frituur spans the buff strip with the single paired light.
wall(shop, split, 2.305, 5.812, "d7bf9c")
wall(shop, -5.476, -0.276, 2.314, "d8c09f")
wall(-3.298, split, -0.276, 2.314, "d8c09f")
for _ in range(63):
    x = rng.uniform(-2.906, -1.217)
    y = rng.uniform(0.589, 2.348)
    size = rng.uniform(0.01, 0.056)
    box(
        x, y, level + 0.003, size, size * 0.723, 0.003, rng.choice(["d0b694", "e1cbb1", "c8b391"]), rng.random()
    )
finish("Render")


def pitch(a, b, c, d, lo, hi, col, far_ridge=None):
    quad([(a[0], lo, a[1]), (b[0], lo, b[1]), (c[0], far_ridge or hi, c[1]), (d[0], hi, d[1])], col)


# Two pitched roofs meet a flat roof over the frituur. The facing
# slope has raised tile seams, a dark gutter and individual ridge caps.
for lo, hi in [(level, peak), (back, peak)]:
    pitch((split, lo), (end, lo), (end, hi), (split, hi), eave, ridge, "6f6250")
    for j in range(1, 21):
        z = lo + (hi - lo) * j / 21
        y = eave + (ridge - eave) * j / 21
        ray((split, z), (end, z), y, 0.017, "514a42")
    if lo == level:
        for i in range(63):
            x = split + 0.105 + i * 0.182
            rod((x, eave, lo), (x, ridge, hi), 0.031, "958877", 5)
for j in range(27):
    x = split + 0.43 * j
    ray((x, peak), (x + 0.415, peak), ridge, 0.076, "695948")
# The side wing pitches towards the garage and over the rounded return.
for z in (0, -6.376):
    pitch(turn(0, z), turn(11.997, z), turn(11.997, -3.19), turn(0, -3.19), 5.928, 8.066, "61584b")
    for j in range(1, 14):
        d = z + (-3.19 - z) * j / 14
        ray(turn(0, d), turn(11.997, d), 5.928 + 2.138 * j / 14, 0.023, "766c61")
ray(turn(0, -3.19), turn(11.997, -3.19), 8.066, 0.084, "6b5b54")
c = turn(0, -3.19)
q = turn(11.997, -3.19)
pitch((end, level), (bend, level), c, (end, peak), 5.921, 8.79, "6d6256", 8.066)
pitch((end, back), turn(11.997, -6.376), q, (end, peak), 5.925, 8.79, "6d6256", 8.066)
quad([(end, 8.79, peak), (c[0], 8.066, c[1]), (q[0], 8.066, q[1])], "736658")
quad([(c[0], 8.066, c[1]), (bend, 5.921, level), (side[0], 5.928, side[1])], "78675e")
finish("Tile")
for x, u, h in [(left, -10.406, 5.749), (-10.406, shop, 5.554), (shop, split, 5.817)]:
    box((x + u) * 0.5, h, (level + back) * 0.5, u - x, 0.159, level - back + 0.129, "665e56")
    box((x + u) * 0.5, h - 0.061, level + 0.045, u - x + 0.083, 0.231, 0.204, lead)
box(-0.45, 7.939, peak - 0.181, 0.413, 1.52, 0.514, "714a40")
box(-0.45, 8.716, peak - 0.181, 0.473, 0.082, 0.586, "918573")
for a in [-0.532, -0.329]:
    rod((a, 8.726, peak - 0.182), (a, 8.855, peak - 0.182), 0.065, lead)
box(4.602, 5.437, level + 0.08, 11.882, 0.232, 0.273, "393238")
box(4.602, 5.562, level + 0.17, 11.89, 0.058, 0.161, lead)
rod((end, 5.913, level), (end, 8.791, peak), 0.104, white)
box(end, 8.643, peak, 0.279, 0.61, 0.296, old)
ray(turn(0, 0.026), turn(11.98, 0.026), 5.981, 0.136, lead)
for a, b in pairwise(arc):
    ray(a, b, 6.425, 0.106, lead)
for points, y in [
    ([turn(11.987), turn(14.973), (18.367, -18.233), (13.784, -14.634), turn(11.987, -6.376)], 3.73),
    (arc + [(c[0], c[1])], 6.411),
]:
    quad([(x, y, z) for x, z in points], "706b66")
finish("Roof")


def pane(x, y, w, h, d=level):
    box(x, y, d + 0.046, w - 0.061, h - 0.061, 0.036, rng.choice([glass, sky, "444c59"]))
    frame(x, y, d + 0.071, w, h, 0.066, 0.136, white)
    box(x, y - h / 2 - 0.022, d + 0.091, w + 0.132, 0.068, 0.229, zinc)


def strip(x, y, d, w, h, col):
    quad([(x + i * w, y + j * h, d) for i, j in [(-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5)]], col)


def shutter(x, y, w, h, d=level):
    box(x, y, d + 0.035, w, h, 0.058, "a6abb5")
    n = round(h / 0.074)
    for i in range(n):
        strip(
            x,
            y + h * ((i + 0.5) / n - 0.5),
            d + 0.085,
            w - 0.039,
            h / n - 0.006,
            rng.choice(["dbdce3", "dbdce1", "dedee1", "d8d9df"]),
        )
    for s in (-1, 1):
        box(x + s * (w / 2 - 0.026), y, d + 0.069, 0.052, h, 0.127, edge)
    box(x, y + h / 2, d + 0.081, w + 0.071, 0.108, 0.175, umber)


# Steel base, individual sill caps and header courses around the shutters.
for x0, x1 in [(shop, -5.476), (-3.298, 2.534), (3.522, bend)]:
    n = max(1, round((x1 - x0) / 1.104))
    for j in range(n):
        w = (x1 - x0) / n
        x = x0 + (j + 0.5) * w
        box(x, 0.204, level + 0.006, w - 0.012, 0.633, 0.096, rng.choice(["939193", "9b9ba0", "a6a4ab"]))
        box(x, 0.514, level + 0.056, w, 0.025, 0.02, zinc)
for x in [0.742, 5.602, 8.182]:
    box(x, 0.771, level + 0.065, 2.018, 0.07, 0.224, "706864")
    box(x, 2.289, level + 0.077, 2.165, 0.167, 0.185, umber)
    for j in range(23):
        box(
            x + (j - 11) * 0.087,
            2.288,
            level + 0.178,
            0.082,
            0.147,
            0.044,
            rng.choice([wood, "583830", "603f35"]),
        )
for x in (0.643, 3.116, 5.728, 8.373):
    for j in range(16):
        t = (j - 7.5) / 7.5
        box(
            x + t * 0.596,
            4.987 - 0.063 * t * t,
            level + 0.038,
            0.074,
            0.187,
            0.055,
            rng.choice([brick2, rust, umber]),
            -0.134 * t,
        )
    box(x, 3.647, level + 0.056, 1.178, 0.054, 0.204, stone)
finish("Sills")
for x, y in [(0.75, 1.512), (5.596, 1.514), (8.192, 1.523)]:
    shutter(x, y, 1.954, 1.424)
finish("Shutters")

# Rolling service opening and the printed notice fixed to the slats.
box(-4.387, 1.187, level - 0.254, 2.181, 2.324, 0.257, shade)
shutter(-4.387, 1.135, 2.179, 2.161, level - 0.123)
box(-4.387, 2.253, level + 0.007, 2.269, 0.161, 0.188, white)
for x in (-5.46, -3.316):
    box(x, 1.132, level + 0.019, 0.058, 2.161, 0.079, white)
box(-4.387, 0.071, level + 0.017, 2.246, 0.065, 0.377, zinc)
for x in (-5.053, -3.721):
    box(x, 0.337, level + 0.003, 0.078, 0.024, 0.021, zinc)
finish("Frituur")

# Letterbox and frosted door. The name rises in an arc on the glass.
box(3.028, 1.164, level - 0.127, 0.991, 2.188, 0.163, shade)
box(3.028, 1.141, level - 0.025, 0.961, 2.116, 0.094, white)
frame(3.028, 1.156, level + 0.021, 0.996, 2.209, 0.057, 0.118, white)
box(3.028, 1.392, level + 0.032, 0.809, 1.365, 0.044, "a3a6ac")
frame(3.028, 1.392, level + 0.063, 0.851, 1.412, 0.027, 0.037, "cbd1d9")
for j in range(4):
    box(3.028, 0.813 + 0.239 * j, level + 0.059, 0.799, 0.009, 0.009, "c4c6c8")
for k, letter in enumerate("DE BRUG"):
    if letter == " ":
        continue
    a = (k - 3) * 0.214
    i = len(vertices)
    sign(letter, 0, 0, 0, 0.068, 0.102, black)
    for n in range(i, len(vertices)):
        x, d, y = vertices[n]
        vertices[n] = (
            3.028 + 0.424 * sin(a) + x * cos(a) + y * sin(a),
            d - level - 0.081,
            1.473 + 0.425 * cos(a) - x * sin(a) + y * cos(a),
        )
box(3.028, 0.568, level + 0.076, 0.343, 0.088, 0.054, old)
box(3.028, 0.584, level + 0.107, 0.283, 0.026, 0.008, shade)
box(2.613, 0.999, level + 0.103, 0.032, 0.164, 0.061, zinc)
rod((2.614, 1.035, level + 0.143), (2.712, 1.035, level + 0.143), 0.014, lead, 6)
box(3.028, 0.085, level + 0.103, 1.073, 0.089, 0.455, "666568")
finish("Door")


# The small service menu hangs from two clips beside the opening. The
# restaurant list is wider. Rule marks stand in for rows of fine print.
def rows(x, y, d, w, h, n):
    box(x, y, d, w, h, 0.011, "e7dfd1")
    box(x, y + h * 0.394, d + 0.014, w * 0.401, h * 0.062, 0.008, shade)
    for i in range(n):
        yy = y + h * (0.286 - 0.654 * i / (n - 1))
        for t in (-1, 1):
            strip(x + w * t * 0.21, yy, d + 0.014, w * rng.uniform(0.162, 0.293), h * 0.015, lead)
            strip(x + w * (t * 0.21 + 0.178), yy, d + 0.014, w * 0.046, h * 0.018, lead)


rows(-4.387, 1.571, level - 0.029, 0.61, 0.381, 9)
for x, w in [(-2.917, 0.569), (4.134, 0.771)]:
    frame(x, 1.638, level + 0.117, w, 0.805, 0.045, 0.089, zinc)
    rows(x, 1.64, level + 0.1, w - 0.08, 0.736, 20)
    box(x, 2.081, level + 0.158, w + 0.176, 0.051, 0.286, stone)
    for t in (-1, 1):
        box(x + t * 0.169, 2.258, level + 0.078, 0.028, 0.331, 0.028, zinc)
finish("Menus")

# The sign is assembled from a long row of cream panels. A thin rail
# and individual clips run behind the three raised words.
board = level + 0.237
box(2.224, 2.946, level + 0.106, 16.371, 1.158, 0.213, "bdb5a8")
for i in range(7):
    box(
        shop + 1.166 + 2.332 * i,
        2.946,
        board - 0.026,
        2.324,
        1.154,
        0.052,
        rng.choice(["e3dccf", "e1dace", "e4dccf"]),
    )
for y in (2.371, 3.519):
    box(2.224, y, board, 16.373, 0.017, 0.041, "a09889")
box(2.224, 2.702, board + 0.012, 16.271, 0.017, 0.02, "c7bdad")
for x in [
    -5.819,
    -5.385,
    -3.867,
    -2.047,
    -1.207,
    -0.462,
    0.901,
    1.641,
    3.852,
    4.729,
    6.043,
    7.138,
    9.531,
    10.266,
]:
    box(x, 2.706, board + 0.032, 0.031, 0.042, 0.034, lead)
for x in [2.043, 4.097]:
    box(x, 2.471, board + 0.024, 0.106, 0.091, 0.058, zinc)
    box(x, 2.471, board + 0.061, 0.067, 0.054, 0.021, old)
for x in [1.883, 4.603, 7.082, 9.537]:
    box(x, 4.609, level + 0.045, 0.036, 1.517, 0.065, "4d3023")
box(4.911, 5.091, level + 0.098, 0.243, 0.189, 0.108, old)
finish("Fascia")

# Newsreader ExtraBold (OFL), from this repository's @fontsource dependency.
font = bpy.data.fonts.load(
    str(here.parents[2] / "node_modules/@fontsource/newsreader/files/newsreader-latin-800-normal.woff")
)


def raised(word, x, y, w, h, c):
    curve = bpy.data.curves.new("Raised letters", "FONT")
    curve.body = word
    curve.font = font
    curve.space_character = 1.112
    curve.resolution_u = 2
    curve.extrude = 0.044
    obj = bpy.data.objects.new("Letters", curve)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    mesh = obj.to_mesh()
    points = [p.co for p in mesh.vertices]
    u0, u1 = min(p.x for p in points), max(p.x for p in points)
    y0, y1 = min(p.y for p in points), max(p.y for p in points)
    section = [
        (
            x + w * ((p.x - u0) / (u1 - u0) - 0.5),
            y + h * ((p.y - y0) / (y1 - y0) - 0.5),
            board + 0.071 + 0.863 * p.z,
        )
        for p in points
    ]
    add(section, [list(p.vertices) for p in mesh.polygons], c)
    obj.to_mesh_clear()
    # The finer pale face sits inside the dark relief.
    curve.offset = -0.026
    curve.extrude = 0
    bpy.context.view_layer.update()
    mesh = obj.to_mesh()
    face = [
        (x + w * ((p.co.x - u0) / (u1 - u0) - 0.5), y + h * ((p.co.y - y0) / (y1 - y0) - 0.5), board + 0.112)
        for p in mesh.vertices
    ]
    add(face, [list(p.vertices) for p in mesh.polygons], "759486" if c == dark else "69727d")
    obj.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


raised("Frituur", -2.832, 2.862, 1.566, 0.346, "2f3444")
raised("De Brug", 3.167, 2.912, 2.789, 0.643, dark)
raised("Restaurant", 8.423, 2.854, 2.279, 0.339, dark)
finish("Letters")

# Four slightly arched windows and one paired sash on the buff house.
for x in (0.643, 3.116, 5.728, 8.373):
    pane(x, 4.261, 1.022, 1.19)
    for j in range(14):
        t = (j - 6.5) / 6.5
        box(x + t * 0.478, 4.834 + 0.047 * (1 - t * t), level + 0.086, 0.079, 0.089, 0.078, white, -0.146 * t)
pane(-4.029, 4.439, 1.166, 1.204)
box(-4.029, 4.439, level + 0.082, 0.072, 1.193, 0.088, white)
box(-4.293, 4.686, level + 0.087, 0.242, 0.029, 0.018, "f3d9a8")
finish("Upper")
# Cable along the two houses, downpipes and an empty projecting bracket.
for i in range(82):
    x = left + i * 0.239
    a = 3.63 + 0.032 * sin(3 * x) + 0.017 * cos(7 * x)
    b = 3.63 + 0.032 * sin(3 * (x + 0.239)) + 0.017 * cos(7 * (x + 0.239))
    rod((x, a, level + 0.092), (x + 0.239, b, level + 0.092), 0.017, black, 5)
for u in (split + 0.213, 10.293):
    for y, h, c in [(-0.022, 2.369, umber), (2.369, 5.155, zinc)]:
        rod((u, y, level + 0.083), (u, h, level + 0.083), 0.048, c)
    for y in (0.657, 2.171, 3.695, 5.12):
        rod((u, y, level + 0.083), (u, y + 0.043, level + 0.083), 0.057, lead)
    rod((u, 5.155, level + 0.083), (u + 0.083, 5.374, level + 0.177), 0.057, zinc)
for y in (4.115, 4.447):
    rod((10.108, y, level), (10.108, y, level + 0.531), 0.019, white)
for i in range(5):
    box(10.109, 4.281, level + 0.124 + i * 0.098, 0.029, 0.333, 0.018, cream)
for x, c in [(2.146, lead), (-5.824, zinc)]:
    box(x, 0.419, level + 0.202, 0.259, 0.813, 0.329, c)
    box(x, 0.835, level + 0.202, 0.281, 0.033, 0.357, zinc)
    box(x, 0.726, level + 0.386, 0.103, 0.057, 0.019, edge)
# Small side street plaque.
box(10.079, 2.134, level + 0.067, 0.873, 0.138, 0.047, "535c66")
sign("WIJGMAALSESTEENWEG", 10.079, 2.136, level + 0.097, 0.821, 0.056, white)
finish("Metal")

# The two neighbouring houses on the approach have very different
# sills, shutters and front doors. Both upper floors meet the flat roof.
for x, w in [(-18.326, 1.814), (-12.634, 2.036), (-9.272, 0.764), (-7.448, 1.404)]:
    shutter(x, 4.319, w, 1.269)
    box(x, 3.657, level + 0.114, w + 0.135, 0.078, 0.2, stone)
for x in (-17.869, -12.786):
    pane(x, 1.657, 1.837, 1.454)
    shutter(x, 2.102, 1.841, 0.534)
    box(x, 1.662, level + 0.078, 1.731, 0.041, 0.087, black)
shutter(-7.428, 1.549, 1.471, 1.337)
box(-7.429, 0.852, level + 0.054, 1.569, 0.078, 0.223, stone)
for x in (-15.227, -9.491):
    w = 1.481 if x < -11 else 1.046
    z = level + 0.011 if x < -11 else level - 0.219
    box(x, 1.263, z, w, 2.597, 0.109, shade)
    frame(x, 1.271, z + 0.089, w - 0.019, 2.367, 0.117, 0.127, umber)
    box(x, 0.067, level + 0.026, w, 0.13, 0.61, stone)
    if x < -11:
        for i in range(2):
            for j in range(5):
                box(x - 0.236 + i * 0.476, 0.474 + 0.397 * j, z + 0.078, 0.348, 0.299, 0.022, "777b81")
    else:
        for s in (-1, 1):
            box(x + s * 0.506, 1.247, level - 0.136, 0.039, 2.494, 0.312, umber)
            box(x + s * 0.166, 1.422, z + 0.081, 0.193, 1.303, 0.047, "3c3438")
            for t in (0, 0.075):
                frame(x + s * 0.166, 1.433, z + 0.115, 0.213 + t, 1.32 + t, 0.012, 0.014, zinc)
        box(x, 2.57, level - 0.122, w, 0.239, 0.293, umber)
    for i in range(2):
        box(x + w / 2 + 0.189, 1.019 + i * 0.283, level + 0.059, 0.174, 0.198, 0.107, lead)
        box(x + w / 2 + 0.189, 1.042 + i * 0.283, level + 0.116, 0.081, 0.037, 0.014, white)
    rod((x - 0.253, 1.153, z + 0.103), (x - 0.253, 1.153, z + 0.224), 0.019, stone)
for x0, x1, y in [(left, -10.405, 2.738), (-10.405, shop, 2.625), (-10.405, shop, 5.194)]:
    n = round((x1 - x0) / 0.087)
    for i in range(n):
        box(
            x0 + (i + 0.5) * (x1 - x0) / n,
            y,
            level + 0.032,
            0.081,
            0.194,
            0.04,
            rng.choice([mortar, "ad8168", "b78874"]),
        )
finish("Houses")

# Recess in the corner, then the return along Vaartdijk.
k = len(vertices)
for y, h in [(1.224, 2.327), (4.36, 1.286)]:
    box(0, y, -0.378, 1.742, h, 0.171, stone)
    if y < 2:
        shutter(0, y, 1.467, h, -0.273)
    else:
        pane(0, y, 1.431, h, -0.261)
    box(0, y - 0.5 * h, -0.116, 1.789, 0.123, 0.564, stone)
box(0, 5.785, 0.14, 1.89, 0.777, 0.313, "625550")
box(0, 5.785, 0.321, 1.862, 0.731, 0.051, black)
for y, w in [(5.66, 1.503), (5.914, 1.098)]:
    for j in range(31):
        if j % 7 != 4:
            box(-w / 2 + w * j / 31, y, 0.35, 0.017, rng.uniform(0.016, 0.109), 0.016, "965339")
move(k, 14.429, 0, -1.334, 0.581)
for y in (1.395, 4.405):
    shutter(12.32, y, 2.054, 1.634 if y < 2 else 1.232)
    box(12.321, y + 0.848 if y < 2 else y + 0.667, level + 0.064, 2.344, 0.116, 0.232, "ada49d")
    box(12.321, y - 0.827 if y < 2 else y - 0.683, level + 0.064, 2.342, 0.078, 0.216, stone)
wall(end, bend, -0.205, 0.554, stone, level + 0.049)
finish("Corner")

k = len(vertices)
for a, b in [(0, 10.232), (11.207, 11.89)]:
    box((a + b) / 2, 0.182, 0.049, b - a, 0.691, 0.068, "b0aaa3")
for x in (1.662, 4.713, 7.669):
    pane(x, 1.551, 2.513, 1.843, 0)
    if x < 2:
        shutter(x, 4.611, 2.511, 1.345, 0)
    else:
        pane(x, 4.601, 2.46, 1.389, 0)
        box(x, 4.61, 0.086, 0.091, 1.313, 0.118, white)
        for j in range(21):
            box(
                x - 1.093 + 0.107 * j,
                4.618,
                0.081,
                0.081,
                1.235,
                0.018,
                rng.choice(["aaa39c", "b7b2af", "999ba2"]),
            )
    for y in (2.538, 5.324):
        box(x, y, 0.081, 2.633, 0.131, 0.172, "aca498")
    box(x, 1.483, 0.075, 2.316, 0.089, 0.013, "9d9990")
    box(x, 0.96, 0.069, 2.181, 0.298, 0.012, "716c60")
shutter(10.718, 4.55, 0.911, 1.233, 0)
box(10.721, 1.312, 0.029, 0.985, 2.441, 0.062, white)
for x in [10.175, 11.267]:
    box(x, 1.304, 0.08, 0.093, 2.512, 0.202, "887366")
box(10.721, 2.572, 0.181, 1.318, 0.112, 0.491, stone)
box(10.721, 0.41, 0.087, 0.725, 0.073, 0.041, stone)
for y in [0.577, 0.763]:
    box(10.721, y, 0.082, 0.658, 0.029, 0.023, zinc)
box(10.721, 1.556, 0.07, 0.537, 1.351, 0.036, glass)
frame(10.721, 1.556, 0.084, 0.543, 1.369, 0.038, 0.061, zinc)
for i in (-1, 1):
    box(10.721, 1.556, 0.113, 0.028, 1.367, 0.041, black, 0.278 * i)
box(10.729, 0.047, 0.141, 1.21, 0.237, 0.387, stone)
rod((11.949, -0.164, 0.078), (11.949, 6.079, 0.078), 0.055, zinc)
k2 = len(vertices)
pane(0, 6.158, 0.721, 0.712, 0)
move(k2, 11.997, 0, -3.19, 1.570796)
for x in (10.02, 11.527):
    box(x, 1.344, 0.081, 0.259, 0.299, 0.15, lead)
for j in range(4):
    box(12.419 + j * 0.654, 1.337, 0.047, 0.641, 2.562, 0.084, "d4d3ce")
    box(12.419 + j * 0.654, 1.339, 0.095, 0.006, 2.48, 0.018, stone)
box(13.517, 2.751, 0.07, 2.867, 0.271, 0.236, zinc)
for y in (3.02, 5.861):
    box(5.97, y, 0.042, 11.881, 0.058, 0.182, "7b614d")
box(2.62, 3.466, 0.163, 4.349, 0.723, 0.049, cream)
sign("TUINTERRAS", 2.69, 3.459, 0.198, 3.865, 0.461, green)
box(0.855, 3.594, 0.207, 0.751, 0.159, 0.024, "61804c", 0.575)
sign("NIEUW", 0.874, 3.585, 0.226, 0.301, 0.073, white)
move(k, side[0], 0, side[1], angle)
finish("Vaartdijk")


# Rose-coloured band through the brick paving. It follows
# the changing camber rather than cutting across the kerb.
def ground(x, z):
    row0 = [0.018, 0.037, 0.085, 0.070, 0.054, 0.038, 0.022]
    row1 = [-0.018, 0.039, 0.088, 0.08, 0.064, 0.048, 0.032]
    i = min(5, max(0, int((x - 4) / 2)))
    f = min(1, max(0, (x - 4) / 2 - i))
    return sum((row[i] * (1 - f) + f * row[i + 1]) * k for row, k in [(row0, 1 - z * 0.5), (row1, z * 0.5)])


def paver(a, b, d, e, h, col):
    quad([(x, ground(x, z) + h, z) for x, z in [(a, d), (a, e), (b, e), (b, d)]], col)


for j in range(13):
    d = -0.959 + 0.216 * j
    start = left
    n = 72
    for i in range(n):
        endp = min(13.371, left + (i + 1 - 0.5 * (j % 2)) * 0.488)
        if endp <= start:
            break
        tone = (
            rng.choice(["a99892", "ad9792", "ae938d", "ac8b84"])
            if j >= 9
            else rng.choice(["918b82", "918a83", "948d86", "8f877e"])
        )
        paver(start, endp, d, d + 0.217, 0.026, tone)
        start = endp
for i in range(33):
    x = left + i * 1.011
    paver(x, x + 1.008, 1.851, 1.976, 0.037, rng.choice(["a59a8b", "b4a797"]))
finish("Footway")


# The parking post faces back along the street. A narrow edge sign is
# mounted against the house at the southern end of the run.
def plate(x, d, y, w, h, ang, col):
    k = len(vertices)
    box(0, y, 0, w, h, 0.067, zinc)
    box(0, y, 0.041, w - 0.032, h - 0.032, 0.019, white)
    box(0, y, 0.058, w - 0.057, h - 0.057, 0.019, col)
    move(k, x, 0, d, ang)


rod((9.317, 0.007, 1.874), (9.317, 2.733, 1.874), 0.044, "bc6f46", 10)
plate(9.317, 1.874, 2.315, 0.443, 0.748, 1.277, blue)
plate(9.317, 1.874, 1.808, 0.511, 0.197, 1.277, blue)
sign("P", 9.317 + 0.088, 2.315, 1.902, 0.288, 0.456, white, 1.277)
sign("MAX 2 U", 9.317 + 0.088, 1.808, 1.902, 0.378, 0.087, white, 1.277)
k = len(vertices)
rod((0, -0.076, 0), (0, 2.397, 0), 0.043, zinc)
box(0, 1.746, 0.038, 0.636, 0.451, 0.052, blue)
sign("Verhoogd", 0, 1.884, 0.074, 0.546, 0.086, white)
sign("Kruispunt", 0, 1.761, 0.074, 0.552, 0.085, white)
sign("75 m", 0, 1.608, 0.074, 0.292, 0.097, white)
for i, t in enumerate([0.423, 0.337]):
    quad(
        [
            (-t, 2.245 - 0.536 * t, 0.056 + i * 0.011),
            (t, 2.245 - 0.536 * t, 0.056 + i * 0.011),
            (0, 2.245 + 1.177 * t, 0.056 + i * 0.011),
        ],
        "8e2923" if i == 0 else white,
    )
box(0, 2.269, 0.083, 0.05, 0.22, 0.031, black)
box(0, 2.105, 0.083, 0.052, 0.054, 0.031, black)
move(k, -10.711, 0, -0.604, -0.994)
k = len(vertices)
rod((0, -0.011, 0), (0, 1.559, 0), 0.021, zinc)
for t, r, c in [(0, 0.179, zinc), (0.025, 0.167, "b6352e"), (0.045, 0.127, white)]:
    rod((0, 1.368, t), (0, 1.368, t + 0.027), r, c, 26)
for x in (-0.059, 0.059):
    rod((x, 1.344, 0.071), (x, 1.344, 0.083), 0.039, black, 13)
    rod((x, 1.344, 0.083), (x, 1.344, 0.088), 0.029, white, 13)
    rod((x, 1.344, 0.091), (x * 0.637, 1.409, 0.091), 0.007, black, 5)
    rod((x, 1.344, 0.091), (-x * 0.637, 1.409, 0.091), 0.007, black, 5)
move(k, 9.789, 0, -0.596, 0.959)
finish("Signs")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/DeBrug.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
