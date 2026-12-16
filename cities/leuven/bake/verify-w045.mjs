import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d) => frontPoint({ x: 1136.37, z: -477.08, yaw: 2.2118 }, u, d);
const glass = pt(0.242, -1.019);
const door = pt(7.295, -2.332);
const corner = pt(-5.688, -0.212);
const red = pt(-6.809, -3.568);

await streetWalk('w045', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T09:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Diestsesteenweg · Kreatos')
    : () => window.scene?.getObjectByName('Kreatos_Entrance');
  await arrive(pt(14.197, 0.602), glass, ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('station', pt(4.664, -1.298), 0.162);
  await walk(pt(11.286, 3.147));
  await look('brick', pt(6.844, -1.821), 0.203);
  await look('join', pt(6.844, -1.821), 0.589);
  await walk(pt(7.289, 4.337));
  await look('door', door, 0.124);
  await look('window', pt(2.003, -1.267), 0.119);
  await walk(pt(2.489, 4.992));
  await look('name', glass, 0.003);
  await look('upper', pt(1.206, -1.185), 0.661);
  await walk({ x: 1139.58, z: -479.47 });
  await look('pin', glass, -0.029);
  await walk(pt(-1.413, 6.686));
  await look('front', glass, 0.091);
  await walk(pt(-1.711, 12.242));
  await look('roof', glass, 0.315);
  // Cross the bus lane before turning at the signal pole.
  await walk(pt(-3.669, 8.684));
  await walk(pt(-7.642, 9.437));
  await look('signals', pt(-3.963, 0), 0.223);
  await walk(pt(-14.148, 6.773));
  await look('east', corner, 0.247);
  await walk(pt(-12.443, 1.829));
  await look('bend', corner, 0.107);
  await look('seams', corner, 0.597);
  await walk(pt(-12.611, -3.076));
  await look('side', red, 0.11);
  await look('rails', red, 0.644);
  await walk(pt(-12.573, -8.245));
  await look('street', red, 0.123);
  await walk(pt(-9.593, -6.63));
  await look('cabinet', pt(-6.962, -5.75), -0.124);
  await walk(pt(-9.592, -3.658));
  await look('square', red, -0.018);
  await walk(pt(-9.458, -0.464));
  await look('corner', corner, 0.114);
  await walk(pt(-8.384, 3.667));
  await look('avenue', pt(-1.101, -0.621), 0.148);
  await walk(pt(-4.504, 3.196));
  await look('letters', glass, 0.109);
  await walk(pt(0.507, 2.33));
  await look('band', pt(0.697, -1.094), 0.085);
  await walk(pt(4.477, 1.823));
  await look('post', door, 0.071);
  await walk(pt(7.354, 1.229));
  await look('handle', door, -0.023);
  await walk(pt(11.732, 1.969));
  await look('return', door, 0.207);
  if (!baseline) {
    await walk(pt(7.422, -0.517));
    await walk(pt(7.368, -1.653));
    await look('leaf', pt(6.983, -2.317), -0.36);
    await walk(pt(6.668, -1.005));
    await walk(pt(4.461, -0.687));
    await look('salon', pt(4.219, -1.609), -0.237);
    await walk(pt(-2.828, 0.533));
    await walk(pt(-5.617, 0.895));
    await walk(pt(-7.193, 0.388));
    await walk(pt(-7.684, -1.11));
    await walk(pt(-7.887, -3.937));
    await walk(pt(-8.473, -6.847));
    await walk(pt(-8.652, -9.141));
    await look('path', pt(-7.213, -1.679), 0.14);
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Diestsesteenweg · Kreatos', 'Kreatos_Entrance', 'Kreatos_Letters', 'Kreatos_Salon'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(0.052, -2.607), 51.616, -2.2118);
});
