import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, moeys } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { door, yaw, sign, gate } = moeys;
const at = (u, d) => frontPoint(moeys, u, d);

await streetWalk('moeys', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Paardenstraat · Moeys')
    : () => window.scene.getObjectByName('Moeys_Portal');
  await arrive(at(-17.18, 10.837), at(door, 0), ready, process.env.SMALL === '1');
  const h = await page.evaluate(() => (window.scene.getObjectByName('Moeys') ??
    window.scene.getObjectByName('Paardenstraat · Moeys')).position.y);
  console.log('Ground level', h);
  await look('north', at(door, 0), 0.116);
  await walk(at(-12.868, 10.12));
  await look('drive', at(-4.524, 0.45), 0.167);
  await walk(at(-8.349, 9.54));
  await look('wrap', at(-3.728, 0.067), 0.237);
  await walk(at(-5.701, 12.494));
  await look('left', at(door, 0), 0.174);
  await walk(at(-1.203, 12.307));
  await look('front', at(door, 0), 0.177);
  await walk(at(3.231, 12.321));
  await look('right', at(door, 0), 0.169);
  await walk(at(7.643, 12.402));
  await look('across', at(door, 0), 0.132);
  await walk(at(13.463, 10.15));
  await look('side', at(6.838, -1.286), 0.147);
  await walk(at(18.225, 9.752));
  await look('south', at(door, 0), 0.097);
  await walk(at(15.136, 6.108));
  await look('lane', at(12.311, -5.126), 0.084);
  await walk(at(13.974, -0.18));
  await walk(at(13.208, -4.773));
  await look('gate', at(13.513, gate), -0.049);
  await walk(at(14.056, 1.387));
  await walk(at(12.974, 7.654));
  await walk(at(9.682, 9.661));
  await walk(at(6.571, 6.852));
  if (!baseline) await look('south-sign', at(door, sign), 0.081);
  await look('garden', at(4.702, 1.345), 0.056);
  await walk(at(6.615, 4.853));
  await look('upper', at(6.537, 0.194), 0.655);
  await walk(at(3.254, 4.997));
  await look('window', at(4.387, 0.18), 0.282);
  await walk(at(1.615, 5.772));
  await walk(at(0.256, 3.985));
  await look('door', at(door, 0), 0.038);
  await look('diamond', at(door, -0.24), 0.814);
  await walk(at(0.241, 1.225));
  await look('step', at(door, -0.622), -0.431);
  if (!baseline) {
    await walk(at(door, 0.385));
    const p = await position(), entry = at(door, -0.622);
    assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.28, 'reach paired doors under the canopy');
    await look('threshold', entry, -0.59);
  }
  await walk(at(0.337, 4.643));
  await walk(at(-2.441, 5.727));
  await walk(at(-5.133, 4.735));
  await look('panel', at(-4.194, 0.128), 0.517);
  await walk(at(-8.662, 6.247));
  await look('bays', at(0.257, 0.501), 0.238);
  await walk(at(-5.83, 6.82));
  if (!baseline) await look('north-sign', at(door, sign), 0.079);
  await walk(at(-2.287, 7.735));
  await look('board', at(door, sign), 0.139);
  await walk(at(-2.196, 9.637));
  await walk(at(2.774, 9.785));
  await look('reverse', at(door, sign), 0.137);
  await walk(at(5.3, 9.522));
  await look('court', at(door, 0), 0.208);
  if (!baseline) {
    const count = await page.evaluate(() => ['Paardenstraat · Moeys', 'Moeys', 'Moeys_Portal',
      'Moeys_Door', 'Moeys_Directory'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1, 1]);
  }
  await overhead(at(2.774, -0.267), h + 49, -yaw);
});
