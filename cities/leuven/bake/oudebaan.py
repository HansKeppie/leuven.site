"""Garden plots on the south side of Oudebaan in Korbeek-Lo.

Run .geo/venv-world/bin/python cities/leuven/bake/oudebaan.py after the city bake.
Bron: Grootschalig Referentie Bestand Vlaanderen, Digitaal Vlaanderen.
"""
import gzip
import hashlib
import json
import math
from pathlib import Path

import duckdb
import requests
import shapely as sh
from shapely.affinity import affine_transform
from shapely.geometry import LineString, Polygon, shape

root = Path(__file__).resolve().parents[3]
cache = root / ".geo/leuven/misc/oudebaan"
cache.mkdir(exist_ok=True, parents=True)
lat, lon, dy, dx = 50.8798, 4.7005, 111245.97, 70378.8696
bbox = f"{lon+3830/dx},{lat-2210/dy},{lon+4470/dx},{lat-1850/dy},CRS:84"
sources = {}


def local(poly):
    return affine_transform(poly, [dx, 0, 0, -dy, -lon * dx, lat * dy])


def features(layer):
    path = cache / f"{layer}.json"
    url = ("https://geo.api.vlaanderen.be/GRB/wfs?service=WFS&version=2.0.0&request=GetFeature"
           f"&typeNames=GRB:{layer}&srsName=EPSG:4326&outputFormat=application/json&count=5000&bbox={bbox}")
    if not path.exists():
        response = requests.get(url, timeout=60)
        response.raise_for_status()
        path.write_bytes(response.content)
    data = path.read_bytes()
    records = json.loads(data)["features"]
    assert 0 < len(records) < 5000
    sources[layer] = {"url": url, "features": len(records), "sha256": hashlib.sha256(data).hexdigest()}
    return [local(shape(f["geometry"])) for f in records]


streets = json.loads(gzip.decompress((root / "cities/leuven/static/game/streets.json.gz").read_bytes()))
north = next(p for _, _, n, p in streets if n == "Oudebaan" and p[0][0] > 4300)
south = next(p for _, _, n, p in streets if n == "Vengerstraat" and p[0][0] > 3800)
block = Polygon(north[:9] + south[1:-1]).buffer(-5)
plots = sorted((p for p in features("ADP") if block.contains(p.representative_point())), key=lambda p: p.centroid.x)
houses = [p for p in features("GBG") if block.contains(p.representative_point())]
roads = sh.union_all(features("WBN"))
# Overture already supplies most of the outbuildings. Allow for slight
# disagreement between surveys and leave a path beside every new shed.
parquet = root / ".geo/leuven/overture/building.parquet"
ov = sh.from_wkb([b for b, in duckdb.query(f"select wkb from '{parquet}'").fetchall()])
present = sh.union_all([local(g) for g in ov[sh.intersects(ov, sh.box(4.755, 50.859, 4.763, 50.862))]])
sheds = []
for p in houses:
    if p.area < 5 or p.distance(present) <= 0.4 or p.distance(roads) < 1:
        continue
    rect = p.minimum_rotated_rectangle
    a, b, c = rect.exterior.coords[:3]
    if math.dist(a, b) > math.dist(b, c):
        a, b, c = b, c, a
    x, z = rect.centroid.coords[0]
    width = math.dist(a, b)
    sheds.append([round(x, 2), round(z, 2), round(width, 2), round(rect.area / width, 2),
                  round(math.atan2(b[1] - a[1], b[0] - a[0]), 5)])

# The gaps visible between numbers 25 and 27 and east towards Bierbeekstraat
# are uninterrupted grass. Do not turn the survey subdivisions into fences.
clear = sh.union_all([Polygon([(4246, 2016), (4293, 2016), (4296, 2088), (4250, 2090)]),
                      Polygon([(4226, 2090), (4275, 2088), (4283, 2148), (4227, 2138)])])
lawns = []
for p in plots:
    for piece in sh.get_parts(p.difference(roads)):
        if piece.area < 8:
            continue
        coords = piece.simplify(0.18).exterior.coords[:-1]
        lawns.append([round(v, 1) for pt in coords for v in pt])

