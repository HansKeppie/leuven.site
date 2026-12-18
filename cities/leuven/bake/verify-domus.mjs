import assert from 'node:assert/strict';
import { domusDoor, taproom } from '../../../shared/domus.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = taproom.at;
await verifyWalkIn({
  name: 'Domus',
  site: domusDoor,
  room: taproom,
  mesh: 'Domus_Room',
  explore: 'taproom',
  enter: 'Enter Domus (E)',
  exit: 'Back to Tiensestraat (E)',
  old: { x: 98.79, z: 224.39, yaw: -0.6595 },
  lookAt: at(0.38, -10.71),
  small: true,
  touchDepth: 3.2,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=175.1009,134.03668,5.51&camera=first&pitch=0.16&light=dusk');
    await button('Back to Tiensestraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Tiensestraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-gallery');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Domus binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    await walk(taproom.point(0, -1.92));
    assert.ok(await inside());
    await look('tables', at(0.78, -7.21), -0.074);
    await walk(at(0, -5.24));
    await look('chandelier', at(-0.26, -8.01), 0.31);
    await walk(at(0.04, -9.81));
    await look('taps', at(0.14, -11.59), -0.103);
    await frames('Brass taps');
    await look('gallery', at(-0.28, -4.42), 0.204);
    await lighting('night');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await look('night', at(-0.51, -7.79), -0.066);
    await walk(taproom.point(0, -4.08));
    await look('door', domusDoor, -0.131);
    await walk(taproom.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
    await walk(taproom.point(0, -3.93));
    assert.ok(await inside());
    await look('third', at(-1.32, -7.21), -0.22);
    await walk(taproom.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
