import { expect, it } from 'vitest';
import { clearPath } from '../../../shared/game.ts';
import { hartPoint, hartSurface } from '../../../shared/heiligHart.ts';
import {
  gatePoint,
  schoolApproach,
  schoolBikes,
  schoolWalk,
  shelterRows,
  hertogSites,
} from '../../../shared/hertogstraat.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
it('reaches the south straight from the opposite pavement and returns through the same gate', () => {
  for (const [i, p] of schoolWalk.slice(1).entries()) {
    const from = schoolWalk[i];
    expect(schoolApproach(from.x, from.z)).toBe(i < 3 ? 'Hertogstraat' : 'Heilig Hartinstituut');
    expect(clearPath(nav, from, p), String(i)).toBe(true);
    expect(clearPath(nav, p, from), String(i)).toBe(true);
  }
  const end = schoolWalk[schoolWalk.length - 1];
  expect(hartSurface(end.x, end.z)).toBe('street');
});
it('keeps the foot and cycle entrances separate and open without gaps in the walls', () => {
  for (const along of [-4.6, -3.69, -2.61, -0.69, 0, 0.69])
    expect(clearPath(nav, gatePoint(along, -3), gatePoint(along, 5))).toBe(true);
  for (const side of [-1, 1]) {
    expect(nav.positionOpen(gatePoint(side * 1.14, 3))).toBe(false);
    expect(nav.positionOpen(gatePoint(side * 1.94, 0.5))).toBe(false);
    for (let i = 6; i < 22; i += 0.17) expect(nav.positionOpen(gatePoint(side * i, 0))).toBe(false);
  }
});
it('fits two rows of bikes in each shelter and leaves a walking aisle beside every row', () => {
  expect(hertogSites.filter((s) => s.name === 'Stalling')).toHaveLength(18);
  expect(schoolBikes).toHaveLength(72);
  for (const [, x, z] of schoolBikes) expect(nav.positionOpen({ x, z })).toBe(false);
  for (const { v } of shelterRows) {
    const aisle = v - 3.38;
    expect(clearPath(nav, hartPoint(81.95, aisle), hartPoint(108, aisle)), String(v)).toBe(true);
  }
  expect(clearPath(nav, hartPoint(103, 21.5), hartPoint(103, 37))).toBe(true);
  expect(clearPath(nav, hartPoint(108, 38), hartPoint(108, 65))).toBe(true);
});
