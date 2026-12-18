import assert from 'node:assert/strict';
import { bagelBar, noshDoor } from '../../../shared/nosh.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = bagelBar.at;
await verifyWalkIn({
  name: 'Nosh',
  site: noshDoor,
  room: bagelBar,
  mesh: 'Nosh_Room',
  explore: 'nosh',
  enter: 'Enter Nosh (E)',
  exit: 'Back to Naamsestraat (E)',
  old: { x: 20.874, z: 146.318, yaw: 1.4981 },
  lookAt: at(-0.73, -6.2),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=4.09852,144.82506,1.4981&camera=first&pitch=-0.16&light=dusk');
    await button('Back to Naamsestraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Naamsestraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-bagel');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Nosh binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const { entry, approach } = bagelBar;

    await walk(at(-6.19, 3.94));
    await look('south', at(0, 0), 0.172);
    await walk(at(6.34, 3.94));
    await look('north', at(0, 0), 0.171);
    await walk(approach);
    await walk(entry);
    assert.ok(await inside());
    await look('doorway', at(-0.42, -7.16), -0.12);
    await walk(at(-1.966, -3.3));
    await look('breakfast', at(0.68, -2.841), -0.323);
    await look('pay', at(-0.68, -6.2), 0.034);
    await look('tiles', at(-1.977, -5.76), -0.626);
    await walk(at(-1.966, -5.13));
    await look('booth', at(0.18, -6.4), 0.03);
    await walk(at(-1.966, -11.3));
    await look('counter', at(-1.436, -12.56), -0.167);
    await frames('Bagel counter');
    await look('bagels', at(-1.966, -12.77), -0.322);
    await walk(at(1.995, -11.3));
    await look('bench', at(4.025, -8.25), -0.138);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await look('evening', at(0.114, -1), -0.056);
    await walk(at(1.995, -4.954));
    await look('brick', at(4.918, -2.412), -0.02);
    await look('window', at(0.661, 0), -0.123);
    await walk(at(-1.926, -4.954));
    await look('glass', at(0.411, -7.89), 0.061);
    await walk(at(-1.967, -2.628));
    await walk(entry);
    await look('door', noshDoor, -0.13);
    await walk(approach);
    assert.ok(!(await inside()));
    await look('night', noshDoor, 0.231);
    await page.keyboard.press('v');
    await walk(entry);
    assert.ok(await inside());
    await walk(approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
