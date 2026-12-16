import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, kempeneers } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d = 0) => frontPoint(kempeneers, u, d);
const door = pt(kempeneers.door, -kempeneers.depth);

await streetWalk('w267', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Blandenstraat · Bakerij Kempeneers')
    : () => window.scene?.getObjectByName('Kempeneers_Door');
  await arrive(pt(-15.437, 5.401), pt(1.122), ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('south', pt(1.122), 0.084);
  await walk(pt(-8.825, 5.51));
  await look('join', pt(-1.372), 0.17);
  await walk(pt(-3.048, 4.237));
  await walk(pt(-3.048, 2.573));
  await look('machine', pt(-3.054), -0.058);
  await walk(pt(-1.665, 2.695));
  await look('sunflowers', pt(-0.818, -0.73), -0.083);
  if (!baseline) {
    await walk(pt(-1.821, -0.613));
    await look('left', pt(-1.866, -1.511), -0.153);
    await walk(pt(-1.741, 2.166));
  }
  await walk({ x: 1999.8, z: 4819.97 });
  await look('link', pt(0), 0.103);
  await look('lettering', pt(0.587), 0.412);
  await walk(pt(kempeneers.door, 2.551));
  await look('door', door, -0.059);
  if (!baseline) {
    await walk(pt(kempeneers.door, -0.297));
    await look('handle', door, -0.074);
    await walk(pt(kempeneers.door, 2.362));
  }
  await walk(pt(3.83, 2.479));
  await look('window', pt(3.442, -0.786), 0.026);
  await walk(pt(7.337, 3.966));
  await look('garage', pt(7.352), 0.101);
  await walk(pt(12.412, 4.821));
  await look('drive', pt(5.056), 0.133);
  await walk(pt(17.268, 5.524));
  await look('north', pt(3.372), 0.126);
  await look('gable', pt(8.691, -3.873), 0.256);
  await walk(pt(11.754, 2.837));
  await walk(pt(11.538, -3.569));
  await look('side', pt(9.552, -3.838), 0.17);
  await walk(pt(11.659, 3.072));
  await walk(pt(8.916, 6.873));
  await look('fascia', pt(1.932), 0.212);
  await walk(pt(1.654, 10.36));
  await look('front', pt(1.654), 0.206);
  if (!baseline) {
    await walk(pt(7.818, 1.128));
    await walk(pt(-5.177, 1.142));
    await walk(pt(8.747, 1.142));
  }
  await walk(pt(1.067, 5.442));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    [
      'Blandenstraat · Bakerij Kempeneers',
      'Blandenstraat · Bakkerij Kempeneers',
      'Kempeneers_Door',
      'Kempeneers_Letters',
      'Kempeneers_Bread',
    ],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0, 0] : [0, 0, 1, 1, 1]);
  await overhead(pt(2.545, -4.87), 102, -kempeneers.yaw);
});
