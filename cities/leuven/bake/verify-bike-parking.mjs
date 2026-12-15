import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { bikeStart } from '../../../web/src/game/cycling.ts';
import { doorstep, shopWorld, venues } from '../../../web/src/game/venues.ts';

await streetWalk('bike-parking', async ({ page, arrive, walk, position, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const shop = venues[0];
  const start = shopWorld(shop, shop.door - 0.78, 5.5);
  const facing = shopWorld(shop, shop.door - 0.78, 0);
  const button = name => page.getByRole('button', { name, exact: true });
  const cycling = page.locator('.street-head span:text("Cycling")');
  const remount = button('Remount bike (C)');
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const bikes = () => page.evaluate(() => window.scene.getObjectsByProperty('name', 'Leuven · city bike')
    .filter(b => b.visible)
    .map(b => ({ id: b.uuid, x: b.position.x, z: b.position.z, yaw: b.rotation.y })));
  await arrive(start, facing, undefined, true);
  await page.keyboard.press('h');
  await page.keyboard.press('c');
  await cycling.waitFor();
  await page.waitForFunction(() => window.scene.getObjectByName('Leuven · city bike')?.getObjectByName('Kader'));
  const original = await bikes();
  assert.equal(original.length, 1);
  assert.ok(distance(original[0], start) < 0.05);
  await page.keyboard.press('c');
  await remount.waitFor();
  assert.deepEqual(await bikes(), original);
  await page.keyboard.press('v');
  await shot('parked');
  await page.keyboard.press('v');
  await walk(doorstep(shop, 2.8));
  await remount.waitFor({ state: 'hidden' });
  await button('Enter ' + shop.name + ' (E)').click();
  await button('Back to street (E)').waitFor();
  assert.ok(distance(await position(), doorstep(shop, -1.11)) < 0.05);
  assert.deepEqual(await bikes(), original);
  await shot('bookshop');
  await page.keyboard.press('e');
  await button('Enter ' + shop.name + ' (E)').waitFor();
  await page.keyboard.down('w');
  try {
    await remount.waitFor({ timeout: 5000 });
  } finally {
    await page.keyboard.up('w');
  }
  await shot('return');
  assert.deepEqual(await bikes(), original);
  await remount.click();
  await cycling.waitFor();
  assert.ok(distance(await position(), start) < 0.05);
  assert.deepEqual(await bikes(), original);
  await shot('remount');

  // Walk away before using the quick shortcut. The original spot must clear.
  await page.keyboard.press('c');
  await remount.waitFor();
  await page.keyboard.down('s');
  try {
    await remount.waitFor({ state: 'hidden', timeout: 5000 });
  } finally {
    await page.keyboard.up('s');
  }
  const away = await position();
  assert.ok(distance(start, away) > 1.5);
  await page.keyboard.press('c');
  await cycling.waitFor();
  const moved = await bikes();
  assert.equal(moved.length, 1);
  assert.equal(moved[0].id, original[0].id);
  assert.ok(distance(moved[0], away) < 0.05);
  await page.keyboard.press('c');
  await remount.waitFor();
  await button('Explore').click();
  await button('Cycle from the station').click();
  await cycling.waitFor();
  assert.ok(distance(await position(), bikeStart) < 0.05);
  assert.equal((await bikes()).length, 1);
  await page.keyboard.press('c');
  await remount.waitFor();
  await arrive(bikeStart, { x: bikeStart.x - 1, z: bikeStart.z }, undefined, true);
  assert.deepEqual(await bikes(), []);
  console.log(shop.name, 'park, walk, enter, return, remount, quick ride, station shortcut and fresh visit passed.');
});
