"""blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/characters/cyclists.py

Four street cyclists and the player's riding kit. One Blender skin in metres,
+X ahead and +Z to the rider's right in the game. A single bind pose lets the
game combine each passing cyclist and their bicycle into one draw call.
"""
from pathlib import Path
from math import cos, sin, pi
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from blender_mesh import colour

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
sides = (-1, 1)
hips = (-0.139, 1.019, 0)
pivots = {"Torso": hips, "Head": (0.098, 1.607, 0)}
for side in sides:
    for name, y in (("Arm", 1.443), ("Forearm", 1.180), ("Palm", 0.925)):
        pivots[name + str(side)] = (0.058, y, side * 0.181)
    for name, y in (("Thigh", 1.019), ("Shin", 0.596), ("Shoe", 0.173)):
        pivots[name + str(side)] = (-0.139, y, side * 0.118)


def blender(p):
    return p[0], -p[2], p[1]


# Keep the solved world axes independent. The coloured rings across a joint
# share vertices, with weights feathered from one pivot into the next.
skeleton = bpy.data.armatures.new("Commuter")
rig = bpy.data.objects.new("RiderRig", skeleton)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
for name, pivot in pivots.items():
    bone = skeleton.edit_bones.new(name)
    bone.head = blender(pivot)
    bone.tail = bone.head + Vector((0, 0, 0.14 if name in ("Head", "Torso") else -0.1))
bpy.ops.object.mode_set(mode="OBJECT")

vertices, faces, colours, weights = [], [], [], []


def save(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    paint = mesh.color_attributes.new(name="COLOR_0", type="BYTE_COLOR", domain="POINT")
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    groups = {bone: obj.vertex_groups.new(name=bone) for bone in pivots}
    for i, (ink, group) in enumerate(zip(colours, weights)):
        paint.data[i].color = colour(ink)
        for bone, fraction in group.items():
            if fraction > 0:
                groups[bone].add([i], fraction, "REPLACE")
    obj.modifiers.new("Anatomy", "ARMATURE").object = rig
    obj.parent = rig
    mesh.update()
    vertices.clear()
    faces.clear()
    colours.clear()
    weights.clear()


def skin(rings, ink, bind):
    start, n = len(vertices), len(rings[0])
    for row in rings:
        for p in row:
            vertices.append(blender(p))
            colours.append(ink)
            weights.append({bind: 1} if isinstance(bind, str) else bind(p))
    for k in range(len(rings) - 1):
        for i in range(n):
            a = start + n * k + i
            b = start + n * k + (i + 1) % n
            faces.append((a, a + n, b + n, b))
    faces.append(tuple(range(start, start + n)))
    faces.append(tuple(reversed(range(len(vertices) - n, len(vertices)))))


# Each section is (height, forward offset, depth, width[, sideways offset]).
# Squaring the section rounds the corners on bags, cuffs and the shoe last.
def loft(pos, sections, ink, bind, n=14, exponent=1, twist=0):
    x, y, z = pos

    def shape(w):
        return (-1 if w < 0 else 1) * abs(w) ** exponent

    def point(a, row):
        t, centre, depth, width, *offset = row
        px = centre + depth * shape(cos(a))
        pz = (offset[0] if offset else 0) + width * shape(sin(a))
        return x + px, y + t + twist * pz, z + pz

    skin([[point(i * 2 * pi / n, row) for i in range(n)] for row in sections], ink, bind)


def knot(pos, dims, ink, bind, n=9):
    a, b, d = dims
    loft(pos, [(b * sin(t), 0, a * cos(t), d * cos(t))
               for t in (-1.47, -0.77, -0.19, 0.41, 0.94, 1.47)], ink, bind, n)


def seam(path, radius, ink, bind, n=6):
    points = [Vector(q) for q in path]
    rings, normal = [], None
    for i, point in enumerate(points):
        tangent = (points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]).normalized()
        if normal is None:
            normal = tangent.orthogonal().normalized()
        normal = (normal - tangent * normal.dot(tangent)).normalized()
        across = normal.cross(tangent)
        r = radius[i] if isinstance(radius, list) else radius
        rings.append([point + r * (normal * cos(j * 2 * pi / n) + across * sin(j * 2 * pi / n))
                      for j in range(n)])
    skin(rings, ink, bind)


