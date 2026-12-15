"""The Leuven basin, with its quays, industrial skyline, marina and electric launch.

Run with Blender in background mode. Local X runs towards the canal bend and
positive Z faces Havenkant. Buildings stand on the quay, hulls on the waterline.
"""

import sys
from math import atan2, cos, hypot, pi, sin
from pathlib import Path
from random import Random

import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, oval, rod, save, turned, vertices

from entrepot import entrepot
from quay_shops import madmum, florida
from north_quay import axon, cafe_entrepot, hop, noordoever, office_row

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
rng = Random(2998)
dark, bronze, light, blue = "292923", "7c6236", "fff2c5", "345067"
chalk, shadow, limestone, ivory = "e8e1ce", "817869", "c9beab", "daceb5"
q = pi / 2


def part(name, poses=None):
    save(name)
    if poses:
        bpy.data.objects[name]["poses"] = [round(n, 6) for p in poses for n in p]


def rotate(start, x, z, yaw):
    c, s = cos(yaw), sin(yaw)
    for i in range(start, len(vertices)):
        a, b, y = vertices[i]
        vertices[i] = (x + a * c - b * s, -z + a * s + b * c, y)


# Warm brick and concrete frame of Hungaria, white porthole tower of Vaes.
brick = "a75e47"
umber = "8f4b39"
metal = "343b3c"
steel = "919997"
glass = "426575"
pale = "e5e0d1"
wood = "b58151"
decks = "bf915f"
iron = "263237"


def pane(x, y, z, w, h, bays=2, finish=ivory):
    box(x, y, z, w + 0.14, h + 0.16, 0.135, finish)
    box(x, y, z + 0.08, w, h, 0.067, rng.choice([glass, "34576b", "456374", "304c5d"]))
    for i in range(1, bays):
        box(x - w / 2 + w * i / bays, y, z + 0.14, 0.042, h, 0.043, finish)
    box(x, y - h / 2 - 0.078, z + 0.098, w + 0.31, 0.11, 0.41, finish)


def retail(mid, width, d, bays, omit=()):
    w = width / bays
    for i in range(bays):
        u = mid - width / 2 + (i + 0.5) * w
        if i in omit:
            rng.randrange(4)  # Keep the pane colours on the rest of the quay stable.
            continue
        pane(u, 1.63, d, w - 0.35, 3.28, 3, metal)
        box(u, 2.52, d + 0.2, w - 0.31, 0.071, 0.074, metal)
        box(u, 3.43, d + 0.17, w, 0.38, 0.42, metal)
        box(u, 3.22, d + 0.207, w * 0.62, 0.028, 0.058, light)
        box(u - w * 0.5, 1.75, d, 0.31, 4, 0.65, ivory)
    if not omit:
        box(mid, 3.76, d, width + 0.38, 0.31, 0.98, pale)
    else:
        for a,b in [(mid-width/2-0.19, mid-width/2+w*min(omit)),
                    (mid-width/2+w*(max(omit)+1), mid+width/2+0.19)]:
            box((a+b)/2, 3.76, d, b-a, 0.31, 0.98, pale)


def rail(x, y, z, w):
    for h in (0.18, 1.11):
        box(x, y + h, z, w, 0.049, 0.044, pale)
    for i in range(16):
        box(x + (i / 15 - 0.5) * w, y + 0.63, z, 0.023, 0.93, 0.023, pale)


box(135.4, 11.02, -23.28, 53.35, 22.94, 15.2, brick)
box(135.4, 23.5, -24.78, 53.69, 2.45, 17.35, metal)
box(135.4, 25.89, -26.44, 53.05, 2.73, 15.95, metal)
for j in range(13):
    pane(111.15 + j * 4.05, 23.51, -16.03, 3.88, 2.16, 2, metal)
    pane(111.15 + j * 4.05, 25.95, -18.31, 3.88, 2.27, 2, metal)
    rail(111.15 + j * 4.05, 24.53, -16.19, 4.05)
for h, z in [(22.22, -15.86), (24.65, -16.23), (27.3, -18.34)]:
    box(135.4, h, z, 54.24, 0.25, 1.06, metal)
retail(135.42, 52.92, -15.59, 13, range(4, 10))
madmum()
for i in range(9):
    u = 111.29 + i * 4.36
    for j in range(6):
        if j == 0 and i in range(4, 9):
            rng.randrange(4)
            continue
        pane(u, 5.57 + j * 2.85, -15.61, 3.63, 1.82, 3)
    for side in (-1, 1):
        box(u + side * 2.09, 12.85, -15.39, 0.26, 17.77, 0.72, ivory)
    box(u, 20.86, -15.28, 4.27, 0.25, 0.6, ivory)
for j in range(4):
    for i in range(3):
        pane(149.83 + i * 4.19, 5.37 + j * 2.8, -15.51, 3.5, 2.15, 3)
for u in (147.71, 151.92, 156.11, 160.31):
    box(u, 9.37, -15.42, 0.34, 11.36, 0.56, pale)
box(154, 15.08, -15.51, 12.89, 0.4, 0.61, ivory)
box(154, 17.11, -15.49, 0.19, 1.11, 0.42, pale)
for u in [153.5, 154.5]:
    box(u, 17.11, -15.48, 0.14, 0.87, 0.4, pale)
# Projecting glass lift bay and top cornice.
for i in range(5):
    pane(110.96, 5.22 + i * 3.1, -15.15, 3.45, 2.47, 3, metal)
box(110.96, 11.14, -15.53, 4.22, 15.42, 0.52, metal)
box(110.95, 19.01, -15.01, 4.48, 0.27, 1.58, pale)
part("H_Hungaria")

# Pale Vaes tower, crown and the loading gallery over the north promenade.
box(173.16, 11.54, -21.0, 8.42, 24.65, 11.81, chalk)
for i in range(3):
    y = 5.83 + i * 3.04
    for depth, r, col in [(-15.03, 0.86, pale), (-14.97, 0.741, metal), (-14.92, 0.616, glass)]:
        rod((174.94, y, depth - 0.08), (174.94, y, depth), r, col, 24)
