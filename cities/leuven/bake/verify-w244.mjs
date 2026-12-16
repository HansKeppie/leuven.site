import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d) => frontPoint({ x: 3776.71, z: -4469.41, yaw: 0.0684 }, u, d);
const centre = pt(1.476, 0.014);
const sign = pt(-0.972, 0.433);
const door = pt(3.778, -0.076);

await streetWalk('w244', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T13:03:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Nobelberg · Beenhouwerij Robberts')
    : () => window.scene?.getObjectByName('Robberechts_Name');
  await arrive(pt(-15.084, 4.624), centre, ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('west', centre, 0.116);
  await walk(pt(-10.291, 5.771));
  await look('join', sign, 0.139);
  await walk(pt(-6.481, 6.515));
  await look('brick', centre, 0.14);
  await look('eaves', pt(-2.096, -0.248), 0.402);
  await walk(pt(-1.051, 7.156));
  await look('shutter', sign, 0.111);
  await walk(pt(1.487, 9.518));
  await look('front', centre, 0.106);
  await look('roof', centre, 0.432);
  await walk(pt(5.739, 7.747));
  await look('right', centre, 0.121);
  await walk(pt(10.726, 6.461));
  await look('gable', door, 0.203);
  await walk(pt(16.984, 5.792));
  await look('east', centre, 0.157);
  await walk(pt(12.321, 3.268));
  await look('hedge', pt(7.153, -0.315), 0.346);
  await walk(pt(8.562, 2.428));
  await look('paving', door, 0.074);
  await walk(pt(5.755, 2.456));
  await look('panels', door, 0.025);
  await walk(pt(3.984, 3.434));
  await look('entry', door, -0.063);
  await look('sill', pt(4.127, 0.106), 0.756);
  await walk({ x: 3776.98, z: -4465.42 });
  await look('pin', centre, 0.071);
  await look('name', sign, 0.368);
  await walk(pt(-1.223, 2.277));
  await look('base', pt(0.027, 0.067), -0.216);
  await walk(pt(-3.772, 2.351));
  await look('box', sign, 0.266);
  await walk(pt(-7.467, 2.688));
  await look('return', sign, 0.095);
  if (!baseline) {
    await walk(pt(-3.229, 1.454));
    await walk(pt(-2.636, 0.782));
    await look('slats', pt(-1.903, -0.171), -0.102);
    await walk(pt(-1.193, 1.336));
    await walk(pt(0.978, 1.494));
    await look('mail', pt(1.772, 0.216), -0.182);
    await walk(pt(3.774, 1.438));
    await look('leaf', door, -0.262);
    await walk(pt(3.841, 0.663));
    await look('threshold', door, -0.934);
    await walk(pt(3.883, 1.447));
    await walk(pt(5.889, 1.583));
    await look('stack', pt(5.348, 0.225), -0.537);
    await walk(pt(8.351, 1.652));
    await look('path', sign, 0.086);
    await walk(pt(8.522, 0.117));
    await look('side', pt(5.586, -4.923), 0.288);
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    [
      'Nobelberg · Beenhouwerij Robberts',
      'Robberechts_Name',
      'Robberechts_Shutter',
      'Robberechts_Door',
      'Nobelberg · Beenhouwerij Robberechts',
    ],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0, 0] : [0, 1, 1, 1, 0]);
  await overhead(pt(1, -7.544), 57.922, -0.0684);
});
