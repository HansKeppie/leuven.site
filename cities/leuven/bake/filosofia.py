"""Parkstraat 2. Run blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/filosofia.py"""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import box, rod, save, sign
from shop_elevation import begin, export, pane

begin()
olive, cream, iron, limestone, granite = "555640", "f9eed1", "282724", "bba992", "989490"
bays = [-3.34, -1.78, -0.16, 1.46, 3.08]
glass = []
# The west edge of this wall is the corner of Naamsestraat.
box(0, 3.51, -0.044, 8.18, 7.64, 0.225, "a5573c")
save("Filosofia_Brick")

# Irregular pale blocks below the windows and either side of the door.
for row in range(16):
    y = -0.218 + row * 0.217
    for a, b in ([(-4.09, 4.09)] if y < 0.76 or row == 15 else [(-1.22, -0.74), (0.39, 0.88), (3.68, 4.09)]):
        u = a
        while u < b - 0.02:
            width = min(b-u, (0.39, 0.65, 0.54, 0.76)[(row+int(4*u)) % 4])
            colour = (limestone, "c4b8a7", "b2a595", "bdb19f")[(row+int(u*2)) % 4]
            box(u+width/2, y, 0.078, width-0.007, 0.209, 0.048, colour)
            u += width
for y in (3.89, 5.85, 7.35):
    box(0, y, 0.083, 8.19, 0.097, 0.269, cream)
box(0, 7.426, 0, 8.19, 0.098, 0.415, limestone)
for x in bays:
    box(x, 3.144, 0.074, 1.41, 0.138, 0.079, granite)
    if x not in (bays[0], bays[2]):
        box(x, 0.777, 0.143, 1.39, 0.106, 0.239, granite)
for x in (bays[0], bays[2]):
    box(x, 0.023, 0.132, 1.139, 0.186, 0.303, "534f47")
save("Filosofia_Stone")

# The separate entrance at the far left has a glazed fanlight.
for i, x in enumerate(bays):
    if i in (0, 2):
        box(x, 1.228, 0.128, 1.102, 2.274, 0.046, olive)
        for j in range(6):
            box(x-0.445+j*0.178, 1.242, 0.152, 0.17, 2.2, 0.015, "63604c")
        glass.append(pane(x, 2.35, 3.08, 1.14, olive, mullions=2))
        glass.append(pane(x, 1.42, 2.137, 0.614, olive, z=0.201, frame=0.038, transom=1.779))
        box(x, 0.996, 0.176, 0.38, 0.064, 0.038, "c4a26b")
        rod((x+0.38, 1.051, 0.23), (x+0.49, 1.051, 0.23), 0.026, "d2b07c")
    else:
        glass.append(pane(x, 0.82, 1.994, 1.169, olive, mullions=0))
        glass.append(pane(x, 1.994, 3.08, 1.169, olive, frame=0.043, mullions=3))
        for y in [2.364, 2.714]:
            box(x, y, 0.153, 1.163, 0.036, 0.07, olive)
    for y, h, blind in [(3.94, 1.62, i == 0), (5.91, 1.21, i in (0, 2))]:
        box(x, y+h+0.041, 0.092, 1.266, 0.086, 0.081, "b57556")
        if blind:
            continue
        glass.append(pane(x, y, y+h, 1.152, olive, transom=y+h*0.749))
        for level in (0.09, 0.17, 0.76):
            rod((x-0.63, y+level, 0.306), (x+0.63, y+level, 0.306), 0.019, iron)
        for side in (-1, 1):
            u = x+side*0.594
            rod((u, y, 0.306), (u, y+0.8, 0.306), 0.019, iron)
            rod((u, y+0.16, 0.306), (u, y+0.16, 0.087), 0.017, iron)
            rod((u, y+0.17, 0.311), (x-side*0.594, y+0.76, 0.311), 0.012, iron)
rod((3.93, 0, 0.177), (3.93, 7.35, 0.177), 0.047, "b35027")
for y in (0.54, 1.93, 3.36, 5.58, 7.06):
    box(3.93, y, 0.171, 0.109, 0.061, 0.11, iron)
save("Filosofia_Joinery")
for panel in glass:
    box(*panel)
for x, count in ((bays[1], 5), (bays[3], 3)):
    for i in range(count):
        for row in range(3):
            box(x + (i-(count-1)/2)*0.202, 0.152 + row*0.207, 0.143, 0.184, 0.19, 0.055, "55606c")
save("Filosofia_Glass")

box(-0.16, 3.514, 0.179, 4.446, 0.562, 0.119, "343b48")
sign("La Filosofia", -0.16, 3.527, 0.249, 2.27, 0.335, cream)
for i, colour in enumerate(("287747", cream, "bf382f")):
    box(-1.64 + i*1.48, 3.25, 0.242, 1.48, 0.032, 0.024, colour)
    box(-1.79 + i*1.63, 3.824, 0.256, 0.144, 0.086, 0.194, iron)
for x, word in [(-1.816, "Pizzeria"), (1.496, "Ristorante")]:
    box(x, 3.514, 0.241, 0.871, 0.087, 0.013, cream)
    sign(word, x, 3.514, 0.254, 0.558, 0.078, iron)
box(3.014, 3.627, 0.147, 0.793, 0.235, 0.081, "14528c")
sign("Parkstraat", 3.014, 3.627, 0.194, 0.695, 0.114, cream)
box(0.633, 1.56, 0.141, 0.253, 0.224, 0.067, cream)
sign("2", 0.633, 1.56, 0.18, 0.093, 0.128, iron)
box(-0.98, 1.435, 0.129, 0.369, 0.553, 0.073, iron)
sign("MENU", -0.98, 1.572, 0.178, 0.286, 0.061, cream)
for j in range(5):
    box(-0.98, 1.474-j*0.046, 0.17, 0.225-j*0.015, 0.009, 0.007, cream)
save("Filosofia_Sign")
export("Filosofia")
