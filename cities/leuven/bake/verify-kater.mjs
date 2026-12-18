import assert from 'node:assert/strict';
import { katerDoor, jazzRoom as room } from '../../../shared/kater.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = room.at;
await verifyWalkIn({
  name: 'De Blauwe Kater',
  site: katerDoor,
  room,
  mesh: 'Kater_Room',
  explore: 'blauwe kater',
  enter: 'Enter De Blauwe Kater (E)',
  exit: 'Back to Mechelsestraat (E)',
  old: { x: -75.81987, z: -192.30734, yaw: 1.66963 },
  lookAt: at(-2.632, -5.612),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=-85.24632,-188.20870,1.96816&camera=first&pitch=-0.16&light=dusk&torch=off');
    await button('Back to Mechelsestraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Mechelsestraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-bar');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga De Blauwe Kater binnen (E)').waitFor({ timeout: 3500 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    await walk(at(0, 9.21));
    await look('frontage', at(0, 0), 0.402);
    await look('balconies', at(0, 0), 0.719);
    await walk(at(-6.832, 2.139));
    await look('left', katerDoor, 0.169);
    await walk(at(6.99, 2.459));
    await look('right', katerDoor, 0.186);
    await walk(room.approach);
    await walk(room.entry);
    assert.ok(await inside());
    await look('doorway', at(-0.041, -8.13), 0.126);
    await walk(at(0, -3.756));
    await look('posters', at(4.41, -4.02), 0.052);
    await walk(at(-2.81, -3.756));
    await look('bar', at(-2.61, -6.6), -0.16);
    await frames('Bar');
    await look('stools', at(-1.88, -4.857), -0.428);
    await walk(at(0, -3.756));
    await look('gallery', at(0, -8.746), 0.439);
    await walk(at(-0.211, -6.931));
    await look('band', at(2.78, -8.71), -0.189);
    await walk(at(0.102, -7.664));
    await look('street', at(0.213, -0.55), 0.092);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await look('gig', at(3.21, -8.839), -0.178);
    await walk(at(0, -3.558));
    await look('evening', at(-1.711, -6.161), 0.146);
    await walk(room.entry);
    await look('exit', katerDoor, -0.169);
    await walk(room.approach);
    assert.ok(!(await inside()));
    await look('rain', katerDoor, 0.161);
  },
});
