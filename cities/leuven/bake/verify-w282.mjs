import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, flyBikes } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d = 0) => frontPoint(flyBikes, u, d);
const door = pt(flyBikes.door, -0.113);

await streetWalk('w282', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Gebroeders Massantstraat · Fly bikes')
    : () => window.scene?.getObjectByName('FlyBikes_Door');
  await arrive(pt(-12.684, 4.643), pt(-0.28), ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('east', pt(-0.28), 0.116);
  await walk(pt(-7.317, 3.974));
  await look('brick', pt(-3.152), 0.245);
  await walk(pt(-3.567, 2.854));
  await look('left', pt(-3.395), -0.033);
  await walk(pt(-1.88, 3.873));
  await look('sign', pt(-1.217), 0.407);
  await walk(pt(flyBikes.door, 2.688));
  await look('door', door, -0.127);
  if (!baseline) {
    await walk(pt(flyBikes.door, 0.568));
    await look('handle', door, -0.241);
    await walk(pt(flyBikes.door, 2.688));
  }
  await walk(pt(2.837, 2.648));
  await look('right', pt(2.59), -0.089);
  await walk(pt(6.758, 3.887));
  await look('pipe', pt(2.909), 0.178);
  await walk(pt(12.789, 4.435));
  await look('west', pt(-0.28), 0.089);
  await walk(pt(7.857, 5.319));
  await look('join', pt(1.621), 0.385);
  await walk(pt(-0.28, 8.438));
  await look('front', pt(-0.28), 0.265);
  await walk({ x: -2131.91, z: -2975.23 });
  await look('link', pt(0), 0.116);
  await look('gable', pt(-0.28), 0.754);
  if (!baseline) {
    await walk(pt(-5.141, 1.095));
    await walk(pt(4.589, 1.095));
    await walk(pt(-5.103, 1.095));
  }
  await walk(pt(-7.02, 3.781));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Gebroeders Massantstraat · Fly bikes', 'FlyBikes_Door', 'FlyBikes_Letters', 'FlyBikes_Cycles'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(-0.28, -2.157), 59, -flyBikes.yaw);
});
