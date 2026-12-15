"""A seated portrait on Grote Markt. Model in millimetres, Y up, audience at +Z.
Run in Blender with --factory-startup. No photographic textures or external assets.
"""

import sys
from pathlib import Path
from math import cos, sin, tau, pi, sqrt, exp, copysign
from random import Random

import bpy
from mathutils import Vector

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, vertices, box, loft, turned, rod, sign, oval, save

from guitar_performance import FINGER_TIPS, FRET, PICK, rig

bindings = {}
weights = []


def bind(bone, target=None, mix=0.0, end=None):
    """Continue from the last section of the current mesh."""
    start = weights[-1][1] if weights else 0
    weights.append((start, end or len(vertices), bone, target, mix))


def blend(source, target, count, factors):
    for factor in factors:
        bind(source, target, factor, (weights[-1][1] if weights else 0) + count)


bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(1398)


def reshape(first, fn):
    for i in range(first, len(vertices)):
        x, z, y = vertices[i]
        a, b, c = fn(x, y, -z)
        vertices[i] = (a, -c, b)


def finish(name):
    reshape(0, lambda x, y, z: (x * 0.001, y * 0.001, z * 0.001))
    if weights:
        assert weights[-1][1] == len(vertices)
        bindings[name] = weights.copy()
        weights.clear()
    save(name)


def sweep(path, radii, col, n=8):
    """Tapered round sections, with a continuous frame along the stroke."""
    path = list(map(Vector, path))
    vs = []
    faces = []
    v = None
    for i, p in enumerate(path):
        axis = (path[min(i + 1, len(path) - 1)] - path[max(0, i - 1)]).normalized()
        u = axis.orthogonal().normalized() if v is None else v.cross(axis).normalized()
        v = axis.cross(u)
        r = radii[i] if isinstance(radii, list) else radii
        rx, rz = r if isinstance(r, tuple) else (r, r)
        for k in range(n):
            vs.append(p + rx * cos(k * tau / n) * u + rz * sin(k * tau / n) * v)
            if i:
                a = (i - 1) * n + k
                b = (i - 1) * n + (k + 1) % n
                faces.append((a, b, b + n, a + n))
    add(vs, faces + [tuple(reversed(range(n))), tuple(range(len(vs) - n, len(vs)))], col, len(faces))


skin = "dfa183"
ink = "241916"
gold = "e3b959"


