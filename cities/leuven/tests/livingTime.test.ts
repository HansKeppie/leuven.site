import { it, expect } from 'vitest';
import { activityLevels, streetDay, moisture, rainLevel } from '../../../web/src/game/livingTime.ts';
const monday = Date.UTC(2026, 11, 14, 9);
it('follows Brussels midnight and the market calendar', () => {
  expect(streetDay(monday - 10 * 3600000).dow).toBe(1);
  const at = (d: number, hour: number) => activityLevels(Date.UTC(2026, 11, d), hour, 0);
  expect(at(12, 21).market).toBe('open');
  expect(at(25, 8).market).toBeNull();
  expect(at(12, 18).dark).toBe(true);
  expect(activityLevels(Date.UTC(2026, 5, 12), 18, 0).dark).toBe(false);
  const friday = (hour: number) => activityLevels(Date.UTC(2026, 10, 20), hour, 0).market;
  expect([5, 6, 7, 12, 13, 15].map(friday)).toEqual([null, 'crates', 'open', 'open', 'crates', null]);
});
it('lets paving dry over minutes', () => {
  const rain = rainLevel({ wx: 'rain', precipMmH: 5 });
  const wet = moisture(0, rain, 8);
  expect(wet).toBeGreaterThan(0.9);
  expect(moisture(wet, 0, 60)).toBeGreaterThan(0.5);
  expect(moisture(wet, 0, 900)).toBeLessThan(0.02);
});