for h, f, w, col in [
    (20.3, 0.57, 9.4, metal),
    (21, 0.18, 9.48, metal),
    (21.89, 0.27, 9.56, metal),
    (22.63, 0.32, 9.79, pale),
    (23.16, 0.85, 9.96, umber),
    (24.15, 1.26, 9.14, pale),
    (25.08, 0.41, 9.47, metal),
    (25.92, 1.69, 6.52, chalk),
    (26.87, 0.32, 6.94, metal),
]:
    box(173.16, h, -20.3, w, f, w + 1.44, col)
for i in range(8):
    box(170.39 + i * 0.78, 25.98, -16.27, 0.54, 0.79, 0.07, metal)
florida()
for _ in range(10):
    rng.randrange(4)  # Former generic ground and upper panes.
# Gantry, cantilever and hoist
for side in [-1, 1]:
    u = 217.36 + 1.89 * side
    box(u, 5.53, -4.59, 0.66, 11.82, 1.03, pale)
    box(u, 11.23, -10.07, 0.71, 1.4, 20.95, pale)
    rod((u, 6.4, -5.24), (u, 10.82, -13.19), 0.38, pale)
    rod((u, 7, -4.92), (u, 11.4, 0.74), 0.35, pale)
    rod((u, 11.73, -3.74), (u, 14.42, 2.46), 0.18, metal)
    for j in range(11):
        box(u, 10.03, -4.21 - j * 1.22, 0.19, 1.41, 0.13, metal)
box(217.36, 9.27, -10.41, 4.65, 0.3, 14.92, pale)
box(217.36, 10.13, -10.41, 3.91, 1.66, 14.87, glass)
box(217.36, 11.66, -10.13, 4.48, 0.53, 15.3, pale)
box(217.36, 14.46, 2.31, 4.24, 0.33, 0.31, metal)
for i in [-1, 1]:
    rod((217.36, 14.33, 2.3), (217.36 + i * 1.7, 11.31, 1.02), 0.085, steel)
for u in [216.98, 217.73]:
    rod((u, 14.33, 2.31), (u, 10.64, 2.31), 0.018, iron)
box(217.36, 10.64, 2.31, 1.12, 0.36, 0.33, bronze)
part("H_Vaes")

# Glazed apartment bays and individual staggered white decks.
balconies = []
hop()
axon()
noordoever()
office_row()
for left, right, d, height, bays, colour in [
    (-29.02, -10.23, -16.55, 7, 5, umber),
    (-3.88, 27.54, -16.53, 7, 6, brick),
    (35.07, 63.4, -16.31, 6, 6, "93412f"),
    (63.42, 95.74, -16.17, 8, 7, "813d2f"),
    (195.83, 221.75, -16.86, 8, 5, chalk),
    (229.45, 248.78, -16.44, 6, 4, brick),
]:
    w = right - left
    mid = (left + right) / 2
    box(mid, height * 1.45 + 1.47, d - 7.5, w, height * 2.9 + 4.68, 15, colour)
    box(mid, height * 2.9 + 4.05, d - 7.5, w + 0.37, 0.25, 15.56, ivory)
    fitted = left < 100
    if fitted:
        for _ in range(bays):
            rng.randrange(4)
    else:
        retail(mid, w, d + 0.1, bays)
    for i in range(bays):
        u = left + (i + 0.5) * w / bays
        for j in range(height):
            h = 3.92 + j * 2.9
            inset = i == 0 or (i == bays - 1 and d > -16.8)
            if fitted and j == 0:
                # The double-height shops now reach the second deck.
                # Keep the random planting on the rest of the quay stable.
                rng.randrange(4)
                if not inset and rng.random() < 0.28:
                    for _ in range(4):
                        rng.random()
                continue
            pane(u, h + 1.39, d + 0.08, w / bays - (1.4 if inset else 0.62), 1.85 if inset else 2.43, 2, metal)
            if inset:
                continue
            shelf = 1.77 if j % 3 or left > 0 else 1.16
            box(u, h, d + shelf / 2, w / bays + 0.04, 0.22, shelf + 0.24, pale)
            balconies.append((u, h, d + shelf, w / bays))
            if i == 1 or i == bays - 2:
                side = -1 if i == 1 else 1
                box(u + side * w / bays * 0.49, h + 0.61, d + 0.87, 0.08, 1.12, 1.71, ivory)
            if rng.random() < 0.28:
                box(u, h + 0.39, d + shelf - 0.28, 1.35, 0.61, 0.41, "7c5948")
                for a in range(4):
                    oval(
                        u - 0.49 + 0.31 * a,
                        h + 0.79,
                        d + shelf - 0.25,
                        0.25,
                        rng.uniform(0.17, 0.37),
                        0.19,
                        "4d6334",
                        6,
                    )
part("H_Noord")
rail(0, 0, 0, 1)
part("H_Balustrade", balconies)


# Havenkant. Look south over the marina towards the former Artois works.
# The waterfront elevation runs in the opposite direction to Hungaria.
# The rectangular rear of the old model crossed Vaartstraat's left
# pavement. Run the return parallel to the bridge, behind the channel.
def artois_shell(bottom, top, finish, overhang=0.0):
    width = 45.645 + overhang
    ring = [
        (-34.35, -16 - overhang),
        (width, -16 - overhang),
        (width, overhang),
        (-width, overhang),
        (-width, -3.50),
    ]
    ends = [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5)]
    sides = [(i, i + 5, (i + 1) % 5 + 5, (i + 1) % 5) for i in range(5)]
    add([(x, y, z) for y in (bottom, top) for x, z in ring], ends + sides, finish)


start = len(vertices)
artois_shell(-1.6, 0.48, "645e55")
artois_shell(0.48, 17.615, brick)
# Windows and pilasters along the angled brick return above the water.
wing = len(vertices)
length = hypot(11.295, 12.5)
for bay in range(5):
    u = (bay - 2) * length / 5
    for level in [2.91, 6.91, 10.91, 14.91]:
        pane(u, level, 0.07, 2.03, 2.48, 3, iron)
        box(u, level - 1.31, 0.14, 2.38, 0.13, 0.26, limestone)
    if bay < 4:
        box(u + length / 10, 8.95, 0.052, 0.34, 17.32, 0.19, umber)
