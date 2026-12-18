"""Public approach to Spoed, level 00, campus Gasthuisberg. Metres, street towards +Z."""

import json
import sys
from math import pi, cos, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, move, oval, rod, save, sign, vertices
from shop_elevation import begin, export

plan = json.loads((here.parents[2] / "shared/spoed.json").read_text())
left, right = plan["centre"] - plan["halfWidth"], plan["centre"] + plan["halfWidth"]
pier = plan["divider"]
white, silver, blue, trim = "eef2ee", "a6b0b3", "354e5f", "435762"
green, leaf, red, yellow = "008579", "10b850", "bf2936", "f9be28"
charcoal, concrete, slab = "252b34", "abb3b4", "667578"


def finish(name):
    move(0, 0, plan["floor"], 0)
    save("Spoed_" + name)


def wall(a, b, low, high, z, depth, colour):
    box((a + b) * 0.5, (low + high) * 0.5, z, b - a, high - low, depth, colour)


def arrow(x, y, z, direction=1):
    for side in (-1, 1):
        rod((x - 0.095 * direction, y + side * 0.165, z), (x + 0.075 * direction, y, z), 0.046, white)


def ribbon(x, y, w, screens):
    # Recessed strips with a deep sill and slender sun screens.
    box(x, y, 0.143, w, 2.34, 0.055, trim)
    panes = round(w / 1.37)
    for i in range(panes):
        px = x - w * 0.5 + (i + 0.5) * w / panes
        box(px, y, 0.18, w / panes - 0.073, 2.19, 0.053, ("6287a0", "405663", "466a80", "29485c")[i % 4])
        box(px, y + 0.78, 0.223, w / panes - 0.092, 0.042, 0.039, silver)
        if screens:
            for n in range(13):
                box(px, y - 0.99 + n * 0.115, 0.237, w / panes - 0.097, 0.019, 0.031, "80939d")
    for i in range(panes + 1):
        box(x - w * 0.5 + i * w / panes, y, 0.26, 0.084, 2.37, 0.246, white)
    for edge in (-1, 1):
        box(x, y + edge * 1.193, 0.22, w + 0.16, 0.075, 0.31, silver)


def facade():
    # The long wall ends at the small dogleg of the actual tile.
    a, b = -55.95, 8.13
    wall(a, -6.69, -1.5, 3.54, 0.02, 0.17, white)
    wall(2.33, b, -1.5, 3.54, 0.02, 0.17, white)
    wall(a, b, 3.54, 16.67, 0.02, 0.17, white)
    wall(a, b, 16.58, 16.71, 0.075, 0.29, silver)
    for i in range(1, 32):
        y = i * 0.514
        for lo, hi in [(a, -6.69), (2.33, b)] if y < 3.54 else [(a, b)]:
            wall(lo, hi, y, y + 0.009, 0.108, 0.008, "c7d0cf")
    for x in range(-55, 9, 3):
        low = 3.54 if -7 < x < 3 else 0.03
        box(x, (16.59 + low) / 2, 0.108, 0.018, 16.59 - low, 0.013, "c1caca")
    for y in [5.47, 9.43, 13.43]:
        for x in [-50.6, -40.3, -30, -19.7, -9.4, 0.75]:
            ribbon(x, y, 8.54 if y == 5.47 else 5.41, y == 5.47)
    # Split lanes. Low clearance strip, recessed return and green central pier.
    for x in [-6.74, 2.38]:
        box(x, 1.21, -0.37, 0.26, 4.91, 1.09, silver)
    box(pier, 1.58, -1.15, 0.59, 3.96, 2.68, leaf)
    box(pier, 0.16, 0.22, 0.71, 0.32, 0.28, trim)
    box(-4.51, 3.85, 0.161, 0.64, 0.64, 0.08, white)
    oval(-4.51, 3.85, 0.227, 0.28, 0.28, 0.037, red, 20)
    box(-4.51, 3.85, 0.27, 0.39, 0.093, 0.017, white)
    for i in range(21):
        box(0.05 + (i - 10) * 0.19, 3.49, 0.262, 0.19, 0.28, 0.105, white if i % 2 else red)
    for x in [-1.4, 1.54]:
        rod((x, 3.72, 0.13), (x, 3.26, 0.352), 0.016, charcoal)
    box(0.05, 3.188, 0.351, 3.66, 0.102, 0.107, white)
    for i in range(9):
        box(0.05 + (i - 4) * 0.398, 3.188, 0.351, 0.205, 0.107, 0.116, red)
    box(0.03, 3.683, 0.338, 1.39, 0.33, 0.13, charcoal)
    sign("2,60 m", 0.03, 3.686, 0.411, 0.921, 0.218, white)
    # Double-sided directional sign hung out from the wall above the approach.
    for z in [0.63, 2.96]:
        rod((5.59, 5.23, 0.12), (5.59, 5.23, z + 0.09), 0.056, trim)
        rod((5.59, 5.23, z), (5.59, 4.96, z), 0.035, trim)
    box(5.59, 4.51, 1.79, 0.179, 0.997, 2.984, white)
    for s in (-1, 1):
        start = len(vertices)
        box(0, 0, 0, 2.918, 0.922, 0.038, green)
        sign("Spoed", -0.34, 0, 0.027, 1.72, 0.55, white)
        for u in [0.805, 1.12]:
            arrow(u, 0, 0.046, s)
        move(start, 5.59 + s * 0.099, 4.51, 1.79, s * pi / 2)
    box(4.65, 2.44, 0.197, 3.55, 0.986, 0.127, green)
    sign("Spoed", 4.91, 2.46, 0.27, 2.13, 0.554, white)
    arrow(3.41, 2.44, 0.31, -1)
    arrow(3.72, 2.44, 0.31, -1)
    box(pier, 2.25, 0.236, 0.253, 0.66, 0.033, white)
    box(pier, 2.25, 0.24, 0.46, 0.206, 0.036, white)
    finish("Front")


