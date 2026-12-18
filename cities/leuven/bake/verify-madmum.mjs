import assert from 'node:assert/strict';
import { coffeeDoor, coffeeHouse, madmum } from '../../../shared/madmum.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = coffeeHouse.at;
await verifyWalkIn({
  name: 'Madmum',
  site: coffeeDoor,
  room: coffeeHouse,
  mesh: 'Madmum_Room',
  explore: 'madmum',
  enter: 'Enter Madmum (E)',
  exit: 'Back to Tiensestraat (E)',
  old: { x: 218.38, z: 200.63, yaw: 1.8752 },
  lookAt: at(0.38, -5.21),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=211.03545,204.38792,0.70016&camera=first&pitch=-0.16&light=dusk');
    await button('Back to Tiensestraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Tiensestraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-espresso');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Madmum binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const { entry, approach } = coffeeHouse;
    await walk(at(0, 8.35));
    await look('corner', madmum, 0.38);
    await walk(at(9, -1.7));
    await look('tiensestraat', at(3.91, -2.116), 0.12);
    await walk(at(0, 6));
    await walk(at(-5.4, 2.4));
    await look('muntstraat', madmum, 0.17);
    await walk(approach);
    await walk(entry);
    assert.ok(await inside());
    await look('coffee', at(1.38, -5.11), -0.028);
    await walk(at(1.79, -3.37));
    await look('cake', at(3.39, -5.06), -0.185);
    await walk(at(0.42, -3.71));
    await look('machine', at(0.37, -5.16), -0.122);
    await frames('Espresso');
    await look('window', at(-0.63, 0), -0.099);
    await look('bench', at(3.45, -2.64), -0.137);
    await walk(at(-1.04, -3.73));
    await look('roaster', at(-2.341, -1.274), -0.246);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await look('dusk', at(2.4, -5.12), -0.072);
    await walk(at(1.79, -3.37));
    await walk(entry);
    await look('door', coffeeDoor, -0.13);
    await walk(approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
    await walk(entry);
    assert.ok(await inside());
    await walk(approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