def blend(a, b, t):
    amount = max(0, min(1, t))
    return {a: 1 - amount, b: amount}


# Coat, accents, denim, complexion, hair, helmet, build.
palette = [
    ("cb492e", "f7cc85", "283747", "ad694b", "38221c", "243542", 1.06),
    ("355879", "aecee3", "75594a", "efb991", "854325", "f4e3bf", 0.90),
    ("e6a534", "343e48", "24354b", "874d37", "231919", "24424a", 0.96),
    ("387866", "f2d6ac", "474653", "edb795", "624034", "963d2a", 1.12),
    ("167e83", "fba337", "565859", "da9979", "2a221c", "174357", 1),
]
night, cream, reflect = "242733", "eee0c2", "dfe8df"


def shell(p, paint):
    x, y, z = p
    loft(p, [(-0.027, -0.021, 0.123, 0.102), (-0.012, -0.014, 0.14, 0.113),
             (0.012, -0.007, 0.143, 0.117), (0.074, -0.012, 0.108, 0.086),
             (0.097, -0.014, 0.052, 0.045)], night, "Head", 20)
    loft(p, [(-0.005, -0.014, 0.142, 0.116), (0.012, -0.007, 0.149, 0.12),
             (0.047, -0.009, 0.134, 0.114), (0.079, -0.008, 0.106, 0.089),
             (0.103, -0.01, 0.06, 0.05), (0.109, -0.01, 0.018, 0.014)], paint, "Head", 20)
    for side in sides:
        for j in (0, 1):
            t = side * (0.025 + 0.043 * j)
            seam([(x + a, y + b - j * 0.02, z + t) for a, b in
                  [(-0.099, 0.076), (-0.062, 0.097), (-0.009, 0.102), (0.07, 0.086),
                   (0.119 - j * 0.02, 0.054)]], [0.002, 0.009, 0.012, 0.011, 0.003], "131c25", "Head")
        # A Y strap passes in front of and behind the ear.
        seam([(x - 0.085, y, side * 0.093), (x, y - 0.108, side * 0.089),
              (x + 0.051, y - 0.015, side * 0.102)], 0.005, night, "Head")
        seam([(x, y - 0.108, side * 0.089), (x + 0.026, y - 0.161, side * 0.055),
              (x + 0.04, y - 0.169, 0)], 0.005, night, "Head")
        seam([(x + 0.045, y + 0.015, side * 0.115), (x - 0.034, y + 0.017, side * 0.12),
              (x - 0.075, y + 0.019, side * 0.108)], 0.0045, reflect, "Head")
    knot((x - 0.154, y + 0.012, 0), (0.01, 0.015, 0.031), "dc3a30", "Head")


