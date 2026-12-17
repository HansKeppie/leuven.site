#!/bin/sh
# Install the Leuven map, from a release or a local file:
#   tools/get-city.sh                        download the version pinned in cities/leuven/tiles.env
#   tools/get-city.sh path/to/city.tar       use a file you already have
set -e
cd "$(dirname "$0")/.."; . tools/city.sh
[ -f "$CITY_DIR/tiles.env" ] || { echo "$CITY has no published tiles ($CITY_DIR/tiles.env is missing); build them with: npm run bake"; exit 1; }
. "$CITY_DIR/tiles.env"
BASE=${CITY_URL:?"$CITY_DIR/tiles.env does not say where the tiles are published (CITY_URL)"}
T=${1:-}
if [ -z "$T" ]; then
    mkdir -p release
    T=release/$CITY_FILE
    if ! [ -s "$T" ] || ! echo "$CITY_SHA256  $T" | sha256sum -c - >/dev/null 2>&1; then
        echo "Downloading $CITY_FILE"
        tmp=$(mktemp "$T.XXXXXX")
        trap 'rm -f "$tmp"' EXIT
        case "$BASE" in
            https://github.com/*/*/releases/download/*)
                repo=${BASE#https://github.com/}
                repo=${repo%/releases/download/*}
                tag=${BASE##*/}
                ;;
            *) repo= ;;
        esac
        if [ -n "$repo" ] && command -v gh >/dev/null && gh auth status --hostname github.com >/dev/null 2>&1; then
            gh release download "$tag" --repo "$repo" --pattern "$CITY_FILE" --output - > "$tmp"
        else
            curl -fL --retry 3 -o "$tmp" "$BASE/$CITY_FILE"
        fi
        echo "$CITY_SHA256  $tmp" | sha256sum -c - >/dev/null
        mv "$tmp" "$T"
    fi
fi
echo "$CITY_SHA256  $T" | sha256sum -c - || { echo "checksum mismatch"; exit 1; }
P=$(dirname "$TILES"); mkdir -p "$P"; rm -rf "$TILES.new"; mkdir "$TILES.new"; tar -xf "$T" -C "$TILES.new" --strip-components=1
# Apply the overlay only to its matching release archive.
if [ -n "${CITY_OVERLAY:-}" ] && [ "${CITY_OVERLAY_BASE:-}" = "$CITY_SHA256" ]; then
    echo "$CITY_OVERLAY_SHA256  $CITY_DIR/$CITY_OVERLAY" | sha256sum -c -
    tar -xzf "$CITY_DIR/$CITY_OVERLAY" -C "$TILES.new"
fi
rm -rf "$TILES.old"; [ -d "$TILES" ] && mv "$TILES" "$TILES.old"; mv "$TILES.new" "$TILES"; rm -rf "$TILES.old"
chmod -R a+rX "$TILES"; echo "city $CITY_FILE installed"
