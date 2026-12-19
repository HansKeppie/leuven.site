"""blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/characters/cyclists.py

Four street cyclists and the player's riding kit. One Blender skin in metres,
+X ahead and +Z to the rider's right in the game. A single bind pose lets the
game combine each passing cyclist and their bicycle into one draw call.
"""
from pathlib import Path
from math import cos, sin, pi, exp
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

vertices, faces, details, colours, weights, finishes = [], [], [], [], [], []
# Vertex tags share the street shader's finish table. They keep each
# rider, clothing and bicycle in the original single skinned draw.
CLOTH, SKIN, HAIR, SHELL, METAL, RUBBER = 15, 12, 13, 14, 7, 6
ANKLE_TAPE = 18


def shade(ink, light):
    return "".join(f"{max(0, min(255, round(n * light))):02x}" for n in bytes.fromhex(ink))


def material(start, surface):
    finishes[start:] = [surface] * (len(vertices) - start)


def save(name):
    mesh = bpy.data.meshes.new(name)
    # Blender emits the polygons in this order. A shorter index range
    # then drops only whole pieces, never triangles out of a surface.
    mesh.from_pydata(vertices, [], faces + details)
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
    obj["streetTriangles"] = sum(len(f) - 2 for f in faces)
    surface = mesh.attributes.new(name="_finish", type="FLOAT", domain="POINT")
    surface.data.foreach_set("value", finishes)
    mesh.update()
    vertices.clear()
    faces.clear()
    details.clear()
    colours.clear()
    weights.clear()
    finishes.clear()


def skin(rings, ink, bind, fine=False):
    polygons = details if fine else faces
    start, n = len(vertices), len(rings[0])
    for row in rings:
        for p in row:
            vertices.append(blender(p))
            colours.append(ink(p) if callable(ink) else ink)
            finishes.append(CLOTH)
            weights.append({bind: 1} if isinstance(bind, str) else bind(p))
    for k in range(len(rings) - 1):
        for i in range(n):
            a = start + n * k + i
            b = start + n * k + (i + 1) % n
            polygons.append((a, a + n, b + n, b))
    polygons.append(tuple(range(start, start + n)))
    polygons.append(tuple(reversed(range(len(vertices) - n, len(vertices)))))


# Each section is (height, forward offset, depth, width[, sideways offset]).
# Squaring the section rounds the corners on bags, cuffs and the shoe last.
def loft(pos, sections, ink, bind, n=14, exponent=1, twist=0, fine=False):
    x, y, z = pos

    def shape(w):
        return (-1 if w < 0 else 1) * abs(w) ** exponent

    def point(a, row):
        t, centre, depth, width, *offset = row
        px = centre + depth * shape(cos(a))
        pz = (offset[0] if offset else 0) + width * shape(sin(a))
        return x + px, y + t + twist * pz, z + pz

    skin([[point(i * 2 * pi / n, row) for i in range(n)] for row in sections], ink, bind, fine)


