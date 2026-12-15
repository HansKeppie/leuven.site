// Print comparable GTFS calls without rewriting the baked schedules or test baseline.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import type { Operator } from '../adapters/transit/_boards.ts';
import { runs, serviceDay } from '../adapters/transit/_schedule.ts';
import { load } from '../adapters/transit/_timetableData.ts';

type Index = Record<Operator, { version: string; stops: Record<string, [string, number, number, string]> }>;
export const busStop = 'gs:delijn:303058'; // Leuven J.Stasstraat
export const morning = 8 * 3600;

function clock(seconds: number) {
  // Keep the operator's 24:xx and 25:xx service times on the original day.
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0')).join(':');
}

export function timetableCalls(key: string, full = false) {
  const match = /^(\d{4})(\d\d)(\d\d)$/.exec(key);
  if (!match) throw Error('Expected service date YYYYMMDD');
  const day = serviceDay(Date.UTC(+match[1], +match[2] - 1, +match[3], 12));
  if (day.key !== key) throw Error('Invalid service date ' + key);
  const index: Index = JSON.parse(gunzipSync(readFileSync(new URL('../adapters/transit/stops.json.gz', import.meta.url))).toString());
  const lines = [day.key];
  for (const op of ['delijn', 'nmbssncb'] as const) {
    const schedule = load(op);
    if (schedule.version !== index[op].version) throw Error(op + ' stop index and timetable versions differ');
    lines.push(op + ' ' + schedule.version);
    const calls: string[] = [];
    for (const [, service, , route, destination, times] of schedule.trips) {
      if (!runs(schedule.calendar[service], day)) continue;
      for (const [stop, arrival, departure, pickup] of times) {
        if (!stop) continue; // Virtual entry and exit on the rail approaches.
        const details = index[op].stops[stop];
        if (!details) throw Error('Missing stop ' + stop + ' on ' + route + ' to ' + destination);
        if (!full && (departure < morning || departure >= morning + 1800 || (op === 'delijn' && stop !== busStop))) continue;
        const [name, , , platform] = details;
        const place = platform ? name + ' / ' + platform : name;
        calls.push([clock(departure), clock(arrival), stop, place, route, destination, 'pickup=' + pickup].join(' | '));
      }
    }
    if (!calls.length) throw Error('No ' + op + ' calls for ' + key + ' in the selected window');
    // Sorting the printed fields keeps duplicates but ignores trip ID churn and archive row order.
    lines.push(...calls.sort());
  }
  return { day, text: lines.join('\n') + '\n' };
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const [key, option, ...extra] = process.argv.slice(2);
  if (!key || (option && option !== '--full') || extra.length) throw Error('Usage: timetable-calls.ts YYYYMMDD [--full]');
  process.stdout.write(timetableCalls(key, option === '--full').text);
}
