import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { rumba, frontPoint } from '../../../shared/fittedFronts.ts';

const point = (u, d) => frontPoint(rumba, u, d);
const baseline = process.env.BASELINE === '1';

await streetWalk('w301', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Kiekenstraat · Rumba & Co')
    : () => window.scene?.getObjectByName('Rumba_Letters');
  const centre = point(0, 0),
    door = point(rumba.door, 0);
  await arrive(point(-9.78, 3.71), centre, ready, process.env.SMALL === '1');
  await look('west', centre, 0.254);
  await walk(point(-5.96, 3.67));
  await look('posters', point(-5.95, 0), 0.122);
  await walk(point(0, 4.38));
  await look('doors', centre, 0.121);
  await look('sign', centre, 0.918);
  await walk(point(8.42, 3.44));
  await look('east', centre, 0.255);
  await walk(point(5.47, 3.69));
  await look('blade', centre, 0.713);
  await walk(point(rumba.pop, 1.38));
  await walk(point(rumba.door, 2.86));
  await look('main', door, 0.095);
  await walk(point(rumba.door, 1.38));
  await walk(point(-9.54, 1.73));
  await walk(point(8.76, 1.81));
  if (!baseline) {
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Kiekenstraat · Rumba & Co').length),
      0,
    );
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Rumba_Letters').length), 1);
  }
  await overhead(point(0, -2.42), 49.6, -rumba.yaw);
});
