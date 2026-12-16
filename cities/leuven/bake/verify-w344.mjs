import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d) => frontPoint({ x: 778.62, z: -304.59, yaw: -1.0369 }, u, d);
const gate = pt(0.759, -0.216);
const grille = pt(4.493, -0.314);
const arch = pt(-2.898, -0.116);
const cabinet = pt(-8.031, 0.223);

await streetWalk('w344', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T13:03:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Vanden Tymplestraat · The Footloose')
    : () => window.scene?.getObjectByName('Footloose_Gate');
  await arrive(pt(15.993, 5.289), gate, ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('south', grille, 0.184);
  await walk(pt(10.646, 5.179));
  await look('row', gate, 0.128);
  await look('east', pt(4.971, -2.137), 0.341);
  await walk(pt(6.171, 5.317));
  await look('right', pt(0.992, -0.174), 0.083);
  await walk(pt(1.124, 5.843));
  await walk(pt(1.122, 8.754));
  await look('front', pt(-0.385, -0.144), 0.059);
  await look('roof', gate, 0.331);
  await walk(pt(1.124, 5.761));
  await walk(pt(-4.783, 5.337));
  await look('blind', arch, 0.141);
  await walk(pt(-10.339, 5.668));
  await look('left', arch, 0.072);
  await look('west', pt(-6.374, -1.239), 0.482);
  await walk(pt(-14.46, 3.288));
  await look('north', arch, 0.128);
  await walk(pt(-10.563, 2.358));
  await look('return', gate, 0.091);
  await walk(pt(-8.528, 2.018));
  await look('cabinet', cabinet, -0.184);
  await walk(pt(-5.491, 2.208));
  await look('arches', pt(-4.344, -0.116), 0.171);
  await look('pier', gate, 0.117);
  await walk(pt(-2.222, 2.06));
  await look('iron', pt(-1.36, -0.151), 0.138);
  await walk({ x: 775.18, z: -302.55 });
  await look('pin', gate, 0.045);
  await look('eaves', gate, 0.421);
  await walk(pt(0.815, 2.239));
  await look('gate', gate, -0.048);
  await walk(pt(2.506, 1.917));
  await look('number', pt(2.567, -0.264), 0.016);
  await walk(pt(4.434, 2.113));
  await look('grille', grille, 0.048);
  await walk(pt(7.094, 1.749));
  await look('street', gate, 0.172);
  await walk(pt(11.872, 1.813));
  await look('wall', grille, 0.178);
  if (!baseline) {
    await walk(pt(8.345, 1.072));
    await walk(pt(6.345, 0.728));
    await walk(pt(4.371, 0.727));
    await look('bars', grille, 0.111);
    await walk(pt(2.763, 0.825));
    await look('stone', pt(2.278, -0.228), -0.752);
    await walk(pt(0.755, 0.778));
    await look('paint', gate, -0.286);
    await look('key', gate, 0.951);
    await walk(pt(-1.318, 0.881));
    await walk(pt(-4.088, 0.918));
    await look('anchor', pt(-4.392, -0.116), 0.411);
    await walk(pt(-6.829, 1.063));
    await walk(pt(-8.132, 1.263));
    await walk(pt(-11.374, 1.286));
    await look('path', gate, 0.082);
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Vanden Tymplestraat · The Footloose', 'Footloose_Gate', 'Footloose_Paint', 'Footloose_Rings'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(-0.235, -8.816), 58.847, 1.0369);
});
