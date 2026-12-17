"""blender -b --factory-startup --python-exit-code 1 -P cities/leuven/bake/longboard.py

Original electric longboard, in metres. Forward is +Z. One wheel is instanced
four times and rolls about local X. The deck banks above the two trucks.
"""

import bpy
import sys
from pathlib import Path
from math import cos, sin, pi

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, loft, rod, save, turned

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

grip, carbon, alloy = "20262d", "111a23", "acb5bb"
orange, petrol, cream = "ed5e22", "157b83", "fff1cf"
# Shallow concave, wheel cutouts, rounded kick tails. Width is the
# half-section. The middle of the standing surface is 116 mm above ground.
stations = [
    (0, 0.121, 0),
    (0.115, 0.127, 0),
    (0.25, 0.134, 0),
    (0.296, 0.132, 0.001),
    (0.319, 0.123, 0.002),
    (0.333, 0.109, 0.004),
    (0.35, 0.08, 0.006),
    (0.365, 0.071, 0.008),
    (0.412, 0.071, 0.012),
    (0.435, 0.079, 0.016),
    (0.453, 0.095, 0.021),
    (0.467, 0.098, 0.026),
    (0.483, 0.09, 0.033),
    (0.496, 0.071, 0.039),
    (0.505, 0.044, 0.044),
    (0.51, 0.013, 0.046),
]
rows = [(-z, w, h) for z, w, h in stations[:0:-1]] + stations
strips = [-1, -0.96, -0.9, -0.75, -0.45, -0.22, -0.12, -0.06, 0, 0.06, 0.12, 0.22, 0.45, 0.75, 0.9, 0.96, 1]


def vertex(row, u, drop=0):
    z, width, rise = row
    return (u * width, 0.116 + rise + 0.006 * u**4 - drop, z)


for i, (a, b) in enumerate(zip(rows, rows[1:])):
    for u, v in zip(strips, strips[1:]):
        edge = abs((u + v) * 0.5)
        colour = grip
        if edge > 0.96:
            colour = "d59555"
        elif edge > 0.9:
            colour = petrol
        elif edge < 0.06 or (0.12 < edge < 0.22 and a[0] > 0.32):
            colour = cream if a[0] > 0.32 else petrol
        elif a[0] < -0.45 and edge < 0.9:
            colour = orange
        for drop, c in [(0, colour), (0.015, petrol)]:
            face = [vertex(a, u, drop), vertex(b, u, drop), vertex(b, v, drop), vertex(a, v, drop)]
            add(face, [(0, 1, 2, 3) if not drop else (3, 2, 1, 0)], c)
    # Alternating maple / dark veneer ply, visible in the edge of the deck.
    for side in (-1, 1):
        for top, bottom, c in [
            (0, 0.002, carbon),
            (0.002, 0.006, "f2bf75"),
            (0.006, 0.009, "915731"),
            (0.009, 0.013, "edbc79"),
            (0.013, 0.015, petrol),
        ]:
            face = [
                vertex(a, side, top),
                vertex(a, side, bottom),
                vertex(b, side, bottom),
                vertex(b, side, top),
            ]
            add(face, [(3, 2, 1, 0) if side > 0 else (0, 1, 2, 3)], c)

for side in (-1, 1):
    row = rows[-1 if side > 0 else 0]
    for u, v in zip(strips, strips[1:]):
        face = [vertex(row, u), vertex(row, u, 0.015), vertex(row, v, 0.015), vertex(row, v)]
        add(face, [(0, 1, 2, 3) if side > 0 else (3, 2, 1, 0)], "dca460")
    # Two four-bolt patterns passing through the deck into the bases.
    for x in [-0.025, 0.025]:
        for d in [0.363, 0.412]:
            h = 0.125 if d < 0.4 else 0.129
            turned(x, h, side * d, [(-0.003, 0.005), (0.0006, 0.006), (0.001, 0.004)], alloy, 10)
            turned(x, h, side * d, [(0.0011, 0.0024), (0.0015, 0.0024)], carbon, 6)

# Battery enclosure with a ribbed alloy heat sink, charging socket and trim.
loft(
    [
        (0, 0.057, 0, 0.082, 0.257),
        (0, 0.064, 0, 0.096, 0.276),
        (0, 0.098, 0, 0.101, 0.287),
        (0, 0.102, 0, 0.101, 0.287),
    ],
    carbon,
    32,
)
for i in range(-5, 6):
    box(0.011 * i, 0.056, 0, 0.006, 0.005, 0.35, "384047")
