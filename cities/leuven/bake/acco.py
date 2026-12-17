"""Maria-Theresiastraat 2–4. Run blender -b --factory-startup --python-exit-code 1 --python cities/leuven/bake/acco.py"""
from pathlib import Path
from math import pi
from random import Random
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from blender_mesh import box, rod, save, sign, turned
from shop_elevation import begin, export, pane

begin()
frame, ivory, blue, stone = "393c43", "eae4d7", "273c9e", "847f79"
mid, width, door = -5.414, 32.322, -1.72
glass = []
box(mid, 9.817, -0.035, width, 11.214, 0.21, "937563")
save("Acco_Brick")
box(mid, 1.832, -0.069, width, 4.993, 0.244, ivory)
box(mid, -0.191, 0.024, width, 1.054, 0.156, stone)
box(mid, 3.777, 0.127, width, 1.016, 0.322, ivory)
for y in [3.39, 3.456, 4.29, 15.398]:
    box(mid, y, 0.156, width, 0.047 if y < 4 else 0.098, 0.39, "c4bcaf")
# The two display windows and recessed double doors share a run of round piers.
for x in [-8.077, -3.446, 0.006, 4.637]:
    turned(x, 0, 0.147, [(-0.49, 0.218), (0.33, 0.218)], stone, 18)
    turned(x, 0, 0.147, [(0.33, 0.221), (3.298, 0.221)], ivory, 18)
for x in [-5.76, 2.32]:
    glass.append(pane(x, 0.348, 3.272, 4.31, frame, z=0.15, mullions=0))
    box(x, 0.33, 0.155, 4.28, 0.098, 0.437, stone)
glass.append(pane(door, 0.043, 2.619, 2.06, frame, z=0.112))
glass.append(pane(door, 2.615, 3.29, 3.194, frame, z=0.115, mullions=0))
box(door, 0.013, 0.176, 3.08, 0.118, 0.363, "676361")
for side in [-1, 1]:
    glass.append(pane(door + side*1.288, 0.043, 2.625, 0.523, frame, z=0.166, mullions=0))
    x = door + side*0.123
    rod((x, 0.67, 0.221), (x, 1.67, 0.221), 0.022, "c1bdb5")
    for y in [0.725, 1.615]:
        box(x, y, 0.176, 0.052, 0.038, 0.11, stone)
# Separate residential entrance, four narrow lights and an unbranded west end.
glass.append(pane(5.516, 0.041, 2.529, 1.304, ivory, z=0.156, frame=0.113, mullions=0))
box(5.516, 2.61, 0.189, 1.814, 0.132, 0.39, ivory)
box(6.32, 1.413, 0.139, 0.123, 0.228, 0.126, stone)
for start, count, step in [(7.078, 4, 0.96), (-19.828, 4, 3.18)]:
    for i in range(count):
        x = start + i*step
        glass.append(pane(x, 0.39, 2.991, step-0.155, ivory, z=0.178, mullions=int(step > 1)))
        box(x, 0.35, 0.147, step-0.008, 0.093, 0.318, stone)
save("Acco_Street")

# Groups of tall white frames, continuous lintels and bowed French balcony rails.
for group, span in [(-18.69, 4.93), (-11.84, 7.72), (-3.765, 7.72), (4.72, 7.72), (9.656, 1.91)]:
    count = round(span/2.57)
    for floor in range(4):
        y = 4.421 + 2.737*floor
        for direction in [-1, 1]:
            box(group + direction*(span/2-0.05), y+1.031, 0.145, 0.105, 2.09, 0.21, ivory)
        for v in [0, 2.09]:
            box(group, y+v, 0.146, span+0.094, 0.117, 0.301, ivory)
        for i in range(count):
            x = group + (i-(count-1)/2)*(span-0.39)/count
            glass.append(pane(x, y+0.042, y+2.065, 1.36, ivory, z=0.162))
            if floor == 0:
                box(x, y+0.445, 0.219, 1.385, 0.832, 0.043, "887467")
                continue
            box(x, y+0.924, 0.334, 1.435, 0.042, 0.055, ivory)
            for k in range(9):
                u = x + (k-4)*0.168
                points = [(u, y+v, d) for v, d in [(0.04, 0.293), (0.237, 0.419), (0.46, 0.334), (0.922, 0.334)]]
                for a, b in zip(points, points[1:]):
                    rod(a, b, 0.013, ivory, 5)
save("Acco_Apartments")
for panel in glass:
    box(*panel)
save("Acco_Glass")

sign("acco", door, 3.85, 0.334, 2.19, 0.659, blue)
sign("BOEKHANDEL", 5.615, 3.793, 0.331, 3.974, 0.438, "605f5b")
sign("2", 6.327, 1.663, 0.113, 0.096, 0.136, frame)
box(10.49, 3.673, 0.787, 0.093, 0.78, 1.062, blue)
for side in [-1, 1]:
    sign("acco", 10.49+side*0.051, 3.66, 0.814, 0.766, 0.237, ivory, side*pi/2)
save("Acco_Sign")

# Tilted face-out books between short runs of spines on three stepped shelves.
rng = Random(199)
inks = ["ac433d", "cb992e", "245991", "e8cc8b", "386761", "823a59", "4491a4", "e56b3c"]
titles = ["ATLAS", "STAD", "VORM", "TAAL", "KUNST", "KAART"]
for bay in [-5.76, 2.32]:
    for offset in [-1.193, 1.193]:
        x = bay+offset
        for side in [-1, 1]:
            box(x+side*0.707, 1.052, 0.188, 0.03, 1.393, 0.056, frame)
        for tier in range(3):
            y = 0.529+tier*0.43
            box(x, y, 0.21, 1.434, 0.038, 0.158, "b18656")
            for j in range(4):
                u = x+(j-1.5)*0.336
                if rng.random() < 0.34:
                    for n in range(6):
                        v = u+(n-2.5)*0.046
                        h = rng.uniform(0.193, 0.304)
                        box(v, y+0.019+h/2, 0.203, 0.044, h, 0.085, rng.choice(inks))
                        box(v, y+0.119, 0.248, 0.031, 0.014, 0.007, ivory)
                    continue
                h = rng.uniform(0.243, 0.347)
                tilt = rng.uniform(-0.087, 0.087)
                box(u, y+0.019+h/2, 0.211, h*0.764, h, 0.073, rng.choice(inks), tilt)
                box(u, y+0.121, 0.251, h*0.374, 0.083, 0.012, rng.choice(inks), tilt)
                sign(rng.choice(titles), u, y+h-0.047, 0.254, h*0.606, 0.037, ivory)
    for offset in [-1.4, 0, 1.4]:
        rod((bay+offset, 3.22, 0.222), (bay+offset, 2.7, 0.222), 0.011, frame)
        turned(bay+offset, 2.622, 0.222, [(0, 0.171), (0.092, 0.111), (0.147, 0.031)], "b08453")
save("Acco_Books")
for bay in [-5.76, 2.32]:
    for offset in [-1.4, 0, 1.4]:
        turned(bay+offset, 2.613, 0.222, [(-0.015, 0.132), (0.011, 0.147)], "ffda94")
save("Acco_Led")
export("Acco")
