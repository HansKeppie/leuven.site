import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
// Both shops and the two drives measured from the Ridderstraat display.
const pt = (u, d) => frontPoint({ x: 3553.36, z: 1675.59, yaw: -0.3482 }, u, d);
const glass = pt(-7.3, 0),
  bevel = pt(-24.59, -1.78),
  gate = pt(-56.25, 21.03);

await streetWalk('w247', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:03:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Ridderstraat · Schoenen Torfs')
    : () => window.scene?.getObjectByName('Torfs_Name');
  await arrive(pt(-22.17, 44.013), pt(-32.68, 40.861), ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('back', pt(-32.68, 40.86), 0.036);
  await walk(pt(-16.42, 33.25));
  await look('corner', pt(-21.57, 21.08), 0.072);
  await walk(pt(-3.43, 21.61));
  await page.waitForTimeout(2820);
  await look('approach', pt(-23.51, 3.17), 0.021);
  await walk(pt(7.68, 13.77));
  await look('arrival', pt(-9.33, 1.24), 0.042);
  await look('east', pt(4.41, -6.21), 0.058);
  await walk(pt(-0.2, 10.44));
  await look('long', pt(-11.74, 0.06), 0.099);
  await walk(pt(-7.3, 12.51));
  await look('window', glass, 0.098);
  await walk(pt(-7.1, 7.24));
  await look('name', glass, 0.308);
  await walk(pt(-0.15, 3.93));
  await look('pin', pt(-3.65, 0.02), 0.084);
  await walk(pt(-6.34, 3.21));
  await look('rail', pt(-5.71, 0), -0.102);
  await walk(pt(-14.65, 3.27));
  await look('west', glass, 0.069);
  await walk(pt(-20.62, 3.25));
  await look('pier', bevel, 0.079);
  await walk(pt(-25.77, 3.35));
  await look('angle', bevel, 0.163);
  await walk(pt(-28.14, 1.746));
  await look('door', bevel, 0.229);
  if (!baseline) {
    await walk(pt(-25.206, -1.161));
    await look('bolts', pt(-24.032, -1.891), -0.375);
    await walk(pt(-28.16, 1.779));
    await look('rack', pt(-30.258, 3.884), -0.273);
    await walk(pt(-28.14, 0.224));
  }
  await walk(pt(-33.937, -2.691));
  await look('island', bevel, 0.094);
  await walk(pt(-35.561, -14.15));
  await look('side', pt(-26.34, -9.83), 0.112);
  await walk(pt(-35.778, -30.62));
  await look('n3', pt(-18.5, -24.98), 0.093);
  await look('north', pt(-36.87, 21.066), 0.033);
  await walk(pt(-35.601, -11.48));
  await look('cross', pt(-39.25, 21.06), 0.042);
  await walk(pt(-35.61, 1.859));
  await look('yellow', pt(-35.63, 21.03), 0.076);
  await walk(pt(-35.693, 9.983));
  await look('facade', pt(-37.04, 21.067), 0.111);
  await look('pair', pt(-46.148, 21.052), 0.067);
  await walk(pt(-40.099, 17.913));
  await look('display', pt(-40.87, 21.03), 0.039);
  await walk(pt(-45.918, 13.776));
  await look('slats', gate, 0.113);
  await walk(pt(-56.251, 8.734));
  await look('torfs', gate, 0.117);
  await walk(pt(-66.925, 11.31));
  await look('end', gate, 0.147);
  await walk(pt(-60.62, 16.986));
  await look('wing', gate, 0.087);
  await walk(pt(-56.25, 17.534));
  await look('opening', gate, 0.072);
  if (!baseline) {
    await look('battens', gate, 0.682);
    await walk(pt(-56.25, 20.354));
    await look('stock', pt(-56.551, 22.921), -0.067);
    await walk(pt(-56.249, 18.749));
    await look('banner', pt(-54.048, 19.964), -0.103);
    await walk(pt(-53.876, 17.126));
    await walk(pt(-50.387, 20.031));
    await walk(pt(-42.12, 20.016));
    await look('shoes', pt(-40.981, 21.439), -0.253);
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    [
      'Ridderstraat · Schoenen Torfs',
      'Ridderstraat · Bel&Bo',
      'BelBo_Name',
      'BelBo_Entry',
      'Torfs_Name',
      'Torfs_Entry',
    ],
  );
  assert.deepEqual(counts, baseline ? [1, 1, 0, 0, 0, 0] : [0, 0, 1, 1, 1, 1]);
  await overhead(pt(-26.77, 9.121), 105, 0.3482);
});
