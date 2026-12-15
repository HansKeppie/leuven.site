import { expect, it } from 'vitest';
import { DEPARTURE_FRESHNESS_MS, type Movements } from '../../../shared/streetTransit.ts';
import { leuvenDepartures } from '../../../web/src/game/martelarenplein.ts';
import { recordUpdates, serviceDay, timetable } from '../adapters/transit/_schedule.ts';

const now = Date.UTC(2026, 11, 14, 7, 6);
const source = 'NMBS-SNCB – Open Data – 2026-12-11';
const scheduledTime = now + 10 * 60000;
const estimate = {
  line: 'S9', destination: 'Landen', platform: '4', estimated: true, scheduledTime,
  time: scheduledTime + 2 * 60000, updatedAt: now - 2 * 60000,
};
const feed: Movements = { at: now, sources: [source], journeys: [], station: [estimate] };

it('expires each observation independently of the server response and restores the published order', () => {
  const expiry = estimate.updatedAt + DEPARTURE_FRESHNESS_MS;
  const second = { ...estimate, line: 'IC', estimated: false, time: scheduledTime + 60000 };
  const board = { ...feed, station: [second, estimate] };
  expect(leuvenDepartures(board, expiry - 1)).toEqual({
    rows: [second, estimate], status: 'NMBS-SNCB · Laatste update 08:04',
  });
  const result = leuvenDepartures(board, expiry);
  expect(result.status).toBe('Geen livegegevens · ' + source);
  expect(result.rows.map(({ line, time, estimated }) => [line, time, estimated])).toEqual([
    ['S9', scheduledTime, false], ['IC', second.time, false],
  ]);
  expect(leuvenDepartures(board, scheduledTime + 1).rows).toEqual([second]);
  expect(leuvenDepartures(board, second.time + 1).rows).toEqual([]);
});

it('falls back on a missed poll, never rebrands an estimate, and resumes without mutating the cache', () => {
  expect(leuvenDepartures(feed, now, true).rows[0]).toMatchObject({ time: scheduledTime, estimated: false });
  expect(leuvenDepartures(feed, now).rows).toEqual([estimate]);
  const missing = { ...feed, station: [{ ...estimate, scheduledTime: undefined }] };
  expect(leuvenDepartures(missing, now, true).rows).toEqual([]);
  expect(leuvenDepartures(undefined, now)).toEqual({ rows: [], status: 'Geen livegegevens · NMBS-SNCB' });
  expect(leuvenDepartures({ ...feed, station: [] }, now).rows).toEqual([]);
});

it('carries the observation time and original departure from the train timetable into the Leuven board', () => {
  const initial = timetable(now).result;
  const journey = initial.journeys.find((j) => j.calls.some((c) => c.stop && c.pickup && c.dep > now + 5 * 60000))!;
  const call = journey.calls.find((c) => c.stop)!;
  const platform = call.stop.split('_').at(-1);
  const trip = { tripId: journey.id, startDate: serviceDay(now).key };
  const header = { timestamp: now / 1000 };
  const updatedAt = now - 60000;
  const board = (at: number) => timetable(at).result.station!.find((d) =>
    d.line === journey.line && d.destination === journey.destination && d.platform === platform);
  try {
    recordUpdates('nmbssncb', { header, entity: [{ tripUpdate: {
      trip, timestamp: updatedAt / 1000, stopTimeUpdate: [{ stopId: call.stop, departure: { delay: 120 } }],
    } }] }, now);
    expect(board(now)).toMatchObject({ estimated: true, updatedAt, time: call.dep + 120000, scheduledTime: call.dep });
    expect(board(updatedAt + DEPARTURE_FRESHNESS_MS)).toMatchObject({ estimated: false, time: call.dep });
    recordUpdates('nmbssncb', { header, entity: [{ tripUpdate: {
      trip, stopTimeUpdate: [{ stopId: call.stop, departure: { delay: 60 } }],
    } }] }, now);
    expect(board(now)).toMatchObject({ estimated: true, updatedAt: now, time: call.dep + 60000, scheduledTime: call.dep });
    recordUpdates('nmbssncb', { header, entity: [{ tripUpdate: { trip: { ...trip, scheduleRelationship: 3 } } }] }, now);
    expect(board(now)).toBeUndefined();
  } finally {
    recordUpdates('nmbssncb', { header, entity: [] }, now);
  }
});
