import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d) => frontPoint({ x: -591.56, z: -4867.03, yaw: 1.455 }, u, d);
const fried = pt(-4.383, -0.987);
const door = pt(3.017, -0.919);
await streetWalk('w257', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName("Wijgmaalsesteenweg · Frituur 'De Brug'")
    : () => window.scene?.getObjectByName('DeBrug_Frituur');
  await arrive(pt(-20.688, 7.208), pt(-2.321, -0.72), ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('south', pt(-2.321, -0.72), 0.05);
  await walk(pt(-11.45, 6.287));
  await look('approach', pt(-2.161, -0.837), 0.091);
  await walk(pt(-6.43, 6.491));
  await look('join', pt(-4.049, -0.934), 0.107);
  await walk(pt(-4.383, 3.376));
  await look('frituur', fried, 0.058);
  await look('roof', pt(-1.144, -0.929), 0.465);
  await walk(pt(-2.069, 2.088));
  await look('menu', pt(-2.932, -0.919), 0.036);
  await walk({ x: -587.59, z: -4866.57 });
  await look('pin', pt(0, 0), 0.11);
  await look('name', door, 0.203);
  await walk(pt(3.018, 3.043));
  await look('door', door, 0.038);
  await walk(pt(3.112, 8.678));
  await look('front', pt(2.108, -0.877), 0.127);
  await walk(pt(7.548, 7.756));
  await look('restaurant', pt(3.394, -0.898), 0.118);
  await walk(pt(11.9, 6.73));
  await look('north', pt(3.132, -0.921), 0.085);
  await walk(pt(18.931, 5.301));
  await look('bend', pt(10.378, -0.89), 0.093);
  await walk(pt(23.621, 2.617));
  await look('corner', pt(14.55, -1.152), 0.142);
  await walk(pt(26.609, -3.014));
  await look('return', pt(16.623, -5.072), 0.116);
  await walk(pt(28.115, -11.613));
  await look('side', pt(17.92, -9.41), 0.138);
  if (!baseline) {
    await walk(pt(23.116, -13.379));
    await walk(pt(20.633, -8.83));
    await walk(pt(16.884, -0.601));
    await walk(pt(14.049, 1.008));
    await walk(pt(9.92, 1.339));
    await walk(pt(3.133, 1.132));
    await walk(pt(3.039, -0.028));
    await look('glass', door, -0.096);
    await walk(pt(3.291, 1.107));
    await walk(pt(-4.364, 1.188));
    await walk(pt(-4.365, -0.108));
    await look('notice', fried, -0.078);
    await walk(pt(-4.419, 1.189));
    await walk(pt(-12.032, 1.204));
    await walk(pt(7.62, 1.123));
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ["Wijgmaalsesteenweg · Frituur 'De Brug'", 'DeBrug_Frituur', 'DeBrug_Letters', 'DeBrug_Door'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(0.42, -3.82), 44, -1.455);
});
