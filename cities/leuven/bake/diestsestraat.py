"""Upper floors and both returns of Diestsestraat 56–62.

Blender modules face +Z. Their origins are the middle of the eave.
Dimensions follow the packed Leuven walls. The 1976 and 2005 photos of
heritage object 42270 guide the window divisions and cornice profiles.
"""

from blender_mesh import add, box, rod, turned, save
from math import hypot, atan2

white, ivory, grey, blue = "f7f1df", "ded4bd", "988f7e", "324961"
lead, zinc, walnut, black = "524d48", "827e73", "654130", "292d2b"


def sash(x, y, w, h, frame=white, panels=2, fanlight=True):
    box(x, y, 0.115, w + 0.12, h + 0.16, 0.075, lead)
    box(x, y, 0.159, w, h, 0.03, blue)
    for k in range(panels + 1):
        box(x - w / 2 + w * k / panels, y, 0.19, 0.053 if 0 < k < panels else 0.07, h + 0.045, 0.05, frame)
    bars = [-0.5, 0.5] + ([0.22] if fanlight else [])
    for d in bars:
        box(x, y + d * h, 0.193, w + 0.06, 0.062, 0.06, frame)
    box(x, y - h / 2 - 0.066, 0.185, w + 0.23, 0.102, 0.295, grey)


def cornice(w):
    # Stepped timber fascia and projecting modillions below the gutter.
    for y, h, d, c in [
        (-0.47, 0.10, 0.18, ivory),
        (-0.27, 0.28, 0.21, white),
        (-0.135, 0.071, 0.38, ivory),
        (-0.075, 0.061, 0.46, white),
        (-0.015, 0.066, 0.49, grey),
    ]:
        box(0, y, d / 2, w + 0.014, h, d, c)
    n = round(w / 0.235)
    for j in range(n):
        box(((j + 0.5) / n - 0.5) * w, -0.252, 0.18, 0.087, 0.174, 0.26, ivory)
    rod((-w / 2, 0.016, 0.41), (w / 2, 0.016, 0.41), 0.074, zinc, 10)


def pipe(x, foot):
    # Each hopper runs back from the gutter to the wall. Continue down
    # the edge of the display in the gap between adjacent shopfronts.
    a, b, c = (x, 0.016, 0.41), (x, -0.45, 0.41), (x, -0.78, 0.202)
    for left, right in [(a, b), (b, c), (c, (x, foot, 0.202))]:
        rod(left, right, 0.053, zinc, 10)
    turned(x, -0.25, 0.41, [(0, 0.062), (0.175, 0.112), (0.236, 0.114)], lead, 10)
    for y in [-0.8, -2.61, -4.48, -6.22, -7.95, foot + 0.26]:
        turned(x, y, 0.202, [(0, 0.063), (0.055, 0.063)], lead, 10)
        box(x, y, 0.14, 0.026, 0.031, 0.13, lead)