def knot(pos, dims, ink, bind, n=9):
    a, b, d = dims
    loft(pos, [(b * sin(t), 0, a * cos(t), d * cos(t))
               for t in (-1.47, -0.77, -0.19, 0.41, 0.94, 1.47)], ink, bind, n, fine=max(dims) < .024)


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
    peak = max(radius) if isinstance(radius, list) else radius
    skin(rings, ink, bind, fine=peak <= .012)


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
    start = len(vertices)
    loft(p, [(-0.027, -0.021, 0.123, 0.102), (-0.012, -0.014, 0.14, 0.113),
             (0.012, -0.007, 0.143, 0.117), (0.074, -0.012, 0.108, 0.086),
             (0.097, -0.014, 0.052, 0.045)], night, "Head", 20)
    loft(p, [(-0.005, -0.014, 0.142, 0.116), (0.012, -0.007, 0.149, 0.12),
             (0.047, -0.009, 0.134, 0.114), (0.079, -0.008, 0.106, 0.089),
             (0.103, -0.01, 0.06, 0.05), (0.109, -0.01, 0.018, 0.014)], paint, "Head", 20)
    material(start, SHELL)
    for side in sides:
        for j in (0, 1):
            t = side * (0.025 + 0.043 * j)
            seam([(x + a, y + b - j * 0.02, z + t) for a, b in
                  [(-0.099, 0.076), (-0.062, 0.097), (-0.009, 0.102), (0.07, 0.086),
                   (0.119 - j * 0.02, 0.054)]], [0.002, 0.006, 0.008, 0.009, 0.003], "131c25", "Head")
        # Rolled edge, inset brow vents and the split rear retention band.
        start = len(vertices)
        seam([(x + f, y + a, z + side * b) for f, a, b in
              [(-0.149, 0.012, 0.032), (-0.12, 0.009, 0.079), (-0.064, 0.004, 0.109),
               (-0.006, 0.002, 0.119), (0.068, 0.003, 0.101), (0.123, 0.004, 0.057),
               (0.137, 0.004, 0)]], 0.005, shade(paint, 1.26), "Head")
        seam([(x + f, y + a, z + side * b) for f, a, b in
              [(0.136, .023, .017), (.13, .027, .039), (.124, .024, .053),
               (.113, .022, .067)]], [.003, .009, .007, .002], "111a22", "Head", 7)
        seam([(x + f, y + a, z + side * b) for f, a, b in
              [(-.141, .021, .051), (-.117, .042, .068), (-.077, .048, .098),
               (-.025, .052, .111), (.04, .044, .103)]],
             [.003, .009, .013, .008, .002], shade(paint, .64), "Head", 8)
        knot((x + .046, y + .021, z + side * .11), (.009, .008, .004), reflect, "Head", 6)
        material(start, SHELL)
        # A Y strap passes in front of and behind the ear.
        seam([(x - 0.085, y, side * 0.084), (x, y - 0.108, side * 0.089),
              (x + 0.06, y + 0.004, side * 0.092)], 0.005, night, "Head")
        seam([(x, y - 0.108, side * 0.089), (x + 0.026, y - 0.161, side * 0.055),
              (x + 0.04, y - 0.169, 0)], 0.005, night, "Head")
        seam([(x + 0.045, y + 0.015, side * 0.115), (x - 0.034, y + 0.017, side * 0.12),
              (x - 0.075, y + 0.019, side * 0.108)], 0.0045, reflect, "Head")
        knot((x + .004, y - .104, z + side * .089), (.011, .013, .007), "414556", "Head", 6)
    if paint in ("243542", "963d2a"):
        # A short peak on the commuter and trail helmets.
        start = len(vertices)
        loft(p, [(-.009, .1, .061, .082), (-.003, .1, .066, .085), (.006, .098, .049, .08)],
             shade(paint, .78), "Head", 16, .75)
        material(start, SHELL)
    knot((x - 0.154, y + 0.012, 0), (0.01, 0.015, 0.031), "dc3a30", "Head")


