import assert from 'node:assert/strict';
import { musselRoom, valckDoor } from '../../../shared/valck.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = musselRoom.at;
await verifyWalkIn({
  name: 'De Valck',
  site: valckDoor,
  room: musselRoom,
  mesh: 'Valck_Room',
  explore: 'valck',
  enter: 'Enter De Valck (E)',
  exit: 'Back to Tiensestraat (E)',
  old: { x: 188.14423, z: 127.89743, yaw: 2.15496 },
  lookAt: at(-1.23, -5.58),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=179.00610,138.75363,2.53617&camera=first&pitch=-0.35&light=dusk');
    await button('Back to Tiensestraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Tiensestraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-bar');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    // The exit faces the street. A cyclist may get the action button
    // until the visitor turns back towards the door.
    await page.waitForFunction(
      ({ x, z }) => {
        const p = window.lb.U.uTorch.value;
        return Math.hypot(p.x - x, p.z - z) < 0.28;
      },
      musselRoom.exit,
      { timeout: 3000 },
    );
    for (let i = 0; i < 3; i++) {
      await drag('touchStart', { x: 55, y: 351, id: 1 });
      await drag('touchMove', { x: 317, y: 351, id: 1 });
      await drag('touchEnd');
    }
    await button('Ga De Valck binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const { entry, approach } = musselRoom;
    const corner = at(0.075, -1.89);
    await walk(at(2.295, 2.07));
    await walk(at(0, 3.54));
    await look('frontage', at(0, 0), 0.156);
    await walk(at(6.52, 3.441));
    await look('west', at(0, 0), 0.154);
    await walk(at(-6.54, 3.321));
    await look('east', at(0, 0), 0.156);
    await walk(at(2.295, 2.07));
    await walk(approach);
    await walk(entry);
    assert.ok(await inside());
    await look('doorway', at(-0.914, -6.14), -0.091);
    await walk(corner);
    await look('aisle', at(0, -10.04), -0.071);
    await walk(at(0.075, -4.58));
    await look('chair', at(2.141, -5.118), -0.336);
    await look('hearth', at(-2.163, -5.58), -0.167);
    await walk(at(0.075, -7.76));
    await look('chandelier', at(0, -4.439), 0.303);
    await look('arch', at(-0.21, -10.387), 0.121);
    await walk(at(0.075, -9.41));
    await look('bar', at(0.139, -10.48), -0.141);
    await frames('Mussel pot');
    await look('pot', at(-0.18, -10.51), -0.396);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await look('evening', at(0.108, -0.92), -0.028);
    await walk(at(-0.41, -6.335));
    await look('bench', at(2.648, -4.94), -0.21);
    await walk(corner);
    await look('street', at(-0.454, 0), 0.093);
    await walk(entry);
    await look('door', valckDoor, -0.13);
    await walk(approach);
    assert.ok(!(await inside()));
    await look('night', valckDoor, 0.231);
    await page.keyboard.press('v');
    await walk(entry);
    assert.ok(await inside());
    await walk(approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