def portrait(index):
    jacket, trim, denim, tone, hair, paint, size = palette[index]
    brow = "Head"
    x, y, _ = pivots[brow]
    x += 0.012
    width = (0.09, 0.081, 0.086, 0.096)[index]
    loft((x, y, 0), [(-0.063, 0.052, 0.033, 0.034), (-0.052, 0.031, 0.068, width * 0.66),
                     (-0.023, 0.019, 0.083, width * 0.87), (0.012, 0.01, 0.097, width * 0.96),
                     (0.043, 0.004, 0.105, width), (0.062, 0.002, 0.1, width * 0.97),
                     (0.079, 0.004, 0.104, width), (0.117, 0, 0.101, width),
                     (0.144, -0.008, 0.086, width * 0.81), (0.167, -0.01, 0.046, width * 0.5)],
         tone, brow, 22, 0.88)
    loft((x, y, 0), [(0.007, 0.104, 0.009, 0.013), (0.011, 0.112, 0.017, 0.019),
                     (0.023, 0.118, 0.016, 0.015), (0.05, 0.097, 0.013, 0.01),
                     (0.077, 0.102, 0.006, 0.009)], tone, brow, 10)
    seam([(x + 0.101, y - 0.012, -0.023), (x + 0.105, y - 0.016, 0),
          (x + 0.101, y - 0.012, 0.023)], [0.0015, 0.0042, 0.0015], "733e36", brow)
    for s in sides:
        knot((x + 0.001, y + 0.022, width * s), (0.017, 0.032, 0.013), tone, brow)
        knot((x + 0.008, y + 0.023, (width + 0.009) * s), (0.009, 0.016, 0.005), "a55e45", brow)
        knot((x + 0.097, y + 0.053, 0.037 * s), (0.004, 0.005, 0.013), "bab29e", brow)
        knot((x + 0.1, y + 0.053, 0.038 * s), (0.005, 0.005, 0.006), "36231d", brow, 7)
        seam([(x + 0.104, y + 0.067, s * 0.018), (x + 0.098, y + 0.072, s * 0.043),
              (x + 0.082, y + 0.067, s * 0.062)], [0.002, 0.005, 0.002], hair, brow)
        if index in (1, 3):
            seam([(x + 0.111, y + 0.05, s * 0.041), (x + 0.108, y + 0.065, s * 0.075),
                  (x, y + 0.055, s * 0.097)], 0.003, night, brow)
            seam([(x + 0.11, y + 0.051 + cos(i * pi / 6) * 0.018, s * (0.04 + sin(i * pi / 6) * 0.026))
                  for i in range(13)], 0.003, night, brow)
        if index == 0:
            seam([(x - 0.032, y + 0.09, s * 0.09), (x + 0.021, y, s * 0.081),
                  (x + 0.071, y - 0.04, s * 0.056), (x + 0.076, y - 0.058, 0)],
                 [0.019, 0.009, 0.012, 0.024], hair, brow)
        if index == 3:
            seam([(x + 0.116, y - 0.005, 0), (x + 0.1, y - 0.01, s * 0.023),
                  (x + 0.091, y - 0.019, s * 0.034)], [0.005, 0.009, 0.002], hair, brow)
    if index in (1, 3):
        seam([(x + 0.112, y + 0.059, s * 0.018) for s in sides], 0.003, night, brow)
    knot((x - 0.034, y + 0.084, 0), (0.092, 0.088, 0.105), hair, brow, 15)
    if index == 1:  # tucked auburn plait
        for j in range(7):
            knot((x - 0.116 - j * 0.012, y + 0.047 - j * 0.031, 0.01 * (-1) ** j),
                 (0.034 - j * 0.002, 0.042, 0.036 - 0.002 * j), hair if j != 5 else trim, brow)
    elif index == 2:
        for j in range(13):
            a = j * pi / 12
            knot((x - 0.091 * sin(a), y + 0.055 + 0.008 * cos(5 * a), 0.085 * cos(a)),
                 (0.034, 0.034, 0.03), hair, brow, 7)
    shell((x, y + 0.115, 0), paint)


