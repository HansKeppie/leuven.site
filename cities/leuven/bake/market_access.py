"""Audit generated through routes against Leuven's regional OSM snapshot.

Run from the repo root with the world bake environment. Read-only unless
--write is supplied, in which case only the small test fixture is updated.
"""
import gzip
import json
from pathlib import Path
import sys
import osmium
from shapely import LineString, Polygon, union_all

city = Path(__file__).resolve().parents[1]
fixture = city / 'tests' / 'market-access.json'
meta = json.loads(Path('web/public/city/meta.json').read_text())
streets = json.loads(gzip.decompress((city / 'static/game/streets.json.gz').read_bytes()))
lines = [LineString(r[-1]) for r in streets]
names = ('Oude Markt', 'Diestsestraat')


def point(p):
    return [round((p.lon - meta['lon0']) * meta['mLon'], 2),
            round((meta['lat0'] - p.lat) * meta['mLat'], 2)]


# Use OSM node identity for adjacency. Two crossing lines may be on
# different levels. Include both roads and mapped pedestrian areas.
stream = osmium.FileProcessor(sys.argv[1], osmium.osm.NODE | osmium.osm.WAY)
stream = stream.with_locations('sparse_file_array').with_filter(osmium.filter.KeyFilter('highway'))
roads, nodes = [], set()
for way in stream:
    if way.is_node() or len(way.nodes) < 2 or not way.nodes[0].location.valid():
        continue
    x, z = point(way.nodes[0].location)
    if abs(x) > 5000 or abs(z) > 5000:
        continue
    ids = {n.ref for n in way.nodes}
    tags = {k: v for k, v in way.tags if k.split(':')[0] in (
        'name', 'highway', 'area', 'oneway', 'bicycle', 'foot', 'motor_vehicle',
        'motorcar', 'vehicle', 'access', 'psv', 'bus', 'taxi', 'service')}
    if tags.get('name') in names and abs(x) < 1100 and abs(z) < 400:
        nodes |= ids
    roads.append((way.id, tags, ids, [point(n.location) for n in way.nodes]))

# The bake merges ways, simplifies to 21 cm and drops short segments and
# area boundaries. Match actual overlap, not just touching endpoints.
selected = []
polygons = []
for wid, tags, ids, points in roads:
    name = tags.get('name', '')
    direct = bool(ids & nodes)
    # Include the return carriageways at the ring-road junction as well.
    if not direct and name not in ('Diestsevest', 'Tiensevest'):
        continue
    area = tags.get('area') == 'yes'
    if area and 'bicycle:conditional' in tags:
        polygons.append(Polygon(points))
    matches = []
    if not area:
        source = LineString(points)
        for i, (mode, _, street, _) in enumerate(streets):
            if street != name or not source.dwithin(lines[i], 0.32):
                continue
            common = lines[i].intersection(source.buffer(0.32)).length
            if common > 0.75 * source.length:
                matches.append(i)
    if not direct and not set(matches).intersection((3757, 3758, 3759, 3760)):
        continue
    assert len(matches) <= 1, (wid, matches)
    selected.append(dict(id=wid, direct=direct, tags=tags, route=next(iter(matches), None), points=points))

zones = union_all(polygons)
timed = [i for i, line in enumerate(lines) if line.intersection(zones).length > 1]
result = '{\n  "timed": ' + json.dumps(timed) + ',\n  "ways": [\n' + ',\n'.join(
    '    ' + json.dumps(row, ensure_ascii=False, separators=(',', ':')) for row in selected
) + '\n  ]\n}\n'
if '--write' in sys.argv:
    fixture.write_text(result)
elif fixture.read_text() != result:
    raise SystemExit('Access snapshot changed. Review before running --write.')
for direct in (True, False):
    group = [w for w in selected if w['direct'] == direct]
    print('Direct' if direct else 'Ring', len(group), 'ways,',
          sum(len(w['points']) - 1 for w in group), 'segments,',
          len(set(w['route'] for w in group) - {None}), 'generated routes.')
