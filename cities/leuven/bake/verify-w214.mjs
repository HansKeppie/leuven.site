import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { smidse, frontPoint } from '../../../shared/fittedFronts.ts';
const point = (u, d) => frontPoint(smidse, u, d);
const baseline = process.env.BASELINE === '1';

await streetWalk('w214', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Sluisstraat · De Smidse')
    : () => window.scene?.getObjectByName('Smidse_Directory');
  const centre = point(4, 0),
    corner = point(-8.8, 0),
    doors = point(-10, -10.65);
  await arrive(point(23.1, 7.5), centre, ready, process.env.SMALL === '1');
  await look('south', point(15, 0), 0.226);
  await walk(point(-0.2, 7.35));
  await look('front', centre, 0.224);
  await walk(point(-16.9, 6.7));
  await look('north', corner, 0.216);
  await walk(point(-10.2, 3.65));
  await look('directory', corner, 0.282);
  await walk(point(-14.65, 1.52));
  await look('court', point(-10, -5.68), 0.161);
  await walk(point(-16.8, -10.65));
  await look('doors', doors, 0.192);
  for (const [number, depth] of [
    [10, -8.34],
    [12, -12.64],
  ]) {
    await walk(point(-13.32, depth));
    await look(String(number), point(-10, depth), 0.098);
    await walk(point(-11.55, depth));
    await walk(point(-13.32, depth));
  }
  await walk(point(-14.5, -19.8));
  await look('return', doors, 0.174);
  await walk(point(-13.9, 2.71));
  await walk(point(21.3, 2.71));
  if (!baseline) {
    for (const name of ['Caffé Coiffée', 'De Smidse'])
      assert.equal(
        await page.evaluate((name) => window.scene.getObjectsByProperty('name', 'Sluisstraat · ' + name).length, name),
        0,
      );
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Smidse_Directory').length), 1);
  }
  await overhead(point(5.5, -11.2), 66, -smidse.yaw);
});
