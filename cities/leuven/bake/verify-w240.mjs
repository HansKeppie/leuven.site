import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d) => frontPoint({ x: 1508.46, z: -723.27, yaw: -1.6999 }, u, d);
const centre = pt(-0.012, 0.039);
const gate = pt(-0.856, -0.162);
const door = pt(1.751, -0.257);

await streetWalk('w240', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T13:03:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Kerkstraat · Haarkapper Rudi Smets')
    : () => window.scene?.getObjectByName('Rudi_Glass');
  await arrive(pt(12.994, 4.128), centre, ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('south', centre, 0.194);
  await walk(pt(8.746, 4.952));
  await look('row', door, 0.158);
  await walk(pt(4.518, 5.211));
  await look('right', centre, 0.14);
  await look('join', pt(2.435, -0.271), 0.389);
  await walk(pt(0.141, 5.791));
  await look('front', centre, 0.121);
  await walk(pt(-0.13, 7.409));
  await look('roof', centre, 0.518);
  await walk(pt(-4.336, 5.442));
  await look('upper', pt(-2.218, -0.041), 0.481);
  await look('left', gate, 0.142);
  await walk(pt(-8.957, 5.181));
  await look('north', centre, 0.204);
  await walk(pt(-11.49, 3.28));
  await look('street', gate, 0.126);
  await walk(pt(-7.226, 2.465));
  await look('paving', centre, 0.067);
  await walk(pt(-3.872, 2.348));
  await look('edge', gate, 0.041);
  await walk(pt(-1.309, 2.385));
  await look('gate', gate, -0.049);
  await look('rail', pt(0.385, -0.056), 0.414);
  await walk({ x: 1504.49, z: -723.78 });
  await look('pin', centre, 0.071);
  await look('sill', pt(0.212, -0.11), 0.716);
  await walk(pt(1.727, 2.489));
  await look('door', door, -0.108);
  await walk(pt(3.631, 2.381));
  await look('post', door, 0.017);
  await walk(pt(7.741, 2.215));
  await look('return', gate, 0.095);
  if (!baseline) {
    await walk(pt(2.184, 2.148));
    await walk(pt(2.179, 1.203));
    await look('pier', pt(2.438, 0.038), 0.015);
    await walk(pt(1.855, 0.914));
    await look('glass', door, -0.172);
    await look('step', door, -0.924);
    await walk(pt(0.339, 0.948));
    await walk(pt(-1.034, 0.802));
    await look('panel', gate, 0.021);
    await walk(pt(-2.361, 0.877));
    await look('path', door, 0.023);
    await walk(pt(-2.217, 2.172));
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Kerkstraat · Haarkapper Rudi Smets', 'Rudi_Glass', 'Rudi_Gate', 'Rudi_Door'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(0, -6.718), 51.268, 1.6999);
});
