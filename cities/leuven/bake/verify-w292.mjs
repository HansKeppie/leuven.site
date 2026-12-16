import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { davidts, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(davidts, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w292', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Jan Davidtsstraat · Boutique Signature')
    : () => window.scene?.getObjectByName('Davidts_Terrace');
  const door = front(davidts.door, -0.371);
  const garden = front(davidts.path, 2.212);
  await arrive(front(-21.462, 13.568), door, ready, small);
  await look('north', front(-6.414, 0.114), 0.102);
  await walk(front(-17.583, 11.344));
  await look('pair', front(-7.835, 0.381), 0.147);
  await walk(front(-13.426, 10.826));
  await look('hedge', front(-10.631, 4.431), 0.063);
  await look('porch', front(-9.983, 0.046), 0.231);
  await walk(front(-10.118, 11.547));
  await look('drive', front(-3.383, 1.846), 0.064);
  await walk(front(-5.842, 13.729));
  await look('both', front(-4.313, 0.011), 0.169);
  await look('roof', front(-4.672, -2.135), 0.402);
  await walk(front(-4.327, 10.714));
  await look('garages', front(-4.341, 1.947), 0.056);
  await walk(front(-2.914, 8.846));
  await look('stone', front(-2.084, 2.007), -0.011);
  await look('shutter', front(-1.997, -0.065), 0.247);
  await look('rail', door, 0.18);
  await walk(front(-0.677, 11.033));
  await look('front', front(-0.081, 0.044), 0.203);
  await look('skylight', front(-0.164, -1.724), 0.466);
  await walk(front(2.897, 11.453));
  await look('door', door, 0.191);
  await look('garden', garden, -0.039);
  await walk(front(5.469, 11.061));
  await look('steps', front(davidts.path, 9.685), -0.687);
  await look('path', garden, 0.098);
  await look('landing', front(2.872, 1.114), 0.166);
  await walk(front(9.706, 11.498));
  await look('angle', front(-0.671, -0.017), 0.144);
  await walk(front(14.408, 12.367));
  await look('south', front(0.464, -0.386), 0.121);
  await walk(front(15.337, 8.999));
  await look('return', front(4.151, -1.067), 0.164);
  await walk(front(14.995, 4.116));
  await look('side', front(4.171, -3.968), 0.206);
  await walk(front(13.624, -0.046));
  await look('dormer', front(4.092, -5.083), 0.441);
  await walk(front(12.761, -5.378));
  await look('bay', front(4.178, -7.014), 0.193);
  await walk(front(14.286, 1.346));
  await walk(front(15.186, 8.842));
  await walk(front(14.336, 11.769));
  await walk(front(9.961, 11.245));
  await walk(front(4.735, 11.079));
  await walk(front(0.145, 12.854));
  await look('back', front(-1.095, 0.197), 0.17);
  if (!baseline) {
    for (const n of ['Davidts_Terrace', 'Davidts_Entrance', 'Davidts_Garages', 'Davidts_Gardens'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length,
        'Jan Davidtsstraat · Boutique Signature'),
      0,
    );
  }
  await overhead(front(-2.419, -1.163), 66.944, davidts.yaw);
});
