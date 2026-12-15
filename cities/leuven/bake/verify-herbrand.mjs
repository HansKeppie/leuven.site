import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { herbrand, frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { door, pole } = herbrand;
const at = (u, d) => frontPoint(herbrand, u, d);

await streetWalk('herbrand', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Middelweg · Apotheek Herbrand')
    : () => window.scene.getObjectByName('Herbrand_Cross');
  await arrive(at(-16.1, 6.43), at(0, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() => (window.scene.getObjectByName('Herbrand') ??
    window.scene.getObjectByName('Middelweg · Apotheek Herbrand')).position.y);
  console.log('Paving level', ground);
  await look('south', at(0, 0), 0.116);
  await walk(at(-12.29, 9.77));
  await look('southRoad', at(0, 0), 0.097);
  await walk(at(-9.24, 6.43));
  await look('wing', at(-3.3, 0), 0.169);
  await walk(at(-4.86, 2.37));
  await look('bell', at(-5.3, 0), -0.02);
  await walk(at(-1.43, 2.6));
  await look('display', at(-1.43, 0), -0.117);
  await walk(at(door, 2.53));
  await look('door', at(door, 0), -0.11);
  if (!baseline) {
    await walk(at(door, 0.87));
    const p = await position(), entry = at(door, 0);
    assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.16, 'reach the pharmacy threshold');
  }
  await walk(at(door, 5.01));
  await look('path', at(door, 0), -0.069);
  await walk(at(6.83, 4.49));
  await look('side', at(3.21, 0), 0.197);
  await walk(at(5.11, 6.43));
  await look('cross', at(pole, 5.52), 0.288);
  await walk(at(16.81, 6.43));
  await look('north', at(0, 0), 0.126);
  await walk(at(12.12, 7.24));
  await look('hedge', at(5.2, 4.14), 0.183);
  await walk(at(12.35, 10.45));
  await look('northRoad', at(0, 0), 0.097);
  await walk(at(0.01, 10.1));
  await look('front', at(0, 0), 0.194);
  await look('upper', at(-1.97, 0), 0.494);
  await walk(at(-8.98, 6.43));
  await walk(at(-16.3, 6.43));
  if (!baseline) {
    const count = await page.evaluate(() => ['Middelweg · Apotheek Herbrand', 'Herbrand',
      'Herbrand_Cross', 'Herbrand_Shutters'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1]);
  }
  await overhead(at(0, -4), ground + 43, -herbrand.yaw);
});
