import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, parkpoort } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const at = (u, d) => frontPoint(parkpoort, u, d);
const { door, steps } = parkpoort;

await streetWalk('parkpoort', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Erasme Ruelensvest · Apotheek Parkpoort')
    : () => window.scene.getObjectByName('Parkpoort_Cross');
  await arrive(at(-9.2, 4.2), at(4, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() => (window.scene.getObjectByName('Parkpoort') ??
    window.scene.getObjectByName('Erasme Ruelensvest · Apotheek Parkpoort')).position.y);
  console.log('Paving level', ground);
  await look('junction', at(3.35, 0), 0.172);
  await walk(at(-3.4, 2.1));
  await walk(at(0.2, 2.1));
  await look('flat', at(0.81, 0), 0.064);
  await walk(at(steps, 2.14));
  await look('steps', at(steps, 0), 0.126);
  await walk(at(door, 2.12));
  await look('door', at(door, 0), 0.094);
  await walk(at(door, 1.26));
  const p = await position(), entry = at(door, 0);
  assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.56, 'reach the shop threshold');
  await look('glass', at(door, -0.5), -0.175);
  await walk(at(10.61, 1.87));
  await walk(at(17.71, 2.19));
  await walk(at(15.48, 5.97));
  await look('west', at(5.96, 0), 0.213);
  await walk(at(6.1, 7.17));
  await look('front', at(5.95, 0), 0.294);
  await look('upper', at(5.95, 0), 0.579);
  await walk(at(2.67, 9.56));
  await look('pair', at(3.16, 0), 0.237);
  await walk(at(door, 4));
  await look('sign', at(6.32, 0), 0.364);
  await walk(at(-3.1, 2.2));
  if (!baseline) {
    const count = await page.evaluate(() => ['Erasme Ruelensvest · Apotheek Parkpoort', 'Parkpoort',
      'Parkpoort_Cross', 'Parkpoort_Gate'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1]);
  }
  await overhead(at(3, -4), ground + 43, -parkpoort.yaw);
});
