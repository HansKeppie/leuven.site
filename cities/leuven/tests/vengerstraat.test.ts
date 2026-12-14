import { it, expect } from 'vitest';
import { clearPath } from '../../../shared/game.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { bendX, bendZ, bendKerbs } from '../../../shared/oudebaanBend.ts';
import { vx, vz, vengerPole, vengerKerbs, vengerPaint, crossingLines } from '../../../shared/vengerstraat.ts';
import { vengerFront, vengerWalls } from '../../../web/src/game/vengerstraat.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
const at = (x: number, z: number) => ({ x: vx + x, z: vz + z });
it('joins the bend and leaves all three pavement edges walkable around the fork', () => {
  for (const [a, b] of [
    [vengerKerbs[0].slice(-2), bendKerbs[0]],
    [vengerKerbs[1], bendKerbs[1].slice(-2)],
  ]) {
    expect(a[0] + vx).toBeCloseTo(b[0] + bendX);
    expect(a[1] + vz).toBeCloseTo(b[1] + bendZ);
  }
  for (const kerb of vengerKerbs) {
    for (let j = 2; j < kerb.length; j += 2) {
      const u = kerb[j - 2],
        v = kerb[j - 1],
        du = kerb[j] - u,
        dv = kerb[j + 1] - v,
        len = Math.hypot(du, dv);
      if (len < 0.5) continue;
      for (const d of [0.64, 0.86, 1.08]) {
        for (let i = 0; i < len; i += 0.12) {
          const x = u + (du * i + d * dv) / len,
            z = v + (dv * i - d * du) / len;
          if (x < -22.5 || x > 35 || (x > 10 && z < 0)) continue;
          expect(oudebaanSurface(vx + x, vz + z)).toBe('path');
          expect(nav.positionOpen(at(x, z))).toBe(true);
        }
      }
    }
  }
  expect(nav.positionOpen(vengerPole)).toBe(false);
  expect(nav.positionOpen(at(14.5, 2))).toBe(false);
  expect(nav.positionOpen(at(25, 8))).toBe(false);
  expect(oudebaanSurface(vx - 11, vz - 19)).toBe('grass');
  expect(oudebaanSurface(vx + 2, vz + 22)).toBe('grass');
});
it('keeps the give-way teeth, crossing blocks and parking stripe on the road', () => {
  expect(vengerPaint.filter((p) => p.length === 6)).toHaveLength(8);
  for (const p of vengerPaint) {
    for (let j = 0; j < p.length; j += 2) expect(oudebaanSurface(p[j], p[j + 1])).toBe('street');
  }
  for (const [x, z, u, v] of crossingLines) expect(clearPath(nav, at(x, z), at(u, v))).toBe(true);
  expect(clearPath(nav, at(5.06, 9.94), at(10.46, 2.12))).toBe(true);
});
it('follows all three faces of the corner building and steps up at 98', () => {
  let last = -Infinity;
  for (const wall of vengerWalls) {
    const front = vengerFront(wall);
    expect(front.base).toBeGreaterThanOrEqual(last);
    last = front.base;
    const [x, z, u, v] = wall.edge;
    expect(front.x).toBe(vx + (x + u) / 2);
    expect(front.z).toBe(vz + (z + v) / 2);
    for (const g of [front.body, front.glass]) {
      g.computeBoundingBox();
      expect(g.boundingBox!.max.z).toBeLessThan(0.74);
      expect(g.boundingBox!.max.y).toBeGreaterThan(4.6);
      expect(g.boundingBox!.max.y).toBeLessThan(wall.h + 0.1);
      expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
      g.dispose();
    }
  }
});
