import assert from 'node:assert/strict';
import { bookDoor, bookshop } from '../../../shared/barboek.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = bookshop.at,
  passage = bookshop.point;
await verifyWalkIn({
  name: 'Barbóék',
  site: bookDoor,
  room: bookshop,
  mesh: 'Barboek_Room',
  explore: 'lezers',
  enter: 'Enter Barbóék (E)',
  exit: 'Back to Schrijnmakersstraat (E)',
  old: { x: 98.79, z: 224.39, yaw: -0.6595 },
  lookAt: at(2.51, -8.51),
  small: true,
  touchDepth: 6.14,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=40.01710,-130.97407,0.44435&camera=first&pitch=-0.48&light=dusk');
    await button('Order coffee (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const order = button('Bestel koffie (E)');
    await order.waitFor({ timeout: 3000 });
    const b = await order.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Terug naar de Schrijnmakersstraat (E)').waitFor({ timeout: 3000 });
    await shot('phone-coffee');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('en');
    await options.click();
    await button('Back to Schrijnmakersstraat (E)').click();
    await button('Enter Barbóék (E)').waitFor();
    console.log('Reopened at the bar, ordered in Dutch on touch and stepped outside');
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const cup = () => page.evaluate(() => window.scene.getObjectByName('Barboek_Order').visible);
    const order = page.getByRole('button', { name: 'Order coffee (E)', exact: true });
    const back = page.getByRole('button', { name: 'Back to Schrijnmakersstraat (E)', exact: true });
    await walk(passage(0, -3.39));
    await look('passage', passage(0, -6.39), -0.07);
    await walk(passage(0, -6.17));
    assert.ok(await inside());
    await look('stacks', at(2.84, -8.51), -0.13);
    await walk(at(0.55, -6.17));
    await look('chalkboard', at(5.35, -10.78), -0.165);
    await walk(at(0.55, -8.91));
    await walk(at(2.74, -8.91));
    assert.ok(!(await cup()));
    await look('shelves', at(2.74, -11.97), -0.16);
    await page.keyboard.press('h');
    await order.waitFor({ timeout: 4000 });
    await page.keyboard.press('e');
    await back.waitFor({ timeout: 3500 });
    assert.ok(await cup());
    await page.keyboard.press('h');
    await look('coffee', at(2.77, -9.84), -0.478);
    await frames('Coffee bar');
    const floor = await page.evaluate(() => {
      const room = window.scene.getObjectByName('Barboek_Room');
      const map = window.lb.e.r.properties.get(room.material).uniforms.uBooksFloor.value;
      return [map.image.width, map.image.height];
    });
    assert.deepEqual(floor, [640, 640]);
    await look('room', at(3.75, -1.59), -0.085);
    await walk(at(0.55, -8.91));
    await walk(at(0.55, -6.17));
    await walk(at(3.12, -6.17));
    await walk(at(3.12, -3.83));
    await look('lounge', at(5.98, -1.3), -0.135);
    await walk(at(3.12, -2.62));
    await look('reading', at(0.88, -1.39), -0.265);
    await lighting('night');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await look('night', at(5.69, -1.51), -0.15);
    await walk(at(3.12, -6.17));
    await look('bar', at(2.52, -10.79), -0.122);
    await walk(passage(0, -6.17));
    await look('return', bookDoor, -0.081);
    await walk(bookshop.approach);
    assert.ok(!(await inside()));
    assert.ok(!(await cup()));
    await look('evening', bookDoor, 0.184);
    await lighting('day');
    await page.getByLabel('Weather', { exact: true }).selectOption('clear', { force: true });
    await walk(passage(-2.39, 3.98));
    await look('left', at(0.5, 0), 0.141);
    await walk(passage(5.21, 3.98));
    await look('right', bookDoor, 0.166);
    await walk(bookshop.approach);
    await page.keyboard.press('v');
    await walk(passage(0, -6.23));
    assert.ok(await inside());
    await look('third', at(0.46, -6.55), -0.17);
    await walk(bookshop.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
