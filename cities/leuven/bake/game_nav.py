"""Bake Leuven's outdoor walking surface and the marked play-area perimeter."""
import argparse
import base64
import gzip
import json
import math
import pickle
import struct
import sys
import tempfile
from pathlib import Path

import duckdb
import numpy as np
import shapely
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage
from shapely.geometry import Polygon

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / 'tools' / 'bake'))
from geo import CITY_DIR, CITY_ID, read_buildings, to_local
from fountain_basins import fountain_basins
from road_surface import sidewalk_course, sidewalk_widths, wearing_course
from road_width import road_width, sidewalk_extra
from rector_steps import blockers
from station import station_solid
from water_footprints import inland_water

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--citywide', action='store_true',
                    help='Export a packed walking grid for the full map, aligned with the detailed centre')
parser.add_argument('layers', type=Path)
parser.add_argument('output', type=Path)
args = parser.parse_args()
if CITY_ID != 'leuven':
    parser.error('run with CITY=leuven')
with args.layers.open('rb') as f:
    layers = pickle.load(f)
config = json.loads((Path(CITY_DIR) / 'bake.json').read_text())

# Dual carriageways and junctions split the R23 into many ways. Sample its
# inner edge radially about the centre, then interpolate gaps at junctions.
ring_lines = [r[0] for r in layers['road'] if 'R23' in r[10].split(';') and not r[2]]
if not ring_lines:
    raise ValueError('No R23 ways in extract')
samples = {}
for line in ring_lines:
    for x, y in shapely.get_coordinates(shapely.segmentize(line, 8)):
        angle = math.atan2(y, x)
        sector = round(angle / math.tau * 180) % 180
        distance = math.hypot(x, y)
        if sector not in samples or samples[sector][0] > distance:
            samples[sector] = (distance, (x, y))
if len(samples) < 120:
    raise ValueError(f'Incomplete R23 geometry ({len(samples)}/180 angular sectors)')
ring = Polygon([samples[i][1] for i in sorted(samples)]).buffer(0)
# The outer edge leaves room for both carriageways and the neighbouring blocks.
play_area = ring.buffer(450).simplify(.4)
if args.citywide:
    from geo import X0, X1, N0, N1
    play_area = shapely.box(X0, N0, X1, N1).buffer(-12)
step = 1.5
old_x0, _, _, old_ymax = ring.bounds
xmin, ymin, xmax, top = play_area.bounds
# Retain the original cell alignment around the existing streets and landmarks.
x0 = old_x0 + math.floor((xmin-old_x0)/step)*step
ymax = old_ymax + math.ceil((top-old_ymax)/step)*step
width = math.ceil((xmax-x0)/step)
height = math.ceil((ymax-ymin)/step)
transform = from_origin(x0, ymax, step, step)
def mask(features, all_touched=False):
    features = [(g, 1) for g in features if not g.is_empty and play_area.intersects(g)]
    if not features:
        return np.zeros((height, width), dtype=bool)
    return rasterize(features, out_shape=(height, width), transform=transform,
                     dtype='uint8', all_touched=all_touched).astype(bool)

bridges = []
for geom, roadclass, link, bridge, tunnel, _, _, lanes, oneway, service, _, _, highway, *_ in layers['road']:
    if not bridge or tunnel or not play_area.intersects(geom):
        continue
    carriageway_width, _, _ = road_width(roadclass, link, lanes, oneway, service, highway)
    deck_width = carriageway_width + (2.4 if 2 <= roadclass <= 5 else .8)
    bridges.append(geom.buffer(deck_width / 2, cap_style='flat'))
survey_banks = []
survey = args.layers.with_name('grb-water.pkl')
if config.get('surveyWater') and survey.exists():
    with survey.open('rb') as f:
        survey_banks = pickle.load(f)
water = [g for g, _ in inland_water(layers['water'], survey_banks)]
# The terrain mesh is continuous across the road, sidewalk, grass and courtyards.
surface = mask([play_area]) & (~mask(water) | mask(bridges))
parquet = args.layers.parents[1] / 'overture' / 'building.parquet'
if parquet.exists():
    with duckdb.connect() as con:
        buildings = [to_local(shapely.from_wkb(bytes(wkb))) for (wkb,) in read_buildings(con, parquet, 'wkb')]
