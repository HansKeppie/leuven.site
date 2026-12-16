import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, grensstraat } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(grensstraat, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w286', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Grensstraat · Mountain Lab')
    : () => window.scene?.getObjectByName('Grensstraat_Garage');
  await arrive(front(-21.466, 5.638), front(-2.482, 1.113), ready, small);
  await look('north', front(-2.522, 1.837), 0.157);
  await walk(front(-16.584, 6.392));
  await look('join', front(-4.071, 0), 0.214);
  await walk(front(-12.112, 7.618));
  await look('tiles', front(-4.659, 0), 0.454);
  await walk(front(-8.118, 5.625));
  await look('porch', front(-4.817, 0.853), 0.115);
  await look('hedge', front(-3.253, 4.173), -0.035);
  await walk(front(-5.143, 5.641));
  await look('left', front(-0.334, 0), 0.127);
  await look('eaves', front(-2.482, 0), 0.652);
  await walk(front(-3.187, 5.37));
  await look('ramp', front(-1.407, 0), -0.306);
  await walk(front(-1.657, 5.261));
  await look('arch', front(-1.679, 0), -0.375);
  await look('glass', front(-0.327, 0), 0.072);
  await walk(front(0.742, 5.654));
  await look('garden', front(2.072, 2.163), -0.194);
  await look('garage', front(-1.823, 0), -0.309);
  await walk(front(2.681, 5.872));
  await look('gable', front(-0.545, 0), 0.618);
  await walk(front(4.594, 6.141));
  await look('posts', front(4.591, 1.488), -0.117);
  await walk(front(4.873, 3.837));
  await look('path', front(4.834, -3.436), 0.013);
  await look('number', front(3.541, 0), 0.107);
  await walk(front(5.112, 1.341));
  await look('side', front(3.707, -3.83), 0.457);
  await look('flowers', front(6.184, 0.031), -0.173);
  await walk(front(4.788, 3.471));
  await walk(front(5.251, 5.983));
  await look('box', front(6.11, 4.392), -0.395);
  await walk(front(8.744, 6.082));
  await look('entry', front(3.775, -1.392), 0.149);
  await walk(front(12.481, 8.527));
  await look('cross', front(1.775, -2.104), 0.321);
  await walk(front(18.943, 6.826));
  await look('south', front(3.487, -2.381), 0.201);
  await walk(front(14.554, 10.959));
  await walk(front(9.763, 11.511));
  await look('right', front(0.675, 0.083), 0.243);
  await walk(front(4.313, 11.303));
  await look('white', front(0.194, 0), 0.244);
  await walk(front(-0.133, 10.886));
  await look('face', front(-0.093, 0), 0.251);
  await look('roof', front(-0.291, 0), 0.521);
  await walk(front(-4.196, 10.749));
  await look('together', front(-2.656, 0), 0.249);
  await walk(front(-10.847, 9.384));
  await look('back', front(-1.567, 0), 0.219);
  if (!baseline) {
    for (const n of ['Grensstraat_Garage', 'Grensstraat_Ramp', 'Grensstraat_Gable', 'Grensstraat_Lime', 'Grensstraat_Trees'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length,
        'Grensstraat · Mountain Lab'),
      0,
    );
  }
  await overhead(front(-1.332, -1.439), 82.96, grensstraat.yaw);
});
