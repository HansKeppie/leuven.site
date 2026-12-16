import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, joker } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(joker, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
const old = ['Boekhandelstraat · Joker', 'Boekhandelstraat · Pure Hair'];
await streetWalk('w227', async ({ page, arrive, walk, look }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Boekhandelstraat · Joker')
    : () => window.scene?.getObjectByName('Joker_Sign') && window.scene?.getObjectByName('PureHair_Doors');
  await arrive(front(-11.103, 3.287), front(-2.282, -0.65), ready, small);
  await look('north', front(-2.283, -0.644), 0.175);
  await walk(front(-7.529, 2.891));
  await look('blade', front(-1.442, -0.117), 0.358);
  await walk(front(-5.372, 2.251));
  await look('join', front(-3.936, -0.194), 0.237);
  await walk(front(-2.662, 1.752));
  await look('window', front(-2.523, -0.232), 0.168);
  await walk(front(-0.783, 1.888));
  await look('sills', front(-0.685, 0.074), -0.505);
  await walk(front(1.359, 1.82));
  await look('lights', front(0.456, -0.172), 0.565);
  await walk(front(2.943, 1.831));
  await look('entrance', front(2.916, -0.629), 0.046);
  await look('mail', front(3.783, -0.031), -0.275);
  await walk(front(3.684, 2.562));
  await look('pure', front(5.934, -0.446), 0.174);
  await walk(front(4.879, 1.65));
  await look('glass', front(4.942, -0.133), -0.017);
  await walk(front(5.944, 1.954));
  await look('door', front(5.981, -0.229), 0.099);
  await look('step', front(5.977, 0.117), -0.564);
  await walk(front(7.451, 2.208));
  await look('arch', front(6.036, -0.075), 0.527);
  await walk(front(9.741, 2.632));
  await look('five', front(6.028, -0.205), 0.197);
  await walk(front(12.789, 3.056));
  await look('cera', front(9.332, -0.289), 0.432);
  await walk(front(17.363, 3.437));
  await look('south', front(6.063, -0.411), 0.197);
  await walk(front(12.126, 3.561));
  await look('lamp', front(6.475, 1.179), 0.499);
  await walk(front(8.168, 3.172));
  await look('agency', front(1.815, -0.426), 0.167);
  await walk(front(6.042, 3.214));
  await look('salon', front(5.963, -0.146), 0.203);
  await look('plaque', front(5.942, -0.096), 0.949);
  await walk(front(4.216, 3.196));
  await look('pair', front(3.863, -0.247), 0.223);
  await walk(front(2.317, 3.153));
  await look('recess', front(2.579, -0.421), 0.137);
  await look('projecting', front(-0.731, 0.756), 0.618);
  await walk(front(-0.216, 3.237));
  await look('joker', front(-0.147, -0.268), 0.219);
  await look('brick', front(-0.195, -0.208), 0.978);
  await walk(front(-3.238, 3.617));
  await look('roof', front(-3.722, -0.226), 0.893);
  await walk(front(-6.731, 3.779));
  await look('return', front(1.372, -0.538), 0.166);
  if (!baseline) {
    for (const id of ['Joker_Doors', 'Joker_Sign', 'Joker_Footway', 'PureHair_Stone', 'PureHair_Doors', 'PureHair_Arch'])
      assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, id), 1);
    for (const id of old) assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, id), 0);
  }
});
