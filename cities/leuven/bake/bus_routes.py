"""Trim frequent De Lijn shapes and their actual calls to the Leuven game map."""

from collections import Counter, defaultdict
from pathlib import Path
import csv
import io
import json
import sys
import zipfile

from shapely.geometry import LineString, Point
from shapely.ops import clip_by_rect

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "tools" / "bake"))
from geo import fwd

feed = zipfile.ZipFile(sys.argv[1])


def rows(table):
    with feed.open(table + ".txt") as file:
        yield from csv.DictReader(io.TextIOWrapper(file, encoding="utf-8-sig"))


def xy(row, prefix):
    x, y = fwd(float(row[prefix + "_lon"]), float(row[prefix + "_lat"]))
    return round(float(x), 2), round(float(-y), 2)


lines = {
    r["route_id"]: r["route_short_name"]
    for r in rows("routes")
    if "Leuven" in r["route_long_name"]
    and r["route_short_name"] in ("1", "2", "3", "4a", "5", "6", "7", "8", "9", "10", "11")
}
shapes = defaultdict(Counter)
examples = {}
for r in rows("trips"):
    if r["route_id"] in lines and r["shape_id"]:
        shapes[r["route_id"]][r["shape_id"]] += 1
        examples.setdefault(r["shape_id"], (r["trip_id"], r["trip_headsign"]))

chosen = {s.most_common(1)[0][0]: lines[k] for k, s in shapes.items()}
trips = {examples[k][0]: k for k in chosen}
points = defaultdict(list)
for r in rows("shapes"):
    if r["shape_id"] in chosen:
        points[r["shape_id"]].append((int(r["shape_pt_sequence"]), xy(r, "shape_pt")))
stops = {r["stop_id"]: (r["stop_name"].removeprefix("Leuven "), xy(r, "stop")) for r in rows("stops")}
visits = defaultdict(list)
for r in rows("stop_times"):
    if r["trip_id"] in trips:
        visits[trips[r["trip_id"]]].append((int(r["stop_sequence"]), stops[r["stop_id"]]))

routes = []
for k, num in sorted(chosen.items()):
    full = LineString([p for _, p in sorted(points[k])])
    clipped = clip_by_rect(full, -4900, -4900, 4900, 4900)
    if clipped.is_empty:
        continue
    for segment in getattr(clipped, "geoms", [clipped]):
        if segment.length < 400:
            continue
        path = segment.simplify(0.35)
        calls = []
        for _, (name, p) in sorted(visits[k]):
            if path.distance(Point(p)) < 30:
                calls.append([round(path.project(Point(p)), 1), name])
        if len(calls) < 2:
            continue
        routes.append(
            dict(
                line=num,
                destination=examples[k][1],
                stops=sorted(calls),
                points=[[round(x, 2), round(z, 2)] for x, z in path.coords],
            )
        )
        print(num, examples[k][1], len(calls), round(path.length), [n for _, n in calls if "Station" in n])
out = Path(__file__).resolve().parents[1] / "static/game/buses.json"
out.write_text(json.dumps(routes, ensure_ascii=False, separators=(",", ":")) + "\n")
