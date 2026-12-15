import assert from 'node:assert/strict';
import { millBank, millBridge, millCentre, millPoint } from '../../../shared/arenberg.ts';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('banmolen', async ({ page, arrive, walk, look }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('Arenberg · Molenlei');
  await arrive(millBank, millCentre, ready);
  const sample = () =>
    page.evaluate(() => {
      const { scene, cam } = window;
      return scene.getObjectsByProperty('name', 'Arenberg · Waterrad').map((wheel) => {
        const centre = wheel.getWorldPosition(cam.position.clone());
        const screen = centre.clone().project(cam);
        return { x: screen.x, y: screen.y, z: screen.z, hub: centre.toArray(), a: wheel.rotation.x };
      });
    });
  async function inspect(name, pitch) {
    await look(name, millCentre, pitch);
    const start = await sample();
    assert.equal(start.length, 2);
    await page.waitForTimeout(740);
    const end = await sample();
    const turns = end.map(({ a, hub, x, y, z }, i) => {
      assert.deepEqual(hub, start[i].hub);
      assert.ok(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < 1, name + ' hub out of view');
      return start[i].a - a;
    });
    console.log(name, 'wheel travel in radians', turns);
    assert.ok(turns[0] > turns[1] && turns[1] > 0.02);
  }
  await inspect('bank', 0.103);
  await look('causeway', millBridge(-13.49), -0.09);
  await walk(millBridge(-19));
  await look('approach', millBridge(-1.7), 0.018);
  await walk(millBridge(-8.88));
  await inspect('bridge', -0.114);
  await walk(millBridge(-1.76));
  await inspect('mill', -0.18);
  await look('shaft', millPoint(-1.98, 3.8), -0.25);
  await walk(millBridge(-19));
  await walk(millPoint(-19, 16.9));
  await look('corner', millPoint(-1.1, 10.32), 0.067);
  console.log('Both banks, the bridge and the return walk passed');
});
