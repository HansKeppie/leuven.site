"""Quay-side shopfronts. Called inside the two harbour meshes in haven.py.

Dimensions are in metres along the north bank, facing the water (+Z).
"""
from math import cos, sin, pi
from blender_mesh import add, box, oval, rod, sign, turned

INK = "292726"
PAINT = "eee9db"
GLASS = "375765"
TRIM = "a39b92"


def panes(x, z, bottom, top, width, n, colour, transom=None, depth=0.075):
    """The glazing lies on the outer face of the solid building."""
    y = (bottom + top) / 2
    box(x, y, z, width, top-bottom, 0.052, GLASS)
    for i in range(n+1):
        box(x+width*(i/n-0.5), y, z+0.051, depth, top-bottom, 0.11, colour)
    for h in [bottom, top] + ([] if transom is None else [transom]):
        box(x, h, z+0.054, width+depth, depth, 0.113, colour)


def handle(x, z, colour):
    rod((x, 0.88, z+0.117), (x, 1.588, z+0.117), 0.022, colour)
    for h in [0.914, 1.543]:
        rod((x, h, z), (x, h, z+0.117), 0.016, colour)


def bench(x):
    for dx in [-1.25, 0, 1.25]:
        for d in [-14.954, -14.597]:
            box(x+dx, 0.239, d, 0.045, 0.636, 0.05, PAINT)
        box(x+dx, 0.538, -14.77, 0.064, 0.067, 0.51, PAINT)
    for j in range(4):
        box(x, 0.605, -14.967 + j*0.126, 3.017, 0.061, 0.115, "a2693f")


def coffee_motif(x):
    # A two-colour silhouette with a white cup on each outside pane.
    y, z = 1.536, -15.501
    oval(x, y, z, 0.339, 0.518, 0.019, "dd927e", 14)
    oval(x-0.151, y+0.127, z+0.021, 0.293, 0.532, 0.008, "474a83", 14)
    oval(x-0.062, y-0.501, z+0.012, 0.36, 0.32, 0.01, "414480", 14)
    for dx in [-0.015, 0.201]:
        oval(x+dx, y+0.036, z+0.033, 0.027, 0.036, 0.009, INK, 6)
    turned(x+0.348, y-0.296, z+0.052, [(0,0.06), (0.142,0.1), (0.161,0.106)], PAINT, 10)
    oval(x+0.466, y-0.207, z+0.061, 0.048, 0.051, 0.017, PAINT, 6)


def madmum():
    # Keep the existing Hungaria frame. The first six piers are on the
    # warehouse rhythm. The ground-floor opening at 33 spans three bays.
    box(137.458, 1.942, -15.637, 24.431, 4.491, 0.057, "afafaa")
    for x in [128.73, 133.09, 137.45, 141.81, 146.17]:
        box(x, 5.366, -15.631, 4.35, 2.45, 0.051, "9e5842")
        if x != 141.81:
            panes(x, -15.57, 4.346, 5.415, 3.895, 6, INK, 4.862, 0.048)
    for x in [126.55, 130.91, 135.27, 139.63, 143.99, 148.35]:
        box(x, 2.051, -15.391, 0.861, 4.569, 0.544, "afafaa")
        for y in [0.61, 1.808, 3.006]:
            box(x, y, -15.115, 0.859, 0.016, 0.021, "696962")
        rod((x, 4.335, -15.348), (x, 20.715, -15.348), 0.244, "dfdfd8", 10)
    # Dark passage, number, shop window, doorway and full-height window.
    box(128.73, 1.622, -15.56, 3.562, 4.034, 0.066, "1d2121")
    sign("33", 130.91, 1.978, -15.093, 0.334, 0.222, INK)
    panes(133.09, -15.556, 0.203, 3.468, 2.88, 3, INK, 2.686, 0.051)
    panes(137.45, -15.556, -0.084, 3.468, 2.048, 2, INK, 2.686, 0.064)
    for dx in [-0.082, 0.082]:
        handle(137.45+dx, -15.465, "bca78a")
    sign("MADMUM", 137.962, 2.108, -15.452, 0.748, 0.115, PAINT)
    panes(141.81, -15.554, 0.034, 6.079, 3.482, 4, INK, 2.69, 0.058)
    panes(146.17, -15.554, -0.133, 5.061, 3.462, 3, INK, 2.69, 0.059)
    for x in [132.185, 143.069]:
        coffee_motif(x)
    # The pendant globes hang behind the shopfront in real life. A shallow
    # arrangement against the opaque panes gives the display a little depth.
    for i, (dx, h) in enumerate([(-0.49,2.13), (-0.19,2.342), (0.172,2.174), (0.5,2.403),
                                 (0.83,2.005), (0.241,1.763), (0.761,2.977), (0.416,3.126)]):
        x = 133.09+dx
        rod((x,h,-15.483), (x,3.436,-15.483), 0.008, "806944", 5)
        r = 0.097 + (i % 3)*0.024
        oval(x,h,-15.462,r,r,0.056,"ffe8aa",8)
    for x in [133.09,141.81]:
        bench(x)
    # A concrete hood over the deep loading recess. Square roof lights.
    box(143.99, 6.342, -13.511, 8.58, 0.228, 4.227, "b3ae9f")
    for i in range(24):
        for j in range(5):
            box(140.122+i*0.334, 6.217, -11.736-j*0.378, 0.171, 0.029, 0.192, "dedbd1")


