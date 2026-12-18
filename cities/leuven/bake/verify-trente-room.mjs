import assert from 'node:assert/strict';
import { latticeRoom, trenteDoor } from '../../../shared/trente.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const at = latticeRoom.point;
await verifyWalkIn({
  name: 'Trente',
  site: trenteDoor,
  room: latticeRoom,
  mesh: 'Trente_Room',
  explore: 'trente',
  enter: 'Enter Trente (E)',
  exit: 'Back to Grasmushof (E)',
  old: { x: -700.4318, z: 350.88414, yaw: -0.12016 },
  lookAt: at(0, -3.64),
  small: true,
  async revisit({ page, origin, button, shot, drag }) {
    await page.goto(origin + '/?roam=-711.74860,339.99909,1.45064&camera=first&pitch=-0.16&light=dusk');
    await button('Back to Grasmushof (E)').waitFor({ timeout: 15000 });
    const options = page.locator('.roam-options > summary');
    await options.click();
    await page.getByLabel('Language / Taal').selectOption('nl');
    await options.click();
    const exit = button('Terug naar Grasmushof (E)');
    await exit.waitFor({ timeout: 3000 });
    const b = await exit.boundingBox();
    assert.ok(b.x >= 0 && b.x + b.width <= 375);
    await shot('phone-garden');
    await drag('touchStart', { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 1 });
    await drag('touchEnd');
    await button('Ga Trente binnen (E)').waitFor({ timeout: 3000 });
  },
  async tour({ page, walk, look, frames, inside, lighting }) {
    const { entry, approach } = latticeRoom;
    const turn = at(-3.04, -2.565);
    const aisle = at(-3.04, -4.43);
    await walk(entry);
    assert.ok(await inside());
    await look('terracotta', at(0.368, -4.52), -0.171);
    await walk(at(0, -2.565));
    await look('corner', at(-4.3, -2.129), -0.086);
    await walk(turn);
    await walk(aisle);
    await look('tables', at(-11.11, -4.186), -0.018);
    await walk(at(-6.34, -4.43));
    await look('service', at(-5.279, -1.52), -0.186);
    await walk(at(-9.24, -4.43));
    const screen = at(-8.56, -2.301);
    await look('lattice', screen, -0.281);
    await walk(at(-10.48, -4.43));
    await look('slats', screen, -0.241);
    await look('blue', at(-10.39, -6.83), -0.236);
    await look('glass', at(-14.97, -3.45), -0.064);
    await walk(at(-12.72, -4.43));
    await look('garden', at(-14.973, -3.45), -0.124);
    await look('linen', at(-11.853, -2.251), -0.358);
    await look('lanterns', at(-7.317, -3.383), 0.081);
    await frames('Courtyard');
    await lighting('dusk');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await look('evening', at(-8.121, -2.846), -0.132);
    await walk(aisle);
    await walk(turn);
    await walk(at(0, -2.565));
    await walk(entry);
    await look('door', trenteDoor, -0.114);
    await walk(approach);
    assert.ok(!(await inside()));
    await look('night', trenteDoor, 0.184);
    await page.keyboard.press('v');
    await walk(entry);
    assert.ok(await inside());
    await walk(approach);
    assert.ok(!(await inside()));
    await page.keyboard.press('v');
  },
});
