import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, wok } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const p = (u, d) => frontPoint(wok, u, d);
const centre = p(-2.99, 0);
const oldDisplay = 'Lodewijk Engelbertus Van Arenbergplein · Wok Dynasty';
await streetWalk('w308', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Lodewijk Engelbertus Van Arenbergplein · Wok Dynasty')
    : () => window.scene?.getObjectByName('Wok_Led');
  await arrive(p(-19.62, 9.91), centre, ready, process.env.SMALL === '1');
  await look('south', centre, 0.216);
  await walk(p(-3.01, 17.46));
  await look('front', centre, 0.233);
  await walk(p(13.52, 8.45));
  await look('north', centre, 0.206);
  await walk(p(7.84, 3.65));
  await walk(p(-0.88, 4.65));
  await look('door', p(-1.47, 0), 0.118);
  await walk(p(wok.door, 1.59));
  await walk(p(-1.26, 3.36));
  await walk(p(-8.34, 3.31));
  await look('menu', p(-3.5, 0.9), 0.16);
  await walk(p(-13.11, 3.4));
  await walk(p(-2.02, 7.6));
  await look('sign', p(-1.34, 0), 0.347);
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    [oldDisplay, 'Wok_Led', 'Wok_Menu', 'Wok_Brick'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(p(-2.99, -3.4), 74, -wok.yaw);
});
