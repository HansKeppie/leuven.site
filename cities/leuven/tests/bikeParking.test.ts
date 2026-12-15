import { expect, it } from 'vitest';
import { canRemount, cycleMotion, dismount, parkBike } from '../../../web/src/game/cycling.ts';
import { doorstep, shopWorld, venues } from '../../../web/src/game/venues.ts';
import { playableGrid } from './playableGrid.ts';

const level = () => 0;

it('keeps the original frame and pedal positions while the player walks into Boekarest', () => {
  const nav = playableGrid();
  const shop = venues[0];
  const p = shopWorld(shop, shop.door - 0.78, 5.5);
  const bike = { ...cycleMotion(shop.yaw), turn: 0.2, bank: 0.1, wheel: 1.4, crank: 0.72 };
  const parked = parkBike(p, bike);
  const stop = dismount(nav, level, p, bike.yaw)!;
  Object.assign(p, doorstep(shop, -1.11));
  expect(parked).toMatchObject({
    ...shopWorld(shop, shop.door - 0.78, 5.5),
    bike: { turn: 0, bank: 0, wheel: 1.4, crank: 0.72, yaw: shop.yaw },
  });
  expect(canRemount(nav, level, p, parked)).toBe(false);
  expect(canRemount(nav, level, stop, parked)).toBe(true);
});

it('requires a clear path back and room for both tyres after a vehicle moves in', () => {
  const parked = parkBike({ x: 0, z: 0 }, cycleMotion(0));
  const person = { x: 1.2, z: 0 };
  const open = { positionOpen: () => true };
  expect(canRemount(open, level, person, parked)).toBe(true);
  expect(canRemount(open, level, { x: 2, z: 0 }, parked)).toBe(false);
  expect(canRemount(open, x => x > 0.6 ? 1 : 0, person, parked)).toBe(false);
  expect(canRemount({ positionOpen: p => Math.abs(p.x - 0.6) > 0.1 }, level, person, parked)).toBe(false);
  expect(canRemount({ positionOpen: p => p.z > -0.5 }, level, person, parked)).toBe(false);
});
