"""Subset GTFS to Leuven bus boards and rail approaches, retaining service dates."""
import csv
import gzip
import io
import json
import math
import sys
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile

city = Path(__file__).resolve().parents[1]
output = city / 'adapters/transit'
rail_file = city / 'static/game/station-tracks.json'


def xy(lon, lat):
    return [round((float(lon)-4.7005)*70378.8696, 2), round((50.8798-float(lat))*111245.9716, 2)]


def seconds(clock):
    h, m, s = map(int, clock.split(':'))
    return h*3600+m*60+s


def extract_tracks(rails):
    # Sort the through tracks at the station by easting, omitting the adjacent
    # express bypass. Follow connected ways with the smallest heading change.
    crossing = []
    ends = defaultdict(list)
    for way in rails:
        ends[tuple(way[0])].append(way)
        ends[tuple(way[-1])].append(way[::-1])
        for (x, z), (u, v) in zip(way, way[1:]):
            if min(z, v) <= -180 < max(z, v):
                east = x+(u-x)*(-180-z)/(v-z)
                if 1080 < east < 1148:
                    crossing.append((east, way if z < v else way[::-1]))

    def extend(path):
        while abs(path[-1][1]+180) < 910:
            a, b = path[-2:]
            options = []
            for part in ends[tuple(b)]:
                c = part[1]
                if (b[1]-a[1])*(c[1]-b[1]) <= 0:
                    continue
                angle = math.atan2(b[0]-a[0], b[1]-a[1])-math.atan2(c[0]-b[0], c[1]-b[1])
                options.append((math.cos(angle), part))
            if not options or max(options)[0] < .8:
                break
            path = path + max(options)[1][1:]
        return path

    tracks = {}
    for i, (x, line) in enumerate(sorted(crossing)):
        path = extend(extend(line)[::-1])[::-1]
        if len(path) < 3:
            continue
        tracks[str(i+1)] = path
        print('Platform', i+1, round(x), path[0], path[-1])
    if len(tracks) != 9:
        raise ValueError('Recheck Leuven track assignment')
    rail_file.write_text(json.dumps(tracks, separators=(',', ':'))+'\n')


def bake(op, archive):
    def rows(name):
        return csv.DictReader(io.TextIOWrapper(archive.open(name+'.txt'), encoding='utf-8-sig', newline=''))

    train = op == 'nmbssncb'
    info = next(rows('feed_info'))
    stops = {r['stop_id']: xy(r['stop_lon'], r['stop_lat']) for r in rows('stops') if r['location_type'] in ('0','')}
    local = {key for key, (x,z) in stops.items() if abs(x)<2100 and abs(z)<2200}
    calls = defaultdict(list)
    with io.TextIOWrapper(archive.open('stop_times.txt'), encoding='utf-8-sig', newline='') as stream:
        reader = csv.reader(stream)
        head = next(reader)
        sid, tid, seq, arrival, departure, pickup = [head.index(k) for k in
            ('stop_id','trip_id','stop_sequence','arrival_time','departure_time','pickup_type')]
        for r in reader:
            if (train or r[sid] in local) and r[arrival] and r[departure]:
                calls[r[tid]].append([int(r[seq]), r[sid], seconds(r[arrival]), seconds(r[departure]), int(r[pickup] or 0)])
    tracks = json.loads(rail_file.read_text())
    journeys = []
    services = set()
    shapes = defaultdict(list)
    routes = {r['route_id']: r['route_short_name'] for r in rows('routes')}
    for r in rows('trips'):
        trip = r['trip_id']
        rows_for_trip = sorted(calls.get(trip, []))
        if len(rows_for_trip) < 2:
            continue
        if train:
            i = next((i for i,c in enumerate(rows_for_trip) if c[1].startswith('gs:nmbssncb:8833001_')), None)
            if i is None:
                continue
            _, stop, arr, dep, pickup_type = rows_for_trip[i]
            platform = stop.split('_')[-1]
            if platform not in tracks:
                continue
            def north_of_station(index):
                x,z = stops[rows_for_trip[index][1]]
                # Brussels trains take the western branch north of the station.
                return z < -180 or (x < -4000 and z < 3200)
            inbound = north_of_station(i-1) if i else None
            outbound = north_of_station(i+1) if i+1 < len(rows_for_trip) else None
            path = platform + ('s' if (inbound if inbound is not None else not outbound) else 'n')
            # Virtual entry and exit mark the limits of the mapped approach.
            times = [[stop,arr,dep,pickup_type]]
            if inbound is not None:
                times.insert(0,['',arr-75,arr-75,1])
            if outbound is not None:
                times.append(['',dep+75,dep+75,1])
        else:
            path = r.get('shape_id')
            if not path or not any(abs(stops[c[1]][0])<1550 and abs(stops[c[1]][1])<1550 for c in rows_for_trip):
                continue
            times = [c[1:] for c in rows_for_trip]
            path = ''  # Map boards need stop times only.
        services.add(r['service_id'])
        journeys.append([trip,r['service_id'],path,routes.get(r['route_id']) or r['trip_short_name'],r['trip_headsign'],times])
    if train:
        for k, path in tracks.items():
            shapes[k+'s'] = path
            shapes[k+'n'] = path[::-1]
    days = 'monday tuesday wednesday thursday friday saturday sunday'.split()
    calendar = {r['service_id']:[r['start_date'],r['end_date'],''.join(r[d] for d in days),{}]
                for r in rows('calendar') if r['service_id'] in services}
    for r in rows('calendar_dates'):
        if r['service_id'] in services:
            calendar.setdefault(r['service_id'],['','','',{}])[3][r['date']] = int(r['exception_type'])
    result = dict(version=info['feed_version'],calendar=calendar,shapes=shapes,trips=journeys)
    dest = output / (op+'.json.gz')
    tmp = dest.with_suffix('.tmp')
    with tmp.open('wb') as file, gzip.GzipFile(fileobj=file, filename='', mode='wb', mtime=0) as compressed:
        compressed.write(json.dumps(result, ensure_ascii=False,separators=(',',':')).encode())
    tmp.replace(dest)
    print(op, len(journeys), 'trips',len(shapes),'paths',dest.stat().st_size,flush=True)


if __name__ == '__main__':
    if len(sys.argv)>3:
        extract_tracks(json.loads(Path(sys.argv[3]).read_text())['rails'])
    for operator, source in [('nmbssncb',sys.argv[2]),('delijn',sys.argv[1])]:
        with ZipFile(source) as feed:
            bake(operator,feed)
