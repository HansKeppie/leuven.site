"""Public road, bike and pedestrian centre lines in local metres for free roam."""

import gzip
import json
from pathlib import Path
import pickle
import sys
import shapely
from collections import defaultdict

with open(sys.argv[1], "rb") as f:
    osm = pickle.load(f)
groups = defaultdict(list)
for g, _, link, bridge, tunnel, layer, name, lanes, one, access, ref, pavement, kind, *_ in osm["road"]:
    if tunnel or link or access in ("driveway", "parking_aisle", "private"):
        continue
    if kind in ("residential", "tertiary", "secondary", "primary", "unclassified"):
        mode = "road"
    elif kind in ("pedestrian", "living_street", "cycleway"):
        mode = "cycle" if kind == "cycleway" else "plaza"
    elif kind in ("footway", "path"):
        mode = "path"
    else:
        continue
    if one == "-1":
        g = g.reverse()
    direction = mode == "road" and one in ("-1", "1", "yes", "true")
    if name == "Bondgenotenlaan":
        # The avenue is also used by scheduled buses in both directions.
        direction = False
    groups[name, mode, direction].append(g)
paths = []
for (name, mode, oneway), ways in groups.items():
    for g in shapely.get_parts(shapely.line_merge(shapely.MultiLineString(ways), directed=oneway)):
        if g.length < (28 if mode in ("path", "plaza") else 55):
            continue
        coords = [[round(x, 2), round(-y, 2)] for x, y in g.simplify(0.21).coords]
        paths.append([mode, int(oneway), name, coords])
output = Path(__file__).resolve().parents[1] / "static/game/streets.json.gz"
output.write_bytes(
    gzip.compress(json.dumps(paths, ensure_ascii=False, separators=(",", ":")).encode(), mtime=0)
)
print(len(paths), output.stat().st_size)
