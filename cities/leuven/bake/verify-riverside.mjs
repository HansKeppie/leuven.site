import assert from 'node:assert/strict';
import { dreefTrees, forecourt, ground, localPitch, riversideLaunch, stadiumRoof } from '../../../shared/denDreef.ts';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('riverside', async ({ page, arrive, position, shot, look }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('Woontoren') && window.scene.getObjectByName('Zonneschermen');
  for (const [name, x, z, tx, tz, pitch] of [
    ['padel', -547, 1210, -378, 1235, 0.096],
    ['bend', -561, 1244, -389, 1245, 0.086],
    ['channel', -433, 1189, -316, 1218, 0.16],
  ]) {
    const facing = { x: tx, z: tz };
    await arrive({ x, z }, facing, ready);
    const p = await position();
    assert.ok(Math.hypot(p.x - x, p.z - z) < 0.1, name);
    await look(name, facing, pitch);
    const missing = await page.evaluate((trees) => {
      const rendered = new Set();
      for (const name of ['Street trees', 'District trees']) {
        const mesh = window.scene.getObjectByName(name);
        if (!mesh?.visible) continue;
        const attr = mesh.geometry.getAttribute('tree');
        for (let i = 0; i < mesh.geometry.instanceCount; i++) rendered.add([attr.getX(i), attr.getZ(i)].join());
      }
      return trees.filter(([x, z]) => !rendered.has([x, z].join()));
    }, dreefTrees);
    assert.deepEqual(missing, [], name + ' missing ' + JSON.stringify(missing));
    console.log(name, dreefTrees.length, 'trees in the scene');
  }

  // Follow the normal launch through the pitch-side roof edge. The torch
  // follows the pilot at a fixed 1.43 m above their feet in free roam.
  await arrive(forecourt, ground, ready);
  await page.evaluate(() => {
    window.track = [];
    const post = window.lb.e.post;
    const draw = post.render;
    post.render = function (...args) {
      const { x, y, z } = window.lb.U.uTorch.value;
      window.track.push({ x, y: y - 1.43, z });
      return draw.apply(this, args);
    };
  });
  const pass = (x) => page.waitForFunction((x) => window.lb.U.uTorch.value.x < x, x, { timeout: 18000 });
  await page.keyboard.press('f');
  await page.waitForFunction(() => window.lb.U.uTorch.value.y > 75);
  await shot('launch');
  await pass(-344);
  await page.keyboard.down('Shift');
  try {
    await pass(-368);
    await shot('descent');
    await pass(-378);
  } finally {
    await page.keyboard.up('Shift');
  }
  await pass(-402);
  await shot('pitch');
  await pass(-429);
  await shot('thermal');
  const frames = await page.evaluate(() => window.track.filter((p) => p.y > 30));
  const first = frames[0];
  assert.ok(Math.hypot(first.x - riversideLaunch.x, first.z - riversideLaunch.z) < 1.5);
  assert.ok(Math.abs(first.y - riversideLaunch.y) < 0.3);
  const above = frames.filter((p) => localPitch(p).d < -36 && localPitch(p).d > -59);
  assert.ok(above.length > 4);
  const clearance = Math.min(...above.map((p) => p.y - stadiumRoof(p.x, p.z)));
  const low = Math.min(...frames.map((p) => p.y));
  const gain = frames.at(-1).y - low;
  console.log('flight', { frames: frames.length, launch: first.y, low, clearance, gain });
  assert.ok(clearance > 2.5);
  assert.ok(first.y - low > 22 && gain > 4);
  await page.keyboard.press('e');
  await page.waitForFunction(({ x, z }) => {
    const p = window.lb.U.uTorch.value;
    return Math.hypot(p.x - x, p.z - z) < 0.15;
  }, forecourt);
});
