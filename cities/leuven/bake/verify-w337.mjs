import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, seinhuis, seinhuisSteps } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const p = (u, d) => frontPoint(seinhuis, u, d);
const street = p(0, 0);
const entrance = seinhuisSteps(0, 0);
await streetWalk('w337', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-03-29T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Sint-Lambertusstraat · Het Seinhuis')
    : () => window.scene?.getObjectByName('Seinhuis_Arch');
  await arrive(p(-14.28, 4.52), entrance, ready, process.env.SMALL === '1');
  await look('station', entrance, 0.219);
  await walk(p(-9.74, 2.7));
  await look('corner', entrance, 0.228);
  await walk(p(-8.37, 2.7));
  await walk(p(-7.87, -1.81));
  await walk(p(-9.64, -2.54));
  await walk(p(-12.5, -8.34));
  await look('bay', p(-6.48, -9.6), 0.278);
  await walk(p(-9.87, -11.97));
  await walk(p(-11.47, -5.53));
  await walk(p(-8.37, -2.34));
  await walk(seinhuisSteps(0, 3.98));
  await look('door', entrance, 0.166);
  await look('balcony', entrance, 0.762);
  await walk(seinhuisSteps(0, 1.76));
  await walk(seinhuisSteps(0, 4.16));
  await walk(p(-6.58, 2.53));
  await walk(p(-1.42, 3.65));
  await look('blade', p(-2.01, 0.57), 0.675);
  await walk(p(0.03, 8.48));
  await look('street', street, 0.326);
  await walk(p(9.77, 3.83));
  await look('west', street, 0.263);
  await walk(p(6.72, 2.39));
  await walk(p(-8.51, 2.41));
  await walk(p(-10.44, 4.62));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Sint-Lambertusstraat · Het Seinhuis', 'Seinhuis_Arch', 'Seinhuis_Sign', 'Seinhuis_Tile'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(p(-2.66, -7.77), 65, -seinhuis.yaw);
});
