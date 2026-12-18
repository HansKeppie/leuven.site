import assert from 'node:assert/strict';
import { pizzaHall, otomatDoor } from '../../../shared/otomat.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = pizzaHall.at;
await verifyWalkIn({
  name: 'Otomat',
  site: otomatDoor,
  room: pizzaHall,
  mesh: 'Otomat_Room',
  explore: 'otomat',
  enter: 'Enter Otomat (E)',
  exit: 'Back to Tiensestraat (E)',
  old: { x: 222.2573, z: 205.3958, yaw: -1.2725 },
  lookAt: at(-1.23, -5.58),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=238.64631,200.27569,-1.2725&camera=first&pitch=-0.16&light=dusk');
    await button('Back to Tiensestraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Tiensestraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-pizza');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Otomat binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const { entry, approach } = pizzaHall;

    const corner = at(2.15, -1.895);
    const back = at(2.15, -8.495);
    await walk(at(2.74, 2.4));
    await walk(at(0, 3.65));
    await look('frontage', at(0, 0), 0.162);
    await walk(at(2.74, 2.4));
    await walk(at(7.15, 2.4));
    await look('south', at(0, 0), 0.179);
    await walk(at(-7.8, 2.4));
    await look('north', at(0, 0), 0.172);
    await walk(at(2.74, 2.4));
    await walk(approach);
    await walk(entry);
    assert.ok(await inside());
    await look('doorway', at(-0.454, -12.78), -0.06);
    await walk(corner);
    await walk(at(2.15, -4.88));
    await look('table', at(-0.52, -5.796), -0.218);
    await look('taps', at(3.564, -5.559), -0.198);
    await walk(back);
    await walk(at(0, -8.495));
    await look('pipes', at(0, -1.142), 0.054);
    await look('bench', at(-3.59, -11.634), -0.128);
    await walk(at(0, -12.116));
    await look('kitchen', at(-0.26, -13.968), -0.25);
    await frames('Pizza kitchen');
    await look('pizza', at(0.143, -13.26), -0.522);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await look('evening', at(0.41, -0.651), 0.033);
    await walk(at(0, -8.495));
    await walk(at(-2.141, -8.495));
    await walk(at(-2.141, -5.958));
    await look('ladder', at(-3.931, -3.531), 0.084);
    await look('stools', at(0.24, -4.612), -0.355);
    await walk(at(-2.141, -1.923));
    await look('window', at(0.299, 0), 0.29);
    await walk(corner);
    await walk(entry);
    await look('door', otomatDoor, -0.13);
    await walk(approach);
    assert.ok(!(await inside()));
    await look('night', otomatDoor, 0.231);
    await page.keyboard.press('v');
    await walk(entry);
    assert.ok(await inside());
    await walk(approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
