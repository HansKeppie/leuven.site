import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { Operator } from './_boards.ts';

// The compact timetable format written by bake/timetable.py.
export type XY = [number, number];
export type Calendar = [start: string, end: string, weekdays: string, exceptions: Record<string, number>];
type StopTime = [stop: string, arrival: number, departure: number, pickup: number];
export type Trip = [id: string, service: string, shape: string, line: string, destination: string, calls: StopTime[]];
export type Schedule = {
  version: string;
  trips: Trip[];
  calendar: Record<string, Calendar>;
  shapes: Record<string, XY[]>;
};

const data = new Map<Operator, Schedule>();
export function load(op: Operator) {
  if (!data.has(op))
    data.set(op, JSON.parse(gunzipSync(readFileSync(new URL('./' + op + '.json.gz', import.meta.url))).toString()));
  return data.get(op)!;
}
