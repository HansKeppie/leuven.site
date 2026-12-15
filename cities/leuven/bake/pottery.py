"""A tabletop wheel for the existing display in ’t Rood Huys.

Run blender -b --factory-startup --python cities/leuven/bake/pottery.py
from the repository root. Coordinates are in metres from the shelf surface.
"""
import bpy
from math import cos, sin, tau
from pathlib import Path
import sys

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, colour, oval, rod, save, turned

bpy.ops.wm.read_factory_settings(use_empty=True)
wood, grain, enamel, brass = "a8754a", "794e33", "39554e", "c79c64"
for j in range(5):
    box(0, .009, (j - 2) * .056, .66, .018, .0555, ["aa7853", "a7734b", "b8845b"][j % 3])
box(0, .009, .14, .66, .012, .002, grain)
for x in (-.31, .31):
    for z in (-.11, .11):
        turned(x, .018, z, [(0, .005), (.001, .004)], brass)
turned(0, .018, 0, [(0, .126), (.008, .127), (.01, .125), (.027, .118), (.03, .112)], enamel, 48)
turned(0, .048, 0, [(0, .102), (.006, .101)], brass, 48)
# Three glaze samples and a sponge.
for i, color in enumerate(("439a84", "3158bd", "d78938")):
    x, z = .17 + i * .058, .042 - i * .026
    turned(x, .018, z, [(0, .022), (.04, .028), (.044, .028), (.044, .023), (.032, .022)], "e7d6b7", 24)
    turned(x, .018, z, [(.031, .024), (.034, .024)], color, 24)
    turned(x, .04, z, [(0, .026), (.008, .027)], color, 24)
oval(-.23, .034, .057, .057, .022, .042, "dfb25d")
for i in range(13):
    a = tau * i / 13
    oval(-.23 + .035 * cos(a), .050, .057 + .024 * sin(a), .0025, .001, .002, "996123")
turned(-.225, .018, -.069, [(0, .039), (.09, .044), (.096, .043), (.096, .039), (.012, .031)], "816051", 20)
for i, dx in enumerate((-.07, -.015, .048)):
    x = -.225 + dx
    rod((-.225, .023, -.065), (x, .21 - i * .028, -.066), .005, wood)
    rod((x, .21 - i * .028, -.066), (x + .004, .235 - i * .028, -.066), .006, brass)
    oval(x + .005, .238 - i * .028, -.066, .007, .018, .006, "573f2e")
save("Werkbank")

turned(0, .054, 0, [(0, .111), (.004, .113), (.012, .113), (.015, .111)], "b7bbb6", 48)
for radius in (.059, .081, .101):
    groove = [(r * cos(tau * i / 48), .0693, -r * sin(tau * i / 48))
              for r in (radius + .001, radius) for i in range(48)]
    add(groove, [(i, (i + 1) % 48, (i + 1) % 48 + 48, i + 48) for i in range(48)], "696e6c")
for side in (-1, 1):
    turned(side * .095, .069, 0, [(0, .003), (.001, .003)], brass)
save("Draaischijf")

# Radius and height of each cross-section in millimetres. Every stage has
# the same winding and a continuous wall from foot to lip to inner floor.
profiles = [
    [(43,0),(44,4),(51,9),(62,14),(70,21),(73,28),(73,34),(70,41),
     (64,48),(54,54),(42,58),(29,60),(19,61),(14,62),(11,62),(9,62)],
    [(43,0),(44,4),(49,9),(58,17),(64,25),(66,36),(66,47),(65,58),
     (64,69),(63,79),(62,88),(61,95),(60,101),(60,107),(61,110),(59,112)],
    [(43,0),(44,4),(47,9),(58,17),(69,29),(78,45),(83,64),(84,83),
     (81,101),(74,117),(63,129),(53,137),(49,142),(47,148),(48,153),(46,155)],
    [(43,0),(44,4),(47,9),(57,17),(69,29),(78,45),(83,64),(84,83),
     (81,101),(74,117),(63,129),(48,144),(39,159),(37,181),(45,193),(44,197)],
]
segments = 40
height = .070

def vessel(profile):
    inside = [(r - 7, h) for r, h in reversed(profile[3:])]
    if profile == profiles[0]:
        inside = [(2 + (r - 9) * .03, h) for r, h in reversed(profile[3:])]
    rings = profile + inside + [(2 if profile == profiles[0] else 28, 12)]
    return [(r * cos(tau * i / segments) / 1000, r * sin(tau * i / segments) / 1000, height + h / 1000)
            for r, h in rings for i in range(segments)]

base = vessel(profiles[0])
rings = len(base) // segments
faces = [tuple(reversed(range(segments)))]
for j in range(rings - 1):
    for i in range(segments):
        a = j * segments + i
        b = j * segments + (i + 1) % segments
        faces.append((a, b, b + segments, a + segments))
faces.append(tuple(range(len(base) - segments, len(base))))
# Share vertices along adjacent bands so the profile and its normals both
# interpolate smoothly as the walls rise. Darken the inside and the foot.
mesh = bpy.data.meshes.new("Steengoed")
mesh.from_pydata(base, [], faces)
attr = mesh.color_attributes.new(name="COLOR_0", type="BYTE_COLOR", domain="CORNER")
for i, face in enumerate(mesh.polygons):
    j = (i - 1) // segments
    face.use_smooth = 0 <= j < rings - 1
    tint = "fdfcf8" if 0 < j < 17 else "c3c0b9"
    if j in (2, 10, 14):
        tint = "b9c9ae"
    for corner in face.loop_indices:
        attr.data[corner].color = colour(tint)
mesh.update()
pot = bpy.data.objects.new("Steengoed", mesh)
bpy.context.collection.objects.link(pot)
pot.shape_key_add(name="Basis")
for label, profile in zip(("Pull", "Round", "Rim"), profiles[1:]):
    key = pot.shape_key_add(name=label)
    for vertex, point in zip(key.data, vessel(profile), strict=True):
        vertex.co = point
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static" / "game" / "Potter.glb"),
    export_format="GLB", export_materials="NONE", export_vertex_color="ACTIVE",
    export_morph=True, export_animations=False, export_yup=True,
)
