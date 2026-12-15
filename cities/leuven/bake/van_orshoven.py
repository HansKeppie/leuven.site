"""Grain bins and quayside tower of the Van Orshoven mills.
Local +u down the basin, +d inland, in the same frame as Haven.glb.
"""
from math import pi
from blender_mesh import box, move, rod, save, turned, vertices


def van_orshoven(rng):
    # The bins stand behind the lane. The original model ran straight
    # across it to the west wall of the pharmacy (u=235.29, d=50.91).
    steel, zinc, glass = "43484a", "93948e", "435667"
    concrete, fired = "aea898", "844432"
    grain = [rng.choice(["beb8a2", "c8c0aa", "b9b399"]) for _ in range(8)]

    # Three footprints on the packed quay. The high bin hall steps out
    # at Stapelhuisstraat. The last row backs onto the brick warehouse.
    for a, b, near, far in ((190.01, 209.56, 59.72, 119.94),
                             (209.56, 235.027, 60.31, 119.43),
                             (235.027, 253.716, 84.974, 114.704)):
        box((a+b)/2, 20.634, (near+far)/2, b-a-4.41, 36.748, far-near-4.41, "7b7067")
        box((a+b)/2, 39.446, (near+far)/2, b-a+.026, .69, far-near+.082, steel)
    box(211.378, 39.464, 89.62, 18.019, .672, 57.095, steel)
    box(231.912, 39.431, 100.11, 13.738, .654, 29.171, steel)
    box(213.282, 41.009, 91.155, 6.612, 2.612, 54.182, "918d87")
    box(213.282, 42.375, 91.155, 6.821, .214, 54.268, zinc)
    for i in range(49):
        d = 64.598+i*1.099
        for sign in (-1, 1):
            box(213.282+sign*3.328, 41.091, d, .107, 1.276, .72, glass)
            rod((213.282+sign*3.331, 42.401, d), (213.282+sign*3.331, 43.429, d), .031, steel, 6)
    for x in (209.951, 216.613):
        for y in (42.875, 43.429):
            box(x, y, 90.976, .064, .052, 52.82, steel)

    def battery(u, d, width, count, angle):
        # Local +Z points out to the pavement. Cylinders start above
        # the concrete base and overhang the lane under the roof lip.
        start = len(vertices)
        r = width/count/2
        box(0, 1.632, -.652, width, 4.864, 1.693, "847e76")
        box(0, 4.013, -.313, width+.093, .286, 1.332, steel)
        box(0, 21.624, -.606, width-.012, 35.292, 1.924, "8c877a")
        box(0, 39.511, .041, width+.144, .552, 4.197, zinc)
        for i in range(count):
            x = -width/2+r+i*2*r
            turned(x, 4.048, -r+1.929, [(0, r-.09), (.29, r+.012), (34.798, r+.012),
                                        (34.899, r+.054), (35.277, r+.054)], grain[i % len(grain)], 32)
            box(x, 2.535, .214, r*.883, 1.942, .099, steel)
            for k in range(7):
                box(x, 1.676+k*.284, .278, r*.896, .057, .059, zinc)
        move(start, u, 0, d, angle)

    battery(222.382, 60.192, 25.184, 4, pi)
    battery(189.96, 89.812, 59.83, 10, -pi/2)
    battery(234.99, 72.694, 24.925, 4, pi/2)
    battery(244.445, 84.927, 18.49, 3, pi)
    battery(253.874, 99.809, 29.717, 5, pi/2)
    battery(212.439, 119.859, 44.942, 7, 0)
    battery(244.453, 114.788, 18.743, 3, 0)
    save("H_Molens")

    # Tower on the Kalkstraat corner. A gated concrete base carries
    # two tall banks of gridded panes in the red brick headhouse.
    start = len(vertices)
    box(199.901, 22.023, 55.519, 19.554, 45.474, 9.716, fired)
    box(199.901, 44.862, 55.52, 19.91, .383, 10.037, concrete)
    box(199.901, 45.487, 55.52, 18.413, 1.019, 8.702, steel)
    for i in range(4):
        x = 192.604+i*4.86
        box(x, 2.483, 50.502, 4.761, 5.943, .412, "262524")
        for j in range(17):
            box(x+j*.248-1.984, 1.342, 50.203, .041, 3.489, .043, zinc)
        for y in (.378, 2.882):
            box(x, y, 50.194, 4.299, .077, .081, zinc)
        for s in (-1, 1):
            rod((x, 2.849, 50.221), (x+2.013*s, 5.168, 50.221), .043, zinc, 6)
    for i in range(5):
        box(190.199+4.855*i, 2.481, 50.324, .523, 6.043, .516, concrete)
    box(199.901, 5.355, 50.325, 19.974, .721, 1.213, concrete)
    for x in (201.961, 206.668):
        box(x, 25.135, 50.519, 4.614, 38.976, .314, glass)
        for j in range(7):
            box(x-2.214+j*.738, 25.154, 50.301, .063, 38.941, .086, steel)
        for j in range(27):
            box(x, 5.753+j*1.479, 50.274, 4.634, .081 if j % 3 else .206, .153, steel)
    for x in (199.597, 204.338, 209.041):
        box(x, 25.145, 50.323, .194, 38.973, .609, concrete)
    for x, s in ((190.041, -1), (209.82, 1)):
        box(x, 21.568, 55.459, .151, 44.148, 9.459, fired)
        for y in range(13):
            box(x+s*.045, 6.978+y*3.024, 56.988, .141, 2.927, 3.596, glass)
            box(x+s*.135, 6.978+y*3.024, 56.988, .095, .14, 3.621, steel)
            box(x+s*.127, 6.978+y*3.024, 56.988, .097, 2.982, .121, steel)
    for i in range(7):
        box(191.024+i*1.164, 43.559, 50.618, .623, .478, .125, steel)
    rod((199.91, 45.913, 55.208), (199.91, 51.196, 55.208), .09, steel)
    move(start, 0, 0, .471)
    save("H_Mill")
