"""Rebuild Vengerstraat gardens and the wooded margins of Loosbeek.

Run in .geo/venv-world after the Leuven city bake.
Bron: Grootschalig Referentie Bestand Vlaanderen, Digitaal Vlaanderen.
"""

import io
import itertools
import json
import math
import subprocess
from pathlib import Path

import duckdb
import numpy as np
import requests
import shapely as sh
from PIL import Image
from scipy.ndimage import maximum_filter
from shapely.affinity import affine_transform
from shapely.geometry import LineString, Point, Polygon, shape

root = Path(__file__).resolve().parents[3]
cache = root / ".geo/leuven/misc/loosbeek"
cache.mkdir(exist_ok=True, parents=True)
lat, lon, dy, dx = 50.8798, 4.7005, 111245.97, 70378.8696
x0, x1 = lon + 3910 / dx, lon + 4400 / dx
y0, y1 = lat - 2380 / dy, lat - 2090 / dy


def fetch(file, url):
    path = cache / file
    if not path.exists():
        r = requests.get(url, timeout=60)
        r.raise_for_status()
        path.write_bytes(r.content)
    return path.read_bytes()


def local(poly):
    return affine_transform(poly, [dx, 0, 0, -dy, -lon * dx, lat * dy])


def features(layer):
    url = (
        "https://geo.api.vlaanderen.be/GRB/wfs?service=WFS&version=2.0.0&request=GetFeature"
        f"&typeNames=GRB:{layer}&srsName=EPSG:4326&outputFormat=application/json"
        f"&count=5000&bbox={x0},{y0},{x1},{y1},CRS:84"
    )
    records = json.loads(fetch(layer + ".json", url))["features"]
    assert 0 < len(records) < 5000
    return [local(shape(f["geometry"])) for f in records]


def surface(layer):
    url = (
        f"https://geo.api.vlaanderen.be/el-{layer.lower()}/wcs?service=WCS&version=2.0.1"
        f"&request=GetCoverage&coverageId=EL.GridCoverage.{layer}"
        f"&subset=x({x0},{x1})&subset=y({y0},{y1})&format=image/tiff"
    )
    data = fetch(layer + ".tif", url)
    if data.startswith(b"--wcs"):
        data = data[data.index(b"II*") : data.rindex(b"--wcs")]
    im = Image.open(io.BytesIO(data))
    return np.asarray(im), im.tag[33550], im.tag[33922]


roads = sh.union_all(features("WBN"))
water = sh.union_all(features("WTZ"))
# Stay south of Vengerstraat, across the gardens as far as the two
# banks. Leave the existing woods and playing fields to the west alone.
bounds = Polygon(
    [
        (3930, 2120),
        (4045, 2162),
        (4115, 2180),
        (4200, 2185),
        (4353, 2180),
        (4374, 2211),
        (4343, 2268),
        (4396, 2298),
        (4396, 2365),
        (4345, 2365),
        (4300, 2379),
        (4090, 2379),
        (3980, 2302),
        (3960, 2240),
        (3930, 2207),
    ]
).difference(roads)
plots = [p.intersection(bounds) for p in features("ADP") if p.intersects(bounds)]
plots = sorted((p for p in plots if p.area > 12), key=lambda p: p.centroid.x)
# Trim edges to the buildings in the shipped geometry as well as today's GRB.
buildings = features("GBG")
parquet = root / ".geo/leuven/overture/building.parquet"
ov = sh.from_wkb([b for (b,) in duckdb.query(f"select wkb from '{parquet}'").fetchall()])
present = [local(g) for g in ov[sh.intersects(ov, sh.box(x0, y0, x1, y1))]]
houses = sh.union_all(buildings + present)
# Winter aerial. Side drives serving the longer plots are conspicuous
# breaks in the hedge lines. Leave the fields without paving or fences.
drives = [
    [(3936, 2124), (3928, 2144)],
    [(3952, 2131), (3946, 2148)],
    [(3962, 2135), (3953, 2155)],
    [(3977, 2142), (3971, 2158)],
    [(3994, 2148), (3987, 2168)],
    [(4011, 2154), (4008, 2180)],
    [(4037, 2163), (4033, 2188)],
    [(4055, 2168), (4042, 2238), (4057, 2241)],
    [(4076, 2174), (4068, 2201)],
    [(4092, 2178), (4086, 2208)],
    [(4113, 2182), (4111, 2197)],
    [(4119.5, 2183), (4118, 2200)],
    [(4154, 2185), (4152, 2206)],
    [(4168, 2185), (4168, 2204)],
    [(4183, 2185), (4186, 2216)],
    [(4191, 2185), (4192, 2230), (4198, 2234), (4210, 2234)],
    [(4209, 2185), (4210, 2209)],
    [(4225, 2185), (4226, 2205)],
    [(4241, 2185), (4244, 2228), (4236, 2230), (4238, 2257)],
    [(4256, 2184), (4259, 2203)],
    [(4270, 2183), (4272, 2206)],
    [(4285, 2183), (4287, 2200)],
    [(4299, 2183), (4300, 2212)],
    [(4327, 2182), (4329, 2213)],
    [(4345, 2182), (4346, 2209)],
    [(4370, 2234), (4356, 2230), (4343, 2238)],
    [(4334, 2314), (4324, 2311)],
    [(4338, 2297), (4325, 2293)],
]
paving = sh.union_all(
    [LineString(line).buffer(1.48, cap_style="flat", join_style="mitre") for line in drives]
    + [
        # Turning apron in front of the recessed U-shaped house.
        Polygon(
            [
                (4117.8, 2192),
                (4128.4, 2193.3),
                (4130.1, 2194.9),
                (4130.7, 2197.7),
                (4130.1, 2200.7),
                (4127.6, 2203.4),
                (4126.9, 2206),
                (4119.4, 2205.1),
                (4119.9, 2202.4),
                (4116.8, 2201),
            ]
        ),
        Polygon(
            [
                (4127.9, 2201.9),
                (4130, 2201.7),
                (4128.9, 2211.5),
                (4136.1, 2212.3),
                (4137, 2206.4),
                (4139.6, 2206.7),
                (4138.4, 2214.3),
                (4126.1, 2212.9),
            ]
        ),
    ]
).intersection(bounds)


