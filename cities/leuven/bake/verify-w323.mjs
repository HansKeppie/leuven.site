import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, paswerkerij } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(paswerkerij, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w323', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Paswerkerij · Kleine Monstertjes')
    : () => window.scene?.getObjectByName('Paswerkerij_Portico');
  await arrive(front(-24.911, 2.741), front(-11.893, 3.433), ready, small);
  await look('north', front(-11.114, 3.431), 0.137);
  await walk(front(-20.444, 2.983));
  await look('join', front(-13.556, 5.615), 0.191);
  await walk(front(-17.484, 1.987));
  await look('projection', front(-12.468, 5.434), 0.389);
  await look('recess', front(-12.683, 6.873), 0.011);
  await walk(front(-15.247, 2.136));
  await look('office', front(-13.657, 6.878), 0.161);
  await look('bikes', front(-12.346, 6.453), -0.216);
  await walk(front(-12.331, 1.373));
  await look('overhang', front(-12.438, 5.416), 0.475);
  await look('entrance', front(-11.567, 6.866), -0.055);
  await walk(front(-11.783, 3.721));
  await look('under', front(-12.967, 6.837), 0.032);
  await walk(front(-10.276, 2.637));
  await look('lane', front(-0.49, 2.443), 0.083);
  await walk(front(-7.676, 1.963));
  await look('return', front(-13.056, 5.531), 0.18);
  await look('planter', front(-5.087, 5.917), -0.123);
  await walk(front(-5.34, 3.387));
  await look('window', front(-3.115, 0), 0.038);
  await walk(front(-2.469, 3.813));
  await look('pin', front(-0.113, -1.391), 0.178);
  await walk(front(-1.401, 6.528));
  await look('both', front(-1.061, -0.262), 0.181);
  await walk(front(-0.769, 9.883));
  await look('roof', front(-1.46, 0.026), 0.348);
  await look('junction', front(-1.49, 1.631), 0.075);
  await walk(front(-1.211, 5.341));
  await walk(front(-0.257, 3.181));
  await look('bay', front(-0.095, -1.414), 0.039);
  await look('gallery', front(0.143, -1.413), 0.542);
  await walk(front(0.545, 1.637));
  await look('frosted', front(-1.689, -0.819), -0.072);
  await look('curtain', front(0.044, -1.461), 0.003);
  await walk(front(2.339, 2.668));
  await look('corner', front(-1.689, -0.812), 0.103);
  await walk(front(5.687, 2.579));
  await look('opposite', front(-2.81, 2.218), 0.137);
  await walk(front(10.378, 2.913));
  await look('south', front(-3.461, 2.19), 0.135);
  await walk(front(4.518, 2.052));
  await walk(front(0.871, 2.911));
  await look('drain', front(-4.814, 2.712), -0.306);
  await walk(front(-3.282, 1.918));
  await look('even', front(-8.373, 6.223), 0.136);
  await walk(front(-6.457, 2.399));
  await walk(front(-9.783, 2.166));
  await look('back', front(-12.429, 5.703), 0.162);
  if (!baseline) {
    for (const n of ['Paswerkerij_Portico', 'Paswerkerij_Frosted', 'Paswerkerij_Drain', 'Paswerkerij_Bikes'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length,
        'Paswerkerij · Kleine Monstertjes'),
      0,
    );
  }
  await overhead(front(-6.319, 3.716), 66.944, paswerkerij.yaw);
});
