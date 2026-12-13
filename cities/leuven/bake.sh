#!/bin/sh
# Use the upstream worldwide recipe and enrich its inputs with Belgian surveys.
set -eu
cd "$ROOT"
V="$ROOT/.geo/venv-world"
if [ ! -x "$V/bin/python" ]; then
    uv venv --python 3.12 "$V"
fi
uv pip install --quiet --python "$V/bin/python" -r tools/bake/requirements.txt
export BAKE_WORKERS="${BAKE_WORKERS:-4}"
export OPENBLAS_NUM_THREADS=1
"$V/bin/python" cities/leuven/bake/elevation.py "$G"
mkdir -p "$G/misc" "$G/osm"
"$V/bin/python" cities/leuven/bake/water.py "$G"
sh tools/bake/world.sh
"$ROOT/node_modules/.bin/tsx" cities/leuven/bake/street_decks.ts "$OUT"
"$V/bin/python" cities/leuven/bake/game_nav.py "$G/osm/layers.pkl" "$OUT/game-nav.json"
"$V/bin/python" cities/leuven/bake/game_nav.py --citywide "$G/osm/layers.pkl" cities/leuven/static/game/leuven.bin.gz
"$V/bin/python" cities/leuven/bake/street_routes.py "$G/osm/layers.pkl"
"$V/bin/python" cities/leuven/bake/shopping.py
node --import tsx cities/leuven/bake/fit-windows.mjs "$OUT"
"$V/bin/python" cities/leuven/bake/street_names.py "$G/osm/layers.pkl" "$OUT/street-names.json"
"$V/bin/python" cities/leuven/bake/street_props.py "$G/osm/region.osm.pbf" "$OUT/street-props.json" "$G/osm/market-venues.json"
node --import tsx cities/leuven/bake/filterStreetProps.ts "$OUT"
"$ROOT/node_modules/.bin/tsx" cities/leuven/bake/shopfronts.ts "$OUT" "$G/osm/market-venues.json" cities/leuven/static/game/shopfronts.json
"$V/bin/python" cities/leuven/bake/market_terraces.py "$G/osm/region.osm.pbf" "$OUT" cities/leuven/static/game/shopfronts.json cities/leuven/static/game/market-terraces.json
if [ -s "$G/misc/gtfs_0.zip" ] && [ -s "$G/misc/gtfs_1.zip" ]; then
    "$V/bin/python" cities/leuven/bake/bus_routes.py "$G/misc/gtfs_0.zip"
    "$V/bin/python" cities/leuven/bake/timetable.py "$G/misc/gtfs_0.zip" "$G/misc/gtfs_1.zip"
    "$V/bin/python" cities/leuven/bake/transit.py "$G/misc/gtfs_0.zip" "$G/misc/gtfs_1.zip"
fi
"$V/bin/python" cities/leuven/bake/receipts.py "$G" "$OUT"
cp cities/leuven/SOURCES.md "$OUT/ATTRIBUTION.md"
