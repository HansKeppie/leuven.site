import { streetWalk } from './streetWalk.mjs';
import assert from 'node:assert/strict';
import { frontPoint, wiering } from '../../../shared/fittedFronts.ts';
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
const point = (u, d) => frontPoint(wiering, u, d),
  centre = point(0, 0);
await streetWalk('wiering', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-03-16T13:00:00Z'));
  await arrive(
    point(-10, 3.8),
    centre,
    baseline
      ? () => window.scene?.getObjectByName('Wieringstraat · Bistro Lust')
      : () => window.scene?.getObjectByName('Wiering_Decal'),
    small,
  );
  if (!baseline) {
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Wieringstraat · Bistro Lust').length),
      0,
    );
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Wiering_Gate').length), 1);
  }
  await look('south', centre, 0.316);
  await walk(point(-0.1, 5.57));
  await look('front', centre, 0.183);
  await look('upper', centre, 0.965);
  await walk(point(9.7, 4.14));
  await look('north', centre, 0.299);
  await walk(point(2.07, 2.44));
  await look('decal', point(2.1, 0), 0.179);
  await walk(point(wiering.door, 2.39));
  await look('gate', point(wiering.door, 0), 0.318);
  await walk(point(wiering.door, 1.42));
  await walk(point(-7, 1.89));
  await walk(point(6.7, 1.96));
  await overhead(point(0, -2.4), 47.1, -wiering.yaw);
});
