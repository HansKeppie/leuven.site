import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frisador, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(frisador, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
const old = 'Kerkstraat · Frisador';
await streetWalk('w239', async ({ page, arrive, walk, look }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Kerkstraat · Frisador')
    : () => window.scene?.getObjectByName('Frisador_Letters');
  await arrive(front(-14.721, 1.166), front(-2.872, 1.09), ready, small);
  await look('south', front(-1.542, 0.991), 0.135);
  await walk(front(-10.607, 1.412));
  await look('wall', front(-3.013, -2.467), 0.224);
  await walk(front(-6.944, 1.879));
  await look('gable', front(-3.152, -2.933), 0.409);
  await walk(front(-4.171, 2.071));
  await look('seam', front(2.856, 1.291), -0.024);
  await walk(front(-1.963, 2.839));
  await look('shutter', front(-1.914, 1.118), 0.073);
  await walk(front(0.144, 3.179));
  await look('board', front(1.218, 1.261), 0.407);
  await walk(front(1.521, 3.291));
  await look('pane', front(1.354, 1.104), 0.071);
  await walk(front(2.716, 3.534));
  await look('salon', front(3.017, 1.154), 0.019);
  if (!baseline) {
    await walk(front(2.897, 2.189));
    await look('lettering', front(2.879, 1.041), 0.189);
    await walk(front(2.716, 3.534));
  }
  await look('sill', front(1.348, 1.18), -0.437);
  await walk(front(4.427, 3.678));
  await look('door', front(4.478, 0.977), -0.073);
  await look('steps', front(4.511, 1.282), -0.391);
  await walk(front(5.832, 2.857));
  await look('mailbox', front(5.359, 1.047), -0.155);
  await look('ties', front(3.044, 1.129), 0.026);
  await walk(front(7.422, 2.991));
  await look('return', front(3.272, 0.993), 0.149);
  await walk(front(8.296, -0.312));
  await look('side', front(5.723, -3.711), 0.336);
  await look('drive', front(11.675, -8.627), 0.18);
  await walk(front(9.986, 3.682));
  await look('wires', front(5.877, 0.481), 0.364);
  await walk(front(12.574, 7.725));
  await look('north', front(1.613, 0.391), 0.157);
  await walk(front(8.133, 7.289));
  await look('number', front(3.306, 1.098), 0.15);
  await walk(front(4.752, 7.583));
  await look('arch', front(4.396, 1.074), 0.298);
  await walk(front(1.802, 6.876));
  await look('front', front(1.301, 1.112), 0.191);
  await look('anchors', front(1.372, 1.019), 0.423);
  await walk(front(-1.461, 6.071));
  await look('upper', front(0.902, 1.133), 0.378);
  await walk(front(-4.201, 5.914));
  await look('angle', front(1.489, 1.041), 0.243);
  await walk(front(-8.065, 4.962));
  await look('roof', front(-1.572, -1.859), 0.348);
  if (!baseline) {
    for (const n of ['Doors', 'Letters', 'Upper', 'Roof', 'Sale'])
      assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, frisador.file + '_' + n), 1);
    assert.equal(await page.evaluate((id) => window.scene.getObjectsByProperty('name', id).length, old), 0);
  }
});
