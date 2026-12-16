import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, bandagisterie as r } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';

await streetWalk('bandagisterie', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Vlinderlaan · Bandagisterie Leuven')
    : () => window.scene.getObjectByName('Bandagisterie_ShopGlass');
  async function onTerrace() {
    const lift = await page.evaluate(() => window.lb.U.uTorch.value.y - 1.43 -
      window.scene.getObjectByName('Bandagisterie').position.y);
    assert.ok(Math.abs(lift - r.top) < 0.02, 'stand on terrace at ' + lift);
  }
  async function visit(site, u, d, name) {
    await walk(frontPoint(site, u, d + 0.884));
    const a = await position();
    await onTerrace();
    const b = frontPoint(site, u, d);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1.196, 'reach ' + name);
    await look(name, b, -0.178);
    await walk(frontPoint(site, u, 1.98));
  }
  await arrive(frontPoint(r, -14.796, 8.52), frontPoint(r, -2.719, 0), ready, process.env.SMALL === '1');
  await look('west', frontPoint(r, -2.719, 0), 0.137);
  await walk(frontPoint(r, -10.263, 7.416));
  await look('edge', frontPoint(r, -5.146, 0), 0.146);
  await walk(frontPoint(r, -8.909, 4.873));
  await look('porch', frontPoint(r, -3.456, 0), 0.117);
  await walk(frontPoint(r, -6.825, 4.381));
  await look('hand', frontPoint(r, -6.536, 0), 0.062);
  await walk(frontPoint(r, -4.574, 4.905));
  await look('steps', frontPoint(r, -4.347, 0), -0.279);
  await walk(frontPoint(r, -3.708, 3.659));
  await look('door', frontPoint(r, -3.624, 0), 0.065);
  if (!baseline) {
    await walk(frontPoint(r, r.door, 1.31));
    await onTerrace();
    await look('landing', frontPoint(r, r.door, r.front), 0.051);
    await visit(r, r.door, r.front, 'doorstep');
  }
  await walk(frontPoint(r, -4.05, 6.53));
  await look('gable', frontPoint(r, -3.63, 0), 0.559);
  await walk(frontPoint(r, -2.288, 7.741));
  await look('angle', frontPoint(r, 0.252, 0), 0.189);
  await walk(frontPoint(r, -0.44, 9.529));
  await look('front', frontPoint(r, -0.662, 0), 0.264);
  await walk(frontPoint(r, 0.311, 5.639));
  await look('ramp', frontPoint(r, -1.354, 0), -0.124);
  await walk(frontPoint(r, -0.623, 3.394));
  await look('window', frontPoint(r, -0.671, 0), 0.045);
  await walk(frontPoint(r, 1.84, 3.347));
  await look('white', frontPoint(r, 1.788, 0), 0.027);
  await walk(frontPoint(r, 4.372, 3.468));
  await look('legs', frontPoint(r, 4.262, 0), 0.042);
  await walk(frontPoint(r, 4.153, 6.729));
  await look('skylight', frontPoint(r, 1.357, 0), 0.612);
  await walk(frontPoint(r, 6.161, 5.952));
  await look('side', frontPoint(r, 5.361, 0), 0.193);
  await walk(frontPoint(r, 6.418, 7.931));
  await walk(frontPoint(r, 10.822, 7.731));
  await look('parking', frontPoint(r, 1.151, 0), 0.084);
  await walk(frontPoint(r, 13.336, 7.591));
  await look('east', frontPoint(r, -0.855, 0), 0.162);
  await walk(frontPoint(r, 8.972, 7.971));
  await walk(frontPoint(r, 5.075, 7.994));
  await look('slope', frontPoint(r, -1.583, 0), 0.065);
  await walk(frontPoint(r, 2.378, 5.349));
  await look('return', frontPoint(r, -3.592, 0), 0.106);
  if (!baseline) {
    await walk(frontPoint(r, 1.492, 1.511));
    await onTerrace();
    await look('rampend', frontPoint(r, r.door, r.front), 0.052);
    await walk(frontPoint(r, r.door, 1.328));
    await visit(r, r.door, r.front, 'inside');
    await walk(frontPoint(r, -3.878, 3.548));
  }
  await walk(frontPoint(r, -0.877, 3.426));
  await walk(frontPoint(r, -3.589, 4.868));
  await walk(frontPoint(r, -8.424, 5.934));
  await walk(frontPoint(r, -12.277, 7.986));
  await look('back', frontPoint(r, -0.217, 0), 0.207);
  if (!baseline) {
    const count = await page.evaluate(() => ['Vlinderlaan · Bandagisterie Leuven',
      'Bandagisterie', 'Bandagisterie_ShopGlass', 'Bandagisterie_Gable', 'Bandagisterie_Posters']
      .map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1, 1]);
    const oldBike = await page.evaluate(() => window.scene.children.some(({ position }) =>
      Math.hypot(position.x - 3165.8, position.z - 1722.65) < 0.008));
    assert.equal(oldBike, false, 'no generated bike in the raised terrace');
  }
  await overhead(frontPoint(r, -0.751, -0.842), 85, -r.yaw);
});
