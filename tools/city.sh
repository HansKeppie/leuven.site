# Shared paths for the Leuven map.
CITY=leuven
export CITY
CITY_DIR=cities/leuven
[ -n "$TILES_DIR" ] || TILES_DIR=$(sed -n "s/^[[:space:]]*TILES_DIR[[:space:]]*=[[:space:]]*['\"]\{0,1\}\([^'\"]*\).*/\1/p" .env 2>/dev/null | head -1)
TILES=${TILES_DIR:-web/public}/city
tiles_city() { [ -f "$TILES/meta.json" ] || return 0; c=$(sed -n 's/.*"city":"\([a-z0-9-]*\)".*/\1/p' "$TILES/meta.json" | head -1); echo "${c:-unknown}"; }
