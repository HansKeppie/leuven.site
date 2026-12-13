"""Complete Leuven's pedestrian surfaces from its OSM extract."""
from pathlib import Path
import pickle
import sys
import shapely
from shapely.geometry import Polygon

path = Path(sys.argv[1])
with path.open('rb') as src:
    layers = pickle.load(src)
for market in ('Oude Markt', 'Monseigneur Ladeuzeplein'):
    if any(name == market and kind == 'plaza' for _,kind,name,_ in layers['area']):
        continue
    candidates = [Polygon(g) for g,_,_,_,_,_,name,*rest in layers['road']
                  if name == market and g.is_ring]
    if candidates:
        square = max(candidates, key=shapely.area)
        if square.is_valid and square.area > 1000:
            layers['area'].append((square, 'plaza', market, ''))
for poly, kind, name, _ in layers['area']:
    if kind == 'plaza' and name in ('Grote Markt', 'Oude Markt') and not any(p[3] == name for p in layers['place']):
        point = poly.representative_point()
        layers['place'].append((point.x, point.y, 'square', name, ''))
tmp = path.with_suffix('.tmp')
with tmp.open('wb') as out:
    pickle.dump(layers, out, protocol=5)
tmp.replace(path)
