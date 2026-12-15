import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { terrainMesh } from './roadMesh.ts';

const ground = terrainMesh();
await streetWalk('terrain', async ({ page, arrive, walk, shot, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  // An 18 m street in each district beyond the previous corridor survey.
  for (const [name, x, z, u, v, small] of [
    ['Wilselsesteenweg', 1414.14, -2864.86, 1426.942, -2852.207, true],
    ['Hoegaardsestraat', 2129.69, 2219.28, 2143.43, 2230.908, false],
    ['Grote Molenweg', -2508.21, -1940.98, -2515.593, -1957.396, true],
    ['Predikherenberg', 2251.89, 825.9, 2267.814, 834.292, false],
    ['Schapenstraat', -167.33, 579.67, -165.634, 597.59, true],
  ]) {
    const end = { x: u, z: v };
    await arrive({ x, z }, end, undefined, small);
    const start = await position();
    assert.ok(Math.hypot(start.x - x, start.z - z) < 0.1, name);
    await page.evaluate(() => {
      const post = window.lb.e.post, draw = post.render;
      window.samples = [];
      post.render = function (...args) {
        const { x, y, z } = window.lb.U.uTorch.value;
        window.samples.push({ x, y: y - 1.43, z });
        return draw.apply(this, args);
      };
    });
    await shot(name + '-before');
    await walk(end);
    await shot(name + '-after');
    const rows = await page.evaluate(() => window.samples);
    let error = 0;
    for (const p of rows) error = Math.max(error, Math.abs(p.y - ground(p.x, p.z)));
    assert.ok(rows.length && error < 0.0001, name + ' height error ' + error);
    console.log(name, rows.length, 'frames, height error', error);
  }
});