else:
    buildings = [r[0] for r in layers['osm_building']]
# The building mesh uses Overture footprints of at least 12 square metres.
solid = [(station_solid(g).buffer(.35), 1) for g in buildings if g.area >= 12 and play_area.intersects(g)]
# OSM n10152565836, the narrow foot of the Totem needle on Ladeuzeplein.
solid.append((shapely.Point(411.64, -133.68).buffer(.48), 1))
surface &= ~mask([g for g, _ in solid])
if args.citywide:
    # The centre has a separate quarter-metre wall mask. Outside it conservatively
    # cover even thin buildings that would fall between two sample centres.
    fringe = play_area.difference(ring.buffer(450))
    surface &= ~mask([g for g, _ in solid if fringe.contains(g)], all_touched=True)
labels, count = ndimage.label(surface)
if not count:
    raise ValueError('Empty walking surface')
sizes = np.bincount(labels.ravel())
surface = labels == (1 + np.argmax(sizes[1:]))
if args.citywide:
    # Preserve double precision at grid boundaries. Avoid allocating base64 strings in the browser.
    out = args.output
    out.parent.mkdir(exist_ok=True, parents=True)
    header = struct.pack('<ddIId', x0, -ymax, width, height, step)
    out.write_bytes(gzip.compress(header + np.packbits(surface.ravel(), bitorder='little').tobytes(), mtime=0))
    print(f'{int(surface.sum())} connected city cells, {width} x {height}, {out.stat().st_size} compressed bytes')
    sys.exit(0)
packed = base64.b64encode(np.packbits(surface.ravel(), bitorder='little')).decode('ascii')
args.output.parent.mkdir(exist_ok=True, parents=True)
boundary = [[round(x, 2), round(-n, 2)] for x, n in play_area.exterior.coords]
grid = dict(x0=x0, z0=-ymax, width=width, height=height, step=step, boundary=boundary, bits=packed)
with tempfile.NamedTemporaryFile(mode='w', dir=args.output.parent, delete=False) as out:
    json.dump(grid, out, separators=(',', ':'))
temp = Path(out.name)
temp.chmod(0o644)
temp.replace(args.output)
print(f'{int(surface.sum())} connected walkable cells, {width} x {height}, {len(samples)}/180 R23 sectors')

# Keep the street network coarse for pathfinding. Subdivide its cells for
# movement so a cell centre outside a wall cannot admit a camera inside it.
subdivisions = 6
basin_clearance = [(outline.buffer(spec['rimWidth'] + .24), 1)
                   for outline, spec in fountain_basins(config, layers['water'])]
atrium_clearance = [(blockers().buffer(.18), 1)] if config.get('pedestrianGrade') else []
clearance = rasterize(
    solid + basin_clearance + atrium_clearance, out_shape=(height * subdivisions, width * subdivisions),
    transform=from_origin(x0, ymax, step / subdivisions, step / subdivisions),
    dtype='uint8', all_touched=True,
)
(args.output.parent / 'walk-clearance.bin.gz').write_bytes(
    gzip.compress(np.packbits(clearance.ravel(), bitorder='little').tobytes(), mtime=0),
)

# One metre cells resolve the narrow mapped grass strips at the squares.
# These four labels also drive coarse footstep and impact sounds.
STREET, SQUARE, GRASS, PATH = range(4)


def footing(finish, fallback):
    if finish == 0:
        return fallback
    if finish == 1:
        return STREET
    if finish == 7:
        return GRASS
    if fallback == SQUARE and finish in (2, 3):
        return SQUARE
    return PATH


acoustic_step = 1
aw = math.ceil((xmax - x0) / acoustic_step)
ah = math.ceil((ymax - ymin) / acoustic_step)
classified = [(g, GRASS) for g, kind, *_ in layers['area']
              if kind in {'park', 'grass', 'pitch', 'playground'} and play_area.intersects(g)]
