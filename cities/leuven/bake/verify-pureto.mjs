import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { streetWalk } from './streetWalk.mjs';

const shops = JSON.parse(readFileSync(new URL('../static/game/windows.json', import.meta.url)));
const [, , , x, z, yaw] = shops.find(([name]) => name === 'Pureto');
const c = Math.cos(yaw), s = Math.sin(yaw);
const at = (u, d) => ({ x: x + c * u + s * d, z: z - s * u + c * d });
const baseline = process.env.BASELINE === '1';

await streetWalk('pureto', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1100, height: 714 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Tiensestraat · Pureto')
    : () => window.scene.getObjectByName('Pureto_Letters');
  const lower = at(-6.3, 3.9), upper = at(6.6, 3.9);
  const entrance = at(1.91, 1.35);
  await arrive(lower, at(0, 0), ready, process.env.SMALL === '1');
  const surface = await page.evaluate(() => {
    const facade = window.scene.getObjectByName('Pureto_Letters');
    return facade ? facade.instanceMatrix.array[13] : window.scene.getObjectByName('Tiensestraat · Pureto').position.y;
  });
  console.log('Paving level', surface);
  await look('lower', at(0, 0), 0.21);
  await walk(upper);
  await look('upper', at(0, 0), 0.21);
  await walk(at(0, 5.32));
  await look('front', at(0, 0), 0.169);
  await look('balcony', at(0, 0), 0.731);
  await walk(entrance);
  await look('door', at(1.91, 0), 0.172);
  const p = await position();
  assert.ok(Math.hypot(p.x - entrance.x, p.z - entrance.z) < 0.44);
  await walk(at(5.2, 1.92));
  await walk(at(-6.1, 1.92));
  await walk(lower);
  if (!baseline) {
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Tiensestraat · Pureto').length), 0);
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Pureto_Letters').length), 1);
  }
  await overhead(at(0, -2), surface + 32, yaw);
});
