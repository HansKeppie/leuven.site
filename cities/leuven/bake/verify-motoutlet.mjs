import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, motoutlet } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { door, yaw, selekt } = motoutlet;
const at = (u, d) => frontPoint(motoutlet, u, d);

await streetWalk('motoutlet', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Neringenweg · Motoutlet')
    : () => window.scene.getObjectByName('Motoutlet_Selekt');
  // Start at the street entrance and walk all the way to number 3106.
  await arrive({ x: 1320.6, z: 3461.96 }, selekt, ready, process.env.SMALL === '1');
  const h = await page.evaluate(() => (window.scene.getObjectByName('Motoutlet') ??
    window.scene.getObjectByName('Neringenweg · Motoutlet')).position.y);
  console.log('Ground level', h);
  await look('old', selekt, 0.151);
  await walk(at(45.17, -1.47));
  await look('showroom', at(36.071, -11.22), 0.074);
  await walk(at(36.28, 5.63));
  await look('turn', at(31.45, -2.577), 0.082);
  await walk(at(27.61, 8.61));
  await look('both', at(19.561, -3.986), 0.093);
  await walk(at(24.48, 15.725));
  await walk(at(20.16, 21.5));
  await look('north', at(4.58, 0.1), 0.034);
  await walk(at(13.491, 23.869));
  await look('yard', at(-1.198, 0.01), 0.046);
  await walk(at(5.87, 24.46));
  await walk(at(-1.85, 24.129));
  await look('road', at(-1.198, 0.01), 0.064);
  await walk(at(-10.918, 24.216));
  await look('south', at(0.39, 0), 0.044);
  await walk(at(-5.68, 19.718));
  await walk(at(-5.91, 11.218));
  await look('join', at(-6.762, 0), 0.064);
  await walk(at(-6.216, 5.614));
  await look('corner', at(-2.01, 0), 0.084);
  await walk(at(-4.021, 3.737));
  await look('entry', at(door, 0), 0.078);
  await look('canopy', at(door, 0), 0.464);
  if (!baseline) {
    await walk(at(door, 1.005));
    const p = await position(), entry = at(door, -0.18);
    assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.47, 'reach the doors through the striped barriers');
    await look('threshold', entry, -0.578);
  }
  await walk(at(-4.021, 3.975));
  await walk(at(0.513, 3.121));
  await look('glass', at(2.16, 0), -0.056);
  await walk(at(4.617, 2.52));
  await look('stock', at(5.778, 0), -0.042);
  await walk(at(7.512, 4.471));
  await look('name', at(3.77, 0), 0.31);
  await walk(at(11.066, 2.976));
  await look('return', at(7.57, -1.847), 0.094);
  await walk(at(12.245, -3.491));
  await walk(at(12.486, -7.84));
  await look('side', at(8.73, -5.64), 0.095);
  await walk(at(12.78, 1.841));
  await look('lane', at(25.743, -3.319), 0.026);
  await walk(at(12.137, 6.148));
  await look('steps', at(1.34, -1.82), 0.148);
  await walk(at(9.74, 11.82));
  await look('flags', at(15.56, 12.967), 0.115);
  await walk(at(8.167, 16.79));
  await look('east', at(0, 0.001), 0.061);
  await walk(at(-1.178, 16.405));
  await look('front', at(-1.212, -0.08), 0.078);
  if (!baseline) {
    const count = await page.evaluate(() => ['Neringenweg · Motoutlet', 'Motoutlet',
      'Motoutlet_Selekt', 'Motoutlet_Door', 'Motoutlet_Sign'].map(name =>
      window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1, 1]);
  }
  await overhead(at(11.526, 0.04), h + 56, -yaw);
});