area_surfaces = layers.get('area_surfaces', {})
plazas = []
for index, (geom, kind, *_) in enumerate(layers['area']):
    if kind not in ('plaza', 'parking') or not play_area.intersects(geom):
        continue
    finish = wearing_course(area_surfaces.get(index, (None, {}))[1]) & 15
    if kind == 'plaza':
        plazas.append((geom, footing(finish, SQUARE)))
    elif finish:
        classified.append((geom, footing(finish, STREET)))

road_surfaces = layers.get('road_surfaces', {})
roadways, sidewalks, tagged_roadways, tagged_sidewalks = [], [], [], []
roads = sorted(enumerate(layers['road']), key=lambda entry: -entry[1][1])
for index, (geom, roadclass, link, bridge, tunnel, _, _, lanes, oneway, service, _, _, highway, *_) in roads:
    if tunnel or not play_area.intersects(geom) or (highway == 'footway' and geom.length < 4):
        continue
    carriageway_width, _, _ = road_width(roadclass, link, lanes, oneway, service, highway)
    tags = road_surfaces.get(index, (None, {}))[1]
    finish = wearing_course(tags, highway) & 15
    course = sidewalk_course(tags)
    carriageway = geom.buffer(carriageway_width / 2, join_style='mitre')
    extra = sidewalk_extra(roadclass, link)
    if bridge:
        left, right = sidewalk_widths(tags, 2 <= roadclass <= 5, 1.2)
    else:
        left, right = sidewalk_widths(tags, extra > 0, extra / 2 or 1.3)
    for sign, side_width, side_finish in ((1, left, course & 15), (-1, right, course >> 4)):
        if not side_width:
            continue
        edge = geom.buffer(sign * (carriageway_width / 2 + side_width),
                           single_sided=True, join_style='mitre')
        edge = edge.difference(carriageway)
        if edge.is_empty:
            continue
        label = footing(side_finish, PATH)
        sidewalks.append((edge, label))
        if side_finish:
            tagged_sidewalks.append((edge, footing(side_finish, SQUARE)))
    roadways.append((carriageway, footing(finish, STREET if roadclass < 7 else PATH)))
    if finish:
        tagged_roadways.append((carriageway, footing(finish, SQUARE)))
    elif bridge or roadclass < 4 or highway == 'busway':
        # Bridges and arterial roads remain visible over an inferred square.
        tagged_roadways.append((carriageway, STREET))

# The shader uses square cells to supply the continuous square surface when
# nearby ribbons are inferred. Explicit finishes can cover that surface.
acoustic_transform = from_origin(x0, ymax, acoustic_step, acoustic_step)


def footsteps(features, fill=STREET):
    return rasterize(features, out_shape=(ah, aw), transform=acoustic_transform, dtype='uint8', fill=fill)


materials = footsteps(classified + sidewalks + roadways + plazas)
if tagged_roadways or tagged_sidewalks:
    inside_square = footsteps([(geom, 1) for geom, _ in plazas]) == 1
    explicit = footsteps(tagged_sidewalks + tagged_roadways, fill=255)
    replace = inside_square & (explicit != 255)
    materials[replace] = explicit[replace]

# Mapped outlines refine the strips wherever a surveyed polygon is available.
outlines = []
for geom, highway, _, tags in sorted(layers.get('highway_outlines', ()), key=lambda outline: -outline[0].area):
    finish = wearing_course(tags, highway) & 15
    if finish and play_area.intersects(geom):
        baseline = SQUARE if highway in ('pedestrian', 'footway', 'steps') else PATH
        outlines.append((geom, footing(finish, baseline)))
if outlines:
    explicit = footsteps(outlines, fill=255)
    replace = explicit != 255
    materials[replace] = explicit[replace]

header = struct.pack('<ffIII', x0, -ymax, aw, ah, acoustic_step)
(args.output.parent / 'footing.bin.gz').write_bytes(gzip.compress(header + materials.tobytes(), mtime=0))
