import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, vleugels } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d = 0) => frontPoint(vleugels, u, d);
const door = pt(vleugels.doorU, vleugels.doorD);

await streetWalk('w294', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Jean-Baptiste Van Monsstraat · Bakkerij Vleugels')
    : () => window.scene?.getObjectByName('Vleugels_Door');
  await arrive(pt(-11.547, 3.892), door, ready, process.env.SMALL === '1');
  await look('southwest', door, 0.163);
  await walk(pt(-6, 2.88));
  await look('approach', pt(2, -0.21), 0.155);
  await walk(pt(-1.85, 3.2));
  await look('cabinets', pt(-1.843, 0.108), -0.186);
  await walk({ x: 745.48, z: -528.09 });
  await look('link', pt(0), 0.062);
  await walk(pt(2, 2.37));
  await look('pastry', pt(2.07, -0.714), -0.052);
  await walk(pt(2.2, 6.58));
  await look('front', pt(2.18, -0.21), 0.163);
  await walk(pt(7.812, 1.827));
  await look('entry', door, 0.078);
  await walk(pt(6.26, 0.39));
  await look('door', door, -0.071);
  await walk(pt(7.827, -0.478));
  await look('sign', door, 0.519);
  await walk(pt(8.319, -3.67));
  await look('bread', pt(5.89, -3.417), -0.032);
  await walk(pt(9.473, -12.688));
  await look('northwest', pt(5.89, -3.417), 0.157);
  await walk(pt(10.47, -5.021));
  await look('side', pt(5.89, -3.417), 0.177);
  await walk(pt(11.76, 4.36));
  await look('corner', door, 0.203);
  await look('upper', door, 0.717);
  await walk(pt(6.67, 2.04));
  await look('return', pt(0.9, -0.21), 0.14);
  await walk(pt(-3.33, 2.678));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Jean-Baptiste Van Monsstraat · Bakkerij Vleugels', 'Vleugels_Door', 'Vleugels_Letters', 'Vleugels_Counter'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(0.5, -2.54), 59, -vleugels.yaw);
});
