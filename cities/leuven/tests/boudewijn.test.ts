import { expect, it } from 'vitest';
import { clearPath } from '../../../shared/game.ts';
import {
  arenaGate,
  footballGate,
  mellaertspad,
  pathAcross,
  pitchEnds,
  pitchPoint,
  stadiumGoals,
  stadiumSites,
  stadiumSurface,
} from '../../../shared/boudewijn.ts';
import { goalPoint } from '../../../shared/sportkot.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
it('connects Sportpleinpad with Désiré Mellaertsstraat along both sides of the path', () => {
  let distance = 0;
  for (const [i, [u, v]] of mellaertspad.slice(1).entries()) {
    const [a, b] = mellaertspad[i];
    distance += Math.hypot(u - a, v - b);
    for (const offset of [-1.54, 0, 1.54]) {
      expect(clearPath(nav, pitchPoint(a, b + offset), pitchPoint(u, v + offset)), String(i)).toBe(true);
    }
    expect(pathAcross((a + u) / 2)).toBeCloseTo((b + v) / 2);
  }
  expect(distance).toBeCloseTo(245.59, 2);
});

it('keeps the football and athletics gates open with a solid fence on each side', () => {
  for (const [gate, side] of [
    [footballGate, 1],
    [arenaGate, -1],
  ] as const) {
    for (const offset of [-3.6, -1.3, 0, 1.3, 3.6]) {
      const u = gate.u + offset;
      const p = pitchPoint(u, pathAcross(u));
      expect(stadiumSurface(p.x, p.z)).toBe('path');
      expect(clearPath(nav, p, pitchPoint(u, gate.v + side * 4.2))).toBe(Math.abs(offset) < 2);
    }
    for (const dir of [-1, 1]) expect(nav.positionOpen(pitchPoint(gate.u + dir * 2.06, gate.v + side))).toBe(false);
  }
  expect(stadiumSites.filter((p) => p.name === 'Poort')).toHaveLength(4);
});

it('keeps both football pitches clear from flag to flag and places the nets behind the goal lines', () => {
  expect(stadiumGoals).toHaveLength(4);
  for (const p of pitchEnds) {
    const { u, v, length, width } = p;
    const mid = pitchPoint(u, v);
    expect(stadiumSurface(mid.x, mid.z)).toBe('grass');
    for (const dir of [-1, 1]) {
      const line = v + (dir * width) / 2;
      expect(clearPath(nav, pitchPoint(u - length / 2 + 1, line), pitchPoint(u + length / 2 - 1, line))).toBe(true);
      expect(clearPath(nav, mid, pitchPoint(u + (dir * length) / 2, v))).toBe(true);
      for (const side of [-1, 1]) expect(nav.positionOpen(pitchPoint(u + (side * length) / 2, line))).toBe(false);
    }
  }
  for (const g of stadiumGoals) {
    expect(clearPath(nav, goalPoint(g, -2, 0), goalPoint(g, 1, 0))).toBe(true);
    expect(clearPath(nav, goalPoint(g, 1, 0), goalPoint(g, 3, 0))).toBe(false);
  }
});