for s in (-1, 1):
    box(s * 0.097, 0.081, 0, 0.006, 0.02, 0.15, "334954")
    box(s * 0.101, 0.081, 0, 0.002, 0.006, 0.095, orange)
    rod((s * 0.093, 0.079, 0.084), (s * 0.101, 0.079, 0.084), 0.009, alloy, 16)
    rod((s * 0.101, 0.079, 0.084), (s * 0.103, 0.079, 0.084), 0.006, carbon, 16)
# Brackets below the two kick tails follow the bank of the deck.
for end in (-1, 1):
    box(0, 0.122, end * 0.479, 0.143, 0.027, 0.045, carbon)
    box(0, 0.132, end * 0.493, 0.112, 0.021, 0.018, "34434c")
save("Deck")
for end, part, lens in [(-1, "Tail", "e3331c"), (1, "Headlight", "e6f4ff")]:
    for s in (-1, 1):
        box(s * 0.038, 0.124, end * 0.505, 0.057, 0.017, 0.008, lens)
        box(s * 0.068, 0.124, end * 0.497, 0.007, 0.017, 0.024, lens)
    save(part)

# The matching trucks share a pivot at axle height. Mirror the front truck
# about Y when instancing. Both rear motors sit inboard of the urethane.
box(0, 0.054, 0, 0.087, 0.013, 0.081, "38424a")
rod((0, 0.055, 0.029), (0, 0, 0), 0.014, alloy, 12)
rod((0, 0.049, -0.015), (0, 0.003, 0.022), 0.013, carbon, 12)
rod((0, 0.029, 0), (0, 0.014, 0.013), 0.018, orange, 16)
rod((-0.111, 0, 0), (0.111, 0, 0), 0.011, alloy, 16)
for s in (-1, 1):
    rod((0, 0.014, 0.012), (s * 0.083, 0, 0), 0.013, "5b656b", 12)
save("Truck")
for s in (-1, 1):
    rod((s * 0.038, 0, 0), (s * 0.101, 0, 0), 0.031, "273039", 24)
    for x in [0.043, 0.052, 0.061, 0.07, 0.079, 0.088]:
        rod((s * x, 0, 0), (s * (x + 0.004), 0, 0), 0.032, carbon, 24)
    rod((s * 0.094, 0, 0), (s * 0.099, 0, 0), 0.032, orange, 24)
    rod((s * 0.043, 0.008, 0), (s * 0.049, 0.013, 0.077), 0.004, carbon)
    rod((s * 0.049, 0.013, 0.077), (s * 0.052, 0.028, 0.15), 0.004, carbon)
save("Motors")


# Rounded 110 mm longboard wheels. Recessed, vented hubs and contrasting
# marks on the rim make rotation visible even at walking pace.
def band(x0, r0, x1, r1, c, n=36):
    pts = [
        (x, cos(i * 2 * pi / n) * r, sin(i * 2 * pi / n) * r)
        for x, r in [(x0, r0), (x1, r1)]
        for i in range(n)
    ]
    add(pts, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], c, n)


for side in (-1, 1):
    profile = [
        (0, 0.055),
        (0.022, 0.055),
        (0.026, 0.054),
        (0.029, 0.05),
        (0.029, 0.045),
        (0.029, 0.042),
        (0.029, 0.033),
        (0.027, 0.03),
        (0.021, 0.03),
    ]
    for i, ((x, r), (u, v)) in enumerate(zip(profile, profile[1:])):
        section = (x, r, u, v) if side > 0 else (-u, v, -x, r)
        band(*section, cream if i == 4 else orange)
    for i in range(7):
        a = i * 2 * pi / 7
        rod(
            (side * 0.023, 0.01 * cos(a), 0.01 * sin(a)),
            (side * 0.023, 0.03 * cos(a + 0.27), 0.03 * sin(a + 0.27)),
            0.0038,
            alloy if i == 0 else "555d65",
            8,
        )
    rod((side * 0.021, 0, 0), (side * 0.03, 0, 0), 0.014, "434c55", 20)
    rod((side * 0.03, 0, 0), (side * 0.033, 0, 0), 0.009, alloy, 6)
    rod((side * 0.033, 0, 0), (side * 0.034, 0, 0), 0.005, carbon, 12)
rod((-0.021, 0, 0), (0.021, 0, 0), 0.031, carbon, 32)
save("Wheel")
bpy.ops.export_scene.gltf(
    filepath=str(Path(__file__).resolve().parents[1] / "static/game/Longboard.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
