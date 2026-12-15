import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { nachtuil, frontPoint } from '../../../shared/fittedFronts.ts';
import { storefrontPoint } from '../../../shared/streetDetails.ts';

const point = (u, d) => frontPoint(nachtuil, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';

await streetWalk('w304', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-03-16T13:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Krakenstraat · De Nachtuil')
    : () => window.scene?.getObjectByName('Nachtuil_Owl');
  const centre = point(0, 0),
    door = point(nachtuil.door, 0);
  await arrive(point(-10.1, 3.84), centre, ready, small);
  await look('west', centre, 0.246);
  await walk(point(-6, 4.33));
  await look('blade', door, 0.551);
  await walk(point(0, 4.68));
  await look('front', centre, 0.119);
  await look('upper', centre, 0.972);
  await walk(point(7.84, 3.82));
  await look('east', centre, 0.269);
  await walk(point(0.61, 2.82));
  await look('owl', point(0.37, 0), 0.389);
  await walk(point(nachtuil.door, 2.94));
  await look('door', door, 0.086);
  await walk(point(nachtuil.door, 1.24));
  await walk(point(-7.23, 1.71));
  await walk(point(7.55, 1.91));
  if (!baseline) {
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Krakenstraat · De Nachtuil').length),
      0,
    );
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Nachtuil_Owl').length), 1);
  }
  await overhead(point(0, -2.79), 52.4, -nachtuil.yaw);

  // The earlier central survey gave this same name to a second, unrelated restaurant.
  const valck = (u, d) => storefrontPoint({ x: 186.02, z: 132.3, bearing: 56.53 }, u, d);
  await arrive(
    valck(-4.26, 4.24),
    valck(0, 0),
    baseline
      ? () => window.scene?.getObjectByName('Tiensestraat 10 · De Nachtuil')
      : () => window.scene?.getObjectByName('Tiensestraat 10 · De Valck'),
    small,
  );
  await walk(valck(0, 4.52));
  await look('valck', valck(0, 0), 0.097);
  await walk(valck(2.48, 1.31));
  if (!baseline)
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Tiensestraat 10 · De Nachtuil').length),
      0,
    );
});
