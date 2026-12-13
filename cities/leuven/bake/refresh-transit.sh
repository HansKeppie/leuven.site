#!/bin/sh
# Refresh both timetable and stop index from the same operator archives.
set -eu
cd "$(dirname "$0")/../../.."
dir=${1:-.geo/leuven/misc}
mkdir -p "$dir"
for i in 0 1; do
  url=$(node -p "require('./cities/leuven/bake.json').gtfs[$i]")
  curl --fail --location --retry 3 --max-time 600 "$url" -o "$dir/gtfs_$i.zip.part"
  mv "$dir/gtfs_$i.zip.part" "$dir/gtfs_$i.zip"
done
python3 cities/leuven/bake/transit.py "$dir/gtfs_0.zip" "$dir/gtfs_1.zip"
python3 cities/leuven/bake/timetable.py "$dir/gtfs_0.zip" "$dir/gtfs_1.zip"
