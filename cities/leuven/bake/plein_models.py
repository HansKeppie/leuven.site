"""Blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/plein_models.py

Shared stonework on Martelarenplein. See ROAM.md for the photographic studies.
Dimensions are metres with the pavement at +Z, the wall at Z=0 and Y up.
"""

from math import sin, cos, pi, sqrt
from pathlib import Path
import sys
import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, loft, turned, oval, rod, save, vertices, move

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
chalk, limestone, inset, blue = "e9e2d2", "d3c4ad", "ad9d87", "746f66"
metal, slate, lead, brass = "303739", "475360", "89949a", "bd9755"
cream, frame, pane = "f9f4e4", "e5dfcd", "435e6c"


def fan(x, y, d, r, h, c, n=20):
    points = [(x + r * cos(j * pi / n), y + h * sin(j * pi / n), d) for j in range(n + 1)]
    add(points, [tuple(range(n + 1))], c)


def arc(x, y, z, w, h, r, c, a=0, b=pi, n=20):
    # A bent moulding with a half round bead along the perimeter.
    pts = []
    quads = []
    for j in range(n + 1):
        u = a + (b - a) * j / n
        for k in range(7):
            v = k * pi / 6
            pts.append((x + (w + r * cos(v)) * cos(u), y + (h + r * cos(v)) * sin(u), z + r * sin(v)))
            if k and j:
                i = len(pts) - 1
                quads.append((i - 8, i - 1, i, i - 7))
    add(pts, quads, c, len(quads))


def beading(x, y, z, w, count):
    for i in range(count):
        box(x + w * ((i + 0.5) / count - 0.5), y, z, w / count * 0.56, 0.09, 0.126, limestone)


def orb(x, y, z, r):
    turned(x, y, z, [(0, r), (0.12, r), (0.17, r * 0.61), (0.28, r * 0.55), (0.39, r * 0.77)], limestone)
    oval(x, y + 0.51, z, r * 0.84, r, r * 0.84, chalk)
    turned(x, y + 0.66, z, [(0, 0.073), (0.18, 0.022)], brass)


# The distinctive fanlights in the two hotel storeys. One bay, 1.86 m wide,
# reused with different proportions along the square and around the corners.
for arched in (True, False):
    frame_h = 1.89 if arched else 2.45
    box(0, frame_h * 0.5, 0.035, 1.62, frame_h, 0.075, metal)
    for k in range(3):
        x = (k - 1) * 0.52
        box(x, frame_h * 0.5, 0.079, 0.505, frame_h - 0.04, 0.019, [pane, "708691", "536a74"][k])
        for yy in [0.77, 1.56]:
            box(x, yy, 0.12, 0.554, 0.044, 0.08, cream)
        if not arched:
            box(x, 2.1, 0.105, 0.544, 0.042, 0.07, cream)
    for i in range(4):
        box((i - 1.5) * 0.51, frame_h * 0.5, 0.13, 0.057, frame_h, 0.11, frame)
    for s in (-1, 1):
        box(s * 0.895, frame_h * 0.5, 0.053, 0.155, frame_h, 0.215, limestone)
        box(s * 0.816, frame_h * 0.5, 0.159, 0.05, frame_h, 0.083, chalk)
        for t in range(3):
            box(s * 0.919, 0.29 + t * 0.66, 0.075, 0.252, 0.14, 0.196, chalk)
        box(s * 0.91, frame_h, 0.12, 0.31, 0.16, 0.29, chalk)
    box(0, 0, 0.139, 2.17, 0.145, 0.42, chalk)
    box(0, frame_h, 0.123, 1.66, 0.08, 0.105, cream)
    if arched:
        fan(0, frame_h, 0.067, 0.83, 0.642, pane)
        arc(0, frame_h, 0.106, 0.776, 0.596, 0.039, cream)
        arc(0, frame_h, 0.106, 0.348, 0.296, 0.032, cream)
        for j in range(1, 6):
            a = pi * j / 6
            rod(
                (0.35 * cos(a), frame_h + 0.3 * sin(a), 0.111),
                (0.77 * cos(a), frame_h + 0.593 * sin(a), 0.111),
                0.023,
                frame,
                5,
            )
        arc(0, frame_h, 0.040, 0.93, 0.758, 0.126, limestone)
        arc(0, frame_h, 0.134, 1.037, 0.847, 0.051, chalk)
        for j in (2, 4, 6):
            a = j * pi / 8
            box(0.926 * cos(a), frame_h + 0.752 * sin(a), 0.136, 0.206, 0.28, 0.138, chalk, a - pi / 2)
        box(0, frame_h + 0.761, 0.219, 0.184, 0.324, 0.14, cream)
    else:
        for i in range(2):
            box(
                0,
                frame_h + 0.09 + i * 0.148,
                0.10,
                2.039 + i * 0.2,
                0.154,
                0.219 + i * 0.077,
                limestone if not i else chalk,
            )
    save("Boog" if arched else "Kruisraam")

