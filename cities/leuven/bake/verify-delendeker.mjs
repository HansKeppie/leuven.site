import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { delendeker, frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { wall, home, garage, door } = delendeker;
const at = (u, d) => frontPoint(wall, u, d);

await streetWalk('delendeker', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Pakenstraat · Apotheek Delendeker')
    : () => window.scene.getObjectByName('Delendeker_Cross');
  await arrive(at(-14.45, 3.8), at(-0.2, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() => (window.scene.getObjectByName('Delendeker') ??
    window.scene.getObjectByName('Pakenstraat · Apotheek Delendeker')).position.y);
  console.log('Paving level', ground);
  await look('east', at(-0.2, 0), 0.166);
  await walk(at(-6.93, 2.1));
  await look('cross', at(0.19, 0), 0.205);
  await walk(at(garage, 2.15));
  await look('garage', at(garage, 0), -0.09);
  await walk(at(home, 2.1));
  await look('steps', at(home, 0), -0.094);
  await walk(at(0.48, 2.14));
  await look('display', at(0.48, 0), 0.038);
  await walk(at(door, 2.23));
  await look('door', at(door, 0), -0.057);
  await walk(at(door, 1.31));
  const p = await position(), entry = at(door, 0);
  assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.61, 'reach the pharmacy ramp');
  await look('ramp', at(door, 0), -0.691);
  await walk(at(5.41, 1.84));
  await look('name', at(4.09, 0), 0.088);
  await walk(at(12.35, 2.2));
  await walk(at(15.75, 4.4));
  await look('west', at(0.04, 0), 0.17);
  await walk(at(door, 4.17));
  await look('shop', at(door, 0), 0.091);
  await walk(at(0.24, 8.48));
  await look('front', at(0, 0), 0.251);
  await look('upper', at(0, 0), 0.621);
  await walk(at(-4.7, 5.63));
  await look('join', at(0, 0), 0.348);
  await walk(at(-10.8, 2.12));
  if (!baseline) {
    const count = await page.evaluate(() => ['Pakenstraat · Apotheek Delendeker', 'Delendeker',
      'Delendeker_Cross', 'Delendeker_Ramp'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1]);
  }
  await overhead(at(0, -4), ground + 43, -wall.yaw);
});
