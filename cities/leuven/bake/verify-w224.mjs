import assert from 'node:assert/strict';
import { STREET_EYE_HEIGHT } from '../../../shared/game.ts';
import { streetWalk } from './streetWalk.mjs';
import { crelanDD, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(crelanDD, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w224', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Albert Woutersstraat · Crelan D&D Wilsele')
    : () => window.scene?.getObjectByName('CrelanDD_Sign') && window.scene?.getObjectByName('CrelanDD_Doors');
  await arrive(front(-21.29, 9.318), front(-8.613, 0.219), ready, small);
  await look('north', front(-8.613, 0.219), 0.162);
  await walk(front(-14.352, 9.197));
  await look('garage', front(-13.172, 0.281), 0.093);
  await walk(front(-14.449, 4.971));
  const feet = async () => await page.evaluate(() => window.cam.position.y) - STREET_EYE_HEIGHT - crelanDD.base;
  if (!baseline) {
    const y = await feet();
    assert.ok(y > -0.731 && y < -0.324, 'down the ramp at ' + y);
  }
  await look('balcony', front(-13.186, 0.391), 0.432);
  await walk(front(-14.517, 9.271));
  await walk(front(-10.271, 9.177));
  await look('bay', front(-2.083, 0.022), 0.159);
  await walk(front(-6.247, 9.124));
  await look('gable', front(-7.878, 0.667), 0.231);
  await walk(front(-1.217, 9.156));
  await look('front', front(-0.664, -0.216), 0.211);
  await walk(front(4.727, 9.371));
  await look('pylon', front(8.167, 6.811), 0.142);
  if (!baseline) {
    await walk(front(5.889, 9.544));
    await look('name', front(8.399, 6.937), 0.09);
  }
  await walk(front(6.383, 9.464));
  await walk(front(9.793, 9.24));
  await look('parking', front(8.291, 6.413), 0.174);
  await walk(front(11.758, 6.928));
  await look('wing', front(1.235, -1.665), 0.201);
  await walk(front(8.352, 4.397));
  await look('rack', front(6.276, 2.517), -0.207);
  await look('side', front(1.342, -0.698), 0.232);
  await walk(front(4.289, 4.011));
  await look('insurance', front(1.508, -1.388), 0.215);
  await look('lights', front(2.913, -4.235), 0.617);
  await walk(front(1.449, 3.596));
  await look('curve', front(-0.832, -0.533), 0.137);
  await walk(front(-1.174, 3.791));
  await look('three', front(-1.032, 0.07), 0.171);
  await look('triangle', front(-4.537, -0.681), 0.423);
  await look('step', front(-1.061, 0.349), -0.328);
  if (!baseline) {
    await walk(front(-1.094, 1.503));
    const y = await feet();
    assert.ok(Math.abs(y - 1.285) < 0.042, 'at the entrance at ' + y);
    await look('pull', front(-1.219, 0.331), -0.132);
    await walk(front(-1.174, 3.791));
  }
  await walk(front(-2.483, 4.139));
  await look('window', front(-1.625, 0.259), 0.229);
  await walk(front(-5.914, 4.732));
  await look('point', front(-7.943, 0.342), 0.144);
  await look('corner', front(-1.833, -0.188), 0.134);
  await walk(front(-2.428, 4.031));
  await walk(front(1.948, 3.991));
  await walk(front(4.637, 5.304));
  await walk(front(8.417, 5.063));
  await walk(front(11.582, 6.232));
  await walk(front(15.771, 7.301));
  await look('roof', front(1.945, -2.459), 0.236);
  await walk(front(20.527, 9.463));
  await look('south', front(0.633, -0.735), 0.169);
  await walk(front(15.211, 9.631));
  await look('access', front(4.371, 1.382), 0.119);
  await walk(front(9.698, 9.455));
  await walk(front(5.145, 9.458));
  await look('bank', front(-1.821, -0.054), 0.217);
  await walk(front(-2.25, 9.276));
  await walk(front(-8.335, 9.277));
  await look('garden', front(-10.394, 2.063), 0.265);
  await walk(front(-14.59, 9.187));
  await look('return', front(-3.467, -0.075), 0.156);
  await overhead(front(-4.37, -2.41), 72, crelanDD.yaw);
  if (!baseline) {
    for (const id of ['Doors', 'Sign', 'Footway', 'Glass', 'Roof', 'Lawn', 'Rack'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, 'CrelanDD_' + id), 1);
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Albert Woutersstraat · Crelan D&D Wilsele').length), 0);
  }
});
