"""Léon Schreursvest 1. Run blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/kaminsky.py"""
from pathlib import Path
from math import atan2, hypot, pi, sin, cos
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import add, box, move, oval, rod, save, sign, vertices
from shop_elevation import begin, export, pane

begin()
plaster, cream, base, trim, dark = "ebe6d9", "fffaf0", "939086", "d5cbb9", "221e1e"
left, join, right = -11.535, 0.79, 4.452
bays = [-8.49, -5.04, -1.60]
corner = (-12.634, -2.152)
rear = (0.79, -14.263)
# The return beside the corner window runs diagonally down the alley.
# Close the parapet along the same diagonal as the tile.
outline = [(left, 0.038), (join, 0), rear, corner]


def wall(a, b, low, high, z, depth, colour):
    box((a+b)/2, (low+high)/2, z, b-a, high-low, depth, colour)


def along(start, a, b):
    move(start, (a[0]+b[0])/2, 0, (a[1]+b[1])/2, atan2(a[1]-b[1], b[0]-a[0]))


for i, a in enumerate(outline):
    b = outline[(i+1) % 4]
    w = hypot(a[0]-b[0], a[1]-b[1])
    start = len(vertices)
    box(0, 5.29, -0.035, w+0.026, 11.18, 0.186, plaster)
    for y, h, depth, colour in [(0.16, 0.89, 0.18, base), (3.98, 0.128, 0.29, trim),
                                (4.132, 0.163, 0.426, cream), (7.4, 0.084, 0.224, trim),
                                (10.51, 0.18, 0.268, trim), (10.722, 0.18, 0.43, cream),
                                (10.874, 0.127, 0.58, base)]:
        box(0, y, 0.047, w+0.051, h, depth, colour)
    along(start, a, b)
add([(u, 10.83, d) for u, d in outline], [(0, 1, 2, 3)], "787776")
# The annexe has its own flat roof below the first belt course.
wall(join, right, -0.29, 4.139, -0.045, 0.212, plaster)
wall(join, right, -0.28, 0.597, 0.103, 0.127, base)
wall(join, right, 4, 4.147, 0.128, 0.202, cream)
box(2.684, 4.036, -4.5, 3.923, 0.177, 9.26, "908e87")
box(4.471, 1.91, -4.503, 0.276, 4.21, 9.02, plaster)
# Close the edge of the remaining two-storey rear section over the lower roof.
wall(0.76, 3.433, 4.01, 6.668, -9.123, 0.116, base)
save("Kaminsky_Render")

# Horizontal joints stop at the edge of each opening.
for j in range(10):
    y = 0.657 + j*0.334
    for a, b in [(left, -10.015), (-6.967, -5.728), (-4.362, -3.12), (-0.083, 1.271), (3.948, right)]:
        wall(a, b, y, y+0.024, 0.104, 0.037, trim)
for x in (left+0.28, join-0.28):
    for j in range(19):
        box(x, 4.377 + j*0.319, 0.112, 0.478 if j % 2 else 0.617, 0.279, 0.093, plaster)
for x in (-10.293, -6.781, -3.311, 0.018):
    for y in (5.825, 8.877):
        box(x, y, 0.104, 1.066, 1.915, 0.076, trim)
        box(x, y, 0.15, 0.973, 1.804, 0.06, plaster)
        for side in (-1, 1):
            box(x, y+side*0.911, 0.196, 0.564, 0.112, 0.108, cream)
            box(x, y+side*0.655, 0.183, 0.739, 0.075, 0.079, cream)
            box(x+side*0.366, y, 0.188, 0.058, 1.37, 0.083, cream)
        for i in range(6):
            a = i*pi/3
            oval(x+0.127*cos(a), y+0.127*sin(a), 0.224, 0.089, 0.089, 0.037, cream, 6)
        oval(x, y, 0.255, 0.094, 0.094, 0.053, trim, 8)
save("Kaminsky_Relief")

glass = []
for x, w in [(bays[0], 3.047), (bays[2], 3.046), (2.611, 2.676)]:
    glass.append(pane(x, 0.689, 3.486, w, cream, z=0.211, frame=0.082, mullions=0, transom=2.635))
    box(x, 0.645, 0.163, w+0.16, 0.109, 0.312, base)
x = bays[1]
glass.append(pane(x, 0.18, 2.295, 1.397, cream, z=0.198, frame=0.088))
glass.append(pane(x, 2.295, 3.486, 1.397, cream, z=0.198, mullions=0))
box(x, 0.297, 0.222, 1.312, 0.249, 0.057, trim)
box(x, 0.069, 0.145, 1.619, 0.19, 0.392, base)
for side in (-1, 1):
    rod((x+side*0.136, 0.93, 0.244), (x+side*0.136, 1.37, 0.244), 0.018, dark)


def upper(x):
    for y, h in ((4.507, 2.369), (7.814, 2.139)):
        glass.append(pane(x, y, y+h, 1.262, cream, z=0.166, transom=y+h*0.716))
        for side in (-1, 1):
            box(x+side*0.659, y+h/2, 0.143, 0.088, h, 0.105, trim)
            box(x+side*0.61, y+h+0.146, 0.184, 0.165, 0.196, 0.136, trim)
        box(x, y+h+0.235, 0.171, 1.63, 0.102, 0.263, cream)
        box(x, y-0.057, 0.155, 1.445, 0.117, 0.267, trim)
        box(x, y+h+0.071, 0.229, 0.195, 0.21, 0.139, cream)


for x in bays:
    upper(x)
save("Kaminsky_Frames")
for panel in glass:
    box(*panel)
save("Kaminsky_Glass")

# Chamfer, name on the return and the two lines of upstairs windows.
for a, b, n in [(corner, (left, 0.038), 1), (rear, corner, 5)]:
    glass.clear()
    width = hypot(a[0]-b[0], a[1]-b[1])
    start = len(vertices)
    for j in range(n):
        x = ((j+0.5)/n-0.5)*width
        upper(x)
        glass.append(pane(x, 0.671, 3.48, 1.61 if n == 1 else 2.144, cream, z=0.18, mullions=0, transom=2.664))
    if n > 1:
        sign("KAMINSKY", x, 3.71, 0.179, 2.056, 0.273, dark)
    along(start, a, b)
    save("Kaminsky_Chamfer" if n == 1 else "Kaminsky_Return")
    for panel in glass:
        box(*panel)
    along(0, a, b)
    save("Kaminsky_Corner_Glass" if n == 1 else "Kaminsky_Alley_Glass")

sign("KAMINSKY", bays[1], 3.713, 0.176, 2.323, 0.309, dark)
box(-10.61, 3.668, 0.15, 1.122, 0.239, 0.063, "235887")
sign("Léon Schreursvest", -10.61, 3.671, 0.191, 1.031, 0.099, cream)
save("Kaminsky_Sign")
export("Kaminsky")
