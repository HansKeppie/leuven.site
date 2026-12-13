import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { Call, Journey, Movements, PathPoint } from '../../../../shared/streetTransit.ts';
import type { Feed, Operator } from './_boards.ts';

type XY = [number, number];
type Calendar = [string, string, string, Record<string, number>];
type Trip = [string, string, string, string, string, [string, number, number, number][]];
type Schedule = {
  version: string;
  trips: Trip[];
  calendar: Record<string, Calendar>;
  shapes: Record<string, XY[]>;
};
type Update = NonNullable<Feed['entity'][number]['tripUpdate']>;
type Change = { expires: number; update: Update };
const local = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Brussels',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
});
const day = 86400000;
export function serviceDay(now: number, offset = 0) {
  const [date] = local.format(now).split(' ');
  const d = new Date(Date.parse(date + 'T12:00Z') + day * offset);
  // GTFS measures from local noon minus 12 hours, even on DST transition days.
  const shift = Number(local.format(d).slice(-2)) - 12;
  return {
    key: d.toISOString().slice(0, 10).replaceAll('-', ''),
    weekday: (d.getUTCDay() + 6) % 7,
    base: d.getTime() - (12 + shift) * 3600000,
  };
}
export function runs([start, end, week, exceptions]: Calendar, d: ReturnType<typeof serviceDay>) {
  return exceptions[d.key] !== undefined
    ? exceptions[d.key] === 1
    : start <= d.key && end >= d.key && week[d.weekday] === '1';
}
function measure(path: XY[]) {
  let distance = 0;
  return path.map(([x, z], i): PathPoint => {
    if (i) distance += Math.hypot(x - path[i - 1][0], z - path[i - 1][1]);
    return [x, z, distance];
  });
}
function project(path: PathPoint[], [x, z]: XY, min: number) {
  let best = Infinity,
    at = -1;
  for (let i = 1; i < path.length; i++) {
    const [a, b, start] = path[i - 1],
      [u, v, end] = path[i];
    const len = end - start;
    if (len < 0.1 || end < min || len > 240) continue;
    const t = Math.max(0, Math.min(1, ((x - a) * (u - a) + (z - b) * (v - b)) / (len * len)));
    const dist = Math.hypot(a + t * (u - a) - x, b + t * (v - b) - z);
    if (start + len * t >= min && dist < best) {
      best = dist;
      at = start + len * t;
      if (best < 1) break;
    }
  }
  return best < 42 ? at : -1;
}
const normalize = (key: string) => key.replace(/:T\d+$/, '');
const epoch = (value?: number | { low: number; high: number }) =>
  typeof value === 'number' ? value * 1000 : value ? (value.high * 4294967296 + (value.low >>> 0)) * 1000 : NaN;
