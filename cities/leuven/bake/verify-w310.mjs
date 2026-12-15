import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, lagratcia } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const p = (u, d) => frontPoint(lagratcia, u, d);
const centre = p(-4.29, -0.21);
const door = p(lagratcia.door, -3.08);
await streetWalk('w310', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Mercatorpad · Lagratcia')
    : () => window.scene?.getObjectByName('Lagratcia_Sign');
  await arrive(p(-9.42, 7.1), centre, ready, process.env.SMALL === '1');
  await look('west', centre, 0.26);
  await walk(p(-3.54, 11.86));
  await look('front', centre, 0.363);
  await walk(p(5.52, 6.42));
  await walk(p(12.88, 2.01));
  await look('east', centre, 0.281);
  await walk(p(5.86, 3.98));
  await look('arcade', p(-0.3, -1.7), 0.283);
  await walk(p(lagratcia.door, 3.84));
  await look('door', door, 0.119);
  await walk(p(lagratcia.door, 1.35));
  if (!baseline) {
    await walk(p(lagratcia.door, -1.32));
    await look('threshold', door, -0.139);
    await walk(p(lagratcia.door, -2.16));
    await walk(p(-3.81, -1.19));
    await walk(p(-4.97, 1.44));
  }
  await walk(p(-4.52, 1.54));
  await walk(p(-9.48, 1.46));
  await look('sign', p(-9.66, -1.2), 0.384);
  await walk(p(-11.34, 2.22));
  await walk(p(-10.14, 3.05));
  await walk(p(-10.31, 5.75));
  await look('plinth', p(lagratcia.plinth, 2.98), 0.084);
  await walk(p(-4.45, 5.75));
  await walk(p(6.32, 2.91));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Mercatorpad · Lagratcia', 'Lagratcia_Sign', 'Lagratcia_Arcade', 'Lagratcia_Bronze'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(p(-4.29, -3.4), 64, -lagratcia.yaw);
});
