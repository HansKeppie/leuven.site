import { expect, it } from 'vitest';
import { moveRunner, type Point } from '../../../shared/game.ts';
import { waferPickup, WaferDelivery } from '../../../web/src/game/waferDelivery.ts';
import { walkingRoute } from '../../../web/src/game/walkingRoute.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();

it('follows the walking grid to the cone and returns to the station', () => {
  const run = new WaferDelivery();
  const player = { ...waferPickup, velocity: 0, pitch: 0, riding: false };
  run.collect();
  function visit(target: Point) {
    const route = walkingRoute(nav, { ...player }, target);
    let step = route.next();
    while (!step.done) step = route.next();
    if (!step.value) throw Error('Missing pedestrian route');
    let metres = 0;
    for (const point of step.value) {
      const yaw = Math.atan2(player.x - point.x, player.z - point.z);
      let left = Math.hypot(player.x - point.x, player.z - point.z);
      metres += left;
      while (left > 0.0001) {
        const d = Math.min(0.1, left);
        moveRunner(nav, player, { forward: 1, strafe: 0, sprint: false, yaw, pitch: 0 }, d / 2.45);
        left -= d;
      }
      expect(Math.hypot(player.x - point.x, player.z - point.z)).toBeLessThan(0.03);
    }
    expect(metres).toBeGreaterThan(650);
    return run.advance(nav, player, true, run.pin);
  }
  expect(visit(run.pin!)).toBe('delivered');
  expect(visit(run.pin!)).toBe('complete');
  expect(run.pin).toBeUndefined();
});

it('tolerates a detour, cancels on boarding or replacing the marker and restarts cleanly', () => {
  const run = new WaferDelivery();
  run.collect();
  const cone = run.pin!;
  const wrongTurn = { x: 1020, z: -190 };
  expect(run.advance(nav, wrongTurn, true, cone)).toBeUndefined();
  expect(run.pin).toBe(cone);
  expect(run.advance(nav, cone, false, cone)).toBe('cancelled');
  expect(run.pin).toBeUndefined();
  run.collect();
  expect(run.advance(nav, cone, true, { ...cone, name: 'Another outing' })).toBe('cancelled');
  run.collect();
  run.cancel();
  expect(run.advance(nav, cone, true, cone)).toBeUndefined();
  run.collect();
  expect(run.advance(nav, cone, true, cone)).toBe('delivered');
  expect(run.advance(nav, cone, true, run.pin)).toBeUndefined();
});

it('receipts include detours on each leg and discard unfinished trips', () => {
  const run = new WaferDelivery();
  run.collect();
  const cone = run.pin!;
  const detour = { x: 1010, z: -146 };
  run.advance(nav, detour, true, cone, 5);
  run.advance(nav, detour, true, cone, 0);
  expect(run.receipt.total).toBe(5);
  run.cancel();
  expect(run.receipt.total).toBe(0);
  run.collect();
  run.advance(nav, detour, true, cone, 5);
  expect(run.advance(nav, cone, true, cone, 718.6)).toBe('delivered');
  run.advance(nav, detour, true, run.pin, 740.6);
  expect(run.advance(nav, waferPickup, true, run.pin, 5)).toBe('complete');
  expect(run.receipt).toEqual({ outward: 724, inward: 746, total: 1470 });
  run.collect();
  expect(run.receipt).toEqual({ outward: 0, inward: 0, total: 0 });
  run.advance(nav, cone, true, cone, 722);
  expect(run.advance(nav, detour, false, run.pin, 85)).toBe('cancelled');
  expect(run.receipt.total).toBe(0);
});
