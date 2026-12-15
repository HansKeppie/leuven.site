import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { abdijmolen as mill, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(mill, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';

await streetWalk('w259', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Abdij van Park · De Abdijmolen')
    : () => window.scene?.getObjectByName('Abdijmolen_Arches');
  const door = front(mill.door, 0),
    gate = front(-8.89, mill.gate),
    east = front(-23.76, mill.gate);
  await arrive(front(17.319, 5.291), door, ready, small);
  await look('west', door, 0.203);
  await walk(front(9.652, 6.211));
  await look('shutters', front(7.856, 0), 0.267);
  await look('mill', door, 0.199);
  await walk(front(2.88, 7.035));
  await look('gable', front(2.88, 0), 0.463);
  await look('hoist', front(2.88, 0), 0.89);
  await walk(front(2.88, 3.257));
  await look('service', front(2.88, 0), 0.116);
  await walk(front(-3.67, 6.248));
  await look('court', front(-1.501, 0), 0.316);
  await look('arches', front(-5.176, 0), 0.181);
  await walk(front(-6.348, 4.528));
  await look('door', door, 0.103);
  await look('archway', gate, 0.157);
  if (!baseline) {
    await walk(front(mill.door, 1.016));
    await look('handle', door, -0.096);
    await walk(front(mill.door, mill.gate));
    await walk(front(-13.19, mill.gate));
    await look('beams', front(-17.583, mill.gate), 0.369);
    await walk(east);
  } else {
    // At 2816156 the solid gatehouse splits this lane in two.
    await arrive(east, gate, ready, small);
  }
  await look('east', front(-17.583, mill.gate), 0.41);
  await look('spire', front(-17.583, mill.gate), 0.931);
  if (!baseline) {
    await walk(front(-13.171, mill.gate));
    await look('passage', front(-6.526, mill.gate), 0.138);
    await walk(front(-6.225, mill.gate));
    await look('menu', front(-8.547, 1.639), -0.13);
    await walk(front(7.23, mill.gate));
    await look('gate', gate, 0.328);
    for (const name of ['Abdijmolen_Arches', 'Abdijmolen_Gate', 'Abdijmolen_Millstone'])
      assert.equal(await page.evaluate((n) => window.scene.getObjectsByProperty('name', n).length, name), 1);
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Abdij van Park · De Abdijmolen').length),
      0,
    );
  }
  await overhead(front(-2.01, -0.755), 61.925, -mill.yaw);
});
