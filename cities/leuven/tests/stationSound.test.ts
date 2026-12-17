import { expect, it } from 'vitest';
import { stationArch, ticketHallCover } from '../../../web/src/engine/rainCover.ts';

function mix(depth: number, offset = 0) {
  const { x, z, yaw } = stationArch;
  return ticketHallCover(x - Math.sin(yaw) * depth + Math.cos(yaw) * offset,
    z - Math.cos(yaw) * depth - Math.sin(yaw) * offset);
}

it('crossfades in either direction and stays still at the arch', () => {
  const values = [-1, 0, .75, 1, 2.1, 6].map(d => mix(d));
  expect(values).toEqual(values.slice().sort((a,b) => a-b));
  expect(values[0]).toBe(0);
  expect(values[2]).toBeCloseTo(.5);
  expect(values[4]).toBe(1);
  expect(values[5]).toBe(1);
  expect(mix(0)).toBe(values[1]);
  expect(mix(.01) - mix(-.01)).toBeLessThan(.015);
});

it('leaves the square, outer walls, platforms and other streets open', () => {
  expect(mix(-3)).toBe(0);
  expect(mix(6, -9.1)).toBe(0);
  expect(mix(6, 9.1)).toBe(0);
  expect(mix(12)).toBe(0);
  expect(ticketHallCover(1085.8, -174.33)).toBe(0);
  expect(ticketHallCover(48.2, 97.5)).toBe(0);
});
