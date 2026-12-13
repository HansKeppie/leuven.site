"""Names of the pedestrian squares and streets inside and beside Leuven's ring."""
import json
import pickle
import sys
from pathlib import Path

import shapely
from shapely.geometry import box

layers, output = map(Path, sys.argv[1:])
with layers.open('rb') as source:
    data = pickle.load(source)
bounds = box(-1800, -1800, 1800, 1800)
points, squares = [], []
for geometry, road_class, _, _, tunnel, _, name, *_ in data['road']:
    if tunnel or not name or road_class < 2 or not bounds.intersects(geometry):
        continue
    line = geometry.intersection(bounds)
    if line.is_empty or line.length < 1:
        continue
    count = max(1, round(line.length / 15))
    for index in range(count):
        p = line.interpolate((index + .5) / count, normalized=True)
        points.append([round(p.x), round(-p.y), name])
for geometry, kind, name, *_ in data['area']:
    if name and kind == 'plaza' and bounds.intersects(geometry):
        for polygon in shapely.get_parts(geometry.simplify(.35)):
            if polygon.geom_type == 'Polygon':
                squares.append([name, [[round(x, 1), round(-n, 1)] for x, n in polygon.exterior.coords]])
output.write_text(json.dumps({'points':points,'squares':squares},separators=(',', ':'),ensure_ascii=False))
