import { streetWalk } from './streetWalk.mjs';
import assert from 'node:assert/strict';
import { bruulPoint } from '../../../shared/bruul.ts';
await streetWalk('bruul', async ({ page, arrive, look, position, syncAim, walk, shot, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Bruulbord')?.count === 1 &&
    window.scene.getObjectByName('Parklicht')?.count === 2 &&
    window.scene.getObjectByName('De Bruul · gravel')?.visible;
  for (const [name, x, z, X, Z, pitch] of [
    ['north', -363.2, -330, -358, -364, 0.02],
    ['entry', -363.5, -337.3, -355, -363, 0.07],
    ['court', -363.4, -337.5, -368, -366, 0.03],
    ['sign', -358.56, -343.9, -356.9, -346.65, 0.042],
    ['path', -357.6, -355, -363, -337, 0],
    ['play', -361, -340, -341, -364, 0.06],
  ]) {
    await arrive({ x, z }, { x: X, z: Z }, ready, name === 'path');
    await look(name, { x: X, z: Z }, pitch);
  }
  await overhead({ x: -363, z: -353 }, 89);
  await arrive({ x: -343.1, z: -328.28 }, { x: -361, z: -338 });
  await page.keyboard.press('h');
  await page.locator('.explore').click();
  const planner = page.locator('.bus-planner');
  if (!(await planner.locator('summary').evaluate((e) => e.parentElement.open)))
    await planner.locator('summary').click();
  await planner.getByLabel('Line and direction').selectOption({ index: 0 });
  await planner.getByLabel('Boarding stop').selectOption({ label: 'Dirk Boutslaan' });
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
  await page.getByRole('button', { name: /Walk to De Bruul/ }).click();
  await page.waitForFunction(
    ({ x, z }) =>
      !window.scene.getObjectByName('Passengers') &&
      Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) > 2,
    seat,
  );
  const exit = await position();
  assert.ok(Math.hypot(exit.x + 341.05, exit.z + 328.66) < 0.16);
  await page.keyboard.press('h');
  console.log('exit', await position());
  await syncAim();
  await look('alight', { x: -362, z: -339 }, -0.05);
  await walk({ x: -355, z: -333.85 });
  await walk({ x: -362.2, z: -337.1 });
  await look('from-bus', { x: -355, z: -363 }, 0.07);
  await walk({ x: -360.8, z: -346.15 });
  await walk({ x: -358, z: -362 });
  await look('inside', bruulPoint(0, 4), -0.065);
  await walk(bruulPoint(0, 0));
  for (const [u, d] of [
    [-11, -1.06],
    [0, 0],
    [10, 1.1],
    [0, 0],
    [0, 8.5],
  ]) {
    await walk(bruulPoint(u, d));
  }
  const p = await position();
  assert.ok(Math.hypot(p.x + 362.245, p.z + 337.778) < 0.5);
  await look('back-at-stop', { x: -342, z: -328.6 }, -0.07);
});
