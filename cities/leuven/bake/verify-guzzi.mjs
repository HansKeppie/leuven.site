import assert from 'node:assert/strict';
import { trattoria, guzziDoor } from '../../../shared/guzzi.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = trattoria.at;
await verifyWalkIn({
  name: 'Ristorante Guzzi',
  site: guzziDoor,
  room: trattoria,
  mesh: 'Guzzi_Room',
  explore: 'guzzi',
  enter: 'Enter Ristorante Guzzi (E)',
  exit: 'Back to Frederik Lintsstraat (E)',
  old: { x: 281.18, z: 505.54, yaw: -1.2237 },
  lookAt: at(-3.16, -3.85),
  small: true,
  touchDepth: 4.65,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=290.72674,501.06789,-1.224&camera=first&pitch=-0.16&light=dusk');
    await button('Back to Frederik Lintsstraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Frederik Lintsstraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-garden');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Ristorante Guzzi binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const { entry, approach } = trattoria;
    await walk(at(-5.1, 3.8));
    await look('menu', at(0, 0), 0.24);
    await walk(at(6.7, 4.1));
    await look('gate', at(0, 0), 0.19);
    await walk(approach);
    await walk(entry);
    assert.ok(await inside());
    await look('porch', at(0.94, -4.01), -0.29);
    const corner = at(1.373, -5.06);
    const turn = at(-1.02, -4.91);
    const aisle = at(-1.82, -4.27);
    await walk(corner);
    await look('tables', at(-2.87, -3.71), -0.08);
    await walk(turn);
    await walk(aisle);
    await look('mural', at(-4.09, -3.853), 0.128);
    await walk(at(-1.82, -1.55));
    await look('arch', at(-0.74, -7.5), 0.03);
    await walk(aisle);
    await walk(turn);
    await look('garden', at(-1.02, -9.43), 0.04);
    await walk(at(-1.02, -7.54));
    await look('terrace', at(1.23, -9.43), -0.136);
    await frames('Garden room');
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await look('evening', at(-1.02, -2.03), -0.04);
    await walk(turn);
    await walk(corner);
    await look('exit', guzziDoor, -0.2);
    await walk(entry);
    await walk(approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
    await walk(entry);
    await walk(corner);
    assert.ok(await inside());
    await walk(entry);
    await walk(approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
