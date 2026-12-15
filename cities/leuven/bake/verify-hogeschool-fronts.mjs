import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

const baseline = process.env.BASELINE === '1';
const wall = (x, z, yaw) => (u, d = 0) => ({
  x: x + u * Math.cos(yaw) + d * Math.sin(yaw),
  z: z - u * Math.sin(yaw) + d * Math.cos(yaw),
});
const bar = wall(101.24, 221.23, -0.6587);
const college = wall(95.39, 295.81, -2.2414);
const werf = wall(73.14, 297.17, 2.481);

await streetWalk('hogeschool-fronts', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1130, height: 714 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Hogeschoolplein · Tijd à Tijd')
    : () => window.scene.getObjectByName('Salons_Letters');
  await arrive(bar(-9, 4.52), bar(0.5), ready, process.env.SMALL === '1');
  const originals = ['Tijd à Tijd', 'Pausbar', 'De Werf'].map(name => 'Hogeschoolplein · ' + name);
  const fitted = ['SalonsGeorges', 'Pauscollege', 'DeWerf'];
  const surfaces = (names) => page.evaluate(names =>
    names.map(n => window.scene.getObjectByName(n)?.position.y), names);
  await look('west', bar(0.5), 0.188);
  await walk(bar(-3.3, 4.52));
  await walk(bar(2, 10.45));
  await look('bar', bar(0.63), 0.336);
  await walk(bar(12, 6.5));
  await look('east', bar(0.3), 0.223);
  await walk(bar(1.3, 1.87));
  await look('door', bar(1.3), 0.134);
  await walk(bar(-6, 2.3));
  await walk(bar(10, 2.3));
  await walk(bar(14, 9.3));
  await look('square', college(5), 0.097);
  await walk(college(-10, 11));
  console.log('Paving levels', await surfaces(baseline ? originals : fitted));
  await look('college', college(0), 0.224);
  await walk(college(-13, 5.7));
  await look('left', college(1), 0.211);
  await walk(college(5, 5.7));
  await walk(college(5, 12));
  await look('gate', college(5), 0.286);
  await walk(college(5, 2.34));
  await walk(college(17, 5.4));
  await look('right', college(0), 0.237);
  await walk(werf(-9.6, 6.8));
  await look('cafe', werf(-1), 0.146);
  await walk(werf(-3.33, 9.8));
  await look('terrace', werf(-1), 0.235);
  await walk(werf(4.7, 6.5));
  await look('corner', werf(-1), 0.164);
  const entrance = werf(0, 1.85);
  await walk(entrance);
  await look('sign', werf(0), 0.135);
  const p = await position();
  assert.ok(Math.hypot(p.x - entrance.x, p.z - entrance.z) < 0.44);
  await walk(werf(-8, 2.31));
  await walk(werf(6, 2.31));
  if (!baseline) {
    const counts = await page.evaluate(names => names.map(name =>
      window.scene.getObjectsByProperty('name', name).length), [...originals, 'Salons_Letters', 'Paus_Gate', 'Werf_Letters']);
    assert.deepEqual(counts, [0, 0, 0, 1, 1, 1]);
  }
  await overhead({ x: 91, z: 260 }, 129, -2.2414);
});
