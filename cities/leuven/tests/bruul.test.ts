import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkBlender } from './checkBlender.ts';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { bruulSites, bruulFixtures, bruulGate, bruulPath, bruulPoint } from '../../../shared/bruul.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { bruulGround } from '../../../web/src/engine/bruul.ts';
import { walkFromStop } from '../../../web/src/game/busPlanner.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps the posts solid and leaves a clear way from the bus to each arm of the junction', () => {
  const nav = playableGrid();
  expect(walkFromStop('De Bruul')?.slice(1, 3)).toEqual([bruulGate.x, bruulGate.z]);
  for (const p of bruulFixtures()) expect(nav.positionOpen(p)).toBe(false);
  const start = { x: -341.05, z: -328.65 };
  for (const target of [
    { x: -355, z: -333.85 },
    bruulGate,
    bruulPoint(0, 0),
    bruulPoint(-11, -1.06),
    bruulPoint(0, 0),
    bruulPoint(10, 1.1),
    bruulPoint(0, 0),
    bruulPoint(0, -18),
    bruulGate,
  ]) {
    nav.move(start, target.x - start.x, target.z - start.z);
    expect(start.x).toBeCloseTo(target.x, 4);
    expect(start.z).toBeCloseTo(target.z, 4);
  }
});

it.runIf(tilesCity() === 'leuven')('walks on the rendered gravel and drain strips at De Bruul', () => {
  const bytes = gunzipSync(readFileSync(join(tilesDir(), 'g/-1_0.bin.gz')));
  const { s } = decodeTile(Uint8Array.from(bytes).buffer);
  const { qp, qi, qa } = bruulGround(s, -500, -500)!;
  const triangles: number[] = [];
  const finishes = new Set<number>();
  for (const i of qi) {
    const k = i * 4;
    triangles.push(-500 + (qp[k] * 32767) / 16, -500 + (qp[k + 2] * 32767) / 16, (qp[k + 1] * 32767) / 16);
    finishes.add(qa[k + 3]);
  }
  expect(finishes).toEqual(new Set([252, 246, 243]));
  const deck = new SurfaceTriangles(Float32Array.from(triangles)),
    height = readStreetGround(tilesDir());
  const nav = playableGrid();
  let worst = 0;
  function sample(u: number, d: number) {
    const { x, z } = bruulPoint(u, d);
    if (!bruulPath(x, z) || !nav.positionOpen({ x, z })) throw Error('Missing path at ' + u + ',' + d);
    const y = deck.elevation(x, z);
    if (y === undefined) throw Error('Missing surface at ' + u + ',' + d);
    worst = Math.max(worst, Math.abs(y - height(x, z)));
  }
  for (let i = -220; i <= 73; i++) for (const u of [-1, 0, 1]) sample(u, i / 10);
  for (let i = -115; i <= 100; i++) sample(i / 10, i * 0.01);
  expect(worst).toBeLessThan(0.0001);
  expect(bruulPath(-365, -354)).toBe(false);
});

it('loads every placed sign, light, shrub and sapling at its designed size', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Bruul.glb')).buffer,
    '',
  );
  for (const name of new Set(bruulSites().map((site) => site.name)))
    expect(scene.getObjectByName(name), name).toBeDefined();
  for (const [name, metres] of [
    ['Bruulbord', [1.34, 2.32, 0.178]],
    ['JongeBoom', [2.702, 4.91, 2.487]],
    ['Parklicht', [1.021, 4.231, 0.235]],
    ['Struik', [1.735, 1.211, 1.531]],
  ] as const)
    checkBlender(scene.getObjectByName(name)!, { metres: [...metres], tolerance: 0.003, parts: { [name]: 1 } });
});
