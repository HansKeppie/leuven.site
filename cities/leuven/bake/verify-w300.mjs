import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, halveShelter, tenHalve } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(tenHalve, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w300', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Karrestraat · Hoeveslagerij Ten Halve')
    : () => window.scene?.getObjectByName('TenHalve_Sign');
  const sign = front(tenHalve.garage, 0.411);
  const canopy = front(-13.024, 6.955);
  await arrive(front(-16.256, 20.371), sign, ready, small);
  await look('south', front(-8.596, 3.141), 0.046);
  await walk(front(-10.476, 16.939));
  await look('drive', front(-8.735, 4.737), 0.053);
  await look('machines', canopy, 0.026);
  await walk(front(-12.672, 11.838));
  await look('hut', canopy, 0.014);
  await walk(front(-14.022, 8.845));
  await look('freezer', front(-14.749, 4.904), -0.117);
  await look('banner', front(-13.897, 6.974), 0.359);
  if (!baseline) {
    await walk(frontPoint(halveShelter, -1.33, -0.856));
    await look('lockers', frontPoint(halveShelter, -1.33, -1.951), -0.306);
    await walk(front(-14.022, 8.845));
  }
  await walk(front(-11.336, 8.976));
  await look('potatoes', front(-11.064, 6.253), -0.151);
  await walk(front(-8.147, 10.186));
  await look('wood', front(-11.622, 5.624), -0.013);
  await look('house', front(-1.596, 0.483), 0.141);
  await walk(front(-7.594, 5.442));
  await look('yard', front(-4.254, -2.626), 0.092);
  await walk(front(-7.429, 0.821));
  await look('west', front(-5.119, -4.867), 0.201);
  await walk(front(-4.047, 4.397));
  await look('garage', front(-3.123, 0.178), 0.033);
  await look('sign', sign, 0.482);
  await walk(front(-1.123, 6.811));
  await look('front', front(-0.355, 0.294), 0.226);
  await look('roof', front(-0.49, -1.325), 0.612);
  await walk(front(1.957, 4.239));
  await look('window', front(1.035, 0.314), 0.064);
  await look('upper', front(1.099, 0.261), 0.636);
  await walk(front(-2.861, 6.336));
  await walk(front(-3.072, 11.662));
  await look('apron', front(-6.436, 2.517), 0.129);
  await walk(front(1.830, 10.783));
  await look('board', front(0.237, 8.837), -0.154);
  await walk(front(6.162, 8.776));
  await look('lawn', front(0.752, 0.873), 0.127);
  await walk(front(12.304, 5.492));
  await look('hedge', front(1.717, -0.518), 0.137);
  await walk(front(17.356, 3.356));
  await look('north', front(2.82, -0.159), 0.149);
  await walk(front(6.172, 8.894));
  await walk(front(-3.186, 13.732));
  await look('return', canopy, 0.049);
  await walk(front(-14.175, 19.469));
  if (!baseline) {
    for (const n of ['TenHalve_Sign', 'TenHalve_Canopy', 'TenHalve_Freezer', 'TenHalve_Potatoes'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length,
        'Karrestraat · Hoeveslagerij Ten Halve'),
      0,
    );
  }
  await overhead(front(-4.213, -1.725), 84.542, tenHalve.yaw);
});
