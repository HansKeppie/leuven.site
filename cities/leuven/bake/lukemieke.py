"""Vlamingenstraat 55. Run blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/lukemieke.py"""
from math import cos, sin, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, rod, save, sign
from shop_elevation import begin, export, pane
from lukemieke_interior import interior

begin()
wood, brick, ivory, grey, iron = "482820", "905340", "f7f0d7", "898789", "33302b"
bays = [-1.91, 0, 1.91]
# The tile has just one storey here. Extend the front up to the party walls,
# closing the roof behind the parapet before it meets the lower rear wing.
box(-0.006, 5.28, -0.035, 5.77, 3.44, 0.208, brick)
# Cut all three openings. The two brick aprons stop below their sills.
for x, w in [(-2.732, .316), (-.955, .582), (.955, .582), (2.721, .294)]:
    box(x, 1.66, -.035, w, 3.8, .208, brick)
for x in (0, 1.91):
    box(x, .418, -.035, 1.33, 1.316, .208, brick)
for x in (-2.82, 2.81):
    box(x, 5.02, -3.64, 0.13, 3.94, 7.25, brick)
# Start above the ceiling so no brick crosses the panel over the buffet.
box(-0.006, 5.32, -7.24, 5.77, 3.36, 0.14, brick)
save("Lukemieke_Brick")

slate = "44454a"
for a, b, y, h in ((0.15, -3.62, 7.0, 9.1), (-3.62, -7.34, 9.1, 7.0)):
    add([(-2.89, y, a), (2.88, y, a), (2.88, h, b), (-2.89, h, b)], [(0, 1, 2, 3)], slate)
    for x in (-2.89, 2.88):
        add([(x, y, a), (x, h, b), (x, 6.96, b), (x, 6.96, a)], [(0, 1, 2, 3)], brick)
    for j in range(1, 22):
        z, level = a + (b-a)*j/22, y + (h-y)*j/22
        rod((-2.89, level, z), (2.88, level, z), 0.014, "606167", 5)
glass = []
for x in (-1.71, 1.71):
    box(x, 7.83, -1.68, 1.27, 1.19, 2.15, slate)
    box(x, 8.44, -1.68, 1.45, 0.09, 2.38, iron)
    glass.append(pane(x, 7.45, 8.36, 1.05, wood, z=-0.54))
save("Lukemieke_Slate")

for x in bays:
    box(x, 3.64, 0.128, 1.49, 0.161, 0.154, grey)
    if x == bays[0]:
        box(x, 0.038, 0.16, 1.4, 0.237, 0.348, "575553")
    else:
        box(x, 1.032, 0.158, 1.49, 0.09, 0.235, grey)
for x, w in [(-2.756, 0.264), (0.826, 4.1)]:
    box(x, 0.112, 0.09, w, 0.79, 0.121, "a69e8c")
for y, d, h in [(4.16, 0.23, 0.103), (4.248, 0.29, 0.075), (6.86, 0.29, 0.11), (6.99, 0.44, 0.16)]:
    box(-0.006, y, 0.068, 5.77, h, d, ivory)
for x in (-2.838, 2.826):
    rod((x, 0, 0.212), (x, 6.95, 0.212), 0.048, grey)
    for y in (0.55, 3.98, 6.65):
        box(x, y, 0.212, 0.117, 0.052, 0.114, iron)
save("Lukemieke_Stone")

# Three round fanlights joined by a pale horizontal band at the spring line.
for x in bays:
    points = [(x + r*cos(i*pi/24), 5.768 + r*sin(i*pi/24), 0.169)
              for i in range(25) for r in (0.634, 0.779)]
    add(points, [(j, j+1, j+3, j+2) for j in range(0, 48, 2)], ivory)
    for side in (-1, 1):
        box(x + side*0.794, 5.833, 0.116, 0.323, 0.131, 0.106, ivory)
save("Lukemieke_Arches")
lights = []
for x in bays:
    glass.append(pane(x, 4.28, 5.79, 1.293, wood))
    if x == bays[0]:
        lights.append(pane(x, 2.917, 3.56, 1.328, wood, mullions=0))
        for dx in (-.633,.633):
            box(x+dx,1.53,.15,.062,2.77,.077,wood)
    else:
        lights.append(pane(x, 1.076, 3.56, 1.328, wood, transom=2.92))
save("Lukemieke_Joinery")
for panel in lights:
    box(*panel)
save("Lukemieke_ShopGlass")
box(-1.91, 0.266, 0.158, 1.198, 0.215, 0.081, wood)
for x in (-2.47, -1.35):
    box(x, 1.541, .15, .076, 2.766, .077, wood)
box(-1.91,2.874,.15,1.198,.083,.077,wood)
rod((-2.347, 1.15, 0.244), (-2.347, 1.96, 0.244), 0.019, "c4c0af")
for y in (1.24, 1.87):
    rod((-2.347, y, 0.244), (-2.347, y, 0.16), 0.02, grey)
sign("LUKEMIEKE", -1.91, 2.106, 0.157, 1.032, 0.194, ivory)
save("Lukemieke_Door")
box(-1.91,1.59,.131,1.05,2.5,.024,"394349")
save("Lukemieke_Pane")
for panel in glass:
    box(*panel)
for x in bays:
    add([(x + 0.65*cos(i*pi/24), 5.768 + 0.65*sin(i*pi/24), 0.117) for i in range(25)],
        [(0, i, i+1) for i in range(1, 24)], "394349")
save("Lukemieke_Glass")

# Two faces on the perpendicular projecting board. Each letter faces approaching walkers.
for y in (4.77, 6.54):
    rod((0.959, y, 0.041), (0.959, y, 0.96), 0.029, iron)
box(0.959, 5.65, 0.61, 0.075, 1.916, 0.62, ivory)
for side in (-1, 1):
    for i, letter in enumerate("LUKEMIEKE"):
        sign(letter, 0.959 + side*0.044, 6.442 - i*0.18, 0.61, 0.12 if letter != "I" else 0.028,
             0.135, "486233", side*pi/2)
    sign("TUINTERAS", 0.959 + side*0.044, 4.819, 0.61, 0.496, 0.07, "486233", side*pi/2)
for x in (-0.955, 0.955):
    rod((x, 4.125, 0.08), (x, 4.091, 0.39), 0.022, iron)
    box(x, 4.03, 0.39, 0.125, 0.133, 0.181, iron)
    box(x, 3.96, 0.39, 0.093, 0.015, 0.135, ivory)
box(-0.955, 1.454, 0.128, 0.379, 0.722, 0.092, "2c2327")
for y in (1.314, 1.64):
    box(-0.955, y, 0.18, 0.25, 0.023, 0.016, grey)
box(-0.955, 2.27, 0.119, 0.188, 0.186, 0.077, ivory)
sign("55", -0.955, 2.27, 0.165, 0.132, 0.086, iron)
save("Lukemieke_Sign")
interior()
export("Lukemieke")
