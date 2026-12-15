import assert from 'node:assert/strict';
import { eastPoint } from '../../../shared/ladeuzeRoof.ts';
import { streetWalk } from './streetWalk.mjs';
import { libraryArrival, launch } from '../../../shared/bibliotheek.ts';
import { centre, marketPoint } from '../../../shared/kerstmarkt.ts';
await streetWalk('ladeuzeplein', async ({ page, arrive, look, overhead, position, syncAim }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('LadeuzeDaken')?.count === 1 &&
    window.scene.getObjectByName('Totem · Ladeuzeplein')?.visible;
  await arrive(libraryArrival, launch, ready);
  const mast = await page.evaluate(() => {
    const { x, z } = window.scene.getObjectByName('Totem · Ladeuzeplein').position;
    return { x, z };
  });
  assert.ok(Math.hypot(mast.x - centre.x, mast.z - centre.z) < 0.01);
  await page.keyboard.press('z');
  await page.waitForFunction(
    ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.15,
    launch,
  );
  await page.waitForTimeout(730);
  console.log('on deck', await position());
  await syncAim();
  await look('gallery', centre, -0.405);
  await look('roof', eastPoint(35, 0), -0.48);
  await look('wide', centre, -0.204);
  await look('rings', centre, -0.61);
  await look('hoover', marketPoint(50, -10), -0.54);
  await look('northeast', marketPoint(-46, -5), -0.59);
  await overhead(centre, 205, 0.715);
  for (const [name, u, d, U, D, pitch] of [
    ['square', 0, -66, 0, -12, 0.055],
    ['steps', -21, -34, 19, -46, -0.08],
    ['west', 0, -9, 4, 36, 0.12],
    ['from-bug', -4, -3, 0, -73, 0.043],
  ]) {
    await arrive(marketPoint(u, d), marketPoint(U, D), ready, name === 'steps');
    await look(name, marketPoint(U, D), pitch);
  }
  for (const [name, u, d, to, pitch] of [
    ['mansard', 31, -26, 31, 0.5],
    ['balconies', 66, -25, 46, 0.41],
  ]) {
    await arrive(eastPoint(u, d), eastPoint(to, 0), ready);
    await look(name, eastPoint(to, 0), pitch);
  }
});
