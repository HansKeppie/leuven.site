import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { fremozia, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(fremozia, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
const old = ['Rijweg · Fremozia', 'Rijweg · Bar Fit'];
await streetWalk('w249', async ({ page, arrive, walk, look }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Rijweg · Fremozia')
    : () => window.scene?.getObjectByName('Fremozia_Sign') && window.scene?.getObjectByName('BarFit_Sign');
  await arrive(front(-16.553, 6.869), front(-2.914, -1.353), ready, small);
  await look('west', front(-2.771, -1.205), 0.079);
  await walk(front(-12.692, 4.415));
  await look('stair', front(-8.746, -1.524), 0.278);
  await walk(front(-9.813, 5.938));
  await look('southwest', front(-1.217, -0.788), 0.091);
  await walk(front(-5.116, 5.488));
  await look('garage', front(-4.417, -0.978), 0.082);
  await look('upper', front(-4.288, -0.732), 0.439);
  await walk(front(-4.527, 1.601));
  await look('inset', front(-2.481, -1.671), -0.033);
  if (!baseline) {
    await walk(front(-4.027, -1.085));
    await look('door', front(-2.369, -1.181), -0.144);
    await walk(front(-4.527, 1.601));
  }
  await walk(front(-4.879, 7.676));
  await look('flowers', front(-0.109, 0.819), -0.094);
  await walk(front(0.477, 7.926));
  await look('front', front(0.132, -0.162), 0.114);
  await walk(front(1.326, 4.312));
  await look('tree', front(0.381, -0.32), 0.039);
  await look('ribbon', front(2.086, -0.486), 0.643);
  await walk(front(1.832, 1.684));
  await look('wood', front(0.628, -1.201), 0.041);
  await look('arrow', front(2.794, -0.056), -0.261);
  await walk(front(4.567, 2.676));
  await look('flooring', front(5.383, -0.837), -0.018);
  await walk(front(6.228, 5.641));
  await look('join', front(7.368, -0.465), 0.151);
  await walk(front(5.938, 8.407));
  await look('both', front(5.439, -0.343), 0.104);
  await walk(front(10.211, 7.98));
  await look('hedge', front(11.074, -0.824), 0.052);
  await walk(front(15.142, 7.648));
  await look('bar', front(13.661, -0.979), 0.135);
  await walk(front(15.529, 4.003));
  await look('balcony', front(15.295, -0.712), 0.667);
  await look('fitness', front(11.196, -0.676), 0.044);
  await walk(front(15.375, 2.051));
  await look('entry', front(15.066, -1.981), -0.029);
  if (!baseline) {
    await walk(front(15.111, -0.78));
    await look('health', front(13.067, -1.267), -0.124);
    await walk(front(15.375, 2.051));
    await walk(front(11.171, 0.805));
    await look('seats', front(11.126, -2.153), -0.315);
    await walk(front(15.375, 2.051));
  }
  await walk(front(15.679, 7.715));
  await walk(front(20.609, 8.104));
  await look('boxes', front(18.613, 2.811), -0.074);
  await walk(front(22.882, 4.034));
  await look('steps', front(19.356, -0.965), 0.291);
  await walk(front(25.274, 8.604));
  await look('east', front(14.554, -1.779), 0.105);
  await walk(front(21.893, 11.862));
  await look('southeast', front(10.747, -1.146), 0.083);
  await walk(front(15.167, 12.856));
  await look('five', front(9.941, -0.812), 0.088);
  await walk(front(5.312, 13.432));
  await look('pair', front(5.381, -0.946), 0.091);
  await walk(front(-4.817, 12.148));
  await look('return', front(3.022, -1.294), 0.079);
  if (!baseline) {
    for (const id of ['Fremozia_Sign', 'Fremozia_Doors', 'Fremozia_Parquet', 'BarFit_Sign', 'BarFit_Doors', 'BarFit_Cafe'])
      assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, id), 1);
    for (const id of old) assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, id), 0);
  }
});