def portrait():
    # Sections through the chin, cheeks, orbits, temples and crown. The jaw
    # sweeps up at the ears. Broad planes carry a finer relief on the front.
    sections = [
        (-121, 9, 65, 41),
        (-118, 20, 75, 18),
        (-110, 33, 81, -6),
        (-97, 49, 79, -22),
        (-78, 59, 83, -43),
        (-58, 64, 84, -68),
        (-40, 68, 82, -81),
        (-24, 70, 83, -94),
        (-11, 70, 81, -98),
        (0, 69, 80, -99),
        (14, 68, 84, -99),
        (30, 70, 84, -96),
        (50, 69, 80, -89),
        (67, 65, 71, -77),
        (83, 56, 59, -66),
        (98, 36, 37, -49),
        (105, 10, 5, -18),
    ]
    vs = []
    faces = []
    shades = []

    # Interpolate every section more densely near the features.
    def g(x, y, s, t):
        return exp(-((x / s) ** 2 + (y / t) ** 2))

    def mix(a, b, f):
        return tuple(v + (w - v) * min(1, max(0, f)) for v, w in zip(a, b))

    n = 96
    for a, b in zip(sections, sections[1:]):
        steps = 7 if -110 <= a[0] < 67 else 3
        for j in range(steps):
            y, width, front, back = mix(a, b, j / steps)
            for k in range(n):
                t = k * tau / n
                x = width * sin(t)
                u = abs(x)
                h = cos(t)
                z = (back + front) * 0.5 + (front - back) * 0.5 * (h if h < 0 else h**0.66)
                tone = (225, 164, 136)
                if h > 0:
                    socket = g(u - 31, y, 21, 13)
                    cheek = g(u - 41, y + 30, 17, 17)
                    bridge = g(u, y + 19, 11, 30)
                    tip = g(u, y + 37, 13, 11)
                    crease = g(u - 25 + 0.55 * (y + 50), y + 53, 4.2, 17)
                    smile = g(u - 28, y + 62, 6, 6)
                    z += (
                        -8 * socket
                        + 6 * cheek
                        + 17 * bridge
                        + 15 * tip
                        + 9 * g(u - 12, y + 39, 7, 6)
                        + 4 * g(u - 31, y - 13, 24, 7)
                    )
                    z += (
                        2 * g(u, y + 67, 27, 9)
                        - 3 * crease
                        - 4 * smile
                        - 3 * g(u, y + 81, 22, 6)
                        + 2 * g(u, y + 101, 19, 12)
                    )
                    tone = mix(tone, (124, 69, 55), 0.54 * socket + 0.39 * crease + 0.74 * smile)
                    tone = mix(tone, (214, 113, 91), 0.32 * cheek + 0.38 * tip)
                    tone = mix(
                        tone, (154, 96, 79), 0.23 * g(u - 31, y + 10, 18, 4) + 0.52 * g(u - 15, y + 45, 12, 4)
                    )
                    # Eyelid fold, cheek planes and shallow forehead lines.
                    crease_y = y + 11 - 0.012 * (u - 31) ** 2
                    lid = g(u - 32, crease_y, 17, 1.9)
                    z += 1.3 * g(u - 32, y + 8, 15, 4) - 0.82 * lid
                    tone = mix(tone, (103, 60, 54), 0.44 * lid + 0.23 * g(u - 31, y - 7, 18, 2))
                    lines = sum(g(u, y - v + 0.0017 * u**2 + 0.42 * sin(x * 0.22), 40, 1.25) for v in [32, 42, 49])
                    z -= 0.44 * lines
                    tone = mix(tone, (140, 82, 60), 0.27 * lines + 0.21 * g(u - 3, y - 21, 2.1, 10))
                    tone = mix(tone, (154, 101, 83), 0.54 * g(u, y + 45, 16, 5))
                    # Moustache, short stubble and a darker patch below the lip.
                    patch = g(u, y + 82, 11, 7)
                    moustache = g(u, y + 53 + u * 0.065, 32, 8) + 0.44 * g(u - 30, y + 62, 7, 14)
                    beard = min(1, max(0, (-y - 91 + u * 0.51) / 19))
                    beard = max(beard, min(1, max(0, (u - 47 - y * 0.27 - 14) / 10)))
                    tone = mix(
                        tone,
                        (49, 40, 44),
                        (0.82 * patch + 0.74 * moustache + 0.51 * beard) * rng.uniform(0.71, 1.2),
                    )
                else:
                    tone = (190, 119, 94)
                shades.append(tuple((c / 255) ** 2.2 for c in tone) + (1.0,))
                vs.append((x, y, z))
                if len(vs) > n:
                    p = len(vs) - n - 1
                    q = p + 1 if k < n - 1 else p - n + 1
                    faces.append((p, q, q + n, p + n))
    add(vs, faces, skin, len(faces))
    for side in (-1, 1):

        def stroke(points, r, c, n=7):
            sweep([(side * x, y, z) for x, y, z in points], r, c, n)

        def bead(x, y, z, w, h, d, c, seg=10):
            oval(side * x, y, z, w, h, d, c, seg)

        # Ear shell, raised helix and concha.
        bead(71, -32, 3, 11, 24, 12, "d18b70")
        bead(76, -28, 11, 7, 16, 5, "b36c59")
        stroke(
            [(68, -20, 11), (77, -9, 12), (84, -10, 11), (85, -21, 8), (80, -39, 8), (74, -53, 7)],
            [3, 4, 3.3, 3, 2.4, 3.8],
            skin,
        )
        stroke([(73, -38, 15), (78, -28, 17), (73, -19, 16)], [3, 2, 1.7], skin)
        bead(70, -48, 8, 7, 9, 7, "dc977a")
        # Nose wings and nostrils, where the tip meets the cheek.
        bead(11, -39, 88, 8.4, 6.5, 9.3, "d19579")
        bead(10, -43, 95, 4.9, 1.9, 3.1, "6f3a32")
        # Eyes set behind an upper lid and a fine dark lash line.
        bead(31, 0, 69, 15, 5, 7, "cdb7ab", 14)
        bead(30.5, 0.85, 75, 6.25, 5.18, 2.2, "452b26", 14)
        bead(30.5, 0.85, 76.8, 3.6, 4, 1, "211821")
        bead(30.5 - side * 1.6, 3, 77.7, 0.96, 0.92, 0.43, "fff5e3", 6)
        upper = [(15, -2, 76), (21, 3.4, 77.4), (28, 5.6, 78), (35, 5.4, 77), (41, 3, 73), (47, -1.3, 68)]
        stroke([(x, y + 1.35, z - 0.13) for x, y, z in upper], [1, 1.6, 2.3, 2.1, 1.6, 0.8], "c68268")
        stroke(upper, [0.7, 0.93, 1.25, 1.33, 1.07, 0.6], "4b2824")
        stroke(
            [(16, -2, 76), (22, -4, 76.4), (30, -5, 76), (38, -4.5, 73.6), (46, -1, 69)],
            [0.52, 1.23, 1.24, 1.19, 0.41],
            "c37a62",
        )
        stroke(
            [(10, 11, 88), (18, 14, 86), (28, 16, 83), (37, 16, 79), (48, 13, 70), (55, 9, 62)],
            [1.1, 3.3, 3.4, 2.9, 2, 0.4],
            "49302b",
        )
        # Browline glasses, translucent amber flecks at the hinges.
        rim = [
            (6, 7, 101),
            (11, 11, 103),
            (24, 13.4, 102),
            (46, 14.2, 98),
            (57, 13, 94),
            (62, 10, 92),
            (61, -4, 91),
            (58, -14, 91),
            (54, -18, 92),
            (47, -20, 94),
            (25, -21, 98),
            (17, -19, 100),
            (12, -14, 101),
            (6, 2, 103),
            (6, 7, 103),
        ]
        stroke(rim, [3, 2.7, 2.4, 2.4, 2.2, 3, 1.7, 1.65, 1.3, 1.11, 1.12, 1.53, 1.57, 2.3, 2.9], ink)
        stroke(
            [(59, 10, 92), (64, 10, 91), (67, 9, 86), (70, 5, 60), (73, -9, 9), (72, -24, -8)],
            [2.4, 3.3, 2.5, 2.1, 1.95, 1.5],
            ink,
        )
        stroke([(64, 10, 93), (66, 9, 87), (69, 7, 71)], [1.35, 1.28, 0.6], "bfaa92")
        stroke([(44, 14.6, 99.9), (52, 14.1, 97)], [0.38, 0.8], "b57942")
        # Cupid's bow, lifted corners, smile line.
        stroke(
            [(0, -64, 87), (7, -62.8, 86), (15, -63.9, 85), (23, -63, 81), (29, -62, 76)],
            [2.6, 3.3, 2.6, 1.8, 0.72],
            "a85550",
        )
        stroke(
            [(0, -69.3, 86), (7, -69, 86), (15, -68, 84), (23, -65, 81), (29, -62, 76)],
            [4, 3.96, 3, 1.9, 0.61],
            "d68176",
        )
        stroke(
            [(0, -66, 90), (8, -65.8, 89.3), (16, -65, 87), (23, -63.7, 83), (29, -62, 78)],
            [1.12, 1, 1.06, 1.01, 1.3],
            "672f31",
        )
    sweep([(-8, 7, 103), (0, 8, 104), (8, 7, 103)], 3.3, ink)
    oval(0, -38, 99, 10.5, 9.5, 10, "e1a389", 14)
    # A short taper at the temples and overlapping curved locks on the crown.
    rng.seed(477)

    def scalp(a, q):
        t = cos(a)
        # Recede above the temples, down into the short sideburns behind the frames.
        edge = 63 - 11 * sin(a) ** 2 - 63 * exp(-((max(t, 0) / 0.42) ** 3)) if t > 0 else -11 + 60 * t
        y = edge + (111 - edge) * sin(q)
        for low, high in zip(sections, sections[1:]):
            if low[0] <= y <= high[0]:
                _, width, front, back = mix(low, high, (y - low[0]) / (high[0] - low[0]))
                width += 5 + 5 * max(0, t)
                center = (back + front) * 0.5
                d = (front - back) * 0.5 + 7
                return (width * sin(a), y, center + d * (t if t < 0 else t**0.66))
        r = sqrt((111 - y) / 6)
        return (17 * r * sin(a), y, -6 + 18 * r * t)

    points = []
    faces = []
    for j in range(13):
        for i in range(48):
            points.append(scalp(i * tau / 48, j * 0.1298))
            if j:
                a = (j - 1) * 48 + i
                b = (j - 1) * 48 + (i + 1) % 48
                faces.append((a, b, b + 48, a + 48))
    add(points, faces, "342725", len(faces))
    for row in range(8):
        count = round(34 - 3.15 * row)
        for i in range(count):
            angle = tau * (i + rng.random() * 0.54) / count
            t = cos(angle)
            x, y, z = scalp(angle, (row + 0.49) / 8 * pi * 0.5)
            y += rng.uniform(-4, 4)
            r = (5 + min(1, max(0, (y - 8) / 55)) * 9) * rng.uniform(0.83, 1.18)
            col = rng.choice(
                ["27201f", "2f2525", "3a2e2a", "281f20", "251f22"] if y > 27 else ["463c3b", "594d48", "393032"]
            )
            oval(x, y, z, r, r * 1.08, r, col, 7)
            if -3 < y < 27 and abs(x) > 54:
                for k in range(4):
                    u = x + copysign(r * 0.9, x)
                    v = z + 4 * k - 6 + rng.uniform(-2, 2)
                    h = y + rng.uniform(-4, 4)
                    sweep(
                        [(u, h + 4, v), (u + copysign(1, x), h - 1, v - 1), (u - 0.34, h - 7, v - 2.6)],
                        [0.18, 0.54, 0.19],
                        rng.choice(["796959", "8e786f", "584741"]),
                        4,
                    )
            if y > 46:
                phase = rng.random() * tau
                path = []
                for j in range(10):
                    a = phase + j * 0.56
                    u = r * (0.27 + 0.54 * cos(a))
                    v = r * (0.81 + 0.42 * sin(a))
                    path.append(
                        (
                            x + u * t + v * sin(angle),
                            y + r * (0.55 * sin(a) + 0.082 * j),
                            z - u * sin(angle) + v * t,
                        )
                    )
                sweep(
                    path,
                    [1.6, 2.5, 2.6, 2.9, 3.3, 2.96, 2.61, 2.1, 1.7, 0.72],
                    rng.choice(["4a372f", "302322", "56453f", "241b1b"]),
                    4,
                )

    # Slight turn towards the listener, looking just above the soundboard.
    def look(x, y, z):
        x, z = 0.945 * x - 0.118 * z, 0.114 * x + 0.993 * z
        return (x - 0.028 * y, 1239 + 0.992 * y + 0.028 * x + 0.129 * z, 85 + 0.992 * z - 0.129 * y)

    reshape(0, look)
    bind("Gaze")
    finish("Portret")
    mesh = bpy.data.meshes["Portret"]
    colors = mesh.color_attributes.active_color.data
    for loop in mesh.loops:
        if loop.vertex_index < len(shades):
            colors[loop.index].color = shades[loop.vertex_index]