# Turned balusters and the projecting ledge over the awnings.
for k in range(8):
    turned(
        (k - 3.5) * 0.235,
        -0.58,
        0.164,
        [
            (0, 0.081),
            (0.086, 0.08),
            (0.127, 0.049),
            (0.20, 0.091),
            (0.242, 0.094),
            (0.36, 0.044),
            (0.411, 0.05),
            (0.448, 0.072),
            (0.512, 0.082),
        ],
        chalk,
        8,
    )
box(0, -0.619, 0.117, 2.091, 0.12, 0.399, limestone)
box(0, -0.694, 0.145, 2.187, 0.086, 0.474, chalk)
beading(0, -0.792, 0.136, 2.144, 12)
save("Balustrade")

# Egg-and-dart pediments over the two dormers at La Royale.
for kind in ("Royale", "Kolommen", "Nering"):
    round_top = kind != "Nering"
    width = 4.15
    box(0, 1.24, -0.56, width, 2.61, 1.13, "ab624c")
    for s in [-1, 1]:
        box(s * 1.928, 1.25, 0.069, 0.302, 2.6, 0.296, chalk)
        box(s * 1.953, 2.41, 0.138, 0.509, 0.25, 0.426, limestone)
        for j in range(3):
            box(s * 1.93, 0.538 + 0.57 * j, 0.216, 0.345, 0.056, 0.076, inset)
        arc(
            s * 3.377,
            1.717,
            0.022,
            1.271,
            1.343,
            0.157,
            limestone,
            pi if s == 1 else 1.5 * pi,
            1.5 * pi if s == 1 else 2 * pi,
        )
        arc(s * 3.409, 0.35, 0.167, 0.276, 0.276, 0.107, chalk, 0, 2 * pi)
        oval(s * 3.405, 0.352, 0.183, 0.156, 0.156, 0.138, inset)
    if round_top:
        fan(0, 2.52, 0.012, 2.068, 1.56, "a76452")
        fan(0, 2.52, -0.993, 2.068, 1.56, limestone)
        for j in range(18):

            def roof(i, z):
                return (2.083 * cos(i * pi / 18), 2.52 + 1.57 * sin(i * pi / 18), z)

            add([roof(j, 0), roof(j, -1), roof(j + 1, -1), roof(j + 1, 0)], [(0, 1, 2, 3)], slate)
        arc(0, 2.52, 0.05, 2.06, 1.55, 0.18, slate)
        arc(0, 2.52, 0.171, 1.98, 1.477, 0.092, limestone)
        arc(0, 2.52, 0.149, 1.72, 1.295, 0.06, chalk)
        for i in range(15):
            a = (i + 0.5) * pi / 15
            box(1.852 * cos(a), 2.53 + 1.381 * sin(a), 0.182, 0.126, 0.069, 0.124, inset, a - pi / 2)
        if kind == "Royale":
            fan(0, 3.027, 0.239, 0.526, 0.521, metal)
            box(0, 2.801, 0.237, 1.044, 0.438, 0.013, metal)
            arc(0, 3.027, 0.241, 0.543, 0.541, 0.102, chalk, 0, pi * 2)
            for i in range(8):
                a = i * pi / 4
                rod((0, 3.027, 0.273), (0.513 * cos(a), 3.027 + 0.51 * sin(a), 0.272), 0.028, cream)
            orb(0, 4.104, -0.245, 0.203)
        else:
            box(0, 2.51, 0.114, 4.47, 0.182, 0.386, limestone)
            for s in (-1, 1):
                arc(s * 0.804, 2.994, 0.198, 0.39, 0.272, 0.103, chalk, 0, pi * 2)
                oval(s * 0.321, 3.157, 0.19, 0.174, 0.259, 0.103, limestone)
            oval(0, 3.138, 0.29, 0.327, 0.422, 0.161, chalk)
    else:
        for s in (-1, 1):
            box(s * 1.043, 3.128, -0.24, 2.491, 0.222, 1.37, chalk, -s * 0.506)
        box(0, 2.56, 0.102, 4.663, 0.19, 0.47, limestone)
        add([(-2.01, 2.584, 0.052), (2.01, 2.584, 0.052), (0, 3.71, 0.052)], [(0, 1, 2)], chalk)
        orb(0, 3.7, -0.12, 0.19)
    save(kind)

