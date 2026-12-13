"""Locate named high-street shop windows against the actual exported building outlines.
Run from the root with the same OSM and Overture inputs as the Leuven city bake.
"""

import json
import gzip
import math
from pathlib import Path
import sys
import duckdb
import osmium
import shapely as shp
from collections import defaultdict

root = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(root / "tools/bake"))
from geo import fwd, to_local, read_buildings

output = Path(__file__).resolve().parents[1] / "static/game"
inputs = root / ".geo/leuven"
shops = []


def check(t, lon, lat):
    kind = t.get("shop") or t.get("amenity")
    if not kind or kind in ("vacant", "no", "yes", "closed", "empty", "disused"):
        return
    if not t.get("shop") and kind not in (
        "restaurant",
        "pub",
        "cafe",
        "fast_food",
        "bank",
        "ice_cream",
        "pharmacy",
        "bar",
        "nightclub",
        "cinema",
        "theatre",
        "arts_centre",
        "food_court",
    ):
        return
    if t.get("level", "0") not in ("0", "0;1", "ground") or t.get("access") == "private":
        return
    x, y = fwd(lon, lat)
    if abs(x) > 4995 or abs(y) > 4995:
        return
    shops.append((float(x), float(-y), t.get("name"), kind, t.get("addr:street")))


class Names(osmium.SimpleHandler):
    def node(self, n):
        if "addr:street" in n.tags and "name" in n.tags:
            check(n.tags, n.location.lon, n.location.lat)

    def way(self, w):
        if "addr:street" not in w.tags or "name" not in w.tags or not w.is_closed():
            return
        vertices = list(w.nodes)[:-1]
        if vertices and all(n.location.valid() for n in vertices):
            check(
                w.tags,
                sum(n.lon for n in vertices) / len(vertices),
                sum(n.lat for n in vertices) / len(vertices),
            )


if __name__ == "__main__":
    Names().apply_file(str(inputs / "osm/region.osm.pbf"), locations=True)

# Find the wall that faces the named street at each address. Leave the existing
# individual reconstructions on the market squares and Mechelsestraat alone.
ways = defaultdict(list)
for _, _, name, vertices in json.loads(gzip.decompress((output / "streets.json.gz").read_bytes())):
    if name:
        ways[name].append(shp.LineString(vertices))
streets = {name: shp.MultiLineString(lines) for name, lines in ways.items()}
blocks = read_buildings(duckdb.connect(), inputs / "overture/building.parquet", "wkb")
stock = to_local(shp.from_wkb([bytes(w) for (w,) in blocks]))
stock = shp.transform(stock, lambda c: c * [1, -1])
index = shp.STRtree(stock)
details = json.loads((output / "street-details.json").read_text())
dedicated = [(s["x"], s["z"]) for s in details["centralStorefronts"]]


def storefront(x, z, name, kind, street):
    if street not in streets or street in ("Mechelsestraat", "Oude Markt", "Grote Markt", "Parijsstraat"):
        return
    p = shp.Point(x, z)
    road = streets[street]
    goal = road.interpolate(road.project(p))
    if goal.distance(p) > 31:
        return
    ray = shp.LineString([p, goal])
    best = None
    for i in index.query(p.buffer(6)):
        building = stock[i]
        for piece in shp.get_parts(building):
            edge = piece.exterior.simplify(0.115)
            for a, b in zip(edge.coords, list(edge.coords)[1:]):
                wall = shp.LineString([a, b])
                if wall.length < 2.8 or wall.distance(ray) > 2 or wall.distance(goal) > 18:
                    continue
                u, v = (b[0] - a[0]) / wall.length, (b[1] - a[1]) / wall.length
                dx, dz = -v, u
                at = wall.project(goal)
                hit = wall.interpolate(at)
                if (goal.x - hit.x) * dx + (goal.y - hit.y) * dz < 0:
                    dx, dz = -dx, -dz
                if piece.contains(shp.Point(hit.x + 0.2 * dx, hit.y + 0.2 * dz)):
                    continue
                width = min(wall.length - 0.15, 8.8)
                centre = wall.interpolate(max(width / 2 + 0.06, min(wall.length - 0.06 - width / 2, at)))
                score = (
                    wall.distance(ray) * 4
                    + wall.distance(p) * 0.37
                    + hit.distance(goal)
                    + centre.distance(hit) * 0.2
                )
                if best is None or score < best[0]:
                    best = (score, centre.x, centre.y, math.atan2(dx, dz), width)
    if not best:
        return
    score, x, z, rotation, w = best
    if min(math.hypot(x - a, z - b) for a, b in dedicated) < 5:
        return
    return score, [name, street, kind, round(x, 2), round(z, 2), round(rotation, 4), round(w, 2)]


fronts = []
for score, shop in sorted(s for args in shops if (s := storefront(*args))):
    name, street, kind, x, z, angle, w = shop
    if any(math.hypot(x - a, z - b) < (w + span) * 0.47 for _, _, _, a, b, _, span in fronts):
        continue
    fronts.append(shop)
print(len(fronts), "shop windows on", len(set(s[1] for s in fronts)), "streets")
(output / "windows.json").write_text(
    json.dumps(sorted(fronts), ensure_ascii=False, separators=(",", ":")) + "\n"
)