portrait()

navy = "344464"
trousers = "232f49"
ivory = "f5f4ed"
oxford = "773c25"


def panel(coords, col):
    add(coords, [tuple(range(len(coords)))], col)


def stool():
    # Bentwood bar stool, turned seat, four splayed legs and brass hoop.
    turned(0, 0, 0, [(405, 140), (417, 159), (424, 163), (439, 163), (447, 155), (449, 126)], "92542b", 32)
    turned(0, 0, 0, [(416, 160), (421, 161)], "d29249", 32)
    for i in range(4):
        t = tau * (i + 0.5) / 4

        def at(y):
            r = 196 - 0.18 * y
            return (r * sin(t), y, r * cos(t))

        sweep([at(y) for y in [1, 17, 95, 165, 182, 302, 395, 418]], [13, 15, 14, 18, 17, 16, 22, 23], "754121", 10)
        rod(at(-3), at(10), 15, ink)
    sweep([(167 * sin(tau * i / 32), 169, 167 * cos(tau * i / 32)) for i in range(33)], 8, "ba8954")
    finish("Kruk")


def sitter():
    # Two planted shoes. Right foot drawn back and heel tipped up a little.
    for sign in (-1, 1):
        right = sign < 0
        foot_x = -247 if right else 284
        foot_z = 314 if right else 511
        foot_y = 15 if right else 0
        start = len(vertices)

        def shoe(rows, c):
            loft([(0, y, z, w, d) for y, z, w, d in rows], c, 20)

        shoe([(0, 64, 55, 142), (9, 64, 56, 143), (16, 64, 57, 142)], "211a19")
        shoe([(16, 64, 57, 142), (21, 64, 58, 143), (25, 64, 55, 142)], "ae6841")
        shoe(
            [
                (25, 65, 56, 140),
                (38, 65, 56, 140),
                (52, 59, 54, 132),
                (60, 42, 52, 111),
                (78, 14, 47, 83),
                (106, -6, 42, 57),
                (110, -10, 42, 49),
            ],
            oxford,
        )
        for i in range(5):
            rod((-22, 68 + 7 * i, 124 - 12 * i), (22, 68 + 7 * i, 124 - 12 * i), 2.6, "4b251c", 6)
        sweep([(-46, 36, 140), (-33, 53, 142), (0, 61, 143), (33, 53, 142), (46, 36, 140)], 1.2, "ad6543")
        angle = sign * (0.39 if right else 0.27)
        reshape(
            start,
            lambda x, y, z: (
                foot_x + x * cos(angle) + z * sin(angle),
                foot_y + y - (0.09 * z if right else 0),
                foot_z + z * cos(angle) - x * sin(angle),
            ),
        )
        turned(foot_x, foot_y, foot_z, [(65, 41), (157, 42)], "202331")
        knee_x = -205 if right else 216
        knee_y = 488 if right else 461
        knee_z = 393 if right else 380

        def leg(f, r, w, d=0):
            return (
                foot_x + (knee_x - foot_x) * f,
                foot_y + 119 + f * (knee_y - foot_y - 119),
                foot_z + (knee_z - foot_z) * f + d,
                r,
                w,
            )

        loft(
            [
                leg(0, 53, 62),
                leg(0.018, 55, 61),
                leg(0.06, 51, 59, 3),
                leg(0.098, 57, 62, -4),
                leg(0.16, 51, 54),
                leg(0.35, 57, 65, -10),
                leg(0.58, 59, 67, -9),
                leg(0.78, 60, 63),
                leg(0.82, 63, 68, 4),
                leg(0.9, 64, 70),
                leg(1, 71, 76),
                leg(1.09, 63, 68),
                leg(1.14, 48, 52),
                leg(1.173, 26, 34),
                leg(1.18, 7, 15),
            ],
            trousers,
            16,
        )
        start = len(vertices)
        # Thigh sections, from the seat towards the knee.
        loft(
            [
                (sign * 94, -83, 529, 77, 64),
                (sign * 91, 0, 539, 92, 95),
                (sign * 116, 138, 534, 89, 87),
                (sign * 156, 253, (knee_y + 529) * 0.5, 79, 79),
                (knee_x * 0.94, knee_z - 36, knee_y + 11, 72, 76),
                (knee_x, knee_z, knee_y, 73, 71),
                (knee_x, knee_z + 43, knee_y - 5, 58, 53),
                (knee_x, knee_z + 65, knee_y - 8, 43, 32),
                (knee_x, knee_z + 73, knee_y - 11, 13, 19),
            ],
            trousers,
            16,
        )
        reshape(start, lambda x, y, z: (-x, z, y))
    loft([(0, 450, 0, 130, 101), (0, 487, 0, 173, 124), (0, 560, 0, 181, 137), (0, 685, 0, 156, 111)], trousers)
    bind("Seat")
    # Tailored coat around a white collar, with notched lapels and a blue tie.
    loft(
        [
            (0, 511, -43, 159, 79),
            (0, 542, -20, 183, 120),
            (0, 644, 6, 171, 135),
            (0, 712, 12, 168, 122),
            (0, 769, 14, 166, 121),
            (0, 871, 26, 180, 123),
            (0, 958, 38, 201, 125),
            (0, 998, 44, 214, 119),
            (0, 1028, 47, 203, 104),
            (0, 1044, 46, 138, 98),
            (0, 1081, 38, 81, 76),
        ],
        navy,
        24,
    )
    loft([(0, 1020, 70, 78, 79), (0, 1106, 67, 62, 69), (0, 1177, 75, 56, 67)], "c68567")
    loft([(0, 1030, 65, 84, 86), (0, 1064, 63, 81, 82), (0, 1085, 60, 72, 78)], ivory)
    for s in (-1, 1):
        panel([(0, 802, 149), (s * 77, 1000, 168), (s * 68, 1067, 144), (0, 1064, 166)], "e5e8f4")
        panel([(0, 1064, 166), (s * 66, 1088, 114), (s * 64, 1065, 150)], ivory)
        panel([(0, 1064, 178), (s * 59, 1088, 121), (s * 66, 1014, 172), (s * 54, 1004, 179)], ivory)
        panel([(s * 64, 1084, 116), (s * 130, 1022, 136), (s * 91, 1015, 165), (s * 68, 1006, 171)], "455579")
        panel([(s * 70, 1051, 153), (s * 127, 995, 146), (-s * 12, 732, 151)], "425273")
        panel([(s * 70, 1051, 153), (-s * 12, 732, 151), (s * 67, 1000, 172)], "425273")
        sweep([(s * 70, 1051, 153), (s * 67, 1000, 173), (-s * 12, 732, 152)], [2.5, 3.8, 1.3], "61718a")
    # A folded four-in-hand knot and the hanging length of the tie.
    loft(
        [(0, 1013, 181, 17, 7), (0, 1037, 179, 28, 12), (0, 1051, 177, 31, 9), (0, 1058, 173, 21, 6)], "243455", 10
    )
    panel([(-16, 1017, 182), (16, 1017, 182), (24, 920, 175), (-3, 807, 158), (-27, 920, 175)], "1b2846")
    box(145, 916, 134, 74, 8, 7, "52627d", 0.077)
    for x in (136, 156):
        panel([(x - 17, 918, 133), (x + 2, 939, 128), (x + 24, 920, 124)], ivory)
    bind("Phrase")
    # Jacket sleeves meet at the elbows, with shirt cuffs at the wrists.
    sweep(
        [
            (-146, 964, 38),
            (-193, 966, 54),
            (-216, 960, 78),
            (-267, 961, 134),
            (-310, 941, 179),
            (-337, 931, 201),
            (-343, 936, 218),
            (-365, 928, 242),
            (-361, 923, 260),
            (-341, 910, 300),
            (-292, 877, 338),
            (-262, 856, 355),
            (-240, 844, 363),
        ],
        [69, 84, 81, 73, 67, 61, 67, 64, 66, 59, 52, 48, 46],
        navy,
        16,
    )
    blend("Phrase", "Pick", 16, [0, 0, 0, 0.01, 0.03, 0.05, 0.08, 0.12, 0.21, 0.39, 0.67, 0.84, 0.96])
    sweep([(-243, 845, 362), (-224, 832, 369)], [44, 40], ivory, 14)
    bind("Pick")
    sweep(
        [
            (134, 957, 31),
            (190, 962, 42),
            (214, 961, 47),
            (236, 911, 51),
            (249, 822, 47),
            (256, 753, 58),
            (266, 743, 62),
            (265, 720, 71),
            (265, 691, 89),
            (270, 686, 115),
            (277, 709, 157),
            (279, 731, 191),
            (282, 764, 238),
        ],
        [69, 84, 79, 74, 68, 60, 63, 64, 60, 57, 61, 56, 44],
        navy,
        16,
    )
    blend("Phrase", "Fret", 16, [0, 0, 0.01, 0.08, 0.17, 0.28, 0.32, 0.36, 0.41, 0.49, 0.65, 0.81, 0.98])
    sweep([(282, 761, 234), (282, 778, 255)], [42, 40], ivory, 14)
    bind("Fret")
    for i in range(3):
        oval(-273 - i * 13, 852 + 8 * i, 402 - 5 * i, 5.4, 6, 3, ink, 7)
        bind("Phrase", "Pick", 0.79 - 0.06 * i)
        oval(330 + i * 3, 744 - 9 * i, 215 - 13 * i, 5.6, 6, 3, ink, 7)
        bind("Phrase", "Fret", 0.9 - 0.058 * i)
    finish("BlauwPak")


