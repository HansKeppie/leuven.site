import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d) => frontPoint({ x: 1499.51, z: -579.25, yaw: 3.1218 }, u, d);
const door = pt(5.18, -1.11);
const salon = pt(2.488, -0.144);
const side = pt(5.419, -4.229);
const garage = pt(-7.431, -0.101);

await streetWalk('w237', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T13:03:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Jozef Pierrestraat · Nouga Beauty')
    : () => window.scene?.getObjectByName('Nouga_Glass');
  await arrive(pt(15.993, 5.289), door, ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('west', door, 0.146);
  await walk(pt(10.646, 5.179));
  await look('corner', door, 0.143);
  await look('row', salon, 0.106);
  await walk(pt(6.171, 5.317));
  await look('right', pt(3.772, -0.174), 0.108);
  await walk(pt(2.384, 6.713));
  await look('salon', salon, 0.075);
  await look('roof', salon, 0.418);
  await walk(pt(-1.431, 7.963));
  await look('front', pt(-1.279, 0), 0.184);
  await walk(pt(-6.793, 5.668));
  await look('garage', garage, 0.043);
  await look('east', salon, 0.109);
  await walk(pt(-12.931, 4.322));
  await look('left', pt(-3.847, -0.203), 0.143);
  await walk(pt(-9.146, 2.317));
  await look('return', salon, 0.068);
  await walk(pt(-4.478, 2.401));
  await look('lintel', pt(-3.684, -0.068), 0.147);
  await walk({ x: 1499.59, z: -583.25 });
  await look('pin', salon, 0.104);
  await look('upper', pt(0.718, -0.163), 0.528);
  await walk(pt(2.461, 2.331));
  await look('script', salon, 0.021);
  await walk(pt(4.795, 2.082));
  await look('post', pt(3.812, 0), -0.103);
  await walk(pt(7.762, 1.921));
  await look('entry', door, 0.048);
  await look('plates', door, 0.516);
  await walk(pt(9.442, -1.064));
  await look('turn', door, 0.164);
  await walk(pt(9.515, -4.694));
  await look('side', side, 0.061);
  await walk(pt(8.129, -7.624));
  await look('kerkstraat', side, 0.157);
  if (!baseline) {
    await walk(pt(6.244, -6.841));
    await walk(pt(6.638, -4.842));
    await look('dresser', pt(5.199, -4.891), -0.171);
    await walk(pt(7.054, -2.327));
    await look('house', pt(6.062, -1.912), 0.011);
    await walk(pt(6.158, -0.318));
    await look('step', door, -0.583);
    await walk(pt(4.874, 1.356));
    await walk(pt(2.775, 1.223));
    await look('comb', salon, -0.041);
    await walk(pt(1.038, 1.522));
    await walk(pt(-2.836, 0.911));
    await walk(pt(-6.811, 0.946));
    await look('path', salon, 0.126);
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Jozef Pierrestraat · Nouga Beauty', 'Nouga_Glass', 'Nouga_Script', 'Nouga_Plates'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(-1.775, -3.804), 48.715, -3.1218);
});
