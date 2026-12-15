import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { deVaart, frontPoint } from '../../../shared/fittedFronts.ts';
const point = (u, d) => frontPoint(deVaart, u, d);
const baseline = process.env.BASELINE === '1';

await streetWalk('w186', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Havenkant · Apotheek De Vaart')
    : () => window.scene?.getObjectByName('Vaart_Cross');
  const centre = point(-3.16, 0),
    door = point(deVaart.door, 0);
  await arrive(point(-13.51, 8.67), centre, ready, process.env.SMALL === '1');
  await look('east', centre, 0.224);
  await walk(point(-7.3, 12.4));
  await look('row', point(-8.16, 0), 0.321);
  await walk(point(-1.85, 10.1));
  await look('front', point(-1.85, 0), 0.173);
  await walk(point(9.24, 7.61));
  await look('west', door, 0.227);
  await walk(point(6.7, 2.66));
  await look('cross', door, 0.416);
  await walk(point(deVaart.door, 4.65));
  await look('door', door, 0.174);
  await walk(point(deVaart.door, 1.52));
  await look('threshold', door, 0.01);
  await walk(point(deVaart.door, 2.36));
  await walk(point(-14.97, 2.36));
  await look('glass', point(-8.11, 0), 0.106);
  await walk(point(6.33, 2.36));
  if (!baseline) {
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Havenkant · Apotheek De Vaart').length),
      0,
    );
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Vaart_Cross').length), 1);
  }
  await overhead(point(-8.16, -3.2), 61, -deVaart.yaw);
});
