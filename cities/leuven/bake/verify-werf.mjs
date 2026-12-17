import assert from 'node:assert/strict';
import { werf } from '../../../shared/fittedFronts.ts';
import { deWerf } from '../../../shared/werf.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = deWerf.point;
await verifyWalkIn({
  name: 'De Werf',
  site: werf,
  room: deWerf,
  mesh: 'Werf_Room',
  explore: 'knabbel',
  enter: 'Enter De Werf (E)',
  exit: 'Back to Hogeschoolplein (E)',
  old: { x: 98.79, z: 224.39, yaw: -0.6595 },
  lookAt: at(1.31, -6.27),
  async tour({ page, walk, look, frames, inside, lighting }) {
    await walk(at(0, -2.83));
    assert.equal(await inside(), true);
    await look('bar', at(1.32, -6.55), -0.03);
    await frames('Counter');
    await walk(at(-3.29, -2.68));
    await look('seats', at(-6.34, -1.23), -0.16);
    await walk(at(-3.29, -1.54));
    await look('window', at(-4.42, -0.22), -0.09);
    await lighting('night');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await look('shelter', at(1.1, -4.94), -0.13);
    await walk(at(-3.29, -2.73));
    await walk(at(0, -2.71));
    await look('exit', werf, 0);
    await walk(deWerf.approach);
    assert.equal(await inside(), false);
    await look('evening', werf, 0.18);
    await lighting('day');
    await page.getByLabel('Weather', { exact: true }).selectOption('clear', { force: true });
    await walk(at(-6, 2.4));
    await look('left', werf, 0.13);
    await walk(at(3.9, 2.4));
    await look('right', werf, 0.12);
  },
});
