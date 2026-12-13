"""Clip architectural roof planes to the footprint and join their elevation steps."""
from collections import defaultdict

import numpy as np
import shapely
from shapely.ops import polygonize


def surface_faces(plan, facets, base, openings=(), masonry=()):
    """Build the upper surface in painter order and the walls at its boundaries."""
    roofs, walls = [], []

    # Node all boundaries once so adjoining facets share exactly the same
    # horizontal edges. Generate risers only where neighbouring heights differ.
    lines = shapely.union_all([part.boundary for part, _ in facets], grid_size=.001)
    edges = defaultdict(list)
    for cell in polygonize(lines):
        probe = cell.representative_point()
        if not plan.covers(probe):
            continue
        shape, plane = next(facet for facet in reversed(facets) if facet[0].covers(probe))
        material = walls if any(shape is cap for cap in masonry) else roofs
        def point(xy):
            return (*xy, float(plane[0]*xy[0] + plane[1]*xy[1] + plane[2]))
        if not any(opening.covers(probe) for opening in openings):
            for tri in shapely.constrained_delaunay_triangles(cell).geoms:
                ring = shapely.orient_polygons(tri).exterior.coords
                material.append(tuple(point(xy) for xy in list(ring)[:3]))
        cell = shapely.orient_polygons(cell)
        for ring in [cell.exterior, *cell.interiors]:
            for a, b in zip(ring.coords, list(ring.coords)[1:]):
                edges[tuple(sorted((a, b)))].append((point(a), point(b)))

    for sides in edges.values():
        a, b = sides[0]
        if len(sides) == 1:
            low_a, low_b = (*a[:2], base-3), (*b[:2], base-3)
        else:
            low_b, low_a = sides[1]
            if low_a[2] + low_b[2] > a[2] + b[2]:
                a, b, low_a, low_b = low_b, low_a, b, a
        if abs(a[2]-low_a[2]) > .01:
            walls.append((low_a, b, a))
        if abs(b[2]-low_b[2]) > .01:
            walls.append((low_a, low_b, b))

    return roofs, walls


def pack(roofs, walls, axes, origin, peak):
    # Weld within each material group. Roof and wall vertices stay separate
    # at eaves so the existing packed roof-material flag never interpolates.
    vertices, triangles = [], []
    for faces in (roofs, walls):
        coords, indices = np.unique(np.asarray(faces).reshape(-1, 3).round(5),
                                    axis=0, return_inverse=True)
        triangles.extend(indices.reshape(-1) + len(vertices))
        vertices.extend(coords)
        if faces is roofs:
            roof_count = len(vertices)
    vertices = np.array(vertices)
    vertices[:, :2] = vertices[:, :2] @ axes + origin
    # Tiny intersections at buttress corners can collapse at the tile codec's
    # 1/16 m precision. Drop the resulting zero-area faces before indexing.
    indices = np.asarray(triangles).reshape(-1, 3)
    packed = np.rint(vertices[indices] * 16).astype(np.int64)
    areas = np.cross(packed[:, 1] - packed[:, 0], packed[:, 2] - packed[:, 0])
    indices = indices[np.any(areas, axis=1)]
    return vertices, indices.ravel(), peak, roof_count
