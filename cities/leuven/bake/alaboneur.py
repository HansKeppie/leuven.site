"""Herbert Hooverplein 26. The low wing ends beside the balcony.
blender -b --factory-startup --python cities/leuven/bake/alaboneur.py
"""
import sys
from math import cos, sin, hypot, pi
from pathlib import Path
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, sign, save, move

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

# Work from the joint with the apartments on the library side, then
# centre each batch on the street wall. Heights are relative to the kerb.
width, join = hypot(12.5625, 19.25), 12.7
door, eave, low = 14.22, 12.54, 4.48
brick, pale, sandstone, stone = "a85d44", "eeeada", "cebea2", "9c9b96"
iron, black, glass, canvas = "202126", "17191c", "395875", "23242a"
left = (2.53, 5.13, 7.73, 10.33)
right = (16.88, 19.29, 21.72)


def part(name):
    move(0, -width / 2, 0, 0)
    save("Alaboneur_" + name)


def strip(u, v, y, z, h, d, colour):
    box((u + v) / 2, y, z, v - u, h, d, colour)


for a, b, height in ((0, join, low), (join, width, eave)):
    strip(a, b, height / 2 - 0.3, 0.047, height + 0.6, 0.204, brick)
# A visibly stopped-up opening above the third window axis on each upper floor.
for y, h in ((5.277, 2.721), (9.27, 2.18)):
    box(right[1], y + h / 2, 0.158, 1.21, h, 0.044, "96553c")
part("Brick")

# Light masonry base, two distinct cornices and a stone band that turns
# the corner above the awning. Leave a space for the actual entrance.
for a, b in ((0, join), (15.74, width)):
    for i in range(3):
        strip(a, b, 0.126 + 0.195 * i, 0.16, 0.19, 0.117, sandstone)
    strip(a, b, -0.216, 0.158, 0.501, 0.119, stone)
for a, b, y in ((0, join, low), (join, width, eave)):
    strip(a, b, y - 0.225, 0.213, 0.122, 0.226, sandstone)
    n = round((b - a) * 2)
    for i in range(n):
        box(a + (i + 0.5) * (b - a) / n, y - 0.243, 0.291, 0.139, 0.224, 0.208, pale)
    strip(a, b, y - 0.097, 0.214, 0.141, 0.539, pale)
    strip(a, b, y - 0.012, 0.266, 0.068, 0.532, sandstone)
strip(15.71, width, 5.16, 0.205, 0.146, 0.251, stone)
for x in (0.068, join + 0.052, width - 0.058):
    top = low if x < 1 else eave
    rod((x, 0, 0.253), (x, top, 0.253), 0.054, "636164")


def frame(x, y, w, h, n, rows, middle, depth, colour):
    box(x, y + h / 2, depth - 0.013, w, h, 0.049, glass)
    for i in range(n + 1):
        m = 0.074 if i in (0, n) or i * 2 == n else 0.022
        box(x + (i / n - 0.5) * w, y + h / 2, depth + 0.043, m, h, 0.053, colour)
    for i in range(rows + 1):
        m = 0.083 if i in (0, rows, middle) else 0.024
        box(x, y + h * i / rows, depth + 0.049, w + 0.072, m, 0.053, colour)


for x in left + right:
    box(x, 1.947, 0.171, 1.411, 2.381, 0.053, iron)
    frame(x, 0.844, 1.272, 2.236, 4, 5, 3, 0.213, pale)
    box(x, 0.771, 0.242, 1.511, 0.119, 0.313, stone)

# The upper openings get progressively shorter. Keep the third bay blind
# even where it has the same lintel, sill and consoles as the other three.
for x in (door,) + right:
    for y, h in ((5.277, 2.721), (9.27, 2.18)):
        for s in (-1, 1):
            box(x + 0.634 * s, y + h - 0.074, 0.16, 0.275, 0.183, 0.11, sandstone)
            box(x + 0.563 * s, y - 0.185, 0.196, 0.138, 0.256, 0.182, sandstone)
        box(x, y + h + 0.072, 0.19, 1.429, 0.174, 0.193, sandstone)
        box(x, y - 0.073, 0.206, 1.446, 0.143, 0.309, stone)
        if x == right[1]:
            continue
        frame(x, y, 1.147, h, 2, 4 if y < 9 else 2, 3, 0.213, pale)
        if x != door or y > 9:
            box(x, y + 0.132, 0.353, 1.325, 0.026, 0.033, black)
            for i in range(-6, 7):
                box(x + 0.099 * i, y + 0.041, 0.347, 0.021, 0.183, 0.024, iron)

