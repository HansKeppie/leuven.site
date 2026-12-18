import { expect, it } from 'vitest';
import { musselRoom as room, valckPlan as plan } from '../../../shared/valck.ts';
import { playableGrid } from './playableGrid.ts';

const grid = playableGrid();
const line = (p: { x: number; z: number }) => {
  const { u, d } = room.local(p);
  return u + plan.door + d * plan.skew;
};
it.each([15, 30, 60])(
  'keeps the player opposite the same bouquet after holding forward into the bar at %i Hz',
  (hz) => {
    const start = room.at(0.08, plan.tables[1]),
      next = room.at(0.08, plan.tables[1] - 1);
    const p = { ...start };
    const dx = ((next.x - p.x) * 4.1) / hz,
      dz = ((next.z - p.z) * 4.1) / hz;
    for (let turn = 0; turn < 4; turn++) {
      for (let i = 0; i < hz * 3; i++) room.walk(grid, p, dx, dz);
      expect(line(p)).toBeCloseTo(0.08, 5);
      expect(room.local(p).d).toBeCloseTo(plan.counter + 0.46, 5);
      room.walk(grid, p, start.x - p.x, start.z - p.z);
      expect(line(p)).toBeCloseTo(0.08, 5);
      expect(room.local(p).d).toBeCloseTo(plan.tables[1], 5);
    }
  },
);
it('keeps deliberate sideways movement at the counter without adding a sideways step to a perpendicular approach', () => {
  const p = room.at(0.04, -9.41);
  const along = room.at(0.04, -10.51);
  room.walk(grid, p, along.x - p.x, along.z - p.z);
  const a = room.at(0, -9.2),
    b = room.at(0.463, -9.2);
  room.walk(grid, p, b.x - a.x, b.z - a.z);
  expect(line(p)).toBeCloseTo(0.503, 5);
  const before = room.local(p);
  const normal = room.point(before.u, before.d - 0.66);
  room.walk(grid, p, normal.x - p.x, normal.z - p.z);
  expect(room.local(p).u).toBeCloseTo(before.u, 5);
  expect(room.local(p).d).toBeCloseTo(before.d, 5);
});
