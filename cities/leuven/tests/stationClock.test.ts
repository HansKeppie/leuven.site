import { expect, it } from 'vitest';
import { stationClockHeight, stationFront } from '../../../web/src/game/leuvenLandmarks.ts';
import { stationHall } from '../../../web/src/game/martelarenplein.ts';

it('fits one luminous face behind the clock markings in the station pediment', () => {
  const hall = stationHall(), facade = stationFront(22.32, 2, 3, true);
  const { position, finishKind } = hall.attributes;
  const rim: number[] = [];
  let front = 0;
  for (let i = 0; i < finishKind.count; i++) {
    if (finishKind.getX(i) !== 2) continue;
    const r = Math.hypot(position.getX(i), position.getY(i) - stationClockHeight);
    if (r > 0.001) rim.push(r);
    front = Math.max(front, position.getZ(i));
  }
  expect(Math.min(...rim)).toBeCloseTo(0.92);
  expect(Math.max(...rim)).toBeCloseTo(0.92);
  expect(front).toBeCloseTo(0.94);
  const marks = facade.attributes.position;
  const minutes = new Set<number>();
  for (let i = 0; i < marks.count; i++) {
    const x = marks.getX(i), y = marks.getY(i) - stationClockHeight;
    if (marks.getZ(i) <= front || Math.abs(Math.hypot(x, y) - 0.86) > 0.005) continue;
    minutes.add((60 + Math.round(30 * Math.atan2(x, y) / Math.PI)) % 60);
  }
  expect(minutes.size).toBe(60);
  hall.dispose();
  facade.dispose();
});
