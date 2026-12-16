import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, gielis } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(gielis, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w268', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Blokkenstraat · Bakkerij Gielis')
    : () => window.scene?.getObjectByName('Gielis_Logo');
  const door = front(gielis.door, -0.329);
  const logo = front(gielis.logo, 0.175);
  await arrive(front(-16.326, 16.383), door, ready, small);
  await look('south', front(-4.335, 0.048), 0.098);
  await walk(front(-10.754, 10.245));
  await look('angle', front(-2.237, 0.012), 0.139);
  await walk(front(-8.957, 4.791));
  await look('wing', front(-6.026, -1.123), 0.071);
  await look('edge', logo, 0.441);
  await walk(front(-5.628, 3.425));
  await look('window', front(-4.594, -0.037), 0.122);
  await look('letter', logo, 0.704);
  await walk(front(-4.294, 6.996));
  await look('left', front(-1.603, -0.151), 0.226);
  await walk(front(-1.019, 8.836));
  await look('front', front(-0.88, -0.121), 0.192);
  await look('ridge', front(-0.907, -1.874), 0.502);
  await walk(front(0.319, 5.534));
  await look('screen', front(-0.754, 0.001), 0.479);
  await walk(front(-1.726, 2.812));
  await look('door', door, -0.038);
  await look('mesh', logo, 0.841);
  if (!baseline) {
    await walk(front(-1.792, 0.879));
    await look('sill', door, -0.951);
    await walk(front(-1.726, 2.812));
  }
  await walk(front(0.809, 2.915));
  await look('rack', front(0.294, 0.463), -0.359);
  await look('bread', front(0.418, -0.027), 0.689);
  await walk(front(2.694, 2.214));
  await look('right', front(gielis.second, -0.359), -0.084);
  await look('across', front(-2.972, -0.112), 0.273);
  await walk(front(4.749, 2.772));
  await look('gable', front(4.498, -2.251), 0.704);
  await look('garage', front(6.468, -1.516), 0.026);
  await walk(front(7.451, 1.487));
  await look('return', front(2.13, -0.217), 0.282);
  await walk(front(10.211, -0.048));
  await look('seam', front(4.593, -0.791), 0.42);
  await walk(front(13.875, -1.292));
  await look('house', front(13.04, -4.118), 0.13);
  await walk(front(17.869, -3.135));
  await look('north', front(5.316, 0.022), 0.136);
  await walk(front(12.384, 0.398));
  await walk(front(6.961, 3.547));
  await look('corner', front(-0.482, -0.046), 0.178);
  await walk(front(5.214, 4.477));
  await walk(front(3.018, 4.447));
  await walk(front(2.821, 3.116));
  await walk(front(-1.765, 2.924));
  if (!baseline) {
    for (const n of ['Gielis_Logo', 'Gielis_Entrance', 'Gielis_Perforated', 'Gielis_Bread'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length,
        'Blokkenstraat · Bakkerij Gielis'),
      0,
    );
  }
  await overhead(front(2.313, -3.697), 77.458, gielis.yaw);
});
