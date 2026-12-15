import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { breweryPoint as at, cafeDoor, breweryFixtures, deHoorn } from '../../../shared/deHoorn.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { tilesDir } from '../../../server/src/core/load.ts';

const floor = readStreetGround(tilesDir());
await streetWalk('dehoorn-terrace', async ({ page, arrive, walk, look, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('De Hoorn')?.getObjectByName('Tafel')?.count === 8 &&
    window.scene.getObjectByName('Sluispark · paden')?.visible &&
    window.scene.getObjectByName('Sluisbank')?.count === 5;
  const start = { x: -27.86, z: -785.48 };
  const bearing = { x: start.x - 8 * Math.sin(1.14), z: start.z - 8 * Math.cos(1.14) };
  await arrive(start, bearing, ready);
  await look('park', bearing, 0.042);
  await page.evaluate(() => {
    const { e, U } = window.lb;
    const render = e.post.render;
    window.samples = [];
    e.post.render = function (scene, cam, ...args) {
      const { x, y, z } = U.uTorch.value;
      window.samples.push({ x, y: y - 1.43, z });
      return render.call(this, scene, cam, ...args);
    };
  });
  const bend = at(2.12, -17.84),
    corner = at(1.84, -5.24),
    lane = at(cafeDoor, -5.24);
  await walk(bend);
  await look('lawn', at(-7, -16.88), -0.08);
  await walk(corner);
  await look('terrace', at(-11, -1.56), 0.05);
  await walk(at(-9.4, -5.24));
  await look('chairs', at(-13.1, -1.81), -0.148);
  await walk(lane);
  await look('awning', at(-24.4, -1.35), 0.017);
  await walk(at(cafeDoor, -1.54));
  await look('door', at(cafeDoor, 0), -0.029);
  await look('water', at(-26, -8), -0.104);
  await walk(lane);
  await walk(corner);
  await walk(bend);
  await walk(start);
  const samples = await page.evaluate(() => window.samples);
  const fixtures = breweryFixtures();
  let floorGap = 0,
    step = 0,
    clearance = Infinity;
  for (const [i, { x, y, z }] of samples.entries()) {
    if (i > 0) step = Math.max(step, Math.abs(y - samples[i - 1].y));
    floorGap = Math.max(floorGap, Math.abs(y - floor(x, z)));
    for (const f of fixtures) clearance = Math.min(clearance, Math.hypot(f.x - x, f.z - z) - f.radius);
  }
  console.log({ samples: samples.length, clearance, floorGap, step });
  assert.ok(samples.length > 100 && clearance > 0.86 && floorGap < 0.002 && step < 0.03);
  await overhead(at(-17, -9), 49, -deHoorn.yaw);
});
