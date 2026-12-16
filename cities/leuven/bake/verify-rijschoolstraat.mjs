import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, galerieLouisPierre as l, louisPierreSide as v, tweebronnen as t } from '../../../shared/fittedFronts.ts';


const baseline = process.env.BASELINE === '1';

await streetWalk('rijschoolstraat', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Rijschoolstraat · Galerie Louis-Pierre')
    : () => window.scene.getObjectByName('LouisPierre_Door') && window.scene.getObjectByName('Tweebronnen_Canopy');
  async function visit(site, u, d, name) {
    await walk(frontPoint(site, u, d + (site === l ? 0.969 : 0.804)));
    const a = await position();
    const b = frontPoint(site, u, d);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < (site === l ? 1.25 : 1.16), 'reach ' + name);
    await look(name, b, -0.178);
    await walk(frontPoint(site, u, 1.98));
  }
  await arrive(frontPoint(v, 6.98, 3.951), frontPoint(v, 1.341, 0), ready, process.env.SMALL === '1');
  await look('vaart', frontPoint(v, 1.341, 0), 0.261);
  await walk(frontPoint(v, 1.371, 4.116));
  await look('side', frontPoint(v, 0.151, 0), 0.171);
  await walk(frontPoint(v, -0.274, 4.519));
  await look('ledge', frontPoint(v, -0.47, 0), 0.821);
  await walk(frontPoint(v, -3.297, 4.349));
  await look('grilles', frontPoint(v, -3.709, 0), -0.035);
  await walk(frontPoint(v, -6.737, 4.164));
  await look('lamp', frontPoint(v, -4.917, 0), 0.313);
  await walk(frontPoint(l, 10.29, 5.286));
  await look('approach', frontPoint(l, -0.565, 0), 0.352);
  await walk(frontPoint(l, 5.687, 5.349));
  await look('corner', frontPoint(l, 4.628, 0), 0.179);
  await walk(frontPoint(l, 1.71, 5.558));
  await look('windows', frontPoint(l, 0.254, 0), 0.202);
  await walk(frontPoint(l, 0.138, 6.233));
  await look('upper', frontPoint(l, -1.644, 0), 0.836);
  await walk(frontPoint(l, -3.155, 5.195));
  await look('gallery', frontPoint(l, -5.487, 0), 0.216);
  await walk(frontPoint(l, -6.67, 4.77));
  await look('door', frontPoint(l, -6.934, 0), 0.193);
  await walk(frontPoint(l, -7.976, 4.231));
  await look('ivy', frontPoint(l, -7.134, 0), 0.851);
  await walk(frontPoint(l, -10.93, 4.44));
  await look('reverse', frontPoint(l, -5.747, 0), 0.192);
  await walk(frontPoint(l, -8.092, 2.117));
  await look('press', frontPoint(l, -6.859, 0), 0.121);
  await walk(frontPoint(l, -6.861, 1.991));
  await look('name', frontPoint(l, -6.947, 0), 0.696);
  await walk(frontPoint(l, -4.16, 1.954));
  await look('sill', frontPoint(l, -4.08, 0), 0.216);
  await walk(frontPoint(l, 1.723, 1.933));
  await look('mono', frontPoint(l, 1.414, 0), 0.595);
  await walk(frontPoint(l, 4.68, 1.942));
  await look('plate', frontPoint(l, 5.342, 0), 0.385);
  await walk(frontPoint(l, 5.952, 3.195));
  await look('along', frontPoint(l, -3.815, 0), 0.121);
  await walk(frontPoint(l, -8.763, 2.846));
  await walk(frontPoint(l, -14.729, 4.951));
  await look('end', frontPoint(l, -8.53, 0), 0.39);
  await walk(frontPoint(l, -20.09, 4.915));
  await look('garden', frontPoint(l, -20.583, 0), 0.088);
  await walk(frontPoint(l, -24.473, 4.445));
  await look('gates', frontPoint(l, -26.678, 0), 0.089);
  await walk(frontPoint(t, 31.975, 4.577));
  await look('parade', frontPoint(t, 20.402, 0), 0.148);
  await walk(frontPoint(t, 27.614, 4.052));
  await look('cycle', frontPoint(t, 26.93, 0), 0.105);
  await walk(frontPoint(t, 23.238, 5.256));
  await look('south', frontPoint(t, 13.141, 0), 0.249);
  await walk(frontPoint(t, 17.395, 5.959));
  await look('stone', frontPoint(t, 17.637, 0), 0.183);
  await walk(frontPoint(t, 13.834, 5.487));
  await look('banner', frontPoint(t, 11.443, 0), 0.741);
  await walk(frontPoint(t, 10.941, 5.183));
  await look('front', frontPoint(t, 8.417, 0), 0.157);
  await walk(frontPoint(t, 8.493, 5.666));
  await look('portal', frontPoint(t, 8.433, 0), 0.118);
  await walk(frontPoint(t, 7.381, 6.358));
  await look('library', frontPoint(t, 8.128, 0), 0.615);
  await walk(frontPoint(t, 4.43, 4.846));
  await look('turn', frontPoint(t, 8.319, 0), 0.149);
  await walk(frontPoint(t, 0.11, 4.918));
  await look('red', frontPoint(t, -0.258, 0), 0.135);
  await walk(frontPoint(t, -4.86, 5.442));
  await look('orange', frontPoint(t, -4.246, 0), 0.211);
  await walk(frontPoint(t, -8.694, 5.458));
  await look('garage', frontPoint(t, -9.295, 0), 0.159);
  await walk(frontPoint(t, -11.82, 5.247));
  await look('join', frontPoint(t, -10.557, 0), 0.306);
  await walk(frontPoint(t, -14.293, 4.967));
  await look('north', frontPoint(t, -3.165, 0), 0.239);
  await walk(frontPoint(t, -7.919, 2.386));
  await look('past', frontPoint(t, 8.419, 0), 0.149);
  await walk(frontPoint(t, -0.643, 2.156));
  await look('steel', frontPoint(t, -0.773, 0), -0.011);
  await walk(frontPoint(t, 4.382, 2.35));
  await look('soffit', frontPoint(t, 8.436, 0), 0.123);
  await walk(frontPoint(t, 8.265, 1.983));
  await look('sign', frontPoint(t, 8.436, 0), 0.168);
  if (!baseline) await visit(t, t.door, -2.251, 'lobby');
  await walk(frontPoint(t, 13.781, 2.065));
  await look('back', frontPoint(t, 8.231, 0), 0.117);
  await walk(frontPoint(t, 20.479, 2.142));
  await look('exterior', frontPoint(t, 23.663, 0), 0.033);
  await walk(frontPoint(t, 27.1, 1.852));
  await look('tunnel', frontPoint(t, 26.91, 0), 0.039);
  if (!baseline) await visit(t, t.passage, -5.482, 'passage');
  await walk(frontPoint(l, -25.597, 2.215));
  await look('gate', frontPoint(l, -25.618, 0), 0.132);
  await walk(frontPoint(l, -18.305, 2.333));
  await walk(frontPoint(l, -12.595, 2.455));
  await look('return', frontPoint(l, -6.815, 0), 0.171);
  await walk(frontPoint(l, -6.962, 2.109));
  await look('steps', frontPoint(l, -6.941, 0), -0.255);
  if (!baseline) await visit(l, l.door, -0.246, 'threshold');
  if (!baseline) {
    const count = await page.evaluate(() => ['Rijschoolstraat · Galerie Louis-Pierre', 'Rijschoolstraat · Kunst in Huis',
      'GalerieLouisPierre', 'LouisPierre_Door', 'Tweebronnen', 'Tweebronnen_Canopy']
      .map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 0, 1, 1, 1, 1]);
  }
  await overhead(frontPoint(l, -31, -1.181), 79, -l.yaw);
});
