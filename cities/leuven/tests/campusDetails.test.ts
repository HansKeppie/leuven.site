import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { InstancedMesh, MeshStandardMaterial } from 'three';
import { expect, it } from 'vitest';
import {
  bikeShelters,
  campusCrossings,
  campusPoint,
  campusRise,
  campusSigns,
  dropOff,
} from '../../../shared/gasthuisberg.ts';
import { clearPath } from '../../../shared/game.ts';
import { tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { fitCrossing, raisedCrossing } from '../../../web/src/game/campusDetails.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps the signs, bicycles and drop-off bollards solid and leaves a clear passing strip', () => {
  const nav = playableGrid();
  for (const p of [...campusSigns, ...bikeShelters, ...dropOff])
    expect(nav.positionOpen(p), JSON.stringify(p)).toBe(false);
  for (const p of bikeShelters) expect(clearPath(nav, campusPoint(p, -3, 1.76), campusPoint(p, 3, 1.76))).toBe(true);
  for (const p of campusCrossings) {
    expect(clearPath(nav, campusPoint(p, -5, 0), campusPoint(p, 5, 0))).toBe(true);
    expect(clearPath(nav, campusPoint(p, 0, -p.half), campusPoint(p, 0, p.half))).toBe(true);
  }
});

it('tapers the crossing continuously into the two approaches and both pavements', () => {
  for (const p of campusCrossings) {
    function height(u: number, d: number) {
      const { x, z } = campusPoint(p, u, d);
      return campusRise(x, z);
    }
    expect(height(0, 0)).toBe(0.1);
    for (const side of [-1, 1]) {
      expect(height(side * 3.54, 0)).toBe(0);
      expect(height(0, side * (p.half + 0.01))).toBe(0);
      for (let i = 0; i < 80; i++) {
        const u = side * i * 0.05;
        expect(Math.abs(height(u, 0) - height(u + side * 0.05, 0))).toBeLessThan(0.0046);
        expect(Math.abs(height(0, p.half + u) - height(0, p.half + u + side * 0.05))).toBeLessThan(0.0087);
      }
    }
  }
});

it.skipIf(!existsSync(join(tilesDir(), 'meta.json')))(
  'matches the server floor under every painted crossing vertex after a tile refresh',
  () => {
    const floor = readStreetGround(tilesDir());
    for (const at of campusCrossings) {
      const g = raisedCrossing(at);
      const mesh = new InstancedMesh(g, new MeshStandardMaterial(), 1);
      const fit = fitCrossing(mesh, at, floor);
      fit(3);
      const p = g.getAttribute('position');
      let error = 0;
      for (let i = 0; i < p.count; i++) {
        const { x, z } = campusPoint(at, p.getX(i), p.getZ(i));
        const lift = floor(at.x, at.z) + p.getY(i) - floor(x, z);
        error = Math.max(error, Math.abs(lift - 0.01));
      }
      expect(error).toBeLessThan(0.00401);
      const y = p.getY(3);
      fit(4);
      expect(p.getY(3)).toBe(y);
      mesh.dispose();
      g.dispose();
      mesh.material.dispose();
    }
  },
);
