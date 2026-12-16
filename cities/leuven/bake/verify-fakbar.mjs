import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, fakbar as r } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';

await streetWalk('fakbar', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Blijde-Inkomststraat · Facbar Letteren')
    : () => window.scene.getObjectByName('Fakbar_Door');
  async function visit(site, u, d, name) {
    await walk(frontPoint(site, u, d + 0.884));
    const a = await position();
    const b = frontPoint(site, u, d);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1.196, 'reach ' + name);
    await look(name, b, -0.178);
    await walk(frontPoint(site, u, 1.98));
  }
  await arrive(frontPoint(r, -10.96, 2.38), frontPoint(r, -1.855, 0), ready, process.env.SMALL === '1');
  await look('west', frontPoint(r, -1.855, 0), 0.354);
  await walk(frontPoint(r, -7.91, 2.11));
  await look('neighbour', frontPoint(r, -4.01, 0), 0.26);
  await walk(frontPoint(r, -5.06, 2.13));
  await look('banner', frontPoint(r, -1.502, 0), 0.47);
  await walk(frontPoint(r, -3.68, 2.31));
  await look('door', frontPoint(r, -3.64, 0), 0.069);
  await walk(frontPoint(r, -3.6, 2.415));
  await look('fan', frontPoint(r, -3.64, 0), 0.77);
  if (!baseline) await visit(r, r.door, r.front, 'doorstep');
  await walk(frontPoint(r, -2.341, 1.52));
  await look('handle', frontPoint(r, -3.64, 0), 0.143);
  await walk(frontPoint(r, -0.436, 1.66));
  await look('grille', frontPoint(r, -0.411, 0), -0.347);
  await walk(frontPoint(r, 1.104, 1.78));
  await look('ashlar', frontPoint(r, 2.834, 0), 0.091);
  await walk(frontPoint(r, 2.974, 1.964));
  await look('logo', frontPoint(r, 2.834, 0), 0.489);
  await walk(frontPoint(r, 4.548, 2.13));
  await look('side', frontPoint(r, 0.411, 0), 0.392);
  await walk(frontPoint(r, 7.99, 2.236));
  await look('east', frontPoint(r, -0.6, 0), 0.449);
  await walk(frontPoint(r, 9.645, 2.196));
  await look('reverse', frontPoint(r, -0.36, 0), 0.208);
  await walk(frontPoint(r, 9.61, 8.917));
  await look('brick', frontPoint(r, -1.052, 0), 0.453);
  await walk(frontPoint(r, 5.31, 9.43));
  await look('cornice', frontPoint(r, -1.116, 0), 0.681);
  await walk(frontPoint(r, -0.349, 9.61));
  await look('front', frontPoint(r, -0.424, 0), 0.438);
  await walk(frontPoint(r, -1.256, 8.86));
  await look('upper', frontPoint(r, -0.338, 0), 0.758);
  await walk(frontPoint(r, -5.11, 9.328));
  await look('balcony', frontPoint(r, -1.489, 0), 0.643);
  await walk(frontPoint(r, -9.222, 9.483));
  await look('join', frontPoint(r, -0.663, 0), 0.46);
  await walk(frontPoint(r, -9.091, 1.903));
  await look('home', frontPoint(r, -0.57, 0), 0.418);
  await walk(frontPoint(r, -4.45, 1.628));
  await walk(frontPoint(r, -0.126, 1.51));
  await walk(frontPoint(r, 3.423, 1.731));
  await walk(frontPoint(r, 8.235, 1.713));
  await walk(frontPoint(r, 5.14, 1.84));
  await walk(frontPoint(r, 2.924, 1.616));
  await walk(frontPoint(r, 0.26, 1.601));
  await walk(frontPoint(r, -2.86, 1.61));
  await walk(frontPoint(r, -6.98, 1.676));
  if (!baseline) {
    const count = await page.evaluate(() => ['Blijde-Inkomststraat · Facbar Letteren', 'Blijde-Inkomststraat · Fakbar Letteren',
      'Fakbar', 'Fakbar_Door', 'Fakbar_Iron', 'Fakbar_Banner']
      .map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 0, 1, 1, 1, 1]);
  }
  await overhead(frontPoint(r, 0, -3.76), 67, -r.yaw);
});
