import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { pilot } from './boatControls.mjs';
import { landing, quay, steps, slip, localQuay } from '../../../shared/vaartkom.ts';
import { dijle } from '../../../web/src/game/mooring.ts';

await streetWalk('second-boat', async ({ page, arrive, walk, aim, position, shot, syncAim }) => {
  await arrive(landing, quay(steps, -1.47), () => window.scene.getObjectByName('Dijle Sloep'));
  await walk(quay(steps, -1.47));
  await walk(quay(steps, 2.24));
  await walk(quay(13.45, 2.28));
  await aim(quay(13.6, 4.54), -0.52);
  await page.keyboard.press('v');
  await page.keyboard.press('h');
  await page.waitForSelector('button:text("Board Dijle")');
  await shot('pier');
  await page.evaluate(() => {
    const launch = window.scene.getObjectByName('Dijle');
    window.dijle = launch;
    window.shell = launch.getObjectByName('Dijle Sloep');
  });
  const { tick, sail, finish } = await pilot(page, shot, () => {
    const ship = window.dijle,
      berth = window.scene.getObjectByName('Vaarplezier');
    const hulls = window.scene.getObjectsByProperty('name', 'Dijle Sloep');
    if (hulls.length !== 1 || hulls[0] !== window.shell || window.shell.parent !== ship || !ship.visible)
      throw Error('Hull changed');
    return {
      u: ship.position.x,
      d: ship.position.z,
      heading: -Math.PI / 2 - ship.rotation.y,
      original: [berth.position.x, berth.position.z],
      wake: window.scene.getObjectByName('Hekgolf').visible,
    };
  });
  await page.keyboard.press('e');
  await tick(33, 'step');
  await tick(35, 'helm');
  await tick(54, 'release');
  const start = await tick(50, 'cast-off');
  console.log('Cast off', start);
  const gap = await page.evaluate(() => {
    const bag = window.scene.getObjectByName('Local player').getObjectByName('bag');
    if (!bag.visible) throw Error('Backpack missing');
    const vertices = bag.geometry.getAttribute('position');
    const p = bag.position.clone();
    bag.updateWorldMatrix(true, false);
    let gap = 10;
    for (let i = 0; i < vertices.count; i++) {
      window.dijle.worldToLocal(p.fromBufferAttribute(vertices, i).applyMatrix4(bag.matrixWorld));
      if (p.z > 1.13) gap = Math.min(gap, p.y - 1.011);
    }
    return gap;
  });
  console.log('Backpack above backrest', gap);
  assert.ok(gap > 0.01 && gap < 0.05);
  assert.ok(Math.abs(start.d - dijle.approach.d) < 0.01);
  await sail(46, 12, 2);
  const leaving = await tick(1, 'basin');
  assert.deepEqual(leaving.original, [slip.u, slip.d]);
  assert.ok(leaving.wake);
  await sail(56, 14, 2, true);
  await sail(30, 14, 3);
  const end = await sail(dijle.approach.u, dijle.approach.d, 1.9, true);
  console.log('Returning', end);
  await tick(1, 'approach');
  await page.keyboard.press('e');
  await tick(115, 'moor');
  await tick(63, 'step-off');
  const moored = await tick(54, 'return');
  assert.equal(moored.u, dijle.berth.u);
  assert.equal(moored.d, dijle.berth.d);
  await finish();
  await syncAim();
  await walk(quay(steps, 2.14));
  await walk(quay(steps, -2.36));
  const ashore = await position();
  assert.ok(localQuay(ashore.x, ashore.z).d < -2);
  console.log('Back on the quay', ashore);
});
