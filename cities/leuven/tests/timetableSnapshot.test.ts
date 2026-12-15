import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { timetable } from '../adapters/transit/_schedule.ts';
import { busStop, morning, timetableCalls } from '../bake/timetable-calls.ts';

const baseline = readFileSync(new URL('./fixtures/timetable-current.txt', import.meta.url), 'utf8');
const date = baseline.split('\n')[0];

it('matches published calls for ' + date + ' at J.Stasstraat and all Leuven rail platforms', () => {
  const { text } = timetableCalls(date);
  expect(text, 'Review changed calls before updating timetable-current.txt (TRANSIT.md)').toBe(baseline);
});

it('includes the sampled calls and other Leuven bus stops in the full service day', () => {
  const full = new Set(timetableCalls(date, true).text.trim().split('\n'));
  for (const row of baseline.trim().split('\n')) expect(full.has(row), row).toBe(true);
  expect([...full].some((row) => row.includes('gs:delijn:') && !row.includes(busStop))).toBe(true);
});

it('serves the current bus and train boards and places each displayed train at its platform', () => {
  const { day } = timetableCalls(date);
  const now = day.base + morning * 1000;
  const bus = timetable(now, busStop.replace('gs:delijn:', 'delijn.')).departures;
  expect(bus.length).toBeGreaterThan(0);
  const station = timetable(now).result.station!;
  expect(station.length).toBeGreaterThan(0);
  for (const { line, destination, platform, time } of station) {
    const id = '8833001_' + platform;
    const label = [date, line, destination, 'platform ' + platform, new Date(time).toISOString()].join(' · ');
    const board = timetable(now, 'nmbssncb.' + id).departures;
    expect(board.some((d) => d.t === time && d.route === line && d.headsign.endsWith(destination)), label).toBe(true);
    const trains = timetable(time).result.journeys;
    expect(trains.some((j) => j.line === line && j.destination === destination &&
      j.calls.some((c) => c.stop === 'gs:nmbssncb:' + id && c.dep === time)), label).toBe(true);
  }
});

it('rejects invalid dates and empty service days instead of accepting an empty baseline', () => {
  expect(() => timetableCalls('20260230')).toThrow('Invalid service date');
  expect(() => timetableCalls('19000101')).toThrow(/No delijn calls/);
});
