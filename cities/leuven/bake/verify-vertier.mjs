import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, vertier } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { door, yaw } = vertier;
const at = (u, d) => frontPoint(vertier, u, d);
const entry = at(door, -0.162);

await streetWalk('vertier', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Kapelstraat · Het Vertier')
    : () => window.scene.getObjectByName('Vertier_Door');
  await arrive(at(-18.647, -0.709), entry, ready, process.env.SMALL === '1');
  const h = await page.evaluate(() => (window.scene.getObjectByName('Vertier') ??
    window.scene.getObjectByName('Kapelstraat · Het Vertier')).position.y);
  console.log('Ground level', h);
  await look('north', at(-10.733, -2.202), 0.083);
  await walk(at(-13.838, 0.748));
  await look('bend', entry, 0.068);
  await walk(at(-8.879, 1.879));
  await look('stable', entry, -0.019);
  await walk(at(-3.985, 2.736));
  await look('door', entry, -0.054);
  await walk(at(0.952, 3.294));
  await look('reverse', entry, -0.082);
  await walk(at(5.823, 3.503));
  await look('gable', at(4.563, 0), 0.228);
  await walk(at(10.944, 3.947));
  await look('side', at(7.741, -0.316), 0.23);
  await walk(at(15.891, 4.068));
  await look('south', at(7.779, -1.329), 0.182);
  await walk(at(13.93, 0.164));
  await look('drive', at(8.121, -5.312), 0.147);
  await walk(at(11.193, -2.14));
  await look('blue', at(7.91, -2.018), 0.081);
  await walk(at(10.946, -5.27));
  await look('windows', at(8.074, -5.238), 0.125);
  await walk(at(11.031, -7.42));
  await walk(at(11.146, -4.145));
  await walk(at(10.758, -1.92));
  await walk(at(9.553, 1.522));
  await walk(at(7.814, 2.877));
  await look('posts', at(0.156, 0.407), 0.044);
  await walk(at(4.231, 3.224));
  await walk(at(1.482, 3.117));
  await look('sign', at(-1.728, 0.602), 0.213);
  await walk(at(-0.317, 2.814));
  await look('path', at(door, 0.341), -0.273);
  await walk(at(-2.871, 2.875));
  await look('mosaic', entry, -0.062);
  await walk(at(-2.821, 1.797));
  await look('bracket', at(door, 0), 0.457);
  if (!baseline) {
    await walk(at(-2.842, 0.817));
    const p = await position();
    assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.27, 'reach the step at number 20');
    await look('threshold', entry, -0.709);
  }
  await walk(at(-2.831, 2.421));
  await walk(at(-6.314, 1.989));
  await look('flowers', at(-4.921, -0.145), -0.424);
  await walk(at(-9.473, 1.28));
  await look('return', at(-9.674, -1.842), -0.04);
  await walk(at(-12.463, 0.644));
  await walk(at(-15.225, -0.631));
  await walk(at(-16.738, -2.298));
  await walk(at(-17.336, -5.54));
  await look('end', at(-13.581, -5.896), 0.095);
  await walk(at(-16.89, -1.733));
  await walk(at(-13.547, 1.591));
  await walk(at(-9.116, 3.491));
  await look('ridge', at(-4.873, -0.344), 0.378);
  await walk(at(-5.112, 4.583));
  await look('approach', entry, 0.103);
  await walk(at(-0.429, 5.416));
  await look('across', at(door, 0), 0.136);
  await walk(at(4.912, 5.979));
  await look('join', at(1.118, 0), 0.305);
  await walk(at(9.424, 6.122));
  await look('lane', at(4.266, -0.188), 0.206);
  if (!baseline) {
    const count = await page.evaluate(() => ['Kapelstraat · Het Vertier', 'Vertier', 'Vertier_Brackets',
      'Vertier_Door', 'Vertier_Mosaic'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1, 1]);
  }
  await overhead(at(-1.613, -6.442), h + 40, -yaw);
});
