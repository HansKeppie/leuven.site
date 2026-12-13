"""Fetch DHMV II samples aligned to the upstream metric grid. Source TIFFs are cached."""
import hashlib
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import rasterio
import requests

from geo import GX0, GN0, TILE, TX1, TY1, inv

root = Path(sys.argv[1]) / 'ras'
root.mkdir(parents=True, exist_ok=True)
endpoint = 'https://geo.api.vlaanderen.be/DHMV/wcs'


def fetch(task):
    name, coverage, bounds, step = task
    x0, n0, x1, n1 = bounds
    west, south = inv(x0, n0)
    east, north = inv(x1, n1)
    width, height = (x1 - x0) // step, (n1 - n0) // step
    params = dict(service='WCS', version='1.0.0', request='GetCoverage',
                  coverage=coverage, crs='EPSG:4326', format='GeoTIFF',
                  bbox=f'{west},{south},{east},{north}', width=width, height=height)
    url = requests.Request('GET', endpoint, params=params).prepare().url
    tif = root / (name + '.tif')
    try:
        if not tif.exists():
            r = requests.get(url, timeout=100)
            r.raise_for_status()
            if r.content[:2] not in (b'II', b'MM'):
                raise ValueError(r.text[:200])
            tmp = tif.with_suffix('.part')
            tmp.write_bytes(r.content)
            tmp.replace(tif)
        with rasterio.open(tif) as src:
            if src.shape != (height, width) or src.crs.to_epsg() != 4326:
                raise ValueError('unexpected raster dimensions or CRS')
            if not np.allclose(src.bounds, (west, south, east, north), atol=1e-7, rtol=0):
                raise ValueError('wrong extent')
            band = src.read(1, masked=True).filled(np.nan)
            if np.isfinite(band).mean() < .98 or not 5 < np.nanmedian(band) < 150:
                raise ValueError('insufficient coverage or unexpected heights')
        np.save(root / ('dtm10-overview' if name == 'dtm10' else name), band)
        return dict(url=url, file=tif.name, sha256=hashlib.sha256(tif.read_bytes()).hexdigest(),
                    retrieved=datetime.fromtimestamp(tif.stat().st_mtime, timezone.utc).date().isoformat())
    except (OSError, requests.RequestException, ValueError) as err:
        print(f'{name}: worldwide fallback ({err})', flush=True)
        return dict(url=url, error=str(err))


tasks = [
    ('dtm10', 'DHMVII_DTM_1m', (GX0, GN0, (TX1+1)*TILE, (TY1+1)*TILE), 10),
    ('centre-dsm', 'DHMVII_DSM_1m', (-800, -800, 800, 800), 1),
]
# Three areas appear in the reduced-resolution WCS terrain overview as
# steep-sided plateaus. The underlying 1 m DTM gives the surveyed street grade.
# Align these windows with the 10 m grid and average the native ground samples.
native_windows = [
    ('dtm-station', (750, -300, 1050, -50)),
    ('dtm-south-east', (450, -1100, 900, -690)),
    ('dtm-south', (-100, -800, 160, -630)),
]
tasks.extend((name, 'DHMVII_DTM_1m', bounds, 1) for name, bounds in native_windows)
with ThreadPoolExecutor(3) as pool:
    records = list(pool.map(fetch, tasks))
if 'error' not in records[0]:
    grid = np.load(root / 'dtm10-overview.npy')
    for (name, (x0, n0, x1, n1)), record in zip(native_windows, records[2:]):
        rows, cols = (n1 - n0) // 10, (x1 - x0) // 10
        row, col = ((TY1 + 1) * TILE - n1) // 10, (x0 - GX0) // 10
        window = grid[row:row+rows, col:col+cols]
        if 'error' in record:
            window[:] = np.nan  # Let the worldwide recipe fill the missing window.
        else:
            native = np.load(root / (name + '.npy'))
            window[:] = native.reshape(rows, 10, cols, 10).mean(axis=(1, 3))
    np.save(root / 'dtm10', grid)
    if np.isfinite(grid).all():
        np.save(root / 'dtm10f', grid)
(root / 'dhmv-sources.json').write_text(json.dumps(records, indent=2))
