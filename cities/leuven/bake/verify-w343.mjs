import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { ruimtevaart, frontPoint } from '../../../shared/fittedFronts.ts';

const point = (u, d) => frontPoint(ruimtevaart, u, d);
const baseline = process.env.BASELINE === '1';

await streetWalk('w343', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Valkerijgang · Ruimtevaart')
    : () => window.scene?.getObjectByName('Ruimte_Board');
  const centre = point(0.82, 0),
    gate = point(ruimtevaart.gate, 0);
  await arrive(point(-7.09, 4.22), centre, ready, process.env.SMALL === '1');
  await look('west', centre, 0.205);
  await walk(point(-0.13, 6.91));
  await look('row', point(-0.12, 0), 0.38);
  await walk(point(9.39, 3.17));
  await look('east', gate, 0.221);
  await walk(point(1.05, 4.59));
  await look('front', centre, 0.162);
  await walk(point(ruimtevaart.gate, 2.4));
  await look('gate', gate, 0.072);
  await walk(point(ruimtevaart.gate, 1.31));
  await walk(point(-0.91, 2.02));
  await look('door', point(0.07, 0), 0.101);
  await walk(point(-6.43, 2.02));
  await walk(point(7.86, 2.02));
  if (!baseline) {
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Valkerijgang · Ruimtevaart').length),
      0,
    );
    assert.equal(await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Ruimte_Board').length), 1);
  }
  await overhead(point(0, -2.62), 44, -ruimtevaart.yaw);
});
