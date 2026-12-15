import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { tilesDir } from '../../../server/src/core/load.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { gardenGround } from '../../../web/src/engine/oudebaan.ts';
import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { rideStreet } from './rideStreet.mjs';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { boardStreet } from './boardStreet.mjs';
import { wheelRadius } from '../../../web/src/game/longboard.ts';
import { alongPhilips as p } from '../../../shared/philipsSouth.ts';

await streetWalk('esplanade', async ({ page, arrive, shot, walk, look, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Philipslaan · Esplanadelaan')?.children.length === 4 &&
    window.scene.getObjectByName('Esplanadelaan · Philipslaan')?.visible;
  const triangles = [],
    k = 32767 / 16;
  for (const cx of [1500, 2500]) {
    const bytes = gunzipSync(readFileSync(join(tilesDir(), 'g', Math.floor(cx / 1000) + '_-2.bin.gz')));
    const { s } = decodeTile(Uint8Array.from(bytes).buffer);
    const { qp, qa, qi } = gardenGround(s, cx, 1500);
    for (const index of qi) {
      const j = index * 4;
      if (qa[j] === 30 && qa[j + 3] === 0) triangles.push(cx + qp[j] * k, 1500 + qp[j + 2] * k, qp[j + 1] * k);
    }
  }
  const mesh = new SurfaceTriangles(Float32Array.from(triangles));
  function contact(samples, radius) {
    let low = Infinity,
      high = -Infinity,
      gap = 0;
    for (const [x, z, , y] of samples) {
      const road = mesh.elevation(x, z);
      assert.ok(Number.isFinite(road), [x, z]);
      gap = Math.max(gap, Math.abs(y - road - radius));
      low = Math.min(low, x);
      high = Math.max(high, x);
    }
    console.log(samples.length, 'wheel samples, x range', low, high, 'maximum gap in mm', 1000 * gap);
    assert.ok(low < 2000 && high > 2000 && gap < 0.012);
  }
  for (const mini of [false, true]) {
    const line = [298, 308, 318, 328, 338, 346, 354].map((v) => p(1.11, v));
    if (mini) line.reverse();
    const name = mini ? 'southbound' : 'northbound';
    contact(await rideStreet({ page, arrive, shot }, line, 'bike-' + name, ready, oudebaanSurface, mini), 0.347);
    contact(
      await boardStreet({ page, arrive, shot }, line[0], line.at(-1), 'board-' + name, mini, ready, [45, 24, 9]),
      wheelRadius,
    );
  }
  const turn = [
    [-18, 333.78],
    [-10, 333.78],
    [-5, 333],
    [-1.28, 330.77],
    [0.36, 327.5],
    [1, 323],
    [1, 317],
  ].map(([u, v]) => p(u, v));
  await rideStreet({ page, arrive, shot }, turn, 'side-street', ready, oudebaanSurface);
  for (const [name, route] of [
    [
      'west',
      [
        [-4.31, 300],
        [-3.4, 313],
        [-3.15, 320],
        [-3.11, 329],
        [-3.11, 340],
        [-3.17, 349],
      ],
    ],
    [
      'east',
      [
        [5.92, 350],
        [5.87, 335],
        [5.86, 324],
        [5.16, 310],
        [4.58, 302],
      ],
    ],
    [
      'side',
      [
        [-14.8, 337.36],
        [-14.83, 329.35],
        [-9.08, 328.46],
        [-6.77, 327.67],
        [-4.1, 324.55],
      ],
    ],
  ]) {
    const way = route.map(([u, v]) => p(u, v));
    await arrive(way[0], way[1], ready);
    await look(name + '-pavement', way[2], -0.04);
    for (const target of way.slice(1)) await walk(target);
    await look(name + '-reverse', way[0], 0.02);
  }
  for (const [name, u, v] of [
    ['south', 1, 312],
    ['north', 2, 354],
    ['esplanade', -17, 333.33],
    ['east', 5.73, 325],
  ]) {
    await arrive(p(u, v), p(-1, 333.33), ready);
    await look(name, p(-1, 333.33), -0.025);
  }
  await overhead(p(0, 333.33), 94);
});
