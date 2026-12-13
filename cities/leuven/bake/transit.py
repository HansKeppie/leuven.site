"""Build the small stop and trip lookup used by Leuven's live departure boards."""
import argparse
import csv
import gzip
import io
import json
from pathlib import Path
from zipfile import ZipFile

city = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("archives", type=Path, nargs=2, metavar="ZIP", help="De Lijn ZIP followed by NMBS-SNCB ZIP")
args = parser.parse_args()
bounds = json.loads((city / "city.json").read_text())["bounds"]
result = {}
for agency, path in zip(("delijn", "nmbssncb"), args.archives):
    with ZipFile(path) as archive:
        def rows(name):
            return csv.DictReader(io.TextIOWrapper(archive.open(name), encoding="utf-8-sig", newline=""))
        stops = {}
        for row in rows("stops.txt"):
            lat, lon = float(row["stop_lat"]), float(row["stop_lon"])
            if row["location_type"] in ("0", "") and bounds["south"] <= lat <= bounds["north"] and bounds["west"] <= lon <= bounds["east"]:
                stops[row["stop_id"]] = [row["stop_name"], lat, lon, row["platform_code"]]
        routes = {r["route_id"]: r["route_short_name"] for r in rows("routes.txt")}
        wanted = set()
        with io.TextIOWrapper(archive.open("stop_times.txt"), encoding="utf-8-sig", newline="") as stream:
            reader = csv.reader(stream)
            header = next(reader)
            stop, trip = header.index("stop_id"), header.index("trip_id")
            for r in reader:
                if r[stop] in stops:
                    wanted.add(r[trip])
        trips = {r["trip_id"]: [routes.get(r["route_id"], ""), r["trip_headsign"]]
                 for r in rows("trips.txt") if r["trip_id"] in wanted}
        info = next(rows("feed_info.txt"))
        result[agency] = dict(version=info["feed_version"], stops=stops, trips=trips)
        print(agency, len(stops), "stops,", len(trips), "trips", flush=True)
dest = city / "adapters/transit/stops.json.gz"
tmp = dest.with_suffix(".tmp")
with tmp.open("wb") as file, gzip.GzipFile(fileobj=file, filename="", mode="wb", mtime=0) as compressed:
    compressed.write(json.dumps(result, ensure_ascii=False, separators=(",", ":")).encode())
tmp.replace(dest)
