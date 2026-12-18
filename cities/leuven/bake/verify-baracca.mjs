import assert from 'node:assert/strict';
import { pizzaDoor, pizzeria } from '../../../shared/baracca.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = pizzeria.at;
await verifyWalkIn({
  name: 'Baracca',
  site: pizzaDoor,
  room: pizzeria,
  mesh: 'Baracca_Room',
  explore: 'pizzeria',
  enter: 'Enter Baracca (E)',
  exit: 'Back to Tiensestraat (E)',
  old: { x: 98.79, z: 224.39, yaw: -0.6595 },
  lookAt: at(0.38, -10.71),
  small: true,
  touchDepth: 1.65,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=209.70806,193.65144,1.86663&camera=first&pitch=0.16&light=dusk');
    await button('Back to Tiensestraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Tiensestraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-kitchen');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Baracca binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const foyer = pizzeria.entry;
    const turn = at(0.5,-2.16);
    await walk(foyer);
    assert.ok(await inside());
    await look('oven',at(-4.22,-4.12),-0.096);
    await look('lounge',at(3.76,-4.524),-0.098);
    await walk(turn);
    await look('counter',at(-0.74,-8.71),-0.068);
    await walk(at(0.48,-6.76));
    await look('kitchen',at(-1.61,-6.49),-0.239);
    await frames('Kitchen');
    await walk(at(0.51,-11.72));
    await look('ribs',at(-0.13,-2.14),0.076);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await walk(turn);
    await look('dusk',at(0.5,-10.51),-0.063);
    await walk(at(2.69,-2.15));
    await walk(at(2.68,-7.76));
    await look('booths',at(4,-4.51),-0.09);
    await walk(at(2.68,-2.17));
    await walk(foyer);
    await look('door',pizzaDoor,-0.13);
    await walk(pizzeria.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
    await walk(foyer);
    assert.ok(await inside());
    await walk(turn);
    await look('third',at(-1.32,-7.21),-0.22);
    await walk(foyer);
    await walk(pizzeria.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
