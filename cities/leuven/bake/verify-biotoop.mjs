import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { biotoop, frontPoint } from '../../../shared/fittedFronts.ts';

const at = (u, d) => frontPoint(biotoop, u, d);
const baseline = process.env.BASELINE === '1';

await streetWalk('biotoop', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Zwartzustersstraat · De Biotoop')
    : () => window.scene.getObjectByName('Biotoop_Letters');
  await arrive(at(10, 5.6), at(-4, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() =>
    (window.scene.getObjectByName('Biotoop') ?? window.scene.getObjectByName('Zwartzustersstraat · De Biotoop')).position.y);
  console.log('Paving level', ground);
  await look('east', at(-4, 0), 0.178);
  await walk(at(-3.15, 8.35));
  await look('front', at(-4.2, 0), 0.182);
  await walk(at(-16.78, 4.52));
  await look('west', at(-8, 0), 0.189);
  await walk(at(-10.7, 2.4));
  await look('door', at(-6.72, -1.32), 0.074);
  const approach = at(-6.8, 0.85);
  await walk(approach);
  const p = await position();
  assert.ok(Math.hypot(p.x - approach.x, p.z - approach.z) < 0.45);
  await look('steps', at(-6.53, -2), 0.021);
  await walk(at(-15, 1.56));
  await walk(at(6, 1.56));
  if (!baseline) {
    const names = await page.evaluate(() => ['Zwartzustersstraat · De Biotoop', 'Biotoop',
      'Biotoop_Brick', 'Biotoop_Letters'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(names, [0, 1, 1, 1]);
  }
  await overhead(at(-5.4, -3), ground + 30, biotoop.yaw);
});
