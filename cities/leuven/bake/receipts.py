"""Write the versions of inputs used in the tile archive beside its licence."""
from datetime import datetime, timezone
from hashlib import file_digest
from pathlib import Path
import json
import sys
import zipfile

cache, output = map(Path, sys.argv[1:])
city = Path(__file__).resolve().parents[1]
config = json.loads((city / 'bake.json').read_text())
records = []
for path, url in [('osm/region.osm.pbf', config['osm']),
                  *[(f'misc/gtfs_{i}.zip', url) for i, url in enumerate(config['gtfs'])],
                  *[(f'overture/{kind}.parquet', 'https://overturemaps-us-west-2.s3.amazonaws.com/')
                    for kind in ('building','water')]]:
    f = cache / path
    if not f.is_file():
        continue
    with f.open('rb') as src:
        sha = file_digest(src, 'sha256').hexdigest()
    item = {'file':path,'source':url,'sha256':sha,
            'cached':datetime.fromtimestamp(f.stat().st_mtime, timezone.utc).date().isoformat()}
    if f.suffix == '.zip':
        with zipfile.ZipFile(f) as z:
            if 'feed_info.txt' in z.namelist():
                item['feedInfo'] = z.read('feed_info.txt').decode('utf-8-sig').strip()
    records.append(item)
for path in ('ras/dhmv-sources.json','misc/grb-source.json'):
    src = cache / path
    if src.is_file():
        receipt = json.loads(src.read_text())
        records.extend(receipt if isinstance(receipt,list) else [receipt])
records.append(json.loads((city / 'bake/building-exclusions.json').read_text()))
(output / 'sources.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