# Entries, patios and shared drives traced from the 2025 winter view. Keep
# the long flag-lot drives joined to the road even where a boundary bends.
drives = [
    [(3940,2085),(3947,2100)], [(3950,2080),(3959,2098)],
    [(3979,2063),(3983,2092)], [(4009,2046),(4011,2095),(4020,2095)],
    [(4043,2036),(4048,2081),(4059,2081)], [(4057,2034),(4058,2086),(4067,2086)],
    [(4080,2166),(4079,2120),(4091,2120)], [(4104,2174),(4103,2100),(4095,2100)],
    [(4111,2174),(4119,2154)], [(4142,2177),(4141,2133)],
    [(4159,2178),(4156,2103),(4167,2103)], [(4189,2024),(4191,2100)],
    [(4191,2178),(4190,2130)], [(4218,2177),(4214,2144)], [(4226,2178),(4225,2145)],
    [(4232,2177),(4230,2151)], [(4250,2177),(4249,2153)], [(4275,2177),(4272,2135)],
    [(4295,2176),(4293,2150)], [(4322,2176),(4321,2155)],
    [(4246,2022),(4246,2033)],
    [(4294,2015),(4296,2045),(4318,2045)], [(4318,2013),(4321,2039)],
    [(4359,2045),(4336,2046)], [(4359,2060),(4337,2060)], [(4364,2114),(4340,2116)],
    [(4367,2142),(4348,2144)], [(4370,2155),(4351,2156)],
]
access = [LineString(points).buffer(1.47, cap_style="flat", join_style="mitre") for points in drives]
access += [sh.box(*bounds) for bounds in [
    (4079,2098,4102,2135), (4080,2157,4103,2170), (4194,2101,4216,2117),
    (4303,2029,4330,2044), (4325,2162,4346,2175), (4347,2072,4358,2083),
    (3984,2073,4009,2080), (4015,2103,4035,2110), (4059,2113,4076,2119),
    (4107,2050,4118,2056), (4133,2049,4142,2054), (4155,2045,4170,2053),
    (4195,2045,4206,2051), (4211,2046,4221,2050), (4229,2044,4244,2050),
]]
paving = []
for p in sh.get_parts(sh.union_all(access).difference(roads)):
    if p.area > 3:
        paving.append([round(v, 1) for pt in p.simplify(0.1).exterior.coords[:-1] for v in pt])

# Cut hedges back from buildings, driveways, and the pavement. Neighbouring
# plots share a single row. The open site has a low panel fence on the west.
lines = sh.union_all([p.exterior for p in plots])
omit = sh.union_all([roads.buffer(3.2), sh.union_all(houses).buffer(0.5), present.buffer(0.5),
                     sh.union_all(access).buffer(0.48), clear.buffer(-0.9)])
edges = []
for line in sh.get_parts(sh.line_merge(lines.difference(omit))):
    pts = line.simplify(0.3).coords
    for a, b in zip(pts, pts[1:]):
        if math.dist(a, b) < 2:
            continue
        x, z = (a[0]+b[0])/2, (a[1]+b[1])/2
        # The strip opposite number 24 is a continuous parking apron.
        if 4232 < x < 4246 and 2023 < z < 2032:
            continue
        if 4246 < x < 4251 and z < 2032:
            continue
        if 4246 < x < 4251 and 2020 < z < 2090:
            material = 2
        elif 4251 < x < 4290 and 2020 < z < 2084:
            continue
        else:
            material = int(x * 13 + z * 7) % 4
        edges.append([material, *[round(v, 1) for v in (*a, *b)]])

# The baked house here extends east of the survey line. Return the low
# panels against its exposed gable and leave the front door unobstructed.
edges.extend([[2,4252.9,2022.7,4253.47,2031.7], [2,4253.47,2031.7,4253.75,2040.3],
              [2,4253.75,2040.3,4247.5,2040.3]])
layout = {"lawns": lawns, "paving": paving, "edges": edges, "sheds": sorted(sheds)}
print({k:len(v) for k,v in layout.items()})
(root / "shared/oudebaan.json").write_text(json.dumps(layout, separators=(",", ":")).replace("],[", "],\n[") + "\n")
Path(__file__).with_name("oudebaan-sources.json").write_text(json.dumps(sources, indent=2) + "\n")
