import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, hermans, hermansDoor, hermansSide } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d = 0) => frontPoint(hermans, u, d);
const entrance = (d) => frontPoint(hermansDoor, 0, d);
const side = (t, d = 0) => frontPoint(hermansSide, -t, d);

await streetWalk('w238', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Jozef Pierrestraat · Fietsen Hermans')
    : () => window.scene?.getObjectByName('Hermans_Door');
  await arrive(pt(10.941, 4.423), pt(0.01), ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('west', pt(0.01), 0.114);
  await walk(pt(5.136, 4.721));
  await look('join', pt(0.304), 0.214);
  await walk({ x: 1612.89, z: -604.62 });
  await look('link', pt(0), 0.093);
  await walk(pt(-0.027, 2.949));
  await look('window', pt(-0.048), -0.046);
  await walk(pt(-0.859, 6.257));
  await look('front', pt(-0.159), 0.237);
  await walk(pt(-3.912, 4.782));
  await look('sign', pt(-1.492), 0.402);
  await walk(pt(-11.725, 4.452));
  await look('east', hermansDoor, 0.148);
  await walk(entrance(6.735));
  await look('corner', hermansDoor, 0.184);
  await walk(entrance(3.056));
  await look('door', hermansDoor, -0.091);
  await look('flags', hermansDoor, 0.589);
  if (!baseline) {
    await walk(entrance(0.479));
    await look('handle', hermansDoor, -0.136);
    await walk(entrance(3.056));
  }
  await walk(pt(-8.138, 1.914));
  await walk(pt(-7.205, -3.91));
  await look('side', side(1.947), 0.079);
  await walk(pt(-6.144, -7.825));
  await look('bike', side(6.07), 0.051);
  await walk(pt(-5.147, -12.84));
  await look('service', side(13.425), 0.226);
  await look('return', side(1.726), 0.113);
  await walk(pt(-7.274, -8.222));
  await look('upper', side(5.12), 0.441);
  await walk(pt(-7.531, -3.815));
  await walk(pt(-7.622, 1.665));
  await walk(entrance(3.875));
  if (!baseline) {
    await walk(entrance(1.284));
    await walk(side(1.97, 1.393));
    await walk(side(8.57, 1.387));
    await walk(side(1.97, 1.393));
    await walk(entrance(1.284));
    await walk(pt(-1.163, 1.183));
    await walk(pt(1.883, 1.188));
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Jozef Pierrestraat · Fietsen Hermans', 'Hermans_Door', 'Hermans_Letters', 'Hermans_Cycles'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(-0.28, -6.841), 58, -hermans.yaw);
});
