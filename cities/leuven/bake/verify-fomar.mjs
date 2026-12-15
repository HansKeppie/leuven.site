import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, fomar } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { door, yaw, side, garage, left, slope } = fomar;
const at = (u, d) => frontPoint(fomar, u, d);
const front = at(0, 0), entrance = at(left + slope * side, side);

await streetWalk('fomar', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Waversebaan · Garage J. Malvaux Citroën')
    : () => window.scene.getObjectByName('Fomar_Window');
  await arrive(at(-19.06, 5.318), front, ready, process.env.SMALL === '1');
  const h = await page.evaluate(() => (window.scene.getObjectByName('Fomar') ??
    window.scene.getObjectByName('Waversebaan · Garage J. Malvaux Citroën')).position.y);
  console.log('Ground level', h);
  const approach = async (target, stop, name) => {
    await walk(stop);
    const p = await position();
    assert.ok(Math.hypot(p.x - target.x, p.z - target.z) < 1.29, 'reach ' + name);
    await look(name, target, -0.472);
  };
  await look('north', at(left, -4.228), 0.079);
  await walk(at(-11.638, 5.352));
  await look('corner', at(left, -1.279), 0.121);
  await walk(at(-7.96, 2.1));
  await look('panel', at(left, -3.916), 0.271);
  await walk(at(-4.18, 1.98));
  await look('return', at(left, -6.24), 0.095);
  await walk(at(-1.643, 5.559));
  await look('front', front, 0.182);
  await look('upper', front, 0.512);
  await walk(at(3.513, 6.037));
  await look('join', at(2.937, 0), 0.187);
  await walk(at(8.442, 5.701));
  await look('house', at(3.409, -0.25), 0.146);
  await walk(at(14.932, 3.396));
  await look('south', at(3.118, 0), 0.094);
  await walk(at(16.071, 1.412));
  await walk(at(11.634, 1.38));
  await look('pavement', front, 0.056);
  if (!baseline) {
    const oldLamp = await page.evaluate(() => {
      let found = false;
      window.scene.traverseVisible((object) => {
        const { x, z } = object.position;
        if (Math.hypot(x + 741.5, z - 2180.15) < 0.025) found = true;
      });
      return found;
    });
    assert.equal(oldLamp, false, 'the short streetlamp must not intersect the fitted pole');
  }
  await walk(at(7.473, 2.337));
  await look('steps', at(2.936, 0), 0.074);
  await walk(at(3.44, 2.655));
  await look('number', at(1.919, 0), -0.096);
  await walk(at(1.712, 2.593));
  await look('door', at(0.223, 0), -0.09);
  if (!baseline) await approach(at(door, -0.087), at(door, 0.813), 'threshold');
  await walk(at(-0.936, 2.531));
  await look('window', at(-0.786, 0), -0.102);
  await walk(at(-3.975, 1.778));
  await look('park', at(-8.487, -6.381), -0.112);
  await walk(at(-5.689, 0.902));
  await walk(at(-5.798, -2.129));
  await look('sign', at(-3.227, -2.042), 0.753);
  await walk(at(-5.875, -5.773));
  await look('entrance', entrance, -0.093);
  if (!baseline) await approach(entrance, at(-4.425, side), 'ramp');
  await walk(at(-5.999, -8.747));
  await walk(at(-5.989, -12.297));
  await look('garage', at(-4.277, garage), -0.023);
  await walk(at(-8.75, -11.526));
  await look('court', entrance, 0.123);
  await walk(at(-10.621, -7.989));
  await look('gable', entrance, 0.295);
  await walk(at(-11.72, -3.721));
  await look('side', entrance, 0.129);
  await walk(at(-10.49, -0.916));
  await look('stops', at(left, -2.312), -0.093);
  await walk(at(-9.842, 1.177));
  await walk(at(-6.488, 1.177));
  await walk(at(-3.84, 1.246));
  const strip = baseline ? 2.54 : 1.273;
  await walk(at(1.77, strip));
  await walk(at(4.687, strip));
  await walk(at(7.624, strip));
  await walk(at(9.974, 1.31));
  await walk(at(14.26, 1.238));
  if (!baseline) {
    const count = await page.evaluate(() => ['Waversebaan · Garage J. Malvaux Citroën',
      'Waversebaan · FØMAR', 'Fomar', 'Fomar_Window', 'Fomar_Sign', 'Fomar_Garage'].map(name =>
      window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 0, 1, 1, 1, 1]);
  }
  await overhead(at(-1.38, -5.161), h + 45, -yaw);
});