rotate(wing, -39.9975, -9.75, atan2(-12.5, -11.295))
box(0, 1.56, -0.1, 91.42, 4.87, 0.71, "b4aa94")
artois_shell(17.615, 18.13, limestone, 0.30)
box(8.5, 19.61, -6.84, 73.94, 3.54, 12.36, metal)
box(8.5, 21.41, -6.71, 74.29, 0.29, 13.12, "aa6043")
for j in range(16):
    x = -26.14 + 4.62 * j
    pane(x, 19.58, -0.54, 4.17, 2.994, 3, metal)
    box(x - 2.32, 19.54, -0.54, 0.43, 3.54, 0.76, brick)
    pane(x, 16.33, 0.047, 2.85, 1.24, 2, metal)
    if -24 < x < 37:
        for dy in [2.28, 6.42, 10.22, 14.01]:
            pane(x, dy - 0.52, 0.11, 3.68, 2.38, 4, iron)
            box(x, dy - 0.61, 0.267, 3.67, 0.064, 0.08, iron)
        box(x - 2.21, 7.63, 0.32, 0.48, 15.29, 0.71, "beb098")
        box(x, 14.98, 0.37, 4.62, 0.24, 0.71, "beb098")
        box(x, 3.42, 0.37, 4.62, 0.24, 0.66, "beb098")
    if j % 3 == 0:
        box(x, 3.36, 0.98, 4.1, 0.135, 1.86, metal)
        for side in (-1, 1):
            rod((x + 1.94 * side, 3.35, 1.84), (x + 1.94 * side, 4.4, 0.15), 0.025, steel)
for i in range(3):
    u = -43.34 + i * 3.23
    for j in range(4):
        pane(u, 1.73 + j * 3.97, 0.168, 2.59, 2.88, 3, metal)
        box(u, 0.87 + j * 3.97, 0.322, 2.66, 0.08, 0.134, metal)
box(-26.94, 11.47, -5.27, 15.35, 23.69, 11.86, brick)
box(-26.94, 1.86, 0.51, 15.51, 4.34, 0.4, shadow)
box(-26.94, 4.12, 1.29, 15.66, 0.32, 2.18, metal)
box(-26.93, 23.41, -5.32, 15.98, 0.33, 12.39, pale)
box(-26.9, 23.73, -5.68, 14.65, 0.43, 11.4, metal)
for j in [9.56, 13.32]:
    pane(-31, j, 0.73, 3.38, 1.94, 2, metal)
for x in [-32.44, -27.97, -23.53]:
    pane(x, 1.94, 0.76, 3.94, 3.93, 3, metal)
pane(-27.51, 21.53, 0.81, 8.29, 1.34, 6, metal)
pane(-21.61, 12.9, 0.77, 1.47, 17.51, 2, metal)
for y in [5, 8, 11, 14, 17, 20]:
    box(-21.61, y, 0.93, 1.57, 0.108, 0.188, bronze)
# Old horn emblem high on the stair tower.
for i in range(19):
    a = pi * (1.15 + 0.61 * i / 19)
    b = a + 0.102
    rod(
        (-28 + 2.3 * cos(a), 17 + 1.59 * sin(a), 0.73),
        (-28 + 2.3 * cos(b), 17 + 1.59 * sin(b), 0.73),
        0.054 + 0.013 * i,
        pale,
        8,
    )
oval(-27.7, 16.92, 0.74, 0.28, 0.28, 0.12, pale, 8)
rotate(start, 16.77, 47.23, pi)
part("H_Artois")

# Striped fabric pennants, string lights and mooring posts.
for x in (4.11, 7.46):
    turned(x, 0, -0.52, [(0, 0.121), (0.392, 0.089), (5.7, 0.041)], steel)
    oval(x, 5.7, -0.52, 0.092, 0.096, 0.092, pale)
    for j in range(11):
        z = -0.52
        u = x + 0.19 * j
        y = 5.56 - 0.036 * j
        pts = [
            (u, y, z + 0.145 * sin(j * 0.91)),
            (u, y - 1.11, z + 0.145 * sin(j * 0.91)),
            (u + 0.191, y - 1.146, z + 0.145 * sin(j * 0.91 + 0.91)),
            (u + 0.191, y - 0.036, z + 0.145 * sin(j * 0.91 + 0.91)),
        ]
        add(pts, [(0, 1, 2, 3)], "e5dfcd" if j in [2, 3] else "227792")
part("H_Vlaggen")
# Repeated double pots with grasses and flower spikes along the water.
box(0, 0.134, 0, 3.31, 0.72, 1.03, "8c644e")
for j in range(4):
    box(0, 0.114 * j + 0.117, 0, 3.36, 0.082, 1.07, "996244")
box(0, 0.54, 0, 3.23, 0.035, 0.965, "594634")
for j in range(52):
    x = rng.uniform(-1.55, 1.55)
    z = rng.uniform(-0.45, 0.45)
    h = rng.uniform(0.31, 0.77)
    for k in range(7):
        a = k * 2.39
        add(
            [
                (x, 0.54, z),
                (x + 0.144 * cos(a), 0.57, z - 0.128 * sin(a)),
                (x + 0.23 * sin(a), 0.54 + h * rng.uniform(0.46, 1.05), z + 0.23 * cos(a)),
            ],
            [(0, 1, 2)],
            rng.choice(["3b5f25", "799943", "668331", "a6b22e"]),
        )
    if j % 3 == 0:
        rod((x, 0.54, z), (x, 0.79 + h, z), 0.012, "8b952a", 4)
        for k in range(4):
            oval(
                x + 0.047 * sin(k * 2.4),
                0.65 + h + k * 0.051,
                z + 0.058 * cos(2.4 * k),
                0.044,
                0.07,
                0.057,
                rng.choice(["7a6bb8", "f1d850", "eab565"]),
                5,
            )
part("H_Kuip")


# The View. Tall white window grid above a low plinth facing the marina.
box(134, 11, 57.29, 70.54, 23.08, 15.92, "dad8cd")
box(132.9, 29.03, 61.83, 50.2, 54.95, 19.5, pale)
box(132.88, 56.55, 61.89, 50.66, 0.47, 19.85, limestone)
box(134, 22.58, 57.3, 70.88, 0.41, 16.21, pale)
for j in range(7):
    for i in range(22):
        box(101.47 + 3.09 * i, 2.1 + j * 3.13, 49.21, 1.43, 1.93, 0.29, rng.choice([glass, metal, "678596"]))
