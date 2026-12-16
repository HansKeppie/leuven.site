import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { fieldPoint } from '../../../shared/arenaField.ts';
import {
  barHeight,
  barZ,
  judgePlant,
  landing,
  mat,
  nearRunway,
  plantTime,
  runway,
  shaft,
  takeoff,
  vaultFrame,
  windowSize,
} from '../../../web/src/game/vaultMotion.ts';

it('offers the event on the approach and leaves the track and neighbouring equipment alone', () => {
  expect(nearRunway(runway)).toBe(true);
  expect(nearRunway(fieldPoint(mat, 0, 6))).toBe(true);
  expect(nearRunway(fieldPoint(mat, 4, 10))).toBe(false);
  expect(nearRunway(fieldPoint(mat, 0, 53))).toBe(false);
  expect(nearRunway(mat)).toBe(false);
});
it('keeps both grips on a continuous pole with a fixed arc length during recoil', () => {
  const base = new Vector3(0, 0, 5.29);
  for (const grip of [new Vector3(0, 2.26, 7.44), new Vector3(0, 3.8, 6.6), new Vector3(0, 4.34, 5.29)]) {
    const arc = shaft(base, grip, 1);
    expect(arc(0).distanceTo(base)).toBeLessThan(1e-6);
    expect(arc(1).distanceTo(grip)).toBeLessThan(1e-6);
    let length = 0;
    for (let i = 0; i < 32; i++) length += arc(i / 32).distanceTo(arc((i + 1) / 32));
    expect(length).toBeCloseTo(4.34, 2);
  }
});
it.each([0, 1, 2, 3, 4])('matches the green window, bar and landing at level %i', (level) => {
  const w = windowSize(level);
  expect(judgePlant(level, plantTime - w - 0.01).timing).toBe('Too early');
  expect(judgePlant(level, plantTime + w + 0.01).timing).toBe('Too late');
  expect(judgePlant(level).clear).toBe(false);
  for (const press of [undefined, plantTime - w + 0.005, plantTime, plantTime + w - 0.005]) {
    const frame = (t: number) => vaultFrame(takeoff + t, level, press);
    expect(frame(0).z).toBeGreaterThan(barZ);
    expect(frame(0.91).angle).toBeLessThan(-2.8);
    const high = frame(1.18);
    expect(Math.abs(high.z - barZ)).toBeLessThan(0.1);
    expect(high.height > barHeight(level)).toBe(press !== undefined);
    expect(high.result.clear).toBe(press !== undefined);
    expect(frame(landing).height).toBeCloseTo(1.08);
    expect(frame(landing).z).toBeLessThan(3);
    expect(frame(landing).angle).toBeCloseTo(-1.5 * Math.PI);
  }
});
