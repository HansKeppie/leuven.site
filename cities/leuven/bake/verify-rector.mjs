import { platform, shelter, south, tafelrond, north, crossing, back, church, market } from './rectorWalks.ts';
import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('rector', async ({ page, arrive, walk, position, look, overhead, syncAim }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Platform A · benches')?.count === 6 &&
    window.scene.getObjectsByProperty('name', 'Platform A · Waiting').length === 3 &&
    window.scene.getObjectByName('Halte 305444')?.visible;
  const call = async (index, platform) => {
    await page.locator('.explore').click();
    const planner = page.locator('.bus-planner');
    if (!(await planner.locator('summary').evaluate((e) => e.parentElement.open)))
      await planner.locator('summary').click();
    await planner.getByLabel('Line and direction').selectOption({ index });
    await planner.getByLabel('Boarding stop').selectOption({ label: 'Rector De Somerplein perron ' + platform });
    await planner.getByRole('button', { name: 'Board at this stop' }).click();
    await page.waitForFunction(
      () => window.scene.getObjectByName('Passengers')?.parent.getObjectByName('DoorBack').position.z > 0.58,
    );
    const seat = await position();
    await page.keyboard.press('e');
    await page.waitForFunction(
      ({ x, z }) =>
        !window.scene.getObjectByName('Passengers') &&
        Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) > 2,
      seat,
    );
    console.log(platform, await position());
  };
  const path = async (...points) => {
    for (const [x, z] of points) await walk({ x, z });
  };
  for (const side of ['south', 'north']) {
    await arrive({ x: 153.4, z: 76.9 }, { x: 171, z: 73 }, ready, side === 'north');
    await page.keyboard.press('h');
    await call(2, 'C');
    await call(1, 'A');
    const door = await position();
    assert.ok(Math.hypot(door.x - 178.6, door.z - 70.29) < 0.12);
    const open = await page.evaluate(() =>
      window.scene.children
        .filter((o) => o.visible && o.name.startsWith('Bus ') && o.getObjectByName('DoorBack').position.z > 0.55)
        .map((o) => [o.name, o.position.x, o.position.z]),
    );
    console.log('Both doors open', open);
    for (const [x, z] of [
      [106.54, 66.34],
      [173.51, 68.57],
    ])
      assert.ok(open.some(([, u, v]) => Math.hypot(u - x, v - z) < 0.15));
    await page.keyboard.press('h');
    await page.waitForTimeout(140);
    await syncAim();
    await look(side + '-exit', { x: 152, z: 76 }, -0.1);
    await path(...platform);
    await look(side + '-seats', { x: 166.54, z: 74.17 }, 0.01);
    await path(...shelter);
    await look(side + '-shelter', { x: 154, z: 79 }, 0.05);
    if (side === 'south') {
      await path(...south);
      await look('tafelrond', { x: 102, z: 74 }, 0.16);
      await path(...tafelrond);
    } else {
      await path(...north);
      await look('crossing', { x: 126.77, z: 55.59 }, -0.03);
      await path(...crossing);
      await look('fonske', { x: 126.77, z: 55.59 }, 0.23);
      await path(...back);
      await look('platform-c', { x: 104.16, z: 65.64 }, 0.14);
      await path(...church);
    }
    await path(market);
    await look(side + '-market', { x: 47, z: 86 }, 0.26);
    if (side === 'south') await overhead({ x: 135, z: 63 }, 115);
  }
});