def rings(polys):
    rings = []
    for poly in polys:
        for p in sh.get_parts(poly):
            if p.area < 3:
                continue
            ring = sh.set_precision(p.simplify(0.23), 0.1)
            for part in sh.get_parts(ring):
                if part.area >= 3:
                    rings.append([round(v, 1) for pt in part.exterior.coords[:-1] for v in pt])
    return rings


# Only divide the house plots. Do not follow cadastral lines through
# the orchard, the hay field or the stream.
garden = Polygon(
    [
        (3931, 2126),
        (4040, 2161),
        (4150, 2185),
        (4350, 2181),
        (4341, 2225),
        (4288, 2226),
        (4291, 2260),
        (4244, 2268),
        (4236, 2258),
        (4193, 2255),
        (4190, 2223),
        (4115, 2223),
        (4102, 2232),
        (4035, 2234),
        (4019, 2208),
        (4008, 2203),
        (4008, 2164),
        (3991, 2157),
        (3977, 2181),
        (3940, 2171),
    ]
)
edges = []
boundary = sh.union_all([p.boundary for p in plots]).intersection(garden)
omit = sh.union_all([roads.buffer(2.6), houses.buffer(0.61), paving.buffer(0.64), bounds.boundary.buffer(0.35)])
for line in sh.get_parts(sh.line_merge(boundary.difference(omit))):
    pts = line.simplify(0.32).coords
    for a, b in itertools.pairwise(pts):
        if math.dist(a, b) < 2.4:
            continue
        edges.append([int(a[0] * 9 + b[1] * 5) % 3, *[round(v, 1) for v in (*a, *b)]])

# Read existing trunks from each side of the tile seam before sampling
# local canopy peaks. The height grid uses degrees on both axes.
existing = json.loads(
    subprocess.check_output(
        [
            "node",
            "--import",
            "tsx",
            "--input-type=module",
            "-e",
            """
import {decodeTile} from './shared/tileCodec.ts';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
const trunks=[];
for (const tx of [3,4]){
  const buf=gunzipSync(readFileSync('web/public/city/t/'+tx+'_-3.bin.gz'));
  const {s:{t}}=decodeTile(Uint8Array.from(buf).buffer);
  for(let i=0;i<t.length;i+=4)trunks.push([tx*1000+500+t[i]/16,2500+t[i+2]/16]);
}
console.log(JSON.stringify(trunks));
""",
        ],
        cwd=root,
    )
)
dsm, scale, tie = surface("DSM")
dtm, _, _ = surface("DTM")
heights = dsm - dtm
canopy = (
    sh.union_all(plots)
    .buffer(-0.27)
    .difference(
        sh.union_all(
            [
                houses.buffer(2.5),
                paving.buffer(1),
                water.buffer(1.05),
                roads.buffer(2),
                sh.MultiPoint(existing).buffer(3.75),
                sh.box(4276, 2284, 4311, 2319),
            ]
        )
    )
)
sh.prepare(canopy)
peaks = np.argwhere((maximum_filter(heights, size=(3, 5)) == heights) & (heights > 3.1))
trees = []
for j, i in sorted(peaks, key=lambda ji: -heights[tuple(ji)]):
    x = round((tie[3] + (i + 0.5) * scale[0] - lon) * dx * 4) / 4
    z = round((lat - tie[4] + (j + 0.5) * scale[1]) * dy * 4) / 4
    if not canopy.contains(Point(x, z)):
        continue
    h = min(23, round(float(heights[j, i])))
    if any((u - x) ** 2 + (v - z) ** 2 < (3.4 + 0.12 * (h + k)) ** 2 for u, v, k in trees):
        continue
    trees.append([x, z, h])

layout = {"lawns": rings(plots), "paving": rings([paving]), "edges": edges, "trees": trees}
print({k: len(v) for k, v in layout.items()})
(root / "shared/loosbeek.json").write_text(
    json.dumps(layout, separators=(",", ":")).replace("],[", "],\n[") + "\n"
)
