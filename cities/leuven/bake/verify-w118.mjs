import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, minnepoort } from '../../../shared/fittedFronts.ts';
const point = (u, d) => frontPoint(minnepoort, u, d);
const baseline = process.env.BASELINE === '1';

await streetWalk('w118', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Dirk Boutslaan · 30CC Minnepoort')
    : () => window.scene?.getObjectByName('Minnepoort_Sign');
  const mural = point(-2.51, 0),
    entrance = point(4.49, -5.7);
  await arrive(point(-13.16, 11.81), mural, ready, process.env.SMALL === '1');
  console.log(
    'placement',
    await page.evaluate(() =>
      (
        window.scene.getObjectByName('Dirk Boutslaan · 30CC Minnepoort') ??
        window.scene.getObjectByName('Minnepoort_Sign')
      ).matrixWorld.elements.slice(-4),
    ),
  );
  await look('north', mural, 0.382);
  await walk(point(-2.5, 10));
  await look('front', mural, 0.461);
  await walk(point(6.48, 7.8));
  await look('west', mural, 0.368);
  await walk(point(16.15, 5.73));
  await look('corner', entrance, 0.228);
  await walk(point(25.54, 1.83));
  await look('south', entrance, 0.243);
  await walk(point(15, -7));
  await look('door', entrance, 0.28);
  await walk(point(10.73, -5.7));
  await look('steps', entrance, 0.287);
  const eye = () => page.evaluate(() => window.cam.position.y);
  const pavement = await eye();
  await walk(point(5.83, -minnepoort.door));
  const climb = (await eye()) - pavement;
  console.log('stair climb', climb);
  if (!baseline) assert.ok(climb > 1.7 && climb < 2.1);
  await look('landing', entrance, 0);
  await walk(point(13, -6.23));
  await walk(point(13, 3.8));
  await walk(point(5.3, 4));
  await walk(point(-4, 4));
  if (!baseline)
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Dirk Boutslaan · 30CC Minnepoort').length),
      0,
    );
  await overhead(point(4, -11), 65, -minnepoort.yaw);
});
