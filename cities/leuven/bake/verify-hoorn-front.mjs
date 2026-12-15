import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { breweryPoint as at, cafeDoor } from '../../../shared/deHoorn.ts';

await streetWalk('hoorn-front', async ({ page, arrive, walk, look, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('De Hoorn')?.getObjectByName('CafeGlas')?.visible;
  const door = at(cafeDoor, 0);
  const lane = (u) => at(u, -5.24);
  const street = { x: -25.99, z: -815.69 };
  const corners = [
    { start: street, target: at(0, 10.1), name: 'street', mini: false },
    { start: lane(-32.8), target: door, name: 'west', mini: true },
  ];
  for (const { start, target, name, mini } of corners) {
    await arrive(start, target, ready, mini);
    await look(name, target, mini ? 0.058 : 0.24);
    if (!mini) {
      await walk(at(5.15, 21.68));
      await look('entrance', at(0, 13.44), 0.15);
      await walk(at(4.81, 13.61));
      await look('number', at(0, 13.75), 0.109);
      await walk(at(3.55, 6.09));
      await look('arrow', at(0, 5.38), 0.047);
      await look('blade', at(0, 0.86), 0.248);
      await walk(lane(3.9));
      await look('corner', at(-2, 1.65), 0.197);
      await walk(lane(-6.3));
      await look('name', at(-9.24, 0), 0.291);
    } else {
      await walk(lane(-26.92));
      await look('awning', at(-25.55, -3.49), 0.399);
    }
    await walk(lane(cafeDoor));
    await look(name + '-door', door, 0.133);
    await walk(at(cafeDoor, -1.78));
    await page.waitForFunction(() => window.scene.getObjectByName('DeurLinks').position.x < -0.95);
    const p = await position();
    assert.ok(Math.hypot(p.x - door.x, p.z - door.z) < 2.07);
    await walk(lane(cafeDoor));
    assert.deepEqual(
      await page.evaluate(() => [
        window.scene.getObjectsByProperty('name', 'Sluisstraat · Grand Café De Hoorn').length,
        window.scene.getObjectsByProperty('name', 'De Hoorn').length,
      ]),
      [0, 1],
    );
  }
});