def coat(index):
    cloth, trim, denim, tone, _, _, size = palette[index]
    bind = "Torso"
    # Tailor the waist along the 20 degree riding lean. A raised front
    # hem leaves clearance over a knee at the top of the stroke.
    def chest(t):
        return 0.39 * t - 0.139

    def panel(rows, ink):
        loft((0, 1.019, 0), [(t, chest(t), d * size, w * size) for t, d, w in rows], ink, bind, 18, 0.85)

    seam([(0.023, 1.408, 0), (0.075, 1.525, 0), (0.114, 1.616, 0)], [0.076, 0.061, 0.058], tone, bind, 14)
    panel([(0.018, 0.105, 0.134), (0.04, 0.123, 0.151), (0.07, 0.115, 0.141),
           (0.095, 0.124, 0.149), (0.105, 0.118, 0.145), (0.168, 0.117, 0.14),
           (0.265, 0.126, 0.149), (0.345, 0.13, 0.169), (0.408, 0.114, 0.191),
           (0.453, 0.097, 0.167), (0.476, 0.086, 0.108), (0.483, 0.071, 0.079)], cloth)
    panel([(-0.005, 0.142, 0.183), (0.023, 0.145, 0.186), (0.057, 0.129, 0.163)], night)
    panel([(0.453, 0.098, 0.144), (0.5, 0.091, 0.092), (0.521, 0.08, 0.086)], trim if index == 1 else cloth)
    if index in (0, 2):
        panel([(0.299, 0.131, 0.16), (0.342, 0.134, 0.173)], trim)
    if index == 3:
        panel([(0.36, 0.132, 0.18), (0.414, 0.117, 0.194), (0.45, 0.102, 0.173)], "25483e")
    seam([(chest(t) + r * size, 1.019 + t, 0) for t, r in
          [(0.04, 0.124), (0.16, 0.118), (0.304, 0.135), (0.35, 0.134), (0.465, 0.102), (0.51, 0.087)]],
         0.005, night, bind)
    # Piped seams on a roll-top, a short messenger pack, a striped pack
    # and a compact day bag. The back panel follows the shoulder line.
    bag = ("543834", "ae633c", "294750", "684435")[index]
    bottom = (1.116, 1.181, 1.147, 1.14)[index]
    h = (0.383, 0.26, 0.336, 0.306)[index]
    w = (0.147, 0.159, 0.136, 0.146)[index]

    def pack(t):
        return chest(bottom + t - 1.019) - 0.173 * size

    loft((0, bottom, 0), [(t, pack(t), r, d) for t, r, d in
                           [(0, 0.032, w * 0.88), (0.02, 0.069, w), (0.062, 0.075, w),
                            (h - 0.043, 0.067, w), (h - 0.01, 0.062, w), (h, 0.04, w * 0.79)]],
         bag, bind, 16, 0.42)
    for t, ink, height in [(0.043, trim, 0.106), (h - 0.105, reflect, 0.015)]:
        loft((0, bottom + t, 0), [(a, pack(t + a) - 0.074, r, w * 0.84) for a, r in
                                  [(0, 0.006), (height / 2, 0.019), (height, 0.008)]],
             ink, bind, 12, 0.34)
    for s in sides:
        seam([(pack(h - 0.045), bottom + h - 0.045, s * 0.095), (-0.006, 1.493, s * 0.122),
              (0.083, 1.495, s * 0.126), (0.123, 1.423, s * 0.137), (0.078, 1.344, s * 0.131),
              (-0.014, 1.246, s * 0.14), (pack(0.078), bottom + 0.078, s * 0.135)],
             [0.019, 0.021, 0.022, 0.02, 0.016, 0.016, 0.014], night, bind, 7)
        seam([(pack(t) - 0.074, bottom + t, s * w * 0.64) for t in (0.154, h - 0.044)],
             0.008, night, bind)