for j in range(11):
    for i in range(16):
        box(109.42 + 3.125 * i, 24.21 + j * 3.034, 52.07, 1.46, 1.82, 0.31, rng.choice([glass, metal, "70889a"]))
    for s in (-1, 1):
        for i in range(6):
            box(
                132.9 + 25.09 * s,
                24.21 + j * 3.034,
                53.42 + i * 3.26,
                0.27,
                1.84,
                1.51,
                rng.choice([glass, metal, "60778d"]),
            )
part("H_View")

# The eight old grain bins, steel gallery and end tower at the mill.
box(212.53, 18.99, 60.87, 49.57, 38.67, 10.15, umber)
for i in range(8):
    u = 194.05 + i * 5.61
    turned(
        u, -0.86, 55.81, [(0, 2.92), (39.69, 2.92), (40.3, 3.01)], rng.choice(["beb8a2", "c8c0aa", "b9b399"]), 24
    )
box(213.66, 39.59, 55.77, 45.86, 1.02, 6.54, metal)
box(213.66, 40.86, 55.77, 45.44, 2.47, 6.32, "877f72")
for i in range(41):
    box(191.91 + i * 1.082, 40.87, 52.52, 0.68, 1.21, 0.26, metal)
    rod((191.35 + i * 1.082, 41.97, 52.66), (191.35 + i * 1.082, 42.96, 52.66), 0.029, iron)
for h in (42.54, 42.96):
    box(213.5, h, 52.64, 45.24, 0.037, 0.036, iron)
box(185.1, 22.08, 56.42, 11.86, 45.81, 14.61, "733d30")
for u in (180.42, 189.75):
    box(u, 22.4, 48.92, 0.52, 44.78, 0.53, umber)
box(185.1, 45.09, 56.42, 12.4, 0.51, 15.11, limestone)
for i in range(14):
    y = 2.31 + i * 2.83
    box(185.1, y, 49.01, 6.64, 3.01, 0.36, "374a54")
    for x in range(7):
        box(182.1 + x, y, 48.79, 0.084, 2.98, 0.14, steel)
    box(185.12, y + 1.23, 48.74, 7.23, 0.12, 0.27, steel)
    box(185.12, y, 48.79, 7.21, 0.08, 0.19, steel)
    box(179.04, y, 52.8, 0.4, 2.48, 3.25, glass)
box(185.1, 42.58, 49, 10.33, 1.97, 0.41, glass)
rod((185.1, 44, 55.3), (185.1, 51.25, 55.3), 0.092, metal)
for a in [0, q, -q]:
    rod((185.1, 48.1, 55.3), (185.1 + 2.52 * cos(a), 49.51, 55.3 + 2.52 * sin(a)), 0.046, steel)
part("H_Molens")
# Slender white-framed sash windows and tiled roofs in front of the mill.
# Leave the west return and pharmacy arch of Havenkant 30 clear.
for u, w, bays in [(206.21, 22.19, 7), (226.685, 11.86, 5)]:
    z = 49.75
    box(u, 5.63, z + 4, w, 12.2, 8.52, brick)
    for i in range(bays):
        for j in range(3):
            x = u + (i - (bays - 1) / 2) * w / bays
            y = 1.96 + j * 3.43
            box(x, y, z - 0.32, 1.4, 2.04, 0.26, ivory)
            box(x, y, z - 0.5, 1.21, 1.92, 0.11, glass)
            box(x, y, z - 0.58, 0.072, 1.91, 0.039, pale)
            for h in [-0.45, 0.44]:
                box(x, y + h, z - 0.58, 1.25, 0.065, 0.037, pale)
        box(x, 12.78, z + 1.19, 1.41, 2.05, 1.82, metal)
        box(x, 12.87, z + 0.25, 1.13, 1.41, 0.14, ivory)
        box(x, 12.83, z + 0.15, 0.89, 1.13, 0.14, glass)
    points = [
        (x, y, v)
        for x in [u - w / 2, u + w / 2]
        for y, v in [(11.65, z - 0.48), (11.65, z + 8.41), (16.53, z + 4.03)]
    ]
    add(points, [(0, 1, 2), (5, 4, 3)], brick)
    add(points, [(0, 2, 5, 3), (2, 1, 4, 5)], "49494b")
    for j in range(19):
        box(u, 11.66 + j * 0.255, z - 0.51 + j * 0.235, w + 0.15, 0.049, 0.107, metal)
part("H_Mill")

entrepot()
cafe_entrepot()
part("H_Entrepot")

# A broad platform with a lower step on the three sides facing the gardens.
box(-4.21, -0.102, 13.43, 9.22, 0.28, 17.39, "94684d")
box(6.34, -0.47, 13.43, 0.25, 1.12, 16.56, "544c43")
for side in [-1, 1]:
    box(-4, 0.069, 13.43 + side * 8.29, 8.87, 0.148, 0.064, steel)
# A low seat along the lip of the platform, open for the view down the basin.
for d in [5.66, 8.23, 10.83, 13.43, 16.03, 18.63, 21.2]:
    box(6.137, 0.409, d, 0.42, 0.422, 0.131, "b6b0a7")
box(6.137, 0.642, 13.43, 0.53, 0.115, 15.92, pale)
# Timber bench facing the water.
box(-3.76, 0.407, 17.31, 0.88, 0.438, 5.45, "79533a")
for i in range(6):
    box(-4.151 + i * 0.157, 0.65, 17.31, 0.149, 0.097, 5.55, "b98862")
for d in [14.85, 17.31, 19.77]:
    box(-4.15, 0.843, d, 0.065, 0.77, 0.108, iron)
for i in range(3):
    box(-4.074, 0.89 + i * 0.139, 17.31, 0.087, 0.133, 5.38, wood)
box(-0.975, 0.028, 13.43, 14.85, 0.24, 16.55, "76513b")
for i in range(63):
    box(-8.26 + i * 0.137, 0.172, 13.43, 0.128, 0.078, 16.55, rng.choice(["ae7957", "b58464", "aa7350", "b07957"]))
