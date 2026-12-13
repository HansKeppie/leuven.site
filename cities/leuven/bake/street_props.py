"""Street-level fixtures at OpenStreetMap lamp, bicycle parking and barrier nodes."""
import json
import math
import sys
from pathlib import Path

import duckdb
import osmium
import shapely
from shapely import Point, STRtree

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / 'tools' / 'bake'))
from geo import E, N, S, W, fwd, read_buildings, to_local

source, output = map(Path, sys.argv[1:3])
# Fit wall hardware to the same footprint the player sees, including reviewed
# exclusions. A stand-alone OSM-only bake retains the freestanding fixtures.
parquet = source.resolve().parents[1] / 'overture' / 'building.parquet'
walls = None
if parquet.is_file():
    with duckdb.connect() as con:
        shapes = shapely.from_wkb([bytes(row[0]) for row in read_buildings(con, parquet, 'wkb')])
    buildings = list(shapely.get_parts(shapely.orient_polygons(to_local(shapes))))
    walls = STRtree(buildings)


def mount(point):
    if walls is None:
        return None
    # A mapped node on the perimeter is a wall mounting. A curbside point
    # even half a metre away remains an independent pole or bicycle.
    for i in walls.query(point, predicate='dwithin', distance=.08):
        building = buildings[i]
        for ring in [building.exterior, *building.interiors]:
            at = ring.project(point)
            seat = ring.interpolate(at)
            if point.distance(seat) > .08:
                continue
            a = ring.interpolate((at - .11) % ring.length)
            b = ring.interpolate((at + .11) % ring.length)
            # Oriented rings keep masonry on the left, including on courtyards.
            angle = math.atan2(a.x - b.x, b.y - a.y)
            dx, dn = math.cos(angle), math.sin(angle)
            if not len(walls.query(Point(seat.x + .55 * dx, seat.y + .55 * dn), predicate='within')):
                return seat, angle
    return None


venues = []
props = []
nodes = osmium.FileProcessor(str(source), osmium.osm.NODE)
nodes = nodes.with_filter(osmium.filter.KeyFilter('amenity', 'barrier', 'highway'))
for node in nodes:
    lon, lat = node.location.lon, node.location.lat
    if not W < lon < E or not S < lat < N:
        continue
    tags = node.tags
    amenity = tags.get('amenity')
    if amenity in ('pub', 'bar', 'cafe', 'restaurant', 'fast_food'):
        x, north = fwd(lon, lat)
        if abs(x) < 280 and -360 < north < 140:
            venues.append([round(float(x), 2), round(float(-north), 2), amenity, node.id])
    if amenity == 'bicycle_parking':
        levels = tags.get('level', '').split(';')
        # A marker for an indoor or below-ground facility is not an outdoor rack.
        if (tags.get('bicycle_parking') == 'building' or tags.get('location') == 'underground'
                or all(level.startswith('-') for level in levels)):
            continue
        kind = 'bike'
    elif tags.get('highway') == 'street_lamp':
        kind = 'lamp'
    elif tags.get('barrier') in ('cycle_barrier', 'lift_gate', 'swing_gate'):
        kind = 'barrier'
    else:
        continue
    x, north = fwd(lon, lat)
    angle = node.id % 360
    attached = mount(Point(x, north)) if kind == 'lamp' or (
        kind == 'bike' and tags.get('bicycle_parking') in ('anchors', 'wall_loops')) else None
    if attached is not None:
        seat, bearing = attached
        if kind == 'lamp':
            kind = 'wall-lamp'
            x, north = seat.x, seat.y
            angle = round(math.degrees(bearing), 2)
        else:
            # Keep handlebars clear and put both tyres alongside the wall.
            x, north = seat.x + .29 * math.cos(bearing), seat.y + .29 * math.sin(bearing)
            angle = round(math.degrees(bearing) + 90, 2)
    props.append([kind, round(float(x), 2), round(float(-north), 2), angle])

output.write_text(json.dumps(props, separators=(',', ':')))
print(f'{len(props)} OSM street fixtures in {output}')

if len(sys.argv) > 3:
    Path(sys.argv[3]).write_text(json.dumps(venues, separators=(',', ':')))
