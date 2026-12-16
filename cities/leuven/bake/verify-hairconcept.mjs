import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, hairConcept } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const at = (u, d) => frontPoint(hairConcept, u, d);
const entry = at(hairConcept.door, 0);

await streetWalk('hairconcept', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Heerstraat · AS HairConcept')
    : () => window.scene.getObjectByName('HairConcept_Door');
  await arrive(at(-11.934, 5.888), entry, ready, process.env.SMALL === '1');
  const h = await page.evaluate(() => (window.scene.getObjectByName('HairConcept') ??
    window.scene.getObjectByName('Heerstraat · AS HairConcept')).position.y);
  console.log('Ground level', h);
  await look('north', entry, 0.114);
  await walk(at(-8.976, 5.998));
  await look('gate', at(-4.163, 0), 0.062);
  await walk(at(-5.21, 6.176));
  await look('drive', at(-0.334, 0), 0.166);
  await walk(at(-2.975, 6.251));
  await look('shed', at(0.165, 0), 0.239);
  await walk(at(-0.107, 6.338));
  await look('front', at(0, 0), 0.199);
  await walk(at(2.329, 6.466));
  await look('pair', at(2.117, 0), 0.163);
  await walk(at(5.074, 6.561));
  await look('wing', at(2.887, 0), 0.214);
  await walk(at(8.712, 6.692));
  await look('reverse', at(0.137, 0), 0.154);
  await walk(at(12.271, 6.99));
  await look('south', entry, 0.108);
  await walk(at(11.459, 4.087));
  await look('garden', at(4.457, -2.02), 0.184);
  if (!baseline) {
    await walk(at(10.747, 2.582));
    await walk(at(8.216, 2.631));
  }
  await walk(at(7.271, 3.546));
  await look('gable', at(0.824, 0), 0.347);
  if (!baseline) {
    await walk(at(5.841, 4.117));
    await walk(at(4.292, 3.988));
  }
  await walk(at(3.892, 2.911));
  await look('path', at(3.616, -4.13), 0.156);
  await walk(at(3.484, 2.416));
  await look('garage', at(1.38, 0), -0.026);
  await walk(at(2.118, 2.836));
  await look('cap', at(-0.21, 0), 0.694);
  await walk(at(0.521, 2.463));
  await look('shop', at(-1.325, 0), -0.129);
  await walk(at(-1.761, 2.309));
  await look('glass', at(-1.315, 0), -0.119);
  await walk(at(-3.525, 2.227));
  await look('left', at(-1.338, 0), 0.074);
  await walk(at(-4.496, -0.282));
  await look('side', at(-2.997, -4.521), 0.153);
  await walk(at(-4.671, -3.158));
  await look('fence', at(-4.89, -8.817), -0.094);
  await walk(at(-4.877, -6.76));
  await walk(at(-4.467, -7.856));
  await look('return', at(-3.002, 0), 0.095);
  await walk(at(-4.845, -4.732));
  await walk(at(-4.451, -0.762));
  await walk(at(-3.73, 1.257));
  await look('lintel', at(-1.775, -0.061), 0.384);
  await walk(at(-1.735, 1.081));
  await look('chair', at(-1.215, -0.484), -0.276);
  if (!baseline) {
    await walk(at(hairConcept.door, 0.913));
    const p = await position();
    assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.194, 'reach the salon step');
    await look('threshold', entry, -0.792);
    await walk(at(1.073, 1.162));
    await walk(at(3.757, 1.167));
    await walk(at(3.781, -1.295));
    await walk(at(hairConcept.house, -2.785));
    await look('house', at(hairConcept.house, -hairConcept.inset), -0.216);
    const count = await page.evaluate(() => ['Heerstraat · AS HairConcept', 'HairConcept', 'HairConcept_Door',
      'HairConcept_Garage', 'HairConcept_House'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1, 1]);
  }
  await overhead(at(2.128, -4.768), h + 26, -hairConcept.yaw);
});
