import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, frituur } from '../../../shared/fittedFronts.ts';
const point = (u, d) => frontPoint(frituur, u, d);
const baseline = process.env.BASELINE === '1';
await streetWalk('w137', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Tervuursevest · Frituur Tervuursepoort')
    : () => window.scene?.getObjectByName('Tervuursepoort_Sign');
  const centre = point(0.03, 0);
  await arrive(point(-7.28, 14.29), centre, ready, process.env.SMALL === '1');
  console.log(
    'placement',
    await page.evaluate(() =>
      (
        window.scene.getObjectByName('Tervuursevest · Frituur Tervuursepoort') ??
        window.scene.getObjectByName('Tervuursepoort_Sign')
      ).matrixWorld.elements.slice(-4),
    ),
  );
  await look('south', centre, 0.012);
  await walk(point(2.32, 15.33));
  await look('road', centre, 0);
  await walk(point(12.42, 16.26));
  await look('north', centre, 0.017);
  await walk(point(7.21, 4.87));
  await look('return', centre, 0.023);
  await walk(point(0, 6.32));
  await look('front', centre, 0.02);
  await walk(point(0.59, 2.4));
  await look('door', point(0.59, 0), 0.006);
  await walk(point(0.59, 1.51));
  await walk(point(-7, 1.7));
  await look('corner', centre, 0.024);
  if (!baseline)
    assert.equal(
      await page.evaluate(
        () => window.scene.getObjectsByProperty('name', 'Tervuursevest · Frituur Tervuursepoort').length,
      ),
      0,
    );
  if (!baseline)
    assert.equal(
      await page.evaluate(
        () =>
          window.lb.U.uRooms.value.slice(0, window.lb.U.uRoomCount.value).filter((r) => Math.abs(r.x + 1167.72) < 0.01)
            .length,
      ),
      1,
    );
  await overhead(point(0, -1.89), 66, -frituur.yaw);
});
