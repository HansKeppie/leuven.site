import assert from 'node:assert/strict';
import { stan, stanRoom as room } from '../../../shared/stan.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = room.point;
await verifyWalkIn({
  name: 'Bar Stan',
  site: stan,
  room,
  mesh: 'Stan_Room',
  explore: 'bar stan',
  enter: 'Enter Bar Stan (E)',
  exit: 'Back to Frans Nensstraat (E)',
  old: { x: 153.36, z: 947.8, yaw: 0.9849 },
  lookAt: at(1.574, -5.42),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=148.02974,940.58927,1.31347&camera=first&pitch=-0.16&light=dusk&torch=off');
    await button('Back to Frans Nensstraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Frans Nensstraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-bar');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Bar Stan binnen (E)').waitFor({ timeout: 3500 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    await walk(at(0, 9.21));
    await look('frontage', stan, 0.31);
    await walk(at(-6.832, 2.139));
    await look('left', stan, 0.169);
    await walk(at(6.99, 2.459));
    await look('right', stan, 0.168);
    await walk(room.approach);
    await walk(room.entry);
    assert.ok(await inside());
    await look('doorway', at(0.99, -5.7), -0.098);
    await look('breakfast', at(-2.659, -2.16), -0.362);
    await look('window', at(2.94, -2.42), -0.238);
    await walk(at(0, -2.895));
    await look('shelves', at(0.491, -3.775), -0.622);
    await look('board', at(0.411, -3.84), -0.244);
    await walk(at(1.662, -3.064));
    await walk(at(1.68, -3.66));
    await look('counter', at(1.662, -5.614), -0.17);
    await frames('Bar');
    await look('chairs', at(4.5, -2.82), -0.33);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await look('street', at(-0.111, -0.15), -0.068);
    await walk(at(1.641, -3.026));
    await walk(at(0.04, -2.899));
    await walk(room.entry);
    await look('evening', at(1.78, -5.77), -0.08);
    await look('exit', stan, -0.169);
    await walk(room.approach);
    assert.ok(!(await inside()));
    await look('rain', stan, 0.161);
  },
});