def diest_row():
    # The asymmetric corner above Marengo has a ribbon of four lights,
    # narrow vertical lights and a recessed panel above the shop fascia.
    w = 6.081
    for y in [-0.18, -3.93, -5.7]:
        box(0, y, 0.128, w, 0.108, 0.13, white)
    sash(-0.73, -1.215, 3.43, 0.843, walnut, 4, False)
    for y in [-1.98, -4.86]:
        sash(1.575, y, 0.94, 1.56, walnut, 1)
    box(1.577, -0.91, 0.158, 1.055, 0.61, 0.104, walnut)
    box(1.577, -0.91, 0.221, 0.92, 0.50, 0.037, blue)
    box(-0.73, -4.51, 0.118, 4.52, 0.984, 0.089, "623627")
    for j in range(10):
        box(-2.87 + 0.456 * j, -4.51, 0.17, 0.025, 0.96, 0.04, "874630")
    for y in [-1.71, -2.89, -4.02, -5.73]:
        box(1.568, y, 0.193, 1.178, 0.074, 0.201, lead)
    # A red tiled dormer sits just behind the clipped end of the roof.
    box(0.036, 1.411, -1.146, 2.218, 0.99, 1.14, "8e4733")
    for i in range(15):
        box(-0.979 + i * 0.145, 1.41, -0.561, 0.016, 0.972, 0.043, "603e36")
    for side in [-1, 1]:
        box(0.036 + side * 1.09, 1.41, -1.15, 0.077, 1.01, 1.21, grey)
    box(0.036, 1.953, -1.15, 2.35, 0.116, 1.33, lead)
    save("Diest56")

    # The long wall on Vital Decosterstraat is rendered plaster.
    w = 13.893
    cornice(w)
    for j in range(19):
        box(0, -0.67 - j * 0.432, 0.096, w, 0.015, 0.022, "cec4af")
    for y in [-4.84, -5.14]:
        box(0, y, 0.134, w, 0.092, 0.146, ivory)
    box(0, -9.41, 0.148, w, 1.07, 0.16, grey)
    for x in [-3.16, -0.33, 2.5, 5.33]:
        for y in [-2.46, -6.88]:
            sash(x, y, 1.21, 2.152, walnut if y < -4 else white)
            box(x, y + 1.244, 0.166, 1.564, 0.184, 0.236, ivory)
    for x in [-6.31, -5.19]:
        sash(x, -2.46, 0.75, 2.12, walnut, 1)
    sash(-5.71, -7.43, 1.99, 3.4, walnut, 2)
    pipe(6.76, -9.18)
    save("Vital24")

    for name, w, colour in [("Diest58", 5.234, white), ("Diest60", 4.928, "57584c"), ("Diest62", 2.746, white)]:
        carved = name == "Diest58"
        cornice(w)
        box(0, -0.923, 0.129, w, 0.126, 0.122, ivory)
        box(0, -6.674, 0.157, w, 0.159, 0.189, white)
        if carved:
            for j in range(17):
                box(0, -1.16 - j * 0.323, 0.097, w, 0.014, 0.024, "c5bca8")
        for side in [-1, 1]:
            x = side * w * 0.239
            ww = w * (0.229 if name != "Diest62" else 0.26)
            for y, h in [(-2.225, 1.307), (-4.938, 2.287)]:
                sash(x, y, ww, h, colour, 2, y < -4)
                for t in [-1, 1]:
                    box(x + t * (ww / 2 + 0.102), y, 0.156, 0.113, h + 0.34, 0.126, white)
                    box(x + t * (ww / 2 + 0.174), y, 0.115, 0.038, h + 0.41, 0.058, ivory)
                for t in [-1, 1]:
                    box(x, y + t * (h / 2 + 0.112), 0.156, ww + 0.316, 0.13, 0.117, white)
                if carved:
                    y0 = y + h / 2 + 0.19
                    box(x, y0, 0.178, ww + 0.57, 0.082, 0.242, ivory)
                    for d in [-0.492, -0.306, 0, 0.306, 0.492]:
                        box(x + d, y0 + 0.074, 0.174, 0.156, 0.142, 0.133, white, 0.42 if d > 0 else -0.42)
                    box(x, y0 + 0.041, 0.231, 0.182, 0.296, 0.137, ivory)
        if name != "Diest60":
            pipe(-w / 2 + 0.097, -10.50)
        if name == "Diest62":
            # Narrow shop and the two separate panes on the alley.
            sash(-0.627, -8.746, 1.02, 3.31, black, 1)
            sash(0.586, -8.746, 1.03, 3.31, black, 1)
            box(0.193, -8.886, 0.259, 0.041, 0.53, 0.083, "b99352")
        save(name)

    w = 9.935
    top = [(-w / 2, -3.125), (w / 2 - 1.75, 1.4375), (w / 2, 0)]
    add(
        [(-w / 2, -11, 0.092), (w / 2, -11, 0.092)] + [(x, y, 0.092) for x, y in reversed(top)],
        [(0, 1, 2, 3, 4)],
        "e8e4d7",
    )
    # Trim the outer ends of the sloped fascia back to the party lines.
    for j, ((a, y), (b, v)) in enumerate(zip(top, top[1:])):
        slope = (v - y) / (b - a)
        if j == 0:
            a += 0.032
            y += slope * 0.032
        else:
            b -= 0.044
            v -= slope * 0.044
        box((a + b) / 2, (y + v) / 2, 0.155, hypot(b - a, v - y), 0.141, 0.245, white, atan2(v - y, b - a))
    for x in [-0.04, 2.46]:
        sash(x, -8.416, 1.33, 2.596, walnut)
        box(x, -6.965, 0.167, 1.646, 0.114, 0.231, ivory)
    sash(2.46, -5.06, 1.232, 1.702)
    box(0, -10.56, 0.156, w, 1.091, 0.166, grey)
    save("Steeg62")
