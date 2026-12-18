import assert from 'node:assert/strict';
import { comicDoor, comicShop } from '../../../shared/comics.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = comicShop.at;
await verifyWalkIn({
  name: 'Het Besloten Land',
  site: comicDoor,
  room: comicShop,
  mesh: 'Besloten_Room',
  explore: 'stripwinkel',
  enter: 'Enter Het Besloten Land (E)',
  exit: 'Back to Parijsstraat (E)',
  old: { x: 98.79, z: 224.39, yaw: -0.6595 },
  lookAt: at(1.42, -8.65),
  small: true,
  touchDepth: 1.65,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=-82.60424,97.98724,1.16897&camera=first&pitch=0.16&light=dusk');
    await button('Back to Parijsstraat (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar de Parijsstraat (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-aisle');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Het Besloten Land binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const foyer = comicShop.entry;
    const turn = at(1.51, -1.95);
    await page.waitForFunction(
      () => window.scene.getObjectByName('Besloten_Room')?.material.map?.image?.width === 1024,
    );
    await walk(at(4.44, 3.75));
    await look('right', at(-0.2, 0), 0.12);
    await walk(at(-4.09, 3.75));
    await look('left', at(-0.2, 0), 0.14);
    await walk(at(-0.44, 2.26));
    await look('window', at(-0.5, 0), -0.07);
    await walk(comicShop.approach);
    await walk(foyer);
    assert.ok(await inside());
    await look('aisle', at(1.23, -8.51), -0.04);
    await frames('Aisle');
    await walk(at(1.47, -4.12));
    await look('covers', at(0.55, -3.48), -0.64);
    await walk(at(1.47, -7.48));
    await look('till', at(-0.81, -8.69), -0.11);
    await walk(at(1.47, -9.13));
    await look('rear', at(-0.82, -8.41), -0.23);
    await walk(at(1.47, -7.48));
    await walk(at(-1.22, -7.47));
    await look('stool', at(-1.77, -7.76), -1.11);
    await walk(at(-1.47, -6.78));
    await look('return', at(-1.44, -1.61), -0.07);
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await walk(at(-1.52, -4.11));
    await look('rack', at(-2.51, -4.31), -0.1);
    await frames('Comics');
    await walk(at(-1.51, -1.91));
    await look('dusk', at(0.27, -7.77), -0.08);
    await walk(foyer);
    await look('door', comicDoor, -0.13);
    await walk(comicShop.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
    await walk(foyer);
    assert.ok(await inside());
    await walk(turn);
    await look('third', at(1.33, -7.21), -0.22);
    await walk(foyer);
    await walk(comicShop.approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
