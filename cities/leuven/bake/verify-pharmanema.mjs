import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, pharmanema as r } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';

await streetWalk('pharmanema', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Albert Woutersstraat · Pharmanema')
    : () => window.scene.getObjectByName('Pharmanema_ShopGlass');
  async function visit(site, u, d, name) {
    await walk(frontPoint(site, u, d + 0.884));
    const a = await position();
    const b = frontPoint(site, u, d);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1.196, 'reach ' + name);
    await look(name, b, -0.178);
    await walk(frontPoint(site, u, 1.98));
  }
  await arrive(frontPoint(r, -10.08, 4.538), frontPoint(r, 0.1, 0), ready, process.env.SMALL === '1');
  await look('north', frontPoint(r, 0.1, 0), 0.145);
  await walk(frontPoint(r, -6.596, 5.51));
  await look('balconies', frontPoint(r, -3.312, 0), 0.493);
  await walk(frontPoint(r, -5.23, 3.669));
  await look('window', frontPoint(r, -2.366, 0), 0.155);
  await walk(frontPoint(r, -3.56, 2.733));
  await look('shelf', frontPoint(r, -3.525, 0), 0.007);
  await walk(frontPoint(r, -0.315, 2.922));
  await look('door', frontPoint(r, -0.164, 0), 0.036);
  if (!baseline) await visit(r, r.door, r.front, 'doorstep');
  await walk(frontPoint(r, -0.417, 4.901));
  await look('name', frontPoint(r, 0.846, 0), 0.277);
  await walk(frontPoint(r, 0.24, 7.99));
  await look('front', frontPoint(r, 0.155, 0), 0.294);
  await walk(frontPoint(r, 1.814, 4.67));
  await look('brick', frontPoint(r, 1.48, 0), 0.615);
  await walk(frontPoint(r, 2.24, 2.789));
  await look('ivy', frontPoint(r, 4.241, 0), 0.106);
  await walk(frontPoint(r, 4.314, 2.987));
  await look('garage', frontPoint(r, 4.366, 0), 0.043);
  if (!baseline) await visit(r, r.garage, r.garageBack, 'bay');
  await walk(frontPoint(r, 6.97, 3.551));
  await look('stairs', frontPoint(r, 7.391, 0), 0.12);
  await walk(frontPoint(r, 7.178, 6.52));
  await look('cross', frontPoint(r, 12.46, 0), 0.653);
  await walk(frontPoint(r, 10.34, 6.938));
  await look('south', frontPoint(r, 1.267, 0), 0.186);
  await walk(frontPoint(r, 12.23, 6.424));
  await look('post', frontPoint(r, 6.669, 0), 0.171);
  await walk(frontPoint(r, 9.579, 5.962));
  await walk(frontPoint(r, 6.124, 5.32));
  await look('angle', frontPoint(r, 0.581, 0), 0.263);
  await walk(frontPoint(r, 4.49, 3.53));
  await look('entry', frontPoint(r, 0.41, 0), 0.148);
  await walk(frontPoint(r, 1.008, 2.769));
  await look('return', frontPoint(r, -2.226, 0), 0.099);
  await walk(frontPoint(r, -3.561, 2.577));
  await walk(frontPoint(r, -7.581, 2.617));
  await walk(frontPoint(r, -9.36, 5.994));
  await look('back', frontPoint(r, 0.68, 0), 0.22);
  if (!baseline) {
    const count = await page.evaluate(() => ['Albert Woutersstraat · Pharmanema',
      'Pharmanema', 'Pharmanema_ShopGlass', 'Pharmanema_Balconies', 'Pharmanema_Cross']
      .map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1, 1]);
    const oldBike = await page.evaluate(() => window.scene.children.some(({ position }) =>
      Math.hypot(position.x - 69.85, position.z + 1812.55) < 0.008));
    assert.equal(oldBike, false, 'no generated bike in the garage entrance');
  }
  await overhead(frontPoint(r, 1.951, -2.937), 59, -r.yaw);
});
