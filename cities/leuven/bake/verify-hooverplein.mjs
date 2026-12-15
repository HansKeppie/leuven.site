import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { hooverPoint, hooverView, hooverSeats } from '../../../shared/hooverplein.ts';

await streetWalk('hooverplein', async ({ page, arrive, look, overhead, walk, shot, position, syncAim }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Hooverbank')?.count === 7 &&
    window.scene.getObjectByName('Speelfontein')?.visible &&
    window.scene.getObjectByName('Herbert Hooverplein · klinkers')?.visible;
  for (const [name, x, z, X, Z, pitch] of [
    ['library', 384, 314, 455, 209, 0.14],
    ['south', 418, 228, 372, 315, 0.02],
    ['benches', 391, 280, 420, 249, 0.01],
    ['from-south', 398, 282, 443, 206, 0.08],
    ['fountain', 387, 265, 430, 258, 0.02],
    ['north', 439, 211, 397, 268, -0.035],
  ]) {
    await arrive({ x, z }, { x: X, z: Z }, ready, name === 'north');
    await look(name, { x: X, z: Z }, pitch);
  }
  await overhead({ x: 399, z: 261 }, 174);
  const seat = hooverSeats.filter((s) => s.reserved)[1];
  const stand = { x: seat.x + 1.52 * Math.sin(seat.yaw), z: seat.z + 1.52 * Math.cos(seat.yaw) };
  await arrive(stand, seat, ready);
  await look('bench', seat, -0.46);
  const at = (p) =>
    page.waitForFunction(
      ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.15,
      p,
      { timeout: 5000 },
    );
  await page.keyboard.press('e');
  await at(seat);
  await shot('seated');
  await page.keyboard.press('e');
  await at(stand);
  await arrive(hooverView, hooverPoint(0, 0), ready);
  await look('ordinary', hooverPoint(0, 0), -0.01);
  const inventory = () =>
    page.evaluate(() => {
      const result = {};
      for (const name of [
        'Herbert Hooverplein',
        'Hooverbank',
        'Perkhek',
        'Dubbellicht',
        'Aster',
        'Zonnehoed',
        'Pijpenstrootje',
        'Duizendblad',
        'Speelfontein',
        'Waterstralen',
        'Herbert Hooverplein · klinkers',
      ]) {
        const objects = window.scene.getObjectsByProperty('name', name);
        if (objects.length !== 1) throw Error(name + ' has ' + objects.length + ' copies');
        result[name] = [objects[0].uuid, objects[0].count ?? 1];
      }
      return result;
    });
  const initial = await inventory();
  assert.equal(initial.Waterstralen[1], 60);
  await page.keyboard.press('h');
  async function choose(name) {
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    await page.getByRole('button', { name, exact: true }).click();
  }
  for (let cycle = 1; cycle <= 2; cycle++) {
    await choose('Leuvense Kerstmarkt · Ferris wheel');
    await page.waitForFunction(
      () => window.scene.getObjectByName('Kraam')?.count > 0 && !window.scene.getObjectByName('Speelfontein')?.visible,
    );
    assert.deepEqual(await inventory(), initial);
    await shot('market-' + cycle);
    await choose('Close Kerstmarkt');
    await page.waitForFunction(
      () =>
        !location.search.includes('kerstmarkt') &&
        !['Leuvense Kerstmarkt', 'Winterwandeling', 'Kerstmarktbezoeker'].some((n) => window.scene.getObjectByName(n)),
    );
    assert.equal(await page.getByLabel('Street lighting').inputValue(), 'day');
    await choose('Herbert Hooverplein');
    await at(hooverView);
    await page.waitForFunction(ready);
    assert.deepEqual(await inventory(), initial);
    console.log('Cycle', cycle, 'returned to', await position(), 'with the same seven benches and sixty jets');
  }
  await page.keyboard.press('h');
  await syncAim();
  await look('returned', hooverPoint(0, 0), -0.01);
  for (const u of [-12, -6, 0, 9, 23]) {
    await walk(hooverPoint(u, 0));
    if (u === -12) await look('border', hooverPoint(-24, 4), -0.14);
    if (u === -6) await look('jets', hooverPoint(1, 2), -0.19);
    if (u === 23) await look('avenue', hooverPoint(50, -1), 0.04);
  }
});
