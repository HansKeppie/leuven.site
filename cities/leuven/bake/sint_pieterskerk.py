"""Planar roof reconstruction for the Grote Markt church in Leuven's metric frame.

The 1 m DHMV II DSM gives a stable ridge at 63 m TAW, but mixes walls, roofs
and pavement at the eaves. Dimensions below follow sections through that
raster. The intersecting ridges, seven-sided apse, chapels and unfinished west
front follow the Flemish heritage inventory, object 42127.
"""
import numpy as np
import shapely
from shapely.geometry import Polygon
from roof_planes import pack, surface_faces


# u runs eastward down the nave, v runs northward across it.
angle = np.deg2rad(-34.5)
axes = np.array([[np.cos(angle), np.sin(angle)], [-np.sin(angle), np.cos(angle)]])
origin = np.array([49.5, -30.5])
crossing = np.array([6.7, .55])


def mesh(polygon, base, name):
    # Leuven's extract contains a second, smaller church with the same name.
    if name.casefold() != 'sint-pieterskerk' or not shapely.contains_xy(polygon, *(crossing @ axes + origin)):
        return None

    plan = shapely.transform(polygon, lambda xy: (xy - origin) @ axes.T)
    plan = shapely.set_precision(plan, .001)
    # Each roof facet supplies its plan outline and altitude plane z = au+bv+c.
    # Later facets cover the earlier ones underneath them.
    facets = [(plan, np.array([0., 0., 40.5]))]

    def facet(points):
        vertices = np.asarray(points, dtype=float)
        xy = vertices[:, :2]
        plane = np.linalg.solve(np.column_stack([xy[:3], np.ones(3)]), vertices[:3, 2])
        outline = shapely.set_precision(Polygon(xy), .001)
        facets.append((outline, plane))

    def strip(u0, u1, v0, v1, west_south, east_south, east_north, west_north):
        facet([(u0, v0, west_south), (u1, v0, east_south),
               (u1, v1, east_north), (u0, v1, west_north)])

    # Low houses against the south aisle and the sacristy north of the choir.
    strip(-31, -3, -25, -13.1, 30.7, 30.7, 32, 32)
    strip(13, 30, 13.7, 17.8, 41, 41, 46, 46)
    strip(13, 30, 17.8, 23, 46, 46, 41, 41)

    # Transverse saddle roofs over the five nave bays and four choir bays.
    for start, end, bays in [(-29.5, .2, 5), (13.2, 36.3, 4)]:
        bounds = np.linspace(start, end, bays + 1)
        for left, right in zip(bounds[:-1], bounds[1:]):
            middle = (left + right) / 2
            strip(left, middle, -13.1, 14.2, 40.5, 45, 45, 40.5)
            strip(middle, right, -13.1, 14.2, 45, 40.5, 40.5, 45)

    # Each eastern chapel has its own hipped end. Their footprints and the
    # outer wall/buttress outline are clipped to the actual surveyed plan.
    apse = np.array([36.3, crossing[1]])
    angles = np.linspace(-np.pi/2, np.pi/2, 8)
    radial = np.column_stack([np.cos(angles), np.sin(angles)])
    for a, b in zip(radial[:-1], radial[1:]):
        mid = (a + b) / np.linalg.norm(a + b)
        tangent = np.array([-mid[1], mid[0]])
        tip = apse + 12.6 * mid
        rim = [apse + 11 * a, apse + 17 * a,
               apse + 18.5 * mid - 1.8 * tangent, apse + 18.5 * mid + 1.8 * tangent,
               apse + 17 * b, apse + 11 * b]
        for x, y in zip(rim, rim[1:] + rim[:1]):
            facet([(*tip, 45.7), (*x, 40.5), (*y, 40.5)])

    # The central west tower has a transverse roof, the unfinished north tower
    # a level parapet and its shorter southern neighbour a lean-to.
    strip(-48, -28.7, 7.3, 24, 55.5, 55.5, 55.5, 55.5)
    strip(-48, -28.7, -22, -6.5, 38.5, 38.5, 52.3, 52.3)
    strip(-46, -35.8, -6.5, 7.3, 62.7, 69.8, 69.8, 62.7)
    strip(-35.8, -28.7, -6.5, 7.3, 69.8, 64.2, 64.2, 69.8)

    # Four valleys meet at the crossing. Each arm keeps one unbroken plane
    # from its ridge down to its eave, including the gabled transept ends.
    u, v = crossing
    w, ridge, eave = 6.5, 63.3, 52.4
    for side in (-1, 1):
        edge = v + side * w
        facet([(-28.7, v, ridge), (u, v, ridge), (u-w, edge, eave), (-28.7, edge, eave)])
        facet([(u, v, ridge), (36.3, v, ridge), (36.3, edge, eave), (u+w, edge, eave)])
        edge = u + side * w
        for direction, end in [(-1, -21.2), (1, 21.3)]:
            facet([(u, v, ridge), (u, end, ridge), (edge, end, eave),
                   (edge, v+direction*w, eave)])
    for a, b in zip(radial[:-1], radial[1:]):
        facet([(*apse, ridge), (*(apse+w*a), eave), (*(apse+w*b), eave)])

    # The crossing turret is slate-clad, with an octagonal drum, short lantern
    # and tapering needle. The tip is the survey's highest return (93.94 TAW).
    angles = np.arange(8) * np.pi/4 + np.pi/8
    outline = np.column_stack([np.cos(angles), np.sin(angles)])
    turret = [(2.55, 62.5), (1.95, 67.8), (1.95, 70.0), (2.12, 70.25),
              (1.35, 73.4), (1.35, 75.6), (1.52, 75.8), (.58, 84.4), (0., 93.94)]
    # The octagonal base replaces the crossing underneath the turret. Its
    # plinth joins the pitched ridges around its perimeter.
    facets.append((shapely.set_precision(Polygon(crossing + turret[0][0]*outline), .001),
                   np.array([0., 0., turret[0][1]])))

    roofs, walls = surface_faces(plan, facets, base, [facets[-1][0]])

    for (r0, z0), (r1, z1) in zip(turret[:-1], turret[1:]):
        for a, b in zip(outline, np.roll(outline, -1, axis=0)):
            p, q = (*(crossing+r0*a), z0), (*(crossing+r0*b), z0)
            s, t = (*(crossing+r1*a), z1), (*(crossing+r1*b), z1)
            roofs.append((p, q, t))
            if r1:
                roofs.append((p, t, s))

    return pack(roofs, walls, axes, origin, turret[-1][1])
