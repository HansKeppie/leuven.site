import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { clearPath } from '../../../shared/game.ts';
import { diestRoofs, diestWalls } from '../../../shared/diestRow.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { elevation, type StreetWall } from '../../../web/src/game/winkelstraten.ts';
import { playableGrid } from './playableGrid.ts';

const dir = tilesDir();
const asset = (file: string) => readFileSync('cities/leuven/static/game/' + file);
const walls = JSON.parse(asset('winkelstraten.json').toString()) as Record<string, StreetWall[]>;
const nav = playableGrid();
function at(wall: (typeof diestWalls)[number], along: number, depth: number) {
  const { x, z, yaw } = wall;
  return { x: x + along * Math.cos(yaw) - depth * Math.sin(yaw), z: z - along * Math.sin(yaw) - depth * Math.cos(yaw) };
}
it('joins the four eaves and wraps both corners while leaving the pavement open', () => {
  const walk = [diestWalls[5], ...diestWalls.slice(0, 4).reverse(), diestWalls[4]];
  for (const [j, w] of walk.entries()) {
    const start = -w.width / 2,
      end = w.width / 2;
    if (j) {
      const prior = walk[j - 1],
        a = at(prior, prior.width / 2, 0),
        b = at(w, start, 0);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.001);
    }
    // Follow the outer edge of the two terraces, sail flags and palms.
    // The tight alley still needs the original line 1.5 m from the wall.
    const d = ({ Diest56: 3.92, Vital24: 2.92, Diest58: 2.82, Diest60: 2.24 } as Record<string, number>)[w.name] ?? 1.5;
    for (const distance of [d - 0.09, d, d + 0.09]) {
      expect(clearPath(nav, at(w, start + 0.24, -distance), at(w, end - 0.24, -distance)), w.name).toBe(true);
    }
  }
});
it('fits one Blender elevation per wall without reusing the generic upper floors', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(asset('Winkelstraten.glb')).buffer, '');
  for (const w of diestWalls) {
    const rows = Object.values(walls)
      .flat()
      .filter(([x, z]) => Math.hypot(x - w.x, z - w.z) < 0.02);
    expect(rows).toHaveLength(1);
    const [row] = rows;
    expect(row[4]).toEqual(w.eave);
    expect(row[5]).toEqual(w.name);
    const names: string[] = [];
    elevation(row, 26.67, (name, u, y) => {
      names.push(name);
      if (name === w.name) expect(y + 26.67).toBeCloseTo(w.eave, 4);
    });
    expect(names.filter((n) => !['Baksteen', 'Pleisterwerk'].includes(n))).toEqual([w.name]);
    const mesh = scene.getObjectByName(w.name) as Mesh;
    const g = mesh.geometry;
    g.computeBoundingBox();
    expect(g.boundingBox!.max.z).toBeLessThan(0.55);
    expect(g.attributes.position.count).toBe(g.attributes.color.count);
    expect(g.attributes.position.array.every(Number.isFinite)).toBe(true);
    expect(g.boundingBox!.max.x - g.boundingBox!.min.x).toBeLessThan(w.width + 0.035);
  }
});
it.runIf(tilesCity() === 'leuven' && existsSync(join(dir, 'b', '0_0.bin.gz')))(
  'gives both tile levels the same four ridges and keeps the original alley open',
  () => {
    const meshes = ['b', 'm'].map((layer) => {
      const { s } = decodeTile(
        Uint8Array.from(gunzipSync(readFileSync(join(dir, layer, '0_0.bin.gz')))).buffer,
        layer === 'b',
      );
      if (layer === 'm') diestRoofs(s);
      expect(s.p.length).toBe(s.a.length);
      expect(s.i.every((i: number) => i * 4 < s.p.length)).toBe(true);
      return packedMesh(s)!;
    });
    const top = (j: number, q: { x: number; z: number }) =>
      tracePackedMesh(meshes[j], 500, -500, { ...q, y: 75 }, { x: 0, y: -1, z: 0 }, 70, true)?.point.y;
    for (const [i, w] of diestWalls.slice(0, 4).entries()) {
      const heights: number[] = [];
      for (let d = 0.01; d < 6; d += 0.05) {
        const q = at(w, 0, d),
          y = top(0, q)!;
        expect(top(1, q)).toBeCloseTo(y, 4);
        heights.push(y);
      }
      expect(Math.abs(heights[0] - w.eave)).toBeLessThan(0.02);
      const peak = Math.max(...heights);
      expect(peak).toBeGreaterThan(w.eave + 1.33);
      expect(peak).toBeGreaterThan(heights.at(-1)! + 0.48);
      expect(peak).toBeCloseTo([39.3, 39.125, 38.5, 38.5][i], 1);
    }
    for (let d = -4; d <= 4; d += 0.25)
      for (const j of [0, 1]) expect(top(j, at(diestWalls[5], d, -1.5))).toBeUndefined();
  },
);
