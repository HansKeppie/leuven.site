import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, fietsenBram } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d = 0) => frontPoint(fietsenBram, u, d);
const door = pt(fietsenBram.door, -fietsenBram.depth);

await streetWalk('w345', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Vilvoordsebaan · Fietsen Bram')
    : () => window.scene?.getObjectByName('FietsenBram_Door');
  await arrive(pt(-14.76, 9.487), pt(0.38), ready, process.env.SMALL === '1');
  // Let the terrain resample after the last block arrives.
  await page.waitForTimeout(720);
  await look('east', pt(0.38), 0.079);
  await walk(pt(-7.277, 6.374));
  await look('drive', pt(-0.88), 0.125);
  await walk(pt(-4.737, 4.27));
  await look('sign', pt(-2.893), 0.646);
  await walk(pt(-2.812, 2.427));
  await look('entrance', door, 0.038);
  if (!baseline) {
    await walk(pt(-2.812, -1.455));
    await look('detail', door, -0.113);
    await walk(pt(-2.812, 2.427));
  }
  await walk(pt(-0.56, 2.273));
  await look('bike', pt(0.058, -1.238), -0.18);
  await walk(pt(2.058, 2.273));
  await look('window', pt(1.571, -1.089), -0.052);
  await look('upper', pt(1.571, -1.089), 0.52);
  await walk(pt(5.733, 3.051));
  await look('corner', pt(0.147, -0.671), 0.108);
  await walk(pt(10.98, 2.391));
  await look('return', pt(5.962, -2.955), 0.135);
  if (!baseline) {
    await walk(pt(6.244, 0.21));
    await walk(pt(7.348, -2.693));
    await look('rail', pt(5.854, -2.948), -0.063);
  }
  await walk(pt(11.452, -2.548));
  await look('poster', pt(5.812, -2.923), 0.122);
  await walk(pt(11.392, -7.286));
  await look('side', pt(7.401, -7.776), 0.151);
  await walk(pt(11.448, -11.533));
  await look('bend', pt(8.258, -11.467), 0.173);
  await walk(pt(11.671, -4.76));
  await walk(pt(11.336, 3.923));
  await walk(pt(13.612, 8.094));
  await look('west', pt(2.78, -1.93), 0.067);
  await walk(pt(7.762, 9.592));
  await look('flags', pt(0.257, -0.546), 0.065);
  await walk(pt(-0.967, 9.335));
  await look('front', pt(0.216), 0.103);
  await walk({ x: -3814.43, z: -2579.63 });
  await look('link', pt(0), 0.093);
  if (!baseline) {
    await walk(pt(-3.319, 1.816));
    await walk(pt(4.862, 1.816));
    await walk(pt(-3.486, 1.816));
  }
  await walk(pt(-7.431, 3.753));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Vilvoordsebaan · Fietsen Bram', 'FietsenBram_Door', 'FietsenBram_Letters', 'FietsenBram_Cycles'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(0.48, -4.218), 63, -fietsenBram.yaw);
});
