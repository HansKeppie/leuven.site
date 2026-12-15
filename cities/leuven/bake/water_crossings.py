"""Find bridge spans at a surveyed bank, including waterways covered by a road.

Run from the root with .geo/venv-world/bin/python cities/leuven/bake/water_crossings.py
and pass stdout to bridge-survey.mjs. The same two inland layers feed the terrain bake.
"""
import gzip
import json
import math
import struct
import pickle
import sys
from pathlib import Path

import shapely

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "tools/bake"))
from road_width import road_width
from water_footprints import inland_water

root = Path(".geo/leuven/osm")
with (root / "layers.pkl").open("rb") as f:
    layers = pickle.load(f)
with (root / "grb-water.pkl").open("rb") as f:
    survey = pickle.load(f)
banks = [g for g, _ in inland_water(layers["water"], survey)]
water = banks + [g for g, _ in inland_water(layers["water"])]
river = shapely.STRtree(banks)
with gzip.open("cities/leuven/static/game/leuven.bin.gz", "rb") as src:
    x0, z0, cols, height, step = struct.unpack("<ddIId", src.read(32))
cells = set()


def river_cells(x, z):
    # Identify only grid cells classified as water by the walking bake.
    for i in range(math.floor((x - x0 - 4) / step), math.ceil((x - x0 + 4) / step)):
        for j in range(math.floor((z - z0 - 4) / step), math.ceil((z - z0 + 4) / step)):
            if not (0 <= i < cols and 0 <= j < height):
                continue
            probe = shapely.Point(x0 + (i + 0.5) * step, -z0 - (j + 0.5) * step)
            if len(river.query(probe, predicate="within")):
                cells.add(j * cols + i)


tree = shapely.STRtree(water)
crossings = []
for road in layers["road"]:
    line, category, link, bridge, tunnel, _, name, lanes, oneway, service, ref, _, kind, *_ = road
    if not bridge or tunnel or (kind == "footway" and line.length < 4):
        continue
    width, *_ = road_width(category, link, lanes, oneway, service, kind)
    # Include the bank and both pavements. GRB often stops at the parapet
    # while the OSM polygon carries the river underneath the street.
    if line.distance(water[tree.nearest(line)]) > width / 2 + 3:
        continue
    (x, y), (a, b) = line.coords[0], line.coords[-1]
    river_cells(x, -y)
    river_cells(a, -b)
    # A mapped culvert can have continuous terrain under its deck.
    # Preserve the clearance of every open channel, including narrow streams.
    soil = line.distance(banks[river.nearest(line)]) > width / 2 + 0.75
    crossings.append([name or ref or kind, x, -y, a, -b, soil])
json.dump({"banks": crossings, "cells": sorted(cells)}, sys.stdout, ensure_ascii=False)
