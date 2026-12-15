"""Lüdenscheidsingel at Engels Plein. Local X follows the road downhill.
The tops of the fourteen-metre frames follow the survey, their feet extend
below the sloping square. The concrete slab itself lives in the road tile.
"""

from pathlib import Path
from math import atan, hypot
import json
import sys
import bpy

out = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(out / "bake"))
from blender_mesh import add, box, rod, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

piers = json.loads((out.parents[1] / "shared/engelsPiers.json").read_text())
stone, ash, cap, line = "b9b1a3", "968e82", "ccc4b6", "6d665c"
iron, zinc = "414648", "8e9390"


def grade(x):
    return 32.94 - x * 0.028


def pier(x, z, w, d, bottom, top, colour):
    # Plan chamfers from the KNW contours.
    a, b = w / 2, d / 2
    outline = [
        (-a, -b + 0.3),
        (-a + 0.3, -b),
        (a - 0.3, -b),
        (a, -b + 0.3),
        (a, b - 0.3),
        (a - 0.3, b),
        (-a + 0.3, b),
        (-a, b - 0.3),
    ]
    add(
        [(x + u, y, z + v) for y in (bottom, top) for u, v in outline],
        [(i, i + 8, (i + 1) % 8 + 8, (i + 1) % 8) for i in range(8)],
        colour,
    )


for x, z in piers:
    paired = abs(z) > 4
    w, d = (2.52, 1.53) if paired else (2.02, 4.05)
    y = grade(x)
    pier(x, z, w, d, 16, y - 3.93, stone)
    pier(x, z, w + 0.02, d + 0.02, 17, 19.92, ash)
    # Horizontal shutter joints and dark form-tie sockets.
    for j in range(1, 7):
        h = y - 4.1 - 1.74 * j
        if h < 20:
            break
        pier(x, z, w + 0.012, d + 0.012, h - 0.014, h + 0.012, ash)
        for side in (-1, 1):
            for dz in (-0.38, 0.38):
                rod(
                    (x + side * w / 2, h + 0.19, z + dz),
                    (x + side * (w / 2 + 0.009), h + 0.19, z + dz),
                    0.028,
                    line,
                    6,
                )
    if paired:
        # Rainwater discharges at the inner edge of each portal.
        dx = x - 1.375
        rod((dx, 18, z), (dx, y - 1.65, z), 0.107, iron)
        rod((dx, y - 1.65, z), (dx + 0.5, y - 1.27, z), 0.107, iron)
        for j in range(7):
            h = y - 2.85 - j * 1.83
            if h < 19:
                break
            rod((dx, h - 0.05, z), (dx, h + 0.05, z), 0.128, zinc)
            box(x - 1.27, h, z, 0.23, 0.1, 0.115, iron)
        if z < 0:
            continue

    # A crosshead seats the girders in pairs. Taper the projecting ends
    # back to the outside edge of each column.
    half = 1.22 if paired else 0.99
    edge = 10.12 if paired else 2
    profile = [(-11.98, -2.36), (11.98, -2.36), (11.98, -3.02), (edge, -4.06), (-edge, -4.06), (-11.98, -3.02)]
    add(
        [(x + t, y + h, v) for t in (-half, half) for v, h in profile],
        [(i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6) for i in range(6)]
        + [tuple(range(6)), tuple(reversed(range(6, 12)))],
        stone,
    )
    for v in [-7.3, 7.3]:
        box(x, y - 3.2, v, 2 * half + 0.015, 1.66, 0.025, ash)
    for k in range(10):
        v = (k - 4.5) * 2.38
        box(x, y - 2.34, v, 1.84, 0.22, 0.93, line)
        box(x, y - 2.21, v, 1.85, 0.116, 1.04, cap)

# Ten inclined, flanged beams. The sky slit between the carriageways
# remains open between crossheads. Keep the concrete in the fitted span.
slope = -atan(0.028)
for k in range(10):
    v = (k - 4.5) * 2.38
    for drop, h, d, colour in [(1.37, 0.28, 1.08, ash), (1.83, 0.74, 0.56, ash), (2.14, 0.245, 0.88, stone)]:
        box(1.7, grade(1.7) - drop, v, 275.12 * hypot(1, 0.028), h, d, colour, slope)
for side in [-1, 1]:
    box(1.7, grade(1.7) - 1.21, 12.12 * side, 275.12 * hypot(1, 0.028), 0.34, 0.21, ash, slope)
    box(1.7, grade(1.7) - 0.98, 12.17 * side, 275.12 * hypot(1, 0.028), 0.079, 0.21, cap, slope)
save("Viaduct")
bpy.ops.export_scene.gltf(
    filepath=str(out / "static/game/EngelsPlein.glb"),
    export_format="GLB",
    export_yup=True,
    export_materials="NONE",
    export_vertex_color="ACTIVE",
)