# White rusticated surround and three stone steps up to the black entry.
for i in range(3):
    box(door, 0.014 + i * 0.142, 0.297, 2.462, 0.157, 1.034 - i * 0.249, stone)
box(door, 2.404, 0.187, 2.326, 4.138, 0.062, black)
for s in (-1, 1):
    x = door + 1.271 * s
    box(x, 0.17, 0.221, 0.561, 1.122, 0.421, stone)
    for i in range(10):
        box(x, 0.944 + i * 0.374, 0.198, 0.527, 0.366, 0.376, pale)
    box(door + 1.061 * s, 2.371, 0.302, 0.119, 4.123, 0.211, sandstone)
    frame(door + 0.817 * s, 1.305, 0.287, 1.896, 2, 6, 6, 0.218, pale)
    frame(door + 0.817 * s, 3.431, 0.287, 0.856, 2, 3, 3, 0.218, pale)
    box(door + 0.817 * s, 0.875, 0.25, 0.345, 0.624, 0.075, iron)
    box(door + 0.591 * s, 1.874, 0.256, 0.096, 2.961, 0.054, black)
    for i in range(5):
        box(x, 4.51 + i * 0.077, 0.389 + i * 0.044, 0.255 + i * 0.03, 0.085, 0.202 + i * 0.114, pale)
    rod((door + 0.111 * s, 1.307, 0.325), (door + 0.111 * s, 1.874, 0.325), 0.016, stone)
frame(door, 3.431, 1.065, 0.856, 6, 3, 3, 0.218, pale)
box(door, 0.792, 0.239, 1.119, 0.761, 0.068, iron)
box(door, 2.21, 0.24, 0.055, 2.229, 0.081, black)
box(door, 4.625, 0.247, 2.165, 0.449, 0.252, pale)
box(door, 4.644, 0.35, 0.441, 0.487, 0.096, sandstone)
for i in range(3):
    box(door, 4.892 + i * 0.088, 0.408, 2.962 + 0.061 * i, 0.105, 0.598 + i * 0.194, pale)
part("Frame")

# Rounded wrought-iron balcony with repeated scrolls. Its posts and
# projecting slab stop before the first window over the right awning.
def bulge(u):
    return 0.856 - 0.107 * u * u


for side in (-1, 1):
    for y in (5.217, 6.108):
        rod((door + side * 1.473, y, 0.205), (door + side * 1.473, y, bulge(1.473)), 0.029, iron)
    for i in range(4):
        box(door + side * 1.472, 5.658, 0.231 + i * 0.112, 0.024, 0.909, 0.026, iron)
for i in range(15):
    u = -1.47 + i * 0.21
    box(door + u, 5.658, bulge(u), 0.024, 0.909, 0.026, iron)
    if i == 14:
        continue
    for y in (5.216, 5.361, 5.962, 6.106):
        rod((door + u, y, bulge(u)), (door + u + 0.21, y, bulge(u + 0.21)), 0.021, iron, 5)
    pts = []
    for j in range(15):
        for r in (0.078, 0.102):
            t = u + 0.105 + r * cos(pi * j / 7)
            pts.append((door + t, 5.66 + (r + 0.197) * sin(pi * j / 7), bulge(t)))
    add(pts, [(k, k + 1, k + 3, k + 2) for k in range(0, 28, 2)], iron)
    oval(door + u + 0.105, 5.661, bulge(u + 0.105), 0.05, 0.069, 0.021, black, 6)
part("Balcony")

