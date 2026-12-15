import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

// From the leftmost joint against the apartments to the Tiensestraat corner.
const x = 406.9375, z = 318.1875, yaw = Math.atan2(-19.25, -12.5625);
const c = Math.cos(yaw), s = Math.sin(yaw);
const at = (u, d) => ({ x: x + c * u + s * d, z: z - s * u + c * d });
const baseline = process.env.BASELINE === '1';

await streetWalk('alaboneur', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1100, height: 714 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Herbert Hooverplein · Alaboneur')
    : () => window.scene.getObjectByName('Alaboneur_Letters');
  const library = at(-2.2, 8.5), park = at(26, 8.5);
  await arrive(library, at(11, 0), ready, process.env.SMALL === '1');
  const surface = await page.evaluate(() => {
    const facade = window.scene.getObjectByName('Alaboneur_Letters');
    return facade ? facade.instanceMatrix.array[13] :
      window.scene.getObjectByName('Herbert Hooverplein · Alaboneur').position.y;
  });
  console.log('Paving level', surface);
  await look('library', at(11, 0), 0.145);
  await walk(park);
  await look('park', at(14, 0), 0.214);
  await walk(at(11.5, 10.85));
  await look('front', at(11.5, 0), 0.322);
  await walk(at(9.01, 10.85));
  await walk(at(9.01, 6.35));
  await walk(at(17.5, 6.5));
  await look('balcony', at(17.5, 0), 0.54);
  await walk(at(5.5, 5.5));
  await look('annex', at(5.5, 0), 0.165);
  const entrance = at(14.22, 1.94);
  await walk(entrance);
  await look('door', at(14.22, 0), 0.082);
  const p = await position();
  assert.ok(Math.hypot(p.x - entrance.x, p.z - entrance.z) < 0.44);
  await walk(at(24, 2.45));
  await walk(at(-0.5, 2.45));
  if (!baseline) {
    const names = await page.evaluate(() => ['Herbert Hooverplein · Alaboneur',
      'Alaboneur_Brick', 'Alaboneur_Letters'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(names, [0, 1, 1]);
  }
  await overhead(at(11, -4), surface + 34, yaw);
});
