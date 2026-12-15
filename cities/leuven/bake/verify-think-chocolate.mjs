import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { streetWalk } from './streetWalk.mjs';

const shops = JSON.parse(readFileSync(new URL('../static/game/windows.json', import.meta.url)));
const street = 'Leopold Vanderkelenstraat';
const [, , , x, z, yaw] = shops.find(([name, road]) => name === 'Think Chocolate' && road === street);
const c = Math.cos(yaw), s = Math.sin(yaw);
const at = (u, d) => ({ x: x + c * u + s * d, z: z - s * u + c * d });
const baseline = process.env.BASELINE === '1';

await streetWalk('think-chocolate', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1100, height: 714 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Leopold Vanderkelenstraat · Think Chocolate')
    : () => window.scene.getObjectByName('ThinkChocolate_Letters');
  const tea = at(-6.19, 3.48), square = at(6.6, 3.91);
  await arrive(tea, at(0, 0), ready, process.env.SMALL === '1');
  const surface = await page.evaluate(() => {
    const facade = window.scene.getObjectByName('ThinkChocolate_Letters');
    return facade ? facade.instanceMatrix.array[13] :
      window.scene.getObjectByName('Leopold Vanderkelenstraat · Think Chocolate').position.y;
  });
  console.log('Paving level', surface);
  await look('tea', at(0, 0), 0.194);
  await walk(square);
  await look('square', at(0, 0), 0.171);
  await walk(at(0, 5.84));
  await look('front', at(0, 0), 0.188);
  await look('brick', at(0, 0), 0.555);
  await walk(at(1.71, 2.45));
  await look('chocolates', at(1.71, 0), -0.024);
  const entrance = at(-1.76, 1.65);
  await walk(entrance);
  await look('door', at(-1.76, 0), 0.032);
  const p = await position();
  assert.ok(Math.hypot(p.x - entrance.x, p.z - entrance.z) < 0.44);
  await walk(at(-6.3, 2.25));
  await look('neighbour', at(-6.41, 0), 0.226);
  await walk(at(6.3, 2.25));
  if (!baseline) {
    const names = await page.evaluate(() => ['Leopold Vanderkelenstraat · Think Chocolate',
      'Leopold Vanderkelenstraat · De Theewinkel', 'ThinkChocolate_Letters'].map(
        name => window.scene.getObjectsByProperty('name', name).length,
      ));
    assert.deepEqual(names, [0, 1, 1]);
  }
  await overhead(at(0, -2), surface + 28, yaw);
});
