import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { abbeySeats, abbeyView, pathZ } from '../../../shared/parkabdij.ts';

await streetWalk('parkabdij', async ({ page, arrive, look, walk, shot, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Abdij van Park')?.visible &&
    window.scene.getObjectByName('Parkbank')?.count === 5 &&
    window.scene.getObjectByName('Norbertijnerweg · vijvers')?.visible;
  const onPath = (x) => ({ x, z: pathZ(x) });
  const abbey = { x: 1201, z: 1690 };
  const marker = page.locator('.roam-marker').filter({ hasText: 'Abdij van Park' });
  await arrive(onPath(1139), abbeyView, ready);
  const start = await position();
  await look('walk', abbeyView, -0.071);
  await page.keyboard.press('h');
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search Leuven' }).fill('Norbertijnerweg');
  await page.getByLabel('How to explore').selectOption('mark');
  await page.getByRole('button', { name: 'Abdij van Park', exact: true }).click();
  await marker.waitFor();
  assert.deepEqual(await position(), start);
  await shot('marker');
  await walk(onPath(1158.88));
  await walk(abbeyView);
  await marker.waitFor({ state: 'hidden' });
  await page.locator('.street-head strong').filter({ hasText: 'Abdij van Park' }).waitFor();
  await page.keyboard.press('h');
  await page.evaluate(() => {
    const { U } = window.lb;
    const obj = window.scene.getObjectByName('Parkabdij');
    const draw = obj.onBeforeRender;
    window.seen = { regular: 0, reflection: 0, lit: false };
    obj.onBeforeRender = function (renderer, scene, ...args) {
      if (U.uStreetReflPass.value) {
        window.seen.reflection++;
        window.seen.lit =
          scene.children.some((o) => o.isDirectionalLight) && scene.children.some((o) => o.isHemisphereLight);
      } else if (scene === window.scene) window.seen.regular++;
      draw.call(this, renderer, scene, ...args);
    };
  });
  await look('tower', abbey, 0.06);
  await look('pond', abbey, -0.036);
  const sample = await page.evaluate(() => ({ ...window.seen, y: window.lb.U.uStreetWaterLevel.value }));
  console.log('Second pond', sample);
  assert.equal(sample.y, 28.375);
  assert.ok(sample.lit && sample.reflection > 0 && sample.regular > 0);
  for (const [i, seat] of abbeySeats.filter((s) => s.reserved).entries()) {
    const stand = { x: seat.x + 1.53 * Math.sin(seat.yaw), z: seat.z + 1.53 * Math.cos(seat.yaw) };
    await arrive(stand, seat, ready);
    await look('bench-' + i, seat, -0.397);
    for (const p of [seat, stand]) {
      await page.keyboard.press('e');
      await page.waitForFunction(
        ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.15,
        p,
        { timeout: 5500 },
      );
      if (p === seat) {
        await page.waitForTimeout(380);
        await shot('view-' + i);
      }
    }
  }
  console.log('All five benches, both transitions and the walk from the first pond passed.');
});