def umbrella(x, z):
    red = "c1323d"
    rod((x, -0.215, z), (x, 3.077, z), 0.029, TRIM)
    box(x, -0.003, z, 0.507, 0.094, 0.507, INK)
    points = [(x+dx*1.562, 2.416, z+dz*1.562) for dx,dz in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    for i, p in enumerate(points):
        q = points[(i+1)%4]
        add([p,q,(x,3.074,z)],[(0,1,2)],red if i%2 else "b3262e")
        add([p,q,(q[0],2.239,q[2]),(p[0],2.239,p[2])],[(0,1,2,3)],red)
        rod((x,2.73,z),p,0.013,TRIM,5)
    turned(x, 0.044, z, [(0,0.226),(0.034,0.207),(0.123,0.057),
                          (0.586,0.057),(0.607,0.457),(0.659,0.457)], INK, 12)
    for s in [-1,1]:
        a = x+s*0.764
        box(a, 0.436, z, 0.446, 0.055, 0.441, red)
        box(a+s*0.214, 0.672, z, 0.055, 0.424, 0.435, red, -s*0.07)
        for dx in [-0.176,0.176]:
            for dz in [-0.151,0.151]:
                rod((a+dx,0.428,z+dz),(a+dx*1.242,-0.066,z+dz),0.015,INK,5)


def florida():
    # End the red brick band at the joint with Vaartkom 45, u = 195.83.
    # Three portholes belong to the separate stair tower on the left.
    box(186.475, 8.74, -20.77, 18.71, 18.05, 8.76, "a75e47")
    box(186.475, 17.87, -17.32, 18.884, 0.228, 2.419, "daceb5")
    box(186.485, 16.204, -16.347, 16.992, 1.102, 0.119, PAINT)
    for y in [9.598, 11.924, 14.25]:
        panes(186.475,-16.313,y-0.416,y+0.416,16.91,16,PAINT,depth=0.108)
    panes(186.475,-16.313,6.077,7.931,16.91,15,PAINT,depth=0.114)
    for x in [179.661,183.074,184.196,190.958]:
        box(x,7.004,-16.247,1.006,1.716,0.098,"dbd7cc")
    box(186.475, 4.206, -16.304, 18.89, 0.141, 0.479, PAINT)
    sign("FLORIDA", 192.192, 5.083, -16.281, 5.516, 1.014, PAINT)
    box(188.903, 1.931, -16.326, 13.854, 4.34, 0.199, "898889")
    panes(179.703, -16.287, -0.202, 4.09, 4.59, 4, INK, 2.937)
    for x, w, n, base in [(184.244,3.072,4,0.052),(188.394,2.104,3,0.644),(192.569,4.384,5,0.052)]:
        panes(x, -16.171, base, 3.52, w, n, PAINT, 2.69, 0.094)
    # Keep the glazed pair below the transom with a dark frame on all sides.
    for u in [192.025,192.171]:
        handle(u, -16.074, INK)
    for u in [191.254,192.13,193.007]:
        box(u, 1.35, -16.067, 0.105, 2.654, 0.059, INK)
    for y in [0.044,2.685]:
        box(192.13, y, -16.044, 1.861, 0.091, 0.067, INK)
    for j in range(3):
        y = 1.568 + j*0.27
        for k in range(12):
            a = k*pi/6
            b = (k+1)*pi/6
            rod((193.833+0.101*cos(a),y+0.101*sin(a),-16.102),
                (193.833+0.101*cos(b),y+0.101*sin(b),-16.102),0.011,"fee490",4)
    for x in [186.91,190.41,193.91]:
        umbrella(x,-5.466)
