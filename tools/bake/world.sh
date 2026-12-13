#!/bin/sh
# The worldwide recipe: any place from OpenStreetMap, Overture Maps and open elevation tiles.
# Run through `npm run bake` (tools/bake.sh), which sets CITY, ROOT, G (downloads) and OUT (tiles).
# Needs: uv (or python3.12 + pip), curl, 1 to 2 GB of disk, about 4 GB of memory, 5 to 15 minutes.
# Leuven sources are configured in cities/leuven/bake.json.
set -e
: "${ROOT:?run this with: npm run bake}"; cd "$ROOT"; B=tools/bake; C=cities/$CITY
mkdir -p "$G/osm" "$G/overture" "$G/ras" "$G/misc" "$OUT" "$ROOT/data"
V=$ROOT/.geo/venv-world
[ -x "$V/bin/python" ] || { uv venv -q --python 3.12 "$V"; uv pip install -q --python "$V/bin/python" -r $B/requirements.txt; }
PY=$V/bin/python
[ -f "$C/bake.json" ] || { echo "$C/bake.json is missing: it names the OpenStreetMap extract to build from"; exit 1; }
cfg() { "$PY" -c "import json,sys; v=json.load(open('$C/bake.json')).get(sys.argv[1]); print('\n'.join(v) if isinstance(v,list) else (v or ''))" "$1"; }
get() { [ -s "$2" ] || { echo "downloading $1"; curl -fSL --retry 3 -o "$2.part" "$1" && mv "$2.part" "$2"; }; }
OSM=$(cfg osm); [ -n "$OSM" ] || { echo "$C/bake.json needs \"osm\": the address of an .osm.pbf extract that covers the place (download.geofabrik.de lists them)"; exit 1; }
get "$OSM" "$G/osm/region.osm.pbf"
i=0; cfg gtfs | while read -r u; do [ -n "$u" ] || continue; get "$u" "$G/misc/gtfs_$i.zip" || echo "could not fetch $u; its lines will be missing"; i=$((i + 1)); done
[ -s "$G/overture/water.parquet" ] || "$PY" $B/fetch_overture.py "$G/overture"
# Refresh caches made before the extractor retained the original OSM surface tags.
if [ ! -s "$G/osm/layers.pkl" ] || ! "$PY" -c 'import pickle, sys; sys.exit("highway_outlines" not in pickle.load(open(sys.argv[1], "rb")))' "$G/osm/layers.pkl"; then
    layers_tmp=$(mktemp "$G/osm/layers.XXXXXX")
    trap 'rm -f "$layers_tmp"' EXIT
    "$PY" $B/osm_extract.py "$G/osm/region.osm.pbf" "$layers_tmp"
    mv "$layers_tmp" "$G/osm/layers.pkl"
    trap - EXIT
fi
if [ -f "$C/bake/prepare_osm.py" ]; then "$PY" "$C/bake/prepare_osm.py" "$G/osm/layers.pkl"; fi
[ -s "$G/ras/dtm10f.npy" ] || "$PY" $B/fill_dtm.py "$G/ras"
"$PY" $B/bake.py "$G" "$OUT"
"$PY" $B/shore.py "$G" "$OUT"
"$PY" $B/shapes.py "$G" "$OUT"
"$PY" $B/codec.py "$OUT"
echo "$CITY baked into $OUT"
