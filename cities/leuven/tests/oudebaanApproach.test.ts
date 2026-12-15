import { expect, it } from 'vitest';
import { approachParts, approachPoint, openDrives, north, south } from '../../../shared/oudebaanApproach.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { clearPath } from '../../../shared/game.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
it('leaves 23 open entrances on both sides of Oudebaan and keeps masonry, gates and hedges solid', () => {
  expect(openDrives).toHaveLength(23);
  for (const { side, along } of openDrives) {
    // Leave room either side of the centreline. Some aprons stop at a garage.
    for (const offset of [-0.42, 0, 0.42]) {
      const a = approachPoint(side, along + offset, -1.2);
      const b = approachPoint(side, along + offset, 4.5);
      expect(clearPath(nav, a, b), JSON.stringify(a)).toBe(true);
      for (let d = 0.55; d <= 4.5; d += 0.22) {
        const { x, z } = approachPoint(side, along + offset, d);
        expect(oudebaanSurface(x, z)).toBe('path');
      }
    }
  }
  for (const { kind, x, z, angle, w } of approachParts) {
    for (const f of [-0.38, 0, 0.38])
      expect(
        nav.positionOpen({ x: x + w * f * Math.cos(angle), z: z + w * f * Math.sin(angle) }),
        kind + ' at ' + x,
      ).toBe(false);
  }
  for (const side of [north, south]) {
    expect(clearPath(nav, approachPoint(side, 1, -1.04), approachPoint(side, 147, -1.04))).toBe(true);
  }
  for (const [x, z] of [
    [4146, 2017],
    [4234, 2012],
    [4161, 2031],
    [4179, 2032],
  ])
    expect(nav.positionOpen({ x, z })).toBe(false);
  expect(oudebaanSurface(4197, 2013)).toBe('grass');
  expect(oudebaanSurface(4143.02, 2023.31)).toBe('street');
});
it('connects the garden paths to the door bays along the front walls', () => {
  for (const [side, along, depth] of [
    [north, 10.36, 7.18],
    [north, 23.46, 6.35],
    [north, 32.16, 6.82],
    [north, 67.06, 6],
    [north, 79.31, 7.63],
    [north, 98.52, 9.94],
    [south, 10.36, 6.4],
    [south, 22.76, 7.17],
    [south, 33.49, 7.65],
    [south, 44, 8.13],
    [south, 60.82, 1.09],
    [south, 81.29, 1.02],
    [south, 100.85, 9.73],
    [south, 115.78, 6.86],
    [south, 133.93, 9.38],
  ]) {
    const p = approachPoint(side, along, depth - 0.45);
    expect(oudebaanSurface(p.x, p.z)).toBe('path');
  }
});
