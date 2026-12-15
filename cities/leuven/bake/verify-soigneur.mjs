import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

// Midpoint and direction from the tiled building's two front corners.
const x = -205.125, z = 425.625, yaw = Math.atan2(4.25, -11.875);
const c = Math.cos(yaw), s = Math.sin(yaw);
const at = (u, d) => ({ x: x + c * u + s * d, z: z - s * u + c * d });
const baseline = process.env.BASELINE === '1';

await streetWalk('soigneur', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1100, height: 714 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Pater Damiaanplein · Soigneur')
    : () => window.scene.getObjectByName('Soigneur_Letters');
  const lane = at(-8.9, 4.65), row = at(8.7, 4.33);
  await arrive(lane, at(0, 0), ready, process.env.SMALL === '1');
  const surface = await page.evaluate(() => {
    const facade = window.scene.getObjectByName('Soigneur_Letters');
    return facade ? facade.instanceMatrix.array[13] :
      window.scene.getObjectByName('Pater Damiaanplein · Soigneur').position.y;
  });
  console.log('Paving level', surface);
  await look('lane', at(0, 0), 0.188);
  await walk(row);
  await look('row', at(0, 0), 0.19);
  await walk(at(0, 9.5));
  await look('front', at(0, 0), 0.298);
  await look('roof', at(0, 0), 0.595);
  await walk(at(-2.51, 2.45));
  await look('bicycle', at(-2.51, 0), -0.024);
  const entrance = at(0, 1.65);
  await walk(entrance);
  await look('door', at(0, 0), 0.032);
  const p = await position();
  assert.ok(Math.hypot(p.x - entrance.x, p.z - entrance.z) < 0.44);
  await walk(at(7.44, 2.25));
  await look('neighbour', at(6.31, 0), 0.206);
  await walk(at(-7.44, 2.25));
  if (!baseline) {
    const names = await page.evaluate(() => ['Pater Damiaanplein · Soigneur',
      'Soigneur_Brick', 'Soigneur_Letters'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(names, [0, 1, 1]);
  }
  await overhead(at(0, -4), surface + 32, yaw);
});
