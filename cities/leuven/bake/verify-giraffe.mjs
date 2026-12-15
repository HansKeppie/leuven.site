import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, giraffe } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const at = (u, d) => frontPoint(giraffe, u, d);
const { side, door } = giraffe;

await streetWalk('giraffe', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Prins-Regentplein · Frituur Giraffe')
    : () => window.scene.getObjectByName('Giraffe_Sign');
  await arrive(at(-17.42, 3.55), at(-2, -2.23), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() => (window.scene.getObjectByName('Giraffe') ??
    window.scene.getObjectByName('Prins-Regentplein · Frituur Giraffe')).position.y);
  console.log('Paving level', ground);
  await look('northwest', at(-2, -2.23), 0.081);
  await walk(at(-10.5, 2.77));
  await look('court', at(-5.3, -4.7), 0.022);
  await walk(at(-6.77, 3.075));
  await look('corner', at(side, -2.315), 0.026);
  await walk(at(-7.08, -1.47));
  await look('fascia', at(side, -4.767), 0.154);
  await walk(at(-7.22, door));
  await look('shop', at(side, door), 0.062);
  if (!baseline) {
    await walk(at(-4.13, door));
    const p = await position(), entry = at(side, door);
    assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.53, 'reach the shop doorway');
    await look('counter', at(side, door), -0.063);
    await walk(at(-7.22, door));
  }
  await walk(at(-7.22, -8.17));
  await look('terrace', at(-10.183, -3.49), -0.118);
  await walk(at(-7.22, -5.86));
  await walk(at(-6.98, 2.8));
  await walk(at(-1.28, 3.08));
  await look('glass', at(-1.12, -0.2), 0.039);
  await walk(at(2.43, 2.8));
  await look('bench', at(1.34, -1.4), -0.12);
  if (!baseline) {
    await walk(at(2.676, -0.244));
    await look('shelter', at(-1.202, -1.16), -0.116);
    await walk(at(2.43, 2.8));
  }
  await walk(at(5.41, 2.72));
  await walk(at(12.35, 2.72));
  await walk(at(15.75, 4.4));
  await look('southeast', at(-0.88, -1.1), 0.066);
  await walk(at(2.43, 5.17));
  await walk(at(0.24, 8.48));
  await look('roof', at(0, -0.74), 0.174);
  await walk(at(-4.7, 5.63));
  await walk(at(-10.8, 2.81));
  if (!baseline) {
    const count = await page.evaluate(() => ['Prins-Regentplein · Frituur Giraffe', 'Giraffe',
      'Giraffe_Sign', 'Giraffe_Bench'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1]);
  }
  await overhead(at(-3.9, -4), ground + 43, -giraffe.yaw);
});
