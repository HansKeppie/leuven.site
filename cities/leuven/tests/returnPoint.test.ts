import { expect, it } from 'vitest';
import { WalkGrid } from '../../../shared/game.ts';
import { canResume, resumeGround, returnPoints } from '../../../web/src/game/returnPoint.ts';

function local(data: string | null = null) {
  return () => ({
    getItem: () => data,
    setItem: (_key: string, value: string) => {
      data = value;
    },
  });
}
const start = { x: 4, z: 5, yaw: -1.5 };

it('keeps only the last outdoor coordinates and heading, with a persistent opt-out', () => {
  const store = local();
  const first = returnPoints(store);
  const player = { ...start, velocity: 15, riding: true };
  first.remember(player);
  player.x = 11;
  const second = returnPoints(store);
  expect(second.saved).toEqual(start);
  second.clear();
  const third = returnPoints(store);
  expect(third.disabled).toBe(true);
  expect(third.saved).toBeUndefined();
  expect(store().getItem()).toBe('off');
  third.remember(player);
  expect(returnPoints(store).saved).toEqual({ ...start, x: 11 });
});

it.each(['{', 'null', '"Grote Markt"', '{"x":0,"z":1}', '{"x":100000,"z":1,"yaw":0}', '{"x":0,"z":1,"yaw":"1"}'])(
  'ignores malformed position %s',
  (raw) => {
    expect(returnPoints(local(raw)).saved).toBeUndefined();
  },
);

it('supports a session when local storage is denied', () => {
  const memory = returnPoints(() => {
    throw Error('private');
  });
  memory.remember(start);
  expect(memory.saved).toEqual(start);
  expect(memory.persistent).toBe(false);
  memory.clear();
  expect(memory.saved).toBeUndefined();
});

it('rechecks the current grid before returning to a position from an earlier visit', () => {
  const grid = new WalkGrid({ x0: 0, z0: 0, step: 1, width: 20, height: 8 }, new Uint8Array(20).fill(255));
  expect(resumeGround(grid, start)).toEqual(start);
  const parked = (p: { x: number; z: number }) => Math.abs(p.x - start.x) < 2.5 && Math.abs(p.z - start.z) < 1.25;
  expect(parked(resumeGround(grid, start, parked))).toBe(false);
  const blocked = grid.withFixtures([{ ...start, radius: 1.6, parts: [] }]);
  const back = resumeGround(blocked, start);
  expect(back).not.toEqual(start);
  expect(canResume(blocked, back)).toBe(true);
  expect(back.yaw).toEqual(start.yaw);
  expect(Math.hypot(back.x - start.x, back.z - start.z)).toBeLessThan(3);
  const trapped = new WalkGrid(grid.grid, new Uint8Array(20));
  expect(resumeGround(trapped, start)).toEqual({ x: 95, z: 73, yaw: 2.22 });
});
