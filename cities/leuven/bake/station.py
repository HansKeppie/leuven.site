"""Station forecourt, in metres relative to the central Martelarenplein doors."""
import numpy as np
import shapely
from shapely.geometry import box
from roof_planes import pack, surface_faces

origin = np.array([1057.69, 169.61])
angle = np.deg2rad(14.29)
axes = np.array([[np.sin(angle), -np.cos(angle)], [np.cos(angle), np.sin(angle)]])
# The opening extends beyond the facade so quantisation cannot seal the sill.
hall = box(-9, 1, 9, 11).union(box(-1.85, -1, 1.85, 2))
hall_world = shapely.transform(hall, lambda xy: (xy @ axes + origin).round(6))


def station_solid(footprint):
    if shapely.contains_xy(footprint, 1063, 171):
        return footprint.difference(hall_world)
    return footprint


def mesh(polygon, base, name):
    if not (shapely.contains_xy(polygon, 1063, 171) or shapely.contains_xy(polygon, 1011, 156)):
        return None
    plan = shapely.transform(polygon, lambda xy: ((xy-origin) @ axes.T).round(3))
    plan = shapely.set_precision(plan, .001)
    if name == 'Station Leuven' and plan.contains(shapely.Point(0, 5)):
        # Keep the historic three pavilions above the single-storey links.
        shell = plan.difference(hall)
        facets = [(shell, (0, 0, 35.6))]
        for left, right, level in [(-43, -27.7, 40.3), (-11.16, 11.18, 45.1), (27.6, 42, 40.3)]:
            facets.append((shell.intersection(box(left, -1, right, 21)), (0, 0, level)))
        roofs, walls = surface_faces(shell, facets, base)
        # Close the roof above the concourse and the lintel above the door.
        for cell, level in [(box(-9, 1, 9, 11), 45.1), (box(-1.85, 0, 1.85, 1), 45.1)]:
            for triangle in shapely.constrained_delaunay_triangles(cell).geoms:
                ring = shapely.orient_polygons(triangle).exterior.coords
                roofs.append(tuple((*xy, level) for xy in list(ring)[:3]))
        a, b = (-1.85, 0, 34.05), (1.85, 0, 34.05)
        c, d = (1.85, 0, 45.1), (-1.85, 0, 45.1)
        walls.extend([(a, b, c), (a, c, d)])
        return pack(roofs, walls, axes, origin, 45.1)
    if name == 'Oorlogsmonument Eerste Wereldoorlog' and plan.contains(shapely.Point(2, -49)):
        # Surveyed triangular plinth, stepped drum and narrow column.
        centre = plan.centroid
        facets = [(plan, (0, 0, 31.32))]
        for radius, level in [(3.5, 32), (3.1, 35), (1.72, 36), (1.02, 51.4)]:
            facets.append((centre.buffer(radius, quad_segs=3), (0, 0, level)))
        roofs, walls = surface_faces(plan, facets, base)
        return pack(roofs, walls, axes, origin, 51.4)
