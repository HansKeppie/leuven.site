import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { docsBar, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(docsBar, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
const old = "Brusselsestraat · Doc's Bar";
await streetWalk('w026', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName("Brusselsestraat · Doc's Bar")
    : () => window.scene?.getObjectByName('DocsBar_Letters');
  await arrive(front(-16.153, 1.572), front(-2.024, -0.247), ready, small);
  await look('west', front(-3.187, -0.117), 0.118);
  await walk(front(-11.928, 1.558));
  await look('white', front(-8.366, 0.031), 0.172);
  await walk(front(-8.612, 1.409));
  await look('plaque', front(-4.956, 0.032), 0.601);
  await look('porch', front(-3.822, -0.555), 0.072);
  await walk(front(-5.372, 1.381));
  await look('wide', front(-4.152, -0.948), -0.067);
  await look('canopy', front(-1.059, 0.389), 0.521);
  await walk(front(-3.131, 1.309));
  await look('entrance', front(-2.477, -1.425), -0.014);
  await look('fan', front(-2.116, -1.281), 0.519);
  if (!baseline) {
    await walk(front(-3.925, 0.292));
    await look('brass', front(-4.37, -0.759), -0.206);
    await walk(front(-2.586, -0.387));
    await look('handle', front(-2.064, -1.278), -0.314);
    await look('under', front(2.669, -0.201), 0.211);
    await walk(front(-1.928, 0.809));
  }
  await walk(front(-0.871, baseline ? 1.58 : 1.125));
  await look('window', front(-0.096, -0.647), -0.191);
  await look('arches', front(-2.028, -1.109), 0.092);
  await walk(front(1.634, baseline ? 1.741 : 1.127));
  await look('posters', front(2.339, -0.318), -0.106);
  await walk(front(3.347, baseline ? 1.752 : 1.179));
  await look('row', front(-2.654, -1.483), 0.097);
  await look('end', front(4.435, -0.042), -0.186);
  await walk(front(5.363, baseline ? 1.624 : 1.227));
  await look('rack', front(7.857, 2.467), -0.238);
  await look('grey', front(7.557, 0.076), 0.117);
  await walk(front(8.888, baseline ? 1.613 : 1.203));
  await look('pavement', front(-3.139, 0.083), 0.079);
  await walk(front(12.345, 1.588));
  await walk(front(13.167, 5.493));
  await look('east', front(-0.158, -0.157), 0.12);
  await walk(front(9.383, 7.397));
  await look('dormer', front(1.623, -0.042), 0.422);
  await walk(front(6.336, 6.616));
  await look('arcade', front(-0.644, -0.762), 0.137);
  await walk(front(3.154, 5.711));
  await look('right', front(4.829, 0.022), 0.416);
  if (!baseline) await look('letters', front(-0.53, 0.066), 0.379);
  await look('stella', front(3.924, 0.068), 0.488);
  await walk(front(1.427, 8.641));
  await look('front', front(-0.53, -0.027), 0.277);
  await look('roof', front(-0.565, -0.167), 0.593);
  await walk(front(0.103, 5.278));
  await look('name', front(-0.588, 0.023), 0.439);
  await look('foot', front(-0.208, -0.263), 0.022);
  await walk(front(-2.909, 6.142));
  await look('tree', front(-1.382, 1.718), 0.031);
  await walk(front(-4.476, 8.526));
  await look('join', front(-5.363, 0.015), 0.372);
  await walk(front(-5.917, 5.864));
  await look('return', front(-1.359, -0.094), 0.101);
  await walk(front(-8.275, 7.396));
  await look('last', front(-1.263, 0.034), 0.27);
  if (!baseline) {
    for (const n of ['Doors', 'Letters', 'Arches', 'Roof', 'Racks'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, 'DocsBar_' + n), 1);
    assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, old), 0);
  }
  await overhead(front(0, -4.662), 61.437, docsBar.yaw);
});
