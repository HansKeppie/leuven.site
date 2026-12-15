import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { tajMahal, tajPassage, frontPoint } from '../../../shared/fittedFronts.ts';

const point = (u, d) => frontPoint(tajMahal, u, d);
const passage = (u, d) => frontPoint(tajPassage, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';

await streetWalk('w305', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Lakenweversstraat · Taj Mahal')
    : () => window.scene?.getObjectByName('TajMahal_Blade');
  const centre = point(0, 0),
    door = point(tajMahal.door, 0);
  await arrive(point(-10.23, 3.69), centre, ready, small);
  await look('west', centre, 0.209);
  await walk(point(-5.86, 4.23));
  await look('letters', door, 0.54);
  await walk(point(0, 5.38));
  await look('front', centre, 0.142);
  await look('upper', centre, 0.723);
  await walk(point(8.94, 3.269));
  await look('east', centre, 0.258);
  await walk(point(5.96, 2.38));
  await look('blade', point(2.39, 0), 0.703);
  await walk(point(1.11, 2.48));
  await look('panes', point(0.161, 0), 0.084);
  await walk(point(tajMahal.door, 2.84));
  await look('door', door, 0.064);
  await walk(point(tajMahal.door, 1.34));
  await walk(point(-7.23, 2.01));
  await walk(point(7.55, 1.85));
  if (!baseline) {
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Lakenweversstraat · Taj Mahal').length),
      0,
    );
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'TajMahal_Blade').length), 1);
  }
  await overhead(point(0, -2.72), 50.7, -tajMahal.yaw);

  // The restaurant advertises its other doorway on Muntstraat.
  const second = baseline
    ? () => window.scene?.getObjectByName('Muntstraat · Casa Mia')
    : () => window.scene?.getObjectByName('TajPassage_Name');
  await arrive(passage(6.11, 3.54), passage(0, 0), second, small);
  await look('casa', passage(0, 0), 0.296);
  await walk(passage(-5.63, 3.74));
  await look('wabi', passage(0, 0), 0.301);
  await walk(passage(0, 3.99));
  await look('passage', passage(0, 0), 0.193);
  await walk(passage(0, 1.15));
  await look('inside', passage(0, -2.61), 0.051);
  await walk(passage(0, 3.71));
  if (!baseline)
    for (const name of ['TajPassage_Name', 'Muntstraat · Casa Mia', 'Muntstraat · Wabi Sabi'])
      assert.equal(await page.evaluate((n) => window.scene.getObjectsByProperty('name', n).length, name), 1);
});