# Retracted canopies with repeated heating units, poster frames and
# the pair of blue street plates near the corner.
awnings = [(0.131, 12.489), (15.83, width - 0.194)]
for a, b in awnings:
    strip(a, b, 3.406, 0.282, 0.156, 0.325, black)
    strip(a, b, 3.276, 0.418, 0.269, 0.061, canvas)
    strip(a, b, 3.415, 0.45, 0.039, 0.018, "454448")
for x in (0.953, 3.83, 6.43, 9.03, 11.77, 18.086, 20.498):
    box(x, 2.934, 0.199, 0.024, 0.673, 0.032, "aa8550")
    box(x, 2.648, 0.275, 0.156, 0.086, 0.218, iron)
    box(x, 2.631, 0.396, 0.768, 0.173, 0.224, black)
    for j in range(3):
        box(x, 2.574 + 0.043 * j, 0.515, 0.68, 0.012, 0.022, "634034")
    box(x, 2.245, 0.191, 0.111, 0.116, 0.101, iron)
for i, (x, y, w) in enumerate(((21.695, 4.294, 1.711), (21.695, 4.034, 1.304))):
    box(x, y, 0.198, w, 0.218, 0.085, "2f4063")
    box(x, y, 0.243, w - 0.038, 0.184, 0.013, pale)
    box(x, y, 0.253, w - 0.065, 0.162, 0.014, "2249a1")
part("Awning")

for k, x in enumerate((0.953, 3.83, 6.43, 9.03, 20.498)):
    # Graphic hints of seasonal posters. No event names or dates.
    for j in range(2 if k else 1):
        u = x + (0.248 if j else -0.248) if k else x
        w, h = (0.461, 0.656) if k else (0.782, 1.112)
        col = ("ebe5db", "3e3a72", "bd6559", "83a2ac", "e1b06b")[(k + j) % 5]
        box(u, 1.748, 0.176, w, h, 0.047, iron)
        box(u, 1.748, 0.202, w - 0.041, h - 0.045, 0.016, col)
        ink = "38314f" if col != "3e3a72" else "ece7d9"
        if k:
            box(u, 1.748, 0.222, 0.19, 0.208, 0.006, "db979c" if k != 2 else "6c4632", 0.356)
            oval(u - 0.061, 1.731, 0.229, 0.085, 0.097, 0.014, ink)
        else:
            for t in range(7):
                box(u, 1.532 + t * 0.071, 0.218, w * (0.532 if t % 2 else 0.669), 0.013, 0.007, ink)
        for t in (0.354, -0.337, -0.399):
            box(u, 1.748 + h * t, 0.218, w * (0.52 if t < -0.35 else 0.684), 0.021, 0.007, ink)
part("Posters")

# Coffee-coloured recess behind the thin central glass door.
box(door, 2.251, 0.225, 1.099, 2.189, 0.012, "3a2a23")
for j in range(3):
    box(door, 1.573 + j * 0.179, 0.236, 1.078, 0.036, 0.008, "7a4d39")
for s in (-1, 1):
    oval(door + 0.297 * s, 2.665, 0.24, 0.081, 0.045, 0.006, "e6b07f")
    box(door + 0.297 * s, 2.972, 0.24, 0.011, 0.522, 0.008, "34221b")
part("Counter")
box(door, 2.227, 0.264, 1.061, 2.132, 0.011, "ffffff")
part("Glas")

for a, b in awnings:
    sign("Alaboneur", (a + b) / 2, 3.272, 0.458, 1.251, 0.158, "f3eee6")
    for x in (a + 0.412, b - 0.412):
        sign("Stella", x - 0.021, 3.326, 0.458, 0.246, 0.073, pale)
        sign("Artois", x + 0.021, 3.233, 0.458, 0.25, 0.072, pale)
sign("26", door + 1.288, 1.624, 0.403, 0.214, 0.133, "4d4438")
sign("Herbert Hooverplein", 21.695, 4.294, 0.271, 1.456, 0.109, pale)
sign("Steënkarlisse", 21.695, 4.034, 0.271, 0.992, 0.109, pale)
part("Letters")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Alaboneur.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
