import { expect, it } from 'vitest';
import { clearPath } from '../../../shared/game.ts';
import { onFinsePiste } from '../../../shared/finse.ts';
import {
  rugbyPoint,
  tennisPoint,
  tennisRide,
  rugby,
  rugbyGoals,
  tennis,
  clayRows,
  southernClay,
  southernGround,
  pitchTrees,
} from '../../../shared/southernGrounds.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
it('links the three tennis gates to the path while keeping the perimeter and nets solid', () => {
  expect(southernClay.filter((p) => p.name === 'Tennisnet')).toHaveLength(3);
  for (const v of clayRows) {
    const approach = tennisPoint(20.1 - 0.102 * v, v);
    expect(clearPath(nav, approach, tennisPoint(1, v))).toBe(true);
    for (const u of [-tennis.half, 0]) expect(nav.positionOpen(tennisPoint(u, v))).toBe(false);
    for (const side of [-1, 1]) expect(nav.positionOpen(tennisPoint(tennis.half, v + side * 2))).toBe(false);
  }
});
it('cycles the perimeter to the De Nayer junction with room to steer', () => {
  for (const offset of [-0.54, 0, 0.54])
    for (const [i, [u, v]] of tennisRide.slice(1).entries()) {
      const [x, z] = tennisRide[i];
      expect(clearPath(nav, tennisPoint(x + offset, z + offset), tennisPoint(u + offset, v + offset)), String(i)).toBe(
        true,
      );
    }
  for (const [x, z] of pitchTrees) {
    expect(onFinsePiste(x, z, 0.65)).toBe(false);
    expect(southernGround(x, z)).toBeUndefined();
  }
});
it('keeps the posts on the goal lines with the grass and touchlines open', () => {
  expect(Math.hypot(rugbyGoals[0].x - rugbyGoals[1].x, rugbyGoals[0].z - rugbyGoals[1].z)).toBeCloseTo(90.7);
  for (const v of [-rugby.length / 2, rugby.length / 2]) {
    for (const side of [-1, 1]) {
      expect(nav.positionOpen(rugbyPoint(side * 2.8, v))).toBe(false);
      const p = rugbyPoint(side * (rugby.width / 2 - 0.05), v * 0.999);
      expect(southernGround(p.x, p.z)).toBe('grass');
      expect(onFinsePiste(p.x, p.z)).toBe(false);
    }
    expect(clearPath(nav, rugbyPoint(0, 0), rugbyPoint(0, v * 1.04))).toBe(true);
  }
  for (const u of [-rugby.width / 2, rugby.width / 2])
    expect(clearPath(nav, rugbyPoint(u, -45), rugbyPoint(u, 45))).toBe(true);
});
