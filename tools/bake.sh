#!/bin/sh
# Build Leuven from public sources.
set -e
cd "$(dirname "$0")/.."; ROOT=$(pwd); . tools/city.sh
OUT=$ROOT/$TILES; case "$TILES" in /*) OUT=$TILES;; esac
G=$ROOT/.geo/leuven
have=$(tiles_city); [ -z "$have" ] || [ "$have" = "$CITY" ] || { echo "$TILES holds tiles for $have. Move them, or set TILES_DIR to another folder, before baking $CITY."; exit 1; }
export CITY ROOT G OUT PYTHONPATH="$ROOT/tools/bake${PYTHONPATH:+:$PYTHONPATH}"
exec sh "$CITY_DIR/bake.sh"
