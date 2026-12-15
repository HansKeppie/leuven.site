"""Fictional harbour zipline launch. Run from Blender in background mode.

The deck surface is at Y=0, with its front edge behind the starting trolley.
All dimensions are in metres. The tower only appears during this activity.
"""
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import box, rod, save, sign, turned

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
ink, rail, ochre, ivory, rust = "1b3842", "6d8b8e", "f7b037", "f5e4bd", "a54832"
timber = ["ba8350", "b98150", "cf9661", "c08756"]
# A tapered iron lattice in the colours of the harbour cranes.
def joint(i, side, end):
    wide = 1.65 + 1.17 * (1 - i / 12)
    return (side * wide, -57.85 + 4.8 * i, 2.9 + end * wide)


for side in [-1, 1]:
    for end in [-1, 1]:
        x, y, z = joint(0, side, end)
        box(x, y, z, .92, .68, .92, "92887a")
        rod(joint(0, side, end), joint(12, side, end), .15, ink, 10)
        for i in range(12):
            a = joint(i, side, end)
            b = joint(i, -side, end) if side == end else joint(i, side, -end)
            rod(a, b, .077, ink)
            rod(a, joint(i+1, -side, end), .053, rail)
            rod(a, joint(i+1, side, -end), .053, rail)
        for i in [3, 6, 9]:
            a, b, c = joint(i, side, end)
            box(a, b, c, .41, .47, .41, rust)

# Plank seams, toe boards, anti-slip strips and two handrails.
for i in range(28):
    box(0, -.089, .51 + .19 * i, 4.15, .178, .185, timber[(i * 3 + i // 7) % 4])
for s in [-1, 1]:
    box(s * 1.73, -.31, 3.06, .23, .36, 5.59, ink)
    box(s * 2.008, .088, 3.08, .078, .176, 5.27, ochre)
    for i in range(7):
        z = .5 + i * .856
        rod((s*2, 0, z), (s*2, 1.12, z), .043, ink)
        turned(s*2, 0, z, [(0, .107), (.061, .107)], rail)
    for y in [.5, 1.12]:
        rod((s*2, y, .5), (s*2, y, 5.65), .04, ochre)
    for i in range(4):
        box(s * 1.03, .006, .485 + .145 * i, 1.8, .012, .075, ink if i % 2 else ochre)
    box(s * 1.9, -.31, .48, .16, .37, .13, rust)
for y in [.5, 1.12]:
    rod((-2, y, 5.65), (2, y, 5.65), .04, ochre)
box(0, -.33, .38, 4.09, .27, .104, ink)
box(0, -.4, 5.68, 4.2, .62, .14, ink)
sign("VAARTKOM", 0, -.4, 5.758, 3.04, .35, ivory)
save("Kabeltoren")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Kabeltoren.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
