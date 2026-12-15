import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import {
  provincePoint as at,
  provinceLocal,
  provinceOpen,
  plazaMasts,
  approachCentre,
} from '../../../shared/provincieplein.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';

await streetWalk('provincieplein', async ({ page, arrive, look, walk }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Provinciehuis')?.count === 1 &&
    window.scene.getObjectByName('Spoorleuning')?.count === 20;
  await arrive(at(34.34, 72), at(22, 0), ready);
  await look('station', at(22, 0), 0.225);
  // Collect the actual indexed surface. Sample the walking population
  // while using ordinary movement and camera controls on the approach.
  const { points, indices } = await page.evaluate(() => {
    const g = window.scene.getObjectByName('Provincieplein').geometry;
    const post = window.lb.e.post,
      draw = post.render;
    window.track = [];
    let i = 0;
    post.render = function (scene, camera, ...args) {
      if (!(i++ % 5)) {
        const { x, y, z } = window.lb.U.uTorch.value;
        window.track.push([0, x, y, z]);
        for (const actor of scene.children) {
          if (actor.name !== 'walking' || !actor.visible || !actor.children.length) continue;
          const { x, y, z } = actor.position;
          if (x > 1118 && x < 1169 && z > 238 && z < 291) window.track.push([actor.id, x, y, z]);
        }
      }
      return draw.call(this, scene, camera, ...args);
    };
    return { points: Array.from(g.attributes.position.array), indices: Array.from(g.index.array) };
  });
  const paving = new SurfaceTriangles(
    Float32Array.from(indices.flatMap((i) => [points[3 * i], points[3 * i + 2], points[3 * i + 1]])),
  );
  for (const v of [43, 38, 33, 28, 23, 18, 13, 8.35]) {
    await walk(at(approachCentre(v), v));
    if (v === 43) await look('tower', at(19.45, 0), 0.45);
    if (v === 13) await look('entry', at(19.7, 6.65), 0.058);
  }
  await walk(at(9, 8.5));
  await look('mural', at(16, 3), 0.12);
  await walk(at(3, 5));
  await look('railings', at(0.12, 32), 0.036);
  await walk(at(5, 28));
  await look('flags', at(18, 18), 0.159);
  const samples = await page.evaluate(() => window.track);
  const walkers = new Map();
  let player = 0,
    steps = 0,
    maxError = 0,
    maxTravel = 0;
  for (const [id, x, y, z] of samples) {
    const { u, v } = provinceLocal(x, z);
    if (u < 0 || u > 40 || v < 0 || v > 42) continue;
    const floor = paving.elevation(u, v);
    assert.ok(Number.isFinite(floor), [u, v]);
    assert.notEqual(provinceOpen(u, v), false, [id, u, v].join(','));
    for (const mast of plazaMasts) assert.ok(Math.hypot(x - mast.x, z - mast.z) > 0.37, [id, u, v]);
    if (id) {
      steps++;
      if (!walkers.has(id)) walkers.set(id, { x, z });
      const start = walkers.get(id);
      maxTravel = Math.max(maxTravel, Math.hypot(x - start.x, z - start.z));
    } else player++;
    const error = Math.abs(y - floor - (id ? 0.015 : 1.43));
    maxError = Math.max(error, maxError);
    assert.ok(error < 0.003, [id, u, v, y, floor, error].join(','));
  }
  console.log({ player, walkers: walkers.size, steps, maxTravel, maxError });
  assert.ok(player > 60 && steps > 80 && walkers.size >= 2 && maxTravel > 5);
  await arrive(at(58.34, 45), at(20.34, 0), ready, true);
  await look('west', at(20.34, 0), 0.332);
});