for i in range(63, 108):
    box(-8.26 + i * 0.137, 0.172, 13.43, 0.128, 0.078, 16.55, ["ae7957", "aa7350", "b07957", "b58464"][i % 4])
# The two formerly disconnected footways are one timber deck. Planks and
# rails share the same line as the walking grade, with buried toes on land.
for start, end, outer, inner, slope in [(-1.25, 5.155, -0.18, 5.155, 0.045), (21.705, 29.1, 21.705, 27.94, -0.062)]:

    def height(d):
        return 0.211 + (d - (5.155 if slope > 0 else 21.705)) * slope

    def timber(a, b, offset, depth, width, colour):
        points = [
            (x, height(d) - offset - h, d)
            for h in [0, depth]
            for d in (a, b)
            for x in (5 - width / 2, 5 + width / 2)
        ]
        add(points, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], colour)

    timber(start, end, 0.066, 0.22, 2.88, "615143")
    count = round((end - start) / 0.18)
    for i in range(count):
        a = start + i * (end - start) / count
        timber(a, a + (end - start) / count, 0, 0.071, 2.88, ["a77b54", wood, "af7a51", "b58960"][i % 4])
    for u in [3.68, 6.32]:
        for i in range(6):
            d = outer + (inner - outer) * i / 5
            rod((u, height(d) - 0.02, d), (u, height(d) + 1.04, d), 0.039, iron)
            if i % 2 == 1:
                rod((u, -1.69, d), (u, height(d) - 0.2, d), 0.112, metal)
        for h in [0.24, 0.5, 0.76, 1.04]:
            rod(
                (u, height(outer) + h, outer),
                (u, height(inner) + h, inner),
                0.049 if h > 1 else 0.018,
                wood if h > 1 else iron,
            )
# Narrow returns protect the edges between the land and the two approaches.
for d in [5.26, 21.6]:
    for u in [0.32, 1.45, 2.58, 3.68]:
        rod((u, 0.2, d), (u, 1.24, d), 0.039, iron)
    for y in [0.45, 0.71, 0.97, 1.24]:
        rod((0.32, y, d), (3.68, y, d), 0.049 if y > 1 else 0.018, wood if y > 1 else iron)
for u in [-38, -30, -22]:
    box(u, 0.132, 13.46, 4.14, 0.42, 1.91, "ae9e84")
    for j in range(14):
        box(u, 0.375, 12.61 + j * 0.133, 4.22, 0.066, 0.123, decks)
part("H_Tuin")
u = d = 0
box(u, -0.093, d, 9.12, 0.66, 2.61, "d2bc9e")
box(u, 0.234, d, 8.85, 0.039, 2.33, "5d5131")
for j in range(49):
    x = u + rng.uniform(-4.3, 4.3)
    z = d + rng.uniform(-1.07, 1.07)
    y = rng.uniform(0.31, 0.77)
    for k in range(6):
        a = k * pi / 3 + rng.uniform(-0.31, 0.31)
        tip = (x + sin(a) * 0.33, 0.24 + y * rng.uniform(0.61, 1.08), z + cos(a) * 0.38)
        add(
            [(x, 0.22, z), (x + 0.19 * cos(a), 0.28, z - 0.16 * sin(a)), tip],
            [(0, 1, 2)],
            rng.choice(["536924", "7c913b", "739431", "8d9f4f", "9ba83d"]),
        )
    if j % 2 == 0:
        rod((x, 0.28, z), (x, 0.31 + y, z), 0.014, "5a7c33", 4)
        for k in range(4):
            a = k * 2.39
            oval(
                x + 0.065 * sin(a),
                0.3 + y + k * 0.059,
                z + 0.075 * cos(a),
                0.058,
                0.09,
                0.062,
                rng.choice(["7450ab", "9075b7", "eee6c5", "ebbc42"]),
                5,
            )
part("H_Bloemen", [(u, 0, d, 1) for u in [-41, -30, -19, -8] for d in [4.2, 22.7]])

# Timber boarding pier above the launch. This part is measured from the water.
box(20, 0.272, 1.49, 15.8, 0.36, 3.29, "50493d")
for j in range(79):
    box(12.23 + j * 0.198, 0.482, 1.48, 0.188, 0.095, 3.28, rng.choice([wood, "a16b47", "b0754a", "b48561"]))
for u in [12.41, 27.47]:
    for d in [0.18, 2.91]:
        turned(u, -0.28, d, [(0, 0.149), (1.2, 0.149), (1.34, 0.12)], metal)
        turned(u, 0.93, d, [(0, 0.152), (0.114, 0.152)], pale)
for i in range(6):
    box(15.27, 1.16 - i * 0.123, -0.13 + i * 0.275, 2.14, 0.21, 0.33, ivory)
    box(15.27, 1.262 - i * 0.123, i * 0.275 - 0.014, 1.94, 0.008, 0.046, "595b56")
for side in [-1, 1]:
    u = 15.27 + side * 1.05
    for d, y in [(-0.16, 1.2), (1.38, 0.49)]:
        rod((u, y, d), (u, y + 1, d), 0.043, steel)
    rod((u, 2.21, -0.16), (u, 1.48, 1.38), 0.056, steel)
    rod((u, 1.76, -0.16), (u, 1.03, 1.38), 0.029, steel)
    for d, y in [(-0.16, 1.266), (1.38, 0.53)]:
        turned(u, y, d, [(0, 0.105), (0.034, 0.105), (0.062, 0.054)], steel, 10)
# Rubbing strip and low-level pier lights at the mooring posts.
box(20, 0.348, 3.151, 15.83, 0.122, 0.081, iron)
for u in [12.41, 27.47]:
    turned(u, 1.042, 2.91, [(0, 0.134), (0.073, 0.134)], light)
    turned(u, 1.115, 2.91, [(0, 0.152), (0.056, 0.137)], metal)
for i in range(9):
    u = 12.52 + i * 1.86
    box(u, 0.551, 3.04, 0.24, 0.048, 0.12, metal)
    rod((u, 0.56, 3.04), (u, 0.64, 3.04), 0.026, steel)
    rod((u - 0.17, 0.64, 3.04), (u + 0.17, 0.64, 3.04), 0.029, steel)
