"""Maria-Theresiastraat 52. Run Blender with --background --factory-startup --python-exit-code 1 --python cities/leuven/bake/mediterranee.py"""
from pathlib import Path
import sys
from random import Random

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, oval, rod, save, sign
from shop_elevation import begin, export, pane

begin()
rng = Random(52)
aluminium, iron, bronze = "b1b8bb", "393434", "9a7e61"
cream, blue = "fdf3d7", "214d8c"
glass = []

# The short two-window storey closes the gap above the blue fascia.
box(0, 1.57, -0.024, 4.33, 3.74, 0.172, iron)
box(0, 4.582, -1.97, 4.32, 2.45, 4.052, "a79d91")
for x in (-1.88, 0, 1.88):
    box(x, 4.57, 0.078, 0.14, 2.47, 0.13, "d8ccba")
for x in (-0.94, 0.94):
    glass.append(pane(x, 3.56, 5.57, 1.69, "504843", mullions=1, transom=5.17))
box(0, 5.868, -1.893, 4.33, 0.124, 4.27, "6c7073")
for x in (-2.116, 2.116):
    rod((x, 0.02, 0.127), (x, 5.84, 0.127), 0.036, "686466")
save("Mediterranee_Street")

for x in (-1.21, 1.21):
    glass.append(pane(x, 0.14, 2.466, 1.238, bronze, mullions=0))
    box(x, 0.135, 0.151, 1.26, 0.135, 0.086, "1e2021")
glass.append(pane(0, 0.08, 2.466, 1.189, bronze, mullions=0, transom=2.102))
box(0, 2.262, 0.168, 1.151, 0.27, 0.035, "cab294")
rod((0.483, 0.905, 0.232), (0.483, 1.474, 0.232), 0.018, "e3cb99")
box(0, 0.013, 0.57, 1.065, 0.021, 0.75, "46434a")
box(1.995, 0.889, 0.099, 0.154, 0.39, 0.066, "dbd1bf")
save("Mediterranee_Joinery")
for panel in glass:
    box(*panel)
save("Mediterranee_Glass")

# Fold-out canopy and the lighter illustrated sign above it.
for x in (-1.956, 1.956):
    rod((x, 2.472, 0.104), (x, 2.583, 1.35), 0.022, aluminium)
    rod((x, 2.583, 1.35), (x, 2.984, 0.159), 0.028, aluminium)
add([(-1.99, 2.986, .159), (1.99, 2.986, .159), (1.99, 2.588, 1.36), (-1.99, 2.588, 1.36)],
    [(0, 3, 2, 1)], blue)
box(0, 2.587, 1.359, 4.025, 0.049, 0.046, aluminium)
box(0, 2.428, 1.353, 3.973, 0.281, 0.031, blue)
box(0, 3.263, 0.123, 4.149, 0.59, 0.087, cream)
box(0, 3.263, 0.175, 4.094, 0.521, 0.026, "8cbed7")
for side in (-1, 1):
    for i, col in enumerate(["457ba0", "48765b", "8ba13b"]):
        oval(side * (1.598 + 0.046*i), 3.134, 0.193 + i*0.017, 0.38, 0.112, 0.019, col)
save("Mediterranee_Canopy")
sign("52", 0, 2.251, 0.192, 0.16, 0.101, iron)
sign("MÉDITERRANÉE", 0, 2.422, 1.375, 1.74, 0.173, cream)
sign("MÉDITERRANÉE", 0, 3.261, 0.195, 2.174, 0.197, "34557b")
save("Mediterranee_Sign")

# Two rows of open fruit trays slope down towards the pavement.
for side in (-1, 1):
    u = side * 1.236
    for x in (u-0.551, u+0.551):
        for d in (0.284, 1.025):
            rod((x, -0.065, d), (x, 0.707, d), 0.021, aluminium)
        rod((x, 0.571, 1.056), (x, 1.472, 0.289), 0.023, aluminium)
        rod((x, 0.57, 1.055), (x, 0.57, 0.23), 0.024, aluminium)
    for h in (0.557, 0.682):
        box(u, h, 1.037, 1.181, 0.041, 0.041, aluminium)
    for j in range(3):
        x = u + (j-1)*0.396
        for k in range(2):
            h, d = 0.654 + k*0.421, 1.027 - k*0.35
            box(x, h, d, 0.386, 0.093, 0.018, "c4ae88")
            for edge in (-1, 1):
                a = x + edge*0.187
                rod((a, h, d), (a, h + 0.416, d-0.35), 0.019, "d6c6a9", 4)
            box(x, h+0.084, d-0.203, 0.376, 0.146, 0.368, "584536")
save("Mediterranee_Trays")

for side, colours in [(-1, ["e18e1e", "dc5039", "8aab41", "eee0ad", "d99f24", "889f45"]),
                      (1, ["edc74c", "b3cf52", "c54025", "f39525", "e06032", "bfcb61"])]:
    for j in range(3):
        for k in range(2):
            for row in range(4):
                for i in range(3):
                    x = side*1.236 + (j-1)*0.396 + (i-1)*0.116 + rng.uniform(-0.006, 0.006)
                    y = 0.723 + k*0.421 + row*0.102
                    d = 1.004 - k*0.35 - row*0.086
                    radius = rng.uniform(0.051, 0.064)
                    oval(x, y, d, radius, radius*1.06, radius, colours[j*2+k], 7)
save("Mediterranee_Produce")
export("Mediterranee")
