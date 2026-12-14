"""Measure the local railway from Leuven to Heverlee on OpenStreetMap ways."""

import json
import sys
import math
from pathlib import Path
import osmium


def point(p):
    return [round((p.lon - 4.7005) * 70378.8696, 2), round((50.8798 - p.lat) * 111245.9716, 2)]


def read(file):
    rows = []
    data = osmium.FileProcessor(file, osmium.osm.NODE | osmium.osm.WAY).with_locations("sparse_file_array")
    data = data.with_filter(osmium.filter.KeyFilter("railway", "public_transport", "building"))
    for w in data:
        if w.is_node() or len(w.nodes) < 2 or not w.nodes[0].location.valid():
            continue
        p = w.nodes[0].location
        if not (4.686 < p.lon < 4.724 and 50.855 < p.lat < 50.885):
            continue
        row = [point(n.location) for n in w.nodes if n.location.valid()]
        x, z = row[0]
        if w.tags.get("railway") or (1000 < x < 1200 and -400 < z < 0) or (-620 < x < -250 and 1780 < z < 2100):
            rows.append([w.id, dict(w.tags), row])
    return rows


cache = Path(sys.argv[2])
if not cache.exists():
    cache.write_text(json.dumps(read(sys.argv[1])))
rows = json.loads(cache.read_text())

ways = {i: r for i, _, r in rows}

# A game turnout joins the station platform and the southern branch. Beyond
# the throat follow the mapped alignment of line 139, changing to the
# south track in the long straight approaching Heverlee. Keep scenery
# beyond both stations so the tracks continue out of sight.
points = [
    *ways[3341765][::-1],
    [1097.23, -128.59],
    [1102.57, -106.98],
    [1106.67, -86.0],
    [1109.84, -59.17],
    [1113.66, -18.68],
]
for ref in [
    -1483767521,
    -370337132,
    -291585019,
    -15216360,
    -742731281,
    -4416210,
    -9865863,
    -9865598,
    -48247563,
    98444030,
    317846813,
    317846811,
    554016130,
    607899564,
]:
    way = ways[abs(ref)][:: (1 if ref > 0 else -1)]
    if ref == -1483767521:
        way = way[1:]
    if ref == -48247563:
        way = way[:-2]
    if ref == 98444030:
        way = way[-2:]
    for p in way:
        if math.dist(p, points[-1]) > 0.64:
            points.append(p)
print(len(points), round(sum(math.dist(p, q) for p, q in zip(points, points[1:]))))
Path("shared/spoorlijn.json").write_text("[\n  " + ",\n  ".join(json.dumps(p) for p in points) + "\n]\n")