part("P_Steiger")


# Fair the sides through sections at the waterline, chine and sheer strake.
def hull(stations, col, lining, rim):
    for (z, w, h), (v, b, y) in zip(stations, stations[1:]):
        for s in (-1, 1):

            def section(z, w, h):
                return [
                    (s * w * r, f, z)
                    for r, f in [
                        (0.64, -0.51),
                        (0.92, 0.08),
                        (1.0, h - 0.12),
                        (0.991, h),
                        (0.84, h - 0.015),
                        (0.79, 0.055),
                    ]
                ]

            p = section(z, w, h) + section(v, b, y)
            for i, tone in enumerate([col, col, pale, rim, lining]):
                face = [(i, i + 1, i + 7, i + 6)] if s == 1 else [(i + 6, i + 7, i + 1, i)]
                add(p, face, tone)
            rod((s * w, h - 0.127, z), (s * b, y - 0.127, v), 0.036, metal)
            rod((s * w * 0.954, 0.183, z), (s * b * 0.954, 0.183, v), 0.017, bronze)
    for z, w, h in [stations[0], stations[-1]]:
        add([(-w, -0.4, z), (w, -0.4, z), (w, h, z), (-w, h, z)], [(0, 1, 2, 3)], col)
        box(0, h, z, w * 2, 0.084, 0.162, rim)


def wheel(x, y, z, r, fixed=True):
    for j in range(24):
        a, b = j * pi / 12, (j + 1) * pi / 12

        def spoke(a):
            return (x + r * cos(a), y + 0.86 * r * sin(a), z - 0.51 * r * sin(a))

        rod(spoke(a), spoke(b), r * 0.092, "613820")
        if j % 6 == 0:
            rod((x, y, z), spoke(a), 0.014, steel)
    if fixed:
        rod((x, y - 0.043, z + 0.09), (x, y + 0.118, z - 0.29), 0.045, steel)
        rod((x, y - 0.047, z + 0.098), (x, y - 0.049, z + 0.106), 0.033, bronze)
    else:
        rod((0, -0.02, -0.034), (0, 0.02, 0.034), 0.04, steel)
        rod((0, 0.02, 0.034), (0, 0.023, 0.039), 0.033, bronze)


# Passenger launch. The spoke and bench locations match the player's seated rig.
keel = [
    (-2.51, 0.045, 0.882),
    (-2.25, 0.408, 0.88),
    (-1.88, 0.75, 0.812),
    (-1.27, 0.915, 0.731),
    (-0.49, 0.98, 0.69),
    (0.78, 0.97, 0.664),
    (1.72, 0.92, 0.701),
    (2.14, 0.822, 0.744),
    (2.29, 0.57, 0.754),
]
hull(keel, "0c5353", "c89a64", "905539")
for i in range(-5, 6):
    box(i * 0.135, 0.077, 0.279, 0.129, 0.072, 3.535, decks if i % 2 else "b78655")
for s in [-1, 1]:
    box(s * 0.599, 0.244, -0.514, 0.29, 0.327, 1.35, "ebdcbd")
    box(s * 0.603, 0.469, -0.481, 0.32, 0.11, 1.32, "b7643b")
    for j in range(7):
        box(s * 0.603, 0.523, -1.03 + j * 0.179, 0.32, 0.021, 0.156, "d48054")
    rod((s * 0.832, 0.647, -1.14), (s * 0.832, 0.923, -1.14), 0.023, steel)
    rod((s * 0.848, 0.667, -0.34), (s * 0.848, 0.91, -0.34), 0.023, steel)
    rod((s * 0.832, 0.923, -1.14), (s * 0.848, 0.91, -0.34), 0.023, steel)
    for z in [-1.12, 1.2]:
        oval(s * 0.977, 0.413, z, 0.098, 0.26, 0.103, ivory, 9)
        rod((s * 0.856, 0.733, z + 0.035), (s * 0.977, 0.54, z), 0.015, ivory)
    box(s * 0.82, 0.804, 1.68, 0.112, 0.061, 0.062, light if s == 1 else "cf4623")
for j in range(8):
    z = -2.41 + j * 0.14
    w = next(w for a, w, h in keel if z <= a)
    box(0, 0.84 - j * 0.014, z, min(w * 1.6, 0.33 + j * 0.212), 0.072, 0.136, decks)
turned(0, 0.864, -2.16, [(0, 0.04), (0.24, 0.027), (0.28, 0.071), (0.344, 0.048)], light)
box(0, 0.342, 1.29, 1.32, 0.461, 0.89, "bc945e")
box(0, 0.565, 1.064, 1.38, 0.096, 0.597, "af5938")
box(0, 0.771, 1.264, 1.4, 0.48, 0.166, "a4502f")
box(0, 0.84, 1.163, 1.33, 0.291, 0.066, "d58046")
for i in range(12):
    box(0, 0.728, 1.463 + i * 0.062, 1.44, 0.063, 0.057, decks)
box(0, 0.485, 0.057, 0.549, 0.761, 0.372, pale)
box(0, 0.868, 0.04, 0.631, 0.085, 0.452, "885934")
for s in [-1, 1]:
    turned(s * 0.157, 0.915, 0.009, [(0, 0.069), (0.039, 0.071)], metal)
    turned(s * 0.157, 0.951, 0.009, [(0, 0.059), (0.013, 0.059)], ivory)
    box(s * 0.157, 0.967, 0.009, 0.009, 0.01, 0.095, "c54018")
rod((0, 0.821, 0.115), (0, 0.975, 0.375), 0.036, steel)
rod((0.255, 0.903, 0.114), (0.287, 1.061, 0.193), 0.011, steel)
oval(0.287, 1.061, 0.193, 0.029, 0.028, 0.034, metal)
for z in [1.681, 2.053]:
    for u in [-0.48, 0.48]:
        rod((u, 0.738, z), (u, 0.826, z), 0.029, metal)
        rod((u - 0.074, 0.825, z), (u + 0.074, 0.825, z), 0.019, steel)