def bay():
    depth = 12.8
    box(plan["centre"], -0.117, -depth / 2, 15.1, 0.234, depth + 0.08, slab)
    box(0.165, -0.23, 0.26, 4.17, 0.46, 0.46, slab)
    box(plan["centre"], 3.61, -depth / 2, 15.1, 0.24, depth, concrete)
    for x in [left, right]:
        box(x, 1.74, -depth / 2, 0.207, 3.54, depth, white)
        box(x, 1.03, -depth / 2, 0.217, 0.34, depth, green)
        box(x, 0.34, -depth / 2, 0.245, 0.21, depth, trim)
    for z in [-2.26, -5.27, -8.28, -11.29]:
        box(plan["centre"], 3.32, z, 15.1, 0.35, 0.29, concrete)
        for x in [-7.64, -0.25, 2.77]:
            box(x, 3.081, z, 1.81, 0.131, 0.32, trim)
    for x in [-8.21, 3.55]:
        for y in [2.91, 3.023]:
            rod((x, y, -0.185), (x, y, -12.56), 0.042, red if y > 3 else trim)
    box(pier, 1.71, -7.45, 0.56, 3.44, 0.58, leaf)
    for x in [pier - 0.23, pier + 0.23]:
        for i in range(7):
            box(x, 0.14 * i + 0.081, -7.133, 0.118, 0.139, 0.058, yellow if i % 2 else charcoal)
    # Bay markings and the pedestrian path on the right.
    for x in [-9.36, -6.58, -3.8, 1.67]:
        box(x, 0.008, -6.7, 0.085, 0.014, 8.48, "ede9d3")
    for x in [-8, -5.22]:
        box(x, 0.009, -10.93, 2.79, 0.018, 0.08, white)
    for i in range(10):
        box(2.07, 0.009, -2.14 - i * 0.901, 0.44, 0.017, 0.19, white)
    for z in [-2.42, -6.18, -9.41]:
        box(0.03, 0.009, z, 0.112, 0.018, 1.13, white)
        for x in [-0.27, 0.27]:
            rod((0, 0.012, z - 0.57), (x, 0.012, z - 0.154), 0.046, white)
    # Non-slip strip at the start of the right-hand lane.
    for i in range(23):
        box(-1.59 + 0.145 * i, 0.01, 0.355, 0.072, 0.018, 0.187, charcoal)

    # Herestraat climbs across the portals. Ease the exit lane upwards
    # inside the covered bay and tuck both aprons into the surveyed hill.
    def apron(a, b, near, far, intercept):
        def height(x):
            return intercept - 0.16 * x

        for i in range(16):
            u, v = a + (b - a) * i / 16, a + (b - a) * (i + 1) / 16
            add(
                [(u, 0, near), (v, 0, near), (v, height(v), far), (u, height(u), far)],
                [(0, 3, 2), (0, 2, 1)],
                slab,
            )
        for edge in (a, b):
            add(
                [(edge, 0, near), (edge, height(edge), far), (edge, -0.61, far), (edge, -0.61, near)],
                [(0, 1, 2), (0, 2, 3)],
                slab,
            )
        for x in [a + 0.137, b - 0.137]:
            rod((x, 0.018, near), (x, height(x) + 0.018, far), 0.032, white)

    apron(-6.66, -2.49, -3.96, 0.32, -0.28)
    apron(-1.92, 2.25, 0.49, 1.85, 0.055)
    for x in [-4.85, -4.29]:
        rod((-4.57, 0.352, -0.97), (x, 0.291 - 0.103 * (x + 4.57), -1.49), 0.047, white)
    rod((-4.57, 0.351, -0.97), (-4.57, 0.196, -2.36), 0.055, white)
    finish("Room")


def entrance():
    wall(left, right, 0, 3.55, -12.69, 0.195, white)
    for x in [-7.97, -4.01, 3.45]:
        box(x, 1.27, -12.557, 2.66, 2.55, 0.107, "8c9ea2")
        for i in range(11):
            box(x, 0.12 + 0.213 * i, -12.494, 2.61, 0.045, 0.009, concrete)
    box(0, 1.25, -12.528, 3.29, 2.52, 0.183, trim)
    for x in [-0.806, 0.806]:
        box(x, 1.25, -12.42, 1.533, 2.361, 0.065, "92b7b7")
        box(x, 1.27, -12.383, 1.521, 0.263, 0.015, green)
    box(0, 2.836, -12.47, 3.381, 0.648, 0.24, green)
    sign("Spoed", 0, 2.834, -12.33, 1.79, 0.372, white)
    finish("Entry")


def lights():
    for z in [-2.26, -5.27, -8.28, -11.29]:
        for x in [-7.64, -0.25, 2.77]:
            box(x, 3.002, z, 1.734, 0.043, 0.271, "e1f8ff")
    box(0.02, 3.007, -1.132, 1.82, 0.33, 0.109, green)
    sign("Spoed", 0.02, 3.007, -1.069, 1.127, 0.211, white)
    finish("Led")


begin()
facade()
bay()
entrance()
lights()
export("Spoed")
