import assert from 'node:assert/strict';
import { viaDoor, travelCafe as room } from '../../../shared/via.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = room.at;
await verifyWalkIn({
  name: 'ViaVia',
  site: viaDoor,
  room,
  mesh: 'ViaVia_Room',
  explore: 'viavia',
  enter: 'Enter ViaVia (E)',
  exit: 'Back to Naamsesteenweg (E)',
  old: { x: -320.67238, z: 1990.97681, yaw: -1.95934 },
  lookAt: at(-2.884, -7.917),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=-307.81959,1991.82154,-1.65227&camera=first&pitch=-0.16&light=dusk&torch=off');
    await button('Back to Naamsesteenweg (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Naamsesteenweg (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-bar');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga ViaVia binnen (E)').waitFor({ timeout: 3500 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    await walk(at(0, 9.21));
    await look('frontage', at(0, 0), 0.27);
    await walk(at(-6.832, 2.139));
    await look('left', viaDoor, 0.169);
    await walk(at(6.99, 2.459));
    await look('right', viaDoor, 0.168);
    await walk(room.approach);
    await walk(room.entry);
    assert.ok(await inside());
    await look('doorway', at(-2.311, -8.13), -0.07);
    await walk(at(-1.95, -3.284));
    await look('green', at(-4.41, -4.02), 0.014);
    await look('bench', at(-4.376, -5.66), -0.213);
    await walk(at(-2.81, -6.361));
    await look('bar', at(-2.61, -9.6), -0.16);
    await frames('Counter');
    await look('pendants', at(-4.29, -0.73), 0.098);
    await walk(at(-2.35, -3.558));
    await walk(at(3.643, -3.558));
    await look('map', at(3.722, -5.7), 0.125);
    await look('window', at(2.06, -0.21), -0.16);
    await walk(at(1.192, -3.558));
    await walk(at(1.192, -8.541));
    await walk(at(2.234, -8.541));
    await look('guides', at(4.59, -8.87), -0.192);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await look('globes', at(2.21, -11), -0.056);
    await walk(at(1.192, -8.541));
    await walk(at(1.192, -3.558));
    await look('evening', at(-4.011, -5.246), 0.069);
    await walk(at(-0.886, -3.558));
    await walk(room.entry);
    await look('exit', viaDoor, -0.169);
    await walk(room.approach);
    assert.ok(!(await inside()));
    await look('rain', viaDoor, 0.161);
  },
});
