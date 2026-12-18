import assert from 'node:assert/strict';
import { glassRoom, zarzaDoor } from '../../../shared/zarza.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = glassRoom.at;
await verifyWalkIn({
  name: 'Zarza',
  site: zarzaDoor,
  room: glassRoom,
  mesh: 'Zarza_Room',
  explore: 'zarza',
  enter: 'Enter Zarza (E)',
  exit: 'Back to Bondgenotenlaan (E)',
  old: { x: 703.53388, z: -72.42531, yaw: -2.89115 },
  lookAt: at(-1.235, -5.56),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=707.18088,-51.17624,0.25044&camera=first&pitch=0.36&light=dusk');
    await button('Back to Bondgenotenlaan (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Bondgenotenlaan (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-beams');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    // The exit faces the street. A cyclist may get the action button
    // until the visitor turns back towards the door.
    await page.waitForFunction(
      ({ x, z }) => {
        const p = window.lb.U.uTorch.value;
        return Math.hypot(p.x - x, p.z - z) < 0.28;
      },
      glassRoom.exit,
      { timeout: 3000 },
    );
    for (let i = 0; i < 3; i++) {
      await drag('touchStart', { x: 55, y: 351, id: 1 });
      await drag('touchMove', { x: 317, y: 351, id: 1 });
      await drag('touchEnd');
    }
    await button('Ga Zarza binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const { entry, approach } = glassRoom;
    const corner = at(0, -1.84);
    await walk(at(-1.69, 2.13));
    await walk(at(0.033, 3.64));
    await look('frontage', at(0, 0), 0.196);
    await walk(at(6.52, 3.441));
    await look('west', at(0, 0), 0.154);
    await walk(at(-6.54, 3.321));
    await look('east', at(0, 0), 0.156);
    await walk(at(-1.69, 2.07));
    await walk(approach);
    await walk(entry);
    assert.ok(await inside());
    await look('doorway', at(0, -5.71), -0.091);
    await walk(corner);
    await look('aisle', at(0, -10.04), -0.071);
    await walk(at(0, -3.4));
    await look('piano', at(-2, -3.31), -0.281);
    await look('windows', at(0.74, 0), -0.106);
    await walk(at(0, -5.61));
    await look('bar', at(-1.464, -6.922), -0.164);
    await look('bench', at(2.531, -4.23), -0.27);
    await walk(at(0, -8.34));
    await look('treads', at(0, -11.8), -0.214);
    await walk(at(0, -10.691));
    await look('roof', at(0, -15.644), 0.342);
    await frames('Skylight');
    await walk(at(0, -13.07));
    await look('table', at(1.605, -13.94), -0.387);
    await look('rafters', at(0.08, -16.37), 0.664);
    await walk(at(0, -17.29));
    await look('garden', at(0.438, -18.51), -0.091);
    await look('beams', at(0, -10.18), 0.245);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await look('evening', at(0, -10.18), 0.21);
    await walk(at(0, -10.44));
    await look('orchid', at(1.851, -10.07), -0.111);
    await walk(at(0, -5.11));
    await look('street', at(0.44, 0), 0.096);
    await walk(corner);
    await walk(entry);
    await look('door', zarzaDoor, -0.13);
    await walk(approach);
    assert.ok(!(await inside()));
    await look('night', zarzaDoor, 0.231);
    await page.keyboard.press('v');
    await walk(entry);
    assert.ok(await inside());
    await walk(approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