def portrait(index):
    jacket, trim, denim, tone, hair, paint, size = palette[index]
    brow = "Head"
    x, y, _ = pivots[brow]
    x += 0.012
    width = (0.09, 0.081, 0.086, 0.096)[index]
    # Paint the face on the curved surface. Soft transitions under the
    # brow and jaw keep the eyes readable even in the cold street shade.
    def face(p):
        u, t, d = p[0] - x, p[1] - y, abs(p[2])
        cheek = exp(-((d - .052) / .028) ** 2 - ((t - .013) / .025) ** 2)
        socket = exp(-((d - .039) / .027) ** 2 - ((t - .055) / .011) ** 2)
        shade_under_brim = max(0, min(1, (t - .064) / .025))
        light = .94 + .09 * (u / .12) - .17 * socket - .12 * shade_under_brim
        if t < -.025:
            light -= min(.27, (-.025 - t) * 5)
        # Blend the beard into the jaw itself, including the sideburns.
        if index == 0:
            level = -.033 + .046 * min(1, (d / .086) ** 2)
            coverage = max(0, min(1, (level - t + .008) / .012))
            if coverage:
                return "".join(f"{round(c * (1 - coverage) + h * coverage):02x}"
                               for c, h in zip(bytes.fromhex(tone), bytes.fromhex(shade(hair, 1.28))))
        return "".join(f"{max(0, min(255, round(n * (light + tint * cheek)))):02x}"
                       for n, tint in zip(bytes.fromhex(tone), (.055, -.038, -.035)))

    start = len(vertices)
    jaw = (.85, .72, .78, .86)[index]
    loft((x, y, 0), [(-.061, .053, .037, width * .37), (-.053, .048, .052, width * jaw * .72),
                     (-.04, .04, .064, width * jaw * .9), (-.025, .03, .076, width * jaw),
                     (-.013, .025, .082, width * .88), (-.002, .02, .087, width * .9),
                     (.013, .013, .095, width * .98), (.029, .007, .102, width),
                     (.041, .005, .101, width), (.052, .003, .098, width * .98),
                     (.061, .004, .098, width * .97), (.071, .004, .104, width * .99),
                     (.083, .003, .105, width), (.111, 0, .101, width), (.144, -.008, .086, width * .81),
                     (.167, -.01, .046, width * .5)], face, brow, 32, .91)
    loft((x, y, 0), [(.006, .103, .009, .009), (.011, .11, .016, .017), (.018, .117, .015, .015),
                     (.024, .115, .014, .013), (.05, .1, .013, .009), (.073, .1, .008, .009)], tone, brow, 14)
    lips = ("85453b", "ab5549", "63352f", "96554b")[index]
    seam([(x + .103, y - .011, -.023), (x + .107, y - .013, -.012), (x + .108, y - .014, 0),
          (x + .107, y - .013, .012), (x + .103, y - .01, .023)],
         [.001, .0035, .004, .0035, .001], lips, brow, 7)
    seam([(x + .104, y - .012, -.021), (x + .109, y - .014, 0), (x + .104, y - .011, .021)],
         [.001, .0016, .001], shade(lips, .54), brow)
    for s in sides:
        knot((x + .013 + .1, y + .014, s * .012), (.011, .008, .01), shade(tone, .92), brow, 7)
        knot((x + .121, y + .011, s * .012), (.004, .002, .004), shade(tone, .54), brow, 6)
        knot((x + .001, y + .022, width * s), (.017, .032, .013), tone, brow)
        knot((x + .008, y + .023, (width + .009) * s), (.009, .016, .005), shade(tone, .72), brow)
        seam([(x + .002, y + .004, s * (width + .011)), (x + .012, y + .027, s * (width + .014)),
              (x + .005, y + .041, s * (width + .011)), (x - .006, y + .034, s * (width + .009))], .0035, tone, brow)
        # Taper the corners of the eyelids along the ridge of the cheek.
        eye = .036
        knot((x + .096, y + .052, s * eye), (.006, .0068, .015), "e6d9c6", brow, 10)
        iris = ("553729", "617265", "452c21", "465a67")[index]
        knot((x + .101, y + .052, s * eye), (.003, .0064, .0061), iris, brow, 8)
        knot((x + .103, y + .052, s * eye), (.002, .0045, .004), "241e21", brow, 7)
        knot((x + .105, y + .054, s * eye - .0016), (.0009, .0014, .0014), "fff7e8", brow, 5)
        seam([(x + .1, y + .051, s * .02), (x + .102, y + .058, s * .033),
              (x + .1, y + .058, s * .042), (x + .095, y + .053, s * .053)],
             [.0008, .0019, .002, .0008], shade(hair, .76), brow)
        seam([(x + .1, y + .05, s * .022), (x + .1, y + .045, s * .037), (x + .094, y + .05, s * .052)],
             [.001, .002, .001], shade(tone, .8), brow)
        peak = (.073, .076, .074, .072)[index]
        seam([(x + .106, y + .069, s * .018), (x + .105, y + peak, s * .031),
              (x + .098, y + peak + .001, s * .046), (x + .084, y + .067, s * .062)],
             [.002, .0046, .004, .001], hair, brow, 7)
    material(start, SKIN)
    start = len(vertices)
    for s in sides:
        if index in (1, 3):
            # Bridge and temple pieces meet the rims beside the eyes.
            seam([(x + .104, y + .055, s * .065), (x + .084, y + .057, s * .078),
                  (x, y + .055, s * (width + .009))], .0028, night, brow)
            seam([(x + .111 - sin(a) * .007, y + .052 + cos(a) * .017,
                   s * (.038 + sin(a) * .026)) for a in (i * pi / 9 for i in range(19))],
                 .0028, night, brow)
            knot((x + .105, y + .056, s * .065), (.004, .003, .004), "c9b384", brow, 5)
        if index == 0:
            seam([(x + .014, y + .079, s * .089), (x + .021, y + .039, s * .09), (x + .022, y + .005, s * .083)],
                 [.012, .01, .006], hair, brow)
        if index == 3:
            seam([(x + .11, y - .005, 0), (x + .108, y - .004, s * .011),
                  (x + .104, y - .008, s * .023), (x + .099, y - .015, s * .034)],
                 [.003, .006, .005, .002], hair, brow)
    if index in (1, 3):
        seam([(x + 0.112, y + 0.059, s * 0.018) for s in sides], 0.003, night, brow)
    knot((x - 0.034, y + 0.084, 0), (0.089, 0.072, width + .006), hair, brow, 15)
    if index == 1:  # tucked auburn plait
        for j in range(7):
            knot((x - 0.116 - j * 0.012, y + 0.047 - j * 0.031, 0.01 * (-1) ** j),
                 (0.034 - j * 0.002, 0.042, 0.036 - 0.002 * j), hair if j != 5 else trim, brow)
    elif index == 2:
        for j in range(13):
            a = j * pi / 12
            knot((x - 0.091 * sin(a), y + 0.055 + 0.008 * cos(5 * a), 0.085 * cos(a)),
                 (0.034, 0.034, 0.03), hair, brow, 7)
    # Closely tapered hairline at the nape with overlapping locks.
    nape = (.008, .015, .032, .014)[index]
    loft((x, y, 0), [(nape, -.055, .046, width * .76), (.036, -.036, .084, width * .96),
                   (.065, -.028, .094, width + .004), (.098, -.021, .096, width + .002)],
         shade(hair, 1.08), brow, 18)
    for s in sides:
        for j in range(5):
            a = .12 + .29 * j
            seam([(x - .108 * sin(a), y + .094, s * width * cos(a)),
                  (x - .119 * sin(a), y + .058, s * (width + .004) * cos(a)),
                  (x - .105 * sin(a + .09), y + nape + .01 * cos(4 * a), s * (width - .012) * cos(a + .09))],
                 [.017, .013, .005], shade(hair, 1 + .11 * (j % 3)), brow, 7)
    if index == 1:
        for s in sides:
            knot((x + .009, y - .003, s * (width + .012)), (.006, .008, .005), "e4b976", brow, 6)
    material(start, HAIR)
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

    start = len(vertices)
    seam([(0.023, 1.408, 0), (0.075, 1.525, 0), (0.114, 1.616, 0)], [0.076, 0.061, 0.058], tone, bind, 14)
    material(start, SKIN)

    def jacket(p):
        t = p[1] - 1.019
        # The folded hem shades the fabric below it. A lighter curved
        # panel wraps from the centre of the breast over each shoulder.
        fold = exp(-((t - .07) / .012) ** 2) + .5 * exp(-((t - .105) / .01) ** 2)
        return shade(cloth, .87 + .23 * t + .08 * (p[0] - chest(t)) / size / .124 - .14 * fold)

    panel([(0.018, 0.105, 0.134), (0.04, 0.123, 0.151), (0.07, 0.115, 0.141),
           (0.095, 0.124, 0.149), (0.105, 0.118, 0.145), (0.168, 0.117, 0.14),
           (0.265, 0.126, 0.149), (0.345, 0.13, 0.169), (0.408, 0.114, 0.191),
           (0.453, 0.097, 0.167), (0.476, 0.086, 0.108), (0.483, 0.071, 0.079)], jacket)
    loft(hips, [(-.003, -.011, .121, .162), (.009, -.009, .131, .17),
                (.041, .005, .125, .164), (.071, .024, .11, .143)], shade(cloth, .66), bind, 18, .8)
    panel([(.446, .092, .133), (.462, .098, .147), (.492, .095, .102), (.521, .08, .086)],
          shade(cloth, .9))
    panel([(.458, .102, .15), (.463, .101, .148), (.468, .099, .141)], shade(cloth, .69))
    if index in (0, 2):
        panel([(0.299, 0.131, 0.16), (0.342, 0.134, 0.173)], trim)
    if index == 3:
        panel([(0.36, 0.132, 0.18), (0.414, 0.117, 0.194), (0.45, 0.102, 0.173)], "25483e")
    # Follow the same rounded sections as the jacket with a raised
    # storm flap, metal pull, pocket welts and bound collar.
    def front(t, r, w=1, side=0):
        return (chest(t) + size * r * (1 - abs(side / w) ** (2 / .85)) ** (.85 / 2),
                1.019 + t, side * size)

    zipline = [front(t, r) for t, r in
               [(.04, .125), (.07, .117), (.095, .126), (.105, .12), (.168, .119),
                (.265, .128), (.3, .134), (.345, .136), (.408, .121), (.455, .103),
                (.5, .094), (.519, .085)]]
    seam(zipline, .007, shade(cloth, .57), bind)
    seam([(x + .005, y, z) for x, y, z in zipline], .003, night, bind)
    start = len(vertices)
    x, y, z = zipline[-3]
    knot((x + .009, y, 0), (.007, .01, .008), "b8c5c6", bind, 6)
    seam([(x + .012, y, 0), (x + .014, y - .024, .005)], .004, "dce0d4", bind)
    material(start, METAL)
    panel([(.506, .093, .094), (.516, .09, .092), (.522, .081, .087)], shade(cloth, .52))
    if index == 1:
        # A folded scarf with one end tucked into the jacket.
        for i in range(2):
            loft((.054, 1.498 + .023 * i, 0),
                 [(-.019, 0, .097, .099), (.001, .007, .107, .11), (.025, .009, .093, .097)],
                 ("a34932", "df7843")[i], bind, 20, .87, .16 - .31 * i)
    elif index == 2:
        for s in sides:
            lace = [front(t, r, w, side * s) for t, r, w, side in
                    [(.492, .097, .105, .038), (.455, .105, .165, .052),
                     (.408, .125, .191, .06), (.362, .136, .175, .073)]]
            seam(lace, .0034, cream, bind)
            knot(lace[-1], (.005, .009, .005), night, bind, 6)
    for s in sides:
        pocket = [front(t, r, w, side * s) for t, r, w, side in
                  [(.096, .126, .149, .061), (.108, .12, .145, .066),
                   (.168, .12, .14, .091), (.209, .123, .144, .109)]]
        seam(pocket, .006, shade(cloth, .56), bind)
        seam([(x + .002, y + .006, z) for x, y, z in pocket], .004, shade(cloth, 1.12), bind)
        knot(pocket[-1], (.007, .008, .006), trim, bind, 6)
        seam([front(t, r, w, s * side) for t, r, w, side in
              [(.479, .086, .108, .073), (.452, .099, .167, .089),
               (.408, .119, .191, .105), (.346, .134, .169, .145)]],
             .003, shade(cloth, .75), bind)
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
    # Zip-around pouch, reflective strip, grab loop and a reinforced base.
    def pouch(t, height, depth, width, ink):
        loft((0, bottom + t, 0), [(a, pack(t + a) - .069, r, width * w) for a, r in
                                  [(0, .005), (.012, depth * .88), (height - .014, depth), (height, .008)]],
             ink, bind, 16, .37)

    pouch(.028, .129, .038, .86, shade(bag, 1.19))
    pouch(h - .093, .078, .019, .95, shade(bag, .84))
    for j in range(2):
        t = .068 + j * .007
        seam([(pack(t) - d, bottom + t, w * u) for u, d in
              [(-.82, .096), (-.56, .105), (0, .105), (.56, .105), (.82, .096)]],
             .004, reflect if j else trim, bind)
    seam([(pack(h) - .01, bottom + h + t, u) for u, t in
          [(-.053, -.01), (-.045, .021), (-.025, .028), (.025, .028), (.045, .021), (.053, -.01)]],
         .008, night, bind)
    seam([(pack(t) - d, bottom + t, w * u) for t, d, u in
          [(.062, .092, -.852), (.127, .094, -.85), (.144, .098, -.71),
           (.144, .104, -.46), (.144, .104, .46), (.144, .098, .71), (.127, .094, .85), (.062, .092, .852)]],
         .004, night, bind)
    seam([(pack(t) - .108, bottom + t, u) for u, t in [(.047, .145), (.045, .112)]],
         [.004, .006], trim, bind)
    for s in sides:
        strap = [(pack(h - .045), bottom + h - .045, s * .095), (-.006, 1.493, s * .122),
                 (.083, 1.498, s * .126), (.138, 1.457, s * .13), (.142, 1.42, s * .137),
                 (.117, 1.37, s * .132), (.07, 1.308, s * .125), (-.014, 1.246, s * .14),
                 (pack(.078), bottom + .078, s * .135)]
        seam(strap, [.019, .021, .022, .021, .021, .019, .016, .016, .014], night, bind, 9)
        seam([(x + .019, y, z) for x, y, z in strap[3:6]], .004, shade(bag, 1.58), bind)
        x, y, z = strap[5]
        seam([(x + .012, y, z + s * u) for u in (-.023, .023)], .008, "555866", bind)
        seam([(pack(t) - d, bottom + t, s * w * .57) for t, d in
              [(h - .018, .087), (h - .09, .085), (.165, .084), (.132, .109)]],
             .009, night, bind)
        t = h - .071
        loft((pack(t) - .096, bottom + t, s * w * .57),
             [(-.016, 0, .005, .014), (-.011, 0, .01, .016), (.011, 0, .01, .016), (.016, 0, .005, .014)],
             "525055", bind, 8, .35)
        seam([(pack(t) - .105, bottom + t, s * w * .57 + u) for u in (-.013, .013)], .004, reflect, bind)

    if index in (0, 2):
        # Aluminium bottle tucked into a side pocket.
        t = .133
        start = len(vertices)
        loft((pack(t), bottom + t, w + .012),
             [(a, .39 * a, r, r) for a, r in [(-.1, .033), (.096, .033), (.109, .021), (.125, .02)]],
             "a2bac5", bind, 12)
        material(start, METAL)
        loft((pack(t) + .05, bottom + t, w + .012), [(.12, 0, .023, .023), (.141, 0, .022, .022)], trim, bind, 12)
        loft((pack(t), bottom + t, w + .012), [(a, .39 * a, r, r) for a, r in
             [(-.103, .034), (-.085, .042), (.019, .04), (.026, .038)]], shade(bag, .78), bind, 12)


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
    def fabric(p):
        t = p[1] - shoulder[1]
        # Pinch the inside elbow, catching light on the ridges of the folds.
        creasing = exp(-((t + .25) / .084) ** 2)
        return shade(cloth, 1.03 + .21 * t + .13 * creasing * sin(t * 145) + .09 * side * (p[2] - shoulder[2]) / .073)

    loft(shoulder, [(a, b, d * size, d * size) for a, b, d in reversed(rows)], fabric, arm_bind, 12,
         twist=.09 * side)
    x, y, z = shoulder
    seam([(x + b, y + a, z + side * d * size) for a, b, d in rows[:6]],
         .0027, shade(cloth, .73), arm_bind, 5)
    # A small woven patch on the left sleeve.
    if side == -1:
        loft((x, y, z - .069 * size),
             [(-.092, 0, .016, .005), (-.082, 0, .023, .005), (-.052, 0, .023, .005), (-.047, 0, .016, .005)],
             night, arm, 10, .55)
        seam([(x + a, y + t, z - .075 * size) for a, t in [(-.014, -.076), (-.002, -.059), (.013, -.076)]],
             .003, trim, arm, 5)
        seam([(x - .014, y - .081, z - .075 * size), (x + .013, y - .081, z - .075 * size)], .002, reflect, arm, 5)
    if index in (0, 3) and side == 1:
        # Watch on the upper surface of the wrist as the hand grips the bars.
        loft(shoulder, [(-.471, 0, .038, .038), (-.449, 0, .041, .041)], "302e2c", forearm, 12)
        start = len(vertices)
        knot((x + .036, y - .46, z), (.009, .02, .02), "a49d88", forearm, 9)
        material(start, METAL)
        knot((x + .042, y - .46, z), (.006, .016, .016), "142737", forearm, 9)
        seam([(x + .049, y - .009 - .46, z - .004), (x + .049, y - .46, z), (x + .049, y - .461, z + .01)],
             .0016, cream, forearm, 5)

    loft(shoulder, [(-0.47, 0, 0.033, 0.033), (-0.441, 0, 0.043, 0.043),
                    (-0.432, 0, 0.042, 0.042)], night, forearm, 12)
    loft(shoulder, [(-0.439, 0, 0.044, 0.044), (-0.431, 0, 0.044, 0.044)], reflect, forearm, 12)
    if index != 1:
        loft(shoulder, [(-0.142, 0, 0.062 * size, 0.062 * size), (-0.116, 0, 0.066 * size, 0.066 * size)],
             trim, arm, 12)
    start = len(vertices)
    loft(shoulder, [(-0.517, 0, 0.023, 0.023), (-0.485, 0, 0.028, 0.028),
                    (-0.449, 0, 0.029, 0.029)], tone, forearm, 10)
    material(start, SKIN)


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
    first = len(vertices)
    for j in range(4):
        start = origin + axis * ((j - 1.5) * 0.019)
        radius = [0.01, 0.0105, 0.0095, 0.0085][j]
        path = [start + front * cos(t) * 0.029 + up * sin(t) * 0.029
                for t in (2.24, 1.72, 1.13, 0.49, -0.12, -0.76, -1.11 - 0.08 * j)]
        seam(path, [radius * k for k in (0.83, 1.13, 1.1, 1.02, 0.98, 0.88, 0.64)], ink, palm, 7)
        # Narrow raised knuckles curve over the grip, with shadow between digits.
        seam([path[1], path[2], path[3]], [radius * .92, radius * 1.14, radius * .92],
             shade(ink, 1.34 if glove else 1.075), palm, 7)
    thumb = origin - axis * 0.032
    seam([thumb + up * 0.032, thumb - front * 0.023 + up * 0.022, thumb - 0.03 * front,
          thumb - front * 0.022 - up * 0.024], [0.014, 0.016, 0.013, 0.009], ink, palm, 8)
    seam([origin - axis * 0.036 + up * 0.034, origin - front * 0.01 + up * 0.035,
          origin + axis * 0.036 + up * 0.027], [0.013, 0.024, 0.011], ink, palm, 9)
    if not glove:
        material(first, SKIN)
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
    def twill(p):
        t = hip[1] - p[1]
        knee = exp(-((t - .404) / .12)**2)
        fade = .95 + .13 * knee + .1 * side * (p[2] - hip[2]) / .073 + .12 * knee * cos(t * 120)
        return shade(denim, fade)

    loft(hip, [(y, x, r * size, w * size) for y, x, r, w in reversed(rows)], twill, leg_bind, 16, .95)
    seam([(hip[0] + x, hip[1] + y, hip[2] + side * w * size) for y, x, r, w in rows[2:]],
         .0026, shade(denim, 1.35), leg_bind, 5)
    if index < 4 and (index % 2 == 0 or side == 1):
        loft(hip, [(-.727, .001, .055 * size, .051 * size), (-.696, -.004, .053 * size, .049 * size)], trim, shin, 12)
        start = len(vertices)
        loft(hip, [(-.719, 0, .057 * size, .053 * size), (-.701, -.003, .055 * size, .051 * size)], reflect, shin, 12)
        material(start, ANKLE_TAPE)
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
    start = len(vertices)
    loft(origin, [(-0.09, 0.05, 0.122, 0.045), (-0.086, 0.05, 0.131, 0.048),
                  (-0.072, 0.049, 0.131, 0.049), (-0.068, 0.05, 0.128, 0.048)], cream, foot, 18, 0.72)
    material(start, RUBBER)
    loft(origin, [(-0.073, 0.05, 0.129, 0.048), (-0.05, 0.051, 0.126, 0.047),
                  (-0.039, 0.046, 0.12, 0.046), (-0.03, 0.018, 0.093, 0.045),
                  (-0.009, 0, 0.07, 0.043), (0.018, -0.014, 0.055, 0.042),
                  (0.027, -0.014, 0.044, 0.04)], leather, foot, 16, 0.79)
    for j in range(3):
        x1 = x + .113 - j * .016
        y1 = y - .031 + j * .011
        for s in sides:
            seam([(x1, y1 - .009, z - s * .026), (x1 - .008, y1 + .004, z), (x1 - .016, y1 + .002, z + s * .026)],
                 .0024, "504238" if index == 1 else cream, foot, 5)
    seam([(x + .004, y - .064, z + side * .048), (x + .032, y - .043, z + side * .047),
          (x + .097, y - .062, z + side * .045)], .004, shade(leather, .66), foot)
    seam([(x - 0.079, y - 0.052, z), (x - 0.061, y - 0.043, z + 0.038 * side),
          (x - 0.03, y - 0.04, z + 0.044 * side)], 0.006, reflect, foot)


for index in range(5):
    if index < 4:
        portrait(index)
        coat(index)
    else:
        shell((0.129, 1.777, 0), palette[index][5])
    fit = min(1., palette[index][6] + .02)
    loft(hips, [(-0.069, -0.034, 0.052, 0.104), (-0.051, -0.023, 0.111, 0.149),
                (-0.006, -0.005, 0.126 * fit, 0.161 * fit), (0.048, 0.007, 0.109 * fit, 0.136 * fit),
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
    export_attributes=True,
    export_extras=True,
    export_animations=False,
)
