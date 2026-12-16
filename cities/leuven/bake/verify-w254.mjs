import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d) => frontPoint({ x: -2167.71, z: 4030.31, yaw: 1.4994 }, u, d);
const front = pt(0.448, 0);
const entrance = pt(2.045, 0.012);
const blade = pt(3.127, 0.794);
const gable = pt(6.086, -4.042);
const wing = pt(-4.121, 0);
const rear = pt(1.316, -11.829);

await streetWalk('w254', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Waversebaan · Il Danio')
    : () => window.scene?.getObjectByName('IlDaino_Entrance');
  const small = process.env.SMALL === '1';
  if (process.env.FRONT === '1') {
    // Repeat the view across the road if a car passes in front.
    await arrive(pt(-1.523, 7.611), front, ready, small);
    await walk(pt(0.18, 7.51));
    await look('front', front, 0.266);
    await page.waitForTimeout(1610);
    await look('again', front, 0.266);
    return;
  }
  await arrive(pt(-20.881, 7.156), front, ready, small);
  await page.waitForTimeout(720);
  await look('south', front, 0.058);
  await walk(pt(-14.89, 7.31));
  await look('lane', pt(-4.484, -2.712), 0.072);
  await walk(pt(-9.86, 7.38));
  await look('wing', front, 0.097);
  await walk(pt(-4.723, 7.472));
  await look('blade', entrance, 0.204);
  await walk(pt(0.18, 7.51));
  await look('front', front, 0.266);
  await walk(pt(6.514, 7.712));
  await look('terrace', pt(3.509, 0), 0.112);
  await walk(pt(10.764, 7.746));
  await look('sign', blade, 0.227);
  await walk(pt(15.6, 7.82));
  await look('north', pt(4.366, -1.718), 0.119);
  await walk(pt(19.631, 6.413));
  await look('turn', gable, 0.115);
  await walk(pt(11.426, 3.713));
  await look('corner', gable, 0.212);
  await walk(pt(11.114, -5.818));
  await look('gable', gable, 0.565);
  await walk(pt(10.303, -14.19));
  await look('side', pt(5.762, -7.726), 0.128);
  await walk(pt(9.463, -20.71));
  await look('garden', pt(3.43, -13.21), 0.139);
  await walk(pt(0.526, -22.05));
  await look('rear', rear, 0.213);
  await walk(pt(-8.191, -19.784));
  await look('yard', pt(-1.732, -7.915), 0.16);
  await walk(pt(-10.334, -6.228));
  await look('drive', pt(-5.864, -4.334), 0.161);
  await walk(pt(-8.713, 2.788));
  await look('shed', pt(-4.645, 0), 0.146);
  await walk(pt(-4.171, 3.821));
  await look('pizza', wing, 0.167);
  await walk({ x: -2163.72, z: 4030.6 });
  await look('pin', pt(0, 0), 0.122);
  await walk(pt(1.844, 3.442));
  await look('door', entrance, -0.035);
  await look('name', blade, 0.742);
  await walk(pt(5.533, 3.645));
  await look('table', pt(4.483, 0.772), -0.177);
  await walk(pt(8.765, 3.776));
  await look('return', front, 0.121);
  if (!baseline) {
    await walk(pt(5.711, 2.916));
    await walk(pt(2.109, 2.693));
    await walk(pt(2.038, 0.993));
    await look('menu', pt(0.997, 0), -0.082);
    await walk(pt(-3.773, 1.304));
    await walk(pt(-4.477, 2.944));
    await walk(pt(6.747, 2.982));
    await look('lettering', blade, 0.642);
    await walk(pt(-7.321, 3.051));
    await walk(pt(-7.309, -2.058));
    await look('south-return', pt(-5.954, -5.922), 0.238);
    await walk(pt(-7.325, 2.978));
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Waversebaan · Il Danio', 'Waversebaan · Il Daino', 'IlDaino_Entrance', 'IlDaino_Signs', 'IlDaino_Table'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0, 0] : [0, 0, 1, 1, 1]);
  await overhead(pt(0.11, -7.463), 70.445, -1.4994);
});