def sleeve(index, side):
    cloth, trim, denim, tone, _, _, size = palette[index]
    arm, forearm, palm = [part + str(side) for part in ("Arm", "Forearm", "Palm")]
    shoulder = pivots[arm]

    def arm_bind(p):
        t = shoulder[1] - p[1]
        if t < 0.06:
            return blend("Torso", arm, (t + 0.075) / 0.135)
        return blend(arm, forearm, (t - 0.211) / 0.106)

    # Close-set rings gather the cloth at the inside of the elbow.
    rows = [(0.065, 0, 0.028), (0.042, 0, 0.063), (0, 0, 0.074), (-0.045, 0, 0.072),
            (-0.126, 0, 0.061), (-0.184, 0, 0.057), (-0.206, -0.003, 0.062),
            (-0.217, -0.001, 0.055), (-0.229, -0.004, 0.059), (-0.246, -0.009, 0.054),
            (-0.261, -0.009, 0.053), (-0.279, -0.005, 0.056), (-0.292, 0, 0.051),
            (-0.307, -0.001, 0.055), (-0.339, 0, 0.052), (-0.403, 0, 0.042),
            (-0.412, 0.001, 0.047), (-0.423, 0, 0.039), (-0.451, 0, 0.036)]
    loft(shoulder, [(a, b, d * size, d * size) for a, b, d in reversed(rows)], cloth, arm_bind, 12)
    loft(shoulder, [(-0.47, 0, 0.033, 0.033), (-0.441, 0, 0.043, 0.043),
                    (-0.432, 0, 0.042, 0.042)], night, forearm, 12)
    loft(shoulder, [(-0.439, 0, 0.044, 0.044), (-0.431, 0, 0.044, 0.044)], reflect, forearm, 12)
    if index != 1:
        loft(shoulder, [(-0.142, 0, 0.062 * size, 0.062 * size), (-0.116, 0, 0.066 * size, 0.066 * size)],
             trim, arm, 12)
    loft(shoulder, [(-0.517, 0, 0.023, 0.023), (-0.485, 0, 0.028, 0.028),
                    (-0.449, 0, 0.029, 0.029)], tone, forearm, 10)


def hand(index, side):
    # The grips run diagonally back from the stem. Sweep each digit around
    # the 21 mm rubber cylinder, with the thumb opposing the fingers.
    palm = "Palm" + str(side)
    origin = Vector(pivots[palm])
    axis = Vector((-0.094, -0.005, 0.076 * side) if index == 4 else (-0.098, 0.013, 0.083 * side)).normalized()
    front = Vector((abs(axis.z), 0, -side * axis.x)).normalized()
    up = Vector((0, 1, 0))
    glove = index in (1, 4)
    ink = night if glove else palette[index][3]
    for j in range(4):
        start = origin + axis * ((j - 1.5) * 0.019)
        radius = [0.01, 0.0105, 0.0095, 0.0085][j]
        path = [start + front * cos(t) * 0.029 + up * sin(t) * 0.029
                for t in (2.24, 1.72, 1.13, 0.49, -0.12, -0.76, -1.11 - 0.08 * j)]
        seam(path, [radius * k for k in (0.83, 1.13, 1.1, 1.02, 0.98, 0.88, 0.64)], ink, palm, 7)
    thumb = origin - axis * 0.032
    seam([thumb + up * 0.032, thumb - front * 0.023 + up * 0.022, thumb - 0.03 * front,
          thumb - front * 0.022 - up * 0.024], [0.014, 0.016, 0.013, 0.009], ink, palm, 8)
    seam([origin - axis * 0.036 + up * 0.034, origin - front * 0.01 + up * 0.035,
          origin + axis * 0.036 + up * 0.027], [0.013, 0.024, 0.011], ink, palm, 9)
    if index == 4:
        seam([origin + Vector((-0.056, 0.054, -side * 0.029)), origin + Vector((-0.027, 0.047, 0)),
              origin + up * 0.029], [0.036, 0.032, 0.024], ink, palm, 10)
        seam([origin + up * 0.056 + axis * k for k in (-0.019, 0.019)], 0.004, "efa74a", palm)


