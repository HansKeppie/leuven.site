import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { restaurants, outside } from '../../../shared/muntstraat.ts';

await streetWalk('mykene', async ({ page, arrive, walk, look, overhead, position }) => {
  const room = restaurants.find((r) => r.name === 'Mykene');
  const door = outside(room, -0.5, 0);
  const road = (u) => outside(room, u, 2.52);
  const ready = () => window.scene.getObjectByName('Muntstraat · Mykene')?.parent.visible;
  const before = process.argv[4] === 'before';
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  for (const [name, sign] of [
    ['west', 1],
    ['east', -1],
  ]) {
    await arrive(road(7.7 * sign), door, ready, sign === -1);
    await look(name, door, 0.19);
    await walk(road(-0.5));
    await look(name + '-door', door, 0.23);
    await look(name + '-stone', door, 0.76);
    if (!before) {
      const expected = outside(room, -0.5, 0.93);
      await walk(expected);
      const p = await position();
      assert.ok(Math.hypot(expected.x - p.x, expected.z - p.z) < 0.32);
      await walk(road(-0.5));
    }
    await walk(road(-7.7 * sign));
    await look(name + '-back', door, 0.33);
    if (!before) {
      assert.equal(
        await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Muntstraat · Mykene').length),
        1,
      );
      await page.keyboard.press('l');
      await look(name + '-dusk', door, 0.19);
    }
  }
  await overhead({ x: room.x, z: room.z }, 56);
});
