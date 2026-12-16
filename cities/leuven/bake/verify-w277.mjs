import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const pt = (u, d) => frontPoint({ x: -4786.93, z: 1854.8, yaw: -2.6352 }, u, d);
const front = pt(-0.385, -0.622);
const balcony = pt(0.792, 0.26);
const sign = pt(-3.102, 1.746);
const arch = pt(2.815, -0.205);
const door = pt(1.429, -3.76);

await streetWalk('w277', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1184, height: 756 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T08:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Dorpstraat · Argenta')
    : () => window.scene?.getObjectByName('Argenta_Entrance');
  // Repeat the north-side stop and roof check if passing traffic
  // covers the ground floor in the longer walk.
  if (process.env.ROOF === '1') {
    await arrive(pt(-1.322, 6.678), front, ready, process.env.SMALL === '1');
    await walk(pt(0.18, 6.71));
    await look('front', front, 0.134);
    await page.waitForTimeout(1450);
    await look('front-return', front, 0.134);
    await overhead(pt(0.146, -7.41), 58, 2.6352);
    return;
  }
  await arrive(pt(-20.562, 4.602), front, ready, process.env.SMALL === '1');
  await page.waitForTimeout(720);
  await look('east', front, 0.052);
  await walk(pt(-14.34, 4));
  await look('garden', front, 0.089);
  await walk(pt(-9.264, 4.93));
  await look('join', pt(-3.367, -0.626), 0.145);
  await walk(pt(-5.752, 5.464));
  await look('sign', sign, 0.023);
  await look('balcony', balcony, 0.315);
  await walk(pt(0.18, 6.71));
  await look('front', front, 0.134);
  await page.waitForTimeout(2110);
  await look('front-return', front, 0.134);
  await walk(pt(4.667, 7.112));
  await look('passage', arch, 0.139);
  await walk(pt(9.331, 7.817));
  await look('shutters', pt(4.39, 0.024), 0.158);
  await walk(pt(15.01, 8.83));
  await look('west', front, 0.064);
  await walk(pt(20.331, 9.672));
  await look('turn', front, 0.031);
  await walk(pt(14.364, 5.274));
  await look('return', arch, 0.076);
  await walk(pt(8.621, 4.327));
  await look('entrance', arch, 0.092);
  await walk(pt(5.24, 3.968));
  await look('name', pt(1.429, -1.512), 0.011);
  await walk(pt(2.827, 3.664));
  await look('drive', pt(2.874, -6.72), -0.026);
  await look('rail', pt(0.481, 0.536), 0.548);
  await walk({ x: -4788.87, z: 1851.3 });
  await look('pin', pt(0, 0), 0.076);
  await walk(pt(-1.436, 2.299));
  await look('window', pt(-0.11, -0.639), -0.164);
  await look('board', sign, -0.023);
  if (!baseline) {
    await walk(pt(2.864, 1.307));
    await walk(pt(2.939, -1.172));
    await look('welcome', door, -0.079);
    await walk(pt(3.135, -3.711));
    await look('door', door, -0.182);
    await walk(pt(2.871, -10.562));
    await look('back', pt(2.823, 0.14), -0.071);
    await walk(pt(2.877, -3.715));
    await walk(pt(2.876, 2.341));
  }
  await walk(pt(-3.366, 3.437));
  await look('reverse', arch, -0.017);
  await walk(pt(-8.455, 2.915));
  await look('walk', front, 0.094);
  if (!baseline) {
    // Stay beside the gutter and turn both ways past the upright sign.
    await walk(pt(-9.449, 0.44));
    await walk(pt(-3.221, 1.383));
    await look('post', pt(-3.12, -0.091), -0.325);
    await walk(pt(3.355, 2.306));
    await walk(pt(10.937, 3.346));
    await walk(pt(-9.431, 0.449));
  }
  const counts = await page.evaluate(
    (names) => names.map((name) => window.scene.getObjectsByProperty('name', name).length),
    ['Dorpstraat · Argenta', 'Argenta_Entrance', 'Argenta_Sign', 'Argenta_Balcony'],
  );
  assert.deepEqual(counts, baseline ? [1, 0, 0, 0] : [0, 1, 1, 1]);
  await overhead(pt(0.146, -7.41), 58, 2.6352);
});