# The two towers stand either side of the mouth of Bondgenotenlaan.
# La Royale has a closed drum, slim weather vane and three lights.
# Industrie has a square pediment, a vent in each roof face and an
# open lantern. Local zero on each tower is its own hotel cornice.
for hotel in ("Royale", "Industrie"):
    royal = hotel == "Royale"
    base = 2.64 if royal else 2.73
    center = -1.771
    box(0, base / 2, center, 3.65, base + 0.12, 3.7, limestone)
    for y, w, h, color in [
        (base - 0.21, 3.98, 0.158, lead),
        (base - 0.082, 4.14, 0.181, chalk),
        (base + 0.048, 4.19, 0.124, metal),
    ]:
        box(0, y, center, w, h, w, color)
    for side in range(4):
        start = len(vertices)
        for k in (-1, 1):
            box(k * 1.59, 1.24, 0.146, 0.414, 2.4, 0.182, chalk)
            for i in range(6):
                box(k * 1.613, 0.267 + i * 0.367, 0.23, 0.506, 0.052, 0.109, inset)
            box(k * 1.579, base - 0.377, 0.195, 0.631, 0.183, 0.35, limestone)
        if royal:
            for i in (-1, 0, 1):
                x = 0.861 * i
                box(x, 1.21, 0.121, 0.68, 1.37, 0.091, pane)
                for k in (-1, 1):
                    box(x + k * 0.356, 1.21, 0.205, 0.099, 1.418, 0.129, chalk)
                box(x, 1.21, 0.187, 0.041, 1.349, 0.073, cream)
                box(x, 1.47, 0.202, 0.699, 0.055, 0.079, cream)
                fan(x, 1.88, 0.159, 0.35, 0.32, pane)
                arc(x, 1.88, 0.186, 0.35, 0.32, 0.073, chalk)
        else:
            for k in (-1, 1):
                box(k * 0.593, 1.12, 0.166, 0.863, 1.82, 0.123, metal)
                box(k * 0.591, 1.122, 0.234, 0.734, 1.783, 0.127, pane)
                box(k * 0.6, 1.676, 0.338, 0.763, 0.072, 0.095, cream)
                box(k * 0.634, 2.426, 0.295, 1.621, 0.139, 0.411, chalk, -k * 0.303)
            box(0, 1.1, 0.284, 0.256, 2.227, 0.34, chalk)
            box(0, 2.126, 0.33, 2.994, 0.171, 0.469, limestone)
        beading(0, base - 0.313, 0.223, 3.4, 21)
        move(start, 0, 0, center, side * pi / 2)
        move(start, 1.771 * sin(side * pi / 2), 0, 1.771 * cos(side * pi / 2))
    rings = (
        [(0.1, 2.04), (0.38, 2.012), (1.05, 1.846), (1.741, 1.52), (2.193, 1.025), (2.584, 0.73)]
        if royal
        else [(0.1, 2.023), (0.6, 2.0), (1.37, 1.877), (2.013, 1.629), (2.655, 1.149), (3.081, 0.711)]
    )
    # Twelve sections, three to each side, with a folded lead
    # seam at each joint. Each tower has its own slate profile.
    for i in range(12):

        def joint(k, section):
            y, r = section
            a = k * pi / 6
            scale = r / max(abs(cos(a)), abs(sin(a)))
            return (scale * cos(a), base + y, center + scale * sin(a))

        for a, b in zip(rings, rings[1:]):
            add(
                [joint(i, a), joint(i, b), joint(i + 1, b), joint(i + 1, a)],
                [(0, 1, 2, 3)],
                slate if i % 2 else "404954",
            )
            rod(joint(i, a), joint(i, b), 0.026, lead, 5)
    for side in range(4):
        start = len(vertices)
        if royal:
            box(0, base + 1.26, 1.844, 0.61, 0.786, 0.36, slate)
            box(0, base + 1.25, 2.048, 0.394, 0.533, 0.049, metal)
            for k in (-1, 1):
                box(k * 0.171, base + 1.768, 1.835, 0.553, 0.116, 0.723, lead, -k * 0.637)
            box(0, base + 1.242, 2.093, 0.037, 0.5, 0.057, frame)
        else:
            box(0, base + 1.017, 1.91, 0.956, 1.172, 0.442, lead)
            box(0, base + 1.014, 2.171, 0.773, 1.017, 0.086, metal)
            box(0, base + 0.43, 2.062, 1.13, 0.124, 0.437, limestone)
        move(start, 0, 0, center, side * pi / 2)
    top = base + rings[-1][0]
    turned(0, top - 0.137, center, [(0, 0.906), (0.186, 0.961), (0.353, 0.794)], metal, 8)
    if royal:
        turned(0, top + 0.137, center, [(0, 0.695), (0.785, 0.716), (0.924, 0.832)], lead, 8)
    else:
        for i in range(8):
            a = i * pi / 4
            box(0.681 * cos(a), top + 0.577, center + 0.681 * sin(a), 0.108, 0.818, 0.106, metal)
    turned(
        0,
        top + 0.936,
        center,
        [(0, 0.884), (0.107, 0.883), (0.427, 0.738), (0.787, 0.489), (1.002, 0.172)],
        slate,
        8,
    )
    oval(0, top + 1.979, center, 0.127, 0.144, 0.127, brass)
    if royal:
        rod((0, top + 2.0, center), (0, top + 3.683, center), 0.041, metal)
        rod((-0.684, top + 3.211, center), (0.638, top + 3.211, center), 0.033, metal)
        add(
            [(-0.691, top + 3.211, center), (-0.401, top + 3.37, center), (-0.401, top + 3.061, center)],
            [(0, 1, 2)],
            brass,
        )
        box(0.45, top + 3.209, center, 0.337, 0.318, 0.053, lead)
    else:
        orb(0, top + 1.921, center, 0.172)
    save("Koepel" if royal else "Industriekoepel")