stool()
sitter()


def guitar():
    # A steel string with a spruce soundboard, bound mahogany ribs and 650 mm scale.
    # Work in the plane of the soundboard, relative to the centre of its rosette.
    scale = 650
    saddle = -139
    nut = saddle + scale
    ebony = "31201b"
    pearl = "f7e5c1"
    bronze = "e8b872"
    silver = "dedace"
    outline = [
        (-325, 0),
        (-319, 68),
        (-292, 133),
        (-247, 176),
        (-181, 194),
        (-111, 186),
        (-59, 156),
        (-25, 137),
        (3, 132),
        (46, 144),
        (90, 148),
        (128, 132),
        (157, 95),
        (173, 40),
        (175, 0),
    ]

    def curve(i, t):
        p, q, r, s = outline[max(0, i - 1)], outline[i], outline[i + 1], outline[min(len(outline) - 1, i + 2)]
        return tuple(
            0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t**3)
            for a, b, c, d in zip(p, q, r, s)
        )

    rim = [curve(i, j / 4) for i in range(len(outline) - 1) for j in range(4)] + [outline[-1]]
    for i, ((x, y), (u, v)) in enumerate(zip(rim, rim[1:])):
        for side in (-1, 1):
            panel(
                [(x, 0, 0), (u, 0, 0), (u, side * v, 0), (x, side * y, 0)],
                ["df9d4f", "e3a656", "e4a95c", "e4a352", "e1a352", "e0a156"][i % 6],
            )
            panel([(x, 0, -103), (u, 0, -103), (u, side * v, -103), (x, side * y, -103)], "6e3522")
            for z, h, c in [(-104, 5, pearl), (-99, 94, "7e3b21"), (-5, 5, pearl)]:
                panel([(x, side * y, z), (u, side * v, z), (u, side * v, z + h), (x, side * y, z + h)], c)
    path = rim + [(x, -y) for x, y in reversed(rim[1:-1])] + [outline[0]]
    sweep([(x * 0.99, y * 0.983, 1) for x, y in path], 2.65, pearl, 6)
    sweep([(x * 0.965 - 2, y * 0.962, 1) for x, y in path], 1.3, "663818", 5)
    # Pickguard and soundhole.
    panel(
        [
            (-87, -42, 1),
            (-81, -72, 1),
            (-59, -101, 1),
            (-33, -105, 1),
            (24, -86, 1),
            (71, -46, 1),
            (28, -41, 1),
            (-19, -38, 1),
        ],
        "582419",
    )
    for radius, z, c in [
        (63, 1, ebony),
        (61, 1.3, pearl),
        (58, 1.6, "672c22"),
        (53, 1.9, pearl),
        (51, 2.1, ebony),
        (49, 2.4, "1c100c"),
    ]:
        rod((0, 0, 0), (0, 0, z), radius, c, 56)
    for i in range(32):
        a = tau * i / 32
        box(56 * cos(a), 56 * sin(a), 2.1, 3, 4, 1, "ebc480", a + 0.7)
    box(-152, 0, 4, 31, 154, 9, ebony)
    box(-159, 0, 5, 37, 93, 9, ebony)
    box(saddle, 0, 9, 4, 72, 5, pearl, 0.039)
    # Neck join, fretboard, binding, frets and pearl dot markers.
    box(175, 0, -42, 42, 52, 79, "814527")
    box(344, 0, -14, 344, 44, 28, "774028")
    rod((174, 0, -16), (506, 0, -16), 18, "784027", 14)
    box(288, 0, 3, 446, 55, 7, ebony)
    for side in (-1, 1):
        box(288, 27 * side, 2, 446, 2, 6, "e0b988")
    box(nut, 0, 6, 6, 55, 13, pearl)

    def fret(n):
        return saddle + scale * 2 ** (-n / 12)

    for i in range(1, 21):
        box(fret(i), 0, 7, 1.6, 54, 2, silver)
        if i in (3, 5, 7, 9, 12, 15, 17, 19):
            for dy in ([-10, 10] if i == 12 else [0]):
                rod(((fret(i - 1) + fret(i)) / 2, dy, 6), ((fret(i - 1) + fret(i)) / 2, dy, 7.3), 3.7, pearl, 10)
    box(587, 0, -13, 149, 67, 22, "6d3420")
    box(592, 0, -1, 142, 64, 5, ebony)
    box(643, 0, 2, 11, 11, 1, pearl, 0.785)
    for i in range(6):
        side = 1 if i < 3 else -1
        peg = 540 + 37 * min(i, 5 - i)
        offset = 2.5 - i
        oval(-156, offset * 10.4, 10, 3.8, 3.8, 3, pearl, 7)
        rod((peg, side * 20, -28), (peg, side * 20, 12), 6, gold, 10)
        rod((peg, side * 25, -15), (peg, side * 45, -15), 3.6, silver)
        oval(peg, side * 49, -15, 10, 6, 9, pearl, 8)
        sweep(
            [
                (-156, offset * 10.4, 11),
                (saddle, offset * 10.4, 12.5),
                (nut, offset * 7.9, 11.3),
                (peg, side * 20, 8),
            ],
            1.03 - i * 0.108,
            bronze if i < 3 else silver,
            5,
        )

    def place(x, y, z):
        return (-125 + x * cos(0.235) - y * sin(0.235), 774 + y * cos(0.235) + x * sin(0.235), 324 + z)

    reshape(0, place)
    bind("Phrase")
    finish("Gitaar")
    # Right thumb over the low D, three fingertips over the treble strings.
    sweep(
        [(-83, 79, 45), (-73, 69, 46), (-53, 46, 46), (-47, 30, 44), (-41, 15, 43)], [32, 34, 36, 33, 26], skin, 12
    )
    bind("Pick")
    sweep([(-57, 57, 38), (-34, 44, 32), (-5, 32, 25), (8, 25, 20), (11, 24, 18)], [17, 14, 12, 9, 6.8], skin, 10)
    blend("Pick", "Thumb", 10, [0, 0.2, 0.58, 0.92, 1])
    for i in range(4):
        u = -20 - i * 15
        h = -4 - i * 8
        sweep(
            [
                (u - 4, 24 + i * 2, 43),
                (u + 3, 5, 50),
                (u + 6, h - 3, 42),
                (u + 12, h - 6, 29),
                (u + 14, h, 18 + i * 0.9),
            ],
            [10, 10, 9, 8, 7.1],
            skin,
            8,
        )
        oval(u + 10, h - 6, 33, 4.7, 6, 3, "f3bd9e", 7)
        if i < 3:
            blend("Pick", PICK[i + 1], 8, [0, 0.18, 0.41, 0.83, 1])
            bind("Pick", PICK[i + 1], 0.75)
        else:
            bind("Pick")
    # The left hand wraps under the neck. Open D major, 0 0 0 2 3 2.
    sweep(
        [(392, -91, -67), (398, -77, -57), (415, -66, -42), (428, -52, -31), (430, -53, -22)],
        [34, 35, 41, 38, 33],
        skin,
        12,
    )
    sweep(
        [(415, -61, -52), (435, -21, -48), (442, 12, -41), (442, 29, -24), (437, 30, -17)],
        [17, 15, 13, 12, 9],
        skin,
        9,
    )
    bind("Fret")
    for i, (x, y) in enumerate(FINGER_TIPS):
        sweep(
            [(x - 6, -54, -21), (x - 7, -50, 9), (x - 3, -38, 28), (x, y - 9, 33), (x, y, 17)],
            [12.1, 10.2, 9.3, 8.5, 7.7],
            skin,
            9,
        )
        oval(x, y, 18, 7.2, 7.3, 7, skin, 8)
        oval(x, y - 6, 36, 5, 6.9, 3, "f7c5ad", 7)
        blend("Fret", FRET[i], 9, [0, 0.24, 0.61, 0.97, 1])
        bind(FRET[i])
    rod((417, -44, 16), (418, -40, 21), 10.75, "cc9e52", 10)
    reshape(0, place)
    bind("Fret", "Third", 0.39)
    finish("OpenD")


