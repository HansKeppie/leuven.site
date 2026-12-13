"""Place original café models at tagged venues along the edge of the Oude Markt."""
import base64
import json
import math
import sys
from pathlib import Path

import osmium
from shapely.geometry import Point, Polygon

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / 'tools' / 'bake'))
from geo import fwd, inv


def bake(source, city, fronts, output):
    labels = json.loads((city / 'street-names.json').read_text())
    square = Polygon(next(r for name, r in labels['squares'] if name == 'Oude Markt'))
    xmin, zmin, xmax, zmax = square.bounds
    west, south = inv(xmin - 16, -zmax - 16)
    east, north = inv(xmax + 16, -zmin + 16)
    venues, baskets, fixtures = {}, [], []
    nodes = osmium.FileProcessor(str(source), osmium.osm.NODE).with_filter(
        osmium.filter.KeyFilter('amenity', 'outdoor_seating', 'natural', 'highway', 'barrier')
    )
    for n in nodes:
        if not (west < n.location.lon < east and south < n.location.lat < north):
            continue
        x, northing = fwd(n.location.lon, n.location.lat)
        point = Point(float(x), float(-northing))
        tags = n.tags
        amenity = tags.get('amenity')
        if amenity in ('pub', 'cafe', 'bar', 'restaurant'):
            venues[n.id] = tags.get('outdoor_seating', 'unknown')
        if (tags.get('natural') == 'tree' or tags.get('highway') == 'street_lamp'
                or amenity in ('bench', 'waste_basket', 'bicycle_parking') or 'barrier' in tags):
            fixtures.append(point)
        if amenity == 'waste_basket' and square.contains(point):
            baskets.append([round(point.x, 3), round(point.y, 3), n.id])

    grid = json.loads((city / 'game-nav.json').read_text())
    bits = base64.b64decode(grid['bits'])

    def walkable(x, z):
        col = math.floor((x - grid['x0']) / grid['step'])
        row = math.floor((z - grid['z0']) / grid['step'])
        if not (0 <= col < grid['width'] and 0 <= row < grid['height']):
            return False
        i = row * grid['width'] + col
        return bool(bits[i // 8] & (1 << (i % 8)))

    tables, occupied = [], []
    rows = sorted(json.loads(fronts.read_text()), key=lambda f: venues.get(f[5]) != 'yes')
    for ax, az, bx, bz, _, venue, *_ in rows:
        status = venues.get(venue)
        if status not in ('yes', 'unknown'):
            continue
        length = math.hypot(bx - ax, bz - az)
        dx, dz = (bx - ax) / length, (bz - az) / length
        # The same seeded shopfront door stays clear across the whole strip.
        seed = (venue * 2654435761) & 0xFFFFFFFF
        door_side = -1 if seed & 1 else 1
        door = door_side * (length / 2 - .89)
        for along in [door_side * (-length / 2 + 1.45), 0, door_side * (length / 2 - 1.45)]:
            if abs(along - door) < 1.85:
                continue
            for depth in (3.45, 4.15, 2.9):
                x = (ax + bx) / 2 + dx * along - dz * depth
                z = (az + bz) / 2 + dz * along + dx * depth
                center = Point(x, z)
                # Preserve the open centre and a continuous strip at the walls.
                # All chairs, feet and the full canopy fit inside this envelope.
                radius = 1.59
                if not square.contains(center) or not radius < square.boundary.distance(center) < 5.25:
                    continue
                if any(center.distance(p) < 2.65 for p in fixtures):
                    continue
                spacing = 3.25 if status == 'yes' else 12.5
                if any(center.distance(p) < spacing for p in occupied):
                    continue
                if not all(walkable(x + radius * u, z + radius * v)
                           for u, v in [(0, 0), (1, 0), (-1, 0), (0, 1), (0, -1),
                                        (.707, .707), (-.707, .707), (.707, -.707), (-.707, -.707)]):
                    continue
                occupied.append(center)
                tables.append([round(x, 3), round(z, 3), round(math.atan2(dz, dx), 5), venue, int(status == 'yes')])
                break
    output.write_text(json.dumps({'tables': tables, 'baskets': baskets}, separators=(',', ':')) + '\n')
    print(f'{len(tables)} terrace tables, {sum(t[4] for t in tables)} at tagged outdoor venues, '
          f'{len(baskets)} mapped waste baskets')


if __name__ == '__main__':
    bake(*(Path(p) for p in sys.argv[1:]))
