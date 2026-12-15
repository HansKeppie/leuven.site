"""Package the source-corrected market and terrain tiles for the pinned Leuven v1 archive."""
import argparse
import gzip
import hashlib
import io
import json
from pathlib import Path
import tarfile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('baseline', type=Path, help='unpacked, unmodified leuven-demo-v1 city directory')
parser.add_argument('baked', type=Path, help='rebaked Leuven city directory')
parser.add_argument('output', type=Path)
args = parser.parse_args()
meta = json.loads((args.baseline / 'meta.json').read_bytes())
if meta['v'] != '7e2236e8ad':
    parser.error('expected the original leuven-demo-v1 archive')
# Native terrain windows and the ground smoothing kernel reach four near
# tiles and two far tiles. Ship every dependent mesh with the collision grid.
near = ('-1_-1', '0_-1', '0_-2', '1_-1')
far = ('-1_-1', '0_-1')
files = [f'{kind}/{tile}.bin.gz' for kind in 'gbmt' for tile in near]
files += [f'{kind}/{tile}.bin.gz' for kind in 'fl' for tile in far]
# Station hall and Martelarenmonument, including their far silhouettes.
files += ['b/1_0.bin.gz', 'm/1_0.bin.gz', 'l/0_0.bin.gz']
files += ['height.bin.gz', 'bridge-decks.bin.gz', 'game-nav.json']
replacements = {name: (args.baked / name).read_bytes() for name in files}
if any(replacements[name] == (args.baseline / name).read_bytes() for name in files):
    parser.error('the input is missing corrected city data')
# Every road-bearing near and far tile can carry an explicit wearing course.
for kind in ('g', 'f'):
    for path in (args.baseline / kind).glob('*.bin.gz'):
        name = path.relative_to(args.baseline).as_posix()
        data = (args.baked / name).read_bytes()
        if data != path.read_bytes():
            replacements[name] = data
# The surveyed town-centre roof window also reaches the two tiles north of the square.
for name in ('b/-1_0.bin.gz', 'b/0_0.bin.gz'):
    candidate = args.baked / name
    if candidate.is_file() and (data := candidate.read_bytes()) != (args.baseline / name).read_bytes():
        replacements[name] = data
replacements['walk-clearance.bin.gz'] = (args.baked / 'walk-clearance.bin.gz').read_bytes()
replacements['footing.bin.gz'] = (args.baked / 'footing.bin.gz').read_bytes()
replacements['street-props.json'] = (args.baked / 'street-props.json').read_bytes()
replacements['street-names.json'] = (args.baked / 'street-names.json').read_bytes()
grades = 'pedestrian-grades.bin.gz'
if (args.baked / grades).exists():
    replacements[grades] = (args.baked / grades).read_bytes()
    meta['pedestrianGrades'] = True
city = Path(__file__).resolve().parents[1]
credits = json.loads((args.baseline / 'sources.json').read_text())
known = {item.get('file') for item in credits}
credits.extend(item for item in json.loads((city / 'bake/dhmv-sources.json').read_text())
               if item.get('file') not in known)
credits.append(json.loads((city / 'bake/building-exclusions.json').read_text()))
replacements['sources.json'] = (json.dumps(credits, ensure_ascii=False, indent=2)+'\n').encode()
replacements['ATTRIBUTION.md'] = (city / 'SOURCES.md').read_bytes()

# Compute the upstream codec's tile version against the patched archive.
hasher = hashlib.sha256()
tiles = sorted(path.relative_to(args.baseline).as_posix() for kind in 'gfbmlt'
               for path in (args.baseline/kind).glob('*.gz'))
for name in tiles + ['height.bin.gz','shore.bin.gz','shapes.json','places.json','game-nav.json',
                      'walk-clearance.bin.gz','footing.bin.gz','street-names.json','street-props.json']:
    hasher.update(replacements[name] if name in replacements else (args.baseline/name).read_bytes())
if grades in replacements:
    hasher.update(replacements[grades])
meta['v'] = hasher.hexdigest()[:10]
replacements['meta.json'] = json.dumps(meta, separators=(',',':')).encode()
replacements['meta.json.gz'] = gzip.compress(replacements['meta.json'], mtime=0)
with args.output.open('wb') as out, gzip.GzipFile(filename='',fileobj=out,mode='wb',mtime=0) as zipped:
    with tarfile.open(fileobj=zipped, mode='w') as archive:
        for name,data in sorted(replacements.items()):
            h=tarfile.TarInfo(name)
            h.mode=0o644
            h.size=len(data)
            archive.addfile(h,io.BytesIO(data))
# Keep previous hashes so a partial upgrade can identify the stale release
# even when the previous and current navigation assets have the same size.
history_path = args.output.parent / 'navigation-releases.json'
history = json.loads(history_path.read_text()) if history_path.exists() else {}
navigation = {}
for name in ['game-nav.json', 'walk-clearance.bin.gz', 'height.bin.gz', 'bridge-decks.bin.gz', 'footing.bin.gz', grades]:
    if name not in replacements:
        continue
    data = replacements[name]
    if name.endswith('.gz'):
        data = gzip.decompress(data)
    navigation[name.removesuffix('.gz')] = hashlib.sha256(data).hexdigest()
history[meta['v']] = navigation
history_path.write_text(json.dumps(history, indent=2) + '\n')
print(f"{meta['v']} {hashlib.sha256(args.output.read_bytes()).hexdigest()} {args.output}")
