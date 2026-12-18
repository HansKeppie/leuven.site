import assert from 'node:assert/strict';
import { mokBar, mokDoor } from '../../../shared/mok.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = mokBar.at;
await verifyWalkIn({
  name: 'MOK',
  site: mokDoor,
  room: mokBar,
  mesh: 'Mok_Room',
  explore: 'mok',
  enter: 'Enter MOK (E)',
  exit: 'Back to Diestsestraat (E)',
  old: { x: 645.76, z: -178.78, yaw: 0.302 },
  lookAt: at(1.65, -3.49),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=642.24131,-187.02130,-1.28474&camera=first&pitch=-0.16&light=dusk');
    await button('Back to Diestsestraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Diestsestraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-espresso');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga MOK binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const { entry, approach } = mokBar;
    await walk(at(-5.41, 4.67));
    await look('chapel', at(0, 0), 0.22);
    await walk(at(4.5, 4.88));
    await look('zeeman', at(0, 0), 0.19);
    await walk(approach);
    await walk(entry);
    assert.ok(await inside());
    await look('order', at(0.78, -3.04), -0.18);
    await look('arch', at(-0.37, -7.42), 0.04);
    await walk(at(-0.93, -3.49));
    await look('machine', at(1.65, -3.49), -0.12);
    await frames('Espresso');
    await walk(at(-0.94, -5.24));
    await look('cup', at(0.71, -6.28), -0.34);
    await walk(at(-0.96, -6.92));
    await look('counter', at(0.43, -3.38), -0.07);
    await walk(at(-0.94, -8.56));
    await look('window', at(1.09, 0), -0.12);
    await walk(at(-0.96, -6.95));
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await look('stools', at(0.6, -5.57), -0.232);
    await walk(entry);
    await look('evening', at(0.36, -4.36), -0.067);
    await look('door', mokDoor, -0.16);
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