const operators = ['delijn', 'nmbssncb'] as const;
const changes: Record<Operator, Map<string, Change>> = { delijn: new Map(), nmbssncb: new Map() };
export function recordUpdates(op: Operator, feed: Feed, now: number) {
  const next = new Map<string, Change>();
  for (const entry of feed.entity) {
    const update = entry.tripUpdate;
    if (!update || entry.isDeleted) continue;
    const observed = epoch(update.timestamp ?? feed.header.timestamp);
    if (!Number.isFinite(observed) || observed > now + 60000 || now - observed >= 300000) continue;
    next.set(normalize(update.trip.tripId) + (update.trip.startDate ?? ''), { update, expires: observed + 300000 });
  }
  changes[op] = next;
}
export function adjusted(trip: Trip, base: number, change?: Update) {
  if ([3, 7].includes(change?.trip.scheduleRelationship ?? 0)) return [];
  const calls: Call[] = [];
  let delay = (change?.delay ?? 0) * 1000;
  for (const [stop, arrival, departure, pickup] of trip[5]) {
    const rt = change?.stopTimeUpdate?.find((s) => s.stopId === stop);
    if (rt?.scheduleRelationship === 1) continue;
    const live = !!rt && !rt.scheduleRelationship;
    if (rt?.scheduleRelationship === 2) delay = 0;
    const depTime = live ? epoch(rt.departure?.time) : NaN,
      arrTime = live ? epoch(rt.arrival?.time) : NaN;
    const scheduled = base + departure * 1000;
    if (live)
      delay = Number.isFinite(depTime)
        ? depTime - scheduled
        : Number.isFinite(arrTime)
          ? arrTime - base - arrival * 1000
          : (rt.departure?.delay ?? rt.arrival?.delay ?? delay / 1000) * 1000;
    const dep = scheduled + delay;
    let arr = Number.isFinite(arrTime) ? arrTime : base + arrival * 1000 + delay;
    if (stop && arr === dep) arr -= trip[2] ? 18000 : 7000;
    calls.push({ stop, arr: Math.min(dep, arr), dep, at: 0, pickup: pickup !== 1, live });
  }
  // Minute-rounded stop times sometimes give consecutive stops the same time.
  // Reserve travel time without changing any published board departure.
  for (let i = calls.length - 2; i >= 0; i--) {
    const c = calls[i],
      after = calls[i + 1];
    if (!c.stop) c.dep = c.arr = after.arr - 75000;
    if (!after.stop) after.dep = after.arr = c.dep + 75000;
  }
  return calls;
}
const data = new Map<Operator, Schedule>();
function load(op: Operator) {
  if (!data.has(op))
    data.set(op, JSON.parse(gunzipSync(readFileSync(new URL('./' + op + '.json.gz', import.meta.url))).toString()));
  return data.get(op)!;
}
const paths = new Map<string, PathPoint[]>();
function journey(schedule: Schedule, trip: Trip, calls: Call[]): Journey | undefined {
  const [id, , key, line, destination] = trip;
  if (!paths.has(key)) paths.set(key, measure(schedule.shapes[key] ?? []));
  const path = paths.get(key)!;
  if (path.length < 2) return;
  let min = 0;
  for (const c of calls) {
    if (!c.stop) {
      c.at = min ? path[path.length - 1][2] : 0;
      continue;
    }
    const target: XY = [1110, -180];

    const hit = project(path, target, min);
    if (hit < 0) return;
    c.at = hit;
    min = hit + 1;
  }
  for (let i = calls.length - 2; i >= 0; i--) {
    const c = calls[i],
      after = calls[i + 1];
    if (c.dep >= after.arr) {
      c.dep = after.arr - Math.max(2500, (after.at - c.at) * 75);
      c.arr = Math.min(c.arr, c.dep - 3000);
    }
  }
  // Clipping a loop that exits the region can introduce an artificial chord.
  // Never run a vehicle across that gap.
  if (
    path.some(
      (p, i) =>
        i > 0 && p[2] - path[i - 1][2] > 600 && p[2] > calls[0].at && path[i - 1][2] < calls[calls.length - 1].at,
    )
  )
    return;
  return { id, train: true, line, destination, calls, path };
}
export function timetable(now: number, stop?: string) {
  const result: Movements = { at: now, journeys: [], sources: [] };
  const station: NonNullable<Movements['station']> = [];
  const departures: { route: string; headsign: string; t: number; basis: string; color: string; minutes: number }[] =
    [];
  for (const op of operators) {
    const train = op === 'nmbssncb';
    // The map still serves both operators. Only trains move in the street game.
    if (!stop && !train) continue;
    if (stop && !stop.startsWith(op + '.')) continue;
    const schedule = load(op);
    result.sources.push((train ? 'NMBS-SNCB' : 'De Lijn') + ' – Open Data – ' + schedule.version);
    for (const offset of [-1, 0, 1]) {
      const date = serviceDay(now, offset);
      const active = new Set(Object.keys(schedule.calendar).filter((k) => runs(schedule.calendar[k], date)));
      for (const trip of schedule.trips) {
        if (!active.has(trip[1])) continue;
        const times = trip[5];
        const change = changes[op].get(normalize(trip[0]) + date.key) ?? changes[op].get(normalize(trip[0]));
        const current = change && change.expires > now ? change.update : undefined;
        if (
          !current &&
          (date.base + times[0][1] * 1000 > now + 3600000 || date.base + times[times.length - 1][2] * 1000 < now - 5000)
        )
          continue;
        const calls = adjusted(trip, date.base, current);
        if (calls.length < 2 || !calls.some((c) => c.stop)) continue;
        if (stop) {
          for (const c of calls)
            if (
              c.stop === stop.replace(op + '.', 'gs:' + op + ':') &&
              c.pickup &&
              c.dep >= now &&
              c.dep <= now + 3600000
            ) {
              departures.push({
                route: trip[3],
                headsign: [trip[3], trip[4]].filter(Boolean).join(' · '),
                t: c.dep,
                basis: c.live ? 'estimated' : 'scheduled',
                color: train ? '#2378b5' : '#dca800',
                minutes: Math.ceil((c.dep - now) / 60000),
              });
            }
          continue;
        }
        // Preserve the published times before the movement model adjusts
        // rounded calls for travel. The concourse board combines platforms.
        for (const c of calls) {
          const platform = /^gs:nmbssncb:8833001_(\d+)$/.exec(c.stop)?.[1];
          if (platform && c.pickup && c.dep >= now && c.dep <= now + 3600000)
            station.push({ time: c.dep, line: trip[3], destination: trip[4], platform, estimated: c.live });
        }
        if (calls[0].arr > now + 60000 || calls[calls.length - 1].dep < now) continue;
        const j = journey(schedule, trip, calls);
        if (j) result.journeys.push(j);
      }
    }
  }
  if (!stop) result.station = station.sort((a, b) => a.time - b.time).slice(0, 10);
  return { result, departures: departures.sort((a, b) => a.t - b.t).slice(0, 9) };
}
export const movements = () => timetable(Date.now()).result;
