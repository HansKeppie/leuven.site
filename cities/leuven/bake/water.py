"""Fetch the authoritative GRB water polygons and retain OSM outside their coverage."""
import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
import pickle
import sys
import requests
import shapely
from shapely.geometry import shape, box
from geo import E, N, S, W, X0, N0, X1, N1, to_local

root = Path(sys.argv[1])
cache = root / 'misc/grb-water.json'
params = dict(service='WFS', version='2.0.0', request='GetFeature', typeNames='GRB:WTZ',
              outputFormat='application/json', srsName='EPSG:4326',
              bbox=f'{W},{S},{E},{N},CRS:84', count=10000)
endpoint = 'https://geo.api.vlaanderen.be/GRB/wfs'
try:
    if not cache.is_file():
        r = requests.get(endpoint, params=params, timeout=90)
        r.raise_for_status()
        contents = r.json()
        from xml.etree import ElementTree
        hits = requests.get(endpoint, params={**params, 'resultType':'hits', 'outputFormat':'application/gml+xml; version=3.2'}, timeout=30)
        hits.raise_for_status()
        count = int(ElementTree.fromstring(hits.content).attrib['numberMatched'])
        if count != len(contents['features']) or count == 0:
            raise ValueError('incomplete WFS response')
        cache.write_bytes(r.content)
    data = json.loads(cache.read_bytes())
    bounds = box(X0, N0, X1, N1)
    # Dissolve adjoining survey sections; their shared boundaries are not banks.
    bank = shapely.union_all([bounds.intersection(to_local(shape(f['geometry'])).buffer(0))
                              for f in data['features']])
    polys = [p for p in shapely.get_parts(bank) if p.geom_type == 'Polygon' and p.area > 20]
    target = root / 'osm/grb-water.pkl'
    with target.open('wb') as out:
        pickle.dump(polys, out, protocol=5)
    record = dict(url=requests.Request('GET',endpoint,params=params).prepare().url,
                  features=len(data['features']),sha256=hashlib.sha256(cache.read_bytes()).hexdigest(),
                  retrieved=datetime.fromtimestamp(cache.stat().st_mtime, timezone.utc).date().isoformat())
    (root / 'misc/grb-source.json').write_text(json.dumps(record, indent=2))
    print(f"GRB water: {len(polys)} polygons", flush=True)
except (requests.RequestException, ValueError, OSError, KeyError) as err:
    print(f'GRB water unavailable, keeping OpenStreetMap: {err}', flush=True)
