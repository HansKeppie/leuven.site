import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { coureur, frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d = 0) => frontPoint(coureur, u, d);
const { door, depth, house, window: pane } = coureur;

await streetWalk('w270', async ({ page, arrive, walk, look, overhead, position }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Borstelsstraat · de Coureur')
    : () => window.scene?.getObjectByName('Coureur_Mural');
  await arrive(pt(-13.38, 4.77), pt(door), ready, process.env.SMALL === '1');
  await look('southeast', pt(0), 0.129);
  await walk(pt(-8.23, 3.18));
  await look('approach', pt(door), 0.179);
  await walk(pt(-5.09, 2.45));
  await walk(pt(-3.276, 2.382));
  await look('paint', pt(-3.26), 0.045);
  await walk(pt(door, 2.442));
  await look('entry', pt(door, -depth), 0.044);
  if (!baseline) {
    await walk(pt(door, -1.862));
    await look('parking', pt(-3.637, -3.76), -0.307);
    await walk(pt(door, -4.526));
    const a = await position(),
      b = pt(-2.51, -depth);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 2.26);
    await look('inner', b, -0.042);
    await look('street', pt(-2.057, 2.15), 0.043);
    await walk(pt(door, -1.82));
    await walk(pt(door, 2.37));
  }
  await walk(pt(-0.67, 1.691));
  await look('sign', pt(-0.68), 0.022);
  await walk(pt(house, 2.424));
  await look('house', pt(house), 0.107);
  await walk(pt(pane, 2.553));
  await look('window', pt(pane), 0.088);
  await walk(pt(8.405, 2.509));
  await walk(pt(13.45, 4.971));
  await look('northwest', pt(-1.875), 0.148);
  await walk(pt(7.804, 4.786));
  await look('return', pt(-1.288), 0.17);
  await walk(pt(2.917, 8.704));
  await walk(pt(-0.37, 10.02));
  await look('front', pt(0), 0.219);
  await walk({ x: 2105.25, z: -1110.47 });
  await look('link', pt(-0.67), 0.039);
  await look('upper', pt(0), 0.748);
  await walk(pt(-4.306, 2.454));
  await walk(pt(-10.846, 2.716));
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Borstelsstraat · de Coureur', 'Coureur_Mural', 'Coureur_Letters', 'Coureur_Passage'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(-0.22, -4.53), 55, -coureur.yaw);
});
