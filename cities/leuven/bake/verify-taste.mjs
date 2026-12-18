import assert from 'node:assert/strict';
import { salon, tasteDoor } from '../../../shared/taste.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = salon.at;
await verifyWalkIn({
  name: 'Taste',
  site: tasteDoor,
  room: salon,
  mesh: 'Taste_Room',
  explore: 'taste',
  enter: 'Enter Taste (E)',
  exit: 'Back to Naamsestraat (E)',
  old: { x: -12.02692, z: 445.752, yaw: 1.4559 },
  lookAt: at(-1.23, -5.58),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=-26.90941,445.55452,1.4559&camera=first&pitch=-0.16&light=dusk');
    await button('Back to Naamsestraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Naamsestraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-bar');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Taste binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const { entry, approach } = salon;

    const corner = at(1.291, -3.465);
    const aisle = at(-1.51, -3.42);
    await walk(at(1.291, 2.4));
    await walk(at(7.15, 2.4));
    await look('south', at(0, 0), 0.179);
    await walk(at(-7.8, 2.4));
    await look('north', at(0, 0), 0.172);
    await walk(at(0, 2.4));
    await walk(at(0, 5.6));
    await look('street', at(0, 0), 0.218);
    await walk(approach);
    await walk(entry);
    assert.ok(await inside());
    await look('hall', at(1.291, -4.18), 0.108);
    await look('bench', at(4.127, -2.433), 0.098);
    await look('tables', at(-3.866, -2.48), -0.062);
    await walk(corner);
    await walk(aisle);
    await look('window', at(-2.127, 0), 0.036);
    await look('room', at(-1.036, -9.491), 0.034);
    await walk(at(-1.51, -5.907));
    await look('moss', at(0.32, -7.494), -0.106);
    await look('trolley', at(-3.365, -8.129), -0.312);
    await walk(at(-1.51, -9.207));
    await look('bar', at(-1.155, -11.33), -0.063);
    await frames('Cheese trolley');
    await look('cheese', at(-3.38, -8.15), -0.394);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await look('evening', at(-1.318, -0.283), 0.047);
    await walk(aisle);
    await walk(corner);
    await walk(entry);
    await look('chandelier', at(4.14, -2.43), 0.158);
    await look('door', tasteDoor, -0.13);
    await walk(approach);
    assert.ok(!(await inside()));
    await look('night', tasteDoor, 0.231);
    await page.keyboard.press('v');
    await walk(entry);
    assert.ok(await inside());
    await walk(approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
