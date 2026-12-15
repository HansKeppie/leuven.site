import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Scene, InstancedMesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { it, expect } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import {
  hooverSites,
  hooverJets,
  hooverSeats,
  hooverWalk,
  hooverPoint,
  lindens,
  hooverTrees,
  fountainCentre,
} from '../../../shared/hooverplein.ts';
import { winterFixtures } from '../../../shared/kerstmarkt.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { Path, type StreetRoute } from '../../../web/src/game/routes.ts';
import { hooverGround } from '../../../web/src/engine/hooverplein.ts';
import { hooverFountain } from '../../../web/src/game/hooverplein.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps the existing path ends connected on both sides of Hooverplein and clears all seven benches', () => {
  const nav = playableGrid();
  const winter = nav.withFixtures(winterFixtures());
  const streets: StreetRoute[] = JSON.parse(
    gunzipSync(readFileSync('cities/leuven/static/game/streets.json.gz')).toString(),
  );
  for (const id of [1592, 1597, 1607, 1618]) {
    const points = streets[id][3];
    const path = new Path(hooverWalk(points));
    expect(path.points[0]).toEqual(points[0]);
    expect(path.points.at(-1)).toEqual(points.at(-1));
    for (const dir of [-1, 1])
      for (let u = 0; u < path.length; u += 0.1) {
        const p = path.at(u, 0.39, dir);
        if (!nav.positionOpen(p) || !winter.positionOpen(p)) throw Error('Blocked path ' + id + ' at ' + u);
      }
  }
  const seats = hooverSeats.filter((s) => s.reserved);
  expect(seats).toHaveLength(7);
  for (const { x, z, yaw } of seats) {
    expect(nav.positionOpen({ x, z })).toBe(false);
    expect(nav.positionOpen({ x: x + 1.52 * Math.sin(yaw), z: z + 1.52 * Math.cos(yaw) })).toBe(true);
  }
  for (let u = -47; u < 52; u += 0.1) if (!nav.positionOpen(hooverPoint(u, 0))) throw Error('Blocked fountain at ' + u);
});
it('renders two rows of lindens and solid railings, with a walkable fountain at the centre', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Hooverplein.glb')).buffer,
    '',
  );
  const sites = hooverSites(() => 0);
  const parts = Object.fromEntries(sites.map((p) => [p.name, 1]));
  expect(Object.keys(parts)).toHaveLength(7);
  checkBlender(scene, { metres: [3.348, 7.502, 1.568], tolerance: 0.002, parts });
  const nav = playableGrid();
  for (const p of sites.filter((s) => s.name === 'Perkhek' || s.name === 'Dubbellicht'))
    expect(nav.positionOpen(p)).toBe(false);
  const placed = hooverTrees(new Int16Array(0), () => 35);
  expect(placed.length).toBe(17 * 4);
  for (const [i, t] of lindens.entries()) {
    expect(500 + placed[4 * i] / 16).toBeCloseTo(t.x, 1);
    expect(500 + placed[4 * i + 2] / 16).toBeCloseTo(t.z, 1);
    expect(nav.positionOpen(t)).toBe(false);
  }
  for (const p of hooverJets) expect(nav.positionOpen(p)).toBe(true);
});

it.runIf(tilesCity() === 'leuven' && existsSync(join(tilesDir(), 'g/0_-1.bin.gz')))(
  'matches the sloping brick walk, the map and all fence bases to the terrain',
  () => {
    const bytes = gunzipSync(readFileSync(join(tilesDir(), 'g/0_-1.bin.gz')));
    const { s } = decodeTile(Uint8Array.from(bytes).buffer);
    const { qp, qi, qa } = hooverGround(s, 500, 500)!;
    const triangles: number[] = [];
    const finishes = new Set<number>();
    for (const i of qi) {
      const k = i * 4;
      triangles.push(500 + (qp[k] * 32767) / 16, 500 + (qp[k + 2] * 32767) / 16, (qp[k + 1] * 32767) / 16);
      finishes.add(qa[k + 3]);
    }
    expect(finishes).toEqual(new Set([247, 152]));
    const mesh = new SurfaceTriangles(Float32Array.from(triangles));
    const height = readStreetGround(tilesDir());
    let worst = 0,
      base = 0;
    function floor(x: number, z: number) {
      const y = mesh.elevation(x, z);
      if (y === undefined) throw Error('Missing ground at ' + x + ',' + z);
      worst = Math.max(worst, Math.abs(y - height(x, z)));
      return y;
    }
    for (let u = -48; u <= 51; u += 0.25)
      for (let d = -9; d <= 19; d += 0.25) {
        const p = hooverPoint(u, d);
        floor(p.x, p.z);
      }
    for (const p of hooverSites(height)) {
      const r = p.name === 'Hooverbank' ? 1.1 : p.name === 'Perkhek' ? 1 : 0;
      for (const u of [-r, r]) {
        const x = p.x + (p.stretch ?? 1) * u * Math.cos(p.rotation),
          z = p.z - (p.stretch ?? 1) * u * Math.sin(p.rotation);
        base = Math.max(base, Math.abs(height(p.x, p.z) + (u * (p.rise ?? 0)) / 2 - floor(x, z)));
      }
    }
    expect(worst).toBeLessThan(0.0001);
    expect(base).toBeLessThan(0.002);
  },
);
it('keeps the jets on grade through two freezes, restores the same water and disposes it on leaving roam', () => {
  const scene = new Scene();
  const { x, z } = fountainCentre;
  let grade = 34;
  const water = hooverFountain(scene, () => grade, false);
  water.update(x, z, 1 / 60, 0, false);
  const jets = scene.getObjectByName('Waterstralen') as InstancedMesh;
  expect(jets.count).toBe(60);
  for (let cycle = 1; cycle <= 2; cycle++) {
    water.update(x, z, 1 / 60, cycle, true);
    expect(jets.parent?.visible).toBe(false);
    grade += 0.15;
    water.update(x, z, 1 / 60, cycle, false);
    expect(jets.parent?.visible).toBe(true);
    expect(scene.getObjectsByProperty('name', 'Waterstralen')).toEqual([jets]);
    const m = jets.instanceMatrix.array;
    for (let i = 0; i < jets.count; i++) expect(m[i * 16 + 13] - 0.5 * m[i * 16 + 5]).toBeCloseTo(grade, 4);
  }
  water.dispose();
  expect(scene.children).toHaveLength(0);
});