rod((0, 0.737, 2.1), (0, 1.51, 2.34), 0.014, steel)
for i, col in enumerate([iron, "f1c929", "d3331b"]):
    d = 2.327 + 0.157 * i
    add(
        [
            (0, 1.207 - i * 0.019, d),
            (0.03, 1.474 - i * 0.019, d),
            (0.06, 1.455 - i * 0.019, d + 0.157),
            (0.025, 1.188 - i * 0.019, d + 0.157),
        ],
        [(0, 1, 2, 3)],
        col,
    )
part("Sloep")
wheel(0, 0, 0, 0.172, fixed=False)
part("Roer")
bpy.data.objects["Roer"].location = (0, -0.375, 0.975)

# A short double scull. Seat rails are parallel to Z. Each oar is
# exported about its gate, with the feather axis along the shaft.
shell = [
    (-3.47, 0.018, 0.288), (-2.82, 0.152, 0.243), (-1.88, 0.307, 0.212),
    (-1.22, 0.373, 0.185), (0, 0.412, 0.174), (1.38, 0.35, 0.19),
    (2.18, 0.252, 0.197), (3.02, 0.123, 0.233), (3.45, 0.046, 0.266),
]
hull(shell, "107287", "1f4358", "fbcf44")
for (z, w, h), (v, b, y) in zip(shell, shell[1:]):
    if v < -1.65 or z > 1.3:
        add([(-w, h, z), (w, h, z), (b, y, v), (-b, y, v)], [(3, 2, 1, 0)], pale)
        rod((0, h, z), (0, y, v), 0.025, "fbcf44")
box(0, 0.074, -0.22, 0.526, 0.036, 3.18, metal)
oval(0, 0.308, -3.48, 0.059, 0.058, 0.056, ivory, 8)
for at in [-0.87, 0.87]:
    for s in [-1, 1]:
        box(s * 0.127, 0.115, at - 0.226, 0.033, 0.054, 0.86, steel)
        box(s * 0.111, 0.105, at + 0.333, 0.16, 0.039, 0.319, wood)
        for t in [-1, 1]:
            rod((s * 0.275, 0.15, at + t * 0.42), (s * 0.744, 0.448, at + 0.105), 0.021, pale)
        turned(s * 0.744, 0.425, at + 0.105, [(0, 0.048), (0.036, 0.068), (0.091, 0.049)], "fbcf44")
part("Dubbeltwee")
box(0, 0.192, 0, 0.34, 0.099, 0.215, metal)
box(0, 0.267, 0, 0.375, 0.055, 0.249, "2b3544")
part("Rolbank")
rod((-0.676, 0, 0), (1.56, 0, 0), 0.023, "253344")
rod((-0.681, 0, 0), (-0.511, 0, 0), 0.032, "c28046")
rod((0.022, 0, 0), (0.126, 0, 0), 0.039, "ffd34e")
for a, b, lo, hi, col in [
    (1.453, 1.59, 0.029, 0.104, ivory),
    (1.59, 1.82, 0.104, 0.124, "197589"),
    (1.82, 1.91, 0.124, 0.119, ivory),
    (1.91, 2.022, 0.119, 0.113, "fbcf44"),
]:
    add([(x, y, z) for x, r in [(a, lo), (b, hi)] for y, z in [(-r, -0.012), (-r, 0.012), (r, 0.012), (r, -0.012)]],
        [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], col)
part("Riem")

# Open teaching launch. Keep a clear crossing between the two seats
# and the console, with a lowered rail at the north gangway.
hull(
    [(-3.01, 0.13, 1.17), (-2.47, 0.86, 1.06), (-1.71, 1.28, 0.91),
     (-0.74, 1.421, 0.844), (1.25, 1.42, 0.844), (2.24, 1.25, 0.914), (2.73, 1.02, 0.945)],
    "205e86", pale, wood,
)
box(0, 0.73, 0.25, 2.63, 0.17, 3.93, pale)
for n in range(19):
    box(0.137 * (n - 9), 0.824, 0.21, 0.133, 0.052, 3.81, decks if n % 2 else "b78655")
for s in [-1, 1]:
    for j in [-1.34, 1.42]:
        oval(s * 1.367, 0.612, j, 0.113, 0.31, 0.116, pale, 8)
        rod((s * 1.31, 0.89, j), (s * 1.366, 0.71, j), 0.015, ivory)
    for z in [-1.59, -0.75, 0.82, 1.79]:
        rod((s * 1.256, 0.84, z), (s * 1.256, 1.51, z), 0.029, steel)
    for a, b in [(-1.59, -0.75), (0.82 if s < 0 else -0.75, 1.79)]:
        rod((s * 1.256, 1.51, a), (s * 1.256, 1.51, b), 0.04, steel)
    box(s * 0.77, 1.04, -1.99, 0.14, 0.114, 0.131, light if s > 0 else "ae251d")
for j in range(8):
    box(0, 0.952 + j * 0.021, -1.74 - j * 0.156, 2.27 - j * 0.24, 0.098, 0.149, pale)
box(0, 0.91, 2.34, 2.03, 0.118, 0.762, pale)
for x in [0, 0.926]:
    rod((x, 0.85, 0.395), (x, 1.28, 0.395), 0.104, metal)
    box(x, 1.301, 0.414, 0.55, 0.10, 0.375, "ce6231" if x == 0 else "36577a")
    box(x, 1.485, 0.693, 0.529, 0.36, 0.067, blue)
box(0, 1.225, -0.505, 0.574, 0.755, 0.294, pale)
box(0, 1.585, -0.507, 0.645, 0.061, 0.352, "26465b")
for x in [-0.121, 0.121]:
    turned(x, 1.616, -0.51, [(0, 0.075), (0.037, 0.07)], metal)
    turned(x, 1.65, -0.51, [(0, 0.053), (0.012, 0.049)], ivory)
rod((0, 1.589, -0.422), (0, 1.711, -0.212), 0.038, steel)
for x in [-0.934, 0.934]:
    for offset in [-0.194, 0.194]:
        rod((x + offset, 0.849, -0.39), (x + offset, 1.816, -0.39), 0.031, steel)
    rod((x - 0.213, 1.816, -0.39), (x + 0.213, 1.816, -0.39), 0.038, "cf632c")
part("Vaarles")

