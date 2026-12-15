import { expect, it } from 'vitest';
import { clearPath, type Point } from '../../../shared/game.ts';
import { dismount, mount } from '../../../web/src/game/cycling.ts';
import { playableGrid } from './playableGrid.ts';

const open = { positionOpen: () => true };
const level = () => 0;
const origin = { x: 0, z: 0 };

it('steps away from the station racks in both directions and can immediately ride again', () => {
  const nav = playableGrid();
  const p = { x: 977.748, z: -150.626 };
  const rack = { x: 977.38, z: -152.08 };
  expect(nav.positionOpen(rack)).toBe(false);
  for (const yaw of [0.248 + Math.PI / 2, 0.248 - Math.PI / 2]) {
    expect(mount(nav, p, yaw)).toBe(yaw);
    const stop = dismount(nav, level, p, yaw)!;
    expect(Math.hypot(stop.x - rack.x, stop.z - rack.z)).toBeGreaterThan(2.2);
    expect(clearPath(nav, p, stop, 0.01)).toBe(true);
    expect(mount(nav, stop, yaw)).toBe(yaw);
  }
});

it('prefers the right on open ground, switching to the left for an obstructed toe or heel', () => {
  expect(dismount(open, level, origin, 0)!.x).toBeGreaterThan(0);
  for (const z of [-0.21, 0.14]) {
    const paths = { positionOpen: (p: Point) => Math.hypot(p.x - 0.94, p.z - z) > 0.07 };
    expect(dismount(paths, level, origin, 0)!.x).toBeLessThan(0);
  }
});

it('will not cross an obstacle, step off a ledge or strand one foot above the other', () => {
  const paths = { positionOpen: (p: Point) => Math.abs(Math.abs(p.x) - 0.36) > 0.08 };
  expect(dismount(paths, level, origin, 0)).toBeUndefined();
  expect(dismount(open, x => Math.abs(x) > 0.25 ? -1 : 0, origin, 0)).toBeUndefined();
  expect(dismount(open, x => Math.abs(x) > 0.9 ? -0.3 : 0, origin, 0)).toBeUndefined();
});
