import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { brasserie, frontPoint } from '../../../shared/fittedFronts.ts';
const point = (u, d) => frontPoint(brasserie, u, d);
const baseline = process.env.BASELINE === '1';

await streetWalk('w063', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Naamsesteenweg · Brasserie 500')
    : () => window.scene?.getObjectByName('Brasserie_500');
  const centre = point(0.7, 0),
    south = point(-6.08, 9.93),
    north = point(14.12, 10.62);
  await arrive(south, centre, ready, process.env.SMALL === '1');
  console.log(
    'placement',
    await page.evaluate(() =>
      (
        window.scene.getObjectByName('Naamsesteenweg · Brasserie 500') ?? window.scene.getObjectByName('Brasserie_500')
      ).matrixWorld.elements.slice(-4),
    ),
  );
  await look('south', centre, 0.16);
  await walk(point(4.05, 10.31));
  await look('front', centre, 0.169);
  await walk(north);
  await look('north', centre, 0.14);
  await walk(point(11, 3.8));
  await walk(point(2.03, 3.8));
  await look('door', point(2.03, 0), 0.113);
  await walk(point(2.03, 1.37));
  await look('threshold', point(2.03, 0), 0.024);
  await walk(point(2.03, 3.8));
  await walk(point(-10, 3.8));
  if (!baseline)
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Naamsesteenweg · Brasserie 500').length),
      0,
    );
  await overhead(point(0, -5), 79, -brasserie.yaw);
});
