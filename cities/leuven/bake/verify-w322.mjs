import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, buurthuis } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const p = (u, d) => frontPoint(buurthuis, u, d);
const centre = p(-2.36, 0);
await streetWalk('w322', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Pastoriestraat · Buurthuis')
    : () => window.scene?.getObjectByName('Buurthuis_Sign');
  await arrive(p(-15.43, 7.94), centre, ready, process.env.SMALL === '1');
  await look('west', p(-4.37, 0), 0.162);
  await walk(p(-2.41, 12.21));
  await look('front', centre, 0.199);
  await walk(p(10.03, 7.56));
  await look('east', centre, 0.211);
  await walk(p(5.42, 2.92));
  await walk(p(-7.93, 2.76));
  await look('door', p(-7.66, 0), 0.032);
  await walk(p(-8.14, 1.63));
  await walk(p(-11.48, 1.66));
  await look('corner', p(-9.18, -1.72), 0.28);
  await walk(p(-11.48, -1.32));
  await look('return', p(-9.19, -1.41), 0.234);
  await walk(p(-11.43, 2.6));
  await walk(p(5.2, 2.55));
  const counts = await page.evaluate(() =>
    ['Pastoriestraat · Buurthuis', 'Buurthuis_Sign', 'Buurthuis_Tile'].map(
      (name) => window.scene.getObjectsByProperty('name', name).length,
    ),
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0] : [0, 1, 1]);
  await overhead(p(-2.36, -3.4), 74, -buurthuis.yaw);
});
