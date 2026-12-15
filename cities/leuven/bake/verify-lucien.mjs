import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, lucien } from '../../../shared/fittedFronts.ts';

const at = (u, d) => frontPoint(lucien, u, d);
const baseline = process.env.BASELINE === '1';

await streetWalk('lucien', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Werkhuizenstraat · Fietsen Lucien (King)')
    : () => window.scene.getObjectByName('LucienKing_Letters');
  await arrive(at(13, 5.4), at(4, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() => (window.scene.getObjectByName('LucienKing') ??
    window.scene.getObjectByName('Werkhuizenstraat · Fietsen Lucien (King)')).position.y);
  console.log('Paving level', ground);
  await look('south', at(1, 0), 0.299);
  await walk(at(0, 4));
  await look('side', at(0, 0), 0.174);
  await walk(at(-9.5, 4));
  await walk(at(-11, 12));
  await look('west', at(-3.2, -2.65), 0.226);
  await walk(at(-10.6, 6.5));
  await look('upper', at(-3.7, -2.28), 0.564);
  await walk(at(-10.45, lucien.door));
  const door = at(lucien.left, lucien.door);
  await look('door', door, 0.197);
  const eye = () => page.evaluate(() => window.cam.position.y);
  const foot = await eye();
  await walk(at(-6.23, lucien.door));
  const p = await position();
  assert.ok(Math.hypot(p.x - door.x, p.z - door.z) < 1.72);
  await look('glass', at(-4.75, -3.2), 0.052);
  const landing = await eye();
  if (!baseline) assert.ok(landing > foot + 0.69 && landing < foot + 1);
  await walk(at(-6.23, -8.85));
  await look('cycles', at(-4.71, -9.93), -0.02);
  await walk(at(-6.23, -18.93));
  if (!baseline) assert.ok(await eye() < landing - 0.73);
  await walk(at(-11, -21.76));
  await look('east', at(-4.64, -11.42), 0.232);
  await walk(at(-6.57, -22.88));
  await walk(at(lucien.plazaDoor, -28.15));
  await look('square', at(lucien.plazaDoor, -17.93), 0.364);
  await walk(at(lucien.plazaDoor, -19.68));
  await look('plaza-door', at(lucien.plazaDoor, -17.93), 0.048);
  if (!baseline) assert.ok(Math.abs(await eye() - landing) < 0.14);
  await walk(at(lucien.plazaDoor, -28.15));
  await walk(at(-6.57, -22.88));
  await walk(at(-11.56, -14.1));
  await look('sign', at(-6.24, -13.27), 0.274);
  await walk(at(-10.61, -8.81));
  await look('front', at(-4.8, -8.93), 0.24);
  await walk(at(-9.87, 4));
  await walk(at(12.1, 4));
  if (!baseline) {
    const names = await page.evaluate(() => ['Werkhuizenstraat · Fietsen Lucien (King)', 'LucienKing',
      'LucienKing_Letters', 'LucienKing_Bicycles'].map(s => window.scene.getObjectsByProperty('name', s).length));
    assert.deepEqual(names, [0, 1, 1, 1]);
  }
  await overhead(at(2.1, -8), ground + 43, -lucien.yaw);
});
