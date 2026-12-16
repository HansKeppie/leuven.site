import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, oliveera } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(oliveera, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w285', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Gezusters Grégoirestraat · Oliveera White Couture')
    : () => window.scene?.getObjectByName('Oliveera_Plaque');
  await arrive(front(-21.466, 5.318), front(-2.482, -2.113), ready, small);
  await look('north', front(-2.522, -1.837), 0.116);
  await walk(front(-16.584, 4.392));
  await look('corner', front(-6.071, -1.912), 0.154);
  await walk(front(-12.112, 6.618));
  await look('hip', front(-4.659, -1.943), 0.344);
  await walk(front(-8.118, 4.925));
  await look('lavender', front(-6.817, 0.153), -0.155);
  await look('footway', front(0.253, 4.173), -0.091);
  await walk(front(-5.143, 4.141));
  await look('left', front(0.334, -2.04), 0.081);
  await look('rail', front(-3.482, -1.736), 0.424);
  await walk(front(-3.187, 2.313));
  await look('vents', front(-3.314, -1.748), -0.038);
  await walk(front(-1.657, 1.836));
  await look('door', front(1.678, -2.214), 0.041);
  await look('glass', front(-1.576, -1.735), 0.557);
  await walk(front(-1.347, 4.632));
  await look('bed', front(1.553, 1.947), -0.317);
  await walk(front(0.616, 5.864));
  await look('step', front(2.782, -2.213), 0.447);
  await walk(front(2.052, 4.446));
  await look('path', front(2.047, -2.211), -0.117);
  await walk(front(2.031, 1.876));
  await look('entry', front(2.214, -2.231), 0.008);
  await look('climber', front(0.684, -1.793), 0.137);
  if (!baseline) {
    await walk(front(2.018, -0.438));
    await look('pull', front(1.676, -2.248), -0.213);
    await walk(front(2.244, -1.371));
    await look('plaque', front(2.911, -2.147), 0.008);
    await look('lamp', front(2.911, -2.147), 0.303);
    await walk(front(2.032, 1.867));
  }
  await walk(front(2.073, 4.625));
  await look('post', front(3.073, 2.841), -0.419);
  await walk(front(4.684, 4.537));
  await look('join', front(3.974, -2.124), 0.281);
  await walk(front(7.741, 4.691));
  await look('next', front(5.762, -1.936), -0.023);
  await walk(front(11.781, 5.283));
  await look('tiles', front(10.763, -1.941), 0.535);
  await walk(front(15.716, 5.874));
  await look('bays', front(7.688, -1.873), 0.118);
  await walk(front(20.741, 7.873));
  await look('south', front(4.767, -2.123), 0.171);
  await walk(front(16.142, 10.985));
  await look('paired', front(10.674, -2.112), 0.193);
  await walk(front(10.634, 11.345));
  await look('return', front(2.675, -1.993), 0.213);
  await walk(front(6.142, 10.847));
  await look('roof', front(3.638, -1.719), 0.253);
  await walk(front(1.172, 9.914));
  await look('face', front(0.233, -1.901), 0.174);
  await walk(front(-3.513, 10.449));
  await look('together', front(-3.312, -1.754), 0.186);
  await walk(front(-10.847, 9.384));
  await look('back', front(-1.567, -1.764), 0.219);
  if (!baseline) {
    for (const n of ['Oliveera_Plaque', 'Oliveera_Garages', 'Oliveera_Rails', 'Oliveera_Brick', 'Oliveera_Porch'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length,
        'Gezusters Grégoirestraat · Oliveera White Couture'),
      0,
    );
  }
  await overhead(front(-1.332, -1.439), 84.94, oliveera.yaw);
});
