"""Open-air north atrium on Rector De Somerplein, in the city's metric frame.

The OSM survey fixes the curved upper rim, foot of the stairs, cycle ramp,
planters and retaining wall. Levels are DHMV II DTM profiles in metres TAW.
Individual risers and the height of the raised planting are interpretations.
"""
from collections import defaultdict
import json
from pathlib import Path

import numpy as np
import shapely
from shapely import LineString, Point, Polygon

# Source coordinates are x/east, z/south, in the same frame as the street view.
source = json.loads(Path(__file__).with_name('rector-atrium.json').read_text())
fan = Polygon(source['1395545657'])
top = LineString(source['1395545657'][14::-1])  # west to east
wall = LineString(source['174985132'])  # east to west on the street side
wall_at_ramp = list(wall.coords)[1:]  # the wall continues past the upper entrance
ramp = LineString(source['1395545652'])
planters = [Polygon(source[str(i)]) for i in (891216438, 891216439, 891216440, 891216441, 1395545666)]
rim = LineString([*top.coords, wall_at_ramp[0]])
core = Polygon([*rim.coords, *wall_at_ramp[1:]])
# Connect the surveyed top to the coarser terrain behind the rim. The fountain
# immediately west of these stairs remains on the original paving.
outer = rim.offset_curve(-3.0, join_style='mitre')
collar = Polygon([*rim.coords, *reversed(outer.coords)]).difference(core)
# The back of the wall stays at street level. Its cap is 24 cm wide.
parapet = wall.buffer(.12, cap_style='flat', join_style='mitre')
cut_z = shapely.set_precision(shapely.union_all([core, collar, parapet]), .0625)


def north(geometry):
    return shapely.transform(geometry, lambda xy: xy * [1, -1])


def blockers():
    """Solid wall and five planted troughs. Geometry is x/east, n/north."""
    return north(shapely.set_precision(shapely.union_all([parapet, *planters]), .0625))


def build(terrain):
    """Return the land cut, triangles grouped by material, and solid footprints.

    `terrain(x,n)` is the stock height sampler at the boundary. All returned
    vertices are (x,n,TAW) and all top faces have upward-facing winding.
    """
    # The upper lip is level along its eastern half and rises 25 cm to the west.
    def top_level(x):
        return np.interp(x, [123.986, 137.253, 146.796, 157.930, 192.261],
                         [28.45, 28.29, 28.25, 28.19, 28.22])

    ramp_x = [135.536, *(x for x, _ in reversed(ramp.coords)), wall_at_ramp[0][0]]

    def landing_level(x):
        # The cycle ramp climbs east from the actual -1 entrance. The public
        # outside surface stops at the wall instead of extending under the road.
        return np.interp(x, ramp_x,
                         [25.36, 25.13, 25.12, 25.64, 26.46, 28.22, 28.26])

    # The four mapped cross-sections fall 3.15, 3.11, 2.50 and 1.60 m. Use a
    # common riser around the fan, where the edge is cut by the sloping ramp.
    first, tread, rise = .87, .505, .165
    breaks = first + np.arange(22) * tread
    bands = [top.buffer(d, quad_segs=8, join_style='round') for d in breaks]
    lines = [cut_z.boundary, core.boundary, fan.boundary, collar.boundary, parapet.boundary]
    lines.extend(p.boundary for p in planters)
    lines.extend(b.boundary.intersection(fan) for b in bands)
    # The remaining area is smoothly graded. Small cells keep the rim seam
    # and exterior ramp faithful to the source even on curved sections.
    x0,z0,x1,z1 = cut_z.bounds
    for x in np.arange(np.floor(x0), x1, 2.):
        lines.append(LineString([(x,z0-1), (x,z1+1)]))
    for z in np.arange(np.floor(z0), z1, 2.):
        lines.append(LineString([(x0-1,z), (x1+1,z)]))
    noded = shapely.union_all(lines, grid_size=.0625)
    faces = defaultdict(list)
    edges = defaultdict(list)
    surface_cells = []

    def street(x,z):
        return float(terrain(x,-z))

    for cell in shapely.get_parts(shapely.polygonize(shapely.get_parts(noded))):
        probe = cell.representative_point()
        if not cut_z.covers(probe):
            continue
        surface_cells.append(cell)
        level = int(np.searchsorted(breaks, top.distance(probe), side='right'))
        material = 'footpath'
        if parapet.covers(probe):
            material = 'concourse'
            height = lambda x,z: street(x,z) + 1.
        elif any(p.covers(probe) for p in planters):
            material = 'grass'
            # The city's photograph shows raised bins stepping down in groups.
            tier = 3 * (level // 3)
            height = lambda x,z: max(top_level(x) - rise*tier, landing_level(x)) + .60
        elif fan.covers(probe):
            height = lambda x,z: max(top_level(x) - rise*level, landing_level(x))
        elif core.covers(probe):
            height = lambda x,z: landing_level(x)
        else:
            material = 'sidewalk'
            def height(x,z):
                p = Point(x,z)
                t = np.clip(rim.distance(p) / 3., 0, 1)
                return (1-t) * top_level(x) + t * street(x,z)
        def vertex(xz):
            x,z = xz
            return (x,-z,round(float(height(x,z))*16)/16)
        for tri in shapely.get_parts(shapely.constrained_delaunay_triangles(cell)):
            corners = list(shapely.orient_polygons(tri, exterior_cw=True).exterior.coords)[:3]
            faces[material].append([vertex(xz) for xz in corners])
        for ring in [shapely.orient_polygons(cell).exterior, *shapely.orient_polygons(cell).interiors]:
            for a,b in zip(ring.coords,list(ring.coords)[1:]):
                edges[tuple(sorted((a,b)))].append((vertex(a),vertex(b),material))

    for sides in edges.values():
        (a,b,material) = sides[0]
        other_material = None
        if len(sides) == 1:
            low_a=(*a[:2], round(street(a[0],-a[1])*16)/16)
            low_b=(*b[:2], round(street(b[0],-b[1])*16)/16)
        else:
            low_b,low_a,other_material = sides[1]
        # In z/south the ring traversal above has the owning surface on its
        # left. Emit the outward side of whichever face is higher.
        if a[2]+b[2] < low_a[2]+low_b[2]:
            a,b,low_a,low_b = low_b,low_a,b,a
            material = other_material
        # The grade pass gives the retaining-wall cladding, steel planter panels
        # and stone risers their own finish without changing the walking mesh.
        siding = 'concourse' if material == 'concourse' else 'pier' if material == 'grass' else 'deckside'
        if a[2] != low_a[2]:
            faces[siding].append([a,b,low_a])
        if b[2] != low_b[2]:
            faces[siding].append([b,low_b,low_a])
    # Intersections with the dense cell grid introduce packed boundary vertices.
    # Cut the base against those same vertices so there are no hairline gaps.
    footprint = north(shapely.union_all(surface_cells))
    return footprint, {kind: np.asarray(tris) for kind, tris in faces.items()}, blockers()