guitar()


def easel():
    # Oak tripod, adjustable brass pegs, deep green chalkboard with a gold rule.
    wood = "a16132"
    dark = "754021"
    chalk = "fff5d5"
    butter = "fed171"
    rod((0, -2, -362), (0, 1288, 0), 24, wood, 8)
    for side in (-1, 1):
        a = (side * 306, -2, 84)
        b = (side * 21, 1342, -18)
        rod(a, b, 24, wood, 6)
        rod(a, (side * 301, 21, 82), 25, ink, 6)
        for h in range(160, 427, 65):
            oval(side * (306 - 0.211 * h), h, 105 - 0.073 * h, 5, 5, 4, dark, 6)
    box(0, 1255, 6, 136, 32, 55, dark)
    for side in (-1, 1):
        oval(side * 44, 1255, 38, 10, 10, 5, gold)
    box(0, 436, 45, 810, 39, 132, wood)
    box(0, 433, 109, 818, 36, 16, "c38447")
    box(0, 814, 42, 764, 722, 48, dark)
    box(0, 814, 68, 722, 678, 15, "163635")
    for s in (-1, 1):
        box(370 * s, 814, 74, 20, 724, 24, wood)
        box(342 * s, 814, 77, 4, 616, 4, butter)
        box(0, 814 + 350 * s, 74, 727, 22, 25, "c38043")
        box(0, 814 + 318 * s, 77, 657, 4, 4, butter)
        for t in (-1, 1):
            box(s * 338, 814 + t * 314, 79, 16, 16, 4, butter, 0.785)
        box(173 * s, 1053, 79, 229, 4, 3, butter)
    # A quaver above the double meaning.
    for x, y in [(-23, 1031), (20, 1043)]:
        oval(x, y, 81, 16, 11, 3, butter, 10)
        box(x + 13, y + 30, 80, 7, 59, 3, butter)
    box(11, 1093, 80, 51, 13, 3, butter, 0.246)
    sign("DIT IS NIET", 0, 961, 80, 507, 67, chalk)
    sign("burgemeester", 0, 853, 80, 612, 85, chalk)
    sign("Mohamed", 0, 718, 80, 568, 99, butter)
    sign("Ridouani.", 0, 594, 80, 548, 102, butter)
    box(-236, 462, 94, 83, 12, 12, chalk, 0.03)
    finish("Schildersezel")


easel()
rig(bindings)

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Straatmuzikant.glb"),
    export_format="GLB",
    export_animation_mode="ACTIVE_ACTIONS",
    export_force_sampling=False,
    export_current_frame=False,
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
