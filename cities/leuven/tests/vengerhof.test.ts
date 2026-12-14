import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { it, expect } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { vx, vz, vengerKerbs } from '../../../shared/vengerstraat.ts';
import { hofX, hofZ, hofPole, hofKerbs, hofPaint } from '../../../shared/vengerhof.ts';
import { hofFront, hofWalls } from '../../../web/src/game/vengerhof.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
it('joins the fork at both kerbs and keeps the zebra and yield lines inside the asphalt', () => {
  for (const [a, b] of [
    [hofKerbs[1].slice(-2), vengerKerbs[0]],
    [hofKerbs[2], vengerKerbs[2].slice(-2)],
  ]) {
    expect(a[0] + hofX).toBeCloseTo(b[0] + vx);
    expect(a[1] + hofZ).toBeCloseTo(b[1] + vz);
  }
  expect(hofPaint.filter((p) => p.length === 8)).toHaveLength(7);
  expect(hofPaint.filter((p) => p.length === 6)).toHaveLength(9);
  for (const p of hofPaint) {
    for (let j = 0; j < p.length; j += 2) {
      expect(oudebaanSurface(p[j], p[j + 1])).toBe('street');
      expect(nav.positionOpen({ x: p[j], z: p[j + 1] })).toBe(true);
    }
  }
  expect(nav.positionOpen(hofPole)).toBe(false);
});
it('follows paved routes to the two front doors and both sides of Vengerhof without entering the houses', () => {
  const ways = [
    [
      [-42.21, -14.12],
      [-30.7, -10.07],
      [-25.27, -8.07],
      [-23.89, -5.1],
      [-20.83, 2.35],
    ],
    [
      [-25.27, -8.07],
      [-19.45, -5.53],
      [-10.22, -0.92],
      [-2.25, 3.35],
      [3.3, 6.62],
      [3.8, 9.81],
      [3.83, 12.34],
      [4.08, 15.34],
    ],
    [
      [-13, -11.65],
      [-6.75, -8.61],
      [-3.72, -6.79],
      [-1.95, -9.41],
      [0.76, -13.21],
      [1.37, -18.95],
    ],
    [
      [11.75, 2.31],
      [11.3, 1.98],
      [10.23, -1.34],
      [8.49, -12.24],
      [8.61, -18.41],
    ],
  ];
  for (const path of ways) {
    for (let j = 1; j < path.length; j++) {
      const [u, v] = path[j - 1],
        [a, b] = path[j],
        steps = Math.ceil(Math.hypot(a - u, b - v) * 8);
      for (let i = 0; i <= steps; i++) {
        const x = hofX + u + ((a - u) * i) / steps,
          z = hofZ + v + ((b - v) * i) / steps;
        expect(nav.positionOpen({ x, z })).toBe(true);
        expect(oudebaanSurface(x, z), JSON.stringify([x - hofX, z - hofZ])).toBe('path');
      }
    }
  }
  for (const [dx, dz] of [
    [-21.65, 4.2],
    [3, 17.4],
  ])
    expect(nav.positionOpen({ x: hofX + dx, z: hofZ + dz })).toBe(false);
});
it('orients all seven walls to their actual edge and keeps the glass inside each wall span', () => {
  for (const wall of hofWalls) {
    const f = hofFront(wall),
      [x, z, u, v] = wall.edge;
    expect(f.angle).toBe(-Math.atan2(v - z, u - x));
    f.glass.computeBoundingBox();
    const w = Math.hypot(u - x, v - z);
    expect(f.glass.boundingBox!.min.x).toBeGreaterThan(-w / 2);
    expect(f.glass.boundingBox!.max.x).toBeLessThan(w / 2);
    expect(f.body.attributes.position.array.every(Number.isFinite)).toBe(true);
    f.glass.dispose();
    f.body.dispose();
  }
});
const file = join(tilesDir(), 'b', '3_-3.bin.gz');
it.runIf(tilesCity() === 'leuven' && existsSync(file))(
  'seats the second roof on the rear wing of 77 without extending a wall across the drive',
  () => {
    const { s } = decodeTile(Uint8Array.from(gunzipSync(readFileSync(file))).buffer, true);
    const start = s.p.findIndex(
      (v: number, j: number) => j % 4 === 0 && v / 16 === 367.125 && s.p[j + 2] / 16 === -401.25 && s.a[j + 1] === 120,
    );
    expect(start).toBeGreaterThan(0);
    for (let i = 18; i < 28; i++) {
      const j = start + i * 4;
      expect(s.p[j + 1] / 16).toBeGreaterThan(50.4);
      expect(2500 + s.p[j + 2] / 16).toBeGreaterThan(hofZ + 21);
    }
    expect(s.p[start + 27 * 4 + 1] / 16).toBe(53.5625);
    const id = s.info.findIndex((v: number, j: number) => j % 7 === 0 && v === 1410 && s.info[j + 3] === 1616);
    expect(id).toBeGreaterThan(0);
    expect(s.info[id + 5]).toBe(214);
  },
);
