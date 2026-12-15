import { expect, it, vi } from 'vitest';
import { recordUpdates, runs, serviceDay, timetable } from '../adapters/transit/_schedule.ts';
import { positionAt, progress } from '../../../shared/streetTransit.ts';
import { fixed } from './fixtures/timetable.ts';

// Exercise the real calendar, boards, vehicle paths and updates without reading operator files.
vi.mock('../adapters/transit/_timetableData.ts', () => ({ load: (op: keyof typeof fixed) => fixed[op] }));

const now = Date.UTC(2026, 11, 14, 7);
it('resolves service days across midnight, DST and holiday exceptions', () => {
  const d = serviceDay(Date.UTC(2026, 11, 14, 23, 10), -1);
  expect(d.key).toBe('20261214');
  expect(d.base + 25 * 3600000).toBe(Date.UTC(2026, 11, 15, 0));
  expect(serviceDay(Date.UTC(2026, 2, 29, 13)).base).toBe(Date.UTC(2026, 2, 28, 22));
  expect(runs(['20261201', '20270101', '1111111', { 20261214: 2 }], d)).toBe(false);
  expect(runs(['', '', '', { 20261214: 1 }], d)).toBe(true);
});
it('carries a 25:00 call into Tuesday and excludes drop-off only stops', () => {
  const afterMidnight = Date.UTC(2026, 11, 14, 23, 45);
  expect(timetable(afterMidnight, 'delijn.303058').departures).toMatchObject([
    { route: 'N', minutes: 15, t: Date.UTC(2026, 11, 15, 0) },
  ]);
  expect(timetable(afterMidnight, 'delijn.303059').departures).toEqual([]);
  expect(timetable(now + 86400000, 'delijn.303058').departures).toEqual([]);
});

it('keeps map bus boards but only runs trains in the streets', () => {
  const { journeys } = timetable(now + 5 * 60000).result;
  expect(journeys.length).toBeGreaterThan(0);
  expect(journeys.every((j) => j.train)).toBe(true);
  expect(timetable(now, 'delijn.303058').departures.some((d) => d.route === '1')).toBe(true);
  const train = journeys.find(
    (j) => j.line === 'S9' && j.calls.some((c) => c.stop.endsWith('8833001_4')),
  )!;
  const call = train.calls[1];
  expect(call.arr).toBe(now + 5 * 60000);
  expect(call.dep).toBe(now + 19 * 60000);
  expect(positionAt(train.path, call.at).x).toBeCloseTo(1104.3, 0);
  expect(positionAt(train.path, progress(train.calls, call.arr - 20000)!.metres).z).toBeLessThan(-410);
});
it('uses the same delay, skip, cancellation and expiry for vehicles and boards', () => {
  const departure = now + 19 * 60000,
    t = now + 6 * 60000,
    stop = 'gs:nmbssncb:8833001_4';
  const list = () => timetable(t).result.journeys;
  const orig = list().find((j) => j.calls.some((c) => c.stop === stop && c.dep === departure))!;
  const trip = { tripId: orig.id, startDate: '20261214' };
  const header = { timestamp: t / 1000 };
  const board = () => timetable(t, 'nmbssncb.8833001_4').departures;
  const match = () => list().find((j) => j.id === orig.id);
  try {
    recordUpdates(
      'nmbssncb',
      { header, entity: [{ tripUpdate: { trip, stopTimeUpdate: [{ stopId: stop, departure: { delay: 120 } }] } }] },
      t,
    );
    expect(match()!.calls.find((c) => c.stop === stop)!.dep).toBe(departure + 120000);
    expect(board().some((d) => d.t === departure + 120000 && d.basis === 'estimated')).toBe(true);
    recordUpdates(
      'nmbssncb',
      { header, entity: [{ tripUpdate: { trip, stopTimeUpdate: [{ stopId: stop, scheduleRelationship: 1 }] } }] },
      t,
    );
    expect(match()).toBeUndefined();
    expect(board().some((d) => d.t === departure && d.route === 'S9')).toBe(false);
    recordUpdates('nmbssncb', { header, entity: [{ tripUpdate: { trip: { ...trip, scheduleRelationship: 3 } } }] }, t);
    expect(match()).toBeUndefined();
    expect(board().some((d) => d.t === departure && d.route === 'S9')).toBe(false);
    expect(timetable(t + 301000).result.journeys.some((j) => j.id === orig.id)).toBe(true);
  } finally {
    recordUpdates('nmbssncb', { header, entity: [] }, t);
  }
});

it('merges station departures across platforms without inventing calls', () => {
  const combined = timetable(now).result.station!;
  expect(combined.length).toBeGreaterThanOrEqual(4);
  expect(combined.length).toBeLessThanOrEqual(10);
  expect(combined).toEqual([...combined].sort((a, b) => a.time - b.time));
  for (const row of combined) {
    expect(row.time).toBeGreaterThanOrEqual(now);
    expect(row.time).toBeLessThanOrEqual(now + 3600000);
    const platform = timetable(now, 'nmbssncb.8833001_' + row.platform).departures;
    expect(platform.some((d) => d.t === row.time && d.route === row.line && d.headsign.endsWith(row.destination))).toBe(
      true,
    );
  }
});
