import { expect, it } from 'vitest';
import { chipShop } from '../../../shared/pepas.ts';
import { deWerf } from '../../../shared/werf.ts';
import { FriesDelivery, noor, underRoof } from '../../../web/src/game/friesDelivery.ts';
import { walkingRoute } from '../../../web/src/game/walkingRoute.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();

it('reaches Noor from the door on the street grid with hot fries at a run and warm fries on foot', () => {
  const route = walkingRoute(nav, chipShop.exit, noor);
  let step = route.next();
  while (!step.done) step = route.next();
  if (!step.value) throw Error('Missing pedestrian route');
  const points = step.value;
  const length = points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.z - points[i].z), 0);
  expect(length).toBeGreaterThan(110);
  expect(nav.positionOpen(noor)).toBe(true);
  for (const [speed, result] of [
    [6.8, 'hot'],
    [2.45, 'warm'],
  ] as const) {
    const run = new FriesDelivery();
    run.collect(true);
    expect(run.advance(nav, noor, true, run.pin, length / speed, 0)).toBe(result);
    expect(run.pin).toBeUndefined();
    expect(run.advance(nav, noor, true, noor, 0, 0)).toBeUndefined();
  }
});

it('cools in the open rain but stays sheltered under both roofs and pauses with the game', () => {
  const run = new FriesDelivery();
  run.collect(true);
  expect(underRoof(chipShop.entry)).toBe(true);
  expect(underRoof(noor)).toBe(true);
  expect(underRoof(deWerf.point(-1, 1.65))).toBe(false);
  run.advance(nav, chipShop.entry, true, run.pin, 9, 1);
  expect(run.heat).toBeCloseTo(0.9);
  run.advance(nav, deWerf.point(-1, 1.4), true, run.pin, 9, 1);
  expect(run.heat).toBeCloseTo(0.8);
  run.advance(nav, chipShop.exit, true, run.pin, 9, 1);
  expect(run.heat).toBeCloseTo(0.63);
  run.advance(nav, chipShop.exit, true, run.pin, 0, 1);
  expect(run.heat).toBeCloseTo(0.63);
  run.advance(nav, chipShop.exit, true, run.pin, 40, 1);
  expect(run.heat).toBe(0);
  expect(run.advance(nav, noor, true, run.pin, 1, 0)).toBe('cold');
  run.collect(false);
  run.advance(nav, chipShop.exit, true, run.pin, 600, 1);
  expect(run.heat).toBe(1);
  expect(run.advance(nav, noor, true, run.pin, 1, 0)).toBe('delivered');
});

it('requires a clear approach on foot and releases the destination on cancellation', () => {
  const run = new FriesDelivery();
  run.collect(true);
  const wall = { positionOpen: () => false };
  expect(run.advance(wall, deWerf.point(2, 2.4), true, run.pin, 1, 0)).toBeUndefined();
  expect(run.advance(nav, noor, false, run.pin, 1, 0)).toBe('cancelled');
  expect(run.pin).toBeUndefined();
  run.collect(true);
  expect(run.advance(nav, noor, true, undefined, 1, 0)).toBe('cancelled');
  expect(run.pin).toBeUndefined();
});
