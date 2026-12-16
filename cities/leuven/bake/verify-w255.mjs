import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, xocolata } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(xocolata, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
const old = 'Weygenstraat · Xocolata';
await streetWalk('w255', async ({ page, arrive, walk, look }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Weygenstraat · Xocolata')
    : () => window.scene?.getObjectByName('Xocolata_Letters');
  await arrive(front(-14.18, 3.974), front(-2.914, -0.147), ready, small);
  await look('south', front(-2.211, -0.414), 0.116);
  await walk(front(-10.411, 2.273));
  await look('gable', front(-3.967, -4.345), 0.289);
  await walk(front(-7.594, 0.225));
  await look('side', front(-3.948, -3.363), 0.031);
  await walk(front(-6.793, -3.943));
  await look('counter', front(-3.913, -7.527), -0.017);
  await walk(front(-7.791, -0.124));
  await walk(front(-8.345, 3.541));
  await look('flags', front(-1.884, 0.926), 0.027);
  await walk(front(-4.913, 3.869));
  await look('pavement', front(8.552, 2.319), 0.086);
  await walk(front(-3.016, 3.982));
  await look('frosted', front(-3.172, 0.083), -0.084);
  await walk(front(-0.49, 4.261));
  await look('hedge', front(-0.857, 0.104), -0.032);
  await walk(front(2.252, 4.694));
  await look('benches', front(4.136, 0.207), -0.126);
  await walk(front(5.842, 4.803));
  await look('shop', front(6.979, 0.113), -0.065);
  await walk(front(7.351, 2.792));
  await look('door', front(6.932, 0.096), -0.132);
  if (!baseline) {
    await walk(front(7.06, 1.003));
    await look('handle', front(7.409, 0.088), -0.379);
    await walk(front(7.351, 2.792));
  }
  await look('seat', front(4.931, 0.329), -0.231);
  await walk(front(9.262, 2.563));
  await look('glass', front(8.601, 0.084), -0.011);
  await walk(front(11.624, 2.025));
  await look('end', front(11.571, 0.111), 0.018);
  if (!baseline) await walk(front(11.717, 4.723));
  await walk(front(13.461, 4.878));
  await look('return', front(4.793, 0.511), 0.038);
  await walk(front(18.007, 5.161));
  await look('north', front(4.841, 0.144), 0.123);
  await walk(front(16.415, 10.232));
  await look('join', front(12.451, 0.066), 0.199);
  await walk(front(12.267, 9.592));
  await look('guard', front(7.818, -0.051), 0.263);
  await walk(front(7.824, 11.614));
  await look('whole', front(4.291, 0.094), 0.174);
  await walk(front(3.393, 10.574));
  await look('solar', front(3.969, -0.842), 0.461);
  await walk(front(0.881, 8.13));
  await look('front', front(3.913, 0.042), 0.093);
  await walk(front(-3.184, 9.662));
  await look('upper', front(0.189, 0.091), 0.269);
  await walk(front(-7.114, 9.831));
  await look('trees', front(3.576, -0.092), 0.168);
  if (!baseline) {
    for (const n of ['Doors', 'Letters', 'Upper', 'Solar', 'Benches'])
      assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, xocolata.file + '_' + n), 1);
    assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, old), 0);
  }
});