# Two cabin cruisers and an open sailing yacht. Each is instanced along the quays.
for i, colour in enumerate(["223950", "eeeade", "732e22"]):
    sections = [
        (-5.65, 0.093, 1.47),
        (-5.07, 0.75, 1.369),
        (-4.3, 1.19, 1.19),
        (-3.17, 1.58, 1.1),
        (-1.8, 1.73, 1.047),
        (1.3, 1.716, 0.952),
        (4.36, 1.621, 0.927),
        (5.14, 1.387, 0.97),
    ]
    hull(sections, colour, pale, ivory)
    for (z, w, h), (v, b, y) in zip(sections, sections[1:]):
        add([(-w, h, z), (w, h, z), (b, y, v), (-b, y, v)], [(3, 2, 1, 0)], ivory)
        for side in (-1, 1):
            if z == 4.36:
                rod((side * 1.645, 0.936, 3.64), (side * 1.645, 1.566, 3.64), 0.023, steel)
            else:
                rod((side * w, h, z), (side * w, h + 0.63, z), 0.023, steel)
            # Leave an opening on each quarter for the quay gangway.
            for dy in [0.34, 0.63]:
                if z == 1.3:
                    rod((side * w, h + dy, z), (side * 1.645, 0.936 + dy, 3.64), 0.016, steel)
                elif z < 1.3:
                    rod((side * w, h + dy, z), (side * b, y + dy, v), 0.016, steel)
    for side in [-1, 1]:
        for j in range(4):
            z = -2.45 + j * 1.79
            rod((side * 1.59, 0.77, z), (side * 1.709, 0.77, z), 0.121, metal, 12)
            if j < 3:
                oval(side * 1.772, 0.658, z + 0.693, 0.127, 0.398, 0.129, pale, 8)
                rod((side * 1.72, 1.6, z + 0.74), (side * 1.772, 0.913, z + 0.693), 0.011, steel)
        rod((side * 1.39, 0.97, 5.10), (side * 1.39, 1.58, 5.10), 0.022, steel)
    box(0, 1.21, 0.19, 2.74, 0.679, 6.91, ivory)
    if i == 2:
        box(0, 1.578, -0.36, 2.43, 0.414, 4.08, metal)
        box(0, 1.82, -0.36, 2.53, 0.168, 4.31, ivory)
        turned(0, 1.85, -0.91, [(0, 0.085), (12.47, 0.05)], steel, 8)
        rod((0, 2.89, -0.88), (-0.88, 2.97, 2.94), 0.169, blue)
        for y in [6.8, 10.48]:
            rod((-1.12, y, -0.9), (1.12, y, -0.9), 0.048, steel)
        for side in [-1, 1]:
            rod((0, 14.31, -0.91), (side * 1.67, 1.13, 0.07), 0.011, steel)
            rod((0, 14.31, -0.91), (side * 1.22, 1.37, 5.1), 0.011, steel)
        rod((0, 14.31, -0.91), (0, 1.37, -5.15), 0.011, steel)

    else:
        z = 0.22 if i else 0.88
        box(0, 1.943, z, 2.59, 0.86, 5.22, glass)
        for side in [-1, 1]:
            for j in range(6):
                box(side * 1.313, 1.926, z - 2.56 + j * 1.012, 0.067, 0.864, 0.084, pale)
            for j in range(3):
                box(side * 0.578 * j, 1.926, z - 2.62, 0.079, 0.864, 0.069, metal)
        box(0, 2.412, z, 2.931, 0.167, 5.68, ivory)
        box(0, 2.55, z + 0.922, 2.332, 0.073, 1.881, metal)
        for j in range(6):
            box(j * 0.378 - 0.939, 2.613, z + 0.921, 0.365, 0.071, 1.856, "22354a")
        if i:
            box(0, 2.93, z - 1.144, 2.55, 0.86, 2.67, glass)
            box(0, 3.38, z - 1.144, 2.82, 0.129, 2.93, ivory)
        rod((0.93, 2.51, 1.97), (0.93, 4.18, 2.33), 0.052, steel)
        rod((0.37, 3.82, 2.21), (1.49, 3.82, 2.21), 0.068, steel)
        turned(0.93, 4.096, 2.32, [(0, 0.081), (0.19, 0.084)], light)
    # Raised aft steering platforms see over the two different cabins.
    # The sailing yacht keeps an open cockpit below the boom. A separate
    # instance of Roer turns about each pedestal at runtime.
    deck = [1.73, 2.55, 1.07][i]
    chair = [4.57, 4.46, 4.32][i]
    count = [3, 5, 1][i]
    box(0, (deck + 0.93) / 2, 4.37, 0.84, deck - 0.93, 1.33, pale)
    for sign in (-1, 1):
        for j in range(count):
            top = 0.962 + (j + 1) * (deck - 0.962) / (count + 1)
            step = 1.04 / count
            x = sign * (1.46 - (j + 0.5) * step)
            box(x, (top + 0.93) / 2, 4.35, step, top - 0.93, 0.91, pale)
            box(x, top - 0.015, 4.35, step + 0.015, 0.035, 0.94, decks)
        rod((sign * 0.48, deck, 4.92), (sign * 0.48, deck + 0.69, 4.92), 0.03, steel)
        rod((sign * 1.375, 1.58, 5.09), (sign * 0.48, deck + 0.69, 4.92), 0.028, steel)
    for n in range(6):
        box((n - 2.5) * 0.135, deck - 0.013, 4.37, 0.128, 0.036, 1.32, decks)
    rod((0, deck, chair), (0, deck + 0.427, chair), 0.104, metal)
    box(0, deck + 0.451, chair + 0.028, 0.615, 0.1, 0.439, blue if i == 1 else "a95834")
    box(0, deck + 0.624, chair + 0.34, 0.607, 0.362, 0.085, blue if i == 1 else "a95834")
    console = chair - 0.779
    rod((0, deck, console), (0, deck + 0.819, console), 0.064, steel)
    box(0, deck + 0.771, console, 0.393, 0.276, 0.128, metal)
    box(0, deck + 0.85, console + 0.07, 0.264, 0.071, 0.016, "a4d5ba")
    rod((0, deck + 0.976, console), (0, deck + 0.86, chair - 0.572), 0.032, steel)
    part("Jacht" + str(i))


for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Haven.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
    export_extras=True,
)
