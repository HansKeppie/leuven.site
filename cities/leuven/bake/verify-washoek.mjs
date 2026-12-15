import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, washoek } from '../../../shared/fittedFronts.ts';

const at = (u, d) => frontPoint(washoek, u, d);
const door = at(washoek.doorU, washoek.doorD);
const approach = (d) => ({
  x: door.x + d * Math.sin(washoek.doorYaw),
  z: door.z + d * Math.cos(washoek.doorYaw),
});
const baseline = process.env.BASELINE === '1';

await streetWalk('washoek', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Schapenstraat · De Washoek')
    : () => window.scene.getObjectByName('Washoek_Letters');
  await arrive(at(14.8, 4.2), at(4, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() =>
    (window.scene.getObjectByName('Washoek') ?? window.scene.getObjectByName('Schapenstraat · De Washoek')).position.y);
  console.log('Paving level', ground);
  await look('north', at(5, 0), 0.241);
  await walk(at(2.1, 7.44));
  await look('street', at(0, 0), 0.315);
  await walk(at(-3.15, 3.8));
  await look('sign', at(-4.81, -0.13), 0.073);
  await walk(at(-12.5, 4.8));
  await look('corner', door, 0.412);
  await look('roof', door, 0.717);
  await walk(at(-12.3, -7));
  await look('vest', at(-8.24, -2.96), 0.236);
  await walk(approach(3.21));
  await look('door', door, 0.035);
  await walk(approach(1.27));
  const p = await position();
  assert.ok(Math.hypot(p.x - door.x, p.z - door.z) < 1.62);
  await walk(approach(2.22));
  await walk(at(-6.8, 1.54));
  await walk(at(8.5, 1.52));
  if (!baseline) {
    const names = await page.evaluate(() => ['Schapenstraat · De Washoek', 'Washoek',
      'Washoek_Letters', 'Washoek_Drums'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(names, [0, 1, 1, 1]);
  }
  await overhead(at(0, -4.01), ground + 30.2, -washoek.yaw);
});
