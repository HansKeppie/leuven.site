import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, nieuwstraat, nieuwBlock } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d) => frontPoint(nieuwstraat, u, d);
const main = pt(6.176, -3.259);
await streetWalk('w315', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Nieuwstraat · Meggylicious Taart Boutique')
    : () => window.scene?.getObjectByName('Nieuwstraat_Door');
  await arrive(pt(-8.14, 26.18), pt(1.11, 3.212), ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('east', pt(4.01, 1.91), 0.051);
  await walk(pt(-0.8, 17.5));
  await look('turn', pt(3.92, 0), 0.093);
  await walk(pt(1.49, 11.39));
  await look('tower', pt(1.51, 2.393), 0.179);
  await walk(pt(5.32, 10.75));
  await look('fence', pt(1.13, 2.93), 0.135);
  await look('front', pt(5.82, -0.43), 0.11);
  await walk(pt(6.176, 7.282));
  await look('path', main, 0.054);
  await walk(pt(6.176, 3.521));
  await look('door', main, -0.083);
  await look('rail', pt(5.746, -2.14), 0.368);
  if (!baseline) {
    await walk(pt(6.315, -1.546));
    await look('bell', frontPoint(nieuwBlock, nieuwBlock.door, nieuwBlock.landing), -0.23);
    await walk(pt(6.176, 1.56));
    await walk(pt(6.101, 3.427));
    await walk(pt(3.005, 3.431));
    await walk(pt(2.508, 4.182));
    await walk({ x: 3746.07, z: 1652.87 });
    await walk(pt(2.541, 4.183));
    await walk(pt(3.005, 3.431));
    await walk(pt(5.77, 3.431));
  }
  await walk(pt(6.176, 7.611));
  await walk(pt(10.2, 7.59));
  await look('trees', main, 0.011);
  await walk(pt(12.51, 5.18));
  await look('west', pt(5.978, -1.642), 0.154);
  await walk(pt(20.48, 2.15));
  await look('bend', pt(4.99, -1.91), 0.089);
  await walk(pt(24.89, 1.38));
  await look('road', pt(4.54, 0.969), 0.084);
  await walk(pt(25.71, -10.539));
  await look('gable', pt(10.4, -11.63), 0.145);
  await walk(pt(22.945, -20.061));
  await look('curve', pt(9.884, -13.51), 0.137);
  await walk(pt(4.083, -24.149));
  await look('rear', pt(4.061, -16.649), 0.264);
  if (!baseline) {
    await walk(pt(-7.896, -19.806));
    await walk(pt(-5.864, -7.228));
    await walk(pt(-5.186, 2.527));
    await walk(pt(-4.973, 6.09));
    await walk(pt(-1.977, 6.026));
    await walk(pt(6.109, 6.84));
    await walk(pt(12.891, 4.71));
    await walk(pt(6.176, 6.642));
    await walk(pt(6.317, -1.546));
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Nieuwstraat · Meggylicious Taart Boutique', 'Nieuwstraat_Door', 'Nieuwstraat_Trees', 'Nieuwstraat_Roundels'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(4.53, -4.65), 75, -2.8181);
});
