import { streetWalk } from './streetWalk.mjs';
import assert from 'node:assert/strict';
await streetWalk('jacobsplein', async ({ page, arrive, look, position, syncAim, walk, shot, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  for (const [name, x, z, X, Z, pitch] of [
    ['east-stop', -674.08, 50.68, -656, -73, 0.1],
    ['west-stop', -696.76, 53.58, -656, -73, 0.11],
    ['square', -654, 11, -662, -67, 0.164],
    ['corner', -638, -34, -659, -74, 0.195],
    ['tower', -708, -77, -681, -65, 0.31],
    ['east', -627, -125, -654, -83, 0.18],
    ['near', -659, -40, -659, -79, 0.29],
  ]) {
    await arrive(
      { x, z },
      { x: X, z: Z },
      () =>
        window.scene.getObjectByName('SintJacob')?.count === 1 &&
        window.scene.getObjectByName('Sint-Jacobsplein · parking')?.visible,
      name === 'square',
    );
    await look(name, { x: X, z: Z }, pitch);
  }
  await overhead({ x: -658, z: -79 }, 158);
  await arrive({ x: -698.03, z: 44.09 }, { x: -688.83, z: 10.32 });
  await walk({ x: -688.83, z: 10.32 });
  await look('back', { x: -697, z: 41 }, -0.04);
  await arrive({ x: -674.08, z: 50.68 }, { x: -656, z: -73 });
  await page.keyboard.press('h');
  await page.locator('.explore').click();
  const planner = page.locator('.bus-planner');
  if (!(await planner.locator('summary').evaluate((e) => e.parentElement.open)))
    await planner.locator('summary').click();
  await planner.getByLabel('Line and direction').selectOption({ index: 0 });
  await planner.getByLabel('Boarding stop').selectOption({ label: 'Tessenstraat' });
  await planner.getByRole('button', { name: 'Board at this stop' }).click();
  const door = () => window.scene.getObjectByName('Passengers')?.parent.getObjectByName('DoorBack').position.z > 0.58;
  await page.waitForFunction(door);
  console.log('Board', await position());
  await page.waitForFunction(
    () => window.scene.getObjectByName('Passengers')?.parent.getObjectByName('DoorBack').position.z < 0.08,
  );
  await page.waitForFunction(door, null, { timeout: 165000 });
  const seat = await position();
  console.log('stop', seat);
  await shot('arrive');
  await page.getByRole('button', { name: /Walk to Kruidtuin/ }).click();
  await page.waitForFunction(
    ({ x, z }) =>
      !window.scene.getObjectByName('Passengers') &&
      Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) > 2,
    seat,
  );
  const exit = await position();
  assert.ok(Math.hypot(exit.x + 674.08, exit.z - 50.68) < 0.16);
  await page.keyboard.press('h');
  console.log('exit', await position());
  await syncAim();
  await look('alight', { x: -656, z: -73 }, 0.1);
  for (const [x, z] of [
    [-625, 63.9],
    [-619, 69],
    [-613, 71],
    [-592, 82],
    [-600, 108],
    [-619, 167],
    [-628, 197],
    [-626, 222],
  ]) {
    await walk({ x, z });
    if (z === 82) await look('turn', { x: -602, z: 111 }, 0);
  }
  await look('garden', { x: -648, z: 217 }, 0.1);
  const p = await position();
  assert.ok(Math.hypot(p.x + 626, p.z - 222) < 0.45);
});
