import { expect, it } from 'vitest';
import { bellListener, canStepAside } from '../../../web/src/game/bikeBell.ts';
import { cycleMotion } from '../../../web/src/game/cycling.ts';
import { Path } from '../../../web/src/game/routes.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
const rider = { x: 43.5, z: 69.03 };
const bike = cycleMotion(-Math.PI / 2);
const path = new Path([[39, 69.6], [60, 69.6]]);
function walker(at: number) {
  const root = { visible: true, position: path.at(at) };
  return { kind: 'walking', root, path, direction: 1, at, side: 0 };
}

it('warns just the closest visible walker ahead of the rider at Grote Markt', () => {
  const nearest = walker(12), far = walker(14);
  const crowd = [far, walker(4), { ...walker(9), kind: 'cycling' }, nearest];
  expect(bellListener(rider, bike, nav, crowd)).toBe(nearest);
  expect(bellListener(rider, bike, nav, crowd.reverse())).toBe(nearest);
  nearest.root.visible = false;
  expect(bellListener(rider, bike, nav, crowd)).toBe(far);
  expect(bellListener(rider, bike, nav, [walker(19)])).toBeUndefined();
});

it('checks the footfall and shoulder on both sides of the route', () => {
  const person = walker(12);
  for (const sign of [-1, 1]) {
    expect(canStepAside(person, 12.13, sign * 0.16, (q) => nav.positionOpen(q))).toBe(true);
    // A small fixture between the old and new position, with both ends clear.
    expect(canStepAside(person, 12.13, sign * 0.16, (q) =>
      Math.hypot(q.x - 51.065, q.z - 69.6 - sign * 0.08) > 0.04)).toBe(false);
    expect(canStepAside(person, 12.13, sign * 0.16, (q) => Math.abs(q.z - 69.6) < 0.3)).toBe(false);
  }
});

it('leaves the Diestsestraat walker on the original line beside the wall', () => {
  const x = 496.095, z = -107.09, h = 2.08846;
  const lane = new Path([[x, z], [x + Math.sin(h), z + Math.cos(h)]]);
  const person = { path: lane, at: 0, direction: 1, side: 0 };
  expect(nav.positionOpen(lane.at(0))).toBe(true);
  // Also exercise the wall when running with just the coarse navigation grid.
  const obstacle = (p: { x: number; z: number }) => nav.positionOpen(p) && p.x < 496.2;
  expect(canStepAside(person, 0.04, 0.08, obstacle)).toBe(false);
  expect(person.side).toBe(0);
});
