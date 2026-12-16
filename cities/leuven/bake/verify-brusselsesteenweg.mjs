import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, orientHerent as r, mesAmis as p } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';

await streetWalk('brusselsesteenweg', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Brusselsesteenweg · Orient Herent')
    : () => window.scene.getObjectByName('OrientHerent_Dining');
  async function visit(site, u, d, name) {
    await walk(frontPoint(site, u, d + 0.884));
    const a = await position();
    const b = frontPoint(site, u, d);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1.196, 'reach ' + name);
    await look(name, b, -0.178);
    await walk(frontPoint(site, u, 1.98));
  }
  await arrive(frontPoint(r, -12.14, 4.76), frontPoint(r, 1.33, 0), ready, process.env.SMALL === '1');
  await look('west', frontPoint(r, 1.33, 0), 0.092);
  await walk(frontPoint(r, -6.1, 3.54));
  await look('corner', frontPoint(r, -3.72, 0), 0.24);
  await walk(frontPoint(r, -0.37, 3.17));
  await look('dining', frontPoint(r, 2, 0), 0.072);
  await walk(frontPoint(r, 5.92, 4.38));
  await look('orient', frontPoint(r, 4.72, 0), 0.21);
  await walk(frontPoint(r, 10.22, 3.68));
  await look('door', frontPoint(r, 10.36, 0), 0.083);
  if (!baseline) await visit(r, r.door, r.front, 'doorstep');
  await walk(frontPoint(r, 15.49, 3.43));
  await look('return', frontPoint(r, 7.1, 0), 0.089);
  await walk(frontPoint(r, 21.44, 4.73));
  await look('east', frontPoint(r, 5.72, 0), 0.079);
  await walk(frontPoint(r, 27.16, 4.78));
  await walk(frontPoint(p, -30.5, 4.82));
  await look('approach', frontPoint(p, -11.52, 0), 0.092);
  await walk(frontPoint(p, -22, 6.53));
  await walk(frontPoint(p, -11.88, 9.81));
  await look('gallery', frontPoint(p, -13.11, 0), 0.112);
  await walk(frontPoint(p, -1, 12.5));
  await look('front', frontPoint(p, -1.11, 0), 0.071);
  await walk(frontPoint(p, 7.91, 13.43));
  await look('drive', frontPoint(p, 10.23, 0), 0.073);
  await walk(frontPoint(p, 13.83, 13.66));
  await look('entrance', frontPoint(p, 13.54, 0), 0.04);
  if (!baseline) await page.waitForFunction(() => window.scene.getObjectByName('MesAmis_Racks'));
  await walk(frontPoint(p, 22.37, 14.1));
  await look('avenue', frontPoint(p, 6.2, 0), 0.063);
  await walk(frontPoint(p, 14.12, 12.18));
  await look('board', frontPoint(p, 17.07, 0), -0.095);
  await walk(frontPoint(p, 13.95, 6.24));
  await look('wing', frontPoint(p, 1.31, 0), 0.102);
  await walk(frontPoint(p, 13.6, 3.72));
  await look('shop', frontPoint(p, 13.54, 0), 0.095);
  if (!baseline) await visit(p, p.door, p.front, 'threshold');
  await walk(frontPoint(p, 6.43, 3.96));
  await look('display', frontPoint(p, 5.52, 0), 0.088);
  await walk(frontPoint(p, -1.55, 3.99));
  await look('fascia', frontPoint(p, 2, 0), 0.113);
  await walk(frontPoint(p, -5.69, 3.24));
  await look('step', frontPoint(p, -4.42, 0), 0.155);
  await walk(frontPoint(p, -11.41, 2.77));
  await look('pillars', frontPoint(p, -12.23, 0), 0.16);
  await walk(frontPoint(p, -20.34, 2.77));
  await look('columns', frontPoint(p, -4, 0), 0.083);
  await walk(frontPoint(p, -28, 3.76));
  await walk(frontPoint(r, 30.54, 4.18));
  await walk(frontPoint(r, 19.61, 4.78));
  await walk(frontPoint(r, 14.65, 3.54));
  await walk(frontPoint(r, 8.4, 3.61));
  await walk(frontPoint(r, 2.75, 4.04));
  await walk(frontPoint(r, -3.33, 3.64));
  await walk(frontPoint(r, -11, 4.62));
  await look('back', frontPoint(r, 0.8, 0), 0.093);
  if (!baseline) {
    const count = await page.evaluate(() => ['Brusselsesteenweg · Orient Herent', 'Brusselsesteenweg · Close to your body',
      'OrientHerent', 'OrientHerent_Dining', 'MesAmis', 'MesAmis_Racks']
      .map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 0, 1, 1, 1, 1]);
  }
  await overhead(frontPoint(p, -25.82, -0.5), 145, -r.yaw);
});
