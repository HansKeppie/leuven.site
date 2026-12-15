import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, louis } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d = 0) => frontPoint(louis, u, d);
const door = pt(louis.door, -0.085);

await streetWalk('w303', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Kouterstraat · Louis Delhaize')
    : () => window.scene?.getObjectByName('LouisHerent_Door');
  await arrive(pt(-15.582, 12.51), pt(-0.88), ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('south', pt(-0.88), 0.097);
  await walk(pt(-9.719, 7.724));
  await look('side', pt(-5.586, -3.759), 0.118);
  await walk(pt(-6.616, 5.734));
  await walk(pt(-5.62, 1.474));
  await walk(pt(-8.957, -2.104));
  await look('poster', pt(-6.974, -4.817), 0.067);
  await walk(pt(-5.583, 1.404));
  await walk(pt(-4.569, 3.172));
  await look('flag', door, 0.03);
  await walk(pt(louis.door, 2.758));
  await look('door', door, -0.07);
  if (!baseline) {
    await walk(pt(louis.door, 0.565));
    await look('inside', door, -0.085);
    await walk(pt(louis.door, 2.758));
  }
  await walk(pt(2.117, 2.786));
  await look('name', pt(2.812), 0.069);
  await walk(pt(4.946, 2.626));
  await look('breakfast', pt(5.831), -0.077);
  await walk(pt(5.968, 3.319));
  await look('court', pt(0.113), 0.057);
  if (!baseline) {
    await walk(pt(7.341, 2.902));
    await walk(pt(-2.817, 2.902));
  }
  await walk(pt(1.598, 3.263));
  await walk(pt(1.617, 6.517));
  await look('balcony', pt(0.823), 0.494);
  await walk(pt(2.294, 10.722));
  await look('front', pt(1.817), 0.166);
  await walk(pt(3.564, 14.872));
  await look('path', pt(1.587), 0.106);
  await walk(pt(12.865, 16.248));
  await look('north', pt(1.416), 0.104);
  await walk(pt(3.473, 14.631));
  await walk(pt(1.723, 8.87));
  await walk({ x: -2270.97, z: -2382.15 });
  await look('link', pt(0), 0.114);
  await walk(pt(-4.572, 3.184));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Kouterstraat · Louis Delhaize', 'LouisHerent_Door', 'LouisHerent_Letters', 'LouisHerent_Shelves'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(0.86, 2.129), 67, -louis.yaw);
});