# Lead-capped dormers also turn the corner onto Bondgenotenlaan.
box(0, 0.847, -0.842, 1.674, 1.695, 1.724, slate)
box(0, 0.942, 0.084, 1.49, 1.404, 0.069, pane)
for x in [-0.794, 0, 0.794]:
    box(x, 0.863, 0.165, 0.123, 1.763, 0.209, chalk)
box(0, 0.146, 0.099, 1.945, 0.162, 0.329, limestone)
box(0, 1.619, 0.119, 1.862, 0.117, 0.274, frame)
fan(0, 1.681, 0.079, 0.81, 0.462, pane)
for v in (0.074, 0.206):
    arc(0, 1.689, v, 0.883, 0.521, 0.096, chalk if v > 0.2 else slate)
for i in range(12):

    def cap(t, z):
        return (0.916 * cos(t * pi / 12), 1.69 + 0.561 * sin(t * pi / 12), z)

    add([cap(i, 0.12), cap(i, -2.576), cap(i + 1, -2.576), cap(i + 1, 0.12)], [(0, 1, 2, 3)], slate)
save("Dakkapel")

# Hotel Malon. Low triangular pediment with a round recessed opening.
# Both cornices turn the corner. Neither projects over the adjoining roof.
add([(-3.01, 0, 0.064), (3.01, 0, 0.064), (0, 1.714, 0.064)], [(0, 1, 2)], limestone)
box(0, 0, 0.099, 6.34, 0.173, 0.463, chalk)
for k in [-1, 1]:
    box(k * 1.521, 0.847, 0.146, 3.586, 0.216, 0.504, chalk, -k * 0.51)
    box(k * 1.287, 0.766, 0.169, 2.944, 0.067, 0.201, inset, -k * 0.51)
arc(0, 0.693, 0.124, 0.324, 0.324, 0.069, chalk, 0, 2 * pi)
add(
    [(0.31 * cos(i * pi / 12), 0.693 + 0.31 * sin(i * pi / 12), 0.112) for i in range(24)],
    [tuple(range(24))],
    inset,
)
save("Fronton")

