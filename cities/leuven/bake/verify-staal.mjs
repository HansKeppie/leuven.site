import assert from 'node:assert/strict';
import { steelCafe, steelDoor } from '../../../shared/staal.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = steelCafe.at;
await verifyWalkIn({
  name: 'Koffie en Staal',
  site: steelDoor,
  room: steelCafe,
  mesh: 'Staal_Room',
  explore: 'koffie en staal',
  enter: 'Enter Koffie en Staal (E)',
  exit: 'Back to Dirk Boutslaan (E)',
  old: { x: -58.59569, z: -50.06334, yaw: -0.6041 },
  lookAt: at(0.49, -10.52),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=-50.51992,-62.363,-0.6041&camera=first&pitch=-0.16&light=dusk');
    await button('Back to Dirk Boutslaan (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Dirk Boutslaan (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-espresso');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Koffie en Staal binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const { entry, approach } = steelCafe;

    await walk(at(-4.46, 2.47));
    await look('west', at(0, 0), 0.184);
    await walk(at(6.21, 4.2));
    await look('east', at(0, 0), 0.19);
    await walk(approach);
    await walk(entry);
    assert.ok(await inside());
    await look('doorway', at(-0.27, -8.92), -0.12);
    await walk(at(-0.32, -3.26));
    await look('tables', at(0.74, -10.81), -0.09);
    await look('bench', at(-2.74, -5.27), -0.29);
    await walk(at(-0.32, -6.8));
    await look('shelves', at(3.43, -8.87), -0.038);
    await walk(at(-0.32, -10.51));
    await look('counter', at(-0.32, -13.21), -0.136);
    await frames('Under the skylights');
    await look('pastries', at(1.81, -12.88), -0.218);
    await look('window', at(0, 0), -0.074);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await look('evening', at(0, 0), -0.074);
    await walk(at(-0.32, -3.26));
    await look('stools', at(-1.39, -0.31), -0.16);
    await walk(entry);
    await look('door', steelDoor, -0.16);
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
