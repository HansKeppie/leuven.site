"""Extract Leuven streets and exclusion points from the same regional PBF as street_props.py."""
import json
import sys
import osmium

source, tiles, dest = sys.argv[1:]
with open(tiles + '/meta.json') as file:
    meta = json.load(file)


def point(p):
    return [round((p.lon - meta['lon0']) * meta['mLon'], 2),
            round((meta['lat0'] - p.lat) * meta['mLat'], 2)]


roads, reserve, rails, water = [], [], [], []
# Keep the national node index on disk. Filter in C++ before entering Python.
stream = osmium.FileProcessor(source, osmium.osm.NODE | osmium.osm.WAY).with_locations('sparse_file_array')
stream = stream.with_filter(osmium.filter.KeyFilter('highway', 'entrance', 'railway', 'waterway', 'amenity', 'natural'))
for obj in stream:
    if obj.is_node():
        if not (4.67 < obj.location.lon < 4.73 and 50.86 < obj.location.lat < 50.90):
            continue
        t = obj.tags
        kind = t.get('highway') or t.get('entrance') or t.get('amenity') or t.get('natural')
        if kind in ('bus_stop', 'crossing', 'traffic_signals', 'tree', 'bench', 'waste_basket', 'bicycle_parking',
                    'restaurant', 'pub', 'cafe', 'fast_food') or 'entrance' in t:
            reserve.append([*point(obj.location), 'door' if 'entrance' in t else kind])
        continue
    if len(obj.nodes) < 2 or not obj.nodes[0].location.valid():
        continue
    a = obj.nodes[0].location
    if not (4.65 < a.lon < 4.75 and 50.84 < a.lat < 50.92):
        continue
    t = obj.tags
    if t.get('tunnel') == 'yes' or t.get('area') == 'yes':
        continue
    path = [point(n.location) for n in obj.nodes if n.location.valid()]
    if t.get('railway') == 'rail':
        rails.append(path)
    if t.get('waterway') == 'river' and 'Dijle' in t.get('name', ''):
        water.append(path)
    if t.get('highway') in ('primary', 'secondary', 'tertiary', 'residential', 'living_street',
                            'pedestrian', 'unclassified', 'cycleway', 'footway'):
        roads.append([obj.id, t.get('name', ''), t['highway'], t.get('oneway', ''), path])
with open(dest, 'w') as file:
    json.dump(dict(roads=roads, reserve=reserve, rails=rails, water=water), file, separators=(',', ':'))
