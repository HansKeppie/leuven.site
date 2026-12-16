import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, estilo } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { door, yaw } = estilo;
const at = (u, d) => frontPoint(estilo, u, d);
const corner = at(door.u, door.d);

await streetWalk('estilo', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Mezenlaan · Estilo')
    : () => window.scene.getObjectByName('Estilo_Door');
  await arrive(at(-18.156, 3.298), corner, ready, process.env.SMALL === '1');
  const h = await page.evaluate(() => (window.scene.getObjectByName('Estilo') ??
    window.scene.getObjectByName('Mezenlaan · Estilo')).position.y);
  console.log('Ground level', h);
  await look('south', corner, 0.12);
  await walk(at(-14.74, 8.648));
  await look('east', corner, 0.14);
  await walk(at(-10.244, 8.031));
  await look('corner', corner, 0.211);
  await walk(at(-6.04, 8.788));
  await look('junction', at(-1.41, 0), 0.197);
  await walk(at(-1.727, 6.845));
  await look('front', at(1.302, 0), 0.232);
  await walk(at(2.546, 5.338));
  await look('upper', at(2.524, 0), 0.613);
  await walk(at(5.58, 5.291));
  await look('porch', at(6.517, -0.135), 0.131);
  await walk(at(9.571, 5.296));
  await look('west', at(-0.19, 0), 0.093);
  await walk(at(14.701, 5.366));
  await look('hill', corner, 0.072);
  await walk(at(12.33, 1.176));
  await look('pavement', at(-1.17, 0.191), 0.083);
  await walk(at(8.013, 1.196));
  await look('parking', at(6.85, -3.741), -0.101);
  await walk(at(4.681, 2.564));
  await look('entry', at(4.794, -2.482), -0.139);
  await walk(at(2.51, 2.564));
  await look('post', at(2.386, 0), -0.08);
  await walk(at(-0.265, 2.564));
  await look('window', at(-0.765, 0), -0.028);
  await walk(at(-3.264, 2.564));
  await look('stop', at(-1.167, 0.47), 0.253);
  await walk(at(-5.119, 2.564));
  await look('door', corner, -0.04);
  await walk(at(-8.26, 1.521));
  await look('glass', at(-7.015, -1.626), -0.06);
  await walk(at(-10, -1.34));
  await look('blade', at(-8.193, -2.632), 0.545);
  await walk(at(-12.701, -5.514));
  if (!baseline) await look('back', at(-8.193, -2.332), 0.398);
  await walk(at(-14.56, -8.129));
  await look('along', corner, 0.16);
  await walk(at(-12.258, -4.531));
  await walk(at(-9.263, -0.532));
  await look('sign', at(-7.315, -1.513), 0.318);
  await walk(at(-7.736, 1.12));
  if (!baseline) await look('face', at(-8.193, -2.332), 0.63);
  await look('flowers', at(-7.093, -1.625), -0.054);
  await walk(at(-5.814, 1.311));
  await look('display', at(-5.472, -0.852), -0.125);
  await look('balconies', at(-5.36, -0.386), 1.009);
  if (!baseline) {
    await walk(at(-5.189, -0.144));
    const p = await position();
    assert.ok(Math.hypot(p.x - corner.x, p.z - corner.z) < 1.29, 'reach the salon door');
    await look('threshold', corner, -0.64);
    await walk(at(-4.916, 1.225));
    await walk(at(-3.207, 1.059));
    await walk(at(0.387, 1.109));
    await walk(at(3.485, 1.089));
    await walk(at(6.848, 1.15));
    await walk(at(6.563, -3.706));
    await look('gates', at(6.415, -5.762), -0.121);
    await walk(at(6.848, 1.15));
    await walk(at(10.527, 1.235));
    await look('clear', at(-3.767, 0.253), -0.084);
    await walk(at(7.21, 1.066));
    await walk(at(3.894, 1.048));
    await walk(at(0.382, 1.14));
    await walk(at(-3.207, 1.111));
    await walk(at(-4.926, 1.137));
    const counts = await page.evaluate(() => ['Mezenlaan · Estilo', 'Estilo', 'Estilo_Door',
      'Estilo_Blade', 'Estilo_Rails'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(counts, [0, 1, 1, 1, 1]);
  }
  await overhead(at(0.45, -5.79), h + 35, -yaw);
});