def leg(index, side):
    cloth, trim, denim, tone, _, _, size = palette[index]
    thigh, shin, foot = [part + str(side) for part in ("Thigh", "Shin", "Shoe")]
    hip = pivots[thigh]

    def leg_bind(p):
        d = hip[1] - p[1]
        if d < 0.135:
            return blend("Torso", thigh, (d + 0.041) / 0.176)
        return blend(thigh, shin, (d - 0.33) / 0.184)

    # Patella projects forward. Alternate the centres above and below it
    # for compressed folds at the back and a stretched panel at the front.
    rows = [(0.057, 0, 0.049, 0.044), (0.012, -0.008, 0.088, 0.052),
            (-0.048, 0, 0.092, 0.064), (-0.131, 0.002, 0.085, 0.074),
            (-0.211, 0, 0.078, 0.069), (-0.305, 0, 0.068, 0.059),
            (-0.343, 0.004, 0.073, 0.064), (-0.355, 0.003, 0.064, 0.058),
            (-0.363, 0, 0.068, 0.061), (-0.376, 0.004, 0.062, 0.055),
            (-0.398, 0.012, 0.065, 0.059), (-0.423, 0.013, 0.074, 0.057),
            (-0.441, 0.013, 0.061, 0.055), (-0.456, 0, 0.066, 0.058),
            (-0.466, 0.001, 0.06, 0.052), (-0.48, -0.003, 0.067, 0.059),
            (-0.497, -0.006, 0.061, 0.055), (-0.557, -0.009, 0.063, 0.055),
            (-0.597, -0.008, 0.059, 0.053), (-0.69, -0.005, 0.047, 0.044),
            (-0.736, 0.003, 0.051, 0.047), (-0.748, 0, 0.044, 0.041),
            (-0.76, 0, 0.047, 0.044), (-0.79, 0, 0.04, 0.039)]
    loft(hip, [(y, x, r * size, w * size) for y, x, r, w in reversed(rows)], denim, leg_bind, 14, 0.95)
    loft(hip, [(-0.807, 0, 0.044, 0.044), (-0.772, 0, 0.047, 0.046)], night, shin, 12)
    loft(hip, [(-0.797, 0, 0.046, 0.045), (-0.791, 0, 0.046, 0.046)], trim, shin, 12)
    loft(hip, [(-0.881, 0, 0.034, 0.033), (-0.785, 0, 0.036, 0.035)], cream, shin, 10)
    # The sole sits on the pedal's upper surface. The ball of the foot
    # stays pinned while the heel rises on the back of the stroke.
    x, y, z = pivots[foot]
    if index == 4:
        x += 0.058
        y += 0.053
    origin = (x, y, z)
    leather = ("814231", "e4dac3", "b75532", "343645", "244755")[index]
    loft(origin, [(-0.09, 0.05, 0.122, 0.045), (-0.086, 0.05, 0.131, 0.048),
                  (-0.072, 0.049, 0.131, 0.049), (-0.068, 0.05, 0.128, 0.048)], cream, foot, 18, 0.72)
    loft(origin, [(-0.073, 0.05, 0.129, 0.048), (-0.05, 0.051, 0.126, 0.047),
                  (-0.039, 0.046, 0.12, 0.046), (-0.03, 0.018, 0.093, 0.045),
                  (-0.009, 0, 0.07, 0.043), (0.018, -0.014, 0.055, 0.042),
                  (0.027, -0.014, 0.044, 0.04)], leather, foot, 16, 0.79)
    for j in range(4):
        x1 = x + 0.11 - j * 0.015
        y1 = y - 0.034 + 0.011 * j
        seam([(x1, y1 - 0.01, z - 0.034), (x1, y1, z), (x1, y1 - 0.01, z + 0.034)],
             0.0025, cream, foot, 5)
    seam([(x - 0.079, y - 0.052, z), (x - 0.061, y - 0.043, z + 0.038 * side),
          (x - 0.03, y - 0.04, z + 0.044 * side)], 0.006, reflect, foot)


for index in range(5):
    if index < 4:
        portrait(index)
        coat(index)
    else:
        shell((0.129, 1.777, 0), palette[index][5])
    loft(hips, [(-0.069, -0.034, 0.052, 0.104), (-0.051, -0.023, 0.111, 0.149),
                (-0.006, -0.005, 0.128, 0.168), (0.048, 0.007, 0.112, 0.139),
                (0.117 if index == 4 else 0.071, 0.016, 0.097, 0.117)], palette[index][2], "Torso", 17)
    for s in sides:
        if index < 4:
            sleeve(index, s)
        hand(index, s)
        leg(index, s)
    save("Commuter" + str(index) if index < 4 else "PlayerKit")

bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[2] / "static/game/Cyclists.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
    export_animations=False,
)
