import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { sizoo, frontPoint } from '../../../shared/fittedFronts.ts';

const point = (u, d) => frontPoint(sizoo, u, d);
const baseline = process.env.BASELINE === '1';

await streetWalk('w307', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Lepelstraat · Sizoo')
    : () => window.scene?.getObjectByName('Sizoo_Sign');
  const corner = point(5, -0.365),
    shelf = point(1.38, 0.45);
  const east = point(11.57, 6.84);
  // A passing car can obscure the threshold while crossing the street.
  if (process.env.EAST_ONLY === '1') {
    await arrive(east, corner, ready, process.env.SMALL === '1');
    await look('east', corner, 0.264);
    return;
  }
  await arrive(point(-8.63, 4.37), shelf, ready, process.env.SMALL === '1');
  await look('west', shelf, 0.186);
  await walk(point(-0.74, 6.93));
  await look('row', point(-0.84, 0.41), 0.295);
  await walk(point(3.47, 4.61));
  await look('shelf', shelf, 0.084);
  await walk(east);
  await look('east', corner, 0.264);
  await walk(point(7.74, 2.19));
  await look('door', corner, 0.247);
  await walk(point(6.11, 0.82));
  await walk(point(7.04, -5.76));
  await walk(point(10.49, -9.48));
  await look('north', point(5.58, -2.63), 0.201);
  await walk(point(10.74, -2.38));
  await look('side', point(5.6, -3.69), 0.133);
  await walk(point(7.07, 1.86));
  await walk(point(-8.48, 1.82));
  if (!baseline) {
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Lepelstraat · Sizoo').length), 0);
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Sizoo_Sign').length), 1);
  }
  await overhead(point(0, -2.62), 53, -sizoo.yaw);
});
