import assert from 'node:assert/strict';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { tilesDir } from '../../../server/src/core/load.ts';
import { streetWalk } from './streetWalk.mjs';

// Walk over the new southern approach from the pond bank to the bridge.
// The east landing ends on a narrow strip just short of the next pond.
const floor = readStreetGround(tilesDir());
await streetWalk('pond-landings', async ({ page, arrive, walk, shot, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  for (const [name, x, z, dx, dz, from, to] of [
    ['east', 2769.1875, 2327.4375, 1, 0, -0.95, 5.35],
    ['south', 2771.53125, 2309.09375, 0.04757, 0.99887, 9.5, -4.5],
  ]) {
    const at = (s) => ({ x: x + dx * s, z: z + dz * s });
    await arrive(at(from), at(to), undefined, true);
    await page.evaluate(() => {
      const post = window.lb.e.post, draw = post.render;
      window.samples = [];
      post.render = function (...args) {
        const { x, y, z } = window.lb.U.uTorch.value;
        window.samples.push({ x, y: y - 1.43, z });
        return draw.apply(this, args);
      };
    });
    await shot(name + '-approach');
    await walk(at(to));
    await shot(name + '-toe');
    const end = await position();
    const rows = await page.evaluate(() => window.samples);
    let error = 0;
    for (const { x, y, z } of rows) error = Math.max(error, Math.abs(y - floor(x, z)));
    console.log(name, end, rows.length, 'frames, height error', error);
    assert.ok(rows.length && error < 0.0001);
  }
});
