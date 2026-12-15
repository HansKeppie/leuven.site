import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, weldadigheid } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const at = (u, d) => frontPoint(weldadigheid, u, d);
const { door, house, depth } = weldadigheid;

await streetWalk('weldadigheid', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Weldadigheidsstraat · Carrefour Express')
    : () => window.scene.getObjectByName('Weldadigheid_Letters');
  await arrive(at(-13.1, 4.5), at(door, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() => (window.scene.getObjectByName('Weldadigheid') ??
    window.scene.getObjectByName('Weldadigheidsstraat · Carrefour Express')).position.y);
  console.log('Paving level', ground);
  await look('northwest', at(door, 0), 0.198);
  await walk(at(-9.11, 2.28));
  await walk(at(door, 2.13));
  await look('entry', at(door, -depth), 0.066);
  if (!baseline) {
    await walk(at(door, -1.97));
    const { x, z } = await position(), entrance = at(door, -depth);
    assert.ok(Math.hypot(x - entrance.x, z - entrance.z) < 1.71);
    const y = await page.evaluate(() => window.lb.U.uTorch.value.y);
    assert.ok(Math.abs(y - ground - 1.43) < 0.075, 'stand on the tiled floor');
    await look('inside', at(door, -depth), 0.038);
    await look('trolleys', at(door - 2.45, -1.11), -0.165);
    const oldBike = await page.evaluate(() => window.scene.children.some(({ position }) =>
      Math.hypot(position.x - 252.4, position.z - 1030.82) < 0.01));
    assert.equal(oldBike, false, 'no bicycle through the trolley rack');
    await walk(at(door, 2.13));
  }
  await walk(at(house, 2.14));
  await look('house', at(house - 0.45, 0), 0.173);
  await walk(at(11.02, 2.2));
  await walk(at(8.27, 4.24));
  await look('southeast', at(-1.37, 0), 0.165);
  await walk(at(-0.88, 8.45));
  // Give the passing cars time to clear the view from the far pavement.
  await page.waitForTimeout(3300);
  await look('front', at(-0.93, 0), 0.203);
  await look('upper', at(-0.93, 0), 0.6);
  await walk(at(door, 5.39));
  await look('sign', at(door, 0), 0.295);
  await walk(at(-5.27, 2.48));
  await walk(at(-12.2, 2.41));
  if (!baseline) {
    const count = await page.evaluate(() => ['Weldadigheidsstraat · Carrefour Express', 'Weldadigheid',
      'Weldadigheid_Letters', 'Weldadigheid_Trolleys'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1]);
  }
  await overhead(at(-1, -6), ground + 43, -weldadigheid.yaw);
});
