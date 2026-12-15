import assert from 'node:assert/strict';
import { theatrePassages } from '../../../shared/kunsten.ts';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('theatre', async ({ page, arrive, walk, look, shot, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    ['T_Buren', 'T_Doorgangen', 'T_Dakrand', 'T_Dak'].every((n) => window.scene.getObjectByName(n)?.parent.visible);
  for (const [name, x, z, X, Z, pitch] of [
    ['west', 282, 43, 278, 18, 0.34],
    ['theatre', 305.4, 37.65, 304.56, 19, 0.398],
    ['east', 326, 33, 317, 15, 0.39],
    ['balconies', 332, 31, 332, 5, 0.36],
  ]) {
    const target = { x: X, z: Z };
    await arrive({ x, z }, target, ready);
    await look(name, target, pitch);
  }
  for (const [i, { point }] of theatrePassages.entries()) {
    const street = point(0, 5.45),
      inside = point(0, -1.92);
    await arrive(street, inside, ready, i === 1);
    await look('entrance-' + i, inside, 0.335);
    await walk(inside);
    await look('return-' + i, street, 0.135);
    await walk(street);
  }
  await arrive({ x: 153.4, z: 76.9 }, { x: 171, z: 73 }, ready);
  await page.keyboard.press('h');
  await page.locator('.explore').click();
  const planner = page.locator('.bus-planner');
  if (!(await planner.locator('summary').evaluate((e) => e.parentElement.open)))
    await planner.locator('summary').click();
  await planner.getByLabel('Line and direction').selectOption({ index: 1 });
  await planner.getByLabel('Boarding stop').selectOption({ label: 'Rector De Somerplein perron A' });
  await planner.getByRole('button', { name: 'Board at this stop' }).click();
  await page.waitForFunction(
    () => window.scene.getObjectByName('Passengers')?.parent.getObjectByName('DoorBack').position.z > 0.58,
  );
  await page.keyboard.press('h');
  // Look out of the side window between the seated passengers.
  await page.mouse.move(840, 449);
  await page.mouse.down();
  await page.mouse.move(590, 417, { steps: 5 });
  await page.mouse.up();
  for (const x of [264, 271, 280, 291, 299, 308, 316, 322, 330]) {
    await page.waitForFunction((x) => window.cam.position.x >= x, x, { timeout: 75000 });
    const frame = await page.evaluate(() => {
      const camera = window.cam.position,
        bus = window.scene.getObjectByName('Passengers').parent;
      return [
        bus.name,
        camera.x,
        camera.distanceTo(bus.position),
        window.scene.getObjectByName('T_Buren').parent.visible,
      ];
    });
    console.log(...frame);
    assert.match(frame[0], /^Bus 1 /);
    assert.ok(frame[1] - x < 3.6 && frame[2] < 3.5 && frame[3]);
    await shot('bus-' + x);
  }
  await overhead({ x: 304.5, z: 7 }, 80);
});