# Carved volutes, fruit and laurel leaves on the station pilasters.
for s in [-1, 1]:
    arc(s * 0.526, 0.85, 0.063, 0.254, 0.251, 0.086, limestone, 0, 2 * pi)
    oval(s * 0.526, 0.85, 0.137, 0.127, 0.133, 0.079, inset, 8)
    for i in range(6):
        x = s * (0.25 + 0.259 * sin(0.45 + i * 0.48))
        y = 0.68 - 0.223 * i
        rod((s * 0.19, 0.865, 0), (x, y, 0.141), 0.039, limestone, 6)
        oval(x, y, 0.155, 0.095, 0.152, 0.094, chalk, 7)
    for i in range(3):
        oval(s * (0.087 + 0.088 * i), 0.554 - 0.187 * i, 0.191, 0.092, 0.147, 0.105, limestone, 8)
box(0, 1.174, 0.121, 1.874, 0.139, 0.47, chalk)
beading(0, 1.056, 0.21, 1.724, 10)
save("Kapiteel")


# Draped limestone figures flanking the station shield. The sloped folds
# and shoulders maintain a silhouette from the Bondgenotenlaan approach.
def figure(x, y, z, height, sign):
    def p(u, v, d):
        return (x + sign * u * height, y + v * height, z + d * height)

    loft(
        [
            (*p(a, b, 0), c * height, d * height)
            for a, b, c, d in [
                (0, 0.025, 0.236, 0.153),
                (-0.009, 0.12, 0.197, 0.139),
                (-0.036, 0.31, 0.136, 0.096),
                (-0.019, 0.48, 0.111, 0.114),
                (0.009, 0.623, 0.108, 0.103),
                (0.01, 0.719, 0.161, 0.071),
                (0.035, 0.766, 0.061, 0.061),
            ]
        ],
        chalk,
    )
    for j in range(8):
        v = (j - 3.5) / 4
        rod(
            p(v * 0.204, 0.067, 0.133 * sqrt(1 - v * v)),
            p(v * 0.087, 0.521, 0.096 * sqrt(1 - v * v)),
            0.018 * height,
            limestone,
        )
    oval(*p(0.032, 0.845, 0), 0.075 * height, 0.104 * height, 0.092 * height, limestone)
    oval(*p(0.018, 0.904, -0.016), 0.081 * height, 0.072 * height, 0.084 * height, chalk)
    oval(*p(0.068, 0.84, 0.075), 0.027 * height, 0.026 * height, 0.026 * height, limestone, 7)
    for s in [-1, 1]:
        elbow = p(0.191 * s, 0.511, 0.071)
        rod(p(0.144 * s, 0.706, 0), elbow, 0.045 * height, limestone)
        rod(elbow, p(s * 0.079, 0.592, 0.121), 0.039 * height, chalk)
        oval(elbow[0], elbow[1], elbow[2], 0.046 * height, 0.055 * height, 0.045 * height, chalk, 8)


for sign in [-1, 1]:
    figure(1.67 * sign, 0, -0.035, 2.44, -sign)
    for i in range(4):
        oval(sign * (1.029 + i * 0.251), 0.201, -0.033, 0.333, 0.274, 0.247, limestone)
    arc(sign * 0.831, 0.592, 0.043, 0.373, 0.353, 0.152, limestone, 0, 2 * pi)
box(0, 0.82, -0.173, 1.713, 1.661, 0.724, limestone)
for j in range(3):
    box(0, 1.497 + j * 0.147, -0.163, 1.932 - 0.154 * j, 0.141, 0.931, chalk)
oval(0, 0.851, 0.156, 0.548, 0.68, 0.219, chalk)
for i in range(5):
    box(0.145 * (i - 2), 0.938, 0.383, 0.059, 0.767 - 0.04 * i, 0.059, inset)
figure(0, 1.857, -0.044, 1.979, 1)
save("Bekroning")

# Cast stone flower bowls flanking the entrances.
turned(
    0,
    -0.08,
    0,
    [(0, 0.508), (0.12, 0.558), (0.431, 0.73), (0.592, 0.799), (0.636, 0.812), (0.679, 0.767)],
    "615e55",
    24,
)
oval(0, 0.586, 0, 0.788, 0.353, 0.776, "476131")
for j in range(67):
    a = j * 2.39996
    d = 0.782 * sqrt((j + 0.5) / 67)
    y = 0.967 - 0.424 * d * d
    x = d * sin(a)
    z = d * cos(a)
    oval(x, y - 0.05, z, 0.148, 0.113, 0.113, ["658438", "546e34", "778d46"][j % 3], 6)
    oval(x, y + 0.067, z, 0.094, 0.069, 0.087, ["c73245", "f8ecd5", "e64655", "92243d"][j % 4], 6)
save("Bloembak")
bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Martelaren.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
