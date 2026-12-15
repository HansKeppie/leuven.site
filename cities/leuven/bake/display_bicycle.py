"""Street and showroom bicycles for the Blender shop generators."""
from math import cos, sin, pi
from blender_mesh import add, box, move, oval, rod, vertices

black, dark, steel, zinc = "181c20", "252b31", "797d82", "a6a6a0"


def ring(x, y, z, r, thickness, colour, start=0, stop=2*pi, count=24):
    points, faces = [], []
    for i in range(count+1):
        a = start+(stop-start)*i/count
        for radius, d in ((r-thickness, z-thickness), (r+thickness, z-thickness),
                          (r+thickness, z+thickness), (r-thickness, z+thickness)):
            points.append((x+radius*cos(a), y+radius*sin(a), d))
    for k in range(0, 4*count, 4):
        for j in range(4):
            i = k+(j+1) % 4
            faces.append((k+j, i, i+4, k+j+4))
    add(points, faces, colour)


def bicycle(x, height, paint, step_through, depth=.402):
    start = len(vertices)

    def tube(a, b, r=.018, colour=paint):
        rod((*a, 0), (*b, 0), r, colour, 6)

    rear, front, saddle, axle = (-.517, .337), (.517, .337), (-.18, .804), (-.069, .284)
    for cx, y in (rear, front):
        ring(cx, y, 0, .317, .024, "181716")
        ring(cx, y, 0, .291, .009, steel)
        ring(cx, y, 0, .359, .009, dark, .213*pi, .889*pi, 12)
        for k in range(12):
            a = k*pi/6
            tube((cx, y), (cx+.289*cos(a), y+.289*sin(a)), .0047, zinc)
        rod((cx, y, -.043), (cx, y, .043), .033, steel, 8)
    neck = (.323, .799)
    for a, b in ((rear, axle), (axle, saddle), (saddle, rear), (axle, (.38, .677)),
                 ((-.101, .431) if step_through else saddle, neck), (front, (.378, .651)), ((.378, .651), neck)):
        tube(a, b)
    tube(saddle, (-.212, .931), .017, steel)
    oval(-.195, .923, 0, .137, .043, .092, "523324", 8)
    tube(neck, (.29, .996), .016, steel)
    rod((.29, .996, -.236), (.29, .996, .236), .017, steel)
    for side in (-1, 1):
        rod((.29, .996, side*.232), (.185, 1.027, side*.243), .024, black)
    rod((-.069, .284, .025), (-.069, .284, .071), .085, steel)
    rod((-.069, .284, .081), (.029, .173, .081), .019, dark)
    box(.036, .168, .129, .099, .031, .118, black)
    rod((-.125, .27, -.018), (-.18, 0, -.177), .013, dark)
    if step_through:
        box(-.48, .739, 0, .475, .032, .147, black)
        tube(rear, (-.686, .741), .011, dark)
        box(-.695, .692, .031, .048, .063, .068, "c93e27")
    move(start, x, height, depth, pi if step_through else 0)
