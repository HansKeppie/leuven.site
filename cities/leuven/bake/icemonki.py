"""Martelarenlaan 221. Run blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/icemonki.py"""
from pathlib import Path
from math import cos, sin, pi
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import box, rod, save, sign, oval, turned
from shop_elevation import begin, export, pane

begin()
frame, white, red, stone = "312f31", "fffaf1", "c93630", "88847f"
bays = [-3.55, -0.035, 3.48]
box(0.325, 2.93, -0.043, 11.55, 6.46, 0.261, "bca37d")
save("IceMonki_Brick")
glass = []
for i, x in enumerate(bays):
    w = 3.173 if i == 0 else 3.244
    if i == 1:
        for side in (-1, 1):
            glass.append(pane(x+side*1.178, 0.041, 2.583, 0.841, frame, z=0.185, mullions=0))
            box(x+side*0.103, 1.15, 0.278, 0.031, 0.49, 0.069, stone)
        glass.append(pane(x, 0.048, 2.583, 1.528, frame, z=0.182))
        box(x, 0.017, 0.163, 1.561, 0.086, 0.315, stone)
    else:
        glass.append(pane(x, 0.056, 2.583, w, frame, z=0.19, mullions=0))
        box(x, 0.049, 0.146, w, 0.12, 0.228, stone)
    glass.append(pane(x, 3.996, 5.436, 1.824, frame, frame=0.084, z=0.18))
    box(x, 3.958, 0.147, 1.949, 0.081, 0.235, stone)
    box(x, 2.831, 0.167, w+0.091, 0.472, 0.185, white)
    box(x, 2.577, 0.166, w+0.093, 0.047, 0.226, frame)
    box(x, 3.121, 0.208, 0.206, 0.117, 0.305, frame)
    box(x, 3.054, 0.334, 0.189, 0.032, 0.069, white)
for x in [-1.813, 1.717]:
    for y in [1.579, 3.004]:
        box(x, y, 0.119, 0.197, 0.163, 0.122, white)
for x in (-5.346, 5.305):
    rod((x, 0.01, 0.182), (x, 6.12, 0.182), 0.047, frame)
    for y in (0.32, 1.75, 4.1, 5.83):
        box(x, y, 0.182, 0.118, 0.058, 0.124, stone)
box(0.325, 6.15, 0.059, 11.56, 0.097, 0.36, stone)
save("IceMonki_Joinery")
for panel in glass:
    box(*panel)
save("IceMonki_Glass")
for x in bays:
    sign("ICE MONKI", x, 2.831, 0.274, 1.867, 0.261, red)
save("IceMonki_Sign")

# Low seats and small café tables, seen through the outer display bays.
for x in (bays[0], bays[2]):
    for u in (-0.794, 0.774):
        box(x+u, 0.758, 0.208, 0.89, 0.038, 0.061, "ae835e")
        box(x+u, 0.413, 0.198, 0.063, 0.67, 0.033, frame)
        for side in (-1, 1):
            seat = x+u+side*0.422
            for leg in (-1, 1):
                rod((seat+leg*0.193, 0.127, 0.216), (seat+leg*0.109, 0.478, 0.216), 0.016, stone)
            box(seat, 0.472, 0.209, 0.392, 0.046, 0.057, "c4c0ac")
            box(seat+0.086*side, 0.704, 0.206, 0.346, 0.334, 0.053, "dad5c1", -0.164*side)
    for u in (-1.074, 0, 1.074):
        rod((x+u, 2.532, 0.224), (x+u, 2.091, 0.224), 0.009, frame)
        turned(x+u, 2.071, 0.219, [(-0.02, 0.115), (0.092, 0.033)], "b08453", 12)
save("IceMonki_Cafe")
for x in (bays[0], bays[2]):
    for u in (-1.074, 0, 1.074):
        oval(x+u, 2.041, 0.232, 0.055, 0.061, 0.038, "ffd499", 8)
save("IceMonki_Led")

# The freestanding cone sits on the low grass strip, 5.6 cm below the shop.
# Generate the waffle pattern as intersecting helices on the tapered shell.
u, d = -3.23, 7.2
turned(u, -0.056, d, [(-0.082, 0.295), (0.04, 0.352), (0.078, 0.344), (0.169, 0.085)], "aa8772", 28)
turned(u, 0, d, [(0.081, 0.038), (1.206, 0.338), (1.245, 0.356), (1.296, 0.351)], "c77f37", 32)
for i in range(13):
    for direction in [-1, 1]:
        path = []
        for j in range(19):
            angle = i*2*pi/13 + direction*j*0.146
            radius = 0.041 + 0.3*j/18
            path.append((u + radius*cos(angle), 0.081 + j*0.0625, d + radius*sin(angle)))
        for a, b in zip(path, path[1:]):
            rod(a, b, 0.008, "efb360", 5)
for offset, colour in [(-0.17, "e47799"), (0.17, "9ed34f")]:
    oval(u+offset, 1.431, d, 0.246, 0.244, 0.307, colour, 16)
turned(u, 1.57, d, [(0, 0.228), (0.053, 0.318), (0.131, 0.288), (0.238, 0.192),
                   (0.288, 0.172), (0.43, 0.026)], white, 24)
save("IceMonki_Cone")
export("IceMonki")
