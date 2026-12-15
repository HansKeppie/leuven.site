import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, pharmacare } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { doorU, doorD, yaw } = pharmacare;
const at = (u, d) => frontPoint(pharmacare, u, d);

await streetWalk('pharmacare', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Termerestraat · Pharmacare')
    : () => window.scene.getObjectByName('Pharmacare_Cross');
  await arrive(at(-17.46, 10.06), at(3.819, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() => (window.scene.getObjectByName('Pharmacare') ??
    window.scene.getObjectByName('Termerestraat · Pharmacare')).position.y);
  console.log('Paving level', ground);
  await look('north', at(3.819, 0), 0.097);
  await walk(at(-11.26, 9.78));
  await look('cross', at(0.94, 0), 0.159);
  await walk(at(-5.735, 8.205));
  await look('bikes', at(-2.223, 2.793), -0.145);
  await walk(at(-1.533, 8.449));
  await look('corner', at(2.418, 0), 0.212);
  await walk(at(2.25, 9.773));
  await look('front', at(2.25, 0), 0.177);
  await look('parking', at(2.25, 0), -0.131);
  await walk(at(5.512, 4.14));
  await look('sign', at(6.182, 0), 0.353);
  await walk(at(8.014, 2.382));
  await look('return', at(6.513, 0), 0.107);
  await walk(at(11.723, 2.173));
  await look('path', at(8.324, -2.471), 0.196);
  await walk(at(12.046, -1.873));
  await look('entry', at(doorU, doorD), -0.018);
  if (!baseline) {
    await walk(at(8.421, doorD));
    const p = await position(), entry = at(doorU, doorD);
    assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.31, 'reach the recessed shop entrance');
    await look('threshold', entry, -0.66);
    await walk(at(11.88, doorD));
  }
  await walk(at(12.121, -5.063));
  await look('side', at(8.193, -2.573), 0.162);
  await walk(at(11.813, -2.36));
  await walk(at(10.49, 3.54));
  await walk(at(10.398, 8.814));
  await look('court', at(1.904, 0), 0.149);
  await walk(at(18.54, 10.148));
  await look('south', at(3.819, 0), 0.144);
  await walk(at(9.391, 10.426));
  await walk(at(5.662, 7.072));
  await look('upper', at(3.543, -1.086), 0.385);
  await walk(at(1.417, 2.983));
  await look('glass', at(2.278, 0), 0.053);
  await walk(at(-3.283, 2.183));
  await look('overhang', at(-1.461, -2.86), 0.161);
  await walk(at(-7.779, 2.462));
  await walk(at(-10.017, -2.421));
  await look('house', at(-2.484, -3.536), 0.243);
  await walk(at(-14.45, 7.14));
  if (!baseline) {
    const count = await page.evaluate(() => ['Termerestraat · Pharmacare', 'Pharmacare',
      'Pharmacare_Cross', 'Pharmacare_Door'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1]);
  }
  await overhead(at(2.55, -3.4), ground + 43, -yaw);
});
