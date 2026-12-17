#!/bin/sh
# Package the baked city for a release or for copying to a server:  tools/pack-city.sh
set -e
cd "$(dirname "$0")/.."; . tools/city.sh
V=$(sed -n 's/.*"v":"\([0-9a-f]*\)".*/\1/p' "$TILES/meta.json"); [ -n "$V" ] || { echo "no baked city; run npm run bake"; exit 1; }
[ "$(tiles_city)" = "$CITY" ] || { echo "the tiles in $TILES are for $(tiles_city), not $CITY"; exit 1; }
mkdir -p release; F=living-$CITY-city-$V.tar
# Construct clean headers on both macOS and Linux. Do not copy filesystem
# owners, timestamps, extended attributes or local resource forks.
python3 - "$TILES" "release/$F" <<'PYTHON'
import tarfile
import sys
from pathlib import Path

root, output = map(Path, sys.argv[1:])
with tarfile.open(output, 'w', format=tarfile.USTAR_FORMAT) as archive:
    for path in [root, *sorted(root.rglob('*'))]:
        if any(part.startswith('.') for part in path.relative_to(root).parts):
            continue
        if path.is_symlink() or not (path.is_dir() or path.is_file()):
            raise ValueError(f'Unsupported tile path {path}')
        member = tarfile.TarInfo(path.relative_to(root.parent).as_posix())
        if path.is_dir():
            member.type = tarfile.DIRTYPE
            member.mode = 0o755
            archive.addfile(member)
        else:
            member.size = path.stat().st_size
            with path.open('rb') as data:
                archive.addfile(member, data)
PYTHON
sha256sum "release/$F"
echo "The release pin in $CITY_DIR/tiles.env is unchanged."
