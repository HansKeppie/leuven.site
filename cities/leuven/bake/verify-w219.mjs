import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, printingShop } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(printingShop, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w219', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-08-14T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Vlamingenstraat · Printing Shop')
    : () => window.scene?.getObjectByName('PrintingShop_Sign') && window.scene?.getObjectByName('PrintingShop_Doors');
  await arrive(front(-16.84, -10.35), front(-5.65, -2.251), ready, small);
  await look('west', front(-5.65, -2.251), 0.178);
  await walk(front(-13.31, -5.534));
  await look('blade', front(-4.066, -0.783), 0.292);
  await walk(front(-10.716, -2.932));
  await look('plaque', front(-7.719, -4.1), 0.316);
  await look('side', front(-6.081, -2.563), 0.181);
  await walk(front(-8.493, 0.184));
  await look('shutters', front(-5.635, -2.342), 0.039);
  await look('return', front(-4.533, -0.973), 0.538);
  await walk(front(-6.596, 2.772));
  await look('gutter', front(-3.391, 0.727), -0.329);
  await look('bend', front(-2.218, -0.453), 0.241);
  await walk(front(-3.015, 5.534));
  await look('front', front(-0.19, 0.017), 0.283);
  await look('roof', front(-0.394, -1.392), 0.619);
  await walk(front(-2.145, 3.437));
  await look('left', front(-1.986, 0.023), 0.062);
  await look('projecting', front(-3.548, -0.177), 0.665);
  await walk(front(-0.185, 3.666));
  await look('shop', front(-0.084, -0.015), 0.176);
  await look('step', front(-0.066, -0.012), -0.329);
  await look('name', front(0.012, 0.144), 0.403);
  await walk(front(-0.148, 1.364));
  await look('pull', front(-0.342, -0.049), -0.173);
  await walk(front(1.776, 3.134));
  await look('right', front(1.913, -0.052), 0.085);
  await look('screen', front(3.43, 0.923), 0.345);
  await walk(front(1.503, 5.918));
  await look('join', front(3.167, -0.151), 0.377);
  await walk(front(4.317, 6.131));
  await look('tree', front(-0.191, 0.039), 0.313);
  await walk(front(8.552, 6.036));
  await look('terrace', front(2.4, -0.22), 0.281);
  await walk(front(14.947, 6.201));
  await look('east', front(0.687, 0.195), 0.147);
  await walk(front(11.562, 8.836));
  await look('corner', front(5.393, 0.156), 0.236);
  await walk(front(5.593, 9.469));
  await look('neighbour', front(2.212, 0.282), 0.255);
  await walk(front(-0.576, 8.582));
  await look('square', front(0.23, -0.051), 0.244);
  await walk(front(-4.629, 5.492));
  await look('back', front(-4.116, -1.512), 0.247);
  await walk(front(-6.31, 1.903));
  await look('cornerstone', front(-3.412, 0.013), -0.033);
  await walk(front(-9.831, -2.75));
  await look('westward', front(-9.876, -7.623), 0.229);
  await walk(front(-13.239, -7.971));
  await look('windows', front(-6.004, -2.323), 0.214);
  await overhead(front(0, -0.509), 67, -0.9702);
  if (!baseline) {
    for (const id of ['Doors', 'Sign', 'Footway', 'Glass', 'Roof', 'Blade', 'Tree'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, 'PrintingShop_' + id), 1);
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Vlamingenstraat · Printing Shop').length), 0);
  }
});
