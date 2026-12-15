import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, smederij } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d = 0) => frontPoint(smederij, u, d);
const door = pt(smederij.door, -0.155);

await streetWalk('w347', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Warotstraat · De Smederij')
    : () => window.scene?.getObjectByName('Smederij_Door');
  await arrive(pt(-13.268, 5.219), pt(0.55), ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('west', pt(0.55), 0.145);
  await walk(pt(-7.384, 4.184));
  await look('passage', pt(-4.46, -2.02), 0.134);
  await walk(pt(-5.372, 3.313));
  await look('board', pt(-3.657), -0.077);
  await walk(pt(-3.295, 2.583));
  await look('left', pt(-2.486), 0.037);
  await walk(pt(-1.064, 2.726));
  await look('lettering', pt(-0.177), 0.553);
  await walk(pt(2.506, 2.793));
  await look('window', pt(2.508), -0.071);
  await walk(pt(smederij.door, 2.62));
  await look('door', door, -0.137);
  if (!baseline) {
    await walk(pt(smederij.door, 0.619));
    await look('handle', door, -0.156);
    await walk(pt(smederij.door, 2.62));
  }
  await walk(pt(8.783, 2.435));
  await look('ramp', door, -0.089);
  await walk(pt(11.925, 1.745));
  await look('side', pt(6.85, -3.2), 0.147);
  await walk(pt(14.316, 5.423));
  await look('east', pt(1.621), 0.144);
  await walk(pt(8.018, 5.534));
  await look('gable', pt(3.683), 0.409);
  await walk(pt(1.196, 8.438));
  await look('front', pt(1.196), 0.217);
  // A second exposure in case a vehicle passes between the façades.
  await page.waitForTimeout(1450);
  await look('across', pt(1.196), 0.217);
  await walk({ x: -4089.49, z: -2007.83 });
  await look('link', pt(0), 0.131);
  if (!baseline) {
    await walk(pt(-6.12, 2.243));
    await walk(pt(7.661, 2.243));
    await walk(pt(-6.12, 2.243));
    await walk(pt(-5.78, -2.673));
    await look('alley', pt(-4.49, -6.781), 0.008);
  }
  await walk(pt(-7.02, 3.781));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Warotstraat · De Smederij', 'Smederij_Door', 'Smederij_Letters', 'Smederij_Racks'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(1.196, -6.232), 69, -smederij.yaw);
});
