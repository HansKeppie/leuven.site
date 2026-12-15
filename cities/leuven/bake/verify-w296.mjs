import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, voltaire } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const p = (u, d = 0) => frontPoint(voltaire, u, d);
const front = p(-2.086);
const door = p(voltaire.door);
await streetWalk('w296', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Jules Vandenbemptlaan · Voltaire')
    : () => window.scene?.getObjectByName('Voltaire_Arch');
  await arrive(p(-16.88, 5.24), front, ready, process.env.SMALL === '1');
  await look('west', front, 0.157);
  await walk(p(-10.29, 4.31));
  await look('corner', door, 0.283);
  await walk(p(-9.789, 0.02));
  await walk(p(-9.811, -3.96));
  await walk(p(-13.55, -6.2));
  await walk(p(-17.643, -10.709));
  await look('side', p(-7.36, -10.774), 0.308);
  await walk(p(-13.55, -6.2));
  await walk(p(-9.811, -3.96));
  await walk(p(-9.789, 0.02));
  await walk(p(-9.538, 3.83));
  await walk(p(-3.65, 7.898));
  await walk(p(-2.061, 10.82));
  await look('front', front, 0.209);
  await walk(p(-3.428, 4.81));
  await look('entrance', door, 0.154);
  await walk(p(voltaire.door, 2.15));
  await look('arch', door, 0.06);
  await walk(p(-3.31, 2.48));
  await walk(p(0.011, 2.456));
  await look('glass', p(-1.77), 0.047);
  await walk(p(6.687, 2.421));
  await walk(p(11.881, 7.278));
  await walk(p(18.318, 3.199));
  await walk(p(15.944, 3.018));
  await walk(p(11.132, 5.79));
  await look('east', front, 0.15);
  await walk(p(-1.222, 3.927));
  await look('name', front, 0.562);
  await walk(p(-3.356, 2.471));
  await walk(p(-9.763, 2.397));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Jules Vandenbemptlaan · Voltaire', 'Voltaire_Arch', 'Voltaire_Letters', 'Voltaire_Glass'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(p(2.42, -7.367), 75, -voltaire.yaw);
});
