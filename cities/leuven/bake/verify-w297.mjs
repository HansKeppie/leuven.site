import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, designDistrict as site } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const p = (u, d = 0) => frontPoint(site, u, d);
const front = p(-1.22);
const door = p(site.door);
const side = p(site.right, -6.9);
await streetWalk('w297', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Justus Lipsiusstraat · Design District')
    : () => window.scene?.getObjectByName('DesignDistrict_Furniture');
  await arrive(p(-15.89, 6.78), door, ready, process.env.SMALL === '1');
  await look('east', door, 0.19);
  await walk(p(-10.68, 6.51));
  await walk(p(-9.75, 2.21));
  await walk(p(-4.42, 2.39));
  await look('approach', door, 0.143);
  await walk({ x: 762.07, z: 17.69 });
  await walk(p(0.865, 2.31));
  await look('door', door, 0.303);
  await walk(p(1.39, 1.67));
  await walk(p(2.12, 2.412));
  await walk(p(5.89, 2.84));
  await walk(p(7.85, 2.91));
  await look('corner', p(3.76, -0.58), 0.28);
  await walk(p(7.877, -3.98));
  await look('display', p(5.64, -2.61), 0.021);
  await walk(p(7.998, -7.26));
  await look('glass', side, 0.06);
  await walk(p(8.456, -14.42));
  await walk(p(10.809, -15.73));
  await look('raven', p(5.64, -6.336), 0.23);
  await walk(p(13.906, -7.63));
  await look('side', side, 0.205);
  await look('top', side, 0.838);
  await walk(p(12.32, 2.01));
  await walk(p(8.411, 4.59));
  await look('west', p(3.89, -1.92), 0.182);
  await walk(p(-1.514, 8.885));
  await look('front', front, 0.26);
  await walk(p(-9.65, 7.011));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    [
      'Justus Lipsiusstraat · Design District',
      'DesignDistrict_Furniture',
      'DesignDistrict_Entrance',
      'DesignDistrict_Letters',
    ],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(p(0.47, -5.7), 74, -site.yaw);
});
