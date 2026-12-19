import { expect, it } from 'vitest';
import { reduceTravelMotion } from '../../../web/src/game/travelMotion.ts';
import { BalloonTour } from '../../../web/src/game/balloon.ts';
import { boardingLawn } from '../../../shared/arenberg.ts';

it('follows device changes until a traveller makes a choice', () => {
  for (const system of [false, true]) {
    expect(reduceTravelMotion('system', system)).toBe(system);
    expect(reduceTravelMotion('motor', system)).toBe(system);
    expect(reduceTravelMotion('corrupt', system)).toBe(system);
    expect(reduceTravelMotion('reduced', system)).toBe(true);
    expect(reduceTravelMotion('full', system)).toBe(false);
  }
});

it('keeps the balloon route and manual view through automatic turns, then resumes without catching up', () => {
  const flight = () => {
    const p = { ...boardingLawn, pitch: 0, riding: false, velocity: 0 };
    const trip = new BalloonTour();
    trip.start(p, 23.61);
    return { p, trip };
  };
  const full = flight(),
    reduced = flight();
  const yaw = reduced.p.yaw - 0.412,
    pitch = reduced.p.pitch + 0.12;
  reduced.p.yaw = yaw;
  reduced.p.pitch = pitch;
  let different = 0;
  for (let i = 0; i < 60 * 52; i++) {
    full.trip.update(full.p, 1 / 60, false, false);
    reduced.trip.update(reduced.p, 1 / 60, false, false, true);
    different = Math.max(different, Math.abs(full.p.yaw - yaw));
  }
  expect(different).toBeGreaterThan(1);
  expect(reduced.p).toEqual({ ...full.p, yaw, pitch });
  expect(reduced.trip.y).toBe(full.trip.y);
  reduced.trip.update(reduced.p, 1 / 60, false, false);
  expect(Math.abs(reduced.p.yaw - yaw)).toBeLessThan(0.01);
  reduced.trip.skip(reduced.p);
  expect(reduced.p.yaw).not.toBe(yaw);
});
