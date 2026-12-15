import assert from 'node:assert/strict';
import { breweryArrival, localBrewery, stella, visitorPoint as point } from '../../../shared/stella.ts';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('stella', async ({ page, arrive, walk, look, position, syncAim, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  await arrive(point(-9, -4.58), point(0, 0), () => window.scene?.getObjectByName('Onthaal'), true);
  await look('street', point(-3, 1), 0.33);
  await walk(breweryArrival);
  await look('entrance', point(0, 0.1), 0.39);
  for (const camera of ['first', 'follow']) {
    if (camera === 'follow') {
      await page.keyboard.press('v');
      await page.waitForTimeout(500);
      await syncAim();
    }
    await walk(point(0, 3.8));
    await look('reception-' + camera, point(0, 8), -0.035);
    await look('desk-' + camera, point(3, 4), -0.15);
    await look('outside-' + camera, point(0, -5), 0.063);
    await walk(point(0, 14.7));
    await look('brewhouse-' + camera, point(-6, 16), -0.04);
    const inspect = () => page.evaluate(() => ({
      actor: window.scene.getObjectByName('Local player')?.visible,
      rotation: window.scene.getObjectByName('Kijkglas 0').rotation.x,
      lens: window.cam.position.toArray(),
    }));
    const first = await inspect();
    assert.equal(first.actor, camera === 'follow');
    await page.waitForTimeout(510);
    const second = await inspect();
    assert.ok(second.rotation > first.rotation);
    console.log(camera, first, second.rotation);
    await walk(breweryArrival);
    assert.ok(localBrewery(await position()).depth < -4.1);
    await look('return-' + camera, point(-8, -4.58), 0.02);
  }
  await walk(point(7, -4.58));
  await overhead(point(-3, 5), 65, stella.yaw);
});
